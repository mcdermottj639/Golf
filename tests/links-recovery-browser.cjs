'use strict';
// Browser input drives the real field. Only the grouped sample case supplies a
// synthetic intermediate point, since the browser chooses when to batch events.
const assert = require('node:assert/strict');
const {server,chromium,ready,state} = require('./course-prep-browser.cjs');
const {playGranite} = require('./links-home.cjs');
async function check(page, origin, mouse) {
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/svg|attribute d/i.test(m.text()))errors.push('invalid SVG')});
  await page.goto(origin+'/?links');
  await ready(page);
  const before=await state(page),frame=page.frameLocator('#lk-window iframe');
  await playGranite(frame,!mouse);
  const field=frame.locator('#field'), session=await page.context().newCDPSession(page);
  await field.evaluate(c=>{
    const proto=LinksEngine.prototype,aim=proto.aim;
    window.writes=0;
    proto.aim=function(p){window.testGame=this;window.writes++;return aim.call(this,p)};
    c.addEventListener('pointerdown',e=>{window.activeId=e.pointerId},true);
  });
  const read=()=>field.evaluate(()=>[writes,JSON.stringify(testGame.s.lineAim)]);
  const results=[];
  for(const green of [false,true]){
    if(green){
      await frame.locator('#lab').click();
      await frame.locator('[data-length="15"]').click();
      await frame.locator('#sheet').waitFor({state:'hidden'});
    }
    const score=await frame.locator('#score').textContent();
    const {x,y}=await field.evaluate(async c=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      assertLayout();
      function assertLayout(){
        if(document.documentElement.scrollWidth>innerWidth+1 ||
           parent.document.documentElement.scrollWidth>parent.innerWidth+1)throw Error('overflow');
      }
      return {x:+c.dataset.ballX-40,y:+c.dataset.ballY*.46};
    });
    const b=await field.boundingBox();
    async function send(action,u=0,v=0){
      const a=b.x+x+u,d=b.y+y+v;
      if(mouse){
        if(action==='cancel'){
          await field.evaluate(c=>c.releasePointerCapture(activeId));
          await page.mouse.move(a+1,d);
          return page.mouse.up();
        }
        if(action==='end')return page.mouse.up();
        await page.mouse.move(a,d);
        if(action==='start')await page.mouse.down();
      }else await session.send('Input.dispatchTouchEvent',{
        type:{start:'touchStart',move:'touchMove',end:'touchEnd',cancel:'touchCancel'}[action],
        touchPoints:['end','cancel'].includes(action)?[]:[{x:a,y:d,id:1}]
      });
    }
    await send('start');await send('move',64);await send('end');
    const [n,line]=await read();
    assert(n>0);
    await send('start');await send('move',-62);
    await field.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.notEqual((await read())[1],line,'pan preview');
    await send('cancel');
    const restored=(await read())[1]===line;
    for(const kind of ['drift','grouped','straight']){
      const [writes,aim]=await read();
      await send('start');
      if(kind==='grouped')await field.evaluate((c,[x,y])=>{
        c.addEventListener('pointermove',e=>{
          Object.defineProperty(e,'getCoalescedEvents',{value:()=>[{clientX:x,clientY:y+55}]});
        },{once:true,capture:true});
      },[x,y]);
      else{
        if(kind==='drift')await send('move',24,3);
        await send('move',0,55);
      }
      await send('move',0,-28);
      await field.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const stroke=/Release/.test(await frame.locator('#hint').textContent());
      await send('cancel');
      const [after,finalLine]=await read();
      results.push({green,kind,stroke,stable:after===writes&&finalLine===aim,restored});
      assert.equal(await frame.locator('#score').textContent(),score);
      assert(await frame.locator('#swingMode').isEnabled());
    }
  }
  await frame.locator('#exitHQ').click();await frame.locator('#lhExit').click(); // lab: arrow returns to Links home, its button leaves
  await page.locator('#lk-window').waitFor({state:'detached'});
  assert.deepEqual(await state(page),before);
  assert.deepEqual(errors,[]);
  return results;
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM,args:['--no-sandbox']});
  const all=[];
  try{
    for(const [width,height] of [[320,690],[466,677],[960,676],[1280,800]]){
      for(const mouse of [false,true]){
        const page=await browser.newPage({viewport:{width,height},isMobile:!mouse,hasTouch:!mouse,reducedMotion:'reduce',serviceWorkers:'block'});
        try{
          const rows=await check(page,'http://127.0.0.1:'+server.address().port,mouse);
          console.log(width,mouse?'mouse':'touch',rows.map(v=>+v.stroke+''+(+v.stable)+(+v.restored)).join(' '));
          all.push(...rows);
        }finally{await page.close()}
      }
    }
    assert(all.every(v=>v.stroke&&v.stable&&v.restored),'Draw, stable line and pan rollback');
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
