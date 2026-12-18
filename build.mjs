// Integrate with the site's current source at build time, retaining local login and time changes.
import {build as vite} from 'vite'
import {build as bundle} from 'esbuild'
import {readFileSync} from 'node:fs'
function replace(code, pattern, replacement) {
 if(!pattern.test(code))throw Error('Equipment integration could not find '+pattern)
 return code.replace(pattern,replacement)
}
await vite({plugins:[{name:'rsp-equipment',enforce:'pre',transform(source,id){
 if(!id.endsWith('/app/page.tsx'))return
 let code=replace(source,/\[\s*['"]weather['"]\s*,\s*['"]Weather['"]\s*,\s*CloudSun\s*\]/,"$&,['equipment','Equipment',SupplyIcon]")
 code=replace(code,/\{page\s*===\s*['"]traffic['"]\s*&&/,`{page==='equipment'&&(demo?<section className="panel">Exit example mode to use Equipment.</section>:role?<Supplies key={role} staff={manager}/>:<p>{error||'Checking access…'}</p>)}\n$&`)
 return "import Supplies from '../equipment/Supplies';import {Package as SupplyIcon} from 'lucide-react';\n"+code
}}]})
const source=readFileSync('server.ts','utf8')
const server=replace(source,/Object\.entries\(\{\s*access\s*,\s*log\s*,\s*notices\s*,?\s*\}\)/,'Object.entries({access,log,notices,equipment})')
await bundle({stdin:{contents:"import * as equipment from './equipment/route';\n"+server,loader:'ts',resolveDir:process.cwd(),sourcefile:'server.ts'},bundle:true,platform:'node',packages:'external',format:'esm',outfile:'server.mjs'})
