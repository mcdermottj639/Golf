'use strict';
// Hold only the initial Links script. Verify the real timeout and retry
// without ever sending requests to an external network.
const assert=require('node:assert/strict');
const {server,chromium,ready,state}=require('./course-prep-browser.cjs');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:466,height:677},serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  let held=false;
  await page.route('**/links-v4/main.js*',async route=>{
   if(held)return route.continue();
   held=true;
   await page.locator('#lk-window .lk-retry').waitFor({timeout:45000}).catch(()=>{});
   await route.abort().catch(()=>{});
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?links',{waitUntil:'domcontentloaded'});
  await ready(page);
  const before=await state(page);
  await page.locator('#lk-window .lk-wait').waitFor();
  const start=Date.now();
  await page.locator('#lk-window .lk-retry').waitFor({timeout:42000});
  const elapsed=Date.now()-start;
  assert(held&&elapsed>27000&&elapsed<41000);
  assert.match(await page.locator('#lk-window p').textContent(),/connection or play Classic/);
  await page.locator('#lk-window .lk-retry').click();
  await page.frameLocator('#lk-window iframe').locator('#linksHome').waitFor();
  assert.deepEqual(await state(page),before);assert.deepEqual(errors,[]);
  console.log('Links first load timeout, Classic fallback and retry',elapsed);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
