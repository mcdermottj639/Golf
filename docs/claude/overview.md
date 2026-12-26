# Caddie HQ: what it is, the file list and the gotchas

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (5057027) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you want those parts of the old page as they were. Search first (`grep -n "word" docs/claude/overview.md`), then read those lines.

<!-- original lines 306-396 -->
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


<!-- original lines 3808-3831 -->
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


