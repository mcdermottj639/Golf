'use strict';
// Exercise both control positions and a real touch swing from the current launcher.
const assert = require('node:assert/strict');
const path = require('node:path');
const { server, chromium, ready, state } = require('./course-prep-browser.cjs');
const out = process.env.LINKS_QA;

async function checkControls(page, leftHanded) {
  const layout = await page.evaluate(() => {
    const canvas = document.querySelector('#lk-cv3').getBoundingClientRect();
    const [x, y] = CaddieLinks.debug().ball;
    // Leave room for the club head immediately to the right of the tee ball.
    const contact = {left: canvas.left+x-10, right: canvas.left+x+28,
                     top: canvas.top+y-12, bottom: canvas.top+y+12};
    const overlaps = (a,b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const controls = ['plan', 'camtog', 'landing'].map(id => document.getElementById('lk-'+id));
    const boxes = controls.map(el => el.getBoundingClientRect());
    const [plan, map] = boxes;
    const mirrored = document.querySelector('#lk-root').classList.contains('lk-left-handed');
    const edge = mirrored ? 'right' : 'left';
    return {
      leftHanded: mirrored,
      clear: boxes.every(box => !overlaps(box, contact)),
      separate: boxes.every((box, i) => boxes.slice(i+1).every(other => !overlaps(box, other))),
      tappable: boxes.every((box, i) =>
        controls[i].contains(document.elementFromPoint(box.x+box.width/2, box.y+box.height/2))),
      compact: innerWidth > 450 || (plan.top >= map.bottom && plan.height >= 44 && map.height >= 44 &&
        Math.abs(plan[edge]-map[edge]) < 1),
      fits: document.documentElement.scrollWidth <= innerWidth
    };
  });
  assert.deepEqual(layout, {leftHanded, clear:true, separate:true, tappable:true, compact:true, fits:true});
}

async function check(browser, origin, width, height) {
  const ctx = await browser.newContext({
    viewport: {width, height}, hasTouch: true, isMobile: true, serviceWorkers: 'block'
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  const faults = [];
  p.on('pageerror', e => faults.push(e.message));
  p.on('console', msg => {
    if (msg.type() === 'error') faults.push(msg.text());
  });
  await p.goto(origin);
  await ready(p);
  const before = await state(p);
  await p.locator('[data-action="open-links"]').first().tap();
  const frame = p.frameLocator('#lk-window iframe');
  await require('./links-home.cjs').playGranite(frame, true);
  await frame.locator('#lab').tap();
  await frame.locator('#classic').tap();
  await p.locator('#lk-courses .cpick').first().waitFor();
  const playable = await p.evaluate(() => CADDIE_PREP_COURSES.filter(c => c?.holes?.length).length);
  assert.equal(await p.locator('#lk-courses .cpick').count(), playable);
  await p.locator('#lk-courses [data-id="wianno"]').tap();
  await p.locator('#lk-modeseg [data-mode="dial"]').tap();
  await p.locator('#lk-lenseg [data-len="front"]').tap();
  await p.locator('#lk-start').tap();
  await p.waitForFunction(() => {
    const d = CaddieLinks.debug();
    return d?.phase === 'aim' && d.renderer === '3d' && d.scene?.triangles > 0;
  });
  const tee = await p.evaluate(() => CaddieLinks.debug());
  assert.equal(tee.mode, 'dial');
  assert.equal(tee.strokes, 0);
  assert.equal(tee.scene.stripe.width, 6);
  await checkControls(p, false);
  await p.locator('#lk-hand').tap();
  await checkControls(p, true);
  await p.locator('#lk-hand').tap();
  if (width === 320) {
    // An open scorecard can shrink the stage enough for Landing spot to steal map taps.
    await p.setViewportSize({width, height:524});
    await p.locator('#lk-score-toggle').tap();
    await p.locator('#lk-gcard').waitFor({state:'visible'});
    for (const left of [false, true]) {
      await checkControls(p, left);
      await p.locator('#lk-camtog').tap();
      assert.equal(await p.evaluate(() => CaddieLinks.debug().camMode), 'hole');
      await p.locator('#lk-camtog').tap();
      assert.equal(await p.evaluate(() => CaddieLinks.debug().camMode), 'shot');
      await p.locator('#lk-hand').tap();
    }
    await p.locator('#lk-score-toggle').tap();
    await p.setViewportSize({width, height});
  }
  await p.locator('#lk-plan').tap();
  await p.locator('#cp-hole-plan-dialog').waitFor({state:'visible'});
  assert.match(await p.locator('#cp-hole-plan-title').innerText(), /Hole 1\b/);
  await p.locator('[aria-label="Close hole plan"]').tap();
  await p.locator('#cp-hole-plan-dialog').waitFor({state:'detached'});
  assert.equal(await p.evaluate(() => CaddieLinks.debug().strokes), 0);
  const act = p.locator('#lk-act');
  const box = await act.boundingBox();
  const canTap = box && box.y >= 0 && box.y+box.height <= height && box.x >= 0 && box.x+box.width <= width;
  assert.ok(canTap, 'Strike is fully visible before scrolling');
  if (out) await p.screenshot({path: path.join(out,'dial-tee-'+width+'.png')});
  await act.tap();
  await p.waitForFunction(() => CaddieLinks.debug()?.phase === 'armed');
  await p.waitForTimeout(800);
  await act.tap();
  await p.waitForFunction(() => {
    const d = CaddieLinks.debug();
    return d.phase === 'flight' && d.anim?.kind === 'shot' && d.strokes === 1;
  }, null, {timeout:5000});
  await p.waitForFunction(() => CaddieLinks.debug()?.phase === 'aim');
  const next = await p.evaluate(() => CaddieLinks.debug());
  assert.equal(next.hole, tee.hole);
  assert.ok(next.strokes >= 1);
  assert.equal(next.anim, null);
  assert.equal(next.renderer, '3d');
  assert.deepEqual(next.scene.stripe, tee.scene.stripe);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (out) await p.screenshot({path: path.join(out,'dial-next-'+width+'.png')});
  await p.locator('#lk-quit').tap();
  await p.locator('[data-action="open-links"]').first().waitFor();
  assert.ok(JSON.stringify(await state(p)) === JSON.stringify(before), 'golf state preserved');
  assert.deepEqual(faults, []);
  console.log('PASS', width, height, 'Dial aim → armed → flight → aim, stripe preserved, golf state unchanged');
  await ctx.close();
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({
      headless:true, executablePath:process.env.CADDIE_CHROMIUM,
      args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
    });
    const origin = 'http://127.0.0.1:' + server.address().port + '/';
    for (const [w,h] of [[390,844],[320,690],[466,677],[960,676]]) await check(browser, origin, w,h);
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(e => {console.error(e); process.exitCode=1;});
