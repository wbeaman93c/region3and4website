import {account,db,deny,reply,validPost} from '../auth'
import {defaults,type Section} from '../../notices'
export async function GET(){
 const result={...defaults}
 const {results}=await db().prepare('SELECT section,title,message,extra,revision FROM notices').all()
 for(const {section,...row} of results)if(Object.hasOwn(defaults,section))result[section as Section]=row
 return reply(result)
}
export async function POST(req:Request){
 if(!validPost(req)||(await account(req))?.role!=='owner')return deny()
 const body=await req.json().catch(()=>null) as Record<string,unknown>|null
 if(typeof body?.section!=='string'||!Object.hasOwn(defaults,body.section))return deny(400)
 const {section,revision}=body
 if(typeof revision!=="number"||!Number.isSafeInteger(revision)||revision<0||typeof body.title!=='string'||body.title.length>80||
 typeof body.message!=='string'||body.message.length>1500||typeof body.extra!=='string'||body.extra.length>350)return deny(400)
 const primary=section==='bulletin'||section==='safety'
 const title=primary?body.title.trim():'', message=body.message.trim(),extra=section==='bulletin'?body.extra.trim():''
 if(primary&&(!title||!message))return deny(400)
 const sql=revision===0?'INSERT OR IGNORE INTO notices(title,message,extra,section,revision) VALUES(?,?,?,?,1)':
 'UPDATE notices SET title=?,message=?,extra=?,revision=revision+1 WHERE section=? AND revision=?'
 const values=[title,message,extra,section]
 const change=await db().prepare(sql).bind(...(revision?[...values,revision]:values)).run()
 if(!change.meta.changes)return deny(409)
 return reply({title,message,extra,revision:revision+1})
}
