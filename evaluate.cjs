const fs=require('node:fs')
const vm=require('node:vm')
const assert=require('node:assert/strict')
vm.runInNewContext(['europe.js','roles.js','recommend.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+`
let n=0,hits=0,baseline=0
for(const [pos,{weights,positives}] of Object.entries(models)){
 assert(positives>0&&weights.every(Number.isFinite))
 const candidates=cohort(pos,2025)
 const equal=weights.map(()=>1)
 console.log(pos,positives)
 for(const a of cohort(pos,2024)){
  const target=candidates.find(b=>b.uid===a.uid)
  if(!target)continue
  n++
  function topTen(w){
   const d=distance(a,target,w)
   return candidates.filter(b=>distance(a,b,w)<=d).length<=10
  }
  if(topTen(weights))hits++
  if(topTen(equal))baseline++
 }
}
console.log({n,hits,baseline})
for(const key of Object.keys(archive)){
 const a=records.find(p=>p.key===key&&p.pos==='FWD')
 for(const year of [2023,2024,2025]){
  const list=recommend(a,year,true)
  assert.equal(list.length,5)
  assert.equal(new Set(list.map(x=>x.player.uid)).size,5)
  list.forEach(({player:b,cost},i)=>{
   assert(b.pos===a.pos&&b.year===year&&b.uid!==a.uid&&a.league!==b.league)
   assert(Number.isFinite(cost)&&(!i||cost>=list[i-1].cost))
  })
 }
}
`,{assert,console})
