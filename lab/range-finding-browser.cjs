'use strict';
// LAB check (APP track, Dec 20 2026): the two findings the yards-to-hole tap makes without a baseline table.
// Synthetic fixtures only, isolated storage. Known answers are worked out in the comments.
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
// Bag for the check (isolated storage): PW carries 120, 6 iron 160.
const CARRIES = [{ club:'Driver', carry:235 }, { club:'6 iron', carry:160 }, { club:'PW', carry:120 }];
// 18 par 4s, all with a tapped yardage, a club in and a green result.
//  100–125 (d): six with PW (fits). 2 hit, 4 missed, 3 of them short.          → 2/6
//  125–150 (e): six with PW (120 is short of 125). 3 hit, 3 missed short.       → 3/6
//  150–175 (f): four with 6 iron (fits), all hit; two with PW, both short.      → 4/6
// Club against yardage: 18 counted, 8 with a club short of the range (5 finished short),
// 10 with a club that fits (3 short). Closer-is-worse pair: d 33% against f 67%.
const mk = (ay, app, gir, gmiss) => ({ par:4, s: gir ? 4 : 5, putts:2, tee:'driver', fw:true, ay, app, gir, ...(gir ? {} : { gmiss }) });
const shots = (D, F) => [
  mk(D,'pw',true), mk(D,'pw',true), mk(D,'pw',false,'S'), mk(D,'pw',false,'S'), mk(D,'pw',false,'S'), mk(D,'pw',false,'L'),
  mk('e','pw',true), mk('e','pw',true), mk('e','pw',true), mk('e','pw',false,'S'), mk('e','pw',false,'S'), mk('e','pw',false,'S'),
  mk(F,'6-iron',true), mk(F,'6-iron',true), mk(F,'6-iron',true), mk(F,'6-iron',true), mk(F,'pw',false,'S'), mk(F,'pw',false,'S') ];
const card = (D, F) => { const holes = shots(D, F).map((h, i) => Object.assign({ n:i + 1 }, h));
  return { date:'2026-12-12', course:'Lab Range Links', live:true, par:72, score:holes.reduce((a, h) => a + h.s, 0), putts:36, troubles:[], note:'', holes }; };
