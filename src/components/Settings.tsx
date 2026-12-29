import {useRef,useState} from 'react'
import {downloadHistory,parseBackup,type Entry} from '../keyboard/history.ts'
import {layouts,usePreferences,type Preferences} from '../preferences.tsx'
import {feedback} from './effects.ts'

type Toggle=[Exclude<keyof Preferences,'layout'>,string,string]
const groups:[string,Toggle[]][]=[
  ['Appearance',[
    ['motion','Motion','Animate the script, score and transitions. Your system’s reduced-motion setting takes priority.'],
    ['stats','Live statistics','Show score, combo, accuracy and word count while practicing.']
  ]],
  ['Sound',[
    ['audio','Practice sounds','Play short cues for each key, mistake, bonus and completed round.']
  ]],
  ['Keyboard',[
    ['optimized','Optimized keyboard in Writer','Type with WASD Stable instead of transcription. Practice always uses WASD Stable.'],
    ['guide','Practice keyboard','Show the clickable keyboard in Full layout.'],
    ['phonetics','Phonetic labels','Show the sound alongside each glyph on the virtual keyboard.']
  ]],
  ['Practice',[
    ['latin','Transcription','Show the sounds of the current line in Full and Focus.'],
    ['meaning','English meanings','Display translations in Full layout.'],
    ['adaptive','Adaptive drills','Mix difficult sounds and transitions into regular rounds. Always on in Weaknesses.'],
    ['record','Record rounds','Keep finished rounds and performance data in this browser. No typed text is saved.']
  ]]
]
type DataProps={entries:Entry[],replace:(entries:Entry[])=>void}
const rounds=(n:number)=>`${n} ${n===1?'round':'rounds'}`

function DataManagement({entries,replace}:DataProps){
  const input=useRef<HTMLInputElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const [backup,setBackup]=useState<Entry[]>([])
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  function confirm(next:Entry[]){
    setMessage('');setBackup(next);dialog.current?.showModal()
  }
  async function read(file:File){
    setBusy(true)
    try{confirm(parseBackup(await file.text()))}
    catch{setMessage('Choose a valid, nonempty Mirav practice JSON backup. No records were changed.')}
    finally{setBusy(false)}
  }
  function apply(){
    dialog.current?.close()
    try{
      replace(backup)
      setMessage(backup.length?`Restored ${rounds(backup.length)}.`:'Records cleared. Practice starts at Learn, stage 1.')
    }catch{setMessage('Could not update browser storage. Check site permissions and available space.')}
  }
  return <section className="data-tools">
    <h2>Data management</h2>
    <p>{rounds(entries.length)} in this browser. Export a JSON backup before replacing or resetting your records.</p>
    <div className="row">
      <button disabled={!entries.length} onClick={()=>downloadHistory(entries)}>Export records</button>
      <input hidden ref={input} type="file" accept=".json,application/json" onChange={e=>{
        const file=e.currentTarget.files?.[0]
        e.currentTarget.value=''
        if(file) void read(file)
      }}/>
      <button disabled={busy} onClick={()=>input.current?.click()}>Import records</button>
      <button className="danger" disabled={busy} onClick={()=>confirm([])}>Reset records</button>
    </div>
    <p role="status">{message}</p>
    <dialog ref={dialog} aria-labelledby="data-heading" onClose={()=>setBackup([])}>
      <h3 id="data-heading">{backup.length?'Replace practice records?':'Reset practice records?'}</h3>
      <p>{backup.length?`Replace your ${rounds(entries.length)} with ${rounds(backup.length)} from the backup. This does not merge records.`:
        `Permanently delete ${rounds(entries.length)}, including scores, mastery and adaptive history, and return to Learn, stage 1.`}</p>
      <p>This also ends any unfinished drill. Your Writer draft, settings and keyboard stay intact.</p>
      <div className="row">
        <button autoFocus onClick={()=>dialog.current?.close()}>Cancel</button>
        <button className="danger" onClick={apply}>{backup.length?'Replace records':'Delete all records'}</button>
      </div>
    </dialog>
  </section>
}

export function Settings(props:DataProps){
  const {prefs,update,saved}=usePreferences()
  const [blocked,setBlocked]=useState(false)
  async function preview(){setBlocked(!await feedback('finish'))}
  return <main className="preferences">
    <h1>Settings</h1><p>{saved?'Preferences are saved in this browser.':'Storage unavailable. Changes apply only in this tab.'}</p>
    <section><h2>Practice layout</h2><div className="layouts">
      {layouts.map((layout,i)=><button key={layout} aria-pressed={prefs.layout===layout} onClick={()=>update({layout})}>
        <b>{layout}</b><span>{['Script, guides and live feedback','Script and essential stats','Just the script and feedback'][i]}</span>
      </button>)}
    </div></section>
    {groups.map(([title,items])=><section key={title}><h2>{title}</h2>
      {items.map(([key,label,help])=><div className="pref-row" key={key}>
        <div><b>{label}</b><p id={'help-'+key}>{help}</p></div>
        {key==='audio'&&prefs.audio&&<button onClick={preview}>Test sound</button>}
        <button role="switch" aria-checked={prefs[key]} aria-label={label} aria-describedby={'help-'+key} onClick={()=>{
          update({[key]:!prefs[key]})
          if(key==='audio'&&!prefs.audio) void preview()
        }}/>
      </div>)}
      {title==='Sound'&&blocked&&prefs.audio&&<p role="alert">Allow sound in your browser and try again.</p>}
    </section>)}
    <DataManagement {...props}/>
  </main>
}
