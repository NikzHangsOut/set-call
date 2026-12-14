export type Scene = { id: string; number: string; description: string; time: string; location?: string; castIds?: string[] }
export type Cast = { id: string; name: string; character: string; time: string }
export type Sheet = { label?: string; date: string; location: string; call: string; scenes: Scene[]; cast: Cast[] }
export type Snapshot = { v: 1; madeAt: string; sheet: Sheet }
export const storageKey = 'set-call:v1'
export const rowLimit = 35
export const workspaceKey = 'set-call:workspace:v2'
export const sheetLimit = 180
export type SavedSheet = { id: string; sheet: Sheet; example?: boolean }
export const sample: Sheet = {
  label: 'Main unit', date: '2026-12-20', location: 'Harbour Studio, Kochi · Stage B', call: '07:00',
  scenes: [{id:'scene-a',number:'4A',description:'Arrival at the workshop',time:'09:15',location:'Workshop entrance',castIds:['cast-a']},{id:'scene-b',number:'12',description:'Workshop exterior',time:'08:45',location:'Harbor set, Stage B',castIds:['cast-b','cast-a']}],
  cast: [{id:'cast-a',name:'Ishan Menon',character:'Driver',time:'08:20'},{id:'cast-b',name:'Mira Nair',character:'Mechanic',time:'06:40'}],
}
export const blank: Sheet = { date:'', location:'', call:'', scenes:[], cast:[] }
export const timeOk = (t: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)
export function dateOk(t: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false
  const d = new Date(t+'T00:00:00Z')
  return Number.isFinite(+d) && d.toISOString().slice(0,10) === t
}
export const byTime = <T extends {time:string}>(items: readonly T[]) =>
  [...items].sort((a,b) => (timeOk(a.time) ? a.time : '99:99').localeCompare(timeOk(b.time) ? b.time : '99:99'))
