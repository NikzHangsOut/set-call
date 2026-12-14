import { describe, expect, test } from 'vitest'
import { assignedCast, blank, byTime, changeEntry, dateOk, daysOfMonth, errors, isSheet, moveMonth, readSnapshot, readWorkspace, removeCast, removeEntry, sample, saveEntry, sheetsForDay, snapshotHash } from './model'
describe('call sheet rules',()=>{
 test('sorts scenes by time rather than scene number or input order',()=> expect(byTime(sample.scenes).map(x=>x.number)).toEqual(['12','4A']))
 test('supports a cast call before the general call',()=>{expect(byTime(sample.cast)[0].time).toBe('06:40');expect(errors(sample)).toEqual([])})
 test('keeps tie order, leaves incomplete rows last, and preserves the draft',()=>{const rows=[{id:'a',time:''},{id:'b',time:'10:00'},{id:'c',time:'10:00'}];expect(byTime(rows).map(x=>x.id)).toEqual(['b','c','a']);expect(rows.map(x=>x.id)).toEqual(['a','b','c'])})
 test('flags incomplete shoot details and rows',()=>{expect(errors(blank)).toHaveLength(3);expect(errors({...sample,cast:[{id:'a',name:'',character:'',time:'25:60'}]})).toHaveLength(1);expect(dateOk('2026-02-30')).toBe(false)})
 test('rejects invalid saves and duplicated row ids',()=>{expect(isSheet({location:'Stage B'})).toBe(false);expect(isSheet({...sample,cast:[sample.cast[0],sample.cast[0]]})).toBe(false)})
 test('preserves unicode text in a snapshot',()=>{const sheet={...sample,location:'കൊച്ചി · Stage B 🌴'};expect(readSnapshot(snapshotHash(sheet))?.sheet).toEqual(sheet)})
 test('rejects malformed, unsupported and incomplete snapshots',()=>{expect(readSnapshot('#sheet=!!!')).toBeNull();expect(readSnapshot('#sheet='+btoa('{"v":2}'))).toBeNull();expect(readSnapshot(snapshotHash(blank))).toBeNull()})
})

describe('calendar and scene assignments',()=>{
 test('migrates the previous single-sheet draft without changing it',()=>expect(readWorkspace(null,JSON.stringify(sample))).toEqual([{id:'migrated',sheet:sample}]))
 test('keeps two sheets on the same day and saves edits by sheet ID',()=>{
  const a={id:'a',sheet:{...sample,label:'A',call:'08:00'}}
  const b={id:'b',sheet:{...sample,label:'B',call:'07:00'}}
  const next=saveEntry(saveEntry([a],b),{...a,sheet:{...a.sheet,location:'Stage A'}})
  expect(sheetsForDay(next,sample.date).map(x=>x.id)).toEqual(['b','a'])
  expect(next[0].sheet.location).toBe('Stage A')
  expect(next[1].sheet.location).toBe(sample.location)
 })
 test('saves a draft without losing a sheet added by another tab',()=>{
  const before={id:'a',sheet:sample}
  const other={id:'b',sheet:sample}
  const after={...before,sheet:{...sample,location:'Stage A'}}
  expect(changeEntry([before,other],before.id,before,after)).toEqual([after,other])
 })
 test('rejects stale edits and deletes instead of replacing changes from another tab',()=>{
  const before={id:'a',sheet:sample}
  const current={...before,sheet:{...sample,location:'Stage A'}}
  expect(()=>changeEntry([current],before.id,before,before)).toThrow('changed in another tab')
  expect(()=>changeEntry([current],before.id,before,undefined)).toThrow('changed in another tab')
  expect(()=>changeEntry([],before.id,before,before)).toThrow('deleted in another tab')
 })
 test('deletes only the selected sheet ID, even with the same date and name',()=>{
  const workspace=[{id:'a',sheet:sample},{id:'b',sheet:sample}]
  expect(removeEntry(workspace,'a')).toEqual([workspace[1]])
  expect(workspace).toHaveLength(2)
  expect(removeEntry(workspace,'missing')).toEqual(workspace)
 })
 test('a deleted last sheet stays deleted even if an old draft exists',()=>{
  const next=removeEntry([{id:'migrated',sheet:sample}],'migrated')
  expect(readWorkspace(JSON.stringify(next),JSON.stringify(sample))).toEqual([])
 })
 test('does not put everyone in every scene',()=>{
  expect(assignedCast(sample.scenes[0],sample.cast).map(x=>x.id)).toEqual(['cast-a'])
  expect(assignedCast(sample.scenes[1],sample.cast)).toHaveLength(2)
  expect(assignedCast({...sample.scenes[0],castIds:['missing']},sample.cast)).toEqual([])
 })
 test('removing a cast entry clears its scene assignments',()=>{
  const sheet=removeCast(sample,'cast-a')
  expect(sheet.scenes[0].castIds).toEqual([])
  expect(sheet.scenes[1].castIds).toEqual(['cast-b'])
  expect(sheet.cast.map(x=>x.id)).toEqual(['cast-b'])
 })
 test('keeps per-scene locations and assignments in snapshots',()=>expect(readSnapshot(snapshotHash(sample))?.sheet).toEqual(sample))
 test('can still read single-day links without scene assignment data',()=>{
  const legacy={...sample,scenes:sample.scenes.map(({id,number,description,time})=>({id,number,description,time}))}
  expect(readSnapshot(snapshotHash(legacy))?.sheet).toEqual(legacy)
 })
 test('handles leap days, month rollover and corrupt local data',()=>{
  expect(daysOfMonth('2028-02').days.at(-1)).toBe('2028-02-29')
  expect(moveMonth('2026-12',1)).toBe('2027-01')
  expect(()=>readWorkspace('[]',JSON.stringify(sample))).not.toThrow()
  expect(()=>readWorkspace('[{"id":"bad","sheet":null}]',null)).toThrow()
 })
})
