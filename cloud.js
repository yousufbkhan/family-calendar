const client=window.supabase.createClient('PROJECT_URL','PUBLIC_KEY',{auth:{storageKey:'fcal-session',detectSessionInUrl:false}})
let active=false
let authVersion=0
function lockCalendar(){
 $('finder').close();$('matches').replaceChildren();$('group').replaceChildren()
 $('picker').close();picked.clear();$('people').replaceChildren();$('upcoming').replaceChildren();$('nextFree').replaceChildren();$('colorKey').replaceChildren();switchPage(false);memberColors.clear();$('colorDialog').close()
 active=false;version++;items=[]
 document.querySelector('main').hidden=true
 $('manage').hidden=true
 $('family').close();$('familyForm').reset();$('members').replaceChildren()
 $('modal').close();$('form').reset()
 $('detail').replaceChildren();$('grid').replaceChildren();$('names').replaceChildren()
}
async function checkAccess(v){
 const {data,error}=await client.from('family_access').select('is_owner').maybeSingle()
 if(v!==authVersion)return
 if(!data){
  lockCalendar();$('login').hidden=false
  $('message').textContent=error?'Unable to check access. Please try again.':'Ask the calendar owner to grant family access.'
  return
 }
 $('login').hidden=true
 $('manage').hidden=!data.is_owner
 document.querySelector('main').hidden=false
 if(!active){active=true;render();refresh()}
}
async function manage(operation='list',address=''){
 const v=authVersion
 const feedback=$('notice')
 feedback.textContent='Working…'
 $('grant').disabled=true
 try{
  if(operation==='create'){
   const result=await client.functions.invoke('create-family-user',{body:{email:address,password:$('newPass').value}})
   if(result.error){
    const info=await result.error.context?.json?.().catch(()=>null)
    throw Error(info?.message||'Could not create the account. Check your connection.')
   }
  }
  const {data,error}=await client.rpc('manage_family',{operation:operation==='create'?'list':operation,address})
  if(error)throw error
  if(v!==authVersion||!$('family').open)return
  $('members').replaceChildren()
  for(const entry of data){
   const row=add($('members'),'div','','row member')
   add(row,'span',entry.member_email)
   if(entry.owner)add(row,'b','Owner','push')
   else add(row,'button','Remove','push',()=>{
    if(confirm('Remove calendar access for '+entry.member_email+'? Their plans will stay.'))manage('remove',entry.member_email)
   })
  }
  feedback.textContent=operation==='list'?'':operation==='remove'?'Access removed.':'Access granted. Share the calendar link privately.'
  if(operation!=='list')$('address').value=''
 }catch(err){feedback.textContent=err.message}
 finally{$('grant').disabled=false;$('newPass').value=''}
}
function start(){
 $('home').insertBefore($('manage'),document.querySelector('.install'))
 document.querySelector('header').append($('logout'))
 client.auth.onAuthStateChange((event,session)=>{
  const v=++authVersion
  $('logout').hidden=!session
  if(!session||event==='SIGNED_OUT'){
   lockCalendar();$('login').hidden=false;$('message').textContent=''
  }else{
   if(event==='SIGNED_IN'&&session.user.id!==start.userId)lockCalendar()
   start.userId=session.user.id
   setTimeout(()=>checkAccess(v),0)
  }
 })
 $('manage').onclick=()=>{$('family').showModal();manage()}
 $('done').onclick=()=>$('family').close()
 $('family').onclose=()=>{$('newPass').value='';$('members').replaceChildren()}
 $('existing').onchange=()=>{
  const existing=$('existing').checked
  $('passwordRow').hidden=existing
  $('newPass').disabled=existing
  $('grant').textContent=existing?'Add existing account':'Create account'
 }
 $('familyForm').onsubmit=event=>{
  event.preventDefault()
  manage($('existing').checked?'add':'create',$('address').value.trim())
 }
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
  const [lookup,colors]=await Promise.all([client.from('family_aliases').select('alias,display_name'),client.from('family_colors').select('name_key,hex')])
  if(colors.error)throw colors.error
  const next=new Map((colors.data||[]).map(r=>[r.name_key,r.hex]))
  if(next.size!==memberColors.size||[...next].some(([k,v])=>memberColors.get(k)!==v)){memberColors=next;colorsChanged=true}
  if(lookup.error)throw lookup.error
  aliases=new Map((lookup.data||[]).map(r=>[r.alias,r.display_name]))
  const rows=[]
  for(let i=0;;i+=500){
   const {data:batch,error}=await table().select('*').order('id').range(i,i+499)
   if(error)throw error
   rows.push(...batch)
   if(batch.length<500)return rows
  }
 }
 const {remove,id,endDate,dates,...fields}=data
 fields.name=fields.name?.trim()
 let query
 if(remove)query=table().delete().eq('id',id)
 else if(fields.status){
  const rows=(dates||dateRange(fields.date,endDate||fields.date)).map(date=>({
   date,name:fields.name,status:fields.status,time:fields.time,id:date+'/'+fields.name.toLowerCase()
  }))
  const {error}=await table().upsert(rows)
  if(error)throw error
  return
 }
 else if(id)query=table().update(fields).eq('id',id)
 else query=table().insert({...fields,id:crypto.randomUUID()})
 const {error}=await query.select('id').single()
 if(error)throw error
}
