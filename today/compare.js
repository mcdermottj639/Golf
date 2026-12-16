// Multi-club comparison, shared by the journal and the embedded app.
(() => {
  'use strict';
  const data = window.ClubData;
  const label = k => k.replace(' [KING Forged]', ' Forged');
  const day = date => new Date(date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const id = k => sheet.keys.indexOf(k);
  const safe = x => Number.isFinite(x)?x:null;
  const value = (k,m) => safe(sheet.data[k]?.v?.[m]?.value);
  const fmtN = (x,n,sign=false) => x===null?'—':((sign && x>0?'+':'')+x.toFixed(n)).replace('-','−');
  const choose = () => sheet.keys.filter(k=>selected.includes(k));
  const byId = i => sheet.keys[+i];
  const detail = k => {
    const e=sheet.data[k], ds=e.dates;
    return (e.n===1?'1 shot':e.n+' shots')+' · '+(ds.length===1?day(ds[0]):ds.length+' days');
  };
  const mark = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 3v18m4-14h14M7 12h9m-9 5h11"/></svg>';
  let sheet,selected=[],metric=load('clubs.chart','carry'),order=load('clubs.order','bag'),draft=[],unsaved=false;
  const mrow = () => sheet.rows.find(r=>r[0]===metric)||sheet.rows[0];
  const rowClubs = () => {
    const a=choose();
    if(order==='value') a.sort((x,y)=>(value(y,metric)??-Infinity)-(value(x,metric)??-Infinity));
    return a;
  };
  function spotlight(clubs) {
    const [m,title,unit,digits]=mrow(), precision=Math.max(digits,m==='spin'?0:1);
    const vals=clubs.map(k=>value(k,m)), complete=vals.filter(x=>x!==null);
    const hi=Math.max(...complete),lo=Math.min(...complete),delta=hi-lo;
    const isPair=clubs.length===2;
    let lead='Pick two clubs',caption='Select any combination from your range history.';
    if(complete.length>=2){
      const top=clubs[vals.indexOf(hi)],last=clubs[vals.indexOf(lo)];
      lead=fmtN(delta,precision)+(unit==='°'?unit:unit?' '+unit:'');
      caption=hi===lo?'Equal recorded averages':esc(label(top))+' vs '+esc(label(last))+(isPair?'':' · largest spread');
      if(isPair&&m==='carry'&&hi!==lo){
        const a=value(top,'total'),b=value(last,'total');
        caption=esc(label(top))+' carries farther.';
        if(a!==null&&b!==null&&Math.abs(a-b)>=0.05)caption+=' '+esc(label(a>b?top:last))+' finishes '+fmtN(Math.abs(a-b),1)+' yd ahead.';
      }
    }else if(clubs.length>=2){
      lead='Limited readings';caption='Fewer than two clubs have this measurement.';
    }
    const carry=m==='carry', isSigned=['path','ftp','roll'].includes(m);
    const low=Math.min(0,...complete),max=Math.max(0,...complete,...(carry?clubs.map(k=>value(k,'total')||0):[])),span=(max-low)||1;
    const at=x=>(x-low)/span*100;
    const bars=clubs.map(k=>{
      const val=value(k,m),total=value(k,'total'), withRoll=carry && val!==null && total!==null;
      const w=val===null?0:Math.abs(val)/span*100;
      const name=esc(label(k)), points=fmtN(val,precision,isSigned);
      const roll=withRoll && total>val?'<i class="cc-roll" style="left:'+at(val)+'%;width:'+((total-val)/span*100)+'%"></i>':'';
      return '<div class="cc-bar"><div><b>'+name+'</b><small>'+detail(k)+'</small><strong>'+points+(withRoll?'<span> / '+fmtN(total,1)+'</span>':'')+'</strong></div>'+
      '<div class="cc-rail"><i style="left:'+at(Math.min(0,val??0))+'%;width:'+w+'%"></i>'+roll+(low<0?'<u style="left:'+at(0)+'%"></u>':'')+'</div></div>';
    }).join('');
    return '<article class="cc-hero"><div class="cc-kicker">'+esc(title)+(isPair?' gap':' spread')+'</div>'+
      '<strong class="cc-gap" aria-live="polite">'+lead+'</strong><p>'+caption+'</p>'+
      (clubs.length?'<div class="cc-legend"><span>'+esc(title)+(unit?' · '+unit:'')+'</span>'+(carry?'<span>Roll</span><b>Carry / Total</b>':isSigned?'<b>Signed values</b>':'')+'</div>'+bars:'')+'</article>';
  }
  function matrix(clubs){
    if(!clubs.length)return '<p class="cc-note">Choose clubs to see their measurements.</p>';
    return '<div class="cc-scroll" tabindex="0" role="region" aria-label="Comparison table. Scroll across for more clubs."><table><thead><tr><th>Metric</th>'+
      clubs.map(k=>'<th scope="col">'+esc(label(k))+'</th>').join('')+'</tr></thead><tbody>'+
      sheet.rows.map(([m,t,u,n])=>'<tr class="'+(m===metric?'cc-active':'')+'"><th scope="row"><button data-chart="'+m+'" aria-pressed="'+(metric===m)+'">'+esc(t)+' <small>'+esc(u)+'</small></button></th>'+
        clubs.map(k=>'<td>'+fmtN(value(k,m),Math.max(n,m==='spin'?0:1),['roll','path','ftp'].includes(m))+'</td>').join('')+'</tr>').join('')+
      '<tr><th scope="row">Shots</th>'+clubs.map(k=>'<td>'+sheet.data[k].n+'</td>').join('')+'</tr>'+
      '<tr><th scope="row">Range days</th>'+clubs.map(k=>'<td>'+sheet.data[k].dates.length+'</td>').join('')+'</tr></tbody></table></div>';
  }
  function evidence(clubs){
    return '<details class="cc-evidence"><summary>Dates, samples & exclusions</summary>'+
      clubs.map(k=>{
        let d=sheet.data[k], n=d.v[metric]?.n;
        return '<div><b>'+esc(label(k))+'</b> · '+(n==null?'No reading':n+' '+esc(mrow()[1].toLowerCase())+' readings')+'<br>'+d.dates.map(day).join(' · ')+(sheet.inBag.includes(k)?'':' · Off the carry list')+'</div>';
      }).join('')+
      '<p>Latest day uses each club’s most recent test. All sessions weights each measurement by its recorded shot count. Older iron sets stay separate. Shot totals count retained carries.</p>'+
      '<p>Clear mishits and shots missing both distances are excluded. Only driver includes teed simulator shots. Roll is simulated total minus carry. A dash means no reading. Positive path and face-to-path angles point right.</p></details>';
  }
  function renderCompare() {
    if(!sheet || !sheet.keys?.length)return '<section class="pane cc"><button class="cc-back" onclick="go(\'bag\')">'+ico('back')+' Bag</button><h1>Compare clubs</h1><p>No TrackMan readings available here.</p><button class="btn" onclick="CC.open()">Try again</button></section>';
    const clubs=rowClubs(), src=sheet.src;
    return '<section class="pane cc cc-over"><div class="cc-top"><button data-do="back" class="cc-back">'+ico('back',18)+' Bag</button><span class="cc-kicker">TrackMan · Simulator</span></div>'+
      '<div class="cc-title"><h1>Compare clubs</h1><button class="btn" data-do="edit">'+ico('plus',16)+' Clubs</button></div>'+
      '<div class="seg cc-seg">'+[['latest','Latest day'],['all','All sessions']].map(([key,txt])=>'<button data-src="'+key+'" class="'+(src===key?'active':'')+'" aria-pressed="'+(src===key)+'">'+txt+'</button>').join('')+'</div>'+
      '<div class="cc-picks">'+choose().map(k=>'<button data-remove="'+id(k)+'" aria-label="Remove '+esc(k)+'">'+esc(label(k))+' <span aria-hidden="true">×</span></button>').join('')+
      (!clubs.length?'<button data-do="edit">Select clubs</button>':'')+'</div>'+
      '<div class="cc-filters"><label>'+mark+'<select aria-label="Chart metric" id="cc-metric">'+sheet.rows.map(([m,t])=>'<option value="'+m+'" '+(metric===m?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'+
      '<label><select aria-label="Club order" id="cc-order"><option value="bag">Bag order</option><option value="value" '+(order==='value'?'selected':'')+'>High to low</option></select></label></div>'+
      spotlight(clubs)+'<p class="cc-note">'+(src==='latest'?'Latest test per club. Dates can differ.':'Weighted averages across recorded sessions.')+' '+(unsaved?'Selection is temporary.':'')+'</p>'+
      '<button class="cc-finder" data-do="finder">'+ico('target',19)+' Find a club by yardage '+ico('arrow',18)+'</button></section>'+
      '<section class="pane cc cc-right"><div class="cc-rhead"><div class="cc-kicker">'+clubs.length+' selected · '+sheet.rows.length+' metrics</div><h2>Side by side</h2>'+
      '<p class="cc-note">Tap a metric to chart it.'+(clubs.length>2?' Swipe for more clubs.':'')+'</p></div>'+matrix(clubs)+evidence(clubs)+'</section>';
  }
  const dialog=document.createElement('dialog');
  dialog.id='cc-dialog';dialog.setAttribute('aria-labelledby','cc-choose-heading');document.body.append(dialog);
  function picker(){
    draft=choose();
    const sets=[['In your carry list',k=>sheet.inBag.includes(k)],['Other clubs',k=>!sheet.inBag.includes(k)&&!k.includes('[')],['Earlier sets',k=>!sheet.inBag.includes(k)&&k.includes('[')]];
    dialog.innerHTML='<div class="cc-modal-top"><h2 id="cc-choose-heading">Choose clubs</h2><button data-do="cancel" aria-label="Cancel changes">×</button></div><div class="cc-options">'+
    sets.map(([t,fn])=>{
      const keys=sheet.keys.filter(fn);
      if(!keys.length)return '';
      return '<h3>'+t+'</h3><div>'+keys.map(k=>'<button aria-label="'+esc(k)+'" data-pick="'+id(k)+'" aria-pressed="'+draft.includes(k)+'">'+esc(label(k))+'<small>'+fmtN(value(k,'carry'),0)+(value(k,'carry')!=null?' yd':'')+'</small></button>').join('')+'</div>';
    }).join('')+'</div><div class="cc-footer"><button data-do="clear">Clear</button><button class="btn" data-do="apply"></button></div>';
    updatePicker();dialog.showModal();
  }
  function updatePicker(){
    dialog.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',draft.includes(byId(b.dataset.pick))));
    const done=dialog.querySelector('[data-do="apply"]');done.textContent=draft.length?'Show '+draft.length+(draft.length===1?' club':' clubs'):'Choose a club';done.disabled=!draft.length;
  }
  function redraw(selector,reset=false) {
    const sx=view.querySelector('.cc-scroll')?.scrollLeft||0;
    render(!reset);
    if(!reset&&view.querySelector('.cc-scroll')) view.querySelector('.cc-scroll').scrollLeft=sx;
    if(selector)view.querySelector(selector)?.focus({preventScroll:true});
  }
  function commit(sel) {
    selected=sheet.keys.filter(k=>sel.includes(k));
    unsaved=!data.save({src:sheet.src,clubs:selected});
  }
  function act(e){
    const b=e.target.closest('button');
    if(!b||active!=='compare')return;
    const a=b.dataset;
    if(a.do==='back'||a.do==='finder') {go('bag');return}
    if(a.do==='edit')return picker();
    if(a.do==='clear'){draft=[];return updatePicker()}
    if(a.do==='cancel')return dialog.close();
    if(a.do==='apply'){commit(draft);dialog.close();return redraw('[data-do="edit"]',true)}
    if(a.pick!=null){
      const k=byId(a.pick);
      draft=draft.includes(k)?draft.filter(x=>x!==k):draft.concat(k);return updatePicker();
    }
    if(a.remove!=null){commit(selected.filter(k=>k!==byId(a.remove)));return redraw('[data-do="edit"]')}
    if(a.src){
      const next=data.read(a.src);
      if(!next?.keys?.length){toast('No readings for this period. Your selection is unchanged.');return}
      sheet=next;commit(selected);return redraw('[data-src="'+a.src+'"]');
    }
    if(a.chart){metric=a.chart;save('clubs.chart',metric);redraw('[data-chart="'+metric+'"]');
      const area=$('.cc-over');if(book.matches)area.scrollTop=0;else view.scrollTop=0;
    }
  }
  dialog.addEventListener('click',act);view.addEventListener('click',act);
  view.addEventListener('change',e=>{
    if(e.target.id==='cc-metric'){metric=e.target.value;save('clubs.chart',metric);redraw('#cc-metric')}
    if(e.target.id==='cc-order'){order=e.target.value;save('clubs.order',order);redraw('#cc-order')}
  });
  views.compare=()=>{
    if(!sheet) init();
    return renderCompare();
  };
  function init(){
    sheet=data?.read(); selected=sheet?.prefs.clubs||[];
    if(!sheet?.rows.some(r=>r[0]===metric))metric='carry';
  }
  window.CC={open(){if(!unsaved)init();go('compare')},mark};
})();
