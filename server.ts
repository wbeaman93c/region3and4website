import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto'
import * as log from './app/api/log/route'
import * as notices from './app/api/notices/route'
import * as access from './app/api/access/route'
const app=express()
app.disable('x-powered-by')
const credentials=new Map<string,string>()
for(const [key,value] of Object.entries(process.env)){
 if(key==='OWNER_PASSWORD'||/^SUPERVISOR_[A-Z0-9_]+$/.test(key)){
  if(!value||value.length<16)throw Error('Use a password of at least 16 characters for '+key)
  credentials.set(key==='OWNER_PASSWORD'?'owner':key.slice(11).toLowerCase(),value)
 }
}
if(!process.env.OWNER_PASSWORD||process.env.SUPERVISOR_OWNER)throw Error('Set OWNER_PASSWORD. The owner username is reserved.')
const sessions=new Map<string,{name:string,expires:number}>()
const digest=(v:string)=>createHash('sha256').update(v).digest()
const cookie='__Host-rsp'
const token=(req:any)=>req.headers.cookie?.match(/(?:^|; *)__Host-rsp=([a-f0-9]{64})(?:;|$)/)?.[1]
function username(req:any){
 const user=sessions.get(token(req))
 return user&&user.expires>Date.now()?user.name:''
}
setInterval(()=>{for(const [key,user] of sessions)if(user.expires<=Date.now())sessions.delete(key)},600000).unref()
app.use((req,res,next)=>{
 res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':'no-store'})
 if(req.method==='POST'&&(req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site'])||req.headers.origin&&req.headers.origin!=='https://'+req.headers.host&&!(process.env.LOCAL_TEST==='1'&&!process.env.RAILWAY_ENVIRONMENT_ID&&req.headers.origin==='http://'+req.headers.host)))return res.sendStatus(403)
 next()
})
app.get('/health',(_,res)=>res.send('OK'))
const page=(message:string)=>'<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>RSP sign in</title><style>body{background:#091f35;color:white;font:16px system-ui;margin:auto;max-width:370px;padding:10vh 24px}input,button{padding:13px;width:100%;box-sizing:border-box;margin:8px 0 20px;font:inherit;border:none;border-radius:7px}button{background:#dbf640;cursor:pointer;font-weight:bold}a{color:white}</style><img src="/tdot-help.webp" width="78" alt="HELP"><h1>Supervisor sign in</h1><p>'+message+'</p><form method="post"><label>Username<input name="user" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button>Sign in</button></form><a href="/">Return home</a></html>'
app.get('/login',(_,res)=>res.send(page('Tennessee Rural Service Patrol')))
app.post('/login',rateLimit({limit:20,windowMs:600000}),express.urlencoded({extended:false,limit:'3kb'}),(req,res)=>{
 const name=String(req.body?.user||'').trim().toLowerCase(),pass=credentials.get(name)
 const ok=timingSafeEqual(digest(String(req.body?.password||'')),digest(pass||''))
 if(!ok||!pass)return res.status(401).send(page('Check your username and password.'))
 sessions.delete(token(req))
 const id=randomBytes(32).toString('hex')
 sessions.set(id,{name,expires:Date.now()+28800000})
 res.cookie(cookie,id,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:28800000}).redirect(303,'/')
})
app.get('/logout',(req,res)=>{
 sessions.delete(token(req))
 res.clearCookie(cookie,{httpOnly:true,secure:true,sameSite:'lax',path:'/'}).redirect('/')
})
app.use('/api',express.text({type:'application/json',limit:'20kb'}))
const limit=rateLimit({limit:120,windowMs:60000})
for(const [name,route] of Object.entries({access,log,notices})){
 const run=async(req:any,res:any)=>{
  const headers=new Headers()
  const uid=username(req)
  if(uid)headers.set('x-rsp-uid',uid)
  if(req.is('application/json'))headers.set('content-type','application/json')
  const request=new Request('https://rsp.local/api/'+name,{method:req.method,headers,body:req.method==='POST'?req.body:undefined})
  const response=await route[req.method](request)
  response.headers.forEach((v,k)=>res.set(k,v))
  res.status(response.status).send(Buffer.from(await response.arrayBuffer()))
 }
 if('GET' in route)app.get('/api/'+name,run)
 app.post('/api/'+name,limit,run)
}
app.use(express.static('dist'))
app.use((err:any,req:any,res:any,next:any)=>res.sendStatus(err instanceof SyntaxError?400:500))
app.listen(Number(process.env.PORT||3000),'0.0.0.0')
