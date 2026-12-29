// Run with `nix develop -c node keyboard/optimizer/compare.ts` from the project root.
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import dict from '../../language/dictionary.json' with {type:'json'}
import {families,letters,parse} from '../../src/renderer/renderer.ts'
import {verbForm} from '../../src/language/vocabulary.ts'
import {movementCost,readProfile} from './calibration.ts'
import {readingLines} from './readings.ts'
import {wasdModel} from './wasd.ts'
import standard from '../v1.json' with {type:'json'}

// Optional English export: produce a separate candidate, never replace the active mapping.
const general=process.argv[2]==='--general'
const compact=process.argv[2]==='--compact'
const wasd=compact||process.argv[2]==='--wasd'
const profile=!general&&!wasd&&process.argv[2]?readProfile(JSON.parse(readFileSync(process.argv[2],'utf8'))):null
const personal=profile&&movementCost(profile)

const rows=['qwertyuiopè','asdfghjklòàù','zxcvbnm']
const keycaps=rows.join('')
const sounds=[...letters.keys(),'|','/']
const n=sounds.length
const positions=rows.flatMap((row,y)=>[...row].map((cap,col)=>{
  const finger=[0,1,2,3,3,4,4,5,6,7,7,7][col]
  const x=col+[-.25,0,.5][y]
  const reach=Math.hypot(x-[0,1,2,3,6,7,8,9][finger],y-1)
  return {cap,x,y,finger,left:col<5,reach}
}))
const empty=()=>new Float64Array(n)
function corpus(lines:string[]){
  const hits=empty(),pairs=sounds.map(empty),skips=sounds.map(empty)
  let keys=0,transitions=0
  for(const line of lines){
    const {tokens,unknown}=parse(line)
    assert.deepEqual(unknown,[],line)
    let prev=-1,earlier=-1
    for(const token of tokens){
      const i=sounds.indexOf(token)
      if(i<0){prev=earlier=-1;continue}
      hits[i]++;keys++
      if(prev>=0){pairs[prev][i]++;transitions++}
      if(earlier>=0) skips[earlier][i]++
      earlier=prev;prev=i
    }
  }
  return {keys,transitions,hits:hits.map(x=>x/keys),pairs:pairs.map(row=>row.map(x=>x/transitions)),skips:skips.map(row=>row.map(x=>x/transitions))}
}

