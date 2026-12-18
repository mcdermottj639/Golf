'use strict';
// LAB check (APP track, Dec 18 2026): the stroke book on Coach and on a round card.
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
const H = (n, s, putts, x) => Object.assign({ n, par:4, s, putts }, x);
// Round A, nine par 4s, +10: tee 3 (OB 2, dead drive 1) · approach 6 · short game 2 · green -1.
const A = { date:'2026-12-01', course:'Lab Book A', live:true, par:36, score:46, putts:17, troubles:[], note:'', holes:[
  H(1,4,2,{gir:true}), H(2,5,2,{gir:false,gmiss:'S'}), H(3,6,2,{fw:false,fmiss:'OB',gir:false}),
  H(4,5,3,{gir:true}), H(5,6,2,{noshot:true,gir:false}), H(6,4,1,{gir:false}),
  H(7,7,2,{gir:false,gmiss:'OB'}), H(8,6,2,{gir:false}), H(9,3,1,{gir:true}) ] };
// Round B, +9: every green missed once from a playable spot, two putts → approach 9.
const B = { date:'2026-12-05', course:'Lab Book B', live:true, par:36, score:45, putts:18, troubles:[], note:'',
  holes:[1,2,3,4,5,6,7,8,9].map(n => H(n,5,2,{gir:false})) };
// Round C (the latest), +9: every green hit, every hole three-putted → green 9.
const C = { date:'2026-12-10', course:'Lab Book C', live:true, par:36, score:45, putts:27, troubles:[], note:'',
  holes:[1,2,3,4,5,6,7,8,9].map(n => H(n,5,3,{gir:true})) };
// A card with no putt counts must add nothing; a simulator card must stay out.
const NOPUTT = { date:'2026-12-11', course:'Lab Book D', live:true, par:8, score:14, troubles:[], note:'', holes:[{n:1,par:4,s:7},{n:2,par:4,s:7}] };
const SIM = { date:'2026-12-12', course:'Lab Book Sim', sim:true, par:36, score:63, putts:27, troubles:[], note:'',
  holes:[1,2,3,4,5,6,7,8,9].map(n => H(n,7,3,{})) };
