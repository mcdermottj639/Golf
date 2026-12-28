// Today → Play: the one-screen hole logger and the scorecard (v330), the made-putt row, the stats strip, the hole guide
// and Live stats (v332), on a phone at 320 and 390.
// Every tap goes through the real button. A value is read from the saved draft or from the node that shows it,
// never from the whole page's text.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined),args:['--no-sandbox']});
 try{for(const [width,height] of [[320,568],[390,763]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await context.newPage(),errors=[];
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'?classic');await ready(p);await p.goto(url+'?today');
  const f=p.frameLocator('#todayShell iframe');await f.locator('.tdhero').waitFor();const run=(fn,arg)=>f.locator('body').evaluate(fn,arg);
  await run(()=>{go('play');playX.prefs(D.prep.findIndex(c=>c.id==='shadow-wood-south'))});
  const sheet=f.locator('#plySheet'),tap=name=>sheet.getByRole('button',{name,exact:true}).tap();
  const draft=()=>run(()=>Object.values(JSON.parse(localStorage.getItem('chq2.playStateV1')).drafts).find(d=>Object.keys(d.scores).length)?.scores||{});
  const layout=async label=>{const bad=await run(()=>{const d=document.querySelector('#plySheet'),out=[];
    if(document.documentElement.scrollWidth>innerWidth)out.push('page scrolls sideways');
    for(const b of d.querySelectorAll('button')){const r=b.getBoundingClientRect(),n=b.getAttribute('aria-label')||b.textContent;
      if(r.height<43.5)out.push('short button '+n);if(b.classList.contains('lgChip')&&r.width<43.5)out.push('narrow chip '+n+' '+r.width);
      if(b.scrollWidth>b.clientWidth+1)out.push('clipped label '+n);if(r.right>innerWidth+.5||r.left<-.5)out.push('off screen '+n)}
    for(const e of d.querySelectorAll('*'))if(!e.children.length&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<11)out.push('small type '+e.textContent);
    return out});assert.deepEqual(bad,[],label+' at '+width)};

  // Hole 1, a par 5. The header names the hole and the card's own numbers.
  await f.locator('#view').getByRole('button',{name:'Log hole 1'}).first().tap();
  assert.equal(await sheet.locator('#plySheetName').innerText(),'Hole 1');
  assert.match(await sheet.locator('.lgSub').innerText(),/^Par 5 · \d+ yd · Index 3$/);
  assert.match(await sheet.locator('.lgPlan span').innerText(),/\w/,'the plan for this course shows on its hole');
  assert.equal(await sheet.locator('.lgStrip').count(),0,'no stats strip before a hole is saved');
  assert.equal(await sheet.getByRole('button',{name:'The last putt was given',exact:true}).count(),0,'the made-putt row waits for a putt count');
  assert.equal(await sheet.locator('.lgProg i').count(),18);
  // Par is lit to start. Nothing else is: a blank is not a two-putt.
  assert.deepEqual(await sheet.locator('.lgChip[aria-pressed="true"]').evaluateAll(a=>a.map(b=>b.getAttribute('aria-label'))),['5, Par']);
  await layout('logger');
  if(width===390)assert.ok(await sheet.evaluate(d=>d.scrollHeight<=d.clientHeight+1),'the hole fits one screen at 390 by 763');
  await tap('6, Bogey');await tap('2 putts');
  // The putt that went in: a length or Given, one slot. Picking either clears the other; no putts clears both.
  await tap('Holed from 4–6 ft');await tap('The last putt was given');
  assert.deepEqual(await sheet.locator('.lgMade[aria-pressed="true"]').evaluateAll(a=>a.map(b=>b.getAttribute('aria-label'))),['The last putt was given']);
  await tap('0 putts');assert.equal(await sheet.locator('.lgMade').count(),0);await tap('2 putts');
  assert.equal(await sheet.locator('.lgMade[aria-pressed="true"]').count(),0,'a chip-in clears the made putt');
  // The line over Left, Hit and Right says what that row records, then what he tapped with the round's count.
  assert.deepEqual(await sheet.locator('.lgFw').evaluate(d=>[d.querySelector('b').textContent,d.querySelector('span').textContent]),['Fairway','Tap Hit, or where it missed.']);
  await tap('Holed from 4–6 ft');await tap('Fairway missed left');
  assert.deepEqual(await sheet.locator('.lgFw').evaluate(d=>[d.querySelector('b').textContent,d.querySelector('span').textContent]),['Fairway missed left','0 of 1 with this hole']);
  await tap('Green missed short');await tap('No shot at the green');
  await tap('Driver off the tee');
  await tap('Club into the green');await sheet.locator('.plyRow',{hasText:'7-iron'}).tap();
  await tap('Yards to the hole');await tap('150–175 yards');
  assert.equal(await sheet.getByRole('button',{name:/^Yards to the hole/}).innerText(),'150–175');
  await tap('Add a note for this hole');await sheet.locator('.lgNote').fill('Pulled it. Lay up next time.');
  assert.ok(await sheet.locator('.lgNote').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=16),'the note box does not zoom the phone');
  await layout('logger filled');
  // Hole guide opens over the hole and Back returns with every tap intact.
  await tap('Hole guide for hole 1');assert.equal(await sheet.locator('#plySheetName').innerText(),'Hole 1 guide');
  assert.equal(await sheet.locator('svg.lgMap polyline').count(),2);await layout('guide');
  await sheet.getByRole('button',{name:'Back',exact:true}).tap();
  assert.equal(await sheet.locator('.lgNote').inputValue(),'Pulled it. Lay up next time.');
  assert.equal(await sheet.locator('.lgChip[aria-pressed="true"]').count(),9);
  await tap('Save · Hole 2');await sheet.locator('#plySheetName',{hasText:'Hole 2'}).waitFor();
  let d=await draft();
  assert.deepEqual({s:d[1].s,putts:d[1].putts,pm:d[1].pm,gimme:d[1].gimme,fw:d[1].fw,fmiss:d[1].fmiss,gir:d[1].gir,gmiss:d[1].gmiss,noshot:d[1].noshot,tee:d[1].tee,app:d[1].app,ay:d[1].ay,note:d[1].note},
    {s:6,putts:2,pm:'s',gimme:undefined,fw:false,fmiss:'L',gir:false,gmiss:'S',noshot:true,tee:'Driver',app:'7-iron',ay:'f',note:'Pulled it. Lay up next time.'});

  // Hole 2: the score alone. Putts, fairway and green stay empty.
  // Save went straight on to hole 2, with one chance to take hole 1 back.
  assert.equal(await sheet.locator('.lgUndo span').innerText(),'Hole 1 saved · 6, Bogey');
  assert.match(await sheet.locator('.lgRun').innerText(),/^\+1\s*thru 1$/);
  // The strip counts the saved holes only, the way the card does.
  assert.deepEqual(await sheet.locator('.lgStrip b').allInnerTexts(),['0/1','0/1','2','0/1']);
  await tap('Save · Hole 3');await sheet.locator('#plySheetName',{hasText:'Hole 3'}).waitFor();
  d=await draft();assert.equal(d[2].s,4);assert.equal(d[2].putts,null);assert.equal(d[2].fw,null);assert.equal(d[2].gir,null);

  // Hole 3, a par 3: no fairway row and no second club. A birdie cannot carry three putts.
  assert.equal(await sheet.locator('#plySheetName').innerText(),'Hole 3');
  assert.equal(await sheet.getByRole('button',{name:'Fairway hit',exact:true}).count(),0);assert.equal(await sheet.locator('.lgFw').count(),0);
  assert.equal(await sheet.getByRole('button',{name:/^Club into the green/}).count(),0);
  await tap('2, Birdie');assert.ok(await sheet.getByRole('button',{name:'3 putts',exact:true}).isDisabled());
  await tap('1 putt');await tap('The last putt was given');await tap('Green hit');
  await layout('par 3 with the made-putt row');
  if(width===390)assert.ok(await sheet.evaluate(d=>d.scrollHeight<=d.clientHeight+1),'a hole with the strip and the made-putt row fits one screen at 390 by 763');
  // The scorecard from the hole, and back again with the taps intact.
  await tap('Scorecard');assert.equal(await sheet.locator('#plySheetName').innerText(),'Scorecard');
  await sheet.getByRole('button',{name:'Back',exact:true}).tap();
  assert.deepEqual(await sheet.locator('.lgChip[aria-pressed="true"]').evaluateAll(a=>a.map(b=>b.getAttribute('aria-label'))),['2, Birdie','1 putt','The last putt was given','Green hit']);
  await tap('Save · Hole 4');await sheet.locator('#plySheetName',{hasText:'Hole 4'}).waitFor();await tap('Close');

  // The card reads like a paper card. Each fact is read from its own cell.
  await f.locator('.plyFirst').getByRole('button',{name:/^Card/}).tap();
  const cell=(row,n)=>sheet.locator('.scCard').first().locator('tbody tr').nth(row).locator('td').nth(n-1);
  assert.equal(await sheet.locator('.scCard').count(),2);assert.equal(await sheet.locator('.scCard').first().locator('thead th').count(),11);
  assert.equal(await sheet.locator('.scBig').innerText(),'12');assert.match(await sheet.locator('.scThru').innerText(),/^E to par · 3 holes played$/);
  assert.equal(await cell(1,1).locator('.scM.o1').innerText(),'6','a bogey sits in a square');
  assert.equal(await cell(1,2).locator('.scM').getAttribute('class'),'scM','a par is plain');
  assert.equal(await cell(1,3).locator('.scM.u1').innerText(),'2','a birdie sits in a circle');
  assert.equal(await cell(2,1).innerText(),'2');assert.equal(await cell(2,2).innerText(),'','no putt count is shown for a hole where none was tapped');
  assert.equal(await cell(3,1).innerText(),'L');assert.equal(await cell(3,3).innerText(),'–','a par 3 has no fairway');
  assert.equal(await cell(4,1).innerText(),'S');assert.equal(await cell(4,3).locator('.scDot').count(),1);
  assert.equal(await sheet.locator('.scCard').first().locator('tbody tr').nth(1).locator('.scSum').innerText(),'12');
  assert.equal(await sheet.locator('.scCard').first().locator('tbody tr').nth(2).locator('.scSum').innerText(),'','putts are not totalled from some of the holes');
  assert.deepEqual(await sheet.locator('.scTiles b').allInnerTexts(),['0/1','1/2','—','0/1'],'a missed green is an up-and-down chance');
  assert.equal(await sheet.locator('.scPill').count(),0,'no OB was tapped and this course has no earlier card');
  await layout('card');assert.ok(await sheet.locator('.scCard').first().evaluate(t=>t.getBoundingClientRect().right<=innerWidth),'the card fits '+width);
  // A hole on the card opens that hole.
  await sheet.getByRole('button',{name:'Edit hole 2',exact:true}).tap();
  assert.equal(await sheet.locator('#plySheetName').innerText(),'Hole 2');
  await tap('1 putt');await tap('Update hole');await f.locator('.plyFirst').getByRole('button',{name:/^Card/}).tap();
  assert.deepEqual(await sheet.locator('.scTiles b').allInnerTexts(),['0/1','1/2','4','0/1'],'putts total once every played hole has a count');
  // Live stats counts the same taps. Holed-from is a count of putts that went in; a given putt has its own row.
  await tap('Live stats');assert.equal(await sheet.locator('#plySheetName').innerText(),'Live stats');
  assert.deepEqual(await sheet.locator('.scTiles b').allInnerTexts(),['E','0/1','1/2','0/1']);
  assert.deepEqual(await sheet.locator('.stBar').evaluateAll(a=>a.map(r=>r.querySelector('span').textContent+'='+r.querySelector('b').textContent)),['4–6 ft=1','Given=1']);
  assert.equal(await sheet.locator('.stHead b').innerText(),'4 putts · 1.3 a hole');
  assert.equal(await sheet.locator('.stVerdict').count(),0,'one missed green is not a pattern');
  await layout('stats');await sheet.getByRole('button',{name:'Back',exact:true}).tap();
  assert.equal(await sheet.locator('#plySheetName').innerText(),'Scorecard');

  // Finishing files the same fields and codes as a Classic live card, with clubs by key.
  await run(()=>playX.finish());
  const card=(await state(p)).rounds.at(-1),h=card.holes;
  assert.equal(card.course,'Shadow Wood Country Club — South');assert.equal(card.score,12);assert.equal(card.putts,4);
  assert.deepEqual(h[0],{n:1,par:5,s:6,putts:2,pm:'s',tee:'driver',ay:'f',gir:false,gmiss:'S',fw:false,fmiss:'L',app:'7-iron',noshot:true,note:'Pulled it. Lay up next time.'});
  assert.deepEqual(h[1],{n:2,par:4,s:4,putts:1});assert.deepEqual(h[2],{n:3,par:3,s:2,putts:1,gimme:true,gir:true});
  // Classic opens that card with its new fields and nothing throws.
  await p.goto(url+'?classic');await ready(p);await p.locator('#nav [data-view="rounds"]').click();await p.locator('#view h2').first().waitFor();
  assert.equal((await state(p)).rounds.at(-1).holes[0].fmiss,'L');
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('today-scorecard-browser ok: logger, hole guide, card and live stats at 320 and 390');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
