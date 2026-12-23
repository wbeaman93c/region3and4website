import React,{useState,useEffect} from 'react'
import {Truck,Plus,Printer,ChevronRight,Save,Check,AlertTriangle} from 'lucide-react'
import {groups,list,choices,disposition,valid,timeCT} from './truckChecks'
import './truckInspection.css'
const blank=()=>({id:'',version:0,region:'',truck:'',inspected:new Date().toLocaleString('sv-SE',{timeZone:'America/Chicago'}).slice(0,16).replace(' ','T'),kind:choices[0],shift:'First',location:'',miles:'',operator:'',answers:{},notes:'',result:'',removed:'',backup:''})
async function call(action:string,data:any={}){
 const body=JSON.stringify({...data,action})
 if(new Blob([body]).size>20480)throw Error('Reduce the length of the notes to save this inspection.')
 const r=await fetch('/api/equipment',{method:'POST',headers:{'Content-Type':'application/json'},body,cache:'no-store'})
 if(!r.ok)throw Error(r.status===403?'Supervisor sign-in required.':r.status===409?'Draft changed in another window. Reopen it from history.':'Unable to save or load. Check the form and try again.')
 return r.json()
}
const dateLabel=(s:string)=>s.replace('T',' ')+' CT'
const label=(a:any,c:any)=>a.s==='na'?'N/A':a.s==='ok'?'Pass':c.min&&a.n<c.min?'Short '+(c.min-a.n):'Issue'
function Report({record:r,back}:any){
 const d=r.body
 return <section className="panel sheet">
 <div className="eqrow controls"><button onClick={back}>Back to history</button><button className="eqsave" onClick={()=>window.print()}><Printer/>Print / Save PDF</button></div>
 <p>TN Rural Service Patrol · Region {r.region} · {d.kind}</p><h2>Truck {r.truck} · {r.result}</h2>
 <p>{dateLabel(r.inspected)} · {d.shift} shift · {d.location} · {d.miles} mi</p>
 <p>Inspector {r.inspector} · Operator {d.operator||'Unassigned'} · Saved {timeCT(r.updated)}</p>
 <p>Record {r.id} · {d.issues} flagged</p>
 {d.notes&&<p><b>Findings and corrective action</b><br/>{d.notes}</p>}
 {r.result===disposition[3]&&<p>Removed {dateLabel(d.removed)} · Backup {d.backup}</p>}
 {d.groups.map((g:any)=><div key={g.title}><h3>{g.title} · {g.ref}</h3>{g.items.map((c:any)=>{
 const a=d.answers[c.id]
 return <div className={'checkline '+a.s} key={c.id}><span>{c.name}{c.min>0&&a.s!=='na'?' · '+a.n+' of '+c.min:''}{a.note&&<em>{a.note}</em>}</span><b>{label(a,c)}</b></div>
 })}</div>)}</section>
}
export default function TruckInspections(){
 const [rows,setRows]=useState<any[]>([]),[uid,user]=useState(''),[mode,view]=useState('history'),[d,set]=useState<any>(blank),[page,step]=useState(0),[busy,wait]=useState(false),[error,err]=useState(''),[region,filter]=useState(''),[query,search]=useState(''),[record,read]=useState<any>(),[dirty,mark]=useState(false),[notice,tell]=useState('')
 const patch=(o:any)=>{set((v:any)=>({...v,...o}));mark(true);tell('');err('')}
 const complete=(c:any)=>{const a=d.answers[c.id];return valid(c,a)&&(a.s!=='issue'||a.note.trim())}
 const done=list.filter(complete).length,flagged=list.filter(c=>d.answers[c.id]?.s==='issue')
 const go=(n:number)=>{step(n);window.scrollTo(0,0)}
 async function act(fn:any){
  wait(true);err('');tell('')
  try{await fn()}catch(e:any){err(e.message||'Please check your connection.')}finally{wait(false)}
 }
 const history=()=>act(async()=>{const data=await call('inspections');setRows(data.rows);user(data.uid);view('history');mark(false)})
 useEffect(()=>{history()},[])
 useEffect(()=>{if(!dirty)return;const ask=(e:any)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',ask);return()=>window.removeEventListener('beforeunload',ask)},[dirty])
 function open(id:string){act(async()=>{
  const r=await call('inspectionRead',{id})
  if(r.result==='Draft'){
   const {groups:old,issues,...fields}=r.body
   set({...fields,region:r.region,truck:r.truck,inspected:r.inspected,id,version:r.version});view('edit');go(0)
  }else{read(r);view('read');go(0)}
  mark(false)
 })}
 const problem=()=>{
  if(!d.region||!/^\d{1,16}$/.test(d.truck)||!d.inspected)return 'Select a region and enter the truck number, date and time.'
  if(!d.location.trim()||!/^\d{1,8}$/.test(d.miles))return 'Enter the inspection location and whole odometer miles.'
  if(done!==list.length)return 'Finish all checks and describe each issue.'
  if(!d.result||flagged.length&&d.result===disposition[0])return 'Select a final disposition.'
  if(flagged.length&&!d.notes.trim())return 'Record the action taken or follow-up plan.'
  if(d.result===disposition[3]&&(!d.removed||!d.backup.trim()))return 'Enter the removal time and backup plan.'
  return ''
 }
 function save(final:boolean){act(async()=>{
  if(!d.region||!/^\d{1,16}$/.test(d.truck)||!d.inspected){go(0);throw Error('Enter a region, truck number and date/time to save.')}
  if(final&&problem())throw Error(problem())
  const result=await call(final?'inspectionFinish':'inspectionDraft',d)
  mark(false);set({...d,...result})
  if(final){view('history');setRows([]);filter('');search('');tell('Inspection saved.');try{const data=await call('inspectionRead',{id:result.id});read(data);view('read');go(0)}catch{err('Saved. Refresh history to view the report.')}}
  else tell('Draft saved · Resume from inspection history.')
 })}
 function field(key:string,title:string,type='text',max=80){
  return <label>{title}<input type={type} maxLength={max} inputMode={['truck','miles'].includes(key)?'numeric':undefined} value={d[key]} onChange={e=>patch({[key]:e.target.value})}/></label>
 }
 function select(key:string,title:string,options:string[]){return <label>{title}<select value={d[key]} onChange={e=>patch({[key]:e.target.value})}>{options.map(s=><option key={s}>{s}</option>)}</select></label>}
 const visible=rows.filter(r=>(!region||region===r.region)&&r.truck.includes(query.trim()))
 const stage=groups[page-1]
 return <div className="truckinspect">
 {mode==='history'?<section className="panel">
 <div className="eqrow"><h2><Truck/>Truck inspections</h2><button className="eqsave" disabled={!uid||busy} onClick={()=>{set(blank());view('edit');go(0);tell('');err('')}}><Plus/>New inspection</button></div>
 <p>Supervisor checks for Regions 3 and 4 · TDOT A.6, A.7, A.10, A.11 and Attachments F and G.</p>
 <div className="ifilters"><select aria-label="Filter region" value={region} onChange={e=>filter(e.target.value)}><option value="">Both regions</option><option value="3">Region 3</option><option value="4">Region 4</option></select><input aria-label="Find truck" placeholder="Find truck #" value={query} onChange={e=>search(e.target.value)}/><button onClick={history}>Refresh</button></div>
 {visible.map(r=><button disabled={busy} className="savedrow" onClick={()=>open(r.id)} key={r.id}><div>Truck {r.truck} · Region {r.region}<span>{dateLabel(r.inspected)} · {r.inspector}</span></div><b>{r.result==='Draft'?'Resume draft':r.result}</b><ChevronRight/></button>)}
 {!visible.length&&<p>{busy?'Loading…':'No matching inspections.'}</p>}
 </section>:mode==='read'?<Report record={record} back={history}/>:<section className="panel">
 <div className="eqrow"><h2><Truck/>{d.truck?'Truck '+d.truck:'New inspection'}</h2><button disabled={busy} onClick={()=>{if(!dirty||confirm('Discard unsaved changes?'))history()}}>History</button></div>
 <p>Inspector · {uid} &nbsp; / &nbsp; {done} of {list.length} checked &nbsp; / &nbsp; {flagged.length} flagged</p>
 <progress aria-label="Inspection progress" max={list.length} value={done}/>
 <fieldset disabled={busy} className="inspectionForm">
 <select aria-label="Inspection section" value={page} onChange={e=>go(Number(e.target.value))}><option value="0">Truck details</option>{groups.map((g,i)=><option key={g.title} value={i+1}>{i+1}. {g.title} · {g.items.filter(complete).length}/{g.items.length}</option>)}<option value={groups.length+1}>Review and sign off</option></select>
 {page===0?<><p>This supervisor check supplements the operator’s State-approved pre-trip checklist. Save your draft before leaving this tab.</p>
 <div className="eqgrid"><div>Region<div className="eqregions">{['3','4'].map(n=><button key={n} aria-pressed={d.region===n} onClick={()=>patch({region:n})}>Region {n}</button>)}</div></div>
 {field('truck','Truck #','text',16)}{field('inspected','Inspection date and time (CT)','datetime-local')}{field('miles','Odometer (mi)','text',8)}
 {field('location','Location','text',100)}{field('operator','Assigned operator (optional)')}{select('shift','Shift',['First','Second','Other'])}{select('kind','Inspection type',choices)}</div>
 <p>Record actual quantities where shown. Mark any damaged, missing or inoperative item as an issue. Use N/A only for optional or inapplicable equipment.</p></>:stage?<><p>{stage.ref} · {stage.title}</p>
 {stage.items.map(c=>{
 const a=d.answers[c.id]||{s:'',n:null,note:''}
 
 const short=c.min>0&&a.n!==null&&a.n<c.min
 const change=(p:any)=>{const next={...a,...p};if(next.s==='na')next.n=null
 if(next.n!==null&&next.n<c.min)next.s='issue'
 patch({answers:{...d.answers,[c.id]:next},...(next.s==='issue'&&d.result===disposition[0]?{result:''}:{})})}
 return <div key={c.id} className={'inspectitem '+a.s}><div className="eqrow"><div>{c.name}{a.s==="issue"&&stage.title==="Communications"&&<small>A.10 · Notify the State of radio malfunctions. Replace faulty phones within 60 minutes. This form sends no notifications.</small>}{c.mode!=='required'&&<small>{c.mode}</small>}</div>
 <div className="inspectbtns" role="group" aria-label={c.name}>{c.min>0&&<label>Count / {c.min}<input aria-label={'Count '+c.name} type="number" inputMode="numeric" min={0} max={9999} value={a.n??''} onChange={e=>change({n:e.target.value===''?null:Number(e.target.value),s:a.s==='na'?'':a.s})}/></label>}
 {['ok','issue',...(c.mode==='required'?[]:['na'])].map(k=><button key={k} disabled={k==='ok'&&c.min>0&&(short||a.n===null)} aria-pressed={a.s===k} onClick={()=>change({s:k,note:k==='issue'?a.note:''})}>{k==='ok'?'Pass':k==='issue'?'Issue':'N/A'}</button>)}</div></div>
 {a.s==='issue'&&<label>{short?'Short '+(c.min-a.n)+' · ':''}Describe issue<input maxLength={200} value={a.note} onChange={e=>change({note:e.target.value})}/></label>}</div>
 })}</>:<>
 <h3>Review and sign off</h3>
 <p>Region {d.region} · Truck {d.truck} · {dateLabel(d.inspected)} · {d.miles} mi · {d.location}</p>
 {groups.map((g,i)=><button key={g.title} className="savedrow" onClick={()=>go(i+1)}>{g.title}<b>{g.items.filter(complete).length}/{g.items.length}</b><ChevronRight/></button>)}
 {flagged.map(c=><p className="flag" key={c.id}><AlertTriangle/> {c.name} · {d.answers[c.id].note}</p>)}
 <label>Disposition<select value={d.result} onChange={e=>patch({result:e.target.value})}><option value="">Select disposition</option>{disposition.map((v,i)=><option disabled={i===0&&!!flagged.length} key={v}>{v}</option>)}</select></label>
 {d.result===disposition[3]&&<><p className="flag">A.6(c) requires a fully equipped backup of the same type within 60 minutes of removal.</p>{field('removed','Removed from service (CT)','datetime-local')}{field('backup','Backup unit and time or arrangements','text',120)}</>}
 <label>Findings and corrective action{!flagged.length?' (optional)':''}<textarea maxLength={2400} value={d.notes} onChange={e=>patch({notes:e.target.value})}/></label>
 <p>{problem()||'By completing this inspection, you confirm the entries under your account. Completed records are read-only.'}</p></>}
 <div className="inspectactions"><button disabled={!page} onClick={()=>go(page-1)}>Back</button><button onClick={()=>save(false)}><Save/>Save draft</button>
 {page<=groups.length?<button className="eqsave" onClick={()=>go(page+1)}>Next<ChevronRight/></button>:<button className="eqsave" disabled={!!problem()} onClick={()=>save(true)}><Check/>Complete inspection</button>}</div>
 </fieldset></section>}
 {(notice||error)&&<div role="status" className={'eqmsg '+(error?'flag':'')}>{error||notice}</div>}</div>
}
