import {useEffect,useMemo,useRef,useState} from 'react'
import {byCode,rows} from '../keyboard/keyboard.ts'
import {glyphPath,letters,levelI,render} from '../renderer/renderer.ts'
import {begin,exercise,keyFor,makeRound,modes,multiplier,press,results,stages,targetedRound,type Mode,type Round} from '../keyboard/trainer.ts'
import {layouts,usePreferences} from '../preferences.tsx'
import {Analytics} from './Records.tsx'
import {saveHistory,type Detail,type Entry} from '../keyboard/history.ts'
import {feedback,muteEffects,type Cue} from './effects.ts'
import './Practice.css'

type GuideProps={held:string[],expected?:string,insert:(sound:string,code:string)=>void}
type Strike={code:string,miss:boolean}
const caps=rows.map(row=>row.filter(k=>k.sound).map(k=>{
  const glyph=letters.get(k.sound)!
  return {...k,path:glyphPath(glyph,levelI.widthPercent/100),dot:glyph.dot}
}))

export function KeyGuide(props:GuideProps){
  return <KeyRows {...props}/>
}

function KeyRows({held,expected,insert,strike,space=false}:GuideProps&{strike?:Strike,space?:boolean}){
  const {prefs}=usePreferences()
  function cap(code:string,sound:string){
    const down=held.includes(code)
    const flash=strike?.code===code?(strike.miss?'error':'hit'):''
    return {
      className:`mirav-key ${sound===expected?'target':''} ${down?'lit':''} ${flash}`,
      onMouseDown:(e:React.MouseEvent)=>e.preventDefault(),onClick:()=>insert(sound,code)
    }
  }
  return <div className="mirav-keys" data-motion={prefs.motion}>
    {caps.map(row=><div className="keyrow" key={row[0].code}>
      {row.map(({key,code,sound,path,dot})=><button key={code} {...cap(code,sound)} aria-label={`${key.toUpperCase()} · /${sound}/`}>
        <small>{key.toUpperCase()}</small>
        <svg aria-hidden="true" viewBox="-48 -48 96 96" fill="none" stroke="currentColor" strokeWidth={levelI.stroke} strokeLinejoin="round" strokeLinecap="round">
          <path d={path}/>{dot&&<circle r={levelI.dot} fill="currentColor" stroke="none"/>}
        </svg>
        {prefs.phonetics&&<span>{sound}</span>}
      </button>)}
    </div>)}
    {space&&<button {...cap('Space',' ')} aria-label="Space"><small>Space</small></button>}
  </div>
}

const options={latin:'Transcription',guide:'Keyboard',phonetics:'Phonetics',meaning:'English',adaptive:'Adaptive',stats:'Live stats',audio:'Sound',record:'Record rounds',motion:'Motion'}

const clock=(ms:number)=>`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`
type State=ReturnType<typeof begin>
type TrainerProps={
  active:boolean,history:Entry[],onHistory:(entries:Entry[])=>void,
  request:{mode:Mode,index:number,sound?:string}|null,onLocation:(mode:Mode,index:number,completed:boolean,sound?:string)=>void
}
function badges(s:State,latin:boolean,guide:boolean){
  return [!Object.keys(s.misses).length&&'Flawless',s.best>=100&&'Untouchable',!guide&&'Blind typist',!latin&&'Native script',s.comeback&&'Comeback',s.bestWords>=10&&'Perfectionist'].filter((v):v is string=>!!v)
}

function Prompt({round,state,latin,meaning,guide}:{round:Round,state:State,latin:boolean,meaning:boolean,guide:boolean}){
  const current=round.targets[state.position]
  const line=round.lines[current.line]
  const src=useMemo(()=>{
    const image=render(line,undefined,false,true,current.cursor)
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(image.svg)
  },[line,current.cursor])
  let start=state.position
  while(start>0&&round.targets[start-1].line===current.line) start--
  const transcript=[]
  for(let i=start;latin&&round.targets[i]?.line===current.line;i++){
    const sound=round.targets[i].sound
    transcript.push(<span key={i} className={i===state.position?'cursor':i<state.position?'completed':''}>{sound===' '&&state.position===i?'␣':sound}</span>)
  }
  return <>
    <div className="script-window" key={current.line}>
      <img src={src} alt={line}/>
    </div>
    {latin&&<div className="transcript" key={'text'+current.line}>{transcript}</div>}
    <div className="cue" aria-live="polite">
      {state.wrong&&<b>Got {state.wrong===' '?'Space':state.wrong} · Try again</b>}
      {current.sound===' '?<b>Press Space</b>:<>{round.mode==='Learn'&&guide&&<kbd>{keyFor(current.sound)}</kbd>}{meaning&&current.meaning}</>}
    </div>
  </>
}

