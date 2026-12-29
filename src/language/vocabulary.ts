import dictionary from '../../language/dictionary.json' with {type:'json'}
import {parse} from '../renderer/renderer.ts'

const labels:Record<keyof typeof dictionary,string>={
  nouns:'Nouns', roots:'Roots', derivatives:'Derived words', properties:'Properties',
  particles:'Particles', affixes:'Verb markers · attach to verb', relations:'Relations',
  links:'Connectors', numbers:'Numbers', questionWords:'Question words', personMarkers:'Person markers'
}

export type Tense='contextual'|'past'|'future'

const vowelOwners=new Set(dictionary.personMarkers.map(e=>e.form).filter(f=>/^[iu]/.test(f)))
const words=new Set(Object.values(dictionary).flat().map(e=>e.form))

// Use only between independent words, never between parts of a verb.
export function spokenPair(left:string,right:string){
  const ownerBoundary=/[^aeiouə]$/.test(left)&&vowelOwners.has(right)
  return left+(ownerBoundary||words.has(left+right)?' hə ':' ')+right
}

function attached(person:string){
  return ['ma','mo','me'].includes(person)?person.slice(1):person
}

// An empty slot leaves that participant outside the verb (or implicit).
export function verbForm(root:string,subject='',object='',tense:Tense='contextual',negative=false){
  const before=attached(subject),after=attached(object)
  const bridge=/[lr]$/.test(before)&&/^[^aeiouə]{2}/.test(root)?'ə':''
  let word=before+bridge+root+after
  if(tense!=='contextual'){
    const prefix=tense==='past'?'p':'b'
    word=prefix+(/^[aeiouə]/.test(word)?'':'ə')+word
  }
  if(!negative) return word
  const open=/^[aeiouəw]/.test(word)?'f':'fə'
  const close=/[sfʃ]$/.test(word)?'əʃ':word.endsWith('t')?'·ʃ':'ʃ'
  return open+word+close
}

export function rootOf(form:string){
  const sounds=parse(form).tokens
  sounds[sounds.length-2]='e'
  return sounds.join('')
}

const groups=(Object.keys(labels) as (keyof typeof labels)[]).map(key=>({
  label:labels[key],
  entries:dictionary[key].map(({form,meaning})=>({
    form,meaning,english:meaning.toLowerCase().replace(/^to /,''),
    root:key==='derivatives'?rootOf(form):key==='roots'?form:undefined
  }))
}))
const families=new Map(groups.flatMap(group=>group.entries.flatMap(entry=>
  entry.root?[[entry.form,entry.root] as const]:[])))

export function searchDictionary(input:string){
  const query=input.trim().toLowerCase()
  if(!query) return groups
  const spelling=parse(query).tokens.join('')
  const family=families.get(spelling)
  return groups.map(({label,entries})=>{
    const matches=entries.flatMap(entry=>{
      const rank=entry.form===spelling || entry.english===query ? 0
        : family && entry.root===family ? 1
        : entry.form.startsWith(spelling) || entry.english.startsWith(query) ? 2
        : entry.form.includes(spelling) || entry.meaning.toLowerCase().includes(query) ? 3 : -1
      return rank<0?[]:[{entry,rank}]
    }).sort((a,b)=>a.rank-b.rank)
    return {label,rank:matches[0]?.rank??4,entries:matches.map(match=>match.entry)}
  }).filter(group=>group.entries.length).sort((a,b)=>a.rank-b.rank)
}
