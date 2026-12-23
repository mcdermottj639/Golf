'use strict';
// Shared by the shell, worker-update and in-game tests. Always use the
// actual course picker so a default location never decides a test's hole.
const assert = require('node:assert/strict');
const {state, ready} = require('./course-prep-browser.cjs');

async function selectGranite(frame, touch = false) {
  const activate = target => touch ? target.tap() : target.click();
  await frame.locator('#linksHome').waitFor();
  await activate(frame.locator('#lhCourse'));
  await frame.locator('#lhSearch').fill('Granite');
  await activate(frame.locator('#lhResults button[data-course="granite-links"]'));
  await frame.locator('#lhHole').selectOption('27');
  assert.equal(await frame.locator('#lhHole').inputValue(), '27');
}

async function playGranite(frame, touch = false) {
  await selectGranite(frame, touch);
  const play = frame.locator('#lhPlay');
  if (touch) await play.tap();
  else await play.click();
  await frame.locator('#linksHome').waitFor({state: 'hidden'});
  await frame.locator('#swing').waitFor();
  assert.match(await frame.locator('#place').textContent(), /Granite Links/);
  assert.equal(await frame.locator('#holeNo').textContent(), '27');
}

async function noLocation(frame) {
  const root = frame.locator('#linksHome');
  await root.waitFor();
  assert.match(await frame.locator('#lhCourse').textContent(), /choose a course/i);
  assert.ok(await frame.locator('#lhHole').isDisabled(), 'no arbitrary course or hole is selected');
  assert.ok(await frame.locator('#lhResume').isHidden(), 'a fresh visit has no active hole');
  const actions = await root.locator('button[data-action]').evaluateAll(buttons =>
    buttons.map(b => b.dataset.action));
  for (const action of ['practice', 'trainer', 'career', 'tour', 'strategy', 'notebook', 'bag',
    'weather', 'lab', 'classic', 'guide']) {
    assert.ok(actions.includes(action), action + ' is reachable from Links home');
  }
  assert.ok(await root.evaluate(el =>
    el.scrollWidth <= el.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1),
    'Links home fits the viewport');
}

async function checkEmptyPicker(frame) {
  await frame.locator('#lhPlay').click();
  const results = frame.locator('#lhResults');
  await results.waitFor();
  assert.ok(await results.locator('button').count() > 1);
  assert.equal(await results.locator('button[data-miles]').count(), 0,
    'distance is unavailable until the user has saved a location');
  assert.equal(await results.locator('button[aria-pressed=true]').count(), 0);
  const search = frame.locator('#lhSearch');
  await search.fill('no such course');
  assert.equal(await results.locator('button').count(), 0);
  assert.match(await results.textContent(), /no courses match/i);
  await frame.locator('#lhCancel').click();
  await noLocation(frame);
}

async function resumeAfterShot(frame) {
  const card = () => frame.locator('#app').evaluate(app =>
    ['score', 'holeNo', 'place', 'toPin', 'club', 'swingMode'].map(id =>
      app.querySelector('#' + id).textContent));
  const before = await card();
  await frame.locator('#lab').click();
  await frame.locator('#linksMenu').click();
  await frame.locator('#lhResume').click();
  await frame.locator('#linksHome').waitFor({state: 'hidden'});
  assert.deepEqual(await card(), before, 'the same live shot, lie, club and controls resumed');
  assert.ok(await frame.locator('#undo').isEnabled(), 'the shot can still be retried');
  assert.ok(await frame.locator('#replay').isVisible(), 'the shot can still be replayed');
}

