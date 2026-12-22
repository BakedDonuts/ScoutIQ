let explicitSort=false
let pool,players,labels,context,storageKey,scoreLabel,stars
function loadSeason(){
 const league=$('league').value
 const fpl=league==='FPL'
 if(fpl) $('year').value='2024'
 $('year').disabled=fpl
 const year=+$('year').value
 const key=league+' '+year
 market=fpl?[]:valueReports(key)
 $('bargains').hidden=fpl
 context=league+' · '+(year-1)+'–'+String(year).slice(2)
 $('context').textContent=context+' · 900+ min'
 storageKey=fpl?'scoutiq23':'scoutiq:'+key
 stars=new Set(JSON.parse(saves.getItem(storageKey)||'[]'))
 players=fpl?fantasy:archive[key].map(([name,club,nation,age,pos,games,min,g,a,y,r,xg,xag,carries,passes])=>{
  const [first_name,...rest]=name.split(' ')
  return {first_name,second_name:rest.join(' '),club,nation,age,games,minutes:min,
   element_type:pos,total_points:g+a,goals_scored:g,assists:a,yellow_cards:y,red_cards:r,xg,xag,carries,passes}
 })
 labels=fpl?['Goals','Assists','Creativity','Threat','Influence','Bonus']:['Goals','Assists','xG','xAG','PrgC','PrgP']
 pool=prepare(players,fpl?metrics:['goals_scored','assists','xg','xag','carries','passes'])
 for(const p of pool){
  const specific=fpl?roleData.fplRoles[p.id]:roleData.roles[archive[key][p.id][15]]
  p.role=specific||p.pos
 }
 scoreLabel=fpl?'FPL points':'Goals + assists'
 if(!fpl)attachStats(pool,key)
 $('view').hidden=fpl
 $('query').placeholder=fpl?'Search players…':'Player, club or country code…'
 setColumns('attack')
 current=pool[0]
 setView(false)
 report(current)
}
function info(row){
 return row.club?[row.club,row.nation,'Age '+row.age,row.games+' games'].join(' · '):''
}
const roleOptions=Object.entries(roleNames)
 .filter(([code])=>!['GK','FWD','MID','DEF','LWB','RWB'].includes(code))
 .map(([code,label])=>`<option value="${code}">${code} · ${label}</option>`).join('')
for(const field of ['role','marketRole']){
 $(field).innerHTML+='<optgroup label="Primary position">'+roleOptions+'</optgroup>'
}
const positions={MID:'Midfielder',FWD:'Forward',DEF:'Defender',GK:'Goalkeeper'}
let current, only=false

