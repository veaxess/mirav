import dictionary from '../../language/dictionary.json' with {type:'json'}
import {families, letters} from '../../src/renderer/renderer.ts'

export const modes=['Recognition','Vowel marks','Vocabulary'] as const
export type Mode=typeof modes[number]
export type Question={mode:Mode,prompt:string,answer:string,choices:string[]}
export type Attempt={mode:Mode,prompt:string,answer:string,choice:string,ms:number}

function shuffle<T>(items:T[]){
  const result=items.slice()
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[result[i],result[j]]=[result[j],result[i]]
  }
  return result
}

const sounds=[...letters.keys()]
const vowels=sounds.filter(s=>letters.get(s)!.vowel)
const carriers=sounds.filter(s=>!letters.get(s)!.vowel)
const entries=Object.values(dictionary).flat()
const words=new Map<string,{form:string,peers:string[]}>()
for(const group of [dictionary.nouns,dictionary.properties]){
  const common=group.filter(({form,meaning})=>!meaning.includes(',') &&
    entries.filter(e=>e.form===form || e.meaning===meaning).length===1)
  const peers=common.map(e=>e.meaning)
  for(const {form,meaning} of common) words.set(meaning,{form,peers})
}

function distractors(mode:Mode,answer:string){
  if(mode==='Vocabulary') return shuffle(words.get(answer)!.peers.filter(m=>m!==answer)).slice(0,3)
  const sound=mode==='Recognition'?answer:answer.slice(-1)
  const carrier=answer.slice(0,-sound.length)
  const {pairs}=families.find(f=>f.pairs.flat().includes(sound))!
  const pair=pairs.find(p=>p.includes(sound))!
  const other=shuffle(pairs.filter(p=>p!==pair))[0]
  return [...pair,...other].filter(s=>s!==sound).map(s=>carrier+s)
}

function questions(items:Pick<Question,'mode'|'answer'|'prompt'>[]):Question[]{
  const slots:number[]=[]
  return items.map(({mode,prompt,answer})=>{
    if(!slots.length) slots.push(...shuffle([0,1,2,3]))
    const choices=shuffle(distractors(mode,answer))
    choices.splice(slots.pop()!,0,answer)
    return {mode,prompt,answer,choices}
  })
}

export function makeQuiz(mode:Mode,count:number,history:Attempt[]=[]):Question[]{
  if(!Number.isFinite(count) || count<1) return []
  const priority=new Map<string,number>()
  history.slice(-40).forEach(({mode:previous,answer,choice,ms})=>{
    if(previous!==mode) return
    const weight=answer!==choice?1.2:ms>=3000?0.9:0
    priority.set(answer,weight+0.4*(priority.get(answer)??0))
  })
  function order(answers:string[]){
    return answers.map(answer=>({answer,key:Math.random()+(priority.get(answer)??0)}))
      .sort((a,b)=>b.key-a.key).map(item=>item.answer)
  }
  function cycle(){
    if(mode==='Recognition') return order(sounds)
    if(mode==='Vocabulary') return order([...words.keys()])
    // Deal one card from each vowel deck per round, exhausting every carrier once.
    const decks=vowels.map(v=>order(carriers.map(c=>c+v)))
    return carriers.flatMap((_,i)=>order(decks.map(deck=>deck[i])))
  }
  const answers:string[]=[]
  while(answers.length<Math.floor(count)){
    const deck=cycle()
    if(deck[0]===answers.at(-1)) [deck[0],deck[1]]=[deck[1],deck[0]]
    answers.push(...deck)
  }
  return questions(answers.slice(0,count).map(answer=>{
    const form=mode==='Vocabulary'?words.get(answer)!.form:answer
    return {mode,answer,prompt:form}
  }))
}

export function retryQuiz(mistakes:Attempt[]):Question[]{
  return questions(mistakes.filter(a=>a.answer!==a.choice))
}

export function score(attempts:Attempt[]){
  let points=0,combo=0,best=0,correct=0
  for(const {choice,answer} of attempts){
    if(choice!==answer){combo=0;continue}
    points+=10*Math.min(4,1+Math.floor(combo/5))
    correct++
    best=Math.max(best,++combo)
  }
  const accuracy=attempts.length?Math.round(100*correct/attempts.length):0
  const rank=accuracy>=95?'S':accuracy>=90?'A':accuracy>=80?'B':accuracy>=70?'C':'D'
  return {points,combo,best,correct,accuracy,rank}
}
