import {useMemo, useRef, useState} from 'react'
import type {Attempt, Mode} from './quiz.ts'
import {score, modes} from './quiz.ts'
import {letters, render, levelI} from '../../src/renderer/renderer.ts'
import {exportFile} from './device.ts'
import type {Session} from './storage.ts'
import {parseBackup, serializeBackup} from './storage.ts'
import './Records.css'

function stats(attempts:Attempt[]) {
  const total = attempts.length
  const correct = total ? score(attempts).correct : 0
  const percent = total ? Math.round(100 * correct / total) : 0
  const seconds = attempts.reduce((sum,a) => sum + a.ms, 0) / total / 1000
  return {total, correct, percent, accuracy:total ? `${percent}%` : '—', time:total ? `${seconds.toFixed(2)}s` : '—'}
}

function Prompt({text}:{text:string}) {
  return <img className="rec-prompt" alt={text} loading="lazy" src={'data:image/svg+xml,'+encodeURIComponent(render(text).svg)}/>
}

function summarize(sessions:Session[]) {
  const attempts = sessions.flatMap(s => s.attempts)
  const mistakes = new Map<string,{attempt:Attempt,count:number}>()
  const byMode = modes.map((mode:Mode) => {
    const questions = attempts.filter(a => a.mode === mode)
    const sounds = new Map<string,Attempt[]>()
    for (const a of questions) {
      if (a.answer !== a.choice) {
        const key = JSON.stringify([mode,a.prompt,a.answer,a.choice])
        const item = mistakes.get(key)
        if (item) item.count++
        else mistakes.set(key,{attempt:a,count:1})
      }
      if (mode === 'Vocabulary') continue
      const key = mode === 'Recognition' ? a.answer : a.answer.slice(-1)
      const bucket = sounds.get(key) ?? []
      bucket.push(a)
      sounds.set(key,bucket)
    }
    return {mode,sounds,...stats(questions)}
  })
  return {overall:stats(attempts),byMode, mistakes:[...mistakes.values()].sort((a,b) => b.count-a.count)}
}

const glyphs = [...letters.values()].map(({sound,vowel}) => ({
  sound, glyph:render(sound).svg, mark:vowel ? render(`p${sound}`,levelI,false,false).svg : null
}))

function Mastery({byMode}:Pick<ReturnType<typeof summarize>,'byMode'>) {
  const [marks,setMarks] = useState(false)
  const sounds = byMode.find(m => m.mode === (marks ? 'Vowel marks' : 'Recognition'))?.sounds
  return <section>
    <div className="rec-row"><h2>Mastery</h2>
      <div className="rec-tabs">
        <button type="button" aria-pressed={!marks} onClick={() => setMarks(false)}>Glyphs</button>
        <button type="button" aria-pressed={marks} onClick={() => setMarks(true)}>Vowels</button>
      </div>
    </div>
    <p>{marks ? 'Vowel marks shown on p' : 'Recognition'} · correct / attempts</p>
    <div className="rec-grid">
      {glyphs.filter(g => !marks || g.mark).map(g => {
        const {correct,total,percent} = stats(sounds?.get(g.sound) ?? [])
        return <div className="rec-tile" key={g.sound}>
          <span aria-hidden="true" dangerouslySetInnerHTML={{__html:marks ? g.mark! : g.glyph}} />
          <strong>{g.sound}</strong><small>{total ? `${correct}/${total}` : '—'}</small>
          <div className="rec-track"><i style={{width:`${percent}%`}} /></div>
        </div>
      })}
    </div>
  </section>
}

function HistoryItem({session}:{session:Session}) {
  const {attempts,date} = session
  const {accuracy,correct,total,time} = stats(attempts)
  const {points,best,rank} = score(attempts)
  const modesPlayed = [...new Set(attempts.map(a => a.mode))].join(' · ')
  return <details>
    <summary><span>{modesPlayed}<small>{new Date(date).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}</small></span>
      <strong>{accuracy}</strong></summary>
    <p>{correct}/{total} correct · {time} avg<br/>{points} pts · Best combo {best} · {rank}</p>
    {attempts.map((a,i) => <div className="rec-entry" key={i}>
      <Prompt text={a.prompt}/><span>{a.choice === a.answer ? a.answer : <><del>{a.choice || 'Skipped'}</del> {a.answer}</>}</span>
      <small>{(a.ms/1000).toFixed(2)}s</small>
    </div>)}
  </details>
}

type Props = {sessions:Session[],replace:(next:Session[])=>boolean}

