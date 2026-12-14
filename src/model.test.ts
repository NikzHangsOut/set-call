import { describe, expect, test } from 'vitest'
import { blank, byTime, dateOk, errors, isSheet, readSnapshot, sample, snapshotHash } from './model'
describe('call sheet rules',()=>{
 test('sorts scenes by time rather than scene number or input order',()=> expect(byTime(sample.scenes).map(x=>x.number)).toEqual(['12','4A']))
 test('supports a cast call before the general call',()=>{expect(byTime(sample.cast)[0].time).toBe('06:40');expect(errors(sample)).toEqual([])})
 test('keeps tie order, leaves incomplete rows last, and preserves the draft',()=>{const rows=[{id:'a',time:''},{id:'b',time:'10:00'},{id:'c',time:'10:00'}];expect(byTime(rows).map(x=>x.id)).toEqual(['b','c','a']);expect(rows.map(x=>x.id)).toEqual(['a','b','c'])})
 test('flags incomplete shoot details and rows',()=>{expect(errors(blank)).toHaveLength(3);expect(errors({...sample,cast:[{id:'a',name:'',character:'',time:'25:60'}]})).toHaveLength(1);expect(dateOk('2026-02-30')).toBe(false)})
 test('rejects invalid saves and duplicated row ids',()=>{expect(isSheet({location:'Stage B'})).toBe(false);expect(isSheet({...sample,cast:[sample.cast[0],sample.cast[0]]})).toBe(false)})
 test('preserves unicode text in a snapshot',()=>{const sheet={...sample,location:'കൊച്ചി · Stage B 🌴'};expect(readSnapshot(snapshotHash(sheet))?.sheet).toEqual(sheet)})
 test('rejects malformed, unsupported and incomplete snapshots',()=>{expect(readSnapshot('#sheet=!!!')).toBeNull();expect(readSnapshot('#sheet='+btoa('{"v":2}'))).toBeNull();expect(readSnapshot(snapshotHash(blank))).toBeNull()})
})
