const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const {openDatabase,catalog}=require('./database.cjs')
const {roles}=require('./roles.js')
const {formation,canPlay}=require('./formation.js')
const assets=new Set(['style.css','roles.js','client.js','details.js','analysis.js','model.js','recommend.js','market.js','app.js','formation.js','squad.js'])
function valid(key,value,data){
 if(typeof key!=='string')return false
 const rows=key==='scoutiq23'?data.fantasy:key.startsWith('scoutiq:')&&data.archive[key.slice(8)]
 if(Array.isArray(rows))return Array.isArray(value)&&new Set(value).size===value.length&&
  value.every(id=>Number.isInteger(id)&&id>=0&&id<rows.length)
 if(!/^scoutiq:xi:202[345]$/.test(key)||!value)return false
 const {limit,picks,shape}=value
 if(!['4-3-3','4-4-2','3-5-2','3-4-3','5-3-2','4-2-3-1'].includes(shape)||
  !Number.isInteger(limit)||limit<0||limit>1e11||!picks||typeof picks!=='object'||Array.isArray(picks))return false
 const slots=formation(shape).flat(),seen=new Set()
 let spent=0
 for(const [slot,ref] of Object.entries(picks)){
  if(!slots.includes(slot)||typeof ref!=='string')return false
  const [group,id]=ref.split('#')
  if(!group.endsWith(' '+key.slice(-4))||!/^\d+$/.test(id)||ref!==group+'#'+id)return false
  const row=data.archive[group]?.[id]
  if(!row||!canPlay(shape,slot,row[4],roles[row[15]]||row[4])||seen.has(row[15]))return false
  const price=data.values[row[15]+':'+key.slice(-4)]?.[0]
  if(!price)return false
  seen.add(row[15])
  spent+=price
 }
 return spent<=limit
}
async function createServer(location){
 const db=await openDatabase(location)
 const data=await catalog(db)
 const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
  .replace(/<script>const saves=localStorage[\s\S]*?<\/html>/,'<script src="client.js"></script></html>')
  .replace('<main class="wrap">','<main class="wrap"><div id="sync" role="status">Loading PostgreSQL…</div>')
 const server=http.createServer(async(req,res)=>{
  function send(code,body,type='application/json'){
   res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'})
   res.end(type==='application/json'?JSON.stringify(body):body)
  }
  try{
   const host=req.headers.host
   if(!['127.0.0.1','localhost'].includes(host?.split(':')[0]))return send(403,{error:'Local only'})
   const url=new URL(req.url,'http://localhost')
   const route=url.pathname,q=url.searchParams
   if(req.method==='PUT'&&route==='/api/preferences'){
    if((req.headers.origin&&req.headers.origin!=='http://'+host)||req.headers['content-type']!=='application/json')return send(403,{error:'Expected local JSON'})
    let raw=''
    for await(const part of req){
     raw+=part
     if(raw.length>32768)return send(413,{error:'Too large'})
    }
    let body
    try{body=JSON.parse(raw)}catch{return send(400,{error:'Invalid JSON'})}
    if(!body||!valid(body.key,body.value,data))return send(400,{error:'Invalid shortlist or squad'})
    await db.query(`INSERT INTO scoutiq.preferences(key,payload) VALUES($1,$2::jsonb)
      ON CONFLICT(key) DO UPDATE SET payload=excluded.payload,updated_at=now()`,[body.key,JSON.stringify(body.value)])
    return send(200,{saved:true})
   }
   if(req.method!=='GET')return send(405,{error:'Method not supported'})
   if(route==='/'||route==='/index.html')return send(200,html,'text/html')
   if(assets.has(route.slice(1)))return send(200,fs.readFileSync(path.join(__dirname,route.slice(1))),route.endsWith('.css')?'text/css':'text/javascript')
   if(route==='/api/catalog')return send(200,data)
   if(route==='/api/preferences'){
    const result=await db.query('SELECT key,payload FROM scoutiq.preferences')
    return send(200,Object.fromEntries(result.rows.map(r=>[r.key,r.payload])))
   }
   if(route==='/api/players'){
    const result=await db.query(`SELECT s.uid,s.competition,s.slot,s.name,s.club,s.position,s.minutes,s.goals,s.assists,v.eur,v.quoted::text
      FROM scoutiq.stats s LEFT JOIN scoutiq.valuations v
      ON v.uid=s.uid AND v.season=right(s.competition,4)::int
      WHERE ($1::text IS NULL OR s.competition=$1)
      AND ($2::text IS NULL OR s.position=$2)
      AND ($3::text IS NULL OR s.uid=$3)
      AND strpos(lower(s.name||' '||s.club),lower($4))>0
      ORDER BY s.goals+s.assists DESC,s.competition,s.slot LIMIT 100`,
      [q.get('competition'),q.get('position'),q.get('uid'),q.get('q')||''])
    return send(200,result.rows.map(p=>({...p,role:roles[p.uid]||p.position})))
   }
   send(404,{error:'Not found'})
  }catch(e){console.error(e.message);send(500,{error:'Server error'})}
 })
 return {server,db}
}
module.exports={createServer}
if(require.main===module){
 const location=process.env.SCOUTIQ_DATABASE_URL||path.join(__dirname,'.scout-db')
 createServer(location).then(({server,db})=>{
  server.listen(+(process.env.PORT||3030),'127.0.0.1',()=>console.log('ScoutIQ ready at http://127.0.0.1:'+server.address().port))
  process.once('SIGINT',()=>server.close(()=>db.close()))
 }).catch(e=>{console.error(e.message);process.exitCode=1})
}

