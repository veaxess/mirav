import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import dictionary from '../language/dictionary.json' with {type:'json'}
import {letters,levelI,render} from '../src/renderer/renderer.ts'
import {rows} from '../src/keyboard/keyboard.ts'

const grammar = readFileSync('language/grammar.md','utf8')
const writing = readFileSync('language/writing.md','utf8')
const red = '#ff4545'
function text(x:number,y:number,value:string,size=24,color='white',anchor='start'){
  const safe = value.replaceAll('&','&amp;').replaceAll('<','&lt;')
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${safe}</text>`
}
function rule(y:number,width:number){
  return `<path d="M48 ${y}H${width-48}" stroke="#444" stroke-width="2"/>`
}
function heading(title:string,width:number){
  return text(48,62,'LEVEL I',24,red)+text(width-48,62,title.toUpperCase(),26,'white','end')+rule(92,width)
}
function save(name:string,w:number,h:number,body:string,scale=1){
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w*scale}" height="${h*scale}" viewBox="0 0 ${w} ${h}" font-family="DejaVu Sans, sans-serif"><rect width="100%" height="100%" fill="black"/>${body}</svg>`
  const png = execFileSync('rsvg-convert',[],{input:svg,maxBuffer:8*1024*1024})
  writeFileSync(`reference/${name}.png`,png)
}
function glyph(sound:string,x:number,y:number,scale=1){
  const g = letters.get(sound)
  assert(g,sound)
  const dx = ['i','u'].includes(sound) ? -18 : 0
  const dy = ['e','ə'].includes(sound) ? 18 : 0
  return `<g transform="translate(${x} ${y}) scale(${scale}) translate(${dx} ${dy})"><path d="${g.path}" fill="none" stroke="white" stroke-width="${levelI.stroke}" stroke-linejoin="round" stroke-linecap="round"/>${g.dot ? `<circle r="${levelI.dot}" fill="white"/>` : ''}</g>`
}
function script(form:string,x:number,y:number,size:number,maxWidth:number,highlight=false){
  const {svg,width,height,unknown} = render(form,levelI,false,!highlight)
  assert.deepEqual(unknown,[],form)
  const scale = size/72
  assert(width*scale<=maxWidth,`Line too wide: ${form}`)
  return `<g transform="translate(${x-width*scale/2} ${y-height*scale/2}) scale(${scale})">${svg}</g>`
}

// Look up tables by their headers, not by line number.
function table(source:string,header:string){
  const start = source.indexOf('| '+header+' |')
  assert(start>=0,header)
  const lines = source.slice(start).split('\n\n')[0].split('\n').slice(2)
  assert(lines.length && lines.every(line=>line.startsWith('|') && line.endsWith('|')),header)
  return lines.map(line=>line.slice(1,-1).replaceAll('`','').split('|').map(s=>s.trim()))
}
function checkAlphabet(sounds:string[]){
  assert.equal(sounds.length,28)
  assert.deepEqual(new Set(sounds),new Set(letters.keys()))
}
const groups = table(writing,'Parent shape').map(([name,list])=>({name,pairs:list.split(' · ').map(pair=>pair.split('/'))}))
checkAlphabet(groups.flatMap(group=>group.pairs.flat()))
for(const pocket of [true,false]){
  const w = pocket ? 1440 : 1920
  let body = heading('Alphabet   /   Plain + dotted',w)
  groups.forEach(({name,pairs},i)=>{
    const left = pocket ? 0 : i%2*960
    const top = 110+(pocket ? i*606 : Math.floor(i/2)*540)
    const width = pocket ? w : 960
    body += text(left+48,top+60,name.toUpperCase(),pocket?36:28,red)
    pairs.forEach((pair,j)=>pair.forEach((sound,k)=>{
      assert.equal(letters.get(sound)?.dot,k===1,sound)
      const x = left+(j+.5)*width/pairs.length
      const y = top+(pocket ? 188+k*254 : 168+k*214)
      body += glyph(sound,x,y,pocket?1.65:1.4)+text(x,y+(pocket?132:112),sound,pocket?52:40,'white','middle')
    }))
    if(pocket && i<groups.length-1) body += rule(top+606,w)
  })
  save('alphabet/level-I-'+(pocket?'pocket':'alphabet'),w,pocket?2560:1200,body)
}

