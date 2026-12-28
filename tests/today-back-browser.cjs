// Back and reload inside Today: the phone's own Back, in one history with Classic's.
// Golf data is the published feeds. Run one with: node tests/today-back-browser.cjs panels
const assert=require('assert');
const {server,chromium,ready}=require('./course-prep-browser.cjs');
const {playGranite,noLocation}=require('./links-home.cjs');
const before='<title>before</title>The page he was on before Caddie HQ.';
let base,browser;

// Made-up GOLF+ rounds (shape: golfplus/README.md).
const putts=()=>Array.from({length:18},(_,i)=>({hole:i+1,putt:1,start:14+i%5,roll:14+i%5,leave:0,made:true,sg:.4}));
const vr=(id,name,playedAt)=>({id,name,playedAt,grip:'conventional',course:'Sample Links',tees:'Middle',pins:'Blue',greenSpeed:'Fast',mode:'tournament',putts:putts()});
const event=(id,kind,course,r)=>({id,kind,course,asOf:r.playedAt,closed:false,rank:'T12',entries:412,finishedRank:'T9',finishers:300,score:-18,field:3.2,top10:-1.1,
  rounds:[{id:r.id,score:-18,field:1.1,top10:-.4,fieldHoles:Array(18).fill(1.9),top10Holes:Array(18).fill(1.7)}]});
const pine=vr('d1','Daily · Pine','2026-12-18T17:00:00Z'),dunes=vr('w1','Weekly · Dunes','2026-12-19T18:00:00Z');
const golfplus={snapshot:{version:1,revision:3,asOf:'2026-12-21T02:35:00Z',rounds:[dunes,pine],events:[event('daily/pine','daily','Pine',pine),event('weekly/dunes','weekly','Dunes',dunes)]},tags:[]};

async function phone(size={width:500,height:720}){
  const ctx=await browser.newContext({viewport:size,isMobile:true,hasTouch:true,serviceWorkers:'block',timezoneId:'America/New_York'});
  const page=await ctx.newPage();page.errors=[];
  page.on('pageerror',e=>page.errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',r=>{const u=r.request().url();
    if(u===base+'/before')return r.fulfill({contentType:'text/html',body:before});
    return u.startsWith(base)?r.continue():r.abort()});
  await page.goto(base+'/?classic');await ready(page);
  await page.goto(base+'/before');
  return page;
}
const frame=p=>p.frameLocator('#todayShell iframe');
const doc=(p,fn,arg)=>frame(p).locator('body').evaluate(fn,arg);
// Where he is, as he would say it.
const where=async p=>{
  if(!p.url().startsWith(base)||p.url()===base+'/before')return 'left';
  if(!await p.locator('#todayShell').count())return 'classic '+await p.evaluate(()=>document.getElementById('view').dataset.page);
  return doc(p,()=>{const d=document.querySelector('dialog[open]');return 'today '+(document.getElementById('view').dataset.route||'empty')+(d?' + '+d.id:'')});
};
async function at(p,place){
  const end=Date.now()+15000;let now;
  do{now=await where(p).catch(()=>'moving');if(now===place)break;await p.waitForTimeout(40)}while(Date.now()<end);
  assert.equal(now,place);await p.waitForTimeout(120);
  assert.equal(await where(p).catch(()=>'moving'),place,'it stays there');
}
const back=async(p,place)=>{await p.evaluate(()=>{setTimeout(()=>history.back(),0)});await at(p,place)};
const tab=async(p,name,route)=>{await frame(p).locator('#dock button',{hasText:name}).tap();await at(p,'today '+route)};
const open=async(p,url='/?today',place='today home')=>{await p.goto(base+url);await at(p,place)};
// Opens a tool from the Tools panel and says how far down Today was.
const tool=async(p,name)=>{await frame(p).locator('.tdtools button',{hasText:'Tools'}).tap();await at(p,'today home + all-tools');const y=await reading(p);await frame(p).locator('#all-tools button',{hasText:name}).first().tap();return y};
const scroll=(p,y)=>doc(p,(body,y)=>{const v=document.getElementById('view');v.scrollTop=y;return v.scrollTop},y);
const reading=p=>doc(p,()=>document.getElementById('view').scrollTop);
const near=(a,b,what)=>assert.ok(Math.abs(a-b)<=3,what+': '+a+' is not '+b);

