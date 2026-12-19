'use strict';
// LAB browser check · short-shot card in Play Links (inside 60 yards, off the green). Display only.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const base = path.join(__dirname, '..');
const {server, chromium, ready} = require(path.join(base, 'tests/course-prep-browser.cjs'));
const VIEWS = [[390, 844], [320, 690], [466, 677], [960, 676], [1280, 800]];
const elev = JSON.parse(fs.readFileSync(path.join(base, 'data/links-elevation/sterling-farms.json'), 'utf8')).holes['1'];
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({executablePath: process.env.CADDIE_CHROMIUM || undefined, args: ['--no-sandbox']});
  const out = {views: []};
  try {
    for (const [width, height] of VIEWS) {
      const ctx = await browser.newContext({viewport: {width, height}, serviceWorkers: 'block'});
      const p = await ctx.newPage(), errors = [], tag = width + 'x' + height;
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
      await frame.locator('#realElev').waitFor();
      const f = p.frames().find(x => /links-v4/.test(x.url()));
      const golf0 = await p.evaluate(() => localStorage.getItem('caddiehq_v1') || '');
      const keys0 = await f.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => k.startsWith('chqlinks:')).sort().map(k => [k, localStorage.getItem(k)])));
      await p.waitForTimeout(300);
      // On the tee (346 yd) there is no card.
      assert.equal(await f.evaluate(() => LinksShotCard.state().shown), false, 'no card on the tee at ' + tag);
      // Pure model checks on copies of the game: range edges, feet inside 10 yd, green and finished holes.
      const pure = await f.evaluate(() => {
        const g = LinksElevation.current(), h = g.hole, pin = h.pin, prev = h.path[h.path.length - 2], d = Math.hypot(prev[0] - pin[0], prev[1] - pin[1]);
        const at = (y, lie, done) => { const c = Object.create(g); c.s = {...g.s, ball: [pin[0] + (prev[0] - pin[0]) * y / d, pin[1] + (prev[1] - pin[1]) * y / d], lie, done: !!done}; return LinksShotCard.model(c); };
        let len = 0; for (let i = 1; i < h.path.length; i++) len += Math.hypot(h.path[i][0] - h.path[i - 1][0], h.path[i][1] - h.path[i - 1][1]);
        return {m60: at(60, 'rough'), m61: at(61, 'rough'), m8: at(8, 'rough'), green: at(5, 'green'), done: at(30, 'rough', true), m42: at(42, 'fairway'), len,
          flat: LinksShotCard.heightAt({profile: [10, 20, 30, 34], step: 25}, 60, 37.5), end: LinksShotCard.heightAt({profile: [10, 20, 30, 34], step: 25}, 60, 55), over: LinksShotCard.heightAt({profile: [10, 20, 30, 34], step: 25}, 60, 99)};
      });
      assert.equal(pure.m60.big, '60'); assert.equal(pure.m61, null, 'nothing past 60 yd');
      assert.equal(pure.m8.big, '24'); assert.equal(pure.m8.unit, 'FT');
      assert.equal(pure.green, null, 'nothing on the green'); assert.equal(pure.done, null, 'nothing after hole-out');
      assert.equal(pure.flat, 25); assert.equal(pure.end, 32); assert.equal(pure.over, 34);
      // The real rise is the pin height minus the profile height 42 yd back along the route, worked out here from the data file.
      const prof = elev.profile, last = prof.length - 1, s = pure.len - 42, i = Math.min(last - 1, Math.floor(s / 25)), a = i * 25, b = i === last - 1 ? pure.len : (i + 1) * 25;
      const want = Math.round(elev.pin - (prof[i] + (prof[i + 1] - prof[i]) * (s - a) / (b - a)));
      assert.equal(pure.m42.rise, want, 'real rise matches the data file at ' + tag);
      // Put the ball 42 yd out on the route and return to the ball view.
      const strokes0 = await f.evaluate(() => {
        const g = LinksElevation.current(), h = g.hole, pin = h.pin, prev = h.path[h.path.length - 2], d = Math.hypot(prev[0] - pin[0], prev[1] - pin[1]);
        const b = [pin[0] + (prev[0] - pin[0]) * 42 / d, pin[1] + (prev[1] - pin[1]) * 42 / d]; g.s.ball = b; g.s.lie = g.lie(b); g.s.history.push(b.slice()); g._setup(); return g.s.strokes;
      });
      await frame.locator('#cameras [data-view="map"]').click();
      await p.waitForTimeout(900);
      assert.equal(await f.evaluate(() => LinksShotCard.state().shown), false, 'no card in the map view at ' + tag);
      await frame.locator('#swing').click();
      await frame.locator('#shotCard').waitFor({state: 'visible'});
      const lay = await f.evaluate(() => {
        const c = document.getElementById('shotCard'), r = c.getBoundingClientRect(), top = document.getElementById('shotCardTop'), sub = document.getElementById('shotCardSub');
        const cut = n => { const q = n.getBoundingClientRect(); return q.left < r.left - .5 || q.right > r.right + .5 || q.top < r.top - .5 || q.bottom > r.bottom + .5; };
        const hit = [...document.querySelectorAll('#app button')].filter(b => { const q = b.getBoundingClientRect(); return q.width && q.height && getComputedStyle(b).visibility !== 'hidden' && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }).map(b => b.id || b.textContent.trim());
        const t0 = performance.now(); for (let n = 0; n < 30; n++) LinksShotCard.update(); const ms = (performance.now() - t0) / 30;
        const fv = document.querySelector('canvas'), px = fv.getContext('2d').getImageData(fv.width >> 1, fv.height >> 1, 1, 1).data;
        return {text: c.textContent, label: c.getAttribute('aria-label'), title: c.title, hit, ms, painted: px[3] > 0,
          inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, w: r.width, h: r.height,
          cut: [...top.children, sub, c.querySelector('svg')].filter(cut).length, subClip: sub.scrollWidth - sub.clientWidth,
          fs: Math.min(...[...c.querySelectorAll('span,div,b')].map(n => parseFloat(getComputedStyle(n).fontSize))),
          over: document.documentElement.scrollWidth - innerWidth, pe: getComputedStyle(c).pointerEvents, toPin: document.getElementById('toPin').textContent};
      });
      assert.match(lay.text, /^42YDS TO THE HOLE/, 'big yards at ' + tag);
      assert.match(lay.text, new RegExp('Real ' + (want > 0 ? '↑' : '↓') + Math.abs(want) + ' ft'), 'real rise shown at ' + tag);
      assert.match(lay.toPin, /^42/, 'card agrees with the game readout');
      assert.match(lay.title, /USGS 3DEP/); assert.match(lay.label, /42 yards to the hole/);
      assert.ok(lay.inside, 'card inside the screen at ' + tag);
      assert.equal(lay.cut, 0, 'nothing spills out of the card at ' + tag);
      assert.ok(lay.subClip <= 0, 'lie line not clipped at ' + tag);
      assert.ok(lay.fs >= 11, 'text 11 px or larger at ' + tag);
      assert.deepEqual(lay.hit, [], 'card covers no button at ' + tag);
      assert.ok(lay.over <= 0, 'no sideways scroll at ' + tag);
      assert.equal(lay.pe, 'none', 'touches pass through the card');
      assert.ok(lay.painted, 'canvas painted at ' + tag);
      // On the green the card goes away.
      await f.evaluate(() => { const g = LinksElevation.current(), pin = g.hole.pin; g.s.ball = [pin[0] + 3, pin[1]]; g.s.lie = 'green'; g._setup(); });
      await frame.locator('#cameras [data-view="map"]').click();
      await p.waitForTimeout(900);
      await frame.locator('#swing').click();
      await p.waitForTimeout(1200);
      assert.equal(await f.evaluate(() => LinksShotCard.state().shown), false, 'no card on the green at ' + tag);
      // Display only: no stroke, no stored value.
      assert.equal(await f.evaluate(() => LinksElevation.current().s.strokes), strokes0, 'no stroke counted');
      assert.equal(await f.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => k.startsWith('chqlinks:')).sort().map(k => [k, localStorage.getItem(k)]))), keys0, 'no game value written');
      assert.equal(await p.evaluate(() => localStorage.getItem('caddiehq_v1') || ''), golf0, 'golf state unchanged');
      assert.deepEqual(errors, [], 'no page errors at ' + tag);
      out.views.push({view: tag, card: Math.round(lay.w) + 'x' + Math.round(lay.h), updateMs: +lay.ms.toFixed(3)}); await ctx.close();
    }
    console.log(JSON.stringify(out));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
