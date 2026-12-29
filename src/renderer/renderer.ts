import {fittedMark} from './contour.ts'
import {joinsPhrase} from '../language/phrases.ts'

export const families = [
  {name:'Circle', pairs:[['a','o'],['e','ə'],['i','u']]},
  {name:'Triangle', pairs:[['p','b'],['t','d'],['k','g'],['f','v'],['s','z'],['ʃ','ʒ']]},
  {name:'Square', pairs:[['m','w'],['n','j'],['tʃ','dʒ'],['l','r'],['h','x']]}
]

// Path and first intersection from each side at y=0. An open side ends at zero.
const geometry: [string, number, number][] = [
  ['M-36 0a36 36 0 1 1 72 0a36 36 0 1 1-72 0Z',-36,36],
  ['M-36 0a36 36 0 0 1 72 0',-36,36],
  ['M0 -36a36 36 0 0 1 0 72',0,36],
  ['M-36 24L0 -38L36 24Z',-36*38/62,36*38/62],
  ['M-24 -36L39 0L-24 36Z',-24,39],
  ['M-36 24L0 -38L36 24',-36*38/62,36*38/62],
  ['M-24 -36L39 0L-24 36',0,39],
  ['M0 -38L36 24H-36',0,36*38/62],
  ['M-24 -36V36L39 0',-24,39],
  ['M-33 -33H33V33H-33Z',-33,33],
  ['M-33 33V-33H33V33',-33,33],
  ['M-33 -33H33V33H-33',0,33],
  ['M-33 -33V33H33',-33,0],
  ['M-33 -33H33M-33 33H33',0,0]
]
export const letters = new Map(families.flatMap(f=>f.pairs).flatMap((pair,i)=>{
  const [path,left,right] = geometry[i]
  return pair.map((sound,j)=>[sound,{sound,path,left,right,dot:j===1,vowel:i<3}] as const)
}))
const aliases = new Map([['sh','ʃ'],['zh','ʒ'],['ch','tʃ'],['dj','dʒ'],['kh','x'],['y','j'],['ɡ','g']])
export const defaults = {
  spacing:118, wordGap:84, lineGap:16, stroke:5, dot:7, kerning:false, clearance:6,
  mark:52, markStroke:5, offset:54, amplitude:5, splitGap:9,
  widthPercent:100, followShape:false, edgeGap:4
}
export const compact = {...defaults,spacing:96,wordGap:56,lineGap:12,markStroke:4,offset:50}
export const tight = {...compact,spacing:86,wordGap:24,lineGap:4}
// At the minimum reading size of 12 px, six SVG units equal one screen pixel.
export const levelI = Object.freeze({
  ...tight, stroke:6, followShape:true, mark:60, markStroke:7, edgeGap:7, splitGap:13, amplitude:6.5, lineGap:10
})
export type Settings = typeof defaults
const punctuation = '.,;:!?—-’\''
export function parse(input:string){
  const unknown = new Set<string>()
  const parts = input.toLowerCase().normalize().match(/dʒ|tʃ|sh|zh|ch|dj|kh|./gsu) ?? []
  const tokens = parts.map(t=>aliases.get(t) ?? t).filter(t=>t!=='·')
  for(const t of tokens) if(!letters.has(t) && !punctuation.includes(t) && !/[\s|/]/.test(t)) unknown.add(t)
  return {tokens,unknown:[...unknown]}
}

type Glyph = NonNullable<ReturnType<typeof letters.get>>
type Group = {glyph:Glyph,vowel?:Glyph}
export function groupWord(sounds:string[]){
  const groups:Group[]=[]
  for(const sound of sounds){
    const glyph=letters.get(sound)!
    const last=groups.at(-1)
    if(glyph.vowel && last && !last.glyph.vowel && !last.vowel) last.vowel=glyph
    else groups.push({glyph})
  }
  return groups
}

// Scale the coordinates, not the SVG group: strokes and dot radii stay constant.
export function glyphPath(g:Glyph,scale:number){
  if(scale===1) return g.path
  if(g.vowel){
    const r=36*scale
    if('iu'.includes(g.sound)) return `M0 -36a${r} 36 0 0 1 0 72`
    const top=`M${-r} 0a${r} 36 0 0 1 ${2*r} 0`
    return 'ao'.includes(g.sound)?`${top}a${r} 36 0 0 1 ${-2*r} 0Z`:top
  }
  // Consonant paths use absolute M, L, H, V and Z commands only.
  return g.path.replace(/([MLH])(-?\d+)/g,(_,cmd,x)=>cmd+Number(x)*scale)
}

function markWidth(s:Settings){
  return Math.max(s.mark*s.widthPercent/100,s.splitGap+s.markStroke+10)
}

