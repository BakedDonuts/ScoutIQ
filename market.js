const $=id=>document.getElementById(id)
const money=n=>'€'+Number((n/1e6).toFixed(3))+'m'
function valueReports(key){
 const group=records.filter(p=>p.key===key).map(p=>{
  const [price,date,tm]=values[p.uid+':'+p.year]||[]
  return {...p,price,date,tm}
 })
 return group.map(p=>{
  if(!p.price||!models[p.pos])return p
  const peers=group.filter(q=>q.price&&q.uid!==p.uid&&q.pos===p.pos&&Math.abs(q.age-p.age)<=3)
   .map(q=>({...q,cost:distance(p,q,models[p.pos].weights)}))
   .sort((a,b)=>a.cost-b.cost).slice(0,7)
  if(peers.length<7)return p
  const median=peers.map(q=>q.price).sort((a,b)=>a-b)[3]
  return {...p,peers,median,gap:1-p.price/median}
 })
}
function leads(reports,role,budget){
 return reports.filter(p=>p.gap>0&&(!role||(p.pos===role||p.role===role))&&(!budget||p.price<=+budget*1e6))
  .sort((a,b)=>b.gap-a.gap||b.median-a.median)
}
function quoteLine(p){
 if(!p)return ''
 if(!p.price)return 'Historical valuation unavailable'
 return `<b>${money(p.price)}</b> · ${p.date} · <a target="_blank" rel="noopener" href="https://www.transfermarkt.com/player/marktwertverlauf/spieler/${p.tm}">Transfermarkt</a>`
}
function valuation(p){
 if(!p)return ''
 return `<div class="valuation">${quoteLine(p)}
 ${p.peers?`<details><summary>${money(p.median)} peer median · ${p.gap===0?'at median':Math.abs(100*p.gap).toFixed(1)+'% '+(p.gap>0?'below':'above')}</summary>
 <p>Seven closest statistical profiles in this league, season and position, within three years of age.</p>
 ${p.peers.map(q=>`<article><span>${q.name} · ${q.age}</span><span>${money(q.price)} · ${q.date}</span></article>`).join('')}</details>`:p.price?'<p>Insufficient comparable outfield players.</p>':''}</div>`
}
let market=[]
function renderDeals(){
 const list=leads(market,$('marketRole').value,$('budget').value)
 $('dealCount').textContent=context+' · '+list.length+' candidates'
 $('deals').innerHTML=list.map(p=>`<button data-pick="${p.id}"><span><b>${p.name}</b><sub>${p.club} · ${p.role} · Age ${p.age}</sub></span>
 <span>${money(p.price)}<sub>vs ${money(p.median)}</sub></span><strong>${(100*p.gap).toFixed(1)}% below</strong></button>`).join('')||'<p>No candidates match. Try a higher budget or another position.</p>'
}
$('bargains').onclick=()=>{
 renderDeals()
 $('marketDialog').showModal()
 $('marketDialog').scrollTop=0
}
$('marketRole').onchange=$('budget').onchange=renderDeals
$('deals').onclick=e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 $('marketDialog').close()
 setView(false)
 report(pool[+btn.dataset.pick])
 $('open').click()
}