const rows = p => sel => p.evaluate(s => [...document.querySelectorAll(s + ' .sbr')].map(r => ({ a:r.dataset.area,
  v:r.querySelector('.sbv').innerText.trim(), top:r.classList.contains('top'), gain:r.classList.contains('gain'),
  clip:r.querySelector('.sbl').scrollWidth > r.querySelector('.sbl').clientWidth + 1,
  right:r.getBoundingClientRect().right, fs:parseFloat(getComputedStyle(r.querySelector('.sbl')).fontSize) })), sel);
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
      const read = rows(p);
      const nav = async v => { await p.evaluate(v => document.querySelector(`#nav button[data-view="${v}"]`).click(), v); await p.waitForTimeout(250); };
      const noSide = async what => { await p.waitForTimeout(300); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tag}: sideways scroll on ${what}`); };
      const seed = async rounds => { await p.evaluate(([k, rs]) => { const s = JSON.parse(localStorage.getItem(k)); s.rounds = rs;
        localStorage.setItem(k, JSON.stringify(s)); }, [KEY, rounds]); await p.reload();
        await p.waitForFunction(() => document.querySelector('#nav button[data-view="coach"]')); await p.waitForTimeout(400); };

      // No rounds, and a card with no putt counts: no stroke book anywhere (never a zero).
      await seed([NOPUTT]); await nav('coach');
      assert.equal(await p.locator('#strokebook').count(), 0, `${tag}: no book without putt counts`);

      await seed([A, B, C, NOPUTT, SIM]); await nav('coach');
      await p.waitForSelector('#strokebook');
      const r = await read('#strokebook');
      // 27 holes: tee 3, approach 15, short 2, green 8 → per 18: 2.0, 10, 1.3, 5.3. Sum 28 → 18.7 a round.
      assert.deepEqual(r.map(x => [x.a, x.v]), [['tee','+2.0'],['app','+10'],['short','+1.3'],['putt','+5.3']], `${tag}: per-18 arithmetic`);
      assert.deepEqual(r.filter(x => x.top).map(x => x.a), ['app'], `${tag}: one top row`);
      r.forEach(x => { assert.ok(!x.clip, `${tag}: label clipped ${x.a}`); assert.ok(x.right <= width + 1, `${tag}: row off screen`); assert.ok(x.fs >= 11, `${tag}: font ${x.fs}`); });
      const txt = (await p.locator('#strokebook').innerText()).replace(/\s+/g, ' ');
      assert.match(txt, /27 HOLES/i, `${tag}: counts 27 holes (no-putt and sim cards out)`);
      assert.match(txt, /\+19 over par a round/, `${tag}: headline`);
      assert.match(txt, /Most strokes: into the green, \+10 a round/, `${tag}: top line`);
      assert.match(txt, /Last round \(.*\) against your other 2 rounds, per 18 holes: on the green cost 19\.0 more, into the green cost 15\.0 fewer than usual/, `${tag}: last round vs usual`);
      // The pick is a pointer to the bench, never a drill on this page.
      const link = p.locator('#strokebook [data-action="drills-for"]');
      assert.equal(await link.count(), 1, `${tag}: one bench pointer`);
      assert.equal(await link.getAttribute('data-tag'), 'approach', `${tag}: pointer trains the top area`);
      assert.ok((await link.boundingBox()).height >= 30, `${tag}: pointer row height`);
      // Order: the read and focus card first, then the book, then the bench.
      const order = await p.evaluate(() => { const y = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : null; };
        return [y('.readcard'), y('#strokebook'), y('[data-view="drills"]')]; });
      assert.ok(order[0] < order[1], `${tag}: book sits under the read card`);
      await noSide('coach');
      await p.locator('#sb-how summary').click();
      assert.match(await p.locator('#sb-how').innerText(), /not a strokes-gained number/, `${tag}: says what it is not`);
      await noSide('coach, rule open');
      await link.click(); await p.waitForTimeout(300);
      assert.ok(await p.locator('[data-action="clear-drill-tag"]').count() >= 1, `${tag}: bench opened filtered`);
      const nDrills = await p.evaluate(() => document.querySelectorAll('#view details').length);
      assert.ok(nDrills >= 1, `${tag}: at least one drill trains the top area`);

      // The round card for A: exact strokes, summing to score minus par.
      await nav('rounds');
      await p.evaluate(() => { const el = [...document.querySelectorAll('#view [data-action]')].find(e => /Lab Book A/.test(e.innerText) && /round/.test(e.dataset.action)); el.click(); });
      await p.waitForSelector('#roundbook');
      const ra = await read('#roundbook');
      assert.deepEqual(ra.map(x => [x.a, x.v]), [['tee','+3.0'],['app','+6.0'],['short','+2.0'],['putt','\u22121.0']], `${tag}: round A split`);
      assert.equal(ra.reduce((a, x) => a + parseFloat(x.v.replace('\u2212', '-')), 0), A.score - A.par, `${tag}: split adds up to score minus par`);
      assert.ok(ra.find(x => x.a === 'putt').gain && ra.find(x => x.a === 'app').top, `${tag}: gain and top marks`);
      assert.match((await p.locator('#roundbook').innerText()).replace(/\s+/g, ' '), /\+10 to par over 9 holes/, `${tag}: round headline`);
      ra.forEach(x => assert.ok(!x.clip && x.right <= width + 1, `${tag}: round row fits`));
      await noSide('round card');
      // Viewing changes no golf record.
      const after = await p.evaluate(k => JSON.parse(localStorage.getItem(k)).rounds, KEY);
      assert.deepEqual(after, JSON.parse(JSON.stringify([A, B, C, NOPUTT, SIM])), `${tag}: rounds unchanged`);
      assert.deepEqual(errs, [], `${tag}: page errors ${errs.join(' | ')}`);
      out.push(tag);
      await ctx.close();
    }
    console.log('PASS stroke book on Coach and the round card at ' + out.join(', '));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
