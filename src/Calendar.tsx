import { useState } from 'react'
import { dateLabel, dateOk, daysOfMonth, localDate, moveMonth, sheetLimit, sheetsForDay, type SavedSheet } from './model'

export function Calendar({entries,warning,notice,anchor,onOpen,onDelete,onCreate,onSample}:{entries:SavedSheet[];warning:string;notice:string;anchor:string;onOpen:(id:string,mode?:'read'|'edit')=>void;onDelete:(entry:SavedSheet)=>void;onCreate:(day:string)=>void;onSample:()=>void}){
 const today=localDate()
 const initial=dateOk(anchor)?anchor:entries.some(e=>e.sheet.date===today)?today : entries.find(e=>dateOk(e.sheet.date))?.sheet.date ?? today
 const [day,setDay]=useState(initial)
 const [month,setMonth]=useState(initial.slice(0,7))
 const {offset,days}=daysOfMonth(month)
 const selected=sheetsForDay(entries,day)
 const unscheduled=entries.filter(e=>!dateOk(e.sheet.date))
 const counts=new Map<string,number>()
 for(const {sheet} of entries) counts.set(sheet.date,(counts.get(sheet.date)??0)+1)
 const monthLabel=new Intl.DateTimeFormat('en-IN',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z'))
 function shift(n:number){
  const next=moveMonth(month,n);setMonth(next)
  setDay(next===today.slice(0,7)?today:next+'-01')
 }
 function entryButton(entry:SavedSheet){
  const { id, sheet, example } = entry
  const name = sheet.label?.trim() || 'Untitled call sheet'
  return <li key={id} className="calendar-entry">
   <button className="sheet-entry" onClick={()=>onOpen(id)}>
    <span><strong>{name}</strong><small>{sheet.location||'Location not set'}{example?' · Fictional sample':''}</small></span>
    <span className="sheet-time">{sheet.call||'—'}</span>
   </button>
   <div className="sheet-actions">
    <button className="secondary" aria-label={'Edit call sheet: '+name} onClick={()=>onOpen(id,'edit')}>Edit</button>
    <button className="remove" aria-label={'Delete call sheet: '+name} onClick={()=>onDelete(entry)}>Delete</button>
   </div>
  </li>
 }

 return <>
  <div className="editor-intro calendar-intro"><div><p className="eyebrow">Production planner</p><h1>Shoot calendar</h1><p>Pick a day to open, edit, or delete a call sheet. Drafts stay in this browser.</p></div></div>
  <div className="calendar-quick" aria-label="Quick actions">
   <button className="primary" disabled={entries.length>=sheetLimit} onClick={()=>onCreate(day)}>+ New call sheet</button>
   <button className="secondary" onClick={onSample}>View sample call sheet</button>
  </div>
  <p className="calendar-quick-date">New sheet date: <strong>{dateLabel(day)}</strong>. Pick a different date below if needed.</p>
  {entries.length>=sheetLimit&&<p className="hint">This browser has reached the {sheetLimit}-sheet limit.</p>}
  {warning&&<p className="feedback" role="status">{warning}</p>}
  <p className="calendar-notice" role="status">{notice}</p>
  <div className="calendar-layout">
   <section aria-label="Calendar month" className="editor-block calendar-panel">
    <div className="section-title calendar-nav"><button className="secondary month-arrow" aria-label="Previous month" onClick={()=>shift(-1)}>‹</button><h2 aria-live="polite">{monthLabel}</h2><button className="secondary month-arrow" aria-label="Next month" onClick={()=>shift(1)}>›</button></div>
    <div className="calendar-grid">
     {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=><span className="weekday" key={d}>{d}</span>)}
     {Array.from({length:offset},(_,i)=><span aria-hidden="true" key={'offset-'+i}/>)}
     {days.map(key=>{const num=counts.get(key)??0;return <button key={key} className={num?'has-sheets':''} aria-pressed={day===key} aria-label={dateLabel(key)+(num?`, ${num} ${num===1?'sheet':'sheets'}`:'')} onClick={()=>setDay(key)}><span>{+key.slice(8)}</span>{num>0&&<small aria-hidden="true">{num}</small>}</button>})}
    </div>
    <button className="secondary today" onClick={()=>{setMonth(today.slice(0,7));setDay(today)}}>Today</button>
   </section>
   <section className="editor-block day-panel" aria-labelledby="selected-day">
    <p className="eyebrow">Selected day</p>
    <h2 id="selected-day">{dateLabel(day)}</h2>
    <ul className="sheet-list">{selected.map(entryButton)}</ul>
    {selected.length===0&&<p className="empty">No call sheets on this day.</p>}

   </section>
  </div>
  {unscheduled.length>0&&<section className="editor-block"><h2>Drafts without a date</h2><ul className="sheet-list">{unscheduled.map(entryButton)}</ul></section>}
 </>
}
