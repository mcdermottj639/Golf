// Links launcher. The host owns location, course access, game state and navigation.
(() => {
  'use strict';
  const paths = {
    back:'M19 12H5m7-7-7 7 7 7', arrow:'M5 12h14m-6-6 6 6-6 6',
    chevron:'M8 5l7 7-7 7', down:'M6 9l6 6 6-6', close:'M5 5l14 14M5 19 19 5',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    course:'M5 20V3l14 4-14 5m-3 8h6M12 17c12-1 10 5 0 4',
    play:'M6 4v16l13-8z',
    practice:'M4 3h10L6 7M4 3v13M2 16h5M3 20c10 3 19 0 19-4 0-2-2-4-5-4M13 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    trainer:'M5 21V3m14 18V3M5 6h14M5 12h14M5 18h14',
    career:'M6 3h12v5a6 6 0 0 1-12 0zM6 5H2c0 5 2 7 5 7m11-7h4c0 5-2 7-5 7m-5 2v6m-5 1h10',
    tour:'M2 10l20-7-8 19-3-9zM11 13 22 3',
    strategy:'M3 4v16h18M7 15l4-5 4 3 6-8m-5 0h5v5',
    notebook:'M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 0v18m4-13h4m-4 4h4',
    bag:'M5 9h13l-2 12H7zM8 9V4H4m9 5V2h4m0 7V6h4M7 14h10',
    weather:'M3 8h10a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3',
    lab:'M9 3h6m-5 0v7l-6 9a1.4 1.4 0 0 0 1 2h14a1.4 1.4 0 0 0 1-2l-6-9V3m-6 11h8',
    classic:'M8 7H5c-1 0-2 1-2 3L2 18c0 2 2 2 3 1l4-4h6l4 4c1 1 3 1 3-1l-1-8c0-2-1-3-2-3zM6 11h4m-2-2v4m8-1h.1m2-2h.1',
    guide:'M4 3c8 4 8 16 4 17-6 0-3-6 0-9l12-8m-6 0h6v6'
  };
  const icon = key => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
  const modes = [
    ['practice','Putting practice','Set your distance'],
    ['trainer','Putting ladder','9 putts · 10–20 ft'],
    ['career','Career','Tournaments & records'],
    ['tour','Flyover','Scout the hole'],
    ['strategy','Compare clubs'],['notebook','Notebook'],['bag','My bag'],
    ['weather','Conditions'],['lab','Swing Lab'],['classic','Classic Links']
  ];
  const mode = ([key,label,note]) => '<button type="button" data-action="'+key+'">'+icon(key)+
    '<span>'+label+(note?'<small>'+note+'</small>':'')+'</span>'+icon('chevron')+'</button>';

  // Original vector panorama. Decorative, independent of the selected course.
  function landscape(){
    const grove=(n,start,width,y,tone,scale)=>Array.from({length:n},(_,i)=>{
      const x=start+width*i/n, h=scale*(.5+.5*Math.sin(i*73)**2);
      return '<use href="#lhFir" fill="'+tone+'" transform="translate('+x+' '+(y+6*Math.sin(i*.26))+') scale('+h+')"/>';
    }).join('');
    const stripes=Array.from({length:12},(_,i)=>'<path d="M'+(250+68*i)+' 227l'+(276-51*i)+' -100h12l'+(51*i-247)+' 100Z" fill="#b7dc79" opacity=".24"/>').join('');
    return `<svg class="lhLandscape" viewBox="0 0 1000 230" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="lhSky" x2="0" y2="1"><stop stop-color="#549699"/><stop offset=".48" stop-color="#ffd492"/><stop offset="1" stop-color="#f8e8ae"/></linearGradient>
        <radialGradient id="lhSun"><stop stop-color="#fff7ca"/><stop offset="1" stop-color="#ffce83" stop-opacity="0"/></radialGradient>
        <linearGradient id="lhSlope" x2=".2" y2="1"><stop stop-color="#8abf63"/><stop offset="1" stop-color="#31845a"/></linearGradient>
        <linearGradient id="lhFade"><stop stop-color="#082821"/><stop offset=".42" stop-color="#082821" stop-opacity=".9"/><stop offset=".8" stop-color="#082821" stop-opacity="0"/></linearGradient>
        <path id="lhFir" d="M0-47-8-25-4-26-12-12-7-14-16 0H16L7-14 12-12 4-26 8-25Z"/>
        <clipPath id="lhFair"><path d="M610 126c205 0 261 18 176 38-79 18 131 26 158 61H305c76-50 242-43 301-55 120-25-62-22 4-44Z"/></clipPath>
      </defs>
      <path fill="url(#lhSky)" d="M0 0h1000v230H0z"/>
      <circle cx="675" cy="74" r="179" fill="url(#lhSun)"/><circle cx="675" cy="74" r="37" fill="#fff4bb"/>
      <g fill="#ffe8b1" opacity=".65"><path d="M387 48q46-7 99-1c36-12 61-2 109 4H387Z"/><path d="M729 57q55-8 89-5c27-10 46-4 79 4Z"/></g>
      <path fill="#618f81" d="M0 112 315 79l71 5 78-34 88 30 73-9 82 31 83-32 33 4 71-35 106 25v120H0Z"/>
      <path fill="#3d7769" d="M0 121 370 60l100 15 43 20 72-6 94 24 68-18 44 2 70-27 57 1 82-29v96H0Z"/>
      <path fill="#1d5b50" d="M0 130 427 91l167 26 156-5 155-28 95-6v92H0Z"/>
      ${grove(89,369,660,123,'#225f4e',.53)}
      <path fill="#3c7a46" d="M0 122Q390 81 650 129q203-23 350-8v109H0Z"/>
      <path fill="#549986" d="M420 134q113-7 240 3c-189 9 13 10-109 29l-247 34Z"/>
      <path stroke="#f3d49a" stroke-opacity=".75" d="M553 143h53m-120 11h95m-13-6h29"/>
      <path fill="#245c45" d="M1000 172c-173-24-246-26-253-42Q924 83 1000 109Z"/>
      ${grove(32,846,178,127,'#184e3a',1.25)}
      <g clip-path="url(#lhFair)"><path fill="url(#lhSlope)" d="M280 115h710v117H280z"/>${stripes}</g>
      <path fill="#458956" d="M450 230c49-46 254-66 346-61 91 6 139-46 204-28v89Z"/>
      <path fill="#efe3b4" d="M829 163c-23-3-30 5-21 8 14 6 35-6 62-3 19 1 20-9 4-10-21-1-29 8-45 5Z"/>
      <path fill="#a1c866" d="M599 198c41-26 105-24 195-24 62 0 109 10 93 22-16 12-293 24-288 2Z"/>
      <path fill="#356e42" d="M0 219q480-46 622-9 184 20 378-44v64H0Z"/>
      <path fill="#174737" d="M0 232v-31c328-32 562 27 710 22 210-7 209-50 290-45v54Z"/>
      <ellipse cx="750" cy="191" rx="9" ry="2" fill="#255c35"/>
      <path stroke="#fffce2" stroke-width="3" d="M750 191V83"/>
      <path fill="#f9462a" d="M751 83q13-4 25 1t27 2l-7 18q-9 3-23-2t-22-1Z"/>
      <path fill="none" stroke="#255548" stroke-width="2" stroke-linecap="round" d="M534 39q7-2 10 4 5-6 10-4m22-14q5-1 8 3 3-5 8-4"/>
      <path fill="url(#lhFade)" d="M0 0h1000v230H0z"/>
    </svg>`;
  }

  let active=null;
  function close(){
    if(!active)return;
    const {root,app,wasInert,prior}=active;
    active=null;root.remove();
    if(app)app.inert=wasInert;
    if(prior?.isConnected && prior!==document.body)prior.focus({preventScroll:true});
  }
  function open({courses,current,hole:previousHole,resume,launch,leave,classic}){
    close();
    const list=courses.filter(c=>Number.isInteger(c.index)&&Array.isArray(c.holes)&&c.holes.length);
    let chosen=list.find(c=>c.index===current)||null;
    const sorted=list.some(c=>Number.isFinite(c.miles));
    // LAB · "play my plan": how many holes of each course his standing round prep plan describes.
    // Read-only, through the host; a course with no plan, or no host, counts zero.
    const planned=new Map();
    for(const c of list){
      let k=0;try{k=Number(window.LinksHost?.planned?.(c.id,c.holes.map(h=>h.n)))||0}catch{}
      if(k>0)planned.set(c,Math.min(k,c.holes.length));
    }
    const planText=c=>{const k=planned.get(c);return !k?'':k>=c.holes.length?'Your plan':'Your plan · '+k+' of '+c.holes.length+' holes'};
    const distance=c=>Number.isFinite(c?.miles)?(c.miles<10?c.miles.toFixed(1):Math.round(c.miles))+' mi':'';
    const root=document.createElement('section'), app=document.getElementById('app');
    root.id='linksHome';root.tabIndex=-1;
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Links home');
    active={root,app,wasInert:app?.inert,prior:document.activeElement};
    if(app)app.inert=true;
    root.innerHTML=`<div class="lhPage">
      <div class="lhHero">${landscape()}
        <div class="lhNav"><button id="lhExit">${icon('back')} Caddie HQ</button><button id="lhResume">Back to hole ${icon('arrow')}</button></div>
        <h1>LINKS</h1><div class="lhMeta"></div>
      </div>
      <div class="lhInner">
        <div class="lhSelection">
          <button id="lhCourse" aria-expanded="false" aria-controls="lhPicker">${icon('course')}<span><small id="lhStatus"></small><b></b></span>${icon('down')}</button>
          <label class="lhHoleWrap"><span>Starting hole</span><select id="lhHole" aria-label="Starting hole"></select>${icon('down')}</label>
          <button id="lhPlay" data-action="play">Play hole ${icon('arrow')}</button>
          <div id="lhPlan" hidden></div>
          <div id="lhMessage" role="status"></div>
        </div>
        <div class="lhTip"><div><b>Draw for shots &amp; putts <em id="lhVersion"></em></b><span>Pull back for power. Sweep up through the ball.</span></div>
          <button data-action="guide">${icon('guide')}Draw guide</button></div>
        <h2>Game modes</h2>
        <div class="lhModes">${modes.slice(0,4).map(mode).join('')}</div>
        <div class="lhTools">${modes.slice(4).map(mode).join('')}</div>
        <div class="lhFoot">Full view opens first. Choose Book during play.</div>
      </div>
    </div>
    <div id="lhPicker" hidden>
      <div class="lhBrowse">
        <div class="lhPickerTitle"><button id="lhCancel" aria-label="Back to Links">${icon('back')}</button><h2>Choose a course</h2></div>
        <label class="lhSearchBox">${icon('search')}<input id="lhSearch" type="search" aria-label="Search courses" placeholder="Search courses" autocomplete="off" autocorrect="off" spellcheck="false"></label>
        <div id="lhSummary" role="status"></div>
        <button id="lhPlans" type="button" aria-pressed="false" hidden></button>
        <div id="lhResults"></div>
      </div>
    </div>`;
    const el=s=>root.querySelector(s), picker=el('#lhPicker'),search=el('#lhSearch'),results=el('#lhResults');
    const courseButton=el('#lhCourse'),hole=el('#lhHole'),message=el('#lhMessage');
    const count=list.reduce((sum,c)=>sum+c.holes.length,0);
    el('.lhMeta').textContent=list.length+(list.length===1?' course':' courses')+'  ·  '+count+(count===1?' hole':' holes');
    el('#lhVersion').textContent=document.documentElement.dataset.linksVersion||'';
    el('#lhResume').hidden=!resume;
    el('#lhResume').onclick=()=>launch('resume',current,null);
    el('#lhExit').onclick=leave;
    function sync(){
      root.dataset.current=chosen?String(chosen.index):'';
      const text=sorted?'Nearest first · Saved location':'All courses';
      el('#lhStatus').textContent=chosen&&distance(chosen)?(chosen===list[0]?'Nearest · ':'')+distance(chosen)+' from saved location':text;
      el('#lhCourse b').textContent=chosen?.name||'Choose a course';
      hole.replaceChildren();hole.disabled=!chosen;
      if(!chosen)hole.add(new Option('Pick course',''));
      else chosen.holes.forEach(h=>hole.add(new Option(h.n+' · Par '+h.par,String(h.n))));
      if(chosen && chosen.index===current && chosen.holes.some(h=>h.n===previousHole))hole.value=String(previousHole);
      const k=chosen?planned.get(chosen):0,plan=el('#lhPlan');
      plan.hidden=!k;
      plan.textContent=k?'Your round prep plan covers '+(k>=chosen.holes.length?'all '+k:k+' of '+chosen.holes.length)+' holes. It shows on each tee.':'';
      if(!list.length)message.textContent='No playable courses are available. Try Classic Links.';
    }
    let onlyPlans=false;
    const plans=el('#lhPlans');
    plans.onclick=()=>{onlyPlans=!onlyPlans;filter()};
    const normalize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
    function filter(){
      const q=normalize(search.value);
      // "Your plans" narrows the list to courses with a standing plan; the order never changes.
      const options=list.filter(c=>normalize(c.name).includes(q)&&(!onlyPlans||planned.has(c)));
      el('#lhSummary').textContent=(sorted?'Nearest first · Saved location':'All courses')+' · '+options.length;
      plans.hidden=!planned.size;plans.setAttribute('aria-pressed',String(onlyPlans));
      plans.textContent='Your plans · '+planned.size;
      results.replaceChildren();
      if(!options.length){
        const empty=document.createElement('p');empty.textContent=onlyPlans?'No planned course matches. Tap Your plans to see every course.':'No courses match. Try a shorter name.';results.append(empty);
      }
      for(const c of options){
        const button=document.createElement('button');
        button.dataset.course=c.id;button.dataset.index=String(c.index);
        if(Number.isFinite(c.miles))button.dataset.miles=String(c.miles);
        button.setAttribute('aria-pressed',String(c===chosen));
        button.innerHTML='<span><b></b><small></small></span><strong></strong>'+icon('chevron');
        button.querySelector('b').textContent=c.name;
        button.querySelector('small').textContent=c.holes.length+(c.holes.length===1?' hole':' holes');
        if(planned.has(c)){
          button.dataset.plan=String(planned.get(c));
          const tag=document.createElement('em');tag.textContent=planText(c);
          button.querySelector('small').append(' · ',tag);
        }
        button.querySelector('strong').textContent=distance(c);
        button.onclick=()=>{
          if(chosen!==c){chosen=c;sync()}
          message.textContent='';browse(false);
          const action=pending;pending=null;
          if(action)launch(action,c.index,Number(hole.value));
        };
        results.append(button);
      }
      results.scrollTop=0;
    }
    function browse(show){
      picker.hidden=!show;
      el('.lhPage').inert=show;
      courseButton.setAttribute('aria-expanded',String(show));
      if(show){
        search.value='';onlyPlans=false;filter();
        (matchMedia('(pointer:fine)').matches?search:el('#lhCancel')).focus({preventScroll:true});
      }else{
        courseButton.focus({preventScroll:true});
        courseButton.scrollIntoView({block:'nearest'});
      }
    }
    // A mode tapped before any course is chosen waits here, then starts as
    // soon as a course is picked. Cancelling the picker forgets it.
    let pending=null;
    const pickerTitle=el('.lhPickerTitle h2');
    function ask(action,label){
      pending=action;
      pickerTitle.textContent=label?'Choose a course for '+label:'Choose a course';
      browse(true);
    }
    courseButton.onclick=()=>ask(null);
    el('#lhCancel').onclick=()=>{pending=null;browse(false)};
    search.oninput=filter;
    root.querySelectorAll('[data-action]').forEach(button=>{
      button.onclick=()=>{
        const action=button.dataset.action;
        if(action==='classic'){classic();return}
        if(action==='guide'){launch(action);return}
        if(!chosen){
          const named=modes.find(m=>m[0]===action);
          ask(named?action:null,named?.[1]);return
        }
        launch(action,chosen.index,Number(hole.value));
      };
    });
    root.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Escape'){
        e.preventDefault();
        if(!picker.hidden){pending=null;browse(false)}
        else if(resume)el('#lhResume').click();
        else leave();
      }
    });
    root.addEventListener('keyup',e=>e.stopPropagation());
    sync();document.body.append(root);root.focus({preventScroll:true});
  }
  window.LinksHome=Object.freeze({open,close});
})();
