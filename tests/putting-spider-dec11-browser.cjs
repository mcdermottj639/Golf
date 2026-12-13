'use strict';
// v300: Dec 11 2026 putting film on the Spider Tour X L-neck. The session leads with six tiles above
// the fold, the putting grid carries a fifth (Dec 11) column that fits a 320px phone, Path left is an
// open fault with its evidence chip, the drill is in Coach, and the bag swap survives a Spider that
// Jack added by hand under his own spelling.
const assert=require('node:assert/strict');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');
const IDS=['link21-bench-20261211','spider-tourx-gamer-20261211','s21-spider-lneck-20261211','evolution-spider-20261211','putt-faults-20261211-v12','lesson-toes-on-the-line-20261211','action-overhead-spider-20261211','action-faceon-spider-20261211'];
const applied=ids=>{const a=JSON.parse(localStorage.getItem('caddiehq_v1')||'{}').feedApplied||[];return ids.every(i=>a.includes(i));};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,568],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port);await ready(p);
  await p.waitForFunction(applied,IDS);
  const st=await state(p);
  const put=st.clubs.filter(c=>c.cat==='putter'&&c.status==='gaming');
  assert.equal(put.length,1,'exactly one putter in the bag');assert.match(put[0].name,/Spider Tour X/);
  assert.equal(put[0].flow,undefined,'no toe-flow mismatch flag was set by inference');
  assert.equal(st.clubs.find(c=>/LINK\.2\.1/.test(c.name)).status,'backup');
  const f=st.faults.filter(x=>(x.discipline||'putting')==='putting');
  assert.deepEqual(f.map(x=>x.tag),['pace-calibration','path-left','strike-location','delivery-unverified','start-line-left','early-lift','stance-creep']);
  assert.match(f.find(x=>x.tag==='start-line-left').why,/^DOWNGRADED/,'settled faults keep their status word');
  assert.match(f.find(x=>x.tag==='early-lift').why,/^CLOSED/);assert.match(f.find(x=>x.tag==='stance-creep').why,/^CLOSED/);
  assert.ok(st.faults.some(x=>x.discipline==='swing'),'swing faults untouched by a putting push');
  const s=st.sessions.find(x=>x._fid==='s21-spider-lneck-20261211');
  assert.equal(s.detail.metrics.length,6);assert.ok(s.setup.length<100,'one-line setup');
  assert.equal(st.grids.putting.sessions.length,6,'four LINK columns + Dec 11 + Dec 13 (v303)');assert.ok(st.grids.swing,'swing grid untouched');
  assert.equal(st.actions.filter(a=>/OVERHEAD, ROUND TWO|TRUE FACE-ON/.test(a.text)).length,2,'capture to-dos reworded, none minted (v303 rewords face-on again)');
  await p.locator('#nav button[data-view="game"]').click();
  await p.locator('.labsel[data-disc="putting"]').click();
  assert.deepEqual(await p.locator('.faultrow h4').allInnerTexts(),['Pace calibration','Path left','Strike location','Delivery unverified']);
  assert.equal(await p.locator('#ev-fault-path-left').count()>0||await p.locator('.faultrow',{hasText:'Path left'}).locator('.evdl').count()===0,true,'path-left carries an evidence chip');
  assert.ok((await p.locator('#view h2').allInnerTexts()).some(t=>/Stroke evolution · on the LINK\.2\.1, then Spider Tour X/i.test(t)),'grid heading names both putters');
  assert.equal(await p.locator('.evohead span').count(),7,'label cell + six columns (Dec 13 added v303)');
  for(const r of await p.locator('.evorow summary').all()) assert.ok(await r.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'grid row fits');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'lab: no sideways scroll');
  await p.locator('.seslog',{hasText:'Spider L-neck, 12 putts'}).first().click();
  const tiles=p.locator('#view .stat');assert.equal(await tiles.count(),6);
  assert.equal((await tiles.first().locator('.v').innerText()).trim(),'0.5–5° left');
  if(width===390) assert.ok((await tiles.first().boundingBox()).y+(await tiles.first().boundingBox()).height<height,'first tile above the fold at 390');
  for(const t of await tiles.all()) assert.ok(await t.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'tile fits');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'session: no sideways scroll');
  assert.ok(JSON.stringify(st).includes('Toes on the target line'),'drill reached Coach state');
  // Existing phone: the LINK in the bag and a Spider added by hand under his own spelling.
  await p.evaluate(ids=>{const s=JSON.parse(localStorage.getItem('caddiehq_v1'));
    s.clubs=s.clubs.filter(c=>!/spider/i.test(c.name));s.clubs.push({id:'manual-x',name:'Spider Tour X L Neck',cat:'putter',status:'backup',spec:'Mallet',rounds:0});
    s.clubs.find(c=>/LINK\.2\.1/.test(c.name)).status='gaming';
    s.feedApplied=s.feedApplied.filter(i=>!ids.includes(i));localStorage.setItem('caddiehq_v1',JSON.stringify(s));},IDS);
  await p.reload();await ready(p);await p.waitForFunction(applied,IDS);
  const s2=await state(p),sp=s2.clubs.filter(c=>/spider/i.test(c.name));
  assert.equal(sp.length,1,'patched in place, not duplicated');assert.equal(sp[0].id,'manual-x');assert.equal(sp[0].status,'gaming');assert.equal(sp[0].name,'Spider Tour X L Neck');
  assert.equal(s2.clubs.find(c=>/LINK\.2\.1/.test(c.name)).status,'backup');
  assert.deepEqual(errors,[]);
  console.log('PASS Dec 11 Spider film',JSON.stringify({width,height}));await ctx.close();
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
