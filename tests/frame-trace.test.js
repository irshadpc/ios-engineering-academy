import test from 'node:test';
import assert from 'node:assert/strict';
import {compareFrameTraces,summarizeFrameTrace,frameTraceProfiles,mountFrameTrace} from '../site/content/frame-trace.js';
test('same mean hides a burst, and changing only the nominal interval reverses the comparison',()=>{
  const a=compareFrameTraces(60),b=compareFrameTraces(120);
  assert.equal(a.steady.mean,12);assert.equal(a.burst.mean,12);
  assert.equal(a.steady.overCount,0);assert.equal(a.burst.overCount,1);
  assert.equal(a.winner,'burst');
  assert.equal(b.steady.overCount,6);assert.equal(b.burst.overCount,1);
  assert.equal(b.winner,'steady');
  assert.deepEqual(b.burst.overIndices,[6]);
  assert.equal(b.burst.maximum,32);
});
test('exact interval is not above it; order and burst evidence are retained',()=>{
  const interval=1000/60;
  const model=summarizeFrameTrace(60,[interval+0.1,0,interval,interval+1]);
  assert.deepEqual(model.overIndices,[1,4]);
  assert.equal(model.count,4);
  assert.equal(model.maximum,interval+1);
  assert.deepEqual(frameTraceProfiles.burst,[8,8,8,8,8,32]);
});
test('invalid or empty synthetic traces are rejected',()=>{
  for(const args of [[90,[1]],[60,[]],[60,[NaN]],[60,[Infinity]],[60,[-1]],[60,[101]],[60,['8']],[60,null]])assert.throws(()=>summarizeFrameTrace(...args),RangeError);
});

test('nominal threshold is available before prediction and follows rate/reset without revealing results',()=>{
  const control=value=>({value,handlers:{},addEventListener(name,fn){this.handlers[name]=fn;}});
  const hz=control('60'),prediction=control('');
  const form={...control(''),elements:{hz,prediction}};
  const output={hidden:true},status={textContent:''},metrics={replaceChildren(){}},threshold={textContent:''};
  const elements={'form':form,'#trace-output':output,'#trace-status':status,'#trace-metrics':metrics,'#trace-threshold':threshold};
  const host={innerHTML:'',querySelector(key){return elements[key];}};
  mountFrameTrace(host);
  assert.match(host.innerHTML,/aria-describedby="trace-threshold"/);
  assert.match(host.innerHTML,/id="trace-threshold"[^>]*>/);
  const reveal=host.innerHTML.split('<div id="trace-output" hidden>')[1];
  for(const path of ['docs/FRAME_TRACE.md','swift-labs/Sources/AcademyCore/FrameTrace.swift','swift-labs/Tests/AcademyCoreTests/FrameTraceTests.swift']){
    assert(reveal.includes(path));assert(!host.innerHTML.split('<div id="trace-output" hidden>')[0].includes(path));
  }
  assert(!host.innerHTML.includes('/solutions/'));
  assert.equal(threshold.textContent,'Compare each sample with 16.67 ms (1000 ÷ 60).');
  hz.value='120';prediction.value='burst';output.hidden=false;
  hz.handlers.change();
  assert.equal(threshold.textContent,'Compare each sample with 8.33 ms (1000 ÷ 120).');
  assert.equal(prediction.value,'');assert(output.hidden);
  let prevented=false;form.handlers.reset({preventDefault(){prevented=true;}});
  assert(prevented);assert.equal(hz.value,'60');
  assert.equal(threshold.textContent,'Compare each sample with 16.67 ms (1000 ÷ 60).');
  assert(output.hidden);
});
