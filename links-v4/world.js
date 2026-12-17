/* A pinhole camera in local yards. All aiming, the scout views and ball flight share this transform. */
(()=>{
const {sin,cos,hypot,atan2,atan,min,max,abs,round,floor,PI}=Math,cl=(a,b,c)=>min(c,max(b,a)),mix=(x,y,t)=>x+t*(y-x),D=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),mid=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)],ang=(a,b)=>atan2(b[0]-a[0],b[1]-a[1]);
const sheet=(w,h)=>{let c=document.createElement('canvas'); c.width=w;c.height=h;return c};
function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296}
const point=(p,a,r,d)=>[p[0]+cos(a)*r+sin(a)*d,p[1]-sin(a)*r+cos(a)*d];
// Terrain style only. Horizontal footprints always come from the course pack.
const styles={
 'sterling-farms':{key:'park',rough:'#649842',stripe:'#78b750',stripe2:8.4,canopy:[0,1,2,2,4,1,5],size:1.05,tall:1},
 'richter-park':{key:'lake',rough:'#527d39',stripe:'#76b257',stripe2:7,canopy:[0,2,1,5,5,4,5,3,5],size:1.1,tall:1.18},
 'granite-links':{key:'granite',rough:'#7a9142',stripe:'#7eb54b',stripe2:10,canopy:[1,2,4,5,3,4,5,1],size:.95,tall:.92},
 'wianno':{key:'shore',rough:'#8d9c48',stripe:'#85bf61',stripe2:8,canopy:[4,5,5,1,5,2],size:.88,tall:.74},
 'ballys-ferry-point':{key:'links',rough:'#9b994b',stripe:'#83b653',stripe2:11,canopy:[0,1,2,4,3],size:.93,tall:.52}
};
function surface(g){
 const style=styles[g.course.id]||styles['sterling-farms'];
 const {tee,pin}=g.hole,center=mid(tee,pin,.5),n=1856,k=min(3.7,n/(D(tee,pin)+302)),x0=center[0]-n/k/2,y0=center[1]-n/k/2;
 const cv=sheet(n,n),c=cv.getContext('2d',{willReadFrequently:true}),r=rng(74);
 c.setTransform(k,0,0,k,-x0*k,-y0*k);c.fillStyle=style.rough;c.fillRect(x0,y0,n/k,n/k);
 const poly=f=>{let q=f.pts;c.beginPath();for(let i=0;i<q.length;i+=2)c.lineTo(q[i],q[i+1]);c.closePath()};
 function rim(color,size){c.strokeStyle=color;c.lineWidth=size;c.lineJoin='round';c.stroke()}
 function fill(col){c.fillStyle=col;c.fill()}
 function mow(col,sp,a){
   fill(col);c.save();c.clip();c.translate(...tee);c.rotate(-a);
   for(let i=-850;i<850;i+=sp*2){c.fillStyle='rgba(253,255,190,.2)';c.fillRect(-800,i,1600,sp)}
   c.rotate(PI/2); for(let i=-850;i<850;i+=sp*2){c.fillStyle='rgba(23,89,47,.15)';c.fillRect(-800,i,1600,sp)}
   c.restore()
 }
 const heading=ang(tee,g.hole.path[1]),facing=ang(tee,pin);
 const visible=[];
 for(let f of g.course.feats){
   if(f.bb[0]>x0+n/k||f.bb[2]<x0||f.bb[1]>y0+n/k||f.bb[3]<y0)continue;
   visible.push(f);poly(f);
   switch(f.kind){
   case 'wood':fill('#587f3a');break;
   case 'fairway':rim('#518735',7);rim('#85ac49',4.4);rim('#518637',1.1);mow(style.stripe,style.stripe2,facing+(style.key==='links'?.08:.44));break;
   case 'tee':rim('#68933c',1.4);mow('#92bc58',2.5,facing);break;
   case 'green':rim('#638e37',5);rim('#8ec54d',3.9);rim('#73a841',1.8);mow('#b0d46b',3.8,facing+.3);break;
   case 'bunker':
    rim('#6c883f',1.7);rim('#455d2a',.96);rim('#886741',.54);fill(style.key==='shore'?'#f1dfbc':'#e4cda2');
    c.save();c.clip();rim('#c09c6d',1.23);rim('#9a754b',.46);c.restore();break;
   case 'water':
    rim('#657731',4.4);rim('#97834d',2.23);rim('#414731',1.38);fill(style.key==='shore'?'#238693':style.key==='lake'?'#145161':'#186782');
    c.save();c.clip();rim('#478a85',5.5);rim('#84af86',1.4);c.restore();break;

   }
 }
 // A close-cut rectangular tee platform. It carries no simulated collision state.
 c.save();c.translate(...tee);c.rotate(-heading);c.beginPath();c.roundRect(-7.6,-8,15.2,18,2.5);rim('#48682c',2);rim('#77a741',1.35);rim('#608831',.64);
 fill('#7bb649');c.clip();c.rotate(.035);for(let i=-16;i<16;i+=4){c.fillStyle='#e6f49f41';c.fillRect(-20,i,40,2);c.fillStyle='#123f1d24';c.fillRect(i,-20,2,40)}c.restore();
 // Soft clouds of light, clumps of rough, and directional shadows in world space.
 for(let j=0;j<2350;j++){let x=x0+r()*n/k,y=y0+r()*n/k,rad=2+r()*20;
 c.beginPath();c.ellipse(x,y,rad,rad*.42,1,0,PI*2);c.fillStyle=r()<.48?'#f6e25909':'#23512b08';c.fill()}
 const trees=[];
 // A precomputed, porous leaf shadow instead of drawing 30 paths for every tree.
 const shade=sheet(104,80),sc=shade.getContext('2d'),sr=rng(739);
 sc.translate(52,40);
 for(let j=0;j<3;j++){
  sc.fillStyle='#0a2b1e56';sc.beginPath();sc.ellipse(0,0,39-j*5,28-j*2,0,0,PI*2);sc.fill()
 }
 for(let j=0;j<90;j++){
  let a=sr()*2*PI,v=sr()**.5;
  sc.beginPath();sc.arc(cos(a)*37*v,sin(a)*29*v,1+sr()*9,0,PI*2);
  sc.fillStyle='#15342050';sc.fill()
 }
 for(let t of g.course.trees){
   let [x,y]=t.p;if(x<x0-25||x>x0+n/k+25||y<y0-25||y>y0+n/k+25)continue;
   let rad=t.r*(.83+.3*t.s),i=style.canopy[floor(r()*style.canopy.length)];
   const shrub=style.key==='links'?(.47+t.s*t.s):style.key==='shore'?(.73+t.s*.61):1;
   const ht=rad*(2.45+t.s*.84)*style.tall*shrub;
   trees.push({p:t.p,h:ht,i,w:style.size*(.86+t.s*.31)*(style.key==='shore'?1.31:style.key==='links'?1.54:1)});
   rad*=cl(style.tall*shrub,.35,1.15);
   c.save();c.translate(x,y);c.rotate(-heading-.53);
   c.drawImage(shade,-.34*rad,-1.27*rad,3.68*rad,2.54*rad);c.restore()
 }
 const mat={data:c.getImageData(0,0,n,n).data,x0,y0,n,k,heading,trees,style,props:[]};
 relief(g,mat,visible);
 for(let t of trees)t.z=mat.height(t.p);
 for(let t of mat.props)t.z=mat.height(t.p);
 return mat
}
// The route packs provide plan views only. Build one repeatable *simulated*
// height field per hole, in yards. Use signed distance from the actual outlines
// for flat water, bunker walls and aprons, without changing collision geometry.
function relief(g,mat,visible){
 const {n,k,x0,y0,heading}=mat,m=n>>1,u=k*.5,a=m*m;
 const {gc,gr,slope,pin,tee}=g.hole;
 const mask=sheet(m,m),c=mask.getContext('2d',{willReadFrequently:true});
 c.setTransform(u,0,0,u,-x0*u,-y0*u);
 for(const f of visible){
  if(f.kind==='fairway'||f.kind==='tee'){
   c.fillStyle='#000';c.strokeStyle='#000';c.lineWidth=f.kind==='fairway'?6:2;
   c.beginPath();for(let j=0;j<f.pts.length;j+=2)c.lineTo(f.pts[j],f.pts[j+1]);c.closePath();c.fill();c.stroke();continue
  }
  if(f.kind!=='water'&&f.kind!=='bunker'&&f!==g.hole.green)continue;
  c.fillStyle=f.kind==='water'?'#00f':f.kind==='bunker'?'#f00':'#0f0';
  c.beginPath();for(let j=0;j<f.pts.length;j+=2)c.lineTo(f.pts[j],f.pts[j+1]);c.closePath();c.fill()
 }
 const pixels=c.getImageData(0,0,m,m).data;
 // Chamfer distance in yards. Negative is inside the polygon.
 function signed(channel){
  const d=new Float32Array(a),inset=new Uint8Array(a);
  const step=1/u,diag=step*1.4142;
  for(let i=0;i<a;i++)inset[i]=pixels[4*i+channel]>125;
  d.fill(1000);
  for(let j=1;j<m-1;j++){
   for(let i=j*m+1,end=(j+1)*m-1;i<end;i++){
    let q=inset[i];
    d[i]=q!==inset[i-1]||q!==inset[i+1]||q!==inset[i-m]||q!==inset[i+m]?
     step*.5:min(min(d[i-1],d[i-m])+step,min(d[i-m-1],d[i-m+1])+diag)
   }
  }
  for(let j=m-2;j>=1;j--){
   for(let i=(j+1)*m-2,end=j*m;i>end;i--)
    d[i]=min(d[i],min(d[i+1],d[i+m])+step,min(d[i+m-1],d[i+m+1])+diag)
  }
  for(let i=0;i<a;i++)if(inset[i])d[i]*=-1;
  return d
 }
 let water=signed(2),sand=signed(0),green=signed(1),z=new Float32Array(a);
 // Reconstruct a continuous bank around rasterized outlines. Leave the
 // mapped sand boundary and ball classification in the engine untouched.
 const bankDistance=new Float32Array(sand);
 for(let j=1;j<m-1;j++)for(let i=j*m+1;i<(j+1)*m-1;i++){
  if(Math.abs(sand[i])>9)continue;
  bankDistance[i]=(4*sand[i]+2*(sand[i-1]+sand[i+1]+sand[i-m]+sand[i+m])
    +sand[i-1-m]+sand[i+1-m]+sand[i-1+m]+sand[i+1+m])/16;
 }
 const region=mat.style.key,coast=region==='shore',dune=region==='links',rock=region==='granite',lake=region==='lake';
 let A=sin(heading),B=cos(heading),phase=(g.hole.n+g.course.id.length*7)*1.72;
 let plateau=5.5+sin(phase)*1.7,target=3.4+cos(phase*2)*2.5;
 const ease=t=>t>=1?1:t<=0?0:t*t*(3-2*t);
 for(let j=0;j<m;j++){
  let y=y0+(j+.5)/u,dy=y-tee[1],h=sin(.053*y+phase);
  for(let i=0;i<m;i++){
   let x=x0+(i+.5)/u,dx=x-tee[0],ix=j*m+i,side=B*dx-A*dy,fw=A*dx+B*dy;
   let knoll=sin(.037*fw+phase)*2.15+sin(.064*side+.017*fw)*1.78+h*.93;
   let t=2.9+knoll+.58*cos(.119*fw-.067*side)+.23*sin(.156*fw+.19*side);
   t+=ease((abs(side)-28)/52)*(2.8+sin(.042*fw)*2.1);
   if(coast||dune)t=2.6+(t-2.8)*.72+ease((abs(side)-12)/28)*sin(.12*side+.026*fw)*1.45;
   if(rock&&abs(side)>35)t+=ease((abs(side)-35)/37)*(.61*cos(.25*side)+1.39);
   if(water[ix]<34)t=mix(-.6+cl(water[ix]*.21,0,.48),t,ease(water[ix]/34));
   let px=x-gc[0],py=y-gc[1];
   if(green[ix]<33||px*px+py*py<gr*gr){
    // Integrate the engine's downhill gradient for this green.
    let elev=target-(px*slope.bx+py*slope.by+slope.dome*(px*px+py*py)/(2*gr));
    t=mix(elev,t,max(1-ease(water[ix]/9),ease(min(green[ix],Math.sqrt(px*px+py*py)-gr)/33)))
   }
   if(bankDistance[ix]<5){
    // Low rolled shoulders and a playable floor, with a little variation
    // across the face. Keep the tiny greenside traps shallower than big ones.
    const r=bankDistance[ix],bank=.95+.12*cos(x*.17+y*.06)+.09*sin(y*.21);
    t+=.25*ease((4.8-r)/4.5)-bank*ease((.48-r)/3.35)-.16*ease((-r-2.4)/4)
   }
   // Hold the entire playable tee level, including near a lake. Fade out
   // only beyond the cut line, preserving the shoreline and adjacent sand.
   let apron=max(abs(side)-8.7,abs(fw)-11.3);
   if(apron<41)t=mix(plateau,t,max(ease(apron/41),1-ease((water[ix]-.15)/6.2),1-ease((sand[ix]+.38)/3)));
   z[ix]=t*ease(min(i,m-i-1,j,m-j-1)/22)
  }
 }
 // One gentle reconstruction pass avoids stair steps on steep banks.
 // x/z samples for small, non-colliding scenery. Keep these away from
 // mapped fairway, playable sand, greens and the current tee cut.
 const props=mat.props,random=rng(68253+g.hole.n*41);
 const sow=(x,y,kind,h)=>props.push({p:[x,y],i:kind,h});
 for(let pass=0;pass<2;pass++){
  const near=pass===1,span=near?49:320,limit=near?1350:6400;
  for(let i=0;i<limit;i++){
   const x=(near?tee[0]:x0+n/(2*k))+(random()-.5)*2*span;
   const y=(near?tee[1]:y0+n/(2*k))+(random()-.5)*2*span;
   const dx=x-tee[0],dy=y-tee[1],side=dx*B-A*dy,along=dx*A+dy*B;
   if(abs(side)<8.8&&abs(along)<11.1)continue;
   const ix=floor((x-x0)*u),iy=floor((y-y0)*u);
   if(ix<=2||ix>=m-3||iy<=2||iy>=m-3)continue;
   const t=ix+m*iy,bank=water[t],j=pixels[t*4+3];
   if(j||sand[t]<.8||green[t]<1.1||bank<.26)continue;
   const patch=sin(.21*x+.17*y)+cos(.33*x-.07*y)+sin(.087*x+.085*y);
   const mass=bank<2.8&&patch>-.6;
   if(mass){
    sow(x,y,4+floor(2*random()),.46+random()*.82)
   }else if(rock&&(abs(side)>11||along>14)&&patch>1.55&&random()>.59){
    sow(x,y,6+floor(2*random()),.62+1.24*random())
   }else if(patch>(coast||dune?-1.61:rock?-.22:lake?1.44:1.97)){
    const col=coast||dune||rock?0:2;
    sow(x,y,col+floor(2*random()),(.29+random()*.41)*(coast||dune?1.14:rock?.93:.64))
   }
  }
 }
 let fine=new Float32Array(z);
 for(let i=m+1;i<a-m-1;i++)fine[i]=z[i]*.5+.125*(z[i+1]+z[i-1]+z[i+m]+z[i-m]);
 function sample(x,y){
  if(x<0||y<0||x>=m-1||y>=m-1)return 0;
  let i=(x|0)+(y|0)*m,f=x-(x|0),v=y-(y|0);
  return (fine[i]*(1-f)+fine[i+1]*f)*(1-v)+(fine[i+m]*(1-f)+fine[i+m+1]*f)*v
 }
 mat.sample=sample;
 mat.height=p=>sample((p[0]-x0)*u-.5,(p[1]-y0)*u-.5);
 // Bake directional light, carved sand banks and soft ambient occlusion into
 // the orthophoto texture. The sun casts across the fairway from the left.
 const data=mat.data,sx=.85*B-.52*A,sy=-.85*A-.52*B,r=rng(325);
 for(let j=0;j<m;j++)for(let i=0;i<m;i++){
  let z=j*m+i,dx=(fine[z+1]-fine[z-1])*.5*u||0,dy=(fine[z+m]-fine[z-m])*.5*u||0;
  let det=dx*sx+dy*sy,light=cl((1+1.68*det)/Math.sqrt(1+dx*dx+dy*dy),.55,1.32);
  let edge=bankDistance[z],bank=water[z];
  if(bank>0&&bank<4)light*=.74+.26*ease(bank/4);
  if(edge<2)light*=.9+.1*ease(abs(edge)*.81);
  // Rough coloration follows uncropped, world-locked patches. A separate
  // surface bit keeps dry turf out of the rake lines on bunker faces.
  let meadow=!pixels[z*4+3],field=0;
  if(meadow){
   field=.35*sin(i*.048+j*.069)+.32*sin(i*.099-j*.043)+.24*sin(i*.271+j*.231)+.16*cos(i*.74-j*.13);
   if(rock||coast||dune)field*=1.23;
   else field*=.62;
   light*=1+field*.11
  }
  let first=((j*n+i)*2)*4;
  for(let a=0;a<4;a++){
   const q=first+((a&1)+((a>>1)*n))*4;
   let R=data[q],G=data[q+1],V=data[q+2],noise=(r()-.5)*13;
   if(V>G&&V>76)continue;
   let sandy=edge<.65&&R>G*1.04;
   data[q+3]=sandy?1:meadow?2:3;
   if(meadow){R+=field*23;G+=field*4;V-=field*9}
   if(sandy){
    let sun=cl(.98+det*.64,.68,1.085);
    R=R*sun+noise;G=G*sun+noise;V=V*(sun*.72+.29)+noise;
    data[q]=R;data[q+1]=G;data[q+2]=V
   }else{
    data[q]=R*light*.83+noise;data[q+1]=G*light*.93+noise;data[q+2]=V*(.62+.43*light)+noise*.55;
   }
  }
 }
}
function camera(g,view,F,a,high=false,focus=.757){
 let b=g.s.ball,p=g.hole.pin,d=D(b,p),t=F.target;
 if(view==='map')return {at:mid(g.hole.tee,p,.5),a:ang(g.hole.tee,p),size:max(124,D(g.hole.tee,p)*1.39),pitch:PI/2,focus:.52};
 if(view==='green')return {at:p,a:ang(b,p),size:78,pitch:1.02,focus:.52};
 if(view==='carry')return {at:t,a,size:cl(d*.4,65,136),pitch:.87,focus:.56};
 if(g.s.club.putter)return {at:mid(b,p,.43),a:ang(b,p),size:max(6,d*1.85),pitch:1.25,focus:.55};
 const size=(high?1.65:1)*cl(d*.18,13,27);
 let pitch=high?.55:.17;
 // The old eye ray could hit the near wall of the trap first. Lift the
 // viewpoint just enough to see the ball, keeping the address point fixed.
 if(g.height&&g.s.lie==='bunker'){
   const base=g.height(b),offset=atan((focus-.5)/.95);
   let slope=0;
   for(let back=.15;back<size;back+=.19){
     const rise=g.height(point(b,a,0,-back))-base;
     slope=max(slope,rise/back)
   }
   pitch=max(pitch,atan(slope)+.085-offset)
 }
 return {at:b,a,size,pitch,focus};
}
function blend(u,v,k){
 const da=atan2(sin(v.a-u.a),cos(v.a-u.a));
 return {at:mid(u.at,v.at,k),a:u.a+da*k,size:Math.exp(mix(Math.log(u.size),Math.log(v.size),k)),pitch:mix(u.pitch,v.pitch,k),focus:mix(u.focus,v.focus,k)}
}
function lens(w,h,cam,mat){
 const {a,at,size,pitch,focus}=cam,f=h*.95,C=cos(pitch),S=sin(pitch),s=sin(a),c=cos(a);
 const dep=size*f/h,z=dep*C-(focus-.5)*h*dep*S/f,up=dep*S+(focus-.5)*h*dep*C/f;
 const pos=point(at,a,0,-z),horizon=h*.5-f*S/C;
 const ground=mat?.height||(()=>0),base=ground(at);
 function proj(p,above=0,altitude=ground(p)){
 let dx=p[0]-pos[0],dy=p[1]-pos[1],d=dx*s+dy*c,u=up+base-altitude-above,k=f/max(.01,d*C+u*S);
 return [w/2+(dx*c-dy*s)*k,h/2+(u*C-d*S)*k,k,d];
 }
 function row(y){let q=(y-h/2)/f,den=S+q*C;return [up*(C-q*S)/den,up/(f*den)]}
 function world(x,y){
  if(y<=horizon+1)return null;
  let [d,k]=row(y),r=(x-w*.5)*k;
  if(!mat)return point(pos,a,r,d);
  // Ray casting for pointer placement. March toward the nearest slope, then
  // bisect so even a click on the face of a sand trap resolves precisely.
  const dx=c*r+s*d,dy=c*d-s*r;
  const gap=t=>up*(1-t)+base-ground([pos[0]+dx*t,pos[1]+dy*t]);
  let lo=max(0,1-17/up),hi=min(1+17/up,2600/max(1,abs(d)));
  if(hi<=lo)return null;
  let step=max((hi-lo)/160,.46/(hypot(dx,dy)+.01));
  while(lo<hi&&gap(min(hi,lo+step))>0)lo+=step;
  if(lo>=hi)return null;
  hi=min(hi,lo+step);
  for(let i=0;i<14;i++){let t=(lo+hi)*.5;if(gap(t)>0)lo=t;else hi=t}
  return [pos[0]+dx*hi,pos[1]+dy*hi]
 }
 return {pos,w,h,horizon,proj,row,world,up,a,pitch,s,c,C,S,f,base,ground}
}
// Height-field rasterizer. Sweep horizontal cross-sections away from the
// viewer. Each column only emits newly visible pixels, so ridges occlude the
// ground behind them. Scan more densely around the golfer and bunker faces.
const waves=Float32Array.from({length:1024},(_,i)=>sin(i*PI/512));
function land(ctx,L,mat,quick,weather){
 let {w,h,horizon,row,pos,s,c,up,C,S,f,base}=L,{data,x0,y0,n,k,sample}=mat;
 const p=quick?min(1,704/w,480/h):min(1.8,1620/w,1270/h);
 let W=max(1,round(w*p)),H=max(1,round(h*p));
 let cv=mat.buffer||(mat.buffer=sheet(W,H));
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 let b=cv.getContext('2d');
 if(mat.scan?.width!==W||mat.scan?.height!==H){
  mat.scan={width:W,height:H,im:b.createImageData(W,H),last:new Float32Array(W*4),edge:new Int32Array(W),shine:new Float32Array(W)};
 }
 const {im,last,edge,shine:glints}=mat.scan,out=im.data;
 last.fill(0);edge.fill(H);out.fill(0);
 // Water uses subpixel ripples with the bright band under the visible sun.
 const sunX=weather&&window.skySun?window.skySun(W,H,horizon*p,L.a,weather)[0]:W*.33;
 const reflect=weather?.sky==='rain'||up>60?0:cl(1-max(0,-horizon)/h*3,0,1);
 for(let i=0;i<W;i++)glints[i]=reflect*cl(1-abs(i-sunX)*5.2/W,0,1);
 const warm=weather?.sky==='golden',grey=weather?.sky==='rain',mist=weather?.sky==='mist';
 const fade=(1-cl((up-70)/190,0,1)),gap=quick?6.3:3.4,ox=(pos[0]-x0)*k,oy=(pos[1]-y0)*k;
 // Never intersect the far ground ray above the horizon. During an
 // overhead flyover the normal overscan ray may point into the sky.
 const limit=horizon<-.41*h?row(-h*.4)[0]:1400;
 const cap=Number.isFinite(limit)&&limit>0?min(1400,limit):1400;
 let d=row(1.35*h)[0],first=true;
 for(let z=0;z<1300;z++){
   let plane=d*C+up*S;
   let distStep=min((quick?8:3.8)+max(0,d-210)*.10,gap*plane*plane/(p*f*up));
   let haze=cl((d-91)/(mist?335:600),0,.78)*fade;
   let opacity=horizon>-h*.28&&up<110?255*cl((1170-d)/530,0,1):255;
   let strength=cl(1.25-abs(d)*.025,.055,1);
   let cx=ox+s*d*k,cy=oy+c*d*k;
   for(let ix=0;ix<W;ix++){
     if(!edge[ix])continue;
     let j=ix*4,r=((ix+.5)/p-w*.5)/f;
     let offset=r*(plane-S*last[j+3])*k;
     let x=cx+c*offset,y=cy-s*offset;
     let el=sample(x*.5-.5,y*.5-.5)-base;
     if(!quick&&abs(el-last[j+3])*S>.06){
       offset=r*(plane-S*el)*k;x=cx+c*offset;y=cy-s*offset;
       el=sample(x*.5-.5,y*.5-.5)-base
     }
     let den=plane-S*el;
     let Y=(h*.5+((up-el)*C-d*S)*f/max(.05,den))*p;
     let prev=last[j+2],end=max(0,round(Y));
     if(end<edge[ix]&&Y<prev&&!first&&den>.05){
       const inv=1/max(.00001,prev-Y),du=(last[j]-x)*inv,dv=(last[j+1]-y)*inv;
       let u=x+(end+.5-Y)*du,v=y+(end+.5-Y)*dv,off=(end*W+ix)*4;
       for(let iy=end;iy<edge[ix];iy++,u+=du,v+=dv,off+=W*4){
        let addr=((v|0)*n+(u|0))*4,valid=u>=0&&v>=0&&u<n-1&&v<n-1;
        let R=valid?data[addr]:93,G=valid?data[addr+1]:135,B=valid?data[addr+2]:65;
        // Blend the near texture through landing and the transition into
        // address. A texel's centre is half a sample inside the course map.
        if(valid&&den<f*(quick?.16:.46)&&u>=.5&&v>=.5){
          const tx=u-.5,ty=v-.5,xf=tx-(tx|0),yf=ty-(ty|0);
          addr=((ty|0)*n+(tx|0))*4;
          const A=(1-xf)*(1-yf),B1=xf*(1-yf),T=(1-xf)*yf,D=xf*yf,l=addr+4*n;
          R=R*A+data[addr+4]*B1+data[l]*T+data[l+4]*D;
          G=G*A+data[addr+5]*B1+data[l+1]*T+data[l+5]*D;
          B=B*A+data[addr+6]*B1+data[l+2]*T+data[l+6]*D
        }
        // World-locked detail keeps blades and sand stationary during a pan.
        const seed=Math.imul((u*34)|0,150001151)^Math.imul((v*34)|0,354357697);
        let noise=Math.imul(seed^(seed>>>11),197654123)/2147483648;
        if(B>G&&B>75){
          let rowSeed=Math.imul((iy*5737)^(iy*11>>>2),70393501);
          let wave=waves[(ix*19+rowSeed)&1023]+waves[(ix*7+(rowSeed>>9))&1023]+.54*noise;
          let shine=glints[ix],l=7.6*wave+noise*4.8+shine*(wave>1.69?92:10);
          let trees=cl(.5+.28*waves[(ix*7+73*wave)&1023]+.23*waves[(ix*14)&1023]+.06*wave,0,1);
          R+=l+(warm?17+shine*69:grey?9:-1)-trees*16;
          G+=l+(warm?shine*23:grey?-13:5)-trees*16;
          B+=l+(warm?-8-shine*25:grey?-4:13)-trees*10;
        }else{
          let l=noise*(strength*21+3);
          if(valid&&data[addr+3]===1){
            const rake=(u*.84+v*.54)/k+.2*waves[((u-v)*13)&1023];
            l=l*.65+waves[(rake*3160)&1023]*3.4*strength
          }
          R+=l+(warm?16:0);G+=l-(grey?9:0);B+=l*.57+(warm?-7:grey?6:0)
        }
        out[off]=R+(188-R)*haze;out[off+1]=G+(210-G)*haze;out[off+2]=B+(190-B)*haze;out[off+3]=opacity
       }
       edge[ix]=end
     }
     last[j]=x;last[j+1]=y;last[j+2]=Y;last[j+3]=el
   }
   if(d>=cap)break;
   first=false;d=min(cap,d+max(.002,distStep))
 }
 b.putImageData(im,0,0);ctx.drawImage(cv,0,0,w,h)
}
// Tufts vary in seed, direction, seedhead height and color. A single
// cached draw per clump allows thousands of stems near the tee.
let brush;
function vegetation(){
 if(brush)return brush;
 const seq=rng(691),sprays=[];
 for(let i=0;i<8;i++){
   const rock=i>=6,reeds=i>=4,tall=i===4||i===5;
   const cv=sheet(tall?104:196,80),c=cv.getContext('2d');
   c.translate(cv.width*.49,74);
   c.fillStyle='#20361752';c.beginPath();c.ellipse(5,0,tall?34:71,5,.01,0,PI*2);c.fill();
   if(rock){
    // Nested facets provide stable highlights and a dark broken lower rim.
    for(let b=0;b<6;b++){
     const x=(seq()-.5)*113,y=seq()*5-5,h=(b===0?44:10)+seq()*21,W=h*(.62+.32*seq());
     c.save();c.translate(x,y);c.scale(W*.01,h*.01);
     const facet=(pts,color)=>{c.fillStyle=color;c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.fill()};
     const q=seq()*21,d=seq()*25;
     facet([[-94,0],[-86,-43],[-39-q,-78],[15,-100],[86,-75+d],[103,-30],[101,0]],'#383c37');
     facet([[-89,-4],[-85,-41],[-39-q,-78],[14,-100],[4-d,-44],[-59,-28]],'#898892');
     facet([[-39-q,-78],[15,-100],[86,-75+d],[4-d,-44]],'#c9b997');
     facet([[4-d,-44],[86,-75+d],[96,-34],[21,-21],[-6,-4]],'#6d6864');
     facet([[4-d,-44],[22,-23],[85,-30],[90,-16],[-66,-18]],'#524f4e');
     c.restore()
    }
   }else{
    const palette=tall?['3f4b1f','546023','7f802c','ada948','c6c462']:i<2?['514d1c','777125','a5983d','ccaf59','e5d695']:['263d1d','475422','6f882f','8caa44','a6b857'];
    for(let j=0;j<195;j++){
      const t=seq()-.5,x=t*(tall?58:145),a=x*.22+(seq()-.5)*(tall?17:28);
      const h=(.28+seq()*.69)*67*(1-.86*t*t*2.5),lean=h*(i%2?.18:-.13);
      c.lineWidth=.95+seq()*2.5;c.strokeStyle='#'+palette[floor(4.95*seq())];c.beginPath();c.moveTo(x,seq()*4);
      c.quadraticCurveTo(x+lean*.4,-h*.64,x+lean+a,-h);c.stroke();
      if(j%4===0&&h>40){
       c.strokeStyle=tall?'#ae7f41':'#efe293';c.lineWidth=tall?3:1.65;
       c.beginPath();c.moveTo(x+lean+a,-h);c.lineTo(x+lean+a+lean*.26,-h-8);c.stroke()
      }
    }
   }
   sprays.push(cv)
 }
 brush=sprays;
 return sprays
}
function scape(ctx,L,mat,quick,weather){
 let {w,h,horizon,proj,pitch,up}=L;ctx.save();ctx.fillStyle='#b3d7ce';ctx.fillRect(0,0,w,h);
 // Bring the painted ridgeline under the far fog fade. The distant terrain
 // fades through it during high camera moves, avoiding a flat cutoff.
 const ridge=horizon+h*cl((L.up+L.base)*.00155,.014,.18);
 if(ridge>0)window.drawSky(ctx,w,h,ridge,L.a,weather,mat.style.key);
 land(ctx,L,mat,quick,weather);
 let sprites=window.forestFor(mat.style.key),forest=[];
 const cameraTilt=cl((pitch-.3)/1.25,0,1);
 for(let t of mat.trees){
  let dx=t.p[0]-L.pos[0],dy=t.p[1]-L.pos[1],d=dx*L.s+dy*L.c;
  if(d>(quick?370:460))continue;
  const u=up+L.base-t.z,den=d*L.C+u*L.S;
  if(den<=.01)continue;
  const k=L.f/den,ht=t.h*k,delta=cameraTilt;
  if(ht<3||k>h*.18)continue;
  let x=w*.5+(dx*L.c-dy*L.s)*k,y=h*.5+(u*L.C-d*L.S)*k;
  if(x< -ht||x>w+ht||y<horizon-h*.1||y-ht>h||y<0)continue;
  if(pitch<.7&&y>h*.78&&abs(x-w/2)<w*.42)continue;
  forest.push({x,y,d,k,t,ht,delta})
 }
 const plants=vegetation();
 if(pitch<.98&&up<47){
  const far=quick?92:142;
  for(let t of mat.props){
   const dx=t.p[0]-L.pos[0],dy=t.p[1]-L.pos[1],d=dx*L.s+dy*L.c;
   if(d<2||d>far||abs(dx*L.c-dy*L.s)>w*(d+up)*.65/L.f+2)continue;
   let [x,y,k]=proj(t.p,0,t.z),ht=t.h*k;
   if(ht<(quick?3.45:1.50)||x< -ht||x>w+ht||y<0||y-ht>h)continue;
   if(abs(x-w/2)<w*.23&&y>h*.56)continue;
   forest.push({x,y,d,k,t,ht,delta:-1})
  }
 }
 forest.sort((a,b)=>b.d-a.d);
 for(let {x,y,d,k,t,ht,delta} of forest){
   if(delta<0){
    const src=plants[t.i],tw=ht*src.width/80;
    ctx.globalAlpha=cl((ht-(quick?2:1))*.28,0,.94);
    ctx.drawImage(src,x-tw*.49,y-ht*.925,tw,ht);
    continue
   }
   let sprite=sprites[t.i],tw=ht*t.w*sprite.width/sprite.height,fade=cl(1-(d-70)/490,.2,1);
   if(quick&&fade<.39)continue;
   if((quick&&ht<108)||ht<55){
    if(!mat.treesLow)mat.treesLow=sprites.map(sprite=>{
      let low=sheet(round(sprite.width/sprite.height*94),94);
      low.getContext('2d').drawImage(sprite,0,0,low.width,low.height);return low
    });
    sprite=mat.treesLow[t.i]
   }
   ctx.globalAlpha=fade;
   if(delta<.82)ctx.drawImage(sprite,x-tw/2,y-ht*(1-delta*.14),tw,ht*(1-delta*.14));
   else {
    let r=ht*.39;ctx.fillStyle=['#47762c','#497e39','#316638','#41662f','#3a723a','#265336'][t.i];ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fill();ctx.beginPath();ctx.arc(x-r*.21,y-r*.19,r*.76,0,PI*2);ctx.fillStyle='#bfd95451';ctx.fill();
   }
 }
 ctx.globalAlpha=1;
 if(horizon>0){
  if(!quick){
    // Batch foreground grass into four color layers, never on water or sand.
    const n=Math.min(14600,Math.floor(w*h*.056)),rnd=rng(18);
    for(let pass=0;pass<4;pass++){
     ctx.beginPath();
     for(let j=0;j<n*.25;j++){
      const x=rnd()*w,y=h*(.62+rnd()*.384);
      const [d,k]=L.row(y),p=point(L.pos,L.a,(x-w*.5)*k,d),x0=(p[0]-mat.x0)*mat.k,y0=(p[1]-mat.y0)*mat.k;
      const i=(((y0|0)*mat.n+(x0|0))<<2)+3,kind=mat.data[i];
      if(kind!==2&&kind!==3)continue;
      const len=(y/h-.58)*rnd()*(kind===2?13.8:6);
      ctx.moveTo(x,y);ctx.lineTo(x+.58,y);ctx.lineTo(x+len*(pass%2?.47:-.3),y-len)
     }
     ctx.fillStyle=['#283e1181','#47792f77','#cee87964','#f7ff9a7a'][pass];ctx.fill()
    }
  }
  let haze=ctx.createLinearGradient(0,horizon-h*.15,0,horizon+h*.18);
  haze.addColorStop(0,'#fffacc00');haze.addColorStop(.44,'#fffac51d');haze.addColorStop(1,'#ffffcd00');
  ctx.fillStyle=haze;ctx.fillRect(0,0,w,h)
 }
 ctx.restore()
}
function fly(A,k){
 if(A.putt){let i=cl(k,0,1)*(A.path.length-1);return [mid(A.path[floor(i)],A.path[min(floor(i)+1,A.path.length-1)],i%1),0]}
 if(k>=1){
  const u=cl((k-1)*3,0,1);
  if(A.kick){
   // A small forward skip, then the spin takes hold. The second half
   // follows the recorded return to the same spot in play and replay.
   if(u<.5){
    const t=2*u;
    return [mid(A.land,A.kick,t*(2-t)),4*t*(1-t)*min(.21,D(A.land,A.kick)*.32)]
   }
   const t=2*u-1;
   return [mid(A.kick,A.end,t*t*(3-2*t)),0]
  }
  // A firm landing skips forward twice. Thick grass and soft turf absorb
  // most of the bounce. Both contacts stay on the shared replay clock.
  const soft=['Soft','Damp','Wet'].includes(A.ground);
  const energy=A.lieLand==='rough'?.2:A.runOut?1.32:soft?.48:1;
  const bounce=min(.92,A.roll*.123*energy);
  // Return to turf at 7/6 for the second contact. A much shorter
  // second hop gives way to a true roll before the ball stops.
  const first=u<.5,t=first?2*u:cl((u-.5)/.20,0,1);
  const rise=4*t*(1-t)*bounce*(first?1:A.runOut?.22:.11);
  const f=u*(2-u),at=mid(A.land,A.end,f);
  if(A.rollBend){
    at[0]+=A.rollBend[0]*f*(f-1);
    at[1]+=A.rollBend[1]*f*(f-1)
  }
  return [at,rise]
 }
 let p=mid(A.b,A.land,k),cu=A.curve*k*(k-1);
 let y=A.apex*4*k*(1-k);
 if(A.profile?.length===17){
  const q=cl(k,0,1)*16,i=min(15,floor(q)),z=A.profile;
  y=max(0,y+mix(z[0],z[16],k)-mix(z[i],z[i+1],q-i))
 }
 return [[p[0]+cu*A.rgt[0],p[1]+cu*A.rgt[1]],y]
}
// Only one terrain tile stays resident across resets. A new putt, repeat
// tee or look at the same hole can reuse all baked lighting and geometry.
let latest;
class World{
 constructor(g){
  if(!latest||latest.hole!==g.hole||latest.course!==g.course){
   latest={hole:g.hole,course:g.course,mat:surface(g)}
  }
  this.mat=latest.mat;g.height=this.mat.height;this.g=g;this.signature=''
 }
 paint(ctx,w,h,cam,quick=false,weather=this.g.s.weather){
 let sig=[w,h,...cam.at,cam.a,cam.size,cam.pitch,cam.focus,weather?.sky,quick,ctx.canvas.width,ctx.canvas.height].join('|');
 let L=lens(w,h,cam,this.mat);
 if(this.signature!==sig){
  this.signature=sig;
  const scale=quick?min(1,845/w,640/h):ctx.canvas.width/w;
  let width=round(w*scale),height=round(h*scale);
  let layer=this.layer||(this.layer=sheet(width,height));
  if(width!==layer.width||height!==layer.height){layer.width=width;layer.height=height}
  let c=layer.getContext('2d');c.setTransform(width/w,0,0,height/h,0,0);scape(c,L,this.mat,quick,weather)
 }
 ctx.drawImage(this.layer,0,0,w,h);return L
 }
}
Object.assign(window,{World,viewCamera:camera,blendCamera:blend,lens,fly,point,D,mid,ang,cl,mix,rng});
})();
