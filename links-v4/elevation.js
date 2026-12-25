/* LAB · real ground for Play Links, from USGS 3DEP (public domain).
   data/links-elevation/<course>.json is built by lab/build-elevation.cjs.
   Default: display only. The header adds the real tee-to-green rise or fall.
   Flag chqlinks:flags.realGreens (off by default) swaps the seeded green tilt
   for the measured whole-green tilt. Nothing here writes golf records. */
(()=>{
 'use strict';
 const cache=new Map(),MAX_TILT=.04,MAX_DOME=.02,MAX_RMS_IN=6;
 const flags=()=>{try{return JSON.parse(localStorage.getItem('chqlinks:flags')||'{}')||{}}catch{return {}}};
 const on=()=>flags().realGreens===true;
 function set(v){
  try{const f=flags();if(v)f.realGreens=true;else delete f.realGreens;localStorage.setItem('chqlinks:flags',JSON.stringify(f));return true}
  catch{return false}
 }
 function load(id){
  if(!/^[a-z0-9_-]+$/i.test(id||''))return Promise.resolve(null);
  if(!cache.has(id))cache.set(id,fetch('../data/links-elevation/'+id+'.json')
   .then(r=>r.ok?r.json():null).then(d=>d&&d.schema===1&&d.id===id&&d.holes?d:null).catch(()=>null)
   .then(d=>{cache.set(id,d);return d}));
  return Promise.resolve(cache.get(id));
 }
 const ready=id=>cache.has(id)&&!(cache.get(id) instanceof Promise);
 const hole=(id,n)=>{const d=cache.get(id);return d&&!(d instanceof Promise)&&d.holes[n]||null};
 // Clamp a measured fit to a playable range. Reject loose fits and drawn greens.
 function tilt(e){
  const g=e&&e.green;
  if(!g||!g.mapped||!(g.rmsIn<=MAX_RMS_IN)||![g.bx,g.by,g.dome].every(Number.isFinite))return null;
  const m=Math.hypot(g.bx,g.by),k=m>MAX_TILT?MAX_TILT/m:1;
  return {bx:g.bx*k,by:g.by*k,dome:Math.max(-MAX_DOME,Math.min(MAX_DOME,g.dome)),real:true};
 }
 const twins=new WeakMap();let current=null;
 /* Called once per hole start, before the terrain is built. Returns the hole
    object the game should use. A measured green uses a stable twin of the hole,
    so the seeded hole and its cached terrain stay untouched. */
 function apply(game,late){
  const base=game.hole.seeded||game.hole,id=game.course.id;current=game;
  const pick=()=>{
   const s=on()?tilt(hole(id,base.n)):null;
   if(!s)return base;
   let t=twins.get(base);
   if(!t){t={...base,slope:s,seeded:base};twins.set(base,t)}
   return t;
  };
  if(!ready(id)){
   load(id).then(()=>{refresh();if(late&&pick()!==base)late()});
   game.hole=base;return base;
  }
  game.hole=pick();refresh();return game.hole;
 }
 const compass=d=>['N','NE','E','SE','S','SW','W','NW'][Math.round(d/45)%8];
 function label(e){
  if(!e||!Number.isFinite(e.change))return '';
  const ft=Math.round(e.change);
  return ft?'Real '+(ft>0?'↑':'↓')+Math.abs(ft)+' ft':'Real level';
 }
 function detail(e){
  if(!e)return '';
  const g=e.green,parts=[label(e)+' tee to green'];
  if(g&&g.mapped)parts.push('green falls '+compass(g.falls)+' '+g.tiltPct.toFixed(1)+'%');
  return parts.join(' · ')+' · USGS 3DEP';
 }
 // One extra header line under the score: the real rise or fall for this hole.
 // It is hole information, so it stays the same for every shot on the hole.
 function refresh(){
  const score=document.getElementById('score');
  if(!score||!current)return;
  let el=document.getElementById('realElev');
  const e=hole(current.course.id,(current.hole.seeded||current.hole).n),tag=label(e);
  if(!tag){if(el)el.hidden=true;return}
  if(!el){
   el=document.createElement('span');el.id='realElev';
   el.style.cssText='display:block;font-size:11px;letter-spacing:.2px;text-transform:uppercase;white-space:nowrap;color:#ffe9a8;margin-top:1px';
   score.after(el);
  }
  el.hidden=false;el.textContent=tag+' tee to green'+(current.hole.slope.real?' · real green tilt':'');el.title=detail(e);
 }
 window.LinksElevation=Object.freeze({current:()=>current,load,hole,apply,on,set,label,detail,tilt,refresh,
  status:id=>{const d=cache.get(id);return !cache.has(id)?'idle':d instanceof Promise?'loading':d?'ready':'none'}});
})();
