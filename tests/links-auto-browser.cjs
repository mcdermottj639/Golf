'use strict';
// Real touch input on the host and live canvas, with repeatable shot scatter.
const assert = require('node:assert/strict');
const {server, chromium, ready, state} = require('./course-prep-browser.cjs');
const {playGranite} = require('./links-home.cjs');

async function exercise(page, origin) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack || error.message));
  page.setDefaultTimeout(16000);
  const session = await page.context().newCDPSession(page);
  await page.goto(origin + '/?links');
  await ready(page);
  const before = await state(page);
  const frame = page.frameLocator('#lk-window iframe');
  const el = selector => frame.locator(selector);
  const tap = selector => el(selector).tap();
  const hole = n => el('#holeNo').filter({hasText:new RegExp('^' + n + '$')}).waitFor();
  const stay = el('#stayHole');
  async function choose(n) {
    await tap('#course');
    await tap('[data-hole="' + n + '"]');
    await hole(n);
  }
  async function draw(power) {
    const field = el('#field');
    const [x, y, pull, rise] = await field.evaluate(async c => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return [c.dataset.ballX, c.dataset.ballY, c.dataset.pull, c.dataset.rise].map(Number);
    });
    const box = await field.boundingBox();
    for (const [i, d] of [0, power / 2, power, power / 2, 0, -0.6 * rise / pull].entries()) {
      await session.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{x: box.x + x, y: box.y + y + pull * d, id: 1}]
      });
    }
    assert.match(await el('#hint').textContent(), /Release/);
    await session.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    await el('#replay').waitFor();
  }
  async function finish() {
    for (let i = 0; i < 9 && await el('#holeStats').isHidden(); i++) {
      const target = await el('#target').textContent();
      const percent = target.match(/(\d+)%/);
      await draw(percent ? Number(percent[1]) / 100 : 1);
    }
    assert.ok(await el('#holeStats').isVisible(), 'hole finished');
    await page.waitForTimeout(450); // separate taps from the final swipe in reduced motion
  }
  async function sixOnTwo() {
    await choose(2);
    for (const power of [1, 0.97, 0.3, 0.4, 1]) await draw(power);
    assert.match(await el('#score').textContent(), /6 shots$/);
    assert.equal(await el('#swing').textContent(), 'Next hole');
  }
  await playGranite(frame, true);
  await el('#field').evaluate(() => { Math.random = () => 0.25; });
  await tap('#lab');
  assert.ok(await el('#autoHoles').isChecked(), 'auto advance starts on');
  await tap('#close');
  await sixOnTwo();
  assert.ok(await stay.isVisible());
  const started = Date.now();
  await hole(3);
  assert.ok(Date.now() - started >= 4000, 'give time to review the score');
  assert.ok(await stay.isHidden());
  assert.match(await el('#score').textContent(), /Shot 1$/);

  await finish();
  await stay.tap();
  assert.ok(await stay.isHidden());
  await tap('#replay');
  await frame.getByRole('button', {name:'Exit replay', exact:true}).tap();
  assert.ok(await stay.isHidden(), 'replay does not rearm auto advance');
  await page.waitForTimeout(5300);
  assert.equal(await el('#holeNo').textContent(), '3', 'Stay survives the original deadline');
  await tap('#swing');
  await hole(4);

  await tap('#lab');
  await tap('[data-length="5"]');
  await finish();
  assert.equal(await el('#swing').textContent(), 'New putt');
  assert.ok(await stay.isHidden(), 'practice stays on the same green');
  await choose(27);
  // Play down the closing par five with the suggested clubs.
  for (const power of [1, 0.96, 0.2]) await draw(power);
  await finish();
  assert.ok(await stay.isHidden(), 'course end must not wrap automatically');
  await tap('#lab');
  await el('#autoHoles').uncheck();
  assert.equal(await el('#autoHoles').evaluate(() => localStorage.getItem('links:auto-holes')), 'off');
  await tap('#close');
  await sixOnTwo();
  assert.ok(await stay.isHidden(), 'disabling auto advance keeps manual play');
  await page.waitForTimeout(5300);
  assert.equal(await el('#holeNo').textContent(), '2', 'opt-out persists past the deadline');
  assert.equal(await el('#swing').textContent(), 'Next hole');
  await tap('#exitHQ');await tap('#lhExit');
  await page.locator('#lk-window').waitFor({state:'detached'});
  assert.deepEqual(await state(page), before);
  assert.deepEqual(errors, []);
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({
    executablePath: process.env.CADDIE_CHROMIUM || '/tmp/chromium', args: ['--no-sandbox']
  });
  try {
    const page = await browser.newPage({viewport:{width:726, height:512}, isMobile:true,
      hasTouch:true, reducedMotion:'reduce', serviceWorkers:'block'});
    await exercise(page, 'http://127.0.0.1:' + server.address().port);
    console.log('PASS automatic next tee, Stay, replay, practice, course end, opt-out and scoring isolation');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
