const fs=require('node:fs')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const nodes={}
const document={getElementById(id){return nodes[id]??={value:'',showModal(){},close(){},click(){this.onclick()},selectedIndex:0,classList:{toggle(){}}}}}
document.getElementById('league').value='FPL'
const localStorage={getItem(){},setItem(){}}
vm.runInNewContext(['data.js','europe.js','roles.js','formation.js','details.js','analysis.js','model.js','recommend.js','values.js','market.js','app.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+`
assert.equal(pool.length,339);assert(nodes.discover.hidden)
profile(pool[0])
assert.equal((nodes.bio.innerHTML.match(/<meter/g)||[]).length,6)
assert.equal((nodes.bio.innerHTML.match(/class="peer"/g)||[]).length,3)
for(const p of pool){
 assert(p.rates.every(Number.isFinite))
 assert.equal(similarity(p,p),100)
 const m=matches(pool,p)
 assert(m.length && m.every(q=>q.pos===p.pos&&q!==p))
 assert(m.every((q,i)=>!i||similarity(p,m[i-1])>=similarity(p,q)))
}
assert.equal(pool[0].rates[0],90*players[0].goals_scored/pool[0].min)
$('query').value='palmer'
render()
assert($('list').innerHTML.includes('Cole Palmer'))
$('star').onclick()
$('saved').onclick()
assert.equal($('count').textContent,'1 PLAYERS')
assert.equal(Object.keys(archive).length,15)
for(const key of Object.keys(archive)){
 $('league').value=key.slice(0,-5)
 $('year').value=key.slice(-4)
 loadSeason()
 for(const p of pool){
  assert(p.axes.every(k=>Number.isFinite(p.percent[k])),p.name)
  assert(p.totals.cmp<=p.totals.att)
  assert(p.totals.pct<=100)
  if(p.limited)assert.equal(statText(p,'actions'),'—')
 }
 for(const role of ['MID','DEF','GK','FWD']){
  nodes.role.value=role
  nodes.role.onchange()
  const p=pool.find(q=>q.pos===role)
  nodes.compare.value=matches(pool,p)[0].id
  report(p)
  assert(nodes.stats.innerHTML.includes('Pass completion'))
  assert(!nodes.stats.innerHTML.includes('NaN'))
 }
 nodes.role.value=''
 nodes.role.onchange()
 if(key==='Premier League 2025'){
  const rice=pool.find(p=>p.name==='Declan Rice')
  assert.equal(statText(rice,'pct'),'83.4%')
  assert.equal(statText(rice,'cmp',true),'1376')
  assert.equal(pool.find(p=>p.name==='Virgil van Dijk').totals.actions,311)
 }
 nodes.compare.value=''
 report(pool[0])
 for(const k of Object.keys(statNames)){
  assert(sortMetrics[k])
  assert.equal(!!sortMetrics[k+'90'],!percentages.has(k))
 }
 for(const [id,m] of Object.entries(sortMetrics)){
  nodes.sort.value=id
  updateColumns()
  assert(id==='minutes'||shownColumns.includes(id))
  const sorted=pool.slice().sort(compareDirectory)
  for(let i=1;i<sorted.length;i++){
   const prev=m.read(sorted[i-1]),next=m.read(sorted[i])
   if(next==null)continue
   assert(Number.isFinite(prev)&&Number.isFinite(next))
   assert(id==='ga'||id==='ga90'?prev<=next:prev>=next)
  }
 }
 setColumns('attack')
 assert(pool.every(p=>roleNames[p.role]))
 assert(pool.length>250 && !stars.size)
 assert(pool.every(p=>p.rank.every(Number.isFinite)))
 assert.equal(current.points,players[0].goals_scored+players[0].assists)
 profile(current)
 assert(nodes.bio.innerHTML.includes(players[0].club))
nodes.bargains.click()
const deals=leads(market,'','')
assert(deals.length>0)
for(const [i,p] of deals.entries()){
 assert(!i||p.gap<=deals[i-1].gap)
 assert(p.price<p.median && p.peers.length===7)
 assert(p.peers.every(q=>q.uid!==p.uid&&q.pos===p.pos&&q.key===key&&Math.abs(q.age-p.age)<=3))
 assert(p.peers.filter(q=>q.price>=p.median).length>=4)
 assert(p.peers.filter(q=>q.price<=p.median).length>=4)
 assert(p.date>=p.year+'-01-01'&&p.date<=p.year+'-06-30')
}
assert(leads(market,'MID','10').every(p=>p.pos==='MID'&&p.price<=10000000))
nodes.deals.onclick({target:{closest:()=>({dataset:{pick:deals[0].id}})}})
assert(nodes.bio.innerHTML.includes(deals[0].date))
report(pool[0])
nodes.abroad.checked=true
nodes.discover.click()
assert.equal(results.length,5)
assert(nodes.suggestions.innerHTML.includes(results[0].player.name))
const pick=results[0].player
nodes.suggestions.onclick({target:{closest:()=>({dataset:{result:0}})}})
assert.equal(current.id,pick.id)
assert.equal(nodes.league.value,pick.league)
assert(nodes.bio.innerHTML.includes(pick.club))
report(pool.find(p=>p.pos==='GK'))
assert(nodes.discover.hidden)
}
`,{assert,document,saves:localStorage,nodes})
console.log('ScoutIQ checks passed')









