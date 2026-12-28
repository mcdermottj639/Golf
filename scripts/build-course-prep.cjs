// Source packs generate a lightweight directory and independently downloadable geometry.
// Run with --check in CI, or without it after adding a verified pack to catalog.json.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),dir=path.join(root,'data/course-prep');
const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
const ids=read('catalog'),names=new Set(),storage=new Set();
assert.ok(ids.length);assert.equal(new Set(ids).size,ids.length);
// Register the photo with the same back tee and green as its source route.
// Photo y increases downwards. Rotate and scale in the local east/north plane.
const photos={};
function photoFeatures(id,h,way,inside){
  const {src,pts,outlines}=way.photo, geo=way.path;
  assert.match(src,/^sw\/[a-z]+-\d+\.webp$/);
  assert.ok(fs.existsSync(path.join(root,'today',src)));
  assert.equal(pts.length,geo.length);
  const pixel=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=390&&p[1]>=0&&p[1]<=385;
  assert.ok(pts.every(pixel));
  const [lat,lon]=geo[0],cos=Math.cos(lat*Math.PI/180);
  const [x0,y0]=pts[0],dx=pts.at(-1)[0]-x0,dy=y0-pts.at(-1)[1],den=dx*dx+dy*dy;
  const east=(geo.at(-1)[1]-lon)*cos,north=geo.at(-1)[0]-lat;
  const a=(east*dx+north*dy)/den,b=(north*dx-east*dy)/den;
  const project=([x,y])=>[lat+b*(x-x0)+a*(y0-y),lon+(a*(x-x0)-b*(y0-y))/cos].map(v=>+v.toFixed(7));
  pts.forEach((p,i)=>{
    const [y,x]=project(p);
    assert.ok(111320*Math.hypot(y-geo[i][0],(x-geo[i][1])*cos)<1,way.id+': photo registration drift');
  });
  assert.equal(outlines.filter(o=>o.kind==='green').length,1);
  (photos[id]??=[])[h.n-1]={src,pts,outlines,geo,yardsPerUnit:way.photo.yardsPerUnit};
  return outlines.map((o,i)=>{
    assert.ok(['fairway','green','bunker','water'].includes(o.kind));
    assert.ok(o.pts.length>=3&&o.pts.every(pixel),way.id+': invalid outline');
    const path=o.pts.map(project);
    assert.ok(path.every(inside),way.id+': outline outside bounds');
    return {kind:o.kind,id:way.id+'-'+o.kind+'-'+i,hole:h.n,path};
  });
}

