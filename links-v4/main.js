(()=>{
'use strict';
const $=s=>document.getElementById(s), $$=q=>Array.from(document.querySelectorAll(q)),M=Math, R=M.round,pi=M.PI,now=()=>performance.now(),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const icons={
 air:'M2 12l20-8-8 18-3-8zM11 14L22 4',pen:'M5 17l-1 4 4-1L21 7l-4-4zM14 6l4 4M3 5h7M3 10h3',
 chart:'M3 4v17h18M7 15l4-5 4 3 6-8M16 5h5v5',
 pause:'M8 5v14m8-14v14',replay:'M3 10a9 9 0 1 1 2 8M3 4v6h6M10 8l6 4-6 4z',flow:'M2 6q5-4 10 0t10 0M2 12q5-4 10 0t10 0M2 18q5-4 10 0t10 0',cup:'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3a6 6 0 0 0 5 6M17 5h4a6 6 0 0 1-5 6M12 14v6m-4 1h8',
 expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',shrink:'M9 3v6H3M15 3v6h6M21 15h-6v6M3 15h6v6',
 chev:'M5 9l7 7 7-7',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',x:'M5 5l14 14M19 5L5 19',scope:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
 flag:'M6 22V3c5-4 8 4 14 0v10c-6 4-9-4-14 0M3 22h6',ball:'M19 9a7 7 0 1 1-14 0 7 7 0 0 1 14 0M9 10h.1m3 2h.1m3-3h.1M8 18l4 2 4-2M12 20v2',
 map:'M2 5l7-3 7 3 6-3v17l-6 3-7-3-7 3Zm7-3v17m7-14v17',
 tempo:'M2 12h5l3-9 4 18 3-9h5',book:'M3 4h18v16H3zM14 4v16',strike:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',pace:'M4 19L19 4M7 4h12v12',trace:'M3 4c14 3 18 17 10 17S6 7 21 3m-5-.3 5 .3-.5 5',dial:'M3 17a10 10 0 1 1 18 0M12 15l6-6M10 17a2 2 0 1 1 4 0 2 2 0 1 1-4 0',
 lab:'M2 6h6m5 0h9M2 18h11m5 0h4M13 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0m5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
 wind:'M12 2l8 19-8-5-8 5z',elev:'M2 18l7-12 5 8 3-5 5 9zM6 12l3-1 3 1',
 undo:'M3 11a9 9 0 1 1 2 7M3 4v7h7',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 2.9c-1 .5-1 1.4-1 2.1m0 3h.05',
 less:'M5 12h14',more:'M5 12h14M12 5v14',crest:'M4 3q8-3 16 0v10q0 6-8 9-8-3-8-9zM10 17V6l6 2.6-6 2.6',
 aim:'M2 15h4l5-5 4 4 6-8m-5 0h5v5',
 play:'M6 3l14 9-14 9z'
};
const svg=id=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(id==='wind'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>',icon=id=>'<i>'+svg(id)+'</i>';
$$('[data-i]').forEach(e=>e.innerHTML=svg(e.dataset.i));
const styles={
 tempo:['Tempo','Hold for power, lift in gold and tap in gold on the return. Early starts left, late starts right.'],
 trace:['Draw','Pull for power. Swing up-right to draw, up-left to fade. Take it back the opposite way for more bend. Flick down for spin.'],
 dial:['Shape dial','Pick your shape and power. Start the dial, then tap at center.'],
 strike:['Strike','Hold the button. Slide your thumb to steer the white dot into the gold circle until the ring closes. Release early to cancel.']
};
const puttStyles={
 tempo:['Tempo','Hold, lift in gold and tap in gold. The first mark sets pace, the second controls your start line.'],
 trace:['Draw','Draw back from the ball to set pace, then through it to choose your starting direction.'],
 pace:['Line & pace','Tap the green to aim. Set pace with the + and − buttons or tap Pace for a slider. Watch the predicted roll before you putt.']
};
const params=new URLSearchParams(location.search);
// The in-game arrow steps back to Links home; the home screen's own button
// leaves for Caddie HQ. Mid-shot the home cannot open, so leave directly.
$('exitHQ').onclick=()=>{home();if(!onHome)LinksHost.leave()};
$('exitHQ').title='Back to Links home';$('exitHQ').setAttribute('aria-label','Back to Links home');
let game,world,planWorld,view='ball',cam,L,mapLens,mode=Object.hasOwn(styles,params.get('swing'))?params.get('swing'):'trace',power=1,high=params.has('high'),phase='idle',frameId=0,token=0,reportTimer,toastTimer,light=false,practice=false,sound=true,ea=null,drag=null,auto=null,hist=[],trial=null,compass=0;
let demoStyle,demonstrating=false,puttMode=Object.hasOwn(puttStyles,params.get('putt'))?params.get('putt'):'trace',book=params.has('book');
let drillFeet=cl(R(Number(params.get('feet'))||15),5,45),drillSide=0;
let peak=0,lastAngle=Club.addr,lastLoad=0,steering=null,pace=1,greenDrill=false;
const control=()=>put()?puttMode:mode,choices=()=>put()?puttStyles:styles;
let look=false,clip=null,film=null;
let track=Object.hasOwn(Cinema.modes,params.get('camera'))?params.get('camera'):'director';
const trackButtons=$$('[data-track]');
let lastAmbient=-1,ambience=false;
function audioReady(){if(sound)ea=CourseSound.unlock()}
document.addEventListener('pointerdown',audioReady,true);
document.addEventListener('keydown',audioReady,true);
function training(){
 Trainer.open({game,show,puttMode,begin:(feet,side,m)=>{
   Career.leave();modal.close();drillFeet=feet;drillSide=side;puttMode=m;
   start(packIndex,hole,false,true,true)
 }})
}
function setPlan({clubId,power:pwr,aim,shape,traj}){
 if(!game.club(clubId))return;
 if(Number.isFinite(shape))game.s.shape=shape;
 if(Number.isFinite(traj))game.s.traj=traj;
 game.aim(aim);power=cl(pwr,.15,1.1);modal.close();
 if(look)setLook(false);
 go('ball',true);
 if(mode==='trace')$('hint').textContent='Line set · Draw sets your power and shape';
 else report(clubId+' · '+R(power*100)+'%',R(shot().carryW)+' yd carry',1850)
}
function strategy(plan){
 if(put()||game.s.done||busy())return;
 Strategy.open({game,show,power:plan?.power??power,mode,aim:plan?.aim,clubId:plan?.clubId,
   apply:(clubId,power,aim)=>setPlan({clubId,power,aim})})
}
function notebook(){
 Notebook.open({game,show,power,mode,apply:setPlan,visit:(idx,n)=>{
  Career.leave();modal.close();start(idx,n);notebook()
 }})
}
function tour(){
 if(busy()||put()||game.s.done)return;
 modal.close();clear();cancelFrames();drag=null;
 phase='tour';
 Tour.open({game,world,shot:shot(),mode,reduced,icon,onExit:(action,plan)=>{
   phase='idle';cam=targetCam();
   if(action==='apply'&&plan){setPlan(plan);return}
   ui();draw();if(action==='compare')strategy(plan)
 }})
}
$('flyover').onclick=tour;
let ambientId=0;
function ambient(ts){
 if(document.hidden)return;
 if(!onHome&&game&&phase==='idle'&&!drag&&!modal.open&&view==='ball'&&(put()?Green.getMode()==='flow':Weather.active(game)||game.s.wind.mph>0)){
   if(ts-lastAmbient>=(put()?42:65)){lastAmbient=ts;draw({ambient:true,time:ts})}
 }
 ambientId=requestAnimationFrame(ambient)
}
function resumeAmbient(){
 cancelAnimationFrame(ambientId);
 if(!document.hidden&&!reduced)ambientId=requestAnimationFrame(ambient)
}
document.addEventListener('visibilitychange',resumeAmbient);
function career(){
 Career.open({game,show,begin:(idx,h)=>{modal.close();start(idx,h)}})
}
function weather(){
 Weather.open(game,show,()=>{CourseSound.scene(game);cam=targetCam();ui();draw()})
}
$('wind').onclick=weather;
$('readMode').onclick=()=>{
 const modes=['flow','contours','clean'];
 Green.setMode(modes[(modes.indexOf(Green.getMode())+1)%modes.length]);clear();ui();draw()
};
function setLook(v){
 if(busy())return;
 look=v;clear();
 $('app').classList.toggle('look',v);$('wideView').setAttribute('aria-pressed',v);
 $('wideView').innerHTML=icon(v?'shrink':'expand');
 const label=v?'Show shot controls':'Fill screen with the course';
 $('wideView').title=label;$('wideView').setAttribute('aria-label',label);
 cam=targetCam();draw()
}
$('wideView').onclick=()=>setLook(!look);
function setBook(v){
 book=v;$('app').classList.toggle('book',v);$('book').setAttribute('aria-pressed',v);
 $('book').querySelector('span').textContent=v?'Full':'Book';
 if(game){cam=targetCam();draw()}
}
$('book').onclick=()=>{if(!busy()){clear();setBook(!book)}};
$('scout').onclick=()=>put()?puttPace():compare();

let packIndex=0,hole=1,tracePoints=[],freeze=null,swingT,returnT,upMs,downMs,nowPower=null,progress=0,firstLine,mark=0;
const put=()=>game.s.club.putter===true,shot=()=>game.preview(nowPower??(put()?pace:power)),nfmt=(n,u='yd')=>R(n)+'<small>'+u+'</small>',cap=s=>s==='ob'?'OB':(s||'').slice(0,1).toUpperCase()+(s||'').slice(1),busy=()=>!['idle','finished'].includes(phase),shape=()=>['Draw','Straight','Fade'][M.sign(game.s.shape)+1],formatGrade=s=>({PURED:'Pured',SOLID:'Solid',STRUCK:'Mishit'})[s]||s;
const name=id=>({Dr:'Driver',Mini:'Mini driver','3W':'3 wood','5W':'5 wood','4H':'4 hybrid',PW:'Pitching wedge',PT:'Putter'})[id]||(id.endsWith('i')?id[0]+' iron':id+' wedge');
function toast(msg,ms=2100){clearTimeout(toastTimer);$('toaster').textContent=msg;$('toaster').hidden=false;toastTimer=setTimeout(()=>$('toaster').hidden=true,ms)}
function report(title,text,time=3000){clearTimeout(reportTimer);$('report').innerHTML='<b>'+title+'</b>'+text;$('report').hidden=false;if(time)reportTimer=setTimeout(()=>$('report').hidden=true,time)}
function clear(){clearTimeout(reportTimer);clearTimeout(toastTimer);$('report').hidden=$('toaster').hidden=true}
function tone(freq,time=.08,vol=.055,type='sine'){
 if(!sound||!ea||ea.state!=='running')return;
 try{
 let o=ea.createOscillator(),gain=ea.createGain(),t=ea.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.8,t+time);
 gain.gain.setValueAtTime(vol,t);gain.gain.exponentialRampToValueAtTime(.0001,t+time);o.connect(gain);gain.connect(ea.destination);o.start();o.stop(t+time)
 }catch{}
}
function cancelFrames(){cancelAnimationFrame(frameId);token++}
function start(idx,h,initial=false,drill=false,ladder=false){
 stopAdvance();
 if(!LinksCourses.ready(idx))return LinksLoad(idx,()=>start(idx,h,initial,drill,ladder));
 CourseSound.stop();if(!ladder)Trainer.leave();
 const terrain=game&&world?.mat&&idx===packIndex&&h===hole?world.mat:null;
 cancelFrames();clear();drag=null;phase='idle';practice=false;trial=null;hist=[];auto=null;nowPower=null;freeze=null;
 clip=film=null;
 game=new LinksEngine(PACKS[idx],h);
 // Lab: real USGS green tilt when its flag is on. Otherwise this only loads the display data.
 window.LinksElevation?.apply(game,()=>{if(packIndex===idx&&hole===h&&game.hole.n===h&&!game.s.strokes&&phase==='idle'&&!drill&&!ladder)start(idx,h)});
 Bag.apply(game);Weather.apply(game);game._setup();CourseSound.scene(game);greenDrill=drill;
 if(drill){
   // Begin on actual playable green geometry, aiming back at the cup.
   const pin=game.hole.pin,dir=ang(pin,game.hole.tee)+drillSide*pi/4;
   let best=null;
   for(let n=0;n<24;n++)for(let yards=drillFeet/3;yards>=1.25;yards-=.25){
    const p=point(pin,dir+n*pi/12,0,yards);
    if(game.lie(p)==='green'&&[.2,.4,.6,.8].every(t=>game.lie(mid(pin,p,t))==='green')&&(!best||yards>best.yards))best={p,yards}
   }
   if(best){game.practiceGreen=true;game.s.ball=best.p;game.s.lie='green';game.s.history=[best.p.slice()];game._setup()}
   else{greenDrill=false;Trainer.leave();toast('No practice line here · Try another green')}
 }
 packIndex=idx;hole=h;
 if(terrain&&world.g?.hole===game.hole){game.height=terrain.height;world.g=game;world.signature=''}
 else world=new World(game);
 planWorld=Object.create(world);planWorld.signature='';planWorld.layer=null;
 newBall();if(initial&&['map','carry','green'].includes(params.get('view')))view=params.get('view');
 cam=targetCam();ui();draw();$('loading').hidden=true
}
function newBall(retry=false){mainPointer=null;keyHeld=false;nativeClick=false;drag=null;pace=1;lastAngle=Club.addr;lastLoad=0;steering=null;view='ball';phase=game.s.done?'finished':'idle';power=retry?1:game.approachPower();firstLine=game.s.lineAim.slice();tracePoints=[];freeze=null}
function groundRead(yards,check=false){
 const feet=check||yards>0&&yards<3;
 const value=feet?(yards*3).toFixed(1):R(yards);
 const unit=feet?'ft':'yd';
 return {value,unit,html:value+'<small>'+unit+'</small>'}
}
function targetCam(){
 if(game.s.done&&clip&&(clip.a.putt||Trainer.active()))return clip.base;
 const F=shot(),cam=viewCamera(game,view,F,ang(game.s.ball,game.s.lineAim),high);
 if(view==='ball'){
   const field=$('field'),w=field.clientWidth,h=field.clientHeight;
   const safe=typeof getComputedStyle==='function'?parseFloat(getComputedStyle($('stage')).getPropertyValue('--camera-clear')||'72'):72;
   if(h>0&&w>0){
     if(put()){
       // Keep the camera fixed as the player reads the putt, including on short displays.
       const b=game.s.ball,p=game.hole.pin,d=game.left(),goal=cl(1-(safe+M.max(51,h*.113))/h,.53,.78);
       cam.at=b.slice();cam.focus=goal;cam.a=ang(b,p);
       cam.size=M.max(1.65,d*cl(1/M.max(.12,goal-M.max(.215,(w<595?123:76)/h-.017)),1.8,7));cam.pitch=1.32
     }else{
       const r=cl(M.min(w*.027,h*.024),7,21);
       const focus=cl(1-(safe+3.55*r+9)/h,.555,.757);
       if(game.s.lie==='bunker')return viewCamera(game,view,F,cam.a,high,focus);
       cam.focus=focus;
     }
   }
 }
 return cam
}
function paint(canvas,wd,camera,viewName,F,flags={}){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const dpr=M.min(2,window.devicePixelRatio||1,1800/M.max(w,h)),W=R(w*dpr),H=R(h*dpr);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const c=canvas.getContext('2d',{alpha:false});c.setTransform(W/w,0,0,H/h,0,0);
 const g=flags.renderGame||game;
 let lens=wd.paint(c,w,h,camera,flags.moving||!!flags.shot&&!flags.fixed,flags.weather||g.s.weather);
 if(viewName!=='map'&&!(viewName==='ball'&&(flags.shot?F.putt:g.s.club.putter)))Weather.draw(c,lens,g,flags);
 overlay(c,lens,g,F,viewName,flags,wd.mat);return lens
}
function draw(opt={}){
 const prediction=opt.prediction||(phase==='trace'&&drag?.prediction);
 opt.drawing=!!prediction;
 let F=opt.shot||prediction||shot();
 if(!opt.shot&&!opt.moving){
   lastLoad=opt.load??0;lastAngle=opt.angle??Club.back(lastLoad);
   opt.angle=reduced?Club.addr:lastAngle;opt.load=reduced?0:lastLoad
 }
 opt.reduced=reduced;
 L=paint($('field'),world,cam,view,F,opt);
 if(book&&!opt.ambient&&!opt.moving&&$('plan').clientWidth){
 let m=viewCamera(game,'map',F,0);
 m.size*=1.07;mapLens=paint($('plan'),planWorld,m,'map',F,{...opt,hide:true});
 }
 if(L&&control()==='trace'&&view==='ball'&&!look&&['idle','trace'].includes(phase)&&!game.s.done&&!opt.shot&&!opt.moving){
   strokeOverlay(L)
 }
}
function go(v,instant=false){
 if((busy()&&phase!=='travel')||game.s.done)return;
 clear();cancelFrames();drag=null;let key=token,from=cam;view=v;
 let to=targetCam(),begin=now();phase=reduced||instant?'idle':'travel';ui();
 function tick(ts){
 if(key!==token)return;
 let t=phase!=='travel'?1:cl((ts-begin)/500,0,1);
 cam=t===1?to:blendCamera(from,to,t*t*(3-2*t));
 if(t<1){draw({moving:true});frameId=requestAnimationFrame(tick)}
 else{phase=game.s.done?'finished':'idle';ui();draw()}
 }tick(begin)
}
function numbers(){
 let F=shot(),s=game.s,isP=put();
 if(!isP&&view==='carry'){$('maplabel').textContent=R(D(F.end,game.hole.pin))+' yd left after roll';$('hint').textContent=$('maplabel').textContent+' · Tap to aim'}
 else $('maplabel').textContent='Tap map to aim';
 $('holeNo').textContent=hole;$('place').textContent=game.course.name;
 $('score').textContent=greenDrill?'Putting practice · '+(game.left()*3).toFixed(1)+' ft':'Par '+game.hole.par+' · '+(game.hole.yds?'Card '+game.hole.yds:R(game.hole.len)+' yd')+' · '+(s.done?s.strokes+(s.strokes===1?' shot':' shots'):'Shot '+(s.strokes+1));
 $('planHole').textContent=game.course.name+'  /  '+hole;$('planPar').textContent=s.done?(Trainer.active()&&!s.holed?'Attempt complete':'Holed'):game.lieName(s.ball,s.lie)+' · Par '+game.hole.par;
 if(game.retried&&!greenDrill)$('score').textContent='Practice · Shot '+(s.strokes+Number(!s.done));
 if(Trainer.active())$('score').textContent=Trainer.badge();
 const badge=Career.badge(game);if(badge)$('score').textContent=badge+' · '+(s.done?'Holed':'Shot '+(s.strokes+1));
 $('d1').textContent='To pin';
 $('wind').title=s.weather.label+' · '+s.weather.green+' green · Set conditions';
 $('readMode').hidden=!isP||view!=='ball'||s.done;$('readMode').querySelector('span').textContent=cap(Green.getMode());
 $('wind').hidden=isP;$('wind').querySelector('b').textContent=s.wind.mph;
 $('wind').querySelector('i').style.transform='rotate('+(s.wind.from+pi-cam.a)+'rad)';
 const showLeave=!s.done||(Trainer.active()&&!s.holed);
 $('toPin').innerHTML=isP?(game.left()<1/3&&showLeave?nfmt(M.max(1,game.left()*36),'in'):game.left()*3<10&&showLeave?(game.left()*3).toFixed(1)+'<small>ft</small>':nfmt(game.left()*3,'ft')):nfmt(game.left());$('club').textContent=s.club.id==='Dr'?'DR':s.club.id;
 $('d2').innerHTML=isP?'Pace':'Carry '+icon('chev');$('d3').textContent=isP?'Slope':'Roll';
 $('carry').innerHTML=isP?R((nowPower??pace)*100)+'%':nfmt(F.carryW);
 $('roll').innerHTML=isP?(M.hypot(...game.slope(s.ball))*100).toFixed(1)+'%':groundRead(F.roll||0).html;
 $('target').innerHTML=icon('scope')+(isP?'Reset line · '+R(pace*100)+'%':shape()+' · '+['Low','Stock','High'][s.traj+1]+' · '+R(power*100)+'%')+(isP?'':icon('chev'));
}
function reviewHole(){LinksReview.review(game,show)}
$('holeReview').onclick=reviewHole;
function ui(){
 if(phase!=='flight'&&phase!=='strikeDown')numbers();let s=game.s,aim=view==='ball',isP=put(),shooting=phase==='flight',playing=phase==='idle',dial=phase==='dial',temp=phase==='back'||phase==='down',gesture=phase==='strikeDown'||phase==='trace'||phase==='face';
 $('app').classList.toggle('flying',shooting);
 const summary=phase==='finished'&&s.done;
 $('app').classList.toggle('doneHole',summary);
 $('holeStats').hidden=$('holeReview').hidden=!summary;
 $('airProfile').hidden=!shooting||film?.replay||demonstrating||reduced;
 $('swingReadout').hidden=phase!=='trace'||isP;
 if(summary)LinksReview.summary(game,greenDrill);
 $('flyover').hidden=isP||!playing;
 $('replay').hidden=!clip||busy();$('wind').disabled=busy();$('readMode').disabled=busy();
 $('telecast').hidden=!shooting;$('scrub').hidden=!film?.replay;
 $('elev').hidden=!aim||isP||!playing;$('elev').querySelector('span').textContent=high?'Low':'High';
 $('wideView').disabled=busy()||s.done;
 $('scout').querySelector('span').textContent=isP?'Read':'Scout';
 $('scout').setAttribute('aria-label',isP?'Read the putt':'Scout the hole');
 $('book').disabled=$('scout').disabled=busy();$('scout').disabled=busy()||s.done;
 $('cameras').hidden=shooting||temp||dial||gesture||s.done;
 $$('[data-view]').forEach(b=>{b.setAttribute('aria-pressed',view===b.dataset.view);b.disabled=isP&&b.dataset.view==='carry'});
 for(let id of ['lab','course','info','bag','setup','minus','target','plus','swingMode','undo'])$(id).disabled=!playing;
 $('minus').innerHTML=icon(isP&&control()==='pace'?'less':'left');$('plus').innerHTML=icon(isP&&control()==='pace'?'more':'right');
 $('minus').setAttribute('aria-label',isP&&control()==='pace'?'Less pace':'Aim left');$('plus').setAttribute('aria-label',isP&&control()==='pace'?'More pace':'Aim right');
 $('undo').disabled=!game.lastShot||busy()||Trainer.active()||Career.active(game)||(s.done&&!greenDrill);$('course').disabled=$('lab').disabled=$('info').disabled=busy();
 $('bag').disabled=!playing||isP;$('setup').disabled=!playing;
 if(!shooting)$('swingMode').innerHTML=icon(control())+'<span>'+choices()[control()][0]+'</span>'+icon('chev');
 $('meter').hidden=!(temp||dial);$('tune').hidden=temp||dial||s.done;$('tune').style.visibility=shooting||gesture?'hidden':'';
 $('swing').disabled=phase==='travel'||(gesture&&phase!=='face');
 $('swing').classList.toggle('strike',phase==='down');
 const m=control();
 $('swing').textContent=shooting?(film?.replay?'Exit replay':'Skip flight'):s.done?(Trainer.active()?(Trainer.complete()?'Results':'Next putt'):greenDrill?'New putt':Career.complete(game)?'Results':'Next hole'):!aim?'Back to ball':dial?'Strike':phase==='back'?'Lift in gold':phase==='down'?'Tap at impact':phase==='face'?'Steer to gold':phase==='strikeDown'?'Swinging…':({tempo:practice&&!isP?'Hold to practice':isP?'Hold to putt':'Hold to swing',strike:'Hold & steer',dial:'Start dial',trace:'Draw guide',pace:'Roll putt'})[m];
 $('hint').textContent=s.done?(greenDrill?'Putt complete':'Hole complete · '+s.strokes+' strokes'):shooting?'Ball in flight':!aim?(isP?'Tap to set your line':'Tap to aim · Club and power stay fixed'):dial?'Tap when the marker reaches the center':m==='tempo'?(practice&&!isP?'Rehearsal · No stroke will be counted':isP?'Tap green to aim · Hold, lift in gold, tap in gold':'Hold, lift in gold, then tap in gold'):m==='trace'?(isP?'Pull back for pace · Sweep up to putt':'Pull down for power · Sweep up to hit'):m==='strike'?'Hold and slide to center the dot until the ring closes':m==='pace'?'Tap to aim · Adjust pace with − or +':'Choose shape and power, then time your strike';
 $('field').setAttribute('aria-label',m==='trace'&&aim?'Draw to hit. Pull down near the ball, then sweep up. Swipe sideways above the ball to aim.':'Play area. Tap to aim or use the arrow keys.');
 if(playing&&aim&&!isP&&!s.done){
   const recovery=s.lie==='rough'||s.lie==='bunker';
   if(recovery){
     const factor=R(100*game.fullCarry()/s.club.carry);
     const kind=game.lieDetail().kind;
     const advice=({fringe:'Clean lie',light:'Light grass',deep:'Less bite',bunker:'Use loft'})[kind]||'Less spin';
     $('hint').textContent=game.lieName(s.ball,s.lie)+' · '+factor+'% carry · '+advice;
   }else if(m==='trace'&&s.weather.green==='Firm'){
     $('hint').textContent='Firm green · Allow for a forward skip'
   }
 }
 if(summary&&!greenDrill)$('hint').textContent=scoreName()+' · Hole '+hole;
 if(phase==='strikeDown')$('hint').textContent=isP?'Through the line':'Through the ball';
 if(playing&&view==='carry'&&!isP)$('hint').textContent=R(D(shot().end,game.hole.pin))+' yd left after roll · Tap to aim';
 if(playing&&view==='green'&&!isP)$('hint').textContent='Chevrons show the simulated downhill slope';

}
function refresh(updateCam=true){if(updateCam&&view==='ball'&&!put())cam=targetCam();numbers();draw()}
function steer(dx){if(busy()||game.s.done)return;let a=ang(game.s.ball,game.s.lineAim);game.aim(point(game.s.ball,a+dx*pi/180,0,game.left()));clear();refresh()}
function nudge(v){
 if(put()&&control()==='pace'){pace=cl(R(pace*100+v)/100,.35,1.1);clear();refresh()}
 else steer(v*(put()?.55:1))
}
$('minus').onclick=()=>nudge(-1);$('plus').onclick=()=>nudge(1);
$('elev').onclick=()=>{high=!high;go('ball')};
$$('[data-view]').forEach(b=>b.onclick=()=>go(b.dataset.view));
function cancel(msg){
 if(demonstrating){stopDemo();return}
 if(phase==='flight'||phase==='strikeDown'||game.s.done)return;
 if(phase==='travel')cam=targetCam();
 // An aim preview is provisional until pointerup. Restore the exact
 // original target (including putt distance) on interruption.
 if(drag?.line&&drag.source===game){
   game.aim(drag.line);game.s.power=drag.originalPower
 }
 cancelFrames();phase='idle';drag=null;steering=null;nowPower=null;tracePoints=[];ui();draw();if(msg)toast(msg)
}
function retry(){
 if(!busy()&&trial&&!Trainer.active()&&!Career.active(game)&&(!game.s.done||greenDrill)&&game.retry()){
 let p=trial;trial=null;clear();newBall(true);power=p.power;pace=p.pace??1;game.s.shape=p.shape;game.s.traj=p.traj;game.aim(p.line);
 Weather.apply(game);CourseSound.scene(game);cam=targetCam();ui();draw();toast(greenDrill?'Same lie, aim and wind':'Practice · excluded from records')
 }}
$('undo').onclick=retry;
// The live flight and replay both sample the same immutable result. Neither
// path reruns dispersion, scoring, conditions or the user's swing input.
function launch(a,base,ms,duration,tee,force,source=null){
 const {cam:next,p,f,fixed}=Cinema.frame(a,base,ms,duration,track,world.mat,(source||game).hole.pin);
 cam=next;
 draw({shot:a,elapsed:ms,progress:f,tee,power:force,fixed,weather:source?.s.weather,renderGame:source,time:ms});
 return {p,f}
}
function updateCamera(){
 for(const el of trackButtons)el.setAttribute('aria-pressed',el.dataset.track===track);
 $('angleSet').hidden=!!film?.a.putt;$('rate').textContent=(film?.rate||1)+'×';
 $('scrub').hidden=!film?.replay;
 $('pauseReplay').innerHTML=icon(film?.paused?'play':'pause');
 $('pauseReplay').setAttribute('aria-label',film?.paused?'Resume replay':'Pause replay')
}
function setTrack(id){
 track=id;updateCamera();if(film?.paused)frameAt(film)
}
trackButtons.forEach(b=>b.onclick=()=>setTrack(b.dataset.track));
$('rate').onclick=()=>{if(!film)return;film.rate=film.rate===1?.5:film.rate===.5?.25:1;updateCamera()};
$('pauseReplay').onclick=()=>{
 if(!film?.replay)return;
 film.paused=!film.paused;if(!film.paused&&film.ms>=film.duration)film.ms=0;
 film.prev=now();updateCamera();
 if(!film.paused)frameId=requestAnimationFrame(film.tick);else cancelAnimationFrame(frameId)
};
$('seek').oninput=()=>{
 if(!film?.replay)return;
 if(!film.paused)$('pauseReplay').onclick();
 film.ms=film.duration*Number($('seek').value)/1000;frameAt(film)
};
function frameAt(v){
 const {a,base,ms,duration,tee,force,source}=v;
 let {p,f}=launch(a,base,ms,duration,tee,force,source);
 v.progress=f;
 $('take').textContent=v.replay?'REPLAY':'LIVE';
 const dist=a.putt?Green.distance(a.path,cl(f,0,1)*(a.path.length-1)):D(a.b,p);
 const checking=f>=1&&a.checkBack>0;
 const skip=checking&&a.kick&&f<=7/6;
 const groundLabel=checking?(skip?'Skip':'Check'):a.runOut?'Runout':'Roll';
 const groundDist=D(a.land,p);
 const feet=checking||a.roll>0&&a.roll<3;
 const groundValue=feet?(groundDist*3).toFixed(1):R(groundDist);
 const groundUnit=feet?'ft':'yd';
 if(!v.replay&&!reduced&&!demonstrating){
   const height=a.putt?0:fly(a,f)[1];
   LinksReview.meter(v,f,height);
   $('toPin').innerHTML=a.putt?(D(p,game.hole.pin)*3).toFixed(1)+'<small>ft</small>':nfmt(D(p,game.hole.pin));
   $('club').textContent=a.club;
   $('d2').textContent=a.putt?'Pace':'Carry';
   $('carry').innerHTML=a.putt?R(v.force*100)+'%':nfmt(a.carry);
   $('d3').textContent=a.putt?'Rolled':f<1?'Height':groundLabel;
   $('roll').innerHTML=a.putt?(dist*3).toFixed(1)+'<small>ft</small>':f<1?nfmt(height*3,'ft'):groundValue+'<small>'+groundUnit+'</small>';
 }
 const surface=a.putt?'Green':a.lieLand==='green'?a.ground+' green':game.lieName(a.land,a.lieLand);
 $('flightInfo').textContent=a.putt?(D(p,game.hole.pin)*3).toFixed(1)+' ft to cup':a.club+'   ·   '+R(dist)+' yd   ·   '+(f<1?R(fly(a,f)[1]*3)+' ft high':surface);
 $('hint').textContent=a.putt?(v.replay?'Putt replay':'Rolling')+' · '+(dist*3).toFixed(1)+' ft':f<1?'To pin  '+R(D(p,game.hole.pin))+' yd':'Carry '+R(a.carry)+' yd · '+groundLabel+' '+groundValue+' '+groundUnit;
 if(v.replay)$('seek').value=R(ms/duration*1000)
}
function flight(v,replay,finish){
 const key=token;
 const t=film={...v,ms:0,replay,prev:now(),rate:replay?.5:1,paused:false};
 phase='flight';ui();updateCamera();
 if(replay){
   const a=t.a;
   $('club').textContent=a.club;$('toPin').innerHTML=a.putt?nfmt(D(a.b,game.hole.pin)*3,'ft'):nfmt(D(a.b,game.hole.pin));
   $('d2').textContent=a.putt?'Pace':'Carry';$('carry').innerHTML=a.putt?R(t.force*100)+'%':nfmt(a.carry);
   $('d3').textContent=a.checkBack?'Check':'Roll';$('roll').innerHTML=a.putt?nfmt(a.carry*3,'ft'):groundRead(a.roll||0,!!a.checkBack).html
 }
 auto=()=>{if(key!==token)return;film=auto=null;cancelFrames();CourseSound.endRoll();finish()};
 t.tick=ts=>{
   if(key!==token||t!==film||t.paused)return;
   const before=t.progress??0;
   // Preserve the follow-through after a cold first render or long frame.
   t.ms+=cl(ts-t.prev,0,100)*t.rate;t.prev=ts;
   if(t.ms>=t.duration||(!replay&&reduced&&t.ms>120)){auto();return}
   if(!reduced||replay)frameAt(t);
   if(!replay&&!reduced)CourseSound.motion(t.a,before,t.progress);
   frameId=requestAnimationFrame(t.tick)
 };
 t.tick(t.prev)
}
function replay(){
 if(!clip||busy()||look)return;
 stopAdvance();
 modal.close();clear();cancelFrames();drag=null;
 const savedView=view,savedCam=cam;
 view='ball';cam=clip.base;
 flight(clip,true,()=>{
   view=savedView;cam=savedCam;phase=game.s.done?'finished':'idle';
   ui();draw();if(Trainer.active())report(clip.a.holed?'Holed':'Attempt complete',Trainer.badge(),0);
   else if(game.s.done)report(greenDrill?'Holed':scoreName(),game.s.strokes+(game.s.strokes===1?' stroke':' strokes'),0)
 })
}
$('replay').onclick=replay;
function miss(a,pin){
 if(!a.putt||a.holed)return '';
 const heading=ang(a.b,pin),dx=a.end[0]-pin[0],dy=a.end[1]-pin[1];
 const across=36*(dx*M.cos(heading)-dy*M.sin(heading));
 const depth=36*(dx*M.sin(heading)+dy*M.cos(heading));
 const component=(v,low,high)=>M.abs(v)<1?'':(M.abs(v)<24?R(M.abs(v))+' in':(M.abs(v)/12).toFixed(1)+' ft')+' '+(v<0?low:high);
 return [component(across,'left','right'),component(depth,'short','long')].filter(Boolean).join(' · ')
}
function hit(input,detail,prediction){
 cancelFrames();clear();drag=null;steering=null;tracePoints=[];
 let key=token,s=game.s,isP=put(),m=control(),tee=s.lie==='tee',base=cam;
 const force=input.power??1,practiceShot=practice&&m==='tempo'&&!isP;
 const angle=lastAngle,load=lastLoad,returning=m==='tempo',start=now();
 const sweep=reduced?0:returning?cl((isP?load:absAngle(angle))*(isP?240:140),22,250):isP?(load>.08?200:580):cl(120+absAngle(angle)*142,145,355);
 function absAngle(a){return M.abs(a)}
 nowPower=force;
 function downswing(ts){
   if(key!==token)return;
   const k=sweep===0?1:cl((ts-start)/sweep,0,1);
   if(k<1){
    const q=returning?1-k:1-k*k;
    const drawLoad=isP&&load<=.08&&!returning?M.sin(pi*k)*force:load*q;
    draw({angle:angle*q,load:drawLoad,hide:true,prediction});
    frameId=requestAnimationFrame(downswing);return
   }
   if(!reduced)draw({angle:0,load:0,hide:true,prediction});
   nowPower=null;
   if(practiceShot){
     const demoShot=game.preview(force);tone(1310,.065,.12,'triangle');
     function rehearse(t){
      if(key!==token)return;
      if(!reduced&&t-ts<=315){launch(demoShot,base,t-ts,2360,tee,force);frameId=requestAnimationFrame(rehearse);return}
      cam=base;phase='idle';ui();draw();report('Rehearsal · '+formatGrade(input.grade),detail+'<br>No stroke counted',3500)
     }frameId=requestAnimationFrame(rehearse);return
   }
   trial=freeze||{power,pace,shape:s.shape,traj:s.traj,line:s.lineAim.slice()};freeze=null;
   let a=game.hit(input);if(!a){phase='idle';ui();draw();return}
   if(m==='trace'&&!isP)game.s.shape=0;
   if(a.checkBack)detail+=' · Back '+(a.checkBack*3).toFixed(1)+' ft';
   if(a.runOut)detail+=' · Firm green · '+(a.roll*3).toFixed(1)+' ft forward';
   if(a.from==='bunker'||a.from==='rough')detail+=' · From '+game.lieName(a.b,a.from).toLowerCase();
   LinksReview.keep(game,a,force,detail);
   const leave=miss(a,game.hole.pin);
   hist.unshift({style:(isP?'Putt · ':'')+(isP?puttStyles:styles)[m][0],club:a.club,grade:formatGrade(a.grade),carry:isP?a.carry:R(a.carry),lie:game.lieName(a.end,a.lie),detail:leave?leave+' · '+detail:detail});hist=hist.slice(0,20);
   const source=Object.assign(Object.create(game),{s:JSON.parse(JSON.stringify(game.lastShot))});
   clip={a,base,tee,force,source,duration:Cinema.duration(a)};
   CourseSound.hit(a,force,game.lastShot.lie);
   flight(clip,false,()=>{
     let record='';
     if(Trainer.active())record=Trainer.record(a,game,puttMode);
     else if(game.s.done&&!greenDrill)record=Career.finished(game);
     const blend=a.putt&&game.s.done?()=>{}:landingBlend();
     if(!game.s.done){Weather.apply(game);CourseSound.scene(game)}
     newBall();cam=targetCam();ui();draw();blend();
     let label=game.s.done?(greenDrill?'Holed':scoreName()):a.penalty?cap(a.lie)+' · +1 penalty':a.lip?'Lip out':formatGrade(a.grade)+' · '+game.lieName(a.end,a.lie);
     let result=game.s.done?game.s.strokes+(game.s.strokes===1?' stroke':' strokes')+(a.gimme?' · Tap-in counted':''):a.putt?(game.left()*3).toFixed(1)+' ft left':R(a.carry)+' yd carry · '+(put()?R(game.left()*3)+' ft':R(game.left())+' yd')+' left';
     if(leave&&(!game.s.done||Trainer.active())){
       label=a.lip?'Lip out':(game.left()*3).toFixed(1)+' ft to cup';
       result=leave
     }
     if(a.holed&&!a.gimme)CourseSound.cup(a);
     report(label,result+(record?'<br>'+record:'')+(detail?'<span class="extra"><br>'+detail+'</span>':''),game.s.done?0:3400)
     if(game.s.done)offerNextHole()
   })
 }
 CourseSound.swing(s.club.id,force,sweep);phase='strikeDown';ui();downswing(start)
}
function scoreName(){let n=game.s.strokes,d=n-game.hole.par;return n===1?'Hole in one':({'-3':'Albatross','-2':'Eagle','-1':'Birdie','0':'Par','1':'Bogey','2':'Double bogey'})[d]||((d>0?'+':'')+d+' to par')}

function setMeter(v,lo,hi){
 $('zone').style.left=lo*100+'%';$('zone').style.width=(hi-lo)*100+'%';$('needle').style.left=cl(v,0,1)*100+'%';
}
function stopDemo(done=false){
 demonstrating=false;mode=demoStyle;cancelFrames();clear();nowPower=null;phase='idle';cam=targetCam();ui();draw();
 if(done)report('Your turn',styles[mode][0]+' ready · Demo did not count',3000)
}
function demo(slow=false){
 if(game.s.done||put()||busy())return;
 modal.close();cancelFrames();clear();view='ball';demoStyle=mode;mode='tempo';cam=targetCam();
 let address=cam,f=shot(),t0=now(),last=-1;
 demonstrating=true;
 function tick(t){
  if(!demonstrating)return;
  let ms=M.max(0,t-t0),tape=slow?M.min(ms,1800)*.75+M.max(0,ms-1800)*.26:ms;
  if(slow&&tape>2080)tape=2080+(tape-2080)/.26;
  let k=tape<1350?0:tape<1690?1:2;
  if(k!==last){
   last=k;phase=k===0?'back':k===1?'down':'flight';ui();
   $('swing').textContent='Stop demo';$('hint').textContent=(slow?'Slow motion · ':'')+['Hold to build power','Lift and follow the return','Contact and follow-through'][k];
   tone([260,460,1170][k],.09)
  }
  if(k===0){
   let v=cl((tape-330)/1020,0,1);nowPower=M.max(.02,v*power);setMeter(.84*v,.79,.89);draw({load:v,hide:true})
  }else if(k===1){
   let v=(tape-1350)/340;nowPower=power;setMeter(.84-.65*v,.09,.29);draw({angle:Club.down(Club.top,v),load:1-v,hide:true})
  }else{
   const elapsed=tape-1690,dur=Cinema.duration(f);
   $('take').textContent='DEMO';$('flightInfo').textContent=Cinema.modes[track]+' · '+R(f.carryW)+' yd carry';$('telecast').hidden=true;
   if(elapsed>=dur||reduced){stopDemo(true);return}
   launch(f,address,elapsed,dur,game.s.lie==='tee',power)
  }
  frameId=requestAnimationFrame(tick)
 }
 tick(t0)
}
function back(){
 if(phase!=='idle')return;
 clear();swingT=now();phase='back';upMs=(light?1380:1020)*(.86+.14*power);mark=0;tone(280);ui();tempoFrame(swingT)
}
function tempoFrame(ts){
 let ms=M.max(0,ts-(phase==='back'?swingT:returnT));
 if(phase==='back'){
   if(ms>upMs*1.6){cancel('Held too long · Try again');return}
   const u=ms/upMs;nowPower=cl(u*power,.01,1.1);
   setMeter(u*.84,.79,.89);$('hint').textContent='Backswing · '+R(nowPower*100)+'%  /  '+R(power*100)+'%';
   if(!mark&&u>=.91){mark=1;tone(620,.12)}
   draw({load:cl(u,0,1),hide:true});
 }else if(phase==='down'){
   if(ms>downMs+580){cancel('No tap · No shot taken');return}
   setMeter(.84-.65*ms/downMs,.09,.29);
   $('hint').textContent='Tap as the marker returns to gold';
   const v=cl(ms/downMs,0,.923);draw({angle:Club.down(Club.back(peak),v),load:peak*(1-v*v),hide:true})
 }else return;
 frameId=requestAnimationFrame(tempoFrame)
}
function lift(){
 if(demonstrating||phase!=='back')return;
 let ms=now()-swingT,u=ms/upMs;
 if(u<.28||u>1.6){cancel(u<.28?'Hold longer, then lift in gold':'Held too long · Try again');return}
 peak=cl(u,0,1);nowPower=cl(u*power,.05,1.1);upMs=ms;downMs=cl(ms/3,225,640);phase='down';returnT=now();tone(460,.08);ui();
 setMeter(.84,.09,.29)
}
function impact(){
 let down=now()-returnT,err=down-downMs,n=err/downMs;
 if(err>580){cancel('No tap · No shot taken');return}
 let rating=M.abs(n)<=.155?'PURED':M.abs(n)<=.36?'SOLID':'STRUCK';
 hit({grade:rating,t:cl(n,-1,1)*.78,start:put()?cl(n,-1,1)*4:0,power:nowPower},R(nowPower*100)+'% · '+(M.abs(err)<9?'On time':R(M.abs(err))+' ms '+(err<0?'early':'late'))+' · '+(upMs/M.max(down,1)).toFixed(1)+'∶1')
}
function dial(){
 phase='dial';swingT=now();ui();
 function loop(ts){if(phase!=='dial')return;let u=game.dial(ts-swingT);setMeter(.5+u*.5,.46,.54);draw({load:cl((ts-swingT)/900,0,1),hide:true});frameId=requestAnimationFrame(loop)}
 loop(swingT)
}
function faceSwing(e){
 if(phase!=='idle'||put())return;
 phase='face';ui();const t0=now(),time=light?1970:1510;
 let hand=steering={x:e?.clientX||0,y:e?.clientY||0,dx:0,dy:0,seed:(game.s.strokes+hole)*2.37};
 function track(ts){
  if(phase!=='face'||hand!==steering)return;
  const u=cl((ts-t0)/time,0,1),a=hand.seed,v=u*.82+a;
  const x=cl(.58*M.cos(v)+hand.dx/44,-1.36,1.36),y=cl(.48*M.sin(v)+hand.dy/44,-.76,.76);
  const d=M.hypot(x,y),good=d<=.25;
  $('hint').textContent=good?'Centered · Keep holding':'Steer the dot into gold · Hold until the ring closes';
  draw({load:cl(u/.87,0,1),hide:true,face:{x,y,progress:u}});
  if(u>=1){
    hit({power:power*(1-.052*M.min(1,M.abs(y))),t:cl(x,-1,1)*.74,grade:good?'PURED':d<.56?'SOLID':'STRUCK'},good?'Centered':(x<-.18?'Heel':x>.18?'Toe':'Center')+(M.abs(y)>.17?(y>0?' · Low':' · High'):''));
  }else frameId=requestAnimationFrame(track)
 }track(t0)
}
// Non-timed actions use a release with a keyboard click fallback. A pointer canceled while the
// button changed state should never block Next hole or take the next shot.
let changingHole=false,buttonReadyAt=0;
// Only a newly scored hole starts a countdown. A replay, a redraw or a
// return from Home must never re-arm it or record the result a second time.
let autoHoles=true,advance=null;
try{autoHoles=localStorage.getItem('links:auto-holes')!=='off'}catch{}
function stopAdvance(){
 if(!advance)return;
 clearTimeout(advance.timer);
 advance=null;$('stayHole').hidden=true;
 if(phase==='finished')$('hint').textContent='Hole complete · '+game.s.strokes+' strokes'
}
function offerNextHole(){
 stopAdvance();
 if(!autoHoles||greenDrill||Trainer.active()||Career.complete(game)||document.hidden||onHome||modal.open)return;
 const holes=game.course.holes,idx=holes.indexOf(game.hole);
 const next=Career.active(game)?Career.next(game)?.hole:idx>=0?holes[idx+1]?.n:null;
 if(!next)return; // Leave results and the last hole open. Never auto-wrap.
 const target=game,run=advance={seconds:5};
 $('stayHole').hidden=false;
 $('hint').innerHTML='Hole '+Number(next)+' in <span id="countdown">5</span>s';
 function tick(){
   if(run!==advance)return;
   if(game!==target||phase!=='finished'||!target.s.done||changingHole||onHome||modal.open||
      document.hidden||!autoHoles||!$('countdown'))return stopAdvance();
   if(--run.seconds===0){stopAdvance();nextHole();return}
   $('countdown').textContent=run.seconds;
   run.timer=setTimeout(tick,1000)
 }
 run.timer=setTimeout(tick,1000)
}
$('stayHole').onclick=stopAdvance;
$('stayHole').onpointerup=()=>{
 if(advance){handledTap=true;stopAdvance()}
};
// Stop before the timer can move the tee underneath a pending interaction.
document.addEventListener('pointerdown',e=>{
 if(!advance)return;
 if(e.target.closest('#stayHole'))clearTimeout(advance.timer);
 else stopAdvance()
},true);
document.addEventListener('pointerup',e=>{
 if(advance&&!e.target.closest('#stayHole'))stopAdvance()
},true);
document.addEventListener('pointercancel',stopAdvance,true);
document.addEventListener('keydown',stopAdvance,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAdvance()});
window.addEventListener('pagehide',stopAdvance);
// Keep the last camera frame visible across a change of viewpoint or
// lighting. This layer cannot intercept the next shot or screen reader.
function landingBlend(){
 const src=$('field');
 if(reduced||!src.width||!src.animate)return ()=>{};
 const overlay=document.createElement('canvas');
 overlay.width=src.width;overlay.height=src.height;overlay.setAttribute('aria-hidden','true');
 overlay.style.pointerEvents='none';overlay.getContext('2d').drawImage(src,0,0);
 return ()=>{
   src.after(overlay);
   const fade=overlay.animate([{opacity:1},{opacity:0}],{duration:310,easing:'ease-out'});
   fade.onfinish=fade.oncancel=()=>overlay.remove()
 }
}
function arrive(advanced=false){
 buttonReadyAt=advanced?now()+300:0;
 if(reduced)return;
 $('stage').animate?.([{opacity:.55,transform:'none'},{opacity:1,transform:'scale(1)'}],
   {duration:280,easing:'ease-out'})
}
function nextHole(){
 if(changingHole||phase!=='finished'||!game.s.done)return;
 stopAdvance();
 mainPointer=null;drag=null;keyHeld=false;steering=null;
 if(Trainer.active()){Trainer.next();return}
 if(Career.complete(game)){career();return}
 const holes=game.course.holes,next=Career.next(game)||
   (greenDrill?{idx:packIndex,hole}:{idx:packIndex,hole:holes[(holes.indexOf(game.hole)+1)%holes.length].n});
 if(!PACKS[next.idx]?.holes.some(h=>h.n===next.hole)){courses();return}
 const old=game;
 changingHole=true;$('swing').disabled=true;$('swing').textContent=greenDrill?'New putt…':'Hole '+next.hole+'…';
 $('app').inert=true;
 // Commit a frame before generating the terrain, especially on mobile.
 requestAnimationFrame(()=>requestAnimationFrame(async()=>{
   try{
     await LinksCourses.ensure(next.idx);
     if(greenDrill)drillSide=(drillSide+1)%8;
     start(next.idx,next.hole,false,greenDrill);arrive(true)
   }catch{
     if(game===old){ui();toast('Unable to open this hole. Retry or choose a course.')}
     else home()
   }finally{
     changingHole=false;if(!onHome)$('app').inert=false
   }
 }))
}
function clickControl(){
 return phase==='finished'||phase==='flight'||(!demonstrating&&phase==='idle'&&(look||view!=='ball'||control()==='trace'))
}

function doSwing(e){
 if(changingHole||onHome||now()<buttonReadyAt)return;
 if(demonstrating){stopDemo();return}
 if(look){setLook(false);return}
 if(drag)return;
 if(phase==='flight'){auto?.();return}
 if(phase==='finished'){nextHole();return}
 if(view!=='ball'){go('ball');return}
 if(phase==='down'){impact();return}
 if(phase==='dial'){let t=game.dial(now()-swingT);hit({power,t:t*.6,grade:game.grade(t)},M.abs(t)<=.08?'Center':t<0?'Toe':'Heel');return}
 if(busy())return;clear();
 const m=control();
 if(m==='tempo')back();else if(m==='dial')dial();else if(m==='strike')faceSwing(e);else if(m==='pace')hit({power:pace,t:0,grade:'PURED'},R(100*pace)+'% pace');else guide()
}
let mainPointer=null,keyHeld=false,nativeClick=false,actionPress=null,handledTap=false;
// A synthesized click can hit a new dialog button under the old touch.
// Consume only the click from that release, never a new tap or keyboard action.
document.addEventListener('pointerdown',()=>{handledTap=false},true);
document.addEventListener('click',e=>{
 if(handledTap&&e.detail>0){
   handledTap=false;e.preventDefault();e.stopImmediatePropagation()
 }
},true);
// A mobile swipe can suppress the next click even after a valid tap.
// Act on release here and consume the matching synthetic click.
for(const button of [$('lab'),$('course'),$('replay')]){
 let press;
 button.onpointerdown=e=>{
   press=null;
   if(e.pointerType!=='touch'||!e.isPrimary||e.button!==0||button.disabled||drag)return;
   press={id:e.pointerId,source:game,x:e.clientX,y:e.clientY};
   button.setPointerCapture(e.pointerId)
 };
 button.onpointerup=e=>{
   if(e.pointerId!==press?.id)return;
   const start=press,rect=button.getBoundingClientRect();
   press=null;handledTap=true;
   if(start.source===game&&!busy()&&!changingHole&&!onHome&&!modal.open&&
      M.hypot(e.clientX-start.x,e.clientY-start.y)<16&&
      e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom)button.click()
 };
 button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===press?.id)press=null}
}
$('swing').onpointerdown=e=>{if(e.button!==0||!e.isPrimary)return;
 nativeClick=clickControl();handledTap=false;actionPress=null;
 if(nativeClick){
   mainPointer=null;
   actionPress={id:e.pointerId,source:game,phase};
   $('swing').setPointerCapture(e.pointerId);return
 }
 if(mainPointer!==null&&$('swing').hasPointerCapture(mainPointer))return;
 e.preventDefault();mainPointer=e.pointerId;$('swing').setPointerCapture(e.pointerId);doSwing(e)};