async function checkNearest(browser, origin) {
  const context = await browser.newContext({
    viewport: {width: 464, height: 683}, isMobile: true, hasTouch: true, serviceWorkers: 'block'
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(16000);
    await page.addInitScript(() => {
      window.locationRequests = 0;
      const requested = () => { window.top.locationRequests += 1; };
      Object.defineProperty(navigator, 'geolocation',
        {value: {getCurrentPosition: requested, watchPosition: requested}});
    });
    await page.goto(origin + '?classic');
    await ready(page);
    // Use a public course center in this disposable profile, never a device fix.
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.caddiehq_v1);
      const [lat, lon] = window.CADDIE_PREP_COURSES.find(c => c.id === 'wianno').center;
      data.here = {lat, lon, ts: Date.now()};
      localStorage.caddiehq_v1 = JSON.stringify(data);
    });
    await page.goto(origin + '?links');
    await ready(page);
    const frame = page.frameLocator('#lk-window iframe');
    const tap = selector => frame.locator(selector).tap();
    await frame.locator('#linksHome').waitFor();
    const before = await state(page);
    const distances = await frame.locator('#linksHome').evaluate(() => window.LinksHost.distances());
    assert.ok(Object.values(distances).every(distance => Number.isFinite(distance) && distance >= 0));
    assert.equal(Object.hasOwn(distances, 'lat') || Object.hasOwn(distances, 'lon'), false);
    assert.match(await frame.locator('#lhStatus').textContent(), /saved location/i);
    assert.match(await frame.locator('#lhCourse').textContent(), /Wianno/);
    await tap('#lhCourse');
    assert.match(await frame.locator('#lhSummary').textContent(), /nearest first/i);
    const courses = await frame.locator('#lhResults button[data-course]').evaluateAll(elements =>
      elements.map(e => [e.dataset.course, Number(e.dataset.miles)]));
    const count = await page.evaluate(() =>
      window.CADDIE_PREP_COURSES.filter(course => course.coverage.maps > 0).length);
    assert.equal(courses.length, count, 'all playable courses appear in the picker');
    assert.deepEqual(courses[0], ['wianno', 0]);
    for (const [id, distance] of courses) assert.equal(distance, distances[id]);
    const miles = courses.map(([, distance]) => distance);
    assert.deepEqual(miles, [...miles].sort((a, b) => a - b), 'every course is ordered by distance');
    await tap('#lhResults button[data-course="wianno"]');
    await frame.locator('#lhHole').selectOption('9');
    await tap('#linksHome button[data-action="practice"]');
    await frame.locator('#linksHome').waitFor({state: 'hidden'});
    await frame.locator('#readMode').waitFor();
    assert.match(await frame.locator('#place').textContent(), /Wianno/);
    assert.equal(await frame.locator('#holeNo').textContent(), '9');
    assert.match(await frame.locator('#score').textContent(), /Putting practice/);
    assert.equal(await frame.locator('#swingMode span').textContent(), 'Draw');
    await tap('#lab');
    await tap('#linksMenu');
    assert.equal(await frame.locator('#lhHole').inputValue(), '9', 'the current hole stays selected');
    await tap('#linksHome button[data-action="trainer"]');
    assert.equal(await frame.locator('#pt-stroke').inputValue(), 'trace');
    await tap('#pt-start');
    await frame.locator('#readMode').waitFor();
    assert.match(await frame.locator('#score').textContent(), /1\/9/);
    assert.match(await frame.locator('#place').textContent(), /Wianno/);
    assert.equal(await frame.locator('#holeNo').textContent(), '9');
    assert.equal(await frame.locator('#swingMode span').textContent(), 'Draw');
    await tap('#exitHQ');await tap('#lhExit');
    await page.locator('#lk-window').waitFor({state: 'detached'});
    assert.equal(await page.evaluate(() => window.locationRequests), 0, 'no new GPS request');
    assert.deepEqual(await state(page), before, 'saved rounds, bag and location are unchanged');
    assert.deepEqual(errors, []);
    console.log('PASS saved-location ordering, course choice, practice and ladder entry');
  } finally {
    await context.close();
  }
}

module.exports = {playGranite, noLocation, checkEmptyPicker, resumeAfterShot, checkNearest};
