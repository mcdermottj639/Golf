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
