const fs=require('node:fs')
module.exports=function readFrame(file,width){
const b=fs.readFileSync(file)
let offset=14
function int(){offset+=4;return b.readInt32BE(offset-4)}
function vector(){
 const type=int()&255,n=int()
 return Array.from({length:n},()=>{
  if(type===13)return int()
  if(type===14){offset+=8;return b.readDoubleBE(offset-8)}
  if(type!==16||(int()&255)!==9)throw Error(type+' at '+offset)
  const len=int()
  return len<0?null:b.toString('utf8',offset,offset+=len)
 })
}
if(int()!==787||int()!==width)throw Error('Unexpected R data frame')
return Array.from({length:width},vector)
}
