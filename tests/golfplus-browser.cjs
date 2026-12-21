// Synthetic end-to-end regression. Only the local fixture server is reachable.
'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {server,chromium}=require('./course-prep-browser.cjs');

const asOf='2026-01-10T13:20:00Z',code='ABCDEFGHIJKLMNOP',badCode='PONMLKJIHGFEDCBA';
const round={id:'sample',name:'Test course',playedAt:asOf,grip:'unknown',putts:Array.from({length:18},(_,i)=>({hole:i+1,putt:1,start:14,roll:14,leave:0,made:true,sg:.5}))};
const sample={asOf,version:1,revision:1,rounds:[round],events:[{id:'week/fixture',course:'Test course',kind:'weekly',score:-18,asOf,rank:'1',entries:12,finishers:11,finishedRank:'1',field:6,top10:6,rounds:[{id:'sample',score:-18,field:6,top10:6}]}]};
const updated={...sample,revision:2,events:[{...sample.events[0],rank:'T2'}]};
const key='caddie_golfplus_v1';

async function testWidth(browser,base,width){
  const host=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
  host.setDefaultTimeout(6000);
  const errors=[],urls=[],pairs=[],reads=[];
  let response=sample;
  host.on('pageerror',e=>errors.push(e.message));
  host.on('request',r=>urls.push(r.url()));
  host.on('framenavigated',f=>urls.push(f.url()));

  // Register the deny-by-default route first. Playwright tries the last matching route first.
  await host.route('**/*',route=>{
    if(new URL(route.request().url()).origin===base)return route.continue();
    errors.push('Unexpected remote request');return route.abort();
  });
  const cors={'access-control-allow-origin':base,'access-control-allow-headers':'apikey, content-type, authorization, x-client-info','access-control-allow-methods':'POST, OPTIONS'};
  await host.route('https://*.supabase.co/rest/v1/rpc/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
    if(req.method()!=='POST'||url.search||url.hash){
      errors.push('RPC must use POST without URL parameters');return route.abort();
    }
    const body=req.postDataJSON();
    let result=null;
    if(url.pathname==='/rest/v1/rpc/caddie_pair_device'){
      pairs.push(body);
      if(body?.code===code)result=sample;
    }else if(url.pathname==='/rest/v1/rpc/caddie_golfplus'){
      reads.push(body);result=response;
    }else errors.push('Unexpected RPC');
    return route.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify(result)});
  });

  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  async function submit(value){
    await page.fill('#pairCode',value);
    const action=page.locator('#connect');
    if(await action.evaluate(e=>e.tagName==='FORM'))await action.locator('button[type=submit],button:not([type])').first().click();
    else await action.click();
  }
  async function refreshWith(payload){
    response=payload;
    const before=reads.length;
    const reply=host.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/rest/v1/rpc/caddie_golfplus'));
    await page.click('#refresh');
    await (await reply).finished();
    // Let the fetch completion update the status, cache and mounted frames.
    await page.waitForFunction(()=>!document.querySelector('#refresh').disabled&&!/checking|refreshing|updating|loading/i.test(document.querySelector('#status').textContent));
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    assert.equal(reads.length,before+1);
    assert.deepEqual((await saved()).snapshot,updated,'Rejected response must preserve last good snapshot');
    assert.equal(await page.locator('#tags select').inputValue(),'press');
  }

  // Exercise the underlying sync adapter in isolation. Public bookmarks open Today.
  await host.route(base+'/adapter-test',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}iframe{border:0;width:100%;height:100%}</style><iframe name="adapter" src="/golfplus/index.html"></iframe>'}));
  await host.goto(base+'/adapter-test');
  const page=host.frame({name:'adapter'});
  await page.evaluate(()=>localStorage.setItem('caddiehq_v1','unchanged'));
  assert.equal(await page.locator('input[type=file]').count(),0);
  await submit(badCode);
  await page.waitForFunction(()=>!document.querySelector('#pairCode').disabled&&
    !document.querySelector('#connect').disabled&&/invalid|expired|not |could|failed|try|wrong|again|check|unable/i.test(document.querySelector('#status').textContent));
  assert.equal(await saved(),null);
  assert.equal(pairs.length,1);
  assert.equal(pairs[0].code,badCode);
  await submit(code);
  const tour=page.frameLocator('[title="Night Tour"]');
  await tour.locator('#course').filter({hasText:'Test course'}).waitFor();
  assert.match(await tour.locator('#rank').innerText(),/^1\b/);
  assert.equal(pairs.length,2);
  assert.equal(pairs[1].code,code);
  for(const p of pairs){
    assert.deepEqual(Object.keys(p).sort(),['code','device_hash']);
    assert.match(p.device_hash,/^[0-9a-f]{64}$/);
  }
  assert.deepEqual((await saved()).snapshot,sample);
  await page.click('[data-view="weekly"]');
  const weekly=page.frameLocator('[title="Links"]');
  await weekly.getByText('Open round',{exact:false}).click();
  await tour.locator('#course').waitFor();
  await page.click('#manage');
  await page.locator('#tags select').selectOption('press');

  // A fresh page must reuse its own device credential, not the single-use code.
  response=updated;
  const priorReads=reads.length;
  await page.goto(base+'/golfplus/index.html');
  await tour.locator('#rank').filter({hasText:'T2'}).waitFor();
  assert.equal(pairs.length,2);
  assert.ok(reads.length>priorReads);
  assert.deepEqual((await saved()).snapshot,updated);
  await page.click('#manage');
  await refreshWith({...updated,revision:3,rounds:[round,round]});
  await refreshWith(sample); // older revision
  await refreshWith({...sample,revision:3,asOf:'2026-01-09T13:20:00Z'}); // older capture
  await refreshWith(null); // device revoked
  await page.click('[data-view="night"]');
  await tour.locator('#rank').filter({hasText:'T2'}).waitFor();
  await page.click('[data-view="stroke"]');
  const lab=page.frameLocator('[title="Stroke Lab"]');
  await lab.locator('select').selectOption('press');
  await lab.locator('#log').click();
  assert.equal(await lab.locator('dialog tbody tr').count(),18);
  assert.equal(await page.locator('input[type=file]').count(),0);
  for(const f of host.frames())assert.ok(await f.evaluate(()=>document.body.scrollWidth<=innerWidth));
  assert.equal(await page.evaluate(()=>localStorage.getItem('caddiehq_v1')),'unchanged');

  for(const body of reads){
    assert.deepEqual(Object.keys(body),['pair_code']);
    assert.match(body.pair_code,/^[A-Za-z0-9_-]{43}$/);
    assert.equal(createHash('sha256').update(body.pair_code).digest('hex'),pairs[1].device_hash);
  }
  const storage=await page.evaluate(()=>JSON.stringify(localStorage));
  for(const c of [code,badCode])assert.ok(!storage.includes(c),'Single-use code persisted');
  for(const secret of [code,badCode,...pairs.map(p=>p.device_hash),...reads.map(r=>r.pair_code)]){
    assert.ok(!urls.some(url=>url.includes(secret)),'Credential leaked into a URL');
  }
  assert.deepEqual(errors,[]);
  await host.close();
  console.log('PASS GOLF+ '+width);
}

(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||undefined,args:['--no-sandbox']});
  try{for(const width of [350,390,760])await testWidth(browser,base,width);}
  finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
