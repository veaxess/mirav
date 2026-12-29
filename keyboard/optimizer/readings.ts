import {parse} from '../../src/renderer/renderer.ts'

export function readingLines(grammar:string){
  const section=grammar.split('## Reading and reasoning')[1].split('## Moving from the draft')[0]
  const lines=section.split('\n').filter(l=>l.startsWith('| ')).map(l=>l.match(/`([^`]+[.?!])`/)?.[1]??l.match(/^\| [AB] \| ([^|]+[.?!]) \|/)?.[1]).filter((l):l is string=>!!l)
  return [...new Set(lines)]
}

export function readingPairs(lines:string[],mapping:Record<string,string>){
  const caps=new Map(Object.entries(mapping).map(([key,sound])=>[sound,key.toUpperCase()]))
  const pairs:string[]=[]
  for(const line of lines){
    let last:string|undefined
    for(const token of parse(line).tokens){
      const key=token==='|'||token==='/'?undefined:caps.get(token)
      if(last&&key) pairs.push(`${last} → ${key}`)
      last=key
    }
  }
  return pairs
}