export function markPath(sound:string,s:Settings,glyph?:Glyph){
  if(glyph && s.followShape) return fittedMark(glyph.sound,sound,s).path
  const h=markWidth(s)/2,a=s.amplitude
  if(sound==='a'||sound==='o') return `M${-h} 0H${h}`
  if(sound==='e'||sound==='ə'){
    const gap=(s.splitGap+s.markStroke)/2
    return `M${-h} 0H${-gap}M${gap} 0H${h}`
  }
  return `M${-h} ${a}L${-h/2} ${-a}L0 ${a}L${h/2} ${-a}L${h} ${a}`
}

// Horizontal bounds of the glyph silhouettes in a vertical slice [lo, hi].
// Open sides use the outer silhouette so a neighbor cannot enter the letter.
function slice(g:Glyph,lo:number,hi:number):[number,number] | undefined {
  const near=Math.max(lo,-hi,0)
  if(g.vowel){
    if(near>36 || ('eə'.includes(g.sound) && lo>0)) return
    const r=Math.sqrt(36**2-near**2)
    return ['iu'.includes(g.sound)?0:-r,r]
  }
  if('pbkgsz'.includes(g.sound)){
    if(hi< -38 || lo>24) return
    const r=36*(Math.min(24,hi)+38)/62
    return [-r,r]
  }
  if('tdfvʃʒ'.includes(g.sound)){
    if(near>36) return
    return [-24,39-63*near/36]
  }
  if(near<=33) return [-33,33]
}

function kerningDistance(a:Group,b:Group,s:Settings){
  // Expand each outline by half the stroke and desired clearance. The extra
  // half unit covers positions between scanlines, including diagonal strokes.
  const pad=(s.stroke+s.clearance+1)/2
  const scale=s.widthPercent/100
  let distance=39*scale+9 // Keep nonadjacent glyphs separated.
  for(let y=-38-pad;y<=38+pad;y++){
    const left=slice(a.glyph,y-pad,y+pad)
    const right=slice(b.glyph,y-pad,y+pad)
    if(left && right) distance=Math.max(distance,(left[1]-right[0])*scale+2*pad)
  }
  const exit=Math.max(a.glyph.right*scale,a.glyph.dot?s.dot:0)
  const entry=Math.min(b.glyph.left*scale,b.glyph.dot?-s.dot:0)
  distance=Math.max(distance,exit-entry+s.stroke+s.clearance)
  if(s.followShape) return Math.ceil(distance)
  if(a.vowel && b.vowel && a.vowel.dot===b.vowel.dot){
    distance=Math.max(distance,markWidth(s)+s.markStroke+s.clearance)
  }
  // Wide or lowered marks can reach into the next letter's vertical range.
  for(const {vowel:v} of [a,b]){
    if(!v) continue
    const edge=s.offset-s.markStroke/2-('iu'.includes(v.sound)?s.amplitude:0)
    if(edge<38+s.stroke/2+s.clearance){
      distance=Math.max(distance,39*scale+s.stroke/2+(markWidth(s)+s.markStroke)/2+s.clearance)
    }
  }
  return Math.ceil(distance)
}

