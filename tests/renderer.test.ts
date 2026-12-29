import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fittedMark} from '../src/renderer/contour.ts'
import dictionary from '../language/dictionary.json' with {type:'json'}
import {searchDictionary,spokenPair,verbForm} from '../src/language/vocabulary.ts'
import {firstDifference,lessons} from '../src/language/practice.ts'
import {parse,letters,compact,defaults,render,groupWord,markPath,levelI,tight} from '../src/renderer/renderer.ts'

import {byCode,keyboardText,previousSound,rows} from '../src/keyboard/keyboard.ts'
import {readingLines,readingPairs} from '../keyboard/optimizer/readings.ts'
import standard from '../keyboard/v1.json' with {type:'json'}
import {fingers,leftShare} from '../keyboard/optimizer/wasd.ts'
import {emptySession,recordPress,report} from '../src/keyboard/typing.ts'
import {begin,makeRound,press,results,stages,keyFor} from '../src/keyboard/trainer.ts'

test('Learn starts with the rests and covers all 28 sounds without introducing future keys',()=>{
  const introduced=new Set<string>()
  assert.equal(stages[0],'awdjio')
  stages.forEach((group,index)=>{
    const round=makeRound('Learn',index)
    for(const k of group) introduced.add(k.toUpperCase())
    assert.deepEqual(round.lines[0].split(' ').map(keyFor).sort(),[...group.toUpperCase()].sort())
    for(const {sound} of round.targets) if(sound!==' ') assert.ok(introduced.has(keyFor(sound)))
  })
  assert.equal(introduced.size,28)
})

test('Learn shuffles both the stage introduction and dictionary drills',t=>{
  const random=t.mock.method(Math,'random',()=>0)
  const first=makeRound('Learn',0)
  random.mock.mockImplementation(()=>0.999999)
  const second=makeRound('Learn',0)
  assert.notEqual(first.lines[0],second.lines[0])
  assert.notDeepEqual(first.lines.slice(1),second.lines.slice(1))
})

test('all modes accept one press per sound or space, ignoring sentence punctuation',()=>{
  for(const mode of ['Learn','Words','Sentences','Weaknesses'] as const) for(let i=0;i<5;i++){
    const round=makeRound(mode,i)
    let state=begin()
    round.targets.forEach(({sound},j)=>{state=press(round,state,sound,j*150)})
    const stats=results(state)
    assert.equal(stats.accuracy,100)
    assert.equal(state.ended,(round.targets.length-1)*150)
    assert.equal(state.session.sounds,round.lines.reduce((n,line)=>n+render(line).count,0))
    assert.equal(press(round,state,'a',90000),state)
  }
})

test('trainer scores missed targets and breaks transitions on errors and spaces',()=>{
  const round=makeRound('Sentences',0)
  let state=press(round,begin(),'m',0)
  assert.equal(state.position,0)
  assert.equal(state.wrong,'m')
  const n=round.targets.length
  round.targets.forEach(({sound},i)=>{state=press(round,state,sound,(i+1)*60000/n)})
  const stats=results(state)
  assert.deepEqual(stats.missed,[['O',1]])
  assert.equal(stats.accuracy,Math.round(1000*n/(n+1))/10)
  assert.equal(stats.wpm,Math.round(n/5))
  assert.equal(stats.ppm,state.session.sounds)
  assert.equal(state.session.transitions,state.session.sounds-round.lines.join(' ').split(' ').length)
})

test('script cursor highlights the carrier and its vowel separately and resets on later words',()=>{
  const text='ma tʃu'
  for(let i=0;i<4;i++){
    const image=render(text,levelI,false,true,i)
    assert.equal(image.svg.match(/stroke="#ff4d4d"/g)?.length,1)
    assert.equal(image.width,render(text).width)
    assert.notEqual(image.svg,render(text,levelI,false,true,i-1).svg)
  }
  assert.ok(!render(text).svg.includes('#ff4d4d'))
})
import {mergePairs,movementCost,readProfile} from '../keyboard/optimizer/calibration.ts'

