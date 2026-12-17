'use strict';
// Project the rendered tracer into the actual lens. A correct simulation
// can still look reversed if the camera orbits past a bending shot.
const assert = require('node:assert/strict');
global.window = global;
require('../links-v4/engine.js');
require('../links-v4/world.js');
require('../links-v4/cinema.js');
const field = {clientWidth: 390, clientHeight: 610};
global.document = {getElementById: () => field};

function course(id, length, club) {
  const g = new LinksEngine({id, center: [0, 0],
    holes: [{n: 1, par: 4, path: [[0, 0], [length, 0]]}]});
  g.s.wind = {mph: 0, from: 0};
  g.club(club);
  return g;
}
const tee = course('tee', .0034, 'Dr');
const approach = course('approach', .00074, '56°');
function frameAt(g, a, mode, f) {
  const base = viewCamera(g, 'ball', a, ang(g.s.ball, g.s.lineAim));
  const ms = Cinema.duration(a);
  let lo = 0, hi = ms, v;
  for (let i = 0; i < 25; ++i) {
    const t = (lo + hi) / 2;
    v = Cinema.frame(a, base, t, ms, mode);
    if (v.f < f) lo = t;
    else hi = t;
  }
  const l = lens(field.clientWidth, field.clientHeight, v.cam);
  const project = k => l.proj(...Cinema.flightPoint(a, k, l.ground));
  const [x, y] = project(f);
  assert.ok(x > 8 && x < field.clientWidth - 8 && y > 8 && y < field.clientHeight - 8);
  if (LinksHinge) assert.ok(x > LinksHinge.right + 8, 'keep the ball clear of the hinge');
  return {x, y, dx: x - project(f - .04)[0], mark: l.proj(a.land), yaw: v.cam.a};
}
for (const hinge of [null, {left: 368, right: 390}]) {
  global.LinksHinge = hinge;
  if (hinge) Object.assign(field, {clientWidth: 758, clientHeight: 380});
  for (const mode of ['director', 'chase']) {
    for (const traj of [-1, 0, 1]) {
      for (const shape of [-3, -1, 0, 1, 3]) {
        const a = tee.drawPreview({phase: 'through', power: 1, start: -shape * .9, shape, traj});
        for (const f of [.42, .57, .65, .83, .95]) {
          const {dx} = frameAt(tee, a, mode, f);
          assert.ok(shape === 0 ? Math.abs(dx) < .65 : shape * dx > 0,
            mode + ' at ' + f + ' reversed shape ' + shape + ' with dx ' + dx);
        }
      }
    }
    for (const side of [-1, 0, 1]) {
      const a = approach.drawPreview({phase: 'through', power: 1, start: 0, shape: 0, traj: 1,
        spin: true, spinSide: side * .85, spinStrength: 1});
      assert.ok(a.kick && a.checkBack > 0);
      const base = viewCamera(approach, 'ball', a, ang(a.b, a.land));
      base.focus = .555;
      const launch = ms => {
        const v = Cinema.frame(a, base, ms, Cinema.duration(a), mode);
        const l = lens(758, 380, v.cam);
        return l.proj(...Cinema.flightPoint(a, v.f, l.ground));
      };
      assert.ok(D(launch(258), launch(259)) < 1, 'smooth handoff to the flight camera');
      const kick = frameAt(approach, a, mode, 7 / 6);
      const stop = frameAt(approach, a, mode, 4 / 3);
      assert.ok(stop.y > kick.y + 8, 'check comes back toward the player');
      const dx = stop.x - kick.x;
      assert.ok(side === 0 ? Math.abs(dx) < .5 : dx * side > 8, 'check follows the flick');
      assert.deepEqual(kick, frameAt(approach, a, mode, 7 / 6), 'seeking preserves the same frame');
    }
  }
}
// A low pitch and a drive should not play out at almost identical speeds.
// Hold the strike and landing fixed to test the presentation independently.
const chipGame = course('pitch', 27 / 121000, '56°');
const pitch = {
  b: [0, 0], land: [27, 0], end: [30, 0], curve: 0, rgt: [0, -1],
  apex: 4, carry: 27, roll: 3, ground: 'Firm', lieLand: 'green', runOut: true
};
const drive = {...pitch, carry: 267, apex: 41, roll: 2, runOut: false, lieLand: 'rough'};
assert.ok(Cinema.duration(pitch) < Cinema.duration(drive) * .7);
assert.ok(Cinema.duration({...pitch, apex: 10}) > Cinema.duration(pitch) + 300,
  'a lob stays in the air longer than a low shot with matching carry');
global.LinksHinge = null;
Object.assign(field, {clientWidth: 660, clientHeight: 377});
for (const mode of ['director', 'chase']) {
  const peak = frameAt(chipGame, pitch, mode, .5);
  const flagHeight = cl(peak.mark[2] * 2.6, 24, 46);
  assert.ok(peak.y + 7 < peak.mark[1] - flagHeight, 'ball clears the projected flag at the apex');
  for (const curve of [-.7, 0, .7]) {
    const shot = {...pitch, curve};
    const land = frameAt(chipGame, shot, mode, 1);
    const stop = frameAt(chipGame, shot, mode, 4 / 3);
    assert.ok(stop.y < land.y - 20, 'visible forward roll');
    assert.ok(D(land.mark, stop.mark) < 8, 'steady landing point');
    assert.ok(Math.abs(land.yaw - stop.yaw) < .002, 'avoid orbiting during a short bounce');
    if (!curve) assert.ok(Math.abs(land.x - stop.x) < .5, 'a straight shot stays on its line');
  }
}
console.log('PASS Director and Chase tracer, 300 projections, 12 spin checks, hinge, replay, pitch timing and bounce');
