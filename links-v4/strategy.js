// Compare the same 100 contact draws for three clubs with the live flight model.
// No draw touches the gameplay random stream, current state, retry or career.
(()=>{
 'use strict';
 const {round,min,max,abs,sin,cos,hypot,PI}=Math;
 const N=100, colors=['#ffce63','#73edff','#ffb8f2'];
 const surfaces={fairway:'#72a75c',water:'#287094',green:'#9ac967',bunker:'#e0c18a',tee:'#729d54',wood:'#234632'};
 const contacts={SOLID:'Solid',PURED:'Pured',STRUCK:'Mishit'};
 const penalty=lie=>lie==='water'||lie==='ob';
 const clamp=(n,a,b)=>max(a,min(b,n));
 function random(seed){
   return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)+.5)/4294967296
 }
 function initial(game){
   const bag=game.bag.slice().sort((a,b)=>b.carry-a.carry);
   const here=bag.findIndex(c=>c.id===game.s.club.id),idx=clamp(here-1,0,bag.length-3);
   return bag.slice(idx,idx+3).map(c=>c.id)
 }
 function rotate(game,angle){
   const [x,y]=game.s.ball,[a,b]=game.s.lineAim,rad=angle*PI/180;
   return [x+(a-x)*cos(rad)+(b-y)*sin(rad),y+(b-y)*cos(rad)-(a-x)*sin(rad)]
 }
 function sample(game,id,power,aim,grade){
   const g=Object.assign(Object.create(game),{s:{...game.s}});
   if(!g.club(id)||!g.aim(aim))throw Error('Choose an available club and aim line.');
   // Reuse the same standardized draws across clubs and aim changes.
   const r=random(88271),center=g.preview(power),dots=[];
   const counts={fairway:0,green:0,sand:0,penalty:0,other:0};
   for(let i=0;i<N;i++){
     const f=g._flight(power,0,grade,0,r);
     const lie=f.lie;
     counts[penalty(lie)?'penalty':lie==='bunker'?'sand':lie==='green'||lie==='fairway'?lie:'other']++;
     dots.push(f.end)
   }
   const pin=g.hole.pin;
   return {id,center,dots,carry:round(center.carry),left:penalty(center.lie)?null:round(hypot(pin[0]-center.end[0],pin[1]-center.end[1])),counts}
 }
 function projection(game,series,whole,w,h){
   const b=game.s.ball,goal=game.hole.pin,line=game.s.lineAim;
   const angle=Math.atan2(line[0]-b[0],line[1]-b[1]);
   const right=cos(angle),up=sin(angle);
   function plane(p){
     const x=p[0]-b[0],y=p[1]-b[1],u=x*right-y*up,v=x*up+y*right;
     // Keep the shot moving left to right, with right misses below the line.
     return [v,u]
   }
   const focus=series.flatMap(s=>[s.center.land,s.center.end,...s.dots]);
   if(whole)focus.push(b,game.hole.tee,goal,...game.hole.path);
   else if(series.some(s=>hypot(s.center.end[0]-goal[0],s.center.end[1]-goal[1])<=35))focus.push(goal);
   let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity;
   for(const p of focus){
     const [x,y]=plane(p);
     xmin=min(x,xmin);xmax=max(x,xmax);ymin=min(y,ymin);ymax=max(y,ymax)
   }
   // Recenter after steering, so the selected landing area stays legible
   // even on a long drive with a substantial change of direction.
   const k=min((w-52)/max(xmax-xmin,38),(h-48)/max(34,ymax-ymin));
   const origin=w/2-(xmax+xmin)*.5*k,baseline=h/2-(ymax+ymin)*.5*k;
   const xy=p=>{const [x,y]=plane(p);return [origin+k*x,baseline+k*y]};
   return {k,xy,origin}
 }
 // Stylized top-down yardage book, in the same local yard grid as the shot.
 function plot(canvas,game,series,whole,aim){
   const w=canvas.clientWidth||340,h=canvas.clientHeight||194;
   const dpi=clamp(window.devicePixelRatio||1,1,2);
   canvas.width=round(w*dpi);canvas.height=round(h*dpi);
   const c=canvas.getContext('2d'),{xy,k,origin}=projection(game,series,whole,w,h);
   c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   const grad=(x,y,a,b)=>{const q=c.createLinearGradient(0,0,x,y);q.addColorStop(0,a);q.addColorStop(1,b);return q};
   const circle=([x,y],r,col,border,size=1.5)=>{
     c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=col;c.fill();
     if(border){c.strokeStyle=border;c.lineWidth=size;c.stroke()}
   };
   const path=(pts,col,width,dash=[])=>{
     c.beginPath();for(const p of pts)c.lineTo(...p);
     c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])
   };
   c.fillStyle=grad(w,h,'#386742','#274936');c.fillRect(0,0,w,h);
   const water=grad(w,h,'#2a6886','#3893aa');
   const r=random(11);
   for(let j=0;j<550;j++)circle([r()*w,r()*h],r()+.2,'#e9ffd618');
   for(const f of game.course.feats){
     if(!surfaces[f.kind])continue;
     const [l,t,a,d]=f.bb,span=k*hypot(a-l,d-t)*.5,[x,y]=xy([(l+a)*.5,(t+d)*.5]);
     if(x+span<0||y+span<0||x-span>w||y-span>h)continue;
     c.save();c.beginPath();
     for(let i=0;i<f.pts.length;i+=2)c.lineTo(...xy([f.pts[i],f.pts[i+1]]));
     c.closePath();
     const river=f.kind==='water';
     c.fillStyle=river?water:surfaces[f.kind];c.fill('evenodd');
     c.lineWidth=f.drawn?1.4:1;
     c.strokeStyle=f.drawn?'#fcffcfda':'#16362796';
     if(f.drawn)c.setLineDash([4,4]);c.stroke();c.setLineDash([]);
     if(f.kind==='fairway'||river){
       c.clip('evenodd');
       if(river){
         for(let i=0;i<105;i++){
           const x=r()*w,y=r()*h;
           path([[x,y],[x+2+r()*10,y]],'#bcf2ff33',.8)
         }
       }else{
         c.fillStyle='#e5ffc91e';const cut=clamp(k*6,6,25);
         for(let i=0;i<w+h;i+=cut*2){
           c.beginPath();c.moveTo(i,0);c.lineTo(i+cut,0);c.lineTo(i+cut-h,h);c.lineTo(i-h,h);c.fill()
         }
       }
     }
     c.restore()
   }
   // Show the simulated crowns that can catch a miss in this game.
   const {grid:G}=game.course;
   const [bx,by]=game.s.ball,[lx,ly]=game.s.lineAim,a=Math.atan2(lx-bx,ly-by);
   const center=(w/2-origin)/k,cross=(h/2-xy(game.s.ball)[1])/k;
   const cx=bx+center*sin(a)+cross*cos(a),cy=by+center*cos(a)-cross*sin(a),span=hypot(w,h)/k*.5+10;
   function ix(x){return Math.floor((x-G.x0)/G.cell)}
   function iy(y){return Math.floor((y-G.y0)/G.cell)}
   for(let i=ix(cx-span);i<=ix(cx+span);i++)for(let j=iy(cy-span);j<=iy(cy+span);j++){
     for(const t of G.cells.get(i+','+j)||[]){
       const [x,y]=xy(t.p),rad=clamp(t.r*k,1.3,40);
       if(x< -rad||x>w+rad||y< -rad||y>h+rad)continue;
       circle([x+.18*rad,y+.22*rad],rad,'#0e2e2182');
       circle([x,y],rad*.92,'#2b5634');circle([x-rad*.18,y-rad*.22],rad*.65,'#53823e')
     }
   }
   const ball=xy(game.s.ball),flag=xy(game.hole.pin),to=xy(aim);
   const v=Math.atan2(to[1]-ball[1],to[0]-ball[0]),far=hypot(w,h)+hypot(...ball);
   path([ball,[ball[0]+cos(v)*far,ball[1]+sin(v)*far]],'#f8ffea88',1,[2,5]);
   c.lineCap='round';
   for(const [j,s] of series.entries()){
     const color=colors[j],f=s.center;
     const pts=Array.from({length:25},(_,i)=>{
       const t=i/24,turn=f.curve*t*(t-1);
       return xy([f.b[0]+(f.land[0]-f.b[0])*t+f.rgt[0]*turn,f.b[1]+(f.land[1]-f.b[1])*t+f.rgt[1]*turn])
     });
     path(pts,'#092b2769',3.4);path(pts,color,1.6);
     path([xy(f.land),xy(f.end)],color,1.6,[3,4]);
   }
   // Dots are post-roll game outcomes. Keep a dark keyline on bright greens.
   c.globalAlpha=whole?.6:.71;
   for(let i=0;i<N;i++)for(const [j,s] of series.entries())
     circle(xy(s.dots[i]),whole?1.35:1.95,colors[j],'#0b222a',.6);
   c.globalAlpha=1;
   for(const [j,s] of series.entries()){
     const mark=xy(s.center.land);
     circle(mark,5.4,colors[j],'#173124',1.9);circle(mark,1.7,'#13241a')
   }
   if(ball[0]>=0&&ball[0]<w&&ball[1]>=0&&ball[1]<=h)circle(ball,4,'white','#0a302d',2);
   if(flag[0]>=0&&flag[0]<w&&flag[1]>=0&&flag[1]<=h){
     const [x,y]=flag;circle(flag,3,'#122a21');
     path([flag,[x,y-20]],'#fff',1.6);
     c.beginPath();c.moveTo(x,y-20);c.lineTo(x+13,y-16);c.lineTo(x,y-12);c.fillStyle='#ff5137';c.fill()
   }
   const unit=[1,2,5,10,20,25,50,100,200].filter(t=>t*k<58).at(-1)||1;
   c.font='bold 11px DM, sans-serif';c.textBaseline='middle';
   const end=16+k*unit;
   c.fillStyle='#032422cd';c.beginPath();c.roundRect(7,h-27,end+45,21,8);c.fill();
   path([[16,h-20],[16,h-14],[end,h-14],[end,h-20]],'#fcf8e8',1.25);
   c.fillStyle='#fff';c.fillText(unit+' yd',end+6,h-16)
 }
 function open({game,show,power=1,aim,clubId,mode,apply}){
   if(game.s.done||game.s.club.putter||game.bag.length<3)return;
   const g=Object.assign(Object.create(game),{s:{...game.s}});
   if(clubId)g.club(clubId);
   if(aim)g.aim(aim);
   power=clamp(Number.isFinite(power)?power:1,.15,1.1);
   const ids=initial(g),options=g.bag.map(c=>'<option value="'+c.id+'">'+c.id+'</option>').join('');
   let grade='SOLID',angle=0,whole=false;
   const $=id=>document.getElementById('sc-'+id);
   const each=fn=>ids.map((id,i)=>fn(i,id)).join('');
   const row=(label,key)=>'<tr><th scope="row">'+label+'</th>'+each(i=>'<td id="sc-'+key+i+'"></td>')+'</tr>';
   const note=mode==='trace'?' Draw reads power and shape from your gesture.':'';
   const conditions=[g.s.lie,g.s.wind.mph+' mph',g.s.weather?.ground].filter(Boolean).join(' · ');
   show('Compare clubs',
     '<div id="sc-plan"><div class="sc-left">'+
     '<div class="sc-sub"><b>'+g.course.name+' · '+g.hole.n+'</b><span>'+round(g.left())+' yd to pin</span></div>'+
     '<div class="sc-frame"><canvas id="sc-plot" role="img" aria-label="Shot comparison map. Each dot shows one simulated finish."></canvas><button id="sc-zoom">Whole hole</button></div>'+
     '<div class="sc-knobs"><div><button id="sc-minus" aria-label="Aim one degree left">−</button><button id="sc-line" title="Reset aim">0°</button><button id="sc-plus" aria-label="Aim one degree right">+</button></div>'+
     '<label><input type="range" min="15" max="110" step="1" aria-label="Power for each club" id="sc-power" value="'+round(power*100)+'"><b id="sc-pct"></b></label></div></div>'+
     '<div class="sc-right"><div class="sc-sub"><b>100 sims per club</b>'+
     '<select id="sc-contact" aria-label="Contact for all simulated shots">'+Object.entries(contacts).map(([key,name])=>'<option value="'+key+'">'+name+' contact</option>').join('')+'</select></div>'+
     '<table><thead><tr><th scope="col">Club</th>'+each((i,id)=>'<th scope="col"><select id="sc-club'+i+'" aria-label="Club '+(i+1)+'" style="color:'+colors[i]+'">'+options+'</select></th>')+'</tr></thead>'+
     '<tbody>'+row('Carry','carry')+row('To pin','left')+row('Fairway','fairway')+row('Green','green')+row('Sand','sand')+row('Penalty','penalty')+'</tbody>'+
     '<tfoot><tr><th scope="row">Set shot</th>'+each(i=>'<td><button id="sc-use'+i+'" style="--sc-color:'+colors[i]+'"></button></td>')+'</tr></tfoot></table></div></div>'+
     '<div class="sc-notes"><b>Rings</b> mark first bounce. <b>Dots</b> show simulated finishes. Set shot keeps this line and power.'+note+
     '<div class="sc-conditions">Current lie and conditions · '+conditions+'</div>'+
     '<details><summary>How estimates work</summary>Carry and yards left use the game forecast before random spread. Drop means the forecast finishes in water or out of bounds. The percentages count simulated finishes after roll, using the same 100 draws, current lie, wind, terrain and shot shape. Contact changes spread with no added timing error. Penalty counts water and out of bounds. Rough and trees are omitted from the rows. Dashed course edges are simulated. These are game estimates only. Verify distances on the course.</details></div>');
   const panel=$('plan'),cv=$('plot');
   let series=[],line,scheduled=false;
   function draw(){
     if(!panel.isConnected)return;
     plot(cv,g,series,whole,line)
   }
   function refresh(){
     line=rotate(g,angle);
     series=ids.map(id=>sample(g,id,power,line,grade));
     $('line').textContent=angle?abs(angle)+'° '+(angle<0?'L':'R'):'Aim 0°';
     $('line').setAttribute('aria-label',$('line').textContent+' · reset aim');
     $('minus').disabled=angle<=-30;$('plus').disabled=angle>=30;
     $('pct').textContent=round(power*100)+'%';
     series.forEach((s,i)=>{
       $('club'+i).value=s.id;
       const use=$('use'+i);
       use.textContent=s.id;
       use.setAttribute('aria-label','Set shot with '+s.id);
       $('carry'+i).innerHTML=s.carry+'<small> yd</small>';
       $('left'+i).innerHTML=s.left==null?'Drop':s.left+'<small> yd</small>';
       for(const key of ['fairway','green','sand','penalty']){
         const value=s.counts[key],el=$(key+i);
         el.innerHTML=value+'%<span style="--value:'+value+'%;--sc-color:'+(key==='penalty'||key==='sand'?'#ff9c7e':'#78dfb4')+'"></span>';
       }
     });
     draw()
   }
   ids.forEach((_,i)=>{
     $('club'+i).onchange=e=>{
       const chosen=e.target.value,other=ids.indexOf(chosen);
       if(other>=0)ids[other]=ids[i];
       ids[i]=chosen;refresh()
     };
     $('use'+i).onclick=()=>apply(ids[i],power,rotate(g,angle))
   });
   $('contact').onchange=e=>{grade=e.target.value;refresh()};
   $('minus').onclick=()=>{angle=max(-30,angle-1);refresh()};
   $('plus').onclick=()=>{angle=min(30,angle+1);refresh()};
   $('line').onclick=()=>{angle=0;refresh()};
   $('zoom').onclick=()=>{whole=!whole;$('zoom').textContent=whole?'Landings':'Whole hole';draw()};
   $('power').oninput=e=>{
     power=Number(e.target.value)/100;
     $('pct').textContent=round(power*100)+'%';
     if(!scheduled){
       scheduled=true;
       requestAnimationFrame(()=>{scheduled=false;if(panel.isConnected)refresh()})
     }
   };
   refresh();
   // Redraw after folding or rotating. A new dialog replaces the entire panel.
   if(typeof ResizeObserver!=='undefined'){
     const obs=new ResizeObserver(()=>{
       if(!panel.isConnected||!cv.clientWidth){obs.disconnect();return}
       draw()
     });
     obs.observe(cv)
   }
 }
 window.Strategy={open,initial,sample,rotate,projection,plot};
})();
