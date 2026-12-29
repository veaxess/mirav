import {useMemo,useState} from 'react'
import {rows} from '../keyboard/keyboard.ts'
import {keyFor,type Metrics} from '../keyboard/trainer.ts'
import {glyphPath,letters,levelI} from '../renderer/renderer.ts'
import './Records.css'

import {counts,timings,normalize,downloadHistory,type Entry,type Detail} from '../keyboard/history.ts'

function combine(details:Detail[]){
  const total:Metrics={hits:Object.create(null),misses:Object.create(null),confusions:Object.create(null),times:Object.create(null),pairs:Object.create(null)}
  for(const {metrics} of details){
    for(const k of counts) for(const [key,n] of Object.entries(metrics[k])) total[k][key]=(total[k][key]??0)+n
    for(const k of timings) for(const [key,t] of Object.entries(metrics[k])){
      const sum=total[k][key]??={count:0,ms:0}
      sum.count+=t.count
      sum.ms+=t.ms
    }
  }
  return total
}

function soundStats(metrics:Metrics,sound:string){
  const attached='+'+sound
  const hits=(metrics.hits[sound]??0)+(metrics.hits[attached]??0)
  const misses=(metrics.misses[sound]??0)+(metrics.misses[attached]??0)
  const a=metrics.times[sound],b=metrics.times[attached]
  const count=(a?.count??0)+(b?.count??0)
  const time=count?`${Math.round(((a?.ms??0)+(b?.ms??0))/count)} ms`:'—'
  const total=hits+misses
  const rate=total?misses/total:0
  return {hits,misses,rate,total,time,label:`${sound} · ${hits} hits · ${misses} misses${total?` · ${Math.round(rate*100)}% missed`:''}${count?` · ${time} avg`:''}`}
}

type DashboardProps={entries:Entry[],onPractice:(sound:string)=>void}
const glyphs=Array.from(letters.values())

function masteryStats(metrics:Metrics){
  const errors=new Map<string,Map<string,number>>()
  for(const [pair,n] of Object.entries(metrics.confusions)){
    const [target,typed]=pair.replaceAll('+','').split(' → ')
    if(!typed||!n) continue
    const mistakes=errors.get(target)??new Map<string,number>()
    mistakes.set(typed,(mistakes.get(typed)??0)+n)
    errors.set(target,mistakes)
  }
  return glyphs.map(glyph=>{
    const {sound}=glyph
    const {hits,total,time}=soundStats(metrics,sound)
    const pct=total?100*hits/total:0
    const accuracy=total?`${+pct.toFixed(1)}%`:'—'
    const level=total<5?'Insufficient':pct>=95?'Strong':pct>=80?'Learning':'Weak'
    const [top]=Array.from(errors.get(sound)??[]).sort((a,b)=>b[1]-a[1])
    const confusion=top?`${top[0]} · ${top[1]}×`:'—'
    return {glyph,sound,key:keyFor(sound),level,accuracy,total,time,confusion}
  })
}

export function Mastery({entries,onPractice}:DashboardProps){
  const metrics=useMemo(()=>combine(entries.flatMap(e=>e.detail?[e.detail]:[])),[entries])
  return <MasteryPanel metrics={metrics} onPractice={onPractice}/>
}

