'use strict';
// Sterling Farms 3. The near lip obscured a 31-yard bunker recovery,
// so a ball in sand appeared on the grass in front of the trap.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('./course-prep-browser.cjs');
const pack = require('../data/course-prep/packs/sterling-farms.json');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CADDIE_CHROMIUM || undefined, args: ['--no-sandbox']
  });
  try {
    const page = await browser.newPage();
    await page.setContent('<canvas id="field" width="662" height="378"></canvas>');
    for (const name of ['engine', 'sky', 'trees', 'world', 'weather']) {
      await page.addScriptTag({path: path.join(__dirname, '../links-v4', name + '.js')});
    }
    const stats = await page.evaluate(course => {
      const g = new LinksEngine(course, 3), world = new World(g);
      const canvas = document.getElementById('field'), w = canvas.width, h = canvas.height;
      const ctx = canvas.getContext('2d', {willReadFrequently: true});
      const results = {rays: 0, frames: 0, errors: []};
      Weather.apply(g, 'calm');
      // Local yards. Also render the full terrain under the ball at the
      // reconstructed 31-yard lie and four more on the floor and banks.
      const renders = new Set(['498.5,294', '500,288', '501,291', '499,297.5', '496,295.5']);
      for (let x = 495.5; x <= 506; x += .5) for (let y = 285; y <= 299; y += .5) {
        const ball = [x, y];
        if (g.lie(ball) !== 'bunker') continue;
        g.s.ball = ball;
        g.s.lie = 'bunker';
        g._setup();
        const shot = g.preview(.69), render = renders.has(ball.join(','));
        for (const high of [false, true]) {
          const camera = viewCamera(g, 'ball', shot, ang(ball, g.hole.pin), high);
          const view = render ? world.paint(ctx, w, h, camera) : lens(w, h, camera, world.mat);
          const cx = w / 2, cy = h * camera.focus, hit = view.world(cx, cy);
          results.rays++;
          if (!hit || g.lie(hit) !== 'bunker' || !(D(hit, ball) < .05)) {
            results.errors.push({ball, high, hit, surface: hit && g.lie(hit)});
          }
          if (!render) continue;
          // Sand is warm and grass is green. Check the patch before the
          // ball and club are drawn without tying the test to exact RGB.
          const pixels = ctx.getImageData(cx - 2, Math.round(cy) - 2, 5, 5).data;
          let warmth = 0;
          for (let i = 0; i < pixels.length; i += 4) warmth += pixels[i] - pixels[i + 1];
          if (warmth <= 0) results.errors.push({ball, high, warmth});
          results.frames++;
        }
      }
      return results;
    }, pack);
    assert.equal(stats.rays, 830, '415 mapped bunker lies in both address cameras');
    assert.equal(stats.frames, 10, 'five rendered samples per camera');
    assert.equal(stats.errors.length, 0, JSON.stringify(stats.errors.slice(0, 3)));
    console.log('PASS Sterling Farms 3, 830 bunker sightlines and 10 rendered lies');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
