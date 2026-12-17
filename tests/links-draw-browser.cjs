'use strict';
// Start in the real Caddie shell with an isolated profile. Chromium sends
// touch sequences to the rendered ball without calling the shot engine.
const assert = require('node:assert/strict');
const {server, chromium, state, ready} = require('./course-prep-browser.cjs');
const {playGranite, noLocation} = require('./links-home.cjs');

async function checkDraw(frame) {
  assert.equal(await frame.locator('#swingMode span').textContent(), 'Draw');
  assert.equal(await frame.locator('#swing').textContent(), 'Draw guide');
  assert.ok(await frame.locator('#swingMode').isEnabled());
  assert.ok(await frame.locator('#meter').isHidden());
}

async function checkPractice(frame, session, putting) {
  const score = await frame.locator('#score').textContent();
  const distance = await frame.locator('#toPin').textContent();
  await frame.locator('#swing').tap();
  const pad = frame.locator('#drawPractice');
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.boundingBox();
  const x = box.x + box.width * 0.45;
  const y = box.y + box.height * 0.4;
  async function tryLine(dx, dy, spin = false) {
    const points = [[0, 0], [0, 35], [0, 70], [0, 35], [0, 0], [dx, dy]];
    if (spin) points.push([dx, dy + 28]);
    for (const [i, [offset, height]] of points.entries()) {
      await session.send('Input.dispatchTouchEvent', {
        type: i === 0 ? 'touchStart' : 'touchMove',
        touchPoints: [{x: x + offset, y: y + height, id: 1}]
      });
    }
    await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    return frame.locator('#drawFeedback').textContent();
  }
  assert.match(await tryLine(0, -35), putting ? /\d+% · Square/ : /\d+% · Stock straight · Square/);
  if (!putting) {
    assert.match(await tryLine(-24, -35), /Stock draw/);
    assert.match(await tryLine(24, -35), /Stock cut/);
    assert.match(await tryLine(0, -4), /Low straight/);
    assert.match(await tryLine(0, -90, true), /High straight · Spin · Square/);
  }
  await frame.locator('#goPlay').click();
  await frame.locator('#sheet').waitFor({state: 'hidden'});
  await checkDraw(frame);
  assert.equal(await frame.locator('#score').textContent(), score);
  assert.equal(await frame.locator('#toPin').textContent(), distance);
  assert.ok(await frame.locator('#replay').isHidden(), 'the practice pad never launches a ball');
  assert.ok(await frame.locator('#undo').isDisabled());
}

async function stroke(frame, session, kind) {
  const field = frame.locator('#field');
  const {x, y, pull} = await field.evaluate(async canvas => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const {ballX, ballY, pull} = canvas.dataset;
    return {x: Number(ballX), y: Number(ballY), pull: Number(pull)};
  });
  const box = await field.boundingBox();
  assert.ok(x > 0 && x < box.width && y > 0 && y < box.height && pull > 14,
    'Draw starts on a visible ball with enough room to pull');
  const putting = await frame.locator('#readMode').isVisible();
  // Carry the tee hazard on Granite 27. Shorten the putt to verify the leave.
  const back = Math.round(pull * (putting ? 0.68 : 0.95));
  assert.ok(y + back < box.height, 'the backswing stays in the play area');
  const send = (type, dx, dy) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: dx == null ? [] : [{x: box.x + x + dx, y: box.y + y + dy, id: 1}]
  });
  await send('touchStart', 0, 0);
  await send('touchMove', 0, back / 2);
  await send('touchMove', 0, back);
  assert.ok(await frame.locator('#swingMode').isDisabled(), 'draw was captured');
  assert.match(await frame.locator('#hint').textContent(), /\d+% (power|pace)/);
  if (kind === 'cancel') return send('touchCancel');
  if (kind === 'sideways') {
    await send('touchMove', 55, back);
  } else if (kind === 'through') {
    await send('touchMove', 0, back / 2);
    await send('touchMove', 0, 0);
    await send('touchMove', 0, -pull * 0.4);
    assert.match(await frame.locator('#hint').textContent(), putting ? /Square/ : /Stock straight/);
  }
  await send('touchEnd');
}

