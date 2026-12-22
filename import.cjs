const fs=require('node:fs')
const cols=require('./read-frame.cjs')('big5.rds',38)
const archive={}
cols[0].forEach((year,i)=>{
 if(year<2023||year>2025||cols[10][i]<900)return
 const [,club,league,name,nation,pos,age,,games,,min,,goals,assists,,,,,yellow,red,carries,passes,,,,,,,xg,,xag]=cols.map(c=>c[i])
 const key=league+' '+year
 const role={FW:'FWD',MF:'MID',DF:'DEF',GK:'GK'}[pos.slice(0,2)]
 if(!role||![min,goals,assists,carries,passes,xg,xag].every(v=>Number.isFinite(v)&&v>=0))return console.log('skip',key,name,role,min,goals,assists,carries,passes,xg,xag)
 ;(archive[key]??=[]).push([name,club,nation,parseInt(age),role,games,min,goals,assists,yellow,red,xg,xag,carries,passes,cols[37][i].split('/')[5],cols[7][i]])
})
for(const [key,rows] of Object.entries(archive)){
 rows.sort((a,b)=>b[7]+b[8]-a[7]-a[8])
 console.log(key,rows.length,rows[0].slice(0,4))
}
fs.writeFileSync('europe.js','const archive='+JSON.stringify(archive))




