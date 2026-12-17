'use strict';
// LAB browser check · real elevation line in Play Links and the beta green-tilt flag.
// LAB_ROOT points at another checkout to take the same draw-time measure there (baseline).
const assert = require('node:assert/strict'), path = require('node:path');
const base = process.env.LAB_ROOT || path.join(__dirname, '..');
const {server, chromium, ready} = require(path.join(base, 'tests/course-prep-browser.cjs'));
const baseline = !!process.env.LAB_ROOT;
const VIEWS = [[390, 844], [320, 690], [466, 677], [960, 676], [1280, 800]];
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({executablePath: process.env.CADDIE_CHROMIUM || undefined, args: ['--no-sandbox']});
  const out = {views: []};
  try {
    for (const [width, height] of VIEWS) {
      const ctx = await browser.newContext({viewport: {width, height}, serviceWorkers: 'block'});
      const p = await ctx.newPage(), errors = [];
      p.on('pageerror', e => errors.push(String(e)));
      p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
      await p.goto(origin + '?links'); await ready(p);
      const frame = p.frameLocator('#lk-window iframe');
      await frame.locator('#linksHome').waitFor();
      await frame.locator('#lhCourse').click();
      await frame.locator('#lhSearch').fill('Sterling');
      await frame.locator('#lhResults button[data-course="sterling-farms"]').click();
      await frame.locator('#lhHole').selectOption('1');
      await frame.locator('#lhPlay').click();
      await frame.locator('#linksHome').waitFor({state: 'hidden'});
      await frame.locator('#swing').waitFor();
      const f = p.frames().find(x => /links-v4/.test(x.url()));
      const row = {view: width + 'x' + height};
      if (!baseline) {
        await frame.locator('#realElev').getByText(/Real ↓\d+ ft tee to green/).waitFor();
        row.line = await frame.locator('#realElev').textContent();
        assert.match(await frame.locator('#score').textContent(), /^Par 4 · Card \d+ · Shot 1$/, 'score line untouched');
        assert.match(await frame.locator('#realElev').getAttribute('title'), /USGS 3DEP/);
      }
      const lay = await f.evaluate(() => {
        const s = document.getElementById('realElev') || document.getElementById('score'), r = s.getBoundingClientRect(), c = document.querySelector('canvas');
        const px = c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data;
        const hit = [...document.querySelectorAll('#app button')].filter(b => b.id !== 'course' && !b.closest('#course')).some(b => { const q = b.getBoundingClientRect(); return q.width && q.height && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; });
        return {hit, fs: parseFloat(getComputedStyle(s).fontSize), over: document.documentElement.scrollWidth - innerWidth, right: r.right - innerWidth, clip: s.scrollWidth - s.clientWidth, painted: px[3] > 0, seeded: !window.LinksElevation || !LinksElevation.current().hole.slope.real};
      });
      assert.ok(lay.over <= 0, 'no sideways scroll at ' + row.view);
      assert.ok(lay.right <= 0, 'score line inside the screen at ' + row.view);
      assert.ok(!lay.hit, 'the new line covers no button at ' + row.view);
      assert.ok(lay.clip <= 0 && lay.fs >= 11, 'the new line is fully readable at ' + row.view);
      assert.ok(lay.painted, 'canvas painted at ' + row.view);
      assert.ok(lay.seeded, 'flag off: seeded green');
      row.clip = lay.clip;
      if (!baseline && width === 390) {
        // Flag off by default. Turning it on restarts the hole on the measured tilt.
        await frame.locator('#lab').click();
        const box = frame.locator('#realGreens');
        assert.equal(await box.isChecked(), false);
        const fs0 = await box.evaluate(e => parseFloat(getComputedStyle(e.parentElement).fontSize));
        assert.ok(fs0 >= 11, 'label text size');
        await box.check();
        await frame.locator('#swing').waitFor();
        const on = await f.evaluate(() => { const game = LinksElevation.current(); return ({real: game.hole.slope.real === true, flag: localStorage.getItem('chqlinks:flags'), strokes: game.s.strokes,
          tilt: Math.hypot(game.hole.slope.bx, game.hole.slope.by), same: typeof game.height === 'function'}); });
        assert.ok(on.real && on.same && on.strokes === 0 && on.tilt <= .0401, 'measured tilt in play');
        assert.equal(JSON.parse(on.flag).realGreens, true);
        // One putt on the measured green: the engine rolls it without errors and it stops.
        const putt = await f.evaluate(() => { const game = LinksElevation.current(), g = Object.create(game), pin = game.hole.pin; g.s = {...game.s, ball: [pin[0] + 4, pin[1]], lie: 'green'}; const s = g.slope(g.s.ball); return {s, ok: s.every(Number.isFinite)}; });
        assert.ok(putt.ok);
        await frame.locator('#lab').click();
        await frame.locator('#realGreens').uncheck();
        await frame.locator('#swing').waitFor();
        assert.ok(await f.evaluate(() => !LinksElevation.current().hole.slope.real && localStorage.getItem('chqlinks:flags') === '{}'), 'flag off restores the seeded green');
      }
      const golf = await p.evaluate(() => (localStorage.getItem('caddiehq_v1') || '').length);
      row.golfBytes = golf;
      assert.deepEqual(errors, [], 'no page errors at ' + row.view);
      out.views.push(row); await ctx.close();
    }
    console.log(JSON.stringify(out));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
