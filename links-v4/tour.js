// A hole tour uses the same camera, yards and terrain as play. All work on
// shot options happens on a temporary state until the player chooses Use shot.
(()=>{
'use strict';
const {max,min,PI,round,cos,sin,atan2,abs,exp,hypot}=Math;
const ease=t=>cl(t,0,1)**2*(3-2*cl(t,0,1));
function route(g,F){
 const b=g.s.ball,pin=g.hole.pin,h=g.hole;
 const raw=h.path;
 let nearest=Infinity,first=1;
 for(let i=1;i<raw.length;i++){
   const a=raw[i-1],p=raw[i],u=((b[0]-a[0])*(p[0]-a[0])+(b[1]-a[1])*(p[1]-a[1]))/max(.0001,D(a,p)**2);
   const d=D(b,mid(a,p,cl(u,0,1)));
   if(d<=nearest){first=i;nearest=d}
 }
 const points=[b];
 if(D(b,pin)>85)for(const v of raw.slice(first,-1)){
   if(D(v,points.at(-1))>9&&D(v,pin)>12&&D(v,pin)<D(b,pin)+15)points.push(v)
 }
 points.push(pin);
 const lengths=[0];
 for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+D(points[i-1],points[i]));
 const length=max(.01,lengths.at(-1));
 function at(t){
   const y=cl(t,0,1)*length;
   let i=1;
   while(i<lengths.length-1&&lengths[i]<y)i++;
   return mid(points[i-1],points[i],cl((y-lengths[i-1])/max(.001,lengths[i]-lengths[i-1]),0,1))
 }
 const soft=cl(32/length,.03,.14);
 function center(t){
   const k=min(soft,t,1-t);
   return mid(at(t),mid(at(t-k),at(t+k),.5),.5)
 }
 let carry=0,best=Infinity;
 const samples=[];
 for(let j=0;j<=80;j++){
  const t=j/80,p=center(t),d=D(p,F.land);samples.push(p);
  if(d<best){best=d;carry=t}
 }
 const hazards=[];
 for(let f of g.course.feats){
   if(f.drawn||!['bunker','water'].includes(f.kind))continue;
   const v=f.pts,bb=f.bb;
   if(!samples.some(p=>p[0]>bb[0]-58&&p[0]<bb[2]+58&&p[1]>bb[1]-58&&p[1]<bb[3]+58))continue;
   // Label an actual boundary point closest to the ball within the corridor.
   let nearest=Infinity,anchor,off=Infinity;
   for(let i=0;i<v.length;i+=2){
     const a=[v[i],v[i+1]],q=[v[(i+2)%v.length],v[(i+3)%v.length]],n=max(1,Math.ceil(D(a,q)/8));
     for(let j=0;j<n;j++){
       const p=mid(a,q,j/n),d=D(p,b);
       if(d>=nearest||d>length+47||d<4)continue;
       let lateral=Infinity;
       for(let v of samples)lateral=min(lateral,(p[0]-v[0])**2+(p[1]-v[1])**2);
       if(lateral>45*45)continue;
       nearest=d;anchor=p;off=lateral;
     }
   }
   if(anchor)hazards.push({p:anchor,d:nearest,kind:f.kind,off})
 }
 return {b,pin,length,at,center,samples,carry,F,hazards:hazards.sort((a,b)=>a.d-b.d),edges:crossings(g,F)}
}
function crossings(g,F){
 const row=Scout.read(g,F);
 if(!row)return [];
 return row.hazards.filter(a=>a.kind==='water'&&a.exit<row.carry+22&&a.exit>5)
   .map(a=>({p:mid(g.s.ball,F.land,a.exit/row.carry),d:a.exit}))
}
function camera(R,t,yaw=0,zoom=1){
 const span=cl(34/R.length,.04,.16),a=ang(R.center(max(0,t-span)),R.center(min(1,t+span)));
 const cruise=sin(t*PI),approach=ease((t-.67)/.33),lift=ease(t/.25);
 const scale=cl(R.length/190,.50,1);
 const size=(69+cruise*67-approach*12)*scale;
 const turn=.17*sin(PI*2*t)+.62*approach*approach;
 return {at:R.center(t),a:a+turn+yaw,size:cl(size*zoom,26,220),
 pitch:cl(.355+lift*.25+cruise*.18+approach*.13+(zoom-1)*.27,.21,1.2),focus:.55-.13*lift};
}
function fit(g,p){
 const b=g.s.ball,d=D(b,p);if(d<4||!Number.isFinite(d))return null;
 const test=Object.assign(Object.create(g),{s:{...g.s}});
 let best=null;
 for(const c of g.bag){
   test.s.club=c;
   let theta=ang(b,p),power=cl(d/test.fullCarry(c),.15,1),aim,F;
   // Compensate for the selected shape and the present wind. Aim at a
   // first bounce, leaving the actual roll visible separately.
   for(let i=0;i<4;i++){
     aim=point(b,theta,0,d);test.aim(aim);F=test.preview(power);
     if(i<3){
      const adjust=ang(b,p)-ang(b,F.land);
      theta+=cl(atan2(sin(adjust),cos(adjust)),-.28,.28);
      power=cl(power*d/max(1,D(b,F.land)),.15,1)
     }
   }
   const delta=D(p,F.land),cost=delta+(1-power)*8;
   if(!best||cost<best.cost)best={clubId:c.id,aim,power,F,delta,cost,point:p,remaining:D(F.end,g.hole.pin)}
 }
 if(best)best.edges=crossings(g,best.F);
 return best
}
function paint(c,L,g,R,t,opts={}){
 const {proj,w,h}=L,placed=[],top=opts.top??54,bottom=h-(opts.bottom??104),time=opts.time??0;
 const plan=opts.pick,F=plan?.F||R.F,back=opts.back;
 c.save();c.lineCap='round';c.lineJoin='round';
 function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
 function line(list,color,width=1,dash=[]){
   c.beginPath();let start=true;
   for(let [x,y,k,d] of list){
     if(k>h*.55||d< -L.up*.4||y< -h||y>h*2){start=true;continue}
     if(start)c.moveTo(x,y);else c.lineTo(x,y);start=false
   }
   c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;c.stroke();c.setLineDash([])
 }
 function marker(p,label,color,main=false,flag=false){
   const [x,y,k,d]=proj(p);
   if(x<4||x>w-4||y<top-6||y>bottom+28||d<0||k>h*.35)return;
   const stroke=flag?cl(3*k,20,39):main?17:11;
   if(flag){
    line([[x,y],[x,y-stroke]],'#12382a',3);line([[x,y],[x,y-stroke]],'#fff',1.5);
    const wave=sin(time*.008)*1.4;
    c.beginPath();c.moveTo(x,y-stroke);c.lineTo(x+stroke*.63,y-stroke*.86+wave);c.lineTo(x,y-stroke*.62);c.fillStyle='#ff5522';c.fill()
   }
   c.font='bold '+(main?'13':'12')+'px DM,sans-serif';
   const wide=c.measureText(label).width+18,pad=wide/2+6,gap=opts.hinge;
   // Move the badge to the nearest pane, leaving its leader at the real hazard.
   const tx=cl(x,gap&&x>=gap.mid?gap.right+pad:pad,gap&&x<gap.mid?gap.left-pad:w-pad);
   let ty=null;
   for(const dy of [-stroke-16,-stroke-47,stroke+14,stroke+45]){
     const z=y+dy;
     if(z<top+12||z>bottom-11||placed.some(box=>abs(z-box.y)<31&&abs(tx-box.x)<(box.w+wide)/2+4))continue;
     // Back sits below the heading on phones. Leave 4px around the 26px badge.
     if(back && tx+wide/2+4>back.left && tx-wide/2-4<back.right &&
        z+17>back.top && z-17<back.bottom)continue;
     ty=z;break
   }
   if(ty===null)return;
   placed.push({x:tx,w:wide,y:ty});
   line([[x,y-(ty<y&&flag?stroke:0)],[tx,ty]],'#143b32ab',2.8);line([[x,y-(ty<y&&flag?stroke:0)],[tx,ty]],color,1.25);
   dot(x,y,main?5:3.4,'#09281f');dot(x,y,main?3.7:2.5,color);
   c.fillStyle=main?'#072d26f2':'#0b2724de';c.beginPath();c.roundRect(tx-wide/2,ty-13,wide,26,7);
   c.fill();c.strokeStyle=color+'aa';c.lineWidth=.95;c.stroke();c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(label,tx,ty+.7)
 }
 const path=R.samples.map(p=>proj(p,.15));
 line(path,'#0f361d7a',3);line(path,'#fffce6c4',1.6,[4,6]);
 const route=Array.from({length:65},(_,i)=>proj(fly(F,i/64)[0],.2));
 line(route,'#183e2188',3.2);line(route,'#ffd36c',1.9);
 line([proj(F.land),proj(F.end)],'#ffe18a',2,[3,3]);
 const target=F.land,ring=[];
 for(let i=0;i<=64;i++){
  const s=i*PI/32;
  ring.push(proj(point(target,ang(R.b,target),cos(s)*max(2,1.48*F.sl),sin(s)*max(3,1.48*F.sc)),.1))
 }
 line(ring,'#fff7ca',1.8,[5,4]);
 if(ring.every(q=>q[3]>0)){c.fillStyle='#ffe46840';c.fill()}
 const tag=(F.club==='Dr'?'DR':F.club)+' · '+round(D(R.b,F.land))+' yd';
 if(plan){
   const [x,y]=proj(plan.point);
   c.strokeStyle='#fff';c.lineWidth=1.8;c.beginPath();c.arc(x,y,9,0,PI*2);c.stroke();
   dot(x,y,2,'#fff')
 }
 marker(R.pin,'Pin · '+round(D(R.b,R.pin))+' yd','#fffef2',true,true);
 if(D(target,R.pin)>8||plan)marker(target,tag,'#ffda74',true);
 for(let e of (plan?plan.edges:R.edges).slice().reverse()){
   marker(e.p,'Water ends · '+Math.ceil(e.d)+' yd','#a4e9ff')
 }
 const at=R.center(t);
 for(let a of R.hazards.slice().sort((x,y)=>D(x.p,at)-D(y.p,at))){
   if(placed.length>=(w<480?4:6))break;
   if(a.kind==='water'&&(plan?plan.edges:R.edges).some(e=>D(e.p,a.p)<18))continue;
   marker(a.p,(a.kind==='water'?'Water edge':'Sand edge')+' · '+round(a.d)+' yd',a.kind==='water'?'#a4e9ff':'#ffdfb1')
 }
 c.restore()
}
function open({game:g,world,shot:F,mode,reduced,icon,onExit}){
 const $=id=>document.getElementById(id),el=$('tour'),canvas=$('aerial'),R=route(g,F);
 const speed=cl(5700+12*R.length,6500,13700);
 let t=0,yaw=0,zoom=1,play=!reduced,raf=0,prev=0,start=0,pick=null,L,drag=null,closed=false,task=0;
 const origin=document.activeElement;
 $('app').inert=true;el.hidden=false;$('tourExit').focus();
 $('tourCourse').textContent=g.course.name;$('tourHole').textContent=g.hole.n;
 $('tourCard').textContent='Par '+g.hole.par+' · '+round(D(g.s.ball,g.hole.pin))+' yd to pin · Sim';
 $('tourZoom').textContent='1×';
 function controls(){
   $('tourPlay').innerHTML=icon(play?'pause':t>=1?'replay':'play');
   $('tourPlay').setAttribute('aria-label',play?'Pause flyover':t>=1?'Restart flyover':'Resume flyover');
   $('tourApply').hidden=!pick;$('tourCompare').hidden=!!pick&&canvas.clientWidth<365;
   $('tourActions').classList.toggle('picked',!!pick);
   $('tourTee').textContent=g.s.lie==='tee'?'Tee':'Ball'
 }
 function draw(quick=false){
   if(closed)return;
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const c=canvas.getContext('2d',{alpha:false}),p=min(1.65,window.devicePixelRatio||1,1580/max(w,h));
   const W=round(w*p),H=round(h*p);
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   c.setTransform(W/w,0,0,H/h,0,0);
   const cam=camera(R,t,yaw,zoom);
   L=world.paint(c,w,h,cam,quick,g.s.weather);
   const time=performance.now();
   Weather.draw(c,L,g,{moving:quick,time,reduced});
   paint(c,L,g,R,t,{pick,time:reduced?0:time,back:$('tourExit').getBoundingClientRect(),hinge:window.LinksHinge,
     top:$('tourTitle').getBoundingClientRect().bottom+2,bottom:h-$('tourBar').getBoundingClientRect().top+3});
   $('tourPosition').value=round(t*1000);
   $('tourPosition').style.setProperty('--done',(t*100).toFixed(1)+'%');
   const p0=R.center(t),a=D(p0,R.b),b=D(p0,R.pin);
   if(!pick){
     $('tourStatus').textContent=t<.01?'From the ball':t>.99?'At the green':round(a)+' yd out · '+round(b)+' to pin';
     $('tourTip').textContent=w<460?'Tap to target · Drag to orbit':'Tap to target · Drag to orbit · Simulated terrain';
   }else{
     const d=round(D(R.b,pick.point)),lie=pick.F.lieLand;
     $('tourStatus').textContent=d+' yd target · '+round(D(pick.point,R.pin))+' to pin';
     const miss=pick.delta>3?' · '+round(pick.delta)+' yd off':'';
     $('tourTip').textContent=pick.clubId+' · '+round(pick.power*100)+'% · '+(lie==='ob'?'OB':lie)+miss+(mode==='trace'?' · Draw sets power':'');
   }
 }
 function render(){
  if(task)return;
  task=requestAnimationFrame(()=>{task=0;draw(true)})
 }
 function tick(now){
   if(!play||closed)return;
   if(prev)t=min(1,t+cl(now-prev,0,96)/speed);
   prev=now;
   if(t>=1){play=false;controls();draw();return}
   draw(true);raf=requestAnimationFrame(tick)
 }
 function pause(){play=false;cancelAnimationFrame(raf);prev=0;controls()}
 function toggle(){
   if(play){pause();draw();return}
   if(t>=1)t=0;
   play=true;prev=0;controls();raf=requestAnimationFrame(tick)
 }
 function jump(v){pause();t=cl(v,0,1);yaw=0;draw()}
 function resize(){if(!closed){controls();render()}}
 function key(e){
   if(closed)return;
   if(e.key==='Escape'){e.preventDefault();finish('back')}
   else if(e.target!==$('tourPosition')&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();jump(t+(e.key==='ArrowLeft'?-.04:.04))
   }
 }
 function finish(action){
   if(closed)return;
   closed=true;cancelAnimationFrame(raf);cancelAnimationFrame(task);
   window.removeEventListener('resize',resize);window.removeEventListener('linksgeometrychange',resize);el.onkeydown=null;
   el.hidden=true;$('app').inert=false;
   const saved=pick;
   for(const id of ['tourExit','tourPlay','tourCarry','tourPin','tourTee','tourCompare','tourApply','tourZoom'])$(id).onclick=null;
   $('tourPosition').oninput=$('tourPosition').onchange=null;
   canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null;
   if(origin?.isConnected&&origin.focus)origin.focus({preventScroll:true});
   onExit(action,saved)
 }
 $('tourExit').onclick=()=>finish('back');$('tourCompare').onclick=()=>finish('compare');$('tourApply').onclick=()=>{if(pick)finish('apply')};
 $('tourPlay').onclick=toggle;
 $('tourPosition').oninput=e=>{pause();t=+e.target.value/1000;render()};
 $('tourPosition').onchange=()=>{cancelAnimationFrame(task);task=0;draw()};
 $('tourTee').onclick=()=>{pick=null;jump(0)};
 $('tourCarry').onclick=()=>{pick=null;jump(R.carry)};
 $('tourPin').onclick=()=>{pick=null;jump(1)};
 $('tourZoom').onclick=()=>{
   zoom=zoom===1?.66:zoom===.66?1.35:1;
   $('tourZoom').textContent=zoom===1?'1×':zoom===.66?'1.5×':'0.75×';
   pause();draw()
 };
 canvas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  pause();canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:yaw,t,moved:false}
 };
 canvas.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   let x=e.clientX-drag.x,y=e.clientY-drag.y;
   if(hypot(x,y)>5)drag.moved=true;
   if(!drag.moved)return;
   yaw=drag.angle-x*PI*1.56/canvas.clientWidth;t=cl(drag.t+y/canvas.clientHeight*.66,0,1);render()
 };
 canvas.onpointerup=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   cancelAnimationFrame(task);task=0;
   if(!drag.moved&&L){
     const r=canvas.getBoundingClientRect(),q=L.world(e.clientX-r.left,e.clientY-r.top);
     pick=q&&D(q,R.b)<max(355,R.length+55)&&g.lie(q)!=='ob'?fit(g,q):null
   }
   drag=null;controls();draw()
 };
 canvas.onpointercancel=canvas.onlostpointercapture=()=>{if(drag){drag=null;draw()}};
 window.addEventListener('resize',resize);window.addEventListener('linksgeometrychange',resize);el.onkeydown=key;
 controls();draw(play);
 if(play)raf=requestAnimationFrame(tick)
}
window.Tour={open,route,camera,fit,paint}
})();
