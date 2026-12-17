// Swap the two live Book panes in place. The game owns both canvas lifetimes,
// camera sizing, shot history and the Book / Full choice.
(() => {
  'use strict';
  const app=document.getElementById('app');
  const book=document.getElementById('book');
  const branding=app?.querySelector('#panel .branding');
  if(!branding||!book||document.getElementById('swapSides'))return;

  const wide=matchMedia('(min-width:595px)');
  const motion=matchMedia('(prefers-reduced-motion:no-preference)');
  const swap=document.createElement('button');
  swap.type='button';
  swap.id='swapSides';
  swap.setAttribute('aria-controls','stage panel');
  swap.setAttribute('aria-pressed','false');
  swap.setAttribute('aria-describedby','swapState');
  swap.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h17l-4-4M21 16H4l4 4"/></svg>Swap sides';

  const state=document.createElement('div');
  state.id='swapState';
  state.setAttribute('role','status');
  state.setAttribute('aria-atomic','true');
  branding.querySelector('#info').before(swap,state);

  function describe(flipped){
    swap.setAttribute('aria-pressed',String(flipped));
    swap.title=flipped?'Move the game to the left':'Move the game to the right';
    state.textContent=flipped?'Map and controls on the left. Game on the right.':
      'Game on the left. Map and controls on the right.';
  }

  // A map aim or a finger on the ball may own pointer capture even while
  // the game is idle. Never move a canvas out from under an active gesture.
  const held=new Set();
  function lock(){swap.disabled=book.disabled||held.size>0}
  function release(){held.clear();lock()}
  app.addEventListener('pointerdown',e=>{
    // A backgrounded webview can omit both pointerup and lost capture.
    if(e.isPrimary)held.clear();
    if(e.isPrimary&&e.target.matches('#field,#plan,#swing'))held.add(e.pointerId);
    lock();
  },true);
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(type,e=>{if(held.delete(e.pointerId))lock()},true);
  }
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
  new MutationObserver(lock).observe(book,{attributes:true,attributeFilter:['disabled']});
  lock();
  describe(false);

  swap.addEventListener('click',()=>{
    if(book.disabled||held.size||!wide.matches||!app.matches('.book:not(.look)'))return;
    const flipped=app.classList.toggle('twin-flipped');
    describe(flipped);
    // Treat the canvases as surfaces, not moving targets. Their bounds settle
    // immediately, so the next tap and the hinge both use the new positions.
    if(!motion.matches)return;
    for(const canvas of app.querySelectorAll('#field,#plan')){
      const right=flipped===(canvas.id==='field');
      canvas.animate?.([
        {opacity:.5,clipPath:right?'inset(0 10% 0 0 round 16px)':'inset(0 0 0 10% round 16px)'},
        {opacity:1,clipPath:'inset(0 0 0 0 round 0px)'}
      ],{duration:235,easing:'cubic-bezier(.18,.75,.24,1)'});
    }
  });
})();
