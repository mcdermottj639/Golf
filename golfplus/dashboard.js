// The only persistent store used here belongs to GOLF+. Never import into caddiehq_v1.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), nav=document.querySelector('nav');
  const views={night:'Night Tour',weekly:'Links',stroke:'Stroke Lab'};
  const grips={press:'Forward press',conventional:'Conventional, no press',claw:'Claw, no press',mixed:'Mixed',unknown:'Unknown'};
  const key='caddie_golfplus_v1', frames=new Map(), smallStamp=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'});
  const fullStamp=new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'America/New_York'});
  let state, current='night', sequence=0, lastAttempt=0;
  const feedback=message=>$('status').textContent=message;
  function guard(ok){if(!ok)throw Error('Invalid GOLF+ file.');}
  const idOK=id=>typeof id==='string'&&/^[a-z0-9_./:-]{1,180}$/i.test(id);
  const finite=v=>v==null||Number.isFinite(v);
  const line=s=>typeof s==='string'&&s.trim()&&s.length<=180;
  function validate(data){
    guard(data?.version===1&&Number.isFinite(Date.parse(data.asOf))&&Array.isArray(data.rounds)&&data.rounds.length&&Array.isArray(data.events));
    const ids=new Map(), events=new Set();
    for(const r of data.rounds){
      guard(idOK(r.id)&&!ids.has(r.id)&&line(r.name)&&Number.isFinite(Date.parse(r.playedAt))&&Object.hasOwn(grips,r.grip)&&Array.isArray(r.putts)&&r.putts.length);
      const holes=new Map();
      for(const p of r.putts){
        guard(Number.isInteger(p.hole)&&p.hole>=1&&p.hole<=18&&Number.isInteger(p.putt)&&p.putt>=1&&typeof p.made==='boolean'&&Number.isFinite(p.start)&&p.start>=0&&finite(p.sg)&&finite(p.leave)&&finite(p.roll));
        guard((p.roll??0)>=0&&(p.leave??0)>=0&&(!p.made||!p.leave));
        const prev=holes.get(p.hole);
        guard((prev?.putt||0)+1===p.putt&&!prev?.made);
        holes.set(p.hole,p);
      }
      guard(holes.size===18&&[...holes.values()].every(p=>p.made));
      ids.set(r.id,r.putts.length);
    }
    for(const e of data.events){
      guard(idOK(e.id)&&!events.has(e.id)&&line(e.course)&&['weekly','daily'].includes(e.kind)&&Number.isFinite(Date.parse(e.asOf))&&Array.isArray(e.rounds)&&e.rounds.length>0);
      events.add(e.id);
      guard([e.entries,e.finishers,e.field,e.top10,e.score].every(finite));
      const seen=new Set();
      for(const r of e.rounds){
        guard(ids.has(r.id)&&!seen.has(r.id)&&r.score===ids.get(r.id)-36&&finite(r.field)&&finite(r.top10));
        seen.add(r.id);
        for(const h of [r.fieldHoles,r.top10Holes])guard(h==null||(Array.isArray(h)&&h.length===18&&h.every(finite)));
      }
      guard(e.score==null||e.score===e.rounds.reduce((s,r)=>s+r.score,0));
    }
    return data;
  }
  function store(next){
    localStorage.setItem(key,JSON.stringify(next));
    state=next;
  }
  function applyTags(){
    const d=state.snapshot,tags=new Map(state.tags);
    return {...d,rounds:d.rounds.map(r=>({...r,grip:tags.get(r.id)||r.grip}))};
  }
  function render(frame,roundId){
    if(!state)return;
    const win=frame.contentWindow;
    if(win?.renderGolf)win.renderGolf(applyTags(),roundId);
  }
  function openView(view,roundId){
    if(!Object.hasOwn(views,view)||!state)return;
    current=view;
    $('setup').hidden=true;
    nav.hidden=false;
    for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.view===view));
    for(const [k,el] of frames)el.hidden=k!==view;
    if(frames.has(view)){
      if(roundId)render(frames.get(view),roundId);
      return;
    }
    const f=document.createElement('iframe');
    f.title=views[view];
    f.onload=()=>{
      if(!f.contentWindow?.renderGolf){
        f.remove();frames.delete(view);manage();feedback('This view could not load. Reopen Caddie HQ online and try again.');return;
      }
      render(f,roundId);
    };
    f.src='./'+view+'.html';
    frames.set(view,f);
    document.querySelector('main').append(f);
  }
  function manage(){
    for(const f of frames.values())f.hidden=true;
    $('setup').hidden=false;
    $('setup').scrollTop=0;
    for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed','false');
    $('resume').textContent='Back to '+views[current];
    describe();
  }
  function describe(){
    $('loaded').hidden=$('grips').hidden=nav.hidden=!state;
    $('start').hidden=!!state;
    $('choose').className=state?'soft':'primary';
    $('choose').textContent=state?'Import updated GOLF+ file':'Choose GOLF+ file';
    $('heading').textContent=state?'Rounds & grips':'Your putting dashboard';
    if(!state){$('stamp').textContent='GOLF+ Putting';return;}
    const d=state.snapshot;
    $('stamp').textContent=smallStamp.format(new Date(d.asOf))+' · '+d.rounds.length+' rounds';
    $('updated').textContent='Data through '+fullStamp.format(new Date(d.asOf))+' ET. '+(state.pair?'Checks for updates when opened.':'Saved on this device.');
    $('refresh').hidden=!state.pair;
    $('stats').replaceChildren();
    for(const [title,n] of [['Events',d.events.length],['Rounds',d.rounds.length],['Putts',d.rounds.reduce((s,r)=>s+r.putts.length,0)]]){
      const block=document.createElement('div'),v=document.createElement('b'),l=document.createElement('small');
      v.textContent=n;l.textContent=title;block.append(v,l);$('stats').append(block);
    }
    $('tags').replaceChildren();
    const tags=new Map(state.tags);
    for(const r of [...d.rounds].sort((a,b)=>Date.parse(b.playedAt)-Date.parse(a.playedAt))){
      const label=document.createElement('label'),title=document.createElement('span'),stamp=document.createElement('small'),input=document.createElement('select');
      label.className='line';title.textContent=r.name;stamp.textContent=fullStamp.format(new Date(r.playedAt))+' ET';title.append(stamp);
      const original=document.createElement('small');original.textContent=grips[r.grip];title.append(original);
      input.add(new Option('As recorded',''));
      for(const [id,name] of Object.entries(grips))input.add(new Option(id==='conventional'?'No press':id==='claw'?'Claw':name,id));
      input.value=tags.get(r.id)||'';
      input.onchange=()=>{
        const prev=tags.get(r.id);
        input.value?tags.set(r.id,input.value):tags.delete(r.id);
        try{store({...state,tags:[...tags]});feedback('Grip saved on this device.');}
        catch{prev?tags.set(r.id,prev):tags.delete(r.id);input.value=prev||'';feedback('Storage full. The grip change was not saved.');return;}
        if(frames.has('stroke'))render(frames.get('stroke'));
      };
      label.append(title,input);$('tags').append(label);
    }
  }
  function accept(d,link){
    validate(d);
    if(state){
      const old=state.snapshot,ids=new Set(d.rounds.map(r=>r.id)),events=new Set(d.events.map(e=>e.id));
      guard(Date.parse(d.asOf)>=Date.parse(old.asOf)&&old.rounds.every(r=>ids.has(r.id))&&old.events.every(e=>events.has(e.id)));
    }
    store({snapshot:d,tags:state?.tags||[],pair:link?.pair,publicKey:link?.publicKey});
    for(const f of frames.values())render(f);
    describe();
  }
  $('file').onchange=async event=>{
    const f=event.target.files[0];event.target.value='';
    if(!f)return;
    const ticket=++sequence;
    try{
      guard(f.size<5000000);
      const d=JSON.parse(await f.text());
      if(ticket!==sequence)return;
      const connect=d.format==='caddie-golfplus-1';
      if(connect)guard(/^[\w-]{43}$/.test(d.pair)&&/^sb_publishable_[\w-]+$/.test(d.publicKey));
      accept(connect?d.snapshot:d,connect?d:undefined);
      feedback('File saved on this device.');openView('night');refresh();
    }catch(err){feedback(err.name==='QuotaExceededError'?'Browser storage is full. Your previous data is safe.':'This file is invalid, incomplete or older than your saved rounds. Choose the latest GOLF+ JSON file.');}
  };
  $('choose').onclick=()=>$('file').click();
  $('manage').onclick=manage;
  $('resume').onclick=()=>openView(current);
  nav.onclick=e=>{const b=e.target.closest('button');if(b)openView(b.dataset.view);};
  window.addEventListener('message',e=>{
    if(e.origin===location.origin&&e.source===frames.get('weekly')?.contentWindow&&e.data?.type==='golfplus:round'&&state?.snapshot.rounds.some(r=>r.id===e.data.id))openView('night',e.data.id);
  });
  $('forget').onclick=()=>{
    if(!confirm('Remove the GOLF+ copy, connection and grip edits from this browser? Your other golf data will stay intact.'))return;
    ++sequence;localStorage.removeItem(key);location.reload();
  };
  // Only the pairing file can enable online reads. No uploads, access tokens in URLs or third-party scripts.
  async function refresh(){
    if(!state?.pair)return;
    lastAttempt=Date.now();
    const ticket=++sequence,controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12500);
    feedback('Checking for updates…');
    try{
      const response=await fetch('https://oqrfdhoyyogjmiqmjhnp.supabase.co/rest/v1/rpc/caddie_golfplus',{
        method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal,
        headers:{apikey:state.publicKey,'Content-Type':'application/json'},body:JSON.stringify({pair_code:state.pair})
      });
      if(!response.ok)throw Error();
      const d=await response.json();
      if(ticket!==sequence)return;
      guard(Number.isSafeInteger(d?.revision)&&d.revision>=state.snapshot.revision);
      if(d.revision>state.snapshot.revision)accept(d,state);
      feedback('Connected. Checked '+fullStamp.format(new Date())+' ET.');
      describe();
    }catch{
      if(ticket!==sequence)return;
      feedback('Could not refresh. Showing the last saved rounds. Check the connection or import a newer file.');
      $('stamp').textContent='Saved copy · '+smallStamp.format(new Date(state.snapshot.asOf));
    }finally{clearTimeout(timer);}
  }
  $('refresh').onclick=refresh;
  window.addEventListener('online',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastAttempt>300000)refresh();});
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'null');
    if(saved){validate(saved.snapshot);state=saved;}
  }catch{feedback('Could not open saved data. Import the latest file to restore this dashboard.');}
  describe();
  if(state){openView('night');refresh();}
})();
