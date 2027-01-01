# GOLF+ Putting

One live route: /Golf/?today=golfplus. One lab: Caddie HQ inside the private Operations HQ test room.
Build both from today/putt.js. Never ship analytics to a second dashboard. Old GOLF+ bookmarks
redirect into Today. Its embedded settings adapter keeps sync and grip corrections on this device.
The browser generates a random read token
before redeeming the code. The server stores only its SHA-256 digest. The code
is consumed on success. Keep all codes and player data out of git.
The client uses only the project's publishable API key and three scoped POST calls.
The private writer is inaccessible to the browser. The paired browser checks on
open, return and while visible, retaining its verified snapshot when offline.
The same-origin browser storage key caddie_golfplus_v1 is independent of course,
practice, equipment and film history. Only pair browsers and devices you trust.

Daily and Weekly show event history, rounds and per-hole comparisons. All putts filters shots by distance, round and grip. Compare and Green speed use full rounds only. A grip edit in Sync & grips overrides the recorded value on this device only. Disconnect clears only this dashboard.

Round reviews show numeric Stimp beside the recorded speed label. Each round keeps its own settings in running and event totals. Missing directions can be reviewed by leave without assigning a side.

Trends uses full detailed cards in play order. Select a card and choose Round, Through or All for cumulative stats within the current filters. Daily and Weekly require a matching event. Cards without an event remain available under All tournaments. The direction map uses History labels only. A diagonal counts once per axis. Tap a sector or a direction for the contributing putts and radial leave. Run node tests/putting-trends.cjs with CADDIE_CHROMIUM set for synthetic coverage.

## Data contract

The private feed returns a complete snapshot plus an increasing integer revision.
The service worker caches display assets only.

- version 1, asOf (ISO with timezone), rounds and events arrays.
- Round id is the stable round URL's final path segment. Include name, playedAt
  (ISO with timezone), grip (press, conventional, claw, mixed, unknown), putts.
  Press means conventional with forward press. Conventional and claw mean no press.
- Optional round fields are stimp (positive number) and greenSpeed (the exact
  displayed label). Use null when unavailable. Green speed groups numeric
  readings separately from label-only and unknown rounds. Never convert
  a label into a number or infer green speed from distance traveled.
- Putt fields are hole, putt (both 1-based), start, roll, leave (feet), made
  (boolean), sg. Use null for unavailable roll, leave or SG. One completed
  18-hole card per imported round, one final make per hole in stroke order.
- Event id is the stable event path, kind daily or weekly, course, asOf,
  closed, rank, entries, finishedRank, finishers, score relative to par,
  field, top10, rounds. Each event round includes id referencing a round above,
  score (putts minus 36), field, top10 and optionally top10Holes and fieldHoles
  (18 hole averages). Use null for unverified comparisons. Margins are the
  mean of other finishers minus the player's gross score. Hold the same top ten
  other finishers across weekly rounds. Hole averages shown by the game are a
  different population. Do not infer miss direction from distance traveled.
- Keep all historical rounds and event IDs, update existing records in place.
  Unverified or incomplete cards wait until validated. The app rejects duplicate,
  older or incomplete updates without clearing the last saved data.

Run node tests/golfplus-browser.cjs with the same Playwright setup as the
Overview browser suite. It uses a synthetic card only.

GOLF+ → Green speed groups holes by first-putt distance. Each band
includes its upper limit. Makes and SG use first putts, leave uses missed
first putts, and three-putt rate counts holes with three or more putts.
Opening a band’s shot log includes follow-ups on those holes.

Run node tests/golfplus-speed.cjs for the synthetic green speed checks.

### Comparing full rounds

GOLF+ → Compare separates Single Player Round (practice proxy) from
Tournament. Each card carries mode (single or tournament), course, tees and
pins. Individual putts may carry miss, elevation and break from verified Putt
History matches. Account-wide sample windows are excluded. Matched pairs use
the most recent unused earlier single-player card with identical setup, speed
evidence and all 18 first starts. The comparison is descriptive.

An optional modeTotals array on the ranking-history carrier holds verified
aggregate-only contributions from complete cards with non-putt penalties.
Entries contain id, mode, strokes, putts, sg and five distance bins with
n, made, sg (first strokes), leave (sum on misses), three (3+ putt holes).
Only Compare includes those totals. The full card takes precedence if it
becomes available. Keep missing distances null in the private backup.
