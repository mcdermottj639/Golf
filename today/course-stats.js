// Reuse Today's selected on-course hole sample. Never infer a club or a putt length.
(() => {
 'use strict';
 const bands={t:'≤3 ft',s:'4–6 ft',m:'7–12 ft',l:'13–20 ft',xl:'21–30 ft',xxl:'Over 30 ft'};
 const miss={S:'Short',R:'Right',L:'Left',Lg:'Long',OB:'OB',X:'Other'};
 const slug=x=>String(x||'').toLowerCase().replace(/\(.*?\)/g,'').replace(/°/g,'').trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const title=k=>D.carries?.find(c=>slug(c.club)===k)?.club || k.replace(/-/g,' ').replace(/(\d+) wedge/,'$1°').replace(/\b(pw|sw|lw)\b/g,x=>x.toUpperCase()).replace(/\b[a-z]/g,x=>x.toUpperCase());
 const rate=(n,d)=>d?Math.round(100*n/d)+'%':'—';
 const lengthKey=h=>h.gimme?null:(h.pm||(h.putts===1?h.pd:null));
 const line=(label,stat)=>'<div class="csLine"><b>'+label+'</b><span>'+stat+'</span></div>';
 let source,tab=2,rows=[];
 function row(label,set,n,total,stat,detail,describe){
   const index=rows.push({set,describe})-1;
   return '<details class="csItem" ontoggle="CourseStats.expand(this,'+index+')"><summary><span>'+esc(label)+'</span>'+
    '<i aria-hidden="true"><em style="width:'+(total?100*n/total:0)+'%"></em></i><strong>'+stat+'</strong>'+ico('chevron',15)+
    '</summary><div class="csNotes">'+esc(detail)+'</div><div class="csLinks"></div></details>';
 }
 function group(list,club,key,heading){
   if(!list.length)return '';
   const by=new Map(), known=list.filter(h=>h[key]!=null), made=known.filter(h=>h[key]).length;
   for(const h of list){const k=slug(h[club]);if(!by.has(k))by.set(k,[]);by.get(k).push(h)}
   const result=h=>h[key]==null?'No result':h[key]?'Hit':club==='app'&&h.noshot?'Blocked':miss[h[key==='fw'?'fmiss':'gmiss']]||'Miss';
   let html=line(heading,known.length?made+' / '+known.length+' hit':'No recorded results');
   html+=[...by].sort(([a,x],[b,y])=>Number(!!b)-Number(!!a)||y.length-x.length).map(([k,h])=>{
     const a=h.filter(x=>x[key]!=null),hit=a.filter(x=>x[key]).length,scored=h.filter(x=>Number.isFinite(x.s)&&Number.isFinite(x.par));
     const counts=new Map(),summary=[];
     for(const x of a)if(!x[key])counts.set(result(x),(counts.get(result(x))||0)+1);
     for(const [name,n] of counts)summary.push(n+' '+(name==='OB'?name:name.toLowerCase()));
     let blocked=h.filter(x=>x.noshot).length;
     if(club==='tee'&&blocked)summary.push(blocked+' blocked');
     if(scored.length)summary.push(fmt(scored.reduce((s,x)=>s+x.s-x.par,0)/scored.length,2)+' vs par per hole');
     if(a.length<h.length)summary.push((h.length-a.length)+' without a result');
     return row(k?title(k):'Club unknown',h,hit,a.length,a.length?rate(hit,a.length)+' <span>'+hit+'/'+a.length+'</span>':'—',summary.join(' · '),result);
   }).join('');
   return html;
 }
 // The yards tap, by range (lab, Jan 2 2027). Counts come from Classic's own reader through the app bridge, so this card,
 // Play's Live stats and the Rounds table cannot disagree; the hole lists are the same holes that reader counted.
 // A count of greens hit, never a rate. No tap on these holes, no section.
 function distance(H){
   let ad=null;
   try{ad=parent.todayApproachDist?.(H.map(({r,...h})=>h))}catch{}
   if(!ad?.rows?.length)return '';
   const lab=k=>(D.appDist||[]).find(x=>x.k===k)?.lab||k;
   const result=h=>h.gir==null?'No result':h.gir?'Hit':miss[h.gmiss]||'Miss';
   return line('By distance',ad.n+' shot'+(ad.n===1?'':'s')+' with a yards tap')+ad.rows.map(x=>{
     const set=H.filter(h=>h.ay===x.k&&!h.noshot),scored=set.filter(h=>Number.isFinite(h.s)&&Number.isFinite(h.par)),summary=[];
     if(x.short)summary.push(x.short+' short');
     if(scored.length)summary.push(fmt(scored.reduce((s,h)=>s+h.s-h.par,0)/scored.length,2)+' vs par per hole');
     if(x.girN<x.n)summary.push((x.n-x.girN)+' without a result');
     return row(lab(x.k)+' yd',set,x.hit,x.girN,x.girN?x.hit+' of '+x.girN:'—',summary.join(' · '),result);
   }).join('')+'<p>Greens hit, of the shots where you tapped the yards and the green.'+(ad.noshot?' '+ad.noshot+' more had no shot at the green.':'')+'</p>';
 }
 function clubs(H){
   const tee=tab===0,k=tee?'tee':'app',eligible=H.filter(h=>tee||h.app||h.par!==3),tagged=eligible.filter(h=>slug(h[k])).length;
   if(!eligible.length)return '<p>No approach details on these holes.</p>';
   let html='<p>Club logged on '+tagged+' of '+eligible.length+' holes. Tap a row for details.</p>';
   if(tee)return html+group(H.filter(h=>h.par>3),k,'fw','Fairways')+group(H.filter(h=>h.par===3),k,'gir','Par 3 greens');
   return html+group(eligible,k,'gir','Greens in regulation')+'<p>Par 3 tee shots appear under Tee. Scores cover the whole hole.</p>'+distance(H);
 }
 // On-course scorecards store final make bands, not putt attempts or coordinates.
 // Work only with the selected sample and keep the card reference for duplicate dates.
 const kinds={...bands,given:'Conceded',unknown:'No distance'};
 const kind=h=>h.gimme?'given':Object.hasOwn(bands,lengthKey(h))?lengthKey(h):'unknown';
 const puttCount=h=>h.putts+' putt'+(h.putts===1?'':'s');
 const stamp=h=>h.r?.date?new Date(h.r.date.slice(0,10)+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'2-digit'}):'';
 const course=h=>esc((h.r?.course||'Course').replace(/ Golf Course$/, ''));
 let selected='m',groups=[],anchor=null,tracked=[];
 function green(holes,total){
   const counts=[1,2,3,0].map(n=>[n,holes.filter(h=>n===3?h.putts>=3:h.putts===n).length]);
   const lines=Array.from({length:11},(_,i)=>'<path transform="translate(193,102) scale('+(0.25+i*.192)+')" d="M-170 0C-126-100-32-49 15-78S201-60 140 13S70 43 16 68S-222 93-170 0Z"/>').join('');
   return '<div class="csGreen"><svg viewBox="0 0 335 175" aria-hidden="true"><g fill="none" stroke="#81cf99" stroke-opacity=".28" transform="rotate(-16 162 90)">'+lines+
    '</g><ellipse cx="188" cy="121" rx="15" ry="5" fill="#a4d9ad"/><ellipse cx="188" cy="122" rx="11" ry="3.5" fill="#102e25"/><path d="M188 121V29" stroke="#fff" stroke-width="3"/><path d="M189 29q15-6 32 2t30 3l-7 22q-18 3-34-6t-21 0Z" fill="#f6bc50"/><path d="M60 143q42-34 118-23" fill="none" stroke="#eff5bc" stroke-width="1.6" stroke-dasharray="5 4"/><circle cx="60" cy="143" r="6.5" fill="white"/></svg>'+
    '<small>Putts per hole</small><strong>'+(total/holes.length).toFixed(2)+'</strong><div class="csCounts">'+
    counts.map(([n,c])=>n===0&&!c?'':'<span><b>'+c+'</b> '+['Zero putts','One putt','Two putts','Three or more'][n]+' <em>'+rate(c,holes.length)+'</em></span>').join('')+'</div></div>';
 }
 function marks(holes){
   const cards=new Map();
   holes.forEach((h,i)=>{
     if(!cards.has(h.r))cards.set(h.r,[]);
     cards.get(h.r).push({h,i});
   });
   const chart=([r,set])=>{
     const h=set[0].h,total=set.reduce((n,x)=>n+x.h.putts,0);
     const hits=set.map(({h,i})=>{
       const label=course(h)+' · '+stamp(h)+' · Hole '+h.n+' · '+puttCount(h)+(h.putts?' · '+kinds[kind(h)]:'');
       const attr=h.putts&&Object.hasOwn(bands,kind(h))?'data-finish="'+kind(h)+'" aria-pressed="'+(kind(h)===selected)+'"':'';
       return '<button class="csMark csP'+Math.min(h.putts,3)+'" '+attr+' title="'+label+'" aria-label="'+label+'" onclick="CourseStats.mark('+i+')">'+h.putts+'</button>';
     }).join('');
     return '<div class="csRound"><div class="csMarkGrid">'+hits+'</div><div class="csCaption"><b>'+course(h)+'</b><span>'+stamp(h)+' · '+total+' putts</span></div></div>';
   };
   const items=Array.from(cards),period=list=>'<div class="csRounds">'+list.map(chart).join('')+'</div>';
   return '<div class="csSection"><h3>One mark per tracked hole</h3><div class="csKey"><span>1 putt</span><span>2 putts</span><span>3+ putts</span></div></div>'+
     period(items.slice(0,3))+(items.length>3?'<details class="csMore"><summary>Older rounds · '+(items.length-3)+'</summary>'+period(items.slice(3))+'</details>':'');
 }
 // When final lengths are absent, show the available evidence by hole par.
 // The lengths table below still accounts for every concession and unknown.
 function byPar(){
   const pars=[...new Set(tracked.map(h=>h.par).filter(Number.isInteger))].sort((a,b)=>a-b);
   if(!pars.length)return '';
   return '<div class="csSection"><h3>Putts by par</h3><span>All holes with a putt count</span></div>'+
     '<div class="csBand csLabels"><span>Par</span><span>Avg.</span><span>1 putt</span><span>3+</span><span>Holes</span></div>'+
     pars.map(par=>{
       const set=tracked.filter(h=>h.par===par),mean=set.reduce((s,h)=>s+h.putts,0)/set.length;
       return '<div class="csBand csPar"><span>Par '+par+'</span><span class="csRate">'+
         '<i><i style="width:'+100*mean/Math.max(3,...tracked.map(h=>h.putts))+'%"></i></i>'+mean.toFixed(2)+'</span><span>'+
         set.filter(h=>h.putts===1).length+'</span><span>'+set.filter(h=>h.putts>=3).length+'</span><b>'+set.length+'</b></div>';
     }).join('');
 }
 function putts(H){
   tracked=H.filter(h=>Number.isInteger(h.putts)&&h.putts>=0);
   if(!tracked.length)return '<p>No putting finishes recorded.</p>';
   const p=tracked.filter(h=>h.putts>0),given=p.filter(h=>h.gimme),unknown=p.filter(h=>kind(h)==='unknown');
   const made=p.length-given.length-unknown.length,total=tracked.reduce((s,h)=>s+h.putts,0);
   groups=Object.entries(kinds).map(([key,label])=>{
     const set=p.filter(h=>kind(h)===key),single=set.filter(h=>h.putts===1).length;
     return {key,label,set,single};
   }).filter(g=>g.set.length||(made&&Object.hasOwn(bands,g.key)));
   if(!groups.some(g=>g.key===selected&&g.set.length))selected=groups.find(g=>g.set.length)?.key;
   let html='<div class="csSection"><h2>Putting</h2><button class="tdlink" onclick="go(\'rounds\',{sim:false})">'+tracked.length+' holes · '+total+' putts '+ico('arrow',14)+'</button></div>'+
     green(tracked,total)+marks(tracked);
   if(!p.length)return html+'<p>No holes with one or more putts.</p>';
   if(!made)html+=byPar()+'<p>These cards lack final make distances. Tap a mark to review that hole.</p>';
   return html+'<div class="csSection"><h3>Length of the final putt</h3><span>'+made+' recorded · '+given.length+' conceded · '+unknown.length+' unknown</span></div>'+
     '<div class="csBand csLabels"><span>Finish</span><span>Share</span><span>1 putt</span><span>2+</span><span>Total</span></div>'+
     groups.map(({key,label,set,single},i)=>{
       const pct=100*set.length/p.length;
       return '<button class="csBand" data-finish="'+key+'" aria-pressed="'+(selected===key)+'" onclick="CourseStats.pick('+i+')" '+(set.length?'':'disabled')+'><span>'+label+'</span>'+
         '<span class="csRate"><i><i style="width:'+pct+'%"></i></i>'+pct.toFixed(1)+'%</span><span>'+single+'</span><span>'+(set.length-single)+'</span><b>'+set.length+'</b></button>';
     }).join('')+'<p>Share of '+p.length+' holes with putts. These are finishes, so make rates by starting distance are unavailable. Concessions count toward the score only.</p>'+
     '<div id="csSelection" aria-live="polite">'+selection()+'</div>';
 }
 function selection(first){
   const group=groups.find(g=>g.key===selected);
   if(!group)return '';
   const {set,label,single}=group;
   const links=set.map(h=>{
     const i=tracked.indexOf(h);
     return '<button onclick="CourseStats.openTracked('+i+')" '+(!h.r||!Number.isInteger(h.n)?'disabled':'')+'><b>Hole '+h.n+' · '+puttCount(h)+'</b><span>'+course(h)+' · '+stamp(h)+'</span></button>';
   });
   const idx=set.indexOf(first);
   if(idx>0)links.unshift(...links.splice(idx,1));
   return '<b>'+label+' · '+single+' of '+set.length+' were one-putts</b><div class="csHoles">'+links.join('')+'</div>';
 }
 function visit(h){
   if(!h?.r||!Number.isInteger(h.n))return;
   anchor={y:view.scrollTop,pane:view.children[0].scrollTop,split:book.matches};
   go('rounds',{sim:false,card:h.r,hole:h.n,fromBreakdown:true});jumpRight();
 }
 function body(){
   rows=[];
   return '<div class="tdseg" role="group" aria-label="On-course breakdown">'+['Tee','Approach','Putting'].map((x,i)=>'<button onclick="CourseStats.select('+i+')" aria-pressed="'+(i===tab)+'">'+x+'</button>').join('')+'</div>'+(tab===2?putts(source):clubs(source));
 }
 window.CourseStats={
   mark(i){
     const h=tracked[i];
     if(!h.putts||kind(h)==='unknown'||kind(h)==='given'){visit(h);return}
     this.pick(groups.findIndex(g=>g.key===kind(h)),h);
   },
   pick(i,first){
     const group=groups[i];
     if(!group?.set.length)return;
     selected=group.key;
     document.querySelectorAll('#csBody [data-finish]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.finish===selected)));
     const box=document.getElementById('csSelection');
     box.innerHTML=selection(first);
     if(first)box.scrollIntoView({block:'start'});
     else if(box.getBoundingClientRect().top>view.getBoundingClientRect().bottom-100)
       box.querySelector('button')?.scrollIntoView({block:'nearest'});
   },
   openTracked(i){visit(tracked[i])},
   clearReturn(){anchor=null},
   hasReturn(){return !!anchor},
   back(){
     const old=anchor;
     go('home');
     if(!old||old.split!==book.matches){document.querySelector('.csCard')?.scrollIntoView();return}
     view.scrollTop=old.y;
     view.children[0].scrollTop=old.pane;
   },
   render(d){
     source=d.holes.filter(h=>!h.r?.sim);
     if(!source.length)return '';
     return '<section class="tdcard csCard"><div class="tdhead"><div><small>On course · '+source.length+' holes</small><h2>Shot breakdown</h2></div></div><div id="csBody">'+body()+'</div></section>';
   },
   select(i){
     tab=i;
     const el=document.getElementById('csBody');
     el.innerHTML=body();el.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
   },
   expand(el,i){
     if(!el.open||!el.isConnected||!rows[i])return;
     const {set,describe}=rows[i];
     el.querySelector('.csLinks').innerHTML=set.map((h,j)=>{
       const date=h.r?.date?new Date(h.r.date.slice(0,10)+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):'';
       return '<button onclick="CourseStats.goHole('+i+','+j+')" title="'+esc(h.r?.course)+'" '+(!h.r||!Number.isInteger(h.n)?'disabled':'')+'>'+esc(date)+' · H'+esc(h.n)+'<span>'+esc(describe(h))+'</span></button>';
     }).join('');
   },
   goHole(i,j){
     const h=rows[i].set[j];
     // Pass the exact card, even when the same course was played twice on one date.
     visit(h);
   }
 };
 document.head.insertAdjacentHTML('beforeend','<style>'+
 '.csCard .tdseg button{min-height:44px;padding:0 5px}.csCard .csLine{display:flex;justify-content:space-between;gap:5px;font-size:13px;padding-top:10px;padding-bottom:5px}.csLine span,.csItem strong span{color:var(--muted);font-size:12px;font-weight:500}'+
 '.csItem{border-top:1px solid var(--line)}.csItem summary{display:grid;align-items:center;gap:7px;grid-template-columns:32% minmax(12px,1fr) auto 15px;min-height:45px;font-size:13px;list-style:none}.csItem summary::-webkit-details-marker{display:none}.csItem summary strong{color:var(--tint);text-align:right}.csItem strong span{display:inline-block;min-width:32px}'+
 '.csItem summary i,.csItem summary em{display:block;height:7px;border-radius:8px;background:var(--sub)}.csItem summary em{background:var(--bar)}.csItem[open] svg{transform:rotate(90deg)}.csNotes{color:var(--muted);font-size:12px}.csLinks{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:5px;padding:8px 0 12px}.csLinks button{background:var(--wash);color:var(--tint);min-height:44px;font-weight:bold;text-align:center;font-size:12px;border-radius:10px}.csLinks span{display:block;color:var(--ink);font-weight:500}</style>');
})();