function Backup({sessions,replace}:Props) {
  const input = useRef<HTMLInputElement>(null)
  const [pending,setPending] = useState<Session[] | 'reset' | null>(null)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')

  async function read(file:File) {
    setBusy(true)
    setMessage('')
    try {
      setPending(parseBackup(await file.text()))
    } catch {
      setMessage('Could not read this file. Choose a valid phone records backup.')
    } finally {
      setBusy(false)
    }
  }

  async function download() {
    setBusy(true)
    setMessage('')
    try {
      await exportFile(serializeBackup(sessions))
      setMessage('Backup exported.')
    } catch {
      setMessage('Export canceled or unavailable.')
    } finally {
      setBusy(false)
    }
  }

  function confirm() {
    if (!pending) return
    const reset = pending === 'reset'
    const saved = replace(reset ? [] : pending)
    setMessage(saved ? (reset ? 'Records cleared.' : 'Backup restored.') : 'Could not save records on this device.')
    setPending(null)
  }

  return <section className="rec-backup">
    <h2>Local records</h2>
    <input ref={input} type="file" hidden accept=".json,application/json" onChange={e => {
      const file = e.currentTarget.files?.[0]
      e.currentTarget.value = ''
      if (file) void read(file)
    }}/>
    {pending ? <>
      <p role="alert">{pending === 'reset' ? 'Delete all records from this phone?' : `Replace all records on this phone with ${pending.length} imported session${pending.length === 1 ? '' : 's'}?`} This cannot be undone.</p>
      <div className="rec-actions">
        <button type="button" onClick={() => setPending(null)}>Cancel</button>
        <button type="button" className="rec-danger" onClick={confirm}>{pending === 'reset' ? 'Delete all' : 'Replace all'}</button>
      </div>
    </> : <>
      <p>Stored on this device. Export a JSON backup before clearing app data.</p>
      <div className="rec-actions">
        <button type="button" disabled={busy || !sessions.length} onClick={download}>Export</button>
        <button type="button" disabled={busy} onClick={() => input.current?.click()}>Import</button>
        <button type="button" className="rec-danger" disabled={busy || !sessions.length} onClick={() => {setMessage(''); setPending('reset')}}>Reset</button>
      </div>
    </>}
    <div role="status">{busy ? 'Working…' : message}</div>
  </section>
}

export function Records({sessions,replace}:Props) {
  const {overall,byMode,mistakes} = useMemo(() => summarize(sessions),[sessions])
  const [historyLimit,setHistoryLimit] = useState(5)
  const [mistakeLimit,setMistakeLimit] = useState(3)
  const trend = sessions.slice(0,10).reverse().map(s => stats(s.attempts))
  return <div className="records">
    <h1>Records</h1>
    {sessions.length ? <>
      <section className="rec-overview">
        <div className="rec-row"><h2>All time</h2><small>{sessions.length} session{sessions.length === 1 ? '' : 's'}</small></div>
        <div className="rec-numbers">
          <div><strong>{overall.accuracy}</strong>Accuracy</div>
          <div><strong>{overall.time}</strong>Avg response</div>
          <div><strong>{overall.total}</strong>Attempts</div>
        </div>
        <div className="rec-row"><small>Session accuracy</small><small>Latest · {trend.at(-1)?.accuracy}</small></div>
        <div className="rec-chart" role="img" aria-label={`Session accuracy, oldest to newest: ${trend.map(t => t.accuracy).join(', ')}`}>
          {trend.map((t,i) => <div key={i}><i style={{height:`${t.percent}%`}} /></div>)}
        </div>
      </section>
      <section>
        <h2>By mode</h2>
        <div className="rec-mode"><small>Correct / attempts</small><small>Accuracy</small><small>Avg time</small></div>
        {byMode.map(m => <div key={m.mode} className="rec-mode">
          <span>{m.mode}<small>{m.correct} / {m.total}</small></span><strong>{m.accuracy}</strong><span>{m.time}</span>
        </div>)}
      </section>
      <section>
        <div className="rec-row"><h2>Mistakes</h2><small>{overall.total-overall.correct} missed</small></div>
        {!mistakes.length && <p>No mistakes so far.</p>}
        {mistakes.slice(0,mistakeLimit).map(({attempt:a,count},i) => <div className="rec-entry" key={i}>
          <Prompt text={a.prompt}/><span><small>{a.mode}</small><del>{a.choice || 'Skipped'}</del> → <strong>{a.answer}</strong></span><small>×{count}</small>
        </div>)}
        {mistakes.length > mistakeLimit && <button type="button" onClick={() => setMistakeLimit(n => n+10)}>More mistakes</button>}
      </section>
      <Mastery byMode={byMode}/>
      <section>
        <h2>Session history</h2>
        {sessions.slice(0,historyLimit).map((s,i) => <HistoryItem key={`${s.date}-${i}`} session={s}/>)}
        {sessions.length > historyLimit && <button type="button" onClick={() => setHistoryLimit(n => n+10)}>Older sessions</button>}
      </section>
    </> : <section><h2>No sessions yet</h2><p>Finish a quiz to see your accuracy, response times and mastery here, or import a phone backup.</p></section>}
    <Backup sessions={sessions} replace={replace}/>
  </div>
}
