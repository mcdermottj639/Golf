(()=>{
'use strict'
const num=Number.isFinite, val=(x,n=1)=>num(x)?x.toFixed(n).replace(/\.0+$/,''):'—',
 day=s=>s?new Date(s+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):'Date unknown',
 mean=a=>a.length?a.reduce((t,v)=>t+v,0)/a.length:null,
 side=t=>{if(typeof t!=='string')return null;const m=t.match(/^(?:(\d+)'\s*)?(?:(\d+)")?([LR])?$/);if(!m||(!m[1]&&!m[2]))return null;let n=(Number(m[1]||0)*12+Number(m[2]||0))/36;return m[3]==='L'?-n:m[3]==='R'||!n?n:null},
 norm=x=>x.split(' ·')[0].toLowerCase().replace(/[- ]|wedge/g,''),
 blocks={B1:'Baseline',B2:'Lower hands',B3:'Extra low hands'},
 sessions=(v)=>D.bays.flatMap((b,id)=>(b.detail?.clubs||[]).filter(c=>norm(c.club)===norm(v.club)&&!c.club.includes('15.5°')&&num(c.carry)&&c.n>0).map(c=>{
  let g=b.detail.rangeShots?.find(r=>r.club===c.club),batch=b.detail.practiceLab?.batch,setup=b.setup||'',mode=batch?blocks[batch]:setup.includes('PDF block')?setup.split(' · ')[1]:b.mode==='Sim'?'Sim tee':b.mode==='Map My Bag'?b.mode:setup.includes('deck')?'Off deck':setup.includes('complete')?'Full session':'Range'
  if(c.club.includes('target')||c.club.includes('after slot'))mode=c.club.split(' · ')[1]
  const raw=(g?.shots||[]).filter(r=>num(r.carry)).map((r,i)=>({...r,idx:i,lateral:side(r.carrySide),out:!!(r.mishit||g.excludedShotNumbers?.includes(r.shot))}))
  const good=raw.filter(x=>!x.out),valid=good.length===c.n&&Math.abs(mean(good.map(x=>x.carry))-c.carry)<.12
  return {id,b,c,g,raw,good,valid,mode,date:b.date||'',name:day(b.date)+' · '+mode}
 })).sort((x,y)=>y.date.localeCompare(x.date)||y.id-x.id)
let clubs,available
const stock=()=>{clubs=D.carries.map((v,i)=>({...v,index:i,sets:sessions(v)}));available=[clubs.some(v=>num(v.carry)),clubs.some(v=>v.sets.length)]}
stock()
let target=158, basis=!available[0]&&available[1]?1:0, pick=Math.max(0,clubs.findIndex(v=>v.club==='7-iron')), group=0,selected=-1,all=false
window.todayLists?.push(()=>{
 const open=clubs[pick]?.club;stock()
 pick=Math.max(0,clubs.findIndex(v=>v.club===open));group=0;selected=-1;all=false
 if(!available[basis])basis=available[0]?0:1
})
const dist=v=>basis?v.sets[0]?.c.carry:v.carry
const ranked=()=>clubs.filter(v=>num(dist(v))).sort((a,b)=>Math.abs(dist(a)-target)-Math.abs(dist(b)-target))
const actual=(v)=>v.sets[0]?.c.carry
const offset=n=>num(n)?Math.abs(n-target)<.05?'On target':val(Math.abs(n-target))+' yd '+(n>target?'long':'short'):'No distance'
const btn=(evt,html,cl='',a='')=>'<button type="button" onclick="'+evt+'" class="'+cl+'" '+(a?'aria-label="'+esc(a)+'"':'')+'>'+html+'</button>'
const option=(k,v,current)=>'<option value="'+k+'" '+(k===current?'selected':'')+'>'+esc(v)+'</option>'
const seg=(s,k,handler)=>'<div class="seg">'+s.map((v,i)=>btn(handler+'('+i+')',v,+k===i?'active':'')).join('')+'</div>'
const dash=()=>{pick=ranked()[0]?.index??0;group=0;selected=-1;all=false}
const lead=()=>{let v=ranked()[0],n=dist(v)
 return '<div class="bg-fit"><div><span>Nearest carry</span><b>'+esc(v.club)+'</b></div><div><span>'+val(n)+' yd</span><strong>'+offset(n)+'</strong></div>'+ico('chevron',17)+'</div>'}
const ruler=()=>'<div class="bg-target"><div class="bg-ruler">'+btn('bagTarget(-1)',ico('minus',18),'','Subtract one yard')+'<label><span>Target carry</span><strong id="bg-distance">'+target+'</strong> yd</label>'+btn('bagTarget(1)',ico('plus',18),'','Add one yard')+'</div><input aria-label="Target carry in yards" type="range" min="65" max="270" value="'+target+'" oninput="bagTarget(this.value,true)" onchange="bagTarget(this.value,false,true)" />'+btn('bagChoose(-1)',lead(),'bg-nearest')+'</div>'
const pct=n=>Math.max(0,Math.min(100,(n-65)/205*100))
const gapChart=()=>{
 let a=clubs.slice().sort((x,y)=>(dist(y)??-1)-(dist(x)??-1))
 return '<div class="bg-key"><span>Club</span><span>Gap</span><span class="bg-legend">Target '+target+' yd</span><span>Carry</span></div><div class="bg-list">'+a.map((v,i)=>{
 let x=dist(v),gap=i&&num(x)?val(dist(a[i-1])-x):'—'
 return btn('bagChoose('+v.index+')','<span>'+esc(v.club.replace(' wedge',''))+'</span><small>'+gap+'</small><span class="bg-track"><i style="width:'+pct(x||65)+'%"></i><em style="left:'+pct(target)+'%"></em></span><b>'+val(x)+'</b>',v.index===pick?'bg-selected':'')
 }).join('')+'</div>'
}
const contours='<svg class="bg-contour" viewBox="0 0 170 180" aria-hidden="true">'+Array.from({length:18},(_,i)=>'<path d="M 0,45 C 0,-16 113,-50 117,34 S 28,93 0,45Z" transform="translate(151,44) rotate(-32) scale('+(i*.16+.2)+') translate(-64,-29)"/>').join('')+'</svg>'
function first(){
 let v=ranked()[0],latest=v?.sets[0]
 const intro='<section class="pane bg-pane"><div class="bg-heading"><div class="eyebrow">Equipment</div><h1>Club finder</h1></div>'+
 '<button class="cc-launch" onclick="CC.open()">'+CC.mark+'<span><b>Compare clubs</b><small>TrackMan · Side by side</small></span>'+ico('arrow',18)+'</button>'+
 (available.every(Boolean)?seg(['Saved carries','Latest tests'],basis,'bagBasis'):'')
 if(!v)return intro+'<p class="bg-note">No saved carries or range tests available. Reopen Today once your records are loaded.</p></section>'
 return intro+ruler().replace('<div class="bg-ruler">',contours+'<div class="bg-ruler">')+
 '<p class="bg-note">'+(latest?(basis?(v.carry?'Saved at <b>'+v.carry+' yd</b>':'No saved carry'):'Last test <b>'+val(actual(v))+' yd</b>')+' · <span style="white-space:nowrap">'+day(latest.date)+'</span> · '+latest.c.n+' retained'+(basis?'. Test conditions vary.':''):'Saved carry only. No matching range test available.')+'</p>'+
 '<div class="bg-actions">'+btn('bagChoose(-1)',(latest?'Inspect shots ':'Club details ')+ico('arrow',17),'btn')+(v.carry?btn('bagPlay('+v.index+')',ico('flag',17)+' Plan shot','btn alt'):'')+'</div>'+
 '<div class="bg-headline"><h2>Carry gaps</h2><small>Yards</small></div>'+gapChart()+
 '<p class="bg-note">Gap is the difference from the next longer club. Select a row to inspect the evidence. '+(basis?'Each average uses its own test and exclusions. Small samples can change the ranking.':'Only saved distances enter the comparison. A dash means no playing carry is set.')+'</p>'+
 '<details class="bg-info"><summary>How the fit works</summary><p>The closest average or saved carry wins by absolute difference. This excludes roll, wind, lie and elevation. Results outside the measured range still show the nearest club. Latest tests use the most recent matching club label, with separate blocks kept apart. Other lofts and known alternate iron sets are excluded. The course planner always uses saved distances.</p></details></section>'
}
function axis(rows){
 if(rows.some(x=>num(x.lateral)))return {k:'lateral',label:'Carry side',unit:'yd',note:'Left and right are measured at carry.'}
 if(rows.some(x=>num(x.ld)))return {k:'ld',label:'Launch direction',unit:'°',note:'Start angles show launch direction. Finish side is unknown.'}
 if(rows.some(x=>num(x.ftp)))return {k:'ftp',label:'Face to path',unit:'°',note:'Face relative to swing path. Finish side is unknown.'}
 return {k:'shot',label:'Shot number',unit:'',note:'Directional data unavailable.'}
}
function chart(rows,selected){
 const {k,label,unit,note}=axis(rows),dots=rows.filter(p=>num(p[k])),values=dots.map(p=>p.carry),seq=k==='shot'
 const lim=Math.max(1,Math.ceil(Math.max(...dots.map(p=>Math.abs(p[k]))))),max=Math.max(...values),min=Math.min(...values)
 const top=Math.ceil((max+4)/5)*5,bot=Math.max(0,Math.floor((min-4)/5)*5),mx=n=>seq?34+246*(n-1)/Math.max(1,lim-1):157+123*n/lim,my=n=>14+121*(top-n)/(top-bot),tick=n=>val(n)
 const lines=[top,(top+bot)/2,bot].map(n=>'<path stroke="var(--line)" d="M34 '+my(n)+'H280"/><text x="27" y="'+(my(n)+4)+'" text-anchor="end">'+tick(n)+'</text>').join('')
 const inside=target>=bot&&target<=top
 const guide=inside?'<rect x="34" y="'+my(Math.min(top,target+5))+'" width="246" height="'+(my(Math.max(bot,target-5))-my(Math.min(top,target+5)))+'" fill="var(--accent)" opacity=".09"/><path stroke="var(--accent)" d="M34 '+my(target)+'H280" stroke-dasharray="4 3"/>':''
 return '<div class="bg-labels"><span>Carry · yd</span><span>'+target+' yd '+(inside?'target':target>top?'above plot':'below plot')+'</span></div><svg class="bg-plot" role="group" aria-label="Carry by '+label.toLowerCase()+'" viewBox="0 0 298 167">'+
 guide+lines+(seq?'':'<path d="M157 9V140" stroke="var(--muted)" stroke-dasharray="2 4"/><text x="157" y="155" text-anchor="middle">0</text>')+
 '<text x="34" y="155">'+(seq?'1':'−'+lim+unit)+'</text><text x="280" y="155" text-anchor="end">'+(seq?lim:'+'+lim+unit)+'</text>'+
 dots.slice().sort((a,b)=>Number(a===selected)-Number(b===selected)).map(p=>'<g tabindex="0" role="button" aria-label="Shot '+p.shot+', carry '+val(p.carry)+' yards" transform="translate('+mx(p[k])+','+my(p.carry)+')" onclick="bagShot('+p.idx+')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();bagShot('+p.idx+')}"><circle r="11" fill="transparent"/>'+(p===selected?'<circle r="9" stroke-width="1.5" stroke="var(--accent)" fill="none"/>':'')+'<circle r="5.6" fill="'+(p===selected?'var(--accent)':p.out?'var(--paper)':'var(--ink)')+'" stroke="'+(p.out?'var(--bad)':'var(--paper)')+'" stroke-width="1.8"/></g>').join('')+
 '</svg><span class="bg-x">'+label+(unit==='yd'?' · yd':'')+'</span><p class="bg-tip">'+note+(dots.length!==rows.length?' '+dots.length+'/'+rows.length+' paired readings.':'')+'</p>'
}
const numset=a=>'<div class="bg-numbers">'+a.map(([s,n])=>'<div><small>'+s+'</small><strong>'+n+'</strong></div>').join('')+'</div>'
function inspect(set){
 if(!set.raw.length||!set.valid)return '<p class="bg-note">'+(set.raw.length?'The stored shot rows do not reconcile with the published average. Only the summary is used here.':'Only a club summary was recorded for this set.')+'</p>'
 const rows=all?set.raw:set.good,chosen=rows.find(r=>r.idx===selected)||rows[0],idx=rows.indexOf(chosen),v=rows.map(r=>r.carry),short=v.filter(n=>n<target-5).length,long=v.filter(n=>n>target+5).length,avg=mean(v)
 const data=[['Carry',chosen.carry,' yd'],['Total',chosen.total,' yd'],['Carry side',chosen.lateral,' yd'],['Club speed',chosen.cs,' mph'],['Ball speed',chosen.bs,' mph'],['Smash',chosen.smash,'',2],['Launch',chosen.la,'°'],['Start angle',chosen.ld,'°'],['Path',chosen.path,'°'],['Face to path',chosen.ftp,'°'],['Spin'+(set.b.spin==='estimated'?' (est.)':''),chosen.spin,' rpm',0],['Apex',chosen.height,' ft']].filter(a=>num(a[1]))
 return '<div class="bg-headline"><h2>Shot pattern</h2><small>'+val(avg)+' yd avg.</small></div>'+
 (set.raw.length>set.good.length?seg(['Retained · '+set.good.length,'All · '+set.raw.length],all,'bagAll'):'')+
 chart(rows,chosen)+
 '<div class="bg-tags"><span>'+short+' short</span><b>'+ (v.length-short-long)+' within 5 yd</b><span>'+long+' long</span></div><p class="bg-tip">Compared with '+target+' yd on carry alone. '+(all?'Outlined dots mark held-out swings.':'Tap a dot or step through the shots.')+'</p>'+
 '<div class="card bg-shot"><div class="bg-step">'+btn('bagShot('+rows[(idx+rows.length-1)%rows.length].idx+')',ico('back',18),'','Previous shot')+
 '<div><b>Shot '+esc(chosen.shot)+'</b><small>'+offset(chosen.carry)+'</small></div>'+btn('bagShot('+rows[(idx+1)%rows.length].idx+')',ico('chevron',19),'','Next shot')+'</div>'+
 (chosen.out?'<p class="bg-note">Held out · '+esc(chosen.mishitReason||'Excluded in the source session')+'</p>':'')+
 '<div class="bg-data">'+data.map(([label,n,u,k=1])=>'<div><small>'+label+'</small><b>'+val(n,k)+u+'</b></div>').join('')+'</div></div>'
}
function second(){
 let v=clubs[pick]||clubs[0]
 if(!v)return '<section class="pane bg-pane"><h2>Club review</h2><p class="bg-note">No clubs on your carry list.</p></section>'
 let g=v.sets[group]||v.sets[0],r=v.meas,save=v.carry
 return '<section class="pane bg-pane"><div class="bg-heading"><div class="eyebrow">Club review · '+esc(v.loft)+'</div><h1>'+esc(v.club)+'</h1></div>'+
 '<div class="bg-filters"><select aria-label="Choose club" onchange="bagChoose(+this.value)">'+clubs.map(x=>option(x.index,x.club,pick)).join('')+'</select>'+(g?'<select aria-label="Choose set" onchange="bagGroup(+this.value)">'+v.sets.map((x,i)=>option(i,x.name,group)).join('')+'</select>':'')+'</div>'+
 numset([['Saved',val(save)],['Reference',val(r?.carry)],['This test',val(g?.c.carry)]])+
 (!g?'<p class="bg-note">Carry in yards. No range test available for this club.</p>':
 '<div class="bg-note">Carry in yards · '+g.c.n+' retained'+(g.c.held?' of '+(g.c.n+g.c.held):'')+'. '+(save?'<b>'+(Math.abs(g.c.carry-save)<.05?'Matches saved.':val(Math.abs(g.c.carry-save))+' yd '+(g.c.carry>save?'above':'below')+' saved.')+'</b>':'No playing carry set.')+'</div>'+
 inspect(g)+
 '<details class="bg-info"><summary>Compare sources</summary><p>'+(r?'<b>Bag reference · '+day(r.date)+(r.n?' · '+r.n+' shots':'')+'</b><br>'+esc(r.how):'No bag reference recorded.')+'</p><p><b>Selected test · '+esc(g.name)+'</b><br>'+esc(g.b.setup)+'</p><p>Normalization · '+esc(g.b.norm||'unknown')+'. Ball · '+esc(g.b.ball||'unknown')+'.</p><p>Distances vary with the setup, swing and conditions. Session comparisons are descriptive. The saved carry is unchanged.</p></details>')+
 '<div class="bg-actions">'+(save?btn('bagPlay('+pick+')',ico('flag',15)+' Plan shot','btn'):'')+btn("go('records')",'View records','btn alt')+'</div></section>'
}
window.bagBasis=i=>{if(!available[i])return;basis=i;dash();render(true)}
window.bagGroup=i=>{group=i;selected=-1;all=false;render(true)}
window.bagTarget=(n,drag=false,done=false)=>{
 target=Math.min(270,Math.max(65,drag||done?+n:target+n))
 dash()
 if(drag){const e=document.getElementById('bg-distance');e.textContent=target;e.closest('.bg-target').querySelector('.bg-nearest').innerHTML=lead();return}
 render(true)
}
window.bagPlay=i=>go('play',{club:clubs[i].club})
window.bagChoose=i=>{pick=i===-1?ranked()[0].index:i;group=0;all=false;selected=-1;render(true);jumpRight()}
window.bagShot=i=>{selected=i;render(true)}
window.bagAll=i=>{all=!!i;selected=-1;render(true)}
views.bag=arg=>{
 if(arg&&num(arg.target)){target=Math.max(65,Math.min(270,Math.round(arg.target)));if(available[0])basis=0;dash()}
 if(arg?.club){let v=clubs.find(c=>c.club===arg.club);if(v){pick=v.index;target=Math.round(v.carry||actual(v)||target);basis=v.carry?0:available[1]?1:0;group=0;selected=-1;all=false}}
 return first()+second()
}
document.head.insertAdjacentHTML('beforeend',`<style>
.bg-pane{min-width:0;font-variant-numeric:tabular-nums}.bg-pane .bg-heading{min-height:66px;padding-right:54px}.bg-heading h1{margin-top:4px}.bg-heading .eyebrow{line-height:1.3}
.bg-pane .seg button{font-size:14px;min-width:0}.bg-target{position:relative;isolation:isolate;overflow:hidden;background:var(--solid);color:var(--on);margin:11px 0;border-radius:19px;padding:17px 17px 0}
.bg-contour{position:absolute;pointer-events:none;z-index:-1;top:0;right:0;height:100%;width:82%;fill:none;stroke:currentColor;stroke-width:.5;opacity:.14}
.bg-ruler,.bg-step,.bg-tags,.bg-labels,.bg-headline{display:flex;align-items:center;justify-content:space-between;gap:6px}.bg-ruler label{text-align:center;font:18px var(--serif)}.bg-ruler label span{display:block;font:700 10px var(--sans);letter-spacing:.14em;text-transform:uppercase;margin-bottom:3px}.bg-ruler strong{font:400 46px/1.05 var(--serif);letter-spacing:-.065em}
.bg-ruler button,.bg-step button{display:grid;place-items:center;width:44px;height:44px;border:1px solid #ffffff5c;border-radius:50%;flex-shrink:0;color:inherit}
.bg-target input[type=range]{display:block;appearance:none;width:100%;cursor:pointer;margin:0;min-height:42px;background:transparent;color:inherit}
.bg-target input[type=range]::-webkit-slider-runnable-track{border-radius:2px;background:linear-gradient(var(--on),var(--on)) center/100% 1px no-repeat,repeating-linear-gradient(90deg,#f9f9ef69 0 1px,transparent 1px 6px);height:9px}
.bg-target input[type=range]::-webkit-slider-thumb{appearance:none;margin-top:-6px;height:21px;width:21px;border-radius:50%;border:4px solid var(--on);box-shadow:0 2px 8px #0006;background:#e8561c}.dark .bg-target input[type=range]::-webkit-slider-thumb{background:var(--accent)}
.bg-nearest{width:100%;color:inherit;border-top:1px solid #ffffff52;padding:0}
.bg-fit{display:flex;gap:8px;align-items:center;text-align:left;line-height:1.2;padding:12px 0}.bg-fit span,.bg-fit b,.bg-fit strong{display:block}.bg-fit span{font-size:12px;color:inherit;opacity:.83;margin-bottom:4px}.bg-fit b{font:22px/1.05 var(--serif)}.bg-fit strong{font-size:15px}.bg-fit>div:nth-child(2){margin-left:auto;text-align:right}.dark .bg-fit b,.dark .bg-ruler strong{color:var(--accent)}
.bg-note,.bg-tip,.bg-info p{color:var(--muted);font-size:14px;line-height:1.44;margin:9px 0}.bg-note b,.bg-info b{color:var(--ink)}
.bg-actions{display:flex;gap:8px;margin:14px 0 10px}.bg-actions .btn{flex:1;justify-content:center;gap:6px;padding:8px 5px;font-size:14px;line-height:1.2}
.bg-headline{margin:22px 0 10px}.bg-headline small,.bg-shot small,.bg-numbers small,.bg-list small,.bg-key{color:var(--muted);font:500 12px var(--sans)}
.bg-key,.bg-list button{display:grid;grid-template-columns:26% 14% 1fr 17%;align-items:center;width:100%;text-align:left;gap:0;min-height:45px;border-bottom:1px solid var(--line);font-size:14px;color:var(--ink)}
.bg-key{min-height:32px;font-size:12px;color:var(--muted)}.bg-key :last-child,.bg-list b{text-align:right}.bg-list b{font-size:14px}.bg-list button.bg-selected{color:var(--accent);font-weight:700}.bg-track{position:relative;height:6px;background:var(--sub);border-radius:6px}.bg-track i{display:block;height:100%;background:currentColor;border-radius:6px}.bg-track em{position:absolute;top:-6px;bottom:-6px;border-left:2px solid var(--accent)}.bg-key .bg-legend{color:var(--accent)}
.bg-info{border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:15px 0}.bg-info summary{padding:13px 0;cursor:pointer;font-weight:700;font-size:14px}.bg-info p{overflow-wrap:anywhere}
.bg-filters{display:grid;grid-template-columns:37% minmax(0,1fr);gap:5px;margin-bottom:14px}.bg-filters select{border-radius:10px;border:1px solid var(--line);background:var(--paper);padding:0 5px;min-width:0;max-width:100%;height:44px;font:600 14px var(--sans);color:var(--ink);text-overflow:ellipsis}
.bg-numbers{display:flex;align-items:center;background:var(--sub);padding:13px 0;border-radius:14px}.bg-numbers>div{text-align:center;flex:1;border-left:1px solid var(--line)}.bg-numbers>div:first-child{border:0}.bg-numbers strong{display:block;font:25px/1.15 var(--serif);letter-spacing:-.05em;margin-top:4px}
.bg-labels{font-size:12px;color:var(--muted);margin-top:15px}.bg-labels span:last-child{color:var(--accent)}
.bg-plot{display:block;width:100%;margin:4px auto 0;color:var(--ink);max-width:432px;overflow:visible}.bg-plot text{fill:var(--muted);font:11px var(--sans)}.bg-plot g{cursor:pointer}.bg-x{font-size:12px;margin:-7px 0 3px;display:block;text-align:center;font-weight:600}
.bg-tip{font-size:13px;margin:4px 0 12px}.bg-tags{background:var(--sub);border-radius:10px;font-size:13px;padding:12px 10px}.bg-tags b{color:var(--accent)}
.bg-step{margin-bottom:11px}.bg-step button{border-color:var(--line)}.bg-step div{text-align:center}.bg-step div>b{font:22px var(--serif)}.bg-shot small{display:block;margin-bottom:2px}.bg-data{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.bg-data>div{padding:8px 0;border-top:1px solid var(--line)}.bg-data b{font-size:15px}.bg-pane button{cursor:pointer}.bg-pane button:active{opacity:.72}
@media(min-width:950px){.bg-data{grid-template-columns:repeat(3,1fr)}}@media(max-width:359px){.bg-key,.bg-list button{grid-template-columns:29% 15% 1fr 18%}.bg-tags{font-size:12px}.bg-filters select{font-size:13px}.bg-actions .btn{font-size:13px}.bg-target{padding:12px 13px 0}.bg-heading h1{font-size:28px}}
@media(max-height:550px) and (max-width:679px){.bg-pane:first-child .bg-heading{min-height:55px}.bg-heading h1{font-size:27px}.bg-target{margin:7px 0;padding:10px 13px 0}.bg-ruler strong{font-size:38px}.bg-fit{padding:7px 0}.bg-pane>.bg-actions{margin-top:8px}.bg-note{font-size:13px;margin:7px 0}.bg-target input[type=range]{min-height:38px}.bg-pane .bg-headline{margin-top:15px}}
</style>`)
})();