export const errors = (s: Sheet): string[] => [
  ...(!dateOk(s.date) ? ['Enter a valid shoot date.'] : []),
  ...(!s.location.trim() ? ['Enter the shoot location.'] : []),
  ...(!timeOk(s.call) ? ['Enter the general call time.'] : []),
  ...s.scenes.flatMap((r,i) => !r.number.trim() || !r.description.trim() || !timeOk(r.time) ? [`Scene ${i+1}: enter a number, description, and time.`] : []),
  ...s.cast.flatMap((r,i) => !r.name.trim() || !r.character.trim() || !timeOk(r.time) ? [`Cast entry ${i+1}: enter a name, character, and call time.`] : []),
]
const rec = (x:unknown): x is Record<string,unknown> => !!x && typeof x==='object' && !Array.isArray(x)
const str = (x:unknown,n:number): x is string => typeof x==='string' && x.length<=n
function rows<T extends {id:string}>(v:unknown, test:(x:unknown)=>x is T): v is T[] {
  return Array.isArray(v) && v.length<=rowLimit && v.every(test) && new Set(v.map(x=>x.id)).size===v.length
}
export function isSheet(s:unknown): s is Sheet {
  return rec(s) && (s.label===undefined || str(s.label,70)) && str(s.date,10) && str(s.location,160) && str(s.call,5)
    && rows(s.scenes,(r): r is Scene => rec(r) && str(r.id,80) && str(r.number,24) && str(r.description,160) && str(r.time,5) && (r.location===undefined || str(r.location,160)) && (r.castIds===undefined || Array.isArray(r.castIds) && r.castIds.length<=rowLimit && r.castIds.every(id=>str(id,80)) && new Set(r.castIds).size===r.castIds.length))
    && rows(s.cast,(r): r is Cast => rec(r) && str(r.id,80) && str(r.name,80) && str(r.character,80) && str(r.time,5))
}
export function snapshotHash(sheet:Sheet, madeAt=new Date().toISOString()){
  const bytes = new TextEncoder().encode(JSON.stringify({v:1,madeAt,sheet}))
  const payload=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
  const hash='#sheet='+payload
  if (hash.length>7000) throw new Error('This sheet is too long for a link. Try Print / Save PDF instead.')
  return hash
}
export function readSnapshot(hash:string): Snapshot|null {
  if(!/^#sheet=[A-Za-z0-9_-]+$/.test(hash)||hash.length>7000)return null
  try {
    const json = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(hash.slice(7).replace(/-/g,'+').replace(/_/g,'/')), x=>x.charCodeAt(0)))) as unknown
    return rec(json) && json.v===1 && str(json.madeAt,32) && Number.isFinite(Date.parse(json.madeAt)) && isSheet(json.sheet) && errors(json.sheet).length===0 ? json as Snapshot : null
  } catch { return null }
}
export function dateLabel(t:string) {
  return dateOk(t) ? new Intl.DateTimeFormat('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(t+'T00:00:00Z')) : 'Date not set'
}


export function readWorkspace(raw:string|null, legacy:string|null): SavedSheet[] {
 if(raw!==null) {
  const parsed:unknown=JSON.parse(raw)
  if(!Array.isArray(parsed) || parsed.length>sheetLimit || !parsed.every(x=>rec(x) && str(x.id,80) && isSheet(x.sheet) && (x.example===undefined || typeof x.example==='boolean')) || new Set(parsed.map(x=>x.id)).size!==parsed.length) throw new Error('Invalid workspace')
  return parsed as SavedSheet[]
 }
 if(legacy!==null) {
  const sheet:unknown=JSON.parse(legacy)
  if(!isSheet(sheet))throw new Error('Invalid older draft')
  return [{id:'migrated',sheet}]
 }
 return [{id:'sample',sheet:sample,example:true}]
}
export function saveEntry(items:SavedSheet[],entry:SavedSheet):SavedSheet[] {
 return items.some(x=>x.id===entry.id) ? items.map(x=>x.id===entry.id?entry:x) : [...items,entry]
}
export const removeEntry = (items:SavedSheet[],id:string):SavedSheet[] => items.filter(entry=>entry.id!==id)
export class DraftConflict extends Error {}
export class CalendarFull extends Error {}

// Apply one change against the latest workspace, not the tab's older calendar.
export function changeEntry(latest:SavedSheet[],id:string,expected:SavedSheet|undefined,replacement:SavedSheet|undefined):SavedSheet[] {
 const current=latest.find(entry=>entry.id===id)
 if(JSON.stringify(current)!==JSON.stringify(expected))throw new DraftConflict(
  current ? 'This sheet changed in another tab.' : 'This sheet was deleted in another tab.'
 )
 if(!expected && replacement && latest.length>=sheetLimit)throw new CalendarFull('This browser has reached the sheet limit.')
 return replacement ? saveEntry(latest,replacement) : removeEntry(latest,id)
}

export function sheetsForDay(items:SavedSheet[],day:string):SavedSheet[] {
 return [...items.filter(x=>x.sheet.date===day)].sort((a,b)=>(a.sheet.call||'99:99').localeCompare(b.sheet.call||'99:99'))
}
export const assignedCast = (scene:Scene, cast:Cast[])=>cast.filter(person=>scene.castIds?.includes(person.id))
export function removeCast(sheet:Sheet,id:string):Sheet {
 return {...sheet,cast:sheet.cast.filter(c=>c.id!==id),scenes:sheet.scenes.map(s=>({...s,castIds:s.castIds?.filter(x=>x!==id)}))}
}
export function localDate(d=new Date()):string {
 return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function daysOfMonth(month:string):{offset:number; days:string[]} {
 const first=new Date(month+'-01T00:00:00Z')
 const next=new Date(first);next.setUTCMonth(next.getUTCMonth()+1,0)
 return {offset:first.getUTCDay(),days:Array.from({length:next.getUTCDate()},(_,i)=>month+'-'+String(i+1).padStart(2,'0'))}
}
export function moveMonth(month:string,offset:number):string {
 const first=new Date(month+'-01T00:00:00Z');first.setUTCMonth(first.getUTCMonth()+offset)
 return first.toISOString().slice(0,7)
}
