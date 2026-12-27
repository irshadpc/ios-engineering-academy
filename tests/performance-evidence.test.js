import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectTracePair,tracePairs,mountPerformanceEvidence} from '../site/content/performance-evidence.js';
test('matched trace crosses fictional count threshold, improvement does not',()=>{
  const result=inspectTracePair('regression');
  assert.equal(result.delta,5);assert.deepEqual(result.differences,[]);assert.equal(result.decision,'confirm-regression');
  assert.equal(inspectTracePair('improvement').decision,'no-trigger');
  assert.equal(inspectTracePair('improvement').delta,-2);
});
test('a duration or workload confound invalidates threshold despite larger count',()=>{
  for(const [key,field] of [['duration','seconds'],['workload','workload']]){
    const result=inspectTracePair(key);
    assert.deepEqual(result.differences,[field]);assert.equal(result.decision,'rerun');assert(result.delta>=3);
  }
  assert.equal(inspectTracePair('duration').after.seconds,60);
  assert(Object.isFrozen(tracePairs.duration));
  assert.throws(()=>inspectTracePair('toString'),RangeError);
});
test('prediction is required, wrong decision can retry, changing pair and reset hide feedback',()=>{
  const node=(value='')=>({value,textContent:'',hidden:true,innerHTML:'',handlers:{},addEventListener(type,fn){this.handlers[type]=fn}});
  const pair=node('regression'),prediction=node(),form={...node(),elements:{pair,prediction},checkValidity(){return !!prediction.value}};
  const status=node(),output=node(),detail=node(),cards=node();
  const elements={'form':form,'#performance-pair':cards,'#performance-evidence-status':status,'#performance-evidence-output':output,'#performance-evidence-detail':detail};
  mountPerformanceEvidence({querySelector:s=>elements[s]});
  const submit=()=>form.handlers.submit({preventDefault(){}});
  submit();assert(output.hidden);
  prediction.value='rerun';submit();assert.match(status.textContent,/^Reconsider/);assert(!output.hidden);
  prediction.value='confirm-regression';prediction.handlers.change();assert(output.hidden);submit();assert.match(status.textContent,/^Decision matches/);
  pair.value='duration';pair.handlers.change();assert(output.hidden);assert.equal(prediction.value,'');assert.match(cards.innerHTML,/60 s/);
  prediction.value='rerun';submit();assert.match(detail.textContent,/Unmatched: Capture length/);
  form.handlers.reset({preventDefault(){}});assert.equal(pair.value,'regression');assert(output.hidden);assert.equal(prediction.value,'');
});
