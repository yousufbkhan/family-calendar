import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
const dir=mkdtempSync(join(tmpdir(),'fcal-'))
process.env.DB=join(dir,'test.sqlite')
process.env.PORT='0'
process.env.HOST='127.0.0.1'
process.env.FAMILY_PASSWORD='test'
const {server}=await import('./server.mjs')
if(!server.listening)await once(server,'listening')
try{
const url='http://127.0.0.1:'+server.address().port
assert.equal((await fetch(url)).status,401)
const headers={Authorization:'Basic '+Buffer.from('family:test').toString('base64'),'Content-Type':'application/json'}
new Function((await (await fetch(url,{headers})).text()).split('<script>')[1].split('</script>')[0])
async function api(data){
 const r=await fetch(url+'/api',{headers,method:data?'POST':'GET',body:JSON.stringify(data)})
 assert.equal(r.status,200)
 return r.json()
}
const person={date:'2026-12-17',name:'Alex'}
const plan=await api({...person,participants:'Sam, Alex',place:'Cafe & Grill',title:'Dinner',notes:'',time:'18:00'})
await api({...plan,title:'Lunch',time:'12:00'})
await api({...person,status:'Busy'})
assert.equal((await api()).find(e=>e.id===plan.id).place,'Cafe & Grill')
assert.equal((await api()).find(e=>e.id===plan.id).participants,'Sam, Alex')
const free=await api({...person,status:'Free'})
const db=new DatabaseSync(process.env.DB)
assert.equal(db.prepare('SELECT count(*) AS n FROM entries').get().n,2)
db.close()
assert.equal((await api()).find(e=>e.id===plan.id).title,'Lunch')
assert.equal((await api()).find(e=>e.id===free.id).status,'Free')
for(const e of [plan,free])await api({id:e.id,remove:true})
assert.deepEqual(await api(),[])
console.log('Passed')
}finally{
 await new Promise(resolve=>server.close(resolve))
 unlinkSync(process.env.DB)
 rmdirSync(dir)
}
