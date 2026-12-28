import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {searchInvestigation,saveInvestigationReflection,investigationResume,nativeSearchChallenge,transitionInvestigation} from '../site/content/search-investigation.js';
test('all twelve scenario, policy and order combinations distinguish query text and identity',()=>{
  for(const scenario of ['different','repeat'])for(const policy of ['unguarded','query','generation'])for(const order of ['forward','reverse']){
    const r=searchInvestigation({scenario,policy,order});
    const acceptsStale=policy==='unguarded'||(scenario==='repeat'&&policy==='query');
    const finalMatches=order==='forward'||!acceptsStale;
    assert.equal(r.finalMatches,finalMatches);assert.equal(r.stalePublished,acceptsStale);
    assert.equal(r.contractMet,!acceptsStale);assert.equal(r.displayed,finalMatches?'B':'A');assert.equal(r.trace.length,4);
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

test('reflection persistence rejects failure without replacing the last saved experiment; retry succeeds',()=>{
  const original={scenario:'different',hypothesis:'isolation',policy:'unguarded',order:'reverse',prediction:'A',ran:true,reflection:'previous',savedReflection:{hypothesis:'isolation',policy:'unguarded',order:'reverse',prediction:'A',reflection:'previous'}};
  let candidate;
  assert.equal(saveInvestigationReflection(original,'revised trace',next=>{candidate=next;return false;}),null);
  assert.equal(original.savedReflection.reflection,'previous');
  assert.equal(original.reflection,'previous');
  assert.equal(candidate.savedReflection.reflection,'revised trace');
  assert.equal(saveInvestigationReflection(original,'revised trace',()=>{throw Error('quota');}),null);
  const saved=saveInvestigationReflection(original,' revised trace ',()=>true);
  assert.equal(saved.savedReflection.reflection,'revised trace');
  assert.equal(saved.savedReflection.order,'reverse');
  assert.equal(original.savedReflection.reflection,'previous');
  assert.equal(saveInvestigationReflection(original,'  ',()=>{assert.fail('empty draft must not save');}),null);
  assert.equal(saveInvestigationReflection({...original,ran:false},'unrun',()=>{assert.fail('no observed run must not save');}),null);
});

test('investigation resume reflects saved stage without claiming evidence or mastery',()=>{
  const run={scenario:'different',hypothesis:'isolation',policy:'unguarded',order:'reverse',prediction:'A',ran:true};
  const reflection={hypothesis:run.hypothesis,policy:run.policy,order:run.order,prediction:run.prediction,reflection:'trace'};
  assert.equal(investigationResume(null),null);
  assert.equal(investigationResume({scenario:'different',policy:'unguarded'}),null);
  assert.equal(investigationResume({...run,scenario:'invalid'}),null);
  assert.equal(investigationResume({...run,ran:false}),'Predict and run');
  assert.equal(investigationResume(run),'Reflect on trace');
  assert.equal(investigationResume({...run,savedReflection:{...reflection,order:'forward'}}),'Reflect on trace');
  assert.equal(investigationResume({...run,savedReflection:reflection}),'Try repeat query');
  assert.equal(investigationResume({...run,order:'forward',savedReflection:{...reflection,order:'forward'}}),'Test reverse order');
  assert.equal(investigationResume({scenario:'repeat',policy:'query',prior:reflection}),'Choose a hypothesis');
  assert.equal(investigationResume({...run,scenario:'repeat',policy:'generation',savedReflection:{...reflection,policy:'generation'}}),'Revisit transfer');
});

test('native challenge points at real starter and deterministic test suite, not solutions',()=>{
  const challenge=nativeSearchChallenge;
  assert.equal(challenge.command,'cd swift-labs && swift test --filter ReceiptSearchTests');
  const source=readFileSync(new URL('../'+challenge.starter,import.meta.url),'utf8');
  const tests=readFileSync(new URL('../'+challenge.tests,import.meta.url),'utf8');
  assert.match(source,/ReceiptSearch/);
  for(const name of ['testDifferentQueriesReverseCompletion','testRepeatedQueryReverseCompletion','testRepeatedQueryForwardCompletion']){
    assert.ok(tests.includes('func '+name+'('),name);
  }
  assert.match(readFileSync(new URL('../'+challenge.guide,import.meta.url),'utf8'),/swift test --filter ReceiptSearchTests/);
  assert.ok([challenge.starter,challenge.tests,challenge.guide].every(path=>!path.startsWith('solutions/')));
});

test('a matching final snapshot does not excuse a stale intermediate publication',()=>{
  const broken=searchInvestigation({scenario:'repeat',policy:'query',order:'forward'});
  assert.equal(broken.displayed,'B');
  assert.equal(broken.finalMatches,true);
  assert.equal(broken.stalePublished,true);
  assert.equal(broken.contractMet,false);
  assert.match(broken.trace[2],/display A/);
  const guarded=searchInvestigation({scenario:'repeat',policy:'generation',order:'forward'});
  assert.equal(guarded.displayed,'B');
  assert.equal(guarded.finalMatches,true);
  assert.equal(guarded.stalePublished,false);
  assert.equal(guarded.contractMet,true);
  assert.match(guarded.trace[2],/ignore stale/);
});


test('transfer commits the saved reverse trace only after persistence, with retry',()=>{
  const savedReflection={hypothesis:'freshness',policy:'unguarded',order:'reverse',prediction:'A',reflection:'Observed stale A'};
  const current={scenario:'different',hypothesis:'freshness',policy:'unguarded',order:'reverse',prediction:'A',ran:true,reflection:'Observed stale A',savedReflection};
  const snapshot=structuredClone(current);
  let attempted;
  assert.equal(transitionInvestigation(current,'transfer',next=>{attempted=next;return false;}),null);
  assert.deepEqual(current,snapshot);
  assert.equal(attempted.scenario,'repeat');
  assert.deepEqual(attempted.prior,savedReflection);
  assert.equal(transitionInvestigation(current,'transfer',()=>{throw Error('quota');}),null);
  const next=transitionInvestigation(current,'transfer',()=>true);
  assert.equal(investigationResume(next),'Choose a hypothesis');
  assert.deepEqual(next.prior,savedReflection);
  assert.notEqual(next.prior,savedReflection);
  assert.equal(next.ran,false);
  let calls=0;
  assert.equal(transitionInvestigation({...current,order:'forward'},'transfer',()=>{calls++;return true;}),null);
  assert.equal(transitionInvestigation({...current,savedReflection:null},'transfer',()=>{calls++;return true;}),null);
  assert.equal(calls,0);
});
test('failed reset keeps the full prior experiment and successful retry clears only the investigation',()=>{
  const current={scenario:'repeat',ran:true,prior:{reflection:'keep this'},savedReflection:{reflection:'keep this too'}};
  const snapshot=structuredClone(current);
  for(const persist of [()=>false,()=>{throw Error('quota');}]){
    assert.equal(transitionInvestigation(current,'reset',persist),null);
    assert.deepEqual(current,snapshot);
  }
  const next=transitionInvestigation(current,'reset',()=>true);
  assert.equal(next.scenario,'different');
  assert.equal(next.prior,null);
  assert.equal(next.savedReflection,null);
  assert.equal(investigationResume(next),null);
  assert.deepEqual(current,snapshot);
});
