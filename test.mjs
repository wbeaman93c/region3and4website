import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const superpass=randomUUID(),dir=mkdtempSync(tmpdir()+'/rsp-'),password=randomUUID().slice(0,6),base='http://127.0.0.1:34179'
let child
async function start(){
 child=spawn(process.execPath,['boot.mjs'],{env:{PATH:process.env.PATH,RAILWAY_VOLUME_MOUNT_PATH:dir,RAILWAY_ENVIRONMENT_ID:'test',OWNER_PASSWORD:password,SUPERVISOR_TEST:superpass,PORT:'34179'},stdio:'inherit'})
 for(let i=0;i<80;i++){
  if(child.exitCode!==null)throw Error('Startup failed')
  if(await fetch(base+'/ready').then(r=>r.ok).catch(()=>false))return
  await new Promise(r=>setTimeout(r,80))
 }
 throw Error('Server did not respond')
}
async function stop(){if(child?.exitCode===null){child.kill();await once(child,'exit')}}
async function login(user,pw){
 const res=await fetch(base+'/login',{method:'POST',redirect:'manual',body:new URLSearchParams({user,password:pw})})
 assert.equal(res.status,303)
 return res.headers.get('set-cookie').split(';')[0]
}
async function api(path,code,cookie='',data){
 const res=await fetch(base+'/api/'+path,{method:data?'POST':'GET',headers:{cookie,'content-type':'application/json','x-rsp-uid':'owner','oai-authenticated-user-id':'owner'},body:JSON.stringify(data)})
 assert.equal(res.status,code,path+' '+res.status)
 if(code===200)return res.json()
}
try{
 await start()
 assert.match(await (await fetch(base+'/version')).text(),/Owner minimum 6/)
 for(const path of ['/','/login']){
  const html=await (await fetch(base+path)).text()
  assert.match(html,/rsp-help-v7.png/)
 }
 assert.equal((await fetch(base+'/rsp-help-v7.png')).headers.get('content-type'),'image/png')
 const owner=await login('owner',password),test=await login('test',superpass)
 assert.equal((await api('access',200,owner,{})).role,'owner')
 assert.equal((await api('access',200,test,{})).role,'operator')
 await api('supervisors',200,owner,{uid:'test',action:'enable'})
 const active=await login('test',superpass)
 await api('log',403)
 await api('log',204,'',{region:'3',operator:'Example',incident:'123',unit:'8301',dispatch:'23:40',date:'2026-12-10',kind:'event',arrival:'23:50',end:'00:01',home:'00:20'})
 assert.equal((await api('log',200,active)).length,1)
 const draft={...(await api('notices',200)).bulletin,section:'bulletin',title:'Updated'}
 await api('notices',403,'',draft)
 await api('notices',403,test,draft)
 await api('notices',200,owner,draft)
 await api('notices',409,owner,draft)
 const create={uid:'New.User',action:'create'}
 for(const v of ['',active])await api('supervisors',403,v,create)
 await api('supervisors',400,owner,{...create,uid:'OWNER'})
 const {password:temp}=await api('supervisors',200,owner,create)
 await api('supervisors',409,owner,create)
 const pending=await login('new.user',temp)
 await api('log',403,pending)
 const final=randomUUID()
 const changed=await fetch(base+'/password',{method:'POST',redirect:'manual',headers:{cookie:pending},body:new URLSearchParams({password:final,confirm:final})})
 assert.equal(changed.status,303)
 const fresh=await login('new.user',final)
 await api('log',200,fresh)
 for(const section of ['bulletin','safety','recognition','events']){
  const current=(await api('notices',200))[section]
  const update={...current,section,message:'Published by supervisor'}
  await api('notices',200,fresh,update)
  assert.equal((await api('notices',200))[section].message,update.message)
 }
 await api('supervisors',403,fresh,{uid:'test',action:'disable'})
 await api('access',403,fresh,{uid:'new.user',role:'owner'})
 await api('supervisors',200,owner,{...create,action:'disable'})
 await api('log',403,fresh)
 await api('notices',403,fresh,draft)
 await api('supervisors',200,owner,{...create,action:'enable'})
 await stop();await start()
 const restored=await login('new.user',final)
 await api('log',200,restored)
 await api('supervisors',200,await login('owner',password),{...create,action:'reset'})
 await api('log',403,restored)
 const denied=await fetch(base+'/login',{method:'POST',redirect:'manual',body:new URLSearchParams({user:'new.user',password:final})})
 assert.equal(denied.status,401)
 assert.equal((await api('notices',200)).bulletin.title,'Updated')
 await api('log',403,owner)
 assert.equal((await api('log',200,await login('owner',password))).length,1)
 console.log('Passed sign-in, permissions, submission, publishing, conflict, restart and session checks.')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
