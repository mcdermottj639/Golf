# CLAUDE.md — Caddie HQ

Personal golf command center for **Jack McDermott** — bag, stroke diagnosis, coaching,
and courses in one installable web app. This file is the guide for keeping it current.

## Play Links · Longer Draw strokes and ground contact (v319)

- This replaces the v317 loft thresholds. Use 44% and 84% of the usable canvas ABOVE the starting finger for Stock and High. Keep power, pace and the spin reversal in backswing units. The guide and engine must use identical distances on the field and practice pad. Protect starts near the ball and Pull label. Elsewhere on the ball view, identify a downward pull before allowing a sideways drag to aim.
- Preserve the continuous rim test, speed and offset at contact, and one recorded path for putting, lip-outs, replay and sound. Counted tap-ins have no simulated cup drop. Use the incoming flight direction, surface and slope for rollout. Follow the same curve through the forecast, landing and shot history.
- Keep Draw and Full as defaults, Book and other styles selectable, and game data separate from golf records. In addition to existing checks, run node tests/links-intent-browser.cjs, node tests/links-draw-browser.cjs, node tests/links-contact.cjs, node tests/links-green-render.cjs and node tests/links-sound.cjs. Exercise installed upgrades and the offline guide.

## Play Links · Sterling Farms realism (v318)

- Use the mapped fairway and green edges to estimate the lie. Fringe, first cut, rough and deep rough still score as rough. Keep the grade consistent across the shot suggestion, address, actual carry, contact effects and replay. These are gameplay estimates. Grass heights and bunker depths were not surveyed.
- The close camera must see the ball over the rear bunker lip. Check the first intersection of the viewing ray and the underlying sand in both normal and high views. The 31-yard shot on Sterling Farms 3 previously appeared on grass.
- Changing conditions keep the same sky and turf through a hole. The opening approach suggestion allows for carry, slope, wind and roll. Keep manual overrides and Draw independent. A chip rolling past the flag should show its full forecast. Leave the existing two-foot tap-in rule and putting simulation intact.
- In addition to v317 checks, run node tests/links-sterling.cjs. For the canvas tests set CADDIE_CHROMIUM to the browser executable if needed. Regression shots are reconstructed on the maps, independent of real golf records.

## Play Links · Right-handed Draw and directional spin (v317)

- This supersedes v316's finish-only curve. Treat the gesture as a right-handed swing. A down-left takeaway and up-right return produce a stronger draw than a straight pull with the same finish. Mirror for a fade. Keep the hook and slice limits, the crossing offset for launch, time-independent power, and the separate putting read.
- Use LinksEngine.drawZones for both the practice pad and the active field. Low runs up to 40% of the guide above address. Stock starts at 40%, High at 95%. After Stock or High, a downward reversal sets the direction and strength of the check independently of the flight. Only eligible strikes on the green spin back. Keep the first skip and return in the same recorded result for preview, live play and replay.
- Director and Chase stay behind the start line. Check the tracer and the hinge at the same time. Keep the final forecast through contact. The camera, world, overlay and guide must upgrade together, including an offline launch after installing over v316.
- Pull distance sets power down to 15% on a shot. Putting keeps its own range. Sand and rough change contact, carry, dispersion and spin. Green firmness controls the skip, check and roll independently of putting speed. Auto follows the simulated weather. Set an override in Lab → Conditions. Keep launch spray, landing, sound and replay tied to the recorded shot.
- The next playable tee opens after five seconds by default. Keep Stay, Replay and immediate Next hole. Cancel pending advancement on interaction or when hidden. Preserve practice, the final result and the Lab opt-out.
- In addition to the checks below run node tests/links-cinema.cjs, node tests/links-surface.cjs, node tests/links-surfaces-render.cjs and node tests/links-auto-browser.cjs. The touch suite exercises the 726 × 512 tap that previously dismissed Draw guide. Preserve the interrupted tap and Next hole tests. No real-round, course feed or putting record changes.

## Play Links · Home, shot shaping and replay (v316)

- A normal Links launch opens the course and game picker. Use saved location distances if available, otherwise wait for a choice. Keep raw coordinates out of the iframe. Lab → Links home can resume the active hole. Preserve explicit deep links and the separate Classic game.
- Full is the default. In Book, Swap sides moves the existing canvas and controls without losing the active stroke or changing scores. Keep the clock area and any reported hinge clear.
- Draw reads geometry on a normalized guide. Pull for power, cross the ball for direction and finish for loft and curvature. Reverse down briefly after a stock or high finish to request spin. Putts use line and pace. Elapsed time does not set power. The Draw guide and shot review never count as shots.
- Keep the live ball and replay on the same clock and terrain profile. Never run the engine again for a replay. A missed click or canceled gesture must leave Next hole usable. Test the six-stroke finish on Granite 2, replay and resume, then advance again.
- Keep home, twin, review, cinema, overlay and the Links entry assets versioned together in sw.js. Defer worker handoff while the game is open. Run node tests/links-gesture.cjs, node tests/links-draw-browser.cjs, node tests/links-transition-browser.cjs, node tests/links-live-browser.cjs and the Today and worker tests below.

## Play Links · Draw to Hit (v315)

- New Play Links sessions default to Draw (internal style `trace`) on the tee, fairway and green. Keep swing and putting choices independent. Preserve other styles, explicit URL selections and the opt-in Book layout. Classic Links has its own controls.
- Start on the ball, pull back against the guide and sweep through. Canceling must leave the score and ball unchanged. Preserve the selected control after a demonstration. Keep game gestures and scores separate from on-course cards, grip tests and GOLF+.
- Keep the Play Links entry, main, engine, style and trainer in the worker's versioned entry set alongside the v314 Today files. Check fresh launch, a valid shot and putt, cancellation, explicit alternatives, in-game upgrades and offline reopen.

## Full layout and putting finishes (v314)

- Today uses one scroll surface by default. At 680px or wider, Full / Book switches the existing DOM without rerendering in-progress controls. Returning from a folded width starts in Full. Classic Overview and Practice Lab start in single-page mode and still honor explicit options.
- Open `?today=putting` or Today → Explore holes. In `today/course-stats.js` count zero-putt holes in the putting average, then use positive putt counts for the finish distribution. Count a known final length only from `pm`, or `pd` on a one-putt. Conceded is a separate category. Do not infer make rates. No recorded finish lengths means a by-par summary. Preserve the exact card reference and hole number on drill-through.
- Run `node tests/today-full-browser.cjs` (real app plus isolated display fixtures), `node tests/today-links-entry-browser.cjs` and `node tests/installed-update-browser.cjs`. Use `CADDIE_CHROMIUM` for the browser path. Keep changed Today files in the release entry cache.

## Home Screen widget summary (Dec 16 2026, draft PR)

`scripts/build-widget-summary.cjs` writes `data/widget-summary.json`, served at
https://mcdermottj639.github.io/golf/data/widget-summary.json. **Rerun it whenever a range
or round feed is added**, and commit the file with the feed. `node tests/widget-summary.cjs` warns when the file is behind
the feeds but does not fail. It is not in pages.yml, so it never blocks a deploy.

- **No new analysis.** The script lifts app.js's own functions by name (isClearMishit,
  struckShots, premierMeans, analysisClubs, analysisDelivery, clubCanon, clubEvidenceKey,
  clubCanonLabel, sameRound, targetedRound) and runs bay-takeaways.js prepare(), exactly as the
  full-day Range view does. It reads the feed list from fetchFeed() and replays applyFeed()'s
  bay and round semantics. Renaming one of those functions breaks the script and its test on purpose.
- **practice**: the newest range day, one combined row per club. `clean` is the retained
  shots and `captured` the source rows. carry, best of 5 (or 3), path and face-to-path are
  null with no clean shot, never 0. `focus` is the day's written takeaway or gist, as fed.
- **stats**: fed rounds only, from the published feed entries. No phone data. Simulator cards
  are left out, as in realRounds(). `gir` and `fw` are `{hit, of}` or null.
- Not in sw.js ASSETS and not cached. No BUILD or CACHE change: no app file changed.

## Today · game launch and running build (v311, Dec 16 2026)

The old Today header said v307 even on v308. Read the host's BUILD through todayModel and retain
the host badge fallback for a mixed-version upgrade. Keep Play Links visible directly on Today.
Use the existing todayExit('links') return path. Play and Play a round still open real scoring.
Keep the folded toolbar out of the upper right status area and inside the left pane when open.

The installed worker pins the entry documents and Today scripts for a release, verifies the host
build at install, and responds to the update check. Keep BUILD and CACHE paired. Keep the rest
of the shell network-first and leave course packs under course-packs.js. A first claim is remembered
for the next update. Defer refresh during a game or scoring until returning home or reopening the app.
Run tests/today-links-entry-browser.cjs for both themes and tests/installed-update-browser.cjs
for the first-install, mid-game and offline update paths.

## Today · club comparisons and course records (v307, Dec 15 2026)

- Open `?today=compare` or select Compare in Today, Bag or Studio. The parent app supplies Classic's TrackMan data and shares club selections. Keep unavailable readings blank and keep the preview fixtures out of production.
- Today drills into actual on-course tee shots, approaches and putting. Tools opens the full Classic destinations. Score-only cards belong in history and stay out of hole statistics. Full score entry remains available in Classic.
- Classic backups still exclude separate Today drafts and grip practice. Preserve both stores. Test save, resume and restore with an isolated profile before changing persistence.
- Verify comparisons against Classic in both session modes, including signed axes, picker persistence and missing data. Check compact and open Duo layouts in both themes. The live shell check includes the new assets.

## GOLF+ Putting (v305, Dec 15 2026)

Open from Overview or Putting Lab. The standalone golfplus/index.html keeps VR rounds,
events, and device grip corrections separate in caddie_golfplus_v1. Do not merge them into
real course history, pressure tests, coach feeds, or video. See golfplus/README.md.
Connect using a single-use code. Never commit player files, device tokens or pairing codes. The service worker caches only the display files.

## Overview, Phase 3 (v302, December 11, 2026)

Jack approved the Caddie HQ LAB's Phase 3 Overview (LAB artifact CBpS1M3MEDZH3mXcpvSi4x, version
1797023922-769d, built on main 951f2d3) and asked for it in the real app. It lives in two files,
**`overview.css`** and **`overview.js`**, both in sw.js ASSETS and `tests/live-shell.cjs`. The LAB's
`lab-shim.js`, `lab.css` and LAB marker stay out; its `duet-kit.*` files are not shipped (only the tile
tones and the lead-pane idea were taken).

- **Display only.** `overview.js` reads what Overview already renders (hero, The numbers, the one-thing
  card) and the saved state `caddiehq_v1` (read only, never written). No number or calculation changes;
  a piece with no data is left out. `tests/overview-phase3-browser.cjs` asserts golf state is unchanged.
- **Hooks:** `render()` calls `CaddieOverview.before()` first (any node moved into the Book left page
  goes home before the view is replaced) and `CaddieOverview.after(view)` last (glance block, then the
  fold decision). Don't replace these with a MutationObserver: the LAB used one and, in Book, left the
  hero on the right page after a tab switch.
- **Layout:** header one short row (workspace subline gone); Overview hides the page heading (the build
  chip being visible is the home test), other pages keep the title and lose the tagline. Hero: no kicker,
  headline or tagline; four numbers, The one thing (one line, tap scrolls to `.card.one`), three buttons
  in one row, record line. Section shortcuts are one swipe row beside Sections.
- **Tiles:** `.stat` and `.charttile` everywhere become label-on-top tiles (green / red alert / slate);
  two across at ≤360px. The LAB used 9.5–10.5px labels; they are 11px here (v298 floor).
- **Glance block** (`section.ov-glance`, right under the hero): Where your strokes go (Off the tee,
  Greens, Up & down, Putts; red ring on the lowest of the three RATES, none on a tie), Putting at a glance
  (1 / 2 / 3+ bar off the Putting tile rows; face and tempo from the newest putting session whose metrics
  carry both), Course vs sim (18-hole averages; the gap is taken between the two shown averages so the
  three numbers add up; handicap vs the tile's estimate). Indoor rows become one table (`.ov-indoor`);
  rows open that round only when exactly one sim card matches course + score, else the indoor page.
- **Overview Book** uses the Practice Lab's fold rules: mode `caddiehq:duo-mode` (shared, so a choice in
  either place holds in both), `?duo=` override, Viewport Segments when reported, else a manual
  **📖 Book / ✕ Single page** button in the header on the big inner screen (min side ≥600, wide), split
  at the middle with a 24px gutter, never on the folded screen. Left page (`#ovLeft`): header, hero,
  glance, The numbers, tab bar at its foot; `#view.ov-main` scrolls on the right. Book only, on Overview
  only: Top · bottom (`seated`) leaves Overview on one page.
- Not verified: a physical iPhone Duo; real Viewport Segments. Screenshots come from the CI browser job
  (artifact `caddie-ux-evidence/overview-phase3`), since this cloud session cannot download a browser.

## Apple size minimums (v298, December 2, 2026)

Jack approved applying Apple's iPhone minimums (HIG Typography + Accessibility): **no live text under
11px and 44pt tap targets.** Rules for future work:

- **Never write a `font-size`, `font:` shorthand or SVG `font-size` attribute under 11px** in the
  shipped root CSS/JS/HTML. `tests/font-floor.cjs` fails the build if you do (it also runs in the
  UX journey workflow). UA `<small>` is floored by `small{font-size:max(11px,.83em)}` in styles.css
  because `smaller` fell to 10px in 12px table cells. Fix overflow by wrapping or dropping
  letter-spacing, never by shrinking text back (v298: the 320px Home stat tiles use
  `minmax(0,1fr)` columns and `overflow-wrap:anywhere`).
- **Small tap targets get an invisible hit area, not a bigger look**: the block at the end of
  revamp.css adds `position:relative` + `::after{position:absolute;inset:-Npx 0}`. The abs-pos box is
  measured from the PADDING box, so bordered buttons need N+1px (a 1px border silently cancels a
  1px extension — found in v298). Height only: narrow icon buttons (35–40px wide) are NOT widened
  because neighbours sit within a few px. Covered: header search/theme/build/back, `.jump`,
  `.btn`, `.btn.tiny`, `button.chip`, `.seg`, `.hq-text-link`, `.meanbtn`, `details.more`,
  bench-notes/bench-sold summaries. **Skipped (already use position + `::after`): `details.sect`
  and `details.actd` summaries.** Adjacent rows of chips/tiny buttons within ~10px share the overlap.
- Not verified: a physical iPhone Duo; Live Round, Links game and Course Prep screens were checked
  by static scan only (no rendered computed-size crawl).

## Practice Lab (v295, November 17, 2026)

