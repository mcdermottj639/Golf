# Caddie HQ: release notes

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (5057027) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you need to know why something is the way it is, or you touch Play Links, Today, the widget file or installed updates. New release notes go at the top of this file. Newest first down to v292, then v200, then v154 to v291 in the order they were written. Search first (`grep -n "word" docs/claude/release-log.md`), then read those lines.

## GOLF+ speed and miss coverage by round (v344)

January 1, 2027. Daily, Weekly, Trends and individual shot reviews separate numeric Stimp from the saved speed label. Weekly totals list each round separately. History coverage is visible in the round list. Misses without direction open their own shot log with distance left.

## GOLF+ round history and misses (v343)

January 1, 2027. The integrated Today putting view shows per-round, running and event totals. Trends uses full detailed rounds by mode, speed and grip. Direction comes from matched History labels. The leave is the total distance to the cup. Aggregate-only cards remain in Compare. No change to stored data, sync or on-course records.

## The Caddie HQ lab, Dec 28 to 31 (v342)

- December 31, 2026, on Jack's "Ship it" for the Caddie HQ lab. Ships `lab/nightly` at 7cbf763 without its own working files, on top of v341. The cut fix is main's v341, not the lab's older reader.
- `links-v4/plan.js`: on the shot into the green (60 to 250 yd) the plan card shows the plan's Green row and its warning, where the plan marks the warning as about the green or gives a miss side. After the hole it reads HOW IT WENT: the tee club against the plan's club, and the first shot at the green against the warned miss. It never changes a shot, a club, a score or anything stored. `linksPlanHole()` in `app.js` now hands over `avoidOn` and `avoidDir`.
- `today/play.js`: Live stats has "Into the green · by distance", greens hit as a count of the shots that carry both the yards tap and the green tap, never a rate. Classic's own reader does the counting through `window.todayApproachDist()`.
- `data/links-elevation/`: USGS ground for Shadow Wood North and South, built on the v338/v339 maps. 28 of 28 courses.
- For the lab: `lab/cut-mirror.test.cjs` still has one line that records the old drift effect.

## Play Links cuts bend again (v341)

- December 31, 2026. Jack's HQ note "Cut swings seem off in links" (HQ-4aaad609), then "Doesn't cut". In `gesture()` in `links-v4/engine.js` the bend is the angle of the upward sweep. A pull that drifted toward the finish side was subtracted from it in full, so with a thumb drifting left a clear up-left sweep read as almost no shape while the launch still went left: a straight pull.
- Now up to a fifth of a full pull of that drift is forgiven, ramping in only while the finger keeps moving out past the bottom of the pull. A vertical (parallel) return is still straight. An opposite takeaway still adds bend. Draws are the exact mirror. Power, start line, contact, spin, putting and flight are unchanged, apart from the existing link between start and shape.
- Measured, driver, wind off: drift 20 px left, finish 40 px left bends 7.6 yd (was 2.1); drift 40, finish 60 bends 9.2 (was 2.1). `tests/links-gesture.cjs` holds it. Not confirmed: that this is how Jack's own thumb moves.
- For the lab: `lab/cut-mirror.test.cjs` records the old drift effect in its last check. Update that one line when lab/nightly takes this in.

## Shadow Wood shot planning (v340)

- December 28, 2026. Play keeps the overhead and adds Plan shots on all 36 holes. Hole, Shot, Target and Green frame the same aerial at different scales. Use pinch, drag, the zoom buttons or Expand map.
- Each shot starts at the last landing point. The dotted arcs measure from that ball. The cyan arc marks the selected carry. Next shot previews an approach or layup. Editing a landing point recalculates the next distance. Automatic comparisons use saved carries, excluding driver after the tee shot.
- Keep these plans in memory, separate from scores, bag changes and recorded rounds. On a phone, the shot strip lists the club and planned yardage. The expanded Duo layout also offers three quick comparisons.
- Run `tests/shadow-shots-browser.cjs` with Playwright for 36 holes at four widths, including pinpoint taps, pinching, panning and an editable three-shot plan.

## Shadow Wood yardage maps (v339)

