'use strict';
// Exercise the normal Caddie entry points in disposable, isolated profiles.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');
const {playGranite,noLocation,checkEmptyPicker,resumeAfterShot,checkNearest}=require('./links-home.cjs');
const out=process.env.LINKS_QA;

async function checkFlyoverLabels(frame,width,height,gap){
 const result=await frame.locator('#aerial').evaluate((canvas,gap)=>{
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
   blocked:labels.filter(b=>(b.right>back.left&&b.left<back.right&&b.bottom>back.top&&b.top<back.bottom)||
     (gap&&b.right>gap.left&&b.left<gap.right))
  };
 },gap);
 assert.ok(result.labels.includes('Sand edge · 319 yd'), 'Granite Links 27 still shows the exact bunker distance');
 assert.deepEqual(result.blocked,[], 'Back or hinge covers a yardage at '+width+'×'+height);
}

async function checkLayout(frame,view,gap){
 const result=await frame.locator('body').evaluate(async (_, {view,gap})=>{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const rect=id=>document.getElementById(id).getBoundingClientRect();
  const buttons=document.querySelectorAll(view==='tour'?'#tour button,#tourPosition':'#app button');
  const blocked=[];
  for(const button of buttons){
   const r=button.getBoundingClientRect();
   if(!r.width||!r.height)continue;
   const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   // The system overlay and the physical hinge are outside the browser DOM.
   if(r.left<0||r.right>innerWidth+.5||r.top<0||r.bottom>innerHeight+.5||!button.contains(hit)||
     (gap?r.right>gap.left&&r.left<gap.right:r.top<160&&r.right>innerWidth*.81)){
    blocked.push(button.id||button.textContent);
   }
  }
  return {blocked,stage:rect('stage').right,panel:rect('panel').left,map:rect('plan').width,width:innerWidth};
 },{view,gap});
 assert.deepEqual(result.blocked,[],view+' at '+result.width);
 if(view==='tee')assert.equal(result.stage,result.width,'Full remains full width');
 if(view==='book'){
  assert.ok(result.map>0,'Book opens a visible map');
  if(gap)assert.deepEqual([result.stage,result.panel],[gap.left,gap.right],'Book respects both hinge edges');
 }
}

async function checkSwap(frame,gap){
 const swap=frame.locator('#swapSides'),book=frame.locator('#book');
 const card=()=>frame.locator('#app').evaluate(app=>
   ['holeNo','score','club','target','toPin','swingMode'].map(id=>app.querySelector('#'+id).textContent));
 const before=await card();
 assert.equal(await swap.getAttribute('aria-pressed'),'false');
 await swap.click();
 assert.equal(await swap.getAttribute('aria-pressed'),'true');
 const layout=await frame.locator('#app').evaluate(async (app,gap)=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const rect=id=>app.querySelector('#'+id).getBoundingClientRect();
   const stage=rect('stage'),panel=rect('panel'),map=rect('plan'),field=rect('field');
   const blocked=[];
   for(const button of app.querySelectorAll('button')){
     const r=button.getBoundingClientRect();
     if(!r.width||!r.height)continue;
     const overHinge=gap&&r.right>gap.left&&r.left<gap.right;
     const status=r.top<160&&r.right>innerWidth-(stage.width<420?84:98)+.5;
     if(overHinge||status||r.left<0||r.top<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
       !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))blocked.push(button.id);
   }
   return {blocked,left:panel.right,right:stage.left,field:field.width,map:map.width,
     ordered:map.right<=field.left,swappable:rect('swapSides').height>=44};
 },gap);
 assert.deepEqual(layout.blocked,[],'reversed Book controls avoid hinge and status');
 assert.ok(layout.field>0&&layout.map>0&&layout.ordered&&layout.swappable);
 if(gap)assert.deepEqual([layout.left,layout.right],[gap.left,gap.right],'swapped hinge edges');
 await book.click();
 assert.ok(await swap.isHidden(),'Full hides the side swap');
 if(gap)await checkLayout(frame,'tee',gap);
 else{
   // The short landscape test has the top-right indicator, not the tall
   // folded phone's side rail. Check the actual 84 × 98 clearance here.
   const full=await frame.locator('#app').evaluate(app=>{
     const stage=app.querySelector('#stage').getBoundingClientRect();
     return stage.left===0&&stage.right===innerWidth&&[...app.querySelectorAll('button')].every(b=>{
       const r=b.getBoundingClientRect();
       return !r.width||!r.height||r.top>=98||r.right<=innerWidth-84;
     });
   });
   assert.ok(full,'Full width and top-right clearance survive the swap');
 }
 await book.click();
 assert.equal(await swap.getAttribute('aria-pressed'),'true','Book remembers the selected side');
 await swap.click();
 assert.equal(await swap.getAttribute('aria-pressed'),'false');
 assert.deepEqual(await card(),before,'switching sides keeps the live hole and shot setup');
}

