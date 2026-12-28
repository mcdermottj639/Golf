'use strict';
// Shadow Wood North and South: two courses at one club, never mixed. OpenStreetMap has no holes here, so the 36 routes
// are traced from public-domain aerial photos and kept in their own source file with their own credit.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=n=>JSON.parse(fs.readFileSync(path.join(root,'data/course-prep',n+'.json')));
const sum=a=>a.reduce((x,y)=>x+y,0),ids=['shadow-wood-north','shadow-wood-south'];
const sourceURL='https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/fl_m_2608134_se_17_030_20250413';
const credit='NAIP imagery provided by USDA Farm Service Agency';
const routeYards=pts=>pts.slice(1).reduce((s,p,i)=>{
 const a=pts[i],m=Math.cos((a[0]+p[0])/2*Math.PI/180);
 return s+Math.hypot((p[1]-a[1])*111320*m,(p[0]-a[0])*110800);
},0)/0.9144;
function inside([x,y],ring){
 let odd=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [ax,ay]=ring[j],[bx,by]=ring[i];
  if((ay>y)!==(by>y)&&x<ax+(bx-ax)*(y-ay)/(by-ay))odd=!odd;
 }
 return odd;
}
const want={
 // North keeps the app's playing order, which starts with the second nine on the rating card.
 'shadow-wood-north':{name:'Shadow Wood Country Club — North',par:[5,4,3,4,4,5,4,3,4,4,4,5,3,4,4,3,4,5],si:[5,13,15,11,9,3,1,17,7,14,2,10,16,12,4,18,8,6],nines:[[3544,3572],[3291,3369],[3120,3129],[2927,3012],[2833,2840]],ratings:[[73.9,131],[71.7,127],[70.1,123],[68.4,118],[67.3,114]]},
 'shadow-wood-south':{name:'Shadow Wood Country Club — South',par:[5,4,3,4,3,4,5,4,4,4,3,4,5,4,4,4,3,5],si:[3,5,17,7,15,11,1,13,9,10,18,8,2,4,12,14,16,6],nines:[[3565,3625],[3294,3282],[3120,3122],[2972,2941],[2826,2841]],ratings:[[74.7,130],[71.9,124],[69.8,122],[68.5,117],[67.5,115]]}
};
for(const id of ids){
 const c=read(id),w=want[id],pack=read('packs/'+id);assert.equal(c.name,w.name);
 assert.deepEqual(c.holes.map(h=>h.par),w.par);assert.deepEqual(c.holes.map(h=>h.si),w.si);
 assert.deepEqual(c.tees.map(t=>[sum(t.yards.slice(0,9)),sum(t.yards.slice(9))]),w.nines);
 assert.deepEqual(c.tees.map(t=>t.id),['black','blue','white','white-gold','gold']);
 assert.deepEqual(c.tees.map(t=>t.total),w.nines.map(sum));
 assert.deepEqual(c.tees.map(t=>[t.rating,t.slope]),w.ratings);
 const short=id.split('-').pop(),trace=read(id+'-trace');
 assert.deepEqual(read(id+'-osm').features,[],'the OpenStreetMap file stays empty: nothing traced is filed as OSM');
 assert.match(trace.license,/^Public domain/);assert.equal(trace.source,sourceURL);assert.equal(trace.attribution,credit);
 assert.ok(!/google/i.test(JSON.stringify(trace).replace('No Google imagery was used','')));
 assert.equal(c.trace.source,trace.source);assert.equal(pack.trace.label,trace.attribution);
 assert.deepEqual(trace.features.map(f=>f.id),c.holes.map(h=>'trace-'+short+'-'+h.n));
 assert.ok(c.holes.every(h=>h.traceId==='trace-'+short+'-'+h.n&&h.osmId===undefined&&h.mapReady===undefined&&h.mapNote===undefined));
 for(const h of pack.holes){
  const f=trace.features[h.n-1];assert.deepEqual(h.path,f.path);assert.equal(+f.tags.ref,h.n);assert.equal(+f.tags.par,h.par);
  assert.equal(f.cardYards,c.tees[0].yards[h.n-1],'compared with the back tee');
  // Length along the traced line, in yards, must agree with the card and with the stored figure.
  const yd=routeYards(f.path);
  assert.ok(Math.abs(yd-f.tracedYards)<1.5,id+' hole '+h.n+' stored length');
  assert.ok(Math.abs(yd/f.cardYards-1)<=0.08,id+' hole '+h.n+' is '+Math.round(yd)+' yd against a card of '+f.cardYards);
  assert.ok(f.path.length>=(h.par===3?2:3)||h.par===4,'a par 5 bends');
 }
 // Each hole starts near the green before it: a wrong hole number would leave a long ride. North has two real
 // long rides (2 to 3 is about 440 m, 7 to 8 about 350 m: holes 3 to 7 are a separate loop to the north); South has none over 220 m.
 const gap=(a,b)=>Math.hypot((b[1]-a[1])*111320*Math.cos(a[0]*Math.PI/180),(b[0]-a[0])*110800);
 for(let i=1;i<18;i++)if(i!==9)assert.ok(gap(pack.holes[i-1].path.at(-1),pack.holes[i].path[0])<(short==='north'?460:240),id+' ride to hole '+(i+1));
 assert.match(trace.outlineMethod,/2025/);
 assert.equal(new Set(pack.features.map(f=>f.id)).size,pack.features.length);
 for(const h of pack.holes){
  const drawn=pack.features.filter(f=>f.hole===h.n),source=trace.features[h.n-1].photo;
  assert.deepEqual(drawn.map(f=>f.kind),source.outlines.map(o=>o.kind));
  assert.equal(drawn.filter(f=>f.kind==='green').length,1);
  const fairways=drawn.filter(f=>f.kind==='fairway').length;
  assert.ok(h.par===3?fairways===0:fairways>=1,id+' hole '+h.n+' fairways');
  assert.ok(drawn.some(f=>f.kind==='bunker'));
  for(const f of drawn){
   assert.ok(f.id.startsWith(h.traceId+'-')&&f.path.length>=3);
   assert.ok(f.path.every(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)));
  }
 }
 assert.equal(pack.features.length,trace.features.reduce((n,f)=>n+f.photo.outlines.length,0));
}
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'course-prep-data.js'),'utf8'),ctx);
const added=ctx.window.CADDIE_PREP_COURSES.filter(c=>ids.includes(c.id));assert.equal(added.length,2);
for(const c of added){assert.ok(!c.defaultFavorite);assert.deepEqual(JSON.parse(JSON.stringify(c.coverage)),{holes:18,maps:18,guides:18});}
const feed=JSON.parse(fs.readFileSync(path.join(root,'coach-feed.json'),'utf8')).entries;
for(const id of ids)assert.equal(feed.filter(e=>e.type==='course-add'&&e.course.name===want[id].name).length,1);
assert.ok(feed.some(e=>e.type==='course-add'&&e.course.name==='Shadow Wood Country Club'),'his older entry stays');
assert.ok(!feed.some(e=>e.type==='course-remove'&&/Shadow Wood/.test(e.target)));
assert.equal(feed.filter(e=>e.type==='geo'&&/^Shadow Wood/.test(e.geo.course)).pop().geo.place,'Estero, FL');
const q=read('onboarding-queue');assert.ok(ids.every(id=>q.entries.some(e=>e.catalogId===id&&e.status==='catalog-complete')&&!q.exceptions.some(e=>e.catalogId===id)));
assert.equal(q.entries.find(e=>e.queueId==='shadow-wood-country-club').status,'identity-needed');
// The Play screen has one photo and one line per hole, and the shell keeps them for offline use.
const maps={};vm.runInNewContext(fs.readFileSync(path.join(root,'today/course-maps.js'),'utf8'),{window:maps});
vm.runInNewContext(fs.readFileSync(path.join(root,'course-satellite.js'),'utf8'),{window:maps});
vm.runInNewContext(fs.readFileSync(path.join(root,'today/range-map.js'),'utf8'),{window:maps});
const links=new Set();
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');assert.ok(sw.includes("'./course-satellite.js'")&&sw.includes("'./today/course-maps.js'")&&sw.includes("'./today/sw/'+c+'-'+(i+1)+'.webp'"));
for(const asset of ['today/range-map.js','today/shot-planner.js','today/shot-planner.css','today/sw/grounds.webp']){
 assert.ok(sw.includes("'./"+asset+"'")&&fs.existsSync(path.join(root,asset)),'offline map asset '+asset);
}
assert.deepEqual(Object.keys(maps.COURSE_MAPS),ids);
for(const id of ids){
 const list=maps.COURSE_MAPS[id],pack=read('packs/'+id);assert.equal(list.length,18);
 list.forEach((m,i)=>{
  const h=pack.holes[i];
  assert.deepEqual(JSON.parse(JSON.stringify(m.geo)),h.path);
  assert.deepEqual(Array.from(m.outlines,o=>o.kind),pack.features.filter(f=>f.hole===h.n).map(f=>f.kind));
  const views=[...maps.CaddieSatellite(m.geo).matchAll(/href="([^"]+)"/g)].map(x=>new URL(x[1].replaceAll('&amp;','&')));
  assert.equal(views.length,2);
  views.forEach((url,j)=>{
   links.add(url.href);
   assert.equal(url.origin+url.pathname,'https://www.google.com/maps/@');
   const q=url.searchParams;
   assert.equal(q.get('basemap'),'satellite');assert.equal(q.get('map_action'),'map');assert.equal(q.get('api'),'1');
   const center=q.get('center').split(',').map(Number);
   for(const axis of [0,1]){
    const values=h.path.map(p=>p[axis]);
    assert.ok(Math.abs(center[axis]-(j?values.at(-1):(Math.max(...values)+Math.min(...values))/2))<1e-6);
   }
   assert.ok(j?+q.get('zoom')===19:+q.get('zoom')<=18);
  });
  assert.equal(m.src,'sw/'+id.split('-').pop()+'-'+(i+1)+'.webp');assert.ok(fs.statSync(path.join(root,'today',m.src)).size>8000);
  assert.equal(m.pts.length,pack.holes[i].path.length,'the photo line has the same turns as the route');
  assert.ok(m.pts.every(([x,y])=>x>=10&&x<=380&&y>=45&&y<=375),id+' hole '+(i+1)+' line stays on the photo');
  assert.ok(inside(m.pts.at(-1),m.outlines.find(o=>o.kind==='green').pts),id+' hole '+h.n+' ends on the green');
  assert.ok(Number.isFinite(m.yardsPerUnit)&&m.yardsPerUnit>0,id+' hole '+h.n+' has a positive scale');
  const units=sum(m.pts.slice(1).map(([x,y],j)=>Math.hypot(x-m.pts[j][0],y-m.pts[j][1])));
  assert.ok(Math.abs(units*m.yardsPerUnit/routeYards(m.geo)-1)<=0.005,id+' hole '+h.n+' photo scale within 0.5% of geographic route');
  // Check two independent legs and the green crossings from multiple bearings.
  const yd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])*m.yardsPerUnit;
  const center=m.pts.at(-1),green=m.outlines.find(o=>o.kind==='green').pts;
  for(const target of [[80,90],[192,293],[329,222],[245,14]]){
   const ball=[123,266],r=maps.CaddieRange.measure(m,{ball,target},235);
   assert.equal(r.toTarget,Math.round(yd(ball,target)));
   assert.equal(r.left,Math.round(yd(target,center)));
   assert.ok(r.distances[0]<r.left&&r.distances[1]===r.left&&r.left<r.distances[2]);
   for(const p of [r.edges[0],r.edges[2]]){
    const offset=k=>p.map((v,j)=>v+k*(v-center[j]));
    assert.ok(inside(offset(-.001),green)&&!inside(offset(.001),green));
   }
  }
  for(const carry of [55,120,185,235]){
   const r=maps.CaddieRange.measure(m,{},carry);
   if(r.preview)assert.ok(Math.abs(yd(m.pts[0],r.target)-carry)<.0001);
   else assert.ok(yd(m.pts[0],center)<carry);
  }
  assert.ok(maps.CaddieRange.measure(m,{target:center},200).onGreen);
 });
}
assert.equal(links.size,72);
// South's first standing plan: one new feed entry, every hole from the card, and nothing it cannot have a source for.
const plans=feed.filter(e=>e.type==='briefing'&&/^Shadow Wood/.test(e.briefing.course));assert.equal(plans.length,1,'North has no plan: nobody asked for one');
const plan=plans[0].briefing,southCard=read('shadow-wood-south'),whiteTee=southCard.tees.find(t=>t.id==='white');
assert.equal(plans[0].id,'briefing-shadowwood-south-standing-20261226');assert.equal(feed.filter(e=>e.id===plans[0].id).length,1);
assert.equal(plan.course,want['shadow-wood-south'].name);assert.equal(plan.date,undefined,'a standing plan has no date');
assert.deepEqual(plan.holes.map(h=>h.n),Array.from({length:18},(_,i)=>i+1));
assert.deepEqual(plan.holes.map(h=>h.par),want['shadow-wood-south'].par);assert.deepEqual(plan.holes.map(h=>h.yds),whiteTee.yards,'yards are the White card');
for(const h of plan.holes){
 assert.ok(h.play&&h.avoid&&h.why.length>=3,'hole '+h.n+' has a call, a miss to refuse and its reasons');
 const text=[h.play,h.avoid,...h.why].join(' ');
 // No club or carry is prescribed: the plan does not know his numbers on this course. No slope or green contour: a flat photo cannot show one.
 assert.ok(!/\b(driver|wood|hybrid|iron|wedge|\d-iron)\b/i.test(text),'hole '+h.n+' names a club');
 assert.ok(!/uphill|downhill|slope|tier|breaks?\b|elevated/i.test(text),'hole '+h.n+' describes ground the photo cannot show');
 // Every yardage in the hole text fits inside the hole.
 for(const m of text.matchAll(/\b(\d{2,3})\b/g))assert.ok(+m[1]<=h.yds||+m[1]===2022,'hole '+h.n+' quotes '+m[1]+' on a '+h.yds+'-yard hole');
}
assert.ok(/not from a round/.test(plan.focus)&&plan.rules.some(r=>/not checked on the course/.test(r))&&plan.rules.some(r=>/fall 2022/.test(r)));
assert.ok(plan.sections.every(x=>x.t&&x.k&&x.b));
const play=fs.readFileSync(path.join(root,'today/play.js'),'utf8');
assert.ok(play.includes("window.COURSE_MAPS?.[course().id]")&&play.includes('April 2025 · '+credit));
assert.ok(play.includes('parent.todayPrep(this.dataset.course)'),'Play offers Round prep for the course on screen');
const appJs=fs.readFileSync(path.join(root,'app.js'),'utf8');assert.ok(appJs.includes('window.todayPrep=function(course){')&&appJs.includes("window.todayExit(plan?'briefing':'preps',plan?.id);"));
assert.ok(fs.readFileSync(path.join(root,'today/index.html'),'utf8').includes('<script src="course-maps.js"></script>'));
console.log('PASS expansion 6: Shadow Wood North and South, 36 traced routes within 8% of the card, public-domain source kept apart from OSM, 36 Play photos with outlines, 72 satellite URLs, the South standing plan, older entry kept.');
