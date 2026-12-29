import {rows} from './keyboard.ts'

import {leftShare} from '../../keyboard/optimizer/wasd.ts'

const keys=new Map(rows.flatMap((row,index)=>row.map(key=>[key.code,{
  label:key.key.toUpperCase(),left:leftShare(key.key),home:index===1
}] as const)))
const pauseMs=2000

type Pair={count:number,totalMs:number}

export function emptySession(layout:'Optimized'|'English QWERTY'='Optimized'){
  return {layout,sounds:0,left:0,home:0,backspaces:0,transitions:0,switches:0,totalMs:0,
    frequencies:{} as Record<string,number>,pairs:{} as Record<string,Pair>,
    previous:null as {code:string,time:number}|null}
}
type Session=ReturnType<typeof emptySession>

// Only the immediately preceding press is needed to measure an interval.
export function recordPress(session:Session,code:string,time:number):Session{
  const key=keys.get(code)
  if(!key){
    return {...session,previous:null,backspaces:session.backspaces+Number(code==='Backspace')}
  }
  const next={...session,previous:{code,time},sounds:session.sounds+1,
    left:session.left+key.left,home:session.home+Number(key.home),
    frequencies:{...session.frequencies,[key.label]:(session.frequencies[key.label]??0)+1}}
  const prev=session.previous
  if(!prev) return next
  const dt=time-prev.time
  if(dt<=0||dt>=pauseMs) return next
  const last=keys.get(prev.code)!
  const name=last.label+' → '+key.label
  const pair=session.pairs[name]??{count:0,totalMs:0}
  next.pairs={...session.pairs,[name]:{count:pair.count+1,totalMs:pair.totalMs+dt}}
  next.transitions++
  if(prev.code!==code) next.switches+=last.left*(1-key.left)+(1-last.left)*key.left
  next.totalMs+=dt
  return next
}

export function report(s:Session){
  const percent=(n:number,total:number)=>total?Math.round(1000*n/total)/10:null
  const pairs=Object.entries(s.pairs).map(([keys,p])=>({keys,count:p.count,meanMs:Math.round(p.totalMs/p.count)}))
    .sort((a,b)=>b.meanMs-a.meanMs||a.keys.localeCompare(b.keys))
  return {layout:s.layout,pauseMs,sounds:s.sounds,backspaces:s.backspaces,transitions:s.transitions,
    leftPercent:percent(s.left,s.sounds),homePercent:percent(s.home,s.sounds),
    alternationPercent:percent(s.switches,s.transitions),meanIntervalMs:s.transitions?Math.round(s.totalMs/s.transitions):null,
    frequencies:Object.fromEntries(Object.entries(s.frequencies).sort()),pairs}
}
