const fs=require('node:fs')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const store=new Map()
const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
const nodes={}
const $=id=>nodes[id]??={value:'',selectedIndex:0,showModal(){},checkValidity:()=>true}
const scripts=['europe.js','roles.js','recommend.js','values.js','formation.js','squad.js']
vm.runInNewContext(scripts.map(f=>fs.readFileSync(f,'utf8')).join('\n')+`
for(const shape of ['4-3-3','3-5-2','4-4-2','3-4-3','5-3-2','4-2-3-1']){
 const slots=formation(shape).flat()
 assert.equal(new Set(slots).size,11)
 assert.equal(slots.length,11)
 const roles=slotRoles(shape)
 assert.equal(roles.GK1,'GK')
 assert(Object.values(roles).every(code=>roleNames[code]))
 if(shape==='4-2-3-1'){
  assert.equal(roles.MID2,'CAM')
  assert.equal(roles.MID4,'CDM')
  assert(canPlay(shape,'MID1','FWD','LW'))
  assert(!canPlay(shape,'MID1','FWD','RW'))
 }
 if(shape==='4-3-3')assert.deepEqual(Object.values(roles),['LW','ST','RW','CM','CDM','CM','LB','CB','CB','RB','GK'])
}
for(const year of [2023,2024,2025]){
 $('year').value=year
 showXI()
 assert.equal(spent(xi),0)
 for(let i=0;i<11;i++){
  const p=roster.filter(p=>eligible(xi,activeSlot,p,limit)).sort((a,b)=>a.price-b.price)[0]
  assert(p)
  assert(!eligible(xi,activeSlot,p,spent(xi)+p.price-1))
  $('pickList').onclick({target:{closest:()=>({dataset:{ref:p.ref}})}})
  assert(!eligible(xi,p.pos+'1',p,limit))
 }
 const cost=spent(xi)
 assert.equal(Object.keys(xi).length,11)
 showXI()
 assert.equal(spent(xi),cost)
 const replacement=roster.find(p=>eligible(xi,'GK1',p,limit))
 assert(eligible(xi,'GK1',replacement,cost-xi.GK1.price+replacement.price))
 $('cap').valueAsNumber=0
 $('cap').onchange()
 assert.equal(limit,500000000)
 $('shape').value='4-4-2'
 $('shape').onchange()
 assert(Object.keys(xi).length>=10);assert(Object.entries(xi).every(([s,p])=>canPlay('4-4-2',s,p.pos,p.role)))
 assert(!xi[activeSlot]||Object.keys(xi).length===11)
}
`,{assert,$,saves:localStorage,confirm:()=>true,clean:s=>s.toLowerCase(),money:String})
console.log('Squad checks passed')



