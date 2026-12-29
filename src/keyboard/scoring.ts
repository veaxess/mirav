import {keyFor,type Round} from './trainer.ts'
import {rows} from './keyboard.ts'
import {emptySession,recordPress,report} from './typing.ts'

type Counts=Record<string,number>
type Timings=Record<string,{count:number,ms:number}>
export type Metrics={hits:Counts,misses:Counts,confusions:Counts,times:Timings,pairs:Timings}
const codes=new Map(rows.flat().filter(k=>k.sound).map(k=>[k.sound,k.code]))
const label=(sound:string)=>sound===' '?'Space':sound
const increment=(counts:Counts,key:string)=>({...counts,[key]:(counts[key]??0)+1})
function timed(times:Timings,key:string,ms:number){
  const prev=times[key]??{count:0,ms:0}
  return {...times,[key]:{count:prev.count+1,ms:prev.ms+ms}}
}

export function multiplier(combo:number):number{
  return combo>=100?4:combo>=50?3:combo>=25?2:combo>=10?1.5:1
}

export function begin(){
  const metrics:Metrics={hits:{},misses:{},confusions:{},times:{},pairs:{}}
  return {position:0,started:null as number|null,ended:null as number|null,wrong:'',misses:{} as Counts,session:emptySession(),
    score:0,combo:0,best:0,words:0,perfect:0,perfectSentences:0,bestWords:0,comeback:false,metrics,mistakes:[] as string[],
    wordRun:0,wordError:false,lineError:false,lastTime:null as number|null}
}
type State=ReturnType<typeof begin>

export function press(round:Round,state:State,sound:string,time:number,code?:string):State{
  const target=round.targets[state.position]
  if(!target) return state
  const metrics={...state.metrics}
  const next={...state,started:state.started??time,metrics}
  const expected=label(target.sound)
  const key=target.attached?'+'+expected:expected
  if(sound!==target.sound){
    next.misses=increment(state.misses,keyFor(target.sound))
    metrics.misses=increment(metrics.misses,key)
    if(sound===' '||codes.has(sound)){
      next.wrong=sound
      metrics.confusions=increment(metrics.confusions,expected+' → '+label(sound))
    }else next.wrong=''
    next.session=recordPress(state.session,'',time)
    next.lastTime=null
    next.combo=next.wordRun=0
    next.lineError=true
    if(target.sound!==' '){
      next.wordError=true
      if(target.word&&!state.mistakes.includes(target.word)) next.mistakes=[...state.mistakes,target.word]
    }
    return next
  }

  next.position++
  next.wrong=''
  next.session=recordPress(state.session,code??codes.get(sound)??'Space',time)
  metrics.hits=increment(metrics.hits,key)
  const dt=time-(state.lastTime??time)
  if(dt>0&&dt<2000){
    const previous=round.targets[state.position-1]
    metrics.times=timed(metrics.times,key,dt)
    metrics.pairs=timed(metrics.pairs,label(previous.sound)+' → '+expected,dt)
  }
  next.lastTime=time
  next.combo++
  next.best=Math.max(state.best,next.combo)
  if(next.combo===25&&Object.keys(state.misses).length) next.comeback=true
  next.score+=10*multiplier(next.combo)

  const following=round.targets[next.position]
  if(!following) next.ended=time
  if(sound!==' '&&(!following||following.sound===' '||following.line!==target.line)){
    next.words++
    if(!state.wordError){
      next.score+=50
      next.perfect++
      next.wordRun++
      next.bestWords=Math.max(next.bestWords,next.wordRun)
    }
    next.wordError=false
    if(!following||following.line!==target.line){
      if(round.mode==='Sentences'&&!state.lineError){
        next.score+=200
        next.perfectSentences++
      }
      next.lineError=false
    }
  }
  return next
}

export function results(state:State){
  const {position,started,ended,misses,session}=state
  const ms=started!==null&&ended!==null?Math.max(0,ended-started):0
  const minutes=ms/60000
  const errors=Object.values(misses).reduce((a,b)=>a+b,0)
  const accuracy=position+errors?Math.round(1000*position/(position+errors))/10:100
  const wpm=minutes?Math.round(position/5/minutes):0
  const ppm=minutes?Math.round(session.sounds/minutes):0
  const rank:string=!position?'D':accuracy>=98&&wpm>=40?'S':accuracy>=95&&wpm>=20?'A':accuracy>=90?'B':accuracy>=80?'C':'D'
  return {rank,errors,ms,accuracy,wpm,ppm,
    missed:Object.entries(misses).sort((a,b)=>b[1]-a[1]).slice(0,3),slow:report(session).pairs.slice(0,3)}
}
