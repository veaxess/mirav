import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeQuiz,modes} from './src/quiz.ts'
import {parseBackup,serializeBackup} from './src/storage.ts'

const sessions=modes.map((mode,i)=>({date:i+1,attempts:makeQuiz(mode,4).map(({prompt,answer,choices})=>({mode,prompt,answer,choice:choices[0],ms:500}))}))
test('phone backups round-trip every exercise without storing SVG or desktop history',()=>{
  const json=serializeBackup(sessions)
  assert.ok(!json.includes('<svg'))
  assert.deepEqual(parseBackup(json),sessions.slice().reverse())
  assert.throws(()=>parseBackup(JSON.stringify([{mode:'Learn',date:1,wpm:10}])))
})
test('one invalid record rejects the entire import',()=>{
  const data=JSON.parse(serializeBackup(sessions))
  data.sessions[1].attempts[0].ms=-5
  assert.throws(()=>parseBackup(JSON.stringify(data)))
  data.sessions[1].attempts[0].ms=200
  data.sessions[1].attempts[0].prompt='<svg></svg>'
  assert.throws(()=>parseBackup(JSON.stringify(data)))
  assert.throws(()=>parseBackup(serializeBackup([])))
})
