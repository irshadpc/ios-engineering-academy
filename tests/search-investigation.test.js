import test from 'node:test';
import assert from 'node:assert/strict';
import {searchInvestigation} from '../site/content/search-investigation.js';
test('all twelve scenario, policy and order combinations distinguish query text and identity',()=>{
  for(const scenario of ['different','repeat'])for(const policy of ['unguarded','query','generation'])for(const order of ['forward','reverse']){
    const r=searchInvestigation({scenario,policy,order});
    const expected=order==='forward'||policy==='generation'||(scenario==='different'&&policy==='query');
    assert.equal(r.contractMet,expected);assert.equal(r.displayed,expected?'B':'A');assert.equal(r.trace.length,4);
    assert.match(r.trace[0],/request 1/);assert.match(r.trace[1],/request 2/);
  }
});
test('same query text is not a unique request identity',()=>{
  const r=searchInvestigation({scenario:'repeat',policy:'query',order:'reverse'});
  assert.equal(r.displayed,'A');assert.match(r.trace[0],/"coffee"/);assert.match(r.trace[1],/"coffee"/);
  assert.match(searchInvestigation({scenario:'repeat',policy:'generation',order:'reverse'}).trace.at(-1),/ignore stale/);
});
test('invalid inputs are rejected',()=>{
  assert.throws(()=>searchInvestigation({scenario:'invalid',policy:'query',order:'reverse'}),RangeError);
  assert.throws(()=>searchInvestigation({scenario:'repeat',policy:'invalid',order:'reverse'}),RangeError);
  assert.throws(()=>searchInvestigation({scenario:'repeat',policy:'query',order:'invalid'}),RangeError);
});