const courses=ids.map(id=>{
  assert.match(id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  const c=read(id),raw=read(id+'-osm');assert.equal(c.id,id);
  // A pack may carry routes traced by Caddie HQ from public-domain aerial photos where OpenStreetMap has none.
  // They live in <id>-trace.json with their own provenance and never mix into the OSM source file.
  const trace=c.trace?read(id+'-trace'):null;
  if(trace){
    assert.match(c.trace.source,/^https:\/\//);assert.equal(c.trace.source,trace.source,id+': trace source mismatch');
    assert.equal(c.trace.license,trace.license,id+': trace license mismatch');assert.match(trace.license,/^Public domain/,id+': traced routes need a public-domain source');
    assert.match(trace.retrieved,/^\d{4}-\d{2}-\d{2}$/);assert.ok(c.trace.label&&trace.method&&trace.accuracy,id+': trace requires provenance');
    assert.ok(trace.features.every(f=>typeof f.id==='string'&&f.id.startsWith('trace-')),id+': trace feature ids must start with trace-');
    assert.equal(new Set(trace.features.map(f=>f.id)).size,trace.features.length,id+': duplicate trace feature');
  }
  const outlines=[];
  const sourceFeatures=trace?[...raw.features,...trace.features]:raw.features;
  for(const name of [c.id,c.name,...(c.aliases||[])]){
    const k=name.trim().toLowerCase().replace(/\s+/g,' ');
    // The slug and a human alias may normalize identically within one course.
    assert.ok(!names.has(k),id+': ambiguous course name '+name);
  }
  for(const name of [c.id,c.name,...(c.aliases||[])])names.add(name.trim().toLowerCase().replace(/\s+/g,' '));
  assert.ok(c.storageKey&&!storage.has(c.storageKey));storage.add(c.storageKey);
  assert.ok([9,18,27].includes(c.holes.length),id+': unsupported hole count');
  if(c.holes.length===27){
    assert.deepEqual(c.nines.flatMap(n=>n.holes),Array.from({length:27},(_,i)=>i+1));
    assert.ok(c.nines.every(n=>n.holes.length===9));
    assert.equal(new Set(c.routings.map(r=>r.id)).size,c.routings.length);
    for(const r of c.routings){assert.ok([9,18].includes(r.holes.length));assert.equal(new Set(r.holes).size,r.holes.length);assert.ok(r.holes.every(n=>c.holes.some(h=>h.n===n)));}
  }
  assert.ok(c.bounds.length===4&&c.bounds.every(Number.isFinite));
  const inside=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>c.bounds[0]&&p[0]<c.bounds[2]&&p[1]>c.bounds[1]&&p[1]<c.bounds[3];
  assert.ok(inside(c.center));assert.match(c.source,/^https:\/\//);assert.ok(c.cardNote);
  assert.equal(c.holes.reduce((s,h)=>s+h.par,0),c.par);
  assert.deepEqual(c.holes.map(h=>h.n),Array.from({length:c.holes.length},(_,i)=>i+1));
  if(c.holes.some(h=>h.si))assert.deepEqual(c.holes.map(h=>h.si).sort((a,b)=>a-b),c.holes.map(h=>h.n));
  assert.ok(c.tees.some(t=>t.id===c.defaultTee));
  assert.equal(new Set(c.tees.map(t=>t.id)).size,c.tees.length);
  for(const t of c.tees){assert.equal(t.yards.length,c.holes.length);assert.ok(t.yards.every(y=>Number.isInteger(y)&&y>0));assert.equal(t.yards.reduce((a,b)=>a+b,0),t.total);}
  const routeTagCorrections=new Map();
  for(const correction of c.routeTagCorrections||[]){
    assert.ok(!routeTagCorrections.has(correction.id),id+': duplicate route tag correction');
    assert.equal(correction.field,'par',id+': unsupported route tag correction');
    const source=raw.features.find(f=>f.id===correction.id);
    assert.ok(source&&source.tags.golf==='hole',id+': route correction source mismatch');
    assert.equal(source.tags[correction.field],correction.from,id+': route correction original tag mismatch');
    assert.match(correction.source,/^https:\/\//);assert.match(correction.confirmed,/^\d{4}-\d{2}-\d{2}$/);
    assert.ok(correction.note,id+': route correction requires provenance');
    routeTagCorrections.set(correction.id,correction);
  }
  for(const h of c.holes){
    if(h.mapReady===false)assert.ok(h.mapNote,id+': explain unavailable hole map');
    if(h.guide)assert.match(h.guide,/^https:\/\//);
    assert.ok(!(h.osmId&&h.traceId),id+': one route source per hole');
    if(h.traceId)assert.ok(trace,id+': traced hole without a trace file');
    if(h.mapReady===false&&!h.osmId&&!h.traceId){h.path=[];continue;}
    const way=h.traceId?trace.features.find(f=>f.id===h.traceId):raw.features.find(f=>f.id===h.osmId);
    assert.ok(way,id+': missing source way for hole '+h.n);
    assert.equal(way.tags.golf,'hole');assert.equal(+way.tags.ref,h.sourceRef||h.n);
    if(h.sourceNine)assert.equal(way.tags[c.sourceNineTag||'golf:course:name'],h.sourceNine,id+': wrong physical nine for hole '+h.n);
    if(way.tags.par!==undefined){
      const correction=routeTagCorrections.get(way.id);
      if(correction)assert.equal(+correction.to,h.par,id+': corrected route par mismatch');
      else assert.equal(+way.tags.par,h.par);
    }
    else {
      // Some numbered OSM routes omit par. Keep the raw tags unchanged and
      // require explicit official-card provenance rather than synthesizing a tag.
      assert.equal(h.parSource,c.source,id+': missing source for untagged route par');
      assert.match(c.verified,/^\d{4}-\d{2}-\d{2}$/);
      assert.ok(h.mapVerification,id+': untagged route requires verification note');
    }
    assert.ok(way.path.length>=2&&way.path.every(inside),id+': route outside bounds');
    if(h.guide)assert.match(h.guide,/^https:\/\//);
    h.path=way.path;
    if(h.traceId&&way.photo)outlines.push(...photoFeatures(id,h,way,inside));
  }
  const corrections=new Map();
  for(const correction of c.featureCorrections||[]){
    assert.ok(!corrections.has(correction.id),id+': duplicate feature correction');
    const source=raw.features.find(f=>f.id===correction.id);
    assert.ok(source&&source.tags.golf===correction.from,id+': correction source mismatch');
    assert.ok(['fairway','green','bunker','tee','rough'].includes(correction.to));
    assert.ok(correction.confirmed&&correction.note,id+': correction requires provenance');
    corrections.set(correction.id,correction.to);
  }
  c.features=sourceFeatures.flatMap(f=>{
    const kind=f.tags.golf==='water_hazard'||f.tags.golf==='lateral_water_hazard'||f.tags.natural==='water'?'water':f.tags.natural==='wood'||f.tags.landuse==='forest'?'wood':corrections.get(f.id)||f.tags.golf;
    return ['fairway','green','bunker','water','tee','rough','wood'].includes(kind)?[{kind,id:f.id,path:f.path}]:[];
  });
  c.features.push(...outlines);
  return c;
});
const crypto=require('node:crypto');
const outputs=new Map(),defaults=new Set(['pound-ridge','wianno','sterling-farms','metedeconk']);
const directory=courses.map(c=>{
  c.schemaVersion=1;
  for(const h of c.holes)h.physicalId=c.id+':'+h.n;
  const body=JSON.stringify(c)+'\n',version=crypto.createHash('sha256').update(body).digest('hex');
  const packPath='data/course-prep/packs/'+c.id+'.json';
  outputs.set(packPath,body);
  const {features,...entry}=c;
  return {...entry,holes:c.holes.map(({path,...h})=>({...h,mappedGuide:h.mapReady!==false&&path.length>1})),
    pack:{url:packPath,version,bytes:Buffer.byteLength(body),schemaVersion:1},defaultFavorite:defaults.has(c.id),
    coverage:{holes:c.holes.length,maps:c.holes.filter(h=>h.mapReady!==false).length,guides:c.holes.filter(h=>h.guide||(h.mapReady!==false&&h.path.length>1)).length}};
});
outputs.set('today/course-maps.js','// Generated from public-domain aerial traces by scripts/build-course-prep.cjs.\nwindow.COURSE_MAPS='+JSON.stringify(photos)+';\n');
outputs.set('course-prep-data.js' ,'// Generated directory only; geometry loads per course.\nwindow.CADDIE_PREP_COURSES = '+JSON.stringify(directory)+';\n');
outputs.set('data/course-prep/coverage.json',JSON.stringify(directory.map(c=>({id:c.id,verified:c.verified,source:c.source,...c.coverage,bytes:c.pack.bytes,exceptions:c.holes.filter(h=>h.mapReady===false).map(h=>({hole:h.n,reason:h.mapNote}))})),null,2)+'\n');
for(const [relative,body] of outputs){
 const file=path.join(root,relative);
 if(process.argv.includes('--check'))assert.equal(fs.readFileSync(file,'utf8'),body,'Rebuild '+relative);
 else{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,body);}
}
console.log('PASS course catalog: '+courses.length+' courses, '+courses.reduce((n,c)=>n+c.holes.length,0)+' source-backed holes; unique names, tee totals, bounds and original OSM coordinates.');
