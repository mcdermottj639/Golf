/* LAB · short-shot card for Play Links. Display only.
   Inside 60 yards and off the green it shows a low side view: the ball, a dashed
   line to the flag, the yards to the hole in large type, the lie, and the real
   rise or fall to the flag where USGS elevation covers the hole.
   It reads the game through LinksElevation.current() and watches the page for
   changes. It never changes a shot, a score or any stored value. */
(()=>{
 'use strict';
 const MAX_YDS=60,$=id=>document.getElementById(id);
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const pathLen=p=>{let n=0;for(let i=1;i<p.length;i++)n+=dist(p[i-1],p[i]);return n};
 /* Real ground height (ft) at a distance along the mapped route. The profile holds
    one sample every `step` yards from the tee, then one at the pin. */
 function heightAt(e,len,s){
  const p=e.profile,step=e.step||25,last=p.length-1;
  if(!Array.isArray(p)||last<1||!(len>0))return null;
  s=Math.max(0,Math.min(len,s));
  const i=Math.min(last-1,Math.floor(s/step)),a=i*step,b=i===last-1?len:(i+1)*step;
  if(!(b>a))return p[last];
  return p[i]+(p[i+1]-p[i])*Math.max(0,Math.min(1,(s-a)/(b-a)));
 }
 /* Feet the flag sits above (+) or below (−) the ground at the ball's distance.
    The ball may be off the centre line, so this is an estimate and is labelled so. */
 function rise(game){
  const E=window.LinksElevation;if(!E||!game)return null;
  const h=game.hole.seeded||game.hole,e=E.hole(game.course.id,h.n);
  if(!e||!Array.isArray(e.profile)||!Array.isArray(h.path))return null;
  const len=pathLen(h.path),z=heightAt(e,len,len-game.left());
  return Number.isFinite(z)&&Number.isFinite(e.pin)?e.pin-z:null;
 }
 function model(game){
  if(!game||!game.s||game.s.done||game.s.lie==='green')return null;
  const yds=game.left();
  if(!(yds>0)||yds>MAX_YDS)return null;
  const ft=rise(game),r=ft==null?null:Math.round(ft);
  let lie='';try{lie=game.lieName(game.s.ball,game.s.lie)||''}catch{}
  return {yds,big:yds<10?String(Math.max(1,Math.round(yds*3))):String(Math.round(yds)),unit:yds<10?'FT':'YDS',lie,
   rise:r,ground:r==null?'':r===0?'Real level':'Real '+(r>0?'↑':'↓')+Math.abs(r)+' ft'};
 }
 function art(m){
  // Low side view. Slope is drawn 1.5 px a foot, capped, so a steep bank stays inside the card.
  const k=m.rise==null?0:Math.max(-11,Math.min(11,m.rise*1.5)),by=45+k/2,fy=45-k/2;
  return '<svg viewBox="0 0 150 58" aria-hidden="true" style="display:block;width:100%;height:auto">'+
   '<path d="M0 '+(by+1.5).toFixed(1)+' L14 '+(by+1.5).toFixed(1)+' L134 '+(fy+1.5).toFixed(1)+' L150 '+(fy+1.5).toFixed(1)+' L150 58 L0 58Z" style="fill:#2f7d4f"/>'+
   '<line x1="17" y1="'+(by-2).toFixed(1)+'" x2="131" y2="'+(fy-1).toFixed(1)+'" style="stroke:#ffe9a8;stroke-width:1.6;stroke-dasharray:4 4;stroke-linecap:round"/>'+
   '<line x1="134" y1="'+(fy+1.5).toFixed(1)+'" x2="134" y2="'+(fy-25).toFixed(1)+'" style="stroke:#fff;stroke-width:1.4"/>'+
   '<path d="M134 '+(fy-25).toFixed(1)+' l-13 4.5 l13 4.5Z" style="fill:#e5484d"/>'+
   '<circle cx="14" cy="'+(by-1.6).toFixed(1)+'" r="3.1" style="fill:#fff"/></svg>';
 }
 let el=null,shown=null,queued=false;
 function build(){
  const host=$('recap');if(!host)return null;
  el=document.createElement('div');el.id='shotCard';el.hidden=true;el.setAttribute('role','status');
  el.style.cssText='box-sizing:border-box;width:150px;max-width:100%;padding:7px 9px 6px;border-radius:14px;border:1px solid #ffffff4a;background:#072722e8;color:#fff;line-height:1.1;pointer-events:none';
  host.prepend(el);return el;
 }
 const visible=n=>!!n&&!n.hidden&&getComputedStyle(n).display!=='none';
 // The game shows Flyover only while a full shot waits to be played, so it marks that state.
 function wanted(){
  const app=$('app'),ball=document.querySelector('#cameras [data-view="ball"]');
  if(!app||app.classList.contains('flying')||app.classList.contains('doneHole'))return false;
  if(!$('flyover')||$('flyover').hidden)return false;
  if(ball&&ball.getAttribute('aria-pressed')!=='true')return false;
  if(visible($('report'))||visible($('linksHome')))return false;
  return true;
 }
 function update(){
  queued=false;
  const game=window.LinksElevation?.current?.(),m=wanted()?model(game):null;
  if(!el&&!build())return;
  if(!m){if(!el.hidden)el.hidden=true;shown=null;return}
  const key=[m.big,m.unit,m.lie,m.ground].join('|');
  if(key!==shown){
   shown=key;
   const sub=[m.lie,m.ground].filter(Boolean).join(' · ');
   el.innerHTML='<div id="shotCardTop" style="display:flex;align-items:center;gap:6px"><b style="font:700 30px BC,system-ui,sans-serif;line-height:1;color:#ffe9a8">'+m.big+'</b>'+
    '<span style="font-size:11px;letter-spacing:.3px;font-weight:700;line-height:1.1">'+m.unit+' TO THE HOLE</span></div>'+art(m)+
    (sub?'<div id="shotCardSub" style="font-size:11px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>':'');
   if(sub)el.lastChild.textContent=sub;
   el.setAttribute('aria-label',m.big+' '+(m.unit==='FT'?'feet':'yards')+' to the hole'+(sub?'. '+sub:''));
   el.title=m.ground?'Ground along the hole\u2019s centre line at this distance · USGS 3DEP, 25-yd samples · estimate':'';
  }
  if(el.hidden)el.hidden=false;
 }
 const ask=()=>{if(!queued){queued=true;requestAnimationFrame(update)}};
 function watch(){
  if(!$('app')||!$('recap'))return;
  const mo=new MutationObserver(ask),attrs={attributes:true,attributeFilter:['hidden','class','aria-pressed','style']};
  for(const id of ['app','flyover','report','linksHome'])if($(id))mo.observe($(id),attrs);
  if($('cameras'))mo.observe($('cameras'),{...attrs,subtree:true});
  for(const id of ['toPin','score','realElev'])if($(id))mo.observe($(id),{childList:true,characterData:true,subtree:true});
  if($('score')?.parentNode)mo.observe($('score').parentNode,{childList:true});
  ask();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();
 window.LinksShotCard=Object.freeze({MAX_YDS,model,rise,heightAt,update,state:()=>({shown:!!el&&!el.hidden,key:shown})});
})();
