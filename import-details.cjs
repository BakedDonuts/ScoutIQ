const fs=require('node:fs')
const read=require('./read-frame.cjs')
const archive=require('node:vm').runInNewContext(fs.readFileSync('europe.js','utf8')+';archive')
function table(file,width,url,fields){
 const c=read(file+'.rds',width),map=new Map()
 c[0].forEach((year,i)=>{
  if(year<2023||year>2025)return
  const key=[year,c[1][i],c[url][i].split('/')[5]].join('|')
  map.set(key,fields.map(j=>c[j][i]))
 })
 return map
}
const pass=table('passing',37,31,[9,10,26,27,28])
const shot=table('shooting',27,26,[10,11])
const def=table('defense',26,25,[9,10,21,18,23])
const misc=table('misc',26,25,[21,22,23])
const keeper=table('keepers',28,27,[12,14,15,16,20,21])
const csv=fs.readFileSync('season25.csv','utf8').trim().split(/\r?\n/)
const header=csv.shift().split(',')
const full=new Map()
for(const line of csv){
 const row=line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
 if(row.length!==header.length)throw Error('CSV width')
 const key=[row[1],row[4],row[10]].join('|')
 if(full.has(key))throw Error(key)
 full.set(key,row.map(x=>x===''?null:Number(x)))
}
const output={}
let gaps=0
for(const [group,rows] of Object.entries(archive)){
 const year=+group.slice(-4)
 output[group]=rows.map(([name,club,,,pos,,minutes,,,,,,,,,uid])=>{
  const key=[year,club,uid].join('|'),row=full.get([name,club,minutes].join('|'))
  const fromCSV=(...names)=>names.map(n=>row?.[header.indexOf(n)])
  const defense=year===2025?fromCSV('Tkl','TklW','Int','Blocks_stats_defense','Clr'):def.get(key)
  const duels=year===2025?fromCSV('Recov','Won','Lost_stats_misc'):misc.get(key)
  const saves=year===2025?fromCSV('GA','SoTA','Saves','Save%','CS','CS%'):keeper.get(key)
  const stats=[...pass.get(key),...shot.get(key),...defense,...duels,...(pos==='GK'?saves:[])]
  if(stats.some(v=>!Number.isFinite(v)||v<0)){
   if(gaps++<5)console.log(group,name,stats)
  }
  return stats
 })
}
console.log({gaps})
fs.writeFileSync('details.js','const detailsData='+JSON.stringify(output))
