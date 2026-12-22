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
if(typeof module!=='undefined')module.exports={formation}
