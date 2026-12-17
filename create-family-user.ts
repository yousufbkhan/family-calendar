import {createClient} from 'npm:@supabase/supabase-js@2.120.1'
const headers={'Access-Control-Allow-Origin':'https://yousufbkhan.github.io','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers})
 const reply=(message:string,status=400)=>Response.json({message},{headers,status})
 const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1]
 if(!token||req.method!=='POST')return reply('Sign in required',401)
 const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
 const {data:{user},error}=await admin.auth.getUser(token)
 if(error||!user)return reply('Sign in required',401)
 const {data}=await admin.from('family_access').select('is_owner').eq('user_id',user.id).maybeSingle()
 if(!data?.is_owner)return reply('Owner access required',403)
 const body=await req.json().catch(()=>null)
 if(typeof body?.email!=='string'||typeof body?.password!=='string'||body.password.length<12)return reply('Enter an email and at least 12 password characters.')
 const result=await admin.auth.admin.createUser({email:body.email.trim(),password:body.password,email_confirm:true})
 if(result.error)return reply(result.error.message)
 const saved=await admin.from('family_access').insert({user_id:result.data.user.id})
 if(saved.error)return reply('Account created. Choose Add existing to grant access.')
 return reply('Account ready',200)
})