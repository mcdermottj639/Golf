'use strict';
// LAB check · real elevation data and the flag-gated green tilt.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..'), dir = path.join(root, 'data/links-elevation');
const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
let holes = 0, withElev = 0, fits = 0, usable = 0;
const store = {};
const ctx = vm.createContext({window: {}, console, Math, performance: {now: () => 0}, document: {readyState: 'complete', getElementById: () => null},
  localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }},
  fetch: async u => { const f = path.join(root, 'links-v4', u); return fs.existsSync(f) ? {ok: true, json: async () => JSON.parse(fs.readFileSync(f, 'utf8'))} : {ok: false}; }});
ctx.window = ctx;
for (const f of ['engine.js', 'elevation.js']) vm.runInContext(fs.readFileSync(path.join(root, 'links-v4', f), 'utf8'), ctx);
const E = ctx.LinksElevation;
// Staleness guard (added Dec 28 after main v339 retraced Shadow Wood and left both files describing
// the old routes): the stored profile must have exactly the samples the CURRENT route gives at 25 yd.
// A course whose map is redrawn fails here until `node lab/build-elevation.cjs <id> --force` is run.
const samples = pts => { let n = 1, carry = 0; for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); let d = 25 - carry; while (d < L) { n++; d += 25; } carry = (carry + L) % 25; } return n + 1; };
const stale = [];
for (const [id, cov] of Object.entries(index.courses)) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
  assert.equal(d.id, id); assert.equal(d.schema, 1); assert.match(d.source.dataset, /USGS/); assert.match(d.source.fetched, /^\d{4}-\d\d-\d\d$/);
  holes += cov.holes; withElev += cov.withElevation; fits += cov.withGreenFit;
  const pack = JSON.parse(fs.readFileSync(path.join(root, 'data/course-prep/packs', id + '.json'), 'utf8'));
  for (const [n, h] of Object.entries(d.holes)) {
    const eh = new ctx.LinksEngine(pack, +n).hole;
    if (samples(eh.path.slice(0, -1).concat([eh.pin])) !== h.profile.length) stale.push(id + ' ' + n);
    if (h.green) assert.equal(h.green.mapped, !eh.green.drawn, id + ' ' + n + ': the file and the map agree on whether the green is outlined');
    assert.ok(Number.isFinite(h.tee) && Number.isFinite(h.pin) && h.profile.length >= 2, id + ' ' + n);
    assert.ok(Math.abs(h.change - (h.pin - h.tee)) < .11 && Math.abs(h.change) < 400, id + ' ' + n + ' change');
    if (h.green) { assert.ok(h.green.n >= 12 && h.green.falls >= 0 && h.green.falls < 360); if (E.tilt(h)) usable++; }
  }
}
assert.ok(withElev / holes > .9, 'elevation coverage');
assert.deepEqual(stale, [], 'every profile matches the route in the current map');
(async () => {
  // Known hole: Sterling Farms 1 plays downhill (the standing plan says so).
  const pack = JSON.parse(fs.readFileSync(path.join(root, 'data/course-prep/packs/sterling-farms.json'), 'utf8'));
  const mk = n => new ctx.LinksEngine(pack, n);
  let g = mk(1); const seeded = g.hole, seedSlope = JSON.stringify(seeded.slope);
  let late = 0;
  assert.equal(E.apply(g, () => late++), seeded, 'not loaded yet: seeded hole');
  await E.load('sterling-farms'); await new Promise(r => setTimeout(r, 5));
  assert.equal(late, 0, 'flag off: no late restart');
  const e = E.hole('sterling-farms', 1);
  assert.ok(e.change < -30, 'Sterling 1 falls from tee to green'); assert.match(E.label(e), /^Real ↓\d+ ft$/);
  // Flag off: the game is unchanged.
  g = mk(1); assert.equal(E.apply(g), seeded); assert.equal(JSON.stringify(g.hole.slope), seedSlope);
  // Flag on: measured tilt, clamped, on a twin. The seeded hole is untouched.
  assert.ok(E.set(true)); assert.equal(JSON.parse(store['chqlinks:flags']).realGreens, true);
  g = mk(1); const twin = E.apply(g);
  assert.notEqual(twin, seeded); assert.equal(g.hole, twin); assert.equal(twin.seeded, seeded); assert.equal(E.apply(mk(1)), twin, 'stable twin');
  assert.equal(JSON.stringify(seeded.slope), seedSlope);
  assert.ok(Math.hypot(twin.slope.bx, twin.slope.by) <= .0401 && Math.abs(twin.slope.dome) <= .02);
  const s = g.slope(g.hole.gc), fall = (Math.atan2(s[0], s[1]) * 180 / Math.PI + 360) % 360;
  assert.ok(Math.abs(fall - e.green.falls) < 2, 'engine slope falls the measured way');
  // A ball left alone on the measured green drifts the measured way.
  E.set(false); assert.equal(store['chqlinks:flags'], '{}'); assert.equal(E.apply(mk(1)), seeded);
  // A missing course never throws and never changes the game.
  assert.equal(await E.load('no-such-course'), null); assert.equal(E.hole('no-such-course', 1), null); assert.equal(E.label(null), '');
  console.log(JSON.stringify({courses: Object.keys(index.courses).length, holes, withElevation: withElev, greenFits: fits, usableGreenTilts: usable}));
})().catch(e => { console.error(e); process.exit(1); });
