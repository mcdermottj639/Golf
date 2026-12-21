'use strict';
// A disposable browser, real app + feeds, and in-memory display fixtures only.
const assert=require('node:assert/strict');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');

function sample(){
  // Duplicate date/course pairs. Each must open the exact originating scorecard.
  const card=(id,holes,sim=false)=>({
    todayId:id,date:'2026-12-10',course:'Sample <course>',sim,holes,
    par:holes.reduce((a,h)=>a+h.par,0),score:holes.reduce((a,h)=>a+h.s,0)
  });
  const hole=(n,putts,pm,extra={})=>({n,par:4,s:4,putts,pm,...extra});
  D.rounds=[card('a',[hole(1,1,'m'),hole(2,2,'s'),hole(3,3,null,{pd:'xl'}),
    hole(4,2,'t',{gimme:true}),hole(5,0),hole(6,null)]),
    card('b',[hole(7,1,null,{pd:'s',s:3}),hole(8,2,'m')]),
    card('sim',[hole(1,1,'xxl')],true)];
  D.scoreOnly=[{date:'2026-12-09',course:'Score only',score:70,putts:30}];
  D.golf={events:[],rounds:[{id:'vr',grip:'press',name:'Sample VR',playedAt:'2026-12-09T12:00:00Z',putts:[
    {hole:1,putt:1,start:14,roll:12,leave:2,sg:-.1,made:false},
    {hole:1,putt:2,start:2,roll:2,leave:0,sg:.05,made:true},
    ...Array.from({length:17},(_,i)=>({hole:i+2,putt:1,start:3,roll:3,leave:0,sg:.02,made:true}))
  ]}]};
  go('home');
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM||'/tmp/chromium',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:951,height:670},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(9000);
    await page.goto('http://127.0.0.1:'+server.address().port+'/?today=putting');
    await ready(page);
    const f=page.frameLocator('#todayShell iframe'),loc=s=>f.locator(s);
    const mode=name=>loc('.layoutSwitch').getByRole('button',{name,exact:true});
    await loc('.csGreen').waitFor();
    await loc('body').evaluate(()=>document.fonts.ready);
    const before=await state(page);
    assert.equal(await mode('Full').getAttribute('aria-pressed'),'true');
    assert.ok(await loc('.csGreen').evaluate(el=>el.getBoundingClientRect().top<innerHeight),'direct entry');
    const real=await loc('.csMark').count();
    assert.ok(real>0);
    if(!await loc('.csBand[data-finish=m]').count())assert.ok(await loc('.csPar').count()>0);
    await loc('.csMark').first().tap();
    if(await loc('.csReturn').count())await loc('.csReturn').tap();
    await loc('body').evaluate(sample);
    const row=key=>loc('.csBand[data-finish="'+key+'"]');
    assert.equal(await loc('.csGreen strong').innerText(),'1.57');
    assert.equal(await loc('.csMark').count(),7);
    assert.equal(await loc('.csRound').count(),2);
    assert.equal(await loc('.csRound course').count(),0,'escape course names');
    for(const [key,n] of Object.entries({s:2,m:2,given:1,unknown:1,xl:0,t:0})){
      assert.equal(await row(key).locator('b').innerText(),String(n),key);
    }
    await row('s').tap();
    assert.match(await row('s').innerText(),/33\.3%/);
    assert.equal(await loc('.csMark[aria-pressed=true]').count(),2);
    await loc('.csHoles button').last().tap();
    assert.match(await loc('.rdFocusTitle').innerText(),/Hole 7/);
    await loc('.csReturn').tap();
    assert.equal(await row('s').getAttribute('aria-pressed'),'true');
    await loc('.csMark[data-finish=m]').last().tap();
    assert.match(await loc('.csHoles button').first().innerText(),/Hole 8/);
    for(const width of [680,760,825,900,951]){
      await page.setViewportSize({width,height:670});
      for(const layout of ['Full','Book']){
        await mode(layout).tap();
        const safe=await loc('#mast').evaluate(el=>[...el.querySelectorAll('button')].every(button=>{
          const r=button.getBoundingClientRect();
          return r.right<=innerWidth/2-12 || r.left>=innerWidth/2+12;
        }));
        assert.ok(safe,layout+' header avoids fold at '+width);
      }
    }
    assert.equal(await loc('.pane').first().evaluate(el=>getComputedStyle(el).overflowY),'auto');
    assert.equal(await row('m').getAttribute('aria-pressed'),'true');
    await mode('Full').tap();
    assert.equal(await loc('.pane').first().evaluate(el=>getComputedStyle(el).overflowY),'visible');
    await loc('.csCard .tdseg button').first().tap();
    await loc('.csCard .tdseg button').nth(1).tap();
    await loc('.csCard .tdseg button').last().tap();
    await mode('Book').tap();
    await page.setViewportSize({width:390,height:844});
    await loc('html:not(.td-book)').waitFor();
    assert.equal(await mode('Book').isVisible(),false);
    for(const width of [320,390,680,760,951,1280]){
      await page.setViewportSize({width,height:width<500?780:670});
      if(width>=680)assert.equal(await mode('Full').getAttribute('aria-pressed'),'true');
      for(const k of ['home','rounds','bag','compare','train','putt','play']){
        await loc('body').evaluate((el,k)=>go(k),k);
        const valid=await loc('#view').evaluate(v=>v.scrollWidth<=v.clientWidth+1&&
          [...v.querySelectorAll(':scope>.pane')].every(el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1));
        assert.ok(valid,width+' '+k+' fits a single scroll surface');
        if(k==='compare')assert.ok(await loc('.cc-scroll table').count());
        if(k==='putt')assert.equal(await loc('.gpBar[aria-pressed=true]').count(),1);
      }
    }
    assert.deepEqual(await state(page),before,'no changes to saved records');
    assert.deepEqual(errors,[]);
    console.log('PASS Today Full and Book, six widths, seven views, finish bands, exact-hole return, source separation, no record changes');
  } finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
