// Regressions from the December review of Today and GOLF+. Golf data here is the published
// feeds plus made-up GOLF+ rounds. Run one with: node tests/today-review-browser.cjs clubs
const assert=require('assert');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');

// ---- made-up GOLF+ data (shape: golfplus/README.md)
const putts=(over={})=>Array.from({length:18},(_,i)=>over[i+1]||[{hole:i+1,putt:1,start:14+i%5,roll:14+i%5,leave:0,made:true,sg:.4}]).flat();
const two=(hole,start,read={})=>[{hole,putt:1,start,roll:start-2,leave:2.5,made:false,sg:-.6,...read},{hole,putt:2,start:2.5,roll:2.5,leave:0,made:true,sg:.05}];
const round=(id,name,playedAt,p,more={})=>({id,name,playedAt,grip:'conventional',course:'Sample Links',tees:'Middle',pins:'Blue',greenSpeed:'Fast',mode:'tournament',putts:p,...more});
const event=(id,kind,course,asOf,rounds,more={})=>({id,kind,course,asOf,closed:false,rank:'T12',entries:412,finishedRank:'T9',finishers:300,score:rounds.reduce((s,r)=>s+r.putts.length-36,0),field:3.2,top10:-1.1,
  rounds:rounds.map(r=>({id:r.id,score:r.putts.length-36,field:1.1,top10:-.4,fieldHoles:Array(18).fill(1.9),top10Holes:Array(18).fill(1.7)})),...more});
const daily=round('d1','Daily · Pine','2026-12-18T17:00:00Z',putts({3:two(3,18)}));
const dunes1=round('w1','Weekly · Dunes R1','2026-12-19T18:00:00Z',putts({4:two(4,16)}));
// 9:30 PM on Dec 20 in New York, which is already Dec 21 in UTC. Two rounds so far this week.
const dunes2=round('w2','Weekly · Dunes R2','2026-12-21T02:30:00Z',putts({5:two(5,17)}));
const saved=(rounds,events)=>({snapshot:{version:1,revision:3,asOf:'2026-12-21T02:35:00Z',rounds,events},tags:[]});
const week=r=>event('weekly/dunes','weekly','Dunes',r.at(-1).playedAt,r),day=event('daily/pine','daily','Pine',daily.playedAt,[daily]);
const full=saved([dunes2,daily,dunes1],[day,week([dunes1,dunes2])]);
// The same rounds with one putt that GOLF+ gave no strokes gained, roll or leave for.
const gap=round('w2',dunes2.name,dunes2.playedAt,putts({5:two(5,17,{sg:null,roll:null,leave:null})}));
const gaps=saved([daily,dunes1,gap],[day,week([dunes1,gap])]);

const flat=s=>s.replace(/\s+/g,' ').trim();
let base,browser;
async function phone(golf,size={width:390,height:844}){
  const ctx=await browser.newContext({viewport:size,isMobile:true,hasTouch:true,serviceWorkers:'block',timezoneId:'America/New_York'});
  const page=await ctx.newPage();page.errors=[];page.feedDelay=0;
  page.on('pageerror',e=>page.errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',async r=>{const u=r.request().url();if(!u.startsWith(base))return r.abort();
    if(page.feedDelay&&/-feed\.json|corrections-/.test(u))await new Promise(done=>setTimeout(done,page.feedDelay));
    return r.continue()});
  if(golf)await page.addInitScript(s=>{localStorage.caddie_golfplus_v1=JSON.stringify(s)},golf);
  await page.goto(base+'/?classic');await ready(page);
  return page;
}
async function today(page,url='/?today'){
  await page.goto(base+url);
  const f=page.frameLocator('#todayShell iframe');await f.locator('.tdhero').waitFor({timeout:15000});
  if(await page.evaluate(()=>!!localStorage.caddie_golfplus_v1))await f.locator('body').evaluate(()=>new Promise(done=>{(function wait(){D.golf.rounds.length?done():setTimeout(wait,50)})()}));
  f.do=(fn,arg)=>f.locator('body').evaluate(fn,arg);
  return f;
}
async function studio(f){
  await f.do(()=>Today.studio(false));
  const s=f.frameLocator('#tdframe');await s.locator('main .card').first().waitFor();
  s.do=(fn,arg)=>s.locator('body').evaluate(fn,arg);return s;
}

