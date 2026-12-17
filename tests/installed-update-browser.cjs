'use strict';
// Simulate a second release on the same origin. Only the disposable server
// changes the build number. No live storage or production navigation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('./course-prep-browser.cjs');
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
    if(updated && (name==='app.js' || name==='sw.js')) data=data.toString().replaceAll(build,future);
    res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream',
      'cache-control':'public, max-age=600'});
    res.end(data);
  });
});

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
      await p.waitForFunction(async expected=>await window.caddieWorkerBuild?.()===expected,build);
      await badge.waitFor();
      assert.equal(await badge.textContent(),'Today · '+build);
      assert.equal(loads,1,'first control should not reload');
      const rounds=()=>p.evaluate(()=>JSON.parse(localStorage.caddiehq_v1).rounds);
      const before=await rounds();
      if(inGame){
        await today.getByRole('button',{name:'Play Links',exact:true}).tap();
        await swing.waitFor();
      }
      updated=true;
      await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
      if(inGame){
        await p.waitForFunction(async expected=>await window.caddieWorkerBuild?.()===expected,future);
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
        await game.locator('#exitHQ').tap();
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
      assert.deepEqual(await rounds(),before);
      await ctx.close();
      console.log('PASS first-install upgrade',inGame?'after game exit':'on foreground', 'and offline reopen');
    }
  } finally { await browser.close(); server.close(); }
})().catch(err=>{console.error(err);server.close();process.exitCode=1});
