import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {iosLabs} from '../site/content/ios-labs.js';
import {playgroundGroups,renderPlayground} from '../site/platform/playground.js';
const data=JSON.parse(fs.readFileSync(new URL('../site/content/ios.json',import.meta.url)));
test('directory has one direct Practice link for every mounted live lesson',()=>{
  const groups=playgroundGroups(data,iosLabs);
  assert.deepEqual(groups.map(g=>g.id),['dedicated','investigation']);
  assert.deepEqual(groups[0].items.map(i=>i.id),['values','arc','state','actors','http','outbox','boundaries','security','testing','performance']);
  const all=groups.flatMap(g=>g.items);
  assert.equal(new Set(all.map(i=>i.href)).size,12);
  assert(groups[0].items.every(i=>i.href==='#'+i.id+'/practice'));
  assert.deepEqual(groups[1].items.map(i=>i.href),['#testing','#performance/demonstrate']);
  assert.equal(all.find(i=>i.id==='values').mechanism,'Copy-on-write and ledger replay');
});
test('directory rejects stale, mismatched and duplicate metadata and handles empty state',()=>{
  const stale={...iosLabs[0],lesson:'removed'};
  const wrong={...iosLabs[0],lesson:'boundaries'};
  const groups=playgroundGroups(data,[stale,wrong,...iosLabs,...iosLabs]);
  assert.deepEqual(groups,playgroundGroups(data,iosLabs));
  assert.deepEqual(playgroundGroups(data,[stale,wrong]),[]);
  const target={};renderPlayground(target,data,[],String);
  assert.match(target.innerHTML,/No interactive labs are available yet/);
});
test('rendered directory labels shared models honestly and exposes one action per card',()=>{
  const target={};renderPlayground(target,data,iosLabs,String);
  assert.match(target.innerHTML,/Mechanism experiments/);
  assert.doesNotMatch(target.innerHTML,/Shared replay practice/);
  const shared=iosLabs.map(l=>l.lesson==='testing'&&!l.section?{...l,directory:{...l.directory,group:'shared'}}:l);
  const sharedTarget={};renderPlayground(sharedTarget,data,shared,String);
  assert.match(sharedTarget.innerHTML,/Shared replay practice/);
  assert.match(sharedTarget.innerHTML,/not a dedicated testing simulator/);
  assert.equal((target.innerHTML.match(/class="action-secondary"/g)||[]).length,12);
  assert.match(target.innerHTML,/href="#testing">Open investigation/);
  assert.match(target.innerHTML,/href="#performance\/demonstrate">Inspect profiling evidence/);
  assert.match(target.innerHTML,/href="#arc\/practice">Open ARC lab/);
  assert.match(target.innerHTML,/conceptual, not Swift execution/);
});
