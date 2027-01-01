'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../links-v4/engine.js');
require('../links-v4/world.js');
const read=(height,side=0,spin=false,pull=86,delay=10,full=100)=>{
  const m=full/100;
  const points=[[0,0],[0,pull],[0,0],[side,-height]];
  if(spin)points.push([side,-height+21]);
  return LinksEngine.gesture(points.map(([x,y],i)=>({x:x*m,y:y*m,t:i*delay})),full)
};
const stock=read(146);
assert.deepEqual(stock,read(146,0,false,86,320),'time alone has no effect');
assert.equal(stock.power,.86);
assert.equal(read(146,0,false,135).power,1.1);
assert.equal(read(146,0,false,15).power,.15);
assert.equal(read(146,0,false,15,10,72).power,.15);
assert.equal(LinksEngine.gesture([{x:5,y:0},{x:6,y:9}],100),null);
assert.equal(LinksEngine.gesture([{x:0,y:0},{x:0,y:80},{x:50,y:78}],100).phase,'back');
assert.equal(LinksEngine.gesture([{x:0,y:0},{x:0,y:80},{x:0,y:50}],100,true).phase,'back');
const putt=LinksEngine.gesture([{x:0,y:0},{x:0,y:80},{x:0,y:-50}],100,true);
assert.equal(putt.power,.8);
assert.equal(putt.start,0);
assert.equal(putt.spin,undefined);
for(const size of [88,110,145]){
  for(const [height,traj] of [[8,-1],[104,-1],[118,0],[202,0],[224,1]]){
    for(const side of [-22,0,22]){
      const r=read(height,side,true,86,10,size);
      assert.equal(r.traj,traj);assert.equal(r.spin,traj!==-1);
      assert.equal(Math.sign(r.shape),side?-Math.sign(side):0);assert.ok(Math.abs(r.start)<=5.2)
    }
  }
}
assert.deepEqual([109,110,209,210].map(h=>read(h).traj),[-1,0,0,1]);
// The same stroke stays in the same band for a different club power,
// start height, sampling rate or screen shape.
for(const [full,rise] of [[68,210],[137,417],[110,300],[55,140]]){
  for(const [fraction,expected] of [[.40,-1],[.48,0],[.8,0],[.9,1]]){
    for(const power of [.3,.9]){
      const stroke=LinksEngine.gesture([{x:0,y:0},{x:0,y:power*full},{x:0,y:-fraction*rise}],full,false,rise);
      assert.equal(stroke.traj,expected);
      assert.ok(Math.abs(stroke.power-power)<1e-8);
    }
  }
}
const swing=(pullX,finishX,flickX=0,flickY=0,crossX=0,height=150)=>{
  const points=[[0,0],[pullX,100],[crossX,0],[finishX,-height]];
  if(flickY)points.push([finishX+flickX,-height+flickY]);
  return LinksEngine.gesture(points.map(([x,y])=>({x,y})),100);
};
for(const sign of [-1,1]){
  const gentle=swing(0,14*sign),inside=swing(-18*sign,14*sign);
  assert.ok(gentle.shape*sign<0&&gentle.start*sign>0);
  assert.ok(inside.shape*sign<gentle.shape*sign);
  assert.ok(inside.pathDeg*sign>gentle.pathDeg*sign);
  assert.equal(inside.g,'PURED');
  assert.equal(swing(14*sign,14*sign).shape,0,'parallel return');
  assert.equal(swing(-55*sign,55*sign).shape,-3*sign,'bounded hook or slice');
  const steered=swing(0,14*sign,0,0,9*sign);
  assert.equal(steered.shape,gentle.shape);assert.ok(steered.start*sign>gentle.start*sign);
  for(const side of [-1,0,1]){
    const spun=swing(-18*sign,14*sign,side*20,28);
    for(const k of ['power','start','traj','shape','g','pathDeg'])assert.equal(spun[k],inside[k],k);
    assert.ok(spun.spin);assert.equal(Math.sign(spun.spinSide),side);
  }
}
// Jack's note, Dec 26: "Cut swings seem off in links". A pull that drifts to
// the finish side must keep a clear sweep's bend. Vertical returns stay straight.
for(const sign of [-1,1]){
  const clean=swing(0,34*sign),drifted=swing(16*sign,34*sign);
  assert.ok(drifted.shape*sign<0&&Math.abs(drifted.shape)>Math.abs(clean.shape)*.8,'drift keeps the bend');
  assert.equal(swing(30*sign,30*sign).shape,0,'a parallel return never bends');
  assert.equal(swing(30*sign,20*sign).shape,0,'a small return toward the ball never bends');
}
assert.equal(swing(0,0,1,9).spin,false,'finger jitter');
assert.equal(swing(0,0,42,20).spin,false,'sideways scrub');
assert.equal(swing(0,0,2,22).spinSide,0,'straight flick tolerance');
assert.equal(swing(0,0,0,22,0,28).spin,false,'low runner');
const gesture=xy=>LinksEngine.gesture(xy.map(([x,y])=>({x,y})),100);
const chip=gesture([[0,0],[0,18],[0,0],[8,-120],[44,20]]);
assert.ok(chip.spin&&chip.power===.18&&chip.spinSide>0,'long flick preserves a chip');
const flatTop=[[0,0],[0,90],[0,0],[14,-2],[35,-2],[55,-2]];
assert.equal(gesture(flatTop).shape,gesture([...flatTop,[55,-1]]).shape);
const punch=LinksEngine.gesture([{x:0,y:0},{x:0,y:100},{x:0,y:56}],100);
assert.ok(punch.punch&&punch.power===.8&&punch.traj===-1);
// A synthetic flat green centred 90 yards from the tee isolates rollout.
const game=new LinksEngine({id:'test',center:[0,0],holes:[{n:1,par:3,path:[[0,0],[.00074,0]]}]});
game.s.wind={mph:0,from:0};game.club('56°');
const before=JSON.stringify(game.s);
const low=game.drawPreview(read(9,0,false,100)),mid=game.drawPreview(read(142,0,false,100));
const high=game.drawPreview(read(225,0,false,100)),spin=game.drawPreview(read(225,0,true,100));
assert.ok(low.apex<mid.apex&&mid.apex<high.apex);
assert.ok(high.roll<mid.roll&&mid.roll<low.roll);
assert.equal(spin.lieLand,'green');assert.ok(spin.checkBack>0&&spin.checkBack<=3.6);
assert.equal(spin.carry,high.carry);
assert.ok(spin.end[1]<spin.land[1]&&high.end[1]>=high.land[1]);
assert.ok(game.drawPreview(read(10,22)).curve<0&&game.drawPreview(read(225,-22)).curve>0);
const checked=(side,down=36)=>game.drawPreview(swing(0,0,side,down,0,225));
const left=checked(-25),right=checked(25),straight=checked(0);
assert.ok(straight.checkBack>spin.checkBack,'a longer flick adds bite');
assert.ok(left.end[0]<left.land[0]&&right.end[0]>right.land[0]);
for(const a of [left,straight,right]){
  assert.deepEqual(a.land,high.land);
  assert.ok(a.kick[1]>a.land[1]&&a.end[1]<a.land[1]);
  assert.ok(D(fly(a,7/6)[0],a.kick)<1e-7);
  assert.ok(D(fly(a,4/3)[0],a.end)<1e-7);
  assert.equal(a.lie,'green');
}
assert.equal(game.drawPreview({...swing(0,0,0,36),g:'STRUCK'}).checkBack,0);
assert.equal(JSON.stringify(game.s),before,'previews leave live shot planning unchanged');
game.club('Dr');assert.equal(game.drawPreview(read(225,0,true)).checkBack,0);
game.club('56°');game.s.lie='rough';assert.equal(game.drawPreview(read(225,0,true)).checkBack,0);
game.s.lie='tee';
const input=swing(0,0,25,36,0,225);
game.s.shape=input.shape;game.s.traj=input.traj;
game.s.club.cons=game.s.club.sideSD=0;
const actual=game.hit({...input,grade:input.g});
assert.deepEqual(actual.land,right.land);
assert.deepEqual(actual.end,right.end);
assert.deepEqual(actual.kick,right.kick);
console.log('PASS Draw · three scales, mirrored swing paths, loft boundaries, directional spin, preview, scoring, replay and putting');
