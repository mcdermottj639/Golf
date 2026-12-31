(()=>{
'use strict';
const courses=D.prep;
let clubs,offTee;
const stock=()=>{clubs=D.carries.filter(x=>Number.isFinite(x.carry)&&x.carry>0).sort((a,b)=>b.carry-a.carry);offTee=clubs.filter(x=>!x.club.toLowerCase().includes('driver'))};
stock();window.todayLists?.push(stock);
const storage='playStateV1';
const S=load(storage,null)||{course:2,tees:{},drafts:{},saved:[]};
let editor=null,notice='',volatile=false;
const course=()=>courses[S.course],tee=()=>course().tees.find(t=>t.id===(S.tees[course().id]||course().defaultTee))||course().tees[0],key=()=>course().id+'@'+tee().id;
const draft=()=>S.drafts[key()]??={h:0,scores:{},plan:{}},hole=()=>course().holes[draft().h],yards=()=>tee().yards[draft().h],liveRows=()=>Object.values(draft().scores).sort((a,b)=>a.n-b.n);
const matched=(n,set=clubs)=>set.reduce((a,c)=>Math.abs(c.carry-n)<Math.abs(a.carry-n)?c:a);
// A plan keeps its club by name: a place in the list belongs to another club once the bag changes.
const choose=i=>({id:i,club:clubs[i].club}),nearest=n=>clubs.indexOf(matched(n));
const plan=()=>{const p=draft().plan[hole().n];if(!p)return {id:nearest(yards())};
 const i=p.club?clubs.findIndex(c=>c.club===p.club):p.id;return {...p,id:clubs[i]?i:nearest(p.target||yards())}},selected=()=>clubs[plan().id]||clubs[0];
const total=(a,f)=>a.reduce((s,x)=>s+f(x),0),plus=n=>n?fmt(n):'E',sumS=a=>total(a,x=>x.s),diff=a=>total(a,x=>x.s-x.par);
const dt=v=>new Date(v.slice(0,10)+'T12:00:00').toLocaleDateString('en-US',{day:'numeric',month:'short'}),today=()=>{let d=new Date;return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const last=(n=hole().n)=>[...S.saved.slice().reverse(),...D.rounds.filter(x=>!x.sim).slice().reverse().sort((a,b)=>b.date.localeCompare(a.date))].filter(x=>x.local?x.courseID===course().id&&x.teeID===tee().id:x.course===course().name&&(!x.tees||x.tees===tee().name)).map(r=>({date:r.date,row:r.holes.find(v=>v.n===n),teeName:r.tees})).find(v=>v.row);
const remember=()=>{try{volatile=save(storage,S)===false}catch{volatile=true}};
const rowsForSet=(f)=>Object.entries(S.drafts).filter(([k])=>k.startsWith(f.id+'@')).reduce((n,[,x])=>n+Object.keys(x.scores).length,0);
const toRecord=()=>{let rows=liveRows();return {date:draft().date||today(),course:course().name,courseID:course().id,tees:tee().name,teeID:tee().id,local:true,sim:false,holes:rows,score:sumS(rows),putts:puttSum(rows),par:total(rows,x=>x.par)}};
window.roundSummary=()=>liveRows().length?{course:course().shortName,hole:hole().n,played:liveRows().length,vsPar:diff(liveRows())}:null;
window.playArchive=()=>S.saved.slice().reverse().filter(r=>!r.todayId||!D.rounds.some(x=>r.todayId===x.todayId));
const btn=(s,js,cls='',aria='')=>'<button type="button" class="plyBtn '+cls+'" '+(aria?'aria-label="'+esc(aria)+'" ':'')+'onclick="playX.'+js+'">'+s+'</button>';
const caption=s=>'<div class="plyCap">'+s+'</div>',hint=s=>'<div class="plyHint">'+s+'</div>',cell=(t,x)=>'<div><small>'+t+'</small><b>'+x+'</b></div>',numbers=items=>'<div class="plyMetrics">'+items.map(([k,x])=>cell(k,x)).join('')+'</div>';
const title=t=>'<h3 class="plyTitle">'+t+'</h3>',row=(left,value,js='',active=false)=>btn('<span>'+left+'</span><b>'+value+'</b>'+ico(active?'check':'chevron',16),js,'plyRow'+(active?' isOn':''));
const dialog=()=>document.querySelector('#plySheet');
function close(){let d=dialog();if(d?.open)d.close()}
function sheet(head,content,back,o={}){
 const d=dialog(),restore=d.open&&d.dataset.heading===head?d.scrollTop:0;
 d.dataset.heading=head;d.className=o.cls||'';
 d.innerHTML=(o.top||'<div class="plySheetHead">'+(back?btn(ico('back',19),back,'plyI','Back'):'')+'<h2 id="plySheetName">'+head+'</h2>'+btn(ico('close',19),'close()','plyI','Close')+'</div>')+'<div class="plySheetContent">'+content+'</div>';
 if(!d.open)d.showModal();d.scrollTop=restore
}
function refresh(keep=false){close();remember();render(keep)}
function prefs(i){pins={};S.course=i;notice='';refresh()}
function holePick(i){pins={};let len=course().holes.length;draft().h=(i+len)%len;notice='';refresh()}
function use(i){draft().plan[hole().n]=choose(i);refresh()}
// The hole list. From the hole screen it jumps straight to another hole's entry, and Back keeps the taps.
// Either way it carries the one way to throw a draft card away.
function holes(here){
 let f=course(),a=draft().scores,inLog=here===true&&!!editor,dirty=inLog&&ui.start!==JSON.stringify(editor),n=Object.keys(a).length;
 sheet('Select a hole',f.holes.map((v,i)=>(i%9===0?(i?'</div>':'')+caption(esc(v.sourceNine||('Holes '+v.n+'–'+(v.n+8))))+'<div class="plyGrid">':'')+btn('<b>'+(v.sourceRef||v.n)+'</b><small>'+(a[v.n]?'Score '+a[v.n].s:tee().yards[i]+' yd')+'</small>',(inLog?'jump(':'holePick(')+i+')',((inLog?v.n===editor.n:i===draft().h)?'isOn':'')+(a[v.n]?' logged':''))).join('')+'</div>'+
  hint(inLog?(dirty?'Hole '+editor.n+' has taps that are not saved. Choosing another hole drops them. Back keeps them.':'Choose any hole to log or change it.'):'Select any hole to plan or edit it. Scores stay with the selected course and tee.')+
  (n?btn('Discard this round','confirmDiscard()','plyLink'):''),inLog?'drawScore()':null)
}
function jump(i){edit(course().holes[i].n)}
// Throws the draft card away: its holes and its club picks. A finished round is a record and is never touched here.
function confirmDiscard(){let n=liveRows().length;sheet('Discard this round?',caption(esc(course().shortName)+' · '+esc(tee().name)+' tees')+hint('This removes the '+n+' hole'+(n===1?'':'s')+' logged on this card and its club picks, and starts a blank card for this course and tee. Finished rounds are not touched. It cannot be undone.')+btn('Discard round','discard()','btn plyWide lgDanger')+btn('Keep it','card()','btn alt plyWide'),'card()')}
function discard(){pins={};delete S.drafts[key()];editor=null;notice='Round discarded. The card is blank.';refresh()}
function chooseCourse(){
 const specs=courses.map((f,i)=>({f,i})).sort((a,b)=>(b.i===S.course)-(a.i===S.course)||rowsForSet(b.f)-rowsForSet(a.f)||a.f.name.localeCompare(b.f.name));
 sheet('Choose a course','<input class="plyFind" type="search" placeholder="Search courses or towns" aria-label="Search courses or towns" oninput="playX.search(this)"><div class="plyResults">'+specs.map(({f,i})=>row('<strong>'+esc(f.name)+'</strong><small>'+esc(f.place)+' · '+f.holes.length+' holes</small>',rowsForSet(f)?rowsForSet(f)+' logged':f.tees.length+' tee'+(f.tees.length>1?'s':''),'prefs('+i+')',S.course===i)).join('')+'</div><p hidden id="plyNone">No courses match.</p>')
}
function search(input){let n=0;document.querySelectorAll('.plyResults .plyRow').forEach(b=>{b.hidden=!b.textContent.toLowerCase().includes(input.value.trim().toLowerCase());if(!b.hidden)n++});document.querySelector('#plyNone').hidden=n>0}
function tees(){
 sheet('Select tees',title(esc(course().shortName))+course().tees.map((v,i)=>{let howMany=Object.keys(S.drafts[course().id+'@'+v.id]?.scores||{}).length;return row('<strong>'+esc(v.name)+'</strong><small>'+v.total.toLocaleString('en-US')+' yd · '+v.yards.length+' holes'+(v.rating?' · '+v.rating+' / '+v.slope:'')+'</small>',howMany?howMany+' logged':'','changeTee('+i+')',v.id===tee().id)}).join('')+hint('Each tee set keeps its own scores. Switch back to resume.'))
}
function changeTee(i){pins={};let old=draft().h;S.tees[course().id]=course().tees[i].id;if(!S.drafts[key()])draft().h=old;notice='';refresh()}
function ironPicker(){
 const mapped=measured()&&(rangeState().ball||rangeState().target);
 const y=mapped?measuredShot().toTarget:yards(),c=selected();
 sheet('Choose a club',caption('Hole '+hole().n+' · '+y+' yd '+(mapped?(rangeState().target?'to target':'to center'):'on card'))+clubs.map((v,i)=>row('<strong>'+esc(v.club)+'</strong><small>'+v.carry+' yd saved carry</small>',balance(y-v.carry),'use('+i+')',v===c)).join('')+hint('Only clubs with a saved playing carry appear here. Check the bag to compare with measured distances.'))
}
function balance(x){return x?Math.abs(x)+' yd '+(x<0?'past':'left'):'On target'}
// A course with its own hole photos (today/course-maps.js). Sterling Farms keeps its illustrations in maps.js.
const photo=()=>window.COURSE_MAPS?.[course().id];
function pathData(h){
 const image=course().id==='sterling-farms'?window.MAPS?.[h]:photo()?.[h]||null;
 const p=image?.pts||[[43,315],[326,105]],d=p.slice(1).map(([x,y],i)=>Math.hypot(x-p[i][0],y-p[i][1])),length=total(d,v=>v);
 function part(f){let left=Math.max(0,Math.min(1,f))*length,points=[p[0]];for(let i=0;i<d.length;i++){let k=Math.min(1,left/d[i]);points.push(p[i].map((v,j)=>v+k*(p[i+1][j]-v)));left-=d[i];if(left<=0)break}return points}
 function project(x,y){let best=Infinity,along=0,travel=0;for(let i=0;i<d.length;i++){let [a,b]=p[i],vx=p[i+1][0]-a,vy=p[i+1][1]-b;let frac=Math.max(0,Math.min(1,((x-a)*vx+(y-b)*vy)/(d[i]*d[i]))),off=Math.hypot(x-a-vx*frac,y-b-vy*frac);if(off<best){best=off;along=travel+d[i]*frac}travel+=d[i]}return along/length}
 return {image,p,part,project}
}
function aim(n,keep=false){
 n=Math.min(yards(),Math.max(1,Math.round(n)));
 draft().plan[hole().n]={target:n,...choose(nearest(n))};refresh(keep)
}
function point(ev,el){
 let r=el.getBoundingClientRect();aim(pathData(draft().h).project(390*(ev.clientX-r.left)/r.width,385*(ev.clientY-r.top)/r.height)*yards())
}
function blueprint(d,y){
 let ticks='';
 for(let i=25;i<y-12;i+=25){let [x,b]=d.part(i/y).at(-1),isMajor=i%50===0;
  ticks+='<path d="M'+(x-7)+' '+(b-12)+'l16 22" stroke="white" opacity="'+(isMajor?.66:.34)+'" stroke-width="'+(isMajor?2:1)+'"/>';
  if(isMajor&&(y<=400||i%100===0))ticks+='<text x="'+(x-12)+'" y="'+(b-17)+'" font-size="15" text-anchor="end" fill="#e7f5d9">'+i+'</text>'
 }
 return '<defs><pattern id="plyGridLines" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(-36.5)"><path d="M24 0H0V24" stroke="#d8f6c540" fill="none"/></pattern></defs><rect width="390" height="385" fill="url(#plyGridLines)"/><g fill="none" stroke="#d8f6c54a">'+[72,106,150,187].map(v=>'<circle cx="326" cy="105" r="'+v+'"/>').join('')+'</g>'+ticks
}
function outlines(image){
 const colors={fairway:'#80efab',green:'#d4ff5e',bunker:'#ffdb85',water:'#66dcff'};
 return (image?.outlines||[]).map(({kind,pts})=>'<polygon data-terrain="'+kind+'" points="'+pts.join(' ')+'" fill="'+colors[kind]+'" fill-opacity=".24" stroke="'+colors[kind]+'" stroke-width="1.15" stroke-linejoin="round" pointer-events="none"/>').join('');
}
const satellite=image=>image?.geo?(window.CaddieSatellite?.(image.geo)||''):'';
// Map pins live only in this view. They never enter a draft, saved round or external link.
let pins={};
function measured(){return photo()?.[draft().h]?.yardsPerUnit&&window.CaddieRange}
function rangeState(){
 const id=key()+'#'+draft().h;
 if(pins.id!==id)pins={id};
 return pins
}
const measuredShot=()=>CaddieRange.measure(photo()[draft().h],rangeState(),selected().carry);
function rangeTap(event,svg){
 const ctm=svg.getScreenCTM();if(!ctm)return;
 const {x,y}=new DOMPoint(event.clientX,event.clientY).matrixTransform(ctm.inverse());
 if(!Number.isFinite(x+y))return;
 const p=rangeState();
 if(p.placing){p.ball=[x,y];p.placing=false;p.target=null}
 else p.target=[x,y];
 render(true)
}
function rangeAction(action){
 const p=rangeState();
 if(action==='reset')pins={};
 else if(['zoom','placing','raw'].includes(action))p[action]=!p[action];
 render(true)
}
function openShotPlan(){
 if(!measured())return;
 const p=rangeState();
 CaddieShots.open({image:photo()[draft().h],id:p.id,course:course().shortName,tee:tee().name,
  hole:hole().n,par:hole().par,card:yards(),clubs,selected:selected().club,ball:p.ball,target:p.target})
}
function rangeMap(image,label){
 const p=rangeState(),m=measuredShot(),h=hole(),n=draft().h;
 const control=(action,text,aria,cls='')=>btn(text,"rangeAction('"+action+"')",'rngTool '+cls,aria);
 const magnify='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"><circle cx="10" cy="10" r="7"/><path d="M15.5 15.5L21 21M7 10h6'+(p.zoom?'':'M10 7v6')+'"/></svg>';
 const layers='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3L2 9l10 6 10-6zM2 13l10 6 10-6M2 17l10 6 10-6"/></svg>';
 const mode=p.placing?'Tap ball location':p.target?m.lie+' · '+m.toTarget+' yd':p.ball?'From ball · '+m.toCenter+' yd':p.zoom?'Green detail':'Est. back tee · tap to aim';
 return '<div class="plyHero rngHero">'+CaddieRange.graphic(image,p,m)+
  '<div class="plyMapTitle">'+btn(esc(course().shortName)+ico('down',15),'chooseCourse()','plyCourse','Change course')+
  btn('Par '+h.par+' &nbsp;·&nbsp; '+esc(tee().name)+ico('down',14),'tees()','plyMapSub','Change tees')+
  '<div class="plyDistance">'+yards()+'<span>yd · card</span></div><div class="rngMode" aria-live="polite">'+mode+'</div></div>'+
  '<div class="rngSwitch">'+control('zoom',magnify,p.zoom?'Show full hole':'Zoom to green',p.zoom?'lit':'')+
  control('raw',layers,p.raw?'Show terrain outlines':'Show plain aerial',p.raw?'lit':'')+'</div>'+
  '<div class="rngFoot"><div class="rngCommands">'+
  control('placing',p.placing?'Cancel':p.ball?'Move ball':'Set ball',p.placing?'Cancel ball placement':'Set ball position',p.placing?'lit':'')+
  (p.ball||p.target?control('reset','Reset','Reset measurements'):'')+'</div></div>'+
  '<div class="plyStep">'+btn(ico('back',18),'holePick('+(n-1)+')','','Previous hole')+btn(esc(label),'holes()','plyJump','Select hole')+btn(ico('chevron',18),'holePick('+(n+1)+')','','Next hole')+'</div></div><div class="spLaunch">'+btn('Plan shots '+ico('arrow',16),'openShotPlan()','spOpen')+satellite(image)+'</div>'
}
function rangePanel(result){
 const p=rangeState(),m=measuredShot(),image=photo()[draft().h];
 const from=p.ball?'your ball':'estimated back tee';
 const dist=m.distances,club=selected(),delta=club.carry-m.toTarget;
 const compare=delta?Math.abs(delta)+' yd '+(delta>0?'long':'short'):'Matches carry';
 const warning=course().id==='shadow-wood-north'&&hole().n===16?'The back tee is indistinct here. ':'';
 return caption('Shot planner · Hole '+hole().n)+'<h2 class="plyHeading">'+(p.target?'From target to green':p.ball?'From ball to green':'From back tee to green')+'</h2>'+
  '<div class="rngDetail">'+CaddieRange.inset(image,m)+'<div class="rngNumbers">'+
  (dist&&!m.onGreen?['Back','Center','Front'].map((label,i)=>'<div><span>'+label+'</span><b>'+dist[2-i]+'<small> yd</small></b></div>').join(''):'<div>On green</div><div>Center <b>'+(dist?.[1]??m.left)+' yd</b></div>')+'</div></div>'+
  hint(warning+(p.ball?'Distances start at the ball you placed.':'Set ball to measure from today’s tee or lie. The map starts at the estimated back tee.'))+
  '<div class="rngCompare">'+caption(p.target?'Target from '+from:m.preview?'Carry from '+from:'Center from '+from)+
  '<div class="plyBetween"><b>'+esc(club.club)+(p.target?' · '+club.carry+' yd':'')+'</b><strong>'+m.toTarget+' yd</strong></div>'+
  hint(p.target?m.lie+' · '+compare+' · '+m.left+' yd to center from target.':m.preview?m.lie+' · '+m.left+' yd to center after this carry.':club.carry+' yd saved carry · '+compare+'.')+
  btn('Compare clubs '+ico('arrow',17),'ironPicker()','plyLink')+'</div>'+
  hint(mapNote()+' Verify distances on site.')+result+
  title('Scorecard plan · '+esc(tee().name))+route()+
  title('Compare tee shots')+clubs.map((x,i)=>row('<strong>'+esc(x.club)+'</strong><small>'+x.carry+' yd carry</small>',balance(yards()-x.carry),'use('+i+')',x===club)).join('')
}
function map(){
 let n=hole(),y=yards(),z=selected().carry,d=pathData(draft().h),t=d.part(z/y),[x,b]=t.at(-1),target=plan().target,[fx,fy]=d.p.at(-1),[tx,ty]=d.p[0],mark=p=>p.map(x=>x.join(',')).join(' ');
 let label=n.sourceNine?n.sourceNine+' '+n.sourceRef:'Hole '+n.n;
 if(measured())return rangeMap(d.image,label);
 return '<div class="plyHero"><svg class="plyMap" viewBox="0 0 390 385" preserveAspectRatio="none" role="img" aria-label="Tee to green, '+y+' yards. Tap to set a carry target." onclick="playX.point(event,this)">'+
 (d.image?'<image width="390" height="385" href="'+d.image.src+'" preserveAspectRatio="none"/>'+outlines(d.image):blueprint(d,y))+
 '<g fill="none"><polyline points="'+mark(d.p)+'" stroke="#183615" stroke-width="6" opacity=".74"/><polyline points="'+mark(d.p)+'" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 5"/><polyline points="'+mark(t)+'" stroke="var(--path)" stroke-width="4"/><circle cx="'+tx+'" cy="'+ty+'" r="13" stroke="white"/><circle cx="'+tx+'" cy="'+ty+'" r="7" fill="white"/><ellipse cx="'+x+'" cy="'+b+'" rx="20" ry="17" stroke="white" stroke-width="2"/><circle cx="'+x+'" cy="'+b+'" r="8" fill="#10241c" stroke="var(--path)" stroke-width="4"/>'+
 (target&&target!==z?'<g transform="translate('+d.part(target/y).at(-1).join(' ')+')" stroke="#fff" stroke-width="2.8"><path d="M-9 0H9M0 -9V9"/></g>':'')+'</g></svg>'+
 '<svg class="plyFlag" style="left:'+100*fx/390+'%;top:'+100*fy/385+'%" width="31" height="38" viewBox="0 0 31 38"><path d="M3 36V3" stroke="#081912" stroke-width="4"/><path d="M3 36V3" stroke="white" stroke-width="1.8"/><path d="M3 2L29 9 3 18Z" fill="var(--path)"/></svg>'+
 '<div class="plyMapTitle">'+btn(esc(course().shortName)+ico('down',16),'chooseCourse()','plyCourse','Change course')+btn('Par '+n.par+' &nbsp;·&nbsp; '+esc(tee().name)+ico('down',14),'tees()','plyMapSub','Change tees')+'<div class="plyDistance">'+y+'<span>yd</span></div></div>'+
 '<div class="plyStep">'+btn(ico('back',18),'holePick('+(draft().h-1)+')','','Previous hole')+btn(esc(label),'holes()','plyJump','Select hole')+btn(ico('chevron',18),'holePick('+(draft().h+1)+')','','Next hole')+'</div>'+
 '</div>'+satellite(d.image)
}
function clubInfo(){
 let c=selected(),y=yards(),z=y-c.carry,seen=draft().scores[hole().n],a=liveRows();
 const m=measured()?measuredShot():null,p=m?rangeState():{},aimed=!!p.target;
 if(m)z=aimed||m.preview?m.left:m.toCenter;
 return btn('<span><small>'+(m&&p.ball?'Club':'Tee club')+'</small><strong>'+esc(c.club)+ico('down',15)+'</strong></span><span><small>'+(aimed?'To target':'Carry')+'</small><strong>'+(aimed?m.toTarget:c.carry)+'<small>yd</small></strong></span><span><small>'+(m?(aimed||m.preview?'To green':'To center'):(z>=0?'Left':'Past'))+'</small><strong>'+Math.abs(z)+'<small>yd</small></strong></span>','ironPicker()','plyClub','Change tee club, '+c.club+', '+c.carry+' yards')+
 '<div class="plyActions">'+btn(ico('edit',17)+(seen?'Edit hole '+hole().n+' · '+seen.s:'Log hole '+hole().n),'score()','btn')+btn(ico('book',17)+(a.length?'Card · '+plus(diff(a)):'Scorecard'),'card()','btn alt')+'</div>'+
 (notice?'<div class="plyStatus" role="status">'+notice+'</div>':'')+
 (volatile?hint('Device storage is unavailable. These scores will last only until you close this tab.'):hint(a.length?a.length+' played · '+sumS(a)+' strokes'+(puttSum(a)==null?'':' · '+puttSum(a)+' putts')+' · Saved on this device':'Scores stay on this device.'))+
 (S.saved.length?row('Saved rounds',S.saved.length,'archive()'):'')
}
function route(){
 let y=yards(),a=selected(),z=y-a.carry,set=offTee,legs=[a];
 if(z>=set.at(-1).carry-5){
  if(z>set[0].carry+10){let pairs=set.flatMap(a=>set.map(b=>({a,b,error:Math.abs(z-a.carry-b.carry)})));pairs.sort((a,b)=>a.error-b.error);legs.push(pairs[0].a,pairs[0].b)}
  else legs.push(matched(z,set))
 }
 let gap=y-total(legs,v=>v.carry);
 let route=legs.map((v,i)=>'<div><small>'+(i===0?'Tee':i===2?'Third':'Second')+'</small><strong>'+esc(v.club)+'</strong><span>'+v.carry+' yd</span></div>').join(ico('next',16));
 let out=gap===0?'Saved carries match the yardage.':gap<0?(-gap)+' yd beyond the card distance.':gap<offTee.at(-1).carry?gap+' yd short of the card distance.':gap+' yd still to play.';
 return '<div class="plyRoute">'+route+'</div><p class="plyAdvice">'+out+'</p>'+hint('Calculated from saved carries. The model excludes roll, lie, wind, slope and hazards.')+(z>0&&z<=240?btn('Check '+z+' yd in the bag '+ico('arrow',17),'bag('+z+')','plyLink'):'')
}
function planPanel(){
 let p=plan(),y=yards(),v=selected(),target=p.target||Math.min(v.carry,y),prev=last(),score=draft().scores[hole().n],old=prev?.row;
 let marker=p.target?(target===v.carry?'Matches the saved carry':Math.abs(target-v.carry)+' yd '+(target>v.carry?'short':'long')):'Tap the route or move the marker';
 let result=old?'<div class="plyPrior">'+caption('Last time · '+dt(prev.date)+' · Hole '+old.n)+numbers([['Score',old.s],['To par',plus(old.s-old.par)],['Putts',old.putts??'—']])+'<p class="plyAdvice">'+(score?(old.s===score.s?'Matched your last score.':Math.abs(old.s-score.s)+' stroke'+(Math.abs(old.s-score.s)>1?'s':'')+(old.s>score.s?' better than last time.':' above last time.')):old.noshot?'Your tee shot left no clear approach.':old.gir?'You hit this green in regulation.':old.gir===false?'You missed the green in regulation.':'')+'</p></div>':'';
 if(measured())return rangePanel(result);
 return caption((course().id==='sterling-farms'||photo()?'Shot planner':'Yardage guide')+' · Hole '+hole().n)+'<h2 class="plyHeading">Your route to the pin</h2>'+route()+
 '<div class="plyAim"><div class="plyBetween"><b>Target carry</b><output id="plyTarget">'+target+' yd</output></div><input aria-label="Target carry in yards" type="range" min="1" max="'+y+'" value="'+target+'" oninput="playX.updateTarget(this)" onchange="playX.aim(+this.value,true)">'+hint('<span id="plyMark">'+marker+'</span>')+'</div>'+result+
 title('Compare tee shots')+clubs.map((x,i)=>row('<strong>'+esc(x.club)+'</strong><small>'+x.carry+' yd carry</small>',balance(y-x.carry),'use('+i+')',x===v)).join('')+
 hint(mapNote()+' Verify the playing distance on site.')
}
const mapNote=()=>course().id==='sterling-farms'?'Illustrated route · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL. Trees are illustrative. Blue card via Grassy.':photo()?'April 2025 · NAIP imagery provided by USDA Farm Service Agency. Approximate outlines. Sand may include waste areas.':'Yardage schematic from the tee card. No terrain or hazard positions shown.';
function updateTarget(el){let n=+el.value,v=matched(n);document.querySelector('#plyTarget').textContent=n+' yd';document.querySelector('#plyMark').textContent=v.club+' · '+v.carry+' yd saved carry'}
// The hole logger is one screen. Every row is one tap and only the score is needed. It writes the fields and
// codes of the Classic live card (fw/fmiss, gir/gmiss, noshot, tee, app, ay, note), so a round finished here
// reads the same everywhere. Putts and results stay empty until he taps them: a blank is not a zero or a two.
const NAMES={'-3':'Albatross','-2':'Eagle','-1':'Birdie',0:'Par',1:'Bogey',2:'Double',3:'Triple'},SHORT={Driver:'Dr','Mini Driver':'Mini'};
const shortClub=c=>SHORT[c]||c.replace(/ ?wood$/i,'w').replace(/-?iron$/i,'i').replace(/-?hybrid$/i,'h').replace(/ wedge$/i,'');
// The plan for the course on screen, by exact name: a dated one still to come, else the standing one.
const brief=()=>{const t=today(),n=course().name.toLowerCase(),same=b=>b.course&&b.course.toLowerCase()===n&&b.holes?.length,all=D.briefings||[];
 return all.filter(b=>same(b)&&b.date&&b.date>=t).sort((a,b)=>a.date.localeCompare(b.date))[0]||all.find(b=>same(b)&&!b.date&&!b.discipline)};
// A putt total is all or nothing. A count from some of the holes would read as the whole round.
const puttSum=rows=>rows.length&&rows.every(x=>x.putts!=null)?total(rows,x=>x.putts):null;
const chip=(label,js,on,cls='',aria='',off=false)=>'<button type="button" class="plyBtn lgChip '+cls+(on?' isOn':'')+'" aria-pressed="'+!!on+'" '+(aria?'aria-label="'+esc(aria)+'" ':'')+(off?'disabled ':'')+'onclick="playX.'+js+'">'+label+'</button>';
let ui={},undoNext=null;
// What the round says so far, counted the way Classic counts it: a missed green is an up-and-down chance, and par or better saves it.
// A blank stays out of both halves of a fraction. OB is a count of taps, so it is only meaningful once a result has been tapped.
const tally=rows=>{const of=k=>{const z=rows.filter(x=>x[k]!=null);return {n:z.length,hit:z.filter(x=>x[k]).length}},miss=rows.filter(x=>x.gir===false);
 return {fw:of('fw'),gir:of('gir'),ud:{n:miss.length,hit:miss.filter(x=>x.s<=x.par).length},putts:puttSum(rows),ob:rows.filter(x=>x.fmiss==='OB').length+rows.filter(x=>x.gmiss==='OB').length}},
 frac=o=>o.n?o.hit+'/'+o.n:'—',plain=x=>esc(String(x??'').replace(/\*/g,'')),many=(n,word)=>n+' '+word+(n===1?'':'s');
// Rounds from Classic name a club by key and rounds saved here by name, so both are matched the same way.
const clubId=x=>String(x).toLowerCase().replace(/\(.*?\)|°/g,'').trim().replace(/[^a-z0-9]+/g,'-'),clubLabel=k=>D.carries.find(c=>clubId(c.club)===clubId(k))?.club||k;
const SIDE={L:'left',R:'right',S:'short',Lg:'long'};
// Over the Left, Hit and Right chips: what that row records, in words, and the fairway count for the round so far
// with this hole's tap in it. Jack saw empty space in the pad and had not noticed the row was his fairway stat (Dec 27 2026).
// It only reads what he tapped; a hole with no tap is not counted either way.
function fairwayLine(e,rows){
 const seen=rows.filter(x=>x.n!==e.n&&x.par>3&&x.fw!=null).concat(e.fw==null?[]:[e]),hit=seen.filter(x=>x.fw).length;
 const now=e.fw==null?'':e.fw?'hit':e.fmiss==='OB'?'out of bounds':SIDE[e.fmiss]?'missed '+SIDE[e.fmiss]:'missed';
 return '<div class="lgFw'+(e.fw?' isHit':e.fw===false?' isMiss':'')+'" role="status"><b>'+(now==='out of bounds'?'Tee shot out of bounds':'Fairway'+(now?' '+now:''))+'</b><span>'+
  (now?hit+' of '+seen.length+' with this hole':'Tap Hit, or where it missed.')+'</span></div>'
}
// The last card on this hole, in words: the club and where it finished. Nothing is shown for a part that was not tapped.
function lastLine(n,par){
 const w=last(n)?.row;if(!w)return '';
 const res=par===3?(w.gir==null?'':w.gir?'green hit':w.gmiss==='OB'?'out of bounds':SIDE[w.gmiss]?'missed '+SIDE[w.gmiss]:'missed the green')
  :(w.fw==null?'':w.fw?'fairway hit':w.fmiss==='OB'?'out of bounds':SIDE[w.fmiss]?'missed '+SIDE[w.fmiss]:'missed the fairway');
 const txt=[w.tee?clubLabel(w.tee):'',res].filter(Boolean).join(' · ');
 return txt?'<div class="lgWas"><span>Last time here</span><b>'+esc(txt)+'</b></div>':''
}
function score(){
 let h=hole(),existing=draft().scores[h.n];editor={n:h.n,par:h.par,s:h.par,putts:null,fw:null,gir:null,tee:'',yards:yards(),...existing};
 if(h.par===3){editor.fw=null;delete editor.fmiss;delete editor.app;delete editor.noshot}
 ui={more:false,note:!!editor.note,start:JSON.stringify(editor),undo:undoNext};undoNext=null;drawScore()
}
function drawScore(){
 let e=editor,f=course(),at=f.holes.findIndex(h=>h.n===e.n),h=f.holes[at],lastIn=at===f.holes.length-1,logged=draft().scores[e.n],rows=liveRows(),par3=e.par===3,p=brief()?.holes.find(x=>x.n===e.n),d=e.s-e.par,t=tally(rows);
 const names=D.carries.map(x=>x.club),quick=[e.tee,selected().club,'Driver','Mini Driver'].filter((c,i,a)=>c&&a.indexOf(c)===i&&(c===e.tee||names.includes(c))).slice(0,2);
 const ay=(D.appDist||[]).find(x=>x.k===e.ay),yardBtn=chip(ay?esc(ay.lab):'Yards','pickYards()',!!ay,'','Yards to the hole'+(ay?', '+ay.lab:''));
 const top='<div class="lgTop"><div class="lgTopRow"><div class="lgTitle"><div class="lgEye">'+esc(f.shortName)+' · '+esc(tee().name)+'</div><h2 id="plySheetName"><button type="button" class="plyBtn lgHole" aria-label="Hole '+esc(h.sourceRef||e.n)+', choose another hole" onclick="playX.holes(true)">Hole '+esc(h.sourceRef||e.n)+ico('down',18)+'</button></h2><div class="lgSub">Par '+e.par+' · '+e.yards+' yd'+(h.si?' · Index '+h.si:'')+'</div></div>'+
  '<div class="lgTopSide">'+(rows.length?'<span class="lgRun"><b>'+plus(diff(rows))+'</b>thru '+rows.length+'</span>':'')+'<div class="lgTopBtns">'+btn('Card','card(true)','','Scorecard')+btn(ico('close',19),'close()','lgX','Close')+'</div></div></div>'+
  '<div class="lgProg" aria-hidden="true">'+f.holes.map(x=>'<i class="'+(draft().scores[x.n]?'done':'')+(x.n===e.n?' now':'')+'"></i>').join('')+'</div>'+
  (rows.length?btn([['Fairways',frac(t.fw)],['Greens',frac(t.gir)],['Putts',t.putts??'—'],['Up &amp; down',frac(t.ud)]].map(([k,v])=>'<span><small>'+k+'</small><b>'+v+'</b></span>').join('')+ico('chevron',16),'stats(true)','lgStrip','Live stats. Fairways '+frac(t.fw)+', greens '+frac(t.gir)+', putts '+(t.putts??'not complete')+', up and down '+frac(t.ud)):'')+'</div>';
 const scores=[-1,0,1,2].map(k=>chip('<b>'+(e.par+k)+'</b><small>'+NAMES[k]+'</small>','setScore('+(e.par+k)+')',d===k,'lgScore',(e.par+k)+', '+NAMES[k])).join('')+
  (d<-1||d>2?chip('<b>'+e.s+'</b><small>'+(NAMES[d]||fmt(d))+'</small>','more()',true,'lgScore',e.s+' strokes, change it'):chip('<b>'+(e.par+3)+'+</b><small>More</small>','more()',false,'lgScore','Another score'));
 const stepper='<div class="lgStep">'+btn(ico('minus',17),"change('s',-1)",'plyI','One stroke fewer')+'<strong>'+e.s+'</strong>'+btn(ico('plus',17),"change('s',1)",'plyI','One stroke more')+'</div>';
 const putts=[0,1,2,3,4].map(v=>chip(v===4?'4+':v,'setPutts('+v+')',e.putts===v||(v===4&&e.putts>4),'lgPutt',(v===4?'4 or more':v)+(v===1?' putt':' putts'),v>e.s-1)).join('');
 const fwOn=v=>v==='hit'?e.fw===true:e.fw===false&&(v==='X'?!e.fmiss:e.fmiss===v),fw=(v,label,aria,cls='')=>chip(label,"fwSet('"+v+"')",fwOn(v),cls,aria);
 const teePad='<div class="lgPad"><div class="lgLab">Tee shot</div><div class="lgRow lg3">'+quick.map(c=>chip(esc(shortClub(c)),"club('tee',"+names.indexOf(c)+')',e.tee===c,'',c+' off the tee')).join('')+chip('More',"pick('tee')",false,'','Choose another tee club')+'</div>'+
  (par3?'<div class="lgRow">'+yardBtn+'</div>'+hint('This tee shot is your shot into the green.'):
   fairwayLine(e,rows)+'<div class="lgRow lg3">'+fw('L','Left','Fairway missed left')+fw('hit','Hit','Fairway hit','lgGood lgTall')+fw('R','Right','Fairway missed right')+'</div>'+
   '<div class="lgRow lg2">'+fw('X','Other','Fairway missed, side not recorded')+fw('OB','OB','Tee shot out of bounds','lgOb')+'</div>')+lastLine(e.n,e.par)+'</div>';
 const gOn=v=>v==='hit'?e.gir===true:e.gir===false&&e.gmiss===v,g=(v,label,aria,cls='')=>chip(label,"grSet('"+v+"')",gOn(v),cls,aria),gap='<span></span>';
 const greenPad='<div class="lgPad"><div class="lgLab">'+(par3?'Green':'Into the green')+'</div>'+(par3?'':'<div class="lgRow lg2">'+chip(e.app?esc(shortClub(e.app)):'Club',"pick('app')",!!e.app,'','Club into the green'+(e.app?', '+e.app:''))+yardBtn+'</div>')+
  '<div class="lgRow lg3">'+gap+g('Lg','Long','Green missed long')+g('OB','OB','Shot at the green out of bounds','lgOb')+g('L','Left','Green missed left')+g('hit','Hit','Green hit','lgGood')+g('R','Right','Green missed right')+
  (par3?gap:chip('No<br>shot','noShot()',!!e.noshot,'lgNs','No shot at the green'))+g('S','Short','Green missed short')+gap+'</div></div>';
 const next=lastIn?'':f.holes[at+1].sourceRef||f.holes[at+1].n;
 sheet('Hole '+e.n,
  '<div class="lgPlan"><div class="lgPlanText">'+(p?.play?'<b>Your plan</b><span>'+plain(p.play)+'</span>':'<b>Hole map</b><span>Tee to green · '+e.yards+' yd</span>')+'</div>'+btn('Hole guide'+ico('chevron',15),'guide()','lgGuide','Hole guide for hole '+e.n)+'</div>'+
  '<div><div class="lgLab">Score</div><div class="lgRow lg5">'+scores+'</div>'+(ui.more?stepper:'')+'</div>'+
  '<div><div class="lgLab">Putts</div><div class="lgRow lg5">'+putts+'</div></div>'+
  (e.putts>0&&D.puttDist?'<div><div class="lgLab">Putt you holed · feet</div><div class="lgRow lg7">'+D.puttDist.map(x=>chip(esc(x.lab),"setPm('"+x.k+"')",e.pm===x.k&&!e.gimme,'lgMade','Holed from '+x.name)).join('')+chip('Given','setGimme()',!!e.gimme,'lgMade','The last putt was given')+'</div></div>':'')+
  '<div class="lgPads">'+teePad+greenPad+'</div>'+
  (ui.note?'<textarea class="lgNote" rows="2" maxlength="400" placeholder="Note for this hole" aria-label="Note for hole '+e.n+'" oninput="playX.note(this.value)">'+esc(e.note||'')+'</textarea>':'')+
  '<div class="lgFoot">'+(ui.undo?'<div class="lgUndo"><span>Hole '+ui.undo.n+' saved · '+ui.undo.row.s+', '+(NAMES[ui.undo.row.s-ui.undo.row.par]||fmt(ui.undo.row.s-ui.undo.row.par))+'</span>'+btn('Undo','undo()','','Undo saving hole '+ui.undo.n)+'</div>':'')+'<div class="lgSaveRow">'+btn((e.note?.trim()?ico('check',16):'')+'Note','noteOpen()','btn alt',e.note?.trim()?'Note for this hole, written':'Add a note for this hole')+btn(ico('check',18)+(logged?'Update hole':lastIn?'Save & review':'Save · Hole '+esc(next)),'commit()','btn')+'</div></div>'+
  (rows.length&&!logged?'':'<div class="lgAfter">'+(rows.length?'':hint('One tap per row. Only the score is needed. Anything you skip stays blank.'))+(logged?btn('Clear this hole','clearScore()','plyLink'):'')+'</div>'),null,{top,cls:'lgFull'})
}
// No putt means nothing was holed and nothing could be given, so the made-putt answer goes with it, as in Classic.
const tidy=()=>{const e=editor;if(!e.putts){delete e.pm;delete e.gimme}};
function setScore(v){const e=editor;e.s=v;ui.more=false;if(e.putts!=null)e.putts=Math.min(e.putts,Math.max(0,e.s-1));tidy();drawScore()}
// The fifth chip starts at par plus three and opens the stepper, which also reaches an eagle.
function more(){const e=editor,d=e.s-e.par;if(d>=-1&&d<=2){e.s=e.par+3;ui.more=true}else ui.more=!ui.more;drawScore()}
function setPutts(v){const e=editor;e.putts=e.putts===v||(v===4&&e.putts>4)?null:v;tidy();drawScore()}
// The length of the putt that went in, or Given when nobody made him hit it. One slot: picking either clears the other.
function setPm(k){const e=editor;if(e.pm===k&&!e.gimme)delete e.pm;else{e.pm=k;delete e.gimme}drawScore()}
function setGimme(){const e=editor;if(e.gimme)delete e.gimme;else{e.gimme=true;delete e.pm}drawScore()}
// The hole on one sheet: the photo or drawing with the tee-to-green line, the card's numbers and the plan. Back returns to the hole with its taps intact.
function guide(){
 const e=editor,i=course().holes.findIndex(h=>h.n===e.n),h=course().holes[i],d=pathData(i),y=tee().yards[i],p=brief()?.holes.find(x=>x.n===e.n),mark=q=>q.map(x=>x.join(',')).join(' '),[fx,fy]=d.p.at(-1),[tx,ty]=d.p[0];
 const line=(k,v)=>v?'<div class="lgGRow"><small>'+k+'</small><span>'+plain(v)+'</span></div>':'';
 sheet('Hole '+esc(h.sourceRef||e.n)+' guide',
  '<svg class="lgMap" viewBox="0 0 390 385" role="img" aria-label="Tee to green, '+y+' yards">'+(d.image?.yardsPerUnit?CaddieRange.ground(d.image,'logGrass'):d.image?'<image width="390" height="385" href="'+d.image.src+'" preserveAspectRatio="none"/>'+outlines(d.image):'<rect width="390" height="385" fill="#0c3229"/>'+blueprint(d,y))+
  '<g fill="none"><polyline points="'+mark(d.p)+'" stroke="#183615" stroke-width="6" opacity=".74"/><polyline points="'+mark(d.p)+'" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 5"/><circle cx="'+tx+'" cy="'+ty+'" r="7" fill="white"/><circle cx="'+fx+'" cy="'+fy+'" r="7" fill="var(--path)" stroke="#081912" stroke-width="2"/></g></svg>'+
  satellite(d.image)+numbers([['Par',e.par],['Yards',y],['Index',h.si??'—']])+
  (p&&(p.play||p.leaves||p.avoid||p.note||(p.why||[]).length)?'<div class="lgGPlan">'+line('Play',p.play)+line('Leaves',p.leaves)+line('Avoid',p.avoid)+line('Note',p.play?'':p.note)+(p.why||[]).map(w=>line('Why',w)).join('')+'</div>':hint('No plan on file for this hole.'))+
  hint(mapNote()+' Verify the playing distance on site.'),'drawScore()')
}
function change(k,delta){
 const e=editor;
 if(k==='s')e.s=Math.min(99,Math.max(1,e.s+delta));
 if(k==='putts')e.putts=(e.putts??0)+delta;
 if(e.putts!=null)e.putts=Math.max(0,Math.min(e.s-1,e.putts));tidy();drawScore()
}
function tick(k,v){const e=editor;e[k]=v;if(k==='fw'&&v!==false)delete e.fmiss;if(k==='gir'&&v!==false){delete e.gmiss;if(v)delete e.noshot}drawScore()}
// A second tap on a lit chip clears it. Other is a miss with no side, as in Classic.
function fwSet(v){const e=editor,lit=v==='hit'?e.fw===true:e.fw===false&&(v==='X'?!e.fmiss:e.fmiss===v);
 if(lit){e.fw=null;delete e.fmiss}else if(v==='hit'){e.fw=true;delete e.fmiss}else{e.fw=false;if(v==='X')delete e.fmiss;else e.fmiss=v}drawScore()}
function grSet(v){const e=editor,lit=v==='hit'?e.gir===true:e.gir===false&&e.gmiss===v;
 if(lit){e.gir=null;delete e.gmiss}else if(v==='hit'){e.gir=true;delete e.gmiss;delete e.noshot}else{e.gir=false;e.gmiss=v}drawScore()}
// No play at the green means the green was missed. It leaves a side alone: a conceded green can still finish short.
function noShot(){const e=editor;if(e.noshot)delete e.noshot;else{e.noshot=true;if(e.gir!==false){e.gir=false;delete e.gmiss}}drawScore()}
function club(k,i,keep){const e=editor,c=D.carries[i]?.club||'';e[k]=!keep&&e[k]===c?'':c;if(!e.app)delete e.app;drawScore()}
function pick(k){const cur=editor[k]||'';sheet(k==='tee'?'Tee club':'Club into the green',D.carries.map((x,i)=>row('<strong>'+esc(x.club)+'</strong>',Number.isFinite(x.carry)?x.carry+' yd':'—',"club('"+k+"',"+i+',1)',x.club===cur)).join('')+row('Not tracked','',"club('"+k+"',-1,1)",!cur),'drawScore()')}
function pickYards(){sheet('Yards to the hole','<div class="lgRow lg2">'+(D.appDist||[]).map(x=>chip(esc(x.lab),"setAy('"+x.k+"')",editor.ay===x.k,'',x.lab+' yards')).join('')+'</div>'+hint('Optional. How far you had for the shot into the green.'),'drawScore()')}
function setAy(k){if(editor.ay===k)delete editor.ay;else editor.ay=k;drawScore()}
function noteOpen(){ui.note=!ui.note;drawScore();if(ui.note)document.querySelector('.lgNote')?.focus()}
// Saving a new hole goes straight on to the next one, so a round is logged without a trip back to the map each time.
// It stops at the map when the next hole already has a score, and at the card after the last hole.
function commit(){
 let a=draft(),existing=!!a.scores[hole().n],saved={...editor},from=a.h;
 if(!saved.note?.trim())delete saved.note;if(!saved.app)delete saved.app;
 a.date=a.date||today();
 a.scores[editor.n]=saved;
 let lastHole=a.h===course().holes.length-1;
 if(!existing&&!lastHole)a.h++;
 notice='Hole '+editor.n+' · '+editor.s+' strokes · '+plus(editor.s-editor.par);
 refresh();
 if(existing)return;
 if(lastHole){card();return}
 if(a.scores[hole().n])return;
 undoNext={n:saved.n,h:from,row:saved};score()
}
// One chance to take a save back. The bar sits over the next hole until its first tap, and Undo reopens the
// hole just saved with every tap as it was, unsaved again. Nothing else is touched.
function undo(){
 const u=ui.undo;if(!u)return;const a=draft();
 delete a.scores[u.n];if(!liveRows().length)delete a.date;a.h=u.h;notice='';refresh();
 editor={...u.row};ui={more:false,note:!!editor.note,start:''};drawScore()
}
function clearScore(){sheet('Clear hole '+editor.n+'?',hint('This removes the recorded strokes and putts from this draft.')+btn('Clear hole','remove()','btn plyWide')+btn('Keep score','drawScore()','btn alt plyWide'))}
function remove(){delete draft().scores[editor.n];if(!liveRows().length)delete draft().date;notice='';refresh()}
// The scorecard: both nines the way a paper card reads, with a circle for a birdie and a square for a bogey.
const MISS={L:'L',R:'R',S:'S',Lg:'Lg',OB:'OB'};
function grid(r,active){
 const f=courses.find(c=>c.id===r.courseID),layout=f?f.holes:r.holes,by=Object.fromEntries(r.holes.map(x=>[x.n,x])),cur=active?hole().n:null;
 const mark=x=>{let d=x.s-x.par;return '<span class="scM'+(d<=-2?' u2':d===-1?' u1':d===1?' o1':d>=2?' o2':'')+'">'+x.s+'</span>'};
 const res=(hit,miss,dead)=>hit==null?'':hit?'<i class="scDot" role="img" aria-label="Hit"></i>':'<b class="scMiss">'+(MISS[miss]||(dead?'NS':'×'))+'</b>';
 const frac=(rows,k)=>{let z=rows.filter(x=>x[k]!=null);return z.length?z.filter(x=>x[k]).length+'/'+z.length:''};
 let out='';
 for(let i=0;i<layout.length;i+=9){
  const part=layout.slice(i,i+9),rows=part.map(h=>by[h.n]).filter(Boolean),name=h=>esc(h.sourceRef||h.n);
  if(!active&&!rows.length)continue;
  const at=h=>(active?' data-n="'+h.n+'"':'')+(h.n===cur?' class="now"':'');
  const line=(label,fn,sum)=>'<tr><th scope="row">'+label+'</th>'+part.map(h=>'<td'+at(h)+'>'+fn(h,by[h.n])+'</td>').join('')+'<td class="scSum">'+sum+'</td></tr>';
  out+='<div class="scNine"><span class="lgLab">'+esc(part[0].sourceNine||(layout.length<=9?'Holes':i===0?'Front nine':i===9?'Back nine':'Holes '+part[0].n+'–'+part.at(-1).n))+'</span><span>Par '+total(part,h=>h.par)+'</span></div>'+
   '<table class="scCard"'+(active?' onclick="playX.cardTap(event)"':'')+'><thead><tr><th scope="col">Hole</th>'+part.map(h=>'<th scope="col"'+at(h)+'>'+(active?'<button type="button" class="plyBtn scH" aria-label="'+(by[h.n]?'Edit':'Log')+' hole '+name(h)+'">'+name(h)+'</button>':name(h))+'</th>').join('')+'<th scope="col">'+(layout.length<=9?'Tot':i===0?'Out':i===9?'In':'Tot')+'</th></tr></thead><tbody>'+
   line('Par',h=>'<span class="scNo">'+h.par+'</span>',total(part,h=>h.par))+
   line('Score',(h,x)=>x?mark(x):'',rows.length?sumS(rows):'')+
   line('Putts',(h,x)=>x?.putts??'',puttSum(rows)??'')+
   line('Tee',(h,x)=>!x?'':x.par===3?'<span class="scNo">–</span>':res(x.fw,x.fmiss),frac(rows,'fw'))+
   line('Green',(h,x)=>x?res(x.gir,x.gmiss,x.noshot):'',frac(rows,'gir'))+'</tbody></table>';
 }
 return out+'<div class="scKey"><span><i class="scM u1"></i>Birdie</span><span><i class="scM o1"></i>Bogey</span><span><i class="scM o2"></i>Double or more</span><span><i class="scDot"></i>Hit</span><span>L R S Lg · miss side</span></div>'
}
function breakdown(r,active=false){
 let rows=r.holes,prior=active?rows.map(s=>[s,last(s.n)?.row]).filter(([,p])=>p):[],gap=total(prior,([s,p])=>s.s-p.s);
 const t=tally(rows),tile=(k,v)=>'<div><small>'+k+'</small><b>'+v+'</b></div>';
 // An OB costs two strokes, as on the Classic finish screen. The pill appears only when one was tapped.
 const pills=(prior.length?'<span class="scPill'+(gap>0?' warn':'')+'">'+(gap===0?'Even with last time here':many(Math.abs(gap),(gap>0?'more':'fewer')+' stroke')+' than last time here')+'</span>':'')+(t.ob?'<span class="scPill warn">'+t.ob+' OB · '+t.ob*2+' penalty strokes</span>':'');
 return '<div class="scTop"><div>'+caption(esc(r.course)+' · '+esc(r.tees)+' tees')+(rows.length?'<p class="scThru">'+plus(diff(rows))+' to par · '+rows.length+' hole'+(rows.length>1?'s':'')+' played</p>':'')+'</div>'+(rows.length?'<strong class="scBig" aria-label="'+r.score+' strokes">'+r.score+'</strong>':'')+'</div>'+
 (rows.length?'<div class="scTiles">'+tile('Fairways',frac(t.fw))+tile('Greens',frac(t.gir))+tile('Putts',t.putts??'—')+tile('Up &amp; down',frac(t.ud))+'</div>'+(pills?'<div class="scPills'+(prior.length&&t.ob?' scPair':'')+'">'+pills+'</div>':''):'')+
 (rows.length||active?grid(r,active):'')+
 (active?hint(rows.length?'Tap a hole to log or edit it. Fairways and greens count only the holes where you tapped them. Putts total once every played hole has a putt count.':'No holes scored yet. Tap a hole to log it.'):'')
}
// Live stats: the same taps, counted. Nothing here is a rate over putts or shots that were not recorded.
function stats(fromHole){
 const r=toRecord(),rows=r.holes,t=tally(rows),n=hole().n,inHole=fromHole===true&&editor&&editor.n===n,back=inHole?'drawScore()':'card()';
 const tile=(k,v,cls='')=>'<div class="'+cls+'"><small>'+k+'</small><b>'+v+'</b></div>',cell=(v,k,cls='')=>'<div class="stK '+cls+'"><b>'+v+'</b>'+k+'</div>',gapEl='<span></span>';
 // Where a green was missed from a playable spot. A green the tee shot took away is set aside, as in Classic, and said so.
 const playable=rows.filter(x=>x.gir===false&&!x.noshot),g=k=>playable.filter(x=>x.gmiss===k).length,ns=rows.filter(x=>x.gir===false&&x.noshot).length,order=Object.keys(SIDE).sort((a,b)=>g(b)-g(a)),lead=g(order[0]);
 const verdict=lead>=2&&lead>g(order[1])?'<div class="stVerdict"><b>'+SIDE[order[0]][0].toUpperCase()+SIDE[order[0]].slice(1)+' is today’s miss</b><span>'+lead+' of your '+many(playable.length,'missed green')+' finished '+SIDE[order[0]]+'.'+(ns?' '+ns+' more had no shot.':'')+'</span></div>':'';
 const mix=[['Birdie',x=>x<0,'var(--good)'],['Par',x=>x===0,'#9cc3a6'],['Bogey',x=>x===1,'#e3a85c'],['Double+',x=>x>1,'var(--bad)']].map(([k,f,c])=>[k,rows.filter(x=>f(x.s-x.par)).length,c]);
 const f=k=>rows.filter(x=>x.fw===false&&x.fmiss===k).length,fOther=rows.filter(x=>x.fw===false&&!x.fmiss).length,gOther=playable.filter(x=>!SIDE[x.gmiss]&&x.gmiss!=='OB').length,gOb=g('OB');
 const extra=[gOb?gOb+' out of bounds':'',ns?ns+' with no shot':'',gOther?gOther+' with no side tapped':''].filter(Boolean).join(' · ');
 const misses=t.fw.n||t.gir.n?'<div class="stCard"><div class="lgLab">Where the misses go</div>'+
  (t.fw.n?'<p class="stSub">Off the tee · '+many(t.fw.n,'hole')+'</p><div class="lgRow lg4">'+cell(f('L'),'Left')+cell(t.fw.hit,'Fairway','hit')+cell(f('R'),'Right')+cell(f('OB'),'OB',f('OB')?'bad dash':'')+'</div>'+(fOther?hint(fOther+' missed with no side tapped.'):''):'')+
  (t.gir.n?'<p class="stSub">Into the green · '+many(t.gir.n,'hole')+'</p><div class="lgRow lg3">'+gapEl+cell(g('Lg'),'Long',lead&&order[0]==='Lg'&&verdict?'bad':'')+gapEl+cell(g('L'),'Left',order[0]==='L'&&verdict?'bad':'')+cell(t.gir.hit,'Hit','hit')+cell(g('R'),'Right',order[0]==='R'&&verdict?'bad':'')+gapEl+cell(g('S'),'Short',order[0]==='S'&&verdict?'bad':'')+gapEl+'</div>'+(extra?hint(extra+'.'):''):'')+'</div>':'';
 // The yards tap, by range: greens hit as a count of the shots that carry both taps, never a rate. Classic's own reader
 // does the counting (approachDist in app.js), so this sheet and the Rounds table cannot disagree. No tap, no card.
 const ad=parent.todayApproachDist?.(rows),yd=k=>(D.appDist||[]).find(x=>x.k===k)?.lab||'';
 const dist=ad?.rows?.length?'<div class="stCard" id="stDist"><div class="stHead"><span class="lgLab">Into the green · by distance</span><b>'+many(ad.n,'shot')+'</b></div>'+
  ad.rows.map(x=>'<div class="stGo"><span>'+esc(yd(x.k))+' yd</span><i>'+(x.girN?'<em style="width:'+Math.round(100*x.hit/x.girN)+'%"></em>':'')+'</i><b>'+(x.girN?x.hit+' of '+x.girN:'—')+'</b></div>').join('')+
  hint('Greens hit, of the shots where you tapped the yards and the green.'+(ad.noshot?' '+ad.noshot+' more had no shot at the green.':''))+'</div>':'';
 // Putting counts only the holes where a putt total was tapped. "Holed from" is a count of putts that went in, never a make rate.
 const pr=rows.filter(x=>x.putts!=null),pt=total(pr,x=>x.putts),one=pr.filter(x=>x.putts===1).length,three=pr.filter(x=>x.putts>=3).length;
 const made=(D.puttDist||[]).map(x=>[x.lab+' ft',pr.filter(h=>h.putts>0&&h.pm===x.k&&!h.gimme).length,'']).concat([['Given',pr.filter(h=>h.putts>0&&h.gimme).length,'given']]).filter(x=>x[1]),top=Math.max(1,...made.map(x=>x[1]));
 const putting=pr.length?'<div class="stCard"><div class="stHead"><span class="lgLab">Putting</span><b>'+(t.putts!=null?many(pt,'putt')+' · '+(pt/pr.length).toFixed(1)+' a hole':many(pt,'putt')+' on '+pr.length+' of '+many(rows.length,'hole'))+'</b></div>'+
  '<div class="scPills">'+(one?'<span class="scPill">'+many(one,'one-putt')+'</span>':'')+(three?'<span class="scPill warn">'+many(three,'three-putt')+'</span>':'<span class="scPill">No three-putts</span>')+'</div>'+
  (made.length?'<p class="stSub">Holed from</p>'+made.map(([k,v,cls])=>'<div class="stBar '+cls+'"><span>'+k+'</span><i><em style="width:'+Math.round(100*v/top)+'%"></em></i><b>'+v+'</b></div>').join(''):hint('Tap the length of the putt you holed and it shows here.'))+'</div>':'';
 const prior=rows.map(s=>[s,last(s.n)?.row]).filter(([,p])=>p),then=total(prior,([,p])=>p.s),now=total(prior,([s])=>s.s),gap=now-then;
 const versus=prior.length?'<div class="stCard stVs"><div><div class="lgLab">Against last time here</div><p class="stSub">Same '+many(prior.length,'hole')+' · '+then+' then, '+now+' today</p></div><div class="stDiff'+(gap>0?' warn':'')+'"><b>'+(gap===0?'E':(gap>0?'+':'−')+Math.abs(gap))+'</b>'+(Math.abs(gap)===1?'stroke':'strokes')+'</div></div>':'';
 sheet('Live stats',caption('Thru '+rows.length+' · '+esc(r.course)+' · '+esc(r.tees))+
  (rows.length?verdict+'<div class="scTiles">'+tile('To par',plus(diff(rows)),'stLead')+tile('Fairways',frac(t.fw))+tile('Greens',frac(t.gir))+tile('Up &amp; down',frac(t.ud))+'</div>'+
   '<div class="stCard"><div class="lgLab">Scoring</div><div class="stMix" role="img" aria-label="'+mix.map(([k,v])=>v+' '+k).join(', ')+'">'+mix.filter(x=>x[1]).map(([,v,c])=>'<i style="flex:'+v+';background:'+c+'"></i>').join('')+'</div><div class="stLegend">'+mix.map(([k,v,c])=>'<span><i style="background:'+c+'"></i>'+k+' <b>'+v+'</b></span>').join('')+'</div></div>'+
   misses+dist+putting+versus:hint('No holes scored yet. Log a hole and your stats build here.'))+
  '<div class="scActs scTwo">'+btn('Scorecard','card('+(inHole?'true':'')+')','btn alt')+(inHole?btn('Back to hole '+esc(hole().sourceRef||n),'drawScore()','btn'):btn((draft().scores[n]?'Edit hole ':'Log hole ')+esc(hole().sourceRef||n),'score()','btn'))+'</div>',back,{cls:'scTall'})
}
function cardTap(ev){let n=ev.target.closest('[data-n]')?.dataset.n;if(n)edit(+n)}
function edit(n){draft().h=course().holes.findIndex(h=>h.n===n);refresh();score()}
// Opened from the hole logger, Back returns to the hole with its taps intact.
function card(fromHole){
 let a=toRecord(),n=hole().n,back=fromHole===true&&editor&&editor.n===n?'drawScore()':'',done=a.holes.length>=course().holes.length;
 sheet('Scorecard',breakdown(a,true)+(S.saved.length?row('Saved rounds',S.saved.length,'archive()'):'')+hint(volatile?'Scores are available in this tab only.':'Drafts and finished rounds stay in this browser.')+(a.holes.length?btn('Discard this round','confirmDiscard()','plyLink'):'')+
  '<div class="scActs'+(a.holes.length?done?' scTwo':' scThree':'')+'">'+(a.holes.length?btn('Live stats','stats('+(back?'true':'')+')','btn alt'):'')+(done?btn('Finish & save round','confirmFinish()','btn'):btn((draft().scores[n]?'Edit hole ':'Log hole ')+esc(hole().sourceRef||n),back||'score()','btn')+(a.holes.length?btn('Finish','confirmFinish()','btn alt','Finish and save round'):btn('Choose a hole','holes()','btn alt')))+'</div>',back,{cls:'scTall'})
}
function confirmFinish(){
 let a=toRecord();
 sheet('Finish round?',caption(esc(a.course))+numbers([['Holes',a.holes.length],['Strokes',a.score],['Putts',a.putts??'—']])+hint('Save only these '+a.holes.length+' played holes and start a blank scorecard for this tee. '+(volatile?'Storage is unavailable. Closing the tab will remove this round.':'You can revisit the finished round on this device.'))+btn('Finish round','finish()','btn plyWide')+btn('Keep playing','card()','btn alt plyWide'))
}
function finish(){let r=toRecord();if(!r.holes.length)return;
 const a=draft();a.todayId=a.todayId||crypto.randomUUID();remember();
 Object.assign(r,{todayId:a.todayId,live:true,rating:tee().rating,slope:tee().slope});
 if(!parent.todayFinish(r)){toast('Draft kept. Reopen Today to check the latest saved cards.');return}
 S.saved.push(r);pins={};delete S.drafts[key()];notice='Round saved · '+r.score+' strokes · '+plus(r.score-r.par);refresh();viewSaved(S.saved.length-1)}
function archive(){sheet('Saved rounds',hint(volatile?'Current tab only':'Stored only in this browser.')+S.saved.map((r,i)=>row('<strong>'+esc(r.course)+'</strong><small>'+dt(r.date)+' · '+r.holes.length+' holes · '+esc(r.tees)+'</small>',r.score+' ('+plus(r.score-r.par)+')','viewSaved('+i+')')).reverse().join(''))}
function viewSaved(i){let r=S.saved[i];sheet('Round · '+dt(r.date),breakdown(r)+btn('All saved rounds','archive()','btn alt plyWide')+btn('Delete this round','confirmDelete('+i+')','plyLink'),'archive()',{cls:'scTall'})}
// Deleting a finished round is his call alone, asked for here and confirmed. It comes out of Classic's cards by the
// id Play gave it, then out of this list. A round Classic refuses to remove stays in both.
function confirmDelete(i){let r=S.saved[i];sheet('Delete this round?',caption(esc(r.course)+' · '+dt(r.date))+numbers([['Holes',r.holes.length],['Strokes',r.score],['To par',plus(r.score-r.par)]])+hint('This removes the round from your scorecards and your stats, in Today and in Classic. It cannot be undone.')+btn('Delete round','deleteSaved('+i+')','btn plyWide lgDanger')+btn('Keep it','viewSaved('+i+')','btn alt plyWide'),'viewSaved('+i+')')}
function deleteSaved(i){let r=S.saved[i];if(!r)return;
 if(r.todayId&&!parent.todayDeleteRound?.(r.todayId)){sheet('Not deleted',hint('The round is still saved. Close Today, open it again and try once more.')+btn('Back to the round','viewSaved('+i+')','btn plyWide'),'viewSaved('+i+')');return}
 S.saved.splice(i,1);notice='Round deleted';refresh();if(S.saved.length)archive()}
window.playX={openShotPlan,rangeAction,rangeTap,close,tees,changeTee,search,chooseCourse,prefs,holePick,holes,ironPicker,use,aim,point,score,change,commit,tick,card,drawScore,edit,archive,viewSaved,finish,confirmFinish,updateTarget,clearScore,remove,setScore,more,setPutts,fwSet,grSet,noShot,club,pick,pickYards,setAy,noteOpen,cardTap,setPm,setGimme,guide,stats,jump,confirmDiscard,discard,undo,confirmDelete,deleteSaved,note:v=>editor.note=v,teeClub:v=>editor.tee=v,bag:n=>go('bag',{target:n})};
for(const k of ['setScore','more','setPutts','fwSet','grSet','noShot','club','pick','pickYards','setAy','noteOpen','setPm','setGimme','change','tick','guide','holes','card','stats']){const f=playX[k];playX[k]=(...a)=>{if(ui.undo)ui.undo=null;return f(...a)}}
views.play=arg=>{
 if(arg){
  let i=typeof arg.course==='number'?arg.course:courses.findIndex(c=>[c.id,c.name,c.shortName].includes(arg.course));
  if(i>=0&&courses[i])S.course=i;
  let idx=course().holes.findIndex(h=>h.n===Number(arg.hole));
  if(idx>=0)draft().h=idx;
  let c=clubs.findIndex(x=>x.club.toLowerCase()===String(arg.club||'').toLowerCase());
  if(c>=0)draft().plan[hole().n]=choose(c);
  remember();
 }
 return '<section class="pane plyFirst">'+map()+clubInfo()+'<button class="cc-finder plyPrep" data-course="'+esc(course().name)+'" onclick="parent.todayPrep(this.dataset.course)">Round prep · '+esc(course().shortName)+' '+ico('arrow',16)+'</button><p class="cc-note">Your hole-by-hole plan for this course. Opens in Classic; a course with no plan opens the Round prep list.</p>'+'<button class="cc-finder" onclick="parent.todayExit(\'live\')">Full scorecard in Classic '+ico('arrow',16)+'</button><p class="cc-note">Classic shows this same round. You log it here.</p>'+'<dialog aria-labelledby="plySheetName" id="plySheet"></dialog></section><section class="pane plySecond">'+planPanel()+'</section>'
};
document.head.insertAdjacentHTML('beforeend',`<style>
.plyFirst,.plySecond,#plySheet{font-variant-numeric:tabular-nums;--path:#ffdd7c;--plyWhite:#fffaf0;min-width:0}
.dark .plyFirst,.dark .plySecond,.dark #plySheet{--path:#d4ff51}
#view .pane.plyFirst{padding-top:0}
.plyBtn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;gap:6px;cursor:pointer;color:inherit;line-height:1.25;font:inherit;padding:0;background:transparent;border:none;touch-action:manipulation}
.plyBtn[hidden]{display:none!important}.plyBtn svg,.plyRoute>svg{flex:none}.plyBtn:focus-visible,.plyAim input:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}

.swSatellite{display:flex;align-items:center;justify-content:space-between;gap:5px;margin:5px 0;font:600 13px/1.2 system-ui,sans-serif;color:inherit}
.swSatellite a{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:44px;flex:1;padding:0 5px;border-radius:10px;background:#124539;color:#fff;text-decoration:none;white-space:nowrap}
.swSatellite a:last-child{background:#dcefd8;color:#133d30}
.swSatellite a:focus-visible{outline:3px solid #769eef;outline-offset:1px}
.plyHero{position:relative;isolation:isolate;margin:0 calc(-1 * var(--pad));height:clamp(217px,calc(100dvh - 263px),495px);background:radial-gradient(ellipse at 25% 25%,#1f573f,#082b24);overflow:hidden;color:#fffdf5}
/* Reserve the satellite row without pushing Log hole under the bottom bar. */
#view .plyFirst .plyHero:has(+ .swSatellite){height:clamp(234px,calc(100dvh - 327px),540px)}
.plyHero:after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 75% 82% at 0% 0%,#071f19f7 5%,#0b281f9b 47%,transparent 90%),linear-gradient(180deg,#0516108c,transparent 32%,transparent 68%,#03161282);pointer-events:none}
.plyHero .plyMap{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;touch-action:manipulation}
.plyFlag{position:absolute;transform:translate(-3px,-95%);z-index:1;pointer-events:none;filter:drop-shadow(0 1px 2px #12220cc9)}
.plyMapTitle{pointer-events:none;position:absolute;z-index:1;top:7px;left:var(--pad);text-shadow:0 2px 12px #081c0c}
.plyMapTitle .plyCourse{font:400 clamp(21px,6.7vw,29px)/1.05 var(--serif);pointer-events:auto;letter-spacing:-.04em;text-align:left;justify-content:flex-start;max-width:min(250px,calc(100vw - 98px));text-shadow:inherit;color:#fff}
.plyMapTitle .plyMapSub{display:flex;font:600 13px/1.24 var(--sans);letter-spacing:.005em;color:#fcfffc;pointer-events:auto;max-width:165px;margin:0 0 -3px;text-shadow:inherit;min-height:36px;justify-content:flex-start;text-align:left}
.plyDistance{display:flex;align-items:baseline;gap:7px;margin-top:7px;font:400 clamp(48px,10dvh,72px)/.96 var(--serif);letter-spacing:-.055em}
.plyDistance span{font:600 15px var(--sans);letter-spacing:0;color:var(--path)}
.plyStep{position:absolute;z-index:1;bottom:11px;display:flex;align-items:center;border:1px solid #ffffff4a;border-radius:26px;background:#0b201aca;backdrop-filter:blur(12px);box-shadow:0 3px 13px #0310094d;color:white}

.plyStep{right:var(--pad)}.plyStep button{min-width:44px;font:700 14px var(--sans);color:white}.plyStep .plyJump{min-width:62px;max-width:89px;line-height:1.05}
.plyFirst .plyClub{display:flex;width:100%;text-align:left;justify-content:space-between;padding:12px 1px;line-height:1.25}
.plyClub>span{display:grid;gap:2px;flex:1}.plyClub>span:first-child{flex:1.65}.plyClub>span+span{border-left:1px solid var(--line);padding-left:11px}
.plyClub strong{display:flex;align-items:center;gap:4px;font:400 22px/1.18 var(--serif);letter-spacing:-.04em}.plyClub>span:first-child strong{color:var(--accent)}.plyClub small,.plyMetrics small,.plyRoute small{display:block;letter-spacing:.045em;font:600 12px var(--sans);color:var(--muted)}
.plyClub strong small{align-self:end;margin-bottom:2px;letter-spacing:0}
.plyActions{display:grid;grid-template-columns:1.23fr 1fr;gap:8px}.plyFirst .plyBtn.btn,.plySecond .plyBtn.btn,#plySheet .plyBtn.btn{background:var(--button);color:var(--btnink);font-weight:700;font-size:15px;min-height:46px;border-radius:13px}.plyFirst .plyBtn.btn.alt,#plySheet .plyBtn.btn.alt{background:var(--sub);color:var(--ink);border:1px solid var(--line)}
.plyFirst .plyHint{margin-top:5px}.plyStatus{margin-top:5px;font-size:14px;font-weight:700;color:var(--good)}
.plyHeading{margin:5px 0 16px;font:400 26px/1.13 var(--serif);max-width:calc(100% - 50px);letter-spacing:-.035em}.plyCap{font:700 11px/1.4 var(--sans);text-transform:uppercase;letter-spacing:.13em;color:var(--accent)}.plyTitle{margin:22px 0 5px;font:400 23px/1.2 var(--serif);letter-spacing:-.03em}.plyHint{margin:7px 0;color:var(--muted);font:400 13px/1.42 var(--sans)}.plyHint a{color:inherit}
.plyRoute,.plyMetrics{display:flex;align-items:center;justify-content:space-around;gap:5px;padding:16px 11px;border-radius:14px;background:var(--solid);color:var(--on)}
.plyRoute small{color:inherit;opacity:.8}.plyRoute>div,.plyMetrics>div{flex:1;text-align:center;min-width:0}.plyRoute strong,.plyMetrics b{display:block;font:400 20px/1.16 var(--serif);letter-spacing:-.05em;margin:4px auto 3px}.plyRoute span{font-size:13px}.plyRoute>svg{opacity:.65}
.plyMetrics{margin:10px 0;padding:10px 6px;background:var(--sub);color:var(--ink)}.plyMetrics>div+div{border-left:1px solid var(--line)}.plyMetrics b{font-size:23px}
.plyAdvice{font:500 15px/1.4 var(--sans);margin:10px 0 4px}.plyLink.plyBtn{font:700 15px var(--sans);color:var(--accent)}.plyAim,.plyPrior{padding:15px 0;border-top:1px solid var(--line);margin-top:10px}.plyBetween,.plyAdjust,.plyToggle,.plySheetHead{display:flex;align-items:center;justify-content:space-between;gap:8px}.plyBetween output{font:400 23px var(--serif);color:var(--accent)}
.plyAim input{display:block;width:100%;margin:0;height:38px;accent-color:var(--accent);cursor:pointer}.plyAim .plyHint{margin:0}
.plyRow.plyBtn{width:100%;text-align:left;padding:12px 0;border-bottom:1px solid var(--line);gap:7px;justify-content:space-between}.plyRow>span{flex:1;min-width:0}.plyRow small{display:block;font-size:13px;color:var(--muted);margin-top:2px}.plyRow>b{font-weight:500;font-size:14px}.plyRow.isOn{color:var(--accent)}
#plySheet{background:var(--bg);color:var(--ink);border-radius:24px 24px 0 0;border:1px solid var(--line);padding:0 var(--pad) 22px;margin:auto auto 0;width:100%;max-width:510px;max-height:calc(100dvh - 120px);overflow:auto;overscroll-behavior:contain}
#plySheet{--wash:#e5efdf;--alert:#fbe6dc;--tint:#136647;--warn:#9c3413}.dark #plySheet{--wash:#213828;--alert:#42281f;--tint:var(--good);--warn:var(--bad)}
#plySheet::backdrop{background:#03130fa1;backdrop-filter:blur(4px)}.plySheetHead{position:sticky;top:0;z-index:3;background:var(--bg);padding:9px 0;border-bottom:1px solid var(--line)}.plySheetContent{padding-top:13px}.plySheetHead h2{flex:1;min-width:0;font:400 24px/1.1 var(--serif);letter-spacing:-.03em}
.plyI.plyBtn{background:var(--sub);border-radius:50%;width:44px;flex:none}
.plyAdjust,.plyToggle{min-height:57px;border-bottom:1px solid var(--line);font:600 14px var(--sans)}.plyAdjust b{flex:1}.plyAdjust strong{text-align:center;width:33px;font:400 24px var(--serif)}
.plyChoices{display:flex;gap:4px}.plyChoices button{min-width:45px;font-size:14px;border-radius:12px}.plyChoices button.isOn,.plyGrid .plyBtn.isOn{background:var(--button);color:var(--btnink)}.plyToggle select,.plyFind{background:var(--paper);color:inherit;padding:8px;font:400 16px var(--sans);border:1px solid var(--line);border-radius:10px;height:44px}.plyToggle select{max-width:64%}.plyFind{width:100%}
.plyWide{width:100%;margin-top:12px}.plySave.plyBtn{position:sticky;bottom:8px;box-shadow:0 8px 0 10px var(--bg)}.plyGrid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:8px 0 14px}.plyGrid button{display:flex;flex-direction:column;background:var(--sub);border-radius:11px;min-height:55px;gap:1px;font-size:16px}.plyGrid .logged{box-shadow:inset 0 0 0 1px var(--accent)}.plyGrid small{font-size:11px}
@media(max-width:679px){#plySheet.lgFull{max-height:100dvh;height:100dvh;border-radius:0;border:0}#plySheet.lgFull[open]{display:flex;flex-direction:column}.lgFull .lgTop{padding-top:calc(var(--top) + 12px)}}
#plySheet.scTall{max-height:calc(100dvh - var(--top) - 14px);padding-bottom:0}#plySheet.lgFull{padding-bottom:0}
.lgFull .plySheetContent{flex:1 0 auto;display:flex;flex-direction:column;gap:12px;padding-top:12px}
.lgTop{position:sticky;top:0;z-index:3;flex:none;margin:0 calc(-1 * var(--pad));padding:12px var(--pad);background:var(--solid);color:var(--on)}
.lgTopRow{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.lgTitle{min-width:0}
.lgEye{font:700 11px/1.3 var(--sans);letter-spacing:.11em;text-transform:uppercase;opacity:.85}.lgTop h2{font:400 33px/1.1 var(--serif);letter-spacing:-.04em;color:inherit}.lgSub{font:500 14px/1.3 var(--sans);opacity:.92}
.lgTopSide{display:flex;flex-direction:column;align-items:flex-end;gap:7px;flex:none}.lgRun{background:#c9e265;color:#123c31;border-radius:11px;padding:3px 11px;font:700 12px var(--sans);white-space:nowrap}.lgRun b{font:600 21px/1.2 var(--serif);margin-right:5px}
.lgTopBtns{display:flex;gap:6px}.lgTop .plyBtn{border:1.5px solid #ffffff59;border-radius:12px;padding:0 13px;font:700 14px var(--sans)}.lgTop .plyBtn.lgX{width:44px;padding:0}
.lgProg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:3px;margin-top:10px}.lgProg i{height:5px;border-radius:3px;background:#ffffff38}.lgProg .done{background:#c9e265}.lgProg .now{background:#fff}
.lgPlan{display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:3px 4px 3px 12px}.lgPlanText{min-width:0;display:flex;flex-direction:column}.plyBtn.lgGuide{flex:none;gap:2px;padding:0 6px;font:700 13px var(--sans);color:var(--accent);white-space:nowrap}
.lgPlan b{font:700 11px/1.4 var(--sans);letter-spacing:.11em;text-transform:uppercase;color:var(--accent)}.lgPlan span{font:500 14px/1.3 var(--sans);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.lgLab{font:700 11px/1.3 var(--sans);letter-spacing:.11em;text-transform:uppercase;color:var(--muted);margin-bottom:6px}
.lgRow{display:grid;gap:8px}.lg5{grid-template-columns:repeat(5,minmax(0,1fr))}.lg3{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.lg2{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.plyBtn.lgChip{background:var(--paper);border:1.5px solid var(--line);border-radius:12px;min-height:44px;min-width:0;font:600 14px/1.15 var(--sans);text-align:center}
.plyBtn.lgChip.isOn{background:var(--button);border-color:var(--button);color:var(--btnink)}.plyBtn.lgChip.lgGood.isOn{background:var(--good);border-color:var(--good);color:var(--bg)}
.plyBtn.lgChip.lgOb{border-style:dashed;border-color:var(--bad);color:var(--bad)}.plyBtn.lgChip.lgOb.isOn{border-style:solid;background:var(--bad);color:var(--bg)}
.plyBtn.lgChip.lgNs{font-size:12px}.plyBtn.lgChip.lgTall{min-height:52px}
.plyBtn.lgScore{flex-direction:column;gap:0;min-height:62px;border-radius:14px}.lgScore b{font:600 23px/1.12 var(--serif)}.lgScore small{font:600 11px/1.25 var(--sans)}.plyBtn.lgPutt{min-height:48px;font-size:17px}
.lgStep{display:flex;align-items:center;justify-content:center;gap:18px;margin-top:8px}.lgStep strong{min-width:34px;text-align:center;font:400 26px var(--serif)}
.lgPads{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.lgPad{background:var(--paper);border:1px solid var(--line);border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:6px;min-width:0}.lgPad .lgLab{margin:0 0 1px}.lgPad .lgChip{background:var(--bg);font-size:13px}.lgPad .plyHint{margin:2px 0 0}.lgFw{display:flex;flex-direction:column;gap:1px;padding:2px 2px 0;font:500 12px/1.3 var(--sans);color:var(--muted)}.lgFw b{font:700 13px/1.3 var(--sans);color:var(--ink)}.lgFw.isHit b{color:var(--good)}.lgFw.isMiss b{color:var(--bad)}
.lgNote{width:100%;min-height:64px;font:400 16px/1.4 var(--sans);background:var(--paper);color:inherit;border:1px solid var(--line);border-radius:12px;padding:9px 11px;resize:none}
.lgFoot{margin-top:auto;position:sticky;bottom:0;background:var(--bg);padding:8px 0 max(8px,var(--low))}.lgAfter{text-align:center;margin-top:-12px;padding-bottom:calc(10px + var(--low))}.lgSaveRow{display:grid;grid-template-columns:92px 1fr;gap:8px}#plySheet .lgSaveRow .plyBtn.btn{min-height:54px;font-size:17px}.lgAfter .plyHint{margin:0}
.scTop{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}.scThru{font:600 14px/1.3 var(--sans);margin-top:2px}.scBig{flex:none;white-space:nowrap;font:400 44px/.95 var(--serif);letter-spacing:-.04em}
.scTiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:10px 0 4px}.scTiles>div{background:var(--paper);border:1px solid var(--line);border-radius:13px;padding:7px 2px;text-align:center;min-width:0}.scTiles small{display:block;font:600 11px/1.3 var(--sans);color:var(--muted)}.scTiles b{font:600 21px/1.2 var(--serif)}
.scNine{display:flex;justify-content:space-between;align-items:baseline;margin:12px 0 5px;font:500 12px var(--sans);color:var(--muted)}.scNine .lgLab{margin:0}
.scCard{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0;background:var(--paper);border:1px solid var(--line);border-radius:13px;overflow:clip;font:500 13px/1 var(--sans);text-align:center}
.scCard th,.scCard td{height:33px;padding:0;border-bottom:1px solid var(--line);font-weight:500}.scCard tbody tr:last-child>*{border-bottom:0}.scCard thead th{font-weight:700}
.scCard th:first-child{width:17%;text-align:left;padding-left:8px;font:600 12px var(--sans);color:var(--muted)}.scCard thead th:last-child{width:13%;font:700 11px var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.scCard .now{background:color-mix(in srgb,var(--good) 15%,transparent)}.scCard [data-n]{cursor:pointer}.plyBtn.scH{width:100%;font:700 13px var(--sans)}.scSum{font:600 15px var(--serif)}.scNo{color:var(--muted)}
.scM{display:inline-grid;place-items:center;box-sizing:border-box;width:24px;height:24px;font:600 15px/1 var(--serif)}.scM.u1,.scM.u2{border:1.5px solid var(--good);border-radius:50%;color:var(--good)}.scM.u2{outline:1.5px solid var(--good);outline-offset:1px}.scM.o1{border:1.5px solid var(--bad);border-radius:3px;color:var(--bad)}.scM.o2{border:4px double var(--bad);border-radius:3px;color:var(--bad)}
.scDot{display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--good)}.scMiss{font:700 11px var(--sans);color:var(--bad)}
.scKey{display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;margin:9px 0 2px;font:400 12px/1.3 var(--sans);color:var(--muted)}.scKey span{display:inline-flex;align-items:center;gap:5px}.scKey .scM{width:13px;height:13px}.scKey .scM.o2{border-width:3px}
.lgTop .plyBtn.lgStrip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) 16px;align-items:center;width:100%;min-height:46px;margin-top:10px;padding:0 6px 0 2px;border:0;border-radius:12px;background:#ffffff1c;font:inherit;text-align:center}.lgStrip span{display:flex;flex-direction:column;min-width:0}.lgStrip small{font:600 11px/1.25 var(--sans);opacity:.88}.lgStrip b{font:600 17px/1.15 var(--serif)}
.lg7{grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.lg4{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.plyBtn.lgChip.lgMade{font-size:12px}
.lgWas{margin-top:auto;min-height:40px;display:flex;flex-direction:column;justify-content:center;border-top:1px solid var(--line);padding-top:4px;font:400 12px/1.3 var(--sans);color:var(--muted)}.lgWas b{color:var(--ink);font-weight:700}
.lgMap{display:block;width:100%;height:auto;border-radius:14px;--path:#ffdd7c}.lgGPlan{display:grid;gap:7px;margin:10px 0}.lgGRow{display:grid;grid-template-columns:58px minmax(0,1fr);gap:8px;font:400 14px/1.35 var(--sans)}.lgGRow small{font:700 11px/1.7 var(--sans);letter-spacing:.09em;text-transform:uppercase;color:var(--muted)}
.scPills{display:flex;flex-wrap:wrap;gap:7px;margin:6px 0}.scPill{background:var(--wash);color:var(--tint);border-radius:10px;padding:6px 10px;font:600 12px/1.25 var(--sans)}.scPill.warn{background:var(--alert);color:var(--warn)}.scPair .scPill{flex:1 1 0;min-width:0}
.stVerdict{background:var(--alert);border:1px solid var(--bad);border-radius:14px;padding:9px 12px;color:var(--warn);margin-top:8px}.stVerdict b{display:block;font:600 18px/1.2 var(--serif)}.stVerdict span{font:500 13px/1.3 var(--sans)}
.scTiles .stLead{background:var(--solid);border-color:var(--solid);color:var(--on)}.scTiles .stLead small{color:inherit}
.stCard{background:var(--paper);border:1px solid var(--line);border-radius:16px;padding:12px;margin-top:10px}.stSub{font:600 12px/1.3 var(--sans);color:var(--muted);margin:8px 0 6px}.stHead{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.stHead b{font:600 13px var(--sans)}.stHead .lgLab{margin:0}
.stMix{display:flex;gap:2px;height:14px;margin:8px 0;border-radius:8px;overflow:hidden}.stLegend{display:flex;flex-wrap:wrap;gap:3px 14px;font:400 12px/1.3 var(--sans);color:var(--muted)}.stLegend span{white-space:nowrap}.stLegend i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px}.stLegend b{color:var(--ink)}
.stK{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:44px;min-width:0;background:var(--bg);border:1px solid var(--line);border-radius:12px;font:600 12px/1.2 var(--sans);color:var(--muted)}.stK b{font:600 18px/1.1 var(--serif);color:var(--ink)}.stK.hit{background:var(--wash);color:var(--tint)}.stK.hit b{color:var(--tint)}.stK.bad{background:var(--alert);border-color:var(--bad);color:var(--warn)}.stK.bad b{color:var(--warn)}.stK.dash{border-style:dashed}
.stGo{display:grid;grid-template-columns:76px minmax(0,1fr) 44px;align-items:center;gap:8px;min-height:24px;font:400 13px var(--sans)}.stGo i{display:block;height:10px;border-radius:6px;background:color-mix(in srgb,var(--muted) 18%,transparent)}.stGo em{display:block;height:10px;border-radius:6px;background:var(--good)}.stGo b{text-align:right;white-space:nowrap}
.stBar{display:grid;grid-template-columns:58px minmax(0,1fr) 18px;align-items:center;gap:8px;min-height:24px;font:400 13px var(--sans)}.stBar i{display:block}.stBar em{display:block;height:10px;border-radius:6px;background:var(--good)}.stBar.given em{background:var(--muted);opacity:.45}.stBar b{text-align:right}
.stVs{display:flex;align-items:center;justify-content:space-between;gap:10px}.stVs .lgLab{margin:0}.stVs .stSub{margin:2px 0 0;font-weight:500}.stDiff{flex:none;background:var(--wash);color:var(--tint);border-radius:12px;padding:6px 12px;text-align:center;font:600 11px var(--sans)}.stDiff b{display:block;font:600 20px/1.1 var(--serif)}.stDiff.warn{background:var(--alert);color:var(--warn)}
.scActs.scThree{grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) 84px}.scActs.scTwo{grid-template-columns:minmax(0,1fr) minmax(0,1.6fr)}
@media(max-width:384px){.lg7{grid-template-columns:repeat(4,minmax(0,1fr))}#plySheet .scActs.scThree .plyBtn.btn{font-size:14px}}
@media(max-height:800px) and (max-width:679px){.lgFull .plySheetContent{gap:8px;padding-top:9px}.plyBtn.lgScore{min-height:54px}.plyBtn.lgPutt{min-height:44px}.plyBtn.lgChip.lgTall{min-height:44px}.lgTop{padding-bottom:9px}.lgTop h2{font-size:29px}.lgProg{margin-top:7px}.lgTop .plyBtn.lgStrip{margin-top:7px;min-height:44px}.lgFull .lgLab{margin-bottom:4px}.lgPad{padding:8px;gap:5px}.lgPads{gap:8px}.lgFoot{padding-top:6px}#plySheet .lgSaveRow .plyBtn.btn{min-height:50px}}
.scActs.scOne{grid-template-columns:1fr}.scActs{display:grid;grid-template-columns:1fr 116px;gap:8px;margin-top:6px;padding:8px 0 calc(14px + var(--low));position:sticky;bottom:0;background:var(--bg)}#plySheet .scActs .plyBtn.btn{min-height:52px}
@media(min-width:680px){#plySheet.lgFull,#plySheet.scTall{max-height:calc(100dvh - 20px)}.lgTop{position:static}}
.lgUndo{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:46px;margin-bottom:8px;padding:0 4px 0 14px;border-radius:12px;background:var(--solid);color:var(--on);font:600 14px/1.25 var(--sans)}.lgUndo .plyBtn{min-width:72px;font:700 15px var(--sans);color:#c9e265;text-decoration:underline;text-underline-offset:3px}
.lgTop h2 .plyBtn.lgHole{border:0;border-radius:8px;padding:0;margin:-4px 0;gap:5px;font:inherit;letter-spacing:inherit;text-align:left}.lgHole svg{opacity:.85}
#plySheet .plyBtn.btn.lgDanger{background:var(--bad);border-color:var(--bad);color:var(--bg)}
/* The iPhone Duo draws its clock and signal over the top right corner, about 100px wide, on both screens (466 by 677 folded,
   960 by 676 open). Nothing to tap may sit there: the first build put Close and Card under it. Keyed to the size, never a name. */
@media(min-width:420px) and (max-height:720px){.lgTop{padding-right:max(var(--pad),100px,env(safe-area-inset-right,0px))}#plySheet .plySheetHead,#plySheet .scTop{padding-right:78px}.lgFull .lgPlan{margin-right:78px}}
/* Folded, the screen is 677 tall. Without the course line and with the score beside the buttons the hole fits it; the made-putt row still scrolls. */
@media(min-width:420px) and (max-width:679px) and (max-height:720px){.lgTop .lgEye{display:none}.lgTopRow{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 10px}.lgTitle{display:contents}.lgTop h2{grid-area:1/1;font-size:27px;white-space:nowrap}.lgTopSide{grid-area:1/2;flex-direction:row;align-items:center;gap:6px}.lgSub{grid-area:2/1/3/3;margin-top:-5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lgProg{margin-top:5px}.lgTop .plyBtn.lgStrip{margin-top:5px}.lgFull .lgTop{padding-top:calc(var(--top) + 9px)}.lgRun{padding:2px 9px}.lgRun b{font-size:19px}}
@media(max-width:374px){.lgPads{grid-template-columns:1fr}.scM{width:21px;height:21px;font-size:14px}.scCard th:first-child{padding-left:5px}.lgTop h2{font-size:29px}}
.plyTable>div,.plyTable>button{display:grid;grid-template-columns:repeat(6,1fr);width:100%;font-size:14px;gap:0;text-align:center;border-bottom:1px solid var(--line);padding:9px 0}.plyTable b{font-size:12px;color:var(--muted)}.plyTable>button span:first-child{color:var(--accent)}
@media(min-width:680px){#plySheet{max-width:min(510px,calc(50vw - 24px));margin-right:max(12px,calc(50vw - 535px))}.plyHero{height:clamp(310px,calc(100dvh - 310px),610px)}.plySecond.pane{padding-top:22px}.plyMapTitle .plyCourse{font-size:26px}.plyHeading{max-width:calc(100% - 75px)}}
@media(max-height:575px) and (max-width:679px){.plyFirst .plyClub{padding:8px 0}.plyHero{height:clamp(199px,calc(100dvh - 268px),316px)}.plyMapTitle{top:0}.plyDistance{font-size:48px;margin-top:3px}.plyFlag{width:25px;height:31px}.plyStep{bottom:7px}}
@media(max-width:360px){.plyClub strong{font-size:20px}.plyRoute strong{font-size:18px}.plyFirst .plyBtn.btn{font-size:14px}.plyRoute{padding:13px 5px}.plySheetHead h2{font-size:22px}}
/* Keep the photo and every measuring mark in one uniformly scaled SVG. */
.rngBase{position:absolute;inset:0;width:100%;height:100%;filter:brightness(.78);pointer-events:none}
.plyHero.rngHero:after{background:radial-gradient(ellipse 70% 70% at 0 0,#04251dfa 6%,#082b20d6 42%,transparent 88%),linear-gradient(0deg,#061f19de 0%,transparent 27%)}
.rngHero .plyMap{isolation:isolate}
.plyHero.rngHero .plyFlag{transform:none;position:static}
.rngHero .plyMapTitle{top:3px;left:14px}
.rngHero .plyCourse.plyBtn{font-size:clamp(19px,5.4vw,24px);max-width:none;letter-spacing:-.028em}
.rngHero .plyMapSub.plyBtn{margin:-7px 0 0;min-height:35px}
.rngHero .plyDistance{margin:0;font-size:clamp(36px,7.7dvh,55px);letter-spacing:-.045em}
.rngHero .plyDistance span{font:600 13px var(--sans);color:#fff0a9}
.rngSwitch,.rngFoot{position:absolute;z-index:1;display:flex;gap:5px}
.rngSwitch{right:10px;top:50%;transform:translateY(-50%);flex-direction:column}
.rngTool.plyBtn,.rngHero .plyStep{border:1px solid #ffffff52;background:#0a261ee0;box-shadow:0 2px 10px #011b1336;backdrop-filter:blur(9px);color:white}
.rngTool.plyBtn{font:650 13px var(--sans);border-radius:24px;padding:0 12px}
.rngSwitch .rngTool{width:44px;padding:0;border-radius:50%}
.rngTool.plyBtn.lit{color:#062418;background:#dcfa9b}
.rngFoot{left:12px;bottom:8px;flex-direction:column;pointer-events:none}
.rngCommands{display:flex;gap:4px;pointer-events:auto}
.rngHero .plyStep{right:10px;bottom:8px}
.rngMode{margin-top:6px;font:600 12px var(--sans);white-space:nowrap;color:#fff;text-shadow:0 1px 4px #011b13,0 1px 3px black}
.rngDetail{background:#0c382d;color:#fff;border-radius:18px;display:flex;align-items:stretch;overflow:hidden}
.rngInset{width:56%;min-width:0;display:block;object-fit:cover;background:#0b382d}
.rngNumbers{flex:1;padding:6px 13px;display:flex;flex-direction:column;justify-content:center}
.rngNumbers>div{display:flex;align-items:center;justify-content:space-between;gap:4px;flex:1;padding:6px 0;font:500 13px var(--sans)}
.rngNumbers>div+div{border-top:1px solid #ffffff36}
.rngNumbers b,.rngCompare strong{font:400 25px var(--serif);letter-spacing:-.035em}
.rngNumbers small{font:500 12px var(--sans)}
.rngNumbers>div:nth-child(2){color:#e0ff98}
.rngCompare{margin-top:15px;padding:14px 16px 2px;border-radius:16px;background:var(--sub)}
.rngCompare .plyBetween{margin-top:8px}
.rngCompare .plyHint{margin:2px 0}
@media(max-width:365px),(min-width:680px) and (max-width:780px){
 .rngFoot{left:6px}.rngCommands .rngTool{padding:0 9px}
 .rngHero .plyStep{right:6px}.rngHero .plyStep .plyJump{min-width:48px;font-size:13px}
 .rngNumbers{padding:4px 8px}.rngNumbers b{font-size:21px}.rngInset{width:50%}
}
</style>`);
})();
