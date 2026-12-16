// Synthetic end-to-end regression. No customer data, cloud credentials or network requests.
'use strict';
const assert=require('node:assert/strict');
const {server,chromium}=require('./course-prep-browser.cjs');
const asOf='2026-01-10T13:20:00Z';
const round={id:'sample',name:'Test course',playedAt:asOf,grip:'unknown',putts:Array.from({length:18},(_,i)=>({hole:i+1,putt:1,start:14,roll:14,leave:0,made:true,sg:.5}))};
const sample={asOf,version:1,rounds:[round],events:[{id:'week/fixture',course:'Test course',kind:'weekly',score:-18,asOf,rank:'1',entries:12,finishers:11,finishedRank:'1',field:6,top10:6,rounds:[{id:'sample',score:-18,field:6,top10:6}]}]};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||undefined,args:['--no-sandbox']});
 try {
  for(const width of [350,390,760]){
   const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
   page.setDefaultTimeout(6000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/golfplus/index.html');
   await page.evaluate(()=>localStorage.setItem('caddiehq_v1','unchanged'));
   const upload=data=>page.locator('#file').setInputFiles({name:'data.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   await upload(sample);
   const tour=page.frameLocator('[title="Night Tour"]');
   await tour.locator('#course').waitFor();
   assert.equal(await tour.locator('#course').innerText(),'Test course');
   await page.click('[data-view="weekly"]');
   const weekly=page.frameLocator('[title="Links"]');
   await weekly.getByText('Open round',{exact:false}).click();
   await tour.locator('#course').waitFor();
   await page.click('#manage');await page.locator('#tags select').selectOption('press');
   await upload({...sample,rounds:[round,round]});
   await page.waitForFunction(()=>document.getElementById('status').textContent.includes('invalid'));
   await page.reload();await page.click('[data-view="stroke"]');
   const lab=page.frameLocator('[title="Stroke Lab"]');
   await lab.locator('select').selectOption('press');
   await lab.locator('#log').click();
   assert.equal(await lab.locator('dialog tbody tr').count(),18);
   for(const f of page.frames()) assert.ok(await f.evaluate(()=>document.body.scrollWidth<=innerWidth));
   assert.equal(await page.evaluate(()=>localStorage.getItem('caddiehq_v1')),'unchanged');
   assert.deepEqual(errors,[]);
   await page.close();console.log('PASS GOLF+ '+width);
  }
 } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
