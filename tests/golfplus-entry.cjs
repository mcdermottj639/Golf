const {server,chromium}=require('./course-prep-browser.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs');
const asOf='2026-01-10T13:20:00Z';
const round={id:'sample',name:'Test course',playedAt:asOf,grip:'unknown',putts:Array.from({length:18},(_,i)=>({hole:i+1,putt:1,start:14,roll:14,leave:0,made:true,sg:.5}))};
const sample={asOf,version:1,revision:1,rounds:[round],events:[{id:'week/fixture',course:'Test course',kind:'weekly',score:-18,asOf,rank:'1',entries:12,finishers:11,finishedRank:'1',field:6,top10:6,rounds:[{id:'sample',score:-18,field:6,top10:6}]}]};
sample.events[0].rankingHistory=[{season:'2027 Spring',seasonNumber:9,rank:140,entries:880,points:300,weeklyMove:0,decay:40,asOf:'2026-01-09T03:00:00Z'},{season:'2027 Spring',seasonNumber:9,rank:120,entries:891,points:323.821,weeklyMove:20,decay:48.573,asOf},{season:'bad',rank:9,entries:3,asOf}];
Object.assign(round,{course:'Test course',mode:'tournament',greenSpeed:'Fast',tees:'Front',pins:'Blue'});
sample.rounds.push({...round,id:'practice',mode:'single',playedAt:'2026-01-08T12:00:00Z'});
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM||undefined,args:['--no-sandbox']});
try{
const page=await browser.newPage({viewport:{width:364,height:800},serviceWorkers:'block'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(3500);
await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
const src=fs.readFileSync(require('node:path').resolve(__dirname,'../app.js'),'utf8');
const open=src.slice(src.indexOf('window.openCaddieToday=function'),src.indexOf('function launchToday()'));
await page.route(base+'/?today=golfplus',r=>r.fulfill({contentType:'text/html',body:'<body><script>window.todayModel=()=>({profile:{handicap:0},bays:[],build:"v321"});'+open+';openCaddieToday()</script>'}));
await page.route(/\/today\/(?!putt.js|index.html|model.js).*\.js$/,r=>r.fulfill({contentType:'text/javascript',body:'window.CourseStats={clearReturn(){}}'}));
await page.addInitScript(snapshot=>{localStorage.setItem('caddie_golfplus_v1',JSON.stringify({snapshot,tags:[]}))},sample);
for(const old of ['index','stroke','weekly','night']){
 await page.goto(base+'/golfplus/'+old+'.html').catch(e=>{if(!e.message.includes('ERR_ABORTED'))throw e});
 await page.waitForURL(base+'/?today=golfplus');
 const t=page.frameLocator('#todayShell iframe');
 await t.getByText('Test course',{exact:true}).first().waitFor();
 const card=await t.locator('.gpSeason').innerText();
 for(const part of ['#120','of 891','Top 13.5%','323.821','↑ 20','48.573'])assert.ok(card.includes(part),part);
 assert.ok(!card.includes('#9'));
 if(process.env.SHOT&&old==='index')await page.screenshot({path:process.env.SHOT});
 await t.getByRole('button',{name:'Compare',exact:true}).click();
 await t.getByText('Matched (1)',{exact:true}).click();
 assert.deepEqual(await t.locator('.gpDuo b').allInnerTexts(),['18.00','18.00']);
 await t.getByRole('button',{name:'Green speed',exact:true}).click();
 await t.getByText(/Fast · Label only/).waitFor();
 await t.getByText('Sync & grips').click();
 const sync=t.frameLocator('#todayTour');
 assert.equal(await sync.locator('nav').isVisible(),false);
 await sync.getByText('Return to GOLF+').click();
 assert.equal(await t.locator('#tourBox').isVisible(),false);
}
assert.deepEqual(errors,[]);console.log('PASS 4 legacy routes, Today, matched comparison, label-only speed and embedded settings');
}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
