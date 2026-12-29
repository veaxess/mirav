import {useState} from 'react'
import {lessons} from '../language/practice.ts'
import {letters,render} from '../renderer/renderer.ts'
import {stages} from '../keyboard/trainer.ts'
import dictionary from '../../language/dictionary.json' with {type:'json'}
import {Mastery} from './Records.tsx'
import {lastKey,type Entry} from '../keyboard/history.ts'
import type {Destination} from '../main.tsx'
import {Reference} from './Reference.tsx'

const entriesCount=Object.values(dictionary).flat().length
const links=[
  ['Writer','Compose and export','mi'],['Practice','Train your reading and typing','ra'],['Records','Explore your progress','v']
] as const

// Only local lesson text and the fixed Mirav syllables go through this inline SVG path.
function Script({text}:{text:string}){
  const {svg}=render(text)
  return <span aria-hidden="true" className="ink" dangerouslySetInnerHTML={{__html:svg.replace(/<rect[^>]+\/>/,'').replaceAll('<path ','<path pathLength="1" ')}}/>
}
function Reading(){
  const [index,setIndex]=useState(()=>Math.floor(Math.random()*lessons.length))
  const [hidden,setHidden]=useState(false)
  const {text,english}=lessons[index]
  function next(){setIndex((index+1+Math.floor(Math.random()*(lessons.length-1)))%lessons.length)}
  return <section className="reading" aria-label="Reading exercise">
    <h1>Mirav <i/> Thought given form</h1>
    <div className="specimen" key={index} role="img" aria-label={hidden?'Mirav reading exercise':text}><Script text={text}/></div>
    <div className="caption" aria-live="polite" key={text}>{hidden?<span>Read the line, then reveal it.</span>:<><b>{text}</b><span>{english}</span></>}</div>
    <div className="reading-actions">
      <button onClick={()=>setHidden(!hidden)}><svg viewBox="0 0 24 24"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>{hidden&&<path d="M3 3l18 18"/>}</svg>{hidden?'Reveal':'Hide answer'}</button>
      <button onClick={next}><svg viewBox="0 0 24 24"><path d="M4 8a9 9 0 0 1 16 0l1 2m0-6v6h-6M20 16A9 9 0 0 1 4 16l-1-2m0 6v-6h6"/></svg>Another line</button>
    </div>
  </section>
}
function Progress({entries}:{entries:Entry[]}){
  const details=entries.flatMap(e=>e.detail?[e.detail]:[])
  const minutes=Math.floor(details.reduce((a,d)=>a+d.ms,0)/60000)
  const values=[
    ['Practice time',!details.length?'—':minutes===0?'<1m':`${Math.floor(minutes/60)}h ${minutes%60}m`],
    ['Avg. accuracy',entries.length?`${(entries.reduce((a,e)=>a+e.accuracy,0)/entries.length).toFixed(1)}%`:'—'],
    ['Best speed',entries.length?`${entries.reduce((n,e)=>Math.max(n,e.wpm),0)} WPM`:'—'],
    ['Words typed',details.length?details.reduce((a,d)=>a+d.words,0).toLocaleString():'—']
  ]
  const recent=entries.slice(0,16).reverse()
  return <section className="overview">
    <div className="row"><h2>Your progress</h2><div className="spacer"/><a href="#records">{entries.length} recorded {entries.length===1?'round':'rounds'} ↗</a></div>
    <div className="home-stats">{values.map(([label,value])=><div key={label}><span>{label}</span><b>{value}</b></div>)}</div>
    {recent.length>1&&<div className="trend"><span>Accuracy · last {recent.length} rounds</span>
      <svg role="img" aria-label={recent.map(e=>e.accuracy+'%').join(', ')} viewBox="0 0 400 50" preserveAspectRatio="none">
        <polyline pathLength="1" points={recent.map((e,i)=>`${i*400/(recent.length-1)},${48-.46*e.accuracy}`).join(' ')}/>
      </svg></div>}
    {!entries.length&&<p>Finish a recorded round to see your first results.</p>}
    {details.length<entries.length&&<p>Time and words include only rounds with detailed records.</p>}
  </section>
}

type HomeProps={entries:Entry[],place:Destination,practice:(sound?:string)=>void}
export function Home({entries,place,practice}:HomeProps){
  const [reference,setReference]=useState<'Grammar'|'Writing'|null>(null)
  const [visited]=useState(()=>{try{return !!localStorage.getItem(lastKey)}catch{return false}})
  const {mode,index,sound}=place
  const previous=entries.find(e=>e.mode===mode&&(mode!=='Learn'||e.round===index+1))
  return <main className="home">
    <Reading/>
    <div className="gateways">{links.map(([page,help,unit])=><a key={page} href={'#'+page.toLowerCase()}>
      <Script text={unit}/><div><b>{page}</b><span>{help}</span></div><i aria-hidden="true">↗</i>
    </a>)}</div>
    <div className="dashboard">
      <Progress entries={entries}/>
      <section className="continue">
        <h2>{visited||entries.length?'Continue practicing':'Get started'}</h2>
        <b>{sound?`Drill /${sound}/`:mode==='Learn'?`Learn · Stage ${index+1} of ${stages.length}`:mode}</b>
        <p>{previous?`Last round: ${previous.accuracy}% accuracy · ${previous.wpm} WPM`:'Type the highlighted shapes on your WASD layout.'}</p>
        <button onClick={()=>practice()}>{visited||entries.length?'Continue':'Start practicing'} <span aria-hidden="true">→</span></button>
      </section>
    </div>
    <Mastery entries={entries} onPractice={practice}/>
    <section className="library"><div><h2>Mirav · Level I</h2><p>{letters.size} phonemes · {entriesCount} dictionary entries · {dictionary.roots.length} roots · {dictionary.derivatives.length} derivatives</p></div>
      <div className="row"><button onClick={()=>setReference('Grammar')}>Grammar</button><button onClick={()=>setReference('Writing')}>Writing standard</button></div>
    </section>
    {reference&&<Reference name={reference} close={()=>setReference(null)}/>}
  </main>
}
