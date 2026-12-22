const fs=require('node:fs')
const vm=require('node:vm')
const {gunzipSync}=require('node:zlib')
const archive=vm.runInNewContext(fs.readFileSync('europe.js','utf8')+';archive')
function lines(file){
 return gunzipSync(fs.readFileSync(file+'.csv.gz')).toString().trim().split(/\r?\n/).slice(1)
}
function key(name,born){
 return name.normalize('NFD').toLowerCase().replace(/\p{M}|[\s.'’-]/gu,'')+':'+born
}
const codes={'Centre-Forward':'ST','Second Striker':'SS','Left Winger':'LW','Right Winger':'RW',
 'Attacking Midfield':'CAM','Central Midfield':'CM','Defensive Midfield':'CDM',
 'Left Midfield':'LM','Right Midfield':'RM','Left-Back':'LB','Right-Back':'RB','Centre-Back':'CB',Goalkeeper:'GK'}
const roles={},byId={},people=new Map()
for(const line of lines('players')){
 const cells=line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.slice(1,-1))
 byId[cells[0]]=codes[cells[11]]
 const k=key(cells[3],cells[10].slice(0,4))
 people.set(k,people.has(k)?null:cells[0])
}
const prices={}
for(const line of lines('player_valuations')){
 const [id,date,value]=line.split(',',3).map(x=>x.slice(1,-1))
 const year=+date.slice(0,4)
 if(year<2023||year>2025||date>year+'-06-30'||!(+value>0))continue
 const k=id+':'+year
 if(!prices[k]||date>prices[k][1])prices[k]=[+value,date]
}
const values={},owners=new Map()
for(const [group,rows] of Object.entries(archive)){
 const year=group.slice(-4)
 for(const row of rows){
  const id=people.get(key(row[0],row[16]))
  if(id&&byId[id])roles[row[15]]=byId[id]
  const quote=prices[id+':'+year]
  if(!quote)continue
  if(owners.has(id)&&owners.get(id)!==row[15])throw Error('Ambiguous identity '+row[0])
  owners.set(id,row[15])
  values[row[15]+':'+year]=[...quote,id]
 }
}
console.log(Object.keys(values).length)
fs.writeFileSync('values.js','const values='+JSON.stringify(values))

const fantasy=vm.runInNewContext(fs.readFileSync('data.js','utf8')+';fantasy')
const names=new Map()
for(const row of archive['Premier League 2024']){
 const k=key(row[0],'')
 names.set(k,names.has(k)?null:roles[row[15]])
}
const fplRoles=fantasy.map(p=>names.get(key(p.first_name+' '+p.second_name,''))||null)
fs.writeFileSync('roles.js','const roleData='+JSON.stringify({roles,fplRoles})+';\nif(typeof module!=="undefined")module.exports=roleData\n')
console.log(Object.keys(roles).length,fplRoles.filter(Boolean).length)
