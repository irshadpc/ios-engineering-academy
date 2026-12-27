import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bufferOutcome,bufferChallenge} from '../site/content/buffer-lab.js';

test('outer storage identity and snapshots across every mutation policy',()=>{
  for(const owners of ['shared','unique'])for(const op of ['append','replace','remove','invalid','empty'])for(const policy of ['unchecked','always','guarded']){
    const r=bufferOutcome(owners,op,policy),valid=!['invalid','empty'].includes(op);
    const detach=policy==='always'||(policy==='guarded'&&owners==='shared'&&valid);
    assert.equal(r.detached,detach);
    assert.equal(r.writerStorage,detach?'S2':'S1');
    const expected={append:[1250,500,250],replace:[250,500],remove:[1250],invalid:[1250,500],empty:[]}[op];
    assert.deepEqual(r.writer,expected);
    const before=op==='empty'?[]:[1250,500];
    assert.deepEqual(r.snapshot,owners==='unique'?null:detach?before:expected);
    assert.equal(r.contractMet,policy==='guarded'||(policy==='always'&&owners==='shared'&&valid)||(policy==='unchecked'&&(!valid||owners==='unique')));
  }
});
test('invalid or empty operations do not detach guarded shared storage',()=>{
  for(const op of ['invalid','empty']){
    assert.equal(bufferOutcome('shared',op,'guarded').detached,false);
    assert.equal(bufferOutcome('shared',op,'always').contractMet,false);
  }
});
test('native handoff targets starter and actual test names; no solution links',()=>{
  assert.equal(bufferChallenge.command,'cd swift-labs && swift test --filter ReceiptBufferTests');
  const suite=readFileSync(new URL('../'+bufferChallenge.tests,import.meta.url),'utf8');
  for(const name of ['testUniqueMutationDoesNotReplaceOuterStorage','testFailedOrEmptyMutationDoesNotDetachStorage','testMultipleSnapshotsDetachOneWriterAtATime'])assert.match(suite,new RegExp('func '+name));
  assert.match(readFileSync(new URL('../'+bufferChallenge.starter,import.meta.url),'utf8'),/struct ReceiptBuffer/);
  assert.throws(()=>bufferOutcome('invalid','append','guarded'),RangeError);
});
