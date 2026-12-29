import test from 'node:test';
import assert from 'node:assert/strict';
import {raceSteps} from '../site/content/group-practice.js';

for(const first of ['A','B'])test('first reply '+first+' survives slow sibling cleanup',()=>{
  const slow=first==='A'?'B':'A';
  const checked=raceSteps(first,'check'),ignored=raceSteps(first,'ignore');
  assert.equal(checked.length,3);
  assert.equal(ignored.length,4);
  assert.match(checked[1],/skips decoding/);
  assert.match(ignored[2],/finishes decoding/);
  for(const steps of [checked,ignored]){
    assert.match(steps[0],/Loading/);
    assert.equal(steps.at(-1),slow+' exits. The group returns '+first+'. The screen now shows '+first+'.');
    assert.ok(steps.slice(0,-1).every(s=>!s.includes('screen now shows')));
  }
});
