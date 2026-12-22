const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {createServer}=require('./server.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'scoutiq-test-'))
async function run(check){
 const {server,db}=await createServer(dir)
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const root='http://127.0.0.1:'+server.address().port
 const get=url=>fetch(root+url)
 const put=(key,value)=>getJSON(key,value)
 function getJSON(key,value){
  return fetch(root+'/api/preferences',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({key,value})})
 }
 try{await check(get,put)}
 finally{await new Promise(resolve=>server.close(resolve));await db.close()}
}
async function test(){
 const key='scoutiq:Premier League 2025'
 await run(async(get,put)=>{
  const html=await (await get('/')).text()
  assert(html.includes('client.js')&&!html.includes('data.js'))
  assert.equal((await get('/server.cjs')).status,404)
  const data=await (await get('/api/catalog')).json()
  assert.equal(Object.values(data.archive).flat().length,4796)
  assert.equal(Object.keys(data.values).length,4374)
  const players=await (await get('/api/players?q=Salah&competition=Premier%20League%202025')).json()
  assert(players.some(p=>p.name.includes('Salah')&&p.eur>0))
  assert.equal((await put(key,[0,1])).status,200)
  assert.equal((await put(key,[-1])).status,400)
  const squad={shape:'4-3-3',limit:500000000,picks:{FWD1:'Premier League 2025#0'}}
  const save=v=>put('scoutiq:xi:2025',v)
  assert.equal((await save(squad)).status,200)
  assert.equal((await save({...squad,limit:0})).status,400)
  assert.equal((await save({...squad,picks:{GK1:squad.picks.FWD1}})).status,400)
  assert.equal((await save({...squad,picks:{...squad.picks,FWD2:squad.picks.FWD1}})).status,400)
 })
 await run(async get=>{
  const state=await (await get('/api/preferences')).json()
  assert.deepEqual(state[key],[0,1])
  assert.equal(state['scoutiq:xi:2025'].limit,500000000)
 })
 console.log('Database and API checks passed')
}
test().catch(e=>{console.error(e.message,e.stack?.slice(0,450));process.exitCode=1})
.finally(()=>fs.rmSync(dir,{recursive:true,force:true}))