$('swing').onpointermove=e=>{if(e.pointerId===mainPointer&&steering){steering.dx=e.clientX-steering.x;steering.dy=e.clientY-steering.y}};
function release(){if(phase==='face')cancel('Hold until the circle closes');else lift()}
$('swing').onpointerup=e=>{
 if(e.pointerId===actionPress?.id){
   // Mobile browsers can suppress click after a swipe. Complete exactly once
   // on release, only for the state in which this tap actually began.
   const source=actionPress,rect=$('swing').getBoundingClientRect();
   actionPress=null;handledTap=true;nativeClick=false;
   if(source.source===game&&source.phase===phase&&clickControl()&&
      e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom)doSwing();
   return
 }
 if(e.pointerId===mainPointer){mainPointer=null;release()}
};
$('swing').onpointercancel=$('swing').onlostpointercapture=e=>{if(e.pointerId===actionPress?.id){actionPress=null;nativeClick=false}if(e.pointerId===mainPointer){mainPointer=null;if(['back','face'].includes(phase))cancel('Swing canceled')}};
$('swing').onclick=e=>{
 if(keyHeld||changingHole)return;
 const direct=nativeClick;nativeClick=false;
 if(direct&&clickControl()){doSwing();return}
 if(e.detail===0){if(phase==='back')lift();else doSwing()}
};
// Draw to Hit. All distances here are CSS pixels in the active play canvas.
// A measured hinge can cover the ball in Full. Project a second grip beside
// it on that device without moving the camera or changing the chosen line.
function drawOrigin(lens){
 const b=lens.proj(game.s.ball),r=put()?Green.radius(lens):cl(M.min(lens.w*.027,lens.h*.024),7,21);
 const y=put()?lens.proj(game.s.ball,r/b[2])[1]:b[1]-r*(game.s.lie==='tee'?1.49:1);
 const gap=window.LinksHinge;
 const shifted=!book&&gap&&b[0]>=gap.left-28&&b[0]<=gap.right+28;
 const x=shifted?gap.right+44:b[0];
 return {x,y,r,shifted,gripX:x+(shifted||x<lens.w*.5+1?1:-1)*(r+64),full:pullLength(lens.h,y)}
}
function drawPutt(){return onHome?$('padPutting')?.getAttribute('aria-pressed')==='true':put()}
function pullLength(h,y){return cl((h-y-12)/1.16,32,drawPutt()?112:150)}
function drawTarget(){return onHome||put()?1:cl(power,.15,1.1)}
function startLine(t){return drawPutt()?cl(t.start*.42,-6,6):t.start}
function direction(t){
 const a=startLine(t);
 return M.abs(a)<.3?'Square':M.abs(a).toFixed(1)+'° '+(a>0?'right':'left')
}
// Keep the top band below the course toolbar and within the pad.
function drawRise(y,pad){return M.max(y*.6,y-(pad?18:52))}
// Optional Draw input experiment. Only the start line is sampled at
// impact. The normal release still decides validity, pace and contact grade.
const flagKey='chqlinks:flags';
function drawFlags(){
 try{
  const flags=JSON.parse(localStorage.getItem(flagKey)||'{}');
  if(flags&&typeof flags==='object'&&!Array.isArray(flags))return flags
 }catch{}
}
let impactLine=drawFlags()?.impactLine===true;
function impactChoice(){
 return '<label><input type="checkbox" id="impactLine"'+(impactLine?' checked':'')+'>Draw putts · Set line at the ball</label>'+
  '<p id="impactHelp"></p>'
}
function bindImpact(){
 const box=$('impactLine'),help=$('impactHelp');
 function explain(){
  help.textContent=impactLine?'Cross the ball to lock your line. If you lift short, direction follows your finger.':'Direction follows your finger until you lift. Pull length sets pace either way.'
 }
 explain();
 box.onchange=()=>{
  impactLine=box.checked;explain();
  const flags=drawFlags();
  if(flags)try{
   if(impactLine)flags.impactLine=true;else delete flags.impactLine;
   localStorage.setItem(flagKey,JSON.stringify(flags));return
  }catch{}
  help.textContent+=' This session only.'
 }
}
function drawReading(points,full,pad=false){
 const putting=drawPutt(),y=points[0].y,rise=drawRise(y,pad);
 const read=LinksEngine.gesture(points,full,putting,rise);
 if(!putting||!impactLine||read?.phase!=='through')return read;
 let back=0;
 for(let i=1;i<points.length;i++)if(points[i].y>points[back].y)back=i;
 for(let i=back+1;i<points.length;i++){
  const a=points[i-1],b=points[i];
  if(b.y>y)continue;
  // Interpolate sparse touch samples, including coalesced pointer events.
  const x=a.x+(b.x-a.x)*(a.y-y)/(a.y-b.y);
  const contact=LinksEngine.gesture([points[0],points[back],{x,y}],full,true,rise);
  if(contact?.phase==='through'){read.start=contact.start;read.contactX=x}
  break
 }
 return read
}
function shortAngle(n){
 return M.abs(n)<.3?'Square':M.abs(n).toFixed(1)+'° '+(n>0?'R':'L')
}
function curveName(t){
 const extreme=M.abs(t.shape)>=2.6;
 return t.shape<0?(extreme?'hook':'draw'):t.shape>0?(extreme?'slice':'fade'):'straight'
}
function shotLabel(t){
 const arc=t.traj===-1?'Low':t.traj===1?'High':'Stock';
 const arrow=t.spinSide<0?'↙':t.spinSide>0?'↘':'↓';
 return arc+' '+curveName(t)+(t.punch?' · Punch':'')+(t.spin?' · Spin '+arrow:'')
}
function drawStats(cv,t,F){
 const ready=t?.phase==='through';
 cv.dataset.path=ready?t.pathDeg:'';
 cv.dataset.shape=ready?t.shape??'':'';
 if(cv!==$('field')||drawPutt())return;
 $('drawPath').textContent=ready?shortAngle(t.pathDeg):'—';
 $('drawStart').textContent=ready?shortAngle(t.start):'—';
 $('drawPeak').textContent=F?R(LinksReview.peakHeight(F)*3)+' ft':'—';
 if(!F)return;
 $('carry').innerHTML=nfmt(F.carryW);
 $('d3').textContent=F.checkBack?'Check':F.runOut?'Runout':'Roll';
 $('roll').innerHTML=groundRead(F.roll||0,!!F.checkBack).html
}
function drawCall(t){
 if(!t)return 'Pull down to the gold mark';
 const pct=R(t.power*100)+'%';
 if(t.phase==='back')return pct+(drawPutt()?' pace':' power')+' · Sweep up';
 return pct+' · '+(drawPutt()?direction(t):shotLabel(t))+(t.contactX!=null?' · Locked':'')+' · Release'
}
function drawGuide(c,lens,origin,points=[],reading=null){
 const {x,y,r,full,shifted}=origin,armed=points.length>0;
 const side=shifted||x<lens.w*.5+1?1:-1;
 const gold='#ffd371',dark='#082c26',mint='#a5ffde';
 const ink=reading?.phase==='through'?mint:gold;
 c.save();c.lineJoin=c.lineCap='round';
 function line(ps,color,width,dashes=[]){
   c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dashes);c.beginPath();
   for(let [u,v] of ps)c.lineTo(u,v);
   c.stroke();c.setLineDash([])
 }
 function chip(cx,cy,text,bg,fg){
   c.font='bold 12px system-ui';c.textAlign='center';c.textBaseline='middle';
   const w=c.measureText(text).width+20;
   cx=cl(cx,w/2+6,lens.w-w/2-6);cy=cl(cy,14,lens.h-14);
   c.fillStyle=bg;c.beginPath();c.roundRect(cx-w/2,cy-12,w,24,12);c.fill();
   c.fillStyle=fg;c.fillText(text,cx,cy+.5)
 }
 if(!armed){
   const a=r+6;
   c.strokeStyle=gold;c.lineWidth=2.4;
   for(const start of [.84,1.84]){
     c.beginPath();c.arc(x,y,a,(start-.13)*pi,(start+.13)*pi);c.stroke()
   }
   if(shifted){c.fillStyle=dark;c.beginPath();c.arc(x,y,17,0,pi*2);c.fill()}
   const cx=x+side*(r+22);
   line([[cx-5,y+2],[cx,y+7],[cx+5,y+2]],dark,5);
   line([[cx-5,y+2],[cx,y+7],[cx+5,y+2]],gold,2.6);
   chip(x+side*(r+64),y+3,shifted?'Pull here':'Pull',dark,gold);
 }else{
   const tx=x+side*54,target=drawTarget(),targetY=y+full*target;
   const track=[[tx,y],[tx,y+full*1.1]];
   line(track,dark,11);line(track,'#669b88',2);
   if(reading)line([[tx,y],[tx,y+full*reading.power]],ink,6);
   for(const q of [.25,.5,.75,1]){
     const ty=y+q*full;
     line([[tx-4,ty],[tx+4,ty]],'#fff',1.4)
   }
   line([[x,targetY],[tx,targetY]],'#092723aa',3,[3,5]);
   line([[x,targetY],[tx,targetY]],gold,1.5,[3,5]);
   line([[tx-9,targetY],[tx+9,targetY]],dark,7);
   line([[tx-9,targetY],[tx+9,targetY]],gold,3);
   chip(tx+side*42,targetY,R(target*100)+'%',gold,dark);
   chip(tx+side*38,y-20,reading?R(reading.power*100)+'%':'Pull',dark,ink);
   let top=y-62;
   if(!drawPutt()){
     const {stock,high}=LinksEngine.drawZones,rise=drawRise(y,c.canvas===$('drawPractice'));
     const guideX=shifted?window.LinksHinge.left-26:x-side*53;
     // A line marks the start of each zone. Space only the text on
     // short screens, so each threshold stays true to finger travel.
     top=y-high*rise;
     let last=Infinity;
     for(const [height,label,tj] of [[0,'Low',-1],[stock,'Stock',0],[high,'High',1]]){
       const yy=y-height*rise,cy=M.min(last-27,yy);
       last=cy;
       line([[guideX,cy],[x-side*18,yy],[x-side*8,yy]],'#fff9',1.4,[3,4]);
       const selected=reading?.traj===tj;
       chip(guideX-side*20,cy,label,selected?mint:dark,selected?dark:'#fff')
     }
   }
   const tip=points[points.length-1];
   line([[x,y+full*1.1],[x,top]],'#fff9',1.8,[4,6]);
   line([[x-6,top+7],[x,top],[x+6,top+7]],'#fff',2);
   const coords=points.map(p=>[p.x,p.y]);
   const turn=reading?.bottom??coords.reduce((j,p,i)=>p[1]>coords[j][1]?i:j,0);
   const finish=reading?.peak??coords.length-1;
   line(coords,'#08231f90',7);line(coords.slice(0,turn+1),gold,3.5);
   line(coords.slice(turn,finish+1),ink,3.5);
   const endInk=reading?.spin?'#9de5ff':ink;
   line(coords.slice(finish),endInk,3.5);
   c.fillStyle=endInk;c.beginPath();c.arc(tip.x,tip.y,5,0,2*pi);c.fill()
   if(reading?.contactX!=null){
     // Keep the sampled crossing visible after the finger moves away.
     const cx=reading.contactX;
     c.beginPath();c.arc(cx,y,7,0,2*pi);c.fillStyle=dark;c.fill();
     c.strokeStyle=mint;c.lineWidth=2;c.stroke();
     line([[cx-3,y],[cx-1,y+2],[cx+3,y-2]],mint,2)
   }
   if(reading?.spin){
     const [xx,yy]=coords[finish],angle=M.atan2(tip.y-yy,tip.x-xx);
     for(const sign of [-1,1])line([[tip.x,tip.y],[tip.x-11*M.cos(angle+.58*sign),tip.y-11*M.sin(angle+.58*sign)]],endInk,3)
   }
 }
 c.restore()
}
function strokeOverlay(lens){
 const cv=$('field'),origin=drawOrigin(lens),c=cv.getContext('2d');
 if(+cv.dataset.ballX!==origin.x||+cv.dataset.ballY!==origin.y||+cv.dataset.pull!==origin.full){
   cv.dataset.rise=drawRise(origin.y,false);cv.dataset.ballX=origin.x;cv.dataset.ballY=origin.y;cv.dataset.pull=origin.full
 }
 if(phase==='trace'&&drag){
   drawGuide(c,lens,{...origin,...drag.p,full:drag.max},tracePoints,drag.reading)
 }else drawGuide(c,lens,origin)
}
// Process a high-rate pen or finger path once per event. Use the same
// samples for the preview, contact and practice readout.
function samples(cv,e,points){
 const events=e.getCoalescedEvents?.()||[],box=cv.getBoundingClientRect();
 for(const pt of [...events,e]){
   const x=pt.clientX-box.left,y=pt.clientY-box.top,last=points[points.length-1];
   if(!last||x!==last.x||y!==last.y)points.push({x,y})
 }
}

