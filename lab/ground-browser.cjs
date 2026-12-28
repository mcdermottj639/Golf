'use strict';
// LAB check (APP track, Dec 18 2026): real tee-to-green ground in Course Prep, the Hole plan
// dialog and the live hole header. Synthetic fixtures only, isolated storage.
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json', '.jpg':'image/jpeg', '.webp':'image/webp', '.png':'image/png' };
const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if(!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  if(fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  fs.readFile(f, (e, b) => { if(e){ r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
});
const KEY = 'caddiehq_v1';
const SIZES = [[390,844],[320,690],[466,677],[960,676],[1280,800]];
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/links-elevation/sterling-farms.json'), 'utf8'));
const LIVE = { date:'2026-12-18', course:'Sterling Farms Golf Course', cur:0, stage:'play',
  holes:Array.from({length:18}, (_, i) => ({ n:i+1, par:4, si:i+1 })) };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  try {
    for(const [width, height] of SIZES){
      const ctx = await browser.newContext({ viewport:{ width, height }, serviceWorkers:'block' });
      const p = await ctx.newPage();
      const errs = []; p.on('pageerror', e => errs.push(String(e)));
      p.on('console', m => { if(m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
      await p.goto(url);
      await p.waitForFunction(k => (JSON.parse(localStorage.getItem(k) || '{}').feedApplied || []).length > 50, KEY, { timeout: 60000 });
      const tag = `${width}x${height}`;
      const noSide = async what => { await p.waitForTimeout(300); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tag}: sideways scroll on ${what}`); };
      const golf = await p.evaluate(k => localStorage.getItem(k), KEY);
      const open = async (course, n) => { await p.evaluate(([c, h]) => { const b = document.createElement('button');
        b.dataset.action = 'open-course-prep'; b.dataset.course = c; b.dataset.n = h; b.hidden = true; document.getElementById('view').append(b); b.click(); }, [course, n]); };

      // Course Prep: Sterling Farms 1 (59 ft downhill; the standing plan says "337 and downhill").
      await open('sterling-farms', 1);
      const card = p.locator('#view .elev-card');
      await card.locator('.elev-head').waitFor({ timeout: 15000 });
      const e1 = DATA.holes['1'];
      assert.equal(await card.locator('.elev-head b').innerText(), Math.abs(Math.round(e1.change)) + ' ft downhill', `${tag}: headline`);
      assert.match(await card.locator('.elev-ends').innerText(), new RegExp('Tee ' + Math.round(e1.tee) + ' ft[\\s\\S]*Green ' + Math.round(e1.pin) + ' ft'));
      assert.equal(await card.locator('svg path').count(), 2, `${tag}: profile drawn`);
      assert.match(await card.locator('.elev-src').innerText(), /USGS 3DEP/);
      await card.locator('svg').waitFor({ timeout: 15000 });
      const box = await card.boundingBox(), svg = await card.locator('svg').boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= width + 1 && svg.width > 120 && svg.height >= 40, `${tag}: card fits`);
      assert.ok(await card.evaluate(el => [...el.querySelectorAll('*')].every(n => n.tagName === 'svg' || n.closest('svg') || parseFloat(getComputedStyle(n).fontSize) >= 11)), `${tag}: 11px floor`);
      await noSide('course prep');

      // Next hole: the slot follows the hole, and an uphill hole says uphill.
      const up = Object.keys(DATA.holes).find(n => DATA.holes[n].change >= 3);
      await open('sterling-farms', up);
      await p.waitForFunction(t => document.querySelector('#view .elev-card .elev-head b')?.textContent === t, Math.round(DATA.holes[up].change) + ' ft uphill');

      // Hole plan dialog carries the same card.
      const planBtn = p.locator('#view [data-hole-plan]').first();
      if(await planBtn.count() && await planBtn.isVisible()){
        await planBtn.click();
        await p.locator('#cp-hole-plan-dialog .elev-card .elev-head').waitFor();
        assert.equal(await p.locator('#cp-hole-plan-dialog .elev-head b').innerText(), Math.round(DATA.holes[up].change) + ' ft uphill');
        await p.locator('#cp-hole-plan-dialog header button').click();
      } else console.log(`  ${tag}: Hole plan button not visible on this view (dialog not exercised)`);

      // LAB Dec 28: Shadow Wood South, retraced on main v339 with outlined greens. The card states
      // the rebuilt file's number, and a green tilt only where the fit is good enough to show.
      const SW = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/links-elevation/shadow-wood-south.json'), 'utf8'));
      const swN = Object.keys(SW.holes).sort((x, y) => Math.abs(SW.holes[y].change) - Math.abs(SW.holes[x].change))[0], sw = SW.holes[swN];
      const swHead = Math.abs(Math.round(sw.change)) < 3 ? 'About level' : Math.abs(Math.round(sw.change)) + ' ft ' + (sw.change > 0 ? 'uphill' : 'downhill');
      await open('shadow-wood-south', swN);
      await p.waitForFunction(t => document.querySelector('#view .elev-card .elev-head b')?.textContent === t, swHead, { timeout: 15000 });
      assert.match(await card.locator('.elev-ends').innerText(), new RegExp('Tee ' + Math.round(sw.tee) + ' ft[\\s\\S]*Green ' + Math.round(sw.pin) + ' ft'), `${tag}: South ends`);
      if(sw.green.mapped && sw.green.rmsIn <= 6) assert.match(await card.locator('.elev-green').innerText(), new RegExp('\\(' + sw.green.tiltPct.toFixed(1).replace('.', '\\.') + '%\\)'), `${tag}: South green tilt`);
      else assert.equal(await card.locator('.elev-green').count(), 0, `${tag}: no tilt shown for a rough fit`);
      await noSide('course prep, Shadow Wood South');

      // A course with no elevation file, or a failed fetch, leaves no card and no error.
      await p.route('**/data/links-elevation/wianno.json', r => r.abort());
      await open('wianno', 1);
      await p.waitForTimeout(600);
      assert.equal(await p.locator('#view .elev-card').evaluateAll(a => a.filter(x => x.offsetHeight > 0).length), 0, `${tag}: failed fetch shows nothing`);
      await p.unroute('**/data/links-elevation/wianno.json');
      // The map on a mapped hole with no club art (Wianno) is never a mirrored sliver:
      // before this fix it was 114 px tall at 960x676 with a negative SVG radius.
      const stage = await p.evaluate(() => { const s = document.querySelector('#cp-map-stage'); return s ? { h: s.clientHeight, view: s.dataset.view,
        bad: [...s.querySelectorAll('circle')].filter(c => +c.getAttribute('r') < 0).length } : null; });
      if(stage && stage.view !== 'guide') assert.ok(stage.h >= 200 && stage.bad === 0, `${tag}: map stage ${JSON.stringify(stage)}`);
      // LAB Dec 24: on the open fold (960x676) the whole map sits above the tab bar.
      // Before: the map began at y=478 and 137 of its 260 px were under the bar (601).
      if(width === 960 && stage && stage.view !== 'guide') {
        const fit = await p.evaluate(() => { const s = document.querySelector('#cp-map-stage').getBoundingClientRect(), n = document.querySelector('#nav').getBoundingClientRect();
          const small = [...document.querySelectorAll('#course-prep .cp-map-panel button')].filter(b => b.offsetHeight > 0 && b.getBoundingClientRect().top < s.top && b.offsetHeight < 44).length;
          return { top: Math.round(s.top + scrollY), bottom: Math.round(s.bottom + scrollY), nav: Math.round(n.top), small }; });
        assert.ok(fit.bottom <= fit.nav && fit.top <= 400 && fit.small === 0, `${tag}: map fits above the bar ${JSON.stringify(fit)}`);
      }

      assert.equal(await p.evaluate(k => localStorage.getItem(k), KEY), golf, `${tag}: browsing wrote no golf state`);

      // Live hole header: chip between THRU and SAVED, header height unchanged.
      await p.evaluate(([k, live]) => { const s = JSON.parse(localStorage.getItem(k)); s.live = live; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, LIVE]);
      await p.reload();
      await p.waitForFunction(k => !!JSON.parse(localStorage.getItem(k) || '{}').live, KEY);
      await p.evaluate(() => document.querySelector('#nav button[data-view="home"]').click());
      await p.locator('[data-action="live-new"]').first().click();
      await p.waitForSelector('.lvhf');
      const chip = p.locator('.lvhf .elev-chip');
      await p.waitForFunction(() => document.querySelector('.lvhf .elev-chip')?.textContent.length > 0, null, { timeout: 15000 });
      assert.equal(await chip.innerText(), '↓' + Math.abs(Math.round(e1.change)) + ' FT TEE–GREEN', `${tag}: live chip`);
      const hf = await p.locator('.lvhf').boundingBox(), cb = await chip.boundingBox(), saved = await p.locator('.lvsaved').boundingBox(), thru = await p.locator('.lvhf > span').first().boundingBox();
      assert.ok(cb.x >= thru.x + thru.width && cb.x + cb.width <= saved.x, `${tag}: chip sits between THRU and SAVED without overlap`);
      const tall = await p.evaluate(() => { const f = document.querySelector('.lvhf'), c = f.querySelector('.elev-chip'); const a = f.offsetHeight; c.style.display = 'none'; const b = f.offsetHeight; c.style.display = ''; return [a, b]; });
      assert.equal(tall[0], tall[1], `${tag}: header row is no taller with the chip (${tall})`);
      assert.ok(hf.x + hf.width <= width + 1);
      await noSide('live hole');
      assert.deepEqual(errs, [], `${tag}: page errors`);
      console.log(`PASS ${tag}: prep card, next hole, failed fetch, live chip (${await chip.innerText()}), row ${tall[0]}px`);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
