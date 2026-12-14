import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { blank, byTime, dateLabel, errors, isSheet, readSnapshot, rowLimit, sample, snapshotHash, storageKey, timeOk, type Cast, type Scene, type Sheet } from './model'
import './style.css'

const inputTime = (value:string) => timeOk(value) ? value : '—'
const uid = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
const sampleLabel = 'Fictional sample'
function loadDraft(): {sheet:Sheet; example:boolean; warning:string} {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return {sheet:sample,example:true,warning:''}
    const data:unknown=JSON.parse(raw)
    if(isSheet(data)) return {sheet:data,example:false,warning:''}
    return {sheet:sample,example:true,warning:'The saved draft couldn’t be read. The sample is shown instead.'}
  } catch { return {sheet:sample,example:true,warning:'Browser storage is unavailable or unreadable. Check that changes can be saved before closing.'} }
}
function Reader({sheet}:{sheet:Sheet}) {
 return <article className="paper" aria-label="Shoot call sheet">
  <div className="hero"><div className="hero-info"><p className="eyebrow">Film call sheet</p><h1>{dateLabel(sheet.date)}</h1><p className="location">{sheet.location.trim() || 'Location not set'}</p></div><div className="call"><span>General call</span><strong>{inputTime(sheet.call)}</strong><small>Shoot-local time</small></div></div>
  <div className="lists">
   <section className="list" aria-labelledby="cast-heading"><div className="section-title"><h2 id="cast-heading">Cast calls</h2><span>{sheet.cast.length} {sheet.cast.length===1?'person':'people'}</span></div>
    {sheet.cast.length ? <ul>{byTime(sheet.cast).map(r=><li key={r.id}><span className="time">{inputTime(r.time)}</span><div><strong>{r.name.trim()||'Unnamed cast member'}</strong><span>{r.character.trim()||'Character not set'}</span></div></li>)}</ul>:<p className="empty">No cast calls yet.</p>}
   </section>
   <section className="list" aria-labelledby="scenes-heading"><div className="section-title"><h2 id="scenes-heading">Scenes</h2><span>{sheet.scenes.length} {sheet.scenes.length===1?'scene':'scenes'}</span></div>
    {sheet.scenes.length ? <ul>{byTime(sheet.scenes).map(r=><li key={r.id}><span className="time">{inputTime(r.time)}</span><div><strong>Scene {r.number.trim()||'—'}</strong><span>{r.description.trim()||'Description not set'}</span></div></li>)}</ul>:<p className="empty">No scenes yet.</p>}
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
 const [draft,setDraft]=useState(init.sheet), [example,setExample]=useState(init.example)
 const [hash,setHash]=useState(location.hash)
 const [mode,setMode]=useState<'read'|'edit'>('read')
 const [save,setSave]=useState(init.warning)
 const [message,setMessage]=useState('')
 const [manual,setManual]=useState('')
 const [violations,setViolations]=useState<string[]>([])
 const [confirm,setConfirm]=useState(false)
 const editHeading=useRef<HTMLHeadingElement>(null)
 const shared=hash.startsWith('#sheet=')
 const snap=shared?readSnapshot(hash):null
 const sheet=snap?.sheet??draft
 useEffect(()=>{const set=()=>{setHash(location.hash);setMode('read');setMessage('');setManual('');setViolations([])};addEventListener('hashchange',set);return ()=>removeEventListener('hashchange',set)},[])
 useEffect(()=>{if(mode==='edit')editHeading.current?.focus()},[mode])
 function update(next:Sheet){
   setDraft(next);setExample(false);setViolations([]);setMessage('');setManual('')
   try { localStorage.setItem(storageKey,JSON.stringify(next));setSave('Saved on this browser') }
   catch {setSave('Draft not saved. Browser storage is unavailable. Keep this tab open or save a PDF.')}
 }
 function edit(k:'date'|'location'|'call',value:string){update({...draft,[k]:value})}
 function editScene(id:string,patch:Partial<Scene>){update({...draft,scenes:draft.scenes.map(r=>r.id===id?{...r,...patch}:r)})}
 function editCast(id:string,patch:Partial<Cast>){update({...draft,cast:draft.cast.map(r=>r.id===id?{...r,...patch}:r)})}
 function switchMode(to:'edit'|'read'){setMode(to);setMessage('');setManual('');setViolations([]);setConfirm(false)}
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
   {!shared&&<nav className="mode" aria-label="View"><button aria-current={mode==='read'?'page':undefined} onClick={()=>switchMode('read')}>Call sheet</button><button aria-current={mode==='edit'?'page':undefined} onClick={()=>switchMode('edit')}>Edit</button></nav>}
   {shared&&<a className="textlink" href={location.pathname+location.search}>Open editor home</a>}
  </header>
  <main id="main" tabIndex={-1}>
  {shared&&!snap ? <section className="invalid"><h1>Snapshot can’t be opened</h1><p>The link is incomplete or not supported. Ask the sender for a fresh copy.</p><a className="textlink" href={location.pathname+location.search}>Open Set Call</a></section> : <>
   {mode==='read' ? <>
    <div className="status-line">
     {shared&&snap ? <><span className="pill">Read-only snapshot</span><span>Copied {new Date(snap.madeAt).toLocaleString('en-IN')} · Check with the sender for updates.</span></> : <><span className="pill">{example?sampleLabel:'Local draft'}</span><span>{save || (example?'Try this example, or edit it for your shoot.':'Drafts stay in this browser.')}</span></>}
    </div>
    <Reader sheet={sheet}/>
    <div className="actions">
     {!shared&&<button className="primary" onClick={copy}>Copy snapshot link</button>}
     <button className="secondary" onClick={print}>Print / Save PDF</button>
    </div>
    {!shared&&<p className="hint">A snapshot is a copy. Anyone with its link can read it; edits don’t update it.</p>}
    <p className="feedback" role="status">{message}</p>
    {manual&&<label className="manual">Snapshot link<input readOnly value={manual} onFocus={e=>e.target.select()}/></label>}
    {violations.length>0&&<section id="sheet-errors" tabIndex={-1} role="alert" className="errors"><strong>Finish the sheet first</strong><ul>{violations.map(m=><li key={m}>{m}</li>)}</ul>{!shared&&<button className="secondary" onClick={()=>switchMode('edit')}>Go to editor</button>}</section>}
   </>:<>
    <div className="editor-intro"><div><p className="eyebrow">Shoot planner</p><h1 ref={editHeading} tabIndex={-1}>Edit call sheet</h1><p role="status">{save || 'Changes save to this browser.'}</p></div><button className="primary" onClick={()=>switchMode('read')}>Preview sheet</button></div>
    <section className="editor-block"><h2>Shoot day</h2><div className="fields day">
     <Field label="Shoot date" type="date" value={draft.date} onChange={v=>edit('date',v)}/><Field label="Location" placeholder="Studio or meeting point" limit={160} value={draft.location} onChange={v=>edit('location',v)}/><Field label="General call" type="time" value={draft.call} onChange={v=>edit('call',v)}/>
    </div></section>
    <section className="editor-block"><div className="section-title"><h2>Cast calls</h2><button className="secondary" disabled={draft.cast.length>=rowLimit} onClick={()=>update({...draft,cast:[...draft.cast,{id:uid(),name:'',character:'',time:''}]})}>+ Add cast</button></div>
     {!draft.cast.length&&<p className="empty">No cast calls yet.</p>}
     {draft.cast.map((r,i)=><fieldset key={r.id}><legend>Cast {i+1}</legend><div className="fields rows"><Field label="Name" limit={80} value={r.name} onChange={v=>editCast(r.id,{name:v})}/><Field label="Character" limit={80} value={r.character} onChange={v=>editCast(r.id,{character:v})}/><Field label="Call time" type="time" value={r.time} onChange={v=>editCast(r.id,{time:v})}/><button className="remove" aria-label={'Remove cast '+(i+1)} onClick={()=>update({...draft,cast:draft.cast.filter(x=>x.id!==r.id)})}>Remove</button></div></fieldset>)}
    </section>
    <section className="editor-block"><div className="section-title"><h2>Scenes</h2><button className="secondary" disabled={draft.scenes.length>=rowLimit} onClick={()=>update({...draft,scenes:[...draft.scenes,{id:uid(),number:'',description:'',time:''}]})}>+ Add scene</button></div>
     {!draft.scenes.length&&<p className="empty">No scenes yet.</p>}
     {draft.scenes.map((r,i)=><fieldset key={r.id}><legend>Scene {i+1}</legend><div className="fields rows"><Field label="Scene number" limit={24} value={r.number} onChange={v=>editScene(r.id,{number:v})}/><Field label="Description" limit={160} value={r.description} onChange={v=>editScene(r.id,{description:v})}/><Field label="Scene time" type="time" value={r.time} onChange={v=>editScene(r.id,{time:v})}/><button className="remove" aria-label={'Remove scene '+(i+1)} onClick={()=>update({...draft,scenes:draft.scenes.filter(x=>x.id!==r.id)})}>Remove</button></div></fieldset>)}
    </section>
    <div className="actions"><button className="primary" onClick={()=>{switchMode('read');window.scrollTo(0,0)}}>Preview sheet</button><button className="secondary" onClick={()=>setConfirm(!confirm)}>Start blank</button></div>
    {confirm&&<div className="errors" role="alert"><p>Replace this browser’s current draft with an empty sheet?</p><button className="secondary" onClick={()=>{update(blank);setConfirm(false)}}>Replace draft</button> <button className="secondary" onClick={()=>setConfirm(false)}>Cancel</button></div>}
   </>}
  </>}
  </main>
 </div>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
