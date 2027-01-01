'use strict';
// LAB browser check · "play my plan" on Links home (L3 step 3). Display only.
// 1. The course picker marks each course his standing round prep plan describes, keeps its order,
//    and a "Your plans" chip narrows the list to those courses.
// 2. The mark agrees with what the app hands the game for every hole of every course.
// 3. Choosing a planned course says so under the Play button; an unplanned one says nothing.
// 4. Nothing is stored, nothing scrolls sideways, no page errors.
const assert = require('node:assert/strict'), path = require('node:path');
const base = path.join(__dirname, '..');
const {server, chromium, ready} = require(path.join(base, 'tests/course-prep-browser.cjs'));
const VIEWS = [[390, 844], [320, 690], [466, 677], [960, 676], [1280, 800]];
const golf = p => p.evaluate(() => Object.fromEntries(Object.keys(localStorage)
  .filter(k => !/^(chqlinks:|links:)/.test(k) && k !== 'caddiehq_course_downloads_v1').sort().map(k => [k, localStorage.getItem(k)])));
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({executablePath: process.env.CADDIE_CHROMIUM || undefined, args: ['--no-sandbox']});
  const out = [];
  try {
    for (const [width, height] of VIEWS) {
      const errors = [];
      const ctx = await browser.newContext({viewport: {width, height}, serviceWorkers: 'block'});
      const p = await ctx.newPage();
      p.on('pageerror', e => errors.push(String(e)));
      p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
      await p.goto(origin + '?links'); await ready(p);
      const frame = p.frameLocator('#lk-window iframe');
      await frame.locator('#linksHome').waitFor();
      const before = await golf(p);
      assert.equal(await frame.locator('#lhPlan').isVisible(), false, 'no plan line before a course is chosen');
      await frame.locator('#lhCourse').click();
      await frame.locator('#lhResults button').first().waitFor();
      // What the app itself hands the game, hole by hole (the same call the tee card makes).
      const rows = await frame.locator('#lhResults').evaluate(box => [...box.querySelectorAll('button')].map(b => {
        const c = window.COURSES?.[Number(b.dataset.index)], em = b.querySelector('small em');
        const r = b.getBoundingClientRect(), e = em?.getBoundingClientRect();
        return {id: b.dataset.course, index: Number(b.dataset.index), name: b.querySelector('b').textContent, miles: b.dataset.miles ? Number(b.dataset.miles) : Infinity, plan: Number(b.dataset.plan || 0), tag: em?.textContent || '',
          small: b.querySelector('small').textContent, px: em ? parseFloat(getComputedStyle(em).fontSize) : null,
          inside: !em || (e.left >= r.left - 1 && e.right <= r.right + 1 && e.width > 0), clip: b.scrollWidth > b.clientWidth + 1};
      }));
      const truth = await frame.locator('body').evaluate((_, ids) => ids.map(id => {
        const b = document.querySelector('#lhResults button[data-course="' + id + '"]');
        const holes = Number(/^(\d+) hole/.exec(b.querySelector('small').textContent)[1]);
        let k = 0, t0 = performance.now();
        for (let n = 1; n <= holes; n++) if (window.LinksHost.plan(id, n)) k++;
        return {id, holes, k, ms: performance.now() - t0};
      }), rows.map(r => r.id));
      const planned = rows.filter(r => r.plan);
      assert.ok(planned.length >= 1, 'the feed gives at least one mapped course a standing plan');
      for (const r of rows) {
        const t = truth.find(x => x.id === r.id);
        assert.equal(r.plan, t.k, r.id + ': the mark counts the holes the app has a plan for');
        if (r.plan) {
          assert.equal(r.tag, t.k >= t.holes ? 'Your plan' : 'Your plan · ' + t.k + ' of ' + t.holes + ' holes', r.id + ' tag');
          assert.ok(r.px >= 11 && r.inside && !r.clip, r.id + ': the tag is readable and inside its row at ' + width);
        } else assert.ok(!/plan/i.test(r.small), r.id + ': an unplanned course carries no mark');
      }
      // The list keeps the game's own order (nearest first, then by name): marks only, no reshuffle.
      const sorted = g => [...g].sort((x, y) => x.miles === y.miles ? x.name.localeCompare(y.name) : x.miles - y.miles).map(r => r.id);
      assert.deepEqual(rows.map(r => r.id), sorted(rows), 'picker order unchanged');
      assert.match(await frame.locator('#lhSummary').textContent(), new RegExp('^(All courses|Nearest first · Saved location) · ' + rows.length + '$'));
      // "Your plans" narrows the list to the planned courses, in the same order, and back.
      const chip = frame.locator('#lhPlans'), ids = () => frame.locator('#lhResults button[data-course]').evaluateAll(b => b.map(x => x.dataset.course));
      assert.equal(await chip.textContent(), 'Your plans · ' + planned.length);
      assert.equal(await chip.getAttribute('aria-pressed'), 'false');
      const cb = await chip.evaluate(e => { const r = e.getBoundingClientRect(), box = e.closest('.lhBrowse').getBoundingClientRect();
        return {h: r.height, in: r.left >= box.left && r.right <= box.right + 1, px: parseFloat(getComputedStyle(e).fontSize), clip: e.scrollWidth > e.clientWidth + 1}; });
      assert.ok(cb.h >= 44 && cb.in && cb.px >= 11 && !cb.clip, 'chip is a full tap target inside the picker at ' + width + ' ' + JSON.stringify(cb));
      await chip.click();
      assert.equal(await chip.getAttribute('aria-pressed'), 'true');
      assert.deepEqual(await ids(), planned.map(r => r.id), 'only planned courses, same order');
      assert.match(await frame.locator('#lhSummary').textContent(), new RegExp(' · ' + planned.length + '$'));
      const bareOne = rows.find(r => !r.plan);
      if (bareOne) {
        await frame.locator('#lhSearch').fill(bareOne.name);
        assert.deepEqual(await ids(), []);
        assert.match(await frame.locator('#lhResults p').textContent(), /No planned course matches/);
        await frame.locator('#lhSearch').fill('');
      }
      await chip.click();
      assert.deepEqual(await ids(), rows.map(r => r.id), 'chip off shows every course again');
      await chip.click();
      // The home screen asks once a course; that pass must stay short (the hole-by-hole pass above is the slow way).
      const ms = await frame.locator('body').evaluate((_, list) => { const t0 = performance.now();
        for (const c of list) window.LinksHost.planned(c.id, Array.from({length: c.holes}, (x, i) => i + 1)); return performance.now() - t0; }, truth);
      assert.ok(ms < 120, 'course-level plan pass took ' + ms.toFixed(1) + ' ms');
      // Choose a planned course: the home page says so, inside the screen.
      const want = planned[0], t = truth.find(x => x.id === want.id);
      await frame.locator('#lhResults button[data-course="' + want.id + '"]').click();
      const line = frame.locator('#lhPlan');
      await line.waitFor();
      assert.equal(await line.textContent(), 'Your round prep plan covers ' + (t.k >= t.holes ? 'all ' + t.k : t.k + ' of ' + t.holes) + ' holes. It shows on each tee.');
      const box = await line.evaluate(e => { const r = e.getBoundingClientRect(), play = document.querySelector('#lhPlay').getBoundingClientRect();
        return {l: r.left, r: r.right, w: innerWidth, px: parseFloat(getComputedStyle(e).fontSize), over: r.top < play.bottom - 1 && r.bottom > play.top + 1 && r.left < play.right && r.right > play.left,
          side: document.documentElement.scrollWidth <= innerWidth + 1, clip: e.scrollWidth > e.clientWidth + 1} });
      assert.ok(box.l >= 0 && box.r <= box.w + 1 && box.px >= 11 && !box.over && box.side && !box.clip, 'plan line fits at ' + width + ' ' + JSON.stringify(box));
      assert.ok(await frame.locator('#lhPlay').isVisible());
      if (process.env.LAB_SHOTS) await p.screenshot({path: path.join(process.env.LAB_SHOTS, 'planline-' + width + '.png')});
      // An unplanned course clears it.
      const bare = bareOne;
      if (bare) {
        await frame.locator('#lhCourse').click();
        assert.equal(await chip.getAttribute('aria-pressed'), 'false', 'the picker reopens showing every course');
        await frame.locator('#lhResults button[data-course="' + bare.id + '"]').click();
        assert.equal(await line.isVisible(), false, 'no plan line on an unplanned course');
      }
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'host page fits');
      assert.deepEqual(await golf(p), before, 'golf state unchanged');
      assert.deepEqual(errors, [], 'no page errors at ' + width);
      out.push(width + 'x' + height + ': ' + planned.length + ' of ' + rows.length + ' courses planned (' + planned.map(r => r.id + ' ' + r.plan).join(', ') + '), home plan pass ' + ms.toFixed(1) + ' ms');
      if (process.env.LAB_SHOTS) { await frame.locator('#lhCourse').click(); await chip.click(); await p.screenshot({path: path.join(process.env.LAB_SHOTS, 'planhome-' + width + '.png')}); }
      await ctx.close();
    }
    console.log(out.join('\n'));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
