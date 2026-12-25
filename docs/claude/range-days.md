# Caddie HQ: range days, film, TrackMan and putter tests

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (5057027) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you add or read a range day, a TrackMan session, a video or a putter test. Search first (`grep -n "word" docs/claude/range-days.md`), then read those lines.

<!-- original lines 874-912 -->
## Review process — every bay day, every analysis pass (v122)

Jack's rule, standing as of v129: **range mishits are out of the live record.**
On-course rounds keep every shot. Simulator club comparisons now apply the separate v157 exclusion below; their scorecards and raw shot ledgers still retain every shot. A displayed TrackMan average that still has the
tops in it is not an analysis of the club.

1. **Transcribe every shot, then cut the range tops.** `isClearMishit()`: carry
   **less than half the median of the rest of that club that day**, or `mishit: true`.
   Those rows are dropped from the live bay card, table, rings, and averages. They
   stay in historical feed entries (append-only) but the app does not read them.
   On-course round shots are never cut this way. Never fill a missing one with zero,
   never park a bay average on the live ladder.
2. **A fat 9-iron at 70% of the mean is not a mishit.** Two shots are not a median.
   `isClearMishit()` (v130) takes the median of the cluster that already got up
   (carry ≥ half the raw median) and cuts anything under **two-thirds of that
   cluster**. That drops a 5-wood at 112 yards / 8′ of apex without eating the
   fat 9-iron. Other tops must not drag the median down. Without per-shot rows,
   a displayed average cannot be cleaned — say so, do not guess.
3. **Two reads per batch (v129).** All remaining shots, and the **best 5** (best 3
   if the batch is short), ranked by carry. Print both. Best-5 is the ceiling of
   that batch, not a new bag number.
4. **Path and face rings use the same cut.** `analysisDelivery()` rebuilds the rings
   from struck rows when `rangeShots` exist. Clubs that have delivery but no per-shot
   carry still belong in the rings — do not drop them because the carry column was
   off-screen until the carry column is in (Sep 18 7-iron now has carries: 131.7 n=11). Cumulative's path-across-days uses
   that, not the polluted club average.
5. **Check the arithmetic.** Re-mean the struck rows. Re-derive smash as ball ÷ club.
   A printed 1.36 that is the first shot, not the mean, has already happened.
6. **Do not park a cleaned indoor number on the live ladder.** Normalize, temperature,
   venue balls — same rules as always. A cleaned 176.5 is a bay offer, not a 70°F
   course carry.
7. **Drive 320 and 390 before push.** Then CLAUDE.md audit in the same commit.

`rangeShotVisuals()` plots every shot: filled green = struck, open burgundy = held
out. The bars and rings are the filled ones. A club whose per-shot carries were
off-screen still belongs on that card (v126): faded **screen** bar plus path /
face-to-path, not omitted. The Sep 15 note that used to keep the
8-yard and 15-yard drivers *in* the average was wrong; v122 reverses it.


<!-- original lines 2899-3423 -->
### Video analysis — Grok skill (standing, Sep 18 2026)

Not a page in the PWA. A **Grok skill** at
`.grok/skills/golf-video-analysis/SKILL.md`. Slash command:
`/golf-video-analysis`. Triggers on TrackMan screen recordings, swing film,
DTL, carries. Red = look here (carry, slot, mishits). Keep the skill in this
repo so it loads in every future Grok session on Caddie HQ.

### Number crunch — Grok skill (standing, Sep 18 2026)

Not a page in the PWA. A **Grok skill** at
`.grok/skills/golf-number-crunch/SKILL.md`. Slash command:
`/golf-number-crunch`. After a table is transcribed (or Jack pastes
carries), this is what averages, cuts mishits, picks premier (best 5 /
best 3), and names the group from the **sequence** — window vs
baseline — not from a remembered shot number. Red = remaining carry,
best 5 carry, the group. 3-wood after-slot held (path −6.1° → −2.0°).
7-iron later block was a window (run 138.2 n=5, then rest 128.9 n=20).
Same thought, different half of the delivery; never one average.
Keep it in this repo so it loads with the video skill.

### Film is king (standing instruction, Aug 10 2026)

Jack's words are **feel**; the film is **real**. In tabs, plans and session copy, weight
measurement over self-report — and say which one you're using.

- **Authoritative from Jack:** intent and actions — what he's doing, changing, trying,
  or has decided ("the press is out", "trialling a claw", "the DF3i went back"). Nobody
  else can report those, and they are never overridden by film.
- **Subordinate to film:** claimed *positions* and *sensations* — how open the face is,
  where his hands sit, whether pace "felt dialled". Where film contradicts a feel, the
  film wins and the plan says so. Where there is **no** measurement, say that explicitly
  rather than repeating the feel as if it were established.
- Worked example, Aug 10: "hands over the ball" → corrected by Jack to "hands over the
  **head of the putter**". Those are different positions (forward lean vs vertical shaft),
  and the corrected one matches the Jul 30 stills exactly — a vertical shaft *is* hands
  ~1.35" behind the ball centre (half a ball, 0.84", plus ~0.5" from shaft axis to face
  on a riser-hosel blade). Prefer his wording, note that it agrees with the film.
- Counter-example to keep visible: "pace felt dialled" (Aug 1) un-benched a putter that
  was returned nine days later, and "barely open" still has no number on it.
- **Filming sessions — ONE entry per day** (standing instruction, Jul 30 2026): all clips Jack
  sends on the same day belong in a SINGLE `session` entry, however many angles or batches
  they arrive in. Don't create a second session because a new clip turns up hours later —
  `session-update` the day's entry and widen its `setup` to list every angle. If separate
  entries already exist for one day, fold them with `session-remove`.

  **AND THE FILM HE SENDS YOU MAY ALREADY BE ON FILE — CHECK THE FILM ROOM BEFORE WRITING A
  SESSION** (Sep 9 2026). Jack re-sent the Lakeside driver clip after being asked for it; it
  was ingested as a second session and had to be folded back into `s14`, the entry whose seven
  stills were pulled from that very video. His words: *"I sent it again even tho I knew u had
  it."* **Stills and the clip they were cut from do not look like the same capture** — one
  `setup` says "7 phone stills", the other "1 clip, 60 fps", and nothing about either says
  they are one batch. So before a `session` entry: read the discipline's film room for the same
  course, club and week, and where the answer is "this is the same footage seen again", the
  push is a `session-update`, not a session. This is the app-side version of the provenance
  rule below — the evolution grid is one column per BATCH OF FILM, not one per time somebody
  looked at it.

  **AND THE DATE ON THAT SESSION WAS WRONG, WHICH IS THE WORSE HALF.** `s14` was dated Aug 20;
  the film is **Aug 17** (Jack, Sep 9 2026). Aug 20 is a real and separate event — the Lakeside
  ROUND he logged, whose pars, stroke indexes and 70.5/129 the feed corrected — so every
  sentence reading *"the Aug 20 on-course driver film"* was implying the film came off that
  round. It did not. **A film date and a round date at one course are two facts, and the second
  will happily stand in for the first** if nobody asks. When correcting one, separate the three
  senses a date carries in this record before touching anything: the day the CAMERA ROLLED, the
  day the ROUND was played or the card was read, and the day a plan was EDITED. Only the first
  moved here; `UPDATED Aug 20`, `REFINED Aug 20` and every round reference were left exactly as
  they were, because a blanket find-and-replace would have rewritten his scorecard's history to
  fix a video's timestamp.

  **AND A FIELD FIX AND THE DATA THAT NEEDS IT CANNOT SHIP IN THE SAME PUSH.** `session-update`
  had no `date` route, so v95 added one — but the shell is SERVICE-WORKER CACHED while
  `coach-feed.json` is fetched fresh, so a phone still serving the old bundle would apply a
  dated update under code that ignores `date`, mark the id seen, and lose the correction
  **permanently**, because ids apply exactly once. So the correction itself went as a
  `session-remove` plus a re-add carrying the full folded content — which lands the same on
  either version. **Whenever a feed entry depends on a capability the same commit introduces,
  either send it in a form the OLD code also handles, or hold it for the next push.** The
  apply-once rule is what makes this unrecoverable rather than merely late.

  **The same pass over-read the camera, which is the other half of the lesson.** Three
  checkpoints (back at address, chest at the top, back at the finish) establish only that the
  camera is BEHIND him. That is consistent with the rear-quarter reading `s14` already
  carried, and it does NOT establish a square down-the-line one — the azimuth separates those
  two and nothing in the frame measures it. "Behind" was written up as "the right camera
  family at last", which contradicted a filmed description already on the record on evidence
  that could not tell the two apart. **When a new read disagrees with an existing one, check
  first whether it actually distinguishes the cases** — resolve on method, and where it
  doesn't, the older description stands.

