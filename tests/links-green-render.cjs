'use strict';
// Inspect real canvas pixels at recorded contact, independent of grass,
// lighting and device pixel ratio. Run with CADDIE_CHROMIUM when needed.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('./course-prep-browser.cjs');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CADDIE_CHROMIUM || undefined, args: ['--no-sandbox']
  });
  try {
    const page = await browser.newPage();
    await page.setContent('<canvas id="field"></canvas>');
    for (const name of ['engine', 'world', 'green']) {
      await page.addScriptTag({path: path.join(__dirname, '../links-v4', name + '.js')});
    }
    const results = await page.evaluate(() => {
      const g = new LinksEngine({id: 'cup', center: [0, 0],
        holes: [{n: 1, par: 3, path: [[0, 0], [.00074, 0]]}]});
      g.hole.slope = {bx: 0, by: 0, dome: 0};
      const cv = document.getElementById('field'), c = cv.getContext('2d', {willReadFrequently: true});
      const pin = g.hole.pin;
      const checks = [];
      for (const [w, h] of [[758, 380], [390, 650]]) for (const d of [.55, 5]) {
        cv.width = w; cv.height = h;
        g.s.ball = [pin[0], pin[1] - d]; g.s.lie = 'green'; g._setup();
        const a = g.preview(1);
        if (!a.holed || !(a.cupIndex > 0)) throw Error('Missing cup entry sample');
        let lip;
        for (let i = 1; i <= 400; i++) {
          const shot = g._putt(1.05, null, i * .02);
          if (shot.lip && !shot.holed) { lip = shot; break; }
        }
        if (!(lip?.lipIndex > 0)) throw Error('Missing lip sample');
        const L = lens(w, h, {at: a.b, a: 0, focus: .73, pitch: 1.32, size: Math.max(1.65, d * 2.05)});
        const [cx, cy] = L.proj(pin);
        Green.cup(c, L, g);
        const rim = c.getImageData(cx, cy, 36, 1).data;
        const radius = rim.findIndex((v, i) => i % 4 === 0 && v > 105) / 4;
        if (radius < 6) throw Error('Missing enamel rim');
        function frame(shot, i, reduced = false) {
          c.clearRect(0, 0, w, h);
          Green.roll(c, L, shot, {elapsed: 0, progress: i / (shot.path.length - 1), reduced});
          const {data} = c.getImageData(0, 0, w, h);
          let n = 0, x = 0, y = 0, hash = 0;
          for (let j = 0; j < data.length; j += 4) {
            if (!data[j + 3]) continue;
            hash = Math.imul(hash ^ data[j] ^ j, 16777619);
            if (data[j] < 105 || data[j + 3] < 90) continue;
            n++; x += (j / 4) % w + .5; y += Math.floor(j / 4 / w) + .5;
          }
          return {n, hash, x: x / n - cx, y: y / n - cy};
        }
        const entry = frame(a, a.cupIndex), inside = frame(a, a.cupIndex + 1);
        const gone = frame(a, a.path.length - 1);
        const around = Array.from({length: 5}, (_, j) => frame(lip, lip.lipIndex + j));
        const release = frame(lip, lip.path.length - 1);
        const replay = frame(lip, lip.lipIndex);
        // Same point, same heading, different distance travelled. The
        // surface markings should continue rolling after a reversal.
        const b = a.b, p = mid(b, pin, .32), q = mid(b, pin, .61);
        const turn = {...a, holed: false, path: [b, p, b, p, q, pin]};
        const spin = quiet => frame(turn, .5, quiet).hash !== frame(turn, 2.5, quiet).hash;
        checks.push({radius, entry, inside, gone, around, release, replay,
          rotating: spin(false), reduced: spin(true)});
      }
      return checks;
    });
    for (const {radius, entry, inside, gone, around, release, replay, rotating, reduced} of results) {
      assert.ok(entry.n > 15 && entry.y > radius * .42, 'the ball must reach the rim before dropping');
      assert.ok(inside.n > 6 && Math.hypot(inside.x, inside.y) < radius * .65, 'ball falls inside the liner');
      assert.equal(gone.hash, 0, 'no floating ball on a make');
      for (const p of around) {
        const dist = Math.hypot(p.x, p.y);
        assert.ok(p.n > 12 && dist > radius * .5 && dist < radius * 1.65, 'lip-out stays visible at the rim');
      }
      assert.ok(release.n > 12 && release.y < -radius, 'lip-out rolls clear');
      assert.deepEqual(replay, around[0], 'seeking to lip contact must reproduce the frame');
      assert.ok(rotating && !reduced, 'spin uses arc length and respects reduced motion');
    }
    console.log('PASS short and long cup entry, drop, lip-out, release, spin, replay and reduced motion');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
