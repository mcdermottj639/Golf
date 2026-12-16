'use strict';
// Exercise the normal Caddie entry points in disposable, isolated profiles.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');
const out=process.env.LINKS_QA;

async function checkFlyoverLabels(page,frame,width,height){
 await page.setViewportSize({width,height});
 const result=await frame.locator('#aerial').evaluate(canvas=>{
  // Record the actual badge rectangles on a synchronous Carry redraw.
  const c=canvas.getContext('2d'),{roundRect,fillText}=c,labels=[];
  let badge;
  c.roundRect=function(x,y,w,h,...rest){
   badge={left:x,top:y,right:x+w,bottom:y+h};
   return roundRect.call(this,x,y,w,h,...rest);
  };
  c.fillText=function(text,...args){
   if(badge && / · \d+ yd$/.test(text))labels.push({...badge,text});
   return fillText.call(this,text,...args);
  };
  try{document.getElementById('tourCarry').click()}
  finally{c.roundRect=roundRect;c.fillText=fillText}
  const back=document.getElementById('tourExit').getBoundingClientRect();
  return {
   labels:labels.map(b=>b.text),
   blocked:labels.filter(b=>b.right>back.left&&b.left<back.right&&b.bottom>back.top&&b.top<back.bottom)
  };
 });
 assert.ok(result.labels.some(s=>s.startsWith('Sand edge · ')), 'Granite Links 27 still shows the bunker distance');
 assert.deepEqual(result.blocked,[], 'Flyover Back covers a yardage at '+width+'×'+height);
}

(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||'/tmp/chromium',args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:825},serviceWorkers:'block'});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(16000);
  p.on('pageerror',e=>{errors.push(e.message);console.error('Page error',e.message)});
  await p.goto(origin+'?links');await ready(p);
  const frame=p.frameLocator('#lk-window iframe');
  const click=s=>frame.locator(s).click(),see=s=>frame.locator(s).waitFor({state:'visible'});
  await see('#swing');
  const before=await state(p);
  assert.equal(await frame.locator('#book').getAttribute('aria-pressed'),'false');
  for(const [width,height] of [[320,568],[390,825],[466,677],[657,393],[726,512],[960,676],[1366,768]]){
   await p.setViewportSize({width,height});
   await frame.locator('#field').evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
   const hit=await frame.locator('body').evaluate(()=>{
    const ok={};
    for(const id of ['exitHQ','course','swing','lab','book','flyover','swingMode','scout']){
     const b=document.getElementById(id),r=b.getBoundingClientRect();
     ok[id]=r.y>=0&&r.x>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }
    ok.exitSize=document.getElementById('exitHQ').getBoundingClientRect().height>=44;
    ok.width=document.documentElement.scrollWidth<=innerWidth;
    return ok;
   });
   if(out)await p.screenshot({path:out+'/tee-'+width+'.jpg',quality:78});
   console.log(width,height,Object.keys(hit).filter(k=>!hit[k]));
   assert.ok(Object.values(hit).every(Boolean),JSON.stringify(hit));
   await click('#book');assert.equal(await frame.locator('#book').getAttribute('aria-pressed'),'true');await click('#book');
  }
  await click('#flyover');await see('#aerial');
  await checkFlyoverLabels(p,frame,390,844);
  await checkFlyoverLabels(p,frame,320,620);
  await click('#tourExit');await p.setViewportSize({width:390,height:825});
  await click('#bag');await see('#bagPlay');
  assert.ok(await frame.locator('[data-pick]').count()>=4);
  assert.equal(await frame.locator('.bag-grid').getByText('Example',{exact:true}).count(),0);
  if(out)await p.screenshot({path:out+'/bag.jpg'});
  await click('#close');await click('#swingMode');
  assert.equal(await frame.locator('[data-style]').count(),4);
  await click('[data-style="dial"]');await click('#flyover');await see('#aerial');
  await click('#tourCarry');await click('#tourCompare');await see('#sc-use1');await click('#sc-use1');
  assert.match(await frame.locator('#score').textContent(),/Shot 1/i);
  await click('#course');
  const wianno=frame.locator('#packPick option').filter({hasText:'Wianno'});
  await frame.locator('#packPick').selectOption(await wianno.getAttribute('value'));
  await click('[data-hole="9"]');await frame.locator('#place').getByText('Wianno').waitFor();
  assert.equal(await frame.locator('#holeNo').textContent(),'9');
  await click('#lab');await click('#training');await frame.locator('#pt-stroke').selectOption('pace');await click('#pt-start');
  await click('#swing');await frame.getByRole('button',{name:'Next putt'}).click();assert.match(await frame.locator('#score').textContent(),/2\/9/);
  await click('#exitHQ');await p.locator('#lk-window').waitFor({state:'detached'});
  assert.equal(await p.locator('#view').getAttribute('data-page'),'home');
  assert.deepEqual(await state(p),before);
  assert.deepEqual(errors,[]);
  await p.goto(origin+'?today');
  const today=p.frameLocator('#todayShell iframe');
  await today.getByRole('button',{name:'Tools',exact:true}).first().click();
  await today.getByRole('button',{name:/Play Links/}).click();
  await see('#exitHQ');await click('#exitHQ');await p.locator('#todayShell iframe').waitFor({state:'visible'});
  assert.deepEqual(errors,[]);await ctx.close();
  console.log('PASS live bag, full view, Book, flyover, comparison, course change, ladder, Today and state isolation');
  const offline=await browser.newContext({viewport:{width:390,height:825}}),q=await offline.newPage();
  q.setDefaultTimeout(25000);
  await q.goto(origin);await ready(q);
  await q.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await q.locator('[data-action="open-links"]').first().click();
  const game=q.frameLocator('#lk-window iframe');
  await game.locator('#exitHQ').click();
  await offline.setOffline(true);await q.reload();
  await q.locator('[data-action="open-links"]').first().click();await game.locator('#flyover').click();await game.locator('#tourExit').click();
  await game.locator('#exitHQ').click();
  await q.goto(origin+'?links');await game.locator('#swing').waitFor({state:'visible'});
  await game.locator('#exitHQ').click();await offline.close();
  console.log('PASS offline re-entry and cached map');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