type Box={left:number,right:number,top:number,bottom:number,mark:boolean,owner:number}
function drawWord(sounds:string[],settings:Settings,guides:boolean,ink:string,cursor:number){
  const {stroke,dot,markStroke,amplitude}=settings
  const scale=settings.widthPercent/100
  const mark=markWidth(settings)
  const margin=Math.ceil(39*scale+3)
  const spacing=Math.ceil(78*scale+settings.spacing-78)
  const groups=groupWord(sounds)
  const marks=groups.map(({glyph,vowel})=>settings.followShape && vowel ? fittedMark(glyph.sound,vowel.sound,settings) : null)
  const positions=[Math.max(margin,Math.ceil(-(marks[0]?.left??0)))]
  const half=39*scale+stroke/2
  for(let i=1;i<groups.length;i++){
    let advance=settings.kerning ? kerningDistance(groups[i-1],groups[i],settings) : spacing
    const left=marks[i-1],right=marks[i]
    const gap=settings.kerning?settings.clearance:3
    if(left && right && left.bottom+gap>right.top && right.bottom+gap>left.top){
      advance=Math.max(advance,left.right-right.left+gap)
    }
    if(left && left.top<38+stroke/2 && left.bottom> -38-stroke/2) advance=Math.max(advance,left.right+half+gap)
    if(right && right.top<38+stroke/2 && right.bottom> -38-stroke/2) advance=Math.max(advance,half-right.left+gap)
    positions.push(positions[i-1]+Math.ceil(advance))
  }
  const width=positions.at(-1)!+Math.max(margin,Math.ceil(marks.at(-1)?.right??0))
  const parts:string[]=[]
  const boxes:Box[]=[]
  if(guides) parts.push(`<path stroke="#888888" stroke-width="1.5" stroke-dasharray="6 6" d="M0 0H${width}"/>`)
  let soundIndex=0
  groups.forEach(({glyph,vowel},i)=>{
    const selected=cursor===soundIndex
    const bodyInk=selected?'#ff4d4d':cursor>soundIndex?'#777777':'#ffffff'
    const markInk=cursor===soundIndex+1?'#ff4d4d':cursor>soundIndex+1?'#777777':ink
    soundIndex+=vowel?2:1
    const x=positions[i]
    const prev=groups[i-1]
    if(prev) parts.push(`<path d="M${positions[i-1]+prev.glyph.right*scale} 0H${x+glyph.left*scale}"/>`)
    boxes.push({left:x-half,right:x+half,top:-38-stroke/2,bottom:38+stroke/2,mark:false,owner:i})
    parts.push(`<g transform="translate(${x} 0)"><path${bodyInk==='#ffffff'?'':` stroke="${bodyInk}"`} d="${glyphPath(glyph,scale)}"/>`)
    if(glyph.dot) parts.push(`<circle r="${dot}" fill="${bodyInk}" stroke="none"/>`)
    const fitted=marks[i]
    if(fitted){
      boxes.push({...fitted,left:x+fitted.left,right:x+fitted.right,mark:true,owner:i})
      parts.push(`<path stroke="${markInk}" stroke-width="${markStroke}" d="${fitted.path}"/>`)
    }else if(vowel){
      const y=vowel.dot?settings.offset:-settings.offset
      const h=markStroke/2+(['i','u'].includes(vowel.sound)?amplitude:0)
      const w=(mark+markStroke)/2
      boxes.push({left:x-w,right:x+w,top:y-h,bottom:y+h,mark:true,owner:i})
      parts.push(`<path stroke="${markInk}" stroke-width="${markStroke}" transform="translate(0 ${y})" d="${markPath(vowel.sound,settings,glyph)}"/>`)
    }
    parts.push('</g>')
  })
  // Conservative envelope checks ignore intentional connector contacts.
  let risks=0,above=stroke/2,below=stroke/2
  const active:Box[]=[]
  for(const b of boxes.sort((a,b)=>a.left-b.left)){
    above=Math.max(above,-b.top)
    below=Math.max(below,b.bottom)
    for(let i=active.length-1;i>=0;i--){
      const a=active[i]
      if(a.right<=b.left) active.splice(i,1)
      else if(settings.followShape && a.owner===b.owner) continue // Fitted marks track the local edge, not the bounding box.
      else if((a.mark||b.mark) && a.bottom>b.top && b.bottom>a.top) risks++
    }
    active.push(b)
  }
  const entry=positions[0]+groups[0].glyph.left*scale
  const exit=positions.at(-1)!+groups.at(-1)!.glyph.right*scale
  return {width,above,below,risks,entry,exit,svg:parts.join('')}
}

export function render(text:string,settings:Settings=levelI,guides=false,mono=true,cursor=-1){
  const {tokens,unknown}=parse(text.replace(/[ \t]*([|/])[ \t]*/g,'$1'))
  let x=0,y=0,maxWidth=0,above=0,below=0,risks=0,count=0
  let previous:{form:string,exit:number}|undefined
  let boundary=''
  const rows:string[]=[]
  let row:string[]=[],word:string[]=[]
  function flush(){
    if(!word.length) return
    const w=drawWord(word,settings,guides,mono?'#ffffff':'#ff4d4d',cursor-(count-word.length))
    const form=word.join('')
    if(previous && (boundary==='|' || (boundary===' ' && joinsPhrase(previous.form,form)))){
      const center=x-settings.wordGap/2
      row.push(`<path d="M${previous.exit} 0H${x+w.entry}M${center} -20V20"/>`)
    }
    previous={form,exit:x+w.exit}
    row.push(`<g transform="translate(${x} 0)">${w.svg}</g>`)
    x+=w.width
    above=Math.max(above,w.above)
    below=Math.max(below,w.below)
    risks+=w.risks
    word=[]
  }
  function finishLine(){
    if(!above && !below) above=below=40
    if(rows.length) y+=settings.lineGap
    rows.push(`<g transform="translate(0 ${y+above})">${row.join('')}</g>`)
    y+=above+below
    maxWidth=Math.max(maxWidth,x)
    row=[]
    x=above=below=0
  }
  for(const token of tokens){
    if(letters.has(token)){word.push(token);count++;continue}
    if(!word.length) previous=undefined
    flush()
    boundary=token
    if(token==='\n') finishLine()
    else if(punctuation.includes(token)){
      row.push(`<text x="${x+6}" y="22" fill="#ffffff" stroke="none" font-family="sans-serif" font-size="54">${token}</text>`)
      above=Math.max(above,36)
      below=Math.max(below,36)
      x+=token==='—'?66:52
    }else x+=settings.wordGap
  }
  flush()
  finishLine()
  const footprint={width:maxWidth,height:Math.ceil(y)}
  const area=footprint.width*footprint.height
  const width=maxWidth+32,height=footprint.height+32
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#000000"/><g transform="translate(16 16)" stroke="#ffffff" stroke-width="${settings.stroke}" stroke-linecap="round" stroke-linejoin="round" fill="none">${rows.join('')}</g></svg>`
  return {svg,width,height,unknown,footprint,area,risks,count,density:area?count*10000/area:0}
}
