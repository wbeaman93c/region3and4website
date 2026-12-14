'use client'
import Brief from './brief'
import {WeatherRadar,Alerts} from './weather'
import {timing} from './timing'
import {useState,useEffect,useRef} from 'react'
import {CloudSun,Map as MapIcon,ExternalLink,Radio,Clock3,MapPin,CalendarDays,UserRound,Truck,Hash,House,Save,Download,Search,NotebookPen,ClipboardList,Pencil,CheckCircle2} from 'lucide-react'
const smartway="https://smartway.tn.gov/traffic?features=incident,severeImpact,traffic"
function CentralClock(){
 const [date,setDate]=useState<Date|null>(null)
 useEffect(()=>{setDate(new Date());const timer=setInterval(()=>setDate(new Date()),10000);return()=>clearInterval(timer)},[])
 const local={timeZone:'America/Chicago'}
 return <div className="clock"><Clock3/><div><strong>{date?.toLocaleTimeString('en-US',{...local,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})} {date?'CT':''}</strong><span>{date?.toLocaleDateString('en-US',{...local,weekday:'short',month:'short',day:'numeric'})}</span></div></div>
}
const fleet=[
 {src:'/patrol.webp',alt:'Tennessee Rural Service Patrol trucks on the interstate shoulder'},
 {src:'/unit.webp',alt:'Tennessee Rural Service Patrol truck 8200'}
]
function FleetBanner(){
 const [index,setIndex]=useState(0)
 const [paused,pause]=useState(false)
 const touch=useRef<{x:number,y:number}|null>(null)
 const move=(step:number)=>setIndex(n=>(n+step+fleet.length)%fleet.length)
 useEffect(()=>{
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const check=()=>pause(motion.matches)
  check();motion.addEventListener('change',check)
  return()=>motion.removeEventListener('change',check)
 },[])
 useEffect(()=>{
  if(paused)return
  const timer=setTimeout(()=>move(1),8000)
  return()=>clearTimeout(timer)
 },[index,paused])
 return <section className="fleet road" aria-label="Patrol fleet" aria-roledescription="carousel" tabIndex={0} onKeyDown={e=>{if(e.key===" "){e.preventDefault();pause(p=>!p)}if(e.key==="ArrowRight")move(1);if(e.key==="ArrowLeft")move(-1)}}
 onTouchStart={e=>{const t=e.touches[0];touch.current={x:t.clientX,y:t.clientY}}}
 onTouchEnd={e=>{const start=touch.current;touch.current=null;if(!start)return
 const t=e.changedTouches[0],dx=t.clientX-start.x
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(t.clientY-start.y))move(dx<0?1:-1)}}>
 {fleet.map((photo,i)=><div key={photo.src} className={'scene scene'+i} aria-hidden={i!==index}>
 <img draggable={false} src={photo.src} alt={photo.alt}/></div>)}
 <div className="fleetTitle"><div className="kicker"><i/><i/><i/>REGIONS 3 &amp; 4</div>
 <h1>Patrol <br/>Operations</h1>
 </div></section>
}
function TrafficMap(){
 return <section className="panel traffic">
 <div className="mapbar"><h2><MapIcon/>TDOT SmartWay</h2><a href={smartway} target="_blank" rel="noopener noreferrer">Full map <ExternalLink/></a></div>
 <iframe title="TDOT SmartWay traffic and incidents" src={smartway} referrerPolicy="no-referrer" allowFullScreen/>
 </section>
}
const cols=[['date','Date',CalendarDays],['operator','Operator Name',UserRound],['dispatch','Dispatch Time',Radio],['arrival','Arrival Time',MapPin],['end','End Time',Clock3],['home','Home Time (On Call)',House],['unit','Truck #',Truck],['incident','SWCS/CE #',Hash]] as const
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Chicago'})
const blank=()=>({date:today(),region:"",operator:'',unit:'',incident:'',dispatch:'',arrival:'',end:'',home:''})
type Row=Record<string,string>
const duration=(r:Row)=>timing(r).duration
function show(r:Row,k:string){if(k==="home"&&r.kind==="stay")return "";const v=r[k]||'';return k==='date'?v.slice(5,7)+'/'+v.slice(8)+'/'+v.slice(0,4):v.replace(':','')}
export default function App(){
 const [role,setRole]=useState(''),[members,setMembers]=useState<Row[]>([])
 const identity=useRef(''),serial=useRef(0)
 const [preview,P]=useState(false)
 const [page,setPage]=useState('home'),[demo,M]=useState(false)
 const home=page==='home',entry=page==='entry'
 const H=(isHome:boolean)=>setPage(isHome?'home':'entry')
 const manager=(!demo||!preview)&&(role==='owner'||role==='supervisor')
 const sample=[{...blank(),id:'sample',kind:'event',region:'3',operator:'Alex Morgan',unit:'8314',incident:'100001',dispatch:'22:40',arrival:'23:05',end:'23:45',home:'00:15'},{...blank(),id:'sample2',kind:'stay',region:'4',operator:'Taylor Reed',unit:'8408',incident:'100002',dispatch:'21:55',arrival:'22:10',end:'00:10'}]
 const [examples,X]=useState<Row[]>(sample)
 const [kind,K]=useState('event'),[data,D]=useState<Row[]>([]),[drafts,F]=useState<Record<string,Row>>({}),[q,Q]=useState(''),[error,E]=useState(''),[notice,N]=useState(''),[busy,B]=useState(false),[loading,L]=useState(true)
 const stay=kind==='stay',key=(demo?(preview?"preview":"example"):"live")+kind,r:Row=drafts[key]||blank(),region=r.region,label=stay?'Stay-Over':'On-Call'
 const calc=timing({...r,kind})
 const all=(demo?examples:data);const rows=all.filter(a=>(("region "+a.region).includes(q.trim().toLowerCase())&&q.trim().length>1)||cols.some(([k])=>show(a,k).toLowerCase().includes(q.trim().toLowerCase()))).sort((a,b)=>a.region.localeCompare(b.region)||(b.date+b.dispatch).localeCompare(a.date+a.dispatch))
 function update(v:Row){F(prev=>({...prev,[key]:v}));N('')}
 async function refresh(change={}){
 if(new URLSearchParams(window.location.search).get('operator')==='1'){setRole('operator');L(false);return}
 const seq=++serial.current
 try{
 const access=await fetch('/api/access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(change),cache:'no-store'})
 if(!access.ok)throw Error()
 const session=await access.json() as {uid:string,role:string,members:Row[]}
 if(seq!==serial.current)return
 const token=session.uid+':'+session.role
 if(identity.current&&identity.current!==token){F({});D([]);Q('');M(false);P(false);H(true);N('')}
 identity.current=token
 setRole(session.role==="operator"&&session.uid?"pending":session.role);setMembers(session.members);E('')
 if(session.role==='operator'){D([]);return}
 const res=await fetch('/api/log',{cache:'no-store'})
 if(!res.ok)throw Error()
 const records=await res.json() as Row[]
 if(seq===serial.current)D(records)
 }catch{if(seq===serial.current){setRole('');D([]);setMembers([]);E('Could not verify access. Check your connection and sign-in.')}}finally{if(seq===serial.current)L(false)}}
 useEffect(()=>{const check=()=>refresh();check();window.addEventListener('focus',check);window.addEventListener('pageshow',check);const timer=setInterval(check,60000);return()=>{clearInterval(timer);window.removeEventListener('focus',check);window.removeEventListener('pageshow',check)}},[])
  async function submit(e:React.FormEvent){e.preventDefault();if(busy||!role||calc.issue)return; B(true);N('')
 try{if(demo){X([{...r,kind,region,id:r.id||String(Date.now())},...examples.filter(a=>a.id!==r.id)]);update(blank());Q('');N(preview?'Submission saved.':'Example saved.');return}const res=await fetch('/api/log',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...r,home:stay?undefined:r.home,operator:r.operator.trim(),unit:r.unit.trim(),incident:r.incident.trim(),region,kind})})
 if(!res.ok)throw Error(res.status===409?'Record changed. Reopen it from the log.':'Unable to save. Check your entries and connection.')
 update(blank());Q('');N(manager?label+' saved.':'Submission saved.');if(manager)await refresh()}catch(e:any){N(e.message==='Failed to fetch'?'Connection lost. Check the log before retrying.':e.message)}finally{B(false)}}
 function download(){
 const csv=[['Region','Type',...cols.map(c=>c[1]),'Extra Time'],...rows.map(a=>['Region '+a.region,a.kind==='stay'?'Stay-Over':'On-Call',...cols.map(([k])=>show(a,k)),duration(a)])].map(row=>row.map(v=>'"'+(/^[=+@-]/.test(v)?"'":"")+v.replaceAll('"','""')+'"').join(',')).join('\r\n')
 const el=document.createElement('a');el.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));el.download='RSP-on-call-stay-over-'+today()+'.csv';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)}
 function open(a:Row,move=false){
 const target=(demo?(preview?"preview":"example"):"live")+a.kind
 if(drafts[target]&&JSON.stringify(drafts[target])!==JSON.stringify(blank())&&!confirm('Replace the current draft?'))return
 F({...drafts,...(move?{[key]:blank()}:{}),[target]:a});H(false);K(a.kind);Q('');N('');window.scrollTo({top:0,behavior:'smooth'})}
 return <><header><div className="wrap bar"><div className="brand"><img src="/tdot-help.webp" width="78" height="78" alt="TDOT HELP"/><div><span> TENNESSEE </span>Rural Service Patrol</div></div>
 <nav aria-label="Main navigation">{([['home','Home',House],['entry','On-Call / Stay-Over',Radio],['traffic','SmartWay',MapIcon],['weather','Weather',CloudSun]] as const).map(([key,title,Icon])=><button key={key} disabled={busy} aria-pressed={page===key} onClick={()=>{setPage(key);Q('')}}><Icon/>{title}</button>)}</nav><CentralClock/>
 </div></header>
 <main className="wrap">{demo&&<div className="demo">{preview?'Operator preview':'Supervisor preview'} · Temporary entries<button onClick={()=>{P(!preview);H(true);Q('');N('')}}>View as {preview?'supervisor':'operator'}</button><button disabled={busy} onClick={()=>{M(false);P(false);H(true);Q('');N('')}}>Exit example</button></div>}{home?<><FleetBanner/><Brief owner={role==='owner'&&!demo}/></>:entry&&<div className="entryHeading"><div className="kicker"><i/><i/><i/>REGIONS 3 &amp; 4</div><h1>On-Call / Stay-Over</h1></div>}
 {page==='traffic'&&<section className="conditions view-traffic" aria-label="SmartWay traffic">
 <div className="expandedMaps"><TrafficMap/></div>
 </section>}
 {page==='weather'&&<section className="conditions view-weather" aria-label="Regional weather">
 <Alerts/><div className="expandedMaps"><WeatherRadar expanded/></div>
 </section>}
 {(home||entry)&&<>{!role?<section className="panel">{error||'Checking access…'}{error&&<button onClick={()=>refresh()}>Retry</button>}</section>:home?(manager?
 <div className="overview">{['event','stay'].map((v,i)=><section key={v} className="panel tile"><h2>{i?<Clock3/>:<Radio/>}{i?'Stay-Overs':'On-Call'}</h2><strong>{loading||(!demo&&error)?'—':all.filter(a=>a.kind===v).length}</strong><span>Region 3 · {all.filter(a=>a.kind===v&&a.region==='3').length} &nbsp; / &nbsp; Region 4 · {all.filter(a=>a.kind===v&&a.region==='4').length}</span></section>)}</div>
 :null
 ):<>
 <section className="panel formCard"><div className="formtop"><h2><NotebookPen/>{r.id?'Edit':'New'} {label}</h2><div className="switch">{['event','stay'].map((v,i)=><button key={v} aria-pressed={kind===v} disabled={busy} onClick={()=>{K(v);N('')}}>{i?'Stay-Over':'On-Call'}</button>)}</div></div>
 <div className="timeInfo"><Clock3/><span>{stay?'For dispatches before 2230, extra time starts at 2230 and runs to End Time.':'On-Call runs from 2230 to 0600. Time counts from dispatch to Home Time, or End Time if Home Time is blank, up to 0600.'}</span></div>
 <form autoComplete="off" onSubmit={submit}><fieldset disabled={busy}><div className="regionField" role="group" aria-label="Region"><span>Region</span><div>{['3','4'].map(value=><label key={value}><input type="radio" name="region" required value={value} checked={region===value} onChange={()=>update({...r,region:value})}/>Region {value}</label>)}</div></div>{cols.filter(([k])=>!stay||k!=='home').map(([k,l,Icon])=>{
 const type=k==='date'?'date':['operator','unit','incident'].includes(k)?'text':'time'
 return <label key={k}>{l}<div className="field"><Icon/><input aria-label={l} type={type} required={['date','operator','unit','incident','dispatch'].includes(k)} pattern={type==='text'?'.*\\S.*':undefined} maxLength={100} inputMode={k==='unit'?'numeric':undefined} placeholder={k==='operator'?'Enter full name':k==='unit'?'Truck number':'SWCS/CE number'} value={r[k]||''} onChange={e=>update({...r,[k]:e.target.value})}/></div></label>})}
 <label className="extra">Extra Time<output aria-live="polite">{calc.duration||'—'}</output></label>
 </fieldset>
 {calc.issue&&<div className="timing" role="alert">{calc.issue}{calc.switchTo&&<button type="button" onClick={()=>open({...r,kind:calc.switchTo,home:''},true)}>Switch to {stay?'On-Call':'Stay-Over'} with these details</button>}</div>}
 <div className="actions">{!manager&&!notice&&<div className="submissionNote">Only supervisors can review or correct submitted entries.</div>}<span role="status" className={notice.endsWith('saved.')?'success':'warn'}>{notice.endsWith('saved.')&&<CheckCircle2/>}{notice}</span><button type="button" disabled={busy} onClick={()=>update(blank())}>{r.id?'Cancel':'Clear'}</button><button className="primary" disabled={busy||!!calc.issue}><Save/>{busy?'Saving…':r.id?'Save Changes':(manager?'Save ':'Submit ')+label}</button></div>
 </form></section></>}
 {home&&!demo&&role==='owner'&&<button className="previewBtn" onClick={()=>{M(true);P(true);X([]);Q('');N('');F(prev=>Object.fromEntries(Object.entries(prev).filter(([k])=>k.startsWith('live'))));window.scrollTo(0,0)}}><UserRound/>Preview as operator</button>}
 {manager&&<><section className="panel log"><div className="loghead"><h2><ClipboardList/>{home?"Activity":"Entry"} Log <small>{rows.length}</small></h2><div className="search"><Search/><input aria-label="Search log" type="search" value={q} onChange={e=>Q(e.target.value)} placeholder="Search records"/></div><button className="export" disabled={!rows.length} onClick={download}><Download/>Export CSV</button></div>
 {error&&!demo?<p className="warn">{error}<button onClick={()=>refresh()}>Retry</button></p>:<div className="scroll"><table><thead><tr><th>Type</th>{cols.map(([k,l])=><th key={k}>{l}</th>)}<th>Extra Time</th><th>Actions</th></tr></thead>{['3','4'].map(group=>{
 const entries=rows.filter(a=>a.region===group)
 return entries.length?<tbody key={group}><tr className="groupRow"><th scope="rowgroup" colSpan={cols.length+3}>Region {group} <small>{entries.length}</small></th></tr>{entries.map(a=><tr key={a.id}><td data-label="Type"><b className={a.kind}>{a.kind==='stay'?'Stay-Over':'On-Call'}</b></td>{cols.map(([k,l])=><td key={k} data-label={l}>{show(a,k)||'—'}</td>)}<td data-label="Extra Time">{duration(a)||'—'}</td><td><button disabled={busy} onClick={()=>open(a)}><Pencil/>Edit</button></td></tr>)}</tbody>:null})}</table>{!rows.length&&<p>{loading?'Loading…':q?'No matching records.':'No records yet.'}</p>}</div>}
 </section>{role==='owner'&&home&&!demo&&<details className="panel permissions"><summary>Manage supervisor access</summary>
 <div className="subnote">Configured users appear here after their first sign-in. Operators can submit only. Supervisors can view, edit and export records for both regions.</div>
 {!members.length&&<div className="subnote">No other users have signed in yet.</div>}
 {members.map(person=><div className="member" key={person.uid}><div>{person.email}<div className="subnote">{person.role==='operator'?'Operator':'Supervisor'}</div></div><button onClick={()=>{const next=person.role==='operator'?'supervisor':'operator';if(confirm('Change '+person.email+' to '+next+'?'))refresh({uid:person.uid,role:next})}}>{person.role==='operator'?'Grant supervisor access':'Remove supervisor access'}</button></div>)}</details>}{home&&!demo&&<button className="example" onClick={()=>{M(true);P(false);X(sample);Q('');N('');K('event');H(false);F({...drafts,exampleevent:sample[0],examplestay:sample[1]});window.scrollTo(0,0)}}>View example entries</button>}</>}</>}{role&&!demo&&<footer>{role==='operator'?<a href="/login" target="_top">Supervisor sign in</a>:<>{role==='pending'?'Supervisor access requires owner approval.':role==='owner'?'Owner access':'Supervisor access'} <a href="/logout" target="_top">Sign out</a></>}</footer>}</main></>}
