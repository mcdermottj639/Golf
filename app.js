/* Caddie HQ — Jack's golf command center. Vanilla JS, localStorage, no backend. */
(function(){
'use strict';

const LS_KEY = 'caddiehq_v1';
const TROUBLES = [
  ['three-putts','3-putts'], ['short-putts','Short putts'], ['bunkers','Bunkers'],
  ['off-tee','Off the tee'], ['approach','Approach'], ['chipping','Chipping'],
  ['wedge-distance','Wedge distance'], ['mental','Mental'],
];
const MISS_CYCLE = ['', 'make', 'L', 'R', 'S', 'Lg']; // 5-ft tap states
// How long a putt was. One tap on the green, and it is what turns a putt count into a
// putting statistic: a 2-putt from 40 feet is a good hole and a 2-putt from 5 is a dropped
// shot, and a putt count alone cannot tell them apart.
//
// The boundaries are not generic — every one of them is a line this project already draws,
// which is what makes the buckets worth counting:
//   ≤3     tap-in range. Separating it stops gimmes inflating the make rate, and a miss
//          from inside it is a real event rather than a rounding error.
//   4–6    the scoring zone, and HIS zone: the 5-ft test sits in the middle of it and the
//          left miss on short putts is the through-line of the whole putter saga. Where
//          `Short Putts — The Pop Stroke` applies.
//   7–12   the make-some window — birdie chances and par saves. Where strokes are won.
//   13–20  two-putt territory where a make is a bonus. The first real pace test.
//   21–30  lag proper: three-putt risk starts to climb steeply through here.
//   30+    the ladder distance. The 30-ft grind is measured here, so the on-course number
//          is directly comparable to the practice one for the first time.
const PUTT_DIST = [
  { k:'t',  lab:'≤3',    name:'inside 3 ft' },
  { k:'s',  lab:'4–6',   name:'4–6 ft' },
  { k:'m',  lab:'7–12',  name:'7–12 ft' },
  { k:'l',  lab:'13–20', name:'13–20 ft' },
  { k:'xl', lab:'21–30', name:'21–30 ft' },
  { k:'xxl',lab:'30+',   name:'over 30 ft' },
];
const PD = Object.fromEntries(PUTT_DIST.map(d => [d.k, d]));
// LAB (Dec 18 2026): how far the shot INTO THE GREEN was struck from, as one optional tap
// in the live logger — `h.ay`, a key from this ladder. A fixed vocabulary like PUTT_DIST
// and for the same reason: it can be counted. Changing a `k` orphans every hole logged
// with it, so add a bucket rather than resplitting. `lo`/`hi` are yards; `hi:null` is open.
const APP_DIST = [
  { k:'a', lab:'<50',     lo:0,   hi:50 },
  { k:'b', lab:'50–75',   lo:50,  hi:75 },
  { k:'c', lab:'75–100',  lo:75,  hi:100 },
  { k:'d', lab:'100–125', lo:100, hi:125 },
  { k:'e', lab:'125–150', lo:125, hi:150 },
  { k:'f', lab:'150–175', lo:150, hi:175 },
  { k:'g', lab:'175–200', lo:175, hi:200 },
  { k:'h', lab:'200+',    lo:200, hi:null },
];
const AD = Object.fromEntries(APP_DIST.map(d => [d.k, d]));
// A READER over hole arrays, never a second tally of anything the page already counts:
// it only looks at holes that carry a tapped yardage. A hole reaches a row by carrying
// evidence, never by failing to. Greens the drive took away (`noshot`) stay out of the
// hit rate — they ask a driving question, not a distance one — and are counted aside.
// The club is the approach club on a par 4/5 and the tee club on a par 3, where the tee
// shot IS the approach. `carryOf(key)` is optional: with it, a shot is also filed as
// short of / inside / past the tapped range by the club's CURRENT ladder carry.
function approachDist(holes, carryOf){
  const rows = new Map(APP_DIST.map(d => [d.k, { k:d.k, n:0, hit:0, girN:0, short:0, over:0, sN:0 }]));
  const fit = { under:{ n:0, short:0 }, inr:{ n:0, short:0 }, past:{ n:0, long:0 }, n:0 };
  let n = 0, noshot = 0;
  (holes || []).forEach(h => {
    const d = h && AD[h.ay]; if(!d) return;
    if(h.noshot){ noshot++; return; }
    const e = rows.get(d.k); n++; e.n++;
    if(h.gir === true || h.gir === false){
      e.girN++; if(h.gir) e.hit++; else if(h.gmiss === 'S') e.short++;
    }
    if(Number.isFinite(h.s) && Number.isFinite(h.par)){ e.sN++; e.over += h.s - h.par; }
    const key = h.par === 3 ? h.tee : h.app;
    const c = carryOf && key ? Number(carryOf(key)) : NaN;
    if(Number.isFinite(c) && c > 0 && (h.gir === true || h.gir === false)){
      fit.n++;
      if(c < d.lo){ fit.under.n++; if(h.gir === false && h.gmiss === 'S') fit.under.short++; }
      else if(d.hi != null && c > d.hi){ fit.past.n++; if(h.gir === false && h.gmiss === 'Lg') fit.past.long++; }
      else { fit.inr.n++; if(h.gir === false && h.gmiss === 'S') fit.inr.short++; }
    }
  });
  return { n, noshot, fit, rows: APP_DIST.map(d => rows.get(d.k)).filter(e => e.n) };
}
function ladderCarry(key){
  const row = (S.carries || []).find(c => clubKey(c.club) === key);
  const v = row && row.carry != null && row.carry !== '' ? Number(row.carry) : NaN;
  return Number.isFinite(v) ? v : null;
}
function approachDistTable(holes, note){
  const A = approachDist(holes, ladderCarry);
  if(!A.n) return '';
  const pct = (a, b) => b ? `${Math.round(a / b * 100)}%` : '—';
  const dash = '<span class="faint">—</span>';
  const f = A.fit, bits = [];
  if(f.under.n) bits.push(`<b>${f.under.n}</b> struck with a club whose carry is short of the range you tapped${f.under.short ? ` (<b>${f.under.short}</b> finished short)` : ''}`);
  if(f.inr.n) bits.push(`<b>${f.inr.n}</b> with a club that fits the range${f.inr.short ? ` (${f.inr.short} still short)` : ''}`);
  if(f.past.n) bits.push(`<b>${f.past.n}</b> with more club than the range${f.past.long ? ` (${f.past.long} long)` : ''}`);
  return `
  <h2>Into the green · by distance</h2>
  <div class="card" id="appdist">
    <table><tr><th>From</th><th>Shots</th><th>Green hit</th><th>Short</th><th>Hole vs par</th></tr>
      ${A.rows.map(e => `<tr>
        <td class="sm"><b>${esc(AD[e.k].lab)}</b><span class="sm faint"> yd</span></td>
        <td>${e.n}</td>
        <td>${e.girN ? `<b>${e.hit}/${e.girN}</b><span class="sm faint"> ${pct(e.hit, e.girN)}</span>` : dash}</td>
        <td class="sm">${e.short || dash}</td>
        <td class="sm">${e.sN ? `${e.over > 0 ? '+' : ''}${(e.over / e.sN).toFixed(2)}` : dash}</td></tr>`).join('')}
    </table>
    ${bits.length ? `<p class="sm" style="margin-top:8px"><b>Club against yardage</b> — of ${f.n} with a club and a green result: ${bits.join(' · ')}. Carries are today's bag numbers, not the day's.</p>` : ''}
    ${A.noshot ? `<p class="sm" style="margin-top:8px">${A.noshot} more had no play at the green and ${A.noshot === 1 ? 'is' : 'are'} left out.</p>` : ''}
    <p class="sm faint" style="margin-top:8px">${note || `Only holes where you tapped the yardage count. <b>Hole vs par</b> is the whole hole's score, so the tee shot is in it. No strokes-gained number yet: that needs a baseline table, which is waiting on your call.`}</p>
  </div>`;
}
// A conceded putt: the last one on the hole was given rather than holed. It still COUNTS
// — he scores it, everybody does — but it was never struck, and the difference matters in
// two opposite directions:
//   · given from the FIRST putt, it is a make he never hit. Counting it as one inflates
//     exactly the number this whole project is about (the short ones), so it comes out of
//     the make rate entirely rather than being credited: you cannot measure a putt that
//     was not attempted. Film is king, applied to a scorecard.
//   · given after a LAG, it is the opposite — evidence the first putt finished inside
//     gimme range, which is the closest thing to a proximity measurement the card has and
//     a straight win for the open distance-control fault.
const conceded = h => !!h.gimme && h.putts === 1;      // a make he never hit
const lagGiven = h => !!h.gimme && h.putts >= 2;       // a lag that finished inside the circle
// A hole records ONE putt by distance (Sep 8 2026 — Jack's call: total putts and the
// length of the putt he holed, and nothing else to tap on the green):
//   `pm` — the putt that WENT IN. On a one-putt hole it is the only putt there was; on a
//          longer one it is where the LAG left him, which is a proximity measurement and
//          the only one a scorecard has ever been able to produce.
//   `gimme` — the last one was given instead of holed, so there is no made distance. After
//          a lag that means it finished inside gimme range, which is the best proximity
//          result on the ladder rather than a missing one.
//   `pd` — where the first putt started. RETIRED as an input: the live logger stopped
//          asking on Sep 8 2026. Old cards still carry it and still render it, so the
//          reader below stays — but nothing computes a rate off it any more, because a
//          field that stops being logged would otherwise drift a number quietly.
// Both readers tolerate cards written before `pm` existed, where the single distance was
// stored as `pd` whatever the putt count — nothing has to be migrated to keep counting.
const puttFirstK = h => ((h.putts >= 2 ? h.pd : (h.pm || h.pd)) || null);
const puttMadeK  = h => (h.gimme ? null : ((h.putts === 1 ? (h.pm || h.pd) : h.pm) || null));
// WHY THERE IS NO MAKE RATE BY DISTANCE ANY MORE. It took the first putt's distance to
// record a putt he MISSED with a distance on it; without that field every putt the card
// carries a distance for is one that went in, so a make rate computed over them can only
// ever climb toward 100%. That is not a rate getting better, it is a denominator going
// missing — the same failure as the 171% lag rate, one step earlier. So the ladder below
// counts holed putts and where the lag left him, and says so; the short-putt conversion
// went back to the 5-ft mat test, which is where it lived before Aug 20.
const pdName = k => (PD[k] || { name:k }).name;
// The mental tab's vocabulary. A fixed set, in Jack's own words, so that "I got upset by
// stupid stuff" becomes something countable across rounds instead of a feeling that reads
// the same every time. Each one carries its IF-THEN — the response is decided at home,
// off the course, which is the whole point of deciding it in advance: on the 14th tee
// there is no deciding, only doing whatever was already decided.
const MENTAL_TRIGGERS = [
  { k:'opener', lab:'Opening tee shot', blurb:'Threw the first one away and it rattled you.',
    then:'The recovery needs no fixing — your second hole plays at your season average and a bad opening does not predict the round. What the opening hole costs is the opening hole, which makes this a WARM-UP and first-swing problem, not a resilience one. Prime the feel before the tee rather than hunting for it on the 4th, and commit to the fuller swing on the 1st instead of the safe short one — your own Golf Mind note says the straight driver ball needs the LONGER swing. If the miss is going somewhere your usual miss does not, that is a swing question and it needs film of a COLD swing, not a warmed-up one.' },
  { k:'slow', lab:'Slow play', blurb:'Waiting on every shot; the group ahead never moves.',
    then:'Do not stand over the ball early. Wait AWAY from it — pick the club and the target while you wait, and start the routine only when it is actually your turn. Your routine has a fixed length; let the waiting happen outside it, never inside it.' },
  { k:'partner', lab:'Random partners', blurb:'Chatter, gimmes, someone standing in your eyeline.',
    then:'The only response available is where you stand. Move so they are out of your eyeline for the ten seconds the shot takes. You get one comment in your head, then it is a course condition — you do not argue with wind either. Watch the FIRST THREE HOLES specifically: on the one card where you logged this, that is where the damage went.' },
  { k:'closing', lab:'Did not close', blurb:'Up in the match, or a good score going, and it slipped.',
    then:'Same routine, same target selection as the 2nd hole — closing is not a different skill, it is the refusal to change anything. The one legitimate change: one more club, aimed at the middle. That is protecting a lead correctly; steering is not.' },
  { k:'anger', lab:'Anger at a shot', blurb:'It was gone, and you carried it to the next one.',
    then:'Ten yards of walking, then the club goes back in the bag and the hole is filed. The rule is not "do not be angry" — it is that anger gets a container with an end you can see.' },
  { k:'drift', lab:'Checked out', blurb:'Went through the motions — no target, no routine.',
    then:'Attention comes back through a target, not through effort. Next shot, name the smallest thing you can see — a branch, a mower line, a bunker lip — out loud. If you cannot name one, you are not in the round yet.' },
  { k:'score', lab:'Score math', blurb:'Adding the round up while it was still going.',
    then:'Convert it to the hole in front of you: what number makes THIS hole fine? Play that one. The arithmetic still works in the car.' },
  { k:'rush', lab:'Rushed', blurb:'Played quicker than your own routine.',
    then:'Count the beats — read, one rehearsal, step in, go. Rushing shows up as the rehearsal disappearing first, every time, so that is the one to check.' },
  { k:'body', lab:'Tired · hungry · hot', blurb:'A physical state wearing a mental costume.',
    then:'Eat before you diagnose your head. Water at every tee from the 10th and food at the turn whether you want it or not — the standing advice is that a lot of late-round collapses are blood sugar rather than character. That is general practice, not something measured about you.' },
];
const MENTAL_WHEN = [['open','Opening holes'], ['mid','Middle'], ['close','Closing stretch'], ['after','After a blow-up']];
const FOCUS_LAB = ['', 'Gone', 'Patchy', 'In and out', 'Good', 'Locked in'];
// Bump this WITH `CACHE` in sw.js — they're the same build, and the Data tab shows this
// one so "is the new version actually on the phone?" is answerable without guessing.
const BUILD = 'v344';
// The app's own changelog. coach-feed.json carries DATA updates and announces itself
// through them; a change to the app ITSELF has no other route onto the phone and nowhere
// else to say what it did, so it is written here and merged into Home's What's new block
// alongside the feed updates. Newest first. Add a block whenever BUILD is bumped — an
// update he can't see landed is indistinguishable from one that didn't.
const RELEASES = [
  { b:'v344', d:'2027-01-01', items:['GOLF+ · Check Stimp and the green speed label for each round. Trends shows how many misses have a direction. Tap unclassified misses to see each leave.'] },
  { b:'v343', d:'2027-01-01', items:['GOLF+ · Tap a miss to see the putts and average distance left. Compare a round, running totals and the whole event. Trends charts your daily, weekly and single-player rounds by date, speed and grip.'] },
  { b:'v342', d:'2026-12-31', items:['Play Links · After a hole, the plan card says how it went: your tee club against the plan, and your miss at the green against the one the plan warned about. It also shows the green warning before that shot. Play → Live stats counts greens hit by distance when you tap the yards. Shadow Wood North and South play on real ground.'] },
  { b:'v341', d:'2026-12-31', items:['Play Links · Cuts cut again. If your thumb drifted left on the way down, an up-left swing flew as a straight pull. It now bends back to the right. Draws get the same fix, and a straight swing is unchanged.'] },
  { b:'v340', d:'2026-12-28', items:['Shadow Wood · Open Plan shots in Play. Pinch or drag to inspect any landing area, compare saved club carries and build your hole one shot at a time. Plans last until reload and stay separate from scores.'] },
  { b:'v339', d:'2026-12-27', items:['Shadow Wood · New April 2025 aerials and illustrated guides for all 36 holes. Tap to measure anywhere, set your ball or zoom to the green. The map uses estimated positions. The tee card shows the published yardage.'] },
  { b:'v338', d:'2026-12-27', items:['Shadow Wood · All 36 holes now have satellite links for the full hole and green. See approximate fairway, green, bunker and water outlines from 2022 aerials in Play, Course Prep and live guides. Check conditions on the course.'] },
  { b:'v337', d:'2026-12-27', items:['Today · The tee shot pad now says what Left, Hit and Right are for: your fairway. It shows what you tapped and your fairway count for the round.','On your phone, the Hole guide link no longer sits under the clock and signal.'] },
  { b:'v336', d:'2026-12-27', items:['On your phone, the search and theme buttons, the Course to Recap steps and the Locate button no longer sit under the clock and signal.'] },
  { b:'v335', d:'2026-12-27', items:['One round now: you log it in Play, and Classic shows that same card. Full scorecard in Classic opens it, with a Continue in Play button.','Classic\'s own live card is still there for a course Play does not have.'] },
  { b:'v334', d:'2026-12-27', items:['Today · Save now goes straight to the next hole. Close takes you back to the map.','After each save an Undo bar shows until your next tap. Undo reopens the hole you just saved with your taps still there.','You can delete a round you finished in Play: Card, Saved rounds, the round, Delete this round. It asks first and comes out of your stats.'] },
  { b:'v333', d:'2026-12-27', items:['Today · On the hole screen, tap the hole name to jump to any hole.','Close and Card no longer hide under the clock and signal on your phone, and the hole fits the folded screen.','New: Discard this round, in the hole list and on the scorecard. It clears the card you are filling in and asks first. Finished rounds are not touched.'] },
  { b:'v332', d:'2026-12-27', items:['Today · Play now asks how long the putt you holed was, or Given, once you tap your putts. Classic has always asked. Rounds finished in Play carry it into your putting stats.','Your fairways, greens, putts and up and down show on the hole screen from the second hole on. Tap them for Live stats: where your misses go, your scoring, the putts you holed by length, and how you stand against last time here.','The scorecard shows up and down, a note when an OB cost you strokes, and how you stand against your last round here.','Hole guide on the hole screen opens the photo or drawing of the hole with your plan. Back returns to the hole with your taps kept.','The tee shot box shows the club you hit last time here and where it finished.'] },
  { b:'v331', d:'2026-12-27', items:['Fixed: Shadow Wood North was showing South\'s hole plan in Courses and in Play Links. North has no plan yet, so it now shows none.'] },
  { b:'v330', d:'2026-12-27', items:['Today · Logging a hole is one screen. Tap your score, your putts, and where the tee shot and the shot into the green finished, then Save. Only the score is needed.','The scorecard reads like a paper card: both nines, a circle for a birdie, a square for a bogey, and L, R, S or Lg where you missed. Tap a hole to log or change it.','Your plan for the hole shows at the top when the course has one.','Putts stay blank until you tap a number. A hole you skip no longer counts as two putts.','Rounds finished in Play now carry your misses, OB, the club and yards into the green, and your notes into your stats, the same as Classic.'] },
  { b:'v329', d:'2026-12-26', items:['Play has a Round prep button. It opens your plan for the course on screen, or the Round prep list if that course has no plan.','Shadow Wood South has a first plan: where the water and sand are on each hole, in yards from the White tees. It is made from the card and aerial photos from fall 2022, not from a round, so check it against what you see.'] },
  { b:'v328', d:'2026-12-26', items:['Shadow Wood North and South have real hole maps. In Today, Play shows an aerial photo of each hole with the tee-to-green line. In Courses, Interactive map measures from your spot to the green.','The lines are traced from public aerial photos taken in fall 2022, so a tree or bunker may have changed. North matched your round. South has not been checked on the course yet: tell me if a hole number looks wrong.','Only the route is drawn in Hole guide. Bunkers and water are not outlined there.'] },
  { b:'v327', d:'2026-12-26', items:['Shadow Wood North and South are in Courses, each with its own scorecard. Par and stroke index fill in when you start a live round, and Hole guide shows the yards from the tee.','Hole maps are not available for either course yet. South has tee ratings; for North, enter rating and slope from the card.'] },
  { b:'v326', d:'2026-12-25', items:['Real slopes · Course Prep, the live hole and Play Links show how far each hole climbs or drops, from USGS elevation, on 26 courses.','New in the live logger: tap how many yards you had into the green. It is optional, and it builds a hit rate by distance.','Coach shows where your strokes go: off the tee, into the green, short game and putting, against par.','Play Links · Your round plan shows on the tee, a side view appears inside 60 yards, and the back arrow goes to Links home. New sounds.'] },
  { b:'v325', d:'2026-12-25', items:['Decisions knows you chose your Spider. It used to tell you to exchange it.','The club pages follow your bag: the Mini Driver reads 13.5°, and the wedge pages and lay-up yards leave out wedges you do not carry.','The putting test starts from the putter you play. The old shortlist is folded, not gone.'] },
  { b:'v324', d:'2026-12-24', items:['The app opens when your signal connects but hangs. It used to stay on the launch screen.','On a weak signal the first open after an update is much faster, and everything on screen comes from one version.','A coach note that lands while you are starting a round no longer clears what you typed.'] },
  { b:'v323', d:'2026-12-24', items:['Today · Back goes to the screen you were on, at the same spot, or closes the open panel. A reload opens the same screen again.','Tapping GOLF+ on Today no longer freezes the app, and a round that arrives while Today is open now shows there.','Opening the app again on a weak signal is much faster, because it keeps the files your phone already has.','The old design no longer flashes when the app opens on Today. The GOLF+ rank history starts fresh each season, with one line a day.'] },
  { b:'v322', d:'2026-12-23', items:['Play Links · On approach shots the camera now keeps the flag in view as the ball lands, and a straight shot leaves a straight line.','A Draw stroke that starts a little off center no longer moves your aim. Cancel a shot and your original line and power come back.','Play Links opens offline right after an update again.','New choice in Putting style: set your line as you cross the ball. It stays off unless you turn it on.'] },
  { b:'v321', d:'2026-12-23', items:['GOLF+ · Your season rank now shows on Today and at the top of the GOLF+ screen, with points, weekly movement and history.'] },
  { b:'v320', d:'2026-12-21', items:['GOLF+ · Compare 18-hole practice and tournament rounds, review matched starts and split first-putt results by green speed in Caddie HQ.'] },
  { b:'v319', d:'2026-12-17', items:['Play Links · Draw has a longer follow-through. Sweep nearly halfway up for Stock and close to the top for High. Start near the ball or pull down elsewhere on the course to keep your aim steady.', 'Chips break on the slope after landing. Putts catch the edge, lip out or drop according to speed and line. Ball rotation, contact sounds and replay follow the shot.'] },
  { b:'v318', d:'2026-12-16', items:['Play Links · A lighter first cut, close-cropped fringe and deeper rough change how the ball sits and plays. Short chips send up fewer clippings.','See the ball in the sand, even from behind a bunker lip. Watch a pitch settle sooner than a drive, with short roll shown in feet.','The sky and green stay consistent through each hole. Approach suggestions account for the wind, lie and rollout.'] },
  { b:'v317', d:'2026-12-16', items:['Play Links · Swing up-right for a draw and up-left for a fade. Taking it back the other way adds bend. Low shots have twice the room, with a higher threshold for High.','The live guide shows path, start line and peak. Follow the flight from behind in Director or Chase.','For backspin, finish at Stock or High and flick down. Angle the flick left or right to steer the check on the green. Try it in Draw guide without counting a stroke.','Watch the spray from sand, the grass kicked up in rough and the first bounce on the green. Change green firmness under Lab → Conditions.','The next tee opens automatically after five seconds. Tap Stay to review the hole, or turn off auto-advance in Lab.'] },
  { b:'v316', d:'2026-12-16', items:['Links now opens on a course and mode picker. Your nearest playable course comes first when a saved location is available.','Draw controls carry, height, curve and spin. Try the practice pad, then use the same gesture on the course. Putts keep pace and line separate.','Follow the new flight tracer and height chart. Open Shot review after the hole or tap Next hole to play on.','Choose Book and Swap sides to move the course to the other screen.'] },
  { b:'v315', d:'2026-12-16', items:['Play Links now starts with Draw to Hit for shots and putts. Start on the ball, pull back along the guide and sweep through.','Watch the feedback as you draw. A canceled stroke leaves the ball in place. You can still choose a different swing or putting style.'] },
  { b:'v314', d:'2026-12-16', items:['Today opens in Full with a single scroll across the open screen. Choose Book in the header for two independent pages.','On course, tap Putting to compare finish distance bands and see one mark per tracked hole. Select a band or a mark to find the original scorecard. Concessions and missing lengths stay separate.'] },
  { b:'v313', d:'2026-12-16', items:['Flyover keeps distance labels clear of Back. Play Links positions controls around folded status indicators and the Book hinge.','Tempo shows its swing icon. In Classic Links, a compact plan and scorecard keep the ball, map and controls usable on either side.'] },
  { b:'v312', d:'2026-12-16', items:['MOWN FAIRWAY STRIPES IN LINKS: fairways and tee boxes in the 3D view now have light and dark bands running tee to green, like a freshly mowed course. It is only shading, so where the ball lies, how it rolls and your score are exactly as before.'] },
  { b:'v311', d:'2026-12-16', items:['Play Links opens directly from Today. Tools and Classic stay clear of the phone status panel.','Today shows the running app version. The update check now distinguishes an installation in progress from a completed update.'] },
  { b:'v308', d:'2026-12-16', items:['Open Play Links for full-screen golf with your bag. Fly a hole, compare clubs and save a shot plan.','Try four swings, three putting styles and a nine-putt challenge. Find the daily challenge and older scores under Lab → Classic Links.'] },
  { b:'v307', d:'2026-12-15', items:['Compare clubs across 11 TrackMan metrics from Today, Bag or Studio. Switch between your latest day and all sessions.', 'Tap into on-course results by club and hole. Open Tools to find the full scorecard, practice tools and backups.'] },
  { b:'v306', d:'2026-12-15', items:['Today brings course cards, scoring trends, Studio and your private putting dashboard together. Use Classic to return to Overview.'] },
  { b:'v305', d:'2026-12-15', items:['GOLF+ sync. Connect once with your private code. Your standings, round history and putting stats refresh on opening the dashboard. The last saved rounds remain available offline.'] },
  { b:'v304', d:'2026-12-15', items:['GOLF+ Putting opens from Overview and Putting Lab. Track event standings, compare rounds against the field and top ten, and inspect every putt by distance or grip.','Your VR history has its own storage. It never changes your handicap, on-course stats, practice sessions or film.'] },
  { b:'v303', d:'2026-12-13', items:['DEC 13 PUTTING FILM, REVERSE OVERLAP: 3 slow-mo putts on the Spider are in the Putting film room. Tempo 1.87:1 (0.49 s back, 0.26 s through), right on your 1.9:1. The first two putts started 0.5° apart.','WHAT THE CAMERA COULD SEE: one camera behind the ball. The head comes back a little closer to you than it went out, the same as Dec 11, and it sits higher coming through than going back. From behind, a lift and the head tipping forward look alike, so nothing on the diagnosis changes. Path into the ball, face and strike are not readable from this angle.','The stroke grid has a Dec 13 column. The face-on clip to-do now also settles the lift question.'] },
  { b:'v302', d:'2026-12-11', items:['OVERVIEW, NUMBERS FIRST: the header is one short row and Overview drops its big headline and tagline. The hero shows your four numbers first, then The one thing in one line (tap it for the full card), then Start a round, Explore courses and Play Links in one row. Other pages keep their title.','AT A GLANCE under the hero: where your strokes go (off the tee, greens, up & down, putts, with a red ring on the lowest of the three rates), a 1 / 2 / 3+ putt bar with face and tempo from your latest putting film, and course vs sim (18-hole averages and the gap). Every figure is one Overview already shows; nothing is recalculated.','TILES AND ONE TABLE: the stat row and the hero numbers are tiles (label, big number, note), two across on a small phone. The indoor rounds are one table; tap a row for that round, and the full cards are one tap away. On the Duo inner screen, 📖 Book puts all of this on the left page and the rest on the right.'] },
  { b:'v301', d:'2026-12-11', items:['FULL PUTTER HISTORY: every putter row in Bag, and every putter on the bench, now opens its own history: film sessions, the stroke-grid columns filmed on it, make tests and bag changes, with the club notes on top. Read straight from the record, nothing copied.'] },
  { b:'v300', d:'2026-12-11', items:['SPIDER TOUR X IS YOUR PUTTER: The L-neck Spider is in the bag from Dec 10 and the LINK.2.1 moves to the bench, kept. The Spider shows its neck, 21° toe hang, 3° loft and 70° lie as retail specs.','DEC 11 PUTTING FILM: 14 clips, 12 putts, five camera angles are in the Putting film room. The face comes back to where you aimed it within 0.7°. The path into the ball runs 0.5–5° left on 10 of 10, and your aim sat 0.3–2.8° left (±1°). Conventional and claw looked the same; lowered hands showed no clear gain.','TEMPO IS 1.9:1: Your call. Twelve putts averaged 1.9, with the through-stroke at 0.24–0.29 s every time. 1.79, 2.0 and 1.49 stay in the record as earlier readings.','ONE NEW OPEN ITEM, ONE NEW DRILL: Path left is on the Putting diagnosis with its uncertainty spelled out. Coach has a 10-minute check for it — stick on the target line, toes parallel, a coin gate. The stroke grid has a Dec 11 column for the Spider.'] },
  { b:'v298', d:'2026-12-02', items:['BIGGER SMALL PRINT: Every label and number in the app is now at least 11 px, Apple\'s minimum for iPhone text. Wording, numbers and layout are unchanged.','EASIER TO TAP: Small buttons, chips and section jumpers keep their look but now have a taller invisible tap area, closer to Apple\'s 44 pt target.'] },
  { b:'v297', d:'2026-11-18', items:['TIGHTER ¾ AND ½ SWINGS IN LINKS (beta, off by default): on the Links menu there is a new switch under the distance slider. Turn it on and a controlled ¾ or ½ swing scatters a little less than it does now, so choosing a smaller swing is a real way to find a green. Your yellow landing oval shrinks to match. Full swings, putting and scores for anyone who leaves it off are unchanged.'] },
  { b:'v296', d:'2026-11-17', items:['56° GRADED: you said the three 56° swings in the Lower Hands Experiment were full, so Practice Lab now grades them against the 1.10 wedge line. All three come out held: smash 0.91–1.06, ball speed below club speed. 0 of 3 clean, so the 56° has no clean carry from this session. Tap a different swing type on the 56° chip if that changes.', 'NOV 17 IS A RANGE DAY NOW: the 110 swings were only in Practice Lab, so Days/Activity, Cumulative and Compare never saw them. Three bay records (B1 · B2 · B3) now carry the same shots with the same clean/held call. Playing carries unchanged.'] },
  { b:'v295', d:'2026-11-17', items:['PRACTICE LAB: Progress has a new Practice Lab for swing and gear experiments. First one is today\'s Lower Hands Experiment — all 110 sim swings across B1 (baseline), B2 (lower hands, 6 irons) and B3 (exaggerated). Pick a club to see carry, delivery, flight and contact batch by batch, with every shot underneath.','KEPT APART: improvements, regressions and unclear changes are separate lists, not one score. 6i strike 4/10 → 12/12 clean, carry +13.6 yd (B2+B3 weighted); 5i path −7.5° → −9.7° (worse). Mini–5W and 5i–6i are flagged Needs retest.','NOTHING MOVES IN YOUR BAG: practice carries never change playing carries. 56° stays unclassified until you say full or partial. A retest planner logs the next controlled test. On the Duo inner screen, 📖 Book splits it into two pages.'] },
  { b:'v294', d:'2026-11-16', items:['SUNLIT TREES IN LINKS: In the 3D view each tree crown now catches the sun. The side facing the light is warm and bright, the far side cool and dim, and the underside darker. It matches the direction the tree and flag shadows already fall. Looks only: shots, lies and scores are unchanged.'] },
  { b:'v293', d:'2026-11-14', items:['TODAY BY CLUB: Nov 14 now combines all retained shots into one result per club: old Forged 4i 153.6, 6i 142.3, 7i 129.3 and 5W 192.3 yd. All 72 source shots and 16 exclusions stay recorded; playing carries stay unchanged.','Club first stays in Swing Thoughts for your process. Today’s stats no longer split into a before/after cue test. Old KING Forged results remain separate from KING TEC history.'] },
  { b:'v292', d:'2026-11-14', items:['TODAY’S SIM: all irons were old KING Forged / KBS 120 stiff. Before → club first: 4i 160.0 → 148.7 yd; 7i 122.5 → 136.1 yd. 56 clean of 72 shots. Old equipment and cue phases stay separate in sessions, history and Compare clubs.','Club first saved in Swing Thoughts. 5W returns with a 192.3 yd measured offer (6/11); 3H return in progress with its carry/history saved. KING TEC irons, benched 4i and playing distances unchanged.'] },
  { b:'v291', d:'2026-11-11', items:['TONIGHT\'S SIM NUMBERS: Mini, 3H and 4H from Nov 11 are in Swing, every shot, all off the deck. With mishits held out (same rule as Nov 4): mini 196 carry (7 of 15), 3H 190 (11 of 26), 4H 178 (4 of 6). Each is parked on its Bag row as an offer to tap. Playing carries stay 201 / 187 / 178.'] },
  { b:'v290', d:'2026-11-11', items:['COURSE TO RECAP: Compact journey controls link Courses, course prep, the current hole guide, live scoring and saved round evidence without replacing any existing features.','RETURN WITH CONTEXT: Back/Forward and refresh restore the current view and Rounds tab in this browser; course and hole selection stays in session-only UI storage. No course coordinates or records enter the URL.'] },
  { b:'v289', d:'2026-11-11', items:['FIVE MORE PLAYED COURSES: Quail Brook, Middletown Country Club, Broad Run, the historical Old Corkscrew layout and Quail Village are downloadable on demand with exact scorecards and clean 9/10 live-round boundaries.','85 VERIFIED MAPS: Quail Brook, Middletown, Broad Run and Old Corkscrew have all 18 guides and interactive maps. Quail Village has 13; holes 14–18 are clearly marked unavailable because the remaining source routes could not be identified without guessing. Old Corkscrew is labeled historical because daily golf operations have ended.'] },
  { b:'v288', d:'2026-11-04', items:['COMPARE CLUBS: Bag now has a Compare clubs card. Tap any clubs with sim data and see carry + roll bars and a side-by-side table: carry, roll, total, peak height, speeds, smash, launch, spin, path and face-to-path. Switch between each club\'s latest day and all sessions. Mishits stay out, and returned clubs like the 3W still show.'] },
  { b:'v287', d:'2026-11-04', items:['ONE CARD PER FINDING: When the same takeaway fits several clubs, the bay day now shows it once as a small table instead of a card per club. Nov 4 reads: 4 clubs, how far each rolls after landing — most 3-hybrid (+36 yd), least driver (+21 yd).'] },
  { b:'v286', d:'2026-11-04', items:['LONGEST CLUB FIRST: A range day now lists clubs in bag order, longest at the top: Driver, Mini, then the hybrids and down through the irons and wedges. That applies to the charts, Exact club data and the shot tables.'] },
  { b:'v285', d:'2026-11-04', items:['TEE SHOTS FROM TONIGHT\'S SIM: Just the tee-shot numbers, no round. Stealth driver: 3 clean of 5 at 215 carry (2 under 1.40 smash held out). Mini off a tee: 5 of 5 at 205 carry, 217 total. Both sit in Swing on Nov 4. The driver 215 is parked on the Driver row as an offer to tap; no playing carry changed.'] },
  { b:'v284', d:'2026-11-04', items:['SEP 15 MINI, SECOND SET: The other 7-shot mini table from Sep 15 is in, on the same day as the first. Same mishit rule as today: 5 clean at 180 carry. Sep 15 now reads 177 over 9 clean shots from both sets, and the Bag tile shows it.'] },
  { b:'v283', d:'2026-11-04', items:['SEP 15 MINI, FULL TABLE: Your two recordings filled in every column for the 10 mini shots (TrackMan 3 Wood, 15.5° then). Same mishit rule as today: 4 clean at 174 carry, 205 total. The Bag row now reads Nov 4 201 · Sep 15 174 · Sep 14 182.'] },
  { b:'v282', d:'2026-11-04', items:['MINI DRIVER HISTORY: The mini is 13.5° now. Its September numbers (at 15.5°) were filed by TrackMan as 3w and sat under the 3-wood; they now sit under the mini: Sep 14 Map My Bag 182 and Sep 15 range 168 (2 tops held out). With today\'s 201 they show on the mini\'s Bag row and in its club history. All three were off the deck.'] },
  { b:'v281', d:'2026-11-04', items:['OFF THE DECK: Today\'s 3H, 4H and mini driver numbers are now labelled as hit off the ground, not a tee — on each range session and on the Bag rows. Carries stay 187 / 178 / 201. Off a tee the mini will likely carry farther; that is not measured yet.'] },
  { b:'v280', d:'2026-11-04', items:['MINI DRIVER IS BACK: The TaylorMade r7 Quad mini is in the bag again (13 clubs) and plays 201. That comes from today\'s range session — 8 shots, 2 low ones held out by the same rule as the hybrids, so 6 clean at 201 carry and 229 total. TrackMan filed them as 3 Wood; they are on the mini. The session sits in Swing with the hybrids.'] },
  { b:'v279', d:'2026-11-04', items:['HYBRID CARRIES ARE LIVE: At your call, the 3H now plays 187 and the 4H 178 everywhere a carry is used — the Bag, the live-round club chips and Course Prep. They come straight from the Nov 4 range session with the mishits held out, the same numbers that were sitting there as offers.'] },
  { b:'v278', d:'2026-11-04', items:['3H VS 4H ON THE RANGE: Your Nov 4 hybrid session is in Swing — 32 shots with the new PING 3H and 12 with the 4H, every row from your recordings. With the mishits held out (no club read, smash under 1.40 or apex under 40 ft), the 3H carried 187 (16 clean) and the 4H 178 (6 clean): about a 9-yard gap. The 3H launches lower with less spin and rolls out about 23 yards more. Both numbers sit on the Bag rows as offers to tap; your playing carries did not change. The two early warm-up batches are kept in the source file only.'] },
  { b:'v277', d:'2026-11-04', items:['WATER MOVES IN LINKS: In the 3D view every pond and inlet now ripples — crossing waves, a sun glint and a sky reflection that turns bluer as you look along the surface — instead of the flat teal sheet. It moves whenever anything else does (the camera, your pull, the ball in flight) and for about four seconds after, then holds still so the game keeps saving your battery when you leave it idle; Reduce Motion keeps it still throughout. Scenery only: a water lie is still decided by the mapped polygon, so no shot, bounce, penalty or score changes.'] },
  { b:'v276', d:'2026-11-04', items:['FIVE MORE PLAYED COURSES: Princeton Country Club, Makefield Highlands, Mountain View (NJ), Northampton Valley and Westover are now downloadable on demand with exact tee cards and clean front-nine/back-nine live-round order.','MAPS ONLY WHERE THE ROUTES ARE REAL: Northampton Valley and Westover add 36 hole guides and 36 interactive maps. Princeton, Makefield and Mountain View still give you their scorecards and live-round setup, but clearly mark all 54 maps under review because no verified numbered routes were available. Nothing was guessed, and existing rounds, notes, clubs and downloads stay untouched.'] },
  { b:'v275', d:'2026-11-03', items:['COURSES OPEN ON THE MAP: A course without the club’s own hole illustrations, like Lakeside, now opens on the Interactive map instead of a sketchy drawn guide. Pound Ridge, Metedeconk and other courses with club art still open on Hole guide, and the guide tab is one tap away everywhere.'] },
  { b:'v274', d:'2026-11-03', items:['PUTTING TEMPO SET TO 1.79:1: Your call from Jarvis. The Putting stroke evolution grid now reads Tempo as 1.79:1 against the 2:1 target — a touch quick. The 2.0 and 1.49 readings stay in the record as superseded, and the Oct 30 shootout no longer says the tempo question is open.'] },
  { b:'v273', d:'2026-11-02', items:['SHADOWS FALL AWAY FROM THE SUN IN LINKS: In the 3D view every tree now throws a long shadow across the ground away from the afternoon sun instead of a round blob parked beside its trunk, the flagstick casts a thin strip on the green, and your ball\'s shadow slides along the ground under it as the ball climbs, so you can read how high a shot is from behind. Scenery only: no lie, bounce, score or course data changes.'] },
  { b:'v272', d:'2026-10-31', items:['PUTTER LENGTHS: Your LINK.2.1 and Spider Tour X are 34″ and the Newport 2 is 35″ — each putter now shows its length beside its name in Bag. The LINK’s only open spec is head weight.'] },
  { b:'v271', d:'2026-10-31', items:['CLUB NOTES YOU CAN SCAN: A club in your bag now shows one summary line under its specs, with the long history folded under Full notes, split into short paragraphs. The LINK.2.1 also gets four fact tiles: loft, lie, grip and what is still unknown.'] },
  { b:'v270', d:'2026-10-30', items:['PUTT ROLL PATHS: The Oct 30 putter shootout now draws how every ball actually rolled — one top-down panel per putter, ball at the bottom, cup on top, solid green for holed and dashed for missed. You can see the Spider misses sliding right and the two LINK misses breaking left. The putter head\'s own path is not on it: that camera sits behind the ball, so the head\'s arc needs an overhead or face-on clip.'] },
  { b:'v269', d:'2026-10-30', items:['PUTTER SHOOTOUT AS A PICTURE: The Oct 30 session now opens on a chart — one row per putter, a dot for every putt where it started at the cup, filled when it went in. The long write-up is cut to four lines; how it was measured sits folded underneath.'] },
  { b:'v268', d:'2026-10-30', items:['MARK A CLUB SOLD: Every club on the bench now has Mark as sold. Confirm it and the club leaves the bench and every club list for good; its shots, rounds and saved carries stay in your history, and a line goes in Bag history. Sold clubs sit in a small Sold list at the bottom of the bench with Move back to bench, in case you tapped the wrong one.'] },
  { b:'v267', d:'2026-10-30', items:['PUTTER SHOOTOUT ON FILM: Your Oct 30 test — Spider Tour X, LINK.2.1 at 70° and Newport 2, five putts each from about five feet — is in the Putting film room. Spider and Newport made 3, the LINK 2; the Spider started the ball most consistently, the LINK closest to the hole before the mat broke two of its misses left, and the Newport scattered most. Five putts a putter cannot separate make rates, and nothing in your bag changed.','TEMPO, FLAGGED NOT CHANGED: This film reads 1.49:1 on all three putters. That disagrees with the 2.0:1 the app holds, so both stand side by side until you decide; lie angle, face and strike need a face-on camera and are marked not measurable.'] },
  { b:'v266', d:'2026-10-28', items:['FIVE MORE COURSES: Granite Links, Bass River, Basin Harbor, Vermont National and Fox Hollow (NJ) now have on-demand packs — 99 new hole guides and 99 interactive maps.','EXACT ROUTES & HONEST CARDS: Granite keeps Granite, Quincy and Milton distinct and defaults to your Granite/Quincy routing. Conflicting scorecard rows and ratings are omitted instead of blended; Islands End and New York Country Club stay queued until reusable hole geometry is available. Existing rounds, notes, targets and downloads are unchanged.'] },
  { b:'v264', d:'2026-10-26', items:['LINKS SCORECARD YOU CAN SHARE: Finish a round and the screen now shows a scorecard image — course, date, tees, your score to par, every hole with birdie circles and bogey squares, fairways, greens, putts and longest drive. Share scorecard opens your phone\'s share sheet (or saves the PNG); long-press the picture to save it too. The card says it is a simulated game, so it cannot pass for a real-course score.','YOUR RECORD AT EACH COURSE: Links keeps your last 20 completed rounds per course and length. The round-complete screen shows rounds played, best, average and your previous scores there; the course picker reads Best of N once you have played a course more than once. Practice rounds are not recorded, the same rule best scores already follow. Game preferences only — nothing touches your golf records.'] },
  { b:'v263', d:'2026-10-24', items:['BAG: Returned DS-ADAPT 3-wood and Hi-Toe 58° removed from owned equipment and playing selectors. Past shots remain in history.'] },
  { b:'v262', d:'2026-10-24', items:['BAG: PING G440 3H joins the bag; Cobra Utility 2i moves to the bench with its saved carries and history. Existing 4H retained; 3H distances await measurement.'] },
  { b:'v261', d:'2026-10-23', items:['EVERY HOLE GETS A RECAP: Hole out to see your score, putts, fairway, green in regulation, penalties and shot-by-shot story. Chip-ins, bunker hole-outs, aces and long putts get a special callout. Next hole and Try shot again stay within reach.','SMOOTHER FLIGHT AND PUTTING: Course surfaces draw in a stable order to prevent overlapping fairway colors during flight. The follow camera adapts to frame rate, putts show distance to the cup and finish sooner, the green is easier on the eyes, and old shot banners clear before the next swing or hole.'] },
  { b:'v260', d:'2026-10-23', items:['CLEAR SHOT LABELS: Pin and carry distances stay clear of Landing spot, the swing rail and other course controls. Labels adjust when switching sides or inspecting your landing area. The tee view is a little higher and farther back so you can see more of the landing area while keeping the ball in view.'] },
  { b:'v259', d:'2026-10-23', items:['SCOUT YOUR LANDING: In Links, tap Landing spot to move above your predicted landing area. Tap or drag to adjust your aim with a steady camera, then Back to tee or Back to ball to swing. Your club, shot shape and aim stay selected; inspecting a landing never takes a stroke. Works in the offline map fallback too.'] },
  { b:'v258', d:'2026-10-23', items:['LINKS SWING RAIL: Pull the side grip down for power, watch the club load, and release. Full power stays on screen; switch sides or slide away to cancel. Pin distance, predicted carry and short/long feedback are clearer.','PRACTISE THE SAME SHOT: Try shot again restores your lie and wind for club comparisons; practice rounds do not replace best scores and daily challenges stay scored. Irons and wedges have distinct heads, bunkers have visible lips, and flags are easier to see. Scorecard and mapped distances are identified separately; terrain remains approximate.'] },
  { b:'v257', d:'2026-10-23', items:['LINKS IN 3D: Play from behind the ball, pull the thumb pad to swing, and follow your ball through the air to its landing. Club and shot-shape controls open over the course; the mini-map focuses on your current hole. Your Caddie plan and a clear exit stay close at hand.','MAPPED ROUTES, SIMULATED SCENERY: The game uses your course packs and bag. Trees, green breaks and missing fairways remain game approximations; terrain elevations are not surveyed. The map and putting views remain available, with an automatic map fallback if 3D is unavailable. Download a course once to play offline.'] },
  { b:'v256', d:'2026-10-23', items:['LINKS EXIT: A clear Back to Caddie HQ button returns you to the app from a game. The game header now has its own top safe-area spacing for iPhone. Leaving ends the current game; your golf records stay unchanged.'] },
  { b:'v255', d:'2026-10-23', items:['LINKS BALL FLIGHT YOU CAN SEE: Every full shot now leaves a trail — a white arc through the air over its shadow track on the ground, fading behind the ball — and the shadow shrinks as the ball climbs so height reads at a glance. Where it lands, a ring spreads and fades: a sand puff in a bunker, a splash in water. Pure drawing; no shot, roll or score is any different.'] },
  { b:'v254', d:'2026-10-22', items:['LINKS SHOT VIEW: The camera now sits close behind the ball and looks out to where your club lands, so each shot feels played rather than surveyed. Tap Hole view on the map for the whole hole from the air, Shot view to come back; the game remembers your choice. Putting is unchanged.'] },
  { b:'v253', d:'2026-10-22', items:['LINKS FITS THE PHONE: The hole and every control now fit one screen, sized to the visible viewport and clear of the home indicator; the page can scroll if a phone is short. The hole was being drawn 520 px wide and clipped on a 390 px phone — it is full width and centred now. Tee off sits at the top of the menu above a compact course grid, and the draw/fade slider has its own line.'] },
  { b:'v252', d:'2026-10-22', items:['CADDIE HQ LINKS: A top-down course game on every mapped course, with your own bag. Rounds → Play Links. Three swing styles (Slingshot pull-back, Trace your swing, Shape dial + strike), real left/right miss patterns from your measured clubs, wind, lies, water drops, sloped greens with a zoomed putting view and perfect-pace preview, gimmes inside 2 ft, and a scorecard with best scores per course.','YOUR COURSES, YOUR BAG: Holes are drawn from the same course packs as the interactive maps (downloaded on first play) and clubs come from your Bag ladder. Nothing in the game writes to your golf state.'] },
  { b:'v251', d:'2026-10-21', items:["FIVE MORE COURSES: Hudson Hills, Beekman, Bally's Ferry Point, Saxon Woods and Van Cortlandt now have on-demand course packs — 99 new hole guides and 97 interactive maps.",'EXACT NINES & HISTORY: Beekman includes Highland, Valley and Taconic with every two-nine order. Ferry Point keeps the old Trump name as an alias, so past rounds still connect. Beekman Highland 4 and Valley 4 have official guides while their maps await verified routes.'] },
  { b:'v250', d:'2026-10-14', items:['FIVE MORE COURSES: Lakeside (Penn Yan), Oak Hills Park, Richter Park and Fairchild Wheeler Black/Red now have on-demand course packs, with 88 new hole guides and interactive maps.','CLEAR COVERAGE: Lakeside holes 2 and 6 remain unavailable while routing discrepancies are checked. Course cards identify omitted tee sets and unverified ratings; your existing rounds, notes and downloads stay intact.'] },
  { b:'v249', d:'2026-10-12', items:['STOP MEANS STOP: Stop and touching the map now end a Fly hole tour at once instead of waiting for the current camera move to finish, and the green sweep stops after about nine seconds as designed.','NO MORE TREETOP VIEW: The 3D map starts looking straight down from high above, and if a camera move fails it falls back to that overhead view instead of a low camera in the trees.'] },
  { b:'v248', d:'2026-10-12', items:['HOLE GUIDE FIRST AGAIN: Course Prep and live-round popups open on Hole guide; Interactive map is the second tab.','STEADIER 3D CAMERA: The map now waits for Google’s 3D scene to be ready before framing the tee, retries a failed camera move once, and if it still fails the message names Google’s reason so it can be fixed.'] },
  { b:'v247', d:'2026-10-09', items:['CINEMATIC FLY HOLE: Fly hole now starts low behind the tee, glides to your landing spot (saved target or club carry) and pauses with the club, carry and yards left, then flies to the green and slowly circles it. Your standing plan lines show along the way. Any touch on the map or Stop ends it, and the touch that stops it never drops a target pin.'] },
  { b:'v246', d:'2026-10-08', items:['EXPLORE COURSES SHORTCUT FIX: The Overview button now opens the same interactive course prep as Explore courses in Round prep, starting in 3D.'] },
  { b:'v245', d:'2026-10-08', items:['EXPLORE COURSES: The Overview header now has an Explore courses button beside Start a round, opening your course browser.'] },
  { b:'v244', d:'2026-10-08', items:['OPEN IN 3D: Course Prep now opens directly to Interactive map in 3D. Hole guide stays available in the second tab. Offline or without a Maps key, the interactive simple map opens instead.'] },
  { b:'v243', d:'2026-10-08', items:['MAP TAB FIRST: Interactive map is now the first tab and Hole guide the second in Course Prep and live-round popups.'] },
  { b:'v242', d:'2026-10-08', items:['BACK TO YOUR CLUB: After tapping a map target, a compact reset icon stays where the club selector was. Tap it to clear the target, return to the tee view and restore your club shot.'] },
  { b:'v241', d:'2026-10-08', items:['CENTERED HOLE PLAN: The standing-plan popup is centered over both interactive maps and hole guides.'] },
  { b:'v240', d:'2026-10-08', items:['HOLE PLAN POPUP: Open the current hole’s standing advice directly beside 3D and Reset view, or beside Full hole in the guide. Closing the popup preserves your map and guide view.'] },
  { b:'v239', d:'2026-10-08', items:['COMPACT ROUND SETUP: Both course selection and card checking now use a compact phone header. Removed the empty Sections row and long setup copy; date and hole controls fit without overlapping.'] },
  { b:'v238', d:'2026-10-08', items:['INTEGRATED ROUND PREP: Standing course strategy, rules and hole advice now appear alongside the guides and maps. Personal club calls and notes stay connected to the full standing plan and live prep.'] },
  { b:'v236', d:'2026-10-08', items:['CLEAN SHOT LINES: Removed the extra reference-route line from 3D maps. Only your active shot path and optional distance rings appear, including when you set your own tee.'] },
  { b:'v235', d:'2026-10-08', items:['TAP TO MEASURE: Your club landing is the starting suggestion. Tapping the map replaces it with one target pin and shows yardage to that spot and left to the green. Full-screen map fitting is included.'] },
  { b:'v234', d:'2026-10-08', items:['FULL MAP ON OPEN: Course Prep fits the complete hole guide or interactive map above the bottom navigation. Compact headers retain every control, and map height adapts to your screen.'] },
  { b:'v233', d:'2026-10-08', items:['SMALLER MAP HEADER: Four controls in two rows. Stop moves below the map beside Clear target; Reset view replaces the duplicate Tee button.'] },
  { b:'v232', d:'2026-10-08', items:['CLEAR MAP ICONS: A blue tee icon marks your start, a green flag marks the green, and the red pin marks your target or projected club landing. Compact map controls now sit beside the hole heading.'] },
  { b:'v231', d:'2026-10-08', items:['ONE LANDING PIN: Tee-shot preview shows only the selected club’s projected landing. Saved targets remain stored and available for planning without adding a second fairway pin.'] },
  { b:'v230', d:'2026-10-08', items:['SMALLER MAP CLUB PICKER: A compact club-and-carry selector replaces the large recommendation card so the hole stays visible. Landing markers and detailed yardages remain available.'] },
  { b:'v229', d:'2026-10-08', items:['GUIDE ZOOM AT THE TOP: Compact minus, plus and Full hole controls sit above every guide in Course Prep and live rounds. Full hole remains the starting view.'] },
  { b:'v228', d:'2026-10-08', items:['TEE SHOT PREVIEW: Par 4 and par 5 maps open with your saved or suggested club, carry ring and projected landing marker. Change club directly on the map; the 3D starting view and Reset view frame the tee shot. Suggestions never replace saved targets or club choices.'] },
  { b:'v227', d:'2026-10-08', items:['NEAREST COURSE FIRST: Course Prep opens the closest course using your saved location, with distances and a location refresh beside the picker. Specific course links still open that course.','RESET VIEW: Return the interactive map to its starting view in prep or live rounds. TOUCH CONTROLS: Disable browser double-tap zoom while keeping pinch zoom and scrolling available.'] },
  { b:'v226', d:'2026-10-08', items:['MAPS FIRST: Course Prep opens straight to the hole guide and map, with hole browsing, tee settings and planning below. Downloads are in a compact expandable section.','FULL HOLE BY DEFAULT: Guides open at 100%; zoom remains optional. Changing holes keeps your selected guide or interactive map view, including 3D or Simple map.'] },
  { b:'v225', d:'2026-10-08', items:['CLOSER HOLE GUIDES: All club illustrations and Caddie HQ guides open at 140% with zoom controls, scrolling and a Full hole reset in prep and live rounds.'] },
  { b:'v224', d:'2026-10-08', items:['SIMPLER MAPS: Removed Overhead. Use 3D with the closer hole flyover, or Simple map for offline yardages.'] },
  { b:'v223', d:'2026-10-08', items:['CLOSER FLYOVER: Fly this hole now follows the route from a closer camera position in Course Prep and live rounds.'] },
  { b:'v222', d:'2026-10-08', items:['NAVIGATION: Rounds and Bag switch places. Bottom tabs now run Overview, Rounds, Progress, Bag, Coach.'] },
  { b:'v221', d:'2026-10-08', items:['COURSES ON YOUR PHONE: Individual course downloads, verified offline availability, safe updates and favorites. Pound Ridge, Wianno, Sterling Farms and Metedeconk are favorites by default; scores and notes stay separate.'] },
  { b:'v220', d:'2026-10-08', items:['WIANNO HOLE 2: Player-confirmed green corrects a source map label, unlocking its illustrated guide and interactive yardages in prep and live rounds.'] },
  { b:'v219', d:'2026-10-08', items:['BAG: Full club history returns directly to My Bag, including individual irons and unmeasured clubs.'] },
  { b:'v218', d:'2026-10-08', items:['YOUR OWN YARDAGE BOOK: Caddie HQ guides turn sourced hole shapes into tee-to-green illustrations with fairway stripes, sand, water and woodland styling. Available offline in prep and live rounds, with official club artwork kept alongside them.','THE CONK: All 27 Metedeconk holes, four official tee rows and club illustrations. Choose your nines for live scoring; physical hole numbers keep the right guide and saved plan together. First/second-nine maps are available; third-nine measuring maps await verified coordinates.'] },
  { b:'v217', d:'2026-10-08', items:['YOUR COURSE LIBRARY: Explore Pound Ridge, Wianno and Sterling Farms from one course picker. Shared 3D/overhead maps, tap yardages and optional GPS work in prep and live rounds. Unverified hole maps are clearly marked while club choices and notes stay available.','SEPARATE PLANS: Targets, notes, reviewed holes and club choices stay with their course. Pound Ridge plans carry forward intact. Sterling adds 17 official guide images; unavailable illustrations open the interactive map. New Blue tee cards identify their published sources.'] },
  { b:'v216', d:'2026-10-08', items:['COMPLETE HOLE GUIDES: Illustrations appear after the full image loads, so a slow download cannot leave just the top strip showing. Prep and live-round guides retry interrupted loads and include a Retry image button.','CURRENT-HOLE PINS: 3D reuses only the active hole’s tee, green and optional target pins, clearing them before changing views or closing the live map.'] },
  { b:'v215', d:'2026-10-08', items:['LIVE HOLE MAP: Open Interactive map from your Pound Ridge scorecard for the current hole’s 3D view, tap-to-measure yardages and optional GPS reference. Switch to the illustrated guide or close to return to the same hole.','3D FIRST: Interactive map starts in 3D, with Overhead beside it. Hole guide still opens first in course prep, and Simple map remains the offline fallback.'] },
  { b:'v214', d:'2026-10-08', items:['ONE INTERACTIVE MAP: Hole guide and Interactive map are the two main views. Switch between Overhead and 3D inside the map; Simple map remains available and opens automatically offline. Your targets, tee and yardages stay shared.'] },
  { b:'v213', d:'2026-10-08', items:['3D CAMERA REPAIR: Use the terrain-relative camera mode supported by Google. A camera-animation failure now keeps the map, markers and tap yardages available instead of replacing them with an error page.'] },
  { b:'v212', d:'2026-10-08', items:['3D STARTUP FIX: Corrected the viewer initialization introduced in v211. Tee-to-green framing and Back to tee remain available.'] },
  { b:'v211', d:'2026-10-08', items:['TEE TO GREEN: Each hole’s 3D view starts behind the tee looking toward the green. Back to tee restores that view after exploring. Camera commands run in order, and flyovers keep looking forward at the green.'] },
  { b:'v210', d:'2026-10-08', items:['EASIER MAP CONTROLS: Drag Satellite and Google 3D with one finger. Pinch to zoom, scroll outside the map to move the page, or tap Shot plan to jump straight to your club choices.'] },
  { b:'v209', d:'2026-10-08', items:['YARDAGES ON THE MAP: Tap a landing point in Google 3D, Satellite or the course map to see distance to it and yards left to the mapped green beside your target.', 'MEASURE FROM HERE: Use my location requests your phone’s location and updates yardages as you move on the course. Accuracy and the active reference stay visible; Use tee returns to prep. Location is temporary, stops when you leave or background the app, and never replaces your saved tee.'] },
  { b:'v208', d:'2026-10-08', items:['3D MAP RECOVERY: Restore simple tee, aim and green markers without the extra marker-library dependency. A viewer failure identifies its loading stage and no longer blocks the other Google view or assumes a billing problem.'] },
  { b:'v207', d:'2026-10-08', items:['LIVE HOLE GUIDES: Open each available official hole illustration over the live scorecard and close back to the same hole. All 18 Pound Ridge guides are available.', 'PLAN THE SHOT: Compare your bag’s carries to a landing target, see approach-distance options and review the next hole with one tap. Satellite and 3D gain compact colored markers, nearby distance readouts, carry-ring controls and whole-hole/green views. Club changes preserve your map camera.'] },
  { b:'v206', d:'2026-10-08', items:['CLEARER COURSE MAP: A tee-to-green view, yardage arcs, readable terrain and target distances make each hole easier to plan. The shot planner asks for a landing target before comparing your club.', 'GOOGLE MAPS DIAGNOSIS: Specific Google authorization errors now identify the setting to fix when available. Rejected sessions keep their explanation when switching Satellite and 3D.'] },
  { b:'v205', d:'2026-10-08', items:['HOLE GUIDE FIRST: Every hole opens with its official illustrated guide. Course map, Satellite and Google 3D remain one tap away.'] },
  { b:'v204', d:'2026-10-08', items:['GOOGLE MAPS RECONNECT: Reload & retry starts a fresh Google session after key, billing or website settings change, returning to the same hole and map view. Reconnecting the same previously rejected key also retries cleanly. Saved plans and golf records are retained.'] },
  { b:'v203', d:'2026-10-08', items:['POUND RIDGE COURSE PREP: All 18 official hole guides, seven tee cards, an offline route map, current-bag carry rings, editable tee/target positions, rollout scenarios and saved hole notes. Google satellite and 3D flyovers connect with your restricted Maps key.', 'VERIFIED COURSE CARD: Official Pound Ridge tee yardages and men’s ratings replace older third-party values. Existing rounds, club records and your personal plan calls remain intact.'] },
  { b:'v202', d:'2026-10-07', items:['BAG: Compact bench rows with one-tap Add to bag, replacement choices only at capacity, and expandable club notes.'] },
  { b:'v201', d:'2026-10-07', items:['BAG: Benched clubs can return to the starting bag. Choose a replacement at capacity; saved carry numbers and history are retained.'] },
  { b:'v200', d:'2026-10-02', items:['CADDIE HQ, REIMAGINED: A new visual system across the entire app, with Overview, Bag, Progress, Rounds and Coach.', 'FIND ANYTHING: Global search and a complete workspace directory, plus clear page context and back navigation.', 'YOUR NEXT MOVE: Recent sessions, direct lab access, club-history shortcuts and evidence-led summaries. Every existing number, source, insight and tracking tool is preserved.', 'RESTORABLE: The complete v199 app is saved as backup/caddie-hq-v199-2026-10-02.'] },
  { b:'v199', d:'2026-10-02', items:['CLEANER SECTIONS: Compact Sections menu beside the page shortcuts; clear chevrons and remembered folding for existing panels too.', 'MORE ROOM FOR YOUR NUMBERS: Compact expandable conditions and a foldable Today focus card.', 'BETTER NAVIGATION: Distinct tab icons, shortcuts to existing foldable panels, and section boundaries that keep neighboring cards accessible.'] },
  { b:'v198', d:'2026-10-02', items:['ONE RANGE DAY: Range and Map My Bag uploads on the same date share one daily entry and combined club totals. Original sources remain available.', 'FOLD SECTIONS: Collapse or expand page sections; choices are remembered on this device.'] },
  { b:'v197', d:'2026-10-02', items:['Deployment repair: updated the legacy distance-display test for whole numbers so the Granite Links stats and compact round view can reach the live app.'] },
  { b:'v196', d:'2026-10-02', items:['GRANITE LINKS STATS: Added 4/13 fairways, 7/18 GIR, 211-yard average drive and 28 simulator putts. Additional analytics retained with source disagreements clearly labelled; no duplicate round or shots.'] },
  { b:'v195', d:'2026-10-02', items:['OCT 1 COURSE CONFIRMED: Granite Links, Massachusetts — Granite/Quincy. Existing round renamed without duplicating or changing scores or shots.'] },
  { b:'v194', d:'2026-10-02', items:['OCT 1 ROUND: 80 on par 71 (39 out / 41 in), all 18 holes and 51 non-putting observations. H5 tee corrected from 5i to 4H. Course name unconfirmed; shot totals never substituted for missing carry.'] },
  { b:'v193', d:'2026-10-01', items:['Whole-number distance displays across shot tables, club summaries, charts and history. Original measurements stay precise for analysis.'] },
  { b:'v192', d:'2026-10-01', items:['OCT 1 MAP MY BAG: One 12-club / 72-shot source session, including the existing six-shot 3W and 5W batches without duplication. 66 complete distance rows; 2i distance summary clearly separated. Opening this map keeps it separate from the earlier range tests and simulator rounds.'] },
  { b:'v191', d:'2026-10-01', items:['OCT 1 WOOD VIDEOS: 12 additional shots and 15 existing shots enriched without duplicates. Full day now 92 usable shots. Path, attack angle, carry side, curve and source index columns captured; PDF/video distance differences preserved.'] },
  { b:'v190', d:'2026-10-01', items:['OCT 1 SIM: Both TrackMan PDFs imported. 80 usable shots across six clubs, including the G440 hybrid. Carry, total, height, speeds, launch, spin and face-to-path converted from metric units; source exclusions and invalid smash readings handled.'] },
  { b:'v189', d:'2026-10-01', items:['BAG: G440 hybrid received. Expand its adjustment chart for all eight adapter settings, effective lofts and neutral/flat lie.'] },
  { b:'v188', d:'2026-10-01', items:['CLUB HISTORY: Open any club from Bag at a glance for every recorded range batch, metric trends, setup notes and a next-session measurement focus.'] },
  { b:'v187', d:'2026-10-01', items:['DESKTOP: Wide-screen workspace with side navigation, side-by-side planning and club visuals, larger charts and readable data tables. Phone layout stays compact.'] },
  { b:'v186', d:'2026-10-01', items:['BAG: PING G440 4H replaces the canceled Cobra hybrid order. 23°, right hand, ALTA CB Blue 70 Regular. On order; hybrid yardages pending.'] },
  { b:'v185', d:'2026-10-01', items:['BAG: Clubs and playing carries share one compact list, longest first. Tap any club for carry editing, notes, adjustment charts and removal. Each iron has its own row; putter is included.'] },
  { b:'v184', d:'2026-10-01', items:['BAG: Removed the duplicate benched DS-ADAPT hybrid. Active 4H and saved carries are preserved.'] },
  { b:'v183', d:'2026-10-01', items:['CARRIES: Automatically ordered longest to shortest after adding or saving distances. Unmeasured clubs stay last; gaps and shot-logging choices follow the same order.'] },
  { b:'v182', d:'2026-10-01', items:['BAG: Cobra DS-ADAPT 4H replaces the 4-iron. Regular flex, KBS PGH 75 graphite, right hand. Hybrid distances await sim data; the 4-iron and its history stay on the bench. Add or remove clubs with a 14-club limit including putter; replacements move to the bench. Manual additions now connect to the playing-club list.'] },
  { b:'v181', d:'2026-09-25', items:['ADDITIONAL SEP25 RANGE DATA: 20 usable shots added across 4i, 7i, 58° and Driver. Clear mishits excluded. Five distance-missing rows get a separate contact review, with no guessed yardages entering your averages.'] },
  { b:'v180', d:'2026-09-25', items:['PERSONAL BAY INSIGHTS: related shot measurements now drive three concise practice priorities. New sessions and late uploads recalculate automatically; Coach uses the same finding and next test. Full data, benchmarks and secondary findings remain expandable.'] },
  { b:'v179', d:'2026-09-25', items:['BAY TAKEAWAYS: club-specific Tour references and personal interpretations replace generic stat definitions. Driver cards also include a 10-handicap amateur reference where available; unmatched wedges use an explicit personal baseline.'] },
  { b:'v178', d:'2026-09-25', items:['BAG AT A GLANCE: the returned 4-iron and new 58° now appear in club order instead of being appended below the old club list.'] },
  { b:'v177', d:'2026-09-25', items:['SEP 25 SIM: 3W at B6, new Hi-Toe 58° and returned 4-iron shot data, height and delivery, with reviewed exclusions. The 3W capture is partial: 9 of 14 rows visible. B6 is now the reported Bag setting.'] },
  { b:'v176', d:'2026-09-24', items:['SWING EVOLUTION NOW READS YOUR RANGE DATA: actual per-club numbers, dated batches, metric sample counts and source-day links update with new imports. The old symbol grid is clearly labelled as a historical assessment.'] },
  { b:'v175', d:'2026-09-24', items:['BAG FIX: Restored the complete 4–PW iron set using its permanent ID, including its name, specs and current note.'] },
  { b:'v174', d:'2026-09-24', items:['BAG: The returning 4-iron is part of your existing KING TEC 4–PW set. The KING TEC Utility 2-iron remains separate. Bag count includes all seven irons in the set, and the carry ladder follows 3W → 5W → utility 2i → 4i.'] },
  { b:'v173', d:'2026-09-24', items:['BAG: Hi-Toe 5 58.10 ATS and 4-iron join the 14; Vokey 56° and 60° move to the bench. The 58° carry stays unmeasured until the next sim session.'] },
  { b:'v172', d:'2026-09-23', items:['INDOOR GAME NUMBERS NOW SIT ON TODAY: Ballybunion, Spyglass and Hazeltine each show their sourced off-the-tee/FIR, into-the-green/GIR, TrackMan scramble and auto-finish putting recap. They stay separate by round and never enter the outdoor record. The Bay delivery strip remains below them.'] },
  { b:'v171', d:'2026-09-23', items:['SEP 22 WOOD HEIGHTS: Exact Club Data now carries each visible 3W and retained 5W peak-height reading. The APEX FT column shows the measured average and its own sample count; distance-dash rows and unshown 5W shots stay blank.'] },
  { b:'v170', d:'2026-09-23', items:['BAY STATS NOW LIVE INSIDE THE NUMBERS: the latest reviewed range day shows usable shots, club coverage, mean path and mean face-to-path without entering outdoor scoring. Tap the strip for the full cumulative plan, club histories and evidence.'] },
  { b:'v169', d:'2026-09-23', items:['COACH PRACTICE NOW CONNECTS YOUR NUMBERS TO THE DRILL: plain-English evidence, an exact TrackMan test and a place to save its outcome. Existing saved plans get the right club-specific instructions without rebuilding. Repeated dated bay signals and scored simulator-round context guide priorities without inventing a swing cause.'] },
  { b:'v168', d:'2026-09-23', items:['BOTTOM NAV SIMPLIFIED: Tee was removed. Today, Bag, Game, Rounds and Coach now share the bar evenly; start or resume a round from Today or Round Prep.'] },
  { b:'v167', d:'2026-09-22', items:['SIM PLANS NOW SCAN FAST: each block leads with club, shot count, a short instruction and a clear result to record. Why/details are optional expanders; baseline and exclusions no longer crowd the plan.'] },
  { b:'v166', d:'2026-09-22', items:['COACH NOW BUILDS YOUR SIM PRACTICE PLAN: a warm-up, up to three data-backed priorities and a transfer challenge, with clear targets and a saved checklist. Rebuild when new bay data arrives. Repairs the damaged app script while preserving the 3W A3 setting and adjustment chart.'] },
  { b:'v165', d:'2026-09-22', items:['Saved the 3-wood FutureFit A3 setting, proposed B7 comparison and official RH adjustment chart in Bag.'] },
  { b:'v164', d:'2026-09-22', items:['ONE FULL-DAY SET PER CLUB: bay takeaways, charts and tables combine retained shots across same-club blocks. Takeaways explain what the numbers mean and give measurable next steps. Distance-dash rows and clear mishits stay out; original block details remain expandable.'] },
  { b:'v163', d:'2026-09-22', items:['CUMULATIVE NOW FLOWS FROM PLAN TO EVIDENCE: visual carry ladder, expandable club histories, a measured next-session test, outdoor areas and simulator access. Full tables and coaching detail remain available. Sample counts describe coverage, not accuracy.'] },
  { b:'v162', d:'2026-09-22', items:[
    'APEX NOW APPEARS IN EXACT CLUB DATA when a bay session recorded shot height. It is the average height in feet across readable, non-mishit shots; n shows how many supplied it. The original feet-and-inches shot readings remain in the shot table. Sessions without height do not gain an invented value.' ] },
  { b:'v161', d:'2026-09-22', items:['COMPLETE RANGE SESSION: All 80 source shots reviewed across both September 22 recordings. Twelve distance-dash rows excluded entirely and five clear mishits held out: 63 usable shots across 3W, 5W, two 5i blocks, 7i and 56°. Cleaned carry/total, path/face, strike, launch, best-five comparisons and specific practice takeaways.'] },
  { b:'v160', d:'2026-09-22', items:[
    'TAKEAWAYS NOW COME FROM EACH ROUND. Scoring opportunities and club-level face/path, carry, strike, speed, spin and launch readings compete for the strongest cards. Each shows evidence, a visual, a next-session action and links to its holes. Outdoor scorecards get the same scoring engine; sparse records show fewer cards.' ] },
  { b:'v159', d:'2026-09-22', items:[
    'HAZELTINE CLUB PROFILES NOW SHOW THE RECORDED NUMBERS. Each selected club has its own dated range reference, measured round carry, total and path with sample counts. TrackMan club selections are provisional, and mixed-intent shots are not presented as full-swing club distances. Other indoor cards keep their separate evidence rules.',
    'TODAY SHOWS A SIM SCORE beside the outdoor round score: the most recently added complete simulator card and number of full indoor rounds. The nine-hole virtual round stays in Days but does not enter that score line or outdoor metrics.' ] },
  { b:'v158', d:'2026-09-22', items:[
    'CARRY AND TOTAL ARE SEPARATE. Spyglass Hole 1 3-wood carried 189.4 yd, went 248 yd in total to the rough, and left 300 yd to the hole. Spyglass shot-list distances now use their recorded total, Hazeltine keeps its separate measurements, and virtual front-nine carry-only tiles no longer claim to be total distance. Existing installs receive the corrections.' ] },
  { b:'v157', d:'2026-09-22', items:[
    'CLEAR MISHITS OUT OF CLUB COMPARISONS. Simulator club profiles exclude confirmed mishits and extreme short full-shot carry outliers. Distance and path use the same remaining shots, with counts shown. Every shot stays in the history and the round score.' ] },
  { b:'v156', d:'2026-09-22', items:[
    'SPYGLASS CLUB COMPARISONS ARE CONNECTED. All six clubs now show their recorded bay carry and path with the source date and block. The current 3-wood uses its own September 18 range shots. September 22 irons and September 15 short clubs have their own links.' ] },
  { b:'v155', d:'2026-09-22', items:[
    'SPYGLASS IS SEPTEMBER 22. Jack confirmed the play date and that it was his first TrackMan HCP round. The TrackMan profile screenshot shows HCP 7.4 with one round. Spyglass 85 now sits beside Hazeltine 80 in Indoor with an HCP label; outdoor handicap stays separate. Previously imported phones receive the correction.' ] },
  { b:'v154', d:'2026-09-22', items:[
    'SEE EACH SHOT: range profiles show path, face, face-to-path, smash, speed, spin and launch with individual readings, averages and measured sample counts. Face/path reference the target; face-to-path references the club path.',
    'SOURCE REPAIRS ARE INCLUDED: corrected 7-iron / 5-iron range data, Hazeltine 80 and Spyglass 85 now reach existing installs. Earlier v151/v152 descriptions below are historical and superseded by the source audit.' ] },
  { b:'v153', d:'2026-09-22', items:[
    'SOURCE CHECK: today’s supplied range videos show 7-iron and 5-iron. The previous 8-iron / combined 26-shot record used the wrong evidence. New source-linked corrections also reach phones that already imported the old record.',
    'RELIABLE UPDATES: simulator and outdoor rounds keep separate identities. Release checks validate matching app/cache versions and run before the website is published.' ] },
  { b:'v152', d:'2026-09-22', items:[
    'SEP 22 RANGE IS ONE SESSION. About two hours, not a morning card and an afternoon card. 8-iron stays 102.3 n=3 after the worm. 5-iron is both tables from that visit — 26 shots, remaining 141.0, dyn loft 22.1°, path −3.2°.' ] },
  { b:'v151', d:'2026-09-22', items:[
    'SPYGLASS 85 IS ON THE CARD. TrackMan Golf, 9/15. 56 shots stored with carry, path, face-to-path, smash, spin, dynamic loft and remaining-to-hole. Simulator card — it does not change THE NUMBERS or rolling bay averages.',
    'HAZELTINE 80 IS PARKED TOO. Recap tiles from the scorecard (FIR 11/14, GIR 5/18, scramble 23%, 1.6 putts/hole, driving 228/245) plus the back nine scores. Front nine hole scores were not on that card and are not invented. Play date unknown — import day is labelled as such.' ] },
  { b:'v150', d:'2026-09-22', items:[
    'THE JUMP BAR IS ONE ROW. Swipe sideways for Round prep, Coach, The record. It used to wrap onto a second line over the weather.' ] },
  { b:'v149', d:'2026-09-22', items:[
    'TODAY OPENS ON THE NUMBERS. Weather, then the four tiles, then start round. Days, Cumulative, search and the rest sit under that — the morning view is the scoreboard again.',
    'EVERY CLUB STAYS ON CUMULATIVE. The bag table did not come back onto Today.' ] },
  { b:'v148', d:'2026-09-22', items:[
    'EVERY CLUB IS CUMULATIVE, NOT TODAY. The remaining/best-5 table and the path + face lanes live on Cumulative. Today is the door — Days and Cumulative tiles, then the rest of the morning.',
    'DAYS STAY DAYS. Tap a capture for that day’s numbers. The bag you come back to is Cumulative.' ] },
  { b:'v147', d:'2026-09-22', items:[
    'DYNAMIC LOFT WAS ON THE SCREENS. PW 36.9°, 50° 35.8°, 8-iron remaining 23.5° (the 22.8° avg included the worm), 5-iron 19.4°. Stored on every shot plus impact height. Spin loft was a dash — not invented.',
    'SEP 22 RANGE IS ON THE BAG. 8-iron remaining 102.3 n=3 after the worm. 5-iron remaining 123.2 n=9 of 10 visible. Rolling remaining, not the last day. Clubs without a loft column still dash.' ] },
  { b:'v146', d:'2026-09-22', items:[
    'EVERY CLUB HAS FACE-TO-PATH ON CUMULATIVE. Same axis as the day cards: small dots are remaining shots (path green, face gold), rings are the rolling remaining mean, numbers are PATH / FACE / F–P. One row per club — no slot, no window, no rest.',
    'THE TABLE IS ROLLING REMAINING, NOT THE LAST BLOCK. Weighted by remaining n across days. After-slot stays on the day it happened. The bag is what the days add up to.' ] },
  { b:'v145', d:'2026-09-22', items:[
    'EVERY CLUB NOW HAS THE NUMBERS THAT MEASURE. Smash, club speed, ball speed, launch, spin, attack, path, face, face-to-path, launch direction — and dynamic loft / spin loft when a capture includes them. Best 5 stays burgundy.',
    'SMASH IS BALL ÷ CLUB when smash is missing. Nothing invented. Indoor unmarked balls: path, face, speeds, launch are measured; spin and carry are still a model.' ] },
  { b:'v144', d:'2026-09-22', items:[
    'NEXT ACTIONS ARE A TITLE NOW. The 33-item wall is a list: one line each, HIGH first, the rest grouped by lane and folded. Tap the line for the coaching. Tap the box to tick it — opening it no longer marks it done.',
    'NOTHING WAS DELETED. Every action is still there. The essay is one tap away, not the thing you have to read to find the job.' ] },
  { b:'v143', d:'2026-09-22', items:[
    'EVERY CLUB IS ON HOME AND CUMULATIVE. Remaining carry, best 5, path, face, face-to-path — latest block of every club on file. Best 5 is burgundy. Negative path is out-to-in. 7-iron rest −7.6° / −1.0° / +6.5°. 3-wood after slot −2.0° / −0.6° / +1.4°.',
    'THIS IS THE BAG YOU COME BACK TO. Days stay days. The table is what they add up to. Indoor unmarked balls: path and face are measured; carry is still a model.' ] },
  { b:'v142', d:'2026-09-22', items:[
    'IN TO OUT. Path is the job. Face is already near square — closing it would hook. Target 0° to +2°. 3-wood already proved it: −6.1° → −2.0° after the slot, and it held.',
    '7-IRON IS THE TRAINING CLUB. Path never to −2°. Woods hold what they won. Wedges already sit near zero — leave them. Next bay: remaining path is the scoreboard, not best 5.' ] },
  { b:'v141', d:'2026-09-19', items:[
    '2-IRON ~215. Working rule: inside 360, 2-iron; past 360, 3-wood or 5-wood. Still figuring it out. Van Cortlandt: woods on 1 / 4 / 9 / 14. 7 is 222 — 3-wood, 2-iron is close.' ] },
  { b:'v140', d:'2026-09-18', items:[
    'VAN CORTLANDT TOMORROW. 2-iron is the fairway finder. 3-wood or 5-wood if it needs to be high or draw. 7 is 222 — 3-wood at the middle. Opens 7 AM.' ] },
  { b:'v139', d:'2026-09-18', items:[
    'VAN CORTLANDT TOMORROW. Oldest public course in the country, 6,002 yards, par 70. 3-wood is the fairway finder. 7 is 222, past every measured carry — middle, two putts. 2 and 12 are three-shot par 5s. Opens 7 AM.' ] },
  { b:'v138', d:'2026-09-18', items:[
    'GROK SKILL — NUMBER CRUNCH. /golf-number-crunch turns a raw table into remaining, best 5, and the group the sequence made. Window vs baseline. Mishits out. Carry in red. Video skill transcribes; this one decides. Not a page.' ] },
  { b:'v137', d:'2026-09-18', items:[
    '7-IRON IS A WINDOW. The sequence, not a remembered split. Open 113.5 n=2. Run 138.2 n=5 in an 11-yard band. Rest 128.9 n=20 / best 5 146.6. Face-to-path 8.9 → 3.1 → 6.5. Path never to −2°. The 3-wood after-slot held. This did not.' ] },
  { b:'v136', d:'2026-09-18', items:[
    '7-IRON SLOT IS ON SHOT 3. First 140 after two at 110 / 117. Before 113.5 n=2. After 130.7 n=25 / best 5 147.1. Path barely moved (−8.2° → −7.3°). Face-to-path did (8.9 → 5.8). Three worms out. Same thought as the 3-wood; the 3-wood changed path, the 7-iron changed strike.' ] },
  { b:'v135', d:'2026-09-18', items:[
    'GROK SKILL, NOT A PAGE. Video analysis is /golf-video-analysis — a real Grok skill in the repo, not a Swing Lab screen. Send a TrackMan scroll or a swing clip and it reads carry in red. The extra page from v134 is gone.' ] },
  { b:'v133', d:'2026-09-18', items:[
    'PROOFREAD THE DAY CARD. Path rings had two 3Ws and two 5Ws with no after-slot label. Header still said 49 shots after the tops were out. −2° lost its decimal next to −6.1°. After-slot rows now say 3W · slot. The count is remaining shots, not the raw pile.' ] },
  { b:'v132', d:'2026-09-18', items:[
    'CARRY vs TOTAL, labelled. “All” was carry and “Best 5” was painted gold like total — that was the mix-up. Green is carry. Gold is total. Best 5 is the longest 5 carries (green bar, burgundy number), not a total.' ] },
  { b:'v131', d:'2026-09-18', items:[
    'CLUB TABLE IS A TABLE AGAIN. Face and face-to-path were dumping 16-decimal floats, after-slot rows had no speed/spin even though the shots had them, and the club names scrolled off the screen. Angles to one decimal. Club column stays put. After-slot 3-wood and 5-wood now show smash, speed, launch, spin from the shots you already sent.',
    'Same Sep 18 numbers. 7-iron 131.7 / best 5 141.8. 112 still out.' ] },
  { b:'v130', d:'2026-09-18', items:[
    '7-IRON CARRIES ARE IN. 131.7 n=11 — that was the real average, no tops. Best 5 is 141.8. Consistency 12.4. Path −6.9°.',
    '112 IS OUT. The after-slot 5-wood at 112 yards / 8′ of apex was a mishit. Half-median kept it because other tops had dragged the median down. The cut is now two-thirds of the cluster that actually got up. 5-wood after: 175.3 n=7 / best 5 182.0.' ] },
  { b:'v129', d:'2026-09-18', items:[
    'RANGE TOPS ARE OUT. A skull on the bay is gone from the record — not just hidden. On-course rounds keep every shot.',
    'ALL vs BEST 5. Every batch now shows the remaining average and the best 5 of that batch (best 3 if it is short), ranked by carry, with those shots’ path, face-to-path and smash. 3-wood first block: 176.5 all / 191.0 best 5. After slot: 188.4 / 192.7.' ] },
  { b:'v128', d:'2026-09-18', items:[
    'MISHITS ARE OFF THE CARD. Tops and skulls stay in the feed so the average stays honest — you just do not have to look at 26 yards next to 196. Bars, dots, and the shot table are the struck balls only.',
    'Same numbers as before: 3-wood 176.5 / 188.4 after slot. 5-wood 179.1 / 167.4. Nothing mixed, nothing deleted.' ] },
  { b:'v127', d:'2026-09-18', items:[
    '3-WOOD AFTER SLOT HAS CARRIES NOW. Screen 150.3 n=9 included two tops (21.5, 12.6). Struck is 188.4 n=7 — longer than the first block’s 176.5. Path −2.0° (was −6.1°). 150.3 is not the club.',
    'Same day, still its own block. Live ladder unchanged.' ] },
  { b:'v126', d:'2026-09-18', items:[
    '7-IRON IS ON THE DAY CARD. Carry vs total was skipping any club with no per-shot carries, so eleven 7-iron shots lived only in the table below the fold. The 7-iron now shows on that card: screen 131.7, labelled screen because those carries were off-screen and cannot be cleaned, plus path −6.9° and face-to-path +6.4°.',
    'SCREEN 157.6 no longer wraps onto its own line under 5-wood. Held-out screen numbers sit under the bar, not in the title.' ] },
  { b:'v125', d:'2026-09-18', items:[
    'AFTER SLOT, SAME DAY. Halfway through Jack started dropping the trail (right) hand to get more in-and-down. Those shots are their own block — not mixed into the first-block average.',
    'PATH MOVED. 3-wood −6.1° → −1.7° (n=8). 5-wood −4.7° → −2.1° (n=8). Face-to-path did not tighten. 5-wood struck carry 167.4 — not longer than the first block’s 179.1. 3-wood after: carries off-screen, screen 150.3 is not the club.' ] },
  { b:'v124', d:'2026-09-18', items:[
    '150 IS OFF THE 3-WOOD. That was TrackMan’s screen average with two tops in it, not a shot and not the club. The 3-wood number is 176.5 n=9 struck. The two tops stay on the day, marked held out.',
    'BAG OFFER IS 176.5, not 150. Live carry still blank — do not type it onto the course ladder. Venue balls, Normalize on, temp not shown.' ] },
  { b:'v123', d:'2026-09-18', items:[
    'THE 7-IRON WAS IN THE RECORDING. Eleven shots: path, face-to-path, smash, speed, launch, spin. Per-shot carries were off-screen, so there is no cleaned 7-iron carry — the screen number stays 131.7. Delivery is complete and now sits on the day and in Cumulative.',
    '7-IRON FACE-TO-PATH +6.4° — the most open of the three clubs today. Path −6.9°, every shot left of the target. That is the same out-to-in as the woods, with more cut on it.',
    'A club with delivery and no per-shot carry is no longer dropped from the rings. Analysis still cannot clean a carry it cannot see.' ] },
  { b:'v122', d:'2026-09-18', items:[
    'MISHITS ARE OFF THE AVERAGE. Analysis is the struck balls. A top or skull — carry under half the rest of that club that day — is held out of the bars, the rings, and Cumulative. It stays on the day and in the table, marked not deleted.',
    'THE 3-WOOD READ IS 176.5, NOT 150. Two tops (26.4, 34.9) out of eleven. The 5-wood is 179.1, not 157.6. Same rule on the Sep 15 range: the 8-yard and 15-yard drivers are off the average they were sitting in.',
    'THE REVIEW PROCESS IS IN CLAUDE.md. Transcribe every shot. Clean the analysis. Print both ns. Check the arithmetic. Drive 320/390. Same commit as the code.' ] },
  { b:'v121', d:'2026-09-18', items:[
    'CUMULATIVE IS THE ANALYSIS NOW. Working vs needs work, the over-the-top picture, path and face from every bay day, the one thing to do, and the open items — on that page, not behind another door.',
    'PATH ACROSS DAYS is the visual: every club average as a dot, the ring is that day’s shape. Sep 14, Sep 15 and Sep 18 all sit left of zero. Face open to that path is the pull-fade. Fix the path first.',
    'Days still stay days. Today is untouched.' ] },
  { b:'v120', d:'2026-09-18', items:[
    'NEW 3-WOOD, FIRST LOOK. TrackMan displayed 150.0, n=11, consistency 58.6 — that average includes two tops (26.4 and 34.9). The other nine average 176.5, with four of them at 189–201. Jack: felt amazing. That is the struck ball, not the 150.',
    '5-WOOD displayed 157.6 because of one 28.5; cleaned 179.1, which sits on the Sep 14 map 177.6. 7-IRON 131.7 n=11 cons 12.4 (Sep 14 was 135.9 / 12.5). Per-shot 7-iron carries were off-screen.',
    'NONE OF THIS REPLACES THE LIVE LADDER. Normalize on, temp not shown, venue balls. The 3-wood row stays blank except for this offer. Do not type 150, and do not type the mini’s 182.4 onto this head.' ] },
  { b:'v119', d:'2026-09-18', items:[
    'BAG SWITCH: the mini driver is OUT of the 14 (kept). The 4-iron stays out. A Cobra DS-ADAPT X 3-wood is IN — stock 15°, Project X Denali Blue 60 Regular, Golf Galaxy SKU 26808014, $199 same-day. Long end is Driver · this 3-wood · 19.5° 5-wood · 2-iron.',
    'THE NEW 3-WOOD HAS NO CARRY. Do not park the Sep 14 TrackMan 3w 182.4 on it — that label was the mini. Both woods sit blank until you hit them. Read the FutureFit33 sleeve (stock 15°, ±2°) when you have it in hand.',
    'Days and Cumulative are on this build if v118 did not land: one list of every capture, and one running picture that moves when a day lands.' ] },
  { b:'v118', d:'2026-09-18', items:[
    'DAYS ARE ONE LIST AGAIN. Range / simulator / outdoor / film were four doors onto the same dated captures, so a week of work looked like four apps. Today and Game now open Days (every capture, newest first, filter chips if you want one kind) and Cumulative.',
    'CUMULATIVE IS THE RUNNING PICTURE. Same four on-course areas Coach and Today already compute — it does not invent a fifth number. The n is on the page (live holes, bay sessions, film days), and a simulator round is a day you can open, never a hole in these four. Bay and film sit in their own lanes. It moves when a day lands.' ] },
  { b:'v117', d:'2026-09-18', items:[
    'THE THEME IS BACK. v116 replaced the Scorecard Heritage stylesheet with a 43-line chip file, so Today rendered as unstyled HTML — clipped search, no cards, no cream paper, no nav. The 1,671-line sheet is restored; findability CSS is appended, not substituted.',
    'TODAY IS THE PAGE JACK DESIGNED AGAIN: sessions, quick links, weather, the numbers tiles, start/resume round, round prep, the one thing, the coach tip, what’s landed. Search, Numbers and Evidence are added on top — they do not replace those blocks.',
    'Search no longer dumps the empty hint onto the home page. Type to filter; try 5-wood, combine, handicap. Numbers and Evidence sit with Decisions at the bottom of Today.' ] },
  { b:'v116', d:'2026-09-18', items:[
    'FINDABILITY PASS: every number you can quote now wears a provenance chip — ON-COURSE, BAY, TRACKMAN, MEASURED, ESTIMATED, OFFER, FED, SELF — and an ⓘ that opens what it means, why it matters for you, and when not to trust it.',
    'NUMBERS INDEX (Today → Numbers, also from Game): one searchable, filterable catalog of handicap, 5-ft makes, lag-inside-3, every ladder carry and parked bay offer, Combine score, groove counters and open return windows. Tap a row to the meaning sheet, then Open in app.',
    'TODAY SEARCH finds a club, a course, a lesson and a metric from the same catalog. Evidence is a newest-first timeline of live rounds, bay/film and feed applies — stitched, not invented.',
    'TODAY IS FIVE BLOCKS: the work, one scoreboard number, next-round prep, an open return window if there is one, and shortcuts (Search · Numbers · Evidence · Start/Resume). The long grids live in Numbers and Evidence now. Same data — easier to find and trust.' ] },
  { b:'v115', d:'2026-09-17', items:[
    'THE SLICE IS MEASURED. Two swing reports off Drive added the ball-flight numbers nobody had pulled: every club you hit finishes RIGHT of where it started, from +1.8 yards on the 50\u00b0 to +24.5 on the driver. Put beside the out-to-in club path already on file, both halves of the over-the-top miss are now measurements rather than a theory about your own game.',
    'A NEW PAGE THAT SHOWS IT: Game \u2192 Swing now opens What the numbers say \u2014 your ball flight drawn club by club, a clubface map of where you actually strike it, which clubs are repeatable and which are not, and what the driver is leaving on the table.',
    'WHERE YOU HIT IT ON THE FACE, for the first time: the 56\u00b0 is struck 6.4 mm on the HEEL on five of five shots and every longer club on the TOE. Get a lie board on it before grooving anything \u2014 there is a to-do on the board saying why.',
    'THE DRIVER IS A 230-YARD CLUB ALREADY. 94.4 mph of club speed, 129.9 mph of ball speed. At a tour-standard strike the same swing leaves 9.8 mph faster \u2014 about 22 yards \u2014 and a centre-strike drill is on the Coach bench for it.',
    'The swing lab has its first evolution grid, five columns of what has been captured and ten rows of what it answered. The two rows that are all dashes \u2014 shaft lean and the body move behind the path \u2014 are the ones that say what to film next.',
    'Two things the reports got wrong were corrected rather than copied: your driver smash is 1.38, not the 1.36 both documents printed, and your 60\u00b0 was never missing from the bag map \u2014 it is the tightest club you own.' ] },
  { b:'v114', d:'2026-09-17', items:[
    'THE SIX-NUMBER BASELINE NOW EXPLAINS ITSELF: Every number says what it controls, what your reading means, and which comparisons are valid. The immediate priority is face-to-path consistency with face control—not blindly chasing speed.',
    'CORRECT BALL-FLIGHT READ: −1.6° face with +6.5° face-to-path is a left-starting ball that peels right (pull fade / bigger cut), not a draw or hook.' ] },
  { b:'v113', d:'2026-09-17', items:[
    'YOUR SIX TRACKING NUMBERS ARE NOW A DEDICATED BASELINE: Ball speed 128.5 mph, smash 1.42, face angle −1.6°, face-to-path +6.5°, spin 3,979 rpm and carry 193.7 yd. Open Home → Sessions → Range sessions → Six-metric baseline.',
    'This is the original one-shot TrackMan panel—not the separate virtual-round readings. It sets the fields to track; it does not replace a club carry or claim a personal average.' ] },
  { b:'v112', d:'2026-09-16', items:[
    'TRACKMAN FRONT NINE ADDED: Simulator rounds now includes the Sep 16 virtual front nine — 47 on par 36 — with the recording’s verified hole scores. Hole 10 was shown incomplete, so no back-nine score or putting result was invented.',
    'THE SIX NUMBERS THAT MATTER ARE IN THE SHOT LEDGER: Spin, carry, face-to-path, smash, face angle and ball speed appear together wherever the recording showed them. They are simulator evidence only and do not change outdoor scoring or playing carries.' ] },
  { b:'v111', d:'2026-09-16', items:[
    'SEP 15 RANGE VIDEO ANALYZED: Home → Range sessions → Sep 15 now opens all 54 shots, carry-versus-total charts, shot spread, target results and readable delivery data. Separate from Sep 14 Map My Bag and Ballybunion.',
    'Every short shot stays in the analysis. Carry and total target hits are counted separately; missing readings stay blank. Existing playing yardages are unchanged.' ] },
  { b:'v110', d:'2026-09-15', items:[
    'SESSIONS NOW HAS ITS OWN HOME: open Range sessions or Simulator rounds directly from Today, Game or Bag. Dated cards separate practice, played rounds and swing videos.',
    'Range charts live inside their own session. Ballybunion keeps its own shot evidence and an optional link to the older bag map. The Sep 15 range recording is listed separately as awaiting full analysis.' ] },
  { b:'v109', d:'2026-09-15', items:[
    'THE TRACKMAN VISUALS ARE NOW FRONT AND CENTER IN THE BALLYBUNION ROUND REVIEW: carry shape, consistency and path-versus-face appear before the written takeaways, with one tap to the full Bay session.',
    'A new apply-once repair restores the full 13-club Map My Bag record on phones where the first delivery update replaced that data. The Round Review now opens with the visual evidence instead of making you hunt for it.' ] },
  { b:'v108', d:'2026-09-15', items:[
    'THE BAY NOW SHOWS THE SHAPE OF THE BAG, NOT JUST A SPREADSHEET: scaled carry bars keep every exact TrackMan number visible while flags call out overlaps, inverted gaps and unusually large stretches between adjacent clubs.',
    'PATH AND FACE ARE NOW VISUAL TOO: every recorded shot is a dot, the outlined rings are the club averages, and each row prints path, face angle and face-to-path together. TrackMan Consistency has its own separate visual and is not mislabeled as standard deviation.' ] },
  { b:'v107', d:'2026-09-15', items:[
    'THE BALLYBUNION LEDGER NOW CONTAINS ALL 59 COUNTED NON-PUTTING SHOTS: 88 total strokes minus 29 TrackMan-assigned putts. Three canceled mulligan shots were removed and 24 collapsed timeline shots were added.',
    'Expanded shots keep their readable delivery metrics. Shots whose data panel was never opened still keep the selected club, corrected actual club, displayed distance and finishing lie. Nothing missing is filled with zero.' ] },
  { b:'v106', d:'2026-09-15', items:[
    'ROUND CLUB IDENTITIES ARE NOW CONFIRMED: every TrackMan 3w label in Ballybunion was the Mini Driver, every 60° label was the 56°, and every 2-iron label was the 6-iron — the closest selected club when the label was not changed.',
    'Obvious full swings and partial 56° shots now populate the round club profiles. The 102-yard 6-iron and 61-yard 9-iron remain unclassified because swing length is not clear from the recording.' ] },
  { b:'v105', d:'2026-09-15', items:[
    'SIMULATOR ROUND REVIEW connects the Ballybunion scorecard to verified shot observations, the Bay session, club profiles, three evidence-backed takeaways and a logged next-session test.',
    'THE CLUB YOU SELECTED IS NOT ALWAYS THE CLUB YOU HIT. Jack used only Driver, Mini Driver, 5-wood, 6-iron, 9-iron and 56°. Recorded labels stay visible, but uncertain shot identities do not enter club averages or change playing carries.',
    'The v103/v104 empty Bay was caused by a truncated, invalid published JSON feed—not proven to be a cache problem. The complete feed was repaired and verified byte-for-byte. Simulator results remain separate from outdoor records and putting skill.' ] },
  { b:'v104', d:'2026-09-15', items:[
    'THE BAY FEED NOW BYPASSES GITHUB PAGES\' TEN-MINUTE EDGE CACHE. v103 could arrive before the Trackman data file at a phone\'s nearest cache, leaving Swing Lab correctly upgraded but still saying “No bay sessions yet.” The feed request now carries the running build in its URL, so code and data land together without resetting anything.' ] },
  { b:'v103', d:'2026-09-15', items:[
    'YOUR FIRST FULL TRACKMAN BAG MAP IS IN. The Sep 14 session holds 78 shots across 13 clubs, six per club, with the exact one-decimal carry and Trackman consistency figures from the screen recordings.',
    'THE LONG END IS MEASURED ENOUGH TO ASK THE RIGHT QUESTION: driver 195.8, the Trackman 3w label 182.4, 5-wood 177.6 and 2-iron 152.3. The 3w-to-5w gap is only 4.8 yards, while 5-wood to 2-iron is 25.3.',
    'THE IRON LADDER IS NOT A LADDER YET. The 7-iron carried 135.9, 6-iron 134.5 and 5-iron 128.3; PW carried 113.2 against 9-iron 110.2. Those are session findings, not new course yardages, because the venue balls were unmarked and the normalization temperature was not shown.',
    'Carry offers keep the decimal Trackman actually reported and now show even beside a blank ladder row. The bay table labels Trackman CONSISTENCY as consistency rather than silently calling it standard deviation.' ] },
  { b:'v102', d:'2026-09-12', items:[
    'YOU CAN SET YOUR OWN CLUB ON ANY HOLE OF A PLAN. Open a course plan in Round Prep, tap \u201c＋ Your club\u201d on a hole, pick one or two off your ladder. It shows as YOUR CALL above the plan\u2019s line \u2014 which stays on the page, because a call you cannot see the reasoning for is one you cannot argue with next time round.',
    'It reaches the tee. On that hole in the live logger the collapsed prep card leads with your club rather than the plan\u2019s, and the round card afterwards marks the holes where the call it graded was yours rather than researched. \u201cUse the plan\u201d puts it back.',
    'THE PART THAT MATTERS: your pick survives the next update to that plan. Plans get re-sent whole every time a word of one changes, so an edit stored inside the plan would be wiped silently \u2014 yours is filed against the course instead. Tested by re-pushing the Fairchild Red plan under a new version after setting a club: the call held.',
    'You can also set a club on a hole the plan says nothing about \u2014 those are the holes you are most likely to have your own view on, and it still reaches you on the tee.' ] },
  { b:'v101', d:'2026-09-12', items:[
    'HOW THE PLAN HELD UP IS READABLE NOW. You said the finished column was not easy to scan, and it wasn\u2019t \u2014 it was two lines of prose squeezed into a narrow column, so \u201cno play at it\u201d and \u201c\u2190 warned\u201d wrapped to three and four lines and you had to read every cell to find the bad holes.',
    'ONE LINE PER SHOT, because the club and what that club did are one fact: TEE with the club you hit and where the ball finished, GRN with the club in and whether you found the green. A green rail down the left where the shot cost nothing, burgundy where it did \u2014 so you can see a hole\u2019s story without reading a word.',
    'The plan\u2019s words sit above a hairline and the result below it, in the same cell, which is what gave the prose its width back. Measured against the old build: the table is SHORTER at every phone width \u2014 693px shorter at 320, 91px at 390 \u2014 and nothing wraps.',
    'A red ! marks the finish the plan told you to avoid. On a par 3 there is one line, not two, because the tee shot IS the approach. And a tee shot that left no play at the green reads DEAD, the same word the off-the-tee club table uses.' ] },
  { b:'v100', d:'2026-09-12', items:[
    'YOUR FAIRCHILD WHEELER ROUND got the RED plan on its card, not the Black\u2019s \u2014 which is the fix from earlier today working on a real round rather than on a test one. That was the first round ever played at a 36-hole facility in this app.',
    'FIXED, on the same card: \u201cHow the plan held up\u201d told you the Red plan was written \u201cfrom this round among others\u201d. It was not \u2014 it was written that morning off research and your old scorecard. A plan is dated by its feed id, which carries a DAY and not a time, so the app genuinely cannot tell a plan written before you teed off from one written up that evening. It still does not grade a same-day plan (under-claiming is the safe way to be wrong), but it now says that is why, instead of asserting where the plan came from. It becomes a real test the next time you play there.',
    'No course rating on that card is deliberate, not an oversight: the published rating and slope for Fairchild Wheeler do not resolve cleanly \u2014 several variants, and one figure comes back under both courses. Tell Claude the rating and slope off your GHIN post or the scorecard and it can be backfilled onto the card with a tap.' ] },
  { b:'v99', d:'2026-09-12', items:[
    'FINISHING A ROUND AND SAVING ONE ARE TWO TAPS, AND THE SECOND ONE was hiding. On the review screen the Save button was the last thing in the form — under the tee chips, the rating fields, the differential line, the trouble chips and the notes box, about a screen and a half down. So a round could be tapped in over four hours, reviewed, and left sitting unsaved in the draft while every number in the app still read two rounds. That happened today.',
    'The save is now pinned above the tab bar for the whole of the review screen, with the hole count and a line saying nothing reaches your record until you tap it. It settles back into the page at the bottom rather than floating over the last card. Measured in both themes at 320, 375 and 390 with the notch simulated: 8px clear of the tab bar every time, and the button is 46px tall.',
    'The tell, if it ever happens again: the middle tab reads RESUME instead of TEE. That only ever means a round is still open in the draft — nothing is lost, tap it and finish saving. Your round is still there.' ] },
  { b:'v98', d:'2026-09-12', items:[
    'FAIRCHILD WHEELER is prepped — both eighteens, because you did not know yet which one you were playing. The Black and the Red are two separate standing plans in Round Prep, and both are on your course list with the facility on the map so they sort with everything else by distance.',
    'THE BLACK is the harder card (72.0/128) and the one with real hole-by-hole research behind it: 16 of 18 holes, including the blind tee shot on the 2nd where you wait for the bell, the pro’s own favourite at the 330-yard 5th, the elevated green on 16 where long is the safe miss, and the par 3 over the cattails at 17. Its par 3s average 175 — your 5-iron.',
    'THE RED covers 5 holes and says so. Nothing published describes the other thirteen, so rather than invent tee lines the plan gives you the structure that IS sourced: 1, 9, 10 and 18 are steep and the fourteen between them are flat and scoreable. Wind and the greens are the defence.',
    'Where a plan’s advice fought your own swing it says which is which. Two holes on the Black want a draw; your open fault is an over-the-top slice, so those notes decline the source’s advice and tell you they are doing it. The 18th wants a fade, which is the one hole out there where your miss is an asset.',
    'FIXED, AND IT WOULD HAVE BITTEN YOU TOMORROW: with two courses at one facility the app matched a plan on the name BEFORE the dash, so both plans matched either round and whichever one landed first won. Driven in a browser before and after: on the old build a round started on the RED was served the Black’s plan on every hole. An exact name now wins outright, and the round card grades a card against the right plan for the same reason. Event suffixes like “Beekman — Scramble” still match a round logged under the plain name, exactly as before.',
    'No scorecard is on file for either course: every scorecard host was unreachable from here, so par and stroke index could not be sourced. The logger will ask you to set par as you go the first time round and prefill it after that. Sources given for both courses even say the Black is par 70 and par 71 — your card settles it.' ] },
  { b:'v97', d:'2026-09-11', items:[
    'The rest of the Trackman work, built now rather than waiting for data to justify it \u2014 the same reason the ladder and the bay sessions went in before your first session.',
    'SIMULATOR ROUNDS have a home, and a wall around them. A sim card is stored, listed with a SIM badge and opens to a full hole-by-hole round card \u2014 and it is counted in NOTHING: not your handicap, not the Today tiles, not Coach\u2019s four areas, not your PR or your record at a course. The USGA does not accept a simulator score, and a Trackman round of Pebble knows the real rating and slope, so the block is absolute rather than something that depends on a missing number.',
    'The one thing a sim card may still tell the app is what the HOLE is \u2014 its par and stroke index, which the simulator renders accurately. It can never tell it what YOU do on that hole: your record there and the club you hit are read off outdoor cards only, because indoors there is no penalty for a bad drive.',
    'A simulator putt is struck on a flat mat with the break applied by software, so made distances are thrown away on the way in. The putt count stays \u2014 you took those strokes.',
    'EVERY LAB CAN HAVE ITS OWN EVOLUTION GRID now, not just putting. A run of bay sessions is what fills a swing one: attack angle, club path, face-to-path, batch by batch, with the same \u2713 / \u2717 / ? marks and the same rule that a row of question marks is the most useful row on the page. A lab with no grid shows nothing at all rather than an empty table.',
    'THE COMBINE is in. Trackman\u2019s own test \u2014 60 shots to nine yardages plus driver, scored out of 100 \u2014 is the only thing a bay produces that is directly comparable to your own last attempt, so it renders as a benchmark in the Swing lab: latest, best, how many taken, a per-target table, and a trend once there are three.',
    'Each lab now reads the same way top to bottom: the film, the bay, the grid the batches add up to, then the benchmark. The swing grid and the Combine were above the bay block first, which had one page teaching a reading order the next page contradicted.' ] },
  { b:'v96', d:'2026-09-11', items:[
    'TRACKMAN. The app can now hold launch-monitor numbers, so the sessions at the lounge have somewhere to land instead of sitting in a chat. Two places show it: the carry ladder, and a new "The bay" block in the Swing, Short Game and Putting labs.',
    'EVERY LADDER ROW NOW SAYS WHERE ITS NUMBER CAME FROM \u2014 the date it was measured, how many shots it averages, the spread, and the ball it was hit with. Rows that have never been measured say "estimated" rather than sitting there looking identical to one that has. The captions only appear once something on the ladder is genuinely measured; until then the gold note covers it as before.',
    'The spread is new \u2014 \u00b19 yards on a driver is a number this app has never had for any club, and it is the one that decides a par 3.',
    'A measured carry NEVER quietly overwrites a number you typed. The row shows both \u2014 "yours 230 \u00b7 the bay says 241" \u2014 with a button to take it. Blank rows it simply fills, because there is nothing there to protect.',
    'The mini-driver / 2-iron OVERLAP flag can finally answer itself. Today it is loft arithmetic and says so; once both rows are measured it states the gap in YARDS, which is the question a 43-inch mini and a 39-inch driving iron actually pose.',
    'A bay session opens like a film breakdown: what it measured, club by club, in a table that scrolls in its own box. A column only appears where the session produced it.',
    'Three facts lead every bay session, because none of them is visible in a number: the BALL, the bay\u2019s normalization setting, and whether spin was MEASURED or estimated. Indoors a radar needs about two ball revolutions to measure spin \u2014 on the lounge\u2019s plain white balls it estimates one instead, and since carry is computed from launch and spin, that makes the carry a model built on a modelled input. Better than a guess. Not the same as a measurement.',
    'New evidence badge: MEASURED IN THE BAY. It ranks above film and below your own rounds \u2014 a radar beats a frame counted by hand off a phone, and a card you actually played beats any number taken off a perfect lie. Tapping it says what a mat cannot see: still air, no slope, nothing at stake.',
    'Nothing indoors touches your handicap, your on-course stats or the live logger. That wall goes in with simulator rounds, which are not built yet.' ] },
  { b:'v95', d:'2026-09-09', items:[
    'Your Lakeside driver film is dated AUG 17, not Aug 20. You confirmed the clip\u2019s date, and it was on the record as Aug 20 \u2014 which was quietly claiming it came off your Aug 20 round at Lakeside. It did not: that round is a real, separate day three days later, and its scores, pars and 70.5/129 are untouched.',
    'The correction follows the film everywhere it is cited \u2014 the swing faults, the posture plan, the checkpoint page, the capture to-do, and the evidence chip under the posture fault, which used to read \u201cAug 20 film\u201d on a card whose text now says Aug 17.',
    'Every OTHER Aug 20 is left alone on purpose: your round, the day you photographed the scorecard, and the dates plans were edited. Only the day the camera rolled moved.',
    'Under the hood: a filmed session\u2019s DATE can now be corrected from the feed at all. It could not before \u2014 the only way to change one was to delete the session and re-add it, which throws away everything already attached to it.' ] },
  { b:'v94', d:'2026-09-08', items:[
    'PUTTING now shows where your makes came from. The distance ranges sit in the corner beside the number \u2014 one line per range you have actually holed from, and ranges you have nothing in do not appear \u2014 and GIVEN is the fourth row, reading like the three above it.',
    'Given is counted off the chip you tapped, over the holes that actually recorded an ending: a made distance, or a concession. NOT over every hole you played. Your first live round did not track putts made, and this is what stops those eighteen holes being read as gimmes and inflating the number \u2014 they are simply not in it.',
    'Coach\u2019s putting line now says how many holes recorded an ending, so a share taken over eighteen of your thirty-six can never read as though it came off all of them.',
    'Longest made came out. It is the last line of the range list now, so keeping it said the same thing twice \u2014 and it was being cut off to "Longest mad\u2026" on the narrowest phone.',
    'Nothing else moved. The 1-putt, 2-putt and 3+ rows still read over every hole you played, and the tile is the same height it was, so the block clears the tab bar by exactly what it did before.' ] },
  { b:'v93', d:'2026-09-08', items:[
    'The location prompt should stop turning up. The app was asking iOS for a fresh position every time you opened it \u2014 that is what put the Allow dialog on screen each morning. It now uses the fix it already had saved, so opening the app asks for nothing at all.',
    'It asks in three places now and every one of them is a tap you made: the weather card the first time on a new phone, MOVED? on that card, and the distance sorts on Round prep and Courses. Ten opens in a row went from eleven prompts to one.',
    'The honest trade: the temperature now follows your saved fix rather than you. While that fix is today\u2019s you would never know the difference. Once it is older, the card names the day it was taken and moved? sits right beside it \u2014 one tap and you are current again.',
    'Worth knowing, because it is the half nobody can code around: whether Allow sticks is iOS\u2019s decision, not the app\u2019s, and for a web app on the home screen it often does not. Nothing on a page can make it stick. What a page can do is stop asking, which is what this is.' ] },
  { b:'v92', d:'2026-09-08', items:[
    'A round you type into Log a round on the Rounds tab no longer breaks the page. It was saving fine and then vanishing \u2014 the round list and Today\u2019s handicap tile both stopped drawing, because the handicap check read the hole-by-hole array off a card that has never had one. Typed rounds are score, putts and a note by design. Anything already saved is fine and shows up now.',
    'Every round stopped scrolling the page sideways on a narrow phone. Six columns of minimum width did not fit a 320px card \u2014 or a 375px one \u2014 so the whole page slid. The table now tightens its own spacing on a phone and, if it ever still cannot fit, scrolls inside its own box instead of dragging the page with it.',
    'Nothing was dropped to do it: all six columns are still there. The padding halves, the column headings give up their letter spacing, and the little \u203a on the date goes \u2014 the caption underneath already tells you the row is tappable. Type sizes are untouched.',
    'A long course or tee name can no longer decide how wide that table has to be. It wraps instead, which matters because those are the two columns you type yourself.' ] },
  { b:'v91', d:'2026-09-08', items:[
    'Your bag switch is in. The MINI DRIVER is back at 15.5\u00b0 and is the fairway finder again; the 5-WOOD dropped to 19.5\u00b0 and moved down the bag into the slot the 4-IRON just left; the 4-iron is out. Still fourteen clubs, and the tee chips in the live logger now offer exactly that set.',
    'Both woods sit on the carry ladder with NO number, and that is on purpose. The mini\u2019s old 220 was an estimate at 13.5\u00b0 and this is not that club, and the 5-wood has never been measured at any loft. A guess reads exactly like a measurement once it is on the ladder.',
    'The bag flags the 2-iron as an OVERLAP now. That is loft arithmetic and nothing else \u2014 at 15.5\u00b0 the mini sits exactly 1.5\u00b0 off it, which is where the rule fires. A 43-inch mini driver and a 39-inch driving iron do not carry the same distance whatever their lofts say; the flag is the app saying the question is open, not answering it.',
    'Every plan that told you to hit a 4-iron has been re-read. Wianno, Pound Ridge and Lakeside had eleven calls between them off a club you no longer carry \u2014 they now come off the 2-iron\u2019s 205 or the 5-iron\u2019s 180, with the leaves moved to match, and each plan\u2019s paper trail says what changed. Sterling Farms\u2019 5-wood calls still name a club you carry; the note there says it is three degrees weaker than the one that hit them.',
    'Swing Thoughts has a section per wood again, and the range drills that were comparing driver against the 5-wood are comparing driver against the mini driver instead.',
    'Small thing on What\u2019s landed: a bag change now says which club it was rather than the id it was filed under.' ] },
  { b:'v90', d:'2026-09-08', items:[
    'PUTTING now reads 1-putt, 2-putt and 3+ putts as percentages of the holes you played, with the raw counts beside them, and the longest putt you holed underneath. The headline is putts a hole.',
    'It was showing 100%. That tile led with the share of your lags finishing inside three feet, and on your two live rounds that came out 15 of 15 — because 12 of those second putts were GIVEN, and a conceded putt is inside gimme range by definition. The number was right and told you nothing: it was measuring how freely your partners give short ones. A rate that can only land near 100% is not a measurement.',
    'Where that proximity number still appears — the lag finding and Putting · by distance — it now says how many were conceded rather than holed, so you can see which half is yours.',
    'The whole numbers block got a little tighter to make room, out of leading and padding only. It now clears the tab bar by 15px on the smallest phone and about 50px on yours — it was running 8px PAST it once you had live putting data on the card, which nothing had measured before.' ] },
  { b:'v89', d:'2026-09-08', items:[
    'A round you finish now moves your HANDICAP. The finish screen offers the tees as chips where the course\u2019s scorecard is on file — tap White and the rating and slope fill themselves in, and it tells you the differential and where your estimated index lands before you save.',
    'Lakeside is the first course wired up: all five tee rows off the card you photographed (Blue 72.3/131 \u00b7 White 70.5/129 \u00b7 Green 68.4/123 \u00b7 Gold 65.8/113 \u00b7 Red 64.3/111). They had been sitting in the file since August and were unreachable — the feed entry that corrected the stroke index was replacing the whole card, tee ratings included.',
    'Any full card already saved without a rating can be fixed from the card itself: open the round and the tee chips are there.',
    'The estimated index says what it rests on. Today\u2019s handicap tile carries it, and Rounds now says how many of your cards carry a rating and how many full ones are missing one — so a number that has not moved tells you why instead of just sitting there.',
    'Your PR keeps itself. A course\u2019s PR is now the lowest you have typed in OR the lowest full card you have logged, whichever is better, and the list sorts by that — so a good round moves it on its own. Your typed number is never overwritten; where a card beat it, the course says so and leaves yours alone.',
    'Every course you tap now opens with YOUR RECORD HERE above the fields — rounds played, best 18 (and best 9), average against par, and when you last played it. The rankings show how many cards you have at each course, and Today counts how many of your courses have one.',
    'Your handicap can be pushed by Claude now instead of you typing it. It was the one number on the front page with no route in — which is how the app came to say 8.5 while your GHIN index said 11.1 and the only fix on offer was a to-do telling you to go and change it yourself.' ] },
  { b:'v88', d:'2026-09-08', items:[
    'FIRST PUTT is off the live logger. A green now asks two questions instead of three — how many putts, and how long the one you holed was. Nothing else about logging a hole changed.',
    'That length does more work than it looks like. On a hole that took two putts, the putt you holed IS where your lag finished — so the app still measures distance control, and measures it as a proximity number rather than as a count of three-putts.',
    'Putting · by distance is rebuilt around it: how many you holed from each range, how many of those were one-putts, and where your lags left you — with conceded lags counted as inside three feet, because nobody concedes a twenty-footer. Coach’s putting headline is now the share of lags that finish inside three feet.',
    'What it costs, plainly: there is no longer a make rate by distance, and no 4–6 ft conversion off the course. Recording a putt you MISSED with a distance on it needed the first-putt field — without it every putt the card knows the length of is one that went in, and a rate over those could only ever climb toward 100%. The 5-ft mat test is the short-putt number again, as it was before August.',
    'Old rounds keep every distance you already tapped in, and the scorecard still shows where the first putt started on the cards that carry one.' ] },
  { b:'v87', d:'2026-09-06', items:[
    'Fixed the 171% on Putting \u00b7 by distance. The count of lags that finished inside gimme range covers every distance you started a putt from, but it was being divided by your first putts from past thirteen feet only \u2014 so a card with twelve of them against seven long first putts printed a percentage over 100.',
    'It now reads as a share of the holes where you actually had a second putt to hit, which is the only set those twelve can be part of. On that card it is 12 of 15, so 80%. The count itself was right all along, and nothing else on the table moved \u2014 the three-putt rate and the make rates were never affected.' ] },
  { b:'v86', d:'2026-08-31', items:[
    'The NEXT HOLE button now sits above the tab bar on a hole you have finished \u2014 no scrolling to get off the hole. It was about 40px below the fold in Quick view, so every hole cost you a scroll you should never have had to make.',
    'The header is smaller. Hole N was wrapping onto two lines on your phone, which cost 44px on its own; the hole number, par, stroke index, Card and Finish now sit on one line and the whole green block is 58px shorter. It is sticky, so that is 58px back on all eighteen holes.',
    'The hole prep moved back ABOVE the scoring rows, where the CSS always said it belonged \u2014 it is a tee-box read, so it goes ahead of the taps. It still arrives collapsed with the one line to act on showing.',
    'The paragraph explaining the chips moved to the very bottom. You know how it works by now; it was sitting between the card and the Next button.',
    'Fixed a sideways scroll at the narrowest phone width: a wide club abbreviation in a five- or six-chip row was pushing the last chip past the edge and dragging the whole page with it.' ] },
  { b:'v85', d:'2026-08-30', items:[
    'All four tiles fit on one screen now. It was clipping the bottom two on your phone \u2014 and not on any desktop browser, because the notch and home-indicator insets that eat about 90px there report as zero everywhere else. Simulated your phone properly and it was 38px over.',
    'Nothing shrank. The space came out of padding and gaps: a tighter masthead, a slightly shorter weather card, and The numbers closing up as one block instead of sitting like three unrelated ones. Type sizes are untouched \u2014 you already told me these read small.' ] },
  { b:'v84', d:'2026-08-30', items:[
    'IRONS is now INTO THE GREEN \u2014 on Coach as well as Today, so it is one name and not two. The tile was named for the club usually in your hand, but the area is every shot at a green: a wood into a par 5 and a wedge from 90 are both in it, which the Woods row made obvious.',
    'Its breakdown splits four ways in club order: Woods, 2i\u20135i, 6i\u2013PW, 50\u201360\u00b0. Long and short irons were sharing one hit rate, and a 4-iron from 200 and a 9-iron from 140 are not the same shot \u2014 lumping them hid the comparison the row exists to make.',
    'The Woods line only appears once you actually go at a green with one, so it stays out of the way until it has something to say.' ] },
  { b:'v83', d:'2026-08-30', items:[
    'PUTTING now breaks down the same way as the other two \u2014 your make rate by the distance you struck the putt from, in a ladder: inside 3, 4\u20136, 7\u201312 and so on, showing the four ranges you have played most.',
    'It says something before that data exists, which is the point of adding it now: until two ranges carry a putt it tells you to tap the distance on the green, so the space is an instruction rather than a hole in the card.',
    'That rate is per PUTT STRUCK, not per hole \u2014 a two-putt records one you missed and one you holed, both with distances, which is exactly why the logger asks for the made putt and the first putt separately.' ] },
  { b:'v82', d:'2026-08-30', items:[
    'OFF THE TEE now breaks down by club in the room it had spare \u2014 driver, 2-iron, whatever you hit, with the fairway rate and the raw count beside each. Par 3s are left out of it exactly as you said: a par 3 has no fairway, so a club used only there never appears.',
    'IRONS splits the same way, by what was in your hands: 2i\u2013PW, 50\u201360\u00b0, and Woods when you go at a green with one. Par-3 tee shots ARE counted here \u2014 on a par 3 the tee shot is the approach, so that is where the green belongs.',
    'The PW is counted with the irons \u2014 your call. It was genuinely ambiguous: it is part of the 4\u2013PW set and it also anchors your wedge ladder at 44\u00b0.',
    'Both are read off the same club table that already lives on Rounds, so the tile and that table can never disagree. Tap either tile for the full version with the dead-drive and OB columns.' ] },
  { b:'v81', d:'2026-08-30', items:[
    'Fixed what v80 broke on OFF THE TEE. Lining the captions up had pushed that one to the bottom of its card, leaving a gap between the 36% and the word under it \u2014 which is what a broken card looks like. The caption sits under its number again, the trend line on ROUND SCORES moved to the bottom edge, and all three text lines still line up across the row.' ] },
  { b:'v80', d:'2026-08-30', items:[
    'The numbers lines up properly now. COURSES has no second number, so its label was sitting where the other three had theirs \u2014 the row read as four cards at three different heights. Value, label and the small figure are now three fixed bands across the whole row, and UP & DOWN fits on one line on a narrow phone instead of wrapping.',
    'Same fix on the four tiles below: ROUND SCORES carries a trend line and OFF THE TEE does not, which had left their caption lines 34px apart. Both captions sit on the same baseline now.' ] },
  { b:'v79', d:'2026-08-30', items:[
    'The numbers now says which cards it was read off, at the top of the line under it. That is the answer to why they all moved: once you have 18 holes you logged yourself, the whole block switches to your live rounds ONLY and sets the older cards aside \u2014 so finishing one round you tapped in recomputes every number at once. Coach has always said so; this block was not, which is the bug.',
    'Nothing about how any of them is calculated changed. Checked line by line.' ] },
  { b:'v78', d:'2026-08-30', items:[
    'UP & DOWN now carries its own small second number the way scramble does \u2014 the up-and-2 rate. Worth seeing together: you have saved 0 of 12 missed greens, but 75% of them still came in at bogey or better. The headline alone read like nothing was being saved; the tier under it says what actually happened.',
    'COURSES moved to the left of the row and is now a link straight to your course list.' ] },
  { b:'v77', d:'2026-08-30', items:[
    'The two handicaps are one tile now. HANDICAP keeps the big number and the estimated index off your logged cards sits under it, small \u2014 they were two readings of one thing side by side as equals, which reads as a contradiction rather than as a figure and the app\u2019s estimate of it.',
    'The freed tile is SCRAMBLE, your definition: par or better after a missed fairway. 1 of 8 so far, with the bogey-or-better rate under it in the same small type \u2014 63%.',
    'Scramble and up & down are a pair and the line under the block says so, because the words do not: the same question asked about two different mistakes \u2014 did you save the hole from off the fairway, and did you save it from off the green. Worth flagging that your \u201cscramble\u201d is not the standard golf usage, which is up-and-down.' ] },
  { b:'v75', d:'2026-08-30', items:[
    'The numbers is now everything Today counts, under one heading: the handicap row you used to scroll past the round button to reach, and under it four live numbers in the order a hole is played \u2014 your last score, off the tee, irons, putting. Tap any tile for what is behind it.',
    'UP & DOWN replaced 5-ft makes in that top row, so the row and the tiles together cover all four parts of your game.',
    'Three tiles went. 5-FT MAKES had never shown a number \u2014 it needs two mat tests and there is one. CARRY LADDER was a fact about your bag, not a result, and it lives on Bag. CONDITIONS was the weather card directly above it, said again and smaller \u2014 you spotted that one, and it was only visible because the swap had just put the two side by side.',
    'The three new numbers are read off the same cards and the same reader Coach uses, so the front page and the coach cannot quote you different percentages.',
    'The clock no longer sits on top of the masthead. The app paints under the status bar by design, but nothing was reserving room for it at the top \u2014 only at the bottom.',
    'Two changes aimed at the scrolling glitch where the page shows through past the tab bar: the rubber-band bounce is off, and the tab bar now gets its own layer so it stops lagging behind a fast flick. Tell me if you still see it, and whether it is the home-screen app or Safari \u2014 they would be different causes.' ] },
  { b:'v74', d:'2026-08-30', items:[
    'On Today, the numbers and the one thing swapped places. The four tiles \u2014 5-ft makes, round scores, carry ladder, conditions \u2014 now sit straight under the weather, and the one thing you are working on sits below round prep, next to the coaching that goes with it.' ] },
  { b:'v73', d:'2026-08-30', items:[
    'Your plans moved to the top of every lab, above the diagnosis. Reaching a workshop log meant scrolling past every open fault and everything it was read off \u2014 several screens on Putting and Swing. A lab now reads: which lab, the cheat sheet, the routine, the plans, then the diagnosis under them.' ] },
  { b:'v72', d:'2026-08-30', items:[
    'On the Labs hub, the way INTO the lab you picked now sits directly under the four tiles instead of at the very bottom of the page. Picking Putting and actually opening Putting were separated by the entire diagnosis \u2014 several screens on any lab with faults open. Picking a lab and going in is one motion.',
    'Every lab page now carries all four labs across the top, so you can go straight from Putting to Short Game without going back to the hub. Fixed order, always \u2014 Swing, Short, Putting, Mental \u2014 and the one you are already in is the lit one.' ] },
  { b:'v71', d:'2026-08-30', items:[
    'The app now keeps YOUR calendar day, not the server\u2019s. It was reading the clock in UTC, so from 8pm Eastern onwards it believed it was already tomorrow \u2014 a round finished on a Sunday evening saved itself as Monday, a drill logged at nine went on the wrong day of the streak, and What\u2019s landed stopped saying "today" hours before your day was over.',
    'Nothing already saved was changed. If a card or a drill is sitting on the wrong date from an evening before this, tell me which and I will move it.' ] },
  { b:'v70', d:'2026-08-30', items:[
    'What\u2019s landed on Today is now just that \u2014 what landed. It shows the latest day only, with a button to the full log. It had grown to a hundred-odd rows, so the block that answers "what is different since yesterday" had turned into an archive of changes you had already read.',
    'The full history moved to its own page, unchanged and one tap away. The "N new" count is honest about the split: Today counts what it is showing you, and the button says how many more are waiting and how many of those you have not seen.' ] },
  { b:'v69', d:'2026-08-30', items:[
    'Every coaching page now says whether an instruction is YOURS or standard practice. You asked to always see what you are thinking and feeling separately from what best practice typically is, so you can tell when you are off track \u2014 the short-game plan is the worked example, and the whole app was audited against it.',
    'The audit found four things that were wrong rather than just unlabelled. Your wedge bounce was listed as 10/10/8 in a Coach lesson; the build is 8/10/8. A lesson said "your proximity from 150 yards is 45+ feet" \u2014 nothing here has ever measured your proximity, that is a published amateur average. The Swing Positions page still named the hip slide as your miss, which the Aug 20 film retracted. And the Bag stated a shallow sweeping attack angle as fact one card above the card admitting nobody has filmed it.',
    'On the Putting Routine, "barely open is square" now says out loud that it is your own read and still unconfirmed. It was stated flat on the collapsed card, which is the version you actually see \u2014 the instruction has not changed, only what it admits.' ] },
  { b:'v68', d:'2026-08-27', items:[
    'Your film history is easier to find. Every lab now calls it the same thing \u2014 FILM ROOM. Putting was still calling it "Stroke session log" while Swing and Short Game called it Film room, and the jump bar at the top of a lab is built from those headings, so the same block announced itself with a different word depending on which lab you were in.',
    'In Putting it also moved UP, above the stroke evolution grid. The grid is a summary OF the film, so the film itself should not have been the thing you scroll past the summary to reach.',
    'Nothing was ever lost: every session is still there, ten across the three labs, and tapping one still opens the full breakdown. It was findable-only-if-you-knew-where, which is the same as missing.' ] },
  { b:'v67', d:'2026-08-27', items:[
    'The whole app has been redrawn. The tab bar is five tabs with the TEE button in the middle of them — one thumb, any screen, and it starts a round or picks the one you are in the middle of back up.',
    'Courses moved under Rounds, and your round prep moved there too. Cards · Round prep · Courses are now three faces of one tab, so the plans sit next to the cards that judge them. The Game tab is the four labs and nothing else.',
    'The live logger only asks what can exist. Putts appear once there is a score; the first-putt distance only when you actually had two putts; say nought putts and it stops asking about putting at all. The fairway question waits until you have named the club you hit, and on a par 3 it asks for the green off the tee rather than pretending there was a second shot.',
    'Your round card now prints the FULL scorecard — par, stroke index, score and putts across the nine, with circles on the birdies and squares on the bogeys, doubled for eagles and doubles. Tap the header to fold it away.',
    'Under it: a miss map of where the greens went, the distances you actually holed from, putting by distance, and a by-club table for that round alone.',
    'Every finding carries a coloured rail in the tier of its evidence, and tapping the badge now opens EVIDENCE USED — what was counted, what it was read off, and what that source cannot tell you. Same panel on Today, on the labs and on a round card.',
    'The bag leads with the clubs instead of the numbers: type, make, loft, what it measures and where it stands. Then a section on grinds and bounce — what an F, an S and an M sole actually do differently, which of your three sits in which bounce band, and the four Vokey grinds you do not have and why each exists.',
    'The carry ladder is bars against a 300-yard scale with the number in its own column, gaps flagged where they are wide, and the 5-wood showing UNMEASURED rather than a guess. It says out loud that the ladder IS the club list the logger offers you.',
    'The labs hub is four cards; pick one and its diagnosis is right there, a row per open fault with its evidence rail and the drills that train it.',
    'Every section on every tab folds away, and what you left open stays open when the page redraws.' ] },
  { b:'v66', d:'2026-08-24', items:[
    'The stroke evolution grid stopped printing seven paragraphs under the table. Every row now shows its marks AND a two-word state \u2014 Settled, Closed, Open, Never measured \u2014 so you can read where the stroke stands without reading anything.',
    'Tap any row for the full reasoning behind it. Nothing was cut; it just stopped being printed on the page you use to find things.',
    'What each column was is now behind one collapsed line instead of a paragraph of legend.',
    'Under the hood: the column blurbs moved out of the app and into the data, so rebuilding the grid is a feed push rather than a code change. That was a documented trap \u2014 the old legend was hardcoded and had to be edited by hand every time a column was added.' ] },
  { b:'v65', d:'2026-08-24', items:[
    'The film room log on every lab \u2014 Putting, Swing, Short Game \u2014 is now a scannable list instead of a three-column table. A row is the date, how big the batch was, and ONE line saying what it concluded.',
    'The full breakdown is unchanged and one tap away, same as before. Nothing was thrown out; it just stopped being printed on the page you use to find things.',
    'The reason it needed doing: the findings have grown to paragraphs, and three columns at phone width meant you had to READ the log to navigate it.',
    'Putting now lists newest first, like the other two labs already did.' ] },
  { b:'v64', d:'2026-08-24', items:[
    'The three ball-height stroke clips got read properly, and they were written off too early \u2014 the head fills 224 to 365 pixels in them, which is the closest look at the club anywhere in this project.',
    'PATH goes to a tick on the Aug 24 column: SBST confirmed from a second camera, by a test that needs no scale at all. The head travels a straight line back and through and essentially retraces it. Two unrelated methods agreeing is the strongest evidence on that page.',
    'TEMPO is running quick. Six strokes now, across two sessions and two mats \u2014 mean about 1.79 against a 2:1 target, five of six under 2.0. Read the direction as real and the number as not yet, because the way backswing start is detected shortens the ratio.',
    'EARLY LIFT was challenged by those clips and the challenge did not survive \u2014 so it stays closed. Two ways of finding the head\u2019s edge give OPPOSITE answers on the same footage, because the head is more motion-blurred coming down than going back. Its grid mark is now a question mark: the angle was tried and could not settle it.',
    'First thing in the record that points at STRIKE LOCATION rather than inferring it: at address the ball sits toward the toe side of the head. Eyeball read, so it proves nothing \u2014 but that camera plus impact tape closes the fault in one session.' ] },
  { b:'v63', d:'2026-08-24', items:[
    'Four more putts on the AirBreak landed, same mat and same tilt as the first three \u2014 so the stroke evolution grid\u2019s Aug 24 column now reads off SEVEN putts, and two of its rows moved off a dash.',
    'START LINE is measurable on this mat after all, and the rule it was written under this morning was half wrong. Break only bends the ball about 0.02 in over the first 8 in of roll, so the line a putt LEAVES on reads to roughly a third of a degree. What the mat cannot tell you is whether you aimed it there \u2014 a 2.9\u00b0 right start is either a perfect allowance or a shove, and no camera can separate those.',
    'The one that matters: the mat wants about 2.5\u00b0 of right start line, and THE ONLY MISS IN THAT BATCH IS THE ONE THAT STARTED AT THE TARGET. The three that allowed 1.6\u20132.9\u00b0 right all went in. Every miss across both batches went left, and on a mat falling left that is an under-read break, not the old aim fault.',
    'TEMPO got its first re-measurement since Jul 30 \u2014 1.64 to 2.13 across four putts, mean about 1.86. Consistent with the settled 2.0 and too soft to move it, so the row reads as holding. The firmer number underneath it is the down-stroke duration, which varied 32% across four strokes.',
    'A new to-do: shoot the OVERHEAD set. It is the only angle that separates stroke path from head rise and the only route to face angle at impact \u2014 two open faults for one clip.' ] },
  { b:'v62', d:'2026-08-24', items:[
    'The stroke evolution grid has a fourth column \u2014 Aug 24 AirBreak \u2014 for the three putts filmed on the new mat at the PuttOut trainer.',
    'One row moved: PACE. Nothing ran long — both misses finished five to six inches past on a six-foot putt, a dying pace rather than a firm one, and the holed one stayed in the cup. Same answer the Aug 10 outdoor session gave, and the first time an indoor batch has given it.',
    'Start line got a DASH, and the reason is the useful part: on a mat that makes the ball curve, aim and break are the same number and there is no way to pull them apart. The AirBreak is the wrong mat for the aim question and the right one for pace. Flat mat with a line for start line; this one for speed.',
    'Strike location took a fourth column of question marks. Six clips on the day and not one shows the face.' ] },
  { b:'v61', d:'2026-08-24', items:[
    'Where your game is now reads across FOUR AREAS \u2014 off the tee, irons, short game, putting \u2014 each with its headline number and the one thing its misses say.',
    'It computes off your LIVE rounds alone as soon as they carry a round\u2019s worth of holes, and the older cards stand down and are counted out loud. Until then it says exactly which cards it read and when.',
    'No benchmark column, on your call \u2014 the only detailed baseline is a years-old archive, and a target dressed up out of it is worse than the bare number. The comparison comes back when there are enough live rounds to measure against each other.',
    'The putting tile switches itself from putts-a-hole to your MAKE RATE FROM 4\u20136 FT as soon as ten putts carry a distance \u2014 the number that is directly comparable to your mat test.',
    'One tile is outlined: the area the focus belongs to. Nothing else is coloured, because with no benchmark behind it a red tile would be a verdict the page cannot support.' ] },
  { b:'v60', d:'2026-08-24', items:[
    'The build number now sits in the top right of Home. It is read out of the code actually running on your phone, so it is the way to check a change really landed \u2014 if it does not match what you were told shipped, it did not ship. Tap it for the update check.',
    'Worth knowing why it earns the space: v59 was pushed but never published \u2014 the job that copies the site across was cancelled part-way, so your phone stayed on v58 while everything looked fine from this end.' ] },
  { b:'v59', d:'2026-08-24', items:[
    'Coach opens with one thing now: where your game is, and the single thing to focus on. It says what it read to get there \u2014 your last round, the last film, the drills you logged this week \u2014 so a focus built on a card from three weeks ago cannot pass for one built on Saturday.',
    'Under the focus is the work: the drills that train THAT finding, with how many are due. Miss short off 44% of your playable misses and it hands you the three drills for missing short, not a general nudge to go and practise.',
    'The drill bench and the library are now second and third on the page. They were sixth and last, under the to-do list and a link to Scores \u2014 the two pages Coach exists to reach were the two furthest from the top.',
    'The rest of the findings are still there, ranked, further down \u2014 with the focus left out rather than repeated.',
    'An open fault now links to ITS OWN lab. Every one of them pointed at the Putting Lab whatever it was of, so a swing fault sent you to the wrong page.' ] },
  { b:'v58', d:'2026-08-24', items:[
    'The drill bench now records WHICH drill you did, not just that you did one. Every drill has a Did it \u2713 button with a box for the result \u2014 7/10, 18, whatever that drill scores in \u2014 and it keeps the last run, the whole history, and a trend line once there are three numbers.',
    'Reading a lesson no longer counts as doing its drill. Tapping \u201cwhy this drill exists\u201d used to quietly drop the drill off your shortlist \u2014 the one tap the page invites. Now a drill leaves the shortlist when you LOG it, and comes back when it has gone ten days unrun.',
    'Every lab now says what trains its faults. Each open fault on a diagnosis card carries a line \u2014 how many drills train it, how many are due \u2014 that opens the bench filtered to that fault. Where nothing trains it, it says so rather than staying quiet.',
    'And it did: three open faults had NO drill attached to them at all \u2014 the face-on film the putting lab is waiting on, nought-from-twelve up-and-downs, and your across-the-line top, whose own drill was not tagged with it. Thirteen lessons were re-tagged; every open fault in every lab now reaches at least one drill.',
    'Opening a section no longer snaps shut when the page updates underneath you.' ] },
  { b:'v57', d:'2026-08-24', items:[
    'The AirBreak putting mat is on the kit list and marked owned — you said you got it, so the drill bench counts it, the same as tapping the chip yourself.',
    'Four new drills are built for it on the At-Home Putting shelf: an owner’s manual for the pumps, breakers in both directions (the pair that catches a left aim before a green does), the uphill–downhill pace ladder, and a nine-hole pump game where no two putts are alike.',
    'Every carpet drill you already had — the coin gate, 20-in-a-row, the pop stroke — runs on the mat unchanged, now with one known speed and a real hole that can lip a putt out.' ] },
  { b:'v56', d:'2026-08-21', items:[
    'Courses now flags TWO ROWS FOR ONE COURSE. Adding your round history brought in names that did not always match the ones you had already typed, and the list quietly grew a second row for the same place.',
    'Sand Valley Golf Resort \u2014 Mammoth Dunes is gone; your own Mammoth Dunes row stays, with your rating and your PR on it, and it now has a location so it sorts by distance like the rest.',
    'Anything else it finds sits in a Two rows, one course? card above the rankings. It never merges or deletes on its own \u2014 tap the row you want to lose and Delete it. Two courses at one club (Whistling Straits \u2014 Straits and \u2014 Irish) are never flagged against each other.' ] },
  { b:'v55', d:'2026-08-21', items:[
    'The course rankings sort three ways now \u2014 Rating, PR or Nearest. Rating is still what opens, and the one you pick sticks.',
    'Nearest works off the same location the weather card asks for, and the arithmetic happens on this phone. Pick it with no fix on file and it asks for one there and then; say no and the list simply stays in its rating order.',
    'Every course you have played now has a location on file \u2014 45 of them, added today. Nine are the club\u2019s own coordinate; the rest are the town centre standing in for it, which is what the \u2248 beside the mileage means. Straight-line miles, not drive time.',
    'A course with no rating, no PR or no location sits at the BOTTOM of whichever sort you are in. It never counts as a zero and it never drops off the page.' ] },
  { b:'v54', d:'2026-08-21', items:[
    'The whole drill bench is drawn now \u2014 all 63 drills, not just the new ones. Every one opens with a diagram of the setup, then numbered steps, then a PASS MARK saying what a good session looks like.',
    'Some of those diagrams answer a question on their own. The wedge matrix shows that six of your nine clock numbers have never been measured. The green-reading one shows the same putt needing three different lines at three speeds. The groove test makes the heel of the club the control sample for the worn middle.',
    'Kill the laid-off top is now Kill the ACROSS-THE-LINE top. The drill was always the right one \u2014 the name was left over from before the fault was re-read on Aug 20, and the two words mean opposite things.',
    'The bounce drill moved off the Range filter to the practice green, where it is actually done.' ] },
  { b:'v53', d:'2026-08-21', items:[
    'Your standing course plans now sort NEAREST FIRST. Round Prep puts the closest one at the top and prints the miles beside each name, so the plan for the course you are actually driving to is the one you land on.',
    'It uses the location your phone already gives the weather card \u2014 that fix is now kept instead of thrown away, and the sorting happens on the phone. Nothing about where you are is sent anywhere to do it.',
    'If the app has never had a fix, Round Prep shows a Sort by distance button instead and the list stays exactly as it was until you tap it.',
    'The distances are straight-line miles to the course, not drive time. Sterling Farms and Wianno are pinned to the club itself; Pound Ridge and Lakeside are pinned to the town, which is why they show a \u2248 \u2014 good to a couple of miles, which is plenty to order a list. A plan with no location on file keeps its place at the bottom rather than disappearing.' ] },
  { b:'v52', d:'2026-08-21', items:[
    'Drills are drawn now. Every new range and practice-green drill comes with a diagram \u2014 where the headcover goes, where the phone goes, which way the club travels, what the divot has to do \u2014 so the setup is a picture instead of a paragraph.',
    'And they read as instructions: one line of setup, numbered steps, then a PASS MARK saying what a good session actually looks like. The reasoning is still there, one tap away under Why this drill exists.',
    'A wedge drill joins the range shelf: a club on the ground, the ball just ahead of it, and the divot has to start at or after the line. Every number on your carry ladder assumes a good strike, and seven of the twelve greens you missed at Sterling finished short.' ] },
  { b:'v51', d:'2026-08-20', items:[
    'The course box on Start a live round opens its own list. Tap it and every course you have a plan written for is right there \u2014 the upcoming ones first with their date, then the standing plans, each one saying how many hole notes it carries.',
    'Underneath them sits everywhere else you have on file, marked where a scorecard is already on record, so a course with no plan still fills in its own spelling rather than being thumbed in from scratch.',
    'It filters as you type and a tap fills the box \u2014 no keyboard needed to start a round at a course you have played or prepped.' ] },
  { b:'v50', d:'2026-08-20', items:[
    'What\u2019s new sends film to the right lab. Every film session in the log linked to the Putting Lab whatever it was of \u2014 so the driver breakdown that just landed would have opened your putting page. Swing film now goes to the Swing Lab, short-game film to Short Game, putting film to Putting. Rows already sitting in your log keep the link they were filed with; everything from here lands right.' ] },
  { b:'v49', d:'2026-08-20', items:[
    'Lakeside\u2019s real scorecard is on file \u2014 you photographed it, so par, stroke index, rating and slope now come off the club\u2019s own card instead of a simulator library.',
    'Your stroke indexes there were WRONG and are now fixed, both on the card on file and on your Aug 20 round. That card prints three different handicap rows \u2014 one for Blue/White, one for Green, one for the forward tees \u2014 and the old source had copied the forward one. Off the whites the 3rd is stroke index 1, the 16th is 2, and the 7th at 275 yards is 15, not 9. Your scores were not touched.',
    'The Aug 20 round now carries White, 70.5 and 129, so it produces a handicap differential at last.',
    'The Lakeside plan is rebuilt as a standing plan with all eighteen holes on it \u2014 yardage, par and stroke index on every one, and the club the number asks for. It is 6,189 yards from the whites: eight of the ten par 4s are under 400, no par 3 is over 180, and only the 441-yard 16th really needs a driver.' ] },
  { b:'v48', d:'2026-08-20', items:[
    'The live hole gives you the screen back. Everything above Off the tee was eating a third of the phone before a single chip appeared \u2014 the scoring rows now start about 220px higher.',
    'The 1\u201318 strip folds away. It starts collapsed and lives behind a 1\u201318 control in the par row, so it costs no room until you want to jump; opening it and tapping a hole closes it again.',
    'On a live hole the app\u2019s own banner shrinks to just the night-mode button \u2014 the hole title, course and par row say where you are, and they now sit at the top of the screen.' ] },
  { b:'v47', d:'2026-08-20', items:[
    'The card gets checked before you tee off. Starting a live round now opens the whole scorecard — every par, the total, and out and in — so a wrong one gets caught on the first tee instead of on the last. Tap any hole to cycle its par.',
    'No more silent par 4s. A course with no card on file used to prefill eighteen par 4s that looked exactly like a real scorecard. Guessed pars now render DASHED, on that screen and on the hole, so a placeholder can never pass for a card.',
    'Six scorecards are on file — Lakeside, Pound Ridge, Van Cortlandt, Hogs Head, Richter Park and Ferry Point. Lakeside was read off a real card table; the other five were pieced together from published data and are labelled that way, so glance at them against the card in your hand.',
    'Your Aug 20 round at Lakeside has been corrected — the real pars and stroke indexes are on it now, and your scores were not touched. It was logged before the card was on file, which is what put a par 4 on every hole.',
    'On the hole screen, the next-hole button moved up above the scoring card and the prep note moved down below it.' ] },
  { b:'v46', d:'2026-08-20', items:[
    'Quick view on the live logger. A Full card / Quick view switch sits under the hole’s prep; flip it and the hole becomes one-line rows — tee shot through score on one screen, no scrolling.',
    'One row is open at a time with full-size chips. Answer it and the next unanswered row opens by itself; tap any row to fix it, and a row you don’t track just stays blank, same as the full card.',
    'The switch remembers which view you used last, the full card stays one tap away, and every tap still saves instantly.' ] },
  { b:'v45', d:'2026-08-20', items:[
    'The putting rows are rebuilt. Putts is the total; Putt made is how long the one you holed was, with Given as one of its options; and First putt only appears once the total says there were two or more, to record where you started.',
    'That gives a REAL make rate for the first time — from a two-putt hole the app now knows one putt you missed and one you holed, both with distances, so the table counts putts struck rather than holes played.',
    'The hole\u2019s prep now starts collapsed, showing just the one line to act on. Tap its header for the reasoning underneath.' ] },
  { b:'v44', d:'2026-08-20', items:[
    'A gimme chip for when you lag it up and it gets given.',
    'Given putts are handled honestly. One given from close is a make you never hit, so it stays out of your make rate rather than padding it. One given after a lag is the opposite — proof the lag finished inside the circle, which is the only proximity number a scorecard can produce.' ] },
  { b:'v43', d:'2026-08-20', items:[
    'The round prep now gets marked. Open a round played at a course with a plan and the card ends with How the plan held up — what the plan called on each hole, what you hit, where both shots finished, what it scored.',
    'Where a plan names a club or a direction to avoid, the card counts it: how often you took the call, and whether the miss it warned about is the one that happened. The Sterling Farms plan carries those on 11 of its holes now.',
    'A plan is only marked against a round it was written BEFORE. Where it was built from that card, the block says so instead of pretending to have predicted it.' ] },
  { b:'v42', d:'2026-08-20', items:[
    'The live logger asks how far the first putt was — six ranges, one tap: \u22643, 4\u20136, 7\u201312, 13\u201320, 21\u201330, 30+.',
    'That turns your putt count into a putting stat. New table on Scores and on every card: makes and three-putts from each range, so a two-putt from forty feet stops looking like a two-putt from five.',
    'It also puts a number on the two things the plans are sliced by — holing the ones inside six feet, and leaving the long ones close. Distance control has been the open fault on feel alone; this is the first thing that can measure it on a green.' ] },
  { b:'v41', d:'2026-08-20', items:[
    'The notes you write on a hole now come back to you. Play that hole again and the note is on the hole card in the live logger, under your record for it.',
    'Scores has a What you wrote on the course section — every hole note you have written, newest first, tappable through to its round.',
    'A finding about a hole that keeps costing you now quotes what you wrote on it, and a round\u2019s blow-up list shows the note off each hole.' ] },
  { b:'v40', d:'2026-08-20', items:[
    'Home now ends with What\u2019s new — every change, newest first, with the day it was made. Tap any row to open what it changed.',
    'The gear wear counters moved to the Bag, where the clubs they describe are.' ] },
  { b:'v39', d:'2026-08-19', items:[
    'Rounds you log live now outrank everything else. Where your live cards can answer a question on their own they answer it alone, and the finding says "you logged this live".',
    'OB on the live logger — one chip on Fairway and on Green. It gets priced rather than counted: stroke and distance is two strokes every time, and there is now an OB column in the off-the-tee club table.',
    'A note on any hole, not just at the end of the round. One tap opens the box; it saves as you type.' ] },
  { b:'v38', d:'2026-08-14', items:[
    'Starting a live round no longer zooms the phone in and leaves it there.' ] },
  { b:'v37', d:'2026-08-14', items:[
    'The course cheat sheet describes the course rather than repeating the hole notes.' ] },
  { b:'v36', d:'2026-08-14', items:[
    'Pre-round cheat sheet, reachable from Home.',
    'The app checks for a new build every time you open it and refreshes itself.' ] },
];

const GROOVE_LIFE = 80;  // rounds until a wedge face is considered spent
const GRIP_LIFE = 40;    // rounds until regrip

// ---------- Seed: everything already known from Jack's Drive folder ----------
function seed(){
  return {
    v: 1,
    profile: { name:'Jack', handicap:8.5, height:`5'10"`, stroke:'SBST', miss:'Left (short putts)' },
    settings: { returnDeadline:'2026-10-15', deadlineEstimated:true, gripRounds:0 },
    clubs: [
      { id:'c1', name:'Scotty Phantom 7.5', cat:'putter', spec:'34" · jet neck · max toe flow',
        status:'gaming', flow:'toe', rounds:0,
        note:'Arc-suited head vs. your confirmed SBST stroke — flagged as the equipment half of the left miss. In return window.' },
      { id:'c2', name:'Scotty Newport 2', cat:'putter', spec:'Blade · toe hang',
        status:'backup', flow:'toe', rounds:0,
        note:'Also arc-suited. Historically putted poorly with it — the pattern fits.' },
      { id:'c3', name:'Vokey SM11 60°', cat:'wedge', loft:60, spec:'8° bounce · M grind',
        status:'ordered', rounds:0,
        note:'The creative wedge — opens wide for flops & splash. Changed from 10S: M grind is built for the open face.' },
      { id:'c4', name:'Vokey SM11 56°', cat:'wedge', loft:56, spec:'10° bounce · S grind',
        status:'ordered', rounds:0,
        note:'Workhorse — full & stock shots, standard bunkers. Changed from 8M for forgiveness on square deliveries.' },
      { id:'c5', name:'Vokey SM11 50°', cat:'wedge', loft:50, spec:'10° bounce · S grind',
        status:'gaming', rounds:0,
        note:'Full-swing gap wedge — already right for a shallow sweeper.' },
      { id:'c6', name:'Cobra King Tec irons', cat:'iron', spec:'PW 44° (anchors the wedge ladder)',
        status:'gaming', rounds:0, note:'Strong-lofted set. Confirm the PW stamp.' },
    ],
    pwLoft: 44,
    bagHistory: [
      { date:'2026-07', text:'56°: 8M → 10S — hit mostly full & square; forgiving grind fits the job.' },
      { date:'2026-07', text:'60°: 10S → 8M — the club you open up; M grind is built for it.' },
      { date:'2026', text:'Catalina Studio Style returned — funded the Phantom 7.5.' },
    ],
    actions: [
      { id:'a1', text:'Arc vs. straight — ANSWERED: overhead confirms SBST → zero-torque is the match', done:true, pri:false },
      { id:'a2', text:'Demo zero-torque putters at 34" (L.A.B. DF3 / Mezz.1 Max, Odyssey S2S, Spider ZT)', done:false, pri:true },
      { id:'a3', text:'Book a putter fitting inside the return window', done:false, pri:true },
      { id:'a4', text:'Confirm the exact return deadline', done:false, pri:true },
      { id:'a5', text:'Nose-drop eyeline test at 34"', done:false, pri:false },
      { id:'a6', text:'Aim check on a straight 6-footer', done:false, pri:false },
      { id:'a7', text:'Demo the SM11s: 56.10S feel · 60.08M splash', done:false, pri:false },
    ],
    sessions: [
      { date:'2026-07-17', setup:'3 strokes · ground-level close-up', finding:'Tempo ~1:1 · face closes · early lift. Contact centered ✓',
        detail: {
          metrics: [
            { k:'Tempo', v:'~1:1', s:'warn', n:'target 2:1' },
            { k:'Contact', v:'Centered', s:'good', n:'off the sweet spot' },
            { k:'Start line', v:'Up the track', s:'good', n:'aim solid' },
            { k:'Face', v:'Closes', s:'warn', n:'toe-over, varies rep-to-rep' },
            { k:'Lift', v:'Lifts early', s:'warn', n:'up & out after impact' },
          ],
          story:'The baseline. Three strokes on the indoor mat, filmed as a tight ground-level close-up of the clubhead. Contact was clean and centered on all three, and the ball started on a reasonable line — aim and strike were never the problem. The faults: a quick, short-backswing stroke; the head popping up right after impact; and the toe rotating over through impact — worst on stroke 2, calmer on stroke 3, which is what flagged it as timing-dependent.',
          limits:'Clubhead-only close-up: posture, eyeline, stance and true path could not be assessed from this angle.',
        } },
      { date:'2026-07-18', setup:'2 strokes · face-on / near-DTL', finding:'Path near-neutral · start line straight · early lift pronounced',
        detail: {
          metrics: [
            { k:'Path', v:'Near-neutral', s:'good', n:'not a big arc' },
            { k:'Face release', v:'Moderate', s:'mid', n:'less than the close-ups showed' },
            { k:'Lift', v:'Pronounced ✗', s:'warn', n:'clearest fault on film' },
            { k:'Start line', v:'On center', s:'good', n:'no left miss these reps' },
            { k:'Tempo', v:'Brisk', s:'warn', n:'still quick' },
          ],
          story:'Wider framing unlocked the path question — and the read was mild arc / nearly neutral, clearly not a big-arc stroke. The early lift became the headline: the head pops off the mat right after impact instead of chasing low, the most consistent fault across every stroke filmed to that point. Face rotation was present but moderate.',
          limits:'Shot from behind-and-slightly-above rather than pure ball-height down-the-line, so the arc read was "best available," not final — Session 3 settled it.',
        } },
      { date:'2026-07-18', setup:'9 clips · overhead + DTL', finding:'Path confirmed STRAIGHT (SBST) → zero-torque putter is the match',
        detail: {
          metrics: [
            { k:'Path', v:'STRAIGHT · SBST', s:'good', n:'overhead = gold standard' },
            { k:'Face at takeaway', v:'Square-ish', s:'good', n:'no arc rotation' },
            { k:'Start line', v:'Straight', s:'good', n:'good reps on the mat' },
          ],
          story:'The big one. The overhead angle — the gold standard for path — showed a clear straight-back-straight-through stroke across multiple Phantom 7.5 reps, superseding the earlier "mild arc" guess from angles that could not actually see path. Verdict: you are a zero-torque / face-balanced player, and both putters you own are arc-suited. The mismatch explains the recurring left miss: the putter wants to close the face and a straight stroke does not time that rotation.',
          limits:'Overhead cannot see vertical movement, so the lift question stayed open.',
        } },
    ],
    evolution: {
      updated: '2026-07-18',
      sessions: ['S1','S2','S3','S4','BL'],
      metrics: [
        { name:'Path', marks:['?','~','✓','✓','✓'], verdict:'SETTLED — straight (SBST), confirmed from overhead across 15+ clips and both putters.', s:'good' },
        { name:'Tempo / load', marks:['✗','✗','—','✓','✓'], verdict:'FIXED on film — backswing load grew ~60% (0.40s → 0.65s), ratio ≈2:1. Keep the One-Two drill.', s:'good' },
        { name:'Face at impact', marks:['✗','~','—','✓','?'], verdict:'Square on the newest film. Historically timing-dependent — zero-torque removes the timing requirement.', s:'mid' },
        { name:'Early lift', marks:['✗','✗','—','?','✗'], verdict:'THE OPEN FAULT — documented from 3 angles in the baseline. Needs a face-on clip to confirm the fix.', s:'warn' },
        { name:'Start line / aim', marks:['✓','✓','✓','✓','✓'], verdict:'A strength in every session ever filmed. Protect it: pick a putter you can aim with confidence.', s:'good' },
      ],
    },
    fiveFt: [],           // {date, results:[...20 of make/L/R/S/Lg]}
    stats: [],            // stat snapshots (GHIN etc), oldest first — see the `stats` feed type
    drillLog: [],         // {date, drill}
    tests: [],            // {date, putter, makes, note} — 10-ball demo tests
    // Launch-monitor sessions — the numeric twin of `sessions`. Its OWN array rather than
    // a flag on the film sessions, because the two sources have opposite blind spots: film
    // sees the body and cannot measure the ball, radar measures the ball and never sees his
    // posture. One array would have let a Trackman carry be quoted as filmed. See bayLog().
    bays: [],             // {date, venue, unit, ball, norm, spin, discipline, setup, finding, detail, _fid}
    // Trackman Combine results — a fixed protocol scored 0–100, so unlike everything else
    // the bay produces it is directly comparable against ITSELF over time. Same job as
    // `tests` on the putting side: a repeatable benchmark, not a session.
    combines: [],         // {id, date, venue, score, targets:[{yds, score, avgDist}], note}
    shortlist: [
      { name:'L.A.B. DF3', type:'Zero-torque · XL mallet', price:479, demoed:false },
      { name:'Odyssey Ai-One S2S Jailbird', type:'Zero-torque · high-MOI', price:399, demoed:false },
      { name:'L.A.B. Mezz.1 Max', type:'Zero-torque · max MOI', price:449, demoed:false },
      { name:'TaylorMade Spider ZT', type:'Zero-torque · trusted shape', price:449, demoed:false },
      { name:'Odyssey Ai-One S2S #7', type:'Zero-torque · fang', price:349, demoed:false },
      { name:'Scotty Phantom 7 DB', type:'Face-balanced · easy swap', price:449, demoed:false },
    ],
    courses: [
      { id:'x1', name:'Old Head', st:'Ireland', rating:null, pr:null, bucket:false, notes:'' },
      { id:'x2', name:'Waterville', st:'Ireland', rating:null, pr:null, bucket:false, notes:'' },
      { id:'x3', name:'Hogs Head', st:'Ireland', rating:null, pr:null, bucket:false, notes:'' },
      { id:'x5', name:'Metedeconk National', st:'NJ', rating:null, pr:null, bucket:false, notes:'' },
      { id:'x6', name:'Trump Links at Ferry Point', st:'NY', rating:null, pr:null, bucket:false, notes:'' },
      { id:'x4', name:'Sand Valley', st:'WI', rating:null, pr:null, bucket:true, notes:'Next up.' },
    ],
    rounds: [],           // {date, course, score, putts, troubles:[], note}
    mental: [],           // post-round debriefs — {id, date, round, focus, triggers:[], when:[], note, next}
    matrix: { 50:{h:null,t:null,f:null}, 56:{h:null,t:null,f:null}, 60:{h:null,t:null,f:null} },
    carries: [
      { club:'Driver', loft:'9°', carry:235 },
      { club:'Mini Driver', loft:'13.5°', carry:220 },
      { club:'2-iron (utility)', loft:'~17°', carry:205 },
      { club:'4-iron', loft:'21°', carry:190 },
      { club:'5-iron', loft:'23°', carry:180 },
      { club:'6-iron', loft:'26°', carry:170 },
      { club:'7-iron', loft:'29.5°', carry:158 },
      { club:'8-iron', loft:'34°', carry:146 },
      { club:'9-iron', loft:'39°', carry:134 },
      { club:'PW', loft:'44°', carry:122 },
      { club:'50° wedge', loft:'50°', carry:108 },
      { club:'56° wedge', loft:'56°', carry:95 },
      { club:'60° wedge', loft:'60°', carry:80 },
    ],
    carriesCalibrated: false,
    lessonsRead: [],
    drillDays: [],        // ISO dates a drill was marked done
    // WHICH drill was done, and what it scored. `drillDays` records only that SOMETHING
    // was practised that day, so it can keep a streak alive and nothing else — it cannot
    // say the tape test has never been run, or that the coin gate is climbing. Every drill
    // now carries a pass mark that produces a number, and a number with nowhere to go is
    // the one kind of evidence this app has always refused to lose. {id, date, v} — `v` is
    // the result as he typed it ("7/10", "18"), optional, because doing the drill is worth
    // recording even on a night he didn't count.
    drillLog: [],
    briefings: [],        // {id, course, date, focus, sections:[{t,b}]} — pushed by Claude pre-round
    // Published scorecards pushed by feed — {course, par:[], si:[], nine, src}. Ranks
    // below Jack's own cards and above the course-cards.js baseline. See holeLayout().
    layouts: [],
    // Lesson layer. `lessons.js` is the FROZEN BASELINE, exactly like seed() is for
    // everything else; these three carry the live edits so a lesson change has the same
    // append-only trail a plan change does. See lessons() below.
    lessonEdits: {},      // { lessonId: {…patched fields} } — from `lesson-update`
    lessonAdds: [],       // whole lessons pushed by feed — from `lesson-add`
    lessonHidden: [],     // ids retired — from `lesson-remove`
    // The kit on hand, which is what the drill bench filters by. Owning something is a
    // claim about the world, so this starts as ONLY what the record establishes — the bag,
    // the phone every filmed fault came off, the Miracle 201, the PUTTLAZR laser bought
    // Aug 13 2026, and a tee, which anybody carrying that bag has. Everything else waits
    // for a tap rather than being assumed.
    kit: ['putter','phone','laser','m201','coins'],
  };
}

// ---------- State ----------
let S;
function migrate(s){
  // Additive upgrades for states saved by older app versions.
  if(!s.feedApplied) s.feedApplied = [];
  if(!s.stats) s.stats = [];
  if(!s.faults) s.faults = [
    { tag:'early-lift', why:'fault #1 in your filmed stroke sessions' },
    { tag:'tempo', why:'your filmed tempo runs ~1:1 (target 2:1)' },
  ];
  if(!s.carries){ const fresh = seed(); s.carries = fresh.carries; s.carriesCalibrated = false; }
  if(!s.briefings) s.briefings = [];
  if(!s.layouts) s.layouts = [];             // scorecards pushed by feed — see holeLayout()
  if(!s.geo) s.geo = [];                     // course locations pushed by feed — see courseGeo()
  if(s.here === undefined) s.here = null;    // his last location fix — see fetchHere()
  if(!s.mental) s.mental = [];
  if(!s.lessonEdits) s.lessonEdits = {};
  if(!s.lessonAdds) s.lessonAdds = [];
  if(!s.lessonHidden) s.lessonHidden = [];
  if(!s.kit) s.kit = seed().kit;
  if(!s.drillLog) s.drillLog = [];   // per-drill practice record — see drillRuns()
  if(!s.bays) s.bays = [];           // launch-monitor sessions — see bayLog()
  if(!s.combines) s.combines = [];   // Trackman Combine scores — see combineCard()
  if(s.live === undefined) s.live = null;   // a round being logged hole-by-hole
  if(!s.planCalls) s.planCalls = {};         // his own club call on a plan's hole — see planCall()
  if(!s.updates) s.updates = [];            // the What's new log — see recordUpdate()
  if(s.updatesInit === undefined) s.updatesInit = false;
  if(s.settings.seenBuild === undefined) s.settings.seenBuild = null;
  if(!s.settings.seenUpdates) s.settings.seenUpdates = [];
  // ONE GRID PER DISCIPLINE (Sep 11 2026). There was a single `S.evolution` and it was
  // putting's, which is why the migration MOVES it rather than leaving it beside the new
  // store: two homes for one kind of record is how they drift, and the second one is always
  // the one nobody updates. `evoFor()` is the only reader from here on.
  if(!s.grids){ s.grids = { putting: s.evolution || seed().evolution }; delete s.evolution; }
  if(s.sessions.every(x => !x.detail)){
    const fresh = seed();
    // graft seed details onto matching pre-detail session rows
    s.sessions.forEach(row => {
      if(row.detail) return;
      const match = fresh.sessions.find(f => f.setup === row.setup);
      if(match) row.detail = match.detail;
    });
  }
  return s;
}
function load(){
  try { S = migrate(JSON.parse(localStorage.getItem(LS_KEY)) || seed()); }
  catch(e){ S = migrate(seed()); }
}
function save(){ localStorage.setItem(LS_KEY, JSON.stringify(S)); }

// ---------- Utils ----------
const $ = sel => document.querySelector(sel);
function esc(s){ return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// ---- Reading helpers: long-form coaching stays whole, but arrives in layers ----
// Bodies are authored with blank-line paragraph breaks; HTML would eat them.
function prose(t, cls){
  return String(t ?? '').split(/\n{2,}/).map(p => p.trim()).filter(Boolean)
    .map(p => `<p class="${cls || 'lesson-body'}">${esc(p)}</p>`).join('');
}
// Split off the opening sentence so it can stand as the summary line.
// lead + rest always reconstruct the whole text — nothing is dropped.
function splitLead(t){
  const s = String(t ?? '').trim();
  const re = /[.!?](?=\s|$)/g;
  let m;
  while((m = re.exec(s))){
    const end = m.index + 1;
    if(end < 40) continue;                                  // too short to stand alone
    const lead = s.slice(0, end);
    if(/(^|\s)[A-Z]\.$/.test(lead)) continue;               // initials, L.A.B., etc.
    if(/\b(vs|approx|Dr|Mr|Mrs|No|St|Jr|Sr|e\.g|i\.e)\.$/i.test(lead)) continue;
    return [lead, s.slice(end).trim()];
  }
  return [s, ''];
}
// One scannable line for a section: an authored `k`, else its opening sentence.
function gist(s){
  if(s.k) return s.k;
  const lead = splitLead(s.b)[0];
  return lead.length > 190 ? lead.slice(0, 170).replace(/\s+\S*$/, '') + '…' : lead;
}
// ----- A collapsible section (Aug 27 2026) -----
// One pattern for every foldable section in the app. It is a plain <details> carrying an
// ID, deliberately: render() restores any open <details id=…> across an in-place update.
// The shared section controls also remember page-level panels across navigation/reload;
// nested item disclosures continue to use the DOM restoration, not page-level defaults.
//
//   id    unique and STABLE — it is the key the reopen-after-rerender works off
//   label the section name, in the mono label voice (rendered uppercase by CSS)
//   meta  the right-hand line: a count, a date, a hint. Optional.
//   body  the section's HTML
//   open  default state (true unless you have a reason)
//   cls   extra classes — `oncard` for the cream-on-green variant
// The one screen that gets NO folds is the live logger: it already hides what cannot exist
// yet, and two disclosure systems on the strictest screen in the app is one too many.
function fold(id, label, meta, body, open = true, cls = ''){
  return `<details class="fold ${cls}" id="${esc(id)}"${open ? ' open' : ''}>
    <summary><span class="foldl">${esc(label)}</span>${
      meta ? `<span class="foldm">${esc(meta)}</span>` : '<span class="foldm"></span>'}</summary>
    <div class="foldb">${body}</div>
  </details>`;
}
// The 4px rail down the left of a card carrying a finding, in the finding's own evidence
// tier. Pair it with evTag() for the chip — same five tiers, one vocabulary.
const rail = ev => ev ? ` tierrail t-${ev}` : '';

// Lead sentence up front, the rest one tap away.
function expandable(t, cls){
  const [lead, rest] = splitLead(t);
  const c = cls || 'sm';
  return rest ? `<p class="${c}">${esc(lead)}</p>
    <details class="more"><summary>Read the rest</summary>${prose(rest, c)}</details>`
    : `<p class="${c}">${esc(lead)}</p>`;
}
// A fault's `why` opens with its own status word — the feed writes CLOSED or DOWNGRADED as
// the first token when one is settled. Deriving status from that keeps ONE source of truth,
// so a fault closing in the feed drops off the diagnosis card and out of Coach's to-do list
// on its own. The old hardcoded diagnosis card is exactly what this replaces.
const faultState = f => /^\s*CLOSED\b/i.test(f.why || '') ? 'closed'
  : /^\s*DOWNGRADED\b/i.test(f.why || '') ? 'downgraded' : 'open';
const faultLabel = t => String(t).replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
// Faults are per-discipline. Everything logged before Aug 13 was putting, so an entry
// without a `discipline` is putting — that keeps the six existing faults where they are.
const faultDisc = f => f.discipline || 'putting';
const faultsFor = disc => S.faults.filter(f => faultDisc(f) === disc);
// The line that keeps a lab and the drill bench honest with each other. A fault is a thing
// to FIX, so the diagnosis has to be able to say what fixes it — but drills have exactly one
// home, so this is a pointer to the bench filtered to that fault, never a drill rendered
// here. When the answer is nothing it says so out loud: an untrained open fault is a real
// gap in the library, and a silent one is how a diagnosis goes on being restated for weeks
// with no work attached. Same principle as the evolution grid's row of question marks —
// naming what is missing is the most useful thing the page can do.
function faultDrillRow(tag){
  const ds = drillsForTag(tag);
  if(!ds.length) return `<p class="sm faint" style="margin-top:6px">No drill trains this yet —
    it is a diagnosis without a fix, which is worth saying out loud.</p>`;
  const due = ds.filter(d => d.due).length;
  return `<div class="linkrow" data-action="drills-for" data-tag="${esc(tag)}">
    <span class="sm"><b>${ds.length} drill${ds.length === 1 ? '' : 's'} train${ds.length === 1 ? 's' : ''} this</b>${
      due ? ` · <b class="warn">${due} due</b>` : ' · all run recently'}</span><span class="arr">→</span></div>`;
}
// The shared diagnosis card, used by every lab: open faults with their detail, settled
// ones collapsed to a line. One renderer so a new lab gets a real diagnosis for free.
// One row per open fault, each with its own evidence rail — see faultRows() below, which
// is the renderer both this and the labs hub draw, so a fault can never be presented two
// different ways on two screens. `emptyMsg` is the lab's own words for a genuinely empty
// list; it is a FALLBACK for a lab with no faults at all, never copy to lead with.
function diagnosisCard(disc, emptyMsg){
  const all = faultsFor(disc);
  const open = all.filter(f => faultState(f) === 'open').length;
  return `<div class="card">
    <h2>The diagnosis</h2>
    ${all.length ? faultRows(disc)
      : `<p class="sm">${esc(emptyMsg || 'Nothing measured yet for this part of the game.')}</p>`}
    ${open ? `<p class="sm faint" style="margin-top:8px">Tap a tier badge to see what the fault
      was read off — and what that source cannot tell you.</p>` : ''}
  </div>`;
}
function readMins(b){
  const w = (b.sections || []).reduce((n, s) => n + String(s.b || '').split(/\s+/).length, 0);
  return Math.max(1, Math.round(w / 220));
}
// The local calendar day, never the UTC one. toISOString() is UTC, so east of Greenwich
// this said tomorrow from 8pm Eastern onwards (7pm in winter) — which is prime time for
// this app: a round finished at 8.30 on a Sunday evening saved itself as Monday, a drill
// logged at nine went on the wrong day of the streak, and What's landed stopped saying
// "today" hours before the day was over. Golf happens in the evening; the clock has to
// agree with the player, not with the server.
function isoDay(d){
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function today(){ return isoDay(new Date()); }
function fmtDate(iso){
  if(!iso) return '—';
  const d = new Date(iso + (iso.length===10 ? 'T12:00:00' : ''));
  return isNaN(d) ? iso : d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
}
function daysLeft(iso){
  if(!iso) return null;
  return Math.ceil((new Date(iso+'T23:59:59') - new Date()) / 86400000);
}
function toast(msg){
  let t = $('.toast');
  if(!t){ t = document.createElement('div'); t.className='toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove('show'), 1800);
}
function uid(){ return 'i' + Math.random().toString(36).slice(2,9); }
function spark(vals, h=34, color='currentColor'){
  if(vals.length < 2) return '<div class="sub">needs 2+ entries</div>';
  const w = 120, mn = Math.min(...vals), mx = Math.max(...vals);
  const pts = vals.map((v,i) =>
    `${(i/(vals.length-1)*w).toFixed(1)},${(h-3-(mx===mn ? h/2 : (v-mn)/(mx-mn)*(h-6))).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="height:${h}px">
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5"
      stroke-linecap="round" stroke-linejoin="round" opacity=".9"/></svg>`;
}
// Weather → "plays like": cold air shortens carry ≈1% per 10°F below 70.
function playsFactor(){
  const wx = S.weather;
  if(!wx || Date.now() - wx.ts > 3*3600*1000) return null;
  return 1 + (wx.t - 70) * 0.001;
}
const WX_ICON = c => c===0?'☀️':c<=3?'⛅️':c<=48?'🌫':c<=67?'🌦':c<=77?'🌨':c<=82?'🌧':'⛈';

// ---------- Derived ----------
function latestFiveFt(){ return S.fiveFt.length ? S.fiveFt[S.fiveFt.length-1] : null; }
function fiveFtScore(entry){
  const filled = entry.results.filter(r => r);
  return { makes: filled.filter(r => r==='make').length, total: filled.length };
}
function missCounts(){
  const c = {L:0,R:0,S:0,Lg:0};
  S.fiveFt.forEach(e => e.results.forEach(r => { if(c[r]!==undefined) c[r]++; }));
  return c;
}
function struggles(){
  // Struggle tags from the last 3 rounds + standing stroke faults
  const tags = new Map(); // tag -> reason
  // `troubles` is defaulted on every write path, but an imported backup or a hand-built
  // round can arrive without it — and this renders on Home, so an undefined here is a
  // white screen on app open.
  realRounds().slice(-3).forEach(r => (r.troubles || []).forEach(t =>
    tags.set(t, `logged at ${r.course || 'your round'} on ${fmtDate(r.date)}`)));
  const mc = missCounts();
  if (mc.L > mc.R) tags.set('short-putts', `${mc.L} left misses in your 5-ft logs`);
  // OPEN faults only. A fault whose `why` opens with CLOSED already drops off the lab's
  // diagnosis card and out of Coach's to-do list, so letting it go on matching lessons was
  // the one place a settled fault could still ask for work — and it showed: the drill bench
  // opened flagging a tempo drill FOR YOU underneath the words "CLOSED Jul 30 ✓".
  S.faults.filter(f => faultState(f) === 'open').forEach(f => tags.set(f.tag, f.why));
  return tags;
}
// The live lesson list: the frozen `lessons.js` baseline with every feed edit applied on
// top. Nothing reads LESSONS directly — a lesson change has to leave the same append-only
// trail a plan change does, or a stale lesson can sit on the phone unnoticed (which is
// exactly how a returned putter stayed named in the Equipment shelf for three weeks).
function lessons(){
  const base = typeof LESSONS !== 'undefined' ? LESSONS : [];
  // Concat BEFORE patching: a feed-added lesson has to be patchable too, and it is the
  // common case from here on, since every new lesson arrives through the feed.
  return base.concat(S.lessonAdds || [])
    .map(l => S.lessonEdits[l.id] ? { ...l, ...S.lessonEdits[l.id] } : l)
    .filter(l => !(S.lessonHidden || []).includes(l.id));
}
function pickedLessons(){
  const tags = struggles();
  return lessons()
    .map(l => {
      const hit = l.tags.find(t => tags.has(t));
      return hit ? { l, why: tags.get(hit) } : null;
    })
    .filter(Boolean)
    .sort((a,b) => (S.lessonsRead.includes(a.l.id)?1:0) - (S.lessonsRead.includes(b.l.id)?1:0))
    .slice(0,2);
}
function shelfCounts(){
  const tags = struggles();
  const by = {};
  lessons().forEach(l => {
    by[l.shelf] = by[l.shelf] || { n:0, forYou:0 };
    by[l.shelf].n++;
    if (l.tags.some(t => tags.has(t)) && !S.lessonsRead.includes(l.id)) by[l.shelf].forYou++;
  });
  return by;
}

// ----- The drill bench -----
// "What can I do right now" is a different question from "what should I learn", and the
// library only answers the second one. Every lesson already carries a `drill`, so the bench
// is the same content asked the other way round — sorted by the KIT in the house and the
// PLACE he's standing, because those are what actually decide whether a drill happens.
//
// Two rules this is built on. A drill needing kit he hasn't marked is never hidden: it
// drops to the bottom with the missing item named, since a silently shortened list reads as
// "that's everything" — the same failure the round-prep rules warn about. And kit is his to
// declare, never inferred: reading a lesson about a yardstick is not evidence he owns one.
const KIT = [
  { k:'putter', lab:'Putter + carpet',  n:'Six feet of floor is a putting lab' },
  { k:'airbreak', lab:'AirBreak putting mat', n:'PuttOut AirBreak · pumps put break and slope under 8 ft of mat · Aug 24 2026' },
  { k:'phone',  lab:'Phone + a prop',   n:'Every fault in this app came off it' },
  { k:'laser',  lab:'PUTTLAZR laser',   n:'Shaft-clamp aim laser · bought Aug 13 2026' },
  { k:'m201',   lab:'Miracle 201',      n:'The swing trainer that clicks' },
  { k:'coins',  lab:'Coins or tees',    n:'Gates and targets, on any surface' },
  { k:'ruler',  lab:'Metal yardstick',  n:'The $3 start-line machine' },
  { k:'metro',  lab:'Metronome app',    n:'Free — the tempo checks need it' },
  { k:'powder', lab:'Foot powder or impact tape', n:'The tape test needs it' },
  { k:'mirror', lab:'Putting mirror',   n:'Eye line and shoulders' },
  { k:'sticks', lab:'Alignment sticks', n:'' },
];
const KIT_LAB = Object.fromEntries(KIT.map(g => [g.k, g.lab]));
const PLACES = { home:'At home', green:'Practice green', range:'Range',
                 bunker:'Practice bunker', course:'On the course' };

// Where each baseline drill happens and what it needs. This lives in app.js rather than in
// lessons.js because it is presentation metadata, not lesson content — and lessons.js is a
// frozen baseline. A lesson arriving through the feed can carry its own `where` / `kit`
// instead, which is the route every new lesson takes from here on. An id in neither place
// is fine: it reads as "anywhere, nothing needed" and shows under every filter, so a new
// lesson can never fall off this page for want of a table entry.
const DRILL_KIT = {
  p1:{ where:'green' }, p2:{ where:'home', kit:['putter','metro'] },
  p3:{ where:'home', kit:['putter','coins'] }, p4:{ where:'green', kit:['putter'] },
  p5:{ where:'green', kit:['putter'] },
  h1:{ where:'home', kit:['putter','coins'] }, h2:{ where:'home', kit:['putter','ruler'] },
  h3:{ where:'home', kit:['putter'] }, h4:{ where:'home', kit:['putter','phone'] },
  h5:{ where:'home', kit:['putter','metro'] }, h6:{ where:'home', kit:['putter'] },
  h7:{ where:'home', kit:['putter','coins'] }, h8:{ where:'home', kit:['putter','coins'] },
  h9:{ where:'home', kit:['putter'] },
  sw1:{ where:'home', kit:['m201'] }, sw2:{ where:'home', kit:['m201'] },
  sw3:{ where:'home', kit:['m201'] }, sw4:{ where:'home', kit:['m201'] },
  sw5:{ where:'home', kit:['m201'] }, sw6:{ where:'home', kit:['m201','phone'] },
  sw7:{ where:'home', kit:['m201'] },
  g1:{ where:'green' }, g2:{ where:'green' }, g3:{ where:'course' },
  g4:{ where:'green' }, g5:{ where:'green' },
  w1:{ where:'range' }, w2:{ where:'range' }, w3:{ where:'green' }, w4:{ where:'green' },
  c1:{ where:'course' }, c2:{ where:'course' }, c3:{ where:'course' }, c4:{ where:'course' },
  m1:{ where:'range' }, m2:{ where:'course' }, m3:{ where:'green' },
  b1:{ where:'bunker' }, b2:{ where:'bunker' }, b3:{ where:'bunker' },
  e1:{ where:'green' }, e2:{ where:'home' }, e3:{ where:'home' }, e4:{ where:'course' },
};
const haveKit = k => (S.kit || []).includes(k);

// ----- The practice record -----
// What was actually DONE, per drill. The streak answers "did I practise on Tuesday"; this
// answers "when did I last run the tape test, and is the coin gate climbing" — which is the
// question the pass marks were written for. Results are stored as typed, because a drill
// scores in whatever unit it scores in (7/10, 18, a streak length); `drillNum()` pulls the
// leading number out for a trend and gives up quietly when there isn't one, rather than
// forcing every drill onto one scale.
const drillRuns = id => (S.drillLog || []).filter(r => r.id === id);
const lastRun = id => { const r = drillRuns(id); return r.length ? r[r.length - 1] : null; };
const drillNum = v => { const m = /-?\d+(\.\d+)?/.exec(String(v || '')); return m ? +m[0] : null; };
const daysSince = iso => iso == null ? null
  : Math.max(0, Math.round((new Date(today() + 'T12:00:00') - new Date(iso + 'T12:00:00')) / 86400000));
// A drill run inside this window counts as current work, so it stops crowding the
// shortlist while the ones going stale move up. Ten days is a fortnight with a bad week in
// it — long enough that a drill done properly isn't nagging by the weekend, short enough
// that nothing sits at the top of the page for a month unattended.
const STALE_DAYS = 10;

function drillList(){
  const tags = struggles();
  // A struggle tag arrives from one of two places and they are not equal evidence: a
  // standing FAULT was measured off film, while a round tag is a trouble chip he tapped
  // after playing. Both are worth surfacing; the filmed one goes first.
  const faultTags = new Set(S.faults.filter(f => faultState(f) === 'open').map(f => f.tag));
  return lessons().filter(l => l.drill).map(l => {
    const m = DRILL_KIT[l.id] || {};
    const kit = l.kit || m.kit || [];
    const hit = l.tags.find(t => tags.has(t));
    const runs = drillRuns(l.id), last = runs.length ? runs[runs.length - 1] : null;
    const since = last ? daysSince(last.date) : null;
    return { l, kit, where: l.where || m.where || null,
             missing: kit.filter(k => !haveKit(k)),
             tag: hit || null,
             why: hit ? tags.get(hit) : null, filmed: hit ? faultTags.has(hit) : false,
             runs, last, since,
             // DUE, not unread. Reading a lesson is not doing its drill, and keying this off
             // `lessonsRead` meant tapping "why this drill exists" quietly dropped the drill
             // off the shortlist — the one tap the page invites you to make.
             due: !last || since >= STALE_DAYS };
  });
}
// Which drills train a given fault. The labs diagnose and Coach trains, so this is the
// join between them: a lab names its open faults, and this says what the bench has for
// each one — including, honestly, when the answer is nothing.
const drillsForTag = tag => drillList().filter(d => d.l.tags.includes(tag));
// ----- Drill diagrams -----
// A drill is instructions, and instructions about where to stand, what goes on the ground
// and which way the club travels are read off a picture in a second and out of a paragraph
// in thirty. `viz` is a tiny scene — a list of primitives on a 100-wide grid, top-down or
// side-on — authored per drill IN THE FEED, so a diagram arrives by the same append-only
// route a lesson body does and needs no app release. Colours are theme variables, so night
// mode needs no second drawing, and arrowheads are computed as polygons rather than SVG
// markers because marker ids would collide across the dozen diagrams on the bench.
const VIZ_C = { i:'var(--ink)', g:'var(--gtext)', b:'var(--btext)', f:'var(--faint)', s:'var(--soft)' };
const vizC = k => VIZ_C[k] || VIZ_C.i;
function vizHead(x1, y1, x2, y2, c, L, W){
  L = L || 2.9; W = W || 1.7;
  const dx = x2 - x1, dy = y2 - y1, m = Math.hypot(dx, dy) || 1;
  const ux = dx/m, uy = dy/m, bx = x2 - ux*L, by = y2 - uy*L, px = -uy*W, py = ux*W;
  return `<polygon points="${x2},${y2} ${bx+px},${by+py} ${bx-px},${by-py}" fill="${c}"/>`;
}
function drillViz(v){
  if(!v || !Array.isArray(v.parts) || !v.parts.length) return '';
  const H = +v.h || 62;
  const out = v.parts.map(p => {
    const c = vizC(p.c), w = p.w || 0.7, dash = p.d ? ' stroke-dasharray="2.2 1.8"' : '';
    switch(p.k){
      case 'band':
        return `<rect x="0" y="${p.y}" width="100" height="${p.h}" fill="${c}" opacity=".12"/>`
             + `<line x1="0" y1="${p.y}" x2="100" y2="${p.y}" stroke="${c}" stroke-width=".6"/>`;
      case 'box':
        return `<rect x="${p.x}" y="${p.y}" width="${p.bw}" height="${p.bh}" rx="${p.r || 1}"`
             + ` fill="${p.f ? vizC(p.f) : 'none'}" fill-opacity="${p.f ? (p.o || .12) : 0}"`
             + ` stroke="${c}" stroke-width="${w}"${dash}/>`;
      case 'line':
        return `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="${c}"`
             + ` stroke-width="${w}"${dash} stroke-linecap="round"/>`;
      case 'club':
        return `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="${c}"`
             + ` stroke-width="${p.w || 1.5}" stroke-linecap="round"/>`;
      case 'arrow':
        return `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="${c}"`
             + ` stroke-width="${w}"${dash} stroke-linecap="round"/>` + vizHead(p.x1, p.y1, p.x2, p.y2, c);
      case 'curve':
        return `<path d="M${p.x1} ${p.y1} Q${p.cx} ${p.cy} ${p.x2} ${p.y2}" fill="none" stroke="${c}"`
             + ` stroke-width="${w}"${dash} stroke-linecap="round"/>` + vizHead(p.cx, p.cy, p.x2, p.y2, c);
      case 'ball':
        return `<circle cx="${p.x}" cy="${p.y}" r="${p.r || 1.9}" fill="var(--card)"`
             + ` stroke="${vizC('i')}" stroke-width=".6"/>`;
      case 'dot':   return `<circle cx="${p.x}" cy="${p.y}" r="${p.r || 1.2}" fill="${c}"/>`;
      case 'hole':  return `<circle cx="${p.x}" cy="${p.y}" r="${p.r || 2.1}" fill="${c}"/>`;
      case 'ring':
        return `<circle cx="${p.x}" cy="${p.y}" r="${p.r || 6}" fill="none" stroke="${c}"`
             + ` stroke-width=".6" stroke-dasharray="1.8 1.6"/>`;
      case 'obj':   // a headcover, a bottle, a range marker — something in the way
        return `<rect x="${p.x - 2.6}" y="${p.y - 1.6}" width="5.2" height="3.2" rx="1.5"`
             + ` fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width=".6"/>`;
      case 'cam':
        return `<rect x="${p.x - 3.2}" y="${p.y - 2.2}" width="6.4" height="4.4" rx="1"`
             + ` fill="${c}" fill-opacity=".16" stroke="${c}" stroke-width=".7"/>`
             + `<circle cx="${p.x}" cy="${p.y}" r="1.2" fill="none" stroke="${c}" stroke-width=".7"/>`;
      case 'flag':
        return `<line x1="${p.x}" y1="${p.y}" x2="${p.x}" y2="${p.y - 8}" stroke="${c}" stroke-width=".7"/>`
             + `<polygon points="${p.x},${p.y-8} ${p.x+5},${p.y-6.3} ${p.x},${p.y-4.6}" fill="${c}"/>`;
      case 'text':
        return `<text x="${p.x}" y="${p.y}" font-size="${p.sz || 3.1}" font-weight="${p.bold ? 800 : 600}"`
             + ` text-anchor="${p.a || 'middle'}" fill="${c}"`
             + ` letter-spacing="${p.ls || .05}">${esc(p.t)}</text>`;
      default: return '';
    }
  }).join('');
  return `<figure class="dviz"><svg viewBox="0 0 100 ${H}" role="img" aria-label="${esc(v.cap || 'Drill setup')}">`
       + `${out}</svg>${v.cap ? `<figcaption>${esc(v.cap)}</figcaption>` : ''}</figure>`;
}
// A drill renders the same way on the bench and inside its lesson. `steps` is the
// instruction; `drill` is the one-line setup above it. A lesson with no `steps` is a
// baseline one whose whole drill is the paragraph, so it still renders as prose — the two
// shapes coexist rather than one needing a migration.
function drillBody(l){
  const steps = (Array.isArray(l.steps) ? l.steps : []).filter(Boolean);
  return `${steps.length ? `<p class="dlead">${esc(l.drill)}</p>` : prose(l.drill, 'lesson-body')}
    ${drillViz(l.viz)}
    ${steps.length ? `<ol class="dsteps">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
    ${l.score ? `<p class="dscore"><b>Pass mark</b> ${esc(l.score)}</p>` : ''}`;
}

// ----- The playable club list -----
// This comes from the CARRY LADDER, not S.clubs: the bag holds the irons as a single
// "KING TEC 4–PW" entry, so it can't name the club that actually hit a shot. The ladder
// is the real 13-club list and is already ordered longest to shortest. A hole stores the
// key, never the label, so renaming a ladder row can't orphan old cards — an unknown key
// falls back to printing itself.
// One slugger, used for club keys and for the DOM ids that let a <details> survive a
// rerender(). Brackets and the degree sign go first so "Cobra KING TEC (16.5°)" and
// "Start line / aim" both come out as something stable and readable.
function slug(name){
  return String(name).toLowerCase().replace(/\(.*?\)/g, '').replace(/°/g, '')
    .trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
const clubKey = slug;
function clubAbbr(name){
  const n = String(name || '');
  if(/mini/i.test(n)) return 'Mini';
  if(/driver/i.test(n)) return 'Dr';
  const hybrid = n.match(/\b(\d+)\s*-?\s*(?:hybrid|h)\b/i);
  if(hybrid) return hybrid[1] + 'H';
  const iron = n.match(/(\d+)\s*-?\s*iron/i);
  if(iron) return iron[1] + 'i';
  const wedge = n.match(/(\d{2})\s*°?\s*wedge/i);
  if(wedge) return wedge[1] + '°';
  const wood = n.match(/(\d+)\s*wood/i);
  if(wood) return wood[1] + 'W';        // "5 wood" wraps in a chip; "5W" is what he'd write
  if(/^pw/i.test(n)) return 'PW';
  return n.length > 6 ? n.slice(0, 6) : n;
}
function orderedCarries(){
  // Sort a copy: edit/offer controls retain their original state indices.
  const distance = c => c.carry != null && c.carry !== '' && Number.isFinite(Number(c.carry)) ? Number(c.carry) : -Infinity;
  return S.carries.slice().sort((a,b) => distance(b) - distance(a));
}
function bagClubs(){
  return orderedCarries().map(c => ({ key:clubKey(c.club), name:c.club, abbr:clubAbbr(c.club),
    wedge: /wedge/i.test(c.club) }));
}
function clubBy(key){ return bagClubs().find(c => c.key === key) || null; }
// A club that has left the ladder still has to render on every old card it hit a shot on,
// so an unknown key gets turned back into something readable rather than printing a slug.
function clubFallback(key){
  return String(key || '').replace(/-/g, ' ')
    .replace(/\b(\d+)\s*(wedge)\b/i, '$1°')
    .replace(/\b(pw|sw|lw)\b/i, m => m.toUpperCase())
    .replace(/\b[a-z]/g, c => c.toUpperCase());
}
function clubName(key){ const c = clubBy(key); return c ? c.name : clubFallback(key); }
function clubTag(key){
  const raw = String(key || '');
  const phase =
    /·\s*before cue/i.test(raw) ? ' · before' :
    /·\s*club first/i.test(raw) ? ' · cue' :
    /after slot/i.test(raw) ? ' · slot' :
    /before slot/i.test(raw) ? ' · pre' :
    /· open/i.test(raw) ? ' · open' :
    /· window/i.test(raw) ? ' · run' :
    /· rest/i.test(raw) ? ' · rest' : '';
  const base = raw.replace(/\s*·\s*.*/i, '').trim() || raw;
  const c = clubBy(base) || clubBy(raw);
  const abbr = c ? c.abbr : clubAbbr(clubFallback(base));
  return abbr + (/\[KING Forged\]/i.test(raw)?' Forged':'') + phase;
}

const oneDecimal = v => Math.round(v * 10) / 10;
function groovePct(club){ return Math.max(0, Math.round(100 - (club.rounds||0)/GROOVE_LIFE*100)); }
function weekStreak(){
  // Mon..Sun of current week
  const now = new Date(); const dow = (now.getDay()+6)%7;
  const mon = new Date(now); mon.setDate(now.getDate()-dow);
  return ['M','T','W','T','F','S','S'].map((lab,i) => {
    const d = new Date(mon); d.setDate(mon.getDate()+i);
    return { lab, hit: S.drillDays.includes(isoDay(d)) };
  });
}

// ---------- Renderers ----------
const TITLES = {
  home:['Overview','Your game, connected.'],
  bag:['My Bag','Every club, every spec, and the story of every change.'],
  swing:['Swing Lab','Driver to wedge — film, plans, and speed work.'],
  practicelab:['Practice Lab','Swing and gear experiments, batch by batch.'],
  positions:['Swing Positions','Where the body goes, address to finish.'],
  game:['Progress','Every session. Every club. Your next breakthrough.'],
  shortgame:['Short Game','Around the green — where the strokes hide.'],
  putting:['Putting Lab','Stroke, pace, and the short ones.'],
  mental:['Mental Game','Staying locked in for eighteen — decided off the course.'],
  coach:['Coach','Lessons that follow your game — not generic tips.'],
  drills:['Drills','What you can actually do — with the kit you own.'],
  rounds:['Rounds','Your cards, the plans behind them, and the courses.'],
  courseprep:['Course Prep','Your courses · your bag, your targets, your plan.'],
  links:['Links','Play your courses with your own bag.'],
  decisions:['Decisions','Equipment calls made with data, not vibes.'],
  data:['Data & Backup','Your data lives on this device — export it anywhere.'],
  session:['Film Breakdown','Frame-by-frame findings from this session.'],
  clubhistory:['Club history','Every recorded range day, one club at a time.'],
  putterhistory:['Putter history','Every film session, grid column, test and bag change for one putter.'],
  bay:['Bay Session','Every number the launch monitor produced.'],
  sessions:['Activity','Every range day, round and film session.'],
  briefing:['Round Prep','Course knowledge, tuned to your game.'],
  shelf:['Coach','One shelf of the library.'],
  lesson:['Coach','One lesson, and the drill that trains it.'],
  round:['Round Detail','One card, hole by hole, and what it cost you.'],
  live:['Live Round','Tap it in as you play — it scores itself.'],
  landed:['What’s landed','Every change to your app, newest first.'],
  numbers:['Numbers','Every figure this app will quote, sourced and explained.'],
  timeline:['Evidence','Rounds, bay, film and feed — newest first.'],
};

// ----- Findability (v116) -----
// Numbers that cannot be found, sourced, or explained are just decoration. This pass
// adds one vocabulary of provenance chips, a glossary keyed by metric id, a Numbers
// Index built from a single catalog, Today search over that same catalog plus nav
// targets, and an Evidence timeline that stitches rounds / bay / film / feed rather
// than inventing events. Today itself is five decision blocks. See CLAUDE.md.
const PROV = {
  'on-course': { lab:'ON-COURSE', cls:'p-live', title:'Logged live round / GHIN-style course facts' },
  bay:         { lab:'BAY',       cls:'p-bay',  title:'Launch-monitor / Map My Bag session — unmarked balls, indoor air' },
  sim:         { lab:'SIM',       cls:'p-bay',  title:'Simulator round — separate from outdoor scoring and handicap' },
  trackman:    { lab:'TRACKMAN',  cls:'p-tm',   title:'Combine or an explicit Trackman field. Consistency is not SD.' },
  measured:    { lab:'MEASURED',  cls:'p-meas', title:'An explicit measurement — hosel stamp, film metric, scored test' },
  estimated:   { lab:'ESTIMATED', cls:'p-est',  title:'A guess, a tilde loft, an unverified carry' },
  offer:       { lab:'OFFER',     cls:'p-off',  title:'A meas.carry parked beside the live ladder, not yet accepted' },
  fed:         { lab:'FED',       cls:'p-fed',  title:'Came from a coach-feed.json apply' },
  self:        { lab:'SELF',      cls:'p-self', title:'Mental debrief / Jack-reported' },
};
function provBadge(kind){
  const p = PROV[kind];
  if(!p) return '';
  return `<span class="prov ${p.cls}" title="${esc(p.title)}">${esc(p.lab)}</span>`;
}
function meaningBtn(metric){
  if(!MEANING[metric]) return '';
  return `<button type="button" class="meanbtn" data-action="meaning" data-metric="${esc(metric)}"
    aria-label="What ${esc(MEANING[metric].title)} means" title="What this means">ⓘ</button>`;
}
function provOfCarry(row){
  if(!row) return 'estimated';
  const m = row.meas;
  if(m && m.carry != null && row.carry != null && m.carry !== row.carry) return 'offer';
  if(m){
    const src = String(m.src || m.unit || '').toLowerCase();
    if(/trackman|\btm\b|combine/.test(src)) return 'trackman';
    return 'bay';
  }
  if(row.carry == null) return '';
  return S.carriesCalibrated ? 'on-course' : 'estimated';
}
function provOfProfile(){
  return 'on-course';
}
function openMeaning(metric, extra){
  const m = MEANING[metric];
  if(!m){ toast('No note on file for that number'); return; }
  let v = document.getElementById('sheetveil');
  if(!v){
    v = document.createElement('div');
    v.className = 'sheetveil'; v.id = 'sheetveil';
    v.addEventListener('click', e => { if(e.target === v) closeCheat(); });
    document.body.appendChild(v);
  }
  const deep = extra && extra.view === 'bay' && extra.i != null && extra.i !== ''
    ? `<div class="linkrow" style="border-bottom:none;margin-top:10px" data-action="open-bay" data-i="${esc(String(extra.i))}">
        <span><b>Open in app</b><br><span class="sm">The page that owns this number</span></span><span class="arr">→</span></div>`
    : extra && extra.view
    ? `<div class="linkrow" style="border-bottom:none;margin-top:10px" data-action="go" data-view="${esc(extra.view)}"${
        extra.seg ? ` data-seg="${esc(extra.seg)}"` : ''}${
        extra.id ? ` data-id="${esc(extra.id)}"` : ''}>
        <span><b>Open in app</b><br><span class="sm">The page that owns this number</span></span><span class="arr">→</span></div>`
    : '';
  const chip = extra && extra.prov ? provBadge(extra.prov) : '';
  v.innerHTML = `<div class="sheet card meansheet">
    <div class="sheethead"><h2>${esc(m.title)}</h2>
      <button class="btn ghost tiny" data-action="cheat-close">Close</button></div>
    <div class="meanmeta">${chip}${extra && extra.value != null && extra.value !== ''
      ? `<span class="meanval">${esc(String(extra.value))}${extra.unit ? ` ${esc(extra.unit)}` : ''}</span>` : ''}</div>
    <p class="sm"><b>What it is.</b> ${esc(m.what)}</p>
    <p class="sm"><b>Why it matters for you.</b> ${esc(m.why)}</p>
    <p class="sm"><b>When not to trust it.</b> ${esc(m.caution)}</p>
    ${deep}
  </div>`;
  const s = v.querySelector('.sheet');
  if(s) s.scrollTop = 0;
}

const MEANING = {
  handicap: {
    title:'Handicap',
    what:'The index you report — GHIN-style, pushed onto the profile like every other number Today quotes.',
    why:'It is the number the front page used to get stuck on, and the one a round has to be able to move. The small estimate under it is this app’s own reading of your rated cards.',
    caution:'It is HIS number, relayed. An estimate off three rated rounds is not a GHIN, and a sim card never reaches it.'
  },
  carry: {
    title:'Playing carry',
    what:'The yardage the live logger offers off the tee and into the green. The ladder IS the roster.',
    why:'Club choice on a hole is this number, not a radar printout. A gap of 15+ is a hole in the bag; 5 or less is two clubs fighting.',
    caution:'Until you calibrate, every row is a starting point. A measured bay figure sitting beside it is an offer, not a correction, until you tap Use.'
  },
  'meas.carry': {
    title:'Bay carry (offer)',
    what:'A launch-monitor carry parked on the row as meas.carry — shown beside your live number until you accept it.',
    why:'So a radar session can arrive without silently rewriting the number you play off. You take it with a tap.',
    caution:'Indoor, off a mat, often an unmarked ball, and the carry is a flight MODEL from measured launch — not a ball anyone watched land. Bay numbers are not handicap authority.'
  },
  cons: {
    title:'Trackman Consistency',
    what:'Trackman’s own Consistency field from Map My Bag. It is a named product figure, not a statistic we derived.',
    why:'It is the only spread number the screen actually printed. The swing lab turns it into a spread index (cons / carry) so clubs can be compared.',
    caution:'Consistency is NOT standard deviation and must never be labelled ± or SD. A separate sd field, when present, is the actual standard-deviation row.'
  },
  sd: {
    title:'Standard deviation',
    what:'The actual standard-deviation of a measured sample, in yards, when the session produced one.',
    why:'It is the statistical spread of THAT sample — useful next to n= so you can see how many shots the figure rests on.',
    caution:'Do not read it as Trackman Consistency. They are different fields. A one-session SD is not a season-long dispersion.'
  },
  fiveFootMake: {
    title:'5-ft make rate',
    what:'Makes out of 20 from five feet on the mat, with miss direction (L / R / short / long) on the ones that missed.',
    why:'This is the short-putt number again. On-course make-rate-by-distance was retired because a card that only records the putt you HOLED can only climb toward 100%.',
    caution:'A mat test is not a hole. One entry is a baseline, not a trend. The left-miss story lives in the all-time miss pattern, not in a single 20.'
  },
  lagInside3: {
    title:'Lag inside 3 ft',
    what:'Of lags whose finish is known, how many left a putt inside three feet — a concession after a lag counts, because nobody concedes a twenty-footer.',
    why:'It is the distance-control number the scorecard can actually produce. Both halves come off the same population so it can never exceed 100%.',
    caution:'A first version of this read 15/15 because most second putts were given. Read “the lag left a tap-in”, not a measured proximity. Holes logged before putts-made tracking do not belong in the denominator.'
  },
  gir: {
    title:'Greens in regulation',
    what:'Share of holes where the approach (any club AT a green) finished on the putting surface in regulation.',
    why:'It is the “into the green” tile Coach and Today quote from the same cards, labelled by the shot not the club in hand.',
    caution:'A wood into a par 5 and a wedge from 90 are both in it. It moves the moment 18 live holes exist, because then only live cards are counted — the provenance line says so.'
  },
  putts: {
    title:'Putts',
    what:'Putt counts per hole (1 / 2 / 3+) as a share of holes played, plus where the ones you holed were from.',
    why:'A 2-putt from 40 feet is a good hole and a 2-putt from 5 is a dropped shot. The count alone cannot tell them apart; the made-distance row can.',
    caution:'Chip-ins are none of the three rows, so the three need not sum to 100. A conceded first putt is not a make. Sim cards do not count.'
  },
  combineScore: {
    title:'Combine score',
    what:'Trackman’s own test: three shots each to fixed targets plus driver, twice over, scored 0–100 on carry and offline.',
    why:'The only bay number that is directly comparable against itself, which is what makes it a benchmark rather than a session.',
    caution:'A fixed protocol on a mat. It says nothing about a shot off a slope in wind. A trend needs three results; two points are a line through anything.'
  },
  faceAtImpact: {
    title:'Face at impact',
    what:'Face angle at impact, measured — on putting, once, on film (Jul 30); on full shots, from the bay when the session produced it.',
    why:'Start direction lives here. Negative means the face pointed left of the target line.',
    caution:'One session is a reading, not a grip. Compare only with the same club, intended shot and conditions. Unmarked-ball curve is a different claim.'
  },
  grooveRounds: {
    title:'Groove life',
    what:'Rounds on a gaming wedge against a ~N-round groove life. The meter is 100% new, 0% at the life limit.',
    why:'Spin drops noticeably below ~50% life. The most-worn face in the bag is the one the Wear card names.',
    caution:'The counter advances every time you log a round, however you logged it. It is usage, not a groove-gauge measurement of the face.'
  },
  returnWindow: {
    title:'Return window',
    what:'Days left on a club that is still sittable-in-a-return-window. The flag lives on the club, not on one hardcoded head.',
    why:'The decision has a clock. A window you cannot see is a window you will miss.',
    caution:'An estimated deadline is estimated. Confirm with the shop. This is not a golf statistic.'
  },
};

function actAttrs(a){
  if(!a) return '';
  return ` data-action="${a.a}"${a.v ? ` data-view="${a.v}"` : ''}${
    a.seg ? ` data-seg="${esc(a.seg)}"` : ''}${
    a.id ? ` data-id="${esc(a.id)}"` : ''}${
    a.i != null && a.i !== '' ? ` data-i="${a.i}"` : ''}`;
}
function numbersCatalog(state){
  const rows = [];
  const push = row => { if(row && row.value != null && row.value !== '' && row.value !== '—') rows.push(row); };
  const C = areaCards();
  const ga = gameAreas(C.cards);
  const A = ga.areas, st = ga.st;
  const pc = (n, d) => d ? Math.round(n / d * 100) + '%' : null;
  const idx = estIndex();
  push({ id:'handicap', label:'Handicap', value:String(state.profile.handicap),
    prov:provOfProfile(), view:'home', metric:'handicap',
    trend: idx != null ? `${idx.toFixed(1)} est.` : null });
  if(idx != null) push({ id:'index', label:'Estimated index', value:idx.toFixed(1),
    prov: C.ev === 'live' ? 'on-course' : 'on-course', view:'rounds', seg:'cards', metric:'handicap' });
  const lastFt = latestFiveFt();
  if(lastFt){
    const s = fiveFtScore(lastFt);
    if(s.total) push({ id:'fiveFootMake', label:'5-ft makes', value:`${s.makes}/20`,
      prov:'measured', view:'putting', metric:'fiveFootMake',
      trend: lastFt.date ? fmtDate(lastFt.date) : null });
  }
  const close = lagClose(st.putts || { dist:new Map(), lagIn:0, lagN:0 });
  if(close.n) push({ id:'lagInside3', label:'Lag inside 3 ft', value:`${close.in}/${close.n}`,
    unit: pc(close.in, close.n), prov:'on-course', view:'putting', metric:'lagInside3' });
  if(st.putts && st.putts.holes){
    push({ id:'putts', label:'Putts / hole',
      value:(st.putts.total / st.putts.holes).toFixed(2),
      prov:'on-course', view:'putting', metric:'putts' });
    push({ id:'onePutt', label:'1-putt rate', value:pc(st.putts.one, st.putts.holes),
      prov:'on-course', view:'rounds', seg:'cards', metric:'putts' });
  }
  if(A && A.app) push({ id:'gir', label:'Into the green', value:A.app.v,
    prov:'on-course', view:'rounds', seg:'cards', metric:'gir' });
  if(A && A.tee) push({ id:'fw', label:'Off the tee', value:A.tee.v,
    prov:'on-course', view:'rounds', seg:'cards', metric:'gir' });
  if(A && A.short) push({ id:'updown', label:'Up & down', value:A.short.v,
    prov:'on-course', view:'rounds', seg:'cards', metric:'gir' });
  const miss = st.fw ? st.fw.n - st.fw.hit : 0;
  if(miss) push({ id:'scramble', label:'Scramble (missed FW)', value:pc(st.fw.saved, miss),
    prov:'on-course', view:'rounds', seg:'cards', metric:'gir' });
  (state.carries || []).forEach((c, i) => {
    const kind = provOfCarry(c);
    if(c.carry != null) push({ id:'carry-'+clubKey(c.club), label:`${c.club} carry`,
      value:String(c.carry), unit:'yd', prov: kind === 'offer' ? (S.carriesCalibrated ? 'on-course' : 'estimated') : kind,
      view:'bag', metric:'carry', i });
    if(c.meas && c.meas.carry != null && c.meas.carry !== c.carry)
      push({ id:'offer-'+clubKey(c.club), label:`${c.club} bay offer`,
        value:String(c.meas.carry), unit:'yd', prov:'offer', view:'bag', metric:'meas.carry', i });
    if(c.meas && c.meas.cons != null)
      push({ id:'cons-'+clubKey(c.club), label:`${c.club} Consistency`,
        value:String(c.meas.cons), prov:'trackman', view:'bag', metric:'cons', i });
    if(c.meas && c.meas.sd != null)
      push({ id:'sd-'+clubKey(c.club), label:`${c.club} SD`,
        value:'±'+oneDecimal(c.meas.sd), unit:'yd', prov:'measured', view:'bag', metric:'sd', i });
  });
  const combos = (state.combines || []).slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  if(combos.length){
    const last = combos[combos.length-1];
    if(last.score != null) push({ id:'combineScore', label:'Combine score', value:String(last.score),
      prov:'trackman', view:'swing', metric:'combineScore',
      trend: last.date ? fmtDate(last.date) : null });
  }
  const wedges = (state.clubs || []).filter(c => c.cat === 'wedge' && c.status === 'gaming');
  wedges.forEach(c => {
    if(c.rounds) push({ id:'groove-'+c.id, label:`${c.name} grooves`,
      value: groovePct(c)+'%', unit:`${c.rounds} rds`, prov:'on-course', view:'bag', metric:'grooveRounds' });
  });
  const pending = pendingReturn();
  if(pending){
    const dl = daysLeft(state.settings.returnDeadline);
    push({ id:'returnWindow', label:`Return · ${pending.name}`,
      value: dl==null ? 'unset' : dl+' days',
      prov:'self', view:'decisions', metric:'returnWindow' });
  }
  const six = (state.bays || []).find(b => b._fid === 'bay-six-metric-baseline-20260916-v1');
  if(six && six.detail && six.detail.metrics){
    six.detail.metrics.forEach(m => {
      const id = /face/i.test(m.k) ? 'faceAtImpact' : /carry/i.test(m.k) ? 'carry' : 'cons';
      push({ id:'six-'+m.k, label:'Six-metric · '+m.k, value:String(m.v),
        prov:'trackman', view:'bay', metric: id, i: (state.bays||[]).indexOf(six) });
    });
  }
  const faceBay = (state.bays || []).find(b => /putt/i.test(b.discipline||'') && /face/i.test(JSON.stringify(b.detail||b.finding||'')));
  if(faceBay){
    const i = (state.bays||[]).indexOf(faceBay);
    push({ id:'faceAtImpact', label:'Face at impact (putting)', value:'measured',
      prov:'measured', view:'bay', metric:'faceAtImpact', i });
  }
  return rows;
}

function catalogFilter(row, filter){
  if(!filter || filter === 'all') return true;
  if(filter === 'on-course') return row.prov === 'on-course';
  if(filter === 'bay') return row.prov === 'bay' || row.prov === 'trackman';
  if(filter === 'estimated') return row.prov === 'estimated';
  if(filter === 'offers') return row.prov === 'offer';
  return true;
}
function catalogMatch(row, q){
  if(!q) return true;
  const hay = `${row.label} ${row.value} ${row.id} ${row.metric || ''} ${row.unit || ''} ${row.trend || ''}`.toLowerCase();
  return q.split(/\s+/).filter(Boolean).every(w => hay.includes(w));
}

function numbersView(arg){
  if(arg && typeof arg === 'object'){
    if(arg.filter) numbersFilter = arg.filter;
    if(arg.q != null) numbersQ = arg.q;
  }
  const q = (numbersQ || '').trim().toLowerCase();
  const all = numbersCatalog(S);
  const rows = all.filter(r => catalogFilter(r, numbersFilter) && catalogMatch(r, q));
  const FILT = [['all','All'],['on-course','On-course'],['bay','Bay'],['estimated','Estimated'],['offers','Offers']];
  return `
  <button class="backlink" data-action="go" data-view="home">← Today</button>
  <div class="card">
    <h2>Numbers</h2>
    <p class="sm faint">Every figure this app will quote, with where it came from. Tap a row for what it means.</p>
    <input id="numSearch" type="search" placeholder="Filter numbers…" value="${esc(numbersQ || '')}"
      autocomplete="off" enterkeyhint="search" aria-label="Filter numbers">
    <div class="chips numfilt" role="tablist">${FILT.map(([k,lab]) =>
      `<button type="button" class="chip ${numbersFilter===k?'on':''}" data-action="numbers-filter" data-k="${k}">${lab}</button>`).join('')}</div>
  </div>
  <div class="card" id="numList">
    ${rows.length ? rows.map(numRow).join('') : `<p class="sm faint">Nothing matches. Try All, or a club name.</p>`}
  </div>`;
}
function numRow(r){
  return `<div class="linkrow numrow" data-action="open-number" data-metric="${esc(r.metric || '')}"
      data-view="${esc(r.view || 'home')}"${r.seg ? ` data-seg="${esc(r.seg)}"` : ''}${
      r.i != null ? ` data-i="${r.i}"` : ''} data-prov="${esc(r.prov || '')}" data-value="${esc(String(r.value))}"
      ${r.unit ? ` data-unit="${esc(r.unit)}"` : ''}>
    <span><b>${esc(r.label)}</b><br><span class="sm">${esc(String(r.value))}${r.unit ? ` ${esc(r.unit)}` : ''}${
      r.trend ? ` · ${esc(r.trend)}` : ''}</span></span>
    <span class="numend">${provBadge(r.prov)}${meaningBtn(r.metric)}<span class="arr">→</span></span>
  </div>`;
}

function searchIndex(state){
  const rows = [];
  const add = (kind, label, haystack, act) => rows.push({ kind, label, haystack: (haystack||'').toLowerCase(), act });
  numbersCatalog(state).forEach(n => add('Numbers', n.label,
    `${n.label} ${n.value} ${n.id} ${n.metric||''} ${n.unit||''}`,
    { a:'open-number', metric:n.metric, view:n.view, seg:n.seg, i:n.i, prov:n.prov, value:n.value, unit:n.unit }));
  (state.clubs || []).forEach(c => add('Bag', c.name + (c.status === 'sold' ? ' (sold)' : ''),
    `${c.name} ${c.spec||''} ${c.note||''} ${c.cat||''} club`,
    { a:'go', v:'bag' }));
  (state.carries || []).forEach(c => add('Bag', c.club + ' (ladder)',
    `${c.club} carry ladder yardage distance`,
    { a:'go', v:'bag' }));
  (state.courses || []).forEach(c => add('Courses', c.name,
    `${c.name} ${c.st||''} ${c.notes||''} course`,
    { a:'go', v:'rounds', seg:'courses' }));
  (state.rounds || []).forEach((r,i) => add('Courses', (r.course||'Round') + (r.sim ? ' (sim)' : ''),
    `${r.course||''} ${r.date||''} round scorecard`,
    { a:'open-round', i }));
  (state.briefings || []).forEach(b => add('Plans', b.course || b.focus || 'Plan',
    `${b.course||''} ${b.focus||''} briefing plan prep`,
    { a:'open-briefing', id:b.id }));
  lessons().forEach(l => add('Labs', l.title,
    `${l.title} ${l.shelf||''} ${(l.body||'').slice(0,120)} lesson`,
    { a:'open-lesson', id:l.id }));
  drillList().forEach(d => add('Labs', d.l.title,
    `${d.l.title} ${d.l.shelf||''} drill`,
    { a:'go', v:'drills' }));
  (state.bays || []).forEach((b,i) => add('Labs', b.setup || b.mode || 'Bay session',
    `${b.date||''} ${b.setup||''} ${b.venue||''} ${b.mode||''} trackman bay range`,
    { a:'open-bay', i }));
  (state.sessions || []).forEach((s,i) => add('Labs', s.setup || 'Film',
    `${s.date||''} ${s.setup||''} ${s.finding||''} film session`,
    { a:'open-session', i }));
  (state.combines || []).forEach(c => add('Numbers', 'Combine '+ (c.score != null ? c.score : ''),
    `combine trackman ${c.note||''} ${c.venue||''}`,
    { a:'go', v:'swing' }));
  add('Numbers', 'The Combine', 'combine trackman benchmark score', { a:'go', v:'swing' });
  add('Labs', 'Swing Lab', 'swing lab film bay', { a:'go', v:'swing' });
  add('Labs', 'GOLF+ Putting', 'golfplus vr stroke lab tour putting tournaments', { a:'open-golfplus' });
  add('Labs', 'Putting Lab', 'putting lab 5-foot 5-ft 20-ball', { a:'go', v:'putting' });
  add('Numbers', 'Numbers Index', 'numbers index catalog metrics', { a:'go', v:'numbers' });
  add('Numbers', 'Evidence timeline', 'evidence timeline landed rounds bay film', { a:'go', v:'timeline' });
  add('Labs', 'Days', 'sessions days range outdoor film simulator rounds', { a:'session-category', kind:'days' });
  add('Labs', 'Cumulative', 'cumulative running picture evolving accuracy n holes', { a:'session-category', kind:'cumulative' });
  return rows;
}
function searchResultsHTML(q){
  const query = (q || '').trim().toLowerCase();
  if(!query) return `<p class="sm faint" id="hqEmpty">Try ‘5-wood’, ‘combine’, ‘handicap’…</p>`;
  const words = query.split(/\s+/).filter(Boolean);
  const hits = searchIndex(S).filter(r => words.every(w => r.haystack.includes(w) || r.label.toLowerCase().includes(w)));
  if(!hits.length) return `<p class="sm faint">Nothing for “${esc(q.trim())}”. Try ‘5-wood’, ‘combine’, ‘handicap’…</p>`;
  const groups = [];
  hits.forEach(h => {
    const last = groups[groups.length-1];
    if(last && last.kind === h.kind) last.rows.push(h);
    else groups.push({ kind:h.kind, rows:[h] });
  });
  return groups.map(g => `<div class="srchgrp"><div class="cgrp">${esc(g.kind)}</div>${
    g.rows.slice(0,8).map(r => {
      const a = r.act || {};
      const attrs = [
        a.a ? `data-action="${esc(a.a)}"` : '',
        a.v ? `data-view="${esc(a.v)}"` : '',
        a.seg ? `data-seg="${esc(a.seg)}"` : '',
        a.id ? `data-id="${esc(a.id)}"` : '',
        a.i != null ? `data-i="${a.i}"` : '',
        a.metric ? `data-metric="${esc(a.metric)}"` : '',
        a.prov ? `data-prov="${esc(a.prov)}"` : '',
        a.value != null ? `data-value="${esc(String(a.value))}"` : '',
        a.unit ? `data-unit="${esc(a.unit)}"` : '',
        a.kind ? `data-kind="${esc(a.kind)}"` : '',
      ].filter(Boolean).join(' ');
      return `<div class="linkrow" ${attrs}><span><b>${esc(r.label)}</b></span><span class="arr">→</span></div>`;
    }).join('')}</div>`).join('');
}
function todaySearch(){
  // Empty Today does not print the hint — the placeholder is the hint. Results
  // appear only once there is a query, so the keyboard is not sitting over a list
  // of instructions. searchResultsHTML still carries the 5-wood / combine / handicap
  // empty copy for the no-hits case.
  return `<div class="card hqsearch">
    <label for="hqSearch">Search</label>
    <input id="hqSearch" type="search" placeholder="5-wood, combine…"
      value="${esc(searchQ || '')}" autocomplete="off" enterkeyhint="search" aria-label="Search the book">
    <div id="hqResults">${searchQ ? searchResultsHTML(searchQ) : ''}</div>
  </div>`;
}

function evidenceEvents(){
  const ev = [];
  (S.rounds || []).forEach((r, i) => {
    ev.push({ d:r.date || '', title:(r.sim ? (r.trackmanHandicapRound ? 'TrackMan HCP round' : 'Indoor round') : (r.live ? 'Live round' : 'Round')) + ' · ' + (r.course || ''),
      gist:[r.score != null ? 'Score '+r.score : '', r.nine ? r.nine+' nine' : '', r.sim ? (r.trackmanHandicapRound ? 'TrackMan HCP · indoor' : 'simulator · indoor') : '']
        .filter(Boolean).join(' · '),
      prov: r.sim ? 'sim' : 'on-course',
      act:{ a:'open-round', i } });
  });
  groupedBayDays((S.bays||[]).map((b,i)=>({b,i}))).forEach(({b,i,day,members}) => {
    ev.push({ d:b.date || '', title:day ? 'Range day' : b.setup || b.mode || 'Bay session',
      gist:day ? `${day.usable} usable shots · ${day.clubCount ?? day.clubs.length} clubs · ${members.length} source sessions` : bayGist(b),
      prov:'bay', act:{ a:'open-bay', i } });
  });
  (S.combines || []).forEach(c => {
    ev.push({ d:c.date || '', title:'Combine' + (c.score != null ? ' · '+c.score : ''),
      gist:c.note || c.venue || 'Trackman Combine', prov:'trackman', act:{ a:'go', v:'swing' } });
  });
  (S.sessions || []).forEach((s, i) => {
    ev.push({ d:s.date || '', title:s.setup || 'Filmed session',
      gist:sessionGist(s), prov:'measured', act:{ a:'open-session', i } });
  });
  const SKIP = new Set(['round','round-update','bay','bay-update','session','session-update','combine','combine-remove']);
  const KEEP = new Set(['carry-update','club-update','club-add','briefing','evolution','profile','layout','faults']);
  (S.updates || []).forEach(u => {
    if(SKIP.has(u.t) || !KEEP.has(u.t)) return;
    ev.push({ d:u.d || '', title:u.h, gist:u.s || '', prov:'fed', act:u.act || null });
  });
  ev.sort((a, b) => (b.d || '').localeCompare(a.d || '') || (a.title||'').localeCompare(b.title||''));
  return ev;
}
function timeline(){
  const events = evidenceEvents();
  return `
  <button class="backlink" data-action="go" data-view="home">← Today</button>
  <div class="card">
    <h2>Evidence</h2>
    <p class="sm faint">Rounds, bay sessions, film and feed applies — newest first. Nothing here is invented; it is stitched from what is already on file.</p>
  </div>
  <div class="card">
    ${events.length ? events.map(e => {
      const attrs = actAttrs(e.act);
      return `<div class="linkrow tlrow${e.act ? ' opens' : ''}"${attrs}>
        <span><b>${esc(e.title)}</b><br><span class="sm clip2">${esc(e.gist || '')}</span>
          <span class="sm faint">${e.d ? esc(fmtDate(e.d)) : ''}</span></span>
        <span class="numend">${provBadge(e.prov)}${e.act ? '<span class="arr">→</span>' : ''}</span>
      </div>`;
    }).join('') : `<p class="sm faint">No evidence on file yet.</p>`}
    <div class="linkrow" data-action="go" data-view="landed" style="border-bottom:none">
      <span class="sm"><b>What’s landed</b> — the changelog of pushes and builds</span><span class="arr">→</span></div>
  </div>`;
}

function scoreboardCard(){
  const C = areaCards();
  const { st } = gameAreas(C.cards);
  const lastFt = latestFiveFt();
  const close = lagClose(st.putts || { dist:new Map(), lagIn:0, lagN:0 });
  let metric = 'handicap', label = 'Handicap', value = String(S.profile.handicap),
      prov = provOfProfile(), view = 'home', note = '';
  if(lastFt){
    const s = fiveFtScore(lastFt);
    if(s.total){
      metric = 'fiveFootMake'; label = '5-ft makes'; value = `${s.makes}/20`;
      prov = 'measured'; view = 'putting';
      note = lastFt.date ? `Last 20 · ${fmtDate(lastFt.date)}` : 'Mat test — the short-putt number';
    }
  }
  if(metric === 'handicap' && close.n){
    metric = 'lagInside3'; label = 'Lag inside 3 ft'; value = `${close.in}/${close.n}`;
    prov = 'on-course'; view = 'putting';
    note = pcSafe(close.in, close.n) + ' of lags whose finish is known';
  }
  if(metric === 'handicap'){
    const idx = estIndex();
    note = idx != null ? `${idx.toFixed(1)} estimated off your rated cards` : `${indexBasis().n} of 3 rated`;
  }
  return `<div class="card scoreboard" data-action="meaning" data-metric="${esc(metric)}" data-view="${esc(view)}" data-prov="${esc(prov)}" data-value="${esc(value)}">
    <h2>The scoreboard</h2>
    <div class="sbrow">
      <div>
        <div class="v">${esc(value)}${meaningBtn(metric)}</div>
        <div class="l">${esc(label)}</div>
      </div>
      ${provBadge(prov)}
    </div>
    ${note ? `<p class="sm faint" style="margin-top:8px">${esc(note)}</p>` : ''}
    ${C.cards.length && (metric === 'lagInside3' || metric === 'handicap') ? `<p class="sm faint">${areaProvLine(C)}</p>` : ''}
  </div>`;
}
function pcSafe(n, d){ return d ? Math.round(n / d * 100) + '%' : '—'; }
function areaProvLine(C){
  if(!C.cards.length) return '';
  return C.ev === 'live'
    ? `Read off your ${C.liveCards.length} live round${C.liveCards.length===1?'':'s'} — ${C.liveHoles} holes you tapped in standing on them${C.setAside ? `, with ${C.setAside} older card${C.setAside===1?'':'s'} set aside` : ''}.`
    : `Read off ${C.cards.length} card${C.cards.length===1?'':'s'} on record — ${C.allHoles} holes.`;
}

function workCard(){
  const f = coachFocus(coachSignals());
  const pick = pickedLessons()[0];
  if(!f && !pick) return '';
  const L = f && f.link;
  return `<div class="card one${f ? rail(f.ev) : ''}">
    <h2>The work</h2>
    ${f ? `${evDrawer('ev-onething', 'The one thing', f.ev, f.src)}
      <div class="oneh">${f.h}</div>
      ${expandable(f.b)}
      ${L ? `<div class="linkrow" data-action="${L.a}"${L.view ? ` data-view="${L.view}"` : ''}${
        L.id ? ` data-id="${esc(L.id)}"` : ''}><span class="sm"><b>${esc(L.lab)}</b></span><span class="arr">→</span></div>` : ''}` : ''}
    ${pick ? tipHTML(pick) : ''}
    <button class="btn ghost tiny" data-action="go" data-view="coach">All lessons →</button>
  </div>`;
}
function prepCardThin(){
  const p = coursePlans();
  const next = [...p.up, ...p.standing, ...p.past][0];
  const rest = p.up.length + p.standing.length + p.past.length - (next ? 1 : 0);
  const wx = S.weather;
  const wxLine = wx ? `<p class="sm faint">${WX_ICON(wx.code)} ${Math.round(wx.t)}° · wind ${Math.round(wx.wind)} mph${
    playsFactor() ? ` · 150 plays like ${Math.round(150 / playsFactor())}` : ''} · <span class="wxgo" data-action="get-weather">refresh</span></p>`
    : `<p class="sm faint"><span class="wxgo" data-action="get-weather">Load conditions</span> — temperature only, for the carry effect.</p>`;
  return `<div class="card">
    <h2>Next round</h2>
    ${wxLine}
    ${next ? planRow(next)
      : `<p class="sm">No plan on file. Tell Claude the course and day — a briefing built for <i>your</i> game lands here.</p>`}
    ${rest > 0 ? `<div class="linkrow" data-action="go" data-view="rounds" data-seg="prep">
      <span class="sm"><b>All round prep</b> · ${rest} more plan${rest===1?'':'s'}</span><span class="arr">→</span></div>` : ''}
  </div>`;
}
function returnWindowCard(){
  const pending = pendingReturn();
  if(!pending) return '';
  const dl = daysLeft(S.settings.returnDeadline);
  return `<div class="card">
    <h2>Open window</h2>
    <h3>${dl===null ? 'Deadline not set' : dl + ' days left on the ' + esc(pending.name)} ${meaningBtn('returnWindow')} ${provBadge('self')}</h3>
    <p class="sm">${dl===null
      ? `<span class="warn">Deadline unknown</span> — the ${esc(pending.name)} is still returnable and nothing here knows until when.`
      : S.settings.deadlineEstimated ? '<span class="warn">Estimated deadline</span> — confirm the real one with the shop.' : 'Deadline confirmed.'}</p>
    <div class="formrow" style="margin-top:8px">
      <div><label>Deadline</label><input type="date" id="deadlineInput" value="${esc(S.settings.returnDeadline||'')}"></div>
      <div style="align-self:end"><button class="btn ghost" data-action="save-deadline">Save deadline</button></div>
    </div>
    <p class="sm" style="margin-top:8px"><button class="btn tiny burg" data-action="go" data-view="decisions">Open the decision tracker →</button></p>
  </div>`;
}
function todayShortcuts(){
  return `<div class="card hqshort" role="group" aria-label="Shortcuts">
    <div class="home-quicklinks">
      <button class="btn ghost" data-action="focus-search">Search</button>
      <button class="btn ghost" data-action="go" data-view="numbers">Numbers</button>
      <button class="btn ghost" data-action="go" data-view="timeline">Evidence</button>
      <button class="btn" data-action="go" data-view="live">${S.live?'Resume round':'Start round'}</button>
    </div>
  </div>`;
}
function whatsNewOneLiner(){
  const days = upDays();
  if(!days.length) return '';
  const seen = new Set(S.settings.seenUpdates || []);
  const day = days[0];
  const fresh = upFresh([day], seen);
  upMarkSeen(days, [day]);
  const first = day.rows[0];
  return `<div class="card">
    <p class="sm"><b>What’s new.</b> ${esc(first ? first.h : 'Nothing yet')}${
      first && first.b ? ` · ${esc(first.b)}` : ''}${
      fresh ? ` · <span class="warn">${fresh} new</span>` : ''}.</p>
    <div class="linkrow" style="border-bottom:none" data-action="go" data-view="timeline">
      <span class="sm"><b>See Evidence</b> — rounds, bay, film and feed, mixed by date</span><span class="arr">→</span></div>
  </div>`;
}

let searchQ = '';
let numbersQ = '';
let numbersFilter = 'all';
let searchT = 0;


// ----- Rounds: one tab, three segments (Aug 27 2026, Jack's redesign) -----
// Cards, the plans written for them, and the courses they were played on are three faces
// of one subject, so they are segments of one tab rather than three places to be. Courses
// stopped being a top-level tab (you reach a course through a round or a ranking, never
// cold) and Round Prep moved out of the Game hub, which is now the four labs only.
//
// The three OLD view names stay alive as entry points — every `go('courses')`, every
// `render('scores')` in an action, and every `act:go('preps')` in the changelog still
// resolve, they just land on the segment instead of a page of their own. Nothing
// dead-ends, and no caller had to learn the new shape.
const ROUND_SEGS = [
  { k:'cards',   lab:'Cards',      view:'scores',
    tag:'Every round, what it cost you, and what to fix.' },
  { k:'prep',    lab:'Round prep', view:'preps',
    tag:'Every course plan, kept for the next time.' },
  { k:'courses', lab:'Courses',    view:'courses',
    tag:'Everywhere you’ve played, rated and remembered.' },
];
const SEG_OF = Object.fromEntries(ROUND_SEGS.map(s => [s.view, s.k]));
// View-local state, exactly as the design specifies: which face of Rounds is showing is a
// property of the view, not of the player, so it is a module variable and never saved.
const ROUNDS_SEG_KEY = 'caddiehq_rounds_segment_v1';
let roundsSeg = (() => {
  try { const saved = localStorage.getItem(ROUNDS_SEG_KEY); return ROUND_SEGS.some(s => s.k === saved) ? saved : 'cards'; }
  catch { return 'cards'; }
})();
function rememberRoundsSeg(seg) {
  try { localStorage.setItem(ROUNDS_SEG_KEY, seg); } catch {}
}
function rounds(seg){
  if(seg && ROUND_SEGS.some(s => s.k === seg)) { roundsSeg = seg; rememberRoundsSeg(seg); }
  const cur = ROUND_SEGS.find(s => s.k === roundsSeg) || ROUND_SEGS[0];
  const body = { cards:scores, prep:preps, courses }[cur.k];
  return `<div class="segbar">${ROUND_SEGS.map(s =>
    `<button class="seg ${s.k === cur.k ? 'on' : ''}" data-action="rounds-seg" data-k="${s.k}">${s.lab}</button>`).join('')}</div>
  <div class="card flat"><div class="linkrow" data-action="go" data-view="timeline" style="border-bottom:none">
    <span><b>Evidence →</b><span class="sm"> Rounds, bay and film mixed by date</span></span><span class="arr">→</span></div></div>
  ${cur.k==='cards'?hqRoundIntro():''}${body()}`;
}

// Which fault the bench is filtered to, set by a lab's diagnosis card. Deliberately a
// module variable rather than a saved setting: it is a question asked once, and a filter
// still quietly on next week would make the bench lie about what is due. It survives a
// rerender (a chip tap) and is cleared by navigating anywhere else.
let drillTag = null;
// Which hole's club picker is open on a plan. Same rule as drillTag and for the same
// reason: it is a question asked once, so it survives a chip tap (a rerender) and dies the
// moment he navigates anywhere else. Nothing about an open picker belongs in the record.
let planPick = null;

/* UI-only journey: links existing read and write screens without changing what they
   save. Never put course names, coordinates or a round's contents into the URL. */
const HQ_ROUTE_VIEWS = new Set(['home','rounds','round','courseprep','live','bag','game','coach','sessions',
  'swing','putting','shortgame','mental','positions','clubhistory','putterhistory','bay','session','briefing','decisions',
  'data','drills','shelf','lesson','links','landed','numbers','timeline','practicelab']);
let hqRouteReady = false, hqRouteRestoring = false, hqLeavingToday = false;
function hqHistoryRoute(view, arg, keepScroll, changed) {
  if (!window.history?.replaceState || !HQ_ROUTE_VIEWS.has(view)) return;
  try {
    const prev = window.history.state;
    // Today was just closed to show this page. Back must return to it, so this is a step even
    // when the same Classic page was already underneath.
    const leftToday = hqLeavingToday && !!todayEntry();
    if (!hqRouteReady) {
      hqRouteReady = true;
      window.history.replaceState({hq:1,view,arg:arg??null,depth:prev?.hq===1?prev.depth||0:0,y:0,
        ...(prev?.hq===1&&prev.today?{today:prev.today}:{}),...(prev?.hq===1&&prev.from?{from:prev.from}:{})}, '');
    } else if (!hqRouteRestoring && !hqGoingBack && !keepScroll && (changed || leftToday)) {
      const depth = prev?.hq===1?prev.depth||0:0, next = {hq:1,view,arg:arg??null,depth:depth+1,y:0};
      if (leftToday) next.from = 'today';
      // A page opened from a panel over Today takes the panel's step.
      if (leftToday && prev.today.over) window.history.replaceState({...next,depth}, '');
      else {
        if (prev?.hq===1 && !leftToday) window.history.replaceState({...prev,y:window.scrollY}, '');
        window.history.pushState(next, '');
      }
    }
  } catch { /* Sandboxed/private browser history must not block golf. */ }
}
function hqLatestRoundIndex(courseName) {
  if (!S.rounds?.length) return null;
  const requested = courseName && String(courseName).trim().toLowerCase();
  const source = requested && window.CaddieCoursePrep?.findCourse?.(courseName);
  const same = r => !requested ||
    String(r.course||'').trim().toLowerCase()===requested ||
    !!(source && window.CaddieCoursePrep?.findCourse?.(r.course)?.id===source.id);
  let best = null;
  S.rounds.forEach((r,i) => {
    if(same(r) && (best===null || String(r.date||'')>String(S.rounds[best].date||''))) best=i;
  });
  return best;
}
function hqJourney(view, arg) {
  if (!['rounds','courseprep','live','round'].includes(view)) return '';
  if (view === 'live' && S.live?.stage === 'play') return ''; // keep the score tap surface clear
  const seg = view === 'rounds' ? (arg || roundsSeg) : '';
  const active = view === 'courseprep' ? 'guide' : view === 'round' ? 'recap'
    : view === 'live' ? 'score' : seg === 'courses' ? 'course' : seg === 'prep' ? 'prep' : 'recap';
  const name = view === 'courseprep' ? window.CaddieCoursePrep?.courseName
    : view === 'live' ? S.live?.course : view === 'round' ? S.rounds?.[+arg]?.course : '';
  const latest = hqLatestRoundIndex(name);
  const steps = [['course','Courses'],['prep','Prep'],['guide','Hole guide'],['score','Score'],['recap','Recap']];
  const line = view === 'courseprep' ? (name ? name + ' · hole ' + (window.CaddieCoursePrep?.holeNumber||1) : 'Choose a course and inspect its map')
    : view === 'live' ? (S.live ? 'Round ' + (S.live.stage === 'finish' ? 'review before saving' : 'card check') : 'Choose a course; nothing is recorded until you start')
    : view === 'round' ? 'Saved round · score, evidence and takeaways'
    : seg === 'courses' ? 'Pick a course, then open its guide'
    : seg === 'prep' ? 'Saved plans and course maps'
    : latest === null ? 'No saved round yet · start from a course' : 'Saved scorecards and recaps';
  return '<nav class="hq-journey" aria-label="Course to recap"><div class="hq-journey-top">' +
    '<span class="hq-journey-label">COURSE → RECAP</span><span class="hq-journey-state">' + esc(line) + '</span></div>' +
    '<div class="hq-journey-steps">' + steps.map(([key,label],i) =>
      '<button type="button" data-action="hq-journey-step" data-step="' + key + '"' +
      (key===active ? ' aria-current="step"' : '') +
      (key==='recap' && latest===null ? ' disabled title="No saved round for this course"' : '') +
      '><span class="hq-journey-n">' + (i+1) + '</span><span>' + label + '</span></button>').join('') +
    '</div></nav>';
}
window.addEventListener('popstate', e => {
  const entry = e.state;
  todayPanelClosing = false;
  if (entry?.hq !== 1 || !HQ_ROUTE_VIEWS.has(entry.view)) return;
  const shell = document.getElementById('todayShell');
  if (shell && entry.today) {
    if (entry.today.over) window.history.back(); // Forward to a panel that is closed now.
    else shell.querySelector('iframe')?.contentWindow?.todayShow?.(entry.today);
    return;
  }
  // Back to the Classic page he opened Today from, with the design that was saved then.
  if (shell) { shell.remove(); window.endOpening?.(); if (typeof entry.mode==='string') savedDesign(entry.mode); }
  hqRouteRestoring = true;
  let updating;
  try { updating = render(entry.view,entry.arg); }
  finally { hqRouteRestoring = false; }
  if (entry.today) { if (!updating) window.openCaddieToday('back'); return; }
  window.scrollTo(0,Number.isFinite(entry.y)?Math.max(0,entry.y):0);
});
function render(view, arg, keepScroll){
  window.CaddieOverview?.before();  // v302: an Overview Book page sends its moved nodes home first
  window.CaddieCoursePrep?.unmount(view === 'courseprep');
  window.CaddiePracticeLab?.unmount();
  if(view !== 'links') window.CaddieLinks?.unmount();
  window.CaddieExplorer?.close();
  hqSearchCache=null;
  closeCheat();  // the cheat sheet overlay lives on <body>, so navigation must clear it
  if(view !== 'drills') drillTag = null;
  if(view !== 'briefing') planPick = null;
  // Scores / Round Prep / Courses are segments of Rounds now. Resolving the old names
  // here rather than at every call site is the whole reason nothing dead-ended when the
  // nav changed shape: a link written a month ago still lands where it always meant to.
  if(SEG_OF[view]){ arg = SEG_OF[view]; view = 'rounds'; }
  if(hqHasRendered&&!keepScroll&&!hqGoingBack&&!hqRouteRestoring&&(view!==current.view||String(arg??'')!==String(current.arg??''))){
    hqTrail.push({...current,y:window.scrollY});if(hqTrail.length>40)hqTrail.shift();
  }
  const changed = view!==current.view || String(arg??'')!==String(current.arg??'');
  hqHistoryRoute(view,arg,keepScroll,changed);
  current = { view, arg };
  let [title, tag] = TITLES[view] || TITLES.home;
  // The Rounds masthead says which face you're on — the tab is one place, the segments
  // are three subjects, and the strapline is the only thing that can tell them apart.
  if(view === 'rounds'){
    const s = ROUND_SEGS.find(x => x.k === (arg || roundsSeg));
    if(s) tag = s.tag;
  }
  if(view === 'sessions'){
    if(arg === 'cumulative'){
      title = 'Progress & trends';
      tag = 'All your measured days, connected by club and by pattern.';
    } else {
      title = 'Activity';
      tag = 'One range entry per day, with rounds and film alongside.';
    }
  }
  $('#pageTitle').textContent = title;
  $('#pageTag').textContent = tag;
  // Standing over a shot, the app's own masthead is pure overhead — the hole screen
  // already says where he is. On that one view it shrinks to the theme toggle, which
  // hands roughly a fifth of the phone back to the rows he is actually tapping.
  document.body.classList.toggle('lvfocus',
    view === 'live' && !!S.live && S.live.stage === 'play');
  document.body.classList.toggle('cpfocus', view === 'courseprep' || view === 'links');
  document.body.classList.toggle('lvcardfocus', view === 'live' && (!S.live || S.live.stage === 'card'));
  // The build chip, top right of Home. It reads BUILD out of the code that is actually
  // executing, which is the only honest answer to "did the update land?" — a published
  // version is not the same claim as an installed one, and the two have disagreed twice
  // now (a suspended PWA serving stale code in August, and a publish job that was
  // cancelled before it ever reached the branch Pages serves).
  const bt = $('#buildTag');
  if(bt){ bt.textContent = BUILD; bt.hidden = view !== 'home'; }
  // The four labs live behind one nav button, so they all light it — and so does every
  // view that hangs off Rounds: a round card, and a course plan you opened from one.
  const NAV_OF = { clubhistory:'game', sessions:'game', swing:'game', shortgame:'game', putting:'game', mental:'game', positions:'game', game:'game', bay:'game', practicelab:'game',
                   drills:'coach', shelf:'coach', lesson:'coach', landed:'home', numbers:'home', timeline:'home',
                   round:'rounds', rounds:'rounds', courseprep:'rounds', links:'rounds' };
  const navView = NAV_OF[view] || view;
  document.querySelectorAll('#nav button').forEach(b =>
    b.classList.toggle('on', b.dataset.view === navView));
  const R = { home, bag, game, practicelab:practiceLabView, courseprep:coursePrepView, links:linksView, clubhistory:clubHistoryView, putterhistory:putterHistoryView, sessions:sessionLibrary, swing, shortgame, positions:swingPositions, putting, mental, coach, drills, rounds, decisions, data:dataView, shelf, lesson, session:sessionView, bay:bayView, briefing, round:roundView, live, landed, numbers:numbersView, timeline }[view] || home;
  // An in-place update must not close what he has open. Redrawing the view replaces the
  // DOM, so any <details> he expanded snaps shut — which on the drill bench meant logging
  // a drill collapsed the drill you were reading. Same distinction as the scroll position:
  // preserved on a rerender (an update), reset on a render (a navigation). Only sections
  // carrying an id take part, so nothing else has to change.
  // BOTH states are restored, not just the open ones (Aug 27 2026): a section that defaults
  // open would otherwise spring back open on the next in-place update, so folding the
  // scorecard away and then tapping anything else would undo the fold. This DOM snapshot
  // preserves item-level details during updates; page-section preferences below also
  // survive navigation and reload in their own UI-only storage key.
  const was = keepScroll
    ? [...$('#view').querySelectorAll('details[id]')].map(d => [d.id, d.open]) : [];
  $('#view').dataset.page = view;
  $('#view').dataset.layout = view === 'sessions' && arg === 'cumulative' ? 'cumulative' : view;
  $('#view').innerHTML = hqJourney(view,arg) + R(arg);
  const practice=$('#view .sim-practice');if(practice&&!practice.id)practice.id='sim-practice';
  buildSectionFolds();
  was.forEach(([id, open]) => { const d = document.getElementById(id); if(d) d.open = open; });
  buildJumpBar();
  hqUpdateShell();hqHasRendered=true;
  if(view === 'courseprep') window.CaddieCoursePrep?.mount(document.getElementById('course-prep'));
  if(view === 'practicelab') window.CaddiePracticeLab?.mount(document.getElementById('practice-lab'), { state:()=>S, save, toast, playingCarry:practicePlayingCarry });
  if(view === 'links') window.CaddieLinks?.mount(document.getElementById('lk-root'), {
    state:()=>S, clubCanon, toast, build:BUILD, planHole:linksPlanHole, planCount:linksPlanCount, onExit:()=>{
      // A pending update reloads Home. Avoid starting a competing iframe
      // navigation in the departing document. launchToday restores the view.
      const fromToday=window.history?.state?.from==='today';
      if(fromToday)window.history.back(); // To the Today screen it was opened on. popstate shows it.
      const updating=fromToday||render('home');
      if(arg==='today'&&!updating){
        const resume=active=>{
          if(!active&&current.view==='home'&&!document.getElementById('todayShell'))window.openCaddieToday()
        };
        if(window.caddieAfterGame)window.caddieAfterGame().then(resume);
        else resume(false)
      }
    }
  });
  if(!keepScroll) window.scrollTo(0,0);
  window.CaddieElevation?.fill(document.getElementById('view'));  // LAB: real tee-to-green change, display only
  window.CaddieOverview?.after(view);  // v302: Overview glance block + Duo Book (display only)
  if(view==='home') return window.caddieApplyUpdate?.();
}

// Fold existing sections in place so desktop grids and existing details keep their layout.
const FOLD_KEY = 'caddiehq_section_folds_v1';
function sectionFolds(){
  try{const states=JSON.parse(localStorage.getItem(FOLD_KEY)||'{}');
    return states&&typeof states==='object'&&!Array.isArray(states)?states:{};
  }catch{return {};}
}
function saveSectionFold(key,closed){
  const states=sectionFolds();states[key]=closed;
  try{localStorage.setItem(FOLD_KEY,JSON.stringify(states));}catch{}
}
function updateSectionMenu(){
  const root=$('#view'),summary=root.querySelector('.section-menu-status');
  if(!summary)return;
  const controls=[...root.querySelectorAll('.section-fold-toggle,details[data-section-key]')];
  const closed=controls.filter(c=>c.tagName==='DETAILS'?!c.open:c.getAttribute('aria-expanded')==='false').length;
  summary.textContent=closed?`${closed} of ${controls.length} sections collapsed`:'All sections expanded';
}
function setSectionFold(button, closed, persist=true){
  button.setAttribute('aria-expanded',String(!closed));
  const ids=(button.getAttribute('aria-controls')||'').split(' ');
  ids.forEach(id=>document.getElementById(id)?.classList.toggle('section-fold-hidden',closed));
  if(persist)saveSectionFold(button.dataset.foldKey,closed);
  updateSectionMenu();
}
function buildSectionFolds(){
  const root=$('#view'),states=sectionFolds(),counts=new Map();
  const scope=[current.view,current.view==='rounds'?'':current.arg??'',current.view==='rounds'?roundsSeg:''].join(':');
  // Only section disclosures join the page controls. Keep individual clubs, shot rows,
  // evidence footnotes and "read more" text at their existing level of detail.
  [...root.querySelectorAll('details')].forEach(detail=>{
    if(detail.parentElement.closest('details')||detail.matches('.more,.evdis,.actd,.bag-item,.cum-club'))return;
    if(!detail.matches('.fold,.sect,.cum-detail')&&detail.parentElement!==root&&!detail.parentElement.classList.contains('hq-legacy'))return;
    const summary=detail.querySelector(':scope > summary');if(!summary)return;
    const label=summary.dataset.sectionLabel||(summary.querySelector('.foldl')||summary).textContent.trim();
    const occurrence=counts.get('native:'+label)||0;counts.set('native:'+label,occurrence+1);
    const key=scope+':native:'+(detail.id||label+':'+occurrence);
    detail.dataset.sectionKey=key;summary.dataset.sectionLabel=label;
    if(typeof states[key]==='boolean')detail.open=!states[key];
    let wasOpen=detail.open;
    detail.addEventListener('toggle',()=>{
      if(detail.open!==wasOpen){wasOpen=detail.open;saveSectionFold(key,!detail.open);}
      updateSectionMenu();
    });
  });
  [...root.querySelectorAll('h2')].forEach((heading,index)=>{
    if(heading.hasAttribute('data-no-fold')||heading.closest('summary,button,a')||heading.querySelector('button,a,input,select'))return;
    const nodes=[];
    for(let node=heading.nextElementSibling;node&&node.tagName!=='H2';node=node.nextElementSibling){
      if(node.matches('nav,.segbar,.labgrid,.backlink,details[data-section-key]')||node.querySelector('h2')||
        node.firstElementChild?.matches('details[data-section-key]'))break;
      nodes.push(node);
    }
    if(!nodes.length)return;
    const label=heading.textContent.trim(),occurrence=counts.get(label)||0;counts.set(label,occurrence+1);
    const button=document.createElement('button');button.type='button';button.className='section-fold-toggle';
    button.dataset.foldKey=scope+':'+label+':'+occurrence;
    const text=document.createElement('span');
    while(heading.firstChild)text.appendChild(heading.firstChild);
    text.className='section-fold-label';
    button.append(text);heading.appendChild(button);heading.classList.add('section-heading');
    heading.dataset.sectionLabel=label;
    button.setAttribute('aria-controls',nodes.map((node,n)=>node.id||(node.id=`fold-body-${index}-${n}`)).join(' '));
    button.addEventListener('click',event=>{event.stopPropagation();setSectionFold(button,button.getAttribute('aria-expanded')==='true');});
    const legacyScope=[current.view,current.view==='rounds'?roundsSeg:current.arg??'',current.view==='rounds'?roundsSeg:''].join(':');
    const saved=states[button.dataset.foldKey]??states[legacyScope+':'+label+':'+occurrence];
    setSectionFold(button,saved===true,false);
  });
}
function revealSection(target){
  if(!target)return;
  $('#view').querySelectorAll('.section-fold-toggle').forEach(button=>{
    const contains=(button.getAttribute('aria-controls')||'').split(' ').some(id=>{
      const node=document.getElementById(id);return node&&(node===target||node.contains(target));});
    if(contains||button.parentElement===target)setSectionFold(button,false);
  });
  for(let node=target;node;node=node.parentElement)if(node.tagName==='DETAILS'){
    node.open=true;if(node.dataset.sectionKey)saveSectionFold(node.dataset.sectionKey,false);
  }
  updateSectionMenu();
}

// Every view is a stack of <h2> sections, so the in-page nav is built from the
// rendered DOM rather than hand-maintained in each of the thirteen views —
// add a section anywhere and it shows up here for free.
function buildJumpBar(){
  const view = $('#view');
  if(!view) return;
  const hs = [...view.querySelectorAll('h2:not([data-no-fold]),details[data-section-key] > summary')];
  const hasFolds=!!view.querySelector('.section-fold-toggle,details[data-section-key]');
  if(hs.length < 2&&!hasFolds) return;
  const row=document.createElement('div');row.className='page-sections';
  const bar = document.createElement('div');
  bar.className = 'jumpbar';
  bar.setAttribute('role', 'navigation');
  bar.setAttribute('aria-label', 'On this page');
  hs.forEach((h, i) => {
    h.id = h.id || `sec${i}`;
    const b = document.createElement('button');
    b.className = 'jump';
    b.dataset.jump = h.id;
    // Headings read "Scoring mix · 45 holes" or "Shaft at the top (down-the-line)".
    // Keep the half before the dot, drop a trailing parenthetical.
    b.textContent = (h.dataset.sectionLabel||h.textContent).split('·')[0].replace(/\s*\([^)]*\)\s*$/, '').trim();
    bar.appendChild(b);
  });
  // Below the segmented control where there is one: the segments say WHICH LIST you are
  // looking at and the jump bar says where you are in it, so they can't be reordered.
  if(hs.length>1)row.appendChild(bar);
  if(hasFolds){
    const menu=document.createElement('details');menu.className='section-menu';
    menu.innerHTML='<summary aria-label="Section options"><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3 4h14M3 10h8M3 16h14M14 8l3 2-3 2"/></svg><span>Sections</span></summary><div class="section-menu-panel"><p class="section-menu-status"></p></div>';
    menu.addEventListener('keydown',event=>{if(event.key==='Escape'){
      menu.open=false;menu.querySelector('summary').focus({preventScroll:true});event.stopPropagation();
    }});
    for(const [label,closed] of [['Collapse all',true],['Expand all',false]]){
      const button=document.createElement('button');button.type='button';button.textContent=label;
      button.addEventListener('click',()=>{
        view.querySelectorAll('.section-fold-toggle').forEach(toggle=>setSectionFold(toggle,closed));
        view.querySelectorAll('details[data-section-key]').forEach(detail=>{
          detail.open=!closed;saveSectionFold(detail.dataset.sectionKey,closed);
        });
        updateSectionMenu();menu.open=false;menu.querySelector('summary').focus({preventScroll:true});
      });
      menu.querySelector('.section-menu-panel').appendChild(button);
    }
    row.appendChild(menu);
  }
  const seg = view.querySelector('.segbar');
  if(seg) seg.after(row); else view.prepend(row);
  updateSectionMenu();
}
let current = { view:'home' };
// Redrawing the view you're already on is an UPDATE, not a navigation — jumping to the
// top on every tap made the live logger unusable, since scoring a hole meant scrolling
// back down six times. Navigation (nav bar, links, back) still resets to the top.
function rerender(){
  // Background feed updates must not restart a swing, tournament or Classic round.
  if(current.view==='links'&&document.getElementById('lk-root'))return;
  const y = window.scrollY;
  render(current.view, current.arg, true);
  if(window.scrollY !== y) window.scrollTo(0, y);
}

// ----- Round prep: every course plan, kept -----
// What's coming up first, then the standing course plans (they don't expire — that's the
// point of them), then the played ones as an archive. Lab routines (Swing Focus, Golf
// Mind…) stay in their labs: a standing plan only counts as ROUND prep if its course is
// one Jack actually has.
function coursePlans(){
  const t = today();
  const known = [...S.courses.map(c => c.name), ...S.rounds.map(r => r.course)].filter(Boolean);
  return {
    up: S.briefings.filter(b => b.date && b.date >= t)
      .sort((a, b) => (a.date || '').localeCompare(b.date || '')),
    // Standing plans are sorted NEAREST FIRST once his phone has given up a location and
    // the courses have one on file. It is the right order for the question this list gets
    // asked — which of these am I playing? — and it is only ever a re-ordering: a plan
    // with no coordinate keeps its place at the bottom rather than dropping off.
    standing: byDistance(
      S.briefings.filter(b => !b.date && b.course && known.some(n => courseMatches(b.course, n)))),
    past: S.briefings.filter(b => b.date && b.date < t)
      .sort((a, b) => (b.date || '').localeCompare(a.date || '')),
  };
}
// Nulls last, and stable within each group — Array.prototype.sort is stable, so plans
// with no location on file stay in the order the feed put them in.
function byDistance(list){
  if(!S.here) return list;
  return [...list].sort((a, b) => {
    const x = courseMiles(a.course), y = courseMiles(b.course);
    if(x == null && y == null) return 0;
    if(x == null) return 1;
    if(y == null) return -1;
    return x - y;
  });
}
function planRow(b){
  const t = today();
  const tag = !b.date ? 'standing plan' : b.date < t ? `played · ${fmtDate(b.date)}` : fmtDate(b.date);
  const holes = (b.holes || []).filter(h => h && (h.play || h.note || (h.why || []).length)).length;
  const mi = courseMilesLab(b.course);
  return `<div class="linkrow" data-action="open-briefing" data-id="${b.id}">
    <span><b>${esc(b.course)}</b>${mi ? `<span class="mi">${mi}</span>` : ''}<span class="sm faint"> · ${tag}${holes ? ` · ${holes} hole notes` : ''}</span><br>
    <span class="sm clip2">${esc(b.focus || 'Briefing ready')}</span></span><span class="arr">→</span></div>`;
}
// The line under the standing plans. It has to say which order they are in, because a list
// that silently re-sorted itself is worse than one that never did — and where the sort
// could not run, it has to say why rather than looking unsorted.
function standingNote(list){
  const base = "These don't expire — course knowledge keeps. Each one's hole notes surface on that hole while you're logging a live round there.";
  const placed = list.filter(b => courseGeo(b.course)).length;
  if(!S.here) return `${base}<br><br>${list.length > 1 && placed
    ? `<button class="btn ghost tiny" data-action="locate">Sort by distance</button> — nearest first. Your location is used on this phone to do the arithmetic and is not sent anywhere.`
    : ''}`;
  const missing = list.length - placed;
  return `${base}<br><br>Sorted <b>nearest first</b>, from your last location fix (${fmtDate(isoDay(new Date(S.here.ts)))}) — straight-line miles to the course, not drive time.${
    missing ? ` ${missing} plan${missing > 1 ? 's have' : ' has'} no location on file yet, so ${missing > 1 ? 'they sit' : 'it sits'} at the bottom.` : ''}`;
}
function preps(){
  const p = coursePlans();
  const block = (title, list, note) => !list.length ? '' : `
    <h2>${title}</h2>
    <div class="card">${list.map(planRow).join('')}
      ${note ? `<p class="sm faint" style="margin-top:8px">${note}</p>` : ''}</div>`;
  const any = p.up.length + p.standing.length + p.past.length;
  // No back link: this is the Round prep SEGMENT of Rounds now (Aug 27 2026), not a page
  // you arrived at from somewhere — the segmented control above it is the way back out.
  return `
  ${window.CaddieCoursePrep?.teaser() || ''}
  ${window.CaddieLinks ? '<section class="cp-entry"><div><span class="cp-eyebrow">LINKS · THE COURSE GAME</span><h2 data-no-fold>Play your courses with your own bag.</h2><p>Scout the landing, compare clubs and play the hole.</p></div><button class="hq-btn" data-action="open-links">Play Links <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button></section>' : ''}
  ${any ? cheatBtn('prep') : ''}
  ${!any ? `<div class="card"><p class="sm">No course plans yet. Tell Claude where you're playing and one lands here — tee strategy, the holes that cost you, lay-up numbers off your ladder, and a note on every hole the research can support.</p></div>` : ''}
  ${block('Coming up', p.up)}
  ${block('Standing course plans', p.standing, standingNote(p.standing))}
  ${block('Played', p.past, 'Kept for the next time you go back.')}`;
}

// One row of the to-do list, used open and done alike — the done ones stay tappable so a
// wrongly-ticked action can be brought back. The BOX is the only toggle: putting
// `toggle-action` on the whole <li> meant expanding "the rest" also marked it done.
const ACTION_LANES = {
  PUTTING:'PUTTING', SWING:'SWING', 'SWING FILM':'SWING', EQUIPMENT:'EQUIPMENT',
  DRIVER:'DRIVER', APPROACH:'APPROACH', MENTAL:'MENTAL', LASER:'LASER',
  'SHORT GAME':'SHORT GAME', GRIP:'GRIP', TRACKMAN:'TRACKMAN', PATH:'PATH',
  BAY:'BAY', FILM:'FILM', LOG:'LOG'
};
const ACTION_LANE_ORDER = ['SWING','DRIVER','APPROACH','SHORT GAME','PUTTING',
  'EQUIPMENT','GRIP','TRACKMAN','LASER','MENTAL','PATH','BAY','FILM','LOG','OTHER'];

function actionMostlyCaps(t){
  const letters = String(t).replace(/[^A-Za-z]/g,'');
  const caps = String(t).replace(/[^A-Z]/g,'');
  return letters.length >= 6 && caps.length / letters.length >= 0.72;
}

// Title the row; the rest of a.text is one tap away. lead + rest reconstruct the body —
// nothing is dropped. Presentation only: do not rewrite action text in the feed for this.
function actionTitle(body){
  const s = String(body || '').trim();
  if(!s) return ['',''];
  const hits = [];
  const p = /\.(?:\s|$)/.exec(s); if(p) hits.push([p.index, p.index + p[0].length]);
  const c = s.indexOf(':'); if(c >= 0) hits.push([c, c + 1]);
  const d = /\s[—–]\s/.exec(s); if(d) hits.push([d.index, d.index + d[0].length]);
  hits.sort((a,b) => a[0] - b[0]);
  if(hits.length && hits[0][0] <= 56){
    const [i, j] = hits[0];
    const head = s.slice(0, i).trim();
    const rest = s.slice(j).trim();
    const ch = s[i];
    if(actionMostlyCaps(head) && head.length >= 6 && head.length <= 56) return [head, rest];
    if(ch === ':' && head.length >= 3) return [head, rest];
    if(/[—–]/.test(s.slice(i, j)) && head.length >= 8 && head.length <= 48) return [head, rest];
  }
  const comma = s.match(/^(.{6,48}?),(\s+)([a-z])/);
  if(comma && actionMostlyCaps(comma[1])) return [comma[1].trim(), s.slice(comma[1].length + 1).trim()];
  const sent = s.match(/^(.{12,56}?[.!?])(\s|$)/);
  if(sent) return [sent[1].replace(/[.!?]+$/,'').trim(), s.slice(sent[1].length).trim()];
  if(s.length > 52){
    const cut = s.slice(0, 52).replace(/\s+\S*$/, '');
    return [cut + '…', s.slice(cut.length).trim()];
  }
  return [s, ''];
}

function actionShape(a){
  const raw = String(a.text || '').trim();
  let lane = '', body = raw;
  const m = raw.match(/^([A-Z][A-Z0-9 /&]{1,22})\s*[—–]\s*([\s\S]+)$/);
  if(m){
    const key = m[1].replace(/\s+/g, ' ').trim();
    if(ACTION_LANES[key]){ lane = ACTION_LANES[key]; body = m[2].trim(); }
  }
  let [title, rest] = actionTitle(body);
  title = title.replace(/\s+/g, ' ').replace(/^[—–\s-]+|[—–\s-]+$/g, '');
  if(title.length > 56){
    rest = rest || body;
    title = title.slice(0, 54).replace(/\s+\S*$/, '') + '…';
  }
  if(!title) title = body.slice(0, 52) || 'Action';
  return { lane, title, rest, id:a.id, pri:!!a.pri, done:!!a.done };
}

const actionLi = a => {
  const s = actionShape(a);
  const chips = `${s.lane ? `<span class="actlane">${esc(s.lane)}</span>` : ''}${
    a.pri && !a.done ? '<span class="pri">HIGH</span>' : ''}`;
  const head = `<b class="actt">${esc(s.title)}</b>${chips}`;
  const body = s.rest
    ? `<details class="actd" id="act-rest-${esc(a.id)}"><summary>${head}</summary>${prose(s.rest, 'sm')}</details>`
    : `<div class="acth">${head}</div>`;
  return `<li class="${a.done ? 'done' : ''}">
    <span class="box" data-action="toggle-action" data-id="${esc(a.id)}" role="checkbox" aria-checked="${a.done ? 'true' : 'false'}"></span>
    <div class="actb">${body}</div>
  </li>`;
};

function actionList(items){
  return `<ul class="check">${items.map(actionLi).join('')}</ul>`;
}

function actionLaneRank(a){
  const i = ACTION_LANE_ORDER.indexOf(actionShape(a).lane || 'OTHER');
  return i < 0 ? 99 : i;
}

function actionBoard(open){
  if(!open.length){
    return '<p class="sm">Nothing open. Log a round or send Claude some film and the next things to do land here.</p>';
  }
  const high = open.filter(a => a.pri).slice().sort((a,b) => actionLaneRank(a) - actionLaneRank(b));
  const rest = open.filter(a => !a.pri);
  const by = {};
  rest.forEach(a => {
    const k = actionShape(a).lane || 'OTHER';
    (by[k] || (by[k] = [])).push(a);
  });
  const parts = [];
  if(high.length) parts.push(`<p class="actlab">High · ${high.length}</p>${actionList(high)}`);
  ACTION_LANE_ORDER.forEach(l => {
    if(!by[l]) return;
    parts.push(fold('act-lane-' + l.toLowerCase().replace(/\s+/g, '-'), l, String(by[l].length), actionList(by[l]), false));
  });
  Object.keys(by).forEach(l => {
    if(ACTION_LANE_ORDER.includes(l)) return;
    parts.push(fold('act-lane-' + l.toLowerCase().replace(/\s+/g, '-'), l, String(by[l].length), actionList(by[l]), false));
  });
  return parts.join('');
}

// The type column: three-to-six mono characters saying what KIND of change a row is,
// tinted by the strength of the evidence behind that kind — burgundy for a measurement or
// a scorecard read off the real card, green for a round he played, green accent for the
// coaching library, gold for a number nobody measured, neutral ink for everything else.
// It is presentation metadata over the feed's own `type`, which is why it lives here and
// not in the feed: a tint is a reading of the entry, and the entry is the record.
// A type with no row falls through to a neutral UPDATE — the same forward-compatibility
// rule updateLine() follows, so a new feed type can never render as a blank column.
const UP_TYPE = {
  session:['FILM','u-m'], 'session-update':['FILM','u-m'], 'session-remove':['FILM','u-m'],
  evolution:['GRID','u-m'], faults:['FAULT','u-m'], test:['TEST','u-m'], layout:['CARD','u-m'],
  bay:['BAY','u-m'], 'bay-update':['BAY','u-m'], 'bay-remove':['BAY','u-m'],
  combine:['COMBINE','u-m'], 'combine-remove':['COMBINE','u-m'],
  round:['ROUND','u-l'], 'round-update':['ROUND','u-l'],
  'lesson-add':['LESSON','u-k'], 'lesson-update':['LESSON','u-k'], 'lesson-remove':['LESSON','u-k'],
  kit:['KIT','u-k'],
  stats:['GHIN','u-u'], carries:['CARRY','u-u'], 'carry-update':['CARRY','u-u'],
  'club-add':['BAG',''], 'club-patch':['BAG',''], 'club-update':['BAG',''], history:['BAG',''], 'history-edit':['BAG',''],
  briefing:['PLAN',''], 'briefing-remove':['PLAN',''],
  action:['TO-DO',''], 'action-done':['TO-DO',''], 'action-update':['TO-DO',''],
  'course-add':['COURSE',''], 'course-remove':['COURSE',''], geo:['GEO',''],
  debrief:['DEBRIEF',''], 'debrief-update':['DEBRIEF',''],
  shortlist:['PUTTER',''], deadline:['WINDOW',''], build:['BUILD',''],
  profile:['PLAYER','u-u'],
};
const upType = t => { const r = UP_TYPE[t] || ['UPDATE','']; return { l:r[0], c:r[1] }; };

// ----- What's landed -----
// Everything that has changed, newest first, in one place — Jack asked for it on Home
// under the coach tip. Two streams merge here: the coach feed (data — plans, bag changes,
// rounds, lessons) and RELEASES (the app itself, which the feed cannot carry). Grouped by
// the day the change was made, so it reads as a log rather than a list.
//
// It renders in TWO places, and the split is Jack's (Aug 30 2026): the whole log on Today
// ran to a hundred-odd rows, so the page you open every morning was mostly an archive of
// changes you had already read. Today now carries the LATEST DAY only — what actually
// landed — and the rest is one tap away on its own page. Nothing was cut; the block that
// answers "what is different since yesterday" stopped also being the block that answers
// "everything that has ever changed", because those are two different questions and only
// the first one belongs on a home page.
//
// A row is tappable wherever the change has somewhere to be looked at, which is the point
// of the block: it is a table of contents for what is different, not a substitute for it.

// The days, newest first, with a day's duplicate headlines collapsed. Shared by both
// renderers so the two can never disagree about what landed or when.
function upDays(){
  const rows = [];
  (S.updates || []).forEach(u => rows.push({ d:u.d, k:u.id, t:u.t, h:u.h, s:u.s, act:u.act }));
  // One row per RELEASE, not per note: three sentences of release copy set as three
  // headlines shouts over the data changes around it, and a build is one event anyway.
  RELEASES.forEach(r => rows.push({ d:r.d, k:`build:${r.b}`, t:'build', h:'The app updated',
    b:r.b, items:r.items, s:'', act:null }));
  // Stable sort on the date alone, so within one day the feed's own order survives and
  // the app notes sit under the data changes they shipped alongside.
  rows.sort((a, b) => (b.d || '').localeCompare(a.d || ''));
  const days = [];
  rows.forEach(r => {
    const last = days[days.length - 1];
    if(last && last.d === r.d) last.rows.push(r); else days.push({ d:r.d, rows:[r] });
  });
  // Three pushes to one plan on one day is one change to that plan, not three — the feed
  // is append-only and versions a plan by re-sending it, which is right for the data and
  // pure noise in a changelog. Collapse them onto the newest, keep the count, and carry
  // every merged id so the row is fresh if ANY of them is and all of them are marked seen.
  // `recordUpdate()` UNSHIFTS, so `S.updates` — and therefore every day here — is already
  // newest first. Keeping the first row hit for a headline is keeping the NEWEST push of
  // that day, which is the one still true: three versions of a plan collapse onto v3, and
  // a ladder row removed and re-added a few yards down the bag reads as the re-add rather
  // than as having dropped out of the ladder. Do not "fix" this to keep the last one.
  days.forEach(day => {
    const byHead = new Map();
    day.rows.forEach(r => {
      const hit = byHead.get(r.h);
      if(hit){ hit.n++; hit.keys.push(r.k); }
      else byHead.set(r.h, Object.assign(r, { n:1, keys:[r.k] }));
    });
    day.rows = [...byHead.values()];
  });
  return days;
}
const upFresh = (days, seen) => days.reduce((a, day) =>
  a + day.rows.filter(r => !r.keys.every(k => seen.has(k))).length, 0);

// Mark seen only what was actually put on the screen. Today shows one day, so marking the
// whole log read there would retire the "N new" flag on rows he has never been shown —
// the count is only worth anything if it means what it says. Additive, then pruned to
// what is still on the list, so the set can't grow forever either.
function upMarkSeen(days, shown){
  // Boot renders Home before the feed has been fetched, so on the very first open after an
  // upgrade this runs with nothing in the log yet. Marking seen there would consume this
  // build's release notes in the same paint that introduced them, a second before the feed
  // lands and redraws. So the first render is read-only and the one after it does the work.
  if(!S.updatesInit) return;
  const seen = new Set(S.settings.seenUpdates || []);
  const now = new Set(shown.flatMap(day => day.rows.flatMap(r => r.keys)));
  const next = days.flatMap(day => day.rows.flatMap(r => r.keys))
    .filter(k => seen.has(k) || now.has(k));
  if(next.length !== seen.size || next.some(k => !seen.has(k))){
    S.settings.seenUpdates = next;
    save();
  }
}

const upAttrs = a => !a ? '' :
  ` data-action="${a.a}"${a.v ? ` data-view="${a.v}"` : ''}${a.id ? ` data-id="${esc(a.id)}"` : ''}`;
function upRows(day, seen){
  return `<div class="upday"><div>${day.rows.map(r => { const ty = upType(r.t);
    return `<div class="uprow${r.keys.every(k => seen.has(k)) ? '' : ' fresh'}${
    r.act ? ' opens' : ''}"${upAttrs(r.act)}>
    <div class="upt ${ty.c}">${esc(ty.l)}</div>
    <div class="upm">
      <div class="uph">${esc(r.h)}${r.b ? `<span class="upb">${esc(r.b)}</span>` : ''}${
        r.n > 1 ? `<span class="upn">${r.n} updates</span>` : ''}</div>
      ${r.s ? `<div class="ups">${esc(r.s)}</div>` : ''}
      ${r.items ? `<ul class="upli">${r.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
    </div>
    <div class="upd">${fmtDate(day.d)}${r.act ? '<span class="arr">→</span>' : ''}</div>
  </div>`; }).join('')}</div></div>`;
}

// Today's card: the latest day that has anything on it, and a way to the rest.
function whatsNew(){
  const days = upDays();
  if(!days.length) return '';
  const seen = new Set(S.settings.seenUpdates || []);
  const day = days[0];
  const rest = days.slice(1);
  const fresh = upFresh([day], seen), restFresh = upFresh(rest, seen);
  const restN = rest.reduce((a, d) => a + d.rows.length, 0);
  upMarkSeen(days, [day]);
  const n = day.rows.length;
  const body = `
    <p class="sm faint" style="margin:0 0 8px">${
      day.d === today() ? 'Landed today' : `Nothing since ${fmtDate(day.d)} — that day’s changes`}.</p>
    ${upRows(day, seen)}
    ${restN ? `<p class="sm" style="margin-top:10px"><button class="btn ghost tiny" data-action="go" data-view="landed">See everything that’s landed →</button>
      <span class="faint" style="margin-left:8px">${restN} more change${restN === 1 ? '' : 's'}${
        restFresh ? ` · ${restFresh} you haven’t seen` : ''}</span></p>` : ''}`;
  return `<div class="card">${fold('fold-landed', "What's landed",
    `${fresh ? fresh + ' new · ' : ''}${n} change${n === 1 ? '' : 's'}`, body)}</div>`;
}

// The whole log, on its own page. Same rows, every day — this is the archive Today used
// to be, and the only place the seen-flag on an older row is allowed to be cleared.
function landed(){
  const days = upDays();
  const seen = new Set(S.settings.seenUpdates || []);
  const fresh = upFresh(days, seen);
  upMarkSeen(days, days);
  const n = days.reduce((a, d) => a + d.rows.length, 0);
  if(!n) return `<button class="backlink" data-action="go" data-view="home">← Today</button>
    <div class="card"><p class="sm faint">Nothing has landed yet. Changes show up here the moment they reach your phone.</p></div>`;
  return `<button class="backlink" data-action="go" data-view="home">← Today</button>
  <div class="card">
    <h2>Everything that’s landed</h2>
    ${fresh ? `<p class="sm"><b class="warn">${fresh} new</b> since you last opened this page.</p>` : ''}
    ${days.map(day => upRows(day, seen)).join('')}
    <p class="sm faint" style="margin-top:10px">Every change Claude has pushed, newest first — plans, bag changes, rounds, lessons and coaching, plus what changed in the app itself. Tap any row to open what it changed. Dated by the day the change was made. Older entries drop off the bottom once there are ${UPDATE_CAP}; nothing is lost — the change itself lives in the bag, the plan or the card it landed on.</p>
  </div>`;
}

// ----- Today: the three blocks above the existing page (Aug 27 2026, Jack's redesign) -----
// Conditions, the one thing, and the way onto the tee. Everything below them — the stat
// row, round prep, the numbers, the coach tip, the changelog, the return window and the
// data links — keeps the order it already had.
//
// AUG 30 2026, Jack's call: THE NUMBERS AND THE ONE THING SWAPPED PLACES. The four chart
// tiles now sit directly under the weather and the focus sits below Round prep, next to
// the coach tip it belongs with. oneThing() is unchanged and still renders coachFocus()
// over coachSignals() — the same pick Coach leads with — so this is purely where it sits
// on the page, not a change to what the page claims or in what order it decides it.

// The weather, at arm's length in sun: the temperature at display size, the reading under
// it, and the only thing the weather actually changes about his golf in a mono block on
// the right. The arithmetic is playsFactor()'s and is unchanged — roughly 1% of carry per
// 10°F below 70 — and it is TEMPERATURE ONLY, which the card says out loud rather than
// letting a wind reading sitting beside it imply otherwise. A stale reading is shown as
// stale instead of being quietly recomputed: playsFactor() returns null past three hours.
// The reading follows his SAVED fix, not him — see fetchWeather(). That is invisible and
// harmless while the fix is today's, and worth naming the moment it isn't: a temperature
// pulled at yesterday's spot is a different claim from one pulled where he is standing.
const hereOld = () => !!S.here && isoDay(new Date(S.here.ts)) !== today();
function wxCard(){
  const wx = S.weather, f = playsFactor();
  const mins = wx ? Math.round((Date.now() - wx.ts) / 60000) : null;
  const ago = mins == null ? '' : mins < 60 ? `${mins} min ago`
    : `${Math.round(mins / 60)}h ago`;
  const p150 = f ? Math.round(150 / f) : null;
  const d = p150 == null ? null : p150 - 150;
  return `<details class="wx-panel" id="home-conditions">
    <summary data-section-label="Conditions">
      <span class="wx-overview">${wx?`<b>${WX_ICON(wx.code)} ${Math.round(wx.t)}°</b><small>Wind ${Math.round(wx.wind)} mph${f?'':' · stale'}</small>`:'<b>Conditions</b><small>Local weather &amp; playing distance</small>'}</span>
      ${wx?`<span class="wx-playing"><small>${f?'Plays like · temp only':'Update needed'}</small><b>${f?`150 → ${p150} yd`:'Refresh weather'}</b></span>`:''}
    </summary>
    <div class="wx-panel-body">
      <p>${wx?`Updated ${esc(ago)}${hereOld()?` · Location from ${esc(fmtDate(isoDay(new Date(S.here.ts))))}`:''}.`:'Load conditions for your location.'}</p>
      ${wx?`<p>${f?`${d===0?'No distance adjustment at 150 yards':`${d>0?'+':''}${d} yards at 150`} · ${Math.round(wx.t)}°F air. Temperature only; wind is not included.`:'This reading is over 3 hours old. Refresh for a current playing-distance adjustment.'}</p>`:''}
      <div class="wx-actions"><button type="button" data-action="get-weather">${wx?'Refresh weather':'Load weather'}</button>${wx?'<button type="button" data-action="relocate">Change location</button>':''}</div>
    </div>
  </details>`;
}

// The one thing. Not a list — the single finding the ranked board leads with, which is the
// same pick Coach makes (coachFocus over coachSignals), so the top of Today can never
// quietly outrank the rest of the app. It carries its own tier: the 4px rail down the
// side, and a tappable chip that opens what the claim is actually standing on.
function oneThing(){
  const f = coachFocus(coachSignals());
  if(!f) return '';
  const L = f.link;
  return `<div class="card one${rail(f.ev)}">
    ${fold('today-focus','The one thing','',`
    ${evDrawer('ev-onething', 'Evidence', f.ev, f.src)}
    <div class="oneh">${f.h}</div>
    ${expandable(f.b)}
    ${L ? `<div class="linkrow" data-action="${L.a}"${L.view ? ` data-view="${L.view}"` : ''}${
      L.id ? ` data-id="${esc(L.id)}"` : ''}><span class="sm"><b>${esc(L.lab)}</b></span><span class="arr">→</span></div>` : ''}`)}
  </div>`;
}

// ----- Today: The numbers (Aug 30 2026, Jack's call) -----
// EVERYTHING Today counts, in one block. A thin row of four — handicap, courses, and the two
// recovery numbers — over four tiles, in the order a hole is played: the score, then off the
// tee, then into the green, then on it. They were three separate blocks with the start button
// in between; one heading over both is what Jack asked for and it reads as one subject.
//
// SCRAMBLE AND UP & DOWN ARE A PAIR, and the footnote says so because the words do not.
// Jack's definitions, in his own words: "up and down is near green, scramble is errant drive
// safe percentage." So they are the same question asked about two different mistakes — did
// you save the hole from off the FAIRWAY, and did you save it from off the GREEN. Note his
// `scramble` is NOT the standard golf usage, which is up-and-down; that is exactly why the
// line under the row spells both out rather than trusting the labels to carry it.
//
// THE BLOCK SAYS WHICH CARDS IT READ, and that line is not decoration. `areaCards()` flips
// the whole sample from every card to the LIVE cards ONLY the moment 18 live holes exist —
// so finishing one round he logged himself moves every number here at once, by design. Coach
// has always announced that; Today did not, and shipping these numbers without it is exactly
// how Jack came to ask why they had all changed since the last update. A number that moves
// for a good reason still has to say what the reason was.
//
// A tile may carry a SECOND, smaller number (`.sv`) that qualifies its headline one — the
// estimated index under the handicap, bogey-saves under scramble. That is Jack's fix for the
// two-handicaps problem and it generalises: `handicap` and `est. index` are two readings of
// one thing, and as equal tiles they read as a contradiction rather than as a figure and the
// app's own estimate of it. Subordinating one says which is which in a way no amount of
// prose underneath can. So a qualifying number belongs in the tile, small; the paragraph
// below is for what a number MEANS, not for more numbers. Three of them are `gameAreas()` read through `areaCards()` — the SAME
// reader and the same card set Coach uses, so the front page and the coach can never quote
// different fairway percentages at each other. Nothing here counts a hole for itself.
//
// What it replaced, and why, because both were live for weeks before anyone looked:
//   · 5-FT MAKES read "— · needs 2+ entries" — a mat test he has run once, so the tile that
//     led the page had never shown a number. The putting tile answers what it was reaching
//     for and does it off rounds he actually played.
//   · CARRY LADDER was a yardage, not a result: the top of the ladder is a fact about the
//     bag, it lives on Bag, and it does not move between rounds.
//   · CONDITIONS was the weather card immediately above it, said again and smaller. Jack
//     spotted it the moment the swap put the two next to each other, which is the useful
//     lesson: a duplicate is invisible until the two copies are adjacent.
//
// A tile with no data renders a dash and says what would fill it — never a zero, and never
// a hidden tile, for the same reason `sortCourses()` puts nulls last: absent and zero are
// different claims.
// The label comes from AREA_LAB and the value line is formatted exactly as Coach formats
// it, deliberately: these are the same three numbers in two places, and a tile calling it
// "Greens hit" while Coach calls the identical figure "Irons" is how one number quietly
// becomes two. One vocabulary, one reader, one card set.
// `aside` is an optional block for the tile's top-right corner — the space beside the
// label and the headline number, which every tile has and none was using (Jack, Sep 8
// 2026, pointing at it: "where I put the red line we can putt make stats"). It is free
// height: the corner is already as tall as the label, the number and its caption, so
// anything up to about three lines costs the numbers block nothing, and that block ends
// 3px above the tab bar on a 13 mini. Anything taller belongs in a row instead.
function numTile(lab, view, a, empty, extra, aside){
  const head = `<div class="lab">${esc(lab)}</div>
    ${a ? `<div class="big">${esc(a.v)}</div>
           <div class="sub">${esc(a.u)}${a.raw ? ` · ${esc(a.raw)}` : ''}</div>`
        : `<div class="big faint">—</div><div class="sub">${esc(empty)}</div>`}`;
  return `<div class="charttile opens" data-action="go" data-view="${view}">
    ${aside ? `<div class="ptop"><div class="pleft">${head}</div>${aside}</div>` : head}
    ${a ? (extra || '') : ''}
  </div>`;
}
// The ranges he has actually holed from, in the corner. Makes only, and it can never become
// a make rate: that needs putts he MISSED with a distance on them, which died with the
// first-putt field on Sep 8 — see *Putting by distance*. A range with nothing in it does not
// render, the same rule the approach buckets follow, so this is as long as his record is.
function puttMadeAside(st){
  const made = puttRows(st.putts.dist).filter(e => e.made);
  if(!made.length) return '';
  return `<div class="pmade">
    <div class="pml">Made from</div>
    ${made.map(e => `<div class="pmr"><span>${esc(PD[e.k].lab)}</span><b>${e.made}</b></div>`).join('')}
  </div>`;
}

// Which club found the fairway, in the room the Off-the-tee tile already had (Jack's ask,
// Aug 30 2026): "we should add by club so we can see my driver percentage, 2 iron, any club
// I'm hitting on par 4 or par 5s — not par three clubs, those are in greens hit."
//
// That exclusion is free rather than a filter: `fwN` only counts a hole that recorded a
// fairway, and `fw` is omitted on par 3s by design (a par 3 has no fairway to hit, and its
// tee shot IS the approach). So a club used only off par 3s has `fwN === 0` and never
// appears here — which is the rule he stated, enforced by the shape of the data.
//
// Read straight off `scoreStats()`'s `tee` map, the same one the full table on Rounds uses,
// so the tile and that table can never disagree about a club. Capped at four: the tile is a
// glance, and the tile itself opens the full table.
// Greens hit split by what was in his hands (Jack's ask, Aug 30 2026).
//
// THE UNION IS THE POINT. A shot at a green lives in one of two maps: `app` carries the
// approach on a par 4 or 5, and `tee` carries a par 3 — where `TEE_OWNS` hands the green to
// the tee club, because there the tee shot IS the approach. Reading only `app` would silently
// drop every par 3, which is the half of this he asked to see counted here. Nothing is double
// counted: a tee entry only earns `girN` when the hole is a par 3.
//
// THE PW SITS WITH THE IRONS — Jack's call, asked rather than guessed, because it is genuinely
// ambiguous: it is part of the KING TEC 4–PW set AND it anchors the wedge ladder at 44°. The
// wrong choice here would have looked exactly as authoritative as the right one.
//
// FOUR BUCKETS IN CLUB ORDER, Jack's split: woods · 2i–5i · 6i–PW · 50–60°. Long and short
// irons are separated because they are not the same shot — a 4-iron from 200 and a 9-iron from
// 140 have no business sharing a hit rate, and lumping them hid exactly the comparison the row
// exists to make. Labelled by RANGE rather than "Irons"/"Wedges" so they read as a breakdown
// of the tile above rather than as a competing name for it.
//
// The PW sits with the SHORT irons (`6i–PW`) — Jack's call, and the same one he made when
// asked directly: grouped with the irons, not the wedges.
const APPROACH_GROUP = k => {
  if(/wedge$/.test(k)) return 'w';
  const m = /^(\d+)-iron$/.exec(k);
  if(m) return +m[1] <= 5 ? 'l' : 's';
  return k === 'pw' ? 's' : 'x';
};
const APPROACH_LAB = { x:'Woods', l:'2i–5i', s:'6i–PW', w:'50–60°' };
// Longest club to shortest, always — a fixed ladder like PUTT_DIST, never sorted by volume.
const APPROACH_ORDER = ['x', 'l', 's', 'w'];
// The putting breakdown: how many putts a hole takes, and how long the ones he holes are
// (Jack's ask, Sep 8 2026 — "1 putt 2 putt 3 putt %s and make distances if possible").
//
// IT REPLACED A NUMBER THAT READ 100%. The tile led with the share of lags finishing inside
// three feet, and on his first two live rounds that came out 15 of 15 — because 12 of those
// 15 second putts were CONCEDED, and a conceded putt is inside gimme range by definition.
// The figure was arithmetically right and told him nothing: it measured how freely his
// partners give short ones at least as much as how well he lags. A rate that can only come
// out near 100% is not a measurement, and the fix was not to weight it — it was to lead
// with the counts, which are unambiguous, always available, and move with every hole.
//
// FOUR ROWS, AND THAT IS THE WHOLE BUDGET. The numbers block is sized to fit above the fold
// (see *The numbers on Today*), the two bottom tiles share a grid row so the taller one sets
// its height, and Into the green already runs to four. Each extra line costs about 18px of
// the block, and the 13 mini — the tightest viewport — had 8px of headroom to give. The
// first version of this had eight rows and put the block 28-63px past the nav on every
// phone. So the counts get three rows and the make distances get ONE: the longest he holed,
// which is the same fact `madeFrom()` calls out on the round card, in the same words. The
// full distribution lives there and in Putting · by distance on Rounds, where there is room
// for it.
//
// The rows are a share of HOLES PLAYED, not of holes he putted on, so a hole he chipped in
// is correctly none of the three and the three need not sum to 100. Chip-ins are named in
// the read line rather than given a fourth row — a row that only sometimes exists would
// spend the budget the make distance is using.
function puttMadeRows(st){
  const P = st.putts;
  if(!P.holes) return '';
  const pc = n => `${Math.round(n / P.holes * 100)}%`;
  // WHAT SHARE OF HIS MAKES WERE GIVEN — and the denominator is the whole point.
  //
  // `known` is holes whose ending is ON THE CARD: he tapped a made distance, or he tapped
  // Given. It is NOT `P.holes`. Jack, approving this: "First live round didn't have putts
  // made tracking I don't think. Don't let that ruin the stats." He is right, and it would
  // have: a round logged before he was tapping either chip records putt COUNTS and nothing
  // about how the hole ended, so measuring against every hole played would quietly file
  // eighteen unrecorded holes as concessions and print a number far too high.
  //
  // Both halves therefore come off the same population, which is the rule the 171% bug
  // bought (see *Putting by distance*): a hole reaches this row by carrying evidence, never
  // by failing to. A round that recorded no endings contributes nothing and cannot move it.
  const given = P.gim + P.lagIn, known = P.distN + given;
  return `<div class="tclub">
    ${[['1-putt', P.one], ['2-putt', P.two], ['3+ putts', P.three]].map(([lab, n]) => `<div class="tcr">
      <span class="tcn">${esc(lab)}</span>
      <span class="tcv">${pc(n)}</span>
      <span class="tcf">${n}/${P.holes}</span></div>`).join('')}
    ${known ? `<div class="tcr">
      <span class="tcn">Given</span>
      <span class="tcv">${Math.round(given / known * 100)}%</span>
      <span class="tcf">${given}/${known}</span></div>`
      // The empty state is still an instruction rather than a blank — but it takes the SAME
      // one line the row it becomes will take. A wrapping `.tcnote` here ran to three lines
      // and made the no-data case the tallest one on the page, which is how a tile with
      // nothing in it ends up pushing the block past the tab bar.
      : `<div class="tcr"><span class="tcn">Putts made · tap them in</span>
      <span class="tcv">—</span></div>`}
  </div>`;
}
function greenClubRows(st){
  const g = Object.fromEntries(APPROACH_ORDER.map(k => [k, { n:0, hit:0 }]));
  [...st.app.values(), ...st.tee.values()].forEach(e => {
    if(!e.girN) return;
    const b = g[APPROACH_GROUP(e.key)];
    b.n += e.girN; b.hit += e.girHit;
  });
  const rows = APPROACH_ORDER.filter(k => g[k].n);
  if(rows.length < 2) return '';   // one bucket is not a split, it is the headline again
  return `<div class="tclub">${rows.map(k => `<div class="tcr">
    <span class="tcn">${esc(APPROACH_LAB[k])}</span>
    <span class="tcv">${Math.round(g[k].hit / g[k].n * 100)}%</span>
    <span class="tcf">${g[k].hit}/${g[k].n}</span></div>`).join('')}</div>`;
}
function teeClubRows(st){
  const rows = [...st.tee.values()].filter(e => e.fwN)
    .sort((a, b) => b.fwN - a.fwN || b.fwHit - a.fwHit).slice(0, 4);
  // One club is not a split — it would restate the headline underneath itself. Same guard
  // the greens breakdown uses.
  if(rows.length < 2) return '';
  return `<div class="tclub">${rows.map(e => `<div class="tcr">
    <span class="tcn">${esc(clubName(e.key))}</span>
    <span class="tcv">${Math.round(e.fwHit / e.fwN * 100)}%</span>
    <span class="tcf">${e.fwHit}/${e.fwN}</span></div>`).join('')}</div>`;
}
// The indoor rounds already carry TrackMan's own recap tiles. Keep them round by round:
// Ballybunion's two captured scrambling sources conflict, and pooling unlike sources would
// turn that conflict into a confident-looking cumulative percentage. FIR/GIR are shown as
// TrackMan reported them, scramble is TrackMan's standard up-and-down measure, and putting
// is auto-finished — none of the four enters areaCards() or the outdoor record.
function indoorGameStrip(){
  const rows = (S.rounds || []).filter(r => r.sim && r.holes?.length === 18 && Number.isFinite(r.score))
    .map(r => ({ r, t:r.review && r.review.trackman }))
    .filter(x => x.t && Array.isArray(x.t.fairways) && Array.isArray(x.t.gir))
    .sort((a,b) => (b.r.date || '').localeCompare(a.r.date || '') || a.r.score - b.r.score);
  if(!rows.length) return '';
  const pct = pair => pair && pair[1] ? Math.round(pair[0] / pair[1] * 100) + '%' : '—';
  const raw = pair => pair && pair[1] ? `${pair[0]}/${pair[1]}` : '';
  const scramble = t => Array.isArray(t.scramblingCount) && t.scramblingCount[1]
    ? { v:pct(t.scramblingCount), raw:raw(t.scramblingCount) }
    : { v:Number.isFinite(+t.scrambling) ? `${Math.round(+t.scrambling)}%` : '—', raw:'' };
  const pph = (r,t) => Number.isFinite(+t.puttsPerHole) ? (+t.puttsPerHole).toFixed(1)
    : (Number.isFinite(+t.putts) && r.holes.length ? (+t.putts / r.holes.length).toFixed(1) : '—');
  return `<button class="indoornums" data-action="session-category" data-kind="sim" aria-label="Open indoor round statistics">
    <span class="indoor-head"><b>Indoor game ${provBadge('sim')}</b><em>${rows.length} full round${rows.length===1?'':'s'}</em><i>→</i></span>
    ${rows.map(({r,t}) => {
      const sc = scramble(t);
      return `<span class="indoor-row"><span class="indoor-course"><b>${esc(r.course)}</b><em>${esc(r.score)}</em></span>
        <span class="indoor-grid">
          <span><b>${pct(t.fairways)}</b><small>Off tee · ${raw(t.fairways)}</small></span>
          <span><b>${pct(t.gir)}</b><small>Into green · ${raw(t.gir)}</small></span>
          <span><b>${sc.v}</b><small>Up &amp; down${sc.raw ? ` · ${sc.raw}` : ''}</small></span>
          <span><b>${pph(r,t)}</b><small>Putts / hole</small></span>
        </span></span>`;
    }).join('')}
    <span class="indoor-foot">TrackMan round recaps · scramble is its up-and-down measure · putting was auto-finished</span>
  </button>`;
}
// A compact window into the bay record on Today. The full analysis belongs to Cumulative;
// this is its front-door summary, not another tally. It reads the same reviewed full-day
// cohort as bayView(), so missing-distance rows and clear mishits stay excluded and
// same-club blocks stay combined. Nothing here enters outdoor scoring or the bag ladder.
function bayNumbersStrip(){
  const latest = baysFor('swing')[0];
  if(!latest) return '';
  const day = bayDayData(latest.b);
  let groups = [];
  let usable = 0;
  if(day && day.usable){
    groups = day.clubs || [];
    usable = day.usable;
  }else{
    groups = ((latest.b.detail || {}).rangeShots || []).map(g => ({ ...g, shots:struckShots(g) }));
    usable = groups.reduce((n,g) => n + (g.shots || []).length, 0);
  }
  const shots = groups.flatMap(g => g.shots || []);
  const vals = key => shots.map(s => s[key]).filter(v => v != null && Number.isFinite(+v)).map(Number);
  const avg = xs => xs.length ? xs.reduce((a,b) => a+b, 0) / xs.length : null;
  const paths = vals('path');
  const ftps = shots.map(s => s.ftp != null && Number.isFinite(+s.ftp) ? +s.ftp
    : (s.face != null && Number.isFinite(+s.face) && s.path != null && Number.isFinite(+s.path) ? +s.face - +s.path : null))
    .filter(v => v != null && Number.isFinite(v));
  const path = avg(paths);
  const ftp = avg(ftps);
  const clubs = new Set(groups.map(g => clubCanon(g.club)).filter(Boolean)).size;
  const deg = v => v == null ? '—' : `${v >= 0 ? '+' : ''}${v.toFixed(1)}°`;
  return `<button class="baynums" data-action="session-category" data-kind="cumulative" aria-label="Open cumulative bay statistics">
    <span class="baynums-head"><b>The Bay ${provBadge('bay')}</b><em>${esc(fmtDate(latest.b.date))}</em><i>→</i></span>
    <span class="baynums-grid">
      <span><b>${usable || '—'}</b><small>usable shots</small></span>
      <span><b>${clubs || '—'}</b><small>clubs</small></span>
      <span><b>${deg(path)}</b><small>mean path · n=${paths.length}</small></span>
      <span><b>${deg(ftp)}</b><small>face–path · n=${ftps.length}</small></span>
    </span>
    <span class="baynums-foot">Latest reviewed range day · indoor evidence only · never changes outdoor stats</span>
  </button>`;
}
function theNumbers(){
  const C = areaCards();
  const { areas: A, st, sg } = gameAreas(C.cards);
  const scored = realRounds().filter(r => r.score);
  const last = scored.slice(-1)[0];
  const simFull = S.rounds.filter(r => r.sim && r.holes?.length === 18 && Number.isFinite(r.score));
  const latestSim = simFull.slice(-1)[0]; // most recently added full simulator card; play date may be unknown
  const idx = estIndex();
  const miss = st.fw.n - st.fw.hit;
  const pc = (n, d) => d ? Math.round(n / d * 100) + '%' : '—';
  return `
  <section class="nums">
  <h2>The numbers</h2>
  <div class="rowgrid">
    ${(() => {
      const list = S.courses.filter(c => !c.bucket), n = coursesWithCards(list);
      // The band is the link: the big number is his list, the small one is how much of it
      // this app has a card for — which moves the first time he logs a round somewhere new.
      return `<div class="stat opens" data-action="go" data-view="rounds" data-seg="courses">
        <div class="v">${list.length}</div><div class="l">Courses</div>${
        // Short enough not to wrap at 320px, where a second line in one tile pushes the
        // whole numbers block past the fold — the row is only as short as its tallest card.
        n ? `<div class="sv">${n} logged</div>` : ''}</div>`;
    })()}
    <div class="stat"><div class="v">${esc(S.profile.handicap)}${meaningBtn('handicap')}</div><div class="l">Handicap ${provBadge(provOfProfile())}</div>${
      // The small number is the app's own estimate off his cards, and when there isn't one
      // the band says how far off it is rather than going blank — a tile that silently
      // drops a row is how "why has this never moved" becomes a question he has to ask.
      idx != null ? `<div class="sv">${idx.toFixed(1)} est.</div>`
        : `<div class="sv">${indexBasis().n} of 3 rated</div>`}</div>
    <div class="stat"><div class="v">${pc(st.fw.saved, miss)}</div><div class="l">Scramble</div>${
      miss ? `<div class="sv">${pc(st.fw.bogey, miss)} bogey</div>` : ''}</div>
    <div class="stat"><div class="v">${A.short ? esc(A.short.v) : '—'}</div><div class="l">Up &amp; down</div>${
      sg.chances ? `<div class="sv">${pc(sg.bogey, sg.chances)} up &amp; 2</div>` : ''}</div>
  </div>
  <div class="rowgrid g2">
    <div class="charttile opens" data-action="go" data-view="rounds" data-seg="cards">
      <div class="lab">Round scores</div>
      <div class="scorepair"><div class="big">${last ? esc(last.score) : '<span class="faint">—</span>'}</div>
      <div class="simscore" title="Latest added full simulator score; ${simFull.length} full rounds" aria-label="Simulator: latest added full round ${latestSim ? esc(latestSim.score) : 'unavailable'}; ${simFull.length} full rounds">SIM <b>${latestSim ? esc(latestSim.score) : '—'}</b> · ${simFull.length}</div></div>
      <div class="sub">On-course · ${realRounds().length} logged</div>
      <div class="trend" style="color:var(--btext)">${spark(scored.map(r => r.score), 24)}</div></div>
    ${numTile(AREA_LAB.tee, 'rounds', A.tee, 'no tee shots logged yet', teeClubRows(st))}
    ${numTile(AREA_LAB.app, 'rounds', A.app, 'no greens logged yet', greenClubRows(st))}
    ${numTile(AREA_LAB.putt, 'putting', A.putt, 'no putts logged yet', puttMadeRows(st), puttMadeAside(st))}
  </div>
  <p class="sm faint" style="margin-top:8px">${C.cards.length ? `<b>Read off ${
    C.ev === 'live'
      ? `your ${C.liveCards.length} live round${C.liveCards.length === 1 ? '' : 's'} — ${C.liveHoles} holes you tapped in standing on them${
          C.setAside ? `, with ${C.setAside} older card${C.setAside === 1 ? '' : 's'} set aside` : ''}`
      : `${C.cards.length} card${C.cards.length === 1 ? '' : 's'} on record — ${C.allHoles} holes`}.</b> ` : ''}${miss
    ? `<b>Scramble</b> is par or better after a missed fairway (${st.fw.saved} of ${miss}); <b>up &amp; down</b> is the same question off a missed green. The small figure under each is the tier below \u2014 par or bogey. `
    : 'Scramble fills in once a card records a missed fairway. '}Off the same cards Coach reads — tap any tile for the detail behind it.</p>
  ${indoorGameStrip()}
  ${bayNumbersStrip()}
  </section>`;
}

// The way onto the tee, at the size of the decision. One button, which is a START when
// there is no round on the go and a RESUME when there is — the same tap for the same
// intention, exactly like the TEE button in the tab bar. The discard link only exists on
// the resume face, because there is nothing to discard on the other one.
function startRound(){
  const L = S.live;
  if(L){
    const t = liveThru(L), h = L.holes[L.cur];
    return `<button class="bigbtn" data-action="live-new">
      <span class="bb-l">Resume your round<em>${esc(L.course)}</em></span>
      <span class="bb-r">${t.n ? `${t.over > 0 ? '+' : ''}${t.over} THRU ${t.n} ›` : `HOLE ${h ? h.n : 1} ›`}</span></button>
    <div class="bbfoot"><button class="btn ghost tiny" data-action="live-discard">Discard this round</button></div>`;
  }
  // "Card ready" is a claim about the scorecards on file, so it is only made where there
  // are some — otherwise the first course he types gets eighteen placeholder par 4s and
  // the card check screen says so.
  const ready = coursesWithLayout().length;
  return `<button class="bigbtn" data-action="live-new">
    <span class="bb-l">Play a live round<em>One screen a hole · saves on every tap</em></span>
    <span class="bb-r">${ready ? 'CARD READY ›' : 'NEW CARD ›'}</span></button>`;
}

// ----- Caddie HQ workspace (v200): navigation and presentation only -----
// All figures below read the same underlying helpers as their complete detail views.
// Never write back a summary, a range carry, or a UI preference to the golf record.
let hqSearchCache=null;
const hqTrail=[];
let hqHasRendered=false,hqGoingBack=false;
function hqIcon(name){
  const paths={
    arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
    range:'<path d="M4 20h16M6 17V5l12 4-12 4"/><circle cx="16" cy="18" r="2"/>',
    trend:'<path d="M4 4v16h16M7 15l5-5 4 3 5-7M17 6h4v4"/>',
    bag:'<path d="M7 9h10l-1 12H8L7 9ZM9 9V3H6M13 9V2h4M16 12h3v6h-3"/>',
    round:'<rect x="4" y="4" width="16" height="17" rx="3"/><path d="M8 2v4m8-4v4M4 10h16M8 14h3m3 0h2M8 17h3"/>',
    focus:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m10 12 2 2 4-5"/>',
    film:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4V8Z"/>',
    book:'<path d="M12 5v16M3 3l9 2 9-2v16l-9 2-9-2V3Z"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  };
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name]||paths.arrow}</svg>`;
}
function hqAttrs(act){
  const fields={action:act.a,view:act.v??act.view,seg:act.seg,id:act.id,i:act.i,kind:act.kind,
    club:act.club,metric:act.metric,prov:act.prov,value:act.value,unit:act.unit,target:act.target};
  return Object.entries(fields).filter(([,v])=>v!=null).map(([k,v])=>`data-${k}="${esc(String(v))}"`).join(' ');
}
function hqFeature(icon,title,copy,act){
  return `<button type="button" class="hq-feature" ${hqAttrs(act)}><span class="hq-feature-icon">${hqIcon(icon)}</span><span><b>${esc(title)}</b><small>${esc(copy)}</small></span><span class="hq-feature-arrow">${hqIcon('arrow')}</span></button>`;
}
function hqActivityRows(rows){
  const labels={range:'Range day',sim:'Simulator round',outdoor:'Course round',film:'Swing film'};
  return `<div class="hq-activity-list">${rows.map(x=>`<button type="button" class="hq-activity" data-action="${esc(x.action)}" data-i="${x.i}">
    <span class="hq-activity-icon hq-kind-${x.kind}">${hqIcon(x.kind==='range'?'range':x.kind==='film'?'film':'round')}</span>
    <span class="hq-activity-body"><span class="hq-activity-meta">${esc(labels[x.kind]||x.kind)} · ${esc(x.date?fmtDate(x.date):'Date not recorded')}</span><b class="hq-activity-title">${esc(x.title)}</b><span class="hq-activity-meta">${esc(x.sub||'Open the complete record')}</span></span>
    <span class="hq-activity-stat">${hqIcon('arrow')}</span></button>`).join('')}</div>`;
}
function golfPlusEntry(){
  return `<a class="gp-open" href="./?today=golfplus"><span class="gp-brand">GOLF<span>+</span></span><span class="gp-title">Putting dashboard</span><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></a>`;
}
function hqOverview(){
  const rows=allDayRows(),range=rows.find(r=>r.kind==='range'),latest=rows.find(r=>r.kind==='sim'||r.kind==='outdoor');
  const rangeDay=range?bayDayData(S.bays[range.i]):null,round=latest?S.rounds[latest.i]:null;
  const outdoor=realRounds().length,indoor=(S.rounds||[]).filter(r=>r.sim).length;
  const metric=(value,label,note,act)=>`<button type="button" class="hq-metric" ${hqAttrs(act)}><span class="hq-metric-label">${esc(label)}</span><b class="hq-metric-value">${esc(String(value))}</b><span class="hq-metric-note">${esc(note)}</span></button>`;
  return `<div class="hq-dashboard">
  <button type="button" id="openToday" onclick="window.openCaddieToday()" style="background:#164d3b;color:#fffdf6;border:0;border-radius:14px;padding:12px 16px;min-height:46px;font:700 15px system-ui;width:100%;display:flex;justify-content:space-between;align-items:center;grid-column:1/-1"><span>Today</span><span>Stats &amp; Studio →</span></button>
    <section class="hq-hero" aria-label="Your golf overview">
      <div class="hq-kicker">JACK'S GOLF WORKSPACE <span class="hq-badge">PERSONAL</span></div>
      <h2 class="hq-title" data-no-fold>Your game.<br>A clearer picture.</h2>
      <p class="hq-subtitle">See what changed. Know what to practice. Take it to the course.</p>
      <div class="hq-hero-actions"><button class="hq-btn" data-action="live-new">${hqIcon('range')}${S.live?'Resume your round':'Start a round'}</button><button class="hq-btn hq-btn-secondary" data-action="open-course-prep">${hqIcon('round')}Explore courses</button><button class="hq-btn hq-btn-secondary" data-action="open-links">${hqIcon('round')}Play Links</button></div>
      <div class="hq-metrics">
        ${metric(S.profile.handicap??'—','Profile handicap',PROV[provOfProfile()]?.lab||'Profile record',{a:'go',v:'numbers'})}
        ${metric(rangeDay?.usable??'—','Usable range shots',range?`Latest: ${fmtDate(range.date)} · ${rangeDay?.clubs.length??0} clubs`:'No range day recorded',range?{a:'open-bay',i:range.i}:{a:'session-category',kind:'range'})}
        ${metric(round?.score??'—','Latest round',latest?`${latest.kind==='sim'?'Simulator':'On course'} · ${latest.date?fmtDate(latest.date):'date unknown'}`:'No score recorded',latest?{a:'open-round',i:latest.i}:{a:'go',v:'rounds'})}
        ${metric(activeBagCount(),'Clubs in play','14-club limit · equipment & history',{a:'go',v:'bag'})}
      </div>
      ${golfPlusEntry()}
      <p class="hq-hero-record">Your record: ${outdoor} course rounds · ${indoor} simulator rounds · ${(S.sessions||[]).length} film sessions</p>
    </section>
    <div class="hq-overview-grid">
      <section class="hq-panel"><h2>Your latest activity</h2><div>${rows.length?hqActivityRows(rows.slice(0,4)):'<p class="hq-section-note">Your range days, rounds and film will appear here as you add them.</p>'}<button class="hq-text-link" data-action="session-category" data-kind="days">Open the full activity log ${hqIcon('arrow')}</button></div></section>
      <section class="hq-panel hq-progress"><h2>Make the next session count</h2><div><p class="hq-section-note">Follow the evidence from your last session into your next one.</p><div class="hq-feature-grid">
        ${hqFeature('trend','Progress & trends','Carry, delivery and every club over time',{a:'session-category',kind:'cumulative'})}
        ${hqFeature('bag','Know your bag','Playing distances, setups and club history',{a:'go',v:'bag'})}
        ${hqFeature('focus','Your coaching plan','What to work on and how to measure it',{a:'hq-route',v:'coach',target:'sim-practice'})}
      </div></div></section>
    </div>
    <div class="hq-section-intro"><span class="hq-kicker">THE COMPLETE PICTURE</span><p>Your numbers, conditions, insights and tools—every detail is still here.</p></div>
  </div>`;
}
function hqProgressIntro(){
  const rows=allDayRows(),range=rows.filter(r=>r.kind==='range'),films=rows.filter(r=>r.kind==='film');
  return `<section class="hq-dashboard hq-workspace-intro"><div class="hq-kicker">TURN REPS INTO PROGRESS</div><h2 class="hq-title" data-no-fold>Every session builds the picture.</h2><p class="hq-subtitle">Start with a day. Follow a club over time. Take a focused test into your next practice.</p>
    <div class="hq-feature-grid hq-feature-grid-three">
      ${hqFeature('round','Activity log',`${range.length} range entries · ${films.length} film sessions · all your rounds`,{a:'session-category',kind:'days'})}
      ${hqFeature('trend','Progress & trends','Your complete history, patterns and next steps',{a:'session-category',kind:'cumulative'})}
      ${hqFeature('focus','Build a practice plan','A measured TrackMan session from your own data',{a:'hq-route',v:'coach',target:'sim-practice'})}
    </div><div class="hq-lab-intro"><h3>Explore your game</h3><p>Open any lab in one tap. All film, plans, tests and takeaways stay together.</p></div>
  </section>`;
}
function hqBagIntro(){
  const gaming=S.clubs.filter(c=>c.status==='gaming'||c.status==='ordered');
  const setupCount=gaming.length;
  return `<section class="hq-dashboard hq-workspace-intro"><div class="hq-kicker">EQUIPMENT WITH EVIDENCE</div><h2 class="hq-title" data-no-fold>Your bag, connected.</h2><p class="hq-subtitle">${activeBagCount()} of 14 clubs in play · ${setupCount} equipment entries. Open a club for its setup, playing distance and full history.</p></section>`;
}
function hqBagLinks(){
  return `<section class="hq-dashboard hq-bag-links"><div class="hq-feature-grid">
    ${hqFeature('trend','Every club over time','Compare full-day measurements and source sessions',{a:'session-category',kind:'cumulative'})}
    ${hqFeature('bag','Equipment decisions','Your tests, comparisons and outstanding calls',{a:'go',v:'decisions'})}
  </div></section>`;
}
function hqRoundIntro(){
  const recent=allDayRows().filter(r=>r.kind==='outdoor'||r.kind==='sim').slice(0,3);
  return `${window.CaddieCoursePrep?.teaser() || ''}<section class="hq-panel hq-round-latest"><h2>Pick up where you left off</h2><div>${hqActivityRows(recent)}<div class="hq-hero-actions"><button class="hq-btn" data-action="live-new">${S.live?'Resume your round':'Start a live round'} ${hqIcon('arrow')}</button><button class="hq-btn hq-btn-secondary" data-action="hq-route" data-view="rounds" data-seg="cards" data-target="round-log">Log a completed round</button></div></div></section>`;
}
function hqExplore(){
  const item=(kind,label,description,act)=>({kind,label,description,act});
  return [
    item('Your workspace','Overview','Latest activity, key numbers and your next move',{a:'go',v:'home'}),
    item('Your workspace','My bag','Clubs, carries, settings, bench and full club history',{a:'go',v:'bag'}),
    item('Your workspace','Progress & trends','Cumulative measurements, delivery patterns and next steps',{a:'session-category',kind:'cumulative'}),
    item('Your workspace','Practice Lab','Swing and gear experiments: lower hands, batch by batch',{a:'go',v:'practicelab'}),
    item('Your workspace','Activity log','Every range day, simulator round, course round and film',{a:'session-category',kind:'days'}),
    item('Play & improve','Start or resume a round','Live hole-by-hole logging and scoring',{a:'live-new'}),
    item('Play & improve','Rounds & scorecards','Your complete scoring record and analytics',{a:'go',v:'rounds',seg:'cards'}),
    item('Play & improve','GOLF+ Putting','VR rounds, tournament leaders, strokes gained and Stroke Lab',{a:'open-golfplus'}),
    item('Play & improve','Links · the course game','Fly the hole and play with your own bag',{a:'open-links'}),
    ...(window.CADDIE_PREP_COURSES || []).map(c=>item('Play & improve',c.shortName+' · Course Prep',c.holes.length+' holes, Google 3D, targets and your club distances',{a:'open-course-prep',course:c.id})),
    item('Play & improve','Course plans','Personal tee strategy, holes and preparation',{a:'go',v:'rounds',seg:'prep'}),
    item('Play & improve','Courses','Every course, rating, record and bucket-list stop',{a:'go',v:'rounds',seg:'courses'}),
    item('Play & improve','Practice planner','Generate and track a Golf Lounge TrackMan session',{a:'hq-route',v:'coach',target:'sim-practice'}),
    item('Play & improve','Drill bench','Practice you can do with your equipment',{a:'go',v:'drills'}),
    item('Your labs','Swing lab','Film, launch-monitor data, faults, plans and speed',{a:'go',v:'swing'}),
    item('Your labs','Short-game lab','Wedges, chipping, bunkers and scoring shots',{a:'go',v:'shortgame'}),
    item('Your labs','Putting lab','Stroke, pace, short-putt tests and routines',{a:'go',v:'putting'}),
    item('Your labs','Mental game','Focus, routines, round debriefs and triggers',{a:'go',v:'mental'}),
    item('Your labs','Swing positions','Body checkpoints from address through finish',{a:'go',v:'positions'}),
    item('Your record & tools','Coaching library','Lessons, saved progress, streaks and action list',{a:'hq-route',v:'coach',target:'coach-library'}),
    item('Your record & tools','Numbers & definitions','Every metric, its source and what it means',{a:'go',v:'numbers'}),
    item('Your record & tools','Evidence timeline','Trace a finding back to its original record',{a:'go',v:'timeline'}),
    item('Your record & tools','Equipment decisions','Comparisons, tests and buying decisions',{a:'go',v:'decisions'}),
    item('Your record & tools','Data & backup','Export, import, settings and update checks',{a:'go',v:'data'}),
    item('Your record & tools','What’s new','Every published app change and data update',{a:'go',v:'landed'}),
  ];
}
function hqSearch(query){
  const normalize=s=>String(s||'').toLowerCase().replace(/\b(\d)\s*w\b/g,'$1 wood').replace(/\b(\d)\s*i\b/g,'$1 iron').replace(/\b(\d)\s*h\b/g,'$1 hybrid').replace(/[^a-z0-9]+/g,' ').trim();
  const concise=s=>{const text=String(s||'');return text.length>100?text.slice(0,97).replace(/\s+\S*$/,'')+'…':text;};
  if(!hqSearchCache){
    const historyKeys=[...new Set((S.carries||[]).map(c=>clubCanon(c.club)).concat((S.bays||[]).flatMap(b=>(b.detail?.rangeShots||[]).map(g=>clubCanon(g.club)))))] .filter(Boolean);
    const activity=allDayRows().map(r=>({kind:'Activity',label:`${concise(r.title)} · ${r.date?fmtDate(r.date):'date unknown'}`,description:r.sub,haystack:`${r.title} ${r.date||''} ${r.kind} ${r.sub||''}`,act:{a:r.action,i:r.i}}));
    const index=searchIndex(S).map(row=>{
      if(row.act.a==='open-bay'){
        const source=S.bays[row.act.i];
        return {...row,kind:'Source sessions',label:concise(row.label),description:`${source.date?fmtDate(source.date):'Date unknown'} · original source only`,act:{...row.act,a:'open-bay-source'}};
      }
      return {...row,label:concise(row.label)};
    });
    hqSearchCache=[...hqExplore(),...activity,...index,
      ...historyKeys.map(club=>({kind:'Club history',label:clubCanonLabel(club)+' · full history',description:'Every captured metric, source session and recorded day',haystack:club+' '+clubCanonLabel(club)+' carry total speed launch apex spin face path smash history',act:{a:'club-history',club}}))];
  }
  const normalized=normalize(query),words=normalized.split(' ').filter(Boolean),seen=new Set();
  const dates=String(query||'').match(/\b\d{4}-\d{2}-\d{2}\b/g)||[];
  const clubs=normalized.match(/\b\d+ (?:wood|iron|hybrid)\b/g)||[];
  const hasWord=(hay,word)=>/^\d+$/.test(word)?(' '+hay+' ').includes(' '+word+' '):hay.includes(word);
  if(!words.length)return hqExplore();
  return hqSearchCache.map(row=>{
    const raw=row.label+' '+(row.description||'')+' '+(row.haystack||''),label=normalize(row.label),hay=normalize(raw);
    const match=dates.every(date=>raw.includes(date))&&clubs.every(club=>(' '+hay+' ').includes(' '+club+' '))&&words.every(w=>hasWord(hay,w));
    return {...row,_score:match?words.reduce((n,w)=>n+(hasWord(label,w)?3:1),0)+(row.kind==='Club history'?3:0):0};
  }).filter(row=>{
    if(!row._score)return false;
    const act=row.act,key=['open-round','open-session','open-bay','open-bay-source'].includes(act.a)?act.a+':'+act.i:row.label+'|'+JSON.stringify(act);
    if(seen.has(key))return false;seen.add(key);return true;
  }).sort((a,b)=>b._score-a._score).map(({_score,...row})=>({...row,description:row.description||(row.act?.value!=null?`${row.act.value}${row.act.unit?' '+row.act.unit:''} · ${row.act.prov||row.kind}`:row.kind+' · open the complete record')}));
}
function hqUpdateShell(){
  let parent={home:'home',bag:'bag',clubhistory:'bag',putterhistory:'bag',game:'game',practicelab:'game',sessions:'game',bay:'game',swing:'game',shortgame:'game',putting:'game',mental:'game',positions:'game',session:'game',rounds:'rounds',round:'rounds',courseprep:'rounds',links:'rounds',briefing:'rounds',live:'rounds',coach:'coach',drills:'coach',shelf:'coach',lesson:'coach'}[current.view]||'home';
  if(current.view==='briefing'){
    const plan=S.briefings.find(b=>b.id===current.arg);
    const course=plan&&(S.courses.some(c=>c.name.toLowerCase()===String(plan.course||'').toLowerCase())||S.rounds.some(r=>courseMatches(r.course,plan.course)));
    if(plan&&!plan.date&&!course){parent='game';$('#pageTitle').textContent='Game plan';$('#pageTag').textContent=plan.course||'Your standing practice plan.';}
  }
  const labels={home:'Overview',bag:'Bag',game:'Progress',rounds:'Rounds',coach:'Coach'};
  const breadcrumb=$('#hqBreadcrumb');
  if(breadcrumb)breadcrumb.innerHTML=`<button type="button" data-action="go" data-view="${parent}">${labels[parent]}</button>${current.view!==parent?`<span aria-hidden="true">/</span><span aria-current="page">${esc($('#pageTitle').textContent)}</span>`:''}`;
  const back=$('#hqBack');if(back)back.hidden=!hqTrail.length;
  document.querySelectorAll('#nav button[data-view]').forEach(button=>{
    const active=button.dataset.view===parent;button.classList.toggle('on',active);
    if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  });
}
function home(){return hqOverview()+`<div class="hq-legacy">${homeDetail()}</div>`;}
// The original overview remains intact below the new digest, with all values and actions.
function homeDetail(){
  // Aug 30 running order (Jack's swap), restored in v117 after v116 replaced it.
  // v149: weather + The numbers lead. Shortcuts / search sit below, not above.
  // v148: every-club remaining/best-5 and path+face lanes are Cumulative, not Today.
  const dl = daysLeft(S.settings.returnDeadline);
  const pending = pendingReturn();
  const picks = pickedLessons().slice(0,1);
  return `
  ${wxCard()}
  ${theNumbers()}
  ${startRound()}

  ${(() => {
    const p = coursePlans();
    const next = [...p.up, ...p.standing, ...p.past][0];
    const rest = p.up.length + p.standing.length + p.past.length - (next ? 1 : 0);
    return `<div class="card">
      <h2>Round prep</h2>
      ${next ? planRow(next)
      : `<p class="sm">Playing somewhere soon? Tell Claude the course and day — a briefing built for <i>your</i> game (tee strategy, key holes, lay-up numbers off your ladder, greens notes) lands here before the round. Your standing plans (Swing Focus, Swing Positions, Swing Thoughts) live in the <b>Swing</b> lab, and the at-home training lives in <b>Coach</b>.</p>`}
      ${rest > 0 ? `<div class="linkrow" data-action="go" data-view="rounds" data-seg="prep">
        <span class="sm"><b>All round prep</b> · ${rest} more plan${rest === 1 ? '' : 's'} on file</span><span class="arr">→</span></div>` : ''}
      ${S.live ? '' : `<div class="linkrow" data-action="live-new">
        <span><b>Play a live round</b><br><span class="sm">Tap each hole in as you go — clubs, fairways, greens, putts</span></span><span class="arr">→</span></div>`}
      <div class="linkrow" style="border-bottom:none;padding-bottom:0"
        data-action="cheat-open" data-disc="${next ? 'prep' : 'swing'}">
        <span><b>⚡ Cheat sheet</b><br><span class="sm">The pre-round read — course, swing, short game, putting, mental</span></span><span class="arr">→</span></div>
    </div>`;
  })()}

  ${oneThing()}

  ${picks.length ? `<div class="card">
    <h2>From your coach today</h2>
    ${picks.map(p => tipHTML(p)).join('')}
    <button class="btn ghost tiny" data-action="go" data-view="coach">All lessons →</button>
  </div>` : ''}

  ${whatsNew()}

  ${sessionShortcuts()}
  <div class="home-quicklinks" role="group" aria-label="Quick navigation">
    <button class="btn ghost" data-action="go" data-view="bag">My Bag</button>
    <button class="btn ghost" data-action="go" data-view="drills">Practice Drills</button>
    <button class="btn ghost" data-action="go" data-view="rounds" data-seg="prep">Round Prep</button>
    <button class="btn" data-action="go" data-view="live">${S.live?'Resume Round':'Start Round'}</button>
  </div>
  ${todaySearch()}

  ${!pending ? '' : `
  <div class="card">
    <h2>Putter return window</h2>
    <h3>${dl===null ? 'Deadline not set' : dl + ' days left on the ' + esc(pending.name)}</h3>
    <p class="sm">${dl===null
      ? `<span class="warn">Deadline unknown</span> — the ${esc(pending.name)} is still returnable and nothing here knows until when. Find the receipt, confirm the window with the shop, and set it below.`
      : S.settings.deadlineEstimated ? '<span class="warn">Estimated deadline</span> — confirm the real one with the shop and update it below.' : 'Deadline confirmed.'}</p>
    <div class="formrow" style="margin-top:8px">
      <div><label>Deadline</label><input type="date" id="deadlineInput" value="${esc(S.settings.returnDeadline||'')}"></div>
      <div style="align-self:end"><button class="btn ghost" data-action="save-deadline">Save deadline</button></div>
    </div>
    <p class="sm" style="margin-top:8px"><button class="btn tiny burg" data-action="go" data-view="decisions">Open the decision tracker →</button></p>
  </div>`}

  <div class="card flat">
    <div class="linkrow" data-action="go" data-view="numbers"><b>Numbers</b><span class="arr">→</span></div>
    <div class="linkrow" data-action="go" data-view="timeline"><b>Evidence</b><span class="arr">→</span></div>
    <div class="linkrow" data-action="go" data-view="decisions"><b>Decisions</b><span class="arr">→</span></div>
    <div class="linkrow" data-action="go" data-view="data"><b>Data & backup</b><span class="arr">→</span></div>
  </div>`;
}

function tipHTML(p){
  const read = S.lessonsRead.includes(p.l.id);
  return `<div class="tipcard" data-action="open-lesson" data-id="${p.l.id}" style="cursor:pointer">
    <div class="src">${esc(p.l.shelf)} · ${p.l.min} min read${read?' · read ✓':''}</div>
    <h4>${esc(p.l.title)}</h4>
    <p class="sm">${esc(p.l.body.slice(0,140))}…</p>
    <div class="why">Why you're seeing this: ${esc(p.why)}.</div>
  </div>`;
}

// ----- Bag -----
// Order the bag the way it sits in real life: driver → woods → hybrids →
// irons → wedges → putter, then by loft within each category.
const CAT_RANK = { wood:0, hybrid:1, iron:2, wedge:3, putter:4, ball:5, other:6 };
// Feeds write a club's own loft either way, 19.5 or "13.5°", and both count.
function ownLoft(c){
  const m = /\d+(?:\.\d+)?/.exec(c.loft ?? '');
  return m ? +m[0] : null;
}
const loftText = c => /°/.test(c.loft) ? String(c.loft) : `${c.loft}°`;
// The spec as written, except for a loft he has corrected since: a feed that changes only
// `loft` leaves the old figure standing at the front of the sentence.
function clubSpecText(c){
  const spec = String(c.spec || ''), own = ownLoft(c);
  const lead = /^\s*~?(\d+(?:\.\d+)?)\s*°\s*(?:\([^)]*\)\s*)?(?:·\s*|$)/.exec(spec);
  if(own == null || !lead || +lead[1] === own) return spec;
  return [loftText(c), spec.slice(lead[0].length)].filter(Boolean).join(' · ');
}
function clubLoft(c){
  const own = ownLoft(c);
  if(own != null) return own;
  const deg = ((c.spec || '') + ' ' + (c.name || '')).match(/(\d+(?:\.\d+)?)\s*°/);
  if(deg) return parseFloat(deg[1]);
  const iron = (c.name || '').match(/(\d+)\s*-?\s*iron/i);   // "2-iron" sorts ahead of the 4–PW set
  if(iron) return 15 + parseInt(iron[1], 10) * 3.5;
  return 999;
}
const bagSort = (a, b) => (CAT_RANK[a.cat] ?? 5) - (CAT_RANK[b.cat] ?? 5) || clubLoft(a) - clubLoft(b);
// The mono type label down the left of a roster row. It is read off the club's OWN NAME
// wherever the name says what the club is ("Utility 2-iron" → UTILITY, "5-wood" → 5-WOOD),
// and off its loft where the name doesn't, so nothing here is a classification invented on
// the club's behalf. Anything unrecognised falls back to the category, which is data.
function clubType(c){
  const n = c.name || '';
  if(c.cat === 'putter') return 'PUTTER';
  if(c.cat === 'wedge') return c.loft ? `${c.loft}° WEDGE` : 'WEDGE';
  if(/mini\s*driver/i.test(n)) return 'MINI DRIVER';
  if(/driver/i.test(n)) return 'DRIVER';
  const wood = n.match(/(\d+)\s*-?\s*wood/i);
  if(wood) return `${wood[1]}-WOOD`;
  if(/utility/i.test(n)) return 'UTILITY';
  const hybrid = n.match(/\b(\d+)\s*-?\s*(?:hybrid|h)\b/i);
  if(hybrid) return hybrid[1] + 'H';
  const iron = n.match(/(\d+)\s*-?\s*iron/i);
  if(iron) return `${iron[1]}-IRON`;
  if(c.cat === 'iron') return 'IRONS';
  return String(c.cat || 'club').toUpperCase();
}
// The Vokey shorthand, composed out of the club's real loft and its real spec string —
// "50.08F" is loft, bounce and grind, and every one of those three is on `S.clubs`. Where
// the spec doesn't carry a bounce and a grind (every club that isn't a wedge), this is
// simply the loft, and where there is no loft either it is the spec as written.
function wedgeSpec(c){
  const m = /(\d+(?:\.\d+)?)\s*°?\s*bounce\s*·?\s*([A-Z]+)\s*grind/i.exec(c.spec || '');
  return m && c.loft ? `${c.loft}.${String(Math.round(+m[1])).padStart(2, '0')}${m[2].toUpperCase()}` : null;
}
// The loft line, and it will only print a loft it can actually SOURCE. `clubLoft()` guesses
// one from the iron number so the bag can be sorted, which is fine for an ordering and a
// lie about a club: the KING TEC utility comes out of it at 22° when the record says ~17°.
// So: the club's own `loft`, else a degree figure written in its spec, else the ladder
// row's loft, else the spec's own first phrase. A putter's spec carries a LIE angle rather
// than a loft, and an iron SET has no single loft at all — both are named, not numbered.
function clubSpecLine(c){
  const head = () => (c.spec || '').split('·')[0].replace(/\(.*?\)/g, '').trim().toUpperCase();
  const w = wedgeSpec(c);
  if(w) return w;
  if(c.cat === 'putter') return [head() || 'PUTTER', c.length || ''].filter(Boolean).join(' · ');
  if(ownLoft(c) != null) return loftText(c);
  const deg = ((c.spec || '') + ' ' + (c.name || '')).match(/(\d+(?:\.\d+)?)\s*°/);
  if(deg && clubType(c) !== 'IRONS') return `${deg[1]}°`;
  const row = carryRow(c);
  if(row && row.loft) return String(row.loft);
  return head();
}
// A bag club, joined to its row on the carry ladder. `clubAbbr()` is the app's existing
// authority for turning a club name into a short key, so running it over both sides is a
// join the app already trusts everywhere else rather than a new piece of string-matching —
// and it is deliberately strict: an abbreviation that fell through to the name-slice
// fallback is not a match, and the iron SET matches nothing, which is right, because it
// spans seven ladder rows and no single one of them is "the irons".
const ABBR_OK = /^(Mini|Dr|PW|\d+i|\d+°|\d+W|\d+H)$/;
// Hyphens are spelling, not meaning: the bag says "5-wood" and the ladder says "5 wood".
// Normalised here rather than in clubAbbr(), which is what every saved card's club chip
// renders through and is not worth disturbing for a join.
const abbrOf = n => clubAbbr(String(n || '').replace(/[-–—]/g, ' '));
function carryRow(c){
  if(c.cat === 'wedge' && c.loft) return S.carries.find(x => x.club === `${c.loft}° wedge`) || null;
  const k = abbrOf(c.playingClub || c.name);
  if(!ABBR_OK.test(k)) return null;
  return S.carries.find(x => abbrOf(x.club) === k) || null;
}
const ladderLoft = row => { const m = /(\d+(?:\.\d+)?)/.exec(row.loft || ''); return m ? +m[0] : null; };
// Two clubs within a degree and a half of each other on the ladder are fighting for one
// number — the classic gapping trap, and in this bag a live question rather than a general
// one. It is arithmetic over the ladder's own lofts, so it says nothing the data doesn't.
// Two measured rows can say the overlap in the unit that actually decides it. The loft
// flag is arithmetic and says nothing about distance — which is exactly the mini-driver vs
// 2-iron question, two clubs 1.5° apart and four inches of shaft different. Where both rows
// carry a measured number the app can finally answer it instead of raising it.
function ladderGapYds(a, b){
  // The number the row SHOWS, not the one the bay offered — where he has kept his own figure
  // over a measured one, the yards he plays are his. A row with no `meas` yields nothing:
  // a gap between a measurement and an estimate is not a measured gap.
  const v = r => (r && r.meas && r.carry != null ? r.carry : null);
  const av = v(a), bv = v(b);
  return av != null && bv != null ? Math.abs(av - bv) : null;
}
function ladderOverlap(row){
  const i = S.carries.indexOf(row), l = ladderLoft(row);
  if(i < 0 || l == null) return null;
  return [S.carries[i - 1], S.carries[i + 1]].find(o => {
    const ol = o ? ladderLoft(o) : null;
    return ol != null && Math.abs(ol - l) <= 1.5;
  }) || null;
}
// The status pill. Every state here is something the club's own record SAYS, never a read
// of its notes: a closed return window is `returnWindow:false`, an unmeasured carry is a
// null on the ladder row, an overlap is two ladder lofts inside a degree and a half. A club
// with none of them in play is simply in the bag.
function clubPill(c){
  const mismatch = c.cat === 'putter' && c.flow === 'toe' && S.profile.stroke === 'SBST';
  if(mismatch) return ['MISMATCH', 'p-burg'];
  if(c.returnWindow === true) return ['IN RETURN WINDOW', 'p-gold'];
  if(c.returnWindow === false) return ['DECIDED', 'p-burg'];
  if(c.status === 'ordered') return ['ON ORDER', 'p-gold'];
  if(c.status === 'wishlist') return ['SCOUTING', 'p-gold'];
  if(c.status !== 'gaming') return ['BENCHED', 'p-plain'];
  const row = carryRow(c);
  if(row && row.carry == null) return ['UNMEASURED', 'p-gold'];
  if(row && ladderOverlap(row)) return ['OVERLAP', 'p-gold'];
  return ['IN PLAY', 'p-green'];
}
// The roster row: what it is, what it is, what it measures, and where it stands.
function clubRow(c){
  if(c.status === 'backup') return benchRow(c);
  const [pill, pcls] = clubPill(c);
  const row = carryRow(c);
  const mismatch = c.cat === 'putter' && c.flow === 'toe' && S.profile.stroke === 'SBST';
  const ov = row ? ladderOverlap(row) : null;
  return `<div class="crow">
    <div class="ct">${esc(clubType(c))}</div>
    <div class="cm">
      <div class="cn">${esc(c.name)}</div>
      <div class="cs">${esc(clubSpecLine(c))}${row && row.carry != null ? ` · carries ${row.carry}` : ''}${
        row && row.carry == null ? ' · carry unmeasured' : ''}</div>
      ${Array.isArray(c.activeMembers) ? `<p class="sm">Active: ${c.activeMembers.map(esc).join(', ')}</p>` : ''}
      ${clubNote(c)}
      ${['gaming','ordered'].includes(c.status) && physicalClubCount(c)>0 ? `<div class="formrow" style="margin-top:8px">${rosterMembers(c) ? `<select aria-label="Iron to remove" id="bench-${esc(c.id)}">${rosterMembers(c).map(m=>`<option value="${esc(m)}">${esc(m)}</option>`).join('')}</select>` : ''}<button class="btn" data-action="bench-club" data-id="${esc(c.id)}">Remove from bag</button></div>` : ''}

      ${c.futureFit ? futureFitReference(c.futureFit) : ''}
          ${c.pingAdapter ? pingHybridReference(c.pingAdapter) : ''}
      ${mismatch ? `<p class="sm warn">Toe-flow head on your straight (SBST) stroke — see Decisions.</p>` : ''}
      ${ov ? `<p class="sm faint">Sits ${Math.abs(ladderLoft(ov) - ladderLoft(row)).toFixed(1)}° off the
        ${esc(ov.club)} on the ladder.${(() => { const g = ladderGapYds(row, ov);
          return g == null ? '' : g <= 8
            ? ` Measured, they carry <b>${g} yards apart</b> — so this one is real, not just loft arithmetic.`
            : ` Measured, they carry <b>${g} yards apart</b>, so the flag is loft and not distance.`; })()}</p>` : ''}
      ${c.cat === 'wedge' && c.status === 'gaming'
        ? `<div class="meter grn" title="groove life"><span style="width:${groovePct(c)}%"></span></div>
           <div class="sm faint">Groove life ${groovePct(c)}% · ${c.rounds || 0} rounds</div>` : ''}
    </div>
    <div class="cp"><span class="pill ${pcls}">${esc(pill)}</span></div>
  </div>`;
}
// Bench uses the full card width on phones; rarely needed fields stay out of the scan.
function benchRow(c){
  const physical=physicalClubCount(c)>0;
  const full=activeBagCount()+physicalClubCount(c)>14;
  const mismatch=c.cat==='putter' && c.flow==='toe' && S.profile.stroke==='SBST';
  const details=[clubNote(c),
    c.futureFit ? futureFitReference(c.futureFit) : '',
    c.pingAdapter ? pingHybridReference(c.pingAdapter) : '',
    mismatch ? '<p class="sm warn">Toe-flow head on your straight (SBST) stroke — see Decisions.</p>' : '',
    Array.isArray(c.activeMembers) && c.activeMembers.length ? `<p class="sm">Set: ${c.activeMembers.map(esc).join(', ')}</p>` : ''
  ].join('');
  const button=`<button class="btn bench-add" data-action="start-club" data-id="${esc(c.id)}">Add to bag</button>`;
  return `<div class="bench-item" data-club-id="${esc(c.id)}">
    <div class="bench-heading"><div class="bench-name"><div class="cn">${esc(c.name)}</div><div class="cs">${esc(clubSpecLine(c) || clubType(c))}</div></div>
      ${physical && !full ? button : ''}</div>
    ${physical && full ? `<details class="bench-swap"><summary>Swap into bag</summary><div class="bench-swap-fields"><label for="restore-${esc(c.id)}">Replace a club</label><select id="restore-${esc(c.id)}"><option value="">Choose a starter</option>${replacementOptions().map(o=>`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select>${button}</div></details>` : ''}
    ${physical ? `<div class="bench-label" id="restore-label-wrap-${esc(c.id)}" hidden><label for="restore-label-${esc(c.id)}">Club label for shot tracking</label><input id="restore-label-${esc(c.id)}" placeholder="e.g. 4H or 7-iron"></div><p class="sm warn bench-error" id="restore-error-${esc(c.id)}" role="status" hidden></p>` : ''}
    ${c.cat==='putter' ? `<button class="btn ghost tiny" data-action="putter-history" data-id="${esc(c.id)}">Full putter history →</button>` : ''}
    ${details ? `<details class="bench-notes"><summary>Club details${mismatch ? ' · stroke fit note' : ''}</summary>${details}</details>` : ''}
    <details class="bench-sold" id="sell-${esc(c.id)}"><summary>Mark as sold</summary>
      <p class="sm">Gone for good? It leaves the bench and every club list. Its shots, rounds and saved carries stay in your history, and you can undo this below.</p>
      <button class="btn bench-sell" data-action="sell-club" data-id="${esc(c.id)}">Sold — remove for good</button></details>
  </div>`;
}
// Sold is a fact he states (v268): the record leaves every club list, the history it made stays.
const soldText = c => `Sold ${c.name} — off the bench for good. Its shots, rounds and saved carries stay in the history.`;
function sellClub(id){
  const c = S.clubs.find(x => x.id === id && x.status === 'backup');
  if(!c) return false;
  c.status = 'sold'; c.soldDate = today();
  S.bagHistory.unshift({ date: today().slice(0,7).replace('-','–'), text: soldText(c) });
  return true;
}
function unsellClub(id){
  const c = S.clubs.find(x => x.id === id && x.status === 'sold');
  if(!c) return false;
  const i = S.bagHistory.findIndex(h => h.text === soldText(c));
  if(i >= 0) S.bagHistory.splice(i, 1);
  c.status = 'backup'; delete c.soldDate;
  return true;
}
function soldList(sold){
  if(!sold.length) return '';
  return `<details class="bench-soldlist" id="bag-sold"><summary>Sold · ${sold.length}</summary>
    ${sold.map(c => `<div class="bench-solditem"><div class="bench-name"><div class="cn">${esc(c.name)}</div>
      <div class="cs">${c.soldDate ? 'Sold ' + esc(fmtDate(c.soldDate)) : 'Sold'}</div></div>
      <button class="btn ghost tiny" data-action="unsell-club" data-id="${esc(c.id)}">Move back to bench</button></div>`).join('')}
  </details>`;
}
// ----- Grinds & bounce -----
// The one explanatory block in the bag, and it is here because the three wedges are three
// deliberately different tools and nothing on the card said so. The letters and bounces are
// read out of `S.clubs` — his real Vokey specs — and the copy explains what those numbers
// mean, which is knowledge about wedges rather than a claim about his game. The one claim
// about his game is the closing note, and it says it is UNMEASURED, because it is.
const GRIND_LORE = {
  ATS:['All-Terrain Standard', 'TaylorMade’s four-way camber handles square and open-face shots across a range of lies. The slightly wider sole adds forgiveness. Test its bunker and partial-shot carry before assigning distances.', 'CHIPS · PITCHES · BUNKERS'],
  F:['Full sole', 'The sweeper. A full, unrelieved sole with the most material behind the leading edge — it resists digging on a square face and a shallow strike. Built for full swings, which is what this club mostly gets.', 'FULL SWINGS · SQUARE FACE'],
  S:['Sole grind, trailing-edge relief', 'The workhorse. Heel and trailing edge trimmed just enough to sit down on a slightly open face without the leading edge lifting. Mid bounce, so it works on firm and normal turf alike — the reason it can take full shots, half shots and bunker shots all day.', 'DO-EVERYTHING · FULL TO OPEN'],
  M:['Crescent, heel-toe-trailing relief', 'The creative one. Material removed from heel, toe and trailing edge so the face can open wide, lie flat, and slide under the ball without the leading edge rising. Low bounce, so it wants a shallow attack and firm-to-normal turf — it punishes a steep, digging strike.', 'FLOPS · SPLASH · OPEN FACE'],
  K:['Widest sole, highest bounce', 'The widest, highest-bounce sole Vokey makes. A bunker specialist for soft sand and fluffy lies — it refuses to dig, which is exactly why it is clumsy off a tight fairway.'],
  D:['Crescent with high bounce', 'The M shape with the bounce turned up. Made for a steep, digging attack angle: the relief lets you open it, and the bounce keeps a steep strike from burying.'],
  L:['Fully relieved, very low bounce', 'The most relieved sole in the range. Firm turf and tight lies only, and it demands a shallow, precise strike — a low-handicap tool with almost no margin.'],
  T:['Narrow tour sole, low bounce', 'A narrow, tour-shaped low-bounce sole. Similar brief to the L, made for players who slide the club rather than dig it.'],
};
// Bands are inclusive of their top figure and matched in order, so an 8° sole reads LOW and
// a 12° reads MID — which is how a fitter would call them, and how Jack's three land.
const BOUNCE_BANDS = [
  ['LOW · 4–8°', 'Firm turf, tight lies, a shallow attack. Less protection from a fat strike.', 4, 8],
  ['MID · 8–12°', 'The all-conditions band. Forgiving on both turf types and out of sand.', 8, 12],
  ['HIGH · OVER 12°', 'Soft turf, fluffy sand, a steep attack. Skids rather than digs — and can bounce off firm ground into the middle of the ball.', 12, 99],
];
// "50°→108 · PW→122": the wedges on his ladder with the carry he plays, shortest first.
const wedgeCarries = () => S.carries.filter(r => r.carry != null && /^(PW|\d+°)$/.test(clubAbbr(r.club)))
  .sort((a, b) => a.carry - b.carry).map(r => `${clubAbbr(r.club)}→${r.carry}`).join(' · ');
const wedgeNames = ws => { const l = ws.map(w => `${w.loft}°`); return l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`; };
function grindsCard(wedges){
  const benched = S.clubs.filter(c => c.cat === 'wedge' && c.loft && c.status === 'backup').sort((a, b) => a.loft - b.loft);
  const mine = wedges.map(w => {
    const m = /(\d+(?:\.\d+)?)\s*°?\s*bounce\s*·?\s*([A-Z]+)\s*grind/i.exec(w.spec || '');
    return m ? { w, bounce:+m[1], g:m[2].toUpperCase() } : null;
  }).filter(Boolean);
  if(!mine.length) return '';
  const band = b => BOUNCE_BANDS.findIndex(([, , lo, hi]) => b >= lo && b <= hi);
  return `
  <p class="sm"><b>Bounce</b> describes how the sole resists digging. <b>Grind</b> describes its shape
    and how it plays when the face opens. Your active ${wedges.length === 1 ? 'wedge is the' : 'wedges are'} ${wedgeNames(wedges)}.</p>
  ${mine.map(x => `<div class="grind">
    <div class="gl">${esc(x.g)}</div>
    <div class="gm">
      <div class="gs">${esc(x.w.loft ? `${x.w.loft}°` : '')} · ${x.bounce}° BOUNCE${
        wedgeSpec(x.w) ? ` · ${esc(wedgeSpec(x.w))}` : ''}</div>
      <div class="gn">${esc(GRIND_LORE[x.g] ? GRIND_LORE[x.g][0] : 'Grind')}</div>
      <p class="sm">${esc(GRIND_LORE[x.g] ? GRIND_LORE[x.g][1] : '')}</p>
      ${GRIND_LORE[x.g] && GRIND_LORE[x.g][2] ? `<div class="gu">${esc(GRIND_LORE[x.g][2])}</div>` : ''}
    </div>
  </div>`).join('')}
  <div class="bbands">${BOUNCE_BANDS.map(([lab, body], i) => {
    const here = mine.filter(x => band(x.bounce) === i);
    return `<div class="bband">
      <div class="bl">${esc(lab)}</div>
      <p class="sm">${esc(body)}</p>
      <div class="bm ${here.length ? '' : 'none'}">${here.length
        ? esc(here.map(x => `your ${x.w.loft}°`).join(' · ')) : 'nothing of yours here'}</div>
    </div>`; }).join('')}
  <div class="goldnote">
    <div class="gnl">What this cannot tell you</div>
    <p class="sm">How ${wedges.length === 1 ? 'this sole fits' : 'these soles fit'} your strike from grass and sand still has to be tested.${
      benched.length ? ` The ${wedgeNames(benched)} on your bench keep${benched.length === 1 ? 's its' : ' their'} sessions in your history.` : ''}</p>
  </div>`;
}
// ----- The carry ladder -----
// Bars against a fixed 300-yard scale, so the shape of the ladder is the shape of the bag
// and every row shares one axis. Three rules the design turns on: the CARRY LIVES IN ITS
// OWN COLUMN and never inside the bar (an editable number laid over a coloured bar is
// unreadable in sun and untappable with a thumb); a null carry draws NO BAR at all, because
// a guessed length is a measurement claim; and the ESTIMATED badge appears only while
// `S.carriesCalibrated` is false — once he has calibrated, saying otherwise would be a lie
// about his own numbers.
const LADDER_MAX = 300;
// ----- Where a ladder number came from (Sep 11 2026) -----
// A row is `{club, loft, carry}` and says nothing about its own provenance, which was
// honest while every figure on it was a guess and becomes a LIE the moment a measured
// number lands beside an estimate: 241 off a radar and 205 off nothing look identical.
// `meas` is the record of what produced it — and never the authority. His calibrated
// number stays the one the app plays off; where the two differ the row shows both and he
// takes the measured one with a tap. See `carry-update` in applyFeed().
//
// The caption only appears once SOMETHING is measured. Before that the whole-ladder gold
// note already says every row is an estimate, and thirteen rows each repeating it would be
// 13px of noise a page tall.
function ladderBadge(row){
  const m = row.meas;
  const kind = provOfCarry(row);
  const liveKind = kind === 'offer' ? (S.carriesCalibrated ? 'on-course' : 'estimated') : kind;
  if(!liveKind && !m) return '';
  const meta = [];
  if(m && m.n) meta.push('n=' + m.n);
  if(m && m.date) meta.push(fmtDate(m.date));
  if(m && m.cons != null) meta.push('Consistency ' + m.cons + ' · not SD');
  if(m && m.sd != null) meta.push('SD ±' + oneDecimal(m.sd));
  if(m && m.ball) meta.push(m.ball);
  if(m && m.spin === 'estimated') meta.push('spin est.');
  if(m && m.norm && !/\b70\s*°?F/i.test(m.norm)) meta.push('norm unconfirmed');
  return `<div class="lprov">${liveKind ? provBadge(liveKind) : ''}${meaningBtn('carry')}${
    meta.length ? `<span class="lmeas">${esc(meta.join(' · '))}</span>` : ''}</div>`;
}
// The one place the two numbers meet. A measured figure he has not accepted is an offer,
// not a correction — so it renders beside his own with the arithmetic visible and a button,
// rather than replacing it and hoping he notices.
function ladderOffer(row, i){
  const m = row.meas;
  if(!m || m.carry == null || m.carry === row.carry) return '';
  const lead = row.carry == null ? `the bay says ${m.carry}`
    : `${S.carriesCalibrated ? 'yours' : 'ladder'} ${row.carry} · the bay says ${m.carry}`;
  return `<span class="lmeas offer">${provBadge('offer')}${meaningBtn('meas.carry')}${lead}
    <button class="btn ghost tiny" data-action="use-bay-carry" data-i="${i}">use ${m.carry}</button></span>`;
}
function ladderCard(){
  const rows = orderedCarries();
  const pf = playsFactor();
  const anyMeas = S.carries.some(c => c.meas);
  return `
  ${anyMeas || S.carriesCalibrated ? '' : `<div class="goldnote">
    <div class="gnl">Estimated · not calibrated</div>
    <p class="sm">No number here has been measured yet — they are starting points for your game.
      Edit any row as a real carry comes in from the range or the course.</p>
  </div>`}
  ${anyMeas ? `<p class="sm faint" style="margin-top:6px">Every row now says where its number
    came from. A measured one carries the date, how many shots it averages, the spread, and
    the ball it was hit with — which is what decides whether it transfers to the course.</p>` : ''}
  <div class="ladr">${rows.map((c, position) => {
    const i = S.carries.indexOf(c);
    const next = rows[position + 1];
    const gap = next && c.carry && next.carry ? c.carry - next.carry : null;
    const badge = ladderBadge(c);
    const offer = ladderOffer(c, i);
    return `<div class="lgrp"><div class="lrow">
      <span class="lc">${esc(clubAbbr(c.club))}</span>
      <span class="lb">${c.carry != null
        ? `<i style="width:${Math.min(100, Math.round(c.carry / LADDER_MAX * 100))}%"></i>`
        : '<em>unmeasured</em>'}</span>
      <span class="lv"><input data-carry="${i}" inputmode="numeric" value="${c.carry ?? ''}" placeholder="—">${
        pf && c.carry ? `<b>${Math.round(c.carry * pf)} today</b>` : ''}</span>
      <span class="lg ${gap !== null && (gap >= 15 || gap <= 5) ? 'wide' : ''}">${
        gap !== null ? `${gap}` : '·'}</span>
    </div>${badge}${offer}</div>`; }).join('')}</div>
  <div class="lfoot"><span>0</span><span>${LADDER_MAX} yd scale</span></div>
  <button class="btn ghost tiny" data-action="save-carries">Save carries</button>
  ${pf ? `<p class="sm faint" style="margin-top:8px">"Today" = carry adjusted for ${Math.round(S.weather.t)}°F air (${
    pf > 1 ? '+' : ''}${((pf - 1) * 100).toFixed(1)}%).</p>` : ''}
  <div class="goldnote">
    <div class="gnl">The ladder IS the roster</div>
    <p class="sm">This list is what the live logger offers you off the tee and into the green, so
      it stays as long as the bag is — a club leaving or joining is a ladder change as much as a
      bag change. Gap column: <b>15 yd or more</b> is a hole in the bag, <b>5 or less</b> is two
      clubs fighting for one number.</p>
    <p class="sm">A <b>measured</b> row was read off a launch monitor and carries its date, its
      shot count and its spread. It is still an indoor number off a mat, and the carry is
      computed from measured launch rather than watched to the ground — so your own cards stay
      the check on it.</p>
  </div>`;
}
function rosterMembers(c){
  if(Array.isArray(c.activeMembers)) return c.activeMembers;
  const set = (c.name || '').match(/\b([3-9])\s*[–-]\s*PW\b/i);
  return set ? [...Array.from({length:10-Number(set[1])},(_,i)=>(Number(set[1])+i)+'-iron'),'PW'] : null;
}
function physicalClubCount(c){
  if(['ball','other'].includes(c.cat)) return 0;
  const members = rosterMembers(c);
  return members ? members.length : 1;
}
function activeBagCount(){
  return S.clubs.filter(c=>['gaming','ordered'].includes(c.status)).reduce((n,c)=>n+physicalClubCount(c),0);
}
function replacementOptions(){
  return S.clubs.filter(c=>['gaming','ordered'].includes(c.status) && physicalClubCount(c)>0).flatMap(c=>{
    const members=rosterMembers(c);
    return members ? members.map(m=>({value:c.id+'|'+m,label:m+' · '+c.name})) : [{value:c.id,label:c.name}];
  });
}
function benchClub(id, member){
  const c=S.clubs.find(c=>c.id===id && ['gaming','ordered'].includes(c.status));
  if(!c) return false;
  const members=rosterMembers(c);
  if(member && (!members || !members.includes(member))) return false;
  const rows=member ? S.carries.filter(row=>clubCanon(row.club)===clubCanon(member)) :
    members ? S.carries.filter(row=>members.some(m=>clubCanon(m)===clubCanon(row.club))) : [carryRow(c)].filter(Boolean);
  if(member){
    c.activeMembers=members.filter(m=>m!==member);
    if(!c.activeMembers.length) c.status='backup';
    S.clubs.push({id:uid(),name:c.name.split(' · ')[0]+' '+member,cat:c.cat,status:'backup',rounds:0,
      playingClub:member,spec:'From '+c.name,note:'Removed from the active bag. Previous shot history is retained.',savedCarries:rows});
  }else{c.status='backup';c.savedCarries=rows;}
  S.carries=S.carries.filter(row=>!rows.includes(row));
  return true;
}
// Roster and playable ladder are separate stores: manual additions must populate both.
function addManualClub(club, label = '', replacement = ''){
  const [id,member]=replacement.split('|');
  const outgoing=id ? S.clubs.find(c=>c.id===id && ['gaming','ordered'].includes(c.status)) : null;
  if(id && (!outgoing || (member && !rosterMembers(outgoing)?.includes(member)))) return 'Choose an active club to replace';
  const active=['gaming','ordered'].includes(club.status);
  const removed=outgoing ? (member ? 1 : physicalClubCount(outgoing)) : 0;
  if(active && activeBagCount()-removed+physicalClubCount(club)>14) return '14 clubs maximum, including putter. Choose a club to replace or save this one to the bench.';

  const raw = club.name + ' ' + (club.spec || '');
  const canon = clubCanon(raw);
  const inferred = /\b[3-9]\s*[–-]\s*PW\b/i.test(raw) ? '' :
    (/^\d+H$/.test(canon) ? canon.replace('H', '-hybrid') :
    /^\d+i$/.test(canon) ? canon.replace('i', '-iron') :
    /^\d+W$/.test(canon) ? canon.replace('W', ' wood') :
    /^\d+°$/.test(canon) ? canon + ' wedge' :
    canon === 'Dr' ? 'Driver' : canon === 'Mini' ? 'Mini Driver' : canon === 'PW' ? 'PW' : '');
  const playing = label ? (/^\d+H$/i.test(label) ? label.slice(0,-1) + '-hybrid' : label) : inferred;
  const members = rosterMembers(club);
  if(active && ['wood','hybrid','iron','wedge'].includes(club.cat) && !playing && !members) return 'Add a playing label, such as 4H or 7-iron, so this club appears in shot logging.';
  if(outgoing && active) benchClub(id,member);
  if(active && members) members.forEach(m=>{
    if(!S.carries.some(c=>clubCanon(c.club)===clubCanon(m))) S.carries.push({club:m,loft:'',carry:null});
  });
  if(playing && ['wood','hybrid','iron','wedge'].includes(club.cat)){
    club.playingClub = playing;
    if(['gaming','ordered'].includes(club.status) && !S.carries.some(c => clubCanon(c.club) === clubCanon(playing))){
      S.carries.push({club:playing, loft:club.loft ? club.loft + '°' : '', carry:null});
    }
  }
  S.clubs.push(club);
  return null;
}
// Reuse the validated add/replace transaction, retaining the existing equipment identity.
function startClub(id, replacement = '', playingLabel = ''){
  const original = S.clubs.find(c=>c.id===id && c.status==='backup');
  if(!original || physicalClubCount(original)===0) return 'Choose a benched club.';
  const club = {...original, status:'gaming'};
  const saved = original.savedCarries || [];
  const legacyIron = /([3-9]-iron|PW)$/.exec(original.name || '');
  const label = playingLabel || original.playingClub || (saved.length===1 ? saved[0].club : legacyIron ? legacyIron[1] : '');
  const error = addManualClub(club, label, replacement);
  if(error) return error;
  // addManualClub appends the same ID only after validation succeeds.
  S.clubs.splice(S.clubs.indexOf(original), 1);
  saved.forEach(row=>{
    const index=S.carries.findIndex(c=>clubCanon(c.club)===clubCanon(row.club));
    if(index>=0) S.carries[index]={...row};
    else S.carries.push({...row});
  });
  delete club.savedCarries;
  return null;
}
// One physical club per scan row, joined to the existing saved carry (never a copy).
// ----- Club notes (v271) -----
// Notes are the paper trail of a club and run to paragraphs. The scan shows: optional
// fact tiles (`noteKeys`), ONE summary line (`noteGist`, else the opening sentence,
// clipped), and the full text folded under "Full notes" — split into short paragraphs at
// each ALL-CAPS lead-in. Nothing is dropped; the note itself is never rewritten.
function clubNote(c){
  const t = String(c.note || '').trim();
  const keys = Array.isArray(c.noteKeys) ? c.noteKeys.filter(k => k && k.k && k.v) : [];
  if(!t && !keys.length) return '';
  let line = c.noteGist || splitLead(t)[0];
  if(!c.noteGist && line.length > 150) line = line.slice(0, 140).replace(/\s+\S*$/, '') + '…';
  const tiles = keys.length ? `<div class="clubkeys">${keys.map(k => `<div class="ck${k.s === 'warn' ? ' warn' : ''}">
      <span class="ckl">${esc(k.k)}</span><b>${esc(k.v)}</b>${k.n ? `<span class="ckn">${esc(k.n)}</span>` : ''}</div>`).join('')}</div>` : '';
  const paras = t.replace(/([.!?])\s+(?=(?:[A-Z][A-Z0-9'’.]+\s+)+[A-Z][A-Z0-9'’.]*[\s:])/g, '$1\n\n');
  const more = t && (c.noteGist || t.length > line.length + 2)
    ? `<details class="more" id="clubnote-${esc(c.id)}"><summary>Full notes</summary>${prose(paras, 'sm')}</details>` : '';
  return `${tiles}${line ? `<p class="sm">${esc(line)}</p>` : ''}${more}`;
}
function compactBag(lineup){
  const entries = lineup.flatMap(c => {
    const members = rosterMembers(c);
    return (members || [null]).map(member => ({c, member,
      row: member ? S.carries.find(r => clubCanon(r.club) === clubCanon(member)) : carryRow(c)}));
  }).sort((a,b) => {
    const rank = e => e.c.cat === 'putter' ? 2 : physicalClubCount(e.c) === 0 ? 3 : e.row?.carry == null ? 1 : 0;
    return rank(a)-rank(b) || (b.row?.carry ?? 0)-(a.row?.carry ?? 0);
  });
  const pf=playsFactor();
  return `<p class="sm faint bag-hint">Carry · yards · longest first. Tap a club to edit or see details.</p>
    <div class="bag-scan">${entries.map(({c,member,row},position)=>{
      const i=row ? S.carries.indexOf(row) : -1;
      const next=entries[position+1]?.row;
      const gap=row?.carry != null && next?.carry != null ? row.carry-next.carry : null;
      const label=member ? clubAbbr(member) : c.cat==='putter' ? 'Putter' : row ? clubAbbr(row.club) : clubType(c);
      const name=member ? c.name.split(' · ')[0] : c.name;
      const spec=member ? row?.loft || '' : clubSpecLine(c);
      return `<details class="bag-item" id="bag-club-${esc(c.id)}-${esc(member || '')}">
        <summary><span class="bag-key">${esc(label)}</span><span class="bag-model"><b>${esc(name)}</b><small>${esc(spec)}${c.status==='ordered' ? ' · On order' : ''}</small></span>
        <span class="bag-distance"><b>${row?.carry ?? '—'}</b><small>${row ? row.carry == null ? 'pending' : 'yd carry' : c.cat==='putter' ? 'putter' : ''}</small></span><span class="bag-chevron" aria-hidden="true">⌄</span></summary>
        <div class="bag-detail">
          ${row ? `<label for="bag-carry-${i}">Playing carry · yards</label><div class="formrow"><input id="bag-carry-${i}" aria-label="${esc(label)} carry in yards" data-carry="${i}" inputmode="numeric" value="${row.carry ?? ''}" placeholder="Unmeasured"><button class="btn ghost tiny" data-action="save-carries">Save carry</button></div>
          ${gap != null ? `<p class="sm">${gap} yd to ${esc(clubAbbr(next.club))}${gap>=15 ? ' · wide gap' : gap<=5 ? ' · similar distance' : ''}</p>` : ''}
          ${pf && row.carry ? `<p class="sm">${Math.round(row.carry*pf)} yd today · adjusted for air temperature</p>` : ''}
          ${ladderBadge(row)}${ladderOffer(row,i)}` : ''}
          ${row || member ? `<button class="btn ghost tiny" data-action="club-history" data-club="${esc(clubCanon(member || row.club))}" data-from="bag">Full ${esc(label)} history →</button>` : ''}
          ${c.cat==='putter' && !member ? `<button class="btn ghost tiny" data-action="putter-history" data-id="${esc(c.id)}">Full putter history →</button>` : ''}
          <p class="sm">${esc(clubSpecText(c))}</p>
          ${clubNote(c)}
          ${c.futureFit ? futureFitReference(c.futureFit) : ''}
          ${c.pingAdapter ? pingHybridReference(c.pingAdapter) : ''}
          ${c.cat==='putter' && c.flow==='toe' && S.profile.stroke==='SBST' ? '<p class="sm warn">Toe-flow head on your straight (SBST) stroke — see Decisions.</p>' : ''}
          ${c.cat==='wedge' ? `<p class="sm">Groove life ${groovePct(c)}% · ${c.rounds || 0} rounds</p>` : ''}
          ${physicalClubCount(c)>0 ? `<button class="btn ghost tiny" data-action="bench-club" data-id="${esc(c.id)}" ${member ? `data-member="${esc(member)}"` : ''}>Remove ${esc(label)} from bag</button>` : ''}
        </div>
      </details>`;
    }).join('')}</div>`;
}
// v288 — Compare clubs (Jack, Nov 4: "pull up multiple clubs to compare the sim stats").
// A READER over swingEvolutionRows(): the same retained-shot blocks as Swing evolution and
// club history (mishits and distance-dash rows already out). Shot blocks only; summary-only
// records are not averaged in. Teed blocks count only for the driver (everything else is
// hit off the deck at the sim). The picked clubs are a UI choice in their own key.
const CMP_KEY = 'caddiehq_compare_v1';
function cmpPrefs(){
  try{ const v = JSON.parse(localStorage.getItem(CMP_KEY) || 'null'); if(v && Array.isArray(v.clubs)) return v; }catch(e){}
  return null;
}
function cmpSave(v){ try{ localStorage.setItem(CMP_KEY, JSON.stringify(v)); }catch(e){} }
const CMP_ROWS = [['carry','Carry','yd',0],['roll','Roll','yd',0],['total','Total','yd',0],['apex','Peak height','ft',0],
  ['bs','Ball speed','mph',1],['cs','Club speed','mph',1],['smash','Smash','',2],['la','Launch','°',1],
  ['spin','Spin','rpm',0],['path','Club path','°',1],['ftp','Face to path','°',1]];
function compareClubData(src){
  const all = swingEvolutionRows(), out = new Map();
  for(const [club, rows] of all){
    let shot = rows.filter(r => !r.summary && (club === 'Dr' || !/teed/i.test((r.label||'')+' '+(r.setup||''))));
    if(!shot.length) continue;
    const latest = shot[0].date;
    if(src !== 'all') shot = shot.filter(r => r.date === latest);
    const v = {};
    for(const [k] of CMP_ROWS){
      if(k === 'roll') continue;
      let sum = 0, n = 0;
      for(const r of shot){ const m = r.values[k]; if(m && m.n){ sum += m.value * m.n; n += m.n; } }
      if(n) v[k] = {value:sum/n, n};
    }
    if(v.carry && v.total) v.roll = {value:v.total.value - v.carry.value, n:Math.min(v.carry.n, v.total.n)};
    const dates = [...new Set(shot.map(r => r.date))].sort();
    out.set(club, {v, dates, n:v.carry?.n || 0, index:shot[0].index});
  }
  return out;
}
function compareCard(){
  const pref = cmpPrefs() || {};
  const src = pref.src === 'all' ? 'all' : 'latest';
  const data = compareClubData(src);
  const keys = cumulativeClubKeys(data);
  if(keys.length < 2) return '';
  // Keep a saved selection usable when a session's cue groups are combined.
  if(pref.clubs){
    const mapped=[...new Set(pref.clubs.map(k=>!data.has(k)&&data.has(clubCanon(k))?clubCanon(k):k))];
    if(JSON.stringify(mapped)!==JSON.stringify(pref.clubs)){pref.clubs=mapped;cmpSave(pref);}
  }
  let pick = (pref.clubs || []).filter(k => data.has(k));
  if(!pref.clubs) pick = keys.filter(k => ['3H','5W'].includes(k)).length === 2 ? ['3H','5W'] : keys.slice(0,2);
  pick = keys.filter(k => pick.includes(k));
  const inBag = k => (S.carries || []).some(c => clubCanon(c.club) === k);
  const chips = keys.map(k => `<button class="chip cmp-chip${pick.includes(k)?' on':''}" data-action="cmp-toggle" data-club="${esc(k)}" aria-pressed="${pick.includes(k)}">${esc(k)}${inBag(k)?'':' ·out'}</button>`).join('');
  const seg = `<div class="cmp-src">${[['latest','Latest day'],['all','All sessions']].map(([v,l])=>`<button class="chip${src===v?' on':''}" data-action="cmp-src" data-src="${v}" aria-pressed="${src===v}">${l}</button>`).join('')}</div>`;
  let body = '<p class="sm faint">Tap two or more clubs.</p>';
  if(pick.length){
    const rows = pick.map(k => ({k, ...data.get(k)}));
    const maxT = Math.max(...rows.map(r => (r.v.total||r.v.carry||{value:0}).value), 1);
    const bars = rows.map(r => {
      const c = r.v.carry?.value, t = r.v.total?.value;
      const cw = c ? c/maxT*100 : 0, rw = (t && c) ? Math.max(t-c,0)/maxT*100 : 0;
      return `<div class="cmp-bar${r.k.includes('[')?' cmp-equipment':''}"><span class="cmp-lab">${esc(r.k)}</span><span class="cmp-track"><i class="cmp-c" style="width:${cw.toFixed(1)}%"></i><i class="cmp-r" style="width:${rw.toFixed(1)}%"></i></span><b>${c!=null?Math.round(c):'—'}${t!=null?' / '+Math.round(t):''}</b></div>`;
    }).join('');
    const fmtv = (k,m,unit,dec) => m ? `${['path','ftp'].includes(k)&&m.value>0?'+':''}${k==='roll'&&m.value>0?'+':''}${m.value.toFixed(dec)}` : '—';
    const shortLabel=k=>k.replace(' [KING Forged]',' Forged').replace(' · club first',' · cue').replace(' · before cue',' · before');
    const table = `<div class="tscroll"><table class="cmp-table${rows.some(r=>r.k.includes('['))?' cmp-equipment-table':''}"><thead><tr><th></th>${rows.map(r=>`<th title="${esc(r.k)}">${esc(shortLabel(r.k))}</th>`).join('')}</tr></thead><tbody>${
      CMP_ROWS.filter(([k]) => rows.some(r => r.v[k])).map(([k,l,u,d]) => `<tr><td>${esc(l)}${u?` <small>${esc(u)}</small>`:''}</td>${rows.map(r=>`<td>${fmtv(k,r.v[k],u,d)}</td>`).join('')}</tr>`).join('')
    }<tr class="cmp-meta"><td>Shots · days</td>${rows.map(r=>`<td>${r.n} · ${r.dates.length===1?esc(fmtDate(r.dates[0]).replace(/,? \d{4}$/,'')):r.dates.length+'d'}</td>`).join('')}</tr></tbody></table></div>`;
    body = `<div class="cmp-bars" aria-label="Carry and roll by club">${bars}<p class="cmp-key"><i class="cmp-c"></i>carry <i class="cmp-r"></i>roll · yd</p></div>${table}`;
  }
  return `<div class="card cmp-card">${fold('bag-compare','Compare clubs · sim',`${pick.length} PICKED`,`
    <div class="cmp-chips">${chips}</div>${seg}${body}
    <details class="more"><summary>Where these come from</summary><p class="sm">Every TrackMan range shot on file, clear mishits and rows missing both carry and total held out, the same cohort as each club's history. Off the deck at the sim for everything but driver; teed sim tee shots count for the driver only. Latest day uses each club's own most recent day, so two clubs can be from different days. Totals are simulated roll, not an outdoor forecast. "·out" means the club is not on your ladder now.</p></details>`, true)}</div>`;
}
function bag(){
  const lineup = S.clubs.filter(c => c.status === 'gaming' || c.status === 'ordered').sort(bagSort);
  const clubCount = activeBagCount();
  const bullpen = S.clubs.filter(c => c.status === 'backup').sort(bagSort);
  const wishlist = S.clubs.filter(c => c.status === 'wishlist').sort(bagSort);
  const sold = S.clubs.filter(c => c.status === 'sold').sort((a, b) => (b.soldDate || '').localeCompare(a.soldDate || ''));
  const wedges = S.clubs.filter(c => c.cat === 'wedge' && c.loft && (c.status === 'gaming' || c.status === 'ordered')).sort((a, b) => a.loft - b.loft);
  return `
  ${hqBagIntro()}
  <div class="card">
    ${fold('bag-roster', 'In the bag', `${clubCount}/14 CLUBS`, compactBag(lineup))}
  </div>
  ${compareCard()}
  ${hqBagLinks()}
  ${sessionShortcuts()}

  ${wedges.length ? `<div class="card">
    ${fold('bag-grinds', 'Grinds & bounce', `${wedges.length} WEDGE${wedges.length === 1 ? '' : 'S'}`, grindsCard(wedges), false)}
  </div>` : ''}

  ${bullpen.length || wishlist.length || sold.length ? `<div class="card bench">
    ${fold('bag-bench', 'On the bench', `${bullpen.length + wishlist.length} OWNED, NOT IN THE 14`, `
      ${bullpen.map(clubRow).join('')}
      ${wishlist.length ? `<div class="cgrp">Scouting list</div>${wishlist.map(clubRow).join('')}` : ''}
      <p class="rdf">Kept, not gone. What a benched club did is still true — its tee-shot
        record stays in the off-the-tee table as history, it just stops accumulating. Nothing
        here is sold, and a club has come back off this shelf before.</p>
      ${soldList(sold)}`, false)}
  </div>` : ''}
  <div class="formrow" style="margin-top:6px">
    <button class="btn" data-action="show-add-club">+ Add a club</button>
  </div>
  <div id="addClubForm" class="card" style="display:none">
    <div class="cgrp">New club</div>
    <label>Name</label><input id="clNa" placeholder="e.g. TaylorMade Qi35 driver">
    <div class="formrow">
      <div><label>Category</label><select id="clCat"><option value="wood">Driver / wood</option><option value="hybrid">Hybrid</option><option value="iron">Irons</option><option value="wedge">Wedge</option><option value="putter">Putter</option><option value="ball">Ball</option><option value="other">Other</option></select></div>
      <div><label>Status</label><select id="clSt"><option value="gaming">Starting lineup</option><option value="ordered">On order</option><option value="backup">Bullpen</option><option value="wishlist">Scouting list</option></select></div>
    </div>
    <label>Specs (loft, shaft, flex…)</label><input id="clSp" placeholder="e.g. 9° · Ventus Blue 6S">
    <label>Replace an active club</label><select id="clReplace"><option value="">Keep all current clubs</option>${replacementOptions().map(o=>`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select>
    <p class="sm faint">${clubCount}/14 clubs including putter. Replaced clubs move to the bench; history stays.</p>
    <label>Playing label (optional; e.g. 4H or 7-iron)</label><input id="clPlay" placeholder="Auto-detected from name and specs">
    <label>Notes</label><input id="clNo" placeholder="Why it's in the bag">
    <p id="clError" class="sm warn" role="alert"></p>
    <div style="margin-top:10px"><button class="btn" data-action="add-club">Save club</button></div>
  </div>

  ${(() => {
    // The wear counters used to live on Home. Home is the what's-changed page now, and
    // these belong with the clubs they describe anyway: the groove meter is already on
    // every wedge card above, and the grip count had nowhere else at all.
    const w = S.clubs.filter(c => c.cat === 'wedge' && c.status === 'gaming')
      .sort((a, b) => groovePct(a) - groovePct(b))[0];
    return `<h2>Wear</h2>
    <div class="card">
      <p class="sm"><b>Grips</b> — round ${S.settings.gripRounds} of ~${GRIP_LIFE} before a regrip.${
        w ? ` <b>Grooves</b> — the ${esc(w.name)}${wedges.length > 1 ? ' is the most worn face in the bag, with' : ' has'} ${groovePct(w)}% of its ${GROOVE_LIFE}-round groove life left; spin drops noticeably below ~50%.` : ''}</p>
      ${w ? `<div class="meter grn"><span style="width:${groovePct(w)}%"></span></div>` : ''}
      <p class="sm faint" style="margin-top:8px">Both counters advance automatically every time you log a round, however you logged it.</p>
    </div>`;
  })()}

  ${wedges.length ? `<h2>Wedge gapping ladder</h2>
  <div class="card">${ladderHTML(wedges)}</div>` : ''}

  <h2>Wedge yardage matrix</h2>
  <div class="card">
    <p class="sm">Carries per swing length — fill in from a range session (Lesson: "The clock system").</p>
    <table><tr><th>Club</th><th>½ (9:00)</th><th>¾ (10:30)</th><th>Full</th></tr>
      ${matrixLofts(wedges).map(L => `<tr><td><b>${L}°</b>${wedges.length && !wedges.some(w => String(w.loft) === L) ? ' <br><span class="sm faint">on the bench</span>' : ''}</td>
        ${['h','t','f'].map(k => `<td><input data-matrix="${L}.${k}" inputmode="numeric" style="width:56px;text-align:center;padding:6px 4px" value="${S.matrix[L]?.[k] ?? ''}" placeholder="—"></td>`).join('')}
      </tr>`).join('')}
    </table>
    <button class="btn ghost tiny" data-action="save-matrix">Save carries</button>
  </div>

  <div class="card">
    ${fold('bag-history', 'Bag history', `${S.bagHistory.length} CHANGES`, `
      <div class="bhist">${S.bagHistory.map(h => `<div class="bhr">
        <span class="d">${esc(h.date)}</span><span class="t">${esc(h.text)}</span></div>`).join('')}</div>
      <div class="formrow" style="margin-top:10px">
        <input id="newHist" placeholder="Log a change (what & why)…">
        <button class="btn ghost" data-action="add-history">Log it</button>
      </div>`, false)}
  </div>`;
}

// `clubCard()` — the old boxed club tile — was removed on Aug 27 2026 when the roster
// became a grouped list. `clubRow()` above replaces it, and nothing else rendered it.

// The wedges in the bag, plus any loft he has saved a number for.
function matrixLofts(wedges){
  const has = Object.keys(S.matrix).filter(L => ['h','t','f'].some(k => S.matrix[L][k] != null));
  const lofts = [...new Set([...wedges.map(w => String(w.loft)), ...has])].sort((a, b) => a - b);
  return lofts.length ? lofts : Object.keys(S.matrix);
}
function ladderHTML(wedges){
  const pw = S.pwLoft;
  const lofts = [pw, ...wedges.map(w=>w.loft)];
  const span = lofts[lofts.length-1] - pw;
  let marks = `<div class="mk pw" style="left:0%"><div class="pin"></div><div class="lab">${pw}°</div><div class="nm">PW</div></div>`;
  let gaps = '';
  for(let i=1;i<lofts.length;i++){
    const left = (lofts[i]-pw)/span*100;
    const mid = ((lofts[i]+lofts[i-1])/2-pw)/span*100;
    const w = wedges[i-1];
    marks += `<div class="mk" style="left:${left}%"><div class="pin"></div><div class="lab">${lofts[i]}°</div><div class="nm">${esc((w.spec||'').split('·')[0].trim())}</div></div>`;
    gaps += `<div class="gapb" style="left:${mid}%">${lofts[i]-lofts[i-1]}°</div>`;
  }
  return `<div class="ladder">${gaps}${marks}</div>
    <p class="sm faint">Off the ${pw}° PW. Repeatedly stuck between clubs at one yardage? That's the sign to revisit this (Lesson: "Loft gaps beat brand loyalty").</p>`;
}

// ----- Putting Lab -----
// A session belongs to the Swing Lab if its setup names the full swing or a
// full-swing club; everything else (the putter project) stays in the Putting Lab.
// Read setup only — putting findings mention "backswing", which must not match.
function sessionDiscipline(s){
  const t = s.setup || '';
  if(/chip|pitch|bunker|short[\s-]?game|greenside/i.test(t)) return 'short-game';
  return /full[\s-]?swing|driver|\biron\b|\bwedge\b|mini/i.test(t) ? 'swing' : 'putting';
}

// ----- Stroke evolution grid -----
// The grid IS the interface. Seven verdicts running to paragraphs used to print in
// full under the table, which made the most useful block on the page the one you
// scroll past. Every row now shows its marks and a two-or-three-word STATE, and its
// reasoning is one tap away. Two things moved out of this function and into the DATA
// so a future rebuild is a feed push rather than an app change: the per-column blurbs
// (`notes`, parallel to `sessions`) and the closing footnote (`foot`). A metric with
// no `state` renders without one, so an older grid still reads.
// A grid per discipline. Putting's is the one that exists today; a swing grid is what a
// run of bay sessions turns into, and the renderer needed nothing but an argument because
// the rows were always data. A discipline with no grid renders NOTHING — an empty grid is a
// heading over a promise, which is the failure the retired 5-ft tile is the worked example of.
const evoFor = disc => (S.grids || {})[disc || 'putting'] || null;
// `cols` (v301): render only those column indexes — a putter's history page shows the
// columns filmed on that putter. `bare` drops the row state, which is the LATEST read of
// the whole grid and would mislabel an older putter's columns.
function evolutionCard(disc, cols, bare){
  const g = evoFor(disc);
  if(!g || !g.metrics || !g.metrics.length) return '';
  const keep = Array.isArray(cols) ? cols : null;
  const pick = a => keep ? keep.map(i => (a || [])[i]) : (a || []);
  const e = keep ? { ...g, sessions: pick(g.sessions), notes: pick(g.notes),
    metrics: g.metrics.map(m => ({ ...m, marks: pick(m.marks), state: bare ? '' : m.state })) } : g;
  if(!e.sessions.length) return '';
  const sc = { good:'var(--green)', warn:'var(--burg)', mid:'var(--ink)' };
  const mc = mk => mk === '\u2713' ? 'var(--green)' : mk === '\u2717' ? 'var(--burg)' : 'var(--faint)';
  const notes = e.notes || [];
  return `<div class="card">
    <p class="sm faint" style="margin-bottom:6px">${provBadge('measured')} Tap a row for the reasoning behind it. ${meaningBtn('faceAtImpact')}</p>
    <div class="evo" style="--n:${e.sessions.length}">
      <div class="evohead"><span></span>${e.sessions.map(x => `<span>${esc(x)}</span>`).join('')}</div>
      ${e.metrics.map(m => `<details class="evorow" id="evo-${slug(m.name)}">
        <summary><span class="evon"><b>${esc(m.name)}</b>${m.state
          ? `<span class="evos" style="color:${sc[m.s] || 'var(--ink)'}">${esc(m.state)}</span>` : ''}</span>${
          m.marks.map(mk => `<span class="evom" style="color:${mc(mk)}">${esc(mk)}</span>`).join('')}</summary>
        <p class="sm">${esc(m.verdict)}</p>
      </details>`).join('')}
    </div>
    <p class="sm faint" style="margin-top:10px">\u2713 good \u00b7 \u2717 fault \u00b7 ~ partial \u00b7 ? that angle couldn't see it \u00b7 \u2014 not assessed.
    A dash means that batch couldn't answer that row, not that it went badly.</p>
    ${notes.length ? `<details class="more"><summary>${e.sessions.length === 1 ? 'What the column is' : `What the ${e.sessions.length} columns are`}</summary>
      ${e.sessions.map((x,i) => `<p class="sm" style="margin:5px 0"><b>${esc(x)}</b> \u2014 ${esc(notes[i] || '')}</p>`).join('')}
      ${e.foot ? `<p class="sm faint" style="margin-top:7px">${esc(e.foot)}</p>` : ''}
    </details>` : ''}
  </div>`;
}

// Live swing evidence: use the same retained shot cohorts as the full-day bay review.
function swingEvolutionRows(){
  const by = new Map(), finite = v => typeof v === 'number' && Number.isFinite(v);
  const dates = [...new Set(baysFor('swing').map(({b}) => b.date).filter(Boolean))].sort().reverse();
  const add = row => { if(!by.has(row.club)) by.set(row.club, []); by.get(row.club).push(row); };
  for(const date of dates){
    const b = baysFor('swing').find(x => x.b.date === date).b;
    const day = bayDayData(b);
    for(const block of day?.blocks || []){
      if(!block.shots.length) continue;
      const values = {};
      for(const [key] of SWING_EVOLUTION_METRICS){
        const xs = block.shots.map(s => key === 'apex' ? apexFeet(s.height) : s[key]).filter(finite);
        if(xs.length) values[key] = {value:xs.reduce((a,b)=>a+b,0)/xs.length,n:xs.length};
      }
      if(Object.keys(values).length) add({club:block.canon,date,label:block.label,setup:block.setup,index:block.index,values,summary:false});
    }
    // Historical summary-only records remain labelled; never borrow their AVG into a shot block.
    for(const {b:source,i} of baysFor('swing').filter(x => x.b.date === date)){
      for(const c of primaryClubsForDay(source.detail?.clubs || [])){
        if((source.detail?.rangeShots || []).some(g => clubEvidenceKey(g.club) === clubEvidenceKey(c.club) && clubPhaseOf(g.club) === clubPhaseOf(c.club))) continue;
        const values = {};
        for(const [key] of SWING_EVOLUTION_METRICS){
          if(finite(c[key])) values[key] = {value:c[key],n:c.metricCounts?.[key] ?? c.n ?? null};
        }
        if(Object.keys(values).length) add({club:clubEvidenceKey(c.club),date,label:c.club,setup:source.setup||'',index:i,values,summary:true});
      }
    }
  }
  return by;
}
const SWING_EVOLUTION_METRICS = [
  ['carry','Carry','yd',0],['total','Total','yd',0],['path','Club path','°',1],
  ['face','Face angle','°',1],['ftp','Face to path','°',1],['smash','Smash','',2],
  ['la','Launch','°',1],['apex','Peak height','ft',0],['aoa','Attack angle','°',1],
  ['cs','Club speed','mph',1],['bs','Ball speed','mph',1],['spin','Spin','rpm',0],
  ['dynLoft','Dynamic loft','°',1],['spinLoft','Spin loft','°',1],['ld','Launch direction','°',1],
  ['impactO','Impact offset','mm',1],['impactH','Impact height','mm',1]
];
function swingEvolutionCard(selectedClub){
  const all = swingEvolutionRows();
  const by = selectedClub ? new Map(all.has(selectedClub) ? [[selectedClub, all.get(selectedClub)]] : []) : all;
  const format = (key,reading,unit,dec) => `${['path','face','ftp','aoa','impactO','impactH'].includes(key) && reading.value>0?'+':''}${reading.value.toFixed(dec)}${unit?' '+unit:''}`;
  const metrics = row => `<div class="swing-evo-metrics">${SWING_EVOLUTION_METRICS.filter(([key])=>row.values[key]).map(([key,label,unit,dec])=>{
    const reading=row.values[key];
    return `<div data-metric="${key}"><span>${esc(label)}</span><b>${format(key,reading,unit,dec)}</b><small>${reading.n!=null?'n='+esc(reading.n):'Count not recorded'}</small></div>`;
  }).join('')}</div>`;
  const record = row => `<section class="swing-evo-record" data-date="${esc(row.date)}"><p><b>${esc(fmtDate(row.date))} · ${esc(row.label)}</b></p><p class="sm">${row.summary?'Recorded summary · not cleaned from individual shots':'Retained shot averages'}${row.setup?' · '+esc(row.setup):''}</p>${metrics(row)}<button class="btn" data-action="open-bay" data-i="${row.index}">Open source day →</button></section>`;
  const archive = evoFor('swing');
  return `<div class="card swing-evolution"><p><b>Connected to your range sessions</b></p>
    <p class="sm">Actual readings by club, newest date first. Open a club for its numbers and earlier batches. New imports appear automatically.</p>
    ${by.size?cumulativeClubKeys(by).map((club,i)=>{
      const rows=by.get(club),latest=rows[0];
      const preview=['carry','path','ftp'].filter(k=>latest.values[k]).map(k=>{const m=SWING_EVOLUTION_METRICS.find(x=>x[0]===k);return `${m[1]} ${format(k,latest.values[k],m[2],m[3])}`;}).join(' · ');
      return `<details class="swing-evo-club" data-club="${esc(club)}" ${i===0?'open':''}><summary><b>${esc(clubCanonLabel(club))}</b><span>${esc(fmtDate(latest.date))} · ${rows.length} batches</span><span>${esc(preview||'Recorded readings available')}</span></summary>${record(latest)}${rows.length>1?`<details class="more" ${selectedClub?'open':''}><summary>Earlier / other batches (${rows.length-1})</summary>${rows.slice(1).map(record).join('')}</details>`:''}</details>`;
    }).join(''):'<p>No numeric range readings recorded yet.</p>'}
    <details class="more"><summary>What these numbers mean</summary><p class="sm">Carry is flight distance; total includes the simulated finish. Path and face angle are relative to the target: positive is right, negative left. Face-to-path compares the face with its travel direction; it is derived from paired face/path readings when needed. Smash is ball speed divided by club speed. Peak height is in feet; attack angle is upward (+) or downward (−). Impact offsets are recorded monitor coordinates, not a diagnosis.</p><p class="sm">Counts belong to each metric. Missing readings are omitted, never zero. Clear mishits and rows missing both carry and total stay out of shot averages. Older summary-only records are labelled separately. Different clubs, targets, settings and conditions are not proof of improvement. Indoor spin may be estimated.</p></details>
    ${selectedClub?'':`<details class="more swing-evo-archive"><summary>Earlier coaching assessment · historical</summary><p class="sm">This saved assessment includes video observations. It does not update with range numbers. Backswing, posture and shaft lean require appropriate evidence; numeric imports do not establish them.</p>${archive?evolutionCard('swing'):''}</details>`}
  </div>`;
}

// Club history uses the same retained cohorts as Swing evolution; no new stored data.
function clubHistoryView(arg){
  const club = arg && typeof arg === 'object' ? arg.club : arg;
  const fromBag = arg && typeof arg === 'object' && arg.from === 'bag';
  const rows = swingEvolutionRows().get(club) || [];
  const days = new Set(rows.map(r=>r.date)).size;
  const format = (v,unit,dec) => `${Number(v).toFixed(dec)}${unit?' '+unit:''}`;
  const trends = SWING_EVOLUTION_METRICS.map(([key,label,unit,dec])=>{
    const points = rows.filter(r=>r.values[key]).slice().reverse();
    if(!points.length) return '';
    const first=points[0],last=points[points.length-1];
    const min=Math.min(0,...points.map(r=>r.values[key].value));
    const max=Math.max(0,...points.map(r=>r.values[key].value));
    const span=max-min||1,zero=(0-min)/span*100;
    const delta=last.values[key].value-first.values[key].value;
    return `<details class="club-trend" ${key==='carry'?'open':''}><summary><b>${esc(label)}</b><span>${format(last.values[key].value,unit,dec)} latest${points.length>1?` · ${delta>0?'+':''}${format(delta,unit,dec)} from first block`:''}</span></summary>
      ${points.map(r=>{const value=r.values[key].value,end=(value-min)/span*100;return `<button class="club-trend-row" data-action="open-bay" data-i="${r.index}"><span>${esc(fmtDate(r.date))}<small>${esc(r.label)} · ${r.summary?'summary':'retained'} · n=${r.values[key].n??'—'}</small></span><span class="club-trend-track"><i style="left:${Math.min(zero,end)}%;width:${Math.abs(end-zero)}%"></i></span><b>${format(value,unit,dec)}</b></button>`;}).join('')}</details>`;
  }).join('');
  const latest=rows.find(r=>!r.summary)||rows[0];
  const ftp=latest?.values.ftp,smash=latest?.values.smash,carry=latest?.values.carry;
  return `<button class="backlink" data-action="club-history-back" data-from="${fromBag?'bag':'cumulative'}">← ${fromBag?'My Bag':'Bag at a glance'}</button>
    <section class="card"><span class="eyebrow">Full club history</span><h2>${esc(clubCanonLabel(club))}</h2><p>${days} recorded days · ${rows.length} batches · range data</p><p class="sm">Every available batch, including earlier setups. New imported sessions appear automatically. Historical club models sharing this playing label remain identified by their recorded setup.</p></section>
    <section class="card"><h2>What to work on next</h2>${latest?`<p><b>Repeat a controlled baseline</b> · ${esc(fmtDate(latest.date))}</p><p>${carry?`Carry averaged ${format(carry.value,'yd',1)}. `:''}${ftp?`Face-to-path averaged ${format(ftp.value,'°',1)} (${ftp.value>0?'face right of its path':ftp.value<0?'face left of its path':'face aligned with its path'}). `:''}${smash?`Smash averaged ${format(smash.value,'',2)} — ball speed relative to club speed. `:''}</p><p><b>Next session:</b> Record 10 shots with the same club setting and target. Compare carry spread, face-to-path and smash with this baseline. Look for a tighter distance pattern while maintaining contact quality; the longest shot alone does not establish progress.</p><p class="sm">This focus uses the latest retained batch when available. Review the timeline below for repeated patterns; changes in setup or sample size can explain differences.</p>`:'<p>Add a recorded range session to establish a baseline.</p>'}</section>
    <section class="card"><h2>Evolution by metric</h2><p class="sm">Open a metric for every reading, oldest first. Tap a reading for its source day. Differences describe recorded batches, not proven improvement; same-day blocks are not separate days.</p>${trends||'<p>No readings yet.</p>'}</section>
    <h2>All session numbers</h2>${swingEvolutionCard(club)}`;
}

// ----- Putter history (v301) -----
// Jack: "Add full history for the putters too." A putter has no carry row and no launch-
// monitor shots, so clubHistoryView() has nothing to read for it. Its record is FILM, the
// putting stroke grid, the make tests and its bag changes. This page is a READER over those:
// nothing is copied or written. A record belongs to a putter when its text names the putter's
// model (brand words dropped, first two model words, letters and digits only — "L.A.B. Golf
// LINK.2.1" → "link21", "TaylorMade Spider Tour X" → "spidertour"). Session SETUP and id only,
// never the finding, because a finding compares putters it was not filmed on.
const PUTTER_BRANDS = new Set(['taylormade','lab','golf','scotty','cameron','ping','odyssey','titleist','evnroll','bettinardi','putter']);
const normTxt = t => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function putterKey(c){
  const words = String(c && c.name || '').split(/\s+/).map(normTxt).filter(w => w && !PUTTER_BRANDS.has(w));
  const k = words.slice(0, 2).join('');
  return k.length >= 4 ? k : null;
}
const putterNamed = (c, text) => { const k = putterKey(c); return !!k && normTxt(text).includes(k); };
const allPutters = () => (S.clubs || []).filter(c => c.cat === 'putter');
// Grid columns: a column whose note names a putter is that putter's; a column that names none
// carries on the putter of the column before it (the grid was rebuilt on one putter and its
// notes name the putter only where it changes). The first column falls back to the first
// putter the grid's `on` label names.
function putterGridCols(c){
  const e = evoFor('putting');
  if(!e || !Array.isArray(e.sessions)) return [];
  const ps = allPutters(), out = [];
  let cur = ps.filter(p => putterNamed(p, e.on)).sort((a, b) =>
    normTxt(e.on).indexOf(putterKey(a)) - normTxt(e.on).indexOf(putterKey(b))).slice(0, 1);
  e.sessions.forEach((lab, i) => {
    const named = ps.filter(p => putterNamed(p, ((e.notes || [])[i] || '') + ' ' + lab));
    if(named.length) cur = named;
    if(cur.some(p => p.id === c.id)) out.push(i);
  });
  return out;
}
function putterRecord(c){
  const sessions = (S.sessions || []).map((s, i) => ({ s, i }))
    .filter(({ s }) => sessionDiscipline(s) === 'putting' && putterNamed(c, (s.setup || '') + ' ' + (s._fid || '')))
    .sort((a, b) => (b.s.date || '').localeCompare(a.s.date || ''));
  const tests = (S.tests || []).filter(t => putterNamed(c, t.putter)).slice().reverse();
  const changes = (S.bagHistory || []).filter(h => putterNamed(c, h.text));
  return { sessions, tests, changes, cols: putterGridCols(c) };
}
function putterHistoryView(arg){
  const id = arg && typeof arg === 'object' ? arg.id : arg;
  const c = (S.clubs || []).find(x => x.id === id && x.cat === 'putter');
  if(!c) return bag();
  const R = putterRecord(c);
  const status = { gaming:'In the bag', backup:'On the bench', ordered:'On order', returned:'Returned', sold:'Sold', wishlist:'Scouting' }[c.status] || c.status;
  const tile = (v, l) => `<div class="stat"><div class="v">${v}</div><div class="l">${l}</div></div>`;
  const grid = R.cols.length ? evolutionCard('putting', R.cols, true) : '';
  return `<button class="backlink" data-action="go" data-view="bag">← My Bag</button>
    <section class="card"><span class="eyebrow">Full putter history</span><h2>${esc(c.name)}</h2>
      <p class="sm">${esc([status, c.since ? 'since ' + fmtDate(c.since) : '', c.length, c.soldDate ? 'sold ' + fmtDate(c.soldDate) : ''].filter(Boolean).join(' · '))}</p>
      <div class="rowgrid putter-tiles">${tile(R.sessions.length, 'Films')}${tile(R.cols.length, 'Columns')}${tile(R.tests.length, 'Tests')}${tile(R.changes.length, 'Changes')}</div>
      ${clubNote(c)}</section>
    <h2>Film</h2><div class="card">${sessionLog(R.sessions, 'No putting film names this putter yet.')}</div>
    ${grid ? `<h2>Stroke grid on this putter</h2>${grid}<p class="sm faint">Only the columns filmed on this putter. The full grid, with the latest read of each row, is in the Putting lab.</p>` : ''}
    ${R.tests.length ? `<h2>Make tests</h2><div class="card"><div class="tscroll"><table><tr><th>Date</th><th>Makes</th><th>Notes</th></tr>
      ${R.tests.map(t => `<tr><td>${fmtDate(t.date)}</td><td><b>${esc(t.makes)}</b>/10</td><td class="sm">${esc(t.note || '')}</td></tr>`).join('')}</table></div></div>` : ''}
    <h2>Bag changes</h2><div class="card">${R.changes.length ? R.changes.map((h, k) => {
      const lead = splitLead(h.text)[0];
      return `<div class="putter-change"><b>${esc(h.date)}</b> <span>${esc(lead)}</span>${h.text.length > lead.length + 2
        ? `<details class="more" id="putter-change-${esc(c.id)}-${k}"><summary>More</summary><p class="sm">${esc(h.text)}</p></details>` : ''}</div>`;
    }).join('') : '<p class="sm">No bag history names this putter.</p>'}</div>
    <button class="btn ghost" data-action="go" data-view="putting">Open the Putting lab →</button>`;
}

// ----- The film room log -----
// The lab pages get a SCANNABLE list, not the full text. Findings here run to
// paragraphs, and three table columns at phone width turned the log into a wall of
// prose you had to read to navigate. A row is now the date, how big the batch was,
// and ONE line saying what it concluded; the whole breakdown stays one tap away in
// sessionView(). Same rule as a briefing section's `k`: an authored one-liner wins,
// the finding's opening sentence is the fallback, so older sessions still read fine.
// Write `detail.gist` on any session whose finding does not open with its headline.
function sessionGist(s){
  if(s.detail && s.detail.gist) return s.detail.gist;
  const lead = splitLead(s.finding)[0];
  return lead.length > 150 ? lead.slice(0, 132).replace(/\s+\S*$/, '') + '…' : lead;
}
// "23 clips" off the front of the setup line. Filmed sessions all start with a count;
// one he logs himself by hand usually doesn't, and then the chip is simply absent.
function sessionSize(s){
  const m = /(\d+)\s*(?:phone\s+)?(clips?|strokes?|stills?|putts?)/i.exec(s.setup || '');
  return m ? m[1] + ' ' + m[2].toLowerCase() : '';
}
// NEWEST FIRST everywhere — a log you scan reads down from the last time you filmed.
function sessionLog(list, empty){
  if(!list.length) return `<p class="sm">${empty}</p>`;
  return `<p class="sm faint" style="margin-bottom:2px">Tap a session for the full film breakdown.</p>
  ${list.map(({s,i}) => `<div class="seslog" data-action="open-session" data-i="${i}">
    <div class="sesh"><b>${fmtDate(s.date)}</b><span class="sesm">${esc(sessionSize(s))}${s.detail ? ' ▸' : ''}</span></div>
    <div class="sesg">${esc(sessionGist(s))}</div>
  </div>`).join('')}`;
}

// ----- The bay: launch-monitor sessions (Sep 11 2026) -----
// The numeric twin of the film room, and the first source in this project that measures the
// ball and the club directly rather than inferring them from a frame or a scorecard.
//
// A bay session declares its own `discipline` — nothing is read out of the setup line the
// way sessionDiscipline() has to guess, because the entry is written already knowing which
// lab it is for.
const BAY_DISC = b => (b && b.discipline) || 'swing';
function baysFor(disc){
  return (S.bays || []).map((b, i) => ({ b, i }))
    .filter(o => BAY_DISC(o.b) === disc)
    .sort((x, y) => (y.b.date || '').localeCompare(x.b.date || ''));
}
// Same rule as a film session's gist: an authored line wins, the finding's opening sentence
// is the fallback, so a session pushed without one still reads in the log.
function bayGist(b){
  if(b && b.detail && b.detail.gist) return b.detail.gist;
  const lead = splitLead((b && b.finding) || '')[0];
  return lead.length > 150 ? lead.slice(0, 132).replace(/\s+\S*$/, '') + '…' : lead;
}
const baySize = b => {
  const d = (b && b.detail) || {};
  if(d.mapMyBag) return `${d.mapMyBag.reportedShots} reported shots · ${d.mapMyBag.completeDistanceShots} complete distance rows`;
  if(Array.isArray(d.rangeShots) && d.rangeShots.length){
    const n = analysisClubs(d).reduce((s,c)=>s+(+c.n||0),0);
    if(n) return n + ' shots';
  }
  const m = /(\d+)\s*(shots?|balls?|swings?|putts?|drives?|strokes?)/i.exec((b && b.setup) || '');
  return m ? m[1] + ' ' + m[2].toLowerCase() : '';
};
function bayLiveSetup(b){
  const d = (b && b.detail) || {};
  if(b?.sessionKind==='map-my-bag') return b.setup || 'Map My Bag';
  if(!Array.isArray(d.rangeShots) || !d.rangeShots.length) return (b && b.setup) || '';
  const clubs = analysisClubs(d);
  const n = clubs.reduce((s,c)=>s+(+c.n||0),0);
  if(d.combinedDay) return `${n} usable shots · ${clubs.map(c=>`${c.club}: ${c.n}`).join(' · ')}`;
  if(!n) return (b && b.setup) || '';
  const strip = c => clubTag(c.club).replace(/ · (slot|pre|open|run|rest)/,'');
  const first = clubs.filter(c => !/· /.test(c.club)).map(c => `${strip(c)} ${c.n}`);
  const seq = clubs.filter(c => /· (open|window|rest)/i.test(c.club)).map(c => `${clubTag(c.club)} ${c.n}`);
  const after = clubs.filter(c => /after slot/i.test(c.club)).map(c => `${strip(c)} ${c.n}`);
  const targets = clubs.filter(c => /· target /i.test(c.club)).map(c => `${clubCanon(c.club)} target ${c.club.split('target ')[1]}: ${c.n}`);
  const bits = [`${n} remaining`];
  if(first.length) bits.push('first ' + first.join(' · '));
  if(seq.length) bits.push(seq.join(' · '));
  if(targets.length) bits.push(targets.join(' · '));
  if(after.length) bits.push('after slot ' + after.join(' · '));
  return bits.join(' · ');
}
// WHAT THE NUMBERS WERE TAKEN UNDER, on every screen they appear on. Three facts decide
// whether two sessions are comparable and whether a carry transfers to the course, and not
// one of them is visible in the number itself:
//   · the BALL — an unmarked range ball is not his gamer, and indoors a radar needs roughly
//     two ball revolutions inside the window it can see to MEASURE spin. On a plain ball it
//     frequently cannot, and estimates one instead.
//   · the NORMALIZATION the bay was set to. `playsFactor()` treats a stored carry as a 70°F
//     number, so a session normalized to anything else is a systematic error in one
//     direction with nothing on screen to show it.
//   · whether SPIN was measured or estimated. Carry is computed from launch AND spin, so an
//     estimated spin makes the carry a model built on a modelled input — still far better
//     than a guess, and not the same claim as a measurement.
function bayProv(b){
  const chips = [];
  if(b.venue) chips.push(['', b.venue]);
  if(b.unit) chips.push(['', b.unit]);
  if(b.ball) chips.push([/unmark|range|venue/i.test(b.ball) ? 'warn' : 'ok', 'ball · ' + b.ball]);
  if(b.norm) chips.push([/\b70\s*°?F/i.test(b.norm) ? 'ok' : 'warn', 'norm · ' + b.norm]);
  if(b.spin) chips.push([b.spin === 'measured' ? 'ok' : 'warn', 'spin · ' + b.spin]);
  if(!chips.length) return '';
  return `<div class="bayp">${chips.map(([c, t]) =>
    `<span class="bpc ${c}">${esc(t)}</span>`).join('')}</div>`;
}
// One column per parameter, and a column renders only where some club row actually carries
// it — the same rule the approach buckets follow, and the reason a carry-only session draws
// four columns instead of thirteen empty ones. Thirteen will not fit a phone whatever the
// padding does, so the table is a `.tscroll`: it scrolls inside its own box rather than
// taking the page sideways with it.
const baySgn = v => {
  const n = +Number(v);
  if(!Number.isFinite(n)) return String(v);
  const r = +n.toFixed(1);
  const mag = Math.abs(r).toFixed(1);
  if(r === 0) return '0.0';
  return (r > 0 ? '+' : '-') + mag;
};
const BAY_COLS = [
  ['n',     'N',       v => v],
  ['carry', 'CARRY',   v => Math.round(v)],
  ['best',  'BEST 5',  v => Math.round(v)],
  ['cons',  'CONSIST.',v => Math.round(v)],
  ['sd',    '±',       v => Math.round(v)],
  ['total', 'TOTAL',   v => Math.round(v)],
  ['curve', 'CURVE yd', baySgn],
  ['cs',    'CLUB MPH', v => Number(v).toFixed(1).replace(/\.0$/, '')],
  ['bs',    'BALL MPH', v => Number(v).toFixed(1).replace(/\.0$/, '')],
  ['smash', 'SMASH',   v => Number(v).toFixed(2)],
  ['la',    'LAUNCH°', v => Number(v).toFixed(1)],
  ['apex',  'APEX FT', v => Math.round(v)],
  ['spin',  'SPIN',    v => String(Math.round(v))],
  ['aoa',   'ATTACK°', baySgn],
  ['ld',    'DIR°',    baySgn],
  ['dynLoft','DYN LOFT°', v => Number(v).toFixed(1)],
  ['spinLoft','SPIN LOFT°', v => Number(v).toFixed(1)],
  ['path',  'PATH°',   baySgn],
  ['face',  'FACE°',   baySgn],
  ['ftp',   'F–P°',    baySgn],
];
function bayClubTable(clubs){
  if(!Array.isArray(clubs) || !clubs.length) return '';
  const cols = BAY_COLS.filter(([k]) => clubs.some(c => c[k] != null));
  if(!cols.length) return '';
  return `<div class="tscroll bay-clubs"><table>
    <thead><tr><th>CLUB</th>${cols.map(([, lab]) => `<th>${esc(lab)}</th>`).join('')}</tr></thead>
    <tbody>${clubs.map(c => `<tr><td><b>${esc(c.club ? clubTag(c.club) : '—')}</b></td>
      ${cols.map(([k, , f]) => `<td>${c[k] == null ? '·' : esc(String(f(c[k]))) + (k === 'apex' && c.metricCounts?.apex ? ` <small>n=${c.metricCounts.apex}</small>` : '')}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`;
}
// A session should be readable before it becomes a spreadsheet. Bar lengths share one
// scale within THIS session; the printed number remains the evidence. Gaps are simply the
// difference between adjacent displayed carries, so an overlap or inversion is a prompt
// to test the clubs again — not permission to rewrite the outdoor ladder.
function bayGapKind(g){
  if(g <= 0) return ['inverted', 'INVERTED'];
  if(g < 6) return ['overlap', 'OVERLAP'];
  if(g > 20) return ['stretch', 'STRETCH'];
  return ['', 'GAP'];
}
function bayCarryVisual(clubs){
  const rows = (clubs || []).filter(c => c.carry != null && Number.isFinite(+c.carry));
  if(rows.length < 2) return '';
  const max = Math.max(...rows.map(c => +c.carry), 1);
  return `<div class="bayviz" aria-label="Carry ladder visual">
    <div class="bvtitle"><b>Carry shape</b><span>longest bar = longest carry here</span></div>
    ${rows.map((c, i) => {
      const carry = +c.carry;
      const next = rows[i + 1];
      const gap = next ? carry - (+next.carry) : null;
      const [kind, label] = gap == null ? ['', ''] : bayGapKind(gap);
      return `<div class="bvitem">
        <div class="bvrow"><span class="bvname">${esc(c.club ? clubTag(c.club) : '—')}</span>
          <span class="bvtrack"><i class="bvbar" style="width:${Math.max(3, carry / max * 100).toFixed(1)}%"></i></span>
          <b class="bvnum">${carry.toFixed(0)}</b></div>
        ${gap == null ? '' : `<div class="bvgap ${kind}"><span>${esc(label)}</span><b>${gap > 0 ? '+' : ''}${gap.toFixed(0)} yd</b></div>`}
      </div>`;
    }).join('')}
    <p class="bvcap">TrackMan carry, in yards—not automatic replacements for playing yardages. Normalization and measurement limitations are recorded with each session.</p>
  </div>`;
}
function bayConsistencyVisual(clubs){
  const rows = (clubs || []).filter(c => c.cons != null && Number.isFinite(+c.cons));
  if(rows.length < 2) return '';
  const max = Math.max(...rows.map(c => +c.cons), 1);
  return `<div class="bayviz bvcons" aria-label="TrackMan consistency visual">
    <div class="bvtitle"><b>Consistency shape</b><span>shorter reported value = shorter bar</span></div>
    ${rows.map(c => `<div class="bvrow"><span class="bvname">${esc(c.club ? clubTag(c.club) : '—')}</span>
      <span class="bvtrack"><i class="bvbar" style="width:${Math.max(3, (+c.cons) / max * 100).toFixed(1)}%"></i></span>
      <b class="bvnum">${(+c.cons).toFixed(0)}</b></div>`).join('')}
    <p class="bvcap">TrackMan's displayed “Consistency” value. Its formula and unit were not shown, so this compares the screen values without relabelling them as standard deviation.</p>
  </div>`;
}
function bayDeliveryVisual(delivery){
  const rows = (delivery || []).filter(c => (c.path != null && Number.isFinite(+c.path)) || (c.face != null && Number.isFinite(+c.face)));
  if(rows.length < 2) return '';
  const pos = v => Math.max(0, Math.min(100, 50 + (+v / 16 * 50))).toFixed(1);
  const points = (vals, kind) => (vals || []).filter(Number.isFinite).map(v =>
    `<i class="bvdshot ${kind}" style="left:${pos(v)}%"></i>`).join('');
  return `<div class="bayviz bvdelivery" aria-label="Club delivery direction visual">
    <div class="bvtitle"><b>Path + face</b><span>left ← 0° → right</span></div>
    <div class="bvdlegend"><span class="path">● club path</span><span class="face">● face angle</span><span>ring = average</span></div>
    ${rows.map(c => `<div class="bvditem"><div class="bvdrow"><span class="bvname">${esc(c.club ? clubTag(c.club) : '—')}</span>
      <span class="bvdaxis">${points(c.paths, 'path')}${points(c.faces, 'face')}
      ${c.path != null && Number.isFinite(+c.path) ? `<i class="bvdot path" style="left:${pos(c.path)}%" title="Average path ${baySgn(c.path)}°"></i>` : ''}
      ${c.face != null && Number.isFinite(+c.face) ? `<i class="bvdot face" style="left:${pos(c.face)}%" title="Average face ${baySgn(c.face)}°"></i>` : ''}</span></div>
      <div class="bvdnums"><span>PATH <b>${baySgn(c.path)}°</b></span><span>FACE <b>${baySgn(c.face)}°</b></span><span>F–P <b>${baySgn(c.ftp)}°</b></span></div></div>`).join('')}
    <p class="bvcap">Every small dot is one measured shot; the outlined rings are club averages. Negative is left of the target line. Face-to-path (F–P) is face angle minus club path: positive means the face was open to the path. Scale: ±16°.</p>
  </div>`;
}
function rangeShotMedian(xs){
  if(!xs.length) return null;
  const a = xs.slice().sort((x,y)=>x-y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
// Range mishits (tops / skulls) are cut from the live bay record (v129).
// On-course rounds keep every shot. Clear mishit: carry under half the median
// of the rest of that club that day, or mishit:true. Two shots are not a median.
function isClearMishit(shot, group){
  if(shot && shot.mishit === true) return true;
  if(!shot || shot.carry == null || !Number.isFinite(+shot.carry)) return false;
  const carries = (group || []).map(s => s.carry).filter(v => v != null && Number.isFinite(+v)).map(Number);
  if(carries.length < 3) return false;
  const medAll = rangeShotMedian(carries);
  if(!(medAll > 0)) return false;
  // Other tops must not drag the median down (the 112-yard 5-wood with 8' of
  // apex survived 0.5× of a median that still had 3.6 / 47.3 / 80.4 in it).
  const cluster = carries.filter(c => c >= medAll * 0.5);
  const med = rangeShotMedian(cluster.length >= 2 ? cluster : carries);
  return med > 0 && +shot.carry < med * (2/3);
}
function struckShots(group){
  const shots = (group && group.shots) || [];
  if(group?.retainedOnly===true)return shots;
  return shots.filter(s => !isClearMishit(s, shots));
}
function mishitShots(group){
  const shots = (group && group.shots) || [];
  if(group?.retainedOnly===true)return [];
  return shots.filter(s => isClearMishit(s, shots));
}
function premierN(n){
  if(n >= 5) return 5;
  if(n >= 3) return 3;
  return 0;
}
function shotRank(s){
  if(s && s.carry != null && Number.isFinite(+s.carry)) return +s.carry;
  if(s && s.smash != null && Number.isFinite(+s.smash)) return +s.smash;
  if(s && s.bs != null && Number.isFinite(+s.bs)) return +s.bs;
  return -Infinity;
}
function premierShots(group){
  const shots = struckShots(group).slice().sort((a,b) => shotRank(b) - shotRank(a));
  const n = premierN(shots.length);
  return n ? shots.slice(0, n) : [];
}
function premierMeans(group){
  const shots = premierShots(group);
  if(!shots.length) return null;
  const n = k => meanKeyed(shots, k);
  const carry = n('carry'), total = n('total');
  return {
    n: shots.length,
    of: struckShots(group).length,
    carry: carry != null ? +carry.toFixed(1) : null,
    total: total != null ? +total.toFixed(1) : null,
    path: n('path'),
    face: n('face'),
    ftp: n('ftp'),
    smash: n('smash'),
    la: n('la'),
    bs: n('bs'),
    cs: n('cs'),
    spin: n('spin'),
    aoa: n('aoa'),
    ld: n('ld'),
    dynLoft: n('dynLoft'),
    spinLoft: n('spinLoft'),
    shots
  };
}
function premierLine(p){
  if(!p) return '';
  const bits = ['Best ' + p.n + ' of ' + p.of];
  if(p.carry != null) bits.push('carry ' + Number(p.carry).toFixed(0));
  if(p.total != null) bits.push('total ' + Number(p.total).toFixed(0));
  if(p.path != null) bits.push('path ' + baySgn(+Number(p.path).toFixed(1)) + '°');
  if(p.ftp != null) bits.push('face-to-path ' + baySgn(+Number(p.ftp).toFixed(1)) + '°');
  if(p.smash != null) bits.push('smash ' + (+p.smash).toFixed(2));
  return bits.join(' · ');
}
function meanKeyed(shots, key){
  const xs = (shots || []).map(s => s[key]).filter(v => v != null && Number.isFinite(+v)).map(Number);
  return xs.length ? xs.reduce((a,b)=>a+b,0) / xs.length : null;
}
// TrackMan's shot-height readout is feet/inches; keep the original in the
// shot table and convert only for an explicitly labelled club-level mean.
function apexFeet(value){
  if(typeof value === 'number') return Number.isFinite(value) ? value : null;
  if(typeof value !== 'string') return null;
  const match = value.trim().match(/^(\d+)'(?:\s*(\d+(?:\.\d+)?)\s*"?)?$/);
  return match && (+match[2] || 0) < 12 ? +match[1] + (+match[2] || 0)/12 : null;
}
function analysisClubs(detail){
  const groups = (detail || {}).rangeShots;
  const clubs = (detail || {}).clubs || [];
  if(!Array.isArray(groups) || !groups.length) return clubs;
  const fromShots = groups.map((g, i) => {
    const struck = struckShots(g);
    const held = mishitShots(g);
    const prem = premierMeans(g);
    const base = clubs.find(c => c.club === g.club) || clubs[i] || {};
    const metricKeys = ['carry','total','cs','bs','smash','la','spin','aoa','ld','dynLoft','spinLoft','path','face','ftp'];
    const metricCounts = {};
    const rnd = (k, d) => {
      const v = meanKeyed(struck, k);
      if(v != null){
        metricCounts[k] = struck.filter(s => s[k] != null && Number.isFinite(+s[k])).length;
        return +Number(v).toFixed(d);
      }
      if(base[k] != null && Number.isFinite(+base[k])){
        const prior = base.metricCounts && base.metricCounts[k];
        metricCounts[k] = prior != null && Number.isFinite(+prior) ? +prior
          : (base.n != null && Number.isFinite(+base.n) ? +base.n : 0);
        return +Number(base[k]).toFixed(d);
      }
      metricCounts[k] = 0;
      return null;
    };
    const metrics = Object.fromEntries(metricKeys.map(k => [k, rnd(k, k === 'spin' ? 0 : (k === 'smash' ? 2 : 1))]));
    const apexReadings = struck.map(s => apexFeet(s.height)).filter(v => v != null);
    metricCounts.apex = apexReadings.length;
    const apex = apexReadings.length
      ? +(apexReadings.reduce((sum, v) => sum + v, 0)/apexReadings.length).toFixed(1)
      : (base.apex != null && Number.isFinite(+base.apex) ? +base.apex : null);
    return Object.assign({}, base, {
      club: g.club,
      n: struck.length,
      nAll: struck.length,
      held: held.length,
      metricCounts,
      carry: metrics.carry,
      total: metrics.total,
      best: prem && prem.carry != null ? prem.carry : null,
      bestN: prem ? prem.n : null,
      cs: metrics.cs, bs: metrics.bs, smash: metrics.smash, la: metrics.la, apex,
      spin: metrics.spin, aoa: metrics.aoa, ld: metrics.ld,
      dynLoft: metrics.dynLoft, spinLoft: metrics.spinLoft,
      path: metrics.path, face: metrics.face, ftp: metrics.ftp,
      displayedCarry: base.displayedCarry != null ? base.displayedCarry : base.carry,
      displayedN: base.n
    });
  });
  const seen = new Set(fromShots.map(c => c.club));
  return fromShots.concat(clubs.filter(c => !seen.has(c.club)));
}
function analysisDelivery(detail){
  const groups = (detail || {}).rangeShots;
  const stored = (detail || {}).delivery || [];
  if(!Array.isArray(groups) || !groups.length) return stored;
  const fromShots = groups.map(g => {
    const struck = struckShots(g);
    const paths = struck.map(s => s.path).filter(v => v != null && Number.isFinite(+v));
    const faces = struck.map(s => s.face).filter(v => v != null && Number.isFinite(+v));
    const ftps = struck.map(s => s.ftp).filter(v => v != null && Number.isFinite(+v));
    return {
      club: g.club,
      path: meanKeyed(struck, 'path'),
      face: meanKeyed(struck, 'face'),
      ftp: meanKeyed(struck, 'ftp'),
      paths, faces, ftps,
      n: struck.length,
      held: mishitShots(g).length
    };
  }).filter(d => d.path != null || d.face != null);
  const seen = new Set(fromShots.map(d => d.club));
  return fromShots.concat(stored.filter(d => d && !seen.has(d.club)));
}
function rangeDelLine(d){
  if(!d || (d.path == null && d.ftp == null)) return '';
  const bits = [];
  if(d.path != null) bits.push('path ' + baySgn(+Number(d.path).toFixed(1)) + '°');
  if(d.ftp != null) bits.push('face-to-path ' + baySgn(+Number(d.ftp).toFixed(1)) + '°');
  bits.push('n=' + d.n);
  return bits.join(' · ');
}
function rangeShotVisuals(d){
  const groups=d.rangeShots;
  if(!Array.isArray(groups)||!groups.length) return '';
  const clubs=analysisClubs(d);
  const delivery=analysisDelivery(d);
  const nums=groups.flatMap(c=>{
    const avg=clubs.find(x=>x.club===c.club) || {};
    const struck=struckShots(c);
    const prem=premierMeans(c);
    return [c.target, avg.carry, avg.total, prem && prem.carry, prem && prem.total, ...struck.map(s=>s.total), ...struck.map(s=>s.carry)];
  }).filter(Number.isFinite);
  const max=Math.max(1,...nums);
  const x=v=>(10+v/max*280).toFixed(1);
  const avgOf=c=>clubs.find(x=>x.club===c.club) || {};
  const delOf=c=>delivery.find(x=>x.club===c.club);
  const finiteValues=(shots,key)=>shots.map(s=>s[key]).filter(v=>v!=null&&Number.isFinite(+v)).map(Number);
  const deliveryBlock=c=>{
    const shots=struckShots(c);
    const specs=[['path','PATH','°'],['face','FACE','°'],['ftp','F–P','°']];
    const values=specs.map(([key])=>[key,finiteValues(shots,key)]).filter(([,xs])=>xs.length);
    if(!values.length)return '';
    const limit=Math.max(2,Math.ceil(Math.max(...values.flatMap(([,xs])=>xs.map(Math.abs)))/2)*2);
    const pos=v=>(50+Number(v)/limit*50).toFixed(2);
    return `<div class="range-delivery" aria-label="${esc(c.club)} delivery angles">
      <b>Delivery direction</b><span class="range-evidence-n">${values.reduce((n,[,xs])=>n+xs.length,0)} measured values</span>
      ${values.map(([key,xs])=>{const avg=meanKeyed(shots,key);const zero=key==='ftp'?'face square to path':'target line';const ends=key==='ftp'?['closed','open']:['left','right'];return `<div class="range-angle-group"><div class="range-angle-row">
        <span>${key==='ftp'?'F–P':key.toUpperCase()}</span><div class="range-angle-track" aria-label="${key==='ftp'?'Face-to-path':key==='path'?'Club path':'Face angle'}: ${xs.length} shots, mean ${baySgn(avg)} degrees; zero is ${zero}">
          ${xs.map(v=>`<i class="range-angle-dot" style="left:${pos(v)}%"></i>`).join('')}
          <i class="range-angle-mean" style="left:${pos(avg)}%"></i>
        </div><b>${baySgn(avg)}°</b><small>n=${xs.length}</small></div>
        <div class="range-angle-scale-row"><span></span><div class="range-angle-scale"><span>−${limit}°</span><span>+${limit}°</span></div></div>
        <p class="range-angle-reference">Center = ${zero}; negative ${ends[0]}, positive ${ends[1]}.</p></div>`;}).join('')}
    </div>`;
  };
  const metricSummary=c=>{
    const shots=struckShots(c);
    const specs=[['smash','Smash factor','×',2],['cs','Club speed','mph',1],['bs','Ball speed','mph',1],['spin','Spin','rpm',0],['la','Launch','°',1]];
    const rows=specs.map(([key,label,unit,dec])=>{
      const xs=finiteValues(shots,key); if(!xs.length)return '';
      const avg=xs.reduce((a,b)=>a+b,0)/xs.length,min=Math.min(...xs),max=Math.max(...xs);
      const span=max-min || Math.max(Math.abs(avg)*.08,1);
      const lo=min-span*.08,hi=max+span*.08;
      const pos=v=>Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100)).toFixed(2);
      const fmt=v=>dec===0?String(Math.round(v)):v.toFixed(dec);
      return `<div class="range-metric"><div class="range-metric-head"><span>${label}</span><b>${fmt(avg)} <small>${unit}</small></b><em>n=${xs.length}</em></div>
        <div class="range-metric-track" role="img" aria-label="${label}: mean ${fmt(avg)} ${unit}, ${xs.length} measured shots, range ${fmt(min)} to ${fmt(max)}">
          ${xs.map(v=>`<i style="left:${pos(v)}%"></i>`).join('')}<b style="left:${pos(avg)}%"></b></div>
        <div class="range-metric-range"><span>${fmt(min)}</span><span>range</span><span>${fmt(max)}</span></div></div>`;
    }).filter(Boolean);
    return rows.length?`<div class="range-evidence"><div class="range-evidence-title"><b>Measured-shot profile</b><span>remaining shots · dots show this day's range, not ideal bands · smash = ball ÷ club speed · spin rpm · launch degrees</span></div><div class="range-metric-grid">${rows.join('')}</div><p class="sm faint">Each metric uses only shots with that reading; n is its sample count. Strike efficiency (smash) describes speed transfer, not contact location.</p></div>`:'';
  };
  const evidenceBlock=c=>`<div class="range-evidence-club" data-club="${esc(c.club)}"><h4>${esc(c.club)} · ${struckShots(c).length} remaining shots</h4>${deliveryBlock(c)}${metricSummary(c)}</div>`;
  const caption=d.rangeCaption || (d.rangeSource
      ? 'Carry means are TrackMan\'s displayed averages. Total means for 9i and 56° are calculated from the transcribed rows. Target hits are the recorded checkmarks, not inferred from distance alone.'
      : 'Green is carry. Gold is total. Best 5 is the longest 5 carries of that batch.');
  const barBlock=c=>{
    const avg=avgOf(c);
    const del=rangeDelLine(delOf(c));
    const prem=premierMeans(c);
    const screen=avg.displayedCarry != null ? +avg.displayedCarry : null;
    const bestBar = prem && prem.carry != null
      ? `<div class="range-bar-row best"><span>Best ${prem.n}</span><span class="range-track"><i style="width:${prem.carry/max*100}%"></i></span><b>${prem.carry.toFixed(0)}</b></div>
      ${prem.total!=null?`<div class="range-bar-row total best-tot"><span>Best tot</span><span class="range-track"><i style="width:${prem.total/max*100}%"></i></span><b>${Number(prem.total).toFixed(0)}</b></div>`:''}`
      : '';
    const bestLine = prem ? `<p class="sm faint">${esc(premierLine(prem))}</p>` : '';
    const retainedIds = new Set(struckShots(c).map(s => s.shot));
    const targetHits = hits => (hits || []).filter(id => retainedIds.has(id)).length;
    if(avg.carry != null){
      return `<div class="range-club">
      <h4>${esc(c.club)} · ${avg.n} shots</h4>
      <div class="range-bar-row"><span>Carry</span><span class="range-track"><i style="width:${avg.carry/max*100}%"></i></span><b>${(+avg.carry).toFixed(0)}</b></div>
      ${avg.total!=null?`<div class="range-bar-row total"><span>Total</span><span class="range-track"><i style="width:${avg.total/max*100}%"></i></span><b>${(+avg.total).toFixed(0)}</b></div>`:''}
      ${bestBar}
      ${c.target!=null?`<p class="sm">Target ${c.target} yd · carry hits <b>${targetHits(c.carryHits)}/${retainedIds.size}</b> · total hits <b>${targetHits(c.totalHits)}/${retainedIds.size}</b></p>`:''}
      ${del?`<p class="sm faint">${esc(del)}</p>`:''}
      ${bestLine}
    </div>`;
    }
    if(screen != null){
      return `<div class="range-club">
      <h4>${esc(c.club)} · screen · n=${avg.displayedN || (c.shots||[]).length}</h4>
      <div class="range-bar-row"><span>Screen</span><span class="range-track"><i class="range-screen" style="width:${screen/max*100}%"></i></span><b>${screen.toFixed(0)}</b></div>
      <p class="sm faint">Per-shot carries were off-screen, so this cannot be cleaned.${del ? ' '+esc(del)+'.' : ''}</p>
      ${bestLine}
    </div>`;
    }
    if(del || prem){
      return `<div class="range-club">
      <h4>${esc(c.club)} · ${avg.n || (c.shots||[]).length} shots · no carry</h4>
      ${del?`<p class="sm faint">${esc(del)}. Per-shot carries were off-screen.</p>`:''}
      ${bestLine}
    </div>`;
    }
    return '';
  };
  const spreadBlock=c=>{
    const struck=struckShots(c).filter(s=>s.carry!=null && Number.isFinite(+s.carry));
    if(!struck.length){
      const del=rangeDelLine(delOf(c));
      const prem=premierMeans(c);
      return `<div class="range-club"><b>${esc(c.club)}</b>
      <p class="sm faint">No per-shot carries — that column was off-screen.${del ? ' '+esc(del)+'.' : ''}${prem ? ' '+esc(premierLine(prem))+'.' : ''}</p></div>`;
    }
    const carries=struck.map(s=>+s.carry);
    const top=new Set(premierShots(c));
    return `<div class="range-club"><b>${esc(c.club)}</b>
      <svg viewBox="0 0 300 84" role="img" aria-label="${esc(c.club)} carry spread: ${carries.join(', ')} yards.${c.target!=null?` Target ${c.target} yards.`:''}">
      <line x1="10" x2="290" y1="62" y2="62" stroke="currentColor" opacity=".35"/>
      ${c.target!=null?`<line x1="${x(c.target)}" x2="${x(c.target)}" y1="8" y2="65" stroke="var(--burg)" stroke-dasharray="4 3"/>`:''}
      ${struck.map((s,i)=>`<circle cx="${x(s.carry)}" cy="${18+(i%3)*15}" r="4" fill="${top.has(s)?'#aa842c':'var(--green)'}"><title>${top.has(s)?'Best · ':''}Shot ${s.shot}: ${Math.round(s.carry)} yd carry${s.total!=null?`, ${Math.round(s.total)} yd total`:''}</title></circle>`).join('')}
      <text x="10" y="80" fill="currentColor" font-size="11">0 yd</text><text x="290" y="80" text-anchor="end" fill="currentColor" font-size="11">${Math.round(max)} yd</text></svg>
      <p class="sm faint">Carry range ${Math.min(...carries).toFixed(0)}–${Math.max(...carries).toFixed(0)} yd${top.size?` · gold = best ${top.size}`:''}</p></div>`;
  };
  return `<section class="range-analysis" aria-label="Range shot analysis">
    <h3>Carry vs total</h3><p class="sm">Green = carry. Gold = total. Best 5 is the longest 5 carries of that batch (best 3 if fewer than 5) — still carry, not total. Distances in yards.</p>
    ${groups.map(barBlock).join('')}
    <p class="bvcap">${esc(caption)}</p>
    <h3>Every carry</h3><p class="sm">${groups.some(c=>c.target!=null)?'Vertical line = target distance. ':''}Green dots = remaining carries. Gold dots = the longest 5. All clubs share the same scale.</p>
    ${groups.map(spreadBlock).join('')}
    <h3>Delivery and shot quality</h3><p class="sm">Path and face use the target line as 0°. Face-to-path uses 0° for face square to path (negative = closed; positive = open). Outlined marker is the mean; small dots are individual remaining shots.</p>
    ${groups.map(evidenceBlock).join('')}
  </section>`;
}
// Presentation only: never round stored source measurements or analysis inputs.
function shotDisplayValue(key,value){
  if(value == null) return '—';
  if(typeof value === 'boolean') return value ? 'Yes' : 'No';
  if(key === 'height'){
    const feet = apexFeet(value);
    return feet == null ? String(value) : String(Math.round(feet));
  }
  if(['carry','total','videoTotal','side','curve'].includes(key) && value !== '' && Number.isFinite(Number(value)))
    return String(Math.round(Number(value)));
  return String(value);
}
function rangeShotTables(d){
  if(!Array.isArray(d.rangeShots)) return '';
  const groups=d.rangeShots.map(c=>({club:c.club, shots:struckShots(c), distanceSeconds:c.distanceSeconds, metricSeconds:c.metricSeconds}));
  const n=groups.reduce((s,c)=>s+c.shots.length,0);
  if(!n) return '';
  const all=[['shot','#'],['carry','Carry yd'],['total','Total yd'],['carryHit','Carry hit'],['totalHit','Total hit'],['side','Carry side'],['curve','Curve'],['height','Apex ft'],['cs','Club mph'],['bs','Ball mph'],['smash','Smash'],['la','Launch°'],['ld','Launch dir°'],['spin','Spin rpm'],['aoa','Attack°'],['path','Path°'],['face','Face°'],['ftp','F–P°'],['spinIndex','Spin index %'],['smashIndex','Smash index %'],['ballSpeedDiff','Ball speed diff mph'],['spinRateDiff','Spin rate diff rpm'],['videoTotal','Video total yd']];
  const cols=all.filter(([k])=>k==='shot'||groups.some(c=>c.shots.some(s=>s[k]!=null)));
  return `<h2>${n} shots · exact data</h2><div class="card"><p class="sm">Open a club below; swipe its table sideways for speed, spin and delivery. A dash means unavailable or not transcribed—not zero. ${groups.some(c=>c.shots.some(s=>s.videoTotal!=null))?'Video total preserves a differing screen reading; the original PDF total remains the summary input. ':''}${groups.some(c=>c.shots.some(s=>s.spinIndex!=null||s.smashIndex!=null))?'Index and difference columns are TrackMan source comparisons, not extra measured distance.':''}</p>
    ${groups.map(c=>`<details class="sect"><summary><b>${esc(c.club)} · ${c.shots.length}</b></summary>
      <div class="tscroll" tabindex="0" role="region" aria-label="${esc(c.club)} shot data"><table><thead><tr>${cols.map(([,l])=>`<th>${l}</th>`).join('')}</tr></thead><tbody>
      ${c.shots.map(s=>`<tr>${cols.map(([k])=>`<td>${esc(shotDisplayValue(k,s[k]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${c.distanceSeconds?`<p class="sm faint">Video reference: distance rows around ${c.distanceSeconds.join(', ')} seconds; supplementary columns around ${c.metricSeconds.join(', ')} seconds.</p>`:''}</details>`).join('')}
    ${d.rangeSource?`<details class="sect"><summary>Source & coverage</summary><p class="sm">${esc(d.rangeSource.source)} · ${esc(d.rangeSource.alias)}. ${esc(d.rangeSource.dateEvidence)} ${esc(d.rangeSource.coverage)}</p></details>`:''}</div>`;
}
function bayVisualMarkup(d){
  if(!d || !Array.isArray(d.clubs) || !d.clubs.length) return '';
  const delivery = analysisDelivery(d);
  const deliveryNote = d.rangeShots
    ? 'Path and face rings are the club averages for each block.'
    : (d.rangeDeliveryNote || '');
  return `${d.rangeShots?rangeShotVisuals(d):bayCarryVisual(d.clubs)}
    ${d.rangeShots?'':bayConsistencyVisual(d.clubs)}
    ${deliveryNote?`<p class="sm">${esc(deliveryNote)}</p>`:''}
    ${bayDeliveryVisual(delivery.length ? delivery : d.clubs)}`;
}
function roundReviewBays(){
  return (S.bays || []).map(b => ({
    ...b,
    detail:{ ...(b.detail || {}), clubs:analysisClubs(b.detail || {}) }
  }));
}
function roundBayVisuals(r){
  const i = (S.bays || []).findIndex(b => b._fid === r.review?.bayId);
  if(i < 0) return '';
  const b = S.bays[i], visuals = bayVisualMarkup(b.detail || {});
  if(!visuals) return '';
  return `<details class="card" id="round-range-reference"><summary>Optional comparison · ${esc(fmtDate(b.date))} range session</summary>
    <p class="sm">Separate practice session: ${esc(b.setup || '')}. Its range shots are not part of this round.</p>
    <button class="btn" data-action="open-bay" data-i="${i}">Open range charts & exact data</button></details>`;
}

const SESSION_TYPES = [['days','Days'],['cumulative','Cumulative']];
const DAY_FILTERS = [
  ['days','All'],
  ['outdoor','On-course'],
  ['range','Bay'],
  ['sim','Indoor'],
  ['film','Film'],
];
// Captures, mixed. Four types used to be four homes; they are filters on one list now.
function groupedBayDays(list){
  const groups=new Map();
  for(const item of list){
    const {b,i}=item;
    const key=b.date&&BAY_DISC(b)==='swing'?'range:'+b.date:'source:'+i;
    if(!groups.has(key))groups.set(key,{...item,members:[],day:key.startsWith('range:')?bayDayData(b):null});
    groups.get(key).members.push(item);
  }
  return [...groups.values()];
}
function allDayRows(){
  const rows = [];
  groupedBayDays((S.bays||[]).map((b,i)=>({b,i}))).forEach(({b,i,day,members}) => rows.push({
    date:b.date, kind:'range', title:day ? 'Range day' : b.mode || b.setup || 'Bay session',
    sub:day ? `${day.usable} usable shots · ${day.clubCount ?? day.clubs.length} clubs · ${members.length} source sessions` :
      [b.venue, bayLiveSetup(b) || b.setup].filter(Boolean).join(' · '),
    action:'open-bay', i, prov:'bay'
  }));
  (S.sessions || []).forEach((s, i) => rows.push({
    date:s.date, kind:'film', title:s.setup || 'Filmed session',
    sub:[sessionDiscipline(s), sessionGist(s)].filter(Boolean).join(' · '),
    action:'open-session', i, prov:'measured'
  }));
  (S.rounds || []).forEach((r, i) => rows.push({
    date:r.date, kind:r.sim ? 'sim' : 'outdoor', title:r.course || 'Round',
    sub:[r.score != null ? 'Score '+r.score : '', r.nine ? r.nine+' holes' : '',
         r.sim ? (r.trackmanHandicapRound ? 'TrackMan HCP round · indoor' : 'simulator · indoor') : (r.live ? 'logged live' : '')]
      .filter(Boolean).join(' · '),
    action:'open-round', i, prov:r.sim ? 'sim' : 'on-course'
  }));
  rows.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.title || '').localeCompare(b.title || ''));
  return rows;
}
function sessionShortcuts(){
  return `<section class="card session-shortcuts" aria-label="Activity and progress"><h2>The record</h2>
    <p class="sm">Activity keeps every day intact. Trends connect those days — path, face, what is working, what to do.</p>
    <div class="session-grid">
      <button class="session-tile" data-action="session-category" data-kind="days"><b>Activity</b><span>Every day and capture, newest first →</span></button>
      <button class="session-tile" data-action="session-category" data-kind="cumulative"><b>Progress & trends</b><span>Every club — remaining, best 5, path, face →</span></button>
    </div></section>`;
}
function sessionLibrary(kind='days'){
  const kinds = new Set(['days','cumulative','range','sim','outdoor','film']);
  if(!kinds.has(kind)) kind = 'days';
  const segs = `<div class="segbar" role="tablist" aria-label="Record">
    <button class="seg ${kind!=='cumulative'?'on':''}" data-action="session-category" data-kind="days">Activity</button>
    <button class="seg ${kind==='cumulative'?'on':''}" data-action="session-category" data-kind="cumulative">Trends</button>
  </div>`;
  if(kind === 'cumulative') return segs + cumulativeView();
  const filter = (kind === 'days' || !kind) ? 'days' : kind;
  const rows = allDayRows().filter(r => filter === 'days' || r.kind === filter);
  const pending = (filter==='days' || filter==='range') && !(S.bays||[]).some(b => b._fid==='bay-20260915-range-54')
    ? `<article class="card session-pending"><h3>Sep 15 · Range practice</h3><p class="sm">The 54-shot analysis is available in the latest coach feed. Reconnect and refresh to download this session.</p></article>` : '';
  return `${segs}
  <div class="session-filters" role="group" aria-label="Filter days">${DAY_FILTERS.map(([k,lab]) =>
    `<button class="btn ${filter===k?'':'ghost'}" data-action="session-category" data-kind="${k}" aria-pressed="${filter===k}">${lab}</button>`).join('')}</div>
  <h2>Activity by day</h2>
  <p class="sm faint">Newest first · ${rows.length} on file. A chip says what kind of day it was — it is not a second list.</p>
  ${pending}${rows.length ? rows.map(x => `<button class="card session-row" data-action="${esc(x.action)}"${
      x.i != null ? ` data-i="${x.i}"` : ''}${x.view ? ` data-view="${esc(x.view)}"` : ''}>
      <span class="session-date">${esc(x.date ? fmtDate(x.date) : 'Date unknown')} ${provBadge(x.prov)}</span>
      <b>${esc(x.title)}</b><span>${esc(x.sub || '')}</span>
      <span class="session-open">Open →</span></button>`).join('')
    : '<div class="card"><p>No days in this filter yet.</p></div>'}`;
}
function evoNow(disc){
  const e = evoFor(disc);
  if(!e || !e.metrics || !e.metrics.length) return null;
  const col = Math.max(0, (e.sessions || []).length - 1);
  return {
    lab: (e.sessions || [])[col] || 'latest batch',
    rows: e.metrics.map(m => ({
      name:m.name, state:m.state || '',
      mark:(m.marks && m.marks[col] != null) ? m.marks[col] : '—',
      s:m.s
    }))
  };
}

function clubBaseName(name){
  return String(name || '').replace(/\s*·\s*.*$/i, '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}
function clubPhaseOf(name){
  const raw = String(name || '');
  if(/after slot/i.test(raw)) return 'after slot';
  if(/before slot/i.test(raw)) return 'before slot';
  if(/·\s*open/i.test(raw)) return 'open';
  if(/·\s*window/i.test(raw)) return 'window';
  if(/·\s*rest/i.test(raw)) return 'rest';
  return 'stock';
}
function clubCanon(name){
  const raw = clubBaseName(name);
  // Explicit equipment qualifiers identify a different physical club. Never blend
  // an old iron with the current set just because their iron numbers match.
  const equipment = raw.match(/\[([^\]]+)\]/);
  if(equipment) return clubCanon(raw.replace(equipment[0], '').trim())+' ['+equipment[1]+']';
  if(/mini/i.test(raw)) return 'Mini';
  if(/driver/i.test(raw)) return 'Dr';
  const iron = raw.match(/(\d+)\s*-?\s*iron/i);
  if(iron) return iron[1] + 'i';
  const wood = raw.match(/(\d+)\s*-?\s*w(?:ood)?\b/i);
  if(wood) return wood[1] + 'W';
  const wedge = raw.match(/(\d{2})\s*°/);
  if(wedge) return wedge[1] + '°';
  if(/^pw\b/i.test(raw)) return 'PW';
  return clubAbbr(raw);
}
function clubEvidenceKey(name){
  const cue = String(name || '').match(/·\s*(before cue|club first)\b/i);
  return clubCanon(name)+(cue?' · '+cue[1].toLowerCase():'');
}
function clubCanonLabel(canon){
  const cue=String(canon).match(/^(.*?)\s*·\s*(before cue|club first)$/i);
  if(cue)return clubCanonLabel(cue[1])+' · '+cue[2];
  const equipment=String(canon).match(/^(.*?)\s*\[([^\]]+)\]$/);
  if(equipment)return clubCanonLabel(equipment[1])+' ['+equipment[2]+']';
  const fromBag = (S.carries || []).find(c => clubCanon(c.club) === canon);
  if(fromBag) return fromBag.club;
  const map = { Dr:'Driver', Mini:'Mini Driver', '3W':'3-wood', '5W':'5-wood',
    '2i':'2-iron', '3H':'3-hybrid', '4H':'4-hybrid', '4i':'4-iron', '5i':'5-iron', '6i':'6-iron', '7i':'7-iron', '8i':'8-iron', '9i':'9-iron',
    PW:'PW', '50°':'50°', '56°':'56°', '58°':'58°', '60°':'60°' };
  return map[canon] || canon;
}
function primaryClubsForDay(clubs){
  const list = clubs || [];
  const named = list.filter(c => clubPhaseOf(c.club) !== 'stock');
  const stock = list.filter(c => clubPhaseOf(c.club) === 'stock');
  if(named.some(c => ['open','window','rest'].includes(clubPhaseOf(c.club)))) return named;
  return stock.concat(named);
}
function fillDelivery(c){
  let path = c && c.path != null && Number.isFinite(+c.path) ? +(+c.path).toFixed(1) : null;
  let face = c && c.face != null && Number.isFinite(+c.face) ? +(+c.face).toFixed(1) : null;
  let ftp  = c && c.ftp  != null && Number.isFinite(+c.ftp)  ? +(+c.ftp).toFixed(1)  : null;
  if(ftp == null && face != null && path != null) ftp = +(face - path).toFixed(1);
  if(face == null && path != null && ftp != null) face = +(path + ftp).toFixed(1);
  if(path == null && face != null && ftp != null) path = +(face - ftp).toFixed(1);
  return { path, face, ftp };
}
function num1(v, d){
  if(v == null || !Number.isFinite(+v)) return null;
  return +(+v).toFixed(d);
}
function fillMetrics(c){
  const d = fillDelivery(c);
  const cs = num1(c && c.cs, 1), bs = num1(c && c.bs, 1);
  let smash = num1(c && c.smash, 2);
  if(smash == null && bs != null && cs) smash = +(bs / cs).toFixed(2);
  let dynLoft = num1(c && c.dynLoft, 1);
  let spinLoft = num1(c && c.spinLoft, 1);
  const aoa = num1(c && c.aoa, 1);
  if(spinLoft == null && dynLoft != null && aoa != null) spinLoft = +(dynLoft - aoa).toFixed(1);
  if(dynLoft == null && spinLoft != null && aoa != null) dynLoft = +(spinLoft + aoa).toFixed(1);
  return {
    ...d,
    smash, cs, bs, aoa, dynLoft, spinLoft,
    la: num1(c && c.la, 1),
    spin: c && c.spin != null && Number.isFinite(+c.spin) ? Math.round(+c.spin) : null,
    ld: num1(c && c.ld, 1),
    total: num1(c && c.total, 1)
  };
}
const BAG_CANON = ['Dr','Mini','3W','5W','2i','3H','4H','4i','5i','6i','7i','8i','9i','PW','50°','56°','58°','60°'];
function deliveryMatch(dels, club){
  const k = clubCanon(club), phase = clubPhaseOf(club);
  return (dels || []).find(d => d.club === club)
    || (dels || []).find(d => clubCanon(d.club) === k && clubPhaseOf(d.club) === phase)
    || null;
}
function shotAngles(del, key){
  return (del && del[key] ? del[key] : []).filter(v => v != null && Number.isFinite(+v)).map(Number);
}
function rollRemaining(pts){
  const metricKeys = ['carry','best','total','smash','cs','bs','la','spin','aoa','dynLoft','spinLoft','ld','path','face','ftp'];
  const metricCounts = {};
  const w = key => {
    let sum = 0, wt = 0;
    (pts || []).forEach(p => {
      const v = p[key];
      const explicit = p.metricCounts && Object.prototype.hasOwnProperty.call(p.metricCounts, key);
      const n = explicit ? p.metricCounts[key] : p.n;
      if(v == null || !Number.isFinite(+v)) return;
      if(n == null || !Number.isFinite(+n) || !(+n > 0)) return;
      sum += +v * +n;
      wt += +n;
    });
    metricCounts[key] = wt;
    return wt ? sum / wt : null;
  };
  const n = (pts || []).reduce((s, p) => s + (p.n != null && Number.isFinite(+p.n) ? +p.n : 0), 0);
  const raw = {
    n: n || null, metricCounts,
    carry: w('carry'), best: w('best'), total: w('total'),
    smash: w('smash'), cs: w('cs'), bs: w('bs'), la: w('la'), spin: w('spin'),
    aoa: w('aoa'), dynLoft: w('dynLoft'), spinLoft: w('spinLoft'), ld: w('ld'),
    path: w('path'), face: w('face'), ftp: w('ftp')
  };
  const d = fillDelivery(raw);
  return {
    ...raw, ...d,
    smash: raw.smash != null ? +(+raw.smash).toFixed(2) : null,
    spin: raw.spin != null ? Math.round(+raw.spin) : null
  };
}
function cumulativeClubSeries(){
  const by = new Map();
  baysFor('swing').slice().sort((a,b) => (a.b.date || '').localeCompare(b.b.date || '')).forEach(({ b, i }) => {
    const detail = b.detail || {};
    const dels = analysisDelivery(detail);
    primaryClubsForDay(analysisClubs(detail)).forEach(c => {
      const k = clubEvidenceKey(c.club);
      if(!k) return;
      const d = fillMetrics(c);
      if(d.path == null && d.face == null && c.carry == null && c.best == null) return;
      const del = deliveryMatch(dels, c.club);
      if(!by.has(k)) by.set(k, []);
      by.get(k).push({
        date: b.date, i, phase: clubPhaseOf(c.club), metricCounts: c.metricCounts,
        n: c.n, carry: c.carry, best: c.best, bestN: c.bestN, total: d.total,
        smash: d.smash, cs: d.cs, bs: d.bs, la: d.la, spin: d.spin,
        aoa: d.aoa, dynLoft: d.dynLoft, spinLoft: d.spinLoft, ld: d.ld,
        path: d.path, face: d.face, ftp: d.ftp,
        paths: shotAngles(del, 'paths'),
        faces: shotAngles(del, 'faces')
      });
    });
  });
  return by;
}
function bagRank(club){
  const k = BAG_CANON.indexOf(clubCanon(String(club).replace(/\[[^\]]+\]/g,'')));
  return k < 0 ? BAG_CANON.length : k;
}
function cumulativeClubKeys(by){
  return BAG_CANON.filter(k => by.has(k)).concat([...by.keys()].filter(k => !BAG_CANON.includes(k)).sort((a,b)=>bagRank(a)-bagRank(b)||a.localeCompare(b)));
}
function cumulativeClubDelivery(){
  const by = cumulativeClubSeries();
  if(!by.size) return [];
  return cumulativeClubKeys(by).map(k => {
    const pts = by.get(k);
    const roll = rollRemaining(pts);
    return {
      club: clubCanonLabel(k),
      path: roll.path, face: roll.face, ftp: roll.ftp, n: roll.n,
      paths: pts.flatMap(p => p.paths || []),
      faces: pts.flatMap(p => p.faces || [])
    };
  }).filter(d => (d.path != null && Number.isFinite(+d.path)) || (d.face != null && Number.isFinite(+d.face)));
}
function cumulativeClubFaceCard(){
  const viz = bayDeliveryVisual(cumulativeClubDelivery());
  if(!viz) return '';
  return `<div class="card">
    <h2>Every club · path + face ${provBadge('bay')}</h2>
    <p class="sm">Every remaining shot on file, one row per club. Small dots are the shots; rings are the rolling remaining mean. No slot, no window — after-slot stays on the day it happened.</p>
    ${viz}
  </div>`;
}
function cumulativeBagTable(){
  const by = cumulativeClubSeries();
  if(!by.size) return '';
  const keys = cumulativeClubKeys(by);
  const yd = v => v == null || !Number.isFinite(+v) ? '·' : String(Math.round(v));
  const deg = v => v == null || !Number.isFinite(+v) ? '·' : baySgn(v) + '°';
  const smash = v => v == null || !Number.isFinite(+v) ? '·' : Number(v).toFixed(2);
  const mph = v => v == null || !Number.isFinite(+v) ? '·' : Number(v).toFixed(1).replace(/\.0$/, '');
  const spin = v => v == null || !Number.isFinite(+v) ? '·' : String(Math.round(v));
  return `<div class="tscroll bay-clubs cum-bag"><table>
    <thead><tr>
      <th>CLUB</th><th>BEST 5</th><th>CARRY</th><th>SMASH</th><th>CLUB</th><th>BALL</th>
      <th>LAUNCH°</th><th>SPIN</th><th>AoA°</th><th>DYN LOFT°</th>
      <th>PATH°</th><th>FACE°</th><th>F–P°</th><th>DIR°</th><th>N</th><th>DAY</th>
    </tr></thead>
    <tbody>${keys.map(k => {
      const pts = by.get(k);
      const last = pts[pts.length - 1];
      const roll = rollRemaining(pts);
      const firstBest = pts.find(p => p.best != null);
      const lastBest = [...pts].reverse().find(p => p.best != null);
      const delta = firstBest && lastBest && pts.length > 1 && firstBest !== lastBest
        ? +(lastBest.best - firstBest.best).toFixed(1) : null;
      return `<tr data-action="open-bay" data-i="${last.i}" style="cursor:pointer">
        <td><b>${esc(clubCanonLabel(k))}</b></td>
        <td><b class="cum-best">${yd(lastBest ? lastBest.best : roll.best)}</b>${delta != null ? `<div class="sm faint">${delta > 0 ? '+' : ''}${delta}</div>` : ''}</td>
        <td>${yd(roll.carry)}</td>
        <td>${smash(roll.smash)}</td>
        <td>${mph(roll.cs)}</td>
        <td>${mph(roll.bs)}</td>
        <td>${yd(roll.la)}</td>
        <td>${spin(roll.spin)}</td>
        <td>${deg(roll.aoa)}</td>
        <td>${deg(roll.dynLoft)}</td>
        <td>${deg(roll.path)}</td>
        <td>${deg(roll.face)}</td>
        <td>${deg(roll.ftp)}</td>
        <td>${deg(roll.ld)}</td>
        <td>${roll.n == null ? '·' : roll.n}</td>
        <td>${esc(fmtDate(last.date))}</td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>
  <p class="sm faint" style="margin-top:8px">Rolling remaining mean of every club on file, weighted by remaining n across days. One row per club — slot and window stay on the day they happened. Best 5 is the latest batch ceiling, in burgundy. Missing readings stay a dash. Open a day to see its captured shots and source. Indoor carry is a simulator result, not a calibrated outdoor playing yardage.</p>`;
}
function cumulativeBagCard(fromHome){
  const table = cumulativeBagTable();
  if(!table) return '';
  return `<div class="card">
    <h2>Every club · remaining & best 5 ${provBadge('bay')}</h2>
    <p class="sm">The bag, read off the bays. Smash, speeds, launch, spin, attack, path, face — the numbers that measure. Come back after the next lounge day and watch the row move.</p>
    ${table}
    ${fromHome ? `<div class="linkrow" data-action="session-category" data-kind="cumulative" style="border-bottom:none;margin-top:8px">
      <span class="sm"><b>Full cumulative</b> — path across days, what to do</span><span class="arr">→</span></div>` : ''}
  </div>`;
}

function cumulativePathBays(){
  return baysFor('swing').filter(o =>
    analysisDelivery(o.b.detail || {}).some(d => d.path != null && Number.isFinite(+d.path)));
}
function cumulativeFlightRead(delivery){
  const rows = (delivery || []).filter(d => d.path != null && Number.isFinite(+d.path));
  if(!rows.length) return '';
  const mean = xs => xs.reduce((a,b)=>a+b,0)/xs.length;
  const paths = rows.map(d => +d.path);
  const faces = rows.filter(d => d.face != null && Number.isFinite(+d.face)).map(d => +d.face);
  const ftps = rows.filter(d => d.ftp != null && Number.isFinite(+d.ftp)).map(d => +d.ftp);
  const allLeft = paths.every(p => p < 0);
  const meanP = mean(paths);
  const meanF = faces.length ? mean(faces) : null;
  const meanFtp = ftps.length ? mean(ftps) : null;
  let ball = 'Not enough face numbers on this session to name the curve.';
  if(meanF != null && meanFtp != null){
    if(meanF < 0 && meanFtp > 0) ball = 'Face left of the target and open to that path. For a centered strike, this tends toward a left start and rightward curve. This describes the session averages; individual shots may differ.';
    else if(meanF < 0 && meanFtp < 0) ball = 'Face left of the target and closed to the path. Start left, curve left.';
    else if(meanF > 0 && meanFtp > 0) ball = 'Face right of the target and open to the path. Start right, curve right.';
    else ball = 'Face right of the target and closed to the path. Start right, curve left.';
  }
  return `<p class="sm cum-flight"><b>${allLeft ? 'Every club path on this session is left of the target' : 'Club path is mixed'}</b>
    · mean path ${esc(baySgn(meanP))}°${meanF != null ? ` · mean face ${esc(baySgn(meanF))}°` : ''}${meanFtp != null ? ` · mean face-to-path ${esc(baySgn(meanFtp))}°` : ''}.
    ${esc(ball)} Test path and face together rather than treating either average as a swing diagnosis. ${meaningBtn('faceAtImpact')}</p>`;
}
function cumulativePathHistory(){
  const list = cumulativePathBays();
  if(!list.length) return '';
  const pos = v => Math.max(0, Math.min(100, 50 + (+v / 16 * 50))).toFixed(1);
  return `<div class="cump-hist" aria-label="Club path across bay days">
    <div class="bvtitle"><b>Path across days</b><span>left ← 0° → right</span></div>
    ${list.map(({ b }) => {
      const rows = analysisDelivery(b.detail || {}).filter(d => d.path != null && Number.isFinite(+d.path));
      const avg = rows.reduce((s,d)=>s+(+d.path),0)/rows.length;
      return `<div class="cump-row">
        <span class="cump-date">${esc(fmtDate(b.date))}</span>
        <span class="bvdaxis">${rows.map(d =>
          `<i class="bvdshot path" style="left:${pos(d.path)}%" title="${esc(clubTag(d.club))} ${baySgn(d.path)}°"></i>`).join('')}
          <i class="bvdot path" style="left:${pos(avg)}%" title="Session mean ${baySgn(avg)}°"></i></span>
        <b>${esc(baySgn(avg))}°</b></div>`;
    }).join('')}
    <p class="bvcap">Each small dot is one club's average path that day. The ring is the mean of those clubs — a shape, not a number to type. Negative is out-to-in.</p>
  </div>`;
}

// Derived from the same reviewed cohorts as Days. Nothing here writes playing yardages.
function cumulativeOverview(){
  const by = cumulativeClubSeries();
  const rows = cumulativeClubKeys(by).map(k => {
    const pts = by.get(k), roll = rollRemaining(pts);
    return {k, pts, roll, last:pts[pts.length-1]};
  });
  const num = (v,d=1) => v == null || !Number.isFinite(+v) ? '—' : (+v).toFixed(d);
  const scale = Math.max(1,...rows.map(r=>r.roll.carry || 0));
  const candidates = rows.map(r=>{
    const p = [...r.pts].reverse().find(p=>p.carry != null && p.best != null && p.n >= 5);
    return {...r,p,gap:p ? p.best-p.carry : -1};
  }).filter(r=>r.p && r.gap >= 0).sort((a,b)=>b.gap-a.gap);
  const focus = candidates[0];
  return `<nav class="cum-jumps" aria-label="Cumulative sections">
    <a href="#cum-plan">Plan</a><a href="#cum-bag">Bag & trends</a><a href="#cum-course">On course</a><a href="#cum-evidence">Evidence</a>
  </nav>
  <section class="card cum-plan" id="cum-plan">
    <span class="eyebrow">Your next session</span><h2>Turn the record into a test</h2>
    ${focus ? `<p><b>${esc(clubCanonLabel(focus.k))}: make the usual shot more like your better ones.</b>
    In the ${esc(fmtDate(focus.p.date))} block, retained carry averaged ${num(focus.p.carry,0)} yd; best ${focus.p.bestN || 5} averaged ${num(focus.p.best,0)} yd.
    That ${num(focus.gap,0)} yd gap is a consistency question, not promised distance.</p>
    <div class="cum-steps"><div><b>01 · Establish</b><p>Warm up, then record 10 shots with this club and one target. Keep the same setup and ball conditions.</p></div>
    <div><b>02 · Compare</b><p>Compare retained carry and its spread with this block. Track path and face-to-path alongside it; chasing the longest shot alone will miss the pattern.</p></div>
    <div><b>03 · Decide</b><p>Look for a smaller gap to your best shots without a wider miss. Repeat on another day before changing a playing yardage.</p></div></div>
    <button class="btn" data-action="open-bay" data-i="${focus.p.i}">Open the baseline session</button>`
    : '<p>Build a baseline: record 10 shots with one club, one target and readable carry/total. Add path and face when available.</p>'}
    <p class="sm faint">Suggested measurement plan. The club is selected by the largest available latest-block best-shot gap, not estimated strokes lost.</p>
  </section>
  <section class="card" id="cum-bag"><span class="eyebrow">Range evidence</span><h2>Your bag at a glance</h2>
    <p class="sm">Bars show rolling indoor carry. Open a club for its session history and delivery. Total includes roll; carry is distance through the air.</p>
    <div class="cum-club-list">${rows.map(({k,pts,roll,last})=>{
      const measured = pts.filter(p=>p.carry != null);
      const history = measured.slice(-6);
      const max = Math.max(1,...history.map(p=>p.carry));
      return `<details class="cum-club"><summary><span class="cum-club-name">${esc(clubCanonLabel(k))}</span>
        <span class="cum-bar"><i style="width:${Math.max(0,(roll.carry || 0)/scale*100)}%"></i></span>
        <span><b>${num(roll.carry,0)}</b><small>yd carry · n=${roll.metricCounts.carry || 0}</small></span></summary>
        <div class="cum-club-body"><div class="cum-metrics">
          <span><b>${num(roll.total,0)}</b>Total yd · n=${roll.metricCounts.total || 0}</span>
          <span><b>${num(roll.smash,2)}</b>Smash · n=${roll.metricCounts.smash || 0}</span>
          <span><b>${num(roll.path)}°</b>Path · n=${roll.metricCounts.path || 0}</span>
          <span><b>${num(roll.ftp)}°</b>Face–path · n=${roll.metricCounts.ftp || 0}</span>
        </div><p class="sm">Smash is ball speed ÷ club speed. Path is club travel relative to target; face–path is where the face points relative to that travel. Positive angles point right, negative left.</p>
        <h3>Recent carry readings</h3>
        ${history.map(p=>`<button class="cum-history" data-action="open-bay" data-i="${p.i}"><span>${esc(fmtDate(p.date))}<small>${esc(p.phase)} · n=${p.metricCounts?.carry ?? p.n ?? '—'}</small></span><span class="cum-bar"><i style="width:${Math.max(0,p.carry/max*100)}%"></i></span><b>${num(p.carry,0)}</b></button>`).join('') || '<p class="sm">No readable carry history yet.</p>'}
        <p class="sm faint">Up to six recorded blocks; same-day blocks are not separate days. Setup, intent and conditions can differ, so movement alone does not prove improvement.</p>
        <div class="club-history-actions"><button class="btn" data-action="club-history" data-club="${esc(k)}">Full club history →</button><button class="btn ghost" data-action="open-bay" data-i="${last.i}">Latest source · ${esc(fmtDate(last.date))}</button></div></div></details>`;
    }).join('') || '<p>No reviewed range clubs yet. Open Days to check your sessions.</p>'}</div>
  </section>`;
}
function cumulativeView(){
  const C = areaCards();
  const { areas:A } = gameAreas(C.cards);
  const outdoor = realRounds().length;
  const indoor = (S.rounds || []).filter(r => r.sim).length;
  const bays = (S.bays || []).length;
  const films = (S.sessions || []).length;
  const counted = AREAS.filter(k => A[k]);
  const thin = counted.length && Math.min(...counted.map(k => A[k].n)) < 36;
  const sig = coachSignals();
  const f = coachFocus(sig);
  const ft = focusTag(f);
  const since = coachSince();
  const pathBays = cumulativePathBays();
  const latest = pathBays[0] || null;
  const delivery = latest ? analysisDelivery(latest.b.detail || {}) : [];
  const openFaults = (S.faults || []).filter(x => faultState(x) === 'open');
  const shutFaults = (S.faults || []).filter(x => faultState(x) !== 'open');
  const evoBits = ['swing','putting','short-game'].flatMap(d => {
    const now = evoNow(d);
    return now ? now.rows.map(r => ({ disc:d, lab:now.lab, ...r })) : [];
  });
  const evoGood = evoBits.filter(r => r.mark === '\u2713' || r.mark === '~');
  const evoBad = evoBits.filter(r => r.mark === '\u2717' || r.mark === '?');
  const allPathsLeft = pathBays.length && pathBays.every(({ b }) => {
    const rows = analysisDelivery(b.detail || {}).filter(d => d.path != null && Number.isFinite(+d.path));
    return rows.length && rows.every(d => +d.path < 0);
  });
  const recs = (S.actions || []).filter(a => !a.done);
  const recShow = recs.filter(a => a.pri).concat(recs.filter(a => !a.pri)).slice(0, 4);
  const tile = k => {
    const a = A[k];
    const on = f && areaOf(f) === k;
    return `<div class="area${on ? ' focus' : ''}">
      <div class="l">${esc(AREA_LAB[k])}${on ? ' · focus' : ''}</div>
      ${a ? `<div class="v">${esc(a.v)}</div><div class="u">${esc(a.u)}${a.raw ? ` · ${esc(a.raw)}` : ''} · n=${a.n}</div>
             <div class="rd">${a.read}</div>`
          : `<div class="v faint">—</div><div class="u">not logged yet</div>
             <div class="rd">Log a live round and this fills itself in.</div>`}
    </div>`;
  };
  return `
  <h2>Cumulative</h2>
  <div class="card cum-intro">
    <p class="sm">Days stay days. This is what they add up to — the analysis, the pictures, and what to do next. It updates when reviewed data is imported. Sample counts show coverage, not measurement accuracy.</p>
    <div class="cum-n">
      <span>${C.liveHoles} live holes</span>
      <span>${outdoor} outdoor round${outdoor===1?'':'s'}</span>
      <span>${bays} bay session${bays===1?'':'s'}</span>
      <span>${films} film day${films===1?'':'s'}</span>
      ${indoor ? `<span>${indoor} indoor — listed, not in the four</span>` : ''}
    </div>
    ${since.length ? `<p class="sm faint" style="margin-top:8px">Standing on ${esc(since.join(' · '))}.</p>` : ''}
  </div>

  ${cumulativeOverview()}
  <details class="card cum-detail"><summary>All club metrics · full table</summary>${cumulativeBagTable()}</details>
  <details class="cum-detail"><summary class="card">Delivery patterns · path & face</summary>
  ${cumulativeClubFaceCard()}</details>

  ${f ? `<div class="card">
    <h2>The one thing</h2>
    <div class="tipcard ${f.sev === 'good' ? 'green' : ''}${rail(f.ev)}">
      <div class="src">Focus right now · ${esc(f.src)}${evTag(f.ev)}</div>
      <h4>${f.h}</h4>${expandable(f.b)}
      ${ft ? faultDrillRow(ft) : ''}
    </div>
  </div>` : ''}

  <div class="card">
    <h2 id="cum-evidence">Working · needs work</h2>
    <p class="sm faint">Closed faults and checkmarks on one side. Open faults and the measured miss on the other. These coaching assessments change when reviewed findings are published.</p>
    <div class="cum-split">
      <div class="cum-col work">
        <h3>Working</h3>
        ${shutFaults.length ? `<ul>${shutFaults.map(x =>
          `<li><b>${esc(faultLabel(x.tag))}</b> · ${faultState(x)==='downgraded'?'downgraded':'measured shut'}</li>`).join('')}</ul>`
          : '<p class="sm faint">Nothing measured shut yet.</p>'}
        ${evoGood.length ? `<p class="sm" style="margin-top:8px">${evoGood.map(r =>
          `<span class="cum-mark good">${esc(r.mark)} ${esc(r.name)}</span>`).join('')}</p>` : ''}
      </div>
      <div class="cum-col need">
        <h3>Needs work</h3>
        ${allPathsLeft ? `<p class="sm"><b>Out-to-in path</b> — every measured club, every bay day. That is the swing job.</p>` : ''}
        ${openFaults.length ? `<ul>${openFaults.map(x =>
          `<li><b>${esc(faultLabel(x.tag))}</b> · ${esc(faultDisc(x).replace('-', ' '))}</li>`).join('')}</ul>`
          : '<p class="sm faint">No open faults on the card.</p>'}
        ${evoBad.length ? `<p class="sm" style="margin-top:8px">${evoBad.map(r =>
          `<span class="cum-mark bad">${esc(r.mark)} ${esc(r.name)}</span>`).join('')}</p>` : ''}
      </div>
    </div>
  </div>

  <div class="card">
    <h2>Club path + face ${provBadge('bay')}</h2>
    <p class="sm">Path describes club travel; face helps explain start direction and face-to-path helps explain curvature. Launch-monitor readings alone do not establish the body movement causing them.</p>
    <div class="hipcompare">${pathDiagram()}</div>
    ${latest ? `<p class="sm faint" style="margin-top:10px">Latest measured day · ${esc(fmtDate(latest.b.date))} · ${esc(latest.b.mode || latest.b.setup || 'bay')}. ${provBadge('trackman')}</p>
      ${cumulativeFlightRead(delivery)}` : '<p class="sm">No bay session has a path reading yet.</p>'}
    ${cumulativePathHistory()}
  </div>

  <div class="card">
    <h2 id="cum-course">On course ${provBadge('on-course')}</h2>
    <p class="sm faint">${C.cards.length ? areaProvLine(C) : 'Nothing on-course on file yet.'}
      ${indoor ? ' Indoor rounds are days you can open. They never enter these four.' : ''}</p>
    <div class="areagrid">${AREAS.map(tile).join('')}</div>
    ${thin ? `<p class="sm faint">Thin sample — some of these rest on fewer than 36 recorded holes, which is a flag rather than a rate.</p>` : ''}
  </div>

  ${latest && latest.b.finding ? `<div class="card cum-lane">
    <h2>Latest from the bay · ${esc(fmtDate(latest.b.date))} ${provBadge('bay')}</h2>
    ${expandable(latest.b.finding)}
    <div class="linkrow" data-action="open-bay" data-i="${latest.i}" style="margin-top:8px;border-bottom:none">
      <span class="sm"><b>Open that day</b> — every shot, the charts, the table</span><span class="arr">→</span></div>
  </div>` : ''}

  ${recShow.length ? `<div class="card">
    <h2>What to do</h2>
    <p class="sm faint">Open items, priority first. The work lives here so it does not hide behind another door.</p>
    ${recShow.map(a => `<div class="cum-rec">${expandable(a.text)}</div>`).join('')}
  </div>` : ''}

  <div class="card"><h2>Explore the whole record</h2>
    <p class="sm">Simulator scores and shot profiles have their own context. Putting, short-game and swing assessments above retain their reviewed evidence.</p>
    <div class="cum-jumps"><button class="btn" data-action="session-category" data-kind="sim">Simulator rounds (${indoor})</button><button class="btn" data-action="session-category" data-kind="film">Swing & putting film (${films})</button></div>
  </div>
  <div class="card flat">
    <div class="linkrow" data-action="session-category" data-kind="days" style="border-bottom:none">
      <span><b>Days →</b><span class="sm"> the captures this picture is standing on</span></span><span class="arr">→</span></div>
  </div>`;
}
// NEWEST FIRST, same row shape as the film log — the lab still reads as one record of what
// has been captured, with the BAY chip saying which kind of capture a row was.
function bayLog(list){
  return `<p class="sm faint" style="margin-bottom:2px">Tap a session for every number it produced.</p>
  ${groupedBayDays(list).map(({ b, i, day }) => `<div class="seslog" data-action="open-bay" data-i="${i}">
    <div class="sesh"><b>${fmtDate(b.date)}</b><span class="sesm"><span class="bayc">BAY</span>${
      esc(day ? `${day.usable} usable shots · ${day.clubCount ?? day.clubs.length} clubs` : baySize(b))}${b.detail ? ' ▸' : ''}</span></div>
    <div class="sesg">${esc(day ? 'Full range day · all source sessions combined' : bayGist(b))}</div>
  </div>`).join('')}`;
}
// ----- The Combine (Sep 11 2026) -----
// Trackman's own test: three shots each to nine target yardages plus driver, twice over —
// 60 shots — scored 0–100 against the distance carried and how far offline it finished.
// The only thing a bay produces that is directly comparable against ITSELF, which is what
// makes it a BENCHMARK rather than a session, and why it renders as a table of results
// rather than into the labs.
//
// Two rules borrowed from the drill log, both about not drawing a conclusion out of two
// numbers: the trend line needs THREE results, and a per-target row only renders where the
// target was actually hit at (an absent yardage is absent, never a zero).
function combineCard(){
  const list = (S.combines || []).slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  if(!list.length) return '';
  const last = list[list.length - 1];
  const scored = list.filter(c => c.score != null).map(c => c.score);
  const yds = [...new Set(list.flatMap(c => (c.targets || []).map(t => t.yds)))].sort((a, b) => a - b);
  return `<h2>The Combine</h2>
  <div class="card">
    <div class="rowgrid g3">
      <div class="stat"><div class="v">${esc(last.score != null ? last.score : '—')}${meaningBtn('combineScore')}</div>
        <div class="l">Latest ${provBadge('trackman')}</div></div>
      <div class="stat"><div class="v">${esc(scored.length ? Math.max(...scored) : '—')}</div>
        <div class="l">Best</div></div>
      <div class="stat"><div class="v">${list.length}</div><div class="l">Taken</div></div>
    </div>
    ${scored.length >= 3 ? `<div class="trend" style="color:var(--t-bay);margin-top:10px">${spark(scored, 30, 'var(--t-bay)')}</div>`
      : `<p class="sm faint" style="margin-top:8px">A trend needs three results — two points are a line through anything.</p>`}
    ${yds.length ? `<div class="tscroll" style="margin-top:10px"><table>
      <thead><tr><th>TARGET</th>${list.map(c => `<th>${esc(fmtDate(c.date).replace(/,.*$/, ''))}</th>`).join('')}</tr></thead>
      <tbody>${yds.map(y => `<tr><td><b>${esc(y)}</b></td>${list.map(c => {
        const t = (c.targets || []).find(x => x.yds === y);
        return `<td>${t ? esc(t.score != null ? t.score : (t.avgDist != null ? t.avgDist + '′' : '·')) : '·'}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="sm faint" style="margin-top:8px">Score out of 100 per target — distance carried and how far
        offline it finished. A blank is a yardage that test did not ask for.</p>` : ''}
    ${last.note ? `<p class="sm" style="margin-top:8px">"${esc(last.note)}"</p>` : ''}
    ${evDrawer('combine-ev', 'These scores', 'bay',
      `${list.length} Combine${list.length === 1 ? '' : 's'}${last.venue ? ' · ' + last.venue : ''}`,
      'A fixed protocol to fixed targets on a mat — which is what makes it comparable to your own earlier attempts, and what stops it saying anything about a shot off a slope in wind.')}
  </div>`;
}
function bayBlock(disc, empty){
  const list = baysFor(disc);
  return `${disc === 'swing' ? sessionShortcuts() : ''}<h2>The bay · measured numbers</h2>
  <div class="card">
    ${list.length ? bayLog(list) : `<p class="sm">${empty}</p>`}
  </div>`;
}
function sixMetricGuide(b){
  if(!b || b._fid !== 'bay-six-metric-baseline-20260916-v1') return '';
  return `<h2>What these six numbers mean</h2><div class="card">
    <p class="sm">${provBadge('trackman')} This is one TrackMan shot—not a club average. Compare future readings only with the same confirmed club, intended shot and conditions. ${meaningBtn('faceAtImpact')}${meaningBtn('cons')}${meaningBtn('carry')}</p>
    <div class="rowgrid g3" style="margin-top:10px">
      <div class="stat"><div class="v">128.5</div><div class="l">Ball speed · mph</div><p class="sm">How fast the ball left the face. Higher at a similar swing speed usually means more distance.</p></div>
      <div class="stat"><div class="v">1.42</div><div class="l">Smash factor</div><p class="sm">Strike efficiency: ball speed divided by club speed. Higher with the same club and speed means a more centered strike. Driver-only reference: 1.47–1.50 is excellent.</p></div>
      <div class="stat"><div class="v">−1.6° ${meaningBtn('faceAtImpact')}</div><div class="l">Face angle ${provBadge('trackman')}</div><p class="sm">Start direction. Negative means the face pointed left, so this ball started left of the target line.</p></div>
      <div class="stat"><div class="v">+6.5°</div><div class="l">Face-to-path</div><p class="sm">Curve control. Positive means the face was open to the path. With the −1.6° face, this is a left-starting ball that peels right—a pull fade / bigger-cut pattern. Bring it closer to zero before chasing speed.</p></div>
      <div class="stat"><div class="v">3,979</div><div class="l">Spin rate · rpm</div><p class="sm">Controls flight, roll and how much the ball can curve. The club is unconfirmed, so this is a comparison number—not yet called high or low.</p></div>
      <div class="stat"><div class="v">193.7 ${meaningBtn('carry')}</div><div class="l">Carry · yd ${provBadge('bay')}</div><p class="sm">Air distance before roll—the number for clearing hazards and holding greens. It is not a new bag yardage until repeated.</p></div>
    </div>
    <p class="sm" style="margin-top:10px"><b>Your immediate priority:</b> improve face-to-path consistency while keeping the face near your intended start line. That makes the ball flight more predictable; speed and carry become easier to trust afterward.</p>
  </div>`;
}
function bayDayData(b){
  const api=window.CaddieBayTakeaways;
  if(!api||!b.date||BAY_DISC(b)!=='swing')return null;
  const bays=(S.bays||[]).map((x,index)=>({...x,index,detail:{...(x.detail||{}),
    rangeShots:(x.detail?.rangeShots||[]).map(g=>({...g,canon:clubEvidenceKey(g.club),canonicalLabel:/\[|·\s*(before cue|club first)/i.test(g.club)?clubCanonLabel(clubEvidenceKey(g.club)):undefined}))}}));
  return api.prepare(b.date,bays,isClearMishit);
}
function bayDayTakeaways(b,day=bayDayData(b)){
  const api=window.CaddieBayTakeaways;
  if(!day)return '';
  return api.render(day,api.build(day));
}
// Authored interpretation stays visible on the combined day as well as its source.
// Numeric charts still use the retained shot readers; this never changes the cohort.
function baySessionReview(review){
  if(!review) return '';
  return `<section class="card bay-session-review" aria-label="Session analysis">
    <h3>${esc(review.title || 'Session read')}</h3>
    <div class="rowgrid ${review.tiles?.length===4?'g2':'g3'}">${(review.tiles || []).map(m=>`<div class="stat"><div class="v">${esc(m.v)}</div><div class="l">${esc(m.k)}</div><p class="sm">${esc(m.n)}</p></div>`).join('')}</div>
    <p class="sm">${esc(review.takeaway)}</p><p class="sm"><b>Club first:</b> ${esc(review.cue)}</p>
    ${review.comparisons?.length?`<details class="sect cue-metrics"><summary>4i &amp; 7i · before and after numbers</summary><div class="rowgrid g2">${review.comparisons.map(c=>`<div class="cue-comparison"><h4>${esc(c.title)}</h4><table><thead><tr><th>Metric</th><th>Before</th><th>Club first</th></tr></thead><tbody><tr><td>Kept</td><td>${esc(c.beforeCount)}</td><td>${esc(c.afterCount)}</td></tr>${c.rows.map(r=>`<tr><td>${esc(r.label)}</td><td>${esc(r.before)}</td><td>${esc(r.after)}</td></tr>`).join('')}</tbody></table></div>`).join('')}</div></details>`:''}
    <details class="sect"><summary>Interpretation and next test</summary>${prose(review.story || '')}</details>
    <details class="sect"><summary>Exclusions and source checks</summary>${prose(review.exclusions || '')}${prose(review.limits || '')}<p class="sm">${(review.references || []).filter(r=>/^https:\/\/www\.trackman\.com\//.test(r.url)).map(r=>`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)}</a>`).join(' · ')}</p></details>
  </section>`;
}
function bayView(i){
  const sourceOnly=String(i).startsWith('source:');
  i=sourceOnly?Number(String(i).slice(7)):+i;
  let b = (S.bays || [])[i];
  if(!b) return game();
  const day=sourceOnly ? null : bayDayData(b);
  const sources=day ? (S.bays||[]).map((x,index)=>({b:x,i:index})).filter(x=>x.b.date===b.date&&BAY_DISC(x.b)==='swing') : [];
  const reviews=(day ? sources.map(x=>x.b) : [b]).map(x=>x.detail?.sessionReview).filter(Boolean);
  // Longest club first (Jack, Nov 4 2026): the day view follows bag order, not upload order.
  const dayClubs = day?.usable ? [...day.clubs].sort((x,y)=>bagRank(x.club)-bagRank(y.club)||x.club.localeCompare(y.club)) : null;
  const d = day?.usable ? {combinedDay:true,clubs:dayClubs.map(g=>({club:g.club,n:g.shots.length})),rangeShots:dayClubs,
    rangeCaption:'One combined full-day set per club. Missing-distance rows and clear mishits excluded in their original source blocks.'} : b.detail || {};
  if(day?.usable)b={...b,detail:d,mode:'Range day',setup:'All range and Map My Bag sessions combined',sessionKind:'range-day',venue:'Full-day range review',ball:'See source notes',norm:'See source notes',spin:'See source notes',
    finding:`${day.usable} usable shots across ${day.clubCount ?? day.clubs.length} clubs. Equipment and explicit cue phases stay separate; averages use individual retained readings, not averages of block averages.`};
  const analyzed = analysisClubs(d);
  const delivery = analysisDelivery(d);
  const clubRows = analyzed.map(c => {
    const x = delivery.find(v => v.club === c.club);
    const row = { ...c };
    if(row.path == null && x && x.path != null) row.path = +Number(x.path).toFixed(1);
    if(row.face == null && x && x.face != null) row.face = +Number(x.face).toFixed(1);
    if(row.ftp == null && x && x.ftp != null) row.ftp = +Number(x.ftp).toFixed(1);
    if(row.carry == null && row.displayedCarry != null) row.carry = row.displayedCarry;
    return row;
  });
  const sc = { good:'var(--green)', warn:'var(--burg)', mid:'var(--ink)' };
  const LAB = { swing:['swing','Swing Lab'], 'short-game':['shortgame','Short Game'],
                putting:['putting','Putting Lab'], mental:['mental','Mental Game'] };
  const [view, label] = LAB[BAY_DISC(b)] || LAB.swing;
  return `
  <button class="backlink" data-action="session-category" data-kind="days">← Days</button>
  <h2>${esc(fmtDate(b.date))} · ${esc(b.mode || 'Range practice')}</h2>
  <p class="sm">${esc(b.venue || '')} · ${esc(bayLiveSetup(b) || b.setup || '')}</p>
  ${sourceOnly ? `<button class="btn" data-action="open-bay" data-i="${i}">Open full range day →</button>` : ''}
  ${day ? `<details class="sect day-sources" id="day-sources"><summary>Original sessions · ${sources.length}</summary><p class="sm">Daily averages use individual retained shots with a separate sample count for each metric. Summary-only readings stay in their source and are not counted as extra shots.</p>${sources.map(x=>`<button class="btn" data-action="open-bay-source" data-i="${x.i}">${esc(x.b.mode||'Range')} · ${esc(bayLiveSetup(x.b)||x.b.setup||'Source details')} →</button>`).join('')}</details>` : ''}
  ${reviews.map(baySessionReview).join('')}
  ${bayDayTakeaways(b,day)}
  ${d.clubs && d.clubs.length ? `<div class="card bayvisuals">${bayVisualMarkup(d)}</div>` : ''}
  <div class="card">
    <h2>${fmtDate(b.date)} · bay session</h2>
    <h3>${esc(bayLiveSetup(b) || b.setup || '')}</h3>
    ${bayProv(b)}
    ${d.metrics && d.metrics.length ? `<div class="rowgrid g3" style="margin:12px 0 4px">
      ${d.metrics.map(m => `<div class="stat" style="border-top-color:${sc[m.s] || 'var(--green)'}">
        <div class="v" style="font-size:13px;color:${sc[m.s] || 'var(--green)'}">${esc(m.v)}</div>
        <div class="l">${esc(m.k)}</div>
        <div class="n" style="font-size:11px;color:var(--faint);font-family:var(--sans);margin-top:2px">${esc(m.n || '')}</div>
      </div>`).join('')}
    </div>` : ''}
    ${b.finding ? `<p class="sm" style="margin-top:10px">${esc(b.finding)}</p>` : ''}
  </div>
  ${sixMetricGuide(b)}
  ${d.clubs && d.clubs.length ? `<h2>Exact club data</h2>
  <div class="card">
    ${bayClubTable(clubRows)}
    <p class="sm faint" style="margin-top:8px">A column only appears where the session
      actually produced it. Carry is computed from measured launch — it is a modelled flight,
      not a ball anyone watched land.</p>
  </div>` : ''}
  ${rangeShotTables(d)}
  ${d.story ? `<h2>What the numbers said</h2><div class="card">${prose(d.story)}
    ${d.limits ? `<details class="sect"><summary><b>What the bay couldn't see</b><span class="gist">${
      esc(splitLead(d.limits)[0])}</span></summary>${prose(d.limits)}</details>` : ''}
  </div>` : ''}
  <div class="card flat">${evDrawer('bay-ev-' + (+i), 'These numbers', 'bay',
    [b.venue, baySize(b), b.ball ? 'ball · ' + b.ball : ''].filter(Boolean).join(' · '),
    b.spin === 'estimated' ? 'Spin was estimated rather than measured on this session, so every carry here is a model built partly on a modelled input.' : '')}</div>`;
}

// ----- Lab plan blocks -----
// Pre-shot routines head every lab: they're what you read standing on the first tee,
// so they sit above the diagnosis rather than buried under it.
const isRoutine = b => /routine/i.test(b.course || '');
// Which standing plans belong to a lab — ONE source, shared by the lab views, the hub
// rows and the cheat sheet. The swing lab is the catch-all for any plan with no
// discipline, EXCEPT course plans, which have none by design and belong to Round Prep
// (that's the Aug 14 audit fix — Sterling Farms was rendering as a swing plan).
function plansFor(disc){
  if(disc !== 'swing') return S.briefings.filter(b => !b.date && b.discipline === disc);
  const known = S.courses.map(c => c.name);
  return S.briefings.filter(b => !b.date
    && !['putting','mental','short-game'].includes(b.discipline || 'swing')
    && !known.some(n => courseMatches(b.course, n)));
}
function planLinks(list){
  return list.map(b => `<div class="linkrow" data-action="open-briefing" data-id="${b.id}">
      <span><b>${esc(b.course)}</b><br><span class="sm clip2">${esc(b.focus || 'Plan ready')}</span></span><span class="arr">→</span></div>`).join('');
}
function routineBlock(plans){
  const r = plans.filter(isRoutine);
  return r.length ? `<h2>Pre-round · routine</h2>
  <div class="card">${planLinks(r)}</div>` : '';
}

// ----- Pre-round cheat sheet -----
// One screen, read in the parking lot. Nothing on it is authored twice: the chips are
// the lead plan's own rules[], the focus line is that plan's focus, and the watch list
// is the open faults off the diagnosis card — so the sheet updates itself whenever a
// feed entry updates the plan or settles a fault, with no second copy to keep current.
function cheatBtn(disc){
  return `<button class="cheatbtn" data-action="cheat-open" data-disc="${disc}">⚡ Cheat sheet<span>the pre-round read · one screen</span></button>`;
}
// A rule chip compressed to the phrase you act on. The plans author their rules with
// the payload up front ("Set the face BARELY OPEN — that's your square"), so the lead
// clause IS the cue; the reasoning stays one tap away in the full plan.
function cheatCue(r){
  let t = String(r || '').trim();
  if(t.length <= 44) return t;
  const dash = t.split(/\s+[—–]\s+/)[0];
  if(dash.length <= 52) return dash;
  t = splitLead(dash)[0];
  if(t.length <= 52) return t;
  t = t.split(/,\s/)[0];
  return t.length <= 56 ? t : t.slice(0, 52).replace(/\s+\S*$/, '') + '…';
}
// Per-lab art — a picture instead of a paragraph. Like the Swing Positions guide this
// is hardcoded presentation, and it draws the standing plans' HEADLINE instructions:
// if a plan's headline changes (the face call, the landing-spot rule, the guard-the-
// start read), the drawing here has to change with it. Theme-aware via CSS vars.
const CHEAT_ART = {
  swing(){
    // The two positions the whole plan hangs on: address, and the top — where the
    // laid-off re-route starts and the ONE thought (trail elbow) does its work.
    const d = posData();
    return `<div class="sheetart"><div class="duo">
      <div>${posSvg(d[0])}<div class="cap">Address · 50/50, hinge from the hips</div></div>
      <div>${posSvg(d[2])}<div class="cap">Top · trail elbow DOWN &amp; IN FRONT</div></div>
    </div></div>`;
  },
  putting(){
    // Overhead, drawn for a RIGHT-hander: you stand at the bottom of the frame facing
    // the ball, so the target is off to your LEFT — hole left, ball in front of you,
    // putter head behind it on the right, shaft running back down to your hands.
    // The stance is drawn on purpose: without feet a horizontal line diagram reads
    // the same for a lefty, which is exactly the confusion this replaces.
    // OPEN for a righty here = the face turned CLOCKWISE off the line (SVG rotate is
    // clockwise), so the arc arrow at the toe has to swing right. Flip either one and
    // the picture starts teaching the miss instead of the fix.
    const INK='var(--ink)', GRN='var(--gtext)', FNT='var(--faint)';
    return `<div class="sheetart"><svg viewBox="0 0 320 128" role="img" aria-label="Overhead for a right-hander: hole left, face barely open, read pace before break">
      <line x1="48" y1="50" x2="238" y2="50" style="stroke:${FNT};stroke-width:1.5;stroke-dasharray:5 5;opacity:.7"/>
      <circle cx="32" cy="50" r="9" style="fill:none;stroke:${INK};stroke-width:2.5"/>
      <circle cx="32" cy="50" r="2.5" style="fill:${FNT}"/>
      <rect x="264" y="35" width="5" height="30" rx="2" style="fill:none;stroke:${FNT};stroke-width:1.5;stroke-dasharray:3 3"/>
      <g transform="rotate(9 266.5 50)">
        <rect x="264" y="35" width="5" height="30" rx="2" style="fill:${GRN}"/>
        <line x1="269" y1="56" x2="288" y2="92" style="stroke:${GRN};stroke-width:3;stroke-linecap:round"/>
      </g>
      <circle cx="250" cy="50" r="6.5" style="fill:#fff;stroke:${INK};stroke-width:2"/>
      <path d="M 258 27 A 22 22 0 0 1 274 30" style="fill:none;stroke:${GRN};stroke-width:2"/>
      <polygon points="279,32 269,26 269,35" style="fill:${GRN}"/>
      <text x="312" y="16" text-anchor="end" style="fill:${GRN};font:800 11px var(--sans)">Face BARELY OPEN — that IS your square</text>
      <ellipse cx="232" cy="104" rx="13" ry="6" transform="rotate(-20 232 104)" style="fill:${INK};opacity:.75"/>
      <ellipse cx="272" cy="107" rx="13" ry="6" style="fill:${INK};opacity:.75"/>
      <text x="316" y="126" text-anchor="end" style="fill:${FNT};font:italic 11px var(--sans)">your stance · ball inside the lead heel</text>
      <path d="M 196 76 q -28 -13 -54 0 q -24 11 -46 2" style="fill:none;stroke:${INK};stroke-width:2;opacity:.55"/>
      <polygon points="88,76 98,71 97,80" style="fill:${INK};opacity:.55"/>
      <text x="10" y="97" style="fill:${INK};font:800 11px var(--sans)">Read PACE first — break second</text>
    </svg></div>`;
  },
  'short-game'(){
    const INK='var(--ink)', GRN='var(--gtext)', FNT='var(--faint)', BURG='var(--btext)';
    return `<div class="sheetart"><svg viewBox="0 0 320 112" role="img" aria-label="Pick a landing spot and take the lowest shot that works">
      <line x1="8" y1="96" x2="312" y2="96" style="stroke:${FNT};stroke-width:1.5"/>
      <rect x="150" y="93.5" width="162" height="5" rx="2.5" style="fill:${GRN};opacity:.45"/>
      <ellipse cx="122" cy="96" rx="20" ry="4.5" style="fill:${FNT};opacity:.5"/>
      <line x1="282" y1="93" x2="282" y2="40" style="stroke:${INK};stroke-width:2"/>
      <polygon points="282,40 300,46 282,52" style="fill:${BURG}"/>
      <circle cx="30" cy="90" r="5.5" style="fill:#fff;stroke:${INK};stroke-width:2"/>
      <path d="M 30 88 Q 100 34 178 92" style="fill:none;stroke:${INK};stroke-width:2.5"/>
      <line x1="184" y1="92" x2="266" y2="92" style="stroke:${INK};stroke-width:2;stroke-dasharray:3 5"/>
      <path d="M 30 88 Q 140 -18 254 90" style="fill:none;stroke:${FNT};stroke-width:1.5;stroke-dasharray:4 4"/>
      <circle cx="178" cy="93" r="6" style="fill:none;stroke:${GRN};stroke-width:2.5"/>
      <text x="118" y="24" style="fill:${GRN};font:800 11px var(--sans)">Land it HERE, let it roll</text>
      <line x1="172" y1="30" x2="178" y2="84" style="stroke:${GRN};stroke-width:1.5;stroke-dasharray:2 3"/>
      <text x="8" y="48" style="fill:${INK};font:800 11px var(--sans)">LOW beats high</text>
      <text x="312" y="110" text-anchor="end" style="fill:${FNT};font:italic 11px var(--sans)">pitch: only over trouble</text>
      <text x="104" y="110" style="fill:${FNT};font:italic 11px var(--sans)">bunker</text>
    </svg></div>`;
  },
  mental(){
    const INK='var(--ink)', GRN='var(--gtext)', FNT='var(--faint)', BURG='var(--btext)';
    const dots = Array.from({length:18}, (_,i) => {
      const x = 21 + i * 16.4;
      const guard = i < 3, last = i === 17;
      return `<circle cx="${x}" cy="34" r="5.5" style="fill:${last?GRN:'none'};stroke:${guard?BURG:FNT};stroke-width:${guard?2.5:1.5}"/>`;
    }).join('');
    return `<div class="sheetart"><svg viewBox="0 0 320 100" role="img" aria-label="Guard holes 1 to 3; attention on for the shot, off on the walk">
      ${dots}
      <path d="M 15 20 h 44" style="stroke:${BURG};stroke-width:2"/>
      <text x="64" y="23" style="fill:${BURG};font:800 11px var(--sans)">guard the START — that's where it lands</text>
      <text x="314" y="53" text-anchor="end" style="fill:${GRN};font:800 11px var(--sans)">change NOTHING</text>
      <path d="M 16 84 h 30 v-16 h 11 v16 h 44 v-16 h 11 v16 h 44 v-16 h 11 v16 h 46" style="fill:none;stroke:${GRN};stroke-width:2"/>
      <text x="64" y="62" style="fill:${GRN};font:800 11px var(--sans)">ON 30s</text>
      <text x="126" y="97" style="fill:${INK};font:800 11px var(--sans)">OFF on the walk</text>
    </svg></div>`;
  },
};
// The tab row: the four labs plus the course you're about to play. Round Prep isn't a
// lab (no faults, no film, and its content is per-COURSE rather than standing), so it
// rides alongside LABS here rather than being forced into it.
// A FUNCTION, not a const array: `LABS` is declared further down the file, so building
// this at load time reads it inside its temporal dead zone and throws — which kills the
// whole IIFE and white-screens the app. Evaluate it when a sheet is drawn instead.
const cheatTabs = () => [...LABS.map(l => ({ k:l.disc, ic:l.ic, short:l.short || l.name })),
  { k:'prep', ic:'🗒', short:'Course' }];
function cheatHead(disc, title){
  return `
  <div class="sheethead">
    <h2>${esc(title)}</h2>
    <button class="minibtn" data-action="cheat-close">✕ Close</button>
  </div>
  <div class="sheettabs">${cheatTabs().map(t => `<span class="${t.k === disc ? 'on' : ''}"
    data-action="cheat-open" data-disc="${t.k}">${t.ic} ${esc(t.short)}</span>`).join('')}</div>`;
}
// The course sheet. Unlike a lab, this one has to pick WHICH plan: the next dated
// briefing is unambiguous, and a lone standing plan is too — otherwise it can't know
// which course he's playing today, so it asks instead of guessing.
function cheatPrep(id){
  const p = coursePlans();
  const list = [...p.up, ...p.standing];
  const b = (id && S.briefings.find(x => x.id === id))
    || p.up[0] || (list.length === 1 ? list[0] : null);
  if(!b) return `${cheatHead('prep', '🗒 Round Prep')}
    ${list.length ? `<p class="sm" style="margin:11px 0 2px">Which course are you playing?</p>
      ${list.map(x => `<div class="linkrow" data-action="cheat-open" data-disc="prep" data-id="${x.id}">
        <span class="sm"><b>${esc(x.course)}</b>${x.date ? ` · ${fmtDate(x.date)}` : ''}</span><span class="arr">→</span></div>`).join('')}`
    : `<p class="sm" style="margin-top:11px">No course plans yet. Tell Claude where you're playing and one lands here — tee strategy, the hazards, and a note on every hole the research supports.</p>`}`;
  const sh = courseShape(b);
  return `${cheatHead('prep', '🗒 ' + (b.course.length > 22 ? b.course.slice(0, 21) + '…' : b.course))}
  <p class="sm" style="margin-top:11px">${b.date ? `<b class="warn">${fmtDate(b.date)}</b> · ` : ''}${esc(b.focus || 'Plan ready')}</p>
  ${sh.rules.length ? `<div class="cues">${sh.rules.map(r => `<span>${esc(cheatCue(r))}</span>`).join('')}</div>` : ''}
  ${sh.plays.length ? `<p class="sm sheetwatch"><b>How it plays</b></p>
    <ul class="hi-why" style="margin-top:5px">${sh.plays.map(t => `<li>${emph(t)}</li>`).join('')}</ul>` : ''}
  ${sh.record.length ? `<p class="sm sheetwatch"><b>Your record here</b></p>
    <ul class="hi-why" style="margin-top:5px">${sh.record.map(t => `<li>${emph(t)}</li>`).join('')}</ul>` : ''}
  <div class="linkrow" style="border-bottom:none;margin-top:8px" data-action="open-briefing" data-id="${b.id}">
    <span class="sm"><b>The full plan</b>${sh.noted ? ` · ${sh.noted} hole notes` : ''}</span><span class="arr">→</span></div>
  <p class="sm faint" style="margin-top:2px">Hole by hole reaches you on the tee — each note shows on its own hole while you log the round.</p>
  ${list.length > 1 ? `<div class="linkrow" style="border-bottom:none" data-action="cheat-open" data-disc="prep" data-id="pick">
    <span class="sm faint">Playing somewhere else?</span><span class="arr">→</span></div>` : ''}`;
}
// What the course IS, rather than what each hole is — the hole notes already reach him
// on the tee through the live logger, so repeating them here spends the one screen he
// reads before a round on something he's about to be told anyway. Everything below is
// computed: the plan's own tee calls and hazard warnings counted up into a character,
// and his own cards at the course asked what it actually costs him.
function courseShape(b){
  const holes = (b.holes || []).filter(h => h && h.n);
  const plays = [], record = [];
  const has = (h, re) => re.test(`${h.avoid || ''} ${h.play || ''} ${h.note || ''} ${(h.why || []).join(' ')}`);
  // TEE POLICY. A course that wants irons off the tee is the single most useful thing
  // to know walking to the 1st, and the plan already decided it hole by hole.
  const tee = holes.filter(h => h.play);
  const drv = tee.filter(h => /\bdriver\b/i.test(h.play) && !/not driver|isn't driver|no driver/i.test(h.play));
  if(tee.length >= 6) plays.push(drv.length <= tee.length / 3
    ? `*Driver on ${drv.length} of ${tee.length}* tee calls — this is a *positioning* course, not a long one`
    : `*Driver on ${drv.length} of ${tee.length}* tee calls — it lets you have it`);
  // HAZARD CENSUS by kind. Which hazards exist and how many, not where each one is.
  // Naming the holes keeps it a fact about the course ("the water is on 13") rather than
  // a tee instruction ("13: wood, right-center") — the instruction arrives on the tee.
  const kinds = [[/\bwater\b|\bpond\b|\bcreek\b/i, 'Water'], [/\bbunker/i, 'Bunkers'],
                 [/\btree/i, 'Trees'], [/\bO\.?B\b|out of bounds/i, 'OB']];
  const cen = kinds.map(([re, lab]) => [lab, holes.filter(h => has(h, re)).map(h => h.n)]).filter(x => x[1].length);
  const ord = n => n + (['th','st','nd','rd'][n % 10] && n % 100 - n % 10 !== 10 ? ['th','st','nd','rd'][n % 10] || 'th' : 'th');
  if(cen.length) plays.push(cen.map(([lab, ns]) =>
    `*${lab}* on ${ns.length === 1 ? `the ${ord(ns[0])}` : ns.join(', ')}`).join(' · '));
  // THE RECURRING MISS. When one direction is the warning on hole after hole, that's a
  // property of the course, and it's worth knowing whether it's also his own miss.
  const dirs = [[/\bshort\b/i, 'SHORT'], [/\bright\b/i, 'RIGHT'], [/\bleft\b/i, 'LEFT'], [/\blong\b/i, 'LONG']]
    .map(([re, lab]) => [lab, holes.filter(h => h.avoid && re.test(h.avoid)).length])
    .sort((x, y) => y[1] - x[1])[0];
  if(dirs && dirs[1] >= 3) plays.push(`*${dirs[0]}* is the warning on ${dirs[1]} holes — the miss this course punishes`);
  // HIS OWN CARDS. Par mix comes off a card rather than the plan, since a briefing's
  // holes carry yardages but never pars.
  const rds = preferExact(
    S.rounds.filter(r => courseMatches(r.course, b.course) && (r.holes || []).length),
    b.course, r => r.course);
  const full = rds.find(r => r.holes.length >= 18) || rds[0];
  if(full){
    const hs = full.holes.filter(h => h && h.par != null);
    const p3 = hs.filter(h => h.par === 3).length, p5 = hs.filter(h => h.par === 5).length;
    if(hs.length >= 9) plays.push(`Par ${hs.reduce((s, h) => s + h.par, 0)} — *${p3} par 3s*, *${p5} par 5s*`);
  }
  const scored = rds.filter(r => r.score != null);
  if(scored.length){
    const best = scored.reduce((a, r) => r.score < a.score ? r : a);
    record.push(`${scored.length} round${scored.length > 1 ? 's' : ''} here · best *${best.score}*${best.par ? ` (${best.score - best.par > 0 ? '+' : ''}${best.score - best.par})` : ''}`);
  }
  // Where the strokes actually went last time — greens, and the tee shots that took the
  // approach away before it was hit. Both are course-level, neither is a hole note.
  const card = (rds.slice().sort((a, b2) => (b2.date || '').localeCompare(a.date || ''))[0] || {}).holes || [];
  const gir = card.filter(h => h.gir === true).length, miss = card.filter(h => h.gir === false).length;
  const dead = card.filter(h => h.noshot).length;
  if(gir + miss >= 9) record.push(`Last time: *${gir} greens*${dead ? ` · *${dead} tee shots* left no play at the green` : ''}`);
  // The stretch that costs him. Four consecutive holes, so it names a part of the course
  // ("the turn", "the closing stretch") rather than a hole he'll be told about anyway.
  if(card.length >= 12){
    const d = card.filter(h => h.par != null && h.s != null);
    let worst = null;
    for(let i = 0; i + 4 <= d.length; i++){
      const w = d.slice(i, i + 4), over = w.reduce((s, h) => s + (h.s - h.par), 0);
      if(!worst || over > worst.over) worst = { over, a:w[0].n, b:w[3].n };
    }
    if(worst && worst.over >= 4) record.push(`*${worst.a}–${worst.b}* is where it went: *+${worst.over}* across four holes`);
  }
  // A rule scoped to one hole ("13: WATER — wood off the tee") is a tee instruction, and
  // the tee is where he'll get it. Only the rules that describe the whole course survive
  // onto this sheet; the rest are on the full plan and on the hole itself.
  const holeScoped = r => /^\s*\d{1,2}\s*(?:[–-]\s*\d{1,2}\s*)?[:.]/.test(r)
    || /^\s*(?:the\s+)?(?:\d{1,2}(?:st|nd|rd|th)|1st|2nd|3rd)\b/i.test(r);
  const rules = (b.rules || []).filter(r => !holeScoped(r));
  return { plays, record, rules,
    noted: holes.filter(h => h.play || h.note || (h.why || []).length).length };
}
function cheatSheet(disc, arg){
  if(disc === 'prep') return cheatPrep(arg === 'pick' ? null : arg);
  const lab = LABS.find(l => l.disc === disc);
  const plans = plansFor(disc);
  const lead = plans.find(isRoutine) || plans[0];
  const open = faultsFor(disc).filter(f => faultState(f) === 'open');
  // Same pick as the Mental tab's "one job" card: newest debrief that set one.
  const oneJob = disc === 'mental' ? (S.mental || []).map((d, i) => ({ d, i }))
    .sort((a, b) => (b.d.date || '').localeCompare(a.d.date || '') || b.i - a.i)
    .map(o => o.d).find(d => d.next) : null;
  return `
  ${cheatHead(disc, `${lab ? `${lab.ic} ${lab.name}` : ''} · before you play`)}
  ${oneJob ? `<div class="tipcard" style="margin-top:11px"><h4>One job</h4><p class="sm"><b>${esc(oneJob.next)}</b></p></div>` : ''}
  ${CHEAT_ART[disc] ? CHEAT_ART[disc]() : ''}
  ${lead
    ? ((lead.rules || []).length ? `<div class="cues">${lead.rules.map(r => `<span>${esc(cheatCue(r))}</span>`).join('')}</div>` : '')
    : `<p class="sm" style="margin-top:9px">No standing plan in this lab yet — ask Claude for one and this sheet builds itself from it.</p>`}
  ${open.length ? `<p class="sm sheetwatch"><b>Watch for:</b> ${open.map(f => `<b class="warn">${esc(faultLabel(f.tag))}</b>`).join(' · ')}</p>` : ''}
  ${lead ? `<div class="linkrow" style="border-bottom:none;margin-top:8px" data-action="open-briefing" data-id="${lead.id}">
    <span class="sm"><b>${esc(lead.course)}</b> — the full plan</span><span class="arr">→</span></div>` : ''}`;
}
// Opening a sheet and switching between them are the same call: if the overlay is
// already up, only its contents are swapped. That keeps the pre-round read as ONE
// pass through the whole game — swing, short game, putting, mental — instead of four
// separate trips out to the hub and back.
function openCheat(disc, arg){
  let v = document.getElementById('sheetveil');
  if(!v){
    v = document.createElement('div');
    v.className = 'sheetveil'; v.id = 'sheetveil';
    v.addEventListener('click', e => { if(e.target === v) closeCheat(); });
    document.body.appendChild(v);
  }
  v.innerHTML = `<div class="sheet card">${cheatSheet(disc, arg)}</div>`;
  const s = v.querySelector('.sheet');
  if(s) s.scrollTop = 0;   // a switched sheet starts at its own top, not the last one's
}
function closeCheat(){
  const v = document.getElementById('sheetveil');
  if(v) v.remove();
}

// ----- Swing Lab -----
// ----- The swing readout (Sep 17 2026) -----
// Jack's ask: "show me what I'm doing wrong." This is that page, and it is a READER over
// the swing bay sessions — never a fifth tally. Every figure below is one a bay session
// already carries, asked a different question, which is the same rule `gameAreas()` and
// Today's numbers block follow. Push a new bay session with the same fields and every
// chart here redraws itself; there is nothing to edit in code when the next map lands.
//
// Two honesty rules the charts are built around, both learned from data already on file:
//   - TrackMan's "Consistency" is ITS OWN figure and its formula was never on screen, so
//     the spread chart divides it by the carry and calls the result a SPREAD INDEX. It is
//     not a coefficient of variation and must never be relabelled one (the `cons` rule).
//   - A curve figure comes off a modelled spin axis on an unmarked ball; a path and a face
//     come off the radar. Where the two disagree the chart says so instead of picking a
//     winner — see `swingReconcile()`.
const SPREAD_BANDS = [[7, 'good', 'tight'], [9, 'mid', 'marginal'], [Infinity, 'warn', 'loose']];
const spreadBand = pct => SPREAD_BANDS.find(b => pct < b[0]);
const hasCarry = b => ((b.detail || {}).clubs || []).filter(c => c.carry != null).length;
// Explicit Map My Bag sessions use the newest date, even if an older map included
// one more club. Other range sessions retain the historical fullest-set fallback.
function bagMapBay(){
  const candidates=baysFor('swing').map(o => o.b).filter(b => hasCarry(b) >= 6);
  const maps=candidates.filter(b=>b.sessionKind==='map-my-bag'||/map my bag/i.test(b.mode||''));
  return maps.sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0] || candidates
    .sort((a,b)=>hasCarry(b)-hasCarry(a)||(b.date||'').localeCompare(a.date||''))[0] || null;
}
function strikeBay(){
  return baysFor('swing').map(o => o.b).find(b => Array.isArray((b.detail || {}).strike)) || null;
}
const yd = v => (v > 0 ? '+' : '') + Number(v).toFixed(1);

// 1 · WHERE THE BALL FINISHES — the headline finding drawn rather than stated.
// Top-down: down the page is downrange, across the page is yards right of where the ball
// started. The two axes do NOT share a scale — a 24-yard curve on a 196-yard carry is 12%
// and would be a wiggle at true scale — so the stretch factor is printed in the caption
// and every endpoint carries its exact yardage. An exaggerated axis that says so is a
// chart; one that doesn't is a lie.
function swingFlightChart(rows){
  const use = rows.filter(c => c.curve != null && c.carry != null).sort((a, b) => b.carry - a.carry);
  if(use.length < 3) return '';
  const W = 300, H = 212, X0 = 34, TOP = 18, BASE = 178;
  const maxC = Math.max(...use.map(c => Math.abs(c.curve)), 1);
  const maxY = Math.max(...use.map(c => c.carry), 1);
  const kx = Math.min(6.2, (W - X0 - 66) / maxC), ky = (BASE - TOP) / maxY;
  const stretch = Math.round(kx / ky);
  // Endpoint labels collide wherever two carries sit within a few yards — declutter by
  // walking down the sorted list and pushing each label clear of the one above it.
  let last = -99;
  const pts = use.map(c => {
    const dx = c.curve * kx, h = c.carry * ky;
    const ey = BASE - h, ex = X0 + dx;
    const ly = Math.max(ey, last + 11); last = ly;
    return { c, ex, ey, ly };
  });
  return `<figure class="swfig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ball flight: ${
    use.map(c => `${c.club} carries ${c.carry} yards and finishes ${Math.abs(c.curve).toFixed(1)} yards ${c.curve < 0 ? 'left' : 'right'}`).join('; ')}.">
    ${[100, 200].filter(v => v <= maxY).map(v => `<line x1="${X0}" y1="${(BASE - v * ky).toFixed(1)}" x2="${
      W - 8}" y2="${(BASE - v * ky).toFixed(1)}" stroke="var(--line2)"/><text x="${X0 - 3}" y="${
      (BASE - v * ky - 3).toFixed(1)}" text-anchor="end" style="fill:var(--faint);font:11px var(--mono)">${v}</text>`).join('')}
    <text x="${X0 - 3}" y="${BASE - 4}" text-anchor="end" style="fill:var(--faint);font:11px var(--mono)">0</text>
    <line x1="${X0}" y1="${TOP - 4}" x2="${X0}" y2="${BASE}" stroke="var(--line)" stroke-dasharray="3 4"/>
    <text x="${X0 - 3}" y="${TOP + 2}" text-anchor="end" style="fill:var(--faint);font:800 11px var(--sans)">START</text>
    <text x="${X0 - 3}" y="${TOP + 12}" text-anchor="end" style="fill:var(--faint);font:800 11px var(--sans)">LINE</text>
    ${[0, 10, 20, 30].filter(v => v <= maxC + 6).map(v => `<line x1="${(X0 + v * kx).toFixed(1)}" y1="${BASE}" x2="${
      (X0 + v * kx).toFixed(1)}" y2="${BASE + 5}" stroke="var(--line)"/><text x="${(X0 + v * kx).toFixed(1)}" y="${
      BASE + 16}" text-anchor="middle" style="fill:var(--faint);font:11px var(--mono)">${v}</text>`).join('')}
    <line x1="${X0}" y1="${BASE}" x2="${W - 8}" y2="${BASE}" stroke="var(--line)"/>
    <text x="${W - 8}" y="${BASE + 16}" text-anchor="end" style="fill:var(--faint);font:italic 11px var(--sans)">yards right →</text>
    ${pts.map(({ c, ex, ey, ly }) => {
      const dx = ex - X0, h = BASE - ey;
      return `<path d="M ${X0} ${BASE} C ${X0} ${(BASE - h * .55).toFixed(1)} ${(X0 + dx * .16).toFixed(1)} ${
        (BASE - h * .82).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="var(--burg)"
        stroke-width="2" opacity="${(.34 + .1 * Math.abs(c.curve) / maxC * 6).toFixed(2)}" stroke-linecap="round"/>
      <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="3.4" fill="var(--burg)"/>
      ${Math.abs(ly - ey) > 1.5 ? `<line x1="${(ex + 3.4).toFixed(1)}" y1="${ey.toFixed(1)}" x2="${
        (ex + 7).toFixed(1)}" y2="${ly.toFixed(1)}" stroke="var(--burg)" stroke-width="1" opacity=".45"/>` : ''}
      <text x="${(ex + 9).toFixed(1)}" y="${(ly + 3).toFixed(1)}" style="fill:var(--ink);font:800 11px var(--sans);paint-order:stroke;stroke:var(--card);stroke-width:3.5px;stroke-linejoin:round">${
        esc(clubTag(c.club))} <tspan style="fill:var(--btext);font-family:var(--mono);font-weight:400">${
        yd(c.curve)}</tspan></text>`;
    }).join('')}
  </svg>
  <figcaption class="bvcap">Every club finishes RIGHT of where it started, and the miss grows with the
    club. Sideways is stretched about ${stretch}× against downrange so the shape is readable — the yard
    figures beside each club are exact, and the numbers down the left are carry in yards. Curve is
    TrackMan's own figure: how far the ball finished from the line it launched on.</figcaption></figure>`;
}

// 2 · WHERE ON THE FACE — the one thing here that is optically measured rather than
// modelled, which is why it survives the curve caveat intact. One slot per club so five
// dots inside 30mm of face never stack on each other.
function swingFaceMap(strike){
  const use = (strike || []).filter(s => s.offset != null);
  if(use.length < 2) return '';
  const W = 300, FX = 42, FW = 216, FY = 36, FH = 96, CX = FX + FW / 2;
  const span = Math.max(9, ...use.map(s => Math.abs(s.offset))) + 4;
  const kx = (FW / 2 - 24) / span;
  return `<figure class="swfig"><svg viewBox="0 0 ${W} 164" role="img" aria-label="Impact location: ${
    use.map(s => `${s.club} ${Math.abs(s.offset)} millimetres ${s.offset < 0 ? 'heel' : 'toe'}`).join('; ')}.">
    <text x="${FX}" y="${FY - 8}" style="fill:var(--faint);font:800 11px var(--sans)">◀ HEEL</text>
    <text x="${CX}" y="${FY - 8}" text-anchor="middle" style="fill:var(--faint);font:800 11px var(--sans)">CENTRE</text>
    <text x="${FX + FW}" y="${FY - 8}" text-anchor="end" style="fill:var(--faint);font:800 11px var(--sans)">TOE ▶</text>
    <rect x="${FX}" y="${FY}" width="${FW}" height="${FH}" rx="9" fill="var(--card2)" stroke="var(--line)"/>
    <line x1="${CX}" y1="${FY + 4}" x2="${CX}" y2="${FY + FH - 4}" stroke="var(--soft)" stroke-dasharray="3 3"/>
    ${use.map((s, i) => {
      const y = FY + FH * (i + .5) / use.length, x = CX + s.offset * kx, heel = s.offset < 0;
      return `<line x1="${CX}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"
        stroke="var(--burg)" stroke-width="1.2" opacity=".4"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="${heel ? 'var(--gold)' : 'var(--burg)'}"/>
      <text x="${FX + 7}" y="${(y + 3.2).toFixed(1)}" style="fill:var(--ink);font:800 11px var(--sans)">${esc(clubTag(s.club))}</text>
      <text x="${FX + FW - 7}" y="${(y + 3.2).toFixed(1)}" text-anchor="end" style="fill:var(--soft);font:11px var(--mono)">${
        Math.abs(s.offset).toFixed(1)}mm ${heel ? 'heel' : 'toe'}</text>`;
    }).join('')}
  </svg>
  <figcaption class="bvcap">Read it as the clubface looking back at you. The wedge is struck on the HEEL
    and everything longer on the TOE — a consistent bias, not scatter. That split is the classic
    lie-angle signature (wedges too upright, long clubs too flat), but a posture that changes between a
    wedge and a wood makes exactly the same picture. One lie-board session separates them; until then it
    is a question, not a verdict.</figcaption></figure>`;
}

// 3 · WHICH CLUBS YOU CAN TRUST. The bar is TrackMan's Consistency as a share of the carry
// — a SPREAD INDEX, deliberately not called a CV, because the formula behind Consistency
// was never on screen. Sorted loosest first: the page should open on the problem.
function swingSpread(rows){
  const use = rows.filter(c => c.carry && c.cons != null)
    .map(c => ({ ...c, pct: c.cons / c.carry * 100 })).sort((a, b) => b.pct - a.pct);
  if(use.length < 4) return '';
  const max = Math.max(...use.map(c => c.pct));
  return `<div class="bayviz swspread">
    ${use.map(c => { const [, cls, word] = spreadBand(c.pct);
      return `<div class="bvrow sw-${cls}"><span class="bvname">${esc(clubTag(c.club))}</span>
        <span class="bvtrack"><i class="bvbar" style="width:${Math.max(4, c.pct / max * 100).toFixed(1)}%"></i></span>
        <b class="bvnum">${c.pct.toFixed(1)}%</b></div>`;
    }).join('')}
    <div class="swkey"><span class="sw-good">under 7% tight</span><span class="sw-mid">7–9% marginal</span><span class="sw-warn">over 9% loose</span></div>
    <p class="bvcap">TrackMan's own “Consistency” figure divided by that club's carry, so the clubs can be
      compared to each other. It is NOT a standard deviation — TrackMan never showed its formula, and
      relabelling it would invent a precision the screen did not claim. Six shots a club: enough to rank
      them, not enough to condemn one.</p></div>`;
}

// 4 · THE LADDER, in carry order rather than bag order — which is the whole point, because
// an inversion is only visible when the clubs are sorted by what they actually do. Bands
// are chained at under 6 yards apart, and the rule is printed rather than assumed.
function swingLadder(rows){
  const use = rows.filter(c => c.carry != null).sort((a, b) => b.carry - a.carry);
  if(use.length < 4) return '';
  const max = use[0].carry;
  let bands = 1;
  use.forEach((c, i) => { if(i && use[i - 1].carry - c.carry >= 6) bands++; });
  return `<div class="bayviz swladder">
    <div class="bvtitle"><b>${use.length} clubs · ${bands} distance bands</b><span>sorted by carry, not by bag order</span></div>
    ${use.map((c, i) => { const next = use[i + 1];
      const gap = next ? c.carry - next.carry : null;
      const [kind, label] = gap == null ? ['', ''] : bayGapKind(gap);
      return `<div class="bvitem"><div class="bvrow"><span class="bvname">${esc(clubTag(c.club))}</span>
        <span class="bvtrack"><i class="bvbar" style="width:${Math.max(4, c.carry / max * 100).toFixed(1)}%"></i></span>
        <b class="bvnum">${Number(c.carry).toFixed(0)}</b></div>
        ${gap == null ? '' : `<div class="bvgap ${kind}"><span>${esc(label)}</span><b>${gap.toFixed(0)} yd</b></div>`}</div>`;
    }).join('')}
    <p class="bvcap">A band is a run of clubs inside 6 yards of each other — clubs that do one job between
      them. Bag order and carry order disagree in this sample, which is what an inversion is. Six shots a
      club exposes the question; it does not decide an equipment change on its own.</p></div>`;
}

// 5 · THE DRIVER'S UNSPENT SPEED. Ball speed against club speed, and what the same swing
// would carry at a tour strike. The yardage is a DERIVATION and prints its own arithmetic.
const SMASH_BENCH = 1.48, YD_PER_MPH = 2.2;
function swingSmash(c){
  if(!c || c.cs == null || c.bs == null) return '';
  const now = c.bs / c.cs, could = c.cs * SMASH_BENCH, gain = could - c.bs;
  if(gain <= 0) return '';
  const p = v => Math.max(0, Math.min(100, (v - 1.15) / (1.55 - 1.15) * 100)).toFixed(1);
  return `<div class="bayviz swsmash">
    <div class="bvtitle"><b>Driver · strike, not speed</b><span>${c.n || 6} shots</span></div>
    <div class="swgauge"><i class="swfill" style="width:${p(now)}%"></i>
      <i class="swmark" style="left:${p(SMASH_BENCH)}%"></i></div>
    <div class="swgnums"><span>YOURS <b>${now.toFixed(2)}</b></span><span>TOUR <b>${SMASH_BENCH.toFixed(2)}</b></span></div>
    <p class="sm">Club speed <b>${c.cs}</b> mph is already a 230-yard club. Ball speed is
      <b>${c.bs}</b> mph. At a tour-standard strike the same swing would leave at
      <b>${could.toFixed(1)}</b> mph — <b>${gain.toFixed(1)} mph</b> more, which is roughly
      <b>${Math.round(gain * YD_PER_MPH)} yards</b> at ${YD_PER_MPH} yards per mph.</p>
    <p class="bvcap">A derivation, not a measurement: the tour smash benchmark and the yards-per-mph
      conversion are both published averages, not your numbers. What is measured is the club speed and
      the ball speed. The gap between them is a strike, and the face map above is where to look for it.</p></div>`;
}

// 6 · DO THE NUMBERS AGREE? The contradiction, stated rather than resolved.
// A face-to-path comes off the radar at impact; a curve is computed from a spin axis that
// an unmarked indoor ball frequently makes the unit ESTIMATE. So where they disagree, one
// of the two is wrong and nothing in the capture says which — the honest rendering names
// both candidates and the one session that settles it.
function reconcile(ftp, curve){
  if(Math.abs(curve) <= 6 && Math.abs(ftp) <= 3) return true;
  if(Math.sign(curve) !== Math.sign(ftp)) return false;
  return Math.abs(curve) <= Math.abs(ftp) * 5 + 6;
}
function swingReconcile(clubs, delivery){
  const dmap = {};
  (delivery || []).forEach(d => { if(d.ftp != null) dmap[d.club] = d.ftp; });
  const use = clubs.filter(c => c.curve != null && dmap[c.club] != null)
    .map(c => ({ ...c, ftp:dmap[c.club], ok:reconcile(dmap[c.club], c.curve) }));
  if(use.length < 3) return '';
  const bad = use.filter(c => !c.ok);
  if(!bad.length) return '';
  return `<div class="bayviz swrec">
    ${use.map(c => `<div class="swrrow ${c.ok ? '' : 'off'}"><span class="bvname">${esc(clubTag(c.club))}</span>
      <span class="swrn">F–P ${baySgn(c.ftp)}°</span><span class="swrn">curve ${yd(c.curve)} yd</span>
      <span class="swrv">${c.ok ? 'agrees' : 'clash'}</span></div>`).join('')}
    <p class="bvcap"><b>${bad.length} of ${use.length} disagree, and they are the ${
      bad.every(c => /wood|driver|3w/i.test(c.club)) ? 'woods' : 'longest clubs'}.</b>
      A face ${bad.some(c => c.ftp < 0) ? 'square or closed' : 'square'} to the path cannot bend a ball
      ${Math.round(Math.min(...bad.map(c => Math.abs(c.curve))))}+ yards, so one of the two readings is
      wrong on these clubs: either the face number, or a curve computed from a spin axis the unit had to
      estimate off an unmarked ball. Nothing in this capture tells them apart. On the irons and wedges
      the face-to-path is large enough that the curve agrees almost by construction — those clubs do not
      test it. <b>It changes nothing about the diagnosis:</b> the path is measured out-to-in on every
      club in every session, and the ball is measured finishing right in every session. Only the exact
      face figure on the woods is in doubt, and one session on a marked ball settles it.</p></div>`;
}

// A section exists only once it can be answered — the live logger's rule. An empty fold is
// a heading over a promise, which is the failure the retired 5-ft tile is the example of.
const foldIf = (id, label, meta, body, open) => body ? fold(id, label, meta, body, open) : '';
function swingReadout(){
  const map = bagMapBay();
  if(!map) return '';
  const d = map.detail || {}, clubs = (d.clubs || []).filter(c => c.carry != null);
  const st = strikeBay(), strike = (st && (st.detail || {}).strike) || [];
  const driver = clubs.find(c => /driver/i.test(c.club) && !/mini/i.test(c.club));
  const flight = swingFlightChart(clubs), face = swingFaceMap(strike);
  if(!flight && !face && !clubs.length) return '';
  const src = [`${fmtDate(map.date)} · ${map.mode || 'bag map'}`]
    .concat(st && st !== map ? [`${fmtDate(st.date)} · strike read`] : []);
  return `<h2>What the numbers say</h2>
  <div class="card swread">
    <div class="swhead">${evTag('bay')}<span class="sm">Read off ${esc(src.join(' + '))}. Radar, indoors,
      off a mat — see each session for what that cannot see.</span></div>
    ${flight ? `<h3>1 · Where the ball finishes</h3>${flight}` : ''}
    ${face ? `<h3>2 · Where you strike it</h3>${face}` : ''}
    ${foldIf('sw-spread', 'Which clubs you can trust', 'spread by club', swingSpread(clubs), true)}
    ${foldIf('sw-ladder', 'What the bag actually covers', 'carry order', swingLadder(clubs), false)}
    ${foldIf('sw-smash', 'The driver’s unspent speed', 'smash factor', swingSmash(driver), false)}
    ${foldIf('sw-rec', 'Do the numbers agree?', 'the one contradiction', swingReconcile(clubs, d.delivery), false)}
  </div>`;
}

function swing(){
  const sessions = S.sessions.map((s,i) => ({ s, i })).filter(o => sessionDiscipline(o.s) === 'swing').reverse();
  // Anything not explicitly claimed by another lab lands here — plansFor('swing') is the
  // catch-all, minus course plans; see its comment.
  const plans = plansFor('swing');
  const other = plans.filter(b => !isRoutine(b));
  return `
  ${labBar('swing')}
  ${cheatBtn('swing')}
  ${routineBlock(plans)}

  ${other.length ? `<h2>Plans</h2>
  <div class="card">
    ${planLinks(other)}
  </div>` : ''}

  ${diagnosisCard('swing', 'No swing faults on the card yet — send film and they land here.')}

  ${swingReadout()}

  <div class="card flat"><div class="linkrow" data-action="go" data-view="positions">
    <span><b>📐 Swing Positions · visual guide</b><br><span class="sm">Body checkpoints, address → finish, with a slide-vs-clear hip diagram</span></span><span class="arr">→</span></div></div>

  <h2>Film room</h2>
  <div class="card">
    ${sessionLog(sessions, 'No swing sessions logged yet. Send Claude swing clips — down-the-line and face-on — and the breakdowns land here.')}
  </div>

  ${bayBlock('swing', 'No bay sessions yet. Log in at the bay with the Trackman app, hit the gapping order \u2014 driver, mini, 2-iron, 5-wood first \u2014 and send the club summary. Club path, face-to-path and attack angle are measured on any ball; spin needs a marked one.')}

  <h2>Swing evolution · your recorded numbers</h2>${swingEvolutionCard()}

  ${combineCard()}

  <h2>Filming guide</h2>
  <div class="card flat">
    <p class="sm"><b>1 · Down-the-line</b> — behind the ball, camera at hand/hip height on the target line: plane, path, shaft position at the top.<br>
    <b>2 · Face-on</b> — chest height, square to you: posture, weight shift, hip clearance, low point.<br>
    Film 3 swings per angle in slo-mo (240fps), and grab the sim's numbers — path, attack angle, face-to-path, spin, carry.</p>
  </div>`;
}

// ----- Swing Positions · visual guide (inline SVG, theme-aware) -----
// Face-on figure, richer anatomy: shoe shapes (flat / flared / up on the toe),
// pressure pills with % (green = loaded foot), pelvis belt + buckle, cap,
// hip-clearing arc with degrees, and motion arrows (arms drop, foot press).
// Trail side (right, for a RH golfer) draws on the viewer's LEFT; target is right.
function posSvg(p, solid){
  const INK='var(--ink)', BURG='var(--burg)', GRN='var(--gtext)', FNT='var(--faint)', CLB='var(--soft)', CARD='var(--card)';
  const G=220; // ground line
  const ln=(a,b,c,w=6)=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" style="stroke:${c};stroke-width:${w};stroke-linecap:round"/>`;
  // In solid mode the figure is a filled silhouette: fat capsule limbs, solid
  // torso & head, card-color underlays so arms/club/belt read on top of the body.
  const legW=solid?11:6, armW=solid?8:4.5;
  const under=(a,b,w)=>solid?ln(a,b,CARD,w+3.5):'';
  const shT=[p.sh[0]-p.shW, p.sh[1]+(p.tiltT||0)], shL=[p.sh[0]+p.shW, p.sh[1]+(p.tiltL||0)];
  const hipT=[p.hip[0]-p.hipW, p.hip[1]], hipL=[p.hip[0]+p.hipW, p.hip[1]];
  const shoe=(x,mode)=>{
    const r=`<rect x="${x-12}" y="${G-8}" width="25" height="9" rx="4.5" style="fill:${INK}"/>`;
    if(mode==='flare') return `<g transform="rotate(-16 ${x} ${G-4})">${r}</g>`;
    if(mode==='toe')   return `<g transform="rotate(55 ${x+10} ${G-2})">${r}</g>`;
    return r;
  };
  const pill=(x,pct)=>{const hot=pct>=60;
    return `<rect x="${x-14}" y="${G+7}" width="28" height="14" rx="7" style="fill:${hot?GRN:'none'};stroke:${hot?GRN:FNT};stroke-width:1.5"/>
    <text x="${x}" y="${G+17.5}" text-anchor="middle" style="fill:${hot?CARD:FNT};font:800 11px var(--sans)">${pct}</text>`;};
  const wl=Math.round(p.wtLead*100);
  const legT = ln(hipT,p.kneeT,INK,legW)+ln(p.kneeT,[p.footT,G-6],INK,legW-1);
  const legL = under(hipL,p.kneeL,legW)+under(p.kneeL,[p.footL,G-6],legW-1)
    + ln(hipL,p.kneeL,p.post?GRN:INK,legW)+ln(p.kneeL,[p.footL,G-6],p.post?GRN:INK,legW-1);
  const club = p.club?`${under(p.hands,p.club,3.5)}${ln(p.hands,p.club,CLB,3.5)}
    <path d="M ${p.club[0]} ${p.club[1]} l ${p.blade[0]} ${p.blade[1]} l ${p.blade[2]} ${p.blade[3]}" style="fill:none;stroke:${CLB};stroke-width:5;stroke-linecap:round"/>`:'';
  const cap = `<path d="M ${p.head[0]-8} ${p.head[1]-4} A 9 9 0 0 1 ${p.head[0]+8} ${p.head[1]-4}" style="fill:${INK}"/>
    <line x1="${p.head[0]+5}" y1="${p.head[1]-5}" x2="${p.head[0]+(p.bill||8)+5}" y2="${p.head[1]-3}" style="stroke:${INK};stroke-width:4;stroke-linecap:round"/>`;
  return `<svg viewBox="0 0 200 246" role="img" aria-label="${esc(p.name)}">
    <line x1="10" y1="${G}" x2="182" y2="${G}" style="stroke:${FNT};stroke-width:1.5;opacity:.6"/>
    <polygon points="190,${G} 181,${G-4.5} 181,${G+4.5}" style="fill:${FNT};opacity:.7"/>
    <text x="164" y="${G-6}" style="fill:${FNT};font:italic 11px var(--sans)">target</text>
    ${pill(p.footT,100-wl)}${pill(p.footL,wl)}
    ${legT}${legL}
    ${shoe(p.footT,p.toeT?'toe':'flat')}${shoe(p.footL,p.flareL?'flare':(p.toeL?'toe':'flat'))}
    <polygon points="${hipT[0]},${hipT[1]} ${hipL[0]},${hipL[1]} ${shL[0]},${shL[1]} ${shT[0]},${shT[1]}" style="fill:${INK};opacity:${solid?1:.13}${solid?`;stroke:${INK};stroke-width:7;stroke-linejoin:round`:''}"/>
    ${solid?'':`<line x1="${p.hip[0]}" y1="${p.hip[1]}" x2="${p.sh[0]}" y2="${p.sh[1]}" style="stroke:${INK};stroke-width:4;opacity:.5"/>`}
    ${ln(shT,shL,INK,solid?11:6.5)}
    ${under(shT,p.hands,armW)}${under(shL,p.hands,armW)}
    ${ln(shT,p.hands,INK,armW)}${ln(shL,p.hands,INK,armW)}
    ${club}
    <circle cx="${p.hands[0]}" cy="${p.hands[1]}" r="${solid?4.5:3.5}" style="fill:${INK}${solid?`;stroke:${CARD};stroke-width:2`:''}"/>
    ${solid?`<line x1="${hipT[0]}" y1="${hipT[1]}" x2="${hipL[0]}" y2="${hipL[1]}" style="stroke:${CARD};stroke-width:10;stroke-linecap:round"/>`:''}
    <line x1="${hipT[0]}" y1="${hipT[1]}" x2="${hipL[0]}" y2="${hipL[1]}" style="stroke:${BURG};stroke-width:${solid?6:7};stroke-linecap:round"/>
    ${p.hipOpen?`<circle cx="${hipL[0]}" cy="${hipL[1]}" r="4.5" style="fill:${BURG}"/>`:''}
    <line x1="${p.sh[0]}" y1="${p.sh[1]}" x2="${p.head[0]}" y2="${p.head[1]+8}" style="stroke:${INK};stroke-width:${solid?7:4.5}"/>
    ${solid?`<circle cx="${p.head[0]}" cy="${p.head[1]}" r="11.5" style="fill:${CARD};opacity:.92"/>`:''}
    <circle cx="${p.head[0]}" cy="${p.head[1]}" r="8.5" style="fill:${solid?INK:CARD};stroke:${INK};stroke-width:4"/>
    ${cap}
    ${p.ball?`<ellipse cx="${p.ball[0]}" cy="${G-1.5}" rx="6" ry="2" style="fill:${FNT};opacity:.35"/><circle cx="${p.ball[0]}" cy="${p.ball[1]}" r="4.5" style="fill:#fff;stroke:${INK};stroke-width:2"/>`:''}
    ${p.hipOpen?`<path d="M ${hipL[0]+7} ${p.hip[1]-16} q 17 6 11 24" style="fill:none;stroke:${BURG};stroke-width:2.5"/><polygon points="${hipL[0]+15},${p.hip[1]+10} ${hipL[0]+24},${p.hip[1]+3} ${hipL[0]+25},${p.hip[1]+13}" style="fill:${BURG}"/>`:''}
    ${p.deg?`<text x="${hipL[0]+16}" y="${p.hip[1]+26}" style="fill:${BURG};font:800 11px var(--sans)">${p.deg}</text>`:''}
    ${p.drop?`<path d="M 50 92 q -6 26 8 44" style="fill:none;stroke:${INK};stroke-width:2.5;stroke-dasharray:4 3"/><polygon points="58,136 46,132 54,125" style="fill:${INK}"/><text x="30" y="88" style="fill:${INK};font:italic 800 11px var(--sans)">drop</text>`:''}
    ${p.press?`<line x1="${p.footL}" y1="${G-40}" x2="${p.footL}" y2="${G-18}" style="stroke:${GRN};stroke-width:3"/><polygon points="${p.footL},${G-12} ${p.footL-5},${G-20} ${p.footL+5},${G-20}" style="fill:${GRN}"/>`:''}
  </svg>`;
}
function posFig(p, solid){
  return `<div class="posfig">${posSvg(p, solid)}<div class="posname">${p.n} · ${esc(p.name)}</div>
  <div class="poschips">${p.chips.map(c=>`<span>${esc(c)}</span>`).join('')}</div></div>`;
}
// The six checkpoints, matched to the "Swing Positions — Body Checkpoints" plan.
function posData(){
  return [
    {n:1, name:'Address', head:[96,95], bill:7, sh:[97,110], shW:17, tiltT:3, tiltL:-3, hip:[100,151], hipW:12,
      kneeT:[82,184], kneeL:[118,184], footT:74, footL:126, flareL:true, hands:[105,163],
      club:[96,211], blade:[7,2,2,-7], ball:[100,215], wtLead:0.5,
      chips:['50/50 on the arches','hinge from the hip sockets','lead foot flared 20–30°','ball center (irons) · hands under chin']},
    {n:2, name:'Takeaway', head:[95,95], bill:7, sh:[96,110], shW:17, tiltT:2, tiltL:-2, hip:[100,151], hipW:12,
      kneeT:[82,184], kneeL:[118,184], footT:74, footL:126, flareL:true, hands:[79,159],
      club:[38,153], blade:[-2,-10,0,0], ball:[100,215], wtLead:0.45,
      chips:['one piece — chest & arms together','shaft parallel · toe up','trail hip turns behind — no sway']},
    {n:3, name:'Top', head:[93,94], bill:6, sh:[97,108], shW:16, tiltT:-7, tiltL:7, hip:[99,151], hipW:11,
      kneeT:[82,184], kneeL:[116,183], footT:74, footL:126, flareL:true, hands:[62,70],
      club:[106,53], blade:[7,-3,0,0], wtLead:0.25,
      chips:['shoulders ~90° · hips ~45°','loaded into the trail glute','trail knee holds flex','shaft points on line']},
    {n:4, name:'Transition', head:[93,95], bill:6, sh:[98,109], shW:16, tiltT:-4, tiltL:4, hip:[101,150], hipW:11,
      kneeT:[86,184], kneeL:[118,183], footT:76, footL:126, flareL:true, hands:[76,118],
      club:[54,80], blade:[-2,-8,0,0], wtLead:0.6, hipOpen:true, drop:true, press:true,
      chips:['1 · press the lead foot','2 · lead hip clears back & up','3 · arms DROP into the slot']},
    {n:5, name:'Impact', head:[91,94], bill:7, sh:[96,108], shW:16, tiltT:-2, tiltL:2, hip:[102,149], hipW:11,
      kneeT:[88,185], kneeL:[120,182], footT:76, footL:126, toeT:true, hands:[114,160],
      club:[95,211], blade:[7,2,2,-7], ball:[100,215], wtLead:0.85, hipOpen:true, deg:'35–45°', post:true,
      chips:['80–90% into the lead foot','lead leg posts up','hips open · buckle left of ball','hands ahead · head behind ball']},
    {n:6, name:'Finish', head:[104,92], bill:8, sh:[102,106], shW:13, tiltT:0, tiltL:0, hip:[100,150], hipW:9,
      kneeT:[90,186], kneeL:[118,183], footT:80, footL:122, toeT:true, hands:[120,70],
      club:[84,52], blade:[-7,-4,0,0], wtLead:0.95, hipOpen:true, post:true,
      chips:['belt buckle past the target','tall & stacked on the lead leg','trail laces to target · hold 3s']},
  ];
}
// Top-down: the pelvis sliding at the target vs rotating (clearing).
function hipTopDown(){
  const INK='var(--ink)', BURG='var(--burg)', GRN='var(--gtext)', FNT='var(--faint)';
  const stage=`<line x1="16" y1="132" x2="150" y2="132" style="stroke:${FNT};stroke-width:2;stroke-dasharray:4 4"/><polygon points="150,132 142,128 142,136" style="fill:${FNT}"/><text x="58" y="147" style="fill:${FNT};font:11px var(--sans)">target →</text><ellipse cx="50" cy="110" rx="15" ry="8" style="fill:none;stroke:${INK};stroke-width:3"/><ellipse cx="112" cy="110" rx="15" ry="8" style="fill:none;stroke:${INK};stroke-width:3"/>`;
  const pelvis=(c)=>`<rect x="56" y="58" width="52" height="24" rx="11" style="fill:${c};opacity:.13"/><rect x="56" y="58" width="52" height="24" rx="11" style="fill:none;stroke:${c};stroke-width:4"/><circle cx="106" cy="70" r="4.5" style="fill:${c}"/>`;
  const slide=`<svg viewBox="0 0 168 156" role="img" aria-label="Hips sliding sideways">
    ${stage}${pelvis(BURG)}
    <line x1="90" y1="40" x2="140" y2="40" style="stroke:${BURG};stroke-width:4"/><polygon points="140,40 131,35 131,45" style="fill:${BURG}"/>
    <text x="10" y="19" style="fill:${BURG};font:bold 12px var(--sans)">✗ SLIDE</text>
  </svg>`;
  const clear=`<svg viewBox="0 0 168 156" role="img" aria-label="Hips rotating and clearing">
    ${stage}
    <!-- The wall sits BEHIND the golfer (up the panel, away from the target line),
         because that is the direction the lead hip retreats into. Negative rotation
         is counter-clockwise on screen: lead hip back and up, trail hip toward the ball. -->
    <line x1="88" y1="34" x2="152" y2="34" style="stroke:${FNT};stroke-width:3;stroke-dasharray:3 3"/><text x="124" y="28" style="fill:${FNT};font:11px var(--sans)">wall</text>
    <g transform="rotate(-34 82 70)">${pelvis(GRN)}</g>
    <path d="M 112 78 q 10 -24 -4 -34" style="fill:none;stroke:${GRN};stroke-width:4"/><polygon points="108,38 102,49 114,48" style="fill:${GRN}"/>
    <text x="10" y="19" style="fill:${GRN};font:bold 12px var(--sans)">✓ CLEAR</text>
  </svg>`;
  return `<div class="posfig">${slide}</div><div class="posfig">${clear}</div>`;
}
// Down-the-line: where the shaft points at the top — the across-the-line fault.
function topShaft(){
  const INK='var(--ink)', BURG='var(--burg)', GRN='var(--gtext)', FNT='var(--faint)';
  return `<svg viewBox="0 0 270 100" role="img" aria-label="Shaft at the top: on line vs across the line">
    <line x1="28" y1="66" x2="242" y2="66" style="stroke:${FNT};stroke-width:2;stroke-dasharray:5 4"/>
    <polygon points="28,66 37,61 37,71" style="fill:${FNT}"/>
    <text x="42" y="60" style="fill:${FNT};font:11px var(--sans)">target</text>
    <circle cx="206" cy="66" r="5" style="fill:${INK}"/>
    <text x="214" y="63" style="fill:${INK};font:11px var(--sans)">hands</text>
    <line x1="206" y1="66" x2="60" y2="66" style="stroke:${GRN};stroke-width:5;stroke-linecap:round"/>
    <circle cx="60" cy="66" r="5.5" style="fill:${GRN}"/>
    <text x="58" y="86" style="fill:${GRN};font:bold 11px var(--sans)">✓ on line — points at the target</text>
    <line x1="206" y1="66" x2="66" y2="30" style="stroke:${BURG};stroke-width:5;stroke-linecap:round;stroke-dasharray:2 3"/>
    <circle cx="66" cy="30" r="5.5" style="fill:${BURG}"/>
    <text x="30" y="20" style="fill:${BURG};font:bold 11px var(--sans)">✗ across the line — points right (your tendency)</text>
  </svg>`;
}
// Top-down club path + ball flight: over-the-top slice vs from-the-inside.
function pathDiagram(){
  const INK='var(--ink)', BURG='var(--burg)', GRN='var(--gtext)', FNT='var(--faint)';
  const stage=`<line x1="84" y1="150" x2="84" y2="34" style="stroke:${FNT};stroke-width:1.5;stroke-dasharray:4 4"/><polygon points="84,30 96,35 84,40" style="fill:${FNT}"/><text x="90" y="30" style="fill:${FNT};font:11px var(--sans)">target</text><circle cx="84" cy="150" r="4" style="fill:#fff;stroke:${INK};stroke-width:2"/>`;
  const ott=`<svg viewBox="0 0 168 168" role="img" aria-label="Over the top, out-to-in, slice">
    ${stage}
    <line x1="120" y1="166" x2="52" y2="126" style="stroke:${BURG};stroke-width:5;stroke-linecap:round"/><polygon points="52,126 63,127 57,136" style="fill:${BURG}"/>
    <text x="112" y="150" style="fill:${BURG};font:11px var(--sans)">out→in</text>
    <path d="M 84 150 C 84 112 100 84 128 50" style="fill:none;stroke:${BURG};stroke-width:3;stroke-dasharray:5 4"/><polygon points="128,50 120,58 131,60" style="fill:${BURG}"/>
    <text x="8" y="18" style="fill:${BURG};font:bold 11px var(--sans)">✗ Over the top → slice</text>
  </svg>`;
  const inside=`<svg viewBox="0 0 168 168" role="img" aria-label="From the inside, straight or draw">
    ${stage}
    <line x1="48" y1="166" x2="116" y2="126" style="stroke:${GRN};stroke-width:5;stroke-linecap:round"/><polygon points="116,126 105,127 111,136" style="fill:${GRN}"/>
    <text x="40" y="150" style="fill:${GRN};font:11px var(--sans)">in→out</text>
    <path d="M 84 150 C 84 112 80 84 74 50" style="fill:none;stroke:${GRN};stroke-width:3"/><polygon points="74,50 70,60 80,57" style="fill:${GRN}"/>
    <text x="8" y="18" style="fill:${GRN};font:bold 11px var(--sans)">✓ From the inside</text>
  </svg>`;
  return `<div class="posfig">${ott}</div><div class="posfig">${inside}</div>`;
}
function swingPositions(){
  const plan = S.briefings.find(b => /Swing Positions/i.test(b.course));
  const F = posData();
  const legend = `<div class="poslegend">
    <span><i style="background:var(--burg)"></i>pelvis / belt line</span>
    <span><i style="background:var(--gtext)"></i>lead leg posting up</span>
    <span><i style="background:var(--gtext);border-radius:7px;height:10px"></i>pressure pill · % under foot</span>
    <span><i class="arc"></i>hips clearing</span>
  </div>`;
  return `
  <button class="backlink" data-action="go" data-view="swing">← Swing Lab</button>
  <div class="card">
    <h2>Swing Positions · visual guide</h2>
    <p class="sm">The six face-on checkpoints, address to finish — freeze each one in a mirror and match it. The pill under each foot is pressure (green = the loaded foot); the burgundy belt is your pelvis. Trail side = right, lead = left, target to the right.</p>
    ${legend}
    <div class="posgrid">${F.map(p=>posFig(p,true)).join('')}</div>
  </div>
  <div class="card">
    <h2>The hips · slide vs clear <span class="sm faint">(top-down)</span></h2>
    <div class="hipcompare">${hipTopDown()}</div>
    <p class="sm" style="margin-top:8px"><b class="warn">Slide</b> = the pelvis shifts sideways at the target and stays closed — no speed, hands flip to save the face. <b style="color:var(--gtext)">Clear</b> = the pelvis turns, the lead hip pulls back to the <b>wall</b> behind it and up, and the belt buckle ends left of the ball. Feet shift, hips spin.</p>
  </div>
  <div class="card">
    <h2>Shaft at the top <span class="sm faint">(down-the-line)</span></h2>
    <div class="posfig" style="padding:8px 6px">${topShaft()}</div>
    <p class="sm" style="margin-top:8px">Your tendency is <b class="warn">across the line</b> — at the top the shaft points right of the target. The fix is Fix 1: feel the <b>trail elbow lead down</b> and the shaft drops back <b style="color:var(--gtext)">on line</b>. The one-handed Miracle 201 drop trains this directly — it's in <b>Coach</b>, on the At-Home Swing shelf.</p>
  </div>
  <div class="card">
    <h2>Club path · your slice <span class="sm faint">(top-down)</span></h2>
    <div class="hipcompare">${pathDiagram()}</div>
    <p class="sm" style="margin-top:8px">Your slice is an <b class="warn">over-the-top</b> path — the upper body throws the club out, then across the ball <b>out-to-in</b>; an open face turns that into start-left, curve-right. <b>Same cure as everything above:</b> shallow the club (the one-handed drop) and let the hips CLEAR so the club falls behind you and swings from the <b style="color:var(--gtext)">inside</b>. Feel it: swing out toward right-center field; a headcover just <i>outside</i> the ball that you must miss forces the inside path. Fix the path first — then the face.</p>
  </div>
  ${plan ? `<div class="card flat"><div class="linkrow" data-action="open-briefing" data-id="${plan.id}"><b>Read the full checkpoint detail</b><span class="arr">→</span></div></div>` : ''}`;
}

function putting(){
  const entries = S.fiveFt.slice(-6);
  const mc = missCounts();
  // The lab diagnoses; Coach trains. This page used to carry two hardcoded drills of its
  // own, which is how one of them went on prescribing a tempo fix for a fault that closed
  // on film in July. Drills have exactly one home now — the bench in Coach.
  const putDrills = drillList().filter(d => !d.missing.length &&
    /Putting/.test(d.l.shelf)).length;
  const plans = plansFor('putting');
  const other = plans.filter(b => !isRoutine(b));
  return `
  ${labBar('putting')}
  ${golfPlusEntry()}
  ${cheatBtn('putting')}
  ${routineBlock(plans)}

  ${other.length ? `<h2>Plans</h2><div class="card">${planLinks(other)}</div>` : ''}

  ${diagnosisCard('putting')}

  <div class="card flat"><div class="linkrow" data-action="go" data-view="drills">
    <span><b>Training lives in Coach</b><br><span class="sm">${putDrills} putting drills you have the kit for — the drill bench keeps them all, with the streak</span></span><span class="arr">→</span></div></div>

  <h2>Film room</h2>
  <div class="card">
    ${sessionLog(S.sessions.map((s,i) => ({s,i})).filter(o => sessionDiscipline(o.s) === 'putting').reverse(), 'No putting film yet — send clips and the breakdowns land here.')}
    <details><summary>+ Log a session</summary>
      <label>Setup (angle · strokes)</label><input id="sesSetup" placeholder="e.g. 5 strokes · overhead, zero-torque demo">
      <label>Finding</label><input id="sesFind" placeholder="What the film showed">
      <div style="margin-top:10px"><button class="btn" data-action="add-session">Save session</button></div>
    </details>
  </div>

  ${bayBlock('putting', 'No bay putting data yet. Trackman\u2019s putting analysis measures face angle at impact, path and launch direction \u2014 and needs no marked ball. Face at impact has been measured once in this project, on Jul 30. Twenty putts settles whether \u201cbarely open\u201d is delivering square.')}

  <h2>Stroke evolution · on the ${esc((evoFor('putting') || {}).on || 'LINK.2.1')}</h2>
  ${evolutionCard('putting')}

  <h2>Filming guide</h2>
  <div class="card flat">
    <p class="sm"><b>1 · Overhead</b> — the gold standard for path (this is what settled SBST).<br>
    <b>2 · Down-the-line</b> — behind the ball at hip height: start line, face at address.<br>
    <b>3 · Face-on</b> — waist height: posture, eyeline, tempo.<br>
    Film 3–5 strokes per angle so rep-to-rep patterns show.<br>
    <b>Shooting with the laser?</b> It needs a scale in frame or the clip can't be measured — the protocol is in Coach, <i>Filming the beam so it can actually be measured</i>.</p>
  </div>

  <h2>5-footer scoreboard</h2>
  <div class="card">
    <p class="sm">Tap each ball: <b>green = make</b>, then cycle the miss — L, R, S (short), Lg (long). Tap again to clear.</p>
    <div class="tapgrid" id="tapgrid">
      ${Array.from({length:20}, (_,i)=>`<div class="tap" data-tap="${i}" data-state="">${i+1}</div>`).join('')}
    </div>
    <button class="btn" data-action="save-fiveft">Save today's 20</button>
    ${entries.length ? `
    <div class="spark">
      ${entries.map(e => { const s=fiveFtScore(e); return `<div class="c"><div class="b ${e===latestFiveFt()?'hot':''}" style="height:${Math.max(4, s.total? s.makes/20*56 : 2)}px"></div><div class="t">${fmtDate(e.date)}</div></div>`; }).join('')}
      <div class="c"><div class="b goal" style="height:${17/20*56}px"></div><div class="t">goal 17</div></div>
    </div>
    <p class="sm" style="margin-top:8px">All-time miss pattern: <b>${mc.L} left</b> · ${mc.R} right · ${mc.S} short · ${mc.Lg} long ${mc.L>mc.R?'— <span class="warn">the left miss is still the story</span>':'— <span class="good">left miss under control</span>'}</p>` : '<p class="sm faint" style="margin-top:8px">No entries yet — the first 20-ball test sets your baseline.</p>'}
  </div>`;
}

// ----- Mental game -----
// An OFF-COURSE tab. Nothing here is meant to be tapped mid-round — the point of the
// mental game is that the responses are decided at home and merely executed on the
// course, so this page is where the deciding happens and where the round gets reviewed
// afterwards. It leads with the thing Jack's own cards can already answer.
//
// "I get upset and it costs me" and "I don't close" are both claims about WHERE in a
// round the strokes go, and every hole-by-hole card carries that. So the measurement
// speaks first and the debrief — his own read, written after the fact — is the weaker
// witness, the same film-over-feel rule the rest of the app runs on.
const perHole = o => o && o.n ? o.over / o.n : null;
const sgn = v => (v > 0 ? '+' : '') + v.toFixed(2);

function mentalStats(){
  // Six holes is the floor: a card shorter than that has no "closing stretch" to speak of
  // and can't say anything about the shape of a round.
  const src = withHoles()
    .map(r => ({ live: !!r.live,
      d: r.holes.filter(h => h && h.par != null && h.s != null).map(h => h.s - h.par) }))
    .filter(x => x.d.length >= 6);
  const cards = src.map(x => x.d);
  // Same precedence rule as the Scores page: a card he tapped in on the hole outranks one
  // reconstructed afterwards, so the tab says which kind of card it is reading.
  const liveHoles = src.filter(x => x.live).reduce((a, x) => a + x.d.length, 0);
  const m = { rounds:cards.length, liveRounds:src.filter(x => x.live).length, liveHoles, all:{n:0,over:0}, blow:{n:0,shots:0},
    afterBog:{n:0,over:0,save:0}, afterDbl:{n:0,over:0},
    thirds:[{n:0,over:0},{n:0,over:0},{n:0,over:0}],
    close:{n:0,over:0}, before:{n:0,over:0}, inPos:{n:0,over:0,rounds:0},
    open:{n:0,over:0}, second:{n:0,over:0}, badOpen:{n:0,over:0,rounds:0}, okOpen:{n:0,over:0,rounds:0} };
  const acc = (o, v) => { o.n++; o.over += v; };
  cards.forEach(d => {
    // The first tee is its own event, and the two holes after it are the rattle test:
    // does the opening hole cost you the hole, or does it cost you the round?
    acc(m.open, d[0]);
    if(d.length > 1) acc(m.second, d[1]);
    const rest = d[0] >= 2 ? m.badOpen : m.okOpen;
    rest.rounds++;
    d.slice(1).forEach(v => acc(rest, v));
    d.forEach((v, i) => {
      acc(m.all, v);
      if(v >= 2){ m.blow.n++; m.blow.shots += v; }
      acc(m.thirds[Math.min(2, Math.floor(i * 3 / d.length))], v);
      if(i >= d.length - 3) acc(m.close, v); else acc(m.before, v);
      if(i){
        // The reset test: what the hole AFTER a dropped shot costs, against his own average.
        if(d[i-1] >= 1){ acc(m.afterBog, v); if(v <= 0) m.afterBog.save++; }
        if(d[i-1] >= 2) acc(m.afterDbl, v);
      }
    });
  });
  // Closing when there was something to close. A fade only counts as a fade if the round
  // was going at least as well as usual when he got to the last three.
  const base = perHole(m.all);
  if(base != null) cards.forEach(d => {
    const head = d.slice(0, d.length - 3);
    if(!head.length || head.reduce((a, b) => a + b, 0) / head.length > base) return;
    m.inPos.rounds++;
    d.slice(-3).forEach(v => acc(m.inPos, v));
  });
  return m;
}

// Same contract as every other tip generator: nothing fires without a sample behind it,
// each card carries the number that triggered it, and a finding that comes out GOOD says
// so rather than being quietly dropped — "the cards don't show what you think" is one of
// the more useful things this page can tell him.
function mentalTips(m){
  const EV = evOf(m.liveHoles || 0, m.all.n || 0);
  const t = [];
  const base = perHole(m.all);
  if(base == null) return t;
  const thin = `Six-ish rounds is a first read, not a verdict — it grows every time you log a card hole by hole.`;

  if(m.afterBog.n >= 12){
    const a = perHole(m.afterBog), gap = a - base;
    const save = Math.round(m.afterBog.save / m.afterBog.n * 100);
    t.push(gap >= 0.2
      ? { ev:EV, s:'warn', src:`The reset · ${m.afterBog.n} holes`, h:'The hole after a dropped shot costs you extra',
          b:`It plays ${sgn(a)} a hole against ${sgn(base)} across every hole you've logged — ${sgn(gap)} of tax for carrying the last one${m.afterDbl.n >= 6 ? `, and ${sgn(perHole(m.afterDbl))} after a double or worse` : ''}. That is the measured version of what you described, and it has a fix with a landmark in it: ten yards of walking, then the hole is filed. ${thin}` }
      : { ev:EV, s:'good', src:`The reset · ${m.afterBog.n} holes`, h:'Your cards do not show a tilt tax',
          b:`The hole after a dropped shot plays ${sgn(a)} against ${sgn(base)} overall, and you make par or better on ${save}% of them${m.afterDbl.n >= 6 ? ` — ${sgn(perHole(m.afterDbl))} even after a double or worse` : ''}. So the anger is real as an experience and it is NOT currently showing up as strokes on the next tee. Two honest readings: the damage may be landing inside the bad hole rather than after it (see below), or the sample is still small. ${thin} Either way, do not spend practice on a reset problem the scorecard cannot find.` });
  }

  // Coach already carries the doubles finding from the scoring side; what's new here is
  // only the framing, so this one stays on the Mental tab rather than going up twice.
  if(m.blow.n && m.all.over > 0 && m.blow.shots / m.all.over >= 0.25)
    t.push({ ev:EV, s:'warn', coach:false, src:`Where it actually lands · ${m.blow.n} holes`, h:'The damage is inside the bad hole, not after it',
      b:`${m.blow.n} holes of double bogey or worse across ${m.all.n} played, costing ${m.blow.shots} strokes — ${Math.round(m.blow.shots / m.all.over * 100)}% of everything you've lost to par. A blow-up hole is where a bad decision gets made while you're already hot: the hero recovery, the second aggressive club, the flop you'd bet against. The mental work with the biggest number attached to it is not calming down afterwards, it is the one club you pick while still angry, DURING the hole.` });

  if(m.close.n >= 9 && m.before.n >= 18){
    const c = perHole(m.close), b = perHole(m.before), gap = c - b;
    t.push(gap >= 0.2
      ? { ev:EV, s:'warn', src:`Closing · ${m.close.n} holes`, h:'You fade over the last three',
          b:`The closing three play ${sgn(c)} a hole against ${sgn(b)} for everything before them${m.inPos.rounds >= 3 ? `, and ${sgn(perHole(m.inPos))} across the ${m.inPos.rounds} rounds that were going well when you got there` : ''}. That is the shape you described, measured. The counter is deliberately boring: same routine, same target selection, one more club, aimed at the middle. ${thin}` }
      : { ev:EV, s:'good', src:`Closing · ${m.close.n} holes`, h:'The closing stretch is not where your strokes go',
          b:`The last three holes play ${sgn(c)} a hole against ${sgn(b)} for everything before them${m.inPos.rounds >= 3 ? `, and ${sgn(perHole(m.inPos))} across the ${m.inPos.rounds} rounds that were going well when you reached them` : ''}. So "not closing" is so far a MATCH feeling rather than a scoring one — which is worth knowing, because it means the fix is about how the last three feel, not about a swing that leaves you. ${thin} Match play doesn't live in these cards at all: log the ones that matter and this line can start answering the question you're actually asking.` });
  }

  // The rattle test. Two separate questions that get answered as one thing in the retelling:
  // what does the opening hole cost, and does it cost you anything AFTER it? They can come
  // out opposite ways, and they point at completely different fixes if they do.
  if(m.open.n >= 4){
    const o = perHole(m.open), s2 = perHole(m.second);
    const bleed = (m.badOpen.n >= 8 && m.okOpen.n >= 8) ? perHole(m.badOpen) - perHole(m.okOpen) : null;
    if(o - base >= 0.3) t.push({ ev:EV, s:'warn', src:`The first tee · ${m.open.n} starts`,
      h:`Your opening hole costs ${sgn(o)} a hole`,
      b:`${sgn(o)} across ${m.open.n} opening holes against ${sgn(base)} for every hole you've logged — the most concentrated leak in your data, and it happens before you've hit anything else. ${s2 != null ? `Then the SECOND hole plays ${sgn(s2)}, which is ${Math.abs(s2 - base) < 0.15 ? 'your average almost exactly' : s2 < base ? 'better than your average' : 'still above your average'}. ` : ''}${bleed != null ? `And the rest of a round after a bad opening plays ${sgn(perHole(m.badOpen))} against ${sgn(perHole(m.okOpen))} after a clean one${bleed <= 0.1 ? ' — no worse, so it does not bleed' : ''}. ` : ''}${bleed != null && bleed <= 0.1
        ? 'So it costs you the opening hole and nothing after it. That makes this a WARM-UP and first-swing problem rather than a mental-toughness one: you do not need to recover better, you need to arrive with a swing. Prime the feel before the tee instead of hunting for it on the 4th.'
        : 'Worth watching whether it bleeds into the rest of the round as more cards come in — that is the difference between a warm-up fix and a reset fix.'}` });
  }

  if(m.all.n >= 27){
    const v = m.thirds.map(perHole);
    const worst = v.indexOf(Math.max(...v)), best = v.indexOf(Math.min(...v));
    const LAB = ['the opening third', 'the middle third', 'the closing third'];
    if(v[worst] - v[best] >= 0.25)
      t.push({ ev:EV, s: worst === 2 ? 'warn' : 'mid', coach: worst === 2, src:`Shape of a round · ${m.all.n} holes`,
        h:`Your strokes cluster in ${LAB[worst]}`,
        b:`Per hole: ${sgn(v[0])} opening · ${sgn(v[1])} middle · ${sgn(v[2])} closing. ${worst === 2
          ? 'The worst third is the last one, so attention is the likeliest suspect — this is the shape a fade actually has.'
          : worst === 0 ? 'The worst third is the FIRST one, which is a warm-up problem rather than a focus problem — you are settling into the round instead of starting in it.'
          : 'The worst third is the middle, which is usually where a round stops being new and nobody is watching the clock yet. It is the least glamorous place to lose shots and the easiest to fix with a target you say out loud.'}` });
  }

  // The debriefs get their own voice, ranked below every measurement on the page.
  const d = S.mental || [];
  if(d.length >= 3){
    const c = new Map();
    d.forEach(x => (x.triggers || []).forEach(k => c.set(k, (c.get(k) || 0) + 1)));
    const top = [...c.entries()].sort((a, b) => b[1] - a[1])[0];
    const tr = top && MENTAL_TRIGGERS.find(x => x.k === top[0]);
    if(tr && top[1] >= 2) t.push({ ev:'self', s:'mid', src:`Your debriefs · ${d.length} rounds`,
      h:`"${esc(tr.lab)}" is your most-logged trigger`,
      b:`Logged after ${top[1]} of ${d.length} rounds. Your plan for it: ${tr.then} A trigger this repeatable is worth rehearsing off the course rather than meeting fresh every time.` });
  }

  // Does a trigger actually COST anything? Only answerable where a debrief is tied to a
  // card with holes on it: WHICH rounds go in the bucket is his own read, but what they
  // cost is measured. That hybrid is why it still ranks `self` — the arithmetic is only
  // ever as good as the label on the bucket.
  MENTAL_TRIGGERS.forEach(x => {
    // Three separate cards AND 27 holes: an 18-hole round and a nine would otherwise clear
    // a hole-count gate on two rounds, and two rounds cannot carry a claim this loud.
    const cards = d.filter(e => (e.triggers || []).includes(x.k)).map(debriefRound).filter(Boolean);
    const v = cards.flat();
    if(cards.length < 3 || v.length < 27) return;
    const a = v.reduce((p, q) => p + q, 0) / v.length, gap = a - base;
    if(gap >= 0.2) t.push({ ev:'self', s:'warn', src:`"${x.lab}" · ${cards.length} rounds`,
      h:`Rounds where "${x.lab.toLowerCase()}" fired cost you ${sgn(gap)} a hole`,
      b:`They play ${sgn(a)} across ${v.length} holes against ${sgn(base)} for everything you've logged — about ${(gap * 18).toFixed(1)} strokes a round. Which rounds belong in that bucket is your own read, so this is only ever as good as the labelling; the strokes themselves are off the cards. Your plan for it: ${x.then}` });
  });
  return t.sort((a, b) => EV_RANK[a.ev || 'snapshot'] - EV_RANK[b.ev || 'snapshot']);
}

// What the card says about the part of the round a debrief flagged. A diary entry sitting
// next to its own numbers is worth more than either alone — and it is the only route by
// which a self-reported trigger ever earns, or loses, its credibility.
const WHEN_THIRD = { open:0, mid:1, close:2 };
function debriefRound(d){
  if(!d.round) return null;
  // Two nines at the same course on the same day are two different cards, so `nine`
  // is part of the key wherever the debrief carries it.
  const r = S.rounds.find(x => x.date === d.round.date && x.course === d.round.course
    && (d.round.nine == null || (x.nine || null) === d.round.nine)
    && Array.isArray(x.holes) && x.holes.length >= 6);
  if(!r) return null;
  const v = r.holes.filter(h => h && h.par != null && h.s != null).map(h => h.s - h.par);
  return v.length >= 6 ? v : null;
}
function debriefCard(d, base){
  const v = debriefRound(d);
  if(!v) return '';
  const th = [[], [], []];
  v.forEach((x, i) => th[Math.min(2, Math.floor(i * 3 / v.length))].push(x));
  const LAB = ['opening third', 'middle third', 'closing third'];
  const parts = (d.when || []).filter(k => WHEN_THIRD[k] != null)
    .map(k => { const s = th[WHEN_THIRD[k]]; return `${LAB[WHEN_THIRD[k]]} ${sgn(s.reduce((a, b) => a + b, 0) / s.length)}`; });
  const tot = v.reduce((a, b) => a + b, 0);
  const r = S.rounds.find(x => x.date === d.round.date && x.course === d.round.course
    && (d.round.nine == null || (x.nine || null) === d.round.nine));
  const match = matchLine(r);
  return `<br><span class="sm faint">That card: ${tot > 0 ? '+' : ''}${tot} over ${v.length} holes${
    match ? ` · <b>${match}</b>` : ''}${parts.length ? ` · ${parts.join(' · ')} a hole` : ''}${
    base != null ? ` · you average ${sgn(base)}` : ''}</span>`;
}

// ----- Match play -----
// The only place the "I don't close" question can actually be answered. A stroke-play card
// cannot see a match: you can shoot your best score of the week and still lose, and you can
// hand back a two-hole lead without a single number on the card moving. So the result rides
// on the round itself (`result` W/L/T and `margin` in holes, signed from Jack's side) and
// the Mental tab reads it here.
function matchLine(r){
  if(!r || !r.result) return '';
  const m = Math.abs(r.margin || 0);
  return r.result === 'T' ? 'halved'
    : `${r.result === 'W' ? 'won' : 'lost'} ${m ? `${m} ${r.result === 'W' ? 'up' : 'down'}` : ''}`.trim();
}
function matchStats(){
  const ms = withHoles().filter(r => r.result && r.holes.length >= 6)
    .map(r => ({ r, vs: roundVsPar(r), margin: r.margin || 0 }))
    // `matchNo` wins where it's known: an event can play the back nine first, so date
    // order is not match order and numbering them 1..n by date renames Jack's own matches.
    .sort((a, b) => (a.r.matchNo || 99) - (b.r.matchNo || 99)
      || (a.r.date || '').localeCompare(b.r.date || ''));
  const w = ms.filter(m => m.r.result === 'W').length, l = ms.filter(m => m.r.result === 'L').length;
  // "Live at the finish" is the set the closing question is actually about: halved, or
  // decided by a single hole. A 4&3 loss was never a closing problem.
  const live = ms.filter(m => m.r.result === 'T' || Math.abs(m.margin) <= 1);
  return { ms, w, l, t: ms.length - w - l, live, holes: ms.reduce((a, m) => a + m.margin, 0) };
}

function mentalCounts(){
  const c = {};
  (S.mental || []).forEach(d => (d.triggers || []).forEach(k => c[k] = (c[k] || 0) + 1));
  return c;
}

function mental(){
  const m = mentalStats();
  const tips = mentalTips(m);
  // Newest first BY DATE, not by insertion — a debrief written on Tuesday about Sunday's
  // round must not sit above Monday's. Insertion order only breaks ties.
  const logs = (S.mental || []).map((d, i) => ({ d, i }))
    .sort((a, b) => (b.d.date || '').localeCompare(a.d.date || '') || b.i - a.i)
    .map(o => o.d);
  const counts = mentalCounts();
  const focus = logs.filter(d => d.focus).map(d => d.focus);
  const avgFocus = focus.length ? focus.reduce((a, b) => a + b, 0) / focus.length : null;
  const next = logs.find(d => d.next);
  const plans = plansFor('mental');
  const other = plans.filter(b => !isRoutine(b));
  const rounds = realRounds().slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 10);
  const v = m.thirds.map(perHole);
  const worst = v.every(x => x != null) ? v.indexOf(Math.max(...v)) : -1;
  const THIRD = ['Opening third', 'Middle third', 'Closing third'];
  return `
  ${labBar('mental')}
  ${cheatBtn('mental')}
  ${next ? `<div class="card">
    <h2>Next round · one job</h2>
    <p class="sm"><b>${esc(next.next)}</b></p>
    <p class="sm faint" style="margin-top:6px">You wrote that after ${next.round ? esc(next.round.course) : 'your last round'}${next.date ? ` on ${fmtDate(next.date)}` : ''}. One job is the limit — a list of five is the same as none.</p>
  </div>` : ''}

  <div class="card">
    <p class="sm"><b>This page is for the kitchen table, not the golf course.</b> Everything a mental game does on the course is execution; the deciding happens here, before and after. What you get: what your own cards say about the two things you described — the anger tax and the fade — an if-then plan for every trigger that keeps getting you, and a debrief to fill in the evening after you play.</p>
  </div>

  ${routineBlock(plans)}
  ${other.length ? `<h2>Plans</h2><div class="card">${planLinks(other)}</div>` : ''}

  <h2>What your cards say</h2>
  ${m.all.n ? `<div class="rowgrid g3">
    ${m.thirds.map((th, i) => `<div class="stat ${i === worst && v[worst] - Math.min(...v) >= 0.25 ? 'alert' : ''}">
      <div class="v">${th.n ? sgn(perHole(th)) : '—'}</div><div class="l">${THIRD[i]}</div></div>`).join('')}
  </div>
  <div class="card">
    <table><tr><th>Situation</th><th>Holes</th><th>Per hole</th><th>vs. you</th></tr>
      ${[['The opening hole', m.open], ['The second hole', m.second],
         [`After a bad opening${m.badOpen.rounds ? ` · ${m.badOpen.rounds} rounds` : ''}`, m.badOpen],
         [`After a clean opening${m.okOpen.rounds ? ` · ${m.okOpen.rounds} rounds` : ''}`, m.okOpen],
         ['Every hole logged', m.all], ['After a bogey or worse', m.afterBog], ['After a double or worse', m.afterDbl],
         ['The closing three', m.close], ['Everything before them', m.before],
         [`Closing when it was going well${m.inPos.rounds ? ` · ${m.inPos.rounds} rounds` : ''}`, m.inPos]]
        .filter(([, o]) => o.n).map(([lab, o]) => {
          const p = perHole(o), d = p - perHole(m.all);
          return `<tr><td class="sm"><b>${lab}</b></td><td>${o.n}</td>
            <td><b style="color:${p >= 1 ? 'var(--burg)' : p <= 0.5 ? 'var(--green)' : 'var(--ink)'}">${sgn(p)}</b></td>
            <td class="sm">${Math.abs(d) < 0.05 ? '<span class="faint">—</span>'
              : `<b style="color:${d > 0 ? 'var(--burg)' : 'var(--green)'}">${sgn(d)}</b>`}</td></tr>`;
        }).join('')}
    </table>
    <p class="sm faint" style="margin-top:8px">Counted from ${m.rounds} of your own hole-by-hole cards. "vs. you" compares each situation against your own average hole — so it answers whether the situation costs you anything, not whether you're a good golfer in it.</p>
  </div>` : `<div class="card"><p class="sm">Nothing to measure yet. This section reads your hole-by-hole cards — the reset test (what the hole after a dropped shot costs), the closing three, and the shape of a round in thirds. Log a live round and it fills itself in.</p></div>`}

  ${tips.length ? `<div class="card">
    ${tips.map(t => `<div class="tipcard ${t.s === 'good' ? 'green' : ''}">
      <div class="src">${esc(t.src)}${evTag(t.ev)}</div><h4>${t.h}</h4>${expandable(t.b)}</div>`).join('')}
    <p class="sm faint">Measurement first, your own read last. A "good" card here is not a compliment — it means the cards can't find the thing you described, which is worth knowing before you spend practice on it.</p>
  </div>` : ''}

  ${(() => {
    const M = matchStats();
    if(M.ms.length < 3) return '';
    const base = perHole(m.all);
    return `
  <h2>Match play · ${M.w}–${M.l}${M.t ? `–${M.t}` : ''}</h2>
  <div class="card">
    <table><tr><th>Match</th><th>Score</th><th>vs par</th><th>Result</th></tr>
      ${M.ms.map((x, i) => `<tr>
        <td class="sm"><b>${x.r.matchNo || i + 1}</b> <span class="faint">${fmtDate(x.r.date)}${x.r.nine ? ` ${x.r.nine === 'B' ? 'back' : 'front'}` : ''}</span></td>
        <td>${x.r.score ?? '—'}</td><td class="sm">${x.vs != null ? `${x.vs > 0 ? '+' : ''}${x.vs}` : '—'}</td>
        <td class="sm"><b style="color:${x.r.result === 'W' ? 'var(--green)' : x.r.result === 'T' ? 'var(--ink)' : 'var(--burg)'}">${esc(matchLine(x.r))}</b></td></tr>`).join('')}
    </table>
    <p class="sm" style="margin-top:8px">${M.live.length
      ? `<b>${M.live.length} of ${M.ms.length} ${M.live.length === 1 ? 'was' : 'were'} live at the finish</b> — halved or decided by a single hole. Those are the only ones the closing question is about; a match lost by more than that was decided by scoring, not by nerve. ${M.live.length >= 2 ? 'Look at what your debriefs say about those specific rounds — if one mechanism keeps turning up in them, that is your closing problem, whatever it turns out to be.' : ''}`
      : 'None of these were decided by a single hole, so none of them can carry a closing story — they were decided by scoring.'}</p>
    <p class="sm faint" style="margin-top:8px">A match result is the only thing that can answer "I get up and don't close" — a scorecard can't see it. You can shoot your best score of the week and lose, and hand back a lead without a number on the card moving. Tell Claude the result of a match and it lands here.</p>
  </div>`;
  })()}

  <h2>Triggers · decided in advance</h2>
  <div class="card">
    <p class="sm">An if-then plan beats willpower because it removes the deciding. Read these cold, at home, until the response is boring — that is the whole mechanism.${Object.keys(counts).length ? '' : ' The counts fill in as you log debriefs.'}</p>
    ${MENTAL_TRIGGERS.map(x => `<div class="tipcard">
      <div class="src">If · ${esc(x.lab)}${counts[x.k] ? ` · logged ${counts[x.k]}×` : ''}</div>
      <h4>${esc(x.blurb)}</h4>
      <p class="sm"><b>Then:</b> ${esc(x.then)}</p></div>`).join('')}
  </div>

  <h2>Round debrief</h2>
  <div class="card">
    <p class="sm">The evening after you play, not on the drive home. Two minutes: how locked in you were, what fired, and the one job for next time.</p>
    <div class="formrow">
      <div><label>Date</label><input type="date" id="mtDate" value="${today()}"></div>
      <div><label>Round</label><select id="mtRound">
        <option value="">Not logged / practice</option>
        ${rounds.map((r, i) => `<option value="${i}">${fmtDate(r.date)} · ${esc(r.course || 'round')}${r.nine ? ` ${r.nine === 'B' ? 'back' : 'front'}` : ''}${r.score != null ? ` (${r.score})` : ''}</option>`).join('')}
      </select></div>
    </div>
    <label>How locked in were you?</label>
    <div class="chips" id="mtFocus">${[1,2,3,4,5].map(n =>
      `<span class="chip" data-action="mental-focus" data-focus="${n}">${n} · ${FOCUS_LAB[n]}</span>`).join('')}</div>
    <label>What fired?</label>
    <div class="chips" id="mtTriggers" data-multi>${MENTAL_TRIGGERS.map(x =>
      `<span class="chip" data-trig="${x.k}">${esc(x.lab)}</span>`).join('')}</div>
    <label>When?</label>
    <div class="chips" id="mtWhen" data-multi>${MENTAL_WHEN.map(([k, lab]) =>
      `<span class="chip" data-when="${k}">${lab}</span>`).join('')}</div>
    <label>What actually happened</label><input id="mtNote" placeholder="e.g. two groups backed up on 7, stood over it waiting, blocked it right">
    <label>One job next round</label><input id="mtNext" placeholder="e.g. wait off the tee box — routine starts when it's my turn">
    <div style="margin-top:10px"><button class="btn" data-action="save-debrief">Save debrief</button></div>
  </div>

  ${logs.length ? `<h2>Debrief log · ${logs.length}</h2>
  <div class="card">
    ${avgFocus != null ? `<p class="sm">Focus averages <b>${avgFocus.toFixed(1)} / 5</b> across ${focus.length} rounds${focus.length >= 3 ? ` · newest three ${focus.slice(0,3).join(' · ')}` : ''}. Your own read, so it is the softest number on this page — but it is the only one that knows how the round felt.</p>` : ''}
    ${logs.map((d, i) => `<div class="linkrow" style="align-items:flex-start${i === logs.length - 1 ? ';border-bottom:none' : ''}">
      <span><b>${fmtDate(d.date)}${d.round ? ` · ${esc(d.round.course)}` : ''}</b>${d.focus ? ` <span class="sm faint">${d.focus}/5 ${FOCUS_LAB[d.focus]}</span>` : ''}
      ${(d.triggers || []).length ? `<br><span class="sm">${d.triggers.map(k => esc((MENTAL_TRIGGERS.find(x => x.k === k) || {}).lab || k)).join(' · ')}${(d.when || []).length ? ` <span class="faint">— ${d.when.map(k => esc((MENTAL_WHEN.find(w => w[0] === k) || [])[1] || k)).join(', ')}</span>` : ''}</span>` : ''}
      ${d.note ? `<br><span class="sm faint">${esc(d.note)}</span>` : ''}
      ${debriefCard(d, perHole(m.all))}
      ${d.next ? `<br><span class="sm"><b>Next:</b> ${esc(d.next)}</span>` : ''}</span>
      <button class="minibtn" data-action="del-debrief" data-id="${esc(d.id)}">×</button></div>`).join('')}
  </div>` : ''}

  <h2>Off-course reps</h2>
  <div class="card">
    <p class="sm">The mental game is a skill, and a skill only ever attempted under pressure never improves. The reps that transfer are drills like any other, so they live on the bench in Coach with the rest — routines with no ball, practising with the interference, and three to leave.</p>
    <div class="linkrow" data-action="go" data-view="drills"><span><b>The drill bench</b><br><span class="sm">Every drill you have the kit for, filtered by where you are</span></span><span class="arr">→</span></div>
    <div class="linkrow" data-action="open-shelf" data-shelf="Mental Game"><span><b>Mental Game lessons</b><br><span class="sm">One target one thought · the 10-yard reset · practice like it counts</span></span><span class="arr">→</span></div>
    <div class="linkrow" data-action="open-lesson" data-id="c4"><span><b>Bogey is not an emergency</b><br><span class="sm">The lesson behind the blow-up finding above</span></span><span class="arr">→</span></div>
    <div class="linkrow" data-action="go" data-view="putting" style="border-bottom:none"><span><b>Putting Lab · the 20-ball test</b><br><span class="sm">Pressure with a score on it</span></span><span class="arr">→</span></div>
  </div>`;
}

// ----- Coach -----
// Find a standing plan by title so a finding can point at the page that fixes it.
function planIdBy(re, disc){
  const b = S.briefings.find(x => !x.date && re.test(x.course || '') &&
    (disc ? (x.discipline || 'swing') === disc : true));
  return b ? b.id : null;
}
// Everything Caddie HQ knows, ranked. Measured findings outrank standing faults,
// which outrank to-dos — a number you can point at beats an opinion.
function coachSignals(){
  const st = scoreStats();
  const out = scoreTips(st).map(t => ({ sev:t.s, src:t.src, h:t.h, b:t.b, ev:t.ev, key:t.key, tag:t.tag, link:null }));
  out.forEach(t => {
    if(t.key === 'app-underclub' || t.key === 'app-range') t.link = { a:'go', view:'scores', lab:'See the by-distance table' };
    else if(/opening hole/i.test(t.h)){ const id = planIdBy(/routine/i, 'full-swing'); if(id) t.link = { a:'open-briefing', id, lab:'Open the swing routine' }; }
    else if(/par 3/i.test(t.h)) t.link = { a:'go', view:'swing', lab:'Swing lab' };
    else if(/par 5/i.test(t.h)) t.link = { a:'go', view:'bag', lab:'Check the wedge ladder' };
    else if(/double/i.test(t.h)) t.link = { a:'go', view:'scores', lab:'See the full breakdown' };
  });
  const last = latestFiveFt();
  if(last){
    const s = fiveFtScore(last), mc = missCounts();
    const id = planIdBy(/routine/i, 'putting');
    out.push({ sev: s.makes >= 17 ? 'good' : 'warn', src:'Putting · measured', ev:'measured',
      h:`${s.makes}/${s.total} from 5 feet`,
      b:`Last logged test${mc.L || mc.R ? ` · all-time misses ${mc.L} left / ${mc.R} right / ${mc.S} short / ${mc.Lg} long` : ''}. ${s.makes >= 17 ? 'At or past the goal of 17 — hold it there.' : 'Goal is 17. ' + (mc.L > mc.R ? 'The left miss is still the pattern.' : 'Miss pattern is balanced — this is pace and read, not face.')}`,
      link: id ? { a:'open-briefing', id, lab:'Open the putting routine' } : { a:'go', view:'putting', lab:'Putting lab' } });
  }
  // The mental findings are computed from the same cards, so they belong in the same
  // ranked list — but only the ones that say something is wrong. A "the cards can't find
  // it" card is the point of the Mental tab and pointless as a Coach to-do.
  mentalTips(mentalStats()).filter(t => t.s !== 'good' && t.coach !== false).forEach(t => out.push({
    sev:t.s, src:t.src, h:t.h, b:t.b, ev:t.ev, link:{ a:'go', view:'mental', lab:'Mental Game' } }));
  // Open ones only — a closed fault is a record, not a to-do, and listing it under
  // "Open fault" was telling him to work on early lift and stance creep months after both
  // were measured shut.
  // Each one links to ITS OWN lab, and carries its tag so the focus card can name the
  // drills that train it. Both were wrong before: every fault linked to the Putting Lab
  // whatever it was of, so a swing fault sent him to the wrong page — the same bug the
  // film log had in v50, in the one place it is most confusing.
  S.faults.filter(f => faultState(f) === 'open').forEach(f => {
    const disc = faultDisc(f), lab = LABS.find(l => l.disc === disc);
    out.push({ sev:'mid', src:`Open fault · ${lab ? lab.name : disc}`, ev:'measured',
      h:faultLabel(f.tag), b:f.why, tag:f.tag,
      link:{ a:'go', view:LAB_VIEW[disc] || 'putting', lab:`${lab ? lab.name : 'Putting'} lab` } });
  });
  // Severity decides the band, evidence decides the order inside it — so the warnings
  // still lead, but within them his own rounds speak before a pasted season average.
  // Array.sort is stable, so scoreTips' evidence order survives this pass.
  const order = { warn:0, mid:1, good:2 };
  return out.sort((a,b) => order[a.sev] - order[b.sev]
    || EV_RANK[a.ev || 'snapshot'] - EV_RANK[b.ev || 'snapshot']);
}

// ----- The four areas -----
// Jack's instruction (Aug 24 2026): the top of Coach reads high level across off the tee,
// irons, short game and putting, off the live round data. So this is a READER over the
// stats the app already computes — scoreStats() and shortGameStats(), both scoped to a
// card set — rather than a fourth place that counts holes for itself. Two numbers that
// disagree about the same round would be worse than no numbers.
//
// There is deliberately NO benchmark column. Jack's call: the only snapshot carrying
// fairway / GIR / scrambling detail is a 47-round archive from an older tracking app, and
// measuring today's game against a years-old baseline dressed up as a target is worse than
// showing the number on its own. When there are enough live rounds to compare against each
// other, that is the comparison worth building.
const AREAS = ['tee', 'app', 'short', 'putt'];
// `app` is INTO THE GREEN, not "Irons" (Jack, Aug 30 2026). It was named for the club he
// usually has in hand, but the area is every shot at a green — a wood into a par 5 and a wedge
// from 90 are both in it, and the by-club breakdown made that plain the moment it rendered a
// Woods row under a heading saying Irons. Renamed HERE rather than on Today so Coach and Today
// stay one vocabulary; it also matches `clubTables()`, whose table has always been called
// "Into the green · by club".
const AREA_LAB = { tee:'Off the tee', app:'Into the green', short:'Short game', putt:'Putting' };
// Which area a ranked finding belongs to. Written down rather than inferred, and it admits
// gaps: a finding about doubles or the opening hole belongs to no single area, and one that
// maps nowhere simply highlights no tile. Same rule as FOCUS_TAG — a wrong join reads
// exactly like a right one.
const AREA_OF = {
  // scoreTips keys
  'tee-club':'tee', 'greens-lost-at-tee':'tee', 'ob':'tee',
  'approach-dir':'app', 'par-3s':'app', 'par-5s':'app',
  'app-underclub':'app', 'app-range':'app',
  'three-putts':'putt', 'putt-short':'putt', 'putt-lag':'putt', 'putt-tap':'putt',
  // fault + struggle tags
  'off-tee':'tee', 'missing-short':'app', 'approach':'app', 'wedge-distance':'app',
  'up-and-down':'short', 'chipping':'short', 'bunkers':'short',
  'short-putts':'putt', 'pace-calibration':'putt', 'strike-location':'putt',
  'delivery-unverified':'putt', 'start-line-left':'putt', 'early-lift':'putt',
  'stance-creep':'putt',
};
const areaOf = f => !f ? null : (AREA_OF[f.key] || AREA_OF[f.tag] || null);

// Returns the four areas AND the stats they were computed from, so every line on the card
// speaks about the same set of cards. Reading the tiles off the live rounds and the summary
// line off everything would be a quiet lie about what the card is showing.
// WHICH CARDS THE AREA NUMBERS ARE READ OFF. Extracted so Today's four tiles and Coach's
// four areas can never disagree about the same round — they are the same numbers in two
// places, and two front pages quoting different fairway percentages would be worse than
// neither quoting one. The live-only rule and the reasoning behind it live at coachHero().
function areaCards(){
  const all = withHoles();
  const liveCards = all.filter(r => r.live);
  const holesIn = rs => rs.reduce((a, r) => a + r.holes.filter(h => h.s != null).length, 0);
  const liveHoles = holesIn(liveCards), allHoles = holesIn(all);
  const ev = liveHoles >= 18 ? 'live' : 'round';
  return { all, liveCards, liveHoles, allHoles, ev,
    cards: ev === 'live' ? liveCards : all,
    setAside: ev === 'live' ? all.length - liveCards.length : 0 };
}
function gameAreas(rounds){
  const st = scoreStats(rounds);
  const sg = shortGameStats(rounds);
  const pct = (n, d) => d ? Math.round(n / d * 100) : null;
  // topDir() yields an [key, count] entry, and it filters to the real directions — OB is a
  // price, not an aim reading, so it never becomes "your miss goes OB".
  const dirs = m => { const t = topDir(m); return t ? { k:t[0], n:t[1] } : null; };
  const out = {};

  // OFF THE TEE. Fairways, then the two things that price a miss: a tee shot that left no
  // play at all, and one that went out of bounds — two strokes before there is a ball in
  // play. Neither is a direction, which is why they are named rather than folded in.
  const fwMiss = dirs(st.fw.miss), ob = st.fw.miss.OB || 0;
  out.tee = st.fw.n ? {
    v:`${pct(st.fw.hit, st.fw.n)}%`, u:'fairways', raw:`${st.fw.hit}/${st.fw.n}`, n:st.fw.n,
    read:[ fwMiss ? `${fwMiss.n} of ${st.fw.n - st.fw.hit} misses went <b>${esc((MISS_LAB[fwMiss.k] || fwMiss.k).toLowerCase())}</b>` : '',
           st.green.noshot ? `${st.green.noshot} left <b>no play</b> at the green` : '',
           ob ? `${ob} <b>out of bounds</b> — ${ob * 2} strokes` : '' ].filter(Boolean).join('. ') + '.'
  } : null;

  // IRONS. Greens in regulation, and where the misses finish — with the conceded ones held
  // out, because a green the tee shot already took away asks a driving question, not a club
  // one. That split is the whole point of the noshot flag.
  const gMiss = dirs(st.green.miss);
  const playable = Object.entries(st.green.miss).reduce((a, [, v]) => a + v, 0);
  out.app = st.green.n ? {
    v:`${pct(st.green.hit, st.green.n)}%`, u:'greens', raw:`${st.green.hit}/${st.green.n}`, n:st.green.n,
    read:[ gMiss ? `${gMiss.n} of ${playable} playable misses finished <b>${esc((MISS_LAB[gMiss.k] || gMiss.k).toLowerCase())}</b>` : '',
           st.green.noshot ? `${st.green.noshot} charged to the tee` : '' ].filter(Boolean).join('. ') + '.'
  } : null;

  // SHORT GAME. Up and down off every missed green — including the ones the tee shot ruined,
  // because you scramble from where the ball is, not from where you meant to be.
  out.short = sg.chances ? {
    v:`${sg.saved}/${sg.chances}`, u:'up & down', raw:`${pct(sg.saved, sg.chances)}%`, n:sg.chances,
    read:`${sg.chances} chance${sg.chances === 1 ? '' : 's'} to save a hole, ${sg.saved ? `<b>${sg.saved}</b> taken` : '<b>none</b> taken'}.`
  } : null;

  // PUTTING. Putts a hole, always — it needs nothing but the putt count, it exists from the
  // first hole he logs, and it moves with every one after. It led with the share of lags
  // finishing inside three feet until Sep 8 2026, which came out 15 of 15 on his first two
  // live rounds because twelve of those second putts were CONCEDED; see `puttMadeRows()`
  // for why a rate that can only land near 100% was replaced rather than reweighted.
  const P = st.putts;
  out.putt = P.holes ? {
    v:(P.total / P.holes).toFixed(2), u:`putts a hole · ${P.total}`, raw:'', n:P.holes,
    read:`${P.one} one-putt${P.one === 1 ? '' : 's'}, ${P.two} two-putt${P.two === 1 ? '' : 's'} and ${
      P.three} three-putt${P.three === 1 ? '' : 's'} over ${P.holes} holes${
      P.zero ? `, plus ${P.zero} you chipped in` : ''}.${
      // Putt COUNTS come off every card; how a hole ENDED — holed at a distance, or given —
      // only off the holes where he tapped one of those chips. Where that is the smaller
      // number, say so, because the Given share and the made distances are computed over it
      // and a reader is entitled to know they are not over all of it.
      (() => { const k = P.distN + P.gim + P.lagIn;
        return k && k < P.holes ? ` ${k} of those holes recorded how the hole ended — the makes and the given share are off those.` : ''; })()}`
  } : null;

  return { areas:out, st, sg };
}

// ----- LAB (Dec 18 2026): the stroke book — where the strokes over par were spent -----
// Not strokes gained: there is no outside baseline on file, so PAR is the yardstick and the
// useful comparison is one of his rounds against his others (Jack's own rule for bringing a
// comparison back). It reads fields the card already carries and counts nothing new.
// Two halves are exact arithmetic: par allows two putts and (par - 2) strokes to reach the
// green, so `putt` = putts - 2 and the rest of the hole's over-par was spent getting there.
// The split of that rest between tee, approach and short game is a RULE, stated on the card:
// OB off the tee 2, a tee shot that left no play 1, OB at the green 2, a green missed from a
// playable spot 1 to the approach, anything further to the short game. The four always add
// up to score minus par. A hole with no putt count is left out, never treated as zero.
function holeBook(h){
  if(!h || h.s == null || h.par == null || h.putts == null) return null;
  const s = +h.s, par = +h.par, pu = +h.putts;
  if(![s, par, pu].every(Number.isFinite)) return null;
  const b = { tee:0, app:0, short:0, putt:pu - 2 };
  let rem = (s - par) - b.putt;
  if(rem <= 0){ b.app = rem; return b; }
  const take = (k, n) => { const x = Math.min(n, rem); b[k] += x; rem -= x; };
  const dead = par > 3 && !!h.noshot;
  if(par > 3 && h.fmiss === 'OB') take('tee', 2);
  if(dead) take('tee', 1);
  if(h.gmiss === 'OB') take('app', 2);
  if(rem > 0 && !dead) take('app', 1);
  if(rem > 0) take('short', rem);
  return b;
}
function strokeBook(rounds){
  const zero = () => ({ tee:0, app:0, short:0, putt:0 });
  const per = (rounds || []).map(r => {
    const t = zero(); let holes = 0;
    (Array.isArray(r.holes) ? r.holes : []).forEach(h => { const b = holeBook(h); if(!b) return;
      holes++; AREAS.forEach(k => { t[k] += b[k]; }); });
    return { r, holes, t };
  }).filter(x => x.holes);
  const tot = zero(); let holes = 0;
  per.forEach(x => { holes += x.holes; AREAS.forEach(k => { tot[k] += x.t[k]; }); });
  const per18 = zero(); if(holes) AREAS.forEach(k => { per18[k] = tot[k] / holes * 18; });
  const max = Math.max(...AREAS.map(k => tot[k]));
  const tops = AREAS.filter(k => tot[k] === max);
  return { per, holes, tot, per18, over:AREAS.reduce((a, k) => a + tot[k], 0),
    top: holes && max > 0 && tops.length === 1 ? tops[0] : null };
}
// One round against the others, per 18 holes. Needs two other rounds and 18 other holes.
function bookVsUsual(x, per){
  const o = per.filter(y => y !== x);
  const oh = o.reduce((a, y) => a + y.holes, 0);
  if(!x || o.length < 2 || oh < 18 || x.holes < 9) return null;
  const d = {}; AREAS.forEach(k => { d[k] = x.t[k] / x.holes * 18 - o.reduce((a, y) => a + y.t[k], 0) / oh * 18; });
  const srt = AREAS.slice().sort((a, b) => d[b] - d[a]);
  return { d, n:o.length, worse: d[srt[0]] >= 1 ? srt[0] : null, better: d[srt[3]] <= -1 ? srt[3] : null };
}
const BOOK_LAB = { tee:'Off the tee', app:'Into the green', short:'Short game', putt:'On the green' };
// The drill that trains each area. Strokes lost on the green are three-putts by arithmetic.
const BOOK_TAG = { tee:'off-tee', app:'approach', short:'up-and-down', putt:'three-putts' };
const bookNum = v => { const a = Math.abs(v), t = a >= 9.95 ? a.toFixed(0) : a.toFixed(1);
  return (+t === 0 ? '' : v > 0 ? '+' : '\u2212') + t; };
function bookRows(vals, top){
  const max = Math.max(1, ...AREAS.map(k => Math.abs(vals[k])));
  return `<div class="sbk">${AREAS.map(k => { const v = vals[k];
    return `<div class="sbr${k === top ? ' top' : ''}${v < 0 ? ' gain' : ''}" data-area="${k}">
      <span class="sbl">${esc(BOOK_LAB[k])}</span>
      <span class="sbb"><i style="width:${Math.round(Math.abs(v) / max * 100)}%"></i></span>
      <b class="sbv">${bookNum(v)}</b></div>`; }).join('')}</div>`;
}
function bookUsualLine(u, who){
  if(!u) return '';
  const say = (k, more) => `<b>${esc(BOOK_LAB[k].toLowerCase())}</b> cost ${Math.abs(u.d[k]).toFixed(1)} ${more ? 'more' : 'fewer'}`;
  const bits = [u.worse ? say(u.worse, true) : '', u.better ? say(u.better, false) : ''].filter(Boolean);
  return `<p class="sm sbu">${esc(who)} against your other ${u.n} rounds, per 18 holes: ${
    bits.length ? bits.join(', ') + ' than usual.' : 'within a stroke of usual in all four.'}</p>`;
}
const BOOK_HOW = `<details class="more" id="sb-how"><summary>How this is counted</summary>
  <p class="sm">Against <b>par</b>, not against other golfers, so it is not a strokes-gained number.
  Par allows two putts a hole: <b>On the green</b> is your putts minus two, and it is exact. The rest of each
  hole's score over par was spent reaching the green, and is split by rule: out of bounds off the tee 2 and a tee
  shot that left no play 1 (<b>Off the tee</b>); out of bounds at the green 2 and a green missed from a playable
  spot 1 (<b>Into the green</b>); anything more before the ball was on (<b>Short game</b>). A chip that leaves a
  one-putt shows up as a stroke saved on the green, because a card does not record how close the chip finished.
  Holes with no putt count are left out.</p></details>`;
function strokeBookCard(sig){
  const C = areaCards(), B = strokeBook(C.cards);
  if(B.holes < 9) return '';
  const last = B.per.filter(x => x.r.date && x.holes >= 9).sort((a, b) => a.r.date.localeCompare(b.r.date)).pop();
  const u = bookVsUsual(last, B.per);
  const fArea = areaOf(coachFocus(sig));
  return `<div class="card" id="strokebook">
    ${fold('coach-strokes', 'Where the strokes go', `${B.holes} HOLES \u00b7 ${C.ev === 'live' ? 'LIVE' : 'ALL CARDS'}`, `
      <p class="sm"><b>${bookNum(B.over / B.holes * 18)}</b> over par a round, split by where it was spent.</p>
      ${bookRows(B.per18, B.top)}
      ${B.top ? `<p class="sm sbt">Most strokes: <b>${esc(BOOK_LAB[B.top].toLowerCase())}</b>, ${bookNum(B.per18[B.top])} a round${
        fArea === B.top ? '. Same area as the focus above' : ''}.</p>${faultDrillRow(BOOK_TAG[B.top])}` : ''}
      ${last ? bookUsualLine(u, `Last round (${fmtDate(last.r.date)})`) : ''}
      ${BOOK_HOW}`)}
  </div>`;
}
function strokeBookRound(r){
  if(!r || r.sim) return '';
  const all = strokeBook(withHoles());
  const x = all.per.find(y => y.r === r);
  if(!x || x.holes < 6) return '';
  const max = Math.max(...AREAS.map(k => x.t[k]));
  const tops = AREAS.filter(k => x.t[k] === max);
  const over = AREAS.reduce((a, k) => a + x.t[k], 0);
  return `<div class="card" id="roundbook">
    <p class="sm"><b>Where this round's strokes went</b> \u00b7 ${bookNum(over)} to par over ${x.holes} holes</p>
    ${bookRows(x.t, max > 0 && tops.length === 1 ? tops[0] : null)}
    ${bookUsualLine(bookVsUsual(x, all.per), 'This round')}
    ${BOOK_HOW.replace('id="sb-how"', 'id="sb-how-r"')}
  </div>`;
}

// ----- The top of Coach: where the game is, and the one thing to work on -----
// Jack's instruction (Aug 24 2026): the only thing above the drills and the library is a
// high-level read of where he is and what to focus on right now. So this is deliberately
// ONE focus, not a ranked list — the ranked list still exists further down and is where
// the other findings live. Three parts, in the order a coach would say them: what the
// record currently says, what that makes the priority, and what to go and do about it.
//
// Everything here is derived from what is already computed. No new claim is invented at
// the top of the page: the focus is the highest-ranked signal `coachSignals()` produced,
// carrying its own evidence badge, so the strongest evidence still leads and the card
// cannot quietly outrank the page below it.
// A finding computed from scorecards and a drill that trains it are two vocabularies, so
// the join has to be written down rather than guessed. Only entries where the drill really
// does train the thing the finding names belong here — a wrong join reads exactly like a
// right one, which is why the fallback below claims nothing at all rather than pointing at
// the nearest tag. A finding with no entry is fine and common: "your opening hole runs
// +1.4" is a routine problem, and the plan it links to is the right answer, not a drill.
const FOCUS_TAG = {
  'approach-dir':'missing-short',  // the short-miss finding IS the missing-short fault
  'three-putts':'three-putts', 'putt-lag':'pace-calibration', 'putt-short':'short-putts',
  'putt-tap':'short-putts', 'tee-club':'off-tee', 'greens-lost-at-tee':'off-tee',
  'ob':'off-tee', 'par-5s':'wedge-distance', 'worst-hole':'mental',
  'app-underclub':'missing-short',   // LAB: a club short of the yardage IS the short-miss fault, stated per shot
};
const focusTag = f => f ? (f.tag || FOCUS_TAG[f.key] || null) : null;
function coachFocus(sig){
  // Warnings first, then whatever leads. `coachSignals()` has already sorted by severity
  // and then by evidence, so the first of each band is the right pick without re-sorting.
  return sig.find(t => t.sev === 'warn') || sig.find(t => t.sev === 'mid') || sig[0] || null;
}
// What the read is standing on, said plainly and with dates. "Based on the recent info we
// have" is only meaningful if the page says WHICH info and HOW recent — a focus built on a
// card from three weeks ago is a different thing from one built on Saturday's round.
function coachSince(){
  const bits = [];
  const rs = realRounds().filter(r => r.date).slice().sort((a,b) => a.date.localeCompare(b.date));
  const lr = rs[rs.length - 1];
  if(lr) bits.push(`your last round${lr.course ? ` at ${lr.course}` : ''} on ${fmtDate(lr.date)}${lr.live ? ' (logged live)' : ''}`);
  const ss = S.sessions.filter(x => x.date).slice().sort((a,b) => a.date.localeCompare(b.date));
  const ls = ss[ss.length - 1];
  if(ls) bits.push(`film from ${fmtDate(ls.date)}`);
  const week = (S.drillLog || []).filter(r => daysSince(r.date) <= 6);
  if(week.length) bits.push(`${week.length} drill${week.length === 1 ? '' : 's'} logged this week`);
  return bits;
}
function coachHero(sig, dr){
  // LIVE FIRST (standing instruction, Aug 19 2026), and the way scoreTips() already does it:
  // once the live cards can carry the read on their own, they carry it ALONE and the older
  // cards stand down. A round's worth of live holes is the bar.
  //
  // Note this deliberately does NOT use evOf()'s second clause — at-least-half-the-sample.
  // That rule exists to stop a number computed from MIXED cards wearing a badge saying he
  // logged it live, which would be laundering. Computing from the live cards only removes
  // the mixture, so the badge is earned by construction rather than by a threshold. The
  // header says how many older cards were set aside, so nothing disappears quietly.
  const C = areaCards();
  const { all, liveHoles, allHoles, ev, cards, setAside } = C;
  const { areas: A, st: stC } = gameAreas(cards);
  const f = coachFocus(sig), fArea = areaOf(f);
  const since = coachSince();
  const up = coursePlans().up[0];
  // The focus is a fault → say exactly what trains it, which is the same row the labs use.
  // Anything else → the bench, claiming nothing about a match it cannot vouch for.
  const ft = focusTag(f);
  const work = ft ? faultDrillRow(ft)
    : `<div class="linkrow" data-action="go" data-view="drills">
         <span class="sm"><b>${dr.ready} drills on the bench</b> — nothing on the shelf trains this one
           directly; it is a decision, not a stroke.</span><span class="arr">→</span></div>`;
  // What this was read off, with dates on it. The only tile that gets a coloured top is the
  // one the focus belongs to — with no benchmark to measure against, a red tile would be an
  // invented verdict, whereas "this is the one we are working on" is a fact about the page.
  const tile = k => {
    const a = A[k], on = fArea === k;
    return `<div class="area${on ? ' focus' : ''}">
      <div class="l">${esc(AREA_LAB[k])}${on ? ' · focus' : ''}</div>
      ${a ? `<div class="v">${esc(a.v)}</div><div class="u">${esc(a.u)}${a.raw ? ` · ${esc(a.raw)}` : ''}</div>
             <div class="rd">${a.read}</div>`
          : `<div class="v faint">—</div><div class="u">not logged yet</div>
             <div class="rd">Log a live round and this fills itself in.</div>`}
    </div>`;
  };
  const counted = AREAS.filter(k => A[k]);
  const thin = counted.length && Math.min(...counted.map(k => A[k].n)) < 36;
  const rounds = cards.length;
  // The read, at the size of a thing somebody said to you. It states nothing the page below
  // doesn't — it is the same sentence the card always carried, set in the display voice,
  // with the three standing facts about the player under it. The profile is the only thing
  // here that isn't computed, and every one of its three is on `S.profile`.
  const read = allHoles
    ? `${ev === 'live'
        ? `${rounds} live round${rounds === 1 ? '' : 's'} — ${liveHoles} holes you logged standing on them`
        : `${rounds} card${rounds === 1 ? '' : 's'} on record — ${allHoles} holes`}${
      stC.holes ? `, running ${(stC.over / stC.holes).toFixed(2)} a hole over par` : ''}.`
    : 'Nothing measured yet. Everything on this page is built from your own numbers, so it stays blank until there are some.';
  const facts = [[S.profile.handicap, 'Handicap'], [S.profile.stroke, 'Stroke · confirmed'],
    [S.profile.miss, 'Signature miss']].filter(x => x[0] != null && x[0] !== '');
  return `
  <div class="card readcard">
    ${fold('coach-read', 'Where the game is', allHoles ? EV_LAB[ev].toUpperCase() : '', `
      <p class="readh">${esc(read)}</p>
      ${setAside ? `<p class="reads">${setAside} older card${setAside === 1 ? '' : 's'} set aside — this is your live rounds only.</p>` : ''}
      ${since.length ? `<p class="reads">Read off ${esc(since.join(' · '))}.</p>` : ''}
      <div class="readst">${facts.map(([v, k]) =>
        `<div><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>`, true, 'oncard')}
  </div>

  <div class="card">
    ${allHoles ? `
      <div class="areagrid">${AREAS.map(tile).join('')}</div>
      ${thin ? `<p class="sm faint">Thin sample — some of these rest on fewer than 36 recorded
        holes, which is a flag rather than a rate. They redraw off every live round you log.</p>` : ''}`
      : `<p class="sm">Log a live round and these four fill themselves in.</p>`}
    ${f ? `<div class="tipcard ${f.sev === 'good' ? 'green' : ''}${rail(f.ev)}" style="margin-top:12px">
      <div class="src">Focus right now · ${esc(f.src)}${evTag(f.ev)}</div>
      <h4>${f.h}</h4>${expandable(f.b)}
      ${work}
    </div>
    ${sig.length > 1 ? `<p class="sm faint">${sig.length - 1} other finding${sig.length === 2 ? '' : 's'} on the board, ranked further down this page.</p>` : ''}` : ''}
    ${up ? `<div class="linkrow" data-action="open-briefing" data-id="${esc(up.id)}">
      <span class="sm"><b>Next up: ${esc(up.course || 'your round')}</b> · ${fmtDate(up.date)} — the plan is written</span><span class="arr">→</span></div>` : ''}
  </div>`;
}

function pingHybridReference(f){
  const settings=[['O',0,'Neutral'],['Small +',1,'Neutral'],['Large +',1.5,'Neutral'],['Small −',-1,'Neutral'],['Large −',-1.5,'Neutral'],['F',0,'Flat'],['F−',-1,'Flat'],['F+',1,'Flat']];
  const base=Number(f.baseLoft);
  return `<details class="sect"><summary>G440 hybrid adjustment chart · ${base}° base loft</summary><p class="sm">Eight adapter settings, transcribed from Jack’s supplied chart October 1, 2026. Current adapter setting has not been confirmed.</p><div style="overflow-x:auto"><table style="width:100%"><thead><tr><th scope="col">Setting</th><th scope="col">Loft change</th><th scope="col">Playing loft</th><th scope="col">Lie</th></tr></thead><tbody>${settings.map(([code,delta,lie])=>`<tr><th scope="row">${code}</th><td>${delta>0?'+':''}${delta}°</td><td>${base+delta}°</td><td>${lie}</td></tr>`).join('')}</tbody></table></div><p class="sm">Small and large symbols distinguish the 1° and 1.5° settings. O is standard; F keeps standard loft with a flat lie.</p></details>`;
}

function futureFitReference(f){
  const line=(code,loft,lie)=>`${esc(code)} · ${Number(f.baseLoft)+Number(loft)}° effective · ${Number(lie)<0?Math.abs(Number(lie))+'° flat':Number(lie)+'° upright'}`;
  return `<details class="sect"><summary>3W adjustment chart · ${esc(f.current)}</summary><p class="sm">Reported setting: ${line(f.current,f.loft,f.lie)}. Reported ${esc(f.reported)}.</p>${f.target?`<p class="sm">Proposed test, not current: ${line(f.target.code,f.target.loft,f.target.lie)}. ${esc(f.target.purpose)}</p>`:''}<a href="./futurefit33-rh.jpg" target="_blank" rel="noopener"><img src="./futurefit33-rh.jpg" alt="Official Cobra FutureFit33 right-handed adjustment chart" style="width:100%;height:auto"></a></details>`;
}
function generateSimPracticePlan(){
  const api=window.CaddieBayTakeaways;
  const dates=[...new Set((S.bays||[]).filter(b=>BAY_DISC(b)==='swing'&&b.date).map(b=>b.date))].sort().reverse();
  const dayCards=[];
  if(api)for(const date of dates){const candidate=bayDayData((S.bays||[]).find(b=>b.date===date&&BAY_DISC(b)==='swing'));
    const found=api.build(candidate);if(found.length)dayCards.push({day:candidate,cards:found});}
  const day=dayCards[0]?.day||null;
  const cards=(dayCards[0]?.cards||[]).filter(c=>!c.secondary).map(c=>({...c,
    earlier:dayCards.slice(1).filter(d=>d.cards.some(x=>x.kind===c.kind&&x.blocks[0].canon===c.blocks[0].canon)).map(d=>d.day.date)}))
    .sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  const selected=[],clubs=new Set();
  for(const c of cards){const club=c.blocks[0].canon;if(clubs.has(club))continue;clubs.add(club);selected.push(c);if(selected.length===3)break;}
  const blocks=[{title:'Warm up and confirm the setup',minutes:5,shots:8,
    why:'Preparation, not a diagnosis from your data.',meaning:'Consistent balls, lie and monitor settings make the next test easier to compare.',
    task:'At Golf Lounge 18 Stamford, ask for TrackMan range / Shot Analysis. Hit 8 comfortable wedge and mid-iron shots from the bay mat. Confirm target alignment, supplied balls, normalization and spin setup with staff. Note your current club settings; do not assume older shots used today’s setting. Use only balls and equipment the venue permits.',
    target:'Finish comfortable and record the setup before scoring the tests.'}];
  for(const c of selected)blocks.push({kind:c.kind,insight:{...c.practice,heading:c.title,evidence:c.evidence+' '+c.meaning,test:c.action},title:c.title,minutes:10,shots:10,why:c.evidence,meaning:c.meaning,task:simBayTask(c),
    target:'Record all 10 attempts and the result requested above. Compare with this dated baseline; no promised distance gain.',sourceIndex:c.blocks[0].index,sourceClub:c.blocks[0].club,
    targetYds:c.targetYds??c.blocks[0].target,earlier:c.earlier,baseline:{shots:c.blocks[0].shots.length,
      carryHits:c.blocks[0].carryHits?.length??null,totalHits:c.blocks[0].totalHits?.length??null,
      smash:c.rows.find(r=>r.label==='Smash factor')?.values||null,
      ftp:c.rows.find(r=>r.label==='Face–path')?.values||null}});
  if(!selected.length)blocks.push({title:'Build a reliable baseline',minutes:20,shots:20,why:'No usable shot-level bay day has enough readings for a personal priority yet.',
    meaning:'Summary averages cannot show your shot-to-shot variation.',task:'Use TrackMan range / Shot Analysis from the bay mat. Hit 10 shots with your 7i and 10 with your 5W at one screen target per club. Capture carry, total, face, path and smash readings when available.',target:'Save the shot table, including misses. Missing-distance rows and clear mishits will be excluded from analysis, not silently counted as good attempts.'});
  const lastSim=(S.rounds||[]).filter(r=>r.sim&&Array.isArray(r.holes)&&r.holes.some(h=>Number.isFinite(h.s)&&Number.isFinite(h.par))).sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
  const scored=lastSim?.holes.filter(h=>Number.isFinite(h.s)&&Number.isFinite(h.par))||[];
  const doubles=scored.filter(h=>h.s-h.par>=2).length;
  blocks.push({title:'Take it onto the simulated course',minutes:10,shots:9,why:scored.length?`Last scored simulator round (${lastSim.date||'date unrecorded'}): ${doubles} double-or-worse holes out of ${scored.length} scored. This does not identify a club or swing cause.`:'Transfer test: can you repeat the practice result when the target changes?',
    meaning:'A predictable landing result matters more than a finish rescued by roll. This is a practice score, not your handicap.',
    task:'In TrackMan Target Practice, change the screen target between 9 approach attempts, rotating the clubs you just practised. If that mode is unavailable, stay in range / Shot Analysis and change the target distance there. If staff confirm Performance Center is enabled, its randomized approach targets are an optional substitute. Choose the landing area first. Use the mat, one ball and your full routine; count every attempt, including mishits. No physical bunker, rough, putting green or special training aids required.',
    target:'Record safe landing-area hits out of 9, plus short / long / left / right misses. Use this first score as the baseline to beat next time.'});
  return {version:1,generated:new Date().toISOString(),date:day?.date||null,usable:day?.usable||0,missing:day?.missing||0,held:day?.held||0,
    venue:'Golf Lounge 18 Stamford · TrackMan bay',minutes:blocks.reduce((n,b)=>n+b.minutes,0),shots:blocks.reduce((n,b)=>n+b.shots,0),blocks,done:[]};
}
function simBayTask(c){
  if(c.practice)return 'TrackMan range / Shot Analysis: '+c.action+' Save every attempt and keep missing readings blank.';
  const club=c.blocks[0].club;
  const tasks={
    'Face & path':`Hit 10 ${club} shots toward one on-screen target. Use the displayed start line and curve, not a physical gate. Record face angle, club path and face-to-path when readable. Count how often your intended start and curve repeat; compare their ranges with the dated source.`,
    'Strike efficiency':`Hit 10 ${club} shots at repeatable effort. Display ball speed, club speed and smash factor. Compare the smash range with the source; do not chase maximum speed. Impact-location tracking is optional only if the bay actually supports it; no spray or tape required.`,
    'Flight window':`Hit 10 ${club} shots from the same mat position. Display launch angle, carry and attack angle if available. Compare launch spread and carry with the source; keep the setup steady before testing one change.`,
    'Spin consistency':`Ask staff whether the displayed spin is measured or estimated. Hit 10 ${club} shots with the same permitted ball type and mat lie. Record spin, launch and carry; compare the spread with the source without treating rpm alone as a target.`
  };
  return 'TrackMan range / Shot Analysis: '+(tasks[c.kind]||c.action)+' Keep missing tiles blank. If a required metric is unavailable, score carry within ±10 yd of your chosen target instead and label it a carry test.';
}
function simPracticePlanCardLegacy(){
  const p=S.simPracticePlan,valid=p?.version===1&&Array.isArray(p.blocks),done=valid&&Array.isArray(p.done)?p.done:[];
  const quick=b=>{
    if(b.title.startsWith('Warm up'))return ['8 easy shots from the bay mat.','Get comfortable; no score yet.'];
    if(b.title.includes('simulated course'))return ['9 approach shots in TrackMan Target Practice; change the on-screen target.','Log safe landing-area hits out of 9 and each miss direction.'];
    if(b.title.includes('reliable baseline'))return ['10 shots each with 7i and 5W in TrackMan Shot Analysis.','Save the readings; this becomes your first baseline.'];
    const club=esc(b.sourceClub||'practice club');
    const map={
      'Landing vs finish':[`${club} · 10 shots at the recorded target.`,`Count carry hits out of 10; baseline: ${b.why.match(/\d+\/\d+ finish hits, \d+\/\d+ carry hits/)?.[0]||'see source data'}.`],
      'Face & path':[`${club} · 10 shots at one screen target.`,`Record face, path and face-to-path; count repeatable start/curve.`],
      'Strike efficiency':[`${club} · 10 shots at repeatable effort.`,`Record smash factor; compare its range with the baseline.`],
      'Flight window':[`${club} · 10 shots from the same mat position.`,`Record launch and carry; compare their spread with baseline.`],
      'Spin consistency':[`${club} · 10 shots; confirm if spin is measured or estimated.`,`Record spin, launch and carry; compare the ranges.`],
      'Carry control':[`${club} · 10 shots into a chosen on-screen landing window.`,`Count carries within ±10 yd of the window.`]
    };
    return map[b.kind]||[`${club} · 10 shots at one screen target.`,`Record the displayed result and compare it with baseline.`];
  };
  return `<section class="card sim-practice" aria-label="Sim practice planner"><h2>Your next sim session</h2><p class="sm" style="font:15px/1.45 var(--sans)">A simple session built from your bay data. Same club = one combined baseline.</p><button class="btn" data-action="build-sim-practice">${valid?'Rebuild my plan':'Build my sim practice plan'}</button>${valid?`<p class="sm" style="font:14px/1.45 var(--sans)"><b>${p.minutes} min · ${p.shots} shots</b> · ${done.length}/${p.blocks.length} complete · baseline ${esc(p.date||'collection plan')}</p><details><summary>How this plan was built</summary><p class="sm" style="font:14px/1.45 var(--sans)">${p.date?`${p.usable} usable shots; ${p.missing} dash-only rows and ${p.held} clear mishits excluded. This is the latest day with enough data.`:'Not enough shot data yet; first session builds a baseline.'} Rebuilding replaces this checklist with a fresh plan. No stored shots or carry numbers are changed.</p></details><div id="sim-practice-blocks" tabindex="-1">${p.blocks.map((b,i)=>{const [action,result]=quick(b);return `<article class="sim-practice-block" style="border-top:1px solid var(--line);padding:12px 0;font:15px/1.45 var(--sans)"><div class="sm faint" style="font:12px/1.3 var(--sans)">STEP ${i+1} · ${b.minutes} MIN · ${b.shots} SHOTS</div><h3 style="font:700 20px/1.25 var(--sans);margin:5px 0">${esc(b.title)}</h3><p style="margin:5px 0"><b>Do:</b> ${action}</p><p style="margin:5px 0"><b>Track:</b> ${result}</p><details><summary>Why this · instructions</summary><p class="sm" style="font:14px/1.45 var(--sans)">${esc(b.why)} ${esc(b.meaning)}</p><p class="sm" style="font:14px/1.45 var(--sans)">${esc(b.task)} ${esc(b.target)}</p></details><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${Number.isInteger(b.sourceIndex)?`<button class="btn" data-action="bay-takeaway-source" data-i="${b.sourceIndex}" data-club="${esc(b.sourceClub)}">See baseline</button>`:''}<button class="btn" data-action="toggle-sim-practice" data-i="${i}" aria-pressed="${done.includes(i)}">${done.includes(i)?'✓ Done':'Mark done'}</button></div></article>`;}).join('')}</div>`:''}</section>`;
}
function simPracticeKind(b){
  if(b.kind)return b.kind;
  const title=String(b.title||'');
  if(/finish hits.*carry hits/i.test(title))return 'Landing vs finish';
  if(/face.to.path|open to path|closed to path/i.test(title))return 'Face & path';
  if(/smash/i.test(title))return 'Strike efficiency';
  if(/launch/i.test(title))return 'Flight window';
  if(/spin/i.test(title))return 'Spin consistency';
  if(/carry.*(spread|yd)/i.test(title))return 'Carry control';
  return '';
}
function simPracticeFocus(b){
  if(b.insight)return {...b.insight};
  const kind=simPracticeKind(b),club=b.sourceClub||String(b.title||'').split(':')[0],title=String(b.title||'');
  if(title.startsWith('Warm up'))return {heading:'Get loose and set the bay',evidence:'This is a warm-up, not a scored result.',test:'8 easy shots from the mat; confirm target and ball/monitor setup.',track:'Ready to start the three scored tests.'};
  if(title.includes('simulated course'))return {heading:'Take it onto the simulator',evidence:b.why||'This tests whether practice transfers when targets change.',test:'9 approaches at changing on-screen targets; count every attempt.',track:'Safe landing-area hits out of 9.',input:'count',max:9};
  if(title.includes('reliable baseline'))return {heading:'Build a shot-level baseline',evidence:'There are not enough usable shots to choose a personal priority.',test:'10 shots each with 7i and 5W in Shot Analysis.',track:'Save the shot table; record misses too.'};
  const target=b.targetYds??Number(b.why?.match(/target (\d+) yd/i)?.[1]);
  const hits=b.baseline?.carryHits!=null?b.baseline.carryHits:Number(title.match(/(\d+)\/\d+ carry hits/i)?.[1]);
  const n=b.baseline?.shots||Number(title.match(/\d+\/(\d+) carry hits/i)?.[1]);
  const finished=b.baseline?.totalHits!=null?b.baseline.totalHits:Number(title.match(/(\d+)\/\d+ finish hits/i)?.[1]);
  if(kind==='Landing vs finish')return {heading:`${club} · Practise the landing`,evidence:Number.isFinite(hits)&&Number.isFinite(n)&&Number.isFinite(finished)?`${hits}/${n} landed in the target zone; ${finished}/${n} finished there after roll. The finish can hide a short landing.`:title,
    test:`Hit 10 ${club} shots at the ${Number.isFinite(target)?target+' yd':'recorded'} on-screen target. Score where each ball lands, not where it rolls.`,track:'Carry-zone landings out of 10.',input:'count',max:10,baseline:Number.isFinite(hits)&&Number.isFinite(n)?`${hits}/${n} before`:''};
  if(kind==='Face & path'){
    const xs=b.baseline?.ftp,open=xs?.filter(x=>x>.05).length,nPairs=xs?.length;
    const match=title.match(/open to path on (\d+)\/(\d+)/i);
    const face=b.why?.match(/face-to-path ([+−-]?\d+(?:\.\d+)?)°/i)?.[1];
    return {heading:`${club} · Repeat your start line`,evidence:`${open??match?.[1]??'Some'} of ${nPairs??match?.[2]??'the'} paired shots had the face open to the club path${face?` (average ${face}°)`:''}. This describes face versus path, not the number of bad shots.`,
      test:`Hit 10 ${club} shots at one on-screen target with one intended start and curve. Display face, path and face-to-path.`,track:'Count shots that repeat your intended start and curve; do not chase zero face-to-path.',input:'count',max:10};
  }
  if(kind==='Strike efficiency'){
    const xs=b.baseline?.smash,lo=xs?.length?Math.min(...xs):Number(title.match(/smash (\d+\.\d+)/i)?.[1]),hi=xs?.length?Math.max(...xs):Number(title.match(/smash \d+\.\d+[–-](\d+\.\d+)/i)?.[1]);
    return {heading:`${club} · Make contact repeatable`,evidence:Number.isFinite(lo)&&Number.isFinite(hi)?`Smash factor ranged ${lo.toFixed(2)}–${hi.toFixed(2)}. That is ball speed divided by club speed; the spread shows variable speed transfer, not where the face was struck.`:title,
      test:`Hit 10 ${club} shots at steady effort. Display club speed, ball speed and smash.`,track:'Enter your lowest and highest smash readings to compare the range.',input:'range',baseline:Number.isFinite(lo)&&Number.isFinite(hi)?`${(hi-lo).toFixed(2)} prior spread`:''};
  }
  const other={
    'Carry control':[` ${club} · Tighten the landing distance`,'Carry is flight through the air; the reported spread describes front-to-back variation.',`Hit 10 ${club} shots at one on-screen distance.`,`Count carries within ±10 yd of that distance.`,'count'],
    'Flight window':[` ${club} · Repeat your flight window`,'Launch variation can change carry; no ideal launch is established from this data.',`Hit 10 ${club} shots from the same mat position. Display launch and carry.`,`Enter the lowest and highest launch angles; compare the spread.`,'range'],
    'Spin consistency':[` ${club} · Check spin consistency`,'Spin spread affects flight alongside speed and launch; measurement may be estimated.',`Hit 10 ${club} shots with one ball/setup. Display spin and launch.`,`Enter your lowest and highest rpm; compare the spread.`,'range']};
  const item=other[kind];
  return item?{heading:item[0].trim(),evidence:`${b.why||title} ${item[1]}`,test:item[2],track:item[3],input:item[4],max:10}:{heading:title,evidence:b.why||'Record more shot data to refine this focus.',test:b.task||'Hit 10 shots at one on-screen target.',track:b.target||'Record the result.'};
}
function simPracticePlanCard(){
  const p=S.simPracticePlan,valid=p?.version===1&&Array.isArray(p.blocks),done=valid&&Array.isArray(p.done)?p.done:[];
  const renderResult=(b,f)=>{
    const r=b.result;if(!r)return '';
    if(f.input==='range'){
      const diff=Number(r.high)-Number(r.low),base=f.baseline?` · ${f.baseline}`:'';
      return `<p class="sm" style="font:14px/1.45 var(--sans)"><b>Saved:</b> ${esc(r.low)}–${esc(r.high)} · ${Number.isFinite(diff)?diff.toFixed(2):'—'} spread${esc(base)}. Different setups or small samples can change this.</p>`;
    }
    return `<p class="sm" style="font:14px/1.45 var(--sans)"><b>Saved:</b> ${esc(r.count)}/${f.max}${f.baseline?` · ${esc(f.baseline)}`:''}. A single short test is not proof of improvement.</p>`;
  };
  return `<section class="card sim-practice" aria-label="Sim practice planner"><h2>Your next sim session</h2><p class="sm">Your recorded numbers → one TrackMan test → a result you can save.</p><button class="btn" data-action="build-sim-practice">${valid?'Build a new plan':'Build my sim practice plan'}</button>${valid?`<p class="sm"><b>${p.minutes} min · ${p.shots} shots</b> · ${done.length}/${p.blocks.length} steps done · baseline ${esc(p.date||'collection day')}</p><details><summary>Data and exclusions</summary><p class="sm">${p.date?`${p.usable} usable shots; ${p.missing} dash-only rows and ${p.held} clear mishits excluded from analysis.`:'Not enough usable shots; first collect a baseline.'} Scored practice still counts all attempts. Building a new plan archives this one if you recorded work.</p></details><div id="sim-practice-blocks" tabindex="-1">${p.blocks.map((b,i)=>{const f=simPracticeFocus(b),completed=done.includes(i);return `<article class="sim-practice-block" id="sim-practice-${i}" style="border-top:1px solid var(--line);padding:14px 0;font:15px/1.45 var(--sans)"><div class="sm faint" style="font:12px/1.3 var(--sans)">STEP ${i+1} · ${b.minutes} MIN · ${b.shots} SHOTS</div><h3 style="font:700 20px/1.25 var(--sans);margin:5px 0">${esc(f.heading)}</h3><p style="margin:8px 0"><b>Your numbers:</b> ${esc(f.evidence)}${b.earlier?.length?` <span class="sm">Also flagged on ${esc(b.earlier.join(', '))}; setups may differ.</span>`:''}</p><p style="margin:8px 0"><b>Try:</b> ${esc(f.test)}</p><p style="margin:8px 0"><b>Record:</b> ${esc(f.track)}</p>${renderResult(b,f)}${f.input?`<div class="sim-practice-entry" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:9px 0">${f.input==='count'?`<label style="font:14px var(--sans)">Hits out of ${f.max}<br><input data-sim-field="count" type="number" inputmode="numeric" min="0" max="${f.max}" step="1" value="${b.result?.count??''}" style="width:90px"></label>`:`<label style="font:14px var(--sans)">Low<br><input data-sim-field="low" type="number" inputmode="decimal" step="any" value="${b.result?.low??''}" style="width:90px"></label><label style="font:14px var(--sans)">High<br><input data-sim-field="high" type="number" inputmode="decimal" step="any" value="${b.result?.high??''}" style="width:90px"></label>`}<button class="btn" data-action="save-sim-practice" data-i="${i}">Save result</button></div>`:''}<details><summary>Full instructions & limits</summary><p class="sm">${esc(b.task)} ${esc(b.meaning)} ${esc(b.target)}</p></details><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${Number.isInteger(b.sourceIndex)?`<button class="btn" data-action="bay-takeaway-source" data-i="${b.sourceIndex}" data-club="${esc(b.sourceClub)}">See original shots</button>`:''}<button class="btn" data-action="toggle-sim-practice" data-i="${i}" aria-pressed="${completed}">${completed?'✓ Done':'Mark done'}</button></div></article>`;}).join('')}</div><details><summary>Previous saved sessions</summary>${(S.simPracticeHistory||[]).slice(-5).reverse().map(h=>`<p class="sm">${esc(h.date||'Baseline')} · ${(h.blocks||[]).filter(b=>b.result).length} test results · ${(h.done||[]).length} steps completed</p>`).join('')||'<p class="sm">None yet.</p>'}</details>`:''}</section>`;
}
function coach(){
  const st = scoreStats();
  const sig = coachSignals();
  const picks = pickedLessons();
  const counts = shelfCounts();
  const streak = weekStreak();
  const dl = drillList().filter(d => !d.missing.length);
  const dr = { ready: dl.length, home: dl.filter(d => d.where === 'home').length,
               forYou: dl.filter(d => d.why && d.due).length,
               week: (S.drillLog || []).filter(r => daysSince(r.date) <= 6).length };
  const open = S.actions.filter(a => !a.done);
  const others = sig.filter(t => t !== coachFocus(sig));
  // The generated sim session is a Coach action; standing lab plans stay in their labs.
  // Coach owns LESSONS, DRILLS and the to-do list; a standing plan
  // belongs to its lab, and a course plan to Round Prep. Listing every standing plan here
  // as well put each one in two places and flattened the discipline split that the labs
  // exist to make — a course prep and a putting routine sat in one undifferentiated column.
  // The tips below still deep-link to a specific plan, which is the useful version: a
  // pointer earned by context rather than a second copy of the shelf.
  const linkFor = l => !l ? '' :
    `<div class="linkrow" data-action="${l.a}"${l.id ? ` data-id="${esc(l.id)}"` : ''}${l.view ? ` data-view="${l.view}"` : ''}>
       <span class="sm"><b>${esc(l.lab)}</b></span><span class="arr">→</span></div>`;
  // ORDER (Jack's instruction, Aug 24 2026): one high-level read of where he is and what
  // to focus on, then the two things he actually came here to open — the bench and the
  // library. Everything else is detail and sits below them. Before this, the drills were
  // the sixth block on the page and the library the last, under a to-do list and a link to
  // Scores: the two pages Coach exists to reach were the two furthest from the top.
  return `
  ${coachHero(sig, dr)}
  ${strokeBookCard(sig)}
  ${simPracticePlanCard()}

  <div class="card">
    ${fold('coach-drills', 'Drill bench',
      `${dr.ready} READY${dr.forYou ? ` · ${dr.forYou} FOR YOU` : ''}`, `
      <div class="linkrow" data-action="go" data-view="drills">
        <span><b>Open the drill bench</b><br><span class="sm">${dr.ready} drills you have the kit for${dr.home ? ` · ${dr.home} at home` : ''}${dr.forYou ? ` · <b>${dr.forYou} matched to your game</b>` : ''}</span></span><span class="arr">→</span></div>
      ${dr.week ? `<p class="sm">${dr.week} logged in the last seven days.</p>` : ''}
      <p class="sm faint">Every lesson's drill in one list, filtered by the kit in the house and where you're standing. Drills live here and nowhere else.</p>`)}
  </div>

  <div class="card">
    ${fold('coach-library', 'The library',
      `${Object.values(counts).reduce((a, c) => a + c.n, 0)} LESSONS`, `
      <div class="shelf-grid">
        ${Object.entries(counts).map(([name,c]) => `
          <div class="shelf" data-action="open-shelf" data-shelf="${esc(name)}">
            <div class="nm">${esc(name)}</div>
            <div class="ct">${c.n} lessons</div>
            ${c.forYou ? `<span class="new">${c.forYou} FOR YOU</span>` : ''}
          </div>`).join('')}
      </div>`)}
  </div>

  <h2>Keep the streak</h2>
  <div class="card">
    ${picks.length ? picks.map(tipHTML).join('') : '<p class="sm">Lessons matched to your struggles appear here as you log rounds.</p>'}
    <button class="btn" data-action="drill-done">Mark today's work done · keep streak</button>
    <div class="streak">${streak.map(d=>`<div class="day ${d.hit?'hit':''}">${d.lab}</div>`).join('')}</div>
  </div>

  ${others.length ? `<h2>Everything else on the board · ranked</h2>
  <div class="card">
    ${others.slice(0,6).map(t => `<div class="tipcard ${t.sev === 'good' ? 'green' : ''}">
      <div class="src">${esc(t.src)}${evTag(t.ev)}</div><h4>${t.h}</h4>${expandable(t.b)}
      ${linkFor(t.link)}</div>`).join('')}
    <p class="sm faint">The focus at the top of this page is left out of this list rather than repeated. Ranked by how good the evidence is: rounds you logged hole by hole lead, then what you've measured, then the GHIN summaries — those are somebody else's arithmetic over a season, so they speak last. Within that, the warnings come first.</p>
  </div>` : ''}

  <h2>Next actions${open.length ? ` · ${open.length}` : ''}</h2>
  <div class="card actcard">
    ${actionBoard(open)}
    ${S.actions.some(a => a.done) ? `<details class="more" id="act-done">
      <summary>${S.actions.filter(a => a.done).length} done</summary>
      ${actionList(S.actions.filter(a => a.done))}
    </details>` : ''}
    <div class="formrow" style="margin-top:10px">
      <input id="newAction" placeholder="Add an action item…">
      <button class="btn ghost" data-action="add-action">Add</button>
    </div>
  </div>

  <div class="card flat"><div class="linkrow" data-action="go" data-view="rounds" data-seg="cards">
    <span><b>Score history &amp; analytics</b><br><span class="sm">${S.rounds.length ? `${S.rounds.length} rounds · scoring mix, par splits, worst holes` : 'Log a round — the coaching above is built from them'} · logging lives there</span></span><span class="arr">→</span></div></div>`;
}

function shelf(name){
  const tags = struggles();
  const items = lessons().filter(l => l.shelf === name);
  return `
  <button class="backlink" data-action="go" data-view="coach">← Coach</button>
  <h2>${esc(name)}</h2>
  ${items.map(l => {
    const forYou = l.tags.some(t=>tags.has(t)) && !S.lessonsRead.includes(l.id);
    const read = S.lessonsRead.includes(l.id);
    return `<div class="card" data-action="open-lesson" data-id="${l.id}" style="cursor:pointer">
      <h3>${esc(l.title)}</h3>
      <p class="sm faint">${l.min} min ${forYou?'· <span class="warn">FOR YOU</span>':''} ${read?'· read ✓':''}</p>
    </div>`; }).join('')}`;
}

function lesson(id){
  const l = lessons().find(x=>x.id===id);
  if(!l) return coach();
  if(!S.lessonsRead.includes(id)){ S.lessonsRead.push(id); save(); }
  return `
  <button class="backlink" data-action="open-shelf" data-shelf="${esc(l.shelf)}">← ${esc(l.shelf)}</button>
  <div class="card">
    <h2>${esc(l.shelf)} · ${l.min} min</h2>
    <h3 style="font-size:19px">${esc(l.title)}</h3>
    <p class="lesson-body">${esc(l.body)}</p>
    ${l.drill ? `<div class="lesson-drill"><b>Drill</b>${drillBody(l)}</div>` : ''}
    <div style="margin-top:12px"><button class="btn" data-action="drill-done">Did the work · keep streak</button></div>
  </div>`;
}

// One drill's practice record, and the form that adds to it. The result box is optional on
// purpose: logging that the work happened is worth something on its own, and a required
// number would just teach him to skip the button on a night he didn't count. The trend line
// only appears once there are three numbers to draw, because two points are a line through
// anything. Input font-size is left to the stylesheet — see the 16px rule; a smaller one
// here zooms the whole page on iOS and never zooms back.
function runRecord(d){
  const nums = d.runs.map(r => drillNum(r.v)).filter(v => v != null);
  const hist = d.runs.slice(-6).reverse();
  return `<div class="drun">
    <p class="sm">${d.last
      ? `<b>Last run ${fmtDate(d.last.date)}</b>${d.since === 0 ? ' · today' : d.since === 1 ? ' · yesterday' : ` · ${d.since} days ago`}${
          d.last.v ? ` · scored <b>${esc(d.last.v)}</b>` : ''}${d.runs.length > 1 ? ` · ${d.runs.length} runs on record` : ''}`
      : '<b>Never run.</b> Nothing on record for this one yet.'}</p>
    ${nums.length >= 3 ? `<div class="sm faint">Last ${nums.length} results ${spark(nums, 26, 'var(--gtext)')}</div>` : ''}
    ${hist.length > 1 ? `<details class="more"><summary>${d.runs.length} runs</summary>
      <p class="sm faint">${hist.map(r => `${fmtDate(r.date)}${r.v ? ` · ${esc(r.v)}` : ''}`).join(' · ')}</p></details>` : ''}
    <div class="formrow" style="margin-top:8px">
      <input id="dres-${esc(d.l.id)}" placeholder="Result (optional) — e.g. ${esc(passHint(d.l))}">
      <button class="minibtn" data-action="log-drill" data-id="${esc(d.l.id)}">Did it ✓</button>
    </div>
  </div>`;
}
// A placeholder taken from the drill's own pass mark, so the box asks for the unit that
// drill actually scores in rather than a generic number.
function passHint(l){
  const m = /(\d+\s*\/\s*\d+)/.exec(l.score || '');
  return m ? m[1].replace(/\s+/g, '') : '7/10';
}

// ----- The drill bench -----
// Sorted the way a decision actually gets made: is it for me, can I do it here, do I own
// the thing. Blocked drills stay on the page under their own heading — see drillList().
function drills(){
  const all = drillList();
  const place = S.settings.drillPlace || 'all';
  // A fault filter arrives from a lab's diagnosis card, so the bench can answer "what
  // trains THIS" without a lab ever growing a drill section of its own. It is deliberately
  // not sticky in settings: it is a question asked once, and a filter still silently on
  // next week would make the page lie about what is due.
  const tag = drillTag;
  const here = d => place === 'all' || !d.where || d.where === place;
  const inTag = d => !tag || d.l.tags.includes(tag);
  const shown = all.filter(d => here(d) && inTag(d));
  const ready = shown.filter(d => !d.missing.length);
  // Matching on tags alone flags roughly half the library, which is a list, not a
  // priority. So the top group is capped at six and ordered filmed-fault first, then by
  // what has gone longest without being run — and the ones that don't make the cut keep
  // their FOR YOU badge in the group below rather than disappearing, so the page never
  // claims the shortlist is everything.
  const matched = ready.filter(d => d.why && d.due)
    .sort((a,b) => (b.filmed ? 1 : 0) - (a.filmed ? 1 : 0)
                || (b.since == null ? 1e6 : b.since) - (a.since == null ? 1e6 : a.since));
  const forYou = matched.slice(0,6);
  const rest = ready.filter(d => !forYou.includes(d));
  const spill = matched.length - forYou.length;
  const blocked = shown.filter(d => d.missing.length);
  const week = (S.drillLog || []).filter(r => daysSince(r.date) <= 6);
  const chip = (k, lab, n) => `<span class="chip ${place === k ? 'on' : ''}" data-action="pick-place" data-place="${k}">${esc(lab)}${n ? ` · ${n}` : ''}</span>`;
  const card = d => {
    // Naming the place is only worth a line when the list spans more than one of them.
    const label = [d.l.shelf].concat(place === 'all' ? [d.where ? PLACES[d.where] : 'Anywhere'] : []).join(' · ');
    return `<details class="sect" id="drill-${esc(d.l.id)}">
      <summary><b>${esc(label)}${d.why && d.due ? ' <span class="warn">FOR YOU</span>' : ''}</b>
        <span class="gist">${esc(d.l.title)}</span></summary>
      ${d.missing.length ? `<p class="sm warn"><b>Needs ${esc(d.missing.map(k => KIT_LAB[k] || k).join(' + '))}</b> — mark it above once you have it.</p>` : ''}
      ${d.why ? `<p class="sm faint">Matched to your game: ${esc(splitLead(d.why)[0])}</p>` : ''}
      ${drillBody(d.l)}
      ${d.kit.length ? `<div class="chips">${d.kit.map(k => `<span class="chip static ${haveKit(k) ? 'grn' : 'ns'}">${esc(KIT_LAB[k] || k)}</span>`).join('')}</div>` : ''}
      ${runRecord(d)}
      <div class="linkrow" data-action="open-lesson" data-id="${esc(d.l.id)}">
        <span class="sm"><b>Why this drill exists</b> — read the lesson</span><span class="arr">→</span></div>
    </details>`;
  };
  const group = (title, list, note) => !list.length ? '' : `
    <div class="secthead"><h2>${title} · ${list.length}</h2>
      <button class="minibtn" data-action="toggle-sections">Expand all</button></div>
    ${note ? `<p class="sm faint" style="margin:-4px 0 6px">${note}</p>` : ''}
    <div class="card">${list.map(card).join('')}</div>`;
  return `
  <button class="backlink" data-action="go" data-view="coach">← Coach</button>

  ${tag ? `<div class="card">
    <h2>Training one fault</h2>
    <p class="sm">Showing only what trains <b class="warn">${esc(faultLabel(tag))}</b> — the finding that sent you
      here is on the page you came from.
      ${shown.length ? `${shown.length} drill${shown.length === 1 ? '' : 's'}.` : 'Nothing in the library trains it yet.'}</p>
    <div class="chips"><span class="chip on" data-action="clear-drill-tag">✕ Show every drill</span></div>
  </div>` : ''}

  <div class="card">
    <h2>Your practice week</h2>
    <p class="sm">${week.length
      ? `<b>${week.length} drill${week.length === 1 ? '' : 's'}</b> logged in the last seven days${
          (S.drillLog || []).length > week.length ? ` · ${(S.drillLog || []).length} on record all told` : ''}.`
      : 'Nothing logged in the last seven days. Tap <b>Did it ✓</b> under a drill when you run it — that is what turns a pass mark into a trend.'}</p>
    <p class="sm faint">Logging a drill records WHICH one and what it scored, so the bench can put the ones going stale back at the top. It keeps the streak alive too.</p>
  </div>

  <h2>What you've got</h2>
  <div class="card">
    <p class="sm">Tap what you own. Nothing is assumed — the ones already lit are the ones your record proves, plus a tee, which anyone carrying that bag has.</p>
    <div class="chips">
      ${KIT.map(g => `<span class="chip ${haveKit(g.k) ? 'grn' : ''}" data-action="toggle-kit" data-kit="${g.k}">${esc(g.lab)}</span>`).join('')}
    </div>
    <p class="sm faint">A drill needing something you haven't marked doesn't vanish — it drops to the bottom of this page with the missing item named.</p>
  </div>

  <h2>Where are you?</h2>
  <div class="card">
    <div class="chips">
      ${chip('all', 'Everything', all.length)}
      ${Object.entries(PLACES).map(([k, lab]) =>
        chip(k, lab, all.filter(d => d.where === k).length)).join('')}
    </div>
  </div>

  ${group('For you right now', forYou,
    `Matched to a fault or a struggle that is currently open, film-measured ones first, then whatever has gone longest unrun — and you have the kit for every one.${spill ? ` ${spill} more carry the badge below.` : ''}`)}
  ${group('Ready to go', rest)}
  ${group('Needs kit you haven\'t marked', blocked,
    'Not hidden, just parked — every one of these is a tap on the kit list away.')}
  ${!shown.length ? '<div class="card"><p class="sm">Nothing filed under that place yet.</p></div>' : ''}
  <p class="sm faint" style="margin:10px 0">Every drill here belongs to a lesson in the library — this page is the same shelf sorted by what you can actually do today. A drill drops off the shortlist when you log it, and comes back when it goes stale; close the fault it trains in a lab and it stops being flagged at all.</p>`;
}

// ----- Putter shootout chart (v269) -----
// One row per putter, one dot per putt at its start line (inches right of the cup centre,
// looking down the line). Filled green = holed, open burgundy = missed. The cup band is the
// measured cup width, so a glance says which head starts it inside the hole and how tightly.
function shootoutViz(rows){
  const lo = -2, hi = 4.5, W = 340, L = 8, R = 332, cupW = 4.1;
  const x = v => L + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (R - L);
  const rowH = 46, top = 10, H = top + rows.length * rowH + 24;
  const ticks = [-2,-1,0,1,2,3,4];
  const body = rows.map((r, i) => {
    const y = top + i * rowH, cy = y + 28;
    const made = r.putts.filter(p => p.made).length;
    const dots = r.putts.map(p => p.made
      ? `<circle cx="${x(p.start).toFixed(1)}" cy="${cy}" r="6" style="fill:var(--green)"/>`
      : `<circle cx="${x(p.start).toFixed(1)}" cy="${cy}" r="5.2" style="fill:none;stroke:var(--burg)" stroke-width="2"/>`).join('');
    return `<text x="${L}" y="${y + 11}" font-size="12" font-weight="700" style="fill:var(--ink)">${esc(r.label)}</text>
      <text x="${R}" y="${y + 11}" font-size="12" font-weight="700" text-anchor="end" style="fill:var(--ink)">${made}/${r.putts.length}</text>
      <line x1="${L}" x2="${R}" y1="${cy}" y2="${cy}" style="stroke:var(--line)" stroke-width="1"/>${dots}`;
  }).join('');
  const axisY = top + rows.length * rowH + 4;
  return `<div class="shoot" role="img" aria-label="Start line of every putt by putter">
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-width:520px">
      <rect x="${x(-cupW/2).toFixed(1)}" y="${top + 14}" width="${(x(cupW/2) - x(-cupW/2)).toFixed(1)}" height="${rows.length * rowH - 10}" rx="6" style="fill:var(--green)" opacity=".10"/>
      <line x1="${x(0)}" x2="${x(0)}" y1="${top + 14}" y2="${axisY}" style="stroke:var(--green)" stroke-dasharray="3 3" opacity=".6"/>
      ${body}
      ${ticks.map(t => `<text x="${x(t).toFixed(1)}" y="${axisY + 14}" font-size="11" text-anchor="middle" style="fill:var(--faint)">${t === 0 ? 'cup' : (t > 0 ? t + '″ R' : -t + '″ L')}</text>`).join('')}
    </svg>
    <p class="sm faint" style="margin:4px 0 0">Where each putt started, at the cup. <b style="color:var(--green)">●</b> holed · <b style="color:var(--burg)">○</b> missed · shaded = cup width.</p>
  </div>`;
}
// ----- Putt roll paths (v270) -----
// Top-down: one panel per putter, ball at the bottom, cup at the top. Each line is the
// tracked ball centre. Solid green = holed, dashed burgundy = missed, open ring = track
// lost before the cup (never extended — missing stays missing). Sideways is stretched
// against the length so a 2-inch break is visible; the caption says so.
function rollPathViz(rows){
  const n = rows.length, gap = 10, W = 340, pw = (W - gap * (n - 1)) / n;
  const lat = 8, top = 34, ph = 230, H = top + ph + 14;
  const maxL = Math.max(...rows.map(r => +r.len || 60)) + 10;
  const panels = rows.map((r, i) => {
    const x0 = i * (pw + gap), cx = x0 + pw / 2, sx = (pw / 2 - 4) / lat;
    const y = d => top + ph - Math.max(0, Math.min(maxL, d)) / maxL * ph;
    const X = v => cx + Math.max(-lat, Math.min(lat, v)) * sx;
    const cupY = y(+r.len), made = r.putts.filter(p => p.made).length;
    const m = String(r.label).match(/^(.*?)\s+((?:at\s+)?\S+)$/), name = m ? m[1] : r.label, spec = m ? m[2] : '';
    const lines = r.putts.map(p => {
      if(!Array.isArray(p.pts) || p.pts.length < 2) return '';
      const d = p.pts.map((q, k) => `${k ? 'L' : 'M'}${X(q[1]).toFixed(1)} ${y(q[0]).toFixed(1)}`).join(' ');
      const st = p.made ? 'stroke:var(--green)' : 'stroke:var(--burg)';
      const end = p.pts[p.pts.length - 1];
      const lost = p.lost ? `<circle cx="${X(end[1]).toFixed(1)}" cy="${y(end[0]).toFixed(1)}" r="3" style="fill:var(--card,#fff);${st}" stroke-width="1.5"/>` : '';
      return `<path d="${d}" style="fill:none;${st}" stroke-width="1.8" ${p.made ? '' : 'stroke-dasharray="4 3"'} stroke-linecap="round" opacity=".9"/>${lost}`;
    }).join('');
    return `<rect x="${x0}" y="${top - 6}" width="${pw}" height="${ph + 12}" rx="8" style="fill:var(--green)" opacity=".05"/>
      <text x="${cx}" y="12" font-size="11" font-weight="700" text-anchor="middle" style="fill:var(--ink)">${esc(name)}</text>
      <text x="${cx}" y="25" font-size="11" text-anchor="middle" style="fill:var(--faint)">${esc(spec ? spec + ' · ' : '')}${made}/${r.putts.length} holed</text>
      <line x1="${cx}" x2="${cx}" y1="${cupY}" y2="${y(0)}" style="stroke:var(--line)" stroke-dasharray="2 3"/>
      <ellipse cx="${cx}" cy="${cupY.toFixed(1)}" rx="${(2.05 * sx).toFixed(1)}" ry="${(2.05 / maxL * ph).toFixed(1)}" style="fill:var(--ink)" opacity=".85"/>
      <circle cx="${cx}" cy="${y(0).toFixed(1)}" r="3.5" style="fill:var(--faint)"/>
      ${lines}`;
  }).join('');
  return `<div class="shoot" role="img" aria-label="Top-down roll path of every putt by putter">
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-width:520px">${panels}
      <text x="0" y="${H - 1}" font-size="11" style="fill:var(--faint)">← L</text>
      <text x="${W}" y="${H - 1}" font-size="11" text-anchor="end" style="fill:var(--faint)">R →</text>
    </svg>
    <p class="sm faint" style="margin:4px 0 0">How each ball rolled, ball at the bottom, cup on top. <b style="color:var(--green)">—</b> holed · <b style="color:var(--burg)">- -</b> missed · ○ track lost. Sideways stretched to show break.</p>
  </div>`;
}
// ----- Session deep-dive -----
function sessionView(i){
  const s = S.sessions[+i];
  if(!s) return putting();
  const d = s.detail;
  const sc = { good:'var(--green)', warn:'var(--burg)', mid:'var(--ink)' };
  const disc = sessionDiscipline(s);
  const SESSION_LAB = { swing:['swing','Swing Lab'], 'short-game':['shortgame','Short Game'], putting:['putting','Putting Lab'] };
  return `
  <button class="backlink" data-action="go" data-view="${SESSION_LAB[disc][0]}">← ${SESSION_LAB[disc][1]}</button>
  <div class="card">
    <h2>${fmtDate(s.date)} · film breakdown</h2>
    <h3>${esc(s.setup)}</h3>
    ${!d ? `<p class="sm" style="margin-top:8px">${esc(s.finding)}</p>
      <p class="sm faint">No deep-dive attached — sessions you log yourself carry the summary only. Filmed sessions analyzed by Claude arrive with the full breakdown.</p>` : `
    ${Array.isArray(d.shootout) && d.shootout.length ? `<div style="margin:12px 0 4px">${shootoutViz(d.shootout)}</div>` : ''}
    <div class="rowgrid g3" style="margin:12px 0 4px">
      ${d.metrics.map(m => `<div class="stat" style="border-top-color:${sc[m.s]||'var(--green)'}">
        <div class="v" style="font-size:13px;color:${sc[m.s]||'var(--green)'}">${esc(m.v)}</div>
        <div class="l">${esc(m.k)}</div>
        <div class="n" style="font-size:11px;color:var(--faint);font-family:var(--sans);margin-top:2px">${esc(m.n||'')}</div>
      </div>`).join('')}
    </div>
    ${Array.isArray(d.paths) && d.paths.length ? `<h2 style="margin-top:14px">How each putt rolled</h2>${rollPathViz(d.paths)}` : ''}
    <h2 style="margin-top:14px">What the film showed</h2>
    ${prose(d.story)}
    ${d.compare ? `<details class="sect"><summary><b>Versus prior sessions</b><span class="gist">${esc(splitLead(d.compare)[0])}</span></summary>${prose(d.compare)}</details>` : ''}
    ${d.limits ? `<details class="sect"><summary><b>What this angle couldn't see</b><span class="gist">${esc(splitLead(d.limits)[0])}</span></summary>${prose(d.limits)}</details>` : ''}
    `}
  </div>`;
}

// ----- Round-prep briefing -----
function briefing(id){
  const b = S.briefings.find(x => x.id === id);
  if(!b) return home();
  const played = S.courses.find(c => c.name.toLowerCase() === b.course.toLowerCase());
  const wx = playsFactor();
  // An undated plan is usually a lab routine, but a COURSE plan is undated too — course
  // knowledge doesn't expire — and sending that one back to the Swing Lab is nonsense.
  const isCourse = !!played || S.rounds.some(r => courseMatches(r.course, b.course));
  // Back where it came from. A discipline plan belongs to its lab; a COURSE plan belongs
  // to Round Prep — which is the second segment of Rounds since Aug 27 2026, so the link
  // names the tab and the segment rather than a page of its own.
  const LAB = { putting:['putting','Putting Lab'], mental:['mental','Mental Game'], 'short-game':['shortgame','Short Game'] };
  const lab = LAB[b.discipline] || ['swing','Swing Lab'];
  const [backView, backLabel] = b.date || isCourse ? ['rounds','Round Prep'] : lab;
  const backSeg = backView === 'rounds' ? ' data-seg="prep"' : '';
  return `
  <button class="backlink" data-action="go" data-view="${backView}"${backSeg}>← ${backLabel}</button>
  ${window.CaddieCoursePrep?.findCourse(b.course) ? window.CaddieCoursePrep.teaser(b.course) : ''}
  <div class="card">
    <h2>${b.date ? 'Round prep · ' + fmtDate(b.date) : 'Standing plan'}</h2>
    <h3 style="font-size:19px">${esc(b.course)}</h3>
    ${b.focus ? `<p class="sm" style="margin-top:4px"><b class="warn">${b.date ? "Today's one focus:" : 'The short version:'}</b> ${esc(b.focus)}</p>` : ''}
    ${played ? `<p class="sm faint" style="margin-top:6px">Your history: ${played.rating != null ? 'rated ' + Number(played.rating).toFixed(2) : 'unrated'}${played.pr != null ? ' · PR ' + esc(played.pr) : ''}${played.notes ? ' · "' + esc(played.notes) + '"' : ''}</p>` : ''}
    ${wx ? `<p class="sm faint">Conditions now: ${Math.round(S.weather.t)}°F — carries play ${wx>1?'+':''}${((wx-1)*100).toFixed(1)}% (see the ladder's Today column).</p>` : ''}
  </div>
  ${b.rules && b.rules.length ? `<div class="card flat">
    <h2>If you read nothing else</h2>
    <div class="steprules top">${b.rules.map(r => `<span>${esc(r)}</span>`).join('')}</div>
  </div>` : ''}
  ${b.steps && b.steps.length ? `<div class="card">
    <h2>The routine</h2>
    <ol class="steps">${b.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
  </div>` : ''}
  ${(() => {
    // HOLE BY HOLE, AND EDITABLE (Sep 12 2026). Every row reads through briefHole(), which
    // is where his own club call is merged in — so this table and the tee are the same
    // sentence by construction rather than by two renderers agreeing.
    const HN = planHoleNums(b);
    const listed = HN.all.filter(n => briefHole(b, n) || (b.holes || []).some(h => h && h.n === n && (h.play || h.note || (h.why || []).length)));
    if(!(b.holes || []).length && !HN.mine.length) return '';
    const spare = HN.all.filter(n => !listed.includes(n));
    const row = n => {
      const hn = briefHole(b, n) || (b.holes || []).find(h => h && h.n === n) || { n };
      const rows = holeRows(hn), mine = myCall(hn), open = planPick === n;
      return `<tr><td><b>${n}</b>${hn.yds ? `<br><span class="sm faint">${hn.yds}y</span>` : ''}</td>
        <td class="sm">
        ${rows.length ? `<dl class="hi-grid">${rows.map(([k, v, cls]) =>
          `<dt>${esc(k)}</dt><dd class="${cls}">${v}</dd>`).join('')}</dl>` : ''}
        ${hn.note ? emph(hn.note) : ''}
        ${(hn.why || []).length ? `<ul class="hi-why">${hn.why.map(w => `<li>${emph(w)}</li>`).join('')}</ul>` : ''}
        <div class="callbar">
          <button class="minibtn${mine ? ' on' : ''}" data-action="plan-pick" data-n="${n}">${
            mine ? 'Your club ▾' : '＋ Your club'}</button>
          ${mine ? `<button class="minibtn" data-action="plan-call-clear" data-n="${n}">Use the plan</button>` : ''}
        </div>
        ${open ? `<div class="chips callpick">${bagClubs().map(c =>
            `<span class="chip${(hn.club || []).includes(c.key) && hn.yours ? ' grn' : ''}"
               data-action="plan-call" data-n="${n}" data-k="${esc(c.key)}">${esc(c.name)}</span>`).join('')}
          </div>
          <p class="sm faint" style="margin-top:4px">Tap one or two — a call can name a choice. It reaches you on this hole while you log the round, and the plan's own line stays underneath it.</p>` : ''}
        </td></tr>`;
    };
    return `<div class="card">
    <h2>Hole by hole</h2>
    <table><tr><th>Hole</th><th>The play</th></tr>
      ${listed.map(row).join('')}
      ${planPick && !listed.includes(planPick) ? row(planPick) : ''}
    </table>
    ${spare.length ? `<div class="chips" style="margin-top:8px">
      <span class="sm faint" style="align-self:center;margin-right:4px">Your club on another hole:</span>
      ${spare.filter(n => n !== planPick).map(n =>
        `<span class="chip" data-action="plan-pick" data-n="${n}">${n}</span>`).join('')}</div>` : ''}
    <p class="sm faint" style="margin-top:8px">Each of these surfaces on its own hole while you're logging a live round — that's the point of writing them. <b>Your club overrules the plan's</b> on the tee and on the round card afterwards; the plan's own call stays on the page underneath it, and a later update to this plan will not wipe your pick.</p>
  </div>`;
  })()}
  ${(b.sections || []).length ? `<div class="card">
    <div class="secthead">
      <h2>The detail</h2>
      <button class="minibtn" data-action="toggle-sections">Expand all</button>
    </div>
    <p class="sm faint" style="margin:-4px 0 6px">${b.sections.length} sections · about ${readMins(b)} min end to end. Tap any one to open it.</p>
    ${b.sections.map(s => `<details class="sect">
      <summary><b>${esc(s.t)}</b><span class="gist">${esc(gist(s))}</span></summary>
      ${prose(s.b)}
    </details>`).join('')}
  </div>` : ''}
  <p class="sm faint" style="margin:10px 0">Briefed by Claude from course research + your bag, carries, and stroke history.</p>`;
}

// ----- Short game -----
// Nothing new is logged for this: it is the green-miss and up-and-down data already sitting
// in the hole arrays, asked as a short-game question instead of a scoring one.
// Takes an optional card set, exactly as scoreStats() does, so the same arithmetic can be
// asked of the live cards alone or of everything — one implementation, two scopes, and no
// way for the lab's number and the Coach card's number to drift apart.
function shortGameStats(rounds){
  // `saved` is up and down — par or better from a missed green. `bogey` is the tier below it,
  // par OR bogey: reached the green and two-putted, or better. Exactly the same pair, counted
  // exactly the same way, as `fw.saved` / `fw.bogey` in scoreStats() — the two tiles are one
  // question about two different mistakes, so their second numbers have to mean one thing.
  const a = { holes:0, gir:0, miss:{}, chances:0, saved:0, bogey:0, noshot:0, rounds:0, live:0 };
  (rounds || withHoles()).forEach(r => {
    let counted = false;
    r.holes.forEach(h => {
      if(h.gir === undefined || h.gir === null) return;
      if(!counted){ a.rounds++; counted = true; }
      a.holes++;
      if(h.gir){ a.gir++; return; }
      if(h.noshot) a.noshot++;
      const k = h.gmiss || 'X';
      a.miss[k] = (a.miss[k] || 0) + 1;
      // You scramble from where the ball IS — a conceded green still counts, same rule the
      // round card uses, so the two numbers can never disagree.
      a.chances++;
      if(r.live) a.live++;
      // Nested, so par-or-better can never drift outside par-or-bogey.
      if(h.s != null && h.par != null && h.s - h.par <= 1){ a.bogey++; if(h.s - h.par <= 0) a.saved++; }
    });
  });
  return a;
}
function shortgame(){
  const pc = (n, d) => d ? Math.round(n / d * 100) : 0;
  const plans = plansFor('short-game');
  const other = plans.filter(b => !isRoutine(b));
  const a = shortGameStats();
  const sessions = S.sessions.map((x,i) => ({ s:x, i })).filter(o => sessionDiscipline(o.s) === 'short-game').reverse();
  const missRow = Object.entries(a.miss).sort((x,y) => y[1]-x[1])
    .map(([k,v]) => `${v} ${MISS_LAB[k] || k}`).join(' · ');
  return `
  ${labBar('short-game')}
  ${cheatBtn('short-game')}
  ${routineBlock(plans)}

  ${other.length ? `<h2>Plans</h2><div class="card">${planLinks(other)}</div>`
    : `<h2>Plans</h2><div class="card"><p class="sm">No short-game plan yet — ask Claude for one and it lands here.</p></div>`}

  ${a.holes ? `<div class="rowgrid g3">
    <div class="stat"><div class="v">${pc(a.gir, a.holes)}%</div><div class="l">Greens hit</div></div>
    <div class="stat"><div class="v">${pc(a.saved, a.chances)}%</div><div class="l">Up &amp; down</div></div>
    <div class="stat"><div class="v">${a.chances}</div><div class="l">Greens missed</div></div>
  </div>
  <div class="card">
    <h2>Around the green · what the cards say</h2>
    <p class="sm"><b>${a.saved} of ${a.chances}</b> missed greens saved, over ${a.holes} recorded holes${a.rounds ? ` in ${a.rounds} round${a.rounds>1?'s':''}` : ''}.
    ${missRow ? `Where they finished: ${esc(missRow)}.` : ''}</p>
    ${a.holes < 36 ? `<p class="sm faint" style="margin-top:6px">Thin sample — ${a.holes} of the 36 recorded holes this starts speaking confidently at. Log greens and misses on the live round and this fills itself.</p>` : ''}
  </div>` : `<div class="card"><h2>Around the green</h2>
    <p class="sm">Nothing logged yet. Every green you mark missed on a live round — and where it finished — lands here as scrambling data.</p></div>`}

  ${diagnosisCard('short-game', 'No short-game faults on the card yet. Log a few rounds with green misses, or send chipping film, and they land here.')}

  <h2>Film room</h2>
  <div class="card">
    ${sessionLog(sessions, 'No short-game film yet. Send chipping, pitching or bunker clips — name the shot in the message and they file themselves here.')}
  </div>

  ${bayBlock('short-game', 'No bay short-game data yet. A launch monitor measures the wedge table on your Bag page in one sitting: every wedge you carry at half, three-quarter and full.')}

  ${evoFor('short-game') ? `<h2>Short game evolution · batch by batch</h2>${evolutionCard('short-game')}` : ''}

  <h2>Train it</h2>
  <div class="card flat">
    <div class="linkrow" data-action="open-shelf" data-shelf="Wedges &amp; Short Game"><span><b>Wedges &amp; Short Game</b><br><span class="sm">Clock system, bounce, chip vs pitch, landing spots</span></span><span class="arr">→</span></div>
    <div class="linkrow" data-action="open-shelf" data-shelf="Bunker Play"><span><b>Bunker Play</b><br><span class="sm">Splash, distance by follow-through, plugged lies</span></span><span class="arr">→</span></div>
    <div class="linkrow" data-action="go" data-view="drills" style="border-bottom:none"><span><b>The drill bench</b><br><span class="sm">Every drill you have the kit for, filtered by where you are</span></span><span class="arr">→</span></div>
  </div>`;
}

// ----- The labs hub -----
// Four labs behind one nav button. The bar was at eight tabs and a short-game lab would
// have made nine; these four are the same KIND of thing — a discipline with faults, film
// and plans — so they belong behind one door. Training is deliberately NOT on that list:
// drills live on the bench in Coach, one home for all of them. Nor is Round Prep, as of
// Aug 27 2026 — a course plan is about the round you are about to play, not about a part
// of your game, so it sits in Rounds beside the cards it gets judged against.
// `short` is the cheat sheet's tab label — four have to sit in one row on a phone.
const LABS = [
  { view:'swing',     disc:'swing',       ic:'🏌', name:'Full Swing',  short:'Swing', sub:'Driver to wedge — film, plans, speed work.' },
  { view:'shortgame', disc:'short-game',  ic:'⛳', name:'Short Game',  short:'Short', sub:'Around the green — chipping, pitching, bunkers.' },
  { view:'putting',   disc:'putting',     ic:'◎', name:'Putting',     short:'Putting', sub:'Stroke, pace and the short ones.' },
  { view:'mental',    disc:'mental',      ic:'🧠', name:'Mental',      short:'Mental', sub:'Staying locked in — decided off the course.' },
];
// THE PLANS SIT DIRECTLY UNDER THE ROUTINE, ABOVE THE DIAGNOSIS (Jack's instruction,
// Aug 30 2026) — same reason the hub's way-in moved up, one level down. The plans are what
// you came to READ; the diagnosis is what they are built on, and on any lab with faults
// open it is several screens of reading between the top of the page and the workshop log.
// A lab's order is now: which lab · the cheat sheet · the routine · the plans · the
// diagnosis · the film · the rest. Mental already read this way and was left alone.
//
// The lab switcher, at the top of every lab (Jack's instruction, Aug 30 2026). Before
// this, moving from Putting to Short Game meant going back to the hub and picking again —
// two taps and a page you did not want, on the four pages most likely to be read one after
// another. Same idiom as the Rounds segmented control, and the same relationship to the
// jump bar underneath it: the segments say WHICH lab you are in, the jump bar says where
// you are inside it, so buildJumpBar() puts itself after this and the order can't invert.
//
// FIXED ORDER, always — LABS order, the same standing instruction the hub follows. A bar
// that reordered itself would defeat the muscle memory that is the entire reason it is
// here. The lab you are already in is inert rather than a link: it is a state, not a
// destination, and a tap that reloads the page you are on reads as a dead control.
function labBar(disc){
  return `<div class="segbar labs">${LABS.map(l => l.disc === disc
    ? `<button class="seg on" aria-current="page">${esc(l.short)}</button>`
    : `<button class="seg" data-action="go" data-view="${l.view}">${esc(l.short)}</button>`
  ).join('')}</div>`;
}
function labRow(l, last){
  const open = faultsFor(l.disc).filter(f => faultState(f) === 'open').length;
  const plans = plansFor(l.disc).length;
  return `<div class="linkrow" data-action="go" data-view="${l.view}"${last ? ' style="border-bottom:none"' : ''}>
    <span><b>${l.ic} ${esc(l.name)}</b><br><span class="sm">${esc(l.sub)}</span>
    <br><span class="sm faint">${open ? `${open} open fault${open>1?'s':''}` : 'no open faults'} · ${plans} plan${plans===1?'':'s'}</span></span>
    <span class="arr">→</span></div>`;
}
// ----- What a fault was read off (Aug 27 2026) -----
// A fault carries `{tag, why}` and nothing else, so the evidence tier it renders with has
// to be WRITTEN DOWN rather than guessed at, exactly like FOCUS_TAG and DRILL_KIT. Every
// entry below is grounded in what that fault's own text says its basis is, and the `src`
// is the sample it names — nothing here is a number or a source invented on its behalf.
//
// A tag with NO entry is normal and fine: it renders with no rail and no chip, and the card
// claims nothing about where it came from. That is the honest failure mode, and it is why
// this table is explicit rather than inferred from the prose — a fault text saying "filmed"
// and one saying "the film could not settle it" read identically to a keyword scan.
const FAULT_EV = {
  // Read off the Aug 12 Sterling Farms card — a scorecard, hole by hole, typed up after.
  'pace-calibration':['round', '18 holes at Sterling Farms, Aug 12 — 38 putts, three 3-putts'],
  'up-and-down':['round', '12 missed greens on one card — Sterling Farms, Aug 12'],
  'missing-short':['round', '12 green misses on one card — 7 of them short'],
  // Read off film, and each says so: the measurement exists, or it is the measurement that
  // could not be made from the angles shot.
  'strike-location':['measured', 'Aug 10 evening start lines — ~0.8° scatter either side, no bias'],
  'delivery-unverified':['measured', 'Aug 10 — 23 oblique clips and six on the target line, neither able to see lean'],
  'path-left':['measured', 'Dec 11 film — 10 putts, three cameras, Spider Tour X L-neck; direction consistent, size soft (±1.5° a putt)'],
  'across-the-line-top':['measured', 'Jul 26 film, both clubs'],
  'posture-through-impact':['measured', 'Aug 17 film — the first that caught a finish'],
  // Sep 17 2026: this moved off `self` and it is the biggest tier change the project has made.
  // It sat at `self` for weeks because seven stills could neither confirm nor refute it and the
  // only witness was Jack's own read of his own miss. Three bay sessions now measure BOTH halves
  // — an out-to-in club path on every club, and a ball that finishes right on every club read for
  // curve. A tier is a property of the SOURCE, so the moment a radar answers the question the
  // fault was waiting on, the tier moves with it.
  'over-the-top-slice':['bay', 'Sep 14 bag map + Sep 15 range + Sep 18 3w/5w/7i — out-to-in path on every club, ball right on every club that was read for curve'],
  'strike-quality':['bay', 'Sep 14 bag map (78 shots) + a Sep 17 strike read of range footage (5 clubs, impact location optically measured)'],
};
const faultEv = f => FAULT_EV[f.tag] || null;
// The diagnosis, one row per open fault, each carrying its own tier rail and a tappable
// chip that opens what the fault was read off. Settled ones collapse to a line — the same
// behaviour `faultState()` has always produced, drawn instead of listed.
function faultRows(disc){
  const all = faultsFor(disc);
  const open = all.filter(f => faultState(f) === 'open');
  const settled = all.filter(f => faultState(f) !== 'open');
  if(!all.length) return `<p class="sm">Nothing here is measured yet. No film, no faults —
    this lab fills itself the moment something gets shot or logged.</p>`;
  return `${open.length ? open.map(f => { const e = faultEv(f);
    return `<div class="faultrow${rail(e ? e[0] : null)}">
      ${e ? evDrawer(`ev-fault-${f.tag}`, 'Diagnosis', e[0], e[1])
          : '<div class="evdl">Diagnosis</div>'}
      <h4>${esc(faultLabel(f.tag))}</h4>
      ${expandable(f.why)}
      ${faultDrillRow(f.tag)}
    </div>`; }).join('')
    : `<p class="sm">No open faults here — everything tracked in this lab has been measured shut.</p>`}
  ${settled.length ? `<p class="sm faint" style="margin-top:10px"><b>Settled:</b> ${settled.map(f =>
      esc(faultLabel(f.tag)) + (faultState(f) === 'downgraded' ? ' (downgraded)' : ' ✓')).join(' · ')}</p>` : ''}`;
}
// FIXED ORDER, always (Jack's instruction, Aug 14 2026): Swing · Short Game · Putting ·
// Mental, top down — LABS order. It used to float the last-opened lab to the top, which
// meant the row you wanted was in a different place every visit — muscle memory beats
// recency on a page whose whole job is to get you somewhere else in one tap. Add a new lab
// to the END of LABS rather than reordering it.
//
// The hub is the four labs and NOTHING ELSE (Aug 27 2026, Jack's redesign). Round Prep
// used to sit at the bottom of this list; it lives in Rounds now, beside the cards its
// plans get judged against. This page is the game you are working on, not the round you
// are about to play.
//
// THE WAY INTO THE LAB SITS DIRECTLY UNDER THE GRID (Jack's instruction, Aug 30 2026). It
// was the last thing on the page, under a diagnosis that runs several screens on any lab
// with faults open — so picking Putting and then actually opening Putting were separated
// by everything the hub had to say about it. Picking a lab and entering it are one motion;
// the diagnosis is what you read INSTEAD of going in, not something to scroll past on the
// way. The selected tile is still a second door (it reads OPEN LAB ›), which is why this
// row can be plain rather than shouting.
// Which lab the hub is showing. View-local state, like `roundsSeg`: which face of the hub
// you last looked at is a property of the page, not of the player, so it is a module
// variable and never saved. Switching is a rerender() — you have not gone anywhere.
let gameLab = LABS[0].disc;
// Practice Lab (v295): the view is an empty host; practice-lab.js fills it and owns its own
// taps. It reads the carry ladder through this one getter and never writes it.
function practiceLabView(){
  return `<div id="practice-lab" class="pl-root" aria-live="polite"><div class="pl-card"><p>Loading Practice Lab…</p></div></div>`;
}
function practicePlayingCarry(canon){
  const row=(S.carries||[]).find(c=>clubCanon(c.club)===canon);
  return row&&typeof row.carry==='number'?row.carry:null;
}
function game(){
  const cur = LABS.find(l => l.disc === gameLab) || LABS[0];
  const clips = S.sessions.filter(s => sessionDiscipline(s) === cur.disc).length;
  const bayN = baysFor(cur.disc).length;
  const plans = plansFor(cur.disc).length;
  const open = faultsFor(cur.disc).filter(f => faultState(f) === 'open').length;
  return `
  ${hqProgressIntro()}
  <div class="labgrid">${LABS.map(l => {
    const on = l.disc === cur.disc;
    const n = faultsFor(l.disc).filter(f => faultState(f) === 'open').length;
    return `<button class="labsel ${on ? 'on' : ''}" data-action="go"
      data-view="${l.view}" data-disc="${l.disc}">
      <span class="k">${n ? `${n} OPEN` : 'CLEAR'}${on ? ' · OPEN LAB ›' : ''}</span>
      <span class="nm">${esc(l.name)}</span>
      <span class="sb">${esc(l.sub)}</span></button>`; }).join('')}</div>

  <div class="card flat">
    <div class="linkrow" data-action="go" data-view="practicelab">
      <span><b>Practice Lab</b><br><span class="sm">Swing and gear experiments, batch by batch · today: lower hands</span></span><span class="arr">→</span></div>
    <div class="linkrow" data-action="go" data-view="${cur.view}">
      <span><b>Open the ${esc(cur.name)} lab</b><br><span class="sm">The film room, the plans,
        and everything this diagnosis is built on</span></span><span class="arr">→</span></div>
    <div class="linkrow" data-action="go" data-view="numbers">
      <span><b>Numbers</b><br><span class="sm">Every figure, sourced and explained</span></span><span class="arr">→</span></div>
    <div class="linkrow" data-action="go" data-view="timeline" style="border-bottom:none">
      <span><b>Evidence</b><br><span class="sm">Rounds, bay, film and feed — newest first</span></span><span class="arr">→</span></div>
  </div>

  <div class="card">
    ${fold('game-diag', 'Diagnosis', `${cur.name.toUpperCase()} · ${
      open ? `${open} OPEN FAULT${open === 1 ? '' : 'S'}` : 'NOTHING OPEN'}`, faultRows(cur.disc))}
  </div>

  <div class="twoup">
    <div class="card tu"><div class="rdl">Film room</div>
      <b>${clips || '—'}</b>
      <span>${clips ? `session${clips === 1 ? '' : 's'} on file` : 'no film on file'}${
        bayN ? ` · ${bayN} in the bay` : ''}</span></div>
    <div class="card tu"><div class="rdl">Standing plans</div>
      <b>${plans || '—'}</b>
      <span>${plans ? 'sliced by situation' : 'none written yet'}</span></div>
  </div>`;
}

// ----- Courses -----
// The rankings answer three different questions and they do not share an order: which
// course did you like best, where have you played best, and which of these could you get
// to today. So the list sorts by any of the three and says which one it is in — a list
// that silently re-ordered itself is worse than one that never did.
//
// Two rules hold across all three. NULLS GO LAST, never to zero: a course you have not
// rated is not a course you rated 0, and one with no PR on file is not one you shot
// nothing at. And the sort is only ever a re-ordering — nothing drops off the page for
// want of a value. Array.prototype.sort is stable, so ties keep the order they were added
// in rather than shuffling between renders.
// ----- Two rows, one course -----
// Importing a batch of courses from anywhere else is how a list ends up with two rows for
// one course: his spelling and the import's differ, and `course-add` only dedupes on an
// EXACT name match. Caught the day the round history landed — he already had "Mammoth
// Dunes" and the import added "Sand Valley Golf Resort — Mammoth Dunes" beside it.
//
// This only ever NAMES the pairs worth a look. It never merges and never deletes: which
// spelling survives is his call, and the rating, PR and notes on those rows are his data,
// not something to be picked between by a heuristic.
const COURSE_STOP = new Set(['golf','club','course','courses','country','the','at','of','and','cc','gc','resort']);
const courseWords = n => (n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  .split(' ').filter(w => w && !COURSE_STOP.has(w));
function courseDupes(list){
  const sub = (a, b) => a.length > 0 && a.every(w => b.includes(w));
  const out = [];
  for(let i = 0; i < list.length; i++) for(let j = i + 1; j < list.length; j++){
    const a = list[i], b = list[j];
    // Two courses at one facility are written "Facility — Course" and are genuinely two
    // rows. Whistling Straits' Straits and Irish are not a duplicate of each other, and
    // flagging them as one would train him to ignore this card.
    if(/ — /.test(a.name || '') && / — /.test(b.name || '')) continue;
    const wa = courseWords(a.name), wb = courseWords(b.name);
    if(sub(wa, wb) || sub(wb, wa)) out.push([a, b]);
  }
  return out;
}

const COURSE_SORTS = [['rating','Rating'], ['pr','PR'], ['dist','Nearest']];
function courseSortKey(){
  const k = S.settings.courseSort;
  return COURSE_SORTS.some(x => x[0] === k) ? k : 'rating';
}
function sortCourses(list, key){
  // PR reads `coursePR()`, not the typed field — a round he logged that beat his old PR
  // is a fact the app can see, and a list that sorted by the stale number while the row
  // beside it printed the new one would be the worst of both.
  const val = c => key === 'pr' ? ((p => p ? p.v : null)(coursePR(c)))
    : key === 'dist' ? courseMiles(c.name)
    : (c.rating != null ? +c.rating : null);
  // Rating counts DOWN from the best; a PR and a distance both count up from the lowest.
  const dir = key === 'rating' ? -1 : 1;
  return [...list].sort((a, b) => {
    const x = val(a), y = val(b);
    if(x == null && y == null) return 0;
    if(x == null) return 1;
    if(y == null) return -1;
    return (x - y) * dir;
  });
}
// What the current order is, what it leaves at the bottom, and — on distance — where the
// fix came from and that these are straight-line miles. Same honesty guards as Round Prep,
// which sorts the standing plans off the same location.
function courseSortNote(list, key){
  const missing = (n, what) => !n ? '' :
    ` ${n} ${n > 1 ? 'have' : 'has'} no ${what} on file, so ${n > 1 ? 'they sit' : 'it sits'} at the bottom rather than counting as a zero.`;
  if(key === 'pr'){
    const beat = list.filter(c => (p => p && p.src === 'beat')(coursePR(c))).length;
    return `<b>Best score first.</b>${missing(list.filter(c => !coursePR(c)).length, 'score')} A PR is the lowest you have typed in OR the lowest full card you have logged, whichever is better — so a round you log that beats it moves this list on its own.${
      beat ? ` <b>${beat}</b> ${beat > 1 ? 'have been beaten' : 'has been beaten'} by a card you logged.` : ''}`;
  }
  if(key === 'dist'){
    const placed = list.filter(c => courseGeo(c.name)).length;
    if(!S.here) return `Sorted by rating for now — your phone hasn't given up a location yet.<br><br>${
      placed ? `<button class="btn ghost tiny" data-action="locate">Use my location</button> — the arithmetic happens on this phone and nothing about where you are is sent anywhere.`
             : 'No course here has a location on file yet, so there is nothing to measure from.'}`;
    return `<b>Nearest first</b>, from your last location fix (${fmtDate(isoDay(new Date(S.here.ts)))}) — straight-line miles to the course, <b>not drive time</b>.${
      missing(list.length - placed, 'location')}`;
  }
  return `<b>Your rating, best first.</b>${missing(list.filter(c => c.rating == null).length, 'rating')}`;
}
function courses(){
  const played = S.courses.filter(c=>!c.bucket);
  const bucket = S.courses.filter(c=>c.bucket);
  const states = new Set(played.map(c=>c.st).filter(Boolean));
  const rated = played.filter(c=>c.rating!=null);
  const avg = rated.length ? (rated.reduce((s,c)=>s+ +c.rating,0)/rated.length).toFixed(1) : '—';
  // Distance falls back to the rating order until the phone has given up a fix — the list
  // still renders in a sensible order, and the note under it says why it isn't distance.
  const key = courseSortKey();
  const live = key === 'dist' && !S.here ? 'rating' : key;
  const sorted = sortCourses(played, live);
  // One row renderer, shared by the rankings and the duplicate check.
  // The row carries his rating, the reconciled PR and — where he has actually logged
  // cards there — how many. A PR the app read off one of those cards is marked, so a
  // number that appeared without him typing it can never look like one he did.
  const row = c => {
    const mi = courseMilesLab(c.name);
    const pr = coursePR(c), rec = courseRecord(c.name);
    return `<div class="crs" data-action="edit-course" data-id="${c.id}">
      <span class="nm">${esc(c.name)}<span class="st">${esc(c.st||'')}</span>${mi ? `<span class="mi">${mi}</span>` : ''}${
        rec ? `<span class="mi pl">${rec.n} card${rec.n === 1 ? '' : 's'}</span>` : ''}</span>
      <span class="rt">${c.rating!=null? Number(c.rating).toFixed(2) : '—'}${
        pr ? ` · PR ${esc(pr.v)}${pr.src === 'typed' ? '' : '<i class="prq" title="read off a card you logged">▪</i>'}` : ''}</span>
    </div>`;
  };
  return `
  <div class="rowgrid g3">
    <div class="stat"><div class="v">${played.length}</div><div class="l">Played</div>${
      (n => n ? `<div class="sv">${n} with cards</div>` : '')(coursesWithCards(played))}</div>
    <div class="stat"><div class="v">${states.size}</div><div class="l">States/Countries</div></div>
    <div class="stat"><div class="v">${avg}</div><div class="l">Avg rating</div></div>
  </div>

  ${(() => {
    const d = courseDupes(S.courses);
    if(!d.length) return '';
    return `<h2>Two rows, one course?</h2>
    <div class="card">
      ${d.map(pair => `<div class="dupe">${pair.map(row).join('')}</div>`).join('')}
      <p class="sm faint" style="margin-top:8px">These look like the same course under two names — usually one you added yourself and one that came in with an import. Tap the row you want to lose and <b>Delete</b> it; the other keeps its rating, PR and notes. If they really are two courses, ignore this. Two courses at one club are written <i>Facility — Course</i> and are never flagged against each other.</p>
    </div>`;
  })()}

  <h2>The rankings</h2>
  <div class="card">
    <div class="chips">${COURSE_SORTS.map(([k,l]) =>
      `<span class="chip ${k===key?'on':''}" data-action="course-sort" data-k="${k}">${l}</span>`).join('')}</div>
    ${sorted.length ? sorted.map(row).join('') : '<p class="sm">No courses yet — add your first below.</p>'}
    <p class="sm faint" style="margin-top:8px">${courseSortNote(played, key)}<br><br>Tap a course to edit its rating, PR or notes. Seeded from your course sheet — fix anything I guessed wrong.</p>
  </div>

  <h2>Bucket list</h2>
  <div class="card flat">
    ${bucket.length ? bucket.map(c=>`<div class="crs" data-action="edit-course" data-id="${c.id}">
      <span class="nm">${esc(c.name)}<span class="st">${esc(c.st||'')}</span>${
        courseMilesLab(c.name) ? `<span class="mi">${courseMilesLab(c.name)}</span>` : ''}</span><span class="rt">someday</span></div>`).join('') : '<p class="sm">Nothing queued.</p>'}
  </div>

  <h2 id="courseFormAnchor">${editingCourse ? 'Edit course' : 'Add a course'}</h2>
  ${(() => {
    // What his own cards say about this course, above the fields he types. It is READ-ONLY
    // and nothing here is written back: the rating, PR and notes below are his, and a
    // derived number quietly overwriting one is how a hand-typed field stops being worth
    // having. The one place the two meet is the PR line, which says plainly when a card
    // beat what he typed rather than changing it for him.
    if(!editingCourse) return '';
    const rec = courseRecord(editingCourse.name);
    if(!rec) return `<div class="card flat"><p class="sm faint">No rounds logged here yet.
      Play one with the live logger and this fills in with your record — plays, best, average against par —
      and your PR starts keeping itself.</p></div>`;
    const pr = coursePR(editingCourse);
    const sc = r => `${r.score}${roundVsPar(r) != null ? ` (${roundVsPar(r) > 0 ? '+' : ''}${roundVsPar(r)})` : ''}`;
    return `<div class="card">
      <div class="rdl">Your record here</div>
      <div class="rowgrid g3" style="margin-top:6px">
        <div class="stat"><div class="v">${rec.n}</div><div class="l">Rounds</div>${
          rec.live ? `<div class="sv">${rec.live} live</div>` : ''}</div>
        <div class="stat"><div class="v">${rec.best ? rec.best.score : rec.bestNine ? rec.bestNine.score : '—'}</div>
          <div class="l">Best ${rec.best ? '18' : rec.bestNine ? '9' : ''}</div>${
          rec.best && rec.bestNine ? `<div class="sv">${rec.bestNine.score} for 9</div>` : ''}</div>
        <div class="stat"><div class="v">${rec.avgVsPar == null ? '—' : `${rec.avgVsPar > 0 ? '+' : ''}${rec.avgVsPar.toFixed(1)}`}</div>
          <div class="l">Avg vs par</div></div>
      </div>
      <p class="sm" style="margin-top:8px">Last played <b>${esc(fmtDate(rec.last.date))}</b> — ${sc(rec.last)}.${
        rec.best ? ` Best round here: <b>${sc(rec.best)}</b> on ${esc(fmtDate(rec.best.date))}.` : ''}</p>
      ${pr && pr.src === 'beat' ? `<p class="sm" style="margin-top:6px"><b>Your PR field says ${esc(pr.was)}, but you have logged a ${pr.v} here.</b>
        The list uses the ${pr.v}. Your typed number is left exactly as you wrote it — change it below if you want to, or leave it.</p>`
        : pr && pr.src === 'logged' ? `<p class="sm" style="margin-top:6px">PR <b>${pr.v}</b> comes off the card you logged on ${esc(fmtDate(pr.r.date))}. Type one below only if you have beaten it somewhere I have no card for.</p>` : ''}
      <p class="sm faint" style="margin-top:6px">Read off your own cards. Nothing here overwrites what you type below.</p>
    </div>`;
  })()}
  <div class="card">
    <label>Name</label><input id="coNa" list="courseDbList" placeholder="Start typing — the directory suggests as you go" value="${esc(editingCourse?.name||'')}">
    <datalist id="courseDbList">${(typeof COURSE_DB!=='undefined'?COURSE_DB:[]).map(c=>`<option value="${esc(c.n)}">${esc(c.st)}</option>`).join('')}</datalist>
    <div class="formrow g3">
      <div><label>State</label><input id="coSt" maxlength="14" value="${esc(editingCourse?.st||'')}" placeholder="MA"></div>
      <div><label>Your rating 0–10</label><input id="coRt" inputmode="decimal" value="${editingCourse?.rating ?? ''}" placeholder="7.5"></div>
      <div><label>PR score</label><input id="coPr" inputmode="numeric" value="${editingCourse?.pr ?? ''}" placeholder="82"></div>
    </div>
    <label>Notes (the hole that ate you, local knowledge…)</label>
    <textarea id="coNo" rows="2">${esc(editingCourse?.notes||'')}</textarea>
    <div class="chips"><span class="chip ${editingCourse?.bucket?'grn':''}" id="coBucket">Bucket list</span></div>
    <div style="margin-top:10px">
      <button class="btn" data-action="save-course">${editingCourse?'Save changes':'Add course'}</button>
      ${editingCourse ? `<button class="btn ghost" data-action="cancel-edit-course">Cancel</button>
      <button class="btn burg" data-action="delete-course">Delete</button>` : ''}
    </div>
  </div>`;
}
let editingCourse = null;

// ----- Decisions -----
// The putter he plays: the one in the bag, the newest if there are two.
function gamingPutter(){
  return S.clubs.filter(c => c.cat==='putter' && c.status==='gaming')
    .sort((a, b) => (b.since || '').localeCompare(a.since || ''))[0] || null;
}
function decisions(){
  const dl = daysLeft(S.settings.returnDeadline);
  const pending = pendingReturn();
  // The putter he plays IS the decision, whatever its balance. This page used to look for a
  // zero-torque head only, so when the Spider replaced the LINK it went back to July's advice
  // to exchange it. That advice stays for the case it was written for: a toe-flow head on his
  // straight stroke, the same test the bag uses for its mismatch note.
  const putter = gamingPutter();
  const misfit = !!putter && putter.flow==='toe' && S.profile.stroke==='SBST';
  const chosen = !!putter && !misfit;
  const names = [...new Set([...S.clubs.filter(c => c.cat==='putter' && ['gaming','ordered','backup'].includes(c.status))
    .sort((a, b) => (b===putter) - (a===putter)), ...S.shortlist].map(c => c.name))];
  return `
  <button class="backlink" data-action="go" data-view="home">← Home</button>
  <div class="card">
    <h2>The putter call</h2>
    ${chosen ? `<p class="sm"><b class="good">DECIDED ✓ — ${esc(putter.name)} is in the bag${putter.since ? ` since ${esc(fmtDate(putter.since))}` : ''}.</b> ${!pending
        ? `${putter.flow==='zt' ? 'The equipment half of the left miss is settled. ' : ''}Next: the face-on clip and the 20-ball baseline to confirm the miss is gone.`
        : pending === putter
          ? `Not final though — <b>the gamer itself is still inside its return window</b> (${dl===null?'deadline unknown':dl+' days left'}). Grind it on the numbers and decide on purpose, rather than letting the window lapse or sending it back on a feeling.`
          : `Still open: the return window on the ${esc(pending.name)} (<b>${dl===null?'deadline unknown':dl+' days left'}</b>).`}</p>
      <button class="btn ghost tiny" style="margin-top:8px" data-action="putter-history" data-id="${esc(putter.id)}">Full putter history →</button>`
    : putter ? `<p class="sm">Exchange for a <b>zero-torque at 34"</b>. Demo → 10-ball test → decide. <b>${dl===null?'Deadline not set':dl+' days left'}.</b></p>`
    : '<p class="sm">No putter in the bag right now.</p>'}
  </div>

  <div class="card">
    ${fold('dec-shortlist', 'Shortlist · from your fitted top-10', chosen ? 'BEFORE YOU CHOSE' : `${S.shortlist.length} PUTTERS`, `
    <table><tr><th>Putter</th><th>Type</th><th>~$</th><th>Demoed</th></tr>
    ${S.shortlist.map((p,i)=>`<tr>
      <td><b>${esc(p.name)}</b></td><td class="sm">${esc(p.type)}</td><td>${p.price}</td>
      <td><span class="chip ${p.demoed?'grn':''}" data-action="toggle-demo" data-i="${i}">${p.demoed?'✓ yes':'not yet'}</span></td></tr>`).join('')}
    </table>`, !chosen)}
  </div>

  <h2>10-ball 5-footer test</h2>
  <div class="card">
    <p class="sm">${chosen ? 'Same green, same putt, full routine. Log every run with the putter you used:' : 'Head-to-head vs. your current putter — same green, same putt, full routine. Log every run:'}</p>
    <div class="formrow g3">
      <div><label>Putter</label><input id="tePutter" list="testPutters" placeholder="${esc(putter ? putter.name : 'Putter')}"></div>
      <div><label>Makes /10</label><input id="teMakes" inputmode="numeric" placeholder="7"></div>
      <div style="align-self:end"><button class="btn" data-action="save-test">Log run</button></div>
    </div>
    <datalist id="testPutters">
      ${names.map(n=>`<option value="${esc(n)}">`).join('')}
    </datalist>
    <label>Miss pattern / feel notes</label><input id="teNote" placeholder="e.g. both misses right — no more left!">
    ${S.tests.length ? `<table style="margin-top:12px"><tr><th>Date</th><th>Putter</th><th>Makes</th><th>Notes</th></tr>
      ${S.tests.slice().reverse().map(t=>`<tr><td>${fmtDate(t.date)}</td><td><b>${esc(t.putter)}</b></td><td><b>${esc(t.makes)}</b>/10</td><td class="sm">${esc(t.note||'')}</td></tr>`).join('')}</table>` : ''}
    ${chosen ? '' : `<div class="tipcard" style="margin-top:12px"><div class="src">Decision rule</div>
      <p class="sm">The winner needs the left miss to visibly dry up vs. your current putter — then give it 2–3 weeks before final judgment. Get the lie set flat at pickup.</p></div>`}
  </div>`;
}

// ----- Scores: history, analytics, tips -----
// Rounds arrive two ways: logged in-app (a total only) and pushed through the
// coach feed with hole-by-hole detail. Every analytic below degrades to nothing
// when `holes` is missing, so old score-only rounds never break the page.
// ----- A simulator round is a round, and it is not THIS record (Sep 11 2026) -----
// A Trackman round is real golf and real shot data, played off a perfect mat in still air
// with software greens. The USGA does not accept one for a Handicap Index, and a sim round
// of Pebble knows the real course rating and slope — so the exclusion has to be
// UNCONDITIONAL rather than something that falls out of a missing rating.
//
// `realRounds()` is the door. Everything that computes a claim about his golf reads it;
// only the round LIST and `roundView()` read `S.rounds` directly, because a sim card is
// still his card and still worth opening. Guarding here rather than at thirty call sites is
// what stops the next reader being the one that forgot.
function realRounds(){ return S.rounds.filter(r => !r.sim); }
function withHoles(){ return realRounds().filter(r => Array.isArray(r.holes) && r.holes.length); }
function roundPar(r){
  if(r.par != null) return r.par;
  if(Array.isArray(r.holes)) return r.holes.reduce((a,h) => a + (h.par || 0), 0);
  return null;
}
function roundVsPar(r){ const p = roundPar(r); return (p != null && r.score != null) ? r.score - p : null; }
// USGA score differential. On a 9-hole card the 9-hole rating/slope give a
// 9-hole differential — doubling it is the 18-hole equivalent.
function roundDiff(r){
  // Indoors never reaches the index — see realRounds(). First line, before anything else,
  // because a sim round at a rated course has everything a differential needs.
  if(r.sim) return null;
  if(r.rating == null || !r.slope || r.score == null) return null;
  const d = (113 / r.slope) * (r.score - r.rating);
  return (r.holes && r.holes.length <= 9) ? d * 2 : d;
}

// Stat snapshots pasted in from whatever app produced them (GHIN, older trackers).
// Stored as a list so an old baseline and a current read can sit side by side —
// the delta between them is worth more than either one alone. Snapshots carry
// their own sample sizes, and everything here degrades when a field is absent.
// The gamer putter's in-play date, so the app can tell which data predates it.
function putterSince(){
  const p = S.clubs.find(c => c.cat === 'putter' && c.status === 'gaming' && c.since);
  return p ? p.since : null;
}
// Whatever is currently sittable-in-a-return-window. The flag lives on the club so the
// countdown follows the gear rather than one hardcoded head — the gamer itself can be
// the thing on the clock, which is exactly the case the old Phantom-only check missed.
function pendingReturn(){
  return S.clubs.find(c => c.returnWindow && !['returned','sold'].includes(c.status)) || null;
}
// A snapshot's `coversThrough` is the last round it includes — NOT the day it was
// read off the phone, which is why the read date can't be used for this.
function statsCoverPutter(){
  const since = putterSince();
  if(!since) return true;
  return S.stats.some(s => (s.coversThrough || '') >= since)
      || S.rounds.some(r => (r.date || '') >= since);
}

function latestStats(){ return S.stats && S.stats.length ? S.stats[S.stats.length-1] : null; }
function baselineStats(){ return S.stats && S.stats.length > 1 ? S.stats[0] : null; }
function parOrBetter(g){ const s = g && g.scoring; return s ? (s.birdie||0) + (s.par||0) : null; }
// These are sums of pasted percentages, so they arrive with float dust on them
// (40.699999999999996). Never print one raw.
const pc1 = v => v == null ? '—' : `${(+v).toFixed(1)}%`;
function blowUps(g){ const s = g && g.scoring; return s ? (s.double||0) + (s.triple||0) : null; }
// Up-and-down rate: some sources give a percentage, GHIN gives a per-round count
// that only means something against how many greens were missed.
function upDownPct(g){
  if(!g) return null;
  if(g.upDownPct != null) return g.upDownPct;
  if(g.upDownsPerRound != null && g.gir != null){
    const missed = 18 * (1 - g.gir / 100);
    return missed > 0 ? (g.upDownsPerRound / missed) * 100 : null;
  }
  return null;
}

// `live` names the areas where hole-by-hole cards now carry a bigger, better-measured
// sample than this pasted snapshot does. Film is king; by the same rule, a hole you
// recorded beats a season average somebody else computed — so those tips stand down and
// the live ones on the Scores page speak instead.
function statTips(live){
  const g = latestStats(), b = baselineStats();
  const t = [];
  if(!g) return t;
  live = live || {};
  const a = g.approach, p = g.putting, ap = g.avgByPar || {}, d = g.driving;
  const nAdv = g.roundsAdvanced || g.rounds || 0, nSc = g.roundsScoring || g.rounds || 0;
  const thin = n => n < 5 ? ` (only ${n} round${n===1?'':'s'} behind this — indicative, not settled)` : '';

  // The headline when there's a baseline: where the strokes actually moved.
  if(b){
    const dPutts = (b.putts != null && g.putts != null) ? b.putts - g.putts : null;
    const dGir = (b.gir != null && g.gir != null) ? g.gir - b.gir : null;
    if(dPutts != null && dPutts >= 1.5 && dGir != null && dGir <= -3)
      t.push({ ev:'snapshot', s:'warn', src:`Then vs now · ${b.rounds || b.roundsScoring} rds → ${nSc} rds`, h:'The leak is tee-to-green',
        b:`Putts per round are DOWN ${dPutts.toFixed(1)} (${b.putts.toFixed(1)} → ${g.putts.toFixed(1)}), but greens in regulation fell ${Math.abs(dGir).toFixed(1)} points (${b.gir}% → ${g.gir}%)${b.driving && d ? ` and fairways ${b.driving.fairway}% → ${d.fairway}%` : ''}, and scoring barely moved: par-or-better ${pc1(parOrBetter(b))} → ${pc1(parOrBetter(g))}, doubles ${pc1(blowUps(b))} → ${pc1(blowUps(g))}. Whatever you saved on the greens you handed back before you got there. The strokes are tee-to-green.` });
    const dOne = (b.putting && p && b.putting.one != null && p.one != null) ? p.one - b.putting.one : null;
    if(dPutts != null && dPutts >= 1.5 && dOne != null && Math.abs(dOne) <= 2)
      t.push({ ev:'snapshot', s:'mid', src:'Read this one carefully', h:'The putting gain is partly an artefact',
        b:`Putts per round dropped ${dPutts.toFixed(1)}, but the one-putt rate is flat (${b.putting.one}% → ${p.one}%). Missing more greens mechanically lowers putts per round — you chip on and putt once instead of lagging from forty feet. So the drop is at least partly fewer greens hit, not a better stroke.` });
  }

  if(!statsCoverPutter()){
    const pn = (S.clubs.find(c => c.cat === 'putter' && c.status === 'gaming') || {}).name || 'the current putter';
    t.push({ ev:'snapshot', s:'warn', src:'Nothing measured yet', h:`No round data covers ${pn}`,
      b:`Every stat here — and every round logged — predates it. The mat tests and the stroke film are promising, but they are not scoring. Until a round is played and logged with it, its effect on your score is unmeasured, and nothing in this list should be read as a verdict on it either way. Play one, log the putts, and it becomes answerable.` });
  }

  if(a && a.short != null && !live.approach){
    const sides = (a.left || 0) + (a.right || 0);
    if(a.short >= 30 && a.short >= sides)
      t.push({ ev:'snapshot', s:'warn', src:`Approach · ${nAdv} rounds`, h:'You miss short, not sideways',
        b:`${a.short}% of approaches finish SHORT against ${a.left||0}% left, ${a.right||0}% right and ${a.long||0}% long. That is not dispersion — a scattergun misses every direction. A miss that only ever goes one way is a DISTANCE problem: the number you're clubbing to is longer than the club actually carries. Club up one when between clubs, and re-baseline your ladder to AVERAGE carry rather than your best strike. A yardage set built from your purest 7-iron comes up short all day${thin(nAdv)}.` });
  }
  const ud = upDownPct(g), udB = upDownPct(b);
  if(ud != null && ud < 30)
    t.push({ ev:'snapshot', s:'warn', src:`Short game · ${nAdv} rounds`, h:`Scrambling around ${Math.round(ud)}%`,
      b:`${g.gir != null ? `At ${g.gir}% greens you're missing about ${(18*(1-g.gir/100)).toFixed(0)} a round. ` : ''}Every miss you don't convert is a bogey at best.${udB != null ? ` And this isn't new — it was ${udB.toFixed(0)}% in the older data too, so it's a standing weakness rather than a bad patch.` : ''} With greens hit this low, up-and-down rate moves your score more than ball-striking does, and it's the cheapest thing here to practise${thin(nAdv)}.` });
  if(p && p.three != null && p.three >= 10 && !live.putting)
    t.push({ ev:'snapshot', s:'warn', src:`Putting · ${nAdv} rounds`, h:`${p.three}% three-putts or worse`,
      b:`Roughly ${(p.three/100*18).toFixed(1)} a round, against ${p.one||0}% one-putts. Three-putts are a PACE fault, not a line fault — the first putt is finishing outside gimme range. Same signature as the lag work already on your card${thin(nAdv)}.` });
  if(ap[5] != null && ap[4] != null && (ap[5] - 5) >= 0.6)
    t.push({ ev:'snapshot', s:'mid', src:`Scoring · ${nSc} rounds`, h:'Par 5s give you nothing',
      b:`Averaging ${ap[5].toFixed(2)} on par 5s — barely better relative to par than your ${ap[4].toFixed(2)} on par 4s. The textbook line is that a par 5 is where a mid-handicap gets a free run at birdie — that is general advice about mid-handicaps, not a reading of your card; the average above is yours. Decide the lay-up off your wedge ladder so the third shot is a number you own.` });
  const blow = blowUps(g);
  if(blow != null && blow >= 15)
    t.push({ ev:'snapshot', s:'warn', src:`Scoring · ${nSc} rounds`, h:`${blow}% of holes are double or worse`,
      b:`Across ${nSc} rounds, so this is the baseline rather than one bad week. Against ${g.scoring.birdie||0}% birdies, your score is decided by the bad holes, not the good ones. Taking the punch-out instead of the hero shot is worth more strokes than any swing change.` });
  return t;
}

function statsCard(){
  const g = latestStats(), b = baselineStats();
  if(!g) return '';
  const pc = v => v == null ? '—' : `${(+v).toFixed(v % 1 ? 1 : 0)}%`;
  const nm = v => v == null ? '—' : (+v).toFixed(v % 1 ? 2 : 1);
  const rows = [
    ['Par or better', parOrBetter(b), parOrBetter(g), pc, 'up'],
    ['Double or worse', blowUps(b), blowUps(g), pc, 'down'],
    ['Birdies', b && b.scoring && b.scoring.birdie, g.scoring && g.scoring.birdie, pc, 'up'],
    ['Avg · par 3', b && b.avgByPar && b.avgByPar[3], g.avgByPar && g.avgByPar[3], nm, 'down'],
    ['Avg · par 4', b && b.avgByPar && b.avgByPar[4], g.avgByPar && g.avgByPar[4], nm, 'down'],
    ['Avg · par 5', b && b.avgByPar && b.avgByPar[5], g.avgByPar && g.avgByPar[5], nm, 'down'],
    ['Greens in reg.', b && b.gir, g.gir, pc, 'up'],
    ['Fairways hit', b && b.driving && b.driving.fairway, g.driving && g.driving.fairway, pc, 'up'],
    ['Putts / round', b && b.putts, g.putts, nm, 'down'],
    ['One-putts', b && b.putting && b.putting.one, g.putting && g.putting.one, pc, 'up'],
    ['Up & down', upDownPct(b), upDownPct(g), pc, 'up'],
  ].filter(r => r[2] != null);
  const arrow = (was, now, dir) => {
    if(was == null || now == null) return '';
    const d = now - was;
    if(Math.abs(d) < 0.05) return '<span class="faint">—</span>';
    const good = dir === 'up' ? d > 0 : d < 0;
    return `<b style="color:${good ? 'var(--green)' : 'var(--burg)'}">${d > 0 ? '+' : ''}${d.toFixed(Math.abs(d) < 10 ? 1 : 0)}</b>`;
  };
  const a = g.approach;
  return `
  <h2>Tracked stats</h2>
  <div class="card">
    <table><tr><th>Metric</th>${b ? `<th>${esc(b.label || 'Then')}</th>` : ''}<th>${esc(g.label || 'Now')}</th>${b ? '<th>Δ</th>' : ''}</tr>
      ${rows.map(([k, was, now, fmt, dir]) => `<tr><td class="sm"><b>${k}</b></td>
        ${b ? `<td class="sm faint">${fmt(was)}</td>` : ''}<td><b>${fmt(now)}</b></td>
        ${b ? `<td class="sm">${arrow(was, now, dir)}</td>` : ''}</tr>`).join('')}
    </table>
    ${a && a.short != null ? `<p class="sm" style="margin-top:8px">Approach misses: <b class="warn">${a.short}% short</b> · ${a.left||0}% left · ${a.right||0}% right · ${a.long||0}% long.</p>` : ''}
    <p class="sm faint" style="margin-top:8px">
      ${b ? `<b>${esc(b.label||'Then')}</b> — ${b.rounds || b.roundsScoring} rounds${b.avgScore ? `, averaging ${b.avgScore}` : ''}. ` : ''}
      <b>${esc(g.label||'Now')}</b> — ${g.roundsScoring || g.rounds} rounds of scoring${g.roundsAdvanced && g.roundsAdvanced !== (g.roundsScoring || g.rounds) ? `, but only ${g.roundsAdvanced} with the shot-level detail, so treat greens, fairways and putts as indicative` : ''}.</p>
  </div>
  ${statsTrend()}`;
}

// Every snapshot in date order. The Then/Now table only ever shows the oldest and the
// newest, so a season that sits between them is invisible without this.
function statsTrend(){
  const list = (S.stats || []).filter(s => s.scoring || s.avgByPar);
  if(list.length < 3) return '';
  const pc = v => v == null ? '—' : `${(+v).toFixed(v % 1 ? 1 : 0)}%`;
  const nm = v => v == null ? '—' : (+v).toFixed(2);
  const ap = (s, n) => s.avgByPar && s.avgByPar[n];
  return `
  <h2>Year by year</h2>
  <div class="card">
    <table><tr><th>Span</th><th>Par+</th><th>Dbl+</th><th>P3</th><th>P4</th><th>P5</th></tr>
      ${list.map(s => `<tr>
        <td class="sm"><b>${esc(s.label || fmtDate(s.date))}</b><br><span class="faint">${s.roundsScoring || s.rounds || '—'} rds</span></td>
        <td><b>${pc(parOrBetter(s))}</b></td>
        <td><b>${pc(blowUps(s))}</b></td>
        <td class="sm">${nm(ap(s, 3))}</td>
        <td class="sm">${nm(ap(s, 4))}</td>
        <td class="sm">${nm(ap(s, 5))}</td></tr>`).join('')}
    </table>
    ${(() => {
      // Posted scores are a wider net than the scoring summary — GHIN's donut only counts
      // rounds entered hole-by-hole, so the two round counts rarely agree.
      const posted = list.filter(s => s.avgScore != null);
      return posted.length ? `<p class="sm">Posted scores — ${posted.map(s =>
        `<b>${esc(s.label || fmtDate(s.date))}</b>: ${s.roundsPosted || s.roundsScoring || s.rounds || '—'} rds, avg ${s.avgScore}${
          s.lowScore != null && s.highScore != null ? ` (${s.lowScore}–${s.highScore})` : ''}`).join(' · ')}.</p>` : '';
    })()}
    <p class="sm faint">Par+ = par or better · Dbl+ = double or worse · P3/P4/P5 = scoring average by par.
    Sample sizes and course difficulty differ year to year, so read the direction rather than the decimals.</p>
  </div>`;
}

// Best 40% of score differentials, the way a handicap index is built. Needs a few
// rounds behind it before it means anything, so it stays null until then.
function estIndex(){
  const d = realRounds().map(roundDiff).filter(v => v != null).sort((a,b) => a - b);
  if(d.length < 3) return null;
  const n = Math.max(1, Math.round(d.length * 0.4));
  return d.slice(0, n).reduce((a,b) => a + b, 0) / n;
}
// WHY THE INDEX IS OR ISN'T MOVING. An estimate that sits still after a round he logged
// looks broken, and the reason is never visible from the number: a differential needs a
// rating AND a slope AND a full nine or eighteen, and a live card only carries them if a
// rated card at that course came first or he typed them on the finish screen. So every
// place that prints the estimate can also print what it was built on and what is missing —
// an absent number that says why is worth more than one that just says nothing.
function indexBasis(){
  const scored = realRounds().filter(r => r.score != null);
  const rated = scored.filter(r => roundDiff(r) != null);
  return { n:rated.length, scored:scored.length, short:Math.max(0, 3 - rated.length),
    missing: scored.filter(r => roundDiff(r) == null && fullCard(r)).length };
}

// ----- What his own cards say about a course -----
// The course name is the join key everywhere in this app, so a record is just the rounds
// that carry it. Everything here is DERIVED — nothing is written back onto the course row,
// because his typed rating, PR and notes are his and a computed number must never quietly
// overwrite one. See `coursePR()` for how the two are reconciled.
const sameCourse = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
// How many of the courses on his list he has actually logged a card at. His course list is
// his own history and rightly bigger than what this app has seen, so the two counts sit
// together rather than one standing in for the other.
function coursesWithCards(list){
  return (list || S.courses).filter(c => courseRounds(c.name).some(r => r.score != null)).length;
}
function courseRounds(name){
  // Sim cards are out: a virtual Pebble round is not a round at Pebble, and letting one set
  // a PR or a course average would put a number he has never shot on a course he may never
  // have played. See realRounds().
  return realRounds().filter(r => sameCourse(r.course, name));
}
// A nine and an eighteen are not comparable scores, so they are kept apart rather than
// pooled into one "best" that would flatter whichever format he happened to play short.
function courseRecord(name){
  const rs = courseRounds(name).filter(r => r.score != null);
  if(!rs.length) return null;
  const holes = r => (Array.isArray(r.holes) && r.holes.length) || (r.nine ? 9 : 18);
  const full = rs.filter(r => holes(r) >= 18), nine = rs.filter(r => holes(r) < 18);
  const low = list => list.length ? list.reduce((a, r) => r.score < a.score ? r : a) : null;
  const vs = rs.map(roundVsPar).filter(v => v != null);
  return { n:rs.length, best:low(full), bestNine:low(nine), live:rs.filter(r => r.live).length,
    last: rs.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0],
    avgVsPar: vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null };
}
// His typed PR against the lowest full card he has actually logged. HIS NUMBER IS NEVER
// OVERWRITTEN — courses he played before this app existed have a PR and no card, and that
// is exactly the value of a hand-typed field. But a round he logged that BEAT it is a fact
// the app can see and he should not have to retype, so the better of the two is what the
// list shows and sorts by, and `src` says which one it came from.
function coursePR(c){
  const typed = c && c.pr != null && c.pr !== '' ? +c.pr : null;
  const rec = courseRecord(c && c.name);
  const logged = rec && rec.best ? rec.best.score : null;
  if(typed == null && logged == null) return null;
  if(logged == null) return { v:typed, src:'typed' };
  if(typed == null) return { v:logged, src:'logged', r:rec.best };
  return logged < typed ? { v:logged, src:'beat', r:rec.best, was:typed } : { v:typed, src:'typed' };
}

function scoreStats(rounds){
  const rs = rounds || withHoles();
  const mix = { eagle:0, birdie:0, par:0, bogey:0, double:0, triple:0 };
  const byPar = { 3:{n:0,over:0,red:0}, 4:{n:0,over:0,red:0}, 5:{n:0,over:0,red:0} };
  const opening = { n:0, over:0 };
  const spots = new Map();
  const tee = new Map(), app = new Map();
  // `saved` / `bogey` are the SCRAMBLE numbers (Jack's word, Aug 30 2026): of the tee shots
  // that missed the fairway, how many still scored par or better, and how many still scored
  // bogey or better. His own definition, and deliberately the mirror of up & down — that one
  // asks whether he saved the hole from off the GREEN, this asks whether he saved it from
  // off the FAIRWAY. Counted here rather than anywhere else so no second pass over the holes
  // can ever disagree with the fairway percentage sitting beside it.
  const fw = { n:0, hit:0, saved:0, bogey:0, miss:{} }, green = { n:0, hit:0, miss:{}, noshot:0 };
  // One bucket per putt count, and ZERO is its own — a hole he chipped in is not a
  // one-putt, it is a hole he never putted on, and rolling it in would flatter the number
  // this page exists to move. The four are exclusive, so their shares are directly
  // comparable and they sum to the holes that recorded a putt count.
  const putts = { holes:0, total:0, zero:0, one:0, two:0, three:0,
    lagHoles:0, gim:0, lagIn:0, lagN:0, dist:new Map(), distN:0 };
  // How much of this sample Jack logged himself, on the hole. It decides which evidence
  // badge the findings below carry and when the pasted GHIN claims stand down — see
  // EV_RANK. Counted per hole rather than per round, because a nine and an eighteen are
  // not the same amount of evidence.
  const live = { rounds:0, holes:0, fw:0, green:0, putts:0, puttDist:0 };
  let holes = 0, over = 0;
  rs.forEach(r => { if(r.live) live.rounds++; });
  rs.forEach(r => r.holes.forEach((h, i) => {
    if(h.s == null || h.par == null) return;
    const L = !!r.live;
    const d = h.s - h.par;
    holes++; over += d;
    if(L) live.holes++;
    if(d <= -2) mix.eagle++; else if(d === -1) mix.birdie++; else if(d === 0) mix.par++;
    else if(d === 1) mix.bogey++; else if(d === 2) mix.double++; else mix.triple++;
    const p = byPar[h.par];
    if(p){ p.n++; p.over += d; if(d < 0) p.red++; }
    if(i === 0){ opening.n++; opening.over += d; }
    const n = h.n ?? i + 1;
    const k = `${r.course}|${n}`;
    const e = spots.get(k) || { course:r.course, hole:n, par:h.par, n:0, over:0, notes:[] };
    e.n++; e.over += d;
    // Carried, not counted. The worst-hole finding is arithmetic; what he wrote standing
    // on the hole is the only record of why it keeps happening, and it rides along so the
    // finding can quote it rather than leave him to remember.
    if(h.note) e.notes.push({ text:h.note, date:r.date, over:d });
    spots.set(k, e);
    // Shot detail. Recorded per hole since the live logger existed; absent on the older
    // score-only cards, which is why every consumer below gates on its own sample size.
    if(h.putts != null){
      putts.holes++; putts.total += h.putts;
      if(L) live.putts++;
      if(h.putts === 0) putts.zero++; else if(h.putts === 1) putts.one++;
      else if(h.putts === 2) putts.two++; else putts.three++;
      puttTally(putts, h);
      if(puttMadeK(h)){ bagPutt(putts.dist, h); putts.distN++; if(L) live.puttDist++; }
    }
    if(h.gir != null){
      green.n++;
      if(L) live.green++;
      if(h.gir) green.hit++;
      else if(h.noshot) green.noshot++;      // charged to the tee, not the approach
      else { const g = h.gmiss || 'X'; green.miss[g] = (green.miss[g] || 0) + 1; }
    }
    if(h.fw != null){
      fw.n++;
      if(L) live.fw++;
      if(h.fw) fw.hit++;
      else {
        const g = h.fmiss || 'X'; fw.miss[g] = (fw.miss[g] || 0) + 1;
        // `d` is this hole against par, and the loop has already returned on a hole with no
        // score, so every missed fairway counted here has one. Nested, not two conditions:
        // par-or-better is a subset of bogey-or-better, and they must never drift apart.
        if(d <= 1){ fw.bogey++; if(d <= 0) fw.saved++; }
      }
    }
    if(h.tee) bagShot(tee, h.tee, h, d, TEE_OWNS(h));
    if(h.app) bagShot(app, h.app, h, d, APP_OWNS);
  }));
  const worst = [...spots.values()].filter(e => e.n >= 2)
    .sort((a,b) => (b.over / b.n) - (a.over / a.n)).slice(0, 5);
  return { rs, mix, byPar, opening, worst, holes, over, tee, app, fw, green, putts, live };
}

// Which badge a finding computed off the hole sample should wear. `live` is claimed only
// when his own live cards actually carry the sample — a round's worth of them, and at
// least half of everything counted — because a badge that says "you logged this live" over
// a number mostly made of fed-in rounds would be exactly the kind of laundering the
// evidence ranks exist to prevent.
function evOf(liveHoles, allHoles){
  return liveHoles >= 18 && liveHoles >= allHoles * 0.5 ? 'live' : 'round';
}

// Every finding carries WHERE IT CAME FROM, and the strength of that source decides the
// order it's read in. Rounds Jack logged hole by hole are the strongest thing he owns:
// he was there, he recorded it, and it is his own current game. A pasted GHIN summary is
// somebody else's arithmetic over a season that may predate the bag he's playing — still
// worth having, but it goes last. Same rule as "film is king", applied to the numbers.
// `self` is the weakest rank on purpose: a debrief is Jack telling us how the round felt,
// which is the mental tab's only available witness for anything a scorecard can't see —
// and still the first thing to give way when a card disagrees with it.
//
// `live` sits ABOVE `round` (standing instruction, Aug 19 2026). A card logged in the live
// logger was recorded ON the hole, between shots, with the bag he is playing today —
// nothing sits between the shot and the record. Everything else, however good, is one
// remove further away: typed up afterwards from memory, or fed in from a summary. So as
// soon as his live cards carry a question, they are what the app answers it from, and the
// weaker sources stand down rather than being averaged in beside them.
// `bay` sits between them (Sep 11 2026): a radar reading beats a frame counted by hand off
// a phone, and a card he actually played beats any number taken off a perfect lie. Both
// `bay` and `measured` are observations, which is why both wear a solid chip — what
// separates them is what they can see, and that is what EV_BLIND is for.
const EV_RANK = { live:0, round:1, bay:2, measured:3, snapshot:4, self:5 };
const EV_LAB = { live:'you logged this live', round:'from your rounds', bay:'measured in the bay',
  measured:'measured', snapshot:'GHIN summary', self:'your own read' };
const evTag = ev => ev ? ` <span class="ev ${ev}">${EV_LAB[ev]}</span>` : '';

// ----- The evidence disclosure (Aug 27 2026) -----
// Every finding already says where it came from; this is the door behind that badge.
// Tapping the tier chip opens EVIDENCE USED: what was counted, what it was read off, and —
// the part that matters — what this source CANNOT tell you. The first two come from the
// finding itself (its own `src` is the sample it fired on); the third is written down PER
// TIER rather than per finding, because it is a property of the source and not of the
// number: a scorecard cannot see a stroke however many holes of it there are, and a season
// summary cannot be broken back down to a hole. Nothing here is invented about a specific
// finding — a made-up limitation reads exactly like a real one, which is the whole failure
// the tier ladder exists to prevent.
//
// It is ONE `<details id=…>`, deliberately: render() reopens any open <details> carrying an
// id after a rerender(), so the open state costs no store and cannot drift out of sync.
// Reuse it wherever a finding renders — Today, the labs, the round card — so a tier is
// never explained two different ways on two screens.
const EV_SOURCE = {
  live:'Cards you logged hole by hole in the live logger — recorded on the hole, between shots, with the bag you are playing today.',
  round:'Your own scorecards, typed up after the round rather than tapped in on the hole.',
  bay:'A launch monitor in a simulator bay — radar-measured club delivery and ball launch, indoors, off a mat.',
  measured:'A measurement — film of the stroke, or a scored test.',
  snapshot:'A season summary somebody else computed, pasted in.',
  self:'Your own account of a round, written afterwards.' };
const EV_BLIND = {
  live:'A card records WHAT happened, never why. Nothing on it measures the stroke that produced it, and nothing reads the notes you wrote on it.',
  round:'One remove from the shot — written up after the round, so a hole detail is only as good as the memory of it. And a scorecard still cannot see a stroke.',
  bay:'A perfect lie, still air, no slope and nothing at stake — and the carry is a flight MODEL computed from measured launch, not a ball anyone watched land. It cannot tell you what this swing does off grass, in wind, with a score going.',
  measured:'Measured in one place on one day. Whether it holds up on the course is a different question, and this is not it.',
  snapshot:'It cannot be broken back down to a hole, and it may predate the bag you are playing. It is an average, not an event.',
  self:'Not a measurement. Nothing on a card confirms or contradicts it — it is the only witness for what a scorecard cannot see, and it is still a feel.' };
// id     unique and STABLE — the key the reopen-after-rerender works off
// label  the header text left of the chip
// ev     the tier, one of the five
// sample what was counted — pass the finding's own `src`, never a number you invented
// more   optional extra sentence about what THIS finding leaves unmeasured
function evDrawer(id, label, ev, sample, more){
  const tier = ev || 'snapshot';
  return `<details class="evdis" id="${esc(id)}">
    <summary><span class="evdl">${esc(label)}</span><span class="ev ${tier}">${esc(EV_LAB[tier] || tier)}</span></summary>
    <div class="evpanel"><b>Evidence used</b>
      <dl>${sample ? `<dt>Sample</dt><dd>${esc(sample)}</dd>` : ''}
        <dt>Source</dt><dd>${esc(EV_SOURCE[tier] || '')}</dd>
        <dt>Not measured</dt><dd>${esc(EV_BLIND[tier] || '')}${more ? ' ' + esc(more) : ''}</dd></dl>
    </div>
  </details>`;
}

// Tips fire off thresholds in the data, so they only appear once there's
// enough of it to mean anything. Each one carries the number that triggered it.
// Every finding this page can make out of hole data, computed over whatever set of cards
// it is handed and badged with where they came from. Each one carries a stable `key` so
// the same finding computed two ways can be recognised as the same finding — which is
// what lets the live-card version of it replace the all-cards version below.
function holeTips(st, EV){
  const t = [];

  // The tee-club verdict. This is the question a bag with both a driver and a mini
  // driver in it exists to answer, and it needs both clubs to have had a real run.
  const teeRun = [...st.tee.values()].filter(e => e.fwN >= 8);
  if(teeRun.length >= 2){
    const rate = e => e.fwHit / e.fwN * 100;
    const rank = teeRun.slice().sort((x, y) => rate(y) - rate(x));
    const straight = rank[0], wild = rank[rank.length - 1];
    if(rate(straight) - rate(wild) >= 15){
      const sPer = straight.over / straight.n, wPer = wild.over / wild.n;
      const scoresBetter = wPer < sPer - 0.1;
      t.push({ key:'tee-club', ev:EV, s: scoresBetter ? 'mid' : 'warn', src:`Off the tee · ${straight.fwN + wild.fwN} tee shots`,
        h:`${clubName(straight.key)} finds ${Math.round(rate(straight))}% of fairways · ${clubName(wild.key)} ${Math.round(rate(wild))}%`,
        b:`Across ${straight.fwN} and ${wild.fwN} recorded tee shots. The holes score ${sPer > 0 ? '+' : ''}${sPer.toFixed(2)} a hole with the ${clubName(straight.key)} against ${wPer > 0 ? '+' : ''}${wPer.toFixed(2)} with the ${clubName(wild.key)}. ${scoresBetter
          ? `So the wilder club is still the one that scores — the extra length is paying for the misses. Keep hitting it; this is the case AGAINST clubbing down out of fear.`
          : `So the ${clubName(wild.key)} is costing you position and buying nothing back. On the tight holes that is a free ${(wPer - sPer).toFixed(2)} a hole for taking the ${clubName(straight.key)} instead — the fairway-finder earning its slot in the bag.`}` });
    }
  }

  // The hole-measured twin of the snapshot's "you miss short". This one counts greens
  // you recorded yourself rather than an average computed elsewhere — and only the ones
  // you had a play at, because a green the drive took away can't answer a club question.
  if(st.green.n >= 18){
    const missed = st.green.n - st.green.hit;
    const real = missed - st.green.noshot;
    const top = topDir(st.green.miss);
    if(real >= 8 && top && top[1] / real >= 0.4)
      t.push({ key:'approach-dir', ev:EV, s:'warn', src:`Approach · ${real} playable misses`, h:`${Math.round(top[1] / real * 100)}% of your playable green misses go ${MISS_LAB[top[0]] || top[0]}`,
        b:`${top[1]} of ${real}${st.green.noshot ? `, after setting aside ${st.green.noshot} green${st.green.noshot === 1 ? '' : 's'} the tee shot took away` : ''}, off ${st.green.hit}/${st.green.n} greens hit. A miss that only ever goes one way is not dispersion — dispersion sprays every direction. ${top[0] === 'S'
          ? 'Short is a DISTANCE fault: the number you are clubbing to is longer than the club actually carries. Club to cover the middle-to-back of the green, and re-baseline the ladder to average carry rather than your purest strike.'
          : top[0] === 'Lg' ? 'Long is usually adrenaline or an overcorrection off a run of short ones — worth checking whether these follow your good drives.'
          : 'A one-sided miss this consistent is face-and-path, not club selection. That one belongs in the Swing lab.'}` });

    // The other half of the split: when enough greens are conceded at the tee, the
    // approach numbers are a symptom and the driving is the disease.
    if(st.green.noshot >= 4 && st.green.noshot / missed >= 0.25){
      const worst = [...st.tee.values()].filter(e => e.noshot).sort((x, y) => y.noshot - x.noshot)[0];
      t.push({ key:'greens-lost-at-tee', ev:EV, s:'warn', src:`Off the tee · ${st.green.noshot} of ${missed} green misses`, h:`${Math.round(st.green.noshot / missed * 100)}% of your green misses were lost at the tee`,
        b:`${st.green.noshot} of ${missed} missed greens came from holes where you had no realistic play once you reached the ball — the stroke was gone before the approach club came out of the bag. Approach practice cannot touch these${worst ? `, and ${clubName(worst.key)} accounts for ${worst.noshot} of them across ${worst.n} tee shots` : ''}. Compare that against the fairway percentages above: finding the short grass matters less than never being dead, and those are different bets.` });
    }
  }

  if(st.putts.holes >= 36){
    const rate = st.putts.three / st.putts.holes;
    if(rate >= 0.08)
      t.push({ key:'three-putts', ev:EV, s:'warn', src:`Putting · ${st.putts.holes} holes recorded`, h:`${st.putts.three} three-putts in ${st.putts.holes} holes`,
        b:`${(rate * 18).toFixed(1)} a round, against ${st.putts.one} one-putts and ${(st.putts.total / st.putts.holes).toFixed(2)} putts a hole overall. Three-putts are a PACE fault, not a line fault — the first putt is finishing outside gimme range. This is the live-round evidence for the standing distance-control priority, and the 30-ft ladder is what turns it into a number you can move.` });
  }

  // Out of bounds is the one miss with a fixed price on it, so it is the one finding on
  // this page that needs no interpretation at all: count them, multiply by two.
  const obT = st.fw.miss.OB || 0, obG = st.green.miss.OB || 0, obN = obT + obG;
  if(obN >= 2 && st.holes >= 18)
    t.push({ key:'ob', ev:EV, s:'warn', src:`Out of bounds · ${obN} shot${obN === 1 ? '' : 's'}`,
      h:`OB has cost you ${obN * 2} strokes across ${st.holes} holes`,
      b:`${obT ? `${obT} off the tee` : ''}${obT && obG ? ' and ' : ''}${obG ? `${obG} on a shot at the green` : ''}. Out of bounds is stroke and distance — one penalty plus replaying the shot, so every one of these is two strokes before you have a ball in play, and it does not appear anywhere in your fairway or green percentages as anything worse than an ordinary miss. That is ${(obN * 2 / st.holes * 18).toFixed(1)} strokes a round of pure penalty. The fix is never a swing fix on the day: it is the club and the start line on the holes where OB is actually in play, decided on the tee before the swing rather than after it.` });

  // LAB (Dec 20 2026): the two findings the yards-to-hole tap can make WITHOUT a baseline
  // table. Both read `approachDist()`, the same reader as the by-distance table, so a
  // finding and that table can never disagree. Neither compares a range against other
  // golfers, and neither calls the longest range "worst" — a lower hit rate from further
  // out is the normal shape, not a finding.
  const AP = approachDist((st.rs || []).flatMap(r => Array.isArray(r.holes) ? r.holes : []), ladderCarry);
  // 1. Under-clubbing: the club's own ladder carry does not reach the range he tapped.
  //    Needs a club and a green result on the hole, so a hole reaches it by evidence only.
  if(AP.fit.n >= 12 && AP.fit.under.n >= 4 && AP.fit.under.n / AP.fit.n >= 0.25){
    const u = AP.fit.under;
    t.push({ key:'app-underclub', ev:EV, s:'warn', src:`Into the green · ${AP.fit.n} shots with a yardage, a club and a green result`,
      h:`${u.n} of ${AP.fit.n} approaches: the club does not carry the yardage you tapped`,
      b:`On ${u.n} of ${AP.fit.n} the club's bag carry is short of the bottom of the range you tapped${u.short ? `, and <b>${u.short}</b> of those finished short of the green` : ''}. ${AP.fit.inr.n ? `With a club that fits the range, ${AP.fit.inr.short} of ${AP.fit.inr.n} finished short. ` : ''}Carries are today's bag numbers, not the day's, and wind, lie and slope are not on a card. The fix is on the tee of the shot: club to the middle of the range, not its front edge.` });
  }
  // 2. An inverted pair: a SHORTER range with a clearly lower hit rate than a LONGER one.
  //    That needs no outside yardstick — closer should not be worse. Six green results a
  //    side and a 20-point gap, and the widest such pair is the one stated.
  {
    const rs = AP.rows.filter(e => e.girN >= 6);
    let best = null;
    for(let i = 0; i < rs.length; i++) for(let j = i + 1; j < rs.length; j++){
      const gap = rs[j].hit / rs[j].girN - rs[i].hit / rs[i].girN;   // rows are in ladder order: i is closer
      if(gap >= 0.2 && (!best || gap > best.gap)) best = { near:rs[i], far:rs[j], gap };
    }
    if(best){
      const n = best.near, f = best.far, pc = e => Math.round(e.hit / e.girN * 100);
      t.push({ key:'app-range', ev:EV, s:'mid', tag: AD[n.k].hi != null && AD[n.k].hi <= 125 ? 'wedge-distance' : 'approach',
        src:`Into the green · ${n.girN + f.girN} shots with a tapped yardage`,
        h:`${AD[n.k].lab} yd: ${n.hit}/${n.girN} greens · ${AD[f.k].lab} yd: ${f.hit}/${f.girN}`,
        b:`You hit ${pc(n)}% of greens from ${AD[n.k].lab} yards and ${pc(f)}% from ${AD[f.k].lab}, which is further out. Closer should not be worse${n.short ? `; ${n.short} of the ${n.girN - n.hit} misses from ${AD[n.k].lab} finished short` : ''}. This is your own two ranges against each other, not a strokes-gained number, and ${n.girN} and ${f.girN} shots are small samples.` });
    }
  }

  // ---- What the length of the putt he HOLED answers that a putt count never could ----
  // A two-putt hole records where the second putt was struck from, which is where the LAG
  // finished — the only proximity measurement a scorecard can make.
  //
  // THE WARNING IS THE THREE-PUTT RATE, NOT THE PROXIMITY. A conceded lag finished inside
  // gimme range, which is true and is the best result on the ladder — but on his first two
  // live rounds twelve of fifteen second putts were given, so a proximity share built on
  // them read 100% and was measuring his partners' generosity as much as his pace. The
  // three-putt rate cannot be flattered that way: nobody concedes their way out of one. So
  // that decides the verdict, and the proximity split rides along underneath with the
  // concessions counted out loud rather than folded in silently.
  //
  // What is NOT here any more, on purpose: the 4-6 ft conversion and the inside-3 ft miss
  // count, both of which needed the distance of a putt he MISSED. The card stopped
  // recording that on Sep 8 2026, so the mat test is the short-putt number again.
  if(st.putts.lagHoles >= 8){
    const P = st.putts.dist, close = lagClose(st.putts);
    const rate = st.putts.three / st.putts.lagHoles;
    const far = ['l', 'xl', 'xxl'].reduce((a, k) => a + ((P.get(k) || {}).lag || 0), 0);
    const held = close.in - st.putts.lagIn;      // lags he actually holed out from inside 3 ft
    t.push({ key:'putt-lag', ev:EV, s: rate >= 0.15 ? 'warn' : 'good',
      src:`Putting · ${st.putts.lagHoles} holes that needed a second putt`,
      h: rate >= 0.15
        ? `${st.putts.three} three-putts — ${Math.round(rate * 100)}% of the holes you had to lag`
        : `${Math.round((1 - rate) * 100)}% of your lags get down in two`,
      b:`${rate >= 0.15
          ? `That is the open fault with a number on it: you are failing to get down in two on one lag in ${(1 / rate).toFixed(1)}. A three-putt from range is pace, not line — the first putt finishes outside gimme range and the second one is a real putt.`
          : `${st.putts.three} three-putt${st.putts.three === 1 ? '' : 's'} across ${st.putts.lagHoles} holes that needed a second putt is what good pace looks like on a scorecard.`}${
        close.n ? ` Of the ${close.n} whose finish you recorded, <b>${close.in}</b> left a putt inside three feet — but ${
          st.putts.lagIn} of those were <b>conceded</b> rather than holed${held ? ` and ${held} you actually holed out` : ''}, so read that as "the lag left a tap-in", not as a measured distance. ${
          far} finished from thirteen feet or more.` : ''} The 30-ft ladder is the drill that moves this: log shorts, spread and green speed, and watch the three-putt row rather than your total putts.` });
  }

  const blowN = st.mix.double + st.mix.triple;
  const blowShots = st.mix.double * 2 + st.mix.triple * 3;
  const share = st.over > 0 ? blowShots / st.over : 0;
  if(blowN && share >= 0.25) t.push({ key:'doubles', ev:EV, s:'warn', src:'Biggest single lever', h:'Doubles are your gap',
    b:`${blowN} holes of double bogey or worse across ${st.holes} played — that's ${blowShots} strokes, ${Math.round(share*100)}% of everything you've lost to par. Eliminating blow-ups is worth more than any extra birdies: par golf with zero doubles beats birdie golf with four. On a hole that starts badly, take the punch-out and the bogey instead of the hero shot.` });
  if(st.opening.n >= 3){
    const avg = st.opening.over / st.opening.n;
    if(avg >= 0.8) t.push({ key:'opening', ev:EV, s:'warn', src:'Cheapest fix on the list', h:'Your opening hole is a leak',
      b:`${st.opening.over > 0 ? '+' : ''}${st.opening.over} across ${st.opening.n} opening holes — ${avg.toFixed(1)} a hole before you've settled. That's a warm-up problem, not a swing problem. Prime the feel before the first tee (slow one-handed reps, then blend to two hands) rather than hunting for it on the 4th.` });
  }
  const p3 = st.byPar[3], p4 = st.byPar[4], p5 = st.byPar[5];
  // A par 3 takes the driver out of your hands, so it should be clearly your best
  // scoring hole. Parity with the par 4s is itself the finding.
  // A handful of par 3s at one course must not outvote a season of them.
  const bp = (latestStats() || {}).avgByPar;
  const bigSampleSaysFine = bp && bp[3] != null && bp[4] != null && (bp[3] - 3) < (bp[4] - 4) * 0.9;
  if(!bigSampleSaysFine && p3.n >= 6 && p4.n >= 6 && (p3.over / p3.n) >= (p4.over / p4.n) * 0.9) t.push({ key:'par-3s', ev:EV, s:'warn', src:'Where it points', h:'Par 3s are no better than your par 4s',
    b:`+${(p3.over/p3.n).toFixed(2)} a hole on par 3s against +${(p4.over/p4.n).toFixed(2)} on par 4s. There's no driver on a par 3 and no second shot to recover with, so it should be comfortably your best hole type — level with the par 4s means the tee shot itself isn't finding greens. That's iron control, not driving. Club to cover the front edge rather than to reach the pin.` });
  if(p5.n >= 4 && p5.red === 0) t.push({ key:'par-5s', ev:EV, s:'mid', src:'Missing offense', h:'No birdies on par 5s',
    b:`${p5.n} par-5 holes played, zero under par. The textbook line is that par 5s are where a mid-handicap makes his money — general advice about mid-handicaps, not something read off your holes; the count above is yours. Decide the lay-up off your wedge ladder so the third shot is a NUMBER you own rather than whatever's left${wedgeCarries() && ` — ${wedgeCarries()}`}.` });
  const w = st.worst[0];
  if(w && (w.over / w.n) >= 1.5) t.push({ key:'worst-hole', ev:EV, s:'warn', src:'One hole', h:`${esc(w.course)} hole ${w.hole} is eating you`,
    b:`+${w.over} across ${w.n} plays on a par ${w.par} — ${(w.over/w.n).toFixed(1)} a go. One hole played a handful of times shouldn't cost this much. Next time you see it, play it as a bogey hole on purpose and take the trouble out of the equation.${
      (w.notes || []).length ? ` You wrote on it: ${w.notes.slice(-2).map(x => `&ldquo;${esc(x.text)}&rdquo; <span class="faint">${fmtDate(x.date)}</span>`).join(' · ')} — that is the part the number can't tell you.` : ''}` });
  const parRate = (st.mix.par + st.mix.birdie + st.mix.eagle) / st.holes;
  if(parRate >= 0.4) t.push({ key:'pars', ev:EV, s:'good', src:'Protect this', h:'You make a lot of pars',
    b:`${Math.round(parRate*100)}% of holes played at par or better. The base game is there — the scoring gap is the tail, not the average.` });
  return t;
}

// LIVE CARDS TAKE PRECEDENCE (standing instruction, Aug 19 2026). Where the rounds Jack
// logged on the course can make a finding on their own, that finding is computed FROM
// THEM — not from them averaged in with cards typed up afterwards — and it replaces the
// all-cards version of the same finding rather than sitting next to it. Where they can't
// yet, the full sample still speaks and the badge says so, so nothing is ever lost by
// preferring the better evidence: the worst case is the answer he had before.
//
// Below the hole findings sit the GHIN summaries, and those stand down entirely on the
// two questions his own holes now answer better.
function scoreTips(st){
  // Two rounds' worth of recorded greens/putts is enough to outrank a pasted average —
  // and MOST OF ONE ROUND is enough when he logged it live, because that card was recorded
  // on the hole with the bag he is playing now, which is more than a season average can
  // claim however many rounds are behind it.
  const t = statTips({ approach: st.green.n >= 36 || st.live.green >= 14,
                       putting: st.putts.holes >= 36 || st.live.putts >= 14 });
  if(!st.holes) return t;
  const all = holeTips(st, 'round');
  // One live round is not a season, but it is enough for the findings whose own gates it
  // clears — and those gates are what stop a thin sample speaking in the first place.
  const lv = st.live.holes >= 18 && st.live.holes < st.holes
    ? holeTips(scoreStats(st.rs.filter(r => r.live)), 'live') : null;
  if(lv){
    const spoken = new Set(lv.map(x => x.key));
    t.push(...lv, ...all.filter(x => !spoken.has(x.key)));
  } else {
    // No separate live read to make — either the live cards are too thin to clear any gate
    // on their own, or they ARE every card, in which case the whole page is live evidence.
    const ev = evOf(st.live.holes, st.holes);
    t.push(...(ev === 'live' ? all.map(x => Object.assign({}, x, { ev })) : all));
  }
  return t.sort((a, b) => EV_RANK[a.ev || 'snapshot'] - EV_RANK[b.ev || 'snapshot']);
}

const missSplit = m => Object.entries(m).sort((x, y) => y[1] - x[1])
  .map(([k, v]) => `${v} ${MISS_LAB[k] || k}`).join(' · ');

// The club tables. These are the sections the live logger exists to fill: they stay
// invisible until a round has actually been logged with the club recorded, and the
// approach table waits for a bigger sample because that row is optional to fill in.
function clubTables(st){
  const tee = [...st.tee.values()].sort((a, b) => b.n - a.n);
  const app = [...st.app.values()].filter(e => e.girN).sort((a, b) => b.n - a.n);
  const appTotal = app.reduce((a, e) => a + e.n, 0);
  const pct = (n, d) => d ? `${Math.round(n / d * 100)}%` : '—';
  return `
  ${tee.length ? `<h2>Off the tee · by club</h2>
  <div class="card">
    <table><tr><th>Club</th><th>Tees</th><th>Found it</th><th>Dead</th><th>OB</th><th>Per hole</th></tr>
      ${tee.map(e => {
        // Par 3s have no fairway to hit, so the green is that tee shot's own result.
        const par3 = !e.fwN && e.girN;
        const n = par3 ? e.girN : e.fwN, hit = par3 ? e.girHit : e.fwHit;
        return `<tr>
        <td class="sm"><b>${esc(clubName(e.key))}</b>${par3 ? '<br><span class="sm faint">par 3s</span>' : ''}
          ${(m => m ? `<br><span class="sm faint">${m}</span>` : '')(missSplit(par3 ? e.girMiss : e.fwMiss))}</td>
        <td>${e.n}</td>
        <td>${n ? `<b>${pct(hit, n)}</b><span class="sm faint"> ${hit}/${n}${par3 ? ' grn' : ''}</span>` : '<span class="faint">—</span>'}</td>
        <td>${e.noshot ? `<b style="color:var(--burg)">${e.noshot}</b><span class="sm faint"> ${pct(e.noshot, e.n)}</span>` : '<span class="faint">—</span>'}</td>
        ${(ob => `<td>${ob ? `<b style="color:var(--burg)">${ob}</b><span class="sm faint"> ${ob * 2} str</span>` : '<span class="faint">—</span>'}</td>`)((e.fwMiss.OB || 0) + (e.girMiss.OB || 0))}
        <td><b style="color:${e.over / e.n >= 1 ? 'var(--burg)' : e.over / e.n <= 0.5 ? 'var(--green)' : 'var(--ink)'}">${e.over > 0 ? '+' : ''}${(e.over / e.n).toFixed(2)}</b></td></tr>`;
      }).join('')}
    </table>
    <p class="sm faint" style="margin-top:8px">"Found it" is fairways for a club hit off a par 4 or 5, and greens for one hit off a par 3 — on a par 3 the tee shot is the approach, so the green is its own result. <b>"Dead"</b> is the holes it left you no play at the green, which convicts a club far better than a fairway percentage: most rough is playable and none of these were. <b>"OB"</b> is out of bounds with that club and what it cost — two strokes each, stroke and distance — because a club that finds the fairway two thirds of the time and goes OB with the rest is not the club the percentage makes it look like. "Per hole" is your score against par on the holes you hit that club — a club that finds more fairways but scores no better is not saving you anything, and that comparison is the whole point of this table.</p>
  </div>` : ''}

  ${appTotal >= 10 ? `<h2>Into the green · by club</h2>
  <div class="card">
    <table><tr><th>Club</th><th>Shots</th><th>Greens</th><th>Misses</th><th>Per hole</th></tr>
      ${app.map(e => `<tr>
        <td class="sm"><b>${esc(clubName(e.key))}</b></td>
        <td>${e.n}</td>
        <td><b>${pct(e.girHit, e.girN)}</b><span class="sm faint"> ${e.girHit}/${e.girN}</span></td>
        <td class="sm">${missSplit(e.girMiss) || '—'}</td>
        <td><b>${e.over > 0 ? '+' : ''}${(e.over / e.n).toFixed(2)}</b></td></tr>`).join('')}
    </table>
    <p class="sm faint" style="margin-top:8px">Approach club is the optional row in the live logger, so this counts only the shots where you tapped it in.</p>
  </div>` : ''}`;
}

// Putting by distance. One question per column, and they share an axis because they share
// a field: the length of the putt he HOLED. What that length means depends on how many
// putts the hole took, which is why the two columns are counted apart rather than summed —
// a putt holed first time is a CONVERSION from that range, and a putt holed second is
// where the LAG left him. There is no make rate here and there is not meant to be: a card
// only carries a distance for the putts that went in, so a rate over them could only climb
// (see the note by `puttMadeK`). The short-putt conversion is the 5-ft mat test's job.
function puttDistTable(P, note){
  const rows = puttRows(P.dist);
  if(!rows.length && !P.lagIn) return '';
  const pct = (n, d) => d ? `${Math.round(n / d * 100)}%` : '—';
  // The population a proximity share is taken of is the holes whose lag finish is KNOWN —
  // a made distance, or a concession, which is a finish (inside gimme range) and not a gap.
  // Numerator and denominator come off the same set, so the rate cannot exceed 100%.
  const lagN = P.lagN || 0, close = lagClose(P);
  return `
  <h2>Putting · by distance</h2>
  <div class="card">
    <table><tr><th>From</th><th>Holed</th><th>One-putt</th><th>Lag left you here</th></tr>
      ${rows.map(e => `<tr>
        <td class="sm"><b>${esc(PD[e.k].lab)}</b><span class="sm faint"> ft</span></td>
        <td>${e.made ? `<b>${e.made}</b>` : '<span class="faint">—</span>'}</td>
        <td class="sm">${e.one || '<span class="faint">—</span>'}</td>
        <td>${e.lag ? `<b>${e.lag}</b>${lagN ? `<span class="sm faint"> ${pct(e.lag, lagN)}</span>` : ''}`
          : '<span class="faint">—</span>'}</td></tr>`).join('')}
      ${P.lagIn ? `<tr><td class="sm"><b>given</b><span class="sm faint"> inside</span></td>
        <td><span class="faint">—</span></td><td class="sm"><span class="faint">—</span></td>
        <td><b>${P.lagIn}</b>${lagN ? `<span class="sm faint"> ${pct(P.lagIn, lagN)}</span>` : ''}</td></tr>` : ''}
    </table>
    ${(() => {
      // Two populations, and each carries its own denominator out loud. The lags with a
      // known finish are a subset of the holes that needed a second putt — cards logged
      // before the distances existed have the hole but not the length — so pairing a
      // count off one with a total off the other would read as a rate and be neither.
      const bits = [];
      // The three-putt count leads, because it is the half nobody can concede his way out
      // of. The proximity share follows with the conceded ones named — see the note in
      // `holeTips()`: fold them in silently and this line reads 100% on a card where his
      // partners simply gave everything short.
      if(P.three && P.lagHoles) bits.push(`<b>${P.three} of ${P.lagHoles}</b> holes that needed a second putt still took three`);
      if(close.n) bits.push(`<b>${close.in} of ${close.n}</b> recorded lags (${pct(close.in, close.n)}) left a putt inside three feet${
        P.lagIn ? `, ${P.lagIn} of them conceded rather than holed` : ''}`);
      return bits.length ? `<p class="sm" style="margin-top:8px">${bits.join(' · ')}. That is distance control stated as a proximity number rather than as a putt count, and it is the row the 30-ft ladder drill is supposed to move.</p>` : '';
    })()}
    ${P.gim ? `<p class="sm" style="margin-top:8px"><b>${P.gim} first putt${P.gim === 1 ? ' was' : 's were'} given.</b> Those are out of the Holed column entirely rather than counted as made — a putt nobody made you hit is not a putt you made, and the one number this project cannot afford to flatter is the short one.</p>` : ''}
    <p class="sm faint" style="margin-top:8px">${note || `<b>Holed</b> is every putt that went in from that range. <b>One-putt</b> is the ones you holed first time — a conversion. <b>Lag left you here</b> is where the hole's second putt was struck from, which is a proximity reading and the pace question. There is no make rate by distance: the card records how long the putt you HOLED was, so the ones you missed carry no distance to count against it.`}</p>
  </div>`;
}

// The quick-entry card. It lives at the BOTTOM of Scores — rounds are the input to this
// page, so the form belongs with them rather than in Coach, which reads them. Shared with
// the empty state, because a page that has no rounds is exactly where the form matters most.
function logRoundCard(){
  return `
  <h2 id="round-log">Log a round · 60 seconds</h2>
  <div class="card">
    <div class="formrow g3">
      <div><label>Score</label><input id="rdScore" inputmode="numeric" placeholder="84"></div>
      <div><label>Putts</label><input id="rdPutts" inputmode="numeric" placeholder="34"></div>
      <div><label>Date</label><input id="rdDate" type="date" value="${today()}"></div>
    </div>
    <label>Course</label>
    <input id="rdCourse" list="courseList" placeholder="Start typing…">
    <datalist id="courseList">${S.courses.map(c=>`<option value="${esc(c.name)}">`).join('')}</datalist>
    <label>What gave you trouble? (tap all that apply)</label>
    <div class="chips" id="troubleChips">
      ${TROUBLES.map(([k,lab])=>`<span class="chip" data-trouble="${k}">${lab}</span>`).join('')}
    </div>
    <label>Anything else</label>
    <textarea id="rdNote" rows="2" placeholder='"Wind got me on the back nine…"'></textarea>
    <div style="margin-top:10px"><button class="btn" data-action="save-round">Save round → Coach updates</button></div>
    <p class="sm faint" style="margin-top:8px">Hole-by-hole detail is what powers everything on this page — send Claude a GHIN round summary and it lands with every hole.</p>
    <div class="linkrow" data-action="live-new" style="border-bottom:none">
      <span class="sm"><b>${S.live ? 'Resume your live round' : 'Or play it live, hole by hole'}</b> — every detail, no typing</span><span class="arr">→</span></div>
  </div>`;
}

function scores(){
  // Two lists on purpose: `all` is what the page COUNTS (outdoor cards only — see
  // realRounds()), `list` is what it SHOWS. A sim round is still his card and still opens;
  // it just never moves an average, a best, or the trend line.
  const all = realRounds().slice().sort((a,b) => (a.date || '').localeCompare(b.date || ''));
  const list = S.rounds.slice().sort((a,b) => (a.date || '').localeCompare(b.date || ''));
  const simN = list.length - all.length;
  if(!list.length) return `
  <div class="card">
    <h2>No rounds yet</h2>
    <p class="sm">Log one below, or send Claude your GHIN round summaries and they'll land here with the hole-by-hole detail — which is what unlocks the analytics: scoring mix, par-3/4/5 splits, your worst holes, and tips built from your own numbers.</p>
  </div>
  ${logRoundCard()}`;
  const st = scoreStats();
  const tips = scoreTips(st);
  const idx = estIndex();
  const vs = all.map(roundVsPar).filter(v => v != null);
  const best = all.filter(r => roundVsPar(r) != null).sort((a,b) => roundVsPar(a) - roundVsPar(b))[0];
  const pct = n => st.holes ? (n / st.holes * 100) : 0;
  const bar = [['birdie','Birdie or better',st.mix.eagle+st.mix.birdie],['par','Par',st.mix.par],
               ['bogey','Bogey',st.mix.bogey],['double','Double+',st.mix.double+st.mix.triple]];
  return `
  <div class="rowgrid g3">
    <div class="stat"><div class="v">${all.length}</div><div class="l">Rounds</div></div>
    <div class="stat"><div class="v">${st.holes || '—'}</div><div class="l">Holes analysed</div></div>
    <div class="stat"><div class="v">${idx != null ? idx.toFixed(1) : '—'}</div><div class="l">Est. index</div>${
      (b => `<div class="sv">${b.n} rated card${b.n === 1 ? '' : 's'}</div>`)(indexBasis())}</div>
  </div>

  ${(() => {
    // An estimate that does not move after a round he logged looks broken, and the reason
    // is never visible from the number: a differential needs a rating, a slope and a full
    // nine or eighteen. So the page says which of his cards can produce one and which
    // cannot, and what to do about the ones that cannot — the same rule the tiles follow,
    // that an absent number explains itself rather than rendering a dash and stopping.
    const b = indexBasis();
    if(!b.scored) return '';
    return `<div class="card flat"><p class="sm">${
      idx != null ? `Estimated index off the best 40% of <b>${b.n}</b> rated card${b.n === 1 ? '' : 's'}, the way an index is built.`
        : b.n ? `<b>${b.n} of your cards carr${b.n === 1 ? 'ies' : 'y'} a rating</b> — the estimate starts at three.`
              : `<b>None of your cards carry a course rating yet</b>, so there is no estimated index to show.`}${
      b.missing ? ` <b>${b.missing}</b> full card${b.missing === 1 ? '' : 's'} of yours ${b.missing === 1 ? 'has' : 'have'} no rating and slope on ${b.missing === 1 ? 'it' : 'them'} — tap the round and tell Claude which tees you played, or tap the tees on the finish screen next time if the course card is on file.` : ''}</p></div>`;
  })()}

  ${vs.length > 1 ? `<div class="card">
    <div class="charttile"><div class="lab">Score vs par · by round</div>
      <div style="color:var(--gtext)">${spark(all.map(roundVsPar).filter(v => v != null))}</div>
      <div class="sub">${best ? `Best: ${esc(best.course || 'round')} ${best.score} (${roundVsPar(best) > 0 ? '+' : ''}${roundVsPar(best)}) · ${fmtDate(best.date)}` : ''}</div></div>
  </div>` : ''}

  ${st.holes ? `
  <h2>Scoring mix · ${st.holes} holes</h2>
  <div class="card">
    <div class="mixbar">${bar.filter(b => b[2]).map(b => `<span class="${b[0]}" style="width:${pct(b[2])}%"></span>`).join('')}</div>
    <table style="margin-top:10px"><tr><th>Result</th><th>Holes</th><th>Share</th></tr>
      ${bar.map(b => `<tr><td class="sm"><b>${b[1]}</b></td><td>${b[2]}</td><td class="sm">${pct(b[2]).toFixed(0)}%</td></tr>`).join('')}
    </table>
    <p class="sm faint" style="margin-top:8px">Total ${st.over > 0 ? '+' : ''}${st.over} over ${st.holes} holes · ${(st.over/st.holes).toFixed(2)} a hole.</p>
  </div>

  <h2>By par</h2>
  <div class="card">
    <table><tr><th>Par</th><th>Holes</th><th>Over</th><th>Per hole</th><th>Under</th></tr>
      ${[3,4,5].filter(p => st.byPar[p].n).map(p => { const d = st.byPar[p]; return `<tr>
        <td><b>Par ${p}</b></td><td>${d.n}</td><td>${d.over > 0 ? '+' : ''}${d.over}</td>
        <td><b style="color:${d.over/d.n >= 1 ? 'var(--burg)' : d.over/d.n <= 0.5 ? 'var(--green)' : 'var(--ink)'}">${(d.over/d.n).toFixed(2)}</b></td>
        <td class="sm">${d.red || '—'}</td></tr>`; }).join('')}
    </table>
    ${st.opening.n >= 2 ? `<p class="sm" style="margin-top:8px">Opening hole of each round: <b>${st.opening.over > 0 ? '+' : ''}${st.opening.over}</b> across ${st.opening.n} starts · ${(st.opening.over/st.opening.n).toFixed(1)} a hole.</p>` : ''}
  </div>` : `<div class="card"><p class="sm faint">Hole-by-hole detail unlocks the scoring mix, the par splits and the tips. Send Claude your GHIN round summaries and they'll be filled in.</p></div>`}

  ${clubTables(st)}

  ${st.green.n || st.fw.n || st.putts.holes ? `<h2>Where the misses go</h2>
  <div class="card">
    <table><tr><th>Recorded</th><th>Hit</th><th>Rate</th><th>Misses</th></tr>
      ${st.fw.n ? `<tr><td class="sm"><b>Fairways</b></td><td>${st.fw.hit}/${st.fw.n}</td>
        <td><b>${Math.round(st.fw.hit / st.fw.n * 100)}%</b></td>
        <td class="sm">${missSplit(st.fw.miss) || '—'}</td></tr>` : ''}
      ${st.green.n ? `<tr><td class="sm"><b>Greens</b></td><td>${st.green.hit}/${st.green.n}</td>
        <td><b>${Math.round(st.green.hit / st.green.n * 100)}%</b></td>
        <td class="sm">${missSplit(st.green.miss) || '—'}</td></tr>` : ''}
    </table>
    ${st.green.noshot ? `<p class="sm" style="margin-top:8px"><b>${st.green.noshot} of the ${st.green.n - st.green.hit} missed greens were conceded at the tee</b> — no play at the green by the time you reached the ball. They're left out of the miss directions above, because they answer a driving question rather than a club one.</p>` : ''}
    ${st.putts.holes ? `<p class="sm" style="margin-top:8px"><b>Putting</b> — ${st.putts.one} one-putts and ${st.putts.three} three-putts across ${st.putts.holes} recorded holes · ${(st.putts.total / st.putts.holes).toFixed(2)} a hole, ${(st.putts.total / st.putts.holes * 18).toFixed(1)} a round.</p>` : ''}
    <p class="sm faint" style="margin-top:8px">Counted hole by hole from your own cards — not an average computed somewhere else.</p>
  </div>` : ''}

  ${approachDistTable(withHoles().flatMap(r => r.holes))}

  ${puttDistTable(st.putts)}

  ${st.worst.length ? `<h2>Holes that cost you most</h2>
  <div class="card">
    <table><tr><th>Course</th><th>Hole</th><th>Par</th><th>Plays</th><th>Avg</th></tr>
      ${st.worst.map(w => `<tr><td class="sm">${esc(w.course || '—')}</td><td><b>${w.hole}</b></td><td>${w.par}</td><td>${w.n}</td>
        <td><b style="color:var(--burg)">+${(w.over/w.n).toFixed(1)}</b></td></tr>`).join('')}
    </table>
    <p class="sm faint" style="margin-top:8px">Holes played at least twice, worst average first.</p>
  </div>` : ''}

  ${tips.length ? `<h2>How to improve</h2>
  <div class="card">
    ${tips.map(t => `<div class="tipcard ${t.s === 'good' ? 'green' : ''}">
      <div class="src">${esc(t.src)}${evTag(t.ev)}</div><h4>${t.h}</h4><p class="sm">${t.b}</p></div>`).join('')}
    <p class="sm faint">Strongest evidence first: the rounds you logged live on the course, then the rest of your cards, then the GHIN summaries — and a summary claim stands down entirely once your own holes can answer it. These change as the data does.</p>
  </div>` : ''}

  ${statsCard()}

  <h2>Every round</h2>
  <div class="card">
    <div class="tscroll"><table><tr><th>Date</th><th>Course</th><th>Tees</th><th>Score</th><th>vs par</th><th>Putts</th></tr>
      ${list.slice().reverse().map(r => { const v = roundVsPar(r); return `<tr data-action="open-round" data-i="${S.rounds.indexOf(r)}" style="cursor:pointer">
        <td style="white-space:nowrap">${fmtDate(r.date)} <span class="faint rgo">▸</span></td>
        <td class="sm rtxt">${esc(r.course || '—')}${r.nine ? ` <span class="faint">${r.nine === 'F' ? 'front' : 'back'}</span>` : ''}${
          r.live ? ' <span class="ev live">live</span>' : ''}${
          r.sim ? ` <span class="ev bay">${r.trackmanHandicapRound ? 'TM HCP' : 'sim'}</span>` : ''}</td>
        <td class="sm rtxt">${esc(r.tees || '—')}</td>
        <td><b>${esc(r.score ?? '—')}</b></td>
        <td class="sm">${v == null ? '—' : `<b style="color:${v > 5 ? 'var(--burg)' : v <= 2 ? 'var(--green)' : 'var(--ink)'}">${v > 0 ? '+' : ''}${v}</b>`}</td>
        <td class="sm">${esc(r.putts ?? '—')}</td></tr>`; }).join('')}
    </table></div>
    <p class="sm faint" style="margin-top:8px">Tap any round for the hole-by-hole card and its own breakdown.${
      st.live.rounds ? ` <b>${st.live.rounds}</b> of these you logged live, hole by hole — ${st.live.holes} of the ${st.holes} holes analysed above. Those are the cards everything here speaks from first.` : ''}${
      simN ? ` <b>${simN}</b> ${simN === 1 ? 'is a round' : 'are rounds'} played indoors on a simulator — listed here and counted in nothing above, because a mat is not turf and the greens were software.` : ''}${
      all.some(r => r.note) ? ` Latest note: "${esc(all.filter(r=>r.note).slice(-1)[0].note)}"` : ''}</p>
  </div>

  ${(() => {
    // EVERY note he has written, newest first. Until now a note was only visible inside
    // the round card it was written on, which made the one field that records WHY the
    // hardest thing on the page to find. They are quoted, never parsed: free text reaches
    // the app's logic by being handed back where it applies — this list, the finding it
    // belongs to, and the tee box he wrote it on — not by being scanned for keywords,
    // which would be inference wearing a measurement's badge.
    const notes = [];
    // Indexed against S.rounds because the row opens that card — but a sim round's notes
    // are not "what you wrote on the course", so they are skipped rather than filtered out
    // of the array, which would shift every index after them.
    S.rounds.forEach((r, i) => { if(r.sim) return;
      (Array.isArray(r.holes) ? r.holes : []).forEach(h => {
        if(h && h.note) notes.push({ r, i, n:h.n, text:h.note });
      }); });
    if(!notes.length) return '';
    notes.sort((a, b) => (b.r.date || '').localeCompare(a.r.date || '') || b.i - a.i);
    const show = notes.slice(0, 12);
    return `<h2>What you wrote on the course</h2>
    <div class="card">
      <dl class="holenotes">${show.map(x => `<dt data-action="open-round" data-i="${x.i}" style="cursor:pointer">${esc(x.n)}</dt>
        <dd data-action="open-round" data-i="${x.i}" style="cursor:pointer">${esc(x.text)}
          <span class="sm faint">— ${esc(x.r.course || 'your round')}${x.r.nine ? ` ${x.r.nine === 'F' ? 'front' : 'back'}` : ''} · ${fmtDate(x.r.date)}</span></dd>`).join('')}</dl>
      <p class="sm faint" style="margin-top:8px">${notes.length > show.length ? `The newest ${show.length} of ${notes.length}. ` : ''}Written on the hole itself, while you could still see the shot — the only part of a card that remembers <b>why</b>. Tap one to open its round. Play that hole again and the note comes back to you on the tee.</p>
    </div>` ;
  })()}

  ${logRoundCard()}`;
}

// ----- The prep loop, closed (Aug 20 2026) -----
// A course plan's per-hole notes only ever travelled ONE WAY: onto the tee, through the
// live logger. Nothing ever came back afterwards to ask whether the call was taken or
// whether it worked — which made the per-hole research the single biggest write-only file
// in the app. The record fed the plan (`holeRecord()` prints his history on the hole card);
// the plan never fed the record.
//
// This joins a played card to the plan covering that course, hole by hole: what the plan
// called, what he actually hit, where the ball finished, what it scored.
//
// It counts only STRUCTURED fields — `club` (carry-ladder keys the call names) and
// `avoidDir` (a DIRS code) — and never the prose. The prose is quoted BESIDE the result,
// which needs no interpretation, but "the plan said avoid right" is a claim and a claim
// gets a field. The existing plans prove why: `avoid` reads "*Right*. That is where you
// had no play" on one hole and "The long second" on another, and only one of those two
// words is a direction. Same rule as a hole note — carried, not parsed.
// A plan's authoring date lives in its feed id, same as everywhere else in the app.
const planWritten = b => { const m = /(20\d{2})(\d{2})(\d{2})/.exec((b && b.id) || '');
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null; };
function planHeld(r){
  const plan = liveBriefing(r);
  if(!plan || !Array.isArray(plan.holes) || !plan.holes.length) return null;
  const rows = [];
  (Array.isArray(r.holes) ? r.holes : []).forEach(h => {
    const hn = h && h.s != null && h.par != null ? briefHole(plan, h.n) : null;
    if(!hn) return;
    const warned = DIRS.includes(hn.avoidDir) ? hn.avoidDir : null;
    rows.push({ h, hn, lab: hn.playAs || 'Tee', call: hn.play || hn.note || '',
      // Was the call taken? Answerable only where the plan names the clubs it meant.
      onPlan: Array.isArray(hn.club) && hn.club.length && h.tee ? hn.club.includes(clubKey(h.tee)) : null,
      // Did the warned miss actually happen? Only where the plan names a direction.
      // `avoidOn` scopes the warning to the shot it was about — a tree down the right of
      // the fairway and a bunker short of the green are different warnings, and counting
      // either finish against either warning would inflate the hit rate. Omitted = either.
      warned, hit: !warned ? null
        : hn.avoidOn === 'tee' ? h.fmiss === warned
        : hn.avoidOn === 'green' ? h.gmiss === warned
        : (h.fmiss === warned || h.gmiss === warned),
      d: h.s - h.par });
  });
  if(!rows.length) return null;
  const took = rows.filter(x => x.onPlan !== null), warn = rows.filter(x => x.warned);
  const onN = took.filter(x => x.onPlan).length;
  // WHOSE CALL THE RATE IS ABOUT. Once he has overruled a hole, `briefHole()` hands back
  // HIS club, so the took-the-call rate is measured against his own pick — which is right,
  // because that is the call he carried to the tee. It stops being right the moment the
  // page still calls it the plan's, so the number says how many were his.
  const sum = { mine: took.filter(x => x.hn.yours).length,
    n:rows.length, took:took.length, onN,
    onOver: took.filter(x => x.onPlan).reduce((a, x) => a + x.d, 0),
    offOver: took.filter(x => !x.onPlan).reduce((a, x) => a + x.d, 0),
    warn:warn.length, warnHit: warn.filter(x => x.hit).length,
    over: rows.reduce((a, x) => a + x.d, 0) };
  // A plan only TESTS a round it predates. The Sterling Farms plan was written the same
  // day off this very card — it describes the round, it did not predict it, and calling
  // that "the plan held up" would be marking my own homework. The block says which it is.
  //
  // A feed id carries a DAY and not a time, so a plan written the morning of a round and
  // one written up from its card that evening are indistinguishable here. Not grading
  // either is right — under-claiming is the safe failure — but the COPY must not assert
  // the round was among the plan's sources when nothing knows that. `sameDay` and
  // `undated` exist so the card can say which of the three cases it is in.
  const w = planWritten(plan);
  return { plan, rows, sum, retro: !w || !r.date || w >= r.date, written:w,
    sameDay: !!(w && r.date && w === r.date), undated: !w || !r.date };
}

// ----- Single round deep dive -----
// Rounds arrive with wildly different detail. The early cards are par-and-score only;
// the Aug 12 card is the first carrying a putt count, a green result and a tee result
// on every hole. Everything below is computed from whatever a round actually has, and
// each block hides itself when the data behind it isn't there — so a 60-second logged
// round still opens, it just shows less.
// `OB` is deliberately in here alongside the directions even though it is not one: it is
// where the ball FINISHED, which is what this map is for, and it renders in the miss
// splits and on the card exactly like the rest. What it is not is a dispersion reading —
// every place that asks "which way does the miss go" filters it out through DIRS below,
// because "40% of your misses go OB" answers a penalty question, not an aim one.
const MISS_LAB = { S:'short', L:'left', R:'right', Lg:'long', OB:'OB', X:'other' };
const MISS_KEY = { S:'short', L:'left', R:'right', Lg:'long' };  // → the stats-baseline field
// The finishes that are a direction. Sorting a miss map for a pattern goes through this.
const DIRS = ['S', 'L', 'R', 'Lg', 'X'];
const topDir = m => Object.entries(m).filter(([k]) => DIRS.includes(k)).sort((x, y) => y[1] - x[1])[0];
// OB is stroke and distance: the penalty plus replaying the shot. Two strokes every time,
// before he has a ball in play — which is why it gets counted rather than filed as a bad
// drive, and why nothing here reads it as a direction.

// One distance's record, built from the ONE putt a hole now carries a distance for — the
// one he holed. Two different questions land in the same row and they are counted apart,
// because the number of putts the hole took changes what that distance MEANS:
//   `one` — the hole took a single putt, so this is a putt he CONVERTED from that range.
//   `lag` — the hole took two or more, so this is where the lag LEFT him: a proximity
//           reading, and the closest thing a scorecard has ever produced to one.
//   `made` — the two together, i.e. every putt holed from this range.
// There is deliberately no `att` and no make rate: see the note by `puttMadeK` — the only
// putts a card still carries a distance for are the ones that went in.
const puttCell = () => ({ made:0, one:0, lag:0 });
function bagPutt(map, h){
  const m = puttMadeK(h);
  if(!m) return;
  let e = map.get(m);
  if(!e){ e = puttCell(); e.k = m; map.set(m, e); }
  e.made++;
  if(h.putts <= 1) e.one++; else e.lag++;
}
// The tallies that have no distance to sit under, counted onto the round's putting record
// rather than into a range row. A conceded putt has no measured length, and filing one
// under a range would be an inference wearing a measurement's badge:
//   `gim`   — given from the FIRST putt: a make he never hit, so it is not a make.
//   `lagIn` — given after a lag: the lag finished inside gimme range, which is the BEST
//             proximity result there is and belongs in the same population as `lag`.
//   `lagHoles` — holes that took a second putt at all: the population a share is taken of.
//   `lagN`  — of those, the ones whose finish is known (a made distance, or conceded).
function puttTally(P, h){
  if(h.putts >= 2){
    P.lagHoles++;
    if(lagGiven(h)){ P.lagIn++; P.lagN++; }
    else if(puttMadeK(h)) P.lagN++;
  }
  if(conceded(h)) P.gim++;
}
// Of the lags whose finish is known, how many left a putt inside three feet — a conceded
// one included, because nobody concedes a twenty-footer. This is the distance-control
// number, and both halves come off the same population so it can never exceed 100%.
function lagClose(P){
  const t = P.dist.get('t');
  return { in:(t ? t.lag : 0) + P.lagIn, n:P.lagN };
}
// In table order rather than in the order they turned up, because these are a ladder.
const puttRows = map => PUTT_DIST.map(d => map.get(d.k)).filter(Boolean);
// One shot's worth of club record, shared by the per-round card and the season roll-up so
// the two can never disagree about what a club did. `over` is strokes against par on the
// holes that club was hit — a fairway finder that scores no better is worth knowing about.
//
// A club only gets credited with the results it actually produced: the fairway belongs to
// the tee shot, and the green belongs to whatever hit at it — which is the approach club,
// except on a par 3, where the tee shot IS the approach. Crediting a driver with the green
// its 7-iron hit would make every tee-club number meaningless.
function bagShot(map, key, h, d, own){
  key = clubKey(key); // cards finished on Today in v306 to v322 hold the club's name instead
  let e = map.get(key);
  if(!e){ e = { key, n:0, over:0, fwN:0, fwHit:0, fwMiss:{}, girN:0, girHit:0, girMiss:{}, noshot:0 }; map.set(key, e); }
  e.n++;
  if(d != null) e.over += d;
  if(own.fw && h.fw != null){
    e.fwN++;
    if(h.fw) e.fwHit++; else { const k = h.fmiss || 'X'; e.fwMiss[k] = (e.fwMiss[k] || 0) + 1; }
  }
  if(own.green && h.gir != null){
    e.girN++;
    if(h.gir) e.girHit++; else { const k = h.gmiss || 'X'; e.girMiss[k] = (e.girMiss[k] || 0) + 1; }
  }
  // Leaving no play at the green is the tee shot's doing, so it lands on the tee club —
  // and it convicts a club far better than a fairway percentage does, because plenty of
  // rough is perfectly playable and none of this is.
  if(own.tee && h.noshot) e.noshot++;
  return e;
}
const TEE_OWNS = h => ({ fw:true, green: h.par === 3, tee:true });
const APP_OWNS = { fw:false, green:true, tee:false };

function roundAnalysis(r){
  const H = (Array.isArray(r.holes) ? r.holes : []).filter(h => h && h.par != null && h.s != null);
  const a = { holes:H, par:roundPar(r), score:r.score ?? null, vs:roundVsPar(r),
    mix:{ eagle:0, birdie:0, par:0, bogey:0, double:0, triple:0 },
    byPar:{ 3:{n:0,over:0}, 4:{n:0,over:0}, 5:{n:0,over:0} },
    putts:{ n:0, total:0, one:0, two:0, three:0, lagHoles:0, gim:0, lagIn:0, lagN:0,
      girN:0, girTot:0, offN:0, offTot:0, threes:[], dist:new Map(), distN:0 },
    gir:{ n:0, hit:0, miss:{}, noshot:0, noshotHoles:[] }, fw:{ n:0, hit:0, miss:{} },
    tee:new Map(), app:new Map(),
    scramble:{ chances:0, saved:0 }, blowups:[], nines:[] };
  H.forEach(h => {
    const d = h.s - h.par;
    if(d <= -2) a.mix.eagle++; else if(d === -1) a.mix.birdie++; else if(d === 0) a.mix.par++;
    else if(d === 1) a.mix.bogey++; else if(d === 2) a.mix.double++; else a.mix.triple++;
    if(a.byPar[h.par]){ a.byPar[h.par].n++; a.byPar[h.par].over += d; }
    if(d >= 2) a.blowups.push(h);
    if(h.putts != null){
      a.putts.n++; a.putts.total += h.putts;
      if(h.putts <= 1) a.putts.one++; else if(h.putts === 2) a.putts.two++;
      else { a.putts.three++; a.putts.threes.push(h); }
      if(h.gir === true){ a.putts.girN++; a.putts.girTot += h.putts; }
      else if(h.gir === false){ a.putts.offN++; a.putts.offTot += h.putts; }
      puttTally(a.putts, h);
      if(puttMadeK(h)){ bagPutt(a.putts.dist, h); a.putts.distN++; }
    }
    if(h.gir != null){
      a.gir.n++;
      if(h.gir) a.gir.hit++;
      else {
        // Two different faults wear the same result. A green missed from a playable
        // position asks a club question; a green the tee shot already took away asks a
        // driving one. Only the first belongs in the miss-direction read — but BOTH stay
        // in gir.n, because a miss is a miss and the flag explains it, it doesn't erase it.
        if(h.noshot){ a.gir.noshot++; a.gir.noshotHoles.push(h.n); }
        else { const k = h.gmiss || 'X'; a.gir.miss[k] = (a.gir.miss[k] || 0) + 1; }
        // A missed green is an up-and-down chance however you got there, so every miss
        // counts here: you scramble from where the ball is, not from where you meant to be.
        a.scramble.chances++; if(d <= 0) a.scramble.saved++;
      }
    }
    if(h.fw != null){
      a.fw.n++;
      if(h.fw) a.fw.hit++;
      else { const k = h.fmiss || 'X'; a.fw.miss[k] = (a.fw.miss[k] || 0) + 1; }
    }
    if(h.tee) bagShot(a.tee, h.tee, h, d, TEE_OWNS(h));
    if(h.app) bagShot(a.app, h.app, h, d, APP_OWNS);
  });
  if(!a.putts.n && r.putts != null) a.putts.total = r.putts;   // round-level count only
  if(H.length > 9) [['Out',0,9],['In',9,18]].forEach(([lab,s,e]) => {
    const seg = H.slice(s,e); if(!seg.length) return;
    a.nines.push({ lab, par:seg.reduce((x,h)=>x+h.par,0), score:seg.reduce((x,h)=>x+h.s,0),
      putts: seg.every(h => h.putts != null) ? seg.reduce((x,h)=>x+h.putts,0) : null,
      gir: seg.filter(h => h.gir === true).length,
      girN: seg.filter(h => h.gir != null).length,
      fw: seg.filter(h => h.fw === true).length,
      fwN: seg.filter(h => h.fw != null).length });
  });
  a.blowups.sort((x,y) => (y.s - y.par) - (x.s - x.par));
  return a;
}

// Round-scoped coaching. Same rule as the season tips: every card carries the number
// that triggered it, and nothing fires without enough data behind it to mean something.
function roundTips(r, a){
  const t = [];
  const g = latestStats() || {};
  const pct = (n, d) => d ? Math.round(n / d * 100) : null;
  const missed = a.gir.n - a.gir.hit;

  // Only greens you had a real play at can answer a club question.
  const real = missed - a.gir.noshot;
  if(a.gir.noshot >= 2)
    t.push({ s:'warn', src:'Off the tee → approach', h:`${a.gir.noshot} green${a.gir.noshot === 1 ? '' : 's'} the drive took away`,
      b:`Hole${a.gir.noshot === 1 ? '' : 's'} ${a.gir.noshotHoles.join(', ')} — no realistic play at the green once you got to the ball. These are NOT approach misses, whatever the shot that followed them looked like: the stroke was lost at the tee and only showed up one shot later. They stay out of the miss-direction read below${real ? `, which is computed over the ${real} green${real === 1 ? '' : 's'} you did have a shot at` : ''}. If this keeps recurring, the fix is a club off the tee that leaves you playing, not a different number into the green.` });

  const gm = topDir(a.gir.miss);
  if(gm && real >= 4 && gm[1] / real >= 0.4 && gm[1] >= 3){
    const [dir, n] = gm;
    const base = g.approach && MISS_KEY[dir] ? g.approach[MISS_KEY[dir]] : null;
    const holes = a.holes.filter(h => h.gir === false && !h.noshot && (h.gmiss || 'X') === dir).map(h => h.n).join(', ');
    t.push({ s:'warn', src:'Approach', h:`${n} of your ${real} playable green misses went ${MISS_LAB[dir] || dir}`,
      b: `Holes ${holes}.${base != null ? ` Your tracked average is ${base}% ${MISS_LAB[dir]}, so this is the pattern rather than a bad day.` : ''} ${
        dir === 'S' ? 'Short is the one miss that can never finish close — it is where the bunkers and the false fronts live. Club to cover the BACK of the green: take the number to the flag, add the flag-to-back yardage, and pick the club that carries the middle of that window. And stop clubbing off your best strike — the ladder numbers are carries, and a three-quarter strike out of rough is 8–10 short of them.'
        : dir === 'Lg' ? 'Long is usually a club-selection overcorrection or an adrenaline strike. Note whether these were the holes you had a good drive on.'
        : 'A one-sided miss on this many greens is a face-and-path pattern, not bad luck. It is a swing item — take it to the Swing lab rather than to club selection.' }` });
  }

  const obHoles = a.holes.filter(h => h.fmiss === 'OB' || h.gmiss === 'OB');
  if(obHoles.length)
    t.push({ s:'warn', src:`Out of bounds · ${obHoles.length} shot${obHoles.length === 1 ? '' : 's'}`,
      h:`${obHoles.length * 2} strokes of penalty on hole${obHoles.length === 1 ? '' : 's'} ${obHoles.map(h => h.n).join(', ')}`,
      b:`Stroke and distance: the penalty plus replaying the shot. ${obHoles.length * 2} strokes${a.vs != null ? ` of the ${a.vs > 0 ? '+' : ''}${a.vs} you finished on` : ''}, and none of them a golf shot. These sit inside the miss counts above as ordinary misses, which understates them — read this line first.` });

  const fm = topDir(a.fw.miss);
  const fwMissed = a.fw.n - a.fw.hit;
  if(fm && fwMissed >= 4 && fm[1] / fwMissed >= 0.5 && fm[1] >= 3)
    t.push({ s:'warn', src:'Off the tee', h:`${fm[1]} of your ${fwMissed} tee misses went ${MISS_LAB[fm[0]] || fm[0]}`,
      b:`${a.fw.hit} of ${a.fw.n} fairways${g.driving && g.driving.fairway != null ? ` against a tracked ${g.driving.fairway}%` : ''}. A miss that repeats to one side is a start-line pattern you can aim around for a round and fix in practice — set the tee shot up to bring the ${MISS_LAB[fm[0]] === 'left' ? 'left' : 'right'} side into play and let the miss finish in the short grass.` });

  // Two clubs off the tee on the same card is a controlled comparison: same day, same
  // wind, same swing. It only speaks when both got a real run at it.
  const teeRun = [...a.tee.values()].filter(e => e.fwN >= 3).sort((x, y) => y.fwHit / y.fwN - x.fwHit / x.fwN);
  if(teeRun.length >= 2){
    const best = teeRun[0], worst = teeRun[teeRun.length - 1];
    const rate = e => Math.round(e.fwHit / e.fwN * 100);
    if(rate(best) - rate(worst) >= 25)
      t.push({ s:'mid', src:'Off the tee · this card', h:`${clubName(best.key)} found ${best.fwHit}/${best.fwN} fairways · ${clubName(worst.key)} ${worst.fwHit}/${worst.fwN}`,
        b:`On the same day, in the same wind. ${clubName(worst.key)} holes played to ${worst.over > 0 ? '+' : ''}${(worst.over / worst.n).toFixed(1)} a hole against ${best.over > 0 ? '+' : ''}${(best.over / best.n).toFixed(1)} with the ${clubName(best.key)}${
          worst.over / worst.n > best.over / best.n ? ' — so the extra length bought nothing here' : ' — so the misses cost less than the position gained, which is the case FOR keeping it in hand'}. One round is one round; the season table on Scores is where this either holds up or dissolves.` });
  }

  if(a.putts.three >= 2)
    t.push({ s:'warn', src:'Putting · pace', h:`${a.putts.three} three-putts — ${a.putts.three} strokes`,
      b:`Holes ${a.putts.threes.map(h => h.n + (puttMadeK(h) ? ` (finally holed from ${pdName(puttMadeK(h))})`
        : h.gimme ? ' (last one given)' : '')).join(', ')}.${
        a.putts.threes.some(h => h.gir === true) ? ' At least one came from a green hit in regulation, which is a par turned into a bogey by pace alone.' : ''} This is distance control, the open fault, and it is what the 30-ft ladder exists to measure.${
        a.putts.threes.every(h => puttMadeK(h)) ? ` The length of the one that finally dropped is the useful part: a three-putt that ended with a tap-in was two bad lags, and one that ended from six feet was a short putt missed after them.` : ''}` });

  if(a.putts.girN >= 3 && a.putts.offN >= 3){
    const on = a.putts.girTot / a.putts.girN, off = a.putts.offTot / a.putts.offN;
    t.push({ s: on > 2.05 ? 'warn' : 'good', src:'Putting · split', h:`${on.toFixed(2)} putts on greens hit · ${off.toFixed(2)} on greens missed`,
      b:`${on > 2.05 ? `Over two putts a green when you hit it in regulation is the putter, not the short game — ${a.putts.girN} greens hit and you did not convert one of them into a one-putt beyond the birdie.`
        : `At or under two putts a green when you hit it, which is where it should be.`} Off the green, ${off.toFixed(2)} means your chips are finishing at two-putt range rather than tap-in range — every tenth you take off that number is a shot a round.` });
  }

  if(a.putts.n >= 9){
    const onePc = pct(a.putts.one, a.putts.n), base = g.putting && g.putting.one;
    t.push({ s: a.putts.one <= 1 ? 'mid' : 'good', src:'Putting · conversion', h:`${a.putts.one} one-putt${a.putts.one === 1 ? '' : 's'} in ${a.putts.n} holes`,
      b:`${onePc}% of holes${base != null ? ` against a tracked ${base}%` : ''}. ${a.putts.one <= 1
        ? `Holing out is where the strokes are: two-putting everything from everywhere still costs you the round. If the come-backers are going in but nothing from range is, that is a pace-and-read problem, not a stroke problem — and it matches "not dropping the 10–20 footers".`
        : `Converting at this rate is what keeps a scrambling round respectable.`}` });
  }

  if(a.scramble.chances >= 6){
    const sp = pct(a.scramble.saved, a.scramble.chances);
    const base = g.upDownsPerRound != null && g.gir != null
      ? Math.round(g.upDownsPerRound / (18 * (1 - g.gir / 100)) * 100) : null;
    t.push({ s: sp >= 30 ? 'good' : 'warn', src:'Scrambling', h:`${a.scramble.saved} of ${a.scramble.chances} greens missed and still saved · ${sp}%`,
      b:`With ${a.gir.hit} greens hit, the short game played ${a.scramble.chances} holes of this round${base != null ? `. Your tracked rate is about ${base}%` : ''}. At this green rate, up-and-down percentage moves your score more than ball-striking does — it is the cheapest thing on the list to practise.` });
  }

  if(a.nines.length === 2){
    const [o, i] = a.nines, d = (i.score - i.par) - (o.score - o.par);
    if(Math.abs(d) >= 4) t.push({ s:'mid', src:'Shape of the round', h:`The ${d > 0 ? 'back' : 'front'} nine cost you ${Math.abs(d)} more`,
      b:`Out ${o.score} (${o.score - o.par > 0 ? '+' : ''}${o.score - o.par}) · In ${i.score} (${i.score - i.par > 0 ? '+' : ''}${i.score - i.par}). A gap this size inside one round is usually fitness, focus or a swing thought that drifted — not a different golfer. Worth noting what changed at the turn.` });
  }

  if(a.blowups.length){
    const cost = a.blowups.reduce((x,h) => x + (h.s - h.par - 1), 0);
    t.push({ s:'warn', src:'Biggest single lever', h:`${a.blowups.length} hole${a.blowups.length === 1 ? '' : 's'} of double or worse · ${cost} stroke${cost === 1 ? '' : 's'} over bogey`,
      b:`${a.blowups.map(h => `hole ${h.n} (par ${h.par}, ${h.s})${h.note ? ` — &ldquo;${esc(h.note)}&rdquo;` : ''}`).join(' · ')}. Turning each of these into a bogey is ${cost} shots without hitting one better shot. On a hole that starts badly, take the punch-out.` });
  }

  // Stroke index tiers. A card where the easy holes cost as much as the hard ones is
  // a scoring problem rather than a ball-striking one — the course offered and you passed.
  if(a.holes.length >= 18 && a.holes.every(h => h.si)){
    const tier = lo => a.holes.filter(h => h.si >= lo && h.si <= lo + 5)
      .reduce((x,h) => x + (h.s - h.par), 0);
    const hard = tier(1), mid = tier(7), easy = tier(13);
    t.push({ s: easy >= hard ? 'warn' : 'mid', src:'By stroke index',
      h:`Hardest six +${hard} · middle six +${mid} · easiest six +${easy}`,
      b:`${easy >= hard
        ? `The six holes the card says are easiest cost you as much as the six hardest. That is not ball-striking — the hard holes are being played about as well as they can be. It is scoring: the give-away holes are not giving anything back, and those are where a round gets better without a better swing.`
        : `The gradient runs the right way — the easy holes are cheaper than the hard ones, which is what a stroke index is supposed to produce.`} On the six easiest, the plan is a fairway, a middle-of-the-green number and a two-putt; there is nothing to attack.` });
  }

  const good = a.mix.par + a.mix.birdie + a.mix.eagle;
  if(a.holes.length >= 9 && good / a.holes.length >= 0.28)
    t.push({ s:'good', src:'Protect this', h:`${good} holes at par or better`,
      b:`${Math.round(good / a.holes.length * 100)}% of the card${a.mix.birdie + a.mix.eagle ? `, including ${a.mix.birdie + a.mix.eagle} under par` : ''}. The base game showed up — the gap in this round is the tail, not the average.` });

  const order = { warn:0, mid:1, good:2 };
  return t.sort((x,y) => order[x.s] - order[y.s]);
}

// This round's rates against whatever tracked baseline exists, so a number has
// something to be good or bad against.
function roundVsBaseline(a){
  const g = latestStats();
  if(!g) return '';
  const pct = (n, d) => d ? n / d * 100 : null;
  const rows = [
    ['Greens in reg.', a.gir.n ? pct(a.gir.hit, a.gir.n) : null, g.gir, 'up'],
    ['Fairways hit', a.fw.n ? pct(a.fw.hit, a.fw.n) : null, g.driving && g.driving.fairway, 'up'],
    ['Putts', a.putts.total || null, g.putts, 'down'],
    ['One-putts', a.putts.n ? pct(a.putts.one, a.putts.n) : null, g.putting && g.putting.one, 'up'],
    ['Three-putts', a.putts.n ? pct(a.putts.three, a.putts.n) : null, g.putting && g.putting.three, 'down'],
    ['Par or better', a.holes.length ? pct(a.mix.par + a.mix.birdie + a.mix.eagle, a.holes.length) : null, parOrBetter(g), 'up'],
    ['Double or worse', a.holes.length ? pct(a.mix.double + a.mix.triple, a.holes.length) : null, blowUps(g), 'down'],
  ].filter(r => r[1] != null && r[2] != null);
  if(rows.length < 3) return '';
  const fmt = (k, v) => k === 'Putts' ? (+v).toFixed(v % 1 ? 1 : 0) : `${(+v).toFixed(0)}%`;
  return `
  <h2>This round vs your baseline</h2>
  <div class="card">
    <table><tr><th>Metric</th><th>This round</th><th>${esc(g.label || 'Tracked')}</th><th>Δ</th></tr>
      ${rows.map(([k, now, was, dir]) => {
        const d = now - was, better = dir === 'up' ? d > 0 : d < 0;
        return `<tr><td class="sm"><b>${k}</b></td><td><b>${fmt(k, now)}</b></td>
          <td class="sm faint">${fmt(k, was)}</td>
          <td class="sm"><b style="color:${Math.abs(d) < 0.5 ? 'var(--faint)' : better ? 'var(--green)' : 'var(--burg)'}">${
            Math.abs(d) < 0.5 ? '—' : `${d > 0 ? '+' : ''}${d.toFixed(Math.abs(d) < 10 ? 1 : 0)}`}</b></td></tr>`;
      }).join('')}
    </table>
    <p class="sm faint" style="margin-top:8px">One round against ${g.roundsScoring || g.rounds || 'the'} tracked rounds — read the direction, not the decimals.</p>
  </div>`;
}

// ----- The round card, drawn as a card (Aug 27 2026, Jack's redesign) -----
// Everything below this line is PRESENTATION over `roundAnalysis()` — it counts nothing of
// its own, on purpose. Two numbers disagreeing about the same round would be worse than no
// numbers, so a new block here is always a reader over `a`, never a fourth place that walks
// the hole array. Same rule `gameAreas()` follows on Coach.

// Scorecard convention, and the only place in the app that draws it: circle under par,
// square over, doubled for two or more either way. `mark()` inside roundView() draws the
// same four states for the detail table — one vocabulary, two sizes.
const SC_MARK = h => { const d = h.s - h.par;
  return d <= -2 ? 'eag' : d === -1 ? 'bird' : d === 0 ? 'par' : d === 1 ? 'bog' : 'dbl'; };

// One nine, as a scorecard: five rows sharing one set of column widths, so HOLE, PAR, SI,
// SCORE and PUTTS line up under each other the way they do on paper. Each row hides itself
// when the card never carried it — a score-only round still draws, it just draws less.
function cardBlock(hs, lab){
  const anySI = hs.some(h => h.si != null), anyPutt = hs.some(h => h.putts != null);
  const allPutt = hs.every(h => h.putts != null);
  const cells = (cls, f) => hs.map(h => `<div class="scc ${cls}">${esc(f(h))}</div>`).join('');
  const tot = f => hs.reduce((x, h) => x + (f(h) || 0), 0);
  return `<div class="scblk">
    <div class="scr"><div class="sck">HOLE</div>${cells('n', h => h.n ?? '')}<div class="sct lab">${esc(lab)}</div></div>
    <div class="scr"><div class="sck">PAR</div>${cells('p', h => h.par)}<div class="sct">${tot(h => h.par)}</div></div>
    ${anySI ? `<div class="scr"><div class="sck">SI</div>${cells('si', h => h.si ?? '')}<div class="sct"></div></div>` : ''}
    <div class="scr"><div class="sck">SCORE</div>${hs.map(h =>
      `<div class="scc"><span class="scm ${SC_MARK(h)}">${h.s}</span></div>`).join('')}<div class="sct big">${tot(h => h.s)}</div></div>
    ${anyPutt ? `<div class="scr"><div class="sck">PUTTS</div>${cells('pu', h => h.putts ?? '')}<div class="sct">${
      allPutt ? tot(h => h.putts) : ''}</div></div>` : ''}
  </div>`;
}
// The round in eighteen bars. They grow from a FIXED 48px track rather than being scaled
// to fill one, so every bar on the card shares a baseline and the score row underneath
// reads as a row — the whole point of the graphic is the shape of the round at a glance.
function roundBars(a){
  if(!a.holes.length) return '';
  const max = Math.max(...a.holes.map(h => h.s));
  return `<div class="rdbars">${a.holes.map(h => `<div class="rdb">
    <div class="n">${h.n ?? ''}</div>
    <div class="tr"><i class="${SC_MARK(h)}" style="height:${Math.max(8, Math.round(h.s / max * 100))}%"></i></div>
    <div class="s">${h.s}</div></div>`).join('')}</div>`;
}
// Where the greens went, as a picture. DIRECTIONS ONLY — `topDir()`'s rule, drawn: OB is
// where a ball finished but it is not a way to miss, so it is priced in the caption in
// strokes instead of taking a cell, and a green the drive already took away is counted
// beside the map rather than inside it, because it asks a driving question and not a club
// one. Both of those are the same distinctions the round's own findings draw.
function missMap(a){
  if(!a.gir.n) return '';
  const m = a.gir.miss, at = k => m[k] || 0;
  const peak = Math.max(1, ...DIRS.map(at));
  const lvl = v => !v ? 0 : v >= peak ? 3 : v >= peak / 2 ? 2 : 1;
  const cell = k => !k ? '<div class="mmc off"></div>'
    : k === 'H' ? `<div class="mmc hit"><b>${a.gir.hit}</b><i>hit</i></div>`
    : `<div class="mmc l${lvl(at(k))}"><b>${at(k) || '·'}</b><i>${esc(MISS_LAB[k])}</i></div>`;
  const ob = (a.holes.filter(h => h.gmiss === 'OB').length);
  const foot = [`Centre is a green hit`,
    a.gir.noshot ? `${a.gir.noshot} the drive left no play at` : '',
    ob ? `${ob} out of bounds · ${ob * 2} strokes` : '',
    at('X') ? `${at('X')} recorded without a direction` : ''].filter(Boolean).join(' · ');
  return `<div class="card mmap">
    <div class="rdl">Miss map</div>
    <div class="mmg">${['', 'Lg', '', 'L', 'H', 'R', '', 'S', ''].map(cell).join('')}</div>
    <p class="rdf">${esc(foot)}. Directions only — out of bounds is a price, not a way to miss.</p>
  </div>`;
}
// The distances he actually holed from, which is the question "how many putts" cannot ask.
// Reads `bagPutt()`'s `made` column through the same map the by-distance table uses, so
// the two can never disagree; the longest one is called out because it is the ceiling of
// the day and a single number he will remember.
function madeFrom(P){
  const rows = puttRows(P.dist);
  const made = rows.filter(e => e.made);
  if(!made.length) return '';
  const peak = Math.max(...made.map(e => e.made));
  const longest = made[made.length - 1];
  return `<div class="card mfrom">
    <div class="rdl">Putts made from</div>
    <div class="mfl">${made.map(e => `<div class="mfr">
      <span class="d">${esc(PD[e.k].lab)}′</span>
      <span class="b"><i style="width:${Math.round(e.made / peak * 100)}%"></i></span>
      <span class="n">${e.made}</span></div>`).join('')}</div>
    <p class="rdf">Longest holed · ${esc(PD[longest.k].lab)} ft${
      longest.k === PUTT_DIST[PUTT_DIST.length - 1].k ? '' : ` · nothing dropped beyond it`}.</p>
  </div>`;
}
// By club, on this card alone. "In play" is fairways for a club hit off a par 4 or 5 and
// greens for one hit off a par 3 — on a par 3 the tee shot IS the approach — which is the
// same split `clubTables()` makes for the season, computed off the same `bagShot()` record.
function roundClubs(a){
  const tee = [...a.tee.values()].sort((x, y) => y.n - x.n);
  const app = [...a.app.values()].filter(e => e.girN).sort((x, y) => y.n - x.n);
  if(!tee.length && !app.length) return '';
  const pct = (n, d) => d ? `${Math.round(n / d * 100)}%` : '—';
  const row = (e, kind) => {
    const par3 = kind === 'tee' && !e.fwN && e.girN;
    const n = kind === 'app' || par3 ? e.girN : e.fwN;
    const hit = kind === 'app' || par3 ? e.girHit : e.fwHit;
    const miss = kind === 'app' || par3 ? e.girMiss : e.fwMiss;
    const top = topDir(miss);
    const bad = [e.noshot ? `${e.noshot} dead` : '',
      (miss.OB || 0) ? `${miss.OB} OB` : ''].filter(Boolean).join(' · ');
    return `<div class="rcr">
      <span class="c">${esc(clubName(e.key))}${par3 ? '<i> par 3s</i>' : ''}</span>
      <span class="n">${e.n}</span>
      <span class="p">${n ? `${pct(hit, n)} <i>${hit}/${n}</i>` : '—'}</span>
      <span class="t">${top ? `${top[1]} ${esc(MISS_LAB[top[0]] || top[0])}` : '—'}${
        bad ? ` <b>${esc(bad)}</b>` : ''}</span></div>`;
  };
  return `${tee.length ? `<div class="rchead"><span class="c">Off the tee</span><span class="n">shots</span>
      <span class="p">in play</span><span class="t">tendency</span></div>
    ${tee.map(e => row(e, 'tee')).join('')}` : ''}
  ${app.length ? `<div class="rchead" style="margin-top:10px"><span class="c">Into the green</span><span class="n">shots</span>
      <span class="p">greens</span><span class="t">tendency</span></div>
    ${app.map(e => row(e, 'app')).join('')}` : ''}
  <p class="rdf">"In play" is the fairway for a club hit off a par 4 or 5 and the green for one
    hit off a par 3. <b>Dead</b> is a tee shot that left no play at the green; <b>OB</b> is two
    strokes each. This card only — the season version is on Cards.</p>`;
}

function roundView(i){
  const r = S.rounds[+i];
  if(!r) return scores();
  const a = roundAnalysis(r);
  const tips = roundTips(r, a);
  const played = S.courses.find(c => (c.name || '').toLowerCase() === (r.course || '').toLowerCase());
  // Traditional card markers: circle under par, square over.
  const mark = h => {
    const d = h.s - h.par;
    const cls = d <= -2 ? 'eag' : d === -1 ? 'bird' : d === 0 ? 'par' : d === 1 ? 'bog' : 'dbl';
    return `<span class="mark ${cls}">${h.s}</span>`;
  };
  // The club sits under the result, so one column answers both "what did you hit" and
  // "where did it finish" without a sixth column on a phone-width card.
  const res = (v, missKey, club, noshot) => {
    const out = v === true ? '<span class="res ok">✓</span>'
      // On a conceded green the direction is beside the point — the headline fact about
      // the hole is that the tee shot ended it.
      : v === false ? `<span class="res no${noshot ? ' ns' : ''}">${noshot ? 'no shot' : (MISS_LAB[missKey] || '✗')}</span>`
      : '<span class="faint">·</span>';
    return club ? `${out}<span class="cl">${esc(clubTag(club))}</span>` : out;
  };
  const subRow = n => `<tr class="sub"><td>${n.lab}</td><td>${n.par}</td><td>${n.score}</td>
    <td>${n.putts ?? ''}</td><td>${n.girN ? n.gir : ''}</td><td>${n.fwN ? n.fw : ''}</td></tr>`;
  const rows = [];
  a.holes.forEach((h, idx) => {
    rows.push(`<tr data-review-hole="${h.n ?? idx + 1}"><td><b>${h.n ?? idx + 1}</b>${h.si ? `<span class="si"> ${h.si}</span>` : ''}${
      h.note ? '<span class="nmark" title="You left a note on this hole">✎</span>' : ''}</td>
      <td class="sm">${h.par}</td><td>${mark(h)}</td>
      ${(() => {
        const m = puttMadeK(h), f = puttFirstK(h);
        // Made from — and, on a card logged while the logger still asked for it, where the
        // first putt started. Carried so old rounds keep reading; nothing records it now.
        const tag = [m && PD[m] ? `${PD[m].lab}′` : (h.gimme ? 'given' : ''),
          f && f !== m && PD[f] ? `from ${PD[f].lab}′` : ''].filter(Boolean).join(' · ');
        return `<td class="sm">${h.putts ?? '·'}${tag ? `<span class="cl">${esc(tag)}</span>` : ''}</td>`;
      })()}
      <td>${res(h.gir, h.gmiss, h.par === 3 ? null : h.app, h.noshot)}</td>
      <td>${res(h.fw, h.fmiss, h.tee)}</td></tr>`);
    if(a.nines.length === 2 && idx === 8) rows.push(subRow(a.nines[0]));
  });
  if(a.nines.length === 2) rows.push(subRow(a.nines[1]));
  const bar = [['birdie','Birdie or better',a.mix.eagle+a.mix.birdie],['par','Par',a.mix.par],
               ['bogey','Bogey',a.mix.bogey],['double','Double+',a.mix.double+a.mix.triple]];
  // The score and its to-par are the headline in the header, so the strip carries the four
  // things underneath them — and only the ones this card actually recorded.
  const tiles = [['Putts', a.putts.total || '—']];
  if(a.gir.n) tiles.push(['Greens', `${a.gir.hit}/${a.gir.n}`]);
  if(a.fw.n) tiles.push(['Fairways', `${a.fw.hit}/${a.fw.n}`]);
  if(a.scramble.chances) tiles.push(['Up & down', `${a.scramble.saved}/${a.scramble.chances}`]);
  if(tiles.length < 4) tiles.push(['Holes', a.holes.length || '—']);
  if(tiles.length < 4) tiles.unshift(['vs par', a.vs == null ? '—' : `${a.vs > 0 ? '+' : ''}${a.vs}`]);
  // The tees are named on the scorecard header only where the card actually carries them —
  // a round logged without them gets no invented set, same rule as the rating and slope.
  const pub = publishedCard(r.course, r.nine);
  const ev = r.live ? 'live' : 'round';
  return `
  <button class="backlink" data-action="go" data-view="rounds" data-seg="cards">← Rounds</button>
  <div class="card rdhead">
    <div class="rdtop">
      <div class="rdid">
        <div class="rdd">${esc(fmtDate(r.date))}${r.tees ? ` · ${esc(r.tees)}` : ''}${
          r.routingLabel ? ' · '+esc(r.routingLabel) : r.nine ? ` · ${r.nine === 'F' ? 'front' : 'back'} nine` : ''}</div>
        <h2>${esc(r.course || 'Round')}</h2>
        <div class="sm faint">${a.par != null ? `par ${a.par}` : ''}${
          r.rating != null && r.slope ? ` · ${r.rating}/${r.slope}` : ''}${
          r.live ? ' · <span class="ev live">you logged this live</span>' : ''}${
          r.sim ? ` · <span class="ev bay">${r.trackmanHandicapRound ? 'TrackMan HCP round' : 'played indoors'}</span>` : ''}</div>
      </div>
      <div class="rdsc">${esc(a.score ?? '—')}<i>${a.vs == null ? '' : `${a.vs > 0 ? '+' : ''}${a.vs}`}</i></div>
    </div>
    ${roundBars(a)}
    <div class="rdstats">
      ${tiles.slice(0, 4).map(([l, v]) => `<div class="rds"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}
    </div>
    ${r.sim ? `<div class="goldnote" style="margin-top:10px">
      <div class="gnl">${r.trackmanHandicapRound ? 'TrackMan HCP round' : 'Played indoors'}${r.venue ? ` · ${esc(r.venue)}` : ''}</div>
      <p class="sm">${r.trackmanHandicapRound ? `TrackMan Golf showed <b>${esc(r.trackmanHcpSnapshot)} HCP</b> and one round in Jack’s profile screenshot. This is a dated snapshot, not a live sync. ` : ''}Every shot here is one you hit, and the card is yours. Indoor rounds do not change the outdoor handicap estimate or outdoor statistics. It can inform this
        separate Simulator Round Review. Auto-putts are assigned by software when enabled;
        the putt count is not a measurement of your putting skill.</p>
    </div>` : ''}
    ${r.note ? `<p class="sm" style="margin-top:8px">"${esc(r.note)}"</p>` : ''}
    ${r.troubles && r.troubles.length ? `<div class="chips">${r.troubles.map(k => {
      const lab = (TROUBLES.find(t => t[0] === k) || [null, k])[1];
      return `<span class="chip static on">${esc(lab)}</span>`; }).join('')}</div>` : ''}
    ${(() => {
      // A full card with no rating on it is a round that scored, counted and coached — and
      // did nothing at all to his index, silently. Where the course's own card is on file
      // it is one tap to fix, here on the card rather than as a job for the next feed push.
      // Eighteen holes only: these are 18-hole ratings (see `tees` in course-cards.js).
      // A sim round is never offered them: it would produce a differential the USGA does
      // not accept, and it would look exactly like one that counts.
      if(r.sim || !fullCard(r) || (r.rating != null && r.slope)) return '';
      const t = a.holes.length >= 18 && pub && pub.tees && pub.tees.length ? pub.tees : null;
      const d = roundDiff(r);
      return `<div class="card flat" style="margin-top:10px">
        <p class="sm"><b>No course rating on this card${d == null ? ', so it is not in your estimated index' : ''}.</b>
        ${t ? 'Tap the tees you played and it joins.' : 'Tell Claude which tees you played and it can be backfilled.'}</p>
        ${t ? `<div class="chips" style="margin-top:8px">${t.map(x =>
          `<span class="chip" data-action="round-tee" data-i="${+i}" data-t="${esc(x.t)}" data-r="${x.r}" data-s="${x.s}">${esc(x.t)}<i class="teer">${x.r}/${x.s}</i></span>`).join('')}</div>
        <p class="sm faint" style="margin-top:6px">Off ${esc(cardSrcShort(pub.src))}.</p>` : ''}
      </div>`;
    })()}
    ${played ? (rec => `<div class="linkrow" data-action="edit-course" data-id="${played.id}">
      <span class="sm"><b>${played.rating ? `You rated this course ${played.rating}/10` : 'Rate this course'}</b>${
        // What this round is inside his record at the course — the card he is looking at
        // is one of these, so it reads as "where does today sit" rather than as trivia.
        rec && rec.n > 1 ? `<br><span class="faint">${rec.n} rounds here${
          rec.best ? ` · best ${rec.best.score}${rec.best === r ? ' — this one' : ''}` : ''}</span>` : ''}</span>
      <span class="arr">→</span></div>`)(courseRecord(r.course)) : ''}
  </div>

  ${window.CaddieReview ? window.CaddieReview.render(r, { bays:roundReviewBays(), rounds:S.rounds, tests:S.reviewTests, identities:S.reviewClubOverrides, bayVisuals:roundBayVisuals(r) }) : ''}
  ${a.holes.length ? `
  <div class="card">
    ${fold(`rd-card-${i}`, 'Full scorecard',
      `${r.tees ? `${String(r.tees).toUpperCase()} TEES · ` : ''}TAP TO COLLAPSE`,
      `${(a.holes.length > 9
          ? [cardBlock(a.holes.slice(0, 9), 'OUT'), cardBlock(a.holes.slice(9), 'IN')]
          : [cardBlock(a.holes, 'TOT')]).join('')}
      <div class="sclegend">
        <span><i class="scm bird"></i>Birdie</span><span><i class="scm eag"></i>Eagle</span>
        <span><i class="scm bog"></i>Bogey</span><span><i class="scm dbl"></i>Double +</span>
      </div>
      <p class="rdf">${a.holes.some(h => h.si != null)
        ? `SI is the stroke index recorded on this card.${pub ? ` The published card on file for this course is ${esc(pub.src)}.` : ''}`
        : `No stroke index on this card, so that row is left off rather than filled in.`}</p>`)}
    ${fold(`rd-holes-${i}`, 'Hole by hole', 'GREEN · TEE · CLUB', `
      <table class="scard">
        <tr><th>Hole</th><th>Par</th><th>Score</th><th>Putts</th><th>Green</th><th>Tee</th></tr>
        ${rows.join('')}
      </table>
      <p class="rdf">Small grey number is the stroke index.
      ${a.putts.distN ? 'Under the putt count is how long the putt you holed was — on a hole that took two, that is where the lag left you.' : ''}
      ${a.gir.n ? 'Green and Tee show where the shot finished, where it was recorded; a dot means it was not. <b>OB</b> is out of bounds — two strokes each.' : ''}
      ${a.tee.size ? 'The club under each result is what you hit.' : ''}
      ${a.holes.some(h => h.note) ? '✎ marks a hole you wrote a note on — they are below.' : ''}</p>`, false)}
  </div>

  ${(notes => notes.length ? `<div class="card notecard">
    ${fold(`rd-note-${i}`, 'What you wrote on the course',
      `${notes.length} HOLE${notes.length === 1 ? '' : 'S'}`,
      `<dl class="holenotes big">${notes.map(h => `<dt>${h.n}</dt><dd>${esc(h.note)}</dd>`).join('')}</dl>
      <p class="rdf">Logged on the hole itself, while you could still see the shot. This is the only
      part of the card that remembers WHY — everything else records what.
      <b>Delivered back, not counted. No finding derives from this.</b></p>`)}
  </div>` : '')(a.holes.filter(h => h.note))}

  ${(P => !P ? '' : `<h2>How the plan held up</h2>
  <div class="card">
    <p class="sm">${P.retro
      ? P.undated
        ? `The <b>${esc(P.plan.course || 'course')}</b> plan and this round cannot be placed either side of each other — one of them carries no date — so it is not counted as a test of the plan.`
      : P.sameDay
        ? `The <b>${esc(P.plan.course || 'course')}</b> plan was written on ${fmtDate(P.written)} — <b>the same day you played this</b>. A plan is dated by its feed id, which carries a day and not a time, so nothing here can tell whether it was written before you teed off or after you finished: it is <b>not counted as a test either way</b>. It becomes one the next time you play here.`
        : `The <b>${esc(P.plan.course || 'course')}</b> plan was written on ${fmtDate(P.written)}, <b>after this round</b> — so this card is among what it was built ON, not a test of it. It becomes a test the next time you play here.`
      : `The <b>${esc(P.plan.course || 'course')}</b> plan${P.written ? ` (written ${fmtDate(P.written)})` : ''} covered <b>${P.sum.n}</b> of these holes${P.sum.n ? `, and they played ${P.sum.over > 0 ? '+' : ''}${P.sum.over}` : ''}.`}</p>
    ${P.sum.took || P.sum.warn ? `<ul class="hi-why" style="margin-top:6px">
      ${P.sum.took ? `<li><b>You took the call on ${P.sum.onN} of ${P.sum.took}</b> holes where a club was named${
        P.sum.mine ? ` — <b>${P.sum.mine}</b> of them your own club, set on the plan rather than researched into it` : ''}${
        P.sum.onN && P.sum.took - P.sum.onN ? `. Those played ${P.sum.onOver > 0 ? '+' : ''}${(P.sum.onOver / P.sum.onN).toFixed(2)} a hole against ${P.sum.offOver > 0 ? '+' : ''}${(P.sum.offOver / (P.sum.took - P.sum.onN)).toFixed(2)} on the ones you didn't` : ''}.</li>` : ''}
      ${P.sum.warn ? `<li><b>The warned miss happened on ${P.sum.warnHit} of ${P.sum.warn}</b> holes where the plan named a direction to avoid.</li>` : ''}
    </ul>` : ''}
    <table class="scard" style="margin-top:8px">
      <tr><th>Hole</th><th>The plan, then what happened</th><th>Score</th></tr>
      ${P.rows.map(x => `<tr>
        <td><b>${x.h.n}</b></td>
        <td class="sm pv-said">${myCall(x.hn) ? `<b class="pv-mine">Your call: ${esc(myCall(x.hn))}</b><br>` : ''}${
          emph(x.call)}${x.hn.avoid ? `<br><span class="faint">Avoid: ${emph(x.hn.avoid)}</span>` : ''}
        ${(() => {
          // ONE ROW PER SHOT (Sep 12 2026 — Jack: the finished column was not scannable).
          // The club and where that club's ball finished are one fact and now sit on one
          // line, which is what collapsed two columns into one and took the wrapping out.
          // BOTH shots get a line, because a warning is about one or the other: a tree down
          // the right of the fairway is answered by the tee line, a bunker short of the
          // green by the approach line. Marking only the green lost the tee warnings —
          // including the holes the drive left him no play on, which are exactly the ones
          // the plan was loudest about.
          const warnedOn = on => x.hit && (x.hn.avoidOn === on
            || (!x.hn.avoidOn && (on === 'tee' ? x.h.fmiss : x.h.gmiss) === x.warned));
          const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
          // A rail per line, coloured by the ANSWER and not by the row — the live logger's
          // rule. Green is the outcome that cost nothing; burgundy is every finish that did.
          const shot = (lab, club, mark, fin, tone, warn) => `<div class="pvs ${tone}">
            <i>${lab}</i>${club ? `<b class="pvc">${esc(club)}${mark}</b>` : '<b class="pvc"></b>'}
            <span class="pvf">${fin || '<span class="faint">—</span>'}</span>${
            warn ? '<em class="pvw" title="the miss the plan warned about">!</em>' : ''}</div>`;
          const rows = [];
          const mark = x.onPlan === true ? ' <span class="pv-ok">✓</span>'
            : x.onPlan === false ? ' <span class="pv-no">✗</span>' : '';
          // "Dead" is the word the off-the-tee club table already uses for a tee shot that
          // left no play at the green, so the two pages name the same thing the same way.
          // "Hit" rather than "Green", because the line is already labelled GRN and a word
          // that repeats its own label carries nothing.
          const gFin = x.h.noshot ? 'Dead' : x.h.gir === true ? 'Hit'
            : x.h.gir === false ? cap(MISS_LAB[x.h.gmiss] || 'missed') : null;
          const gTone = x.h.gir === true ? 'ok' : (gFin ? 'bad' : '');
          if(x.h.par === 3){
            // ONE LINE ON A PAR 3, because there is one shot: the tee shot IS the approach,
            // which is what TEE_OWNS says everywhere else. Rendering an empty fairway slot
            // here printed a dash, and a dash reads as data the card is missing rather than
            // as a question the hole never asked.
            rows.push(shot('TEE', x.h.tee ? clubTag(x.h.tee) : '', mark, gFin, gTone,
              warnedOn('tee') || warnedOn('green')));
          } else {
            const tFin = x.h.fw === true ? 'Fairway' : x.h.fw === false ? cap(MISS_LAB[x.h.fmiss] || 'missed') : null;
            if(x.h.tee || tFin) rows.push(shot('TEE', x.h.tee ? clubTag(x.h.tee) : '', mark,
              tFin, x.h.fw === true ? 'ok' : x.h.fw === false ? 'bad' : '', warnedOn('tee')));
            if(x.h.app || gFin) rows.push(shot('GRN', x.h.app ? clubTag(x.h.app) : '', '',
              gFin, gTone, warnedOn('green')));
          }
          return rows.length ? `<div class="pvshots">${rows.join('')}</div>` : '';
        })()}</td>
        <td class="sm"><b>${x.h.s}</b> <span class="faint">${x.d > 0 ? '+' + x.d : x.d === 0 ? 'par' : x.d}</span></td></tr>`).join('')}
    </table>
    <p class="sm faint" style="margin-top:8px">One line per shot: the club, then where that ball finished — <b>TEE</b> off the tee, <b>GRN</b> going at the green, with a green rail where it cost nothing and a burgundy one where it did. <b>✓</b> and <b>✗</b> say whether the club was the one the plan named. <b>!</b> marks the finish the plan told you to avoid. <b>Dead</b> is a tee shot that left no play at the green, the same word the off-the-tee club table uses. The plan's words are quoted, never scored — only the holes where it named a <b>club</b> or a <b>direction</b> are counted, because those are the parts it stated plainly enough to be wrong about. Everything else here is your card.</p>
  </div>`)(planHeld(r))}

  <h2>Scoring mix</h2>
  <div class="card">
    <div class="mixbar">${bar.filter(b => b[2]).map(b =>
      `<span class="${b[0]}" style="width:${b[2] / a.holes.length * 100}%"></span>`).join('')}</div>
    <table style="margin-top:10px"><tr><th>Result</th><th>Holes</th><th>Share</th></tr>
      ${bar.map(b => `<tr><td class="sm"><b>${b[1]}</b></td><td>${b[2]}</td>
        <td class="sm">${Math.round(b[2] / a.holes.length * 100)}%</td></tr>`).join('')}
    </table>
    ${[3,4,5].some(p => a.byPar[p].n) ? `<table style="margin-top:10px"><tr><th>Par</th><th>Holes</th><th>Over</th><th>Per hole</th></tr>
      ${[3,4,5].filter(p => a.byPar[p].n).map(p => { const d = a.byPar[p]; return `<tr>
        <td><b>Par ${p}</b></td><td>${d.n}</td><td>${d.over > 0 ? '+' : ''}${d.over}</td>
        <td><b style="color:${d.over/d.n >= 1 ? 'var(--burg)' : d.over/d.n <= 0.5 ? 'var(--green)' : 'var(--ink)'}">${(d.over/d.n).toFixed(2)}</b></td></tr>`; }).join('')}
    </table>` : ''}
    ${a.nines.length === 2 ? `<p class="sm" style="margin-top:8px">Out <b>${a.nines[0].score}</b> · In <b>${a.nines[1].score}</b>${
      a.nines[0].putts != null ? ` · putts ${a.nines[0].putts}/${a.nines[1].putts}` : ''}.</p>` : ''}
  </div>` : `<div class="card"><p class="sm faint">No hole-by-hole detail on this round — send Claude the card and it lands here with every hole, which is what fills in everything below.</p></div>`}

  ${a.gir.n || a.fw.n || a.putts.distN ? `
  <h2>Miss map &amp; putting</h2>
  <div class="rdsplit">${missMap(a)}${madeFrom(a.putts)}</div>
  ${strokeBookRound(r)}
  ${approachDistTable(Array.isArray(r.holes) ? r.holes : [], 'This round only: the yardage you tapped before the shot into each green. <b>Hole vs par</b> is the whole hole\'s score, so the tee shot is in it.')}
  ${puttDistTable(a.putts, 'How long the putt you holed was, tapped in on each hole as you played. On a hole that took two putts that length is where your lag finished, which is the proximity reading a scorecard can otherwise never give you.')}
  ${(a.gir.n && a.gir.hit < a.gir.n) || (a.fw.n && a.fw.hit < a.fw.n) ? `<div class="card">
    ${a.gir.n ? `<p class="sm"><b>Greens</b> — ${a.gir.hit} of ${a.gir.n} hit${
      a.gir.hit < a.gir.n ? `. Misses: ${missSplit(a.gir.miss) || '—'}${
        a.gir.noshot ? `, plus <b class="warn">${a.gir.noshot} with no shot at it</b> (hole${a.gir.noshot === 1 ? '' : 's'} ${a.gir.noshotHoles.join(', ')})` : ''}.` : '.'}</p>` : ''}
    ${a.fw.n ? `<p class="sm" style="margin-top:6px"><b>Fairways</b> — ${a.fw.hit} of ${a.fw.n} hit${
      a.fw.hit < a.fw.n ? `. Misses: ${missSplit(a.fw.miss)}.` : '.'}</p>` : ''}
    ${a.putts.n ? `<p class="sm" style="margin-top:6px"><b>Putting</b> — ${a.putts.one} one-putt${
      a.putts.one === 1 ? '' : 's'} · ${a.putts.two} two-putts · ${a.putts.three} three-putt${
      a.putts.three === 1 ? '' : 's'} · ${(a.putts.total / a.putts.n).toFixed(2)} a hole.</p>` : ''}
  </div>` : ''}` : ''}

  ${(c => c ? `<div class="card">${fold(`rd-club-${i}`, 'By club', 'SHOTS · IN PLAY · TENDENCY', c)}</div>` : '')(roundClubs(a))}

  ${tips.length ? `<h2>What this round says</h2>
  <div class="card">
    ${tips.map((t, n) => `<div class="tipcard ${t.s === 'good' ? 'green' : ''}${rail(ev)}">
      ${evDrawer(`ev-rd${i}-${n}`, t.src, ev,
        `${a.holes.length} hole${a.holes.length === 1 ? '' : 's'} on this card${
          r.course ? ` — ${r.course}` : ''}${r.date ? `, ${fmtDate(r.date)}` : ''}`)}
      <div class="tipn">${a.holes.length} hole${a.holes.length === 1 ? '' : 's'} on this card</div>
      <h4>${t.h}</h4>${expandable(t.b)}</div>`).join('')}
    <p class="sm faint">Computed from this card alone — every line carries the number that
      triggered it, and the badge says what that card is worth as evidence.</p>
  </div>` : ''}

  ${roundVsBaseline(a)}`;
}

// ---------- Live round: log it on the course, hole by hole ----------
// Thumbs only, between shots: every control is a chip, nothing needs the keyboard, and
// S.live is written to localStorage on EVERY tap because iOS kills suspended PWAs without
// warning. A round in progress is losable only by an explicit discard.
//
// The output is an ordinary round object — the documented hole schema plus `tee`/`app` —
// so the moment it saves, roundView, the season analytics and the coaching all read it
// with no glue at all.

// The most recent cards played here, folded into a par/SI layout keyed by hole number so
// a repeat course needs no typing. Newest card wins per hole; older ones fill anything it
// didn't cover, which is how two nines played on different days add up to a full 18.
// Rating/slope only carry from a card covering the SAME number of holes — a nine-hole
// rating on an eighteen-hole round would poison the handicap differential.
// Newest card first, and on the same date the one he logged live wins. Two cards can
// describe one round — one he tapped in on the course, one fed in afterwards — and the
// pars, stroke indexes and tee clubs the logger prefills from should come off the card he
// was standing on the hole for.
const newestLiveFirst = (a, b) =>
  (b.date || '').localeCompare(a.date || '') || ((b.live ? 1 : 0) - (a.live ? 1 : 0));

function priorLayout(course, nine, routingId){
  const key = (course || '').trim().toLowerCase();
  if(!key) return null;
  const cards = S.rounds.filter(r => (r.course || '').trim().toLowerCase() === key
      && (!routingId || r.routingId === routingId)
      && Array.isArray(r.holes) && r.holes.some(h => h && h.par))
    .sort(newestLiveFirst);
  if(!cards.length) return null;
  const by = new Map();
  cards.slice().reverse().forEach(r => r.holes.forEach((h, i) => {
    if(!h || !h.par) return;
    by.set(h.n ?? (r.nine === 'B' ? i + 10 : i + 1), { par:h.par, si:h.si ?? null });
  }));
  const want = routingId ? (window.CaddieCoursePrep?.findCourse(course)?.routings?.find(r=>r.id===routingId)?.holes.length || 18) : nine ? 9 : 18;
  const exact = cards.find(r => r.holes.length === want && (!nine || (r.nine || 'F') === nine));
  return { by, from:cards[0].date, tees:cards[0].tees || '',
    rating: exact ? (exact.rating ?? null) : null,
    slope: exact ? (exact.slope ?? null) : null };
}
// ---- Published scorecards ----
// The layout question has three possible answers and they are NOT equally good, so the
// app keeps them apart and says which one it used. Jack's own card at that course is the
// strongest — he stood on the hole and wrote the par down. A published scorecard is next:
// sourced, but somebody else's transcription, and courses get renovated. A guess is last
// and is the one that caused this: eighteen par 4s that LOOKED like a prefilled card.
// Same evidence ranking the rest of the app runs on, applied to course knowledge.
function publishedCard(course, nine){
  const key = (course || '').trim().toLowerCase();
  if(!key) return null;
  const hit = c => (c.course || c.n || '').trim().toLowerCase() === key
    && (!c.nine || !nine || c.nine === nine);
  // Feed first: a `layout` entry is how a card gets corrected without a build, so it has
  // to outrank the file it is correcting.
  const fed = (S.layouts || []).filter(hit).pop();
  const base = typeof COURSE_CARDS_OK !== 'undefined' ? COURSE_CARDS_OK.find(hit) : null;
  // A newly onboarded course also supplies a sourced baseline to live scoring.
  // Existing corrections and historical card precedence remain stronger.
  const pack = window.CaddieCoursePrep?.findCourse(course);
  const catalog = pack ? {par:pack.holes.map(h=>h.par),si:pack.holes.map(h=>h.si),ver:'read',src:pack.cardNote+' '+pack.source,
    tees:pack.tees.filter(t=>Number.isFinite(t.rating)&&Number.isFinite(t.slope)).map(t=>({t:t.name,r:t.rating,s:t.slope,y:t.total}))} : null;
  const c = fed || base || catalog;
  if(!c || !Array.isArray(c.par)) return null;
  // A fed `layout` REPLACES the card — that is the whole point of it, and why an entry
  // correcting a wrong stroke index must be able to ship without one rather than have the
  // wrong one creep back. `tees` is the single exception, and only downward: an entry that
  // says nothing about tee ratings is silent about them, not asserting the course has
  // none, so the file's sourced ratings still stand behind it. Without this the Lakeside
  // card's five tee rows were invisible from the day the feed corrected its stroke index —
  // which is exactly how a field ends up shipped and unreachable.
  const tees = Array.isArray(c.tees) ? c.tees
    : (fed && base && Array.isArray(base.tees) ? base.tees : null);
  // A 9-long card fills the nine it names; an 18-long one is read straight.
  const first = c.par.length === 9 ? (c.nine === 'B' ? 10 : 1) : 1;
  const by = new Map();
  c.par.forEach((p, i) => by.set(first + i, { par:p, si: c.si ? c.si[i] : null }));
  // `ver` separates a card somebody READ from one assembled out of published data that
  // reconciles. Both beat a guess; only one is a transcription, and the card-check screen
  // says which — see the header of course-cards.js.
  // `tees` rides along untouched — it is the only route by which a round he logs himself
  // gets a course rating, and so the only route by which his estimated index moves off a
  // live card at a course he has not played with a rated one before.
  return { by, src: c.src || 'a published scorecard', fed: !!fed, ver: c.ver || 'reconciled', tees };
}

// The card's provenance in a few words. `src` is deliberately a paragraph — it carries
// the whole transcription trail and the card-check screen wants every word of it — but a
// line under a row of chips wants the first clause and nothing else.
function cardSrcShort(src){
  const t = String(src || 'a published scorecard').split(/[—.,;(]/)[0].trim();
  return t.length > 64 ? t.slice(0, 61).trim() + '…' : t;
}
function coursesWithLayout(){
  const seen = new Map();
  S.rounds.forEach(r => {
    if(!r.course || !Array.isArray(r.holes) || !r.holes.some(h => h && h.par)) return;
    seen.set(r.course, Math.max(seen.get(r.course) || 0, r.holes.length));
  });
  (S.layouts || []).forEach(c => c.course && seen.set(c.course, 18));
  if(typeof COURSE_CARDS_OK !== 'undefined') COURSE_CARDS_OK.forEach(c => seen.set(c.n, 18));
  return [...seen.keys()];
}

// ----- Round prep, on the hole you're standing on -----
// A briefing is worth most with a club in your hand, not the night before, so the live
// logger carries it onto the course: the one-line focus and the "read nothing else" rules
// on every hole, plus whatever the plan says about THIS hole.
// Briefing course names sometimes carry an event suffix ("Beekman Golf Course — Scramble")
// while the round gets logged under the plain name, so the match tolerates that.
function courseMatches(a, b){
  const base = s => (s || '').trim().toLowerCase().replace(/\s+[—–]\s+.*$/, '');
  return (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase() || base(a) === base(b);
}
// TWO COURSES AT ONE FACILITY, AND WHY TOLERANCE IS NOT ENOUGH (Sep 12 2026).
// courseMatches() strips an em-dash suffix on BOTH sides, which is exactly right for an
// EVENT suffix — "Beekman Golf Course — Scramble" is a plan for a round logged as plain
// "Beekman Golf Course" — and exactly wrong at Fairchild Wheeler, where "— Black" and
// "— Red" are two different eighteens that happen to share a facility name. Left alone it
// hands the logger whichever plan applied first, so he can stand on the Black reading the
// Red's tee calls, and the course picker collapses the two into one row under the wrong
// name. So wherever a match PICKS ONE THING TO SHOW HIM, an exact name wins outright and
// the tolerant set is only the fallback. Narrowing, never widening: with no exact hit
// every one of these behaves exactly as it did before.
function preferExact(list, name, of){
  const exact = list.filter(x => sameCourse(of ? of(x) : x, name));
  return exact.length ? exact : list;
}
// ----- How far away a course is -----
// Course locations arrive by feed (`geo` entries), same as scorecards do, and for the same
// reason: a coordinate is a researched fact about the world, so it carries where it came
// from and how precise it is rather than being guessed at in the app.
function courseGeo(name){
  return (S.geo || []).find(g => g.course && courseMatches(g.course, name)) || null;
}
// Great-circle miles. This is the distance a crow flies, NOT a drive time — an hour up the
// Merritt and an hour out to the Cape are not the same hour, and nothing here pretends
// otherwise. It is enough to order a list, which is all it is asked to do.
function milesBetween(a, b){
  const R = 3958.8, rad = d => d * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat/2)**2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon/2)**2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
// null means "cannot say" — no fix, or no location on file for that course. Every caller
// has to handle it, because a course with no coordinate must never sort as if it were at
// the centre of the earth.
function courseMiles(name){
  const g = courseGeo(name);
  if(!g || !S.here) return null;
  return milesBetween(S.here, g);
}
const milesLab = m => m == null ? '' : m < 10 ? `${m.toFixed(1)} mi` : `${Math.round(m)} mi`;
// A coordinate that is really the town's, not the club's, is worth a mile or two of error
// and the label says so — a "≈" is the difference between a measurement and a placement.
function courseMilesLab(name){
  const m = courseMiles(name);
  if(m == null) return '';
  const g = courseGeo(name);
  return (g && g.prec && g.prec !== 'exact' ? '≈ ' : '') + milesLab(m);
}

function liveBriefing(L){
  const all = S.briefings.filter(b => b.course && courseMatches(b.course, L.course));
  if(!all.length){const source=window.CaddieCoursePrep?.findCourse(L.course);return source?{course:source.name,holes:[]}:null;}
  // The Black's plan for a round on the Black. planHeld() grades a card through here too,
  // so the exact-name rule keeps a round from being marked against the other course's plan.
  const pool = preferExact(all, L.course, b => b.course);
  const dated = pool.filter(b => b.date).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return dated.find(b => b.date === L.date) || dated[0] || pool.find(b => !b.date) || null;
}
// ---- HIS OWN CLUB CALL ON A HOLE (Sep 12 2026) ----
// Jack: "allow me to go in and alter a round prep plan within the app if I like different
// clubs for different spots." The picker is the easy half. The hard half is that a plan is
// FED, and the feed re-sends a plan WHOLE under a new id every time a word of it changes —
// so an edit written into the briefing object would be wiped by the next push of that same
// plan, silently, which is the one outcome that would make the feature not worth having.
//
// So an override lives in `S.planCalls`, keyed by the plan's `course`. That key is chosen
// rather than convenient: `applyFeed()` dedupes an undated briefing on `course` ALONE, so
// it is already a plan's primary key — an override filed under it survives every re-send
// and lands on whatever version of the plan is live.
//
// IT OVERRIDES THE CLUB AND NEVER THE PLAN'S WORDS. `play` still renders, marked as the
// plan's, underneath his call — the carry ladder's rule ("yours 230 · the bay says 241"),
// because a plan whose reasoning has been deleted cannot be argued with next time.
const planKey = b => String((b && b.course) || '').trim().toLowerCase();
function planCall(b, n){
  const m = S.planCalls && S.planCalls[planKey(b)];
  const c = m && m[n];
  return c && Array.isArray(c.club) && c.club.length ? c : null;
}
// Toggling the last club off clears the hole, and an empty course drops out entirely, so
// "I changed my mind back" leaves no trace to confuse the next reader.
function setPlanCall(b, n, key){
  const k = planKey(b); if(!k || !key) return;
  S.planCalls = S.planCalls || {};
  const m = S.planCalls[k] = S.planCalls[k] || {};
  const cur = (m[n] && m[n].club) || [];
  const club = cur.includes(key) ? cur.filter(x => x !== key) : cur.concat([key]);
  if(club.length) m[n] = { club, ts: isoDay(new Date()) };
  else delete m[n];
  if(!Object.keys(m).length) delete S.planCalls[k];
  save();
}
function clearPlanCall(b, n){
  const k = planKey(b), m = S.planCalls && S.planCalls[k];
  if(!m) return;
  delete m[n];
  if(!Object.keys(m).length) delete S.planCalls[k];
  save();
}
// A hole note is a DECISION plus its reasons: `play` is the one line to act on, `why[]`
// the bullets under it. Prose `note` still renders, so older plans don't break.
//
// This is the ONE place his call is merged in, which is what stops the tee and the plan
// page from ever disagreeing: the live logger, the plan's own hole table and planHeld()
// all read the hole through here.
function briefHole(b, n){
  let h = b && Array.isArray(b.holes) ? b.holes.find(x => x && x.n === n) : null;
  const visualNote = coursePrepNote(b && b.course, n);
  if(visualNote) h = {...(h || {n}), prepNote:visualNote};
  const mine = planCall(b, n);
  // HIS CALL REACHES THE TEE EVEN WHERE THE PLAN SAID NOTHING. A hole the research could
  // not describe is exactly the one he is most likely to have his own view about, so an
  // override with no plan hole behind it still produces a note rather than falling through
  // the "did the plan say anything" guard below.
  if(mine) return { ...(h || { n }), club: mine.club, yours: true, since: mine.ts,
    planClub: h ? h.club : null };
  return h && (h.play || h.note || h.prepNote || (h.why || []).length) ? h : null;
}
// The one phrasing of his call, so the plan page and the tee read identically.
const myCall = hn => hn && hn.yours && (hn.club || []).length
  ? hn.club.map(k => clubName(k)).join(' or ') : null;
// The labelled rows of a hole, built ONCE for both screens. Values come back as HTML
// because the two sources are not the same kind of text: the plan's prose goes through
// emph(), whose asterisks are markup its author wrote, and his club goes through esc(),
// because a club name is data and must never be able to carry markup.
//
// When he has overruled the call, the plan's line does not disappear — it drops to a quiet
// row labelled `Plan`. A call whose reasoning has been deleted is one he cannot re-argue
// on the next trip round, which is the whole value of having written the plan down.
function holeRows(hn){
  if(!hn) return [];
  const rows = [], mine = myCall(hn);
  if(mine) rows.push(['Your call', esc(mine), 'mine']);
  if(hn.play) rows.push([mine ? 'Plan' : (hn.playAs || 'Tee'), emph(hn.play), mine ? 'was' : 'lead']);
  if(hn.leaves) rows.push(['Leaves', emph(hn.leaves), '']);
  if(hn.green) rows.push(['Green', emph(hn.green), '']);
  if(hn.avoid) rows.push(['Avoid', emph(hn.avoid), 'hot']);
  if(hn.prepNote) rows.push(['Your note', esc(hn.prepNote), 'mine']);
  return rows;
}
// Every hole the plan's own table should list: the ones it describes, plus any he has put
// a call on. The count comes off the course's card where one is on file, so a nine-hole
// plan is not offered eighteen holes to edit.
function planHoleNums(b){
  const pub = publishedCard(b.course, null);
  const described = (b.holes || []).filter(h => h && h.n).map(h => h.n);
  const mine = Object.keys((S.planCalls || {})[planKey(b)] || {}).map(Number);
  const max = Math.max(18, ...described, ...mine, 0);
  const n = pub && Array.isArray(pub.par) && pub.par.length ? pub.par.length : max;
  return { all: Array.from({ length: n }, (_, i) => i + 1), described, mine };
}
// Emphasis inside a note: *like this*. Applied AFTER escaping, so nothing in the source
// can inject markup — only the asterisk pairs the author actually wrote become tags.
const emph = s => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');
// What his own card says about this hole — course knowledge he generated himself, and
// the only kind available at a course nobody has written a briefing for.
// THE LINE FOR A SIM CARD, and it is worth stating once: a round played indoors can tell
// you what the HOLE is (its par, its stroke index — facts about the course, which the sim
// renders accurately), and it can never tell you what HE does on it. So `priorLayout()` and
// `coursesWithLayout()` still read every card, while his record on a hole and the club he
// hit there read `realRounds()`: indoors there is no penalty for a bad drive, so the club
// he reached for is not the club he reaches for standing on the real tee.
function holeRecord(course, n){
  const key = (course || '').trim().toLowerCase();
  const plays = [];
  realRounds().forEach(r => {
    if((r.course || '').trim().toLowerCase() !== key || !Array.isArray(r.holes)) return;
    const h = r.holes.find(x => x && x.n === n && x.s != null && x.par != null);
    if(h) plays.push({ d:h.s - h.par, s:h.s, tee:h.tee && clubKey(h.tee), note:h.note, date:r.date });
  });
  if(!plays.length) return null;
  const over = plays.reduce((a, p) => a + p.d, 0);
  const clubs = [...new Set(plays.map(p => p.tee).filter(Boolean))];
  // WHAT HE WROTE, HANDED BACK ON THE HOLE HE WROTE IT ABOUT. A note is free text, so it
  // can never be counted the way a chip can — and it is the only field on a card that
  // records WHY the hole played the way it did. So it is never parsed into a finding;
  // it is returned where it answers something, which is standing on that tee again.
  // Newest first, and only two: this renders on a phone between shots.
  const notes = plays.filter(p => p.note)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 2);
  return { n:plays.length, over, avg:over / plays.length,
    best:plays.reduce((a, p) => Math.min(a, p.s), Infinity), clubs, notes };
}

// ----- Cutting the tee tap -----
// The club off a given tee is one of the most predictable things in a round: the same
// hole asks the same question every time, and inside one round he tends to keep reaching
// for the same club. So the logger suggests one — but it never pretends the suggestion is
// a record. A suggested chip renders differently from a confirmed one, and the whole
// driver-vs-mini comparison depends on that distinction being real: a blanket "driver"
// default would quietly swallow every hole he actually hit the mini on, which is exactly
// the question the table exists to answer.
function priorTee(course, n){
  const key = (course || '').trim().toLowerCase();
  const cards = realRounds().filter(r => (r.course || '').trim().toLowerCase() === key && Array.isArray(r.holes))
    .sort(newestLiveFirst);
  for(const r of cards){
    const h = r.holes.find(x => x && x.n === n && x.tee);
    if(h) return clubKey(h.tee);
  }
  return null;
}
function teeSuggestion(L, h){
  // What he hit off this exact hole here last time — the strongest guess available.
  const prior = priorTee(L.course, h.n);
  if(prior) return prior;
  // A par 3's club is a property of that hole; carrying another hole's club to it is noise.
  if(h.par === 3) return null;
  // Otherwise: whatever he's been hitting off the tee so far this round.
  for(let i = L.cur - 1; i >= 0; i--){
    const x = L.holes[i];
    if(x.par !== 3 && x.tee) return x.tee;
  }
  return null;
}
// Lands when he arrives at a hole, never on a hole he's already had his hands on.
function suggestTee(L){
  const h = L.holes[L.cur];
  if(!h || h.tee || h.teeTouched) return;
  const key = teeSuggestion(L, h);
  const club = key && clubBy(key);
  if(!club) return;
  if(club.wedge && h.par !== 3) return;   // wedges aren't offered off a par 4/5 tee
  h.tee = key; h.teeAuto = true;
}

// Changing a hole's par changes which questions the hole HAS, so it is one function and
// never two: a par 3 has no fairway, no separate approach and always a shot at the green,
// and a tee-club suggestion made for a par 4 is not valid for it.
function setHolePar(L, h, p){
  h.par = p;
  // Touching a par settles it: it is his number now, not a placeholder.
  delete h.parAuto; h.parFrom = 'mine';
  if(h.par === 3){ delete h.fw; delete h.fmiss; delete h.app; delete h.noshot; }
  if(h.teeAuto){ delete h.tee; delete h.teeAuto; suggestTee(L); }
  // The par decides which rows exist, so the open one is re-derived too.
  delete h.qOpen;
}

// The open note lives in the DOM between keystrokes, so anything that leaves the hole
// pulls it back onto the draft first. iOS can kill a suspended PWA mid-sentence.
function syncHoleNote(){
  const L = S.live, box = document.getElementById('lvHoleNote');
  if(!L || !box) return;
  const h = L.holes[L.cur]; if(!h) return;
  const v = box.value.trim();
  if(v) h.note = v; else { delete h.note; delete h.noteOpen; }
}

function liveThru(L){
  const played = L.holes.filter(h => h.s != null);
  return { n:played.length,
    over: played.reduce((a, h) => a + (h.s - h.par), 0),
    score: played.reduce((a, h) => a + h.s, 0),
    putts: played.length && played.every(h => h.putts != null)
      ? played.reduce((a, h) => a + h.putts, 0) : null };
}

// The finish screen's own fields, captured onto the draft before anything redraws it.
// Same reason as `syncHoleNote()`: the review screen has a keyboard on it, and a chip tap
// that threw away a half-typed note would be the app losing something he wrote.
function syncFinish(){
  const L = S.live; if(!L) return;
  const tees = $('#lvTees'); if(tees) L.tees = tees.value.trim();
  const note = $('#lvNote'); if(note) L.note = note.value.trim();
  const rt = $('#lvRating'); if(rt) L.rating = rt.value === '' ? null : parseFloat(rt.value);
  const sl = $('#lvSlope'); if(sl) L.slope = sl.value === '' ? null : parseInt(sl.value, 10);
  const chips = document.querySelectorAll('#troubleChips .chip.on');
  if($('#troubleChips')) L.troubles = [...chips].map(c => c.dataset.trouble);
}

// Draft → the documented round shape. Holes with no score never happened: they are
// dropped rather than counted as par, so quitting after twelve logs a twelve-hole card.
function liveRound(L){
  const holes = L.holes.filter(h => h.s != null).map(h => {
    const o = { n:h.n, par:h.par, s:h.s };
    if(h.si != null) o.si = h.si;
    if(h.putts != null) o.putts = h.putts;
    if(h.putts){
      if(h.pm && !h.gimme) o.pm = h.pm;
      if(h.gimme) o.gimme = true;
    }
    if(h.tee) o.tee = h.tee;
    if(h.ay && AD[h.ay]) o.ay = h.ay;
    if(h.gir != null){ o.gir = h.gir; if(h.gir === false && h.gmiss) o.gmiss = h.gmiss; }
    // A par 3 carries no fairway and no separate approach — the tee shot IS the approach.
    if(h.par !== 3){
      if(h.fw != null){ o.fw = h.fw; if(h.fw === false && h.fmiss) o.fmiss = h.fmiss; }
      if(h.app) o.app = h.app;
      if(h.noshot) o.noshot = true;
    }
    // Written on the hole, which is the only place the detail still exists. `noteOpen` is
    // UI state and stays behind on S.live — only the text he typed reaches the card.
    if(h.note) o.note = h.note;
    return o;
  });
  const r = { date:L.date, course:L.course, live:true,
    par: holes.reduce((a, h) => a + h.par, 0),
    score: holes.reduce((a, h) => a + h.s, 0),
    // A partial putt count would read as a real one in the rounds table, so it's all or nothing.
    putts: holes.length && holes.every(h => h.putts != null)
      ? holes.reduce((a, h) => a + h.putts, 0) : null,
    troubles: L.troubles || [], note: L.note || '', holes };
  if(L.routingId){r.routingId=L.routingId;r.routingLabel=L.routingLabel;}
  if(L.tees) r.tees = L.tees;
  if(L.nine && holes.length <= 9) r.nine = L.nine;
  return r;
}

// A handicap differential needs a whole nine or eighteen behind it.
//
// `holes` IS OPTIONAL and always has been — "a score-only round still opens; it just shows
// less" is the rule the whole round card is built on, and the Log-a-round form on Rounds
// writes exactly that: date, course, score, putts, a note, no hole array. Reading
// `r.holes.length` off one of those threw, and because `indexBasis()` runs over EVERY round
// for Today's handicap tile and the head of Scores, one hand-typed round took both views
// down. Ask `Array.isArray` here rather than trusting the shape: this is the one predicate
// every rating path funnels through, so guarding it once covers all six call sites.
function fullCard(r){ const n = Array.isArray(r.holes) ? r.holes.length : 0;
  return n === 9 || n === 18; }

// The finish screen pre-lights these from what the card actually says, rather than asking
// Jack to remember. They drive lesson matching, so they use the TROUBLES keys exactly.
function liveTroubles(a){
  const out = [];
  if(a.putts.three >= 2) out.push('three-putts');
  // One OB is enough to pre-tick the tee: two strokes gone is not a marginal round.
  if((a.fw.n >= 6 && a.fw.hit / a.fw.n < 0.45) || a.gir.noshot >= 2 || (a.fw.miss.OB || 0) >= 1) out.push('off-tee');
  const real = a.gir.n - a.gir.hit - a.gir.noshot;
  if((real >= 4 && (a.gir.miss.S || 0) / real >= 0.4) || (a.gir.miss.OB || 0) >= 1) out.push('approach');
  return out;
}

// (The round-in-progress banner folded into Today's start-round button on Aug 27 2026 —
// one affordance for one intention, and the same one the TEE tab carries.)

function live(){
  const L = S.live;
  if(!L) return liveStart();
  if(L.stage === 'card') return liveCard(L);
  return L.stage === 'finish' ? liveFinish(L) : livePlay(L);
}

// The card check — one screen, before the first tee. It exists because the wrong par is
// not a cosmetic error: it moves every hole's score-vs-par, the birdie/par/bogey chips,
// the scoring mix and the par splits, and nothing downstream can detect it afterwards.
// The total is the detector — a course that should be 71 reading 72 is one glance.
function liveCard(L){
  const tot = L.holes.reduce((a, h) => a + h.par, 0);
  const half = n => L.holes.slice(n==='out'?0:9,n==='out'?9:18).reduce((a, h) => a + h.par, 0);
  const guesses = L.holes.filter(h => h.parAuto).length;
  const SRC = {
    mine: { lab:'From your own card', cls:'f-ok',
      b:`Par and stroke index carried over from the round you logged here on ${esc(L.cardFrom)}. You wrote these down standing on the holes, so they are the best record there is — but check the total anyway.` },
    card: { lab:'From the published scorecard', cls:'f-new',
      b:`Par and stroke index read off ${esc(L.cardFrom)}. Sourced, but it is somebody else's transcription and courses get renovated — the total below is the quickest way to catch it.` },
    // Assembled rather than read. It survives the checks a wrong card fails, and that is
    // still not the same as having seen the card, so it says so and asks for a glance.
    soft: { lab:'Pieced together — worth a glance', cls:'f-new',
      b:`No scorecard could be opened for here, so this was assembled from ${esc(L.cardFrom)}. It passes the checks a wrong card would fail — the pars add up to the published total and the stroke indexes run clean — but nobody has read it off the real card. Check it against the one in your hand and fix anything that is off.` },
    guess: { lab:'Not on file — these are guesses', cls:'f-warn',
      b:'No card of yours here and no published scorecard on file, so every hole below is a placeholder par 4. Tap the ones that are wrong. This screen exists because a round logged against eighteen guessed par 4s puts the wrong number on every hole and nothing afterwards can tell.' },
    // A round already under way when this screen shipped has no recorded source.
  }[L.cardSrc] || { lab:'The card as it stands', cls:'f-new',
      b:'This round was already under way, so where its pars came from was never recorded. Check them against the card in your hand — anything you change here applies to the holes you have not played yet as well.' };
  const cell = (h, i) => `<span class="pcell${h.parAuto ? ' guess' : ''}"
    data-action="live-card-par" data-i="${i}"><i>${h.n}</i><b>${h.par}</b></span>`;
  const rows = [];
  for(let i = 0; i < L.holes.length; i += 9)
    rows.push(`<div class="pgrid">${L.holes.slice(i, i + 9)
      .map((h, j) => cell(h, i + j)).join('')}</div>`);

  return `<section class="live-card-setup">
  <button class="backlink" data-action="live-discard">← Change course</button>
  <div class="card live-card-panel">
    <h2 data-no-fold>Check the card</h2>
    <h3>${esc(L.course)}</h3>
    <p class="sm faint">${fmtDate(L.date)}${L.routingLabel ? ' · '+esc(L.routingLabel) : L.nine ? ` · ${L.nine === 'F' ? 'front' : 'back'} nine` : ' · full 18'}</p>
    <details class="live-card-source"><summary><span class="flag ${SRC.cls || 'f-new'}">${SRC.lab || ''}</span><span>Details</span></summary><p class="sm">${SRC.b || ''}</p></details>
    <div class="ptot">
      <div><b>${tot}</b><span>Par</span></div>
      ${L.holes.length!==18 ? '' : `<div><b>${half('out')}</b><span>Out</span></div><div><b>${half('in')}</b><span>In</span></div>`}
      ${guesses ? `<div class="warnbox"><b>${guesses}</b><span>guessed</span></div>` : ''}
    </div>
    ${rows.join('')}
    <p class="sm faint live-card-hint">Tap a hole to change par (3 · 4 · 5).${guesses ? ' <b>Dashed holes are unconfirmed guesses.</b>' : ''}</p>
    <button class="btn live-card-play" data-action="live-card-play">${guesses ? 'Pars are right — play →' : 'Play →'}</button>
    <p class="sm faint live-card-hint">You can also edit pars during your round.</p>
  </div></section>`;
}

// ----- The course box offers what he has already prepped -----
// A course with a plan written for it is far and away the likeliest thing he is about to
// tap on the first tee, and the native datalist only opens once you type — which means
// remembering the spelling, one-handed, in the sun. So the box opens its own list.
//
// The name on a plan is not always the name that goes on the card ("Beekman Golf Course —
// Scramble" is a plan for Beekman), and course name is the join key for layouts, the
// worst-holes table and a briefing's history link. So a pick resolves to the spelling
// already on record wherever there is one, and to the plain name otherwise.
function planPlayName(b){
  const raw = (b.course || '').trim();
  const known = [...S.courses.map(c => c.name), ...S.rounds.map(r => r.course)].filter(Boolean);
  // Its own spelling first, so the Black plan fills the box with the Black. Only then the
  // tolerant hit, which is what carries an event suffix back to the plain course name.
  return known.find(n => sameCourse(n, raw))
      || known.find(n => courseMatches(raw, n))
      || raw.replace(/\s+[—–]\s+.*$/, '');
}
// Two groups, in the order a tee box asks for them: what has a plan, then every other
// course on his list. The second group is what stops the list dead-ending — a course with
// no plan must still offer its own spelling rather than falling off the page — and it is
// deliberately NOT called "played before": half of it is courses he has only rated.
function livePicks(){
  const p = coursePlans();
  const seen = new Set();
  const prepped = [];
  const take = (list, tag) => list.forEach(b => {
    const name = planPlayName(b);
    if(!name || seen.has(name.toLowerCase())) return;
    seen.add(name.toLowerCase());
    const holes = (b.holes || []).filter(h => h && (h.play || h.note || (h.why || []).length)).length;
    prepped.push({ name, tag:[tag(b), holes ? `${holes} hole notes` : ''].filter(Boolean).join(' · ') });
  });
  take(p.up, b => fmtDate(b.date));
  take(p.standing, () => 'standing plan');
  take(p.past, b => `played ${fmtDate(b.date)}`);
  const cards = new Set(coursesWithLayout().map(n => n.toLowerCase()));
  const rest = [...S.courses.map(c => c.name), ...S.rounds.map(r => r.course)]
    .filter(Boolean)
    .filter(n => { const k = n.toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.localeCompare(b))
    .map(n => ({ name:n, tag: cards.has(n.toLowerCase()) ? 'card on file' : '' }));
  return { prepped, rest };
}
function livePicker(){
  const g = livePicks();
  if(!g.prepped.length && !g.rest.length) return '';
  const row = c => `<div class="pkrow" data-action="live-pick" data-course="${esc(c.name)}" data-q="${
    esc(c.name.toLowerCase())}"><span class="pkn">${esc(c.name)}</span>${
    c.tag ? `<span class="pkt">${esc(c.tag)}</span>` : ''}</div>`;
  const grp = (title, list) => !list.length ? '' :
    `<div class="pkgrp" data-grp>${title}</div>${list.map(row).join('')}`;
  return `<div class="picker" id="lvPick" hidden>
    ${grp('Prepped — a plan is written', g.prepped)}
    ${grp('Your courses — no plan yet', g.rest)}
    <div class="pkgrp pknone" hidden>Nothing on file by that name — keep typing and it starts a new course.</div>
  </div>`;
}
// Filter as he types, and never leave a group heading standing over nothing.
function pickFilter(q){
  const p = document.getElementById('lvPick'); if(!p) return;
  const s = (q || '').trim().toLowerCase();
  let any = 0;
  p.querySelectorAll('.pkrow').forEach(r => {
    const hit = !s || (r.dataset.q || '').includes(s);
    r.hidden = !hit; if(hit) any++;
  });
  p.querySelectorAll('.pkgrp[data-grp]').forEach(g => {
    let n = 0;
    for(let el = g.nextElementSibling; el && el.classList.contains('pkrow'); el = el.nextElementSibling)
      if(!el.hidden) n++;
    g.hidden = !n;
  });
  const none = p.querySelector('.pknone'); if(none) none.hidden = !!any;
}
function showPicks(on){
  const p = document.getElementById('lvPick'); if(!p) return;
  if(on) pickFilter(document.getElementById('lvCourse')?.value || '');
  p.hidden = !on;
}

function syncLiveRouting(){
  const source=window.CaddieCoursePrep?.findCourse(document.getElementById('lvCourse')?.value);
  const wrap=document.getElementById('lvRoutingWrap'),select=document.getElementById('lvRouting'),nine=document.getElementById('lvNine');
  if(!wrap||!select||!nine)return;
  const routes=source?.routings;wrap.hidden=!routes;nine.closest('div').hidden=!!routes;
  if(routes && select.dataset.course!==source.id){select.innerHTML=routes.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>').join('');select.dataset.course=source.id;}
}
// ----- The round in progress in Play -----
// Play (Today) is where a round is logged now (Jack, Dec 27 2026: "Play logs, Classic shows it"). Classic shows
// that same card and never writes to it. The draft stays in Play's own storage with one writer, because two
// screens editing one card is how a round gets lost. A course Play has no pack for is still logged below.
function playDrafts(){
  if(typeof localStorage === 'undefined') return [];
  let st; try { st = JSON.parse(localStorage.getItem('chq2.playStateV1')); } catch { return []; }
  const packs = window.CADDIE_PREP_COURSES || [];
  return Object.entries(st?.drafts || {}).map(([k, d]) => {
    const [id, teeId] = k.split('@'), pack = packs.find(c => c.id === id);
    const holes = Object.values(d?.scores || {}).filter(h => Number.isInteger(h.s) && Number.isInteger(h.par)).sort((a, b) => a.n - b.n);
    if(!pack || !holes.length) return null;
    return { course: pack.name, short: pack.shortName || pack.name, tees: pack.tees.find(t => t.id === teeId)?.name || '',
      date: d.date || '', holes, layout: pack.holes };
  }).filter(Boolean).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}
function playRoundCard(){
  const cell = 'height:30px;padding:0;border-bottom:1px solid rgba(128,128,128,.28);text-align:center;font-size:13px';
  return playDrafts().map(d => {
    const by = new Map(d.holes.map(h => [h.n, h])), sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
    const score = sum(d.holes, h => h.s), diff = score - sum(d.holes, h => h.par);
    const nines = [];
    for(let i = 0; i < d.layout.length; i += 9){
      const part = d.layout.slice(i, i + 9), rows = part.map(h => by.get(h.n)).filter(Boolean);
      if(!rows.length) continue;
      // A putt total is all or nothing, as on every other card.
      const putts = rows.every(h => h.putts != null) ? sum(rows, h => h.putts) : '';
      const line = (label, fn, total, bold) => `<tr><th scope="row" style="${cell};width:22%;text-align:left;padding-left:6px;font-size:12px;font-weight:600;letter-spacing:0;text-transform:none">${label}</th>${
        part.map(h => `<td style="${cell}${bold ? ';font-weight:700' : ''}">${fn(h, by.get(h.n))}</td>`).join('')}<td style="${cell};font-weight:700">${total}</td></tr>`;
      nines.push(`<table class="play-round-card" style="width:100%;table-layout:fixed;border-collapse:collapse;margin-top:10px">
        <tbody>${line('Hole', h => esc(String(h.sourceRef || h.n)), '', true)}${line('Par', h => h.par, sum(part, h => h.par))}${
        line('Score', (h, x) => x ? x.s : '', sum(rows, h => h.s), true)}${line('Putts', (h, x) => x?.putts ?? '', putts)}</tbody></table>`);
    }
    return `<div class="card play-round">
    <h2 data-no-fold>Round in progress in Play</h2>
    <p class="play-round-head"><b>${esc(d.short)}</b>${d.tees ? ' · ' + esc(d.tees) + ' tees' : ''}${d.date ? ' · ' + fmtDate(d.date) : ''}<br>
      <b class="play-round-score">${score}</b> strokes · ${diff ? (diff > 0 ? '+' : '−') + Math.abs(diff) : 'E'} to par · ${d.holes.length} hole${d.holes.length === 1 ? '' : 's'} played</p>
    ${nines.join('')}
    <p class="sm faint" style="margin-top:10px">This is the card you are filling in on Play. To log or change a hole, continue there.</p>
    <button class="btn" data-action="play-continue" style="margin-top:6px">Continue in Play</button></div>`;
  }).join('');
}
function liveStart(){
  const d = today();
  const soon = S.briefings.filter(b => b.date && b.date >= d)
    .sort((a, b) => (a.date || '').localeCompare(b.date || '')).slice(0, 3);
  const known = coursesWithLayout();
  return `${playRoundCard()}<section class="live-start-setup">
  <div class="card live-start-panel">
    <h2 data-no-fold>Start a live round</h2>
    <p class="sm faint">Choose your course, check the card, then play. Saves after every tap.</p>
    <label for="lvCourse">Course</label>
    <input id="lvCourse" placeholder="Choose or type a course…" autocomplete="off">
    ${livePicker()}
    ${soon.length ? `<div class="chips">${soon.map(b =>
      `<span class="chip" data-action="live-pick" data-course="${esc(planPlayName(b))}">${
        esc(planPlayName(b))} · ${fmtDate(b.date)}</span>`).join('')}</div>` : ''}
    <div class="formrow">
      <div><label for="lvDate">Date</label><input id="lvDate" type="date" value="${d}"></div>
      <div><label for="lvNine">Holes</label><select id="lvNine">
        <option value="">Full 18</option><option value="F">Front 9</option><option value="B">Back 9</option>
      </select></div>
    </div>
    <div id="lvRoutingWrap" hidden><label for="lvRouting">Which nines?</label><select id="lvRouting"></select></div>
    <button class="btn live-start-button" data-action="live-start">Check the card →</button>
    <details class="live-start-help"><summary>What gets saved?</summary><p class="sm">Tee clubs, fairways, greens, putts and scores. Lock your phone between shots and pick up where you left off.</p>${known.length ? `<p class="sm">Saved scorecards prefill pars and stroke indexes. Check them before starting.</p>` : ''}</details>
  </div></section>`;
}

// ---- Quick view: the whole hole as one-line rows, the open row full-size ----
// The row order IS the logging order — tee shot through score, note last. A par 3 has no
// fairway and no separate approach, and the putting detail follows the total the same way
// the full card gates it: Putt made needs a putt.
// The green asks TWO questions now and not three (Jack, Sep 8 2026): how many putts, and
// how long the one you holed was. The first-putt row is gone — three taps on a green he is
// standing on in a fourball was one too many, and the made putt already answers the pace
// question on any hole that took two, because that is where the lag left him.
// The fairway waits for a tee club (Aug 27 2026): where the ball finished is not a
// question until there is a shot to ask it about. A par 3 has neither a fairway nor a
// separate approach either way — there the tee shot IS the shot at the green.
function qRows(h){
  return ['tee', h.par === 3 || !h.tee ? null : 'fw', h.par === 3 ? null : 'app',
    'green', 'putts', h.putts ? 'pm' : null, 's', 'note'].filter(Boolean);
}
// A carried-over tee suggestion is NOT an answer — the row opens so he confirms it with
// the same tap the full card asks for, just on a bigger chip. Given IS an answer to the
// made-putt row: it either went in from somewhere, or nobody made him hit it.
function qAnswered(h, r){
  if(r === 'tee') return !!h.tee && !h.teeAuto;
  if(r === 'fw') return h.fw != null;
  if(r === 'app') return !!h.app;
  if(r === 'green') return h.gir != null;
  if(r === 'putts') return h.putts != null;
  if(r === 'pm') return !!h.pm || !!h.gimme;
  if(r === 's') return h.s != null;
  if(r === 'note') return !!h.note;
  return false;
}
// Which row is open. Arriving at a hole derives it — first unanswered, skipping the note
// (a keyboard must never open itself) — and after that his taps own it. `qOpen` is UI
// state on S.live and never reaches the saved card.
function qOpenRow(h){
  if(h.qOpen !== undefined) return h.qOpen;
  return qRows(h).find(r => r !== 'note' && !qAnswered(h, r)) || '';
}
// Answering a row opens the NEXT unanswered one, forward only — auto-advance that jumped
// back up to a row he chose to skip would spend the taps this view exists to save.
function qAdvance(h, from){
  const rows = qRows(h);
  h.qOpen = rows.slice(rows.indexOf(from) + 1).find(r => r !== 'note' && !qAnswered(h, r)) || '';
}

// Which hole the screen last drew, and which of its sections were on it. Pure UI state,
// and deliberately module-scoped rather than parked on S.live: nothing about an animation
// belongs in the round, and this way it cannot reach the saved card even by accident.
let lvHoleSeen = null, lvSeen = new Set();

function livePlay(L){
  const h = L.holes[L.cur];
  const prepCourse = window.CaddieCoursePrep?.findCourse(L.course);
  const guideCourse = prepCourse?.holes.some(item=>item.n===h.n&&window.CaddieCoursePrep.hasGuide(prepCourse,item)) ? prepCourse : null;
  const t = liveThru(L);
  const par3 = h.par === 3;
  const clubs = bagClubs();
  // Nobody tees off a par 4 with a 56°, but a short par 3 is exactly a wedge — so the
  // tee row carries the whole bag only where that's a real shot.
  const teeClubs = par3 ? clubs : clubs.filter(c => !c.wedge);
  // A chip is 44px tall whatever is in it, and lights in ONE of two accents: green for a
  // neutral or good outcome, burgundy for the ones that cost strokes — OB, a penalty, a
  // green the drive took away, a conceded putt and every miss direction. `bad` is the class
  // that says which, so the colour is a property of the answer rather than of the row.
  const chip = (k, v, lab, on, cls) =>
    `<span class="chip big${cls ? ' ' + cls : ''}${on ? ' on' : ''}" data-action="live-set" data-k="${k}" data-v="${esc(v)}">${lab}</span>`;
  const clubRow = (k, list, cols) => `<div class="lvgrid g${cols}">${list.map(c => {
    const on = h[k] === c.key;
    const auto = on && k === 'tee' && h.teeAuto;
    return `<span class="chip big${on ? (auto ? ' on auto' : ' on') : ''}" data-action="live-set" data-k="${k}" data-v="${c.key}">${esc(c.abbr)}</span>`;
  }).join('')}</div>`;

  const SC = { '-1':'Birdie', 0:'Par', 1:'Bogey', 2:'Double', 3:'Triple' };
  const scores = [-1, 0, 1, 2, 3].map(d => {
    const v = h.par + d;
    return `<span class="chip big sc${h.s === v ? ' on' : ''}" data-action="live-set" data-k="s" data-v="${v}">
      <b>${v}</b><i>${SC[d]}</i></span>`;
  }).join('');
  const outlier = h.s != null && (h.s < h.par - 1 || h.s > h.par + 3)
    ? `<span class="chip big sc on" data-action="live-set" data-k="s" data-v="${h.s}"><b>${h.s}</b><i>${h.s - h.par > 0 ? '+' + (h.s - h.par) : h.s - h.par}</i></span>` : '';

  const last = L.cur === L.holes.length - 1;

  // One body per row, shared verbatim by both layouts — same chips, same data-actions,
  // so the full card and quick view can never drift apart on what a tap records.
  // Yards to the hole for the shot into the green: optional, one tap, and it sits ABOVE
  // the club chips because the club tap is what answers the row and moves on. Skipping
  // it costs nothing; it adds no row of its own, so the finished-hole fold is unchanged.
  const ayRow = `<div class="lvay"><div class="qhint">${par3 ? 'Yards to the hole · optional' : 'Yards to the hole'}</div>
    <div class="lvgrid g4">${APP_DIST.map(d =>
      `<span class="chip big ay${h.ay === d.k ? ' on' : ''}" data-action="live-set" data-k="ay" data-v="${d.k}">${d.lab}</span>`).join('')}</div>
    <div class="qhint">Club</div></div>`;
  const bodies = {
    tee: (par3 ? ayRow : '') + clubRow('tee', teeClubs, 4),
    fw: `<div class="lvgrid g5">
      ${chip('fw', 'hit', 'Hit', h.fw === true)}
      ${chip('fw', 'L', 'Left', h.fw === false && h.fmiss === 'L', 'bad')}
      ${chip('fw', 'R', 'Right', h.fw === false && h.fmiss === 'R', 'bad')}
      ${chip('fw', 'X', 'Other', h.fw === false && !h.fmiss, 'bad')}
      ${chip('fw', 'OB', 'OB', h.fw === false && h.fmiss === 'OB', 'ob')}</div>`,
    app: ayRow + clubRow('app', clubs, 5),
    green: `<div class="lvgrid g3">
      ${chip('green', 'hit', 'Hit', h.gir === true)}
      ${chip('green', 'S', 'Short', h.gir === false && h.gmiss === 'S', 'bad')}
      ${chip('green', 'L', 'Left', h.gir === false && h.gmiss === 'L', 'bad')}
      ${chip('green', 'R', 'Right', h.gir === false && h.gmiss === 'R', 'bad')}
      ${chip('green', 'Lg', 'Long', h.gir === false && h.gmiss === 'Lg', 'bad')}
      ${chip('green', 'OB', 'OB', h.gir === false && h.gmiss === 'OB', 'ob')}</div>${
      // Separate toggle, not a sixth direction: a short one you had no play at is both
      // short AND conceded, and only the second fact tells you which club to blame.
      par3 ? '' : `<div class="lvgrid g1"><span class="chip big ns${h.noshot ? ' on' : ''}"
        data-action="live-set" data-k="noshot" data-v="1">No shot at it</span></div>`}`,
    putts: `<div class="lvgrid g6">${[0,1,2,3,4,5].map(p =>
      chip('putts', p, p === 5 ? '5+' : p, h.putts === p)).join('')}</div>`,
    pm: `<div class="lvgrid g6">${PUTT_DIST.map(d =>
      chip('pm', d.k, d.lab, h.pm === d.k && !h.gimme)).join('')}
      ${chip('gimme', '1', 'Given', !!h.gimme, 'ns span')}</div>`,
    s: `<div class="lvgrid g5">${scores}</div>
      <div class="lvgrid g3 lvsub">${outlier}
      <span class="chip big" data-action="live-bump" data-d="1">+1</span>
      <span class="chip big" data-action="live-bump" data-d="-1">−1</span></div>`,
    // The one thing on this screen that wants a keyboard, and the only field that records
    // WHY. Carried, never parsed — nothing in the app reads it, and the header says so.
    note: (h.note || h.noteOpen)
      ? `<textarea id="lvHoleNote" class="lvnote" rows="2"
          placeholder="Quoted back to you on this hole. Nothing reads it.">${esc(h.note || '')}</textarea>`
      : `<div class="lvgrid g1"><span class="chip big note" data-action="live-note">＋ Add a note</span></div>`,
  };

  const quick = !!S.settings.liveQuick;
  const scName = d => ({ '-2':'Eagle', '-1':'Birdie', 0:'Par', 1:'Bogey', 2:'Double', 3:'Triple' })[d]
    || (d > 0 ? '+' + d : String(d));
  const dirLab = m => m === 'OB' ? 'OB'
    : (MISS_LAB[m] ? MISS_LAB[m][0].toUpperCase() + MISS_LAB[m].slice(1) : m);
  // The value column: what the row already says, so a shut row still reads. Null = blank.
  const qVal = r => {
    const ayTxt = h.ay && AD[h.ay] ? ' · ' + AD[h.ay].lab + ' yd' : '';
    if(r === 'tee') return h.tee ? { txt: esc(clubTag(h.tee)) + (par3 ? ayTxt : ''), carry: !!h.teeAuto }
      : (par3 && ayTxt ? { txt: ayTxt.slice(3) } : null);
    if(r === 'fw') return h.fw == null ? null
      : { txt: h.fw ? 'Hit' : (h.fmiss ? dirLab(h.fmiss) : 'Other') };
    if(r === 'app') return h.app ? { txt: esc(clubTag(h.app)) + ayTxt } : (ayTxt ? { txt: ayTxt.slice(3) } : null);
    if(r === 'green') return h.gir == null ? null
      : { txt: (h.gir ? 'Hit' : (h.gmiss ? dirLab(h.gmiss) : 'Miss')) + (h.noshot ? ' · no shot' : '') };
    if(r === 'putts') return h.putts == null ? null : { txt: String(h.putts) };
    if(r === 'pm') return h.gimme ? { txt: 'given' }
      : (h.pm ? { txt: PD[h.pm].lab + ' ft' } : null);
    if(r === 's') return h.s == null ? null : { txt: h.s + ' · ' + scName(h.s - h.par) };
    if(r === 'note') return h.note ? { txt: '✎' } : null;
    return null;
  };
  // One label and one hint per row, shared by both layouts — a row can't be called two
  // things on two screens. On a par 3 the tee shot IS the approach, so the green section
  // says so rather than sitting there looking like a second shot he never hit.
  const QLAB = { tee:'Tee club', fw:'Fairway', app:'Club in',
    green: par3 ? 'Green · from the tee' : 'Green',
    putts:'Putts', pm:'Putt made', s:'Score', note:'Note' };
  const QHINT = { tee: h.teeAuto ? `LAST TIME: ${clubName(h.tee)}` : '',
    fw:'OB is two strokes — tap it and the app counts them', app:'optional',
    green: par3 ? '' : 'the drive left you nothing', putts:'the total',
    pm:'feet — how long the one you holed was',
    note:'CARRIED · NEVER PARSED' };
  const open = qOpenRow(h);
  const quickCard = `<div class="card lvcard qcard">
    ${qRows(h).map(r => {
      const v = qVal(r), on = open === r;
      return `<div class="qrow${on ? ' open' : ''}">
        <div class="qhead" data-action="live-qrow" data-r="${r}">
          <span class="qlab">${QLAB[r]}</span>
          <span class="qval${v ? (v.carry ? ' carry' : '') : ' none'}">${v ? v.txt : '—'}</span>
        </div>
        ${on ? `<div class="qbody">${QHINT[r] ? `<div class="qhint">${QHINT[r]}</div>` : ''}${bodies[r]}</div>` : ''}
      </div>`;
    }).join('')}
  </div>`;

  // ---- Progressive disclosure: a section exists only once it CAN be answered ----
  // Most of this the logger already did (a par 3 has no fairway and no separate approach;
  // the made-putt row needs a putt). The one addition is
  // the fairway, which now waits for a tee club: "where did that go" is not a question
  // until there is a shot to ask it about, and the tee section carries the line that says
  // so, so the row can never look like something the app forgot to show.
  const secs = qRows(h).map(k => ({ k, lab:QLAB[k], hint:QHINT[k], body:bodies[k] }));
  // Only sections that have JUST appeared animate. Which ones were on screen last draw is
  // a property of the screen and not of the round, so it is a module variable — it never
  // touches S.live and so can never reach the saved card. Arriving at a hole resets it:
  // there the whole hole slides in and animating nine sections on top of that would be a
  // fairground, not a reveal.
  const arrived = lvHoleSeen !== L.cur;
  if(arrived){ lvHoleSeen = L.cur; lvSeen = new Set(secs.map(s => s.k)); }
  secs.forEach(s => { if(!lvSeen.has(s.k)){ s.rev = true; lvSeen.add(s.k); } });
  const section = s => `<section class="card lvsec${s.rev ? ' rev' : ''}" data-sec="${s.k}">
    <div class="lvsl">${esc(s.lab)}${s.hint
      ? `<span${s.k === 'tee' && h.teeAuto ? ' class="lit"' : ''}>${esc(s.hint)}</span>` : ''}</div>
    ${s.body}${s.k === 'tee' && !par3 && !h.tee
      ? '<p class="lvwait">Pick the club and the fairway opens underneath.</p>' : ''}
  </section>`;
  const fullCard = secs.map(section).join('');

  // The hole's prep is built here and rendered BELOW the scoring card (Jack's call,
  // Aug 20): on the hole he wants the next-hole button and the chips at the top of
  // the screen and the plan underneath them. It still opens on arrival at every hole
  // and still leads with the one line to act on — only its position changed.
  const prep = (() => {
    const hn = briefHole(liveBriefing(L), h.n);
    const rec = holeRecord(L.course, h.n);
    if(!hn && !rec) return '';
    // One phrasing for both slots: the header already says whose record it is, so the
    // line never has to repeat "here" after a label that just said it.
    const line = !rec ? '' : (rec.n === 1
      ? `<b>${rec.best}</b> (${rec.over > 0 ? '+' : ''}${rec.over}) · 1 play`
      : `<b>${rec.n} plays</b> · ${rec.avg > 0 ? '+' : ''}${rec.avg.toFixed(1)} a hole · best ${rec.best}`)
      + (rec.clubs.length === 1 ? ` · ${esc(clubName(rec.clubs[0]))} off the tee` : '');
    const eating = rec && rec.n >= 2 && rec.avg >= 1.5;
    const why = hn && Array.isArray(hn.why) ? hn.why : [];
    // With a plan, the record is a quiet footer. Without one it IS the content, so it
    // becomes the bullets rather than a footnote to nothing.
    const head = ['Hole ' + h.n]
      .concat(hn && hn.yds ? [hn.yds + ' yds'] : [])
      .concat(hn ? ['from your prep'] : ['your record']);
    // STARTS COLLAPSED (Jack's call, Aug 20) and opens with one tap. That only works
    // because shut is not empty: the header keeps the ONE line to act on, so the default
    // state still delivers the decision and it is the reasoning behind it that costs a tap.
    // Per hole, and deliberately not sticky — the next hole has its own plan.
    // `intelOpen` is UI state on S.live and never reaches the saved card.
    const shut = !h.intelOpen;
    // Shut is not empty: the header keeps the one line to act on — and once he has set his
    // own club, THAT is the line to act on, not the plan's. Getting this wrong would leave
    // the collapsed card (the default state on arrival at a hole) still telling him to hit
    // the club he overruled.
    const gist = myCall(hn) ? `<b>${esc(myCall(hn))}</b> <span class="faint">· your call</span>`
      : hn && hn.play ? emph(hn.play) : (hn && hn.note ? emph(hn.note) : line);
    return `<div class="card flat holeintel${shut ? ' shut' : ''}">
      <div class="lvlab hi-head" data-action="live-intel">${head.join(' · ')}
        <b class="hi-tog">${shut ? '▸' : '▾'}</b></div>
      ${shut ? (gist ? `<p class="hi-gist" data-action="live-intel">${gist}</p>` : '') : `
      ${hn && !hn.play && hn.note ? `<p class="sm" style="margin-top:2px">${emph(hn.note)}</p>` : ''}
      ${(() => {
        // Fixed labels in a fixed order, each one rendered only if the hole has it. The
        // value is that LEAVES is always in the same place on every hole that has one —
        // which is exactly what a four-slot template gets right and a paragraph doesn't.
        // The decision is the first row rather than a headline: same grid, read first.
        if(!hn) return '';
        const rows = holeRows(hn);
        if(!rows.length && !rec) return '';
        return `<dl class="hi-grid">
          ${rows.map(([k, v, cls]) => `<dt>${esc(k)}</dt><dd class="${cls}">${v}</dd>`).join('')}
          ${rec ? `${rows.length ? '<div class="hi-sep"></div>' : ''}
            <dt class="was">Last</dt><dd class="was">${line}${
            eating ? ' — <b class="hot">play it as a bogey hole</b>' : ''}</dd>
            ${rec.notes.map(p => `<dt class="was">Wrote</dt>
              <dd class="was">&ldquo;${esc(p.note)}&rdquo; <span class="faint">${fmtDate(p.date)}</span></dd>`).join('')}` : ''}
        </dl>`;
      })()}
      ${why.length || !hn ? `<ul class="hi-why">
        ${why.map(w => `<li>${emph(w)}</li>`).join('')}
        ${!hn && rec ? `<li>${line}</li>` : ''}
        ${!hn ? (rec ? rec.notes : []).map(p => `<li>You wrote here ${fmtDate(p.date)}: &ldquo;${esc(p.note)}&rdquo;</li>`).join('') : ''}
        ${!hn && eating ? `<li class="hot"><b>This one has been eating you</b> — play it as a bogey hole on purpose</li>` : ''}
      </ul>` : ''}`}
    </div>`;
  })();

  // ---- The hole strip: eighteen bars, the round at a glance and a way to any hole ----
  // Solid = where you are. Filled at 72% = played, at or under par. At 40% = played, over.
  // At 16% = not played. It is deliberately NOT a scorecard: it is a progress bar you can
  // tap, and the number it carries is "how is this going" rather than a score per hole.
  // Eighteen targets across one phone cannot each be 44px wide — no arrangement of them
  // can — so the strip is a shortcut with a 30px-tall hit area, and the 44px+ Back / Next
  // buttons in the footer remain the primary way between holes.
  const bar = (x, i) => `<span class="lvbar${i === L.cur ? ' cur'
    : x.s == null ? '' : x.s <= x.par ? ' ok' : ' over'}${x.note ? ' noted' : ''}"
    data-action="live-goto" data-i="${i}" title="Hole ${x.n}"></span>`;

  return `
  <div class="lvhead">
    <div class="lvhe">LIVE · ${esc((L.course || '').toUpperCase())}${
      L.tees ? ` · ${esc(String(L.tees).toUpperCase())}` : ''}</div>
    <div class="lvhr">
      <div class="lvhn">Hole ${h.n}<span class="lvhs">
        <button class="lvpar${h.parAuto ? ' auto' : ''}" data-action="live-par">PAR ${h.par}</button>${
        // A par nobody has confirmed renders HALF-LIT — dashed, the same "this is not a
        // record" language the guessed cells on the card check use — so a placeholder can
        // never sit there looking like a scorecard. One tap cycles 3 · 4 · 5, which is the
        // whole card check in miniature; the Card button opens all eighteen.
        h.si ? `<i>SI ${h.si}</i>` : ''}</span></div>
      <div class="lvhb">
        <button class="lvfin ghost" data-action="live-card-open">Card</button>
        <button class="lvfin" data-action="live-finish">Finish</button>
      </div>
    </div>
    <div class="lvbars">${L.holes.map(bar).join('')}</div>
    <div class="lvhf"><span>${t.n ? `THRU ${t.n} · ${t.over > 0 ? '+' : ''}${t.over}` : 'NOT STARTED'}</span>
      ${prepCourse ? (window.CaddieElevation?.slot(prepCourse.id, h.n, 'chip') || '') : ''}
      <span class="lvsaved">● SAVED</span></div>
  </div>

  ${prepCourse ? `<div class="cp-live-guides">${guideCourse ? `<button type="button" class="btn" data-action="live-hole-guide" data-course="${esc(guideCourse.id)}" data-n="${h.n}" aria-haspopup="dialog">Hole guide ⤢</button>` : ''}${prepCourse.holes.some(item=>item.n===h.n&&item.mapReady!==false) ? `<button type="button" class="btn" data-action="live-hole-map" data-course="${esc(prepCourse.id)}" data-n="${h.n}" aria-haspopup="dialog">Interactive map ⤢</button>` : '<span class="sm faint">Hole map under review · your scorecard and plan are ready.</span>'}</div>` : ''}
  ${prep}

  <div class="lvseg">
    <span class="${quick ? '' : 'on'}" data-action="live-view" data-v="">Full card</span>
    <span class="${quick ? 'on' : ''}" data-action="live-view" data-v="1">⚡ Quick view</span>
  </div>

  <div class="lvwrap${arrived ? ' slide' : ''}">
    ${quick ? quickCard : fullCard}
  </div>

  <div class="lvfoot">
    <button class="lvback"${L.cur === 0 ? ' disabled' : ''} data-action="live-nav" data-d="-1">‹</button>
    <button class="lvnext" data-action="live-nav" data-d="1">${
      last ? 'Finish card' : `Hole ${L.holes[L.cur + 1].n}`} ›</button>
  </div>
  <div class="formrow" style="margin-top:12px">
    <button class="btn ghost tiny" data-action="go" data-view="home">Pause · back to Home</button>
    <button class="btn ghost tiny" data-action="live-discard">Discard round</button>
  </div>
  <p class="sm faint" style="margin-top:10px">Everything except the score is optional — skip a row and it simply isn't recorded, rather than being guessed. Tap a lit chip again to clear it. A <b>half-lit</b> tee club is one carried over from the last time you played this hole, or from earlier in this round: leave it if it's right, tap another club if it isn't.</p>`;
}

function liveFinish(L){
  const r = liveRound(L);
  const a = roundAnalysis(r);
  const t = liveThru(L);
  const lit = new Set(L.troubles || []);
  const skipped = L.holes.length - r.holes.length;
  return `
  <button class="backlink" data-action="live-nav" data-d="-1">← Back to the card</button>
  <div class="card">
    <h2>${esc(L.course)}</h2>
    <p class="sm faint">${fmtDate(L.date)}${L.routingLabel ? ' · '+esc(L.routingLabel) : L.nine ? ` · ${L.nine === 'F' ? 'front' : 'back'} nine` : ''} · ${r.holes.length} holes${
      skipped ? ` · ${skipped} not scored, they won't be counted` : ''}</p>
    <div class="rowgrid g3" style="margin-bottom:4px">
      <div class="stat"><div class="v">${r.score || '—'}</div><div class="l">Score</div></div>
      <div class="stat"><div class="v">${t.over > 0 ? '+' : ''}${t.over}</div><div class="l">vs par</div></div>
      <div class="stat"><div class="v">${r.putts ?? '—'}</div><div class="l">Putts</div></div>
    </div>
    ${a.nines.length === 2 ? `<p class="sm">Out <b>${a.nines[0].score}</b> · In <b>${a.nines[1].score}</b>.</p>` : ''}
    ${a.gir.n || a.fw.n ? `<p class="sm">${a.gir.n ? `Greens <b>${a.gir.hit}/${a.gir.n}</b>` : ''}${
      a.gir.n && a.fw.n ? ' · ' : ''}${a.fw.n ? `Fairways <b>${a.fw.hit}/${a.fw.n}</b>` : ''}.</p>` : ''}
    ${(ob => ob ? `<p class="sm"><b class="warn">${ob} out of bounds</b> — ${ob * 2} strokes of penalty on the card.</p>` : '')(
      (a.fw.miss.OB || 0) + (a.gir.miss.OB || 0))}
  </div>

  ${(notes => notes.length ? `<div class="card">
    <h2 style="margin-top:0">Your notes</h2>
    <dl class="holenotes">${notes.map(h => `<dt>${h.n}</dt><dd>${esc(h.note)}</dd>`).join('')}</dl>
    <p class="sm faint">Written on the hole. They save with the card and open with it — go back and edit any of them before you save.</p>
  </div>` : '')(r.holes.filter(h => h.note))}

  <div class="card">
    ${fullCard(r) ? `${(() => {
      // ONE TAP INSTEAD OF THREE FIELDS. Rating and slope are the only reason a round he
      // logged himself reaches his index, and they are also the two numbers nobody knows
      // standing in the car park — so where the course's card is on file with its tee
      // rows, they are chips. Eighteen holes only: these are 18-hole ratings, and a
      // nine-hole differential needs a nine-hole one, so offering them on a nine would
      // quietly put a wrong number into the estimate.
      const pub = r.holes.length >= 18 ? publishedCard(L.course, null) : null;
      if(!pub || !pub.tees || !pub.tees.length) return '';
      return `<label>Tees played</label>
      <div class="chips" style="margin-bottom:10px">${pub.tees.map(t =>
        `<span class="chip${(L.tees || '').toLowerCase() === String(t.t).toLowerCase() ? ' on' : ''}"
          data-action="live-tee" data-t="${esc(t.t)}" data-r="${t.r}" data-s="${t.s}">${esc(t.t)}
          <i class="teer">${t.r}/${t.s}</i></span>`).join('')}</div>
      <p class="sm faint" style="margin-top:-4px;margin-bottom:10px">Off ${esc(cardSrcShort(pub.src))}. Tap the tees you played and the rating and slope fill in — that is what turns this card into a handicap differential.</p>`;
    })()}<div class="formrow g3">
      <div><label>Tees</label><input id="lvTees" value="${esc(L.tees || '')}" placeholder="Blue"></div>
      <div><label>Rating</label><input id="lvRating" inputmode="decimal" value="${L.rating ?? ''}" placeholder="—"></div>
      <div><label>Slope</label><input id="lvSlope" inputmode="numeric" value="${L.slope ?? ''}" placeholder="—"></div>
    </div>
    ${(() => {
      // What this card is about to DO to the number on Today. A round that visibly moves
      // the index is the whole point of asking for a rating at all, and a round that
      // cannot move it should say so here rather than on the way past.
      const b = indexBasis(), now = estIndex();
      const diff = roundDiff({ ...r, rating: L.rating, slope: L.slope });
      if(diff == null) return `<p class="sm faint">Rating and slope are what turn this into a handicap differential. Both or neither — leave them blank and Claude can backfill them later. ${
        b.n ? `You have <b>${b.n}</b> rated card${b.n === 1 ? '' : 's'} on file${b.short ? `, and the estimate needs ${b.short} more` : ''}.`
            : 'None of your cards carry one yet, so the estimated index on Today has nothing to work from.'}</p>`;
      const after = (() => {
        const d = S.rounds.map(roundDiff).concat([diff]).filter(v => v != null).sort((x, y) => x - y);
        if(d.length < 3) return null;
        const n = Math.max(1, Math.round(d.length * 0.4));
        return d.slice(0, n).reduce((x, y) => x + y, 0) / n;
      })();
      return `<p class="sm"><b>Differential ${diff.toFixed(1)}.</b> ${
        after == null ? `That makes ${b.n + 1} rated card${b.n ? 's' : ''} — the estimated index starts at three.`
        : now == null ? `Your estimated index starts here: <b>${after.toFixed(1)}</b>.`
        : Math.abs(after - now) < 0.05 ? `Your estimated index stays at <b>${after.toFixed(1)}</b>.`
        : `Your estimated index moves <b>${now.toFixed(1)} → ${after.toFixed(1)}</b>.`}</p>`;
    })()}`
    : `<div><label>Tees</label><input id="lvTees" value="${esc(L.tees || '')}" placeholder="Blue"></div>
    <p class="sm faint" style="margin-top:8px">${r.holes.length} holes isn't a full nine or eighteen, so this card gets no course rating — a part-round can't produce a handicap differential, and forcing one would drag your estimated index somewhere false. Everything else about it still counts.</p>`}
    <label>What gave you trouble? (pre-ticked from your card — adjust it)</label>
    <div class="chips" id="troubleChips">
      ${TROUBLES.map(([k, lab]) => `<span class="chip${lit.has(k) ? ' on' : ''}" data-trouble="${k}">${lab}</span>`).join('')}
    </div>
    <label>Anything else</label>
    <textarea id="lvNote" rows="2" placeholder='"Wind got me on the back nine…"'>${esc(L.note || '')}</textarea>
  </div>

  <!-- The save, pinned. It used to be the last thing in the form card above, under the tee
       chips, the rating fields, the differential line, the trouble chips and the notes box
       — about a screen and a half down a 390px phone, which is how a round can be
       finished and never saved. Sticky, not fixed: it stays in the flow, so at the bottom
       of the page it settles above the explainer rather than covering it. -->
  <div class="lvsave">
    <p><b>${r.holes.length} hole${r.holes.length === 1 ? '' : 's'} logged</b> — not saved until you tap this.</p>
    <button class="btn" data-action="live-save">Save round → see the breakdown</button>
  </div>

  <div class="card flat">
    <p class="sm">Saving drops you straight into this round's own card, where the hole-by-hole detail you just logged turns into the miss patterns, the scrambling rate and the coaching. Everything also folds into the season numbers on <b>Rounds</b>.</p>
    <button class="btn ghost tiny" data-action="live-discard" style="margin-top:8px">Discard this round</button>
  </div>`;
}

// ----- Data / backup -----
function dataView(){
  return `
  <button class="backlink" data-action="go" data-view="home">← Home</button>
  <div class="card">
    <h2>Backup</h2>
    <p class="sm">Everything lives in this browser. Export a JSON backup any time; import it on a new phone to restore.</p>
    <div class="formrow" style="margin-top:10px">
      <button class="btn" data-action="export">Export backup</button>
      <button class="btn ghost" data-action="import">Import backup</button>
    </div>
    <input type="file" id="importFile" accept=".json" style="display:none">
  </div>
  <div class="card">
    <h2>Profile</h2>
    <div class="formrow">
      <div><label>Handicap</label><input id="pfHcp" inputmode="decimal" value="${esc(S.profile.handicap)}"></div>
      <div style="align-self:end"><button class="btn ghost" data-action="save-profile">Save</button></div>
    </div>
  </div>
  <div class="card">
    <h2>This version</h2>
    <p class="sm">Running build <b>${BUILD}</b>. The app checks for a new one every time you
    open it and refreshes itself when it finds one — if this number is behind what Claude
    just shipped, that's worth saying, because it means the update didn't land.</p>
    <button class="btn ghost tiny" data-action="check-update" style="margin-top:8px">Check for an update</button>
  </div>
  <div class="card">
    <h2>Danger zone</h2>
    <p class="sm">Reset wipes all logged data and restores the original seed.</p>
    <button class="btn burg" data-action="reset" style="margin-top:8px">Reset app</button>
  </div>`;
}

// Wear advances once per round played, whichever way the round was logged.
function bumpGearCounters(){
  S.settings.gripRounds++;
  S.clubs.forEach(c => { if(c.cat === 'wedge' && c.status === 'gaming') c.rounds = (c.rounds || 0) + 1; });
}

// ---------- Actions ----------
const ACTIONS = {
  'live-hole-guide': el => window.CaddieCoursePrep?.openGuide(el.dataset.course,+el.dataset.n),
  'live-hole-map': el => window.CaddieCoursePrep?.openLiveMap(el.dataset.course,+el.dataset.n),
  'open-golfplus': () => location.assign('./?today=golfplus'),
  'open-links': () => render('links'),
  'open-course-prep': el => { if(!el?.dataset.course)window.CaddieCoursePrep?.openNearest(); window.CaddieCoursePrep?.openHole(el?.dataset.n || 1,el?.dataset.course); render('courseprep'); },
  'hq-explore': () => window.CaddieExplorer?.open(),
  'hq-back': () => {
    if(window.history?.state?.hq===1 && window.history.state.depth>0) {
      window.history.back(); return;
    }
    const previous=hqTrail.pop();if(!previous)return;
    hqGoingBack=true;render(previous.view,previous.arg);hqGoingBack=false;
    window.scrollTo(0,previous.y||0);
  },
  'hq-journey-step': el => {
    const step=el.dataset.step;
    if(step==='course') return render('rounds','courses');
    if(step==='prep') return render('rounds','prep');
    if(step==='guide'){
      const name=current.view==='live'?S.live?.course:current.view==='round'?S.rounds?.[+current.arg]?.course:null;
      const source=name&&window.CaddieCoursePrep?.findCourse(name);
      if(source)window.CaddieCoursePrep.openHole(1,source.id);
      if(current.view!=='courseprep'||source)render('courseprep');
      document.querySelector('.cp-map-panel')?.scrollIntoView({block:'start',behavior:'smooth'});
      return;
    }
    if(step==='score'){
      const name=current.view==='courseprep'?window.CaddieCoursePrep?.courseName:
        current.view==='round'?S.rounds?.[+current.arg]?.course:null;
      render('live');
      if(!S.live && name){
        try { sessionStorage.setItem('caddiehq_live_course_prefill_v1', name); } catch {}
        const input=document.getElementById('lvCourse');
        if(input){input.value=name;syncLiveRouting();}
      }
      return;
    }
    if(step==='recap'){
      if(current.view==='round')return render('round',current.arg);
      const name=current.view==='courseprep'?window.CaddieCoursePrep?.courseName:
        current.view==='live'?S.live?.course:null;
      const i=hqLatestRoundIndex(name);
      return i===null ? render('rounds','cards') : render('round',i);
    }
  },
  'hq-route': el => {
    render(el.dataset.view||'home',el.dataset.seg);
    const target=document.getElementById(el.dataset.target);
    if(target){revealSection(target);target.scrollIntoView({behavior:'smooth',block:'start'});}
  },
  'session-category': el => render('sessions', el.dataset.kind || 'days'),
  'meaning': el => openMeaning(el.dataset.metric, {
    view: el.dataset.view, seg: el.dataset.seg, i: el.dataset.i,
    prov: el.dataset.prov, value: el.dataset.value, unit: el.dataset.unit }),
  'open-number': el => openMeaning(el.dataset.metric, {
    view: el.dataset.view, seg: el.dataset.seg, i: el.dataset.i,
    prov: el.dataset.prov, value: el.dataset.value, unit: el.dataset.unit }),
  'numbers-filter': el => { numbersFilter = el.dataset.k; rerender(); },
  'focus-search': () => {
    const i = document.getElementById('hqSearch');
    if(i){ i.focus(); i.scrollIntoView({ behavior:'smooth', block:'start' }); }
  },
  // `data-seg` is how a link asks for one FACE of a multi-segment view (Rounds). Every
  // other view ignores it, so one action still covers every link in the app.
  'go': el => { editingCourse = null; if(el.dataset.disc)gameLab=el.dataset.disc; render(el.dataset.view, el.dataset.seg); },
  // Switching segment is not going anywhere — it is the same tab showing a different face
  // of the same subject — so it redraws in place and keeps the scroll. current.arg has to
  // move with it, or the next rerender() (a chip tap, a saved course) would snap back.
  'rounds-seg': el => { if(!ROUND_SEGS.some(s=>s.k===el.dataset.k))return; roundsSeg=el.dataset.k; rememberRoundsSeg(roundsSeg); render('rounds',roundsSeg); },
  // Same rule for the labs hub: picking a lab is the page showing a different face of
  // itself, so it redraws in place. Tapping the lab that is already selected OPENS it,
  // which is a navigation and goes through `go`.
  'game-lab': el => { gameLab = el.dataset.disc; rerender(); },
  'open-round': el => render('round', +el.dataset.i),
  'review-hole': el => {
    const n=Number(el.dataset.hole);
    if(!Number.isInteger(n)||n<1||n>18)return;
    const target=document.querySelector(`details[data-review-hole="${n}"]`)||document.querySelector(`tr[data-review-hole="${n}"]`);
    if(!target)return;
    if(target.matches('details'))target.open=true;
    let parent=target.parentElement;
    while(parent){if(parent.matches('details'))parent.open=true;parent=parent.parentElement;}
    const focus=target.querySelector('summary')||target;
    focus.setAttribute('tabindex','-1');focus.focus({preventScroll:true});
    target.scrollIntoView({behavior:'smooth',block:'start'});
  },
  'save-review-identity': el => {
    const shot = document.getElementById('rrshot').value;
    const actualClub = document.getElementById('rrclub').value || null;
    const intent = document.getElementById('rrintent').value;
    (S.reviewClubOverrides ||= {})[`${el.dataset.round}:${shot}`] = { actualClub, intent };
    save(); rerender(); toast('Shot identity saved');
  },
  'save-review-test': el => {
    const a = document.getElementById('rr125'), b = document.getElementById('rr150');
    const conditions = document.getElementById('rrconditions').value.trim();
    const vals = [a,b].map(x => x.value.trim() === '' ? NaN : Number(x.value));
    if(vals.some(x => !Number.isInteger(x) || x < 0 || x > 10) || !conditions){
      document.getElementById('rr-error').textContent = 'Enter whole-number results from 0–10 and the clubs / conditions.'; return;
    }
    (S.reviewTests ||= []).push({ testId:el.dataset.test, date:today(), a:vals[0], b:vals[1], conditions });
    save(); rerender(); toast('Simulator test saved');
  },

  // ----- Live round -----
  'live-new': () => render('live'),
  // Opens Today on Play, where the round in progress is logged.
  'play-continue': () => { window.todayOpenAt = '#play'; window.openCaddieToday(); },
  'live-pick': el => { const i = $('#lvCourse'); if(i) i.value = el.dataset.course; syncLiveRouting(); showPicks(false); },
  'live-start': () => {
    const typed = $('#lvCourse').value.trim();
    if(!typed) return toast('Name the course first');
    // Snap to the spelling already on record. Course name is the join key for prior
    // layouts, the worst-holes table and a briefing's history link, so "sterling farms"
    // thumbed in on the first tee must not fork off from "Sterling Farms Golf Course".
    const known = [...S.courses.map(c => c.name), ...S.rounds.map(r => r.course)]
      .find(n => n && n.toLowerCase() === typed.toLowerCase());
    const pack=window.CaddieCoursePrep?.findCourse(typed);
    const course = known || pack?.name || typed;
    const routing=pack?.routings?.find(r=>r.id===document.getElementById('lvRouting')?.value) || pack?.routings?.[0];
    const date = $('#lvDate').value || today();
    const nine = routing ? null : $('#lvNine').value || null;
    const prior = priorLayout(course, nine, routing?.id);
    const pub = publishedCard(course, nine);
    const first = nine === 'B' ? 10 : 1;
    const holes = [];
    const physicalHoles=routing?.holes || Array.from({length:nine?9:18},(_,i)=>first+i);
    for(const n of physicalHoles){
      const mine = prior && prior.by.get(n);
      const card = pub && pub.by.get(n);
      // His own card, then the published one, then a guess that ADMITS it is a guess.
      const src = mine ? 'mine' : card ? 'card' : 'guess';
      const h = { n, par: mine ? mine.par : card ? card.par : 4,
        si: (mine && mine.si) ?? (card && card.si) ?? null, s:null, parFrom:src };
      // The flag is the whole fix: a guessed par renders half-lit everywhere, exactly
      // like a carried-over tee club, so it can never pass for a prefilled scorecard.
      if(src === 'guess') h.parAuto = true;
      holes.push(h);
    }
    // He's playing it, so it belongs in Courses whether or not he's rated it yet.
    if(!S.courses.some(c => (c.name || '').toLowerCase() === course.toLowerCase())){
      const db = typeof COURSE_DB !== 'undefined'
        ? COURSE_DB.find(c => c.n.toLowerCase() === course.toLowerCase()) : null;
      S.courses.push({ id:uid(), name:course, st: db ? db.st : '', rating:null, pr:null, bucket:false, notes:'' });
    }
    // Straight to the card check rather than to hole 1. One glance at eighteen pars and a
    // total costs a couple of seconds on the first tee; discovering on the 14th that the
    // card has been wrong all day costs the round's data, which is what happened Aug 20.
    S.live = { date, course, nine, ...(routing?{routingId:routing.id,routingLabel:routing.name}:{}), cur:0, holes, stage:'card', prevLayout: !!prior,
      cardSrc: prior ? 'mine' : pub ? (pub.ver === 'read' ? 'card' : 'soft') : 'guess',
      cardFrom: prior ? fmtDate(prior.from) : pub ? pub.src : '',
      tees: prior ? prior.tees : '', rating: prior ? prior.rating : null,
      slope: prior ? prior.slope : null, troubles:[], note:'' };
    save(); render('live');
  },
  // Tap a hole on the card check to cycle its par. Same 3/4/5 the hole screen offers, and
  // touching one confirms it: a par he has looked at is no longer a guess.
  'live-card-par': el => {
    const L = S.live; if(!L) return;
    const h = L.holes[+el.dataset.i]; if(!h) return;
    h.par = h.par >= 5 ? 3 : h.par + 1;
    delete h.parAuto; h.parFrom = 'mine';
    save(); rerender();
  },
  'live-card-play': () => {
    const L = S.live; if(!L) return;
    // Confirming the card is a claim about the course, so it clears every guess flag at
    // once — he has now seen the pars, which is exactly what the screen is for.
    L.holes.forEach(h => { delete h.parAuto; if(h.parFrom === 'guess') h.parFrom = 'mine'; });
    L.stage = 'play'; L.cardOK = true;
    suggestTee(L);
    save(); render('live');
    toast('Round started — good luck');
  },
  // Finish from the header, on whatever hole he is standing on — a nine that stops at the
  // seventh, a match conceded on 15. Same route the last hole's Next button takes, so the
  // troubles come pre-ticked off the card either way.
  'live-finish': () => {
    const L = S.live; if(!L) return;
    syncHoleNote();
    L.stage = 'finish';
    L.troubles = liveTroubles(roundAnalysis(liveRound(L)));
    save(); render('live');
  },
  'live-card-open': () => {
    const L = S.live; if(!L) return;
    syncHoleNote();
    L.stage = 'card'; save(); render('live');
  },
  // Par, on the hole he is standing on: one tap cycles 3 · 4 · 5. It is one control rather
  // than three chips because the header is sticky — every pixel it takes it takes for all
  // eighteen holes — and the Card button beside it opens the full eighteen-par check.
  'live-par': () => {
    const L = S.live, h = L && L.holes[L.cur];
    if(!h) return;
    setHolePar(L, h, h.par >= 5 ? 3 : h.par + 1);
    save(); rerender();
  },
  'live-set': el => {
    const L = S.live, h = L && L.holes[L.cur];
    if(!h) return;
    const k = el.dataset.k, v = el.dataset.v;
    const lit = el.classList.contains('on');   // re-tapping a lit chip clears it
    if(k === 'par'){ setHolePar(L, h, +v); }
    else if(k === 'tee'){
      // Tapping the suggested club CONFIRMS it rather than clearing it — clearing a chip
      // he never chose would be a confusing way to spend the tap this feature just saved.
      const confirming = h.teeAuto && h.tee === v;
      h.teeTouched = true; delete h.teeAuto;
      if(confirming){ /* keep h.tee */ }
      else if(lit) delete h.tee;
      else h.tee = v;
    }
    else if(k === 'app'){ if(lit) delete h[k]; else h[k] = v; }
    // Optional and never the row's answer, so it does not advance quick view.
    else if(k === 'ay'){ if(lit) delete h.ay; else h.ay = v; }
    else if(k === 'fw'){
      if(lit){ delete h.fw; delete h.fmiss; }
      else if(v === 'hit'){ h.fw = true; delete h.fmiss; }
      else { h.fw = false; if(v === 'X') delete h.fmiss; else h.fmiss = v; }
    }
    else if(k === 'green'){
      if(lit){ delete h.gir; delete h.gmiss; }
      else if(v === 'hit'){ h.gir = true; delete h.gmiss; delete h.noshot; }  // on it = you had a shot
      else { h.gir = false; h.gmiss = v; }
    }
    else if(k === 'noshot'){
      if(lit) delete h.noshot;
      // You cannot have no play at the green and still hit it in regulation, so this
      // settles the green result too — but it leaves any direction alone, because a
      // conceded green can still be a factual "finished short".
      else { h.noshot = true; if(h.gir !== false){ h.gir = false; delete h.gmiss; } }
    }
    else if(k === 'putts'){
      if(lit) delete h.putts;
      // Chipped in, or holed from off the green: no putt to measure and nothing anybody
      // could have conceded, so the made-putt row goes with it.
      else {
        h.putts = +v;
        // `pd` is retired but a round already in progress when the app updated can still be
        // carrying one, so it is cleared here rather than left to reach the saved card.
        delete h.pd;
        if(h.putts === 0){ delete h.pm; delete h.gimme; }
      }
    }
    else if(k === 'pm'){ if(lit) delete h.pm; else { h.pm = v; delete h.gimme; } }
    // Given and a made distance are the same slot: it either went in from somewhere, or
    // nobody made him hit it.
    else if(k === 'gimme'){ if(lit) delete h.gimme; else { h.gimme = true; delete h.pm; } }
    else if(k === 's'){ h.s = lit ? null : +v; }
    // Quick view: answering the open row opens the next unanswered one, forward only.
    // The no-shot qualifier doesn't advance — it refines the answer already given — but
    // Given does: it fills the made-putt slot the same way a distance would. Clearing a
    // chip leaves the row open, because an empty row is not answered.
    if(S.settings.liveQuick && k !== 'par'){
      const ROW = { tee:'tee', fw:'fw', app:'app', green:'green', putts:'putts',
        pm:'pm', gimme:'pm', s:'s' };
      const r = ROW[k];
      if(r && r === qOpenRow(h) && qAnswered(h, r)) qAdvance(h, r);
    }
    save(); rerender();
  },
  // The Full card / Quick view switch under the hole's prep. Sticky on purpose — unlike
  // the prep collapse it hides nothing, it's the same taps on a different layout.
  'live-view': el => {
    syncHoleNote();
    if(el.dataset.v) S.settings.liveQuick = true; else delete S.settings.liveQuick;
    save(); rerender();
  },
  // Tap a quick-view row to open it (or close it again) — fixing an earlier answer is
  // one tap on its row, and skipping a row is simply never opening it.
  'live-qrow': el => {
    const L = S.live, h = L && L.holes[L.cur];
    if(!h) return;
    syncHoleNote();
    h.qOpen = qOpenRow(h) === el.dataset.r ? '' : el.dataset.r;
    // Opening the Note row already says "I want to write" — show the box, not a chip
    // asking again. The keyboard still waits for a tap on the box itself.
    if(h.qOpen === 'note') h.noteOpen = true;
    save(); rerender();
  },
  // Open the hole's prep. It arrives folded so the scoring rows are up the screen, and the
  // one line to act on is showing either way — this tap is for the reasoning under it.
  'live-intel': () => {
    const L = S.live, h = L && L.holes[L.cur];
    if(!h) return;
    if(h.intelOpen) delete h.intelOpen; else h.intelOpen = true;
    save(); rerender();
  },
  // The keyboard is opt-in. Everything else on this screen is a chip, and it stays that
  // way — the note row is one tap until he actually wants to type.
  'live-note': () => {
    const L = S.live, h = L && L.holes[L.cur];
    if(!h) return;
    h.noteOpen = true; save(); rerender();
    const box = document.getElementById('lvHoleNote');
    if(box){ box.focus(); box.setSelectionRange(box.value.length, box.value.length); }
  },
  'live-bump': el => {
    const L = S.live, h = L && L.holes[L.cur];
    if(!h) return;
    h.s = Math.max(1, (h.s ?? h.par) + (+el.dataset.d));
    save(); rerender();
  },
  // Changing hole IS a navigation — that one should land at the top of the new hole.
  'live-goto': el => { if(S.live){ syncHoleNote(); S.live.cur = +el.dataset.i;
    suggestTee(S.live); save(); render('live'); } },
  'live-nav': el => {
    const L = S.live; if(!L) return;
    syncHoleNote();
    const to = L.cur + (+el.dataset.d);
    if(L.stage === 'finish'){ L.stage = 'play'; save(); return render('live'); }
    if(to < 0) return;
    if(to >= L.holes.length){
      L.stage = 'finish';
      L.troubles = liveTroubles(roundAnalysis(liveRound(L)));
      save(); return render('live');
    }
    L.cur = to; suggestTee(L); save(); render('live');
  },
  // Tapping a tee set fills the rating and slope from the card on file. The screen
  // redraws, so whatever he had already typed into the note and the other fields is
  // captured first — the same reason every chip on a hole screen saves before it draws.
  'live-tee': el => {
    const L = S.live; if(!L) return;
    syncFinish();
    L.tees = el.dataset.t;
    L.rating = parseFloat(el.dataset.r);
    L.slope = parseInt(el.dataset.s, 10);
    save(); rerender();
  },
  'live-save': () => {
    const L = S.live; if(!L) return;
    syncHoleNote();
    syncFinish();
    const r = liveRound(L);
    if(!r.holes.length) return toast('Score at least one hole first');
    if(L.tees) r.tees = L.tees;
    // A course rating covers a whole nine or eighteen. On a card that stops early it
    // would produce a wildly wrong differential and drag the estimated index with it, so
    // a part-round gets no rating at all — see the note on the review screen.
    if(fullCard(r) && L.rating != null && !isNaN(L.rating) && L.slope){ r.rating = L.rating; r.slope = L.slope; }
    r.note = L.note || '';
    r.troubles = L.troubles || [];
    S.rounds.push(r);
    bumpGearCounters();
    S.live = null; save();
    render('round', S.rounds.length - 1);
    toast('Round saved — this is your card');
  },
  // Backfill a rating onto a card already saved. It only ever ADDS one where there is
  // none — a rating already on a card was either read off the course's own scorecard or
  // sent by Claude, and a chip tap must not be able to overwrite either.
  'round-tee': el => {
    const r = S.rounds[+el.dataset.i];
    if(!r || !fullCard(r) || (r.rating != null && r.slope)) return;
    r.tees = el.dataset.t;
    r.rating = parseFloat(el.dataset.r);
    r.slope = parseInt(el.dataset.s, 10);
    save(); rerender();
    const idx = estIndex();
    toast(idx != null ? `Rating added — est. index ${idx.toFixed(1)}` : 'Rating added');
  },
  'live-discard': () => {
    if(!S.live) return;
    if(!confirm(`Discard the live round at ${S.live.course}? Everything logged for it is lost.`)) return;
    S.live = null; save(); render('home'); toast('Live round discarded');
  },

  'save-deadline': () => {
    const v = $('#deadlineInput').value;
    if(!v) return toast('Pick a date first');
    S.settings.returnDeadline = v; S.settings.deadlineEstimated = false; save(); rerender(); toast('Deadline saved');
  },
  'toggle-action': el => {
    const a = S.actions.find(x=>x.id===el.dataset.id);
    if(a){ a.done = !a.done; save(); rerender(); }
  },
  'add-action': () => {
    const v = $('#newAction').value.trim(); if(!v) return;
    S.actions.push({ id:uid(), text:v, done:false, pri:false }); save(); rerender(); toast('Added');
  },
  'bench-club': el => {
    const select = document.getElementById('bench-' + el.dataset.id);
    if(benchClub(el.dataset.id, el.dataset.member || select?.value)){ save(); rerender(); toast('Moved to bench · history kept'); }
  },
  'sell-club': el => {
    if(sellClub(el.dataset.id)){ save(); rerender(); toast('Marked sold · history kept'); }
  },
  'unsell-club': el => {
    if(unsellClub(el.dataset.id)){ save(); rerender(); toast('Back on the bench'); }
  },
  'start-club': el => {
    const replacement = document.getElementById('restore-' + el.dataset.id)?.value || '';
    const error = startClub(el.dataset.id, replacement, document.getElementById('restore-label-' + el.dataset.id)?.value.trim() || '');
    if(error){
      const message=document.getElementById('restore-error-' + el.dataset.id);
      if(message){ message.textContent=error; message.hidden=false; }
      if(error.includes('playing label')){
        const wrapper=document.getElementById('restore-label-wrap-' + el.dataset.id);
        if(wrapper) wrapper.hidden=false;
        document.getElementById('restore-label-' + el.dataset.id)?.focus();
      }
      return toast(error);
    }
    save(); rerender(); toast('Added to bag · saved carries restored');
  },
  'show-add-club': () => { $('#addClubForm').style.display='block'; $('#clNa').focus(); },
  'add-club': () => {
    const name = $('#clNa').value.trim(); if(!name) return toast('Name it first');
    const club = { id:uid(), name, cat:$('#clCat').value, status:$('#clSt').value,
      spec:$('#clSp').value.trim(), note:$('#clNo').value.trim(), rounds:0,
      loft: $('#clCat').value==='wedge' ? parseInt(($('#clSp').value.match(/\d{2}/)||[])[0]) || undefined : undefined };
    const error = addManualClub(club, $('#clPlay').value.trim(), $('#clReplace').value);
    if(error){ $('#clError').textContent = error; return; }
    save(); rerender(); toast('Club added');
  },
  'save-carries': () => {
    document.querySelectorAll('[data-carry]').forEach(inp => {
      S.carries[+inp.dataset.carry].carry = inp.value ? parseInt(inp.value) : null;
    });
    S.carriesCalibrated = true;
    syncWedgeCarries('ladder');
    save(); rerender(); toast('Carries saved everywhere');
  },
  'save-matrix': () => {
    document.querySelectorAll('[data-matrix]').forEach(inp => {
      const [L,k] = inp.dataset.matrix.split('.'), v = inp.value ? parseInt(inp.value) : null;
      if(!S.matrix[L]){ if(v == null) return; S.matrix[L] = {h:null, t:null, f:null}; } // a wedge added since
      S.matrix[L][k] = v;
    });
    if(Object.values(S.matrix).some(m => m.f != null)) S.carriesCalibrated = true;
    syncWedgeCarries('matrix');
    save(); rerender(); toast('Carries saved everywhere');
  },
  'add-history': () => {
    const v = $('#newHist').value.trim(); if(!v) return;
    S.bagHistory.unshift({ date: today().slice(0,7).replace('-','–'), text:v }); save(); rerender(); toast('Logged');
  },
  'save-fiveft': () => {
    const results = [...document.querySelectorAll('[data-tap]')].map(t=>t.dataset.state);
    if(!results.some(r=>r)) return toast('Tap some balls first');
    S.fiveFt.push({ date: today(), results }); save(); rerender();
    const s = fiveFtScore({results});
    toast(`Saved: ${s.makes}/${s.total} from 5 ft`);
  },
  'drill-done': () => {
    const d = today();
    if(!S.drillDays.includes(d)) S.drillDays.push(d);
    save(); rerender(); toast('Streak alive 🔥');
  },
  // Logging a SPECIFIC drill. Keeps the streak too — the day's work happened either way,
  // and making him tap two buttons for one session is how a log stops being kept.
  'log-drill': el => {
    const id = el.dataset.id;
    const box = $(`#dres-${CSS.escape(id)}`);
    const v = box ? box.value.trim() : '';
    S.drillLog.push({ id, date: today(), v });
    if(!S.drillDays.includes(today())) S.drillDays.push(today());
    save(); rerender();
    toast(v ? `Logged · ${v} 🔥` : 'Logged 🔥');
  },
  // Sent here from a lab's diagnosis card: show only what trains that fault.
  'drills-for': el => {
    drillTag = el.dataset.tag || null;
    S.settings.drillPlace = 'all';   // a fault is trained wherever it is trained
    save(); render('drills');        // render() only clears the tag when leaving the bench
  },
  'clear-drill-tag': () => { drillTag = null; rerender(); },
  // ----- Mental game -----
  'mental-focus': el => {
    const on = el.classList.contains('grn');
    document.querySelectorAll('#mtFocus .chip').forEach(c => c.classList.remove('grn'));
    if(!on) el.classList.add('grn');   // tapping the picked one clears it
  },
  'save-debrief': () => {
    const pick = sel => [...document.querySelectorAll(sel)].filter(c => c.classList.contains('on'));
    const triggers = pick('#mtTriggers .chip').map(c => c.dataset.trig);
    const when = pick('#mtWhen .chip').map(c => c.dataset.when);
    const f = document.querySelector('#mtFocus .chip.grn');
    const note = $('#mtNote').value.trim(), nx = $('#mtNext').value.trim();
    if(!f && !triggers.length && !note && !nx) return toast('Nothing to save yet');
    const ri = $('#mtRound').value;
    const rounds = realRounds().slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 10);
    const r = ri === '' ? null : rounds[+ri];
    S.mental.push({ id:uid(), date: $('#mtDate').value || today(),
      round: r ? { course:r.course, date:r.date, nine:r.nine || null } : null,
      focus: f ? +f.dataset.focus : null, triggers, when, note, next:nx });
    save(); rerender(); toast('Debrief saved');
  },
  'del-debrief': el => {
    S.mental = S.mental.filter(d => d.id !== el.dataset.id);
    save(); rerender(); toast('Deleted');
  },

  'add-session': () => {
    const setup = $('#sesSetup').value.trim(), finding = $('#sesFind').value.trim();
    if(!setup && !finding) return toast('Fill in the session first');
    S.sessions.push({ date: today(), setup, finding }); save(); rerender(); toast('Session logged');
  },
  'save-round': () => {
    const troubles = [...document.querySelectorAll('#troubleChips .chip.on')].map(c=>c.dataset.trouble);
    const r = { date: $('#rdDate').value || today(), course: $('#rdCourse').value.trim(),
      score: $('#rdScore').value ? parseInt($('#rdScore').value) : null,
      putts: $('#rdPutts').value ? parseInt($('#rdPutts').value) : null,
      troubles, note: $('#rdNote').value.trim(), holes: [] };
    if(r.score===null && !r.course && !troubles.length && !r.note) return toast('Log something first');
    S.rounds.push(r);
    bumpGearCounters();
    save(); rerender(); toast('Round saved — Coach updated');
  },
  // ---- His own club on a plan's hole ----
  // The plan being edited is the one on screen: `current.arg` is the briefing id, so there
  // is no way for a stale id to write onto the wrong plan. Every one of these is a
  // rerender() rather than a render() — he has not gone anywhere, and the scroll position
  // on a long plan is the difference between editing a hole and losing your place.
  'plan-pick': el => {
    const n = +el.dataset.n;
    planPick = planPick === n ? null : n;
    rerender();
  },
  'plan-call': el => {
    const b = S.briefings.find(x => x.id === current.arg);
    if(!b) return;
    setPlanCall(b, +el.dataset.n, el.dataset.k);
    rerender();
  },
  'plan-call-clear': el => {
    const b = S.briefings.find(x => x.id === current.arg);
    if(!b) return;
    clearPlanCall(b, +el.dataset.n);
    planPick = null;
    rerender();
    toast('Back to the plan\u2019s call');
  },

  'toggle-sections': el => {
    const box = el.closest('.card');
    const secs = [...box.querySelectorAll('details.sect')];
    const opening = secs.some(d => !d.open);
    secs.forEach(d => { d.open = opening; });
    el.textContent = opening ? 'Collapse all' : 'Expand all';
  },
  'open-session': el => render('session', el.dataset.i),
  'cmp-toggle': el => { const p = cmpPrefs() || {src:'latest'}; const cur = p.clubs || [...document.querySelectorAll('.cmp-chip.on')].map(b=>b.dataset.club); const k = el.dataset.club; p.clubs = cur.includes(k) ? cur.filter(x=>x!==k) : cur.concat(k); cmpSave(p); rerender(); },
  'cmp-src': el => { const p = cmpPrefs() || {clubs:[...document.querySelectorAll('.cmp-chip.on')].map(b=>b.dataset.club)}; p.src = el.dataset.src; cmpSave(p); rerender(); },
  'club-history': el => render('clubhistory', {club:el.dataset.club, from:el.dataset.from}),
  'putter-history': el => render('putterhistory', {id:el.dataset.id}),
  'club-history-back': el => el.dataset.from === 'bag' ? render('bag') : render('sessions', 'cumulative'),
  'open-bay': el => render('bay', el.dataset.i),
  'open-bay-source': el => render('bay', 'source:'+el.dataset.i),
  'build-sim-practice': () => {
    if(S.simPracticePlan?.blocks?.some(b=>b.result)||S.simPracticePlan?.done?.length){
      S.simPracticeHistory=[...(S.simPracticeHistory||[]),S.simPracticePlan].slice(-20);
    }
    S.simPracticePlan=generateSimPracticePlan();save();render('coach');
    document.getElementById('sim-practice-blocks')?.focus();
  },
  'save-sim-practice': el => {
    const p=S.simPracticePlan,i=Number(el.dataset.i),b=p?.blocks?.[i];
    if(!Number.isInteger(i)||!b)return;
    const f=simPracticeFocus(b),box=el.closest('.sim-practice-block');
    if(f.input==='count'){
      const input=box?.querySelector('[data-sim-field="count"]'),raw=input?.value.trim(),n=Number(raw);
      if(!raw||!Number.isInteger(n)||n<0||n>f.max){toast(`Enter a whole number from 0 to ${f.max}`);input?.focus();return;}
      b.result={count:n,savedAt:new Date().toISOString()};
    }else if(f.input==='range'){
      const lowEl=box?.querySelector('[data-sim-field="low"]'),highEl=box?.querySelector('[data-sim-field="high"]');
      const lo=lowEl?.value.trim(),hi=highEl?.value.trim(),low=Number(lo),high=Number(hi);
      const limits=simPracticeKind(b)==='Strike efficiency'?[0,2.5]:simPracticeKind(b)==='Spin consistency'?[0,20000]:[-20,90];
      if(!lo||!hi||!Number.isFinite(low)||!Number.isFinite(high)||low<limits[0]||high>limits[1]||high<low){toast('Enter the recorded low and high, in order');lowEl?.focus();return;}
      b.result={low,high,savedAt:new Date().toISOString()};
    }else return;
    const done=new Set(p.done||[]);done.add(i);p.done=[...done];save();render('coach');
    document.getElementById(`sim-practice-${i}`)?.scrollIntoView({block:'center'});
    toast('Result saved on this device');
  },
  'toggle-sim-practice': el => {
    const p=S.simPracticePlan,i=Number(el.dataset.i);
    if(!p||!Number.isInteger(i)||!p.blocks?.[i])return;
    const done=new Set(p.done||[]);done.has(i)?done.delete(i):done.add(i);p.done=[...done];save();rerender();
  },
  'bay-takeaway-source': el => {
    const i=Number(el.dataset.i),club=el.dataset.club;
    if(!Number.isInteger(i)||!S.bays?.[i])return;
    render('bay','source:'+i);
    const target=[...document.querySelectorAll('.range-evidence-club')].find(x=>x.dataset.club===club)
      ||document.querySelector('.bayvisuals');
    if(target){revealSection(target);target.setAttribute('tabindex','-1');target.focus({preventScroll:true});target.scrollIntoView({behavior:'smooth',block:'start'});}
  },
  // Taking the bay's number is HIS decision, made once, with both figures on screen — which
  // is the whole reason a measured push does not just overwrite the row. It does not set
  // carriesCalibrated: accepting a measurement is not the same act as calibrating by feel.
  'use-bay-carry': el => {
    const row = S.carries[+el.dataset.i];
    if(!row || !row.meas || row.meas.carry == null) return;
    row.carry = row.meas.carry;
    syncWedgeCarries('ladder');
    save(); rerender(); toast('Carry updated from the bay');
  },
  'open-briefing': el => render('briefing', el.dataset.id),
  'open-shelf': el => render('shelf', el.dataset.shelf),
  // Kit and place are filters on a list, so they redraw in place — jumping to the top of
  // the page every time you tap a chip is exactly what rerender() exists to prevent.
  'toggle-kit': el => {
    const k = el.dataset.kit;
    S.kit = haveKit(k) ? S.kit.filter(x => x !== k) : S.kit.concat(k);
    save(); rerender();
  },
  'pick-place': el => { S.settings.drillPlace = el.dataset.place; save(); rerender(); },
  'open-lesson': el => render('lesson', el.dataset.id),
  'edit-course': el => {
    editingCourse = S.courses.find(c=>c.id===el.dataset.id) || null;
    render('courses');   // reachable from the round view too, so go there rather than rerender
    $('#courseFormAnchor')?.scrollIntoView({behavior:'smooth'});
  },
  'cancel-edit-course': () => { editingCourse = null; rerender(); },
  'save-course': () => {
    const name = $('#coNa').value.trim(); if(!name) return toast('Name the course');
    const data = { name, st:$('#coSt').value.trim(),
      rating: $('#coRt').value ? parseFloat($('#coRt').value) : null,
      pr: $('#coPr').value ? parseInt($('#coPr').value) : null,
      notes: $('#coNo').value.trim(), bucket: $('#coBucket').classList.contains('grn') };
    if(editingCourse) Object.assign(editingCourse, data);
    else S.courses.push({ id:uid(), ...data });
    editingCourse = null; save(); rerender(); toast('Course saved');
  },
  'delete-course': () => {
    if(editingCourse){ S.courses = S.courses.filter(c=>c!==editingCourse); editingCourse=null; save(); rerender(); toast('Deleted'); }
  },
  'toggle-demo': el => { const p = S.shortlist[+el.dataset.i]; p.demoed = !p.demoed; save(); rerender(); },
  'save-test': () => {
    const putter = $('#tePutter').value.trim(), makes = $('#teMakes').value;
    if(!putter || makes==='') return toast('Putter + makes needed');
    S.tests.push({ date: today(), putter, makes: parseInt(makes), note: $('#teNote').value.trim() });
    save(); rerender(); toast('Test logged');
  },
  'export': () => {
    const blob = new Blob([JSON.stringify(S, null, 1)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `caddiehq-backup-${today()}.json`;
    a.click(); URL.revokeObjectURL(a.href);
  },
  'import': () => {
    const f = $('#importFile');
    f.onchange = () => {
      const file = f.files[0]; if(!file) return;
      file.text().then(txt => {
        try { const obj = JSON.parse(txt); if(!obj.v) throw 0; S = obj; save(); rerender(); toast('Backup restored'); }
        catch(e){ toast('Not a Caddie HQ backup'); }
      });
    };
    f.click();
  },
  'save-profile': () => { S.profile.handicap = parseFloat($('#pfHcp').value) || S.profile.handicap; save(); rerender(); toast('Saved'); },
  'reset': () => {
    if(confirm('Wipe all logged data and restore the original seed?')){ S = seed(); save(); render('home'); toast('Reset done'); }
  },
  'toggle-theme': () => {
    S.settings.theme = S.settings.theme === 'night' ? 'heritage' : 'night';
    applyTheme(); save();
    toast(S.settings.theme === 'night' ? 'Night mode ☾' : 'Heritage mode ☀');
  },
  'get-weather': () => fetchWeather(true),
  // The only routine way to a new fix. Deliberate, one tap, and it says what it is for —
  // which is the trade for the weather card never asking on its own again.
  'relocate': () => askHere(true, here => weatherAt(here, true)),
  'locate': () => fetchHere(true),
  // Picking Nearest with no fix on file asks for one there and then: the chip is the
  // request. fetchHere() re-renders on its own if the phone answers, and toasts if it
  // doesn't — either way the list stays in its rating order until there's a fix to use.
  'course-sort': el => {
    S.settings.courseSort = el.dataset.k; save();
    if(el.dataset.k === 'dist' && !S.here) fetchHere(true);
    rerender();
  },
  'cheat-open': el => openCheat(el.dataset.disc, el.dataset.id),
  'cheat-close': () => closeCheat(),
  'check-update': async () => {
    const sw=navigator.serviceWorker;
    if(!sw){ toast('No updater on this browser'); return; }
    toast('Checking for updates…');
    try {
      const reg=await sw.getRegistration();
      if(!reg){ toast('Updater not installed yet'); return; }
      await reg.update();
      if(reg.installing || reg.waiting || reg.active?.state==='activating'){
        toast('Installing update…'); return;
      }
      const installed=await window.caddieWorkerBuild?.();
      if(installed===BUILD) toast('Up to date · '+BUILD);
      else if(installed) toast('Running '+BUILD+' · installed '+installed+'. Reopen to refresh.');
      else toast('Running '+BUILD+' · could not verify the installed version');
    } catch { toast('Update check failed. Check your connection and try again.'); }
  },
};

function applyTheme(){
  document.body.classList.toggle('night', S.settings.theme === 'night');
  const b = document.querySelector('.themebtn');
  if(b) b.textContent = S.settings.theme === 'night' ? '☀' : '☾';
}

// ----- Where he is -----
// The weather fetch has always asked the phone for a position and then thrown it away.
// Keeping it costs nothing and answers a second question — which of his course plans is
// the nearest — so the fix is now stored in its own place rather than inside S.weather:
// it outlives a weather refresh, and it is the thing a distance sort actually depends on.
//
// It stays on the phone. Sorting by distance is arithmetic, not a lookup — nothing about
// where he is leaves the device for it. (The weather call itself does send coordinates to
// open-meteo, exactly as it always has.) Rounded to three decimals, ~100 m, which is far
// finer than a mile-scale sort needs.
function setHere(pos){
  const { latitude, longitude } = pos.coords;
  S.here = { lat:+latitude.toFixed(3), lon:+longitude.toFixed(3), ts:Date.now() };
  save();
  return S.here;
}
// Asking for a position on its own, for the sort, without pulling the weather down too.
function fetchHere(manual){ askHere(manual, () => rerender()); }

// THE NUMBER OF PERMISSION PROMPTS IS THE NUMBER OF getCurrentPosition() CALLS, and that
// is the only half of this the app controls (Jack, Sep 8 2026: "I have to click allow for
// this all the time"). iOS decides whether to remember a grant, and for a home-screen web
// app it frequently does not — so a page cannot make "Allow" stick. What it CAN do is stop
// asking. This used to ask the phone for a fresh position on every single open, which is
// why the prompt was there every morning: the weather went stale after 30 minutes and the
// boot refresh went straight back to the OS for a fix it already had on disk.
//
// So the fix is cache-first: `S.here` is a saved position, it survives the app being
// killed, and a coordinate rounded to 100m is not something that goes off overnight. The
// weather is pulled AT THE SAVED FIX and no permission is involved. The phone is asked for
// a position in exactly three places now, all of them a deliberate tap: the empty weather
// card on a device that has never given one up, `moved?` on the card, and the distance
// sorts (`fetchHere`). Never on boot, never on a plain refresh.
//
// The cost is that the reading follows his last fix rather than him, which is why the card
// names the day that fix was taken as soon as it is not today's — a temperature from
// eighty miles away is worth knowing about, and `moved?` is one tap beside it.
function weatherAt(here, manual){
  fetch(`https://api.open-meteo.com/v1/forecast?latitude=${here.lat}&longitude=${here.lon}&current=temperature_2m,wind_speed_10m,weather_code&temperature_unit=fahrenheit&wind_speed_unit=mph`)
    .then(r => r.json())
    .then(j => {
      const c = j.current || {};
      S.weather = { t:c.temperature_2m, wind:c.wind_speed_10m, code:c.weather_code ?? 0, ts:Date.now() };
      save(); rerender();
    })
    .catch(() => { if(manual) toast('Weather unavailable — offline?'); });
}
function fetchWeather(manual){
  if(!manual && S.weather && Date.now() - S.weather.ts < 30*60*1000) return;
  if(S.here) return weatherAt(S.here, manual);      // the whole point: no prompt
  if(!manual) return;                               // never ask on our own initiative
  askHere(manual, here => weatherAt(here, manual));
}
// The one function that talks to the OS. Everything that wants a position goes through it,
// so there is a single place to look when a prompt turns up somewhere it shouldn't.
function askHere(manual, then){
  if(!navigator.geolocation){ if(manual) toast('No location on this device'); return; }
  navigator.geolocation.getCurrentPosition(
    pos => { const h = setHere(pos); then ? then(h) : rerender(); },
    () => { if(manual) toast('Location permission needed — allow it once and it is saved'); },
    { timeout:8000, maximumAge:600000 });
}

document.addEventListener('click', e => {
  const sectionMenu=$('#view .section-menu');
  if(sectionMenu?.open&&!sectionMenu.contains(e.target))sectionMenu.open=false;
  // The course picker on "Start a live round" closes on a tap anywhere outside it. A tap
  // in the box itself re-opens it, so closing it by mistake costs one tap, not a re-entry.
  if(!e.target.closest('#lvPick')) showPicks(e.target.id === 'lvCourse');
  // in-page section jump
  const jump = e.target.closest('[data-jump]');
  if(jump){
    const target=document.getElementById(jump.dataset.jump);
    revealSection(target);
    target?.scrollIntoView({ behavior:'smooth', block:'start' });
    return;
  }
  // 5-ft tap grid
  const tap = e.target.closest('[data-tap]');
  if(tap){
    const next = MISS_CYCLE[(MISS_CYCLE.indexOf(tap.dataset.state)+1) % MISS_CYCLE.length];
    tap.dataset.state = next;
    tap.className = 'tap' + (next==='make' ? ' make' : next ? ' miss' : '');
    tap.textContent = next==='make' ? '✓' : next || (+tap.dataset.tap + 1);
    return;
  }
  // trouble chips, the bucket chip and any [data-multi] chip row toggle themselves —
  // they're read back off the DOM when the form around them is saved.
  const chip = e.target.closest('#troubleChips .chip, #coBucket, [data-multi] .chip');
  if(chip){ chip.classList.toggle(chip.id==='coBucket' ? 'grn' : 'on'); return; }
  const el = e.target.closest('[data-action]');
  if(el && ACTIONS[el.dataset.action]) ACTIONS[el.dataset.action](el);
});

// A hole note is written to localStorage as it is typed, for the same reason every chip
// tap is: iOS kills a suspended PWA without warning, and a note that only existed in the
// textarea would go with it. No re-render — that would take the keyboard away mid-word.
document.addEventListener('input', e => {
  if(e.target.id === 'hqSearch'){
    searchQ = e.target.value;
    clearTimeout(searchT);
    searchT = setTimeout(() => {
      const box = document.getElementById('hqResults');
      if(box) box.innerHTML = searchResultsHTML(searchQ);
    }, 120);
    return;
  }
  if(e.target.id === 'numSearch'){
    numbersQ = e.target.value;
    const pos = e.target.selectionStart;
    clearTimeout(searchT);
    searchT = setTimeout(() => {
      rerender();
      const el = document.getElementById('numSearch');
      if(el){ el.focus(); try{ el.setSelectionRange(pos, pos); }catch(err){} }
    }, 120);
    return;
  }
  if(e.target.id !== 'lvHoleNote' || !S.live) return;
  const h = S.live.holes[S.live.cur];
  if(!h) return;
  const v = e.target.value.trim();
  if(v) h.note = v; else delete h.note;
  save();
});

// The course picker: opens on focus, filters on every keystroke. A row is picked on
// mousedown-prevented default so the input never blurs — losing focus closes the iOS
// keyboard, which reflows the page out from under the finger mid-tap.
document.addEventListener('focusin', e => { if(e.target.id === 'lvCourse') showPicks(true); });
document.addEventListener('input', e => { if(e.target.id === 'lvCourse'){pickFilter(e.target.value);syncLiveRouting();} });
document.addEventListener('mousedown', e => { if(e.target.closest('.pkrow')) e.preventDefault(); });

// Course directory autofill: picking/typing a known course fills its state.
document.addEventListener('input', e => {
  if(e.target.id !== 'coNa' || typeof COURSE_DB === 'undefined') return;
  const hit = COURSE_DB.find(c => c.n.toLowerCase() === e.target.value.trim().toLowerCase());
  const st = document.getElementById('coSt');
  if(hit && st && !st.value) st.value = hit.st;
});

document.getElementById('nav').addEventListener('click', e => {
  const b = e.target.closest('button');
  if(b){ editingCourse = null; render(b.dataset.view); }
});


// Wedge full carries live in both the matrix (full column) and the distance
// ladder — one save updates both, whichever side was edited.
function syncWedgeCarries(source){
  Object.keys(S.matrix).forEach(L => {
    const row = S.carries.find(c => c.club === L + '° wedge');
    if(!row) return;
    if(source === 'matrix' && S.matrix[L].f != null) row.carry = S.matrix[L].f;
    if(source === 'ladder' && row.carry != null) S.matrix[L].f = row.carry;
  });
}

// ---------- Coach feed ----------
// Claude analyzes filmed sessions and pushes findings to coach-feed.json in the
// repo; the app merges any entries it hasn't applied yet. Jack's own logs stay
// local — this is a one-way inbox for coaching updates.
// Same date, course, nine, and (when supplied) simulator status = the same round.
function sameRound(list, r){
  const key = (r.course || '').trim().toLowerCase();
  const hasSim = Object.prototype.hasOwnProperty.call(r, 'sim');
  return list.find(x => x.date === r.date
    && (x.course || '').trim().toLowerCase() === key
    && (x.nine || null) === (r.nine || null)
    && (!hasSim || !!x.sim === !!r.sim)) || null;
}
// A feed target is authoritative. In particular, never fall back to date/course matching
// when a supplied id is stale: that could patch a local round with a coincidental identity.
function targetedRound(list, e, r){
  if(Object.prototype.hasOwnProperty.call(e, 'target'))
    return list.find(x => x.feedId === e.target) || null;
  return sameRound(list, r);
}
// ---------- What's new: the log of everything that has changed ----------
// Every feed entry is a change somebody made to his app, and until now the only sign one
// had landed was a toast that disappeared. This turns each of them into one line of plain
// English plus the place it landed, so Home can say what is different since he last looked.
//
// Anything this doesn't recognise still gets a line: a change he cannot see is worse than
// one described vaguely, so the fallback names the entry type rather than dropping it.
const LAB_VIEW = { swing:'swing', 'short-game':'shortgame', putting:'putting', mental:'mental',
  'full-swing':'swing' };
const LAB_NAME = { swing:'Swing', 'short-game':'Short game', putting:'Stroke', mental:'Mental',
  'full-swing':'Swing' };
// A film session's changelog row has to point at the lab the session actually landed in.
// sessionDiscipline() reads the setup text, which `session` entries always carry and most
// `session-remove` entries do; a `session-update` patching only the finding carries none,
// so fall back to the session it targets — recordUpdate() runs AFTER the entry is applied,
// so that row is already in S.sessions. A remove by bare feed id has neither, because the
// row is gone by then, so reuse the lab its own "Film ·" line was filed under.
function sessionLabView(e){
  const known = S.sessions.find(x => x._fid === (e.target || e.id));
  const setup = e.setup || e.setupMatch || (known && known.setup) || '';
  if(!setup && e.target){
    const prior = (S.updates || []).find(u => u.id === e.target && u.act && u.act.v);
    if(prior) return prior.act.v;
  }
  return LAB_VIEW[sessionDiscipline({ setup })] || 'putting';
}
// Text here is RAW — whatsNew() escapes when it renders, so nothing in the feed can
// inject markup and nothing gets double-escaped on the way through localStorage.
// A carry row's changelog line. A measured push and a coaching estimate are different
// claims and used to print identically — "205 yds" either way.
function carryUpdateLine(club){
  if(club.carry == null && !club.meas) return 'carry unmeasured';
  const m = club.meas;
  if(!m) return club.carry != null ? `${club.carry} yds · estimated` : 'carry unmeasured';
  const v = club.carry != null ? club.carry : m.carry;
  const bits = [m.n ? `n=${m.n}` : '', m.cons != null ? `cons ${m.cons}` : '',
    m.sd != null ? `±${oneDecimal(m.sd)}` : '', m.ball || '',
    m.norm && !/\b70\s*°?F/i.test(m.norm) ? 'norm unconfirmed' : ''].filter(Boolean);
  return `${v != null ? v + ' yds · measured' : 'measured'}${bits.length ? ' · ' + bits.join(' · ') : ''}`;
}
function updateLine(e){
  const go = v => ({ a:'go', v });
  const nm = o => (o && o.name) || '';
  const clip = (t, n) => { t = (t || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
  const club = e.club || {}, br = e.briefing || {}, ls = e.lesson || {}, rd = e.round || {};
  switch(e.type){
    case 'club-bench':    return { h:'Bag update · a club moved to the bench', s:'', act:go('bag') };
    case 'club-patch':    return { h:`Bag update · ${(e.addIfMissing && e.addIfMissing.name) || e.match.nameIncludes}`, s:clip(e.club.note || e.club.length || '', 96), act:go('bag') };
    case 'club-add':      return { h:`New club · ${nm(club) || 'in the bag'}`, s:clip(club.spec || club.note, 96), act:go('bag') };
    // `target` is a club id OR a name, and an id is what most entries carry — so read the
    // NAME back off the club the entry just patched rather than printing "Bag update · c6".
    // Safe here because recordUpdate() runs after the assign, so S.clubs already has it.
    case 'club-update':   return { h:`Bag update · ${
        nm((S.clubs || []).find(c => c.id === e.target || c.name === e.target)) || e.target || 'a club'}`,
      s: club.status ? `now ${club.status}` : clip(club.note || club.spec, 96), act:go('bag') };
    case 'history':       return { h:'Bag history', s:clip(e.text, 96), act:go('bag') };
    case 'history-edit':  return { h:'Bag history corrected', s:clip(e.text, 96), act:go('bag') };
    case 'carry-update':  return { h:`Carry ladder · ${e.target || ''}`,
      s: e.remove ? 'dropped from the ladder — and from the tee chips in the live logger'
        : clip(carryUpdateLine(e.club || {}), 96), act:go('bag') };
    case 'carries':       return { h:'Carry ladder rebuilt', s:'', act:go('bag') };
    case 'session':       return { h:`Film · ${clip(e.setup, 72)}`, s:clip(e.finding, 104), act:go(sessionLabView(e)) };
    case 'session-update':return { h:'Film session updated', s:clip(e.finding || e.setup, 104), act:go(sessionLabView(e)) };
    case 'session-remove':return { h:'Film session removed', s:clip(e.setupMatch, 96), act:go(sessionLabView(e)) };
    case 'bay':           return { h:`Bay session · ${clip((e.bay || {}).setup, 72)}`,
      s:clip(bayGist(e.bay || {}), 104), act:go(LAB_VIEW[BAY_DISC(e.bay)] || 'swing') };
    case 'bay-update':    return { h:'Bay session updated', s:clip(bayGist(e.bay || {}), 104),
      act:go(LAB_VIEW[BAY_DISC(e.bay)] || 'swing') };
    case 'bay-remove':    return { h:'Bay session removed', s:'', act:go('game') };
    case 'combine':       return { h:`Combine · ${(e.combine || {}).score != null ? (e.combine || {}).score : 'logged'}`,
      s:clip((e.combine || {}).note, 104), act:go('swing') };
    case 'combine-remove':return { h:'Combine result removed', s:'', act:go('swing') };
    case 'evolution':     return { h:`${LAB_NAME[e.discipline || 'putting'] || 'Stroke'} evolution grid rebuilt`,
      s:'', act:go(LAB_VIEW[e.discipline || 'putting'] || 'putting') };
    case 'faults':        return { h:`Diagnosis updated · ${e.discipline || 'putting'}`,
      s:`${(e.faults || []).length} fault${(e.faults || []).length === 1 ? '' : 's'} on the board`,
      act:go(LAB_VIEW[e.discipline || 'putting'] || 'putting') };
    case 'action':        return { h:'New to-do', s:clip(e.text, 104), act:go('coach') };
    case 'action-done':   return { h:'To-do closed', s:'', act:go('coach') };
    case 'action-update': return { h:'To-do reworded', s:clip(e.text, 104), act:go('coach') };
    case 'course-add':    return { h:`Course added · ${nm(e.course)}`, s:'Rate it after you play it', act:go('courses') };
    case 'course-remove': return { h:`Course removed · ${e.target || ''}`, s:'', act:go('courses') };
    // Deliberately a CONSTANT headline: a location is supporting data, and a push that puts
    // one on file for forty-five courses is one change, not forty-five. What's new collapses
    // rows sharing a headline on a day, so the batch reads as a single line with its count.
    case 'geo':           return { h:'Course location on file',
      s:[(e.geo && e.geo.course) || '', (e.geo && e.geo.place) || ''].filter(Boolean).join(' · ')
        || 'Courses and Round Prep can sort nearest first', act:go('courses') };
    case 'layout':        return { h:`Scorecard on file · ${(e.layout && e.layout.course) || ''}`,
      s:`Par${e.layout && e.layout.si ? ' and stroke index' : ''} prefills now when you log a live round there`,
      act:go('courses') };
    case 'round':         return { h:`${rd.sim ? 'Indoor round' : 'Round'} · ${rd.course || ''}`,
      s:[rd.date ? fmtDate(rd.date) : '', rd.score != null ? `${rd.score}` : ''].filter(Boolean).join(' · '), act:go('scores') };
    case 'round-update':  return { h:`Round updated · ${rd.course || ''}`,
      s:[rd.date ? fmtDate(rd.date) : '', rd.rating != null ? 'rating and slope backfilled' : ''].filter(Boolean).join(' · '), act:go('scores') };
    case 'stats':         return { h:'Stats snapshot', s:'A new GHIN summary to measure against', act:go('scores') };
    case 'test':          return { h:'Putter test logged', s:clip(e.test && e.test.note, 96), act:go('putting') };
    case 'shortlist':     return { h:'Putter shortlist updated', s:'', act:go('putting') };
    case 'briefing':      return { h:`${br.date ? 'Round prep' : 'Plan'} · ${br.course || ''}`,
      s:clip(br.focus, 104), act:{ a:'open-briefing', id:e.id } };
    case 'briefing-remove': return { h:'Plan retired', s:'', act:go('preps') };
    case 'debrief':       return { h:'Debrief recorded', s:clip(e.debrief && e.debrief.note, 104), act:go('mental') };
    case 'debrief-update':return { h:'Debrief updated', s:'', act:go('mental') };
    case 'lesson-add':    return { h:`New lesson · ${ls.title || ''}`, s:clip(ls.body, 104),
      act: ls.id ? { a:'open-lesson', id:ls.id } : go('coach') };
    case 'lesson-update': return { h:`Lesson updated${ls.title ? ` · ${ls.title}` : ''}`, s:clip(ls.body || ls.drill, 104),
      act: e.target ? { a:'open-lesson', id:e.target } : go('coach') };
    case 'lesson-remove': return { h:'Lesson retired', s:'', act:go('coach') };
    case 'kit':           return { h:'Practice kit marked owned',
      s:[...(e.add || []).map(k => KIT_LAB[k] || k),
         ...(e.remove || []).map(k => `${KIT_LAB[k] || k} removed`)].join(' · '),
      act:go('drills') };
    case 'deadline':      return { h: e.date ? 'Return deadline set' : 'Return deadline cleared', s:'', act:go('decisions') };
    case 'profile':       return { h: (e.profile && e.profile.handicap != null)
                            ? `Handicap updated to ${e.profile.handicap}` : 'Player profile updated',
                            s:'', act:go('home') };
    default:              return { h:`Update · ${e.type || 'change'}`, s:'', act:null };
  }
}

// When a change happened. Feed ids carry the date they were appended by convention
// (`plan-short-putts-20260814-v8`), and that is exactly the date a changelog wants — the
// day the change was made. It beats the entry's own `date`, which means different things
// per type: the day a round was played, the day film was shot, or on a briefing the day of
// a round that may not have happened yet. Undated id, no date field: it landed today.
function entryDate(e){
  const m = /(20\d{2})(\d{2})(\d{2})/.exec(e.id || '');
  if(m) return `${m[1]}-${m[2]}-${m[3]}`;
  return e.date || (e.round && e.round.date) || (e.briefing && e.briefing.date) || today();
}

// One row of the log. Newest first, capped — this is a "what changed" list, not an
// archive; the plans, the bag and the cards are where the change itself lives.
// A day's work used to be a handful of entries. Putting a location on file for every
// course he has played is 45 in one push, and at a cap of 40 that one batch would have
// evicted the entire log behind it — the changelog would have recorded the supporting
// data and lost the change it was supporting. The cap exists to stop the list growing
// forever, not to ration a busy day, so it is set well above one.
const UPDATE_CAP = 120;
function recordUpdate(e){
  const l = updateLine(e);
  if(!l) return;
  S.updates.unshift({ id:e.id, t:e.type, d:entryDate(e), h:l.h, s:l.s || '', act:l.act || null });
  if(S.updates.length > UPDATE_CAP) S.updates.length = UPDATE_CAP;
}

// First run on a phone that has already applied the whole feed: without this the block
// would open empty on the one install that has the most history behind it. The feed is
// append-only, so its TAIL is the most recent work — replay that much of it as already
// seen, with no applied-on date, because this device genuinely doesn't know when it
// landed and inventing one would be worse than saying nothing.
function backfillUpdates(feed){
  const entries = (feed.entries || []).filter(e => e.id && S.feedApplied.includes(e.id));
  // Replayed oldest→newest and unshifted, so the newest ends up on top with no reversing.
  // Half the cap, so the first render is a readable recap rather than a wall, and there is
  // room for what arrives next before anything gets pushed off the bottom.
  entries.slice(-Math.floor(UPDATE_CAP / 2)).forEach(recordUpdate);
  // These are not news — they are what he has already been running for weeks. Same for
  // the release notes of builds before this one. So the backfill marks all of it seen,
  // and the "N new" banner on the first render after an upgrade counts only what genuinely
  // is new: this build's notes, plus whatever the feed pushes from here on.
  S.settings.seenUpdates = S.updates.map(u => u.id)
    .concat(RELEASES.filter(r => r.b !== BUILD).map(r => `build:${r.b}`));
  S.updatesInit = true;
}

function applyFeed(feed){
  let changed = false;
  // Building the log for the first time is itself a change worth persisting and redrawing:
  // on a phone that has already applied the whole feed nothing else here will be, and
  // without this the What's new block would stay empty until the next push arrived.
  if(!S.updatesInit){ backfillUpdates(feed); changed = true; }
  (feed.entries || []).forEach(e => {
    if(!e.id || S.feedApplied.includes(e.id)) return;
    if(e.type === 'session') S.sessions.push({ date:e.date, setup:e.setup, finding:e.finding, detail:e.detail, _fid:e.id });
    else if(e.type === 'session-update'){
      const s = S.sessions.find(x => x._fid === e.target) ||
                S.sessions.find(x => e.setupMatch && (x.setup||'').startsWith(e.setupMatch));
      // `date` is patchable too (Sep 9 2026). It had no route at all, so a film logged under
      // the wrong day could only be fixed by removing the session and re-adding it — which
      // breaks the `_fid` every later update targets. A shot date is a fact like any other.
      if(s){ if(e.setup) s.setup = e.setup; if(e.finding) s.finding = e.finding;
             if(e.detail) s.detail = e.detail; if(e.date) s.date = e.date; }
    }
    // Remove by feed id, or — for seed()'s own baseline sessions, which have no `_fid` —
    // by a `setupMatch` prefix optionally narrowed by `date`. session-update already
    // matches both ways; without the same on remove, the seeded rows could never be
    // deleted at all, which is what the Aug 14 pre-LINK clear-out ran into.
    else if(e.type === 'session-remove'){
      S.sessions = S.sessions.filter(x => {
        if(e.target && x._fid === e.target) return false;
        if(e.setupMatch && (x.setup || '').startsWith(e.setupMatch)
           && (!e.date || x.date === e.date)) return false;
        return true;
      });
    }
    // A launch-monitor session. Same trio as film, including the `date` patch — a capture's
    // date is a fact like any other and needs a route in (the Sep 9 lesson). The entry id
    // becomes `_fid` so a later update can find it after the array has been reordered.
    else if(e.type === 'bay' && e.bay) S.bays.push({ ...e.bay, _fid:e.id });
    else if(e.type === 'bay-update'){
      const b = S.bays.find(x => x._fid === e.target) ||
                S.bays.find(x => e.setupMatch && (x.setup || '').startsWith(e.setupMatch));
      if(!b || !e.bay) return; // Retry after the base feed arrives; never consume a missing-target correction.
      if(b && e.bay){
        const detail = e.bay.detail ? { ...(b.detail || {}), ...e.bay.detail } : b.detail;
        Object.assign(b, e.bay);
        if(e.bay.detail) b.detail = detail;
      }
    }
    // Add newly photographed shot-height columns to an already-imported range day.
    // Match both the club and target, and never give a distance-dash row a live height.
    else if(e.type === 'bay-shot-heights'){
      const b = S.bays.find(x => x._fid === e.target);
      if(!b || !Array.isArray(b.detail?.rangeShots)) return;
      for(const patch of e.groups || []){
        const group = b.detail.rangeShots.find(g => g.club === patch.club && g.target === patch.target);
        if(!group) continue;
        for(const [number, height] of patch.readings || []){
          const shot = group.shots?.find(s => s.shot === number);
          if(shot && (shot.carry != null || shot.total != null) && apexFeet(height) != null)
            shot.height = height;
        }
      }
    }
    else if(e.type === 'bay-remove') S.bays = S.bays.filter(x => !(e.target && x._fid === e.target));
    else if(e.type === 'combine' && e.combine){
      S.combines = (S.combines || []).filter(c => c.id !== e.id).concat([{ id:e.id, ...e.combine }]);
      S.combines.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    }
    else if(e.type === 'combine-remove') S.combines = (S.combines || []).filter(c => c.id !== e.target);
    // Scoped like `faults` and for the same reason: pushing a swing grid must not wipe the
    // putting one. No discipline means putting, which is what every entry before Sep 11 meant.
    else if(e.type === 'evolution' && e.evolution){
      if(!S.grids) S.grids = {};
      S.grids[e.discipline || 'putting'] = e.evolution;
    }
    else if(e.type === 'club-add' && e.club) S.clubs.push({ id:e.id, rounds:0, ...e.club });
    // v272: patch a club whose id we cannot know — one he added by hand on the phone gets a
    // device-generated id and his own spelling. Matches on a normalised name fragment (+cat),
    // skipping returned/sold clubs; with no match, `addIfMissing` adds it. A new TYPE on
    // purpose: builds older than v272 leave it unapplied and pick it up after updating.
    else if(e.type === 'club-patch' && e.match && e.club){
      const norm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const want = norm(e.match.nameIncludes);
      const hits = want ? S.clubs.filter(x => norm(x.name).includes(want) && (!e.match.cat || x.cat === e.match.cat)
        && !['returned','sold'].includes(x.status)) : [];
      if(hits.length) hits.forEach(x => Object.assign(x, e.club));
      else if(e.addIfMissing) S.clubs.push({ id:e.id, rounds:0, ...e.addIfMissing, ...e.club });
    }
    else if(e.type === 'club-remove'){
      // Manual clubs have device-generated IDs. A scoped match can remove a reported
      // duplicate without touching active equipment or the separate carry/history stores.
      const m = e.match;
      const normalized = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      S.clubs = S.clubs.filter(x => {
        if(e.target && x.id === e.target) return false;
        if(!m || m.status !== 'backup' || !m.nameIncludes || m.cat !== 'hybrid') return true;
        const hybrid = x.cat === 'hybrid' || /hybrid|\b[1-9]\s*h\b/i.test(x.name || '');
        const duplicate = x.status === m.status && hybrid && normalized(x.name).includes(normalized(m.nameIncludes));
        return !duplicate;
      });
    }
    else if(e.type === 'club-bench' && e.target) benchClub(e.target);
    else if(e.type === 'club-start' && e.target){
      const c=S.clubs.find(x=>x.id===e.target);
      if(!c || !['backup','gaming'].includes(c.status)) return;
      if(c.status==='backup' && startClub(e.target,'',e.playingLabel || '')) return;
    }
    else if(e.type === 'club-update'){
      const c = S.clubs.find(x => x.id === e.target || x.name === e.target);
      if(c) Object.assign(c, e.club || {});
    }
    else if(e.type === 'history') S.bagHistory.unshift({ date:e.date, text:e.text });
    else if(e.type === 'history-edit'){
      const h = S.bagHistory.find(x => e.match && x.text.includes(e.match));
      if(h && e.text) h.text = e.text;
    }
    else if(e.type === 'carries' && Array.isArray(e.carries) && !S.carriesCalibrated) S.carries = e.carries;
    else if(e.type === 'carry-move' && e.target && e.after && e.target !== e.after){
      // Move the existing row without replacing a carry Jack may have calibrated.
      const from = S.carries.findIndex(c => c.club === e.target);
      if(from >= 0){
        const [row] = S.carries.splice(from, 1);
        const after = S.carries.findIndex(c => c.club === e.after);
        S.carries.splice(after >= 0 ? after + 1 : from, 0, row);
      }
    }
    else if(e.type === 'carry-update' && e.target){
      // Row-level, and deliberately NOT gated on carriesCalibrated. The ladder doubles as
      // the club ROSTER — it is what the live logger offers off the tee — so which clubs
      // are in it must stay maintainable after Jack has calibrated the numbers. He owns
      // the carries; what's in the bag is a coaching update. A whole-ladder `carries`
      // entry would silently do nothing here and leave a retired club on the tee chips.
      const i = S.carries.findIndex(c => c.club === e.target);
      if(e.remove){ if(i >= 0) S.carries.splice(i, 1); }
      else if(e.club){
        if(i >= 0){
          const row = S.carries[i], patch = { ...e.club };
          // A MEASURED carry never silently overwrites one HE calibrated. The number he
          // typed is the stronger claim about his own bag — a bay figure is a range ball on
          // a mat, and the carry is modelled from launch — so once `carriesCalibrated` is
          // set, a patch carrying `meas` FILLS A BLANK and otherwise leaves his figure
          // alone, keeping its own in `meas.carry` so the row can show both and he can take
          // it with one tap. Before he has calibrated, every number on the ladder is a
          // coaching estimate and a measurement should simply win. `"force": true` overrides.
          if(patch.meas && patch.carry != null) patch.meas = { ...patch.meas, carry:patch.carry };
          if(patch.meas && !e.force && S.carriesCalibrated && row.carry != null
             && patch.meas.carry != null && patch.meas.carry !== row.carry) delete patch.carry;
          Object.assign(row, patch);
        }
        else {
          const at = e.after ? S.carries.findIndex(c => c.club === e.after) : -1;
          S.carries.splice(at >= 0 ? at + 1 : S.carries.length, 0,
            { club:e.target, loft:'', carry:null, ...e.club });
        }
      }
    }
    else if(e.type === 'course-add' && e.course && !S.courses.some(c => c.name === e.course.name))
      S.courses.push({ id:e.id, rating:null, pr:null, bucket:false, notes:'', ...e.course });
    else if(e.type === 'course-remove') S.courses = S.courses.filter(c => c.name !== e.target);
    // A published scorecard, pushed as data. This is how a card gets added or corrected
    // without shipping a build, so it outranks the course-cards.js baseline — and it is
    // checked on the way in exactly like the baseline is, because a card that doesn't
    // reconcile is a typo and a typo here renders as fact.
    else if(e.type === 'layout' && e.layout && e.layout.course){
      const c = e.layout;
      if(typeof courseCardOK === 'undefined' || courseCardOK(c)){
        S.layouts = (S.layouts || []).filter(x =>
          !(x.course === c.course && (x.nine || null) === (c.nine || null)));
        S.layouts.push({ id:e.id, ...c });
      }
    }
    // Where a course IS. Same shape of thing as a scorecard — a researched fact about the
    // world that the app cannot work out for itself — so it arrives the same way, carries
    // its source and its precision, and replaces any earlier fix for that course.
    else if(e.type === 'geo' && e.geo && e.geo.course
            && typeof e.geo.lat === 'number' && typeof e.geo.lon === 'number'
            && Math.abs(e.geo.lat) <= 90 && Math.abs(e.geo.lon) <= 180){
      S.geo = (S.geo || []).filter(g => !courseMatches(g.course, e.geo.course));
      S.geo.push({ id:e.id, ...e.geo });
    }
    else if(e.type === 'stats' && e.stats){
      if(e.replaces) S.stats = S.stats.filter(x => x.id !== e.replaces);
      if(!S.stats.some(x => x.id === e.id)) S.stats.push({ id:e.id, ...e.stats });
      S.stats.sort((a,b) => (a.date||'').localeCompare(b.date||''));
    }
    else if(e.type === 'round' && e.round){
      // Two guards, because there are two ways to get the same round twice: the same feed
      // entry re-applying, and a round Jack already logged live arriving again as a feed
      // entry. The second one silently double-counts every stat, so it matches on the
      // round itself rather than on the entry id.
      if(!S.rounds.some(r => r.feedId === e.id) && !sameRound(S.rounds, e.round)){
        const rd = { feedId:e.id, troubles:[], putts:null, note:'', holes:[], ...e.round };
        // A simulator putt is struck on a flat mat with the break applied by software, so a
        // made distance off one is not a proximity measurement — it is the sim's geometry.
        // Stripped on the way IN rather than filtered at every reader: a field that exists
        // in the store is a field somebody counts eventually. The putt COUNT survives,
        // because he did take those strokes.
        if(rd.sim && Array.isArray(rd.holes))
          rd.holes = rd.holes.map(h => { const { pm, pd, gimme, ...rest } = h || {}; return rest; });
        S.rounds.push(rd);
      }
    }
    else if(e.type === 'round-update' && e.round){
      // Backfills a live-logged card with what the phone couldn't know on the course —
      // course rating and slope, most of all, without which there's no differential.
      const r = targetedRound(S.rounds, e, e.round);
      if(!r) return; // A temporarily missing base round must not consume its correction.
      if(r){
        const { holes, force, ...rest } = e.round;
        // Live cards take precedence over anything fed in afterwards: he recorded that
        // card standing on the hole, and a summary arriving later is the weaker witness.
        // So on a live card an update FILLS GAPS — rating, slope, tees, the fields the
        // phone couldn't know — and leaves everything he logged alone. Correcting a value
        // he actually recorded is still possible, but it has to be deliberate:
        // `"force": true` on the entry, which is a decision rather than an accident.
        if(r.live && !force){
          Object.keys(rest).forEach(k => { if(r[k] == null || r[k] === '') r[k] = rest[k]; });
        } else Object.assign(r, rest);
        if(Array.isArray(holes) && Array.isArray(r.holes)){
          holes.forEach(h => {
            const hit = r.holes.find(x => x.n === h.n);
            // A hole he never scored was never played — `liveRound()` drops those on the
            // way in. So an entry naming a hole the card doesn't have only ADDS it if it
            // brings a score with it; otherwise it is a correction to a hole that isn't
            // there and is ignored. Without this, a card-wide par fix sent to a round he
            // walked in from after fourteen holes would append the four he never played
            // and quietly restate the round as a full eighteen.
            if(hit) Object.assign(hit, h);
            else if(h.s != null) r.holes.push(h);
          });
          r.holes.sort((a, b) => a.n - b.n);
          // Correcting a hole has to move the card's total with it, or the header and the
          // hole-by-hole table start telling different stories. An explicit total wins.
          if(rest.score == null && r.holes.every(h => h.s != null))
            r.score = r.holes.reduce((a, h) => a + h.s, 0);
          if(rest.par == null && r.holes.every(h => h.par != null))
            r.par = r.holes.reduce((a, h) => a + h.par, 0);
        }
      }
    }
    else if(e.type === 'round-review-update' && e.round && e.review){
      const r = targetedRound(S.rounds, e, e.round);
      if(!r || !r.sim || !r.review) return;
      Object.assign(r.review, e.review);
    }
    else if(e.type === 'round-shot-distance-update' && e.round && e.shotDistances){
      const r = targetedRound(S.rounds, e, e.round);
      if(!r || !r.sim || !Array.isArray(r.review?.shots)) return;
      // Update the displayed shot-list distance by stable source-row ID. Do not replace
      // the shot ledger or touch flat carry, remaining yards, score or local identities.
      r.review.shots.forEach(s => {
        const distance=e.shotDistances[s.id];
        if(typeof distance==='number' && Number.isFinite(distance) && distance>=0)
          s.distance=distance;
        else if(distance===null && Object.prototype.hasOwnProperty.call(e.shotDistances,s.id))
          s.distance=null; // the source shows carry only; total was never captured
      });
      if(e.distanceMeaning) r.review.distanceMeaning=e.distanceMeaning;
    }
    else if(e.type === 'test' && e.test) S.tests.push({ date:e.test.date || null, putter:e.test.putter, makes:e.test.makes, note:e.test.note || '' });
    else if(e.type === 'briefing' && e.briefing){
      S.briefings = S.briefings.filter(b => b.id !== e.id && b.id !== e.replaces &&
        // standing plans (undated) are singletons per title — newest wins
        !(!e.briefing.date && !b.date && b.course === e.briefing.course));
      S.briefings.push({ id:e.id, ...e.briefing });
    }
    else if(e.type === 'briefing-remove') S.briefings = S.briefings.filter(b => b.id !== e.target);
    // Coach lessons patch the same way plans do. `lessons.js` stays the frozen baseline;
    // these three are the live layer, so every lesson change carries a dated trail instead
    // of silently overwriting the file. Patches accumulate, so two updates to one lesson
    // both survive. An update naming a lesson that doesn't exist is left unapplied on
    // purpose — a typo'd target does nothing rather than inventing a lesson.
    else if(e.type === 'lesson-update' && e.target && e.lesson){
      const known = (typeof LESSONS !== 'undefined' ? LESSONS : []).some(l => l.id === e.target)
        || (S.lessonAdds || []).some(l => l.id === e.target);
      if(known) S.lessonEdits[e.target] = { ...(S.lessonEdits[e.target] || {}), ...e.lesson };
    }
    else if(e.type === 'lesson-add' && e.lesson && e.lesson.id){
      S.lessonAdds = (S.lessonAdds || []).filter(l => l.id !== e.lesson.id).concat([e.lesson]);
      S.lessonHidden = (S.lessonHidden || []).filter(id => id !== e.lesson.id);
    }
    else if(e.type === 'lesson-remove' && e.target){
      if(!S.lessonHidden.includes(e.target)) S.lessonHidden.push(e.target);
    }
    // Kit through the feed is Jack's own declaration RELAYED — "got this for at home
    // practice" said in chat is him marking the chip, the same as tapping it on the bench.
    // Nothing else may write S.kit: reading a lesson about a yardstick is still not
    // evidence he owns one, and no entry is ever sent on an inference.
    else if(e.type === 'kit'){
      (e.add || []).forEach(k => { if(!S.kit.includes(k)) S.kit.push(k); });
      if(Array.isArray(e.remove)) S.kit = S.kit.filter(k => !e.remove.includes(k));
    }
    // A debrief Jack RECOUNTED rather than typed. Same schema as the in-app form, and the
    // entry id becomes the debrief id so the × still deletes it and an update can find it.
    else if(e.type === 'debrief' && e.debrief){
      if(!S.mental.some(d => d.id === e.id)) S.mental.push({ id:e.id, triggers:[], when:[], ...e.debrief });
    }
    else if(e.type === 'debrief-update'){
      const d = S.mental.find(x => x.id === e.target); if(d && e.debrief) Object.assign(d, e.debrief);
    }
    else if(e.type === 'shortlist' && Array.isArray(e.shortlist)){
      const demoed = new Set(S.shortlist.filter(p=>p.demoed).map(p=>p.name));
      S.shortlist = e.shortlist.map(p => ({ ...p, demoed: demoed.has(p.name) }));
    }
    else if(e.type === 'action') S.actions.push({ id:e.id, text:e.text, done:false, pri:!!e.pri });
    else if(e.type === 'action-done'){ const a = S.actions.find(x => x.id === e.target); if(a) a.done = true; }
    else if(e.type === 'action-update'){ const a = S.actions.find(x => x.id === e.target); if(a && e.text) a.text = e.text; }
    else if(e.type === 'faults' && Array.isArray(e.faults)){
      // A discipline-scoped entry replaces only that discipline's faults, so pushing swing
      // faults can't wipe the putting ones. No discipline = replace everything (old entries).
      const disc = e.discipline;
      const tagged = e.faults.map(f => disc ? { discipline:disc, ...f } : f);
      S.faults = disc ? S.faults.filter(f => faultDisc(f) !== disc).concat(tagged) : tagged;
    }
    else if(e.type === 'deadline'){ S.settings.returnDeadline = e.date; S.settings.deadlineEstimated = false; }
    // His playing profile — the handicap on Today, the stroke, the signature miss. It had
    // no feed route at all until Sep 8 2026, which is how the app came to carry 8.5 while
    // his GHIN index read 11.1 and the only fix on offer was a to-do telling him to go and
    // type it. A number this app quotes on its front page must be pushable like every
    // other number this app quotes.
    else if(e.type === 'profile' && e.profile && typeof e.profile === 'object'){
      Object.assign(S.profile, e.profile);
    }
    else return; // unknown type: leave unapplied so a newer app version can pick it up
    S.feedApplied.push(e.id);
    recordUpdate(e);
    changed = true;
  });
  if(changed){ save(); if(!formInUse()) rerender(); toast('Coach update ready ⛳'); }
}
function fetchFeed(){
  // GitHub Pages can keep the PREVIOUS coach-feed.json at an edge for ten minutes even
  // after a new build has already reached the same phone. `cache:'no-store'` bypasses the
  // browser cache, but it does not change that CDN cache key. Tie the feed URL to BUILD so
  // every app release gets a fresh edge key and cannot render new code against old data.
  return Promise.all(['coach-feed.json','front9-feed.json','path-feed.json','corrections-20260922.json','range-20260922-feed.json','futurefit-feed.json','range-20260925-feed.json','bag-20261001-feed.json','range-20261001-feed.json','round-20261001-feed.json','course-prep-feed.json','bag-20261024-feed.json','range-20261104-feed.json','range-20261111-feed.json','range-20261114-feed.json','range-20261117-feed.json'].map(name => fetch(`./${name}?build=${encodeURIComponent(BUILD)}`, { cache:'no-store' }).then(r => r.ok ? r.json() : null).catch(()=>null)))
    .then(feeds => { // offline — try again next open
      const had = S.feedApplied.length;
      feeds.forEach(f => { if(f) applyFeed(f); });
      if(S.feedApplied.length !== had) refreshToday();
    });
}
// Notes can land while he is filling in a form. A redraw would clear it, so they show on the next page instead.
function formInUse(){
  return typeof document !== 'undefined' && [...(document.querySelectorAll?.('#view input, #view textarea') || [])]
    .some(el => el === document.activeElement || el.value !== el.defaultValue);
}
// Today works from a copy made when it opened. Anything that lands later is handed over here.
function refreshToday(){
  if(typeof document === 'undefined') return;
  try { document.querySelector('#todayShell iframe')?.contentWindow?.todayRefresh?.(window.todayModel()); } catch {}
}

// Course Prep passes narrow read/write callbacks; it never owns or replaces golf state.
function coursePrepView(){ return window.CaddieCoursePrep?.render() || '<div class="card"><p>Course Prep is unavailable. Refresh to load the current app.</p></div>'; }
function linksView(){ return window.CaddieLinks?.render() || '<div class="card"><p>Links is unavailable. Refresh to load the current app.</p></div>'; }
function coursePrepNote(course, n){
  const source=window.CaddieCoursePrep?.findCourse(course);if(!source)return '';
  const p = window.CaddieCoursePrep.clean(S.coursePrep?.[source.storageKey],source.id);
  return p?.holes[p.tee + ':' + n]?.note || '';
}
// Resolve standing research by declared course identity; never copy it into map notes.
function coursePrepStanding(id){
  const source=window.CaddieCoursePrep?.findCourse(id);if(!source)return null;
  // A plan named for ANOTHER mapped course is never this course's plan. The tolerant match drops
  // an em-dash suffix, so with no plan of its own Shadow Wood North was handed South's hole calls
  // (v329). Tolerance is kept only for a name that is no mapped course at all, such as an event
  // suffix ("— Scramble").
  const plans=S.briefings.filter(b=>{
    if(!b.course||b.date)return false;
    const named=window.CaddieCoursePrep.findCourse(b.course);
    return named ? named.id===source.id : courseMatches(b.course,source.name);
  });
  return preferExact(plans,source.name,b=>b.course)[0] || null;
}
// LAB · Play Links "play your plan". One hole of the standing plan, read through briefHole()
// so his own club call wins exactly as it does on the tee and the plan page. A copy of
// display text only: the game never receives the briefing or golf state, and writes nothing.
function linksPlanHole(id, n){
  const b = coursePrepStanding(id), hn = b ? briefHole(b, n) : null;
  if(!hn) return null;
  const keys = Array.isArray(hn.club) ? hn.club : [];
  const ids = keys.map(k => { const row = (S.carries || []).find(c => clubKey(c.club) === k); return row ? clubCanon(row.club) : ''; }).filter(Boolean);
  return {course:b.course, n, yours:!!myCall(hn), clubs:keys.map(k => clubName(k)), ids,
    play:hn.play || '', playAs:hn.playAs || '', leaves:hn.leaves || '', green:hn.green || '', avoid:hn.avoid || '',
    avoidOn:hn.avoidOn === 'tee' || hn.avoidOn === 'green' ? hn.avoidOn : '', avoidDir:DIRS.includes(hn.avoidDir) ? hn.avoidDir : ''};
}
// LAB · Links home "play my plan". How many of the given holes the standing plan describes,
// counted with the same briefHole() read the tee card uses. One plan lookup a course, so the
// home screen can ask about every course without a pause. Returns a count only.
function linksPlanCount(id, ns){
  const b = coursePrepStanding(id);
  return b && Array.isArray(ns) ? ns.filter(n => briefHole(b, n)).length : 0;
}
function coursePrepCallCourse(id){
  return coursePrepStanding(id)?.course || window.CaddieCoursePrep.findCourse(id)?.name;
}
function initCoursePrep(){
  window.CaddieCoursePrep?.init({
    here: () => S.here,
    locate: done => askHere(true,done),
    get: id => S.coursePrep?.[window.CaddieCoursePrep.findCourse(id)?.storageKey],
    liveHole: id => S.live?.stage === 'play' && window.CaddieCoursePrep.findCourse(S.live.course)?.id===id ? S.live.holes?.[S.live.cur]?.n : null,
    save: (id,plan) => { const source=window.CaddieCoursePrep.findCourse(id);if(!source)return;S.coursePrep = S.coursePrep || {}; S.coursePrep[source.storageKey] = plan; save(); },
    bag: basis => {
      const evidence = basis === 'range' ? swingEvolutionRows() : new Map();
      return orderedCarries().map(row => {
      const kind = provOfCarry(row);
      const provenance = kind === 'offer' ? 'Saved playing carry · a separate bay offer is on the Bag page'
        : kind === 'trackman' ? 'Accepted TrackMan carry · confirm for course conditions'
        : kind === 'bay' ? 'Saved measured carry · confirm for course conditions'
        : S.carriesCalibrated ? 'Your calibrated playing carry' : 'Estimated playing carry';
      const recent = (evidence.get(clubCanon(row.club)) || []).find(r => r.values.carry?.value > 0);
      const measured = basis === 'range';
      return {key:clubKey(row.club), label:abbrOf(row.club),
        carry:measured ? recent?.values.carry?.value ?? null : row.carry,
        rangeTotal:measured ? recent?.values.total?.value ?? null : null,
        provenance:measured ? recent ? 'Range · ' + recent.date + ' · ' + (recent.values.carry.n || 'unknown') + ' shots · ' + (recent.setup || recent.label) : 'No range carry recorded' : provenance};
      });
    },
    standingPlan: id => {
      const b=coursePrepStanding(id);if(!b)return null;
      return {id:b.id,course:b.course,focus:b.focus,rules:b.rules||[],steps:b.steps||[],
        holes:(b.holes||[]).map(h=>({...h}))};
    },
    recommendedClub: (id,n) => coursePrepStanding(id)?.holes?.find(h=>h.n===n)?.club?.[0] || '',
    club: (id,n) => (S.planCalls?.[planKey({course:coursePrepCallCourse(id)})]?.[n]?.club || [])[0] || '',
    setClub: (id,n, key) => {
      const source=window.CaddieCoursePrep.findCourse(id);
      if(!source?.holes.some(h=>h.n===n) || !S.carries.some(c => clubKey(c.club) === key)) return;
      S.planCalls = S.planCalls || {};
      const courseKey=planKey({course:coursePrepCallCourse(id)});
      const calls = S.planCalls[courseKey] = S.planCalls[courseKey] || {};
      calls[n] = {club:[key], ts:today()}; save();
    },
    refresh: rerender, toast
  });
}

window.CaddieHQ={search:hqSearch,explore:hqExplore};
// The new shell uses the existing scored rounds, lessons and course directory.
// No feeds, golf credentials or personal exports in its static assets.
// Inside the Classic app closure. Both views use the same retained shots and local picks.
window.todayClubComparison = Object.freeze({
  read(requested) {
    const pref = cmpPrefs();
    const src = (requested ?? pref?.src) === 'all' ? 'all' : 'latest';
    const data = compareClubData(src);
    const keys = cumulativeClubKeys(data);
    const bag = new Set((S.carries || []).map(c => clubCanon(c.club)));
    const clubs = pref?.clubs?.filter(k => typeof k === 'string')
      .map(k => !data.has(k) && data.has(clubCanon(k)) ? clubCanon(k) : k);
    return {
      src, keys, rows: CMP_ROWS.map(row => row.slice()), data: Object.fromEntries(data),
      inBag: keys.filter(k => bag.has(k)), prefs: {src, clubs}
    };
  },
  save({src, clubs}) {
    cmpSave({src, clubs});
    const saved = cmpPrefs();
    return saved?.src === src && JSON.stringify(saved.clubs) === JSON.stringify(clubs);
  }
});

window.todayModel=function(){
 const model={build:BUILD};
 for(const key of 'profile stats clubs sessions courses carries bagHistory tests bays briefings faults grids mental layouts kit matrix shortlist actions'.split(' ')) model[key]=S[key]??[];
 model.clubs=model.clubs.map(c=>({...c,spec:clubSpecText(c)}));
 // Keep quick scores separate. Consumers of model.rounds require a hole-by-hole scorecard.
 const detailed=r=>r&&r.date&&Array.isArray(r.holes)&&r.holes.length&&r.holes.every(h=>h&&h.s!=null&&h.par!=null);
 model.rounds=(S.rounds||[]).filter(detailed).map(r=>({...r,par:roundPar(r),course:r.course||'Course'}));
 model.scoreOnly=(S.rounds||[]).filter(r=>r&&Number.isFinite(r.score)&&!detailed(r))
   .map(r=>({course:r.course||'Course not recorded',date:r.date||'',score:r.score,sim:!!r.sim,
             putts:Number.isFinite(r.putts)?r.putts:null}));
 model.lessons=lessons();model.prep=window.CADDIE_PREP_COURSES||[];
 // Play's hole logger taps the same yards-to-the-hole buckets as the live card, so there is one vocabulary.
 model.appDist=APP_DIST;
 // The made-putt lengths are the live card's own ladder too, so a putt holed in Play lands on the same row as one holed in Classic.
 model.puttDist=PUTT_DIST;
 model.hasLive=!!S.live;model.bagCount=activeBagCount();
 return JSON.parse(JSON.stringify(model));
};
// Play's Live stats sheet counts the yards tap with Classic's own reader, so the two screens cannot disagree.
// Read only: it is handed a copy of the holes and returns counts. No carry is passed, so no club is judged here.
window.todayApproachDist=function(holes){
 try{const a=approachDist(JSON.parse(JSON.stringify(holes||[])));return {n:a.n,noshot:a.noshot,rows:a.rows.map(e=>({k:e.k,n:e.n,hit:e.hit,girN:e.girN,short:e.short}))}}
 catch{return null}
};
window.todayFinish=function(input){
 const r=JSON.parse(JSON.stringify(input));
 if(!r.todayId||!r.holes?.length||r.holes.length>18||!r.holes.every(h=>Number.isInteger(h.s)&&h.s>0&&Number.isInteger(h.par)))return false;
 if(S.rounds.some(x=>x.todayId===r.todayId))return true;
 const before=JSON.stringify(S);
 try{
   // Never overwrite a more recent save from another window.
   const latest=JSON.parse(localStorage.getItem(LS_KEY));
   if(JSON.stringify(latest.rounds)!==JSON.stringify(S.rounds)||JSON.stringify(latest.live)!==JSON.stringify(S.live))return false;
   S=latest;
   const card=liveRound(r);
   card.holes.forEach(h=>{if(h.tee)h.tee=clubKey(h.tee);if(h.app)h.app=clubKey(h.app)}); // Today picks clubs by name
   card.todayId=r.todayId;card.tees=r.tees;card.troubles=[];card.note='';
   if(fullCard(card)&&r.rating&&r.slope){card.rating=r.rating;card.slope=r.slope}
   S.rounds.push(card);bumpGearCounters();save();return true;
 }catch{S=JSON.parse(before);return false}
};
// Removes one round that was finished in Play, named by the id Play gave it, when he deletes it in Play's
// Saved rounds and confirms. This is the only code that removes a finished round. A card with no todayId
// (Classic's live card, an import, the feed) cannot be named here, so it cannot be removed here.
// The grip and wedge counters went up by one when it was saved, so they come back down by one.
window.todayDeleteRound=function(id){
 if(!id||typeof id!=='string')return false;
 const before=JSON.stringify(S);
 try{
   // Never overwrite a more recent save from another window.
   const latest=JSON.parse(localStorage.getItem(LS_KEY));
   if(JSON.stringify(latest.rounds)!==JSON.stringify(S.rounds)||JSON.stringify(latest.live)!==JSON.stringify(S.live))return false;
   S=latest;
   const at=S.rounds.findIndex(x=>x.todayId===id);
   if(at<0)return true;
   S.rounds.splice(at,1);
   S.settings.gripRounds=Math.max(0,(S.settings.gripRounds||0)-1);
   S.clubs.forEach(c=>{if(c.cat==='wedge'&&c.status==='gaming')c.rounds=Math.max(0,(c.rounds||0)-1)});
   save();refreshToday();return true;
 }catch{S=JSON.parse(before);return false}
};
// Play's Round prep row: the plan for the course on screen, or the Round prep list when that course has none.
// A dated plan for a round still to come wins over the standing one. Exact course name only: North is not South.
window.todayPrep=function(course){
 const t=today(),same=b=>!!b.course&&!!course&&b.course.toLowerCase()===String(course).toLowerCase();
 const plan=S.briefings.filter(b=>same(b)&&b.date&&b.date>=t).sort((a,b)=>a.date.localeCompare(b.date))[0]
   ||S.briefings.find(b=>same(b)&&!b.date&&!b.discipline);
 window.todayExit(plan?'briefing':'preps',plan?.id);
};
window.todayExit=function(route,arg){
 const el=document.getElementById('todayShell');
 let place=todayEntry();
 // Remember where he was reading. Under an open panel that was already noted.
 if(place&&!place.today.over)try{place={...place,today:{...place.today,...el.querySelector('iframe').contentWindow.todaySpot()}}}catch{}
 if(el)el.remove();
 window.endOpening?.(); // Left while it was still opening.
 if(route==='home')savedDesign('classic');
 const u=new URL(location.href);u.searchParams.delete('today');history.replaceState(place||history.state,'',u);
 hqLeavingToday=true;
 try{render(route||'home',route==='links'?'today':arg)}finally{hqLeavingToday=false}
};
// how: 'launch' when the app opens on Today, 'back' when Back returns to it, else from a button in Classic.
window.openCaddieToday=function(how){
 if(document.getElementById('todayShell'))return;
 const at=window.history?.state,saved=how&&todayEntry()?.today;
 if(at?.hq===1&&!saved)try{
   const {today,...classic}=at;
   if(how)window.history.replaceState({...classic,today:{}},'');
   else{window.history.replaceState({...classic,y:window.scrollY,mode:savedDesign()},'');window.history.pushState({...classic,depth:(at.depth||0)+1,y:0,today:{}},'')}
 }catch{}
 const panel=document.createElement('dialog');panel.id='todayShell';panel.setAttribute('aria-label','Caddie HQ Today');
 let dark=false;try{dark=!!JSON.parse(localStorage.getItem('chq2.dark'))}catch{}
 panel.style.cssText='margin:0;padding:0;border:0;max-width:none;max-height:none;width:100%;height:100%;background:'+(dark?'#071511':'#f6f6ed')+';overflow:hidden';
 const target=saved?.k?null:new URL(location.href).searchParams.get('today');
 // window.todayOpenAt is set by a Classic button that opens Today on one screen (Continue in Play).
 const hash=window.todayOpenAt||(target==='golfplus'?'#putt':target==='compare'?'#compare':target==='putting'?'#putting':'');window.todayOpenAt='';
 const fill=()=>{
   panel.innerHTML='<iframe src="./today/index.html'+hash+'" title="Caddie HQ Today" style="border:0;display:block;width:100%;height:100%"></iframe>';
   const cover=document.getElementById('opening');
   if(cover)panel.append(cover);
   showWhenDrawn(panel);
 };
 panel.addEventListener('cancel',e=>{e.preventDefault();window.todayExit('home')});
 document.body.append(panel);
 savedDesign('today');
 // Back from a Classic page: let a waiting update reload the app first, behind a window in Today's color.
 if(how==='back'&&window.caddieAfterGame){panel.showModal();window.caddieAfterGame().catch(()=>false).then(updating=>{if(!updating&&panel.isConnected)fill()})}
 // index.html's opening cover stays on top until Today has drawn its first page.
 else{fill();panel.showModal()}
 if(saved?.over)window.history.back(); // Reloaded with a panel open. It is closed now, so drop its step.
};
/* Today is a frame drawn over Classic. Steps made inside a frame outlive the frame, so its
   screens are kept here instead, in one history with Classic's. An entry that carries
   `today` shows that Today screen:
     k, arg, journal   which screen, and what it was opened with
     id                its depth in the history, which tells two visits to one screen apart
     y, panes, split   where he was reading when he left it
     over              a panel (Tools, Studio, GOLF+, a sheet) is open on top of it
   Today calls these through `parent`; its half is in today/index.html. */
const todayEntry = () => { const e = window.history?.state; return e?.hq===1 && e.today ? e : null; };
let todayPanelClosing = false;
window.todayPlace = () => todayEntry()?.today || null;
// `left` is the place he is leaving. Without it the screen takes over the current step.
window.todayMove = (left, next) => {
  const e = todayEntry();
  if (!e || (!left && e.today.over)) return e?.today || null;
  todayPanelClosing = false;
  try {
    const add = left && !e.today.over, depth = (e.depth||0) + (add?1:0), today = {...next,id:depth};
    if (add) window.history.replaceState({...e,today:{...e.today,...left}}, '');
    window.history[add?'pushState':'replaceState']({...e,depth,today}, '');
    return today;
  } catch { return null; }
};
window.todayPanel = (open, left) => {
  const e = todayEntry();
  if (!e || open === !!e.today.over) return;
  try {
    if (open) {
      window.history.replaceState({...e,today:{...e.today,...left}}, '');
      window.history.pushState({...e,depth:(e.depth||0)+1,today:{...e.today,over:true}}, '');
    } else if (!todayPanelClosing) { todayPanelClosing = true; window.history.back(); }
  } catch { /* No history here: panels still open and close. */ }
};
window.todayBack = () => {
  if (!(todayEntry()?.depth>0)) return false;
  window.history.back(); return true;
};
// Which design the app opens with: 'today', 'classic', or '' when he never chose.
function savedDesign(mode) {
  try {
    if (mode===undefined) return localStorage.getItem('caddie.today.mode')||'';
    if (mode) localStorage.setItem('caddie.today.mode',mode); else localStorage.removeItem('caddie.today.mode');
  } catch { /* storage blocked */ }
  return '';
}
// Uncover Today once its first page is drawn, never half built or in the wrong theme.
// If it cannot start (a file is missing, a script fails, a minute passes), take it away
// so Classic, already drawn underneath, can be used. The saved choice stays as it was.
function showWhenDrawn(panel){
 const frame=panel.querySelector('iframe');
 let loaded=false,waited=0,last=performance.now();
 // Opened from Classic there is no cover, so show the empty window, in Today's color, until then.
 if(!panel.querySelector('#opening'))frame.style.opacity='0';
 frame.addEventListener('load',()=>{loaded=true},{once:true});
 requestAnimationFrame(function check(now){
   if(!panel.isConnected)return;
   // Drawn means a page, or the GOLF+ panel that opens in its place before any putts are saved.
   let today=null;
   try{const page=frame.contentDocument;if(page.getElementById('view').dataset.route||page.getElementById('tourBox')?.open)today=page}catch{}
   if(today){
     // An update that finished installing before this page was drawn could not restart the app. It can now,
     // while the cover is still on.
     const show=()=>{if(window.caddieApplyUpdate?.())return;frame.style.opacity='';window.endOpening?.()};
     today.body.getBoundingClientRect(); // Lay it out, which is what starts its fonts.
     Promise.race([today.fonts?.ready,new Promise(done=>setTimeout(done,600))]).then(show,show);
     return;
   }
   // Count time on screen only: a phone that was locked meanwhile has not been waiting.
   waited+=Math.min(Math.max(now-last,0),250);last=now;
   if(!loaded&&waited<60000){requestAnimationFrame(check);return}
   panel.remove();window.endOpening?.();
   try{const {today,...classic}=todayEntry()||{};if(today)window.history.replaceState(classic,'')}catch{}
   toast('Today could not open. Showing Classic.');
 });
}
function launchToday(){
 const url=new URL(location.href);
 const mode=savedDesign();
 if(todayEntry()&&!prepResume){window.openCaddieToday('launch');return} // Reloaded on a Today screen: that screen again.
 if(prepResume||current.view!=='home'||url.hash||url.searchParams.has('classic'))return;
 if(url.searchParams.has('links')){
   url.searchParams.delete('links');history.replaceState(history.state,'',url);
   render('links');return;
 }
 if(url.searchParams.has('today')||mode==='today'||(!mode&&!S.live&&(window.navigator.standalone||window.matchMedia?.('(display-mode: standalone)').matches)))window.openCaddieToday('launch');
}
// ---------- Boot ----------
load(); save();
initCoursePrep();
applyTheme();
const prepResume = window.CaddieCoursePrep?.resumeAfterReload();
const historyRoute = window.history?.state?.hq===1 && HQ_ROUTE_VIEWS.has(window.history.state.view)
  ? window.history.state : null;
render(prepResume === 'live' ? 'live' : prepResume ? 'courseprep' : historyRoute?.view || 'home',
  prepResume ? undefined : historyRoute?.arg);
if(!S.live && current.view==='live'){
  let savedCourse='';
  try { savedCourse=sessionStorage.getItem('caddiehq_live_course_prefill_v1')||''; } catch {}
  const source=savedCourse&&window.CaddieCoursePrep?.findCourse(savedCourse);
  const input=document.getElementById('lvCourse');
  if(source&&input&&!input.value){input.value=source.name;syncLiveRouting();}
}

if(prepResume === 'live')window.CaddieCoursePrep.resumeLiveMap();
if(typeof document!=='undefined'&&typeof location!=='undefined'&&typeof window.openCaddieToday==='function'&&window.HTMLDialogElement){
 // Coach notes take about a second on a good signal, so Today opens with them. On a weak or hanging one
 // it does not wait: they are handed over when they land (refreshToday).
 const ready=fetchFeed();
 window.caddieLaunch=Promise.race([ready,new Promise(resolve=>setTimeout(resolve,1500))]).then(launchToday,launchToday)
   .finally(()=>{if(!document.getElementById('todayShell'))window.endOpening?.()}); // Not Today after all.
}else fetchFeed();
if(S.weather) fetchWeather();  // silent refresh only if previously enabled
// iOS resumes a suspended PWA without reloading the page — re-check the
// coach feed whenever the app comes back to the foreground.
document.addEventListener('visibilitychange', () => {
  if(document.visibilityState !== 'visible') return;
  fetchFeed();
  // Coming back to a suspended app is the one moment it's certain to be running old
  // code, so check for a new BUILD too — the feed only carries data, and a fix to the
  // app itself has no other route onto the phone. index.html reloads once if one lands.
  if(navigator.serviceWorker) navigator.serviceWorker.getRegistration()
    .then(r => r && r.update()).catch(() => {});
});
})();
