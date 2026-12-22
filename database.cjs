const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
function snapshot(file,name){
 return vm.runInNewContext(fs.readFileSync(path.join(__dirname,file),'utf8')+';'+name)
}
async function openDatabase(location){
 let db
 if(location.startsWith('postgres')){
  const {Client}=require('pg')
  db=new Client({connectionString:location})
  await db.connect()
  db.close=()=>db.end()
 }else{
  const {PGlite}=require('@electric-sql/pglite')
  db=new PGlite(location)
 }
 try{
  await db.query('BEGIN')
  for(const sql of fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8').split(';')){
   if(sql.trim())await db.query(sql)
  }
  if(!(await db.query('SELECT 1 FROM scoutiq.stats LIMIT 1')).rows.length){
   const archive=snapshot('europe.js','archive')
   const quotes=snapshot('values.js','values')
   const data=Object.entries(archive).flatMap(([group,rows])=>rows.map((row,id)=>({group,id,row})))
   await db.query(`INSERT INTO scoutiq.stats
    SELECT item->>'group',(item->>'id')::int, r->>15,r->>0,r->>1,r->>4,
    (r->>6)::int,(r->>7)::int,(r->>8)::int,r
    FROM jsonb_array_elements($1::jsonb) item
    CROSS JOIN LATERAL (SELECT item->'row' AS r) AS source`,[JSON.stringify(data)])
   await db.query(`INSERT INTO scoutiq.valuations
    SELECT split_part(key,':',1),split_part(key,':',2)::int,(value->>0)::int,
    (value->>1)::date,value->>2 FROM jsonb_each($1::jsonb)`,[JSON.stringify(quotes)])
   await db.query(`INSERT INTO scoutiq.fantasy SELECT ordinality-1,value
    FROM jsonb_array_elements($1::jsonb) WITH ORDINALITY`,[JSON.stringify(snapshot('data.js','fantasy'))])
  }
  await db.query('COMMIT')
  return db
 }catch(e){
  await db.query('ROLLBACK').catch(()=>{})
  await db.close()
  throw e
 }
}
async function catalog(db){
 const archive={},values={}
 for(const row of (await db.query('SELECT competition, payload FROM scoutiq.stats ORDER BY competition,slot')).rows){
  ;(archive[row.competition]??=[]).push(row.payload)
 }
 for(const r of (await db.query('SELECT uid,season,eur,quoted::text,tm FROM scoutiq.valuations')).rows){
  values[r.uid+':'+r.season]=[r.eur,r.quoted,r.tm]
 }
 const fantasy=(await db.query('SELECT payload FROM scoutiq.fantasy ORDER BY slot')).rows.map(r=>r.payload)
 return {archive,values,fantasy}
}
module.exports={openDatabase,catalog}
