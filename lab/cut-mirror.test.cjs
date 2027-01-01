'use strict';
// LAB measurement for HQ-4aaad609 (cut swings in Play Links). Changes nothing.
// 1. A cut and the mirrored draw must read, fly and be filmed as mirror images.
// 2. Holds the v341 fix: a takeaway drifting toward the finish side keeps the bend.
const assert=require('node:assert/strict');
global.window=global;
require('../links-v4/engine.js');require('../links-v4/world.js');require('../links-v4/cinema.js');
global.document={getElementById:()=>({clientWidth:390,clientHeight:610})};
const full=130,rise=300;
function stroke(bx,fx,pull=.86*full,h=.6*rise){
  const P=[],N=12;
  for(let i=0;i<=N;i++)P.push({x:bx*i/N,y:pull*i/N,t:i*8});
  for(let i=1;i<=N;i++)P.push({x:bx+(fx-bx)*i/N,y:pull-(h+pull)*i/N,t:(N+i)*8});
  return P}
const read=(bx,fx)=>LinksEngine.gesture(stroke(bx,fx),full,false,rise);
for(const [bx,fx] of [[0,-20],[0,-40],[0,-70],[10,-20],[20,-40],[30,-60],[-15,-30]]){
  const cut=read(bx,fx),draw=read(-bx,-fx);
  assert.ok(cut.shape>=0&&Math.abs(cut.shape+draw.shape)<1e-9&&Math.abs(cut.start+draw.start)<1e-9&&cut.g===draw.g,
    'reader mirrors '+bx+','+fx);
  assert.ok(cut.start<0,'a cut starts left of the line');
}
function play(len,club,shape,start){
  const g=new LinksEngine({id:'m',center:[0,0],holes:[{n:1,par:4,path:[[0,0],[len,0]]}]});
  g.s.wind={mph:0,from:0};g.s.weather={green:'Normal',ground:'Normal',roll:1};g.club(club);g.s.shape=shape;
  const b=g.s.ball.slice(),aim=g.s.lineAim.slice(),r=Math.random;Math.random=()=>.25;
  try{return {g,b,aim,A:g.hit({power:.9,grade:'PURED',start})}}finally{Math.random=r}}
const side=(b,a,p)=>{const x=a[0]-b[0],y=a[1]-b[1];return ((p[0]-b[0])*y-(p[1]-b[1])*x)/Math.hypot(x,y)};
const out=[];
for(const [len,club] of [[.0034,'Dr'],[.0016,'7i'],[.00074,'56°']]){
  const c=play(len,club,2,-1.8),d=play(len,club,-2,1.8);
  const cs=side(c.b,c.aim,c.A.land),ds=side(d.b,d.aim,d.A.land);
  assert.ok(cs>0&&Math.abs(cs+ds)<.01,club+' landing mirrors');
  assert.ok(Math.abs(c.A.carry-d.A.carry)<.01,club+' same carry');
  assert.ok(c.A.roll<d.A.roll,club+' a cut rolls less than a draw');
  out.push(club+': cut lands '+cs.toFixed(1)+' yd right of the aim line, rolls '+c.A.roll.toFixed(1)+' (draw '+d.A.roll.toFixed(1)+')');
  for(const mode of ['director','chase','landing']){
    const fresh=new LinksEngine({id:'m',center:[0,0],holes:[{n:1,par:4,path:[[0,0],[len,0]]}]});fresh.club(club);
    const base=viewCamera(fresh,'ball',c.A,ang(fresh.s.ball,fresh.s.lineAim)),ms=Cinema.duration(c.A);
    for(const k of [.15,.3,.5,.7,.85,.97]){
      const f=Cinema.frame(c.A,base,ms*k,ms,mode,undefined,c.g.hole.pin).cam,m=Cinema.frame(d.A,base,ms*k,ms,mode,undefined,d.g.hole.pin).cam;
      assert.ok(Math.abs((f.a-base.a)+(m.a-base.a))<.03,club+' '+mode+' camera mirrors at '+k);
    }
  }
}
// Same sweep, takeaway drifting 20 px. Since v341 (HQ-4aaad609) a takeaway that drifts toward
// the finish side is forgiven, so the shape keeps its straight-takeaway bend (before v341 the
// drift was subtracted: cut 1.61, draw 0.25). Taking it back the opposite way still adds bend.
const drift={cut:read(20,-40).shape,draw:read(20,40).shape,cut0:read(0,-40).shape,draw0:read(0,40).shape,
  cutSame:read(-20,-40).shape,drawOpp:read(-20,40).shape};
assert.ok(drift.cut>drift.cut0,'opposite takeaway adds cut');
assert.ok(Math.abs(drift.draw-drift.draw0)<1e-9,'a right drift no longer shrinks the draw');
assert.ok(Math.abs(drift.cutSame-drift.cut0)<1e-9,'a left drift no longer shrinks the cut');
assert.ok(Math.abs(drift.cut+drift.drawOpp)<1e-9,'drift cases mirror');
if(process.argv.includes('--print')){
  console.log(out.join('\n'));
  console.log('40 px sweep, straight takeaway: cut '+drift.cut0.toFixed(2)+', draw '+drift.draw0.toFixed(2)+' (3 = full bend)');
  console.log('40 px sweep, takeaway 20 px right: cut '+drift.cut.toFixed(2)+', draw '+drift.draw.toFixed(2));
}
