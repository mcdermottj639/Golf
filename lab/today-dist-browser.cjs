'use strict';
// LAB check (APP track, Jan 2 2027): Today's Shot breakdown, Approach tab, shows the yards tap by range
// with the holes behind each row. Synthetic card only, isolated storage.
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
// Known answers: 150–175 three shots (1 hit, 2 short, +0.67 a hole), 100–125 one shot (hit), one 200+ with no shot.
const CARD = { date:'2026-12-31', course:'Lab Fixture Links', live:true, par:19, score:23, putts:10, troubles:[], note:'',
  holes:[
    { n:1, par:4, s:5, putts:2, gir:false, gmiss:'S', ay:'f', app:'7-iron', tee:'driver', fw:true },
    { n:2, par:3, s:3, putts:2, gir:true, ay:'f', tee:'6-iron' },
    { n:3, par:4, s:5, putts:2, gir:false, gmiss:'S', ay:'f', app:'7-iron', tee:'driver', fw:false, fmiss:'R' },
    { n:4, par:4, s:4, putts:2, gir:true, ay:'d', app:'pw', tee:'driver', fw:true },
    { n:5, par:4, s:6, putts:2, gir:false, noshot:true, ay:'h', tee:'driver', fw:false, fmiss:'L' },
  ] };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const out = [];
  try {
    for(const [width, height] of SIZES){
      const tag = `${width}x${height}`;
      const ctx = await browser.newContext({ viewport:{ width, height }, serviceWorkers:'block' });
      const p = await ctx.newPage();
      const errs = []; p.on('pageerror', e => errs.push(String(e)));
      p.on('console', m => { if(m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
      await p.goto(url + '?classic');
      await p.waitForFunction(k => (JSON.parse(localStorage.getItem(k) || '{}').feedApplied || []).length > 50, KEY, { timeout: 60000 });
      const f = p.frameLocator('#todayShell iframe');
      const approach = async () => {
        await p.goto(url + '?today');
        await f.locator('.csCard').waitFor({ timeout: 30000 });
        await f.locator('.csCard .tdseg button', { hasText:'Approach' }).click();
        await f.locator('.csCard .tdseg button[aria-pressed="true"]', { hasText:'Approach' }).waitFor();
      };
      const heads = () => f.locator('#csBody .csLine b').allTextContents();

      // BEFORE: his own cards carry no yards tap, so the tab has no distance section.
      assert.ok(!/"ay":/.test(await p.evaluate(k => localStorage.getItem(k), KEY)), 'fixture-free state carries no ay');
      await approach();
      assert.deepEqual(await heads(), ['Greens in regulation'], `${tag}: no distance section without a tap`);
      const rowsBefore = await f.locator('#csBody .csItem').count();

      // Seed one synthetic card.
      await p.evaluate(([k, card]) => { const s = JSON.parse(localStorage.getItem(k)); s.rounds.unshift(card); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, CARD]);
      const seeded = await p.evaluate(k => localStorage.getItem(k), KEY);
      await approach();
      assert.deepEqual(await heads(), ['Greens in regulation', 'By distance'], `${tag}: distance section after the club rows`);
      assert.equal(await f.locator('#csBody .csLine', { hasText:'By distance' }).locator('span').textContent(), '4 shots with a yards tap');
      const rows = f.locator('#csBody .csLine:has-text("By distance") ~ .csItem');
      assert.equal(await rows.count(), 2, `${tag}: one row a range that has a shot`);
      const read = i => rows.nth(i).evaluate(el => ({ label: el.querySelector('summary > span').textContent, stat: el.querySelector('summary strong').textContent,
        bar: el.querySelector('summary em').style.width, notes: el.querySelector('.csNotes').textContent,
        clip: el.querySelector('summary > span').scrollWidth > el.querySelector('summary > span').clientWidth + 1, h: el.querySelector('summary').getBoundingClientRect().height }));
      const a = await read(0), b = await read(1);
      assert.deepEqual([a.label, a.stat, a.notes], ['100–125 yd', '1 of 1', '0.00 vs par per hole'], `${tag}: 100–125 row`);
      assert.deepEqual([b.label, b.stat, b.notes], ['150–175 yd', '1 of 3', '2 short · +0.67 vs par per hole'], `${tag}: 150–175 row`);
      assert.ok(a.bar.startsWith('100') && b.bar.startsWith('33.3'), `${tag}: bars ${a.bar} ${b.bar}`);
      assert.ok(!a.clip && !b.clip, `${tag}: range label clips`);
      assert.ok(a.h >= 44 && b.h >= 44, `${tag}: row is a 44 px target`);
      const note = await f.locator('#csBody > p').last().textContent();
      assert.equal(note, 'Greens hit, of the shots where you tapped the yards and the green. 1 more had no shot at the green.');
      // Same counts as Classic's reader, asked directly.
      const bridge = await p.evaluate(card => window.todayApproachDist(card.holes), CARD);
      assert.deepEqual(bridge.rows.map(x => [x.k, x.hit, x.girN, x.short]), [['d',1,1,0], ['f',1,3,2]]);
      assert.equal(bridge.noshot, 1);
      // The club rows above are untouched apart from the fixture's own clubs.
      assert.ok(await f.locator('#csBody .csItem').count() >= rowsBefore + 2);

      // Open a range: the holes behind it, each a 44 px button, and a tap opens that hole's card.
      await rows.nth(1).locator('summary').click();
      const links = rows.nth(1).locator('.csLinks button');
      await links.first().waitFor();
      assert.deepEqual((await links.allTextContents()).map(t => t.replace(/^.*· /, '')), ['H1Short', 'H2Hit', 'H3Short'], `${tag}: holes behind 150–175`);
      for(const bx of await links.evaluateAll(els => els.map(e => e.getBoundingClientRect().height))) assert.ok(bx >= 44, `${tag}: hole link height ${bx}`);
      for(const who of [p, f.locator('body')]) assert.ok(await who.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tag}: sideways scroll`);
      if(width === 320 || width === 390){ await rows.nth(1).scrollIntoViewIfNeeded();
        await p.screenshot({ path: path.join(process.env.SHOT_DIR || require('os').tmpdir(), `today-dist-${width}.png`) }); }
      await links.first().click();
      await f.locator('#view[data-route="rounds"]').waitFor({ timeout: 10000 });
      assert.ok(await f.locator('.csReturn').count() >= 1, `${tag}: way back to the breakdown`);
      assert.equal(await p.evaluate(k => localStorage.getItem(k), KEY), seeded, `${tag}: golf state unchanged by looking`);
      assert.deepEqual(errs, [], `${tag}: page errors`);
      out.push(tag + ' ok');
      await ctx.close();
    }
    console.log(out.join('\n'));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
