'use strict';
// Opening again asks the host whether each coach feed is still current instead of downloading it all.
// The app's own files come from the phone until the version changes: see open-any-signal-browser.cjs.
// The local server answers the way GitHub Pages does: a tag made of time and size, and 304 when the
// phone's copy is the current one. Real worker, disposable profiles, no live data.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('./course-prep-browser.cjs');
const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const build = app.match(/const BUILD = '(v\d+)'/)[1];
const feeds = app.match(/function fetchFeed\(\)\{[\s\S]+?Promise\.all\(\[([^\]]+)\]/)[1].match(/[\w-]+\.json/g);
const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json',
  '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml', '.woff':'font/woff', '.webp':'image/webp', '.jpg':'image/jpeg'};
const released = Date.parse('2026-12-20T12:00:00Z'), COACH = 'coach-feed.json';
const shipped = fs.readFileSync(path.join(root, COACH), 'utf8');

let coach, tags, fault, log = [], busy = 0;
const reset = () => { coach = {text:shipped, at:released}; tags = true; fault = ''; };
// Push coach entries the way a real update does: the whole file again, newer.
const push = (...ids) => {
  const feed = JSON.parse(coach.text);
  for (const id of ids) feed.entries.push({id, type:'history', date:'2026-12-24', text:'Test entry ' + id});
  coach = {text:JSON.stringify(feed), at:coach.at + 60000};
};
const server = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  const file = path.resolve(root, name);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  const at = name === COACH ? coach.at : released;
  const body = name === COACH ? Buffer.from(coach.text) : fs.readFileSync(file);
  const tag = `W/"${(at / 1000).toString(16)}-${body.length.toString(16)}"`;
  const head = {'content-type':types[path.extname(file)] || 'application/octet-stream', 'cache-control':'max-age=600',
    'last-modified':new Date(at).toUTCString(), ...(tags && {etag:tag})};
  const same = tags && req.headers['if-none-match'] === tag, entry = {name, status:same ? 304 : 200};
  log.push(entry); busy++; res.on('close', () => busy--);
  if (same) return res.writeHead(304, head).end();
  const half = body.subarray(0, body.length >> 1);
  // The signal drops halfway, or half a file arrives that claims to be all of it.
  if (name === COACH && fault === 'drop') {
    res.writeHead(200, {...head, 'content-length':body.length});
    return res.write(half, () => setTimeout(() => res.destroy(), 50));
  }
  if (name === COACH && fault === 'short') return res.writeHead(200, {...head, 'content-length':half.length}).end(half);
  res.writeHead(200, {...head, 'content-length':body.length}).end(body);
});
const sha = text => crypto.createHash('sha256').update(text).digest('hex');
const quiet = async () => { for (let calm = 0; calm < 6; calm = busy ? 0 : calm + 1) await new Promise(r => setTimeout(r, 100)); };
const downloads = () => [...new Set(log.filter(x => x.status === 200).map(x => x.name))].sort();
// Chromium preloads the page and checks sw.js by itself. Neither goes through the worker.
const again = () => downloads().filter(name => !['index.html', 'sw.js'].includes(name));

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM || '/tmp/chromium', args:['--no-sandbox']});
  const phone = async () => {
    const ctx = await browser.newContext({viewport:{width:500, height:720}, isMobile:true, hasTouch:true});
    const errors = [];
    const open = async (use, url = '') => {
      log = [];
      const page = await ctx.newPage();
      page.setDefaultTimeout(30000);
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base + url);
      await page.waitForFunction(() => document.querySelector('#todayShell iframe')?.contentDocument?.getElementById('view')?.dataset.route);
      await quiet();
      const result = await use(page);
      await page.close();
      return result;
    };
    // First visit: the page loads by itself and the worker installs behind it.
    await open(async page => {
      await page.evaluate(async () => { while (!navigator.serviceWorker.controller) await new Promise(r => setTimeout(r, 100)); });
      await quiet();
    }, '?today');
    return {ctx, open, errors};
  };
  const applied = (page, id) => page.evaluate(id => {
    const s = JSON.parse(localStorage.caddiehq_v1);
    return [s.feedApplied.filter(x => x === id).length, s.bagHistory.filter(x => x.text === 'Test entry ' + id).length];
  }, id);
  const saved = page => page.evaluate(async name => {
    const hit = await caches.match(name);
    return hit ? hit.text() : null;
  }, './' + COACH + '?build=' + build);
  try {
    // ---- Nothing new ----
    reset();
    let p = await phone();
    const before = await p.open(page => page.evaluate(() => localStorage.caddiehq_v1));
    assert.deepEqual(again(), [], 'the first open with the worker uses the files it installed');
    for (const name of feeds) assert.ok(log.some(x => x.name === name && x.status === 304), name + ' was still checked');
    await p.open(async page => {
      assert.deepEqual(again(), [], 'nothing is downloaded twice');
      for (const name of feeds)
        assert.ok(log.some(x => x.name === name && x.status === 304), name + ' was still checked');
      assert.deepEqual(log.map(x => x.name).filter(name => !feeds.includes(name) && !['index.html', 'sw.js'].includes(name)), [], 'and nothing else');
      const got = await page.evaluate(async list => Object.fromEntries(await Promise.all(list.map(async name =>
        [name, await fetch('./' + name).then(r => r.text())]))), feeds.map(name => name + '?build=' + build));
      for (const name of feeds)
        assert.equal(sha(got[name + '?build=' + build]), sha(fs.readFileSync(path.join(root, name), 'utf8')), name + ' reaches the page whole');
      assert.equal(await page.evaluate(() => localStorage.caddiehq_v1), before, 'golf data is unchanged');
    });
    console.log('PASS nothing new: every feed checked, none downloaded again');

    // ---- A new coach entry ----
    push('test-new-20261224');
    await p.open(async page => {
      assert.deepEqual(again(), [COACH], 'only the file that changed is downloaded');
      assert.deepEqual(await applied(page, 'test-new-20261224'), [1, 1], 'a new entry shows on the next open');
      push('test-resume-20261224');
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await page.waitForFunction(() => JSON.parse(localStorage.caddiehq_v1).feedApplied.includes('test-resume-20261224'));
      assert.deepEqual(await applied(page, 'test-resume-20261224'), [1, 1], 'and on coming back to the open app');
      await quiet();
    });
    await p.open(async page => {
      assert.deepEqual(again(), []);
      assert.deepEqual(await applied(page, 'test-new-20261224'), [1, 1], 'an entry applies once');
    });
    console.log('PASS new coach entry: shows on the next open and on coming back, once');

    // ---- Half a file ----
    for (const kind of ['drop', 'short']) {
      const id = 'test-' + kind + '-20261224', whole = coach.text;
      push(id); fault = kind;
      await p.open(async page => {
        assert.deepEqual(await applied(page, id), [0, 0], kind + ': half a file is not applied');
        assert.equal(sha(await saved(page)), sha(whole), kind + ': half a file is not saved');
      });
      fault = '';
      await p.open(async page => {
        assert.deepEqual(await applied(page, id), [1, 1], kind + ': the next open gets the whole file');
        assert.equal(sha(await saved(page)), sha(coach.text));
      });
    }
    console.log('PASS half a file: not applied, not saved, whole on the next open');

    // ---- An older file from the host ----
    const newest = coach;
    coach = {text:shipped, at:released};
    await p.open(async page => {
      assert.equal(sha(await page.evaluate(url => fetch(url).then(r => r.text()), './' + COACH + '?build=' + build)), sha(newest.text), 'the newer saved copy is used');
      assert.equal(sha(await saved(page)), sha(newest.text), 'and kept');
    });
    coach = newest;
    console.log('PASS older file from the host: the newer saved copy stays');

    // ---- No signal ----
    await p.ctx.setOffline(true);
    await p.open(async page => {
      assert.deepEqual(log.filter(x => x.name !== 'sw.js'), [], 'nothing reached the host'); // The test browser still checks sw.js.
      assert.equal(await page.locator('#buildTag').textContent(), build);
      assert.equal(sha(await page.evaluate(url => fetch(url).then(r => r.text()), './' + COACH + '?build=' + build)), sha(newest.text));
      assert.deepEqual(await applied(page, 'test-short-20261224'), [1, 1]);
    });
    assert.deepEqual(p.errors, []);
    await p.ctx.close();
    console.log('PASS no signal: opens with everything saved');

    // ---- A host that sends no tags ----
    reset(); tags = false;
    p = await phone();
    push('test-plain-20261224');
    await p.open(async page => {
      assert.deepEqual(again(), [...feeds].sort(), 'the feeds download in full, as before');
      assert.deepEqual(await applied(page, 'test-plain-20261224'), [1, 1]);
    });
    assert.deepEqual(p.errors, []);
    await p.ctx.close();
    console.log('PASS host without tags: works as before');
  } finally { await browser.close(); server.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; server.close(); });
