'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../links-v4/engine.js');
const read=(height,side=0,spin=false,pull=86,delay=10,full=100)=>{
  const m=full/100;
  const points=[[0,0],[0,pull],[0,0],[side,-height]];
  if(spin)points.push([side,-height+21]);
  return LinksEngine.gesture(points.map(([x,y],i)=>({x:x*m,y:y*m,t:i*delay})),full)
};
const stock=read(46);
assert.deepEqual(stock,read(46,0,false,86,320),'time alone has no effect');
assert.equal(stock.power,.86);
assert.equal(read(46,0,false,135).power,1.1);
assert.equal(read(46,0,false,15).power,.2);
assert.equal(LinksEngine.gesture([{x:5,y:0},{x:6,y:9}],100),null);
assert.equal(LinksEngine.gesture([{x:0,y:0},{x:0,y:80},{x:50,y:78}],100).phase,'back');
assert.equal(LinksEngine.gesture([{x:0,y:0},{x:0,y:80},{x:0,y:50}],100,true).phase,'back');
const putt=LinksEngine.gesture([{x:0,y:0},{x:0,y:80},{x:0,y:-50}],100,true);
assert.equal(putt.power,.8);
assert.equal(putt.start,0);
assert.equal(putt.spin,undefined);
for(const size of [88,110,145]){
  for(const [height,traj] of [[8,-1],[48,0],[85,1]]){
    for(const side of [-22,0,22]){
      const r=read(height,side,true,86,10,size);
      assert.equal(r.traj,traj);assert.equal(r.spin,traj!==-1);
      assert.equal(Math.sign(r.shape),Math.sign(side));assert.ok(Math.abs(r.start)<=5.2)
    }
  }
}
// A synthetic flat green centred 90 yards from the tee isolates rollout.
const game=new LinksEngine({id:'test',center:[0,0],holes:[{n:1,par:3,path:[[0,0],[.00074,0]]}]});
game.s.wind={mph:0,from:0};game.club('56°');
const before=JSON.stringify(game.s);
const low=game.drawPreview(read(9,0,false,100)),mid=game.drawPreview(read(42,0,false,100));
const high=game.drawPreview(read(85,0,false,100)),spin=game.drawPreview(read(85,0,true,100));
assert.ok(low.apex<mid.apex&&mid.apex<high.apex);
assert.ok(high.roll<mid.roll&&mid.roll<low.roll);
assert.equal(spin.lieLand,'green');assert.ok(spin.checkBack>0&&spin.checkBack<=3.6);
assert.equal(spin.carry,high.carry);
assert.ok(spin.end[1]<spin.land[1]&&high.end[1]>=high.land[1]);
assert.ok(game.drawPreview(read(10,-22)).curve<0&&game.drawPreview(read(85,22)).curve>0);
assert.equal(JSON.stringify(game.s),before,'previews leave live shot planning unchanged');
game.club('Dr');assert.equal(game.drawPreview(read(85,0,true)).checkBack,0);
game.club('56°');game.s.lie='rough';assert.equal(game.drawPreview(read(85,0,true)).checkBack,0);
console.log('PASS Draw, 27 shot shapes across three screen scales, timing independence, putting, cancellation, simulated check and preview isolation');