const tests={
  // One Back used to leave the app, however many screens he had opened.
  async tabs(){
    const p=await phone();await open(p);
    await tab(p,'Rounds','rounds');await tab(p,'Bag','bag');await tab(p,'Train','train');
    await back(p,'today bag');await back(p,'today rounds');await back(p,'today home');
    await back(p,'left');return p;
  },
  // Back returns to the line he was reading, with the screen as he left it.
  async place(){
    const p=await phone();await open(p);
    const y=await scroll(p,640);assert.equal(y,640);
    await tab(p,'Rounds','rounds');
    await frame(p).locator('#view').getByRole('button',{name:'Simulator'}).tap();
    const sim=(await frame(p).locator('#view').innerText()).slice(0,300);
    await tab(p,'Bag','bag');await back(p,'today rounds');
    assert.equal((await frame(p).locator('#view').innerText()).slice(0,300),sim,'still on Simulator');
    await back(p,'today home');near(await reading(p),y,'Today is where he left it');
    // The same tab twice is one step.
    await tab(p,'Bag','bag');await tab(p,'Bag','bag');await back(p,'today home');
    // Open like a book, each page keeps its own place.
    await p.setViewportSize({width:960,height:676});await frame(p).locator('.layoutSwitch button',{hasText:'Book'}).tap();
    const pages=()=>doc(p,()=>[...document.getElementById('view').children].map(x=>x.scrollTop));
    await doc(p,()=>[...document.getElementById('view').children].forEach((x,i)=>x.scrollTop=[420,90][i]));
    const was=await pages();assert.deepEqual(was,[420,90]);
    await tab(p,'Rounds','rounds');await back(p,'today home');assert.deepEqual(await pages(),was);return p;
  },
  // A panel over the screen takes one Back to close, and leaves nothing behind when he closes it himself.
  async panels(){
    const p=await phone();await open(p);await tab(p,'Bag','bag');await tab(p,'Today','home');
    const y=await scroll(p,300);assert.equal(y,300);
    const panels=[['#all-tools',()=>doc(p,()=>AllTools.show()),'[aria-label="Close tools"]'],['#tdmodal',()=>doc(p,()=>Today.studio(false)),'.cc-studio-nav button'],['#tourBox',()=>doc(p,()=>tourOpen()),'button']];
    for(const [id,show,close] of panels){
      await show();await at(p,'today home + '+id.slice(1));await back(p,'today home');near(await reading(p),y,id);
      await show();await at(p,'today home + '+id.slice(1));await frame(p).locator(id+' '+close).first().tap();await at(p,'today home');
    }
    await back(p,'today bag');
    // Sheets on Play and the club picker close the same way.
    await tab(p,'Play','play');
    await frame(p).locator('.plyFirst').getByRole('button',{name:/Scorecard/}).tap();await at(p,'today play + plySheet');
    await back(p,'today play');
    await frame(p).locator('.plyFirst').getByRole('button',{name:/Scorecard/}).tap();await at(p,'today play + plySheet');
    await frame(p).locator('#plySheet [aria-label="Close"]').tap();await at(p,'today play');
    await back(p,'today bag');return p;
  },
  // A screen opened from a panel takes the panel's place.
  async fromPanel(){
    const p=await phone();await open(p);await scroll(p,20);
    const y=await tool(p,'Club finder');await at(p,'today bag');await back(p,'today home');near(await reading(p),y,'Today');
    await tool(p,'Shot studio');await at(p,'today home + tdmodal');await back(p,'today home');
    await tool(p,'Shot studio');await at(p,'today home + tdmodal');
    await frame(p).locator('.cc-studio-nav button',{hasText:'Compare'}).tap();await at(p,'today compare');
    await back(p,'today home');await back(p,'left');return p;
  },
  // Classic pages and Play Links opened from Today lead back to it.
  async classicPages(){
    const p=await phone();await open(p);await tab(p,'Bag','bag');await tab(p,'Today','home');
    await tool(p,'Practice Lab');await at(p,'classic practicelab');await back(p,'today home');
    await tool(p,'Coach');await at(p,'classic coach');
    await p.locator('#hqBack').tap();await at(p,'today home'); // Classic's own arrow
    const y=await scroll(p,420);
    await p.evaluate(()=>todayExit('numbers'));await at(p,'classic numbers');
    await back(p,'today home');near(await reading(p),y,'Today is where he left it');
    await scroll(p,0);await frame(p).locator('.td-links').tap();await at(p,'classic links');
    await back(p,'today home');
    await frame(p).locator('.td-links').tap();await at(p,'classic links');
    const game=p.frameLocator('#lk-window iframe');await noLocation(game);await playGranite(game,true);
    await game.locator('#swing').waitFor();await game.locator('#exitHQ').tap();await at(p,'today home'); // the game's own arrow
    await back(p,'today bag');return p; // and Play Links does not open again
  },
  // Between the two designs.
  async designs(){
    const p=await phone();const mode=()=>p.evaluate(()=>localStorage.getItem('caddie.today.mode'));
    await open(p,'/?classic','classic home');await p.evaluate(()=>localStorage.setItem('caddie.today.mode','classic'));
    await p.locator('#nav button[data-view="rounds"]').tap();await at(p,'classic rounds');
    await p.locator('#nav button[data-view="home"]').tap();await at(p,'classic home');
    await p.locator('#openToday').tap();await at(p,'today home');assert.equal(await mode(),'today');
    await tab(p,'Bag','bag');await back(p,'today home');
    await back(p,'classic home');assert.equal(await mode(),'classic','the design he had saved');
    await back(p,'classic rounds');
    await open(p);await tab(p,'Rounds','rounds');await tab(p,'Today','home');
    await frame(p).locator('.tdtools button',{hasText:'Classic'}).tap();await at(p,'classic home');assert.equal(await mode(),'classic');
    await back(p,'today home');await back(p,'today rounds');return p;
  },
  // A reload used to drop him on Today's first page.
  async reload(){
    const p=await phone();await open(p);await tab(p,'Rounds','rounds');await tab(p,'Bag','bag');
    await p.reload();await at(p,'today bag');
    await back(p,'today rounds');await back(p,'today home');await back(p,'left');
    await open(p);await tab(p,'Bag','bag');await doc(p,()=>AllTools.show());await at(p,'today bag + all-tools');
    await p.reload();await at(p,'today bag');await back(p,'today home');
    // A saved round he had open is still the one that shows.
    await doc(p,()=>{const r=D.rounds.filter(r=>r.sim).at(-1);go('rounds',{sim:true,card:r,hole:r.holes[2].n})});await at(p,'today rounds');
    const card=(await frame(p).locator('#view').innerText()).slice(0,260);
    await p.reload();await at(p,'today rounds');assert.equal((await frame(p).locator('#view').innerText()).slice(0,260),card);
    await tab(p,'Today','home');await frame(p).locator('.tdtools button',{hasText:'Journal'}).tap();
    await frame(p).locator('.edCover').waitFor();await p.reload();await frame(p).locator('.edCover').waitFor();
    await back(p,'today home');assert.equal(await frame(p).locator('.edCover').count(),0,'Back from the Journal is Today');return p;
  },
  // Search keeps its own arrow, and it does not use up a step.
  async search(){
    const p=await phone();await open(p);await tab(p,'Rounds','rounds');const y=await scroll(p,260);
    await frame(p).locator('[aria-label="Search all records"]').tap();await at(p,'today records');
    await frame(p).locator('[aria-label="Close records"]').tap();await at(p,'today rounds');near(await reading(p),y,'Rounds');
    await frame(p).locator('[aria-label="Search all records"]').tap();await at(p,'today records');
    await back(p,'today rounds');await back(p,'today home');
    // So does the way back from a hole to the shot breakdown it came from.
    await doc(p,()=>{Today.breakdown();CourseStats.select(0)});
    await doc(p,()=>{const row=document.querySelector('.csItem');row.open=true;return new Promise(r=>setTimeout(r,150))});
    const was=await reading(p);await frame(p).locator('.csItem .csLinks button:enabled').first().evaluate(b=>b.click());await at(p,'today rounds');
    await frame(p).locator('.csReturn').evaluate(b=>b.click());await at(p,'today home');near(await reading(p),was,'the breakdown');
    await back(p,'left');return p;
  },
  // A link that opens one Today screen is one step.
  async links(){
    const p=await phone();await open(p,'/?today=compare','today compare');await back(p,'left');return p;
  },
  // GOLF+ has no rounds until its own page has loaded them.
  async golfplus(){
    let p=await phone();await open(p,'/?today=golfplus','today empty + tourBox');
    await frame(p).locator('#tourBox button').first().tap();await at(p,'today home'); // it used to leave an empty page
    await back(p,'left');await p.context().close();
    p=await phone();await p.addInitScript(s=>{localStorage.caddie_golfplus_v1=JSON.stringify(s)},golfplus);
    await open(p);await doc(p,()=>new Promise(done=>{(function wait(){D.golf.rounds.length?done():setTimeout(wait,50)})()}));
    await tab(p,'Rounds','rounds');await tab(p,'GOLF+','putt');await tab(p,'Today','home');
    await doc(p,()=>go('putt',{event:'daily'}));await at(p,'today putt');
    const daily=(await frame(p).locator('#view').innerText()).slice(0,400);assert.match(daily,/Pine/);
    await p.reload();await at(p,'today putt');assert.equal((await frame(p).locator('#view').innerText()).slice(0,400),daily,'the same event');
    await back(p,'today home');await back(p,'today putt');await back(p,'today rounds');return p;
  },
  // The installed app with no signal, from the files the phone saved.
  async noSignal(){
    const ctx=await browser.newContext({viewport:{width:500,height:720},isMobile:true,hasTouch:true,timezoneId:'America/New_York'});
    const p=await ctx.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));p.on('dialog',d=>d.accept());
    await p.goto(base+'/?classic');await ready(p);
    await p.waitForFunction(()=>navigator.serviceWorker.controller&&window.caddieWorkerBuild?.().then(Boolean),null,{timeout:60000});
    await ctx.setOffline(true);await open(p);
    await tab(p,'Rounds','rounds');await tab(p,'Bag','bag');await p.reload();await at(p,'today bag');
    await doc(p,()=>go('home'));await at(p,'today home');const y=await tool(p,'Coach');await at(p,'classic coach');
    await back(p,'today home');near(await reading(p),y,'Today');
    await back(p,'today bag');await back(p,'today rounds');await back(p,'today home');return p;
  },
  // A round with a hole logged stays as it is, and so does his golf data.
  async round(){
    const p=await phone({width:960,height:676});await open(p);await tab(p,'Play','play');
    const stored=()=>p.evaluate(()=>JSON.stringify([localStorage.getItem('caddiehq_v1'),
      ...Object.entries(localStorage).filter(([k])=>k.startsWith('chq2.')&&k!=='chq2.dark')]));
    const log=async n=>{await frame(p).locator('#view').getByRole('button',{name:'Log hole '+n}).first().tap();await at(p,'today play + plySheet')};
    const sheet=name=>frame(p).locator('#plySheet').getByRole('button',{name}).first();
    await log(1);await sheet('Hit').tap();await sheet('Save · Hole 2').tap();await at(p,'today play + plySheet');
    await sheet('Close').tap();await at(p,'today play'); // Save goes on to hole 2's entry; Close returns to the map
    const now=await stored(),kept=async()=>{assert.equal(await stored(),now);await frame(p).locator('#view').getByRole('button',{name:'Log hole 2'}).first().waitFor()};
    assert.match(now,/scores[^a-z]+1[^a-z]+n[^a-z]+1/,'hole 1 is stored');await kept();
    await log(2);await back(p,'today play');await kept();
    await back(p,'today home');await tab(p,'Play','play');await kept();
    await p.reload();await at(p,'today play');await kept();return p;
  }
};

(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true});
  const only=process.argv.slice(2);let failed=0;
  for(const [name,run] of Object.entries(tests)){
    if(only.length&&!only.includes(name))continue;
    try{const p=await run();assert.deepEqual(p.errors,[]);await p.context().close();console.log('PASS '+name)}
    catch(e){failed++;console.log('FAIL '+name+': '+String(e.message).split('\n').filter(Boolean).slice(0,3).join(' | ').slice(0,300))}
  }
  await browser.close();server.close();if(failed){console.log(failed+' failed');process.exit(1)}
})().catch(e=>{console.error(e);process.exit(1)});