- December 27, 2026. Updated all 36 Play photos to USDA NAIP from April 13, 2025. The two courses share a georeferenced overview for offline use in Course Prep. Illustrated guides include a green inset, compass and measured references along the route.
- Play uses the same scale horizontally and vertically. Set ball and target taps are temporary. The two yardages measure separate straight lines from the estimated back tee or the placed ball, then from the target to the green center. Green edges are estimates along the approach. No GPS is requested here.
- The five existing tee IDs on each course now use GreenChip I–V yardages and FSGA men's 18-hole ratings and slopes. South 17 is 215 yards on I. North keeps the par-5 start, with the two nines swapped from GreenChip. Do not reorder saved cards.
- The previous centerline ended outside the redrawn green on seven holes. All 36 now end at the mapped area centroid. This is a geometry check, not a field survey. The back tee on North 16 is particularly uncertain.

## Shadow Wood satellite links and outlines (v338)

- December 27, 2026. Play, its scoring guide, Course Prep and live maps offer Full hole and Green links to Google Maps. Those links require an internet connection. The in-app 3D setup is unchanged.
- The 2022 NOAA and USDA/USGS photos supplied 36 approximate green outlines, 28 fairway corridors on the par 4s and 5s, 134 sand outlines and 60 water areas. These are per-hole shapes, so adjacent holes can show different portions of one lake. No new imagery, personal data or changes to measured routes.
- `tests/course-expansion-6.cjs` checks both sources, geometry and all 72 links. The browser suite checks physical holes and Play navigation.

## The fairway row says what it is (v337)

- December 27, 2026. Jack circled the empty space under the tee shot chips: "Feels like in this zone we could have hit fairway or missed for tee shot stats", then "I didn't even notice the left right stuff". The Left, Hit, Right, Other and OB chips had recorded the fairway since v330; nothing on the pad said so.
- `fairwayLine()` in `today/play.js` puts one short block over that row, in the space the taller green pad left empty: "Fairway" and "Tap Hit, or where it missed." before a tap, then what he tapped ("Fairway missed left", "Tee shot out of bounds") and the round's fairway count with this hole in it ("1 of 2 with this hole"). It reads `fw` and `fmiss` only, counts only holes where he tapped, and is not drawn on a par 3. No new field and no new stat.
- The header strip's Fairways number counts saved holes only, so the pad says "with this hole" to explain why the two can differ by one until Save.
- It fits: both pads are the same height as before at 390 by 763 and 466 by 677.
- On the Duo the plan strip's Hole guide link was under the clock and signal when the header is short (hole 1, before the stats strip). The plan strip now keeps 78px clear on the right at those sizes.
- Not verified: the real phone.

## Classic chrome clear of the Duo's corner (v336)

- December 27, 2026, from Jack's screenshot of Course Prep with Locate and the hole arrows under his clock and signal; asked by tap, he said fix it.
- Layout only, at the end of `revamp.css`: at 420px wide or more and 720px tall or less, the header (`.hero.hq-shell`), the Course to Recap steps (`.hq-journey-steps`) and the course row (`.cp-course-picker`) keep 100px clear on the right. That is the chrome that sits in the corner when a page is at rest. The header rule covers every Classic page. Hole guide wraps to two lines in its step at 466 wide.
- **Not changed, on purpose:** cards run full width and pass under the corner while they scroll. That is why the hole arrows were covered in his screenshot (the page was scrolled about 60px); at rest they sit below it. Padding the whole page would give up 100px of every card for its full height.
- `tests/duo-corner-browser.cjs` checks Course Prep at 466 by 677 and 960 by 676 (nothing to tap in the corner at scroll 0) and that 390 by 763 is unchanged.
- Not verified: the real phone. The corner's size (100 by 160) comes from his screenshots.

## One round: Play logs it, Classic shows it (v335)

- December 27, 2026. Asked how a shared round should work, Jack chose "Play logs, Classic shows it" over both screens editing one card.
- Classic's live page, when it has no live card of its own, opens with **Round in progress in Play**: `playRoundCard()` in `app.js` reads Play's draft straight from Play's storage (`chq2.playStateV1`) and draws the course, tees, strokes, to par and a hole, par, score and putts table per nine, with a Continue in Play button (`play-continue`, which opens Today on Play). Play's "Full scorecard in Classic" row lands there.
- **Classic never writes to that card.** One writer is the whole design: the draft stays in Play's storage, Classic only reads it at draw time, and nothing is copied into `S.live`. Do not add an edit path on the Classic side; that is the option Jack turned down.
- Classic's own live card is unchanged and sits below it, because Play can only log a course that has a pack. A round already open on Classic's live card still wins: the live page shows that one, and Today's Play tab still hands over to it (`hasLive`).
- A putt total on the Classic card is all or nothing, like every other card.
- `tests/today-hole-nav-browser.cjs` reads the Classic card after a hole is saved in Play, checks Classic started no live card, and follows Continue in Play back, at 320, 390, 466 by 677 and 960 by 676.
- Not verified: the real phone. Not built: showing the Play round on Classic's Home.