Progress → **Practice Lab** (`data-view="practicelab"`, NAV_OF `game`) compares swing or gear
experiments batch by batch. First experiment: **Lower Hands, Nov 17** — B1 baseline (63 swings),
B2 lower hands (5 × 6i), B3 exaggerated lower hands (42 swings), 110 swings, every one
transcribed from Jack's three screen recordings into
`data/practice-lab/lower-hands-2026-11-17.json` (shot rows; each club's carry re-averages to
the app's own Avg row). Spec: ChatGPT's *Caddie HQ Practice Lab Claude Handoff* (Nov 17).

- **`practice-lab.js` owns the view**; app.js renders an empty `#practice-lab` host and mounts it
  with `{state, save, toast, playingCarry}`. Calculations live in `CaddiePracticeLab.calc` and are
  pure (Node-testable). It READS the carry ladder through `practicePlayingCarry()` and never
  writes carries, clubs, bays or rounds. Its only state writes are Jack's taps: `S.practiceLab.intent`
  (wedge swing intent) and `S.practiceLab.plans` (retest plans), created on first write so a fresh
  install's state is unchanged. UI choices (club, tab) live in `caddiehq_practice_ui_v1`.
- **Mishit rule (Jack, Nov 4 + Nov 17 2026):** held out when there is no club speed (unless Jack
  kept the shot because the rest of the ball data is complete — `overrides`), apex < 40 ft, or
  unrounded smash under the club's line: **woods/hybrids 1.40, 4–6i 1.22, 7–9i 1.18, PW/wedges
  1.10**. Held rows stay in the data and on screen.
- **A wedge is unclassified until Jack states the swing** (Full / ¾ / Half / Pitch / Chip). Only
  Full is graded against the 1.10 line. Jack's answer goes in the experiment file's `wedgeIntent`
  (so every device agrees); a tap in the app is stored in `S.practiceLab.intent` and wins, including
  an explicit `unknown`. **v296: Jack said the Nov 17 56° swings were FULL** — graded, 0/3 clean
  (smash 0.91–1.06, all under 1.10), so no 56° clean carry from this session.
- **Clean-shot means and clean rates (clean ÷ ALL attempts) are different numbers.** Combining
  batches uses `weightedMean` over mutually exclusive cohorts, labelled as combined (6i B2+B3:
  153.0 over 12, +13.6 yd vs B1 139.45). Missing values stay null, never zero.
- **Tones are data direction, not significance:** better/worse needs a material change (carry 3 yd,
  path/F2P 1°, clean rate 15 pts, smash 0.03) and ≥3 clean shots each side; a face-to-path that
  crosses zero is "unclear" (fade spin swapped for draw spin). Improvements, regressions and
  unclear changes are separate lists, never one score.
- **Gapping** flags adjacent clubs whose practice carries sit < 6 yd apart in any non-baseline
  batch pairing (Mini–5W, 5i–6i) as *Needs retest*. It shows the bag's playing carries
  beside it and never edits them.
- **No dispersion is drawn from averages.** The delivery picture uses measured path, face and
  launch direction per batch (right-handed, angles drawn ×3, labelled). No spin axis or strike
  location was recorded, so no ball-flight trace.
- **Fold layouts:** Caddie HQ had no Duo modes before v295 (no Half Fold/Book code existed to
  preserve). Practice Lab carries its own, built on CFP Study Lab's rules: mode in
  `caddiehq:duo-mode` (`auto`/`book`/`seated`/`off`, `?duo=` override), Viewport Segments when
  Safari reports them, otherwise a manual **📖 Book** / **✕ Single page** button on the big inner
  screen (both sides ≥ 600 px) that splits at the middle. Book = two fixed panes either side of a
  24 px gutter, each scrolling on its own, document locked (no drift, no abyss), clear of the nav
  rail or bottom bar. Top · bottom = the same two panes stacked. Never forced on the folded
  screen. Wide standard screens (≥1100 px) get a two-column dashboard with no hinge.
- **Adding an experiment:** add a JSON file in `data/practice-lab/`, list it in `EXPERIMENT_FILES`,
  the SW `ASSETS` and `tests/live-shell.cjs`. Shot rows, not averages; `sourceType:'shots'`.
- **An experiment is also a range day (v296).** v295 put the Nov 17 swings only in Practice Lab, so
  Days/Activity, Cumulative and Compare had no Nov 17 — Jack noticed. `scripts/import-nov17-sim.cjs`
  builds `range-20261117-feed.json`: one apply-once `bay` per batch (`bay-20261117-b1/b2/b3-v1`), same
  shots, `mishit` set by `CaddiePracticeLab.calc.classify` so both views agree (33/63 · 5/5 · 28/42).
  No `carry-update`. Every new experiment needs the same twin feed in the fetch list, SW and live-shell.
- Tests: `tests/practice-lab.cjs` (publish + UX workflows) and `tests/practice-lab-browser.cjs`
  (UX browser job: 320/390, Book, top/bottom, folded with Book saved, desktop, night, golf state
  byte-identical). `tests/swing-evolution.cjs` already failed on main c265283 before v295.
  Ships after v294 (Links sunlit canopies, PR #103), rebased onto main 2cb6c44.

## Current grouping (v293, November 14, 2026)

Jack's latest request supersedes the earlier cue split: **combine all today's stats
by club, but KEEP "club first" in Swing Thoughts for his process.** Do not interpret
this as proof that the cue had no effect, or remove his thought. The explicit request
overrides the default separate-thought grouping guidance for this session only.

| Club | Clean / captured | Carry yd | Best five yd | Carry SD yd |
|---|---:|---:|---:|---:|
| 5W | 6/11 | 192.3 | 193.1 | 4.5 |
| Old KING Forged 4i | 32/36 | 153.6 | 169.3 | 9.7 |
| Old KING Forged 6i | 8/10 | 142.3 | 148.7 | 10.2 |
| Old KING Forged 7i | 10/15 | 129.3 | 136.7 | 9.2 |

`scripts/import-nov14-sim.py` now appends `bay-20261114-combined-v2` to the same feed,
targeting the existing bay ID. It creates four full-day groups for session, history,
evolution and Compare, recalculating all metrics/best-five/sample SD from individual
retained rows. No averaging of block averages. Original file/row, cue-phase provenance,
all 72 raw rows and all 16 original exclusion decisions remain intact. Current metrics
are `combinedClubs` in the analysis JSON; `cohorts` retains the prior analysis for audit.
The append-only plan update keeps the thought but removes the performance-split language;
the bag-history correction uses the combined figures. Existing saved Compare cue picks
resolve to the combined club without duplicating it. Old KING Forged remains distinct
from KING TEC. No playing carries, bag membership, or unrelated sessions/plans change.

Validation covers exact source identities and flags, per-metric sample counts, combined
averages/best-five/SD, fresh and existing installs, cue retention and four-club mobile
review/Compare. Version and service-worker cache both v293.

## Initial import and bag update (v292; cue grouping superseded above)

**Final user corrections override the monitor labels and initial interpretation:** all six
recordings are TODAY, Nov 14 (TrackMan shows Nov 13; retain that as source metadata, cause
unconfirmed). ALL iron shots are the old Cobra KING Forged irons with **KBS 120 stiff**
shafts. No KING TEC irons were used. Exact old head generation, loft and shaft submodel
are unconfirmed. Upload order is not hit order.

| Recording ending | Actual club / cue phase | Kept / captured | Clean carry | Best five |
|---|---|---:|---:|---:|
| 05-30-41 | Old 4i BEFORE cue | 14/15 | 160.0 | 169.3 |
| 05-20-32 rows 1–21 | Old 4i AFTER club first | 18/21 | 148.7 | 156.6 |
| 05-31-15 | Old 6i BEFORE cue | 8/10 | 142.3 | 148.7 |
| 05-31-56 | Old 7i BEFORE cue | 5/7 | 122.5 | 122.5 |
| 05-24-02 | Old 7i AFTER club first | 5/8 | 136.1 | 136.1 |
| 05-20-32 rows 22–27 + 05-26-54 | 5W, two preserved blocks; cue timing unknown | 6/11 | 192.3 | 193.1 |

56 clean of 72; all 16 held rows remain in the source with explicit reasons. The apparent
late jump in the first “4 Iron” table is a different club, **5W**, not a 4i breakthrough.
The 4i/7i cue comparison uses the SAME old equipment: 4i lost carry and speed, while 7i
gained carry/height but moved farther left in path and more open to path. Keep before/after
blocks separate. Not a randomized experiment, proof of sequencing, or same-day comparison
against KING TEC. Historical KING TEC comparisons are contextual and explicitly use the
same current filter recalculated from their source rows; never overwrite historical flags.

**Current import rule, clarified by Jack Nov 14:** hold a full-swing shot if club speed/read
is absent OR apex <40 ft. Woods/hybrids additionally require **unrounded ball speed / club
speed >=1.40**. No blanket 1.40 cutoff for irons. **Superseded Nov 17 2026:** Jack locked iron lines —
4–6i 1.22, 7–9i 1.18, PW/wedges 1.10 (see *Practice Lab*); Nov 14 records keep their own rule. The existing two-thirds airborne-cluster top filter still applies.
Missing AoA or Smash Index alone does NOT mean missing club read when club speed exists.
Smash Index is a percent, not smash factor. Jack's explicit overrides win. Raw rows stay;
all averages, Swing evolution, club history and Compare use the retained cohort. Non-driver
sim shots are off the deck; teed shots only count for driver. The Nov 4/11 historical
rules below describe those imports, not a universal future iron-smash threshold.

`scripts/transcribe-nov14-sim.py` → `data/range-2026-11-14-sim.json` preserves every visible
row/column and source identity. `scripts/import-nov14-sim.py` → analysis JSON + append-only
`range-20261114-feed.json`. Header cross-checks are stored per column; row values win.
Both 7i percent-index discrepancies and the small old-7i displayed-total discrepancy
are documented rather than edited to fit. The feed applies once, loads last and is cached.
One bay holds all six clips, with authored before/after cards and folded interpretation,
source limitations and exclusion counts. Bracketed equipment qualifiers and explicit
before-cue / club-first evidence keys remain separate in day, cumulative, history and
Compare readers. The active KING TEC 4i/7i histories and carry offers receive no old-iron
data. Old-iron measured offers live on their exact bay cohorts; only 5W gets a Bag offer.

“Club first” means Jack's reported feel: get the club started down and through first.
It is saved in the existing Swing Thoughts plan, with observed results and a controlled
retest, not a claim that hips/hands/club moved in a measured order.

Bag: Jack says 5W comes back in place of the PING 3H **being returned**. The feed benches
3H using `benchClub` (saved carry 187 retained), marks return in progress, and restores 5W
through the new idempotent `club-start` entry and normal `startClub` helper. That preserves
device-local 5W identity and saved playing carry. No sleeve setting is inferred. KING TEC
5–PW and benched 4i are unchanged. Mini 201 and 4H 178 remain; measured offers never replace
playing carries without Jack's request. Return completion is not confirmed.

Validation: `tests/range-nov14-sim.cjs` covers transcription checks, all exclusions,
exact ratios, equipment/phase separation across readers, prior-record and playing-carry
preservation, saved 5W restoration and idempotence. `tests/range-nov14-browser.cjs` checks
real phone-width session/Compare/Swing Thoughts views. The publish workflow includes the
data test; live-shell parity includes the new feed, review CSS and range-reader module.

### Earlier bag updates (retained context)

The final apply-once feed, bag-20261024-feed.json, adds the screenshot-confirmed PING G440 3H (Regular, ALTA CB Blue 70 Graphite, right hand), retaining the existing 4H. New club-bench feed entries call the normal benchClub helper so Cobra Utility 2i saved carries remain recoverable and historical shots are untouched. The 3H adapter/degree setting is still unconfirmed; its carry was first measured Nov 4 (187, set live by Jack in v279 — see *November 4 hybrid range session*). Feed runs after prior bag/range feeds and is cached offline. Version 2 additionally removes the returned DS-ADAPT X 3-wood and Hi-Toe 58° by their exact owned-club IDs and removes their carry rows. Past shot/session records remain unchanged; neither returned club is on the bench and no replacement is automatically activated. Active bag count was then 12; the TaylorMade r7 Quad mini driver came back on Nov 4 2026 (v280), making 13.

## What it is

A **static, offline-first PWA** — no backend, no build step, no framework. Plain
HTML/CSS/vanilla JS. All of a user's data lives in the browser (`localStorage`).
Hosted on GitHub Pages; installs to the phone home screen via the service worker.

```
index.html            App shell + nav + service-worker registration
app.js                The whole app: seed data, state, all views, render logic
                      (incl. the live-round logger — see "Live rounds" below,
                       the Mental tab, see "The Mental tab", RELEASES, the
                       app's own changelog — see "Home ends with What's new",
                       and Findability — Numbers Index, Today search, Evidence,
                       provenance chips and meaning sheets)
styles.css            Preserved base layout and legacy component rules.
                      APPEND to this file. Never replace it. v116 shipped a 43-line
                      chip sheet in its place and Today rendered as unstyled HTML.
revamp.css            v200 design layer: pine/lime/off-white, system type, responsive
                      shell, all legacy components, desktop rail and dark mode.
explorer.js           Global read-only directory/search; existing actions open records.
lessons.js            Coaching lesson library (window.LESSONS)
courses-db.js         Course autocomplete database
round-takeaways.js    Shared scoring and club-data insight selection + compact visual cards
bay-takeaways.js      Full-day range insight selection, explanations, source links and practice tests
course-prep.js/.css   Shared course planner and live maps; lazy Google 3D views
hole-guide.js        Sourced illustrated hole renderer; offline, tee-to-green
course-prep-data.js   Generated lightweight directory; scorecards and coverage, no geometry
course-packs.js       Versioned downloads, offline cache, favorites and recent-course limits
links-game.js/.css    Caddie HQ Links host, Classic daily challenge and prior scores
links-v4/             Default full-screen game, shot planning, practice, career, local fonts and licenses
links-scene.js        Lazy Three.js renderer, camera, ray aiming; draws only, no scoring/state writes
vendor/              Local Three.js r186 bundle and MIT license (no runtime build/CDN)
assets/links/        Decorative tree texture, cached for offline play
data/course-prep/    Per-course packs, catalog order and original-coordinate OSM subsets
scripts/build-course-prep.cjs  Validates sources; generates directory, JSON packs and coverage report
course-prep-feed.json Apply-once course card, mapped location and refreshed standing prep
coach-feed.json       One-way "coach inbox" — see Data model below  ← updates land here
sw.js                 Service worker (offline cache of the shell)
manifest.webmanifest  PWA manifest;  icon.svg — app icon
PROPOSAL.md           The concept this build implements (historical)
design-options/       Pre-approval design candidates (historical snapshots — don't edit)
mockup/               Original pre-approval mockup (historical snapshot — don't edit)
```

There is **no bundler.** "Build" = the files as-is. The simulator and browser layout tests live in `tests/`.
Run `node tests/round-review.cjs` and `node tests/round-review-import.cjs`. Validate before
committing:

```
node --check app.js
node --check explorer.js
node --check links-game.js
python3 -c "import json; json.load(open('coach-feed.json'))"
```

To preview locally: `npx http-server .` then open the served URL (a plain
`file://` open mostly works too, but the service worker + `fetch` want a server).

**UPDATING THIS FILE IS PART OF THE CHANGE, NOT A FOLLOW-UP** (standing instruction,
Aug 30 2026). Jack should never have to ask. Same commit as the code, every time, and it is
an AUDIT rather than an append — every pass of it so far has turned up something wrong that
a blind append would have left: a section that had accreted across five edits into a dangling
half-sentence, a row order still describing the layout before a tile moved, a date written by
the UTC clock on the night that exact bug was fixed, and a paragraph still claiming Coach
chose its own card set after that moved to `areaCards()`. So before committing, re-read the
sections your change touches and fix what is now false — a stale line here is worse than a
missing one, because it reads as current. Record the standing rule and the reasoning, not a
diary of what you did; if you got it wrong first, say so, because the wrong version is what
the next person will otherwise try again. Bump `BUILD`, add a `RELEASES` block, and update
this file — three things, one commit.

**For a LAYOUT or ORDER change, drive it in a real browser before pushing** — `node --check`
proves the file parses and nothing else, and data tests do not verify layout, so a section that landed
in the wrong place or a row of chips that wraps off a 320px phone reaches Jack's phone
unless somebody looked. Serve the folder and drive it with Playwright against the Chromium
already on the machine; `app.js` is an IIFE, so its functions are NOT global — navigate by
clicking real elements (`#nav button[data-view=…]`, a `.labsel`, a `.seg`) rather than
calling `render()`. What is worth asserting, because each of these has actually been wrong:
the order of `#view h2`s, an element's `getBoundingClientRect()` against the viewport
(is it above the fold?), `scrollWidth > clientWidth` on a chip (does the label clip?),
`documentElement.scrollWidth > innerWidth` (does the page scroll sideways?), and a
`pageerror` listener for the whole run. **ASSERT AGAINST THE ELEMENT, NOT THE PAGE TEXT**
(learned Sep 12 2026): a check that hole 7 rendered as a par 3 tested
`innerText('#view').includes('PAR 3')` and passed while the run had never left the scorecard
screen — which lists every hole's par, so the string was on the page four times over. A
whole-page `includes()` is a search for *somewhere*, and almost every assertion worth making
is about *somewhere specific*. Read the header node, or assert on a value the rest of the
page cannot contain. **Check 320px as well as 390px** — that is the
narrowest phone and the width the form-control rule below was set at. This proves layout,
not correctness: a number can be confidently wrong in a page that renders perfectly.

## Current experience: Caddie HQ reimagined (v200, October 2 2026)

Jack authorized a full visual/navigation redesign, superseding earlier color, type and
layout restrictions. This does **not** relax any data/provenance rule below. All imported
data, golf state, lessons, takeaways, original source records and existing action aliases
remain intact. The remote rollback branch is `backup/caddie-hq-v199-2026-10-02` at
`e6b3f1c00cef2b7c097801ac325e3d4bf717ed43` (tree
`8934e202bfdb8d9fa61ede53428588ead65c04ee`). Restoring code never means clearing localStorage.

Five primary destinations, in navigation order: Overview (`home`), Rounds (`rounds`),
Progress (`game`), Bag (`bag`) and Coach (`coach`). v222 swaps Rounds and Bag at Jack’s
request; keep each icon and label with its existing route. Retain these internal route IDs and all legacy aliases because saved updates and
deep links use them. Activity is the day-by-day log; Progress & trends is the existing
cumulative analysis. Four labs open in one tap. Overview adds a sourced digest and recent
activity, followed by the **complete** original home content inside `.hq-legacy`.
The Overview header pairs Start/Resume a round with Explore courses (v246), using
`open-course-prep`, exactly like the Round prep teaser. It opens interactive course
prep on Hole guide (v248), not the Courses records segment mistakenly linked in v245.
Bag presents the roster first; each carry-bearing club has a full-history link using its
canonical club key and returns directly to My Bag (v219). Cumulative analysis history
continues to return to Bag at a glance. Latest rounds and start/resume/log actions lead the Rounds scorecards.
Lab routines belong to Progress; dated/course briefings belong to Rounds.

`window.CaddieHQ` exposes only `search` and `explore`, not mutable player state. Explorer
opens from the global search button or Cmd/Ctrl+K, supports keyboard navigation and uses
the original action/index. Numeric tokens, club names and ISO dates match deliberately;
explicit source records open `open-bay-source`, while Range day opens the whole day.
Concise search labels never alter source text. Meaningful zero and numeric precision
survive action attributes. The in-memory back trail restores prior view and scroll;
section choices remain in `caddiehq_section_folds_v1`, never in golf data. Hero headings
with `data-no-fold` are excluded from bulk disclosure controls. Practice/log shortcuts
reveal their target folds before scrolling. All new shell assets are service-worker cached.

Release gates: `tests/revamp-preservation.cjs` compares every source/archive byte and full
fresh/personalized state against the frozen v199 tree (requires that Git tree locally;
not a shallow-checkout CI test). `tests/revamp-browser.cjs` verifies 320–1920px navigation,
search, full day/source/round/history paths, live-round resumption, zero-valued practice
results, fold persistence, exact export/import/reload and real offline reload. Neither
test operates on the user's browser. Run the existing publish workflow suite as well.

## Course Prep (v240, October 8 2026)

The map toolbar replaces its Simple map shortcut with Hole plan; the guide offers the same action beside Full hole. It opens a viewport-centered, scrollable modal (explicit fixed inset and auto margins) for the explicitly selected course and physical hole, with existing standing advice, club override and personal note. Close/Escape returns focus without replacing the map/guide or changing state. Simple map remains the automatic offline/no-key fallback.

3D draws only the active shot/measurement path from the current tee or GPS origin. Do not add the original reference centerline underneath it: a custom tee otherwise produces a second crossing line. Optional carry/roll rings remain, and the original route geometry remains available to the simple map, guides, camera framing and landing calculation.

The club landing is an opening suggestion only. A valid target tap takes precedence immediately: one red pin at the tapped coordinate with distance to it and left to green. A compact reset-shot icon replaces the club overlay during manual-target mode in prep and live maps. It clears only the current target, stops foreground location/flyover, returns to the tee camera and restores the club preview; selected club, custom tee, notes and reviews remain intact. This manual-target mode survives redraws, map-style switches and camera reset; opening another hole/course, choosing a club or clearing the target restores the club preview. Saved targets remain intact on navigation.

Course Prep measures available viewport space above the bottom navigation, including safe areas, and fits the complete map or full guide plus its zoom/style controls within it. Compact mobile headers retain all controls. Height uses document position so scrolling does not resize the visual; window/visual viewport resizing recalculates it. Live dialogs retain their independent sizing.

Four 3D camera/shot-plan controls sit in two compact rows beside the hole title and above the map; mobile hole arrows stack to preserve space. Stop sits below the map beside Clear target. There is no duplicate Tee camera button: Reset view returns to the starting tee view. Live dialogs keep their existing control area.

**Fly hole is a scripted tour (v247, approved by Jack October 9 2026).** It replaces the v211/v223 flyover that hopped between every route point in 2.8-second legs at a fixed 200 m / 58°. Google's 3D camera only flies point to point — `flyCameraTo` is a parabolic start-to-end move with no waypoint or easing option; `flyCameraAround` orbits; `stopCameraAnimation()` halts in place (Maps JS 3D reference, checked October 9 2026) — so smoothness comes from FEW, LONG legs plus holds, not from more points. `flyoverScript()` builds the tour from data the map already uses: a 2.5 s move to a low camera behind the saved/reference tee looking at the first stop (150 m, 66°), a hold, then legs to the **landing** (the club preview's landing, or the saved target when there is no preview — a manual target, GPS measuring or no measured club), any interior route vertex beyond it where the hole really bends (>12°, more than 40 yd from the green), and the **green** (200 m, 52°). Each leg faces its next stop and lasts 3.5–6 s by distance. At the green, `flyCameraAround` (36 s, `repeatCount:1`) is stopped after 9 s (13.5 s on a par 3), a partial sweep. Par 3s never get a landing stop. The sweep is optional decoration: an SDK that refuses it simply ends the tour at the green.

Captions (`#cp-fly-caption`) show only what the app already states — the scorecard line, the existing club-preview text (club · carry · left, the same arithmetic as the on-map summary) or the saved target's yardages, and the standing plan's own Plan / Leaves / Green / Avoid rows and the user's club call. **Never put new advice in a caption**; a blank row is omitted. The caption sits at the TOP of the canvas so Google's attribution along the bottom stays visible, ignores pointer events, and the club overlay hides (`.cp-flying`) while the tour runs. Any `pointerdown` or `wheel` on the map (capture phase on the Map3DElement, so the SDK's own handlers cannot swallow it) or the Stop button ends the tour; the touch that stops it suppresses `gmp-click` for 800 ms so stopping never drops a target pin. A tour never writes golf state. Legs advance on `gmp-animationend` with a duration + 1.2 s timer fallback; an end event in a leg's first 60% belongs to the previous move and is ignored. `flyWaiters` let Stop release a pending hold or flight at once. Reduced motion uses instant cuts, keeps the holds so captions can be read, and skips the sweep. A natural finish leaves the green caption up for 5 s; a 75 s cap still calls `stopFlyover()`. The same tour runs in live-round popups.

`tests/course-prep-flyover-browser.cjs` drives the real UI with the mocked SDK (the test adds a logging `flyCameraAround` to the mocked scene and fails on any camera call made before a stop completes): camera order, headings and ranges, caption copy, Google end-event advance, the stopped sweep, touch and Stop cancellation without a stray pin, reduced motion on a par 3, caption fit at 320/390/1440, and the full tour in the live popup for all 72 mapped holes on all four courses (timers compressed in-page), with golf state unchanged. It certifies the script, not how Google's real easing looks: the leg timings and camera heights are first guesses awaiting Jack's look on his phone, and tuning them is expected.

**Camera moves after Google SDK 3.66.8 (v248, October 12 2026).** Jack's phone showed *Camera animation unavailable* and a camera sitting in the treetops. The real SDK (3.66.8b, loaded without a key in a desktop browser) still ACCEPTS our endCamera — RELATIVE_TO_GROUND + altitude 0 passes validation, CLAMP_TO_GROUND is still rejected — so the rejection happens past validation, in the renderer, and **the exact cause was not reproduced**: no keyed device was available. What was established from the shipped SDK code: `flyCameraTo` is async and only awaits the 3D scene's readiness when `durationMillis > 0`, and the app sent 0 ms for the opening tee frame on a just-created map. So `moveGoogleCamera()` now sends at least 1 ms, the first framing waits up to 3 s for `gmp-steadychange` (a camera action the player starts meanwhile wins), a rejection is retried once after 700 ms, a flight that never settles stops blocking the queue after its duration + 4 s, and the final failure logs and TOASTS Google's own message (first 80 chars) — so the next report carries the reason instead of a guess. Treat 1 ms as an inference from minified code, not documented behaviour.

**v249 — the same root cause in four more places (bug-echo sweep, October 12 2026).** 3.66.8's camera calls return promises that settle only when the MOTION ends (and reject when interrupted), while the app was written for calls that return at once. So: (1) `stopFlyover()` queued its stop behind the running flight, so Stop and a touch waited out the whole leg — now `haltCamera()` calls `stopCameraAnimation()` immediately and queues on that stop, so a new flight still cannot start before it completes; (2) the green sweep `await`ed `flyCameraAround` to its end before the ~9 s stop timer even started — now it is started, a 250 ms race catches an outright refusal, and it returns; (3) the sweep's own stop uses `haltCamera()`; (4) the fallback framing and (5) the constructor no longer park a TILTED camera at absolute altitude 0, which on an inland course sat it in the treetops (Jack's screenshot): both use `safeOverhead()` — tilt 0, 900 m, directly above the point, so an unknown ground height cannot shift the view sideways. The fallback still reuses a real observed altitude (> 0) when the scene has one. Verified only against a mock that settles at the end of motion and rejects on stop (`tests/course-prep-camera-settle-browser.cjs`) (Stop latency 1,293 ms on v248 vs 29 ms on v249 mid-leg; sweep never stopped within 14 s on v248, stopped at ~9.3 s on v249); `tests/course-prep-browser.cjs`'s mock still returns at once, so the standing suites cannot see this class of bug. 900 m is a margin chosen for the four catalog courses, all near sea level; a mountain course would need it revisited.

Interactive maps distinguish the blue T tee icon (blue location dot when using GPS), green flag, and red target/club landing pin. Google 3D uses static SVG templates without importing the optional marker library; Simple map uses the same tee/flag artwork. Marker identities remain stable and geographic positions are unchanged.

Rounds leads with **Explore courses**. Generic entry opens the nearest supported course using the same saved `S.here` location as Live Round. The picker sorts by straight-line distance and labels miles. Explicit course links keep their intended course; hole navigation and redraws never auto-select another course. Use my location refreshes the shared fix on a deliberate tap; a late callback must not interrupt navigation. No location means stable catalog order. Reset view beside the map-style controls returns 3D to its starting tee camera and Simple map to the focused hole without clearing targets or notes. Browser double-tap zoom is disabled with `touch-action:manipulation`, retaining pinch zoom and scrolling. The picker contains 19 catalog courses and 369 physical scorecard holes.
Metedeconk, Beekman and Granite Links each have 27 physical holes with explicit nine selectors and ordered routings; the others have 18.
There are 367 guides and 356 enabled measuring maps.
Metedeconk 19–27 have official illustrations but no verified measuring route.
Lakeside 2 and 6 have neither guide nor map while route/card discrepancies are checked. Individual standing plans and
Explorer link directly to their course. Every supported live hole opens its own map
in a popup over the scorecard. `courseprep` maps back to Rounds in navigation.
Standing research is integrated through the read-only `standingPlan` callback: course focus, rules and routine expand in the workspace; the current physical hole shows its play, leaves, green, avoid, note and reasons. The full-hole plan combines standing advice with personal map notes and club overrides; live map popups show the current standing hole too. Exact course names win, with declared aliases as fallback. User club calls use the standing briefing’s course key so changes agree across maps, briefings and live prep. Opening maps does not copy or mutate research or golf state.

`course-prep.js` receives narrow course-ID callbacks from `initCoursePrep()`; it must
never replace the full player state. Course `storageKey` retains the legacy
`S.coursePrep.poundRidge` unchanged; new records are `S.coursePrep.wianno` and
`S.coursePrep['sterling-farms']` and `S.coursePrep.metedeconk`. Each holds its own selected tee and distance source,
per-tee/per-hole notes, reviewed flags, tee/target positions and rollout assumptions.
Simply opening/switching maps must never write player state. Course changes invalidate
pending image/map/camera callbacks, clear overlays before map detach, stop and discard
GPS, reset the framing and start at hole 1. Bounds come from the selected course pack;
never accept a location or saved target from a different course. Google credentials
remain one shared device setting. Retry state includes course ID; legacy resume records
without it still refer to Pound Ridge, and a live popup resumes only for the matching
live course AND hole. Existing `S.planCalls` remains the authority for club choices,
shared with the regular briefing and live-round prep. Club choices are per course/hole;
notes and map positions are per tee/hole. All are included in normal golf backups.
The live-hole header offers **Hole guide** when the hole has official artwork or
a usable route for a Caddie HQ illustration, plus **Interactive map** only for a
verified mapped hole. `openGuide(courseId,n)` and
`openLiveMap(courseId,n)` open native modal dialogs over the round; Close,
Escape and the backdrop return focus to the button without changing the live hole,
score or notes. Navigation closes the dialog. Image failure shows a connection hint
and official source link. The guide never loads Google or writes player state.
The map reuses the planner's renderer, targets, yardages, optional foreground GPS,
camera controls and Google setup. It opens in 3D (Simple map without a key/offline).
Guide/map switching stays in the popup for the current live hole. No all-hole selector
or planner jump appears there. Changing map style rerenders only the popup, never
the scorecard underneath. Closing it also stops location tracking and flyovers.
Retry/reconnecting preserves the live popup only if the saved live course/hole still
matches; otherwise it returns to prep. Popup open/close and style changes never write
golf state. Explicit target/tee edits use the existing per-tee/per-hole prep record.

Saved playing carries remain the default. The optional range source reads the latest
available struck-shot batch from `swingEvolutionRows()`, showing date, sample and setup;
it never writes those measurements into the Bag. Unset clubs remain visible. Carry
rings express distance, not shot dispersion; manually entered rollout is a scenario,
not a forecast of fairway conditions. With a saved target, the planner ranks up to
three current carry-ladder clubs by absolute carry-distance difference. The approach
comparison uses target-to-mapped-green distance and the same selected source. These
are arithmetic comparisons, explicitly not hazard-aware or safety recommendations;
unset carries are omitted from comparisons but stay visible in the bag choices.
Choosing a comparison only changes the existing tee-club plan call. Save review & next
marks that tee/hole reviewed and advances to the next unreviewed hole, wrapping once.
Never infer green contours, today's pins,
forced carries or safe landing zones from incomplete map geometry.

Pound Ridge’s scorecard image is printed **01/24**, read October 8, 2026. Seven tee
yardage rows are available; Pine's men's rating is absent and must remain unset.
The new apply-once layout corrects older third-party ratings without rewriting rounds.
The new standing briefing preserves the prior researched material in labelled archive
sections; older feed records remain byte-for-byte intact. `fetchFeed()` loads
`course-prep-feed.json` last. OpenStreetMap's reference tee is unspecified: choosing a
scorecard tee changes yardage, not the start of the route. Users can set their actual
tee. Source geometry, IDs, ODbL attribution and licensing live in `data/course-prep/`.
Official hole illustrations load from the club and are not added to the app's offline
cache or rehosted. Prep and live-round dialogs share the same image loader. Keep each
image hidden until its load event and full decode complete, with a loading indicator
in the reserved frame. A streamed JPEG already has natural dimensions after only its
first rows arrive: v215 displayed those rows and could stay as a top strip on a stalled
download (reproduced with the club's JPEG). naturalWidth alone is not readiness.
After an error or 12-second timeout, retry once with a fresh URL; then show Retry image
and retain the guide/map navigation. Manual retry also uses a fresh URL. Clean up
timers/handlers on hole/view changes, navigation and popup close; late image callbacks
must never replace a newer hole. Do not alter the illustration's aspect ratio. Zoomed portions must remain scroll-reachable;
Full hole must show its complete tee-to-green extent. Validate delayed/chunked downloads, timeout/error recovery, rapid hole
switches, and the full image in prep and live dialogs at 320/390 widths.
**v276 (Jack, Nov 4 2026): five played-list packs add Princeton Country Club, Makefield Highlands, Mountain View (NJ), Northampton Valley and Westover.** Northampton and Westover have all 36 numbered source routes and inherit the shared guide, interactive map and live-hole links. Princeton, Makefield and Mountain View have exact sourced scorecards and 18-hole live setup, but all 54 holes are `mapReady=false`: show “Map under review,” never a synthetic guide or interactive-map button. All five packs are on-demand nonfavorites; do not add them to shell-cache assets. `tests/course-expansion-4.cjs` and `tests/course-expansion-4-browser.cjs` cover totals, partial coverage, downloads and the 9→10 live boundary.
**v275 (Jack, Nov 3 2026): the initial view is Hole guide ONLY where the club publishes its own illustration (`h.guide` — Pound Ridge, Metedeconk); a mapped hole without club art opens on Interactive map**, because a Caddie HQ drawing is only as good as its OSM (Lakeside maps 2 fairways for 18 holes). `mapFirst()` reads the directory's `mappedGuide` flag, since the pack may not be hydrated yet. The guide tab stays first in order and one tap away; hole changes still keep the chosen mode. `tests/course-prep-map-first-browser.cjs` covers it. Earlier rule, now narrowed: **Hole guide is the first tab and the initial view again (v248, Jack, October 12 2026)**, reversing v243/v244: Interactive map is the second tab, in prep and in live popups, and opens 3D with a key online or Simple map without one. A hole with no guide still opens its map. Within that tab, official illustrations retain priority online where present; downloaded mapped guides take priority offline. A compact
Club illustration / Caddie HQ guide switch makes both available. Wianno's mapped
holes and Sterling hole 12 use the generated guide when Hole guide is selected. The same renderer is used
in prep and the live dialog. `hole-guide.js` projects the source coordinates from
tee (bottom) to green (top), expands cross-hole width for legibility (explicitly
not to scale; never used for distance measurements), draws real fairway/green/bunker/water/tee outlines,
and adds mowing/grass texture and canopy styling within mapped woodland only.
Tree glyphs and shading are decorative, not precise tree positions, elevation or
putting contours. Never manufacture playable outlines to fill missing data. The
art explicitly identifies incomplete hazard coverage and OSM attribution; it is not
an official club illustration or a distance-measuring surface. It needs no key or
network. Future mapped course packs receive the renderer automatically. Do not use
an AI-generated imaginary course layout as a real guide. The user-approved mockup
was a design direction; shipped playable shapes must come from source geometry.
`hasGuide` is shared by prep and live; image-only holes must remain accessible when
`mapReady:false`. A failed external image can offer the generated guide when available.
v226 restores Full hole (100%) as the default for every newly opened guide in prep
and live dialogs. The v225 140% default was rejected because it disrupted the working
guides. Keep zoom optional (100–240%) in a compact single row above the illustration; Full hole restores all
image edges. Use actual scrollable dimensions, not clipped transforms, and preserve
the original aspect ratio. Zoom/scroll must never write golf state or reload images.
At 100%, both kinds of guide fit fully; SVG masks/filters use an explicit user-space
frame so near-vertical holes do not collapse into a narrow strip.

Par 4/5 interactive maps derive a tee-shot preview without saving state: explicit club
choice first, a matching undated course-plan recommendation second, otherwise the
longest available carry at/below a saved target or 30 yards short of the mapped green
(shortest measured club if none fit). This is a distance-only starting suggestion,
not a hazard/dispersion/conditions optimizer. Unset saved club carries remain unset.
Carry landing uses a straight shot aimed at the saved target or the first intersection
of a carry-radius circle with the mapped route, never cumulative dogleg length.
Show a compact single-row club/carry selector, carry circle and separate projected marker on opening. Keep recommendation source and yards-left details below the map; do not restore the large overlaid card. Retain saved targets in state, but hide their pin and aim line while the tee preview is active: exactly one fairway pin shows the club landing. The on-map summary starts with that landing. A new target tap ends the preview and replaces the landing marker/summary with the exact tapped target and both yardages. Par 3s and holes without verified geometry have no
automatic tee preview. Active GPS measurement pauses it, preserving current-position
yardages. The starting/Reset 3D camera frames the tee and projected landing; Whole hole
still shows the full route. Club changes update overlays without resetting the camera.
Opening, navigation and suggestions never write `S.planCalls` or course notes/targets.

The prep workspace is guide-first: a compact app header and course picker, then the hole heading,
previous/next buttons and guide/map surface. Hole browsing and review progress sit
below the map. Course/tee settings, shot planning and notes follow on phones and sit
beside the map on desktop. Downloads, the full-round plan, Google setup and sources
are secondary sections; downloads start collapsed. Do not reintroduce a tall hero,
download card, tee settings or full hole grid above the map. Measurement-origin
controls and guide styles follow the visual; compact guide zoom controls precede it. `body.cpfocus`
compacts only the Course Prep shell; keep its back, search and theme controls. Verify the actual artwork
and map surface appear in the first phone viewport at 320 and 390 pixels.

Changing holes retains the selected guide or interactive map mode (including 3D or
Simple map), whether using arrows, hole/nine buttons or the full-round plan. Hole/nine
jumps return the map to view. A newly opened course still starts with its guide.
A hole without verified map geometry keeps the selected map tab and explains the
coverage gap; never substitute another hole or invent geometry. View changes never
write golf state. `tests/course-prep-layout-browser.cjs` exercises above-the-fold
placement, retained views, physical-nine boundaries and unchanged state.
Inside Interactive map, 3D is the only imagery mode (v224); Simple map remains the
offline alternative. Overhead UI, map library loading and 2D overlay code are removed.
Legacy satellite resume values normalize to 3D; do not discard the resumed course/hole. Within
prep, retain the last chosen map style in memory across guide/hole navigation. Opening
a live map popup starts in 3D. No key defaults map entry to Simple map; explicit imagery buttons still
explain connection setup. Going offline while viewing imagery selects Simple map without
changing tee, target, location or plan data; returning online never auto-loads Google.
Google reconnect alone restores the requested map view so Retry still retries Maps.
If the illustration cannot load, its fallback offers the offline course map.
The focused map rotates the actual coordinates to put the active measuring reference
(tee or live location) below the green. Its inverse transform handles taps; the course overview remains north-up.
Focused mode draws only that hole’s route, sourced polygons and 100-yard arcs from
the active reference. Do not invent fairway/hazard outlines where the OSM data is missing. Target
comparisons are shown only after a landing point is set; a green fallback must never
pretend a target has been chosen or show a misleading zero-yard approach.

**Use my location** starts a foreground `watchPosition` only after an explicit tap.
The location, accuracy and timestamp stay in memory; no GPS coordinate or trail is
written to golf state, backups or browser storage. The saved/manual tee remains intact.
The common `origin()` supplies all distance readouts, target labels, carry rings and
club comparisons, with **Measuring from** showing My location / Your tee / Reference tee.
GPS fixes must be inside the existing course bounds, at most 25 meters estimated
accuracy and less than 45 seconds old. Poor/stale readings, timeout, denial and off-course
positions explicitly return to the tee with a status message. A fresh acquisition has
15 seconds to arrive; normal sensor options request high accuracy, no cached fix and a
12-second timeout. The accuracy estimate is displayed in yards, not a guarantee of a
laser measurement. Location requests are only useful on-course; never use a home fix
for a course yardage. **Use tee** and **Set tee** stop location. Navigation away,
pagehide and backgrounding also stop/clear it; foregrounding requires another tap.
`unmount(view === 'courseprep')` preserves one watch across internal redraws and hole
changes while releasing it on other navigation. Epoch guards ignore late callbacks.
Location updates preserve Google camera position and never change the saved tee.

Google Maps loads only when 3D is selected with a key configured and the browser is online.
Enable Maps JavaScript API + billing and restrict the browser key to that API and
`https://mcdermottj639.github.io/*`. Setup stores it separately in
`caddiehq_google_maps_key_v1`, outside golf backups; deployments can alternatively
provide `window.CADDIE_GOOGLE_MAPS_KEY`. Do not commit an unrestricted key. Map objects
are reused, asynchronous loads have navigation guards, and leaving a hole cancels
its flyover (see *Fly hole is a scripted tour* above). 3D owns a maximum of three reusable Marker3DElements (measuring origin,
green, and either the saved target or projected carry landing); update their positions/labels for the current hole rather
than create a new set on every GPS/target update. Keep a separate registry of route/ring
lines. Clear owned overlays before detaching the map on redraw, view/hole navigation,
error or dialog close, while Google's renderer can still unregister them. Clearing a
target also clears/removes its pin. Never delete arbitrary SDK children. Browser checks
must verify current-hole coordinates/labels, bounded marker count and removal before
map detach in both prep and live dialogs. The real Google SDK 3.66.7 accepts marker
reuse and position/label clearing with null; it rejects an empty-string label. Keep
that contract in the browser mock. API validation without a key does not certify
licensed imagery on the phone. The selected target has a distance-to-target / distance-left-to-green label
in both interactive map modes. Before a target is chosen, the mapped green shows its
distance from the active reference. 3D uses only the existing Marker3DElement label,
with no custom PinElement dependency. Overhead/Satellite was removed in v224.
3D uses greedy gesture handling for one-finger panning; pinch zoom remains
available. The caption explains that swiping outside the map scrolls the page, and
**Shot plan ↓** scrolls to club choices without changing map, target or location state.
The controls also retain the numeric distances; carry rings can be hidden. Whole hole and
Green close-up explicitly reframe existing map objects. Normal club changes retain
the camera; first arrival on a different hole frames it. 3D uses terrain-clamped camera
positions and basic Marker3DElements with short labels. v207 made custom PinElements
a startup dependency; Jack then reported 3D failing after it had worked. v208 removes
that optional dependency and scopes initialization/drawing failures to the active view.
The exact iPhone exception was not available: do not claim a proven device-specific cause.
Non-auth failures show a fixed loading-stage description, never raw errors or credentials;
known authorization failures retain their specific Google error advice. No Google
imagery or derived geometry is cached; the service worker now
intercepts only same-origin requests. Offline routes and notes remain usable with no key.

After an authorization rejection, merely clearing the planner's error does not retry
Google: the loaded SDK retains its failed session. **Reload & retry** (and reconnecting
the same rejected key) reloads the page and restores the hole/view using a consumed-once
`sessionStorage` value; it does not reset the user's golf data or saved key. Auth failure
invalidates pending map loads so they cannot replace the error with a stale blank map.
The existing browser suite verifies actual navigation and a new Google loader request
for both Retry and reconnecting the same rejected key. The initial rejection's cause
cannot be inferred from the generic auth callback; check the actual Cloud configuration
or Google's console error before asserting a specific cause. The lazy Maps loader
observes only documented Maps API error messages on console.error/warn, preserves
the original log behavior, and retains/displays only the error-code token in memory
(no URL, raw message or key). Known codes map to specific setup instructions; the
generic callback remains a fallback. Global authorization failures persist across
map modes and override later 3D initialization errors until a real page reload. Caddie HQ uses the Websites
restriction even when installed on an iPhone home screen.

**Course expansion (v250):** The first batch is live at release commit
`4969322e51f11188a410e99dbb228693a0ab1d08` (publication and Pages jobs succeeded;
public app/directory/pack bytes matched the tested checkout on October 14).
 `onboarding-queue.json` is the durable played-course queue.
Run `node scripts/reconcile-course-queue.cjs` after catalog/feed changes; it reconstructs
seed plus ordered course-add/remove feeds, never the autocomplete database. Preserve
bucket exclusions, explicit removals, simulator separation, exact course/nine identities,
evidence, source gaps and completion commits. Bonita Bay's umbrella entry is grouped
with Bay Island for onboarding only; historical records are untouched. Springfield's
stored PA location is unverified; Shadow Wood's physical course is unresolved.
Five courses per run is a cap. Repairs do not count as new courses. Review capacity
after two successful batches; do not increase the cap without Jack's instruction.

**Course expansion (v251):** The October 21 batch adds Hudson Hills, Beekman, Bally's
Golf Links at Ferry Point, Saxon Woods and Van Cortlandt as on-demand nonfavorites:
99 new physical holes, 99 guides and 97 maps. Beekman is a 27-hole facility with exact
Highland/Valley/Taconic nines, source refs 1–9 on each nine and all six ordered 18-hole
routings. Physical IDs are Highland 1–9, Valley 10–18 and Taconic 19–27; never infer
Jack's historical pairing from the saved name. Highland 4 and Valley 4 have official
scorecard art but no source route, so they stay map-unavailable. The official Beekman
Blue row is omitted because its Valley hole values disagree with the printed combination
summary; White and Gold reconcile.

Ferry Point's canonical identity is now Bally's, while exact Trump aliases and storage
key `trump_links_at_ferry_point` preserve old joins. Hudson OSM hole 18 has an erroneous
raw par 6 tag; two published scorecards say par 4 and the exact numbered route ends in
its green. `routeTagCorrections` validates the original tag, source URL, date and note
without changing raw OSM. `sourceRef` plus `sourceNine` validates 27-hole routes with
repeated 1–9 refs. Four enabled routes with absent/non-containing green polygons carry
explicit `mapVerification`; do not generalize that exception without card, route and
course-placement evidence. `batch-2026-10-21.json` holds source hashes and arithmetic.
The cap remains five after the second batch: retrieval parallelizes, but identity and
map review are still judgment-bound.

**Course expansion (v266):** The October 28 batch adds Granite Links, Bass River,
The Golf Club at Basin Harbor, Vermont National and Fox Hollow (Branchburg, NJ) as
on-demand nonfavorites: 99 new physical holes, 99 guides and 99 interactive maps.
Granite is one 27-hole facility with Granite, Quincy and Milton nines. Physical IDs
1–9, 10–18 and 19–27 distinguish them; `sourceRef` remains 1–9 on each nine and
`sourceNineTag:"golf:links"` validates the original OSM physical-nine tag. All six
ordered combinations are available, with Jack's saved Granite/Quincy routing first.
Do not collapse or rewrite the historical Granite Links round.

Bass River uses the official 2026 card and detailed course tour. The page's introductory
hole-9 sentence conflicts with its own detailed tour/card; hole 9 remains the card's
355-yard par 4 and hole 15 is the 169-yard par 3. Six raw OSM par tags are preserved
under explicit `routeTagCorrections`. The Red row is omitted because its hole values
do not reconcile to its printed total. Basin Harbor uses one internally consistent
published card because the new official site has identity/course details but no card;
other public editions conflict and are not mixed. Vermont National omits Gold/Blue
because displayed holes total 6,342 while the official page prints 6,292. Fox Hollow
uses the club's posted image but omits rating/slope because the current USGA lengths
conflict materially with that image. `batch-2026-10-28.json` records source hashes,
tee arithmetic and the 99/99 route-to-green review.

Islands End and New York Country Club remain `source-gap` queue entries after a bounded
pass: neither exposes reusable original hole routes, and New York Country Club also has
unreconciled scorecard/USGA lengths. Do not substitute proprietary flyovers or town pins.
The queue now has 19 supported saved entries (16 fully mapped), 29 remaining unique
entries and one onboarding-only Bonita Bay duplicate. After three successful five-course
batches, the cap remains five: the latest run reached full coverage, but scorecard edition,
licensing and physical-route review remain judgment-bound.

The October 14 batch adds 88 guides/maps from original OSM coordinates. Lakeside 2/6
are withheld because route lengths differ from included official tees by over 100 yards.
A numbered OSM route missing `par` must carry per-hole `parSource` equal to the card URL,
a dated course verification and `mapVerification`; never add fabricated tags to raw OSM.
Contradictory existing par tags still fail. Include only tee sets compatible with the
shared per-hole par/handicap model. Source conflicts and omitted tees are in each card
note and the queue. Richter's per-hole GolfTraxx yardages reconcile to official totals,
but conflicting official ratings stay null. New courses are on-demand nonfavorites,
never shell-cache assets. `tests/course-expansion.cjs` checks source endpoints, distinct
Red/Black routing, withheld holes, queue exclusions and provenance rejection. The focused
browser test checks mobile prep, offline packs and live-hole 9/10 linking using the
existing renderer. It does not certify live Google imagery.

**v289 course expansion (November 11, 2026):** Quail Brook, Middletown Country Club,
Broad Run, Old Corkscrew and Quail Village are on-demand nonfavorite packs. The first
four have 18 verified numbered routes apiece. Quail Village has 13; holes 14–18 stay
`mapReady:false` because two remaining in-boundary routes are unnumbered and no safe
assignment exists. Keep Quail Village distinct from adjacent Quail Creek Country Club.
Its OSM hole 7 par-3 tag is preserved and corrected through `routeTagCorrections` against
the published par-4 card. Old Corkscrew is a historical layout: its official site says
daily operations concluded while the property transitions to Pandion Club. Never present
that pack as a currently playable course. `tests/course-expansion-5.cjs` protects the 90
scorecard holes, 85 maps/guides, original route IDs, map gaps and on-demand behavior.

**Adding courses:** author a `data/course-prep/<id>.json` pack and its corresponding
`<id>-osm.json` source subset, then add its slug to `catalog.json`. Run
`node scripts/build-course-prep.cjs`; CI runs `--check` to reject stale generated data.
The generator validates unique IDs/names/storage keys, 9/18-hole packs or a 27-hole
facility with explicit physical nines and ordered 9/18-hole live routings,
ordered hole numbers, tee totals, pars, stroke indexes, coordinates inside course bounds,
and original OSM ways/par/ref matches. Metedeconk's club-linked SkyFox tour supplies
all 27 illustrations, pars and four tee yardage rows; their 18-hole combinations
reconcile to the tour's published Founders/Pines/Tournament totals. Stroke indexes
and ratings for mixed nines are not inferred. First/second-nine OSM routes retain
original coordinates; the third nine has official images but no checked route.
Missing-route holes have an empty path and `mapReady:false`, and must never reach
GPS, distance or Google drawing code. Live setup exposes explicit nine order when
Metedeconk is selected. Store `routingId`/`routingLabel` in the draft and round, keep
physical hole numbers in the hole array, and preserve play order. Historical layouts
only prefill a new routed round if its routing ID matches. No existing rounds are
renumbered or migrated. Course-note/club joins continue to use physical hole IDs.
A source route can be held with `mapReady:false` plus `mapNote`. Retain the source
coordinates for the audit, omit it from map overview and live-map buttons, and show
Map under review in prep with no GPS, pins or mapped yardages. Wianno hole 2 is enabled after player confirmation on October 8, 2026:
its endpoint already lies in polygon 989266485 south of West Bay Road, which OSM
incorrectly tags as a tee. `featureCorrections` records the confirmed tee-to-green
classification correction; the generator validates the source tag and provenance,
then changes only the generated feature kind. Preserve all original coordinates.
Sterling hole 3 initially appeared to lack a green because the first query rectangle
cut it off; the final source query includes the whole course. Source import completeness
and endpoint checks are separate from preserving the raw coordinate values.
Current additional packs use one published Blue tee card each: Wianno 6,086 yards
(18Birdies, consistent with the existing standing plan/card) and Sterling Farms 6,158
(Grassy). Their UI and source notes explicitly label third-party transcription and
leave unverified ratings/slope unset. They are not claimed to be freshly verified club
cards. The official Sterling tour supplies images, not those tee yardages. Further
tee sets require individually sourced rows, not geometry-derived scorecard yardages.
`publishedCard()` uses the catalog only below existing feed corrections and base cards;
Jack’s actual historical layouts still win in live setup. No existing round is rewritten.
An onboarded course without a standing briefing can still expose saved calls/notes via
an ephemeral empty briefing with its canonical name. Exact declared aliases enable live
map matching; never fuzzy-match one layout to another. Guide images are loaded from the
club’s host with the existing full-decode/retry path, never copied into the repository.
**Course downloads (v221):** Do not add course geometry or source subsets to the shell
service-worker assets. The generator emits a small `course-prep-data.js` directory,
`data/course-prep/packs/<id>.json`, and `data/course-prep/coverage.json`. The directory
retains scorecards/aliases/routings for synchronous live setup and search; paths and
feature polygons load only when a course is opened. SHA-256 versions are generated
from the exact pack bytes. Schema version 1, stable course/storage keys and explicit
`<course-id>:<physical-hole-number>` IDs protect joins; never renumber physical holes
or repurpose IDs. Existing saved keys and physical numbers remain unchanged.

`course-packs.js` owns Cache Storage `caddiehq-course-packs-v1`, separate from the
versioned shell cache and `caddiehq_v1` golf data. Download preferences use only
`caddiehq_course_downloads_v1`. Pound Ridge, Wianno, Sterling Farms and Metedeconk
are default favorites; explicit user overrides persist. Startup/reconnection fetches
favorite packs sequentially without hydrating their geometry into startup memory.
Other courses load on demand. Keep all favorites plus the five most recent nonfavorites
up to 30 MiB; trim only disposable packs, never local golf state. Explicit Download
for offline pins a course. Explicit removal unpins it and removes only its cached pack.
A currently open course may remain in memory until reload.

Validate successful HTTP, SHA-256, schema, course/storage identity, physical holes
and route shape before a single cache.put replaces a previous pack. Failed updates
fall back to the verified previous copy; a cache quota failure still permits online
use but must not report available offline. Concurrent requests share one download.
Downloaded updates do not change an already displayed route mid-round; reload uses
the new copy. Availability reads the actual cache, including after returning to the
app; stored preference alone is never evidence that the browser retained a pack.
Async prep/dialog loading must be guarded against navigation and closed popups.
Missing downloads replace only the map surface; scorecards, club choices and saved
notes remain available and editable from directory metadata while offline.

The service worker preserves the pack cache across shell upgrades and bypasses pack
requests so it cannot cache unverified responses or duplicate evicted packs. Never
clear caches belonging to another application on the same origin. Offline guides
prefer Caddie HQ geometry where available; Google imagery and official external art
are not downloaded. Metedeconk 19–27 still lack mapped guides/simple maps offline.
Browser eviction can remove offline downloads; the UI checks status and offers retry.

For a batch, author several source packs, run the generator once, and inspect the
coverage report for missing maps and explained exceptions. Commit the directory,
packs and report together. Do not expand the default favorites set when onboarding
new courses. Run `tests/course-packs.cjs` for failed updates, quota/eviction, favorites,
LRU and golf-state isolation; `tests/course-packs-browser.cjs` covers lazy geometry,
real offline reload, mobile layouts, live maps, missing packs/retry and retained notes.

`tests/course-prep.cjs` checks scorecard arithmetic, source geometry, geometry math,
feed idempotence and preservation of golf state and personal calls. The real-browser
`tests/course-guides-browser.cjs` checks source-based art at 320/390/1440 widths,
all 27 Metedeconk images, every ordered nine combination, physical-hole live popups,
offline artwork and unchanged records. External club images use fixtures in automated
checks; fixture checks do not certify the club CDN.
`tests/course-prep-browser.cjs` exercises 320/390/1440 layouts, editing, persistence,
range-source isolation, backup round trips and offline use. **It and three suites built on
it — `course-prep-layout-browser`, `course-packs-browser`, `course-guides-browser` — stop at
their opening step on v246, checked October 9 2026 before the v247 change:** `prep()` still
clicks the Simple map toolbar button v240 removed, and the others still expect the
pre-v244 guide-first entry. They were not repaired in v247 or v248, so none of them currently
certifies anything (v248 restores guide-first entry, which may un-break the second cause but
was not checked; the removed Simple map button still breaks `prep()`);
`course-prep-nearby-browser` and `course-prep-flyover-browser` pass on v248 — the flyover
suite now taps the Interactive map tab first, and accepts 1 ms reduced-motion cuts.
Repair the shared helpers before trusting a pass from any of the four. Google adapter checks use
a mock API. Jack confirmed real Satellite and 3D imagery on his iPhone after enabling
Maps JavaScript API (October 8); automated tests do not certify live Google imagery.
Browser checks cover all 18 Pound Ridge guide links, real modal focus/close behavior, image errors,
round-state preservation, carry comparisons, overlay toggles and camera reuse. They also
verify on-map yardages, actual browser Geolocation with simulated on-course positions,
denied/unavailable/timeout GPS, off-course and inaccurate/stale fixes, cancellation,
background/navigation cleanup and absence of GPS writes to player state. Google
rendering itself still uses a mock; these tests cannot verify Jack’s physical GPS or iPhone imagery.
Multi-course checks cover 320/390/1440 selectors, independent notes/targets/calls,
course-specific pins and camera bearings, GPS cancellation and late-callback rejection,
live popups/Google retry restoring the correct course, Explorer destinations, backup
contents and offline switching. Image fixtures exercise layout/lifecycle; they do not
certify a remote club CDN’s uptime.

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

## Data model — READ THIS BEFORE CHANGING BAG / SESSION / COURSE DATA

State comes from **two layers merged at runtime**, plus the user's own local edits:

1. **`seed()` in `app.js`** — the *frozen baseline* ("everything already known from
   Jack's Drive folder" at launch). Treat it as history. It is NOT the live truth and
   generally should not be rewritten to reflect new events.

2. **`coach-feed.json`** — an **append-only, apply-once inbox.** On every app open
   (`fetchFeed()`), the app fetches this file and applies any entry whose `id` it hasn't
   seen. Applied ids are remembered in `S.feedApplied`, so:

   - **Each `id` applies exactly once, ever.** Editing or re-using an existing entry does
     **nothing** for anyone whose app already applied that id (i.e. Jack's phone).
   - **To push an update, APPEND a NEW entry with a NEW unique id.** Never mutate or
     rename an existing entry to change live behavior — it won't take.
   - Order matters: entries apply top-to-bottom on first sight.

3. **`localStorage`** — the live per-device state (seed + all feed entries applied so far
   + the user's own logged rounds/tests/carries). This is what actually renders.

**Golden rule:** *Live changes go through new `coach-feed.json` entries, not through
`seed()`.* Bump the top-level `"updated"` date when you append.

### Feed entry types (see `applyFeed()` in `app.js` for the authority)

| `type`           | Effect |
|------------------|--------|
| `club-add`       | Add a club (`club` object; the entry `id` becomes the club id) |
| `club-update`    | Patch a club matched by `target` (club `id` **or** `name`); `Object.assign` of `club` |
| `club-patch`     | (v272) Patch a club whose id is unknown — e.g. one Jack added by hand on the phone — by `match:{nameIncludes, cat}` (normalised substring; returned/sold skipped); with no hit, `addIfMissing` adds it. A NEW type on purpose, so pre-v272 builds leave it unapplied instead of losing it |
| `history`        | Prepend a bag change-history row (`date`, `text`) |
| `history-edit`   | Rewrite a history row containing `match` |
| `session`        | Add a filmed putting session (`date`, `setup`, `finding`, `detail`) |
| `session-update` | Patch a session by `target` (its feed id) or `setupMatch` prefix. Patches `setup`, `finding`, `detail` and — since Sep 9 2026 — **`date`**, which had no route at all: correcting a film's day used to mean removing the session and re-adding it, which orphans every later update targeting its `_fid`. `detail` is set WHOLESALE, so send the existing metrics/story back with it |
| `session-remove` | Drop a session by `target` (its feed id), **or** by a `setupMatch` prefix optionally narrowed by `date` — the second form is the only way to remove a `seed()` session, which has no feed id. Used to fold duplicates and to clear out retired-gear film |
| `evolution`      | Replace a metric-evolution grid. Carries `sessions` (short column labels), `notes` + `foot` (the legend, now data not code), and per metric `name` / `marks` / `s` / `state` / `verdict`. **`discipline` scopes it** (`putting` default, as every entry before Sep 11 2026 meant) — one grid per lab, stored in `S.grids`, so pushing a swing grid cannot wipe the putting one | **`on`** (v300) is an optional label for the putter(s) the grid was filmed on; the Putting lab's heading reads *Stroke evolution · on the …* from it and falls back to LINK.2.1 for a grid without one
| `combine` / `combine-remove` | A Trackman Combine result — `{date, venue, score, targets:[{yds, score, avgDist}], note}`. Re-sending the same `id` replaces it. See *The bay* |
| `faults`         | Replace the faults list. **`discipline`** (`putting` default / `swing` / `short-game`) scopes the replace to that lab only, so pushing swing faults can't wipe the putting ones; omit it and it replaces everything. **Start a `why` with `CLOSED` or `DOWNGRADED`** to settle one — `faultState()` reads that first word, which is what drops it off the Putting tab's diagnosis card and out of Coach's open-fault to-dos. Anything else reads as open |
| `action`         | Add an open action item |
| `action-done`    | Mark action `target` done |
| `action-update`  | Rewrite action `target` text |
| `carries`        | Replace the distance ladder (ignored once the user calibrates) |
| `carry-update`   | Patch ONE ladder row by `target` name: `club` to add/patch (`after` names the row to insert behind), `remove:true` to drop it. **Not** gated on calibration — see below. A row may carry **`meas`** — `{src, n, sd, cons, date, ball, norm, spin, carry}`, where a number came from. `sd` is an actual standard-deviation row; `cons` is TrackMan Map My Bag's own **Consistency** field and must not be relabelled as ±. It is provenance and never authority: a patch can park its figure in `meas.carry` without changing the live carry, so the row shows both and he takes it with a tap. `"force": true` overrides. See *The bay* below |
| `bay` / `bay-update` / `bay-remove` | A launch-monitor session — the numeric twin of `session`, in its own array. The entry `id` becomes `_fid`; `bay-update` matches on it or on a `setupMatch` prefix and `Object.assign`s (the `date` included). See *The bay* below |
| `course-add` / `course-remove` | Add/remove a course. **`course-add` dedupes on an EXACT name match only**, so pushing a course Jack already typed under a different spelling gives him two rows for one course — see *Two rows, one course* below |
| `round`          | Add a played round (see *Logging a round* below). Skipped if a round with the same `date` + `course` + `nine` is already there, whatever put it there. **`sim:true`** (+ `venue`) marks a simulator round — it is quarantined out of every claim the app makes, and its per-hole putting distances are stripped on the way in. See *A simulator round is a round, and it is not this record* |
| `round-update`   | Patch a round matched by `date` + `course` (+ `nine`): `Object.assign` of the top level, per-hole merge by hole `n`. **The way to backfill `rating`/`slope` onto a live-logged card**, or fix a hole after the fact. **On a `live:true` card it only FILLS GAPS** — fields the card already carries are left alone, because he recorded them standing on the hole. To overwrite one deliberately, put `"force": true` on the entry. Per-hole merges are unaffected either way |
| `stats`          | Add/replace a cumulative stats snapshot (GHIN summaries); `replaces` swaps one out |
| `test`           | Append a 10-ball putter test result |
| `shortlist`      | Replace the putter shortlist (keeps prior `demoed` flags) |
| `briefing` / `briefing-remove` | Round-prep briefings & standing plans (see *Writing briefings* below). `discipline` routes a standing plan to its lab: `putting`, `mental`, `short-game`, `full-swing`/absent |
| `debrief` / `debrief-update` | Add/patch a mental-game debrief Jack **recounted** rather than typed (see *The Mental tab*). Entry `id` becomes the debrief id |
| *(round fields)* | A round may carry `result` (`W`/`L`/`T`), `margin` (holes, signed from Jack's side) and `matchNo` — set them with `round-update`. See *Match play* |
| `lesson-update` | Patch a Coach lesson by `target` (its id); `Object.assign` of `lesson`. Patches accumulate, so two updates to one lesson both survive. A `target` matching no lesson is ignored |
| `lesson-add`    | Add a whole Coach lesson (`lesson` object carrying its own `id`). Naming a new `shelf` creates one |
| `lesson-remove` | Retire a lesson by `target` — a later `lesson-add` with the same id un-retires it |
| `kit`            | Mark practice kit owned (`add`) or gone (`remove`) — arrays of `KIT` keys from `app.js`. **Only ever a relay of Jack's own declaration** ("got this for at home practice"); ownership is his to state and is never inferred, so never send one on a guess. Added Aug 24 2026 with the PuttOut AirBreak mat (`airbreak`) |
| `geo`            | Put a course's location on file (`geo:{course, lat, lon, prec, place, src}`). Round Prep sorts the standing plans and Courses sorts the rankings **nearest first** off it — see *Nearest first* below. Replaces any earlier fix for that course, matching on the name **before the em dash**, so one fix serves every course at a facility |
| `deadline`       | Set the return-window deadline (clears "estimated") |
| `profile`        | Patch the player profile (`profile:{handicap, stroke, miss, …}`); `Object.assign` onto `S.profile`. **The handicap on Today had no feed route at all until Sep 8 2026** — which is how the app came to say 8.5 while his GHIN index read 11.1 and the only remedy on offer was a to-do telling him to type it himself. A number the front page quotes must be pushable like every other number the front page quotes. It is still HIS number: relay what he reports, never an estimate |
| `layout`         | Put a scorecard on file (`layout:{course, par[], si[], tot, ver, src, tees[]}`). It **replaces** the card, which is the point — an entry correcting a wrong stroke index must be able to ship without one rather than let the wrong one creep back. **`tees` is the one exception, and only downward**: an entry silent about tee ratings does not assert the course has none, so `course-cards.js`'s sourced ratings still stand behind it. See *A round has to reach the handicap*. **`as` is the date the card was READ, which is not the date its data is FROM** — nothing in `app.js` reads the field, so it is a note to the next human, and on a card lifted off an old round a read-date silently claims the course looked like that then. Fairchild Wheeler's two cards came off rounds played around 2024 and were read Sep 12 2026; the age is stated in `src` because `as` cannot carry it. Same shape as the film-date lesson under *Film is king*: **the day somebody looked and the day the thing happened are two facts, and the first will stand in for the second unless you say so** |

Unknown types are left unapplied on purpose (forward-compat), so a typo'd `type` silently
does nothing — double-check against `applyFeed()`.

### Club status values

**Club notes render scannable (v271).** A club's `note` is its paper trail and runs to paragraphs, so
`clubNote(c)` (Bag rows, the roster row and bench rows) shows optional fact tiles from `noteKeys`
(`[{k, v, n, s:'warn'}]`), ONE line from `noteGist` (else the opening sentence, clipped), and folds the
whole note under *Full notes*, split into paragraphs at each ALL-CAPS lead-in. The note text is never
rewritten — add `noteGist`/`noteKeys` with a `club-update` instead (`link21-note-scan-20261031` is the
model; old builds ignore the new fields, so it is safe to ship ahead of the code). Write a gist for any
club whose note grows past a few lines.

`gaming` (in the bag), `ordered` (on order), `backup` (owned, not in the 14),
`wishlist` (scouting), `returned` (sent back — drops out of every bag list), and `sold`
(v268 — gone for good by Jack's own tap on the bench: off every bag list, `soldDate` on the record,
one Bag history line; *Move back to bench* in the Sold list undoes it exactly, history row included).
A sold club keeps `savedCarries` and every shot it hit; only a `backup` club can be sold.
`clubRow()` also renders a **MISMATCH** flag for a `flow:'toe'` putter against an
`SBST` stroke. Its other status pills are read off the club's own record and nothing else
(Aug 27 2026): `DECIDED` is `returnWindow:false`, `IN RETURN WINDOW` is `returnWindow:true`,
`UNMEASURED` is a null carry on the club's ladder row, and `OVERLAP` is two ladder lofts
inside 1.5° of each other. A club's `note` is never scanned for any of them.

## Player profile (drives the diagnosis logic)

- Jack McDermott · ~8.5 handicap · 5'10"
- Putting stroke: **SBST** (straight-back-straight-through) — confirmed on overhead film.
  This is why arc/toe-flow putters get flagged as a mismatch.
- **Right-eye dominant** (self-reported, Aug 13 2026) — and right-handed, so *same-side*
  dominant, the group taught to aim **left**. That is the signature miss, and it is the
  only candidate cause that predates every putter he has owned, so it is worth carrying.
  Treat it as an **explanation, never a second correction**: the barely-open feel already
  cancels whatever aims him left, and stacking an eye-dominance fix on top misses right.
  Two honesty guards: the reported dominance is almost certainly a *standing* (primary-gaze)
  result, and the only peer-reviewed study here (Dalton, Guillon & Naroo, *Optom Vis Sci*
  2015;92(10):968–75, n=31) found primary- and putting-gaze dominance are neither equal
  nor predictive of each other, with putting-gaze the weaker — so putting-gaze dominance
  is **unmeasured**. Full read in the *Putting — The Workshop Log* plan (Aug 13 section);
  the owed two-drop test rides along with the overhead five in *Grip & Posture*'s sibling,
  the *Putting Routine* FACE section.
- **Dec 11 2026: Jack filmed conventional AND claw again, on the Spider Tour X.** Path, head-return
  offset and start line read the same with both (2–4 putts each), and he made **no grip call** — so the
  line below is still the grip of record. Do not read the film as reopening the claw; that is his to say.
- Putting grip: **CONVENTIONAL on every length, CHOKED DOWN a little inside about six feet** —
  Jack's call, Sep 12 2026 (*"Always the claw is out hated it. Just kinda choking up a little on
  the short ones."*), reversing the Sep 10 claw decision after **two days**. Both calls are
  intent, so both are authoritative and neither waited on a scoreboard. **The claw was adopted
  by decision and reversed by decision without ever producing a number** — no claw rep was
  filmed or scored on any putter in this project — so nothing in the record was built on it and
  nothing had to be unwound. That is the cheap version of this mistake; write a grip change so
  it stays cheap.
  Four things survive the reversal and are what actually catch people out:
  **Six is still the line**, now a CHOKE line rather than a grip line — it is where *Short Putts
  — Inside Six Feet* and *Lag Putts* already split and where `PUTT_DIST`'s `s` bucket ends — and
  the tie-break is unchanged: **unsure → it's a lag → full length on the handle**.
  **What the claw was FOR is gone.** With the trail hand off the handle, quiet hands was a
  geometry; a choke shortens the lever and removes no hand, so it is a **discipline** again and
  the wrist-flick tell (the head passing the hands) is something to watch rather than something
  the grip prevents.
  **The choke has no number on it and it lands on the open fault.** A shorter lever sends the
  same stroke length less far, and distance is stroke length at a fixed tempo — so the
  17-inches-past target, learned at full length, has to be re-learned choked, and short putts
  finishing short will otherwise read as the quitting through-stroke the plan already warns
  about. Standing instruction: **mark the handle**. An unnumbered feel drifts (*"barely open"*
  has had no number since Aug 10), and an unmarked choke silently turns the 20-ball five-footer
  from a one-variable test into a two-variable one.
  **The trail-hand-senses-the-weight cue is still lag-only** — but for its ORIGINAL reason,
  that there is no distance to feel inside six feet, not the Sep 10 one that a claw has no feel
  hand. When a rule outlives the second reason it was given, check the first one still holds.
  And on comparability: the short-putt and 30-ft ladder numbers are made with the **same hold**
  again, so a difference between them can no longer be a grip — they still differ by a stroke
  length and by a choke, so read them side by side rather than as one series.
  Jack reported **32 putts** on the day he made the call and read it as good. The card landed
  the same evening and it settles the caveat rather than leaving it general: that round hit
  **2 greens in regulation out of 18**, so sixteen holes were played from off the green and the
  putter mostly saw what a chip left it. A putt count falls on its own in exactly that
  situation, which is why 32 is not a putting verdict — and the number that round actually
  convicts is 1 up-and-down from 16. So it is not why the claw is out (he is), and it is not
  evidence the choke-down worked. **When he reports a round stat as good, pull the card before
  agreeing: the denominator is usually the story.**
- Signature miss: **left on short putts** — the through-line of the whole putter saga.
  **Aug 10, 2026: likely reclassified as an AIM error, not a delivery error.** Jack found
  that setting the face *barely open* at address is the sweet spot. A zero-torque head
  doesn't twist — it delivers the angle you set — so the 1.5–1.7° left measured at
  *impact* was almost certainly 1.5–1.7° left at *address*. Unconfirmed until the overhead
  five is run. Two guards live in the plans: don't stack the feel-fix with an aim-picture
  retrain (that applies the correction twice and misses right), and put a number on
  "barely" so it can't drift.

## Current bag (source-of-truth summary — keep in sync with the feed)

| Slot | Club | Notes |
|------|------|-------|
| Driver | **TaylorMade Stealth 2 Plus · 9°** | **Model corrected Aug 31 2026** — logged as a standard Stealth 2 since Jun 15, but the sole carries the heel-to-toe **FADE/DRAW sliding weight**, which only the *Plus* has (the standard head has 25g fixed in the Inertia Generator, no track; the HD is heel-shifted). The slider is stamped **10g** and a Stealth 2 Plus ships 15g, so either the optional lighter weight is fitted or the head is an original Stealth Plus — unresolved, and it only changes how much bias is on tap. **Shaft: Project X LZ 5.5 · REGULAR**, on an SLDR-era adapter, bought Jun 2 2026, replacing a stiff one. Jack's read, *unmeasured*: ~15 yds longer, much less curve, a straight ball that now **misses both ways**. Four build facts still unknown and all readable off the club: the **sleeve's current setting** (rebuilt with an aftermarket adapter, so 9° square is an assumption), playing **length**, and the shaft's **weight/torque** (printed on the band). Ladder still reads **235** — predates the shaft, left alone on purpose. The fade lever here is the **slider, never the loft**: see *Swing — The Workshop Log*, Aug 31 |
| 3-wood | **Cobra DS-ADAPT X · 15° stock · B6 last reported Sep 25** | **IN Sep 18 2026.** Golf Galaxy same-day, SKU 26808014, $199. Right hand, Regular, **Project X Denali Blue 60** graphite (Cobra's chart: 64g, mid launch). Replaced the mini in the 14. Jack, Sep 18 night: the **2-iron is the fairway finder**; **3-wood or 5-wood if it needs to be high or draw**. Sep 19 morning: 2-iron ~215; **past 360, 3-wood or 5-wood** — working rule, still figuring it out. Stock head is **15.0°**, not the 16.5° 3-HL. Jack reported **A3 on Sep 22**, then **B6 on Sep 25 (+1.4° loft / 1.4° flat, 16.4° effective)**. B6 is the latest reported setting; October 1 captures do not independently confirm it. The official RH chart makes A3 **−1.0° loft / 1.0° flat = 14.0° effective**, not a loft increase. Higher-launch test is **B7: +1.7° / 0.7° flat = 16.7° effective**; do not call B7 current until Jack confirms the physical change. `futurefit33-rh.jpg` is stored offline and rendered on this club's Bag row. Playing length unmeasured (stock 43.25"). First look the same day at Golf Lounge 18: analysis **176.5 n=9 struck**. TrackMan's screen 150.0 n=11 had two tops in it (26.4, 34.9) — those shots stay on the day, held out of the average. **150 is not on the row.** Bay offer is 176.5, not 150. Jack: *felt amazing*. **After slot (trail hand, later the same day):** struck **188.4 n=7** (screen 150.3 n=9 had tops 21.5 and 12.6 in it). Path **−6.1° → −2.0°**. Do not park the Sep 14 TrackMan `3w` 182.4 (that was the mini) |
| Utility | Cobra KING TEC 2-iron · ~17° | **unchanged Sep 18 2026.** **Fairway finder as of Sep 18 night** (Jack). Jack said "17 degree 2 iron" describing the new build; the ladder still reads **~17°** because repeating a number the app already showed him is not the same as reading the stamp, and quietly dropping the tilde would promote an estimate to a measurement. Jack, Sep 19 morning: **~215**, *or so*, still figuring it out — his number, unmeasured, replaces the old 205 estimate on the ladder. Bay struck remains **152.3** (sim, Sep 18). It no longer pairs with the mini |
| 5-wood | **Cobra Darkspeed X · 19.5°** | **re-lofted Sep 8 2026** from 16.5°, still the green-holding club in the slot the 4-iron vacated. The fairway-finder job moved off it on Sep 8 (to the mini), off the mini on Sep 18 (to the new 3-wood), then to the **2-iron the same night**. With the 3-wood, it is the high-or-draw option off the tee. This head did not change on Sep 18. **Carry still unmeasured.** **Sep 18 after slot:** path **−4.7° → −2.1°** n=8; struck carry 167.4 (first block 179.1) — path improved, distance did not. Open: 16.5 → 19.5 is a 3° move, the full sweep of a typical fairway sleeve, so **read the hosel stamp** |
| Irons | Cobra KING TEC **5–PW** | **the 4-iron came out Sep 8 2026** to hold the bag at 14 when the mini went back in, and **stays out Sep 18** now the 3-wood is in — kept with the set, not sold. **44° PW** anchors the wedge ladder. **Sep 18 bay:** first-block 7-iron **131.7 n=11** cons 12.4, best 5 **141.8**, path −6.9°, face-to-path **+6.4°**. Later 7-iron (30-shot table) is a window, not a slot baseline: open **113.5 n=2**; run **138.2 n=5** in an 11-yard band, F–P **+3.1°**; rest **128.9 n=20** / best 5 **146.6**, F–P back to **+6.5°**. Path never to −2°. Sep 14 was 135.9 / 12.5. |
| Wedges | **Vokey 50.08F · TaylorMade Hi-Toe 5 58.10 ATS** | 58° replaced 56° and 60° Sep24; both Vokeys are benched. Sep25 retained 58° batches carry 75.2/75.5 yd. A 54° is only a proposed demo, not owned or added. |
| Putter | **TaylorMade Spider Tour X · L-neck · 34"** | **THE PUTTER from Dec 10 2026** (Jack; v300). Same club as the Oct 30 shootout and the Oct 31 bench entry. Neck, **21° toe hang, 3° loft, 70° lie are TaylorMade's retail spec for the L-neck, not measured on this club**. Patched by `club-patch` (`spider-tourx-gamer-20261211`) because its id may be device-generated. **No `flow:'toe'` was set**, so it renders no MISMATCH flag: the Dec 11 film has the face returning to its address aim within 0.7°, which is the thing a mismatch would break — setting the flag is a diagnosis, not a spec, so it waits for evidence or Jack. See *Dec 11 Spider film (v300)* |
| Bench putter | **L.A.B. Golf LINK.2.1** | **ON THE BENCH from Dec 10 2026** (`link21-bench-20261211`, the normal `benchClub` helper) — kept, not sold. Everything after this sentence describes it as the gamer it was until then. The only zero-torque head left. Narrow blade, gamed Jul 30 – Aug 1 and again from **Aug 10, 2026**. **KEPT for good Aug 12, 2026** — Jack closed the return window by decision, so `returnWindow:false` and `pendingReturn()` is empty: the Home return-window card is gone and Decisions reads DECIDED. The putter search is over; every remaining explanation for the left miss is aim or stroke, not gear. Carries a **Lamkin Deep Etched** grip (the app said *Pistol 0* Jul 30 – Aug 14; corrected by looking at it — both are 0° lean, so no cue changed): zero built-in lean, shaft vertical, hands ~1.35" behind the ball — that's the live cue. **Loft confirmed 2° effective** (Aug 14, L.A.B.'s spec panel on the *custom* build page — the stock page and every retailer omit it). Still unknown: **as-built length** (34", confirmed by Jack Oct 31) and **head weight** (never known on any putter Jack has owned) — both build-order facts, so they need L.A.B., not a website. Its column holds the only two reds on the evolution grid (face at impact, 1.5–1.7° left start line, both measured Jul 30) |
| Bullpen | Titleist TSR2 7-wood | used demo · HZRDUS Red CB regular · picked up Aug 12 2026, **owned not gamed**. Stock is around 21°, which since Sep 8 sits just behind the re-lofted 5-wood (19.5°) rather than the 4-iron that has left the bag — so it is still not in the 14 and still not on the carry ladder |
| Fairway finder | **TaylorMade r7 Quad Mini Driver · 13.5° (Jack, Nov 4)** | **BACK IN THE BAG Nov 4 2026** (v280): plays **201**, from 6 clean TrackMan shots that day off the deck, no tee (filed under the 3 Wood label). Was OUT of the 14 Sep 18 2026, replaced by the DS-ADAPT X 3-wood (since returned Oct 24). Kept, not sold. Was back in Sep 8 at 15.5° (up 2° from the 13.5° it played until Aug 12). Its Off-the-tee record stays as history. **The Sep 14 TrackMan `3w` 182.4 and the Sep 15 3w groups belong to this club, not the new 3-wood** |
| Backup putter | Scotty Newport 2 | arc-suited toe-hang blade — renders a **MISMATCH** flag against the SBST stroke. If the LINK goes back this is all that's left, i.e. the mismatch the whole saga opened with |
| Returned | ~~L.A.B. Golf DF3i · 34"~~ | **returned Aug 10, 2026 — distance control.** Gamed Jul 18–30 and Aug 1–10. Its Press Pistol 2° went with it, so the "hands even with the ball" cue is **retired** — don't carry it to the LINK. Lost with it: the only measured scoreboard in the project (8/10 from four feet, Jul 20) and the high-MOI control head |
| Returned | ~~Scotty Phantom 7.5~~ | **officially returned Jul 20, 2026** |

**Live putting priority: distance control.** Pace has now decided the fate of two putters (DF3i benched Jul 30, reprieved Aug 1, returned Aug 10) and had never been measured once until the live logger started recording putt distances (Aug 20) — the share of lags that finish inside three feet is the on-course version of it, so check that row before repeating "unmeasured". The grind is the 30-ft ladder twice a week on the LINK, logging *shorts · spread · green speed*, plus the unrun tape test — an off-centre strike bleeds ball speed, so it's a distance fault before it's a line fault. Tempo was read as **not** the problem (2.0:1 on this head vs a 2:1 target) — but three film numbers disagreed (2.0:1 n=8 · 1.79:1 n=6 · 1.49:1 n=15), and on **Nov 3 2026 Jack chose 1.79:1** as the tempo of record (v274; see *Oct 30 putter shootout (v267)*). **Superseded Dec 11 2026 (v300): Jack moved the tempo of record to 1.9:1** off the Spider Tour X film (12 putts, mean 1.86, through-stroke 0.24–0.29 s on all twelve). Quote **1.9:1** against the 2:1 target; 1.79, 2.0 and 1.49 are superseded, not deleted. The putter in play is the Spider now, so the ladder and the tape test are owed on THAT head — every pace number in the record was made on the LINK or the DF3i.

Wedge ladder behind the 44° PW carries roughly: PW 122 · 50° 108 · 56° 95 · 60° 80.

**THE FIRST FULL BAG MAP LANDED SEP 14 2026.** Map My Bag recorded 78 shots, six each across
13 clubs: driver 195.8 · TrackMan `3w` 182.4 · 5-wood 177.6 · 2-iron 152.3, with
TrackMan Consistency 18.4 · 9.2 · 7.3 · 18.3 yards respectively. The 3w-to-5w gap is
only 4.8 yards and the 5w-to-2i gap is 25.3. The session does NOT silently rewrite the live
ladder: venue balls were unmarked and the Normalize toggle was on, but its temperature and
altitude were not shown, so each figure is parked as a visible bay offer. The TrackMan `3w` label was mapped to the Mini Driver on Sep 15 for the Ballybunion sim round. The Mini left the 14 on Sep 18; **do not park 182.4 on the new DS-ADAPT X 3-wood**. Before Sep 14,
the top four rows read driver 235 *(estimated)* · mini *(blank)* · 2-iron 205 *(estimated)* ·
5-wood *(blank)*, and three standing course plans had
to be re-read off the 2-iron's 205 and the 5-iron's 180 because of it. `action-5wood-carry-20260812`
is the standing to-do; it was widened rather than duplicated, per the reuse rule below.
**Since v96 there is a route in** — a `carry-update` may carry `meas`, and the row then states n,
consistency/spread, date and ball (see *The bay*). Sep 14 is the first use of that route. Because
the exact normalization setting is missing, its values sit in `meas.carry` as offers rather than
being promoted into the live 70°F ladder; the blank 5-wood row now renders that offer too.
**A second read of the same recordings on Sep 17 2026** added per-club ball-flight CURVE, and speed,
smash, launch and spin for five clubs — see *Two Drive swing reports* below. It moved no carry: the
normalization is still unknown, so the offers are still offers, and it corrected the driver's smash
to 1.38 (both reports printed 1.36, which is the first shot's value rather than the set's mean).

## How to make common updates

- **Bag change** (new club, spec fix, status change): append a `club-add` or
  `club-update` entry + usually a `history` entry. Use a unique dated `id`.
- **Log a filmed putting session**: append a `session` entry; update `evolution` /
  `faults` if the read changed. **Give its `detail` a `gist`** — ONE line, ~95 characters,
  saying what the session concluded. That is what the labs' film-room list renders
  (`sessionLog()` in `app.js`), and it follows the same rule as a briefing section's `k`:
  an authored line wins, the finding's opening sentence is the fallback, so older sessions
  still read. Findings run to paragraphs now, and a session without a `gist` is a row you
  have to read in order to navigate past it. Note `session-update` sets `detail` WHOLESALE,
  so send the existing metrics/story back with it.
- **Close out a to-do**: append an `action-done` targeting the action's id.
### Logging a round (the hole array is the whole point)

A `round` entry carries `date`, `course`, `par`, `score`, `putts`, `troubles[]`, `note`, and
optionally `tees`, `nine` (`'F'`/`'B'`), `rating` + `slope` (both needed for a handicap
differential — omit rather than guess). The value is in `holes[]`, one object per hole:

| Field | Meaning |
|---|---|
| `n` · `par` · `s` | hole number, par, score — the minimum; everything else is optional |
| `si` | stroke index. Unlocks the hardest-six / easiest-six split |
| `putts` | putts on that hole. Unlocks 1/2/3-putt counts and putts-on-GIR-vs-off |
| `pm` | how long the putt he **holed** was, as a `PUTT_DIST` key. Absent on a conceded hole and where `putts` is 0. On a hole that took two or more, this is also **where the lag left him** — see *Putting by distance* |
| `pd` | where the **first** putt started, same keys. **RETIRED Sep 8 2026** — the logger no longer asks and nothing computes off it. Cards logged Aug 20 – Sep 8 keep it and still render it; do not send a new one |
| `gimme` | `true` when the last putt was conceded rather than holed. Still counted in `putts` and in the score; see *Given putts* below |
| `gir` | `true`/`false` — green in regulation |
| `gmiss` | where a missed green finished: `S` `L` `R` `Lg` `OB` `X` (short/left/right/long/out of bounds/other) |
| `fw` | `true`/`false` — fairway hit. **Omit entirely on par 3s** so they don't count against the fairway rate |
| `fmiss` | where a missed tee shot finished, same codes — `OB` included |
| `tee` | **club key** hit off the tee — drives the *Off the tee · by club* table |
| `app` | **club key** hit into the green on a par 4/5. Omit on par 3s: there the tee shot *is* the approach |
| `noshot` | `true` when the tee shot left **no realistic play at the green** — see *Two ways to miss a green* below. Par 4/5 only |
| `note` | free text Jack wrote **on that hole**, in the live logger. The only field on a card that records *why* — everything else records *what*. Renders on the round card under "What you wrote on the course", and marks the hole with ✎ |

**`holes` IS OPTIONAL, and everything reading it must say so** (learned Sep 8 2026). The
Log-a-round form on Rounds writes a card with no hole array at all — date, course, score,
putts, a note — and *"a score-only round still opens; it just shows less"* is the rule the
whole round card is built on. `withHoles()` and `roundAnalysis()` both guard with
`Array.isArray`, which is why almost everything is safe; **`fullCard()` did not**, and
`indexBasis()` runs it over EVERY round for Today's handicap tile and the head of Scores.
So one round typed into the app's own form threw, Rounds and the tile stopped drawing, and
the round he had just saved did not appear in the list — it looked like the save had failed.
Shipped in v89 and live for a day. Guard at the predicate, not at the call sites: six places
call `fullCard()`. Both write paths now default `holes:[]` alongside `troubles:[]`, so a
typed card has the same shape as a logged one.

**It was found by seeding a hostile round into `localStorage` during a layout check, not by
reading the code** — a card with no `holes`, and one whose course and tee names are single
unbreakable words. That pair costs nothing to add to a browser pass and is worth doing on
any change that touches how a round renders.

Tapping a round in **Scores** opens `roundView()` — the hole-by-hole card, scoring mix,
par splits, miss directions, round-scoped coaching, and a comparison against the latest
`stats` snapshot. Every block hides itself when its data is absent, so a score-only round
still opens; it just shows less. `troubles[]` must use the keys in `TROUBLES` (`app.js`
top) — they also feed lesson matching for the next three rounds.

**The carry ladder is the club roster.** `S.carries` is what the live logger offers off
the tee, so a club leaving or joining the bag is a ladder change as much as a `S.clubs`
change — miss it and the logger keeps offering a club he no longer carries. Use
`carry-update`, never `carries`: a whole-ladder replace is ignored once he has calibrated
his numbers and would silently do nothing. He owns the carry figures; bag membership is a
coaching update, which is why only one of the two is gated. Leave a new club's `carry`
**null** rather than estimating it into a calibrated ladder — blank reads as unknown, a
guess reads as measured. A key that has left the ladder still renders on old cards via
`clubFallback()`, so retiring a club never orphans the rounds it played.

**Club keys** are slugs of the **carry-ladder** row names, not `S.clubs` ids — the bag holds
the irons as one "KING TEC 5–PW" entry and so can't name the club that hit a shot, while
`S.carries` is the real 13-club list: `driver`, `3-wood`, `2-iron`, `5-wood`, `5-iron`…
`9-iron`, `pw`, `50-wedge`, `56-wedge`, `60-wedge` (`clubKey()` in `app.js` is the authority). An
unrecognised key still renders — it just prints itself, which is why **`4-iron` is still a live key
on every card that hit one** even though it left the ladder on Sep 8. **A plan is not covered by
that fallback**: a `holes[].club` entry naming a club he no longer carries is a call he cannot take,
so a bag change means grepping the standing briefings for the retired key, not just the ladder.

### Live rounds (Jack logs these himself — do not feed them)

v237: Card verification uses one compact panel for course, source, totals, editable
pars and Play. Source explanation is expandable; guessed-card labels and counts stay
visible. The heading opts out of section folding, avoiding an unnecessary Sections row.
v239: Mobile `lvcardfocus` applies to both course selection and card verification.
It uses one header row with back, title, search and theme. Both setup headings opt
out of section folding. Course selection has a short introduction, native date and
hole/routing controls, Check the card action, and expandable recording help. Date
inputs have zero intrinsic minimum width to avoid iOS overlap.

Home → **Play a live round** opens the hole-by-hole logger: one screen per hole, chips only,
saving to `S.live` on every tap (iOS kills suspended PWAs, so nothing may live in memory).
Finishing writes an ordinary round — same schema as above, plus `live:true`, which is what
puts the card at the top of the evidence stack (see *Live rounds take precedence* below) —
and drops him straight into its `roundView`. Two rows on the hole screen beyond the scoring
chips: **OB** on Fairway and Green, and a per-hole **Note** — both documented below. Par and stroke index prefill from the newest card at that
course, so a repeat course needs no typing at all.

**The course box offers what he has already prepped (Aug 20 2026).** Tapping it opens
`livePicker()` — the prepped courses first (upcoming plans by date, then standing plans,
then played ones, each with its hole-note count), then every other course on his list,
marked where a scorecard is on file. It filters as he types and a tap fills the box, so a
round at a prepped course needs no keyboard. Two things to keep: a pick resolves through
`planPlayName()` to the spelling already on record — course name is the join key for
layouts, the worst-holes table and a briefing's history link, and a plan's own name may
carry an event suffix — and the second group exists so the list never dead-ends on a
course nobody has written a plan for.

**Round prep reaches the course, one hole at a time.** A briefing whose `course` matches
the round (suffix-tolerant, so "Beekman Golf Course — Scramble" matches a round logged as
"Beekman Golf Course" — but see *Two eighteens, one facility* below, because an EXACT name
now wins over that tolerance) reaches the logger through its **per-hole notes only** — the
whole-round `focus`/`rules` deliberately do NOT ride along on every hole, because they are
a first-tee read and repeating them on all eighteen screens just pushes the hole note down.
The full plan lives in Home → Round Prep, which keeps every course plan permanently.
A briefing carries **`holes[]`** — per-hole course
knowledge that surfaces on that exact hole while he's standing on it, which is the
highest-value thing a briefing can contain and worth writing whenever the research
supports it. It renders in `briefing()` as a "Hole by hole" table too.

Write a hole as a **decision plus its reasons**, never a paragraph — it gets read on a tee
box, one-handed:

```json
{ "n": 1, "yds": 337,
  "play": "*5-wood or 2-iron* — not driver",
  "leaves": "A *full wedge* in",
  "avoid": "*Right*. That is where you had *no play* at the green",
  "why": ["337 and *downhill* — the shortest hole out here"] }
```

`play` is the one line to act on: it renders as the FIRST labelled row, tagged **TEE** by
default, with `playAs` overriding the label where the decision isn't a tee-shot call
("Play" on a lay-up or a damage-control hole). `leaves` and `avoid` are optional rows after
it — their value is that LEAVES sits in the same place on every hole that has one, so the
eye finds it without reading. Omit any of them where there is nothing true to put in it; a
padded slot is worse than a missing one. `why[]` are the bullets underneath and carry
everything the slots don't.

`yds` rides in the header, the hole's own record renders as a LAST row under a rule, and
`*asterisks*` bold a phrase (applied after escaping, so the markup is author-only). A
prose `note` still renders for older plans, but don't write new ones that way.

**Three more fields make the hole MARKABLE afterwards — write them on every hole you can
(Aug 20 2026).** They are what lets the round card grade the plan (see *The prep loop* below),
and they exist because the prose can't be trusted to say it: `avoid` reads "*Right*." on one
hole and "The long second" on another, and only one of those two words is a direction.

| Field | Meaning |
|---|---|
| `club` | Carry-ladder **keys** the `play` call names, as an array — `["5-wood","2-iron"]`. Omit where the call is positional ("Fairway first — favour left-center") rather than a club |
| `avoidDir` | The finish `avoid` warns about, as a **`DIRS` code** (`S` `L` `R` `Lg`). Omit where the warning isn't a direction — "the three-putt", "getting greedy", "the water" all correctly get nothing |
| `avoidOn` | `tee` or `green` — which shot the warning is about. Omit for a hazard in play on both (bunkers right of the fairway *and* the green). A tree down the right and a bunker short are different warnings, and counting either finish against either one would inflate the hit rate |

**The Sterling Farms standard (standing instruction, Aug 12 2026) — every round prep
works this way now.** Jack approved the Sterling Farms plan as the model. When he names a
course he's playing:

**On file for Sep 19 2026: Van Cortlandt Park Golf Course** (Bronx — dated briefing +
standing). Oldest public course in the US, 6,002-yard par 70 card already in
`course-cards.js`. No prior round of his. Club calls are from that card against the
current bag (2-iron is the fairway finder at ~215, his number; working rule: inside 360, 2-iron; past 360, 3-wood or 5-wood; wood if it needs to be high or draw either way. Still figuring it out). Hazard notes on 2 / 10 / 12 cite a 1979
review and say where the routing has changed. Ask him the tee set when he starts.

1. **Research the course first.** Hunt the course's own hole-by-hole pro tips (most
   course sites carry a tour; search snippets work when the site itself is blocked), then
   reviews for doglegs, elevation, green complexes, and per-hole yardages.
   *What the course demands* leads every note; *what happened last time* backs it up
   underneath. Aim for a note on every hole the sources can support — the per-hole
   `holes[]` notes are the highest-value part of the plan.
2. **Hunt the water and the bunkers specifically (standing instruction, Aug 12 2026).**
   Hazards are the single most valuable researched fact, because unlike a pin they do not
   move: where the water sits on the 13th is true every round forever. Chase them
   deliberately rather than taking whatever a review happens to mention — which hole has
   water, which greens are bunkered and on which side, what guards the fairway. Each one
   goes in that hole's **`avoid`**, named plainly ("the *water*", "*large bunkers* right of
   the fairway AND the green"), and the big ones earn a `rules[]` chip so they are on the
   first-tee read too. List every hazard found in the paper-trail section so the next
   session doesn't have to rediscover it — and say which are unconfirmed.
3. **Pin before you write.** Syndicated copies of a course tour shift the hole numbering,
   so match every tip against the pars and shapes on Jack's own card (or the official
   scorecard) before attaching it to a hole — and DROP any tip that can't be pinned. A
   floating tip on the wrong hole is worse than no tip.
4. **NEVER WRITE A `play` CALL FOR A HOLE WHOSE PAR YOU DO NOT KNOW** (learned Sep 12 2026).
   The Fairchild Wheeler Black plan shipped telling Jack to take "position off the tee, the
   club that finds short grass" on the 7th. The 7th is a **221-yard par 3** — the longest par
   3 on either course and past his 2-iron. The note came from a source that said only
   *"6, 7 and 8 are a very tough bunch"*, and **a sentence that groups holes says nothing
   about their pars.** Nothing in the research was wrong; the plan inferred a par 4 from a
   hole number and wrote a tee call on top of it, which reads exactly like the researched
   ones beside it. A yardage, a par and a stroke index are the floor for a club call — with
   no card, a hole gets its hazards and its record and no `play` line. Jack's own scorecard
   fixed it the next day, which is the other half of the lesson: **ask him for the card.**
   Fifteen minutes of his screen recording beat every blocked scorecard host on the web, and
   it also settled a par dispute, resolved an ambiguous carry, and corroborated the research
   on four holes.
5. **Every note traceable, and say when it's an inference.** A yardage or hazard means it
   was researched; a score, miss or stroke index means it came off his card. **Never
   describe a hole you haven't got a source for** — holes with no source get only his own
   record, which needs no briefing. Where a line is REASONED from a sourced fact rather
   than sourced itself ("dogleg right, so a ball started left runs through the fairway"),
   the note has to admit it and name what's still unknown. A confident tee line built on
   nothing but a hole's shape reads exactly like a researched one, and that is the failure
   worth guarding against.
6. **Centre of the green, always.** Never build a plan around a pin position — you can't
   know where the flag is on the day, and a plan written for one sends him at an edge on
   a course where his standing miss is already short. Every approach and par-3 note
   targets the **middle**, club chosen off the yardage to the middle. *Back pin*, *front
   pin*, *tucked* and *short-side* are smells. Hazard and green-complex facts are fine —
   where the trouble sits doesn't move; where the flag sits does.
7. **Say where it came from.** Close the plan with a paper-trail section splitting
   researched facts from card facts, source by source.
Underneath that, `holeRecord()` shows what his own cards say about the hole (plays, average
against par, best, the club he's used) — that one needs no briefing at all and flags a hole
averaging +1.5 or worse as one to play for bogey on purpose.

**The tee club is suggested, never assumed.** On arriving at a hole the logger pre-fills
the club from what he hit off *that hole at that course* last time, else from the last club
he hit off a tee earlier in the same round (never onto a par 3 — a par 3's club belongs to
the hole). A suggested chip renders **half-lit**, a confirmed one solid, and tapping the
suggestion confirms it rather than clearing it. On a repeat course that is 18 taps saved.
The half-lit state has to stay visible: a silent "driver" default would swallow every hole
he actually hit the mini on, which is precisely the comparison the club tables exist for.
`teeAuto`/`teeTouched` are UI state on `S.live` only and never reach the saved round.

Two things follow for anyone writing feed entries:

- **Never send a `round` entry for a round he logged live.** The dedupe guard above makes it
  harmless if you do, but the round is already there.
- A live card carries **no `rating`/`slope`** at a course he hasn't played with a full card
  before, and none at all if he scored fewer than 9 or 18 holes (a part-round can't produce
  a differential). Backfill with `round-update` when he tells you the tees.

### Two ways to miss a green (the `noshot` flag, Aug 12 2026)

A green missed from a playable position asks a **club** question — was the number right?
A green the tee shot already took away asks a **driving** one, and the stroke was gone
before the approach club came out of the bag. Both used to land in the same bucket, which
made the app's loudest finding ("you miss short → re-baseline your carry ladder") point at
the wrong club whenever the real cause was the drive.

`noshot:true` separates them. It is one chip on the live logger's Green row (par 4/5 only —
on a par 3 the tee shot *is* the approach, so there is always a shot), independent of the
direction chips: a hole can be both `gmiss:'S'` **and** `noshot:true`, and only the second
fact says who to blame. Tapping it implies `gir:false`; tapping *Hit* clears it.

What it changes, and what it deliberately doesn't:

- **Miss directions** (round card, Scores, and the tips) compute over *playable* misses
  only, and report the conceded ones alongside. `liveTroubles()` charges them to `off-tee`.
- **The tee-club table gains a "Dead" column** — how often that club left him with no play.
  It convicts a club far better than a fairway percentage does: most rough is playable and
  none of these are, which is the real driver-vs-mini question.
- **GIR% is unchanged.** A miss is a miss; the flag explains it, it does not erase it.
- **Scrambling is unchanged.** Every missed green stays in the up-and-down denominator —
  you scramble from where the ball is, not from where you meant to be.

Only Jack can set this: a missed fairway is *not* the same thing, since plenty of rough
leaves a clean look. Never infer it from `fw:false`. Rounds logged before this existed
carry no flag, so their misses all read as playable — backfill with `round-update` if he
tells you which holes.

### Out of bounds is a price, not a direction (Aug 19 2026)

`OB` is a `fmiss` / `gmiss` code, tapped on the **Fairway** and **Green** rows of the live
logger — a shot at the green goes out of bounds as readily as a tee shot does. It sits in
the miss maps with the directions because it is where the ball *finished*, which is what
those maps record, and it renders in the miss splits and on the round card like any other.

What it is **not** is a dispersion reading. Out of bounds is stroke and distance — one
penalty plus replaying the shot, **two strokes every time**, before there is a ball in
play — and "40% of your misses go OB" answers a penalty question, not an aim one. So every
place that asks *which way does the miss go* sorts through **`topDir()`**, which filters to
the real directions in **`DIRS`**. Add a new finish code and it must be added to `MISS_LAB`,
and to `DIRS` **only if it is genuinely a direction**.

Where OB then speaks for itself:

- Its own finding on Scores (`key:'ob'`) and on the round card, both stating the strokes
  rather than the count — the number that matters is `n × 2`.
- **An OB column in the off-the-tee club table**, beside Dead. A club that finds two thirds
  of fairways and goes out of bounds with the rest is not the club its percentage makes it
  look like, and that is the driver-vs-fairway-finder question stated in strokes.
- One OB pre-ticks *Off the tee* (or *Approach*) on the finish screen. Two strokes gone is
  not a marginal round.

GIR% and fairway% are unchanged — a miss is a miss, and the flag prices it rather than
erasing it. Same rule as `noshot`.

### Putting by distance (Aug 20 2026 · first putt removed Sep 8 2026)

**Two rows on the live logger**, and the second one carries the whole thing:

1. **Putts** — the total.
2. **Putt made** — how long the one he holed was, with **Given** as the seventh chip in
   the same row, because a hole ends either with a putt going in from somewhere or with
   nobody making him hit it.

There were three until Sep 8 2026. **First putt** — where he started, `h.pd`, asked once
the total said two or more — is gone on Jack's instruction: *"remove first putt distance.
Just make it total putts and length of putt made."* Three taps on a green he is standing on
was one too many, and the row that went is the one whose answer the other two mostly imply.

**What `pm` means depends on the putt count, and that is the whole design.** On a one-putt
hole it is a **conversion** — a putt he holed first time from that range. On a hole that
took two or more it is where the **lag left him**: the second putt was struck from there,
so the length of the putt he holed IS the proximity of the first one. That is the only
proximity measurement a scorecard has ever been able to produce, and it is a direct read on
the standing distance-control fault. `bagPutt()` splits the two into `one` and `lag` on
the same row rather than summing them, because they answer different questions.

**THERE IS NO LONGER A MAKE RATE BY DISTANCE, AND REINTRODUCING ONE WOULD BE A LIE.** A
rate needs putts he MISSED with a distance on them, and `pd` was the only field that ever
recorded one. Without it every putt a card knows the length of is a putt that went in, so
any rate over them can only climb toward 100% — a denominator going missing, dressed up as
a stroke getting better. It is the 171% bug (below) one step earlier and harder to see,
because 100% is a number that looks possible. What died with it, and it is worth being
plain about because two of these were the best numbers on the page:

- **`putt-short`** — the 4–6 ft conversion on a green, and its comparison against the 5-ft
  mat test. The mat test is the short-putt number again, as it was before Aug 20.
- **`putt-tap`** — misses from inside three feet. A missed short putt now leaves no trace
  but the putt count.
- **`putt-lag` survives, rebuilt.** It was the three-putt rate from 21 ft +; it is now the
  share of lags that finish inside three feet, over the lags whose finish is recorded, with
  the three-putt count beside it over the holes that needed a second putt. Each half states
  its own denominator because the two populations are not the same set.

`puttFirstK()` is **read-only history** now: cards logged between Aug 20 and Sep 8 carry
`pd` and the scorecard row still prints "from X ft" off them. Nothing computes a rate from
it, and `applyFeed()` still accepts one on a `round` entry — but do not send one, because
it would put a distance in the record that the live logger no longer produces.

**The buckets are `PUTT_DIST` in `app.js`, and every boundary is a line this project
already draws** — that is what makes them worth counting rather than generic:

| Key | Range | Why that line |
|---|---|---|
| `t`   | ≤3 ft    | tap-in range, and now the **target** for a lag: a lag that finishes here left a tap-in, and a conceded one counts with them |
| `s`   | 4–6 ft   | the scoring zone and **his** zone: the 5-ft test sits in the middle of it, the left miss is the whole putter saga, and `Short Putts — Inside Six Feet` covers exactly this range |
| `m`   | 7–12 ft  | the make-some window — birdie chances and par saves |
| `l`   | 13–20 ft | two-putt territory; a make is a bonus. A lag finishing here is a pace miss |
| `xl`  | 21–30 ft | lag proper — three-putt risk climbs steeply through here |
| `xxl` | 30+ ft   | the ladder distance, so the on-course number is directly comparable to the 30-ft grind |

Changing a `k` orphans every hole already logged with it, the same trap as
`MENTAL_TRIGGERS` — add a bucket rather than resplitting the existing ones.

`puttDistTable()` on Rounds and on every round card reads **Holed · One-putt · Lag left you
here**, plus a `given inside` row for the lags that were conceded. `made` = `one` + `lag`
by construction, so the columns can never drift; the percentage on the lag column is over
`lagN`, the lags whose finish is known.

Tapping 0 putts (chipped in) clears the made distance and the Given flag together.

### Given putts (Aug 20 2026)

`h.gimme` means the LAST putt on the hole was conceded. It still counts — he scores it,
everyone does — but it was never struck, and that cuts two opposite ways, which is the
whole reason the flag exists rather than being folded into the putt count:

- **Given from the first putt** (`putts === 1`) — a make he never hit. It reaches no
  ladder row at all: `puttMadeK()` returns null for it, so it cannot be counted as a putt
  holed from anywhere. You cannot measure a putt that was not attempted. Film is king,
  applied to a scorecard.
- **Given after a lag** (`putts >= 2`) — the opposite. The first putt finished inside
  gimme range, which is the **best proximity result on the ladder** rather than a missing
  one — nobody concedes a twenty-footer. Counted as `lagIn`, reported as its own row on
  the table, and folded into the inside-three-feet figure by `lagClose()`.

  **But it is never folded in SILENTLY, and it can never carry a headline** (Sep 8 2026).
  On Jack's first two live rounds, 12 of 15 second putts were conceded, so a proximity share
  built on them read **100%** on his phone — a figure measuring how freely his partners give
  short ones at least as much as how well he lags. Every place `lagClose()` renders now names
  the conceded count beside the total, and the verdict is taken from the **three-putt rate**
  instead, which nobody can concede their way out of. A number that is true, unflatterable in
  one direction, and therefore uninformative is still a bad number.

`conceded()` and `lagGiven()` in `app.js` are the two predicates. **Given and a made
distance are one slot** — tapping either clears the other, because the hole ended one way
or the other.

**Neither tally sits in a range row, and that is deliberate: a conceded putt has no
measured length, so filing it under a distance would be an inference wearing a
measurement's badge.** `puttTally()` counts them onto the round's putting record instead —
`gim`, `lagIn`, `lagHoles` (every hole that took a second putt) and `lagN` (those whose
finish is known, by a distance or by a concession).

**WHENEVER A PUTTING RATE SPANS BUCKETS, ROLL THE NUMERATOR AND THE DENOMINATOR TOGETHER**
(learned Sep 6 2026, when the old ladder printed **171%** on Jack's phone). `bagPutt()`
then filed a conceded lag under the range its FIRST putt started from, so the whole-ladder
sum included lags that began inside thirteen feet — and it was divided by the long buckets'
first putts alone. Twelve over seven is 171%, and a percentage over 100 tells the reader
the number is broken without telling them which half. `lagClose()` exists so that cannot
recur: it takes both halves off the same population and returns them together. The shape
of that bug is also why the make rate came out with `pd` rather than being left to limp —
a missing denominator does not always announce itself with a number over 100.

### The hole's prep collapses (Aug 20 2026)

The prep card at the top of a live hole is a **tee-box read**; the scoring chips are a
between-shots one. Once he has played the hole, the plan is just pushing the chips down
the screen — so tapping its header folds it away (`live-intel` → `h.intelOpen`, UI state
on `S.live` that never reaches the saved card). The flag is `intelOpen` and not `intelShut`:
the sense inverted when the card started life collapsed, and this file said `intelShut`
until Aug 31 2026.

**It starts collapsed** (Jack's call, Aug 20) and opens with a tap, per hole and not
sticky. That is only safe because **shut is not empty**: the header keeps the one line to
act on (`play`, else the prose note, else his record for the hole), so the default state
still delivers the decision and it is the reasoning under it that costs a tap. Never make
the collapsed state a bare header — the whole design rests on the gist being there.

### The hole screen redesigned (Aug 27 2026 — Jack's redesign)

The logging RULES did not change; how the screen says them did. What is worth knowing
before touching `livePlay()`:

- **The header is the identity of the screen** and the only part of it that is not a chip:
  a mono eyebrow `LIVE · COURSE · TEES`, `Hole N` in the display serif with `PAR n · SI n`
  beside it, a `Finish` button (`live-finish` — the same route the last hole's Next button
  takes, so the troubles still come pre-ticked off the card), the par picker and the Card
  link, the hole strip, and the footer line `THRU n · +n` with a **pulsing ● SAVED**.
  **Compacted Aug 31 2026 — see the section below.** `.lvhn` is 30px (was 38) and carries
  `white-space:nowrap`, because at 38px `Hole N` wrapped onto two lines and `.lvhr` cost
  88px instead of 44. The header is STICKY, so a pixel here is a pixel on all eighteen
  holes — keep that row on ONE line, and re-measure at 320/375/390 with `Hole 18` if you
  touch the type, the button padding or the `PAR n · SI n` group.
- **The pulse is the save receipt.** Every tap writes `S.live` to localStorage before the
  screen redraws, and this is the only thing on the phone that says so. Don't make it a
  static label — a static label reads as decoration.
- **The hole strip is 18 bars**, always visible, tappable to jump (the old fold-away
  numbered strip and its `holesOpen` flag are gone). Solid = here; 72% = played at or under
  par; 40% = played over; 16% = unplayed; a burgundy inset marks a hole he wrote a note on.
  Eighteen targets across one phone cannot each be 44px wide — no arrangement of them can —
  so the strip is a **shortcut** with a 30px hit area and the 52px footer Back / Next
  buttons stay the primary way between holes. Jumping is a `render()` (a navigation); every
  chip tap is still a `rerender()`.
- **One section per question, and a section exists only once it can be answered.** `qRows()`
  is the single source of that order for BOTH layouts. The addition on Aug 27 is the
  **fairway, which now waits for a tee club** — where the ball finished is not a question
  until there is a shot to ask it about — and the tee section carries the line saying so, so
  the row can never look like something the app forgot to show. On a par 3 the green section
  reads **“Green · from the tee”**.
- **Chips light in one of two accents: green for a neutral or good outcome, burgundy for
  everything that costs strokes** — OB, a penalty, a green the drive took away, a conceded
  putt, and every miss direction (`bad` is the class that says which). The colour is a
  property of the ANSWER, not of the row. A suggested-but-unconfirmed tee club is still
  half-lit, now in the green accent, with `LAST TIME: <club>` in the section header — that
  distinction is what the whole driver-vs-mini comparison rests on, so never fill it solid.
- **Motion has two jobs and no more**: a section that has just appeared rises 10px over
  .26s, and arriving at a hole slides the whole card in from the right over .3s. Which
  sections were on screen last draw lives in the module variables `lvHoleSeen` / `lvSeen` —
  **not** on `S.live`, because nothing about an animation belongs in the round.
- **The logger still gets NO `fold()` sections.** It already hides what cannot exist yet;
  the hole-prep card's own collapse (above) is the one disclosure control on the screen.

### The hole screen fits on one screen (Aug 31 2026 — Jack's asks)

Jack, on a hole he had just finished: *"I have to scroll down for the hole 4 option."* Then
*"bring the collapsed hole prep back up since we have room now and put it above tee club"*,
*"all this can be moved to the bottom"* (the paragraph explaining the chips), and
*"make the header smaller"*.

**The order in `livePlay()` is now: header · prep · Full card/Quick view switch · the rows ·
Back/Next · Pause & Discard · the explainer paragraph.** Two of those moved and the reasoning
is worth keeping:

- **The prep goes ABOVE the rows**, which is where `styles.css` had always said it belonged
  (*"read with a club already in your hand, so it sits above the card and ahead of the
  taps"*) — the markup had drifted from its own comment. It also makes the `.lvseg` comment
  true again: the switch really does sit under the hole's prep now.
- **Back/Next moved above the explainer paragraph**, and the paragraph went to the very
  bottom. It is onboarding copy; after a few rounds it is just 97px between the card and the
  button he actually needs.

**THE FOLD IS THE POINT, and only a simulated phone can prove it** — the same trap as the
Today numbers block. Reordering alone left `.lvnext` 37–49px BELOW the nav; the space had to
come from somewhere, and Jack's answer was the header. What it bought, at 390px:

| | before | after |
|---|---|---|
| `.lvhr` (the `Hole N` row) | 88px — two lines | **44px — one line** |
| `.lvhead` total | 188 + 13 margin | **133 + 10 margin** |
| headroom under the nav | −49px (15 Pro) | **+21px** |

Everything else came from padding and gaps only — `.lvhead`, `.lvbars`, `.holeintel`,
`.lvseg` and `.lvfoot` each gave back 2–6px. **No chip, button or row lost height**: every
tap target on the screen is still ≥44px, which is asserted rather than assumed.

**One row is ~43px of fold, measured (Sep 8 2026).** Dropping First putt from the logger
bought back exactly that, and it is the cheapest headroom on the screen: at 390px with the
13/14 insets simulated, a finished hole went from 4px past the nav to 38px clear, and at
320px from 32px past to 10px clear. **A hole that carries a prep card still overflows** —
21px at 390, 49px at 320 — and that is pre-existing rather than new: the same hole measured
64px and 92px over on `main` before this change. The collapsed `.holeintel` card is the
difference. Do not spend padding chasing it; if it matters, it is the sticky-footer decision
below.

**What "above the fold" means here is QUICK VIEW on a hole he has finished** — that is the
screen Jack was on. Verified at 320/375/390 across the 13 mini, 13/14 and 15 Pro insets.
**Full card mode does NOT fit and is not meant to**: it is a full-height form, ~690px past
the fold, and no padding trim reaches that. If Next ever has to be reachable there too, that
is a sticky footer and a different decision — do not try to win it back in padding.
(The FINISH screen took that decision on Sep 12 2026 and the offsets it measured are
in *Finishing is not saving* below — but that screen is a form you scroll, not a
screen that has to fit, so it settles nothing about this one.)

**The pre-existing bug this turned up**: `.lvgrid` used plain `1fr` tracks, which floor at
the chip's min-content width, so a wide club abbreviation in a 5- or 6-up row pushed the last
chip past the viewport and scrolled the whole page sideways at 320px. Now `minmax(0,1fr)`.
It was on `main` before any of this — found only because `documentElement.scrollWidth >
innerWidth` is on the standing check list, which is exactly why that check is on the list.

### Finishing is not saving (Sep 12 2026)

The review screen is reached by `Finish`, and it looks like the end of the round — so it
reads as one. It isn't: the round stays in `S.live` until `live-save` pushes it onto
`S.rounds`, and that button used to be the LAST thing in the form card, under the tee
chips, the rating fields, the differential line, the trouble chips and the notes box. About
a screen and a half down a 390px phone. Jack finished eighteen, reviewed them, and left the
card unsaved while Coach still read *2 live rounds* — which is how the bug was reported,
because nothing on any other page says a draft is open.

**The save is a sticky bar now (`.lvsave`), pinned above the nav for the whole review.**
Three things about it worth keeping:

- **Sticky, never fixed.** It stays in the flow, so at the end of the page it settles above
  the explainer card instead of floating over it, and no view needs a matching scroll
  padding to keep its last card reachable. The bottom offset is the nav's own clearance —
  `84px + inset`, the same figure `body` already reserves — and **night mode needs its own**,
  because that nav floats 10px off the bottom edge and spends only HALF the inset
  (`94px + inset/2`). 8px clear of the tab bar in both themes at 320 · 375 · 390.
- **The caption is the fix, not the pinning.** *"18 holes logged — not saved until you tap
  this"* is the sentence that was missing; a button he can see but reads as optional would
  have failed the same way.
- **A pinned bar covers the tail of the form, and that is the cost.** The notes box sits
  26px behind it at one scroll position, clear by 36px at the end of the page — nothing is
  unreachable. `scroll-margin-bottom` on those fields does NOT fix the 26px and was taken
  back out: a browser only honours it when focus actually triggers a scroll, and a
  partly-visible field triggers none. **A rule that cannot fire is worse than no rule** —
  it reads to the next person as a solved problem. The iOS keyboard is not this case
  either: a sticky bottom offset is measured against the layout viewport, which the
  keyboard does not shrink, so the bar goes behind the keyboard rather than over the field.

**And the diagnosis is worth more than the fix, because this will be reported again as "the
app lost my round".** It never has. Two things say so without touching the phone: Today's
round button reads **Resume round** while `S.live` exists, and `coachSince()` names his last
round off EVERY card in `S.rounds`, hole array or not — so a saved round always appears
there. Read those two before touching any counting code; the count was right both times.

### A note on any hole (Aug 19 2026)

Jack asked to be able to write a note on **any hole**, the way he already could at the end
of a round. The live logger's Note row does it: one chip (`＋ Add a note`) that opens a
textarea, saved to `h.note` on **every keystroke** — same reason every chip tap saves, iOS
kills suspended PWAs — plus `syncHoleNote()` on every way off the hole. `noteOpen` is UI
state on `S.live` and never reaches the card.

Two things this preserves. **The logger stays thumbs-only by default**: the keyboard is
opt-in, one tap away, never in the way of the chips. And **the textarea is 16px** like every
other form control — see the iOS auto-zoom rule below; do not shrink it.

A noted hole is marked with a dot on the jump strip and a ✎ on the scorecard, and the notes
themselves render as their own block — on the finish screen before he saves (so he can go
back and edit any of them) and on the round card afterwards. **This is the only part of a
card that remembers *why*; everything else records *what*** — so it is worth reading before
the analytics when a round is being discussed. Feed entries can carry a hole `note` too, via
`round` or `round-update`'s per-hole merge.

**Notes are CARRIED, never PARSED (standing rule, Aug 20 2026).** A note is free text, so
nothing in the app scans it for keywords — no note ever produces a finding, changes a number,
pre-ticks a trouble, or matches a lesson, and none ever should. That road is inference wearing
a measurement's badge, which is precisely what `EV_RANK` and *film is king* exist to stop.
The countable version of "why" already exists and is deliberately a **fixed vocabulary**:
`TROUBLES` on the finish screen and `MENTAL_TRIGGERS` on a debrief. Prose stays prose.

What a note gets instead is **delivery** — it is handed back wherever it answers something
the numbers can't, joined on the hole it was written about:

- **`holeRecord()` carries `notes[]`**, so the live logger prints *Wrote* under *Last* on the
  hole card. Standing on the 7th tee he gets his own words from the last time he stood there.
  This is the highest-value one: it needs no memory and no scrolling.
- **`scoreStats()`'s `spots` carry `notes[]`**, so the worst-hole finding quotes what he wrote
  on those plays rather than leaving the number to speak alone. A round's blow-up list does
  the same per hole.
- **Scores ends with *What you wrote on the course*** — every hole note across every card,
  newest first, tappable through to its round. Before this a note was only visible inside the
  one card it was written on, which made the field that records *why* the hardest thing on the
  page to find.

So a new place for notes is a **join**, not a scan: find the holes a finding is already built
on and quote them. Anything injecting note text into a tip `b`/`h` must `esc()` it — those
fields render as raw HTML.

### The prep loop, closed (Aug 20 2026)

The per-hole plan notes had the same problem one rung up, and worse: they were the biggest
**write-only** file in the app. They travelled one way — onto the tee, via `briefHole()` —
and nothing ever came back to ask whether the call was taken or whether it worked. The
record fed the plan (`holeRecord()` prints his history on the hole card); the plan never fed
the record. `courseShape()` was the only thing that read a plan's prose at all, and only to
describe the course on the cheat sheet.

**`planHeld(r)`** joins a played card to the plan covering that course and renders *How the
plan held up* at the bottom of the round card: per hole, what the plan called, what he hit,
where both shots finished, what it scored. Three rules hold it honest:

- **It counts the fields, never the prose.** Only `club` and `avoidDir`/`avoidOn` (above)
  feed the two rates — took-the-call, and did-the-warned-miss-happen. The plan's words are
  quoted beside the result, which needs no interpretation. Same rule as a hole note:
  **carried, not parsed.**
- **A plan only marks a round it PREDATES**, by its feed-id date vs. the round's. The
  Sterling Farms standing plan was written Aug 12 largely from the Aug 12 card, so that
  card renders as *what it was built on*, not as a test of it. Grading a plan against the
  round it was derived from is marking your own homework, and the block says which it is.
  **A FEED ID CARRIES A DAY, NOT A TIME, so SAME-DAY is a third case and it has to say so**
  (Sep 12 2026). A plan written that morning off research and one written up that evening
  off the card are identical to `planWritten()`, and the first Fairchild Wheeler round
  proved it: the Red plan was written before Jack teed off, and his card told him it was
  built *"from this round among others"*. Not grading it is still right — under-claiming is
  the safe way to be wrong — but the SENTENCE was asserting a provenance nothing knows.
  `planHeld()` now returns `sameDay` and `undated` beside `retro`, and the card states the
  limit instead of inventing a source. **The behaviour was never the bug; the copy was** —
  when a guard fires on a heuristic, check that what it PRINTS is only what the heuristic
  actually established.
- **No Coach tip fires off it.** One round is not a sample, and "the plan held" is exactly
  the sort of claim that would harden into folklore. It stays descriptive on the card until
  there are repeat rounds at a planned course to compute over.
- **ONE LINE PER SHOT, and the result sits UNDER the plan rather than beside it** (Sep 12
  2026 — Jack: the finished column was "not easy to scan and read"). Three columns now:
  hole · the plan then what happened · score. Inside the middle cell the plan's words sit
  above a dotted hairline and the shots below it, one line each — `TEE` with the tee club
  and where that ball finished, `GRN` with the approach club and the green result, each
  behind a **rail coloured by the ANSWER** (green cost nothing, burgundy did), which is the
  live logger's own rule. A **`!`** marks the finish the plan warned about, because that is
  the most informative cell in the table and must not rely on a reader noticing a shade. A
  par 3 gets ONE line, since the tee shot IS the approach — an empty fairway slot printed a
  dash, and a dash reads as data the card is missing rather than a question the hole never
  asked. `Dead` is a tee shot that left no play, the word the off-the-tee club table already
  uses.
  **THE FIRST CUT GAVE THE SHOTS THEIR OWN COLUMN AND IT WAS WRONG — measure the TABLE's
  HEIGHT, not just whether anything wraps.** A nowrap block needs about 135px, and on a
  phone the only place that width can come from is the prose column beside it, so the plan's
  words wrapped harder and every row grew: the table went from 2528px to **3365px at 320**
  and 1691 to 1855 at 390. Zero wrapped lines and a worse page. Stacked it is 1835 at 320
  and 1600 at 390 — **shorter than what it replaced at all five widths** (320 · 360 · 375 ·
  390 · 430). A column that cannot wrap does not save space; it moves the cost somewhere the
  wrap check cannot see.

Consequence for writing plans: a hole note with no `club` and no `avoidDir` is unmarkable
forever. Fill them in wherever the call genuinely names one — and leave them off where it
doesn't, because a padded field is a false record, not a fuller one.

### His own club call on a plan's hole (Sep 12 2026)

Jack: *"allow me to go in and alter a round prep plan within the app if I like different
clubs for different spots."* The picker is the easy half. **The hard half is that a plan is
FED, and the feed re-sends a plan WHOLE under a new id every time a word of it changes** —
so an edit written into the briefing object would be wiped by the next push of that plan,
silently, which is the one outcome that makes the feature not worth having.

- **`S.planCalls` is keyed by the plan's `course`**, not by its feed id. That key is chosen
  rather than convenient: `applyFeed()` dedupes an undated briefing on `course` ALONE, so it
  is already a plan's primary key — an override filed under it survives every re-send and
  lands on whichever version is live. **Verified by simulating the next push** (same plan,
  new id, new focus) and confirming the call held; do that check again if this store ever
  moves, because nothing else in the app would report the loss.
- **`briefHole()` is the ONE merge point**, which is what stops the tee and the plan page
  from disagreeing: the live logger, the plan's own hole table and `planHeld()` all read a
  hole through it. `holeRows()` is the matching rule for rendering, so neither screen can
  drift from the other on how a call is labelled.
- **It overrides the CLUB and never the plan's words.** `play` still renders, relabelled
  `Plan` and dropped to the quiet `.was` row under his call — the carry ladder's rule
  (*"yours 230 · the bay says 241"*), because a plan whose reasoning has been deleted is one
  he cannot re-argue on the next trip round.
- **The collapsed prep card has to lead with HIS call.** Shut is not empty (see *The hole's
  prep collapses*), and the line it keeps is the one to act on — so once he has overruled a
  hole, the default state on arrival must say his club, not the one he rejected.
- **A call reaches the tee on a hole the plan never described.** Those are the holes he is
  most likely to have his own view about, so an override with no plan hole behind it
  synthesises a note rather than falling through `briefHole()`'s "did the plan say anything"
  guard.
- **`planHeld()` then grades against HIS call, which is right and has to be said out loud.**
  That is the call he carried to the tee, so the took-the-call rate should measure it — but
  the moment the page still calls it the plan's, the number is laundering his own pick into
  the plan's record. The bullet names how many of the counted holes were his.
- **Selecting a club is a GREEN chip, not burgundy.** The first cut used `.chip.on`, which is
  burgundy — the app's colour for a thing that costs strokes (see the live logger's rule: the
  colour is a property of the ANSWER). Picking a club costs nothing.
- `planPick` is a module variable like `drillTag`, cleared by navigating off the plan: an
  open picker is a question asked once and nothing about it belongs in the record.

### Hole data outranks a stats snapshot

An extension of *film is king* to the numbers: a hole Jack recorded himself is **measured**,
a pasted GHIN average is **summarized**, a feel is **feel**. This works two ways:

1. **Ranking.** Every tip carries an `ev` provenance — `live` (cards he logged in the live
   logger, on the hole) → `round` (any other hole-by-hole card) → `bay` (a launch monitor:
   radar-measured club delivery and ball launch, indoors, off a mat — added Sep 11 2026)
   → `measured` (5-ft tests, filmed faults) → `snapshot` (pasted GHIN summaries)
   → `self` (his own post-round debrief, the Mental tab's only witness for what a card
   can't see), ranked by `EV_RANK` and badged in the UI by `evTag()`. Coach sorts severity first, then
   evidence, so the warnings still lead but his own rounds speak before a season average
   somebody else computed. **Any new tip must carry an `ev`** or it sorts as a snapshot.
2. **Suppression.** Once the hole-logged sample is real (36+ recorded greens or putting
   holes), `statTips()` stands its snapshot versions of the approach-miss and three-putt
   findings down and the live ones speak instead — see its `live` argument.

Don't reintroduce a snapshot claim the hole data now answers better; do keep saying which
one a number came from.

### Live rounds take precedence over everything (standing instruction, Aug 19 2026)

Jack's words: *"I've started adding the live rounds to the app — make sure those take
precedence for everything. That's the best info we have right now to go off of."* A card
logged in the live logger was recorded **on the hole, between shots, with the bag he is
playing today**. Nothing sits between the shot and the record. Every other card — typed up
afterwards, fed in from a GHIN summary — is the same shape of data one remove further
away. So `live:true` is not a decoration; it is the top of the evidence stack, and four
things enforce it:

- **`EV_RANK` puts `live` above `round`**, so live findings lead every ranked list (Scores,
  Coach, Mental) and wear the strongest badge.
- **`scoreTips()` computes from the live cards ALONE wherever they can carry a finding.**
  `holeTips(st, EV)` makes every hole-derived finding out of whatever set of cards it is
  handed, and each one carries a stable **`key`**. `scoreTips()` runs it twice — once over
  the live cards, once over all of them — and the live version of a finding **replaces**
  the all-cards version rather than sitting beside it. Where the live sample can't clear a
  finding's own gate yet, the full sample still speaks and the badge says `from your rounds`,
  so preferring the better evidence can never *lose* a finding: the worst case is the answer
  he already had. **A new hole-derived finding must be added inside `holeTips()` with a
  `key`**, or it will render twice once he has a live sample.
- **The GHIN claims stand down at a live-only bar.** `statTips()`'s approach-miss and
  three-putt findings retire at 36 recorded holes as before, *or* at **14 live-logged ones**
  — most of one round he tapped in himself. Only suppress a snapshot claim the live version
  genuinely answers: the blow-up claim fires at 15% while its live twin needs a 25% share of
  strokes lost, so standing that one down would delete a finding rather than replace it.
- **A feed entry never overwrites a live card.** See `round-update` above: on `live:true` it
  fills gaps only, unless the entry says `"force": true`.

Two more places live wins, both in `app.js`: `newestLiveFirst` sorts the logger's par /
stroke-index / tee-club prefill so a live card beats a fed one of the same date, and the
Scores round list badges every live card so it is obvious at a glance which data is which.

The honesty guard that makes all of this safe: **`evOf()` claims `live` only when the live
cards really do carry the sample** — a round's worth, and at least half of what was counted.
A badge saying "you logged this live" over a number mostly made of fed-in rounds is exactly
the laundering the evidence ranks exist to prevent.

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

### Re-rendering must not move the page — or close what's open

`render()` resets scroll to the top — that's right for navigation. `rerender()` **preserves
the scroll position**, because redrawing the view you're already on is an update, not a
navigation. Every chip tap in the live logger re-renders, and jumping to the top each time
made scoring a hole mean scrolling back down six times. Use `rerender()` for in-place
changes and `render()` only when the user has actually gone somewhere (including moving to
the next hole, which is a navigation).

Same rule for **open `<details>`**: `render()` replaces the view's DOM, so a section he had
expanded snapped shut on every in-place update — which on the drill bench meant logging a
drill collapsed the drill he was reading. A `rerender()` now restores the open/closed state
of any `<details>` that carries an **`id`** — **both ways** as of Aug 27 2026, because a
section that defaults open (every `fold()`) would otherwise spring back open on the next
in-place update, so folding the scorecard away and then tapping anything else undid the
fold. Give an item disclosure an `id` if it should survive an update. As of v199,
page-level sections also persist across navigation and reload in the separate
`caddiehq_section_folds_v1` UI key. This covers enhanced h2 sections and native section
panels, while individual club/shot rows and "read more" text retain the DOM-only rule.

### The page paints under the notch, so every edge claims its own inset (Aug 30 2026)

`index.html` sets **`viewport-fit=cover`**, which is what lets the nav's background reach the
bottom of the screen — and it also means iOS stops reserving the status bar and home
indicator for you. Every top and bottom edge has to claim its own `env(safe-area-inset-*)`.
The bottom was accounted for from the start (`body` padding, the nav, the sheet, the cheat
bar); **the top never was**, so on the installed PWA the clock sat on top of the masthead
strapline for weeks. `.hero` — and `body.lvfocus .hero` — now pad by
`calc(20px + env(safe-area-inset-top))`. Add a new fixed or full-bleed edge and it needs the
same. Note these read as `0` in a desktop browser, so a local check can never catch this
one; it is only visible on the phone.

Two related mitigations shipped alongside, for a scrolling glitch Jack reported where the
page shows through past the tab bar. Neither is reproducible in desktop Chromium — the nav
is pinned at every scroll offset there — so both are standard iOS fixes applied on the
symptom, and they are **unconfirmed**: `overscroll-behavior-y:none` on `html`/`body` (the
rubber-band bounce drags fixed children with it on iOS and shows the page past its own end)
and `will-change:transform` + `backface-visibility:hidden` on `nav` (iOS repaints a fixed
child in step with the scroll rather than ahead of it, so a fast flick leaves the bar
lagging). If it recurs, the next thing to establish is **installed PWA vs Safari** — in
Safari the strip under the bar is Safari's own translucent toolbar with page content behind
it, which is expected behaviour and not this bug at all.

### Form controls never go below 16px (Aug 14 2026)

iOS Safari **auto-zooms the whole page** when you focus an `input`/`select`/`textarea` whose
computed `font-size` is under 16px, and it never zooms back out. The base rule in
`styles.css` was 14px, so starting a live round — where the first tap is the Course box —
zoomed the phone in and left it that way for all eighteen holes. The base is now **16px**;
don't lower it, and don't set a smaller inline `font-size` on the narrow numeric inputs
(carry ladder, gap matrix) either. The other "fix" for this — `maximum-scale=1` on the
viewport — is worse: it disables pinch-zoom everywhere in the app. Checked at 320px, the
narrowest phone: the tightest row (Tees · Rating · Slope) still fits at 16px.

### A wide table scrolls in its own box (Sep 8 2026)

A table cannot shrink below the sum of its columns' min-content widths — it overflows its
card and **takes the whole page sideways with it**. *Every round* is six columns, several
of them set by their HEADER rather than their data (SCORE and PUTTS hold two digits), and
it was 321px of minimum inside a 256px card at 320px.

**`.tscroll` marks a table as wide**, and does two things that are both needed. It scrolls
the table inside its own box, so nothing the player types can move the page again — that is
insurance that holds whatever the data is. And at ≤430px it buys the row about 65px so the
insurance almost never has to pay out: cell padding halves, the headers give up their
tracking, and *Every round*'s `▸` caret goes (its cell is `nowrap`, so the caret was setting
that column's minimum, for an affordance the caption underneath already states in words).
**Tracking, never type size** — the same trade the nav and the `.stat` labels already make at
320, and these read small enough already. Scoped to `.tscroll` rather than to every table,
because the other fourteen fit at 320 with room to spare.

**`overflow-wrap:anywhere` on any column holding text the PLAYER typed** — `.rtxt` on the
course and tee cells, and the round card's own `h2`. Nothing breaks while there is slack; it
bites only when the row genuinely cannot fit, which is what stops one long name from setting
a floor under the whole table. (`min-width:0` on the container is not the same thing: it lets
the BOX shrink, not the unbreakable word inside it.)

**The mistake worth not repeating: the first cut scoped the trim to ≤360px "so nothing
changes on a 375 or 390, where every table already fits."** That was reasoned, not measured,
and it was wrong — 375 was 10px over and 390 fit by five, which is not a margin. **Measure
every phone width you claim about.** 320 · 360 · 375 · 390 · 430 is the sweep, and it is
cheap once the harness is up.

### The numbers on Today (Aug 30 2026)

**v117 (Sep 18 2026): `theNumbers()` is mounted on Today again.** v116 took it
off and left a single scoreboard card; that was the thinning pass, and it
shipped with the Scorecard Heritage stylesheet deleted, so the page Jack
designed was gone twice over. Restored. The Numbers Index is still the
searchable catalog — add a figure to `numbersCatalog(S)` as well as to this
block, rather than replacing the tiles. The rules below still govern how
those numbers are *computed and labelled*.

**Everything Today counted, under one heading**, in one block: a thin row of four stats —
**courses · handicap · scramble · up & down** — over four tiles in the order a hole is
played — **last score · off the tee · irons · putting** — and one paragraph under the lot.
They were three separate blocks with the start-round button between them until Jack asked
for one. Between the row and the tiles all four parts of the game are covered: the tiles
carry off-the-tee, irons and putting, and `up & down` is the short game.

**v172 adds the indoor GAME record Jack meant by Bay stats.** `indoorGameStrip()` sits after
the outdoor provenance and before the Bay delivery strip. It prints one sourced row per full
simulator recap rather than pooling them: course + score, TrackMan FIR as **Off tee**, GIR as
**Into green**, TrackMan scrambling as **Up & down**, and recap putts per hole. Ballybunion,
Spyglass and Hazeltine are the three populated rows. Scramble here is TrackMan's standard
missed-green save measure, not Jack's custom outdoor missed-fairway `scramble`; auto-finished
putting is scoring context, never putting-skill evidence. A round missing a structured recap
field stays out rather than having one inferred from its shot list. Hazeltine's already
transcribed 11/14 FIR, 5/18 GIR, 3/13 scramble and 1.6 putts/hole are structured by the new
append-only correction entry so existing phones receive them. Rows stay separate because
Ballybunion's TrackMan and companion scrambling sources conflict. The strip opens Indoor
Days; it never enters `areaCards()`, handicap, outdoor percentages or playing carries.

**v170 adds the Bay window Jack expected here.** Under the outdoor tiles, a compact full-width
strip reads the latest reviewed full-day range cohort: usable shots, distinct club coverage,
shot-weighted mean path and shot-weighted mean face-to-path. It uses `bayDayData()` — the same
cohort as the full-day Bay review — so missing-distance rows and clear mishits stay excluded
and same-club blocks stay combined. Its date is the latest Swing bay date, and the whole strip
opens Game → Sessions → Cumulative for the planning view, club histories and exact evidence.
This is an indoor evidence window, never another source for `areaCards()`, handicap, outdoor
percentages or playing carries. If the latest record predates full-day review support, the
fallback reads only that record's retained shot rows and says no more than they supply.
The v170/v172 browser test now asserts both strips, their 320/390px width and the Bay
tap-through, but Chromium was not installed in the Sep 23 workspace, so the automated visual
run remained unavailable; the Node render test covers all three indoor rows, exact sourced
figures, populated Bay markup, no `NaN`, and both navigation targets meanwhile.

**The block says WHICH CARDS it read, and that line is not decoration.** `areaCards()` flips
the whole sample from every card to the **live cards only** the moment 18 live holes exist,
so finishing one round he logged himself moves every number here at once — by design, and
correctly. Coach has always announced that; Today did not, and shipping these numbers without
it is exactly how Jack came to ask why they had all changed since the last update. **A number
that moves for a good reason still has to say what the reason was** — put the provenance line
on the block, not just on Coach, any time these numbers are rendered somewhere new.

**`AREA_LAB.app` is "Into the green", not "Irons"** (Jack, Aug 30 2026). The area was named
for the club usually in hand, but it is every shot AT a green — a wood into a par 5 and a
wedge from 90 are both in it, which the by-club breakdown made plain the moment it rendered a
Woods row under a heading saying Irons. **Renamed in `AREA_LAB` rather than on Today**, so
Coach and Today stay one vocabulary instead of growing a second name for one number; it also
matches `clubTables()`, whose table has always been "Into the green · by club". When a label
turns out to be wrong, fix it at the shared source — a local override is how one number ends
up with two names.

**It is a READER, never a fifth tally.** Three tiles and both recovery stats come from
`gameAreas()` / `scoreStats()` / `shortGameStats()` through **`areaCards()`** — the card-set
choice extracted out of `coach()` so Today and Coach cannot quote different percentages for
the same rounds. The **labels come from `AREA_LAB`** and the value line is formatted exactly
as Coach formats it: a tile saying "Greens hit" over the figure Coach calls "Irons" is how
one number quietly becomes two.

**`scramble` and `up & down` are a pair, and the paragraph says so because the words do not.**
Jack's definitions, in his words: *"up and down is near green, scramble is errant drive safe
percentage."* One question asked about two different mistakes — did he save the hole from off
the **fairway**, and from off the **green**. His `scramble` is **not** the standard golf usage
(which is up-and-down), which is exactly why the line under the block spells both out rather
than trusting the labels to carry it. Each counts where its own hole tally already lives —
`scoreStats()`'s `fw` and `shortGameStats()` — as the same pair with the same meaning:
`saved` = par or better, `bogey` = par or bogey, **nested** so the two can never drift apart.
Never in a second pass: a scramble rate that disagreed with the fairway percentage beside it
would be worse than not having one.

**A tile may carry a SECOND, smaller number (`.stat .sv`) that qualifies its headline one.**
That is Jack's fix for the two-handicaps problem and it generalises: `handicap` and
`est. index` are two readings of one thing, and as equal tiles they read as a contradiction
rather than as a figure and the app's own estimate of it. **Subordinating one says which is
which in a way no amount of prose underneath can** — the first attempt put the index in the
paragraph below and he sent it back: he meant a smaller number in the same card. So a
qualifying number goes in the tile, small and mono; the paragraph below is for what a number
MEANS, never for more numbers.

Both recovery tiles carry one (`63% bogey`, `75% up & 2`), and that pairing earned its place
immediately: up & down reads `0/12`, which looks like nothing is ever saved, while the tier
under it says 9 of those 12 still came in at bogey — three got worse, and that is the real
damage. **A headline with no tier under it can be true and still leave the wrong impression.**

**A `.stat` may be a link** (`.stat.opens` + `data-action="go"`) — Courses opens the course
list. It stays a `div` rather than a `button` because it sits in a grid beside stats that are
not tappable and has to line up with them exactly.

What the three retired tiles were is worth keeping, because each was live for weeks before
anyone looked and each failed differently:

- **5-ft makes** read `— · needs 2+ entries`. A mat test he has run once, so the tile leading
  the page had never once shown a number. A tile whose empty state is its normal state is
  worse than no tile. It was in the stat row **as well**, blank there too — when you retire a
  dead metric, grep for it: the same number is usually rendered twice.
- **Carry ladder** was a *fact about the bag*, not a result — the top of the ladder does not
  move between rounds, and it already lives on Bag.
- **Conditions** was the weather card immediately above it, restated and smaller. Jack caught
  it the moment the swap put the two adjacent, which is the transferable lesson: **a
  duplicate is invisible until the two copies are next to each other.** When you move a
  block, check what it now sits beside.

A tile with no data renders a dash and says what would fill it — never a zero and never a
hidden tile, the same reason `sortCourses()` puts nulls last: absent and zero are different
claims.

**All three rate tiles break down** (Jack's ask, Aug 30 2026), in the room the tiles already
had. Both read `scoreStats()`'s `tee` / `app` maps — the same maps behind the full
tables on Rounds, so a tile and that table can never disagree about a club.

- **Off the tee** — one row per club, by fairway rate, capped at four. **Par 3s are excluded
  for free rather than by a filter**: `fwN` only counts a hole that recorded a fairway, and
  `fw` is omitted on par 3s by design, so a club used only off par 3s has `fwN === 0` and
  never appears. Jack's words: *"any club I'm hitting on par 4 or par 5s — not par three
  clubs, those are in greens hit."*
- **Into the green** — grouped, and **the union is the point**: a shot at a green lives in `app` on a
  par 4 or 5 and in `tee` on a par 3, where `TEE_OWNS` hands the green to the tee club because
  there the tee shot IS the approach. Reading only `app` would silently drop every par 3.
  Nothing double-counts — a tee entry earns `girN` only on a par 3.
- **Four buckets in club order** — `Woods · 2i–5i · 6i–PW · 50–60°`, a fixed ladder
  (`APPROACH_ORDER`) like `PUTT_DIST`, never sorted by volume. Long and short irons are split
  because they are not the same shot: a 4-iron from 200 and a 9-iron from 140 have no business
  sharing a hit rate, and lumping them hid the comparison the row exists to make. A bucket with
  no attempts does not render, so **Woods appears by itself the first time he goes at a green
  with one** and is invisible until then.
- **The PW is counted with the IRONS (`6i–PW`) — Jack's call, asked rather than guessed.** It
  is genuinely ambiguous (part of the KING TEC iron set, and the 44° anchor of the wedge
  ladder), which is exactly why it was worth one question: the wrong choice would have looked
  precisely as authoritative as the right one.
- Rows are labelled by **range**, not "Irons"/"Wedges" — they are a breakdown of the tile
  above, not a competing name for it.
- **Putting** — **`1-putt` · `2-putt` · `3+ putts` as a share of the holes played, then
  `Given`**, with the ranges he has holed from in the tile's top-right corner (Jack's ask,
  Sep 8 2026: *"where I put the red line we can putt make stats. % of makes that are given
  and then each distance range"*). The headline above them is putts a hole.

  **THE CORNER IS FREE HEIGHT, AND IT IS THE ONLY ROOM LEFT ON THIS BLOCK.** `numTile()`'s
  optional `aside` puts a block beside the label and the number, where every tile already has
  dead space as tall as label + value + caption — about three lines. Anything taller pushes
  the tile down and belongs in a row instead, and there is no row to spare (below).
  `puttMadeAside()` renders one line per range with a make in it and nothing for a range
  without, the same rule the approach buckets follow, so it is exactly as long as his record is.

  **`Given` IS TAKEN OVER THE HOLES THAT RECORDED AN ENDING, NEVER OVER THE HOLES PLAYED.**
  `known = distN + gim + lagIn` — he tapped a made distance, or he tapped Given. Jack, on
  approving this: *"First live round didn't have putts made tracking I don't think. Don't let
  that ruin the stats."* He was right and it would have: a round logged before he was tapping
  either chip carries putt COUNTS and says nothing about how a hole ended, so a denominator of
  `P.holes` would have filed eighteen unrecorded holes as concessions and printed a number far
  too high. **A hole reaches this row by carrying evidence, never by failing to** — the same
  rule the 171% bug bought, and the reason a round that recorded no endings cannot move the
  figure at all. Where `known` is smaller than the holes played, `gameAreas()`'s putting read
  line says how much smaller.

  **`Longest made` came out with this**, and not only because the range list ends with it: it
  was the row the corner block traded for, and its label was being ellipsised to *Longest mad…*
  on a 13 mini. A four-row tile has no room for a fact stated twice.

  **It replaced a tile that read 100%.** It led with the share of lags finishing inside three
  feet, and on his first two live rounds that came out 15 of 15 — because 12 of those second
  putts were **conceded**, and a conceded putt is inside gimme range by definition. The figure
  was arithmetically right and measured his partners' generosity as much as his pace. **A rate
  that can only land near 100% is not a measurement**, and the fix was not to reweight it: it
  was to lead with counts, which cannot be flattered, exist from the first hole, and move with
  every one after. Where that proximity share still appears — `holeTips()`'s `putt-lag` and
  `puttDistTable()` — it now names how many were conceded rather than holed.

  The rows are a share of **holes played**, not of holes he putted on, so a hole he chipped in
  is correctly none of the three and the three need not sum to 100. Chip-ins are named in the
  read line rather than given a row of their own, because of the budget below.
- **FOUR ROWS IS THE PUTTING TILE'S WHOLE BUDGET.** The two bottom tiles share a grid row, so
  the taller one sets its height, and Into the green already runs to four. Each extra line
  costs the block about 18px and the 13 mini is the model that decides it. The first cut of
  this had eight rows and put the block 28–63px past the tab bar on **every** phone. So the
  counts take three rows and `Given` takes the fourth; **the make distances cost no row at
  all**, because they went into the corner instead (above). Putting the ranges in rows and
  `Given` in the corner is the more readable arrangement, and it was measured before it was
  rejected: the tile goes 144px → 171px and the block ends **11px past the tab bar** on a 13
  mini. The full distribution still lives on the round card and in *Putting · by distance*,
  where there is room to split it by one-putt versus lag.
- **One row is not a split**, in the two club breakdowns: it would restate the headline
  underneath itself, so they guard on `< 2` rows. The putting rows are a fixed three and do
  not need the guard.
- **Putting's empty state is an instruction, not a blank** — and it takes the SAME one line
  the row it becomes will take. It was a wrapping `.tcr.tcnote`, which ran to three lines and
  made the **no-data case the tallest one on the page**: a tile with nothing in it was pushing
  the block past the tab bar. Jack's words were "add it for once we start getting that stat",
  and a tile with an unexplained hole in it teaches nothing — but an empty state still has to
  fit the budget the full one does.

**THE BANDS EVERY TILE HAS GO FIRST AND ADJACENT; THE OPTIONAL ONE GOES LAST.** Both grids
follow it — `.stat` is value · label · `.sv`, `.charttile` is label · value · `.sub` ·
`.trend` — each a flex column with only the LAST, optional band pushed down by
`margin-top:auto`. Putting the universal bands adjacent aligns them by construction, and it
survives a label wrapping to two lines.

Both halves of this were learned by getting them wrong, an hour apart, and both are worth
keeping:

- **Stacking and hoping.** Courses had no `.sv` then, so its label sat a whole band higher
  than its neighbours' and the row read as four cards at three heights. (It carries one from
  Sep 8 2026 — how many of his courses have a card on file — so that row now happens to be
  four of four. The rule below is what keeps it safe when the next tile has nothing to put
  there; it is not a rule that every tile must fill the band.) Round Scores' caption sat
  34px below Off the tee's because only one of them carries a sparkline. **Mixing tiles with
  and without an optional row is the normal case, not the edge case.**
- **Bottom-aligning the wrong band.** The first fix pushed `.charttile .sub` down, which
  aligned the captions and opened a 57px hole *between the number and its caption* on every
  tile with no sparkline — Jack's words were "now off the tee is screwed up", and he was
  right. **Slack belongs at the card's bottom edge, where it reads as nothing; slack in the
  middle of a stack reads as broken.** Only ever give `margin-top:auto` to the last child.

At 320px the `.stat` labels give up tracking rather than wrap ("UP & DOWN" is the longest),
the same trade the nav makes at that width. **A `.sv` that wraps there costs the whole block
11px**, because the row is only as short as its tallest card — "2 with cards" under Courses
did exactly that and became "2 logged". Measure a new band at 320 before shipping it.

**THE WHOLE BLOCK IS SIZED TO FIT ABOVE THE FOLD, and only a simulated phone can prove it.**
It ran 38px past the nav on Jack's phone while sitting 47px clear in desktop Chromium, because
`env(safe-area-inset-top)` (~59px) and `env(safe-area-inset-bottom)` (~34px) are real on an
iPhone and **zero everywhere else** — about 90px of the viewport that a local check cannot
see. To check a fold, inject `.hero{padding-top:calc(12px + 59px)}` and
`nav{padding-bottom:calc(10px + 34px)}` and measure the last tile's bottom against the nav's
top; verify across models, because the top inset runs 44–62px (the 13 mini is the tightest
viewport and the last to fit).

**PAIR EACH INSET WITH ITS OWN VIEWPORT — a 13 mini is 375×812, not 320 wide.** 320px is the
horizontal check (chips, tables, `documentElement.scrollWidth`) and belongs to a phone with
no notch at all; measuring a fold at 320 with a notch's insets invents a device and reports a
failure no one can see. Re-measured Sep 8 2026 on real geometries — 13 mini 375×812/50, 13/14
390×844/47, 15 Pro 393×852/59, Pro Max 430×932/59 — with the weather LOADED and a location fix
granted, which is the state Jack's phone is actually in: **3px on a 13 mini, 38px on a 13/14,
34px on a 15 Pro, 114px on a Pro Max.**

Those replace the 15/50/46 recorded here before, and the gap is the same trap as the one in the
next paragraph seen from the other side: **the weather card's EMPTY state is one line and its
loaded state is two**, so a fold measured on a fresh install is flattered by about 12px. The 13
mini has 3px. Treat that caption as full.

**MEASURE IT WITH LIVE ROUNDS SEEDED, NOT ON A FRESH INSTALL.** The tiles GROW as he logs:
the club and putting breakdowns only render once there are rows to render. Every headroom
figure before Sep 8 2026 was taken on a seed install with no live putting data, and on a card
that actually had some the block ran **8px past the nav on a 13 mini** — a fold that had been
signed off and had never been measured in the state Jack's own phone was in. Seed two live
18-hole rounds into `localStorage` and measure both states; a tile's empty state can be the
TALLER one (see *Putting's empty state* above), so neither state stands in for the other.

The space came out of **padding and gaps only — never type size**, since Jack had already said
these numbers read small. The masthead, the jump bar, the weather card, `.stat` and
`.charttile` each gave back a few pixels, and `.nums` (a wrapper on this block alone) closes
up its heading and its two grids because it is one subject, not three. That scoping is
deliberate: the same trim applied to every `h2` in the app would be a change to every page,
verified on none of them.

### Nearest first (Aug 21 2026)

Jack asked for the standing course plans to be ordered nearest to furthest, off the
location the app already asks for. Three pieces:

- **`S.here`** — his last position fix, `{lat, lon, ts}`, rounded to three decimals.
  `fetchWeather()` used to ask the phone for a position and throw it away; it now stores it
  with `setHere()` and, since Sep 8 2026, **reads it back rather than asking again** — see
  *Never ask for a position on your own initiative* below. `fetchHere()` asks for one on its
  own (the *Sort by distance* button) without pulling the weather down. **The sort is
  arithmetic on the phone** — nothing about where he is is sent anywhere for it, and that is
  worth keeping true.
- **`geo` feed entries** — a coordinate is a researched fact about the world, so it
  arrives the way a scorecard does and carries `place`, `src` and **`prec`**. `prec` is
  `exact` when it is the club's own coordinate and `town` when it is the town centre
  standing in for one; anything other than `exact` renders with a **`≈`**, because a
  placement is not a measurement.
- **`byDistance()` / `courseMiles()`** — great-circle miles, nulls last and stable, so a
  course with no coordinate on file **keeps its place at the bottom rather than
  disappearing**. `coursePlans().standing` is sorted, which means the live logger's course
  picker inherits the same order for free.

Two things the UI must keep saying: that the list is sorted and from when (`standingNote()`
prints the date of the fix), and that these are **straight-line miles, not drive time** —
an hour up the Merritt and an hour to the Cape are not the same hour. With no fix at all
the list renders in its original order with a button, never silently re-sorted.

**Every course on his list has a fix on file (Aug 21 2026)** — measured Sep 12 2026 in a
browser rather than counted from the feed: **50 courses, 50 fixes, none missing**, 15 of them
on the club's own coordinate and 35 on the town centre standing in for it. Note a `geo` is not
one-per-course: `courseMatches()` keys it on the name before the em dash, so the single
Fairchild Wheeler fix covers **both** its eighteens. Add a course and add its `geo` in the same
push: a course with no location is not broken, but it can only ever sit at
the bottom of a distance sort, and the sort is the reason the coordinates exist.

### Never ask for a position on your own initiative (Sep 8 2026)

Jack: *"I have to click allow for this all the time. Any way we can make it so once I click
it once it saves to memory."* The honest answer is that **the page cannot make a grant
stick** — whether "Allow" is remembered is iOS's decision, and for a home-screen web app it
frequently is not. What a page controls is the other half, and it is the whole of the fix:

> **The number of permission prompts IS the number of `getCurrentPosition()` calls.**

`fetchWeather()` was making one on **every open**. The weather went stale after thirty
minutes, the boot refresh fired, and it went straight back to the OS for a fix that was
already sitting in `S.here` on disk. Ten opens produced eleven prompts; the same ten now
produce one, and that one is the tap he made.

The rules that keep it there:

- **`askHere()` is the ONLY place in the app that talks to `navigator.geolocation`.** One
  call site is what makes "why is it prompting?" answerable by reading rather than guessing.
  `fetchHere()` and `fetchWeather()` both go through it.
- **Cache first, always.** `fetchWeather()` pulls the forecast at `S.here` and involves no
  permission at all. A coordinate rounded to 100m does not go off overnight.
- **Only a deliberate tap may reach the OS**, and there are three: the empty weather card on
  a device that has never given a fix up, `moved?` on that card, and the distance sorts. A
  boot, a re-render or a plain refresh must never ask. `if(!manual) return` is the guard.
- **Say when the reading is not from here.** The trade for not asking is that the weather
  follows his last fix rather than him. Invisible and harmless while the fix is today's, so
  the card says nothing; the moment it is older it names the day the fix was taken, with
  `moved?` beside it. `hereOld()` is the predicate.
- **That caption is a two-line budget, not a paragraph.** Naming the fix's day AND keeping
  "tap to refresh" ran `.wxc` to three lines on a 13 mini and put the numbers block 2px past
  the tab bar. The slot SWAPS — once the fix is stale, re-reading the weather at yesterday's
  spot is not the useful tap anyway. Measured on real viewports, not invented ones: see
  below.

### The rankings sort three ways (Aug 21 2026)

Jack asked for Courses to sort by rating, PR and distance. `COURSE_SORTS` / `sortCourses()` /
`courseSortNote()` do it, with the picked sort kept in `S.settings.courseSort`. Rating is the
default and what an empty setting falls back to.

The rules that make it safe to add a fourth:

- **Nulls go last, never to zero.** A course he hasn't rated is not a course he rated 0, and
  one with no score on file is not one he shot nothing at. `sortCourses()` puts every null at
  the bottom whichever key is picked, so a sort is only ever a re-ordering — nothing drops
  off the page for want of a value.
- **PR sorts on `coursePR()`, not on the typed field** (Sep 8 2026). A round he logged that
  beat his old PR is a fact the app can see, and a list sorting by the stale number while
  the row beside it printed the new one would be the worst of both. See *A round has to
  reach the handicap*.
- **Direction is per key**: rating counts DOWN from the best, a PR and a distance both count
  UP from the lowest.
- **`courseSortNote()` says which order the list is in**, and how many are sitting at the
  bottom for want of a value — the same rule `standingNote()` follows in Round Prep, and for
  the same reason: a list that silently re-ordered itself is worse than one that never did.
- **Distance degrades rather than failing.** With no `S.here` the list renders in its RATING
  order and the note says so, with a button that asks for a fix; picking *Nearest* with no fix
  calls `fetchHere(true)` there and then, so the chip is the request. Deny it and nothing
  moves.

### A round has to reach the handicap (Sep 8 2026)

Jack's instruction: *"Make sure the whole app is linked up so as the live rounds complete
the stats get updated. The today tab handicap and per shot stats and literally all we have
that can be linked should be."*

Almost everything already was — the tiles, Coach's areas, the miss maps, the worst-hole
table and the Mental tab are all READERS over `S.rounds`, computed at render, so a saved
round moves them the moment it lands. **Three things were not**, and all three failed the
same way: they were not stale, they were *unreachable*.

**1. The handicap.** A differential needs a rating and a slope, and `liveRound()` only ever
got them from an exact prior card at that course or from Jack typing two numbers he does
not know standing in the car park. So a round he logged himself scored, counted and coached
— and did nothing whatever to the estimated index, silently.

- `course-cards.js` cards may now carry **`tees:[{t,r,s,y}]`** — course rating and slope per
  tee set, **eighteen holes only**, same sourcing rule as the pars. Lakeside's five rows
  were already in the file's own comment, verified twice; they are data now.
- The finish screen renders them as **chips**: tap the tees played and rating and slope fill
  in. Then it says the **differential this card produces and where the index lands** —
  because a round that visibly moves the number is the entire reason for asking.
- A full card already saved without a rating gets the same chips **on the round card**, so
  backfilling is a tap rather than a job for the next feed push.
- **A nine-hole round is never offered them.** These are 18-hole ratings and a nine-hole
  differential needs a nine-hole one; offering them would put a wrong number into the index
  and it would look exactly like a right one.
- **`indexBasis()`** is why the estimate can no longer just sit there: Today's tile shows
  `N of 3 rated` where there is no estimate yet, and Rounds says how many cards carry a
  rating and how many full ones are missing one. An absent number that says why beats a dash.
- **`indexBasis()` HAS NO RECENCY WINDOW — every rated round counts, forever** (checked
  Sep 12 2026). That is fine while every card is recent and it is a trap the moment one is
  not: backfilling an old round WITH a rating puts years-ago golf into the estimate beside
  this month's, and the tile gives no hint that it happened. So **an old card gets logged
  without `rating`/`slope` on purpose** — it still gives `holeRecord()` his history on the
  hole, the worst-hole table and the miss maps, and it cannot reach the index. Only attach
  ratings to a card whose score you would want the handicap to reflect.

**The bug this turned up is the transferable part.** Lakeside's tee ratings had been in the
file since August and were invisible from the day the feed corrected its stroke index —
because a `layout` entry replaces the whole card, and that entry had no `tees`. A field can
be shipped, sourced and completely unreachable. When a feed type REPLACES a record, ask what
the replacement is silent about rather than what it says.

**2. The PR.** `c.pr` was hand-typed and never once compared against the cards he logs.
**`coursePR()`** reconciles them: the lowest typed number OR the lowest full card, whichever
is better, and the rankings sort by that. **His typed number is never overwritten** — courses
he played before this app existed have a PR and no card, which is exactly what a hand-typed
field is for — so where a card beat it the course says so and leaves his alone. A PR read off
a card is marked (`.prq`) so a number that appeared without him typing it can never look like
one he did.

**3. His record at a course.** `courseRecord()` — rounds played, best 18 and best 9 kept
apart (they are not comparable scores), average against par, last played — renders above the
fields on the course sheet, as a count on each ranking row, as a line on the round card, and
as `N logged` under Today's Courses tile. It is **read-only and never written back**: his
rating, PR and notes are his, and a derived number quietly overwriting one is how a
hand-typed field stops being worth having.

The rule the whole pass came down to: **a number this app puts on its front page needs a
route in.** Compute it, let the feed push it, or say what is missing — but never leave the
only remedy a to-do telling him to go and type it.

### Two rows, one course (Aug 21 2026)

`course-add` only dedupes on an **exact** name match, so a batch import is how the list grows
a second row for a course he had already typed himself — caught the day his round history
landed, where he had *Mammoth Dunes* and the import added *Sand Valley Golf Resort — Mammoth
Dunes* beside it. So when you push courses in bulk:

- **His spelling wins where he already has the row.** There is no `course-update`, so a
  `course-add` for a course he already has under another name cannot patch it — it can only
  duplicate it. Remove the import's row and put the `geo` on HIS name instead.
- **`courseDupes()`** flags the pairs on the Courses page and does nothing else. It never
  merges and never deletes: the rating, PR and notes on those rows are his, and picking
  between two of his rows is not a heuristic's job. Two courses at one facility are written
  `Facility — Course` and are never flagged against each other.

### Two eighteens, one facility (Sep 12 2026)

`Facility — Course` had never actually been exercised until Fairchild Wheeler, which is 36
holes as **Black** and **Red**. Writing a standing plan for each exposed that
`courseMatches()` strips an em-dash suffix on **BOTH** sides, so every plan at a facility
matches every round at it. That tolerance is correct for an **event** suffix — "Beekman Golf
Course — Scramble" is a plan for a round logged as plain "Beekman Golf Course" — and wrong
for two different golf courses.

**So wherever a match picks ONE THING TO SHOW HIM, an exact name wins outright and the
tolerant set is only the fallback.** `preferExact(list, name, of)` in `app.js` is that rule
in one place; it narrows and never widens, so with no exact hit every caller behaves exactly
as it did before. Three callers, and each was really broken:

- **`liveBriefing()`** — the serious one. With both plans matching, the winner was
  `all.find(b => !b.date)`, i.e. **whichever applied first**. Driven in a browser on the
  pre-fix build: a round started on the Red was served the **Black's** plan on all eighteen
  hole screens. A wrong tee call that looks exactly like a researched one is the whole
  failure this file's research rules exist to prevent, and here the app produced it by itself.
- **`planHeld()`** — grades a card through `liveBriefing()`, so it would have marked a round
  against the other course's plan.
- **`courseShape()`** — a round on the Black fed the Red plan's own history block.

**`priorLayout()`, `priorTee()` and `holeRecord()` were already safe**, because they key on
the exact lowercased name rather than through `courseMatches()`. Worth knowing before
"fixing" them.

**The claim that did NOT survive checking, and it is the reason to drive these rather than
reason about them:** the course picker looked like it should collapse the two into one row,
and the first draft of the release note said so. Measured before and after, it lists both
correctly on either build — `livePicks()` gets the second row from its every-other-course
group. `planPlayName()` was hardened the same way regardless, because resolving a plan to
another course's name is wrong whether or not a symptom is visible today. **State the
symptom you reproduced, not the one the code reads like it should have.**

### Writing briefings (they render in layers — write for that)

`briefing()` renders a plan as four layers, so depth is opt-in rather than a wall of text:

1. `focus` — the whole plan in a sentence or two. Always visible.
2. `rules[]` — the "If you read nothing else" chips. **Renders with or without `steps`**, so
   every plan should carry them.
3. `steps[]` — the numbered routine, if the plan has one.
4. `sections[]` — a collapsed accordion. Each shows its title plus one summary line and
   opens on tap; there's an Expand-all control.

**Give every section a `k`** — one plain sentence saying what that section *concludes*, not
what it's about ("Don't manufacture lean with your hands" beats "Two mechanisms sit under
this"). Without `k` the app falls back to the section's opening sentence, which is why old
briefings still read fine, but an authored `k` is much better. Bodies may use blank lines
for paragraph breaks — `prose()` honours them (a single `\n` does nothing).

Keep `h2`s few: the jump bar at the top of every view is built from them. One row,
swipe sideways — do not wrap it onto two lines.

- **Round-prep briefing**: append a `briefing` entry (dated = one round; undated =
  standing plan, singleton per course/title).

### The labs live behind one nav button (Aug 13 2026)

The bar was at eight tabs and a short-game lab would have made nine, so **Swing · Short Game ·
Putting · Mental now sit behind a single `Game` tab** (`game()` — the hub). `NAV_OF` in
`render()` maps every lab view back to the `game` button so it stays lit. Adding a fifth lab
costs nothing in the nav.

**Three changes on Aug 30 2026, all Jack's, and one principle under all of them: what you
came for goes above what it was derived from.**

1. **On the hub, the "Open the ⟨lab⟩ lab" row sits directly under the four tiles**, not at
   the bottom of the page. It was below a diagnosis that runs several screens on any lab
   with faults open, so picking a lab and entering it were separated by everything the hub
   had to say about it. The diagnosis is what you read INSTEAD of going in, not something to
   scroll past on the way. The selected tile is still a second door (it reads `OPEN LAB ›`),
   which is why the row can be plain rather than shouting.

2. **A lab page reads: which lab · the cheat sheet · the routine · the plans · the
   diagnosis · the film · the rest.** The plans used to sit UNDER the diagnosis, so reaching
   a workshop log meant scrolling past every open fault and everything each was read off.
   Mental already read this way and was left alone. **The swing lab gained one slot on Sep 17
   2026** — `swingReadout()` sits directly AFTER the diagnosis and before everything else,
   because it is the pictures the faults were read off: the fault states the claim, the charts
   under it are the evidence, and separating those two by a film log would make the reader
   scroll to find out why. Any lab that grows a readout goes in the same place.

3. **Every lab page carries a `labBar()` across the top** — a `.segbar.labs` of all four, so
   Putting → Short Game is one tap instead of a trip back through the hub. It has the same
   relationship to the jump bar that the Rounds segmented control does (which lab, then
   where inside it), which is why `buildJumpBar()` places itself after a `.segbar` and the
   order can't invert. FIXED `LABS` order, like the hub and for the same reason. The lab you
   are in is inert rather than a link: a state, not a destination. It maps over `LABS`, so a
   fifth lab joins the bar with nothing to add.

**The hub order is FIXED and must stay that way** (standing instruction, Aug 14 2026): Swing ·
Short Game · Putting · Mental, top down — i.e. `LABS` order. It used to float the last-opened
lab into a "Pick up where you were" block at the top (`S.settings.lastLab`, now removed); Jack
asked for the fixed order instead, because a row that moves defeats the muscle memory that
makes a hub worth having. Don't reintroduce recency sorting here, and add a new lab to the END
of `LABS` rather than reordering it. **The hub is the four labs and nothing else** since
Aug 27 2026 — Round Prep used to sit under them and now lives in Rounds (see below).

### The nav is five tabs (Sep 23 2026)

The nav is **TODAY · BAG · GAME · ROUNDS · COACH** — five equal tabs. Jack removed the
centre Tee shortcut on Sep 23 because it was unnecessary.

- Starting or resuming a live round remains available from Today's primary round button and
  from Round Prep. The `live` view and all existing links to it remain valid; only the bottom
  navigation shortcut was removed.
- **Courses is no longer a tab** and **Round Prep is no longer in the Game hub.** Both are
  segments of **Rounds**, whose three faces are `Cards · Round prep · Courses` — a card, the
  plan written for it, and the course it was played on are three views of one subject, and
  the plan now sits beside the cards it gets judged against (`planHeld()`).
- The segment lives in `roundsSeg`, a **module variable, never saved** — it is a property of
  the view, not of the player. Switching is a `rerender()` (you have not gone anywhere), so
  `current.arg` moves with it.
- **The old view names still work and must keep working.** `SEG_OF` in `render()` resolves
  `scores` → Cards, `preps` → Round prep, `courses` → Courses before anything else happens, so
  every `go('courses')` link, every `render('scores')` in an action, and every `act:go('preps')`
  already sitting in a user's saved `S.updates` still lands where it meant to. Those stored
  update rows are why the aliases are permanent, not a migration step. A link may also carry
  `data-seg` to ask for a face directly (`data-view="rounds" data-seg="prep"`).
- `NAV_OF` maps `round` (a round card) to the Rounds button as well as the four labs to Game,
  and `landed`, `numbers` and `timeline` — the changelog, the Numbers Index and Evidence,
  all hanging off Today — back to the Today button.

The tab glyphs are **inline SVGs** (v199): home, golf bag, progress chart, flag and target.
They use the active tab color and load offline without an icon font or external request.
Icons share one stroke style and remain legible beside their text labels.

v168 validation: the shipped HTML has exactly five nav buttons and none targets `live`;
`startRound()` remains on Today and Round Prep retains its live-round link. Parser/import
regressions pass. Chromium layout QA could not run in this workspace because the runtime
denied Chrome's process-singleton socket; do not claim a browser screenshot for this change.

**Every lab shares one diagnosis renderer.** `diagnosisCard(discipline)` draws open faults with
their detail and collapses settled ones to a line; `faultState()` reads the first word of a
fault's `why`. So a new lab gets a real diagnosis for free, and closing a fault in the feed
removes it from both the lab and Coach's to-do list with no second place to edit.

A new discipline needs four things: an entry in `LABS`, a view in the `render()` map and
`TITLES`, exclusion from `swing()`'s catch-all plan filter, and a row in `briefing()`'s `LAB`
back-link map (plus `SESSION_LAB` if it will have film).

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

### Home ends with What's new — and it has to be fed (Aug 20 2026)

Jack's instruction: *"Make home page the same down to from your coach today. After that make
it showing anything new that is updated for reference. If multiple list them all."* So Home
is unchanged through the coach tip, and everything below it is now a **changelog**: every
change, newest first, grouped by the day it was made, all of them listed rather than the
latest one. (The old *Gear intelligence* card moved to Bag → **Wear**, where the clubs it
describes are; the return-window card and the Decisions / Data links still follow it.)

Two streams merge in `whatsNew()`:

- **The coach feed.** `applyFeed()` calls `recordUpdate()` on every entry it applies, and
  `updateLine()` turns the entry into one line of plain English plus where it landed.
  **A new feed `type` needs a case in `updateLine()`** or it renders as a bare
  `Update · <type>` — the fallback exists so a change can never be invisible, not as a
  substitute for describing it. Text stored there is RAW; `whatsNew()` escapes on render.
- **`RELEASES` in `app.js`** — the app's own notes. The feed carries data; a change to the
  app itself has no other route onto the phone and nowhere else to announce itself.
  **Add a `RELEASES` block every time you bump `BUILD`**, newest first, written for Jack
  rather than for a developer. An update he can't see landed is indistinguishable from one
  that didn't.

Three behaviours worth not breaking:

- **Dates come from the feed id** (`plan-short-putts-20260814-v8` → Aug 14), because that is
  the day the change was made. `entryDate()` prefers it over the entry's own `date`, which
  means different things per type — and on a briefing is the date of a round that may not
  have happened yet.
- **Same headline, same day = one row**, with an `N updates` count. The feed versions a plan
  by re-sending it, which is right for the data and pure noise in a changelog. **The row that
  survives is the NEWEST of the day, and it is already correct because `recordUpdate()` unshifts** —
  `S.updates` is newest-first, so keeping the FIRST row `upDays()` hits for a headline keeps the last
  push. That reads backwards and was "fixed" the wrong way on Sep 8 2026, which made a ladder row
  removed and re-added a few yards down the bag announce itself as *dropped from the ladder*. Caught
  only by opening the page in a browser. Don't re-derive the direction from the loop — check which
  end `recordUpdate()` writes to.
- **`updatesInit` / `seenUpdates`.** On an install that has already applied the whole feed
  the log would open empty, so `backfillUpdates()` replays the feed's tail once and marks it
  — plus every release before the current `BUILD` — already seen. That way the "N new"
  banner on the first open after an upgrade counts only what is genuinely new. Boot renders
  Home before the feed is fetched, so the first render is deliberately read-only; the one
  after it commits.

**Aug 27 2026 (Jack's redesign): the block is titled *What's landed*, folds behind a
`fold()` header, and each row leads with a mono TYPE column** (`UP_TYPE` / `upType()` in
`app.js`) tinted by how strong the evidence behind that kind of change is — burgundy for
film and scorecards, green for a round, green accent for the coaching library, gold for a
number nobody measured, neutral ink for everything else. The day heading moved into the
rows as a right-aligned date. **None of the three behaviours above changed**, and a type
with no `UP_TYPE` row falls through to a neutral `UPDATE` for the same forward-compat
reason `updateLine()` has a default case. Above the changelog, Today also grew three
blocks — the green **weather card** (a restyle of what the Conditions tile already
computed, `playsFactor()` unchanged and temperature-only, which the card says out loud),
**The one thing** (`oneThing()` — `coachFocus()` over `coachSignals()`, i.e. the same pick
Coach leads with, so the top of Today can never quietly outrank the page below it), and the
**start/resume round button**, which absorbed the old round-in-progress banner: one
affordance for one intention. It is now the primary start/resume route after the Tee nav
shortcut was removed on Sep 23.

**Aug 30 2026 — Today carries the LATEST DAY only, and the whole log moved to its own page**
(`landed`, reached from the button under the rows and mapped to the Today nav button).
Jack's words: *"it should be like whatever landed actually that day and then there's a
button to see the entire list."* The block had reached a hundred-odd rows, so the thing
that answers *what is different since yesterday* had become an archive of changes he had
already read — two different questions, and only the first belongs on a home page. Nothing
was cut and none of the three behaviours above changed; `upDays()` builds and collapses the
days once and both renderers read it, so the two can never disagree about what landed.

The rule that makes the split safe is **`upMarkSeen(days, shown)`: only what was actually
put on the screen is marked seen.** Marking the whole log read from Today would retire the
fresh flag on rows he has never been shown, and a "N new" count is worth nothing the moment
it stops meaning what it says. It is additive and then pruned to what is still on the list,
so the set can't grow forever either. Today's meta counts its own day; the button carries
the rest of the count and how many of those are unseen.

**Aug 30 2026 — Today's running order, after Jack swapped the numbers and the one thing:**
weather · **The numbers** (the stat row and the tiles, one block) · start/resume round ·
Round prep · **The one thing** · the coach tip · What's landed · the return window · the
data links. The four chart
tiles sit directly under the weather; the focus sits below Round prep, beside the coach tip
it belongs with. `oneThing()` itself is untouched and still renders `coachFocus()` over
`coachSignals()`, so this was purely where a block sits — not a change to what Today claims
or to the order in which it decides. The rule above still holds: whatever leads Coach is
what that card shows, wherever on the page it happens to be.

**v117 (Sep 18 2026) — this is still the running order.** v116 replaced `home()` with five
new blocks (`workCard` / `scoreboardCard` / `prepCardThin` / shortcuts / a one-liner
changelog) and, worse, **replaced `styles.css` wholesale** — 1,671 lines of Scorecard
Heritage with 43 lines of chip rules. Today rendered as unstyled HTML on the phone:
clipped search, concatenated "The one thingyou logged this live", no cards, no cream
paper, the tab bar sitting on the last line. Do not thin Today by deleting the theme
or the Aug 30 blocks. Findability is additive.

Current `home()`: `wxCard` · `theNumbers` · `startRound` · Round prep · `oneThing` ·
the coach tip · `whatsNew` · `sessionShortcuts` (Days · Cumulative) · the four quick
links · **search** · the return window if any · Numbers / Evidence / Decisions / Data.

**Release verification (v153).** `tests/findability.cjs` checks that BUILD and the
service worker cache version match; it must not pin an old version number. The Pages
workflow runs syntax, feed JSON, findability, existing-install bay migration, round
identity, and importer tests before publishing. Corrections to existing feed IDs
require new update/remove entries: never expect an edited historical entry to replay.
Explicit round correction targets resolve by `feedId` only; an absent target must
not fall back to an unrelated date/course match. Simulator and outdoor records with
explicit `sim` values are distinct even on the same date/course.

**v149 — Today opens on The numbers.** Weather then the four tiles then start round.
Shortcuts and search sit below, not above. That is the Aug 30 order Jack asked for
again. Search, Numbers Index and Evidence stay extra doors, not replacements.

**v148 — every club is Cumulative, not Today.** The remaining/best-5 table and the every-club
path + face lanes were on Today after v143/v145. They belong on `cumulativeView()` only.
Do not put the bag table back on `home()`. Days stay days.

### Findability — provenance, meaning, Numbers, search, Evidence (Sep 18 2026)

The job is to make a number **findable, sourced and understandable**. No new capture
modules. Vocabulary is closed — do not invent a ninth truth kind:

| Chip | Meaning |
|---|---|
| ON-COURSE | Logged live round / GHIN-style course facts |
| BAY | Launch-monitor / Map My Bag session (range-ball caveats apply) |
| TRACKMAN | Combine or an explicit TM field. **Consistency ≠ SD** and must never be labelled ± |
| MEASURED | Explicit measurement (hosel stamp, film metric, scored test) |
| ESTIMATED | Guess, tilde loft, unverified carry |
| OFFER | `meas.carry` parked beside the live ladder, not yet accepted |
| FED | Came from a `coach-feed.json` apply |
| SELF | Mental debrief / Jack-reported |

Helpers live in `app.js`: `provBadge(kind)`, `provOfCarry(row)`, `provOfProfile()`,
`meaningBtn(metric)`, `openMeaning(metric, extra)` (reuses the cheat-sheet
`sheetveil`). `MEANING` is the glossary keyed by metric id — at least `handicap`,
`carry`, `meas.carry`, `cons`, `sd`, `fiveFootMake`, `lagInside3`, `gir`, `putts`,
`combineScore`, `faceAtImpact`, `grooveRounds`, `returnWindow`. Wire is
`data-action="meaning" data-metric="carry"`. Never show a bare carry / handicap /
make-rate without a chip when provenance is knowable. Bay numbers keep the bay
blind-spot (unmarked balls, normalize settings, not handicap authority).

**Numbers Index** is `data-view="numbers"`, entered from Today and the Game hub.
`numbersCatalog(S)` is the single builder — `{ id, label, value, unit?, prov, trend?,
view, seg?, metric }`. Filter chips: All · On-course · Bay · Estimated · Offers.
Tap a row → meaning sheet + “Open in app →” via existing `go` / `open-bay`. Trend
only where a history array already exists; do not fake one.

**Today search** (`#hqSearch`) queries `searchIndex(S)` — the catalog plus club
names, courses, lesson titles, drills, briefings, bay setups. Results grouped
Numbers · Bag · Courses · Labs · Plans. Empty state: *Try ‘5-wood’, ‘combine’,
‘handicap’…*. Debounced; the results box updates in place so the keyboard stays.

**Evidence** is `data-view="timeline"`. Entry: Today “Evidence →”, Game hub, and a
linkrow on Rounds. Not a second changelog — `landed` still owns pushes and
`RELEASES`. Evidence mixes the things that actually happened.

The `evDrawer` tier chips (`live` / `round` / `bay` / `measured` / `snapshot` /
`self`) are a different axis — strength of a finding — and stay. Provenance chips
are what a *number* is. Do not collapse the two vocabularies.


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

## Gotchas

- **Dates are the player's LOCAL day, via `isoDay()` — never `toISOString()`** (fixed
  Aug 30 2026). `today()` read the clock in UTC, so from 8pm Eastern onwards (7pm in
  winter) the app believed it was already tomorrow: a round finished on a Sunday evening
  saved itself as Monday, a drill logged at nine landed on the wrong day of the streak,
  and What's landed stopped saying "today" hours before the day was over. Evening is
  prime time for this app, so the bug fired most nights. Anything deriving a `YYYY-MM-DD`
  from a `Date` — a saved round, a `drillDays` entry, an `entryDate()` fallback, a
  location fix's display date — goes through `isoDay()`. Note this is only about turning
  a moment into a calendar day; `fmtDate()` already parses a stored date at `T12:00:00`
  precisely so a stored day never shifts on the way back out.
- Do **not** hand-edit `S.feedApplied` or expect `seed()` edits to reach existing installs.
- Some UI copy is hardcoded around specific gear. If the marquee gear changes, grep
  `app.js` for the old name and update the render branch too — data alone won't cover it.
  The Home "Putter return window" card and the Decisions "putter call" used to key off a
  club literally named *Phantom 7.5*; **fixed Aug 10, 2026** — both now use
  `pendingReturn()`, which finds any non-`returned` club carrying `returnWindow:true`.
  So putting a club in a return window is a data change (`club-update` with
  `returnWindow:true`) plus a `deadline` entry for the date. The deadline is a single
  global setting, so pass `"date": ""` to clear a stale one belonging to a different club —
  the card then renders "Deadline unknown" instead of a wrong countdown.
- `design-options/` and `mockup/` are frozen pre-launch artifacts; leave them be.

## Visual evidence release (v154)

Range sessions now show individual measured-shot dots and means for path, face, face-to-path, smash, club/ball speed, spin and launch. Missing readings are omitted and each metric shows its own n. Path and face use the target reference; face-to-path uses the club path reference. Range mishit filtering stays consistent with carry calculations; simulator round data remains separate. Profile scales describe each metric’s observed range, not an ideal-performance grade. Browser checks cover corrected day, cumulative and simulator views at 320 and 390 pixels.

**v155 Spyglass play date.** Jack confirmed the Spyglass 85 was played September 22, 2026, and was his first qualifying TrackMan HCP round. A TrackMan Golf profile screenshot shows HCP 7.4 after one round; store it as a dated TrackMan snapshot and never as the outdoor handicap. The Sep 15 date in the original feed and v154 source repair was a legacy guess from an earlier card. The canonical `data/spyglass-verified-2026-09-22.json` uses the confirmed day. A new `round-update` entry in `corrections-20260922.json` targets the stable original `feedId`, so phones which already applied the earlier correction receive the play-date fix. Simulator day chips show SIM; the Spyglass row additionally says TrackMan HCP. Indoor rounds remain excluded from outdoor scoring while the Spyglass round retains its TrackMan HCP status. Do not rename the historical feed ID to encode the corrected date.

**v156 Spyglass bay profiles.** The old round-wide noBay guard blanked all six comparison rows because of one Mini/3-wood concern. Spyglass now has explicit bayClubLinks keyed by round club, each naming a stable bay feed ID and exact source block. The 3-wood and 5-wood use Sep18 later blocks, 5i/7i Sep22, 9i/56 Sep15. roundReviewBays() passes analysisClubs() results to the review so remaining-shot counts and means use the same rules as Days and Cumulative. Historical Mini labels stay historical. A missing explicit source must stay pending, never fall back to a different head, block, or later session. Every comparison shows its source date/block; same-day practice/round order is unknown. The fresh review-update ID reaches already imported phones. Jack confirmed current 3-wood; Mini is out of his active bag (already recorded since v119).


**v157 comparison exclusions.** Jack asked to remove obvious mishits (the short 3-wood example) from range-versus-round profiles. `round-review.js` now derives comparison-only exclusions per confirmed club from unflagged, explicitly full simulator shots. Explicit `mishit:true` is held out; otherwise use measured numeric carry below two-thirds of the cluster median, where the cluster is carries at least half the raw median and must contain at least three readings. Missing carry, planning yardage, partial/recovery/unknown shots, other clubs, other rounds, and bay references cannot drive this filter. The very short result is an outlier, not proof of contact cause (a collision or other course condition can shorten it). Ordinary misses remain. Distance and path use the same retained cohort with their own missing-metric handling; the table shows used/eligible counts and exclusions, and the ledger marks excluded rows. Spyglass excludes H7 43.8 and H10 89.0 carry, retaining H13 137.8; 3-wood becomes 186.0 yd flat carry / -1.2° path, 14 of 16 full shots. The H7 shot-list total is 75; never overwrite its verified 43.8 carry with that planning field. All 57 observations, score 85, HCP status, findings and outdoor statistics remain unchanged. This is derived rendering logic so existing installs receive it without rewriting historical feeds. Range filtering remains in `analysisClubs()`; do not delete raw round shots or use the cleaned comparison to change playing carries. Regression: `tests/round-comparison-mishits.cjs`.


**v158 Spyglass shot-list distances.** Jack confirmed his Hole 1 TrackMan screenshot: a 3w row labelled "248yds to rough" means 248 yd TOTAL distance after roll, the separate flat carry tile is 189.4 yd in the air, and "300yds to hole" is what remains. The original importer mistakenly set `distance` from `carry` and filed the 248 shot-list distance under misleading legacy name `planYds`. The shot-list labels for all 57 Spyglass observations were already transcribed as `planYds`; the canonical verified source now sets `distance` from that row label, preserving `planYds` as source history, flat carry, remaining distance, club, metric panels, score and every row. The comparison columns explicitly separate **Round carry** and **Round total**, so no one compares them as one measure; the 3w retained-shot mean is 210.1 yd in that column, versus the 186.0 yd mean of the separate flat carry tiles. A fresh append-only `round-shot-distance-update` entry supplies an audited 57-ID mapping to existing installs. The importer patches only `distance` by matching shot ID and preserves local identity overrides and all other fields. The correction does not infer distances from hole length minus remaining yards or from a carry-to-total formula. Other shot-list totals can be shorter than flat carry on slopes, hazards or spin; do not infer roll amount from one screen or compute total from carry. Hazeltine already preserves separate shot-list totals and flat carries, while Ballybunion has shot-list distances without verified carry. The Sep16 virtual front nine had only seven flat-carry tiles: a separate targeted correction clears its seven duplicated `distance` fields, preserving the carries; mark that review `carry-only`. Its shot heading displays the destination and carry tile without inventing a total. Both source corrections are append-only and apply to existing phones. Verify `tests/spyglass-shot-distance.cjs` and the 320/390 browser round review.

**v159 Hazeltine and all indoor cards.** The v156 Spyglass repair did not include Hazeltine. Its `noBay:true` blanked every range column, and its source shots have no confirmed actual club or full-swing intent, blanking round columns too. Hazeltine now has `profileMode:'selected-label'`: group the filmed shot observations by their on-screen selected club, retain all unflagged shots without applying the confirmed-full-shot outlier rule, show independent measured carry/total/path averages and per-metric counts. These are descriptive mixed-intent observations, not stock distances or evidence of actual club identity. Explicit per-club `bayClubLinks` point only to the identified dated range blocks; the historical round-wide guard is retired with a new `round-review-update` feed entry for already imported phones. Two-iron has no matching verified bay source and stays blank. Sep22 range timing relative to the round is unknown. The shared renderer no longer places a Spyglass Hole 1 example on other rounds. Spyglass retains verified full-shot comparisons, Ballybunion preserves its historical Mini mapping without borrowing current 3-wood data, and virtual front nine stays carry-only with no invented club baseline. `tests/all-indoor-profiles.cjs` covers all four imported indoor reviews and runs before publication.

Today's Round scores tile now labels its primary score On-course and has a compact Sim figure beside the large score for the most recently added complete 18-hole simulator card (currently Hazeltine 80), with the count of full indoor rounds. The nine-hole virtual front nine remains in Days but is excluded from this figure; none of these sim results alter outdoor metrics. This is insertion order, not a claim about a round's play date (Hazeltine's date is import day). The figure uses the existing score band so the tile does not grow vertically; keep it short at 320px and visually check the full Today block if changing it again.

## Round takeaways (v160)

Jack rejected the three fixed disclaimer cards and asked for scoring AND meaningful face/path and other measured statistics, different for every round. `round-takeaways.js` now derives up to six cards on render: two scoring cards, two delivery cards, and two distinct performance metrics. `round-review.js` passes the current corrected round and `profiles()` output; there is no saved narrative to become stale and no feed migration. Outdoor rounds use the same scoring engine even without simulator review data. Missing score/par data yields fewer cards, never a claim of zero doubles. Do not imply a full card when holes are missing.

Scoring uses known scores and pars, plus recorded adjacent fairway-to-approach observations where available. Double-to-bogey and bogey-to-par savings are labeled scenarios, not predictions or strokes gained. Paired delivery charts use the same path, face and face-to-path readings for one club; if fewer than three pairs exist, an available angular metric with at least three readings can stand alone. Positive means right. Zero for path/face is the target; zero face-to-path is the path. Unknown selected-club records are visibly provisional and have no range delta. Unknown-intent wedges, generic unidentified clubs, partial/recovery shots, and flagged panels stay out. Confirmed full-shot cohorts retain the existing comparison exclusions. User identity overrides are resolved before insights, including explicitly clearing a club.

Carry, smash, club speed, ball speed, launch and spin candidates require at least three readings. Display-selection spread thresholds are 10 yd, .08 smash, 5/8 mph club/ball speed, 3 degrees launch and 1000 rpm spin; these are editorial rules for choosing a notable card, never ideal swing ranges or grades. Dated exact range links can add a reference mean only for confirmed groups; never borrow a later session or mix carry with total. Missing values stay absent. Source/sample details are expandable; each card gives evidence, a plot, a concrete next-session test and buttons that open the actual hole evidence or outdoor scorecard row. `review-hole` opens ancestor details, scrolls and focuses the relevant element without modifying data. The old generic 20-ball test remains available below the new cards.

`tests/round-takeaways.cjs` checks distinct results for all four indoor rounds, outdoor scoring, paired counts, missing/zero/partial data, exclusions, all six metric types, linked source safeguards and no record mutation. The module is loaded before round-review and cached with the PWA. Run that test in the publish workflow and verify the real hole buttons and 320/390 layouts in Chromium.


## September 22 complete range session (v161)

### Wood peak heights added September 23 (v171)

`range-20260922-feed.json` appends `bay-shot-heights` to the original bay ID.
It patches the imported shot rows on existing phones and fresh installs, by
club + target + shot number; retry if the original day has not arrived yet.
3W at 206 yd: #1–7 heights 31′, 44′10″, 41′11″, 32′4″, 29′9″, 33′8″,
63′11″. Live apex 39.6 ft, n=7. 5W at 202 yd: retained #1 56′11″,
#2 17′6″, #4 51′4″, #6 57′10″, #7 37′7″. Live apex 44.2 ft, n=5
(not the n=7 carry sample). The photographed 5W #3,5,8,9 have height but
no carry or total; preserve the screenshot readings in the correction audit,
do not add them to live shot data. #10–12 heights were outside the supplied
crop: blank, including the excluded #10 carry mishit. Neither screenshot
establishes the woods' sleeve settings for this session. Do not label the
measured apex as an A3-versus-B7 or 5W-loft result. `tests/range-apex.cjs`
checks old-device migration, counts and exact values; browser check verifies
the combined day Exact Club Data at 320/390 px.

Two recordings `18-46-05` and `18-50-03` for Sep22 reconcile to 80 source
shots: 56° n6, 7i n15, 5i target165 n14, 3W n7, 5W n12, 5i target170 n26.
Audited transcripts: `data/range-2026-09-22-184605.json` and
`data/range-2026-09-22-185003.json`. The stable NEW bay feed ID is
`bay-20260922-range-184605-batch1`, now the complete session (both files
arrived before publication). Do not duplicate this session on future uploads.
Prior Sep22 8i/5i imports and explicit round-to-bay references are separate.

**Jack's Sep22 rule: a row with no carry AND no total (both dashes) contributes
nothing to live analysis, including face/path/strike.** Preserve raw source
transcripts for audit only. The complete new feed excludes those twelve rows:
7i #7; 5W #3,5,8,9; 5i target170 #1,2,6,10,17,20,26. Then the existing
clear-mishit filter holds out 5W #10 and target170 5i #13,18,23,25. These
five raw distance-bearing outliers remain available for exclusion markers;
the live averages/tables/rings use 63 usable shots. Do not call missing
readings mishits, fill dashes with zero, or use original screen AVG in live
metrics after filtering. Both 5i target blocks stay separate.

Cleaned carry / total / best-five carry (yd): 56° 83.6/92.1/85.5;
7i 133.5/160.8/149.5; 5i165 149.1/179.1/165.4; 3W 177.7/223.2/182.8;
5W 174.7/207.2/188.3; 5i170 153.9/187.4/168.2. Per-metric counts stay
explicit: target165 5i #10 lacks club speed; retained target170 #11 has
some delivery/strike columns off-screen. Never derive these from AVG.
Source displayed means are retained separately for audit. No outdoor stock
carry changes. FILM NONE. Ball marking and normalization not shown; numeric
spin and impact readings transcribed without independently verifying status.
Specific practice takeaways are stored in the bay finding/story.
Regression: `node tests/range-sep22-batch1.cjs` (both recordings).

Target-hit numerator/denominator now use the same retained shot IDs as the charts. Target-labelled blocks appear in the day header. The v160 round takeaways release is preserved.

Validation: importer/arithmetic tests passed, including 80→68→63 count reconciliation and target-hit cohorts; real browser checked at 320/390px with six blocks, correct wedge 6/6 total hits, no horizontal overflow or JS errors. Prior v160 round takeaways regression passed.

## Coach sim practice generator (v169)

Coach now has a front-facing Build my sim practice plan button, after its hero.
This generated session is the explicit exception to keeping standing plans in labs.
It uses the latest dated bay day with sufficient usable shot-level evidence, the
shared bay exclusions and same-club pooling, and at most three distinct clubs.
No LLM/network service or invented diagnosis: priorities reuse the bay evidence
engine. Show the baseline date and exclusion counts; rebuilding replaces only
`S.simPracticePlan`, never shots, carries, equipment settings or round data.
The generated plan and completed-block checklist persist locally and survive navigation.
Sparse/empty records receive a labelled baseline-collection session.
Keep the default view scannable: time/shot count, one short "Do" line, one "Track"
line and a completion action. Put the data interpretation and full TrackMan setup
instructions in optional expanders; never make Jack read a paragraph to find the drill.

v169 uses the same recent dated bay cohort but connects each priority to a clear
plain-English metric, a club-specific TrackMan test, and a validated outcome input.
Previously saved v166/v167 plans lacked `kind`; `simPracticeKind` recovers it from
the evidence title without discarding their checklist. Landing checkmarks count
carry-versus-finish at the recorded target; face-to-path open frequency is not a
count of bad shots, and smash spread is not a diagnosis of impact location.
Numeric outcomes (0–10 or 0–9 hits; observed low/high readings) persist in the
plan and remain editable. A rebuilt plan archives completed work locally (up to
20 prior sessions), preserving original shots. Earlier dated bay flags boost a
priority only if the same canonical club and insight type recur; they do not
imply matching conditions or an improvement trend. A latest scored simulator
round supplies transfer context only from known score/par hole pairs, never
attributes a miss to an unconfirmed club. No on-course and simulator scores are
mixed into the range averages. Do not use a scored short test as proof of a
swing fix. Full instructions remain expandable and screen-reader-labelled.
Venue constraint: Golf Lounge 18 Stamford TrackMan indoor bay. Default to range /
Shot Analysis and on-screen targets from the mat, using permitted balls. No physical
gates, bunker/rough practice, putting green, impact camera or extra aids required.
Target Practice has a plain range fallback; Performance Center is optional only
if staff confirm availability. Missing tiles remain missing. Count all attempts
in practice scores, even though historical analysis excludes clear mishits.
Official capability references checked Sep22: https://golflounge18.com/about/,
https://landing.golflounge18.com/stamfordgiveaway,
https://www.trackman.com/blog/your-guide-to-trackman-performance-studio.
No claim that Stamford enables every TrackMan module.

Repair: remote v165 app.js contained invalid UTF-8 and failed node syntax checking.
Restored the verified v164 app and reapplied FutureFit feed loading and Bag reference
rendering; preserved all other remote files, A3 current vs B7 proposed, and chart asset.
Validate importer FutureFit assertions, bay/planner tests and Coach browser flow at
320/390px, including saved checklist, reload, regeneration and source navigation.

## DS-ADAPT X FutureFit33 reference (v165)

The Bag row for the current 3-wood renders `futureFit` data delivered through an
append-only `club-update` in `futurefit-feed.json`. It is separate from the multi-megabyte
historical coach feed so a small equipment change never requires replacing that archive.
The Sep 22 reported physical setting was A3: on Cobra's
official right-handed chart that is −1.0° loft and 1.0° flat, producing 14.0° effective
loft on the 15.0° head. It is not the higher-loft setting previously claimed in chat.
The proposed higher-launch comparison is B7: +1.7° loft and 0.7° flat, 16.7° effective.
It was a proposed test only. Jack has now confirmed B6; see the Sep 25 update below.
`futurefit33-rh.jpg` is the downloaded official RH chart, cached by the service worker and
shown inside the 3-wood row, so the reference survives offline. The app decodes both the
current and target settings beside the image because the letter-number code alone is easy
to reverse. Do not overwrite the club's existing note when updating `futureFit`.

The complete session ships in `range-20260922-feed.json`, fetched alongside the existing feeds on open/resume and cached by the v161 service worker. It uses the same append-only/idempotent importer. The large historical coach feed remains byte-identical.

## Full-day bay takeaways (v164)

Jack asked to apply the round-takeaway treatment to the full bay day and explain
what the numbers mean, not merely prescribe next steps. Every Swing bay review
now starts with `bayDayTakeaways()`. It gathers all `S.bays` on that exact local
recorded date, with explicit source indices and canonical club labels, and calls
the pure `bay-takeaways.js` module. Opening any range record on that day yields
the same day review, followed by combined full-day charts and tables.
On-course rounds, other dates and other disciplines never enter the day review.

The new takeaway cohort excludes a row entirely if both carry and total are
missing, then applies the existing `isClearMishit` callback separately per club
block. Archived missing-distance counts from the v161 transcript are included
in the coverage summary without reintroducing those readings. Takeaways do not
fall back to source AVG values. Same canonical club is combined across targets
and blocks, as explicitly requested; Mini remains distinct from 3W.
Summary-only day records are explicitly counted and linked as coverage,
not silently invented into shot-level results. No stored data or playing carry
is changed. Day charts use the same retained-only projection without filtering twice; sources
list the retained shot IDs and exclusions so their precise cohort is inspectable.

Full-day charts still combine retained individual shots by club. As of v180, relationship
findings stay inside one source block so unknown or mixed setup/intent cannot become a
pooled diagnosis. The engine chooses at most three primary decisions, one per club,
and up to three distinct supporting findings under More findings. No forced filler.
Paired delivery/efficiency, similar-speed groups, target fit, compact carry groups,
measured curve and carry-versus-roll drive the rules. Editorial thresholds are documented
below; they are not ideal ranges or significance tests. Face-to-path can be derived
from measured face minus path; missing metrics stay missing and zero remains valid.

Each card leads with a conclusion, Why this matters and a measurable Next test.
Plots, source shot IDs, conditions and Tour reference move into Numbers, reference &
sources. `bay-takeaway-source` still opens the actual bay and focuses its delivery chart.
BUILD/CACHE v180 are paired.  `tests/bay-takeaways.cjs` exercises actual full feed imports, day scopes,
paired counts, filter parity, missing/zero data and no mutation. The browser
test checks 320/390 widths, above-the-fold placement, explanation/action cards,
and actual source-link focus. Sep22 currently covers 93 usable shots over eight
blocks in two records, with 12 missing-distance and eight clear-mishit exclusions;
that count includes earlier Sep22 shots, not only the last 80-shot upload.

## Cumulative planning and visual overview (v163)
Cumulative uses the existing cumulativeClubSeries/rollRemaining reviewed cohorts; it does
not create a second data store. It leads with section links, a next-session measurement
plan, and a carry-bar bag overview. Expand each club for per-metric counts and up to six
source-linked carry blocks. Full club history opens a dedicated club page backed by
swingEvolutionRows: all dates and batches, expandable per-metric timelines, recorded
setup labels, per-metric counts, and all session metrics. New imports appear automatically.
The next-session focus quotes the latest retained batch (summary fallback is labelled in
the record) and suggests a controlled repeat; it does not claim statistical improvement.
Historical models sharing a canonical playing label remain in the history. No new data
store or guessed missing readings. BUILD/CACHE v188 are paired. Same-day blocks and differing setups are labelled; changes
are observations, not proven improvement. Full tables and delivery lanes remain expandable.
The plan selects the largest nonnegative latest eligible block best-minus-retained carry
gap (at least five retained shots), labels its source date, and suggests a repeatable
measurement test, never a predicted distance gain. Outdoor areas still use realRounds;
simulator and film navigation remains separate. Existing coaching assessments update only
when reviewed findings are published, not simply when numeric data arrives.
Path claims use analysisDelivery rather than raw averages. Sample counts never claim
accuracy, and delivery measurements do not diagnose over-the-top body motion.

v163 validation: cumulative populated/empty render and unchanged-state checks passed,
along with September 22 range arithmetic/import, round takeaways, round review and
round importer suites. The 320/390 browser suite is provided as
tests/cumulative-browser.cjs, but could not run here: Chromium process_singleton socket
creation was denied by the runtime. Do not claim visual QA. Jack explicitly requested merge to main after being informed
of this limitation; publication proceeds under that instruction. The browser check
remains outstanding.

## Active wedge and 4-iron bag change (v173)

The Sep 24 append-only `coach-feed.json` entries add TaylorMade Hi-Toe 5 58° ATS
(10° bounce) and Cobra KING TEC 4-iron as gaming clubs. Vokey 56° and 60° are
backup clubs; their old measurements and shot history remain intact. The active
carry ladder drops the two Vokeys, includes the 4-iron at its prior 190-yard
**estimate**, and leaves the 58° carry unknown until a measured sim session.
Do not turn the estimated 4-iron or unmeasured 58° into measured yardages.
`wedgeSpec()` and `grindsCard()` accept multi-letter grinds such as ATS, and
Bag grind guidance includes active wedges only. BUILD and service-worker CACHE
are both v173. Keep feed updates idempotent for existing phones.

## Iron set correction (v174)

At v174, the Cobra KING TEC irons became one roster record representing the complete 4–PW
set (seven physical clubs). The current active subset is 5–PW; see v182 below. The KING TEC Utility 2-iron is separately purchased
and separately recorded. v173 incorrectly added a standalone 4-iron roster
record, which double-counted that iron. An append-only `club-remove` correction
removes that duplicate on phones that already imported v173; the 4-iron carry
ladder row remains. The set note and bag history are corrected through feed
entries, and the bag header expands 4–PW to seven when counting physical clubs.

The carry ladder preserves individually calibrated yardages while `carry-move`
places the existing 5 wood after 3 wood. This yields 3W, 5W, utility 2i, 4i,
then 5i onward; never rewrite the whole ladder to change display order.

## Stable iron set identity (v175)

v174 targeted the old 4–PW display name, but the Sep 8 feed renamed that record
to 5–PW. Its correction silently missed. Always target permanent ID `c6` for
the KING TEC set. The fresh v175 entry restores name, specs, gaming status and
note to the complete seven-club 4–PW set. Never modify/reuse applied entry IDs.

## Live Swing Evolution (v176)

The Swing lab now renders `swingEvolutionCard()` from the current `S.bays`, not
from the saved September 17 symbol grid. `swingEvolutionRows()` reuses
`bayDayData()` retained blocks: both-distance-missing rows and clear mishits are
excluded, every metric has its own count, and face-to-path can come from paired
face minus path. Keep dated target/setup blocks separate; no mean across clubs
or inferred improvement. Summary-only historical club readings are labelled and
never used to fill missing shot-level metrics. Missing metrics are omitted.
Each club shows its newest block and expandable batch history with source-day
buttons. Heights convert original feet/inches to feet. The old authored grid is
preserved under an explicitly historical assessment expander; it cannot diagnose
current mechanics. Video assessments still require reviewed video evidence.
No feed migration or source edits: new bay imports appear on render, including
existing installs. Putting and short-game grids keep their existing behavior.
BUILD/CACHE v176 are paired. Run swing-evolution data and phone browser tests.

Validation: live-evolution cohort/count/automatic-import tests, bay takeaways,
round review and importer regressions passed, plus JS/JSON syntax checks.
The 320/390 browser test is provided but has not run: the available browser
was unusable and Playwright browser installation returned truncated downloads.
Visual QA remains outstanding. Jack explicitly authorized merge after this limitation was disclosed; publication proceeds under that instruction.


## Sep 25 B6 and Hi-Toe 58° import (v177)

`range-20260925-feed.json` follows futurefit-feed on import and adds one idempotent bay plus the current B6 equipment update. B6 is +1.4° loft / 1.4° flat on the saved official RH chart (16.4° effective on the 15° head). A3 is historical; B7 was proposed, not used.

The source transcript `data/range-2026-09-25.json` contains 16 visible rows: 3W 1–9 of 14 and all seven 58° rows. Never fabricate 3W 10–14 or use the 14-shot header average as a visible-sample mean. 3W 5/6 lack both distances and are excluded entirely; 7 fails the established carry filter. Wedge 5/7 are explicitly reviewed thin/skull mishits (11.8°/4.1° launch, 22/27 mm down impact), held out with reasons; raw transcript is unaltered. Eleven usable shots remain (6+5). Carry, total, height and delivery retain per-metric counts. No outdoor carry changes. Missing AoA and spin loft remain null. New shots flow through existing full-day, cumulative, evolution and practice-plan readers.

User confirms bowed-wrist experimentation and wants clear mishits excluded. The first 58° sim baseline is added to its Bag note, but the outdoor carry ladder stays uncalibrated. Validation: Sep25 importer/arithmetic/idempotence test and bay-takeaways regression pass. Browser QA attempted but blocked: Playwright Chromium executable unavailable in this workspace.

### Added Sep 25 4i capture
`data/range-2026-09-25-4i.json` preserves 11 ordinal rows and explicit Normalize ON. A second unique bay entry in the same new feed groups with Sep25 full-day/cumulative readers. Ten remain after reviewed low-flight row 10 is held out (104.5 carry, 5.6° launch, 13 ft 2 in apex); other short rows remain. Mean carry/total 147.2/181.2; best-five carry 159.2. Face angle is absent; launch direction is not face. Twenty-one usable day shots across three clubs, with four mishits and two distance-dash exclusions; five 3W rows unseen. Preserve KING TEC set identity; do not add another standalone 4i. More uploads use new unique entries or bay-update targeting the existing batch to avoid duplicates.

Sep25 final verification supersedes the earlier browser limitation: located an existing Chromium executable. `tests/range-sep25-browser.cjs` passes the actual three-club day, exact carry/total and apex display at 320/390px with no page errors or horizontal overflow; cumulative browser regression also passes. Import arithmetic/idempotence and bay-takeaways regressions pass. User explicitly authorized merging all three club imports to the Caddie HQ repository.

## Bag at a glance club ordering (v178)
The fixed BAG_CANON list omitted 4i and 58°, causing the cumulative overview and table to append both below the historic club list. Add both in numerical bag order and provide fallback labels. Existing records, averages and roster are unchanged. Test the actual overview club labels/order, not only the Sep25 day view.

## Reusable personal bay insights (v180; supersedes v179 descriptions)

v179 added benchmark deltas but still repeated numbers instead of connecting them.
Jack authorized the reusable insight build: every viewed day and late upload is
recomputed deterministically, without model calls, new storage or modified shot data.
The Sep25 examples are test fixtures, never hardcoded conclusions.

`bay-takeaways.js` now selects source-block-scoped findings. Full-day summaries and
exact-data charts keep the original combined cohorts; a card says when its block is
only part of that club's day. Unknown block compatibility is never assumed. Club
aliases include every numbered iron, using the app's canonical labels when supplied.

Rule gates (editorial, not statistical): stable speed requires >=5 complete
carry/club-speed/ball-speed/smash rows, speed range <=5% median and carry range >=15%
median. An illustrative pair is within 0.5 mph with >=15% median carry difference and
at least 3 mph more ball speed on the longer shot. Similar-speed groups use the largest
3 mph window selected by speed alone, >=4 rows and >=70% of paired rows, with remaining
shots slower and group carry at least 3 yd above the retained mean. Neither rule removes
valid shots. Compact carry groups use a 5 yd window, >=4 rows and >=75% of carries.
Target-fit activates when all retained carries are below the screen target and its gap
to the mean is >=10 yd. A proposed drill rounds the compact-group mean UP to the next
5 yd (72.25 -> 75), or the overall mean to nearest 5 yd if no compact group exists.
This reconciles the brief's 75-yard example with its ambiguous rounding instruction.

Measured curve, not landing side or a face-to-path prediction, drives flight wording.
Require >=3 curves of at least 10 ft before selecting a directional priority; tiny
wedge curves must not become a swing problem. Opposite predicted/measured curve is
an observation requiring strike/measurement review, not a proven gear-effect diagnosis.
Paired total-minus-carry >=15 yd supports a carry/roll decision. Zero remains valid;
missing metrics do not cause invented mechanics or synthetic reference averages.

Reference details retain the verified 2023 PGA table, carry and smash at Tour club
speed, with explicit absence for unmatched clubs. No PW proxy for 58 degrees. No
Tour deficit is labelled recoverable distance. The old per-metric benchmark lectures
are removed along with unused generation code. More findings gives observed flight
precedence as a supporting decision; exact club data remains available below.

Coach takes the same primary finding/action via a serialized `insight` object, preserving
legacy version-1 saved plans and existing result entry types. Generating a plan cannot
rewrite an existing saved plan. Recurrence dates are descriptive only and no longer
reorder the day's priorities. All practice scores include every attempt.

Validation: reusable-insight unit/integration tests cover actual Sep25, a future date/new
club, late-shot invalidation, duplicate imports, changed speed, absent ball speed,
source-block scope, deterministic output, exclusions, Coach parity and saved-plan
preservation. Real browser tests cover Sep22/Sep25, source navigation, exact data,
three primary cards, the 75-yard Coach action and 320/390px with no overflow/errors.
Rendered 4i and 58-degree cards inspected. No source/feed or outdoor carry migration.

## Additional Sep25 batch and missing-distance contact review (v181)

Append-only feed id `bay-20260925-late-four-clubs-v1` imports 4i/7i/58°/Driver from four later uploads. Raw source is `data/range-2026-09-25-late.json`; `scripts/import-sep25-late.py` records the transcription and regenerates it, adding the unique feed entry only if absent. Original entries remain unchanged. There are 32 new visible rows, five distance-missing exclusions and seven additional distance-bearing mishits, leaving 20 retained (5/5/6/4). The full day has 41 retained shots across five clubs. Tests distinguish the earlier 21-shot fixture from the complete day.

Do not fabricate missing distances from delivery or launch readings. Carry reconstruction needs an aerodynamic/environment model; total additionally needs landing/ground assumptions. Contact-plausible is a review label, not a distance or a clean-swing certification. Four missing rows have plausible readings (4i 5; 7i 2/5/7); 4i 6 is a reviewed low-flight mishit. They are archived with null distances and kept OUT of `rangeShots.shots`, with archived counts and separate `distanceMissingReview` metadata. The day expander displays that metadata without feeding it into calculations. Missing-distance and held-out counts are disjoint; the missing 4i mishit is counted only once.

4i 1/2/7 are clear low-flight carry outliers; 58° 1/5/6/8 have reviewed thin/skull evidence (low launch/apex and impact 15–19 mm down). Raw values remain available; no feed history or outdoor carry is rewritten. Per-shot height is captured, including the 4i 7 apex of ten INCHES, stored as 0 ft 10 in. Obscured 4i 6 landing angle is null. All inspected numbers remain source readings, not estimated distances. Standing instruction: always exclude clear mishits from bay analysis.

Validation: prior feed entries deep-equal original main; new entry is idempotent. Arithmetic/exclusion and reusable insight tests pass. Actual combined five-club day, 41 usable count, separate missing-distance expander and Coach pass at 320/390px with no page errors or overflow.

## Original DS-ADAPT 4H plan (v182; canceled and superseded by PING in v186)

October 1, 2026: new append-only bag-20261001-feed.json entries bench the owned KING TEC 4i,
set permanent ID c6 to active 5–PW (six clubs), add Cobra DS-ADAPT 4H Hybrid
(Regular Flex, right hand, KBS PGH 75 Graphite), and replace only the active
4-iron carry row with an unmeasured 4-hybrid row. Do not rename historical 4i
shots or transfer their yardages to 4H. Loft degrees/adapter setting are unknown.
The separate utility 2i stays active. Physical bag count reads the active iron range.
Hybrid aliases (4H / 4-hybrid) stay distinct from irons and have their own cumulative
order, roster-to-ladder match, and future session identity. Historical 4i remains visible.

Manual Add previously wrote only S.clubs, so shot logging never received a new club.
addManualClub now adds an unmeasured playing row for active/ordered clubs when a
label is supplied or recognized from name/specs; existing calibrated carries survive.
An optional playing label handles names with no club number. Sets are not inferred
as one playing club; bench/scouting entries do not enter the playing ladder.
BUILD and service-worker cache are v182.

Bag management: Remove from bag benches equipment and removes its playing rows,
retaining rounds and saved carry provenance. Iron sets expose individual members;
activeMembers tracks a partial set without pretending it is one club. Add a club
can replace one active member atomically. Reject changes exceeding 14 active/ordered
physical clubs including putter; balls/accessories count zero. Rejection must not
mutate either store. Backup/wishlist additions remain allowed at capacity.
Benched equipment uses full-width compact benchRow entries (v202). Add to bag is
one tap when there is room. At capacity, Swap into bag expands a full-width replacement
selector. Notes and adapter charts remain in Club details; the custom playing-label
field appears only when identity inference needs help. Inline validation keeps errors
beside the affected club. Do not restore the three-column type/name/pill bench layout
or display the replacement and label fields on every row.
startClub reuses the atomic add validation, retains the equipment ID and restores
savedCarries (including measurement provenance). Full bags require a replacement;
validation failures leave both stores untouched. Empty iron-set containers cannot
be promoted; their individually benched irons each have their own restore control.
The v201 release fixes the previously missing reverse action.

Validation: bag-management integration tests cover an existing calibrated install,
append-only history, idempotence, 4H/4i separation, 14-club rejection without mutation,
replacement, individual iron removal and preserved bay history. Round review/import
regressions pass. Browser visual QA could not run: no Chromium is installed and the
Playwright browser download is truncated; package installation is also unavailable.

## Carry ordering (v183)
Carry ladder and playable club choices use orderedCarries(): a stable descending
view of the saved carry, with unmeasured values last. No estimates fill missing
yardages. The underlying array is not reordered: data-carry and bay-offer indices
still address the original row, so saving an edited sorted view cannot put yardages
on another club. Gaps compare adjacent displayed rows. Adding, saving, accepting
a bay offer and loading an existing device all render in distance order. Equal
distances retain their existing relative order. BUILD/cache are v183.

## Duplicate benched hybrid cleanup (v184)
Jack reported the DS-ADAPT hybrid appears twice and explicitly requested removal
of the bench entry. A new apply-once bag feed entry removes matching backup hybrid
roster entries, including device-generated manual IDs. Hyphen/space/case variants
of DS-ADAPT are normalized. Only backup hybrids match; active 4H, DS-ADAPT woods,
other bench clubs, carries, round and bay history are untouched. club-remove's
original target-ID behavior remains supported. The optional match is restricted
to backup hybrids and requires a model substring. BUILD/cache v184.


## Unified bag scan list (v185)
Bag now renders compactBag(lineup) inside In the bag, combining active equipment
and saved playing carries in one expandable row per physical club. Iron sets expand
into their active members; putter appears after unmeasured clubs, accessories last.
Rows sort by saved carry descending; missing carries remain pending. There is no
second Carry ladder card. Each row expands for original-index carry editing, measured
provenance/offers, gap to the next displayed carry, temperature adjustment, full notes,
adjustment chart and removal. Individual iron removal uses data-member; do not remove
the whole set when a member row is selected. Save carries uses the same original rows
and wedge synchronization. Existing notes and historical data are not rewritten.
Persistent details IDs preserve expanded rows through a rerender. Bench and specialty
wedge tools remain separate. Full-history buttons use the individual iron member or
carry-row canonical key, including unmeasured clubs and iron members without a carry row.
Their data-from="bag" context returns to My Bag; history does not write player data.
BUILD/cache v219.
Validation: bag-management checks one row per physical club, thirteen unique carry
inputs, descending display, per-member removal, preserved chart, and no duplicate
ladder. tests/club-history.cjs verifies origin-aware navigation and complete player-state
preservation. Club-history browser tests target 320/390/1440px, repeated Bag/history/back
navigation, cumulative entry, source navigation, unmeasured clubs and stored-data preservation.
For v219, browser execution was unavailable in the cloud workspace; Jack explicitly
approved publication with phone/desktop visual verification unverified on October 8, 2026.


## PING G440 replaces canceled hybrid order (v186)
October 1: Golf Galaxy canceled the Cobra DS-ADAPT 4H order. Jack ordered PING
G440 4H, 23°, right hand, ALTA CB Blue 70 Graphite Regular (73g), expected today.
New apply-once entries in bag-20261001-feed.json patch the existing hybrid slot
(permanent legacy ID bag-ds-adapt-4h-20261001) to the PING with ordered status.
Keep that internal ID for existing-install continuity; it is not the equipment name.
Set current 4H loft to 23°, clear unverified carry/provenance, update both iron
notes, correct the canceled-order history and add the actual PING purchase history.
The original feed entries and release history remain archival, not current gear.
4i sessions stay 4i; DS-ADAPT woods stay unchanged. One 4H slot, 14 physical clubs
including putter, no invented PING measurements. BUILD/cache v186.


## Responsive desktop workspace (v187)
At 1000px and wider, appended styles.css rules expand the shared app shell to
1600px, move the existing #nav to a fixed left rail, and wrap section shortcuts.
render() sets #view data-page/data-layout after route resolution; cumulative is
explicitly scoped to sessions + cumulative. Today, Game and Coach pair direct
cards; other direct children span both columns. Cumulative pairs its practice
plan with its rolling indoor carry visualization and retains full-width intro,
section navigation and detailed tables. Bag remains one distance-sorted roster.
No duplicate DOM, viewport-dependent storage, feed changes or separate desktop app.
The 1000px breakpoint leaves phone and tablet layouts intact; narrow forms and
live scoring do not inherit dashboard grids. Retain these scopes when adding views.
Build and service-worker cache are v187.

Validation: tests/desktop-browser.cjs drives all five main tabs and Cumulative
at 320/390/1000/1440/1920px, checks page overflow, desktop rail, paired plan/chart,
mobile stacking, expandable club and runtime errors. Run with CADDIE_CHROMIUM
when using a supplied Chromium binary. Round tables now scroll inside their card
at narrow widths rather than pushing the whole page sideways. The desktop hides
the redundant Cumulative quick links because the complete section jump bar is visible.

Verified in Chromium: the five-width desktop suite and all four relevant data/
render suites pass. The older cumulative-browser.cjs has a pre-existing stale
147.2-yard expectation (current feed renders 149.7); reproduced on untouched v186.


## October 1 TrackMan PDF ingestion

`range-20261001-feed.json` loads after the October 1 bag feed. Two independently identified
bay records preserve the PDF source blocks; a new club-update replaces the G440
"sim data pending" note without touching its specifications or outdoor ladder. `scripts/import-oct01-pdfs.py` reproduces
`data/range-2026-10-01.json` and the feed from the two source PDFs. PDF units are meters
and m/s: divide distances by 0.9144, speeds by 0.44704 and height by 0.3048 before
analysis. Numeric shot height is feet, as expected by `apexFeet()`. Preserve source tokens
and page/shot numbers. Crossed-out source rows carry explicit exclusions; the existing
two-thirds airborne-cluster rule additionally catches uncrossed clear tops. 96 source
rows, 16 held out, 80 usable across six clubs. A −1 smash value means unavailable, not
a numeric observation; missing club speed does not invalidate measured carry. Per-metric
sample counts use valid rows only. Source Side has unspecified endpoint and is kept as
`sideYards`, without inventing carrySide/totalSide. Face-to-path is measured, but path,
face angle and attack angle are absent and stay null. Different PDF blocks remain
separate for diagnoses; full-day means are descriptive only. No outdoor carry ladder
updates, sleeve-setting inference or ball/normalization assumptions. First October 1
4H data belongs to the active PING G440; the canceled Cobra hybrid has no session here.


## October 1 supplementary videos (v191)

Four uploaded screen recordings are transcribed in `data/range-2026-10-01-videos.json`.
`scripts/import-oct01-videos.py` appends unique correction/new-bay IDs to the Oct1
feed: enrich PDF2's existing eight 3W and seven 5W rows (reordered in the videos),
then add one six-shot 3W bay and one six-shot 5W bay. Original three PDF feed entries
and original PDF transcript are immutable. Existing-install and fresh-install results
must agree; reapplying feed must be idempotent. The v191 checkpoint was 108 captured,
16 held, 92 retained; it is superseded by the v192 Map My Bag reconciliation below.
Do not rerun legacy generators on a published feed: a full rebuild requires PDF,
video, then Map My Bag stages in that order, preserving all apply-once IDs.

Normalize ON applies to the videos; PDF normalization remains unknown. Carry/spin/
ball-speed matching plus bounded total differences prove the existing shot identity,
not their row ordinal. A few totals differ by ~2 yd between views: preserve PDF
values in summaries and show differing `videoTotal` separately in exact shot data.
All video readings are archived, including 1.51 smash for the excluded 5W with
missing PDF smash. Do not overwrite original missing sentinel, carry, total, height,
source exclusions or other original readings. Add only visible path, attack, launch
direction, curve and carry-side fields. Face angle remains null. Source comparison
indexes and differences appear only when present in the horizontally scrollable
exact-data table; they are not evidence of recoverable performance.

`data/SWING_RECORD-2026-10-01.md` contains the complete-day evidence and bag decision.
Equipment advice must begin from current source rows, dated club/settings identity,
deduplication, common exclusion policy, per-block results and metric counts. Do not
answer from a stale memory or loft spacing alone. The v191 wedge/5i recommendations
were provisional and are superseded by the same-session v192 evidence below.
No return, club purchase or outdoor carry update is implied.
The current 3W is last-reported B6, not A3; the current wedges are 50°/58°.

Validation: Oct1 importer, source matching, missing-field/exclusion preservation,
108/92 reconciliation, repeated import and existing/fresh-install parity; exact
column render checks; reusable bay-insight and round-review/import regressions.
Browser QA attempted but unavailable: no Chromium binary; browser download blocked
by environment network policy. This is a data/table-column update, with existing
scroll container retained. The v191 checkpoint has its own regression assertions.

## October 1 Map My Bag consolidation (v192)

Jack explicitly identifies the earlier six-shot 3W and 5W clips as part of this
one 12-club / 72-shot Map My Bag. `data/map-my-bag-2026-10-01-transcript.json`
contains 60 additional source rows, source timestamps and missing cells;
`scripts/import-oct01-map.py` validates and emits an append-only feed patch.
It updates the former six-shot 3W bay into one `sessionKind: map-my-bag` session,
and retires the split 5W card only after preserving all six wood rows verbatim.
Historical feed entries and transcripts remain recoverable and immutable.

66 map shots have complete carry/total. All six 2i rows lack individual distance
columns in the recording: archive delivery evidence outside `rangeShots`, show
164.1 yd / consistency 9.1 as a clearly qualified source summary only, and never
create six fabricated 164.1-yard readings. Full day: 162 distance-bearing source
rows, 16 held, 146 retained, plus six distance-missing map rows. 3W n24 and 5W n22
are unchanged; 4H gains six unique map shots. Normalize ON in the map, environment
unknown. Source Consistency is not sample SD; visible rounded rows can re-average
0.1 yd differently from the source header. No 80% exclusion or arbitrary outlier
trim: all 66 complete map rows pass the standing clear-mishit rule.

Opening any range or Map My Bag entry reviews the whole day (v198). The Original
sessions disclosure opens an explicit source-only view with its own cohort. The Swing Lab selects the newest explicitly identified Map My Bag
instead of an older map with one more club. Existing chart/table layout is reused.
Keep historical and playing carries intact. Current source-map evidence:
4H 174.9 / 5i 163.5 / 6i 156.6; 50° 113.1 / 58° 97.0. Pause the proposed 5H and
54° purchases; test repeatability and directional control. 3W/5W carry still
overlaps (197.2/192.4). Six-shot evidence is not a proven long-term improvement.

The separate round recordings were imported in v194 as `round-tm-20261001-v1`;
Jack's 5i-labelled tee shots are 4H, but this is not a global Map My Bag relabel.
Do not guess other round club identities from distance or treat round total as carry.
BUILD/CACHE v192 match. Tests cover 72/66 source coverage, distance-only exclusion,
verbatim wood preservation, map/day scopes, newest-map selection, unchanged rounds
and playing carries, append-only history and fresh/existing-client idempotence.

### Distance display precision (v193)
Display carry, total, apex, distance gaps and consistency in whole yards/feet across range tables, charts, cumulative summaries and club history. Preserve raw imports and calculation precision. `shotDisplayValue` formats all range shot tables; missing values remain dashes, source side/curve feet-and-inches strings retain their direction. Angle, speed and smash precision are unchanged.

### October 1 simulator round (v194)
**v197 deployment repair:** v196 merged but the publish workflow stopped on legacy `spyglass-shot-distance` display expectations (248.0/210.1/186.0/178.2). Test now asserts whole-number table cells while retaining raw carry/total isolation and nonmutation checks. Run the entire publish-workflow suite before publication; passing selected regression suites does not establish deployment success.
**v196 sparse-round rendering:** `round-review.js` renders only available summary cards, per-shot numeric fields and profile columns. Shows captured apex and launch; preserves meaningful zero. Never fills absent carry/path/speed. No all-dash delivery table; omit empty profiles. Source conflicts live in collapsed disclosure. No mutation of analysis input. Numeric speed/angle/smash precision retained; distances/apex whole units. Apply to all simulator reviews, not only Granite Links.
**v196 summary enrichment:** Two screenshots and three Oct2 capture-time recordings supplement the Oct1 round, not a new round/session. Append-only performance/review and putt corrections retain all 51 shots and 18 scores. TrackMan performance: FW4/13, GIR7/18, average drive211yd, longest277yd, scrambling55%, putts28. Analytics stored separately in review.companion: tee245.78 unit unshown vs summary211.07yd; scrambling9/11 vs55%; inside6ft3/10 vs6/10. Preserve these definition/scope conflicts rather than choosing by convenience. SG-16.45 sums from -4.98/-8.14/-1.52/-1.81 but benchmark unknown; no handicap-loss claim. Approach8/19 greens is shot-level, not GIR7/18. Zero-denominator putting buckets are missing evidence. 80-28=52 vs51 captured nonputt observations leaves one unresolved accounting stroke; H17 association is a possibility, not an invented penalty. No new carry evidence. Exact chart bins not transcribed from unlabeled bars. Existing source-notes UI exposes conflicts; no layout changes.
**v195 course confirmation:** Jack identified Granite Links, Massachusetts, Granite/Quincy routing. Append-only targeted corrections rename the existing round and add a verification note; retain the original extraction as historical evidence. Do not rebuild the feed from the original transcript generator without preserving subsequent corrections. No score/shot changes or duplicate round.
`round-20261001-feed.json` is fetched and cached separately from Map My Bag. Stable apply-once round ID: `round-tm-20261001-v1`. All 18 headers sum to 80 on par 71 (39/41). `scripts/import-oct01-round.py` preserves the 51 non-putting observations with frame references and six visible metric columns. Course identity is unconfirmed, not guessed. H5 selected 5i is confirmed 4-hybrid at 24.5°; only tee identities are confirmed. Non-tee clubs/intent stay unknown. H17 zero-total row remains flagged; no invented penalty or putt count. Carry F is flat carry and is valid carry evidence when visible; these recordings instead show height/spin/launch/delivery, so no carry is synthesized from shot-list total. No range, outdoor-statistics or playing-yardage mutation. Repeat import must remain idempotent.

## Daily range entries and optional section folding (v198–v199)

`groupedBayDays()` groups dated swing bay records for Days and lab bay logs. One date
means one Range day including Map My Bag. Unknown dates and other disciplines stay
separate. The full-day reader pools retained individual readings through the existing
`bayDayData()` API, with per-metric sample counts; summary-only readings are not
fabricated into shots. Source records and round/film identities remain intact.
`bayView('source:N')` is the explicit original-source view; source insight links use it.

`buildSectionFolds()` enhances h2 sections without reparenting cards or changing desktop
grids. Stop at independent native panels and navigation, as well as other headings:
v198 mistakenly included Bag history in the preceding Wedge yardage matrix fold.
Enhanced headings default expanded. Existing native section panels keep their authored
default until the user chooses otherwise. Both remember choices in the separate UI key
scoped to view, argument, segment and section identity. Round segments use one stable
scope whether opened from the main nav or a deep link. Preserve existing v198 choices.

One compact Sections menu shares the horizontal shortcut row. Collapse all/Expand all
cover both kinds of section. The menu closes after an action, on an outside tap, or on
Escape; it shows how many sections are collapsed. Bulk controls must not add a full row
above the useful page content. Shortcuts include native section panels and reveal their
destination and ancestor folds. Headings retain uppercase lettering and use chevrons.
Individual club rows, shot rows, evidence footnotes and read-more text are not bulk
section controls. No golf data changes when a section is folded. Browser regressions
cover 320/390/1440 widths, isolated boundaries, native/enhanced persistence, menu keyboard
behavior, all-panel controls, shortcut recovery, and the original daily range grouping.

Today's Conditions panel starts compact, retaining temperature, wind and the existing
temperature-only playing-distance read. Expand for freshness/location provenance and
Refresh weather/Change location actions. Stale weather still suppresses the playing
adjustment; no calculation or location-permission behavior changes. The focus card uses
the same page-level fold pattern, with its evidence disclosure kept inside. Neither
panel stays fully expanded after Collapse all; primary navigation and Play/Resume stay
accessible. Conditions and the focus card participate in section shortcuts and memory.

**v212 startup correction:** v211 mistakenly spread CameraOptions into Map3DElementOptions, passing unsupported altitudeMode at construction. Explicitly select center/range/heading/tilt/roll for startup; altitudeMode belongs only in flyCameraTo endCamera, but its value must be RELATIVE_TO_GROUND (see v213 correction). The strict constructor browser mock now rejects unsupported options; it reproduces v211 startup failure and passes with this correction. This is contract/mock validation, not live device imagery verification.

**v211 tee camera:** 3D initialization and each hole entry frame from behind the saved/reference tee toward the green, independent of GPS measurement origin. Back to tee restores this viewpoint; Hole guide is the first tab and Interactive map the second (v248, reversing v243). Serialize asynchronous stop/start camera calls with revision guards so stale work cannot cancel a newer frame. Club/GPS updates retain camera. **The flyover described here (every route point, 2.8-second legs, 200 m / 58° since v223) was replaced in v247 by the scripted tee → landing → green tour — see *Fly hole is a scripted tour* under Course Prep.** The ground-relative camera, serialized camera queue and revision guards are unchanged. Real Google imagery is not available to automated QA without the device-held key.

**v213 camera correction:** Real Google SDK 3.66.7 was loaded without a key for API contract checks. It confirms v211 constructor rejection and rejects v212 flyCameraTo with `InvalidValueError: in property endCamera: Altitude mode CLAMP_TO_GROUND is not supported for camera animations.` Camera targets now explicitly use altitude 0 + RELATIVE_TO_GROUND; ground-clamped markers/lines remain correct. The real SDK accepts this request past validation; no licensed imagery or device rendering was certified. Never copy marker altitude modes into camera calls. Draw overlays before camera work. Catch asynchronous camera rejections locally, retaining map/markers/yardages with direct-property framing (preserve observed absolute center altitude) and a brief toast; do not call mapError for optional camera motion. Regression covers rejected animations at entry and via controls, data preservation and all 18 camera modes.

**v214 map navigation:** Two main buttons (Hole guide / Interactive map; v248 order in prep and live popups), 3D controls (Overhead removed in v224) and secondary Simple map. Course entry opens Hole guide (v248); Interactive map opens 3D, using Simple map offline or without a key. Preserve selected-view retention between holes, API retry view restoration, camera reuse, shared coordinates and yardages. Planner target CTA opens the current interactive style. Real browser QA must cover 320/390 widths, selected/hidden control states, style switches, keyless entry and actual offline fallback with a configured key. As of v224, modes are guide/route/3d; legacy satellite resumes map to 3D; map is a navigation action only.

## November 4 hybrid range session (v278)

Source: two TrackMan Range-mode screen recordings (3 Hybrid filter, 32 rows; 4 Hybrid
filter, 12 rows), transcribed into `data/range-2026-11-04-hybrids.json`;
`scripts/import-nov04-hybrids.py` emits the apply-once `range-20261104-feed.json`
(fetched after `bag-20261024-feed.json`, cached in sw.js). Both row sets re-average to
the app's own header carry (165.3 / 153.4), and every row passes face − path = face-to-path
and ball ÷ club = smash (`tests/range-nov04-hybrids.cjs`, in the publish workflow).
Cells that never scrolled on screen are null, never guessed: 3H #8 (carry/total/apex only)
and 3H #18 (club speed + an 11-yard top).

**Mishits — Jack's chat instruction, Nov 4: "remove the mishits".** The rule shown to him and
applied as `mishit:true` + `mishitReason`: no club read, smash < 1.40, or apex < 40 ft. It is
stricter than `isClearMishit()` (which would only drop the tops) and deliberately so for this
session; it holds out several low 1.50-smash bullets that still carried 170+. 3H keeps 16 of 32,
4H 6 of 12. Do not re-derive these averages with the carry-only rule.

Clean reads: 3H 187.3 carry ±7.1 / 223.3 total, 87.6 club / 128.1 ball, 10.2°, 3,313 rpm, apex 53 ft;
4H 178.5 ±5.4 / 200.2, 83.3 / 120.5, 13.3°, 3,906 rpm, apex 67 ft. Gap ≈ 9 yd carry, 23 yd total.
Both park as `meas` offers on the `3-hybrid` / `4-hybrid` carry rows (v278). **v279: Jack then said
"make sure carries are updated with these new distances"**, so two more apply-once `carry-update`s
set the LIVE carry to the offer in whole yards (3H 187, 4H 178 — every ladder row is whole yards;
`meas.carry` keeps 187.3 / 178.5). They send `carry` with no `meas`, so the parked provenance stays on the row. This is his
explicit call overriding the standing "don't promote an indoor number" rule for these two rows only;
normalization, ball and venue were not shown, and a later outdoor number of his still wins. Two early-session recordings (6 × 3H, 6 × 4H) are
warm-ups by Jack's word: kept in the source record only, not on any card or average.
Path stays out-to-in (3H −2.7°, 4H −1.7°) with face-to-path +4.1° / +2.9°: same fade pattern.

**v280 — the mini driver, same day (Jack, 19:02 ET: "mini driver … numbers from today since
that's back in the bag").** A third recording, TrackMan club filter **"3 Wood"** — the same
3w-label-for-the-mini mapping as Sep 14/15; the DS-ADAPT 3-wood was returned Oct 24, so the
label cannot mean it. Source role `mini` in the same transcript, built by the same importer and
rule: 8 rows, #1 and #2 held (apex 33 / 28 ft), 6 clean at **201.1 carry ±15.8 / 229.5 total**,
93.0 club / 134.5 ball, 10.6°, 3,664 rpm, apex 63 ft, path −2.8°, face-to-path +2.1°. Its Avg
row never scrolled into view, so the only check is per-row column alignment (all 8 pass). #3
(1.40 smash, 5,862 rpm, 173.5) stays in by the rule and is why the spread is wide. Entries:
`club-update add-minidriver` → `gaming` (13 clubs), a new `Mini Driver` ladder row after Driver
with the `meas` offer, then the live carry **201**, plus a history line. Loft is carried forward
as the last reported 15.5° — not re-read.

**v281 — off the deck (Jack, Nov 4: "These are off the deck numbers too fyi").** Every Nov 4 shot (3H, 4H, mini) was hit off the ground, not a tee. Eight apply-once labels: a `bay-update` per bay (setup ends `· off the deck`, limits lead with it), a `carry-update` per row re-sending `meas` with `how` prefixed `off the deck` and NO `carry` key (live carries stay 187 / 178 / 201), the mini's `noteGist`/`note`, and a history line. A teed mini carry is unmeasured — do not infer one.

**v282 — mini history and loft (Jack, Nov 4).** The mini is **13.5°** today (v280 carried 15.5° forward — wrong). The Sep 14 Map My Bag (182.4, n=6) and Sep 15 range (167.5 clean, n=8 of 10) mini groups were labelled `3w · TrackMan label` and so canonicalised to the 3-wood; two `bay-update`s re-send those bays' `clubs`/`delivery`/`rangeShots` WHOLE with the label `Mini Driver · TrackMan 3w label · 15.5°` (bay-update merges `detail` shallowly, so a partial array would wipe rows). `round-review.js` `bayKey` maps any `Mini…` label to `mini-driver`, so Ballybunion's mini compares against Sep 14. **Standing fact (Jack, Nov 4): at the sim every club is hit OFF THE DECK except driver.** Read every bay carry that way; a teed carry for anything but driver is unmeasured.

**v283 — Sep 15 mini table (Jack's recordings, Nov 4).** Two screen recordings of the same 10-row TrackMan "3 Wood" table (screen order differs from the stored order; matched by carry) — transcript `data/range-2026-09-15-mini.json`, all 12 header averages re-derive. Every stored value agreed; the update only fills blanks (smash, launch, launch dir, attack angle, apex and the missing speeds/delivery) and applies the same Nov 4 rule as today: 4 clean at 173.5 carry / 204.5 total. Sep 14 has no shot table (Jack couldn't find one).

**v284 — second Sep 15 mini table.** Jack's 19:34 recording is a separate 7-row TrackMan "3 Wood" (= mini) table from Sep 15 (his date; none on screen), not on file before — new bay `bay-20260915-mini-b-v1` dated 2026-09-15 so it joins that day. Transcript `data/range-2026-09-15-mini-b.json`; all 13 Avg-row figures re-derive within display rounding. Nov 4 rule holds #2 (apex 39) and #5 (top): 5 clean at 179.9. Sep 15 combined: 177.1 over 9 of 17. His earlier 19:22 video was a duplicate of 19:20 (same 10 rows).

**v285 — Nov 4 sim tee shots (Jack, 20:07–20:08).** From a TrackMan sim recording (Tiburón Gold, two sets) Jack wanted the tee-shot stats only, NOT the round: TrackMan `Dr` = Stealth 2 Plus driver, `3w` = the mini, all off a tee; the one 3h tee shot (a top) is out. Transcript `data/sim-2026-11-04-tee-shots.json` (carry, total-to-finish, club speed, smash, F-P, spin, apex — ball speed/launch/path/face not on those tiles). Two bays on Nov 4: driver 3 clean of 5 at 215.1 (smash 1.38 and 1.35 held), mini 5 of 5 at 205.3 / 217.1. Driver offer parked as `meas` on the Driver row (live 235 unchanged); mini gets a `Nov 4 · teed` note tile only, its live 201 (deck) unchanged. Sim totals are distance to where the ball finished on the course, not range totals.

**v286 — range days list longest club first (Jack, Nov 4).** `bayView()` sorts the combined day's clubs by `bagRank()` (index in `BAG_CANON` via `clubCanon`, unknown last, stable) before building the charts, Exact club data and the per-club shot tables. Presentation only: `bayDayData()` and the takeaways keep source order.

**v287 — one card per finding kind (Jack, Nov 4: "u just say the same thing for each club").** `build()` is UNCHANGED (Coach's sim plan still takes one card per club from it). `render()` passes cards through the new exported `group()`: cards of one kind on 2+ clubs become ONE `bt-group` card — a verdict line naming the club with the most and least of the kind's key figure, a per-club table (`cmp` cells set in each `add()`, whole yards, clubs sorted by carry), one shared meaning and one next test from the `GROUP` table. A kind on one club renders as before. A new finding kind needs a `GROUP` row and a `cmp`/`key` on its `add()`, or it renders per club. Nov 4 shows one Carry vs roll card for driver, mini, 3H, 4H (driver/mini totals are sim finish distances).

**v288 — Compare clubs on Bag (Jack, Nov 4: "pull up multiple clubs to compare the sim stats").** `compareCard()` sits right under *In the bag*. It is a READER over `swingEvolutionRows()` (`compareClubData()`): the same retained-shot blocks as club history, shot blocks only (summary-only records are not averaged in), weighted by each metric's own n, and teed blocks count for the driver only (everything else is hit off the deck at the sim). Roll = mean total − mean carry. Chips list every club with data in `BAG_CANON` order; `·out` means the club is not on the ladder now (returned 3W still shows). *Latest day* uses each club's own latest day, so clubs can come from different days, and the table's last row says which. The picked clubs and source live in the UI key `caddiehq_compare_v1` (localStorage, outside golf data and backups). Verified at 390/320: bars + 11-row table fit with no sideways scroll; 3W/5W/3H read 196/194/187 carry, 61/64/53 ft apex.

## November 11 sim session (v291)

Source: Jack's two TrackMan Shots-table screen recordings — "3 Wood" (15 rows; **the mini driver**,
Jack in chat: "3 wood is mini of course"), 4 Hybrid (6) and 3 Hybrid (26) — transcribed into
`data/range-2026-11-11-sim.json`; `scripts/import-nov11-sim.py` emits the apply-once
`range-20261111-feed.json` (fetched after the Nov 4 feed, cached in sw.js). The importer REUSES
`held_reason()` / `build()` from `scripts/import-nov04-hybrids.py`, so the mishit rule is the Nov 4
one by construction (no club read, smash < 1.40, apex < 40 ft). **Every column** of each table
re-averages to the app's own Avg row (`tests/range-nov11-sim.cjs`, in the publish workflow).

This app build shows a **"Smash index" % column, not smash factor** (96 for a 1.44 strike). `smash`
in the source record is derived ball ÷ club; the raw column is kept as `smashIndex`. Do not feed the
% into anything that expects a smash factor.

Clean reads, all off the deck: mini 195.6 ±10.4 (7 of 15), 3H 190.4 ±9.3 (11 of 26), 4H 177.6 ±4.4
(4 of 6). The on-screen averages with the tops in (176.7 / 154.9 / 174.0) are not club numbers.
**Offers only**: Jack sent the numbers without asking for carries to move, so each sits in its
carry row's `meas` (replacing the Nov 4 offer) and the live carries stay 201 / 187 / 178. The feed
has no `carry`/`force` entry and the test asserts that. A 4-shot 4H sample is thin; say so before
anyone reads the 12.9-yard 3H–4H gap as settled.

## Caddie HQ Links — Play Links (v308, December 16 2026)

**Phone and Book controls (v313 draft).** In Play Links v4, Flyover places distance labels around the Back button using its measured bounds. Keep the existing shot path and yardages. `tests/links-live-browser.cjs` checks the bunker label at Granite Links 27 at 390 × 844 and 320 × 620. The plan and hole map changes apply only inside Lab → Classic Links.

**Default entry.** Today → Play Links, Overview → Play Links, Today → Tools → Play Links, Round prep, search and the one-time `?links` shortcut all open the full-width game. Book is opt-in. The top-left arrow returns to Caddie HQ. Today returns to Today. Lab → Classic Links retains the existing daily game, historical records and shareable cards. The old Slingshot selection is retired. Legacy players default to Trace if necessary. The open stripe proposal for the Classic renderer is separate.

**Boundaries.** Load links-game.js before app.js so the very first Overview and history restoration can launch it. The same-origin document links-v4/index.html runs in a modal, with outer safe insets. It accepts course directory entries and the existing course-pack loader plus a copy of carry rows. The game uses stock playing carry by default and can switch to measured carry. Generic examples fill a missing bag. Game edits, saved lines, putting sessions and tournament records are stored only under chqlinks:v4:*. No Caddie HQ round, bag row, course plan, handicap or Classic score is written. Dismount the document when leaving. Avoid remounting on background feeds. An unavailable initial map tries saved maps, then offers retry, Classic or return.

**Courses.** Filter unmapped holes while retaining physical numbers and matching the original tee positions. The current directory includes 477 playable holes at 26 courses. Three scorecard-only courses have no playable geometry. Tournament nines need the entire named nine. Preserve the existing verified downloads and cache policy, and never embed or precache an extra copy of a pack. Scenery, elevation, green contours, weather and shot outcomes are simulations. Keep OpenStreetMap attribution. Aiming, flyover and overlay share a camera model. Planning and replay consume no shots. Four swing inputs, three putting styles, a nine-putt ladder, 100 samples per club, notebook and tournament play are accessed from the game.

**Verification.** Keep all runtime assets in sw.js and tests/live-shell.cjs. Run tests/links-live-{courses,bag,career,browser}.cjs, tests/links-exit-browser.cjs and tests/links-practice.cjs. Browser suites use isolated storage. Physical iOS audio and GPU performance require hardware verification.

### Classic Links (original game, v277 onward)

**What it is.** A perspective golf game played on the app's mapped courses with Jack's own
bag. Full shots use a behind-ball 3D view and a following camera; putting and the optional hole map remain 2D. Entry: Play Links → Lab → Classic Links. The view is `links` (parent `rounds`); it uses the compact `cpfocus` masthead like Course
Prep, and while a round is on screen `body.lk-ingame` hides the masthead and bottom nav so the hole
canvas and the control dock fit one phone screen (Quit inside the game restores them).

**Sizing (v253, from Jack's first phone screenshot).** `.lk-game` is a flex column whose height is
`100dvh − var(--lk-top) − env(safe-area-inset-bottom) − 10px` (fallback `--lk-vh` from
`visualViewport.height`); `fit()` only measures the section's top. The stage is `flex:1` and the dock
is `flex:0 0 auto`, so the canvas takes whatever the controls leave. v252 used `innerHeight` with no
safe-area allowance and put `overflow:hidden` on the body, so on an iPhone the Strike button sat under
the home indicator and could not be scrolled to — never lock page scroll in-game; the canvas already
has `touch-action:none`. **The wider bug was `margin:0 auto` on a flex-column child**: it cancels
stretch, so `.lk-game` and the menu `.wrap` laid out at max-content (520 px) and were clipped on a
390 px phone — the hole was centred on a canvas the player could only see three quarters of. Both carry
`width:100%` now. The menu leads with the picked course, Front 9 / Back 9 / 18 and **Tee off**, with a
compact two-column course grid underneath (14 full-width cards had pushed Tee off ~800 px down).

**Module contract.** `links-game.js` exposes `window.CaddieLinks = {render, mount(node, bridge),
unmount, debug}`. `render()` returns the markup; `render('links')` in app.js then calls
`mount(document.getElementById('lk-root'), { state:()=>S, clubCanon, toast, onExit })`. Every other view
calls `unmount()`, which cancels the animation frame, timers, listeners and the body class. The
module never reads or writes golf state: it only READS `S.carries` through the bridge and writes its
own `localStorage` keys `chqlinks:mode|course|len|boost|best|cam|hand|records`. Those keys are deliberately outside
golf backups (game preferences, not golf data).

**Courses.** The menu lists `window.CADDIE_PREP_COURSES` (the generated directory). On Tee off the
game calls `CaddieCoursePacks.ensure(id)` — the same download/cache path as Course Prep — and
converts the pack once per session (`convertPack`): lat/lon → local yards on a tangent plane at the
course center, Ramer–Douglas–Peucker simplification (0.8 yd greens/bunkers/tees, 1.5 yd otherwise),
and a tee snap: each hole's first route point moves to the centroid of the mapped tee polygon whose
route length best matches the default-tee card yardage (within 35 yd and closer than the raw route).
Holes with `mapReady:false` or no path are skipped; Front 9 / Back 9 / 18 filter by hole number, so
Metedeconk 19–27 and Beekman's third nine are not playable until mapped. Where a pack has no green
or fairway polygon the game draws one (a 13-yd green at the pin; a fairway strip along the route) and
generates trees between holes; these are game art, never written back to packs.

**Bag.** `liveBag()` builds the club list from `S.carries`: id = `clubCanon(club)`, carry =
`meas.carry` when a TrackMan measurement is parked on the row, else the live `carry`; consistency =
`meas.cons` or a category default. Left/right tendency, side spread and roll come from a built-in
table of Jack's Map My Bag sessions (9/14 driver, 10/1 everything else) keyed by canon id, with
category defaults for clubs that table lacks (marked `~` in the menu's bag table). A menu slider adds
0–25% (default +10%) to every carry and roll because indoor Normalize-on readings run short of
outdoor stock numbers — a starting guess, not a measurement. Editing carries belongs in Bag, not here.

**Shot model.** Carry = club carry × lie factor (rough .92, bunker .80, trees .55) × shape/trajectory
factor; wind adds ±0.5%/1% per mph along the line (×0.5 low, ×1.4 high) and a crosswind drift.
Landing noise is Gaussian: long/short SD = consistency/2 × swing fraction × lie spread, lateral SD =
measured side spread, both scaled by contact quality (pured ×0.45, solid ×1, struck ×1.7) and by
over-swing. The club's average side bias is added every shot (the 4H starts right, the 50° left).
Roll = measured roll × swing fraction² × surface (fairway .85, green .5, rough .3) × shape (draw +15%,
fade −10%, low ×1.6, high ×0.5). Water = +1 and a drop behind the entry point; OB = stroke and
distance. Gimmes inside 2 ft are conceded and counted.

**Swing styles** (menu, remembered): *Slingshot* — tap the course to aim, pull the side grip down
and release. The rail fits 0–110% power inside the stage; slide more than 65 px sideways to cancel.
The aim stays fixed while loading power. Use the drawer for draw/fade and Low/Stock/High;
release jitter grades contact. Arrow keys adjust rail power and Enter/Space swings; Escape cancels.
*Trace* — draw the swing: down = backswing
(length = power), up through = path angle, finish x = face; face-to-path gives curve per ball-flight
laws; a short follow-through is a punch. *Shape dial* — set draw/fade, trajectory and Full/¾/½, then
Strike: a ring closes on the ball and the tap timing is contact (center/toe/heel). In all styles a
tap on the hole sets the target line and the camera turns to it.

**Putting.** Each hole's green has a seeded slope (overall tilt 0.4–1.8% plus a crown or bowl),
drawn as downhill chevrons in a zoomed green view. The ball rolls with stimp-style deceleration
(1.9 ft/s²), slope acceleration (g × 5/7 × grade) and lip-outs above ~4.6 ft/s. The player sets the
line by tapping and sees the predicted path at perfect pace (binary-searched to
finish 1.5 ft past); the side rail scales that speed, with 100% ideal pace. Start line gets ~0.2° noise.
The sage green palette and lighter, more widely spaced slope arrows keep the ball readable.
Playback now samples the unchanged simulated path over a distance-based 1–3.2 seconds (120 ms
with reduced motion). It never changes the final ball position, lip-out or score. During playback,
the readout shows feet/inches to the cup and the original putt length; Finish putt resolves it once.

**Camera and rendering (v261).** `links-scene.js` lazy-loads the local Three.js r186 ES module. It
renders the same local-yard polygons used by scoring, original simulated tree positions as instanced
alpha-cutout billboards, a ball, club, flag, projected landing ring and flight trail. Perspective camera
starts 18 yd behind / 11 yd above the tee ball (14 / 8 on other lies), then follows full shots. Tap aiming raycasts against the
planar ground; sky/distant rays retain the last valid aim. `chqlinks:cam` remembers Shot / Hole;
on the green the 2D putting view overrides it. The mini-map filters out fairways and greens assigned
to other holes. DPR is capped at 1.5, trees at 1,100 near the active route, and geometries are merged
by surface. Idle frames stop after the camera settles (water ripples hold them ~4 s longer — see *Water
ripples*). Context loss or module/texture load failure
falls back to the existing Canvas 2D renderer. Unmount disposes GPU resources and guards late imports.
The original Canvas static-layer cache and dynamic overlays remain the map/putting/fallback path.
Reduced motion skips chase movement and flight effects.
Camera easing uses elapsed time, not a fixed fraction per frame. Planar surfaces draw as an ordered
paint stack (wood, fairway, tee, water, bunker lip, sand, green, address mat) with depth tests/writes
disabled only for those overlays. The rough base still writes depth and objects keep normal depth
tests. Tiny height offsets alone allowed competing ground surfaces at shallow camera angles;
the stack removes that conflict without changing course geometry or scoring. Near clip is 0.5 yd.
This addresses Jack's recorded fairway flicker; native iPhone GPU reproduction/confirmation is pending.

**Sun-cast shadows (v273, PR #81; authored as v265, rebased as v267 then v273).** One `SUN` record in `links-scene.js`, derived from the existing
directional light (south-west, 49.7° up — a fixed afternoon), drives every ground shadow in the 3D view:
`dir` is the light's ground direction away from the sun, `stretch` = cot(elevation) is how far a point
at height 1 throws its shadow, `along` = 1/sin(elevation) is how much a round shape lengthens, and
`flat` is the quaternion that lays a unit plane on the ground pointing along `dir`. A tree's canopy
shadow is an ellipse thrown from the crown's centre (62% of the tree's height) by `hc × stretch`,
`0.88 × height` across and `along` times that lengthwise — v255–v264 parked a round blob beside every
trunk on the same side whatever the light. The flagstick throws a 0.12-yd strip `3 × stretch` long from
the pin. The ball's shadow sits under a resting ball and slides along `dir` by `height × stretch` in
flight, still shrinking with height but fading half as fast as v258 (`.65/(1+h/90)`) so it stays
readable at apex. Shadows are the same `shadowMat` radial texture as before (instanced for trees), so
the frame cost is unchanged: `debug().drawMs()` measured 4.24 → 2.46 ms at 390 and 2.31 → 1.36 ms at
320 in headless SwiftShader, the same 27–28 draw calls, which is noise either way. The 2D hole map and
putting view keep their stylised fixed-offset blobs; `scene.info()` now reports `sun`, `ballShadow`,
`ballPos` and `poleShadow` so a test can assert where a shadow went. Verified by
`tests/links-shadows-browser.cjs`: an isolated-renderer fixture reads WebGL pixels (ground under the thrown
shadow darker than the mirrored point and open fairway; the sun side of the trunk unshaded; flight offset
16.97 yd at 20 yd up along `dir`; the pole strip 1.5 × stretch from the pin), then the real app at
390×844 and 320×690 (14 courses, Wianno, 3D triangles, slingshot flight → aim, map paints, Night mode,
Quit and re-enter, golf state unchanged, zero errors). Nothing about a lie, bounce, score or pack changes,
so it is not behind a flag.

**Mown stripes (v312, branch links/20261204-mown-stripes).** Fairway and tee ground materials (the clones in `groundMaterials`) get an `onBeforeCompile` patch: after `#include <map_fragment>` the colour is multiplied by `mix(.9,1.08,smoothstep(-.18,.18,sin(dot(vMapUv,uStripeDir)*π/uStripeW)))`, i.e. alternating 6-yd bands (`stripe.w`). Ground UVs are the shape's local yard coordinates, so the band coordinate is in yards. `setHole` sets `uStripeDir` to the unit vector perpendicular to the first→last route point (so bands run tee to green); `info().stripe = {dir, width}`. Shading only: no polygon, lie, roll or score changes, so no flag; green, rough, sand and the 2D map are unchanged. The patch assumes three's fragment text contains `void main() {` and `#include <map_fragment>`; `tests/links-stripes-browser.cjs` catches a silent loss (pixel read: light band centres >6% brighter than dark ones on a synthetic fairway, no alternation along the hole; real app at 390×844 and 320×690). SwiftShader `drawMs()` main 1.09 / 1.12 ms vs 1.38 / 1.10 ms (noise). Real-device look unverified.

**Sunlit canopies (v294, PR #103, branch links/20261116-sunlit-canopies).** A tree crown is a camera-facing InstancedMesh card
(`leafMat`, a `MeshBasicMaterial` patched in `onBeforeCompile`), so it was one flat tint. The patch now passes the card's UV
to the fragment shader, which treats the card as a rough sphere: a normal `(q.x*.95, q.y*.8, .6)` from the UV, lit by
`uLeafSun`. That uniform is the same `sun` light that drives `SUN` and the ground shadows, rotated into camera space every
`render()` (`matrixWorldInverse` applied to the normalized light position), so the lit side of a crown always faces the
side the shadows fall away from. The lit side is warm and brighter (tone ×1.14), the far side cool and dim (×.56) and the
lower edge darkened (`ao` .6) where branches overlap. Vertex billboarding, card size, position and alpha cutout are untouched:
scenery only, so no lie, shot or score changes and it is not behind a flag. The two replacements assume three's shader text
contains `void main() {` and `#include <map_fragment>`; if a three upgrade changes either, the trees silently go flat again,
and `tests/links-canopies-browser.cjs` catches that (pixel read: sun side of a crown brighter and warmer than the far side by
a margin, `info().leafSun` a unit vector). Frame time, 390×844 / 320×690 SwiftShader `drawMs()`: main 1.26 / 1.16 ms, v294
1.00 / 1.17 ms (noise). Real-device look unverified. The 2D hole map is unchanged. The per-club dispersion item remains open:
Jack skipped PR #96 (bay dispersion), so do not resume it unless he asks.

**Water ripples (v277, PR #84, branch links/20261104-water-ripples).** The 3D water was a flat `MeshStandardMaterial`
teal (v252–v275). `waterMat` in `links-scene.js` is now one `ShaderMaterial` shared by every water polygon
(`groundMaterials.water` is the same object, not a clone, so one clock drives every pond): three sine wave
trains cross the surface in world yards (wavelengths ~11 / 5 / 2 yd), their analytic slope is the normal, and
the fragment mixes a deep and a shallow teal by wave height, a sky tint by Fresnel (so the surface turns pale
and bluer along a glancing look from the low tee camera), and a specular glint from the same `sun` light.
It includes three's fog, tone-mapping and colour-space chunks so it sits in the scene like the standard
materials; it keeps the paint-stack rules (depthTest/depthWrite off, renderOrder −60). **The clock only runs
when asked**: `render({ripple})` adds the frame's own `dt` to `waterTime` while `ripple` is true, so waking
never jumps the pattern, and `info()` reports `water` (mapped water near this hole, set in `setHole`) and
`waterTime`. On the game side `RIPPLE_MS` (4 s): any motion in `tick()` (camera, flight, fx, meter) sets
`rippleUntil = ts + RIPPLE_MS`; a `draw()` from outside the loop (a tap, a pull, a club change) calls
`wakeWater()`, which does the same and kicks the loop; and `tick()` stays busy on ripples alone only until
`rippleUntil`, so the idle-frame stop still holds — the water rests ~4 s after the last thing moved. Reduced
motion never ripples (clock stays 0). `debug().water` is `{has, rippling, msLeft, loop}`. Scenery only: a
water lie is the mapped polygon's call, and no shot, roll, penalty or score changes, so it is not behind a
flag. The 2D hole map and putting view keep their static stripe highlight. Verified by
`tests/links-water-browser.cjs`: an isolated-renderer fixture with a pond 48–72 yd out (the clock advances by
the frames' elapsed time while rippling and holds at rest; the surface pixels change while rippling and are
identical between two resting frames; a dry hole reports no water), then the real app at 390×844 and 320×690
on Wianno front 9 (hole 1 has mapped water in range: ripples alive right after the intro camera, asleep with
the loop stopped after the window, alive through a slingshot flight, asleep again; map paints; Night; Quit and
re-enter; golf state unchanged; zero errors) and a reduced-motion context (water present, still, clock 0).
Frame time is in the PR; the shader covers a few small polygons, so no measurable change was expected.

**Partial-swing spread flag (v297, beta, off by default).** Shot spread already scaled linearly with `frac` (shot carry ÷ the club's full carry), so a ½ swing scattered half as much as a full one. With `chqlinks:flags.tightPartial` on (menu checkbox *Tighter ¾ and ½ swings*, under the distance slider), `partialTight(frac)` in `links-game.js` uses `frac × (0.6 + 0.4 × frac)` for `frac < 1`: ¾ → 0.675 of full spread (10% tighter than before), ½ → 0.40 (20% tighter). It feeds `forecast()`'s `sc`/`sl`, so the landing oval and the Gaussian landing noise agree. Full swings (`frac ≥ 1`), putting, roll, contact grading and the flag-off path are untouched. The flag lives in `chqlinks:flags` (outside golf backups) and is read through `flagOn()`, so any later scoring-affecting option should use the same key. The numbers are a game-feel guess, not measured dispersion; per-club measured partial-swing spread from bay sessions remains the open item.

**Landing inspection.** Landing spot moves to an elevated close-up centered on the current
predicted carry point. Its anchor and heading stay fixed during tap/drag aiming; it never moves
the ball or takes a stroke. Back to tee/ball returns to the address view with aim/club/shape intact.
Landing inspection hides swing input, works in all three styles and the map fallback, and resets
on a new hole, replay or full-hole map selection. It is transient, not persisted with camera preference.
The close-up uses existing game geometry, not a new Google map or surveyed terrain.

**Classic phone controls (v313).** The header contains the Caddie HQ exit, current hole and scorecard
toggle. Club and shape controls open in drawers. Trace and Shape dial are the current swing choices.
The putting rail sets power without changing aim. Switch side mirrors the rail, map and plan.
At widths up to 450 CSS pixels, stack Caddie plan below the hole map on the same edge. Side by
side, the plan could cover the ball and club even without any horizontal overflow. Check both hands
against the projected ball position with `node tests/links-classic-dial-browser.cjs`. When an open
scorecard shortens the stage, hide the map thumbnail first, then move Landing spot to the opposite
edge as needed. The test checks map taps with an open scorecard at 320×524, opens and closes the
hole plan and follows a touch swing from aim through flight to the next shot. The launcher's initial
Tempo icon uses the same `tempo` key as the swing selector. Browser console errors fail the test.
Native buttons/summary controls retain keyboard operation. Flight hides the dock and adds distance
so far plus Skip flight (Finish putt on the green); skipping resolves the existing shot exactly once. Caddie plan opens the existing
read-only standing-plan dialog. The stage, dock and safe areas share the visible viewport at 320/390 px.

**Shot rehearsal.** Try shot again snapshots round state before each swing, restores the same ball,
lie, wind, hole scores and round counters, cancels gimme/animation timers, and marks the entire round
as practice. Practice completion never writes best scores; daily challenges cannot retry. The next
hole clears the retry snapshot. No golf records are read for writes or restored by this feature.

**Course records and the shareable scorecard (v264, PR #80).** `finish()` now does three things it
did not: it appends the round to `chqlinks:records[course:len]` (`{d, tp, tot, par, holes, fir, gir,
putts, longest, daily}`, newest first, capped at `RECORD_MAX` 20), renders a record line on the
round-complete screen (first round here · practice not added · or `N rounds · best · average · previous
up to five`), and draws a **scorecard PNG** with `scorecardCanvas()` — 1080 px wide, 1350 tall for 18
holes and 1190 for nine, fixed palette (`CARD`) because the picture leaves the app and cannot lean on
Night-mode tokens: pine header with course, place, tees and the local date (`localDay()`, never
`toISOString()`), score to par, one Hole/Par/Score block per nine with birdie circles (double for
eagle), bogey squares (double for double) and a gold disc for an ace, four stat tiles, a legend and a
footer saying it is a simulated game, so the image cannot pass for a real-course card. The preview
`<img>` is a data URL (long-press saves it on iPhone); **Share scorecard** uses `navigator.share` with
the PNG `File` where `canShare` allows it (an `AbortError` counts as handled), otherwise it clicks the
hidden **Save image** `<a download>` whose blob URL is revoked on the next card and on unmount.
Practice rounds reach neither best scores nor records — the rule best already followed. The course
picker reads `Best of N` once `records[id:18]` holds more than one round, else `Best 18`; 9-hole records
never touch that label. Same commit fixed a startup bug: `pick` was validated against `COURSES`, the
in-memory geometry cache that is always empty at boot, so the remembered course was silently reset to
the first in the directory on every re-entry; it is checked against the directory now. `debug()` gained
`records` and `card {w, h, save, href}`. Verified by `tests/links-scorecard-browser.cjs` (390×844 and
320×690: 14 courses, 3D triangles, one rail stroke, map canvas painted, both card sizes with pixel
colours, the download fallback, records 1→2 with a practice round skipped, the Best of N label, the
remembered course, Night mode, unchanged golf state, zero errors) and `tests/links-practice.cjs`, which
runs the real `finish()` in a VM and now asserts records as well as best. Two older suites fail on
main a14c2c1 before this change and were left alone: `links-power-browser` waits for a `2i` club chip
that left the bag in v262, and `links-recap-browser` reads a putt `anim` that has already finished.

**Hole recap (v261).** Every hole-out opens a persistent, focusable recap in the stage, with hole/par,
score name, strokes, round-to-par, putts, fairway, GIR, penalties and the actual shot log. On short
phones the recap scrolls while Next hole/See your card and Try shot again stay in the dock. It does
not fade with the shot banner. Only the in-memory round gets `h.shots`, `h.penalties`, `h.fairway`
and `h.recap`; no new storage keys or golf-record writes. Retry restores the log/counters as well as
the ball and makes the round practice-only. Direct hole-outs within par minus two now count GIR;
stroke totals and the existing gimme/penalty rules are unchanged. A special callout comes from the
last actual shot: ace, bunker hole-out, chip-in within 50 yd, other hole-out, or holed putt at least
15 ft. A gimme gets a Tap-in row and never a special-shot claim. Old result banners are cleared
on the next swing and new hole.

**Distance audit (v258).** Pound Ridge hole 1's source route endpoints measure 399.3854 yd; Granite
card yardage is 380 and the pack contains zero tee polygons. There is insufficient geometry to locate
the exact Granite tee. Keep the source route unchanged; label the header as card distance and explain
mapped endpoint uncertainty in Map distances. Predicted landing is labeled Carry, pin is separately
marked, and the readout gives carry short/long along the aim line plus expected lateral drift.
Distances during the pull update with power. Do not rescale routes to force agreement with a card.

**Visual polish (v258).** Separate metal iron/wedge blades with grooves versus wood heads, grip and
power-linked club animation. Bunker lips have decorative relief within/at polygon borders, while
scoring polygons stay unchanged. Pin badge and red flag improve visibility. The 3D ball shadow
shrinks/fades with altitude using its own material, without affecting tree shadows (the PR #81 shadow change keeps the
shrink, halves the fade and moves it with the sun — see *Sun-cast shadows*). Bunker lip depth
is illustrative, not a surveyed measurement; ground remains planar.

**Accuracy.** Geometry coverage varies. Pound Ridge's current pack contains routes but only two
fairways, one green, five bunkers and three water features. Missing surfaces are the existing game's
approximations. Tree silhouettes, tee address mat, sky and breaks are simulated. Ground stays planar:
no surveyed elevations or real green breaks are available. The menu explicitly distinguishes these
from mapped routes/hazards. Do not describe this as a surveyed digital twin or photo-exact course.
The renderer never changes pack files, collision/lie geometry, carry/dispersion, penalties or scores.

**Google source boundary (checked October 23 2026).** The separate Course Prep Google viewer is
not an export license for Links. Google Maps Platform Terms §3.2.3 restrict extracting content,
creating derived content, and terrain models from Elevation API values:
https://cloud.google.com/maps-platform/terms . Elevation responses also have variable/interpolated
resolution: https://developers.google.com/maps/documentation/elevation/requests-elevation .
Do not trace Google imagery into the offline game packs or treat imagery as proof of today's tees,
pins or real green breaks. Use official club evidence and appropriately licensed reusable geography
for persisted course facts; label coverage gaps. No Google content was imported for v259.

**Ball flight trail (v255, PR #79).** During a full shot `stepAnim()` appends `{p, hy, worldHeight}` to
`anim.trail` every frame (capped at `TRAIL_MAX` 110) — the ground position and the ball's height in
map-derived yards (`A.h / view.s`); v257 also stores the unscaled physical arc in `worldHeight` for 3D, so a camera that re-frames after landing redraws the arc at the right
height instead of in stale pixels. `drawTrail()` strokes the ground track as one soft dark line and the
arc as per-segment white strokes whose alpha and width grow toward the head, so the tail fades. When
the ball lands, `A.landedAt` is stamped and `drawPuff()` spreads a ring there over `FX_MS` (1.5 s):
sand-coloured with grains in a bunker, a double splash ring in water, plain elsewhere. `finishShot()`
hands the trail and landing to the module variable `fx`, which `tick()` keeps animating (busy) until
it expires, then nulls; `startHole()`, Quit and `unmount()` clear it. The in-flight shadow shrinks
and fades with height (`hf = 1/(1+h/45)`): radii are `3.4*(0.6+0.4*hf)` and
`2.2*(0.6+0.4*hf)`. Removed additive height terms during PR #79 review because they
made the shadow grow despite the shrink wording. At heights 0/45/90, horizontal radii
are 3.4/2.72/2.4933 pixels; opacity is 0.3/0.15/0.1. This complements the flight trail
as an altitude cue.
Reduced motion records no trail and no puff (the flight is 1 ms there anyway). Nothing in this touches
`swing()`, `finishShot()`'s outcomes, roll or scoring, so it is not behind a flag. `debug()` now also
reports `anim {kind, trail, landed}`, `fx {age, trail, lie}` and a `drawMs()` sampler (30 full
static+dynamic draws, mean ms) for frame-time comparisons.

**Tests.** `node --check links-game.js`. Browser checks used for v252 (Playwright, 400×860 and night
mode): Rounds/Overview entry, 14 courses listed, Wianno pack load, slingshot shot, quit/remount, no
console errors. v253 measured 320×568 · 375×667 · 390×844 · 430×932: Tee off above the fold on all
four, `.lk-game` spanning the view width, dock bottom inside the viewport, shape row 80 px, no errors
— but `env()` is 0 in Chromium, so the 34 px home-indicator margin is only proven by arithmetic until
Jack's phone confirms it. The v252 check at 400×860 missed the clipping because the game section is
`max-width:520px` and 400 px only clips 120 px of trees. The v257 browser suite exercises the new thumb pad and perspective aiming; keep tests around gesture changes.

**v260 tee view.** At Jack’s request, the tee camera rises from 8 to 11 world yards and moves back from 14 to 18, preserving the behind-ball viewpoint and ball framing. Other lies, landing inspection (55), flight camera, aiming and physics are unchanged.

**v260 HUD spacing.** Projected pin/carry labels use measured HUD rectangles to choose the nearest unobstructed placement, with an 8px gap from Landing spot, power rail, map, plan, wind/lie and distance/shot chips and from each other. Switching rail side immediately redraws labels. Extremely cramped stages hide an unplaceable label rather than cover a control; distances remain in the dock. No course geometry, physics, scoring or golf-record changes. `tests/links-hud-browser.cjs` covers 320/390/430px phones with a simulated safe-area inset, both rail sides, hole 10, landing aim, camera heights and return, and unchanged golf state. The 3D offline test reads the actual SW cache version instead of hard-coding v259.

**v261 validation.** `tests/links-terrain-browser.cjs` checks actual rendered pixels across 12 flight
camera positions/heights: fairway, green, sand and water remain distinct. It isolates the renderer
instead of replacing an active app's DOM (which left pending app callbacks targeting removed nodes).
`tests/links-recap-browser.cjs` drives deterministic shots through the real finish/recap UI at
320×568 reduced-motion and 390×844 animated, both with a simulated 67 px inset: chip-in, bunker,
ace, gimme, long putt, penalty, retry, next hole and final card. It checks stroke/putt/penalty totals,
unchanged putt endpoint, persistent recap/focus, reachable Next, log rollback, cleared banners and
unchanged golf records. Test-only fixtures are injected into served source, never a production API.
Keep the 3D, HUD, landing, power, practice and Pages verification checks around these changes.
Browser rendering is Chromium/SwiftShader, not a physical iPhone Safari certification.

**v259 validation.** `tests/links-landing-browser.cjs` passed five cases: 320×568 Slingshot,
390×844 touch/reduced-motion Slingshot with simulated top inset, Trace, Shape dial and no-WebGL
fallback. Checks include a reachable 44 px button, fixed camera during tap/drag aiming, retained
aim/club on return, no accidental stroke, full-hole-map reset, Back to ball after a shot, replay reset,
no page errors and unchanged golf records. The full 3D suite, power/exit suites, practice-score check
and complete Pages verification suite passed. The 3D harness now awaits dialog removal before
asserting restored focus, avoiding a close-event race. Native iPhone Safari feel remains unverified.

**v258 validation.** `tests/links-power-browser.cjs` passed 320×568, 390×844 with a simulated
59 px top inset, and 430×932: contained 110% grip travel, partial-power carry, aim preservation,
pointer cancellation, lateral cancellation, handedness, same-lie replay, keyboard swing, daily
replay exclusion, no page errors and unchanged golf records. `tests/links-practice.cjs` checks the
actual finish function excludes practice scores while saving eligible best rounds. The exit suite,
full 3D suite (touch, putting/next hole, Night/reduced motion, WebGL fallback/context loss and cold
offline) and complete Pages verification suite passed. Native iPhone Safari performance/gesture
feel is still unverified; simulated safe-area checks are not on-device tests.

**v257 validation.** `node tests/links-3d-browser.cjs` passed real WebGL at 320×568 and 390×844
(including a simulated 59 px top inset), perspective aim, club/shape selection, current-hole map toggle,
standing-plan dialog/focus, one-stroke flight/skip, keyboard controls and exit during flight. Touch
input, Night mode and reduced motion completed a scored hole through putting into hole 2. Wianno
also rendered; initial WebGL failure and context loss stayed playable in the map. Cold offline startup
loaded the renderer, vendor module and texture from the installed cache. Golf state was unchanged.
`tests/links-exit-browser.cjs` and the complete Pages data verification suite passed. Native iPhone
Safari GPU performance and safe-area rendering still require device confirmation; these are Chromium
browser checks, not a claim of an on-device Safari test.

**v256 validation.** `node tests/links-exit-browser.cjs` checks 320×568 and 390×844, plus a simulated 59 px top inset: visible 45 px exit target, no horizontal overflow, dock reachable, Home/nav restored, repeat mount/exit, unchanged golf state and no page errors. The complete Pages verification suite passed. Native iPhone blur still needs device confirmation; Chromium only validates the inset layout.

**v256 safe exit.** The in-game body supplies top safe-area padding because its normal masthead is hidden. A 44 px minimum Back to Caddie HQ button calls the app bridge to render Home; render unmounts Links and restores the masthead/navigation. Leaving discards the current game without changing golf records. Keep this exit visible when adjusting viewport sizing.

**Classic backlog.** Surveyed terrain elevations and fuller feature coverage are needed for faithful course
rehearsal. Graphics: 3D putting when it
can preserve readability (canopy lighting shipped as v294, shadows as v273, mown stripes built as v312). The current renderer already includes textured surfaces, decorative trees, sun-cast
shadows and rippling water. Game: per-club dispersion from every bay session instead of
the built-in table; green firmness and uphill/downhill carry.
Standing plans are now available from each hole.
Rules for that task: one improvement per run, feature-flag anything that changes scoring, never touch
packs or feeds, keep `node --check` green, bump BUILD/CACHE, add a RELEASES item and update this
section, and log the run in the handoff.
History: ball trail + landing puff — v255, PR #79, already merged; v256 exit/safe area also on main.
Shipped: course records + shareable scorecard image — v264, PR #80, merged to main as da3ab17 on October 26.
Shipped: sun-cast shadows for trees, flagstick and ball — PR #81 (branch links/20261028-sun-shadows), merged by
Jack on November 3 as v273 (main 7441a68). Authored as v265 on October 28; the course batch took v266 on main the
same day, so the branch was rebased and renumbered v267 on October 30 — and v267–v272 then landed on main, so
the November 2 run rebased it again onto e2449cf and renumbered it v273 (BUILD = CACHE = next integer after
main). The rule stands for every links/ PR: if main moves before the merge, rebase and renumber the same way.
Shipped: water ripples in the 3D view — PR #84, branch links/20261104-water-ripples, awaiting Jack's merge.
Authored as v276 on November 4 (main 2733fe9); the fourth course batch took v276 on main the same morning, so
the midday run rebased it onto 52b7144 and renumbered it v277.
Shipped: sunlit canopies — PR #103, merged as v294 (main 2cb6c44).
Shipped: tighter ¾ and ½ swings (beta flag `tightPartial`) — PR #106, merged as v297 (main 294d3e3). See *Partial-swing spread flag* above.
Built, awaiting Jack's 'merge' reply: mown fairway stripes — branch links/20261204-mown-stripes, authored December 4 as v299, renumbered v312 on main 1dd4d6c; PR number in os/links. See *Mown stripes* above.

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

