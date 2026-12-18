import catalog from './catalog.json'
export const groups=catalog.map(([title,...items])=>({title,items:items.map(s=>{const [name,unit='each']=s.split('/');return {name,unit}})}))
export const items=groups.flatMap(g=>g.items)
export const units=['each','bags','bottles','gallons','quarts','rolls','pairs','boxes','sets','kits','cases','packs','feet']
export const states:Record<string,string[]>={
 'Supply request':['Open','Approved','Denied','Ordered','Fulfilled'],
 'Broken equipment':['Open','In progress','Resolved'],
 'Supplies taken':['Recorded'],
 'Supply order':['Pending','Ordered','Received','Cancelled']
}
export const isPublic=(type:string)=>type==='Supply request'||type==='Broken equipment'
export const central=(dt:string)=>new Date(dt).toLocaleString('en-US',{timeZone:'America/Chicago',dateStyle:'short',timeStyle:'short'})+' CT'
