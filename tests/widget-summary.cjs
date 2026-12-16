// data/widget-summary.json: built from the published feeds with app.js's own rules,
// fed rounds only, small, and current with the feeds (rebuild after adding one).
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const W = require('../scripts/build-widget-summary.cjs');
const ROOT = path.join(__dirname, '..');

const fresh = JSON.parse(JSON.stringify(W.build('2026-01-01T00:00:00.000Z')));   // plain objects (built in a vm)
const committed = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/widget-summary.json'), 'utf8'));
// Freshness is reported, not enforced, so a feed pushed without a rebuild never blocks a deploy.
if (JSON.stringify({ ...committed, generatedAt: null }) !== JSON.stringify({ ...fresh, generatedAt: null }))
  console.warn('widget-summary: data/widget-summary.json is behind the feeds. Run node scripts/build-widget-summary.cjs');
else console.log('widget-summary: committed file matches the feeds');

// Every feed fetchFeed() loads is read, in the same order.
const files = W.feedFiles();
assert.ok(files.includes('coach-feed.json') && files.includes('range-20261117-feed.json'));
assert.strictEqual(files[0], 'coach-feed.json');

// Practice: the newest range day, the app's clean-shot cohort (Nov 17: 33 + 5 + 28 clean).
const p = fresh.practice;
assert.ok(p && /^\d{4}-\d{2}-\d{2}$/.test(p.date));
if (p.date === '2026-11-17') assert.strictEqual(p.clubs.reduce((n, c) => n + c.clean, 0), 66);
for (const c of p.clubs) {
  assert.deepStrictEqual(Object.keys(c).sort(), ['best5', 'captured', 'carry', 'clean', 'club', 'faceToPath', 'path'].sort());
  assert.ok(c.clean <= c.captured, c.club);
  if (c.clean === 0) assert.deepStrictEqual([c.carry, c.best5, c.path, c.faceToPath], [null, null, null, null], 'no clean shot means null, never 0');
  if (c.clean < 3) assert.strictEqual(c.best5, null, 'best-of needs 3+ clean shots');
}
assert.ok(typeof p.focus === 'string' && !p.focus.includes('\n'));

// The lifted rule is the app's: an explicit mishit and a clear top are cut, a fat shot is kept.
const ctxRules = (() => { const vm = require('vm'); const ctx = { S: { carries: [] } }; vm.createContext(ctx);
  vm.runInContext(['rangeShotMedian', 'isClearMishit'].map(W.lift).join('\n') + ';this.f=isClearMishit', ctx); return ctx.f; })();
const g = [{ carry: 150 }, { carry: 148 }, { carry: 152 }, { carry: 60 }, { carry: 120 }, { carry: 151, mishit: true }];
assert.deepStrictEqual(g.map(s => ctxRules(s, g)), [false, false, false, true, false, true]);

// Stats: fed outdoor rounds only, never a simulator card, newest first.
assert.strictEqual(fresh.stats.source, 'fed rounds only');
const sims = new Set();
for (const f of files) {
  const fp = path.join(ROOT, f); if (!fs.existsSync(fp)) continue;
  for (const e of JSON.parse(fs.readFileSync(fp, 'utf8')).entries || []) if (e.type === 'round' && e.round?.sim) sims.add(e.round.course + e.round.date);
}
for (const r of fresh.stats.rounds) {
  assert.ok(!sims.has(r.course + r.date), 'simulator round leaked: ' + r.course);
  assert.deepStrictEqual(Object.keys(r).sort(), ['course', 'date', 'fw', 'gir', 'nine', 'par', 'putts', 'score'].sort());
}
const dates = fresh.stats.rounds.map(r => r.date);
assert.deepStrictEqual(dates, dates.slice().sort().reverse());

// Small and private.
assert.ok(Buffer.byteLength(JSON.stringify(fresh)) < 50000);
assert.throws(() => W.check({ practice: { note: 'x' } }), /unexpected field/);
assert.throws(() => W.check({ stats: { rounds: [{ lat: 1 }] } }), /unexpected field/);
assert.throws(() => W.check({ x: 'y'.repeat(60000) }), /50 KB/);
console.log('widget-summary: ok');
