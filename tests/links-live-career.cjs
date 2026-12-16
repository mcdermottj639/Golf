'use strict';
// Run with: node tests/links-live-career.cjs
const assert=require('node:assert/strict');
global.window=global;
require('../course-prep-data.js');
window.LinksLivePacks=CADDIE_PREP_COURSES;
require('../links-v4/courses.js');
const key='chqlinks:v4:career.1',values=new Map();
global.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>{assert.equal(k,key);values.set(k,v)}};
function reload(){
 delete require.cache[require.resolve('../links-v4/career.js')];
 require('../links-v4/career.js');
}
reload();
let game,html,nodes,loading,events=0;
global.document={getElementById:id=>nodes.get(id)};
function show(title,markup){
 html=markup;
 nodes=new Map([...html.matchAll(/\sid="(cr-[^"]+)"/g)].map(m=>[m[1],{}]));
}
const node=k=>nodes.get('cr-'+k),click=k=>node(k).onclick();
const select=(k,value)=>node(k).onchange({target:{value}});
const index=id=>PACKS.findIndex(p=>p.id===id);
function begin(idx,n){
 const course=PACKS[idx],hole=course.holes.find(h=>h.n===n);
 assert.ok(hole,'physical hole '+n+' must be mapped');
 game={course,hole,s:{done:false,shots:[],strokes:0,penalties:0,putts:0}};
}
const open=()=>Career.open({game,show,begin});
function finish(){
 game.s.done=true;game.s.strokes=game.hole.par;
 assert.ok(Career.finished(game));assert.equal(Career.finished(game),'');
}
begin(index('granite-links'),27);
const previous=values.get(key);
assert.match(Career.finished({...game,retried:true,s:{...game.s,done:true,strokes:1}}),/excluded/);
assert.equal(values.get(key),previous);
const routes=[[1,3],[1,9],[10,18],[19,27],[1,18]];
for(const [i,p] of PACKS.entries()){
 Career.leave();open();select('pack',i);
 const supported=[...html.match(/<select id="cr-event"[^>]*>(.*?)<\/select>/)?.[1]?.matchAll(/value="(\d+)"/g)||[]].map(m=>+m[1]);
 for(const [event,[start,end]] of routes.entries()){
   const numbers=event===0?p.holes.slice(0,3).map(h=>h.n):Array.from({length:end-start+1},(_,k)=>k+start);
   const available=numbers.length===end-start+1&&numbers.every(n=>p.holes.some(h=>h.n===n));
   assert.equal(supported.includes(event),available,p.id+' event '+event);
   if(!available)continue;
   Career.leave();open();select('pack',i);select('event',event);click('play');
   for(const [j,n] of numbers.entries()){
     assert.equal(game.hole.n,n);
     assert.equal(game.course.id,p.id);
     assert.ok(Career.active(game));finish();
     if(j+1<numbers.length){
       const t=Career.next(game);assert.deepEqual(t,{idx:i,hole:numbers[j+1]});begin(t.idx,t.hole);
     }
   }
   assert.ok(Career.complete(game));open();click('onward');
   assert.equal(game.hole.n,p.holes[(p.holes.findIndex(h=>h.n===numbers.at(-1))+1)%p.holes.length].n);
   assert.equal(Career.active(game),false);events++;
 }
}
// The app owns failure and cancellation. Only a successful load runs its callback.
window.LinksLoad=(idx,callback)=>{loading={idx,callback}};
const lakeside=index('lakeside-penn-yan'),granite=index('granite-links');
open();select('pack',lakeside);assert.match(html,/Sprint · 1, 3, 4/);
const before=values.get(key);click('play');
assert.equal(values.get(key),before);assert.equal(loading.idx,lakeside);
loading.callback();finish();assert.deepEqual(Career.next(game),{idx:lakeside,hole:3});
const prior=game,first=values.get(key);
open();click('nav0');select('pack',granite);click('play');
assert.equal(loading.idx,granite);assert.equal(values.get(key),first);assert.equal(game,prior);
assert.ok(Career.active(game));open();click('nav3');select('course',granite);click('hole27');click('study');
assert.equal(loading.idx,granite);assert.ok(Career.active(game));assert.equal(values.get(key),first);
loading.callback();assert.equal(Career.active(game),false);assert.equal(game.hole.n,27);
reload();open();click('card0');click('go');
assert.equal(loading.idx,lakeside);assert.equal(game.hole.n,27);assert.equal(values.get(key),first);
loading.callback();assert.equal(game.hole.n,3);assert.ok(Career.active(game));
console.log('Links career passed',{courses:PACKS.length,events,loadGuards:true});
