import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFileSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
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
const plan=await api({...person,participants:'Sam, Alex',place:'Cafe & Grill',title:'Dinner',notes:'',time:'18:00',end_time:'19:00'})
assert.equal(plan.end_time,'19:00')
await api({...plan,title:'Lunch',time:'12:00',end_time:'13:00'})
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
await api({...person,status:'Busy',time:'18:00',endDate:'2026-12-19'})
assert.equal((await api()).length,3)
await api({...person,status:'Free',time:'12:30'})
assert.equal((await api()).filter(e=>e.time==='18:00').length,2)
const js=readFileSync('index.html','utf8').split('<script>')[1]
const {bestTimes,dateRange,conflicts,aliases}=new Function(js.slice(js.indexOf('const key='),js.indexOf('function suggest()'))+';return {bestTimes,dateRange,conflicts,aliases}')()
const dates=dateRange('2028-02-28','2028-03-01')
assert.equal(dates.length,3)
assert.throws(()=>dateRange(dates[1],dates[0]))
const rows=[
 {name:'A',date:dates[0],status:'Free',time:'17:30'},
 {name:'B',date:dates[0],status:'Busy',time:'18:30'},
 {name:'C',date:dates[0],status:'Maybe'},
 ...['A','B','C'].map(name=>({name,date:dates[1],status:'Free'})),
 {name:'B',date:dates[2],status:'Busy'}
]
const times=(duration,names=['A','B','C'])=>bestTimes(rows,names,dates,480,1320,duration,new Date(2027,0,1))
assert.deepEqual(times(60).map(r=>[r.date,r.free.length,r.a,r.b]),[[dates[1],3,480,1320],[dates[0],2,1050,1110]])
assert.equal(times(61).length,1)
assert.equal(times(60,['A','B','C','D']).length,1)
aliases.set('alpha','A')
const meeting={id:'one',name:'Alpha',participants:' B, C',date:dates[1],time:'11:00',end_time:'13:00'}
rows.push(meeting)
assert.equal(times(60)[0].a,780)
assert.equal(times(60)[0].free.length,3)
assert.equal(conflicts({...meeting,id:'two',name:'A',participants:''},rows).length,1)
assert.equal(conflicts({...meeting,id:'two',time:'13:00',end_time:'14:00'},rows).length,0)
assert.equal(conflicts(meeting,rows).length,0)
rows.push({...meeting,time:'13:00',end_time:''})
assert.equal(times(60)[0].b,660)
rows.push({...meeting,time:'',end_time:''})
assert.equal(times(60).length,1)
await api({name:'Sample',date:'2027-01-02',dates:['2027-01-02','2027-02-07'],status:'Free',time:'16:00'})
assert.deepEqual((await api()).filter(e=>e.name==='Sample').map(e=>e.date).sort(),['2027-01-02','2027-02-07'])
console.log('Passed')
}finally{
 await new Promise(resolve=>server.close(resolve))
 unlinkSync(process.env.DB)
 rmdirSync(dir)
}
