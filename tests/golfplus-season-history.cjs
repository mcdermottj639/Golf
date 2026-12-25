// GOLF+ rank history: the season on screen only, one line a day. Real app, made-up standings, no network.
'use strict';
const assert=require('node:assert/strict');
const {server,chromium}=require('./course-prep-browser.cjs');
const reading=(season,seasonNumber)=>(asOf,rank,points)=>({season,seasonNumber,asOf,rank,entries:1200,points,weeklyMove:12,decay:1.5});
const spring=reading('Sample Spring',4),summer=reading('Sample Summer',5);
// Jan 7 is the change of season: a Spring reading in the morning, the first Summer one that evening.
// The last reading of Jan 8 was taken at 10:30 PM Eastern, already Jan 9 in UTC. Order is mixed on purpose.
const oldSeason=[spring('2026-01-05T15:00:00Z',41,500.5),spring('2026-01-06T15:00:00Z',40,510),spring('2026-01-07T14:00:00Z',39,520)];
const firstDay=[summer('2026-01-07T23:30:00Z',610,12.25)];
const later=[
 summer('2026-01-10T12:00:00Z',395,77),summer('2026-01-08T14:00:00Z',480,40),summer('2026-01-09T03:30:00Z',430,55.75),
 summer('2026-01-08T19:00:00Z',455,48.5),summer('2026-01-09T16:00:00Z',402,71),summer('2026-01-10T13:20:00-00:00',388,80.125)];
const putts=Array.from({length:18},(_,i)=>({hole:i+1,putt:1,start:14,roll:14,leave:0,made:true,sg:.1}));
const round=(id,playedAt)=>({id,name:'Sample links',course:'Sample links',playedAt,grip:'press',putts});
const event=(id,kind,asOf,rankingHistory)=>({id,kind,course:'Sample links',asOf,closed:false,rank:'3',entries:40,finishers:30,finishedRank:'3',score:-18,field:2.5,top10:-.5,rounds:[{id:id+'-r',score:-18,field:2.5,top10:-.5}],rankingHistory});
const snapshot=(older,newer)=>({asOf:'2026-01-10T13:20:00Z',version:1,revision:1,
 rounds:[round('old-r','2026-01-06T15:00:00Z'),round('new-r','2026-01-10T13:00:00Z')],
 events:[event('old','weekly','2026-01-06T16:00:00Z',older),event('new','daily','2026-01-10T13:20:00Z',newer)]});
const mixed=snapshot([...oldSeason,...firstDay],[...later,...firstDay]);

(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,690],[500,720],[960,676]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.addInitScript(s=>{if(self===top&&!localStorage.caddie_golfplus_v1)localStorage.caddie_golfplus_v1=JSON.stringify({snapshot:s,tags:[]})},mixed);
  await page.goto(base+'/?today=golfplus');
  const today=page.frameLocator('#todayShell iframe'),card=today.locator('.gpSeason');
  await card.waitFor();
  const frame=await (await page.locator('#todayShell iframe').elementHandle()).contentFrame();
  const saved=()=>page.evaluate(()=>localStorage.caddie_golfplus_v1),before=await saved();
  const rows=async()=>{
   if(!await card.locator('details').evaluate(el=>el.open))await card.locator('summary').click();
   return card.locator('tbody tr').evaluateAll(all=>all.map(tr=>[...tr.cells].map(td=>td.textContent)));
  };
  const show=(older,newer)=>frame.evaluate(s=>receiveTour(s),snapshot(older,newer));
  const fits=async what=>assert.ok(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('.gpSeason,.gpSeason table')].every(el=>el.scrollWidth<=el.clientWidth+1)),what+' fits '+width);

  // Two seasons, several readings a day: only this season, one line a day, each day's last reading.
  assert.match(await card.textContent(),/Season rank · Sample Summer#388 of 1,200/);
  assert.deepEqual(await rows(),[['Jan 10','#388','80.125'],['Jan 9','#402','71.000'],['Jan 8','#430','55.750'],['Jan 7','#610','12.250']]);
  assert.doesNotMatch(await card.textContent(),/Spring|#39\b|#40\b|#41\b/);
  await fits('history');

  // The Today card reads the same newest reading.
  await frame.evaluate(()=>go('home'));
  assert.match(await today.locator('.tdev').first().textContent(),/#388season rank · of 1,200/);
  await frame.evaluate(()=>go('putt'));

  // A new season says it is new. No empty list, and none of last season's ranks.
  for(const first of [firstDay,[...firstDay,summer('2026-01-08T01:00:00Z',598,14)]]){
   await show(oldSeason,first);
   assert.match(await card.textContent(),new RegExp('Sample Summer#'+first.at(-1).rank+' of'));
   assert.match(await card.textContent(),/New season\. One day of history so far\./);
   assert.equal(await card.locator('table,details,svg').count(),0);
   assert.doesNotMatch(await card.textContent(),/Spring|#39\b/);
   await fits('new season');
  }
  // The first reading ever saved can land mid-season, so it doesn't claim a new one.
  await show([],firstDay);
  assert.match(await card.textContent(),/One day of history so far\./);
  assert.doesNotMatch(await card.textContent(),/New season/);

  // A long season keeps the 14-line list and says how much it leaves out.
  const long=Array.from({length:20},(_,i)=>summer(new Date(Date.UTC(2026,0,10+i,15)).toISOString(),300-i,90+i));
  await show(oldSeason,long);
  const list=await rows();
  assert.equal(list.length,14);
  assert.deepEqual([list[0],list.at(-1)],[['Jan 29','#281','109.000'],['Jan 16','#294','96.000']]);
  assert.match(await card.textContent(),/Latest 14 of 20 days this season\./);

  // A name used again for a later season is a different season. A reading with no number goes by its name.
  const {seasonNumber,...unnumbered}=summer('2026-01-08T16:00:00Z',440,52);
  await show([{...spring('2026-01-06T15:00:00Z',40,510),season:'Sample Summer'}],[...firstDay,unnumbered,summer('2026-01-09T16:00:00Z',402,71)]);
  assert.deepEqual((await rows()).map(r=>r[1]),['#402','#440','#610']);

  await show([],[{season:'Sample Summer',seasonNumber:5,rank:null,entries:null,asOf:'2026-01-10T13:20:00Z'}]);
  assert.equal(await card.count(),0,'nothing to show without a complete reading');

  // Display only: every saved reading, from both seasons, is still there.
  assert.equal(await saved(),before);
  assert.deepEqual(JSON.parse(before).snapshot.events.flatMap(e=>e.rankingHistory),[...oldSeason,...firstDay,...later,...firstDay]);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS season rank history '+width+'x'+height);
 }
}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
