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

// fly() gives height over the shot's sampled ground profile. Restore that
// datum for projection so small undulations below a drive cannot kink its arc.
// After impact, the ball follows the actual terrain through both bounces.
function flightPoint(A,f,ground){
 const [p,up]=fly(A,f);
 if(!ground||A.putt||f>=1||A.profile?.length!==17)return [p,up,ground?.(p)??0];
 const t=cl(f,0,1)*16,i=min(15,Math.floor(t));
 const level=mix(A.profile[i],A.profile[i+1],t-i);
 return [p,up,max(level,ground(p)-up)]
}

// Invert the world lens in yards. Account for the exact ground under the
// offset focal point, including when it crosses a ridge or a bunker lip.
function frameBall(p,altitude,heading,pitch,span,x,y,mat){
 const at=x===0?p:point(p,heading,-x*span,0);
 const alt=altitude-(mat?.height?.(at)??0);
 const size=span+alt*sin(pitch)/.95;
 return {at,a:heading,pitch,size,focus:.5+((y-.5)*span+alt*cos(pitch))/size}
}

function frame(A,base,ms,total=duration(A),mode='director',mat){
 const f=progress(A,ms,total),[p,y,level]=flightPoint(A,f,mat?.height);
 if(A.putt||ms<=258)return {cam:base,p,f,fixed:true};
 const aim=ang(A.b,A.land)-base.a;
 const axis=base.a+atan2(sin(aim),cos(aim)),d=D(A.b,A.land),long=ease(18,115,d);
 const bank=A.curve>0?1:-1;
 const descent=ease(.56,1,f),settle=ease(.82,1.32,f);
 const lift=ease(258,min(960,total*.34),ms);
 const finish=cl(8+d*.061+min(7,A.roll*.24),9,32);
 let yaw,pitch,span;
 let yScreen=.44+.048*ease(.07,.38,f)+.078*descent;
 let xScreen=0;

 if(mode==='landing'){
  // Swing out to receive the shot. Avoid looking straight down the line
  // of approach where the tracer would pass back over the ball.
  const remaining=D(p,A.end);
  yaw=axis+bank*(1.95+.37*ease(0,135,remaining));
  span=finish*.85+min(remaining*.46,cl(d*.32,4,85));
  pitch=.105+.181*descent-.159*settle;
  xScreen=-bank*.047*ease(.14,.76,f)*(1-ease(1,1.32,f))
 }else if(mode==='side'){
  yaw=axis-1.32-.35*ease(.10,1.27,f);
  span=finish*.9+cl(d*.235,4,68)*(1-.76*descent);
  pitch=.068+.146*ease(.16,.60,f)-.103*settle;
  xScreen=.049*(ease(.13,.90,f)*2-1);
  yScreen-=.05*ease(.10,.40,f)*(1-descent)
 }else{
  // Director starts behind the club and sweeps alongside a long flight.
  // One continuous orbit keeps the same direction of travel on screen.
  const arc=mode==='director'?ease(35,126,d)*ease(.25,.93,f):0;
  yaw=axis+bank*(.045+.19*ease(.13,.8,f)+.28*settle+arc*(1.06-.22*settle));
  span=finish+cl(d*.112,3,32)*(1-descent)+arc*(1-descent)*finish*.48;
  pitch=.095+long*.135+(.07+.22*long)*ease(.18,.67,f)-(.075+.28*long)*settle-arc*(.234-.19*settle);
  xScreen=-bank*.055*arc*(1-ease(1,1.32,f))
 }

 // Follow the arc into the ground, then glide over the little hops.
 const radius=min(.09,.058*finish/max(A.apex,.1));
 const z=cl((1+radius-f)/(2*radius),0,1)**2*radius;
 let altitude=level+(f<1?y:0);
 if(f>=1-radius)altitude+=4*A.apex*(z*(1-z)-(f<1?f*(1-f):0));
 // Unwrap yaw relative to the original aim. A selected side or receiving
 // angle gets a longer move than the initial rise away from the tee.
 const turn=mode==='landing'||mode==='side'?ease(258,min(1860,total*.57),ms):lift;
 yaw=mix(base.a,yaw,turn);
 if(lift<1){
  const q=lens(1,1,base,mat).proj(p,y,level);
  span=mix(1/q[2],span,lift);
  pitch=mix(base.pitch,pitch,lift);
  xScreen=mix(cl(q[0]-.5,-.11,.11),xScreen,lift);
  yScreen=mix(cl(q[1],.295,.76),yScreen,lift)
 }
 // On a physically split Full canvas the centre line lies under the hinge.
 // Ease onto the same visible side as the Draw grip after the follow-through.
 // Book has a separate, single-screen field and needs no compensation.
 const gap=window.LinksHinge,field=gap&&document.getElementById('field');
 if(field&&field.clientWidth>gap.right&&field.clientHeight){
  const offset=(gap.right+44-field.clientWidth*.5)/field.clientHeight;
  xScreen=mix(xScreen,offset+xScreen*.25,ease(258,570,ms))
 }
 let cam=frameBall(p,altitude,yaw,pitch,span,xScreen,yScreen,mat);
 if(mat?.height){
  // On steep slopes or below a bunker lip, crane over the intervening
  // hillside while holding the ball in its screen position. The soft knee
  // starts raising the camera before it actually reaches the obstruction.
  const eye=lens(1,1,cam,mat);
  const level=eye.base+eye.up,target=altitude;
  let deficit=-2;
  for(const t of [0,.16,.35,.55,.72]){
   const hill=mat.height(mid(eye.pos,p,t));
   deficit=max(deficit,(hill-mix(level,target,t))/(1-t))
  }
  if(deficit> -2){
   const rise=deficit<0?(deficit+2)**2/4:deficit+1;
   pitch+=min(.57,rise/span*1.21)*ease(258,620,ms);
   cam=frameBall(p,altitude,yaw,pitch,span,xScreen,yScreen,mat)
  }
 }
 return {cam,p,f,fixed:false}
}
window.Cinema={modes,duration,frame,flightPoint};
})();