// Syntactic samples, not a claim about natural word frequencies or verb valency.
const subjects=['ma','mo','me','wa','ime','ume','ma','mo','we','ma','wal','war','wo',...dict.personMarkers.map(e=>e.form)]
const generated:string[]=[]
for(const {form} of dict.roots){
  subjects.forEach((subject,i)=>{
    const obj=['mo','ma','me','we','','ume','ime','mu',''][i%9]
    generated.push(verbForm(form,subject,obj,i%5===2?'past':i%5===3?'future':'contextual',i%7===1))
  })
}
const phrases:string[]=[]
for(const {form} of [...dict.nouns,...dict.derivatives.filter(e=>!e.form.includes('ə'))]){
  phrases.push(`ta osel la ${form}`,`ro ka ${form} siri`,`lo ${form} ma`,`ki aren ${form}`,`asel ${form} mo`)
}
const vocabulary=Object.values(dict).flat().map(e=>e.form)
const samples=[corpus(generated),corpus(phrases),corpus(vocabulary)]
const weights=[.45,.30,.25]
const freq=empty(),bigram=sounds.map(empty),skip=sounds.map(empty)
for(const [k,data] of samples.entries())for(let i=0;i<n;i++){
  freq[i]+=weights[k]*data.hits[i]
  for(let j=0;j<n;j++){
    bigram[i][j]+=weights[k]*data.pairs[i][j]
    skip[i][j]+=weights[k]*data.skips[i][j]
  }
}
// Both observed timings and inward rolls are directional.
const directional=general||personal
const edges:[number,number,number][]=[]
for(let i=0;i<n;i++)for(let j=0;j<(directional?n:i);j++){
  const weight=directional?bigram[i][j]:bigram[i][j]+bigram[j][i]
  if(weight) edges.push([i,j,weight])
}
const cost=positions.map(a=>positions.map(b=>{
  const jump=Math.abs(a.y-b.y)
  const fallback=a===b||a.left!==b.left?0:a.finger===b.finger?3+Math.hypot(a.x-b.x,jump):.65+(jump===2?.7:0)
  if(general&&a.left===b.left&&jump<=1&&Math.abs(a.finger-b.finger)===1){
    const inward=a.left?a.finger<b.finger:a.finger>b.finger
    return fallback-(inward?.22:.1)
  }
  return personal?personal(a.cap,b.cap,fallback):fallback
}))
// A single intervening stroke gives the finger time to return, so charge less than a direct jump.
const skipCost=positions.map(a=>positions.map(b=>a.finger===b.finger?.45*Math.hypot(a.x-b.x,a.y-b.y):0))
const skipEdges:[number,number,number][]=[]
if(general) for(let i=0;i<n;i++)for(let j=0;j<i;j++){
  const w=skip[i][j]+skip[j][i]
  if(w) skipEdges.push([i,j,w])
}
const workload=empty()
function score(layout:number[]){
  workload.fill(0)
  let total=0,left=0
  for(let i=0;i<n;i++){
    const p=positions[layout[i]]
    total+=freq[i]*(p.reach+(p.finger===0||p.finger===7?.28:0))
    if(p.left)left+=freq[i]
    workload[p.finger]+=freq[i]
  }
  for(const [i,j,w] of edges) total+=cost[layout[i]][layout[j]]*w
  for(const [i,j,w] of skipEdges) total+=skipCost[layout[i]][layout[j]]*w
  for(const w of workload)total+=5*Math.max(0,w-.16)**2
  // Soft targets, not measured human limits. Count all keys assigned to each pinky together.
  if(general) total+=18*(Math.max(0,workload[0]-.075)**2+Math.max(0,workload[7]-.075)**2)
  return total+6*(left-.5)**2
}
const familiarMap:Record<string,string>={ʃ:'q',ʒ:'y',ə:'ò','tʃ':'c','dʒ':'à','|':'è','/':'ù'}
const familiar=sounds.map(s=>keycaps.indexOf(familiarMap[s]??s))
const pairs=[...families.flatMap(f=>f.pairs),['|','/']].map(pair=>pair.map(s=>sounds.indexOf(s)))
// The Italian lower row has only two right-hand letters. Three pairs wrap to accents.
const mirrors=['qp','wo','ei','ru','ty','aò','sl','dk','fj','gh','bn','vm','cè','xà','zù']
const dual=Array<number>(n)
pairs.forEach(([a,b],i)=>{dual[a]=keycaps.indexOf(mirrors[i][0]);dual[b]=keycaps.indexOf(mirrors[i][1])})
let seed=41529
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function swap(layout:number[],a:number,b:number){const tmp=layout[a];layout[a]=layout[b];layout[b]=tmp}
function optimize(start:number[],paired:boolean,evaluate=score,movable=general||wasd?n-2:n){
  let best=start.slice(),bestValue=evaluate(best)
  for(let run=0;run<(general||wasd?24:8);run++){
    const keys=start.slice()
    let value=evaluate(keys)
    for(let step=0;step<12000;step++){
      const i=Math.floor(random()*movable),j=Math.floor(random()*movable)
      const [a,b]=pairs[i>>1],[c,d]=pairs[j>>1]
      function move(){
        if(!paired)swap(keys,i,j)
        else if(i%3===0||a===c)swap(keys,a,b)
        else {swap(keys,a,c);swap(keys,b,d)}
      }
      move()
      const next=evaluate(keys),temp=.035*Math.exp(-8*step/12000)
      if(next<=value || random()<Math.exp((value-next)/temp)){
        value=next
        if(next<bestValue){bestValue=next;best=keys.slice()}
      }else move()
    }
  }
  return best
}
function baseline(){
  const data=JSON.parse(readFileSync(new URL('../layouts.json',import.meta.url),'utf8'))
  const map=data.results.find((r:{name:string})=>r.name==='Optimized').mapping
  return sounds.map(s=>positions.findIndex(p=>map[p.cap]===s))
}
const lines=readingLines(readFileSync(new URL('../../language/grammar.md',import.meta.url),'utf8'))
const held=corpus(lines)
assert.ok(held.keys>200)
if(wasd){
  const calibration=readProfile(JSON.parse(readFileSync(process.argv[3],'utf8')))
  if(compact) positions.push({...positions[keycaps.indexOf('m')],cap:',',x:7.5,finger:5})
  const model=wasdModel(positions,calibration)
  const training={hits:freq,pairs:bigram,skips:skip}
  const physical=model.objective(training,false),hybrid=model.objective(training,true)
  const map:Record<string,string>=standard.mapping
  const start=sounds.map(s=>positions.findIndex(p=>map[p.cap]===s))
  const reachOnly=optimize(start,false,physical)
  const restricted=optimize(reachOnly,false,hybrid)
  // With automatic grouping the two control slots are movable blanks. Keep the
  // former solution as a lower-cost fallback if the wider search finds no gain.
  assert.equal(freq[n-1]+freq[n-2],0)
  const mixed=optimize(restricted,false,hybrid,n)
  // Break ties for unused sounds by retaining existing stickers, not random swaps.
  for(let i=0;i<letters.size;i++){
    if(freq[i]!==0||mixed[i]===restricted[i]) continue
    const j=mixed.indexOf(restricted[i])
    if(freq[j]===0) swap(mixed,i,j)
  }
  assert.ok(hybrid(mixed)<=hybrid(restricted))
  // Plausible right-hand variations, not measured probabilities. 4=index, 5=middle, 6=ring, 7=pinky.
  const scenarios:Record<string,Record<string,number>>={
    usual:{},indexHeavy:{k:4,i:4,',':4},middleM:{m:5},ringReach:{p:7,'è':6,'à':6,',':6},
    mobile:{k:4,l:5,'ò':7,',':4}
  }
  const scores=Object.entries(scenarios).map(([name,overrides])=>({name,
    score:wasdModel(positions,calibration,overrides).objective(training,true)}))
  const average=(keys:number[])=>scores.reduce((sum,s)=>sum+s.score(keys),0)/scores.length
  const index=(cap:string)=>positions.findIndex(k=>k.cap===cap)
  // Try every pair of retired accents. Keep the left side and punctuation fixed.
  function refine(first:string,second:string){
    const stable=mixed.slice()
    for(const [i,cap] of [first,second].entries()) swap(stable,letters.size+i,stable.indexOf(index(cap)))
    const indices=stable.flatMap((key,i)=>i<letters.size&&'yuiopèhjklòàùnm'.includes(positions[key].cap)?[i]:[])
    for(;;){
      let cost=average(stable),move:number[]=[]
      for(const i of indices) for(const j of indices) if(i<j){
        swap(stable,i,j)
        const next=average(stable)
        if(next<cost-1e-8){cost=next;move=[i,j]}
        swap(stable,i,j)
      }
      if(!move.length) break
      swap(stable,move[0],move[1])
    }
    return stable
  }
  const accents=[...'èòàù']
  const stable=accents.flatMap(a=>accents.filter(b=>b!==a).map(b=>refine(a,b))).sort((a,b)=>average(a)-average(b))[0]
  // Pack the two accent glyphs into È and Ò without reshuffling the letter keys.
  for(const cap of ['è','ò']){
    const blank=stable.indexOf(index(cap))
    if(blank<letters.size) continue
    const outer=stable.findIndex((k,i)=>i<letters.size&&'àù'.includes(positions[k].cap))
    assert.ok(outer>=0)
    swap(stable,blank,outer)
  }
  assert.ok(stable.slice(-2).every(k=>'àù'.includes(positions[k].cap)))
  if(compact){
    const base=mixed.slice(0,letters.size)
    const moves=['m',','].map(first=>base.map(k=>k===index('è')?index(first):k===index('à')?index(first==='m'?',':'m'):k))
    const best=hybrid(moves[0])<hybrid(moves[1])?moves[0]:moves[1]
    const free=optimize(best,false,hybrid,letters.size)
    const flexible=optimize(mixed,false,average,n).slice(0,letters.size)
    const compactFlexible=optimize(free,false,average,letters.size)
    const candidates=[base,...moves,free,flexible,compactFlexible,stable.slice(0,letters.size)]
    const variants=candidates.map((keys,i)=>{
      assert.equal(new Set(keys).size,letters.size)
      const mapping=Object.fromEntries(keys.map((k,s)=>[positions[k].cap,sounds[s]]))
      return {name:['Original','M first','Comma first','Compact','Flexible','Flexible compact','Stable'][i],mapping,average:average(keys),reading:model.metrics(keys,held)}
    })
    console.table(variants.map((v,i)=>({name:v.name,...Object.fromEntries(scores.map(s=>[s.name,s.score(candidates[i]).toFixed(4)])),average:v.average.toFixed(4)})))
    console.log(variants.at(-1))
    process.exit(0)
  }
  const review=[start,reachOnly,restricted,mixed,stable].map((keys,i)=>{
    assert.deepEqual([...keys].sort((a,b)=>a-b),positions.map((_,k)=>k))
    const mapping=Object.fromEntries(positions.map((p,k)=>[p.cap,sounds[keys.indexOf(k)]]).filter(([,sound])=>letters.has(sound)))
    assert.equal(Object.keys(mapping).length,letters.size)
    return {name:['v1','WASD','Restricted','Hybrid','Stable'][i],physical:physical(keys),hybrid:hybrid(keys),average:average(keys),mapping,
      training:model.metrics(keys,training),reading:model.metrics(keys,held)}
  })
  console.table(review.map(r=>({name:r.name,physical:r.physical,hybrid:r.hybrid,...r.reading})))
  console.table(review.map(r=>({name:r.name,...r.mapping})))
  writeFileSync(new URL('../personal.json',import.meta.url),JSON.stringify(review,null,2)+'\n')
  process.exit(0)
}
const original=general?baseline():familiar
const layouts=general?[original,optimize(original,false)]:[familiar,optimize(dual,true),optimize(familiar,false)]
for(const keys of layouts)assert.deepEqual([...keys].sort((a,b)=>a-b),positions.map((_,i)=>i))
if(!general) for(const [a,b] of pairs)assert.notEqual(positions[layouts[1][a]].left,positions[layouts[1][b]].left)

