'use strict';
// v302 Overview Phase 3: header on one short row, numbers first, glance block, tiles, indoor table,
// Duo Book on Overview. Display only: golf state must be unchanged. "Before" is the same build with
// overview.css and overview.js blocked, which is exactly v301's Overview.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');
const out=process.env.CADDIE_QA_DIR||'/tmp/caddie-overview-qa';fs.mkdirSync(out,{recursive:true});
const pick=s=>s&&{rounds:s.rounds,sessions:s.sessions,clubs:s.clubs,profile:s.profile,carries:s.carries,bays:s.bays,mental:s.mental,tests:s.tests};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||undefined,args:['--no-sandbox']});
 const open=async(vp,{block=false,url='/'}={})=>{
  const ctx=await browser.newContext({viewport:vp,deviceScaleFactor:2,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  if(block)await p.route(/\/overview\.(js|css)$/,r=>r.fulfill({status:200,contentType:/css$/.test(r.request().url())?'text/css':'text/javascript',body:''}));
  await p.goto(base+url);await ready(p);await p.waitForTimeout(400);
  return {ctx,p,errors};
 };
 const fits=async(p,label)=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+': no sideways scroll');
 try{
 for(const vp of [{width:390,height:844},{width:320,height:568}]){
  const tag=vp.width;
  {const b=await open(vp,{block:true});await b.p.screenshot({path:path.join(out,'before-'+tag+'.png')});assert.deepEqual(b.errors,[]);await b.ctx.close();}
  const {ctx,p,errors}=await open(vp);
  const before=pick(await state(p));
  // header: one short row, no workspace subline, no Overview heading
  assert.equal(await p.locator('.hq-brand small').isVisible(),false,'workspace subline hidden');
  assert.equal(await p.locator('.hq-page-heading').isVisible(),false,'Overview heading hidden');
  // hero: no headline/tagline; four numbers, then the one thing, then the buttons, then the record
  assert.equal(await p.locator('.hq-hero .hq-title').isVisible(),false);
  assert.equal(await p.locator('.hq-hero .hq-subtitle').isVisible(),false);
  const y=s=>p.locator(s).first().evaluate(e=>e.getBoundingClientRect().top);
  const [mY,oY,aY,rY]=[await y('.hq-hero .hq-metrics'),await y('.hq-hero .ov-one'),await y('.hq-hero .hq-hero-actions'),await y('.hq-hero .hq-hero-record')];
  assert.ok(mY<oY&&oY<aY&&aY<rY,'numbers, one thing, buttons, record in that order');
  const btnTops=await p.locator('.hq-hero .hq-hero-actions .hq-btn').evaluateAll(b=>b.map(x=>Math.round(x.getBoundingClientRect().top)));
  assert.equal(new Set(btnTops).size,1,'three hero buttons on one row');
  // glance block right under the hero
  assert.equal(await p.locator('.hq-hero + .ov-glance').count(),1,'glance sits under the hero');
  const steps=await p.locator('.ov-step small').allInnerTexts();
  assert.deepEqual(steps.map(s=>s.toLowerCase()),['off the tee','greens','up & down','putts']);
  assert.equal(await p.locator('.ov-step.ov-low').count(),1,'one red ring');
  assert.equal(await p.locator('.ov-putt .ov-bar > span').count()>0,true,'putt bar');
  assert.equal(await p.locator('.ov-gap .ov-gaprow b').count(),3,'course, gap, sim');
  const gap=await p.locator('.ov-gap .ov-gaprow b').allInnerTexts();
  assert.ok(Math.abs((+gap[0])-(+gap[2])-(+gap[1]))<0.051||Math.abs((+gap[2])-(+gap[0])-(+gap[1]))<0.051,'gap adds up');
  // the hero numbers and the glance block start on the first screen at 390 (as in the LAB)
  if(tag===390)assert.ok(await y('.ov-glance')<vp.height,'glance starts on the first screen');
  // indoor table, full cards one tap away
  const rows=await p.locator('.ov-table tbody tr').count();assert.ok(rows>=2,'indoor rows');
  assert.equal(await p.locator('.indoornums').isVisible(),false,'full cards tucked');
  await p.locator('.ov-more').click();assert.equal(await p.locator('.indoornums').isVisible(),true,'full cards shown');
  // tiles: label on top, 11px floor on everything new
  const small=await p.evaluate(()=>[...document.querySelectorAll('.ov-glance *, .ov-one *, .ov-indoor *, .stat *, .hq-metric *')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<11).length);
  assert.equal(small,0,'no text under 11px');
  await fits(p,'overview '+tag);
  await p.screenshot({path:path.join(out,'after-'+tag+'.png')});
  if(tag===390)await p.locator('.ov-glance').screenshot({path:path.join(out,'after-390-glance.png')});
  // a table row opens that round's card; back to Overview
  await p.locator('.ov-table tbody tr').first().click();
  await p.waitForFunction(()=>document.getElementById('view').dataset.page==='round');
  await p.locator('#nav button[data-view="home"]').click();
  assert.equal(await p.locator('.ov-glance').count(),1,'glance rebuilt once');
  // the one thing scrolls to its card
  await p.locator('.ov-one').click();await p.waitForTimeout(700);
  assert.ok(await p.locator('#view .card.one').evaluate(e=>{const r=e.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0;}),'one-thing card in view');
  // night mode renders without errors and still fits
  await p.locator('.themebtn').click();await fits(p,'night '+tag);await p.locator('.themebtn').click();
  assert.deepEqual(pick(await state(p)),before,'golf state unchanged');
  assert.deepEqual(errors,[]);
  console.log('PASS overview phase 3',JSON.stringify({width:tag,steps,gap,rows}));
  await ctx.close();
 }
 // Duo Book on the inner screen (960x676, wide): before = v301 single page
 const book={width:960,height:676};
 {const b=await open(book,{block:true});await b.p.screenshot({path:path.join(out,'before-book.png')});await b.ctx.close();}
 {
  const {ctx,p,errors}=await open(book,{url:'/?duo=book'});
  const before=pick(await state(p));
  assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('ov-book')),true,'Book on Overview');
  const inLeft=await p.evaluate(()=>{const l=document.getElementById('ovLeft');return ['header.hero','.hq-hero','.ov-glance','section.nums','#nav'].map(s=>!!l.querySelector(':scope > '+s));});
  assert.deepEqual(inLeft,[true,true,true,true,true],'left page: header, hero, glance, numbers, tab bar');
  const v=await p.locator('#view').evaluate(e=>e.getBoundingClientRect().left);assert.ok(v>=480,'right page starts past the crease');
  const brand=await p.locator('.hq-brand').evaluate(e=>Math.round(e.getBoundingClientRect().top)),acts=await p.locator('.hq-shell-actions').evaluate(e=>Math.round(e.getBoundingClientRect().top));
  assert.ok(Math.abs(brand-acts)<30,'brand and buttons share one row');
  assert.equal(await p.locator('#ovBookBtn').innerText(),'✕ Single page');
  await fits(p,'book');
  await p.screenshot({path:path.join(out,'after-book.png')});
  // switching tab leaves Book and sends every node home (the LAB left the hero on the right page)
  await p.locator('#nav button[data-view="bag"]').click();
  assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('ov-book')),false,'no Book off Overview');
  assert.equal(await p.evaluate(()=>!document.querySelector('#ovLeft > *')&&!!document.querySelector('body > header.hero')&&!!document.querySelector('body > #nav')&&!document.querySelector('.hq-hero')),true,'nodes home, no stray hero');
  await p.screenshot({path:path.join(out,'after-book-bag.png')});
  await p.locator('#nav button[data-view="home"]').click();
  assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('ov-book')),true,'Book again on Overview');
  await p.locator('#ovBookBtn').click();
  assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('ov-book')),false,'Single page');
  assert.equal(await p.evaluate(()=>localStorage.getItem('caddiehq:duo-mode')),'off');
  assert.deepEqual(pick(await state(p)),before,'golf state unchanged (Book)');
  assert.deepEqual(errors,[]);
  console.log('PASS overview book');
  await ctx.close();
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
