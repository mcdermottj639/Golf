# Caddie HQ: Coach, labs, plans and the Mental tab

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (5057027) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you add a lesson, a drill or a plan, or decide where a new thing goes. Search first (`grep -n "word" docs/claude/coach-and-plans.md`), then read those lines.

<!-- original lines 1857-1941 -->
### The Mental tab (off-course, added Aug 13 2026)

Jack asked for it in these words: he struggles to stay locked in for a full round, slow
play and random partners set him off, he gets to a lead or a good position and doesn't
close, and he lets himself get angry or distracted. **He asked for an OFF-COURSE tool** —
so nothing on this page is meant to be tapped mid-round, and the live logger was
deliberately left untouched. The deciding happens here; the course is execution only.

Four moving parts, all in `app.js`:

- **`mentalStats()`** reads `withHoles()` and computes, over cards of 6+ holes: the
  **reset test** (the hole *after* a bogey-or-worse, and after a double-or-worse, each
  against his own average hole), the **closing three** vs. everything before them, the
  same closing three restricted to rounds that were *going well* when he got there, the
  round in **thirds**, and the blow-up share. Nothing here needs new logging — it is the
  hole arrays he already has, asked a different question.
- **`mentalTips()`** turns those into `{ev, s, src, h, b}` tips on the usual contract:
  sample gates, the triggering number in the copy, and — the important part — **a finding
  that comes out GOOD still fires**. As of Aug 13 the cards do *not* show an anger tax or
  a closing fade (+0.62 after a dropped shot vs +0.83 overall; +0.67 closing vs +0.89
  before), while doubles are 50% of everything lost. Telling him that is the point of the
  page; do not quietly drop a "we can't find what you described" card. Tips carrying
  `coach:false` stay on this tab instead of also going to Coach, for findings Coach
  already states from the scoring side.
- **`MENTAL_TRIGGERS`** — a fixed eight-trigger vocabulary in his own words, each with an
  **if-then** response. Fixed so it can be *counted*; the whole value is turning "stupid
  stuff got me" into a tally across rounds. Editing a trigger's `k` orphans past debriefs.
- **`S.mental`** — post-round debriefs, `{id, date, round:{course,date,nine}|null,
  focus:1–5|null, triggers:[], when:[], note, next}`. Self-report, so it ranks `self` —
  below every number on the page and still the only witness for match play, mood and
  pace-of-play, none of which appear on a scorecard. The newest `next` renders as the
  **"Next round · one job"** card at the top: one job, never a list.

  He usually types these himself, but he often just *tells* you about a round instead —
  push those with a **`debrief` feed entry**. Two rules when you do. **`round` needs
  `nine`** where the course has two cards on one date, or `debriefRound()` matches the
  wrong one. And **leave `focus` null unless he actually rated it** — "he sounded
  frustrated" is not a 2 out of 5, and inventing his self-report is the one thing this
  page cannot survive.

  A linked debrief renders the card underneath it (`debriefCard()`): the round's total and
  the thirds he flagged, against his average hole. That cross-reference is the point of
  linking at all — and at 3+ linked cards a trigger's rounds get compared to his baseline
  in `mentalTips()`, which is the only route by which a self-reported trigger becomes a
  measured cost. The selection stays his, so the tip stays `self`.

### Match play is the only witness for "I don't close"

A stroke-play card cannot see a match: Jack shot his best score of the Wianno week and won,
shot 41 twice and went halved / 1 down, and none of that is visible in strokes. So rounds
carry **`result`** (`W`/`L`/`T`), **`margin`** (holes, signed from his side) and **`matchNo`**,
set via `round-update`, and `matchStats()` reads them into the tab's Match play block.

Two rules learned from the Wianno backfill. **`matchNo` is not optional where an event
plays out of date order** — Jul 10 and Jul 11 were both played back nine first, so numbering
the table by date silently renames his own matches. And **"live at the finish" is the whole
point of the block**: only a halve or a one-hole margin can carry a closing story; a match
lost 2 down was decided by scoring, and saying otherwise invents a nerve problem out of a
bad round. Of five Wianno matches, two were live — and both were the ones he lost short
putts on, with the arc-suited Phantom 7.5 in the bag. That reframe (his closing problem is,
on his own record, a short-putt problem) is the most useful thing the tab has produced;
don't let a later edit quietly turn it back into a mental-toughness story.

