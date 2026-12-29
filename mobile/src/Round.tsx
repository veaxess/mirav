import {useEffect,useRef,useState} from 'react'
import {render} from '../../src/renderer/renderer.ts'
import {feedback} from '../../src/components/effects.ts'
import {haptic} from './device.ts'
import {score,type Attempt,type Question} from './quiz.ts'
import type {Options} from './main.tsx'

type Props={deck:Question[],options:Options,complete:(attempts:Attempt[])=>string,retry:(attempts:Attempt[])=>void,again:()=>void,exit:()=>void}
const instructions={'Recognition':'Which sound is this?','Vowel marks':'Read the consonant and its mark.','Vocabulary':'What does this word mean?'}

export function Round({deck,options,complete,retry,again,exit}:Props){
  const [attempts,setAttempts]=useState<Attempt[]>([])
  const [index,setIndex]=useState(0)
  const [paused,setPaused]=useState(false)
  const [saved,setSaved]=useState('')
  const timer=useRef(performance.now())
  const {accuracy,points,combo,best,correct,rank}=score(attempts)
  const current=deck[index]
  const answer=attempts[index]
  const done=index===deck.length
  const final=index===deck.length-1
  useEffect(()=>{
    timer.current=performance.now()
  },[index,deck])
  useEffect(()=>{
    const since=performance.now()
    if(paused) return ()=>{timer.current+=performance.now()-since}
  },[paused])
  useEffect(()=>{
    function back(e:Event){
      e.preventDefault()
      if(done) exit()
      else if(answer&&final) setIndex(deck.length)
      else setPaused(v=>!v)
    }
    function hide(){if(document.hidden&&!done&&!(answer&&final))setPaused(true)}
    window.addEventListener('mirav-back',back)
    document.addEventListener('visibilitychange',hide)
    return ()=>{window.removeEventListener('mirav-back',back);document.removeEventListener('visibilitychange',hide)}
  },[done,answer,final,deck,exit])
  function pick(choice:string){
    if(answer||paused) return
    const {mode,prompt,answer:expected}=current
    const next=[...attempts,{mode,prompt,answer:expected,choice,ms:Math.round(performance.now()-timer.current)}]
    setAttempts(next)
    const hit=choice===expected
    if(options.vibration) haptic(hit)
    if(options.sound) void feedback(!hit?'miss':(combo+1)%5===0?'combo':'hit')
    if(final) setSaved(complete(next))
  }
  function next(){
    setIndex(index+1)
    if(final&&options.sound) void feedback('finish')
    window.scrollTo(0,0)
  }
  function restart(action:()=>void){
    setIndex(0);setAttempts([]);setSaved('');action();window.scrollTo(0,0)
  }
  if(done) return <main className="game result">
    <div className="eyebrow">{deck[0].mode} · Complete</div>
    <div className="rank">{rank}</div><h1>{points} pts</h1><p>{saved}</p>
    <div className="figures"><div>{accuracy}%<small>Accuracy</small></div><div>{correct}/{deck.length}<small>Correct</small></div><div>{best}<small>Best combo</small></div></div>
    {correct<deck.length&&<button className="cta" onClick={()=>restart(()=>retry(attempts))}>Retry mistakes · {deck.length-correct}</button>}
    <button className={correct===deck.length?'cta':'secondary'} onClick={()=>restart(again)}>Play again</button>
    <button className="secondary" onClick={exit}>Back to practice</button>
  </main>
  if(paused) return <main className="game result"><h1>Paused</h1><p>{attempts.length} of {deck.length} answered</p>
    <button className="cta" onClick={()=>setPaused(false)}>Resume</button>
    <button className="secondary" onClick={exit}>Discard round</button>
  </main>
  return <main className="game">
    <div className="game-head"><button aria-label={answer&&final?'Finish round':'Pause'} onClick={()=>answer&&final?next():setPaused(true)}>{answer&&final?'→':'Ⅱ'}</button>
      <b>{current.mode}</b><span>{index+1} / {deck.length}</span></div>
    <div className="progress"><span style={{width:`${100*attempts.length/deck.length}%`}}/></div>
    <div className="hud"><b key={points}>{points} pts</b><span>Combo {combo} <b>×{Math.min(4,1+Math.floor(combo/5))}</b></span></div>
    <section className="challenge" key={index}>
      <p>{instructions[current.mode]}</p>
      <img src={'data:image/svg+xml,'+encodeURIComponent(render(current.prompt).svg)} alt="Mirav quiz prompt"/>
      <div className="verdict" aria-live="polite">{answer&&<><b>{answer.choice===answer.answer?'Correct':'Not quite'}</b> · {current.mode==='Vocabulary'?current.prompt+' — ':''}{answer.answer}</>}</div>
    </section>
    <div className={'choices'+(current.mode==='Vocabulary'?' meanings':'')}>
      {current.choices.map(c=><button key={c} disabled={!!answer} onClick={()=>pick(c)}
        className={answer?c===answer.answer?'right':c===answer.choice?'wrong':'dim':''}>{c}</button>)}
    </div>
    <button disabled={!answer} className="cta" onClick={next}>{!answer?'Choose an answer':final?'See results →':'Next →'}</button>
  </main>
}
