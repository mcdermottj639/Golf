'use strict';
// Caddie HQ opens from the files the phone saved, whatever the signal does: one that connects and then
// hangs, a weak one just after a publish, or none. A release arrives as one whole set of files. Coach notes
// that land later are handed to the open page and leave a form he is filling in alone.
// Real worker, disposable profiles, no live data. Run one part with: node tests/open-any-signal-browser.cjs hang
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('./course-prep-browser.cjs');
const root = path.resolve(__dirname, '..');
const build = fs.readFileSync(path.join(root, 'app.js'), 'utf8').match(/const BUILD = '(v\d+)'/)[1];
const next = 'v' + (Number(build.slice(1)) + 1);
const COACH = 'coach-feed.json', isFeed = name => /(?:-feed|corrections-\d+)\.json$/.test(name);
const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json',
  '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml', '.woff':'font/woff', '.webp':'image/webp', '.jpg':'image/jpeg'};

// at: when everything on the host was last published. notes: new coach entries. coachWait: ms the coach feed takes.
// build: the release on the host. hang: take every request and never answer. lose: a file that fails to arrive.
const fresh = () => ({at:Date.parse('2026-12-20T12:00:00Z'), notes:[], coachWait:0, build, hang:false, lose:''});
let host = fresh(), log = [], busy = 0;
function bytes(name, file) {
  const data = fs.readFileSync(file);
  if (name === COACH && host.notes.length) {
    const feed = JSON.parse(data);
    for (const id of host.notes) feed.entries.push({id, type:'history', date:'2026-12-24', text:'Test entry ' + id});
    return Buffer.from(JSON.stringify(feed));
  }
  if (host.build === build) return data;
  // The next release changes its number, one style file and one Today file.
  if (['app.js', 'sw.js', 'links-game.js', 'links-v4/index.html', 'links-v4/main.js'].includes(name))
    return Buffer.from(data.toString().replaceAll(build, host.build));
  if (name === 'styles.css') return Buffer.from(data + '\n:root{--qa-release:"' + host.build + '"}');
  if (name === 'today/home.js') return Buffer.from(data + '\nwindow.qaRelease="' + host.build + '";');
  return data;
}
const server = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html', file = path.resolve(root, name);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  log.push(name);
  if (host.hang) return;
  busy++; res.on('close', () => busy--);
  if (host.lose === name) return res.destroy();
  const body = bytes(name, file), tag = `W/"${(host.at / 1000).toString(16)}-${body.length.toString(16)}"`;
  const head = {'content-type':types[path.extname(file)] || 'application/octet-stream', 'cache-control':'max-age=600',
    'last-modified':new Date(host.at).toUTCString(), etag:tag};
  const answer = () => req.headers['if-none-match'] === tag ? res.writeHead(304, head).end() : res.writeHead(200, head).end(body);
  if (name === COACH && host.coachWait) setTimeout(answer, host.coachWait); else answer();
});
const quiet = async () => { for (let calm = 0; calm < 6; calm = busy ? 0 : calm + 1) await new Promise(r => setTimeout(r, 100)); };
// The app's own files that were asked for. Chromium preloads the page and checks sw.js by itself.
const own = () => [...new Set(log.filter(name => !isFeed(name) && !['index.html', 'sw.js'].includes(name)))].sort();