**Mental plans are briefings with `"discipline": "mental"`.** That keys them to this tab
(`swing()` excludes them explicitly — the swing lab is the default home for any plan that
doesn't name a discipline, so a new discipline must be added to its exclusion list and to
`briefing()`'s back-link map). The standing plan is *Locked In — The Mental Round*.

Two honesty guards worth keeping: the sample is thin, and **every card is stroke play**,
so "got to a lead and didn't close" is untested rather than disproved — say so rather than
letting the closing number answer a match-play question.

**Worked examples (Aug 13 2026)** — Jack gave three, and they set the standard for how to
handle the rest. Two were checkable against cards he'd already logged, so they were checked
rather than just recorded: the match where an opponent got into his head cost **+6 over
holes 1–3** against +3 on each of the other four Wianno nines (partner disruption lands
EARLY, not at the finish), and the crumble he remembered was confirmed — bogey-double on
17 and 18 — but is **one card in six**, with every other round finishing its last two at
+0.50 a hole or better. Both readings are in the *Locked In* plan with their caveats: the
+6 card was also the coldest start of the event, so warm-up and partner are confounded on
it and neither is established. Two lessons for next time: **check a recounted example
against the card before writing it up** — it can invert the conclusion — and **ask which
card he means** when the date is ambiguous (Jul 10 had a front and a back; front finished
par-par, back finished bogey-double, and the answer changes the whole finding).


<!-- original lines 2604-2898 -->
### Where a new thing goes (standing instruction, Aug 13 2026)

Jack's rule, in his words: as new stuff comes up we are **either expanding the plans we
have, or creating a new one if it's a new issue**. Nothing lands loose. Route it:

| What arrived | Where it goes |
|---|---|
| Changes what he DOES in a situation that already has a plan | **Expand that plan.** New section, or edit the section that owns it |
| A genuinely new situation or skill | **New plan**, named for the situation |
| A question worked through — research, a claim checked, a decision reached | **A workshop-log section**, whatever else it also does |
| A **training** — drills, reps, at-home work | **A lesson in Coach**, not a plan. See below |
| Contradicts something in another plan | **Fix both.** Never leave two live sources for one instruction |

**Trainings live in Coach, not in a lab** (standing instruction, Aug 13 2026). Plans say what
to do on the course; the Coach library trains it. A lesson in `lessons.js` already has a
`drill` field, tag-matching to logged struggles, and the streak button — which is exactly
what a training needs, and what a plan gives it none of. Add one to `lessons.js` as
`{id, shelf, title, min, tags[], body, drill}`; the file declares a top-level `const LESSONS`
(not `window.LESSONS`) and shelves are created just by naming one. Two hard rules: **`id`
must be unique across the whole file** (`S.lessonsRead` keys off it, so a collision marks the
wrong lesson read — the swing shelf uses `sw*` because `m*` was already Mental Game), and
**`tags` must come from the struggle vocabulary** at the top of `lessons.js` or the lesson
never surfaces for anyone. `body`/`drill` are escaped on render, so plain text only.

**Drills have exactly ONE home: the bench in Coach** (standing instruction, Aug 14 2026).
Jack's rule — drills are not to appear anywhere else in the app. `drills()` (Coach → *the
drill bench*) lists **every lesson's `drill`**, sorted by the kit he owns and the place he's
standing, so a drill exists in the library and on the bench and nowhere else. The labs
diagnose, plans say what to do on the course, Coach trains — and a lab that grows its own
drill section is how one went on prescribing a tempo fix for a fault that closed on film in
July. What that means for writing:

- **A new lesson should carry `where` and `kit`** in its `lesson-add` object. `where` is one
  of `home` · `green` · `range` · `bunker` · `course`; `kit` is keys from **`KIT`** in
  `app.js` (`putter` `airbreak` `phone` `laser` `m201` `coins` `ruler` `metro` `powder`
  `mirror` `sticks`). Baseline lessons are mapped in **`DRILL_KIT`** instead, which is presentation
  metadata and so lives in `app.js` rather than in frozen `lessons.js`. A lesson in neither
  reads as "anywhere, nothing needed" and shows under every filter, so it can never fall off
  the page for want of a table row.
- **`S.kit` is a claim about the world, so nothing infers it.** It seeds to only what the
  record proves and he taps the rest. A drill needing unmarked kit is **never hidden** — it
  drops to a *Needs kit you haven't marked* group with the missing item named, because a
  silently shortened list reads as "that's everything".
