'use strict';
// v301: every putter gets a Full putter history page — from its Bag row (gamer) and its bench row
// (backup). It reads film sessions, grid columns, make tests and bag changes; nothing is written.
const assert=require('node:assert/strict');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');
const ID='s21-spider-lneck-20261211';
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,568],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port);await ready(p);
  await p.waitForFunction(id=>(JSON.parse(localStorage.getItem('caddiehq_v1')||'{}').feedApplied||[]).includes(id),ID);
  const before=JSON.stringify(await state(p));
  const bench=async()=>{await p.locator('#nav button[data-view="bag"]').click();const bf=p.locator('details#bag-bench');if(await bf.count()&&!(await bf.evaluate(e=>e.open)))await bf.locator('summary').first().click();};
  const fits=async label=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+': no sideways scroll');
  // Spider, from its Bag row.
  await p.locator('#nav button[data-view="bag"]').click();
  const row=p.locator('details.bag-item',{hasText:'Spider Tour X'}).first();
  await row.locator(':scope > summary').click();
  await row.locator('[data-action="putter-history"]').click();
  assert.equal(await p.locator('#view h2').first().innerText(),'TaylorMade Spider Tour X');
  const tiles=await p.locator('.putter-tiles .stat .v').allInnerTexts();
  assert.deepEqual(tiles,['3','2','0','2'],'Spider: 3 film · 2 grid columns (Dec 11, Dec 13) · 0 tests · 2 bag changes');
  assert.equal(await p.locator('.seslog').count(),3);
  assert.match(await p.locator('.seslog').first().innerText(),/Dec 13/);
  assert.equal(await p.locator('.evohead span').count(),3,'label + Dec 11 + Dec 13 columns');
  assert.equal((await p.locator('.evohead span').nth(1).innerText()).trim().toUpperCase(),'DEC 11');
  assert.equal(await p.locator('.evos').count(),0,'no latest-read state on a putter page');
  for(const t of await p.locator('.putter-tiles .stat').all()) assert.ok(await t.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'tile fits');
  await fits('spider');
  // A film session opens.
  await p.locator('.seslog').first().click();
  assert.match(await p.locator('#view h2').first().innerText(),/film breakdown/);
  // LINK, from the bench.
  await bench();
  await p.locator('.bench-item',{hasText:'LINK.2.1'}).locator('[data-action="putter-history"]').click();
  assert.equal(await p.locator('#view h2').first().innerText(),'L.A.B. Golf LINK.2.1');
  const lt=await p.locator('.putter-tiles .stat .v').allInnerTexts();
  assert.equal(lt[1],'4','LINK owns the first four grid columns');
  assert.ok(+lt[0]>=4,'LINK film sessions found');
  assert.equal(await p.locator('.evohead span').count(),5);
  await fits('link');
  // Newport 2 from the bench: Oct 30 shootout, no grid columns.
  await bench();
  await p.locator('.bench-item',{hasText:'Newport 2'}).locator('[data-action="putter-history"]').click();
  const nt=await p.locator('.putter-tiles .stat .v').allInnerTexts();
  assert.equal(nt[0],'1');assert.equal(nt[1],'0');assert.equal(await p.locator('.evohead').count(),0);
  await fits('newport');
  // Back to the bag, and nothing in golf state changed.
  await p.locator('.backlink').click();
  assert.ok(await p.locator('.bag-scan').count()>0,'back to My Bag');
  const after=await state(p);delete after.updates;const b=JSON.parse(before);delete b.updates;
  assert.deepEqual(after.clubs,b.clubs);assert.deepEqual(after.sessions,b.sessions);assert.deepEqual(after.grids,b.grids);
  assert.deepEqual(errors,[]);
  console.log('PASS putter history',JSON.stringify({width,height,spider:tiles,link:lt,newport:nt}));await ctx.close();
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
