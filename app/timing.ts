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
 if(stay){
  // Extra time runs from the scheduled shift end (default 2230) to End Time. No minimum or maximum; End Time earlier than the shift end means it ran past midnight.
  const scheduled=minutes(r.shift||'22:30')
  const shiftEnd=scheduled<start?scheduled+1440:scheduled
  let end=clock
  while(end<shiftEnd)end+=1440
  const total=end-shiftEnd
  result.duration=Math.floor(total/60)+'h '+total%60+'m'
  return result
 }
 const nextDay=clock<start&&start>=morning&&clock<12*60
 const end=clock+(nextDay?1440:0)
 if(end<start){result.issue='Check the finish time. It appears to be before dispatch.';return result}
 const total=Math.min(end,morning+(start>=cutoff?1440:0))-start
 result.duration=Math.floor(total/60)+'h '+total%60+'m'
 return result
}
