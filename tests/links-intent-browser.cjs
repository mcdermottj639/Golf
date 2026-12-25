'use strict';
// Exercise the real course canvas. Count aim writes so even a transient
// camera pan followed by a reset fails the test.
const assert=require('node:assert/strict');
const {server,chromium,ready,state}=require('./course-prep-browser.cjs');
const {playGranite}=require('./links-home.cjs');
async function check(page,origin){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const session=await page.context().newCDPSession(page);
  await page.goto(origin+'/?links');
  await ready(page);
  const before=await state(page);
  const frame=page.frameLocator('#lk-window iframe');
  await playGranite(frame,true);
  const field=frame.locator('#field');
  await field.evaluate(()=>{
    const engine=window.LinksEngine.prototype,aim=engine.aim;
    window.aimCalls=0;
    engine.aim=function(p){window.aimCalls++;return aim.call(this,p)};
  });
  const writes=()=>field.evaluate(()=>window.aimCalls);
  const touch=async (type,x,y)=>{
    const box=await field.boundingBox();
    if(x!=null)assert.ok(x>0&&x<box.width&&y>0&&y<box.height);
    await session.send('Input.dispatchTouchEvent',{type,
      touchPoints:x==null?[]:[{x:box.x+x,y:box.y+y,id:1}]});
  };
  for(const putting of [false,true]){
    if(putting){
      await frame.locator('#lab').tap();
      await frame.locator('[data-length="15"]').tap();
      await frame.locator('#sheet').waitFor({state:'hidden'});
      assert.match(await frame.locator('#score').textContent(),/Putting practice/);
    }
    const [x,y,h]=await field.evaluate(async c=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      return [+c.dataset.ballX,+c.dataset.ballY,c.clientHeight];
    });
    const score=await frame.locator('#score').textContent(),initial=await writes();
    for(const [u,v] of [[x-83,y-5],[x+96,y-30],[x-30,y*.45]]){
      await touch('touchStart',u,v);
      await touch('touchMove',u-3,v+3);
      await touch('touchMove',u-12,v+Math.min(49,h-v-6));
      assert.ok(await frame.locator('#swingMode').isDisabled(),'off-center pull is Draw');
      await touch('touchMove',u,v);
      await touch('touchMove',u+8,v*.45);
      assert.match(await frame.locator('#hint').textContent(),/Release/);
      await touch('touchCancel');
      assert.equal(await writes(),initial,'swing and cancel leave aim untouched');
      assert.equal(await frame.locator('#score').textContent(),score);
      assert.ok(await frame.locator('#swingMode').isEnabled());
    }
    await touch('touchStart',x-40,y*.46);
    await touch('touchMove',x+24,y*.46);
    await touch('touchEnd');
    assert.ok(await writes()>initial,'a deliberate sideways drag above the ball still aims');
    assert.equal(await frame.locator('#score').textContent(),score);
  }
  await frame.locator('#exitHQ').click();await frame.locator('#lhExit').click();
  await page.locator('#lk-window').waitFor({state:'detached'});
  assert.deepEqual(await state(page),before);
  assert.deepEqual(errors,[]);
  console.log('PASS',page.viewportSize(),'tee and green, off-center lock, cancel and intentional aim');
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM||'/tmp/chromium',args:['--no-sandbox']});
  try{
    for(const [width,height] of [[726,512],[390,844],[960,676]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
      try{await check(page,'http://127.0.0.1:'+server.address().port)}finally{await page.close()}
    }
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
