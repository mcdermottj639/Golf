/* Simulated weather. Wind is "from" in radians clockwise from local north.
   Weather advances between holes. Only the breeze varies between strokes. */
(()=>{
'use strict';
const {sin,cos,atan2,PI,min,max,round,abs}=Math,tau=2*PI;
const skies={
 dynamic:{title:'Changing',note:'Moving fronts',tint:'#f2ce86'},
 calm:{title:'Calm',note:'Zero wind',tint:'#ffe37d',ground:'Normal',carry:1,roll:1,min:0,max:0},
 golden:{title:'Golden hour',note:'Light wind · firm',tint:'#ffb769',ground:'Firm',carry:1,roll:1.16,min:3,max:9},
 breeze:{title:'Breezy',note:'Crossing clouds',tint:'#95d6fe',ground:'Normal',carry:1,roll:1,min:8,max:17},
 mist:{title:'Morning mist',note:'Light wind · damp',tint:'#ccdcdf',ground:'Damp',carry:.99,roll:.84,min:2,max:7},
 rain:{title:'Showers',note:'Gusts · wet turf',tint:'#8ac3ff',ground:'Wet',carry:.97,roll:.58,min:9,max:20}
};
// Keep the same light, moisture and green for the whole hole. A round
// moves through fronts instead of changing time of day on a mishit.
const front=['golden','breeze','breeze','breeze','rain','rain','mist','mist','breeze',
             'breeze','breeze','rain','rain','breeze','breeze','golden','golden','golden'];
const skyFor=(mode,hole)=>mode==='dynamic'?front[(hole-1)%front.length]:mode;
const check=m=>Object.hasOwn(skies,m);
const query=new URLSearchParams(window.location?.search||'').get('weather');
let selected=check(query)?query:'dynamic',greenMode='Auto';
function forecast(game,mode,offset=0){
 const {s,hole,course}=game;
 const step=s.shots.length+offset, sky=skyFor(mode,hole.n),set=skies[sky];
 let hash=2166136261;
 for(const ch of course.id)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
 const phase=(hash>>>0)/4294967296*tau;
 const clock=phase+.54*hole.n;
 const gust=.5+.32*sin(clock)+.18*sin(clock+.74*step);
 const mph=round(set.min+(set.max-set.min)*gust);
 const from=(phase+.25*sin(clock)+.095*sin(clock+.71*step)+tau)%tau;
 const [a,b]=hole.path;
 const sun=atan2(b[0]-a[0],b[1]-a[1])-.54;
 const green=greenMode==='Auto'?set.ground:greenMode;
 return {mode,sky,label:set.title,ground:set.ground,green,greenMode,carry:set.carry,roll:set.roll,sun,mph,from};
}
function apply(game,choice){
 const s=game.s;
 selected=check(choice)?choice:s.weather?.mode||selected;
 const W=s.weather=forecast(game,selected);
 s.wind={mph:W.mph,from:W.from};
 return W;
}
const active=game=>game.s.weather?.sky==='rain';
const roundPct=m=>{let v=round(100*(m-1));return (v>0?'+':'')+v+'%'};
const paths={
 dynamic:'M4 9a8 8 0 0 1 14-2l2 2m0-5v5h-5M20 15a8 8 0 0 1-14 2l-2-2m0 5v-5h5',
 calm:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19',
 golden:'M2 16h20M5 20h14M7 16a5 5 0 1 1 10 0M12 4v3M4 8l2 2M20 8l-2 2M2 13h1M21 13h1',
 breeze:'M2 8h9a3 3 0 1 0-3-3M2 12h16a3 3 0 1 0-3-3M5 16h8a3 3 0 1 1-3 3',
 mist:'M3 10h18M4 14h13M2 18h11M17 18h5M8 6h10',
 rain:'M6 13a4 4 0 0 1 0-8 6 6 0 0 1 11 2 3 3 0 0 1 1 6H6M8 16l-2 4M13 16l-2 4M18 16l-2 4'
};
function open(game,show,onApply){
 const {s}=game,W=s.weather||apply(game),next=forecast(game,W.mode,1);
 const aim=atan2(s.aim[0]-s.ball[0],s.aim[1]-s.ball[1]);
 const head=round(cos(W.from-aim)*W.mph),side=round(sin(aim-W.from)*W.mph);
 const wind=[head&&abs(head)+' mph '+(head>0?'headwind':'tailwind'),side&&abs(side)+' mph '+(side>0?'right':'left')].filter(Boolean).join(' · ')||'Still air';
 const row=(label,value)=>'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px"><small>'+label+'</small><b style="font-size:14px;text-align:right">'+value+'</b></div>';
 show('Course conditions',
 '<div class="eyebrow">Simulation · '+W.label+' · '+W.ground+' turf</div>'+
 (s.club?.putter||s.done?row('Wind',W.mph+' mph'):row('On your line',wind))+row('Before wind','Carry '+roundPct(W.carry)+' · Fairway roll '+roundPct(W.roll))+
 (s.club?.putter||s.done||W.mode!=='dynamic'?'':row('Next shot',next.label+' · '+next.mph+' mph'))+
 '<div class="grid choices" style="margin:14px 0">'+
 Object.entries(skies).map(([id,m])=>{
  const picked=W.mode===id;
  return '<button data-weather="'+id+'" aria-pressed="'+picked+'" class="'+(picked?'selected':'')+'" style="min-width:0;gap:4px;padding:11px 3px">'+
  '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="'+m.tint+'" stroke-width="1.9" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[id]+'"/></svg>'+
  '<b>'+m.title+'</b><small style="font-weight:400;font-size:12px">'+m.note+'</small></button>'
 }).join('')+'</div>'+
 '<h3>Green firmness · '+W.green+'</h3><div class="grid firmness" role="group" aria-label="Green firmness">'+
 ['Auto','Soft','Normal','Firm'].map(value=>'<button data-firmness="'+value+'" aria-pressed="'+(value===greenMode)+'" class="'+(value===greenMode?'selected':'')+'">'+value+'</button>').join('')+'</div>'+
 '<p>Auto follows the weather. Soft greens absorb the first hop. On firm greens the ball can skip forward even with spin. Putting speed stays constant.</p>'+
 '<small>Changing keeps the sky and turf steady through each hole. Wind shifts gently between shots. Choose Calm for still air. Retry restores the original wind.</small>');
 document.querySelectorAll('[data-firmness]').forEach(b=>b.onclick=()=>{
   greenMode=b.dataset.firmness;
   apply(game,W.mode);document.getElementById('sheet').close();onApply()
 });
 document.querySelectorAll('[data-weather]').forEach(b=>b.onclick=()=>{
  apply(game,b.dataset.weather);document.getElementById('sheet').close();onApply()
 });
}
// Three depths of rain, drawn in batches. Reuse the same seeded droplets and
// use elapsed time for motion so frame rate never changes the fall speed.
const drops=[];
let seed=447;
function r(){return ((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296}
for(let i=0;i<540;i++)drops.push([r(),r(),.76+r()*.56]);
function showers(c,L,W,flags){
 const {w,h}=L;
 const t=(flags.reduced?0:flags.time??performance.now())*.001;
 const tilt=sin(L.a-W.from)*W.mph*.032;
 const count=min(180,max(36,round(w*h/3000)));
 const scale=min(1.6,max(.8,h/440));
 c.lineCap='round';
 for(let k=0;k<3;k++){
  c.lineWidth=(.48+.23*k)*scale;
  c.strokeStyle=['#eef9ff42','#eeffff60','#f7fbff78'][k];
  c.beginPath();
  for(let i=0;i<count/(k+1);i++){
   const [u,v,s]=drops[k*180+i];
   const speed=(.84+.52*k)*s,dy=scale*(6+5*k)*s;
   const y=(v+speed*t)%1*(h+34)-20;
   const x=((u+speed*t*tilt*h/w)%1+1)%1*(w+40)-20;
   c.moveTo(x,y);c.lineTo(x+tilt*dy,y+dy)
  }
  c.stroke()
 }
 // Fine impacts are easiest to see in the close grass, away from the flag.
 if(L.pitch<.42&&!flags.moving&&!flags.shot){
  c.strokeStyle='#e7f8ff8c';c.lineWidth=.73*scale;c.beginPath();
  for(let i=0;i<count;i++){
   const [u,v,s]=drops[i+300],phase=(t*s+v*3)%1;
   if(phase>.14)continue;
   const dx=phase*18*scale,dy=phase*(.14-phase)*470*scale;
   const x=((u+Math.floor(t*s+v*3)*.273)%1)*w,y=(.68+.32*v)*h;
   c.moveTo(x-dx,y-dy);c.lineTo(x-dx*.47,y-dy*.57);
   c.moveTo(x+dx,y-dy*.78);c.lineTo(x+dx*.53,y-dy*.43)
  }
  c.stroke()
 }
}
function draw(c,L,game,flags={}){
 const W=flags.weather||game.s.weather;
 if(!W||L.pitch>1.4)return;
 const {sky}=W,{w,h,horizon}=L;
 if(sky==='calm')return;
 c.save();
 const rain=sky==='rain',mist=sky==='mist',gold=sky==='golden';
 const veil=max(0,min(1,1+horizon/h*1.7));
 if(rain||mist||gold){
  c.fillStyle=gold?'#fb732510':rain?'#0629494d':'#6383982c';
  c.fillRect(0,0,w,h)
 }
 if(veil>0){
  c.globalAlpha=veil;
  const fog=c.createLinearGradient(0,horizon-h*.21,0,horizon+h*(mist?.48:.36));
  if(fog){
   const color=gold?'#ffd587':mist?'#e6efeb':rain?'#a9c7d6':'#d5eaff';
   fog.addColorStop(0,color+'00');
   fog.addColorStop(mist?.3:.37,color+(mist?'75':rain?'7e':gold?'39':'24'));
   fog.addColorStop(.62,color+(mist?'30':'0b'));
   fog.addColorStop(1,color+'00');c.fillStyle=fog;c.fillRect(0,0,w,h)
  }
  if((gold||mist)&&horizon>0&&window.skySun){
   const [sx,sy]=window.skySun(w,h,horizon,L.a,W);
   const radius=min(h*.67,w*.5);
   if(sx>-radius&&sx<w+radius){
    const sun=c.createRadialGradient(sx,sy,0,sx,sy,radius);
    if(sun){
     sun.addColorStop(0,gold?'#fff7aeb3':'#fff5e5a0');
     sun.addColorStop(.25,gold?'#ffc96f4a':'#ffeece36');
     sun.addColorStop(1,'#ffcc7900');
     c.fillStyle=sun;c.fillRect(0,0,w,h);
    }
   }
  }
 }
 c.globalAlpha=1;
 if(rain)showers(c,L,W,flags);
 c.restore()
}
window.Weather={apply,active,open,draw};
})();