async function checkTempo(page,frame){
 await frame.locator('#swingMode').click();
 await frame.locator('[data-style="tempo"]').click();
 const swing=frame.locator('#swing');
 assert.match(await frame.locator('#swingMode svg path').first().getAttribute('d'),/^M/);
 await swing.click({delay:825});
 assert.equal(await swing.textContent(),'Tap at impact');
 await page.waitForTimeout(265);
 await swing.click();
 await frame.getByRole('button',{name:'Skip flight'}).click();
 await frame.locator('#score').filter({hasText:/Shot 2/i}).waitFor();
 await frame.locator('#replay').waitFor();
 await resumeAfterShot(frame);
 await frame.locator('#undo').click();
 assert.match(await frame.locator('#score').textContent(),/Shot 1/i);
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
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto(origin+'?links');await ready(p);
  const frame=p.frameLocator('#lk-window iframe');
  const click=s=>frame.locator(s).click(),see=s=>frame.locator(s).waitFor({state:'visible'});
  await noLocation(frame);
  const before=await state(p);
  await checkEmptyPicker(frame);
  await playGranite(frame);
  await see('#swing');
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
   await click('#book');assert.equal(await frame.locator('#book').getAttribute('aria-pressed'),'true');
   if(width<595)assert.ok(await frame.locator('#swapSides').isHidden(),'a stacked map has no side swap');
   if(width===726)await checkSwap(frame,null);
   await click('#book');
  }
  await click('#flyover');await see('#aerial');
  for(const [width,height] of [[390,844],[320,620]]){
   await p.setViewportSize({width,height});
   await checkFlyoverLabels(frame,width,height);
  }
  await click('#tourExit');
  const display=await ctx.newCDPSession(p);
  for(const [width,height,gap] of [[960,676,{left:468,right:492}],[1114,720,{left:511,right:545}],[464,683,null]]){
   // Exercise the browser's real segment API, including an off-center hinge.
   await p.setViewportSize({width,height});
   if(gap){
    await display.send('Emulation.setDeviceMetricsOverride',{
     width,height,screenWidth:width,screenHeight:height,deviceScaleFactor:1,mobile:true,
     displayFeature:{orientation:'vertical',offset:gap.left,maskLength:gap.right-gap.left},
     devicePosture:{type:'folded'}
    });
   }
   await checkLayout(frame,'tee',gap);
   await click('#book');await checkLayout(frame,'book',gap);
   if(gap)await checkSwap(frame,gap);
   await click('#book');
   await click('#flyover');await see('#aerial');await checkLayout(frame,'tour',gap);
   await checkFlyoverLabels(frame,width,height,gap);
   await click('#tourExit');
  }
  await display.detach();
  await checkTempo(p,frame);
  await p.setViewportSize({width:390,height:825});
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
  await click('#exitHQ');await click('#lhExit');await p.locator('#lk-window').waitFor({state:'detached'});
  assert.equal(await p.locator('#view').getAttribute('data-page'),'home');
  assert.deepEqual(await state(p),before);
  assert.deepEqual(errors,[]);
  await p.goto(origin+'?today');
  const today=p.frameLocator('#todayShell iframe');
  await today.getByRole('button',{name:'Tools',exact:true}).first().click();
  await today.locator('#all-tools').getByRole('button',{name:/Play Links/}).click();
  await noLocation(frame);await playGranite(frame);
  await see('#exitHQ');await click('#exitHQ');await click('#lhExit');await p.locator('#todayShell iframe').waitFor({state:'visible'});
  await today.getByRole('button',{name:'Play Links',exact:true}).first().click();
  await noLocation(frame);await click('#lhExit');await p.locator('#todayShell iframe').waitFor({state:'visible'});
  assert.deepEqual(errors,[]);await ctx.close();
  console.log('PASS Links home, live bag, full view, folded and spanned Book, flyover yardages, Tempo shot and resume, comparison, course change, ladder, Today and state isolation');
  await checkNearest(browser,origin);
  const offline=await browser.newContext({viewport:{width:390,height:825}}),q=await offline.newPage();
  q.setDefaultTimeout(25000);
  await q.goto(origin);await ready(q);
  await q.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await q.locator('[data-action="open-links"]').first().click();
  const game=q.frameLocator('#lk-window iframe');
  await playGranite(game);
  await game.locator('#exitHQ').click();await game.locator('#lhExit').click();
  await offline.setOffline(true);await q.reload();
  await q.locator('[data-action="open-links"]').first().click();await playGranite(game);
  await game.locator('#flyover').click();await game.locator('#tourExit').click();
  await game.locator('#exitHQ').click();await game.locator('#lhExit').click();
  await q.goto(origin+'?links');await playGranite(game);await game.locator('#swing').waitFor({state:'visible'});
  await game.locator('#exitHQ').click();await game.locator('#lhExit').click();await offline.close();
  console.log('PASS offline re-entry and cached map');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
