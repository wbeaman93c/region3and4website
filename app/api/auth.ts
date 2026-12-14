import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
const dir=process.env.RAILWAY_VOLUME_MOUNT_PATH||process.env.DATA_DIR
if(!dir||process.env.RAILWAY_ENVIRONMENT_ID&&!process.env.RAILWAY_VOLUME_MOUNT_PATH)throw Error('Mount a Railway volume at /data before starting.')
mkdirSync(dir,{recursive:true})
export const sql=new DatabaseSync(join(dir,'operations.sqlite'))
sql.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS migrations(name TEXT PRIMARY KEY)')
for(const name of readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort()){
 if(sql.prepare('SELECT name FROM migrations WHERE name=?').get(name))continue
 sql.exec('BEGIN')
 sql.exec(readFileSync(join('drizzle',name),'utf8'))
 sql.prepare('INSERT INTO migrations VALUES (?)').run(name)
 sql.exec('COMMIT')
}
export const db=()=>({prepare(s:string){
 const q=sql.prepare(s)
 return {bind(...args:any[]){return {first:()=>q.get(...args),run:()=>({meta:q.run(...args)})}},all:()=>({results:q.all()})}
}})
export const deny=(status=403)=>new Response(null,{status,headers:{'Cache-Control':'private, no-store'}})
export const reply=(data:unknown)=>Response.json(data,{headers:{'Cache-Control':'private, no-store'}})
export const validPost=(req:Request)=>req.headers.get('content-type')==='application/json'
export async function account(req:Request,join=false){
 const uid=req.headers.get('x-rsp-uid')
 if(!uid)return null
 if(join)sql.prepare('INSERT OR IGNORE INTO members(uid,email,role) VALUES (?,?,?)').run(uid,uid,uid==='owner'?'owner':'operator')
 return sql.prepare('SELECT uid,role FROM members WHERE uid=?').get(uid)
}
export const manager=(user:any)=>user?.role==='owner'||user?.role==='supervisor'
