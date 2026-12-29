import {useCallback,useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import {PreferencesProvider} from './preferences.tsx'
import {Home} from './components/Home.tsx'
import {Writer} from './components/Writer.tsx'
import {TypingTrainer} from './components/TypingTrainer.tsx'
import {Records} from './components/Records.tsx'
import {lastKey,loadHistory,replaceHistory,storageKey,type Entry} from './keyboard/history.ts'
import {Settings} from './components/Settings.tsx'
import {modes,stages,type Mode} from './keyboard/trainer.ts'
import {letters} from './renderer/renderer.ts'
import './studio.css'

const pages=['Home','Writer','Practice','Records','Settings'] as const
export type Page=typeof pages[number]
export type Destination={mode:Mode,index:number,sound?:string}
const pageFromHash=()=>pages.find(p=>location.hash==='#'+p.toLowerCase())??'Home'

function lastPlace(history:Entry[]):Destination{
  let place:{mode:string,index:number,sound?:string}|undefined=history[0]&&{mode:history[0].mode,index:history[0].round-1}
  try{place=JSON.parse(localStorage.getItem(lastKey)??'null')??place}catch{ /* Use history. */ }
  const mode=modes.find(m=>m===place?.mode)
  if(!place||!mode||!Number.isSafeInteger(place.index)||place.index<0) return {mode:'Learn',index:0}
  if(mode==='Weaknesses'&&place.sound&&letters.has(place.sound)) return {...place,mode}
  return {mode,index:mode==='Learn'?Math.min(stages.length-1,place.index):place.index}
}

function Studio(){
  const [page,setPage]=useState(pageFromHash)
  const [history,setHistory]=useState(loadHistory)
  const [request,setRequest]=useState<Destination>(()=>lastPlace(history))
  const [place,setPlace]=useState<Destination>(request)
  const [completed,setCompleted]=useState(false)
  const [revision,setRevision]=useState(0)
  const restartPractice=useCallback((entries:Entry[])=>{
    const next=lastPlace(entries)
    setHistory(entries);setPlace(next);setRequest(next);setCompleted(false)
    // Discard the trainer's in-memory scores, adaptive samples and unfinished drill.
    setRevision(n=>n+1)
  },[])
  useEffect(()=>{
    function sync(event:StorageEvent){
      if(event.storageArea!==localStorage) return
      if(event.key===storageKey||event.key===null){
        const entries=loadHistory()
        if(event.newValue===null) restartPractice(entries)
        else setHistory(entries)
      }
    }
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[restartPractice])
  const remember=useCallback((mode:Mode,index:number,done:boolean,sound?:string)=>{
    const next={mode,index,sound}
    setPlace(next);setCompleted(done)
    try{localStorage.setItem(lastKey,JSON.stringify(next))}catch{ /* Stay in this tab. */ }
  },[])
  useEffect(()=>{
    const change=()=>setPage(pageFromHash())
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  useEffect(()=>{
    document.title=`${page} · Mirav Studio`
    window.scrollTo(0,0)
  },[page])
  function go(to:Page){location.hash=to.toLowerCase()}
  function practice(sound?:string){
    if(sound) setRequest({mode:'Weaknesses',index:0,sound})
    else if(completed) setRequest({...place})
    go('Practice')
  }
  return <>
    <header className="mast"><div>
      <a className="brand" href="#home" aria-label="Mirav Studio home">
        <svg aria-hidden="true" viewBox="0 0 40 42"><path d="M5 12h30v28H5zM5 7l7.5-5L20 7l7.5-5L35 7"/></svg>
        MIRAV <span>Studio</span>
      </a>
      <nav aria-label="Main">{pages.slice(0,-1).map(p=><a href={'#'+p.toLowerCase()} key={p} aria-current={p===page?'page':undefined}>{p}</a>)}</nav>
      <a className="settings-link" href="#settings" aria-label="Settings" title="Settings" aria-current={page==='Settings'?'page':undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/></svg>
      </a>
    </div></header>
    {page==='Home'&&<Home entries={history} place={place} practice={practice}/>}
    <Writer active={page==='Writer'}/>
    <TypingTrainer key={revision} active={page==='Practice'} history={history} onHistory={setHistory} request={request} onLocation={remember}/>
    {page==='Records'&&<Records entries={history} onPractice={practice}/>}
    {page==='Settings'&&<Settings entries={history} replace={entries=>{
          replaceHistory(entries)
          restartPractice(entries)
        }}/> }
  </>
}
createRoot(document.getElementById('root')!).render(<PreferencesProvider><Studio/></PreferencesProvider>)
