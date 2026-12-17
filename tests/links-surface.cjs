'use strict';
// Keep club, power, aim, wind and dispersion fixed while changing one
// surface. These are gameplay comparisons, independent of personal data.
const assert = require('node:assert/strict');
global.window = global;
require('../links-v4/engine.js');
require('../links-v4/world.js');
require('../links-v4/weather.js');
const game = new LinksEngine({id:'surfaces',center:[0,0],holes:[
  {n:1,par:3,path:[[0,0],[.00074,0]]}
]});
const s = game.s;
Weather.apply(game,'calm');
game.club('56°');
const normal = LinksEngine.gesture([[0,0],[0,100],[0,0],[0,-60],[0,-29]]
  .map(([x,y])=>({x,y})),100);
const shot = (green,options={})=>{
  s.weather.green=green;
  return game.drawPreview({...normal,...options});
};
const bag = JSON.stringify(game.bag);
s.lie='fairway';
const soft=shot('Soft'),check=shot('Normal'),firm=shot('Firm');
assert.ok(check.checkBack>0&&soft.checkBack>0&&firm.runOut);
assert.equal(firm.checkBack,0);
assert.ok(check.end[1]<check.land[1]&&firm.end[1]>firm.land[1]);
assert.deepEqual(firm.land,check.land);
assert.deepEqual(soft.land,check.land);
const softNoSpin=shot('Soft',{spin:false}),firmNoSpin=shot('Firm',{spin:false});
assert.ok(firmNoSpin.roll>softNoSpin.roll&&firmNoSpin.roll>firm.roll);
assert.ok(fly(firmNoSpin,13/12)[1]>fly(softNoSpin,13/12)[1]);
assert.ok(D(fly(firm,4/3)[0],firm.end)<1e-6);
assert.equal(fly(firm,7/6)[1]<1e-7,true);
const base = shot('Normal');
for(const lie of ['rough','bunker']){
  s.lie=lie;
  const recovery=shot('Normal');
  assert.equal(recovery.from,lie);
  assert.ok(recovery.carry<base.carry&&recovery.sl>base.sl);
  assert.ok(shot('Normal',{g:'STRUCK'}).carry<recovery.carry);
  assert.ok(shot('Normal',{traj:-1,spin:false}).carry<recovery.carry);
  assert.equal(recovery.checkBack,0);
  const wedgeRetention=game.fullCarry()/s.club.carry;
  game.club('Dr');
  assert.ok(game.fullCarry()/s.club.carry<wedgeRetention);
  game.club('56°');
}
s.lie='rough';
const dry=game.fullCarry();
Weather.apply(game,'rain');
assert.ok(game.fullCarry()<dry);
assert.equal(JSON.stringify(game.bag),bag);
assert.equal(s.strokes,0);
// Use mapped polygons to check first contact and roll across a bunker edge.
function range(kind,front){
  const pack={id:'range',center:[0,0],holes:[{n:1,par:3,path:[[0,0],[.0012,0]]}],
    features:[{kind,path:[[front,-.0002],[.0009,-.0002],[.0009,.0002],[front,.0002]]}]};
  const g=new LinksEngine(pack);
  Weather.apply(g,'calm');g.club('56°');
  return g.preview(1);
}
const sand=range('bunker',.00061),rough=range('fairway',.0008),cut=range('fairway',.00061);
assert.equal(sand.lieLand,'bunker');assert.equal(sand.roll,0);
assert.equal(rough.lieLand,'rough');assert.equal(cut.lieLand,'fairway');
assert.ok(rough.roll<cut.roll&&rough.roll>sand.roll);
const entry=range('bunker',.000705);
assert.equal(entry.lieLand,'rough');assert.equal(entry.lie,'bunker');
assert.ok(entry.roll<rough.roll);
console.log('PASS simulated carry, contact, dispersion, directional check, firm skid, damp rough and mapped bunker entry');