async function checkStroke(frame, session, putting) {
  await checkDraw(frame);
  const score = await frame.locator('#score').textContent();
  const distance = await frame.locator('#toPin').textContent();
  assert.match(score, putting ? /Putting practice/ : /Shot 1/);
  await checkPractice(frame, session, putting);
  for (const kind of ['cancel', 'back only', 'sideways']) {
    await stroke(frame, session, kind);
    await checkDraw(frame);
    assert.equal(await frame.locator('#score').textContent(), score, kind);
    assert.equal(await frame.locator('#toPin').textContent(), distance, kind);
    assert.ok(await frame.locator('#replay').isHidden(), kind + ' made no shot');
    assert.ok(await frame.locator('#undo').isDisabled(), kind + ' left no undo history');
  }
  await stroke(frame, session, 'through');
  await frame.locator('#replay').waitFor();
  assert.notEqual(await frame.locator('#toPin').textContent(), distance, 'the ball moved');
  if (!putting) assert.match(await frame.locator('#score').textContent(), /Shot 2/);
  await frame.locator('#lab').tap();
  const history = await frame.locator('#inside').textContent();
  assert.match(history, putting ? /Putt · Draw · / : /Draw · /);
  await frame.locator('#close').tap();
  await frame.locator('#undo').tap();
  assert.equal(await frame.locator('#toPin').textContent(), distance, 'retry returned to the same lie');
  await checkDraw(frame);
}

async function switchStyle(frame, style, label) {
  await frame.locator('#swingMode').tap();
  await frame.locator('[data-style="' + style + '"]').tap();
  assert.equal(await frame.locator('#swing').textContent(), label);
}

async function testSize(browser, origin, width, height) {
  const context = await browser.newContext({
    viewport: {width, height}, hasTouch: true, isMobile: true, serviceWorkers: 'block'
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(16000);
    const session = await context.newCDPSession(page);
    await page.goto(origin + '/?links');
    await ready(page);
    const frame = page.frameLocator('#lk-window iframe');
    const tap = selector => frame.locator(selector).tap();
    await noLocation(frame);
    const before = await state(page);
    await tap('[data-action="guide"]');
    assert.equal(await frame.locator('#padShot').getAttribute('aria-pressed'), 'true');
    await tap('#padPutting');
    assert.equal(await frame.locator('#padPutting').getAttribute('aria-pressed'), 'true');
    await tap('#goPlay');
    await noLocation(frame);
    await playGranite(frame, true);
    await frame.locator('#swing').waitFor();
    assert.equal(await frame.locator('#book').getAttribute('aria-pressed'), 'false');
    await checkStroke(frame, session, false);
    await switchStyle(frame, 'dial', 'Start dial');
    await switchStyle(frame, 'strike', 'Hold & steer');
    await switchStyle(frame, 'tempo', 'Hold to swing');
    // Selecting another full swing must not change the putting default.
    await tap('#lab');
    await tap('#practiceGreen');
    await checkStroke(frame, session, true);
    await tap('#lab');
    await tap('#training');
    assert.equal(await frame.locator('#pt-stroke').inputValue(), 'trace');
    await tap('#pt-start');
    await checkDraw(frame);
    await stroke(frame, session, 'through');
    await frame.getByRole('button', {name: 'Next putt'}).tap();
    assert.match(await frame.locator('#score').textContent(), /2\/9/);
    await checkDraw(frame);
    await switchStyle(frame, 'tempo', 'Hold to putt');
    await switchStyle(frame, 'pace', 'Roll putt');
    await tap('#minus');
    assert.equal(await frame.locator('#carry').textContent(), '99%');
    await switchStyle(frame, 'trace', 'Draw guide');

    // These parameters belong to the hosted Links document. Keep the same
    // host, course loader and real bag bridge for every URL.
    const game = await (await page.locator('#lk-window iframe').elementHandle()).contentFrame();
    for (const [query, expected] of [
      ['swing=tempo', 'Hold to swing'], ['swing=dial', 'Start dial'],
      ['swing=strike', 'Hold & steer'], ['swing=trace', 'Draw guide'],
      ['putt=tempo', 'Hold to putt'], ['putt=pace', 'Roll putt'],
      ['putt', 'Draw guide'], ['swing=unknown', 'Draw guide']
    ]) {
      await game.goto(origin + '/links-v4/index.html?' + query);
      await frame.locator('#loading').waitFor({state: 'hidden'});
      assert.ok(await frame.locator('#linksHome').isHidden(), query + ' opens the game directly');
      assert.equal(await frame.locator('#swing').textContent(), expected, query);
      assert.equal(await frame.locator('#readMode').isVisible(), query.startsWith('putt'), query);
    }
    await tap('#exitHQ');
    await page.locator('#lk-window').waitFor({state: 'detached'});
    assert.deepEqual(await state(page), before, 'Play Links left saved golf data untouched');
    assert.deepEqual(errors, []);
    console.log('PASS', width, height, 'Draw tee and putt, cancellation, retry, ladder, other styles, URL overrides and state isolation');
  } finally {
    await context.close();
  }
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({
    executablePath: process.env.CADDIE_CHROMIUM || '/tmp/chromium', args: ['--no-sandbox']
  });
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    for (const [width, height] of [[390, 844], [960, 676]]) {
      await testSize(browser, origin, width, height);
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
