'use strict';
// The first thing on screen is the design saved on this phone, in its saved theme.
// Checks what is on top in every animation frame from the start of the load, on a slowed
// phone with slow data feeds: cold, with the worker installed, and offline. Then the
// special entries, and what shows when Today cannot start. Local server, disposable profiles.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('./course-prep-browser.cjs');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json',
  '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml', '.woff':'font/woff', '.webp':'image/webp', '.jpg':'image/jpeg'};
let broken = {}; // file name -> 404, or text to serve in place of the file
const server = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (name === 'setup') return res.writeHead(200, {'content-type': 'text/html'}).end('<!doctype html><title>Setup</title>');
  const file = path.resolve(root, name);
  if (!file.startsWith(root + path.sep) || broken[name] === 404) return res.writeHead(404).end();
  fs.readFile(file, (err, data) => setTimeout(() => {
    res.writeHead(err ? 404 : 200, {'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache'});
    res.end(err ? '' : typeof broken[name] === 'function' ? broken[name](data.toString()) : data);
  }, /(feed|corrections-\d+)\.json$/.test(name) ? 700 : name.startsWith('today/') ? 60 : 10));
});

// Runs before the page's own scripts. Notes every change of what is on top at four points.
function watch() {
  if (window.top !== window) return;
  const seen = window.designsSeen = [];
  const tone = el => {
    const [r, g, b, a = 1] = getComputedStyle(el).backgroundColor.match(/[\d.]+/g).map(Number);
    return a === 0 ? 'clear' : (r + g + b) / 3 < 110 ? 'dark' : 'light';
  };
  const look = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el || el === document.documentElement || el === document.body) return 'empty ' + tone(document.documentElement);
    if (el.closest('#opening')) return 'cover ' + tone(document.getElementById('opening'));
    if (el.closest('#lk-window')) return 'links ' + tone(document.getElementById('lk-window'));
    const today = el.closest('#todayShell');
    if (today) {
      const page = today.querySelector('iframe').contentDocument;
      return page?.getElementById('view')?.dataset.route ? 'today ' + tone(page.body) : 'waiting ' + tone(today);
    }
    return 'classic ' + tone(document.body);
  };
  requestAnimationFrame(function frame() {
    requestAnimationFrame(frame);
    if (document.body) for (const y of [20, innerHeight * .3, innerHeight * .6, innerHeight - 24]) {
      const now = look(innerWidth / 2, y);
      if (!seen.includes(now)) seen.push(now);
    }
  });
}

const TODAY = '#todayShell iframe', size = {width: 500, height: 720};
let base, browser;

async function phone({storage = {}, worker = false, standalone = false, viewport = size} = {}) {
  const ctx = await browser.newContext({viewport, isMobile: true, hasTouch: true, serviceWorkers: worker ? 'allow' : 'block'});
  const errors = [];
  if (standalone) await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', {value: true}));
  const setup = await ctx.newPage();
  await setup.goto(base + 'setup');
  await setup.evaluate(items => { for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v); }, storage);
  await setup.close();
  await ctx.addInitScript(watch);
  const open = async (url = '', before) => {
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(30000);
    if (before) await before(page);
    // The frame-by-frame cases run on a slowed phone. The rest check where a link lands.
    if (worker) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', {rate: 4});
    await page.goto(base + url, {waitUntil: 'commit'});
    return page;
  };
  return {ctx, open, errors};
}
const seen = page => page.evaluate(() => window.designsSeen);
const todayDrawn = page => page.waitForFunction(frame => document.querySelector(frame)?.contentDocument
  ?.getElementById('view')?.dataset.route === 'home' && !document.getElementById('opening'), TODAY);
const classicDrawn = async page => {
  await page.waitForFunction(() => document.querySelector('#view[data-page=home] .hq-hero'));
  await page.evaluate(() => window.caddieLaunch); // Past the moment Today would have opened.
  await page.waitForTimeout(250);
};
const allowed = (list, ...names) => assert.deepEqual(list.filter(x => !names.includes(x)), [], 'seen: ' + list.join(', '));
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

