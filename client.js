// Hosted mode keeps the synchronous UI cache and serializes database writes.
;(async function start(){
 const status=document.getElementById('sync')
 const main=document.querySelector('.grid')
 main.inert=true
 async function request(url,options){
  const response=await fetch(url,options)
  if(!response.ok)throw Error('Request failed: '+response.status)
  return response.json()
 }
 try{
  const [catalog,cache]=await Promise.all([request('/api/catalog'),request('/api/preferences')])
  let pending=Promise.resolve(),revision=0
  const failures=new Set()
  const saves={
   getItem(key){return JSON.stringify(cache[key])},
   setItem(key,json){
    const value=JSON.parse(json)
    cache[key]=value
    const id=++revision
    status.textContent='Saving…'
    pending=pending.then(async()=>{
     try{
      await request('/api/preferences',{method:'PUT',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({key,value}),keepalive:true})
      failures.delete(key)
     }catch{failures.add(key)}
     if(id===revision)status.textContent=failures.size?'Changes not saved. Check the server and try again.':'Saved to PostgreSQL'
    })
   }
  }
  Object.assign(window,catalog,{saves})
  for(const file of ['roles','formation','details','analysis','model','recommend','market','app','squad']){
   await new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src=file+'.js'
    script.onload=resolve
    script.onerror=reject
    document.body.append(script)
   })
  }
  main.inert=false
  status.textContent='PostgreSQL connected'
 }catch(e){
  status.textContent='Could not load ScoutIQ. Check the server and refresh.'
  console.error(e)
 }
})()