function MasteryPanel({metrics,onPractice}:{metrics:Metrics,onPractice:DashboardProps['onPractice']}){
  const items=useMemo(()=>masteryStats(metrics),[metrics])
  const [active,select]=useState(0)
  const [preview,previewAt]=useState<number|null>(null)
  const current=items[preview??active]
  function choose(i:number){select(i);previewAt(null)}
  return <section className="record-panel mastery" aria-label="Glyph mastery">
    <div className="row"><h2>Glyph mastery</h2><div className="spacer"/>
      <small>{items.filter(item=>item.level==='Strong').length} of {items.length} strong</small>
    </div>
    <div className="mastery-grid" role="group" aria-label="Select a glyph with the arrow keys" onPointerLeave={()=>previewAt(null)}>
      {items.map(({glyph,sound,key,level,accuracy,total,time,confusion},i)=><button type="button" key={sound}
        data-level={level} aria-pressed={active===i} tabIndex={active===i?0:-1}
        aria-label={`/${sound}/, key ${key}, ${level}, accuracy ${accuracy}, ${total} attempts, average response ${time}, most confused with ${confusion}`}
        onPointerEnter={e=>{if(e.pointerType==='mouse') previewAt(i)}} onFocus={()=>choose(i)} onClick={()=>choose(i)}
        onKeyDown={e=>{
          const grid=e.currentTarget.parentElement!
          const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
          const moves:Record<string,number>={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-columns,ArrowDown:i+columns,Home:0,End:items.length-1}
          if(!(e.key in moves)) return
          e.preventDefault()
          grid.querySelectorAll('button')[moves[e.key]]?.focus()
        }}>
        <svg aria-hidden="true" viewBox="-48 -48 96 96" fill="none" stroke="currentColor" strokeWidth={levelI.stroke} strokeLinejoin="round" strokeLinecap="round">
          <path d={glyphPath(glyph,levelI.widthPercent/100)}/>
          {glyph.dot&&<circle r={levelI.dot} fill="currentColor" stroke="none"/>}
        </svg>
        <span>{sound}</span>
      </button>)}
    </div>
    <div className="mastery-info">
      <div><small>/{current.sound}/ · Key <kbd>{current.key}</kbd></small><b data-level={current.level}>{current.level}</b></div>
      <div><small>Accuracy</small><b>{current.accuracy}</b></div>
      <div><small>Attempts</small><b>{current.total}</b></div>
      <div><small>Avg. response</small><b>{current.time}</b></div>
      <div><small>Confused with</small><b>{current.confusion}</b></div>
      <button type="button" className="mastery-start" onFocus={()=>previewAt(null)} onClick={()=>onPractice(items[active].sound)}>Practice /{items[active].sound}/ →</button>
    </div>
    <div className="row mastery-legend">
      <small data-level="Strong">Strong ≥95%</small><small data-level="Learning">Learning ≥80%</small>
      <small data-level="Weak">Weak &lt;80%</small><small data-level="Insufficient">Under 5 attempts</small>
      <div className="spacer"/><small>Select a glyph to practice. Includes attached vowels.</small>
    </div>
  </section>
}

const layout=[...rows,[{key:'Space',sound:'Space'}]]
export function Heatmap({metrics}:{metrics:Metrics}){
  const [selected,select]=useState('')
  const stats=(sound:string)=>soundStats(metrics,sound)
  return <div className="sound-map">
    <div className="row"><h2>Sound accuracy</h2><div className="spacer"/><small>Dim: unplayed · Red: higher miss rate</small></div>
    {layout.map((row,i)=><div className="sound-row" key={i}>
      {row.map(({key,sound})=>{
        if(!sound) return <span key={key}/>
        const {rate,total,label}=stats(sound)
        return <button type="button" key={key} aria-label={label} title={label} aria-pressed={selected===sound}
          data-played={total>0} style={{backgroundColor:total?`rgb(${Math.round(35+150*Math.sqrt(rate))} 32 32)`:undefined}}
          onClick={()=>select(sound)}>{sound}{sound!=='Space'&&<small>{key.toUpperCase()}</small>}</button>
      })}
    </div>)}
    <small aria-live="polite">{selected?stats(selected).label:'Select a sound for details. Vowels include attached forms.'}</small>
  </div>
}

