import {inspections} from '../truckRoute'
import {account,manager,sql,validPost,deny,reply} from '../app/api/auth'
import {states,units,items,isPublic} from './shared'
import {randomUUID} from 'node:crypto'
sql.exec(`CREATE TABLE IF NOT EXISTS rsp_equipment (
 id TEXT PRIMARY KEY, created TEXT NOT NULL, kind TEXT NOT NULL,
 region TEXT NOT NULL, details TEXT NOT NULL, status TEXT NOT NULL,
 updated TEXT NOT NULL, actor TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1
)`)
const valid=(s:unknown,n:number)=>typeof s==='string'&&s.trim().length>0&&s.length<=n
export async function GET(req:Request){
 if(!manager(await account(req)))return deny()
 const data=sql.prepare('SELECT * FROM rsp_equipment ORDER BY rowid DESC').all()
 return reply(data.map(({details,...r}:any)=>({...r,...JSON.parse(details)})))
}
export async function POST(req:Request){
 if(!validPost(req))return deny()
 let b
 try{b=await req.json() as any}catch{return deny(400)}
 if(!b||typeof b!=='object'||Array.isArray(b))return deny(400)
 const user=await account(req)
 const staff=manager(user)
 if(typeof b.action==='string'&&b.action.startsWith('inspection'))return staff?inspections(b,String(user!.uid)):deny()
 const now=new Date().toISOString()
 if(b.action==='status'){
  if(!staff)return deny()
  if(!valid(b.id,64)||!Number.isSafeInteger(b.version))return deny(400)
  const row=sql.prepare('SELECT kind FROM rsp_equipment WHERE id=?').get(b.id)
  if(!row||row.kind==='Supplies taken'||!states[String(row.kind)]?.includes(b.status))return deny(400)
  const result=sql.prepare('UPDATE rsp_equipment SET status=?,updated=?,actor=?,version=version+1 WHERE id=? AND version=?').run(b.status,now,user!.uid,b.id,b.version)
  return deny(result.changes?204:409)
 }
 const {kind,region,person,truck,place,notes,lines}=b
 if(!isPublic(kind)&&!staff)return deny()
 if(typeof kind!=='string'||!Object.hasOwn(states,kind)||!['3','4'].includes(region)||Object.keys(b).some(k=>!['kind','region','person','truck','place','notes','lines'].includes(k)))return deny(400)
 if(!valid(person,90)||!valid(place,120)||typeof truck!=='string'||truck.length>32||(kind!=='Supply order'&&!truck.trim())||typeof notes!=='string'||notes.length>1200||(kind==='Broken equipment'&&!notes.trim()))return deny(400)
 if(!Array.isArray(lines)||!lines.length||lines.length>25)return deny(400)
 const clean=[]
 for(const l of lines){
  if(!l||!valid(l.name,120)||!units.includes(l.unit)||!Number.isFinite(l.qty)||l.qty<0.01||l.qty>999999||Math.abs(l.qty*100-Math.round(l.qty*100))>1e-6)return deny(400)
  if(l.name!=='Other'&&!items.some(i=>i.name===l.name))return deny(400)
  if(l.name==='Other'&&!valid(l.other,100))return deny(400)
  clean.push({name:l.name==='Other'?l.other.trim():l.name,qty:l.qty,unit:l.unit})
 }
 const actor=staff?String(user!.uid):''
 const details=JSON.stringify({person:person.trim(),place:place.trim(),truck:truck.trim(),notes:notes.trim(),lines:clean,creator:actor})
 sql.prepare('INSERT INTO rsp_equipment(id,created,kind,region,details,status,updated,actor) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),now,kind,region,details,states[kind][0],now,actor)
 return deny(204)
}
