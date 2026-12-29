import {useEffect,useMemo, useRef, useState} from 'react'
import {KeyGuide} from './TypingTrainer.tsx'
import {usePreferences} from '../preferences.tsx'
import './Writer.css'
import {families, glyphPath, letters, levelI, render} from '../renderer/renderer.ts'
import {searchDictionary} from '../language/vocabulary.ts'
import {aseloKeys,byCode,keyboardText,previousSound} from '../keyboard/keyboard.ts'
import {emptySession,recordPress,report} from '../keyboard/typing.ts'

const sample = 'Ta osela?\nFaseloʃ.\nTa okena?\nAkeno.\nTa fu okena?\nAʃero.'
const phraseSample = 'Lo vari siri pem paku zuri.\nLo sanu ki des kuta ma.'
const svgUrl = (svg:string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)

function download(url:string,format:string){
  const link=document.createElement('a')
  link.href=url
  link.download=`level-I.${format}`
  link.click()
}

function Dictionary({insert}:{insert:(form:string)=>void}){
  const [query,setQuery]=useState('')
  const [limits,setLimits]=useState<Record<string,number>>({})
  const groups=useMemo(()=>searchDictionary(query),[query])
  return <>
    <p>Select a word to insert it. Search a root like saven to see its family.</p>
    <input type="search" className="lookup" aria-label="Search dictionary" placeholder="Level I or English" value={query}
      onChange={e=>{setQuery(e.target.value);setLimits({})}}/>
    {!groups.length&&<p>No matching words.</p>}
    {groups.map(({label,entries})=>{
      const limit=limits[label]??12
      return <section key={label}>
        <h3>{label} · {entries.length}</h3>
        {entries.slice(0,limit).map(({form,meaning,root})=><button key={form} className="entry" onClick={()=>insert(form)}>
          <img src={svgUrl(render(form).svg)} alt=""/>
          <b>{form}</b><span>{meaning}{root&&root!==form&&<small> · {root}</small>}</span>
        </button>)}
        {entries.length>limit&&<button onClick={()=>setLimits({...limits,[label]:limit+24})}>Show more {label.toLowerCase()}</button>}
      </section>
    })}
  </>
}

function Sidebar({insert,close}:{close:()=>void,insert:(sound:string)=>void}){
  const [showDictionary,setShowDictionary]=useState(false)
  return <aside id="writer-reference" aria-label="Writing reference">
    <div className="row reference-tabs">
      <button aria-pressed={!showDictionary} onClick={()=>setShowDictionary(false)}>Alphabet</button>
      <button aria-pressed={showDictionary} onClick={()=>setShowDictionary(true)}>Dictionary</button>
      <button aria-label="Close reference" onClick={close}><Icon name="close"/></button>
    </div>
    {showDictionary?<Dictionary insert={insert}/>:<>
    <p>Select a letter to insert it at the cursor.</p>
    {families.map(f=><section key={f.name}>
      <h3>{f.name==='Circle'?'Vowels':`${f.name} family`}</h3>
      <div className="keys" style={{gridTemplateColumns:`repeat(${f.pairs.length},1fr)`}}>
        {[0,1].flatMap(i=>f.pairs.map(pair=>{
          const sound=pair[i], g=letters.get(sound)!
          return <button key={sound} title={`Insert /${sound}/`} onClick={()=>insert(sound)}>
            <svg aria-hidden="true" viewBox="-48 -48 96 96" fill="none" stroke="currentColor" strokeWidth={levelI.stroke} strokeLinejoin="round" strokeLinecap="round">
              <path d={glyphPath(g,levelI.widthPercent/100)}/>
              {g.dot&&<circle r={levelI.dot} fill="currentColor" stroke="none"/>}
            </svg>{sound}
          </button>
        }))}
      </div>
    </section>)}
    <details>
      <summary>Reading vowels</summary>
      <p>Read a mark after its consonant. Initial vowels and additional vowels in a sequence use full letters.</p>
      <div className="examples">
        {['ma','me','mi','mo','mə','mu'].map(s=><div key={s}>
          <img src={svgUrl(render(s).svg)} alt=""/>{s}
        </div>)}
      </div>
      <p>Marks follow the full shape. Across a missing edge, a or o is shorter so the corners stay open, as in no, ko and ʃa. A zigzag always has two bumps, one on each slope at an upright tip.</p>
    </details>
    </>}
  </aside>
}

