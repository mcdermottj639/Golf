'use strict';
// LAB check (APP track, Dec 30 2026): a round logged and finished in Today → Play reaches Classic's readers
// exactly once. Nine holes are tapped through the real buttons on Shadow Wood South (front nine pars
// 5,4,3,4,3,4,5,4,4), finished through the real Finish buttons, and then read back in three places:
// the saved card, the Into the green · by distance table on Rounds, and Where this round's strokes went
// on the round card. Synthetic taps only, isolated storage. Known answers:
//   hole  par  score putts  taps                                   book (tee, app, short, green)
//    1     5    6     2     fairway hit, green short, 150–175, 7i   0  1  0   0
//    2     4    6     2     tee shot OB, green left                 2  0  0   0
//    3     3    3     2     green hit, 125–150                      0  0  0   0
//    4     4    5     3     green hit, 150–175                      0  0  0  +1
//    5     3    4     2     green short, 125–150                    0  1  0   0
//    6     4    4     1     green right, 150–175                    0  1  0  -1
//    7     5    7     2     no shot at the green, 150–175           1  0  1   0
//    8     4    4     –     score only: left out of the book, never a zero
//    9     4    3     1     green hit, 150–175                      0  0  0  -1
//   Book over 8 holes: tee +3, into the green +3, short game +1, on the green −1 = +6 = score − par there.
//   By distance: 125–150 → 2 shots, 1/2 greens, 1 short, +0.50; 150–175 → 4 shots (hole 7 set aside),
//   2/4 greens, 1 short, +0.25.
const assert = require('node:assert/strict'), fs = require('node:fs');
const { server, chromium, state, ready } = require('../tests/course-prep-browser.cjs');
const SIZES = [[390,844],[320,690],[466,677],[960,676],[1280,800]];
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ headless:true, args:['--no-sandbox'],
    executablePath: process.env.CADDIE_CHROMIUM || (fs.existsSync('/tmp/chromium') ? '/tmp/chromium' : undefined) });
  const out = [];
  try {
    for(const [width, height] of SIZES){
      const tag = `${width}x${height}`;
      const ctx = await browser.newContext({ viewport:{ width, height }, isMobile:true, hasTouch:true, serviceWorkers:'block' });
      const p = await ctx.newPage(), errs = [];
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
      p.setDefaultTimeout(20000); p.on('pageerror', e => errs.push(e.message));
      await p.goto(url + '?classic'); await ready(p);
      // The cards a clean install already holds stay. None carries a yards tap, so the table below is this round alone.
      const held = (await state(p)).rounds;
      assert.ok(!/"ay":/.test(JSON.stringify(held)), 'no card on a clean install carries a yards tap');
      await p.goto(url + '?today');
      const f = p.frameLocator('#todayShell iframe'); await f.locator('.tdhero').waitFor();
      const run = (fn, arg) => f.locator('body').evaluate(fn, arg);
      await run(() => { go('play'); playX.prefs(D.prep.findIndex(c => c.id === 'shadow-wood-south')); });
      const sheet = f.locator('#plySheet'), tap = name => sheet.getByRole('button', { name, exact:true }).tap();
      const yards = async lab => { await tap('Yards to the hole'); await tap(lab + ' yards'); };
      const save = async n => { await tap('Save · Hole ' + (n + 1)); await sheet.locator('#plySheetName', { hasText:'Hole ' + (n + 1) }).waitFor(); };
      await f.locator('#view').getByRole('button', { name:'Log hole 1' }).first().tap();
      // 1
      await tap('6, Bogey'); await tap('2 putts'); await tap('Fairway hit'); await tap('Green missed short');
      await tap('Club into the green'); await sheet.locator('.plyRow', { hasText:'7-iron' }).tap();
      await yards('150–175'); await save(1);
      // 2
      await tap('6, Double'); await tap('2 putts'); await tap('Tee shot out of bounds'); await tap('Green missed left'); await save(2);
      // 3 (par 3: the yards tap is still offered, because the tee shot is the shot into the green)
      await tap('2 putts'); await tap('Green hit'); await yards('125–150'); await save(3);
      // 4
      await tap('5, Bogey'); await tap('3 putts'); await tap('Green hit'); await yards('150–175'); await save(4);
      // 5
      await tap('4, Bogey'); await tap('2 putts'); await tap('Green missed short'); await yards('125–150'); await save(5);
      // 6
      await tap('1 putt'); await tap('Green missed right'); await yards('150–175'); await save(6);
      // 7
      await tap('7, Double'); await tap('2 putts'); await tap('No shot at the green'); await yards('150–175'); await save(7);
      // 8: the score alone
      await save(8);
      // 9
      await tap('3, Birdie'); await tap('1 putt'); await tap('Green hit'); await yards('150–175'); await save(9);
      await tap('Close');
      // Finish through the real buttons.
      await f.locator('.plyFirst').getByRole('button', { name:/^Card/ }).tap();
      // 0. Before finishing: Play's Live stats counts the yards tap by range, from Classic's own reader.
      await tap('Live stats'); await sheet.locator('#plySheetName', { hasText:'Live stats' }).waitFor();
      const go = await sheet.locator('#stDist .stGo').evaluateAll(a => a.map(r => { const b = r.getBoundingClientRect(), l = r.querySelector('span'), v = r.querySelector('b');
        return { lab:l.textContent, val:v.textContent, bar:r.querySelector('em')?.style.width || '', left:b.left, right:b.right,
          clip:l.scrollWidth > l.clientWidth + 1 || v.scrollWidth > v.clientWidth + 1, fs:Math.min(parseFloat(getComputedStyle(l).fontSize), parseFloat(getComputedStyle(v).fontSize)) }; }));
      assert.deepEqual(go.map(x => [x.lab, x.val, x.bar]), [['125–150 yd','1 of 2','50%'], ['150–175 yd','2 of 4','50%']], `${tag}: Live stats by distance`);
      go.forEach(x => { assert.ok(!x.clip, `${tag}: by-distance text clipped (${x.lab})`); assert.ok(x.left >= 0 && x.right <= width + .5, `${tag}: by-distance row off screen`); assert.ok(x.fs >= 11, `${tag}: by-distance type ${x.fs}px`); });
      assert.equal(await sheet.locator('#stDist .stHead b').innerText(), '6 shots', `${tag}: six shots carry a yards tap and a play at the green`);
      assert.match(await sheet.locator('#stDist .plyHint, #stDist p').last().innerText(), /1 more had no shot at the green\.$/, `${tag}: the dead drive is set aside`);
      assert.ok(await run(() => document.documentElement.scrollWidth <= innerWidth), `${tag}: Live stats scrolls sideways`);
      // The putting and miss cards beside it are as they were.
      assert.deepEqual(await sheet.locator('.scTiles b').allInnerTexts(), ['+6','1/2','3/8','1/5'], `${tag}: Live stats tiles`);
      await sheet.getByRole('button', { name:'Scorecard', exact:true }).tap(); await sheet.locator('#plySheetName', { hasText:'Scorecard' }).waitFor();
      await tap('Finish and save round'); await tap('Finish round');
      await sheet.locator('#plySheetName', { hasText:/^Round/ }).waitFor();

      // 1. The saved card: one card, the fields and codes Classic's own live card writes.
      const rounds = (await state(p)).rounds;
      assert.equal(rounds.length, held.length + 1, `${tag}: one card added by Finish`);
      assert.deepEqual(rounds.slice(0, -1), held, `${tag}: the cards already held are untouched`);
      const card = rounds.at(-1), h = card.holes;
      assert.equal(card.score, 42); assert.equal(card.par, 36); assert.equal(card.putts, null, `${tag}: putts are not totalled from eight of nine holes`);
      assert.equal(h.length, 9);
      assert.deepEqual(h[0], { n:1, par:5, s:6, putts:2, ay:'f', gir:false, gmiss:'S', fw:true, app:'7-iron' });
      assert.deepEqual(h[1], { n:2, par:4, s:6, putts:2, gir:false, gmiss:'L', fw:false, fmiss:'OB' });
      assert.deepEqual(h[2], { n:3, par:3, s:3, putts:2, ay:'e', gir:true });
      assert.deepEqual(h[6], { n:7, par:5, s:7, putts:2, ay:'f', gir:false, noshot:true });
      assert.deepEqual(h[7], { n:8, par:4, s:4 }, `${tag}: a score-only hole carries nothing it was not given`);
      // 2. Exactly once: handing Classic the same finished round again adds nothing.
      const play = () => run(() => JSON.parse(localStorage.getItem('chq2.playStateV1')));
      const again = await run((el, rec) => parent.todayFinish(rec), (await play()).saved.at(-1));
      assert.equal(again, true, `${tag}: a repeat is accepted quietly`);
      assert.equal((await state(p)).rounds.length, held.length + 1, `${tag}: a repeat finish does not add a second card`);
      const ps = await play();
      assert.equal(ps.saved.length, 1, `${tag}: Play keeps one saved round`);
      assert.equal(ps.saved[0].todayId, card.todayId, `${tag}: Play and Classic name the round by the same id`);
      assert.equal(Object.values(ps.drafts).filter(d => Object.keys(d.scores || {}).length).length, 0, `${tag}: the draft is gone, so nothing is left to finish twice`);

      // 3. Classic reads it. Rounds: the by-distance table, each cell from its own node.
      await p.goto(url + '?classic'); await ready(p);
      await p.locator('#nav [data-view="rounds"]').click(); await p.waitForSelector('#appdist');
      const cells = () => p.evaluate(() => [...document.querySelectorAll('#appdist tr')].slice(1).map(tr => [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim())));
      assert.deepEqual(await cells(), [['125–150 yd','2','1/2 50%','1','+0.50'], ['150–175 yd','4','2/4 50%','1','+0.25']], `${tag}: by-distance table on Rounds`);
      assert.match(await p.locator('#appdist').innerText(), /1 more had no play at the green/, `${tag}: the dead drive is set aside, not a missed green`);
      const fits = async what => { await p.waitForTimeout(300);
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tag}: sideways scroll on ${what}`);
        const t = await p.locator('#appdist table').evaluate(t => ({ w:t.scrollWidth, c:t.parentElement.clientWidth }));
        assert.ok(t.w <= t.c + 1, `${tag}: distance table wider than its card on ${what}`); };
      await fits('Rounds');
      // The round card: the same table once, and the stroke book over the eight holes with a putt count.
      await p.evaluate(() => { const el = [...document.querySelectorAll('#view [data-action]')].find(e => /Shadow Wood/.test(e.innerText) && /round/.test(e.dataset.action)); el.click(); });
      await p.waitForSelector('#roundbook');
      assert.equal(await p.locator('#appdist').count(), 1, `${tag}: one distance table on the round card`);
      assert.deepEqual(await cells(), [['125–150 yd','2','1/2 50%','1','+0.50'], ['150–175 yd','4','2/4 50%','1','+0.25']], `${tag}: by-distance table on the round card`);
      const rows = await p.evaluate(() => [...document.querySelectorAll('#roundbook .sbr')].map(r => ({ a:r.dataset.area, v:r.querySelector('.sbv').innerText.trim(),
        top:r.classList.contains('top'), clip:r.querySelector('.sbl').scrollWidth > r.querySelector('.sbl').clientWidth + 1, right:r.getBoundingClientRect().right })));
      assert.deepEqual(rows.map(x => [x.a, x.v]), [['tee','+3.0'],['app','+3.0'],['short','+1.0'],['putt','\u22121.0']], `${tag}: stroke book for the round`);
      assert.deepEqual(rows.filter(x => x.top).map(x => x.a), [], `${tag}: a tie for most strokes marks neither`);
      rows.forEach(x => assert.ok(!x.clip && x.right <= width + 1, `${tag}: book row fits`));
      assert.match((await p.locator('#roundbook').innerText()).replace(/\s+/g, ' '), /\+6\.0 to par over 8 holes/, `${tag}: the score-only hole is left out, not counted as zero`);
      await fits('the round card');
      // Reading changed nothing.
      assert.deepEqual((await state(p)).rounds, rounds, `${tag}: the card is unchanged by being read`);
      assert.deepEqual(errs, [], `${tag}: page errors ${errs.join(' | ')}`);
      out.push(tag); await ctx.close();
    }
    console.log('PASS a round finished in Play reaches the saved card, the by-distance table and the stroke book once, at ' + out.join(', '));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
