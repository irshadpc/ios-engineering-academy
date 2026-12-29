import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {lessonArt} from '../site/content/lesson-art.js';
const data=JSON.parse(fs.readFileSync(new URL('../site/content/ios.json',import.meta.url)));
test('each published lesson has its own mechanism diagram',()=>{
  const diagrams=data.lessons.map(l=>lessonArt(l.id));
  assert.equal(new Set(diagrams).size,data.lessons.length);
  for(const svg of diagrams) assert.match(svg,/^<svg .*aria-hidden="true".*<text/);
  assert.equal(lessonArt('constructor'),'');
});
