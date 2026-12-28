// The iPhone Duo covers about 100px of the top right corner with its clock and signal, on both screens.
// Classic's chrome that sits there at rest (header buttons, the Course to Recap steps, the course row) must
// keep clear of it. Read from each control's own box at scroll 0, in Course Prep, where Jack's screenshot showed it.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {server,chromium,ready}=require('./course-prep-browser.cjs');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined),args:['--no-sandbox']});
 try{for(const [width,height] of [[466,677],[960,676],[390,763]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await context.newPage(),errors=[];
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'?classic');await ready(p);
  await p.locator('#nav [data-view="rounds"]').click();await p.locator('[data-action="open-course-prep"]').first().click();
  await p.locator('#cp-courses').selectOption('shadow-wood-north');await p.locator('[data-cp="mode"]').first().waitFor();await p.waitForTimeout(400);
  const got=await p.evaluate(()=>{window.scrollTo(0,0);const left=innerWidth-100,bottom=160,under=[];
    for(const e of document.querySelectorAll('button,select,a,input')){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.right>left&&r.top<bottom&&r.bottom>0)under.push((e.getAttribute('aria-label')||e.textContent||e.id).trim().slice(0,24))}
    const box=q=>{const r=document.querySelector(q).getBoundingClientRect();return {right:Math.round(innerWidth-r.right),w:Math.round(r.width),h:Math.round(r.height)}};
    return {under,theme:box('.themebtn'),locate:box('.cp-course-picker [data-cp="nearby"]'),steps:[...document.querySelectorAll('.hq-journey-steps button')].map(b=>b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().height>=44),sideways:document.documentElement.scrollWidth>innerWidth}});
  const tag=' at '+width+'x'+height;
  if(height<=720)assert.deepEqual(got.under,[],'nothing to tap under the clock and signal'+tag);
  // An ordinary phone is unchanged: the header button still sits at the page edge.
  else assert.ok(got.theme.right<=20,'the header is not moved on an ordinary phone'+tag);
  assert.ok(got.theme.w>=40&&got.theme.h>=40&&got.locate.h>=36,'buttons keep their size'+tag);
  assert.equal(got.steps.length,5);assert.ok(got.steps.every(Boolean),'all five steps fit and stay 44px tall'+tag);
  assert.equal(got.sideways,false,'no sideways scroll'+tag);assert.deepEqual(errors,[]);await context.close();
 }
 console.log('duo-corner-browser ok: Classic chrome clear of the corner at 466x677 and 960x676, unchanged at 390');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
