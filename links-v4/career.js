/* Links career is a private, device-local game ledger. It never writes to Caddie HQ.
   Only completed full holes count. Reloading resumes from the next unscored tee. */
(()=>{
 'use strict';
 const KEY='chqlinks:v4:career.1', $=id=>document.getElementById(id);
 const events=[
   {name:'Sprint',first:0,count:3},
   {name:'Front nine',first:0,count:9},
   {name:'Back nine',first:9,count:9},
   {name:'Third nine',first:18,count:9},
   {name:'Open',first:0,count:18}
 ];
 const sum=nums=>nums.reduce((a,b)=>a+b,0), signed=n=>n>0?'+'+n:n<0?String(n):'E';
 const pct=(x,y)=>y?Math.round(100*x/y)+'%':'—';
 const record=()=>({holes:0,putts:0,penalties:0,fair:0,tries:0,gir:0,birdies:0,aces:0,drive:null,putt:null,low:null});
 const empty=()=>({totals:record(),cards:[],history:[],nines:[],wins:0,played:0,venues:[],best:{},holes:{}});
 const course=c=>PACKS.find(p=>p.id===c.course);
 // Directory entries may omit holes without verified maps. A named nine and
 // the Open must have every physical number, not merely enough entries.
 const rows=(p,i)=>{
   const e=events[i];
   if(!e)return [];
   const holes=i===0?p.holes.slice(0,e.count):p.holes.filter(h=>h.n>e.first&&h.n<=e.first+e.count);
   if(holes.length!==e.count||(i!==0&&holes.some((h,j)=>h.n!==e.first+j+1)))return [];
   return holes;
 };
 const route=c=>{
   const p=course(c);
   // Keep a saved Sprint on its original three holes if new maps appear.
   if(c.event===0&&c.numbers!=null){
     if(!Array.isArray(c.numbers)||c.numbers.length!==3||new Set(c.numbers).size!==3)return [];
     const holes=c.numbers.map(n=>p.holes.find(h=>h.n===n));
     return holes.every(Boolean)?holes:[];
   }
   return rows(p,c.event);
 };
 const withCourse=(idx,fn)=>typeof window.LinksLoad==='function'?window.LinksLoad(idx,fn):fn();
 const valid=c=>c&&course(c)&&Number.isInteger(c.event)&&events[c.event]&&route(c).length===events[c.event].count&&Array.isArray(c.scores)&&c.scores.length<=events[c.event].count&&c.scores.every(s=>Number.isInteger(s)&&s>0)&&Number.isFinite(c.time);
 const finishedCard=c=>c.scores.length===events[c.event].count;
 function formatRecord(r,unit){
   const p=r&&course(r);
   return p&&Number.isFinite(r.value)&&Number.isInteger(r.hole)
    ? '<b>'+(unit?r.value+unit:signed(r.value))+'</b><small>'+p.shortName+' · '+r.hole+'</small>' : '<b>—</b>';
 }
 let db=empty(),local=true,live=null;
 // Storage can be inaccessible in embedded previews or private browsing.
 try{
   const data=localStorage.getItem(KEY);
   if(data){
     const d=JSON.parse(data);
     if(d&&Array.isArray(d.cards)&&Array.isArray(d.history)&&Array.isArray(d.nines)&&Array.isArray(d.venues)){
       db.cards=d.cards.filter(c=>valid(c)&&!finishedCard(c));
       db.history=d.history.filter(c=>valid(c)&&finishedCard(c));
       db.nines=d.nines.filter(Number.isFinite).slice(-8);
       db.venues=d.venues.filter(v=>PACKS.some(p=>p.id===v));
       for(const k of ['wins','played'])if(Number.isSafeInteger(d[k]))db[k]=d[k];
       for(const k of Object.keys(db.totals))if(db.totals[k]===null||Number.isSafeInteger(d.totals?.[k]))db.totals[k]=d.totals?.[k]??db.totals[k];
       for(const [k,v] of Object.entries(d.best||{}))if(Number.isInteger(v)&&/^[-a-z0-9]+:\d+$/.test(k))db.best[k]=v;
       for(const [k,v] of Object.entries(d.holes||{}))if(/^[-a-z0-9]+:\d+$/.test(k)&&v?.plays>0&&['plays','strokes','putts','penalties','gir','best'].every(key=>Number.isSafeInteger(v[key])))db.holes[k]=v;
     }
   }
 }catch{local=false}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(db));local=true}catch{local=false}}
 // The Game handicap is a simulated 18-hole target. Each nine of an Open counts separately.
 function handicap(){
   const best=db.nines.slice().sort((a,b)=>a-b).slice(0,3);
   return best.length?Math.round(20*sum(best)/best.length)/10:null;
 }
 const relative=c=>sum(c.scores)-sum(route(c).slice(0,c.scores.length).map(h=>h.par));
 const key=c=>c.course+':'+c.event;
 // Local, repeatable fictional opponents play the same holes, in the same order.
 function field(c){
   let seed=131;
   for(const char of key(c))seed=(Math.imul(seed,31)+char.charCodeAt(0))>>>0;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const roster=['Avery','Rowan','Morgan','Blake'].map((name,j)=>{
     let score=0;
     for(let i=0;i<events[c.event].count;i++){
       const r=rand()+.085*j;
       if(i<c.scores.length)score+=r<.19?-1:r<.72?0:r<.94?1:2;
     }
     return {name,score};
   });
   roster.unshift({name:'You',score:relative(c),you:true});
   roster.sort((a,b)=>a.score-b.score);
   for(const p of roster){
     p.rank=roster.findIndex(q=>q.score===p.score)+1;
     p.place=(roster.filter(q=>q.score===p.score).length>1?'T':'')+p.rank;
   }
   return roster;
 }
 const you=c=>field(c).find(p=>p.you);
 // A one-shot guard keys off engine identity. Demo, replay and green drills never enter the ledger.
 const counted=new WeakMap();
 const here=g=>!!live&&!g.practiceGreen&&g.course.id===live.course&&(counted.get(g)===live||route(live)[live.scores.length]?.n===g.hole.n);
 const complete=g=>here(g)&&finishedCard(live);
 const leave=()=>{live=null};
 const tee=c=>({idx:PACKS.indexOf(course(c)),hole:route(c)[c.scores.length].n});
 const next=g=>here(g)&&counted.get(g)===live&&!finishedCard(live)?tee(live):null;
 function badge(g){
   if(!here(g))return '';
   const i=live.scores.length+(counted.has(g)?0:1);
   return 'Cup '+i+'/'+events[live.event].count+' · '+signed(relative(live));
 }
 function finished(g){
   const s=g.s;
   if(!s.done||g.practiceGreen||!s.strokes||counted.has(g))return '';
   if(g.retried)return 'Practice · excluded from records';
   const c=here(g)?live:null;
   counted.set(g,c);
   const t=db.totals,delta=s.strokes-g.hole.par,personal=[];
   t.holes++;t.putts+=s.putts;t.penalties+=s.penalties;
   t.tries+=Number(s.fairway!=null);t.fair+=Number(!!s.fairway);t.gir+=Number(!!s.gir);
   t.birdies+=Number(delta<0);t.aces+=Number(s.strokes===1);
   const stats=db.holes[g.course.id+':'+g.hole.n]??={plays:0,strokes:0,putts:0,penalties:0,gir:0,best:s.strokes};
   stats.plays++;
   stats.strokes+=s.strokes;stats.putts+=s.putts;stats.penalties+=s.penalties;
   const teeShot=s.shots.find(a=>a.from==='tee');
   if(teeShot&&s.strokes<=stats.best)stats.tee={club:teeShot.club,carry:Math.round(teeShot.carry),lie:teeShot.lie};
   stats.gir+=Number(!!s.gir);stats.best=Math.min(s.strokes,stats.best);
   function set(k,value,label){
     if(!Number.isFinite(value))return;
     if(!t[k]||(k==='low'?t[k].value>value:t[k].value<value)){
       if(label)personal.push(label);
       t[k]={course:g.course.id,hole:g.hole.n,value};
     }
   }
   set('low',delta,'');
   for(const a of s.shots){
     if(a.from==='tee'&&a.club==='Dr'&&['fairway','green'].includes(a.lie)&&!a.penalty)set('drive',Math.round(a.distance),'Best drive');
     if(a.kind==='putt'&&a.holed)set('putt',Math.round(a.toPin*30)/10,'Best putt');
   }
   let msg=personal.join(' · ');
   if(c){
     c.scores.push(s.strokes);
     const place=you(c);
     if(c.scores.length%9===0){
       const par=sum(route(c).slice(0,c.scores.length).slice(-9).map(h=>h.par));
       db.nines.push(sum(c.scores.slice(-9))-par);db.nines=db.nines.slice(-8);
     }
     if(finishedCard(c)){
       db.cards=db.cards.filter(k=>k!==c);
       db.history.unshift(c);db.history=db.history.slice(0,30);
       db.played++;
       if(place.rank===1){
         db.wins++;
         if(!db.venues.includes(c.course))db.venues.push(c.course);
       }
       db.best[key(c)]=Math.min(db.best[key(c)]??Infinity,sum(c.scores));
     }
     msg=(finishedCard(c)?'Final':'Cup')+' · '+place.place+' of 5 · '+signed(relative(c));
   }
   save();
   return msg;
 }
 const flag='<svg viewBox="0 0 126 98" aria-hidden="true"><circle cx="84" cy="46" r="34" fill="#ffe2a0"/><path fill="#589885" d="M0 75Q22 37 61 56T126 41V98H0Z"/><path fill="#2e705a" d="M0 77Q25 89 69 67T126 63V98H0Z"/><path fill="#7bac71" d="M0 84Q32 73 72 77T126 75V98H0Z"/><ellipse fill="#113629" cx="69" cy="80" rx="7" ry="2"/><path stroke="#143d2f" stroke-width="2" d="M69 80V12"/><path fill="#e95f41" d="M68 12l-28 9 28 9Z"/></svg>';
 function hero(title,sub,note){
   return '<div class="cr-hero">'+flag+'<div><small>'+sub+'</small><strong>'+title+'</strong><span>'+note+'</span></div></div>';
 }
 function cells(rows){
   return '<div class="cr-stats">'+rows.map(([label,val])=>'<div><small>'+label+'</small><b>'+val+'</b></div>').join('')+'</div>';
 }
 const storage=()=>local?'Saved in this browser after each completed hole.':'Storage unavailable. This session only.';
 const footer=()=>'<p class="cr-foot">'+storage()+' Private game scores stay separate from your real rounds.</p>';
 const title=c=>course(c).shortName+' · '+events[c.event].name;
 function leaderboard(c){
   return '<h3>Leaderboard</h3><table class="cr-board"><thead><tr><th>Place</th><th>Player</th><th>To par</th></tr></thead><tbody>'+
    field(c).map(p=>'<tr'+(p.you?' class="cr-you"':'')+'><td>'+p.place+'</td><td>'+p.name+'</td><td>'+signed(p.score)+'</td></tr>').join('')+
    '</tbody></table><small>Stroke play · Four simulated opponents · Ties share the win.</small>';
 }
 function scorecard(c){
   const holes=route(c);
   let html='<h3>Scorecard</h3>';
   for(let i=0;i<holes.length;i+=9){
     const row=holes.slice(i,i+9),scores=c.scores.slice(i,i+9);
     html+='<table class="cr-card"><thead><tr><th>Hole</th>'+row.map(h=>'<th>'+h.n+'</th>').join('')+'<th>Σ</th></tr></thead><tbody><tr><td>Par</td>'+row.map(h=>'<td>'+h.par+'</td>').join('')+'<td>'+sum(row.map(h=>h.par))+'</td></tr><tr><td>You</td>'+
       row.map((h,j)=>'<td class="'+(scores[j]<h.par?'cr-under':scores[j]>h.par?'cr-over':'')+'">'+(scores[j]??'·')+'</td>').join('')+'<td>'+sum(scores)+'</td></tr></tbody></table>';
   }
   return html;
 }
 function open({game,show,begin}){
   let pack=game.course.id,event=0;
   const bind=(k,fn)=>{const el=$('cr-'+k);if(el)el.onclick=fn};
   const nameTab=['Tour','Results','Records','Prep'];
   function page(tab,content){
     const tabs=nameTab.map((label,i)=>'<button id="cr-nav'+i+'" aria-pressed="'+(i===tab)+'" class="'+(i===tab?'selected':'')+'">'+label+'</button>').join('');
     show('Links career','<section class="cr"><nav aria-label="Career pages">'+tabs+'</nav>'+content+footer()+'</section>');
     [tour,results,records,prep].forEach((fn,i)=>bind('nav'+i,()=>fn()));
   }
   function launch(c){
     const idx=PACKS.indexOf(course(c));
     // A failed or superseded pack load must leave the existing card intact.
     return withCourse(idx,()=>{
       if(!valid(c)||finishedCard(c))return;
       const t=tee(c);
       live=c;
       if(!db.cards.includes(c)){db.cards.unshift(c);save()}
       begin(t.idx,t.hole);
     });
   }
   function detail(c){
     const n=c.scores.length,done=finishedCard(c),e=events[c.event],p=you(c),inPlay=here(game)&&live===c&&!game.s.done;
     const target=Number.isFinite(c.target)?'<p>Game target '+c.target+' gross strokes · Set at entry</p>':'';
     const label=done?(p.rank===1?(p.place==='T1'?'Shared win':'Winner'):'Place '+p.place+' of 5'):n?'Through '+n+' of '+e.count:'Ready to tee off';
     const btn=done?'Choose a tournament':inPlay?'Back to play':'Play hole '+tee(c).hole;
     const all=course(c).holes;
     const onward=done&&live===c&&complete(game)?all[(all.findIndex(h=>h.n===route(c).at(-1).n)+1)%all.length]:null;
     page(done?1:0,hero(label,title(c),n?sum(c.scores)+' strokes · '+signed(relative(c))+' to par':'Par '+sum(route(c).map(h=>h.par)))+
       '<button id="cr-go" class="gold">'+btn+'</button>'+
       (onward?'<button class="cr-line" id="cr-onward">Continue in practice<b>Hole '+onward.n+' ›</b></button>':'')+
       target+scorecard(c)+leaderboard(c));
     bind('go',()=>done?tour():inPlay?$('sheet').close():launch(c));
     if(onward)bind('onward',()=>{
       const idx=PACKS.indexOf(course(c));
       return withCourse(idx,()=>{leave();begin(idx,onward.n)});
     });
   }
   function tour(){
     const p=PACKS.find(k=>k.id===pack);
     const routes=events.map((e,i)=>rows(p,i));
     if(!routes[event]?.length)event=0;
     const holes=routes[event],e=events[event];
     const selected={course:pack,event};
     if(event===0)selected.numbers=holes.map(h=>h.n);
     const target=e.count>=9&&handicap()!==null?Math.round(sum(holes.map(h=>h.par))+handicap()*e.count/18):null;
     const existing=db.cards.find(c=>key(c)===key(selected));
     const playing=here(game)&&!game.s.done;
     const byCourse='<select id="cr-pack" aria-label="Tournament course">'+PACKS.map((k,i)=>'<option value="'+i+'"'+(k===p?' selected':'')+'>'+k.shortName+'</option>').join('')+'</select>';
     const byRoute='<select id="cr-event" aria-label="Tournament holes">'+events.map((r,i)=>{
       const path=routes[i];if(!path.length)return '';
       const first=path[0].n,last=path.at(-1).n;
       const label=last-first+1===r.count?first+'–'+last:path.map(h=>h.n).join(', ');
       return '<option value="'+i+'"'+(i===event?' selected':'')+'>'+r.name+' · '+label+'</option>';
     }).join('')+'</select>';
     const active=db.cards.map((c,i)=>'<button class="cr-line" id="cr-card'+i+'"><span>'+title(c)+'<small>'+c.scores.length+' of '+events[c.event].count+' played · '+signed(relative(c))+'</small></span><b>'+(playing&&live===c?'In play':'Resume')+' ›</b></button>').join('');
     const summary='Par '+sum(holes.map(h=>h.par))+' · '+(target===null?'Gross strokes':'Game target '+target);
     page(0,(active?'<h3>Your open cards</h3>'+active+'<h3>Choose an event</h3>':hero('Links Cup','Private tour',db.wins+' wins · '+db.venues.length+' of '+PACKS.length+' venues won'))+
       '<div class="cr-pick">'+byCourse+(holes.length?byRoute:'')+'</div>'+
       (holes.length?
       '<div class="cr-route"><span>'+summary+'</span><span>'+(db.best[key(selected)]?'Best '+db.best[key(selected)]:'')+'</span></div>'+
       '<button class="gold" id="cr-play">'+(existing?'View open card':'Start '+e.count+' holes')+'</button>':
       '<p>Choose a course with at least three mapped holes to start a tournament.</p>')+
       '<p>Beat four simulated players with the fewest strokes. Every shot counts, including tap-ins and penalties. Retries are off.</p>'+
       '<small>Starting or resuming moves you to a fresh tee. Unfinished holes restart. Your other tournament cards stay available.</small>');
     $('cr-pack').onchange=e=>{pack=PACKS[+e.target.value].id;tour()};
     if(holes.length){
       $('cr-event').onchange=e=>{event=+e.target.value;tour()};
       bind('play',()=>existing?detail(existing):launch({...selected,scores:[],time:Date.now(),target}));
     }
     db.cards.forEach((c,i)=>bind('card'+i,()=>detail(c)));
   }
   function results(){
     const rows=db.history.map((c,i)=>'<button id="cr-result'+i+'" class="cr-line"><span>'+title(c)+'<small>'+new Date(c.time).toLocaleDateString()+' · '+sum(c.scores)+' strokes · '+signed(relative(c))+'</small></span><b>'+you(c).place+' of 5 ›</b></button>');
     page(1,hero(db.wins+' wins','Tour results',db.played+' tournaments finished')+
       (rows.length?'<h3>Last '+rows.length+' scorecards</h3>'+rows.join(''):'<p>Finish a tournament to see your scorecard and final standings.</p><button class="gold" id="cr-tour">Choose an event</button>'));
     db.history.forEach((c,i)=>bind('result'+i,()=>detail(c)));
     bind('tour',tour);
   }
   function records(){
     const t=db.totals,h=handicap();
     const nines=db.nines.map(s=>'<span>'+signed(s)+'</span>').join('');
     const best=Object.entries(db.best).map(([k,v])=>{
       const [id,index]=k.split(':'), c={course:id,event:+index};
       return course(c)&&events[c.event]?'<div class="cr-line"><span>'+title(c)+'</span><b>'+v+'</b></div>':'';
     }).join('');
     page(2,hero(h===null?'Unrated':h.toFixed(1),'Game handicap · Unofficial',h===null?'Finish a nine to qualify':db.nines.length+' recent nines · 18-hole target')+
       '<details><summary>How the target works</summary><p>Double your average score relative to par from the best three of your last eight tournament nines. With fewer than three, use all available nines. The Open counts as two nines. Negative means under par. No course ratings or slope adjustments.</p>'+
       '<p>Upcoming nines use half the target, rounded with par to a whole score. Tournament standings always use gross scores. For game practice only.</p>'+
       (nines?'<small>Recent nines · Oldest first</small><div class="cr-nines">'+nines+'</div>':'')+'</details>'+
       '<h3>Full holes · Practice &amp; tournaments</h3>'+
       cells([['Holes',t.holes],['Greens hit',pct(t.gir,t.holes)],['Fairways',pct(t.fair,t.tries)],['Putts / hole',t.holes?(t.putts/t.holes).toFixed(2):'—'],['Birdie+',t.birdies],['Aces',t.aces]])+
       '<h3>Personal records</h3>'+
       [['Best hole',formatRecord(t.low,'')],['Longest drive',formatRecord(t.drive,' yd')],['Longest putt made',formatRecord(t.putt,' ft')]].map(([label,val])=>'<div class="cr-line"><span>'+label+'</span><span>'+val+'</span></div>').join('')+
       '<p>Drive distance includes roll and requires a driver tee shot finishing on fairway or green. Putts use starting distance and exclude tap-ins. Putting drills are excluded.</p>'+
       (best?'<h3>Lowest tournament scores</h3>'+best:''));
   }
   function prep(id=game.course.id,n){
     const p=PACKS.find(k=>k.id===id),idx=PACKS.indexOf(p),tee=p.tees.find(t=>t.id===p.defaultTee)||p.tees[0];
     const rows=p.holes.map((h,i)=>{
       const stats=db.holes[id+':'+h.n];
       return {h,stats,avg:stats?stats.strokes/stats.plays-h.par:null,yd:tee?.yards?.[i]};
     });
     const practiced=rows.filter(r=>r.stats).sort((a,b)=>b.avg-a.avg||b.stats.plays-a.stats.plays);
     const focus=rows.find(r=>r.h.n===n)||practiced[0]||rows.find(r=>game.course.id===id&&r.h.n===game.hole.n)||rows[0];
     const {h,stats,yd}=focus;
     const menu='<select id="cr-course" aria-label="Course to study">'+PACKS.map((k,i)=>'<option value="'+i+'"'+(k===p?' selected':'')+'>'+k.shortName+' · '+k.holes.filter(h=>db.holes[k.id+':'+h.n]).length+'/'+k.holes.length+' played</option>').join('')+'</select>';
     const holes='<div class="cr-holes">'+rows.map(r=>{
       const grade=r.avg===null?'':r.avg<=0?'good':r.avg<=1?'mid':'high';
       const label=r.avg===null?'unplayed':r.avg.toFixed(1)+' average to par';
       return '<button id="cr-hole'+r.h.n+'" aria-label="Hole '+r.h.n+', '+label+'" aria-pressed="'+(focus===r)+'" class="'+grade+'">'+r.h.n+'</button>';
     }).join('')+'</div>';
     const metrics=stats?cells([['Attempts',stats.plays],['Avg to par',signed(Math.round(focus.avg*10)/10)],['Best',stats.best],['Putts / hole',(stats.putts/stats.plays).toFixed(1)],['Greens hit',pct(stats.gir,stats.plays)],['Penalties',stats.penalties]]):'<p>Play this hole from tee to cup to record your first score here.</p>';
     const shot=stats?.tee;
     const bestTee=typeof shot?.club==='string'&&/^[a-zA-Z0-9°]{1,9}$/.test(shot.club)&&Number.isInteger(shot.carry)&&typeof shot.lie==='string'&&/^[a-z]{1,12}$/.test(shot.lie)
       ? '<p>Tee shot on your best game score · '+(shot.club==='Dr'?'driver':shot.club)+' · '+shot.carry+' yd carry · '+(shot.lie==='ob'?'OB':shot.lie)+' finish</p>':'';
     const cue=!stats?'':stats.penalties/stats.plays>=.5?'Use Scout to compare a shorter landing area with the line you usually play.':stats.putts/stats.plays>2?'Look at the green’s slope and rehearse the first putt at two different speeds.':stats.gir/stats.plays<.5?'Check the approach carry and rollout to the middle of the green.':'Try the same tee shot in Breezy conditions and compare the finish.';
     page(3,menu+holes+'<div class="cr-legend"><span>Par or better</span><span>Up to +1</span><span>Over +1</span></div>'+
       '<h3>Hole '+h.n+' · Par '+h.par+(yd?' · '+yd+' yd':'')+'</h3>'+metrics+bestTee+(cue?'<small>'+cue+'</small>':'')+
       '<button id="cr-study" class="gold">Practice hole '+h.n+'</button>'+
       '<p>'+(practiced.length>1?'Hole '+practiced[0].h.n+' has the highest average score relative to par across the '+practiced.length+' holes played here. ':'')+'Colors reflect your game scores. Pick a hole to review or practice it from the tee.</p>'+
       '<small>Starting practice restarts any unfinished hole. Completed tournament holes are saved.</small>');
     $('cr-course').onchange=e=>prep(PACKS[+e.target.value].id);
     rows.forEach(r=>bind('hole'+r.h.n,()=>prep(id,r.h.n)));
     bind('study',()=>withCourse(idx,()=>{leave();begin(idx,h.n)}));
   }
   if(here(game))detail(live);
   else tour();
 }
 window.Career=Object.freeze({open,active:here,complete,next,finished,leave,badge,handicap});
})();
