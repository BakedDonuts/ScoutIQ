const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const dir=path.join(__dirname,'dist')
const scripts=['data','europe','roles','formation','details','analysis','model','recommend','values','market','app','squad'].map(name=>name+'.js')
const allowed=['index.html','style.css',...scripts]
const source=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
assert.deepEqual([...source.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]),scripts)
const html=source.replace('<main class="wrap">','<main class="wrap"><div id="sync">Public demo · Squads and shortlists save in this browser only.</div>')
assert(html.includes('Public demo')&&html.includes('const saves=localStorage'))
fs.mkdirSync(dir,{recursive:true})
// Never include database files, credentials or unreviewed files in the artifact.
for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
 assert(entry.isFile()&&allowed.includes(entry.name),'Unexpected demo file: '+entry.name)
}
for(const file of allowed){
 const content=file==='index.html'?html:fs.readFileSync(path.join(__dirname,file))
 fs.writeFileSync(path.join(dir,file),content)
}
console.log('Static demo verified:',allowed.length,'files')
