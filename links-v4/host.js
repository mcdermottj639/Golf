// Same-origin document loaded from Caddie HQ. A standalone visit opens the
// host so there is only one owner of pack validation, storage and downloads.
(()=>{
  'use strict';
  const host=window.frameElement?.linksHost;
  if(!host){location.replace('../?links');return}
  window.LinksHost=host;
  window.LinksLivePacks=host.courses;
  window.LinksLiveBag=host.bag();
  window.LinksEnsurePack=host.ensure;
  // Segments belong to the top-level viewport. Translate them into this
  // safe-area-padded frame without changing the player's Full / Book choice.
  const root=document.documentElement,outer=window.parent;
  const posture=outer.navigator.devicePosture,folded=outer.matchMedia('(device-posture: folded)');
  function hinge(){
    const segments=outer.viewport?.segments;
    let left,right;
    if(segments?.length===2){
      const [a,b]=Array.from(segments).sort((a,b)=>a.left-b.left);
      if(Math.abs(a.top-b.top)>1||a.right>b.left+1)return null; // stacked
      left=a.right;right=b.left;
    }else{
      // Match Overview's fallback on browsers without segment measurements.
      let mode;
      try{mode=localStorage.getItem('caddiehq:duo-mode')}catch{}
      if(innerHeight<600||innerWidth<=innerHeight||mode==='off'||mode==='seated')return null;
      if(mode!=='book'&&posture?.type!=='folded'&&!folded.matches)return null;
      left=right=outer.innerWidth/2;
    }
    const offset=window.frameElement.getBoundingClientRect().left;
    const mid=(left+right)/2-offset;
    left=Math.min(left-offset,mid-12);right=Math.max(right-offset,mid+12);
    return left>=300&&innerWidth-right>=300?{left,right,mid}:null;
  }
  function layout(){
    const gap=hinge();
    root.classList.toggle('spanned',!!gap);
    if(gap){
      root.style.setProperty('--fold-left',gap.left+'px');
      root.style.setProperty('--fold-right',gap.right+'px');
    }
    window.LinksHinge=gap;
  }
  // A posture notification can precede the new segment bounds and the frame
  // may keep the same size. Read them again on the next rendered frame.
  let pending;
  function changed(){
    if(pending)return;
    pending=requestAnimationFrame(()=>{
      pending=0;
      layout();
      window.dispatchEvent(new Event('linksgeometrychange'));
    });
  }
  window.addEventListener('resize',layout);
  const signals=[posture||folded,outer.matchMedia('(horizontal-viewport-segments: 2)')];
  for(const signal of signals)signal.addEventListener?.('change',changed);
  window.addEventListener('pagehide',event=>{
    if(!event.persisted)for(const signal of signals)signal.removeEventListener?.('change',changed);
  });
  layout();
  const sheet=document.getElementById('sheet');
  const notice=document.createElement('div');
  notice.id='loadStatus';notice.setAttribute('role','status');notice.hidden=true;
  sheet.prepend(notice);
  let sequence=0;
  function reset(){sequence++;notice.hidden=true}
  sheet.addEventListener('close',reset);
  // Any subsequent interaction in the picker cancels a pending transition.
  sheet.addEventListener('click',reset,true);
  sheet.addEventListener('change',reset,true);
  window.LinksLoad=(idx,done)=>{
    reset();
    if(LinksCourses.ready(idx))return done();
    const request=sequence;
    notice.textContent='Opening '+PACKS[idx].shortName+'…';notice.hidden=false;
    LinksCourses.ensure(idx).then(()=>{
      if(request!==sequence||!sheet.open)return;
      reset();done();
    },()=>{
      if(request!==sequence||!sheet.open)return;
      notice.textContent='Map unavailable. Reconnect and try again, or pick another course.';
    });
  };
})();
