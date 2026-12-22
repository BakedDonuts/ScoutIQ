function formation(shape){
 const counts={}
 return [...shape.split('-').reverse(),1].map((n,i,lines)=>{
  const role=i===0?'FWD':i===lines.length-1?'GK':i===lines.length-2?'DEF':'MID'
  return Array.from({length:+n},()=>{
   counts[role]=(counts[role]||0)+1
   return role+counts[role]
  })
 })
}

const roleNames={
 LW:'Left winger',ST:'Striker',RW:'Right winger',SS:'Second striker',
 CAM:'Attacking midfielder',CM:'Central midfielder',CDM:'Defensive midfielder',
 LM:'Left midfielder',RM:'Right midfielder',LB:'Left back',CB:'Centre back',RB:'Right back',
 LWB:'Left wing-back',RWB:'Right wing-back',GK:'Goalkeeper',
 FWD:'Forward',MID:'Midfielder',DEF:'Defender'
}
const layouts={
 '4-3-3':'LW ST RW CM CDM CM LB CB CB RB GK',
 '4-4-2':'ST ST LM CM CM RM LB CB CB RB GK',
 '3-5-2':'ST ST LWB CM CDM CM RWB CB CB CB GK',
 '3-4-3':'LW ST RW LM CM CM RM CB CB CB GK',
 '5-3-2':'ST ST CM CDM CM LWB CB CB CB RWB GK',
 '4-2-3-1':'ST LW CAM RW CDM CDM LB CB CB RB GK'
}
function slotRoles(shape){
 const roles=layouts[shape].split(' ')
 return Object.fromEntries(formation(shape).flat().map((slot,i)=>[slot,roles[i]]))
}
const alternatives={LWB:['LB','LM'],RWB:['RB','RM'],LW:['LM'],RW:['RM'],LM:['LW'],RM:['RW'],ST:['SS']}
function fit(target,role){
 if(target===role)return 0
 return alternatives[target]?.includes(role)?1:2
}
const primaryGroup={LW:'FWD',RW:'FWD',ST:'FWD',SS:'FWD',LM:'MID',RM:'MID',CM:'MID',CAM:'MID',CDM:'MID',LB:'DEF',RB:'DEF',CB:'DEF'}
function canPlay(shape,slot,pos,role){
 // Preserve broad slots for legacy squads, including players whose primary role changed.
 return slot.startsWith(pos)||slot.startsWith(primaryGroup[role]||pos)||fit(slotRoles(shape)[slot],role)<2
}
if(typeof module!=='undefined')module.exports={formation,canPlay}

