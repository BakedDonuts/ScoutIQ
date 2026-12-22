const metrics = ['goals_scored','assists','creativity','threat','influence','bonus']
function prepare(rows, fields=metrics){
  const pool=rows.map((p,id)=>({
    id,name:p.first_name+' '+p.second_name,pos:p.element_type,
    min:+p.minutes,points:+p.total_points,
    rates:fields.map(k=>90*p[k]/p.minutes)
  }))
  for(const p of pool){
    const peers=pool.filter(q=>q.pos===p.pos)
    p.rank=p.rates.map((v,i)=>100*peers.filter(q=>q.rates[i]<v).length/(peers.length-1))
  }
  return pool
}
function similarity(a,b){
  if(a.axes){
   const keys=a.axes.filter(k=>Number.isFinite(a.percent[k])&&Number.isFinite(b.percent[k]))
   if(keys.length<4)return -1
   return 100-Math.sqrt(keys.reduce((s,k)=>s+(a.percent[k]-b.percent[k])**2,0)/keys.length)
  }
  return 100-Math.sqrt(a.rank.reduce((s,v,i)=>s+(v-b.rank[i])**2,0)/metrics.length)
}
function matches(pool,a){
  return pool.filter(p=>p!==a && p.pos===a.pos).sort((b,c)=>similarity(a,c)-similarity(a,b))
}
