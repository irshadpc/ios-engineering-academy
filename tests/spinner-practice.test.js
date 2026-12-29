import test from 'node:test';
import assert from 'node:assert/strict';
import {spinnerTrace} from '../site/content/spinner-practice.js';

test('equal final receipts hide different intermediate states',()=>{
  const broken=spinnerTrace('old','always'),fixed=spinnerTrace('old','owner');
  assert.deepEqual(broken[0],{id:'A',loading:false,receipt:null});
  assert.deepEqual(fixed[0],{id:'A',loading:true,receipt:null});
  assert.deepEqual(broken[1],fixed[1]);
  assert.equal(fixed[1].receipt,42);
});
test('B first masks the ownership defect',()=>{
  for(const policy of ['always','owner']){
    assert.deepEqual(spinnerTrace('new',policy),['B','A'].map(id=>({id,loading:false,receipt:42})));
  }
  assert.throws(()=>spinnerTrace('other','always'),RangeError);
});