export function Analytics({metrics}:{metrics:Metrics}){
  function frequent(map:Record<string,number>){
    return Object.entries(map).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).map(([key,n])=>[key,`${n}×`])
  }
  function slow(map:Metrics['times']){
    return Object.entries(map).filter(([,t])=>t.count>=2).map(([key,t])=>({key,avg:Math.round(t.ms/t.count),n:t.count}))
      .sort((a,b)=>b.avg-a.avg).map(t=>[t.key,`${t.avg} ms · ${t.n}×`])
  }
  function list(title:string,items:string[][]){
    return <div><h3>{title}</h3>{items.length?items.slice(0,4).map(([key,value])=>
      <div className="row" key={key}>{key}<div className="spacer"/><small>{value}</small></div>):<small>None yet</small>}</div>
  }
  return <section className="record-panel">
    <Heatmap metrics={metrics}/>
    <div className="sound-lists">
      {list('Most missed',frequent(metrics.misses))}{list('Confusions',frequent(metrics.confusions))}
      {list('Slow sounds',slow(metrics.times))}{list('Slow pairs',slow(metrics.pairs))}
    </div>
    <small>+ marks attached vowels. Times are averages with at least two samples.</small>
  </section>
}

const measures={accuracy:'Accuracy',wpm:'WPM',ppm:'Phonemes/min'}
function Trends({entries}:{entries:Entry[]}){
  const [metric,setMetric]=useState<keyof typeof measures>('accuracy')
  const [selected,select]=useState<number|null>(null)
  const recent=entries.slice(0,30).reverse()
  const index=Math.min(selected??recent.length-1,recent.length-1)
  const round=recent[index]
  const values=recent.map(e=>e[metric])
  const peak=Math.max(...values)
  const scale=metric==='accuracy'?100:peak||1
  const unit=metric==='accuracy'?'%':''
  const average=(nums:number[])=>nums.reduce((a,b)=>a+b,0)/nums.length
  const n=Math.min(5,Math.floor(values.length/2))
  const diff=n?Math.round(10*(average(values.slice(-n))-average(values.slice(-2*n,-n))))/10:0
  const avg=+average(values).toFixed(1)
  const x=(i:number)=>100*(i+.5)/values.length
  const y=(value:number)=>100*(1-value/scale)
  const points=values.map((v,i)=>`${x(i)},${y(v)}`).join(' ')
  return <section className="record-panel record-trends">
    <div className="row"><h2>Trends</h2><small>Last {recent.length} {recent.length===1?'round':'rounds'}</small><div className="spacer"/>
      <div className="row record-switch" role="group" aria-label="Trend metric">
        {(['accuracy','wpm','ppm'] as const).map(k=><button type="button" key={k} aria-pressed={metric===k} onClick={()=>setMetric(k)}>{measures[k]}</button>)}
      </div>
    </div>
    <div className="row record-summary">
      <b>{values.at(-1)}{unit}</b><small>Latest {measures[metric].toLowerCase()}</small><div className="spacer"/>
      <small>Average <b>{avg}{unit}</b></small><small>Best <b>{peak}{unit}</b></small>
    </div>
    <div className="record-chart" role="group" aria-label={`${measures[metric]}, oldest to newest`} onMouseLeave={()=>select(null)}>
      <svg key={metric} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points={`${x(0)},100 ${points} ${x(values.length-1)},100`} fill="white" opacity=".045"/>
        <polyline points={points} fill="none" stroke="white" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
      </svg>
      {recent.map((e,i)=><button type="button" key={i} data-active={index===i}
        aria-label={`${new Date(e.date).toLocaleString()}, ${e.mode} ${e.round}, ${values[i]}${unit}`}
        onMouseEnter={()=>select(i)} onFocus={()=>select(i)} onClick={()=>select(i)} onBlur={()=>select(null)}>
        <i style={{top:`${y(values[i])}%`}}/>
      </button>)}
    </div>
    <div className="row record-caption"><small>{new Date(round.date).toLocaleString()} · {round.mode} {round.round} · <b>{values[index]}{unit}</b></small><div className="spacer"/>
      {n>0?<small>Last {n} vs previous {n}: <b data-down={diff<0}>{diff>0?'+':''}{diff}{unit?' pp':''}</b></small>:<small>One more round unlocks comparisons.</small>}
    </div>
  </section>
}

