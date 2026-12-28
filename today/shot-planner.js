// An in-memory sketch for each physical hole and tee. Nothing in this file logs
// a shot, changes the bag, asks for GPS or writes a position to browser storage.
window.CaddieShots=(()=>{
 'use strict';
 const plans=new Map(),R=window.CaddieRange;
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],plus=(a,b)=>[a[0]+b[0],a[1]+b[1]];
 const mul=(a,b)=>[a[0]*b,a[1]*b],len=a=>Math.hypot(...a),mid=(a,b)=>mul(plus(a,b),.5);
 const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
 const gap=n=>n===0?'On target':Math.abs(n)+' yd '+(n<0?'short':'long');
 function open({image,id,course,tee,hole,par,card,clubs,selected,ball,target}){
  if(!clubs.length||document.querySelector('#spDialog'))return;
  const k=image.yardsPerUnit,green=image.pts.at(-1),back=image.pts[0];
  const yd=(a,b)=>Math.round(len(sub(a,b))*k);
  const fairwayClubs=clubs.filter(c=>!/driver/i.test(c.club));
  const eligible=i=>i&&fairwayClubs.length?fairwayClubs:clubs;
  const nearest=(n,i)=>eligible(i).reduce((a,c)=>Math.abs(n-c.carry)<Math.abs(n-a.carry)?c:a);
  const opening=clubs.find(c=>c.club===selected)||clubs[0];
  // A carry is a radius, never an accumulated distance round the dogleg.
  function suggest(origin,i){
   const carry=i?eligible(i)[0].carry:opening.carry;
   if(yd(origin,green)<=carry+3)return green;
   const remaining=image.pts.filter(p=>yd(p,green)<yd(origin,green));
   return R.landing([origin,...remaining],carry/k)||green
  }
  const seed=JSON.stringify([ball,target,selected]);
  const start=()=>({origin:ball||back,placed:!!ball,index:0,legs:[{end:target||suggest(ball||back,0),club:target||ball?null:selected}]});
  let saved=plans.get(id);
  // Play clears its transient pins on hole changes. Returning without a
  // fresh pin must not discard a multi-shot plan started from a placed ball.
  if(!saved||saved.selected!==selected||((ball||target)&&saved.seed!==seed)){
   saved={seed,selected,data:start(),undo:[]};plans.set(id,saved)
  }
  let plan=saved.data,placing=false,review=false,mode='shot',camera=null;
  const remember=()=>{saved.undo.push(JSON.stringify(plan));if(saved.undo.length>60)saved.undo.shift()};
  const origin=i=>i?plan.legs[i-1].end:plan.origin;
  const current=()=>plan.legs[plan.index];
  function leg(i=plan.index){
   const row=plan.legs[i],a=origin(i),b=row.end,d=yd(a,b);
   const club=clubs.find(c=>c.club===row.club)||nearest(d,i);
   const m=R.measure(image,{ball:a,target:b},club.carry);
   return {a,b,d,club,m}
  }
  const button=(key,text,aria='',cls='')=>'<button type="button" data-sp="'+key+'" class="'+cls+'"'+(aria?' aria-label="'+esc(aria)+'"':'')+'>'+text+'</button>';
  const dialog=document.createElement('dialog');
  dialog.id='spDialog';dialog.setAttribute('aria-label','Plan shots · '+course+' hole '+hole);
  dialog.innerHTML=`
  <header>${button('close',ico('back',22),'Back to Play')}<div><strong>${esc(course)} · ${hole}</strong>
    <small>Par ${par} · ${esc(tee)} · ${card} yd card</small></div>
   ${button('undo','Undo')}${button('reset','Reset')}</header>
  <div class="spWorkspace">
   <section class="spScene">
    <svg class="spMap" role="img" aria-label="Pinch to zoom, drag to pan or tap to aim">
     <g class="spWorld"><g opacity=".76">${R.surrounding(image)}</g>${R.ground(image,'plannerGrass')}
      <polyline points="${image.pts.join(' ')}" stroke="white" opacity=".63" stroke-width="1.5" stroke-dasharray="3 5" fill="none" vector-effect="non-scaling-stroke"/></g>
     <g class="spMarks" pointer-events="none"></g>
    </svg>
    <div class="spHint"></div><div class="spMini"></div>
    ${button('expand','<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 8V2H8M12 2H18V8M18 12V18H12M8 18H2V12"/></svg>','Expand map','spExpand')}
    <div class="spZoom">${button('in','+','Zoom in')}${button('out','−','Zoom out')}</div>
    <div class="spViews">${['Hole','Shot','Target','Green'].map(t=>button(t.toLowerCase(),t,'View '+t.toLowerCase())).join('')}</div>
    <div class="spRuler"></div>
   </section>
   <aside>
    <div class="spStrip"></div>
    <div class="spInfo" aria-live="polite"></div>
    <div class="spBag"></div>
    <div class="spActions"></div>
    <div class="spNote">Estimated from April 2025 aerials · Carry only · Plans clear on reload</div>
   </aside>
  </div>`;
  document.body.append(dialog);
  const el=s=>dialog.querySelector(s),map=el('.spMap'),world=el('.spWorld');
  const command=name=>el('[data-sp="'+name+'"]');
  // Rotate the entire aerial and all terrain together, keeping the hole upright.
  // The camera transforms image units to screen pixels. Labels stay in screen units.
  const axis=sub(green,back),angle=-Math.PI/2-Math.atan2(axis[1],axis[0]),c=Math.cos(angle),s=Math.sin(angle);
  const rotate=([x,y])=>[x*c-y*s,x*s+y*c],inverse=([x,y])=>[x*c+y*s,-x*s+y*c];
  const xy=p=>plus(mul(rotate(p),camera.scale),camera.offset);
  const local=p=>inverse(mul(sub(p,camera.offset),1/camera.scale));
  let w,h,minimum,maximum;
  function bounds(){
   const rect=map.getBoundingClientRect();w=rect.width;h=rect.height;
   minimum=Math.min(w/350,(h-82)/390);
   maximum=Math.max(minimum*12,Math.min(w,h)*k/30);
  }
  function frame(view){
   mode=view;bounds();
   const {a,b}=leg();
   const scene=view==='hole'?[...image.pts,plan.origin,...plan.legs.map(x=>x.end)]:view==='shot'?[a,b]:[view==='green'?green:b];
   const points=scene.map(rotate),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
   const min=[Math.min(...xs),Math.min(...ys)],max=[Math.max(...xs),Math.max(...ys)];
   const floor=(view==='target'?85:view==='green'?64:60)/k;
   const scale=clamp(Math.min((w-100)/Math.max(floor,max[0]-min[0]),Math.max(68,h-(scene.length===1?113:155))/Math.max(floor,max[1]-min[1])),minimum,maximum);
   camera={scale,offset:sub([w*.47,h*.5],mul(mid(min,max),scale))};
   draw()
  }
  function changeZoom(factor,focus,anchor=local(focus)){
   const scale=clamp(camera.scale*factor,minimum,maximum);
   camera={scale,offset:sub(focus,mul(rotate(anchor),scale))};mode='free';draw()
  }
  function draw(){
   const {a,b,club,d,m}=leg(),A=xy(a),B=xy(b),G=xy(green);
   const {scale,offset}=camera;
   world.setAttribute('transform','matrix('+[scale*c,scale*s,-scale*s,scale*c,...offset].join(' ')+')');
   const line=(p,q,color,width,dash='')=>'<path d="M'+p+'L'+q+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
   const circle=(p,r,fill,stroke,sw=2)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
   const text=(p,t,fill='#fff')=>'<text x="'+p[0]+'" y="'+(p[1]+4.5)+'" text-anchor="middle" fill="'+fill+'">'+t+'</text>';
   // Thin reference arcs are exact radii from the current ball. Adapt the
   // interval to screen density, even when the ball is beyond the viewport.
   let svg='';
   if(!review&&d>0){
    const interval=[5,10,25,50,100,200,500].find(n=>n*scale/k>48)||500;
    const angle=Math.atan2(B[1]-A[1],B[0]-A[0]);
    const reach=len([w,h])+len(A);
    const start=Math.max(1,Math.floor((len(A)-len([w,h]))*k/scale/interval));
    for(let n=start*interval;n<reach*k/scale;n+=interval){
     const radius=n*scale/k;
     if(Math.min(Math.abs(n-d),Math.abs(n-club.carry))*scale/k<26)continue;
     const on=a=>plus(A,mul([Math.cos(a),Math.sin(a)],radius));
     const delta=Math.min(.97,.26*w/radius),label=on(angle-delta);
     if(label[0]<24||label[0]>w-42||label[1]<45||label[1]>h-60)continue;
     svg+='<path d="M'+label+' A'+radius+' '+radius+' 0 0 1 '+on(angle+delta)+'" fill="none" stroke="white" stroke-dasharray="3 4" stroke-width="1.3" opacity=".8"/>'+
      '<g class="spArc">'+text(label,n)+'</g>';
    }
   }
   const all=[plan.origin,...plan.legs.map(l=>l.end)].map(xy);
   for(let j=1;j<all.length;j++){
    if(!review&&j===plan.index+1)continue;
    svg+=line(all[j-1],all[j],'#06281d',5)+line(all[j-1],all[j],'#fff',2.4,'6 4')
   }
   if(!review){
    if(plan.index===plan.legs.length-1)svg+=line(B,G,'white',2,'5 5');
    svg+=line(A,B,'#0b2e20',6)+line(A,B,'#ffdb64',3);
    // This arc shows exactly what the selected club can carry on this bearing.
    if(d>0){
     const r=club.carry/k*scale,u=mul(sub(B,A),1/len(sub(B,A))),P=plus(A,mul(u,r));
     const a0=Math.atan2(u[1],u[0]),da=Math.min(.58,86/r);
     const on=t=>plus(A,[r*Math.cos(t),r*Math.sin(t)]);
     svg+='<path d="M'+on(a0-da)+' A'+r+' '+r+' 0 0 1 '+on(a0+da)+'" fill="none" stroke="#affffa" stroke-width="2.4" stroke-dasharray="6 3"/>';
     if(len(sub(P,B))>15)svg+=circle(P,5,'#acfff3','#073529');
    }
   }
   svg+='<g transform="translate('+G+')"><path d="M0 0V-29" stroke="#0d3020" stroke-width="4"/><path d="M0 0V-29" stroke="white" stroke-width="2"/><path d="M1 -29L23 -22L1 -15Z" fill="#ffdc72" stroke="#493c15"/></g>';
   all.forEach((p,i)=>{
    if(!review&&(i===plan.index||i===plan.index+1))return;
    svg+=circle(p,11,'#0c3e30','white')+text(p,i||'T')
   });
   if(!review){
    svg+=circle(A,10,'white','#0d342a',3)+circle(A,4,'#0d342a','none');
    svg+=circle(B,14,'#0c30268c','#fff')+circle(B,6,'#ffda68','#122e23');
    for(const dir of [[0,1],[1,0],[-1,0],[0,-1]])svg+=line(plus(B,mul(dir,11)),plus(B,mul(dir,20)),'#fff',2);
    if(B[0]>0&&B[0]<w&&B[1]>32&&B[1]<h-42){
     const x=B[0]+(B[0]>w*.41?-62:62),y=B[1];
     svg+='<rect x="'+(x-38)+'" y="'+(y-15)+'" width="76" height="30" rx="15" fill="#0a3026" stroke="#ffdc72"/>'+text([x,y],d+' yd','#ffea9e');
    }
   }
   el('.spMarks').innerHTML=svg;
   el('.spMini').textContent=review?'Whole plan':club.club+' · '+d+' yd · '+m.left+' left';
   const ruler=[100,50,25,10,5,2,1].find(n=>n*scale/k<77)||1;
   el('.spRuler').innerHTML='<span style="width:'+ruler*scale/k+'px"></span>'+ruler+' yd';
   el('.spViews').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sp===mode));
   command('in').disabled=scale>=maximum-.001;command('out').disabled=scale<=minimum+.001
  }
  function controls(){
   const {a,b,club,m,d}=leg(),i=plan.index;
   const toGreen=yd(a,green);
   const edges=R.greenSpan(green,image.outlines.find(o=>o.kind==='green').pts,a,back);
   const greenYd=edges?edges.map(p=>yd(a,p)):[null,toGreen,null];
   const fmt=(x,label)=>'<div><small>'+label+'</small><strong>'+x+'<em> yd</em></strong></div>';
   command('undo').disabled=!saved.undo.length;
   el('.spHint').textContent=review?'Select a shot below to edit':placing?'Tap your ball position':i?'Shot '+(i+1)+' · From target '+i:'Shot 1 · '+(plan.placed?'Ball placed':'Est. back tee');
   el('aside').classList.toggle('spReview',review);
   const strip=el('.spStrip'),old=strip.scrollLeft;
   strip.innerHTML=plan.legs.map((row,j)=>{
    const l=leg(j);
    const diff=l.club.carry-l.d,warning=Math.abs(diff)>=5?'<small>'+(l.d<clubs.at(-1).carry-4?'Partial shot':gap(diff))+'</small>':'';
    return button('pick'+j,'<b>'+(j+1)+'</b><span>'+esc(l.club.club)+'</span><strong>'+l.d+' yd'+warning+'</strong>','Edit shot '+(j+1),i===j&&!review?'spActive':'')
   }).join('');
   strip.scrollLeft=old;
   const active=strip.children[i];
   if(active.offsetLeft+active.offsetWidth>strip.scrollLeft+strip.clientWidth||active.offsetLeft<strip.scrollLeft)strip.scrollLeft=active.offsetLeft;
   if(active.offsetTop+active.offsetHeight>strip.scrollTop+strip.clientHeight||active.offsetTop<strip.scrollTop)strip.scrollTop=active.offsetTop;
   if(review){
    const total=plan.legs.reduce((n,l,j)=>n+yd(origin(j),l.end),0);
    el('.spInfo').innerHTML='<div class="spNums">'+fmt(total,'Total planned')+fmt(yd(plan.legs.at(-1).end,green),'Left to center')+'</div>';
    el('.spBag').innerHTML='<div class="spSummary">'+plan.legs.length+' planned shots · '+(plan.placed?'Placed ball':'Estimated back tee')+'</div>';
    el('.spActions').innerHTML=button('edit','Edit shot '+(i+1))+button('close','Back to Play','','spPrimary');return
   }
   el('.spInfo').innerHTML='<div class="spNums">'+fmt(d,'To target')+fmt(m.left,'Then to center')+
    '<div class="spLie"><small>Target</small><b>'+m.lie+'</b></div></div>'+
    '<div class="spEdges"><span>Green from ball</span>'+['F','C','B'].map((t,j)=>'<span>'+t+' <b>'+(greenYd[j]??'–')+'</b></span>').join('')+'</div>';
   const clubOptions=clubs.map((v,j)=>'<option value="'+j+'" '+(current().club&&v===club?'selected':'')+'>'+esc(v.club)+' · '+v.carry+' yd · '+gap(v.carry-d)+'</option>').join('');
   const name=esc(club.club);
   const choices=eligible(i).slice().sort((a,b)=>Math.abs(a.carry-d)-Math.abs(b.carry-d)).slice(0,3).sort((a,b)=>b.carry-a.carry);
   const partial=d<Math.min(...clubs.map(c=>c.carry))-4;
   const compare=choices.map(c=>button('club'+clubs.indexOf(c),'<b>'+esc(c.club)+'</b><span>'+c.carry+' yd</span><small>'+gap(c.carry-d)+'</small>','Select '+c.club,club===c?'spMatch':'')).join('');
   el('.spBag').innerHTML='<label class="spClub"><span><small>'+(current().club?'Selected club':partial?'Partial shot':'Closest carry')+'</small><strong>'+name+' '+ico('down',15)+'</strong></span><span><b>'+club.carry+' yd</b><small>'+gap(club.carry-d)+'</small></span>'+
    '<select aria-label="Compare saved clubs"><option value="-1">Auto · closest carry</option>'+clubOptions+'</select></label>'+
    button('carry','Aim carry','Aim for selected carry','spSecondary')+
    '<div class="spChoices">'+compare+'</div><div class="spExplain">Tap to aim · Drag to pan · Pinch to zoom</div>';
   el('.spActions').innerHTML=button('place',placing?'Cancel':'Set ball')+button('center','Aim center','Aim at green center')+
    button('next',i+1<plan.legs.length?'Next shot →':m.onGreen?'Review plan':'Next shot →','','spPrimary');
   command('next').disabled=!d||placing;command('carry').disabled=!d||placing;command('center').disabled=placing;
  }
  function refresh(view){
   controls();
   if(view)frame(view);else draw()
  }
  function moveEnd(p){
   current().end=p;
   // Automatic selection follows the new distance. Keep an explicit club if
   // the golfer is comparing its carry against alternative targets.
   if(!current().locked)current().club=null
  }
  function put(p){
   remember();
   if(placing){
    if(plan.index)plan.legs[plan.index-1].end=p;
    else {plan.origin=p;plan.placed=true}
    placing=false;refresh('shot')
   }else{moveEnd(p);refresh()}
  }
  function choose(i){
   remember();const choice=clubs[i];
   current().club=choice?.club||null;current().locked=!!choice;refresh()
  }
  dialog.addEventListener('change',e=>{
   if(e.target.tagName==='SELECT')choose(Number(e.target.value))
  });
  dialog.addEventListener('click',e=>{
   const action=e.target.closest('button')?.dataset.sp;
   if(!action)return;
   if(action==='close'){dialog.close();return}
   if(action.startsWith('club')){choose(Number(action.slice(4)));return}
   if(action==='expand'){
    const expanded=dialog.classList.toggle('spBig');
    command('expand').setAttribute('aria-label',expanded?'Show shot details':'Expand map');
    command('expand').innerHTML=expanded?'Details':expandIcon;
    return
   }
   if(action==='in'||action==='out'){
    const pos=xy(current().end),focus=pos[0]>0&&pos[0]<w&&pos[1]>0&&pos[1]<h?pos:[w/2,h/2];
    changeZoom(action==='in'?1.55:1/1.55,focus);return
   }
   if(['shot','hole','green','target'].includes(action)){frame(action);return}
   if(action==='place'){
    placing=!placing;
    if(placing){frame('shot');changeZoom(2,[w/2,h/2],origin(plan.index))}
    else frame('shot');
    controls();return
   }
   placing=false;review=false;
   if(action==='undo'){
    if(saved.undo.length)plan=saved.data=JSON.parse(saved.undo.pop())
   }else if(action==='reset'){
    remember();plan=saved.data=start()
   }else if(action.startsWith('pick'))plan.index=Number(action.slice(4));
   else if(action==='next'){
    if(plan.index+1<plan.legs.length)plan.index++;
    else if(leg().m.onGreen)review=true;
    else{
     remember();const p=current().end;
     plan.index++;plan.legs.push({end:suggest(p,plan.index),club:null})
    }
   }else if(action==='center'){
    remember();moveEnd(green)
   }else if(action==='carry'){
    remember();const {a,b,club}=leg(),v=sub(b,a);
    if(len(v)>0)current().end=plus(a,mul(v,club.carry/k/len(v)))
   }
   refresh(review?'hole':'shot')
  });
  // Treat pointer motion and taps separately. A pinch never posts a target
  // when one finger lifts. Rebase the gesture every time the touch count changes.
  const fingers=new Map();
  const cursor=e=>{const r=map.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  let gesture;
  function begin(single){
   const [a,b]=fingers.values();
   if(!a){gesture=null;return}
   gesture=b?{anchor:local(mid(a,b)),distance:Math.max(1,len(sub(b,a))),scale:camera.scale}:
    {first:a,anchor:local(a),tap:single,drag:single&&!placing&&!review&&len(sub(a,xy(current().end)))<22};
  }
  map.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   map.setPointerCapture(e.pointerId);fingers.set(e.pointerId,cursor(e));begin(fingers.size===1)
  });
  map.addEventListener('pointermove',e=>{
   if(!fingers.has(e.pointerId))return;
   const point=cursor(e);fingers.set(e.pointerId,point);
   const [a,b]=fingers.values();
   if(b){changeZoom(gesture.scale*len(sub(a,b))/gesture.distance/camera.scale,mid(a,b),gesture.anchor);return}
   if(gesture.tap&&len(sub(point,gesture.first))<5)return;
   if(gesture.drag){
    if(gesture.tap)remember();
    moveEnd(local([clamp(point[0],0,w),clamp(point[1],0,h)]));draw()
   }else changeZoom(1,point,gesture.anchor);
   gesture.tap=false
  });
  function end(e){
   if(!fingers.has(e.pointerId))return;
   if(gesture.tap&&e.type==='pointerup'&&!review&&len(sub(cursor(e),gesture.first))<6)put(local(cursor(e)));
   else if(gesture.drag)controls();
   fingers.delete(e.pointerId);begin(false)
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])map.addEventListener(event,end);
  map.addEventListener('wheel',e=>{e.preventDefault();changeZoom(Math.exp(clamp(-e.deltaY*.003,-.5,.5)),cursor(e))},{passive:false});
  const expandIcon=command('expand').innerHTML;
  dialog.showModal();refresh('shot');
  const observer=new ResizeObserver(()=>{
   const old=[w,h];bounds();
   if(Math.abs(w-old[0])+Math.abs(h-old[1])>1){
    if(mode==='free')changeZoom(1,[w/2,h/2],local(mul(old,.5)));
    else frame(mode)
   }
  });
  observer.observe(map);
  dialog.addEventListener('close',()=>{observer.disconnect();dialog.remove()},{once:true})
 }
 return {open}
})();