test('calibration keeps direction, weights samples and preserves sparse fallbacks',()=>{
  const a={keys:'A → B',count:2,meanMs:90}
  const b={keys:'B → A',count:4,meanMs:180}
  const pairs=mergePairs([a,b],[{...a,count:1,meanMs:120}])
  assert.deepEqual(pairs,[{...a,count:3,meanMs:100},b])
  const cost=movementCost(readProfile({layout:'English QWERTY',pairs:[...pairs,{keys:'I → N',count:1,meanMs:120}]}))
  assert.ok(cost('a','b',0)<cost('b','a',0))
  assert.equal(cost('i','n',3),3)
  assert.equal(cost('è','n',.65),.65)
  assert.throws(()=>readProfile({layout:'Optimized',pairs}))
  assert.throws(()=>readProfile({layout:'English QWERTY',pairs:[a,a]}))
})

test('keyboard comparison counts reading pairs without crossing word boundaries',()=>{
  const lines=readingLines(readFileSync(new URL('../language/grammar.md',import.meta.url),'utf8'))
  const keys=rows.flat()
  const mapping=Object.fromEntries(keys.map(k=>[k.key,k.sound]))
  const active=readingPairs(lines,mapping),other=readingPairs(lines,standard.mapping)
  assert.equal(active.length,287)
  assert.equal(other.length,287)
  assert.deepEqual(readingPairs(['a|e / a i'],mapping),[])
})

test('Italian accented positions survive calibration and profile import',()=>{
  const session=['BracketLeft','Semicolon','Quote','Backslash'].reduce((s,k,i)=>recordPress(s,k,i*100),emptySession('English QWERTY'))
  const {pairs}=readProfile(report(session))
  assert.deepEqual(pairs.map(p=>p.keys).sort(),['È → Ò','Ò → À','À → Ù'].sort())
})

test('WASD model keeps the left thumb active and allows occasional crossover',()=>{
  for(const group of ['aq','ws','defrgt','zxcv','ujm','ik','oplò','èàù']){
    for(const key of group) assert.deepEqual(fingers(key),fingers(group[0]))
  }
  for(const key of 'bhy') assert.equal(leftShare(key),.1)
  assert.equal(leftShare('v'),1)
  assert.equal(leftShare('n'),0)
})

test('typing report measures aselo and exports aggregates, not event history',()=>{
  const session=[...'OCIAP'].reduce((s,k,i)=>recordPress(s,'Key'+k,100*i),emptySession())
  const stats=report(session)
  assert.equal(stats.alternationPercent,100)
  assert.equal(stats.leftPercent,40)
  assert.equal(stats.homePercent,20)
  assert.equal(stats.meanIntervalMs,100)
  assert.equal(stats.transitions,4)
  assert.ok(!('previous' in stats))
})

test('typing intervals exclude gaps, editing, punctuation and pauses',()=>{
  let s=emptySession()
  for(const [i,code] of ['KeyL','KeyW','Space','KeyL','KeyW','Backspace','KeyL','Comma','KeyO','Period','KeyA','','KeyF'].entries()){
    s=recordPress(s,code,i*100)
  }
  s=recordPress(s,'KeyL',3200)
  const stats=report(recordPress(s,'KeyW',3400))
  assert.equal(stats.backspaces,1)
  assert.equal(stats.sounds,10)
  assert.deepEqual(stats.pairs,[{keys:'L → W',count:3,meanMs:133}])
})

