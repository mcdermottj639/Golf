// Foreground model. Right, up, downrange are the three axes, in ball radii.
// A negative angle takes the club towards the viewer. Zero is contact.
(()=>{
'use strict';
const {sin,cos,abs,max,min,PI,hypot}=Math;
const addr=-.113,top=-1.41;
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const mul=(v,k)=>v.map(q=>q*k);
function config(id){
 const driver=id==='Dr',wood=driver||id==='Mini'||id==='3W'||id==='5W'||id==='4H';
 const size=driver?1:id==='4H'?.75:wood?.86:1;
 return {wood,driver,size,len:driver?49:wood?46:41,loft:driver?.17:wood?.28:id.endsWith('i')?.17+.047*parseInt(id):.76};
}
function pose(id,theta,tee){
 const {wood,driver,size,len,loft}=config(id);
 // The face centre travels on an inclined arc. Hinging the shaft separately
 // keeps the grip on the player's side as the head swings through.
 const side=wood?.48:.446,up=Math.sqrt(1-side*side),R=driver?34:wood?32:30;
 const axis=[up,side,0],lift=[-side,up,0],down=[0,0,1];
 const a=theta,depth=R*sin(a),height=R*(1-cos(a));
 const u=cl(abs(theta)/1.5,0,1),hinge=theta*(.49-.12*u),roll=-.67*theta;
 const tilt=.22*u*u,hand=add(mul(lift,cos(tilt)),axis,-sin(tilt));
 const rolledAxis=add(mul(axis,cos(tilt)),lift,sin(tilt));
 const turn=add(mul(hand,cos(hinge)),down,-sin(hinge));
 const tangent=add(mul(down,cos(hinge)),hand,sin(hinge));
 const lateral=add(mul(rolledAxis,cos(roll)),tangent,-sin(roll));
 const along=add(mul(tangent,cos(roll)),rolledAxis,sin(roll));
 const across=add(mul(lateral,up),turn,-side),vertical=add(mul(turn,up),lateral,side);
 // At impact the face plane is tangent to the back of the ball.
 const anchor=[-(theta<0?.316:.72)*height,-sin(loft)+(theta<0?.925:.69)*height,depth-cos(loft)];
 const xyz=(x,y,z)=>add(add(add(anchor,across,x*size),vertical,y*size),along,z*size);
 const hosel=xyz(wood?-2.07:-1.84,wood?.16:.28,wood?-.87:-.48);
 const handle=add(hosel,turn,len);
 return {anchor,xyz,hosel,handle,turn,wood,driver,size,len,loft,ground:tee?1.49:1};
}
function hull(points){
 let list=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),h=[];
 const side=(p,n)=>{
  while(h.length>n+1){
   let a=h[h.length-2],b=h[h.length-1];
   if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>0)break;
   h.pop()
  }
  h.push(p)
 };
 for(let p of list)side(p,0);h.pop();let n=h.length;
 for(let i=list.length-1;i>=0;i--)side(list[i],n);
 h.pop();return h
}
function draw(c,x,y,r,id,theta,tee,opacity=1,shadow=true){
 const p=pose(id,theta,tee),{wood,driver,xyz,hosel,handle,len,turn,loft}=p;
 const eye=175,tilt=.4,S=sin(tilt),C=cos(tilt);
 const proj=([a,b,d])=>{let n=eye/(eye+d*C-b*S);return [a*n,-(C*b+S*d)*n,n]};
 const point=(a,b,d)=>proj(xyz(a,b,d));
 const hp=proj(hosel),end=proj(handle),center=point(0,0,wood?-1.75:-.34);
 const [cx,cy,scale]=center,sz=scale*p.size;
 c.save();c.translate(x,y);c.scale(r,r);c.globalAlpha*=opacity;
 const line=(pts,color,width=.05,closed=false)=>{
   c.beginPath();for(let p of pts)c.lineTo(p[0],p[1]);if(closed)c.closePath();c.lineWidth=width;c.strokeStyle=color;c.stroke()
 };
 const poly=(pts,color,edge,w=.06)=>{
   c.beginPath();for(let p of pts)c.lineTo(p[0],p[1]);c.closePath();c.fillStyle=color;c.fill();
   if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
 };
 const grad=(x,y,u,v,colors)=>{let g=c.createLinearGradient(x,y,u,v);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g};
 if(shadow&&p.anchor[1]<8){
  const alt=max(0,p.anchor[1]+sin(loft)),q=proj(add(xyz(0,0,wood?-1.7:-.35),[.65+alt*.6,0,.2]));
  const sy=proj([0,-p.ground,xyz(0,0,wood?-1.7:-.35)[2]])[1];
  c.save();c.translate(q[0],sy);c.rotate(.07);c.scale((wood?3.8:2.8)*sz,(wood?1.44:.76)*sz+alt*.07);
  c.globalAlpha*=1/(1+alt*.6);
  let g=c.createRadialGradient(0,0,.04,0,0,1);['#0c1608ec','#0f240c91','#122a0500'].forEach((s,i)=>g.addColorStop(i*.5,s));
  c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,PI*2);c.fill();c.restore()
 }
 // The shaft, collars and head all project from the same socket.
 const dx=end[0]-hp[0],dy=end[1]-hp[1],norm=max(.001,hypot(dx,dy)),nx=-dy/norm,ny=dx/norm;
 function tube(d1,d2,w1,w2,colors){
   let a=proj(add(hosel,turn,d1)),b=proj(add(hosel,turn,d2));
   const edge=(v,w)=>[v[0]+nx*w*v[2],v[1]+ny*w*v[2]];
   let aa=edge(a,-w1),ab=edge(a,w1),bb=edge(b,w2),ba=edge(b,-w2);
   poly([aa,ab,bb,ba],typeof colors==='string'?colors:grad(aa[0],aa[1],ab[0],ab[1],colors))
 }
 const graphite=['#040e15','#183039','#b7ced2','#394d55','#08161c','#020c11'],chrome=['#222c32','#a8b3b8','#fffef6','#829799','#3c5056','#d9e5ee','#233540'];
 tube(0,len,.162,.265,wood?graphite:chrome);
 tube(.05,1.55,.318,.23,wood?graphite:chrome);tube(1.48,2.05,.234,.194,graphite);
 tube(1.54,1.66,.24,.228,'#edab37');tube(2.16,2.23,.19,.19,'#e2e9de');
 if(wood){tube(4.2,4.38,.19,.19,'#869fa5');tube(4.52,4.59,.19,.19,'#d6e4e4')}
 tube(len-9,len,.332,.397,['#071312','#344043','#0c1918','#050c0e']);
 const steel=grad(cx,cy-1.8*sz,cx+.45*sz,cy+1.7*sz,['#243847','#dae7ee','#778685','#fffbed','#617077','#263542','#aebac2','#182530']);
 if(wood){
   // Rounded pear-shaped shells, built around a flatter face at the front.
   function ring(y,rx,rz,offset=0){
    let a=[];for(let j=0;j<36;j++){
      let k=j*PI/18,v=cos(k),u=sin(k);
      let z=-1.97+rz*v;
      if(v>0)z+=.54*v*(1-v)-Math.tan(loft)*y*v;
      a.push(point(.13+rx*u*(1+.245*v)+offset,y-.16*u*u+.32*min(0,v),z))
    }return a
   }
   const base=ring(-1.08,1.89,1.64),belt=ring(-.60,2.42,1.85),rim=ring(.04,2.62,2.0),lip=ring(.8,2.45,1.96),lid=ring(1.07,1.95,1.65),peak=ring(1.18,1.31,1.04);
   const silhouette=hull([...base,...belt,...rim,...lip,...lid,...peak]);
   let lacquer=grad(cx-.27*sz,cy-1.3*sz,cx+.15*sz,cy+1.7*sz,['#3c5059','#14222c','#0b151f','#273d49','#060e16','#01080d']);
   poly(silhouette,lacquer,'#0c1920',.082*sz);
   c.save();c.clip();
   const crown=hull([...rim,...lip,...lid,...peak]);
   const gloss=c.createRadialGradient(cx-.92*sz,cy-1.15*sz,.06,cx-.6*sz,cy-.84*sz,3.48*sz);
   ['#adc3ca','#527185','#1c3749','#0d1e2a','#050d16','#1d3039'].forEach((v,i)=>gloss.addColorStop([0,.14,.31,.59,.86,1][i],v));
   poly(crown,gloss);
   c.save();c.clip();
   for(let i=-21;i<27;i++){
    line([[cx+i*.16*sz,cy-2.4*sz],[cx+(i-10)*.16*sz,cy+2.4*sz]],'#dae8ee0e',.045);
   }c.restore();
   line(rim.slice(8,28),'#e6a039',.095*sz);
   line(lip.slice(9,27),'#bbd5de63',.052*sz);
   line([...lip.slice(29),...lip.slice(0,9)],'#c6d6da',.091*sz);
   line([...lid.slice(30),...lid.slice(0,8)],'#effffa8a',.064*sz);
   poly([point(0,1.11,-.52),point(-.27,1.2,-1.21),point(.27,1.2,-1.21)],'#fffce7');
   c.restore();
 }else{
   // The shaped back and bevels of a cavity-back iron, not its striking face.
   let edge=[[-1.97,-.41],[-1.93,.51],[-1.5,.46],[.98,1.36],[1.66,1.48],[2.02,1.3],[2.22,.87],[2.26,.21],[2.12,-.27],[1.67,-.46],[.04,-.56]];
   const ring=(d,s=1)=>edge.map(([a,b])=>point(a*s,b*s,-d-b*s*Math.tan(loft)));
   poly(hull([...ring(0),...ring(.88,.94),...ring(.45,1.03)]),steel,'#1d3036',.065);
   poly(ring(.92,.94),steel,'#f5f6f0',.05);
   poly(ring(.962,.75),grad(cx,cy-1*sz,cx,cy+.5*sz,['#546570','#071820','#354650']),'#212d32',.05);
   line([point(-1.3,.06,-1),point(.92,.04,-1),point(1.48,.31,-1.15)],'#f7b642',.105);
   line([point(-1.73,-.23,-.85),point(.2,-.36,-.71),point(1.65,-.24,-.85)],'#e1e7e9',.095);
 }
 c.restore()
}
const back=k=>mix(addr,top,.5-.5*cos(PI*cl(k,0,1)));
const down=(angle,k)=>angle*(1-cl(k,0,1)**2.35);
const after=(ms,power=1)=>1.93*(1-Math.exp(-max(0,ms)*(.0025+.00145*power)));
window.Club={addr,top,pose,draw,back,down,after};
})();
