# CLAUDE.md — Caddie HQ

Personal golf command center for **Jack McDermott** — bag, stroke diagnosis, coaching,
and courses in one installable web app. This file is the guide for keeping it current.

This page holds what every job needs. The whole old file is in `docs/claude/`, moved word for word on December 24, 2026. The table at the end says which notes file to open for which job.
New release notes go in the notes files: at the top of `docs/claude/release-log.md`, not on this page. The live address is https://mcdermottj639.github.io/Golf/ (capital G).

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
course-satellite.js  External links from public routes and local NAIP overview registration
today/course-maps.js Generated photo overlays and distance scales from the course trace files
today/range-map.js   Shadow Wood aerial rendering, shot geometry and green intersections
today/shot-planner.js/.css  Zoomable multi-shot plans in Play, in memory only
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

**Always merge to `main` when the work is done** (standing instruction, Aug 1 2026): Jack
doesn't review PRs on this repo — Actions mirrors `main` to the served `gh-pages` branch, so work that stops on a
feature branch never reaches his phone. Develop on the assigned branch, then fast-forward
`main` and push it. No PR needed unless he asks for one.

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

## Rules that never leave this page

### His records

- **Never send a `round` entry for a round he logged live.**
- **A feed entry never overwrites a live card.**
- **His typed number is never overwritten**
- **Notes are CARRIED, never PARSED (standing rule, Aug 20 2026).**
- **A log is a record, so don't rewrite what it concluded.**
- `coach-feed.json`: Never mutate or rename an existing entry to change live behavior
- Restoring code never means clearing localStorage.
- Classic backups still exclude separate Today drafts and grip practice. Preserve both stores.
- GOLF+: Do not merge them into real course history, pressure tests, coach feeds, or video. Never commit player files, device tokens or pairing codes.
- Play Links: Keep game gestures and scores separate from on-course cards, grip tests and GOLF+. Keep raw coordinates out of the iframe.

### Shots and numbers

- **Mishit rule (Jack, Nov 4 + Nov 17 2026):** held out when there is no club speed (unless Jack kept the shot because the rest of the ball data is complete — `overrides`), apex < 40 ft, or unrounded smash under the club's line: **woods/hybrids 1.40, 4–6i 1.22, 7–9i 1.18, PW/wedges 1.10**. Held rows stay in the data and on screen.
- **A wedge is unclassified until Jack states the swing** (Full / ¾ / Half / Pitch / Chip).
- Missing values stay null, never zero.
- **Do not park a cleaned indoor number on the live ladder.**
- Simulator values do not calibrate the outdoor ladder.
- **A measured push never silently overwrites a carry he calibrated**
- **NEVER CALL TRACKMAN'S CONSISTENCY A STANDARD DEVIATION.**
- Do not infer make rates.

### Plans, film and advice

- Jack's words are **feel**; the film is **real**. In tabs, plans and session copy, weight measurement over self-report — and say which one you're using.
- *"there should always be what I'm thinking and feeling and then what best practices typically are. Clearly separate the two so I can see if I'm off track ever."* **Never let the textbook silently overwrite him.**
- **NEVER WRITE A `play` CALL FOR A HOLE WHOSE PAR YOU DO NOT KNOW** **Never describe a hole you haven't got a source for** **ask him for the card.**
- Main sections of a briefing say what Jack does **now** — no dwelling on old setups, putters, retired rules, or how a section used to read.
- we are **either expanding the plans we have, or creating a new one if it's a new issue**. Nothing lands loose.
- **Trainings live in Coach, not in a lab**
- Reports state numbers; they never propose feed JSON. (film reports)

### Screens and permissions

- **Never write a `font-size`, `font:` shorthand or SVG `font-size` attribute under 11px** in the shipped root CSS/JS/HTML.
- **Check 320px as well as 390px**
- **The hub order is FIXED and must stay that way**
- **The old view names still work and must keep working.**
- Never ask for a position on your own initiative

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

## Tests

- A push to `main` runs the checks in `.github/workflows/pages.yml`, then mirrors `main` to `gh-pages`. If one fails, nothing is published. `tests/live-shell.cjs` then checks the served site. Run the same list before you merge.
- `BUILD` in `app.js` and `CACHE` in `sw.js` go up together. For an installed phone, run `node tests/installed-update-browser.cjs` with `CADDIE_CHROMIUM` set to the browser.

## Which notes file to open

| Before you | Open |
|---|---|
| Add a feed entry, a round, a club or a session, or touch saved data | `docs/claude/data-model.md` |
| Add or read a range day, a TrackMan session, a video or a putter test | `docs/claude/range-days.md` |
| Touch the bag, a carry, or advice that depends on how he swings | `docs/claude/player-and-bag.md` |
| Touch round logging, the hole screen, notes, putting counts or the handicap | `docs/claude/live-rounds.md` |
| Add a lesson, a drill or a plan | `docs/claude/coach-and-plans.md` ("Where a new thing goes") |
| Touch Course Prep, a map, a briefing, rankings or the location button | `docs/claude/course-prep.md` |
| Change a screen, its order, text or tap size, the nav or What's landed | `docs/claude/screens.md` |
| Touch Play Links or Classic Links | `docs/claude/links.md`, then the v315 to v319 entries at the top of `docs/claude/release-log.md` |
| Touch Today, the widget file, the Practice Lab or installed updates, or ask why something is the way it is | `docs/claude/release-log.md` (search by version, file or feature) |
| Want the old top of this page | `docs/claude/overview.md` |

`docs/claude/MIGRATION.json` lists every moved block with its hash, and `tests/claude-docs.test.cjs` checks them.
