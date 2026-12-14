const cutoff=22*60+30, morning=6*60
const minutes=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3))
export function timing(r:Record<string,string>){
 const result={issue:'',duration:'',switchTo:''}
 if(!r.dispatch)return result
 const start=minutes(r.dispatch)
 const overnight=start>=cutoff||start<morning
 const stay=r.kind==='stay'
 if(stay===overnight){
  result.switchTo=overnight?'event':'stay'
  result.issue=overnight?'Dispatches from 2230 through 0559 are On-Call.':'Dispatches from 0600 through 2229 qualify as Stay-Overs only if work continues past 2230.'
  return result
 }
 const finish=stay?r.end:r.home||r.end
 if(!finish)return result
 const clock=minutes(finish)
 const nextDay=clock<start&&start>=morning&&clock<12*60
 const end=clock+(nextDay?1440:0)
 if(end<start){result.issue='Check the finish time. It appears to be before dispatch.';return result}
 if(stay&&end<=cutoff){result.issue='A Stay-Over must end after 2230.';return result}
 const total=stay?end-cutoff:Math.min(end,morning+(start>=cutoff?1440:0))-start
 result.duration=Math.floor(total/60)+'h '+total%60+'m'
 return result
}
