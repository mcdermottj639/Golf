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
const normal = LinksEngine.gesture([[0,0],[0,100],[0,0],[0,-150],[0,-119]]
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

// Reconstructed approaches from the course map. These are sample positions,
// not recorded shots. Test the mowing distances against actual green edges.
const sterling=require('../data/course-prep/packs/sterling-farms.json');
function approach(n,bearing,yards){
  const game=new LinksEngine(sterling,n);
  const {pin,tee}=game.hole;
  const p=point(pin,ang(tee,pin)+bearing,0,-yards);
  game.bag.push({...game.bag.at(-1),id:'60°',carry:60,roll:5,cons:0,sideSD:0});
  game.s.ball=p;
  game.s.lie=game.lie(p);
  Weather.apply(game,'dynamic');
  game._setup();
  return game;
}
const lies=[approach(1,0,14),approach(3,-.14,101),approach(4,1.19,26)];
const [fringe,light,deep]=lies;
assert.deepEqual(lies.map(g=>g.lieName()),['Fringe','First cut','Deep rough']);
const capacity=lies.map(g=>g.fullCarry(g.bag.at(-1)));
assert.ok(capacity[0]>capacity[1]&&capacity[1]>capacity[2]);
for(const game of lies){
  const start=game.s.ball.slice(),lie=game.lieDetail();
  const power=game.approachPower(),preview=game.preview(power);
  assert.equal(preview.lieDepth,lie.depth);
  assert.equal(preview.lie,'green');
  assert.deepEqual(game.s.ball,start);
  assert.equal(game.s.strokes,0);
  assert.deepEqual(game.lieDetail(),lie);
  const original=game.s.weather;
  for(let i=0;i<10;i++){
    game.s.shots.push({});
    const current=Weather.apply(game);
    for(const field of ['green','sky','ground','sun'])assert.equal(current[field],original[field]);
    assert.ok(Math.abs(current.mph-original.mph)<=4);
  }
  game.s.shots.length=0;
  Weather.apply(game);
  assert.deepEqual(game.s.weather,original);
}
assert.ok(fringe.approachPower()<.23,'allow for the firm forward roll');
const running=fringe.preview(.22);
assert.ok(running.roll>2&&D(running.end,fringe.hole.pin)>1,'a forecast travels past the pin');
const played=fringe.hit({power:.22,grade:'PURED'});
assert.equal(played.holed,false);
assert.deepEqual(played.end,running.end);
assert.equal(played.lieDepth,.04);
assert.equal(fringe.retry(),true);
assert.equal(fringe.lieName(),'Fringe');
assert.deepEqual(fringe.preview(.22).end,running.end);
const clean=fringe.preview(.24);
fringe.s.weather.green='Soft';
assert.ok(fringe.preview(.24).roll<clean.roll);
assert.ok(deep.preview(.52).roll>0);
const short=approach(3,-.14,101);
short.s.wind={from:ang(short.s.ball,short.hole.pin),mph:15};
short.club('50°');
const unadjusted=short.preview().carry;
assert.ok(unadjusted<short.left()-5);
const advised=short.approachPower();
assert.ok(short.preview(advised).carry>unadjusted);
assert.equal(short.s.shots.length,0);
console.log('PASS Sterling fringe, first cut, deep rough, weather continuity, approach suggestions and chip rollout');