function local(cv,e){let box=cv.getBoundingClientRect();return {x:e.clientX-box.left,y:e.clientY-box.top,t:now()}}
for(let cv of [$('field'),$('plan')]){
 let main=cv===$('field');
 cv.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||busy()||game.s.done||drag||changingHole||onHome)return;
  e.preventDefault();clear();let p=local(cv,e),lens=main?L:mapLens;
  if(!lens)return;
  cv.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,lens,p,cv,a:ang(game.s.ball,game.s.lineAim)};
  if(main&&view==='ball'&&!look&&control()==='trace'){
   const origin=drawOrigin(lens);
   // A thumb can land either side of the ball, including across a
   // hinge. In this area even a slanted start belongs to the swing.
   const near=M.abs(p.y-origin.y)<M.max(72,lens.h*.18)&&
     (M.abs(p.x-origin.x)<M.max(108,lens.w*.22)||M.abs(p.x-origin.gripX)<52);
   if(near)beginDraw();
   else drag.pending=true
  }
 };
 function beginDraw(){
  tracePoints=[drag.p];drag.pending=false;drag.max=pullLength(drag.lens.h,drag.p.y);phase='trace';ui();
  drawStats(cv,null);$('hint').textContent=drawCall(null);draw({hide:true})
 }
 // Process the pull before a batched return can hide it. Reserve a
 // little horizontal travel for thumb drift. Short aim swipes still
 // commit on release, while deliberate pans get continuous feedback.
 function resolveStart(e,releasing=false){
  const points=[];
  samples(cv,e,points);
  for(const p of points){
   const dx=M.abs(p.x-drag.p.x),dy=p.y-drag.p.y;
   if(dy>=7&&dy*2>=dx){beginDraw();return}
   if(dx>2*M.abs(dy)&&(dx>=36||(releasing&&dx>=22))){
    drag.pending=false;return
   }
  }
 }
 function aimAt(p){
  let {lens,a,p:start}=drag,b=game.s.ball;
  if(!drag.line){
   drag.line=game.s.lineAim.slice();drag.source=game;drag.originalPower=game.s.power
  }
  if(main&&view==='ball'&&!put()){
   let x=M.abs(start.x-p.x)>4?p.x-start.x:p.x-lens.w/2;
   game.aim(point(b,a+x/lens.w*.6,0,M.max(10,game.left())))
  }else{
   let q=lens.world(p.x,p.y);if(q&&D(b,q)>.2)game.aim(q)
  }
 }
 cv.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||drag.cv!==cv)return;
  let p=local(cv,e);
  if(drag.pending){resolveStart(e);if(drag.pending)return}
  if(phase==='trace'){
   samples(cv,e,tracePoints);
   const t=drag.reading=drawReading(tracePoints,drag.max);
   nowPower=t?.power??null;$('hint').textContent=drawCall(t);
   drag.prediction=t?game.drawPreview(t):null;
   drawStats(cv,t,drag.prediction);
   if(put()&&nowPower!=null)$('carry').textContent=R(nowPower*100)+'%';
   let returned=cl((p.y-drag.p.y)/(drag.max*M.max(t?.power||0,.2)),.18,1);
   draw({load:(nowPower||0)*(t?.phase==='through'?returned:1),hide:true});return
  }
  aimAt(p);refresh(false)
 };
 cv.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId||drag.cv!==cv)return;
  let p=local(cv,e);
  if(drag.pending){
   resolveStart(e,true);
   if(drag.pending&&M.hypot(p.x-drag.p.x,p.y-drag.p.y)>6){drag=null;return}
  }
  if(phase==='trace'){
   samples(cv,e,tracePoints);const t=drawReading(tracePoints,drag.max);
   if(!t||t.phase!=='through'){cancel('No stroke · Pull down, then sweep up');return}
   freeze={line:game.s.lineAim.slice(),power,pace,shape:game.s.shape,traj:game.s.traj};
   const prediction=game.drawPreview(t);
   if(put()){
    const start=startLine(t);
    hit({power:t.power,grade:t.g,start},R(t.power*100)+'% pace · '+direction(t),prediction);return
   }
   game.s.shape=t.shape;game.s.traj=t.traj;
   hit({power:t.power,grade:t.g,start:t.start,spin:t.spin,spinSide:t.spinSide,spinStrength:t.spinStrength},
     R(t.power*100)+'% · '+shotLabel(t)+' · Start '+direction(t)+' · Path '+shortAngle(t.pathDeg),prediction)
  }else{aimAt(p);drag=null;refresh()}
 };
 cv.onpointercancel=cv.onlostpointercapture=e=>{if(drag&&drag.id===e.pointerId&&drag.cv===cv)cancel()}
}
document.addEventListener('keydown',e=>{
 if(onHome||changingHole||$('sheet').open||!game||phase==='tour')return;
 if(e.code==='KeyF'&&!busy()&&!e.repeat){tour();return}
 if(e.code==='Escape'){if(drag)cancel();else if(look&&!busy())setLook(false);else if(demonstrating)stopDemo();else if(phase==='flight')auto?.();else if(busy())cancel();else if(view!=='ball')go('ball');return}
 if(e.code==='KeyR'&&!busy()&&clip&&!look){e.preventDefault();replay();return}
 if(e.code==='Space'&&film?.replay){e.preventDefault();if(!e.repeat)$('pauseReplay').onclick();return}
 if(phase==='face'&&steering&&e.code.startsWith('Arrow')){
  e.preventDefault();steering.dx+=e.code==='ArrowLeft'?-5:e.code==='ArrowRight'?5:0;steering.dy+=e.code==='ArrowUp'?-5:e.code==='ArrowDown'?5:0;return
 }
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();steer((e.code==='ArrowLeft'?-1:1)*(put()?.55:1));return}
 if(!['Space','Enter'].includes(e.code)||e.target.closest('button:not(#swing)'))return;
 e.preventDefault();if(e.repeat)return;keyHeld=true;doSwing()
});
document.addEventListener('keyup',e=>{if(['Space','Enter'].includes(e.code)&&keyHeld){e.preventDefault();keyHeld=false;release()}});
window.addEventListener('blur',()=>{actionPress=null;nativeClick=false;mainPointer=null;keyHeld=false;if(game&&!onHome&&(drag||busy())&&phase!=='tour'&&(demonstrating||phase!=='flight'))cancel()});
const modal=$('sheet');
function show(title,markup){
 stopAdvance();
 clear();$('title').textContent=title;$('inside').innerHTML=markup;if(!modal.open)modal.showModal();modal.scrollTop=0
}
$('close').onclick=()=>modal.close();
// A tap that opened the guide on pointerdown can finish over the new
// backdrop on mobile. Only dismiss if the tap started on that backdrop.
function outsideSheet(e){
 const b=modal.getBoundingClientRect();
 return e.target===modal&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)
}
let backdrop=false;
modal.onpointerdown=e=>{backdrop=outsideSheet(e)};
modal.onclose=modal.onpointercancel=()=>{backdrop=false};
modal.onclick=e=>{if(backdrop&&outsideSheet(e))modal.close();backdrop=false};
function options(items,sel,attr='index'){return items.map((s,i)=>'<button data-'+attr+'="'+i+'" class="'+(i===sel?'selected':'')+'">'+s+'</button>').join('')}
function courses(idx=packIndex){
 const c=PACKS[idx],tee=c.tees.find(t=>t.id===c.defaultTee)||c.tees[0];
 show('Choose a hole','<label class="packPicker">Course<select id="packPick">'+PACKS.map((k,i)=>'<option value="'+i+'"'+(i===idx?' selected':'')+'>'+k.shortName+'</option>').join('')+'</select></label><b>'+tee.name+' tees</b><small> · '+c.holes.length+' mapped holes</small><div class="grid holes">'+c.holes.map((h,i)=>'<button data-hole="'+h.n+'" class="'+(hole===h.n&&idx===packIndex?'selected':'')+'">'+h.n+'<small>P'+h.par+'</small></button>').join('')+'</div><small>Choosing a hole starts it over. Yardages on the card can differ from the mapped line to the pin.</small>');
 $('packPick').onchange=e=>courses(+e.target.value);
 $$('[data-hole]').forEach(b=>b.onclick=()=>LinksLoad(idx,()=>{Career.leave();modal.close();start(idx,+b.dataset.hole)}))
}
$('course').onclick=()=>courses();
function bag(){
 Bag.open(game,show,temporary=>{modal.close();if(view==='carry')go('carry');else refresh();if(temporary)toast('Bag changes for this session only')})
}
$('bag').onclick=bag;
function setup(){
 let s=game.s;
 if(put()){game.aim(game.hole.pin);refresh();return}
 show('Shot setup','<div class="row"><b>Power</b><b id="powerText"></b></div><input id="range" type="range" min="15" max="110" value="'+R(power*100)+'" aria-label="Target power"><div class="grid">'+options(['Half','¾ power','Full'],[.5,.75,1].indexOf(power),'preset')+'</div><h3>Shape</h3><div class="grid">'+options(['Draw','Straight','Fade'],M.sign(s.shape)+1,'shape')+'</div><h3>Flight</h3><div class="grid">'+options(['Low','Stock','High'],s.traj+1,'height')+'</div><p id="estimated"></p><button id="resetLine" style="width:100%">Restore original aim</button><button id="done" class="gold">Done</button><p>Tempo, Strike and Shape dial use selected power. Draw reads power and shape from your stroke.</p>');
 function sync(){let F=shot();$('powerText').textContent=R(power*100)+'%';$('range').value=R(power*100);$('estimated').textContent=R(F.carryW)+' yd carry · '+game.lieName(F.land,F.lieLand)+' · '+R(D(F.end,game.hole.pin))+' yd left after roll';refresh()}
 function list(group,act){let items=$$('[data-'+group+']');items.forEach((b,i)=>b.onclick=()=>{act(i);items.forEach(v=>v.classList.toggle('selected',v===b));sync()})}
 $('range').oninput=e=>{power=e.target.value/100;$$('[data-preset]').forEach(b=>b.classList.remove('selected'));sync()};
 list('preset',i=>power=[.5,.75,1][i]);list('shape',i=>s.shape=(i-1)*2);list('height',i=>s.traj=i-1);
 $('resetLine').onclick=()=>{game.aim(firstLine);sync()};$('done').onclick=()=>{modal.close();if(view==='carry')go('carry')};sync()
}
$('setup').onclick=()=>put()?puttPace():setup();$('target').onclick=setup;
function puttPace(){
 if(!put()||game.s.done||busy())return;
 show('Read the putt','<button class="option" id="ladderRead">'+icon('flag')+'<span><b>Putting ladder</b><small>Nine rolls · View your misses and best scores.</small></span></button><div class="eyebrow">Simulated green · '+(game.left()*3).toFixed(1)+' ft to cup</div><p>Set your line by tapping the green. Change pace to see how far the ball rolls and how much it turns.</p><div class="row"><b>Pace</b><b id="paceText"></b></div><input id="speed" type="range" min="35" max="110" value="'+R(pace*100)+'" aria-label="Putt pace"><p id="leave"></p><button class="gold" id="rollStyle">Use Line &amp; pace</button><p>Tempo and Draw set pace during your stroke. Break and speed are simulated for practice.</p><h3>Reading the green</h3><p>Use the button above the green to cycle Flow, Contours and Clean. Beads run downhill and move faster on steeper slopes. Amber marks higher ground and teal marks lower ground. Gold shows the start line. White predicts the roll.</p>');
 const read=()=>{let p=+$('speed').value/100,F=game.preview(p);$('paceText').textContent=R(p*100)+'%';$('leave').textContent=F.holed?'Predicted to drop on this line':(F.carry*3).toFixed(1)+' ft roll · '+(D(F.end,game.hole.pin)*3).toFixed(1)+' ft from cup'};
 $('ladderRead').onclick=training;$('speed').oninput=read;read();
 $('rollStyle').onclick=()=>{puttMode='pace';pace=+$('speed').value/100;modal.close();go('ball',true)}
}
function choose(){
 const p=put(),options=choices();
 show(p?'Putting style':'Swing style',Object.entries(options).map(([id,[label,desc]])=>'<button data-style="'+id+'" class="option '+(id===control()?'selected':'')+'">'+icon(id)+'<span><b>'+label+'</b><small>'+desc+'</small></span></button>').join('')+(p?impactChoice():'<p>Your putting choice is separate from your full swing.</p>'));
 if(p)bindImpact();
 $$('[data-style]').forEach(b=>b.onclick=()=>{if(p){puttMode=b.dataset.style;pace=1}else{mode=b.dataset.style;practice=false}modal.close();ui();draw()})
}
$('swingMode').onclick=choose;
function guide(pad=false){
 const putting=onHome?pad===true:put();
 const modes=onHome?'<div class="practiceChoice" role="group" aria-label="Practice stroke">'+
   '<button id="padShot" aria-pressed="'+!putting+'">Shot</button><button id="padPutting" aria-pressed="'+putting+'">Putt</button></div>':'';
 show('Draw to hit',modes+'<div class="eyebrow">Practice · No stroke counted</div>'+
   '<p>Start near the ball and pull down to the gold mark for '+(putting?'pace':'power')+', then sweep up and release. Lift on the way back to cancel.</p>'+
   '<canvas id="drawPractice" aria-label="Try drawing a stroke here without taking a shot"></canvas>'+
   '<output id="drawFeedback" aria-live="polite">Try a stroke here</output>'+
   '<button id="goPlay" class="gold">'+(onHome?'Back to Links':'Back to play')+'</button>'+
   (putting?impactChoice():
   '<p><b>Aim</b> Swipe sideways above the ball or use the arrows. Pull down to lock your aim and swing.</p>'+
   '<p><b>Draw ↗</b> Swing through to the right. Take it back left for more draw. <b>Fade ↖</b> Reverse both moves. A big angle can hook or slice.</p>'+
   '<p><b>Low, stock or high</b> Cross the ball for Low, sweep nearly halfway up for Stock or reach the top band for High. Your highest point sets the flight. A short return below the ball punches out.</p>'+
   '<p><b>Backspin ↙ ↓ ↘</b> Reach Stock or High, then flick down. A longer flick adds bite. Angle it toward the side you want the ball to check. Clean irons and wedges can spin back on the green.</p>'));
 if(putting)bindImpact();
 if(onHome){
   $('padShot').onclick=()=>guide(false);
   $('padPutting').onclick=()=>guide(true)
 }
 const cv=$('drawPractice'),out=$('drawFeedback');
 let active=null,points=[],full;
 function render(t){
   const w=cv.clientWidth,h=cv.clientHeight,ratio=M.min(2,window.devicePixelRatio||1);
   cv.width=R(w*ratio);cv.height=R(h*ratio);
   const c=cv.getContext('2d');c.scale(cv.width/w,cv.height/h);
   const x=w*.5,y=h*(putting?.5:.68);
   cv.dataset.rise=drawRise(y,true);
   cv.dataset.ballX=x;cv.dataset.ballY=y;cv.dataset.pull=full||pullLength(h,y);
   drawStats(cv,t);
   c.fillStyle='#fff';c.beginPath();c.arc(x,y,12,0,pi*2);c.fill();
   drawGuide(c,{w,h},{x,y,r:12,...points[0],full:full||pullLength(h,y)},points,t)
 }
 cv.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||active!==null)return;
   e.preventDefault();active=e.pointerId;cv.setPointerCapture(active);
   points=[local(cv,e)];full=pullLength(cv.clientHeight,points[0].y);
   out.textContent=drawCall(null);render()
 };
 cv.onpointermove=e=>{
   if(e.pointerId!==active)return;
   samples(cv,e,points);const t=drawReading(points,full,true);
   render(t);out.textContent=drawCall(t)
 };
 function finish(e){
   if(e.pointerId!==active)return;
   active=null;
   samples(cv,e,points);
   const t=e.type==='pointerup'?drawReading(points,full,true):null;
   out.textContent=t?.phase==='through'?R(t.power*100)+'% · '+(putting?'':shotLabel(t)+' · ')+direction(t)+(putting?'':' · Path '+shortAngle(t.pathDeg))+' · '+formatGrade(t.g):'Canceled · Try again';
   if(t?.phase!=='through')points=[];
   render(t);full=0;points=[]
 }
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=finish;
 $('goPlay').onclick=()=>modal.close();
 render()
}