const clean=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
function render(){

 const rows=pool.filter(p=>(!only||stars.has(p.id))&&(!$('role').value||p.pos===$('role').value||p.role===$('role').value)&&clean([p.name,players[p.id].club,players[p.id].nation].join(" ")).includes(clean($('query').value.trim()))).sort(compareDirectory)
 $('count').textContent=rows.length+' PLAYERS'
 $('total').textContent=stars.size
 $('saved').classList.toggle('active',only)
 $('all').classList.toggle('active',!only)
 $('list').innerHTML=rows.map(p=>{
  const initials=players[p.id].first_name.charAt(0)+players[p.id].second_name.charAt(0)
  return `<button class="row ${p===current?'active':''}" data-id="${p.id}">
   <b><i aria-hidden="true">${initials}</i><span>${p.name}${stars.has(p.id)?' ★':''}<sub>${players[p.id].club||""}</sub></span></b>
   <em title="${roleNames[p.role]}" class="${p.pos}">${p.role}</em><span class="${$('sort').value==='minutes'?'ordered':''}">${p.min}</span>
   ${cells(p)}</button>`
 }).join('')||'<p style="padding:16px">No players found. Change filters or save players to your shortlist.</p>'
}
function report(p){
 current=p
 $('quote').innerHTML=valuation(market[p.id])
 $('discover').hidden=!players[p.id].club||p.pos==='GK'
 const row=players[p.id]
 $('profile').textContent=p.name
 $('star').textContent=stars.has(p.id)?'★ Saved':'☆ Save'
 $('minutes').textContent=roleNames[p.role]+' ('+p.role+') • '+p.min+' min'+(row.club?' · '+row.club:'')
 $('summary').innerHTML=p.axes?roleSummary(p):[scoreLabel,'Goals','Assists',row.club?'Games':'Clean sheets'].map((label,i)=>
  `<div><b>${[p.points,row.goals_scored,row.assists,row.games??row.clean_sheets][i]}</b>${label}</div>`).join('')
 $('compare').innerHTML=matches(pool,p).map(q=>'<option value="'+q.id+'">'+q.name+' ('+q.role+') · '+similarity(p,q).toFixed(1)+'% match</option>').join('')
 draw()
 render()
}
$('star').onclick=()=>{
 const id=current.id
 if(stars.has(id)) stars.delete(id)
 else stars.add(id)
 saves.setItem(storageKey,JSON.stringify([...stars]))
 $('star').textContent=stars.has(id)?'★ Saved':'☆ Save'
 render()
}
function profile(p){
 const peers=pool.filter(q=>q.pos===p.pos)
 const rank=1+peers.filter(q=>q.points>p.points).length
 const r=players[p.id]
 $('bio').innerHTML=`<small>${context}</small>
 <h2 id="name">${p.name}</h2>
 <b>${roleNames[p.role]} (${p.role}) · ${p.axes?p.pos+" comparison group":"#"+rank+" of "+peers.length+" by "+scoreLabel}</b>
 <p>${info(r)}</p><p>${p.min} minutes · ${r.yellow_cards} yellow cards · ${r.red_cards} red cards</p>
 ${valuation(market[p.id])}${p.axes?'<h3>Season breakdown</h3>'+statsTable(p):''}<h3>Position percentiles</h3>
 <p>Share of other ${positions[p.pos].toLowerCase()}s behind this player on each available rate or percentage.</p>
 ${p.axes?percentileRows(p):labels.map((label,i)=>`<div class="flex">${label}<b>${p.rank[i].toFixed(1)}%</b></div><meter aria-label="${label}" max="100" value="${p.rank[i]}"></meter>`).join('')}
 <h3>Closest profiles</h3>
 ${matches(pool,p).slice(0,3).map(q=>`<button class="peer" data-id="${q.id}">${q.name} (${q.role})<b>${similarity(p,q).toFixed(1)}%　→</b></button>`).join('')}`
 $('detail').scrollTop=0
}
$('open').onclick=()=>{profile(current);$('detail').showModal()}
$('bio').onclick=e=>{
 const row=e.target.closest('button')
 if(row){report(pool[+row.dataset.id]);profile(current)}
}
function draw(){const b=pool[+$('compare').value],a=current
 $("legend").innerHTML="<span>● "+a.name+"</span><span>● "+b.name+"</span>"
 const radar=a.axes?a.axes.map(k=>axisText[k]||statNames[k]):labels
 const coords=p=>a.axes?a.axes.map(k=>p.percent[k]):p.rank
 const complete=[...coords(a),...coords(b)].every(Number.isFinite)
 const xy=(r,i)=>[200+r*Math.sin(i*Math.PI/3),136-r*Math.cos(i*Math.PI/3)]
 const polygon=(values,color)=>'<polygon points="'+values.map(xy).join(' ')+'" fill="'+color+'" fill-opacity=".13" stroke="'+color+'" stroke-width="2"/>'
 $('chart').innerHTML=!complete?'<p>Radar unavailable for incomplete records. Compare available stats below.</p>':'<svg viewBox="0 0 400 270" role="img" aria-label="Position percentile comparison">'+[25,50,75,100].map(r=>polygon(labels.map(()=>r),'#cbded6')).join('')+polygon(coords(b),'#525fc1')+polygon(coords(a),'#00785d')+radar.map((l,i)=>{
 const [x,y]=xy(124,i)
 return '<text text-anchor="middle" fill="#354e47" x="'+x+'" y="'+(y+5)+'">'+l+'</text>'
 }).join('')+'</svg>'
 $('stats').innerHTML=a.axes?statsTable(a,b):labels.map((l,i)=>'<article><em>'+a.rates[i].toFixed(2)+'</em>'+l+'<strong>'+b.rates[i].toFixed(2)+'</strong></article>').join('')
}
$('list').onclick=e=>{
 const row=e.target.closest('button')
 if(!row)return
 report(pool[+row.dataset.id])
 if(matchMedia('(max-width:850px)').matches) $('report').scrollIntoView()
}
function setView(saved){
 explicitSort=false
 only=saved
 $('query').value=$('role').value=''
 setColumns('attack')
 $('list').scrollTop=0
 render()
}
$('all').onclick=()=>setView(false)
$('saved').onclick=()=>setView(true)
$('compare').onchange=draw
$('view').onchange=()=>{explicitSort=false;setColumns($('view').value);$('list').scrollTop=0;render()}
$('role').onchange=()=>{
 const code=$('role').value
 const group=primaryGroup[code]||code
 if(!explicitSort)setColumns($('view').hidden?'attack':({DEF:'defense',MID:'passing',GK:'keeping'}[group]||'attack'))
 $('list').scrollTop=0
 render()
}
$('sort').onchange=()=>{explicitSort=true;updateColumns();$('list').scrollTop=0;render()}
$('query').oninput=()=>{$('list').scrollTop=0;render()}
$('league').onchange=$('year').onchange=loadSeason
loadSeason()


let sourcePlayer,results
function showRecommendations(){
 results=recommend(sourcePlayer,+$('targetYear').value,$('abroad').checked)
 $('suggestions').innerHTML=results.map(({player:b},i)=>{
  const stats=featureNames.map((label,j)=>
   `<article><em>${sourcePlayer.rates[j].toFixed(2)}</em>${label}<strong>${b.rates[j].toFixed(2)}</strong></article>`).join('')
  return `<details class="candidate" ${i===0?'open':''}>
   <summary>${i+1}. ${b.name}<sub>${b.role} / ${b.club} · ${b.league} · Age ${b.age}</sub></summary>
   <div class="flex pair"><b>${sourcePlayer.name}</b><small>Per 90</small><strong>${b.name}</strong></div>
   ${stats}
   <button data-result="${i}">Open profile in ${b.league} →</button>
  </details>`
 }).join('')
}
$('discover').onclick=()=>{
 const key=$('league').value+' '+$('year').value
 sourcePlayer=records.find(p=>p.key===key&&p.id===current.id)
 $('reference').textContent=sourcePlayer.name
 $('origin').textContent=[sourcePlayer.club,context,roleNames[current.role]].join(' · ')
 $('targetYear').value=$('year').value
 showRecommendations()
 $('discovery').showModal()
 $('discovery').scrollTop=0
}
$('targetYear').onchange=$('abroad').onchange=showRecommendations
$('suggestions').onclick=e=>{
 const button=e.target.closest('button')
 if(!button)return
 const {player}=results[+button.dataset.result]
 $('discovery').close()
 $('league').value=player.league
 $('year').value=player.year
 loadSeason()
 report(pool[player.id])
 $('open').click()
}







