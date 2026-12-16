'use strict';
// Default invocation reads the repository directory and JSON packs.
// A sparse checkout may supply a directory, offline pack fixture and engine as arguments.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const fixture=process.argv[3],engine=process.argv[4]||path.join(__dirname,'../links-v4/engine.js');
const bridge=fs.readFileSync(path.join(__dirname,'../links-v4/courses.js'),'utf8');
global.window=global;
require(path.join(root,'course-prep-data.js'));
const dir=window.CADDIE_PREP_COURSES;
if(fixture)require(path.resolve(fixture));
const source=fixture?window.PACKS:dir.filter(c=>c.coverage.maps).map(c=>JSON.parse(fs.readFileSync(path.join(root,c.pack.url),'utf8')));
require(path.resolve(engine));

async function main(){
 const sample=source[0],byId=new Map(source.map(c=>[c.id,c]));
 const list=dir.map(c=>c.id===sample.id?sample:c);
 const before=JSON.stringify(list);
 let requests=0;
 global.LinksLivePacks=list;
 global.LinksEnsurePack=async id=>{requests++;return byId.get(id)};
 require('../links-v4/courses.js');
 const index=PACKS.findIndex(p=>p.id===sample.id);
 assert.ok(LinksCourses.ready(index));
 assert.equal(await LinksCourses.ensure(index),PACKS[index]);
 assert.equal(requests,0);
 assert.equal(PACKS.length,dir.filter(c=>c.coverage.maps>0).length);
 assert.equal(PACKS.reduce((n,p)=>n+p.holes.length,0),dir.reduce((n,p)=>n+p.coverage.maps,0));
 let loaded=0,played=0;
 for(const [i,pack] of PACKS.entries()){
   const base=dir.find(d=>d.id===pack.id);
   assert.deepEqual(pack.holes.map(h=>h.n),base.holes.filter(h=>h.mapReady!==false).map(h=>h.n));
   for(const [j,h] of pack.holes.entries()){
     const k=base.holes.findIndex(b=>b.n===h.n);
     assert.equal(h.physicalId,base.holes[k].physicalId);
     for(const t of pack.tees)assert.equal(t.yards[j],base.tees.find(b=>b.id===t.id).yards[k]);
   }
   if(!byId.has(pack.id))continue;
   const [one,two]=await Promise.all([LinksCourses.ensure(i),LinksCourses.ensure(i)]);
   assert.equal(pack,one);assert.equal(pack,two);
   assert.ok(LinksCourses.ready(i));loaded++;
   const tee=pack.tees.find(t=>t.id===pack.defaultTee)||pack.tees[0];
   for(const [j,h] of pack.holes.entries()){
     const g=new LinksEngine(pack,h.n);
     assert.equal(g.course.id,pack.id);
     assert.equal(g.hole.n,h.n);
     g.lastShot=JSON.parse(JSON.stringify(g.s));
     assert.equal(g.retry(),true);assert.equal(g.retried,true);
     assert.equal(g.hole.yds,tee.yards[j]);
     assert.ok(g.hole.len>0&&Number.isFinite(g.left())&&g.hole.pin.every(Number.isFinite));played++;
   }
 }
 assert.equal(requests,loaded-1);
 assert.equal(loaded,source.length);
 assert.equal(JSON.stringify(list),before);
 await assert.rejects(LinksCourses.ensure(-1));
 // Missing #2 must not silently move its yardage onto #3. Reject partial,
 // wrong and damaged downloads. A fresh request after a failure can succeed.
 const stub={id:'example',shortName:'Example',center:[41,-72],defaultTee:'blue',
   tees:[{id:'blue',name:'Blue',yards:[141,324,377]}],
   holes:[1,2,3].map(n=>({n,physicalId:'example:'+n,par:n===1?3:4,mapReady:n!==2}))};
 const full={...stub,features:[],holes:stub.holes.map(h=>({...h,path:[[41,-72],[41,-72.003]]}))};
 let data;
 const host={LinksLivePacks:[stub,stub,null,{...stub,id:'none',coverage:{maps:0}}],LinksEnsurePack:async()=>data};
 vm.runInNewContext(bridge,{window:host});
 assert.equal(host.PACKS.length,1);
 const p=host.PACKS[0],api=host.LinksCourses;
 assert.equal(p.holes[1].n,3);assert.equal(p.tees[0].yards[1],377);
 for(data of [undefined,{...full,id:'wrong'},{...full,holes:full.holes.slice(0,2)},
   {...full,holes:full.holes.map(h=>({...h,physicalId:'different'}))},
   {...full,holes:full.holes.map(h=>({...h,path:[[0,0],[NaN,2]]}))}]){
   await assert.rejects(api.ensure(0));
   assert.equal(api.ready(0),false);assert.equal(p.holes[0].path,undefined);
 }
 data=full;
 assert.equal(await api.ensure(0),p);assert.ok(api.ready(0));
 assert.notEqual(p.holes[0].path,full.holes[0].path);
 console.log('Links map bridge passed',{courses:PACKS.length,holes:PACKS.reduce((n,p)=>n+p.holes.length,0),loaded,played});
}
main().catch(error=>{console.error(error);process.exitCode=1});
