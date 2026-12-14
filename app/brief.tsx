'use client'
import {useState,useEffect,useRef} from 'react'
import {Pencil,Megaphone,Clock3,ShieldCheck,ChevronDown,Route,CalendarDays,Award} from 'lucide-react'

function Shift(){
 const [now,tick]=useState(0)
 useEffect(()=>{
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
  function refresh(){const [h,m]=clock.format(new Date()).split(':').map(Number);tick(h*60+m)}
  refresh()
  const t=setInterval(refresh,10000)
  return ()=>clearInterval(t)
 },[])
 const [title,range,until,start,end]=now<360||now>=1350?['On-call','22:30 – 06:00','First shift',1350,1800] as const:
 now<840?['First shift','06:00 – 14:30','Second shift',360,840] as const:
 now<870?['Shift overlap','14:00 – 14:30','First shift ends',840,870] as const:
 ['Second shift','14:00 – 22:30','On-call',840,1350] as const
 const left=end-(now<360?now+1440:now)
 return <article className="shiftCard"><h3><Clock3/>Current shift</h3><b>{title}</b><span>{range} CT</span>
 <div className="shiftLine"><i style={{width:(1-left/(end-start))*100+'%'}}/></div>
 <div className="shiftCountdown"><div>{until} in</div><strong>{Math.floor(left/60)>0?Math.floor(left/60)+'h ':''}{left%60}m</strong></div></article>
}
import {labels,type Section,type Notice,type defaults} from './notices'

function Editor({section,initial,finish}:{section:Section,initial:Notice,finish:(notice?:Notice)=>void}){
 const modal=useRef<HTMLDialogElement>(null)
 const [draft,set]=useState(initial),[busy,save]=useState(false),[error,warn]=useState('')
 useEffect(()=>{const el=modal.current!;el.showModal();return()=>el.close()},[])
 const primary=section==='bulletin'||section==='safety'
 async function publish(e:React.FormEvent){
  e.preventDefault()
  if(busy)return
  save(true);warn('')
  try{
   const response=await fetch('/api/notices',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({section,...draft})})
   if(response.ok){finish(await response.json());return}
   warn(response.status===409?'This section changed elsewhere. Copy your text, cancel, then refresh before editing again.':response.status===403?'Sign in as a supervisor or canPublish to publish.':'Could not publish. Check the fields and try again.')
  }catch{warn('Connection lost. Check the homepage before retrying.')}finally{save(false)}
 }
 return <dialog ref={modal} className="noticeEdit" aria-labelledby="editHeading" onCancel={e=>{e.preventDefault();if(!busy)finish()}}>
 <form onSubmit={publish}><h2 id="editHeading">Edit {labels[section]}</h2>
 <p>Anyone with the site link can read this. Keep private details out of public notices.</p>
 {primary&&<label>Headline<input required maxLength={80} value={draft.title} onChange={e=>set({...draft,title:e.target.value})}/></label>}
 <label>Message<textarea rows={6} required={primary} maxLength={1500} value={draft.message} onChange={e=>set({...draft,message:e.target.value})}/></label>
 {section==='bulletin'&&<label>Example (optional)<textarea rows={3} maxLength={350} value={draft.extra} onChange={e=>set({...draft,extra:e.target.value})}/></label>}
 {!primary&&<p>Leave the message blank to clear this section.</p>}
 {error&&<p role="alert">{error}</p>}
 <div><button type="button" disabled={busy} onClick={()=>finish()}>Cancel</button><button disabled={busy||(primary&&(!draft.title.trim()||!draft.message.trim()))} type="submit">{busy?'Publishing…':'Publish to homepage'}</button></div>
 </form></dialog>
}

export default function Brief({canPublish}:{canPublish:boolean}){
 const [items,update]=useState<typeof defaults|null>(null),[failed,fail]=useState(false)
 const [editing,edit]=useState<Section|null>(null),[status,say]=useState('')
 useEffect(()=>{
  if(editing&&canPublish)return
  let request:AbortController|undefined
  async function load(){
   request?.abort()
   const controller=request=new AbortController()
   try{
    const response=await fetch('/api/notices',{cache:'no-store',signal:controller.signal})
    if(!response.ok)throw Error()
    const result=await response.json() as typeof defaults
    if(!controller.signal.aborted){update(result);fail(false)}
   }catch{if(!controller.signal.aborted)fail(true)}
  }
  load()
  const id=setInterval(load,60000)
  window.addEventListener('focus',load)
  return()=>{request?.abort();clearInterval(id);window.removeEventListener('focus',load)}
 },[editing,canPublish])
 const control=(key:Section)=>canPublish&&items?<button className="editNotice" aria-label={'Edit '+labels[key]} onClick={()=>{say('');edit(key)}}><Pencil/>Edit</button>:null
 const card=(key:'bulletin'|'safety')=>{
  const item=items?.[key]
  return <article><h3>{key==='bulletin'?<Megaphone/>:<ShieldCheck/>}{labels[key]}{control(key)}</h3>
  {item?<><b>{item.title}</b><p>{item.message}</p>{item.extra&&<details key={item.revision}><summary>See example <ChevronDown/></summary><p>{item.extra}</p></details>}</>:<p>{failed?'Notice unavailable.':'Loading…'}</p>}</article>
 }
 return <section className="rspBrief" aria-label="Patrol updates">
 {canPublish&&editing&&items&&<Editor section={editing} initial={items[editing]} finish={notice=>{
  if(notice){update({...items,[editing]:notice});say(labels[editing]+' published.')}
  edit(null)
 }}/>}
 {failed&&<p role="alert">Couldn’t refresh the notices. Check your connection. Updates retry automatically.</p>}
 {canPublish&&status&&<p role="status">{status}</p>}
 <div className="briefGrid">{card('bulletin')}<Shift/>{card('safety')}</div>
 <div className="briefMore">
 <details><summary><Route/>Patrol coverage<ChevronDown/></summary><p><strong>Region 3 · Middle Tennessee</strong><br/>I-24, I-40, I-65 and I-840</p><p><strong>Region 4 · West Tennessee</strong><br/>I-40 and I-269</p></details>
 {(['events','recognition'] as const).map(key=><details key={key}><summary>{key==='events'?<CalendarDays/>:<Award/>}{labels[key]}<ChevronDown/></summary>
 <p>{items?(items[key].message||'No updates posted.'):(failed?'Update unavailable.':'Loading…')}</p>{control(key)}</details>)}
 </div>
 <div className="briefMotto">Get there safe. <span>Do the job safe.</span> Go home safe.</div>
 </section>
}