let base, browser;
const drawn = () => { try {
  return !!document.querySelector('#todayShell iframe').contentDocument.getElementById('view').dataset.route && !document.getElementById('opening');
} catch { return false; } };
async function phone() {
  const ctx = await browser.newContext({viewport:{width:500, height:720}, isMobile:true, hasTouch:true, timezoneId:'America/New_York'});
  const errors = [];
  const open = async (url = '?today', limit = 12000) => {
    log = [];
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + url, {waitUntil:'commit'}); // A page that waits for a hung file never finishes loading.
    if (url === '?today') await page.waitForFunction(drawn, null, {timeout:limit, polling:50});
    return page;
  };
  host = fresh();
  const first = await open('?today', 60000);
  await first.evaluate(async () => { while (!navigator.serviceWorker.controller) await new Promise(r => setTimeout(r, 100)); });
  await quiet(); await first.close();
  await (await open()).close(); await quiet();
  return {ctx, open, errors};
}
const applied = (page, id) => page.evaluate(id => JSON.parse(localStorage.caddiehq_v1).feedApplied.filter(x => x === id).length, id);
// Which release each part of the open page came from. They have to agree.
const releases = page => page.evaluate(old => ({app:document.getElementById('buildTag').textContent,
  style:getComputedStyle(document.documentElement).getPropertyValue('--qa-release').replaceAll('"', '').trim() || old,
  today:document.querySelector('#todayShell iframe').contentWindow.qaRelease || old}), build);
const all = version => ({app:version, style:version, today:version});
// He is on Bag when the next release lands, so the app does not restart itself. Resolves when the phone has all of it.
async function update(page) {
  await page.frameLocator('#todayShell iframe').locator('#dock button', {hasText:'Bag'}).tap();
  await page.frameLocator('#todayShell iframe').locator('#view[data-route="bag"] .pane').first().waitFor();
  host.at += 60000; host.build = next;
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration(), old = reg.active, end = Date.now() + 30000;
    for (let worker = old; worker === old || worker.state === 'redundant';) { // The app's own check, already on its way, can miss it or be cut off.
      if (Date.now() > end) throw Error('The update did not install');
      await reg.update();
      worker = reg.installing || reg.waiting || reg.active;
      while (['parsed', 'installing'].includes(worker.state)) await new Promise(r => setTimeout(r, 50));
    }
  });
}
// Opens until the new release shows. The browser swaps workers when the old one is idle, which can take an open more.
// Whatever it opens with is one whole set.
async function opensNew(p) {
  for (let tries = 1; ; tries++) {
    const page = await p.open(), now = await releases(page);
    if (now.app === next || tries === 5) { assert.deepEqual(now, all(next), 'one whole set: the new one'); return page; }
    assert.deepEqual(now, all(build), 'one whole set: still the old one');
    await page.close(); await quiet();
  }
}

