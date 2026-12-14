import {account,db,deny,reply,validPost} from '../auth'
export async function POST(req:Request){
 if(!validPost(req))return deny()
 const body=await req.json() as any
 if(!body||body.uid!==undefined)return deny()
 if(!req.headers.get('x-rsp-uid'))return reply({role:'operator',members:[],uid:''})
 const user=await account(req,true)
 if(!user)return deny(401)
 const members=user.role==='owner'?(await db().prepare("SELECT m.uid,m.email,m.role,s.temporary FROM members m LEFT JOIN supervisor_passwords s ON m.uid=s.uid WHERE m.role!='owner' ORDER BY m.email").all()).results:[]
 return reply({role:user.role,members,uid:user.uid})
}
