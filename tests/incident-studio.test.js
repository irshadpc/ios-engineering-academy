import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {selectedIncident,incidentDecision,incidentMarkup} from '../site/platform/incident-studio.js';
const data=JSON.parse(fs.readFileSync(new URL('../site/content/ios.json',import.meta.url)));
test('legacy route and three stable case links resolve uniquely',()=>{
  assert.equal(selectedIncident(data.incidents,'#incidents'),data.incidents[0]);
  assert.equal(new Set(data.incidents.map(i=>i.id)).size,3);
  for(const incident of data.incidents)assert.equal(selectedIncident(data.incidents,'#incidents/'+incident.id),incident);
  assert.equal(selectedIncident(data.incidents,'#incidents/missing'),undefined);
});
test('decisions are ordered and immutable until reset for every case',()=>{
  for(const incident of data.incidents){
    const initial=[];
    assert.equal(incidentDecision(incident,initial,1,0),initial);
    assert.equal(incidentDecision(incident,initial,0,9),initial);
    const first=incidentDecision(incident,initial,0,incident.answer);
    assert.deepEqual(first,[incident.answer]);assert.deepEqual(initial,[]);
    assert.equal(incidentDecision(incident,first,0,0),first);
    const complete=incidentDecision(incident,first,1,incident.followup.answer);
    assert.deepEqual(complete,[incident.answer,incident.followup.answer]);
    assert.equal(incidentDecision(incident,complete,1,0),complete);
  }
});
test('feedback and follow-up solutions are withheld until each decision',()=>{
  for(const incident of data.incidents){
    const initial=incidentMarkup(data,incident,[],String);
    assert(!initial.includes(incident.feedback));assert(!initial.includes(incident.followup.question));assert(!initial.includes(incident.defense));
    const first=incidentMarkup(data,incident,[incident.answer],String);
    assert(first.includes(incident.feedback));assert(first.includes(incident.followup.question));assert(!first.includes(incident.followup.feedback));
    const complete=incidentMarkup(data,incident,[incident.answer,(incident.followup.answer+1)%3],String);
    assert(complete.includes('Reconsider. '+incident.followup.feedback));assert(complete.includes(incident.defense));assert(complete.includes('#projects/p4'));
  }
});
