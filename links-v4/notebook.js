// Private, device-local shot plans. Each hole has a tee slot and a separate
// approach slot so a layup note cannot replace the player's opening strategy.
(()=>{
'use strict';
const prefix='chqlinks:v4:notebook.1.', $=k=>document.getElementById('nb-'+k);
const {hypot,abs,round,min,max,PI}=Math, finite=Number.isFinite;
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lies={tee:'Tee',fairway:'Fairway',green:'Green',water:'Water',bunker:'Sand',rough:'Rough',trees:'Trees',ob:'Out of bounds'};
const marks={green:'#b6df82',tee:'#8cb779',fairway:'#78aa69',water:'#479cbb',bunker:'#f3d49d',wood:'#214b39'};
const slotName=k=>k==='tee'?'Tee':'Approach';
const slotFor=g=>g.s.lie==='tee'?'tee':'next';
const key=(course,n,k)=>prefix+course+'.'+n+'.'+k;
const keyFor=(g,k)=>key(g.course.id,g.hole.n,k);
const between=(v,a,b)=>finite(v)&&v>=a&&v<=b;
const pair=v=>Array.isArray(v)&&v.length===2&&v.every(n=>between(n,-30000,30000));
const known=k=>typeof k==='string'&&Object.hasOwn(lies,k);
function valid(p){
 return !!p&&typeof p.note==='string'&&p.note.length<=350&&typeof p.clubId==='string'&&/^[a-zA-Z0-9°]{1,6}$/.test(p.clubId)
  &&[p.start,p.aim,p.land,p.end].every(pair)&&dist(p.start,p.aim)>.0001
  &&known(p.from)&&known(p.finish)&&known(p.landing)&&between(p.power,0,1.1)&&between(p.stock,1,450)
  &&Number.isInteger(p.shape)&&abs(p.shape)<=3&&[-1,0,1].includes(p.traj)
  &&between(p.mph,0,100)&&between(p.angle,-7,7)&&typeof p.ground==='string'&&p.ground.length<18
  &&between(p.curve,-200,200)&&between(p.carry,0,1000)&&between(p.leave,0,5000);
}
const memory=new Map();
let temporary=false;
function read(k){
 if(temporary)return memory.get(k);
 try{
  const raw=localStorage.getItem(k);
  if(!raw){memory.delete(k);return}
  let plan;
  try{plan=JSON.parse(raw)}catch{return}
  if(valid(plan)){memory.set(k,plan);return plan}
 }catch{temporary=true;return memory.get(k)}
}
function write(k,p){
 if(p)memory.set(k,p);else memory.delete(k);
 if(!temporary)try{
  if(p)localStorage.setItem(k,JSON.stringify(p));else localStorage.removeItem(k)
 }catch{temporary=true}
}
const slots=['tee','next'];
const has=g=>slots.some(k=>!!read(keyFor(g,k)));
const playable=g=>!g.s.done&&!g.s.club.putter&&!g.practiceGreen&&g.s.lie!=='green';
function capture(g,power){
 const s=g.s,p=g.preview(power);
 return {clubId:s.club.id,stock:s.club.carry,start:s.ball.slice(),from:s.lie,aim:s.lineAim.slice(),power,
  shape:s.shape,traj:s.traj,land:p.land.slice(),end:p.end.slice(),curve:p.curve,landing:p.lieLand,finish:p.lie,
  carry:p.carryW,leave:dist(p.end,g.hole.pin),mph:s.wind.mph,angle:s.wind.from,ground:s.weather?.ground||'Normal',note:''}
}
// A thumbnail of the local course geometry. Align the shot's original lie
// and flag along the horizontal axis, fitting both the bounce and the finish.
function map(g,p){
 const b=p.start,t=g.hole.pin,len=dist(t,b)||1,ux=(t[0]-b[0])/len,uy=(t[1]-b[1])/len;
 const xy=([x,y])=>[(x-b[0])*ux+(y-b[1])*uy,(x-b[0])*uy-(y-b[1])*ux];
 // Extend the target bearing to the planned carry. The separation between
 // this crosshair and first bounce reveals simulated wind and shot shape.
 const reach=p.carry/(dist(b,p.aim)||1);
 const aim=b.map((v,j)=>v+(p.aim[j]-v)*reach);
 const corners=[b,t,p.land,p.end,aim].map(xy);
 const xs=corners.map(v=>v[0]),ys=corners.map(v=>v[1]),x0=min(...xs),x1=max(...xs),y0=min(...ys),y1=max(...ys);
 const z=min(4.6,328/max(x1-x0,1),84/max(y1-y0,1));
 function loc(v){
  const [x,y]=xy(v);
  return [round((180+(x-(x0+x1)*.5)*z)*10)/10,round((72+(y-(y0+y1)*.5)*z)*10)/10]
 }
 let out='<svg viewBox="0 0 360 136" class="nb-map" aria-hidden="true">';
 let modeled=false;
 for(const f of g.course.feats){
  if(!Object.hasOwn(marks,f.kind))continue;
  const pts=[];
  for(let i=0;i<f.pts.length;i+=2)pts.push(loc([f.pts[i],f.pts[i+1]]));
  if(pts.every(([x])=>x<0)||pts.every(([x])=>x>360)||pts.every(([,y])=>y<0)||pts.every(([,y])=>y>136))continue;
  modeled||=!!f.drawn;
  out+='<polygon points="'+pts.join(' ')+'" fill="'+marks[f.kind]+'" '+(f.drawn?'stroke="#f4f7c3" stroke-dasharray="3 3" fill-opacity=".7"':'stroke="#143125" stroke-opacity=".36"')+'/>';
 }
 const [sx,sy]=loc(b),[ex,ey]=loc(p.end),[fx,fy]=loc(t),[ax,ay]=loc(p.land);
 const d=dist(p.aim,b)||1,rx=(p.aim[1]-b[1])/d,ry=(b[0]-p.aim[0])/d;
 const control=loc([(b[0]+p.land[0]-rx*p.curve)/2,(b[1]+p.land[1]-ry*p.curve)/2]);
 const path='M'+sx+' '+sy+'Q'+control.join(' ')+' '+ax+' '+ay;
 const [tx,ty]=loc(aim),showAim=hypot(tx-ax,ty-ay)>7;
 if(showAim)out+='<path d="M'+sx+' '+sy+'L'+tx+' '+ty+'" stroke="#c2ffff" stroke-width="1.6" stroke-dasharray="4 3"/>'+
  '<path d="M'+(tx-5)+' '+ty+'h10m-5-5v10" stroke="#173427" stroke-width="3.2"/><path d="M'+(tx-5)+' '+ty+'h10m-5-5v10" stroke="#beffff" stroke-width="1.6"/>';
 out+='<path d="M'+ex+' '+ey+'L'+fx+' '+fy+'" stroke="white" stroke-width="1.45" stroke-dasharray="2 4" opacity=".8"/>'+
  '<path d="'+path+'" stroke="#18382d" fill="none" stroke-width="4"/><path d="'+path+'" stroke="#fffbe7" fill="none" stroke-width="2"/>'+
  '<path d="M'+ax+' '+ay+'L'+ex+' '+ey+'" stroke="#ffcf5c" stroke-width="3"/>'+
  '<circle cx="'+sx+'" cy="'+sy+'" r="4" fill="#133e30" stroke="white" stroke-width="2"/>'+
  '<circle cx="'+ax+'" cy="'+ay+'" r="4.8" fill="white" stroke="#0c3326" stroke-width="1.8"/>'+
  '<circle cx="'+ex+'" cy="'+ey+'" r="3.8" fill="#ffcd61" stroke="#14382a" stroke-width="1.6"/>'+
  '<g transform="translate('+fx+' '+fy+')"><path stroke="#112f24" stroke-width="3" d="M0 0V-22"/><path stroke="white" stroke-width="1.5" d="M0 0V-22"/><path d="M1 -22l12 4-12 4Z" fill="#ff673c"/></g>';
 const yards=z<1.4?50:z<2.5?25:10;
 out+='<rect x="5" y="111" width="'+(yards*z+50)+'" height="20" rx="6" fill="#0b3027d9"/><path d="M12 117v6h'+(yards*z)+'v-6" fill="none" stroke="white" stroke-width="1.4"/><text x="'+(yards*z+17)+'" y="125" font-size="11" font-family="DM,sans-serif" fill="white">'+yards+' yd</text></svg>';
 return out+'<div class="nb-legend">'+(showAim?'<i>+ Aim</i>':'')+'<span>● Landing</span><span>● Finish</span><span>'+(modeled?'Dashed edges simulated':'Map estimate')+'</span></div>';
}
function summary(g,p){
 const dir=['N','NE','E','SE','S','SW','W','NW'][(round(p.angle*4/PI)+16)%8];
 const wind=p.mph?p.mph+' mph from '+dir:'Calm';
 const shape=p.shape>0?'Fade':p.shape<0?'Draw':'Straight';
 const hazard=p.finish==='ob'||p.finish==='water';
 return '<div class="nb-meta"><b>'+escapeText(p.clubId)+' · '+round(p.power*100)+'%</b><span>'+shape+' · '+['Low','Stock','High'][p.traj+1]+'</span><span>'+lies[p.from]+' lie</span></div>'+
  map(g,p)+
  '<div class="nb-values"><div><small>Carry</small><strong>'+round(p.carry)+' yd</strong></div><div><small>Finish</small><strong'+(hazard?' class="nb-alert"':'')+'>'+lies[p.finish]+'</strong></div><div><small>'+(hazard?'To pin':'Left in')+'</small><strong>'+round(p.leave)+' yd</strong></div></div>'+
  '<small class="nb-wind">Simulated · '+wind+' · '+escapeText(p.ground)+' turf'+(hazard?' · Before penalty drop':'')+'</small>';
}
function compare(g,p){
 if(!playable(g)||p.from!==g.s.lie||dist(p.start,g.s.ball)>.02)return {reason:'Use this line from the original lie only.'};
 const club=g.bag.find(c=>c.id===p.clubId);
 if(!club)return {reason:'This club is outside your current bag.'};
 const clone=Object.create(g);
 clone.s={...g.s,club,shape:p.shape,traj:p.traj};
 clone.aim(p.aim);
 const next=capture(clone,p.power);
 const changed=p.mph!==next.mph||p.ground!==next.ground||(p.mph&&abs(p.angle-next.angle)>.001)||abs(p.stock-next.stock)>.001||dist(p.end,next.end)>.1;
 return changed?{warning:'Conditions or bag changed. This line now projects '+round(next.carry)+' yd carry, finishing in '+lies[next.finish].toLowerCase()+' with '+round(next.leave)+' yd to the pin.'}:{}
}
function open({game,show,power=1,mode,apply,visit}){
 const local=game.course.id,num=game.hole.n,idx=PACKS.findIndex(c=>c.id===local);
 const current=playable(game)?capture(game,power):null;
 const drafts=new Map(),ready=slotFor(game);
 let courseIdx=idx;
 const count=()=>PACKS.reduce((total,c)=>total+c.holes.filter(h=>slots.some(k=>read(key(c.id,h.n,k)))).length,0);
 function render(tab,body){
  const n=count();
  show('Hole notebook','<section class="nb"><nav><button id="nb-now" class="'+(tab===0?'selected':'')+'">This hole</button><button id="nb-all" class="'+(tab===1?'selected':'')+'">Saved · '+n+'</button></nav>'+
    (temporary?'<div class="nb-alert" role="status">Storage unavailable. Changes last until this page closes.</div>':'')+body+
    '<small class="nb-foot">Private to this browser. Yardages are map estimates. Wind, ground and shot results are simulated. Verify distances on the course.</small></section>');
  $('now').onclick=()=>here();
  $('all').onclick=library;
 }
 function heading(g){
  return '<div class="nb-title"><strong>'+escapeText(g.course.name)+' · '+g.hole.n+'</strong><small>Par '+g.hole.par+'</small></div>'
 }
 function editor(label){
  return '<textarea id="nb-note" rows="2" maxlength="350" placeholder="Aim point, miss to avoid, backup club…" aria-label="Hole plan notes" spellcheck="true"></textarea>'+
         '<button class="gold" id="nb-write">'+label+'</button>'
 }
 function wire(p,id,onSave,draftKey=id){
  const area=$('note');
  area.value=drafts.get(draftKey)??p.note;
  area.oninput=()=>drafts.set(draftKey,area.value);
  $('write').onclick=()=>{
   const updated={...p,note:area.value.slice(0,350).trim()};
   if(!valid(updated))return;
   write(id,updated);drafts.delete(draftKey);onSave()
  };
 }
 function here(k,msg=''){
  const available=slots.filter(s=>read(keyFor(game,s)));
  if(k===undefined)k=available.includes(ready)?ready:current?'draft':available[0];
  let bar=heading(game);
  if((available.length&&current)||available.length>1){
   const names=[...(current?['draft']:[]),...available];
   bar+='<div class="nb-tabs">'+names.map(s=>'<button id="nb-tab-'+s+'" class="'+(s===k?'selected':'')+'">'+(s==='draft'?'Current shot':slotName(s))+'</button>').join('')+'</div>';
  }
  if(msg)bar+='<div class="nb-status" role="status">'+msg+'</div>';
  if(k==='draft'&&current){
   const id=keyFor(game,ready),existing=read(id);
   const draft={...current,note:existing?.note||''};
   render(0,bar+summary(game,draft)+editor(existing?'Replace saved '+slotName(ready).toLowerCase()+' plan':'Save '+slotName(ready).toLowerCase()+' plan')+
     (mode==='trace'?'<small>Draw sets the final power and shape from your gesture.</small>':''));
   wire(draft,id,()=>here(ready,'Plan saved'),'new-'+id);
  }else if(k){
   detail(game,k,false,bar)
  }else render(0,bar+'<p>Set up a full shot to save a line. Your previous plans are in Saved.</p>');
  for(const s of ['draft',...available])if($('tab-'+s))$('tab-'+s).onclick=()=>here(s);
 }
 function detail(g,k,browse,bar){
  const id=keyFor(g,k),p=read(id);
  if(!p){library();return}
  const same=g.course.id===local&&g.hole.n===num;
  const c=same?compare(game,p):{reason:''};
  const recall=same&&!c.reason;
  const canVisit=!same||(!playable(game)||game.s.lie!=='tee');
  const action=(c.warning?'<div class="nb-alert">'+c.warning+'</div>':'')+
    (recall?'<button id="nb-apply" class="gold">Use saved line</button>'+(mode==='trace'?'<small>Draw uses the line. Your gesture sets power and shape.</small>':''):
     '<small>'+(k==='next'?'Approach saved from its original lie. Revisit from the tee to practice this hole.':c.reason)+'</small>')+
    (canVisit&&!recall?'<button id="nb-visit" class="gold">Practice hole '+g.hole.n+' from tee</button><small>Starts fresh and leaves any unfinished hole.</small>':'');
  const note=p.note?'<div class="nb-written">'+escapeText(p.note)+'</div>':'';
  render(browse?1:0,bar+summary(g,p)+note+action+
    '<div class="nb-row"><button id="nb-edit">Edit notes</button><button id="nb-remove">Remove line</button></div>');
  if(recall)$('apply').onclick=()=>apply({clubId:p.clubId,power:p.power,aim:p.aim.slice(),shape:p.shape,traj:p.traj});
  if(canVisit&&!recall)$('visit').onclick=()=>visit(PACKS.findIndex(c=>c.id===g.course.id),g.hole.n);
  const back=()=>browse?detail(g,k,true,bar):here(k);
  $('edit').onclick=()=>{render(browse?1:0,heading(g)+editor('Save notes')+'<button id="nb-cancel" class="nb-cancel">Cancel</button>');wire(p,id,back);$('cancel').onclick=()=>{drafts.delete(id);back()}};
  $('remove').onclick=()=>{
   render(browse?1:0,heading(g)+'<p>Remove the saved '+slotName(k).toLowerCase()+' line and its notes?</p><div class="nb-row"><button id="nb-cancel">Keep</button><button id="nb-confirm">Remove line</button></div>');
   $('cancel').onclick=back;$('confirm').onclick=()=>{write(id,null);drafts.delete(id);drafts.delete('new-'+id);if(browse)library();else here()}
  }
 }
 function library(){
  const courses=PACKS.map((c,i)=>({c,i,holes:c.holes.map(h=>({h,plans:slots.map(k=>({k,p:read(key(c.id,h.n,k))})).filter(v=>v.p)})).filter(v=>v.plans.length)}));
  const {c,holes}=courses[courseIdx];
  let body='<select aria-label="Saved course" id="nb-course">'+courses.map(({i,c,holes})=>'<option value="'+i+'"'+(i===courseIdx?' selected':'')+'>'+escapeText(c.shortName)+' · '+holes.length+' holes</option>').join('')+'</select>';
  if(!holes.length)body+='<p>No saved lines at '+escapeText(c.shortName)+'. Open This hole to save your current shot.</p>';
  const choices=[];
  for(const {h,plans} of holes)for(const {p,k} of plans){
   const j=choices.push({h,k})-1;
   body+='<button class="nb-line" id="nb-line'+j+'"><strong>'+h.n+'</strong><span><b>'+slotName(k)+' · '+escapeText(p.clubId)+' · '+round(p.carry)+' yd</b><small>'+escapeText(p.note||lies[p.finish]+' · '+round(p.leave)+' yd to pin')+'</small></span><span aria-hidden="true">›</span></button>';
  }
  render(1,body);
  $('course').onchange=e=>{courseIdx=+e.target.value;library()};
  choices.forEach(({h,k},j)=>$('line'+j).onclick=()=>LinksLoad(courseIdx,()=>{
   const g=c.id===local&&h.n===num?game:new LinksEngine(c,h.n);
   if(g!==game){Bag.apply(g);g._setup();Weather.apply(g)}
   detail(g,k,true,heading(g)+'<small>Saved '+slotName(k).toLowerCase()+' plan</small>')
  }))
 }
 here()
}
window.Notebook=Object.freeze({open,has});
})();
