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
// Use the arc as well as distance for the live clock. The square root of
// the apex gives a high lob more hang time than a low pitch to the same
// mark. Compress big drives, keeping the shortest chips readable.
const flightMs=A=>cl(320+76*sqrt(A.carry)+385*sqrt(A.apex),930,4070);
// Give the first skip, the grab and the reverse roll room to read separately.
function rollMs(A){
 const distance=sqrt(A.roll);
 if(A.checkBack)return min(1670,1070+275*distance);
 if(A.runOut)return min(2030,575+358*distance);
 const minimum=A.lieLand==='bunker'||A.lieLand==='rough'?690:435;
 return min(1540,max(minimum,435+165*distance))
}
const duration=A=>A.putt?cl(Math.round(420+675*(A.t??A.carry*.4)),875,3650):Math.round(flightMs(A)+rollMs(A));

function progress(A,ms,total){
 const t=cl(ms/total,0,1);
 if(A.putt)return t;
 const air=flightMs(A)/(flightMs(A)+rollMs(A));
 if(t>=air){
  // Leave a little time to see the ball come to rest.
  return 1+cl((t-air)/((1-air)*.90),0,1)/3
 }
 // Low shots get off the face quicker. Ease a steep wedge through the
 // fixed follow-through to keep its launch in frame on a short screen.
 const u=t/air,hold=.45+.17*ease(.14,.32,A.apex/max(1,A.carry));
 return u+u*(1-u)*((hold+.38)*u-hold)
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

function frame(A,base,ms,total=duration(A),mode='director',mat,pin){
 const time=progress(A,ms,total),ball=flightPoint(A,time,mat?.height);
 if(A.putt||ms<=258)return {cam:base,p:ball[0],f:time,fixed:true};
 const aim=ang(A.b,A.land)-base.a;
 const axis=base.a+atan2(sin(aim),cos(aim)),d=D(A.b,A.land),long=ease(18,115,d);
 // On a short rollout the ground can stand still while the ball keeps
 // rolling. Ease only the camera clock to a stop over the landing mark.
 // The unchanged camera also lets World reuse its painted terrain.
 let f=time;
 if(time>.92&&!window.LinksHinge&&mode==='director'&&pin&&d>=35&&d<=145&&A.roll<=4&&
    !A.checkBack&&!A.runOut&&D(pin,A.land)<18){
  const t=min(1,(time-.92)/.16);
  f=.92+.16*t*(1-t/2)
 }
 const [p,y,level]=time===f?ball:flightPoint(A,f,mat?.height);
 const bank=A.curve>0?1:-1;
 const descent=ease(.56,1,f),settle=ease(.82,1.32,f);
 const lift=ease(258,cl(total*.34,660,960),ms);
 const follow=mode==='chase'||mode==='director';
 const check=A.checkBack&&follow;
 const skip=A.runOut&&follow;
 const chip=1-ease(32,92,d),bend=cl(A.curve/max(1,d),-.17,.17);
 // Reveal the skip while approaching the green. Let the view settle as
 // the ball lands so the green does not slide around under the bounce.
 const sweep=skip?cl(24*bend,-1,1)*(.24-.10*chip)*ease(.97-.33*chip,1.09-.10*chip,f):0;
 const finish=check?max(10,A.roll*5.7):skip?cl(9+A.roll*.39,10,23):cl(8+d*.061+min(7,A.roll*.24),9,32);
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
  // Stay behind the initial flight vector. Orbiting across that line used
  // to make a draw look like a cut. Ease onto the landing line at contact.
  const wide=mode==='director';
  const arc=ease(.10,.53,f)*(1-ease(.72,1.04-.04*chip,f));
  yaw=axis-bend*(wide?1.76:1)*arc;
  span=finish+cl(d*(wide?.164:.096),3,wide?46:28)*(1-descent);
  pitch=.11+long*.118+(.09+(wide?.23:.15)*long)*ease(.16,.66,f)-(.055+.19*long)*settle;
  // Give the ball space initially on the start side, then let it move
  // across the frame as the curve develops, mirrored for a fade.
  xScreen=bend*(wide?.54:.34)*(2*ease(.29,.86,f)-1)*(1-ease(.89-.18*chip,1.23-.23*chip,f));
  // For a pitch keep the skyline in view and let the ball rise clear
  // of the flag. Following the ball too closely hid its actual arc.
  const height=cl(A.apex/5,0,1);
  const peak=.41-.104*height;
  yScreen=mix(yScreen,peak+(.565-peak)*ease(.48,.99,f),chip);
  pitch=mix(pitch,.125+.094*ease(.54,1,f),chip);
  if(check){
   const top=ease(.71,1.05,f);
   pitch=mix(pitch,.92,top);
   yScreen=mix(yScreen,.478,top)
  }else if(skip){
   // Rise above the green just enough to see both the first forward hop
   // and the remaining skid, without obscuring the shadow below the ball.
   const top=ease(.68,1.12-.12*chip,f);
   yaw-=sweep;
   pitch=mix(pitch,.52,top);
   yScreen=mix(yScreen,.625,top)
  }
 }

 // Follow the arc into the ground, then glide over the little hops.
 const radius=min(.09,.058*finish/max(A.apex,.1));
 const z=cl((1+radius-f)/(2*radius),0,1)**2*radius;
 let altitude=level+(f<1?y:0),focusPoint=p;
 if(f>=1-radius)altitude+=4*A.apex*(z*(1-z)-(f<1?f*(1-f):0));
 if(follow&&f>=1-radius){
  // Bring the camera to rest over the pitch mark. Following the ball here
  // would hide the direction and length of the roll, especially on a slope.
  const hold=check?1:min(1,(skip?.34:.22)*finish/max(.1,A.roll));
  focusPoint=mid(p,fly(A,1-z)[0],hold);
  if(f>=1)altitude+=(mat?.height?.(focusPoint)??0)-level
 }
 // Unwrap yaw relative to the original aim. A selected side or receiving
 // angle gets a longer move than the initial rise away from the tee.
 const turn=mode==='landing'||mode==='side'?ease(258,cl(total*.57,1200,1860),ms):lift;
 yaw=mix(base.a,yaw,turn);
 if(lift<1){
  const q=lens(1,1,base,mat).proj(p,y,level);
  // A high wedge can already be above the safe area on a short screen.
  // Begin at its exact address projection, then ease inside the bounds.
  const reframe=ease(258,425,ms);
  span=mix(1/q[2],span,lift);
  pitch=mix(base.pitch,pitch,lift);
  xScreen=mix(mix(q[0]-.5,cl(q[0]-.5,-.11,.11),reframe),xScreen,lift);
  yScreen=mix(mix(q[1],cl(q[1],.295,.76),reframe),yScreen,lift)
 }
 // On a physically split Full canvas the centre line lies under the hinge.
 // Ease onto the same visible side as the Draw grip after the follow-through.
 // Book has a separate, single-screen field and needs no compensation.
 const gap=window.LinksHinge,field=gap&&document.getElementById('field');
 if(field&&field.clientWidth>gap.right&&field.clientHeight){
  let offset=(gap.right+44-field.clientWidth*.5)/field.clientHeight;
  if(check){
   const side=(A.end[0]-A.land[0])*cos(axis)-(A.end[1]-A.land[1])*sin(axis);
   offset+=max(0,-side)/(finish-A.roll)*ease(.78,1.04,f)
  }
  if(sweep<0)offset-=sin(sweep)*min(.34,A.roll/finish);
  xScreen=mix(xScreen,offset+xScreen*.25,ease(258,570,ms))
 }
 // Frame the pitch mark and flag together for close approaches. Use
 // fixed landing geometry so a replay seek or a hop cannot pump the zoom.
 let panned=0;
 if(mode==='director'&&pin&&d<165&&f>.48){
  const canvas=field||document.getElementById('field');
  const h=canvas?.clientHeight,w=canvas?.clientWidth;
  const dx=pin[0]-A.land[0],dy=pin[1]-A.land[1];
  const distance=D(pin,A.land);
  if(w&&h&&distance<25){
   const side=dx*cos(axis)-dy*sin(axis),ahead=dx*sin(axis)+dy*cos(axis);
   const split=gap&&w>gap.right;
   // The ball sits 44px to the right of the seam. Leave a flag on the
   // opposite panel there instead of sweeping it through the hinge.
   const space=split?(side<0?gap.right+44+38:w-gap.right):w;
   const room=max(.24,(space-76)/h);
   const spread=Math.abs(side);
   const fit=spread/room+max(0,-ahead)+min(A.roll,5);
   const blend=ease(.48,.85,f)*(1-ease(18,25,distance))*(1-ease(140,165,d));
   // Use only the pan needed to keep the flag clear of the bezel.
   // An open screen with enough room keeps the existing composition.
   const shift=split?0:Math.sign(side)*max(0,spread-room*max(0,finish+ahead-A.roll)*.5);
   const pan=cl(shift,-spread*.5,spread*.5);
   span=mix(span,max(span,min(56,fit)),blend);
   // Move the ball across the screen and leave the camera on the flight line. Sliding the camera sideways
   // instead bent the tracer of a straight wedge like a hook.
   panned=-pan*blend/span
  }
 }
 // Shifting the ball around a physical hinge also shifts the vanishing
 // point. Toe the lens back toward its flight line, accounting for the
 // climb or descent, so the perspective shift never mimics a draw.
 function compose(){
  let heading=yaw;
  if(follow&&xScreen){
   const x=xScreen/.95,plane=x*cos(pitch);
   const slope=(4*A.apex*(1-2*f)+(A.rise||0))/max(1,d)*(1-ease(.96,1.12,f));
   const climb=x*sin(pitch)*slope/sqrt(1+plane*plane);
   heading-=lift*(Math.atan(plane)-Math.asin(cl(climb,-.6,.6)))
  }
  if(panned){
   // Exact for any offset: the eye stays in the vertical plane of the flight, so the path projects to a line.
   const reach=.95*cos(pitch)-(yScreen-.5)*sin(pitch);
   heading-=Math.atan((xScreen+panned)/reach)-Math.atan(xScreen/reach)
  }
  return frameBall(focusPoint,altitude,heading,pitch,span,xScreen+panned,yScreen,mat)
 }
 let cam=compose();
 if(mat?.height){
  // On steep slopes or below a bunker lip, crane over the intervening
  // hillside while holding the ball in its screen position. The soft knee
  // starts raising the camera before it actually reaches the obstruction.
  const eye=lens(1,1,cam,mat);
  const level=eye.base+eye.up,target=altitude;
  let deficit=-2;
  for(const t of [0,.16,.35,.55,.72]){
   const hill=mat.height(mid(eye.pos,focusPoint,t));
   deficit=max(deficit,(hill-mix(level,target,t))/(1-t))
  }
  if(deficit> -2){
   const rise=deficit<0?(deficit+2)**2/4:deficit+1;
   pitch+=min(.57,rise/span*1.21)*ease(258,620,ms);
   cam=compose()
  }
 }
 return {cam,p:ball[0],f:time,fixed:false}
}
window.Cinema={modes,duration,frame,flightPoint};
})();
