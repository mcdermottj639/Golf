'use strict';
// Compare legacy and at-ball direction on the same pad, then verify the
// selected input on a playable practice green. No real rounds or imports.
const assert=require('node:assert/strict');
const {server,chromium,ready,state}=require('./course-prep-browser.cjs');
const {playGranite}=require('./links-home.cjs');
async function check(page,touch){
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'&&/svg|attribute d/i.test(m.text()))errors.push('invalid SVG')});
 await page.addInitScript(()=>localStorage.setItem('chqlinks:flags',JSON.stringify({sentinel:42})));
 await page.goto('http://127.0.0.1:'+server.address().port+'/?links');
 await ready(page);
 const initial=await state(page),frame=page.frameLocator('#lk-window iframe');
 const el=q=>frame.locator(q);
 async function activate(q){
  const target=el(q);
  // Move the dialog first. A tap during its scroll can hit the pad.
  await target.evaluate(async node=>{
   node.scrollIntoView({block:'center',behavior:'instant'});
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  });
  if(touch)await target.tap();else await target.click();
 }
 const session=await page.context().newCDPSession(page);
 await activate('[data-action="guide"]');await activate('#padPutting');
 const box=el('#impactLine');
 assert.equal(await box.isChecked(),false);
 async function stroke(cv,points,cancel=false){
  await cv.scrollIntoViewIfNeeded();
  const {x,y}=await cv.evaluate(async c=>{
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   if(document.documentElement.scrollWidth>innerWidth+1||parent.document.documentElement.scrollWidth>parent.innerWidth+1)throw Error('overflow');
   const b=c.getBoundingClientRect();
   return {x:b.left+Number(c.dataset.ballX),y:b.top+Number(c.dataset.ballY)}
  });
  assert(x>0&&y>0);
  for(const [i,[dx,dy]] of [[0,0],...points].entries()){
   if(touch)await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:x+dx,y:y+dy,id:1}]});
   else{await page.mouse.move(x+dx,y+dy);if(!i)await page.mouse.down()}
  }
  if(touch){
   // Rest the finger before it lifts. After a fast swipe without a rest, Chromium 159 ignores the next tap on
   // any page, so the checkbox below looked broken when it was not.
   await page.waitForTimeout(80);
   await session.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
  }
  else{
   if(cancel){await cv.evaluate(c=>c.releasePointerCapture(1));await page.mouse.move(x+2,y)}
   await page.mouse.up()
  }
 }
 const pad=el('#drawPractice'),feedback=el('#drawFeedback');

 for(const locked of [false,true]){
  if(locked){
   // Touch activation may dispatch the click after tap resolves. Wait for
   // the actual input handler before scrolling back to the practice pad.
   await activate('#impactLine');
   await el('#impactHelp').filter({hasText:'Cross the ball'}).waitFor({timeout:5000});
   assert.equal(await box.isChecked(),true);
  }
  const readings=[];
  for(const path of [
    [[0,38],[0,-18]],                         // square
    [[0,38],[0,27]],                          // lift on backswing
    [[0,38],[0,-12],[24,-37]],                // drift right after crossing
    [[0,38],[0,-12],[-24,-37]],               // drift left after crossing
    [[0,38],[14,0],[0,-32]],                  // real off-axis contact
    [[0,38],[-14,0],[0,-32]],
    [[0,38],[0,-12],[16,-31]],                // cancel after crossing
    [[0,38],[0,9],[18,-9]],                   // sparse crossing
    [[0,38],[0,9],[9,0],[18,-9]]              // dense crossing
  ]){
   await stroke(pad,path,readings.length===6);
   readings.push(await feedback.textContent());
  }
  const dir=readings.map(x=>x.split(' · ')[1]||x);
  console.log(page.viewportSize().width,touch?'touch':'mouse',locked,dir.join('|'));
  assert.match(readings[0],/Square/);
  for(const i of [1,6])assert.match(readings[i],/Canceled/);
  for(const i of [2,3,4,5,7,8])assert.equal(readings[i].split(' · ')[0],readings[0].split(' · ')[0]);
  assert.match(readings[2],locked?/Square/:/right/);assert.match(readings[3],locked?/Square/:/left/);
  assert.match(readings[4],locked?/right/:/Square/);assert.match(readings[5],locked?/left/:/Square/);
  assert.equal(dir[7],dir[8]);
 }
 await activate('#goPlay');await el('#sheet').waitFor({state:'hidden',timeout:5000});
 await playGranite(frame,touch);
 await activate('#lab');await activate('[data-length="15"]');await el('#sheet').waitFor({state:'hidden'});
 const field=el('#field');
 await field.evaluate(()=>{
   const p=LinksEngine.prototype,hit=p.hit;
   window.hits=[];p.hit=function(s){window.hits.push(s.start);return hit.call(this,s)}
 });
 await activate('#swingMode');assert(await box.isChecked());await activate('[data-style="trace"]');
 await stroke(field,[[0,38],[0,-12],[24,-37]]);
 await page.waitForFunction(()=>document.querySelector('#lk-window iframe').contentWindow.hits.length===1);
 const [line,flags]=await field.evaluate(()=>[hits[0],JSON.parse(localStorage.getItem('chqlinks:flags'))]);
 assert.equal(line,0);assert.deepEqual(flags,{sentinel:42,impactLine:true});
 assert.deepEqual(await state(page),initial);assert.deepEqual(errors,[]);
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,690],[466,677],[960,676],[1280,800]])for(const touch of [true,false]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce',serviceWorkers:'block'});
   try{await check(page,touch)}finally{await page.close()}
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