const tests = {
  // Connected, but nothing ever comes back. The app used to wait for its style and script files for good.
  async hang() {
    const p = await phone(); host.hang = true;
    const page = await p.open(), today = page.frameLocator('#todayShell iframe');
    assert.deepEqual(own(), [], 'opens without asking for one of its own files');
    for (const [tab, route] of [['Rounds', 'rounds'], ['Bag', 'bag'], ['Play', 'play'], ['Train', 'train']]) {
      await today.locator('#dock button', {hasText:tab}).tap();
      await today.locator('#view[data-route="' + route + '"] .pane').first().waitFor();
    }
    await today.locator('body').evaluate(() => Today.studio(false));
    await today.frameLocator('#tdframe').locator('button').first().waitFor();
    await today.locator('.cc-studio-nav button').first().tap();
    await page.waitForFunction(() => !history.state?.today?.over); // The panel's own step back is done.
    await today.locator('#dock button', {hasText:'Today'}).tap();
    await today.locator('#view[data-route="home"] .pane').first().waitFor();
    await today.getByRole('button', {name:'Play Links', exact:true}).tap();
    await page.frameLocator('#lk-window iframe').locator('#homeCourses, #home, main').first().waitFor();
    await page.close();
    const classic = await p.open('?classic');
    await classic.locator('#view[data-page="home"] .card').first().waitFor({timeout:12000});
    assert.equal(await classic.evaluate(() => getComputedStyle(document.getElementById('nav')).position), 'fixed', 'Classic has its styles');
    return p;
  },
  // A publish gives every file on the host a new tag. The phone used to download all of them again first.
  async publish() {
    const p = await phone();
    host.at += 60000; host.notes.push('qa-late'); host.coachWait = 6000;
    const page = await p.open();
    assert.deepEqual(own(), [], 'none of its own files is downloaded again');
    assert.equal(await applied(page, 'qa-late'), 0, 'open before the coach feed arrived');
    await page.evaluate(() => { window.samePage = true; });
    const toast = page.frameLocator('#todayShell iframe').getByText('Your latest records are in');
    await toast.waitFor({timeout:15000});
    assert.equal(await applied(page, 'qa-late'), 1, 'the new note arrives on the same open');
    assert.equal(await page.evaluate(() => window.samePage), true, 'without a reload');
    await page.close(); await quiet();
    // On a good signal it is there when Today opens.
    host.at += 60000; host.notes.push('qa-now'); host.coachWait = 0;
    const good = await p.open();
    assert.deepEqual([await applied(good, 'qa-now'), await applied(good, 'qa-late')], [1, 1]);
    return p;
  },
  // A note that lands while he starts a round used to redraw the form and clear what he had typed.
  async typing() {
    const p = await phone();
    host.at += 60000; host.notes.push('qa-typing'); host.coachWait = 4000;
    const page = await p.open('?classic'), course = page.locator('#lvCourse');
    await page.locator('[data-action="live-new"]').first().tap();
    await course.fill('Sterling');
    assert.equal(await applied(page, 'qa-typing'), 0, 'typed before the note lands');
    await page.waitForFunction(() => JSON.parse(localStorage.caddiehq_v1).feedApplied.includes('qa-typing'));
    assert.equal(await course.inputValue(), 'Sterling', 'what he typed is still there');
    await page.locator('#lvPick [data-action="live-pick"]', {hasText:'Sterling Farms'}).first().tap();
    assert.equal(await course.inputValue(), 'Sterling Farms Golf Course');
    return p;
  },
  // Old app, new page files: the first open after a release used to mix the two.
  async release() {
    const p = await phone();
    host.at += 60000; host.build = next; host.lose = 'today/bag.js'; // The new set is cut off before it is complete.
    let page = await p.open();
    assert.deepEqual(await releases(page), all(build), 'one whole set: the old one');
    await quiet(); assert.deepEqual(await releases(page), all(build));
    await page.close();
    page = await p.open();
    assert.deepEqual(await releases(page), all(build), 'still whole after a cut-off update');
    host.lose = ''; await update(page);
    assert.deepEqual(await releases(page), all(build), 'an open page keeps the set it started with');
    await quiet(); await page.close();
    host.hang = true; // It opens from the new set, on a signal that hangs too.
    await opensNew(p);
    return p;
  },
  // No signal. Right after an update the coach notes that came with it are on the phone, so they show too.
  async noSignal() {
    const p = await phone(); await p.ctx.setOffline(true);
    let page = await p.open();
    assert.deepEqual(await releases(page), all(build));
    await page.close(); await p.ctx.setOffline(false);
    page = await p.open();
    host.notes.push('qa-with-update'); await update(page);
    assert.deepEqual([(await releases(page)).app, await applied(page, 'qa-with-update')], [build, 0]);
    await page.close(); await quiet(); await p.ctx.setOffline(true);
    page = await opensNew(p);
    assert.equal(await applied(page, 'qa-with-update'), 1, 'the note that came with the update');
    return p;
  }
};

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port + '/';
  browser = await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM || undefined, args:['--no-sandbox']});
  const only = process.argv.slice(2); let failed = 0;
  for (const [name, run] of Object.entries(tests)) {
    if (only.length && !only.includes(name)) continue;
    try { const p = await run(); assert.deepEqual(p.errors, []); await p.ctx.close(); console.log('PASS ' + name); }
    catch (e) { failed++; console.log('FAIL ' + name + ': ' + String(e.message).split('\n').filter(Boolean).slice(0, 4).join(' | ').slice(0, 400)); }
  }
  await browser.close(); server.closeAllConnections(); server.close();
  if (failed) { console.log(failed + ' failed'); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
