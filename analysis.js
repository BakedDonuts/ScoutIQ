// Counts are stored as season totals. Rates are calculated with unrounded minutes.
const statNames={
 cmp:'Passes completed',att:'Pass attempts',pct:'Pass completion',key:'Key passes',
 third:'Passes into final third',box:'Passes into penalty area',prog:'Progressive passes',
 shots:'Shots',target:'Shots on target',goals:'Goals',assists:'Assists',xg:'Expected goals',
 xag:'Expected assisted goals',carry:'Progressive carries',tkl:'Tackles',won:'Tackles won',
 int:'Interceptions',blocks:'Blocks',clr:'Clearances',rec:'Ball recoveries',air:'Aerials won',
 airPct:'Aerial win rate',actions:'Defensive actions',ga:'Goals conceded',faced:'Shots on target faced',
 saves:'Saves',savePct:'Save rate',cs:'Clean sheets',csPct:'Clean sheet rate'
}
const axes={
 MID:['cmp','pct','prog','third','key','rec'],
 CAM:['key','box','xag','prog','carry','pct'],
 CDM:['rec','int','won','pct','prog','cmp'],
 DEF:['actions','int','won','blocks','clr','air'],
 wide:['won','int','rec','prog','carry','box'],
 FWD:['goals','xg','shots','target','assists','key'],
 wing:['key','carry','box','xag','target','goals'],
 GK:['savePct','saves','csPct','ga','pct','cmp']
}
const axisText={cmp:'Passes',pct:'Pass %',prog:'Prog passes',third:'Final third',key:'Key passes',rec:'Recoveries',
 box:'Box passes',xag:'xAG',carry:'Prog carries',int:'Intercepts',won:'Tkl won',actions:'Def actions',
 air:'Air wins',savePct:'Save %',csPct:'CS %',ga:'Low GA'}
const percentages=new Set(['pct','airPct','savePct','csPct'])
function statValue(p,k,total=false){
 const n=p.totals[k]
 if(!Number.isFinite(n))return null
 return total||percentages.has(k)?n:n*90/p.min
}
function statText(p,k,total=false){
 const v=statValue(p,k,total)
 if(v===null)return '—'
 if(percentages.has(k))return v.toFixed(1)+'%'
 return total?String(v):v.toFixed(2)
}
function attachStats(pool,key){
 const groups={}
 for(const p of pool){
  const [cmp,att,kp,third,box,shots,target,tkl,won,int,blocks,clr,rec,air,lost,ga,faced,saves,savePct,cs,csPct]=detailsData[key][p.id]
  const row=archive[key][p.id]
  p.totals={cmp,att,pct:att?100*cmp/att:null,key:kp,third,box,shots,target,tkl,won,int,blocks,clr,rec,air,
   airPct:air+lost>0?100*air/(air+lost):null,ga,faced,saves,savePct,cs,csPct,
   actions:[tkl,int,blocks,clr].every(Number.isFinite)?tkl+int+blocks+clr:null,
   goals:row[7],assists:row[8],xg:row[11],xag:row[12],carry:row[13],prog:row[14]}
  const type={LB:'wide',RB:'wide',LW:'wing',RW:'wing',LM:'wing',RM:'wing',CAM:'CAM',CDM:'CDM'}[p.role]||primaryGroup[p.role]||p.pos
  p.limited=p.totals.actions==null
  p.axes=p.limited&&axes[type].some(k=>p.totals[k]==null)?['cmp','pct','prog','third','key','box']:axes[type]
  p.percent={}
  ;(groups[p.pos]??=[]).push(p)
 }
 for(const peers of Object.values(groups)){
  for(const k of new Set(peers.flatMap(p=>p.axes))){
   const vals=peers.map(p=>statValue(p,k)).filter(Number.isFinite)
   for(const p of peers){
    const v=statValue(p,k)
    if(v!==null&&vals.length>1)p.percent[k]=100*vals.filter(x=>k==='ga'?x>v:x<v).length/(vals.length-1)
   }
  }
 }
}
function roleSummary(p){
 return p.axes.slice(0,4).map(k=>`<div><b>${statText(p,k,true)}</b>${statNames[k]}</div>`).join('')
}
function statsTable(p,b){
 const sections=p.pos==='GK'?{Goalkeeping:['saves','savePct','faced','ga','cs','csPct']}:
  {Defending:['actions','tkl','won','int','blocks','clr','rec','air','airPct'],
   Attacking:['goals','assists','xg','xag','shots','target','carry']}
 sections.Passing=['cmp','att','pct','prog','third','box','key']
 const line=k=>`<article><em>${statText(p,k,!b)}</em>${statNames[k]}<strong>${statText(b||p,k)}</strong></article>`
 const warning=p.limited||b?.limited?'<p>Incomplete defensive data. Only verified metrics are shown. Missing defensive profiles use passing comparisons.</p>':''
 return warning+(b?'':'<div class="flex"><small>Season</small><small>Per 90 / %</small></div>')+
  p.axes.map(line).join('')+Object.entries(sections).map(([heading,keys])=>
   `<details class="breakdown"><summary>${heading}</summary>${keys.map(line).join('')}</details>`).join('')+
  '<p>Defensive actions sum tackles, interceptions, blocks and clearances. Progressive passes and passes into the final third measure territory gained. The source does not record line breaks. Percentages are unscaled. A dash means unavailable.</p>'
}
function percentileRows(p){
 return p.axes.map(k=>{
  const v=p.percent[k]
  return `<div class="flex">${statNames[k]}${k==='ga'?' (lower is better)':''}<b>${v==null?'—':v.toFixed(1)+'%'}</b></div>`+
   (v==null?'':`<meter aria-label="${statNames[k]}" max="100" value="${v}"></meter>`)
 }).join('')
}
const views={
 attack:[['goals','G/90'],['assists','A/90'],['points','G+A']],
 passing:[['cmp','Cmp'],['pct','Acc%'],['prog','PrgP']],
 defense:[['actions','Act'],['int','Int'],['clr','Clr']],
 keeping:[['saves','Sv'],['savePct','Sv%'],['cs','CS']]
}
function setColumns(view){
 $('view').value=view
 const cols=views[view]
 $('headings').innerHTML='<span>Player</span><span>Pos</span><span>Min</span>'+cols.map(([k,l])=>
  `<span title="${statNames[k]||scoreLabel}">${k==='points'?scoreLabel==='FPL points'?'Pts':'G+A':l}</span>`).join('')
 $('sort').innerHTML=[...cols.map(([k])=>k==='points'?scoreLabel:statNames[k]+(view==='attack'?' / 90':'')),'Minutes']
  .map(name=>'<option>'+name+'</option>').join('')
 $('sort').selectedIndex=view==='attack'?2:0
 $('viewNote').textContent={attack:'',passing:'Season totals · Completed passes / Accuracy / Progressive passes',
 defense:'Season totals · Defensive actions / Interceptions / Clearances',keeping:'Season totals · Saves / Save rate / Clean sheets'}[view]
}
function directoryValue(p,i){
 if(i===3)return p.min
 if($('view').value==='attack')return i===2?p.points:p.rates[i]
 return statValue(p,views[$('view').value][i][0],true)
}
function cells(p){
 return views[$('view').value].map(([k],i)=>{
  const tag=i===2?'strong':'span'
  const value=$('view').value==='attack'?(i===2?p.points:p.rates[i].toFixed(2)):statText(p,k,true)
  return '<'+tag+'>'+value+'</'+tag+'>'
 }).join('')
}

