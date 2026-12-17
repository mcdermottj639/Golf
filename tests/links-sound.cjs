'use strict';
// Run with node tests/links-sound.cjs. Inspect the rendered samples and the
// timing of actual source starts without opening a device or playing sound.
const assert=require('node:assert/strict');
const events={},started=[],motion={matches:false};
const param=()=>({value:0,setTargetAtTime(n){this.value=n},cancelScheduledValues(){}});
class Audio {
  state='running';
  currentTime=0;
  createGain(){return {gain:param(),connect(){},disconnect(){}}}
  createBuffer(n,size){
    const channels=Array.from({length:n},()=>new Float32Array(size));
    return {numberOfChannels:n,getChannelData(i){return channels[i]}};
  }
  createBufferSource(){
    return {playbackRate:param(),connect(g){this.level=g.gain},disconnect(){},
      start(){started.push(this)},stop(){this.stopped=true}};
  }
}
const listen=(key,callback)=>events[key]=callback;
global.window={AudioContext:Audio,document:{hidden:false,addEventListener:listen},
  matchMedia:()=>motion,addEventListener:listen};
require('../links-v4/sound.js');
const sound=window.CourseSound;
const sample=()=>started.at(-1);
const energy=s=>Math.sqrt(s.buffer.getChannelData(0).reduce((sum,n)=>sum+n*n,0))*s.level.value;
const roll=()=>started.filter(s=>s.loop&&!s.stopped);
const effects=()=>started.filter(s=>!s.loop).length;
Math.random=()=>{throw Error('Sound changed shot randomness')};
sound.unlock();
const chip={club:'60°',carry:13,apex:3,from:'rough',lieDepth:.04,lieLand:'green',roll:2};
sound.hit(chip,.21);
const soft=energy(started[0]),brush=energy(sample());
sound.hit({...chip,carry:63,lieDepth:.87},1);
assert.ok(energy(started[2])>soft&&energy(sample())>brush);
sound.hit(chip,.21);
assert.equal(sample().buffer,started[1].buffer,'rough texture reused');
sound.hit({...chip,from:'bunker'},.21);
assert.notEqual(sample().buffer,started[1].buffer);
const putt={club:'PT',putt:true,path:[[0,0],[0,.3],[0,.5],[0,.57],[0,.58]],carry:.58};
sound.hit(putt,1);const tap=energy(sample());
sound.hit({...putt,carry:9},1);
assert.ok(energy(sample())>tap,'same percentage, longer putt has more energy');
const firm={...chip,runOut:true,ground:'Firm'};
const check={...chip,checkBack:1,kick:[0,.4]};
for(const a of [firm,check]){
  const prior=effects();
  sound.motion(a,.97,1.001);
  assert.equal(effects(),prior+1);
  sound.motion(a,1.001,1.15);
  assert.equal(effects(),prior+1);
  sound.motion(a,1.15,1.18);
  assert.equal(effects(),prior+2,'follow the rendered bounce or reversal');
  sound.motion(a,1.18,1.24);
  assert.equal(effects(),prior+2);
  assert.equal(roll().length,1);
  sound.endRoll();
  assert.equal(roll().length,0,'skip silences roll');
}
for(const lieLand of ['rough','bunker','water']){
  const prior=effects();
  sound.motion({...chip,lieLand},.95,1.18);
  assert.equal(effects(),prior+1,'no extra hard contact in '+lieLand);
  sound.endRoll();
}
const prior=effects();
const lip={...putt,lipIndex:2};
sound.motion(lip,0,.22);
const speed=sample().playbackRate.value;
sound.motion(lip,.22,.49);
assert.equal(effects(),prior);
sound.motion(lip,.49,.68);
assert.equal(effects(),prior+1);
assert.ok(roll()[0].playbackRate.value<speed,'roll slows with recorded travel');
const made={...putt,cupIndex:3,holed:true};
sound.motion(made,.69,.75);
sound.cup(made);
assert.equal(roll().length,0);
assert.equal(effects(),prior+2,'rim and drop play once each');
motion.matches=true;
sound.motion(chip,.91,1.22);sound.motion(putt,0,.3);
assert.equal(roll().length,0);
assert.equal(effects(),prior+2);
motion.matches=false;
sound.motion(putt,0,.3);
assert.equal(roll().length,1);
window.document.hidden=true;events.visibilitychange();
assert.equal(roll().length,0);
sound.motion(firm,.97,1.25);sound.hit(chip);sound.cup(made);
window.document.hidden=false;events.visibilitychange();
sound.enable(false);
sound.motion(firm,.97,1.25);sound.hit(chip);sound.cup();
assert.equal(effects(),prior+2,'hidden and muted stay silent');
assert.ok(started.every(s=>s.buffer.getChannelData(0).every(n=>Number.isFinite(n)&&Math.abs(n)<=.961)));
console.log('PASS strike energy, lie depth, timed bounce, spin, putt, cup, skip, hidden and muted audio');
