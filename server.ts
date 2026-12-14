import {change,checkStored,manage} from './accounts'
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
  const minimum=key==='OWNER_PASSWORD'?6:16
  if(!value||value.length<minimum)throw Error('Use a password of at least '+minimum+' characters for '+key)
  credentials.set(key==='OWNER_PASSWORD'?'owner':key.slice(11).toLowerCase(),value)
 }
}
if(!process.env.OWNER_PASSWORD||process.env.SUPERVISOR_OWNER)throw Error('Set OWNER_PASSWORD. The owner username is reserved.')
const sessions=new Map<string,{name:string,expires:number,temporary:boolean}>()
const digest=(v:string)=>createHash('sha256').update(v).digest()
const cookie='__Host-rsp'
const token=(req:any)=>req.headers.cookie?.match(/(?:^|; *)__Host-rsp=([a-f0-9]{64})(?:;|$)/)?.[1]
function username(req:any){
 const user=sessions.get(token(req))
 return user&&!user.temporary&&user.expires>Date.now()?user.name:''
}
function pending(req:any){
 const user=sessions.get(token(req))
 return user?.temporary&&user.expires>Date.now()?user.name:''
}
setInterval(()=>{for(const [key,user] of sessions)if(user.expires<=Date.now())sessions.delete(key)},600000).unref()
app.use((req,res,next)=>{
 res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':'no-store'})
 if(req.method==='POST'&&(req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site'])||req.headers.origin&&!(req.headers.origin==='null'&&req.headers['sec-fetch-site']==='same-origin')&&req.headers.origin!=='https://'+req.headers.host&&!(process.env.LOCAL_TEST==='1'&&!process.env.RAILWAY_ENVIRONMENT_ID&&req.headers.origin==='http://'+req.headers.host)))return res.sendStatus(403)
 next()
})
app.get('/version',(_,res)=>res.type('text/plain').send('RSP 7.0 | Owner minimum 6 characters | TDOT HELP icon | High-contrast shift bar'))
app.get('/health',(_,res)=>res.send('OK'))
const page=(message:string)=>'<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>RSP sign in</title><link rel="icon" type="image/png" sizes="32x32" href="/rsp-help-v7.png"><link rel="apple-touch-icon" href="/icon192.png?v=5"><style>body{background:#091f35;color:white;font:16px system-ui;margin:auto;max-width:370px;padding:10vh 24px}img{background:radial-gradient(white 62%,transparent 63%)}input,button{padding:13px;width:100%;box-sizing:border-box;margin:8px 0 20px;font:inherit;border:none;border-radius:7px}button{background:#dbf640;cursor:pointer;font-weight:bold}a{color:white}</style><img src="/tdot-help.webp" width="78" alt="HELP"><h1>Supervisor sign in</h1><p>'+message+'</p><form method="post"><label>Username<input name="user" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button>Sign in</button></form><a href="/">Return home</a></html>'
app.get('/login',(_,res)=>res.send(page('Tennessee Rural Service Patrol · RSP 7.0')))
app.post('/login',rateLimit({limit:40,windowMs:600000,skipSuccessfulRequests:true}),express.urlencoded({extended:false,limit:'3kb'}),(req,res)=>{
 const name=String(req.body?.user||'').trim().toLowerCase(),pass=credentials.get(name)
 const stored=checkStored(name,String(req.body?.password||""))
 const ok=timingSafeEqual(digest(String(req.body?.password||'')),digest(pass||''))
 if(stored?!stored.ok:(!pass||!ok))return res.status(401).send(page('Check your username and password.'))
 sessions.delete(token(req))
 const id=randomBytes(32).toString('hex')
 const temporary=!!stored?.temporary
 sessions.set(id,{name,temporary,expires:Date.now()+(temporary?600000:28800000)})
 res.cookie(cookie,id,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:temporary?600000:28800000}).redirect(303,temporary?'/password':'/')
})
app.get('/logout',(req,res)=>{
 sessions.delete(token(req))
 res.clearCookie(cookie,{httpOnly:true,secure:true,sameSite:'lax',path:'/'}).redirect('/')
})
function revoke(name:string){
 for(const [key,value] of sessions)if(value.name===name)sessions.delete(key)
}
const passwordPage=(error='')=>page(error).replace('Supervisor sign in','Set your password').replace(/<form.*?<\/form>/,'<form method="post"><label>New password (16 or more characters)<input type="password" minlength="16" maxlength="128" autocomplete="new-password" name="password" required></label><label>Confirm password<input type="password" name="confirm" maxlength="128" autocomplete="new-password" required></label><button>Save and return to sign in</button></form>').replace('href="/"','href="/logout"')
app.get('/password',(req,res)=>pending(req)?res.send(passwordPage()):res.redirect('/login'))
app.post('/password',express.urlencoded({extended:false,limit:'3kb'}),(req,res)=>{
 const name=pending(req)
 if(!name)return res.redirect(303,'/login')
 const pw=req.body?.password
 if(typeof pw!=='string'||pw.trim().length<16||pw.length>128||pw!==req.body.confirm||!change(name,pw))return res.status(400).send(passwordPage('Choose a different password with 16 to 128 characters and enter it twice.'))
 revoke(name)
 res.redirect(303,'/login')
})
app.post('/api/supervisors',rateLimit({limit:45,windowMs:60000}),express.json({limit:'2kb'}),(req,res)=>{
 if(username(req)!=='owner'||!req.is('application/json'))return res.sendStatus(403)
 return manage(req.body,res,credentials,revoke)
})
app.get('/ready',(_,res)=>res.send('Ready'))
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
