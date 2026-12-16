// Bridge the two workspaces so that a compact screen never hides a deeper tool.
(() => {
 const panel=document.createElement('dialog');
 panel.id='all-tools';panel.setAttribute('aria-labelledby','tools-title');
 document.body.append(panel);
 let full=false;
 try{full=window.parent!==window && typeof window.parent.todayExit==='function'}catch{}
 const groups=[
   ['On the course',[
    ['Play','Hole maps, tee selection and scoring',()=>go('play')],
    ['Play Links','Fly the hole, compare clubs and swing',()=>full?parent.todayExit('links'):window.location.assign('../?links')],
    ['Rounds','Scorecards and hole reviews',()=>go('rounds',{sim:false})],
    ['Shot breakdown','Fairways, approaches and putting',()=>Today.breakdown()],
   ]],
   ['Equipment & practice',[
    ['Club finder','Saved carries and yardage gaps',()=>go('bag')],
    ['Compare clubs','TrackMan data, all eleven metrics',()=>CC.open()],
    ['Shot studio','View the swings behind each average',()=>Today.studio(true)],
    ['Train','Putting drills, grip tests and film',()=>go('train')],
    ['GOLF+','Putting tournaments and practice',()=>go('putt')]
   ]],
   ['Your history',[
    ['Search records','Find rounds, equipment and lessons',()=>go('records')],
    ['Handicap history','GHIN records and scoring mix',()=>go('rounds',{stats:true})],
    ['Simulator rounds','Review virtual scorecards separately',()=>go('rounds',{sim:true})]
   ]]
 ];
 const library=[
  ['Full scorecard','Approach club, misses, recovery and notes','live'],
  ['All cards','Log a completed round or a quick score','scores'],
  ['Round prep','Courses and plans for each hole','preps'],
  ['Courses','History, ratings and places to play','courses'],
  ['My bag','Club settings, history and bench','bag'],
  ['Equipment decisions','Tests and buying decisions','decisions'],
  ['Progress','Sessions, trends and delivery','game'],
  ['Activity log','Range, course, simulator and film','sessions'],
  ['Practice Lab','Swing and equipment experiments','practicelab'],
  ['Coach','Practice planner, lessons and streaks','coach'],
  ['Numbers','Metric definitions and sources','numbers'],
  ['Evidence timeline','Trace an observation back to its source','timeline'],
  ['Data & backup','Classic settings, export and import','data'],
  ['What’s new','Recent releases','landed']
 ];
 if(full)groups.push(['Classic',library.map(([title,sub,key])=>[title,sub,()=>parent.todayExit(key)])]);
 function show(){
   panel.innerHTML='<div class="tool-top"><h2 id="tools-title">All tools</h2><button aria-label="Close tools" onclick="this.closest(\'dialog\').close()">×</button></div><input type="search" placeholder="Find a tool" aria-label="Find a tool"><div class="tool-body"></div>';
   const filter=panel.querySelector('input'),body=panel.querySelector('.tool-body');
   const draw=()=>{
     const match=(name,sub)=>(name+' '+sub).toLowerCase().includes(filter.value.trim().toLowerCase());
     const html=groups.map(([name,a],j)=>{
       const actions=a.map(([title,sub],i)=>match(title,sub)?'<button data-group="'+j+'" data-i="'+i+'"><span><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span>'+ico('arrow',16)+'</button>':'').join('');
       return actions?'<section><h3>'+name+'</h3>'+actions+'</section>':'';
     }).join('');
     const classic=full?[]:library.filter(([t,s])=>match(t,s));
     const more=classic.length?'<section class="tool-classic"><h3>In the live app</h3><p>These tools use your live records in Classic.</p><p>'+classic.map(([t])=>esc(t)).join(' · ')+'</p><a href="https://mcdermottj639.github.io/Golf/?classic" target="_blank" rel="noopener noreferrer">Open Classic ↗</a></section>':'';
     body.innerHTML=(html+more)||'<p>No matching tools. Try “club” or “round”.</p>';body.scrollTop=0;
   };
   filter.oninput=draw;
   body.onclick=e=>{let b=e.target.closest('button');if(!b)return;panel.close();groups[b.dataset.group][1][b.dataset.i][2]()};
   draw();panel.showModal();
 }
 window.AllTools={show};
})();
