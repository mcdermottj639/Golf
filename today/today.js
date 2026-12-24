(()=>{
 const journal=views.home,tot=(a,f)=>a.reduce((s,x)=>s+f(x),0),avg=(a,f)=>a.length?tot(a,f)/a.length:null,pc=(n,d)=>d?Math.round(100*n/d)+'%':'—',fix=(x,p=1)=>x==null?'—':x.toFixed(p),when=v=>v.length>10?new Date(v).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'}):new Date(v+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}),label=r=>esc(r.course.replace(' Golf Course','').split(' · ')[0])
 // GOLF+ leaves a reading empty when it has none. Empty is not zero, so no total is shown.
 const totalSG=a=>a.length&&a.every(p=>Number.isFinite(p.sg))?tot(a,p=>p.sg):null
 let lens=0,hole=17,metric=-1,club=Math.min(5,D.range.length-1),edition=false,scope=0
 const b=(fn,txt,c='')=>'<button class="'+c+'" onclick="'+fn+'">'+txt+'</button>',link=(key,t,a='')=>b("go('"+key+"'"+(a?','+a:'')+")",t+' '+ico('arrow',14),'tdlink'),head=(cap,title,right='')=>'<div class="tdhead"><div><small>'+cap+'</small><h2>'+title+'</h2></div>'+right+'</div>',card=(s,c='')=>'<section class="tdcard '+c+'">'+s+'</section>',seg=(items,ix,action)=>'<div class="tdseg">'+items.map((s,i)=>'<button aria-pressed="'+(ix===i)+'" onclick="Today.'+action+'('+i+')">'+s+'</button>').join('')+'</div>'
 function list(){return [...(window.playArchive?.().map((r,idx)=>({...r,idx}))||[]),...D.rounds].sort((a,b)=>b.date.localeCompare(a.date))}
 const real=()=>list().filter(r=>!r.sim),full=sim=>list().filter(r=>!!r.sim===sim&&r.holes.length===18),vr=()=>D.golf.rounds.slice().sort((a,b)=>b.playedAt.localeCompare(a.playedAt))[0]
 const quickCount=sim=>Array.isArray(D.scoreOnly)?D.scoreOnly.filter(r=>r&&Number.isFinite(r.score)&&!!r.sim===sim).length:0
 function noCourse(){
  const count=quickCount(false),title=count?count+(count===1?' saved course score':' saved course scores'):'No on-course cards'
  return '<section class="pane td">'+toolbar()+head('On course',title,link('play','Play'))+
   (count?'<p class="tdnote">Scores without hole details are in Rounds.</p>':'')+link('rounds','View rounds','{sim:false}')+'</section><section class="pane td">'+virtual()+'</section>'
 }
 function calc(){
 let cards=real().filter(r=>r.holes.some(h=>h.fw!=null||h.gir!=null||h.putts!=null));let live=cards.filter(r=>r.live||r.local);if(tot(live,r=>r.holes.length)>=18)cards=live
 if(scope)cards=cards.slice(0,1)
 const holes=cards.flatMap(r=>r.holes.map(h=>({...h,r}))),fw=holes.filter(h=>h.par>3&&h.fw!=null),gir=holes.filter(h=>h.gir!=null),miss=gir.filter(h=>!h.gir&&h.s!=null),p=holes.filter(h=>h.putts!=null),saves=miss.filter(h=>h.s<=h.par),putts=tot(p,h=>h.putts)
 return {holes,cards,p,putts,saves,miss,groups:[['Fairways',fw,h=>!!h.fw],['Greens',gir,h=>!!h.gir],['Up & down',miss,h=>h.s<=h.par],['Putts / hole',p,h=>h.putts<=2]]}
 }
 function tiles(d){
 const {groups,p,putts,cards,holes}=d, rates=groups.map(([,a,test])=>a.length?a.filter(test).length/a.length:Infinity),low=rates.indexOf(Math.min(...rates.slice(0,3)))
 let result='<div class="tdtiles">'+groups.map(([name,a,test],i)=>{let n=a.filter(test).length;return b('Today.metric('+i+')','<small>'+name+'</small><strong>'+(i===3?fix(avg(p,h=>h.putts),2):pc(n,a.length))+'</strong><span>'+(i===3?putts+' on '+p.length:n+' of '+a.length)+'</span><i><em style="width:'+(a.length?100*rates[i]:0)+'%"></em></i>',(i===low&&a.length?'tdweak ':'')+(metric===i?'tdsel':''))}).join('')+'</div>'
 if(metric>=0){let [name,a,test]=groups[metric],bad=a.filter(h=>!test(h)),q={OB:'Out of bounds',S:'Short',L:'Left',R:'Right',Lg:'Long'},counts={}
 for(let h of bad){let k=metric===3?h.putts+' putts':metric===2?fmt(h.s-h.par)+' vs par':q[metric?h.gmiss:h.fmiss]||'Unassigned';counts[k]=(counts[k]||0)+1}
 result+=card(head(metric===3?'3+ putts':metric===2?'Missed saves':'Miss breakdown',name,b('Today.metric(-1)','Close','tdlink'))+'<p>'+Object.entries(counts).map(([k,v])=>k+' <b>'+v+'</b>').join(' · ')+(bad.length?'':'No recorded misses')+'</p><div class="tdholes">'+bad.map(h=>b('Today.toHole('+real().findIndex(r=>r.todayId===h.r.todayId&&r.date===h.r.date&&r.course===h.r.course&&r.score===h.r.score&&r.tees===h.r.tees&&r.idx===h.r.idx)+','+h.n+')',(cards.length>1?when(h.r.date)+' · ':'')+'H'+h.n)).join('')+'</div>')}
 const off=groups[0][1].filter(h=>!h.fw),save=off.filter(h=>h.s<=h.par).length
 result+='<div class="tdline"><span>Scramble · missed fairways</span><b>'+pc(save,off.length)+' · '+save+'/'+off.length+'</b></div>'
 return result+'<p class="tdnote">'+cards.length+' tracked '+(cards.length===1?'card':'cards')+' · '+holes.length+' holes · '+(real().length-cards.length)+' other detailed cards'+(quickCount(false)?' · '+quickCount(false)+' score only':'')+' in Rounds. Tap a stat for misses. Putts bar shows holes in two or fewer.</p>'
 }
 function putting(d){
   return '<div class="tdShortcuts">'+
     b("Today.putting()",'<div><small>Putting</small><strong>Explore holes</strong><span>'+d.p.length+' tracked · '+d.putts+' putts</span></div>'+ico('arrow',19),'tdfilm tdPutting')+
     b("go('train',{view:'film'})",'<div><small>Film · Dec 13</small><strong>1.87:1</strong><span>Tempo · 2 putts</span></div><div><small>Start lines</small><strong>0.5° apart</strong><span>Reverse overlap</span></div>'+ico('arrow',19),'tdfilm')+'</div>'
 }
 function chart(){
 if(lens===2&&!D.golf.rounds.length)lens=0
 if(lens!==2&&!full(!!lens).length)return head('Latest 18','No complete card')+seg(['Course','Simulator','GOLF+'],lens,'lens')
 
 const r=lens===2?vr():full(!!lens)[0],plus=lens===2
 if(plus&&totalSG(r.putts)==null)return head('Latest 18 · '+when(r.playedAt),esc(r.name),b('Today.detail()','Details '+ico('arrow',14),'tdlink'))+seg(['Course','Simulator','GOLF+'],lens,'lens')+'<p class="tdnote">Some putts in this round have no strokes gained reading, so there is no total. Details lists every putt.</p>'
 const vals=Array.from({length:18},(_,i)=>plus?tot(r.putts.filter(p=>p.hole<=i+1),p=>p.sg):tot(r.holes.slice(0,i+1),h=>h.s-h.par)),low=Math.min(...vals,0),hi=Math.max(...vals,0),y=v=>10+(hi-v)*85/(hi-low||1),x=i=>7+i*17,points=vals.map((v,i)=>x(i)+','+y(v)).join(' '),h=r.holes?.[hole],shots=Array.isArray(r.putts)?r.putts.filter(p=>p.hole===hole+1):[],stat=plus?shots.length+' putts · '+shots[0].start+' ft start':'Par '+h.par+' · '+h.s+' strokes'+(h.putts!=null?' · '+h.putts+' putts':'')
 return head('Latest 18 · '+when(r.date||r.playedAt),plus?esc(r.name):label(r),b('Today.detail()','Details '+ico('arrow',14),'tdlink'))+seg(['Course','Simulator','GOLF+'],lens,'lens')+'<div class="tdline"><span>'+(plus?'Cumulative SG':'Cumulative to par')+'</span><b>'+fmt(vals.at(-1),plus?2:0)+'</b></div><div class="tdgraph"><svg viewBox="0 0 303 106" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="tdgr" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="M7 '+y(0)+'H296" stroke="currentColor" opacity=".36" stroke-dasharray="4 3"/><polygon fill="url(#tdgr)" points="7,105 '+points+' 296,105"/><polyline points="'+points+'" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round"/>'+vals.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="2.4" fill="currentColor"/>').join('')+'<line id="tdmarker" y1="2" y2="104" stroke="var(--accent)" stroke-dasharray="2 2"/><circle id="tddot" r="5" fill="var(--accent)" stroke="var(--paper)" stroke-width="2"/></svg><input type="range" min="1" max="18" value="'+(hole+1)+'" aria-label="Inspect hole" oninput="Today.seek(+this.value)"></div><div class="tdread" aria-live="polite"><b>H'+(hole+1)+'</b><span>'+stat+'</span><strong>'+fmt(vals[hole],plus?2:0)+'</strong></div>'
 }
 function position(){let dot=$('#tddot');if(!dot)return;let target=$('.tdgraph svg').querySelectorAll('circle')[hole];for(let a of ['cx','cy'])dot.setAttribute(a,target.getAttribute(a));for(let a of ['x1','x2'])$('#tdmarker').setAttribute(a,target.getAttribute('cx'))}
 function comparison(){
 const a=full(false),s=full(true),m=rows=>avg(rows,r=>r.score),delta=m(a)-m(s)
 if(!a.length||!s.length)return '';return card(head('18-hole averages','Course vs. sim',link('rounds','Sim','{sim:true}'))+'<div class="tdcompare"><div><strong>'+fix(m(a))+'</strong>Course · '+a.length+'</div><b>'+fix(Math.abs(delta))+(delta?' fewer':' even')+'<br>'+(delta>0?'on sim':delta<0?'on course':'· level')+'</b><div><strong>'+fix(m(s))+'</strong>Sim · '+s.length+'</div></div><p>Separate samples. Nine-hole scores stay in Rounds.</p>')
 }
 function score(d){if(!D.stats.at(-1)?.scoring)return '';let a=d.holes.filter(h=>h.s!=null),g=D.stats.at(-1)
 return card(head('On course · '+a.length+' holes','Scoring by par',link('rounds','GHIN','{stats:true}'))+[3,4,5].map(n=>{let v=a.filter(h=>h.par===n),m=avg(v,h=>h.s);return '<div class="tdpar"><b>Par '+n+'</b><i><em style="width:'+Math.min(100,100*m/7)+'%"></em><u style="left:'+100*n/7+'%"></u></i><b>'+fix(m,2)+'</b><span>'+v.length+' holes</span></div>'}).join('')+'<p>Ticks mark par. GHIN · '+g.roundsScoring+' rounds through '+when(g.coversThrough)+'</p><div class="tdtrio">'+['birdie','par','bogey','double','triple'].map(k=>'<div><b>'+g.scoring[k]+'%</b>'+k+'</div>').join('')+'</div>')}
 function rankRow(){const h=seasonRanks()[0];return h?b("go('putt')",'<strong style="font-size:20px;white-space:nowrap">#'+h.rank.toLocaleString('en-US')+'</strong><div><small>season rank · of '+h.entries.toLocaleString('en-US')+'</small><b>Top '+topShare(h)+'%</b><span>'+placesMoved(h.weeklyMove)+' this week</span></div>'+ico('arrow',15),'tdev'):''}
 function virtual(){if(!D.golf.rounds.length)return card(head("GOLF+","Putting tour",b("tourOpen()","Open dashboard ↗","tdlink"))+"<p>Private results appear here once this browser is connected.</p>"+link("train","Three-grip test","{drill:'grip'}"));let p=D.golf.rounds.flatMap(r=>r.putts).filter(x=>x.start>10&&x.start<=20),m=p.filter(x=>!x.made),rolled=m.filter(x=>Number.isFinite(x.roll)),ev=latestEvents()
 return card(head('GOLF+ · saved standings','Putting tour',link('putt','Lab','{lab:true}'))+rankRow()+ev.map(e=>b("go('putt',{event:'"+e.kind+"'})",'<strong>'+esc(e.rank)+'</strong><div><small>'+e.kind+' · '+e.entries+' players</small><b>'+esc(e.course)+'</b><span>'+fmt(e.field,2)+' field · '+fmt(e.top10,2)+' top 10</span></div>'+ico('arrow',15),'tdev')).join('')+'<p>Updated '+tourTime()+'</p>'+b("go('putt',{lab:true})",'<b>Over 10–20 ft · '+(p.length-m.length)+' / '+p.length+' made</b><strong>'+fmt(totalSG(p),2)+' SG</strong>','tdline')+'<p>Roll vs. start · '+rolled.filter(x=>x.roll>x.start).length+' longer · '+rolled.filter(x=>x.roll<x.start).length+' shorter. Pace proxy only.</p>'+link('train',window.trainingSummary?.()?.count?'Continue grip test':'Three-grip test','{drill:"grip"}'.replaceAll('"',"'"))+'<a href="../golfplus/index.html" onclick="tourOpen();return false" class="tdlink">Live dashboard ↗</a>')}
 function studio(){const clubs=D.range,sessionDate=D.bays.find(day=>day.detail?.rangeShots===clubs)?.date;if(!clubs.length)return card(head("Practice","Club distances",link("bag","Bag")));let c=clubs[club]||clubs[0],a=c.avg;return card(head('TrackMan'+(sessionDate?' · '+when(sessionDate):''),'Shot studio',b('Today.studio(true)','Full Studio '+ico('arrow',14),'tdlink'))+'<select aria-label="Club" onchange="Today.club(+this.value)">'+clubs.map((v,i)=>'<option value="'+i+'" '+(v===c?'selected':'')+'>'+esc(v.club.split(' · ')[0])+'</option>').join('')+'</select><div class="tdtrio">'+[['Carry · yd',a.carry],['Apex · ft',a.apex],['Ball · mph',a.bs],['Smash',a.smash]].map(([k,v],i)=>'<div><b>'+fix(v,i===3?2:1)+'</b>'+k+'</div>').join('')+'</div><p>'+a.n+' of '+c.shots.length+' swings in average · Path '+fmt(a.path,1)+'° · Face '+fmt(a.face,1)+'°</p>'+b('CC.open()','Compare clubs '+ico('arrow',14),'tdlink')+link('bag','Club finder','{target:'+Math.round(a.carry)+'}'),'tdstudio')}
 function toolbar(){
  return '<div class="tdtools">'+
   b("parent.todayExit('links')",ico('flag',16)+'Play Links','td-links')+
   b('AllTools.show()','Tools')+b("parent.todayExit('home')","Classic")+
   b('Today.edition()',edition?'Today':'Journal')+b('Today.studio(false)','Studio')+
   b('CC.open()','Compare')+'</div>'
 }
 views.home=()=>{
 if(!real().length)return noCourse();if(edition)return journal().replace('<section class="pane edCover">','<section class="pane edCover">'+toolbar())
 const d=calc(),r=full(false)[0]||real()[0],v=window.roundSummary?.(),a=real()
 queueMicrotask(position)
 return '<section class="pane td">'+toolbar()+'<div class="tdhero" style="--pic:url('+MAPS[0].src+')">'+b("go('rounds',{sim:false})",'<small>Last '+r.holes.length+' · '+when(r.date)+'</small><div><strong>'+r.score+'</strong><b>'+fmt(r.score-r.par)+'</b></div><span>'+label(r)+'</span>')+b("go('play')",ico('flag',18)+(D.hasLive?'Resume round':v?'Resume H'+v.hole:'Play a round'),'tdplay')+'</div><div class="tdmeta">'+b("go('rounds',{stats:true})",'<b>'+D.profile.handicap+'</b> HCP')+b("go('rounds',{sim:false})",'<b>'+(a.length+quickCount(false))+'</b> course cards')+b("go('play')",'<b>'+D.prep.length+'</b> guides')+'</div>'+head('Real rounds','On course',seg(['All','Latest'],scope,'scope'))+tiles(d)+putting(d)+CourseStats.render(d)+score(d)+'</section><section class="pane td tdLower">'+card(chart(),'tdchart')+comparison()+studio()+virtual()+b("go('records')",'Search all records '+ico('arrow',18),'tdlink')+'</section>'
 }
 window.Today={
   putting(){CourseStats.select(2);$('.csCard')?.scrollIntoView({block:'start'})},
   breakdown:()=>{edition=false;go('home');const section=$('.csCard');if(!section)return toast('No tracked shots to break down.');section.scrollIntoView({block:'start'})},reset:(journal=false)=>{edition=journal},metric:i=>{metric=i===metric?-1:i;render(true)},edition:()=>{window.todayStep?.('home',undefined,!edition);edition=!edition;render()},scope:i=>{scope=i;metric=-1;render(true)},lens:i=>{if(i===2&&!D.golf.rounds.length)return tourOpen();lens=i;hole=17;render(true)},club:i=>{club=i;render(true)},seek:n=>{hole=n-1;let el=document.createElement('div');el.innerHTML=chart();$('.tdread').replaceWith(el.querySelector('.tdread'));position()},toHole:(i,n)=>go('rounds',{sim:false,card:real()[i],hole:n}),detail:()=>lens===2?(go('putt',{round:vr().id}),jumpRight()):go('rounds',{sim:!!lens,card:full(!!lens)[0],hole:hole+1}),studio:detail=>{
 if(!D.range.length)return go('bag');const box=$('#tdmodal'),frame=$('#tdframe');if(!frame.src)frame.src='studio.html'
 const set=()=>{frame.contentWindow.document.documentElement.classList.toggle('dark',dark);if(detail)frame.contentWindow.study(club)}
 if(frame.contentWindow?.study)set();else frame.onload=set
 box.showModal()
 }}
})()