async function saved(name, storage, {design, tone}) {
  const {ctx, open, errors} = await phone({storage, worker: true});
  const mode = storage['caddie.today.mode'];
  for (const start of ['cold', 'warm', 'offline']) {
    if (start === 'offline') await ctx.setOffline(true);
    const page = await open();
    await (design === 'today' ? todayDrawn : classicDrawn)(page);
    const list = await seen(page), label = name + ', ' + start;
    try {
      if (design === 'today') allowed(list, 'empty ' + tone, 'cover ' + tone, 'today ' + tone);
      else allowed(list, 'empty light', 'empty ' + tone, 'classic ' + tone);
      assert.ok(list.includes(design + ' ' + tone), 'saved design shown: ' + list.join(', '));
      assert.equal(await page.evaluate(() => localStorage.getItem('caddie.today.mode')), mode, 'saved choice');
      assert.equal(await page.evaluate(() => 'opening' in document.documentElement.dataset), false, 'cover cleaned up');
      assert.ok(await fits(page), 'no sideways scroll');
      assert.deepEqual(errors, []);
    } catch (e) { e.message = label + ': ' + e.message; throw e; }
    if (start === 'cold') await page.evaluate(() => navigator.serviceWorker.ready.then(() =>
      navigator.serviceWorker.controller || new Promise(done => navigator.serviceWorker.addEventListener('controllerchange', done, {once: true}))));
    await page.close();
    console.log('PASS', label + ':', list.join(' > '));
  }
  await ctx.close();
}