## Play: Save goes on to the next hole, Undo, and deleting a round finished in Play (v334)

- December 27, 2026, on Jack's taps. Asked what to improve next he picked all four offered: delete a finished round, Save opens the next hole, Undo after Save, and one draft for Play and Classic. The first three are here. The fourth is v335.
- **Save goes on.** `commit()` saves a new hole and opens the next hole's entry. It stops at the map when the next hole already has a score, when the save was an update to a hole already on the card, and at the scorecard after the last hole. Close on the hole screen is how he gets back to the map.
- **Undo.** The next hole opens with a bar in the pinned footer: the hole just saved, its score, and Undo. The first tap on the new hole clears it (the `playX` wrappers at the bottom of the file). `undo()` removes that one saved hole from the draft and reopens it with every tap as it was, unsaved. There is no Undo after an update or after the last hole.
- **Deleting a round.** Card, Saved rounds, a round, Delete this round, then a confirm. `deleteSaved()` calls `window.todayDeleteRound(todayId)` in `app.js`, which removes the one card carrying that id from `S.rounds`, takes the grip and wedge round counters back down by the one that saving added, and hands Today a fresh model. Only then does Play drop its own copy. If Classic refuses (another window saved since), nothing is removed and the sheet says so.
- **What cannot be deleted, on purpose.** `todayDeleteRound` is the only code that removes a finished round, and it can only name a card by `todayId`. A round logged on Classic's live card, an imported card and a feed card have none, so nothing in the app can remove them. Do not widen it without Jack asking.
- On the folded Duo the header is now a two-row grid (name and buttons, then the par line across) so a wider score pill no longer wraps the par line.
- Tests: `tests/today-hole-nav-browser.cjs` covers Undo and the delete at 320, 390, 466 by 677 and 960 by 676; `today-scorecard-browser` and `today-back-browser` follow the new Save.
- The fourth pick, one round for Play and Classic, shipped next as v335.
- Not verified: the real phone.

## Play hole screen: pick a hole, reach Close on the Duo, discard a round (v333)

- December 27, 2026, from Jack's screenshot of the hole screen on his phone: "Need to be able to pick which hole, need to be able to exit and remove any stay in for for when I'm testing or something don't see how to reset".
- **Why he could not exit.** The iPhone Duo draws its clock, battery and signal over the top right corner of the page, about 100px wide and 160px tall, and the hole screen had Close, Card and the running score there. v330 and v332 were only driven at 320 and 390 wide, where nothing covers that corner. Now, at 420px wide or more and 720px tall or less (the folded 466 by 677 and the open 960 by 676), the header keeps 100px clear on the right, and so do every sheet's Close button and the scorecard's total. Keyed to the size, never to a device name. `env(safe-area-inset-right)` is in the same `max()` but is not relied on: Today runs in an iframe.
- **Folded fit.** At 420 to 679 wide and 720 tall or less the course line is hidden and the running score sits beside Card and Close, so the hole fits 466 by 677 without scrolling. With the made-putt row open it still scrolls about 65px; Save stays pinned.
- **Pick a hole.** The hole name is a button (`holes(true)`): the hole list opens over the hole, a hole there opens its entry (`jump`), and Back returns with the taps kept. If the hole has taps that are not saved, the list says so before they can be lost. Nothing is saved for him on the way out.
- **Discard this round** (`confirmDiscard`, `discard`) is in the hole list and on the scorecard, only when the draft has a hole. It deletes the draft for this course and tee, which also drops its club picks, exactly as Finish does. It asks first. It never touches a finished round: there is still no way to delete one from the app, in Play or in Classic, and that was not built here.
- `tests/today-hole-nav-browser.cjs` drives all of it at 320, 390, 466 by 677 and 960 by 676.
- Not verified: the real phone. The 100px comes from his Nov 12 screenshots and today's; if a control is still covered, the screenshot will show by how much.

## Play: the putt you holed, live stats and the hole guide (v332)