- **`struggles()` returns OPEN faults only** (fixed Aug 14). A `CLOSED` fault already drops
  off the diagnosis card and Coach's to-dos; it used to go on matching lessons anyway, which
  is how the bench opened flagging a tempo drill FOR YOU under the words "CLOSED Jul 30 ✓".
- The *For you right now* group is **capped at six**, filmed faults first, then whatever has
  gone longest unrun, and the ones that don't make the cut keep their badge in the group
  below rather than vanishing.

### Coach's shape is fixed: focus, then the bench, then the library (Aug 24 2026)

Jack's instruction, in his words: *"move the drill bench and the library to top of coach tab.
Only thing above it should be a high level coaching of where the coach thinks I am/should be
focusing on at that time based on the recent info we have."* The order is now **Where your
game is → Drills → The library → Keep the streak → Everything else on the board · ranked →
Next actions → Score history.** Before this the bench was the sixth block and the library the
last, under a to-do list and a link to Scores — the two pages Coach exists to reach were the
two furthest from the top. Don't push anything above the focus card.

**Next actions are a list, not a wall (v144).** Each open to-do shows a title — the shout, the clause before the colon, or the first sentence — with the lane as a chip. Tap the title to open the rest of the authored text. HIGH sits as a list at the top; everything else groups by lane and starts folded. The checkbox is the only `toggle-action` target: expanding a row used to tick it done because the whole `<li>` carried the handler. Do not rewrite action text in the feed to make this work — `actionShape()` is presentation over `a.text`.

**The four areas (Aug 24 2026).** Jack's instruction: the top of Coach reads high level
across **off the tee · irons · short game · putting**, off the live round data. `gameAreas()`
is a READER over `scoreStats()` and `shortGameStats()` — both now take an optional card set —
rather than a fourth place that counts holes for itself. Two numbers disagreeing about the
same round would be worse than no numbers, so never compute a fifth tally here. **Which cards
it reads is `areaCards()`**, extracted Aug 30 2026 because Today's numbers block renders the
same figures: change the card-set rule here and it moves on both pages at once, which is the
point. Anywhere these numbers are rendered must also print what they were read off — see
*The numbers on Today*.

- **Live cards alone, once they can carry it.** At 18+ live holes the older cards stand down
  and the header counts them out. This deliberately skips `evOf()`'s at-least-half clause:
  that rule stops a number computed from MIXED cards wearing a live badge, and computing
  live-only removes the mixture, so the badge is earned by construction.
