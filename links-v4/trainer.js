/* Nine-ball putting ladder. A game object represents one simulated roll.
   All measurements come from the simulated path in local yards. */
(()=>{
 'use strict';
 const key='chqlinks:v4:ladder.1';
 const tags={none:'Untagged',press:'Forward press',neutral:'No press',claw:'Claw'};
 const strokes={tempo:'Tempo',trace:'Draw',pace:'Line & pace'};
 const lengths={10:'10 ft',15:'15 ft',20:'20 ft',short:'Shortened'};
 const steps=[10,15,20,10,15,20,10,15,20],sides=[0,2,4,3,5,7,6,1,2];
 const $=id=>document.getElementById('pt-'+id);
 const distance=r=>Math.hypot(r.x,r.y);
 const value=r=>r.made?3:distance(r)<=1+1e-8?2:distance(r)<=3+1e-8?1:0;
 const score=rows=>rows.reduce((n,r)=>n+value(r),0);
 const bucket=r=>Math.abs(r.start-r.target)<.01?String(r.target):'short';
 const valid=r=>r&&typeof r.made==='boolean'&&[r.x,r.y,r.start].every(v=>Number.isFinite(v)&&Math.abs(v)<1000)
   &&r.start>0&&steps.includes(r.target)&&Object.hasOwn(strokes,r.mode)&&Object.hasOwn(tags,r.tag);
 const validCard=card=>card&&Array.isArray(card.rows)&&card.rows.length>0&&card.rows.length<=steps.length
   &&card.rows.every(valid)&&Number.isSafeInteger(card.hole)&&typeof card.course==='string';
 const blank=()=>({log:[],best:null,latest:null});
 let local=true,db=blank(),run=null,ctx=null;
 const used=new WeakSet();
 try{
   const src=JSON.parse(localStorage.getItem(key));
   if(Array.isArray(src?.log))db.log=src.log.filter(valid).slice(-450);
   if(validCard(src?.latest))db.latest=src.latest;
   if(Number.isInteger(src?.best)&&src.best>=0&&src.best<=27)db.best=src.best;
 }catch{local=false}
 function store(){
   try{localStorage.setItem(key,JSON.stringify(db));local=true}catch{local=false}
 }
 const active=()=>!!run;
 const complete=()=>!!run&&run.rows.length===steps.length;
 const leave=()=>{run=ctx=null};
 const badge=()=>run?'Ladder '+(run.rows.length+(run.waiting?0:1))+'/9 · '+score(run.rows)+' pts':'';
 function start(tag,mode){
   const {game}=ctx;
   run={tag,mode,course:game.course.id,hole:game.hole.n,rows:[],waiting:false};
   ctx.begin(steps[0],sides[0],mode);
 }
 function next(){
   if(!run||!run.waiting)return;
   if(complete()){session();return}
   const i=run.rows.length;
   run.waiting=false;
   ctx.begin(steps[i],sides[i],run.mode);
 }
 function record(a,g,mode){
   if(!run||run.waiting||complete()||!a?.putt||!g.practiceGreen||used.has(g)||
     g.course.id!==run.course||g.hole.n!==run.hole||g.s.strokes!==1)return '';
   const [x,y]=g.hole.pin,dx=x-a.b[0],dy=y-a.b[1],d=Math.hypot(dx,dy);
   if(!(d>0))return '';
   // Rotate the finish into the player's view. Right and long are positive.
   const ex=a.holed?0:(a.end[0]-x)*3,ey=a.holed?0:(a.end[1]-y)*3;
   const row={x:(ex*dy-ey*dx)/d,y:(ex*dx+ey*dy)/d,made:!!a.holed,start:d*3,
      target:steps[run.rows.length],mode,tag:run.tag};
   if(!valid(row))return '';
   used.add(g);run.rows.push(row);run.waiting=true;run.mode=mode;
   // An attempt ends on the first roll, even if it reaches the fringe.
   // Preserve the real holed flag and leave, and never create a tap-in.
   g.s.done=true;g.s.phase='done';g.s.club=g.lastShot?.club?.putter?g.lastShot.club:{id:'PT',putter:true,carry:0};
   ctx.game=g;
   db.log.push(row);if(db.log.length>450)db.log.shift();
   db.latest={rows:run.rows.slice(),course:run.course,hole:run.hole};
   const pts=value(row),total=score(run.rows);
   if(complete())db.best=Math.max(db.best??0,total);
   store();
   return '+'+pts+' · '+total+'/27'+(complete()?' final':'');
 }
 function select(id,label,items,chosen){
   return '<label class="pt-label"><span>'+label+'</span><select id="pt-'+id+'">'+Object.entries(items).map(([code,name])=>
     '<option value="'+code+'"'+(code===chosen?' selected':'')+'>'+name+'</option>').join('')+'</select></label>';
 }
 function view(index,body){
   const nav=['Ladder','Session','Compare'].map((s,i)=>'<button id="pt-nav'+i+'" aria-pressed="'+(i===index)+'">'+s+'</button>').join('');
   ctx.show('Putting lab','<section class="pt"><nav>'+nav+'</nav>'+body+
     '<p class="pt-note">'+(local?'Simulated putts · Saved in this browser':'Simulated putts · Storage unavailable · This session only')+'</p></section>');
   [setup,session,compare].forEach((fn,i)=>$('nav'+i).onclick=fn);
 }
 const hero=(small,title,sub,art)=>'<div class="pt-hero"><div><small>'+small+'</small><strong>'+title+'</strong><span>'+sub+'</span></div>'+art+'</div>';
 const emblem='<svg viewBox="0 0 105 92" aria-hidden="true"><g fill="none" stroke="#e2fcbd" stroke-opacity=".44"><circle cx="48" cy="41" r="48"/><circle cx="48" cy="41" r="36"/><circle cx="48" cy="41" r="24"/><circle cx="48" cy="41" r="12"/></g><circle cx="48" cy="41" r="5.5" fill="#0a3027" stroke="#e0f9d6"/><path d="M91 98Q87 52 48 41" fill="none" stroke="#fffbd1" stroke-dasharray="3 3" stroke-width="1.6"/><circle cx="80" cy="64" r="5" fill="#16392e7d"/><circle cx="79" cy="62" r="5" fill="#fff"/><circle cx="54" cy="20" r="4" fill="#ffcc67"/><circle cx="30" cy="47" r="4" fill="#ffcc67"/></svg>';
 const rules='<div class="pt-rule"><span><b>+3</b> Holed</span><span><b>+2</b> ≤ 1 ft</span><span><b>+1</b> ≤ 3 ft</span></div>';
 function setup(){
   const tag=run?.tag||db.latest?.rows[0]?.tag||'none',mode=run?.mode||ctx.puttMode||'tempo';
   view(0,hero('Nine balls · Three angles each','10 / 15 / 20 ft',db.best===null?'One roll per ball · 27 points possible':'Personal best · '+db.best+' / 27 points',emblem)+
     '<div class="pt-filters">'+select('stroke','Stroke',strokes,mode)+select('grip','Grip tag',tags,tag)+'</div>'+
     '<button id="pt-start" class="gold">'+(run&&!complete()?'Restart ladder':'Start ladder')+'</button>'+rules+
     '<p>Play three sets on this green. Each set starts at 10 ft and works out to 20 ft. The game shortens a line only when space runs out.</p>'+
     '<p>Forward press and No press use a conventional grip. Claw means no press. Tags group your results. This game cannot measure a physical grip.</p>'+
     '<p class="pt-note">This replaces the current hole. Previous attempts stay in Compare.</p>');
   $('start').onclick=()=>start($('grip').value,$('stroke').value);
 }
 const feet=n=>Number.isFinite(n)?n.toFixed(1)+' ft':'—';
 function stats(rows){
   const misses=rows.filter(r=>!r.made),n=rows.length,m=misses.length;
   const total=misses.reduce((t,r)=>t+distance(r),0);
   return {n,made:n-m,misses,avg:m?total/m:null,leave:n?total/n:null,
     close:rows.filter(r=>distance(r)<=3+1e-8).length};
 }
 function cells(rows){
   const {n,made,avg,close,leave}=stats(rows);
   return '<div class="pt-stats">'+[['Made',made+' / '+n],['≤ 3 ft',close+' / '+n],['Avg miss',feet(avg)]].map(([k,v])=>
     '<div><b>'+v+'</b><small>'+k+'</small></div>').join('')+'</div>'+
     (n?'<p class="pt-note">Average leave '+feet(leave)+' across '+n+' rolls, counting makes as zero.</p>':'');
 }
 function plot(rows){
   const {misses}=stats(rows);
   if(!misses.length)return '<p>'+(rows.length?'Every putt dropped. No misses to plot.':'No attempts yet for this selection.')+'</p>';
   const count=fn=>misses.filter(fn).length;
   const dirs=[count(r=>r.x< -1/12),count(r=>r.x>1/12),count(r=>r.y>1/12),count(r=>r.y< -1/12)];
   const limit=Math.max(3,Math.ceil(Math.max(...misses.map(distance))));
   const px=75/limit;
   const points=misses.map((r,i)=>'<circle cx="'+(170+r.x*px).toFixed(2)+'" cy="'+(105-r.y*px).toFixed(2)+
     '" r="3.45" fill="'+['#fe9b78','#90ecc7','#ffce63'][value(r)]+'" stroke="#052d25" stroke-width=".7" opacity=".9"><title>Miss '+(i+1)+' · '+feet(distance(r))+'</title></circle>').join('');
   return '<div class="pt-map"><svg viewBox="0 0 340 210" role="img" aria-label="Miss plot with '+misses.length+' balls. '+dirs[0]+' left, '+dirs[1]+' right, '+dirs[2]+' long, '+dirs[3]+' short.">'+
     '<g stroke="#ffffff28" fill="none"><circle cx="170" cy="105" r="75"/><path d="M89 105H251M170 24V186" stroke-dasharray="3 3"/></g>'+
     '<circle cx="170" cy="105" r="'+3*px+'" fill="#66fbd716" stroke="#72d9b484"/>'+
     '<circle cx="170" cy="105" r="'+px+'" fill="#fbc04c20" stroke="#ffce6388"/>'+
     '<circle cx="170" cy="105" r="4.4" stroke="#fffde6" fill="#041d18"/>'+points+
     '<g text-anchor="middle" fill="#edf6eb" font-size="13" font-weight="700">'+
     ['Left '+dirs[0],'Right '+dirs[1],'Long '+dirs[2],'Short '+dirs[3]].map((v,i)=>'<text x="'+[45,295,170,170][i]+'" y="'+[110,110,17,202][i]+'">'+v+'</text>').join('')+
     '</g></svg><div><span>1 ft</span><span>3 ft</span><span>Farther</span><small>Scale ±'+limit+' ft</small></div></div>'+
     '<p class="pt-note">Looking toward the cup · '+misses.length+(misses.length===1?' miss':' misses')+'. Each axis counts offsets over 1 inch. A miss can be both short and left.</p>';
 }
 function table(rows,title,options,group){
   const lines=Object.entries(options).map(([k,label])=>{
     const {n,made,avg}=stats(rows.filter(r=>group(r)===k));
     if(!n)return '';
     return '<tr><th scope="row">'+label+'</th><td>'+n+'</td><td>'+made+'</td><td>'+feet(avg)+'</td></tr>';
   }).join('');
   if(!lines)return '';
   return '<table><thead><tr><th>'+title+'</th><th>Putts</th><th>Made</th><th>Avg miss</th></tr></thead><tbody>'+lines+'</tbody></table>';
 }
 function session(){
   const card=run||db.latest;
   if(!card){view(1,'<p>Start a ladder to see your score, leave distances and miss pattern here.</p><button id="pt-new" class="gold">Set up a ladder</button>');$('new').onclick=setup;return}
   const {rows}=card,n=rows.length,total=score(rows),full=n===9;
   const name=PACKS.find(p=>p.id===card.course)?.shortName||'Practice';
   const title=full?'Final score':run?'In progress':'Last session';
   const tag=card.rows[0]?.tag||run?.tag||'none';
   const row=steps.map((ft,i)=>'<div class="'+(i<n?'pt-p'+value(rows[i]):'')+'"><small>'+(i<n?Math.round(rows[i].start):ft)+'</small><b>'+(i<n?value(rows[i]):'·')+'</b></div>').join('');
   const action=run&&!full?(run.waiting?'Next putt':'Back to green'):'New nine on this green';
   view(1,hero(title+' · '+n+' of 9',total+' / 27 pts',name+' · Hole '+card.hole+' · '+tags[tag],emblem)+
     '<div class="pt-strip" aria-label="Distance in feet and points per attempt">'+row+'</div>'+
     '<button class="gold" id="pt-again">'+action+'</button>'+
     cells(rows)+plot(rows)+table(rows,'Start',lengths,bucket)+table(rows,'Stroke',strokes,r=>r.mode)+rules+
     '<p class="pt-note">The top row shows feet, rounded to the nearest foot. The bottom row shows points. Makes count within 3 ft. Average miss excludes makes.</p>');
   $('again').onclick=()=>{
     if(run&&!full){if(run.waiting)next();else document.getElementById('sheet').close()}
     else start(tag,rows.at(-1)?.mode||ctx.puttMode||'tempo')
   };
 }
 let filter;
 function compare(){
   const rows=db.log.filter(r=>(!filter.mode||r.mode===filter.mode)&&(!filter.tag||r.tag===filter.tag)&&(!filter.dist||bucket(r)===filter.dist));
   const all=(label,choices)=>({'':label,...choices});
   view(2,'<div class="pt-filters pt-three">'+select('dist','Start',all('Any',lengths),filter.dist)+
     select('mode','Stroke',all('Any',strokes),filter.mode)+select('tag','Grip',all('Any',tags),filter.tag)+'</div>'+
     cells(rows)+table(rows,'Grip tag',tags,r=>r.tag)+table(rows,'Stroke',strokes,r=>r.mode)+table(rows,'Start',lengths,bucket)+plot(rows)+
     '<p class="pt-note">Last '+db.log.length+' simulated ladder attempts across all greens, up to 450. Makes count within 3 ft. Average miss excludes makes. Line difficulty and game controls vary. These tags cannot establish real grip performance.</p>');
   for(const name of ['dist','mode','tag'])$(name).onchange=e=>{filter[name]=e.target.value;compare();$(name).focus?.()};
 }
 function open(options){
   ctx=options;filter={tag:'',mode:'',dist:''};
   if(run)session();else setup()
 }
 window.Trainer=Object.freeze({active,leave,badge,complete,open,next,record});
})();
