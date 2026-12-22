function squadPool(year){
 const saved=new Set()
 const group=records.filter(p=>p.year===year)
 for(const key of new Set(group.map(p=>p.key))){
  for(const id of JSON.parse(saves.getItem('scoutiq:'+key)||'[]')){
   if(archive[key][id])saved.add(archive[key][id][15])
  }
 }
 return group.filter(p=>values[p.uid+':'+year]).map(p=>({
  ...p,ref:p.key+'#'+p.id,price:values[p.uid+':'+year][0],
  minutes:archive[p.key][p.id][6],saved:saved.has(p.uid)
 }))
}
function spent(lineup){
 return Object.values(lineup).reduce((total,p)=>total+p.price,0)
}
function eligible(lineup,slot,p,cap){
 return slot.startsWith(p.pos)&&spent(lineup)-(lineup[slot]?.price||0)+p.price<=cap&&
  !Object.values(lineup).some(q=>q.uid===p.uid)
}
let xi,activeSlot,roster,saveKey,limit
function saveXI(){
 const picks=Object.fromEntries(Object.entries(xi).map(([slot,p])=>[slot,p.ref]))
 saves.setItem(saveKey,JSON.stringify({picks,limit,shape:$('shape').value}))
}
function showXI(){
 const year=+$('year').value
 saveKey='scoutiq:xi:'+year
 roster=squadPool(year)
 const state=JSON.parse(saves.getItem(saveKey)||'{}')
 $('shape').value=state.shape||'4-3-3'
 limit=state.limit??500000000
 $('cap').value=limit/1e6
 xi={}
 const slots=formation($('shape').value).flat()
 for(const slot of slots){
  const p=roster.find(q=>q.ref===state.picks?.[slot])
  if(p&&eligible(xi,slot,p,limit))xi[slot]=p
 }
 activeSlot=slots.find(s=>!xi[s])||slots[0]
 $('squadSeason').textContent=(year-1)+'–'+String(year).slice(-2)+' · All five leagues'
 $('savedOnly').checked=false
 $('findPlayer').value=''
 paintXI()
 $('squad').showModal()
 $('squad').scrollTop=0
}
function paintXI(){
 const used=spent(xi)
 $('balance').textContent=Object.keys(xi).length+'/11 selected · '+money(used)+' spent · '+money(limit-used)+' left'
 $('field').innerHTML=formation($('shape').value).map(line=>
  '<div>'+line.map(slot=>{
   const p=xi[slot]
   return `<button data-slot="${slot}" aria-pressed="${slot===activeSlot}" title="${p?.name||slot}">
    <i>${slot.slice(0,-1)}</i><b>${p?p.name:'＋'}</b><span>${p?money(p.price):'Add'}</span></button>`
  }).join('')+'</div>').join('')
 $('slotName').textContent=activeSlot+' · '+(xi[activeSlot]?.name||'Vacant')
 $('drop').hidden=!xi[activeSlot]
 choicesXI()
}
function choicesXI(){
 const search=clean($('findPlayer').value.trim())
 const order=[(a,b)=>b.price-a.price,(a,b)=>a.price-b.price,(a,b)=>b.minutes-a.minutes][$('orderXI').selectedIndex]
 const rows=roster.filter(p=>eligible(xi,activeSlot,p,limit)&&(!$('savedOnly').checked||p.saved)&&
  clean(p.name+' '+p.club).includes(search)).sort(order)
 $('pickList').innerHTML=rows.map(p=>`<button data-ref="${p.ref}"><span>${p.saved?'★ ':''}${p.name}<sub>${p.club} · ${p.league}</sub></span><b>${money(p.price)}</b></button>`).join('')||
  '<p>No eligible players. Check your filters and remaining budget.</p>'
 $('pickList').scrollTop=0
}
$('buildXI').onclick=showXI
$('field').onclick=e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 activeSlot=btn.dataset.slot
 $('findPlayer').value=''
 paintXI()
 $('findPlayer').focus({preventScroll:true})
}
$('pickList').onclick=e=>{
 const ref=e.target.closest('button')?.dataset.ref
 const p=roster.find(q=>q.ref===ref)
 if(!p||!eligible(xi,activeSlot,p,limit))return
 xi[activeSlot]=p
 activeSlot=formation($('shape').value).flat().find(s=>!xi[s])||activeSlot
 $('findPlayer').value=''
 saveXI()
 paintXI()
}
$('shape').onchange=()=>{
 const slots=formation($('shape').value).flat()
 const lost=Object.keys(xi).filter(s=>!slots.includes(s))
 if(lost.length&&!confirm('Remove '+lost.map(s=>xi[s].name).join(', ')+' to fit this formation?')){
  $('shape').value=JSON.parse(saves.getItem(saveKey)).shape
  return
 }
 for(const slot of lost)delete xi[slot]
 activeSlot=slots.find(s=>!xi[s])||slots[0]
 saveXI()
 paintXI()
}
$('cap').onchange=()=>{
 const next=Math.round($('cap').valueAsNumber*1e6)
 if(!$('cap').checkValidity()||next<spent(xi)){
  $('cap').value=limit/1e6
  $('balance').textContent='Enter a valid budget of at least '+money(spent(xi))+'. Budget unchanged.'
  return
 }
 limit=next
 saveXI()
 paintXI()
}
$('drop').onclick=()=>{delete xi[activeSlot];saveXI();paintXI()}
$('resetXI').onclick=()=>{
 if(!confirm('Clear this season’s starting eleven?'))return
 xi={}
 activeSlot='FWD1'
 saveXI()
 paintXI()
}
for(const id of ['findPlayer','savedOnly','orderXI'])$(id).oninput=choicesXI


