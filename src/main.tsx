import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { assignedCast, blank, byTime, CalendarFull, changeEntry, dateLabel, dateOk, DraftConflict, errors, readSnapshot, readWorkspace, removeCast, rowLimit, sample, snapshotHash, storageKey, timeOk, workspaceKey, type Cast, type SavedSheet, type Scene, type Sheet } from './model'
import { Calendar } from './Calendar'
import './style.css'

const inputTime = (value:string) => timeOk(value) ? value : '—'
const uid = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
const sampleLabel = 'Fictional sample'
function loadDraft(): {entries:SavedSheet[]; warning:string} {
 try {return {entries:readWorkspace(localStorage.getItem(workspaceKey),localStorage.getItem(storageKey)),warning:''}}
 catch {return {entries:[{id:'sample',sheet:sample,example:true}],warning:'The saved calendar couldn’t be loaded. Showing the fictional sample instead.'}}
}
function Reader({sheet}:{sheet:Sheet}) {
 return <article className="paper" aria-label="Shoot call sheet">
  <div className="hero"><div className="hero-info"><p className="eyebrow">{sheet.label?.trim()||'Film call sheet'}</p><h1>{dateLabel(sheet.date)}</h1><p className="location">{sheet.location.trim() || 'Location not set'}</p></div><div className="call"><span>General call</span><strong>{inputTime(sheet.call)}</strong><small>Shoot-local time</small></div></div>
  <div className="lists">
   <section className="list" aria-labelledby="cast-heading"><div className="section-title"><h2 id="cast-heading">Cast calls</h2><span>{sheet.cast.length} {sheet.cast.length===1?'person':'people'}</span></div>
    {sheet.cast.length ? <ul>{byTime(sheet.cast).map(r=><li key={r.id}><span className="time">{inputTime(r.time)}</span><div><strong>{r.name.trim()||'Unnamed cast member'}</strong><span>{r.character.trim()||'Character not set'}</span></div></li>)}</ul>:<p className="empty">No cast calls yet.</p>}
   </section>
   <section className="list" aria-labelledby="scenes-heading"><div className="section-title"><h2 id="scenes-heading">Scenes</h2><span>{sheet.scenes.length} {sheet.scenes.length===1?'scene':'scenes'}</span></div>
    {sheet.scenes.length ? <ul>{byTime(sheet.scenes).map(r=><li key={r.id}><span className="time">{inputTime(r.time)}</span><div><strong>Scene {r.number.trim()||'—'}</strong><span>{r.description.trim()||'Description not set'}</span><span className="scene-location">{r.location?.trim() || sheet.location.trim() || 'Location not set'}</span><div className="scene-cast">{assignedCast(r,sheet.cast).length?assignedCast(r,sheet.cast).map(person=><span className="scene-chip" key={person.id}>{person.name.trim() || 'Unnamed cast member'}</span>):<span className="scene-empty">No cast assigned</span>}</div></div></li>)}</ul>:<p className="empty">No scenes yet.</p>}
   </section>
  </div>
  <footer className="paper-footer">Call and scene times are local to the shoot.</footer>
 </article>
}
function Field({label,value,onChange,type='text',limit,placeholder}:{label:string;value:string;onChange:(s:string)=>void;type?:string;limit?:number;placeholder?:string}) {
 return <label>{label}<input type={type} value={value} maxLength={limit} placeholder={placeholder} onChange={ev=>onChange(ev.target.value)} required /></label>
}
function App(){
 const [init]=useState(loadDraft)
 const [entries,setEntries]=useState(init.entries)
 const [hash,setHash]=useState(location.hash)
 const [mode,setMode]=useState<'read'|'edit'>('read')
 const [calendarAnchor,setCalendarAnchor]=useState('')
 const [save,setSave]=useState(init.warning)
 const [message,setMessage]=useState('')
 const [calendarNotice,setCalendarNotice]=useState('')
 const [conflict,setConflict]=useState(false)
 const [manual,setManual]=useState('')
 const [violations,setViolations]=useState<string[]>([])
 const editHeading=useRef<HTMLHeadingElement>(null)
 const shared=hash.startsWith('#sheet=')
 const snap=shared?readSnapshot(hash):null
 const demo=hash==='#sample'
 const readOnly=demo||shared
 const active=hash.startsWith('#draft=')?entries.find(e=>encodeURIComponent(e.id)===hash.slice(7)):undefined
 const draft=active?.sheet??blank
 const example=active?.example
 const sheet=demo?sample:snap?.sheet??draft
 useEffect(()=>{const set=()=>{setHash(location.hash);setMode('read');setMessage('');setManual('');setViolations([])};addEventListener('hashchange',set);return ()=>removeEventListener('hashchange',set)},[])
 useEffect(()=>{if(mode==='edit')editHeading.current?.focus()},[mode])
 function navigate(next:string,view:'read'|'edit'='read'){
   setCalendarNotice('')
   if(!next && active && dateOk(active.sheet.date))setCalendarAnchor(active.sheet.date)
   if(next!==hash && conflict){setConflict(false);setSave('')}
   window.history.pushState(null,'',location.pathname+location.search+next)
   setHash(next);switchMode(view);window.scrollTo(0,0)
 }
 function commitEntry(id:string,expected:SavedSheet|undefined,replacement:SavedSheet|undefined){
   const latest=readWorkspace(localStorage.getItem(workspaceKey),localStorage.getItem(storageKey))
   const next=changeEntry(latest,id,expected,replacement)
   localStorage.setItem(workspaceKey,JSON.stringify(next))
   setEntries(next);setViolations([]);setMessage('');setManual('')
 }
 function reportWriteError(err:unknown,inCalendar=false){
   const text=err instanceof DraftConflict
     ? err.message+' Nothing was overwritten. Reload to see the latest calendar.'
     : err instanceof CalendarFull ? err.message
     : 'Changes weren’t saved. Browser storage is unavailable, unreadable, or full.'
   if(inCalendar)setCalendarNotice(text)
   else {setSave(text);setConflict(err instanceof DraftConflict)}
 }
 function create(day:string){
   const id=uid()
   try {
     commitEntry(id,undefined,{id,sheet:{...blank,date:day}})
     setSave('Saved in this browser');setConflict(false)
     navigate('#draft='+encodeURIComponent(id),'edit')
   } catch(err){reportWriteError(err,true)}
 }
 function deleteSheet(entry:SavedSheet){
   const name=entry.sheet.label?.trim()||'Untitled call sheet'
   const day=dateOk(entry.sheet.date)?' ('+dateLabel(entry.sheet.date)+')':''
   if(!window.confirm(`Delete “${name}”${day} from this browser? This can’t be undone. Shared snapshots and PDFs are not affected.`))return
   try {
     commitEntry(entry.id,entry,undefined)
     setSave('');setConflict(false)
     setCalendarNotice(`Deleted “${name}” from this browser.`)
     requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('#selected-day + .sheet-list button, .calendar-quick .primary')?.focus())
   } catch(err){reportWriteError(err,true)}
 }
 function update(next:Sheet){
   if(!active)return
   try {
     commitEntry(active.id,active,{id:active.id,sheet:next})
     setSave('Saved in this browser');setConflict(false)
   } catch(err){reportWriteError(err)}
 }
 function edit(k:'date'|'location'|'call'|'label',value:string){update({...draft,[k]:value})}
 function editScene(id:string,patch:Partial<Scene>){update({...draft,scenes:draft.scenes.map(r=>r.id===id?{...r,...patch}:r)})}
 function editCast(id:string,patch:Partial<Cast>){update({...draft,cast:draft.cast.map(r=>r.id===id?{...r,...patch}:r)})}
 function toggleCast(row:Scene,id:string){
  const ids=row.castIds??[]
  editScene(row.id,{castIds:ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]})
 }
 function switchMode(to:'edit'|'read'){setMode(to);setMessage('');setManual('');setViolations([])}
 function validate(){
   const issues=errors(sheet);setViolations(issues);setMessage('');setManual('')
   if(issues.length)requestAnimationFrame(()=>document.getElementById('sheet-errors')?.focus())
   return !issues.length
 }
 async function copy(){
   if(!validate())return
   try{
     const url=new URL(location.href); url.hash=snapshotHash(sheet)
     try {await navigator.clipboard.writeText(url.href);setMessage('Snapshot link copied. It won’t update when the draft changes.')}
     catch {setManual(url.href);setMessage('Select and copy the snapshot link below.')}
   }catch(err){setMessage(err instanceof Error?err.message:'Could not create a snapshot. Try Print / Save PDF.')}
 }
 function print(){if(validate())window.print()}
 return <div className="layout">
  <a className="skip" href="#main" onClick={event=>{event.preventDefault();document.getElementById('main')?.focus()}}>Skip to call sheet</a>
  <header className="bar"><div className="brand"><img src="./slate.svg" width="40" height="40" alt=""/><div><strong>Set Call</strong><span>Film call sheet</span></div></div>
   {!readOnly&&<nav className="mode" aria-label="View"><button aria-current={!active?'page':undefined} onClick={()=>navigate('')}>Calendar</button>{active&&<><button aria-current={mode==='read'?'page':undefined} onClick={()=>switchMode('read')}>Call sheet</button><button aria-current={mode==='edit'?'page':undefined} onClick={()=>switchMode('edit')}>Edit</button></>}</nav>}
   {readOnly&&<a className="textlink" href={location.pathname+location.search}>Open calendar</a>}
  </header>
  <main id="main" tabIndex={-1}>
  {!readOnly&&!active ? <Calendar entries={entries} anchor={calendarAnchor} warning={save==='Saved in this browser'?'':save} notice={calendarNotice} onOpen={(id,view)=>navigate('#draft='+encodeURIComponent(id),view)} onDelete={deleteSheet} onCreate={create} onSample={()=>navigate('#sample')}/> :
  shared&&!snap ? <section className="invalid"><h1>Snapshot can’t be opened</h1><p>The link is incomplete or not supported. Ask the sender for a fresh copy.</p><a className="textlink" href={location.pathname+location.search}>Open Set Call</a></section> : <>
   {readOnly||mode==='read' ? <>
    <div className="status-line">
     {demo ? <><span className="pill">Fictional sample</span><span>A read-only example. Open the calendar to plan your own shoot.</span></> : shared&&snap ? <><span className="pill">Read-only snapshot</span><span>Copied {new Date(snap.madeAt).toLocaleString('en-IN')} · Check with the sender for updates.</span></> : <><span className="pill">{example?sampleLabel:'Local draft'}</span><span>{save || (example?'Try this example, or edit it for your shoot.':'Drafts stay in this browser.')}</span></>}
    </div>
    <Reader sheet={sheet}/>
    <div className="actions">
     {!readOnly&&<button className="primary" onClick={copy}>Copy snapshot link</button>}
     <button className="secondary" onClick={print}>Print / Save PDF</button>
    </div>
    {!readOnly&&<p className="hint">A snapshot is a copy. Anyone with its link can read it; edits don’t update it.</p>}
    <p className="feedback" role="status">{message}</p>
    {manual&&<label className="manual">Snapshot link<input readOnly value={manual} onFocus={e=>e.target.select()}/></label>}
    {violations.length>0&&<section id="sheet-errors" tabIndex={-1} role="alert" className="errors"><strong>Finish the sheet first</strong><ul>{violations.map(m=><li key={m}>{m}</li>)}</ul>{!readOnly&&<button className="secondary" onClick={()=>switchMode('edit')}>Go to editor</button>}</section>}
   </>:<>
    <div className="editor-intro"><div><p className="eyebrow">Shoot planner</p><h1 ref={editHeading} tabIndex={-1}>Edit call sheet</h1><p role="status">{save || 'Changes save to this browser.'}</p></div><button className="primary" onClick={()=>switchMode('read')}>Preview sheet</button></div>
    {conflict&&<p className="hint"><button className="secondary" onClick={()=>location.reload()}>Reload latest</button></p>}
    <section className="editor-block"><h2>Shoot day</h2><div className="fields day">
     <Field label="Sheet name" placeholder="e.g. Main unit" limit={70} value={draft.label??''} onChange={v=>edit('label',v)}/><Field label="Shoot date" type="date" value={draft.date} onChange={v=>edit('date',v)}/><Field label="Location" placeholder="Studio or meeting point" limit={160} value={draft.location} onChange={v=>edit('location',v)}/><Field label="General call" type="time" value={draft.call} onChange={v=>edit('call',v)}/>
    </div></section>
    <section className="editor-block"><div className="section-title"><h2>Cast calls</h2><button className="secondary" disabled={draft.cast.length>=rowLimit} onClick={()=>update({...draft,cast:[...draft.cast,{id:uid(),name:'',character:'',time:''}]})}>+ Add cast</button></div>
     {!draft.cast.length&&<p className="empty">No cast calls yet.</p>}
     {draft.cast.map((r,i)=><fieldset key={r.id}><legend>Cast {i+1}</legend><div className="fields rows"><Field label="Name" limit={80} value={r.name} onChange={v=>editCast(r.id,{name:v})}/><Field label="Character" limit={80} value={r.character} onChange={v=>editCast(r.id,{character:v})}/><Field label="Call time" type="time" value={r.time} onChange={v=>editCast(r.id,{time:v})}/><button className="remove" aria-label={'Remove cast '+(i+1)} onClick={()=>update(removeCast(draft,r.id))}>Remove</button></div></fieldset>)}
    </section>
    <section className="editor-block"><div className="section-title"><h2>Scenes</h2><button className="secondary" disabled={draft.scenes.length>=rowLimit} onClick={()=>update({...draft,scenes:[...draft.scenes,{id:uid(),number:'',description:'',time:'',location:'',castIds:[]}]})}>+ Add scene</button></div>
     {!draft.scenes.length&&<p className="empty">No scenes yet.</p>}
     {draft.scenes.map((r,i)=><fieldset key={r.id}><legend>Scene {i+1}</legend><div className="fields rows"><Field label="Scene number" limit={24} value={r.number} onChange={v=>editScene(r.id,{number:v})}/><Field label="Description" limit={160} value={r.description} onChange={v=>editScene(r.id,{description:v})}/><Field label="Scene time" type="time" value={r.time} onChange={v=>editScene(r.id,{time:v})}/><button className="remove" aria-label={'Remove scene '+(i+1)} onClick={()=>update({...draft,scenes:draft.scenes.filter(x=>x.id!==r.id)})}>Remove</button></div><div className="scene-assignment"><Field label="Scene location" limit={160} placeholder="Uses the shoot location if blank" value={r.location??''} onChange={v=>editScene(r.id,{location:v})}/><fieldset className="cast-picker"><legend>Cast in this scene</legend>{draft.cast.length?draft.cast.map(person=><label key={person.id}><input type="checkbox" checked={r.castIds?.includes(person.id)??false} onChange={()=>toggleCast(r,person.id)}/><span>{person.name.trim()||'Unnamed cast member'}{person.character?' · '+person.character:''}</span></label>):<p className="empty">Add people in Cast calls to assign them here.</p>}</fieldset></div></fieldset>)}
    </section>
    <div className="actions"><button className="primary" onClick={()=>{switchMode('read');window.scrollTo(0,0)}}>Preview sheet</button><button className="secondary" onClick={()=>navigate('')}>Back to calendar</button></div>
   </>}
  </>}
  </main>
 </div>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
