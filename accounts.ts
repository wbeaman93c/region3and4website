import {sql} from './app/api/auth'
import {scryptSync,randomBytes,timingSafeEqual} from 'node:crypto'
const get=(name:string)=>sql.prepare('SELECT * FROM supervisor_passwords WHERE uid=?').get(name)
const derive=(pw:string,salt:string)=>scryptSync(pw,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
export function checkStored(name:string,pw:string){
 const row=get(name)
 if(!row)return null
 const active=sql.prepare("SELECT 1 FROM members WHERE uid=? AND role='supervisor'").get(name)
 const ok=timingSafeEqual(derive(pw,String(row.salt)),Buffer.from(String(row.hash),'hex'))
 return {ok:!!active&&ok,temporary:!!row.temporary}
}
function store(name:string,password:string,temp:number){
 const salt=randomBytes(24).toString('hex')
 sql.prepare('INSERT OR REPLACE INTO supervisor_passwords VALUES(?,?,?,?)').run(name,salt,derive(password,salt).toString('hex'),temp)
}
export function change(name:string,pass:string){
 if(name==='owner'||!get(name)?.temporary)return false
 if(checkStored(name,pass)?.ok)return false
 store(name,pass,0)
 return true
}
export function manage(body:any,res:any,legacy:Map<string,string>,revoke:(name:string)=>void){
 const name=String(body?.uid||'').trim().toLowerCase(),action=body?.action
 if(!/^[a-z0-9_.-]{1,48}$/.test(name)||name==='owner'||!['create','reset','disable','enable'].includes(action))return res.sendStatus(400)
 const member=sql.prepare('SELECT role FROM members WHERE uid=?').get(name)
 if(action==='create'&&(member||legacy.has(name)))return res.sendStatus(409)
 if(action!=='create'&&!member)return res.sendStatus(404)
 const password=['create','reset'].includes(action)?randomBytes(18).toString('base64url'):null
 sql.exec('BEGIN IMMEDIATE')
 try{
  if(action==='create')sql.prepare("INSERT INTO members VALUES(?,?,'supervisor')").run(name,name)
  if(password)store(name,password,1)
  if(action==='disable'||action==='enable')sql.prepare("UPDATE members SET role=? WHERE uid=? AND role!='owner'").run(action==='disable'?'operator':'supervisor',name)
  sql.exec('COMMIT')
 }catch(e){sql.exec('ROLLBACK');throw e}
 revoke(name)
 return res.json({name,password})
}
