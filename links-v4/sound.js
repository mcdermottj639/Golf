// The entire course mix is synthesized locally. A gesture unlocks the audio context.
// Its private noise stream never consumes the engine's shot-dispersion randomness.
(()=>{
 'use strict';
 const {sin,PI,exp,min,max,sqrt,imul}=Math,rate=24000,tau=2*PI;
 let ctx=null,enabled=true,ambient=false,away=false,seed=0xb916,callTimer=null,chirp=null;
 let rolling=null,lastCup=null;
 let scene={coast:false,wind:0,rain:false,wet:false};
 const cache=new Map(),fx=new Set(),beds=new Map();
 const clamp=(n,a=0,b=1)=>min(b,max(a,n));
 const rnd=()=>((seed=(imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const noise=()=>rnd()*2-1;
 const visible=()=>!away&&!window.document?.hidden;
 const audible=()=>enabled&&visible()&&ctx?.state==='running';
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const soft=a=>a.lieLand==='green'&&a.ground?['Soft','Damp','Wet'].includes(a.ground):scene.wet;
 // Frequencies and envelopes are rendered at a common rate. AudioBufferSource
 // handles device resampling. Short one-shots stay out of the animation loop.
 function buffer(key,seconds,render,stereo=false,loop=false){
  if(cache.has(key))return cache.get(key);
  const n=Math.ceil(seconds*rate),b=ctx.createBuffer(stereo?2:1,n,rate);
  for(let ch=0;ch<b.numberOfChannels;ch++){
   const p=b.getChannelData(ch);
   render(p,ch);
   if(loop)continue;
   // Fade the ends. One-shots stay dry: an open fairway returns no slap echo.
   for(let i=n-1;i>=0;i--)p[i]=clamp(p[i],-.96,.96)*min(1,i/9,(n-1-i)/150)
  }
  if(key)cache.set(key,b);
  return b
 }
 function ring(p,start,freq,amp,decay,bend=0){
  const from=Math.round(start*rate),end=min(p.length,from+Math.ceil(decay*rate*8));
  let phase=0,x=amp,step=tau*freq/rate,d=exp(-1/(decay*rate)),glide=bend;
  for(let i=from;i<end;i++){
   p[i]+=x*sin(phase);
   phase+=step*(1+glide);x*=d;glide*=.989
  }
 }
 function dust(p,start,amp,decay,tone){
  const from=Math.round(start*rate),end=min(p.length,from+Math.ceil(decay*rate*7));
  let low=0,bass=0,x=amp,d=exp(-1/(decay*rate));
  for(let i=from;i<end;i++){
   low+=(noise()-low)*tone;bass+=(low-bass)*tone*.14;
   p[i]+=(low-bass)*x;x*=d
  }
 }
 // A struck head is many close, unrelated modes that die in milliseconds.
 // Spread them over a band so no single pitch stands out as a note.
 function modes(p,lo,hi,count,amp,fast,slow,start=0){
  for(let i=0;i<count;i++){
   const f=lo*(hi/lo)**((i+rnd())/count);
   ring(p,start+.0003*rnd(),f,amp*(.55+.9*rnd()),fast+(slow-fast)*rnd())
  }
 }
 function release(voice,fade=.014){
  if(!voice)return;
  const {source,gain}=voice,t=ctx.currentTime;
  try{
   gain.cancelScheduledValues(t);
   gain.setTargetAtTime(0,t,fade/4);
   source.stop(t+fade)
  }catch{source.disconnect()}
 }
 function endRoll(){
  if(rolling){release(rolling,.036);rolling=null}
 }
 function stop(){
  endRoll();
  chirp=null;for(const voice of fx)release(voice);
  fx.clear()
 }
 function play(b,level,ratio=1,loop=false){
  const source=ctx.createBufferSource(),out=ctx.createGain(),gain=out.gain;
  source.buffer=b;source.playbackRate.value=ratio;source.loop=loop;
  gain.value=level;source.connect(out);out.connect(ctx.destination);
  const voice={source,gain};
  source.onended=()=>{if(chirp===voice)chirp=null;fx.delete(voice);source.disconnect();out.disconnect()};
  source.start();
  if(!loop)fx.add(voice);
  return voice
 }
 // The head passes the ball near the end of the sweep, then the hiss falls away.
 function swing(id,force=1,ms=150){
  if(!audible()||id==='PT'||ms<=0)return;
  const wood=/^(Dr|Mini|[35]W)$/.test(id),power=clamp(force,.1,1.1);
  const b=buffer('sweep',.228,(p,c)=>{
   let low=0,bass=0;
   for(let i=0;i<p.length;i++){
    const x=(i/rate-.169)/.059,r=x<0?x:x*2.9;
    low+=(noise()-low)*(.09+.33*exp(-r*r));bass+=(low-bass)*.042;
    p[i]=(low-bass)*exp(-r*r)*(1+(c?1:-1)*clamp(x,-1,1)*.56)
   }
  },true);
  play(b,(wood?.31:.21)*power,.169/clamp(ms/1000,.056,.29))
 }
 function hit(a,force=1,lie=a.from){
  if(!audible())return;
  const putt=a.putt||a.club==='PT',wood=/^(Dr|Mini|[35]W)$/.test(a.club),wedge=/°$|^[PGSAL]W$/.test(a.club);
  const sand=!putt&&lie==='bunker',tangled=!putt&&(lie==='rough'||lie==='trees');
  const chip=wedge&&!sand&&a.carry<36;
  const type=putt?'putter':wood?'wood':chip?'chip':wedge?'wedge':'iron';
  // Putt power is relative to the target. A 100% tap-in has much less
  // energy than a 100% cross-green putt. Use the actual travel in yards.
  const weight=putt?clamp(.16+.84*sqrt((a.carry??6)/7),.12,1):clamp(force,.08,1.1);
  const depth=tangled?clamp(a.lieDepth??.55):0,clean=a.grade!=='STRUCK';
  const b=buffer(type,.33,p=>{
   if(putt){
    // A short tock off the face. No turf.
    ring(p,0,1250,.15,.004);modes(p,900,3200,6,.15,.002,.0045);
    dust(p,0,.3,.0015,.96)
   }else if(wood){
    // Hollow titanium: a crack centred near 4.5 kHz that is gone in tens of ms.
    ring(p,0,4480,.13,.009);modes(p,2900,6200,12,.12,.005,.011);
    ring(p,0,210,.12,.005,.5);dust(p,0,.6,.0012,.96)
   }else{
    // A solid head clicks and stops. The turf gives the thump and the brush.
    if(chip)modes(p,1400,3800,5,.1,.001,.002);
    else if(wedge)modes(p,1500,4200,7,.08,.001,.0025);
    else modes(p,1700,5200,9,.1,.0012,.0032);
    dust(p,0,chip?.45:wedge?.6:.7,.002,.96);
    if(!chip)ring(p,0,105,wedge?.22:.2,wedge?.016:.014,.6);
    dust(p,.003,chip?.2:wedge?.4:.22,chip?.014:wedge?.022:.02,.38)
   }
  });
  play(b,(putt?.22:sand?.29:.53-.22*depth)*sqrt(weight)*(clean?1:.83),
    (clean?1:.86)*(.94+.06*weight)*(wood&&a.club!=='Dr'?1.1:1));
  if(sand||tangled){
   const texture=buffer(sand?'sand':'grass',.29,p=>{
    if(sand){
     // A low thump under the splash, followed by individual grains.
     ring(p,0,112,.27,.024,.74);
     dust(p,0,.7,.066,.24);dust(p,.009,.46,.082,.69);
     for(let i=0;i<14;i++)dust(p,.024+.17*rnd()**2,.12,.004,.82)
    }else{
     // Grass catches the head. A few clipped blades follow the impact.
     dust(p,0,.72,.052,.18);dust(p,.018,.46,.036,.11);
     for(const t of [.006,.025,.047,.079])dust(p,t,.32,.009,.52)
    }
   });
   const level=(sand?.31:.02+.27*depth)*weight**.75*(reduced?.matches ? .6 : 1);
   play(texture,level,(scene.wet?.89:1)*(1.08-.16*depth))
  }
 }
 // Trigger at the recorded reversal. A skipped shot leaves no delayed sounds.
 function grab(a){
  if(!audible()||reduced?.matches||!a.checkBack||a.lieLand!=='green')return;
  play(buffer('grip',.17,p=>{
   ring(p,0,185,.21,.009,.28);
   dust(p,0,.58,.018,.28);dust(p,.009,.28,.024,.56)
  }),.13+.08*clamp(a.checkBack/3.6),soft(a)?.9:1)
 }
 function land(a){
  if(!audible()||a.putt||a.lieLand==='ob')return;
  const water=a.lieLand==='water',sand=a.lieLand==='bunker',hard=a.lieLand==='green'||a.lieLand==='fairway';
  const check=a.lieLand==='green'&&a.checkBack>0;
  const firm=!check&&a.lieLand==='green'&&a.runOut;
  const key=water?'splash':sand?'trap':check?'skip':firm?'kick':hard?'bounce':'rough';
  const b=buffer(key,water?.72:.32,p=>{
   if(water){
    ring(p,0,106,.3,.049,1.4);
    dust(p,.009,.85,.112,.34);dust(p,.044,.46,.14,.75);
    for(let i=0;i<38;i++)ring(p,.07+rnd()**2*.39,450+3900*rnd(),.064,.008+rnd()*.013,-.61)
   }else if(firm){
    ring(p,0,207,.37,.014,.82);ring(p,0,830,.14,.009,.27);
    dust(p,0,.76,.014,.37);
   }else{
    ring(p,0,hard?154:103,.35,.016,1.1);
    dust(p,0,.82,.022,.17);dust(p,.003,sand?.5:.34,sand?.071:.033,sand?.74:.34);
   }
  });
  const energy=clamp(.65*sqrt((a.carry??75)/150)+.35*sqrt((a.apex??13)/24));
  play(b,(water?.47:.34)*(.22+.78*energy),soft(a)?.89:1);
  if(check&&!a.kick)grab(a)
 }
 // The moving ball excites one reusable, softly filtered grass texture.
 // Its pitch and amplitude follow the recorded speed, including slow motion.
 function roll(speed){
  if(speed<.025){endRoll();return}
  if(!rolling){
   const b=buffer('roll',.94,p=>{
    let low=0,bass=0;
    for(let i=0;i<p.length;i++){
     low+=(noise()-low)*.17;bass+=(low-bass)*.057;
     p[i]=(low-bass)*min(1,i/72,(p.length-i-1)/72)
    }
   },false,true);
   rolling=play(b,0,1,true)
  }
  rolling.source.playbackRate.setTargetAtTime(.52+.63*speed,ctx.currentTime,.035);
  rolling.gain.setTargetAtTime(.04*speed,ctx.currentTime,.023)
 }
 // Never queue bounces on a wall clock. Seek, skip and replay should not
 // emit a late effect. Crossing a contact frame fires exactly once.
 function motion(a,before,f){
  if(!audible()||reduced?.matches){endRoll();return}
  if(f<=before)return;
  if(a.putt){
   const n=a.path.length-1,i=f*n,j=Math.floor(i);
   if(a.holed&&a.cupIndex>=0&&i>=a.cupIndex){endRoll();cup(a);return}
   if(a.lipIndex>0&&before*n<a.lipIndex&&i>=a.lipIndex){
    play(buffer('lip',.115,p=>{
     ring(p,0,493,.23,.011,.08);dust(p,.003,.38,.013,.34)
    }),.2)
   }
   if(j>=n){endRoll();return}
   const [x,y]=a.path[j],[X,Y]=a.path[j+1];
   roll(clamp(Math.hypot(X-x,Y-y)*2.8));return
  }
  if(before<1&&f>=1)land(a);
  if(f<1)return;
  if(before<7/6&&f>=7/6){
   if(a.kick&&a.checkBack)grab(a);
   else if(a.roll>.3&&(a.lieLand==='green'||a.lieLand==='fairway')){
    play(buffer('hop',.13,p=>{
     ring(p,0,203,.19,.011,.46);dust(p,0,.38,.011,.29)
    }),(a.runOut?.28:.16)*clamp(sqrt(a.roll/4)),soft(a)?.84:1)
   }
  }
  if(!a.roll||a.lieLand==='water'||a.lieLand==='bunker'||a.lieLand==='ob')return;
  const u=clamp((f-1)*3);
  const speed=a.kick?4*max(0,2*u-1)*(2-2*u):1-u;
  roll(speed*clamp(sqrt(a.roll/4))*(a.lieLand==='rough'?.55:1))
 }
 function cup(a){
  if(!audible()||a&&a===lastCup)return;
  lastCup=a;
  play(buffer('cup',.42,p=>{
   // The ball glances off the liner, drops and rattles twice at the base.
   // Each knock lands on a different part of the plastic, so no two share a pitch.
   for(const [t,level] of [[0,.72],[.093,1],[.154,.68],[.193,.38]]){
    const k=.9+.2*rnd();
    ring(p,t,610*k,.26*level,.008,.2);
    modes(p,1100*k,3400*k,4,.1*level,.002,.005,t);
    dust(p,t,.5*level,.004,.7)
   }
  }),.45)
 }
 // Three independently looping stereo beds. Each starts at near silence and
 // crossfades as weather changes. No timer runs when ambience is off.
 function bed(name,level){
  let v=beds.get(name);
  if(!level){
   if(v){release(v,.4);beds.delete(name)}
   return
  }
  if(!v){
   const duration=name==='wind'?7.3:name==='sea'?9.4:4.7;
   const b=buffer(name,duration,(p,ch)=>{
    // Update slow modulation at 187.5 Hz. Crossfade a pre-roll onto the
    // loop tail at equal power so even a steady shower has no audible seam.
    const overlap=2048,head=new Float32Array(overlap);
    let l=0,s=0,w=0,modulation=0;
    for(let i=-overlap;i<p.length;i++){
     if((i&127)===0){
      const u=tau*i/p.length;
      if(name==='wind')modulation=1.8+.68*sin(2*u+ch*.45)+.33*sin(5*u);
      if(name==='sea')modulation=.52+.24*sin(2*u+ch*.29)+.14*sin(u)
     }
     const n=noise();
     l+=(n-l)*.092;s+=(l-s)*.019;w+=(s-w)*.009;
     const x=name==='rain'?.45*n+.7*l:name==='sea'?(l+.11*n)*modulation:(s-w)*modulation;
     if(i<0)head[i+overlap]=x;
     else if(i>=p.length-overlap){
      const phase=(p.length-i-1)/(overlap-1);
      p[i]=x*sqrt(phase)+head[i+overlap-p.length]*sqrt(1-phase)
     }else p[i]=x
    }
   },true,true);
   v=play(b,0,1,true);beds.set(name,v)
  }
  v.gain.setTargetAtTime(level,ctx.currentTime,.19)
 }
 function birds(){
  if(callTimer!==null||!audible()||!ambient||scene.rain)return;
  callTimer=setTimeout(()=>{
   callTimer=null;
   if(!audible()||!ambient||scene.rain)return;
   const b=buffer('bird',.66,p=>{
    for(const [start,f,d,up] of [[0,2400,.089,1170],[.125,3380,.124,-980],[.332,2820,.077,620]]){
     let phase=0;
     for(let i=0;i<d*rate;i++){
      const a=i/(d*rate);
      phase+=tau*(f+up*a+57*sin(13*a))/rate;
      p[Math.floor(start*rate)+i]=sin(phase)*sin(PI*a)**2*.41
     }
    }
   });
   chirp=play(b,.025,.79+.3*rnd());birds()
  },6000+12000*rnd())
 }
 function mix(){
  if(!audible()||!ambient||scene.rain){
   clearTimeout(callTimer);callTimer=null;
   if(chirp){release(chirp);fx.delete(chirp);chirp=null}
  }
  if(!audible()||!ambient){
   for(const v of beds.values())release(v,.12);
   beds.clear();
   if(!audible())stop();
   return
  }
  bed('wind',.04+.12*clamp(scene.wind/20));
  bed('sea',scene.coast?.089:0);
  bed('rain',scene.rain?.079:0);
  birds()
 }
 function unlock(){
  if(!enabled||!visible())return null;
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return null;
   if(!ctx||ctx.state==='closed'){
    cache.clear();fx.clear();beds.clear();
    ctx=new Audio();ctx.onstatechange=mix;
    if(ctx.state==='running')mix()
   }
   if(ctx.state!=='running')ctx.resume()?.catch(()=>{});
   return ctx
  }catch{return null}
 }
 function setScene(g){
  const w=g.s.weather;
  scene={coast:['wianno','ballys-ferry-point'].includes(g.course.id),wind:g.s.wind?.mph||0,
    rain:w?.sky==='rain',wet:w?.ground==='Damp'||w?.ground==='Wet'};
  mix()
 }
 function enable(sound,environment=false){
  enabled=!!sound;ambient=!!environment;mix()
 }
 window.document?.addEventListener?.('visibilitychange',mix);
 window.addEventListener?.('pagehide',()=>{away=true;mix()});
 window.addEventListener?.('pageshow',()=>{away=false;mix()});
 window.CourseSound={unlock,scene:setScene,enable,swing,hit,land,grab,cup,motion,endRoll,stop};
})();