type Field=HTMLInputElement|HTMLTextAreaElement
type Track=(code?:string,time?:number)=>void
function useKeyboard(enabled:boolean,field:React.RefObject<Field|null>,update:(value:string)=>void,track:Track){
  const [held,setHeld]=useState<string[]>([])
  useEffect(()=>{if(!enabled) setHeld([])},[enabled])
  function type(sound:string){
    const el=field.current!
    el.focus()
    const start=el.selectionStart!,end=el.selectionEnd!
    const text=keyboardText(el.value,start,end,sound)
    // Native editing preserves the browser's undo stack where supported.
    if(!document.execCommand?.('insertText',false,text)) el.setRangeText(text,start,end,'end')
    update(el.value)
  }
  function onKeyDown(e:React.KeyboardEvent<Field>){
    if(!enabled) return
    if(e.ctrlKey||e.metaKey||e.altKey||e.nativeEvent.isComposing||e.key==='Dead') return track()
    track(e.repeat?'':e.code,e.timeStamp)
    const el=e.currentTarget
    if(e.key==='Backspace'&&el.selectionStart===el.selectionEnd){
      const end=el.selectionEnd!
      const start=previousSound(el.value,end)
      if(end-start>1) el.setSelectionRange(start,end)
      return
    }
    const sound=byCode.get(e.code)
    if(!sound) return
    e.preventDefault()
    if(!e.repeat) setHeld(keys=>[...keys,e.code])
    type(sound)
  }
  const events={onKeyDown,onKeyUp:(e:React.KeyboardEvent<Field>)=>setHeld(keys=>keys.filter(code=>code!==e.code)),onBlur:()=>{setHeld([]);track()},onPointerDown:()=>track(),onPaste:()=>track()}
  const guide=enabled&&<section className="keyboard" aria-label="Optimized Italian keyboard">
    <p>WASD Stable · Try {aseloKeys} → aselo. Type a regular vowel after a consonant to attach it. Space groups words automatically.</p>
    <KeyGuide held={held} insert={sound=>{track();type(sound)}}/>
  </section>
  return {events,guide}
}

const paths={
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
  panel:'M3 4h18v16H3zM14 4v16',
  close:'M5 5l14 14M19 5L5 19',
  save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  keyboard:'M2 5h20v14H2zM6 9h1m4 0h1m4 0h1M7 14h10',
}
function Icon({name}:{name:keyof typeof paths}){
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d={paths[name]}/></svg>
}

