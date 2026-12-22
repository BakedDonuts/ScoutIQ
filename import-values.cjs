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
const people=new Map()
for(const line of lines('players')){
 const cells=line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.slice(1,-1))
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
  const quote=prices[id+':'+year]
  if(!quote)continue
  if(owners.has(id)&&owners.get(id)!==row[15])throw Error('Ambiguous identity '+row[0])
  owners.set(id,row[15])
  values[row[15]+':'+year]=[...quote,id]
 }
}
console.log(Object.keys(values).length)
fs.writeFileSync('values.js','const values='+JSON.stringify(values))
