import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8')
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!/^sb_publishable_[\w-]+$/.test(key))
 throw Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Secret keys are forbidden.')
const html=read('index.html').replace(/try\{memberColors=new Map.*catch\{\}/,'').replace('<main>','<main hidden>').replace('<script>',read('login.html')+'\n<script>')
 .replace(/async function api\(data\)[\s\S]*?async function refresh/,()=>read('cloud.js')+'\nasync function refresh')
 .replace('render();refresh();setInterval(refresh,15000)','start()')
 .replace('PROJECT_URL',url).replace('PUBLIC_KEY',key)
if(html.includes("fetch('/api'")||!html.includes('createClient('))throw Error('Cloud build failed')
new Function(html.split('<script>')[1].split('</script>')[0])
mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',html)
copyFileSync('node_modules/@supabase/supabase-js/dist/umd/supabase.js','dist/supabase.js')


for(const asset of ['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'])copyFileSync('docs/'+asset,'dist/'+asset)
