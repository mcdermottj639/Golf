'use strict';
// Shadow Wood North and South: two scorecard-only courses at one club, never mixed or mapped by inference.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=n=>JSON.parse(fs.readFileSync(path.join(root,'data/course-prep',n+'.json')));
const sum=a=>a.reduce((x,y)=>x+y,0),ids=['shadow-wood-north','shadow-wood-south'];
const want={
 'shadow-wood-north':{name:'Shadow Wood Country Club — North',par:[5,4,3,4,4,5,4,3,4,4,4,5,3,4,4,3,4,5],si:[5,13,15,11,9,3,1,17,7,14,2,10,16,12,4,18,8,6],nines:[[3544,3557],[3264,3316],[3116,3109],[2927,2973],[2833,2832]],rated:[]},
 'shadow-wood-south':{name:'Shadow Wood Country Club — South',par:[5,4,3,4,3,4,5,4,4,4,3,4,5,4,4,4,3,5],si:[3,5,17,7,15,11,1,13,9,10,18,8,2,4,12,14,16,6],nines:[[3565,3646],[3294,3282],[3120,3122],[2972,2941],[2826,2841]],rated:['blue','white','white-gold','gold']}
};
for(const id of ids){
 const c=read(id),w=want[id],pack=read('packs/'+id);assert.equal(c.name,w.name);
 assert.deepEqual(c.holes.map(h=>h.par),w.par);assert.deepEqual(c.holes.map(h=>h.si),w.si);
 assert.deepEqual(c.tees.map(t=>[sum(t.yards.slice(0,9)),sum(t.yards.slice(9))]),w.nines);
 assert.deepEqual(c.tees.filter(t=>t.rating!==null&&t.slope!==null).map(t=>t.id),w.rated);
 assert.ok(c.holes.every(h=>h.mapReady===false&&h.mapNote&&h.osmId===undefined));
 assert.ok(pack.holes.every(h=>h.path.length===0));assert.deepEqual(pack.features,[]);assert.deepEqual(read(id+'-osm').features,[]);
}
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'course-prep-data.js'),'utf8'),ctx);
const added=ctx.window.CADDIE_PREP_COURSES.filter(c=>ids.includes(c.id));assert.equal(added.length,2);
for(const c of added){assert.ok(!c.defaultFavorite);assert.deepEqual(JSON.parse(JSON.stringify(c.coverage)),{holes:18,maps:0,guides:0});}
const feed=JSON.parse(fs.readFileSync(path.join(root,'coach-feed.json'),'utf8')).entries;
for(const id of ids)assert.equal(feed.filter(e=>e.type==='course-add'&&e.course.name===want[id].name).length,1);
assert.ok(feed.some(e=>e.type==='course-add'&&e.course.name==='Shadow Wood Country Club'),'his older entry stays');
assert.ok(!feed.some(e=>e.type==='course-remove'&&/Shadow Wood/.test(e.target)));
assert.equal(feed.filter(e=>e.type==='geo'&&/^Shadow Wood/.test(e.geo.course)).pop().geo.place,'Estero, FL');
const q=read('onboarding-queue');assert.ok(ids.every(id=>q.entries.some(e=>e.catalogId===id&&e.status==='catalog-partial')&&q.exceptions.some(e=>e.catalogId===id&&e.physicalHoles.length===18)));
assert.equal(q.entries.find(e=>e.queueId==='shadow-wood-country-club').status,'identity-needed');
console.log('PASS expansion 6: Shadow Wood North and South, 36 scorecard holes, no inferred maps, older entry kept.');