// The reading set never contributes to the training objective.
const percent=(f:number)=>(100*f).toFixed(1)+'%'
function metrics(keys:number[],data:Pick<typeof held,'hits'|'pairs'|'skips'>){
  let left=0,home=0,reach=0,alternate=0,sameFinger=0,skipFinger=0,pinky=0
  keys.forEach((k,i)=>{
    const a=positions[k]
    if(a.left)left+=data.hits[i]
    if(a.y===1)home+=data.hits[i]
    if(a.finger===0||a.finger===7)pinky+=data.hits[i]
    reach+=a.reach*data.hits[i]
    keys.forEach((l,j)=>{
      const b=positions[l]
      if(a.left!==b.left)alternate+=data.pairs[i][j]
      if(k!==l&&a.finger===b.finger){
        sameFinger+=data.pairs[i][j]
        skipFinger+=data.skips[i][j]
      }
    })
  })
  return {left:percent(left),home:percent(home),alternate:percent(alternate),sameFinger:percent(sameFinger),reach:reach.toFixed(2),...(general?{pinky:percent(pinky),skipPer100:percent(skipFinger)}:{})}
}
const names=general?['Baseline','General']:['Familiar','Paired','Optimized']
const results=layouts.map((keys,i)=>({name:names[i],mapping:Object.fromEntries(positions.map((p,k)=>[p.cap,sounds[keys.indexOf(k)]])),training:metrics(keys,{hits:freq,pairs:bigram,skips:skip}),reading:metrics(keys,held)}))
const dir=new URL('../',import.meta.url)
if(general){
  assert.deepEqual(layouts[1].slice(-2),original.slice(-2))
  console.table(results.map((r,i)=>({name:r.name,trainingCost:score(layouts[i]).toFixed(4),...r.reading})))
  console.log(results[1].mapping)
  writeFileSync(new URL('general.json',dir),JSON.stringify(results[1],null,2)+'\n')
  process.exit(0)
}
if(profile){
  const eligible=profile.pairs.filter(p=>p.count>=3).length
  assert.ok(eligible,'Repeat some pairs at least three times before optimizing.')
  const candidate={...results[2],name:'Personal candidate',eligible,observed:profile.pairs.length}
  writeFileSync(new URL('candidate.json',dir),JSON.stringify(candidate,null,2)+'\n')
  console.log(candidate)
  process.exit(0)
}
writeFileSync(new URL('layouts.json',dir),JSON.stringify({lines:lines.length,keys:held.keys,transitions:held.transitions,results},null,2)+'\n')
console.table(results.map(r=>({name:r.name,...r.reading})))
console.log(results[2].mapping)

