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
  assert.ok(await frame.locator('#swingReadout').isHidden());
}

// Scale each gesture to the rendered guide. The practice and playing surfaces
// have different amounts of room above and below the ball.
async function touchFromBall(surface, session) {
  const {x, y, pull, rise} = await surface.evaluate(async canvas => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const {ballX, ballY, pull, rise} = canvas.dataset;
    return {x: Number(ballX), y: Number(ballY), pull: Number(pull), rise: Number(rise)};
  });
  const box = await surface.boundingBox();
  assert.ok(x > 0 && x < box.width && y > 0 && y < box.height && pull > 14,
    'Draw starts on a visible ball with enough room to pull');
  async function send(type, dx, dy) {
    const touchPoints = [];
    if (dx != null) {
      const u = x + dx * pull, v = y + dy * pull;
      assert.ok(u > 0 && u < box.width && v > 0 && v < box.height,
        'the full stroke fits on the canvas, including the high finish');
      touchPoints.push({x: box.x + u, y: box.y + v, id: 1});
    }
    await session.send('Input.dispatchTouchEvent', {type, touchPoints});
    // Newer Chromium answers before the page has drawn the move.
    await surface.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  // Aim by physical angle from the bottom of the backswing. Only loft
  // uses the space above the ball. Pull, flick and putt stay in pull units.
  function finish(back, height, slope = 0, flick) {
    const up = height * rise / pull;
    const dx = (back + up) * slope;
    // Keep the reversal above the 14 px dead zone on short practice pads.
    return send('touchMove', dx + (flick ?? 0), -up + (flick == null ? 0 : 0.30));
  }
  return {send, finish, pull, rise};
}

async function checkPractice(frame, session, putting) {
  const score = await frame.locator('#score').textContent();
  const distance = await frame.locator('#toPin').textContent();
  await frame.locator('#swing').tap();
  const pad = frame.locator('#drawPractice');
  assert.ok(await pad.isVisible(), 'opening the guide must not tap through to Back to play');
  await pad.scrollIntoViewIfNeeded();
  async function tryLine(slope, height, spin) {
    const {send, finish} = await touchFromBall(pad, session);
    await send('touchStart', 0, 0);
    for (const dy of [0.42, 0.84, 0.42, 0]) await send('touchMove', 0, dy);
    if (putting) await send('touchMove', 0, -height);
    else await finish(0.84, height, slope);
    if (spin != null) await finish(0.84, height, slope, spin);
    await send('touchEnd');
    return frame.locator('#drawFeedback').textContent();
  }
  assert.match(await tryLine(0, 0.6), putting ? /\d+% · Square/ : /\d+% · Stock straight · Square/);
  if (!putting) {
    // Check both sides of each boundary on the practice canvas too.
    assert.match(await tryLine(0, 0.41), /Low straight/);
    assert.match(await tryLine(0, 0.47), /Stock straight/);
    assert.match(await tryLine(0, 0.81), /Stock straight/);
    assert.match(await tryLine(0, 0.87, 0), /High straight · Spin ↓/);
    assert.match(await tryLine(0.11, 0.65, -0.18), /Stock draw · Spin ↙/);
    assert.match(await tryLine(-0.11, 0.65, 0.18), /Stock fade · Spin ↘/);
    const low = await tryLine(0, 0.3, -0.18);
    assert.match(low, /Low straight/);
    assert.doesNotMatch(low, /Spin/);
    assert.match(await tryLine(0.38, 0.3), /Low hook/);
    assert.match(await tryLine(-0.38, 0.92), /High slice/);
  }
  await frame.locator('#goPlay').click();
  await frame.locator('#sheet').waitFor({state: 'hidden'});
  await checkDraw(frame);
  assert.equal(await frame.locator('#score').textContent(), score);
  assert.equal(await frame.locator('#toPin').textContent(), distance);
  assert.ok(await frame.locator('#replay').isHidden(), 'the practice pad never launches a ball');
  assert.ok(await frame.locator('#undo').isDisabled());
}

async function checkLoft(frame, session) {
  const field = frame.locator('#field');
  const {send, finish, pull, rise} = await touchFromBall(field, session);
  const {width, height} = await field.boundingBox();
  console.log('Draw field', {width, height, pull, rise});
  assert.ok(rise > pull, 'field loft uses the longer sweep above the ball');
  await send('touchStart', 0, 0);
  await send('touchMove', 0, 0.85);
  await send('touchMove', 0, 0);
  const peaks = [];
  for (const [height, label] of [[0.4, 'Low'], [0.65, 'Stock'], [0.92, 'High']]) {
    await finish(0.85, height);
    const hint = await frame.locator('#hint').textContent();
    assert.ok(hint.startsWith('85% · ' + label + ' straight'), hint);
    peaks.push(parseInt(await frame.locator('#drawPeak').textContent(), 10));
  }
  assert.ok(peaks[0] < peaks[1] && peaks[1] < peaks[2], 'loft changes apex at fixed power');
  await finish(0.85, 0.92, 0, 0.18);
  assert.match(await frame.locator('#hint').textContent(), /85% · High straight · Spin ↘/);
  await send('touchCancel');
}

