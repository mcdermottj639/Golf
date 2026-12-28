// Today → Play hole screen (v333, v334): pick any hole from the title, Close stays reachable on the iPhone Duo,
// a draft card can be thrown away, Save goes on to the next hole with one Undo, and a finished round can be deleted. Real taps; each fact is read from its own node or from the saved draft.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined),args:['--no-sandbox']});
 // 466 by 677 is the Duo folded and 960 by 676 is it open, both measured from Jack's screenshots.
 try{for(const [width,height] of [[320,568],[390,763],[466,677],[960,676]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await context.newPage(),errors=[];
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'?classic');await ready(p);const before=(await state(p)).rounds.length,grip=(await state(p)).settings.gripRounds;await p.goto(url+'?today');
  const f=p.frameLocator('#todayShell iframe');await f.locator('.tdhero').waitFor();const run=(fn,arg)=>f.locator('body').evaluate(fn,arg);
  await run(()=>{go('play');playX.prefs(D.prep.findIndex(c=>c.id==='shadow-wood-south'))});
  const sheet=f.locator('#plySheet'),tap=name=>sheet.getByRole('button',{name,exact:true}).tap(),tag=' at '+width+'x'+height;
  const scores=()=>run(()=>Object.values(JSON.parse(localStorage.getItem('chq2.playStateV1')).drafts).flatMap(d=>Object.keys(d.scores)));
  const logHole=n=>f.locator('#view').getByRole('button',{name:'Log hole '+n}).first();
  const duo=width>=420&&height<=720;

  await logHole(1).tap();await tap('Save · Hole 2');await sheet.locator('#plySheetName',{hasText:'Hole 2'}).waitFor();
  assert.equal(await sheet.locator('#plySheetName').innerText(),'Hole 2');
  // Close, Card and the running score sit clear of the Duo's clock and signal, which cover about 100px of the top right.
  const edges=await sheet.evaluate(d=>['[aria-label="Close"]','[aria-label="Scorecard"]','.lgRun','.lgStrip'].map(q=>{const r=d.querySelector('.lgTop '+q).getBoundingClientRect(),dr=d.getBoundingClientRect();return [q,Math.round(dr.right-r.right),r.width>=44||q==='.lgRun',r.height>=44||q==='.lgRun']}));
  for(const [q,gap,wide,tall] of edges){assert.ok(gap>=(duo?100:0),q+' keeps '+(duo?'100px':'inside the sheet')+tag+', gap '+gap);assert.ok(wide&&tall,q+' is a full tap target'+tag)}
  assert.equal(await run(()=>document.documentElement.scrollWidth>innerWidth),false,'no sideways scroll'+tag);
  if(duo)assert.ok(await sheet.evaluate(d=>d.getBoundingClientRect().right-d.querySelector('.lgPlan .lgGuide').getBoundingClientRect().right>=100),'Hole guide keeps clear of the clock and signal'+tag);


  // Undo takes the save back: hole 1 reopens with its score, unsaved, and the card is empty again.
  assert.equal(await sheet.locator('.lgUndo span').innerText(),'Hole 1 saved · 5, Par');
  assert.ok(await sheet.locator('.lgUndo .plyBtn').evaluate(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.width>=44}));
  await tap('Undo saving hole 1');assert.equal(await sheet.locator('#plySheetName').innerText(),'Hole 1');assert.deepEqual(await scores(),[]);
  assert.equal(await sheet.locator('.lgUndo').count(),0);
  await tap('6, Bogey');await tap('Save · Hole 2');await sheet.locator('#plySheetName',{hasText:'Hole 2'}).waitFor();
  assert.equal(await sheet.locator('.lgUndo span').innerText(),'Hole 1 saved · 6, Bogey');
  // The bar goes with the first tap on the new hole, and then the hole fits the folded Duo without scrolling.
  await tap('4, Par');assert.equal(await sheet.locator('.lgUndo').count(),0);
  if(width===466)assert.ok(await sheet.evaluate(d=>d.scrollHeight<=d.clientHeight+1),'the hole fits the folded Duo without scrolling');
  // The title opens the hole list. A hole there opens that hole's entry.
  await tap('Hole 2, choose another hole');assert.equal(await sheet.locator('#plySheetName').innerText(),'Select a hole');
  assert.equal(await sheet.locator('.plyGrid .plyBtn').count(),18);assert.equal(await sheet.locator('.plyGrid .plyBtn.isOn b').innerText(),'2');
  assert.equal(await sheet.locator('.plyGrid .plyBtn').first().evaluate(b=>b.getBoundingClientRect().height>=44),true);
  await sheet.locator('.plyGrid .plyBtn').nth(6).tap();
  assert.equal(await sheet.locator('#plySheetName').innerText(),'Hole 7');assert.match(await sheet.locator('.lgSub').innerText(),/^Par 5 · 492 yd · Index 1$/);
  // Taps that are not saved are named before they can be lost, and Back keeps them.
  await tap('6, Bogey');await tap('Hole 7, choose another hole');
  assert.match(await sheet.locator('.plySheetContent > .plyHint').innerText(),/^Hole 7 has taps that are not saved\./);
  await tap('Back');assert.deepEqual(await sheet.locator('.lgScore[aria-pressed="true"]').evaluateAll(a=>a.map(b=>b.getAttribute('aria-label'))),['6, Bogey']);
  // Close leaves the hole without saving it.
  await tap('Close');assert.equal(await sheet.evaluate(d=>d.open),false);assert.deepEqual(await scores(),['1']);

  // Classic shows this same round, read only, and Continue in Play comes back to it. Classic starts no card of its own.
  await f.locator('.plyFirst').getByRole('button',{name:/^Full scorecard in Classic/}).tap();
  const shown=p.locator('.play-round');await shown.waitFor();
  assert.match(await shown.locator('.play-round-head').innerText(),/^Shadow Wood South · White \(III\) tees · .*\n\s*6 strokes · \+1 to par · 1 hole played$/);
  assert.equal(await shown.locator('.play-round-card tr').nth(2).locator('td').first().innerText(),'6');
  assert.equal(await shown.locator('.play-round-card').evaluate(t=>[...t.querySelectorAll('th,td')].some(c=>c.scrollWidth>c.clientWidth+1)),false,'no clipped cell'+tag);
  assert.ok(!(await state(p)).live);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Classic does not scroll sideways'+tag);
  await shown.getByRole('button',{name:'Continue in Play'}).tap();await f.locator('#view[data-route="play"]').waitFor();await logHole(7).waitFor(); // the hole he was last on
  assert.deepEqual(await scores(),['1']);
  // Throwing the card away asks first. Keep it changes nothing.
  await f.locator('.plyFirst').getByRole('button',{name:/^Card/}).tap();await tap('Discard this round');
  assert.equal(await sheet.locator('#plySheetName').innerText(),'Discard this round?');
  assert.match(await sheet.locator('.plySheetContent > .plyHint').innerText(),/^This removes the 1 hole logged on this card/);
  await tap('Keep it');assert.equal(await sheet.locator('#plySheetName').innerText(),'Scorecard');assert.deepEqual(await scores(),['1']);
  await tap('Discard this round');await tap('Discard round');
  assert.deepEqual(await scores(),[],'the draft card is blank'+tag);assert.equal(await sheet.evaluate(d=>d.open),false);
  await logHole(1).waitFor();
  // The same link is in the hole list, and only when there is something to discard.
  await logHole(1).tap();await tap('Hole 1, choose another hole');assert.equal(await sheet.getByRole('button',{name:'Discard this round',exact:true}).count(),0);
  await tap('Back');await tap('Save · Hole 2');await sheet.locator('#plySheetName',{hasText:'Hole 2'}).waitFor();await tap('Hole 2, choose another hole');await tap('Discard this round');await tap('Discard round');
  assert.deepEqual(await scores(),[]);
  // A round finished in Play can be deleted from its own page, after a confirm. Classic's card and the counters go with it.
  await logHole(1).waitFor();await logHole(1).tap();await tap('Save · Hole 2');await sheet.locator('#plySheetName',{hasText:'Hole 2'}).waitFor();
  await tap('Scorecard');await tap('Finish and save round');await tap('Finish round');await sheet.locator('#plySheetName',{hasText:'Round ·'}).waitFor();
  assert.equal((await state(p)).rounds.length,before+1);assert.equal((await state(p)).settings.gripRounds,grip+1);
  await tap('Delete this round');assert.equal(await sheet.locator('#plySheetName').innerText(),'Delete this round?');
  await tap('Keep it');assert.equal((await state(p)).rounds.length,before+1,'Keep it deletes nothing');
  await tap('Delete this round');await tap('Delete round');
  assert.equal(await run(()=>JSON.parse(localStorage.getItem('chq2.playStateV1')).saved.length),0);
  assert.equal((await state(p)).rounds.length,before);assert.equal((await state(p)).settings.gripRounds,grip);
  // A finished round is a record. Nothing here reaches it.
  await logHole(1).waitFor();await p.waitForTimeout(400); // closing the sheet steps the history back; let it settle before leaving
  await p.goto(url+'?classic');await ready(p);assert.equal((await state(p)).rounds.length,before);
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('today-hole-nav-browser ok: hole list, Close and discard at 320, 390, Duo folded and Duo open');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
