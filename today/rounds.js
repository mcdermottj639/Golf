(()=>{
let mode=0,sel=null,hi=null,year=D.stats.length-1;
window.todayLists?.push(()=>{year=D.stats.length-1});
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),dif=x=>x.s-x.par,pm=x=>x?fmt(x):'E',date=x=>new Date(x+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const local=()=>window.playArchive?.().map((r,i)=>({...r,idx:i}))||[],list=()=>[...local(),...D.rounds].filter(r=>!!r.sim===!!mode).sort((a,b)=>b.date.localeCompare(a.date)||(b.matchNo||0)-(a.matchNo||0));
const btn=(inner,fn,cls='',label='')=>'<button class="'+cls+'" onclick="roundX.'+fn+'" '+(label?'aria-label="'+esc(label)+'"':'')+'>'+inner+'</button>',cap=x=>'<div class="eyebrow">'+x+'</div>',note=x=>'<p class="rdNote">'+x+'</p>',metric=a=>'<div class="rdNums">'+a.map(([v,t])=>'<div><strong>'+v+'</strong><small>'+t+'</small></div>').join('')+'</div>';
const head=(t,x)=>'<div class="rdHead">'+cap(t)+'<h1>'+x+'</h1></div>';
const mainhead=()=>head('Scorebook · '+D.profile.handicap+' handicap','Your rounds')+'<div class="seg rdSeg">'+['On course','Simulator','GHIN'].map((t,i)=>btn(t,'mode('+i+')',mode===i?'active':'')).join('')+'</div>';
const label=r=>esc(r.course.split(' · ')[0].replace(' Golf Course',''));
// Cards file a club under a key, like mini-driver. Show the name on the carry list.
const clubKey=x=>String(x).toLowerCase().replace(/\(.*?\)|°/g,'').trim().replace(/[^a-z0-9]+/g,'-'),clubName=k=>D.carries.find(c=>clubKey(c.club)===clubKey(k))?.club||k;
const ref=r=>r.todayId||[r.local?'local'+r.idx:'feed',r.course,r.date,r.tees,r.matchNo,r.holes.map(x=>x.n+':'+x.s).join('.')].join('-');
const fit=r=>r.local?D.prep.find(c=>c.id===r.courseID):D.prep.find(c=>c.name===r.course||c.id==='granite-links'&&r.course.startsWith('Granite Links · Granite/Quincy'));
function roll(r){
 const f=r.holes;let c=0,ts=[0,...f.map(x=>c+=dif(x))],lo=Math.min(...ts),up=Math.max(...ts),xx=i=>13+i*(273/f.length),yy=x=>12+76*(up-x)/Math.max(up-lo,1),points=ts.map((a,i)=>xx(i)+','+yy(a)).join(' ');
 return '<div class="rdVisual"><div class="rdHeroHead"><div><small>'+date(r.date)+' · '+f.length+(f.length===1?' hole':' holes')+'</small><h2>'+label(r)+'</h2></div><strong>'+r.score+'</strong></div>'+
 '<div class="rdBaseline"><span>Cumulative to par</span><b>'+pm(r.score-r.par)+'</b></div><svg class="rdChart" viewBox="0 0 300 114" role="img" aria-label="Cumulative score versus par. Select a hole below for details."><defs><linearGradient id="rdFade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".36"/><stop offset="1" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs><path d="M13 '+yy(0)+' H286" fill="none" stroke="white" stroke-dasharray="3 4" opacity=".45"/><polygon points="'+points+' 286,94 13,94" fill="url(#rdFade)"/><polyline points="'+points+'" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>'+f.map((h,i)=>'<circle cx="'+xx(i+1)+'" cy="'+yy(ts[i+1])+'" r="'+(hi===i?5.3:2.6)+'" fill="'+(hi===i?'white':'currentColor')+'"/><rect x="'+(xx(i+1)-135/f.length)+'" y="0" height="108" width="'+270/f.length+'" fill="transparent" style="cursor:pointer" onclick="roundX.hole('+i+')"><title>Hole '+h.n+' · '+pm(ts[i+1])+'</title></rect>').join('')+[...new Set([0,Math.floor((f.length-1)/2),f.length-1])].map(i=>'<text text-anchor="middle" x="'+xx(i+1)+'" y="110" fill="white" font-size="11">H'+f[i].n+'</text>').join('')+'</svg></div>'
}
function select(n){sel=ref(list()[n]);hi=null;render();jumpRight()}
function hole(i){hi=i;render(true);jumpRight()}
function line(r,i){return btn('<span><b>'+label(r)+'</b><small>'+date(r.date)+' · '+(r.matchNo?'Match '+r.matchNo+' · ':'')+(r.nine==='B'?'Back 9':r.nine==='F'?'Front 9':r.holes.length+(r.holes.length===1?' hole':' holes'))+(r.local?' · Device':'')+'</small></span><span class="rdLineScore">'+r.score+' <small>'+pm(r.score-r.par)+'</small></span>'+ico(ref(r)===sel?'check':'chevron',17),'select('+i+')','rdLine'+(ref(r)===sel?' rdActive':''))}
function listByLength(rounds){
 return [...new Set([18,9,...rounds.map(r=>r.holes.length)])].map(n=>{
  let rows=rounds.filter(r=>r.holes.length===n);if(!rows.length)return '';
  return '<div class="rdListHead">'+cap(n+(n===1?' hole · ':' holes · ')+rows.length+' card'+(rows.length>1?'s':''))+(rows.length>1?'<small>Avg '+(sum(rows,x=>x.score)/rows.length).toFixed(1)+'</small>':'')+'</div>'+rows.map(r=>line(r,rounds.indexOf(r))).join('')
 }).join('')
}
// Entries without a complete hole list stay out of all averages and per-hole calculations.
const summaries=()=> (Array.isArray(D.scoreOnly)?D.scoreOnly:[])
 .filter(r=>r&&Number.isFinite(r.score)&&!!r.sim===!!mode)
 .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
function scoreRows(){
 const rows=summaries();
 if(!rows.length)return '';
 return '<section class="rdSummary" aria-label="Score only"><div class="rdListHead">'+cap('Score only · '+rows.length)+'</div>'+
 rows.map(r=>{
   const stamp=r.date&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&Number.isFinite(Date.parse(r.date))?date(r.date):'Date not recorded';
   const putts=Number.isFinite(r.putts)?' · '+r.putts+(r.putts===1?' putt':' putts'):'';
   return '<div class="rdLine"><span><b>'+esc(r.course||'Course not recorded')+'</b><small>'+stamp+putts+'</small></span><span class="rdLineScore">'+r.score+'<small>strokes</small></span></div>';
 }).join('')+note('These scores have no complete hole breakdown. Averages and hole charts use detailed cards only.')+'</section>'
}
function emptyRound(){
 const title=mode===2?'No GHIN history':mode?'No simulator cards':'No on-course cards';
 const rows=mode===2?'':scoreRows();
 const left=mainhead()+(rows||'<div class="rdFocus"><h3>'+title+'</h3>'+note('Choose another tab to review your other rounds.')+'</div>');
 const right=head('Scorebook',rows?'Score only':'Round details')+
  note(rows?'Hole totals will appear here when you save a detailed card.':'This view has no hole data to show yet.')+
  btn(mode?'View on-course rounds':'Plan a round',mode?'mode(0)':'play()','rdOpen');
 return [left,right]
}
const misses={OB:'out of bounds',S:'short',L:'left',R:'right',Lg:'long',X:'(side unknown)'};
function card(r){
 const H=r.holes,h=H[hi],c=fit(r),max=Math.max(...H.map(dif)),worst=H.filter(x=>dif(x)===max),shots=(r.review?.shots||[]).filter(x=>x.hole===h.n);
 const ntrack=(k,cond)=>{let rows=H.filter(x=>x[k]!=null&&cond(x));return rows.length?rows.filter(x=>x[k]).length+'/'+rows.length:'—'};
 let info=[h.yards?h.yards+' yd':'',h.tee?'Tee · '+esc(clubName(h.tee)):'',h.app?'Approach · '+esc(clubName(h.app)):'',h.fw==null?'':h.fw?'Fairway hit':'Fairway missed'+(h.fmiss?' '+(misses[h.fmiss]||''):''),h.gir==null?'':h.gir?'Green in regulation':'Green missed'+(h.gmiss?' '+(misses[h.gmiss]||''):''),h.noshot?'No clear approach':'',!r.sim&&h.putts>=3?'Three or more putts':''].filter(Boolean);
 let sl=shots.length?'<div class="rdShotWrap">'+shots.map((s,i)=>'<details><summary>Shot '+(i+1)+' · '+esc(s.actualClub||s.club||'Club unknown')+(s.carry!=null?' · '+s.carry+' yd carry':'')+'</summary>'+note([s.lie?'Lie · '+esc(s.lie):'',s.path!=null?'Path '+fmt(s.path,1)+'°':'',s.ftp!=null?'Face to path '+fmt(s.ftp,1)+'°':'',s.spin!=null?s.spin+' rpm':'',s.proximity?'Leave '+esc(s.proximity):''].filter(Boolean).join(' · ')||'No further measurements.')+'</details>').join('')+'</div>':'';
 let cost= max>0?worst.map(x=>'H'+x.n).join(', ')+' · '+pm(max)+(worst.length>1?' each':''):'No holes over par';
 let choices=H.map((x,i)=>btn('<small>'+x.n+'</small><strong class="'+(dif(x)>0?'rdOver':dif(x)<0?'rdUnder':'')+'">'+x.s+'</strong>','hole('+i+')',hi===i?'rdChosen':'','Hole '+x.n+', score '+x.s+', par '+x.par)).join('');
 let context=[date(r.date),r.sim?'Simulator':r.local?'This device':'On course'].join(' · ');
 return '<div class="rdHead">'+cap(context)+'<h2>'+label(r)+'</h2></div>'+
 '<div class="rdFocus"><div class="rdFocusTitle">'+btn(ico('back',17),'hole('+((hi+H.length-1)%H.length)+')','','Previous hole')+'<h3>Hole '+h.n+' &nbsp;·&nbsp; Par '+h.par+'</h3>'+btn(ico('chevron',17),'hole('+((hi+1)%H.length)+')','','Next hole')+'</div>'+
 metric([[h.s,'Strokes'],[pm(dif(h)),'To par'],[h.putts??'—',r.sim?'Sim putts':'Putts']])+
 (info.length?note(info.join(' · ')):'')+sl+'<div class="rdActions">'+(c?btn('Plan hole '+h.n+' '+ico('arrow',16),'plan()','btn'):'')+btn('Practice '+ico('target',16),'train()','btn alt')+'</div></div>'+
 '<div class="rdListHead">'+cap('Select a hole')+'<small>Score '+r.score+' · '+pm(r.score-r.par)+'</small></div><div class="rdHoles">'+choices+'</div>'+
 '<div class="rdListHead">'+cap('Round totals')+'</div>'+metric([[ntrack('fw',x=>x.par>3),'Fairways'],[ntrack('gir',x=>true),'Greens'],[r.putts??'—',r.sim?'Sim putts':'Putts']])+
 note('Largest losses · '+cost)+note('Hit rates use tracked outcomes. A dash means no reading.'+(r.sim?' Simulator finishes can include automatic putts.':''))+
 (r.note?'<details class="rdNotes"><summary>Round notes</summary>'+note(esc(r.note))+'</details>':'')+btn(ico('back',16)+' All rounds','top()','rdBack')
}
function history(){
 let a=D.stats[year],latest=year===D.stats.length-1&&!!a.coversThrough,start=latest?'Through '+date(a.coversThrough):a.label;
 let left=mainhead()+metric([[D.profile.handicap,'Handicap'],[D.stats.at(-1).roundsScoring,'GHIN scores'],[D.stats.at(-1).roundsAdvanced,'Advanced']])+note('Saved handicap and latest GHIN sample. The GHIN snapshot covers scores through '+date(D.stats.at(-1).coversThrough)+'.')+
 D.stats.map((r,i)=>btn('<span><b>'+esc(i===D.stats.length-1&&r.coversThrough?'GHIN · '+new Date(r.coversThrough+'T12:00:00').toLocaleDateString('en-US',{month:'short',year:'numeric'}):r.label)+'</b><small>'+r.roundsScoring+' scores'+(r.avgScore?' · '+r.avgScore+' average':'')+'</small></span>'+ico(i===year?'check':'chevron',17),'year('+i+')','rdLine'+(i===year?' rdActive':''))).reverse().join('')+note('The older tracker and GHIN may overlap. These samples stay separate from each other and from simulator scores.');
 let data=[['Birdie',a.scoring.birdie],['Par',a.scoring.par],['Bogey',a.scoring.bogey],['Double',a.scoring.double],['Triple',a.scoring.triple]];
 let right=head('Scoring history',esc(start))+(a.avgScore?metric([[a.avgScore,'Average'],[a.lowScore,'Best'],[a.highScore,'High']]):'')+note(a.roundsScoring+' scored rounds · '+a.roundsAdvanced+' with advanced stats')+
 '<div class="rdBars">'+data.map(([k,v])=>'<div><span>'+k+'</span><i><em style="width:'+v+'%"></em></i><b>'+v+'%</b></div>').join('')+'</div>'+
 cap('Average by par')+metric([3,4,5].map(i=>[a.avgByPar[i],'Par '+i]))+
 (a.gir==null?'':'<div class="rdListHead">'+cap('Advanced · '+a.roundsAdvanced+' rounds')+'</div>'+metric([[a.driving.fairway+'%','Fairways'],[a.gir+'%','Greens'],[a.putts,'Putts']]))+
 note(esc(a.source))+btn(ico('back',16)+' Choose period','top()','rdBack');
 return [left,right]
}
function current(){let rows=list();return rows.find(x=>ref(x)===sel)||rows.find(x=>x.holes.length===18)||rows[0]}
window.roundX={select,hole,play:()=>go('play'),mode:n=>{mode=n;hi=null;sel=null;render()},year:n=>{year=n;render();jumpRight()},plan:()=>{let r=current();go('play',{course:fit(r).id,hole:r.holes[hi].n})},train:()=>go('train'),top:()=>{document.querySelector('#view').scrollTop=0}};
views.rounds=arg=>{
 if(arg?.stats||typeof arg?.sim==='boolean'){mode=arg.stats?2:+arg.sim;sel=hi=null;if(arg.stats)year=D.stats.length-1}
 if(arg?.card){let r=list().find(x=>ref(x)===ref(arg.card));if(r){sel=ref(r);hi=r.holes.findIndex(h=>h.n===arg.hole)}}
 let sides;
 if(mode===2)sides=D.stats[year]?history():emptyRound();
 else if(!list().length)sides=emptyRound();
 else{
  let rows=list(),r=current();sel=ref(r);
  if(!r.holes[hi])hi=r.holes.findIndex(h=>dif(h)===Math.max(...r.holes.map(dif)));
  let left=mainhead()+roll(r)+btn('<span>Review hole '+r.holes[hi].n+' · '+pm(dif(r.holes[hi]))+'</span>'+ico('arrow',18),'hole('+hi+')','rdOpen')+listByLength(rows)+scoreRows();
  sides=[left,card(r)]
 }
 return sides.map(s=>'<section class="pane rdPane">'+s+'</section>').join('')
};
document.head.insertAdjacentHTML('beforeend',`<style>
.rdPane{font-variant-numeric:tabular-nums}
.rdSummary .rdLine>span:first-child{min-width:0;overflow-wrap:anywhere}
.rdSummary .rdLineScore{flex-shrink:0}
.rdPane .rdFocus>h3{margin-top:10px}
.rdPane .rdHead{max-width:calc(100% - 56px);min-height:58px;margin-bottom:9px}.rdHead h1,.rdHead h2{margin-top:4px}.rdSeg{margin-bottom:13px}
.rdVisual{background:radial-gradient(ellipse at 100% 0%,#396341,transparent 82%),var(--solid);border-radius:17px;color:var(--on);padding:15px 15px 10px}
.rdHeroHead,.rdBaseline,.rdListHead,.rdLine,.rdFocusTitle,.rdActions,.rdOpen,.rdBack{display:flex;align-items:center;justify-content:space-between;gap:9px}
.rdHeroHead>strong{font:400 45px/1 var(--serif);letter-spacing:-.06em}.rdHeroHead h2{margin-top:3px;line-height:1.05}.rdHeroHead small,.rdBaseline{font-size:13px}.rdBaseline{margin:13px 0 0;border-top:1px solid #ffffff45;padding-top:9px}.rdBaseline b,.rdChart{color:#f6b46d}.dark .rdBaseline b,.dark .rdChart{color:var(--warm)}.rdChart{display:block;width:100%;max-height:154px}
.rdOpen{min-height:45px;width:100%;color:var(--accent);font-weight:700;border-bottom:1px solid var(--line)}
.rdListHead{margin:22px 0 6px}.rdListHead small,.rdLine small,.rdNote{font-size:13px;color:var(--muted)}
.rdLine{width:100%;padding:12px 0;border-bottom:1px solid var(--line)}.rdLine span:first-child{flex:1}.rdLine small{display:block}.rdLineScore{font:400 25px/1.15 var(--serif);text-align:right}.rdLineScore small{font:500 13px var(--sans)}.rdActive{color:var(--accent)}
.rdFocus{padding:8px 13px 13px;background:var(--paper);border:1px solid var(--line);border-radius:17px}
.rdFocusTitle button{display:grid;place-items:center;width:44px;height:44px}.rdFocusTitle h3{font-size:21px}.rdActions{margin-top:11px}.rdPane .rdActions button{flex:1;font-size:14px;padding:6px}
.rdNums{display:flex;align-items:center;padding:12px 0;background:var(--sub);border-radius:12px}.rdNums>div{flex:1;text-align:center}.rdNums>div+div{border-left:1px solid var(--line)}.rdNums strong{display:block;font:400 25px/1.2 var(--serif);letter-spacing:-.04em}.rdNums small{color:var(--muted);font-size:12px}.rdNote{line-height:1.42;margin:9px 0 1px}
.rdHoles{display:grid;grid-template-columns:repeat(9,1fr);gap:3px}.rdHoles button{display:flex;align-items:center;justify-content:center;flex-direction:column;min-height:52px;gap:1px;border-radius:9px;background:var(--sub)}.rdHoles small{font-size:11px;color:var(--muted)}.rdHoles strong{font-size:17px}.rdOver{color:var(--bad)}.rdUnder{color:var(--good);border-radius:50%;outline:1px solid currentColor;line-height:20px;min-width:20px;text-align:center}.rdHoles .rdChosen{background:var(--button);color:var(--btnink)}.rdHoles .rdChosen>*{color:inherit}
.rdPane summary,.rdBack{font-size:14px;font-weight:700;min-height:44px;padding:12px 0;border-bottom:1px solid var(--line);color:var(--accent)}.rdBack{border:0}.rdBars{display:grid;gap:13px;padding:16px 0 23px}.rdBars>div{display:grid;grid-template-columns:62px 1fr 50px;align-items:center;gap:8px}.rdBars b{text-align:right}.rdBars i,.rdBars em{height:8px;background:var(--sub);border-radius:12px}.rdBars em{background:var(--accent);display:block}
@media(max-height:565px) and (max-width:679px){.rdHead h1{font-size:28px}.rdPane .rdHead{min-height:53px;margin-bottom:6px}.rdSeg{margin-bottom:9px}.rdVisual{padding:12px 14px 9px}.rdBaseline{margin-top:7px;padding-top:6px}.rdChart{max-height:108px}.rdHeroHead h2{font-size:22px}}
@media(min-width:680px){.rdBack{display:none}.rdPane:first-child .rdHead{max-width:none}}
</style>`)
})();
