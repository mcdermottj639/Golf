'use strict';
// Simulate a second release on the same origin. Only the disposable server
// changes the build number. No live storage or production navigation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('./course-prep-browser.cjs');
const {playGranite} = require('./links-home.cjs');
const root = path.resolve(__dirname,'..');
const build = fs.readFileSync(path.join(root,'app.js'),'utf8').match(/const BUILD = '(v\d+)'/)[1];
const future = 'v' + (Number(build.slice(1))+1);
const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json',
  '.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.woff':'font/woff','.webp':'image/webp'};
let updated = false;
const server = http.createServer((req,res) => {
  const url = new URL(req.url,'http://localhost');
  const name = url.pathname.slice(1) || 'index.html';
  const file = path.resolve(root,name);
  if(!file.startsWith(root+path.sep)) return res.writeHead(403).end();
  fs.readFile(file,(err,data) => {
    if(err) return res.writeHead(404).end();
    if(updated && ['app.js','sw.js','links-game.js','links-v4/index.html','links-v4/main.js'].includes(name))
      data=data.toString().replaceAll(build,future);
    res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream',
      'cache-control':'public, max-age=600'});
    res.end(data);
  });
});

// Some Playwright builds accept the Promise returned by an async predicate
// before its boolean settles. Wait for a matching worker reply, then compare
// the value synchronously with the same page timeout as the other checks.
// Repeated messages to an outgoing worker can delay its replacement.
async function waitForWorker(page, expected) {
  await page.evaluate(target => {
    window.testWorkerBuild = null;
    async function probe() {
      const version = await window.caddieWorkerBuild?.();
      if (version === target) {
        window.testWorkerBuild = version;
        navigator.serviceWorker.removeEventListener('controllerchange', probe);
      }
    }
    navigator.serviceWorker.addEventListener('controllerchange', probe);
    probe();
  }, expected);
  await page.waitForFunction(target => window.testWorkerBuild === target, expected);
  assert.equal(await page.evaluate(() => window.caddieWorkerBuild()), expected);
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM||'/tmp/chromium',args:['--no-sandbox']});
  try {
    for(const inGame of [false,true]){
      updated=false;
      const ctx=await browser.newContext({viewport:{width:464,height:683},isMobile:true,hasTouch:true});
      const p=await ctx.newPage();
      const today=p.frameLocator('#todayShell iframe'), game=p.frameLocator('#lk-window iframe');
      const badge=today.locator('.stampbrand small'), swing=game.locator('#swing');
      let loads=0;
      p.on('request',r=>{if(r.isNavigationRequest() && r.frame()===p.mainFrame()) loads++});
      await p.goto('http://127.0.0.1:'+server.address().port+'/?today');
      await waitForWorker(p,build);
      await badge.waitFor();
      assert.equal(await badge.textContent(),'Today · '+build);
      assert.equal(loads,1,'first control should not reload');
      const rounds=()=>p.evaluate(()=>JSON.parse(localStorage.caddiehq_v1).rounds);
      const before=await rounds();
      if(inGame){
        await today.getByRole('button',{name:'Play Links',exact:true}).tap();
        await playGranite(game,true);
        await swing.waitFor();
      }
      updated=true;
      await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
      if(inGame){
        await waitForWorker(p,future);
        assert.equal(loads,1,'must leave the game running');
        assert.ok(await swing.isVisible());
        // Detect even a short-lived Today navigation in the old document.
        // Starting that second frame during reload can leave the shell blank.
        await p.evaluate(()=>{
          const open=window.openCaddieToday;
          window.openCaddieToday=function(){
            sessionStorage.setItem('test:today-before-update','1');
            return open();
          };
        });
        await game.locator('#exitHQ').tap();await game.locator('#lhExit').tap();
      }
      await p.waitForFunction(expected=>document.getElementById('buildTag')?.textContent===expected,future);
      await badge.waitFor();
      assert.equal(await badge.textContent(),'Today · '+future);
      assert.equal(loads,2,'one reload for the new worker');
      if(inGame) assert.equal(await p.evaluate(()=>sessionStorage.getItem('test:today-before-update')),null,
        'only the updated shell should reopen Today');
      await ctx.setOffline(true);
      await p.reload();
      await badge.waitFor();
      assert.equal(await badge.textContent(),'Today · '+future);
      await today.getByRole('button',{name:'Play Links',exact:true}).tap();
      await game.locator('#lhVersion').waitFor();
      assert.equal(await game.locator('#lhVersion').textContent(),future);
      await game.locator('[data-action="guide"]').tap();
      await game.locator('#drawPractice').waitFor();
      assert.deepEqual(await game.locator('body').evaluate(() => {
        const zones = window.LinksEngine.drawZones;
        return [zones.stock,zones.high,typeof window.fly,typeof window.LinksReview.peakHeight,typeof window.LinksEngine.prototype.lieDetail,typeof window.LinksEngine.prototype.approachPower,typeof window.CourseSound.motion];
      }),[.44,.84,'function','function','function','function','function'],'offline Draw guide uses the updated engine and renderer');
      assert.deepEqual(await rounds(),before);
      await ctx.close();
      console.log('PASS first-install upgrade',inGame?'after game exit':'on foreground', 'and offline reopen');
    }
  } finally { await browser.close(); server.close(); }
})().catch(err=>{console.error(err);server.close();process.exitCode=1});