const tests={
  // Tapping GOLF+ under Latest 18 did nothing, and Today then kept showing the previous page.
  async tap(){
    const page=await phone(full),f=await today(page),tab=f.locator('.tdchart .tdseg button',{hasText:'GOLF+'});
    await tab.tap();assert.equal(await tab.getAttribute('aria-pressed'),'true');
    assert.match(flat(await f.locator('.tdchart').innerText()),/Weekly · Dunes R2.*Cumulative SG \+/);
    await f.locator('#dock button',{hasText:'Rounds'}).tap();await f.locator('#dock button',{hasText:'Today'}).tap();
    assert.equal(await f.locator('#view').getAttribute('data-route'),'home');return page;
  },
  // An evening round showed the next day's date.
  async date(){
    const page=await phone(full),f=await today(page);await f.do(()=>Today.lens(2));
    assert.match(flat(await f.locator('.tdchart').innerText()),/LATEST 18 · DEC 20/i);
    const s=await studio(f);await s.do(()=>go(5));
    assert.match(flat(await s.locator('main').innerText()),/Weekly · Dunes R2.{0,40}Dec 20/);return page;
  },
  // Details on the latest GOLF+ round always opened the daily event.
  async details(){
    const page=await phone(full),f=await today(page);await f.do(()=>Today.lens(2));
    await f.locator('.tdchart').getByText('Details').tap();
    assert.match(flat(await f.locator('.gpPane').first().innerText()),/Dunes/);
    assert.match(flat(await f.locator('.gpPane').nth(1).innerText()),/ROUND 2.*Dec 20, 9:30 PM ET/i);return page;
  },
  // A round played outside an event has no event to open.
  async single(){
    const alone=round('s1','Practice · Pine','2026-12-21T17:00:00Z',putts({5:two(5,17)}),{mode:'single'});
    const page=await phone(saved([daily,dunes1,alone],[day,week([dunes1])])),f=await today(page);await f.do(()=>Today.lens(2));
    await f.locator('.tdchart').getByText('Details').tap();
    assert.match(flat(await f.locator('.gpPane').nth(1).innerText()),/19 PUTTS.*Practice · Pine/i);return page;
  },
  // Readings GOLF+ left empty were added up as zeros, and an empty roll counted as short.
  async readings(){
    const page=await phone(gaps),f=await today(page);await f.do(()=>Today.lens(2));
    const chart=flat(await f.locator('.tdchart').innerText());assert.match(chart,/no strokes gained reading/);assert.doesNotMatch(chart,/Cumulative SG/);
    const card=flat(await f.locator('.tdcard',{hasText:'Putting tour'}).innerText());assert.match(card,/made — SG/);assert.match(card,/0 longer · 2 shorter/);
    await f.do(()=>go('train'));assert.match(flat(await f.locator('.trPane').nth(1).innerText()),/2\.5 ft AVG\. LEAVE — TOTAL SG/i);
    await f.do(()=>{go('home');Today.edition()});assert.match(flat(await f.locator('#view').innerText()),/0 long · 2 short · — SG/);
    const s=await studio(f);await s.do(()=>go(5));assert.match(flat(await s.locator('main').innerText()),/Total SG — SG \/ putt —/);
    await s.do(()=>openView('Putting lab'));assert.match(flat(await s.locator('main').innerText()),/Short roll 2 Long roll 0 Avg\. leave 2\.5/);return page;
  },
  // Studio read the lead over the field as the field's own score, and called every event unfinished.
  async studio(){
    const ended=event('weekly/old','weekly','Old Dunes','2026-12-10T12:00:00Z',[dunes1],{closed:true,field:null});
    const page=await phone(saved([dunes2,daily,dunes1],[day,week([dunes1,dunes2]),ended])),s=await studio(await today(page));
    await s.do(()=>openView('Event',1));let text=flat(await s.locator('main').innerText());
    assert.match(text,/3\.2 strokes ahead of the field average\. 1\.1 strokes behind the top 10 average\./);assert.match(text,/Event in progress/);
    await s.do(()=>openView('Event',2));text=flat(await s.locator('main').innerText());assert.match(text,/No field average yet\./);assert.match(text,/Final\./);
    await s.do(()=>{go(0);setLens(0)});assert.match(flat(await s.locator('main').innerText()),/Latest round.*Weekly · Dunes R2/);
    await s.do(()=>go(5));assert.match(flat(await s.locator('main').innerText()),/all 3 rounds/);return page;
  },
  // The Journal's club, course and round counts were typed in.
  async counts(){
    const page=await phone(full),f=await today(page);
    const journal=async f=>{await f.do(()=>{go('home');Today.edition()});return flat(await f.locator('#view').innerText())};
    let text=await journal(f);assert.match(text,/Two rounds at Dunes/);assert.match(text,new RegExp(await f.do(()=>D.prep.length)+' courses · Tee'));
    const bag=async()=>+(await page.locator('#view').innerText()).match(/(\d+) of 14 clubs/)[1];
    await page.evaluate(()=>window.todayExit('home'));await page.locator('#nav [data-view="bag"]').click();
    const had=await bag();assert.match(text,new RegExp(had+' CLUBS','i'));
    await page.getByText('Remove Mini from bag',{exact:true}).evaluate(b=>b.click());
    assert.equal(await bag(),had-1);
    text=await journal(await today(page));assert.match(text,new RegExp((had-1)+' CLUBS','i'));return page;
  },
  // Studio couldn't open a club without a launch monitor reading, such as one added by hand.
  async unmeasured(){
    const page=await phone(null);await page.locator('#nav [data-view="bag"]').click();
    const press=text=>page.getByText(text,{exact:true}).evaluate(b=>b.click());
    await press('Remove Mini from bag');await press('+ Add a club');await page.locator('#clNa').fill('Sample 7 wood');await press('Save club');
    const total=(await page.locator('#view').innerText()).match(/(\d+) of 14 clubs/)[1],s=await studio(await today(page));
    await s.do(()=>go(1));assert.match(flat(await s.locator('main').innerText()),new RegExp('In the bag '+total+' clubs'));
    await s.locator('.clubs .row',{hasText:'7 wood'}).tap();
    assert.match(flat(await s.locator('main').innerText()),/7 wood Playing — ?yd Measured — ?yd Loft — No launch monitor measurement saved/);return page;
  },
  // Without GOLF+, its button in Studio wiped the latest round and printed "null".
  async empty(){
    const page=await phone(null),f=await today(page),s=await studio(f);
    await s.locator('.segment button',{hasText:'GOLF+'}).first().tap();
    const text=flat(await s.locator('main').innerText());assert.doesNotMatch(text,/\bnull\b/);assert.match(text,/Latest round/);
    assert.equal(await f.locator('#tourBox').evaluate(d=>d.open),true);return page;
  },
  // Rounds and range days that landed after Today opened never reached it.
  async late(){
    const page=await phone(null);
    // Forget one published round, then let the feeds take longer than the app waits for them.
    await page.evaluate(()=>{const s=JSON.parse(localStorage.caddiehq_v1);s.rounds=s.rounds.filter(r=>!r.course.startsWith('Granite'));
      s.feedApplied=s.feedApplied.filter(id=>id!=='round-tm-20261001-v1');localStorage.caddiehq_v1=JSON.stringify(s)});
    page.feedDelay=4500;const f=await today(page),rounds=()=>f.do(()=>D.rounds.length),before=await rounds();
    await f.do(()=>{go('home');AllTools.show()}); // An open sheet stays up. The page behind it waits.
    await page.waitForFunction(n=>JSON.parse(localStorage.caddiehq_v1).rounds.length>n,before,{timeout:20000});await page.waitForTimeout(300);
    assert.equal(await rounds(),before+1);assert.equal(await f.locator('#all-tools').evaluate(d=>d.open),true);
    const average=()=>f.locator('.tdcompare').innerText().then(flat);const old=await average();
    await f.do(()=>AllTools.close?AllTools.close():document.querySelector('#all-tools').close());await page.waitForTimeout(150);
    assert.notEqual(await average(),old);assert.match(await f.locator('#toast').innerText(),/latest records/);
    await f.locator('#dock button',{hasText:'Rounds'}).tap();await f.locator('.rdSeg button',{hasText:'Simulator'}).tap();
    assert.match(await f.locator('.rdPane').first().innerText(),/Oct 1, 2026 · 18 holes/);
    // GOLF+ results already on the page are not part of that copy and must stay.
    assert.equal(await f.do(()=>Array.isArray(D.golf.rounds)),true);return page;
  },
  // A round finished on Today filed its tee clubs apart from every other card.
  async clubs(){
    const page=await phone(null),f=await today(page);await f.do(()=>go('play'));
    for(const club of ['Mini Driver','Driver','7-iron','5 wood','Mini Driver'])await f.do((_,club)=>{playX.score();playX.teeClub(club);playX.tick('fw',true);playX.commit()},club);
    await f.do(()=>playX.finish());
    const card=(await state(page)).rounds.at(-1);assert.deepEqual(card.holes.map(h=>h.tee),['mini-driver','driver','7-iron','5-wood','mini-driver']);
    // A card saved before the fix still holds names. It reads as the same club and is not rewritten.
    await page.evaluate(()=>{const s=JSON.parse(localStorage.caddiehq_v1),c=structuredClone(s.rounds.at(-1));c.date='2026-12-20';delete c.todayId;
      c.holes.forEach((h,i)=>h.tee=['Mini Driver','Driver','7-iron','5 wood','Mini Driver'][i]);s.rounds.push(c);localStorage.caddiehq_v1=JSON.stringify(s)});
    await page.goto(base+'/?classic');await ready(page);await page.locator('#nav [data-view="rounds"]').click();
    const table=await page.locator('#view').innerText(),from=table.search(/off the tee · by club/i),rows=table.slice(from,table.indexOf('Into the green',from)).split('\n').map(x=>x.split('\t')[0].trim());
    assert.equal(rows.filter(x=>/^Mini/i.test(x)).length,1,rows.join('|'));assert.equal(rows.filter(x=>/^(Dr|Driver)$/i.test(x)).length,1,rows.join('|'));
    assert.equal((await state(page)).rounds.at(-1).holes[0].tee,'Mini Driver');
    const again=await today(page);await again.do(()=>go('rounds',{sim:false,card:D.rounds.find(r=>r.todayId),hole:1}));
    assert.match(await again.locator('.rdFocus').innerText(),/Tee · Mini Driver/);return page;
  },
  // A planned club was kept by its place in the list, so a bag change swapped it for another club.
  async plan(){
    const page=await phone(null);let f=await today(page);await f.do(()=>go('play'));
    await f.locator('.plyClub').tap();await f.locator('#plySheet .plyRow',{hasText:'7-iron'}).tap();
    assert.match(await f.locator('.plyClub').innerText(),/7-iron/);
    const out=async button=>{await page.waitForFunction(()=>!history.state?.today?.over); // The sheet's own step back is done.
      await page.evaluate(()=>window.todayExit('home'));await page.locator('#nav [data-view="bag"]').click();
      await page.getByText(button,{exact:true}).evaluate(b=>b.click());const f=await today(page);await f.do(()=>go('play'));return f};
    f=await out('Remove Mini from bag');assert.match(await f.locator('.plyClub').innerText(),/7-iron/);
    // With the planned club itself gone, the nearest carry to the hole stands in.
    f=await out('Remove 7i from bag');assert.doesNotMatch(await f.locator('.plyClub').innerText(),/7-iron/);
    assert.equal(await f.do(()=>{const y=+document.querySelector('.plyDistance').textContent.match(/\d+/)[0],c=document.querySelector('.plyClub').innerText;
      const near=D.carries.filter(c=>c.carry>0).reduce((a,b)=>Math.abs(b.carry-y)<Math.abs(a.carry-y)?b:a);return c.includes(near.club)}),true);return page;
  }
};

(async()=>{
  await new Promise(done=>server.listen(0,'127.0.0.1',done));base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM||undefined,args:['--no-sandbox']});
  const wanted=process.argv.slice(2),failed=[];
  for(const [name,run] of Object.entries(tests)){
    if(wanted.length&&!wanted.includes(name))continue;
    try{const page=await run();assert.deepEqual(page.errors,[]);await page.context().close();console.log('PASS',name)}
    catch(e){failed.push(name);console.log('FAIL',name,'·',e.message.split('\n').slice(0,3).join(' ').slice(0,420))}
  }
  await browser.close();server.close();
  if(failed.length){console.log('Failed:',failed.join(', '));process.exit(1)}
})().catch(e=>{console.error(e);process.exit(1)});
