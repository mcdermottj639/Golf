'use strict';
// LAB browser check · the "how it went" plan check after a hole in Play Links. Display only.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const base = path.join(__dirname, '..');
const {server, chromium, ready} = require(path.join(base, 'tests/course-prep-browser.cjs'));
const VIEWS = [[390, 844], [320, 690], [466, 677], [960, 676], [1280, 800]];
const feed = JSON.parse(fs.readFileSync(path.join(base, 'coach-feed.json'), 'utf8'));
const entries = Array.isArray(feed) ? feed : feed.entries;
const plans = entries.filter(e => e.type === 'briefing').map(e => e.briefing || e).filter(b => !b.date && /^Sterling Farms/.test(b.course || '') && (b.holes || []).length);
const WORD = {S: 'Short', L: 'Left', R: 'Right', Lg: 'Long'};
const gh = plans[plans.length - 1].holes.find(h => h.avoid && h.avoidOn === 'green' && WORD[h.avoidDir]);
assert.ok(gh, 'fixture: a Sterling Farms hole with a green-side warning');
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({executablePath: process.env.CADDIE_CHROMIUM || undefined, args: ['--no-sandbox']});
  const out = {hole: gh.n, views: []};
  try {
    for (const [width, height] of VIEWS) {
      const ctx = await browser.newContext({viewport: {width, height}, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block'});
      const p = await ctx.newPage(), errors = [], tag = width + 'x' + height;
      p.setDefaultTimeout(20000);
      p.on('pageerror', e => errors.push(String(e)));
      p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
      const session = await ctx.newCDPSession(p);
      const frame = p.frameLocator('#lk-window iframe');
      await p.goto(origin + '?links'); await ready(p);
      await frame.locator('#linksHome').waitFor();
      await frame.locator('#lhCourse').click();
      await frame.locator('#lhSearch').fill('Sterling');
      await frame.locator('#lhResults button[data-course="sterling-farms"]').click();
      await frame.locator('#lhHole').selectOption(String(gh.n));
      await frame.locator('#lhPlay').click();
      await frame.locator('#linksHome').waitFor({state: 'hidden'});
      await frame.locator('#swing').waitFor();
      const f = p.frames().find(x => /links-v4/.test(x.url()));
      await frame.locator('#planCard').waitFor({state: 'visible'});
      const golf0 = await p.evaluate(() => localStorage.getItem('caddiehq_v1') || '');
      const keysOf = () => f.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => k.startsWith('chqlinks:') && !/career|round|stats|last|resume/i.test(k)).sort()));
      // Pure model checks on copies of the game: every branch of after().
      const pure = await f.evaluate(() => {
        const g = LinksElevation.current(), A = LinksPlanCard.after, pin = g.hole.pin, tee = g.hole.tee;
        const d = Math.hypot(pin[0] - tee[0], pin[1] - tee[1]), u = [(pin[0] - tee[0]) / d, (pin[1] - tee[1]) / d], r = [u[1], -u[0]];
        const from = [pin[0] - u[0] * 150, pin[1] - u[1] * 150], at = (al, ac) => [pin[0] + u[0] * al + r[0] * ac, pin[1] + u[1] * al + r[1] * ac];
        const P = {clubs: ['5 Wood', '2 Iron'], ids: ['5W', '2i'], play: 'x', avoid: '*Short*. Bunker', avoidOn: 'green', avoidDir: 'S'};
        const run = (end, plan, o = {}) => { const c = Object.create(g); c.practiceGreen = !!o.practice;
          c.s = {...g.s, done: o.done !== false, shots: [{number: 1, kind: 'shot', club: o.club || '5W', from: o.from || 'tee', toPin: 400, lie: 'fairway'},
            {number: 2, kind: 'shot', club: '8i', from: 'fairway', toPin: 150, lie: o.lie || 'rough', penalty: o.pen || 0, holed: !!o.holed}], history: [tee.slice(), from, end]};
          return A(c, plan); };
        return {short: run(at(-12, 3), P), long: run(at(12, 3), P), right: run(at(2, 9), P), left: run(at(2, -9), P), hit: run(at(1, 1), P, {lie: 'green'}), holed: run(pin.slice(), P, {lie: 'green', holed: true}),
          pen: run(at(-12, 0), P, {pen: 1, lie: 'water'}), off: run(at(-12, 3), P, {club: 'Dr'}), noIds: run(at(-12, 3), {...P, ids: [], clubs: []}),
          teeWarn: run(at(-12, 3), {...P, avoidOn: 'tee'}), loose: run(at(-12, 3), {...P, avoidOn: '', avoidDir: ''}), unscoped: run(at(2, 9), {...P, avoidOn: '', avoidDir: 'R'}), badDir: run(at(-12, 3), {...P, avoidDir: 'X', ids: []}),
          nothing: run(at(-12, 3), {play: 'x', avoid: '', ids: [], clubs: []}), noPlan: run(at(-12, 3), null), notDone: run(at(-12, 3), P, {done: false}), practice: run(at(-12, 3), P, {practice: true}), drill: run(at(-12, 3), P, {from: 'green'})};
      });
      assert.equal(pure.short.grn, 'Missed Short · the miss your plan warned about'); assert.equal(pure.short.grnOk, false);
      assert.equal(pure.long.grn, 'Missed Long · plan warned Short'); assert.equal(pure.right.grn, 'Missed Right · plan warned Short'); assert.equal(pure.left.grn, 'Missed Left · plan warned Short');
      assert.equal(pure.hit.grn, 'Hit ✓ plan warned Short'); assert.equal(pure.hit.grnOk, true); assert.equal(pure.holed.grnOk, true);
      assert.equal(pure.pen.grn, 'Missed · plan warned Short', 'no side claimed after a penalty drop');
      assert.equal(pure.short.tee, '5W ✓ the plan club'); assert.equal(pure.short.teeOk, true);
      assert.equal(pure.off.tee, 'Dr · plan: 5 Wood or 2 Iron'); assert.equal(pure.off.teeOk, false);
      assert.equal(pure.noIds.tee, '', 'no club claim where the plan names none'); assert.ok(pure.noIds.grn);
      assert.equal(pure.teeWarn.grn, '', 'a tee-shot warning is not judged at the green'); assert.ok(pure.teeWarn.tee);
      assert.equal(pure.loose.grn, '', 'a warning with no side is not judged'); assert.equal(pure.unscoped.grn, 'Missed Right · the miss your plan warned about');
      assert.equal(pure.badDir, null); assert.equal(pure.nothing, null); assert.equal(pure.noPlan, null); assert.equal(pure.notDone, null);
      assert.equal(pure.practice, null, 'not on the practice green'); assert.equal(pure.drill, null, 'not when the hole did not start on the tee');
      // A real finish: two strokes on the card (tee shot, a miss to the right from 150 yd, a chip on), then real putts by touch until the game ends the hole.
      const plan = await f.evaluate(() => { const g = LinksElevation.current(); return LinksHost.plan(g.course.id, (g.hole.seeded || g.hole).n); });
      await f.evaluate(() => {
        const g = LinksElevation.current(), pin = g.hole.pin, tee = g.hole.tee, d = Math.hypot(pin[0] - tee[0], pin[1] - tee[1]), u = [(pin[0] - tee[0]) / d, (pin[1] - tee[1]) / d], r = [u[1], -u[0]];
        const from = [pin[0] - u[0] * 150, pin[1] - u[1] * 150], miss = [pin[0] + r[0] * 14 + u[0], pin[1] + r[1] * 14 + u[1]], on = [pin[0] - u[0] * 1.2, pin[1] - u[1] * 1.2];
        const s = g.s, T = (club, fr, toPin, lie, n) => ({number: n, kind: 'shot', club, from: fr, toPin, distance: 1, lie, penalty: 0, holed: false});
        // A hole of 250 yd or less: the tee shot is the shot at the green.
        if (d <= 250) { s.shots = [T('Dr', 'tee', d, 'rough', 1), T('SW', 'rough', 14, 'green', 2)]; s.history = [tee.slice(), miss, on]; s.strokes = 2; }
        else { s.shots = [T('Dr', 'tee', d, 'fairway', 1), T('8i', 'fairway', 150, 'rough', 2), T('SW', 'rough', 14, 'green', 3)]; s.history = [tee.slice(), from, miss, on]; s.strokes = 3; }
        s.ball = on.slice(); s.lie = 'green'; g._setup(); LinksPlanCard.update();
      });
      assert.equal(await f.evaluate(() => LinksPlanCard.state().shown), false, 'no plan card while putting at ' + tag);
      const el = s => frame.locator(s);
      for (let i = 0; i < 8 && await el('#holeStats').isHidden(); i++) {
        const pct = (await el('#target').textContent()).match(/(\d+)%/), power = pct ? Number(pct[1]) / 100 : 1;
        const [x, y, pull, rise] = await el('#field').evaluate(async c => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return [c.dataset.ballX, c.dataset.ballY, c.dataset.pull, c.dataset.rise].map(Number); });
        const box = await el('#field').boundingBox(), fb = await p.locator('#lk-window iframe').boundingBox();
        void fb;
        for (const [k, dd] of [0, power / 2, power, power / 2, 0, -0.6 * rise / pull].entries())
          await session.send('Input.dispatchTouchEvent', {type: k ? 'touchMove' : 'touchStart', touchPoints: [{x: box.x + x, y: box.y + y + pull * dd, id: 1}]});
        await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
        await p.waitForTimeout(1500);
      }
      assert.ok(await el('#holeStats').isVisible(), 'hole finished by real putts at ' + tag);
      await frame.locator('#planCard').waitFor({state: 'visible'});
      const got = await f.evaluate(() => {
        const c = document.getElementById('planCard'), r = c.getBoundingClientRect(), row = k => c.querySelector('[data-row="' + k + '"]')?.textContent || '';
        const live = n => { const q = n.getBoundingClientRect(), cs = getComputedStyle(n); return q.width && q.height && cs.visibility !== 'hidden' && cs.display !== 'none' && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; };
        const hit = [...document.querySelectorAll('#app button,#holeStats,#report')].filter(n => !c.contains(n) && live(n)).map(n => n.id || n.textContent.trim().slice(0, 20));
        const t0 = performance.now(); for (let n = 0; n < 30; n++) LinksPlanCard.update(); const ms = (performance.now() - t0) / 30;
        return {text: c.textContent, tee: row('tee') || '', grn: row('grn') || '', avoid: [...c.querySelectorAll('[data-row]')].map(n => n.textContent), label: c.getAttribute('aria-label'), hit, ms,
          inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, w: r.width, h: r.height, clipX: c.scrollWidth - c.clientWidth,
          fs: Math.min(...[...c.querySelectorAll('span,div')].map(n => parseFloat(getComputedStyle(n).fontSize))), over: document.documentElement.scrollWidth - innerWidth,
          strokes: LinksElevation.current().s.strokes, statsText: document.getElementById('holeStats').textContent};
      });
      assert.ok(got.text.startsWith('YOUR PLAN · HOLE ' + gh.n + 'HOW IT WENT'), 'heading at ' + tag + ': ' + got.text);
      const all = got.avoid.join(' | ');
      const wantG = gh.avoidDir === 'R' ? 'GREEN Missed Right · the miss your plan warned about' : 'GREEN Missed Right · plan warned ' + WORD[gh.avoidDir];
      assert.ok(all.includes(wantG), 'green line at ' + tag + ': ' + all);
      if ((plan.ids || []).length) assert.ok(all.includes(plan.ids.includes('Dr') ? 'TEE CLUB Dr ✓ the plan club' : 'TEE CLUB Dr · plan: '), 'tee club line at ' + tag + ': ' + all);
      else assert.ok(!/TEE CLUB/.test(all), 'no club line where the plan names no club');
      assert.match(got.label, new RegExp('^Your plan for hole ' + gh.n + ', how it went\\. '));
      assert.ok(got.inside && got.clipX <= 0 && got.fs >= 11 && got.over <= 0, 'card fits at ' + tag + ' ' + JSON.stringify(got));
      assert.deepEqual(got.hit, [], 'card covers no button, the hole result or the stats at ' + tag);
      assert.match(got.statsText, /Strokes/, 'the game\'s own summary is untouched');
      assert.equal(await p.evaluate(() => localStorage.getItem('caddiehq_v1') || ''), golf0, 'golf state unchanged at ' + tag);
      assert.deepEqual(errors, [], 'no page errors at ' + tag);
      void keysOf;
      out.views.push({view: tag, card: Math.round(got.w) + 'x' + Math.round(got.h), updateMs: +got.ms.toFixed(3), rows: got.avoid, strokes: got.strokes});
      if (process.env.SHOT && (width === 390 || width === 320 || width === 466)) await p.screenshot({path: path.join(process.env.SHOT, 'after-' + tag + '.png')});
      await ctx.close();
    }
    console.log(JSON.stringify(out));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
