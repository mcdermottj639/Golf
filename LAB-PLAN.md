# Caddie HQ LAB plan (branch `lab/nightly`)

## Rules (short)
- Work only on `lab/nightly`. Never main, never a PR, never a deploy, no BUILD/CACHE bump, no RELEASES block.
- No coach-feed, seed, lessons, course-cards, courses-db or `data/course-prep/` edits. No golf-state migration.
- Links writes only `chqlinks:` keys. Anything that changes a shot or putt sits behind `chqlinks:flags`, off by default.
- Several measured changes per run are allowed. Keep one only if every check passes and the score does not drop.
- Tracks alternate by ET day of year: even = APP, odd = LINKS. GPT owns Play Links input, swing, camera and gameplay; the Links improver owns its PRs and Classic.
- Real ball flight from TrackMan data waits for Jack's yes.

## Scorecard
| Date (ET) | Track | main SHA | Measure | Before | After |
|---|---|---|---|---|---|
| Dec 17 2026 | Links | 8358d2e | Courses with real elevation | 0 of 26 | 26 of 26 |
| Dec 17 2026 | Links | 8358d2e | Mapped holes with real tee-to-green change | 0 of 477 | 477 of 477 |
| Dec 17 2026 | Links | 8358d2e | Greens with a usable measured tilt (flag) | 0 | 435 of 477 |
| Dec 17 2026 | Links | 8358d2e | Page errors, 5 screen sizes | 0 | 0 |
| Dec 17 2026 | Links | 8358d2e | Draw time | not measured | INCOMPLETE: Play Links v4 has no debug timer; no draw-path code changed |
| Dec 17 2026 | Links | 8358d2e | Short-shot card coverage | 0 | 0 (not started) |
| Dec 18 2026 | App | 8358d2e | Approach shots that can carry a yards-to-hole tap | 0 | every hole in the live logger (optional) |
| Dec 18 2026 | App | 8358d2e | Rounds/shots with strokes-gained values | 0 | 0 (no baseline table confirmed; waiting on Jack) |
| Dec 18 2026 | App | 8358d2e | Coach picks tied to strokes lost | 0 | 0 (needs the baseline) |
| Dec 18 2026 | App | 8358d2e | Extra rows on a finished hole (quick view) | 8 rows | 8 rows |
| Dec 18 2026 | App | 8358d2e | Sideways scroll in the live logger at 320 px | 324 of 320 px | 320 of 320 px |
| Dec 18 2026 | App | 8358d2e | Page errors, 5 screen sizes | 0 | 0 |
| Dec 18 2026 | App | 8358d2e | Frame time | not measured | INCOMPLETE: no draw-path code changed |
| Dec 18 2026 (2nd run, same night) | App | 8358d2e | Course Prep holes showing real tee-to-green change | 0 of 477 | 477 of 477 mapped holes (26 courses) |
| Dec 18 2026 (2nd run) | App | 8358d2e | Live hole header showing the real change | none | one chip, header row still 17 px |
| Dec 18 2026 (2nd run) | App | 8358d2e | Wianno map at 960x676 (open fold) | 114 px tall, mirrored, 1 console error | 260 px, upright, 0 errors |
| Dec 18 2026 (2nd run) | App | 8358d2e | Page errors, 5 screen sizes | 1 at 960x676 (Course Prep, pre-existing on main) | 0 |
| Dec 18 2026 (3rd run, scheduled) | App | 8358d2e | Holes with a strokes-by-area value | 0 | every hole that has a putt count (18 of the fed holes on a clean install; 27 of 27 on the fixture) |
| Dec 18 2026 (3rd run) | App | 8358d2e | Coach picks tied to strokes lost | 0 | 1: the area costing most links to the drill bench filtered to it |
| Dec 18 2026 (3rd run) | App | 8358d2e | Rounds compared with his own other rounds, by area | 0 | every round card with 9+ counted holes once 2 other rounds exist |
| Dec 18 2026 (3rd run) | App | 8358d2e | Strokes-gained values (outside baseline) | 0 | 0 (still waiting on Jack; tonight's split is against par, labelled as such) |
| Dec 18 2026 (3rd run) | App | 8358d2e | Page errors, 5 screen sizes | 0 | 0 |

## Best build so far
`lab/nightly` at the Dec 18 commit: the Dec 17 elevation work, plus an optional yards-to-hole tap in the live round logger and an *Into the green · by distance* table on Rounds and on each round card. The second Dec 18 run adds a *Real ground* card (headline, side-view profile, whole-green tilt) to every Course Prep hole and Hole plan dialog, a tee-to-green chip in the live hole header, and a fix for the short-screen Course Prep map. The third Dec 18 run adds the stroke book: *Where the strokes go* on Coach (strokes over par a round split into off the tee, into the green, short game and on the green, the largest linked to its drills, the last round against his other rounds) and *Where this round's strokes went* on each round card.

## Backlog
### LINKS
- **L2 next step (needs GPT coordination):** feed the real 25-yd profiles into the terrain height field in `links-v4/world.js`, so the drawn hill and the carry rise match the real hole. That file is GPT's active gameplay area, so it needs a claim first. Must sit behind a flag.
- **L2 open question for Jack:** try the `Real green tilt` checkbox (Lab menu). Median measured tilt is 2.6% against the game's seeded 0.4 to 1.8%, so putts break more. Tilts over 4% are capped. Keep, retune the cap, or drop.
- **L2 ship notes:** add `links-v4/elevation.js` to `sw.js` ASSETS and `tests/live-shell.cjs`; the data files load on demand and are not shell assets. Offline without it the game runs as before (the hook is optional).
- **L1 shot card inside 60 yd:** not started. The chip graphic was not looked for this run. v318/v319 changed short shots, so recheck overlap with GPT first.
- **L3 play your round prep plan:** not started.
- ~~Use the real tee-to-green change in Course Prep hole plans~~ done Dec 18 (2nd run), see APP.
- Waiting on Jack: real ball flight from TrackMan data.
### APP
- **A1 step 1 done Dec 18:** the tap (`h.ay`, ladder `APP_DIST` in `app.js`) and a by-distance table (greens hit, short misses, hole score vs par, club carry against the tapped range).
- **A1 step 2, waiting on Jack:** a strokes-gained number needs an amateur baseline table. One web search on Dec 18 found only commercial sources (Shot Scope, Arccos, Data Golf) and Broadie's published tables, none with terms that allow reuse. Jack's choice: name a table he has the right to use, or accept a self-baseline (his own average from each range once about 10 rounds carry the tap).
- **A2 first version done Dec 18 (3rd run):** the stroke book (`holeBook`, `strokeBook`, `strokeBookCard`, `strokeBookRound`, `BOOK_TAG` in `app.js`). Against PAR, not other golfers. *On the green* (putts minus two) is exact; the tee / approach / short-game split of the rest is a stated rule (OB off the tee 2, dead tee shot 1, OB at the green 2, green missed from a playable spot 1, the rest short game). The card says so under *How this is counted*. A true strokes-gained version still depends on A1 step 2.
- **Stroke book open questions for Jack:** (1) is the par-based split useful, or does he want it only once a baseline exists; (2) a chip that leaves a one-putt is credited to the green, because cards do not record chip proximity. An optional "chip finished inside X ft" tap would fix that; not built.
- **Stroke book ship notes:** no new files. No new stored fields. Add a CLAUDE.md section (rule, the four `BOOK_TAG` joins, the 9-hole floor, sim cards out, holes with no putt count left out). The join `app -> approach` returned 17 drills on a clean install.
- **A1 ship notes:** no new files to cache. `h.ay` is a new optional hole field, absent on every older card. A `round` feed entry may carry it later, but nothing in the feed changes now. Add an `APP_DIST` paragraph to CLAUDE.md at ship time.
- **Real ground ship notes (Dec 18, 2nd run):** new shell file `course-elevation.js` (add to `sw.js` ASSETS and `tests/live-shell.cjs`); `data/links-elevation/*.json` loads on demand, so offline shows no card and no error. Add a CLAUDE.md paragraph at ship time. It states no plays-like yardage on purpose: no sourced uphill/downhill rule is on file. Jack's call if he wants one.
- **Course Prep map fix ship notes:** `fitPrepMap()` uses 260 px when fewer than 200 px are free (short, wide screens only: 960x676, 844x390, 320x568), so the page scrolls a little there instead of fitting. Phones at 390x844 and the folded 466x677 are unchanged (413 and 225 px). Remaining gap: at 960x676 the Wianno map still starts at y=478 because the header and toolbar above it are about 100 px taller than on a course with club art.
- **Next APP candidates:** a worst-range finding from the yards tap in `holeTips()` with a `FOCUS_TAG` join (only once the tap has data); the 960-wide Course Prep header height.
- **Open APP gap found Dec 18:** `tests/live-setup-browser.cjs` fails on main 8358d2e at 390x667: the card-check Play button ends at 591 px, 23 px under the tab bar (568). Same before and after tonight. Next APP night candidate. Reviewed in the 2nd run and left alone: the test pairs a 390x667 screen (no notch) with a 70 px notch inset, a device that does not exist, so the failure is the fixture's. Fixing the fixture belongs with whoever owns that test.
- Exact yards (not 25-yd ranges) would sharpen a later strokes-gained number. Ranges were chosen to keep the logger keyboard-free.

## Nights without a kept change: 0

## Log (newest first)
### Dec 18 2026, about 4:50 to 5:10 AM ET, scheduled run, APP (day 352, third run of the same night)
- **Setup:** `lab/nightly` at 5aa955c, main still 8358d2e (v319); merge was a no-op. Two manual runs already ran tonight, so this resumes from their revision and is the same night. Open PRs #128 (codex/links-stroke) and #129 (codex/putting-season-rank) are GPT's; neither touches Coach or the round card. No shared file with them was edited beyond `app.js` regions they do not own (Coach, round card).
- **Scope:** A2 without waiting for the baseline. Compared with the plan's next candidate (a worst-range finding from the yards tap), which has no data until Jack logs rounds with the tap; the stroke book works on every card he already has. Files: `app.js` (new functions after `gameAreas()`, one mount in `coach()`, one in `roundView()`), `styles.css` (appended), new `lab/stroke-book-browser.cjs`. No feed, seed, lessons, course data, Links file, BUILD or CACHE change. No stored field added.
- **Built:** *Where the strokes go* on Coach, directly under the read and focus cards: over par a round, four bars, the largest in burgundy with a pointer to the drill bench filtered to that area, a line for the last round against his other rounds (needs 2 others), and the counting rule folded underneath. *Where this round's strokes went* on each outdoor round card with 6+ counted holes. Simulator cards and holes with no putt count are left out. Nothing shows under 9 counted holes.
- **Baseline / gain:** before, the four area tiles were rates in four different units with no common currency, and no Coach pick followed strokes. After, one unit (strokes a round) across the four, and one pick. On a clean install: +15 a round over 18 counted holes, into the green +9.0, 17 drills linked. Honest limit: this is against par, so it is not strokes gained, and the card says so.
- **Evidence:** `node lab/stroke-book-browser.cjs` exit 0 at 390x844, 320x690, 466x677, 960x676, 1280x800 on a worked fixture: per-18 values (+2.0, +10, +1.3, +5.3), one top row, last-round line (19.0 more on the green, 15.0 fewer into the green), bench pointer tag and filtered bench, round split (+3, +6, +2, -1) summing to score minus par, labels not clipped, 11 px floor, no sideways scroll, no card without putt counts, rounds unchanged by viewing, zero page errors.
- **Rejected on the way:** the long evidence label made the card title wrap at 390; the header now reads `18 HOLES · ALL CARDS` or `· LIVE`.
- **Standing checks, all exit 0:** syntax (app, links-game, sw, course-elevation), feed JSON, round-review, round-review-import, findability, font-floor, round-takeaways, lab/elevation.test, lab/elevation-browser, lab/approach-dist-browser, lab/ground-browser, today-links-entry-browser, today-full-browser, overview-phase3-browser, desktop-browser.
- **Flaky, fixed in the lab check:** `lab/ground-browser.cjs` failed once at 320x690 (read the profile's box before it was drawn) and passed on rerun; it now waits for the drawing first.
- **Failing before and after, identical with tonight's changes stashed:** `tests/coach-plan-browser.cjs` (expects 93, reads 66 at line 16; stale). `tests/live-setup-browser.cjs` and `tests/course-prep-flyover-browser.cjs` were not rerun (no file they cover changed).
- **Not done:** strokes-gained values (waiting on Jack's baseline choice), frame time (INCOMPLETE, no draw-path change), Claudex lab-check helper (not fetched), physical iPhone, Links suites (no Links file changed), night-mode screenshot review.
- **Decision:** kept. **Next test:** Jack's read of the par-based split; then the chip-proximity tap or the baseline. **Next owner:** APP lab.
### Dec 18 2026, about 12:42 to 1:18 AM ET, manual run, APP (day 352, second run of the same night)
- **Setup:** `lab/nightly` at 6b5871b, main still 8358d2e (v319); merge was a no-op. The earlier run tonight finished at 12:40 AM, so this resumes from its revision. It is the same night, not another one. No open-PR or claim changes read beyond the plan.
- **Scope:** the backlog item "real tee-to-green change in Course Prep", widened to the live hole, plus one Course Prep map bug found by the new check. Files: new `course-elevation.js`; small hooks in `index.html` (script tag), `app.js` (fill after render; chip slot in the live header), `course-prep.js` (two slots, dialog fill, map height floor, positive scale); `styles.css` (appended). No feed, seed, lessons, course data, Links file, BUILD or CACHE change.
- **Built:** a *Real ground* card on every Course Prep hole (shot-plan column) and in the Hole plan dialog: "59 ft downhill tee to green", a side-view profile from the 25-yd USGS samples, tee and green heights, and the measured whole-green tilt as a compass direction where the fit is good. In the live logger, a `↓59 FT TEE–GREEN` chip between THRU and SAVED. Display only; the slots stay empty (hidden) with no data, no network or a late answer for another hole.
- **Baseline / gain:** before, the elevation data reached only Play Links. After, it reaches the two places Jack plans and plays a real hole. Sterling Farms 1 reads 59 ft downhill, matching the standing plan's "337 and downhill". The live header row is 17 px with and without the chip, so the fold budget is unchanged.
- **Bug found and fixed (pre-existing on main):** at 960x676 the Wianno map stage was 114 px tall; the projection went negative, drew the hole mirrored and logged an invalid SVG radius. Now 260 px and upright, zero errors. Phone and folded sizes unchanged.
- **Evidence:** `node lab/ground-browser.cjs` exit 0 at 390x844, 320x690, 466x677, 960x676, 1280x800: headline and heights against the data file, profile drawn, 11 px floor, card inside the screen, hole change updates the card, dialog card, aborted fetch shows nothing, map stage height and radii, chip position and row height, no sideways scroll, golf state bytes unchanged by browsing, zero page errors.
- **Rejected on the way:** a flat 260 px minimum made the folded 466x677 map 35 px taller than its fit; the floor now applies only under 200 px free. No plays-like yardage was added (no sourced rule).
- **Standing checks, all exit 0:** syntax (app, links-game, sw, course-elevation), feed JSON, round-review, round-review-import, findability, font-floor, course-prep, course-packs, lab/elevation.test, lab/elevation-browser, lab/approach-dist-browser, today-links-entry-browser, today-full-browser, course-prep-nearby-browser, course-prep-map-first-browser, course-prep-camera-settle-browser.
- **Failing before and after, identical with tonight's changes stashed:** `tests/course-prep-flyover-browser.cjs` (expects 72 mapped holes flown, the catalog now flies 477; the suite is stale) and `tests/live-setup-browser.cjs` (390x667 fixture, see backlog).
- **Not done:** strokes-gained values and Coach picks (still waiting on Jack's baseline choice), frame time (INCOMPLETE, no draw-path change), Claudex lab-check helper (not fetched), physical iPhone, Links suites (no Links file changed).
- **Decision:** kept. **Next test:** Jack's baseline choice; then the worst-range Coach finding. **Next owner:** APP lab.
### Dec 18 2026, about 12:33 to 12:42 AM ET, manual run, APP (day 352)
- **Setup:** main still 8358d2e (v319), same as the last verified lab SHA 7954ff5's base. Merge was a no-op. No new direction or PRs read. This is the first run on ET day 352, not a rerun.
- **Scope:** A1 step 1 in the actual app files: `app.js` (ladder, reader, logger chips, handler, saved card, two table mounts) and `styles.css` (appended). No feed, seed, lessons or course data touched. No BUILD/CACHE change.
- **Built:** eight yardage chips (<50 to 200+, 25-yd steps) above the club chips in the logger's Club in row (tee row on a par 3). One tap, optional, never advances the row, second tap clears. Saved as `h.ay`. `approachDist()` reads only holes that carry it; `noshot` holes are counted aside. Table on Rounds and on the round card.
- **Baseline / gain:** before, no approach distance could be recorded anywhere and no table existed (asserted on a clean install). After, the tap reaches the saved card and both tables. Finished-hole quick view keeps its eight rows, so the fold budget is unchanged.
- **Also fixed (pre-existing on main):** at 320 px the logger's header overhung the 12 px gutter and the page scrolled 4 px sideways (324 of 320). Now 320 of 320.
- **Evidence:** `node lab/approach-dist-browser.cjs` exit 0 at 390x844, 320x690, 466x677, 960x676, 1280x800: chips 44 px or taller, labels not clipped, no sideways scroll, tap/clear/advance behaviour, par-3 placement, full-card layout, save, table arithmetic on a known fixture (1/1 and 1/3, 2 short, +0.67), zero page errors.
- **Rejected on the way:** 13 px chip labels overflowed their column at 320; now 12 px. A separate Yards row was not built because one quick-view row costs about 43 px of fold.
- **Standing checks, all exit 0:** syntax (app, links-game, sw), feed JSON, round-review, round-review-import, findability, font-floor, lab/elevation.test, lab/elevation-browser, today-links-entry-browser, today-full-browser.
- **Failing before and after, identical on main:** `tests/live-setup-browser.cjs` (390x667, see backlog). The three GPT-owned Links failures from Dec 17 were not rerun (no Links file changed).
- **Not done:** strokes-gained values and Coach picks (no baseline), frame time (INCOMPLETE), Claudex lab-check helper (not fetched), physical iPhone, the wider Links browser suites.
- **Decision:** kept. **Next test:** Jack's baseline choice; then A1 step 2 and A2. **Next owner:** APP lab.
### Dec 17 2026, about 4:50 to 5:10 AM ET, scheduled run, LINKS (day 351)
- **Setup:** `lab/nightly` did not exist on the remote and no branch held a LAB-PLAN.md, so this run created both from main 8358d2e (v319). No open PRs. No earlier verified lab SHA.
- **Scope:** L2 real elevation. New files only, plus three small hooks in `links-v4/main.js` (hole start, Lab checkbox, its handler) and one script tag in `links-v4/index.html`.
- **Built:** `lab/build-elevation.cjs` samples USGS 3DEP (3DEPElevation ImageServer, 1 m, fetched Dec 17 2026, public domain) every 25 yd along each mapped route and on a 3 yd grid inside each green, using the game engine's own positions. Output `data/links-elevation/<id>.json` (26 courses, 224 KB) and `index.json`. `links-v4/elevation.js` shows `Real ↓59 ft tee to green` under the score line and, with `chqlinks:flags.realGreens` on, plays the measured whole-green tilt on a twin of the hole (seeded hole and its terrain cache untouched).
- **Evidence:** Sterling Farms 1 reads 59 ft downhill, which agrees with the standing plan ("337 and downhill"). Largest change: Granite Links 1, 145 ft down. `node lab/elevation.test.cjs` exit 0. `node lab/elevation-browser.cjs` exit 0 at 390x844, 320x690, 466x677, 960x676, 1280x800: line readable, covers no button, no sideways scroll, canvas painted, flag off by default, on and off restart the hole, zero page errors, golf state bytes unchanged.
- **Rejected on the way:** appending the text to the score line clipped it by 44 px at 390 and 58 px at 320. Moved to its own line.
- **Standing checks:** syntax, feed JSON, round-review, findability, links-live-courses/bag/career, practice, gesture, cinema, surface, contact, sound, green-render, sterling, surfaces-render, today-links-entry-browser, links-live-browser, links-intent-browser, links-auto-browser, installed-update-browser all exit 0.
- **Failing before and after, identical on main 8358d2e (GPT-owned, not touched):** `links-draw-browser` (85% · Low straight · Release), `links-transition-browser` (Exit replay button never appears), `links-exit-browser` (Lab button click times out). `tests/live-shell.cjs` compares against the public site and cannot pass on a lab branch.
- **Not done:** draw-time measure (INCOMPLETE), the Claudex lab-check helper (not fetched), Drive search for the chip graphic, physical iPhone.
- **Decision:** kept. **Next test:** Jack's call on the tilt flag; then claim the terrain height field with GPT. **Next owner:** LINKS lab.
- The task prompt's old single-change rule is replaced here by "several measured changes per run".