- December 27, 2026, on Jack's tap after three mockups ("Build it as shown"). All of it is in `today/play.js`; `todayModel()` in `app.js` now hands over `puttDist` (`PUTT_DIST`) beside `appDist`.
- **The made-putt row.** Once a putt count of one or more is tapped, the hole screen asks "Putt you holed · feet": the six `PUTT_DIST` lengths and Given. It writes Classic's own fields, `pm` and `gimme`, and keeps Classic's rule that they are one slot: picking either clears the other, and no putts (or a cleared count) clears both. `todayFinish()` already passes rows through `liveRound()`, so a round finished in Play reaches the putting tables with them. This closes the gap v330 left: Play no longer lacks anything the Classic hole screen records.
- **The stats strip.** From the second hole on, the header shows Fairways, Greens, Putts and Up & down for the SAVED holes, the same holes as the "thru" pill. `tally()` counts them once for the strip, the card and Live stats. Up & down is Classic's definition: every missed green is a chance and par or better saves it. A blank stays out of both halves of a fraction, and Putts stays a dash until every saved hole has a count.
- **Live stats** (`stats()`), from the strip or the card's new button: to par, the three fractions, a scoring bar, where the misses go off the tee and into the green, putting, and the round against the last card on the same holes. Rules it keeps: "Holed from" is a COUNT of putts that went in, never a make rate (see live-rounds.md, "there is no longer a make rate by distance"); a given putt has its own row and is never folded into a length; a green the tee shot took away (`noshot`) is set aside from the miss directions and said so in a line under them. The "X is today's miss" line shows only when one side has at least two misses and more than any other side.
- **The scorecard** swaps the OB tile for Up & down. An OB now shows as a pill with its penalty (two strokes each, as on the Classic finish screen), only when one was tapped. The "against your last scores" hint is a pill too.
- **Hole guide** (`guide()`) on the plan row opens the hole's photo or drawing with the tee-to-green line, par, yards, index and the plan's play, leaves, avoid and why. It is a sheet over the hole, so Back returns with every tap kept. The plan row no longer unfolds; its avoid and why lines moved to this sheet. A hole with no plan shows "Hole map" and still opens the guide.
- **Last time here** in the tee-shot box reads the last card on this hole: the club and where it finished. A part that was not tapped is left out, and with neither there is no line.
- The hole screen tightens its spacing on a screen 800px tall or less so that a hole with the strip and the made-putt row still fits 390 by 763 without scrolling. Tap sizes stay at 44px or more. The first-hole hint shows only before a hole is saved.
- `tests/today-scorecard-browser.cjs` covers all of it at 320 and 390: the one-slot rule, the strip's four numbers, the guide and its Back, the card tiles, Live stats (tiles, holed-from rows, putt line, no verdict off one miss), and the finished card's `pm` and `gimme`.
- Not changed: Classic's live card, the separate drafts, the finish screen. Not verified: a real phone, the Duo open or half-folded.

## North no longer borrows South's plan (v331)

- December 27, 2026. Found by the nightly Links lab: since v329, `coursePrepStanding()` handed Shadow Wood North the South plan, because North has no plan of its own and the tolerant name match drops the em-dash suffix. Course Prep's standing plan, its plan club and the Play Links plan card all read it. Play's Round prep row and the v330 plan strip were not affected: both match the exact name.
- The fix is the lab's one function, taken as written: a plan whose course name is itself a mapped course belongs to that course only. The tolerant match stays for names that are no mapped course, such as "Beekman Golf Course — Scramble".
- `tests/course-expansion-6-browser.cjs` now fails if North shows a standing plan. It failed on v330 before the fix.
- Nothing else from `lab/nightly` was taken. Its USGS ground files for Shadow Wood still wait on Jack.

## One-screen hole logger and a real scorecard on Play (v330)