let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1392" viewBox="0 0 720 696"><rect width="720" height="696" fill="black"/>'
function label(x:number,y:number,text:string,size:number,anchor='start'){
  svg+=`<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="DejaVu Sans" font-size="${size}" fill="white">${text}</text>`
}
label(20,28,'ITALIAN QWERTY    /    LEVEL I',17)
label(20,52,'Small: physical key     Large: sound     Brighter red: more frequent',14)
for(const [row,i] of [2,1,0].entries()){
  const y=84+row*205
  label(20,y,names[i],18)
  const m=results[i].reading
  label(696,y,`Home row ${m.home}    •    Alternation ${m.alternate}`,14,'end')
  positions.forEach(({cap,x,y:r,left},k)=>{
    const px=34+x*54+(left?0:18),py=y+12+r*56
    const j=layouts[i].indexOf(k)
    const heat=Math.sqrt(freq[j]/Math.max(...freq))
    svg+=`<rect x="${px}" y="${py}" width="50" height="51" rx="6" fill="rgb(${Math.round(15+180*heat)},12,17)" stroke="#555"/>`
    label(px+6,py+14,cap.toUpperCase(),11)
    label(px+26,py+40,sounds[j],24,'middle')
  })
}
execFileSync('rsvg-convert',['-o',new URL('heatmaps.png',dir).pathname],{input:svg+'</svg>'})
