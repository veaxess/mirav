export type Timing={keys:string,count:number,meanMs:number}
export type Profile={layout:'English QWERTY',pairs:Timing[]}

export function readProfile(value:unknown):Profile{
  const data=value as Profile
  if(data?.layout!=='English QWERTY'||!Array.isArray(data.pairs)||!data.pairs.length) throw Error('Expected an English QWERTY export.')
  const seen=new Set<string>()
  const pairs=data.pairs.map(({keys,count,meanMs})=>{
    if(typeof keys!=='string'||!/^[A-ZÈÒÀÙ] → [A-ZÈÒÀÙ]$/.test(keys)||seen.has(keys)||!Number.isSafeInteger(count)||count<1||!Number.isFinite(meanMs)||meanMs<=0||meanMs>2000) throw Error('Invalid pair data.')
    seen.add(keys)
    return {keys,count,meanMs}
  })
  return {layout:'English QWERTY',pairs}
}

export function mergePairs(base:Timing[],extra:Timing[]){
  const rows=new Map(base.map(p=>[p.keys,p]))
  for(const p of extra){
    const old=rows.get(p.keys)
    if(!old){rows.set(p.keys,p);continue}
    const count=old.count+p.count
    rows.set(p.keys,{keys:p.keys,count,meanMs:(old.meanMs*old.count+p.meanMs*p.count)/count})
  }
  return [...rows.values()]
}

// Keep the generic cost until three observations, then gradually trust the measured direction.
export function movementCost(profile:Profile){
  const lookup=new Map(profile.pairs.map(p=>[p.keys,p]))
  const means=profile.pairs.map(p=>p.meanMs).sort((a,b)=>a-b)
  const median=means[Math.floor(means.length/2)]
  return (from:string,to:string,fallback:number)=>{
    const pair=lookup.get(`${from} → ${to}`.toUpperCase())
    if(!pair||pair.count<3) return fallback
    // Six equivalent prior samples; cap the effect of outliers in the exported means.
    const trust=pair.count/(pair.count+6)
    const measured=Math.min(4,Math.max(-1,2*(pair.meanMs/median-1)))
    return fallback*(1-trust)+measured*trust
  }
}
