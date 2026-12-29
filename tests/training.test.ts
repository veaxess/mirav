import test from 'node:test'
import assert from 'node:assert/strict'
import {begin,exercise,makeRound,press,targetedRound} from '../src/keyboard/trainer.ts'
import {letters,render} from '../src/renderer/renderer.ts'

test('every mastery glyph opens a playable drill, even without dictionary examples',()=>{
  for(const sound of letters.keys()){
    const round=targetedRound(sound)
    assert.equal(round.targets[0].sound,sound)
    round.lines.forEach((text,line)=>{
      assert.ok(round.targets.some(t=>t.line===line&&t.sound===sound))
      assert.deepEqual(render(text).unknown,[])
    })
    assert.equal(round.targets.reduce((s,t,i)=>press(round,s,t.sound,i*100),begin()).position,round.targets.length)
  }
})

test('drills distinguish attached vowels from standalone and consecutive ones',()=>{
  const drill=exercise('Words',0,['ma ai tʃu'])
  assert.deepEqual(drill.targets.filter(t=>t.attached).map(t=>t.sound),['a','u'])
  assert.equal(drill.targets.filter(t=>t.sound!==' ').length,render(drill.lines[0]).count)
})

test('weaknesses isolate missed marks while adaptive Words mixes them with regular words',()=>{
  const seed=exercise('Words',0,['ma'])
  const {metrics}=press(seed,press(seed,begin(),'m',1),'e',2)
  const weak=makeRound('Weaknesses',0,10,metrics)
  const targets=weak.lines.flatMap(line=>line.split(' '))
  assert.equal(targets.length,10)
  assert.ok(targets.every(word=>weak.targets.some(t=>t.word===word&&t.attached&&t.sound==='a')))
  const mixed=makeRound('Words',0,10,metrics)
  assert.notDeepEqual(mixed.lines,weak.lines)
  assert.notDeepEqual(mixed.lines,makeRound('Words',0,10).lines)
})

test('sentence targets end on complete lines and count spaces only once',()=>{
  const round=makeRound('Sentences',0,25)
  const count=round.lines.join(' ').split(' ').length
  assert.ok(count>=25&&count-round.lines.at(-1)!.split(' ').length<25)
  assert.equal(round.targets.filter(t=>t.sound===' ').length,count-1)
})