test('personal WASD layout uses all letters and two accents, preserving punctuation',()=>{
  assert.equal(byCode.size,28)
  assert.deepEqual(new Set(byCode.values()),new Set(letters.keys()))
  assert.equal([...'OCIAP'].map(k=>byCode.get('Key'+k)).join(''),'aselo')
  assert.equal(byCode.get('KeyP'),'o')
  for(const key of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') assert.ok(byCode.has('Key'+key))
  assert.equal(byCode.get('KeyN'),'x')
  assert.equal(byCode.get('KeyM'),'dʒ')
  assert.equal(byCode.has('Comma'),false)
  assert.equal(byCode.has('Quote'),false)
  assert.deepEqual(rows.map(row=>row.filter(k=>k.sound).map(k=>k.key).join('')),['qwertyuiopè','asdfghjklò','zxcvbnm'])
  assert.equal(byCode.has('Backslash'),false)
  assert.equal(byCode.get('KeyR'),'p')
  assert.equal(byCode.get('KeyV'),'n')
  assert.equal(report(recordPress(recordPress(emptySession(),'KeyP',0),'KeyN',100)).sounds,2)
  assert.equal([...'OXIV EOVUW DO'].map(k=>byCode.get('Key'+k)??k).join(''),'afen vanir ma')
  assert.deepEqual(['BracketLeft','Semicolon','KeyK','KeyL'].map(k=>byCode.get(k)),['ʃ','g','ə','b'])
})

test('the same six keyboard vowels render independently or attach to all 22 consonants',()=>{
  const vowels=[...byCode.values()].filter(s=>letters.get(s)!.vowel)
  assert.equal(vowels.length,6)
  for(const v of vowels){
    assert.equal(groupWord([v])[0].glyph.sound,v)
    for(const c of byCode.values()) if(!letters.get(c)!.vowel){
      const units=groupWord(parse(c+keyboardText(c,c.length,c.length,v)).tokens)
      assert.equal(units.length,1)
      assert.equal(units[0].vowel?.sound,v)
    }
  }
})

test('dedicated keys preserve individual phonemes even across shortcut boundaries',()=>{
  for(const a of letters.keys()) for(const b of letters.keys()){
    const text=a+keyboardText(a,a.length,a.length,b)
    assert.deepEqual(parse(text).tokens,[a,b])
    assert.equal(previousSound(text,text.length),a.length)
    assert.deepEqual(parse(keyboardText(b,0,0,a)+b).tokens,[a,b])
  }
  assert.equal(keyboardText('sah',1,2,'k'),'k·')
})

test('dictionary forms are unique and render in Level I',()=>{
  const forms=Object.values(dictionary).flat().map(entry=>entry.form)
  assert.equal(new Set(forms).size,forms.length)
  const glyphs=new Set<string>()
  for(const form of forms){
    const result=render(form)
    assert.deepEqual(result.unknown,[])
    assert.ok(result.count>0)
    assert.equal(result.risks,0,form)
    assert.ok(!glyphs.has(result.svg),`Duplicate rendering: ${form}`)
    glyphs.add(result.svg)
  }
})

test('roots use the lexical sound patterns and derivatives change only the final vowel',()=>{
  const roots=new Set(dictionary.roots.map(entry=>entry.form))
  const clusters='pr br tr dr kr gr pl bl kl gl fr fl vr sp st sk sm sn kw tw sw'.split(' ')
  for(const root of roots){
    const sounds=parse(root).tokens
    assert.equal(sounds.at(-2),'e',root)
    assert.ok('m n l r s ʃ f k t'.split(' ').includes(sounds.at(-1)!),root)
    const onset=sounds.slice(0,-2)
    if(onset.length>=3){
      assert.equal(letters.get(onset.pop()!)?.vowel,false,root)
      assert.equal(letters.get(onset.pop()!)?.vowel,true,root)
    }
    if(onset.length===1) assert.equal(letters.get(onset[0])?.vowel,false,root)
    else assert.ok(clusters.includes(onset.join('')),root)
  }
  for(const {form} of dictionary.derivatives){
    const sounds=parse(form).tokens
    assert.ok(['a','o','ə','i','u'].includes(sounds.at(-2)!),form)
    sounds[sounds.length-2]='e'
    assert.ok(roots.has(sounds.join('')),form)
  }
})

test('dictionary lookup supports English, typing shortcuts and word families',()=>{
  const matches=(query:string)=>searchDictionary(query).flatMap(group=>group.entries.map(e=>e.form))
  assert.equal(matches(' TRAVEL ')[0],'saven')
  assert.equal(matches('sher')[0],'ʃer')
  for(const word of ['saven','savan','savun']){
    const family=matches(word)
    assert.equal(family[0],word)
    assert.ok(['saven','savan','savun'].every(f=>family.includes(f)))
  }
  assert.deepEqual(matches('unlisted word'),[])
  assert.equal(matches('').length,Object.values(dictionary).flat().length)
})

test('verb boundaries preserve pronoun contrasts and the order of markers',()=>{
  assert.equal(verbForm('sel','ma','mo'),'aselo')
  assert.equal(verbForm('sel','ume','ma'),'umesela')
  assert.equal(verbForm('kler','wal'),'waləkler')
  assert.equal(verbForm('kler','war'),'warəkler')
  assert.equal(verbForm('sel','wal','we'),'walselwe')
  assert.equal(verbForm('gler','iwar','wo','past',true),'fəpiwarəglerwoʃ')
  assert.equal(verbForm('sel','wa','mo','future',true),'fəbəwaseloʃ')
  assert.equal(verbForm('ket','ma','','contextual',true),'faket·ʃ')
  assert.equal(verbForm('sen','ma','','contextual',true),'fasenʃ')
  assert.equal(verbForm('nes','','','contextual',true),'fənesəʃ')
})

test('a verb cannot also be an aspect, modal or question marker plus another verb',()=>{
  const roots=new Set(dictionary.roots.map(e=>e.form))
  for(const marker of ['ki','ku','kə','se','ze','ke','ta']){
    for(const root of roots) assert.ok(!roots.has(marker+root),marker+' '+root)
  }
})

test('basic noun and verb boundaries survive removing spaces',()=>{
  const nouns=[...dictionary.nouns,...dictionary.derivatives.filter(e=>!e.form.includes('ə'))]
  for(const [first,second] of [[nouns,dictionary.roots],[dictionary.roots,nouns],[nouns,nouns]]){
    const seen=new Set<string>()
    for(const a of first) for(const b of second){
      const joined=a.form+b.form
      assert.ok(!seen.has(joined),`Ambiguous split: ${a.form} ${b.form}`)
      seen.add(joined)
    }
  }
})

test('the spoken cue separates owners and counts without changing ordinary phrases',()=>{
  assert.equal(spokenPair('vari','ma'),'vari ma')
  assert.equal(spokenPair('var','ima'),'var hə ima')
  assert.equal(spokenPair('sa','vun'),'sa hə vun')
  assert.equal(spokenPair('lo','rul'),'lo hə rul')
  const nouns=[...dictionary.nouns,...dictionary.derivatives.filter(e=>!e.form.includes('ə'))]
  const seen=new Set<string>()
  for(const noun of nouns) for(const owner of dictionary.personMarkers){
    const phrase=spokenPair(noun.form,owner.form)
    const spoken=phrase.replaceAll(' ','')
    assert.ok(!seen.has(spoken),phrase)
    seen.add(spoken)
  }
})

test('core verb forms stay distinct from one another and from dictionary entries',()=>{
  const forms=new Set(Object.values(dictionary).flat().map(entry=>entry.form))
  // Empty slots stand for separate nouns, omitted objects or an implicit listener.
  const slots=['','mi','mu',...dictionary.personMarkers.map(({form})=>form)]
  for(const {form:root} of dictionary.roots){
    for(const subject of slots) for(const object of slots){
      for(const tense of ['contextual','past','future'] as const) for(const negative of [false,true]){
        if(!subject&&!object&&tense==='contextual'&&!negative) continue
        const word=verbForm(root,subject,object,tense,negative)
        // The Writer's input separator is not pronounced.
        const spoken=word.replaceAll('·','')
        assert.doesNotMatch(spoken,/[^aeiouə]{3}/,word)
        assert.ok(!forms.has(spoken),`Conflicting verb: ${word}`)
        forms.add(spoken)
      }
    }
  }
  for(const {text} of lessons){
    for(const word of text.toLowerCase().split(/[\s.,?!]+/).filter(Boolean)) assert.ok(forms.has(word),word)
  }
  const grammar=readFileSync(new URL('../language/grammar.md',import.meta.url),'utf8')
  // Check multiword examples, not the sound inventory or notation for templates.
  const examples=grammar.split('## Sound and word boundaries')[1].split('### Marking a word boundary')[1]
  for(const [,phrase] of examples.matchAll(/`([^`\n]+)`/g)){
    if(!/[ .!?]/.test(phrase) || /[+…/]/.test(phrase)) continue
    for(const word of phrase.toLowerCase().split(/[\s.,?!]+/).filter(Boolean)){
      assert.ok(forms.has(word.replaceAll('·','')),`Unknown form ${word} in ${phrase}`)
    }
    assert.deepEqual(render(phrase).unknown,[],phrase)
  }
})

test('practice lines render and match their own answers',()=>{
  for(const {text} of lessons){
    const line=render(text)
    assert.deepEqual(line.unknown,[],text)
    assert.equal(line.risks,0,text)
    assert.equal(firstDifference(text,text),0)
  }
})

test('practice accepts Writer shortcuts but distinguishes sounds and boundaries',()=>{
  assert.equal(firstDifference('  ASHERO  ','Aʃero.'),0)
  assert.equal(firstDifference('ta   osela','Ta osela?'),0)
  assert.equal(firstDifference('Afen vanir mo','Afen vanir ma.'),3)
  assert.equal(firstDifference('Taosela','Ta osela?'),1)
  assert.equal(firstDifference('Ta','Ta osela?'),2)
  assert.equal(firstDifference('Ta osela ma','Ta osela?'),3)
  assert.equal(firstDifference('As·hero','Aʃero.'),1)
  assert.equal(firstDifference('','Aʃero.'),1)
})

test('28 letters and unambiguous input shortcuts',()=>{
  assert.equal(letters.size,28)
  assert.deepEqual(parse('Shzhchdjkhys·h').tokens,['ʃ','ʒ','tʃ','dʒ','x','j','s','h'])
  for(const sound of letters.keys()) assert.deepEqual(parse(sound).tokens,[sound])
})

test('negating ket before a separate noun preserves the final t',()=>{
  assert.deepEqual(parse('faket·ʃ kut').tokens,['f','a','k','e','t','ʃ',' ','k','u','t'])
  assert.notEqual(render('faket·ʃ kut').svg,render('faketʃ kut').svg)
})

test('square-family affricates and liquids differ only by their dots',()=>{
  for(const [plain,dotted] of [['tʃ','dʒ'],['l','r']]){
    assert.deepEqual(letters.get(dotted),{...letters.get(plain),sound:dotted,dot:true})
  }
  assert.equal(render('cha').svg,render('tʃa').svg)
  assert.notEqual(render('cha').svg,render('ra').svg)
})

test('each consonant takes only the vowel immediately after it',()=>{
  for(const [word,expected] of Object.entries({
    selora:'se lo ra', eluna:'e lu na', kris:'k ri s', vair:'va i r',
    ai:'a i', auren:'a u re n', trevin:'t re vi n', kestal:'ke s ta l',
    ana:'a na', dja:'dʒa', aai:'a a i', maai:'ma a i'
  })){
    const groups=groupWord(parse(word).tokens)
    assert.equal(groups.map(({glyph,vowel})=>glyph.sound+(vowel?.sound??'')).join(' '),expected)
  }
  assert.doesNotMatch(render('m a m,a m\na',levelI,false,false).svg,/#ff4d4d/)
})

test('level marks share the same shapes above and below',()=>{
  const paths=new Set<string>()
  for(const [upper,lower] of [['a','o'],['e','ə'],['i','u']]){
    const d=markPath(upper,defaults)
    paths.add(d)
    const bottom=markPath(lower,defaults)
    assert.equal(d,bottom)
    assert.ok(render('h'+upper,defaults).svg.includes(`translate(0 -54)" d="${d}"`))
    assert.ok(render('h'+lower,defaults).svg.includes(`translate(0 54)" d="${bottom}"`))
  }
  assert.equal(paths.size,3)
})

