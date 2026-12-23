// The second column is a numeric target only when the contract gives a count.
// The third column is an optional or conditional applicability marker.
const sections=[
['Readiness','A.6(b–e) · A.11(d)',`Operator pre-trip record verified for the shift||conditional
Safety items operational
Tools and equipment secure in the bed and compartments
Previous shift’s expendables checked and replenished as needed
Seat belts operate at every seating position
Log meter calibrated
Truck configuration • 8,501+ lb GVWR, full-size ¾–1 ton, extended four-door cab, long bed
Maintenance and mechanical records accessible`],
['Markings & warnings','A.7 · Attachments F and G',`Fluorescent yellow body, decals clean, legible and unobstructed
Current RSP logos on both front doors and HELP sign on rear
Reversed HELP lettering up front and required side markings
Black-on-white truck numbers at rear and ahead of both front doors
2-inch red and white reflective door tape
Rear chevrons • 6-inch yellow and black, 45°, at least 50% rear vertical coverage
Roof bar • front and rear red and white, red predominant, separately controllable
Day and night light bar settings • 50–60% and 25–30% duty cycles
Red and white side warning lights
Work area lights and white underbody scene lights in Park
360° rotating spotlight
Cab lights and switched dome light
Full-matrix DMS above light bar • in-cab programming, raise/lower, manual backup, lights visible
Reverse alarm and vehicle horn
Electronic siren, air horn and PA • 100 W minimum and external speaker`],
['Communications','A.6 · A.10 · Attachment F',`Handheld radio • primary voice communications
Emergency alert and location capability verified without sending a distress alert
VHF maintenance radio
TACN trunked radio
Working cell phone with hands-free equipment
In-vehicle phone charger
4G/5G data, Wi-Fi and C-V2X capability
State fleet telematics and application
In-place camera and dash video access
AVL, SmartWay or third-party navigation alert system`],
['Traffic & recovery','Attachment F §1',`Reflective TDOT traffic cones|24
Cone storage accessible
Sequential LED flares|24
48-inch approved reflective fluorescent pink roll-up signs|4
Folding aluminum sign stands|4
Nylon towing straps with hooks and clevises • 10,000 lb|2
Rubber front push bumper
Frame hitch or pintle adapter • combination ball and hook, 5,000 lb minimum
Grade 8 safety and working chains • 10 ft, hooks and clevises|4
Chocks or 4 × 4 wood wedges|2
Flexible-spout funnels|2
Front and rear 12V booster outlets
110V inverter
Jump-start equipment for personal and commercial vehicles
Booster cable set • 2-gauge or heavier, 25 ft minimum, adapted clamps
Aluminum hydraulic floor jack • 3 tons minimum
Air compressor with reservoir, tire hoses and fittings`],
['Hand & power tools','Attachment F §2',`Square-end D-handle shovel
Round-end D-handle spade
24-inch push broom
Gas or battery blower
Four-way lug wrenches • one metric and one standard
Hubcap and wheel lock removal kit
Emergency lug nut removal set
SUV and pickup spare tire removal kit
Pry bar • 36 inches minimum
Second pry bar • 56 inches minimum
Air or cordless impact wrench • metric and standard socket sets
Bolt cutters • 24 inches minimum
Toolbox with flathead drivers • ⅛, 3/16, ¼ and 5/16 inch
Phillips drivers • #1 and #2
24-piece star driver set
Wire cutters
8-inch and 12-inch adjustable wrenches
Socket, open-end and box sets • 5/16–¾ inch and 8–19 mm
Ball peen hammer
Sledgehammer
Rubber mallet
Tire pressure gauge
Heavy-duty flashlight and traffic wand with spare batteries
Binoculars
Cordless tools with spare batteries or chargers where replacing air tools||conditional
Reciprocating saw`],
['Safety & medical','Attachment F §§2–3',`USDOT Emergency Response Guidebook or phone app
Leather gloves
Heavy-duty rubber gloves
Box of latex gloves
Safety eyewear and face protection
Stocked first responder kit
Trauma kit with blankets
AED kit
Stop the Bleed kit
10 lb ABC extinguishers • intact seals or tested, resealed and certified|2`],
['Supplies','Attachment F §§2–3',`Electrical tape • 20-yard roll
Duct tape • 20-yard roll
Mechanic’s wire • 25-foot roll
½-inch rope • 50 ft
Clean shop rags, paper towels or equivalent
Hand cleaner
Diesel • 1 and 5 gallons in approved, labeled safety cans or tanks
Gasoline • 1 and 5 gallons in approved, labeled safety cans or tanks
SAE 30 and 2-cycle oil for tools • quarts|3
Radiator water • labeled container, gallons|5
Highway wet flares • 30-minute minimum|48
Oil Dry • spill absorbent, bags|10
Assorted bungees • one set
Chilled, individually sealed water bottles • 16 oz minimum|12
Current printed Rural Service Patrol SOG
State-approved RSP survey cards|50`],
['Optional equipment','Attachment F §§1 and 3',`MASH-compliant trailer mounted attenuator and truck towing capability||optional
Automated debris removal system||optional
Portable EV charger • charged, stowed and compatible||optional
Vehicle spill kit • 10 oz PND putty or equivalent||optional
Spill pads • minimum 15 × 18 inches|15|optional
Spill poly socks • 4 ft|3|optional`]]
export const groups=sections.map(([title,ref,raw],i)=>({title,ref,items:raw.split('\n').map((line,j)=>{
 const [name,n,mode]=line.split('|')
 return {id:i+'-'+j,name,min:Number(n)||0,mode:mode||'required'}
})}))
export const list=groups.flatMap(g=>g.items)
export const valid=(c:any,a:any)=>a&&(a.s==='na'?c.mode!=='required':(a.s==='ok'||a.s==='issue')&&(!c.min||Number.isInteger(a.n)&&a.n>=0&&a.n<=9999&&(a.s==='issue'||a.n>=c.min)))
export const choices=['Spot inspection','Shift check','Reinspection']
export const disposition=['No issues found','Follow-up needed','Corrected on site','Removed from service']
export const timeCT=(t:string)=>new Date(t).toLocaleString('en-US',{timeZone:'America/Chicago',dateStyle:'short',timeStyle:'short'})+' CT'
