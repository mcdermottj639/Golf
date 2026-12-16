/* Links reads the host's public course directory. The host owns verified downloads,
   offline packs, favorites and recent-course limits. No GPS, plans or rounds cross here. */
(()=>{
 'use strict';
 const packs=[],pending=new Map(),ids=new Set();
 const label=v=>typeof v==='string'?v.replace(/[<>]/g,'').trim():'';
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
 const kind=new Set(['green','fairway','bunker','tee','water','wood']);
 // Filter yardages by their source positions at the same time as the holes.
 // Missing maps must not change the physical number or yardage of the next hole.
 function card(c){
   if(!c||typeof c.id!=='string'||!/^[a-z0-9_-]+$/i.test(c.id)||!point(c.center)||
      !Array.isArray(c.holes)||!Array.isArray(c.tees)||c.coverage?.maps===0)return;
   const positions=[],holes=[],seen=new Set();
   c.holes.forEach((h,i)=>{
     if(!h||h.mapReady===false||!Number.isInteger(h.n)||h.n<1||!Number.isInteger(h.par)||h.par<1||seen.has(h.n))return;
     positions.push(i);seen.add(h.n);
     holes.push({n:h.n,par:h.par,si:h.si,physicalId:h.physicalId});
   });
   const tees=c.tees.filter(t=>t&&t.id&&Array.isArray(t.yards)&&t.yards.length===c.holes.length)
     .map(t=>({id:t.id,name:label(t.name)||label(t.id),yards:positions.map(i=>Number.isFinite(t.yards[i])?t.yards[i]:null)}));
   if(!holes.length||!tees.length)return;
   return {id:c.id,name:label(c.name)||c.id,shortName:label(c.shortName||c.name)||c.id,place:label(c.place),
     center:c.center.slice(),defaultTee:c.defaultTee,tees,holes};
 }
 function hydrate(p,c){
   if(c?.id!==p.id||!Array.isArray(c.holes)||!Array.isArray(c.features))return false;
   const byNumber=new Map(c.holes.map(h=>[h.n,h]));
   const nearby=v=>point(v)&&Math.abs(v[0]-p.center[0])<.06&&Math.abs(v[1]-p.center[1])<.08;
   const holes=[];
   for(const h of p.holes){
     const r=byNumber.get(h.n);
     if(!r||r.mapReady===false||r.physicalId!==h.physicalId||!Array.isArray(r.path)||
        r.path.length<2||!r.path.every(nearby))return false;
     holes.push({...h,path:r.path.map(v=>v.slice())});
   }
   // Commit only a complete, consistent set of paths. Retain the same pack
   // object for the engine's terrain cache, preview, notebook and tournament.
   const features=c.features.filter(f=>f&&kind.has(f.kind)&&Array.isArray(f.path)&&f.path.length>=3&&f.path.every(nearby))
     .map(f=>({kind:f.kind,path:f.path.map(v=>v.slice())}));
   Object.assign(p,{holes,features});
   return true;
 }
 for(const c of Array.isArray(window.LinksLivePacks)?window.LinksLivePacks:[]){
   const p=card(c);
   if(!p||ids.has(p.id))continue;
   ids.add(p.id);
   hydrate(p,c);
   packs.push(p);
 }
 const ready=i=>Number.isInteger(i)&&!!packs[i]?.features;
 function ensure(i){
   if(!Number.isInteger(i)||!packs[i])return Promise.reject(new Error('Unknown course'));
   if(ready(i))return Promise.resolve(packs[i]);
   if(!pending.has(i)){
     const p=packs[i];
     const task=Promise.resolve().then(async()=>{
       const c=await window.LinksEnsurePack?.(p.id);
       if(!hydrate(p,c))throw new Error('This course map is unavailable. Reconnect and try again.');
       return p;
     }).finally(()=>pending.delete(i));
     pending.set(i,task);
   }
   return pending.get(i);
 }
 window.PACKS=packs;
 window.LinksCourses=Object.freeze({ready,ensure});
})();
