import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'

export const layouts=['Full','Focus','Zen'] as const
const defaults={layout:'Full' as typeof layouts[number],latin:true,guide:true,meaning:true,adaptive:true,stats:true,audio:true,record:true,phonetics:false,motion:true,optimized:false}
export type Preferences=typeof defaults
const key='mirav.preferences.v1'
function load(){
  const prefs={...defaults}
  try{
    prefs.audio=localStorage.getItem('level-I.practice.audio')!=='off'
    prefs.record=localStorage.getItem('level-I.practice.record')!=='off'
    const values=JSON.parse(localStorage.getItem(key)??'{}')
    for(const k of Object.keys(defaults) as (keyof Preferences)[]){
      if(k==='layout'){
        if(layouts.includes(values.layout)) prefs.layout=values.layout
      }else if(typeof values[k]==='boolean') prefs[k]=values[k]
    }
  }catch{ /* Storage may be disabled. */ }
  return prefs
}
const Context=createContext<{prefs:Preferences,update:(patch:Partial<Preferences>)=>void,saved:boolean}|null>(null)
export function usePreferences(){
  const value=useContext(Context)
  if(!value) throw Error('Preferences provider missing')
  return value
}
export function PreferencesProvider({children}:{children:ReactNode}){
  const [prefs,setPrefs]=useState(load)
  const [saved,setSaved]=useState(true)
  useEffect(()=>{
    document.documentElement.dataset.motion=String(prefs.motion)
    try{localStorage.setItem(key,JSON.stringify(prefs));setSaved(true)}catch{setSaved(false)}
  },[prefs])
  function update(patch:Partial<Preferences>){setPrefs(prev=>({...prev,...patch}))}
  return <Context.Provider value={{prefs,update,saved}}>{children}</Context.Provider>
}
