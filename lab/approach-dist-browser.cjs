'use strict';
// LAB check (APP track, Dec 18 2026): the optional yards-to-hole tap in the live logger
// and the "Into the green · by distance" reader. Synthetic fixtures only, isolated storage.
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
const LIVE = { date:'2026-12-18', course:'Lab Fixture Links', cur:0, stage:'play',
  holes:[{ n:1, par:4, si:5 }, { n:2, par:3, si:17 }, { n:3, par:5, si:1 }] };
// A saved card with known answers: 150–175 ×3 (1 hit, 2 short, 7-iron carry is below the
// range on the fixture ladder only if the ladder says so — the table is asserted on counts).
const CARD = { date:'2026-12-10', course:'Lab Fixture Links', live:true, par:19, score:23, putts:9, troubles:[], note:'',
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
      const ctx = await browser.newContext({ viewport:{ width, height }, serviceWorkers:'block' });
      const p = await ctx.newPage();
      const errs = []; p.on('pageerror', e => errs.push(String(e)));
      p.on('console', m => { if(m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
      await p.goto(url);
      await p.waitForFunction(k => (JSON.parse(localStorage.getItem(k) || '{}').feedApplied || []).length > 50, KEY, { timeout: 60000 });
      const tag = `${width}x${height}`;
      const noSide = async what => { await p.waitForTimeout(450); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tag}: sideways scroll on ${what}`); };

      // BEFORE: an install with no tapped yardage shows no table anywhere.
      const before = await p.evaluate(k => localStorage.getItem(k), KEY);
      assert.ok(!/"ay":/.test(before), 'fixture-free state carries no ay');
      await p.evaluate(() => document.querySelector('#nav button[data-view="rounds"]').click());
      await p.waitForTimeout(150);
      assert.equal(await p.locator('#appdist').count(), 0, `${tag}: no table without data`);

      // Seed a live round in play, quick view on.
      await p.evaluate(([k, live]) => { const s = JSON.parse(localStorage.getItem(k)); s.live = live;
        s.settings = s.settings || {}; s.settings.liveQuick = true; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, LIVE]);
      await p.reload();
      await p.waitForFunction(k => !!JSON.parse(localStorage.getItem(k) || '{}').live, KEY);
      await p.locator('[data-action="live-new"]').first().click();
      await p.waitForSelector('.qcard');
      const live = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)).live, KEY);
      const rowsBefore = await p.locator('.qrow').count();

      // Hole 1, par 4: the tee row has NO yardage chips; the club-in row has eight.
      assert.equal(await p.locator('.qrow.open [data-k="ay"]').count(), 0, `${tag}: par-4 tee row has no yards`);
      await p.locator('.qrow.open [data-k="tee"]').first().click();
      await p.locator('.qrow.open [data-k="fw"][data-v="hit"]').click();
      assert.equal(await p.locator('.qrow.open [data-k="ay"]').count(), 8, `${tag}: eight yardage chips on club-in`);
      const geo = await p.evaluate(() => [...document.querySelectorAll('.qrow.open [data-k="ay"]')].map(c => {
        const r = c.getBoundingClientRect(); return { h:r.height, clip:c.scrollWidth > c.clientWidth + 1, right:r.right, fs:parseFloat(getComputedStyle(c).fontSize) }; }));
      geo.forEach(g => { assert.ok(g.h >= 44, `${tag}: chip ${g.h}px tall`); assert.ok(!g.clip, `${tag}: chip label clipped`);
        assert.ok(g.right <= width + 1, `${tag}: chip off screen`); assert.ok(g.fs >= 11, `${tag}: chip font ${g.fs}`); });
      await noSide('club-in row');
      // Tapping a yardage records it and does NOT advance; tapping again clears; the club advances.
      await p.locator('.qrow.open [data-k="ay"][data-v="e"]').click();
      assert.equal((await live()).holes[0].ay, 'e');
      assert.equal(await p.locator('.qrow.open [data-k="app"]').count() > 0, true, `${tag}: row stayed open after yards`);
      await p.locator('.qrow.open [data-k="ay"][data-v="e"]').click();
      assert.equal((await live()).holes[0].ay, undefined, `${tag}: second tap clears`);
      await p.locator('.qrow.open [data-k="ay"][data-v="f"]').click();
      await p.locator('.qrow.open [data-k="app"]').nth(5).click();
      assert.equal(await p.locator('.qrow.open [data-k="green"]').count() > 0, true, `${tag}: club advanced to green`);
      assert.match(await p.locator('.qrow .qhead[data-r="app"] .qval').innerText(), /150–175 yd/);
      await p.locator('.qrow.open [data-k="green"][data-v="S"]').click();
      await p.locator('.qrow.open [data-k="putts"][data-v="2"]').click();
      await p.locator('.qrow.open [data-k="pm"]').first().click();
      await p.locator('.qrow.open [data-k="s"]').nth(2).click();
      // No row was added for yards: the finished par 4 shows the same eight rows as ever.
      assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.qrow .qhead')].map(e => e.dataset.r)),
        ['tee','fw','app','green','putts','pm','s','note'], `${tag}: quick rows unchanged`);
      const qh = await p.evaluate(() => [...document.querySelectorAll('.qrow:not(.open) .qhead')].map(e => e.getBoundingClientRect().height));
      assert.ok(Math.max(...qh) - Math.min(...qh) < 1.5, `${tag}: a value wrapped a quick row (${qh.join(',')})`);
      await noSide('finished par 4');

      // Hole 2, par 3: yards live on the tee row, because the tee shot IS the approach.
      await p.locator('[data-action="live-nav"][data-d="1"]').click();
      await p.waitForFunction(k => JSON.parse(localStorage.getItem(k)).live.cur === 1, KEY);
      if(!(await p.locator('.qrow.open [data-k="tee"]').count())) await p.locator('.qhead[data-r="tee"]').click();
      assert.equal(await p.locator('.qrow.open [data-k="ay"]').count(), 8, `${tag}: par-3 tee row carries yards`);
      await p.locator('.qrow.open [data-k="ay"][data-v="e"]').click();
      await p.locator('.qrow.open [data-k="tee"]').nth(6).click();
      await p.locator('.qrow.open [data-k="green"][data-v="hit"]').click();
      await p.locator('.qrow.open [data-k="putts"][data-v="2"]').click();
      await p.locator('.qrow.open [data-k="pm"]').first().click();
      await p.locator('.qrow.open [data-k="s"]').nth(1).click();

      // Full card layout carries the same chips.
      await p.locator('[data-action="live-view"][data-v=""]').click();
      assert.equal(await p.locator('.lvsec[data-sec="tee"] [data-k="ay"]').count(), 8, `${tag}: full card has yards`);
      await noSide('full card');

      // Finish and save: the tap reaches the saved card and both readers.
      await p.locator('[data-action="live-finish"]').first().click();
      await p.locator('[data-action="live-save"]').first().click();
      await p.waitForFunction(k => !JSON.parse(localStorage.getItem(k)).live, KEY);
      const saved = await p.evaluate(k => JSON.parse(localStorage.getItem(k)).rounds.find(r => r.course === 'Lab Fixture Links'), KEY);
      assert.deepEqual(saved.holes.map(h => h.ay), ['f', 'e'], `${tag}: ay saved per hole`);
      await p.waitForSelector('#appdist');
      assert.equal(await p.locator('#appdist tr').count(), 3, `${tag}: round card has two distance rows`);
      await noSide('round card');
      const box = await p.locator('#appdist table').evaluate(t => ({ w:t.scrollWidth, c:t.parentElement.clientWidth }));
      assert.ok(box.w <= box.c + 1, `${tag}: distance table wider than its card (${box.w} > ${box.c})`);

      // Known-answer fixture on Rounds: replace that card with CARD and read the cells.
      await p.evaluate(([k, card]) => { const s = JSON.parse(localStorage.getItem(k));
        s.rounds = s.rounds.filter(r => r.course !== 'Lab Fixture Links'); s.rounds.push(card);
        localStorage.setItem(k, JSON.stringify(s)); }, [KEY, CARD]);
      await p.reload();
      await p.waitForFunction(() => document.querySelector('#nav button[data-view="rounds"]'));
      await p.evaluate(() => document.querySelector('#nav button[data-view="rounds"]').click());
      await p.waitForSelector('#appdist');
      const cells = await p.evaluate(() => [...document.querySelectorAll('#appdist tr')].slice(1).map(tr => [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim())));
      assert.deepEqual(cells, [['100–125 yd','1','1/1 100%','—','0.00'], ['150–175 yd','3','1/3 33%','2','+0.67']], `${tag}: table arithmetic`);
      const text = await p.locator('#appdist').innerText();
      assert.match(text, /1 more had no play at the green/);
      await noSide('rounds');
      const t2 = await p.locator('#appdist table').evaluate(t => ({ w:t.scrollWidth, c:t.parentElement.clientWidth }));
      assert.ok(t2.w <= t2.c + 1, `${tag}: rounds table wider than its card`);
      assert.deepEqual(errs, [], `${tag}: page errors ${errs.join(' | ')}`);
      out.push(tag);
      await ctx.close();
    }
    console.log('PASS approach-distance tap and reader at ' + out.join(', '));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
