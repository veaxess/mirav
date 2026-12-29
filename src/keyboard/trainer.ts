import {rows} from './keyboard.ts'
import {lessons} from '../language/practice.ts'
import {families,letters,parse} from '../renderer/renderer.ts'
import {searchDictionary} from '../language/vocabulary.ts'
import type {Metrics} from './scoring.ts'
export {begin,press,results,multiplier,type Metrics} from './scoring.ts'

export const modes=['Learn','Words','Sentences','Weaknesses'] as const
export type Mode=typeof modes[number]
const caps=rows.flat().filter(k=>k.sound)
const physical=new Map(caps.map(k=>[k.sound,k]))
export const stages=['l r m u e a','w s n o i ə','t v k f h','p d b j g','z ʃ ʒ x tʃ dʒ'].map(group=>
  group.split(' ').map(sound=>physical.get(sound)!.key).join(''))
export const keyFor=(sound:string)=>physical.get(sound)?.key.toUpperCase()??'Space'
const sounds=(word:string)=>parse(word).tokens.filter(s=>letters.has(s))
const attached=(tokens:string[],i:number)=>i>0&&letters.get(tokens[i])!.vowel&&!letters.get(tokens[i-1])!.vowel
const words=searchDictionary('').flatMap(g=>g.entries).filter(w=>sounds(w.form).length>=2)
const meanings=new Map(words.map(w=>[w.form,w.meaning]))
const stageOf=(sound:string)=>stages.findIndex(group=>group.includes(physical.get(sound)!.key))
const pools=stages.map((_,i)=>words.filter(w=>Math.max(...sounds(w.form).map(stageOf))===i))

// Use relative hesitation, not a fixed speed threshold. Repeated sound and pair samples only.
function priority(metrics:Metrics){
  const samples=Object.values(metrics.times)
  const mean=samples.reduce((n,t)=>n+t.ms,0)/Math.max(1,samples.reduce((n,t)=>n+t.count,0))
  const delay=(t:Metrics['times'][string])=>t?.count>=2&&mean?Math.max(0,t.ms/t.count/mean-1.15):0
  return (text:string)=>{
    let score=0
    for(const word of text.split(' ')){
      const tokens=sounds(word)
      tokens.forEach((s,i)=>{
        const key=attached(tokens,i)?'+'+s:s
        const errors=metrics.misses[key]??0
        const pair=i?delay(metrics.pairs[tokens[i-1]+' → '+s]):0
        score=Math.max(score,errors*4/(1+errors+(metrics.hits[key]??0))+delay(metrics.times[key])+pair)
      })
    }
    return score
  }
}

export function exercise(mode:Mode,index:number,lines:string[]){
  const targets:{sound:string,line:number,cursor:number,meaning:string,attached:boolean,word:string}[]=[]
  lines.forEach((text,line)=>{
    let cursor=0
    for(const word of text.split(' ')){
      if(targets.length) targets.push({sound:' ',line,cursor:-1,meaning:'',word:'',attached:false})
      const meaning=mode==='Sentences'?lessons.find(l=>l.text===text)?.english??'':meanings.get(word.toLowerCase())??''
      const tokens=sounds(word)
      tokens.forEach((sound,i)=>targets.push({sound,line,cursor:cursor++,meaning,word,attached:attached(tokens,i)}))
    }
  })
  return {mode,index,lines,targets}
}
export type Round=ReturnType<typeof exercise>

function shuffle(items:string[]){
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[items[i],items[j]]=[items[j],items[i]]
  }
}

export function targetedRound(sound:string){
  if(!letters.has(sound)) throw Error('Unknown practice sound')
  const pool=[...new Set(words.filter(w=>sounds(w.form).includes(sound)).map(w=>w.form))]
  shuffle(pool)
  // Some letters have no dictionary examples. Contrast them with their dotted partner.
  const pair=families.flatMap(f=>f.pairs).find(p=>p.includes(sound))!
  const partner=pair.find(s=>s!==sound)!
  const lines=[sound]
  for(let i=0;i<3;i++){
    const group=pool.slice(i*3,i*3+3)
    if(!group.length){group.push(sound,partner,sound,partner,sound);shuffle(group)}
    lines.push(group.join(' '))
  }
  return exercise('Weaknesses',0,lines)
}

export function makeRound(mode:Mode,index:number,count=10,metrics?:Metrics){
  const stage=Math.min(index,stages.length-1)
  const lines:string[]=[]
  const sentences=mode==='Sentences'
  const pool=sentences?lessons.map(l=>l.text):(mode==='Learn'?pools[stage]:words).map(w=>w.form)
  if(mode==='Learn'){
    const intro=[...stages[stage]].map(c=>caps.find(k=>k.key===c)!.sound)
    shuffle(intro)
    shuffle(pool)
    lines.push(intro.join(' '))
  }
  const weight=metrics&&priority(metrics)
  const weak=weight?pool.map(form=>({form,score:weight(form)})).filter(w=>w.score>0).sort((a,b)=>b.score-a.score):[]
  const chosen:string[]=[]
  let total=0,normal=0,focus=0
  while(total<count){
    const targeted=weak.length&&(mode==='Weaknesses'||chosen.length%3===1)
    const offset=index*(sentences?4:10)
    const pick=()=>targeted?weak[focus++%Math.min(weak.length,20)].form:pool[(offset+normal++)%pool.length]
    let form=pick()
    if(form===chosen.at(-1)&&(!targeted||weak.length>1)) form=pick()
    chosen.push(form)
    total+=form.split(' ').length
  }
  if(sentences) lines.push(...chosen)
  else for(let i=0;i<chosen.length;i+=3) lines.push(chosen.slice(i,i+3).join(' '))
  return exercise(mode,index,lines)
}