function duration(ms:number){
  const seconds=Math.round(ms/1000)
  return `${Math.floor(seconds/60)}m ${seconds%60}s`
}

export function Records({entries,onPractice}:DashboardProps){
  const [mode,setMode]=useState('')
  const [limit,setLimit]=useState(20)
  const all=useMemo(()=>normalize(entries),[entries])
  const modes=[...new Set(all.map(e=>e.mode))].sort()
  const filter=modes.includes(mode)?mode:''
  const rounds=useMemo(()=>all.filter(e=>!filter||e.mode===filter),[all,filter])
  const details=useMemo(()=>rounds.flatMap(e=>e.detail?[e.detail]:[]),[rounds])
  const metrics=useMemo(()=>combine(details),[details])
  const sum=(key:'words'|'ms'|'errors'|'inputs')=>details.reduce((n,d)=>n+d[key],0)
  return <article className="records">
    <div className="row record-heading"><div><h1>Practice records</h1>
      <small>Saved in this browser only. No typed text is stored.</small></div><div className="spacer"/>
      <button type="button" disabled={!all.length} onClick={()=>downloadHistory(all)}>Export all · JSON ↓</button></div>
    {!all.length?<section className="record-panel record-empty">
      <h2>No recorded rounds yet</h2>
      <p>Choose a glyph below and finish a round with recording on. Your accuracy, speed and round history will appear here.</p>
    </section>:<>
      <div className="row record-switch" role="group" aria-label="Filter by mode">{['',...modes].map(m=><button type="button" key={m} aria-pressed={filter===m}
        onClick={()=>{setMode(m);setLimit(20)}}>{m||'All modes'}</button>)}</div>
      <div className="record-totals">
        <div><b>{rounds.length}</b>Rounds</div>
        <div><b>{details.length?duration(sum('ms')):'—'}</b>Practice time</div>
        <div><b>{details.length?sum('words'):'—'}</b>Words</div>
        <div><b>{details.length?sum('inputs'):'—'}</b>Inputs</div>
        <div><b>{details.length?sum('errors'):'—'}</b>Errors</div>
      </div>
      {details.length!==rounds.length&&<small>Time, words, inputs, errors and sound data cover {details.length} of {rounds.length} rounds. Older results still count toward trends.</small>}
      <Trends entries={rounds}/>
    </>}
    <MasteryPanel metrics={metrics} onPractice={onPractice}/>
    {!!details.length&&<Analytics metrics={metrics}/>}
    {!!rounds.length&&<section className="record-panel record-history">
      <div className="row"><h2>History</h2><div className="spacer"/><small>Newest first · {Math.min(limit,rounds.length)} of {rounds.length}</small></div>
      <div>{rounds.slice(0,limit).map(({date,mode,round,accuracy,wpm,ppm,detail:d},i)=>
        <div className="record-item" key={`${date}-${i}`}>
          <div><b>{mode} {round}</b><small>{new Date(date).toLocaleString()}</small></div>
          <div className="record-scores"><b>{accuracy}%</b><span>{wpm} WPM</span><span>{ppm} PPM</span></div>
          {d&&<details><summary>{d.rank} · {d.score} pts</summary>
            <p>{duration(d.ms)} · {d.words} words · {d.perfect} perfect · {d.errors} errors · {d.inputs} inputs · Best streak {d.best}</p>
            <small>Transcription {d.transcription?'on':'off'} · Guide {d.guide?'on':'off'}{d.achievements.length?` · ${d.achievements.join(' · ')}`:''}</small>
          </details>}
        </div>)}</div>
      {limit<rounds.length&&<button type="button" onClick={()=>setLimit(limit+20)}>Show more · {rounds.length-limit} remaining</button>}
    </section>}
  </article>
}
