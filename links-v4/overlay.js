(()=>{
const {PI,min,max,abs,sin,cos,round,floor}=Math;
function golfBall(ctx,x,y,r,tee,air=false){
 let c=ctx;c.save();c.translate(x,y);c.scale(r,r);
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
 let z=tee?.49:0;
 if(!air){let sh=c.createRadialGradient(0,0,0,0,0,1.5);sh.addColorStop(0,'#14220ce8');sh.addColorStop(.52,'#1221077b');sh.addColorStop(1,'#1b2b0600');
 c.save();c.translate(.96,z+1);c.rotate(.21);c.scale(1.67,.44);dot(0,0,1.5,sh);c.restore()}
 if(tee){c.fillStyle='#ff6c22';c.beginPath();c.moveTo(-.36,.9);c.lineTo(-.1,1.49);c.lineTo(.1,1.49);c.lineTo(.38,.9);c.fill()}
 let g=c.createRadialGradient(-.43,-.56,.03,-.31,-.35,1.49);
 ['#ffffff','#fffef2','#eef4f5','#c0cdd5','#738697','#263742'].forEach((s,i)=>g.addColorStop([0,.32,.57,.76,.9,1][i],s));
 dot(0,0,1,g);
 if(r>7)for(let j=-7;j<=7;j++){
  let v=j*.201;for(let i=-7;i<=7;i++){
   let u=(i+(j%2)*.5)*.215;
   let x=sin(u)*cos(v),y=sin(v),sc=cos(v)*cos(u);
   c.save();c.translate(x,y);c.scale(cos(u),cos(v));dot(0,.016,.081,'#ffffff90');dot(-.01,-.018,.079,'rgba(30,47,56,'+(.09+(1-sc)*.15)+')');c.restore()
  }
 }
 c.restore()
}
function overlay(c,L,g,F,view,state,mat){
 const {proj,w,h}=L, {shot:A,load=0,moving,hide,progress:t}=state,put=A?A.putt:g.s.club.putter;
 const pin=g.hole.pin,b=A?A.b:g.s.ball,ball=proj(b),[px,py,ps]=proj(pin),isBall=view==='ball';
 const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=col;c.fill()};
 const stroke=(list,col,size,dash=[])=>{c.beginPath();for(let p of list)c.lineTo(p[0],p[1]);c.strokeStyle=col;c.lineWidth=size;c.setLineDash(dash);c.stroke();c.setLineDash([])};
 const tag=(x,y,str,col='#fcfcf0',bg='#092b25eb')=>{
   c.font='bold 13px "DM",sans-serif';c.textBaseline='middle';c.textAlign='center';let width=c.measureText(str).width+24;
   x=cl(x,width/2+7,w-width/2-7);c.beginPath();c.roundRect(x-width/2,y-14,width,28,14);c.fillStyle=bg;c.fill();
   c.fillStyle=col;c.fillText(str,x,y+.6)
 };
 c.save();c.lineCap='round'; c.lineJoin='round';
 if(isBall&&!moving&&(A?state.tee&&state.fixed:g.s.lie==='tee')){
  for(let sign of [-1,1]){
   let q=proj(point(g.hole.tee,mat.heading,sign*min(5.95,w/ball[2]*.35),.55)),[x,y]=q;
   if(x<0||x>w)continue;
   c.save();c.translate(x,y);c.scale(cl(ball[2]/21,.7,1.5),cl(ball[2]/21,.7,1.5));c.beginPath();c.ellipse(9,0,17,4,.13,0,PI*2);c.fillStyle='#132b1885';c.fill();
   let grad=c.createRadialGradient(-3,-10,0,0,-5,10);grad.addColorStop(0,'#ffe6a2');grad.addColorStop(.35,'#ff9142');grad.addColorStop(.79,'#bb3a10');grad.addColorStop(1,'#4f2716');
   dot(0,-6,8,grad);c.restore()
  }
 }
 if(!moving&&!A&&!hide&&!put&&view==='green'){
   let a=ang(b,pin),dist=g.left();
   // Intersect the line to the flag with the original polygon instead of
   // treating a green as a circle. Distances are mapped, not scorecard values.
   let xy=g.hole.green.pts,dir=[sin(a),cos(a)],cuts=[];
   for(let i=0;i<xy.length;i+=2){
    let dx=xy[i]-b[0],dy=xy[i+1]-b[1],ex=xy[(i+2)%xy.length]-xy[i],ey=xy[(i+3)%xy.length]-xy[i+1];
    let det=dir[0]*ey-dir[1]*ex;
    if(abs(det)<1e-9)continue;
    let k=(dx*dir[1]-dy*dir[0])/det,t=(dx*ey-dy*ex)/det;
    if(k>=0&&k<=1&&t>0)cuts.push(t)
   }
   for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
     let p=point(pin,L.a,i*4,j*4);
     if(D(p,pin)>g.hole.gr*1.35||g.lie(p)!=='green')continue;
     let [x,y]=proj(p),s=g.slope(p),q=proj([p[0]+s[0],p[1]+s[1]]);
     c.save();c.translate(x,y);c.rotate(Math.atan2(q[1]-y,q[0]-x));stroke([[-3,-3],[1,0],[-3,3]],'#11490f80',1.4);c.restore()
   }
   if(cuts.length>=2&&dist>min(...cuts)&&dist<max(...cuts)){
    for(let [t,k,label] of [[min(...cuts),1,'Front'],[max(...cuts),-1,'Back']]){
     let [x,y]=proj(point(b,a,0,t));
     if(y<h-74&&y>90){let ty=cl(y+k*24,108,h-102);if(abs(ty-py)<75&&k<0)ty=py-106;
       stroke([[x-27,y],[x+27,y]],'#fffef3',2,[3,4]);
       tag(x,ty,label+'  '+round(t)+' yd','#102d21','#fffceede')
     }
    }
   }
 }
 if(!moving&&!A&&!hide&&!put&&view==='carry'){
   // Sample the center line for water the planned flight has to clear.
   let dist=D(b,F.target),lastWater=0;
   for(let i=1;i<=dist;i+=1)if(g.lie(mid(b,F.target,i/dist))==='water')lastWater=i;
   if(lastWater&&lastWater<dist-5){
    let q=proj(mid(b,F.target,lastWater/dist)),x=q[0],y=q[1];
    if(y<h-75&&y>h*.61&&x>0&&x<w){
     stroke([[x-62,y],[x+62,y]],'#fff',1.4,[5,4]);
     tag(x,min(y+21,h-86),'Water ends  ·  '+round(lastWater+1)+' yd','#f6fffc','#144954f2')
    }
   }
 }
 if(put&&isBall&&!moving)Green.surface(c,L,g,F,state);
 if(!moving&&!A&&!g.s.done){
   let q=proj(F.target),e=proj(F.end),tx=q[0],ty=q[1];
   if(!put){
    let ring=[];for(let j=0;j<=72;j++){
     let p=point(F.target,Math.atan2(...F.u),cos(j*PI/36)*max(2,F.sl*1.48),sin(j*PI/36)*max(3,F.sc*1.48));let q=proj(p);if(q[2]<h)ring.push(q)
    }
    if(ring.length){stroke(ring,'#fcffc8dd',1.5,[4,4]);c.fillStyle='#f6ff7f39';c.fill()}
    let pts=[];
    for(let i=0;i<=50;i++){
     let k=(i/50)**2,[p]=fly(F,k),q=proj(p);if(q[2]<h&&q[1]<h+50)pts.push(q)
    }
    stroke(pts,'#203c2d48',3);stroke(pts,'#fffff5ee',1.55,[4,5]);
    if(tx>-20&&tx<w+20&&ty>-20&&ty<h+20){
     stroke([q,e],'#ffed90',2,[2,4]);dot(e[0],e[1],3.6,'#ffef8a');dot(tx,ty,8,'#082e2777');dot(tx,ty,6,'#fff');dot(tx,ty,4,'#ffa12f');
     if(!hide&&view!=='green'&&ty>85){
      let labelY=max(w<595?124:77,ty-(isBall?56:50));
      const flagTop=py-cl(ps*2.6,24,46);
      let labelX=tx;
      if(abs(px-tx)<95&&flagTop<labelY+17&&py>labelY-18)labelX=px<=tx?px+94:px-94;
      if(w>=595)labelX=min(labelX,w-178);
      labelX=cl(labelX,79,w-79);
      if(labelY<ty-19){
       stroke([[tx,ty-7],[labelX,labelY+12]],'#fffffe',1.5);
       tag(labelX,labelY,round(F.carryW)+' yd  ·  '+(F.lieLand==='ob'?'OB':F.lieLand[0].toUpperCase()+F.lieLand.slice(1)))
      }
     }
    }
   }else if(!isBall){stroke(F.path.map(p=>proj(p)),'#14352a55',4);stroke(F.path.map(p=>proj(p)),'white',2,[3,4])}
 }
 if(px>=-10&&px<w+10&&py>-5&&py<h+10&&ps<h){
  let fh=cl(ps*2.6,view==='map'?20:24,view==='green'?68:46),fw=fh*.62;
  c.save();c.translate(px,py);
  c.fillStyle='#15302090';c.beginPath();c.ellipse(2,1,cl(ps*.18,3,12),cl(ps*.14,2,9),0,0,PI*2);c.fill();
  if(!put||view!=='ball'){
   stroke([[0,0],[fh*.77,fh*.18]],'#3352206e',1.5);
   stroke([[0,0],[0,-fh]],'#12291fc4',3);stroke([[0,0],[0,-fh]],'#fff5df',1.55);
   const wind=g.s.wind,phase=state.reduced?0:(state.time??performance.now())*(.003+.00041*wind.mph);
   const along=-sin(wind.from-L.a), reach=wind.mph?cl(.55+.42*abs(along)+.06*sin(phase),.38,1.06):.36;
   c.scale(along<0?-1:1,1);c.translate(0,-fh);c.scale(fw*reach,fh*.33);
   const edge=(x,y)=>y+sin(x*7-phase)*x*.135+x*(.21+(.88-reach)*.45);
   for(let i=0;i<14;i++){
    const a=i/14,z=(i+1)/14;
    c.beginPath();c.moveTo(a,edge(a,0));c.lineTo(z+.023,edge(z,0));c.lineTo(z+.023,edge(z,.9-z*.43));c.lineTo(a,edge(a,.9-a*.43));c.closePath();
    c.fillStyle='hsl(10 98% '+(53+sin(a*7-phase)*8)+'%)';c.fill()
   }
  }
  c.restore();
  if(put&&isBall)Green.cup(c,L,g);
  if(!hide&&!A&&!moving&&!(put&&isBall)&&(view==='green'||view==='map'||put))tag(px,max(w<595?121:72,py-(put?30:fh+22)),put?round(g.left()*3)+' ft':round(g.left())+' yd  ·  Pin')
 }
 const r=cl(min(w*.027,h*.024),7,21),tee=A?state.tee:g.s.lie==='tee',lift=(tee?1.49:1)*r;
 const y0=ball[1]-lift;
 if(A&&put&&isBall){
   Green.follow(c,L,A,state);Green.roll(c,L,A,state)
 }else if(A){
   const ms=state.elapsed??1000,near=isBall&&!put&&!state.reduced;
   // The first point of the tracer and launch share the address ball's exact centre.
   function onScreen(f){
    let [p,up]=fly(A,f),q=proj(p,up);
    if(near)q[1]-=lift*(1-cl(f/.075,0,1))*cl(1-(ms-160)/240,0,1);
    return q
   }
   let pts=[],[pos]=fly(A,t);
   for(let i=0;i<=44;i++){
    let f=max(0,t-(A.putt?.32:.39)*(1-i/44)),q=onScreen(f);
    if(q[2]<h*.8&&q[1]<h*1.2)pts.push(q)
   }
   if(t>0&&pts.length>1){
    // Taper the tracer in screen space. Short glints keep the contact point
    // visible against a bright cloud or against a bunker on the way down.
    c.save();
    for(let i=1;i<pts.length;i++){
     const u=i/(pts.length-1),v=pts[i-1],p=pts[i];
     if(abs(v[0]-p[0])>w*.65||abs(v[1]-p[1])>h*.8)continue;
     c.globalAlpha=cl(u*1.65,0,1)*(t<=1?1:cl(1-(t-1)*2.9,0,1));
     const width=(.25+u*u)*cl(h/143,1.8,5);
     stroke([v,p],'#92440052',width+2.5);
     stroke([v,p],u<.74?'#ffa32e':'#ffe273',width+1.2);
     stroke([v,p],'#fffef1',max(.6,width*.52))
    }
    c.restore()
   }
   let [x,y]=onScreen(t),q=proj(pos),k=cl(ms/190,0,1);
   if(near&&tee&&ms<220){
    c.save();c.globalAlpha=1-cl((ms-100)/120,0,1);
    stroke([[ball[0],ball[1]],[ball[0]+r*.5*cl(ms/100,0,1),ball[1]-r*.48]],'#ff7636',r*.22);c.restore()
   }
   const up=fly(A,t)[1],shadowSize=mix(r*.71,5,k)+min(4,up*.17);
   c.save();c.translate(q[0]+min(23,up*1.17),q[1]);c.scale(1.28,.47);
   c.globalAlpha=cl(1-up/39,.18,.94);dot(0,0,shadowSize,'#1420089e');c.restore();
   if(t>=1&&t<1.25){
    const u=(t-1)*4,[a,b,s]=proj(A.land);
    const water=A.lieLand==='water',sand=A.lieLand==='bunker',burst=cl(s*.68,10,28);
    c.save();c.translate(a,b);c.globalAlpha=1-u;
    if(water){
     c.strokeStyle='#cffbff';c.lineWidth=1.6;
     for(const r of [.55,1]){c.beginPath();c.ellipse(0,0,burst*u*r*2,burst*u*r*.55,0,0,2*PI);c.stroke()}
    }
    for(let i=0;i<(sand||water?26:9);i++){
      let f=.25+.74*abs(sin(i*17)),dx=cos(i*12.1)*u*burst*f,dy=u*u*3-u*(1-u)*burst*f*(water?5:sand?3:1.5);
      dot(dx,dy,1.1*f+.54,water?'#edfdff':sand?'#ffe6b0':'#dce28f')
    }
    c.restore()
   }
   if(near&&k<1)golfBall(c,x,y,mix(r,4.8,1-(1-k)**2),false,true);
   else if(!(A.holed&&t>1.31)){
    const size=cl(min(w,h)*.011,4,7);
    dot(x,y,size+1.4,'#16261d73');golfBall(c,x,y,size,false,true)
   }
   if(near&&ms<258)Club.draw(c,ball[0],y0,r,A.club,Club.after(ms,state.power),tee,1-cl((ms-156)/102,0,1));
 }else if(isBall&&!moving){
   if(put&&g.s.done&&!g.s.holed)golfBall(c,ball[0],ball[1],Green.radius(L),false);
   else if(put&&!g.s.done)Green.address(c,L,g,F,state);
   else if(!g.s.done){
     golfBall(c,ball[0],y0,r,tee);
     if(!g.s.done)Club.draw(c,ball[0],y0,r,g.s.club.id,state.angle??Club.addr,tee);
   }
 }else if(ball[2]<h){dot(ball[0],ball[1],7,'#0c3027');dot(ball[0],ball[1],4.5,'white')}
 if(isBall&&state.face)drawStrike(c,L,state.face);
 c.restore()
}
function drawStrike(c,L,face){
 const r=cl(min(L.h*.11,L.w*.105),28,58),x=cl(L.w*.72,r+10,L.w-1.69*r-9),y=cl(L.h*.36,r+66,L.h*.55);
 c.save();c.translate(x,y);c.scale(r,r);
 const zone=(x,y,r,col,fill=false)=>{c.beginPath();c.arc(x,y,r,0,2*PI);if(fill){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.stroke()}};
 c.beginPath();c.roundRect(-1.65,-.99,3.3,1.98,.79);c.fillStyle='#092421e6';c.fill();c.lineWidth=.034;c.strokeStyle='#ffffec9c';c.stroke();
 for(let i=-3;i<=3;i++){let n=1.48-.015*i*i;for(let j of [-1,1]){c.beginPath();c.moveTo(n*j,i*.19);c.lineTo(.74*j,i*.19);c.strokeStyle='#dcf4e352';c.stroke()}}
 zone(0,0,.55,'#ffffed8c');zone(0,0,.245,'#ffcb57');zone(0,0,.20,'#ffd6664f',true);
 c.lineWidth=.079;c.beginPath();c.arc(0,0,.76,-PI/2,2*PI*face.progress-PI/2);c.strokeStyle='#ffc963';c.stroke();
 let u=face.x,v=face.y;c.lineWidth=.05;zone(u,v,.127,'#071e21');zone(u,v,.127,Math.hypot(u,v)<.25?'#a5ff80':'#fff',true);c.restore()
}
window.overlay=overlay;window.golfBall=golfBall;
})();