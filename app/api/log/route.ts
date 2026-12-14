import {timing} from '../../timing'
import {account,db,deny,manager,reply,validPost} from '../auth'
export const dynamic='force-dynamic'
export async function GET(req:Request){
 if(!manager(await account(req)))return deny()
 const rows=await db().prepare('SELECT id,version,data FROM records ORDER BY rowid DESC').all()
 return reply(rows.results.map((r:any)=>{
  const data=JSON.parse(r.data)
  if(data.kind==='stay')delete data.home
  else delete data.shift
  return {...data,id:r.id,version:r.version}
 }))
}
export async function POST(req:Request){
 if(!validPost(req))return deny()
 const user=await account(req)
 const input=await req.text()
 if(input.length>5000)return deny(400)
 let body
 try{body=JSON.parse(input)}catch{return deny(400)}
 if(!body||Array.isArray(body)||typeof body!=='object')return deny(400)
 const {id,version,...data}=body
 if(id!==undefined&&(!manager(user)||typeof id!=='string'||!id))return deny()
 if(!['event','stay'].includes(data.kind)||!['3','4'].includes(data.region)||!['operator','unit','incident','date','dispatch'].every(k=>typeof data[k]==='string'&&data[k].trim())||Object.values(data).some(v=>typeof v!=='string'||v.length>100))return deny(400)
 if(!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||!Number.isFinite(Date.parse(data.date))||new Date(data.date).toISOString().slice(0,10)!==data.date)return deny(400)
 if(['dispatch','arrival','end','shift','home'].some(k=>data[k]&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(data[k])))return deny(400)
 for(const k of ['operator','unit','incident']){
  data[k]=data[k].trim()
  if(/^[=+@-]|[\u0000-\u001f]/.test(data[k]))return deny(400)
 }
 if(data.kind==='stay')delete data.home
 else delete data.shift
 if(timing(data).issue)return deny(400)
 const raw=JSON.stringify(Object.fromEntries(Object.entries(data).filter(([k])=>['kind','region','operator','unit','incident','date','dispatch','arrival','end','home','shift'].includes(k))))
 const result=id?await db().prepare('UPDATE records SET data=?,version=version+1 WHERE id=? AND version=?').bind(raw,id,version).run():await db().prepare('INSERT INTO records VALUES (?,1,?)').bind(crypto.randomUUID(),raw).run()
 return deny(result.meta.changes?204:409)
}
