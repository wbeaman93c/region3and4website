import {account,db,deny,reply,validPost} from '../auth'
export async function POST(req:Request){
 if(!validPost(req))return deny()
 const body=await req.json() as any
 if(!req.headers.get('x-rsp-uid'))return body.uid===undefined?reply({role:'operator',members:[],uid:''}):deny()
 const user=await account(req,true)
 if(!user)return deny(401)
 if(body.uid!==undefined){
  if(user.role!=='owner'||typeof body.uid!=='string'||!['operator','supervisor'].includes(body.role))return deny()
  const change=await db().prepare("UPDATE members SET role=? WHERE uid=? AND role!='owner'").bind(body.role,body.uid).run()
  if(!change.meta.changes)return deny()
 }
 const members=user.role==='owner'?(await db().prepare("SELECT uid,email,role FROM members WHERE role!='owner' ORDER BY email").all()).results:[]
 return reply({role:user.role,members,uid:user.uid})
}
