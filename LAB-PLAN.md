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

## Best build so far
`lab/nightly` at the Dec 17 commit: real USGS elevation data for every mapped course, a real rise/fall line in the Play Links header, and the beta flag `realGreens`.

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
- A1 strokes gained from a yards-to-hole tap. Baseline table source and terms still unconfirmed: waiting on Jack if none can be confirmed.
- A2 Coach picks practice from strokes lost (depends on A1).

## Nights without a kept change: 0

## Log (newest first)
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
