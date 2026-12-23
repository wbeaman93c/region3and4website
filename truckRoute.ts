import {sql,deny,reply} from './app/api/auth'
import {groups,list,choices,disposition,valid} from './truckChecks'
import {randomUUID} from 'node:crypto'
sql.exec(`CREATE TABLE IF NOT EXISTS rsp_truck_inspections(
 id TEXT PRIMARY KEY, inspector TEXT NOT NULL, region TEXT NOT NULL, truck TEXT NOT NULL,
 inspected TEXT NOT NULL, updated TEXT NOT NULL, result TEXT NOT NULL,
 version INTEGER DEFAULT 1, body TEXT NOT NULL
)`)
const text=(s:any,len:number)=>typeof s==='string'&&s.length<=len
const date=(s:string)=>/^\d{4}-\d\d-\d\dT[0-2]\d:[0-5]\d$/.test(s)&&Number.isFinite(Date.parse(s+'Z'))&&new Date(s+'Z').toISOString().slice(0,16)===s
export function inspections(b:any,uid:string){
 if(b.action==='inspections'){
  return reply({uid,rows:sql.prepare("SELECT id,inspector,region,truck,inspected,updated,result,version FROM rsp_truck_inspections WHERE result!='Draft' OR inspector=? ORDER BY inspected DESC,updated DESC").all(uid)})
 }
 if(b.action==='inspectionRead'){
  if(!text(b.id,50))return deny(400)
  const row=sql.prepare("SELECT * FROM rsp_truck_inspections WHERE id=? AND (result!='Draft' OR inspector=?)").get(b.id,uid)
  return row?reply({...row,body:JSON.parse(String(row.body))}):deny(404)
 }
 const {id,version,region,truck,inspected,answers,kind,shift,miles,location,operator,notes,result,removed,backup}=b
 const final=b.action==='inspectionFinish'
 if(!final&&b.action!=='inspectionDraft')return deny(400)
 if(!['3','4'].includes(region)||!text(truck,16)||!/^\d{1,16}$/.test(truck)||!text(inspected,16)||!date(inspected)||!choices.includes(kind)||!['First','Second','Other'].includes(shift))return deny(400)
 if(!text(miles,8)||!/^\d*$/.test(miles)||!text(operator,80)||!text(location,100)||!text(notes,2400)||!text(removed,16)||!text(backup,120)||!text(result,60)||!answers||typeof answers!=='object'||Array.isArray(answers))return deny(400)
 const saved:any={}
 let issues=0
 for(const c of list){
  const a=answers[c.id]
  if(!a&&!final)continue
  if(!a||!['','ok','issue','na'].includes(a.s)||!(a.n===null||Number.isInteger(a.n)&&a.n>=0&&a.n<=9999)||!text(a.note,200))return deny(400)
  if(a.s==='issue')issues++
  if(final&&(!valid(c,a)||a.s==='issue'&&!a.note.trim()))return deny(400)
  saved[c.id]={s:a.s,n:c.min&&a.s!=='na'?a.n:null,note:a.note}
 }
 if(final&&(!location.trim()||!miles||!disposition.includes(result)||issues>0&&(result===disposition[0]||!notes.trim())||result===disposition[3]&&(!date(removed)||!backup.trim())))return deny(400)
 const now=new Date().toISOString(),key=id||randomUUID(),status=final?result:'Draft'
 const body=JSON.stringify({operator,location,kind,shift,miles,notes,answers:saved,removed,backup,result,issues,groups})
 if(id){
  if(!text(id,50)||!Number.isSafeInteger(version))return deny(400)
  const update=sql.prepare("UPDATE rsp_truck_inspections SET region=?,truck=?,inspected=?,updated=?,result=?,body=?,version=version+1 WHERE id=? AND inspector=? AND version=? AND result='Draft'").run(region,truck,inspected,now,status,body,id,uid,version)
  if(!update.changes)return deny(409)
 }else sql.prepare('INSERT INTO rsp_truck_inspections(id,inspector,region,truck,inspected,updated,result,body) VALUES(?,?,?,?,?,?,?,?)').run(key,uid,region,truck,inspected,now,status,body)
 return reply({id:key,version:id?version+1:1})
}
