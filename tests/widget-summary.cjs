'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {summary, encode} = require('../scripts/build-widget-summary.cjs');

const output = fs.readFileSync(path.resolve(__dirname, '../data/widget-summary.json'), 'utf8');
const doc = JSON.parse(output);
assert.equal(doc.schema, 1);
assert.equal(new Date(doc.generatedAt).toISOString(), doc.generatedAt);
assert.equal(encode(summary(undefined, doc.generatedAt)), output, 'Rebuild widget after changing published feeds');
assert.ok(Buffer.byteLength(output) < 50000);
assert.throws(() => encode({text:'⛳'.repeat(17000)}), /under 50 KB/);

// Pin an earlier day's real app calculation separately so future feeds can roll forward.
const nov = {entries:require('../range-20261117-feed.json').entries.filter(e => /^bay-20261117-b[123]-v1$/.test(e.id))};
const {practice} = summary([nov, nov]);
assert.equal(practice.date, '2026-11-17');
assert.equal(practice.focus, nov.entries.at(-1).bay.finding);
assert.equal(practice.clubs.reduce((n,c) => n+c.clean, 0), 66);
assert.equal(practice.clubs.reduce((n,c) => n+c.captured, 0), 110);
assert.deepEqual(practice.clubs.find(c => c.club === '6i'), {
  club:'6i', clean:16, captured:22, carry:149.6, best5:163.6, path:-6.3, faceToPath:5.2
});
assert.equal(practice.clubs.find(c => c.club === '56°').carry, null);
assert.equal(practice.clubs.find(c => c.club === 'PW').best5, null, 'Best three is not best five');

const date = '2026-12-01';
const bay = {date, setup:'Irons', finding:'Original finding', detail:{rangeShots:[
  {club:'7-iron', shots:[{carry:5}, {carry:140,path:-2,face:1}, {carry:150,path:0,ftp:0}, {carry:170,mishit:true}, {carry:null}]}
]}};
const feed = {entries:[
  {id:'a', type:'bay', bay},
  {id:'b', type:'bay-update', target:'a', bay:{finding:'Keep this line exactly.'}},
  {id:'c', type:'bay', bay:{...bay, date:'2026-11-30'}},
  {id:'d', type:'bay', bay:{...bay, date:'2026-12-02', discipline:'putting'}},
  {id:'e', type:'bay', bay:{...bay, live:true}},
  {id:'f', type:'round', round:{date, course:'Phone only', live:true, score:42}},
  {id:'g', type:'round', round:{date, course:'Practice course', score:4, note:'Private', handicap:8,
    holes:[{n:1,s:4,par:4,putts:0,gir:false,fw:true}]}},
  {id:'h', type:'round-update', target:'g', round:{score:5}},
  {id:'i', type:'round', round:{date:'2026-11-30', course:'Score only', score:78}}
]};
const sample = summary([feed]);
assert.deepEqual(sample.practice.clubs[0], {club:'7i', clean:2, captured:5, carry:145, best5:null, path:-1, faceToPath:1.5});
assert.equal(sample.practice.date, date);
assert.equal(sample.practice.focus, 'Keep this line exactly.');
assert.deepEqual(sample.stats, {source:'fed rounds only', rounds:[
  {date, course:'Practice course', score:5, par:4, putts:0, gir:0, fw:1},
  {date:'2026-11-30', course:'Score only', score:78, par:null, putts:null, gir:null, fw:null}
]});
assert.doesNotMatch(encode(sample), /Phone only|Private|handicap|feedId|sourceShot|src|holes|note|mishit/i);
assert.equal(summary([]).practice, null);
assert.deepEqual(summary([]).stats.rounds, []);
console.log('Widget passed: ' + Buffer.byteLength(output) + ' bytes, published feeds only, range and round parity.');
