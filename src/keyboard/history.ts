import type {Metrics} from './scoring.ts'
import {modes} from './trainer.ts'

export type Entry={date:number,mode:string,round:number,accuracy:number,wpm:number,ppm:number,detail?:Detail}
export type Detail={score:number,rank:string,best:number,words:number,perfect:number,ms:number,errors:number,inputs:number,achievements:string[],transcription:boolean,guide:boolean,metrics:Metrics}

export const storageKey='level-I.typing.history.v1'
export const lastKey='mirav.practice.location'
export const counts=['hits','misses','confusions'] as const
export const timings=['times','pairs'] as const
const valid=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=0
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)

function cleanDetail(d?:Detail):Detail|undefined{
  if(!d) return
  const {score,rank,best,words,perfect,ms,errors,inputs,achievements,transcription,guide,metrics:m}=d
  if(![score,best,words,perfect,ms,errors,inputs].every(valid)||typeof rank!=='string'||
    typeof transcription!=='boolean'||typeof guide!=='boolean'||!Array.isArray(achievements)||
    !achievements.every(a=>typeof a==='string')||!m) return
  const metrics:Metrics={hits:{},misses:{},confusions:{},times:{},pairs:{}}
  for(const k of counts){
    if(!record(m[k])||!Object.values(m[k]).every(valid)) return
    metrics[k]=m[k]
  }
  for(const k of timings){
    if(!record(m[k])) return
    const values=Object.entries(m[k])
    if(!values.every(([,v])=>v&&valid(v.count)&&valid(v.ms))) return
    metrics[k]=Object.fromEntries(values.map(([key,{count,ms}])=>[key,{count,ms}]))
  }
  return {score,rank,best,words,perfect,ms,errors,inputs,achievements,transcription,guide,metrics}
}

// Project onto the history schema so session text never travels with a result.
export function normalize(entries:Entry[]):Entry[]{
  return entries.filter(e=>e&&typeof e.mode==='string'&&e.mode.trim()&&
    [e.date,e.round,e.accuracy,e.wpm,e.ppm].every(valid)&&e.date<=8.64e15&&e.accuracy<=100)
    .map(({date,mode,round,accuracy,wpm,ppm,detail})=>({date,round,accuracy,wpm,ppm,
      mode:mode==='Practice'?'Words':mode==='Speed'?'Sentences':mode,detail:cleanDetail(detail)}))
    .sort((a,b)=>b.date-a.date)
}

// Unlike a best-effort load, an import must never silently drop part of a backup.
export function parseBackup(text:string):Entry[]{
  const data:unknown=JSON.parse(text)
  if(!Array.isArray(data)||!data.length) throw Error('Empty or invalid backup')
  const entries=normalize(data)
  if(entries.length!==data.length||entries.some(e=>!modes.some(mode=>mode===e.mode)||!Number.isSafeInteger(e.round)||e.round<1)||
    data.some(e=>e.detail!==undefined&&!cleanDetail(e.detail))) throw Error('Invalid practice record')
  return entries
}

export function replaceHistory(entries:Entry[],storage:Pick<Storage,'setItem'|'removeItem'>=localStorage){
  // Write first: an import that exceeds the quota must not erase the old records.
  if(entries.length) storage.setItem(storageKey,JSON.stringify(entries))
  else storage.removeItem(storageKey)
  storage.removeItem(lastKey)
}

export function loadHistory():Entry[]{
  try{
    const data=JSON.parse(localStorage.getItem(storageKey)??'[]')
    return Array.isArray(data)?normalize(data):[]
  }catch{return []}
}

export function saveHistory(entries:Entry[]):boolean{
  // One atomic write: on quota failure the previous history stays intact.
  try{
    localStorage.setItem(storageKey,JSON.stringify(normalize(entries)))
    return true
  }catch{return false}
}

export function downloadHistory(entries:Entry[]){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(entries)],{type:'application/json'}))
  link.download='conlang-practice.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
