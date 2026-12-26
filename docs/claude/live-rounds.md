# Caddie HQ: live rounds, scoring, putting and the handicap

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (5057027) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you touch round logging, the hole screen, notes on a hole, putting counts or the handicap. Search first (`grep -n "word" docs/claude/live-rounds.md`), then read those lines.

<!-- original lines 1185-1856 -->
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


<!-- original lines 2383-2445 -->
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


