'use strict';
// node lab/sound-probe.cjs [path-to-sound.js]
// Renders each Play Links one-shot offline and measures how long it rings and
// how tonal it is. No audio device. Prints one JSON line per sound.
const path=require('node:path');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../links-v4/sound.js'));
const started=[];
const param=()=>({value:0,setTargetAtTime(n){this.value=n},cancelScheduledValues(){}});
class Audio{
 state='running';currentTime=0;
 createGain(){return {gain:param(),connect(){},disconnect(){}}}
 createBuffer(n,size,rate){const c=Array.from({length:n},()=>new Float32Array(size));
  return {sampleRate:rate,numberOfChannels:n,getChannelData:i=>c[i]}}
 createBufferSource(){return {playbackRate:param(),connect(g){this.level=g.gain},disconnect(){},
  start(){started.push(this)},stop(){}}}
}
global.window={AudioContext:Audio,document:{hidden:false,addEventListener(){}},
 matchMedia:()=>({matches:false}),addEventListener(){}};
require(file);
const S=window.CourseSound;S.unlock();
function measure(src){
 const p=src.buffer.getChannelData(0),sr=(src.buffer.sampleRate||24000)*src.playbackRate.value;
 let peak=0,at=0;for(let i=0;i<p.length;i++)if(Math.abs(p[i])>peak){peak=Math.abs(p[i]);at=i}
 // Ring time: last moment a 2 ms RMS window is within 30 dB of the loudest window.
 const w=Math.round(.002*24000);let best=0;const rms=[];
 for(let i=0;i+w<=p.length;i+=w>>1){let s=0;for(let k=0;k<w;k++)s+=p[i+k]*p[i+k];s=Math.sqrt(s/w);rms.push(s);if(s>best)best=s}
 let first=rms.findIndex(v=>v>best*.0316),last=rms.length-1;while(last>0&&rms[last]<best*.0316)last--;
 const ring=(last-first+2)*(w>>1)/sr*1000;
 // Spectrum by direct DFT at 256 log-spaced frequencies, 80 Hz to 11 kHz of the buffer.
 const N=Math.min(p.length,8192),F=[],E=[];
 for(let b=0;b<256;b++){const f=80*Math.pow(11000/80,b/255);let re=0,im=0;const k=2*Math.PI*f/24000;
  for(let i=0;i<N;i++){re+=p[i]*Math.cos(k*i);im-=p[i]*Math.sin(k*i)}F.push(f*src.playbackRate.value);E.push((re*re+im*im)*f)}
 const tot=E.reduce((a,b)=>a+b,0),cen=E.reduce((a,e,i)=>a+e*F[i],0)/tot;
 // Tonality: share of energy inside the three strongest narrow peaks (about a semitone wide).
 const used=new Set();let top=0;
 for(let n=0;n<3;n++){let bi=-1;for(let i=0;i<256;i++)if(!used.has(i)&&(bi<0||E[i]>E[bi]))bi=i;
  for(let i=bi-3;i<=bi+3;i++)if(i>=0&&i<256&&!used.has(i)){used.add(i);top+=E[i]}}
 // Echo: strongest correlation of the envelope with itself between 20 and 80 ms.
 return {ringMs:+ring.toFixed(1),centroidHz:Math.round(cen),top3Share:+(top/tot).toFixed(2),
  level:+(peak*src.level.value).toFixed(3)};
}
const shot=(club,carry,o={})=>({club,carry,apex:20,from:'fairway',lieLand:'fairway',roll:3,...o});
const cases={
 driver:()=>S.hit(shot('Dr',230,{from:'tee'}),1),
 wood:()=>S.hit(shot('3W',200),1),
 iron:()=>S.hit(shot('7i',150),1),
 wedge:()=>S.hit(shot('50°',100),1),
 chip:()=>S.hit(shot('58°',15),.3),
 putt:()=>S.hit({club:'PT',putt:true,carry:4,path:[[0,0],[0,4]]},1),
 land:()=>S.land(shot('7i',150)),
 cup:()=>S.cup({}),
};
const out={};
for(const [name,run] of Object.entries(cases)){const n=started.length;run();out[name]=measure(started[n])}
if(require.main===module)for(const [k,v] of Object.entries(out))console.log(k.padEnd(7),JSON.stringify(v));
module.exports=out;
