import type {Profile} from './calibration.ts'

// Ring, middle, index, thumb on the left; index, middle, ring, pinky on the right.
const groups=['aq','ws','defrgt','zxcv','yuhjbnm','ik,','oplò','èàù']
// P approximates a floating pinky one column beyond the ring finger on O.
const rests=['a','w','d',' ','j','i','o','p']
export function fingers(cap:string){
  const primary=groups.findIndex(g=>g.includes(cap))
  if(primary<0) throw Error(`Unassigned key: ${cap}`)
  // Infrequent crossovers, not a measured probability. B is reachable by the left thumb.
  return 'bhy'.includes(cap)?[{id:primary,weight:.9},{id:cap==='b'?3:2,weight:.1}]:[{id:primary,weight:1}]
}
export function leftShare(cap:string){
  return fingers(cap).reduce((p,f)=>p+(f.id<4?f.weight:0),0)
}

type Position={cap:string,x:number,y:number}
type Sample={hits:Float64Array,pairs:Float64Array[],skips:Float64Array[]}
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.y-b.y)
export function wasdModel(keys:Position[],profile:Profile,overrides:Record<string,number>={}){
  const homes=rests.map(cap=>cap===' '?{cap,x:3,y:3}:keys.find(k=>k.cap===cap)!)
  const assignments=keys.map(({cap})=>cap in overrides?[{id:overrides[cap],weight:1}]:fingers(cap))
  const share=keys.map(k=>leftShare(k.cap))
  const reach=keys.map((key,i)=>assignments[i].reduce((sum,{id,weight})=>{
    // Thumb pivots along the bottom row. Right-hand anchors are approximate.
    const scale=id===3?.55:id>=4?.7:1
    return sum+weight*scale*distance(key,homes[id])
  },0))
  const observed=profile.pairs.filter(p=>p.count>=3&&/^[A-Z] → [A-Z]$/.test(p.keys))
  const times=new Map(observed.map(p=>[p.keys,p]))
  const median=observed.map(p=>p.meanMs).sort((a,b)=>a-b)[Math.floor(observed.length/2)]
  const movements=keys.map((a,i)=>keys.map((b,j)=>{
    let same=0,alternate=0
    if(i!==j) for(const f of assignments[i]) for(const g of assignments[j]){
      if(f.id===g.id) same+=f.weight*g.weight
      if((f.id<4)!==(g.id<4)) alternate+=f.weight*g.weight
    }
    const travel=distance(a,b)
    const direct=i===j?0:same*(3+travel)+(1-alternate-same)*(.65+(Math.abs(a.y-b.y)===2?.7:0))
    const pair=times.get(`${a.cap} → ${b.cap}`.toUpperCase())
    // Clip reading/recall delays. Never infer a reach penalty from unfamiliar accents.
    const adjustment=pair ? .15*pair.count/(pair.count+6)*Math.max(-1,Math.min(1,pair.meanMs/median-1)):0
    return {same,alternate,direct,adjustment,skip:same*.45*travel}
  }))
  function objective(sample:Sample,hybrid:boolean){
    const edges=sample.pairs.flatMap((row,i)=>Array.from(row,(p,j)=>({i,j,p,s:sample.skips[i][j]})).filter(e=>e.p||e.s))
    const loads=new Float64Array(groups.length)
    return (layout:number[])=>{
      let score=0,left=0
      loads.fill(0)
      for(let i=0;i<layout.length;i++){
        const k=layout[i],w=sample.hits[i]
        left+=w*share[k];score+=w*reach[k]
        for(const f of assignments[k]) loads[f.id]+=w*f.weight
      }
      for(const {i,j,p,s} of edges){
        const m=movements[layout[i]][layout[j]]
        score+=p*(m.direct+(hybrid?m.adjustment:0))+s*m.skip
      }
      for(const load of loads) score+=5*Math.max(0,load-.16)**2
      return score+6*(left-.5)**2+.28*loads[7]+18*Math.max(0,loads[7]-.075)**2
    }
  }
  function metrics(layout:number[],sample:Sample){
    let left=0,travel=0,same=0,alternate=0,thumb=0,skip=0
    layout.forEach((a,i)=>{
      left+=sample.hits[i]*share[a];travel+=sample.hits[i]*reach[a]
      for(const f of assignments[a]) if(f.id===3) thumb+=sample.hits[i]*f.weight
      layout.forEach((b,j)=>{
        const m=movements[a][b]
        same+=sample.pairs[i][j]*m.same;alternate+=sample.pairs[i][j]*m.alternate
        skip+=sample.skips[i][j]*m.same
      })
    })
    const pct=(x:number)=>(100*x).toFixed(1)+'%'
    return {left:pct(left),thumb:pct(thumb),alternate:pct(alternate),sameFinger:pct(same),skipPer100:pct(skip),reach:travel.toFixed(3)}
  }
  return {objective,metrics}
}
