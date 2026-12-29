type Bridge={exportRecords:(json:string)=>void,haptic:(correct:boolean)=>void}
declare global {
  interface Window { MiravPhone?:Bridge }
}

export function haptic(correct:boolean){
  if(window.MiravPhone) window.MiravPhone.haptic(correct)
  else navigator.vibrate?.(correct?12:40)
}

export async function exportFile(json:string){
  const phone=window.MiravPhone
  if(phone){
    return new Promise<void>((resolve,reject)=>{
      window.addEventListener('mirav-export',event=>{
        if((event as CustomEvent<boolean>).detail) resolve()
        else reject(new Error('Export canceled'))
      },{once:true})
      phone.exportRecords(json)
    })
  }
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
  link.download='mirav-phone.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