async function entry(name, options, url, check, before) {
  const {ctx, open, errors} = await phone(options);
  const page = await open(url, before);
  try {
    await check(page, ctx, open);
    if (!options.mayFail) assert.deepEqual(errors, []);
  } catch (e) { e.message = name + ': ' + e.message; throw e; }
  await ctx.close();
  broken = {};
  console.log('PASS', name);
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port + '/';
  browser = await chromium.launch({executablePath: process.env.CADDIE_CHROMIUM || undefined, args: ['--no-sandbox']});
  const today = {'caddie.today.mode': 'today'}, classic = {'caddie.today.mode': 'classic'};
  const golf = extra => JSON.stringify(extra);
  try {
    await saved('Today', today, {design: 'today', tone: 'light'});
    await saved('Today dark', {...today, 'chq2.dark': 'true'}, {design: 'today', tone: 'dark'});
    await saved('Classic', classic, {design: 'classic', tone: 'light'});

    // A true first visit: a browser tab opens Classic, a new home-screen install opens Today.
    await entry('first visit in a browser tab', {}, '', async page => {
      await classicDrawn(page);
      allowed(await seen(page), 'empty light', 'classic light');
    });
    await entry('first open of a home-screen install', {standalone: true}, '', async page => {
      await todayDrawn(page);
      allowed(await seen(page), 'empty light', 'cover light', 'today light');
    });

    // Classic's night theme, then a round in progress, both made in the app itself.
    await entry('Classic at night, and a round in progress on both settings', {storage: classic}, '', async (page, ctx, open) => {
      await classicDrawn(page);
      await page.waitForFunction(() => JSON.parse(localStorage.caddiehq_v1 || '{}').feedApplied?.length); // They bring his courses.
      await page.locator('.themebtn').click();
      await page.locator('[data-action="live-new"]').first().click();
      await page.locator('#lvCourse').fill('Sterling');
      await page.locator('#lvPick [data-action="live-pick"]').filter({hasText: 'Sterling Farms'}).first().click();
      await page.locator('[data-action="live-start"]').click();
      await page.locator('.live-card-play').click();
      const round = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.caddiehq_v1).live));
      // A reload keeps the hole on screen, whatever design opens the app.
      await page.evaluate(() => localStorage.setItem('caddie.today.mode', 'today'));
      await page.reload();
      await page.waitForFunction(() => document.querySelector('#view[data-page=live]'));
      await page.evaluate(() => window.caddieLaunch);
      assert.equal(await page.locator('#todayShell').count(), 0);
      allowed(await seen(page), 'empty dark', 'classic dark');
      await page.close();
      // A fresh launch opens the saved design, with the round one tap away.
      const day = await open();
      await todayDrawn(day);
      allowed(await seen(day), 'empty light', 'cover light', 'today light');
      assert.match(await day.frameLocator(TODAY).locator('.tdplay').textContent(), /Resume round/);
      await day.evaluate(() => localStorage.setItem('caddie.today.mode', 'classic'));
      await day.close();
      const night = await open();
      await classicDrawn(night);
      allowed(await seen(night), 'empty dark', 'classic dark');
      assert.match(await night.locator('.hq-hero').textContent(), /Resume/);
      assert.equal(await night.evaluate(() => JSON.stringify(JSON.parse(localStorage.caddiehq_v1).live)), round, 'round untouched');
      // A first home-screen open never hides a round behind Today.
      await night.evaluate(() => localStorage.removeItem('caddie.today.mode'));
      await night.close();
      const first = await open('', p => p.addInitScript(() => Object.defineProperty(navigator, 'standalone', {value: true})));
      await classicDrawn(first);
      allowed(await seen(first), 'empty dark', 'classic dark');
    });

    // Links that ask for a screen land where they always have.
    // GOLF+ opens its connect panel here, because this phone has no saved putts.
    for (const [url, shows] of [['?today', '#view[data-route=home]'], ['?today=golfplus', '#tourBox[open]'],
      ['?today=compare', '#view[data-route=compare]'], ['?today=putting', '#view[data-route=home]']])
      await entry('/' + url + ' with Classic saved', {storage: classic}, url, async page => {
        await page.frameLocator(TODAY).locator(shows).waitFor({state: 'attached'});
        await page.waitForFunction(() => !document.getElementById('opening'));
        await page.waitForTimeout(1200); // Every file has loaded; nothing may take Today away again.
        assert.equal(await page.locator('#todayShell[open]').count(), 1);
        allowed(await seen(page), 'empty light', 'cover light', 'waiting light', 'today light');
      });
    for (const url of ['?classic', '#view'])
      await entry('/' + url + ' with Today saved', {storage: today}, url, async page => {
        await classicDrawn(page);
        allowed(await seen(page), 'empty light', 'classic light');
      });
    for (const storage of [today, classic])
      await entry('/?links with ' + storage['caddie.today.mode'] + ' saved', {storage}, '?links', async page => {
        await page.locator('#lk-window').waitFor();
        await page.waitForTimeout(300);
        allowed(await seen(page), 'empty dark', 'cover dark', 'links dark');
        assert.equal(await page.locator('#opening').count(), 0);
      });
    await entry('reload on Rounds with Today saved', {storage: today}, '?classic', async page => {
      await classicDrawn(page);
      await page.locator('#nav [data-view="rounds"]').click();
      await page.evaluate(() => history.replaceState(history.state, '', '/'));
      await page.reload();
      await page.waitForFunction(() => document.querySelector('#view[data-page=rounds]'));
      await page.evaluate(() => window.caddieLaunch);
      assert.equal(await page.locator('#todayShell').count(), 0);
      allowed(await seen(page), 'empty light', 'classic light');
    });
    await entry('Google Maps retry with Today saved', {storage: today}, '', async page => {
      await page.waitForFunction(() => document.querySelector('#view[data-page=courseprep]'));
      await page.evaluate(() => window.caddieLaunch);
      assert.equal(await page.locator('#todayShell').count(), 0);
      allowed(await seen(page), 'empty light', 'classic light');
    }, page => page.addInitScript(() => { if (top === window) sessionStorage.setItem('caddiehq_course_prep_resume_v1',
      JSON.stringify({courseId: 'sterling-farms', hole: 4, mode: 'route', live: false})); }));

    // Today cannot start: Classic is there instead, and the saved choice is kept.
    for (const [what, files] of [
      ['its page is missing', {'today/index.html': 404}],
      ['one of its scripts is missing', {'today/home.js': 404, 'today/today.js': 404}],
      ['its data script fails', {'today/model.js': () => 'throw Error("broken")'}]
    ]) {
      broken = files;
      await entry('Classic stands in when ' + what, {storage: today, mayFail: true}, '', async page => {
        await page.locator('.toast', {hasText: 'Today could not open'}).waitFor();
        assert.equal(await page.locator('#opening, #todayShell').count(), 0);
        assert.ok(await page.locator('.hq-hero').isVisible());
        assert.equal(await page.evaluate(() => 'opening' in document.documentElement.dataset), false);
        assert.equal(await page.evaluate(() => localStorage.getItem('caddie.today.mode')), 'today');
      });
    }
    for (const [what, files] of [
      ['the app script is missing', {'app.js': 404}],
      ['the app script fails while starting', {'app.js': src => src.replace('// ---------- Boot ----------', 'throw Error("broken");')}]
    ]) {
      broken = files;
      await entry('the page itself shows when ' + what, {storage: today, mayFail: true}, '', async page => {
        await page.waitForFunction(() => typeof endOpening === 'function' && !document.getElementById('opening') && document.querySelector('#nav'));
        assert.ok(await page.locator('#nav').isVisible());
      });
    }
    // An older app script behind a fresh page (the web host caches files for ten minutes).
    broken = {'app.js': src => src.replaceAll('window.caddieLaunch=', '').replaceAll('window.endOpening?.()', '0')};
    await entry('an older app script still opens Today and leaves nothing behind', {storage: today}, '', async page => {
      await todayDrawn(page);
      await page.evaluate(() => window.todayExit('home'));
      assert.ok(await page.locator('.hq-hero').isVisible());
      assert.equal(await page.locator('#opening').count(), 0);
    });
    // Leaving during the wait puts Classic's own page back.
    broken = {};
    await entry('leaving while Today is still opening', {storage: today}, '', async page => {
      await page.waitForFunction(() => document.querySelector('#todayShell #opening'));
      await page.evaluate(() => window.todayExit('home'));
      assert.equal(await page.locator('#opening, #todayShell').count(), 0);
      assert.equal(await page.evaluate(() => 'opening' in document.documentElement.dataset), false);
      assert.ok(await page.locator('.hq-hero').isVisible());
    });
  } finally {
    await browser.close();
    server.closeAllConnections?.();
    server.close();
  }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
