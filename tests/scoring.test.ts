import test from 'node:test'
import assert from 'node:assert/strict'
import {begin,multiplier,press,results} from '../src/keyboard/scoring.ts'
import {keyFor,type Round} from '../src/keyboard/trainer.ts'

function fixture(mode:Round['mode'],...lines:string[]):Round{
  const targets:Round['targets']=[]
  lines.forEach((text,line)=>{
    let cursor=0
    for(const word of text.split(' ')){
      if(targets.length) targets.push({sound:' ',line,cursor:-1,meaning:'',attached:false,word:''})
      Array.from(word).forEach((sound,i)=>targets.push({sound,line,cursor:cursor++,meaning:'',attached:i>0&&sound==='a',word}))
    }
  })
  return {targets,lines,mode,index:0}
}

test('perfect bonuses count completed words and sentence lines, not separators',()=>{
  for(const mode of ['Words','Sentences'] as const){
    const round=fixture(mode,'ma ma','ma')
    const state=round.targets.reduce((s,t,i)=>press(round,s,t.sound,i*100),begin())
    assert.equal(state.words,3)
    assert.equal(state.perfect,3)
    assert.equal(state.bestWords,3)
    assert.equal(state.perfectSentences,mode==='Sentences'?2:0)
    assert.equal(state.score,80+150+200*state.perfectSentences)
    assert.equal(state.metrics.hits.Space,2)
    assert.equal(state.session.transitions,3)
    assert.equal(state.started,0)
    assert.equal(state.ended,700)
    assert.equal(press(round,state,'m',900),state)
  }
})

test('retries preserve position, count misses and spoil only the affected word and sentence',()=>{
  const round=fixture('Sentences','ma ma','ma')
  const first=press(round,begin(),'m',0)
  let state=press(round,first,'u',100)
  assert.equal(state.wrong,'u')
  assert.equal(state.combo,0)
  assert.equal(state.position,1)
  assert.deepEqual(first.metrics.misses,{})
  state=press(round,state,'u',200)
  round.targets.slice(1).forEach(({sound},i)=>{state=press(round,state,sound,(i+1)*60000/7)})
  assert.deepEqual(state.mistakes,['ma'])
  assert.deepEqual(state.metrics.misses,{'+a':2})
  assert.deepEqual(state.metrics.confusions,{'a → u':2})
  assert.equal(state.perfect,2)
  assert.equal(state.bestWords,2)
  assert.equal(state.perfectSentences,1)
  assert.equal(state.score,380)
  const stats=results(state)
  assert.deepEqual(stats.missed,[[keyFor('a'),2]])
  assert.equal(stats.errors,2)
  assert.equal(stats.ms,60000)
  assert.equal(stats.accuracy,80)
  assert.equal(stats.ppm,6)
  assert.equal(stats.wpm,2)
  assert.equal(stats.rank,'C')
})

test('hesitation aggregates exclude pauses and retries without retaining unknown input',()=>{
  const round=fixture('Words','mamama')
  let state=begin()
  for(const [i,time] of [0,100,2100,2300,2400,2600].entries()){
    if(i===4){
      state=press(round,state,'unknown input',2350)
      assert.ok(!JSON.stringify(state).includes('unknown input'))
    }
    state=press(round,state,round.targets[i].sound,time)
  }
  assert.deepEqual(state.metrics.hits,{m:3,'+a':3})
  assert.deepEqual(state.metrics.times,{'+a':{count:3,ms:500}})
  assert.deepEqual(state.metrics.pairs,{'m → a':{count:3,ms:500}})
})

test('multipliers apply on threshold hits and comeback requires a fresh streak after a miss',()=>{
  assert.deepEqual([9,10,24,25,49,50,99,100].map(multiplier),[1,1.5,1.5,2,2,3,3,4])
  const round=fixture('Words','m'.repeat(125))
  let state=begin()
  for(let i=1;i<=100;i++) state=press(round,state,'m',i*100)
  assert.equal(state.score,9*10+15*15+25*20+50*30+40)
  assert.equal(state.comeback,false)
  state=press(round,state,'a',10050)
  for(let i=101;i<=124;i++) state=press(round,state,'m',i*100)
  assert.equal(state.comeback,false)
  state=press(round,state,'m',12500)
  assert.equal(state.comeback,true)
  assert.equal(state.best,100)
  assert.equal(results(state).rank,'S')
})
