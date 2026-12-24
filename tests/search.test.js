import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {searchCurriculum,lessonRoute} from '../site/platform/search.js';
import {iosLabs} from '../site/content/ios-labs.js';
const data=JSON.parse(fs.readFileSync(new URL('../site/content/ios.json',import.meta.url)));
test('search separates published copy-on-write lab and planned runtime topic',()=>{
  for(const query of [' COPY-ON-WRITE ','copy on write']){
    const results=searchCurriculum(data,iosLabs,query);
    assert(results.labs.some(l=>l.lesson==='values'&&l.title.startsWith('Copy-on-write')));
    assert(results.planned.some(t=>t.title.includes('exclusivity')));
  }
});
test('search recognizes multiple tokens, actual labs, and empty results',()=>{
  assert(searchCurriculum(data,iosLabs,'weak capture').labs.some(l=>l.lesson==='arc'));
  assert(searchCurriculum(data,iosLabs,'URLSession').lessons.some(l=>l.id==='http'));
  assert.deepEqual(searchCurriculum(data,iosLabs,'unknown xyz'),{lessons:[],labs:[],planned:[]});
  assert.deepEqual(searchCurriculum(data,iosLabs,' '),{lessons:[],labs:[],planned:[]});
  assert(!searchCurriculum(data,[{lesson:'missing',title:'x'}],'x').labs.length);
});
test('practice deep link augments legacy lesson and section routes',()=>{
  assert.deepEqual(lessonRoute('#values/practice'),{id:'values',practice:true});
  assert.deepEqual(lessonRoute('#values'),{id:'values',practice:false});
  assert.deepEqual(lessonRoute('#review'),{id:'review',practice:false});
  assert.deepEqual(lessonRoute(''),{id:'home',practice:false});
});
