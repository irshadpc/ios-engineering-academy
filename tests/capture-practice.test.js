import test from 'node:test';
import assert from 'node:assert/strict';
import {topics} from '../site/content/swift-revision.js';
import {attachCapturePractice,exportReceipt} from '../site/content/capture-practice.js';

test('capture replay is shared only by the two callback topics',()=>{
  const copy=topics.map(t=>({...t,mountPractice:null}));
  attachCapturePractice(copy);
  assert.deepEqual(copy.filter(t=>t.mountPractice).map(t=>t.id),['closure','escape']);
});
test('only pending exports can be cancelled and duplicate completion never resends',()=>{
  for(const [mode,amount] of [['live',150],['snapshot',100],['inline',100]]){
    assert.deepEqual(exportReceipt(mode,false),[amount]);
    assert.deepEqual(exportReceipt(mode,true),mode==='inline'?[100]:[]);
  }
});
