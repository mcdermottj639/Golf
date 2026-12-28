// Local-only map regression. Run with Playwright and CADDIE_CHROMIUM.
'use strict';
const {server,chromium,ready}=require('./course-prep-browser.cjs'),assert=require('node:assert/strict');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM,args:['--no-sandbox']});
 try{
  const c=await browser.newContext({viewport:{width:466,height:677},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(16000);
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
  await p.goto(url+'?classic');await ready(p);await p.goto(url+'?today');
  const f=p.frameLocator('#todayShell iframe');await f.locator('.tdhero').waitFor();
  const run=(fn,arg)=>f.locator('body').evaluate(fn,arg);
  await run(()=>{
   go('play');playX.prefs(D.prep.findIndex(c=>c.id==='shadow-wood-north'));playX.holePick(0);
   // Only the local test tab uses this carry.
   D.carries.find(c=>c.club==='Driver').carry=250
  });
  const press=name=>f.locator('[data-sp="'+name+'"]').first().tap();
  const state=()=>run(()=>localStorage.getItem('chq2.playStateV1'));
  const read=()=>run(()=>[...document.querySelectorAll('.spNums strong')].map(x=>parseInt(x.textContent)));
  const open=()=>f.locator('.spOpen').tap();
  const before=await state();
  await open();
  assert.deepEqual(await read(),[250,227]);
  await press('next');const second=await read();assert.equal(second[0],180);
  await press('next');assert.deepEqual(await read(),[second[1],0]);
  assert.match(await f.locator('.spClub').innerText(),/Partial shot/i);
  await press('pick1');
  await f.locator('.spClub select').selectOption({index:4});
  const carry=await f.locator('.spClub b').evaluate(e=>parseInt(e.textContent));
  await press('carry');assert.equal((await read())[0],carry);
  const remain=(await read())[1];await press('next');assert.equal((await read())[0],remain);
  await press('next');await f.locator('.spSummary').waitFor();await press('edit');
  await press('reset');await press('undo');assert.equal(await f.locator('.spStrip button').count(),3);
  await press('reset');await press('target');await press('expand');
  const scale=()=>run(()=>{const m=document.querySelector('.spWorld').getScreenCTM();return Math.hypot(m.a,m.b)});
  const initial=await scale();await press('in');assert.ok(await scale()>initial);
  await press('out');await press('expand');await press('shot');
  const session=await c.newCDPSession(p);
  const rect=await f.locator('.spMap').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  const touch=(type,offset)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:offset?[-1,1].map((s,id)=>({x:x+offset*s,y,id})):[]});
  const base=await scale();
  await touch('touchStart',38);await touch('touchMove',70);await touch('touchEnd',0);
  assert.ok((await scale())>base*1.5);assert.deepEqual(await read(),[250,227]);
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+35,y+45,{steps:5});await p.mouse.up();
  assert.deepEqual(await read(),[250,227]);
  const tap=async(u,v)=>{
   const [a,b]=await f.locator('.spWorld').evaluate((el,[x,y])=>{
    const q=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return [q.x,q.y]
   },[u,v]);await p.touchscreen.tap(a,b)
  };
  await press('hole');await tap(180,190);
  function expected(a,b,k){return Math.hypot(a[0]-b[0],a[1]-b[1])*k}
  const {pts,yardsPerUnit:k}=require('../data/course-prep/shadow-wood-north-trace.json').features[0].photo;
  const [d,left]=await read();
  assert.ok(Math.abs(d-expected(pts[0],[180,190],k))<4&&Math.abs(left-expected([180,190],pts.at(-1),k))<4);
  await press('place');await tap(110,289);
  assert.ok(Math.abs((await read())[0]-expected([110,289],[180,190],k))<5);
  const placed=await read();await press('close');await open();assert.deepEqual(await read(),placed);
  await press('close');assert.equal(await state(),before);
  await run(()=>{playX.holePick(1);playX.holePick(0)});
  await open();assert.deepEqual(await read(),placed);await press('close');
  for(const [width,height] of [[320,568],[390,844],[466,677],[960,676]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(240);
   for(const id of ['shadow-wood-north','shadow-wood-south']){
    await run((_,id)=>playX.prefs(D.prep.findIndex(c=>c.id===id)),id);
    for(let i=0;i<18;i++){
     const result=await run((_,i)=>{
      playX.holePick(i);playX.openShotPlan();
      const dlg=document.querySelector('#spDialog'),el=s=>dlg.querySelector(s);
      const good=dlg.open&&el('.spMap').clientHeight>165&&el('aside').scrollWidth<=el('aside').clientWidth+1&&
       !/NaN|undefined|Infinity/.test(dlg.innerHTML)&&el('[data-sp=next]').getBoundingClientRect().bottom<=innerHeight+1;
      for(const name of ['target','green','hole','shot'])el('[data-sp='+name+']').click();
      dlg.close();return good
     },i);
     await f.locator('#spDialog').waitFor({state:'detached'});
     assert.ok(result,id+' '+(i+1)+' width '+width)
    }
   }
   console.log('PASS all 36 planner layouts at '+width)
  }
  assert.deepEqual(errors,[]);console.log('PASS carry, layup, approach, club changes, undo, pinch, pan, transformed taps, placed ball and score isolation')
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
