'use strict';
// Real taps in the mounted game. The only injected conditions are the Duo
// segment bounds, repeatable shot dispersion, and two missed input events.
const assert = require('node:assert/strict');
const {server, chromium, ready, state} = require('./course-prep-browser.cjs');
const {playGranite} = require('./links-home.cjs');

async function draw(frame, session, fraction) {
  const field = frame.locator('#field');
  const {x, y, back, finish} = await field.evaluate(async (canvas, fraction) => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const {ballX, ballY, pull, rise} = canvas.dataset;
    return {x: Number(ballX), y: Number(ballY), back: Number(pull) * fraction, finish: -0.6 * Number(rise)};
  }, fraction);
  const box = await field.boundingBox();
  assert.ok(x > 0 && x < box.width && back >= 14 && y + back < box.height);
  const touch = (type, dy) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: dy == null ? [] : [{x: box.x + x, y: box.y + y + dy, id: 1}]
  });
  await touch('touchStart', 0);
  for (const dy of [back / 2, back, back / 2, 0, finish]) await touch('touchMove', dy);
  assert.match(await frame.locator('#hint').textContent(), /Release/);
  await touch('touchEnd');
  await frame.locator('#replay').waitFor();
}

async function nextTee(frame, number) {
  const control = frame.locator('#swing');
  assert.equal(await control.textContent(), 'Next hole');
  if (number === 3) {
    // A tap immediately after the putt can send both pointer events but no
    // synthesized click. Reproduce that on any Chromium version. The second
    // transition exercises an unmodified tap after replay and resume.
    await control.evaluate(button => {
      window.addEventListener('click', event => {
        if (event.target === button) event.stopImmediatePropagation();
      }, {capture: true, once: true});
    });
  }
  await control.tap();
  await frame.locator('#holeNo').filter({hasText: new RegExp('^' + number + '$')}).waitFor();
  assert.match(await frame.locator('#place').textContent(), /Granite Links/);
  assert.match(await frame.locator('#score').textContent(), /Shot 1$/);
  assert.equal(await control.textContent(), 'Draw guide');
  for (const selector of ['#report', '#sheet', '#replay']) {
    assert.ok(await frame.locator(selector).isHidden(), selector);
  }
  assert.ok(await frame.locator('#undo').isDisabled());
}

async function exercise(page, origin) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(16000);
  const session = await page.context().newCDPSession(page);
  await page.addInitScript(() => {
    if (window === window.top) {
      Object.defineProperty(window, 'viewport', {configurable: true, value: {segments: [
        {left: 0, right: 463, top: 0, bottom: 670}, {left: 488, right: 951, top: 0, bottom: 670}
      ]}});
    }
  });
  await page.goto(origin + '/?links');
  await ready(page);
  const frame = page.frameLocator('#lk-window iframe');
  const el = selector => frame.locator(selector);
  const tap = selector => el(selector).tap();
  const before = await state(page);
  await playGranite(frame, true);
  await tap('#course');
  await tap('[data-hole="2"]');
  assert.equal(await el('#holeNo').textContent(), '2');
  assert.equal(await el('#book').getAttribute('aria-pressed'), 'false');
  assert.ok(await el('html').evaluate(root => root.classList.contains('spanned')));
  await el('#swing').evaluate(button => {
    // Zero Gaussian scatter for the same approach, two short putts, and
    // counted tap-in. The game still computes each shot and scores the hole.
    Math.random = () => 0.25;
    // Simulate the original control not receiving the end of a touch when
    // it opens a dialog. The next touch, including its click, is unaffected.
    const drop = event => { if (event.target === button) event.stopImmediatePropagation(); };
    for (const type of ['pointerup', 'lostpointercapture']) {
      window.addEventListener(type, drop, {capture: true, once: true});
    }
  });
  await tap('#swing');
  await tap('#goPlay');
  await el('#sheet').waitFor({state: 'hidden'});
  for (const power of [1, 0.97, 0.3, 0.4, 1]) await draw(frame, session, power);
  assert.match(await el('#score').textContent(), /6 shots$/);
  assert.match(await el('#report').textContent(), /Double bogey.*6 strokes.*100% pace.*Square/);
  await nextTee(frame, 3);

  // The next tee fades in on a full-motion device. Measure its surface
  // after that transform and allow the hole to finish with or without a tap-in.
  await el('#stage').evaluate(stage => Promise.all(stage.getAnimations().map(a => a.finished)));
  for (let i = 0; i < 8 && await el('#swing').textContent() !== 'Next hole'; i++) {
    // The approach may land in rough or run through the green. Follow
    // the club's suggested power on a recovery rather than hitting full
    // wedges back and forth over the cup. Putts retain their normal pace.
    const target = await el('#target').textContent();
    const percent = target.match(/(\d+)%/);
    await draw(frame, session, percent ? Number(percent[1])/100 : 1);
  }
  const score = await el('#score').textContent();
  assert.match(score, /\d+ shots$/);
  // Reduced motion can finish the last putt inside the touch browser's
  // post-swipe click suppression window. Replay is a separate interaction.
  await page.waitForTimeout(450);
  await tap('#replay');
  await frame.getByRole('button', {name: 'Exit replay', exact: true}).tap();
  assert.equal(await el('#score').textContent(), score, 'replaying must not count another stroke');
  await tap('#holeReview');
  await el('#srList button').first().waitFor();
  assert.ok(await el('#srList button').count() >= 2);
  assert.equal(await el('#srFlight svg').count(),1);
  await el('#srList button').first().tap();
  assert.equal(await el('#srList button').first().getAttribute('aria-pressed'),'true');
  await tap('#close');
  assert.equal(await el('#score').textContent(), score, 'shot review never counts as a stroke');
  await tap('#lab');
  await tap('#linksMenu');
  await tap('#lhResume');
  assert.equal(await el('#score').textContent(), score, 'returning retains the completed hole');
  assert.equal(await el('#holeNo').textContent(), '3');
  await nextTee(frame, 4);
  await tap('#exitHQ');await tap('#lhExit');
  await page.locator('#lk-window').waitFor({state: 'detached'});
  assert.deepEqual(await state(page), before, 'Links play must not change saved golf data');
  assert.deepEqual(errors, []);
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({
    executablePath: process.env.CADDIE_CHROMIUM || '/tmp/chromium', args: ['--no-sandbox']
  });
  try {
    const page = await browser.newPage({viewport: {width: 951, height: 670},
      isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block'});
    await exercise(page, 'http://127.0.0.1:' + server.address().port);
    console.log('PASS Duo Full · interrupted Draw guide, Granite 2 → 3 → 4, replay and return');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
