(()=>{
const {PI,min,max,abs,sin,cos,round,floor}=Math;
function golfBall(ctx,x,y,r,tee,air=false){
 let c=ctx;c.save();c.translate(x,y);c.scale(r,r);
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
 let z=tee?.49:0;
 if(!air){
  // A soft cast shadow and a separate contact at the bottom of the ball.
  // Only a tee lifts the ball clear of that contact.
  haze(c,.67,z+1.07,1.86,.44,'#17230ea6');
  if(!tee)haze(c,0,.97,.98,.24,'#0d1d13fa')
 }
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
// Reuse one scatter field in every frame. Nothing here consumes the
// engine's random stream, and seeking a replay restores each grain.
const scatter=Array.from({length:144},(_,i)=>{
 const unit=k=>{const n=sin(37.43*(i+1)+k*6.73)*7142.197;return n-floor(n)};
 return {x:unit(1)*2-1,y:unit(2),size:unit(3),tilt:unit(4)*2-1,delay:unit(5)}
});
const blades=['#1d421e','#3c5826','#759348','#446b2b','#304823','#a3b871'];
const grit=['#ae7c46','#fff5d4','#eac67c','#93603b','#fff1ba','#dca858'];
function haze(c,x,y,w,h,color){
 c.save();c.translate(x,y);c.scale(w,h);
 const shade=c.createRadialGradient(0,0,0,0,0,1);
 shade.addColorStop(0,color);shade.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore()
}
// Keep old recordings playable without inferring depth from the next lie.
const grassDepth=n=>Number.isFinite(n)?cl(n,0,1):.4;
// The course supplies the turf. Only add texture at the point of contact,
// in ball radii, with a few tips overlapping its lower edge in deep grass.
function lieDetail(c,lie,x,y,r,depth,front=false,alpha=1){
 if(alpha<=0||lie!=='rough'&&lie!=='bunker')return;
 c.save();c.translate(x,y);c.scale(r,r);c.globalAlpha*=alpha;
 if(lie==='bunker'){
  haze(c,0,.04,1.34,.43,'#8351299c');
  haze(c,-.08,.27,1.48,.13,'#fff0bcab');
  c.globalAlpha*=.42;
  for(let i=0;i<92;i++){
   const p=scatter[i],s=.033+.07*p.size*p.size;
   c.fillStyle=grit[i%6];c.fillRect(p.x*(2+3*p.delay),(p.y-.48)*(1+p.delay*2),s,s*.72)
  }
 }else{
  const d=grassDepth(depth),tuft=d*(1.6-.6*d);
  c.globalAlpha*=front?.46+.48*tuft:.23+.39*tuft;
  for(let pass=0;pass<6;pass++){
   c.beginPath();
   const count=front?8+30*d:32+110*d;
   for(let i=pass;i<count;i+=6){
    const p=scatter[i];
    const x=front?p.x*1.67:p.x*(3.2+4*p.delay);
    const z=front?.03+.22*p.y:(p.y-.5)*(1+1.65*p.delay);
    const len=(.07+tuft*(front?.67:.88))*(.45+.55*p.size);
    const lean=(p.tilt*.76+.14)*len;
    const edge=(.023+.068*tuft)*(.5+.5*p.delay);
    c.moveTo(x-edge,z);c.quadraticCurveTo(x+lean*.18-edge,z-len*.6,x+lean,z-len);
    c.quadraticCurveTo(x+lean*.18+edge,z-len*.6,x+edge,z)
   }
   c.fillStyle=blades[pass];c.fill()
  }
 }
 c.restore()
}
// Ballistic lobes of sand or torn grass. The heavier grains fall close to
// the divot while the fine veil hangs for a fraction of a second longer.
function spray(c,A,lie,x,y,r,t,angle,launch,ground,depth){
 if(t<=0||t>=1||lie!=='rough'&&lie!=='bunker')return;
 const sand=lie==='bunker',wet=ground==='Wet'?.7:ground==='Damp'?.86:1;
 // Recorded carry scales the launch. A short chip barely brushes the
 // fringe, while a hard recovery moves more blades or throws more sand.
 const speed=Math.sqrt(cl(A.carry/120,0,1));
 const grass=grassDepth(depth);
 const strength=(launch?1:.59)*speed*(sand?1:.35+.65*grass);
 const height=(sand?10:7.2)*strength*wet,spread=(sand?11:11.8)*strength;
 const drift=cl(sin(angle),-.8,.8)*spread;
 c.save();c.translate(x,y);c.scale(r,r);
 const fade=cl((1-t)*3,0,1)*(.48+.5*strength);
 if(sand){
  const wind=t*(2-t);
  c.globalAlpha=fade*cl(t*10,0,1)*(1-t)*wet;
  for(let i=0;i<7;i++){
   const p=scatter[i],v=wind*(.35+.65*p.y);
   haze(c,v*(p.x*spread*.7+drift),-v*height*(1-.36*t),
     .47+v*spread*.47,.36+v*height*.48,i%3?'#ffebbfcf':'#b87736d5')
  }
 }
 const n=round(sand?12+128*strength:34*strength*(grass+.46*speed*speed));
 for(let i=0;i<n;i++){
  const p=scatter[i],time=t-p.delay*.065,life=(.51+.45*p.y)*(.64+.36*strength);
  if(time<0||time>=life)continue;
  const u=time/life,side=(p.x*spread+drift)*time+.78*p.tilt;
  const rise=4*u*(1-u)*height*(.32+.68*p.y)+time*height*.26;
  const size=(sand?.035:.035+.081*speed*speed)+.10*p.size*p.size;
  c.globalAlpha=fade*(1-u**5);
  if(sand){
   c.fillStyle=grit[i%6];
   c.fillRect(side,-rise,size,size*(1+.52*abs(1-2*u)));
   if(size>.1){c.fillStyle='#ffe8b7';c.fillRect(side,-rise,size*.75,size*.39)}
  }else{
   const angle=p.tilt*(2+u*8),dx=cos(angle)*size*4,dy=sin(angle)*size*4;
   c.fillStyle=i%3?blades[i%6]:'#c3cf7c';
   c.beginPath();c.moveTo(side,-rise);
   c.quadraticCurveTo(side+dx*.46+dy*.40,-rise+dy*.46-dx*.40,side+dx,dy-rise);
   c.lineTo(side+dx*.24-dy*.1,-rise+dy*.24+dx*.1);c.fill()
  }
 }
 c.restore()
}
// Build one tapered strip from the head backwards. Clip at the near plane
// rather than connecting unrelated samples on opposite sides of the lens.
function tracer(c,L,t,head,project,size,putt,quiet,checkAt,runOut){
 const checking=t>checkAt;
 const skid=runOut&&t>1;
 const tail=checking?checkAt:runOut?max(0,min(1,t-.42+.388*cl((t-.85)/.15,0,1))):max(0,t-(putt?.32:.42));
 const budget=min(L.h*.83,L.w*.72+46);
 const pts=[{x:head[0],y:head[1],d:0}];
 let length=0;
 for(let f=t;f>tail;){
  // Include each actual contact, even when it falls between samples.
  const contact=!putt&&f>1?(f>7/6?7/6:1):0;
  f=max(tail,contact,f-1/156);
  const [x,y,k]=project(f),p=pts[pts.length-1];
  if(k>=L.h*.8)break;
  const step=Math.hypot(x-p.x,y-p.y);
  if(step<.32)continue;
  const u=min(1,(budget-length)/step);
  length+=step*u;
  pts.push({x:mix(p.x,x,u),y:mix(p.y,y,u),d:length});
  if(u<1||length>=budget||x< -24||x>L.w+24||y< -24||y>L.h+24)break
 }
 if(length<3)return;
 const last=pts.length-1,end=pts[last];
 for(let i=0;i<=last;i++){
  const p=pts[i],a=pts[max(0,i-1)],b=pts[min(last,i+1)];
  const dx=b.x-a.x,dy=b.y-a.y;
  const amp=(1-p.d/length)**.76/max(.3,Math.hypot(dx,dy));
  p.nx=-dy*amp;p.ny=dx*amp
 }
 c.save();
 const fade=putt?1:checking?.88:skid?.86:cl((4/3-t)*3.3,0,1);
 c.globalAlpha=fade*cl(length/26,0,1);
 function band(radius,tip,body,tail){
  const ink=c.createLinearGradient(head[0],head[1],end.x,end.y);
  ink.addColorStop(0,tip);ink.addColorStop(.56,body);ink.addColorStop(1,tail);
  c.fillStyle=ink;c.beginPath();
  for(let i=0;i<=last;i++){let p=pts[i];c.lineTo(p.x+radius*p.nx,p.y+radius*p.ny)}
  for(let i=last;i>=0;i--){let p=pts[i];c.lineTo(p.x-radius*p.nx,p.y-radius*p.ny)}
  c.fill()
 }
 // A fine dark keyline keeps the hot core legible against sand and sky.
 // Translucent outer bands avoid a full canvas blur on mobile.
 const r=size*(putt?.31:.54);
 if(checking){
  // Discard the incoming trail once the ball grips. A cool line from
  // the first skip shows both the direction and the size of the check.
  band(r*2.5,'#5fffffb3','#60fff749','#8affff00');
  band(r+1.1,'#002727ca','#00272791','#00272718');
  band(r,'#ecfffe','#4afff5','#82fff970');
  c.restore();return
 }
 if(!quiet&&!putt){
  band(r*3.85,'#ffde852b','#ff983d17','#ff932a00');
  band(r*2.45,'#ffdb7659','#ff9a322c','#ff882300')
 }
 band(r+1.35,'#482207b3','#48220780','#74380a00');
 band(r,'#fff5ac','#ffb034','#ff891920');
 band(r*.48,'#ffffff','#fff5bd','#ffdc6310');
 c.restore()
}

function landing(c,L,A,t,ground,g,second=false){
 const u=second?(t-7/6)/.13:(t-1)/.25,spot=second?fly(A,7/6)[0]:A.land,[x,y,k]=L.proj(spot);
 if(k>=L.h*.8||x< -80||x>L.w+80||y< -80||y>L.h+80)return;
 if(A.lieLand==='bunker'||A.lieLand==='rough'){
  const depth=A.lieLand==='rough'?g.lieDetail?.(spot,A.lieLand)?.depth:undefined;
  spray(c,A,A.lieLand,x,y,cl(k*.31,7,10),u,ang(A.b,A.land)-L.a,false,ground,depth);
  return
 }
 const tilt=cl(sin(L.pitch),.24,.9);
 c.save();c.translate(x,y);
 if(A.lieLand!=='water'){
  // Brief compression in the cut grass. The ball and its shadow carry
  // the bounce, without a ring or sparks on the putting surface.
  const mark=cl(k*.12,1.65,4.4)*(second?.58:1);
  c.scale(mark,mark*tilt);
  c.globalAlpha=.58*(1-u)*(A.runOut?.64:1);
  haze(c,0,.25,1.65,.65,'#f4e89991');
  haze(c,0,-.18,1.42,.82,'#263414d6');
  c.restore();return
 }
 const burst=cl(k*.93,15,34),spread=burst*1.9;
 for(let i=0;i<2;i++){
  const v=cl((u-i*.17)/(1-i*.17),0,1),r=spread*(1-(1-v)**2);
  c.globalAlpha=(1-v)**1.38;
  c.beginPath();c.ellipse(0,0,r,r*tilt,0,0,PI*2);
  c.strokeStyle='#13526885';c.lineWidth=3;c.stroke();
  c.strokeStyle='#d6fbff';c.lineWidth=1.7;c.stroke()
 }
 for(let i=0;i<24;i++){
  const power=.35+.65*abs(sin(i*17+3)),angle=i*2.4;
  const v=cl(u/(.52+power*.48),0,1);
  const drift=v*power*spread,dx=cos(angle)*drift;
  const dy=sin(angle)*drift*tilt-v*(1-v)*burst*power*5;
  c.globalAlpha=1-v*v;
  c.strokeStyle=i%3===0?'#fffef4':'#d6fbff';c.lineWidth=.8+power*1.07;
  c.beginPath();c.moveTo(dx,dy);c.lineTo(dx+cos(angle)*power,dy+power*3);c.stroke()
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
    const drawing=state.drawing&&isBall;
    const air=[],pts=[];
    for(let i=0;i<=50;i++){
     const k=(i/50)**2;
     if(drawing){
      const sample=Cinema.flightPoint(F,k,L.ground),q=proj(...sample);
      if(q[2]<h)air.push(q);
      pts.push(proj(sample[0]))
     }else{
      const [p]=fly(F,k),q=proj(p);
      if(q[2]<h&&q[1]<h+50)pts.push(q)
     }
    }
    if(drawing){
     // The faint ground track is the same projected route as Book's map.
     // The gold arc uses the same terrain profile as live and replay.
     stroke(pts,'#14352a65',2.75);stroke(pts,'#ffffffad',1.4,[3,5]);
     stroke(air,'#142a27ad',4);stroke(air,'#ffdc85',2.4,[7,5]);
     // An upright wedge can leave the frame. Indicate the rising edge
     // without flattening the shot to fit or moving the grip mid-swing.
     if(air.some(p=>p[1]<0)){
      const top=min(h*.28,w<595?102:67);
      const i=air.findIndex(p=>p[1]<top);
      if(i>0){
       const a=air[i-1],b=air[i],x=mix(a[0],b[0],(a[1]-top)/(a[1]-b[1]));
       const head=[[x-5,top+7],[x,top],[x+5,top+7]];
       stroke(head,'#142a27ed',5);stroke(head,'#ffdc85',2.6)
      }
     }
    }else{
     stroke(pts,'#203c2d48',3);stroke(pts,'#fffff5ee',1.55,[4,5]);
    }
    if(tx>-20&&tx<w+20&&ty>-20&&ty<h+20){
     const roll=F.kick?[q,proj(F.kick),e]:F.rollBend?
       Array.from({length:11},(_,i)=>proj(fly(F,1+i/30)[0])):[q,e];
     stroke(roll,'#ffed90',2,[2,4]);dot(e[0],e[1],3.6,'#ffef8a');dot(tx,ty,8,'#082e2777');dot(tx,ty,6,'#fff');dot(tx,ty,4,'#ffa12f');
     if(F.checkBack){
      const kick=roll[roll.length-2];
      const dx=e[0]-kick[0],dy=e[1]-kick[1],length=Math.hypot(dx,dy);
      if(length>1){
       // Keep the endpoint at its projected position. Add a separate
       // direction chevron when the roll is too small to read from the tee.
       const u=dx/length,v=dy/length;
       const tip=[kick[0]+u*max(19,length),kick[1]+v*max(19,length)];
       const head=[-1,1].map(s=>[tip[0]-u*6-s*v*4,tip[1]-v*6+s*u*4]);
       for(const [ink,width] of [['#072f30ed',5],['#97fff4',2.5]]){
        if(length>9)stroke([kick,e],ink,width);
        stroke([head[0],tip,head[1]],ink,width)
       }
      }
     }
     if(!hide&&view!=='green'&&ty>85){
      let labelY=max(w<595?124:77,ty-(isBall?56:50));
      const flagTop=py-cl(ps*2.6,24,46);
      let labelX=tx;
      if(abs(px-tx)<95&&flagTop<labelY+17&&py>labelY-18)labelX=px<=tx?px+94:px-94;
      if(w>=595)labelX=min(labelX,w-178);
      labelX=cl(labelX,79,w-79);
      if(labelY<ty-19){
       stroke([[tx,ty-7],[labelX,labelY+12]],'#fffffe',1.5);
       tag(labelX,labelY,round(F.carryW)+' yd  ·  '+g.lieName(F.land,F.lieLand))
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
   const size=cl(min(w,h)*.0124,4.4,7.5),launch=near?cl((400-ms)/240,0,1):0;
   function onScreen(f){
    const q=proj(...Cinema.flightPoint(A,f,L.ground));
    // Start at the address centre, then keep the bottom of the rendered
    // ball exactly on the ground at each bounce and at rest.
    if(isBall)q[1]-=mix(size,lift,launch*(1-cl(f/.075,0,1)));
    return q
   }
   const [pos,up]=fly(A,t),head=onScreen(t),[x,y]=head,k=cl(ms/190,0,1);
   const radius=near?mix(r,size,1-(1-k)**2):size;
   const water=A.lieLand==='water'&&t>=1;
   const ground=state.weather?.ground||g.s.weather?.ground||A.ground;
   const settle=near&&t>.92&&(A.lie==='rough'||A.lie==='bunker')?proj(A.end):null;
   const settled=cl((t-.92)/.18,0,1);
   const endDepth=settle&&A.lie==='rough'?g.lieDetail?.(A.end,A.lie)?.depth:undefined;
   if(settle&&settle[2]<h*.6)lieDetail(c,A.lie,settle[0],settle[1],size,endDepth,false,settled);
   if(near&&ms<510&&(A.from==='rough'||A.from==='bunker')&&ball[2]<h*.6){
    const alpha=cl((410-ms)/190,0,1);
    lieDetail(c,A.from,ball[0],ball[1],r,A.lieDepth,false,alpha);
    if(A.from==='rough')lieDetail(c,A.from,ball[0],ball[1],r,A.lieDepth,true,alpha);
    spray(c,A,A.from,ball[0],ball[1],r,ms/510,ang(A.b,A.land)-L.a,true,ground,A.lieDepth)
   }
   if(near&&tee&&ms<220){
    c.save();c.globalAlpha=1-cl((ms-100)/120,0,1);
    stroke([[ball[0],ball[1]],[ball[0]+r*.5*cl(ms/100,0,1),ball[1]-r*.48]],'#ff7636',r*.22);c.restore()
   }
   if(isBall&&!water&&!(A.holed&&t>1.31)){
    const q=proj(pos),sun=g.s.weather?.sun;
    const offset=(sun==null?.8:-sin(sun-L.a))*min(28,up*1.7);
    c.save();c.translate(q[0]+offset,q[1]);c.scale(1.45,.4+.5*sin(L.pitch));
    const spread=radius*1.65+min(9,up*.42);
    const shadow=c.createRadialGradient(0,0,0,0,0,spread);
    shadow.addColorStop(0,'#0b1806ed');shadow.addColorStop(.48,'#10210995');shadow.addColorStop(1,'#15280700');
    c.globalAlpha=cl(1-up/35,.13,.97);dot(0,0,spread,shadow);c.restore()
   }
   const checkAt=near&&A.checkBack?(A.kick?7/6:1):Infinity;
   if(t>0)tracer(c,L,t,head,onScreen,size,put,!near,checkAt,near&&A.runOut);
   if(near&&t>=1&&t<1.25)landing(c,L,A,t,ground,g);
   if(near&&A.runOut&&t>=7/6&&t<7/6+.13)landing(c,L,A,t,ground,g,true);
   if(!(A.holed&&t>1.31)&&(!water||t<1.1)){
    c.save();
    if(water)c.globalAlpha=cl(1-(t-1)*10,0,1);
    if(near&&t<1){
     const glow=c.createRadialGradient(x,y,radius,x,y,radius*3.6);
     glow.addColorStop(0,'#fff7b794');glow.addColorStop(.35,'#ffcf6430');glow.addColorStop(1,'#ffc34600');
     c.save();c.globalAlpha=k*cl((1-t)*14,0,1);dot(x,y,radius*3.6,glow);c.restore()
    }
    if(k>0)dot(x,y,radius+1.35*k,'#11231daf');
    golfBall(c,x,y,radius,false,true);c.restore()
   }
   if(settle&&settle[2]<h*.6&&A.lie==='rough')lieDetail(c,A.lie,settle[0],settle[1],size,endDepth,true,settled);
   if(near&&ms<258)Club.draw(c,ball[0],y0,r,A.club,Club.after(ms,state.power),tee,1-cl((ms-156)/102,0,1));
 }else if(isBall&&!moving){
   if(put&&g.s.done&&!g.s.holed)golfBall(c,ball[0],ball[1],Green.radius(L),false);
   else if(put&&!g.s.done)Green.address(c,L,g,F,state);
   else if(!g.s.done){
     const depth=g.s.lie==='rough'?g.lieDetail?.()?.depth:undefined;
     lieDetail(c,g.s.lie,ball[0],ball[1],r,depth);
     golfBall(c,ball[0],y0,r,tee);
     if(!g.s.done)Club.draw(c,ball[0],y0,r,g.s.club.id,state.angle??Club.addr,tee);
     if(g.s.lie==='rough')lieDetail(c,g.s.lie,ball[0],ball[1],r,depth,true);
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
