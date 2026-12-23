'use strict';
// Render a repeatable synthetic 85-yard wedge on mapped Sterling Farms #3.
// Reuse each immutable flight on all displays, including a split Full field.
const assert=require('node:assert/strict');
const {chromium}=require('./course-prep-browser.cjs');
const pack=require('../data/course-prep/packs/sterling-farms.json');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CADDIE_CHROMIUM,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setContent('<canvas id="field" style="display:block"></canvas>');
  for(const n of ['engine','sky','trees','world','club','green','overlay','weather','cinema'])
   await page.addScriptTag({path:require('node:path').resolve(__dirname,'../links-v4',n+'.js')});
  const result=await page.evaluate(({pack,capture})=>{
   const g=new LinksEngine(pack,3),world=new World(g),pin=g.hole.pin;
   Weather.apply(g,'calm');
   g.s.ball=point(pin,ang(pin,g.hole.tee),0,85);
   g.s.lie=g.lie(g.s.ball);g._setup();g.club('56°');
   const field=document.getElementById('field'),ctx=field.getContext('2d',{willReadFrequently:true});
   const rows=[],images=[],flights=[];
   for(const miss of [9,-9]){
    g.aim(point(pin,ang(g.s.ball,pin),miss,-2));
    const a=g.preview(1),base=viewCamera(g,'ball',a,ang(a.b,g.s.lineAim)),duration=Cinema.duration(a);
    const saved=JSON.stringify(a);
    flights.push(saved);
    for(const [w,h,split] of [[320,690],[466,677],[960,676],[960,676,true],[1280,800]]){
     field.width=w;field.height=h;
     const gap=window.LinksHinge=split?{left:w/2-11,right:w/2+11}:null;
     const frame=(ms,mode='director',flag=pin)=>Cinema.frame(a,base,ms,duration,mode,world.mat,flag);
     if(frame(250).cam!==base)throw Error('contact');
     for(const mode of ['chase','landing','side'])if(JSON.stringify(frame(duration,mode))!==JSON.stringify(frame(duration,mode,null)))throw Error(mode);
     if(!split){
      const rolling=frame(duration*.94),rest=frame(duration);
      if(rolling.f>=rest.f||JSON.stringify(rolling.cam)!==JSON.stringify(rest.cam))
       throw Error('camera must settle while playback advances');
     }
     let count=0,visible=0,ball=0,bend=0;
     const safe=([x,y],margin,top)=>x>=margin&&x<=w-margin&&y>=top&&y<=h-margin&&(!gap||x<gap.left-margin||x>gap.right+margin);
     for(let i=0;i<=120;i++){
      const v=frame(duration*i/120);
      const l=lens(w,h,v.cam,world.mat);
      if(!split&&!v.fixed&&v.f<=1){
       // This wedge has no side spin, so its tracer has to stay a straight line while the camera makes room for
       // the flag. Measure how far the visible trail strays from the line between its two ends.
       const trail=[];
       for(let q=v.f;q>.02&&q>v.f-.45;q-=.01){
        const s=l.proj(...Cinema.flightPoint(a,q,l.ground));
        if(s[2]<=0||s[0]<0||s[0]>w||s[1]<0||s[1]>h)break;
        trail.push(s)
       }
       const [x0,y0]=trail[0]||[],[x1,y1]=trail.at(-1)||[],long=Math.hypot(x1-x0,y1-y0);
       if(long>=60)for(const [x,y] of trail)bend=Math.max(bend,Math.abs((x1-x0)*(y0-y)-(x0-x)*(y1-y0))/long)
      }
      if(v.f<.85)continue;
      const b=safe(l.proj(...Cinema.flightPoint(a,v.f,l.ground)),8,8);
      count++;ball+=+b;visible+=+(b&&safe(l.proj(pin),16,52));
     }
     rows.push([w,!!split,miss,count,ball,visible,Math.round(bend*10)/10]);
     if(miss===9&&!split&&(w===466||w===960)){
      for(const [i,f] of [0,.88,1,4/3].entries()){
       let lo=0,hi=duration;
       for(let k=0;k<22;k++){const mid=(lo+hi)/2;if(frame(mid).f<f)lo=mid;else hi=mid}
       const ms=i===0?0:i===3?duration:hi,v=frame(ms);
       const l=world.paint(ctx,w,h,v.cam,!v.fixed,g.s.weather);
       const state={shot:a,progress:v.f,time:ms,elapsed:ms,power:1,fixed:v.fixed,tee:false};
       Weather.draw(ctx,l,g,state);overlay(ctx,l,g,a,'ball',state,world.mat);
       if(capture)images.push([w,i,field.toDataURL('image/jpeg',.94)]);
      }
     }
     if(JSON.stringify(a)!==saved)throw Error('flight mutated');
    }
   }
   return {rows,images,flights};
  },{pack,capture:!!process.env.CAPTURE});
  if(process.env.CAPTURE)for(const [w,i,url] of result.images)
   require('node:fs').writeFileSync(process.env.CAPTURE+'/'+w+'-'+i+'.jpg',Buffer.from(url.split(',')[1],'base64'));
  console.log(require('node:crypto').createHash('sha256').update(result.flights.join('')).digest('hex'),JSON.stringify(result.rows));
  assert.deepEqual(errors,[]);
  for(const [w,split,miss,n,bothBall,both,bend] of result.rows){
   assert.equal(bothBall,n,'ball');
   assert.equal(both,n,JSON.stringify({w,split,miss}));
   assert.ok(bend<3,'a straight wedge drew a bent tracer: '+JSON.stringify({w,split,miss,bend}));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
