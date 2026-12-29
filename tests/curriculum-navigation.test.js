import test from 'node:test';
import assert from 'node:assert/strict';
import {activateCurriculumLink,searchFocusIndex} from '../site/platform/studio.js';

function fixture(hash='#values/practice',eventOverrides={},linkOverrides={}){
  const link={hash,target:'',hasAttribute:()=>false,...linkOverrides};
  return {button:0,defaultPrevented:false,target:{closest:()=>link},preventDefault(){this.defaultPrevented=true;},...eventOverrides};
}
test('curriculum activation commits exactly once, before native default navigation',()=>{
  const event=fixture('#arc/understand');
  const seen=[];
  assert.equal(activateCurriculumLink(event,hash=>{assert(event.defaultPrevented);seen.push(hash);}),true);
  assert.deepEqual(seen,['#arc/understand']);
  assert.equal(activateCurriculumLink(event,()=>assert.fail('already handled')),false);
});
test('modified, cancelled and non-self link activation remains native',()=>{
  const options=[{ctrlKey:true},{metaKey:true},{altKey:true},{shiftKey:true},{button:1},{defaultPrevented:true}];
  for(const option of options){
    const event=fixture('#values/practice',option);
    assert.equal(activateCurriculumLink(event,()=>assert.fail('must not navigate')),false);
    assert.equal(event.defaultPrevented,!!option.defaultPrevented);
  }
  for(const overrides of [{target:'_blank'},{hash:''},{hasAttribute:()=>true}]){
    const event=fixture('#values/practice',{},overrides);
    assert.equal(activateCurriculumLink(event,()=>assert.fail('must not navigate')),false);
    assert.equal(event.defaultPrevented,false);
  }
});

test('arrow traversal starts at search, moves through results and stops at boundaries',()=>{
  assert.equal(searchFocusIndex(3,-1,'ArrowDown'),0);
  assert.equal(searchFocusIndex(3,0,'ArrowDown'),1);
  assert.equal(searchFocusIndex(3,1,'ArrowDown'),2);
  assert.equal(searchFocusIndex(3,2,'ArrowDown'),2);
  assert.equal(searchFocusIndex(3,2,'ArrowUp'),1);
  assert.equal(searchFocusIndex(3,0,'ArrowUp'),-1);
});
test('zero and one result remain safe and Tab is not intercepted',()=>{
  assert.equal(searchFocusIndex(0,-1,'ArrowDown'),-1);
  assert.equal(searchFocusIndex(1,-1,'ArrowDown'),0);
  assert.equal(searchFocusIndex(1,0,'ArrowDown'),0);
  assert.equal(searchFocusIndex(1,0,'ArrowUp'),-1);
  assert.equal(searchFocusIndex(3,1,'Tab'),1);
});

test('phone and desktop captions share the same five deep links', async()=>{
  const {readFile}=await import('node:fs/promises');
  const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
  const nav=html.match(/<nav class="primary-nav"[^>]*>(.*?)<\/nav>/s)[1];
  const links=[...nav.matchAll(/<a href="([^"]+)">(.*?)<\/a>/gs)];
  assert.deepEqual(links.map(m=>m[1]),['#home','#playground','#interview','#projects','#review']);
  const labels=[['Learn','Curriculum'],['Labs','Playground'],['Prep','Interview'],['Build','Projects']];
  labels.forEach(([short,full],i)=>{
    assert.ok(links[i][2].includes('class="tab-full">'+full+'</span>'));
    assert.ok(links[i][2].includes('class="tab-short">'+short+'<span class="tab-context"> · '+full+'</span>'));
  });
  assert.match(links[4][2],/>Review<\/span>/);
});
