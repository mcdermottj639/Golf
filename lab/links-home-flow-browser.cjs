'use strict';
// LAB browser check · Links home flows.
// 1. A mode tapped before a course is chosen starts once a course is picked.
// 2. The in-game arrow returns to Links home; only the home's button leaves for Caddie HQ.
// 3. The Links home tag shows the app's running build.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const base = path.join(__dirname, '..');
const {server, chromium, ready} = require(path.join(base, 'tests/course-prep-browser.cjs'));
const VIEWS = [[500, 720], [960, 676], [390, 844], [320, 690], [466, 677], [1280, 800]];
const BUILD = /const BUILD = '(v\d+)'/.exec(fs.readFileSync(path.join(base, 'app.js'), 'utf8'))[1];
const golf = p => p.evaluate(() => Object.fromEntries(Object.keys(localStorage)
  .filter(k => !/^(chqlinks:|links:)/.test(k) && k !== 'caddiehq_course_downloads_v1').sort().map(k => [k, localStorage.getItem(k)])));
// caddiehq_course_downloads_v1 is the offline map list (which course packs were opened), kept
// outside golf data by design; opening a course in Links adds to its recent list.
const same = (a, b, msg) => {
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);
  assert.deepEqual(keys, [], msg + ' · changed keys');
};
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({executablePath: process.env.CADDIE_CHROMIUM || undefined, args: ['--no-sandbox']});
  const out = [];
  try {
    for (const [width, height] of VIEWS) {
      const errors = [];
      const open = async () => {
        const ctx = await browser.newContext({viewport: {width, height}, serviceWorkers: 'block'});
        const p = await ctx.newPage();
        p.on('pageerror', e => errors.push(String(e)));
        p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
        await p.goto(origin + '?links'); await ready(p);
        const frame = p.frameLocator('#lk-window iframe');
        await frame.locator('#linksHome').waitFor();
        return {ctx, p, frame};
      };
      const fits = (p, frame, where) => Promise.all([
        p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        frame.locator('body').evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
      ]).then(r => assert.deepEqual(r, [true, true], where + ' fits the width'));
      const pick = frame => frame.locator('#lhResults button[data-course="granite-links"]').click();
      const playing = async frame => {
        await frame.locator('#linksHome').waitFor({state: 'hidden'});
        await frame.locator('#swing').waitFor();
      };
      const backHome = async (p, frame, where) => {
        if (await frame.locator('#sheet').evaluate(d => d.open)) await frame.locator('#close').click();
        assert.equal(await frame.locator('#exitHQ').getAttribute('aria-label'), 'Back to Links home');
        await frame.locator('#exitHQ').click();
        await frame.locator('#linksHome').waitFor();
        assert.ok(await frame.locator('#lhResume').isVisible(), where + ': the hole can be resumed from Links home');
        assert.equal(await p.locator('#lk-window').count(), 1, where + ': still inside Links');
      };

      // Clean profile: no saved course, no location.
      let {ctx, p, frame} = await open();
      const before = await golf(p);
      assert.ok('caddiehq_v1' in before);
      assert.match(await frame.locator('#lhCourse').textContent(), /choose a course/i);
      // 3 · the tag is the running build
      assert.equal(await frame.locator('#lhVersion').textContent(), BUILD, 'Links home tag is the app build');
      assert.equal(await p.locator('#buildTag').textContent(), BUILD);
      await fits(p, frame, 'Links home');

      // 1 · Putting practice from a clean profile
      await frame.locator('#linksHome button[data-action="practice"]').click();
      assert.match(await frame.locator('.lhPickerTitle h2').textContent(), /Putting practice/);
      await pick(frame); await playing(frame);
      await frame.locator('#lab').click();
      assert.equal(await frame.locator('#practiceGreen b').textContent(), 'Return to tee', 'putting practice is running');
      await fits(p, frame, 'Putting practice');
      // 2 · back to Links home from practice
      await backHome(p, frame, 'practice');

      // With a course chosen, each mode still opens directly, and the arrow returns home.
      await frame.locator('#linksHome button[data-action="trainer"]').click();
      await frame.locator('#pt-start').waitFor();
      await frame.locator('#pt-start').click();
      await frame.locator('#readMode').waitFor();
      assert.match(await frame.locator('#score').textContent(), /1\/9/, 'ladder is running');
      await backHome(p, frame, 'ladder');
      await frame.locator('#linksHome button[data-action="career"]').click();
      await frame.locator('#cr-nav0').waitFor();
      await backHome(p, frame, 'career');
      await frame.locator('#linksHome button[data-action="weather"]').click();
      await frame.locator('#sheet[open]').waitFor();
      assert.match(await frame.locator('#title').textContent(), /Conditions/i);
      await backHome(p, frame, 'conditions');
      await frame.locator('#lhPlay').click(); await playing(frame);
      await backHome(p, frame, 'round');
      // Leaving is the home's own button.
      await frame.locator('#lhExit').click();
      await p.locator('#lk-window').waitFor({state: 'detached'});
      assert.equal(await p.locator('#view').getAttribute('data-page'), 'home');
      same(await golf(p), before, 'saved golf data is byte-identical');
      await ctx.close();

      // Clean profile again: ladder, career and conditions each start after the course pick.
      for (const [action, sel] of [['trainer', '#pt-start'], ['career', '#cr-nav0'], ['weather', '#sheet[open]']]) {
        ({ctx, p, frame} = await open());
        await frame.locator('#linksHome button[data-action="' + action + '"]').click();
        await pick(frame);
        await frame.locator('#linksHome').waitFor({state: 'hidden'});
        await frame.locator(sel).waitFor();
        if (action === 'weather') assert.match(await frame.locator('#title').textContent(), /Conditions/i);
        await ctx.close();
      }

      // A cancelled picker forgets the mode; choosing a course afterwards only selects it.
      ({ctx, p, frame} = await open());
      await frame.locator('#linksHome button[data-action="career"]').click();
      await frame.locator('#lhCancel').click();
      await frame.locator('#lhCourse').click();
      assert.equal(await frame.locator('.lhPickerTitle h2').textContent(), 'Choose a course');
      await pick(frame);
      await p.waitForTimeout(1500);
      assert.ok(await frame.locator('#linksHome').isVisible(), 'no mode starts after a cancelled pick');
      assert.match(await frame.locator('#lhCourse').textContent(), /Granite Links/);
      // Play with no course still only asks for the course (the starting hole is chosen next).
      await ctx.close();
      ({ctx, p, frame} = await open());
      await frame.locator('#lhPlay').click();
      await pick(frame);
      await p.waitForTimeout(1500);
      assert.ok(await frame.locator('#linksHome').isVisible(), 'Play waits for the starting hole');
      await ctx.close();

      assert.deepEqual(errors, [], 'no page or console errors');
      out.push(width + 'x' + height);
    }
    console.log('PASS Links home flows · build tag ' + BUILD + ' · ' + out.join(' '));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); server.close(); process.exitCode = 1; });
