// Yardages come from the same simplified polygons as the game. The scout
// looks straight from the ball toward projected first bounce, even on a fade.
(()=>{
'use strict';
const {abs,min,max,hypot,round}=Math;
const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const eps=1e-6;
const colors={fairway:'#75ae53',green:'#b5db6d',water:'#409cc4',bunker:'#ffdc9f',tee:'#80a75f'};
const names={fairway:'Fairway',green:'Green',bunker:'Bunker',water:'Water',rough:'Rough',ob:'Out of bounds',trees:'Trees'};
function basis(base,target){
 const d=distance(base,target),ux=(target[0]-base[0])/d,uy=(target[1]-base[1])/d;
 return (x,y)=>[(x-target[0])*uy-(y-target[1])*ux,(x-target[0])*ux+(y-target[1])*uy];
}
function transform(f,xy){
 const v=[];
 for(let i=0;i<f.pts.length;i+=2)v.push(xy(f.pts[i],f.pts[i+1]));
 return v;
}
// Half-open crossings count shared vertices once and allow concave shapes.
function slice(v,axis){
 const a=[],spans=[];
 for(let i=0,j=v.length-1;i<v.length;j=i++){
   const p=v[j],q=v[i],u=p[1-axis],w=q[1-axis];
   if((u>0)!==(w>0))a.push(p[axis]+(q[axis]-p[axis])*u/(u-w));
 }
 a.sort((a,b)=>a-b);
 for(let j=0;j+1<a.length;j+=2)if(a[j+1]-a[j]>eps)spans.push({lo:a[j],hi:a[j+1]});
 return spans
}
function union(list){
 const spans=[];
 for(const s of list.sort((a,b)=>a.lo-b.lo)){
   const p=spans[spans.length-1];
   if(p&&s.lo<=p.hi+eps)p.hi=max(p.hi,s.hi);
   else spans.push({...s});
 }
 return spans
}
const contains=span=>span.lo<=0&&span.hi>=0;
const hazard=k=>k==='water'||k==='bunker';
function widthAt(land,across){
 if(!['fairway','green'].includes(land))return null;
 // A modeled strip can overlap a surveyed polygon. Prefer the mapped span,
 // then clip it at higher-priority surfaces according to lieAt().
 for(const modeled of [false,true]){
   const span=union(across.filter(s=>s.kind===land&&s.modeled===modeled)).find(contains);
   if(!span)continue;
   for(const s of across){
     if(s.kind!=='water'&&!(land==='fairway'&&['green','bunker'].includes(s.kind)))continue;
     if(contains(s))return null;
     if(s.hi<0)span.lo=max(span.lo,s.hi);
     if(s.lo>0)span.hi=min(span.hi,s.lo);
   }
   return {kind:land,modeled,left:-span.lo,right:span.hi,width:span.hi-span.lo};
 }
 return null
}
function read(g,F){
 if(!g||g.s.done||g.s.club?.putter||F?.putt)return null;
 F=F||g.preview();
 const b=g.s.ball,pin=g.hole.pin,land=F.land||F.target;
 const carry=distance(b,land),toPin=distance(b,pin);
 if(!Number.isFinite(carry+toPin)||min(carry,toPin)<eps)return null;
 const xy=basis(b,land);
 const finish=xy(...F.end),reach=max(0,finish[1]);
 const across=[],along=[],near=[];
 const half=max(48,Math.ceil((reach+8)*1.7));
 for(const f of g.course.feats){
   if(!Object.hasOwn(colors,f.kind))continue;
   const v=transform(f,xy),kind=f.kind,modeled=!!f.drawn;
   for(const s of slice(v,0))across.push({...s,kind,modeled});
   if(hazard(kind)&&!modeled){
     for(const s of slice(v,1))along.push({...s,kind});
   }
   if(v.some(p=>p[0]>=-half)&&v.some(p=>p[0]<=half)
      &&v.some(p=>p[1]>=-.27*half)&&v.some(p=>p[1]<=.59*half))near.push({kind,v,modeled});
 }
 const hazards=[];
 for(const kind of ['water','bunker']){
   for(const {lo,hi} of union(along.filter(s=>s.kind===kind))){
     if(hi<=-carry||lo>reach)continue;
     hazards.push({kind,enter:max(0,carry+lo),exit:carry+hi,margin:-hi,
       position:hi<0?'before':lo<=0?'landing':'roll'});
   }
 }
 hazards.sort((a,b)=>a.enter-b.enter);
 // Measure left/right exactly along the perpendicular at the first bounce.
 const sides={left:null,right:null};
 for(const s of across){
   if(!hazard(s.kind)||s.modeled||contains(s))continue;
   const side=s.hi<0?'left':'right',d=min(abs(s.lo),abs(s.hi));
   if(d<=half&&(!sides[side]||sides[side].distance>d))sides[side]={kind:s.kind,distance:d};
 }
 let green=null;
 if(g.hole.green&&!g.hole.green.drawn){
   const v=transform(g.hole.green,basis(b,pin));
   const span=slice(v,1).find(contains);
   if(span&&span.lo+toPin>=0)green={front:toPin+span.lo,pin:toPin,back:toPin+span.hi};
 }
 const lie=Object.hasOwn(names,F.lieLand)?F.lieLand:'rough';
 // Align the same dispersion oval as the game's carry view with this map.
 const aim=F.u&&xy(land[0]+F.u[0],land[1]+F.u[1]);
 const spread=aim&&Number.isFinite(F.sl+F.sc)?
   {side:max(2,1.48*F.sl),deep:max(3,1.48*F.sc),angle:Math.atan2(aim[0],aim[1])*180/Math.PI}:null;
 return {carry,lie,finish,after:distance(F.end,pin),toPin,green,flag:xy(...pin),spread,
   edges:widthAt(lie,across),hazards,sides,half,near};
}
function diagram(d){
 // Width is fixed for normal carries and expands to keep longer rolls visible.
 const scale=180/d.half,x=v=>+(180+v*scale).toFixed(2),y=v=>+(106-v*scale).toFixed(2);
 let s='<svg aria-hidden="true" viewBox="0 0 360 154" style="display:block;width:100%;height:auto;border-radius:12px;overflow:hidden;background:#316542">';
 for(const f of d.near){
   const pts=f.v.map(p=>x(p[0])+','+y(p[1])).join(' ');
   s+='<polygon fill-rule="evenodd" points="'+pts+'" fill="'+colors[f.kind]+'" '+(f.modeled?'fill-opacity=".62" stroke="#fff9cb" stroke-dasharray="4 3"':'stroke="#0a321f" stroke-opacity=".38"')+'/>';
 }
 s+='<path d="M0 106H360 M180 154V0" stroke="#102f25" stroke-opacity=".6" stroke-dasharray="2 4" fill="none"/>';
 if(d.spread){
   const q=d.spread;
   s+='<ellipse cx="180" cy="106" rx="'+(scale*q.side).toFixed(2)+'" ry="'+(scale*q.deep).toFixed(2)+'" transform="rotate('+q.angle.toFixed(2)+' 180 106)" fill="#fffdb3" fill-opacity=".19" stroke="#fffed3" stroke-width="1.4" stroke-dasharray="3 3"/>';
 }
 const fx=x(d.flag[0]),fy=y(d.flag[1]);
 if(fx>5&&fx<346&&fy>8&&fy<150){
   s+='<g transform="translate('+fx+' '+fy+')"><ellipse rx="4" ry="2" fill="#162c22"/><path d="M0 0V-22" stroke="#153c31" stroke-width="3"/><path d="M0 0V-22" stroke="#fff" stroke-width="1.5"/><path d="M0 -22l14 4L0 -14Z" fill="#ff582a" stroke="#943217" stroke-width=".6"/></g>';
 }
 const e=d.edges;
 if(e){
   const l=x(-e.left),r=x(e.right);
   s+='<path d="M'+l+' 99v14m0-7H'+r+'m0-7v14" fill="none" stroke="#143529" stroke-width="2.5"/>';
 }
 const [a,b]=d.finish;
 if(hypot(a,b)*scale>9){
   s+='<path d="M180 106L'+x(a)+' '+y(b)+'" stroke="#edffc7" stroke-width="1.8" stroke-dasharray="3 3"/>'+
     '<circle cx="'+x(a)+'" cy="'+y(b)+'" r="4.5" fill="#ffc44f" stroke="#193921" stroke-width="2"/>';
 }
 s+='<circle cx="180" cy="106" r="6" fill="white" stroke="#143529" stroke-width="2.4"/>'+
   '<rect x="6" y="124" width="'+(57+10*scale).toFixed(1)+'" height="24" rx="8" fill="#0d322b" opacity=".8"/>'+
   '<path d="M14 133v6h'+(10*scale).toFixed(1)+'v-6" fill="none" stroke="#fff" stroke-width="1.7"/>'+
   '<text x="'+(20+10*scale).toFixed(1)+'" y="140" font-family="DM,sans-serif" font-weight="bold" font-size="13" fill="white">10 yd</text>';
 return s+'</svg>'
}
function profile(g,F){
 if(!F.profile||F.probe)return '';
 const z=F.profile,feet=round(3*F.rise),adj=round(F.carryW-F.flatCarry),sign=n=>(n>0?'+':'')+n;
 const colors={water:'#77d8fa',bunker:'#fdd097',green:'#c8ed79',fairway:'#96cca1'};
 const pts=z.map((h,i)=>[6+348*i/16,48-(h-z[0])*min(2.35,22/max(1,...z.map(t=>abs(t-z[0]))))]);
 const xyp=pts.map(([x,y])=>x+','+y.toFixed(1));
 const bands=[];
 for(let i=0;i<64;i++){
   const t=(i+.5)/64,p=F.b.map((a,j)=>a+(F.land[j]-a)*t);
   bands.push('<path d="M'+(6+348*i/64)+' 78h5.5" stroke="'+(colors[g.lie(p)]||'#527657')+'" stroke-width="5"/>')
 }
 // Horizontal distance in local yards. Vertical relief is exaggerated.
 return '<div class="simHeader"><span>Simulated terrain</span><b>'+sign(feet)+' ft to landing</b></div>'+
 '<svg aria-hidden="true" viewBox="0 0 360 85" style="display:block;width:100%;height:auto">'+
 '<path d="M6 48H354" stroke="#ffffff66" stroke-dasharray="3 5"/>'+
 '<polygon points="6,73 '+xyp.join(' ')+' 354,73" fill="#386947"/>'+
 '<polyline points="'+xyp.join(' ')+'" fill="none" stroke="#b5e5a0" stroke-width="2"/>'+
 '<path d="M6 48 Q174 -24 354 '+pts.at(-1)[1]+'" stroke="#ffcc61" stroke-width="1.7" fill="none" stroke-dasharray="5 4"/>'+
 '<circle cx="6" cy="48" r="3.5" fill="#fff"/><circle cx="354" cy="'+pts.at(-1)[1]+'" r="4" fill="#ffcc61"/>'+bands.join('')+'</svg>'+
 '<small>Simulated slope changes carry by '+sign(adj)+' yd. Height is exaggerated. Blue marks water and tan marks sand.</small>'
}
function html(g,F){
 const d=read(g,F);if(!d)return '';
 const yd=value=>round(value)+' yd';
 const row=(a,b,color='#fbffed')=>'<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:3px 8px;padding:6px 0;border-top:1px solid #ffffff22"><span>'+a+'</span><b style="color:'+color+'">'+b+'</b></div>';
 let s='<section style="font-size:14px;line-height:1.35;margin:8px 0;color:#d4e2db;font-variant-numeric:tabular-nums">'+
   '<div style="display:flex;flex-wrap:wrap;gap:3px 8px;justify-content:space-between;margin-bottom:7px"><b style="color:white">● Landing '+yd(d.carry)+'</b><span><b style="color:#ffc44f">●</b> '+(F?.probe?'From landing':'After roll')+' · '+yd(d.after)+' to pin</span></div>'+
   diagram(d);
 if(F?.profile)s+=profile(g,F);
 const e=d.edges;
 if(e){
   const name=e.modeled?'Simulated '+e.kind:names[e.kind];
   s+=row(name+' · ≈'+yd(e.width)+' wide',round(e.left)+' left · '+round(e.right)+' right');
 }
 else s+=row('Projected landing',names[d.lie],hazard(d.lie)?'#ffcf79':'white');
 for(const side of ['left','right']){
   const h=d.sides[side];
   if(h)s+=row(names[h.kind]+' at carry',yd(h.distance)+' '+side,h.kind==='water'?'#87d8ff':'#ffdc9f');
 }
 for(const h of d.hazards){
   const msg=h.position==='before'?'Carry clears by '+yd(h.margin):h.position==='landing'?'Lands inside':'On roll line';
   s+=row(names[h.kind]+' · '+(round(h.enter)===round(h.exit)?'near '+yd(h.exit):round(h.enter)+'–'+yd(h.exit)),msg,h.position==='before'?'#c0f9bb':'#ffcf79');
 }
 if(d.green)s+=row('Front / Pin / Back',round(d.green.front)+' / '+round(d.green.pin)+' / '+yd(d.green.back));
 else s+=row('To game pin',yd(d.toPin));
 s+='<small style="display:block;margin:5px 0 11px">Distances follow a straight line to first bounce. '+(d.spread?'The oval shows shot spread. ':'')+'Green yardages follow the pin line. '+(d.near.some(f=>f.modeled)?'Dashed edges are simulated. ':'')+'Map estimates only. Verify on the course.</small></section>';
 return s
}
window.Scout={read,html};
})();
