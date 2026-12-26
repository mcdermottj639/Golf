# Caddie HQ: saved data, feeds and how to add an update

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (5057027) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you add a feed entry, a round, a club or a session, or touch saved data. Search first (`grep -n "word" docs/claude/data-model.md`), then read those lines.

<!-- original lines 913-999 -->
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


<!-- original lines 1107-1184 -->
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


