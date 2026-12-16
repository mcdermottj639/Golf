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
 let source,tab=0,rows=[];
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
 function clubs(H){
   const tee=tab===0,k=tee?'tee':'app',eligible=H.filter(h=>tee||h.app||h.par!==3),tagged=eligible.filter(h=>slug(h[k])).length;
   if(!eligible.length)return '<p>No approach details on these holes.</p>';
   let html='<p>Club logged on '+tagged+' of '+eligible.length+' holes. Tap a row for details.</p>';
   if(tee)return html+group(H.filter(h=>h.par>3),k,'fw','Fairways')+group(H.filter(h=>h.par===3),k,'gir','Par 3 greens');
   return html+group(eligible,k,'gir','Greens in regulation')+'<p>Par 3 tee shots appear under Tee. Scores cover the whole hole.</p>';
 }
 function putts(H){
   const p=H.filter(h=>h.putts>0),given=p.filter(h=>h.gimme),made=p.filter(h=>Object.hasOwn(bands,lengthKey(h))),unknown=p.filter(h=>!h.gimme&&!Object.hasOwn(bands,lengthKey(h)));
   if(!p.length)return '<p>No putting finishes recorded.</p>';
   const count=h=>h.putts===1?'1 putt':h.putts+' putts';
   let html=line('Known make lengths',made.length+' of '+p.length+' holes');
   const breakdown=a=>{let n=a.filter(h=>h.putts===1).length;return n+' one-putt · '+(a.length-n)+' with two or more putts'};
   for(const [k,name] of Object.entries(bands)){
     const a=made.filter(h=>lengthKey(h)===k);
     if(a.length)html+=row(name,a,a.length,p.length,a.length+' made',breakdown(a),count);
   }
   if(given.length)html+=row('Conceded',given,given.length,p.length,given.length+' given',breakdown(given),count);
   if(unknown.length)html+=row('No distance',unknown,unknown.length,p.length,unknown.length+(unknown.length===1?' hole':' holes'),breakdown(unknown),count);
   return html+'<p>Bars show a share of holes with putts. Concessions count toward the score, never as makes.</p>';
 }
 function body(){
   rows=[];
   return '<div class="tdseg" role="group" aria-label="On-course breakdown">'+['Tee','Approach','Putting'].map((x,i)=>'<button onclick="CourseStats.select('+i+')" aria-pressed="'+(i===tab)+'">'+x+'</button>').join('')+'</div>'+(tab===2?putts(source):clubs(source));
 }
 window.CourseStats={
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
     go('rounds',{sim:false,card:h.r,hole:h.n});jumpRight();
   }
 };
 document.head.insertAdjacentHTML('beforeend','<style>'+
 '.csCard .tdseg button{min-height:44px;padding:0 5px}.csCard .csLine{display:flex;justify-content:space-between;gap:5px;font-size:13px;padding-top:10px;padding-bottom:5px}.csLine span,.csItem strong span{color:var(--muted);font-size:12px;font-weight:500}'+
 '.csItem{border-top:1px solid var(--line)}.csItem summary{display:grid;align-items:center;gap:7px;grid-template-columns:32% minmax(12px,1fr) auto 15px;min-height:45px;font-size:13px;list-style:none}.csItem summary::-webkit-details-marker{display:none}.csItem summary strong{color:var(--tint);text-align:right}.csItem strong span{display:inline-block;min-width:32px}'+
 '.csItem summary i,.csItem summary em{display:block;height:7px;border-radius:8px;background:var(--sub)}.csItem summary em{background:var(--bar)}.csItem[open] svg{transform:rotate(90deg)}.csNotes{color:var(--muted);font-size:12px}.csLinks{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:5px;padding:8px 0 12px}.csLinks button{background:var(--wash);color:var(--tint);min-height:44px;font-weight:bold;text-align:center;font-size:12px;border-radius:10px}.csLinks span{display:block;color:var(--ink);font-weight:500}</style>');
})();
