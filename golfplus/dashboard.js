// The only persistent store used here belongs to GOLF+. Never import into caddiehq_v1.
(() => {
  'use strict';
  if(window===top){location.replace('../?today=golfplus');return;}
  const integrated=window.frameElement?.id==='todayTour';
  const $=id=>document.getElementById(id), nav=document.querySelector('nav');
  const views={night:'Night Tour',weekly:'Links',stroke:'Stroke Lab'};
  const grips={press:'Forward press',conventional:'Conventional, no press',claw:'Claw, no press',mixed:'Mixed',unknown:'Unknown'};
  const key='caddie_golfplus_v1', frames=new Map(), smallStamp=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'});
  const fullStamp=new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'America/New_York'});
  let revoked=false, state, current='night', sequence=0, lastAttempt=0;
  const feedback=message=>$('status').textContent=message;
  function guard(ok){if(!ok)throw Error('Invalid GOLF+ data.');}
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
    if(integrated){manage();return;}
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
    // Same-origin display adapter. Only validated, grip-adjusted score data crosses the frame boundary.
    try{
      if(parent!==window && parent.location.origin===location.origin && parent.document.getElementById('todayTour')?.contentWindow===window)
        parent.receiveTour?.(state&&!revoked ? applyTags() : null);
    }catch{}
    $('loaded').hidden=$('grips').hidden=nav.hidden=!state;
    if(integrated){nav.hidden=true;$('resume').textContent='Return to GOLF+';}
    $('start').hidden=!!state;
    $('activation').hidden=!!state?.pair&&!revoked;
    $('heading').textContent=revoked?'Reconnect this device':state?'Rounds & grips':'Connect your rounds';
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
    store({snapshot:d,tags:state?.tags||[],pair:link.pair});
    for(const f of frames.values())render(f);
    describe();
  }
  // The publishable key only identifies the API. A paired device secret gates every read.
  const apiKey='sb_publishable_d5Jshv1Nakib7ROsgHVIVA_xHjp9QQV';
  const pendingKey=key+'_pending';
  async function rpc(name,body){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch('https://oqrfdhoyyogjmiqmjhnp.supabase.co/rest/v1/rpc/'+name,{
        method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal,
        headers:{apikey:apiKey,'Content-Type':'application/json'},body:JSON.stringify(body)
      });
      if(!response.ok)throw Error('Connection error');
      const value=await response.text();
      return value?JSON.parse(value):null;
    }finally{clearTimeout(timer);}
  }
  function activate(snapshot,pair){
    guard(Number.isSafeInteger(snapshot?.revision)&&snapshot.revision>0);
    revoked=false;
    accept(snapshot,{pair});
    localStorage.removeItem(pendingKey);
    $('pairCode').value='';
    lastAttempt=Date.now();
    feedback('Connected. Your rounds refresh automatically.');
    openView('night');
  }
  // Keep only our random device token during a claim. If its response is lost,
  // the next launch can complete the read without consuming a second code.
  async function recover(ticket){
    const pair=localStorage.getItem(pendingKey);
    if(!pair)return false;
    const d=await rpc('caddie_golfplus',{pair_code:pair});
    if(ticket!==sequence)return true;
    if(!d){localStorage.removeItem(pendingKey);return false;}
    activate(d,pair);return true;
  }
  $('activation').onsubmit=async e=>{
    e.preventDefault();
    const code=$('pairCode').value.replace(/[\s-]/g,'').toUpperCase();
    if(!/^[A-Z0-9]{16}$/.test(code)){feedback('Check your code. It should contain 16 letters or numbers.');return;}
    const ticket=++sequence;
    $('connect').disabled=$('pairCode').disabled=true;
    feedback('Connecting to your rounds…');
    try{
      if(await recover(ticket))return;
      const bytes=crypto.getRandomValues(new Uint8Array(32));
      const pair=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pair));
      const device_hash=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
      if(ticket!==sequence)return;
      localStorage.setItem(pendingKey,pair);
      const payload=await rpc('caddie_pair_device',{code,device_hash});
      if(ticket!==sequence)return;
      if(!payload){
        localStorage.removeItem(pendingKey);
        feedback('Invalid or expired code. Check the code or ask for a new one in ChatGPT.');
        return;
      }
      activate(payload,pair);
    }catch(err){
      if(ticket===sequence)feedback(err.name==='QuotaExceededError'?'There is no room to save rounds in this browser.':'Could not connect. Check your connection, then try again.');
    }finally{
      $('connect').disabled=$('pairCode').disabled=false;
    }
  };
  $('manage').onclick=manage;
  $('resume').onclick=()=>integrated?parent.tourReturn():openView(current);
  nav.onclick=e=>{const b=e.target.closest('button');if(b)openView(b.dataset.view);};
  window.addEventListener('message',e=>{
    if(e.origin===location.origin&&e.source===frames.get('weekly')?.contentWindow&&e.data?.type==='golfplus:round'&&state?.snapshot.rounds.some(r=>r.id===e.data.id))openView('night',e.data.id);
  });
  $('forget').onclick=async()=>{
    if(!confirm('Disconnect and remove GOLF+ rounds and grip edits from this device? Your other golf data will stay intact.'))return;
    ++sequence;
    const pair=state?.pair;
    localStorage.removeItem(key);localStorage.removeItem(pendingKey);
    state=null;
    for(const frame of frames.values())frame.remove();
    frames.clear();
    if(pair){try{await rpc('caddie_disconnect',{pair_code:pair});}catch{/* Local access is cleared offline too. */}}
    location.reload();
  };
  async function refresh(){
    if(!state?.pair||$('connect').disabled||$('refresh').disabled)return;
    lastAttempt=Date.now();
    const ticket=++sequence;
    $('refresh').disabled=true;
    feedback('Checking for updates…');
    try{
      const d=await rpc('caddie_golfplus',{pair_code:state.pair});
      if(ticket!==sequence)return;
      if(!d){revoked=true;describe();feedback('This device is disconnected. Enter a new code to resume updates.');$('stamp').textContent='Reconnect';return;}
      guard(Number.isSafeInteger(d.revision)&&d.revision>=state.snapshot.revision);
      revoked=false;
      if(d.revision>state.snapshot.revision)accept(d,state);
      feedback('Connected. Checked '+fullStamp.format(new Date())+' ET.');
      describe();
    }catch{
      if(ticket!==sequence)return;
      feedback('Could not refresh. Showing the last saved rounds. Try again when online.');
      $('stamp').textContent='Saved copy · '+smallStamp.format(new Date(state.snapshot.asOf));
    }finally{$('refresh').disabled=false;}
  }
  $('refresh').onclick=refresh;
  window.addEventListener('online',refresh);
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastAttempt>60000)refresh();});
  setInterval(()=>{if(!document.hidden&&Date.now()-lastAttempt>=300000)refresh();},300000);
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'null');
    if(saved){validate(saved.snapshot);state=saved;}
  }catch{feedback('Could not read the old copy. Connect your device again.');}
  describe();
  if(state?.pair){openView('night');refresh();}
  if(!state?.pair)recover(sequence).catch(()=>feedback('Reconnect when online to finish setup.'));
})();
