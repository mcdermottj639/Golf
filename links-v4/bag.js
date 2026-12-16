// Links gets a read-only carry list from the host on launch. Only the player's
// game-specific edits, club choices and mode are saved, never the host data.
(()=>{
'use strict';
const KEY='chqlinks:v4:bag';
const field=id=>document.getElementById(id);
const valid=v=>Number.isFinite(v)&&v>=1&&v<=450;
const norm=s=>typeof s==='string'?s.toLowerCase().replace(/[\s-]+/g,''):'';
const aliases=new Map(),names=new Map();
function register(id,name,...labels){
 names.set(id,name);
 for(const s of [id,name,...labels])aliases.set(norm(s),id);
}
register('Dr','Driver','1W');
register('Mini','Mini driver');
for(let i=1;i<=11;i++){
 if(i>=2)register(i+'W',i+' wood');
 if(i<=9){register(i+'i',i+' iron');register(i+'H',i+' hybrid')}
}
for(const [id,n] of Object.entries({PW:'Pitching',GW:'Gap',SW:'Sand',AW:'Approach',LW:'Lob'}))register(id,n+' wedge');
for(let i=40;i<=69;i++)register(i+'°',i+'° wedge',String(i),i+' wedge',i+' degree',i+' degree wedge');
function collect(input,source){
 const list=new Map(),duplicates=new Set();
 const stat=(v,lo,hi,otherwise)=>Number.isFinite(v)&&v>=lo&&v<=hi?v:otherwise;
 for(const c of Array.isArray(input)?input:[]){
  const id=aliases.get(norm(c?.id))||aliases.get(norm(c?.club));
  if(!id)continue;
  const measured=valid(c.measured)?c.measured:c.src==='measured'&&valid(c.carry)?c.carry:null;
  const playing=valid(c.playing)?c.playing:(valid(c.carry)&&c.src!=='measured'?c.carry:null);
  const carry=playing??measured;
  if(!carry)continue;
  if(list.has(id))duplicates.add(id);
  list.set(id,{id,name:names.get(id),source,playing,measured,
   cons:stat(c.cons,0,100,carry>180?14:8),side:stat(c.side,-100,100,0),
   sideSD:stat(c.sideSD,0,100,carry>180?13:7),roll:stat(c.roll,0,100,Math.round(carry*.08))});
 }
 for(const id of duplicates)list.delete(id);
 return list;
}
const active=collect(window.LinksLiveBag,'Playing');
// Compare needs three different clubs. A partial roster stays usable while
// missing slots are explicitly labeled as game examples.
const sample=collect(window.LinksDefaultBag,'Example');
const partial=active.size<3;
const rows=[...active.values()];
if(partial)for(const c of sample.values())if(!active.has(c.id))rows.push(c);
if(rows.length<3){
 const emergency=collect([{id:'Dr',carry:240},{id:'5W',carry:200},{id:'7i',carry:155},
  {id:'PW',carry:120},{id:'56°',carry:85}],'Example');
 for(const c of emergency.values())if(!rows.some(r=>r.id===c.id))rows.push(c);
}
const hasMeasured=rows.some(c=>c.measured!==null);
for(const c of collect([{id:'5W',carry:200},{id:'50°',carry:105},{id:'56°',carry:85},
 {id:'58°',carry:75},{id:'60°',carry:65}],'Example').values()){
 if(!rows.some(r=>r.id===c.id))rows.push({...c,extra:true});
}
const base=r=>r.playing??r.measured;
const manual=(v,src)=>({yd:Math.round(v*10)/10,src:src==='backup'?'backup':'edit'});
const empty=()=>({tm:false,edits:{},extras:[]});
function clean(obj){
 const p=empty();
 p.tm=hasMeasured&&obj?.tm===true;
 for(const r of rows){
  const item=obj?.edits?.[r.id];
  if(valid(item?.yd))p.edits[r.id]=manual(item.yd,item.src);
  if(r.extra&&Array.isArray(obj?.extras)&&obj.extras.includes(r.id))p.extras.push(r.id);
 }
 return p;
}
function read(){
 try{return clean(JSON.parse(localStorage.getItem(KEY)))}catch{return empty()}
}
let settings=read(),temporary=false;
function save(p){
 settings=clean(p);
 try{localStorage.setItem(KEY,JSON.stringify(settings));temporary=false}catch{temporary=true}
}
// Read only direct, unambiguous playing carries for known clubs. Never take
// meas.carry, total distance or a returned 3-wood as a Mini driver.
function fromBackup(json){
 const data=JSON.parse(json);
 if(!Array.isArray(data?.carries))throw Error();
 const found={},dupes=new Set();

 for(const item of data.carries){
  const id=aliases.get(norm(item?.club));
  if(!id||!valid(item.carry)||!rows.some(r=>r.id===id))continue;
  if(found[id])dupes.add(id);
  found[id]=manual(item.carry,'backup');
 }
 dupes.forEach(id=>delete found[id]);
 return found;
}
function clubs(p){
 return rows.filter(r=>!r.extra||p.extras.includes(r.id)).map(r=>{
  const edit=p.edits[r.id];
  const measured=p.tm&&r.measured!==null;
  const carry=measured?r.measured:edit?.yd??base(r);
  const source=measured?'Measured':edit?.src==='backup'?'Backup':edit?'Edited':r.playing===null?'Measured':r.source;
  return {id:r.id,name:r.name,carry,source,personal:true,extra:!!r.extra,
   cons:r.cons,side:r.side,sideSD:r.sideSD,roll:r.roll};
 }).sort((a,b)=>b.carry-a.carry);
}
function apply(game){
 game.bag=clubs(settings);
 // The engine's retry snapshot stores a copy of its selected club.
 if(game.lastShot?.club&&!game.lastShot.club.putter){
  game.lastShot.club=game.bag.find(c=>c.id===game.lastShot.club.id)??game.bag.at(-1);
 }
}
const css=`<style>
#inside .bag-tools{display:flex;gap:5px;margin-bottom:10px}
#inside .bag-tools button{flex:auto;min-height:43px;padding:6px;font-size:13px}
#inside .bag-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px;margin:9px 0}
#inside .bag-grid button{display:block;text-align:left;padding:8px 10px 9px;font-size:13px}
.bag-grid span{display:flex;align-items:baseline;justify-content:space-between;gap:3px}
.bag-grid strong{font:700 21px BC}
.bag-grid em{display:block;height:3px;border-radius:2px;margin:4px 0 5px;background:#83d9b6}
.bag-grid .selected em{background:var(--gold)}
.bag-grid small{font-weight:400;font-size:12px}
#inside .bag-entry{display:grid;grid-template-columns:1fr 79px;gap:8px;border-bottom:1px solid var(--line);padding-block:7px;align-items:center}
#inside .bag-entry label{font-weight:700;min-height:26px;gap:5px}
.bag-entry small{display:block;margin-top:2px;font-size:12px}
.bag-entry input[type=number]{width:100%;text-align:center;background:#071e19;border:1px solid #ffffff38;border-radius:10px;min-height:44px;user-select:text;-webkit-user-select:text}
.bag-entry input:disabled{opacity:.48}
.bag-save{position:sticky;bottom:0;background:#0d3029;padding:6px 0;display:flex;gap:6px}
#inside .bag-save button{margin:0;flex:1}
#inside .bag-save .gold{flex:2}
.bag-feedback{display:block;color:var(--gold);line-height:1.45}
</style>`;
function open(game,show,onApply){
 const p=clean(settings);
 function commit(id){
  save(p);apply(game);
  if(!game.s.club.putter&&!game.s.done)game.club(game.bag.some(c=>c.id===id)?id:game.bag.at(-1).id);
  onApply(temporary);
 }
 function picker(){
  const items=clubs(p),max=items[0].carry;
  show('My bag',css+`

  <div class="bag-tools">
   <button id="bagPlay" class="${p.tm?'':'selected'}" aria-pressed="${!p.tm}">Playing</button>
   ${hasMeasured?`<button id="bagTM" class="${p.tm?'selected':''}" aria-pressed="${p.tm}">Measured</button>`:''}
   <button id="bagEdit">Edit &amp; import</button>
  </div>
  <small>Carry in yards · ${game.s.lie==='green'?'stock':game.s.lie} · before weather</small>
  ${partial?'<p>Fewer than three carries available. Example clubs fill out the set.</p>':''}
  <div class="bag-grid">${items.map(c=>`<button data-pick="${c.id}" aria-label="${c.name} · ${Math.round(game.fullCarry(c))} yards · ${c.source}${c.extra?' · practice':''}" class="${c.id===game.s.club.id?'selected':''}">
   <span>${c.id==='Dr'?'Driver':c.id}<strong>${Math.round(game.fullCarry(c))}</strong></span>
   <em style="width:${Math.round(100*c.carry/max)}%"></em><small>${c.source}</small></button>`).join('')}</div>
  <small>${p.tm?'Measured carries where available. Other clubs keep their playing values.':'Playing carries with any saved game edits.'} Tap a club to select it. No distance boost.</small>
  ${temporary?'<p>Storage unavailable. Changes last while this page stays open.</p>':''}
  <details style="margin-top:12px"><summary>Carry sources</summary>
  <p>Links reads the Caddie HQ carry ladder when you open the game. A measured value fills a missing playing carry when available. Game edits only affect Links. Reset your edits to use the original distances again.</p>
  <p>Example clubs use generic yardages. Roll and dispersion are simulated.</p>
  ${items.map(c=>`<div class="row"><b>${c.id}</b><small>${c.source} · stock</small><b>${c.carry} yd</b></div>`).join('')}
  </details>`);
  field('bagPlay').onclick=()=>{p.tm=false;picker()};
  if(hasMeasured)field('bagTM').onclick=()=>{p.tm=true;picker()};
  field('bagEdit').onclick=edit;
  document.querySelectorAll('[data-pick]').forEach(btn=>btn.onclick=()=>commit(btn.dataset.pick));
 }
 function edit(){
  const draft=clean(p);
  const line=r=>`<div class="bag-entry"><div>
   <label for="${r.extra?'use':'yard'}${r.id}">${r.extra?`<input type="checkbox" id="use${r.id}" aria-label="Include ${r.name}" ${draft.extras.includes(r.id)?'checked':''}>`:''}${r.name}</label>
   <small id="src${r.id}"></small></div>
   <input id="yard${r.id}" type="number" inputmode="decimal" min="1" max="450" step="any" required aria-label="${r.name} carry in yards" value="${draft.edits[r.id]?.yd??base(r)}"></div>`;
  show('Playing carries',css+`
   <small>Stock carry in yards before roll. Only affects Links in this browser.</small>
   <div class="bag-tools" style="margin-top:12px"><button id="bagImport">Import Caddie HQ</button><button id="bagReset">Reset draft</button></div>
   <input id="bagFile" hidden type="file" accept=".json,application/json">
   <small class="bag-feedback" role="status" id="bagStatus">Choose an exported JSON backup to review matching carries. The file stays on this device.</small>
   <form id="bagForm">
   ${rows.filter(r=>!r.extra).map(line).join('')}
   ${rows.some(r=>r.extra)?'<h3>Practice clubs</h3><small>Checked clubs enter automatic selection. Change the example yardages to match your bag.</small>':''}
   ${rows.filter(r=>r.extra).map(line).join('')}
   <div class="bag-save"><button type="button" id="bagBack">Cancel</button><button class="gold" type="submit">Save &amp; play</button></div>
   </form>`);
  const input=r=>field('yard'+r.id),toggle=r=>field('use'+r.id);
  const status=field('bagStatus'),file=field('bagFile');
  function update(r){
   const v=draft.edits[r.id];
   input(r).disabled=r.extra&&!toggle(r).checked;
   field('src'+r.id).textContent=(v?v.src==='backup'?'Backup':'Edited':r.playing===null?'Measured':r.source)+
    (r.measured===null?'':' · Measured '+r.measured+' yd');
  }
  for(const r of rows){
   input(r).oninput=()=>{
    if(input(r).valueAsNumber===base(r))delete draft.edits[r.id];
    else draft.edits[r.id]=manual(input(r).valueAsNumber,'edit');
    update(r);
   };
   if(r.extra)toggle(r).onchange=()=>update(r);
   update(r);
  }
  field('bagBack').onclick=picker;
  field('bagReset').onclick=()=>{
   draft.edits={};
   for(const r of rows){input(r).value=base(r);if(r.extra)toggle(r).checked=false;update(r)}
   status.textContent='Draft reset to the original carries. Save to apply.';
  };
  field('bagImport').onclick=()=>file.click();
  file.onchange=async()=>{
   const chosen=file.files[0];if(!chosen)return;
   file.value='';
   try{
    const matched=fromBackup(await chosen.text());
    if(!file.isConnected)return;
    const count=Object.keys(matched).length;
    if(!count)throw Error();
    for(const r of rows)if(matched[r.id]){
     draft.edits[r.id]=matched[r.id];input(r).value=matched[r.id].yd;
     if(r.extra)toggle(r).checked=true;update(r);
    }
    status.textContent=count+' matching '+(count===1?'carry':'carries')+' loaded. Unmatched clubs unchanged. Review before saving.';
   }catch{status.textContent='No matching playing carries. Choose a Caddie HQ JSON backup.'}
  };
  field('bagForm').onsubmit=e=>{
   e.preventDefault();
   draft.extras=rows.filter(r=>r.extra&&toggle(r).checked).map(r=>r.id);
   for(const r of rows){
    if(input(r).disabled)continue;
    const v=input(r).valueAsNumber;
    if(!valid(v)){input(r).focus();return}
    if(v===base(r))delete draft.edits[r.id];
    else if(v!==draft.edits[r.id]?.yd)draft.edits[r.id]=manual(v,'edit');
   }
   Object.assign(p,draft,{tm:false});commit(game.s.club.id);
  };
 }
 picker();
}
window.Bag={apply,open};
})();
