(()=>{
'use strict';
const labels={unknown:'Unknown',claw:'Claw, no press',press:'Conventional + press',conventional:'Conventional, no press',mixed:'Mixed, no press'};
const bands=[['All distances',n=>true],['Under 4 ft',n=>n<4],['4 to <8 ft',n=>n>=4&&n<8],['8 to 10 ft',n=>n>=8&&n<=10],['>10 to 20 ft',n=>n>10&&n<=20],['>20 to 35 ft',n=>n>20&&n<=35],['Over 35 ft',n=>n>35]];
const sum=(a,f)=>a.reduce((s,p)=>s+f(p),0),sg=a=>Math.round(sum(a,p=>p.sg)*100)/100,withSG=a=>a.length&&a.every(p=>Number.isFinite(p.sg))?sg(a):null;
const signed=x=>Number.isFinite(x)?fmt(Math.abs(x)<.005?0:x,2):'—';
const gain=x=>'<span class="'+(Number.isFinite(x)?x>0?'gpWin':x<0?'gpLoss':'':'')+'">'+signed(x)+'</span>';
const pace=p=>p.made?'In':!Number.isFinite(p.roll)||!Number.isFinite(p.start)?'Unknown':p.roll<p.start?'Short':p.roll>p.start?'Long':'Level';
const avgLeave=x=>{const a=x.filter(p=>p.made===false&&Number.isFinite(p.leave));return a.length?(sum(a,p=>p.leave)/a.length).toFixed(1)+' ft':'—'};
const stamp=x=>x&&!isNaN(Date.parse(x))?new Date(x).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET':'Time unavailable';
const dayOf=x=>new Date(x).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'});
const tag=t=>'<div class="gpTag">'+t+'</div>',foot=t=>'<p class="gpFoot">'+t+'</p>';
const toggle=(fn,arr,i)=>'<div class="gpSwitch">'+arr.map(([k,v])=>'<button aria-pressed="'+(k===i)+'" onclick="Putt.'+fn+'(\''+k+'\')">'+v+'</button>').join('')+'</div>';
const trio=(arr,ink=false)=>'<div class="gpStats'+(ink?' gpInk':'')+'">'+arr.map(([v,s])=>'<div><b>'+v+'</b><small>'+s+'</small></div>').join('')+'</div>';
const push=(fn,t)=>'<button class="gpPush" onclick="'+fn+'">'+t+ico('arrow',18)+'</button>';
const details=(title,body)=>'<details class="gpBook"><summary>'+title+ico('down',18)+'</summary>'+body+'</details>';
const table=(labels,vals)=>'<table class="gpTable"><thead><tr>'+labels.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+vals.map(a=>'<tr>'+a.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const log=a=>table(['H · P','Start','Roll','Leave','Miss¹','SG'],a.map(p=>[p.hole+' · '+p.putt,p.start??'—',p.roll??'—',p.made?'0':p.leave??'—',p.made?'In':direction(p)||'—',gain(p.sg)]))+foot('¹ History only. A dash means no verified label. Distances in feet.');
const V={event:'weekly',lab:false,r:0,h:null,band:4,grip:'all',scope:'all',stage:'all'};
let E=[],R=[],A=[],holes=[],curve=[],roundInfo=null;
const chooseH=i=>{V.h=+i;drawHole()};
const current=()=>D.golf.events.find(x=>x.id===V.archive&&x.kind===V.event)||E.find(e=>e.kind===V.event)||E[0];
const rebuild=()=>{
 R=[...new Map((D.golf?.rounds||[]).filter(full).map(r=>[r.id,r])).values()];
 E=latestEvents().sort((x,y)=>Date.parse(y.asOf)-Date.parse(x.asOf)).filter((e,i,a)=>a.findIndex(x=>x.kind===e.kind)===i);
 A=R.flatMap((r,i)=>r.putts.map(p=>({...p,grip:r.grip||'untagged',rid:r.id,round:i})));
};
const topbar=()=>'<div class="gpTop">'+'<div class="gpTools">'+tag('GOLF+ &nbsp; / &nbsp; Putting')+(document.getElementById('tourBox')?'<button onclick="tourOpen()">Sync &amp; grips</button>':'')+'</div>'+'<h2>'+(section==='trends'?'Trends':section==='compare'?'Compare rounds':section==='speed'?'Green speed':V.lab?'All putts':'Tournaments')+'</h2></div>'+toggle('mode',[...[['daily','Daily'],['weekly','Weekly']].filter(([k])=>E.some(e=>e.kind===k)),['lab','All putts']],section||(V.lab?'lab':V.event))+toggle('mode',[['compare','Compare'],['speed','Green speed'],['trends','Trends']],section);
window.Putt={
 history(id){reviewScope='round';Object.assign(V,{archive:id,r:0,h:null});render(true)},
 mode(k){reviewScope='round';section=['speed','compare','trends'].includes(k)?k:'';if(section){render();return}V.archive='';if(k==='lab')V.lab=true;else Object.assign(V,{event:k,r:0,h:null,lab:false});render()},
 round(i){reviewScope='round';V.r=+i;V.h=null;render(true);jumpRight()},
 hole:chooseH,
 step(d){chooseH((V.h+d+18)%18)},
 extreme(max){const vals=holes.map(withSG);chooseH(vals.indexOf(max?Math.max(...vals):Math.min(...vals)))},
 filter(k,v){V[k]=k==='band'?+v:v; render(true);if(k==='band')jumpRight()},
 all(){Object.assign(V,{grip:'all',stage:'all',scope:'all',band:4});render()},
 band(b){V.band=+b;render(true);jumpRight()},
 explore(){section='';Object.assign(V,{lab:true,grip:'all',scope:'all',stage:'all',band:4});render()},
 back(){const el=document.querySelector('#view');el.scrollTop=0;document.querySelector('.gpPane').scrollTop=0},
 drill(){go('train',{drill:'grip'})},
};

const speedRanges=['Up to 10','10–20','20–30','30–45','Over 45'];
const stimpFor=r=>Number.isFinite(r?.stimp)&&r.stimp>0?r.stimp:null;
const labelFor=r=>{
 const label=typeof r?.greenSpeed==='string'?r.greenSpeed.trim():'';
 return /^unknown$/i.test(label)?'':label;
};
const speedText=r=>'Stimp '+(stimpFor(r)??'not listed')+' · '+(labelFor(r)||'No label');
const speedLine=r=>'<small class="gpSpeedLine">'+esc(speedText(r))+'</small>';
function speedStrip(cards,caption){
 return '<div class="gpSpeed">'+cards.map((r,i)=>'<div><strong>'+(caption||'R'+(i+1))+'</strong><span>Stimp<b>'+(stimpFor(r)??'Not listed')+'</b></span><span>Green speed<b>'+esc(labelFor(r)||'Not listed')+'</b></span></div>').join('')+'</div>';
}
function speedOf(r){
  if(stimpFor(r)!==null)return {id:'n:'+r.stimp,name:'Stimp '+r.stimp,kind:'Numeric Stimp'};
  const label=labelFor(r);
  if(label)return {id:'l:'+label.toLowerCase(),name:label,kind:'Label only'};
  return {id:'?',name:'Unknown',kind:'No reading'};
}
function bySpeed(current){
  const groups=new Map();
  for(const r of current){
    const {id}=r.speed;
    if(!groups.has(id))groups.set(id,{...r.speed,rounds:0,bins:speedRanges.map(()=>[])});
    const g=groups.get(id);
    g.rounds++;
    const holes=new Map();
    for(const p of r.shots){
      if(!holes.has(p.hole))holes.set(p.hole,[]);
      holes.get(p.hole).push(p);
    }
    for(const hole of holes.values()){
      const first=hole.find(p=>p.putt===1);
      if(!first||!hole.some(p=>p.made))continue;
      const x=first.start;
      g.bins[x<=10?0:x<=20?1:x<=30?2:x<=45?3:4].push({first,hole});
    }
  }
 return [...groups.values()];}
const modeKeys=['single','tournament'],modeNames=['Single player','Tournament'];
const add=xs=>xs.every(Number.isFinite)?xs.reduce((n,x)=>n+x,0):null;
function sumBins(bins){
  return Object.fromEntries(['n','sg','made','three','leave'].map(k=>[k,add(bins.map(b=>b[k]))]));
}
function cardStats(r){
  const group=bySpeed([r])[0];
  if(!group||group.bins.flat().length!==18)return null;
  return {id:r.id,mode:r.mode,r,strokes:r.strokes,putts:r.shots.length,sg:add(r.shots.map(p=>p.sg)),
    bins:group.bins.map(rows=>({n:rows.length,made:rows.filter(x=>x.first.made).length,
      sg:add(rows.map(x=>x.first.sg)),leave:add(rows.filter(x=>!x.first.made).map(x=>x.first.leave)),
      three:rows.filter(x=>x.hole.length>=3).length}))};
}
function pairedCards(items){
  const pool=new Map(),pairs=[];
  for(const x of items.filter(x=>x.r).sort((a,b)=>a.r.time-b.r.time)){
    const r=x.r;
    if(!r.course||!r.tees||!r.pins||!r.time||r.speed.id==='?')continue;
    const starts=r.shots.filter(p=>p.putt===1).sort((a,b)=>a.hole-b.hole).map(p=>p.start);
    const key=JSON.stringify([r.course,r.tees,r.pins,r.speed.id,...starts]);
    if(!pool.has(key))pool.set(key,[]);
    const q=pool.get(key);
    if(x.mode==='single')q.push(x);
    else if(q.length&&q.at(-1).r.time<x.r.time)pairs.push([q.pop(),x]);
  }
  return pairs.reverse();
}
function summaryFor(items,mode){
  const xs=items.filter(x=>x.mode===mode);
  const bins=speedRanges.map((_,i)=>sumBins(xs.map(x=>x.bins[i])));
  return {n:xs.length,bins,all:sumBins(bins),strokes:add(xs.map(x=>x.strokes)),putts:add(xs.map(x=>x.putts)),sg:add(xs.map(x=>x.sg))};
}
const ratio=(a,b)=>a===null||!b?null:a/b;
const dec=x=>Number.isFinite(x)?x.toFixed(2):'—';
let section='',pairedOnly=false,bin=-1,speedKey='',modeFilter='all';
const pct=(x,n)=>x==null||!n?'—':Math.round(100*x/n)+'%';
const distanceNames=['All starts','≤10 ft','>10–20','>20–30','>30–45','>45 ft'];
const full=r=>r.id&&Array.isArray(r.putts)&&r.putts.length>=18&&r.putts.every((p,i,a)=>{
 const prev=a[i-1];
 return p.hole===(prev?prev.hole+Number(prev.made):1)&&p.putt===(prev&&!prev.made?prev.putt+1:1)&&Number.isFinite(p.start)&&typeof p.made==='boolean'
})&&r.putts.at(-1).hole===18&&r.putts.at(-1).made;
function analysis(){
 const rounds=R.filter(full).map(r=>({...r,shots:r.putts,speed:speedOf(r),time:Date.parse(r.playedAt),strokes:r.putts.length}));
 const coverage=D.golf.events.flatMap(e=>Array.isArray(e.modeTotals)?e.modeTotals:[]);
  const valid=rounds.filter(r=>modeKeys.includes(r.mode)).map(cardStats).filter(Boolean);
  const ids=new Set(rounds.map(r=>r.id));
  for(const x of coverage){
    if(!x?.id||ids.has(x.id)||!modeKeys.includes(x.mode)||x.bins?.length!==5||
      !x.bins.every(b=>b&&Number.isInteger(b.n)&&b.n>=0&&b.made>=0&&b.made<=b.n&&b.three>=0&&b.three<=b.n)||
      sumBins(x.bins).n!==18||!Number.isInteger(x.strokes)||!Number.isInteger(x.putts)||x.strokes<x.putts)continue;
    ids.add(x.id);valid.push(x);
  }
  const pairs=pairedCards(valid);

 const compare=section==='compare';
 const cards=rounds.filter(r=>modeFilter==='all'||r.mode===modeFilter);
 const groups=[...new Map(cards.map(x=>[x.speed.id,x.speed])).values()].sort((a,b)=>Number(a.id==='?')-Number(b.id==='?'));
 if(!groups.some(g=>g.id===speedKey))speedKey=groups[0]?.id;
 const items=compare?(pairedOnly&&pairs.length?pairs.flat():valid):cards.map(cardStats).filter(Boolean);
 const focus=compare?items:items.filter(x=>x.r.speed.id===speedKey);
 const sides=compare?modeKeys.map(k=>summaryFor(items,k)):groups.map(g=>summaryFor(items.filter(x=>x.r.speed.id===g.id).map(x=>({...x,mode:'speed'})),'speed'));
 const names=compare?['Single','Tournament']:groups.map(g=>esc(g.name));
 const view=compare?sides:sides.filter((s,i)=>groups[i].id===speedKey);
 const at=(s,k)=>k===-1?s.all:s.bins[k], first=v=>ratio(v.sg,v.n);
 const leftTitle=compare?'Practice vs tournament':'Green speed';
 const metric=(k,f)=>[k,...sides.map(f)];
 const buttonRow=compare?toggle('pair',[['all','All rounds'],...(pairs.length?[['pair','Matched ('+pairs.length+')']]:[])],pairedOnly&&pairs.length?'pair':'all'):toggle('pool',[['all','All'],['single','Single'],['tournament','Tournament']],modeFilter);
 const cols=compare?names:groups.map((g,i)=>'<button aria-pressed="'+(g.id===speedKey)+'" onclick="Putt.speed('+i+')">'+names[i]+'</button>');
 Putt.speed=i=>{speedKey=groups[i]?.id;render(true)};
 const grid=(label,rows)=>'<div class="gpScroll">'+table([label,...cols],rows)+'</div>';
 const delta=sides.length===2&&sides.every(x=>x.n)?sides[0].strokes/sides[0].n-sides[1].strokes/sides[1].n:null;
 const note=compare?(pairedOnly&&pairs.length?'Single player first. Same course, tees, pins, speed and 18 starts.':'Full 18-hole rounds. Single player counts as practice. Setups vary.'):'First putts by starting distance. Numeric Stimp and speed labels stay separate. Select a speed for its scorecards.';
 const extra=items.filter(x=>!x.r).length;
 let left=topbar()+buttonRow+foot(note);
 if(!items.length)return [left,foot('No complete rounds for this selection.')];
 if(compare){
   left+='<div class="gpDuo gpInk">'+sides.map((s,i)=>'<div><small>'+modeNames[i]+'</small><b>'+dec(ratio(s.strokes,s.n))+'</b><small>'+s.n+' rounds · '+s.putts+' putts</small></div>').join('')+'</div>'+foot('Strokes per 18 · '+items.length*18+' holes'+(delta==null?'':Math.abs(delta)<.005?' · Even':' · '+dec(Math.abs(delta))+' fewer in '+(delta>0?'tournaments':'single player')));
 }else{
   const g=groups.find(x=>x.id===speedKey);
   left+=trio([[focus.length,'rounds'],[focus.length*18,'holes'],[gain(first(view[0].all)),'first SG / putt']],true)+foot(esc(g.name)+' · '+g.kind+' · '+items.length+' detailed rounds across speeds');
 }
 left+=grid('Full rounds',[metric('Rounds',s=>s.n),metric('One-putts',s=>s.all.made+' / '+s.all.n),metric('3+ putts',s=>pct(s.all.three,s.all.n)),metric('First SG / putt',s=>gain(first(s.all))),metric('Total SG',s=>s.n?gain(s.sg):'—')]);
 if(extra)left+=foot(extra+' summary-only round included. Penalties count only in scores. Shot logs use detailed rounds.');
 let right=tag('First putt · SG per attempt')+foot('Tap a starting distance for makes, leaves and three-putts.');
 const peak=Math.max(.01,...sides.flatMap(s=>[s.all,...s.bins].map(b=>Math.abs(first(b)))));
 right+=grid('Start',distanceNames.map((label,i)=>['<button aria-pressed="'+(bin===i-1)+'" onclick="Putt.distance('+(i-1)+')">'+label+'</button>',...sides.map(s=>{
   const v=first(at(s,i-1));
   return '<button class="gpMeter" onclick="Putt.distance('+(i-1)+')">'+gain(v)+'<i><em style="'+(v<0?'right':'left')+':50%;background:var('+(v<0?'--bad':'--good')+');width:'+Math.abs(v)*50/peak+'%"></em></i></button>'
 })]));
 const split=(label,f)=>metric(label,s=>f(at(s,bin)));
 right+=grid(distanceNames[bin+1],[split('Made',v=>v.n?v.made+' / '+v.n:'—'),split('Make rate',v=>pct(v.made,v.n)),split('Miss leave',v=>v.leave!=null&&v.n>v.made?dec(v.leave/(v.n-v.made))+' ft':'—'),split('3+ putts',v=>pct(v.three,v.n))]);
 for(const [i,mode] of modeKeys.entries()){
   const group=focus.filter(x=>x.mode===mode&&x.r).map(x=>x.r);
   if(group.length)right+=missPanel(shotsFor(group),modeNames[i]);
 }
 const card=x=>foot(esc(x.r.name)+' · '+stamp(x.r.playedAt)+' · '+esc(speedText(x.r))+(x.r.greenSpeedSource?' · '+esc(x.r.greenSpeedSource):''))+log(x.r.shots);
 if(compare&&pairs.length)right+=tag('Matched rounds · single then tournament')+pairs.map(pair=>details(esc(pair[0].r.course)+' · '+pair.map(x=>x.strokes).join(' → '),pair.map(card).join(''))).join('');
 if(!compare)right+=tag('Round settings')+focus.map(x=>details('<span>'+esc(x.r.name)+' · '+x.strokes+speedLine(x.r)+'</span>',foot(esc([x.r.mode,x.r.tees,x.r.pins].filter(Boolean).join(' · ')))+card(x))).join('');
 return [left,right]
}
Object.assign(Putt,{
 pair:k=>{pairedOnly=k==='pair';render(true)},
 pool:k=>{modeFilter=k;render(true)},
 distance:k=>{bin=k;render(true)}
});
document.head.insertAdjacentHTML('beforeend','<style>.gpSeason{margin:6px 0 20px;padding-bottom:12px;border-bottom:1px solid var(--line)}</style>')
// Direction comes from a matched History shot. Leave is radial, never an axis component.
const sectors=['Long left','Long','Long right','Left','','Right','Short left','Short','Short right'];
function missCoverage(r){
 const misses=r.putts.filter(p=>p.made===false&&!p.penalty);
 return misses.length?'Direction on '+misses.filter(direction).length+'/'+misses.length+' misses':'No misses';
}
const direction=p=>sectors.find(s=>s&&s.toLowerCase()===String(p.miss||'').trim().toLowerCase())||'';
function leaveFt(rows){
 const values=rows.map(p=>p.leave).filter(Number.isFinite);
 return values.length?(Math.round((add(values)/values.length+1e-9)*100)/100).toFixed(2)+' ft':'—';
}
let drillSets=[];
function missPanel(shots,label){
 const missed=shots.filter(p=>p.made===false&&!p.penalty),known=missed.filter(direction);
 const head='<div class="gpBetween">'+tag('Miss direction')+'<strong>'+esc(label)+'</strong></div>';
 const coverage=foot(known.length+' of '+missed.length+' misses labeled · '+(missed.length-known.length)+' unknown');
 if(!missed.length)return '<div class="dirPanel">'+head+foot('No misses in this selection.')+'</div>';
 const block=drillSets.length,groups=[];
 drillSets.push(groups);
 function select(title,rows,body){
  const i=groups.push({title,rows})-1;
  return '<button type="button" aria-pressed="false" '+(!rows.length?'disabled ':'')+'onclick="Putt.misses(this,'+block+','+i+')">'+body+'</button>';
 }
 const missing=missed.filter(p=>!direction(p));
 const output='<div class="dirList" aria-live="polite"></div></div>';
 const unknown=()=>missing.length?'<div class="gpUnknown">'+select('Direction unknown',missing,'View '+missing.length+' misses without direction')+'</div>':'';
 if(!known.length)return '<div class="dirPanel">'+head+foot('No History labels for these '+missed.length+' misses. Average leave '+leaveFt(missed)+'.')+foot('Scorecards show distance left. Direction needs a matching shot in Putt History.')+unknown()+output;
 const side=key=>known.filter(p=>direction(p).toLowerCase().split(' ').includes(key.toLowerCase()));
 const axes=['Left','Right','Long','Short'].map(k=>side(k));
 const bars=axes.map((g,i)=>{
  const name=['Left','Right','Long','Short'][i],n=g.length+axes[i^1].length;
  return select(name,g,'<span>'+name+'</span><b>'+g.length+'</b><i><em style="width:'+(n?100*g.length/n:0)+'%"></em></i><span>'+pct(g.length,n)+'</span><b>'+leaveFt(g)+'</b>');
 }).join('');
 const map=sectors.map(k=>{
  if(!k)return '<span class="dirCup" aria-label="Cup">⚑</span>';
  const g=known.filter(p=>direction(p)===k);
  return select(k,g,'<small>'+k+'</small><b>'+g.length+'</b><small>'+leaveFt(g)+'</small>');
 }).join('');
 return '<div class="dirPanel">'+head+coverage+'<div class="dirGrid">'+map+'</div>'+
  '<div class="gpBetween dirLegend"><span>Direction · count</span><span>Share · avg. leave</span></div><div class="dirBars">'+bars+'</div>'+
  foot('Tap a direction for putts. Leave is distance to the cup. Diagonals count once per axis. Shares use known labels on that axis.')+
  unknown()+output;
}
Putt.misses=(button,block,index)=>{
 const panel=button.closest('.dirPanel'),out=panel.querySelector('.dirList');
 const open=button.getAttribute('aria-pressed')!=='true';
 panel.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',String(open&&b===button)));
 if(!open){out.replaceChildren();return}
 const {title,rows}=drillSets[block][index];
 const byCard=new Map();
 for(const p of rows){
  if(!byCard.has(p.rid))byCard.set(p.rid,[]);
  byCard.get(p.rid).push(p);
 }
 out.innerHTML=tag(title+' · '+rows.length+(rows.length===1?' putt':' putts'))+[...byCard].map(([id,a])=>{
  const r=R.find(r=>r.id===id);
  return '<h4>'+esc(r?.name)+' · '+stamp(r?.playedAt)+'</h4>'+speedLine(r)+log(a);
 }).join('');
 out.scrollIntoView({block:'nearest'});
};
const shotsFor=cards=>cards.flatMap(r=>r.putts.filter(p=>!p.penalty).map(p=>({...p,rid:r.id})));
function roundMetrics(cards){
 const a=shotsFor(cards),first=a.filter(p=>p.putt===1);
 const counts=new Map();
 for(const p of a){const id=p.rid+':'+p.hole;counts.set(id,(counts.get(id)||0)+1)}
 const three=[...counts.values()].filter(n=>n>=3).length;
 return {a,first,three,putts:a.length,sg:withSG(a),made:first.filter(p=>p.made).length};
}
function totals(cards,caption){
 const {a,first,three,putts,sg,made}=roundMetrics(cards);
 const rows=distanceNames.slice(1).map((name,i)=>{
  const starts=first.filter(p=>[10,20,30,45,Infinity].findIndex(v=>p.start<=v)===i);
  return [name,rate(starts),pct(starts.filter(p=>p.made).length,starts.length),gain(per(starts)),leaveFt(starts.filter(p=>!p.made))];
 });
 return '<section class="gpTotals">'+tag(caption+' · '+first.length+' holes')+
  trio([[putts,'Putts'],[gain(sg),'Total SG'],[dec(putts/cards.length),'Putts / 18']],true)+
  trio([[pct(made,first.length),made+' one-putts'],[pct(three,first.length),three+' three-plus'],[avgLeave(first),'First miss leave']])+
  details('First putts by distance','<div class="gpScroll">'+table(['Start ft','Made','Rate','SG / try','Leave'],rows)+'</div>'+foot('Leave averages missed first putts only.'))+'</section>';
}
let reviewScope='round';
Putt.review=k=>{reviewScope=k;render(true);jumpRight()};
function roundReview(cards){
 const multi=cards.length>1,scope=multi?reviewScope:'round';
 const sample=scope==='round'?[cards[V.r]]:scope==='event'?cards:cards.slice(0,V.r+1);
 const caption=scope==='round'?'Round '+(V.r+1):scope==='event'?'Event total':'Through R'+(V.r+1);
 const menu=multi?toggle('review',[['round','R'+(V.r+1)],['running','Thru R'+(V.r+1)],['event','Event']],scope):'';
 return menu+speedStrip(sample,scope==='round'?'R'+(V.r+1):'')+totals(sample,caption)+missPanel(shotsFor(sample),caption);
}
function progression(cards){
 const rows=cards.map((r,i)=>{
  const one=roundMetrics([r]),running=roundMetrics(cards.slice(0,i+1));
  return ['R'+(i+1),one.putts,gain(one.sg),running.putts,gain(running.sg)];
 });
 return tag('Round progression')+table(['Round','Putts','SG','Σ putts','Σ SG'],rows)+foot('Σ shows the running total through each round.');
}
// Trends are always built from one mode, using only cards with full shot detail.
const T={kind:'tournament',speed:'all',grip:'all',metric:'sg',id:'',scope:'all',stage:'all',distance:'0'};
Putt.trendFilter=(key,v)=>{
 T[key]=v;
 if(key==='kind'){T.speed='all';T.grip='all'}
 if(['kind','speed','grip'].includes(key)){T.id='';T.scope='all'}
 render(true);
};
Putt.trendRound=i=>{T.id=R[i].id;T.scope='one';render(true);jumpRight()};
Putt.trendScope=v=>{T.scope=v;render(true);jumpRight()};
Putt.openCard=i=>{
 const r=R[i];
 if(!r)return;
 section='';reviewScope='round';Object.assign(V,{lab:true,scope:String(i),stage:'all',band:0,grip:'all'});
 const e=D.golf.events.find(e=>e.rounds.some(x=>x.id===r.id));
 if(e)Object.assign(V,{event:e.kind,archive:e.id,lab:false,r:e.rounds.findIndex(x=>x.id===r.id),h:null});
 render();jumpRight();
};
function trendSelect(key,title,options){
 return '<label><span>'+title+'</span><select aria-label="'+title+'" onchange="Putt.trendFilter(\''+key+'\',this.value)">'+options.map(([v,t])=>'<option value="'+esc(v)+'" '+(String(T[key])===String(v)?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
}
function trends(){
 const links=new Map();
 for(const e of D.golf.events)e.rounds.forEach((r,i)=>links.set(r.id,{e,i}));
 const modes=[['tournament','All tournaments'],['daily','Daily'],['weekly','Weekly'],['single','Single player']];
 const source=R.filter(r=>T.kind==='single'?r.mode==='single':r.mode==='tournament'&&(T.kind==='tournament'||links.get(r.id)?.e.kind===T.kind));
 const speeds=new Map(source.map(r=>{const s=speedOf(r);return [s.id,s.name+(s.id.startsWith('l:')?' · label':'')]}));
 const grips=new Map(source.map(r=>[r.grip,labels[r.grip]||'Unknown']));
 const cards=source.filter(r=>(T.speed==='all'||speedOf(r).id===T.speed)&&(T.grip==='all'||T.grip===r.grip)).sort((a,b)=>Date.parse(a.playedAt)-Date.parse(b.playedAt));
 const metrics=[['sg','Strokes gained'],['putts','Putts'],['made','One-putt %'],['three','Three-plus %']];
 const name=modes.find(x=>x[0]===T.kind)[1];
 let left=topbar()+'<div class="gpFilters">'+trendSelect('kind','Round type',modes)+trendSelect('metric','Chart',metrics)+trendSelect('speed','Green speed',[['all','All speeds'],...speeds])+trendSelect('grip','Grip',[['all','All grips'],...grips])+'</div>';
 if(!cards.length)return [left+foot('No full cards match. Try another round type, speed or grip.'),''];
 const selected=cards.find(r=>r.id===T.id)||cards.at(-1),idx=cards.indexOf(selected);
 const series=cards.map(r=>roundMetrics([r])).map(m=>['made','three'].includes(T.metric)?Math.round(100*m[T.metric]/18):m[T.metric]);
 const peak=Math.max(1,...series.filter(Number.isFinite).map(Math.abs));
 const buttons=cards.map((r,i)=>{
  const v=series[i],link=links.get(r.id),title=(r.course||r.name)+(link?.e.kind==='weekly'?' · R'+(link.i+1):'');
  const w=Number.isFinite(v)?Math.abs(v)/peak:0;
  const text=T.metric==='sg'?signed(v):v+(T.metric==='putts'?'':'%');
  return '<button aria-pressed="'+(i===idx)+'" onclick="Putt.trendRound('+R.indexOf(r)+')"><span>'+esc(title)+'<small>'+stamp(r.playedAt)+'</small>'+speedLine(r)+'<small>'+missCoverage(r)+'</small></span><i class="'+(T.metric==='sg'?'split':'')+'"><em style="width:'+w*(T.metric==='sg'?50:100)+'%;'+(T.metric==='sg'?(v<0?'right':'left')+':50%;':'left:0;')+'background:var('+(T.metric==='sg'&&v<0?'--bad':'--good')+')"></em></i><b>'+text+'</b></button>';
 });
 const extra=new Set(D.golf.events.flatMap(e=>e.modeTotals||[]).filter(m=>m.mode==='tournament'&&!R.some(r=>r.id===m.id)).map(m=>m.id)).size;
 const unlinked=R.filter(r=>r.mode==='tournament'&&!links.has(r.id)).length;
 left+=push('jumpRight()','View totals and misses')+'<div class="trendList">'+tag('Round history · '+cards.length)+foot('Newest first. Tap a round to see its putts and running totals.')+buttons.reverse().join('')+'</div>';
 if(T.kind!=='single')left+=foot('Detailed cards only. '+extra+' summary-only cards excluded. '+unlinked+' without an event link appear under All tournaments only.');
 const sample=T.scope==='one'?[selected]:T.scope==='running'?cards.slice(0,idx+1):cards;
 const next=shotsFor(sample).filter(p=>(T.stage==='all'||(T.stage==='first'?p.putt===1:p.putt>1))&&bands[+T.distance][1](p.start));
 const scopeName=T.scope==='one'?'Selected round':T.scope==='running'?'Through selected round':'All matching rounds';
 const right='<h3>'+esc(name)+'</h3>'+foot('Selected · '+esc(selected.name)+' · '+stamp(selected.playedAt))+speedStrip([selected],'Selected')+
  toggle('trendScope',[['one','Round'],['running','Through'],['all','All']],T.scope)+
  totals(sample,scopeName+' · '+sample.length+(sample.length===1?' round':' rounds'))+
  push('Putt.openCard('+R.indexOf(selected)+')','Open selected scorecard')+
  '<div class="gpFilters">'+trendSelect('stage','Miss sample',[['all','All putts'],['first','First putts'],['later','Follow-ups']])+trendSelect('distance','Start distance',bands.map(([s],i)=>[i,s]))+'</div>'+
  missPanel(next,next.length+' putts')+push('Putt.back()','Back to round history');
 return [left,right];
}

function archive(e){
 const choices=D.golf.events.filter(x=>x.kind===e.kind).sort((x,y)=>Date.parse(y.asOf)-Date.parse(x.asOf));
 const pick=choices.length>1?'<div class="gpFilters"><label style="grid-column:1/-1"><span>Event</span><select aria-label="Event" onchange="Putt.history(this.value)">'+choices.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===e.id?'selected':'')+'>'+esc(x.course)+' · '+stamp(x.asOf)+'</option>').join('')+'</select></label></div>':'';
 const hist=seasonRanks(),h=hist[0];
 const past=hist.length>1?details('Rank history',table(['Date','Rank','Points'],hist.slice(0,14).map(x=>[dayOf(x.asOf),'#'+x.rank.toLocaleString('en-US'),Number.isFinite(x.points)?x.points.toFixed(3):'—']))+(hist.length>14?foot('Latest 14 of '+hist.length+' days this season.'):'')):foot((savedRanks().some(x=>!sameSeason(x,h))?'New season. ':'')+'One day of history so far.');
 return pick+(h?'<section class="gpSeason">'+tag('Season rank · '+esc(h.season))+'<div class="gpHero"><div><strong>#'+h.rank.toLocaleString('en-US')+'</strong><span> of '+h.entries.toLocaleString('en-US')+'</span></div><div><b>Top '+topShare(h)+'%</b><small>of the field</small></div></div>'+trio([[Number.isFinite(h.points)?h.points.toFixed(3):'—','points'],[placesMoved(h.weeklyMove),'this week'],[Number.isFinite(h.decay)?h.decay.toFixed(3):'—','pts off next week']])+foot(stamp(h.asOf)+' · GOLF+ shows a season rank, not a world rank.')+past+'</section>':'');
}

function repeatStart(){
 const ev=current()
 if(!ev||ev.rounds.length<2)return ''
 const first=holes[V.h]?.[0]
 if(!first||!Number.isFinite(first.start))return ''
 let i=ev.rounds.findIndex((x,j)=>j!==V.r && R.find(q=>q.id===x.id)?.putts.some(p=>p.putt===1&&p.start===first.start))
 if(i===-1)return ''
 let r=R.find(q=>q.id===ev.rounds[i].id),s=r.putts.find(p=>p.putt===1&&p.start===first.start),a=r.putts.filter(p=>p.hole===s.hole)
 return '<div class="gpSame">'+tag('Same start · '+s.start+' ft')+'<p>On R'+(i+1)+' H'+s.hole+' you '+(s.made?'holed it':('left '+s.leave+' ft'))+' from this distance. '+a.length+' putt'+(a.length===1?'':'s')+' · '+gain(sg(a))+' SG.</p>'+push('Putt.replay('+i+','+(s.hole-1)+')','Compare R'+(i+1)+' · Hole '+s.hole)+'</div>'
}
let lens=0
window.Putt.pivot=i=>{lens=i;render(true)}
window.Putt.replay=(r,h)=>{reviewScope='round';V.r=r;V.h=h;render(true);jumpRight()}
function swings(e,rounds){
 if(!rounds.every(a=>a?.putts?.length))return ''
 const a=[]
 rounds.forEach((r,id)=>{
  for(let h=0;h<18;h++){
   const p=r.putts.filter(x=>x.hole===h+1)
   if(!p.length)continue
   const b=e.rounds[id][lens===1?'top10Holes':'fieldHoles']?.[h],delta=lens?(Number.isFinite(b)?b-p.length:null):withSG(p)
   if(Number.isFinite(delta))a.push({id,h,p,delta,b})
  }
 })
 const losses=a.filter(x=>x.delta<-.001).sort((x,y)=>x.delta-y.delta),gains=a.filter(x=>x.delta>.001)
 const tabs=['SG','vs. top 10','vs. field'].map((t,i)=>'<button onclick="Putt.pivot('+i+')" aria-pressed="'+(lens===i)+'">'+t+'</button>').join('')
 return '<section class="gpSwings"><h3>Costliest holes</h3>'+foot('All '+a.length+' holes · Tap a hole to replay its putts.')+'<div class="gpSwitch">'+tabs+'</div>'+losses.slice(0,3).map((x,i)=>'<button class="gpReplay" onclick="Putt.replay('+x.id+','+x.h+')"><span><b>R'+(x.id+1)+' · Hole '+(x.h+1)+'</b><small>'+x.p[0].start+' ft to start · '+x.p.length+' putts'+(lens?' vs. '+x.b.toFixed(1):'')+'</small></span><b>'+gain(x.delta)+(lens?'':' SG')+'</b>'+ico('chevron',17)+'</button>').join('')+foot(lens?'Your putt count compared with rounded hole averages. Positive margins mean fewer putts. The displayed field for a hole can differ from the completed event field.':'Total SG on each hole, including follow-up putts.')+'</section>'
}
document.head.insertAdjacentHTML('beforeend','<style>.gpSwings{margin-top:19px}.gpSwings>h3{font-size:23px}.gpReplay{display:flex;width:100%;align-items:center;text-align:left;border-bottom:1px solid var(--line);padding-block:10px;gap:9px}.gpReplay span:first-child{flex:1}.gpReplay small{display:block;font-weight:400;color:var(--muted);margin-top:3px;font-size:13px}</style>')
function eventView(){
 const e=current(),rounds=e.rounds.map(a=>R.find(r=>r.id===a.id)),complete=rounds.length>0&&rounds.every(r=>r&&r.putts.length&&new Set(r.putts.map(p=>p.hole)).size===18),putts=rounds.flatMap(r=>r?.putts||[]);
 V.event=e.kind;
 if(V.r>=rounds.length)V.r=0;
 const byHole=rounds[V.r],ref=e.rounds[V.r];
 const title='<div class="gpTitle">'+esc(e.course)+'</div>'+(rounds.length===1&&byHole?speedStrip([byHole],'R1'):'');
 const head='<div class="gpHero"><div><strong>'+esc(e.rank||'—')+'</strong><span> / '+(e.entries??'—')+' entries</span></div><div><b>'+fmt(e.score)+'</b><small>to par</small></div></div>';
 const standing=e.finishedRank&&e.finishers?esc(e.finishedRank)+' among '+e.finishers+' finishers':'Finishers unavailable';
 const stats=trio([[gain(e.field),'vs. field'],[gain(e.top10),'vs. top 10'],[complete?gain(withSG(putts)):'—','Event SG']],true);
 const stampLine=foot((e.closed?'Final':'In progress at snapshot')+' · '+stamp(e.asOf||D.golf.asOf));
 const group=tag('Round review · SG')+'<div class="gpRounds">'+rounds.map((a,i)=>'<button aria-pressed="'+(i===V.r)+'" onclick="Putt.round('+i+')"><b>R'+(i+1)+' · '+signed(a&&withSG(a.putts))+'</b>'+speedLine(a)+(a?'<small>'+missCoverage(a)+'</small>':'')+'</button>').join('')+'</div>';
 const benchmarks=details('How you compare',foot('Positive margins mean you took fewer putts than the comparison average. SG is the sum of GOLF+ strokes gained, a separate measure.')+table(['Score','To par','vs. field','vs. top 10'],[...e.rounds.map((a,i)=>['R'+(i+1),fmt(a.score),gain(a.field),gain(a.top10)]),['Event',fmt(e.score),gain(e.field),gain(e.top10)]])+foot('The displayed rank includes all entries. Your rank among finishers was '+esc(e.finishedRank||'unavailable')+'.'));
 const left=topbar()+archive(e)+title+head+'<div class="gpMeta">'+(complete?putts.length+' putts &nbsp;·&nbsp; '+18*rounds.length+' holes':'Partial shot history')+'</div>'+stats+foot(standing)+(rounds.length>1?group+(complete?progression(rounds):''):'')+stampLine+swings(e,rounds)+benchmarks+push('Putt.explore()','Compare grips by distance');
 if(!byHole)return [left,'<h3>Round details pending</h3>'+foot('The snapshot has no complete set of putts for this event.')];
 holes=Array.from({length:18},(_,i)=>byHole.putts.filter(p=>p.hole===i+1));
 if(holes.some(a=>withSG(a)==null))return [left,speedStrip([byHole],'R'+(V.r+1))+'<h3>Incomplete SG</h3>'+log(byHole.putts)];
 curve=holes.map((a,i)=>sg(holes.slice(0,i+1).flat()));
 if(V.h==null)V.h=holes.map(sg).indexOf(Math.min(...holes.map(sg)));
 roundInfo=ref;
 const first=byHole.putts.filter(p=>p.putt===1),follow=byHole.putts.filter(p=>p.putt>1);
 const titleR='<div class="gpTop">'+tag('Round '+(V.r+1)+' &nbsp;/&nbsp; '+byHole.putts.length+' putts')+'<h2>Strokes gained</h2></div>';
 const summary=trio([[gain(sg(byHole.putts)),'Round SG'],[gain(sg(first)),'First putts'],[gain(sg(follow)),'Follow-ups']]);
 const review='<div class="gpChartBox"><div class="gpBetween">'+tag('Cumulative SG')+'<b id="gpCumulative">'+cumulative()+'</b></div>'+chart()+'<div class="gpBetween"><button onclick="Putt.extreme(0)">Biggest loss</button><button onclick="Putt.extreme(1)">Biggest gain</button></div></div>';
 const detail='<div id="gpDetail">'+holeView()+'</div>';
 const full=details('All '+byHole.putts.length+' putts',foot('Hole · putt number, distances in feet, pace and strokes gained.')+log(byHole.putts));
 const hist=details('Every hole vs. the field',table(['Hole','Putts','Field','Top 10','SG'],holes.map((a,i)=>[i+1,a.length,benchmark('field',i),benchmark('top10',i),gain(sg(a))]))+foot('Hole averages use rounded putt counts. The event comparisons use the supplied unrounded margins.'));
 return [left,(complete?roundReview(rounds):speedStrip([byHole],'R'+(V.r+1))+totals([byHole],'Round '+(V.r+1))+missPanel(shotsFor([byHole]),'Round '+(V.r+1)))+titleR+summary+review+detail+full+hist+foot(esc(labels[byHole.grip]||'Grip not recorded')+' · '+stamp(byHole.playedAt))];
}
function benchmark(k,i){return roundInfo?.[k+'Holes']?.[i]?.toFixed(1)??'—'}
function cumulative(){return 'H'+(V.h+1)+' &nbsp; '+gain(curve[V.h])}
function holeView(){
 const i=V.h,a=holes[i];return '<div class="gpStep"><button aria-label="Previous hole" onclick="Putt.step(-1)">'+ico('back')+'</button><h3>Hole '+(i+1)+' &nbsp; '+gain(sg(a))+' SG</h3><button aria-label="Next hole" onclick="Putt.step(1)">'+ico('next')+'</button></div>'+
 '<div class="gpSub">Putts &nbsp;·&nbsp; You '+a.length+' &nbsp; / &nbsp; Field '+benchmark('field',i)+' &nbsp; / &nbsp; Top 10 '+benchmark('top10',i)+'</div>'+log(a)+foot('Leave is the distance to the cup after each putt.')+repeatStart();
}
function drawHole(){
 const q=id=>document.getElementById('gp'+id);
 const d=q('Detail');if(!d)return;
 const focus=document.activeElement,arrow=d.contains(focus)?focus.getAttribute('aria-label'):null;
 q('Cumulative').innerHTML=cumulative();q('Curve').innerHTML=plot();
 d.innerHTML=holeView();q('Scrub').value=V.h+1;q('Scrub').setAttribute('aria-valuetext','Hole '+(V.h+1)+' of 18, '+signed(curve[V.h])+' cumulative strokes gained');
 if(arrow)d.querySelector('[aria-label="'+arrow+'"]')?.focus({preventScroll:true});
}
function plot(){
 const min=Math.min(0,...curve),max=Math.max(0,...curve),x=i=>13+274*i/17,y=s=>11+94*(max-s)/(max-min||1),zero=y(0);
 const points=curve.map((s,i)=>x(i)+','+y(s)).join(' '),X=x(V.h),Y=y(curve[V.h]);
 return '<defs><linearGradient id="gpF" x1="0%" x2="0%" y1="0%" y2="100%"><stop stop-color="currentColor" stop-opacity=".2"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>'+
 '<path d="M4 '+zero+'h292" stroke="currentColor" stroke-opacity=".42" stroke-dasharray="3 4"/>'+
 '<polygon points="13,112 '+points+' 287,112" fill="url(#gpF)"/><polyline points="'+points+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="2.4"/>'+
 curve.map((s,i)=>'<circle cx="'+x(i)+'" cy="'+y(s)+'" r="2.5" fill="currentColor"/>').join('')+
 '<path d="M'+X+' 3V112" stroke="var(--accent)" opacity=".8" stroke-dasharray="3 3"/><circle cx="'+X+'" cy="'+Y+'" r="6" fill="var(--accent)" stroke="var(--paper)" stroke-width="2"/>'+
 [0,4,8,13,17].map(i=>'<text x="'+x(i)+'" y="129" font-size="12" text-anchor="middle" fill="currentColor">H'+(i+1)+'</text>').join('');
}
function chart(){return '<div class="gpPlot"><svg viewBox="0 0 300 134" id="gpCurve" aria-hidden="true">'+plot()+'</svg><input id="gpScrub" aria-label="Select a hole on the chart" type="range" min="1" max="18" step="1" value="'+(V.h+1)+'" aria-valuetext="Hole '+(V.h+1)+' of 18, '+signed(curve[V.h])+' cumulative strokes gained" oninput="Putt.hole(this.value-1)"></div>'}
function pick(k,title,values){return '<label><span>'+title+'</span><select aria-label="'+title+'" onchange="Putt.filter(\''+k+'\',this.value)">'+values.map(([x,n])=>'<option value="'+x+'" '+(String(V[k])===String(x)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'}
const byStage=p=>V.stage==='all'||(V.stage==='first'?p.putt===1:p.putt>1);
const byRound=p=>V.scope==='all'||p.round===+V.scope;
const byGrip=p=>V.grip==='all'||V.grip===p.grip;
const byBand=p=>bands[V.band][1](p.start);
const rate=a=>a.length?a.filter(p=>p.made).length+'/'+a.length:'—';
const per=a=>withSG(a)==null?null:sg(a)/a.length;

let pacePoints=[];
const plotShot=i=>{
 const {p}=pacePoints[i];
 return '<div class="gpBetween"><b>'+esc(R[p.round].name)+' · H'+p.hole+' · P'+p.putt+'</b><b>'+gain(p.sg)+' SG</b></div>'+foot('Start '+p.start+' ft · Roll '+p.roll+' ft · Leave '+p.leave+' ft');
};
window.Putt.pickDot=idx=>{
 const selected=pacePoints[idx];if(!selected)return;
 const ring=document.querySelector('#gpRing');ring.setAttribute('cx',selected.x);ring.setAttribute('cy',selected.y);
 document.querySelector('#gpReadout').innerHTML=plotShot(idx);
};
window.Putt.tapDot=e=>{
 const svg=e.currentTarget,click=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
 const ds=pacePoints.map(({x,y})=>Math.hypot(x-click.x,y-click.y));
 Putt.pickDot(ds.indexOf(Math.min(...ds)));
};
function scatter(missed){
 const q=missed.filter(p=>Number.isFinite(p.roll)&&Number.isFinite(p.start));
 if(!q.length)return '';
 const lo=Math.floor(Math.min(...q.map(p=>p.start))),hi=Math.max(lo+1,Math.ceil(Math.max(...q.map(p=>p.start)))),extent=Math.max(1,Math.ceil(Math.max(...q.map(p=>Math.abs(p.roll-p.start)))));
 pacePoints=q.map(p=>({p,x:44+242*(p.start-lo)/(hi-lo),y:70-53*(p.roll-p.start)/extent})).sort((a,b)=>b.p.leave-a.p.leave);
 const selected=pacePoints[0];
 return '<div class="gpScatter"><div class="gpBetween">'+tag('Roll minus start · ft')+'<small>'+q.length+' misses</small></div><svg viewBox="0 0 300 154" role="group" aria-label="Roll minus start by starting distance. Select a miss." onclick="Putt.tapDot(event)"><path d="M35 17H294M35 123H294" stroke="var(--line)"/><path d="M35 70H294" stroke="currentColor" opacity=".5" stroke-dasharray="3 4"/><g fill="var(--muted)" font-size="12"><text x="3" y="21">+'+extent+'</text><text x="4" y="74">0</text><text x="3" y="127">−'+extent+'</text><text x="36" y="148">'+lo+'</text><text x="162" y="148" text-anchor="middle">Starting distance · ft</text><text x="292" y="148" text-anchor="end">'+hi+'</text></g>'+pacePoints.map(({p,x,y},i)=>'<circle role="button" aria-label="'+esc(R[p.round].name)+' hole '+p.hole+', putt '+p.putt+'" tabindex="0" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();Putt.pickDot('+i+')}" cx="'+x+'" cy="'+y+'" r="4" fill="'+(p.roll<p.start?'var(--ink)':'var(--accent)')+'" fill-opacity=".78" stroke="var(--paper)" stroke-width=".6"/>').join('')+'<circle id="gpRing" cx="'+selected.x+'" cy="'+selected.y+'" r="7" fill="none" stroke="var(--ink)" stroke-width="1.5"/></svg>'+foot('Tap a miss. Above zero means a longer roll. The largest leave is selected first.')+'<div id="gpReadout" aria-live="polite">'+plotShot(0)+'</div></div>';
}
function explorer(){
 const gripPairs=Object.entries(labels).filter(([k])=>A.some(p=>p.grip===k)),stages=[['all','All putts'],['first','First putts'],['next','Follow-ups']];
 const selector='<div class="gpFilters">'+pick('scope','Round',[['all','All '+R.length+' rounds'],...R.map((r,i)=>[i,r.name+' · '+stamp(r.playedAt)+' · '+speedText(r)])])+pick('stage','Stroke',stages)+pick('grip','Grip',[['all','All grips'],...gripPairs.map(([k,t])=>[k,({press:'Press',conventional:'No press',mixed:'Mixed'})[k]])])+pick('band','Start',bands.map(([t],i)=>[i,t]))+'</div>';
 const base=A.filter(p=>byStage(p)&&byRound(p)),pool=base.filter(byGrip),a=pool.filter(byBand);
 const slices=bands.map(([,test])=>pool.filter(p=>test(p.start))),scale=Math.max(...slices.slice(1).map(p=>Math.abs(withSG(p)||0)),.01);
 const rows=slices.slice(1).map((p,i)=>{
  const val=withSG(p),w=Math.abs(val||0)/scale*49;
  return '<button class="gpBar" aria-pressed="'+(i+1===V.band)+'" onclick="Putt.band('+(i+1)+')"><span>'+esc(bands[i+1][0].replace(' ft',''))+'</span><span>'+rate(p)+'</span><span class="gpTrack"><i style="left:'+(val<0?50-w:50)+'%;width:'+w+'%;background:var('+(val<0?'--bad':'--good')+')"></i></span><b>'+gain(val)+'</b></button>';
 }).join('');
 const graph='<div class="gpBetween gpReset">'+tag('Distance · '+pool.length+' putts')+'<button onclick="Putt.all()">Reset filters</button></div><div class="gpBar gpHeader"><span>Start · ft</span><span>Made</span><span>Loss &nbsp; Gain</span><span>Total SG</span></div>'+rows;
 const settings=V.scope==='all'?'':speedStrip([R[+V.scope]],'Round');
 const left=topbar()+selector+settings+graph+foot('Select a row to inspect its putts. Bars show total strokes gained for the selected rounds, stroke and grip.')+push('Putt.drill()','Train from 10 to 20 feet');
 const title='<div class="gpTop">'+tag('Shot review &nbsp; / &nbsp; '+a.length+' putts')+'<h2>'+esc(bands[V.band][0])+'</h2></div>';
 const context='<p class="gpContext">'+(V.scope==='all'?'All rounds':esc(R[+V.scope].name))+' · '+(labels[V.grip]||'All grips')+' · '+stages.find(([k])=>V.stage===k)[1]+'</p>';
 const metrics=trio([[rate(a),'Made'],[gain(withSG(a)),'Total SG'],[gain(per(a)),'SG / putt']]);
 const miss=a.filter(p=>p.made===false),s=miss.filter(p=>pace(p)==='Short').length,l=miss.filter(p=>pace(p)==='Long').length,level=miss.length-s-l;
 const paceview=miss.length?'<div class="gpPace">'+tag('Roll vs. start · pace proxy')+'<div class="gpRail"><i style="width:'+s/miss.length*100+'%"></i><i style="width:'+level/miss.length*100+'%"></i><i style="width:'+l/miss.length*100+'%"></i></div><div class="gpBetween"><b>'+s+' rolled less</b>'+(level?'<span>'+level+' other</span>':'')+'<b>'+l+' rolled farther</b></div>'+foot('Average leave on misses <b>'+avgLeave(miss)+'</b> · Beyond 3 ft <b>'+miss.filter(p=>p.leave>3).length+'</b>')+'</div>':foot('No misses in this selection.');
 const groups=gripPairs.map(([k,t])=>[k,base.filter(p=>p.grip===k&&byBand(p))]).filter(([,x])=>x.length);
 const comparison='<div class="gpCompare">'+tag('Grip comparison')+foot('Same distance, rounds and stroke · All grips')+groups.map(([key,g])=>{const m=g.filter(p=>!p.made);return '<div class="gpGroup"><div class="gpBetween"><b>'+labels[key]+'</b><span>'+gain(per(g))+' / putt</span></div><div>'+rate(g)+' in · '+gain(withSG(g))+' SG · '+avgLeave(g)+' avg. leave</div><div>'+m.filter(p=>pace(p)==='Short').length+' rolled less · '+m.filter(p=>pace(p)==='Long').length+' rolled farther</div></div>'}).join('')+foot('Mixed includes claw and conventional without a press. Individual grips are unknown in that round. Different courses and sample sizes limit comparisons.')+'</div>';
 const history=R.map((r,i)=>{let subset=a.filter(p=>p.round===i);return subset.length?details('<span>'+esc(r.name)+' · '+subset.length+' putts'+speedLine(r)+'</span>',foot(stamp(r.playedAt)+' · '+esc(labels[r.grip]||'Unknown grip'))+log(subset)):''}).join('');
 const notes=foot('Pace compares roll with starting distance. Break can add roll. Direction comes only from matched History shots. H · P means hole and putt number. Distances are in feet.');
 const right=title+context+settings+(a.length?metrics+modeKeys.map((mode,i)=>{const group=a.filter(p=>R[p.round].mode===mode);return group.length?missPanel(group,modeNames[i]):''}).join('')+paceview+(V.band===4?push('Putt.drill()','Start a three-grip test'):'')+scatter(miss)+notes+comparison+tag('Putt log')+history:foot('No putts match this combination.')+push("Putt.all()","Clear filters"))+push('Putt.back()','Back to filters');
 return [left,right];
}
views.putt=arg=>{
 rebuild();
 if(arg?.lab||arg?.event||arg?.round){reviewScope='round';section='';V.archive=''}
 if(arg?.event)Object.assign(V,{event:arg.event,lab:false,r:0,h:null});
 if(arg?.lab)Object.assign(V,{lab:true,band:4,stage:'all',grip:'all',scope:'all'});
 // One saved round: the event it was played in, or its own putts when it had none.
 if(arg?.round){
  const same=r=>r.id===arg.round,e=D.golf.events.find(e=>e.rounds.some(same)),i=R.findIndex(same);
  if(e)Object.assign(V,{event:e.kind,archive:e.id,lab:false,r:e.rounds.findIndex(same),h:null});
  else Object.assign(V,{lab:true,band:0,stage:'all',grip:'all',scope:i<0?'all':String(i)});
 }
 if(!E.length)V.lab=true;
 if(!R[+V.scope])V.scope='all';
 drillSets=[];
 return (section==='trends'?trends():section?analysis():V.lab?explorer():eventView()).map(content=>'<section class="pane gpPane">'+content+'</section>').join('');
};
document.head.insertAdjacentHTML('beforeend','<style id="puttStyles"></style>');
document.getElementById('puttStyles').textContent=[
`.gpTotals,.dirPanel,.trendList{margin:18px 0}
.gpTotals .gpStats{margin-top:7px}
.gpSpeed{background:var(--sub);border-radius:14px;margin:12px 0;overflow-wrap:anywhere}
.gpSpeed>div{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:center;padding:10px 12px;font-size:13px}
.gpSpeed>div+div{border-top:1px solid var(--line)}
.gpSpeed span{color:var(--muted);font-size:12px}
.gpSpeed b{display:block;font-size:15px;color:var(--ink);margin-top:2px}
.gpPane .gpRounds{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.gpPane .gpRounds button{text-align:left;padding:9px;overflow-wrap:anywhere}
.gpRounds small,.gpPane .gpSpeedLine{display:block;font-size:12px;font-weight:500;line-height:1.3;margin-top:4px;overflow-wrap:anywhere}
.gpPane .gpSpeedLine{font-weight:700}
.gpUnknown button{background:var(--sub);padding:7px 10px;border-radius:10px;width:100%;margin-top:6px}
.dirPanel{border:1px solid var(--line);background:var(--paper);border-radius:18px;padding:13px}
.dirPanel strong{font-size:13px}
.dirGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:var(--sub);border-radius:16px;padding:4px}
.dirGrid button,.dirCup{min-height:76px;display:grid;align-content:center;justify-items:center;gap:1px;border-radius:13px;padding:6px 0;background:var(--paper)}
.dirGrid button:disabled,.dirBars button:disabled{color:var(--muted);background:transparent;opacity:.82}
.dirGrid small{font-size:12px;font-weight:500}
.dirGrid b{font:600 22px/1.1 var(--serif)}
.dirCup{background:radial-gradient(circle,var(--solid) 0 24px,transparent 25px);color:var(--on);font-size:25px}
.dirLegend{margin:16px 0 4px;color:var(--muted);font-size:12px}
.dirBars button,.trendList button{display:grid;grid-template-columns:44px 28px minmax(0,1fr) 40px 61px;gap:4px;width:100%;align-items:center;text-align:right;padding:0 4px;border-bottom:1px solid var(--line);border-radius:6px}
.gpPane .dirBars button{font-size:13px}
.dirBars span:first-child,.trendList button span{text-align:left}
.dirBars i,.trendList i{position:relative;height:7px;background:var(--line);border-radius:6px}
.dirBars em,.trendList em{position:absolute;height:100%;top:0;left:0;border-radius:5px;background:var(--good)}
.dirBars button:nth-child(n+3) em{background:var(--accent)}
.dirList{max-height:320px;overflow:auto;overflow-wrap:anywhere}
.dirList h4{font-size:13px;margin:14px 0 0}
.trendList button{grid-template-columns:47% minmax(0,1fr) 54px;gap:8px;padding:10px 7px}
.trendList small{font-size:12px;display:block;font-weight:400;margin-top:3px}
.trendList i.split:before{content:"";width:1px;height:15px;position:absolute;left:50%;top:-4px;background:currentColor}
.trendList i em{left:auto}
.gpPane .trendList button[aria-pressed=true]{background:var(--sub);box-shadow:inset 3px 0 var(--accent);color:var(--ink)}
.gpPane .gpTable td{white-space:normal;overflow-wrap:anywhere}.gpPane .gpTable{table-layout:auto}.dirPanel .gpTable{font-size:12px}.gpPane h3,.gpPane h4,.trendList button span{overflow-wrap:anywhere}
.gpPane .gpTable th{white-space:normal}
.gpPane .gpBook summary{overflow-wrap:anywhere}
@media(max-width:355px),(min-width:680px) and (max-width:760px){.dirPanel{padding:8px}.dirGrid small{font-size:11px}.gpPane .gpSwitch button{font-size:13px;padding-inline:2px}.gpPane .gpStats small{font-size:11px}}
`,
".gpDuo,.gpMap{display:grid;grid-template-columns:repeat(2,1fr);text-align:center;border-radius:16px;padding:16px 0;margin-top:13px}.gpDuo div+div{border-left:1px solid #ffffff50}.gpDuo b{display:block;font:600 34px/1.35 var(--serif)}.gpDuo small,.gpMap small{display:block;font-size:12px}.gpMap{grid-template-columns:repeat(3,1fr);background:radial-gradient(circle,var(--bg) 10%,var(--sub) 11%,var(--sub) 33%,var(--line) 34%,var(--sub) 35%);margin-bottom:10px;gap:12px}.gpMap b{font-size:20px}.gpMap span{font-size:25px}.gpScroll{overflow:auto;max-width:100%}.gpScroll button{min-height:42px;padding:4px 8px;border-radius:8px}.gpScroll td{padding:4px 1px}.gpScroll .gpMeter{width:100%;min-width:70px;text-align:right}.gpMeter i{display:block;background:var(--line);position:relative;height:5px;margin-top:4px;border-radius:5px}.gpMeter em{position:absolute;height:100%;border-radius:4px}.gpSwitch+.gpSwitch{margin:5px 0 14px}.gpTools{display:flex;justify-content:space-between;align-items:center}.gpTools button{font-size:13px;color:var(--accent)}.gpScroll .gpTable{margin-top:0}",
'.gpSame{padding:13px 12px 0;border-radius:14px;margin-block:15px;background:var(--sub)}.gpSame p{margin-top:5px}.gpSame .gpPush{margin-bottom:13px}',
'.gpPane{color:var(--ink);font-variant-numeric:tabular-nums;line-height:1.38;min-width:0}',
'.gpPane button{color:inherit;font-size:14px;font-weight:700;min-height:44px}',
'.gpPane button:focus-visible,.gpPane summary:focus-visible,.gpPane select:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}',
'.gpTag{color:var(--accent);font-size:11px;text-transform:uppercase;letter-spacing:.13em;font-weight:700}',
'.gpPane .gpInk+.gpFoot{margin-bottom:20px}.gpTop{min-height:56px;padding-right:65px;margin-bottom:7px}',
'.gpTop h2{margin-top:4px;font:400 26px/1.1 var(--serif);letter-spacing:-.04em}',
'.gpFoot,.gpContext,.gpSub{font-size:13px;color:var(--muted);margin:9px 0 12px;line-height:1.45}',
'.gpFoot b,.gpSub{color:var(--ink)}',
'.gpBetween,.gpHero,.gpStep,.gpBook summary,.gpPane .gpPush{display:flex;align-items:center;justify-content:space-between;gap:5px}',
'.gpHero strong{font:400 clamp(48px,14vw,66px)/1.02 var(--serif);letter-spacing:-.06em}',
'.gpHero span{font-size:16px;color:var(--muted)}.gpHero div+div{text-align:right}',
'.gpHero b{font:400 32px/1 var(--serif)}.gpHero small{display:block;color:var(--muted);font-size:13px}',
'.gpMeta{margin:5px 0 12px;font-size:14px;font-weight:700}',
'.gpTitle{font:400 clamp(27px,7.7vw,33px)/1.1 var(--serif);letter-spacing:-.045em;margin:16px 0 10px}',
'.gpStats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:center;padding:14px 3px;text-align:center;background:var(--sub);border-radius:14px}',
'.gpStats>div+div{border-left:1px solid var(--line)}.gpStats b{font:400 clamp(22px,6.25vw,29px)/1 var(--serif);letter-spacing:-.045em;display:block}',
'.gpStats small{display:block;font-size:11.5px;margin:6px 0 0}.gpInk{background:var(--solid);color:var(--on)}.gpInk>div+div{border-color:#ffffff53}',
'.gpInk .gpWin{color:#d7f6a0}.gpInk .gpLoss{color:#ffb090}.gpSwitch,.gpRounds{display:flex;gap:4px;padding:3px;background:var(--sub);border-radius:13px}',
'.gpSwitch button,.gpRounds button{text-align:center;flex:1;min-width:0;border-radius:10px}.gpPane button[aria-pressed=true]:not(.gpBar){color:var(--btnink);background:var(--button)}',
'.gpRounds{margin:8px 0 13px}.gpRounds button{padding:7px 0}.gpRounds b{display:block;font-size:13px}.gpRounds span{font-size:12px;font-weight:400}',
'.gpBook{border-bottom:1px solid var(--line)}.gpBook summary{min-height:51px;list-style:none;cursor:pointer;font-weight:700}.gpBook summary::-webkit-details-marker{display:none}.gpBook[open] summary svg{transform:rotate(180deg)}',
'.gpPane .gpPush{margin:15px 0 6px;width:100%;border-radius:13px;background:var(--button);color:var(--btnink);padding:13px 15px;text-align:left}',
'.gpWin{color:var(--good)}.gpLoss{color:var(--bad)}.gpChartBox{margin:12px 0 6px;background:var(--paper);border-radius:15px;border:1px solid var(--line);padding:13px 13px 0}',
'.gpChartBox .gpBetween button,.gpReset button{font-size:13px;color:var(--accent)}.gpChartBox .gpBetween:last-child{border-top:1px solid var(--line);margin-top:9px}',
'.gpPlot{position:relative;margin-top:9px}.gpPlot svg{display:block;width:100%;max-height:205px}.gpPlot input{display:block;opacity:0;position:absolute;width:100%;height:100%;margin:0;inset:0;cursor:crosshair;touch-action:pan-y}',
'.gpPlot:focus-within{outline:2px dotted var(--accent);outline-offset:2px}.gpStep button{display:grid;place-items:center;width:44px}.gpStep h3{font-size:20px;letter-spacing:-.03em}',
'.gpSub{text-align:center;margin:3px 0 9px}.gpTable{width:100%;border-collapse:collapse;font-size:13px;white-space:nowrap;text-align:right;margin:6px 0 13px;color:var(--ink)}',
'.gpTable th,.gpTable td{text-align:right;padding:10px 1px;border-bottom:1px solid var(--line)}.gpTable th{color:var(--muted);font-size:12px}.gpTable th:first-child,.gpTable td:first-child{text-align:left}.gpTable td:last-child{font-weight:700}',
'.gpFilters{display:grid;grid-template-columns:1fr 1fr;gap:8px 9px;margin-top:13px}.gpFilters label{min-width:0}.gpFilters label span{display:block;color:var(--muted);font-size:12px;margin-bottom:3px}',
'.gpFilters select{width:100%;text-overflow:ellipsis;min-height:44px;border:1px solid var(--line);color:var(--ink);background:var(--paper);font:400 15px var(--sans);border-radius:10px;padding:0 6px}',
'.gpReset{margin-top:7px}.gpBar{display:grid;grid-template-columns:26% 19% 32% 23%;width:100%;align-items:center;justify-items:stretch;text-align:right;padding:3px 7px;border-bottom:1px solid var(--line)}',
'.gpPane button.gpBar{font-size:13px;font-weight:400;min-height:46px}.gpBar span:first-child{text-align:left}.gpBar span:nth-child(2),.gpBar span:nth-child(3){text-align:center}',
'.gpScatter{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:13px 13px 0;margin-top:15px}.gpScatter svg{width:100%;margin-top:8px;cursor:crosshair}.gpScatter .gpFoot{margin-top:5px}.gpScatter #gpReadout{font-size:14px;padding-top:9px;border-top:1px solid var(--line)}',
'.gpTrack{position:relative;height:10px}.gpTrack:after{content:"";width:1px;position:absolute;top:-3px;bottom:-3px;left:50%;background:var(--muted)}.gpTrack i{position:absolute;top:0;height:100%;border-radius:2px}',
'.gpBar[aria-pressed=true]{background:var(--sub);box-shadow:inset 3px 0 0 var(--accent)}.gpHeader{font-size:12px;color:var(--muted);padding-bottom:7px}.gpPace,.gpCompare{margin:18px 0}',
'.gpRail{display:flex;gap:0;height:12px;border-radius:9px;overflow:hidden;margin:9px 0 6px}.gpRail i:first-child{background:var(--ink)}.gpRail i:nth-child(2){background:var(--line)}.gpRail i:last-child{background:var(--accent)}',
'.gpGroup{padding:11px 0;border-top:1px solid var(--line);font-size:13px;line-height:1.6}.gpGroup b{font-size:14px}.gpGroup .gpBetween>span{white-space:nowrap}',
'@media(max-width:350px),(min-width:680px) and (max-width:760px){.gpStats b{font-size:22px}.gpTable{font-size:12px}.gpTop h2{font-size:24px}.gpTag{letter-spacing:.1em}.gpFilters select{font-size:14px}}'
].join('');
})();
