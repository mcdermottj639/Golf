// Shadow Wood North and South on a phone: both in Courses, the right card in a live round, no invented map.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');
const want={North:{par:[5,4,3,4,4,5,4,3,4,4,4,5,3,4,4,3,4,5],si:[5,13,15,11,9,3,1,17,7,14,2,10,16,12,4,18,8,6]},South:{par:[5,4,3,4,3,4,5,4,4,4,3,4,5,4,4,4,3,5],si:[3,5,17,7,15,11,1,13,9,10,18,8,2,4,12,14,16,6]}};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined),args:['--no-sandbox']});
 const shot=(p,n)=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/'+n+'.png'}):null;
 try{for(const width of [320,390])for(const k of ['North','South']){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'}),p=await context.newPage(),errors=[];
  p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  const fits=async n=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),n+' fits '+width);
  await p.goto(url);await ready(p);const s=await state(p);
  for(const n of ['North','South','']){const name='Shadow Wood Country Club'+(n?' — '+n:'');assert.equal(s.courses.filter(c=>c.name===name).length,1,name);}
  assert.deepEqual(s.geo.filter(g=>/^Shadow Wood/.test(g.course)).map(g=>g.place),['Estero, FL']);
  await p.locator('#nav [data-view="rounds"]').click();await p.locator('[data-action="open-course-prep"]').first().click();
  const id='shadow-wood-'+k.toLowerCase();await p.locator('#cp-courses').selectOption(id);await p.waitForFunction(id=>CaddieCoursePrep.courseId===id&&CaddieCoursePacks.ready(id),id);
  assert.match(await p.locator('.cp-map-message h3').innerText(),/Map under review/);assert.equal(await p.locator('.cp-plan-table button').count(),18);assert.equal(await p.locator('#cp-route-map').count(),0);await fits('prep '+k);await shot(p,'prep-'+k+'-'+width);
  await p.locator('#nav [data-view="home"]').click();await p.locator('[data-action="live-new"]').first().click();
  await p.locator('#lvCourse').fill('Shadow Wood Country Club — '+k);await p.locator('#lvCourse').dispatchEvent('input');await shot(p,'setup-'+k+'-'+width);await p.locator('[data-action="live-start"]').click();
  const live=(await state(p)).live;assert.equal(live.course,'Shadow Wood Country Club — '+k);assert.deepEqual(live.holes.map(h=>h.par),want[k].par);assert.deepEqual(live.holes.map(h=>h.si),want[k].si);
  assert.equal(await p.locator('[data-action="live-hole-map"]').count(),0);await fits('live '+k);await shot(p,'live-'+k+'-'+width);
  await p.locator('[data-action="live-card-play"]').click();await p.waitForTimeout(700);/* the hole card slides in */await fits('hole '+k);await shot(p,'hole-'+k+'-'+width);
  assert.deepEqual(errors,[]);await context.close();
 }console.log('PASS expansion 6 browser: Shadow Wood North and South, exact live cards, no invented maps, 320 and 390.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
