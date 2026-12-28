// Shadow Wood North and South on a phone: both in Courses with traced routes and their own credit, the right
// card and a map button in a live round, and a real hole photo with the route on the Play screen.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {server,chromium,state,ready}=require('./course-prep-browser.cjs');
const want={North:{par:[5,4,3,4,4,5,4,3,4,4,4,5,3,4,4,3,4,5],si:[5,13,15,11,9,3,1,17,7,14,2,10,16,12,4,18,8,6]},South:{par:[5,4,3,4,3,4,5,4,4,4,3,4,5,4,4,4,3,5],si:[3,5,17,7,15,11,1,13,9,10,18,8,2,4,12,14,16,6]}};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined),args:['--no-sandbox']});
 const shot=(p,n)=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/'+n+'.png'}):null;
 try{for(const width of [320,390]){for(const k of ['North','South']){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'}),p=await context.newPage(),errors=[];
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
  p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  const fits=async n=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),n+' fits '+width);
  await p.goto(url);await ready(p);const s=await state(p);
  for(const n of ['North','South','']){const name='Shadow Wood Country Club'+(n?' — '+n:'');assert.equal(s.courses.filter(c=>c.name===name).length,1,name);}
  assert.deepEqual(s.geo.filter(g=>/^Shadow Wood/.test(g.course)).map(g=>g.place),['Estero, FL']);
  await p.locator('#nav [data-view="rounds"]').click();await p.locator('[data-action="open-course-prep"]').first().click();
  const id='shadow-wood-'+k.toLowerCase();await p.locator('#cp-courses').selectOption(id);await p.waitForFunction(id=>CaddieCoursePrep.courseId===id&&CaddieCoursePacks.ready(id),id);
  await p.locator('[data-cp="mode"]').first().waitFor();await p.waitForTimeout(400);
  // No club illustration here, so a mapped hole opens on Interactive map; without a Google key that is the Simple map.
  assert.equal(await p.locator('[data-cp="mode"][aria-pressed="true"]').first().getAttribute('data-mode'),'map');
  assert.equal(await p.locator('.cp-map-message').count(),0,'no Map under review');assert.equal(await p.locator('.cp-plan-table button').count(),18);
  // A plan belongs to the course it names. North has none of its own and must not be shown South's hole calls.
  const standing=await p.locator('.cp-standing-hole').count();
  if(k==='North')assert.equal(standing,0,'North is not handed South\'s plan');
  else{assert.ok(standing>=1,'South shows its standing plan');assert.match(await p.locator('.cp-standing-hole').first().innerText(),/HOLE 1 · STANDING PLAN/i);}
  const caption=await p.locator('#cp-map-caption').innerHTML();
  assert.match(caption,/NAIP imagery provided by USDA Farm Service Agency/);assert.ok(!/OpenStreetMap/.test(caption),'traced routes are not credited to OpenStreetMap');
  const sources=await p.locator('#cp-sources').innerHTML();
  assert.ok(sources.includes('./data/course-prep/'+id+'-trace.json')&&/public domain/.test(sources)&&!/OpenStreetMap contributors/.test(sources));
  await fits('map '+k);await shot(p,'map-'+k+'-'+width);
  await p.locator('[data-cp="mode"][data-mode="guide"]').first().click();await p.locator('svg.cp-hole-art').first().waitFor();
  assert.equal(await p.locator('svg.cp-hole-art [data-guide-point]').count(),2,'tee and green markers');
  assert.equal(await p.locator('svg.cp-hole-art polygon[data-feature="green"]').count(),1);
  assert.equal(await p.locator('#course-prep .swSatellite a').count(),2);
  assert.equal(await p.locator('svg.cp-hole-art polygon[data-feature]:not([data-source-id^="trace-'+k.toLowerCase()+'-1-"])').count(),0);
  assert.match(await p.locator('#cp-map-caption, .cp-guide-caption, figcaption').allInnerTexts().then(a=>a.join(' ')),/not to scale/);
  await fits('guide '+k);await shot(p,'guide-'+k+'-'+width);
  await p.locator('#nav [data-view="home"]').click();await p.locator('[data-action="live-new"]').first().click();
  await p.locator('#lvCourse').fill('Shadow Wood Country Club — '+k);await p.locator('#lvCourse').dispatchEvent('input');await p.locator('[data-action="live-start"]').click();
  const live=(await state(p)).live;assert.equal(live.course,'Shadow Wood Country Club — '+k);assert.deepEqual(live.holes.map(h=>h.par),want[k].par);assert.deepEqual(live.holes.map(h=>h.si),want[k].si);
  await fits('live '+k);
  await p.locator('[data-action="live-card-play"]').click();await p.waitForTimeout(700);/* the hole card slides in */
  assert.equal(await p.locator('[data-action="live-hole-map"]').count(),1,'the live hole offers its map');
  assert.equal(await p.locator('[data-action="live-hole-guide"]').count(),1,'and its guide');await fits('hole '+k);await shot(p,'hole-'+k+'-'+width);
  await p.locator('[data-action="live-hole-map"]').click();await p.locator('dialog[open]').first().waitFor();await p.waitForTimeout(500);
  assert.match(await p.locator('dialog[open]').first().innerText(),/Hole 1/i);assert.equal(await p.locator('dialog[open] .swSatellite a').count(),2);await fits('live map '+k);await shot(p,'livemap-'+k+'-'+width);
  assert.deepEqual(errors,[]);await context.close();
 }
 // Today → Play: the hole photo and its traced line, kept apart from Sterling Farms' illustrations and from courses with neither.
 const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await context.newPage(),errors=[];
 await context.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url+'?classic');await ready(p);await p.goto(url+'?today');
 const f=p.frameLocator('#todayShell iframe');await f.locator('.tdhero').waitFor();const run=(fn,arg)=>f.locator('body').evaluate(fn,arg);
 await run(()=>go('play'));
 const pick=id=>run((_,id)=>{playX.prefs(D.prep.findIndex(c=>c.id===id))},id);
 const hero=()=>run(()=>{const im=document.querySelector('.plyMap image'),lines=[...document.querySelectorAll('.plyMap polyline')];
  const views=[...document.querySelectorAll('.plyFirst .swSatellite a')];
  if(im?.getAttribute('href').startsWith('sw/')){
   const [side,n]=im.getAttribute('href').slice(3,-5).split('-'),src=COURSE_MAPS['shadow-wood-'+side][+n-1];
   if(document.querySelectorAll('.plyMap polygon[data-terrain]').length!==src.outlines.length||views.length!==2||views.some(a=>a.getBoundingClientRect().height<44)||new URL(views[1].href).searchParams.get('center')!==src.geo.at(-1).map(v=>v.toFixed(7)).join(','))throw Error('Wrong terrain or satellite links on '+side+' '+n);
  }
  return {href:im?.getAttribute('href')||null,turns:lines[0]?.getAttribute('points').trim().split(/\s+/).length,title:document.querySelector('.plyMapTitle').innerText,
   hint:[...document.querySelectorAll('.plyHint')].map(e=>e.innerText).join(' '),cap:[...document.querySelectorAll('.plyCap')].map(e=>e.innerText).join(' '),
   fits:document.documentElement.scrollWidth<=innerWidth,flag:(()=>{const r=document.querySelector('.plyFlag').getBoundingClientRect(),h=document.querySelector('.plyHero').getBoundingClientRect();return r.left>=h.left&&r.right<=h.right+1&&r.top>=h.top-1})()}});
 const loads=src=>run((_,src)=>new Promise(done=>{const i=new Image;i.onload=()=>done(i.naturalWidth);i.onerror=()=>done(0);i.src=src}),src);
 for(const k of ['north','south']){
  await pick('shadow-wood-'+k);let h=await hero();
  assert.equal(h.href,'sw/'+k+'-1.webp');assert.equal(await loads(h.href),1170,'photo loads');assert.match(h.title,/Shadow Wood/);
  assert.match(h.hint,/April 2025 · NAIP imagery provided by USDA Farm Service Agency/);assert.ok(!/OpenStreetMap|Yardage schematic/.test(h.hint));
  assert.match(h.cap,/Shot planner · Hole 1/i);assert.ok(h.turns>=3,'hole 1 is a par 5 with a bend');assert.ok(h.fits&&h.flag,'Play '+k+' fits '+width);
  for(let n=2;n<=18;n++){await run((_,n)=>playX.holePick(n-1),n);h=await hero();assert.equal(h.href,'sw/'+k+'-'+n+'.webp');assert.ok(await loads(h.href)===1170&&h.fits&&h.flag,k+' hole '+n+' at '+width);}
  const before=await run(()=>localStorage.getItem('chq2.playStateV1'));
  const press=name=>f.getByRole('button',{name,exact:true}).first().tap();
  await press('Set ball position');
  const tapPhoto=(x,y)=>f.locator('.plyMap').tap({position:{x,y}});
  await tapPhoto(Math.round(width*.4),310);
  await tapPhoto(Math.round(width*.65),216);
  const legs=await run(()=>{
   const svg=document.querySelector('.plyMap'),r=svg.getBoundingClientRect(),ctm=svg.getScreenCTM();
   if(Math.abs(ctm.a-ctm.d)>1e-5)throw Error('Map stretches on resize');
   const q=(u,v)=>new DOMPoint(r.left+Math.round(innerWidth*u),r.top+v).matrixTransform(ctm.inverse());
   const from=q(.4,310),to=q(.65,216),[course,n]=svg.querySelector('image').getAttribute('href').slice(3,-5).split('-');
   const {pts,yardsPerUnit}=COURSE_MAPS['shadow-wood-'+course][+n-1],[x,y]=pts.at(-1);
   return {measured:[...document.querySelectorAll('.plyClub strong')].slice(1).map(e=>parseInt(e.textContent)),
    expected:[Math.hypot(to.x-from.x,to.y-from.y),Math.hypot(x-to.x,y-to.y)].map(d=>d*yardsPerUnit)}
  });
  assert.ok(legs.expected.every((v,i)=>Math.abs(v-legs.measured[i])<3),JSON.stringify(legs));
  await press('Show plain aerial');assert.equal(await f.locator('.plyMap polygon[data-terrain]').count(),0);
  await press('Show terrain outlines');await press('Zoom to green');
  assert.ok(await run(()=>document.querySelector('.plyMap').viewBox.baseVal.width<250));
  await press('Show full hole');await press('Reset measurements');
  assert.equal(await run(()=>localStorage.getItem('chq2.playStateV1')),before,'measurements never write the scorecard');
  await f.locator('.plyMap').tap({position:{x:width/2,y:150}});assert.ok(await run(()=>!!document.querySelector('.plyMap')),'a tap on the photo keeps the planner up');
  await p.screenshot({path:process.env.SHOTS?process.env.SHOTS+'/play-'+k+'-'+width+'.png':undefined}).catch(()=>{});
 }
 // Round prep from Play: the course on screen opens its own plan in Classic; a course with no plan opens the list.
 const prep=async(id,name)=>{
  if(!await p.locator('#todayShell').count()){await p.goto(url+'?today');await f.locator('.tdhero').waitFor();await run(()=>go('play'));}
  await pick(id);
  const b=await run(()=>{const e=document.querySelector('.plyPrep'),r=e.getBoundingClientRect();return {course:e.dataset.course,h:r.height,in:r.left>=0&&r.right<=innerWidth,fits:document.documentElement.scrollWidth<=innerWidth}});
  assert.equal(b.course,name);assert.ok(b.h>=44&&b.in&&b.fits,'Round prep row is a full tap target at '+width);
  await f.locator('.plyPrep').tap();await p.locator('#todayShell').waitFor({state:'detached'});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Classic fits '+width);
 };
 await prep('shadow-wood-south','Shadow Wood Country Club — South');
 assert.equal(await p.locator('#view .card h3').first().innerText(),'Shadow Wood Country Club — South');
 assert.match(await p.locator('#view .card h2').first().innerText(),/Standing plan/i);assert.match(await p.locator('#view .backlink').innerText(),/Round Prep/i);
 await prep('shadow-wood-north','Shadow Wood Country Club — North');
 assert.equal(await p.locator('#view .card h3').filter({hasText:'Shadow Wood Country Club — North'}).count(),0,'North has no plan, so no plan page opens');
 assert.ok(await p.locator('[data-action="open-briefing"]').count()>0,'the Round prep list opens instead');
 await p.goto(url+'?today');await f.locator('.tdhero').waitFor();await run(()=>go('play'));
 await pick('sterling-farms');let h=await hero();assert.equal(h.href,'hole1.webp');assert.match(h.hint,/OpenStreetMap contributors/);
 await pick('pound-ridge');h=await hero();assert.equal(h.href,null);assert.match(h.hint,/Yardage schematic from the tee card/);assert.match(h.cap,/Yardage guide/i);
 assert.deepEqual(errors,[]);await context.close();
 }console.log('PASS expansion 6 browser: Shadow Wood North and South, traced maps with their own credit, live map button, 36 Play photos, Round prep from Play, 320 and 390.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
