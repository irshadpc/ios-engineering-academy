import test from 'node:test';
import assert from 'node:assert/strict';
import {refreshStory} from '../site/content/concurrency-walkthrough.js';

for(const [action,final] of [['stay','₹80 · 3 receipts'],['switch','B selected'],['cancel','Closed']]){
  test('refresh timeline · '+action,()=>{
    const steps=refreshStory(action);
    assert.equal(steps.length,6);
    assert.equal(steps[2][2],'Suspended');
    assert.deepEqual(steps[3].slice(3,5),['Waiting','Returned 3']);
    assert.equal(steps[4][2],'Checking');
    assert.equal(steps[5][1],final);
    assert.deepEqual(steps[5].slice(2,5),['Finished','Finished','Finished']);
  });
}

import {compareStarts} from '../site/content/concurrency-walkthrough.js';

test('start order feedback distinguishes suspension from creating children',()=>{
  assert.match(compareStarts('both'),/next line/);
  assert.match(compareStarts('neither'),/waiting for its value/);
  assert.match(compareStarts('children'),/^Correct/);
  for(const answer of ['', 'constructor', null])assert.throws(()=>compareStarts(answer),RangeError);
});
