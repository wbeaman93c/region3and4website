import TruckInspections from '../TruckInspections'
import {ClipboardCheck} from 'lucide-react'
import React,{useState,useEffect} from 'react'
import {PackageMinus,ClipboardPlus,Inbox,Plus,Trash2,Check,LockKeyhole,ShoppingCart,Wrench,PackagePlus} from 'lucide-react'
import {groups,items,units,states,central,isPublic} from './shared'
import './supplies.css'
const request='Supply request',broken='Broken equipment',taken='Supplies taken',order='Supply order'
const line=()=>({name:'',qty:'1',unit:'each',other:''})
const api='/api/equipment'
export default function Supplies({staff}:{staff:boolean}){
 const [tab,set]=useState(staff?taken:request),[region,R]=useState(''),[lines,L]=useState([line()]),[rows,D]=useState<any[]>([]),[message,M]=useState(''),[error,E]=useState(''),[busy,B]=useState(false),[area,A]=useState(''),[filter,F]=useState(''),[revision,V]=useState(0)
 const log=staff&&tab==='Log',withdraw=tab===taken,ordering=tab===order,damage=tab===broken
 function go(t:string){set(t);M('');E('');L([line()]);R('');V(x=>x+1)}
 function change(i:number,patch:any){L(prev=>prev.map((l,n)=>n===i?{...l,...patch}:l))}
 useEffect(()=>{
  if(!staff)return
  let active=true,seq=0
  async function load(){
   const id=++seq
   try{
    const res=await fetch(api,{cache:'no-store'})
    if(!res.ok)throw Error()
    const rows=await res.json()
    if(active&&id===seq){D(rows);E('')}
   }catch{if(active&&id===seq){D([]);E('Log unavailable. Check your sign-in and refresh.')}}
  }
  load();window.addEventListener('focus',load)
  return()=>{active=false;window.removeEventListener('focus',load)}
 },[staff,revision,tab])
 async function send(body:any){
  if(busy)return
  B(true);M('')
  try{
   const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   if(res.status===409){V(x=>x+1);M('Another supervisor changed this entry. Review the latest status.');return}
   if(res.status!==204){M(res.status===403?'Sign in again to continue.':'Unable to save. Check all fields and try again.');return}
   if(log){V(x=>x+1);M('Status updated.')}
   else{
    A('');F('');go(staff?'Log':request)
    M(withdraw?'Withdrawal recorded.':ordering?'Internal order recorded. No purchase was sent.':damage?'Damage report submitted for supervisor review.':'Request submitted for supervisor review.')
   }
   window.scrollTo(0,0)
  }catch{M('Could not confirm the submission. Check with a supervisor before trying again.')}
  finally{B(false)}
 }
 function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault()
  const form=new FormData(e.currentTarget)
  if(!region){M('Select your region.');return}
  send({kind:tab,region,person:form.get('person'),truck:form.get('truck'),place:form.get('place'),notes:form.get('notes'),lines:lines.map(l=>({...l,qty:Number(l.qty)}))})
 }
 const count=rows.filter(r=>r.status==='Open').length
 const visible=rows.filter(r=>(!area||area===r.region)&&(!filter||filter===r.kind))
 return <div className="eq">
 <div className="eqrow"><div className="entryHeading"><div className="kicker"><i/><i/><i/>Regions 3 &amp; 4</div><h1>{staff?'Equipment & Supplies':'Equipment & Supply Requests'}</h1></div>
 {staff&&<div className="eqtabs">{[[taken,PackageMinus,'Supplies taken'],[request,ClipboardPlus,'Report'],[order,ShoppingCart,'Orders'],['Log',Inbox,'Log'],['Inspections',ClipboardCheck,'Truck inspections']].map(([k,Icon,label]:any)=><button key={k} disabled={busy} aria-pressed={k===tab||k===request&&damage} onClick={()=>go(k)}><Icon/>{label}{k==='Log'&&count>0&&<b>{count}</b>}</button>)}</div>}</div>
 {message&&<div className="eqmsg" role="status">{message}</div>}
 {staff&&error&&<div className="eqmsg" role="alert">{error}</div>}
 {staff&&tab==='Inspections'?<TruckInspections/>:log?<section className="panel"><div className="eqrow"><h2><Inbox/>Supervisor log</h2><button onClick={()=>V(x=>x+1)}>Refresh</button></div>
 <div className="eqrow filters"><select aria-label="Region filter" value={area} onChange={e=>A(e.target.value)}><option value="">Both regions</option><option value="3">Region 3</option><option value="4">Region 4</option></select><select aria-label="Type filter" value={filter} onChange={e=>F(e.target.value)}><option value="">All entries</option>{Object.keys(states).map(s=><option key={s}>{s}</option>)}</select></div>
 {!error&&!visible.length&&<p>No matching entries.</p>}
 {visible.map(r=><article key={r.id}><div className="eqrow"><strong>{r.kind} · Region {r.region}{r.truck?' · Truck '+r.truck:''}</strong>
 {r.kind!==taken&&<select aria-label={'Status for '+r.person} disabled={busy} value={r.status} onChange={e=>send({action:'status',id:r.id,version:r.version,status:e.target.value})}>{states[r.kind].map(s=><option key={s}>{s}</option>)}</select>}</div>
 <p>{r.person} · {r.place} · {central(r.created)}{r.creator?' · Logged by '+r.creator:''}</p>
 <ul>{r.lines.map((l:any,i:number)=><li key={i}>{l.qty} × {l.name} ({l.unit})</li>)}</ul>
 {r.notes&&<p>{r.notes}</p>}{r.version>1&&<p>Updated by {r.actor} · {central(r.updated)}</p>}</article>)}
 </section>:<form key={revision} onSubmit={submit} className="panel">
 <div className="eqrow"><h2>{withdraw?<><PackageMinus/>Record supplies taken</>:ordering?<><ShoppingCart/>Record supply order</>:<><ClipboardPlus/>Equipment report</>}</h2>{!isPublic(tab)&&<span><LockKeyhole/> Supervisor only</span>}</div>
 <p>{withdraw?'Record what left storage and who received it.':ordering?'Track an internal order here. Purchases must be placed separately with the supplier.':'Request supplies or report damage for supervisor review. No sign-in required.'}</p>
 {isPublic(tab)&&<div className="eqtypes"><button type="button" aria-pressed={!damage} onClick={()=>set(request)}><PackagePlus/>Request supplies or equipment</button><button type="button" aria-pressed={damage} onClick={()=>set(broken)}><Wrench/>Report broken equipment</button></div>}
 <div className="eqgrid"><div>Region<div className="eqregions">{['3','4'].map(n=><button key={n} type="button" aria-pressed={n===region} onClick={()=>R(n)}>Region {n}</button>)}</div></div>
 <label>{withdraw?'Received by':ordering?'Requested for':'Your name'}<input name="person" required maxLength={90} placeholder="Full name"/></label>
 <label>Truck #{ordering?' (optional)':''}<input name="truck" required={!ordering} maxLength={32} placeholder="Truck number"/></label>
 <label>{withdraw?'Taken from':ordering?'Deliver to':'Current location'}<input name="place" required maxLength={120} placeholder="Hub or staging area"/></label></div>
 <div className="eqrow"><strong>{withdraw?'Supplies taken':'Items'}</strong><span>Attachment F inventory</span></div>
 {lines.map((l,i)=><div className="eqitem" key={i}>
 <label>Item<select required value={l.name} onChange={e=>{const name=e.target.value;change(i,{name,unit:items.find(x=>x.name===name)?.unit||'each',other:''})}}><option value="">Select an item</option>{groups.map(g=><optgroup key={g.title} label={g.title}>{g.items.map(x=><option key={x.name}>{x.name}</option>)}</optgroup>)}<option>Other</option></select></label>
 <label>Quantity<input type="number" required min=".01" step=".01" max="999999" value={l.qty} onChange={e=>change(i,{qty:e.target.value})}/></label>
 <label>Unit<select value={l.unit} onChange={e=>change(i,{unit:e.target.value})}>{units.map(u=><option key={u}>{u}</option>)}</select></label>
 <button aria-label="Remove item" disabled={lines.length===1} type="button" onClick={()=>L(lines.filter((_,j)=>j!==i))}><Trash2/></button>
 {l.name==='Other'&&<label style={{gridColumn:'1/-1'}}>Item name<input required maxLength={100} value={l.other} onChange={e=>change(i,{other:e.target.value})}/></label>}</div>)}
 <button className="eqadd" type="button" disabled={lines.length>=25} onClick={()=>L([...lines,line()])}><Plus/>Add item</button>
 <label>{damage?'What’s broken?':ordering?'Supplier and order details (optional)':'Notes (optional)'}<textarea name="notes" required={damage} maxLength={1200} placeholder={damage?'Describe the problem and whether the item still works.':'Add details here'}/></label>
 <div className="eqrow eqend"><span><LockKeyhole/> {staff?'Saved with your supervisor account':'Only supervisors can review submissions.'}</span><div><button type="button" disabled={busy} onClick={()=>go(tab)}>Clear</button><button className="eqsave" disabled={busy}><Check/>{busy?'Saving…':withdraw?'Save withdrawal':ordering?'Record order':damage?'Submit report':'Submit request'}</button></div></div></form>}
 </div>
}