- **Deleting film: preserve the numbers first** (standing instruction, Aug 14 2026). Jack
  cleared every putting session shot on a putter he no longer plays — the Phantom 7.5,
  Newport 2 and DF3i, eight sessions Jul 17–21, which also emptied Jul 18 entirely and
  settled the one-per-day backlog above. The rule that came out of it: **before removing a
  session, write what it MEASURED into the discipline's workshop log**, because the
  conclusions live in the faults, the evolution grid and the plans while the evidence lived
  only on the row being deleted — and a claim whose source was thrown away becomes folklore.
  The Aug 14 section of the *Putting — The Workshop Log* is the worked example; it carries
  the SBST confirmation (the basis of the whole zero-torque case, measured on the two ARC
  putters) and the 8/10 from four feet (Jul 20, DF3i — still the only scored putting
  benchmark in the project).
  Two kinds of session survive a gear clear-out on purpose: one with **no film** (the Aug 1
  Beekman entry is the "pace felt dialled" counter-example this project keeps visible), and
  a **mixed A/B** (Aug 10 is DF3i-vs-LINK, i.e. the comparison that decided the putter).
  **Consequence, since resolved:** the grid's old columns (`S1`–`S4`, `BL`) WERE those
  deleted sessions, so it briefly tracked nothing current. **Rebuilt Aug 14 on the LINK
  alone** — three columns, `Jul 30` · `Aug 10 pm` · `Aug 10 mat` — and the rebuild is the
  model for the next one. Three things it does that the old grid didn't:
  a column per **BATCH** rather than per day, since Aug 10's outdoor set could score pace
  but not direction and its mat set the reverse; a `—` that means *this batch couldn't
  answer this row*, stated in the legend so a dash never reads as a bad result; and **two
  new rows for the things nothing has ever measured** — `Strike location` (all `?`, the
  leading candidate for the Aug 10 scatter) and `Pace / distance` (the open fault, which the
  old grid didn't track at all). A row of question marks is the most useful row on the page:
  it is the only one that says what to go and film next.

  **The grid is the interface, and the verdicts hide behind it** (Aug 24 2026). Seven verdicts
  running to paragraphs used to print in full under the table — the most useful block on the
  page was the one you scrolled past. `evolutionCard(disc)` (one grid per discipline since
  Sep 11 2026 — see *The bay*) renders each metric as a
  `<details>` whose summary carries the marks and a **`state`**: two or three words —
  *Settled · Closed · Open · Quick of 2:1 · Never measured · The open fault* — coloured off
  the metric's `s`. That is what makes the grid readable without reading anything, so **give
  every metric a `state`**; one without renders bare rather than breaking. The rows are CSS
  grid rather than a `<table>` so a `<details>` still column-aligns with the header, and each
  carries an `id` so a tapped-open row survives a `rerender()`.

  Two things that WERE hardcoded in `putting()` now live in the data, so a rebuild is a feed
  push rather than a code change: **`notes`** (one line per column, parallel to `sessions`,
  rendered behind a collapsed *What the N columns are*) and **`foot`** (the closing caveat).
  Only the `<h2>` and the mark legend are still in the view. Keep the `sessions` labels SHORT
  — they render in 34px columns — and put the batch description in `notes`.

  **Consolidate a verdict rather than appending to it.** The grid is a live summary, not a
  log; the append-only rule belongs to the workshop plan. Verdicts reached 9,200 characters
  across seven rows by appending a paragraph per session before being rewritten to 4,800.

### Say which is HIS and which is the TEXTBOOK (standing instruction, Aug 30 2026)

Jack's words: *"there should always be what I'm thinking and feeling and then what best
practices typically are. Clearly separate the two so I can see if I'm off track ever."*

So a plan section, a workshop section or a lesson that carries an instruction has to make
its provenance **scannable, not inferable**. The short-game plan is the worked example: a
`SOURCE ·` line opens every section — `STANDARD PRACTICE`, `YOURS`, or
`YOURS, CHECKED AGAINST STANDARD PRACTICE` — and a section built on something he said sets
out **WHAT YOU SAID** and **WHAT STANDARD PRACTICE SAYS** as two labelled blocks before it
draws any conclusion.

This is the **film-is-king ladder seen from the other side**. That rule ranks his *feel*
against a *measurement*; this one ranks his *read* against the *textbook*, and the two are
independent — a read can be textbook-correct and still unmeasured, which is exactly what
the Aug 30 loft-dial section is. Say both.

Three things that make it worth the words:

- **A verdict is required, and "you're on track" is a real one.** Same rule as
  `mentalTips()` firing a finding that came out good: the point of separating the two is
  that agreement becomes sayable. Don't blend his model into the prose so smoothly that
  nothing says whether it was right.
- **Never let the textbook silently overwrite him.** Where they diverge, both go on the
  page with the divergence named. His *intent* is never overridden at all (film-is-king);
  his claimed *positions* are subordinate to film, not to the textbook.
- **Standard practice is somebody else's number.** A benchmark, a published ratio or a
  stock setup gets labelled `STANDARD PRACTICE` however confident it is, so a page full of
  general advice can't read as a page built from his game — the failure the short-game
  plan's own *What your own cards say* section already guards against.

### The bay — launch-monitor sessions (Sep 11 2026)

Jack joined **Golf Lounge 18** (Trackman 4 bays) and will be playing and practising there.
The full research and the phased design are in **`PLAN-TRACKMAN.md`**; this section is what
is BUILT and the rules that keep it honest. Phase 1 (the ladder) and phase 2 (bay sessions
in the labs) shipped in v96; the grid per discipline, simulator rounds and the Combine
followed in v97. All five phases are built.

**There is no API and there never will be one here.** A Trackman account holder cannot
export CSV or PDF; mytrackman.com is a viewer, CSV is a TPS-owner feature, and the Cloud
API is sold to facilities. Ingestion is **what he sends, read here, pushed as feed
entries** — the film-report pipeline again. The app never talks to Trackman. Stamp
`"src": "tm:<date>-<venue>"` on every entry a session produces, the same ledger rule film
reports follow, so `grep src coach-feed.json` answers "did we already ingest this?"

**And what he sends is a SCREEN RECORDING of the shot table, not a screenshot of it (Sep 14
2026).** The table is ~20 columns wide and a phone shows five, so a still is one fifth of a
session and nothing in the frame says which fifth. A 9-second sideways scroll of a 5-shot
5-wood set read out complete — every column, every shot, plus the app's own AVG and +/- rows,
which is where `meas.n` and `meas.sd` come from rather than being recomputed here. The recipe
and the column list are in `PLAN-TRACKMAN.md` §2, Route A′. **The two facts no recording can
carry go in the message text: the normalization temperature and the ball.** Neither appears on
the shot table, and both decide what the carries mean — see the three provenance facts above.

**`S.bays` is its own array, NOT a `kind` flag on `S.sessions`.** Reusing `session` would
have rendered for free, which is the tempting half; it would also make `sessionSize()` print
"23 clips" over a radar table, let the labs count a bay session as film, and — the real
cost — let a Trackman carry be quoted as *filmed*. The two sources have **opposite blind
spots**: film sees the body and cannot measure the ball, radar measures the ball and never
sees his posture. They sit in the same place on the page under their own heading and share
the row shape (`bayLog()` beside `sessionLog()`), so a lab still reads as one record of what
has been captured. A bay session declares its own `discipline` — nothing is guessed out of
the setup line the way `sessionDiscipline()` has to.

**`ev:'bay'` ranks above `measured` and below `round`**: a radar reading beats a frame
counted by hand off a phone, and a card he actually played beats any number taken off a
perfect lie. `EV_BLIND.bay` is the sentence that earns it the tier — a mat, still air, no
slope, nothing at stake, and a carry that is a **flight model computed from measured launch
rather than a ball anyone watched land**.

**THREE FACTS LEAD EVERY BAY SESSION, BECAUSE NONE OF THEM IS VISIBLE IN A NUMBER** — the
`bayProv()` chips, and the same three belong on a ladder row's `meas`:

- **The ball.** The lounge hits plain unmarked white balls (Jack, Sep 11 2026). Indoors a
  radar needs roughly **two ball revolutions inside the window it can see** to MEASURE spin;
  on a plain ball it frequently cannot and **estimates** one instead. The remedy is a metal
  sticker dot or a Titleist Pro V1 RCT. So `spin:'estimated'` is the normal case today, and
  since **carry is computed from launch AND spin**, a venue-ball carry is a model built
  partly on a modelled input — better than a guess, not the same claim as a measurement.
  Everything read off the club and off the ball at separation (club speed, path, face,
  face-to-path, attack angle, dynamic loft, ball speed, launch angle and direction) is
  measured on any ball, and that half is the whole swing diagnosis and the whole of putting.
- **The normalization.** `playsFactor()` is `1 + (t − 70) × 0.001`, so **every carry this app
  stores is a 70°F number**. Trackman's default is 77°F at sea level. Standing instruction:
  **set the bay to 70°F / sea level.** A 77°F carry stored as-is makes every "plays like"
  figure on the phone ~0.7% long in the same direction every time with nothing on screen to
  show it. If a bay cannot be changed, do NOT silently convert — record `norm` as given and
  state both numbers in `meas.how`.
- **Whether spin was measured or estimated**, per the ball above.

**FIRST LIVE SESSION, SEP 14 2026.** The Map My Bag recordings covered the summary and the
sideways per-shot tables: 13 clubs, 78 shots, six per club. `coach-feed.json` stores the exact
one-decimal carry and TrackMan **Consistency** fields as `carry` and `cons`. Do not turn `cons`
into `sd`: TrackMan named the field, and the recording did not claim a standard deviation. The
Normalize toggle is visibly on, but temperature and altitude never appear; `norm` therefore says
exactly that rather than guessing 70°F or the 77°F default. The session is still strong enough to
confirm out-to-in delivery: all six driver paths were leftward (mean −6.6°), as were all six 6i
(−8.2°) and 8i (−7.6°) paths. That advances the DELIVERY evidence, not the body-mechanics cause.

**SEP 22 SOURCE CORRECTION (v153).** The four original recordings supplied by Jack
were reviewed again. The range clips at 13:41:32 and 13:42:45 show **7-iron, 16
shots, target 145**, and **5-iron, 17 shots, target 153**. The v147–v152 8-iron / 26-shot
5-iron transcription does not match those sources and must not be used as today's
numbers. `data/range-2026-09-22.json` is the corrected transcript. Original feed
entries remain historical; a fresh `bay-update` corrects the stable primary `_fid`
`bay-20260922-range-8i-5i` on existing phones, and a `bay-remove` retires the previously
shipped standalone VG3 bay. The old primary ID is retained only for migration and
must never be interpreted as the club roster.

The correction entries live in `corrections-20260922.json`, loaded after the three
base feeds and cached for offline use. A missing-target bay/round update remains
unapplied so it retries when the base feed becomes available. `metricCounts` carries
the finite sample count per metric through cumulative averages; missing readings
never gain weight from another metric’s sample size. Legacy records fall back to n.

Use the original source filenames, file hashes and timestamped transcripts in
`data/evidence/` to check a claim. Shot counts and visible AVG rows provide independent
transcription checks. Agreement between copied JSON files or a test pinned to the
same values does not establish source accuracy. Do not rename a suspect club using
carry distance; read the club badge and match shot numbers across every scroll.
Missing readings stay null. Simulator values do not calibrate the outdoor ladder.

**The ladder says where each number came from, and `meas` is never the authority.** The
captions render only once SOMETHING on the ladder is measured — before that the gold note
already says every row is an estimate, and thirteen rows each repeating it is a page of
noise. After that, a measured row carries date · n · consistency/spread · ball · `spin est.` and an
unmeasured-but-populated row says `estimated`, because 241 off a radar and 205 off nothing
must not look identical. **A measured push never silently overwrites a carry he calibrated**
(`applyFeed`'s `carry-update`): it fills a blank, and otherwise renders *"yours 230 · the bay
says 241"* with a button (`use-bay-carry`). Accepting it does **not** set
`carriesCalibrated` — taking a measurement is not the same act as calibrating by feel.

**`ladderGapYds()` states an OVERLAP in yards where both rows are measured.** The `OVERLAP`
pill is loft arithmetic and says so; the mini driver and the 2-iron sit 1.5° apart with four
inches of shaft between them, and only a measured pair can answer whether that is a real
overlap. It reads the number the row SHOWS, not the one the bay offered — where he has kept
his own figure, the yards he plays are his — and yields nothing unless BOTH rows carry
`meas`, because a gap between a measurement and an estimate is not a measured gap.

**ONE EVOLUTION GRID PER DISCIPLINE, in `S.grids`** (v97). There was a single `S.evolution`
and it was putting's, so the migration MOVES it into `grids.putting` and deletes it rather
than leaving the two beside each other — two homes for one kind of record is how they drift,
and the second one is always the one nobody updates. `evoFor(disc)` is the only reader.
**A discipline with no grid renders nothing at all** — no heading, no empty table — because
an empty grid is a heading over a promise, which is the failure the retired 5-ft tile is the
worked example of. A swing grid is what a run of bay sessions turns into; it arrives by feed
(`evolution` + `discipline`), not by code. **The swing grid landed Sep 17 2026** —
`evolution-swing-20260917`, five columns (Jul 26 film · Aug 17 film · Sep 14 map · Sep 15 range
· the Sep 17 second read) and ten rows. Worth copying when the next lab gets one: the film
columns and the radar columns answer almost entirely DIFFERENT rows, so most cells are dashes
by nature rather than by neglect, and the two rows that are all dashes and question marks —
shaft lean / low point, and the body move behind the path — are the most useful rows on it,
because they are the only ones that say what to capture next.

**A club-table column renders only where some club row carries it** (`BAY_COLS`), the same
rule the approach buckets follow, so a carry-only session draws four columns instead of
thirteen empty ones. Thirteen will not fit a phone whatever the padding does, so the table
is a **`.tscroll`** from the start — verified scrolling inside its own box at 320 and 390
with `documentElement.scrollWidth` clean on every view.

What the browser pass turned up, since it is the reason the check list exists: nothing at
320px clipped and no page scrolled sideways, but `cs` was labelled **CLUB** in a table whose
first column is also CLUB — two identical headers over different numbers, invisible in code
and obvious the moment the table rendered. It is `CLUB MPH` / `BALL MPH` now.

### Simulator Round Review (v105 · Sep 15 2026)

### Six-metric TrackMan baseline (v113 · Sep 17 2026)

The dedicated improvement fields are **Ball Speed, Smash Factor, Face Angle, Face-to-Path, Spin Rate, and Carry Distance**. The Caddie HQ card must define each number and interpret the actual baseline in plain language: ball speed is output, smash is strike efficiency, face angle is start direction, face-to-path is curve control, spin governs flight/roll/curve, and carry is air distance. The ball-flight read must follow the signs: −1.6° face with +6.5° face-to-path describes a left-starting ball that peels right (pull fade / bigger cut), **not** a draw or hook. The original captured panel is one unconfirmed-club TrackMan shot: 128.5 mph ball speed, 1.42 smash, −1.6° face angle, +6.5° face-to-path, 3,979 rpm spin and 193.7 yd flat carry. It is delivered through `front9-feed.json` alongside the Sep 16 simulator card because the existing main feed is too large to safely replace through the connected publisher. `fetchFeed()` loads both feeds, and the service worker caches both. This is a single-shot field baseline, not a personal average, a club baseline, a fitting conclusion or a carry-ladder update.

**Sep 16 virtual front nine.** A supplied TrackMan screen recording shows holes 1–9 only: 47 on par 36. It visibly enters Hole 10 with "Hole incomplete," so the feed record carries `nine:9` and does not synthesize a back nine, a course name, conditions, putts or gimme settings. Seven panels expose the selected six improvement metrics — spin, flat carry, face-to-path, smash, face angle and ball speed — and `round-review.js` renders that six-value ledger when they are present. These fields are simulator observations; they do not update outdoor statistics, handicap, bag carries or a club profile without a confirmed club and swing intent.

`round-review.js` and `round-review.css` extend the existing round card, not navigation.
Rounds → Ballybunion opens the review; Bag, Swing Lab and Bay session link to it.
The round is a new apply-once `round` feed entry. Its extraction source is
`data/ballybunion-2026-09-15.json`; future corrections MUST use a new
`round-review-update`, not edits to an applied feed id. All 18 scores and all 59 counted
non-putting strokes are captured: 88 total minus 29 TrackMan-assigned putts. Three canceled
mulligan shots are excluded. Expanded shots carry readable delivery metrics; a collapsed
shot carries its club label, displayed distance, finishing lie and source frame.

Jack carried only Driver, Mini Driver, 5-wood, 6-iron, 9-iron and 56°. He sometimes left
the selected TrackMan club unchanged. `shots[].club` is only the displayed label;
`actualClub` and `intent` are unknown until confirmed. Never map all 3w labels to Mini
Driver or 60° labels to 56°, or infer clubs from speed. Profiles require confirmed actual
club, full intent and no flagged reading. User confirmations live in
`S.reviewClubOverrides`, keyed by round feedId plus shot id, and survive feed updates.
Raw labels stay intact. Partial shots and unknown identities never change carries.

Jack resolved the mapping on Sep 15: every displayed 3w was Mini Driver, every 60° was
56°, and every 2i was 6i — he selected the closest label when the exact club was absent.
This arrives through `round-review-update`, which deep-patches review metadata without
replacing the round or its shot ledger. Obvious driver/wood/iron swings aimed at the green
are marked full and short 56° shots partial. H2's 102-yard 6i and H13's 61-yard 9i remain
unknown because the recording does not establish swing length. User corrections still win.

Round distance is displayed shot distance, not verified carry. Bay and round distance
columns stay separate; no carry-gap arithmetic. Face-to-path is derived as face minus path
only when both are numeric. Delivery takeaways now use paired readings within a club,
with explicitly full shots separated from provisional selected-club observations. Unknown-intent
wedges and unidentified club labels cannot enter a swing insight. Conflicting TrackMan and companion statistics remain separate.
The fixed 20-ball approach test is a feed-added Coach lesson; its two integer counts
(0–10) and required conditions are stored in `S.reviewTests`. Reading the lesson is not
completing it. Simulator history does not imply a trend or comparable conditions.
Auto-putting is assigned scoring, not putting skill; approximately 12-ft gimme is unconfirmed.

**Spyglass Hill85 (v153 source correction).** The Sep22 13:47:19 recording
verifies the85 score, out42/in43, and28 auto-finish strokes. The earlier v151 note
claimed56 shots and29 putts; that was an extraction error. The source contains57
non-putt rows: add the omitted H7 tee shot and H10 tee shot, remove the unsupported
H7 9-iron row. H5 first shot is labeled5-iron into sand.55 expanded panels are
readable; H7 final wedge and H11 third shot remain blank/flagged for their unreadable
metrics. Do not fill those with the old values. `data/spyglass-verified-2026-09-22.json`
contains the targeted correction; timestamps and differences are in `data/evidence/`.
The original Sep15 play-date label was corrected to Sep22 in v155 after Jack confirmed
the day played; the old feed ID remains stable for existing installs. Keep simulator results out of outdoor stats
and range means. User shot-identity overrides remain separately stored.

**Hazeltine National 80 (v153 source correction).** Jack identified the 13:44:18
recording as Hazeltine. All 18 headers sum to 80 on par72, **out41 / in39**. The
v151 imported back-nine-only card and the separate rewrite snapshot conflict with
this video. `data/hazeltine-verified-2026-09-22.json` supplies an explicit targeted
`round-update`; it replaces the recorded hole scores and adds the visible shot
ledger, excluding the three canceled mulligans. Expanded metrics are only populated
from readable panels. Do not invent metrics on collapsed rows or derive a full putt
count from an incomplete shot list. The capture/import date is Sep22; play date was
not shown. Historical recap tiles are not treated as verified by this clip.

`data/rewrite/` contains historical snapshots, not another live database. See its
README before using a snapshot. The superseded standalone 17-shot VG3 source and
old 8-iron transcript must not be reimported as extra Sep22 sessions.



The earlier v104 cache explanation was incorrect: the published feed contained a literal
omitted-bytes marker and was invalid JSON. The complete file was repaired and verified
byte-for-byte. Always upload complete bytes and verify SHA/JSON; never publish truncated
command output. Retain the build-keyed feed request for versioning.

Verification: `node tests/round-review.cjs` checks extraction totals, source/feed identity,
club eligibility and escaping; `node tests/round-review-import.cjs` executes the actual
importer and render functions against fresh/existing state, imports twice, and verifies
unchanged outdoor records/carries and preserved user corrections. These are NOT browser
layout tests. `tests/round-review-browser.cjs` exercises 320/390/768 widths, navigation,
forms and persistence against a server on port 8765. v105 is not cleared for publication
until that real-browser pass succeeds. The current environment had no browser binary and
the Playwright Chromium download timed out; no visual verification has been claimed.

### A simulator round is a round, and it is not the outdoor record (Sep 11 2026)

A Trackman round is real golf played by him, and the shot data under it is measured. It is
also played on a simulator with software conditions rather than outdoor turf. A sim card
is stored, opened and analysed in its own review, but excluded from outdoor statistics.

**`realRounds()` is the door**, and it exists so the guard is in one place rather than at
thirty call sites: everything that computes a claim about his golf reads it, while the round
LIST and `roundView()` read `S.rounds` directly, because a sim card is still his card. The
USGA does not accept a simulator score for a Handicap Index, and a sim round of Pebble knows
the real course rating and slope — so **`roundDiff()` returns null on `r.sim` as its first
line**, before anything else, rather than letting the exclusion fall out of a missing rating.
`withHoles()` filters it too, which is what keeps it out of Today's tiles, Coach's four
areas, the miss maps, the worst-hole table and the Mental tab in one move.

**The line for what a sim card MAY still be read for, because it is not "nothing":** a round
played indoors can say what the HOLE is — its par and stroke index are facts about the
course, and the sim renders them accurately — and it can never say what HE does on it. So
`priorLayout()` and `coursesWithLayout()` still read every card, while `holeRecord()` and
`priorTee()` read `realRounds()`: indoors there is no penalty for a bad drive, so the club he
reached for there is not the club he reaches for on the real tee.

**Putting distances are stripped on the way IN**, in `applyFeed()`, not filtered at every
reader — a field that exists in the store is a field somebody counts eventually. A simulator
putt is struck on a flat mat with the break applied by software, so `pm`/`gimme`/`pd` off one
is the sim's geometry rather than a proximity measurement. The putt COUNT survives as the
displayed score component; auto-putting strokes are assigned rather than physically struck.

What it still does: renders in the rounds list with a `SIM` badge beside the `LIVE` one, and
opens to a full round card carrying a standing gold note saying it is not eligible for a
differential and is counted in nothing. The rating chips are never offered on one — they
would produce a differential that looks exactly like a real one. The list's caption counts
the indoor rounds out loud.

### The Combine is the only self-comparable thing a bay produces (Sep 11 2026)

Three shots each to nine target yardages plus driver, twice over — 60 shots — scored 0–100
on carry and how far offline the ball finished. Because the protocol is fixed, one Combine
is directly comparable to the last one, which nothing else in a bay session is. That makes
it a **benchmark**, the same job `S.tests` does on the putting side, which is why it renders
as its own card in the Swing lab rather than as a session in a lab's bay log.

Two rules carried over rather than reinvented: **a trend line needs three results** (the
`drillLog` rule — two points are a line through anything), and a per-target row only renders
for a yardage that test actually asked for, never as a zero.

**A lab reads: film · the bay · the grid · the benchmark.** (Since Sep 17 2026 the swing lab
opens `swingReadout()` above all four, right under the diagnosis — see *The swing readout* below. The
order of the four is unchanged.) The putting lab set that order
(film room → stroke evolution → 5-footer scoreboard) and the swing lab now matches it, with
the bay log sitting beside the film it is the numeric twin of. A grid SUMMARISES the batches
under it, so it cannot sit above them in one lab and below them in another — that is how one
page teaches a reading order the next page contradicts. The first cut had the swing grid and
the Combine above the bay block and it was wrong for exactly that reason.

### Film reports arrive through Drive (Aug 25 2026)

Video analysis no longer happens here. It runs in a separate Claude project with two
installed skills and a **geometry gate** that decides, before any processing, whether the
capture can answer the metric being asked — so a blocked metric comes back reported as
blocked instead of silently producing a wrong number. Reports are named
`YYYY-MM-DD — description` and save **per discipline** — `Golf/Putting/Analysis Reports/`,
`Golf/Short Game/Analysis Reports/`. The discipline is not cosmetic: short game and putting
are separate labs with separate faults lists and separate workshop logs, and a chipping
report filed under Putting will be read against putting metrics that do not transfer (there
is no tempo ratio, no arc-vs-SBST and no mat break in a chip).

**A session MAY be able to read that folder directly, and must check rather than assume.**
This session could, on Aug 25 2026, through the Drive connector — Jack pasted nothing, he
said *"pull the latest report."* But Drive access is a per-session connector, not a property
of the project: verify it in the session you are in. Where it works, sort on the **date
prefix in the filename**, not on modified time — a report can be edited after the fact
without its findings changing. Where it doesn't, say so and ask for a paste; never report a
finding as missing because you failed to fetch it.

Evidence tags map onto the ladder with no conversion: `[VERIFIED]`, `[DERIVED]` and
`[OBSERVED]` all land at **`ev:"measured"`**, above a snapshot and below a logged round.
`[UNKNOWN]` is **not a finding** — it is a capture problem. An `[OBSERVED]` magnitude
**must carry its uncertainty in the visible text**, because no feed type has an
uncertainty field: `test` is `{date, putter, makes, note}`, a 10-ball make count and
nothing else. Drop the uncertainty and an observation is promoted to a measurement, which
is the exact failure the tagging exists to prevent.

**Read what the app already knows BEFORE drafting entries. That is the job, not a
preliminary to it.** The first report through this pipeline — Aug 25, *Findings to Date
(Sessions 1–2)* — was correctly ingested as **nothing at all**. Every headline number in
it was already in the app from the Aug 24 push, and in four places the record was
*stronger* than the report:

| Report said | The app already had |
|---|---|
| Tempo 1.79:1 pooled, n=6 `[DERIVED]` | The same 1.79 pooled from the same six strokes, *plus* the Jul 30 comparison (7 of 8 at 1.9–2.1) the report omits |
| SBST retrace within 0.6–0.9% `[VERIFIED]` | Residuals under 1%, *plus* the unnamed principal-point assumption that moves them to 3–9%, and the 0.5x barrel distortion that bends the very lines a straightness test measures |
| Mat break ~4.9" at the hole `[VERIFIED]` | The break resolved *by pace* — 95% of speed breaks 2.54", 80% breaks 3.95" — which is what makes "on a breaking putt, pace IS line" sayable |
| Early lift reopened `[OBSERVED, ±50%]` | Challenged and **kept closed**: an independent background-difference replication returns the *opposite sign* at every matched depth, so the effect is a motion-blur artifact and the ±50% understates it — the **sign** is method-dependent, not just the magnitude |

Ingesting it would have reopened a settled fault, laundered a caveated figure into a
`[VERIFIED]` one, traded a pace-resolved table for a single pooled number, and minted a
fourth capture action beside three that already exist. **A newer report is not
automatically a better one** — "newest wins on a contested subject" is too coarse when the
older reading has the larger n or names an assumption the newer one doesn't. Resolve
contradictions on **n and method**, and when the record is stronger, say so and push
nothing.

Four rules follow, and they are the standing protocol:

- **Demand the provenance line.** Every report opens with `FILM: NEW — n clips, shot
  <date>` or `FILM: RE-ANALYSIS — re-measures <report>`. Without it a recount of ingested
  footage is indistinguishable from a fresh session, and the evolution grid is one column
  per *batch of film*, not one per time somebody looked at it.
- **Stamp `"src": "drive:<fileId>"` on every film-derived entry.** `applyFeed()` ignores
  unknown keys, so it is inert on the phone and a permanent ledger in the repo:
  `grep src coach-feed.json` answers "has this report been ingested" as a check you can
  run rather than something you have to remember.
- **Capture problems reuse the standing action, never mint a new one.** The same blockers
  recur every session until the reshoot happens. `faceon-action-20260730`,
  `tape-action-20260730` and `action-overhead-20260824` are the open ones — `action-update`
  them; a duplicate to-do is how an unfinished item stops meaning anything.
- **Reports state numbers; they never propose feed JSON.** `applyFeed()` is the authority
  and its shapes drift. A wrongly-shaped entry that looks authoritative reads as done.
- **The duty to check what is already shipped is OURS, not the analysis side's.** It is a
  chat project with no view of this repo, so it cannot know what has landed and will
  re-derive from scratch every time — which is not a fault, it is the arrangement. All it
  owes is the provenance line saying which footage it looked at. Everything downstream of
  that — has this been ingested, is the record already stronger — is a `coach-feed.json`
  read on this side, before drafting.

The reciprocal brief to the analysis side lives in `Golf/Caddie HQ/` on Drive. Where the
two disagree about a **finding**, the report wins; about **protocol**, this file wins.

- **Jack mentions a course he's playing** (standing instruction, Jul 29 2026): don't wait
  to be asked — append a `course-add` for it alongside whatever else the message calls
  for, so it's already in Courses for him to rate afterward. Use the plain course name
  (no format/event suffix) and its state/country in `st`; leave `rating`/`pr`/`notes`
  empty — those are his to fill in. `course-add` is a no-op if the name already exists,
  so a duplicate is harmless. Name it the same as the matching briefing's `course` where
  possible — `briefing()` links a briefing's "Your history" line by exact name match.


<!-- original lines 3583-3807 -->
### The evidence drawer (Aug 27 2026 — build a finding's provenance once)

`evDrawer(id, label, ev, sample, more)` in `app.js` is the disclosure behind a tier chip:
tapping the header opens **EVIDENCE USED** — the sample, the source, and *what is not
measured*. Reuse it wherever a finding renders; the tiers must never be explained two
different ways on two screens.

- The **sample** is the finding's own `src` — pass it, never a number you computed here.
- The **source** and the **not measured** lines come from `EV_SOURCE` / `EV_BLIND`, written
  down **per tier** rather than per finding, because they are properties of the source and
  not of the number: a scorecard cannot see a stroke however many holes of it there are.
  An invented per-finding limitation reads exactly like a real one — the failure the whole
  ladder exists to prevent — so anything finding-specific goes in the optional `more`.
- It is a plain `<details id=…>`, so an open drawer survives a `rerender()` on the
  machinery that already reopens folds. Never build a parallel open/closed store for it.

After any feed change: `python3 -c "import json; json.load(open('coach-feed.json'))"`,
`node --check app.js`, bump `"updated"`, commit, push.

### The swing readout — what the numbers say (v115 · Sep 17 2026)

Jack's ask was *"a lot of good visuals to bring them to life to show me what I'm doing wrong."*
`swingReadout()` is that page, in the swing lab directly under the diagnosis. Six visuals, two
always on and four folded: ball flight club by club, a clubface impact map, a spread-by-club
bar chart, the carry ladder in carry order, a driver smash gauge, and the one contradiction in
the data.

**IT IS A READER OVER `S.bays`, NOT A SEVENTH TALLY.** Every figure is one a bay session already
carries, asked a different question — the same rule `gameAreas()` and Today's numbers block
follow, and the reason the visuals are worth building rather than the numbers being retyped into
a new feed type. `bagMapBay()` picks the swing bay with the most club rows carrying a carry
(newest breaks a tie, six-club floor so a practice set never outranks a bag map) and
`strikeBay()` finds the first carrying a `detail.strike` array. **Push a new map and every chart
redraws with nothing to edit in code.** Two fields were added to the data to make that true:
per-club `curve` on the Sep 14 map (plus a `CURVE yd` column in `BAY_COLS`), and a `strike`
array — `{club, offset, aoa, dynLoft, spinLoft, land, carry, spread}`, offset **negative = heel,
positive = toe** — on the Sep 15 session.

**THE SCALE ON A CHART HAS TO DECLARE ITSELF.** A 24-yard curve on a 196-yard carry is 12%, which
is a wiggle at true scale, so the flight chart stretches sideways about 8× against downrange —
and prints the factor in its own caption, labels the lateral ruler in yards, and puts the exact
figure beside every club. An exaggerated axis that says so is a chart; one that doesn't is a lie.
Endpoint labels declutter by walking the sorted list and pushing each clear of the one above
(driver, 3w and 5w sit inside 18 yards and would otherwise stack), and they carry a
`paint-order:stroke` card-coloured halo so a label crossing a flight line stays legible.

**NEVER CALL TRACKMAN'S CONSISTENCY A STANDARD DEVIATION.** The spread chart divides `cons` by the
carry and calls the result a **spread index**, banded tight / marginal / loose, because the
formula behind Consistency was never on screen. The same rule as the `cons` field itself; a
percentage looks exactly as authoritative either way.

**THE CONTRADICTION IS RENDERED, NOT RESOLVED.** `swingReconcile()` asks, per club, whether the
measured face-to-path can account for the measured curve, and the rule is in code rather than in
prose: same sign, and `|curve| <= |ftp| * 5 + 6`, with both-near-zero passing. Three of six
clubs fail and they are exactly the three woods. The card names both candidate explanations —
the face reading, or a curve computed from a spin axis an unmarked indoor ball makes the unit
estimate — says which session settles it, and says out loud that **it changes nothing about the
diagnosis**, because the path and the curve are each measured directly. It also admits that the
irons pass almost by construction: at +8° of face-to-path a right curve is inevitable whatever
the unit reports, so those clubs do not really test anything.

### Two Drive swing reports, Sep 17 2026 — and what checking them first was worth

Two reports landed in `Golf/Full Swing/Analysis Reports/` (a package and a longer master). Both
are launch-monitor screen captures, not swing film, so the video-analysis geometry gates do not
apply. **Roughly two thirds of both restated the app's own record** — their "Session B" is the
Sep 14 Map My Bag ingested on Sep 15, to the decimal. The genuinely new material was ball-flight
CURVE for six clubs, speed/smash/launch/spin for five, and impact location for five, and that
last one is the most valuable thing in either document because it is the only measurement a
radar cannot produce.

Four things came out of reading the record first, and each is a standing lesson:

- **THE SAME FOOTAGE CAME BACK, AGAIN, AND ITS DATE WAS WRONG AGAIN.** The reports date their
  "Session A" to ≈Sep 13. Its 6-iron block is, shot for shot, the Sep 15 session's 6-iron block —
  nine identical carries, totals, speeds, paths, faces and face-to-paths, in order — and two range
  days cannot produce that. But its 5-wood, 9-iron and 56° groups match nothing on file and it
  carries a 5-iron group the Sep 15 transcript has none of. **So it is partly footage already
  ingested and partly footage of unknown session, and that is recorded as unresolved rather than
  guessed.** The strike numbers went on as a `bay-update` to Sep 15, not as a new Sep 13 session:
  a duplicate session is a column on the evolution grid for a day that never happened. Same call
  as the Sep 9 `s14` fold, and the second time the analysis side's date has been the weak link —
  **the day somebody looked and the day the thing happened are two facts.**
- **CHECK THE ARITHMETIC, NOT JUST THE CONCLUSION.** Both reports print the driver's smash as
  1.36. That is the FIRST shot's value; the six read 1.36 · 1.48 · 1.39 · 1.38 · 1.33 · 1.31, a
  mean of 1.38, and 129.9 ÷ 94.4 agrees. Corrected on the record. Every other figure reproduced
  exactly — all six curve means, every other club's smash, the 2-iron's cleaned 165.0 ±4.4 — so
  re-deriving the headline numbers is cheap and it found the one that was wrong.
- **THE RECORD WAS STRONGER IN ONE PLACE, SO NO ACTION WAS MINTED.** Both reports list the 60°
  as "not captured" and ask for a re-shoot. It has been on file since Sep 15 — 66.3 yards,
  consistency 4.1, the tightest club in the bag. A newer report is not automatically a better one,
  and a capture action for something already captured is how a to-do list stops meaning anything.
- **THE BIGGEST INSTRUCTION IN THE REPORTS WAS NOT FOLLOWED, AND THE REASONING IS THE POINT.**
  Both conclude "the device measures ball data well and infers club data poorly" and direct that
  any finding resting on this unit's club path or face-to-path be downgraded or retired. Run the
  test across every club carrying both numbers and the failure is confined to the **woods**;
  irons and wedges reconcile. More importantly the reports blame the half of the reading that is
  **directly measured** — path and face come off the radar at impact — while a curve is computed
  from a spin AXIS, and this app's own record of that venue already says the balls are unmarked
  and spin is estimated. So the modelled number is the curve. Following the instruction would have
  retired three measured path readings to protect a modelled one. **Resolve a contradiction on
  method, and check which side of it is the measurement.**

**WHAT IT CHANGED.** `over-the-top-slice` moved from `ev:'self'` to `ev:'bay'` — the biggest tier
change the project has made, and it is a property of the SOURCE, so the tier moves the moment a
radar answers the question the fault was waiting on. A new `strike-quality` fault holds the smash
deficit, the consistency breakpoint at the 8-iron, and the heel-on-wedge / toe-on-everything-else
split; `r11` on the Coach bench trains it, so the fault does not open a coverage gap.
`across-the-line-top` and `posture-through-impact` each gained one line saying what radar did and
did not advance — **a launch monitor never sees the top of a backswing, so those rows can only
ever move on film.**

### Bay session visuals (Sep 15 2026 — builds v108–v109)

The Bay detail leads with a visual read, then keeps the exact club table immediately below
it. `bayCarryVisual()` scales every carry against the longest club in that session and
prints the decimal beside the bar. The connector between adjacent clubs is literal carry
subtraction: under 6 yards is **OVERLAP**, zero or less is **INVERTED**, and over 20 is
**STRETCH**. These labels are test prompts, never automatic changes to the outdoor ladder.

`bayConsistencyVisual()` repeats TrackMan's displayed Consistency values without calling
them standard deviation: the recording did not show TrackMan's formula or unit. A shorter
bar only means a smaller displayed number in that session. `bayDeliveryVisual()` plots every
recorded path and face-angle shot as a small dot and the club average as an outlined ring.
Face angle is derived shot-by-shot as path + face-to-path, the identity TrackMan uses; never
average the two inputs separately when one row is missing. The chart renders only when at
least two club rows contain real delivery numbers; absence must remain absence. Explicitly
exclude null fields before numeric coercion so missing readings never become zero bars or
average markers. Keep the
exact table, the provenance chips and the limitation copy. At 320px the
visual rows must stay inside the card with no page-level horizontal overflow.

### Session organization and Home quick navigation (v110 → v118)

Jack wanted separate, immediately findable homes for practice and rounds. v110 put
`sessionShortcuts()` first on Today, Game and Bag as **four tiles** (Range / Simulator /
Outdoor / Film). That made the days findable and also **split a week of work into four
lists**. v118 keeps the days and stops splitting them.

`sessionShortcuts()` is now two tiles: **Days** and **Cumulative**. Days is one newest-first
list of daily range groups, outdoor rounds, indoor rounds and film with filter chips if you want
one kind — Range sessions is a filter, not a home. **Cumulative is the analysis page (v121–v122):** working vs needs work (settled faults /
open faults, evolution marks), the over-the-top path diagram, path+face from the latest
bay day, path-across-days (each dot is one club average; the ring is that day's shape,
not a number to type). Path/face rings and range bars are **struck-ball averages** —
clear mishits held out (v122). Then the four on-course areas (same `areaCards()` /
`gameAreas()` — do not invent a fifth), the latest bay finding, and the open to-dos.
Simulator rounds are days you can open and are **never** in those four — `realRounds()`
stays the door. It updates with imported records; n describes sample coverage, not accuracy.

Old `data-kind="range|sim|outdoor|film"` links still resolve as Day filters. Original
array indices remain the navigation keys after sorting; never navigate using the sorted
display index. Home still has My Bag, Practice Drills, Round Prep and Start/Resume
Round before the weather and statistics.

Range charts lead their own Bay detail. Do not embed a practice session's charts inside a
played round: v109 did that and confused the source. `roundBayVisuals()` now returns only a
collapsed optional comparison link labeled with the older range date. Ballybunion retains
its own scorecard, shots and practice plan.
The browser regression route from Bag now selects Simulator rounds before opening a card;
there is intentionally no direct round-card button on the Bag equipment page.

CORRECTION TO PRIOR CHAT CLAIMS: the 131.1-second 18:29 range recording (also attached as
F2F22B5A-6D32-44AD-8BE2-3A3062267A4D.mov) is NOT the Sep 14 78-shot/13-club bag map.
Its visible 3w group has 10 shots and its 5w group has 9. Matching sampled frames proved
the two uploaded filenames refer to the same recording, not that it was analyzed or imported.
v110 did not contain this newer session; its pending notice was accurate then, but prior
chat claims that it had already been reviewed/imported were not. v111 adds the verified
Sep 15 session described below. Never claim the older map's charts came from this recording.

### Sep 15 Range video analysis (v111)

`data/range-2026-09-15.json` is the source transcript: the header visibly says 9/15/2026,
6 clubs and 54 shots (around 20s and 117s). Groups are Driver 6, 3w 10, 5w 9, 6i 10,
9i 10 and 56° 9. Both filenames above refer to this 131.1-second recording.
`scripts/range-sep15-entry.cjs` deterministically builds append-only feed entry
`bay-20260915-range-54`. It is a new Bay, never an update to Sep 14 or Ballybunion.

All 54 carry/total rows and both target-hit columns are transcribed. Preserve displayed
averages (125.2/145.5/162.3/123.5/99.2/75.5 carry) separately from rounded-row calculations.
There are 7 carry-target hits and 20 total-target hits; carry mode and total mode are NOT
interchangeable. Total means for 9i and 56° are calculated, and the UI says so. Additional
club/ball speeds, spin and path/face/F–P appear only where individually verified. Missing
values stay null. There are 46 complete delivery rows (5/6, 6/10, 8/9, 9/10, 9/10, 9/9).
New-session face angle is directly transcribed, not derived; displayed rounding can differ
by 0.1°. Chart averages use available rows and explicitly state their coverage. Do not infer
the untranscribed first-row metrics from whole-group averages. Keep the 3w source label:
the user-confirmed Mini mapping in the round is not automatically a range mapping.

`rangeShotVisuals()` leads the day with carry/total bars and struck-ball carry dots.
`rangeShotTables()` is the struck rows only as of v128 (Jack: do not show the mishit
numbers on the card). Mishits stay in the feed. The driver 8.0/15.4, 3w 15.5 and 6i 36.3
shots stay **in the record**. They are **held out of the analysis average** as of v122 —
carry under half the rest of that club. The wedge 63.6 stays in the average; it is a
short shot, not a top.
They support a contact-repeatability read of the day, not rewriting stock carries.
The exact club table preserves one-decimal total distances, matching the charts instead
of rounding 149.5 to 150. Live v111 was checked through Home → Range sessions: two separate
cards, Sep 15 first, no pending notice, 54 carry dots and six shot tables. Managed-browser
desktop screenshot and overflow check passed; mobile viewport emulation was unavailable.

Home → Days (All or Bay filter) → Sep 15 opens this newest card. The pending-analysis copy is gone;
if an offline install has not imported the new feed id, the hub truthfully asks it to
reconnect/refresh. Preserve Sep 14 Map My Bag and the simulator round as separate records.
Run `node tests/range-sep15.cjs` alongside both round-review suites. Import tests cover
existing installs, duplicate prevention, 54 plotted dots, and unchanged outdoor carries.
Build v111 and service-worker cache v111 travel together.
Round club comparisons now honor `review.bayId` rather than silently switching to the
newest imported range session. Ballybunion's baseline remains Sep 14. Local browser QA
is unavailable in this runtime (Chromium executable absent; managed preview cannot reach
localhost); run importer/render tests here and verify the published mobile route in the
managed browser. Do not claim local 320/390 layout verification unless actually run.

The first delivery entry (`bay-delivery-20260914-v1`) could reach a phone while it still
ran the old shallow `bay-update` merger. That replaced the entire `detail` object with
delivery alone, permanently hid the 13 `clubs` rows behind an already-applied feed id, and
left every v108 visual with nothing to render. `bay-map-repair-20260915-v2` deliberately
re-sends the COMPLETE detail object under a new id. Never edit or remove that repair: it is
the recovery path for existing installs, while the deep merger protects later updates.

**Always merge to `main` when the work is done** (standing instruction, Aug 1 2026): Jack
doesn't review PRs on this repo — Actions mirrors `main` to the served `gh-pages` branch, so work that stops on a
feature branch never reaches his phone. Develop on the assigned branch, then fast-forward
`main` and push it. No PR needed unless he asks for one.


<!-- original lines 4883-5063 -->
## Putter history (v301, December 11, 2026)

Jack: *"Add full history for the putters too."* `clubHistoryView()` reads launch-monitor shots
tied to a carry row, so a putter never had a history page. `putterHistoryView()` (route
`putterhistory`, parent Bag) is a READER over film, the putting grid, `S.tests` and
`S.bagHistory`; it writes nothing. Links: the putter's Bag row (*Full putter history →*) and
every putter on the bench. Returned/sold putters have no row, so no link.

- **A record belongs to a putter when its text names the putter's model.** `putterKey()` drops
  brand words (`PUTTER_BRANDS`), keeps the first two model words, letters and digits only:
  LINK.2.1 → `link21`, Spider Tour X → `spidertour`, Newport 2 → `newport2`. Keys under 4
  characters match nothing. A renamed or hand-typed putter still matches if its first model
  words agree.
- **Sessions match on `setup` + `_fid` only, never `finding`**, because a finding compares
  putters it was not filmed on. Only `sessionDiscipline() === 'putting'`. A session whose setup
  names no putter (Aug 27 green DTL) belongs to none; write the putter into a new session's
  `setup` so it lands on the right page.
- **Grid columns:** a column whose note or label names a putter is that putter's; a column that
  names none carries on the putter of the column before it; column 0 falls back to the first
  putter in the grid's `on`. Today: LINK = Jul 30 · Aug 10 pm · Aug 10 mat · Aug 24, Spider =
  Dec 11. `evolutionCard(disc, cols, bare)` renders those columns; `bare` drops the row state,
  which is the latest read of the whole grid and would mislabel an older putter.
- Tiles are Films · Columns · Tests · Changes (longer labels broke mid-word at 390). Bag changes
  show one line each, full text under More.
- Test: `tests/putter-history-browser.cjs` (320/390: Spider from its Bag row 2·1·0·2, LINK and
  Newport 2 from the bench, a film session opens, back to Bag, golf state unchanged), in the UX
  journey workflow. `tests/club-history-browser.cjs` already fails on main 75a2a1f; not touched.

## Dec 13 reverse-overlap film (v303)

`s22-reverse-overlap-20261213` is a putting `session` (src `drive:1FKxa6YIZGmGiyBfdXMKGNR1q1wQYYyIo`, report in
`Golf/Putting/Analysis Reports/`, `FILM: NEW`). One iPhone slow-mo export, 3 putts, Spider Tour X L-neck,
**reverse-overlap grip (Jack's label; no grip call made)**, one camera on the ground directly behind the ball.

- **Slow-mo exports lie about their frame rate.** The file says 30 fps; the middle is an 8× slowdown (240 fps
  effective) with real-time ramps at each end. Established by the impact click pitched down ~8× and by the
  real-time third putt's backstroke matching the others ÷ 8. Putts 1–2 are 240 fps, putt 3 is 30 fps.
- Tempo **1.83 / 1.90 at 240 fps (1.87, n=2)**, back 0.49 s, through 0.26–0.27 s; P3 1.88 at 30 fps. Impact
  timed from ball first motion and from badge width returning to address — agree within 1–2 frames. Badge
  HEIGHT is not a valid impact clock here: the head sits higher through impact and returns early in y.
- Start-line spread **0.5°** (P1 vs P2), against the camera axis, not the target.
- At matched depth (equal badge width) the head runs **closer to Jack** on the way through (3 of 3; agrees with
  Dec 11) and **higher** (3 of 3, rear off the mat at impact). Lift vs forward tip-up is not separable from behind.
- **The rear badge cannot read path direction into the ball.** It sits a head-depth behind the face, so face
  closing swings it right. The chat's first read called that "no pull-left" against Dec 11's 10-of-10 path-left;
  it was withdrawn before ingest. Do not reintroduce a path angle from a behind-the-ball rear marker.

Pushed: the session, `evolution-reverse-overlap-20261213` (grid re-sent with a sixth column `Dec 13`; Path `~`,
Tempo `✓`, Early lift `?`, Start line `~`; Dec 13 lines prepended to those four verdicts), and
`action-faceon-20261213` (`action-update` of `faceon-action-20260730`, which now also settles lift vs tip-up).
Not pushed: no faults re-send (nothing here moves a fault), no tempo change (1.9:1 stands), no new to-do.

## Dec 11 Spider film (v300)

`s21-spider-lneck-20261211` is a putting `session` (src `drive:1-PKNYZ1rv2VXQkCVf8JAosfw9EM_n8tzGoSGRoF_28Q`,
report in `Golf/Putting/Analysis Reports/`, `FILM: NEW`). 14 clips, 12 putts measured, five camera positions
(behind-low, face-on low, overhead, behind-high, hole-end high), 120–240 fps, TaylorMade Spider Tour X
L-neck. Conventional, claw and lowered-hands labels are Jack's. Analysed in a Claude chat session under the
same evidence tags and geometry gate. LEFT/RIGHT in every entry are Jack's own, facing the hole.

What it found, each with its n — quote them with it:
- **Path into the ball: left on 10 of 10**, 0.5–5°, three cameras. Four of the ten read about 1°, inside
  the ±1.5° per-putt error — **the direction is the finding, the size is not yet**.
- **Head arrives 0.2–0.7" closer to him than where it was soled on 9 of 12** (four cameras). A pointer at a
  toe-side strike, never a strike measurement: a face turned open looks the same from behind.
- **Backstroke goes straight back along the target line** (within 0.3", n=4 overhead). The first read said
  "inside going back" — that was against the MAT EDGE, and the ball sat ~2" off the mat's centre so the
  target line ran ~3° across the mat. **Say which line an angle is against**; three cameras used two.
- **Face: first direct read in the project.** Opens 2.9–4.7° going back, closes 0.7–1.05°/in, and arrives
  within **0.7° of its own address aim** on 4 of 4 (relative, tight). Absolute aim read 0.3–2.8° LEFT of
  the target line with **±1°** on it (camera tilt, a 45-px blurry marker). Start line 0.2° R to 1.1° L and
  it **followed the face on each putt, not the path**.
- **Tempo: mean 1.86 over 12 (1.45–2.16); through-stroke 0.24–0.29 s on 12 of 12.** Backstroke start is
  read as a departure from rest and differs by camera, so the ratio is softer than that time.
- Head 34.5–36.3 in/s and still accelerating, ball 57.8–59.5 in/s (n=3 at 240 fps). Legs still (n=4).
- **Lowered hands (4 putts vs 8, different cameras): no clear gain.** Head-return 0.13" vs 0.37", but start
  lines scattered 4° L to ~1° R and one missed the target ~4" left on film.
- Conventional vs claw: same path, head-return and start lines. No tempo difference established.
- The mat is not flat near the target: 3 of 4 balls drifted RIGHT 0.5–2.5" over the last 20". Not compared
  with the earlier ~4.9" measurement — different lay, unconfirmed same mat.

What it pushed (ten entries, all new ids):
- **Bag, on Jack's word** (tap answers, Dec 11): `link21-bench-20261211` (`club-bench`),
  `spider-tourx-gamer-20261211` (`club-patch` → `gaming`, `since` Dec 10, spec, `noteGist`, four `noteKeys`),
  a history row and a LINK `noteGist`.
- **`putt-faults-20261211-v12`** — the six putting faults re-sent with a dated Dec 11 paragraph appended to
  each, plus ONE new open fault, **`path-left`**, second in the list. `start-line-left` stays DOWNGRADED and
  `early-lift` / `stance-creep` stay CLOSED: four putts with ±1° on the number reopen nothing. `FAULT_EV`
  gained a `path-left` row so the fault carries its evidence chip.
- **`evolution-spider-20261211`** — the full putting grid re-sent with a FIFTH column, `Dec 11`, a Dec 11
  paragraph prepended to every verdict, and `on:"LINK.2.1, then Spider Tour X"`. **The grid was NOT cleared
  for the new putter** (the Aug 14 pre-LINK clear-out was): the first four columns are LINK film and the
  foot says so. Path's state reads *Left through impact · Spider*; its LINK-era SBST verdict is kept
  underneath and still stands for that head. Tempo row: **1.9:1 · your call**.
- **Tempo of record 1.9:1** — Jack's call, replacing his Nov 3 1.79:1.
- **No new to-do.** `action-overhead-20260824` and `faceon-action-20260730` were reworded
  (`action-update`), earlier text kept after *Earlier:*. The overhead set was finally shot and paid; what
  the next one needs is a bright crown sticker, more light, the ball on the mat's centre line, 240 fps and
  five or more putts per condition.
- **The things to try are a Coach lesson**, `h18` *Toes on the target line: the left-path check* (At-Home
  Putting, tagged `path-left` so the fault row links to it): stick on the target line, toes parallel, a coin
  gate, re-film overhead; then one lever at a time.

What it deliberately did NOT push:
- **No `test`** (no 10-ball count), **no `kit`**, **no `profile`** (no grip call was made), no mat-break
  entry.
- **No `flow:'toe'` on the Spider**, so no MISMATCH flag — see the bag table.
- **No cause for the left path.** Two leads only: toes parallel to the mat edge while the target line ran
  ~3° across it (±2°, n=4), and hands ~½" closer to the body at impact (n=2, scale ±20%).
- **Not measurable from this capture, and written as such**: toe-up/lie at impact, head lift and low point,
  shaft lean and forward press, exact strike location, ball skid, eye and shoulder line.

Unreconciled and left that way: the Oct 30 shootout had this putter starting the ball 1.92" RIGHT of the cup
from five feet; Dec 11 has it a touch left. Different camera, lay and day.

Two method lessons. **A "30 fps" clip from an iPhone can be 120 or 240 fps slo-mo exported slow** — the
metadata gate flagged three such files as blocked; the through-stroke time (0.27 s real) gave it away. And
**a white marker merges with the ball at address and at impact**: frames where its area jumps must be
dropped, or "impact" lands ~0.9" late and the face reading at impact is the ball's edge.

`updateLine()` gained a `club-bench` case (it rendered as a bare *Update · club-bench*).
Tests: `tests/putting-spider-dec11-browser.cjs` (new: tiles above the fold, five-column grid at 320,
faults, a hand-added Spider patched in place), `tests/putting-tempo-call-browser.cjs` and
`tests/club-notes-browser.cjs` updated for the new truth. Not verified on Jack's phone.

## Oct 30 putter shootout (v267)

`s20-putter-shootout-20261030` is a putting `session` (src `drive:1nuqY_l2MB7wZHlOIzFKXUm78-6hxXV3ro6EFnZp396Y`,
report in `Golf/Putting/Analysis Reports/`). Three clips, five putts each, about five feet, same lie and balls:
Spider Tour X 34" standard lie, LINK.2.1 34" at 70° as Jack described it, Newport 2 35" standard lie. Makes
3 · 2 · 3; start line projected to the cup 1.92" · 0.90" · 2.13" right with SDs 0.53" · 0.62" · 1.50"; tempo
1.49:1 pooled (n=15). It was analysed in a Claude chat session rather than the separate analysis project,
under the same evidence tags and geometry gate.

What it deliberately did NOT push, and why — keep it that way unless Jack decides otherwise:
- **No faults, evolution or test entry.** `test` is a 10-ball make count; five balls is not one. The tempo
  number conflicts with the grid's 2.0:1 and the earlier 1.79:1, all three are film, so the session states
  the conflict and the grid is untouched. **The call is Jack's.**
  **Decided again Dec 11 (v300): 1.9:1**, Jack's call off the Spider film — see *Dec 11 Spider film (v300)*.
  **Decided Nov 3 (v274):** Jack picked **1.79:1** as the tempo of record (Jarvis decision
  `d-pick-a-putting-tempo-in-caddie-hq-mw0oamed`). Applied as `evolution-tempo-call-20261103` (full putting
  grid, Tempo row state "1.79:1 · your call", prior verdict kept underneath) and session-update
  `s20-putter-shootout-tempo-call-20261103`. 2.0:1 (n=8) and 1.49:1 (n=15) are superseded, not deleted. No
  tempo fault added — 1.79 vs the 2:1 target is shown as "mid", not a new fault, unless Jack says otherwise.
- **Bag (updated Oct 31):** Jack says the Spider Tour X is his, on the bench, 34"; the LINK is 34" and the
  Newport 2 35" (`length` field, shown beside a putter's type). The app holds the LINK at **69°**; he
  described it as **70°** for this test — not reconciled.
- **No mat-break comparison.** Whether this is the same mat and lay as the earlier ~4.9" measurement was not
  confirmed.

Two method lessons from it. **Read makes off the cup, not off a tracker's last point**: once a ball sits in
the cup, the next putt's track snaps onto it and reports a make that never happened. And the behind-the-ball
sign convention (image-right = Jack's RIGHT) applies to every number in this session's text.

**v268 layout fix, and the rule it taught.** `sessionView()` renders `setup` as the card's `h3` and
`detail.story` under *What the film showed* — it does **not** render `finding` at all. v267 put the
ranking in `finding` and a 300-character setup in the header, so on Jack's phone the page opened on a
wall of heading text with no ranking anywhere. `s20-putter-shootout-layout-20261030` (`session-update`)
shortened `setup` and re-sent `detail` with one metric tile per putter in rank order (`#1`–`#3`) and the
ranking leading `story`. **Write a session's conclusion into `metrics` and the top of `story`; keep
`setup` to one line.** `tests/bench-sold-browser.cjs` asserts the tiles lead and sit above the fold at 390.

**v269 — a picture, not paragraphs (Jack: "I hate word bombs and love visuals. This is no good ever").**
v268's ranking was still a paragraph. `sessionView()` now renders an optional `detail.shootout`
(`[{label, putts:[{start, made}]}]`) through `shootoutViz()` directly under the header, ABOVE the tiles:
one row per putter, one dot per putt at its start line (inches right of the cup centre), filled green =
holed, open burgundy = missed, shaded band = the measured ~4.1" cup. `story` is four one-line paragraphs;
the method moved into the collapsed `limits`. Entry: `s20-putter-shootout-chart-20261030`. **Standing
rule for every session or report written for this app: lead with a chart or tiles, keep prose to a few
one-line paragraphs, fold the method.** SVG colours use `style="fill:var(--x)"`, not presentation
attributes. `tests/bench-sold-browser.cjs` asserts the chart, 15 dots and that it fits the width.

**v270 — roll paths.** `detail.paths` (`[{label, len, putts:[{made, lost, pts:[[depthIn, lateralIn],…]}]}]`)
renders through `rollPathViz()` under the ranking tiles as *How each putt rolled*: one top-down panel per
putter, ball at the bottom, cup on top, solid green holed / dashed burgundy missed, sideways stretched about
2× and the caption says so. Points are the tracked ball centre, median per 4-inch bin; holed lines end at the
cup. A lost track (`lost:true`, LINK putts 4–5) stops where tracking stopped with an open ring — never
extended. **Putter-head path is not drawn and cannot be from this camera**: it is behind and above the ball,
so the arc is foreshortened into the line. Entry `s20-putter-shootout-paths-20261030` re-sends the full detail.
The chart sits BELOW the tiles so the ranking stays above the fold at 390.