test('vowel marks leave connectors and word width unchanged',()=>{
  const {svg,width}=render('maheru',defaults)
  assert.match(svg,/M75 0H160/)
  assert.match(svg,/M160 0H245/)
  assert.match(render('mahechu',defaults).svg,/M160 0H278/)
  assert.equal(width,render('mhr',defaults).width)
  assert.equal(render('vair',defaults).width,render('vir',defaults).width+defaults.spacing)
})

test('marks clear the horizontal letters even at maximum stroke and minimum spacing',()=>{
  const settings={...defaults,stroke:8,mark:68,spacing:86,dot:12}
  const r=render('hahehi xoxəxu',settings,false,false)
  assert.equal(r.risks,0)
  assert.equal(r.svg.match(/<circle /g)?.length,3)
  assert.equal(r.svg.match(/#ff4d4d/g)?.length,6)
  const mono=render('hahehi xoxəxu',settings,true,true)
  assert.ok(!mono.svg.includes('#ff4d4d'))
  assert.equal(mono.area,r.area)
})

test('phrase bars group the approved sentences without changing their layout',()=>{
  for(const [plain,explicit] of [
    ['Lo vari siri pem paku zuri','Lo|vari|siri / pem / paku|zuri'],
    ['Lo sanu ki des kuta ma','Lo|sanu / ki|des / kuta|ma']
  ]){
    const auto=render(plain),manual=render(explicit)
    assert.deepEqual(manual.unknown,[])
    assert.equal(auto.svg,manual.svg)
    assert.equal(auto.svg.match(/ -20V20/g)?.length,3)
    assert.deepEqual(auto.footprint,render(plain.replaceAll(' ','/')).footprint)
    assert.equal(auto.count,manual.count)
  }
})

test('bar joins use actual letter anchors without absorbing a following vowel',()=>{
  const linked=render('l|a')
  assert.equal(linked.svg,render('l | a').svg)
  assert.match(linked.svg,/M42 0H114M96 -20V20/)
  assert.equal(linked.width,render('l a').width)
  assert.ok(linked.width>render('la').width)
  assert.equal(firstDifference('Afen / vanir|ma','Afen vanir ma.'),0)
})

test('phrase cues stop at overrides, clause boundaries and punctuation',()=>{
  for(const text of ['lo/vari','lo, vari','lo. vari','lo\nvari','lo  vari','lo,|vari','asel vari','vari pem pom','ta osela?']){
    assert.doesNotMatch(render(text).svg,/ -20V20/,text)
  }
  for(const [plain,explicit] of [
    ['Ro ka vari siri ma','Ro|ka|vari|siri|ma'],
    ['Afen vanir ma','Afen / vanir|ma'],
    ['Akem va lo bun','Akem / va|lo|bun'],
    ['Se ki akler la vanir nimi','Se|ki|akler / la|vanir|nimi'],
    ['Vari pem paku və falu','Vari / pem / paku / və|falu']
  ]) assert.equal(render(plain).svg,render(explicit).svg,plain)
})

test('letter, word and line spacing affect only the corresponding gaps',()=>{
  const text='ma hehi\nki'
  const base=render(text,defaults)
  assert.equal(render(text,{...defaults,spacing:86}).width,base.width-32)
  assert.equal(render(text,{...defaults,wordGap:30}).width,base.width-54)
  assert.equal(render(text,{...defaults,lineGap:32}).height,base.height+16)
})

test('mark geometry controls change the paths, bounds and collision warning',()=>{
  const settings={...defaults,markStroke:6,amplitude:9,splitGap:12,offset:42}
  assert.equal(markPath('e',settings),'M-26 0H-9M9 0H26')
  assert.match(markPath('i',settings),/L0 9/)
  const r=render('hi',settings)
  assert.match(r.svg,/stroke-width="6" transform="translate\(0 -42\)"/)
  assert.equal(r.risks,1)
  assert.equal(render('hi',{...settings,offset:60}).height,r.height+18)
})

test('compact preset saves space without losing sounds or overlapping marks',()=>{
  const text='Ai velan kris, na selora vash trevin.\nEluna skar veira, mir an floren kestal.'
  const original=render(text,defaults),tight=render(text,compact)
  assert.equal(original.area,731936)
  assert.ok(tight.area<original.area)
  assert.equal(tight.count,original.count)
  assert.equal(tight.risks,0)
})

test('kerning responds to adjacent shapes without changing word breaks',()=>{
  const auto={...tight,kerning:true}
  assert.ok(render('pt',auto).width<render('tp',auto).width)
  assert.ok(render('tp',auto).width<render('tp',tight).width)
  assert.ok(render('tp',{...auto,clearance:12}).width>render('tp',auto).width)
  assert.equal(render('t p',auto).width,render('t p',tight).width)
  assert.equal(render('tp tp',auto).footprint.width,2*render('tp',auto).footprint.width+tight.wordGap)
  assert.match(render('mhr',auto).svg,/M75 0H120.*M120 0H165/)
  assert.match(render('mhch',auto).svg,/M75 0H120.*M120 0H198/)
})

test('automatic kerning protects marks and keeps connector endpoints ordered',()=>{
  const auto={...tight,kerning:true,stroke:8,dot:12,mark:68,markStroke:6,clearance:3}
  for(const a of letters.keys()) for(const b of letters.keys()){
    const r=render(a+'·'+b,auto)
    assert.equal(r.risks,0)
    for(const [,start,end] of r.svg.matchAll(/d="M([\d.]+) 0H([\d.]+)"/g)){
      assert.ok(+end-Number(start)>=auto.clearance, a+b)
    }
  }
  assert.equal(render('tapatapa huhuhu',auto).risks,0)
})

test('the standard Level I rendering uses full-width letters, fitted marks and monochrome ink',()=>{
  assert.deepEqual(levelI,{...tight,widthPercent:100,stroke:6,dot:7,followShape:true,mark:60,markStroke:7,edgeGap:7,splitGap:13,amplitude:6.5,lineGap:10})
  const run=36*levelI.widthPercent/100
  const distanceToTriangleSide=38*run/Math.hypot(62,run)
  const pixel=72/12
  assert.ok(distanceToTriangleSide-levelI.dot-levelI.stroke/2>=pixel)
  assert.ok(levelI.dot*2-levelI.stroke>=pixel)
  assert.equal(render('pi ma vair').svg,render('pi ma vair',levelI,false,true).svg)
  const sample=render('pi mo vair.').svg
  assert.match(sample,/<rect [^>]*fill="#000000"/)
  assert.match(sample,/stroke="#ffffff"/)
  assert.deepEqual(new Set(sample.match(/#[a-f0-9]{6}/gi)),new Set(['#000000','#ffffff']))
  assert.doesNotMatch(sample,/stroke-dasharray/)
  const original=render('amp',{...tight,stroke:levelI.stroke})
  const current=render('amp')
  assert.equal(current.width,original.width)
  assert.equal(current.height,original.height)
})

test('standard vowel details remain at least one pixel wide at 12 px',()=>{
  assert.equal(render('mhr ai',{...tight,stroke:levelI.stroke}).svg,render('mhr ai').svg)
  for(const size of [levelI.stroke,levelI.markStroke,levelI.edgeGap,levelI.splitGap]) assert.ok(size*12/72>=1)
  for(const g of letters.values()){
    if(g.vowel) continue
    const text=Array.from('aeioəu',v=>g.sound+v).join('')
    const standard=render(text)
    assert.equal(standard.risks,0)
    assert.equal(standard.count,12)
    assert.ok(standard.height>render(text,{...tight,followShape:true}).height)
  }
})

test('horizontal compression preserves vertical coordinates, stroke and dot size',()=>{
  const narrow={...tight,widthPercent:75}
  const r=render('moa',narrow)
  assert.equal(r.height,render('moa',tight).height)
  assert.ok(r.width<render('moa',tight).width)
  assert.match(r.svg,/M-27 0a27 36 0 0 1 54 0/)
  assert.match(r.svg,/M-24\.75 -33H24\.75V33H-24\.75Z/)
  assert.match(r.svg,/M57\.75 0H73/)
  assert.match(render('b',narrow).svg,/<circle r="7"/)
  assert.doesNotMatch(r.svg,/scale\(/)
})

test('fitted marks follow the carrier while independent vowels stay unchanged',()=>{
  const fit={...tight,followShape:true}
  assert.equal(render('ai',fit).svg,render('ai',tight).svg)
  assert.ok(render('po',fit).height<render('po',tight).height)
  assert.notEqual(markPath('a',fit,letters.get('p')),markPath('a',fit,letters.get('m')))
  assert.notEqual(markPath('o',fit,letters.get('t')),markPath('o',fit,letters.get('m')))
  for(const widthPercent of [40,60,75,100]) for(const kerning of [false,true]){
    const settings={...fit,widthPercent,kerning}
    const text='pa pe pi to tə tu ma me mi lo lə lu\nAi velan kris, na selora vash trevin.'
    const r=render(text,settings)
    assert.equal(r.risks,0)
    assert.ok(!r.svg.includes('NaN'))
    assert.equal(r.count,render(text).count)
    assert.equal(new Set(Array.from('aeioəu',v=>render('p'+v,settings).svg)).size,6)
  }
})

test('side marks run parallel to the compressed triangle and preserve the gap',()=>{
  for(const widthPercent of [60,80,100]){
    const settings={...tight,widthPercent,followShape:true}
    const dx=63*widthPercent/100
    for(const sound of ['t','d','f','v']){
      const path=fittedMark(sound,'a',settings).path
      const [x1,y1,x2,y2]=path.match(/-?[\d.]+/g)!.map(Number)
      assert.doesNotMatch(path,/A/)
      assert.ok(Math.abs((y2-y1)/(x2-x1)-36/dx)<.001)
      const distance=(36*(x1+24*widthPercent/100)-dx*(y1+36))/Math.hypot(dx,36)
      assert.ok(Math.abs(distance-settings.edgeGap-(settings.stroke+settings.markStroke)/2)<.002)
    }
    for(const [base,carriers] of [['p','pbkgsz'],['t','tdfvʃʒ'],['m',['m','w','n','j','tʃ','dʒ','l','r','h','x']]] as const){
      for(const c of carriers) for(const v of 'aeioəu'){
        const short=['no','jo','ko','go','la','ra','ʃa','ʒa'].includes(c+v)
        const expected=fittedMark(base,v,short?{...settings,mark:34}:settings)
        assert.deepEqual(fittedMark(c,v,settings),expected,c+v)
      }
    }
  }
})

test('continuous vowels leave both ends of a missing side visibly open',()=>{
  for(const [base,open,vowel] of [['m','n','o'],['m','l','a'],['p','k','o'],['t','ʃ','a']]){
    const full=fittedMark(base,vowel,levelI)
    const short=fittedMark(open,vowel,levelI)
    assert.ok(short.left-full.left>=6 && full.right-short.right>=6)
    assert.deepEqual(short,fittedMark(base,vowel,{...levelI,mark:34}))
  }
})

test('all 132 fitted pairs retain distinct vowel contours at each width',()=>{
  for(const widthPercent of [40,60,75,100]){
    const settings={...tight,widthPercent,followShape:true,kerning:true}
    for(const g of letters.values()){
      if(g.vowel) continue
      const paths=new Set<string>()
      for(const v of 'aeioəu'){
        const mark=fittedMark(g.sound,v,settings)
        paths.add(mark.path)
        assert.ok('aei'.includes(v)?mark.bottom<0:mark.top>0)
        const crossesApex=v==='i' && ['p','b','k','g','s','z'].includes(g.sound)
        const segments=mark.path.split('M').slice(1)
        assert.equal(segments.length,'eə'.includes(v)||crossesApex?2:1)
        if('iu'.includes(v)){
          const peaks=segments.flatMap(segment=>{
            const points=segment.split('L').map(pair=>pair.split(' ').map(Number))
            assert.equal(points.length,crossesApex?3:5)
            const [x,y]=points[0], [endX,endY]=points.at(-1)!
            const heights=points.map(([px,py])=>((px-x)*(endY-y)-(py-y)*(endX-x))/Math.hypot(endX-x,endY-y))
            if(!crossesApex) assert.ok(Math.abs(heights[2])<.002)
            return heights.filter((_,i)=>i%2===1)
          })
          assert.equal(peaks.length,2)
          assert.ok(Math.abs(peaks[0])>0 && Math.abs(peaks[0]-peaks[1])<.003)
        }
        const r=render(g.sound+v+g.sound+v,settings)
        assert.equal(r.risks,0)
        assert.ok(!r.svg.includes('NaN'))
      }
      assert.equal(paths.size,6)
    }
  }
})

test('unrecognized input cannot inject SVG',()=>{
  const {svg,unknown}=render('<script>')
  assert.ok(unknown.includes('<'))
  assert.ok(!svg.includes('<script'))
})

test('measurements account for line height, not padding or guides',()=>{
  const r=render('ana ai vair eluna')
  assert.equal(r.count,14)
  assert.equal(r.risks,0)
  assert.equal(r.area,(r.width-32)*(r.height-32))
  assert.equal(r.area,render('ana ai vair eluna',levelI,true).area)
  assert.equal(r.density,140000/r.area)
  assert.equal(render('').density,0)
})
