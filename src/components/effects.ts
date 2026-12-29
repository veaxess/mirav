// Short, locally synthesized UI cues. Frequencies sweep from start to end in Hz.
const cues={
  hit:    [900,430,.075,.18],
  miss:   [310,145,.16,.30],
  word:   [620,1120,.14,.22],
  combo:  [410,1450,.20,.22],
  finish: [320,1280,.38,.24]
} as const
export type Cue=keyof typeof cues
let audio:AudioContext|undefined
let latest=0

export function muteEffects(){
  latest++
  if(audio) void audio.close().catch(()=>{})
  audio=undefined
}

export async function feedback(kind:Cue):Promise<boolean>{
  const id=++latest
  try{
    if(!audio||audio.state==='closed') audio=new AudioContext({latencyHint:'interactive'})
    const ctx=audio
    const running=()=>ctx.state==='running'
    if(!running()){
      // A blocked browser may leave resume pending indefinitely. Don't queue stale clicks.
      let timer:number|undefined
      try{
        await Promise.race([ctx.resume(),new Promise<void>(resolve=>{timer=window.setTimeout(resolve,1000)})])
      }finally{window.clearTimeout(timer)}
      if(id!==latest) return true
      if(!running()) return false
    }
    const t=ctx.currentTime
    const [from,to,length,peak]=cues[kind]
    const tone=ctx.createOscillator(),gain=ctx.createGain()
    tone.type=kind==='miss'||kind==='hit'?'triangle':'sine'
    tone.frequency.setValueAtTime(from,t)
    tone.frequency.exponentialRampToValueAtTime(to,t+length)
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(peak,t+.004)
    gain.gain.linearRampToValueAtTime(peak*.55,t+length*.35)
    gain.gain.exponentialRampToValueAtTime(.0001,t+length)
    tone.connect(gain).connect(ctx.destination)
    tone.start(t);tone.stop(t+length)
    return true
  }catch{return id!==latest}
}
