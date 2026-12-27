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
const toRecord=()=>{let rows=liveRows();return {date:draft().date||today(),course:course().name,courseID:course().id,tees:tee().name,teeID:tee().id,local:true,sim:false,holes:rows,score:sumS(rows),putts:total(rows,x=>x.putts),par:total(rows,x=>x.par)}};
window.roundSummary=()=>liveRows().length?{course:course().shortName,hole:hole().n,played:liveRows().length,vsPar:diff(liveRows())}:null;
window.playArchive=()=>S.saved.slice().reverse().filter(r=>!r.todayId||!D.rounds.some(x=>r.todayId===x.todayId));
const btn=(s,js,cls='',aria='')=>'<button type="button" class="plyBtn '+cls+'" '+(aria?'aria-label="'+esc(aria)+'" ':'')+'onclick="playX.'+js+'">'+s+'</button>';
const caption=s=>'<div class="plyCap">'+s+'</div>',hint=s=>'<div class="plyHint">'+s+'</div>',cell=(t,x)=>'<div><small>'+t+'</small><b>'+x+'</b></div>',numbers=items=>'<div class="plyMetrics">'+items.map(([k,x])=>cell(k,x)).join('')+'</div>';
const title=t=>'<h3 class="plyTitle">'+t+'</h3>',row=(left,value,js='',active=false)=>btn('<span>'+left+'</span><b>'+value+'</b>'+ico(active?'check':'chevron',16),js,'plyRow'+(active?' isOn':''));
const dialog=()=>document.querySelector('#plySheet');
function close(){let d=dialog();if(d?.open)d.close()}
function sheet(head,content,back){
 const d=dialog(),restore=d.open&&d.dataset.heading===head?d.scrollTop:0;
 d.dataset.heading=head;
 d.innerHTML='<div class="plySheetHead">'+(back?btn(ico('back',19),back,'plyI','Back'):'')+'<h2 id="plySheetName">'+head+'</h2>'+btn(ico('close',19),'close()','plyI','Close')+'</div><div class="plySheetContent">'+content+'</div>';
 if(!d.open)d.showModal();d.scrollTop=restore
}
function refresh(keep=false){close();remember();render(keep)}
function prefs(i){S.course=i;notice='';refresh()}
function holePick(i){let len=course().holes.length;draft().h=(i+len)%len;notice='';refresh()}
function use(i){draft().plan[hole().n]=choose(i);refresh()}
function holes(){
 let f=course(),a=draft().scores;
 sheet('Select a hole',f.holes.map((v,i)=>(i%9===0?(i?'</div>':'')+caption(esc(v.sourceNine||('Holes '+v.n+'–'+(v.n+8))))+'<div class="plyGrid">':'')+btn('<b>'+(v.sourceRef||v.n)+'</b><small>'+(a[v.n]?'Score '+a[v.n].s:tee().yards[i]+' yd')+'</small>','holePick('+i+')',(i===draft().h?'isOn':'')+(a[v.n]?' logged':''))).join('')+'</div>'+hint('Select any hole to plan or edit it. Scores stay with the selected course and tee.'))
}
function chooseCourse(){
 const specs=courses.map((f,i)=>({f,i})).sort((a,b)=>(b.i===S.course)-(a.i===S.course)||rowsForSet(b.f)-rowsForSet(a.f)||a.f.name.localeCompare(b.f.name));
 sheet('Choose a course','<input class="plyFind" type="search" placeholder="Search courses or towns" aria-label="Search courses or towns" oninput="playX.search(this)"><div class="plyResults">'+specs.map(({f,i})=>row('<strong>'+esc(f.name)+'</strong><small>'+esc(f.place)+' · '+f.holes.length+' holes</small>',rowsForSet(f)?rowsForSet(f)+' logged':f.tees.length+' tee'+(f.tees.length>1?'s':''),'prefs('+i+')',S.course===i)).join('')+'</div><p hidden id="plyNone">No courses match.</p>')
}
function search(input){let n=0;document.querySelectorAll('.plyResults .plyRow').forEach(b=>{b.hidden=!b.textContent.toLowerCase().includes(input.value.trim().toLowerCase());if(!b.hidden)n++});document.querySelector('#plyNone').hidden=n>0}
function tees(){
 sheet('Select tees',title(esc(course().shortName))+course().tees.map((v,i)=>{let howMany=Object.keys(S.drafts[course().id+'@'+v.id]?.scores||{}).length;return row('<strong>'+esc(v.name)+'</strong><small>'+v.total.toLocaleString('en-US')+' yd · '+v.yards.length+' holes'+(v.rating?' · '+v.rating+' / '+v.slope:'')+'</small>',howMany?howMany+' logged':'','changeTee('+i+')',v.id===tee().id)}).join('')+hint('Each tee set keeps its own scores. Switch back to resume.'))
}
function changeTee(i){let old=draft().h;S.tees[course().id]=course().tees[i].id;if(!S.drafts[key()])draft().h=old;notice='';refresh()}
function ironPicker(){
 let y=yards(),c=selected();sheet('Choose a club',caption('Hole '+hole().n+'  ·  '+y+' yards')+clubs.map((v,i)=>row('<strong>'+esc(v.club)+'</strong><small>'+v.carry+' yd saved carry</small>',balance(y-v.carry),'use('+i+')',v===c)).join('')+hint('Only clubs with a saved playing carry appear here. Check the bag to compare with measured distances.'))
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
function map(){
 let n=hole(),y=yards(),z=selected().carry,d=pathData(draft().h),t=d.part(z/y),[x,b]=t.at(-1),target=plan().target,[fx,fy]=d.p.at(-1),[tx,ty]=d.p[0],mark=p=>p.map(x=>x.join(',')).join(' ');
 let label=n.sourceNine?n.sourceNine+' '+n.sourceRef:'Hole '+n.n;
 return '<div class="plyHero"><svg class="plyMap" viewBox="0 0 390 385" preserveAspectRatio="none" role="img" aria-label="Tee to green, '+y+' yards. Tap to set a carry target." onclick="playX.point(event,this)">'+
 (d.image?'<image width="390" height="385" href="'+d.image.src+'" preserveAspectRatio="none"/>':blueprint(d,y))+
 '<g fill="none"><polyline points="'+mark(d.p)+'" stroke="#183615" stroke-width="6" opacity=".74"/><polyline points="'+mark(d.p)+'" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 5"/><polyline points="'+mark(t)+'" stroke="var(--path)" stroke-width="4"/><circle cx="'+tx+'" cy="'+ty+'" r="13" stroke="white"/><circle cx="'+tx+'" cy="'+ty+'" r="7" fill="white"/><ellipse cx="'+x+'" cy="'+b+'" rx="20" ry="17" stroke="white" stroke-width="2"/><circle cx="'+x+'" cy="'+b+'" r="8" fill="#10241c" stroke="var(--path)" stroke-width="4"/>'+
 (target&&target!==z?'<g transform="translate('+d.part(target/y).at(-1).join(' ')+')" stroke="#fff" stroke-width="2.8"><path d="M-9 0H9M0 -9V9"/></g>':'')+'</g></svg>'+
 '<svg class="plyFlag" style="left:'+100*fx/390+'%;top:'+100*fy/385+'%" width="31" height="38" viewBox="0 0 31 38"><path d="M3 36V3" stroke="#081912" stroke-width="4"/><path d="M3 36V3" stroke="white" stroke-width="1.8"/><path d="M3 2L29 9 3 18Z" fill="var(--path)"/></svg>'+
 '<div class="plyMapTitle">'+btn(esc(course().shortName)+ico('down',16),'chooseCourse()','plyCourse','Change course')+btn('Par '+n.par+' &nbsp;·&nbsp; '+esc(tee().name)+ico('down',14),'tees()','plyMapSub','Change tees')+'<div class="plyDistance">'+y+'<span>yd</span></div></div>'+
 '<div class="plyStep">'+btn(ico('back',18),'holePick('+(draft().h-1)+')','','Previous hole')+btn(esc(label),'holes()','plyJump','Select hole')+btn(ico('chevron',18),'holePick('+(draft().h+1)+')','','Next hole')+'</div>'+
 '</div>'
}
function clubInfo(){
 let c=selected(),y=yards(),z=y-c.carry,seen=draft().scores[hole().n],a=liveRows();
 return btn('<span><small>Tee club</small><strong>'+esc(c.club)+ico('down',15)+'</strong></span><span><small>Carry</small><strong>'+c.carry+'<small>yd</small></strong></span><span><small>'+(z>=0?'Left':'Past')+'</small><strong>'+Math.abs(z)+'<small>yd</small></strong></span>','ironPicker()','plyClub','Change tee club, '+c.club+', '+c.carry+' yards')+
 '<div class="plyActions">'+btn(ico('edit',17)+(seen?'Edit hole '+hole().n+' · '+seen.s:'Log hole '+hole().n),'score()','btn')+btn(ico('book',17)+(a.length?'Card · '+plus(diff(a)):'Scorecard'),'card()','btn alt')+'</div>'+
 (notice?'<div class="plyStatus" role="status">'+notice+'</div>':'')+
 (volatile?hint('Device storage is unavailable. These scores will last only until you close this tab.'):hint(a.length?a.length+' played · '+sumS(a)+' strokes · '+total(a,x=>x.putts)+' putts · Saved on this device':'Scores stay on this device.'))+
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
 return caption((course().id==='sterling-farms'||photo()?'Shot planner':'Yardage guide')+' · Hole '+hole().n)+'<h2 class="plyHeading">Your route to the pin</h2>'+route()+
 '<div class="plyAim"><div class="plyBetween"><b>Target carry</b><output id="plyTarget">'+target+' yd</output></div><input aria-label="Target carry in yards" type="range" min="1" max="'+y+'" value="'+target+'" oninput="playX.updateTarget(this)" onchange="playX.aim(+this.value,true)">'+hint('<span id="plyMark">'+marker+'</span>')+'</div>'+result+
 title('Compare tee shots')+clubs.map((x,i)=>row('<strong>'+esc(x.club)+'</strong><small>'+x.carry+' yd carry</small>',balance(y-x.carry),'use('+i+')',x===v)).join('')+
 hint((course().id==='sterling-farms'?'Illustrated route · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL. Trees are illustrative. Blue card via Grassy.':photo()?'Aerial photo from fall 2022 · NOAA and USDA/USGS, public domain. The line is traced from the photo, so trees and bunkers may have changed.':'Yardage schematic from the tee card. No terrain or hazard positions shown.')+' Verify the playing distance on site.')
}
function updateTarget(el){let n=+el.value,v=matched(n);document.querySelector('#plyTarget').textContent=n+' yd';document.querySelector('#plyMark').textContent=v.club+' · '+v.carry+' yd saved carry'}
function score(){
 let h=hole(),existing=draft().scores[h.n];editor={n:h.n,par:h.par,s:h.par,putts:2,fw:null,gir:null,tee:'',yards:yards(),...existing};
 if(h.par===3)editor.fw=null;
 drawScore()
}
function drawScore(){
 let e=editor,f=course(),lastIn=draft().h===f.holes.length-1,logged=draft().scores[e.n];
 const step=(key,label)=>'<div class="plyAdjust"><b>'+label+'</b>'+btn(ico('minus',17),"change('"+key+"',-1)",'plyI','Decrease '+label)+'<strong>'+e[key]+'</strong>'+btn(ico('plus',17),"change('"+key+"',1)",'plyI','Increase '+label)+'</div>';
 const tick=(key,label)=>'<div class="plyToggle"><b>'+label+'</b><div class="plyChoices">'+[true,false,null].map((v,i)=>btn(['Hit','Miss','Skip'][i],"tick('"+key+"',"+v+")",e[key]===v?'isOn':'')).join('')+'</div></div>';
 sheet('Hole '+e.n+' · Par '+e.par,caption(esc(f.shortName)+' · '+esc(tee().name)+' tees')+step('s','Strokes')+step('putts','Putts')+(e.par>3?tick('fw','Fairway'):'')+tick('gir','Green in reg.')+'<div class="plyToggle"><b>Tee club</b><select aria-label="Tee club played" onchange="playX.teeClub(this.value)">'+['',...D.carries.map(x=>x.club)].map(c=>'<option '+(c===e.tee?'selected':'')+' value="'+esc(c)+'">'+esc(c||'Untracked')+'</option>').join('')+'</select></div>'+
 btn(ico('check',18)+(logged?'Update hole':lastIn?'Save & review':'Save & advance'),'commit()','btn plyWide plySave')+hint('Save on this device only. Skip any fairway or green result you did not track.')+(logged?btn('Clear this hole','clearScore()','plyLink'):''))
}
function change(k,delta){
 const e=editor;
 if(k==='s')e.s=Math.min(99,Math.max(1,e.s+delta));
 if(k==='putts')e.putts+=delta;
 e.putts=Math.max(0,Math.min(e.s-1,e.putts));drawScore()
}
function tick(k,v){editor[k]=v;drawScore()}
function commit(){
 let a=draft(),existing=!!a.scores[hole().n];
 a.date=a.date||today();
 a.scores[editor.n]={...editor};
 let lastHole=a.h===course().holes.length-1;
 if(!existing&&!lastHole)a.h++;
 notice='Hole '+editor.n+' · '+editor.s+' strokes · '+plus(editor.s-editor.par);
 refresh();
 if(lastHole&&!existing)card()
}
function clearScore(){sheet('Clear hole '+editor.n+'?',hint('This removes the recorded strokes and putts from this draft.')+btn('Clear hole','remove()','btn plyWide')+btn('Keep score','drawScore()','btn alt plyWide'))}
function remove(){delete draft().scores[editor.n];if(!liveRows().length)delete draft().date;notice='';refresh()}
function breakdown(r,active=false){
 let rows=r.holes,prior=active?rows.map(s=>[s,last(s.n)?.row]).filter(([,p])=>p):[],gap=total(prior,([s,p])=>s.s-p.s);
 const fraction=k=>{let z=rows.filter(s=>s[k]!==null&&s[k]!==undefined);return z.length?z.filter(s=>s[k]).length+'/'+z.length:'—'};
 return caption(esc(r.course)+' · '+esc(r.tees)+' tees')+(rows.length?numbers([['Strokes',r.score],['To par',plus(diff(rows))],['Putts',r.putts]])+numbers([['Played',rows.length],['Fairways',fraction('fw')],['Greens',fraction('gir')]])+(prior.length?hint('Against your last scores on '+prior.length+' matched hole'+(prior.length>1?'s':'')+' · '+(gap===0?'even':Math.abs(gap)+(gap>0?' more':' fewer')+' strokes')):''):'')+
 (rows.length?'<div class="plyTable"><div><b>Hole</b><b>Par</b><b>Score</b><b>Putts</b><b>FW</b><b>GIR</b></div>'+rows.map(x=>{let s=[x.n,x.par,x.s,x.putts,x.fw==null?'—':x.fw?'Hit':'Miss',x.gir==null?'—':x.gir?'Hit':'Miss'].map(n=>'<span>'+n+'</span>').join('');return active?btn(s,'edit('+x.n+')','','Edit hole '+x.n):'<div>'+s+'</div>'}).join('')+'</div>':hint('No holes scored yet. Choose a hole and log your strokes.'))+
 (active&&rows.length?hint('Tap a row to edit. Fairways and greens include tracked outcomes only.'):'')
}
function edit(n){draft().h=course().holes.findIndex(h=>h.n===n);refresh();score()}
function card(){
 let a=toRecord();
 sheet('Scorecard',breakdown(a,true)+(a.holes.length?btn('Finish & save round','confirmFinish()','btn plyWide'):btn('Log hole '+hole().n,'score()','btn plyWide'))+btn('Choose a hole','holes()','btn alt plyWide')+(S.saved.length?row('Saved rounds',S.saved.length,'archive()'):'')+hint(volatile?'Scores are available in this tab only.':'Drafts and finished rounds stay in this browser.'))
}
function confirmFinish(){
 let a=toRecord();
 sheet('Finish round?',caption(esc(a.course))+numbers([['Holes',a.holes.length],['Strokes',a.score],['Putts',a.putts]])+hint('Save only these '+a.holes.length+' played holes and start a blank scorecard for this tee. '+(volatile?'Storage is unavailable. Closing the tab will remove this round.':'You can revisit the finished round on this device.'))+btn('Finish round','finish()','btn plyWide')+btn('Keep playing','card()','btn alt plyWide'))
}
function finish(){let r=toRecord();if(!r.holes.length)return;
 const a=draft();a.todayId=a.todayId||crypto.randomUUID();remember();
 Object.assign(r,{todayId:a.todayId,live:true,rating:tee().rating,slope:tee().slope});
 if(!parent.todayFinish(r)){toast('Draft kept. Reopen Today to check the latest saved cards.');return}
 S.saved.push(r);delete S.drafts[key()];notice='Round saved · '+r.score+' strokes · '+plus(r.score-r.par);refresh();viewSaved(S.saved.length-1)}
function archive(){sheet('Saved rounds',hint(volatile?'Current tab only':'Stored only in this browser.')+S.saved.map((r,i)=>row('<strong>'+esc(r.course)+'</strong><small>'+dt(r.date)+' · '+r.holes.length+' holes · '+esc(r.tees)+'</small>',r.score+' ('+plus(r.score-r.par)+')','viewSaved('+i+')')).reverse().join(''))}
function viewSaved(i){let r=S.saved[i];sheet('Round · '+dt(r.date),breakdown(r)+btn('All saved rounds','archive()','btn alt plyWide'),'archive()')}
window.playX={close,tees,changeTee,search,chooseCourse,prefs,holePick,holes,ironPicker,use,aim,point,score,change,commit,tick,card,drawScore,edit,archive,viewSaved,finish,confirmFinish,updateTarget,clearScore,remove,teeClub:v=>editor.tee=v,bag:n=>go('bag',{target:n})};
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
 return '<section class="pane plyFirst">'+map()+clubInfo()+'<button class="cc-finder plyPrep" data-course="'+esc(course().name)+'" onclick="parent.todayPrep(this.dataset.course)">Round prep · '+esc(course().shortName)+' '+ico('arrow',16)+'</button><p class="cc-note">Your hole-by-hole plan for this course. Opens in Classic; a course with no plan opens the Round prep list.</p>'+'<button class="cc-finder" onclick="parent.todayExit(\'live\')">Full scorecard in Classic '+ico('arrow',16)+'</button><p class="cc-note">For approach clubs, misses and notes. Each view keeps a separate draft.</p>'+'<dialog aria-labelledby="plySheetName" id="plySheet"></dialog></section><section class="pane plySecond">'+planPanel()+'</section>'
};
document.head.insertAdjacentHTML('beforeend',`<style>
.plyFirst,.plySecond,#plySheet{font-variant-numeric:tabular-nums;--path:#ffdd7c;--plyWhite:#fffaf0;min-width:0}
.dark .plyFirst,.dark .plySecond,.dark #plySheet{--path:#d4ff51}
#view .pane.plyFirst{padding-top:0}
.plyBtn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;gap:6px;cursor:pointer;color:inherit;line-height:1.25;font:inherit;padding:0;background:transparent;border:none;touch-action:manipulation}
.plyBtn[hidden]{display:none!important}.plyBtn svg,.plyRoute>svg{flex:none}.plyBtn:focus-visible,.plyAim input:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}
.plyHero{position:relative;isolation:isolate;margin:0 calc(-1 * var(--pad));height:clamp(217px,calc(100dvh - 263px),495px);background:radial-gradient(ellipse at 25% 25%,#1f573f,#082b24);overflow:hidden;color:#fffdf5}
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
#plySheet::backdrop{background:#03130fa1;backdrop-filter:blur(4px)}.plySheetHead{position:sticky;top:0;z-index:3;background:var(--bg);padding:9px 0;border-bottom:1px solid var(--line)}.plySheetContent{padding-top:13px}.plySheetHead h2{flex:1;min-width:0;font:400 24px/1.1 var(--serif);letter-spacing:-.03em}
.plyI.plyBtn{background:var(--sub);border-radius:50%;width:44px;flex:none}
.plyAdjust,.plyToggle{min-height:57px;border-bottom:1px solid var(--line);font:600 14px var(--sans)}.plyAdjust b{flex:1}.plyAdjust strong{text-align:center;width:33px;font:400 24px var(--serif)}
.plyChoices{display:flex;gap:4px}.plyChoices button{min-width:45px;font-size:14px;border-radius:12px}.plyChoices button.isOn,.plyGrid .plyBtn.isOn{background:var(--button);color:var(--btnink)}.plyToggle select,.plyFind{background:var(--paper);color:inherit;padding:8px;font:400 16px var(--sans);border:1px solid var(--line);border-radius:10px;height:44px}.plyToggle select{max-width:64%}.plyFind{width:100%}
.plyWide{width:100%;margin-top:12px}.plySave.plyBtn{position:sticky;bottom:8px;box-shadow:0 8px 0 10px var(--bg)}.plyGrid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:8px 0 14px}.plyGrid button{display:flex;flex-direction:column;background:var(--sub);border-radius:11px;min-height:55px;gap:1px;font-size:16px}.plyGrid .logged{box-shadow:inset 0 0 0 1px var(--accent)}.plyGrid small{font-size:11px}
.plyTable>div,.plyTable>button{display:grid;grid-template-columns:repeat(6,1fr);width:100%;font-size:14px;gap:0;text-align:center;border-bottom:1px solid var(--line);padding:9px 0}.plyTable b{font-size:12px;color:var(--muted)}.plyTable>button span:first-child{color:var(--accent)}
@media(min-width:680px){#plySheet{max-width:min(510px,calc(50vw - 24px));margin-right:max(12px,calc(50vw - 535px))}.plyHero{height:clamp(310px,calc(100dvh - 310px),610px)}.plySecond.pane{padding-top:22px}.plyMapTitle .plyCourse{font-size:26px}.plyHeading{max-width:calc(100% - 75px)}}
@media(max-height:575px) and (max-width:679px){.plyFirst .plyClub{padding:8px 0}.plyHero{height:clamp(199px,calc(100dvh - 268px),316px)}.plyMapTitle{top:0}.plyDistance{font-size:48px;margin-top:3px}.plyFlag{width:25px;height:31px}.plyStep{bottom:7px}}
@media(max-width:360px){.plyClub strong{font-size:20px}.plyRoute strong{font-size:18px}.plyFirst .plyBtn.btn{font-size:14px}.plyRoute{padding:13px 5px}.plySheetHead h2{font-size:22px}}
</style>`);
})();
