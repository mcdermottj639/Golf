'use strict';
// node lab/sound.test.cjs · Holds the Play Links strikes to measured targets:
// a driver crack near the 4.5 kHz face resonance that is gone in tens of ms,
// irons and the putter shorter still, and no strike that is mostly three notes.
const assert=require('node:assert/strict');
const m=require('./sound-probe.cjs');
const within=(v,a,b,label)=>assert.ok(v>=a&&v<=b,label+' '+v+' outside '+a+'–'+b);
for(const k of ['driver','wood']){
 within(m[k].centroidHz,3500,5500,k+' centre Hz');
 within(m[k].ringMs,15,70,k+' ring ms');
}
within(m.iron.ringMs,5,60,'iron ring ms');
within(m.wedge.ringMs,5,70,'wedge ring ms');
within(m.putt.ringMs,5,30,'putt ring ms');
assert.ok(m.driver.centroidHz>m.iron.centroidHz,'a driver is brighter than an iron');
for(const [k,v] of Object.entries(m)){
 assert.ok(v.top3Share<=.6,k+' is mostly three pure notes: '+v.top3Share);
 within(v.level,.05,.6,k+' level');
}
assert.ok(m.driver.level>m.chip.level&&m.iron.level>m.putt.level,'full shots are louder than touch shots');
console.log('PASS strike brightness, ring time, tonality and level · '+Object.entries(m).map(([k,v])=>k+' '+v.ringMs+'ms').join(', '));
