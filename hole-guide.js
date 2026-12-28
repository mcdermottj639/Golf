/* Caddie HQ yardage-book artwork. Every playable shape comes from the course pack.
 * Texture, mowing stripes and canopy shading are decorative, never terrain data. */
(function () {
  'use strict';
  const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const segmentDistance = (p,a,b) => {
    const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;
    const t=d?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d)):0;
    return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);
  };
  const near = (p,route) => Math.min(...route.slice(1).map((b,i)=>segmentDistance(p,route[i],b)));
  function inside(p,poly) {
    let yes=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
      const a=poly[i],b=poly[j];
      if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
    }
    return yes;
  }
  function layout(course,hole) {
    if(hole.mapReady===false || !hole.path?.length)return null;
    const tee=hole.path[0],green=hole.path.at(-1),cos=Math.cos(tee[0]*Math.PI/180);
    const local=p=>[(p[1]-tee[1])*cos*111195,(p[0]-tee[0])*111195];
    const end=local(green),length=Math.hypot(...end);
    if(length<1)return null;
    const project=p=>{const [x,y]=local(p);return [(x*end[1]-y*end[0])/length,-(x*end[0]+y*end[1])/length];};
    const route=hole.path.map(project),other=course.holes.filter(h=>h!==hole&&h.mapReady!==false).map(h=>h.path.map(project));
    const features=(course.features||[]).filter(f=>!f.hole||f.hole===hole.n).map(f=>({...f,points:f.path.map(project)})).filter(f=> {
      if(f.hole)return true; // Explicitly scoped aerial outlines already belong to this hole.
      const close=f.points.some(p=>near(p,route)<75)||route.some(p=>inside(p,f.points));
      if(!close)return false;
      if(['wood','rough','water'].includes(f.kind))return true;
      const center=f.points.reduce((p,q)=>[p[0]+q[0]/f.points.length,p[1]+q[1]/f.points.length],[0,0]);
      if(f.kind==='green')return Math.hypot(center[0],center[1]+length)<45;
      if(f.kind==='tee')return Math.hypot(...center)<65;
      // Keep neighboring holes' fairways/tees out of a focused guide.
      return !other.some(r=>near(center,r)+8<near(center,route));
    });
    if(/^shadow-wood-(north|south)$/.test(course.id)&&course.trace&&features.some(f=>f.kind==='green'&&f.hole===hole.n))
      return shadowLayout(route,features);
    const playable=features.filter(f=>['fairway','green','tee','bunker'].includes(f.kind));
    const frame=[...route,...playable.flatMap(f=>f.points).filter(p=>near(p,route)<80)];
    const minX=Math.min(...frame.map(p=>p[0]))-28,maxX=Math.max(...frame.map(p=>p[0]))+28;
    const minY=Math.min(...frame.map(p=>p[1]))-42,maxY=Math.max(...frame.map(p=>p[1]))+38;
    const width=600,height=900,scale=Math.min((width-44)/(maxX-minX),(height-120)/(maxY-minY));
    // A yardage-book illustration emphasizes width for legibility. This surface
    // is explicitly not to scale and never supplies a tap or distance transform.
    const crossScale=Math.min(scale*2.2,(width-64)/(maxX-minX));
    const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
    const to=p=>[width/2+(p[0]-cx)*crossScale,height/2+18+(p[1]-cy)*scale];
    return {width,height,scale,route:route.map(to),features:features.map(f=>({...f,points:f.points.map(to)})),tee:to([0,0]),green:to([0,-length])};
  }
  // Fit all available per-hole polygons. Keep the same
  // scale in both directions and fit even the shoreline pieces inside the page.
  function shadowLayout(route,features) {
    const frame=route.concat(features.flatMap(f=>f.points));
    const xs=frame.map(p=>p[0]),ys=frame.map(p=>p[1]);
    const left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left,h=Math.max(...ys)-top;
    const scale=Math.min(396/Math.max(w,1),722/h);
    const to=([x,y])=>[435+(x-left-w/2)*scale,450+(y-top-h/2)*scale];
    return {width:760,height:900,scale,route:route.map(to),features:features.map(f=>({...f,points:f.points.map(to)})),
      tee:to(route[0]),green:to(route.at(-1)),photoGuide:true};
  }
  // Find each straight-line approach yardage on the geographic route. Only
  // after solving for its location do we interpolate the two artwork points.
  function approachMarks(path,route) {
    const rad=Math.PI/180,[lat,lon]=path.at(-1);
    const yards=([y,x])=>{
      const s=Math.sin((y-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(y*rad)*Math.sin((x-lon)*rad/2)**2;
      return 12742017.6*Math.asin(Math.sqrt(s))/.9144;
    };
    const total=yards(path[0]),marks=[];
    const distances=total<260?[50,100,150,200]:[100,150,200,250,300,400,500];
    for(const yd of distances){
      if(yd>total-30)break;
      for(let i=path.length-1;i>0;i--){
        if(yards(path[i-1])<yd||yards(path[i])>=yd)continue;
        const between=(pts,t)=>pts[i].map((n,j)=>n+t*(pts[i-1][j]-n));
        let lo=0,hi=1;
        for(let k=0;k<20;k++){
          const mid=(lo+hi)/2;
          if(yards(between(path,mid))<yd)lo=mid;else hi=mid;
        }
        const [x,y]=between(route,(lo+hi)/2);
        marks.push({x,y,yd});break;
      }
    }
    return marks;
  }
  function shadowGuide(course,hole,data,id) {
    const {features,tee,green,route}=data;
    const xy=p=>p.map(n=>n.toFixed(2)).join(',');
    const coords=ps=>ps.map(xy).join(' ');
    const shapes=kind=>features.filter(f=>f.kind===kind).map(f=>
      `<polygon data-feature="${kind}" data-source-id="${esc(f.id)}" points="${coords(f.points)}"/>`).join('');
    const greenShape=features.find(f=>f.kind==='green');
    const center=[0,1].map(axis=>{
      const a=greenShape.points.map(p=>p[axis]);
      return (Math.min(...a)+Math.max(...a))/2;
    });
    const radius=Math.max(...greenShape.points.map(([x,y])=>Math.hypot(x-center[0],y-center[1])));
    const zoom=84/Math.max(radius,1);
    const [lat,lon]=hole.path[0],[endLat,endLon]=hole.path.at(-1);
    const heading=Math.atan2((endLon-lon)*Math.cos(lat*Math.PI/180),endLat-lat);
    const north=-heading*180/Math.PI;
    const compass=`<g transform="translate(115 430)">
      <circle r="62" fill="none" stroke="#a6b3a7" stroke-width="2.5" stroke-dasharray="2 6"/>
      <g transform="rotate(${north})">
        <path d="M0 -54L17 10L0 0L-17 10Z" fill="#173e31"/>
        <path d="M0 54L17 10L0 0L-17 10Z" fill="#b2c4aa"/>
      </g>
      <text x="${-87*Math.sin(heading)}" y="${10-87*Math.cos(heading)}" font-size="30" text-anchor="middle" font-weight="700">N</text>
    </g>`;
    const marks=approachMarks(hole.path,route);
    // Stagger crowded labels on sharply doglegged routes, keeping the actual
    // marker on its exact reference point.
    let last=102;
    const yardages=marks.map(({x,y,yd})=>{
      const row=Math.max(y,last+51);last=row;
      return `<g data-guide-yards="${yd}">
        <path d="M${xy([x,y])} L652 ${row}" stroke="#fffef7" stroke-width="4" opacity=".7"/>
        <path d="M${xy([x,y])} L652 ${row}" stroke="#204f48" stroke-width="1.6" stroke-dasharray="5 6"/>
        <circle cx="${x}" cy="${y}" r="8" fill="#163b31" stroke="#ffffff" stroke-width="3"/>
        <text x="700" y="${row+11}" font-size="35" text-anchor="middle" font-weight="700">${yd}</text>
      </g>`;
    }).join('');
    const swatches=[['fairway','Fairway'],['green','Green'],['bunker','Sand'],['water','Water']]
      .filter(([kind])=>features.some(f=>f.kind===kind))
      .map(([kind,label],i)=>`<g transform="translate(28 ${613+i*51})">
        <rect width="31" height="31" rx="8" fill="url(#${id}-${kind})" stroke="#163d32" stroke-opacity=".44" stroke-width="1.5"/>
        <text x="47" y="26" font-size="32" font-weight="600">${label}</text></g>`).join('');
    const flag=`<path d="M0 0V-53" stroke="#fffdf1" stroke-width="8"/><path d="M0 0V-53" stroke="#183d2b" stroke-width="4.5"/>
      <path d="M1 -54L38 -42L1 -30Z" fill="#fa983d" stroke="#723912" stroke-width="2"/>
      <circle r="6.5" fill="#163b31" stroke="white" stroke-width="2.5"/>`;
    return `<figure class="cp-art-guide" data-guide-state="ready"><svg class="cp-hole-art" viewBox="0 0 760 900" role="img" aria-labelledby="${id}-title ${id}-desc" xmlns="http://www.w3.org/2000/svg" fill="#163d32">
      <title id="${id}-title">${esc(course.shortName)} hole ${hole.n} — CADDIE HQ GUIDE</title>
      <desc id="${id}-desc">Green detail at left. Tee at bottom. Dots mark approximate yards in a straight line to the reference point on the green. Hazard coverage is incomplete. These dots do not indicate safe landing areas.</desc>
      <defs>
        <linearGradient id="${id}-water" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="#368e98"/><stop offset="1" stop-color="#125567"/></linearGradient>
        <linearGradient id="${id}-fairway" x1=".3" y1="0" x2=".7" y2="1"><stop stop-color="#96c465"/><stop offset=".58" stop-color="#669d51"/><stop offset="1" stop-color="#77ac5a"/></linearGradient>
        <radialGradient id="${id}-green"><stop stop-color="#d9ee92"/><stop offset="1" stop-color="#b2d45e"/></radialGradient>
        <pattern id="${id}-bunker" width="8" height="9" patternUnits="userSpaceOnUse"><rect width="8" height="9" fill="#ffdda0"/><circle cx="3" cy="3" r=".85" fill="#b9864a"/></pattern>
        <pattern id="${id}-mow" width="29" height="29" patternUnits="userSpaceOnUse" patternTransform="rotate(31)"><rect width="29" height="14.5" fill="#fffdb8" opacity=".22"/></pattern>
        <pattern id="${id}-ripples" width="71" height="34" patternUnits="userSpaceOnUse"><path d="M4 8h32M44 21h16" stroke="#b0eef2" stroke-width="2.5" stroke-linecap="round" opacity=".35"/></pattern>
        <pattern id="${id}-paper" width="19" height="19" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="1.5" fill="#60765c" opacity=".2"/></pattern>
        <filter id="${id}-lift" filterUnits="userSpaceOnUse" x="0" y="0" width="760" height="900">
          <feDropShadow dx="1" dy="4" stdDeviation="3" flood-color="#354427" flood-opacity=".19"/>
        </filter>
        <clipPath id="${id}-inset"><circle cx="116" cy="165" r="101"/></clipPath>
        <g id="${id}-terrain" stroke-linejoin="round">
          <g id="${id}-lakes">${shapes('water')}</g>
          <g id="${id}-grass">${shapes('fairway')}</g>
          <g id="${id}-sand">${shapes('bunker')}</g>
          <g id="${id}-greens">${shapes('green')}</g>
        </g>
        <g id="${id}-landscape" stroke-linejoin="round">
          <use href="#${id}-lakes" fill="url(#${id}-water)" stroke="#186674" stroke-width="4"/>
          <use href="#${id}-lakes" fill="url(#${id}-ripples)" stroke="#78b4b2" stroke-width="2.3"/>
          <use href="#${id}-grass" fill="url(#${id}-fairway)" stroke="#47804a" stroke-width="2"/>
          <use href="#${id}-grass" fill="url(#${id}-mow)"/>
          <use href="#${id}-sand" fill="url(#${id}-bunker)" stroke="#9e7139" stroke-width="1.8"/>
          <use href="#${id}-greens" fill="url(#${id}-green)" stroke="#427341" stroke-width="3"/>
        </g>
      </defs>
      <rect width="760" height="900" fill="#f7f6ef"/>
      <rect x="225" y="14" width="429" height="839" rx="18" fill="url(#${id}-paper)"/>
      <use href="#${id}-landscape" filter="url(#${id}-lift)"/>
      <polyline points="${coords(route)}" fill="none" stroke="#fffef8" stroke-width="5.5" stroke-linejoin="round"/>
      <polyline points="${coords(route)}" fill="none" stroke="#284d3b" stroke-width="2.5" stroke-dasharray="8 7" stroke-linejoin="round"/>
      <g class="hg-tee" data-guide-point="tee" transform="translate(${xy(tee)})">
        <circle r="17" fill="#163d32" stroke="#fff" stroke-width="3"/>
        <path d="M-8 -6H8M0 -6V8" stroke="#fffdf1" stroke-width="4"/>
      </g>
      <g class="hg-green" data-guide-point="green" transform="translate(${xy(green)})">${flag}</g>
      <g text-anchor="middle" font-size="28" font-weight="700">
        <text x="116" y="44">Green detail</text>
        <text x="703" y="41">Yards</text><text x="703" y="73">left</text>
      </g>
      <circle cx="116" cy="165" r="103" fill="#f4f2e5" stroke="#6f875b" stroke-width="2"/>
      <g clip-path="url(#${id}-inset)">
        <use href="#${id}-landscape" transform="translate(116 165) scale(${zoom}) translate(${-center[0]} ${-center[1]})"/>
        <circle cx="${116+(green[0]-center[0])*zoom}" cy="${165+(green[1]-center[1])*zoom}" r="6" fill="#163b31" stroke="#fff" stroke-width="2"/>
      </g>
      ${compass}${swatches}${yardages}
    </svg><figcaption>${esc(course.trace.year||2022)} aerials · approx. yards to green</figcaption></figure>`;
  }
  let sequence=0;
  function render(course,hole) {
    const data=layout(course,hole);if(!data)return '';
    const id='hg-'+(++sequence),{width:w,height:h,scale,route,features,tee,green}=data;
    if(data.photoGuide)return shadowGuide(course,hole,data,id);
    const points=ps=>ps.map(p=>p.map(n=>n.toFixed(2)).join(',')).join(' ');
    const polygon=f=>'<polygon data-feature="'+f.kind+'" data-source-id="'+f.id+'" points="'+points(f.points)+'"/>';
    const paths=kind=>features.filter(f=>f.kind===kind).map(polygon).join('');
    const routePoints=points(route),corridor=Math.max(180,Math.min(500,220*scale));
    const woods=features.filter(f=>f.kind==='wood'),playable=features.filter(f=>['fairway','green','bunker','water','tee'].includes(f.kind));
    let trees='',seed=(hole.osmId||hole.n)>>>0;
    const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    // Canopies only inside sourced woodland; no invented tree locations in open rough.
    for(let y=58;y<h-38;y+=16)for(let x=32;x<w-28;x+=16) {
      const p=[x+(random()-.5)*17,y+(random()-.5)*17],r=9+random()*7;
      if(near(p,route)>corridor*.56 || !woods.some(f=>inside(p,f.points)) || playable.some(f=>inside(p,f.points)))continue;
      trees+='<use href="#'+id+'-tree" x="'+p[0].toFixed(1)+'" y="'+p[1].toFixed(1)+'" transform="translate('+p[0].toFixed(1)+' '+p[1].toFixed(1)+') scale('+(r/15).toFixed(2)+') translate('+(-p[0]).toFixed(1)+' '+(-p[1]).toFixed(1)+')" opacity="'+(.72+random()*.28).toFixed(2)+'"/>';
    }
    const mark=(p,type)=>'<g class="hg-'+type+'" data-guide-point="'+type+'" transform="translate('+p.map(n=>n.toFixed(2)).join(' ')+')"><circle r="13" fill="#204d3e" stroke="#fcfbef" stroke-width="2"/>'+(type==='tee'?'<text y="4.5" text-anchor="middle" fill="white" font-size="13" font-weight="700">T</text>':'<path d="M0 4V-26L17 -20L0 -14" stroke="#204d3e" fill="#204d3e" stroke-width="2"/>')+'<text x="21" y="5" fill="#173f33" stroke="#f7f6eb" stroke-width="4" paint-order="stroke" font-size="17" font-weight="650">'+(type==='tee'?'Tee':'Green')+'</text></g>';
    return '<figure class="cp-art-guide" data-guide-state="ready"><svg class="cp-hole-art" viewBox="0 0 '+w+' '+h+'" role="img" aria-labelledby="'+id+'-title '+id+'-desc" xmlns="http://www.w3.org/2000/svg"><title id="'+id+'-title">'+esc(course.shortName)+' hole '+hole.n+' — Caddie HQ guide</title><desc id="'+id+'-desc">Approximate mapped hole. Tee at bottom, green at top. Incomplete hazard coverage. Textures and tree canopies are illustrative; no elevation or putting contours are represented.</desc><defs>'+
      '<linearGradient id="'+id+'-grass" x2=".8" y2="1"><stop stop-color="#96b74e"/><stop offset=".45" stop-color="#6e9e3e"/><stop offset="1" stop-color="#9fba62"/></linearGradient><linearGradient id="'+id+'-green" x2=".7" y2="1"><stop stop-color="#b3cc71"/><stop offset="1" stop-color="#83ae43"/></linearGradient><linearGradient id="'+id+'-water" x2=".3" y2="1"><stop stop-color="#4f8882"/><stop offset="1" stop-color="#295d5b"/></linearGradient>'+
      '<pattern id="'+id+'-stripes" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-26)"><rect width="23" height="46" fill="#f4f6c8" opacity=".2"/><rect width="46" height="23" fill="#eef8b5" opacity=".1"/></pattern>'+
      '<filter id="'+id+'-shadow" x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="1" dy="3" stdDeviation="2" flood-color="#253c20" flood-opacity=".24"/></filter>'+
      '<filter id="'+id+'-grain"><feTurbulence type="fractalNoise" baseFrequency=".45" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".13"/></feComponentTransfer><feBlend in="SourceGraphic" mode="soft-light"/></filter>'+
      '<filter id="'+id+'-fade" filterUnits="userSpaceOnUse" x="0" y="0" width="600" height="900"><feGaussianBlur stdDeviation="12"/></filter><mask id="'+id+'-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="900"><polyline points="'+routePoints+'" fill="none" stroke="white" stroke-width="'+corridor+'" stroke-linejoin="round" stroke-linecap="round" filter="url(#'+id+'-fade)"/></mask>'+
      '<clipPath id="'+id+'-fairway">'+paths('fairway')+paths('tee')+'</clipPath>'+
      '<g id="'+id+'-tree"><ellipse cx="4" cy="6" rx="14" ry="11" fill="#183827" opacity=".22"/><g fill="#365632"><circle r="12"/><circle cx="-7" cy="-4" r="8"/><circle cx="7" cy="-2" r="9"/><circle cx="1" cy="-9" r="7"/></g><g fill="#759144"><circle cx="-4" cy="-6" r="6"/><circle cx="5" cy="-5" r="5"/><circle cx="-7" cy="1" r="5"/></g><circle cx="1" cy="-8" r="3" fill="#b0bb60" opacity=".7"/></g></defs>'+
      '<rect width="600" height="900" fill="#f7f6ef"/><g mask="url(#'+id+'-mask)"><rect width="600" height="900" fill="#dce3c7"/><g fill="#c2d197">'+paths('rough')+'</g><g fill="#66844d">'+paths('wood')+'</g><g fill="url(#'+id+'-water)" stroke="#bad0b1" stroke-width="4">'+paths('water')+'</g>'+
      '<g fill="url(#'+id+'-grass)" stroke="#6c923f" stroke-width="2" filter="url(#'+id+'-shadow)">'+paths('fairway')+paths('tee')+'</g><rect width="600" height="900" fill="url(#'+id+'-stripes)" clip-path="url(#'+id+'-fairway)"/>'+
      '<g fill="#f1dfb5" stroke="#a99b70" stroke-width="2" filter="url(#'+id+'-shadow)">'+paths('bunker')+'</g><g fill="url(#'+id+'-green)" stroke="#75964a" stroke-width="4" filter="url(#'+id+'-shadow)">'+paths('green')+'</g>'+trees+'<rect width="600" height="900" fill="#b8bf85" opacity=".16" filter="url(#'+id+'-grain)"/></g>'+
      '<polyline points="'+routePoints+'" fill="none" stroke="#f9f8e6" stroke-width="2.5" stroke-dasharray="6 8" opacity=".78"/>'+mark(tee,'tee')+mark(green,'green')+
      '<g transform="translate(22 23)"><rect width="184" height="31" rx="12" fill="#e5e5d1"/><text x="92" y="20" text-anchor="middle" fill="#355244" font-size="12" font-weight="700" letter-spacing="1">CADDIE HQ GUIDE</text></g></svg><figcaption>Illustrated overview · not to scale</figcaption></figure>';
  }
  window.CaddieHoleGuide=Object.freeze({render,layout});
})();
