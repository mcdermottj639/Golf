/* Procedural wraparound dome. A common noise volume gives showers, clear
   spells and golden light the same geography. No remote textures or random
   work per frame. The sun and panorama turn with the same heading. */
(()=>{
'use strict';
const W=1280,H=240,TAU=Math.PI*2;
const {abs,sin,cos,max,min,floor,atan2}=Math;
const clamp=x=>min(1,max(0,x)),mix=(a,b,t)=>a+t*(b-a);
const smooth=x=>x*x*(3-2*x);
let seed=193;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
const noise=new Float32Array(256*256);
for(let i=0;i<noise.length;i++)noise[i]=rand()-.5;
function n(x,y){
 const i=floor(x),j=floor(y),a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8;
 const fx=smooth(x-i),fy=smooth(y-j);
 return mix(mix(noise[c+a],noise[c+b],fx),mix(noise[d+a],noise[d+b],fx),fy);
}
let density, wisps;
function cloudField(){
 density=new Float32Array(W*H);
 wisps=new Float32Array(W*H);
 const cs=new Float32Array(W),ss=new Float32Array(W);
 for(let x=0;x<W;x++){cs[x]=cos(TAU*x/W);ss[x]=sin(TAU*x/W)}
 // Intersect a sloping sight line with two cloud decks. Shorter wavelengths
 // fade in the distance to keep the horizon stable at small render sizes.
 for(let y=0,addr=0;y<H;y++){
  const t=y/H,radius=3.34/(1.09-t);
  const veil=1.9/(1.08-t);
  for(let x=0;x<W;x++,addr++){
   let u=cs[x]*radius,v=ss[x]*radius;
   const curl=n(u*1.6,v*1.6)*.71;
   u+=curl;v+=n(v*1.5,u*1.5)*.56;
   let d=0,width=.74;
   for(let i=0;i<7;i++){
    d+=width*n(u,v);
    const X=u*1.81-v*.91;
    v=v*1.81+u*.91;u=X;width*=.56;
   }
   density[addr]=d;
   const a=cs[x]*veil,b=ss[x]*veil*4.4;
   wisps[addr]=n(a,b+curl)+.49*n(a*2.47,b*2.1)+.22*n(a*4.03,b*4.54+curl);
  }
 }
}
// Stops are sRGB. Last two colors specify the base and backlit edges of clouds.
const palettes={
 golden:['25476b','655f85','d18d82','ffbd76','ffe5a5','92647d','ffcf89'],
 mist:['678599','a2b9c7','d2dcde','fde5cb','f2ede1','9faeba','fff2db'],
 breeze:['0f5989','2e89bc','70b9e3','c3e1ed','ffedc1','789bbc','fffef3'],
 calm:['105d9c','358fc4','80c7ef','cae8f4','fffae4','a1bbcf','fffef7'],
 rain:['172b44','3f5667','7a92a4','abbfc5','d6dfdb','233951','c5d5dc']
};
const rgb=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
const cache=new Map();
function paint(key,region){
 if(!density)cloudField();
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d',{alpha:false});
 const stops=palettes[key].map(rgb);
 const im=ctx.createImageData(W,H),out=im.data;
 const gold=key==='golden',mist=key==='mist',rain=key==='rain';
 const bias={golden:.075,breeze:.03,calm:-.145,mist:.08,rain:.33}[key];
 for(let y=0;y<H;y++){
  const t=y/H,j=floor(t*4),f=t*4-j;
  const bg=stops[j].map((v,l)=>mix(v,stops[j+1][l],f));
  const p=stops[5],q=stops[6];
  const cover=bias-.17*(.65-t);
  const haze=1-smooth(clamp((t-.62)/.29));
  const alpha=haze*(mist?.43:rain?.87:gold?.85:1);
  const lip=gold?.11+.8*t:rain?.35:.88;
  const row=(min(H-1,y+2))*W;
  for(let x=0;x<W;x++){
   const i=y*W+x, cloud=density[i]+cover;
   const dEdge=cloud-cover-density[row+((x+W-2)%W)];
   const lit=clamp(lip+2.8*dEdge-(gold?.91:rain?.69:.87)*cloud);
   const a=alpha*smooth(clamp(cloud*(gold?4.3:5.5)));
   const veil=clamp((wisps[i]-.03)*.84)*haze*(1-a)*(gold?.86:.6);
   let k=4*i;
   out[k]=mix(mix(bg[0],q[0],veil),mix(p[0],q[0],lit),a);
   out[k+1]=mix(mix(bg[1],q[1],veil),mix(p[1],q[1],lit),a);
   out[k+2]=mix(mix(bg[2],q[2],veil),mix(p[2],q[2],lit),a);
   out[k+3]=255;
  }
 }
 ctx.putImageData(im,0,0);
 // Several overlapping ridges with progressively stronger silhouettes.
 seed=319;
 const coastal=region==='shore',metro=region==='links',crag=region==='granite',wood=region==='lake';
 const hills=gold?['d6986d','ae7761','876567','6e5561','504759']:
  mist?['c0cdce','b5c3c7','a3b5bb','81989d','677e86']:
  rain?['8b9fa9','6e8494','4b6377','3b5668','263d4e']:
  ['a6c0c5','92acb0','648c93','477e7c','347068'];
 // Artist's impressions. Cut a silhouette at the fog line so the five
 // courses retain their own visual language even on a low chase camera.
 for(let i=0;i<5;i++){
  const base=((coastal?.927:metro?.895:wood?.71:crag?.807:.842)+i*(wood?.065:crag?.047:.033))*H;
  const amp=H*(coastal?.013:metro?.011:wood?.051:crag?.036:.026)*(1-i*.081),q=i*.78;
  let fill=ctx.createLinearGradient(0,base-amp,0,base+amp*1.75);
  fill.addColorStop(0,'#'+hills[i]);fill.addColorStop(1,'#'+hills[i]+'a9');
  ctx.beginPath();ctx.moveTo(0,H);
  for(let x=0;x<=W;x++){
   const a=x*TAU/W;
   let z=sin(5*a+q)+.42*sin(11*a+q*3)+.23*sin(19*a-q)+.097*cos(54*a+q)+.05*sin(129*a);
   if(crag)z=.3*floor(z*3)+.1*sin(a*18);
   const scrub=wood?rand()*(2+i*2):coastal?.22:(rand()-.5)*(1+i*.66);
   ctx.lineTo(x,base+amp*z-scrub)
  }
  ctx.lineTo(W,H);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  if(metro&&i<3){
   // Distant fictional city blocks in two soft layers, no real landmarks.
   for(let x=0;x<W;){
    const a=x*TAU/W,cluster=.53+.28*sin(a*5+.32)+.18*sin(a*13);
    const span=3+floor(rand()*9),y=base+6;
    const tall=(.3+cluster)*(.23+rand()**2)*(36-i*5);
    ctx.fillStyle='#'+hills[i+1]+'cc';ctx.fillRect(x,y-tall,span,tall+5);
    ctx.fillStyle=gold?'#ffbe7087':'#b4ccd763';ctx.fillRect(x,y-tall,1,tall*.72);
    if(tall>21){
     ctx.fillStyle='#'+hills[i+1]+'cc';ctx.fillRect(x+span*.23,y-tall-3,span*.56,4);
     if(rand()<.4)ctx.fillRect(x+span*.45,y-tall-11,1,11)
    }
    x+=span+floor(rand()*2)
   }
  }
 }
 if(coastal){
  const y=H*.934,sea=ctx.createLinearGradient(0,y,0,H);
  sea.addColorStop(0,gold?'#d49a6b':rain?'#8da0a8':'#94c3cc');
  sea.addColorStop(1,gold?'#787578':rain?'#527182':'#378ca2');
  ctx.fillStyle=sea;ctx.fillRect(0,y,W,H-y);
  ctx.fillStyle='#fff5d96a';
  for(let j=0;j<360;j++)ctx.fillRect(rand()*W,y+(H-y)*rand(),1+rand()*15,.5)
 }
 return canvas;
}
function width(w,height){return min(W*.56,max(W*.232,H*w/height))}
function skySun(w,h,horizon,heading,Wthr){
 const height=max(horizon+1,h*.33),y=horizon+1-height;
 const delta=Wthr.sun-heading, az=atan2(sin(delta),cos(delta));
 return [w*(.5+az*W/(TAU*width(w,height))),y+height*(Wthr.sky==='golden'?.583:Wthr.sky==='mist'?.451:.34),height]
}
function drawSky(ctx,w,h,horizon,heading=0,weather,region="park"){
 if(!(horizon>0&&w>0&&h>0))return;
 const key=weather?.sky||'breeze';
 const id=region+key;
 if(!cache.has(id)){
  if(cache.size>1)cache.delete(cache.keys().next().value);
  cache.set(id,paint(key,region));
 }
 const sky=cache.get(id);
 const height=max(horizon+1,h*.33),y=horizon+1-height;
 const lens=width(w,height), center=heading/TAU*W+W*.265;
 const x=((center-lens/2)%W+W)%W;
 const a=min(lens,W-x),dx=w*a/lens;
 ctx.drawImage(sky,x,0,a,H,0,y,dx+(a<lens?1:0),height);
 if(a<lens)ctx.drawImage(sky,0,0,lens-a,H,dx,y,w-dx,height);
 if(!weather||key==='rain')return;
 const gold=key==='golden',mist=key==='mist';
 const [sx,sy]=skySun(w,h,horizon,heading,weather);
 const r=height*(gold?1.43:.92);
 if(sx< -r||sx>w+r)return;
 const glow=ctx.createRadialGradient(sx,sy,0,sx,sy,r);
 glow.addColorStop(0,'#ffffe7');
 glow.addColorStop(.035,gold?'#fff3ae':'#fffbd6cc');
 glow.addColorStop(.14,gold?'#ffcc678f':'#ffecd457');
 glow.addColorStop(.4,gold?'#ffb84f44':'#fff3c92b');
 glow.addColorStop(1,'#ffefd800');
 ctx.fillStyle=glow;ctx.fillRect(0,0,w,min(horizon+1,h));
 if(key!=='rain'){
  ctx.fillStyle=mist?'#fffef9cb':'#fffff3';
  ctx.beginPath();ctx.arc(sx,sy,max(3,height*(gold?.057:.039)),0,TAU);ctx.fill();
 }
}
Object.assign(window,{skySun,drawSky});
})();