const keys = rows.map(row=>row.filter(k=>k.sound))
checkAlphabet(keys.flat().map(k=>k.sound))
let keyboard = text(37,52,'LEVEL I / WASD STABLE',24)+text(1403,52,'ITALIAN QWERTY',21,red,'end')
keys.forEach((row,i)=>row.forEach(({key,sound},j)=>{
  const x = 37+[0,31,94][i]+125*j, y = 83+137*i
  keyboard += `<rect x="${x}" y="${y}" width="115" height="125" rx="12" stroke="#555" stroke-width="2"/>`
    +text(x+10,y+25,key.toUpperCase(),21,red)+glyph(sound,x+57.5,y+72,.84)
}))
save('keyboard/wasd-compact',1440,540,keyboard,1.5)

type Example = {form:string,meaning:string,speaker?:string}
function grid(name:string,title:string,examples:Example[],columns:number,size:number,compare=false){
  const w = 1200, pitch = (w-80)/columns
  let body = heading(title,w)
  examples.forEach(({form,meaning},i)=>{
    const x = 40+(i%columns+.5)*pitch, y = 100+Math.floor(i/columns)*240
    if(i && i%columns===0) body += rule(y,w)
    body += script(form,x,y+82,size,pitch-24,true)
    if(compare) body += script(form,x,y+135,12,pitch-24,true)
    body += text(x,y+173,form,28,red,'middle')+text(x,y+211,meaning,22,'white','middle')
  })
  save(name,w,124+240*Math.ceil(examples.length/columns),body)
}
const edges = writing.split('[Compare the eight forms]')[1].split('\n')[0]
grid('alphabet/open-edge-vowels','Open edges',Array.from(edges.matchAll(/`([^`]+)`/g),m=>({form:m[1],meaning:''})),4,76)
const patterns = table(grammar,'Vowel | Role').map(row=>{
  const form = row[2].split(' ')[0]
  const word = [...dictionary.roots,...dictionary.derivatives].find(w=>w.form===form)
  assert(word,form)
  return word
})
grid('grammar/sel-patterns','S–L   /   Vowel patterns',patterns,2,54)
const articles = table(grammar,'Definiteness').flatMap(row=>row.slice(1).map(cell=>{
  const [form,meaning] = cell.split(' — ')
  return {form,meaning}
}))
grid('grammar/articles','Articles   /   Singular + plural',articles,2,54)
grid('grammar/question-words','Question words   /   36 + 12 px',dictionary.questionWords,2,36,true)

function lines(name:string,title:string,examples:Example[],compare=false){
  const w = compare ? 840 : 1320
  let body = heading(title,w)
  examples.forEach(({form,meaning,speaker},i)=>{
    const y = 100+i*246
    if(i) body += rule(y,w)
    body += script(form,w/2,y+76,compare?36:66,w-120)
    if(compare) body += script(form,w/2,y+132,12,w-120)
    const label = speaker ? `${speaker}   /   ${form}` : form
    body += text(w/2,y+172,label,26,red,'middle')+text(w/2,y+215,meaning,26,'white','middle')
  })
  save(name,w,124+246*examples.length,body)
}
lines('grammar/noun-sentences','Noun sentences',table(grammar,'Subject | Verb | Object | Written sentence').map(row=>({form:row[3],meaning:row[4]})))
const phrases = Array.from(writing.matchAll(/^- `([^`]+)` — (.+)$/gm),m=>({form:m[1],meaning:m[2]}))
assert.equal(phrases.length,2)
lines('grammar/phrase-standard','Phrase groups   /   36 + 12 px',phrases,true)
for(const name of ['the-seed','first-lesson','the-search','in-the-dark']){
  const section = grammar.split(/^##+ /m).find(s=>s.includes(`../reference/reading/${name}.png`))
  assert(section,name)
  const title = section.split('\n')[0].split(': ').at(-1)!
  const dialogue = section.includes('| Speaker |')
  const examples = table(section,dialogue?'Speaker | Level I':'Level I | English').map(row=>({
    speaker:dialogue ? row[0] : undefined,form:row.at(-2)!,meaning:row.at(-1)!
  }))
  lines('reading/'+name,title,examples)
}