export function Writer({active}:{active:boolean}){
  const {prefs,update}=usePreferences()
  const {optimized}=prefs
  const [focus,setFocus]=useState(false)
  const [reference,setReference]=useState(()=>window.innerWidth>760)
  const root=useRef<HTMLElement>(null)
  const [text,setText]=useState('')
  const [size,setSize]=useState(12)
  const [fit,setFit]=useState(false)
  const [error,setError]=useState('')
  const input=useRef<HTMLTextAreaElement>(null)
  const [recording,setRecording]=useState(false)
  const [session,setSession]=useState(emptySession)
  const stats=useMemo(()=>report(session),[session])
  const slow=stats.pairs.filter(pair=>pair.count>=3).slice(0,3)
  function track(code='',time=0){
    if(recording) setSession(s=>recordPress(s,code,time))
  }
  function toggleRecording(){
    setSession(s=>({...s,previous:null}))
    setRecording(!recording)
    input.current?.focus()
  }
  const keyboard=useKeyboard(active&&optimized,input,changeText,track)
  const script=useMemo(()=>render(text),[text])
  const url=useMemo(()=>svgUrl(script.svg),[script])
  const invalid=!!script.unknown.length || !script.count
  function changeText(value:string){
    setText(value)
    setError('')
  }
  function insert(sound:string){
    const el=input.current!
    el.setRangeText(sound,el.selectionStart,el.selectionEnd,'end')
    changeText(el.value)
    el.focus()
  }
  async function png(){
    const img=new Image()
    img.src=url
    setError('')
    try {
      await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=img.naturalWidth
      canvas.height=img.naturalHeight
      canvas.getContext('2d')!.drawImage(img,0,0)
      const data=canvas.toDataURL()
      if(data==='data:,') throw Error()
      download(data,'png')
    }catch{setError('PNG failed. Try a shorter line or export SVG.')}
  }
  useEffect(()=>{
    if(!active||!optimized) setRecording(false)
    if(!active) setFocus(false)
  },[active,optimized])

  function exitFocus(){
    if(root.current && document.fullscreenElement===root.current) void document.exitFullscreen()
    setFocus(false)
    input.current?.focus()
  }
  function enterFocus(){
    setFocus(true)
    // Keep the viewport layout even when native fullscreen is unavailable.
    void root.current?.requestFullscreen?.().catch(()=>{})
    input.current?.focus()
  }
  useEffect(()=>{
    if(!focus||!active) return
    function escape(e:KeyboardEvent){if(e.key==='Escape') exitFocus()}
    function sync(){if(!document.fullscreenElement) setFocus(false)}
    document.addEventListener('keydown',escape)
    document.addEventListener('fullscreenchange',sync)
    return ()=>{
      document.removeEventListener('keydown',escape)
      document.removeEventListener('fullscreenchange',sync)
    }
  },[focus,active])

  if(!active) return null
  return <main ref={root} className="writer" data-focus={focus} data-reference={reference&&!focus}>
    <article>
      <div className="row writer-tools">
        <h2><label htmlFor="transcription">Transcription</label></h2>
        <div className="spacer"/>
        {!focus&&<>
          <button aria-pressed={optimized} aria-label="WASD optimized keyboard" title="Optimized keyboard" onClick={()=>{
            setRecording(false)
            update({optimized:!optimized})
            input.current?.focus()
          }}><Icon name="keyboard"/>WASD</button>
          <button aria-expanded={reference} aria-controls={reference?'writer-reference':undefined} onClick={()=>{
            setReference(!reference)
            if(!reference) requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>('aside button')?.focus())
          }}><Icon name="panel"/>Reference</button>
        </>}
        {focus&&recording&&<button onClick={toggleRecording}>● Stop recording</button>}
        <button onClick={focus?exitFocus:enterFocus} title={focus?'Exit full screen (Esc)':'Full screen'}>
          <Icon name={focus?'shrink':'expand'}/>{focus?'Exit full screen':'Focus'}
        </button>
      </div>
        <textarea id="transcription" ref={input} spellCheck={false} autoCapitalize="off" value={text} placeholder={optimized?`Try ${aseloKeys}…`:'Type in IPA or use the alphabet…'} {...keyboard.events} onChange={e=>changeText(e.target.value)}/>
        <div role="status">{script.unknown.length>0 && `Unsupported: ${script.unknown.join(' ')}. Correct these gaps before exporting.`}{error}</div>
      <div className="writer-options" hidden={focus}>
        <div className="row">
          <details>
            <summary>Phrase grouping and typing shortcuts</summary>
            <p>Type spaces normally. A short bar joins words in a phrase. Type <b>|</b> to force a join or <b>/</b> to force a gap.</p>
            <p>Lo|vari|siri / pem / paku|zuri — The small bird eats red fruit.</p>
            <p>sh → ʃ · zh → ʒ · ch → tʃ · dj → dʒ · kh → x · y → j</p>
            <p>Use a middle dot to separate sounds, e.g. s·h. Press Enter to start a new line.</p>
          </details>
          <div className="spacer"/>
            {!text&&<>
              <button onClick={()=>insert(sample)}>Insert example</button>
              <button onClick={()=>insert(phraseSample)}>Grouped phrases</button>
            </>}
        </div>
        {keyboard.guide}
        {optimized&&<section className="session" aria-label="Typing session">
          <div className="row">
            <button aria-pressed={recording} onClick={toggleRecording}>{recording?'Stop recording':stats.sounds?'Resume recording':'Start recording'}</button>
            {recording&&<b>● Recording</b>}
            <span>{stats.sounds} sounds · {stats.backspaces} backspaces</span>
            <div className="spacer"/>
            <button disabled={!stats.sounds} onClick={()=>download('data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(stats,null,2)),'typing.json')}>Export JSON</button>
            <button disabled={recording||!(stats.sounds||stats.backspaces)} onClick={()=>setSession(emptySession())}>Reset</button>
          </div>
          <p>Physical keys in Writer only. Key counts and pair timings stay in this tab. Export before reloading.</p>
          {stats.sounds>0&&<p>Estimated left hand {stats.leftPercent}% · Home row {stats.homePercent}%
            {stats.transitions>0&&<> · Alternation {stats.alternationPercent}% · {stats.meanIntervalMs} ms between sounds ({stats.transitions} within-word pairs, pauses ≥ 2 s excluded)</>}
          </p>}
          {slow.length>0&&<p>Slowest physical pairs (3+ samples): {slow.map(p=>`${p.keys}: ${p.meanMs} ms × ${p.count}`).join(' · ')}</p>}
        </section>}
      </div>
      <div className="row canvas-tools">
        <h2 id="writer-canvas">Level I</h2>
        <div className="spacer"/>
        <div className="row zoom">
          <label htmlFor="size">Text size</label>
          <input id="size" type="range" min={12} max={36} step={1} value={size} aria-valuetext={`${size} pixels`}
            onChange={e=>{setSize(e.target.valueAsNumber);setFit(false)}}/>
          <output htmlFor="size">{size} px</output>
          <button aria-pressed={fit} onClick={()=>setFit(!fit)}>Fit width</button>
        </div>
        {!focus&&<div className="row exports">
          <button disabled={invalid} onClick={png}><Icon name="save"/>Save PNG</button>
          <button className="primary" disabled={invalid} onClick={()=>download(url,'svg')}><Icon name="save"/>Save SVG</button>
        </div>}
      </div>
      <div className="workspace" role="region" aria-labelledby="writer-canvas" tabIndex={0}>
          {script.count ? <img alt={`Level I: ${text}`} src={url} style={{width:fit?'100%':`${script.width*size/72}px`}}/> : <div className="empty-canvas"><span aria-hidden="true"/>Your writing will appear here.</div>}
      </div>
    </article>
    {reference&&!focus&&<Sidebar insert={insert} close={()=>{setReference(false);input.current?.focus()}}/>}
  </main>
}
