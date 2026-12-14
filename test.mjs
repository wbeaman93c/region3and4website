import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const superpass=randomUUID(),dir=mkdtempSync(tmpdir()+'/rsp-'),password=randomUUID(),base='http://127.0.0.1:34179'
let child
async function start(){
 child=spawn(process.execPath,['server.mjs'],{env:{PATH:process.env.PATH,DATA_DIR:dir,OWNER_PASSWORD:password,SUPERVISOR_TEST:superpass,PORT:'34179'},stdio:'inherit'})
 for(let i=0;i<80;i++){
  if(child.exitCode!==null)throw Error('Startup failed')
  if(await fetch(base+'/health').then(r=>r.ok).catch(()=>false))return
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
 const owner=await login('owner',password),test=await login('test',superpass)
 assert.equal((await api('access',200,owner,{})).role,'owner')
 assert.equal((await api('access',200,test,{})).role,'operator')
 await api('access',200,owner,{uid:'test',role:'supervisor'})
 await api('log',403)
 await api('log',204,'',{region:'3',operator:'Example',incident:'123',unit:'8301',dispatch:'23:40',date:'2026-12-10',kind:'event',arrival:'23:50',end:'00:01',home:'00:20'})
 assert.equal((await api('log',200,test)).length,1)
 const draft={...(await api('notices',200)).bulletin,section:'bulletin',title:'Updated'}
 await api('notices',403,'',draft)
 await api('notices',403,test,draft)
 await api('notices',200,owner,draft)
 await api('notices',409,owner,draft)
 await stop();await start()
 assert.equal((await api('notices',200)).bulletin.title,'Updated')
 await api('log',403,owner)
 assert.equal((await api('log',200,await login('owner',password))).length,1)
 console.log('Passed sign-in, permissions, submission, publishing, conflict, restart and session checks.')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
