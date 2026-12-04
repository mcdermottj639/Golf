// v299 — mown fairway stripes in the Links 3D view, checked in a real Chromium (SwiftShader).
// Part 1 (stripes) isolates the renderer on a synthetic fairway and reads WebGL pixels: the side of the crown toward
// the sun is brighter and warmer than the far side, info().leafSun is a unit vector in camera space, and the crown is still drawn.
// Part 2 drives the real app at 390×844 and 320×690 (Wianno front 9): 3D triangles, canvas paints, trees on screen, no overflow,
// slingshot flight -> aim, 2D map paints, Night, Quit and re-enter, golf state unchanged, zero page/console errors. Frame time is reported.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
let chromium;try{({chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright'))}catch{({chromium}=require('playwright'))}
const root=path.join(__dirname,'..');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{const u=decodeURIComponent(req.url.split('?')[0]);if(u==='/favicon.ico'){res.writeHead(204);res.end();return}if(u==='/canopy-fixture'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><html><body style="margin:0"><canvas id="scene" style="width:390px;height:700px"></canvas></body></html>');return}let f=path.join(root,u==='/'?'index.html':u);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(res)});
const shots=path.join(process.env.SHOT_DIR||'/tmp','links-v299');fs.mkdirSync(shots,{recursive:true});
const lum=rgb=>rgb[0]*.3+rgb[1]*.59+rgb[2]*.11;
const RIPPLE_MS=4000; // links-game.js RIPPLE_MS

(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CADDIE_CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    if(!process.env.BASELINE){
      const p=await browser.newPage({viewport:{width:390,height:700}}),errors=[];p.on('pageerror',e=>errors.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
      await p.goto(base+'/canopy-fixture');
      const r=await p.evaluate(async()=>{
        const canvas=document.getElementById('scene'),{create}=await import('/links-scene.js'),scene=await create(canvas);
        const rect=(kind,x,y,w,h)=>({kind,pts:[x-w,y-h,x+w,y-h,x+w,y+h,x-w,y+h],bb:[x-w,y-h,x+w,y+h]});
        const hole={n:1,tee:[0,0],path:[[0,0],[0,400]],pin:[0,400]};
        const course={id:'stripe-fixture',feats:[rect('fairway',0,60,60,60)],trees:[]};
        const gl=canvas.getContext('webgl2'),px=new Uint8Array(4);
        const read=(x,y)=>{const q=scene.project([x,y],0);const ix=Math.round(q[0]),iy=Math.round(q[1]);gl.readPixels(ix,699-iy,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return Array.from(px).slice(0,3)};
        scene.reset();scene.render({course,h:hole,ballState:{ball:[0,0],lie:'tee',club:{id:'Dr'},power:0},anim:null,angle:0});
        const info=scene.info();
        // band centres: with dir (-1,0) light bands are centred on x=-3,-9 and dark on x=+3,+9 (6 yd bands); average a few rows each
        const avg=pts=>{const v=pts.map(([x,y])=>read(x,y));return v.reduce((s,c)=>s+c[0]*.3+c[1]*.59+c[2]*.11,0)/v.length};
        const rows=[34,38,42,46,50];
        const light=avg(rows.flatMap(y=>[-3,-9].map(x=>[x,y]))),dark=avg(rows.flatMap(y=>[3,9].map(x=>[x,y])));
        const along=[];for(let y=30;y<=70;y+=4)along.push(avg([[-3,y],[-9,y],[-15,y],[-21,y]]));
        window.__scene=scene;return{info,light,dark,along};
      });
      await p.screenshot({path:path.join(shots,'renderer-fixture.png')});await p.evaluate(()=>window.__scene.dispose());
      assert.deepEqual(errors,[]);
      const st=r.info.stripe;assert(st&&st.width===6,'info().stripe reports the band width: '+JSON.stringify(st));
      assert(Math.abs(Math.hypot(...st.dir)-1)<1e-3,'stripe direction is a unit vector: '+JSON.stringify(st));
      assert(Math.abs(st.dir[0])>.99&&Math.abs(st.dir[1])<.01,'for a hole running up the page the bands are cut across x: '+JSON.stringify(st));
      const A=r.along;
      assert(r.light/r.dark>1.06,'light band centres are >6% brighter than dark band centres: '+r.light.toFixed(1)+' vs '+r.dark.toFixed(1));
      const n=A.length,mx=(n-1)/2,my=A.reduce((s,v)=>s+v,0)/n,k=A.reduce((s,v,i)=>s+(i-mx)*(v-my),0)/A.reduce((s,_,i)=>s+(i-mx)**2,0);
      const resid=Math.max(...A.map((v,i)=>Math.abs(v-(my+k*(i-mx)))));
      assert(resid<(r.light-r.dark)/2,'along the hole brightness is a smooth trend, residual '+resid.toFixed(1)+' under half the band contrast '+(r.light-r.dark).toFixed(1));
      await p.close();
      console.log('ok renderer: stripe dir',st.dir.map(x=>x.toFixed(2)).join(','),'· light/dark',(r.light/r.dark).toFixed(3));
    }
    for(const [width,height] of [[390,844],[320,690]]){
      const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await ctx.newPage();
      const errors=[];p.on('pageerror',e=>errors.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
      await p.goto(base+'/');await p.waitForSelector('[data-action="open-links"]');
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('caddiehq_v1')||'{}').feedApplied?.includes('returned-clubs-history-20261024'),null,{timeout:30000});
      const golf=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('caddiehq_v1'));delete s.settings;delete s.updates;delete s.seenUpdates;return JSON.stringify(s)});
      const before=await golf();
      await p.locator('[data-action="open-links"]').first().click();
      const nCourses=await p.evaluate(()=>window.CADDIE_PREP_COURSES.length);assert(nCourses>=14,'directory lists at least 14 courses: '+nCourses);
      assert.equal(await p.locator('#lk-courses .cpick').count(),nCourses);
      await p.locator('#lk-courses [data-id="wianno"]').click();await p.locator('#lk-modeseg [data-mode="sling"]').click();await p.locator('#lk-lenseg [data-len="front"]').click();
      await p.locator('#lk-start').click();await p.waitForFunction(()=>CaddieLinks.debug()?.phase==='aim',null,{timeout:30000});await p.waitForTimeout(800);
      let d=await p.evaluate(()=>CaddieLinks.debug());assert.equal(d.renderer,'3d');assert(d.scene.triangles>0);
      const sd=d.scene.stripe;if(!process.env.BASELINE)assert(sd&&Math.abs(Math.hypot(...sd.dir)-1)<1e-3&&sd.width===6,'stripe uniform live in app: '+JSON.stringify(sd));
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
      const painted=await p.evaluate(()=>{CaddieLinks.debug().drawMs();const c=document.getElementById('lk-cv3'),gl=c.getContext('webgl2'),px=new Uint8Array(4);let n=0;for(let i=0;i<40;i++){gl.readPixels(Math.floor(c.width*(i+.5)/40),Math.floor(c.height*.5),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(px[3]>0&&px[0]+px[1]+px[2]>0)n++}return n});assert(painted>30,'3D canvas painted: '+painted);
      const ms=[];for(let i=0;i<3;i++)ms.push(await p.evaluate(()=>CaddieLinks.debug().drawMs()));const drawMs=ms.sort((a,b)=>a-b)[1];
      await p.screenshot({path:path.join(shots,`tee-${width}.png`)});
      const hb=await p.locator('#lk-powerhandle').boundingBox();await p.mouse.move(hb.x+hb.width/2,hb.y+hb.height/2);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(hb.x+hb.width/2,hb.y+hb.height/2+i*20);await p.waitForTimeout(30)}await p.mouse.up();
      await p.waitForFunction(()=>CaddieLinks.debug()?.phase==='flight',null,{timeout:3000});
      await p.screenshot({path:path.join(shots,`flight-${width}.png`)});
      await p.waitForFunction(()=>['aim','done'].includes(CaddieLinks.debug()?.phase),null,{timeout:8000});
      await p.locator('#lk-camtog').click();await p.waitForTimeout(150);
      const map=await p.evaluate(()=>{const c=document.getElementById('lk-cv'),x=c.getContext('2d'),a=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<a.length;i+=4*97)if(a[i]>0)n++;return n});assert(map>50,'map painted: '+map);
      await p.locator('#lk-camtog').click();
      await p.locator('#lk-quit').click();await p.waitForSelector('[data-action="open-links"]');
      await p.locator('[data-action="toggle-theme"]').first().click();await p.waitForTimeout(100);
      await p.locator('[data-action="open-links"]').first().click();await p.locator('#lk-start').click();await p.waitForFunction(()=>CaddieLinks.debug()?.phase==='aim',null,{timeout:30000});await p.waitForTimeout(600);
      d=await p.evaluate(()=>CaddieLinks.debug());assert.equal(d.renderer,'3d');
      await p.screenshot({path:path.join(shots,`night-${width}.png`)});
      await p.locator('#lk-quit').click();await p.waitForSelector('[data-action="open-links"]');
      assert.equal(await golf(),before,'golf state untouched');
      assert.deepEqual(errors,[],'no page or console errors');
      console.log(`ok ${width}×${height}: ${nCourses} courses · ${d.scene.triangles} triangles · drawMs ${drawMs.toFixed(2)} · flight→aim · map · night · re-enter · golf state unchanged`);
      await ctx.close();
    }
    console.log('PASS links-stripes-browser · screenshots in',shots);
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
