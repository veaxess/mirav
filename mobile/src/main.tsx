import {useEffect,useMemo,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {lessons} from '../../src/language/practice.ts'
import {render} from '../../src/renderer/renderer.ts'
import {feedback,muteEffects} from '../../src/components/effects.ts'
import {makeQuiz,modes,retryQuiz,score,type Attempt,type Mode,type Question} from './quiz.ts'
import {loadSessions,saveSessions,type Session} from './storage.ts'
import {haptic} from './device.ts'
import {Round} from './Round.tsx'
import {Library} from './Library.tsx'
import {Records} from './Records.tsx'
import './mobile.css'

const tabs=['Home','Practice','Library','Records'] as const
type Page=typeof tabs[number]
const paths={
  Home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',
  Practice:'M3 9L12 3L21 9L12 15ZM3 15L12 21L21 15',
  Library:'M3 4H10L12 6L14 4H21V19H14L12 21L10 19H3ZM12 6V21',
  Records:'M4 20V13M12 20V4M20 20V9',
  Settings:'M3 7H6M12 7H21M3 17H12M18 17H21M6 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  Logo:'M3 5L7.5 2L12 5L16.5 2L21 5M3 9H21V23H3Z'
}
function Icon({name}:{name:keyof typeof paths}){
  return <svg aria-hidden="true" className="icon" viewBox="0 0 24 25"><path d={paths[name]}/></svg>
}
const drills={
  Recognition:['Read individual letters','mi'],
  'Vowel marks':['Read vowels on consonants','rə'],
  Vocabulary:['Match words to English','v']
}
const settings={sound:'Sound effects',vibration:'Haptic feedback',adaptive:'Prioritize tricky questions',motion:'Animations',record:'Record finished rounds'}
export type Options=Record<keyof typeof settings,boolean>
const keys=Object.keys(settings) as (keyof Options)[]
const optionsKey='mirav.phone.options.v1'
function loadOptions(){
  const options={sound:true,vibration:true,adaptive:true,motion:true,record:true}
  try{
    const saved=JSON.parse(localStorage.getItem(optionsKey)??'{}')
    for(const key of keys) if(typeof saved[key]==='boolean') options[key]=saved[key]
  }catch{ /* Use defaults if storage is unavailable. */ }
  return options
}
function Ink({form}:{form:string}){
  const svg=useMemo(()=>render(form).svg.replaceAll('<path ','<path pathLength="1" '),[form])
  return <span className="ink" aria-hidden="true" dangerouslySetInnerHTML={{__html:svg}}/>
}
function Home({sessions,start,count}:{sessions:Session[],start:(mode:Mode)=>void,count:number}){
  const [line,setLine]=useState(()=>Math.floor(Math.random()*lessons.length))
  const [hidden,setHidden]=useState(false)
  const {text,english}=lessons[line]
  const mode=sessions[0]?.attempts[0].mode??'Recognition'
  const answers=sessions.flatMap(s=>s.attempts)
  const {accuracy}=score(answers)
  const recent=sessions.slice(0,12).reverse()
  return <div className="start-page">
    <section className="reader">
      <div className="eyebrow">Thought given form</div>
      <Ink form={text} key={line}/>
      <div aria-live="polite">{hidden?<p>Can you read this line?</p>:<><strong>{text}</strong><p>{english}</p></>}</div>
      <div><button onClick={()=>setHidden(!hidden)}>{hidden?'Reveal answer':'Hide answer'}</button>
        <button onClick={()=>setLine((line+1+Math.floor(Math.random()*(lessons.length-1)))%lessons.length)}>Next line ↻</button></div>
    </section>
    <button className="launch" onClick={()=>start(mode)}><span><small>{sessions.length?'Continue practicing':'Start practicing'}</small><b>{mode}</b><span>{count} questions</span></span><i>→</i></button>
    <section className="overview"><h2>On this phone</h2>
      <div className="figures"><div>{sessions.length}<small>Sessions</small></div><div>{answers.length?accuracy+'%':'—'}<small>Accuracy</small></div><div>{answers.length}<small>Answers</small></div></div>
      {recent.length>0&&<><div className="spark" aria-hidden="true">{recent.map((s,i)=><span key={i} style={{height:score(s.attempts).accuracy+'%'}}/>)}</div><p>Recent accuracy · newest on the right</p></>}
    </section>
  </div>
}
function Mobile(){
  const [page,setPage]=useState<Page>('Home')
  const [options,setOptions]=useState(loadOptions)
  const [config,setConfig]=useState(false)
  const [sessions,setSessions]=useState(loadSessions)
  const [count,setCount]=useState(10)
  const [deck,setDeck]=useState<Question[]>()
  const [warning,setWarning]=useState('')
  function go(next:Page){setConfig(false);setPage(next);window.scrollTo(0,0)}
  useEffect(()=>{
    document.documentElement.dataset.motion=String(options.motion)
    try{localStorage.setItem(optionsKey,JSON.stringify(options))}catch{setWarning('Settings could not be saved.')}
  },[options])
  useEffect(()=>{
    if(deck||(!config&&page==='Library')) return
    function back(e:Event){
      if(config){e.preventDefault();setConfig(false)}
      else if(page!=='Home'){e.preventDefault();go('Home')}
    }
    window.addEventListener('mirav-back',back)
    return ()=>window.removeEventListener('mirav-back',back)
  },[page,config,deck])
  function start(mode:Mode){
    const history=options.adaptive?sessions.slice(0,40).reverse().flatMap(s=>s.attempts).filter(a=>a.mode===mode):[]
    setDeck(makeQuiz(mode,count,history));window.scrollTo(0,0)
  }
  function replace(next:Session[]){
    if(!saveSessions(next)) return false
    setSessions(next);setWarning('');return true
  }
  function complete(attempts:Attempt[]){
    if(!options.record) return 'Recording off'
    const next=[{date:Date.now(),attempts},...sessions]
    if(replace(next)) return 'Saved on this phone'
    setSessions(next);setWarning('Storage full or unavailable. Export your records before closing Mirav.')
    return 'Not saved · export from Records'
  }
  function toggle(key:keyof Options){
    if(key==='sound'){
      if(options.sound) muteEffects()
      else void feedback('word')
    }
    if(key==='vibration'&&!options.vibration) haptic(true)
    setOptions({...options,[key]:!options[key]})
  }
  if(deck) return <Round deck={deck} options={options} complete={complete} retry={attempts=>setDeck(retryQuiz(attempts))} again={()=>start(deck[0].mode)} exit={()=>{setDeck(undefined);go('Practice')}}/>
  return <div className="app">
    <header className="brand"><span><Icon name="Logo"/> MIRAV</span><button aria-label={config?'Close settings':'Settings'} onClick={()=>{setConfig(!config);window.scrollTo(0,0)}}>{config?'×':<Icon name="Settings"/>}</button></header>
    {warning&&<p role="alert">{warning}</p>}
    <main key={config?'settings':page}>
      {config?<div className="preferences"><h1>Settings</h1>
        {keys.map(k=><button key={k} role="switch" aria-checked={options[k]} onClick={()=>toggle(k)}>{settings[k]}<i/></button>)}
        <p>Records and settings stay on this phone. Back up your sessions from Records before uninstalling or clearing app data.</p>
        <p>Mirav Mobile · 0.1.0</p></div>:
      page==='Home'?<Home sessions={sessions} start={start} count={count}/>:
      page==='Library'?<Library exit={()=>go('Home')}/>:
      page==='Records'?<Records sessions={sessions} replace={replace}/>:
      <div className="choose"><h1>Practice</h1><p>Choose your round length, then tap a drill.</p>
        <div className="segments" role="group" aria-label="Questions per round">{[5,10,25,50].map(n=><button key={n} aria-pressed={count===n} onClick={()=>setCount(n)}>{n}</button>)}</div>
        {modes.map(mode=><button className="mode" key={mode} onClick={()=>start(mode)}><Ink form={drills[mode][1]}/><span><b>{mode}</b><small>{drills[mode][0]}</small></span>›</button>)}
        <p>Each correct answer earns 10 points. Every five in a row raises your multiplier, up to ×4. Mistakes break the combo, not your score.</p>
      </div>}
    </main>
    <nav>{tabs.map(t=><button key={t} aria-current={!config&&page===t?'page':undefined} onClick={()=>go(t)}><Icon name={t}/>{t}</button>)}</nav>
  </div>
}
createRoot(document.getElementById('root')!).render(<Mobile/>)
