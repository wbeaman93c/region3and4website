import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
const env=process.env
const issues=[]
if(!env.RAILWAY_VOLUME_MOUNT_PATH&&(env.RAILWAY_ENVIRONMENT_ID||!env.DATA_DIR))issues.push('Attach a persistent volume to the web service at /data.')
if((env.OWNER_PASSWORD||'').length<6)issues.push('Set OWNER_PASSWORD to at least 6 characters in service Variables.')
if(env.SUPERVISOR_OWNER!==undefined)issues.push('Remove SUPERVISOR_OWNER. The owner name is reserved.')
if(Object.entries(env).some(([k,v])=>/^SUPERVISOR_[A-Z0-9_]+$/.test(k)&&v.length<16))issues.push('Remove unused SUPERVISOR_ variables or set their passwords to at least 16 characters.')
if(!issues.length){
 try{await import('./server.mjs')}
 catch(e){
  console.error('Startup failed',e.code||e.name,e.message?.slice(0,180))
  issues.push('The application could not start. Check deployment logs, volume permissions and database availability.')
 }
}
if(issues.length){
 console.error('SETUP REQUIRED:',issues.join(' '))
 createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  if(req.url==='/rsp-help-v7.png'){res.setHeader('Content-Type','image/png');res.end(readFileSync('dist/rsp-help-v7.png'));return}
  if(req.url==='/health'){res.end('Process running. Setup required.');return}
  res.statusCode=503
  if(req.url!=='/'){res.end('Service unavailable');return}
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>RSP setup</title><link rel="icon" type="image/png" sizes="32x32" href="/rsp-help-v7.png"><link rel="apple-touch-icon" href="/icon192.png?v=5"><body style="background:#091f35;color:white;font:17px/1.6 system-ui;max-width:560px;margin:12vh auto;padding:22px"><strong style="color:#dbf640">TENNESSEE RURAL SERVICE PATROL</strong><h1>Setup required</h1><p>Submissions are unavailable. No records are being collected.</p><ul>'+issues.map(x=>'<li>'+x+'</li>').join('')+'</ul><p>Apply changes in Railway, then redeploy this service.</p></body>')
 }).listen(Number(env.PORT||3000),'0.0.0.0')
}
