/* LAB · "play your plan" card for Play Links. Display only.
   On the tee of a hole whose course has a standing round prep plan, it shows the
   plan's call for that hole (his own club call first, where he has made one),
   whether the club in hand matches it, what it leaves and what to avoid.
   The text comes from Caddie HQ through LinksHost.plan(courseId, hole). The card
   never changes a shot, a club, a score or any stored value. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 // Plan prose marks emphasis with *asterisks*; the card shows plain text.
 const plain=t=>String(t||'').replace(/\*/g,'').replace(/\s+/g,' ').trim();
 const clip=(t,n)=>t.length>n?t.slice(0,n-1).replace(/[\s,;:.—-]+\S*$/,'')+'…':t;
 // A long warning keeps its first sentence: the card is read at a glance on the tee.
 const first=t=>t.length>45&&/^.{2,}?[.!?](?=\s)/.test(t)?t.match(/^.{2,}?[.!?](?=\s)/)[0]:t;
 const cache=new Map();
 function fetchPlan(id,n){
  const key=id+':'+n;
  if(!cache.has(key)){let p=null;try{p=window.LinksHost?.plan?.(id,n)||null}catch{}cache.set(key,p)}
  return cache.get(key);
 }
 /* What the card says for this game state, or null when there is nothing to show:
    no plan for the hole, the hole is under way or finished, or the ball starts on a green (putting practice). */
 function model(game,plan){
  if(!game||!game.s||game.s.done||game.s.strokes||game.s.lie==='green')return null;
  const h=game.hole.seeded||game.hole;
  if(plan===undefined)plan=fetchPlan(game.course.id,h.n);
  if(!plan)return null;
  const names=(plan.clubs||[]).map(plain).filter(Boolean),call=plain(plan.play);
  const lead=plan.yours&&names.length?names.join(' or '):call||names.join(' or ');
  if(!lead&&!plain(plan.avoid))return null;
  const ids=plan.ids||[],hand=game.s.club||{},inHand=plain(hand.club||hand.name||hand.id);
  const match=ids.length&&hand.id?ids.includes(hand.id):null;
  return {n:h.n,label:plan.yours&&names.length?'YOUR CALL':(plain(plan.playAs)||'Tee').toUpperCase(),lead:clip(lead,90),
   was:plan.yours&&call?clip(call,70):'',leaves:clip(plain(plan.leaves),70),avoid:clip(first(plain(plan.avoid)),80),
   match,hand:match==null?'':match?'In hand: '+inHand+' ✓':'In hand: '+inHand+' · not the plan club'};
 }
 let el=null,shown=null,queued=false;
 function build(){
  const host=$('recap');if(!host)return null;
  el=document.createElement('div');el.id='planCard';el.hidden=true;el.setAttribute('role','status');
  el.style.cssText='box-sizing:border-box;width:210px;max-width:100%;padding:8px 10px 7px;border-radius:14px;border:1px solid #ffffff4a;background:#072722e8;color:#fff;font-size:12px;line-height:1.25;pointer-events:none;overflow-wrap:anywhere';
  host.prepend(el);return el;
 }
 const visible=n=>!!n&&!n.hidden&&getComputedStyle(n).display!=='none';
 // Same "a full shot is waiting" signal the short-shot card uses: Flyover is on screen.
 function wanted(){
  const app=$('app');
  if(!app||app.classList.contains('flying')||app.classList.contains('doneHole'))return false;
  if(!$('flyover')||$('flyover').hidden)return false;
  if(visible($('report'))||visible($('linksHome')))return false;
  return true;
 }
 const row=(k,cls)=>'<div data-row="'+cls+'" style="margin-top:3px"><span style="font-size:11px;font-weight:700;letter-spacing:.3px;color:'+(cls==='avoid'?'#ffb4a8':'#9fe3c0')+'">'+k+'</span> <span></span></div>';
 function update(){
  queued=false;
  const game=window.LinksElevation?.current?.(),m=wanted()?model(game):null;
  if(!el&&!build())return;
  if(!m){if(!el.hidden)el.hidden=true;shown=null;return}
  const key=JSON.stringify(m);
  if(key!==shown){
   shown=key;
   el.innerHTML='<div style="font-size:11px;font-weight:700;letter-spacing:.4px;color:#ffe9a8">YOUR PLAN · HOLE '+m.n+'</div>'+
    row(m.label,'lead')+(m.was?row('PLAN','was'):'')+(m.hand?'<div data-row="hand" style="margin-top:3px;font-size:11px;color:'+(m.match?'#9fe3c0':'#ffe9a8')+'"></div>':'')+
    (m.leaves?row('LEAVES','leaves'):'')+(m.avoid?row('AVOID','avoid'):'');
   const put=(r,t)=>{const n=el.querySelector('[data-row="'+r+'"]');if(n)(n.lastElementChild||n).textContent=t};
   put('lead',m.lead);put('was',m.was);put('hand',m.hand);put('leaves',m.leaves);put('avoid',m.avoid);
   el.setAttribute('aria-label','Your plan for hole '+m.n+'. '+m.label+': '+m.lead+(m.avoid?'. Avoid: '+m.avoid:''));
  }
  if(el.hidden)el.hidden=false;
 }
 const ask=()=>{if(!queued){queued=true;requestAnimationFrame(update)}};
 function watch(){
  if(!$('app')||!$('recap'))return;
  const mo=new MutationObserver(ask),attrs={attributes:true,attributeFilter:['hidden','class','aria-pressed','style']};
  for(const id of ['app','flyover','report','linksHome'])if($(id))mo.observe($(id),attrs);
  for(const id of ['toPin','score','holeNo','place','realElev','clubs','club'])if($(id))mo.observe($(id),{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['class','aria-pressed','aria-checked']});
  ask();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();
 window.LinksPlanCard=Object.freeze({model,plain,update,forget:()=>cache.clear(),state:()=>({shown:!!el&&!el.hidden,key:shown})});
})();
