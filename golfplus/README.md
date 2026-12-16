# GOLF+ Putting

Open GOLF+ from Overview or Putting Lab. Choose the private Caddie-HQ-Rounds.json
export on first use or to load a newer snapshot. The launcher lives in app.js.
The dashboard can also open at golfplus/index.html. It has a dedicated local
store, caddie_golfplus_v1. Scores, equipment, sessions and film stay in Caddie HQ.

Three views load from the same origin. Night Tour has event history, round
switching, a cumulative SG chart, per-hole comparisons and a full card. Links
compares completed gross scores and opens a selected round in Night Tour. Stroke
Lab groups shots by distance, round and grip. A grip edit in settings overrides the
recorded value on this device only. Disconnect clears only this dashboard.

## Data contract

The private export is a complete JSON object. Never place a player export, pairing
file or credential in the repository. The public shell only caches code and assets.
The optional paired reader sends its secret by POST to a fixed endpoint, never
in a URL. No access credentials are included in the app. Browsers on a shared
GitHub Pages origin share local storage, so use a trusted device and protect the file.
No remote connection is required for a plain import.

- version 1, asOf (ISO with timezone), rounds and events arrays.
- Round id is the stable round URL's final path segment. Include name, playedAt
  (ISO with timezone), grip (press, conventional, claw, mixed, unknown), putts.
  Press means conventional with forward press. Conventional and claw mean no press.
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
  older or incomplete imports without clearing the last saved data.

Run node tests/golfplus-browser.cjs with the same Playwright setup as the
Overview browser suite. It uses a synthetic card only.
