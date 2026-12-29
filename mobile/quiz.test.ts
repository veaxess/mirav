import assert from 'node:assert/strict'
import test from 'node:test'
import dictionary from '../language/dictionary.json' with {type:'json'}
import {families, letters, parse, render} from '../src/renderer/renderer.ts'
import {makeQuiz, modes, retryQuiz, score, type Attempt, type Question} from './src/quiz.ts'

function checkChoices({choices,answer}:Question){
  assert.equal(choices.length,4)
  assert.equal(new Set(choices).size,4)
  assert.ok(choices.includes(answer))
}

for(const mode of modes) test(`${mode}: exact length, distinct options and balanced answer positions`,()=>{
  assert.deepEqual(makeQuiz(mode,0),[])
  const quiz=makeQuiz(mode,32)
  assert.equal(quiz.length,32)
  const positions=[0,0,0,0]
  for(const q of quiz){
    assert.equal(q.mode,mode)
    checkChoices(q)
    positions[q.choices.indexOf(q.answer)]++
  }
  assert.deepEqual(positions,[8,8,8,8])
})

test('recognition covers every glyph with its counterpart and same-family distractors',()=>{
  const quiz=makeQuiz('Recognition',56)
  for(const start of [0,28]){
    assert.deepEqual(new Set(quiz.slice(start,start+28).map(q=>q.answer)),new Set(letters.keys()))
  }
  assert.notEqual(quiz[27].answer,quiz[28].answer)
  for(const {prompt,answer,choices} of quiz){
    assert.equal(prompt,answer)
    assert.deepEqual(render(prompt).unknown,[])
    const family=families.find(f=>f.pairs.flat().includes(answer))!
    assert.ok(choices.every(c=>family.pairs.flat().includes(c)))
    assert.ok(family.pairs.find(p=>p.includes(answer))!.every(c=>choices.includes(c)))
  }
})

test('marks cover every carrier-vowel combination with one carrier per question',()=>{
  const quiz=makeQuiz('Vowel marks',132)
  assert.equal(new Set(quiz.map(q=>q.answer)).size,132)
  for(let i=0;i<quiz.length;i+=6){
    assert.equal(new Set(quiz.slice(i,i+6).map(q=>q.answer.at(-1))).size,6)
  }
  for(const q of quiz){
    checkChoices(q)
    const [carrier,vowel]=parse(q.answer).tokens
    assert.equal(letters.get(carrier)?.vowel,false)
    assert.equal(q.prompt,q.answer)
    for(const c of q.choices){
      const tokens=parse(c).tokens
      assert.equal(tokens.length,2)
      assert.equal(tokens[0],carrier)
      assert.equal(letters.get(tokens[1])?.vowel,true)
    }
    const pair=families[0].pairs.find(p=>p.includes(vowel))!
    assert.ok(pair.every(v=>q.choices.includes(carrier+v)))
  }
})

test('vocabulary prompts have unique dictionary forms and English meanings',()=>{
  const entries=Object.values(dictionary).flat()
  const quiz=makeQuiz('Vocabulary',60)
  assert.equal(new Set(quiz.map(q=>q.prompt)).size,60)
  for(const q of quiz){
    for(const c of q.choices){
      const matches=entries.filter(e=>e.meaning===c)
      assert.equal(matches.length,1)
      const {form}=matches[0]
      assert.equal(entries.filter(e=>e.form===form).length,1)
      if(c===q.answer) assert.equal(q.prompt,form)
    }
  }
})

const hit:Attempt={mode:'Recognition',prompt:'p',answer:'p',choice:'p',ms:500}
const miss={...hit,choice:'b'}

test('recent misses and slow answers move forward without crowding out other sounds',t=>{
  t.mock.method(Math,'random',()=>0.5)
  const slow={...hit,answer:'r',choice:'r',prompt:'r',ms:6000}
  const quiz=makeQuiz('Recognition',12,[slow,miss])
  assert.deepEqual(quiz.slice(0,2).map(q=>q.answer),['p','r'])
  assert.equal(new Set(quiz.map(q=>q.answer)).size,12)
  const recent=Array<Attempt>(50).fill(hit)
  assert.deepEqual(makeQuiz('Recognition',8,[slow,...recent]),makeQuiz('Recognition',8,recent))
})

test('retry keeps only missed prompts and rebuilds mode-specific choices',()=>{
  const mistakes=modes.map(mode=>{
    const {prompt,answer,choices}=makeQuiz(mode,1)[0]
    return {mode,prompt,answer,choice:choices.find(c=>c!==answer)!,ms:800}
  })
  const retry=retryQuiz([hit,...mistakes])
  assert.equal(retry.length,mistakes.length)
  retry.forEach((q,i)=>{
    const {mode,prompt,answer}=mistakes[i]
    assert.deepEqual({mode:q.mode,prompt:q.prompt,answer:q.answer},{mode,prompt,answer})
    checkChoices(q)
  })
})

test('multipliers start after each five hits, cap at four and reset on a miss',()=>{
  const hits=(n:number)=>Array<Attempt>(n).fill(hit)
  for(const [n,points] of [[5,50],[6,70],[10,150],[11,180],[15,300],[16,340],[21,540]]){
    assert.equal(score(hits(n)).points,points)
  }
  assert.deepEqual(score([...hits(6),miss,hit]),{points:80,combo:1,best:6,correct:7,accuracy:88,rank:'B'})
  assert.deepEqual(score([]),{points:0,combo:0,best:0,correct:0,accuracy:0,rank:'D'})
  for(const [i,rank] of ['S','A','B','C','D'].entries()){
    assert.equal(score([...hits(10-i),...Array<Attempt>(i).fill(miss)]).rank,rank)
  }
})
