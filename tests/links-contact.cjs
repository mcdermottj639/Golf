'use strict';
// Exercise the same course geometry, engine result and flight interpolation
// used by a live round. Hold the strike constant to isolate surface effects.
const assert = require('node:assert/strict');
global.window = global;
require('../links-v4/engine.js');
require('../links-v4/world.js');

const close = (v, target, label) =>
  assert.ok(Math.abs(v - target) < 1e-7, label + ' (' + v + ' vs ' + target + ')');
const same = (p, q, label) => close(D(p, q), 0, label);
function course(bx = 0, by = 0) {
  const g = new LinksEngine({id: 'contact', center: [0, 0],
    holes: [{n: 1, par: 3, path: [[0, 0], [.00074, 0]]}]});
  g.hole.slope = {bx, by, dome: 0};
  g.s.wind = {mph: 0, from: 0};
  g.s.weather = {green: 'Normal', ground: 'Normal', roll: 1};
  return g;
}
function play(g, power) {
  const random = Math.random;
  // Zero Gaussian scatter in the engine's Box-Muller transform.
  Math.random = () => .25;
  try { return g.hit({power, grade: 'PURED'}); }
  finally { Math.random = random; }
}
const radius = .177 / 3; // Engine cup radius, feet to yards.
function putt(power, offset = 0, yards = 5, speed) {
  const g = course(), [x, y] = g.hole.pin;
  g.s.ball = [x, y - yards];
  g.s.lie = g.lie(g.s.ball);
  assert.equal(g.s.lie, 'green');
  g.practiceGreen = true; // A short miss must not trigger a gimme.
  g._setup();
  g.aim([x + offset, y]);
  if (speed) g.s.vPerfect = speed;
  const forecast = g.preview(power), a = play(g, power);
  assert.equal(a.putt, true);
  assert.equal(a.cupIndex, forecast.cupIndex);
  assert.equal(a.lipIndex, forecast.lipIndex);
  assert.equal(a.holed, a.cupIndex >= 0);
  assert.equal(a.lip, a.lipIndex >= 0);
  assert.equal(g.s.done, a.holed);
  assert.equal(g.s.strokes, 1);
  assert.deepEqual(a.pin, g.hole.pin);
  same(a.end, forecast.end, 'putt forecast');
  same(a.end, g.s.ball, 'putt score position');
  same(fly(a, 1)[0], a.end, 'putt replay endpoint');
  if (a.holed || a.lip) {
    const i = a.holed ? a.cupIndex : a.lipIndex;
    assert.ok(i > 0 && i < a.path.length - 1);
    assert.ok(D(a.path[i - 1], a.pin) > radius, 'approach before first contact');
    close(D(a.path[i], a.pin), radius, 'contact on the rim');
    same(fly(a, i / (a.path.length - 1))[0], a.path[i], 'rim clock');
  }
  return a;
}
const centre = putt(1);
assert.ok(centre.holed && !centre.lip);
assert.equal(centre.cupIndex, centre.path.length - 3);
same(centre.path[centre.cupIndex + 1], centre.pin, 'drop');
same(centre.end, centre.pin, 'holed endpoint');
const short = putt(.56);
assert.equal(short.cupIndex, -1);
assert.equal(short.lipIndex, -1);
assert.ok(short.end[1] < short.pin[1] - radius);
const hot = putt(1.1, 0, 12);
assert.ok(hot.lip && !hot.holed && hot.end[1] > hot.pin[1] + radius);
same(hot.path[hot.lipIndex + 2], hot.pin, 'fast centre skim crosses the opening');
// Stress the segment test. At 25 ft/s one integration step spans the
// entire cup, so neither endpoint lies inside it.
const skim = putt(1, 0, .25 / 3, 25);
assert.equal(skim.lipIndex, 1);
assert.equal(skim.cupIndex, -1);

const left = putt(1.05, -.053), right = putt(1.05, .053);
assert.ok(left.lip && right.lip && !left.holed && !right.holed);
assert.equal(left.lipIndex, right.lipIndex);
assert.equal(left.path.length, right.path.length);
for (let i = 0; i < left.path.length; i++) {
  close(left.path[i][0] + right.path[i][0], 2 * left.pin[0], 'mirrored turn');
  close(left.path[i][1], right.path[i][1], 'same forward progress');
}
for (const a of [left, right]) {
  const side = a === left ? -1 : 1;
  for (const p of a.path.slice(a.lipIndex, a.lipIndex + 5)) {
    close(D(p, a.pin), radius, 'edge putt wraps around the liner');
    assert.ok(side * (p[0] - a.pin[0]) > 0, 'rim contact stays on the struck side');
  }
  assert.ok(a.end[1] > a.pin[1] + radius, 'ball rolls clear');
}

function wedge(bx, by) {
  const g = course(bx, by);
  g.club('56°');
  const forecast = g.drawPreview({phase: 'through', power: 1, start: 0, shape: 0, traj: 0});
  const a = play(g, 1);
  assert.equal(a.lieLand, 'green');
  assert.equal(a.ground, 'Normal');
  assert.ok(!a.checkBack && !a.runOut && !a.holed);
  same(a.land, forecast.land, 'wedge pitch mark');
  same(a.rollBend, forecast.rollBend, 'forecast break');
  same(a.end, forecast.end, 'forecast finish');
  same(a.end, g.s.ball, 'played finish');
  same(fly(a, 1)[0], a.land, 'first ground contact');
  same(fly(a, 4 / 3)[0], a.end, 'roll stops at the recorded lie');
  return a;
}
const flat = wedge(0, 0), east = wedge(.03, 0), west = wedge(-.03, 0);
same(east.land, flat.land, 'slope does not bend the flight');
same(west.land, flat.land, 'opposite slope uses the same pitch mark');
close(flat.end[0], flat.land[0], 'flat green rolls straight');
assert.ok(east.end[0] > flat.end[0] && west.end[0] < flat.end[0]);
close(east.end[0] - flat.end[0], flat.end[0] - west.end[0], 'symmetric side break');
assert.ok(wedge(0, .03).roll > flat.roll && wedge(0, -.03).roll < flat.roll,
  'downhill lengthens the roll and uphill shortens it');
for (const a of [east, west]) {
  for (const t of [.1, .25, .5, .72, .95]) {
    const [p] = fly(a, 1 + t / 3);
    const forward = (p[1] - a.land[1]) / (a.end[1] - a.land[1]);
    const lateral = (p[0] - a.land[0]) / (a.end[0] - a.land[0]);
    close(lateral, forward ** 2, 'quadratic break from the incoming tangent');
  }
  const hop = t => fly(a, 1 + t / 3)[1];
  close(hop(0), 0, 'touchdown');
  close(hop(.5), 0, 'second contact');
  assert.ok(hop(.25) > hop(.6) && hop(.6) > 0, 'smaller second bounce');
  close(hop(.75), 0, 'ground roll');
}
console.log('PASS cup timing, early stop, fast skim, mirrored lip-outs, wedge break, forecast and two bounces');