- **No benchmark column** (Jack's call). The only snapshot carrying fairway/GIR/scrambling
  detail is a 47-round archive from an old tracking app; a years-old baseline dressed up as a
  target is worse than the bare number. Bring the comparison back when there are enough live
  rounds to compare against each other — and **only one tile is ever coloured**, the focus
  area's, because with nothing to measure against, a red tile is a verdict the page can't
  support.
- **The putting headline is putts a hole, always.** It needs nothing but the putt count, so
  it exists from the first hole he logs and moves with every one after. It switched to a
  better number twice and both switches were withdrawn on Sep 8 2026: the 4–6 ft make rate
  died with the first-putt field, and the share of lags finishing inside three feet read
  100% because his second putts are nearly all conceded (see *The numbers on Today*). **A
  headline that can only be right sometimes is worse than a blunt one that is always right.**
- **`AREA_OF`** maps a ranked finding to its tile, and admits gaps the way `FOCUS_TAG` does:
  a finding about doubles or the opening hole belongs to no single area and highlights none.

**`coachHero()` is a renderer, not a new source of truth.** It states no claim the page below
doesn't already make: the focus is whatever `coachSignals()` ranked first, carrying its own
`ev` badge, so the strongest evidence still leads and the top of the page cannot quietly
outrank the rest of it. Three parts, in the order a coach says them:

1. **Where you are** — the old *read* line, plus **`coachSince()`**: which cards it was read
   off and how recent they are. "Based on the recent info we have" only means something if
   the page says *which* info — a focus built on a three-week-old card is a different thing
   from one built on Saturday's round.
2. **The focus** — ONE finding, never a list. `coachFocus()` takes the first warning, else the
   first mid. The rest stay in the ranked block further down, which now **excludes** the
   focus rather than repeating it.
3. **The work** — the drills that train *that* finding, via `focusTag()`.

**`FOCUS_TAG` is a written-down join, and it must stay honest.** A finding computed off
scorecards and a drill that trains it are two vocabularies; only add an entry where the drill
really does train the thing the finding names. A finding with no entry is normal and fine —
"your opening hole runs +1.4" is a routine problem, and the plan it already links to is the
right answer. Where there's no tag the card says so plainly and claims nothing. The first
version of this shipped as *"40 drills matched to this"* when 40 was simply every matched
drill on the bench; a wrong join reads exactly like a right one, which is the whole reason
this table is explicit rather than inferred.

### The practice record — read is not done (Aug 24 2026)

`S.drillDays` records only *that* something was practised on a date, which is enough for the
streak and nothing else. **`S.drillLog`** — `{id, date, v}` — records **which** drill and what
it scored, and it is what makes the pass marks worth writing:

- **`v` is the result exactly as he typed it** (`"7/10"`, `"18"`), and it is **optional**: a
  drill run on a night he didn't count is still worth recording, and a required number just
  teaches him to skip the button. `drillNum()` pulls a leading number out for the trend line
  and gives up quietly when there isn't one, so no drill has to be forced onto one scale. The
  trend needs **three** results before it draws — two points are a line through anything.
- **`due` replaced "unread" as the shortlist gate.** The *For you right now* group used to
  filter on `!S.lessonsRead.includes(id)`, so tapping *"why this drill exists"* — the one tap
  the card invites — quietly dropped the drill off the shortlist. **Reading a lesson is not
  doing its drill.** A drill now leaves the shortlist when it is LOGGED and returns after
  **`STALE_DAYS`** (10). `lessonsRead` still does what it should: the library's *read ✓*.
- **Logging keeps the streak too.** One tap, both records — making him tap twice for one
  session is how a log stops being kept.

### The labs and the bench are joined (Aug 24 2026)

Jack's rule: *"the whole app should be connected working in unison."* The labs diagnose and
Coach trains, so the join is a **pointer, never a drill rendered in a lab** — the one-home
rule above is unchanged.

- **`faultDrillRow(tag)`** puts a line under every open fault on a `diagnosisCard`: how many
  drills train it, how many are due, opening the bench filtered to that fault. The filter is
  a module variable (`drillTag`), NOT a saved setting — it is a question asked once, and a
  filter still quietly on next week would make the bench lie about what is due. `render()`
  clears it on the way to any other view.
- **The coverage guard is the part that matters going forward.** Where a fault matches no
  lesson, the card says *"No drill trains this yet"* out loud. An open fault with nothing
  training it is a real gap in the library, and a silent one is how a diagnosis goes on being
  restated for weeks with no work attached — same principle as the evolution grid's row of
  question marks. **So when you push a `faults` entry, check its tag reaches a drill**, and
  if it doesn't, either tag the lessons that train it or write the lesson. The lab will
  otherwise say so on Jack's phone, which is the point.
- **But never close a coverage gap by tagging a drill that doesn't train the fault** — the
  gap is the honest reading, and a wrong join reads exactly like a right one, which is the
  same failure `FOCUS_TAG` is written down to prevent. Worked example, Sep 9 2026: the two
  new grip drills are tagged `off-tee` and NOT `over-the-top-slice`, which would have been
  the tempting join. A grip is a FACE lever and `over-the-top-slice` is a PATH fault, so
  filing the drill under it would have made the lab claim that fault was being trained when
  nothing on the bench touches it.
- **A fault also needs a row in `FAULT_EV`** (`app.js`, Aug 27 2026) to render an evidence
  tier and a tappable "what this was read off" panel. A fault object is only `{tag, why}`,
  so the tier has to be written down rather than inferred from the prose — a `why` saying
  "filmed Jul 26" and one saying "the film could not settle it" are the same keywords and
  opposite claims. Each entry is `[tier, sample]` and both come from what that fault's own
  text says its basis is. **A tag with no entry is fine**: the row renders with no rail and
  no chip and claims nothing, which is the honest failure mode.
- **The join key is the lesson's `tags`.** Fault tags and round-trouble tags share that one
  field, which is why a `faults` push and a `lesson-update` are often the same job. The
  Aug 24 audit found three open faults reaching **zero** drills — `delivery-unverified`,
  `up-and-down`, and `across-the-line-top`, whose own drill (`sw6`, *Kill the across-the-line
  top*) was not tagged with it. Thirteen lessons were re-tagged; nothing else changed.
- **`lesson-update` is an `Object.assign`, so `tags` REPLACES the array.** Always send the
  full list, existing tags included.
- **PATCHES ACCUMULATE ACROSS ENTRIES, so rewriting a drill means overriding every field an
  EARLIER patch set — `steps`, `score` and `viz` included** (learned Sep 10 2026). `h9` was
  added with its whole drill in the `drill` paragraph; `lesson-h9-steps-20260821` later split
  it into `steps` + `score` + a `viz` diagram. Rewriting `drill` and `body` for the claw
  decision therefore shipped a lesson whose prose said *two blocks, both claw* over a picture
  still captioned *"One dial at a time"* with three boxes reading conventional / claw /
  conventional — the retired protocol, drawn, under the new instruction. **`grep` the feed for
  every prior `lesson-update` on that `target` before writing a new one**, and set every field
  they set. A diagram is the part a drill actually gets read off, so a stale one outranks the
  words above it.
  **THE SAME LESSON SHIPPED THE SAME BUG TWO DAYS LATER, SO THE GREP IS NOT THE HARD PART**
  (Sep 12 2026). Rewriting `h9` for the claw REVERSAL, the prior patches were grepped and the
  replacement `viz` was written — and then never added to the lesson object, because it was
  built in a local variable the entry did not reference. Every other field went out correct, so
  the JSON was valid, the entry applied, and the card rendered new prose about choking down over
  a diagram captioned *"The grip is settled"* with two boxes reading CLAW. Identical symptom,
  different cause: on Sep 10 a field was forgotten, on Sep 12 it was written and dropped. So the
  check that catches both is not "did I remember the list" but **reading the rendered card**,
  which is the pass below and which took one run to find it.
- **And check `drillBody()`'s shape while you are there**: when a lesson has `steps`, `drill`
  renders as a ONE-LINE lead (`.dlead`) and only `steps` render as the instruction — so a
  paragraph left in `drill` becomes a wall of text where a single line belongs. A lesson
  without `steps` renders `drill` as prose. The two shapes coexist; know which one you are in.
- **This was found in a browser and could not have been found any other way.** `node --check`
  passes, the JSON is valid, and the entry applies cleanly — the contradiction only exists on
  the rendered card. Any `lesson-update` that changes what a drill TELLS HIM to do is worth one
  pass over the drill bench (Coach → *Open the drill bench*, expand the `<details>`) to read the
  card as he will.

**`lessons.js` is a FROZEN BASELINE — same rule as `seed()`** (standing instruction, Aug 13
2026). Do NOT edit a lesson in place: append a `lesson-update` / `lesson-add` /
`lesson-remove` entry instead. `lessons()` in `app.js` merges the baseline with those edits
and **nothing reads `LESSONS` directly**, so a lesson change gets the same dated,
append-only trail a plan change does. This exists because editing the file overwrites the
text on Jack's phone with no history — which is how two lessons stayed stale for three weeks,
one of them still naming a putter returned Jul 20. Only touch `lessons.js` itself to seed a
genuinely new baseline shelf, and bump `CACHE` in `sw.js` when you do, since it is a cached
shell asset rather than feed data.

Standing plans are sliced by **situation, not by topic** — that's what Jack asked for and
what the putting lab now models: `Grip & Posture — The Setup` (before the putter moves) ·
`Putting Routine — Locked` (the order you do it in) · `Short Putts — Inside Six Feet` ·
`Lag Putts — The Distance Grind` (past ~6 ft) · `Putting — The Workshop Log`. Swing models
it too: `The Grip — Before the Club Moves` (added Sep 9 2026 — the swing lab's answer to the
putting lab's `Grip & Posture`) alongside the pre-shot routine, the positions reference, the
fault fix, the club-by-club keys and `Swing — The Workshop Log`.
A new plan should be answerable to "which situation is this for?"

**A PLAN'S TITLE IS ITS PRIMARY KEY, AND THE KEY IGNORES THE LAB.** `applyFeed()` dedupes an
undated briefing on `course` **alone** — there is no `discipline` in that comparison — so two
labs cannot share a plan title: pushing a swing `Grip & Posture — The Setup` would silently
delete the putting one, in a lab nobody was looking at. That is why the swing grip plan is
named for the moment rather than the subject. Grep the live titles before naming a new plan,
not just the ones in the lab you are working in.

Two rules that fall out of it, both learned the hard way on Aug 13:

- **The doing-plans stay short; the log absorbs the reasoning.** A workshop section carries
  the same skeleton every time — the question, what checked out, what did not, what changed
  in the other plans, what is still unmeasured, and the sources. The unmeasured line is not
  optional. Plans that tell him what to do get the conclusion and the guards, not the
  derivation.
- **A log is a record, so don't rewrite what it concluded.** When a later decision overtakes
  a workshop, append a `SINCE UPDATED` line to that section rather than editing its finding.
  Editing the conclusion to match what happened afterwards is how a log stops being worth
  keeping.

Merging plans is a `briefing` for the survivor plus a `briefing-remove` for each one folded
in — and **read a plan before folding it**, so its content is carried rather than summarised
from memory. The same trap catches SECTION rewrites, which feel safe and are not: folding two
sections into one by writing a fresh body drops whatever wasn't in your head at the time.
Caught on Aug 13 — merging two claw sections silently lost the distance-feel-for-line-control
trade, the "quiet hands and claw are the same instruction" framing, and the claw-vs-conventional
A/B. **After any merge, grep the survivor for distinctive phrases from the original** (case-
insensitively — a phrase re-typed in CAPS reads as missing) and restore what dropped. Prefer
concatenating bodies over rewriting them when the content is still live instruction. Retitling a plan is the same two entries, because the singleton key is `course`:
a new title creates a second plan unless the old id is explicitly removed. Before retiring a
plan, move any live action it owns into a plan that survives.

**Two plan titles are hardwired in `app.js` — do not rename them.** `positions` finds its
detail plan with `/Swing Positions/i` against `course`, and `isRoutine()` / `planIdBy()`
match `/routine/i`, which is what floats a routine plan to the top of its lab and links the
Coach tips to it. Also grep for a plan's name before retiring it: the Round Prep empty-state
copy names the swing plans literally, and it had to be updated when Miracle 201 moved to
Coach — and again on Aug 14 when *Golf Mind* was renamed.

**A plan with no `discipline` lands in the SWING lab, so always set one** (Aug 14 2026).
The catch-all is a convenience that quietly became a dumping ground: an audit found the
*Sterling Farms* course plan and *Golf Mind* both rendering as swing plans. Two fixes, and
both matter going forward:

- `swing()` now also excludes any plan whose `course` matches a **known course** — a course
  plan has no discipline *by design* and belongs to Round Prep, so it must never need one.
- *Golf Mind* was never a mental plan despite the name — it is Jack's club-by-club swing
  thoughts (driver / 5-wood / irons / wedges). Renamed **Swing Thoughts — Club by Club**
  and tagged `full-swing`. **Check a plan's TITLE against its CONTENT**: once the Mental lab
  existed, "Golf Mind" read as a mental plan and pointed at the wrong lab.

**WHEN A SECTION MOVES LABS, ITS VERDICTS HAVE TO MOVE WITH IT — and the `focus` line is the
copy that gets left behind** (Sep 9 2026). *Swing Thoughts — Club by Club* carried
"Grip settled: conventional" in its focus from Jul 26 to Sep 9. True, and about **putting** —
conventional beat left-hand-low and the claw in the July grip experiment — written while that
plan still held the putting keys. Those keys moved to the Putting lab on Aug 14; the verdict
in the focus did not, so a full-swing page told Jack his grip was settled and closed for six
weeks, on the strength of a putting experiment. A focus reads as being about the whole page,
which is exactly why a claim parked there survives the section that justified it. So after
moving a section out of a plan, **re-read that plan's `focus` for anything the departed
section was the basis of** — and grep the phrase across the feed, since a plan is re-sent
whole and the line rides along in every later version.

**A drill that names retired gear is the same bug as a stale lesson body.** `e1`'s drill was
still sending Jack to a demo with a putter returned Jul 20 — invisible while drills were
buried inside lessons, obvious the moment the drill bench listed them all. When gear changes,
grep the lesson library's `drill` fields too, not just the bodies.

### Forward plans only (standing instruction, Aug 10 2026)

Main sections of a briefing say what Jack does **now** — no dwelling on old setups,
putters, retired rules, or how a section used to read. Condense all history into one
trailing **`Notes — the paper trail`** section per plan; a changed instruction gets a
line there, not a main section explaining what it replaced. "REWRITTEN", "reverts",
"the old rule was" are smells in a main section.


