/* Flight cameras share one shot clock. Seeking, changing camera or replaying a
   frame never makes a new ball or advances the simulation. Distances in yards. */
(()=>{
'use strict';
const {sin,cos,atan2,sqrt,min,max}=Math;
const modes=Object.freeze({director:'Director',chase:'Chase',side:'Side',landing:'Landing'});
function ease(a,b,v){
 const t=cl((v-a)/(b-a),0,1);
 return t*t*(3-2*t)
}
const flightMs=A=>min(3670,1450+128*sqrt(A.carry));
const rollMs=A=>min(1540,435+165*sqrt(A.roll));
const duration=A=>A.putt?cl(A.carry*160,900,2400):Math.round(flightMs(A)+rollMs(A));

function progress(A,ms,total){
 const t=cl(ms/total,0,1);
 if(A.putt)return t;
 const air=flightMs(A)/(flightMs(A)+rollMs(A));
 if(t>=air){
  // Leave a little time to see the ball come to rest.
  return 1+cl((t-air)/((1-air)*.90),0,1)/3
 }
 // Hold the moment of contact, release the camera into the flight and
 // decelerate toward the first bounce without pausing at the apex.
 const u=t/air;
 return u+u*(1-u)*(u-.62)
}

// Inverse of the world lens. Frame the ball itself instead of chasing its
// shadow. At any pitch, one vertical screen spans 'span' yards at ball depth.
// The camera can arc around its target without flinging it off a narrow screen.
function frameBall(p,alt,heading,pitch,span,x,y,mat){
 const s=sin(pitch),c=cos(pitch);
 const at=x===0?p:point(p,heading,-x*span,0);
 const cam={at,a:heading,pitch,size:span+alt*s/.95,focus:y};
 cam.focus=.5+((y-.5)*span+alt*c)/cam.size;
 if(mat&&x!==0){
  // Close to a bunker lip the shifted aim point can be at a different height.
  const py=lens(1,1,cam,mat).proj(p,alt)[1];
  cam.focus+=cl((y-py)*span/cam.size,-.16,.16)
 }
 return cam
}

function frame(A,base,ms,total=duration(A),mode='director',mat){
 const f=progress(A,ms,total),[p,y]=fly(A,f);
 if(A.putt||ms<=258)return {cam:base,p,f,fixed:true};
 const axis=ang(A.b,A.land),d=D(A.b,A.land),long=ease(18,115,d);
 const bank=A.curve>0?1:-1;
 // A single low take keeps both the pin and the lie visible on chips.
 // Longer shots get a match cut after the apex. The incoming and outgoing
 // frames share the same ball position on screen, even in portrait.
 const take=mode==='director'?(d>70&&f>=.605?'landing':'chase'):
  ms<min(490,total*.165)?'chase':mode;
 const descent=ease(.58,1,f),settle=ease(.83,1.32,f);
 const cross=take==='side'||take==='landing';
 const lift=ease(258,min(925,total*.325),ms);
 const finish=cl(8+d*.061+min(7,A.roll*.24),9,32);
 let yaw,pitch,span;
 let yScreen=.44+.052*ease(.07,.38,f)+.072*descent;
 let xScreen=0;

 if(take==='landing'){
  // Receiving camera, well off the line of play. As the ball approaches,
  // ease down toward the turf and pan with the last few yards of run.
  const remaining=D(p,A.end),side=cl(6+d*.11,8,37);
  yaw=axis+bank*(Math.PI-atan2(side,remaining+side*.2));
  span=finish*.81+remaining*.46;
  pitch=.075+.195*descent-.154*settle;
  xScreen=bank*.037*ease(.63,.99,f)*(1-2*ease(1,1.32,f));
 }else if(take==='side'){
  // A broadcast profile dolly that travels alongside the ball.
  yaw=axis-1.32-.35*ease(.10,1.27,f);
  span=finish*.9+cl(d*.235,4,68)*(1-.76*descent);
  pitch=.068+.146*ease(.16,.60,f)-.103*settle;
  xScreen=.049*(ease(.13,.90,f)*2-1);
  yScreen-=.05*ease(.10,.40,f)*(1-descent)
 }else{
  // Bank gently with the shot shape and open the angle as it lands.
  yaw=axis+bank*(.045+.19*ease(.13,.8,f)+.28*settle);
  span=finish+cl(d*.105,3,30)*(1-descent);
  pitch=.095+long*.135+(.07+.22*long)*ease(.18,.67,f)-(.075+.28*long)*settle
 }

 // The rig follows the flight, not the little hops as the ball rolls out.
 // Blend smoothly through touchdown so it doesn't hit the turf with the ball.
 const radius=min(.09,.058*finish/max(A.apex,.1));
 const z=cl((1+radius-f)/(2*radius),0,1)**2*radius;
 let alt=f<1-radius?y:4*A.apex*z*(1-z);
 if(f<1&&f>=1-radius)alt+=y-A.apex*4*f*(1-f);
 if(lift<1){
  const q=lens(1,1,base,mat).proj(p,y);
  // An explicit view change can start wider than the chase. Never fly a
  // camera through the ball while changing sides of the target line.
  if(!cross){
   const diff=atan2(sin(yaw-base.a),cos(yaw-base.a));
   yaw=base.a+diff*lift;
   span=mix(1/q[2],span,lift);
   pitch=mix(base.pitch,pitch,lift)
  }
  xScreen=mix(cl(q[0]-.5,-.11,.11),xScreen,lift);
  yScreen=mix(cl(q[1],.295,.76),yScreen,lift)
 }
 let cam=frameBall(p,alt,yaw,pitch,span,xScreen,yScreen,mat);
 if(mat?.height){
  // On steep slopes or below a bunker lip, crane over the intervening
  // hillside while holding the ball in its screen position. The soft knee
  // starts raising the camera before it actually reaches the obstruction.
  const eye=lens(1,1,cam,mat);
  const level=eye.base+eye.up,target=mat.height(p)+alt;
  let deficit=-2;
  for(const t of [0,.16,.35,.55,.72]){
   const hill=mat.height(mid(eye.pos,p,t));
   deficit=max(deficit,(hill-mix(level,target,t))/(1-t))
  }
  if(deficit> -2){
   const rise=deficit<0?(deficit+2)**2/4:deficit+1;
   pitch+=min(.57,rise/span*1.21)*(cross?1:ease(258,620,ms));
   cam=frameBall(p,alt,yaw,pitch,span,xScreen,yScreen,mat)
  }
 }
 return {cam,p,f,fixed:false}
}
window.Cinema={modes,duration,frame};
})();
