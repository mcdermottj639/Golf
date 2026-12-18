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

## Best build so far
`lab/nightly` at the Dec 18 commit: the Dec 17 elevation work, plus an optional yards-to-hole tap in the live round logger and an *Into the green · by distance* table on Rounds and on each round card.

## Backlog
### LINKS
- **L2 next step (needs GPT coordination):** feed the real 25-yd profiles into the terrain height field in `links-v4/world.js`, so the drawn hill and the carry rise match the real hole. That file is GPT's active gameplay area, so it needs a claim first. Must sit behind a flag.
- **L2 open question for Jack:** try the `Real green tilt` checkbox (Lab menu). Median measured tilt is 2.6% against the game's seeded 0.4 to 1.8%, so putts break more. Tilts over 4% are capped. Keep, retune the cap, or drop.
- **L2 ship notes:** add `links-v4/elevation.js` to `sw.js` ASSETS and `tests/live-shell.cjs`; the data files load on demand and are not shell assets. Offline without it the game runs as before (the hook is optional).
- **L1 shot card inside 60 yd:** not started. The chip graphic was not looked for this run. v318/v319 changed short shots, so recheck overlap with GPT first.
- **L3 play your round prep plan:** not started.
- Use the real tee-to-green change in Course Prep hole plans (APP side, display only).
- Waiting on Jack: real ball flight from TrackMan data.
### APP
- **A1 step 1 done Dec 18:** the tap (`h.ay`, ladder `APP_DIST` in `app.js`) and a by-distance table (greens hit, short misses, hole score vs par, club carry against the tapped range).
- **A1 step 2, waiting on Jack:** a strokes-gained number needs an amateur baseline table. One web search on Dec 18 found only commercial sources (Shot Scope, Arccos, Data Golf) and Broadie's published tables, none with terms that allow reuse. Jack's choice: name a table he has the right to use, or accept a self-baseline (his own average from each range once about 10 rounds carry the tap).
- A2 Coach picks practice from strokes lost (depends on A1 step 2).
- **A1 ship notes:** no new files to cache. `h.ay` is a new optional hole field, absent on every older card. A `round` feed entry may carry it later, but nothing in the feed changes now. Add an `APP_DIST` paragraph to CLAUDE.md at ship time.
- **Open APP gap found Dec 18:** `tests/live-setup-browser.cjs` fails on main 8358d2e at 390x667: the card-check Play button ends at 591 px, 23 px under the tab bar (568). Same before and after tonight. Next APP night candidate.
- Exact yards (not 25-yd ranges) would sharpen a later strokes-gained number. Ranges were chosen to keep the logger keyboard-free.

## Nights without a kept change: 0

## Log (newest first)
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
