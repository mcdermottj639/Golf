'use strict';
// LAB browser check · Shadow Wood North and South in Play Links: the real USGS tee-to-green
// line on the tee, and South's standing plan on the plan card. Display only.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const base = path.join(__dirname, '..');
const {server, chromium, ready} = require(path.join(base, 'tests/course-prep-browser.cjs'));
const VIEWS = [[390, 844], [320, 690], [466, 677], [960, 676], [1280, 800]];
const feed = JSON.parse(fs.readFileSync(path.join(base, 'coach-feed.json'), 'utf8'));
const entries = Array.isArray(feed) ? feed : feed.entries;
const plain = t => String(t || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
const southPlans = entries.filter(e => e.type === 'briefing').map(e => e.briefing || e).filter(b => !b.date && /^Shadow Wood Country Club — South/.test(b.course || '') && (b.holes || []).length);
const southHole = n => southPlans[southPlans.length - 1].holes.find(h => h.n === n);
assert.ok(southPlans.length && southHole(1).play, 'fixture: the feed has a standing plan for South hole 1');
const COURSES = [
  {id: 'shadow-wood-north', find: 'Shadow Wood', hole: 9, plan: null},
  {id: 'shadow-wood-south', find: 'Shadow Wood', hole: 7, plan: southHole(7)},
  {id: 'shadow-wood-south', find: 'Shadow Wood', hole: 1, plan: southHole(1)}
];
const elev = id => JSON.parse(fs.readFileSync(path.join(base, 'data/links-elevation', id + '.json'), 'utf8'));
const want = (id, n) => { const ft = Math.round(elev(id).holes[n].change); return ft ? 'Real ' + (ft > 0 ? '↑' : '↓') + Math.abs(ft) + ' ft tee to green' : 'Real level tee to green'; };
for (const id of ['shadow-wood-north', 'shadow-wood-south']) {
  const d = elev(id), hs = Object.values(d.holes);
  assert.equal(hs.length, 18, id + ': 18 holes with elevation');
  assert.match(d.source.license, /public domain/); assert.match(d.source.dataset, /3DEP/);
  // Flat Florida ground: every reading sits between sea level and 40 ft, and no hole changes 15 ft.
  for (const h of hs) { assert.ok(h.low > -5 && h.high < 40, id + ' height range'); assert.ok(Math.abs(h.change) < 15, id + ' change'); assert.equal(h.res, 1, '1 m data'); }
  // Since main v338/v339 the greens are outlined from the 2025 aerials, so each carries a measured
  // whole-green tilt. Florida greens: none may read steeper than the game's 4% cap.
  assert.ok(hs.every(h => h.green && h.green.mapped === true && h.green.tiltPct > 0 && h.green.tiltPct < 4), id + ': every green outlined, tilt under 4%');
}
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({executablePath: process.env.CADDIE_CHROMIUM || undefined, args: ['--no-sandbox']});
  const out = {rows: []};
  try {
    for (const [width, height] of VIEWS) for (const c of COURSES) {
      if (width !== 390 && width !== 320 && c.hole === 1) continue;
      const ctx = await browser.newContext({viewport: {width, height}, serviceWorkers: 'block'});
      const p = await ctx.newPage(), errors = [], tag = c.id + ' ' + c.hole + ' at ' + width + 'x' + height;
      p.on('pageerror', e => errors.push(String(e)));
      p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
      await p.goto(origin + '?links'); await ready(p);
      const frame = p.frameLocator('#lk-window iframe');
      await frame.locator('#linksHome').waitFor();
      await frame.locator('#lhCourse').click();
      await frame.locator('#lhSearch').fill(c.find);
      await frame.locator('#lhResults button[data-course="' + c.id + '"]').click();
      await frame.locator('#lhHole').selectOption(String(c.hole));
      await frame.locator('#lhPlay').click();
      await frame.locator('#linksHome').waitFor({state: 'hidden'});
      await frame.locator('#swing').waitFor();
      const f = p.frames().find(x => /links-v4/.test(x.url()));
      const golf0 = await p.evaluate(() => localStorage.getItem('caddiehq_v1') || '');
      const line = frame.locator('#realElev');
      await line.getByText(/^Real /).waitFor();
      assert.equal(await line.textContent(), want(c.id, c.hole), 'the line states the file\'s number, ' + tag);
      const title = await line.getAttribute('title');
      assert.match(title, /USGS 3DEP/); assert.match(title, /green falls/, 'the outlined green states its measured tilt, ' + tag);
      if (c.plan) await frame.locator('#planCard').waitFor({state: 'visible'});
      else await p.waitForTimeout(700);
      const lay = await f.evaluate(() => {
        const s = document.getElementById('realElev'), r = s.getBoundingClientRect(), cv = document.querySelector('canvas'), g = LinksElevation.current();
        const px = cv.getContext('2d').getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data, card = document.getElementById('planCard');
        const cr = card && card.getBoundingClientRect(), shown = !!card && LinksPlanCard.state().shown;
        const hit = !shown ? [] : [...document.querySelectorAll('#app button')].filter(b => { const q = b.getBoundingClientRect(); return q.width && q.height && getComputedStyle(b).visibility !== 'hidden' && q.left < cr.right && q.right > cr.left && q.top < cr.bottom && q.bottom > cr.top; }).map(b => b.id || b.textContent.trim());
        return {over: document.documentElement.scrollWidth - innerWidth, right: r.right - innerWidth, clip: s.scrollWidth - s.clientWidth, fs: parseFloat(getComputedStyle(s).fontSize),
          painted: px[3] > 0, seeded: !g.hole.slope.real, hole: g.hole.n, par: g.hole.par, shown, hit,
          lead: shown ? card.querySelector('[data-row="lead"]')?.textContent || '' : '', hand: shown ? card.querySelector('[data-row="hand"]')?.textContent || '' : '',
          inside: !shown || (cr.left >= 0 && cr.right <= innerWidth && cr.top >= 0 && cr.bottom <= innerHeight), cardClip: shown ? card.scrollWidth - card.clientWidth : 0};
      });
      assert.equal(lay.hole, c.hole, 'the game is on the hole asked for, ' + tag);
      assert.ok(lay.over <= 0, 'no sideways scroll, ' + tag);
      assert.ok(lay.right <= 0 && lay.clip <= 0 && lay.fs >= 11, 'the line is readable and inside the screen, ' + tag);
      assert.ok(lay.painted, 'canvas painted, ' + tag);
      assert.ok(lay.seeded, 'green tilt stays the game\'s own, ' + tag);
      if (c.plan) {
        assert.equal(lay.par, c.plan.par, 'game par matches the plan\'s par, ' + tag);
        assert.ok(lay.lead.includes(plain(c.plan.play).slice(0, 50)), 'South\'s plan call is on the card, ' + tag + ': ' + lay.lead);
        assert.equal(lay.hand, '', 'the plan names no club, so no club claim, ' + tag);
        assert.ok(lay.inside && lay.cardClip <= 0, 'plan card inside the screen, ' + tag);
        assert.deepEqual(lay.hit, [], 'plan card covers no button, ' + tag);
      } else assert.equal(lay.shown, false, 'North has no plan, so no card, ' + tag);
      assert.equal(await p.evaluate(() => localStorage.getItem('caddiehq_v1') || ''), golf0, 'golf state unchanged, ' + tag);
      assert.deepEqual(errors, [], 'no page errors, ' + tag);
      out.rows.push({at: tag, line: await line.textContent(), plan: lay.shown});
      await ctx.close();
    }
    console.log(JSON.stringify(out));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