async function checkShaping(frame, session) {
  const field = frame.locator('#field');
  const carry = frame.locator('#carry');
  const before = await carry.textContent();
  async function preview(back, slope, label) {
    const {send, finish} = await touchFromBall(field, session);
    await send('touchStart', 0, 0);
    await send('touchMove', back / 2, 0.39);
    await send('touchMove', back, 0.78);
    await send('touchMove', back / 2, 0.39);
    await send('touchMove', 0, 0);
    await finish(0.78, 0.62, slope);
    assert.match(await frame.locator('#hint').textContent(), label);
    assert.notEqual(await carry.textContent(), before, 'the live preview follows the pull');
    assert.ok(await frame.locator('#swingReadout').isVisible());
    const launch = slope > 0 ? /° R/ : /° L/;
    assert.match(await frame.locator('#drawPath').textContent(), launch);
    assert.match(await frame.locator('#drawStart').textContent(), launch);
    assert.match(await frame.locator('#drawPeak').textContent(), /\d+ ft/);
    const reading = await field.evaluate(({dataset}) => ({
      path: Number(dataset.path), bend: Number(dataset.shape)
    }));
    await send('touchCancel');
    assert.equal(await carry.textContent(), before, 'cancel restores the planned carry');
    return reading;
  }
  // Keep the crossing point and finish fixed. Only the takeaway changes.
  for (const side of [1, -1]) {
    const slope = side * 0.11;
    const direct = await preview(0, slope, side === 1 ? /Stock draw/ : /Stock fade/);
    const full = await preview(-side * 0.24, slope, side === 1 ? /Stock (draw|hook)/ : /Stock (fade|slice)/);
    assert.ok(side * direct.path > 0 && side * full.path > side * direct.path,
      'opposite-side takeaway strengthens the swing path');
    assert.ok(side * direct.bend < 0 && side * full.bend < side * direct.bend,
      'the ball curves more in the opposite direction from the swing path');
  }
}

async function stroke(frame, session, kind) {
  const {send, finish} = await touchFromBall(frame.locator('#field'), session);
  const putting = await frame.locator('#readMode').isVisible();
  // Carry the tee hazard on Granite 27. Shorten the putt to verify the leave.
  const back = putting ? 0.68 : 0.95;
  await send('touchStart', 0, 0);
  await send('touchMove', 0, back / 2);
  await send('touchMove', 0, back);
  assert.ok(await frame.locator('#swingMode').isDisabled(), 'draw was captured');
  assert.match(await frame.locator('#hint').textContent(), /\d+% (power|pace)/);
  assert.equal(await frame.locator('#swingReadout').isVisible(), !putting);
  if (kind === 'cancel') return send('touchCancel');
  if (kind === 'sideways') {
    await send('touchMove', 0.5, back);
  } else if (kind === 'through') {
    await send('touchMove', 0, back / 2);
    await send('touchMove', 0, 0);
    if (putting) await send('touchMove', 0, -0.4);
    else await finish(back, 0.48);
    assert.match(await frame.locator('#hint').textContent(), putting ? /Square/ : /Stock straight/);
    if (!putting) {
      // Cross the ball, sweep right and flick back left. The flick must
      // leave the selected loft and curve intact through release.
      await finish(back, 0.65, 0.1);
      await finish(back, 0.65, 0.1, -0.18);
      assert.match(await frame.locator('#hint').textContent(), /Stock draw · Spin ↙/);
    }
  }
  await send('touchEnd');
}

async function checkStroke(frame, session, putting) {
  await checkDraw(frame);
  const score = await frame.locator('#score').textContent();
  const distance = await frame.locator('#toPin').textContent();
  assert.match(score, putting ? /Putting practice/ : /Shot 1/);
  await checkPractice(frame, session, putting);
  if (!putting) {
    await checkLoft(frame, session);
    await checkShaping(frame, session);
  }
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
  if (!putting) assert.match(history, /Stock draw · Spin ↙/);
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
    const wind = frame.locator('#wind');
    const forecast = await wind.getAttribute('title');
    await tap('#wind');
    await tap('[data-firmness="Firm"]');
    assert.match(await wind.getAttribute('title'), /Firm green/);
    await tap('#wind');
    assert.equal(await frame.locator('[data-firmness="Firm"]').getAttribute('aria-pressed'), 'true');
    await tap('[data-firmness="Auto"]');
    assert.equal(await wind.getAttribute('title'), forecast);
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
    await tap('#exitHQ');await tap('#lhExit');
    await page.locator('#lk-window').waitFor({state: 'detached'});
    assert.deepEqual(await state(page), before, 'Play Links left saved golf data untouched');
    assert.deepEqual(errors, []);
    console.log('PASS', width, height, 'Draw tee and putt, backswing shaping, loft, spin direction, cancellation, retry, ladder, other styles, URL overrides and state isolation');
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
    // At the compact landscape size Back to play can open directly under
    // the thumb that tapped Draw guide.
    for (const [width, height] of [[390, 844], [726, 512], [960, 676]]) {
      await testSize(browser, origin, width, height);
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
