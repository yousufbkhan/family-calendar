const client=window.supabase.createClient('PROJECT_URL','PUBLIC_KEY',{auth:{storageKey:'fcal-session',detectSessionInUrl:false}})
let active=false
function start(){
 client.auth.onAuthStateChange((event,session)=>{
  const member=session?.user.app_metadata?.family==='member'
  $('login').hidden=!!member
  $('logout').hidden=!session
  document.querySelector('main').hidden=!member
  if(!member){
   active=false;version++;items=[];$('modal').close();$('form').reset()
   $('detail').replaceChildren();$('grid').replaceChildren();$('names').replaceChildren()
   $('message').textContent=session?'This account needs family access.':''
   return
  }
  if(!active){active=true;render();setTimeout(refresh,0)}
 })
 $('login').onsubmit=async event=>{
  event.preventDefault()
  $('message').textContent=''
  const {error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value})
  $('password').value=''
  if(error)$('message').textContent=error.message
 }
 $('logout').onclick=async ()=>{
  localStorage.removeItem('familyName')
  const {error}=await client.auth.signOut({scope:'local'})
  if(error)$('error').textContent=error.message
 }
 setInterval(()=>{if(active&&!document.hidden)refresh()},60000)
 document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden)refresh()})
}
async function api(data){
 const table=()=>client.from('family_entries')
 if(!data){
  const rows=[]
  for(let i=0;;i+=500){
   const {data:batch,error}=await table().select('*').order('id').range(i,i+499)
   if(error)throw error
   rows.push(...batch)
   if(batch.length<500)return rows
  }
 }
 const {remove,id,...fields}=data
 fields.name=fields.name?.trim()
 let query
 if(remove)query=table().delete().eq('id',id)
 else if(fields.status)query=table().upsert({...fields,id:fields.date+'/'+fields.name.toLowerCase()})
 else if(id)query=table().update(fields).eq('id',id)
 else query=table().insert({...fields,id:crypto.randomUUID()})
 const {error}=await query.select('id').single()
 if(error)throw error
}