- December 27, 2026. Jack asked why the live round scorecard was "so much worse than it used to be" and for mockups. Play's Log hole sheet recorded strokes, putts, fairway, green and a tee club with steppers and a dropdown, and nothing about miss sides, OB, the club or yards in, or notes. He was shown three mockups and chose the one-screen logger with the paper-style card.
- `drawScore()` in `today/play.js` is the logger: score chips from birdie to double with a fifth chip that opens a stepper, putts 0 to 4+, a Tee shot pad and an Into the green pad, a note, and Save. `breakdown()` and `grid()` draw the card as one table per nine. Tapping any cell of a hole's column opens that hole (`cardTap`).
- It writes the Classic live card's own fields and codes: `fw`/`fmiss` (L, R, OB, or no side for Other), `gir`/`gmiss` (S, L, R, Lg, OB), `noshot`, `tee`, `app`, `ay` and `note`. The yards chips come from `APP_DIST`, handed over as `appDist` by `todayModel()`, so there is one vocabulary. `todayFinish()` turns the `app` club name into a key as it already did for `tee`.
- The mockup showed Sand and Water chips on the tee shot. They were left out: Classic has no code for them, so they would have counted nowhere. Other and OB are there instead. Add them only with a matching code and readers in `app.js`.
- Putts start empty. The old sheet started at two, so a hole saved without touching the row was filed as a two-putt. Do not bring a default back. A putt total, on the card and in `toRecord()`, is all or nothing, as it is in `liveRound()`.
- The plan strip reads `briefings` for the course on screen by exact name, the same pick as `todayPrep()`. It shows the hole's `play` line, and `avoid` and `why` when opened. It writes nothing.
- Play and Classic still keep separate drafts. That was not part of this change.
- The logger fills the screen under 680px and fits without scrolling at 390 by 763. Under 375px the two pads stack and the sheet scrolls. `tests/today-scorecard-browser.cjs` drives it at 320 and 390 through the real buttons.
- Not checked: a physical iPhone, the Duo open or half-folded, and a round on the course.

## Round prep from Play, and South's first plan (v329)

- December 26, 2026. Jack asked whether Round prep was missing from the new Caddie HQ and said it should be there. It was only under All tools. He chose a button on Play.
- Play has a Round prep row under the scorecard link. `window.todayPrep(course)` in `app.js` opens the plan whose course name is exactly the one on screen (a dated plan still to come first, else the standing one), or the Round prep list when there is none. `todayExit(route, arg)` now passes the plan id through. Exact name only, because `courseMatches()` treats North and South as one facility.
- Asked whether he wanted a South plan drafted for his OK, he answered "Just merge it", so `briefing-shadowwood-south-standing-20261226` went into `coach-feed.json` without a review. It is built from the card and the fall 2022 aerial photos, not from a round: where water, sand, houses and bends are on each hole, in yards from White. It names no club and describes no slope or green contour, and `tests/course-expansion-6.cjs` holds it to that.
- How the yards were made: White card yardage minus the distance from the hazard to the green along the traced line, read off ticks drawn every 50 yards on a rotated photo of each hole. An automatic water mask was tried first and thrown away: it marked tree shadow as water on every hole. Sand detection was usable, water was not, so every hazard in the plan was read by eye.
- Not checked: the plan against the course. North has no plan; nobody asked for one.

## Shadow Wood hole maps (v328)

- December 26, 2026. Jack sent a screenshot of the Play screen's straight yardage line for Shadow Wood South and asked whether that was the best we could do. He chose tracing from public aerial photos, then said to merge it all live.
- All 36 routes are traced from NOAA and USDA/USGS photos and kept in `-trace.json` files apart from OpenStreetMap data. Play shows a hole photo with the line; Courses and the live hole get Hole guide and Interactive map. The rules are in `docs/claude/course-prep.md` under v327 and v328.
- What went wrong first: the first trace used the USGS basemap alone, about 2 m per pixel, and Jack called the pictures blurry. At that sharpness South 11's green, 12's tee and green, and 13's tee were placed wrong by 30 to 60 yards while still landing within 8% of the card. A yardage match alone does not prove a tee or green: look at the sharpest photo there is.
- The USGS NAIP image server timed out all evening and the county's sharper photos belong to a vendor, so the sharp source is NOAA's storm-response viewer, captured as screenshots and matched to the USGS mosaic.
- Not checked: South's hole numbering on the course, and how the route sits on Google 3D on Jack's phone (the tests run without a Google key).
- Still to do: the file list on the root `CLAUDE.md` does not yet name `today/course-maps.js`, `today/sw/` or the `-trace.json` files. Jack said yes to the edit on December 26, 2026, but the session that shipped v328 was not allowed to write that file. Add under `data/course-prep/`: "`<id>-trace.json` holds routes traced from public aerial photos where OSM has none" and a line "`today/course-maps.js`  Play-screen hole photos and traced lines per course (Shadow Wood); images in `today/sw/`".

## Shadow Wood North and South (v327)

- December 26, 2026, Jack's request: two scorecard-only courses at his father's club in Estero, FL. Data only; no screen changed. The rules for them are in `docs/claude/course-prep.md` under v327.
- `course-prep-data.js` is an app file, so the new courses needed BUILD and CACHE to go up. The feed entries alone would add the two names without the tee yards.

<!-- original lines 1-305 -->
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


<!-- original lines 397-436 -->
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


<!-- original lines 3832-4522 -->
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


