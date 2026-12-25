// What the app says about his clubs follows the bag. Clubs changed this fall and some sentences
// were typed in around the old ones: "Exchange for a zero-torque" after he had chosen his putter,
// a wedge that went back, a loft he had corrected. Golf data is the published feeds.
// Run one with: node tests/current-bag-browser.cjs putter
const assert=require('assert');
const {server,chromium,ready}=require('./course-prep-browser.cjs');
let base,browser;

async function phone(edit,size={width:500,height:720}){
  const ctx=await browser.newContext({viewport:size,isMobile:true,hasTouch:true,serviceWorkers:'block',timezoneId:'America/New_York'});
  const page=await ctx.newPage();page.errors=[];
  page.on('pageerror',e=>page.errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'/?classic');await ready(page);
  if(edit){
    // A phone that has been in use: the same app, with his own changes saved on it.
    await page.waitForTimeout(400);
    await page.evaluate(`(()=>{const S=JSON.parse(localStorage.getItem('caddiehq_v1'));(${edit})(S);localStorage.setItem('caddiehq_v1',JSON.stringify(S))})()`);
    await page.reload();await ready(page);
  }
  await page.waitForTimeout(400);
  return page;
}
const go=(p,view)=>p.evaluate(view=>{const b=document.createElement('button');b.dataset.action='go';b.dataset.view=view;document.body.append(b);b.click();b.remove();return document.getElementById('view').dataset.page},view);
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('caddiehq_v1')));
// Everything on the page, folded parts too.
const text=(p,sel='#view')=>p.locator(sel).first().evaluate(e=>e.textContent.replace(/\s+/g,' ').trim());
const card=(p,title)=>p.evaluate(title=>{const h=[...document.querySelectorAll('#view h2,#view .foldl')].find(x=>x.textContent.trim().startsWith(title));if(!h)return null;
  const c=h.closest('.card')||h.nextElementSibling;return c.textContent.replace(/\s+/g,' ').trim()},title);
const wedgeRows=p=>p.evaluate(()=>[...document.querySelectorAll('[data-matrix$=".h"]')].map(i=>i.closest('tr').cells[0].textContent.replace(/\s+/g,' ').trim()));
const putterInBag=S=>S.clubs.filter(c=>c.cat==='putter'&&c.status==='gaming');

