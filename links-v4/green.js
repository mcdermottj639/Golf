// Putting view. The slope field comes from the same simulated gradient used
// by the roll integrator. All distances use the course's local yard grid.
(()=>{
'use strict';
const {PI,hypot,min,max,abs,round,cos,sin,atan2}=Math, TAU=2*PI;
const radius=L=>cl(L.h*.021,7,17);
function color(c,x,y,u,v,list){
 const g=c.createLinearGradient(x,y,u,v);
 list.forEach((s,i)=>g.addColorStop(i/(list.length-1),s));return g
}
function shape(c,p,fill,stroke,lineWidth=1){
 c.beginPath();for(let v of p)c.lineTo(v[0],v[1]);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lineWidth;c.stroke()}
}
function disk(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function shade(c,x,y,w,h,rotation,opacity){
 c.save();c.translate(x,y);c.rotate(rotation);c.scale(w,h);
 let s=c.createRadialGradient(0,0,.08,0,0,1);
 s.addColorStop(0,'#0e2110');s.addColorStop(.5,'#10220fb5');s.addColorStop(1,'#1a300800');
 c.globalAlpha*=opacity;disk(c,0,0,1,s);c.restore()
}

// Height in inches above the reference. The simulator's downhill vector is
// affine, so averaging the end slopes integrates it exactly along a segment.
function rise(g,a,b){
 const u=g.slope(a),v=g.slope(b);
 return -18*((u[0]+v[0])*(b[0]-a[0])+(u[1]+v[1])*(b[1]-a[1]))
}
let mode='flow',cache;
const setMode=v=>mode=['flow','contours','clean'].includes(v)?v:'flow';
// Keep the aperture and the read ring concentric at every magnification.
const cupRadius=(L,s)=>cl(2.125*s/36,max(7.4,radius(L)*.9),max(19,radius(L)*1.5));
const squash=.947;
const smooth=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
// The cup may be just two pixels wide at distance. Magnify its immediate
// surroundings along with it so that a lip-out still follows the rim.
// This local correction fades out before the address point and is shared
// by the green read, the trace and the rolling ball.
function rollLens(L,A){
 const pin=A.pin||(A.holed?A.end:null);
 if(!pin)return p=>L.proj(p);
 const [cx,cy,k]=L.proj(pin),r=cupRadius(L,k),actual=2.125*k/36;
 const range=max(.01,min(3*r,D(A.b,pin)*k-actual));
 return p=>{
   const q=L.proj(p),d=D(p,pin)*k;
   if(d<=.00001||d>=actual+range)return q;
   const scale=1+(r-actual)/d*(d<=actual?d/actual:1-smooth((d-actual)/range));
   q[0]=cx+(q[0]-cx)*scale;q[1]=cy+(q[1]-cy)*scale;
   return q
 }
}
function cup(c,L,g){
 const [x,y,s]=L.proj(g.hole.pin),r=cupRadius(L,s);
 shade(c,x+r*.11,y+r*.16,r*1.37,r*1.24,0,.51);
 c.save();c.translate(x,y);c.scale(r,r*squash);
 const disc=(v,r,col)=>disk(c,0,v,r,col);
 disc(.02,1.1,color(c,0,-1,0,1,['#1b3416','#422f1c','#64762e']));
 disc(0,1.01,color(c,-.8,-1,.5,.8,['#fffef0','#d6d8c4','#fffff1']));
 disc(0,.912,color(c,0,-.94,0,.42,['#5d6a53','#26382a','#0b1913']));
 c.clip();
 disc(.19,.955,color(c,-.87,-.76,.74,-.05,['#8d947d','#405447','#1e3327']));
 disc(.36,.97,color(c,0,-.66,0,.86,['#192d24','#091712','#040a09']));
 c.beginPath();c.arc(0,.13,.936,3.64,4.98);c.lineWidth=.036;c.strokeStyle='#ffffdfa6';c.stroke();
 c.restore()
}

// Build a screen-space mesh of real slope samples once per camera. Each
// point contains local height, projected downhill direction and grade.
// The tilt map, level curves and animation all use this same mesh.
function topography(ctx,L,g,b,spacing){
 const {w,h,world,proj}=L;
 const cell=cl(max(w,h)/55,16,26);
 const nx=Math.ceil(w/cell),ny=Math.ceil(h/cell),dx=w/nx,dy=h/ny;
 const ref=mid(b,g.hole.pin,.5),v=g.slope(ref),px=proj(ref)[2];
 const delta=cl(hypot(...v)*36*spacing/px,.12,9);
 const interval=[.125,.25,.5,1,1.5,2,3,4,6,9].reduce((a,b)=>abs(a-delta)<=abs(b-delta)?a:b);
 const m=[],tint=document.createElement('canvas');tint.width=nx+1;tint.height=ny+1;
 const palette=tint.getContext('2d'),im=palette.createImageData(nx+1,ny+1);
 let off=0;
 for(let j=0;j<=ny;j++){
   const row=[];m.push(row);
   for(let i=0;i<=nx;i++){
     const x=i*dx,y=j*dy,p=world(x,y)||b,s=g.slope(p);
     const z=rise(g,ref,p),u=proj(p),q=proj([p[0]+s[0],p[1]+s[1]]),n=max(.000001,hypot(q[0]-u[0],q[1]-u[1]));
     row.push({x,y,z,vx:(q[0]-u[0])/n,vy:(q[1]-u[1])/n,grade:hypot(...s)});
     // Keep neutral turf at the midline, tint the higher and lower sides.
     const k=Math.tanh(z/max(.3,interval*2.8));
     im.data[off++]=k>0?248:1;im.data[off++]=k>0?176:114;im.data[off++]=k>0?39:130;
     im.data[off++]=abs(k)*157
   }
 }
 palette.putImageData(im,0,0);
 const field=(x,y)=>{
   const i=cl(Math.floor(x/dx),0,nx-1),j=cl(Math.floor(y/dy),0,ny-1);
   const a=m[j][i],b=m[j][i+1],c=m[j+1][i],d=m[j+1][i+1],p=cl(x/dx-i,0,1),q=cl(y/dy-j,0,1);
   const f=k=>mix(mix(a[k],b[k],p),mix(c[k],d[k],p),q);
   return {vx:f('vx'),vy:f('vy'),grade:f('grade')}
 };
 function contours(){
   ctx.drawImage(tint,-dx/2,-dy/2,w+dx,h+dy);
   const main=[],minor=[];
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
     const cell=[m[j][i],m[j][i+1],m[j+1][i+1],m[j+1][i]],zs=cell.map(p=>p.z);
     for(let k=Math.ceil(min(...zs)*2/interval);k<=Math.floor(max(...zs)*2/interval);k++){
       const level=k*interval/2,pts=[];
       for(let ii=0;ii<4;ii++){
         const a=cell[ii],b=cell[(ii+1)%4];
         if((a.z>level)===(b.z>level))continue;
         const u=(level-a.z)/(b.z-a.z);
         pts.push([mix(a.x,b.x,u),mix(a.y,b.y,u)])
       }
       if(pts.length>=2)(k%2?minor:main).push(...pts)
     }
   }
   for(let list of [main,minor]){
     ctx.beginPath();
     for(let i=0;i+1<list.length;i+=2){
       ctx.moveTo(...list[i]);ctx.lineTo(...list[i+1]);
     }
     ctx.lineCap='round';ctx.lineWidth=list===main?2.8:1.8;ctx.strokeStyle='#10382b55';ctx.stroke();
     ctx.lineWidth=list===main?1.25:.72;ctx.strokeStyle=list===main?'#fffedecc':'#ffffde8e';ctx.stroke()
   }
 }
 contours();return {field,interval}
}

// Integrate streamlines through projected gradients. Equal time between
// samples would vary their spacing, so retain cumulative time per segment
// and interpolate the downhill motion when drawing.
function currents(ctx,L,g,b,surface,spacing){
 const {w,h}=L,{field}=surface,tracks=[];
 const cx=w*.5,cy=h*.5,center=field(cx,cy),vx=center.vx,vy=center.vy;
 if(center.grade<.0002)return tracks;
 const step=6,span=hypot(w,h),rows=Math.ceil(span/(2*spacing)),r=rng(568);
 function trace(x,y,dir){
   let p=[],time=0;
   for(let i=0;i<span/step+1;i++){
     const s=field(x,y),speed=cl(s.grade*2770,1,91);
     if(s.grade<.00032||s.vx*vx+s.vy*vy<.24)break;
     p.push({x,y,time});
     x+=s.vx*step*dir;y+=s.vy*step*dir;time+=dir*step/speed
   }
   return p
 }
 ctx.beginPath();
 for(let k=-rows;k<=rows;k++){
   const x=cx+(k+.35)*spacing*vy,y=cy-(k+.35)*spacing*vx;
   let p=trace(x,y,-1).slice(1).reverse().concat(trace(x,y,1));
   p=p.filter(q=>q.x>=-12&&q.y>=-12&&q.x<w+12&&q.y<h+12);
   if(p.length<3)continue;
   ctx.moveTo(p[0].x,p[0].y);let grade=0;
   for(let q of p){ctx.lineTo(q.x,q.y);grade+=field(q.x,q.y).grade}
   tracks.push({p,phase:r(),period:cl(spacing*1.52/max(.001,grade/p.length*2770),1.6,24)})
 }
 ctx.lineWidth=1.5;ctx.strokeStyle='#0f433267';ctx.stroke();ctx.lineWidth=.72;ctx.strokeStyle='#d8f9e6a0';ctx.stroke();
 return tracks
}
function drift(c,tracks,time){
 const beads=[];
 for(let {p,phase,period} of tracks){
   let t0=p[0].time,t1=p[p.length-1].time,t=(time+phase*period-t0)%period;
   t=t0+(t+period)%period;
   for(let i=1;i<p.length&&t<t1;i++){
     if(t>p[i].time)continue;
     let a=p[i-1],b=p[i],u=cl((t-a.time)/max(.000001,b.time-a.time),0,1);
     const x=mix(a.x,b.x,u),y=mix(a.y,b.y,u),m=hypot(b.x-a.x,b.y-a.y);
     beads.push([x,y,(b.x-a.x)/m,(b.y-a.y)/m]);t+=period
   }
 }
 // A tapered tail remains directional with reduced motion enabled.
 for(let [s,len,col] of [[2.15,12,'#10393999'],[1.4,8,'#fffdea88'],[1.4,4,'#fffdeaec']]){
   c.beginPath();for(let [x,y,u,v] of beads){c.moveTo(x-u*len,y-v*len);c.lineTo(x,y)}
   c.strokeStyle=col;c.lineWidth=s;c.stroke()
 }
 for(let [x,y] of beads){
   disk(c,x,y,2.72,'#0e412c87');disk(c,x,y,1.8,'#fbffe9')
 }
}
function clip(ctx,pts){
 ctx.beginPath();for(let p of pts)ctx.lineTo(...p);ctx.closePath();ctx.clip()
}
function build(c,L,g,b,key,reading){
 const {w,h,proj}=L,spacing=cl(min(w,h)*.139,49,87);
 const dpr=min(2,c.canvas.width/w,1440/max(w,h));
 const p=g.hole.green.pts,bounds=[];
 for(let i=0;i<p.length;i+=2){const q=proj([p[i],p[i+1]]);bounds.push([q[0],q[1]])}
 const layer=()=>{
   const cv=document.createElement('canvas');cv.width=round(w*dpr);cv.height=round(h*dpr);
   const ctx=cv.getContext('2d');ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0);
   clip(ctx,bounds);return ctx
 };
 const grass=layer();
 const light=grass.createRadialGradient(w*.47,h*.33,0,w*.47,h*.33,min(max(w,h),min(w,h)*1.64)*.71);
 light.addColorStop(0,'#fbffbb24');light.addColorStop(.46,'#447e3d3d');light.addColorStop(1,'#082f28af');
 grass.fillStyle=light;grass.fillRect(0,0,w,h);
 const rnd=rng(187);
 for(let i=0,n=min(25000,w*h*.076);i<n;i++){
   const x=rnd()*w,y=rnd()*h;
   grass.fillStyle=i%2?'#163c1921':'#f5ffaa39';grass.fillRect(x,y,.46+rnd()*.58,.48+rnd()*1.5)
 }
 const result={key,grass:grass.canvas,hole:g.hole,bounds};
 if(reading&&mode!=='clean'){
   const grid=layer();
   grid.globalAlpha=mode==='flow'?.68:1;
   const surface=topography(grid,L,g,b,spacing);
   grid.globalAlpha=1;
   if(mode==='flow')result.tracks=currents(grid,L,g,b,surface,spacing);
   // Only one texture blit on idle frames. Keep the plain grass underneath
   // for the first fraction of a second as the overlays disappear at impact.
   grid.globalCompositeOperation='destination-over';grid.drawImage(grass.canvas,0,0,w,h);
   result.grid=grid.canvas
 }
 return result
}
function read(c,L,g,F,time,animate){
 const {w,h,proj}=L,b=g.s.ball,pin=g.hole.pin,d=D(b,pin),u=F.u;
 const heading=atan2(u[0],u[1]),p=point(b,heading,0,d);
 const project=rollLens(L,F),line=[proj(b),proj(p)],path=F.path.map(project);
 const [tx,ty]=line[1],cup=proj(pin);
 const clean=mode==='clean';
 const start=clean?[line[0],mid(...line,min(.34,85/max(1,D(...line))))]:line;
 c.setLineDash([7,5]);shape(c,start,null,'#4a360da8',4);shape(c,start,null,'#ffcf55',2.25);c.setLineDash([]);
 if(clean)return;
 if(hypot(tx-cup[0],ty-cup[1])>10){
   c.save();c.translate(tx,ty);c.rotate(atan2(ty-line[0][1],tx-line[0][0]));
   shape(c,[[0,-5],[0,5]],null,'#66511d',3.2);shape(c,[[0,-5],[0,5]],null,'#ffcf5d',2);c.restore()
 }
 shape(c,path,null,'#14362fae',3.7);c.setLineDash([1,6]);shape(c,path,null,'#fffff3',2.65);c.setLineDash([]);
 // The moving light follows exactly the same interpolation as a replay.
 if(animate){
   let t=time/cl((F.t||2)*.64,1.2,3)%1.2;
   if(t<1){
     let [v]=fly(F,t),[x,y]=project(v),k=cl(min(t,1-t)*6,0,1);
     disk(c,x,y,8*k,'#fffae744');disk(c,x,y,5*k,'#fffae796');disk(c,x,y,3*k,'#fff')
   }
 }
 if(!F.holed){
   const q=path[path.length-1];
   if(D(q,cup)>9){
     disk(c,q[0],q[1],5.3,'#0f3c30c9');disk(c,q[0],q[1],3.35,'#fcffeb')
   }
 }else{
   c.strokeStyle='#fcffdbba';c.lineWidth=1.5;
   c.beginPath();c.arc(cup[0],cup[1],cupRadius(L,cup[2])+4,0,TAU);c.stroke()
 }
 // Cross-track drift at cup distance or, for a short putt, at the end of
 // its roll. Exclude the snap of a successful putt to the cup's centre.
 const samples=F.path;
 let n=samples.length,v=b;
 if(F.holed)while(n>1&&D(samples[n-1],pin)<1e-6)n--;
 const along=q=>(q[0]-b[0])*u[0]+(q[1]-b[1])*u[1];
 for(let i=1;i<n;i++){
   let next=samples[i],end=along(next);
   if(end>=d){v=mid(v,next,cl((d-along(v))/max(end-along(v),.00001),0,1));break}
   v=next
 }
 const side=((v[0]-b[0])*u[1]-(v[1]-b[1])*u[0])*36;
 const label=abs(side)<.5?'Straight':round(abs(side))+' in '+(side>0?'right':'left');
 const slope=rise(g,b,pin),hill=abs(slope)<.05?'Level':abs(slope).toFixed(1)+' in '+(slope>0?'up':'down');
 const narrow=w<355,margin=narrow?8:13,wide=w>=595,top=wide?74:118;
 const boxW=narrow?94:108,boxH=h<300&&!wide?52:71;
 // Keep the card away from the club and both mobile camera strips.
 const y=cl((line[0][1]+cup[1])*.5-boxH*.5,top-8,h-boxH-(wide?20:65));
 const x0=wide?cl(w*.5+max(w*.185,111),w*.5+94,w-103-boxW):w-margin-boxW;
 const occluded=path.some(q=>q[1]>y-7&&q[1]<y+boxH+7&&q[0]>x0-10&&q[0]<x0+boxW+10);
 let x=occluded?max(margin,w-x0-boxW):x0;
 const tagY=max(cup[1],top);
 let tagX=cup[0]-max(54,cl(cup[2]*.1,5,19)+38);
 for(const q of [...path,line[1]])if(abs(q[1]-tagY)<22)tagX=min(q[0]-40,tagX);
 if(tagX>35&&tagY<h-70&&!(occluded&&tagY>y-16&&tagY<y+boxH+16)){
   c.save();c.translate(tagX,tagY);c.beginPath();c.roundRect(-29,-13,58,26,13);
   c.fillStyle='#0c3028ec';c.fill();c.strokeStyle='#ffffff55';c.lineWidth=1;c.stroke();
   c.font='bold 13px DM,sans-serif';c.textAlign='center';c.textBaseline='middle';
   c.fillStyle='#fffef3';c.fillText((d<1?(d*3).toFixed(1):round(d*3))+' ft',0,.5,51);c.restore()
 }
 if(y<top-13)return;
 c.save();c.translate(x,y);
 c.fillStyle=color(c,0,0,boxW,boxH,['#123d34ee','#092720f7']);c.beginPath();c.roundRect(0,0,boxW,boxH,14);c.fill();
 c.strokeStyle='#ffffff77';c.lineWidth=1;c.stroke();
 c.font='bold 11px DM,sans-serif';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle='#c8dfd3';c.fillText('SIM BREAK',boxW*.5,boxH*.205);
 c.font='bold 16px DM,sans-serif';c.fillStyle='#ffda7b';c.fillText(label,boxW*.5,boxH*.50,boxW-10);
 c.font='bold 12px DM,sans-serif';c.fillStyle='#fffef4';c.fillText(hill,boxW*.5,boxH*.81,boxW-10);c.restore()
}
function surface(c,L,g,F,state={}){
 const A=state.shot,b=A?A.b:g.s.ball;
 const key=[mode,L.w,L.h,c.canvas.width,L.a,L.pitch,L.up,...L.pos,...b].join('|');
 const reading=!g.s.done&&!A;
 if(!cache||cache.key!==key||cache.hole!==g.hole||(reading&&mode!=='clean'&&!cache.grid))cache=build(c,L,g,b,key,reading);
 c.save();c.lineCap=c.lineJoin='round';
 if(!reading||!cache.grid)c.drawImage(cache.grass,0,0,L.w,L.h);
 const time=state.reduced?0:(state.time??performance.now())*.001,animate=mode==='flow'&&!state.reduced;
 c.globalAlpha*=A?cl(1-(state.elapsed??1000)/180,0,1):reading?1:0;
 if(c.globalAlpha>0&&cache.grid){
   c.drawImage(cache.grid,0,0,L.w,L.h);
   if(cache.tracks){
     c.save();clip(c,cache.bounds);drift(c,cache.tracks,time);c.restore()
   }
 }
 if(reading)read(c,L,g,F,time,animate);
 c.restore()
}
// The putter rocks about a fixed grip. The blade, neck, shaft and weights
// use one rigid transform and the same camera that projects the start line.
function mallet(c,L,A,travel,opacity){
 const {proj}=L,b=A.b,u=A.u,base=proj(b),r=radius(L),unit=r/base[2];
 const sinLie=.355,cosLie=Math.sqrt(1-sinLie*sinLie),R=39,heel=-1.97,offset=1.57,height=1.34;
 const theta=Math.asin(cl(travel/R,-.49,.49)),C=cos(theta),S=sin(theta);
 function project(x,y,z){
   let pitch=(z-height)*cosLie-(x-heel)*sinLie-R;
   const rise=(C-1)*pitch+S*(y-offset);
   x-=rise*sinLie;z+=rise*cosLie;y=offset+C*(y-offset)-S*pitch;
   return proj([b[0]+unit*(u[1]*x-u[0]*y),b[1]+unit*(-u[0]*x-u[1]*y)],z*unit)
 }
 c.save();c.globalAlpha*=opacity;c.lineJoin=c.lineCap='round';
 const hub=project(0,2.15,.9),edge=project(2.3,2.15,.9),rotation=atan2(edge[1]-hub[1],edge[0]-hub[0]);
 shade(c,hub[0]+r*.92,hub[1]+r*.56,r*3.9,r*1.96,rotation,.83);
 const band=(y1,y2,colors)=>{const a=project(0,y1,1),d=project(0,y2,1);return color(c,a[0],a[1],d[0],d[1],colors)};
 const metal=['#5a6e72','#f4f3df','#a5bbbe','#72858e','#faf7ef','#324554'];
 const chrome=band(1,4,metal);
 const outline=[[-2.59,1.15],[-2.47,1],[2.47,1],[2.59,1.15],[2.59,1.85],[2.16,3.36],[1.83,3.65],[1.23,3.65],[.93,3.4],[.57,3.18],[-.57,3.18],[-.93,3.4],[-1.23,3.65],[-1.83,3.65],[-2.16,3.36],[-2.59,1.85]];
 const polygon=(p,z,fill,stroke,width)=>shape(c,p.map(v=>project(v[0],v[1],z)),fill,stroke,(width||.065)*r);
 const wire=(p,z,stroke,width)=>polygon(p,z,null,stroke,width);
 polygon(outline,.07,'#07141e','#0d1c1d',.1);
 polygon(outline,.58,chrome,'#1d292b');
 polygon(outline,1.02,band(1,3.7,['#394b55','#25303b','#0f1b21','#040d14']),'#35474a');
 for(let s of [-1,1]){
   let wing=[[s*2.48,1.7],[s*2.01,3.28],[s*1.78,3.46],[s*1.29,3.46],[s*1.21,3.27],[s*1.78,1.7]];
   polygon(wing,1.13,chrome,'#505f64');
   wire([[s*1.21,1.76],[s*.92,2.68]],1.18,'#afbfc0',.065);
   const m=project(s*1.69,2.95,1.17);
   disk(c,m[0],m[1],r*.273,'#162029');disk(c,m[0],m[1],r*.187,'#7c8f99');disk(c,m[0],m[1],r*.108,'#16232a');
 }
 polygon([[-2.48,1.10],[2.48,1.10],[2.48,1.63],[-2.48,1.63]],1.24,band(1.05,1.7,metal));
 wire([[-2.4,1.12],[2.4,1.12]],1.26,'#f8fff7',.085);
 wire([[0,1.14],[0,3.06]],1.29,'#091a21',.28);
 wire([[0,1.14],[0,3.06]],1.32,'#fffbdb',.14);
 wire([[-.24,2.94],[0,2.71],[.24,2.94]],1.35,'#ffbf4e',.095);
 // Project the shaft to a point close to the lens. Extend its silhouette
 // only beyond the visible edge, without approaching the projection pole.
 const shaft=t=>project(heel-t*sinLie,offset-.063*t,height+t*cosLie);
 function tube(t1,t2,w1,w2,colors){
   const a=shaft(t1),b=shaft(t2),dx=b[0]-a[0],dy=b[1]-a[1],n=max(.001,hypot(dx,dy));
   if(t2>20&&b[0]>-30&&b[1]>-30&&b[0]<L.w+30&&b[1]<L.h+30){
     const ext=1+hypot(L.w,L.h)/n;b[0]=a[0]+dx*ext;b[1]=a[1]+dy*ext
   }
   const side=(p,t)=>[p[0]+dy/n*t*unit*p[2],p[1]-dx/n*t*unit*p[2]];
   const left=side(a,w1),right=side(a,-w1);
   shape(c,[left,right,side(b,-w2),side(b,w2)],color(c,...left,...right,colors))
 }
 tube(-.38,2.7,.28,.24,metal);tube(2.65,3.2,.25,.224,['#06171f','#384041','#060c11']);
 tube(3.2,3.38,.22,.22,['#754607','#ffce6a','#7d4709']);
 const limit=cl(L.up/unit*.88,24,38);
 tube(3.38,limit,.172,.195,['#14232c','#5c7079','#f3f6ee','#7a8c9a','#354350','#0f161a']);
 c.restore()
}
function orb(c,L,A,p,{spin=0,heading=A.u,fit=1,drop=0,hole,dip=0,ground}={}){
 const {proj}=L,unit=radius(L)*fit/proj(A.b)[2];
 const origin=proj(p),[gx,gy]=ground||origin,[x,y,k]=proj(p,unit*(1-dip-drop));
 const size=k*unit,r=size*(1-.23*drop*drop);
 const q=proj([p[0]+heading[0]*unit,p[1]+heading[1]*unit],unit*(1-dip-drop));
 // The contact shadow stays on the turf as the ball enters the cup.
 shade(c,gx+r*.47,gy+r*.24,1.67*r,1.05*r,.31,.56*(1-drop));
 shade(c,gx,gy,.94*r,.83*r,0,.79*(1-drop));
 c.save();
 if(drop>.43&&hole){
   // Occlude the lower hemisphere with the near lip. The upper half of
   // the mask is open so that an incoming ball can still cover the rim.
   const [cx,cy,R]=hole;
   c.beginPath();c.ellipse(cx,cy,R*.912,R*.912*squash,0,0,PI);
   c.lineTo(cx-R*.912,cy-R*2);c.lineTo(cx+R*.912,cy-R*2);c.closePath();c.clip()
 }
 c.translate(x+gx-origin[0],y+gy-origin[1]+size*2.65*drop*drop);c.scale(r,r);
 let g=c.createRadialGradient(-.3,-.36,0,-.29,-.32,1.4);
 ['#fff','#fffef7','#e4ebf0','#abbfc8','#697985','#40505c'].forEach((s,i)=>g.addColorStop([0,.39,.65,.82,.95,1][i],s));
 disk(c,0,0,1,g);c.clip();c.rotate(atan2(q[1]-y,q[0]-x)+PI/2);
 // Stagger rows around the entire sphere. Foreshortening fades each
 // dimple and the two ends of the alignment stripe independently.
 if(r>6)for(let j=0;j<28;j++){
   const z=j*TAU/28-spin,m=cos(z);
   if(m<.05)continue;
   for(let i=-6;i<=6;i++){
     const a=(i+(j%2)*.5)*.214,u=cos(a),x=sin(a),y=sin(z)*u;
     disk(c,x,y,.078*Math.sqrt(m*u),'#485d6c28');disk(c,x,y+.026,.053*m,'#ffffff60')
   }
 }
 c.lineCap='round';
 const phi=atan2(sin(spin),cos(spin)),lo=max(-PI/2,phi-.43),hi=min(PI/2,phi+.6);
 if(hi>lo){
   c.save();c.globalAlpha*=min(1,(hi-lo)*2.3);
   shape(c,[[0,-sin(hi)],[0,-sin(lo)]],null,'#143342',.122);c.restore()
 }
 if(cos(phi-.65)>0)disk(c,0,-sin(phi-.65),.109*Math.sqrt(cos(phi-.65)),'#db8e1d');
 if(dip||drop){c.globalAlpha*=cl(.38*dip+1.27*drop*drop,0,1);disk(c,0,0,1.1,'#07140f')}
 c.restore()
}
let stance;
function address(c,L,g,F,state={}){
 if(g.s.done)return;
 const load=cl(state.load||0,0,1);stance={b:F.b,u:F.u};
 const b=L.proj(F.b),room=max(1.5,(L.h-b[1])/radius(L)-5.55);
 const reach=min(room,cl(g.s.vPerfect*.89,3.5,10));
 mallet(c,L,F,.055+reach*load,1);orb(c,L,F,F.b)
}
function follow(c,L,A,state){
 const t=max(0,state.elapsed??250);if(t>220)return;
 const [pos]=fly(A,state.progress||0);
 const ahead=D(A.b,pos)*L.proj(A.b)[2]/radius(L);
 const travel=min(ahead*.68,4.4*(1-Math.exp(-t/105)));
 // A pull or push changes the ball's initial line. Blend that small
 // difference into the release so the shaft never snaps at contact.
 const u=stance&&D(stance.b,A.b)<.0001?mid(stance.u,A.u,cl(t/110,0,1)):A.u;
 mallet(c,L,{b:A.b,u},-travel,cl((220-t)/93,0,1))
}
// Cache arc length, never the previous frame. Seeking backward reproduces
// the same rotation, even when the ball doubles back off the edge.
const lengths=new WeakMap();
function distance(path,i){
 let d=lengths.get(path);
 if(!d){
   d=new Float64Array(path.length);
   for(let j=1;j<path.length;j++)d[j]=d[j-1]+D(path[j],path[j-1]);
   lengths.set(path,d)
 }
 const j=Math.floor(i);return mix(d[j],d[min(j+1,d.length-1)],i-j)
}
function roll(c,L,A,state){
 const k=cl(state.progress||0,0,1),[p]=fly(A,k),t=state.elapsed??0;
 const project=rollLens(L,A),q=project(p),last=A.path.length-1,i=k*last,quiet=state.reduced;
 const pin=A.pin||(A.holed?A.end:null),cup=pin&&L.proj(pin),R=cup&&cupRadius(L,cup[2]);
 let fit=1,drop=0,dip=0;
 if(cup){
   // At long range the address ball is intentionally enlarged for touch.
   // Ease towards playing scale so it cannot be wider than the opening.
   const near=1-D(p,pin)/max(.01,D(A.b,pin));
   fit=mix(1,min(1,R*.49*L.proj(A.b)[2]/(cup[2]*radius(L))),smooth(near));
   if(A.holed){
     const rim=A.cupIndex>=0?A.cupIndex:max(0,last-2);
     drop=smooth((i-rim)/max(1,last-rim))
   }
   if(A.lip&&!A.holed&&!quiet&&A.lipIndex>=0){
     const contact=1-smooth(abs(i-A.lipIndex)/1.65);
     dip=.42*contact;
     if(contact>0){
       const [x,y]=L.proj(A.path[A.lipIndex]),a=atan2(y-cup[1],x-cup[0]);
       c.save();c.globalAlpha*=contact;c.beginPath();c.arc(cup[0],cup[1],R*.96,a-.64,a+.64);
       c.lineWidth=R*.1;c.strokeStyle='#fff1ba';c.stroke();c.restore()
     }
   }
 }
 if(t>0&&!quiet&&k<1){
   const path=[];
   for(let j=0;j<=18;j++)path.push(project(fly(A,max(0,k-.29*(1-j/18)))[0]));
   const start=path[0];
   if(hypot(start[0]-q[0],start[1]-q[1])>1){
     c.save();c.globalAlpha*=min(1,(1-k)*10)*(1-drop);
     if(cup){
       c.beginPath();c.rect(0,0,L.w,L.h);c.ellipse(cup[0],cup[1],R,R*squash,0,0,TAU);
       c.clip('evenodd')
     }
     const col=color(c,start[0],start[1],q[0],q[1],['#ffedbe00','#ffca5eb2','#fffef1']);
     shape(c,path,null,col,2.3);c.restore()
   }
 }
 if(drop>=1)return;
 const a=fly(A,max(0,k-.6/max(last,1)))[0],b=fly(A,min(1,k+.6/max(last,1)))[0],d=D(a,b);
 const heading=d>1e-6&&!quiet?[(b[0]-a[0])/d,(b[1]-a[1])/d]:A.u;
 const spin=quiet?0:distance(A.path,i)*L.proj(A.b)[2]/radius(L);
 orb(c,L,A,p,{spin,heading,fit,drop,dip,ground:q,hole:cup&&[cup[0],cup[1],R]})
}
window.Green={distance,surface,address,follow,roll,radius,cup,setMode,getMode:()=>mode,rise};
})();
