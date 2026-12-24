(()=>{
'use strict'
const names=['Conventional','Forward press','Claw'],desc=['Conventional · No press','Conventional · Forward press','Claw · No press'],range=[12,16,20],pace=['Short','Level','Long','Unknown'],side=['Left','Center','Right','Unknown'],key='training.v1'
let db=load(key,{current:null,saved:[]}),mode='grip',summaryId=-1,dist=-1,film=D.sessions.length-1,edit=-1,confirming=false
let cur={pace:null,side:null,made:null,leave:'',sg:''}
const clear=()=>{cur={pace:null,side:null,made:null,leave:'',sg:''};edit=-1;confirming=false}
const today=()=>new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
const session=()=>summaryId>=0?db.saved[summaryId]:db.current

const s=(a,k)=>a.reduce((x,y)=>x+y[k],0),sgArr=a=>a.filter(x=>Number.isFinite(x.sg)),avg=(a,k,n=1)=>a.length?(s(a,k)/a.length).toFixed(n):'—'
const ratio=(a,f)=>a.filter(f).length,miss=a=>a.filter(q=>!q.made),narr=a=>a.map(Number).filter(Number.isFinite)
function order(index,offset){
 let set=Math.floor(index/9),block=Math.floor(index/3)%3,pos=index%3
 return {ft:range[(block+set)%3],grip:(pos+set+2*block+offset)%3}
}
function btn(fn,label,cls='',more=''){return '<button type="button" class="'+cls+'" onclick="Train.'+fn+'" '+more+'>'+label+'</button>'}
function note(t){return '<p class="trNote">'+t+'</p>'}
function section(t,n){return '<div class="trHead"><h2>'+t+'</h2><small>'+n+'</small></div>'}
function metrics(rows){return '<div class="trStats">'+rows.map(([v,t])=>'<div><b>'+v+'</b><small>'+t+'</small></div>').join('')+'</div>'}
function head(){return '<div class="eyebrow">Practice &nbsp; / &nbsp; Jack</div><h1>Training room</h1><div class="seg trTabs">'+['Grip test','Film','Lessons'].map((t,i)=>btn('tab('+i+')',t,mode===['grip','film','lessons'][i]?'active':'')).join('')+'</div>'}
function controls(q){return '<div class="trTop"><span class="eyebrow">'+(edit>=0?'Editing':('Set '+(1+Math.floor(q/9))+' / 3'))+' &nbsp;·&nbsp; Putt '+(q+1)+' / 27</span>'+btn('review()',ico('chart',16)+' Results','trLink')+'</div>'}
const arc='<svg class="trMark" width="162" height="162" viewBox="0 0 162 162" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="81" cy="81" r="76" opacity=".18"/><circle cx="81" cy="81" r="57" opacity=".35"/><circle cx="81" cy="81" r="38" opacity=".46"/><circle cx="81" cy="81" r="16" opacity=".6"/><path d="M81 80v-55l27 11-27 11" stroke-width="2"/></g><circle cx="81" cy="81" r="5" fill="currentColor"/><path d="M81 81Q94 122 38 146" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 5"/><circle cx="38" cy="146" r="6" fill="currentColor"/></svg>'
function setup(){
 return head()+'<div class="trHero">'+arc+'<span class="eyebrow">Putting · 27 attempts</span><h2>Three grips.<br>One green.</h2><div>12, 16 and 20 feet</div></div><form id="trForm" onsubmit="event.preventDefault();Train.begin()"><div class="trSettings"><label>Surface<select id="trWhere"><option>GOLF+</option><option>Practice green</option><option>Indoor mat</option></select></label><label>Stimp<input id="trSpeed" type="text" inputmode="decimal" maxlength="5" placeholder="Unknown"></label></div><button type="submit" class="btn trFull">Start the grip test '+ico('arrow')+'</button></form>'+
 note('Use the same line and speed for all three grips at each spot. Hit only the first putt and reset the ball. Skip any readings you can’t verify.')+
 '<details class="trFold"><summary>How the rotation works</summary><p>Three sets. Each set uses all three distances and all three grips. Starting grips and distances rotate to spread out warm-up and fatigue. Each grip gets nine putts.</p><p>Compare makes and typical leaves first. Strokes gained per putt is shown only for the shots you measured. New tests are kept separate from tournament results.</p></details>'
}
function capture(){
 let a=session(),idx=edit>=0?edit:a.shots.length,{ft,grip}=order(idx,a.seed)
 return controls(idx)+'<div class="trTrack"><i style="width:'+a.shots.length/27*100+'%"></i></div><div class="trCurrent"><div><span class="eyebrow">'+esc(a.where)+' · '+(a.speed?'Stimp '+a.speed:'Speed unknown')+'</span><h2>'+names[grip]+'</h2><small>'+['No forward press','Conventional grip','No forward press'][grip]+'</small></div><b>'+ft+'<small> ft</small></b></div>'+
 '<div class="trPad" aria-label="Choose where it finished">'+[2,1,0].map(v=>[0,1,2].map(z=>{let made=v===1&&z===1;return btn(made?'made()':'hit('+v+','+z+')',made?'Made':(v===1?'':pace[v]+' ')+(z===1?'':side[z]),'trCell '+(made?'trCup':'')+(cur.made===true&&made||!made&&!cur.made&&cur.pace===v&&cur.side===z?' trSelected':''))}).join('')).join('')+'</div>'+
 '<div class="trTools">'+btn('unknown()','Unknown direction','trLink')+(edit>=0?btn('cancel()','Cancel edit','trLink'):a.shots.length?btn('undo()','Undo last','trLink'):'')+'</div>'+
 (cur.made===null?note('Tap a finish zone. Use “Unknown direction” if you only know part of the miss. Left and right alone mean level with the cup.'):'<form onsubmit="event.preventDefault();Train.submit()">'+(!cur.made?'<div class="trSettings"><label>Depth<select id="trP">'+pace.map((v,i)=>'<option value="'+i+'" '+(cur.pace===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Side<select id="trS">'+side.map((v,i)=>'<option value="'+i+'" '+(cur.side===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div>':'')+'<div class="trSettings">'+(!cur.made?'<label>Leave in feet<input id="trL" inputmode="decimal" placeholder="Optional" value="'+esc(cur.leave??'')+'"></label>':'')+'<label>SG on this putt<input id="trSG" type="text" placeholder="Optional, e.g. −0.32" value="'+esc(cur.sg??'')+'"></label></div><button type="submit" class="btn trFull" id="trSubmit">'+(edit>=0?'Save correction':idx===26?'Finish test':'Save putt '+(idx+1))+' '+ico('check',17)+'</button></form>')+
 '<div class="trTools">'+btn('pause()',summaryId>=0?'Back to results':'Pause test','trLink')+btn('past()','Past sessions','trLink')+'</div>'+((summaryId<0&&edit<0)?(confirming?'<div class="card"><b>Discard this unfinished test?</b>'+note('This clears the '+a.shots.length+' putts in progress. Completed tests stay saved.')+btn('discard()','Discard test','btn')+' '+btn('cancel()','Keep it','btn alt')+'</div>':btn('confirm()','Restart this test','trLink')):'')
}
function history(){
 return section('Test history',db.saved.length+' finished')+(db.saved.length?db.saved.map((a,i)=>btn('past('+i+')','<span><b>'+esc(a.date)+'</b><small>'+esc(a.where)+' · '+(a.speed?'Stimp '+a.speed:'Speed unknown')+'</small></span><strong>'+ratio(a.shots,p=>p.made)+'/27 '+ico('next',15)+'</strong>','trRow')).join(''):note('Finish a test to save the comparison here. Results stay in this browser.'))
}
function intro(){
 const base=D.golf.rounds.flatMap(x=>x.putts).filter(p=>p.start>10&&p.start<=20)
 if(!base.length)return section('Three setups','9 putts each')+desc.map((v,i)=>'<div class="trRow"><span>'+v+'</span><b>'+(i+1)+'</b></div>').join('')+history()
 
 const left=miss(base).filter(p=>Number.isFinite(p.leave)) // Misses with a measured leave.
 return '<div class="trTop"><span class="eyebrow">Baseline · '+D.golf.rounds.length+' GOLF+ rounds</span></div>'+section('From 10–20 feet','')+metrics([[(base.length-miss(base).length)+'/'+base.length,'Made'],[left.length?avg(left,'leave')+' ft':'—','Avg. leave'],[sgArr(base).length===base.length?fmt(s(base,'sg'),2):'—','Total SG']])+
 '<p class="trText">Mixed-grip rounds cannot isolate the effect of the claw.</p>'+btn('baseline()','Inspect '+base.length+' putts '+ico('arrow',16),'trLink')+
 section('Three setups','9 putts each')+desc.map((v,i)=>'<div class="trRow"><span>'+v+'</span><b>'+(i+1)+'</b></div>').join('')+history()
}
function filtered(a){return dist<0?a.shots:a.shots.filter(x=>x.ft===dist)}
let zoneGrip=-1
function zones(rows){
 const shots=rows.filter(x=>zoneGrip===-1||x.grip===zoneGrip),count=shots.filter(x=>x.made||x.pace<3&&x.side<3).length
 const counts=[2,1,0].flatMap(d=>[0,1,2].map(z=>({k:d===1&&z===1?'Made':(d===1?'':pace[d]+' ')+(z===1?'':side[z]),v:shots.filter(x=>x.made?d===1&&z===1:x.pace===d&&x.side===z).length})))
 const max=Math.max(1,...counts.map(x=>x.v))
 return '<details class="trFold" id="trZones" '+(zoneOpen?'open':'')+' ontoggle="Train.zoneToggle(this.open)"><summary>Finish map · '+shots.length+(shots.length===1?' putt':' putts')+'</summary><div class="seg">'+['All','Regular','Press','Claw'].map((k,i)=>btn('zone('+(i-1)+')',k,zoneGrip===i-1?'active':'')).join('')+'</div><div class="trPad" style="margin-top:12px">'+counts.map((x,i)=>'<span style="display:grid;place-items:center;background:color-mix(in srgb,var('+(i===4?'--good':'--warm')+') '+Math.round(x.v/max*32)+'%,var(--sub));border-radius:12px;padding:8px 0"><b style="font-size:22px">'+x.v+'</b><small>'+x.k+'</small></span>').join('')+'</div>'+note('Counts by recorded zone · '+count+' of '+shots.length+' located. Long is above the cup. Misses with incomplete direction stay off the map.')+'</details>'
}
let zoneOpen=false
function breakdown(a){
 let rows=filtered(a)
 let out='<div class="trTop"><span class="eyebrow">'+(a.shots.length===27?'Test complete':'In progress')+'</span><b>'+rows.length+(rows.length===1?' putt':' putts')+'</b></div>'+section('Grip comparison','')+'<div class="seg trTabs">'+[-1,...range].map(n=>btn('dist('+n+')',n===-1?'All':n+' ft',dist===n?'active':'')).join('')+'</div>'
 for(let i=0;i<3;i++){
  let st=rows.filter(y=>y.grip===i),m=miss(st),l=m.filter(x=>Number.isFinite(x.leave)),g=sgArr(st),count=(field,value)=>m.filter(x=>x[field]===value).length,S=count('pace',0),L=count('pace',2),E=count('pace',1),u=count('pace',3)
  out+='<div class="trGroup"><h3>'+names[i]+'</h3>'+metrics([[(st.length?st.length-m.length+'/'+st.length:'—'),'Made'],[l.length?avg(l,'leave')+' ft':'—','Leave · '+l.length],[g.length?fmt(s(g,'sg')/g.length,2):'—','SG/putt · '+g.length]])+(m.length?'<div class="trProfile">'+[[S,'Short','var(--ink)'],[E,'Level','var(--muted)'],[L,'Long','var(--warm)'],[u,'Unknown','var(--line)']].map(([n,k,c])=>'<i style="background:'+c+';width:'+100*n/m.length+'%"></i>').join('')+'</div>'+note(S+' short · '+L+' long · '+E+' level · '+u+' unknown<br>'+count('side',0)+' left · '+count('side',2)+' right · '+count('side',1)+' center · '+count('side',3)+' unknown'):'')+'</div>'
 }
 out+=zones(rows)+note('Leave averages include measured misses only. SG uses putts with a reported value. Each figure shows its sample size. Treat this as one test, especially at a single distance.')
 return out
}
function log(a){
 let rows=filtered(a)
 return section('Shot log',rows.length+' putts')+rows.slice().reverse().map(x=>{let idx=a.shots.indexOf(x),txt='<span><b>'+x.ft+' ft · '+names[x.grip]+'</b><small>'+(x.made?'Made':pace[x.pace]+' · '+side[x.side]+(x.leave!=null?' · '+x.leave+' ft':''))+'</small></span><span>'+(x.sg==null?'—':fmt(x.sg,2))+' SG</span>';return btn('edit('+idx+')',txt+ico('edit',15),'trRow')}).join('')+(rows.length?btn('csv()','Export this test as CSV '+ico('arrow',16),'trLink'):'')
}
function overview(a){return head()+'<div class="trHero">'+arc+'<span class="eyebrow">'+esc(a.where)+'</span><h2>'+a.shots.length+' / 27</h2><div>'+esc(a.date)+'</div></div>'+
 (a===db.current?btn('resume()','Resume test '+ico('arrow',16),'btn trFull'):db.current?btn('resume()','Resume current test','btn trFull'):btn('setup()','Set up another test','btn trFull'))+
 btn('review()','See comparison '+ico('chart',18),'btn alt trFull trJump')+history()}
const date=x=>new Date(x.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
function films(){
 const a=D.sessions[film],items=a.detail?.metrics||[]
 return [head()+section('Film reviews',D.sessions.length+' sessions')+D.sessions.map((z,i)=>btn('film('+i+')','<span><b>'+date(z)+'</b><small>'+esc(z.setup.slice(0,87))+'</small></span>'+ico('next',17),'trRow '+(film===i?'trOn':''))).reverse().join(''),
 '<div class="trTop"><span class="eyebrow">Review · '+date(a)+'</span></div>'+section('What changed','')+'<p class="trText">'+esc(a.finding)+'</p>'+items.map(x=>'<div class="trGroup"><div class="eyebrow">'+esc(x.k)+'</div><h2>'+esc(x.v)+'</h2>'+note(esc(x.n||x.s||''))+'</div>').join('')+(typeof a.detail.story==='string'?'<details class="trFold"><summary>Full review</summary><p>'+esc(a.detail.story)+'</p></details>':'')+btn('tab(0)','Open the grip test','btn trFull')]
}
let lesson=0,tag='',query=''
function library(){
 const a=D.lessons[lesson]
 let ls=D.lessons.filter(x=>(!tag||tag===x.shelf)&&(!query||[x.title,x.shelf,x.body].join(' ').toLowerCase().includes(query.toLowerCase())))
 return [head()+section('Lessons',ls.length+' of '+D.lessons.length)+'<div class="trSettings"><label>Focus<select onchange="Train.shelf(this.value)"><option value="">All topics</option>'+[...new Set(D.lessons.map(x=>x.shelf))].map(s=>'<option '+(tag===s?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label></div><form class="trFind" onsubmit="event.preventDefault();Train.q(this.elements.term.value)"><input name="term" placeholder="Search lessons" value="'+esc(query)+'"><button class="btn" aria-label="Find lessons">'+ico('search',17)+'</button></form>'+
 (ls.length?ls.map(x=>btn('lesson('+D.lessons.indexOf(x)+')','<span><b>'+esc(x.title)+'</b><small>'+esc(x.shelf)+' · '+x.min+' min</small></span>'+ico('next',17),'trRow '+(x===a?'trOn':''))).join(''):note('No matches in this topic. Try another word.'))+(query||tag?btn('reset()','Clear filters','trLink'):''),
 ls.length&&ls.includes(a)?'<div class="trTop"><span class="eyebrow">'+esc(a.shelf)+'</span></div>'+section(esc(a.title),a.min+' min')+'<p class="trText">'+esc(a.body)+'</p>':note('Select a lesson to read it here.')]
}
function show(keep=false){render(keep)}
function select(what){zoneGrip=-1;zoneOpen=false;mode=what;summaryId=-1;dist=-1;clear();show()}
function choose(p,z,m){
 const lv=document.getElementById('trL'),sv=document.getElementById('trSG')
 if(lv)cur.leave=lv.value
 if(sv)cur.sg=sv.value
 if(cur.made===true&&!m&&cur.leave===0)cur.leave=''
 cur.pace=p;cur.side=z;cur.made=m;show(true);if(!book.matches)document.getElementById('trSubmit')?.scrollIntoView({block:'nearest'})}
function toNum(v){if(!v||!v.trim())return null;let raw=v.trim().replace('−','-').replace(',','.');return /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(raw)?Number(raw):NaN}
function store(){save(key,db)}
window.trainingSummary=()=>db.current?{count:db.current.shots.length}:null
window.hasTrainingLog=()=>db.saved.length>0
window.Train={
 confirm(){confirming=true;show(true);document.querySelector('.trPane .card')?.scrollIntoView({block:'nearest'})},
 discard(){if(!confirming||summaryId>=0)return;db.current=null;store();select('grip')}, 
 zone(n){zoneGrip=n;zoneOpen=true;show(true)},zoneToggle(v){zoneOpen=v},
 tab(i){select(['grip','film','lessons'][i])},baseline(){go('putt',{lab:true})},dist(n){dist=n;show(true)},
 begin(){let v=toNum($('#trSpeed').value);if(v!=null&&(!Number.isFinite(v)||v<=0||v>30))return toast('Use a positive green speed or leave it blank.');if(!db.current){db.current={date:today(),where:$('#trWhere').value,speed:v,seed:db.saved.length%3,shots:[]};store()}select('grip')},
 made(){choose(1,1,true)},hit(v,z){choose(v,z,false)},unknown(){choose(3,3,false)},
 submit(){let a=session(),idx=edit>=0?edit:a.shots.length,prev=edit>=0
 if(!a||idx>=27||cur.made==null)return
 let sg=toNum($('#trSG').value),leave=cur.made?0:toNum($('#trL').value)
 if((sg!=null&&(!Number.isFinite(sg)||Math.abs(sg)>10))||(leave!=null&&(!Number.isFinite(leave)||leave<0||leave>500)))return toast('Check the SG and leave values, or leave them blank.')
 let shot={...order(idx,a.seed),made:cur.made,leave,sg,pace:cur.made?null:+$('#trP').value,side:cur.made?null:+$('#trS').value}
 if(!shot.made&&shot.pace===1&&shot.side===1)return toast('Use Made or select the miss location.')
 a.shots[idx]=shot;clear()
 if(summaryId>=0){mode='report';store();show();jumpRight();toast('Correction saved');return}
 if(a.shots.length===27){db.saved.unshift(a);db.current=null;summaryId=0;mode='report';dist=-1;store();show();jumpRight();toast('27 putts logged · Test complete');return}
 store();show();if(prev)toast('Putt corrected')},
 undo(){if(!db.current.shots.length)return;db.current.shots.pop();clear();store();show();toast('Last putt removed. Enter it again.')},
 edit(i){let a=session().shots[i];cur={...a};edit=i;mode='grip';show()},
 cancel(){clear();if(summaryId>=0)mode='report';show()},pause(){mode='report';clear();show()},resume(){select('grip')},setup(){select('grip')},
 review(){if(mode!=='report'){mode='report';show()}jumpRight()},
 past(i){if(i==null){this.pause();return}summaryId=i;mode='report';dist=-1;show();jumpRight()},
 film(i){film=i;show(true);jumpRight()},lesson(i){lesson=i;show(true);jumpRight()},
 q(s){query=s.trim();this.pick()},shelf(s){tag=s;this.pick()},reset(){tag=query='';this.pick()},pick(){let i=D.lessons.findIndex(x=>(!tag||tag===x.shelf)&&(!query||[x.title,x.shelf,x.body].join(' ').toLowerCase().includes(query.toLowerCase())));if(i>=0)lesson=i;show()},
 csv(){let a=session(),rows=[['date','surface','stimp','putt','setup','start_ft','made','pace','side','leave_ft','sg'],...a.shots.map((x,i)=>[a.date,a.where,a.speed,i+1,desc[x.grip],x.ft,x.made,x.made?'':pace[x.pace],x.made?'':side[x.side],x.leave,x.sg])],href=URL.createObjectURL(new Blob([rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'})),link=document.createElement('a');link.href=href;link.download='Caddie-grip-test.csv';link.click();setTimeout(()=>URL.revokeObjectURL(href),5000)}
}
views.train=arg=>{
 if(arg){mode=arg.view||'grip';clear();dist=-1;summaryId=-1;if(arg.history&&db.saved.length){mode='report';summaryId=0}}
 let a=session()
 const [l,r]=mode==='film'?films():mode==='lessons'?library():mode==='report'&&a?[overview(a),breakdown(a)+log(a)]:a?[capture(),breakdown(a)+log(a)]:[setup(),intro()]
 return '<section class="pane trPane">'+l+'</section><section class="pane trPane">'+r+'</section>'
}
document.head.insertAdjacentHTML('beforeend',`<style>
.trPane h1{margin:3px 0 15px}.trHead,.trTools,.trTop,.trRow,.trCurrent{display:flex;justify-content:space-between;align-items:center;gap:10px}.trTop{min-height:48px;margin-bottom:9px}.trTop b{font-size:13px;color:var(--muted)}.trHead{margin:13px 0 10px}.trHead small{white-space:nowrap;color:var(--muted)}.trTabs{margin:10px 0 16px}.trHero{isolation:isolate;background:var(--solid);color:var(--on);position:relative;overflow:hidden;border-radius:18px;padding:19px 17px;margin-bottom:14px}.trHero .eyebrow{color:#f9e6c3}.trHero h2{font-size:31px;margin:9px 0}.trHero div{font-size:14px}.trMark{position:absolute;top:50%;transform:translateY(-50%);right:-23px;z-index:-1;color:#eac787}.dark .trMark,.dark .trHero .eyebrow{color:var(--accent)}
.trSettings{display:flex;gap:10px;align-items:end;margin:10px 0}.trSettings label{font-size:12px;font-weight:700;flex:1;min-width:0;display:block;color:var(--muted)}.trPane :is(input,select){display:block;color:var(--ink);width:100%;height:43px;background:var(--paper);border:1px solid var(--line);border-radius:10px;font-size:16px;font-weight:400;padding:0 8px;min-width:0;margin-top:4px}.trFull{width:100%}.trNote{font-size:13px;color:var(--muted);margin:10px 0;line-height:1.5}.trText{white-space:pre-line;font-size:15px;line-height:1.62;margin:13px 0}.trRow{border-bottom:1px solid var(--line);width:100%;padding:13px 0;min-height:45px;font-size:14px}.trOn{color:var(--accent)}.trRow small,.trStats small,.trCurrent small{display:block;font-size:12px;color:var(--muted);margin-top:3px}.trRow strong{white-space:nowrap}.trStats{display:flex;gap:4px;align-items:start;justify-content:space-around;background:var(--sub);border-radius:13px;text-align:center;padding:13px 4px;margin:8px 0}.trStats>div{flex:1;min-width:0}.trStats b{font:400 22px/1.1 var(--serif);letter-spacing:-.045em}.trLink{color:var(--accent);display:inline-flex;gap:6px;align-items:center;min-height:44px;font-size:14px;font-weight:700}.trFold{border-block:1px solid var(--line);padding:10px 0;margin-top:16px}.trFold summary{font-weight:700;cursor:pointer;padding:7px 0}.trFold p{padding:9px 0}
.trCurrent{margin:12px 0 16px}.trCurrent h2{font-size:25px;margin-top:4px}.trCurrent b{font:400 48px/1 var(--serif);white-space:nowrap;letter-spacing:-.06em}.trCurrent b small{display:inline;font:15px var(--sans)}.trTrack,.trProfile{overflow:hidden;border-radius:5px;display:flex;background:var(--sub);height:7px}.trTrack i{background:var(--warm)}.trPad{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.trCell{border:1px solid var(--line);background:var(--paper);border-radius:13px;min-height:clamp(45px,8dvh,72px);font-size:14px;font-weight:700;text-align:center}.trCell.trCup{background:var(--button);color:var(--btnink)}.trCell.trSelected{background:var(--warm);color:#141b14;border-color:var(--warm)}.trGroup{border-bottom:1px solid var(--line);padding:11px 0}.trGroup h2{margin-top:6px}.trFind{display:flex;gap:7px;margin-bottom:7px}.trFind input{margin:0}.trJump{margin-top:8px}
@media(max-height:560px){.trPane h1{font-size:27px;margin-bottom:7px}.trTabs{margin:7px 0 10px}.trHero{padding:13px 14px;margin-bottom:10px}.trHero h2{font-size:25px;line-height:1.03;margin:4px 0}.trHero div{font-size:13px}.trHero .eyebrow{font-size:9px}.trSettings{margin:8px 0}.trTop{margin:0 70px 1px 0}.trCurrent{margin:9px 0}.trCurrent h2{font-size:23px}.trCell{min-height:45px}}
@media(max-width:679px){.trTop{padding-right:65px;margin-right:0}.trTop .trLink{font-size:13px}.trTop .eyebrow{font-size:10px}.trMark{right:-29px}}@media(min-width:680px){.trPane:nth-child(2) .trTop{padding-right:58px}.trJump{display:none}}
</style>`)
})()
