'use strict';
// Compare like-for-like canvas frames, independent of the day's course or
// lighting. Exercise the real replay lens, flight clock and foreground art.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('./course-prep-browser.cjs');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CADDIE_CHROMIUM || undefined, args: ['--no-sandbox']
  });
  try {
    const page = await browser.newPage();
    await page.setContent('<canvas id="field" width="758" height="380"></canvas>');
    for (const name of ['engine', 'world', 'club', 'cinema', 'overlay']) {
      await page.addScriptTag({path: path.join(__dirname, '../links-v4', name + '.js')});
    }
    const results = await page.evaluate(() => {
      const g = new LinksEngine({id: 'approach', center: [0, 0],
        holes: [{n: 1, par: 3, path: [[0, 0], [.00074, 0]]}]});
      g.s.wind = {mph: 0, from: 0};
      g.s.weather = {ground: 'Normal', green: 'Firm', roll: 1};
      g.s.lie = 'fairway';
      g.club('56°');
      const shot = g.drawPreview({phase: 'through', start: 0, shape: 0, traj: 0, power: 1});
      const base = viewCamera(g, 'ball', shot, ang(shot.b, shot.land));
      const cv = document.getElementById('field'), c = cv.getContext('2d', {willReadFrequently: true});
      const w = cv.width, h = cv.height, total = Cinema.duration(shot);
      Math.random = () => { throw Error('Drawing an effect consumed randomness'); };
      const detail = g.lieDetail?.bind(g);
      function render(lie, when, reduced = false, depth, carry, currentDepth = depth) {
        c.clearRect(0, 0, w, h);
        const ms = when === 'land' ? total - 520 : when === 'launch' ? 178 : 0;
        // A stationary landing removes the physical bounce difference
        // between rough and sand, isolating the particle and lie layers.
        const a = {...shot, from: lie, lieLand: lie, lie, runOut: false, roll: 0, end: shot.land, lieDepth: depth};
        g.s.lie = lie;
        g.lieDetail = currentDepth == null ? detail : () => ({depth: currentDepth});
        const v = Cinema.frame(a, base, ms, total, 'director');
        // Keep the lens and flight clock fixed when comparing strike energy.
        if (carry != null) a.carry = carry;
        const flags = {reduced, hide: true, time: ms, power: 1};
        if (ms) Object.assign(flags, {shot: a, elapsed: ms, progress: v.f});
        overlay(c, lens(w, h, v.cam), g, a, 'ball', flags, {});
        return new Uint32Array(c.getImageData(0, 0, w, h).data.buffer);
      }
      const diff = (a, b) => a.reduce((n, p, i) => n + (p !== b[i]), 0);
      const effects = [];
      for (const when of ['address', 'launch', 'land']) {
        const sand = render('bunker', when), grass = render('rough', when);
        effects.push({
          when, changed: diff(sand, grass),
          replay: diff(sand, render('bunker', when)),
          reduced: diff(render('bunker', when, true), render('rough', when, true))
        });
      }
      const fairway = render('fairway', 'address');
      const address = [.04, .21, .46, .96].map(depth => {
        const rough = render('rough', 'address', false, depth);
        // Turf can overlap the lower edge, but must never cover the centre
        // of the ball or form a conspicuous ring far out on the course.
        const [x, y] = lens(w, h, base).proj(shot.b), r = h * .024;
        rough.forEach((pixel, i) => {
          if (pixel === fairway[i]) return;
          const dx = (i % w - x) / r, dy = (Math.floor(i / w) - y) / r;
          if (Math.abs(dx) > 8 || Math.abs(dy) > 3 || Math.hypot(dx, dy + 1) < .32)
            throw Error('Turf exceeds the contact area at ' + depth);
        });
        return diff(rough, fairway);
      });
      const strikes = ['rough', 'bunker'].map(lie => [6, 100].map(carry =>
        diff(render(lie, 'launch', false, .9, carry), render('fairway', 'launch', false, .9, carry))
      ));
      const replay = (then, now) => render('rough', 'launch', false, then, 95, now);
      for (const depth of [undefined, .91]) {
        if (diff(replay(depth, .04), replay(depth, .91))) throw Error('Current lie changed the replay');
      }
      if (!diff(replay(.04, .4), replay(.91, .4))) throw Error('Recorded depth missing from the strike');
      window.LinksHinge = {left: 368, right: 390};
      const forward = [];
      for (const mode of ['director', 'chase']) {
        let start;
        for (let i = 1; i <= 100; i++) {
          const v = Cinema.frame(shot, base, total * i / 100, total, mode);
          if (v.f < 1) continue;
          const [x, y] = lens(w, h, v.cam).proj(...Cinema.flightPoint(shot, v.f));
          if (x < 398 || x > w - 8 || y < 8 || y > h - 8) throw Error(mode + ' lost the ball');
          if (!start) start = y;
          if (i === 100) forward.push(start - y);
        }
      }
      return {effects, address, strikes, forward, runOut: shot.runOut};
    });
    for (const {when, changed, reduced, replay} of results.effects) {
      assert.ok(changed > 100, when + ' must distinguish grass and sand');
      assert.equal(replay, 0, when + ' must be deterministic');
      if (when !== 'address') assert.equal(reduced, 0, 'reduced motion disables ' + when + ' particles');
    }
    assert.ok(results.address.every((n, i, a) => !i || n > a[i - 1]), 'turf detail should increase with depth');
    for (const [chip, full] of results.strikes)
      assert.ok(full > chip, 'a full strike should displace more material than a chip');
    assert.equal(results.runOut, true);
    assert.ok(results.forward.length === 2 && results.forward.every(v => v > 10));
    console.log('PASS surface textures, strike, landing, replay, reduced motion and firm roll on a split field');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
