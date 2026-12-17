// Session-only shot records. The engine still owns score, penalties and retry.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),R=Math.round;
 const records=new WeakMap();
 const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
 // Height is relative to the ground under the ball. On each segment of
 // the sampled terrain the highest point is an endpoint or the vertex.
 function peakHeight(a){
   if(!a.apex||a.profile?.length!==17)return a.apex||0;
   let peak=0;
   const z=a.profile;
   for(let i=0;i<16;i++){
     const slope=z[16]-z[0]-16*(z[i+1]-z[i]);
     const t=Math.max(i/16,Math.min((i+1)/16,.5+slope/(8*a.apex)));
     peak=Math.max(peak,fly(a,t)[1]);
   }
   return peak;
 }
 function keep(game,a,power,detail){
   if(!records.has(game))records.set(game,new Map());
   records.get(game).set(game.lastShot.strokes+1,{a,detail,power});
 }
 const feet=n=>n<1/3?R(n*36)+' in':(n*3).toFixed(1)+' ft';
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const stat=(label,value)=>'<span><small>'+label+'</small><strong>'+value+'</strong></span>';
 function summary(game,practice){
   const s=game.s,stats=$('holeStats'),last=s.shots.at(-1);
   if(practice){
     stats.innerHTML=stat('Start',feet(s.shots[0]?.toPin||0))+stat('Putts',s.putts)+stat('Finish',s.holed?'In cup':feet(game.left()))+stat('Result',s.holed?'Made':'Miss');
   }else{
     stats.innerHTML=stat('Hole',game.hole.n)+stat('Par',game.hole.par)+stat('Strokes',s.strokes)+stat('Putts',s.putts)
   }
   $('holeReview').textContent=last?.kind==='gimme'?'Shot review · Tap-in included':'Shot review';
 }
 function diagram(game,i){
   const shots=game.s.shots,lines=records.get(game),pin=game.hole.pin;
   const routes=shots.map((s,j)=>{
     const a=lines?.get(s.number)?.a;
     if(!a)return [game.s.history[j]||pin,pin];
     if(a.putt)return a.path;
     const pts=Array.from({length:25},(_,k)=>{
       const t=k/24,c=a.curve*t*(t-1);
       return a.land.map((v,n)=>a.b[n]+(v-a.b[n])*t+c*a.rgt[n])
     });
     if(a.kick)pts.push(a.kick);
     else if(a.rollBend)for(let j=1;j<10;j++)pts.push(fly(a,1+j/30)[0]);
     return [...pts,a.end]
   });
   if(!routes.length)return '';
   const origin=routes[0][0],dx=pin[0]-origin[0],dy=pin[1]-origin[1],len=Math.hypot(dx,dy)||1;
   const local=p=>[((p[0]-origin[0])*dx+(p[1]-origin[1])*dy)/len,((p[0]-origin[0])*dy-(p[1]-origin[1])*dx)/len];
   const marks=[...routes.flat(),pin].map(local),xs=marks.map(p=>p[0]),ys=marks.map(p=>p[1]);
   const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
   const scale=Math.min(310/Math.max(.01,xmax-xmin),92/Math.max(.01,ymax-ymin));
   function xy(p){const [x,y]=local(p);return [180+(x-(xmin+xmax)/2)*scale,80+(y-(ymin+ymax)/2)*scale]}
   const path=points=>'M'+points.map(p=>xy(p).join(',')).join(' L');
   const [gx,gy]=xy(pin);
   const route=(pts,selected)=>{
     const color=selected?'#ffe09b':'#c6e1cf',w=selected?4:2;
     const [x,y]=xy(pts[0]);
     return '<path d="'+path(pts)+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>'+
       '<circle cx="'+x+'" cy="'+y+'" r="'+(selected?6:4)+'" fill="'+color+'" stroke="#0b2d24" stroke-width="2"/>'
   };
   return '<svg class="srMap" viewBox="0 0 360 151" role="img" aria-label="Simulated shot paths from start to flag. Selected stroke in gold.">'+
     '<path d="'+path([origin,pin])+'" stroke="#bde4d24d" stroke-dasharray="4 6" stroke-width="2"/>'+
     '<circle cx="'+gx+'" cy="'+gy+'" r="16" fill="#78cd8a50"/>'+
     routes.map((a,j)=>i===j?'':route(a,false)).join('')+route(routes[i],true)+
     '<path stroke="white" stroke-width="2" d="M'+gx+' '+gy+'v-28"/><path fill="#ff8c60" d="M'+gx+' '+(gy-28)+'l16 5 -16 5Z"/>'+
     '<circle cx="'+gx+'" cy="'+gy+'" r="3" fill="#07241f" stroke="white"/></svg>'
 }
 function review(game,show){
   const s=game.s,notes=records.get(game);
   if(!s.shots.length)return;
   const buttons=s.shots.map((row,i)=>{
     const putt=row.kind!=='shot',shot=notes?.get(row.number)?.a;
     const label=row.kind==='gimme'?'Tap-in':putt?'Putt':esc(row.club);
     const value=putt?feet(row.distance):R(row.carry)+' yd carry';
     const result=row.penalty?'Penalty +'+row.penalty:row.holed?'Holed':row.lip?'Lip out':esc(shot?game.lieName(shot.end,shot.lie):row.lie||'');
     return '<button data-review-shot="'+i+'"><b>'+row.number+'</b><span>'+label+'</span><span>'+value+'</span><small>'+result+'</small></button>'
   }).join('');
   show('Hole '+game.hole.n+' · Shot review',
     '<div class="eyebrow">'+s.strokes+' strokes · '+s.putts+' putts · '+s.penalties+' penalties</div>'+
     '<div id="srFlight"></div><div id="srNote" aria-live="polite"></div><div id="srList">'+buttons+'</div>'+
     '<p>Tap a shot to trace it. Penalties count toward your score. The map shows simulated travel and excludes drops.</p>');
   function inspect(i){
     const row=s.shots[i],item=notes?.get(row.number),a=item?.a;
     $('srFlight').innerHTML=diagram(game,i);
     let msg='Tap-in from '+feet(row.distance);
     if(a){
       const left=dist(a.end,game.hole.pin);
       msg=(a.putt?'Started '+feet(row.toPin)+' away':R(peakHeight(a)*3)+' ft peak · '+(a.checkBack?feet(a.checkBack)+' back':a.roll>0&&a.roll<3?feet(a.roll)+' roll':R(a.roll)+' yd roll'))+
         (a.penalty?' · '+esc(a.lie):a.holed?' · Holed':' · '+(left<12?feet(left):R(left)+' yd')+' left');
       msg+='<br>'+esc(item.detail)
     }
     $('srNote').innerHTML=msg;
     $('srList').querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
   }
   $('srList').onclick=e=>{const b=e.target.closest('[data-review-shot]');if(b){inspect(+b.dataset.reviewShot);$('srFlight').scrollIntoView({block:'nearest'})}};
   inspect(Math.max(0,s.shots.length-(s.shots.at(-1)?.kind==='gimme'?2:1)))
 }
 let active;
 function meter(v,f,height){
   const a=v.a;
   if(active!==v){
     active=v;
     const ys=Array.from({length:65},(_,i)=>{
       const k=i/64;
       return a.putt?0:Math.max(0,fly(a,k)[1])
     }),peak=peakHeight(a);
     const d='M'+ys.map((y,i)=>(4+142*i/64).toFixed(1)+','+(31-25*y/Math.max(1,peak)).toFixed(1)).join(' L');
     $('airProfile').innerHTML='<svg viewBox="0 0 150 38" preserveAspectRatio="none" aria-hidden="true"><path d="M4,31 H146" stroke="#ffffff42" stroke-dasharray="3 3"/>'+
       '<path d="'+d+' L146,31 H4Z" fill="#ffcf731f"/><path d="'+d+'" fill="none" stroke="#ffcf73" stroke-width="2"/><circle id="airBall" r="3.5" fill="white"/></svg>'+
       '<span>'+(a.putt?'Pace <b>'+R(v.force*100)+'%</b>':'Peak <b>'+R(peak*3)+' ft</b>')+'</span>';
     $('airProfile').dataset.peak=peak
   }
   const dot=$('airBall');
   dot.setAttribute('cx',4+Math.min(1,f)*142);
   dot.setAttribute('cy',31-25*Math.min(1,height/Math.max(1,+$('airProfile').dataset.peak)))
 }
 window.LinksReview={keep,summary,review,meter,peakHeight}
})();
