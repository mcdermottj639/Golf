'use strict';
// Run against the local app in a disposable touch profile, without an installed worker.
const assert = require('node:assert/strict');
const {server, chromium, state, ready} = require('./course-prep-browser.cjs');
const {playGranite, noLocation} = require('./links-home.cjs');

async function checkToolbar(today, build, label) {
  const toolbar = today.locator('.tdtools');
  await toolbar.waitFor();
  assert.equal(await today.locator('.stampbrand small').textContent(), 'Today · ' + build, label);
  const result = await toolbar.evaluate(async bar => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const buttons = [...bar.querySelectorAll('button')];
    const blocked = buttons.filter(button => {
      const r = button.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      // The folded phone's system overlay is outside the browser DOM.
      return r.left < 0 || r.right > innerWidth * .81 || r.top < 0 || r.bottom > innerHeight ||
        r.width < 44 || r.height < 44 || !button.contains(hit) ||
        button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1;
    });
    const names = list => list.map(button => button.textContent.trim()).sort();
    return {names: names(buttons), blocked: names(blocked), overflow: document.documentElement.scrollWidth > innerWidth};
  });
  assert.deepEqual(result.names, ['Classic', 'Compare', 'Journal', 'Play Links', 'Studio', 'Tools'], label);
  assert.deepEqual(result.blocked, [], label + ' clipped or obstructed shortcuts');
  assert.equal(result.overflow, false, label + ' horizontal overflow');
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({
    executablePath: process.env.CADDIE_CHROMIUM || '/tmp/chromium', args: ['--no-sandbox']
  });
  try {
    const page = await browser.newPage({hasTouch: true, isMobile: true, serviceWorkers: 'block'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.goto('http://127.0.0.1:' + server.address().port + '/?today');
    await ready(page);
    const today = page.frameLocator('#todayShell iframe');
    const game = page.frameLocator('#lk-window iframe');
    const shortcut = name => today.locator('.tdtools').getByRole('button', {name, exact: true});
    await shortcut('Play Links').waitFor();
    const before = await state(page);
    const build = await page.locator('#buildTag').textContent();
    assert.match(build, /^v\d+$/);
    for (const [width, height] of [[320,568], [390,844], [464,683], [726,512], [960,676]]) {
      await page.setViewportSize({width, height});
      for (const dark of [false, true]) {
        const label = width + 'px ' + (dark ? 'dark' : 'light');
        if (await today.locator('html.dark').count() !== Number(dark)) {
          await today.getByRole('button', {name: dark ? 'Use dark mode' : 'Use light mode'}).tap();
        }
        assert.equal(await today.locator('html.dark').count(), Number(dark), label);
        await checkToolbar(today, build, label);
        await shortcut('Tools').tap();
        await today.locator('#all-tools').getByRole('button', {name: /Play Links/}).waitFor();
        await today.getByRole('button', {name: 'Close tools'}).tap();
        await shortcut('Play Links').tap();
        await noLocation(game);
        await playGranite(game, true);
        await game.locator('#swing').waitFor();
        assert.equal(await game.locator('#book').getAttribute('aria-pressed'), 'false', label);
        await game.locator('#exitHQ').tap();await game.locator('#lhExit').tap();
        await page.locator('#lk-window').waitFor({state: 'detached'});
        await shortcut('Play Links').waitFor();
        assert.equal(await today.locator('html.dark').count(), Number(dark), label + ' retained theme');
        assert.deepEqual(await state(page), before, label + ' saved golf data');
        assert.deepEqual(errors, [], label);
        console.log('PASS', label, build, 'Today → Links home → full-screen hole → Today');
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
