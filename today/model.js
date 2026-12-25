if(parent===window||!parent.todayModel)location.replace('../index.html?today')
const model=parent.todayModel()
const studioShots=bays=>bays.find(b=>b._fid==='bay-20261117-b3-v1')?.detail?.rangeShots||bays.slice().reverse().find(b=>b.detail?.rangeShots?.length)?.detail.rangeShots||[]
model.range=studioShots(model.bays)
model.golf={rounds:[],events:[]}
window.CADDIE=model
// Rounds and range days can land after Today opens: a slow connection, or coming back to an
// open app. The app then hands over a fresh copy. A screen that keeps a list of its own adds
// the function that rebuilds it to todayLists.
window.todayLists=[]
let redrawDue=false
window.todayRefresh=next=>{
 Object.assign(model,next,{golf:model.golf,range:studioShots(next.bays)})
 window.todayLists.forEach(rebuild=>rebuild())
 redrawDue=true;redrawToday()
}
function redrawToday(){
 // Nothing to redraw before the first page. Never redraw under an open sheet, and leave a
 // half-filled practice form alone. Other screens read the new copy when they are next drawn.
 if(!document.querySelector('#view')?.dataset.route)redrawDue=false
 if(!redrawDue||document.querySelector('dialog[open]'))return
 redrawDue=false
 if(['home','rounds','play','bag'].includes(active)){render(true);toast('Your latest records are in')}
}
document.addEventListener('close',redrawToday,true)
function latestEvents(){
 const events=model.golf.events.slice().sort((a,b)=>Number(a.closed)-Number(b.closed)||Date.parse(b.asOf)-Date.parse(a.asOf)||b.id.localeCompare(a.id,undefined,{numeric:true}))
 return ['daily','weekly'].map(k=>events.find(e=>e.kind===k)).filter(Boolean)
}
// Saved GOLF+ season standings, newest first. Incomplete rows are left out.
function savedRanks(){
 return model.golf.events.flatMap(e=>Array.isArray(e.rankingHistory)?e.rankingHistory:[]).filter(h=>h&&typeof h.season==='string'&&h.season.trim()&&Number.isInteger(h.rank)&&h.rank>0&&Number.isInteger(h.entries)&&h.entries>=h.rank&&Number.isFinite(Date.parse(h.asOf))).sort((a,b)=>Date.parse(b.asOf)-Date.parse(a.asOf))
}
// The name on screen has to match, and the season number too where both readings carry one.
function sameSeason(a,b){return a.season.trim()===b.season.trim()&&(a.seasonNumber==null||b.seasonNumber==null||a.seasonNumber===b.seasonNumber)}
// The season on screen is the newest reading's. One row a day, Eastern time: that day's last reading.
function seasonRanks(){
 const all=savedRanks(),days=new Set()
 return all.filter(h=>{
  const day=new Date(h.asOf).toLocaleDateString('en-US',{timeZone:'America/New_York'})
  return sameSeason(h,all[0])&&!days.has(day)&&days.add(day)
 })
}
function topShare(h){return (Math.ceil(h.rank*1000/h.entries)/10).toFixed(1)}
function placesMoved(n){return !Number.isInteger(n)?'—':n===0?'Even':(n>0?'↑ ':'↓ ')+Math.abs(n).toLocaleString('en-US')}
function tourTime(){return model.golf.asOf?new Date(model.golf.asOf).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET':'No saved events'}
function tourOpen(){const box=document.getElementById('tourBox');if(!box.open)box.showModal()}
function tourReturn(){document.getElementById('tourBox').close();if(model.golf.rounds.length&&active!=='putt')go('putt')}
function startTour(){
 const box=document.createElement('dialog')
 box.id='tourBox';box.style.cssText='border:0;background:var(--bg);color:var(--ink);padding:var(--top) 0 var(--low);margin:0;width:100%;height:100%;max-width:none;max-height:none'
 box.innerHTML='<button style="min-height:46px;padding-left:20px;font-weight:700" onclick="this.closest(&quot;dialog&quot;).close()">← Caddie HQ</button><iframe style="border:0;width:100%;height:calc(100% - 48px)" title="GOLF+ sync and grip settings" id="todayTour" src="../golfplus/index.html"></iframe>'
 document.body.append(box)
}
function receiveTour(snapshot){
 const latest=snapshot||{rounds:[],events:[]}
 if(JSON.stringify(latest)===JSON.stringify(model.golf))return
 const entering=!model.golf.rounds.length&&latest.rounds.length&&document.getElementById('tourBox')?.open
 Object.assign(model.golf,{asOf:null},latest)
 const studio=document.querySelector('#tdframe')
 if(studio?.getAttribute('src'))studio.contentWindow.location.reload()
 if(entering){tourReturn();return}
 if(active==='home'||active==='putt'){if(!snapshot&&active==='putt')go('home');else render(true)}
}
