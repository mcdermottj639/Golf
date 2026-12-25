'use strict';
// LAB browser check · "play your plan" card in Play Links. Display only.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const base = path.join(__dirname, '..');
const {server, chromium, ready} = require(path.join(base, 'tests/course-prep-browser.cjs'));
const VIEWS = [[390, 844], [320, 690], [466, 677], [960, 676], [1280, 800]];
// The expected words come straight from the newest Sterling Farms standing plan in the feed.
const feed = JSON.parse(fs.readFileSync(path.join(base, 'coach-feed.json'), 'utf8'));
const entries = Array.isArray(feed) ? feed : feed.entries;
const plans = entries.filter(e => e.type === 'briefing').map(e => e.briefing || e).filter(b => !b.date && /^Sterling Farms/.test(b.course || '') && (b.holes || []).length);
const hole1 = plans[plans.length - 1].holes.find(h => h.n === 1);
const plain = t => String(t || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
assert.ok(hole1 && hole1.play, 'fixture: the feed plan has a call for Sterling Farms hole 1');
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
      const f = p.frames().find(x => /links-v4/.test(x.url()));
      const golf0 = await p.evaluate(() => localStorage.getItem('caddiehq_v1') || '');
      const keys0 = await f.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => k.startsWith('chqlinks:')).sort().map(k => [k, localStorage.getItem(k)])));
      await frame.locator('#planCard').waitFor({state: 'visible'});
      const lay = await f.evaluate(() => {
        const c = document.getElementById('planCard'), r = c.getBoundingClientRect(), g = LinksElevation.current();
        const hit = [...document.querySelectorAll('#app button')].filter(b => { const q = b.getBoundingClientRect(); return q.width && q.height && getComputedStyle(b).visibility !== 'hidden' && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }).map(b => b.id || b.textContent.trim());
        const t0 = performance.now(); for (let n = 0; n < 30; n++) LinksPlanCard.update(); const ms = (performance.now() - t0) / 30;
        const fv = document.querySelector('canvas'), px = fv.getContext('2d').getImageData(fv.width >> 1, fv.height >> 1, 1, 1).data;
        const row = k => c.querySelector('[data-row="' + k + '"]')?.textContent || '';
        return {text: c.textContent, lead: row('lead'), avoid: row('avoid'), hand: row('hand'), label: c.getAttribute('aria-label'), hit, ms, painted: px[3] > 0,
          plan: LinksHost.plan(g.course.id, 1), club: g.s.club.id, strokes: g.s.strokes,
          inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, w: r.width, h: r.height,
          clipX: c.scrollWidth - c.clientWidth,
          fs: Math.min(...[...c.querySelectorAll('span,div')].map(n => parseFloat(getComputedStyle(n).fontSize))),
          over: document.documentElement.scrollWidth - innerWidth, pe: getComputedStyle(c).pointerEvents};
      });
      assert.match(lay.text, /^YOUR PLAN · HOLE 1/, 'heading at ' + tag);
      assert.equal(plain(lay.plan.play), plain(hole1.play), 'host hands over the feed plan call');
      assert.ok(lay.lead.includes(plain(hole1.play).slice(0, 60)), 'the plan call is on the card at ' + tag + ': ' + lay.lead);
      if (hole1.avoid) assert.ok(lay.avoid.includes(plain(hole1.avoid).split(/(?<=[.!?])\s/)[0].slice(0, 40)), 'the avoid line is on the card at ' + tag + ': ' + lay.avoid);
      if ((lay.plan.ids || []).length) assert.match(lay.hand, lay.plan.ids.includes(lay.club) ? /✓$/ : /not the plan club$/, 'club in hand compared with the plan at ' + tag);
      assert.doesNotMatch(lay.text, /\*/, 'no raw asterisks');
      assert.match(lay.label, /Your plan for hole 1/);
      assert.ok(lay.inside, 'card inside the screen at ' + tag);
      assert.ok(lay.clipX <= 0, 'nothing cut off sideways at ' + tag);
      assert.ok(lay.fs >= 11, 'text 11 px or larger at ' + tag);
      assert.deepEqual(lay.hit, [], 'card covers no button at ' + tag);
      assert.ok(lay.over <= 0, 'no sideways scroll at ' + tag);
      assert.equal(lay.pe, 'none', 'touches pass through the card');
      assert.ok(lay.painted, 'canvas painted at ' + tag);
      // Pure model checks on copies of the game.
      const pure = await f.evaluate(() => {
        const g = LinksElevation.current(), M = LinksPlanCard.model;
        const at = (s, plan) => { const c = Object.create(g); c.s = {...g.s, ...s}; return M(c, plan); };
        const P = {clubs: ['5 Wood', '2 Iron'], ids: ['5W', '2i'], play: '*5-wood or 2-iron* — not driver', leaves: 'A *full wedge* in', avoid: '*Right*.', yours: false};
        return {none: at({}, null), played: at({strokes: 1}, P), done: at({done: true}, P), green: at({lie: 'green'}, P),
          tee: at({club: {id: '5W', name: '5 wood'}}, P), off: at({club: {id: 'Dr', name: 'Driver'}}, P),
          mine: at({club: {id: 'Dr', name: 'Driver'}}, {...P, yours: true, clubs: ['Driver'], ids: ['Dr']}),
          noClub: at({}, {play: 'Fairway first', avoid: '', clubs: [], ids: []}), empty: at({}, {play: '', avoid: '', clubs: [], ids: []}),
          lay: at({}, {...P, playAs: 'Play'}), longAvoid: at({}, {...P, avoid: '*Right*. That is where you had *no play* at the green'}), long: at({}, {...P, play: 'x'.repeat(40) + ' ' + 'y'.repeat(80)})};
      });
      assert.equal(pure.none, null, 'no plan, no card'); assert.equal(pure.played, null, 'gone after the tee shot');
      assert.equal(pure.done, null); assert.equal(pure.green, null, 'not in putting practice'); assert.equal(pure.empty, null);
      assert.equal(pure.tee.label, 'TEE'); assert.equal(pure.tee.lead, '5-wood or 2-iron — not driver'); assert.equal(pure.tee.match, true); assert.match(pure.tee.hand, /5 wood ✓/);
      assert.equal(pure.tee.leaves, 'A full wedge in'); assert.equal(pure.tee.avoid, 'Right.');
      assert.equal(pure.off.match, false); assert.match(pure.off.hand, /Driver · not the plan club/);
      assert.equal(pure.mine.label, 'YOUR CALL'); assert.equal(pure.mine.lead, 'Driver'); assert.equal(pure.mine.was, '5-wood or 2-iron — not driver'); assert.equal(pure.mine.match, true);
      assert.equal(pure.noClub.match, null); assert.equal(pure.noClub.hand, '', 'no club claim where the plan names none');
      assert.equal(pure.lay.label, 'PLAY'); assert.equal(pure.longAvoid.avoid, 'Right.', 'a long warning keeps its first sentence'); assert.ok(pure.long.lead.length <= 90 && pure.long.lead.endsWith('…'));
      // Once a stroke is on the card the plan card goes away; nothing is stored.
      await f.evaluate(() => { const g = LinksElevation.current(); g.s.strokes = 1; g._setup(); LinksPlanCard.update(); });
      assert.equal(await f.evaluate(() => LinksPlanCard.state().shown), false, 'hidden after the tee shot at ' + tag);
      await f.evaluate(() => { const g = LinksElevation.current(); g.s.strokes = 0; g._setup(); LinksPlanCard.update(); });
      assert.equal(await f.evaluate(() => LinksPlanCard.state().shown), true, 'back on a fresh tee at ' + tag);
      await frame.locator('#cameras [data-view="map"]').click();
      await p.waitForTimeout(600);
      assert.equal(await f.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => k.startsWith('chqlinks:')).sort().map(k => [k, localStorage.getItem(k)]))), keys0, 'no game value written');
      assert.equal(await p.evaluate(() => localStorage.getItem('caddiehq_v1') || ''), golf0, 'golf state unchanged');
      assert.deepEqual(errors, [], 'no page errors at ' + tag);
      out.views.push({view: tag, card: Math.round(lay.w) + 'x' + Math.round(lay.h), updateMs: +lay.ms.toFixed(3), lead: lay.lead, hand: lay.hand}); await ctx.close();
    }
    console.log(JSON.stringify(out));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
