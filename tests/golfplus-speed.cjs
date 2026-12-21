// Offline, synthetic cards only. No paired browser or remote backend.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('./course-prep-browser.cjs');
const {pathToFileURL}=require('node:url');
const file=pathToFileURL(require('node:path').resolve(__dirname,'../golfplus/stroke.html')).href;
function card(id,greenSpeed,stimp,grip='press'){
  const putts=[];
  [4,7,10,10.1,14,16,20,20.1,25,30,30.1,35,38,40,45,45.1,48,55].forEach((start,i)=>{
    const count=[1,2,1,1,2,2,3,2,2,2,3,2,2,2,2,3,2,3][i];
    for(let j=1;j<=count;j++){
      const made=j===count;
      putts.push({hole:i+1,putt:j,made,start:j===1?start:j===2?(count===3?8:2):1,
        leave:made?0:j===2?1:count===3?8:2,sg:j===1?(count===1 ? .6 : count===2 ? -.1 : -.8):.4,roll:null});
    }
  });
  return {id,name:'Practice '+id,greenSpeed,stimp,grip,playedAt:'2026-02-10T17:00:00Z',putts};
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||undefined,args:['--no-sandbox']});
  try{
    for(const width of [320,390,760,1152]){
      const page=await browser.newPage({viewport:{width,height:850},hasTouch:true});
      page.setDefaultTimeout(3500);
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(file);
      const render=rounds=>page.evaluate(rounds=>window.renderGolf({rounds,asOf:'2026-02-10T17:00:00Z'}),rounds);
      const check=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
        [...document.querySelectorAll('#speedLab .card, #speedLead, #speedBands button')].every(x=>x.scrollWidth<=x.clientWidth+1)));
      const a=card('A','Medium',null),b=card('B','Medium',10,'claw'),c=card('C',null,null);
      await render([a]);
      await page.click('#bySpeed');
      await check();
      assert.match(await page.innerText('#speedHeading'),/Medium/);
      assert.match(await page.innerText('#speedCompare'),/No numeric Stimp/);
      assert.deepEqual(await page.locator('#speedStats b').allTextContents(),['25%','−0.10','4.00 ft','25%']);
      await page.click('#speedLog');
      assert.equal(await page.locator('dialog tbody tr').count(),8);
      await page.click('#close');
      await page.locator('#speedBands button').nth(3).click();
      await render([a,b,c]);
      assert.equal(await page.locator('#speedCompare tbody tr').count(),3);
      assert.match(await page.innerText('#speedSample'),/30–45 ft.*5 starts/);
      await page.locator('#speedGroups button').filter({hasText:'Stimp 10'}).click();
      await render([a,b,c]);assert.equal(await page.innerText('#speedHeading'),'Stimp 10');
      await check();
      await page.selectOption('select','press');
      assert.equal(await page.locator('#speedCompare tbody tr').count(),2);
      await page.selectOption('select','r:C');
      assert.equal(await page.innerText('#speedHeading'),'Unknown');
      await page.click('#allPutts');
      assert.equal(await page.inputValue('select'),'r:C');
      await page.click('#bySpeed');
      a.putts.find(p=>p.hole===11).leave=null;
      a.putts.find(p=>p.hole===11).sg=null;
      await render([a]);
      assert.deepEqual(await page.locator('#speedStats b').allTextContents(),['0%','—','—','20%']);
      a.putts.forEach(p=>p.start=6);await render([a]);
      assert.equal(await page.isDisabled('#speedLog'),true);
      const same={course:'Lake',tees:'Middle',pins:'Easy',mode:'single'};
      const solo={...card('Solo','Medium',null),...same};
      const tour={...card('Tour','Medium',null),...same,mode:'tournament',playedAt:'2026-02-11T17:00:00Z'};
      const nine={...solo,id:'Partial',putts:solo.putts.filter(p=>p.hole<10)};
      await render([solo,tour,nine,solo]);await page.click('#byMode');
      assert.match(await page.innerText('#count'),/2 full rounds · 36 holes/);
      assert.equal(await page.locator('#pairRows button').count(),1);
      await page.click('#matches');await page.locator('#modeChart button').nth(2).click();
      assert.match(await page.innerText('#modeDetail'),/1 \/ 4/);
      await page.click('#pairRows button');assert.equal(await page.locator('dialog tbody tr').count(),solo.putts.length*2);
      await page.click('#close');await render([solo,{...tour,pins:'Hard'}]);
      assert.equal(await page.isDisabled('#matches'),true);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.click('#allPutts');await page.selectOption('select','m:single');
      assert.match(await page.innerText('#count'),/1 round/);
      await render([]);assert.equal(await page.isVisible('#speedLab'),false);
      assert.deepEqual(errors,[]);await page.close();console.log('PASS speed',width);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
