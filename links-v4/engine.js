/* Links practice engine. Adapted from Caddie HQ Links (Golf 5d126e2).
   Local coordinates are yards. Pack features © OpenStreetMap contributors (ODbL).
   The game uses example clubs only if the host has no usable bag. It
   uses straight carry values. Terrain, greens, wind and moisture are simulated. Previews omit random dispersion. */
(() => {
  'use strict';
  const prepared = new WeakMap();
  const BAG_DEFAULT = [['Dr',240],['3W',215],['5W',200],['4H',185],['5i',175],['6i',165],
    ['7i',155],['8i',145],['9i',135],['PW',120],['50°',105],['56°',85]]
    .map(([id,carry])=>({id,carry,personal:true,cons:carry>180?14:8,side:0,sideSD:carry>180?13:7,roll:Math.round(carry*.08)}));
  window.LinksDefaultBag=BAG_DEFAULT;
  const PUTTER={id:'PT',carry:0,putter:true};
  const GIMME_FT=2, HOLE_R_FT=0.177, FT=3; // yards→feet

  /* ---------- helpers ---------- */
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function hashStr(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
  function gauss(r=Math.random){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  function segDist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
  function lineDist(p,path){let m=1e9;for(let i=1;i<path.length;i++)m=Math.min(m,segDist(p,path[i-1],path[i]));return m}
  function inPoly(p,f){const a=f.pts;let c=false;for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){const xi=a[i],yi=a[i+1],xj=a[j],yj=a[j+1];if((yi>p[1])!==(yj>p[1])&&p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi)c=!c}return c}
  function bbox(pts){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<pts.length;i+=2){x0=Math.min(x0,pts[i]);x1=Math.max(x1,pts[i]);y0=Math.min(y0,pts[i+1]);y1=Math.max(y1,pts[i+1])}return[x0,y0,x1,y1]}
  function pathLen(p){let s=0;for(let i=1;i<p.length;i++)s+=dist(p[i-1],p[i]);return s}
  function alongPath(p,d){for(let i=1;i<p.length;i++){const L=dist(p[i-1],p[i]);if(d<=L)return lerp(p[i-1],p[i],d/L);d-=L}return p[p.length-1].slice()}
  function nearestParam(p,path){let best=1e9,acc=0,out=0;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],L=dist(a,b);const dx=b[0]-a[0],dy=b[1]-a[1];let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(L*L):0;t=Math.max(0,Math.min(1,t));const q=[a[0]+t*dx,a[1]+t*dy],d=dist(p,q);if(d<best){best=d;out=acc+t*L}acc+=L}return out}
  function circlePts(c,r,n=24){const o=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;o.push(c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r)}return o}
  function strip(path,from,to,half){const L=[],R=[];for(let d=from;d<=to;d+=8){const p=alongPath(path,d),q=alongPath(path,Math.min(to,d+4)),dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1;const w=half*(0.85+0.15*Math.sin(d/37));L.push([p[0]-dy/l*w,p[1]+dx/l*w]);R.push([p[0]+dy/l*w,p[1]-dx/l*w])}return[...L,...R.reverse()].flat()}

  /* ---------- course packs → game geometry (yards, local tangent plane) ---------- */
  function rdp(pts,eps){
    if(pts.length<3)return pts;
    const a=pts[0],b=pts[pts.length-1];let dmax=0,idx=0;
    const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);
    for(let i=1;i<pts.length-1;i++){const p=pts[i];const d=L>1e-9?Math.abs(dy*p[0]-dx*p[1]+b[0]*a[1]-b[1]*a[0])/L:Math.hypot(p[0]-a[0],p[1]-a[1]);if(d>dmax){dmax=d;idx=i}}
    if(dmax>eps)return rdp(pts.slice(0,idx+1),eps).slice(0,-1).concat(rdp(pts.slice(idx),eps));
    return[a,b];
  }
  function convertPack(e){
    const lat0=e.center[0],lon0=e.center[1];const ky=1.0936*111320,kx=ky*Math.cos(lat0*Math.PI/180);
    const P=p=>[Math.round((p[1]-lon0)*kx*10)/10,Math.round((p[0]-lat0)*ky*10)/10];
    const feats=[];
    for(const f of e.features||[]){if(!['fairway','green','bunker','water','tee','wood'].includes(f.kind)||!Array.isArray(f.path))continue;const pts=rdp(f.path.map(P),['green','bunker','tee'].includes(f.kind)?0.8:1.5);if(pts.length>=3)feats.push([f.kind,pts.flat()])}
    const tee=(e.tees||[]).find(t=>t.id===e.defaultTee)||(e.tees||[])[0];
    const holes=[];
    (e.holes||[]).forEach((h,i)=>{if(!Array.isArray(h.path)||h.path.length<2||h.mapReady===false)return;holes.push({n:h.n,par:h.par,si:h.si,yds:tee&&tee.yards?tee.yards[i]:null,path:h.path.map(P)})});
    const c={id:e.id,name:e.shortName||e.name,place:e.place||'',tee:tee?tee.name:'',holes,features:feats,total:(e.holes||[]).length};
    // snap each tee to the mapped tee box whose route length best matches the card yardage
    const tees=feats.filter(f=>f[0]==='tee').map(f=>{const a=f[1];let x=0,y=0,n=a.length/2;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1]}return[x/n,y/n]});
    for(const h of holes){
      if(!h.yds)continue;const p=h.path;let rest=0;for(let i=2;i<p.length;i++)rest+=dist(p[i-1],p[i]);
      const L0=rest+dist(p[0],p[1]);let best=null;
      for(const ce of tees){if(dist(ce,p[0])>90)continue;const L=rest+dist(ce,p[1]);if(!best||Math.abs(L-h.yds)<Math.abs(best[1]-h.yds))best=[ce,L]}
      if(best&&Math.abs(best[1]-h.yds)<Math.abs(L0-h.yds)&&Math.abs(best[1]-h.yds)<35)h.path[0]=[best[0][0],best[0][1]];
    }
    return c;
  }
  /* ---------- course prep ---------- */
  function prepCourse(c){
    if(c._ready)return c;
    c.feats=c.features.map(([kind,pts])=>({kind,pts,bb:bbox(pts)}));
    for(const h of c.holes){
      h.pin=h.path[h.path.length-1]; h.tee=h.path[0]; h.len=pathLen(h.path);
      let g=c.feats.find(f=>f.kind==='green'&&inPoly(h.pin,f));
      if(!g){g=c.feats.filter(f=>f.kind==='green').map(f=>({f,d:dist(h.pin,[(f.bb[0]+f.bb[2])/2,(f.bb[1]+f.bb[3])/2])})).sort((a,b)=>a.d-b.d)[0];g=g&&g.d<22?g.f:null;
        if(g){h.pin=[(g.bb[0]+g.bb[2])/2,(g.bb[1]+g.bb[3])/2];}}
      if(!g){const pts=circlePts(h.pin,13);g={kind:'green',pts,bb:bbox(pts),drawn:true};c.feats.push(g)}
      h.green=g;h.gc=[(g.bb[0]+g.bb[2])/2,(g.bb[1]+g.bb[3])/2];h.gr=Math.max(8,(g.bb[2]-g.bb[0]+g.bb[3]-g.bb[1])/4);
      // green slope: overall tilt (0.4–1.8%) plus crown (+) or bowl (−); seeded per hole so a course plays the same every time
      const r=mulberry(hashStr(c.id+':'+h.n));const mag=0.004+r()*0.014,ang=r()*Math.PI*2;
      h.slope={bx:Math.cos(ang)*mag,by:Math.sin(ang)*mag,dome:(r()<0.55?1:-0.7)*(0.003+r()*0.007)};
      if(h.par>3){let n=0,hit=0;for(let d=120;d<h.len-40;d+=10){n++;const p=alongPath(h.path,d);if(c.feats.some(f=>f.kind==='fairway'&&inPoly(p,f)))hit++}
        if(n&&hit/n<0.35){const pts=strip(h.path,Math.min(110,h.len*0.3),h.len-28,16);c.feats.push({kind:'fairway',pts,bb:bbox(pts),drawn:true})}}
    }
    const order={wood:0,fairway:1,tee:2,water:3,bunker:4,green:5};
    c.feats.sort((a,b)=>order[a.kind]-order[b.kind]);
    let all=[];for(const f of c.feats)all.push(...f.pts);for(const h of c.holes)for(const p of h.path)all.push(...p);
    const bb=bbox(all);c.ext=[bb[0]-70,bb[1]-70,bb[2]+70,bb[3]+70];
    const r=mulberry(hashStr(c.id)),trees=[];const step=13;
    // Distant water polygons can extend miles beyond play. Keep the entire
    // surface/OB index but limit generated woodland to the playing area.
    const area=bbox(c.holes.flatMap(h=>h.path.flat()));
    const bounds=c.ext.map((v,i)=>i<2?Math.max(v,area[i]-180):Math.min(v,area[i]+180));
    for(let x=bounds[0];x<bounds[2];x+=step)for(let y=bounds[1];y<bounds[3];y+=step){
      const p=[x+(r()-.5)*step,y+(r()-.5)*step];
      const inWood=c.feats.some(f=>f.kind==='wood'&&p[0]>f.bb[0]&&p[0]<f.bb[2]&&p[1]>f.bb[1]&&p[1]<f.bb[3]&&inPoly(p,f));
      if(!inWood&&r()>0.62)continue;
      let near=1e9;for(const h of c.holes){near=Math.min(near,lineDist(p,h.path));if(near<34)break}
      if(near<34)continue;
      if(c.feats.some(f=>f.kind!=='wood'&&p[0]>f.bb[0]-6&&p[0]<f.bb[2]+6&&p[1]>f.bb[1]-6&&p[1]<f.bb[3]+6&&inPoly(p,f)))continue;
      if(dist(p,[(c.ext[0]+c.ext[2])/2,(c.ext[1]+c.ext[3])/2])>Math.max(c.ext[2]-c.ext[0],c.ext[3]-c.ext[1])*0.62&&r()<.5)continue;
      trees.push({p,r:4.5+r()*4.5,s:r()});
    }
    c.trees=trees;
    const G=c.grid={cell:60,x0:c.ext[0],y0:c.ext[1],cells:new Map()};
    for(const t of trees){const k=Math.floor((t.p[0]-G.x0)/G.cell)+','+Math.floor((t.p[1]-G.y0)/G.cell);(G.cells.get(k)||G.cells.set(k,[]).get(k)).push(t)}
    // Index both surfaces and whole tree crowns. During a drag each aim update
    // checks two locations (carry and roll), so limit work to one 60-yard cell.
    const ix=x=>Math.floor((x-G.x0)/G.cell), iy=y=>Math.floor((y-G.y0)/G.cell);
    const lookup=new Map();
    function indexItem(x1,y1,x2,y2,kind,item){
      for(let x=ix(x1);x<=ix(x2);x++)for(let y=iy(y1);y<=iy(y2);y++){
        const key=x+','+y;
        let bucket=lookup.get(key);
        if(!bucket){bucket={trees:[],features:[],cuts:[]};lookup.set(key,bucket)}
        bucket[kind].push(item);
      }
    }
    for(const f of c.feats){
      indexItem(...f.bb,'features',f);
      // Only nearby mowing edges can influence a lie. Keep this extra
      // margin separate from the polygon index used by scoring.
      if(f.kind==='green'||f.kind==='fairway'||f.kind==='tee'){
        const [x0,y0,x1,y1]=f.bb;
        indexItem(x0-14,y0-14,x1+14,y1+14,'cuts',f)
      }
    }
    for(const {p:[x,y],r} of trees)indexItem(x-r,y-r,x+r,y+r,'trees',{p:[x,y],r});
    const empty={trees:[],features:[],cuts:[]};
    G.at=p=>lookup.get(ix(p[0])+','+iy(p[1]))||empty;
    c._ready=true;return c;
  }
  function lieAt(c,p){
    if(p[0]<c.ext[0]+20||p[0]>c.ext[2]-20||p[1]<c.ext[1]+20||p[1]>c.ext[3]-20)return'ob';
    const {features,trees}=c.grid.at(p);
    const hit=k=>features.some(f=>f.kind===k&&p[0]>=f.bb[0]&&p[0]<=f.bb[2]&&p[1]>=f.bb[1]&&p[1]<=f.bb[3]&&inPoly(p,f));
    if(hit('water'))return'water';
    if(hit('green'))return'green';
    if(hit('bunker'))return'bunker';
    if(hit('fairway'))return'fairway';
    if(hit('tee'))return'fairway';
    for(const t of trees)if(Math.abs(t.p[0]-p[0])<t.r&&Math.abs(t.p[1]-p[1])<t.r&&dist(t.p,p)<t.r)return'trees';
    if(hit('wood'))return'trees';
    return'rough';
  }
  const LIE={tee:{name:'Tee',carry:1,spread:1},fairway:{name:'Fairway',carry:1,spread:1},rough:{name:'Rough',carry:.92,spread:1.3},
    bunker:{name:'Bunker',carry:.8,spread:1.5},trees:{name:'Trees',carry:.55,spread:1.8},green:{name:'Green',carry:1,spread:1}};
  const isWedge=id=>/°$|^[PGSAL]W$/.test(id);
  // Gameplay coefficients, independent of the player's measured bag.
  // Long clubs lose more speed in long grass and in an explosion shot.
  // The maps provide mowing boundaries, not measured grass heights.
  // Interpolate out from a collar or first cut without rolling a new
  // penalty every time the user touches the aiming line.
  function lieDetail(course,p,lie){
    if(lie!=='rough')return {kind:lie,depth:0};
    let apron=14,edge=14;
    for(const f of course.grid.at(p).cuts){
      const a=f.pts;
      for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
        const d=segDist(p,[a[i],a[i+1]],[a[j],a[j+1]]);
        if(f.kind==='green')apron=Math.min(apron,d);
        else edge=Math.min(edge,d)
      }
    }
    // Match the mown collars painted in World. A ball just off a green
    // can sit up even if a fairway cut is farther away.
    const distance=Math.min(apron,edge),fringe=apron<=1.95;
    const cut=Math.min(Math.max(0,apron-1.95),edge*.65);
    const depth=fringe?.04:.05+.9*(1-Math.exp(-cut/6));
    return {kind:fringe?'fringe':distance<=3.5?'light':depth>=.69?'deep':'rough',depth}
  }
  function recovery(s,c,depth){
    const lie=s.lie;
    if(lie!=='rough'&&lie!=='bunker')return LIE[lie];
    const turf=s.weather?.ground,wet=turf==='Wet'?1:turf==='Damp'?.5:0;
    const long=isWedge(c.id)?0:/^[789]i$/.test(c.id)?.32:/i$|H$/.test(c.id)?.65:1;
    if(lie==='bunker')return {carry:.74-.32*long+.025*wet,spread:1.55+.65*long};
    return {carry:1-.012-depth*(.185+.205*long+.088*wet),
      spread:1+depth*(.6+.7*long+.27*wet)}
  }
  /* downhill gradient (dimensionless) at p, in world yards */
  function slopeAt(h,p){const dx=(p[0]-h.gc[0])/h.gr,dy=(p[1]-h.gc[1])/h.gr;return[h.slope.bx+h.slope.dome*dx,h.slope.by+h.slope.dome*dy]}

  /* ---------- putting physics (feet/seconds; positions kept in yards) ---------- */
  const STIMP_DECEL=1.9, G_ROLL=32.2*0.714;
  function simPutt(h,start,dir,v0,playCup=true){
    const dt=.02,path=[start.slice()],pin=h.pin;
    let p=start.slice(),vx=dir[0]*v0,vy=dir[1]*v0;
    let lipIndex=-1,cupIndex=-1,t=0,lastOn=true;
    // Record contact in the path itself. A high-speed roll can traverse
    // the entire opening within one integration step.
    for(let i=0;i<1500;i++){
      const sp=Math.hypot(vx,vy);if(sp<.08)break;
      const s=slopeAt(h,p),onG=(i%4)?lastOn:(lastOn=inPoly(p,h.green));
      const mu=onG?STIMP_DECEL:6;
      vx+=(-mu*vx/sp+G_ROLL*s[0])*dt;vy+=(-mu*vy/sp+G_ROLL*s[1])*dt;
      const speed=Math.hypot(vx,vy),step=speed*dt;
      const dx=(pin[0]-p[0])*FT,dy=(pin[1]-p[1])*FT;
      if(playCup&&lipIndex<0&&Math.abs(dx)<HOLE_R_FT+step&&Math.abs(dy)<HOLE_R_FT+step&&speed>0){
        const ux=vx/speed,uy=vy/speed;
        const along=dx*ux+dy*uy,offset=dx*uy-dy*ux;
        const side=Math.abs(offset)/HOLE_R_FT;
        const half=HOLE_R_FT*Math.sqrt(Math.max(0,1-side*side));
        const entry=Math.max(0,along-half);
        if(along>0&&side<1&&entry<=step){
          const rim=[p[0]+ux*entry/FT,p[1]+uy*entry/FT];
          t+=entry/speed;
          const index=path.push(rim)-1;
          // A centred putt has more time to drop than a glancing one.
          // The threshold models the available chord, not a guaranteed
          // make whenever the ball touches the front of the hole.
          const limit=5.25*Math.sqrt(Math.max(0,1-side*side));
          if(speed<=limit){
            cupIndex=index;p=pin.slice();path.push(p);t+=.14;break
          }
          lipIndex=index;
          // Turn around the near side of the rim and release tangentially.
          // A hard centre hit can skim straight across the opening.
          const sign=Math.sign(offset)||1;
          const wrap=Math.acos(side);
          const loss=clamp(limit/speed,0,1);
          const turn=wrap*(1+.42*loss*side);
          const speedOut=speed*(.83-.45*loss);
          for(let j=1;j<=4;j++){
            const theta=turn*j/4;
            const f=HOLE_R_FT*(side*Math.sin(theta)-Math.cos(theta)*half/HOLE_R_FT);
            const r=sign*HOLE_R_FT*(side*Math.cos(theta)+Math.sin(theta)*half/HOLE_R_FT);
            const blend=clamp((side-.06)/.35,0,1);
            const ahead=blend*f+(1-blend)*half*(j*.5-1);
            const across=blend*r+(1-blend)*offset;
            p=[pin[0]+(ahead*ux-across*uy)/FT,pin[1]+(ahead*uy+across*ux)/FT];
            path.push(p)
          }
          const angle=-sign*(turn-wrap)*side;
          vx=speedOut*(ux*Math.cos(angle)-uy*Math.sin(angle));
          vy=speedOut*(uy*Math.cos(angle)+ux*Math.sin(angle));
          t+=Math.max(.07,2*half/speedOut);continue
        }
      }
      p=[p[0]+vx*dt/FT,p[1]+vy*dt/FT];t+=dt;
      if(i%5===4)path.push(p.slice());
    }
    path.push(p.slice());
    return {path,end:p,holed:cupIndex>=0,lip:lipIndex>=0,cupIndex,lipIndex,pin:pin.slice(),t};
  }
  // Calibrate a full putt against an uninterrupted roll. Otherwise a line
  // through the cup gets a different suggested pace than a tiny aim change.
  function perfectSpeed(h,start,dir){
    const need=dist(start,h.pin)*FT+1.5;
    let lo=.5,hi=45;
    for(let i=0;i<20;i++){
      const mid=(lo+hi)/2;
      if(pathLen(simPutt(h,start,dir,mid,false).path)*FT>need)hi=mid;
      else lo=mid
    }
    return (lo+hi)/2
  }
  function windFor(seed,h){const r=mulberry(hashStr(seed+':'+h.n));return{mph:Math.round(2+r()*14),from:r()*Math.PI*2}}
  function grade(t){const a=Math.abs(t);return a<=0.08?'PURED':a<=0.25?'SOLID':'STRUCK'}
  const carryOf = c => c.carry;
  const partialTight = frac => frac; // original optional tightening defaults off
  const copy = obj => JSON.parse(JSON.stringify(obj));
  function traceRead(P,maxPull,minPull=14){
    if(!P?.length||!(maxPull>0))return null;const st=P[0];let bi=0;for(let i=1;i<P.length;i++)if(P[i].y>P[bi].y)bi=i;
    const back=P[bi],backLen=back.y-st.y;if(backLen<minPull)return null;
    const power=Math.max(0.2,Math.min(1.1,backLen/maxPull));
    const e=P[P.length-1];const thr=[e.x-back.x,e.y-back.y],thrLen=Math.hypot(thr[0],thr[1]);
    if(bi===P.length-1||thrLen<backLen*0.25)return{power,phase:'back',read:''};
    const pathDeg=Math.max(-25,Math.min(25,Math.atan2(thr[0],-thr[1])*180/Math.PI));
    const faceDeg=Math.max(-18,Math.min(18,(e.x-st.x)/4));
    const punch=thrLen<backLen*0.6;
    let dev=0;for(let i=bi;i<P.length;i++){const d=Math.abs((P[i].x-back.x)*thr[1]-(P[i].y-back.y)*thr[0])/(thrLen||1);dev=Math.max(dev,d)}
    const ratio=dev/(thrLen||1);const gq=ratio<0.06?'PURED':ratio<0.14?'SOLID':'STRUCK';
    const curve=Math.max(-1,Math.min(1,(faceDeg-pathDeg)/8));
    const start=0.8*faceDeg+0.2*pathDeg;
    const read=(Math.abs(faceDeg)<1.5?'FACE SQUARE':'FACE '+Math.abs(faceDeg).toFixed(0)+'° '+(faceDeg>0?'OPEN':'CLOSED'))+' · PATH '+Math.abs(pathDeg).toFixed(0)+'° '+(pathDeg>0?'IN-OUT':'OUT-IN')+(punch?' · PUNCH':'');
    return{power:punch?power*0.8:power,phase:'through',g:gq,curve,start,punch,read,faceDeg,pathDeg};
  }

  // Fractions of usable space ABOVE address. The power scale below
  // the ball is intentionally independent of this follow-through.
  const drawZones=Object.freeze({stock:.44,high:.84});
  // Interpolate by travel, so a finger, a high-rate pen and a sparse touch
  // stream describing the same line all get the same turn and impact.
  function crossing(points,from,to,y){
    for(let i=from+1;i<=to;i++){
      const a=points[i-1],b=points[i];
      if(a.y!==b.y&&(a.y-y)*(b.y-y)<=0)
        return a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y);
    }
    return points[from].x
  }
  // The pull sets power. An inside takeaway (left on screen) sweeping
  // through to the right creates a right-handed draw. A reversal after
  // the highest point is an independent spin input, never a second swing.
  function gesture(points,full,putting=false,rise=full*2.5){
    if(!points?.length||!Number.isFinite(full)||full<=0||!Number.isFinite(rise)||rise<=0||
       !points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
    const first=points[0],last=points[points.length-1];
    const minPull=putting?14:clamp(full*.145,7,14);
    let bottom=0;
    for(let i=1;i<points.length;i++){
      // Once through the stock gate, even a long spin flick on a chip
      // cannot replace the original backswing.
      if(!putting&&points[bottom].y-first.y>=minPull&&first.y-points[i].y>=rise*drawZones.stock)break;
      if(points[i].y>points[bottom].y)bottom=i;
    }
    const back=points[bottom],pull=back.y-first.y;
    if(pull<minPull)return null;
    const power=clamp(pull/full,putting?.2:.15,1.1);
    let peak=points.length-1;
    if(!putting)for(let i=bottom;i<points.length;i++)if(points[i].y<=points[peak].y)peak=i;
    const finish=points[peak],up=back.y-finish.y;
    if(up<pull*(putting?.6:.25)||Math.abs(finish.x-back.x)>up)return {phase:'back',power};
    const r=traceRead(points.slice(0,peak+1),full,minPull);
    if(!r||r.phase!=='through'||putting)return r;
    const height=(first.y-finish.y)/rise;
    const traj=height<drawZones.stock?-1:height>=drawZones.high?1:0;
    const sx=last.x-finish.x,sy=last.y-finish.y;
    const threshold=Math.max(14,full*.15);
    const spin=traj>=0&&sy>=threshold&&Math.abs(sx)<=sy*1.6;
    const spinSide=spin&&Math.abs(sx)>Math.max(3,sy*.16)?sx/Math.hypot(sx,sy):0;
    const spinStrength=spin ? .6+.4*clamp((sy-threshold)/(.20*full),0,1) : 0;
    // Blend the bottom with the two half-pull crossings. A rounded or
    // slightly wobbly turn should not override the path into the ball.
    const half=first.y+pull*.5;
    const impactX=height>=0?crossing(points,bottom,peak,first.y):first.x;
    const takeaway=crossing(points,0,bottom,half)-first.x;
    const returning=crossing(points,bottom,peak,half)-(first.x+impactX)/2;
    const inside=height<0?back.x-first.x:.7*(back.x-first.x)+.3*(takeaway+returning);
    // The bend follows the upward sweep. A pull that drifts toward the finish
    // side used to be subtracted in full, so a clear up-left sweep flew as a
    // straight pull. Forgive up to a fifth of a full pull of that drift, and
    // only while the finger keeps moving out. A parallel return stays straight.
    const sweep=finish.x-first.x-inside,lean=Math.sign(inside);
    const out=clamp(sweep*lean/(.15*full),0,1);
    const dx=sweep+lean*out*Math.min(Math.abs(inside),.2*full);
    const pathDeg=Math.atan2(dx,Math.max(.65*full,up))*180/Math.PI;
    const amount=Math.abs(dx)<4?0:clamp((Math.abs(pathDeg)-2.5)/17,0,1);
    const shape=amount?-Math.sign(pathDeg)*3*amount:0;
    // Crossing away from the address point steers launch separately from
    // curvature. The swing angle describes the gesture, not launch-monitor data.
    const start=clamp((impactX-first.x)/full*10,-2.5,2.5)-shape*.9;
    // Grade contact against the two legs on either side of impact. An
    // intentional change of direction at the ball is not a mishit.
    let error=0;
    if(height>=0){
      for(let i=bottom+1;i<peak;i++){
        const p=points[i],a=p.y>first.y?back:finish;
        const expected=impactX+(a.x-impactX)*(p.y-first.y)/(a.y-first.y||1);
        error=Math.max(error,Math.abs(p.x-expected));
      }
    }
    const g=height<0?r.g:error<.065*full?'PURED':error<.15*full?'SOLID':'STRUCK';
    return {phase:'through',power:r.punch?power*.8:power,punch:r.punch,g,shape,curve:shape/3,bottom,peak,
      spin,spinSide,spinStrength,start,traj,height,pathDeg}
  }


  class LinksEngine {
    static get drawZones(){return drawZones}
    static gesture(points,full,putting=false,rise){return gesture(points,full,putting,rise)}
    constructor(pack, holeNumber=1) {
      if (!prepared.has(pack)) prepared.set(pack, prepCourse(convertPack(pack)));
      this.course = prepared.get(pack);
      this.hole = this.course.holes.find(h=>h.n===Number(holeNumber));
      if (!this.hole) throw new Error('No mapped hole '+holeNumber+' in '+this.course.id);
      this.bag = BAG_DEFAULT.map(c=>({...c}));
      this.lastShot = null;
      const h=this.hole;
      this.s={
        ball:h.tee.slice(),lie:'tee',strokes:0,putts:0,penalties:0,shots:[],fairway:null,
        wind:windFor('lab:'+this.course.id,h),done:false,phase:'aim',history:[h.tee.slice()],
        club:null,aim:null,preview:null,vPerfect:0,shape:0,traj:0,power:null,lineAim:null,pw:1
      };
      this._setup();
    }
    lie(p) {return lieAt(this.course,p)}
    lieName(p,lie){
      const {kind}=this.lieDetail(p,lie);
      return ({light:'First cut',deep:'Deep rough',fringe:'Fringe',ob:'OB'})[kind]||LIE[kind]?.name||'Water'
    }
    left() {return dist(this.s.ball,this.hole.pin)}
    slope(p) {return slopeAt(this.hole,p)}
    lieDetail(p=this.s.ball,lie=p===this.s.ball?this.s.lie:this.lie(p)){
      const last=this._lie;
      if(last&&last.x===p[0]&&last.y===p[1]&&last.lie===lie)return last.detail;
      const detail=lieDetail(this.course,p,lie);
      if(p===this.s.ball)this._lie={x:p[0],y:p[1],lie,detail};
      return detail
    }
    fullCarry(c=this.s.club) {return carryOf(c)*recovery(this.s,c,this.lieDetail().depth).carry}
    // A starting suggestion, never a correction to the player's gesture.
    // Compare the forecast along the line, including terrain and rollout,
    // with the remaining yardage. Leave tee shots and layups alone.
    approachPower(){
      const s=this.s,d=this.left();
      if(s.club.putter||s.done)return 1;
      const basic=clamp(d/this.fullCarry(),.15,1);
      if(!['rough','fairway','bunker'].includes(s.lie)||d>180||d<.1)return basic;
      const sim=Object.create(this),pin=this.hole.pin,b=s.ball;
      sim.s={...s,aim:pin,shape:0,traj:0};
      const reach=power=>{
        const a=sim.preview(power);
        return ((a.end[0]-b[0])*(pin[0]-b[0])+(a.end[1]-b[1])*(pin[1]-b[1]))/d
      };
      // Club up only if the current carry leaves a clear shortfall.
      // Never put a driver or fairway wood in a player's hands to clear sand.
      if(reach(1)<d-.8){
        const min=this.fullCarry();
        const longer=this.bag.filter(c=>!c.putter&&(isWedge(c.id)||/i$/.test(c.id))&&this.fullCarry(c)>min)
          .sort((a,b)=>this.fullCarry(a)-this.fullCarry(b));
        const fit=longer.find(c=>{sim.s.club=c;return reach(1)>=d-.8});
        if(!fit)return basic;
        s.club=fit;
      }
      this.aim(pin);
      let lo=.15,hi=1;
      for(let n=0;n<8;n++){
        const mid=(lo+hi)/2;
        if(reach(mid)<d-.001)lo=mid;
        else hi=mid
      }
      return Math.round(100*(lo+hi)/2)/100
    }
    club(id) {
      const c=this.bag.find(row=>row.id===id);
      if(!c||this.s.done||this.s.lie==='green') return false;
      this.s.club=c;
      this.aim(this.s.lineAim||this.s.aim);
      return true;
    }
    aim(p) {
      const s=this.s;
      if(s.done || !Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))return false;
      const d=dist(p,s.ball);
      if(d<.001) return false;
      s.power=null;
      s.lineAim=p.slice();
      if(s.club.putter){
        s.aim=p.slice();
        this._updatePutt();
      }else{
        s.aim=lerp(s.ball,p,Math.min(1,this.fullCarry()/d));
      }
      return true;
    }
    _setup() {
      const s=this.s,h=this.hole,d=this.left();
      s.phase='aim';
      s.pw=1;
      s.traj=0;
      s.power=null;
      s.preview=null;
      if(s.lie==='green') s.club=PUTTER;
      else if(s.lie==='tee'&&h.par>3) s.club=this.bag.find(c=>/^(Dr|DR|Driver)/.test(c.id))||this.bag[0];
      else {
        // Offer a playable recovery even on long holes. A player can still
        // override the choice in the bag.
        const playable=this.bag.filter(c=>s.lie==='tee'||(
          c.id!=='Dr'&&c.id!=='Mini'&&
          (s.lie!=='bunker'&&this.lieDetail().kind!=='deep'||isWedge(c.id)||/i$/.test(c.id))));
        const sorted=(playable.length?playable:this.bag.slice()).sort((a,b)=>this.fullCarry(a)-this.fullCarry(b));
        s.club=sorted.find(c=>this.fullCarry(c)>=d*.97)||sorted[sorted.length-1];
      }
      this._defaultAim();
      s.lineAim=s.aim.slice();
      if(dist(s.aim,s.ball)<.001)this.aim(h.pin);
    }
    _defaultAim(){
      const h=this.hole,b=this.s.ball,c=this.s.club;
      if(c.putter){this.s.aim=h.pin.slice();this._updatePutt();return}
      const fc=this.fullCarry(c);
      if(this.s.lie==='trees'){const t=nearestParam(b,h.path);this.s.aim=alongPath(h.path,Math.min(h.len,t+Math.min(fc*.8,60)));this.s.lineAim=this.s.aim.slice();this.s.power=null;return}
      if(this.left()<=fc*1.04){this.s.aim=h.pin.slice();this.s.lineAim=this.s.aim.slice();this.s.power=null;return}
      const t0=nearestParam(b,h.path);let best=null;
      for(let t=t0;t<=h.len;t+=3){const p=alongPath(h.path,t);if(!best||Math.abs(dist(p,b)-fc)<Math.abs(dist(best,b)-fc))best=p}
      this.s.aim=best||h.pin.slice();this.s.lineAim=this.s.aim.slice();this.s.power=null;
    }
    _updatePutt(){ // recompute perfect pace and preview path for the current line
      const h=this.hole,b=this.s.ball,a=this.s.aim,d=dist(b,a)||1e-6;const dir=[(a[0]-b[0])/d,(a[1]-b[1])/d];
      this.s.dir=dir;this.s.vPerfect=perfectSpeed(h,b,dir);this.s.preview=simPutt(h,b,dir,this.s.vPerfect);
    }
    _forecast(power,start=0){
      const b=this.s.ball,a=this.s.aim,c=this.s.club,lieDepth=this.lieDetail().depth,L=recovery(this.s,c,lieDepth);
      const want=dist(b,a),fc=carryOf(c)*L.carry;const cv0=this.s.shape/3,tj=this.s.traj||0;
      const shapeMult=(1-0.05*Math.abs(cv0))*(tj<0?0.94:tj>0?0.985:1);
      const sand=this.s.lie==='bunker',rough=this.s.lie==='rough';
      const exit=tj<0?(sand?.71:rough?1-.135*lieDepth:1):1;
      let carry=(fc*power)*shapeMult*exit;
      const frac=Math.max(.25,carry/carryOf(c));
      const az=Math.atan2(a[1]-b[1],a[0]-b[0])-start*Math.PI/180;
      const u=[Math.cos(az),Math.sin(az)],rgt=[u[1],-u[0]];
      const w=this.s.wind,wv=[-Math.sin(w.from)*w.mph,-Math.cos(w.from)*w.mph];
      const along=wv[0]*u[0]+wv[1]*u[1],cross=wv[0]*rgt[0]+wv[1]*rgt[1];
      const wf=tj<0?0.5:tj>0?1.4:1;
      const carryW=carry*(1+(along>0?0.005:0.01)*along*wf)*(this.s.weather?.carry??1);
      const curve=cv0*carry*0.12*(sand?.53:rough?1-.38*lieDepth:1);
      const lat=c.side*frac+cross*0.5*carry/100*wf+curve;
      const over=power>1?1+(power-1)*6:1;
      const rollMult=(this.s.weather?.roll??1)*(cv0<0?1+0.15*-cv0:1-0.1*cv0)*(tj<0?1.6:tj>0?0.5:1);
      const spread=partialTight(sand||rough?power:frac)*L.spread*over;
      return{u,rgt,carry,carryW,lat,curve,lieDepth,sc:c.cons/2*spread,sl:c.sideSD*spread,frac,fc,want,rollMult,tj};
    }

    // Share the landing, surface and rollout computation across planned and played shots.
    _flight(power,start,contact,t,random=Math.random,spin=false,touch={}) {
      const cur=this.course,h=this.hole,c=this.s.club,b=this.s.ball.slice();
      const F=this._forecast(power,start);
      const g=contact||touch.g||'PURED';
      const from=this.s.lie,sand=from==='bunker',rough=from==='rough';
      const ground=this.s.weather?.green||this.s.weather?.ground||'Normal';
      const kq=g==='PURED'?.45:g==='SOLID'?1:1.7;
      const loss=(sand?.26:rough?.25*F.lieDepth:0)*(g==='STRUCK'?1:g==='SOLID'?.36:0);
      let carry=F.carryW*(1-loss), lat=F.lat*(1-loss);
      if(contact) {
        carry+=gauss(random)*F.sc*kq-(g==='STRUCK'?F.carry*0.06*random():0);
        lat+=gauss(random)*F.sl*kq+t*14*(F.carry/150);
      }
      carry=Math.max(5,carry);
      const flatCarry=carry;
      const landing=d=>[b[0]+F.u[0]*d+F.rgt[0]*lat,b[1]+F.u[1]*d+F.rgt[1]*lat];
      // Approximate change in landing point at the descent angle. Limit the
      // effect on chips and iterate once as the target moves across a slope.
      if(this.height){
        const z=this.height(b),sensitivity=F.tj<0?1.32:F.tj>0?.77:1;
        for(let i=0;i<2;i++){
          const rise=this.height(landing(carry))-z;
          carry=flatCarry-clamp(rise*sensitivity,-flatCarry*.14,flatCarry*.14);
        }
      }
      const land=landing(carry);
      // Roll follows the arriving tangent of the curved flight, not
      // the chord from the original address to the landing point.
      const dir=land.map((v,i)=>v-b[i]+F.curve*F.rgt[i]);
      const dl=Math.hypot(...dir)||1,ud=[dir[0]/dl,dir[1]/dl];
      const lieLand=lieAt(cur,land);
      const firm=lieLand==='green'&&ground==='Firm';
      const soft=lieLand==='green'&&['Soft','Damp','Wet'].includes(ground);
      const rollF={fairway:.85,rough:.19,green:.5,bunker:0,water:0,trees:.05,ob:0}[lieLand];
      let roll=c.roll*F.frac*F.frac*rollF*F.rollMult;
      if(lieLand==='rough'){
        const depth=lieDetail(cur,land,lieLand).depth;
        roll*=1.92-1.56*depth;
      }
      // Firmness governs the first bounce independently of the weather's
      // fairway rollout factor. Low runners skid, high wedges hold better.
      if(lieLand==='green'){
        const surface=firm?1.78:soft?(ground==='Wet'?.5:.66):1;
        roll*=surface/(this.s.weather?.roll||1);
        // Short pitches have less spin. Do not square their speed down
        // to a dead stop. A lofted splash loses more roll than a low chip.
        if(isWedge(c.id)&&carry<58){
          const partial=1-clamp((carry-28)/30,0,1);
          const skid=Math.min(carry*.115,1.55)*partial*surface;
          roll+=skid*(F.tj<0?1.65:F.tj>0?.46:1)*(sand?.58:1)
        }
        if(rough)roll*=1+.55*F.lieDepth;
      }
      // Use the same downhill gradient as a putt on this green. Elsewhere
      // sample the baked terrain across and along the ball's run. Grass
      // that checks a ball quickly also gives gravity less time to turn it.
      const across=[ud[1],-ud[0]];
      const onGreen=lieLand==='green'&&inPoly(land,h.green);
      let crossFall=0;
      if(roll>.01){
        const centre=[land[0]+ud[0]*roll*.46,land[1]+ud[1]*roll*.46];
        let down=0;
        if(onGreen){
          const grad=slopeAt(h,centre);
          down=grad[0]*ud[0]+grad[1]*ud[1];
          crossFall=(grad[0]*across[0]+grad[1]*across[1])*(firm?4.8:soft?2.7:4);
        }else if(this.height){
          const z=(d,q)=>this.height([land[0]+ud[0]*d+across[0]*q,land[1]+ud[1]*d+across[1]*q]);
          down=(z(0,0)-z(roll,0))/roll;
          crossFall=(z(roll*.46,-.5)-z(roll*.46,.5))*(lieLand==='rough'?.48:1.65)
        }
        crossFall=clamp(crossFall,-.19,.19);
        roll*=clamp(1+down*(onGreen?7:4),.54,1.5);
      }
      // Roll distance may be shortened again by a hazard below. Anchor
      // its curvature to the original line even when it is cut short.
      const advance=d=>[land[0]+ud[0]*d,land[1]+ud[1]*d];
      // Extra backspin is a game input, not a measured RPM. It takes
      // some roll off a fairway landing. A clean iron or wedge on the
      // green may check back, stopping at the edge of the putting surface.
      const spinSide=spin&&Number.isFinite(touch.spinSide)?clamp(touch.spinSide,-.85,.85):0;
      const strength=spin&&Number.isFinite(touch.spinStrength)?clamp(touch.spinStrength,0,1):1;
      let kick=null,checked=null;
      if(spin&&(lieLand==='green'||lieLand==='fairway')){
        const wedge=isWedge(c.id),iron=/[5-9]i/i.test(c.id);
        const grip=wedge?1:iron?.46:0;
        const strike=g==='PURED'?1:g==='SOLID'?.68:.24;
        const clean=from==='fairway'||from==='tee';
        const friction=firm?.51:soft?.88:1;
        const traction=clean?1:sand&&wedge?.72:rough?.93-.86*F.lieDepth:.22;
        roll*=1-(lieLand==='green'?.86:.45)*strike*strength*friction*traction;
        if(lieLand==='green'&&grip&&clean&&g!=='STRUCK'&&F.tj>=0){
          const bite=grip*strike*strength*Math.min(1,power)*(F.tj>0?3.6:2.2)*friction;
          const delta=clamp(bite-roll,0,3.6);
          roll=Math.max(0,roll-bite);
          if(delta>.05){
            // Resolve the flick in the incoming ball's frame. The initial
            // hop continues forward, then friction takes the ball back.
            const back=Math.sqrt(1-spinSide*spinSide);
            const vector=[-ud[0]*back+ud[1]*spinSide,-ud[1]*back-ud[0]*spinSide];
            const check=d=>[land[0]+d*vector[0],land[1]+d*vector[1]];
            for(let d=.05;d<=delta;d+=.05){
              const q=check(d);
              if(lieAt(cur,q)!=='green')break;
              checked=q
            }
            if(checked){
              const step=Math.min(.56,.15+.38*power);
              for(let d=.05;d<=step;d+=.05){
                const q=advance(d);
                if(lieAt(cur,q)!=='green')break;
                kick=q
              }
              // Keep a diagonal return inside an irregular green as well.
              if(kick){
                const n=Math.ceil(dist(kick,checked)/.05);
                for(let i=1;i<n;i++)if(lieAt(cur,lerp(kick,checked,i/n))!=='green'){kick=null;break}
              }
            }
          }
        }
      }
      // Trap a rolling ball on entry. Do not let it jump clear of a
      // narrow hazard on a long, firm fairway.
      const runLength=roll;
      const curveAt=d=>crossFall*d*d/Math.max(.75,runLength);
      const run=d=>[land[0]+ud[0]*d+across[0]*curveAt(d),land[1]+ud[1]*d+across[1]*curveAt(d)];
      for(let d=.2;d<roll;d+=.2){
        const p=run(d),lie=lieAt(cur,p);
        if(lie==='bunker'||lie==='water'||lie==='ob'){roll=d;break}
        if(lie==='rough'&&lieLand!=='rough'){
          const depth=lieDetail(cur,p,lie).depth;
          roll=Math.max(d,roll-(.034+depth*.76))
        }
      }
      let end=checked||run(roll);
      let rollBend=checked||roll<.01?null:across.map(v=>v*curveAt(roll));
      // Measure forecasts through the hole. Catching a fast chip just
      // because its path crossed the flag used to mask the actual rollout.
      // Only the slow tail of a played roll can fall into the cup.
      if(contact&&lieLand==='green'&&lieAt(cur,end)==='green'){
        const origin=kick||land;
        const length=dist(origin,end);
        const tail=checked?lerp(origin,end,Math.max(0,1-.7/Math.max(.001,length))):run(Math.max(0,roll-.7));
        if(segDist(h.pin,tail,end)<HOLE_R_FT/FT){
          if(rollBend)rollBend=rollBend.map(v=>v*(dist(land,h.pin)/Math.max(.01,length))**2);
          end=h.pin.slice()
        }
      }
      let endLie=lieAt(cur,end);if(lieLand==='water'||lieLand==='ob'){end=land;endLie=lieLand}
      const loft=isWedge(c.id)?.265:c.id==='Dr'?.132:c.id.includes('i')?.196:.157;
      const apex=Math.min(36,carry*loft)*(F.tj<0?.55:F.tj>0?1.29:1)*(sand&&isWedge(c.id)?1.13:rough?1-.22*F.lieDepth:1);
      const profile=this.height?Array.from({length:17},(_,i)=>{
        const u=i/16,p=lerp(b,land,u),bend=F.curve*u*(u-1);
        return this.height([p[0]+bend*F.rgt[0],p[1]+bend*F.rgt[1]]);
      }):null;
      const rise=profile?profile[16]-profile[0]:0;

      const runOut=firm&&!checked&&dist(land,end)>.25;
      return {...F,b,land,target:land,end,from,ground,runOut,rollBend,apex,rise,profile,flatCarry,spin,spinSide,kick,checkBack:checked?dist(land,end):0,carryW:carry,carry,lat,roll:dist(land,end),
              lieLand,lie:endLie,club:c.id,putt:false,grade:contact,penalty:0};
    }
    _putt(power,contact,start=0) {
      const s=this.s,b=s.ball.slice();
      const v0=s.vPerfect*power*(contact?1+gauss()*.02:1);
      const a=Math.atan2(s.dir[1],s.dir[0])-clamp(start,-8,8)*Math.PI/180+(contact?gauss()*.0035:0);
      const u=[Math.cos(a),Math.sin(a)];
      const res=simPutt(this.hole,b,u,v0);
      const carry=pathLen(res.path);
      return {...res,putt:true,club:'PT',b,land:res.end,target:res.end,u,rgt:[u[1],-u[0]],
              apex:0,curve:0,carry,carryW:carry,fc:this.left(),lat:0,sl:0,sc:0,
              rollMult:0,roll:0,grade:contact,lie:this.lie(res.end),penalty:0};
    }
    preview(power=1) {
      power=clamp(Number.isFinite(power)?power:1,0,1.1);
      if(this.s.done){
        const p=this.s.ball.slice();
        return {b:p,target:p,land:p,end:p,path:[p,p],carryW:0,carry:0,lat:0,fc:0,
          u:[0,1],rgt:[1,0],curve:0,sl:0,sc:0,rollMult:0,lie:this.s.lie,putt:false};
      }
      return this.s.club.putter?this._putt(power,null):this._flight(power,0,null,0);
    }
    drawPreview(reading){
      if(this.s.done||reading?.phase!=='through')return this.preview(reading?.power);
      if(this.s.club.putter)return this._putt(reading.power,null,clamp(reading.start*.42,-6,6));
      const copy=Object.create(this);
      copy.s={...this.s,shape:reading.shape,traj:reading.traj};
      return copy._flight(reading.power,reading.start,null,0,Math.random,reading.spin,reading)
    }
    hit({power=1,grade:contact,t=0,start=0,spin=false,spinSide,spinStrength}={}) {
      const s=this.s;
      if(s.done||!Number.isFinite(power)||power<=0||!Number.isFinite(t)||!Number.isFinite(start))return null;
      power=clamp(power,0,1.1);
      t=clamp(t,-1,1);
      if(!['PURED','SOLID','STRUCK'].includes(contact))contact=grade(t);
      this.lastShot=copy(s);
      const A=s.club.putter?this._putt(power,contact,start):this._flight(power,start,contact,t,Math.random,spin===true,{spinSide,spinStrength});
      s.strokes++;
      if(A.putt)this._finishPutt(A);
      else this._finishShot(A);
      if(A.holed)this._holeOut();
      else if(!this.practiceGreen&&s.lie==='green'&&this.left()*FT<=GIMME_FT){
        s.strokes++;
        s.putts++;
        s.shots.push({number:s.strokes,kind:'gimme',club:'PT',from:'green',
                      distance:this.left(),toPin:this.left(),holed:true});
        A.gimme=true;
        this._holeOut();
      }
      else this._setup();
      return A;
    }
    _finishShot(A) {
      const s=this.s,h=this.hole;
      const from=s.lie,number=s.strokes;
      if(from==='tee'&&h.par>3)s.fairway=A.lie==='fairway';
      if(A.lie==='water'||A.lie==='ob'){
        s.strokes++;
        s.penalties++;
        A.penalty=1;
        if(A.lie==='water'){
          // Step back along the original shot and drop 3 yards clear of entry.
          // A thin strip of land can put that drop back in water. Guard against
          // a second hazard in that case, retaining the last playable position.
          for(let k=1;k<=60;k++){
            const q=lerp(A.end,A.b,k/60);
            if(this.lie(q)==='water')continue;
            let p=lerp(q,A.b,Math.min(1,3/Math.max(1,dist(q,A.b))));
            if(!LIE[this.lie(p)])p=q;
            if(!LIE[this.lie(p)])continue;
            s.ball=p;
            s.lie=this.lie(p);
            if(s.lie==='green')s.lie='rough';
            break;
          }
        }
      }else{
        s.ball=A.end.slice();
        s.lie=A.lie;
      }
      A.holed=!A.penalty&&s.lie==='green'&&this.left()<HOLE_R_FT/FT;
      s.shots.push({number,kind:'shot',club:A.club,from,distance:dist(A.b,A.end),
                    toPin:dist(A.b,h.pin),carry:A.carry,lie:A.lie,penalty:A.penalty,holed:A.holed});
      s.history.push(s.ball.slice());
      if(s.lie==='green'&&s.strokes<=h.par-2)s.gir=true;
    }
    _finishPutt(A) {
      const s=this.s;
      s.putts++;
      s.ball=A.end.slice();
      s.history.push(s.ball.slice());
      s.shots.push({number:s.strokes,kind:'putt',club:'PT',from:'green',distance:pathLen(A.path),
                    toPin:dist(A.b,this.hole.pin),left:this.left(),holed:A.holed,lip:A.lip});
      s.lie=A.holed||A.lie==='green'?'green':'rough';
    }
    _holeOut(){
      const s=this.s;
      if(this.left()>0)s.history.push(this.hole.pin.slice());
      s.ball=this.hole.pin.slice();
      s.lie='green';
      s.done=true;
      s.holed=true;
      s.gir=!!s.gir||s.strokes<=this.hole.par-2;
      s.phase='done';
    }
    retry(){
      if(!this.lastShot)return false;
      this.retried=true;
      this.s=copy(this.lastShot);
      this.lastShot=null;
      return true;
    }
    trace(pts,maxPull){return traceRead(pts,maxPull)}
    grade(t){return grade(t)}
    dial(elapsedMs){return Math.max(0,elapsedMs)/950%2-1}

  }
  window.LinksEngine=LinksEngine;
})();