function lab(){
 const checked=x=>x?' checked':'';
 const link=(id,glyph,label,note)=>'<button id="'+id+'"><b>'+icon(glyph)+label+'</b><small>'+note+'</small></button>';
 show('Links · Swing Lab','<div class="eyebrow">'+game.course.name+' · '+PACKS.length+' courses · '+PACKS.reduce((sum,c)=>sum+c.holes.length,0)+' holes</div>'+
 '<button id="linksMenu" class="option">'+icon('crest')+'<span><b>Links home</b><small>Choose a course or mode, or return to this hole.</small></span></button>'+
 '<label><input type="checkbox" id="autoHoles"'+checked(autoHoles)+'>Auto-advance to the next hole after 5 seconds</label>'+
 (window.LinksElevation?.tilt(LinksElevation.hole(game.course.id,hole))?'<label><input type="checkbox" id="realGreens"'+checked(LinksElevation.on())+'>Real green tilt from USGS elevation (beta) · Restarts this hole</label>':'')+
 '<div class="labNav">'+
 (!put()&&!game.s.done?link('takeTour','air','Flyover','Tap to plan a landing')+link('compareBag','chart','Compare clubs','100 shots per club'):'')+
 link('training','flag','Putting ladder','9 putts · 10 to 20 ft')+
 link('plans','pen','Notebook',Notebook.has(game)?'See your saved plan':'Save a line and notes')+
 link('career','cup','Career',Career.badge(game)||'Tournaments & records')+
 link('conditions','wind','Conditions',game.s.weather.label+' · '+game.s.wind.mph+' mph')+
 link('myBag','crest','My bag','Playing yardages & edits')+
 link('classic','flag','Classic Links','Daily challenge & older scores')+
 (clip?link('lastShot','replay','Replay','Last shot · ¼× to 1×'):link('demoLink','play',put()?'Putt read':'Demo',put()?'Review pace and line':'Watch a full swing'))+'</div>'+
 '<h3>Flight camera</h3><div class="grid" id="angles">'+Object.entries(Cinema.modes).map(([id,label])=>'<button data-cam="'+id+'" class="'+(id===track?'selected':'')+'">'+label+'</button>').join('')+'</div>'+
 (!put()&&!game.s.done?'<button class="option" id="slowDemo">'+icon('play')+'<span><b>Slow-motion demo</b><small>See a practice swing through impact. No stroke counted.</small></span></button>':'')+
 '<button class="option" id="styles" >'+icon(control())+'<span><b>Choose '+(put()?'a putting style':'a swing')+'</b><small>'+choices()[control()][0]+' selected</small></span></button>'+
 '<button class="option" id="practiceGreen">'+icon('flag')+'<span><b>'+(greenDrill?'Return to tee':'Putting practice')+'</b><small>'+(greenDrill?'Restart this hole.':'Start at '+drillFeet+' ft where the green allows. Resets this hole.')+'</small></span></button>'+
 '<div class="grid" aria-label="Practice distances">'+[5,10,15,20,30,45].map(ft=>'<button data-length="'+ft+'" class="'+(ft===drillFeet&&greenDrill?'selected':'')+'">'+ft+' ft</button>').join('')+'</div><p>Pick a distance to start a new putt. Repeat to change angle. Small greens use the longest available line up to your target.</p>'+
 '<button class="option" id="compare">'+icon('map')+'<span><b>Scout the hole</b><small>Check mapped hazards, landing space and camera views.</small></span></button>'+
 '<button class="option" id="another">'+icon('flag')+'<span><b>Course &amp; hole</b><small>Change holes or replay this one.</small></span></button>'+
 '<h3>Tempo</h3><p>Hold until the marker reaches gold. Lift to change direction. Tap as it crosses the second gold zone. The return takes about a third of your backswing time. If you miss the tap completely, the shot cancels.</p>'+
 '<label><input id="practice" type="checkbox"'+checked(practice)+'>Rehearse a full Tempo swing without a stroke</label><label><input id="slow" type="checkbox"'+checked(light)+'>Slower Tempo cues</label><label><input id="sound" type="checkbox"'+checked(sound)+'>Club sounds and timing cues</label><label><input id="ambientToggle" type="checkbox"'+checked(ambience)+'>Course sounds · Wind, birds, surf and rain</label>'+
 (game.s.shots.length?'<button id="reviewShots" class="option">'+icon('chart')+'<span><b>Shot review</b><small>Trace each shot and see its finish.</small></span></button>':'')+
 '<h3>Shots on this hole</h3>'+(hist.length?hist.map(v=>'<p><b>'+v.style+' · '+v.club+' · '+v.grade+'</b><br>'+(v.style.startsWith('Putt')?(v.carry*3).toFixed(1)+' ft roll':v.carry+' yd carry')+' · '+cap(v.lie)+'<br>'+v.detail+'</p>').join(''):'<p>Take a swing to see contact, distance and lie. Retries stay here for comparison.</p>')+
 '<hr><small>Use Carry or Green to look ahead. The dotted oval estimates spread and the small gold dot marks the finish. The grass depth is estimated from mapped fairway and green edges. Elevation, weather, green breaks and scenery are simulations. Check real distances on the course. Career results, plans and game bag edits stay in this browser, separate from your real rounds and bag. Course geometry © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>.</small>');
 $('linksMenu').onclick=home;
 if($('realGreens'))$('realGreens').onchange=e=>{if(!LinksElevation.set(e.target.checked))toast('Could not save this setting');modal.close();start(packIndex,hole)};
 $('autoHoles').onchange=e=>{
   autoHoles=e.target.checked;
   try{localStorage.setItem('links:auto-holes',autoHoles?'on':'off')}
   catch{toast('Saved for this session only')}
 };
 if($('reviewShots'))$('reviewShots').onclick=reviewHole;
 $('practice').onchange=e=>{practice=e.target.checked;if(practice)mode='tempo';ui();draw()};$('sound').onchange=e=>{
   sound=e.target.checked;CourseSound.enable(sound,ambience);audioReady();tone(590)
 };
 $('ambientToggle').onchange=e=>{
   ambience=e.target.checked;
   if(ambience){sound=true;$('sound').checked=true}
   CourseSound.enable(sound,ambience);audioReady();CourseSound.scene(game)
 };
 $('slow').onchange=e=>light=e.target.checked;
 $('career').onclick=career;$('conditions').onclick=weather;
 $('training').onclick=training;$('plans').onclick=notebook;
 if($('takeTour')){$('takeTour').onclick=tour;$('compareBag').onclick=()=>strategy()}
 $('myBag').onclick=bag;$('classic').onclick=()=>LinksHost.classic();
 if(clip)$('lastShot').onclick=replay;
 else $('demoLink').onclick=()=>put()?puttPace():demo();
 if($('slowDemo'))$('slowDemo').onclick=()=>demo(true);
 $$('[data-cam]').forEach(b=>b.onclick=()=>{setTrack(b.dataset.cam);$$('[data-cam]').forEach(btn=>btn.classList.toggle('selected',btn===b))});
 $('practiceGreen').onclick=()=>{Career.leave();modal.close();start(packIndex,hole,false,!greenDrill)};
 $$('[data-length]').forEach(b=>b.onclick=()=>{drillFeet=Number(b.dataset.length);drillSide=greenDrill?(drillSide+1)%8:0;Career.leave();modal.close();start(packIndex,hole,false,true)});
 $('styles').onclick=choose;$('another').onclick=()=>courses();$('compare').onclick=compare
}
$('lab').onclick=$('info').onclick=lab;
function compare(){
 if(game.s.done){courses();return}
 let views=put()?['ball','green','map']:['ball','carry','green','map'];
 show('Scout the hole','<div class="eyebrow">'+game.course.name+' · Hole '+hole+'</div>'+(!put()?'<div class="prepTools"><button id="scoutFlight">'+icon('air')+'Flyover</button><button id="scoutTest">'+icon('chart')+'Compare</button><button id="scoutNote">'+icon('pen')+'Save plan</button></div><div class="scoutHeader"><strong>Stock carry</strong><small>Tap a club to test</small></div><div class="profiles">'+game.bag.map((c,i)=>'<button data-stockclub="'+i+'" aria-pressed="false"><b>'+c.id+'</b><small>'+R(c.carry)+' yd</small></button>').join('')+'</div><div id="probe"><input id="myCarry" type="range" aria-label="Test a carry distance in yards" min="5" max="450" value="'+cl(R(D(game.s.ball,shot().land)),5,450)+'"><b id="carryLabel"></b><button id="stock">Reset</button></div><small id="probeNote">Game shot with simulated weather and slopes. Test stock yardages above or slide to check a flat carry.</small><div id="details">'+Scout.html(game,shot())+'</div>':'')+'<p>Choose a view. Your club, line and power stay put.</p><div class="gallery">'+views.map(v=>'<button data-look="'+v+'"><canvas></canvas><b>'+cap(v)+'</b></button>').join('')+'</div>');
 let F=shot();
 if(!put()){
   const b=game.s.ball,aim=ang(b,F.land),dist=R(D(b,F.land));
   $('carryLabel').textContent=dist+' yd';
   $('scoutFlight').onclick=tour;$('scoutTest').onclick=()=>strategy();$('scoutNote').onclick=notebook;
   const chips=$$('[data-stockclub]');
   function testCarry(d,club=null){
    const p=point(b,aim,0,d);
    chips.forEach((el,i)=>el.setAttribute('aria-pressed',club===game.bag[i]));
    $('carryLabel').textContent=R(d)+' yd';
    $('probeNote').textContent=(club?club.name+' · '+club.source+' · ':'')+'Map only. No wind, elevation, lie penalty or roll. Your shot stays set.';
    $('details').innerHTML=Scout.html(game,{land:p,end:p,lieLand:game.lie(p),probe:true})
   };
   $('myCarry').oninput=()=>testCarry(+$('myCarry').value);
   chips.forEach((el,i)=>{
    el.onclick=()=>{const c=game.bag[i];$('myCarry').value=R(c.carry);testCarry(c.carry,c)}
   });
   $('stock').onclick=()=>{
     chips.forEach(el=>el.setAttribute('aria-pressed','false'));
     $('myCarry').value=cl(dist,5,450);$('carryLabel').textContent=dist+' yd';
     $('probeNote').textContent='Game shot with simulated weather and slopes. Test stock yardages above or slide to check a flat carry.';$('details').innerHTML=Scout.html(game,F)
   }
 }
 $$('[data-look]').forEach(b=>{
 let v=b.dataset.look;
 paint(b.querySelector('canvas'),planWorld,viewCamera(game,v,F,ang(game.s.ball,game.s.lineAim),high),v,F,{hide:true});
 b.onclick=()=>{modal.close();go(v)}
 });planWorld.signature=''
}
// Defer heavy terrain work until a course is chosen. Only the host can
// read the saved location. A game gets the straight-line miles by course.
let onHome=false,homeRequest=0;
function menuCourses(){
 const miles=LinksHost.distances?.()||{};
 return PACKS.map((pack,index)=>({
   index,id:pack.id,name:pack.name,holes:pack.holes.map(({n,par})=>({n,par})),
   miles:Number.isFinite(miles[pack.id])?miles[pack.id]:null
 })).sort((a,b)=>(a.miles??Infinity)-(b.miles??Infinity)||a.name.localeCompare(b.name))
}
function revealCourse(){
 onHome=false;LinksHome.close();$('app').inert=false;
 $('app').removeAttribute('aria-hidden');
 $('loading').hidden=true
}
function home(){
 if(game&&busy())return;
 stopAdvance();
 modal.close();clear();CourseSound.stop();onHome=true;
 $('app').inert=true;$('app').setAttribute('aria-hidden','true');$('loading').hidden=true;
 const courses=menuCourses(),current=game?packIndex:courses.find(c=>c.miles!==null)?.index??null;
 const oldHole=game?hole:null;
 const leave=()=>{homeRequest++;LinksHost.leave()},classic=()=>{homeRequest++;LinksHost.classic()};
 async function chooseGame(action,idx,n){
   if(!onHome)return;
   const request=++homeRequest;
   if(action==='guide'){$('lhMessage').textContent='';guide();return}
   if(action==='resume'&&game){
     revealCourse();CourseSound.scene(game);cam=targetCam();ui();draw();
     if(game.s.done)report(greenDrill?'Putt complete':scoreName(),game.s.strokes+' strokes',0);
     return
   }
   const entry=courses.find(c=>c.index===Number(idx));
   const msg=$('lhMessage');
   if(idx==null||!entry){if(msg)msg.textContent='Choose a course to continue.';return}
   if(msg)msg.textContent='Opening '+entry.name+'…';
   try{await LinksCourses.ensure(entry.index)}
   catch{
     if(request===homeRequest&&onHome&&msg)msg.textContent='Map unavailable. Try another course or reconnect.';
     return
   }
   if(request!==homeRequest||!onHome)return;
   // A second course or hole may have been chosen while the map loaded.
   if(!$('lhPicker')?.hidden||$('linksHome')?.dataset.current!==String(entry.index)||Number($('lhHole')?.value)!==Number(n)){
     if(msg)msg.textContent='';
     return
   }
   const next=entry.holes.find(h=>h.n===Number(n))?.n??entry.holes[0].n;
   Career.leave();Trainer.leave();look=false;$('app').classList.remove('look');
   revealCourse();
   start(entry.index,next,false,action==='practice');
   if(action==='play'||action==='practice')arrive();
   else ({trainer:training,career,tour,strategy,notebook,bag,weather,lab})[action]?.()
 }
 LinksHome.open({courses,current,hole:oldHole,resume:!!game,launch:chooseGame,leave,classic})
}
async function init(){
 // Show the running app build, supplied by the host. No tag when unknown.
 document.documentElement.dataset.linksVersion=/^v\d+$/.test(LinksHost.build||'')?LinksHost.build:'';
 if(!PACKS.length)throw Error('No playable maps');
 setBook(book);
 const direct=['putt','swing','fly','strategy','trainer','notes','career','bag','conditions','compare','demo','watch','view'].some(k=>params.has(k));
 if(!direct)home();
 else{
   const choices=menuCourses();
   let idx=choices.find(c=>c.miles!==null)?.index??0;
   try{await LinksCourses.ensure(idx)}
   catch(error){
     let fallback=-1;
     for(const c of choices){
       if(c.index===idx)continue;
       try{
         if(!LinksCourses.ready(c.index)&&!await LinksHost.available(c.id))continue;
         await LinksCourses.ensure(c.index);fallback=c.index;break
       }catch{}
     }
     if(fallback<0)throw error;
     idx=fallback
   }
   start(idx,PACKS[idx].holes[0].n,true,params.has('putt'));
   if(params.has('fly'))tour();else if(params.has('strategy'))strategy();else if(params.has('trainer'))training();else if(params.has('notes'))notebook();else if(params.has('career'))career();else if(params.has('bag'))bag();else if(params.has('conditions'))weather();else if(params.has('compare'))compare();else if(params.has('demo'))lab();else if(params.has('watch'))demo(params.get('watch')==='slow')
 }
 resumeAmbient();LinksHost.ready();
 window.addEventListener('linksgeometrychange',()=>{if(onHome)return;if(phase==='trace')cancel();else if(!busy()&&game)draw()});
 new ResizeObserver(()=>{if(onHome)return;if(phase==='trace')cancel();if(!busy()&&game){cam=targetCam();draw()}}).observe($('stage'))
}

if(window.LinksHost)document.fonts.ready.then(()=>requestAnimationFrame(()=>init().catch(e=>{console.error(e);LinksHost.fail()})));
})();