const INV = card('d', 'f');          // closer is worse
const MONO = card('f', 'd');         // the same shots with the two ranges swapped: closer is better
const NOTAP = { ...INV, holes: INV.holes.map(({ ay, ...h }) => h) };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const out = [];
  try {
    for(const [width, height] of SIZES){
      const ctx = await browser.newContext({ viewport:{ width, height }, serviceWorkers:'block' });
      const p = await ctx.newPage();
      const errs = []; p.on('pageerror', e => errs.push(String(e)));
      p.on('console', m => { if(m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
      await p.goto(url);
      await p.waitForFunction(k => (JSON.parse(localStorage.getItem(k) || '{}').feedApplied || []).length > 50, KEY, { timeout: 60000 });
      const tag = `${width}x${height}`;
      const nav = async v => { await p.evaluate(v => document.querySelector(`#nav button[data-view="${v}"]`).click(), v); await p.waitForTimeout(250); };
      const noSide = async what => { await p.waitForTimeout(300); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tag}: sideways scroll on ${what}`); };
      const seed = async rounds => { await p.evaluate(([k, rs, cs]) => { const s = JSON.parse(localStorage.getItem(k)); s.rounds = rs; s.carries = cs;
        localStorage.setItem(k, JSON.stringify(s)); }, [KEY, rounds, CARRIES]); await p.reload();
        await p.waitForFunction(() => document.querySelector('#nav button[data-view="coach"]')); await p.waitForTimeout(400); };
      const tips = () => p.evaluate(() => [...document.querySelectorAll('#view .tipcard')].map(c => ({
        h:(c.querySelector('h4') || {}).innerText || '', t:c.innerText.replace(/\s+/g, ' '),
        right:c.getBoundingClientRect().right, wide:c.scrollWidth > c.clientWidth + 1 })));
      const U = /8 of 18 approaches: the club does not carry the yardage you tapped/;
      const R = /100–125 yd: 2\/6 greens · 150–175 yd: 4\/6/;

      // BEFORE: the same round with no tapped yardage makes neither finding.
      await seed([NOTAP]); await nav('rounds');
      let t = await tips();
      assert.ok(!t.some(x => U.test(x.h) || /yd: \d+\/\d+ greens/.test(x.h)), `${tag}: no finding without the tap`);

      // The closer-is-worse card: both findings on Rounds, with their numbers.
      await seed([INV]); await nav('rounds');
      t = await tips();
      const u = t.find(x => U.test(x.h)), r = t.find(x => R.test(x.h));
      assert.ok(u, `${tag}: under-club finding on Rounds`); assert.ok(r, `${tag}: range finding on Rounds`);
      assert.match(u.t, /5 of those finished short of the green/, `${tag}: short count`);
      assert.match(u.t, /With a club that fits the range, 3 of 10 finished short/, `${tag}: fits count`);
      assert.match(u.t, /YOU LOGGED THIS LIVE|live/i, `${tag}: live badge`);
      assert.match(r.t, /You hit 33% of greens from 100–125 yards and 67% from 150–175/, `${tag}: range rates`);
      assert.match(r.t, /3 of the 4 misses from 100–125 finished short/, `${tag}: range short misses`);
      assert.match(r.t, /not a strokes-gained number/, `${tag}: says what it is not`);
      [u, r].forEach(x => { assert.ok(x.right <= width + 1, `${tag}: tip off screen`); assert.ok(!x.wide, `${tag}: tip overflows`); });
      // The finding and the table agree, because both read the same reader.
      const cells = await p.evaluate(() => [...document.querySelectorAll('#appdist tr')].slice(1).map(tr => [...tr.children].slice(0, 3).map(td => td.innerText.replace(/\s+/g, ' ').trim())));
      assert.deepEqual(cells, [['100–125 yd','6','2/6 33%'], ['125–150 yd','6','3/6 50%'], ['150–175 yd','6','4/6 67%']], `${tag}: table matches the finding`);
      assert.match((await p.locator('#appdist').innerText()).replace(/\s+/g, ' '), /of 18 with a club and a green result: 8 struck with a club whose carry is short/, `${tag}: table fit line`);
      await noSide('rounds');

      // Coach carries the under-club warning with a link to the table.
      await nav('coach');
      t = await tips();
      const cu = t.find(x => U.test(x.h));
      assert.ok(cu, `${tag}: under-club finding on Coach`);
      await noSide('coach');
      const link = p.locator('#view .tipcard', { hasText:'the club does not carry the yardage' }).locator('[data-action="go"][data-view="scores"]');
      if(await link.count()){ assert.match(await link.first().innerText(), /by-distance table/, `${tag}: link label`);
        await link.first().click(); await p.waitForSelector('#appdist'); }

      // The same shots with the ranges swapped: closer is better, so no range finding.
      await seed([MONO]); await nav('rounds');
      t = await tips();
      assert.ok(!t.some(x => /yd: \d+\/\d+ greens ·/.test(x.h)), `${tag}: no range finding when closer is better`);
      assert.ok(t.some(x => /12 of 18 approaches: the club does not carry/.test(x.h)), `${tag}: under-club recount on the swapped card`);
      await noSide('rounds, swapped');
      // Reading changes no golf record.
      assert.deepEqual(await p.evaluate(k => JSON.parse(localStorage.getItem(k)).rounds, KEY), JSON.parse(JSON.stringify([MONO])), `${tag}: rounds unchanged`);
      assert.deepEqual(errs, [], `${tag}: page errors ${errs.join(' | ')}`);
      out.push(tag);
      await ctx.close();
    }
    console.log('PASS yardage findings on Rounds and Coach at ' + out.join(', '));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