const tests={
  // Decisions told him to exchange the putter he had just chosen.
  async putter(){
    const p=await phone(),S=await saved(p),[mine]=putterInBag(S);assert.ok(mine,'a putter is in the bag');
    await go(p,'decisions');
    const call=await card(p,'The putter call');
    assert.ok(call.includes(mine.name),'names the putter he plays: '+call);assert.match(call,/DECIDED/);
    assert.doesNotMatch(await text(p),/Exchange for/);
    // The putter that went back in July is not what the next test is measured against.
    assert.doesNotMatch(await text(p),/7\.5 control|Phantom 7\.5 \(control\)/);
    assert.equal(await p.locator('#tePutter').getAttribute('placeholder'),mine.name);
    const names=await p.locator('#testPutters option').evaluateAll(a=>a.map(o=>o.value));
    assert.equal(names[0],mine.name,'his putter is the first name offered');
    for(const c of S.clubs.filter(c=>c.cat==='putter'&&['returned','sold'].includes(c.status)))assert.ok(!names.includes(c.name),c.name+' is gone');
    for(const c of S.clubs.filter(c=>c.cat==='putter'&&c.status==='backup'))assert.ok(names.includes(c.name),c.name+' is on the bench');
    // Nothing is lost: the shortlist and the tests he logged are still there.
    for(const x of S.shortlist)assert.ok((await text(p)).includes(x.name),x.name);
    assert.ok((await text(p)).includes(S.tests[0].note));
    assert.deepEqual(await saved(p),S,'looking changes nothing');return p;
  },
  // Another putter in the bag: the page follows. A toe-flow head on his straight stroke still gets the old advice.
  async nextPutter(){
    const put=name=>`S=>S.clubs.forEach(c=>{if(c.cat!=='putter'||['returned','sold'].includes(c.status))return;c.status=c.name.includes('${name}')?'gaming':'backup'})`;
    let p=await phone(put('LINK'));await go(p,'decisions');
    let call=await card(p,'The putter call');assert.match(call,/DECIDED.*LINK\.2\.1/);assert.match(call,/equipment half of the left miss is settled/);assert.deepEqual(p.errors,[]);await p.context().close();
    p=await phone(put('Newport'));await go(p,'decisions');
    call=await card(p,'The putter call');assert.match(call,/Exchange for a zero-torque/);assert.doesNotMatch(call,/DECIDED/);assert.match(await text(p),/Decision rule/);assert.deepEqual(p.errors,[]);await p.context().close();
    p=await phone(put('no such putter'));await go(p,'decisions');
    call=await card(p,'The putter call');assert.match(call,/No putter/);assert.doesNotMatch(call,/DECIDED|Exchange for/);return p;
  },
  // He said the mini plays at 13.5 degrees. The record had it as text, so the page showed the loft before.
  async loft(){
    const p=await phone(),S=await saved(p),mini=S.clubs.find(c=>/mini driver/i.test(c.name));
    assert.equal(parseFloat(mini.loft),13.5);assert.match(mini.spec,/^15\.5°/,'the old sentence is still on file');
    await go(p,'bag');
    const row=p.locator('.bag-item',{hasText:'Mini Driver'}).first();
    assert.equal((await row.locator('summary small').first().innerText()).trim(),'13.5°');
    const specs=await row.locator('.bag-detail > p').evaluateAll(a=>a.map(x=>x.textContent.trim()));
    assert.ok(specs.includes('13.5° · shaft unrecorded'),specs.join(' | '));assert.ok(!specs.some(x=>x.startsWith('15.5°')));
    // The rest of the bag reads as before.
    const lofts=await p.locator('.bag-item > summary').evaluateAll(a=>Object.fromEntries(a.map(x=>[x.querySelector('.bag-key').textContent.trim(),x.querySelector('.bag-model small').textContent.trim()])));
    assert.deepEqual(lofts,{Dr:'9°',Mini:'13.5°','5i':'23°','4H':'23°','6i':'26°','7i':'29.5°','8i':'34°','9i':'39°',PW:'44°','50°':'50.08F','5W':'19.5°',Putter:'MALLET · 34"'});
    // Studio inside Today reads the same club.
    const spec=await p.evaluate(()=>todayModel().clubs.find(c=>/mini driver/i.test(c.name)).spec);
    assert.equal(spec,'13.5° · shaft unrecorded');
    const same=await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('caddiehq_v1'));return todayModel().clubs.filter((c,i)=>c.spec!==S.clubs[i].spec).map(c=>c.name)});
    assert.deepEqual(same,[mini.name],'no other club is reworded');
    assert.deepEqual(await saved(p),S,'looking changes nothing');return p;
  },
  // The 58 went back on Oct 24. The page still called it an active wedge and explained it.
  async wedges(){
    const p=await phone(),S=await saved(p),mine=S.clubs.filter(c=>c.cat==='wedge'&&c.status==='gaming').map(c=>c.loft+'°');
    assert.deepEqual(mine,['50°']);
    await go(p,'bag');
    const grinds=await card(p,'Grinds & bounce');
    assert.match(grinds,/Your active wedge is the 50°\./);assert.doesNotMatch(grinds,/58°/);assert.match(grinds,/1 WEDGE(?!S)/);
    assert.match(grinds,/56° and 60°/,'the bench is named');
    assert.deepEqual(await wedgeRows(p),mine,'the yardage table asks for the wedges in the bag');
    assert.match(await card(p,'Wear'),/100% of its 80-round groove life left/);
    await go(p,'shortgame');
    assert.doesNotMatch(await text(p),/50, 56 and 60/);
    assert.deepEqual(await saved(p),S,'looking changes nothing');return p;
  },
  // Numbers he saved for a wedge that is now on the bench stay on the page, and saving keeps them.
  async savedWedge(){
    const p=await phone(`S=>{S.matrix[56]={h:55,t:78,f:95};S.matrix[50].t=88}`);
    await go(p,'bag');
    assert.deepEqual(await wedgeRows(p),['50°','56° on the bench']);
    await p.locator('[data-matrix="50.h"]').fill('62');await p.locator('[data-action="save-matrix"]').click();
    const S=await saved(p);
    assert.deepEqual(S.matrix,{50:{h:62,t:88,f:null},56:{h:55,t:78,f:95},60:{h:null,t:null,f:null}});return p;
  },
  // The next wedge he adds gets its own line without a new version of the app.
  async nextWedge(){
    const p=await phone(`S=>{S.clubs.push({id:'test-58',name:'TaylorMade Hi-Toe 5 58°',cat:'wedge',loft:58,spec:'10° bounce · ATS grind',status:'gaming',note:''});S.carries.push({club:'58° wedge',loft:'58°',carry:null})}`);
    await go(p,'bag');
    const grinds=await card(p,'Grinds & bounce');
    assert.match(grinds,/Your active wedges are 50° and 58°\./);assert.match(grinds,/2 WEDGES/);
    assert.deepEqual(await wedgeRows(p),['50°','58°']);
    await p.locator('[data-matrix="58.f"]').fill('75');await p.locator('[data-action="save-matrix"]').click();
    const S=await saved(p);assert.equal(S.matrix[58].f,75);assert.equal(S.carries.find(c=>c.club==='58° wedge').carry,75);
    assert.deepEqual(await wedgeRows(p),['50°','58°']);return p;
  },
  // The lay-up numbers in the par 5 advice are his ladder's, not four typed-in ones.
  async layup(){
    const advice=async p=>{await go(p,'rounds');const t=await text(p),i=t.indexOf('Decide the lay-up off your wedge ladder so the third shot is a NUMBER');assert.ok(i>0,'the advice is on the page');return t.slice(i,i+170)};
    let p=await phone();assert.match(await advice(p),/whatever's left — 50°→108 · PW→122\./);
    // Spreads read to one decimal.
    await go(p,'numbers');const t=await text(p);assert.match(t,/Driver SD\s*±9\.4 yd/);assert.doesNotMatch(t,/±\d+\.\d{2}/);
    assert.deepEqual(p.errors,[]);await p.context().close();
    p=await phone(`S=>{S.carries.find(c=>c.club==='50° wedge').carry=103;S.carries.push({club:'58° wedge',loft:'58°',carry:74})}`);
    assert.match(await advice(p),/whatever's left — 58°→74 · 50°→103 · PW→122\./);await p.context().close();
    p=await phone(`S=>S.carries.forEach(c=>{if(/wedge|PW/.test(c.club))c.carry=null})`);
    assert.match(await advice(p),/whatever's left\./);return p;
  },
  // Both sizes of his phone: nothing runs off the side.
  async fits(){
    let p;
    for(const size of [{width:500,height:720},{width:960,height:676},{width:320,height:640}]){
      if(p)await p.context().close();
      p=await phone(null,size);
      for(const view of ['decisions','bag','shortgame']){
        await go(p,view);await p.evaluate(()=>document.querySelectorAll('#view details').forEach(d=>d.open=true));
        const wide=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert.ok(wide<=0,view+' at '+size.width+' runs '+wide+'px off the side');
      }
      assert.deepEqual(p.errors,[]);
    }
    return p;
  }
};

(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;browser=await chromium.launch();
  const only=process.argv[2];let bad=0;
  for(const [name,run] of Object.entries(tests)){
    if(only&&only!==name)continue;
    try{const p=await run();assert.deepEqual(p.errors,[],name);await p.context().close();console.log('ok   '+name)}
    catch(e){bad++;console.log('FAIL '+name+': '+String(e.message).split('\n').slice(0,3).join(' ').slice(0,260))}
  }
  await browser.close();server.close();
  console.log(bad?bad+' failed':'Club pages follow the bag.');process.exit(bad?1:0);
})();
