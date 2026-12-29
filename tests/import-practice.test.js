import test from 'node:test';
import assert from 'node:assert/strict';
import {topics} from '../site/content/swift-revision.js';
import {importTrace,mountImport} from '../site/content/import-practice.js';

test('both topics share the import experiment without indexing predictions',()=>{
  assert.deepEqual(topics.filter(t=>t.mountPractice===mountImport).map(t=>t.id),['generic','associated']);
});
test('type mismatch precedes decoding and failed batches never write partial data',()=>{
  for(const writer of ['Receipt','Refund']){
    for(const row of ['42','bad']){
      const expected=writer==='Refund'?'compile':row==='bad'?'decode':'write';
      for(const guess of ['compile','decode','write']){
        const result=importTrace(writer,row,guess);
        assert.equal(result.matched,guess===expected);
        assert.equal(result.stage,expected);
        assert.equal(result.attempted,writer==='Refund'?0:2);
        assert.deepEqual(result.saved,expected==='write'?[17,42]:[]);
      }
    }
  }
  assert.throws(()=>importTrace('Any','bad','write'),RangeError);
  assert.throws(()=>importTrace('Receipt','42',''),RangeError);
});
