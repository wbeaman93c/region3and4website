// TN Department of State grand divisions, matched to Census county FIPS (state 47).
const counties:Record<string,string>={"101":"Lewis","103":"Lincoln","109":"McNairy","111":"Macon","113":"Madison","117":"Marshall","119":"Maury","125":"Montgomery","127":"Moore","131":"Obion","133":"Overton","135":"Perry","137":"Pickett","141":"Putnam","147":"Robertson","149":"Rutherford","153":"Sequatchie","157":"Shelby","159":"Smith","161":"Stewart","165":"Sumner","167":"Tipton","169":"Trousdale","175":"Van Buren","177":"Warren","181":"Wayne","183":"Weakley","185":"White","187":"Williamson","189":"Wilson","003":"Bedford","005":"Benton","015":"Cannon","017":"Carroll","021":"Cheatham","023":"Chester","027":"Clay","031":"Coffee","033":"Crockett","037":"Davidson","039":"Decatur","041":"DeKalb","043":"Dickson","045":"Dyer","047":"Fayette","049":"Fentress","051":"Franklin","053":"Gibson","055":"Giles","061":"Grundy","069":"Hardeman","071":"Hardin","075":"Haywood","077":"Henderson","079":"Henry","081":"Hickman","083":"Houston","085":"Humphreys","087":"Jackson","095":"Lake","097":"Lauderdale","099":"Lawrence"}
const west=new Set('Benton Carroll Chester Crockett Decatur Dyer Fayette Gibson Hardeman Hardin Haywood Henderson Henry Lake Lauderdale Madison McNairy Obion Shelby Tipton Weakley'.split(' '))
export const regions=['Middle Tennessee','West Tennessee'] as const
type Area={geocode?:{SAME?:string[],UGC?:string[]},areaDesc?:string}
export function localArea({geocode,areaDesc}:Area, region:typeof regions[number]){
 const matches=(name:string)=>Boolean(name)&&west.has(name)===(region==='West Tennessee')
 const names=Object.values(counties).filter(matches)
 const ids=new Set<string>()
 const same=(geocode?.SAME??[]).map(String).filter(v=>/^\d{5,6}$/.test(v))
 const zones=geocode?.UGC??[]
 for(const v of same){
  const code=v.slice(-5)
  if(code==='47000')return region
  if(code.startsWith('47'))ids.add(code.slice(-3))
 }
 for(const v of zones)if(/^TNC\d{3}$/.test(v))ids.add(v.slice(-3))
 if(ids.size)return Array.from(ids).map(id=>counties[id]).filter(matches).sort().join(', ')
 // Some forecast zone alerts omit SAME. Match complete county names only.
 const labels=(areaDesc||'').split(';').map(s=>s.trim().replace(/,?\s+(TN|Tennessee)$/i,'').replace(/ County$/i,'').toLowerCase())
 if(labels.includes('tennessee'))return region
 return names.filter(n=>labels.includes(n.toLowerCase())).sort().join(', ')
}