export function TypingTrainer({active,history,onHistory,request,onLocation}:TrainerProps){
  const {prefs,update}=usePreferences()
  const [round,setRound]=useState(()=>makeRound('Learn',0))
  const [state,setState]=useState(begin)
  const [applied,setApplied]=useState<TrainerProps['request']>(null)
  const [target,setTarget]=useState<string>()
  const [audioBlocked,setAudioBlocked]=useState(false)
  const [expanded,setExpanded]=useState(false)
  const settings=useRef<HTMLElement>(null)
  useEffect(()=>{if(expanded) settings.current?.scrollIntoView({block:'nearest'})},[expanded])
  const [length,setLength]=useState(10)
  const [held,setHeld]=useState<string[]>([])
  const [strike,setStrike]=useState<Strike>()
  const [saved,setSaved]=useState(true)
  const [review,setReview]=useState(false)
  const [pulse,setPulse]=useState('')
  const [summary,setSummary]=useState<Detail>()
  const [recorded,setRecorded]=useState(false)
  const used=useRef({latin:false,guide:false})
  const field=useRef<HTMLDivElement>(null)
  const focus=()=>field.current?.focus({preventScroll:true})
  const {mode,index}=round
  const zen=prefs.layout==='Zen'&&!summary
  const full=prefs.layout==='Full'
  useEffect(()=>{if(active) focus();else setHeld([])},[active,round,summary,prefs.layout])
  useEffect(()=>{if(active) onLocation(mode,index,!!summary,target)},[active,mode,index,summary,target,onLocation])
  // Browsing other tabs in the studio shouldn't lower the round's WPM.
  const leftAt=useRef<number|null>(null)
  useEffect(()=>{
    if(!active){leftAt.current=performance.now();return}
    if(leftAt.current!==null){
      const pause=performance.now()-leftAt.current
      setState(s=>s.started===null||s.ended!==null?s:{...s,started:s.started+pause,lastTime:null,session:{...s.session,previous:null}})
      leftAt.current=null
    }
  },[active])
  useEffect(()=>{if(!prefs.audio) muteEffects()},[prefs.audio])
  useEffect(()=>{
    if(!strike||held.includes(strike.code)) return
    const timer=window.setTimeout(()=>setStrike(undefined),strike.miss?300:155)
    return ()=>window.clearTimeout(timer)
  },[strike,held])
  useEffect(()=>{
    if(!pulse) return
    const timer=window.setTimeout(()=>setPulse(''),850)
    return ()=>window.clearTimeout(timer)
  },[pulse,state.position])
  const current=round.targets[state.position]
  const stats=results(state)
  const learning=mode==='Learn'
  const latin=prefs.latin&&!zen,guide=prefs.guide&&full
  const fixed=learning||review||!!target
  const goal=fixed?0:length
  const recent=history.find(e=>e.detail)?.detail?.metrics
  const sample=state.position||stats.errors?state.metrics:summary?.metrics??recent
  async function play(cue:Cue){
    setAudioBlocked(!await feedback(cue))
  }
  function toggle(key:keyof typeof options){
    update({[key]:!prefs[key]})
    if(key==='audio'&&!prefs.audio) void play('word')
    focus()
  }
  function reset(next:Round,retry=false,sound?:string){
    setRound(next);setTarget(sound);setReview(retry);setState(begin());setHeld([]);setSummary(undefined);setPulse('');setStrike(undefined)
    used.current={latin:false,guide:false}
  }
  function start(next:Mode,i=0){
    const metrics=next==='Weaknesses'||prefs.adaptive?sample:undefined
    reset(makeRound(next,i,10,metrics))
  }
  // Apply each navigation object once, before reporting the new location or painting the old drill.
  if(request!==applied){
    setApplied(request)
    if(request?.sound) reset(targetedRound(request.sound),false,request.sound)
    else if(request) start(request.mode,request.index)
  }
  if(!active) return null
  function advance(){
    if(learning&&index===stages.length-1) start('Words')
    else start(mode,index+1)
  }
  function close(next:State){
    const {accuracy,wpm,ppm,rank,ms,errors}=results(next)
    const detail:Detail={rank,ms,errors,inputs:next.position+errors,score:next.score,best:next.best,words:next.words,perfect:next.perfect,
      metrics:next.metrics,transcription:used.current.latin,guide:used.current.guide,achievements:badges(next,used.current.latin,used.current.guide)}
    setState(next);setSummary(detail);setHeld([]);setRecorded(prefs.record)
    if(prefs.audio) void play('finish')
    if(prefs.record){
      const updated=[{date:Date.now(),mode,round:index+1,accuracy,wpm,ppm,detail},...history]
      setSaved(saveHistory(updated));onHistory(updated)
    }
  }
  function type(sound:string,code:string){
    focus()
    if(!current||summary) return
    used.current.latin||=latin
    used.current.guide||=guide
    let next=press(round,state,sound,performance.now(),code)
    const miss=next.position===state.position
    setStrike({code,miss})
    const bonus=next.perfectSentences>state.perfectSentences?'Perfect sentence':next.perfect>state.perfect?'Perfect word':''
    const boost=multiplier(next.combo)>multiplier(state.combo)
    setPulse(miss?'':bonus?`${bonus} +${next.score-state.score}`:boost?`×${multiplier(next.combo)} boost`:'')
    // Generate another batch at the boundary, retaining the score and combo across batches.
    if(next.ended!==null&&!fixed&&(!goal||next.words<goal)){
      const batch=makeRound(mode,index+Math.floor(next.words/10),goal?Math.min(10,goal-next.words):10,
        prefs.adaptive||mode==='Weaknesses'?next.metrics:undefined)
      setRound(exercise(mode,index,[...round.lines,...batch.lines]))
      next={...next,ended:null}
    }
    if(next.ended!==null) return close(next)
    if(prefs.audio) void play(miss?'miss':boost?'combo':bonus?'word':'hit')
    setState(next)
  }
  function keyDown(e:React.KeyboardEvent){
    if(e.ctrlKey||e.altKey||e.metaKey||e.nativeEvent.isComposing||e.key==='Dead') return
    if(summary){if(e.key==='Enter'&&!e.repeat) advance();return}
    const sound=e.code==='Space'?' ':byCode.get(e.code)??(e.key.length===1?e.key:null)
    if(!sound) return
    e.preventDefault()
    if(e.repeat) return
    setHeld(keys=>[...keys,e.code]);type(sound,e.code)
  }
  const ratio=fixed?state.position/round.targets.length:goal?Math.min(1,state.words/goal):0
  const instruction=target?`Targeted drill · /${target}/`:review?'Replay · Type the highlighted sound.':mode==='Weaknesses'?'Practice missed sounds and slow transitions. Without data, start with a sample.':learning?'Type the red shape or mark. Press Space between words.':mode==='Sentences'?'Punctuation is automatic. Word goals round up to full sentences.':'Type the red sound. Press Space between words.'
  return <article className="trainer" data-layout={zen?'Zen':summary?'Summary':prefs.layout} data-motion={prefs.motion}
    onKeyDown={e=>{if(e.key==='Escape'){if(zen) update({layout:'Full'});setExpanded(false);focus()}}}>
    {zen?<button className="exit-zen" onClick={()=>update({layout:'Full'})}>Exit Zen · Esc</button>:
      <div className="practice-segments practice-modes" role="group" aria-label="Practice mode">
        {modes.map(m=><button key={m} aria-pressed={mode===m} onClick={()=>mode===m&&!target&&!review?focus():start(m)}>{m}</button>)}
      </div>}
    {!saved&&!zen&&<p role="alert">Couldn’t save to this browser. Export your records before closing the tab.</p>}
    {!zen&&prefs.audio&&audioBlocked&&<p role="alert">Audio couldn’t start. Allow sound for this site. <button onClick={()=>{void play('finish');focus()}}>Test sound</button></p>}
    {summary?<>
      <div className="finish" ref={field} tabIndex={0} onKeyDown={keyDown}>
        <div className="rank">{summary.rank}</div>
        <div><h2>{mode} · Round complete</h2><div className="points">{state.score.toLocaleString()} pts</div>
          <p>{recorded?saved?'Recorded locally':'In this tab only':'Recording off'} · {clock(summary.ms)}</p></div>
      </div>
      <div className="record-totals">{Object.entries({'Accuracy':stats.accuracy+'%','WPM':stats.wpm,'Phonemes/min':stats.ppm,'Best combo':state.best,'Perfect words':`${state.perfect}/${state.words}`,'Errors':stats.errors}).map(([k,v])=><div key={k}><b>{v}</b>{k}</div>)}</div>
      <div className="row awards">{summary.achievements.map(a=><span key={a}>◇ {a}</span>)}</div>
      <div className="row round-actions">
        <button className="primary" onClick={advance}>{learning?(index===stages.length-1?'Practice words':'Next stage'):'Next round'} ↵</button>
        <button onClick={()=>reset(round,true,target)}>Replay</button>
        {!!state.mistakes.length&&<button onClick={()=>reset(exercise('Weaknesses',0,state.mistakes),true)}>Retry mistakes · {state.mistakes.length}</button>}
      </div>
      <Analytics metrics={state.metrics}/>
    </>:<>
      {prefs.stats&&!zen&&<div className="hud">
        <div><small>Score</small><b key={state.score}>{state.score.toLocaleString()}</b></div>
        <div><small>Combo</small><b key={state.combo}>{state.combo} <em>×{multiplier(state.combo)}</em></b></div>
        <div><small>Accuracy</small><b key={stats.accuracy}>{stats.accuracy}%</b></div>
        <div><small>Words</small><b key={state.words}>{state.words}{!!goal&&<span> / {goal}</span>}</b></div>
      </div>}
      <div className="drill" ref={field} tabIndex={0} role="group" aria-label="Typing exercise" onKeyDown={keyDown}
        onKeyUp={e=>setHeld(keys=>keys.filter(code=>code!==e.code))} onBlur={()=>setHeld([])} onClick={focus}>
        {full&&<p className="instruction">{instruction}</p>}
        <div className="practice-feedback" key={state.position+stats.errors}>
          {strike?.miss?<b>{state.wrong?'×':'Retry'}</b>:pulse||(zen&&strike?'✓':'')}
        </div>
        <Prompt round={round} state={state} latin={latin} guide={guide} meaning={prefs.meaning&&full}/>
        {!zen&&(goal||fixed)?<div className="meter" role="progressbar" aria-label="Round progress" aria-valuenow={Math.round(ratio*100)}><div style={{transform:`scaleX(${ratio})`}}/></div>:null}
      </div>
      {guide&&<section className="keyboard" aria-label="WASD Stable keyboard">
        <KeyRows held={held} expected={learning||current.sound===' '?current.sound:undefined} insert={type} strike={strike} space/>
      </section>}
      {!zen&&<>
        <div className="practice-controls">
          {learning?<label>Stage<select value={index} onChange={e=>start('Learn',Number(e.target.value))}>
            {stages.map((keys,i)=><option key={keys} value={i}>{i+1} · {keys.toUpperCase()}</option>)}
          </select></label>:fixed?<span>{target?`Drill · /${target}/`:'Replay'}</span>:
            <label>Words<select disabled={state.started!==null} value={length} onChange={e=>{setLength(Number(e.target.value));focus()}}>{[10,25,50,100,0].map(n=><option key={n} value={n}>{n||'Unlimited'}</option>)}</select></label>}
          <div className="practice-segments" role="group" aria-label="Practice layout">
            {layouts.map(layout=><button key={layout} aria-pressed={prefs.layout===layout} onClick={()=>{update({layout});focus()}}>{layout}</button>)}
          </div>
          <div className="row">
            <button aria-expanded={expanded} onClick={()=>{setExpanded(!expanded);focus()}}>Settings</button>
            <button onClick={()=>target?reset(targetedRound(target),false,target):start(mode,index)}>Restart</button>
            <button className="primary" disabled={!state.words} onClick={()=>close({...state,ended:performance.now()})}>Finish</button>
          </div>
        </div>
        {expanded&&<section ref={settings} className="practice-settings" aria-label="Practice settings">
          <div className="practice-options">{(Object.keys(options) as (keyof typeof options)[]).map(key=>{
            const forced=key==='adaptive'&&mode==='Weaknesses'
            return <button key={key} aria-pressed={forced||prefs[key]} disabled={forced} onClick={()=>toggle(key)}>{options[key]}</button>
          })}</div>
          <div className="row"><span>{full?'WASD Stable':'Focus hides the keyboard and English.'}</span><div className="spacer"/>
            {prefs.audio&&<button onClick={()=>{void play('finish');focus()}}>Test sound</button>}
          </div>
          <details><summary>Scoring & recording</summary><p>+10 per input. Combos of 10 / 25 / 50 / 100 multiply that by 1.5 / 2 / 3 / 4. Perfect words +50, perfect sentences +200. A mistake resets the combo, not your points. Rank combines accuracy and speed.</p><p>Finish to save a round locally if recording is on. Switching modes or restarting discards unfinished rounds. Records store performance, not your text. Adaptive mixes in difficult sounds from the last round and this session.</p></details>
        </section>}
      </>}
    </>}
  </article>
}
