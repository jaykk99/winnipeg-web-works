import test from 'node:test';import assert from 'node:assert/strict';import {choosePost} from './facebook-core.mjs';
const q=[{id:'one',message:'Try a free self-audit.',approved:true},{id:'two',message:'Review your mobile website.',approved:false}],day='2026-11-29';
test('only approved content',()=>{assert.equal(choosePost(q,[],day).id,'one');assert.equal(choosePost(q.slice(1),[],day),null);});
test('daily cap and deduplication',()=>{assert.equal(choosePost(q,[{id:'other',day,status:'sent'}],day),null);assert.equal(choosePost(q,[{id:'one',day:'2026-11-28',status:'sent'}],day),null);assert.equal(choosePost(q,[{id:'other',message:q[0].message,day:'2026-11-28',status:'sent'}],day),null);});
test('ambiguous delivery blocks',()=>assert.throws(()=>choosePost(q,[{status:'pending'}],day)));
test('invalid or external links rejected',()=>assert.throws(()=>choosePost([{...q[0],message:'Visit https://example.com'}],[],day)));
