// Same-player vs different-player Gaussian distance model, fitted by position.
const featureNames=['Goals','Assists','xG','xAG','Progressive carries','Progressive passes']
const records=Object.entries(archive).flatMap(([key,rows])=>rows.map((row,id)=>({
 key,id,league:key.slice(0,-5),year:+key.slice(-4),uid:row[15],
 name:row[0],club:row[1],age:row[3],pos:row[4],role:roleData.roles[row[15]]||row[4],
 rates:[7,8,11,12,13,14].map(i=>90*row[i]/row[6])
})))
function gaps(a,b){
 return a.rates.map((x,i)=>(Math.sqrt(x)-Math.sqrt(b.rates[i]))**2)
}
function cohort(pos,year){
 // Use the longest stint when a player moved clubs.
 const unique=new Map()
 for(const p of records){
  if(p.pos!==pos||p.year!==year)continue
  const old=unique.get(p.uid)
  if(!old||archive[p.key][p.id][6]>archive[old.key][old.id][6])unique.set(p.uid,p)
 }
 return [...unique.values()]
}
function train(pos){
 const previous=cohort(pos,2023),next=cohort(pos,2024)
 const same=featureNames.map(()=>0),other=same.slice()
 let positives=0,negatives=0
 for(const a of previous){
  for(const b of next){
   const match=a.uid===b.uid
   const sum=match?same:other
   if(match) positives++
   else negatives++
   gaps(a,b).forEach((x,i)=>sum[i]+=x)
  }
 }
 // Negative log likelihood ratio, omitting constants shared by all candidates.
 const weights=same.map((s,i)=>Math.max(0,1/(s/positives)-1/(other[i]/negatives)))
 return {positives,weights}
}
const models=Object.fromEntries(['DEF','MID','FWD'].map(pos=>[pos,train(pos)]))
function distance(a,b,weights){
 return gaps(a,b).reduce((sum,x,i)=>sum+x*weights[i],0)
}
function recommend(a,year,abroad){
 const model=models[a.pos]
 if(!model)return []
 return cohort(a.pos,year)
  .filter(b=>b.uid!==a.uid&&(!abroad||b.league!==a.league))
  .map(b=>({player:b,cost:distance(a,b,model.weights)}))
  .sort((x,y)=>x.cost-y.cost).slice(0,5)
}
