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
      const frame = p.frameLocator('#lk-window iframe');
      const tee = async hole => {
        await p.goto(origin + '?links'); await ready(p);
        await frame.locator('#linksHome').waitFor();
        await frame.locator('#lhCourse').click();
        await frame.locator('#lhSearch').fill('Sterling');
        await frame.locator('#lhResults button[data-course="sterling-farms"]').click();
        await frame.locator('#lhHole').selectOption(String(hole));
        await frame.locator('#lhPlay').click();
        await frame.locator('#linksHome').waitFor({state: 'hidden'});
        await frame.locator('#swing').waitFor();
        return p.frames().find(x => /links-v4/.test(x.url()));
      };
      let f = await tee(1);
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
      // Into the green. Pure model first: the reminder needs a green-side warning (or a Green row) and 60 to 250 yd left.
      const ap = await f.evaluate(() => {
        const g = LinksElevation.current(), M = LinksPlanCard.model;
        const at = (yds, plan, s) => { const c = Object.create(g); c.s = {...g.s, strokes: 1, lie: 'fairway', ...s}; c.left = () => yds; return M(c, plan); };
        const P = {play: 'Fairway first', avoid: '*Short*. The bunker eats anything light', avoidOn: 'green', avoidDir: 'S', clubs: [], ids: []};
        return {mid: at(150, P), far: at(251, P), near: at(60, P), edge: at(250, P), teeOnly: at(150, {...P, avoidOn: 'tee'}), both: at(150, {...P, avoidOn: ''}),
          noDir: at(150, {...P, avoidDir: ''}), loose: at(150, {...P, avoidOn: '', avoidDir: ''}), looseBad: at(150, {...P, avoidOn: '', avoidDir: 'X'}), badDir: at(150, {...P, avoidDir: 'X'}), greenRow: at(150, {...P, avoid: '', green: '*Back to front*, two tiers'}),
          teeGreen: at(150, {...P, avoidOn: 'tee', green: 'Small and flat'}), nothing: at(150, {...P, avoid: ''}), onGreen: at(150, P, {lie: 'green'}), done: at(150, P, {done: true})};
      });
      assert.equal(ap.mid.shot, 'green'); assert.equal(ap.mid.miss, 'Short'); assert.equal(ap.mid.avoid, 'Short. The bunker eats anything light'); assert.equal(ap.mid.lead, ''); assert.equal(ap.mid.hand, '', 'no club claim on the approach');
      assert.equal(ap.far, null, 'not yet a shot at the green'); assert.equal(ap.near, null, 'the short-shot card has the corner inside 60 yd'); assert.ok(ap.edge);
      assert.equal(ap.teeOnly, null, 'a tee-shot warning is not repeated at the green'); assert.equal(ap.both.miss, 'Short', 'an unscoped warning applies to both shots');
      assert.equal(ap.noDir.miss, ''); assert.equal(ap.badDir.miss, '', 'only the four miss codes become a word'); assert.ok(ap.noDir.avoid);
      assert.equal(ap.greenRow.lead, 'Back to front, two tiers'); assert.equal(ap.greenRow.avoid, ''); assert.equal(ap.greenRow.miss, '');
      assert.equal(ap.teeGreen.lead, 'Small and flat'); assert.equal(ap.teeGreen.avoid, '', 'tee warning left off even when a Green row shows');
      assert.equal(ap.nothing, null); assert.equal(ap.loose, null, 'an unmarked warning with no side is not repeated at the green'); assert.equal(ap.looseBad, null); assert.equal(ap.onGreen, null); assert.equal(ap.done, null);
      // Then the real card, on a hole whose feed plan warns about the green.
      const sterling = plans[plans.length - 1].holes, gh = sterling.find(h => h.avoid && h.avoidOn === 'green' && ['S', 'L', 'R', 'Lg'].includes(h.avoidDir));
      assert.ok(gh, 'fixture: a Sterling Farms hole with a green-side warning');
      f = await tee(gh.n);
      await frame.locator('#planCard').waitFor({state: 'visible'});
      const g2 = await f.evaluate(() => {
        const g = LinksElevation.current(), pin = g.hole.pin, t = g.s.ball, d = Math.hypot(t[0] - pin[0], t[1] - pin[1]), k = 150 / d;
        const before = document.getElementById('planCard').textContent;
        g.s.ball = [pin[0] + (t[0] - pin[0]) * k, pin[1] + (t[1] - pin[1]) * k]; g.s.strokes = 1; g._setup(); LinksPlanCard.update();
        const c = document.getElementById('planCard'), r = c.getBoundingClientRect(), row = k2 => c.querySelector('[data-row="' + k2 + '"]')?.textContent || '';
        const hit = [...document.querySelectorAll('#app button')].filter(b => { const q = b.getBoundingClientRect(); return q.width && q.height && getComputedStyle(b).visibility !== 'hidden' && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }).map(b => b.id || b.textContent.trim());
        const t0 = performance.now(); for (let n = 0; n < 30; n++) LinksPlanCard.update(); const ms = (performance.now() - t0) / 30;
        return {before, left: g.left(), lie: g.s.lie, shown: LinksPlanCard.state().shown, flyover: !document.getElementById('flyover').hidden, text: c.textContent, miss: row('miss'), avoid: row('avoid'), hand: row('hand'), label: c.getAttribute('aria-label'), hit, ms,
          inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, clipX: c.scrollWidth - c.clientWidth, w: r.width, h: r.height,
          fs: Math.min(...[...c.querySelectorAll('span,div')].map(n => parseFloat(getComputedStyle(n).fontSize))), over: document.documentElement.scrollWidth - innerWidth,
          plan: LinksHost.plan(g.course.id, (g.hole.seeded || g.hole).n)};
      });
      assert.ok(Math.abs(g2.left - 150) < 1 && g2.lie !== 'green', 'fixture: ball 150 yd out, off the green (' + g2.left + ', ' + g2.lie + ')');
      assert.equal(g2.plan.avoidOn, 'green', 'host hands over which shot the warning is about'); assert.equal(g2.plan.avoidDir, gh.avoidDir);
      assert.ok(g2.shown, 'approach reminder shown at ' + tag);
      assert.ok(g2.text.startsWith('YOUR PLAN · HOLE ' + gh.n + 'INTO THE GREEN'), 'approach heading at ' + tag + ': ' + g2.text);
      assert.equal(g2.miss, 'MISS TO AVOID ' + {S: 'Short', L: 'Left', R: 'Right', Lg: 'Long'}[gh.avoidDir]);
      assert.ok(g2.avoid.includes(plain(gh.avoid).split(/(?<=[.!?])\s/)[0].slice(0, 40)), 'the plan warning is quoted at ' + tag + ': ' + g2.avoid);
      assert.equal(g2.hand, '', 'no club line on the approach'); assert.doesNotMatch(g2.text, /\*/);
      assert.match(g2.label, new RegExp('^Your plan for hole ' + gh.n + ', into the green\\. Miss to avoid: '));
      assert.ok(g2.inside && g2.clipX <= 0 && g2.fs >= 11 && g2.over <= 0, 'approach card fits at ' + tag + ' ' + JSON.stringify(g2));
      assert.deepEqual(g2.hit, [], 'approach card covers no button at ' + tag);
      // Inside 60 yd it steps aside; nothing was stored.
      await f.evaluate(() => { const g = LinksElevation.current(), pin = g.hole.pin, t = g.s.ball, k = 40 / 150; g.s.ball = [pin[0] + (t[0] - pin[0]) * k, pin[1] + (t[1] - pin[1]) * k]; g._setup(); LinksPlanCard.update(); });
      assert.equal(await f.evaluate(() => LinksPlanCard.state().shown), false, 'steps aside inside 60 yd at ' + tag);
      await p.waitForTimeout(300);
      assert.equal(await p.evaluate(() => localStorage.getItem('caddiehq_v1') || ''), golf0, 'golf state unchanged after the approach');
      assert.deepEqual(errors, [], 'no page errors at ' + tag);
      out.views.push({view: tag, card: Math.round(lay.w) + 'x' + Math.round(lay.h), updateMs: +lay.ms.toFixed(3), lead: lay.lead, hand: lay.hand,
        approach: {hole: gh.n, card: Math.round(g2.w) + 'x' + Math.round(g2.h), updateMs: +g2.ms.toFixed(3), miss: g2.miss, avoid: g2.avoid}}); await ctx.close();
    }
    console.log(JSON.stringify(out));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
