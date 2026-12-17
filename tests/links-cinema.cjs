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
  return {x, y, dx: x - project(f - .04)[0]};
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
console.log('PASS Director and Chase tracer, 300 projections, 12 spin checks, hinge and replay');
