/// <reference types="vite/client" />
import {useEffect,useRef} from 'react'
import grammar from '../../language/grammar.md?raw'
import writing from '../../language/writing.md?raw'

// Keep the source documents and their illustrations available in production builds.
const images=import.meta.glob('../../reference/**/*.png',{eager:true,query:'?url',import:'default'}) as Record<string,string>
function inline(line:string){
  return line.split(/(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*)/g).map((part,i)=>{
    const link=part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if(link){
      const url=images['../'+link[2]]
      return url?<a key={i} href={url} target="_blank" rel="noreferrer">{link[1]} ↗</a>:link[1]
    }
    if(part.startsWith('**')) return <b key={i}>{part.slice(2,-2)}</b>
    if(part.startsWith('`')) return <code key={i}>{part.slice(1,-1)}</code>
    return part
  })
}
export function Reference({name,close}:{name:'Grammar'|'Writing',close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{dialog.current?.showModal()},[])
  const blocks=(name==='Grammar'?grammar:writing).trim().split(/\n\n+/)
  return <dialog ref={dialog} className="manual" aria-label={name} onClose={close}>
    <div className="row"><h2>{name}</h2><div className="spacer"/><button onClick={()=>dialog.current?.close()}>Close ×</button></div>
    {blocks.map((block,i)=>{
      if(block.startsWith('#')) return <h3 key={i}>{inline(block.replace(/^#+ /,''))}</h3>
      if(block.startsWith('```')) return <pre key={i}>{block.split('\n').slice(1,-1).join('\n')}</pre>
      if(block.startsWith('|')) return <div className="scroll-table" key={i}><table><tbody>{block.split('\n').filter((_,j)=>j!==1).map((line,j)=><tr key={j}>{line.slice(1,-1).split('|').map((cell,k)=><td key={k}>{inline(cell.trim())}</td>)}</tr>)}</tbody></table></div>
      return <p key={i}>{inline(block)}</p>
    })}
  </dialog>
}
