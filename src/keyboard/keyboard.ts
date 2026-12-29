import personal from '../../keyboard/personal.json' with {type:'json'}
import {parse} from '../renderer/renderer.ts'

const mapping:Partial<Record<string,string>>=personal.find(layout=>layout.name==='Stable')!.mapping
const iso:Record<string,string>={'è':'BracketLeft','ò':'Semicolon','à':'Quote','ù':'Backslash'}
export const rows=['qwertyuiopè','asdfghjklòàù','zxcvbnm'].map(row=>Array.from(row,key=>({
  key,code:iso[key]??'Key'+key.toUpperCase(),sound:mapping[key]??''
})))
// Leave non-phoneme slots to the native keyboard, including Shift and Caps Lock.
export const byCode=new Map(rows.flat().filter(k=>k.sound).map(key=>[key.code,key.sound]))
export const aseloKeys=[...'aselo'].map(sound=>rows.flat().find(k=>k.sound===sound)!.key.toUpperCase()).join(' ')

// Protect both edges of an insertion from the transcription parser's shortcuts.
export function keyboardText(value:string,start:number,end:number,sound:string){
  const joins=(pair:string)=>pair.length===2&&parse(pair).tokens.length===1&&!pair.includes('·')
  const before=joins(value.slice(Math.max(0,start-1),start)+sound[0])
  const after=joins(sound.slice(-1)+value.slice(end,end+1))
  return (before?'·':'')+sound+(after?'·':'')
}

export function previousSound(value:string,caret:number){
  const prefix=value.slice(0,caret)
  const length=/[td]$/u.test(prefix)?1:/(?:tʃ|dʒ)$/.test(prefix)?2:1
  const start=Math.max(0,caret-length)
  return value[start-1]==='·'?start-1:start
}
