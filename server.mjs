import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'

const {HOST='127.0.0.1', PORT='3000', FAMILY_PASSWORD, DB='family.sqlite'}=process.env
if(HOST!=='127.0.0.1' && !FAMILY_PASSWORD) throw Error('Set FAMILY_PASSWORD before sharing')
const db=new DatabaseSync(DB)
db.exec('CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY, data TEXT NOT NULL)')
const html=readFileSync(new URL('index.html',import.meta.url))
const valid=(s,n)=>typeof s==='string' && s.trim() && s.length<=n
const dateOK=d=>/^\d{4}-\d\d-\d\d$/.test(d)&& Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d)

export const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Frame-Options','DENY')
  function send(code,data){
    res.writeHead(code,{'Content-Type':'application/json'})
    res.end(JSON.stringify(data))
  }
  if(FAMILY_PASSWORD && req.headers.authorization!=='Basic '+Buffer.from('family:'+FAMILY_PASSWORD).toString('base64')){
    res.setHeader('WWW-Authenticate','Basic realm="Family", charset="UTF-8"')
    return send(401,'Sign in required')
  }
  if(req.method==='GET'&&['/manifest.webmanifest','/icon-180.png','/icon-192.png','/icon-512.png'].includes(req.url)){
    res.writeHead(200,{'Content-Type':req.url.endsWith('.png')?'image/png':'application/manifest+json'})
    return res.end(readFileSync(new URL('./docs'+req.url,import.meta.url)))
  }
  if(req.url==='/' && req.method==='GET'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
    return res.end(html)
  }
  if(req.url!=='/api')return send(404,'Unknown path')
  if(req.method==='GET')return send(200,db.prepare('SELECT data FROM entries').all().map(r=>JSON.parse(r.data)))
  if(req.method!=='POST'||req.headers['content-type']!=='application/json')return send(400,'Expected JSON')
  try{
    let body=''
    req.setEncoding('utf8')
    for await(const chunk of req){
      body+=chunk
      if(body.length>8192)return send(413,'Entry too large')
    }
    const {id,date,name,title,time="",end_time="",endDate=date,dates,notes,place="",participants="",status,remove}=JSON.parse(body)
    if(remove){
      db.prepare('DELETE FROM entries WHERE id=?').run(id)
      return send(200,true)
    }
    if(!dateOK(date)||!valid(name,40))return send(400,'Check name and date')
    let item
    if(status){
      if(!['Free','Maybe','Busy'].includes(status))return send(400,'Invalid status')
      if(!dateOK(endDate)||endDate<date||Date.parse(endDate)-Date.parse(date)>365*86400000||
        !(time===''||/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time)))return send(400,'Invalid availability range or time')
      if(dates!=null&&(!Array.isArray(dates)||!dates.length||dates.length>366||!dates.every(d=>typeof d==='string'&&dateOK(d))))return send(400,'Choose valid dates')
      const selected=dates||Array.from({length:1+(Date.parse(endDate)-Date.parse(date))/86400000},(_,i)=>new Date(Date.parse(date)+i*86400000).toISOString().slice(0,10))
      const save=db.prepare('INSERT OR REPLACE INTO entries VALUES(?,?)')
      db.exec('BEGIN')
      try{
        for(const d of selected){
          item={id:d+'/'+name.trim().toLowerCase(),name:name.trim(),date:d,status,time}
          save.run(item.id,JSON.stringify(item))
        }
        db.exec('COMMIT')
      }catch(err){db.exec('ROLLBACK');throw err}
      return send(200,item)
    }else{
      if(typeof participants!=="string"||participants.length>500||typeof place!=="string"||place.length>200||!valid(title,90)||typeof notes!=='string'||notes.length>500||
        !(time===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(time)))return send(400,'Check plan details')
      if(id && (id.includes('/')||!db.prepare('SELECT 1 FROM entries WHERE id=?').get(id)))return send(409,'Plan no longer exists')
      if(end_time!==''&&(!time||!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(end_time)||(end_time!=='00:00'&&end_time<=time)))return send(400,'Check end time')
      item={id:id||randomUUID(),name:name.trim(),date,title:title.trim(),time,end_time,notes,participants:participants.trim(),place:place.trim()}
    }
    db.prepare('INSERT OR REPLACE INTO entries VALUES(?,?)').run(item.id,JSON.stringify(item))
    send(200,item)
  }catch{send(400,'Unable to save entry')}
})
server.listen(Number(PORT),HOST,()=>console.log('Family calendar listening on',server.address()))
server.on('close',()=>db.close())
