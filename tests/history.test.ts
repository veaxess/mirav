import test from 'node:test'
import assert from 'node:assert/strict'
import {parseBackup,replaceHistory,lastKey,storageKey} from '../src/keyboard/history.ts'
import {begin} from '../src/keyboard/scoring.ts'

const entry={date:123,mode:'Practice',round:2,accuracy:97,wpm:20,ppm:95}
const detail={score:120,rank:'B',best:12,words:3,perfect:2,ms:15000,errors:1,inputs:14,achievements:[],transcription:true,guide:false,metrics:begin().metrics}

test('backup import preserves details, sorts newest first and migrates earlier mode names',()=>{
  const entries=parseBackup(JSON.stringify([entry,{...entry,date:500,mode:'Speed',detail}]))
  assert.deepEqual(entries.map(e=>e.mode),['Sentences','Words'])
  assert.deepEqual(entries[0].detail,detail)
})

test('bad or partially invalid imports cannot silently replace existing history',()=>{
  for(const data of [null,[],{},[entry,null],[entry,{...entry,accuracy:101}],[{...entry,detail:{}}],[{...entry,mode:'other'}]]){
    assert.throws(()=>parseBackup(JSON.stringify(data)))
  }
})

test('reset removes only history and last practice location; failed restore preserves both',()=>{
  const values=new Map([[storageKey,'saved'],[lastKey,'stage'],['mirav.preferences.v1','prefs']])
  const storage={removeItem:(k:string)=>values.delete(k),setItem:()=>{throw Error('quota')}}
  assert.throws(()=>replaceHistory([entry],storage))
  assert.equal(values.get(storageKey),'saved')
  assert.equal(values.get(lastKey),'stage')
  replaceHistory([],storage)
  assert.deepEqual([...values],[['mirav.preferences.v1','prefs']])
})
