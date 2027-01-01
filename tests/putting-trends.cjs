// Synthetic full cards through Today's existing display adapter. No network or account.
'use strict';
const assert=require('node:assert/strict');

function card(day,count,mode='tournament'){
 const putts=[];
 for(let hole=1;hole<=18;hole++){
  const strokes=hole<=count?2:1;
  for(let putt=1;putt<=strokes;putt++){
   const made=putt===strokes, start=putt===1?12:hole;
   const miss=made||day===1?undefined:['Long left','Short right','Long right','Short'][hole-1];
   putts.push({hole,putt,made,start,roll:start,leave:made?0:hole,sg:made?.1:-.4,miss});
  }
 }
 return {id:'test'+day,name:'Hill '+day,course:'Hill '+day,mode,playedAt:'2026-01-0'+day+'T12:00:00Z',
  greenSpeed:'Fast',stimp:day===3?11:null,tees:'Middle',pins:'Hard',grip:day===2?'claw':'unknown',putts};
}
const rounds=[card(1,1),card(2,4),card(3,5),card(4,2),card(5,3),card(6,2,'single'),card(7,2)];
const event=(id,kind,cards)=>({id,kind,course:cards[0].course,asOf:cards.at(-1).playedAt,closed:true,rank:'T2',entries:12,finishedRank:'T2',finishers:10,
 score:cards.reduce((s,r)=>s+r.putts.length-36,0),field:1,top10:-1,
 rounds:cards.map(r=>({id:r.id,score:r.putts.length-36,field:1,top10:-1}))});
const sample={rounds:[...rounds,rounds[1],{...card(8,1),putts:rounds[0].putts.slice(0,5)}],events:[
 event('week/1','weekly',rounds.slice(0,4)),event('day/1/2','daily',[rounds[4]]),event('day/1/3','daily',[rounds[6]])]};
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function display(golf){
 const ctx={D:{golf},views:{},ico:()=>'',fmt:(v,n=0)=>Number.isFinite(v)?(v>0?'+':'')+v.toFixed(n):'—',
 esc:x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),
 document:{head:{insertAdjacentHTML(){}},getElementById:()=>({})},latestEvents:()=>['daily','weekly'].map(k=>golf.events.find(e=>e.kind===k)).filter(Boolean),
 savedRanks:()=>[],seasonRanks:()=>[],jumpRight(){},render(){ctx.screen=ctx.views.putt()}};
 ctx.window=ctx;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../today/putt.js'),'utf8'),ctx);
 ctx.render();return ctx;
}
function check(){
 const app=display(sample),p=app.Putt;
 const putts=()=>+app.screen.match(/class="gpTotals".*?gpInk"><div><b>(\d+)<\/b>/)[1];
 const count=()=>app.screen.split('Putt.trendRound(').length-1;
 assert.match(app.screen,/No History labels/);
 p.round(1);assert.equal(putts(),22);
 assert.match(app.screen,/4 of 4 misses labeled/);
 const out={scrollIntoView(){}},btn={getAttribute:()=>false,closest:()=>({querySelector:()=>out,querySelectorAll:()=>[]})};
 p.misses(btn,0,3);assert.match(out.innerHTML,/Short · 2 putts/);assert.match(out.innerHTML,/Short right/);
 assert.match(app.screen,/Short<\/span><b>2<\/b>.*?3.00 ft/);
 p.review('running');assert.equal(putts(),41);
 p.review('event');assert.equal(putts(),84);
 p.mode('daily');p.history('day/1/3');assert.equal(putts(),20);
 p.mode('trends');assert.equal(count(),6);
 p.trendFilter('kind','weekly');assert.equal(count(),4);
 p.trendRound(2);assert.equal(putts(),23);assert.match(app.screen,/4 of 5 misses labeled/);
 p.trendScope('running');assert.equal(putts(),64);
 p.trendScope('all');assert.equal(putts(),84);
 p.trendFilter('stage','later');assert.match(app.screen,/No misses in this selection/);
 p.trendFilter('stage','first');p.trendFilter('distance','4');
 p.trendFilter('speed','n:11');assert.equal(count(),1);
 p.trendFilter('kind','single');assert.equal(count(),1);
 p.openCard(5);assert.match(app.screen,/Hill 6/);
 p.mode('trends');p.trendFilter('kind','tournament');p.trendFilter('grip','claw');assert.equal(count(),1);
 p.openCard(1);assert.equal(putts(),22);assert.match(app.screen,/Round 2/);
 p.mode('compare');assert.equal(app.screen.split('class="dirPanel"').length-1,2);
 p.mode('speed');assert.match(app.screen,/class="dirPanel"/);
 p.mode('trends');p.trendFilter('kind','daily');assert.equal(count(),2);
 for(const m of ['sg','putts','made','three']){p.trendFilter('metric',m);assert(!app.screen.includes('NaN'))}
 p.trendFilter('speed','missing');assert.match(app.screen,/No full cards/);
 const other=display({rounds:[card(1,1,'single')],events:[]});
 other.Putt.mode('trends');other.Putt.trendFilter('kind','single');assert.match(other.screen,/No History labels/);
 console.log('PASS History, direction detail, mode isolation, three scopes, trend controls, empty samples and full-card deduplication');
}
check();
function speedChecks(){
 const app=display(sample),p=app.Putt;
 const strip=()=>app.screen.match(/class="gpSpeed">(.*?)<\/div><\/div>/)?.[1]||'';
 assert.match(strip(),/R1.*Stimp<b>Not listed.*Green speed<b>Fast/);
 assert.match(app.screen,/R3 · .*?Stimp 11 · Fast/);
 const out={scrollIntoView(){}},btn={getAttribute:()=>false,closest:()=>({querySelector:()=>out,querySelectorAll:()=>[]})};
 p.misses(btn,0,0);assert.match(out.innerHTML,/Direction unknown · 1 putt/);
 p.round(2);assert.match(strip(),/R3.*Stimp<b>11.*Green speed<b>Fast/);
 p.review('running');assert.equal(strip().split('Green speed').length-1,3);
 p.review('event');assert.equal(strip().split('Green speed').length-1,4);
 p.mode('daily');assert.match(strip(),/Not listed/);assert.doesNotMatch(strip(),/>11</);
 p.mode('trends');assert.match(app.screen,/Direction on 4\/5 misses/);
 p.trendRound(2);assert.match(strip(),/Selected.*Stimp<b>11/);
 p.openCard(5);assert.match(strip(),/Round.*Not listed.*Fast/);
 const cases=[{stimp:-1,greenSpeed:'Unknown'},{stimp:null,greenSpeed:'<Fast>'},{stimp:9.5,greenSpeed:null}];
 for(const [i,value] of cases.entries()){
  const a=display({rounds:[{...card(1,1,'single'),...value}],events:[]});
  a.Putt.openCard(0);
  assert.match(a.screen,[/Stimp<b>Not listed.*Green speed<b>Not listed/,/Stimp not listed · &lt;Fast&gt;/,/Stimp<b>9.5.*Green speed<b>Not listed/][i]);
  assert(!a.screen.includes('<Fast>'));
 }
 console.log('PASS per-round Stimp, labels, absent readings, running scopes and unclassified misses');
}
speedChecks();
