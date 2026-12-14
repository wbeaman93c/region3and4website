'use client'
import {localArea,regions} from './coverage'
import {useState,useEffect} from 'react'
import {Radar,ExternalLink,TriangleAlert,CloudSun,ChevronDown} from 'lucide-react'
const official='https://www.weather.gov/'
const central=(stamp:string|number)=>new Date(stamp).toLocaleString('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'America/Chicago'})+' CT'
type Bulletin={id:string,event:string,areaDesc:string,expires:string,description:string,instruction:string,severity:string,sent:string}
function priority(a:Bulletin){
 if(/Tornado Warning/i.test(a.event))return 0
 if(/warning/i.test(a.event)||a.severity==='Extreme')return 1
 if(/watch/i.test(a.event)||a.severity==='Severe')return 2
 return 3
}
export function Alerts(){
 const [items,setItems]=useState<Bulletin[]>([]),[checked,setChecked]=useState(0),[failed,fail]=useState(false)
 useEffect(()=>{
  let disposed=false,running=false,last=0
  const refresh=async()=>{
   if(document.hidden||running||Date.now()-last<30000)return
   running=true;last=Date.now()
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000)
   try{
    const res=await fetch('https://api.weather.gov/alerts/active?area=TN',{signal:controller.signal,cache:'no-store'})
    if(!res.ok)throw Error()
    const feed=await res.json() as any
    if(!Array.isArray(feed.features)||feed.pagination?.next)throw Error()
    const serverTime=Date.parse(res.headers.get('date')||feed.updated)
    if(serverTime&&Date.now()-serverTime>300000)throw Error()
    const active=feed.features.map((f:any)=>f.properties).filter((a:any)=>a.status==='Actual'&&a.messageType!=='Cancel'&&Date.parse(a.expires)>Date.now()&&(!a.ends||Date.parse(a.ends)>Date.now())&&(!a.effective||Date.parse(a.effective)<=Date.now()))

    active.sort((a:Bulletin,b:Bulletin)=>priority(a)-priority(b)||Date.parse(b.sent)-Date.parse(a.sent))
    if(!disposed){setItems(active);setChecked(Date.now());fail(false)}
   }catch{if(!disposed)fail(true)}finally{clearTimeout(timer);running=false}
  }
  const resume=()=>{if(!document.hidden&&Date.now()-last>120000)fail(true);refresh()}
  refresh();const timer=setInterval(refresh,60000)
  document.addEventListener('visibilitychange',resume)
  return()=>{disposed=true;clearInterval(timer);document.removeEventListener('visibilitychange',resume)}
 },[])
 const current=failed?[]:items.filter(a=>Date.parse(a.expires)>Date.now())
 return <aside className="regionalAlerts" aria-label="National Weather Service alerts">
 {regions.map(region=>{
  const alerts=current.map(a=>({...a,areaDesc:localArea(a,region)})).filter(a=>a.areaDesc)
  const first=alerts[0]
  const status=failed?'Alerts unavailable':!checked?'Checking alerts…':first?alerts.length+' active alert'+(alerts.length===1?'':'s'):'No active alerts'
  return <section key={region} className={'alerts '+(failed?'offline':first?'level'+priority(first):'')} aria-label={region+' alerts'}>
   <div className="regionalStatus" role="status">{failed||first?<TriangleAlert/>:<CloudSun/>}<strong>{region}</strong><span>{status}</span></div>
   {alerts.map(a=><details key={a.id} className={'level'+priority(a)}><summary><b>{a.event}</b><span>{a.areaDesc}</span><time>Expires {central(a.expires)}</time><ChevronDown/></summary>
   {a.instruction&&<p><strong>NWS instructions</strong>{'\n'+a.instruction}</p>}<p>{a.description}</p></details>)}
  </section>
 })}
 <div className="alertSource"><div><strong>National Weather Service</strong><span>{checked?'Last checked '+central(checked):'Tennessee alerts'}</span></div>
 <a href={official} target="_blank" rel="noopener noreferrer">Check NWS <ExternalLink/></a></div>
 </aside>
}
function Station({name,code,stamp}:{name:string,code:string,stamp:number}){
 const [error,set]=useState(false)
 const url='https://radar.weather.gov/ridge/standard/'+code+'_loop.gif'
 return <figure>
 <a href={url} target="_blank" rel="noopener noreferrer"><img src={url+(stamp?'?v='+stamp:'')} loading="lazy" alt={name+' radar loop'} onError={()=>set(true)} onLoad={()=>set(false)} hidden={error}/></a>
 {error&&<p>Radar unavailable. <a href="https://radar.weather.gov/" target="_blank" rel="noopener noreferrer">Open NWS radar</a></p>}</figure>
}
export function WeatherRadar({expanded=false}:{expanded?:boolean}){
 const [stamp,setStamp]=useState(0)
 const [site,choose]=useState('KOHX')
 const stations=[{name:'Nashville',code:'KOHX'},{name:'Memphis',code:'KNQA'}]
 useEffect(()=>{
  const update=()=>{if(!document.hidden)setStamp(Math.floor(Date.now()/180000))}
  const timer=setInterval(update,180000)
  document.addEventListener('visibilitychange',update)
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)}
 },[])
 return <section className="panel traffic weather">
 <div className="mapbar"><h2><Radar/>NWS Radar</h2>
 <a href="https://radar.weather.gov/" target="_blank" rel="noopener noreferrer">Full radar <ExternalLink/></a></div>
 {!expanded&&<div className="radarPicker" role="group" aria-label="Radar station">
 {stations.map(({name,code})=><button key={code} type="button" aria-pressed={site===code} onClick={()=>choose(code)}>{name}<span>{code}</span></button>)}
 </div>}
 <div className="stations">
 {stations.map(({name,code})=><div hidden={!expanded&&site!==code} key={code}>{expanded&&<div className="stationTitle"><strong>{name}</strong><span>{code}</span></div>}<Station name={name} code={code} stamp={stamp}/></div>)}
 </div>
 <div className="mapNote">Check the radar timestamp for delays.</div>
 </section>
}
