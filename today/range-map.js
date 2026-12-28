// Pure image-plane measurements. Each NAIP crop is rotated and uniformly scaled.
// Work in its 390 × 385 coordinate frame before display zoom, never in card yards.
window.CaddieRange=(()=>{
 'use strict';
 const sub=([x,y],[a,b])=>[x-a,y-b],add=([x,y],[a,b],k=1)=>[x+k*a,y+k*b];
 const length=p=>Math.hypot(...p),cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
 const size=(p,q)=>length(sub(p,q));
 function inside([x,y],poly){
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   let [a,b]=poly[i],[c,d]=poly[j];
   if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit
 }
 // The first intersection of a carry circle and the route, even on a dogleg.
 function landing(route,radius){
  const t=route[0];
  for(let i=1;i<route.length;i++){
   const p=route[i-1],q=route[i];
   if(size(t,q)<radius)continue;
   const a=sub(p,t),d=sub(q,p),b=a[0]*d[0]+a[1]*d[1],l=length(d)**2;
   if(!l)continue;
   return add(p,d,(-b+Math.sqrt(Math.max(0,b*b-l*(length(a)**2-radius**2))))/l);
  }
  return null
 }
 // Intersect the green edge with the approach through its centroid. Use the
 // nearest crossing on either side, including for non-convex greens.
 function greenSpan(center,poly,from,tee){
  let v=sub(center,from);
  if(length(v)<1e-6)v=sub(center,tee);
  const dir=v.map(x=>x/length(v)),ts=[];
  poly.forEach((a,i)=>{
   const edge=sub(poly[(i+1)%poly.length],a),den=cross(dir,edge);
   if(Math.abs(den)<1e-9)return;
   const offset=sub(a,center),s=cross(offset,dir)/den;
   if(s>=-1e-9&&s<=1+1e-9)ts.push(cross(offset,edge)/den);
  });
  const front=Math.max(...ts.filter(t=>t<0)),back=Math.min(...ts.filter(t=>t>0));
  if(!Number.isFinite(front+back))return null;
  return [add(center,dir,front),center,add(center,dir,back)]
 }
 function measure(image,state,carry){
  const {pts,outlines,yardsPerUnit:k}=image,tee=pts[0],center=pts.at(-1);
  const origin=state.ball||tee,green=outlines.find(o=>o.kind==='green').pts;
  const yd=(a,b)=>Math.round(size(a,b)*k);
  const preview=!state.ball&&!state.target&&landing(pts,carry/k);
  const target=state.target||preview||center;
  const approach=state.target||origin;
  const edges=greenSpan(center,green,approach,tee);
  const kind=outlines.slice().reverse().find(o=>inside(target,o.pts))?.kind;
  const lie=({bunker:'Sand',water:'Water',fairway:'Fairway',green:'Green'})[kind]||'Unmarked';
  return {origin,target,center,tee,preview,lie,edges,distances:edges?.map(p=>yd(approach,p)),
   onGreen:inside(approach,green),toTarget:yd(origin,target),left:yd(target,center),toCenter:yd(origin,center)}
 }
 function ground(image,id,raw=false){
  const {src,outlines}=image;
  const fade=id==='rangeGrass'&&!raw;
  const edge=fade?'<defs><linearGradient id="rangeEdge"><stop stop-color="black"/><stop offset=".085" stop-color="white"/><stop offset=".915" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient><linearGradient id="rangeEnd" x2="0" y2="1" href="#rangeEdge"/><mask id="rangeSides"><rect width="390" height="385" fill="url(#rangeEdge)"/></mask><mask id="rangeCorners"><rect width="390" height="385" fill="url(#rangeEnd)" mask="url(#rangeSides)"/></mask></defs>':'';
  const photo=edge+'<image width="390" height="385" href="'+src+'"'+(fade?' mask="url(#rangeCorners)"':'')+'/>';
  if(raw)return photo;
  const ink={water:['#057793','#7ce8f5',.59],green:['#a5ea4f','#efff9b',.73],bunker:['#ffdc98','#fff1ca',.88],fairway:['url(#'+id+')','#b4f5b3',.66]};
  return '<defs><pattern id="'+id+'" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(37)"><rect width="16" height="16" fill="#309753"/><rect width="8" height="16" fill="#61b860"/></pattern></defs>'+
   photo+'<rect width="390" height="385" fill="#01281b" opacity=".19"/>'+
   outlines.map(({kind,pts})=>{
    const [fill,line,alpha]=ink[kind];
    return '<polygon data-terrain="'+kind+'" points="'+pts.join(' ')+'" fill="'+fill+'" fill-opacity="'+alpha+'" stroke="'+line+'" stroke-width="1.1" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>';
   }).join('')
 }
 function zoomBox(image){
  const [x,y]=image.pts.at(-1),poly=image.outlines.find(o=>o.kind==='green').pts;
  const r=Math.max(26,...poly.map(p=>size(p,[x,y])*1.8));
  return [x-1.35*r,y-r,2.42*r,2*r]
 }
 const dot=(p,r,fill,line,w)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+fill+'" stroke="'+line+'" stroke-width="'+w+'"/>';
 function inset(image,m){
  const v=zoomBox(image),s=v[3]/160;
  return '<svg class="rngInset" role="img" aria-label="Approach line across the green" viewBox="'+v.join(' ')+'">'+ground(image,'insetGrass')+
   (m.edges?'<polyline points="'+m.edges.join(' ')+'" stroke="#09281b" stroke-width="'+2*s+'" fill="none"/>'+m.edges.map((p,i)=>dot(p,(i===1?5:3)*s,i===1?'#ffdc67':'white','#123b2b',1.6*s)).join(''):'')+'</svg>';
 }
 // Convert lon/lat to the local orthophoto coordinates with a similarity
 // transform fixed by this hole's two endpoints. Only used behind the crop.
 function surrounding(image){
  const {pts,geo}=image,[lat,lon]=geo[0],k=Math.cos(lat*Math.PI/180)*1.0054;
  const delta=([y,x])=>[(x-lon)*k,lat-y];
  const [dx,dy]=delta(geo.at(-1)),[u,w]=sub(pts.at(-1),pts[0]),den=dx*dx+dy*dy;
  const a=(dx*u+dy*w)/den,b=(dx*w-dy*u)/den;
  const to=p=>{const [x,y]=delta(p);return add(pts[0],[x*a-y*b,x*b+y*a])};
  return window.CaddieGrounds(to,'')
 }
 function backdrop(image,v){
  return '<svg class="rngBase" aria-hidden="true" viewBox="'+v.join(' ')+'">'+surrounding(image)+'</svg>'
 }
 function graphic(image,state,m){
  const {center,origin,target,preview}=m,z=state.zoom,v=z?zoomBox(image):[0,14,390,404];
  const scale=v[3]/385,[gx,gy]=center;
  const active=state.target||preview,far=active&&size(target,center)>13*scale;
  const route=(state.ball||state.target)?[origin,target,center]:image.pts;
  let path='<polyline points="'+route.join(' ')+'" stroke="#0b301e" stroke-opacity=".74" stroke-width="5"/><polyline points="'+route.join(' ')+'" stroke="white" stroke-dasharray="5 5" stroke-width="2.1"/>';
  if(active)path+='<path d="M'+origin+'L'+target+'" stroke="#152615" stroke-opacity=".6" stroke-width="5"/><path d="M'+origin+'L'+target+'" stroke="#ffdf72" stroke-width="2.8"/>';
  const marker=(p,e)=>'<g transform="translate('+p.join(' ')+') scale('+scale+')">'+e+'</g>';
  const ball=marker(origin,dot([0,0],9,'#0c231ac9','#ffffff',1.6)+dot([0,0],4.5,'white','none',0));
  const flag='<g transform="translate('+gx+' '+gy+') scale('+scale+')"><g class="plyFlag">'+dot([0,0],4,'#fff','#0d2c1f',2)+'<path d="M0 -1V-33" stroke="#12271c" stroke-width="4"/><path d="M0 -2V-32" stroke="#fff" stroke-width="2"/><path d="M1 -33L26 -26L1 -18Z" fill="#ffdf72" stroke="#3b331b" stroke-width=".9"/></g></g>';
  const focus=active?marker(target,dot([0,0],12,'#061f1b70','#fff',1.8)+dot([0,0],6,'#0b3026','#ffde65',3)+'<path d="M0 -18v7M0 18v-7M-18 0h7M18 0h-7" stroke="#fff" stroke-width="1.7"/>'):'';
  const label=far&&!z&&target[1]>155&&target[1]<285&&target[0]>50&&target[0]<340?marker(target,'<g transform="translate('+(target[0]>212?-91:19)+' -15)"><rect width="72" height="30" rx="15" fill="#082e23" stroke="#ffde76"/><text x="36" y="20" text-anchor="middle" fill="#fff8dc" font-size="16" font-family="system-ui" font-weight="700">'+m.toTarget+' yd</text></g>'):'';
  return backdrop(image,v)+'<svg class="plyMap" role="img" aria-label="Aerial map. Tap to '+(state.placing?'place your ball':'measure a target')+'" viewBox="'+v.join(' ')+'" preserveAspectRatio="xMidYMid meet" onclick="playX.rangeTap(event,this)">'+
   ground(image,'rangeGrass',state.raw)+'<g fill="none" stroke-linejoin="round" stroke-linecap="round">'+(z?path.replace(/stroke-width="([0-9.]+)"/g,(_,w)=>'stroke-width="'+w*scale+'"'):path)+'</g>'+ball+flag+focus+label+'</svg>'
 }
 return {graphic,inset,ground,measure,landing,greenSpan,surrounding}
})();
