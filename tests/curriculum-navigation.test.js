import test from 'node:test';
import assert from 'node:assert/strict';
import {activateCurriculumLink} from '../site/platform/studio.js';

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
