import {useState} from 'react'
import {UserPlus} from 'lucide-react'
export default function Supervisors({members,refresh}:{members:Record<string,any>[],refresh:()=>Promise<void>}){
 const [name,set]=useState(''),[busy,wait]=useState(false),[note,tell]=useState(''),[secret,reveal]=useState('')
 async function run(action:string,uid:string){
  if(action!=='create'&&!confirm(({reset:'Reset the password for ',disable:'Disable access for ',enable:'Enable supervisor access for '} as Record<string,string>)[action]+uid+'?'))return
  tell('');wait(true)
  try{
   const result=await fetch('/api/supervisors',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,uid})})
   if(!result.ok){tell(result.status===409?'Username already in use.':result.status===403?'Sign in as owner to continue.':'Could not save. Check the username and try again.');return}
   const data=await result.json()
   if(action==='create')set('')
   if(data.password)reveal(data.password)
   tell(data.name+' · '+({create:'Supervisor account created',reset:'Password reset',enable:'Access enabled',disable:'Access disabled'} as Record<string,string>)[action])
   await refresh()
  }catch{tell('Connection interrupted. Refresh the list before retrying.')}
  finally{wait(false)}
 }
 return <details className="panel permissions accountPanel" onToggle={e=>{if(!e.currentTarget.open){reveal('');tell('')}}}><summary>Manage supervisors</summary>
 <p>Supervisors can view, edit and export entries for both regions. They can also publish public homepage updates. Only you can manage accounts.</p>
 {note&&<p role="status">{note}</p>}
 {secret?<div className="tempBox"><strong>Temporary password</strong>
 <p>Share this privately. It appears only here. The supervisor must choose a new password at first sign-in.</p>
 <input aria-label="Temporary password" readOnly value={secret} onFocus={e=>e.target.select()}/>
 <button onClick={()=>{reveal('');tell('')}}>Done</button></div>:<>
 <form onSubmit={e=>{e.preventDefault();run('create',name.trim().toLowerCase())}}>
 <label>Supervisor username<input value={name} onChange={e=>set(e.target.value)} placeholder="jsmith" autoCapitalize="none" autoComplete="off" required maxLength={48} pattern="[A-Za-z0-9_.\-]+" title="Use letters, numbers, periods, hyphens or underscores"/></label>
 <button disabled={busy} type="submit"><UserPlus/>Create account</button></form>
 {members.map(m=><div className="member" key={m.uid}><div><strong>{m.uid}</strong><div className="subnote">{m.role!=='supervisor'?'Access off':m.temporary?'Password change required':'Active supervisor'}</div></div>
 <button disabled={busy} onClick={()=>run('reset',m.uid)}>Reset password</button>
 <button disabled={busy} onClick={()=>run(m.role==='supervisor'?'disable':'enable',m.uid)}>{m.role==='supervisor'?'Disable access':'Enable access'}</button></div>)}
 </>}
 </details>
}
