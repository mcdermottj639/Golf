# Caddie HQ: screens, layout, Today and search

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (5057027) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you change a screen, its order, text size, tap size, the nav or What's landed. Search first (`grep -n "word" docs/claude/screens.md`), then read those lines.

<!-- original lines 1942-2287 -->
### Re-rendering must not move the page — or close what's open

`render()` resets scroll to the top — that's right for navigation. `rerender()` **preserves
the scroll position**, because redrawing the view you're already on is an update, not a
navigation. Every chip tap in the live logger re-renders, and jumping to the top each time
made scoring a hole mean scrolling back down six times. Use `rerender()` for in-place
changes and `render()` only when the user has actually gone somewhere (including moving to
the next hole, which is a navigation).

Same rule for **open `<details>`**: `render()` replaces the view's DOM, so a section he had
expanded snapped shut on every in-place update — which on the drill bench meant logging a
drill collapsed the drill he was reading. A `rerender()` now restores the open/closed state
of any `<details>` that carries an **`id`** — **both ways** as of Aug 27 2026, because a
section that defaults open (every `fold()`) would otherwise spring back open on the next
in-place update, so folding the scorecard away and then tapping anything else undid the
fold. Give an item disclosure an `id` if it should survive an update. As of v199,
page-level sections also persist across navigation and reload in the separate
`caddiehq_section_folds_v1` UI key. This covers enhanced h2 sections and native section
panels, while individual club/shot rows and "read more" text retain the DOM-only rule.

### The page paints under the notch, so every edge claims its own inset (Aug 30 2026)

`index.html` sets **`viewport-fit=cover`**, which is what lets the nav's background reach the
bottom of the screen — and it also means iOS stops reserving the status bar and home
indicator for you. Every top and bottom edge has to claim its own `env(safe-area-inset-*)`.
The bottom was accounted for from the start (`body` padding, the nav, the sheet, the cheat
bar); **the top never was**, so on the installed PWA the clock sat on top of the masthead
strapline for weeks. `.hero` — and `body.lvfocus .hero` — now pad by
`calc(20px + env(safe-area-inset-top))`. Add a new fixed or full-bleed edge and it needs the
same. Note these read as `0` in a desktop browser, so a local check can never catch this
one; it is only visible on the phone.

Two related mitigations shipped alongside, for a scrolling glitch Jack reported where the
page shows through past the tab bar. Neither is reproducible in desktop Chromium — the nav
is pinned at every scroll offset there — so both are standard iOS fixes applied on the
symptom, and they are **unconfirmed**: `overscroll-behavior-y:none` on `html`/`body` (the
rubber-band bounce drags fixed children with it on iOS and shows the page past its own end)
and `will-change:transform` + `backface-visibility:hidden` on `nav` (iOS repaints a fixed
child in step with the scroll rather than ahead of it, so a fast flick leaves the bar
lagging). If it recurs, the next thing to establish is **installed PWA vs Safari** — in
Safari the strip under the bar is Safari's own translucent toolbar with page content behind
it, which is expected behaviour and not this bug at all.

### Form controls never go below 16px (Aug 14 2026)

iOS Safari **auto-zooms the whole page** when you focus an `input`/`select`/`textarea` whose
computed `font-size` is under 16px, and it never zooms back out. The base rule in
`styles.css` was 14px, so starting a live round — where the first tap is the Course box —
zoomed the phone in and left it that way for all eighteen holes. The base is now **16px**;
don't lower it, and don't set a smaller inline `font-size` on the narrow numeric inputs
(carry ladder, gap matrix) either. The other "fix" for this — `maximum-scale=1` on the
viewport — is worse: it disables pinch-zoom everywhere in the app. Checked at 320px, the
narrowest phone: the tightest row (Tees · Rating · Slope) still fits at 16px.

### A wide table scrolls in its own box (Sep 8 2026)

A table cannot shrink below the sum of its columns' min-content widths — it overflows its
card and **takes the whole page sideways with it**. *Every round* is six columns, several
of them set by their HEADER rather than their data (SCORE and PUTTS hold two digits), and
it was 321px of minimum inside a 256px card at 320px.

**`.tscroll` marks a table as wide**, and does two things that are both needed. It scrolls
the table inside its own box, so nothing the player types can move the page again — that is
insurance that holds whatever the data is. And at ≤430px it buys the row about 65px so the
insurance almost never has to pay out: cell padding halves, the headers give up their
tracking, and *Every round*'s `▸` caret goes (its cell is `nowrap`, so the caret was setting
that column's minimum, for an affordance the caption underneath already states in words).
**Tracking, never type size** — the same trade the nav and the `.stat` labels already make at
320, and these read small enough already. Scoped to `.tscroll` rather than to every table,
because the other fourteen fit at 320 with room to spare.

**`overflow-wrap:anywhere` on any column holding text the PLAYER typed** — `.rtxt` on the
course and tee cells, and the round card's own `h2`. Nothing breaks while there is slack; it
bites only when the row genuinely cannot fit, which is what stops one long name from setting
a floor under the whole table. (`min-width:0` on the container is not the same thing: it lets
the BOX shrink, not the unbreakable word inside it.)

**The mistake worth not repeating: the first cut scoped the trim to ≤360px "so nothing
changes on a 375 or 390, where every table already fits."** That was reasoned, not measured,
and it was wrong — 375 was 10px over and 390 fit by five, which is not a margin. **Measure
every phone width you claim about.** 320 · 360 · 375 · 390 · 430 is the sweep, and it is
cheap once the harness is up.

### The numbers on Today (Aug 30 2026)

**v117 (Sep 18 2026): `theNumbers()` is mounted on Today again.** v116 took it
off and left a single scoreboard card; that was the thinning pass, and it
shipped with the Scorecard Heritage stylesheet deleted, so the page Jack
designed was gone twice over. Restored. The Numbers Index is still the
searchable catalog — add a figure to `numbersCatalog(S)` as well as to this
block, rather than replacing the tiles. The rules below still govern how
those numbers are *computed and labelled*.

**Everything Today counted, under one heading**, in one block: a thin row of four stats —
**courses · handicap · scramble · up & down** — over four tiles in the order a hole is
played — **last score · off the tee · irons · putting** — and one paragraph under the lot.
They were three separate blocks with the start-round button between them until Jack asked
for one. Between the row and the tiles all four parts of the game are covered: the tiles
carry off-the-tee, irons and putting, and `up & down` is the short game.

**v172 adds the indoor GAME record Jack meant by Bay stats.** `indoorGameStrip()` sits after
the outdoor provenance and before the Bay delivery strip. It prints one sourced row per full
simulator recap rather than pooling them: course + score, TrackMan FIR as **Off tee**, GIR as
**Into green**, TrackMan scrambling as **Up & down**, and recap putts per hole. Ballybunion,
Spyglass and Hazeltine are the three populated rows. Scramble here is TrackMan's standard
missed-green save measure, not Jack's custom outdoor missed-fairway `scramble`; auto-finished
putting is scoring context, never putting-skill evidence. A round missing a structured recap
field stays out rather than having one inferred from its shot list. Hazeltine's already
transcribed 11/14 FIR, 5/18 GIR, 3/13 scramble and 1.6 putts/hole are structured by the new
append-only correction entry so existing phones receive them. Rows stay separate because
Ballybunion's TrackMan and companion scrambling sources conflict. The strip opens Indoor
Days; it never enters `areaCards()`, handicap, outdoor percentages or playing carries.

**v170 adds the Bay window Jack expected here.** Under the outdoor tiles, a compact full-width
strip reads the latest reviewed full-day range cohort: usable shots, distinct club coverage,
shot-weighted mean path and shot-weighted mean face-to-path. It uses `bayDayData()` — the same
cohort as the full-day Bay review — so missing-distance rows and clear mishits stay excluded
and same-club blocks stay combined. Its date is the latest Swing bay date, and the whole strip
opens Game → Sessions → Cumulative for the planning view, club histories and exact evidence.
This is an indoor evidence window, never another source for `areaCards()`, handicap, outdoor
percentages or playing carries. If the latest record predates full-day review support, the
fallback reads only that record's retained shot rows and says no more than they supply.
The v170/v172 browser test now asserts both strips, their 320/390px width and the Bay
tap-through, but Chromium was not installed in the Sep 23 workspace, so the automated visual
run remained unavailable; the Node render test covers all three indoor rows, exact sourced
figures, populated Bay markup, no `NaN`, and both navigation targets meanwhile.

**The block says WHICH CARDS it read, and that line is not decoration.** `areaCards()` flips
the whole sample from every card to the **live cards only** the moment 18 live holes exist,
so finishing one round he logged himself moves every number here at once — by design, and
correctly. Coach has always announced that; Today did not, and shipping these numbers without
it is exactly how Jack came to ask why they had all changed since the last update. **A number
that moves for a good reason still has to say what the reason was** — put the provenance line
on the block, not just on Coach, any time these numbers are rendered somewhere new.

**`AREA_LAB.app` is "Into the green", not "Irons"** (Jack, Aug 30 2026). The area was named
for the club usually in hand, but it is every shot AT a green — a wood into a par 5 and a
wedge from 90 are both in it, which the by-club breakdown made plain the moment it rendered a
Woods row under a heading saying Irons. **Renamed in `AREA_LAB` rather than on Today**, so
Coach and Today stay one vocabulary instead of growing a second name for one number; it also
matches `clubTables()`, whose table has always been "Into the green · by club". When a label
turns out to be wrong, fix it at the shared source — a local override is how one number ends
up with two names.

**It is a READER, never a fifth tally.** Three tiles and both recovery stats come from
`gameAreas()` / `scoreStats()` / `shortGameStats()` through **`areaCards()`** — the card-set
choice extracted out of `coach()` so Today and Coach cannot quote different percentages for
the same rounds. The **labels come from `AREA_LAB`** and the value line is formatted exactly
as Coach formats it: a tile saying "Greens hit" over the figure Coach calls "Irons" is how
one number quietly becomes two.

**`scramble` and `up & down` are a pair, and the paragraph says so because the words do not.**
Jack's definitions, in his words: *"up and down is near green, scramble is errant drive safe
percentage."* One question asked about two different mistakes — did he save the hole from off
the **fairway**, and from off the **green**. His `scramble` is **not** the standard golf usage
(which is up-and-down), which is exactly why the line under the block spells both out rather
than trusting the labels to carry it. Each counts where its own hole tally already lives —
`scoreStats()`'s `fw` and `shortGameStats()` — as the same pair with the same meaning:
`saved` = par or better, `bogey` = par or bogey, **nested** so the two can never drift apart.
Never in a second pass: a scramble rate that disagreed with the fairway percentage beside it
would be worse than not having one.

**A tile may carry a SECOND, smaller number (`.stat .sv`) that qualifies its headline one.**
That is Jack's fix for the two-handicaps problem and it generalises: `handicap` and
`est. index` are two readings of one thing, and as equal tiles they read as a contradiction
rather than as a figure and the app's own estimate of it. **Subordinating one says which is
which in a way no amount of prose underneath can** — the first attempt put the index in the
paragraph below and he sent it back: he meant a smaller number in the same card. So a
qualifying number goes in the tile, small and mono; the paragraph below is for what a number
MEANS, never for more numbers.

Both recovery tiles carry one (`63% bogey`, `75% up & 2`), and that pairing earned its place
immediately: up & down reads `0/12`, which looks like nothing is ever saved, while the tier
under it says 9 of those 12 still came in at bogey — three got worse, and that is the real
damage. **A headline with no tier under it can be true and still leave the wrong impression.**

**A `.stat` may be a link** (`.stat.opens` + `data-action="go"`) — Courses opens the course
list. It stays a `div` rather than a `button` because it sits in a grid beside stats that are
not tappable and has to line up with them exactly.

What the three retired tiles were is worth keeping, because each was live for weeks before
anyone looked and each failed differently:

- **5-ft makes** read `— · needs 2+ entries`. A mat test he has run once, so the tile leading
  the page had never once shown a number. A tile whose empty state is its normal state is
  worse than no tile. It was in the stat row **as well**, blank there too — when you retire a
  dead metric, grep for it: the same number is usually rendered twice.
- **Carry ladder** was a *fact about the bag*, not a result — the top of the ladder does not
  move between rounds, and it already lives on Bag.
- **Conditions** was the weather card immediately above it, restated and smaller. Jack caught
  it the moment the swap put the two adjacent, which is the transferable lesson: **a
  duplicate is invisible until the two copies are next to each other.** When you move a
  block, check what it now sits beside.

A tile with no data renders a dash and says what would fill it — never a zero and never a
hidden tile, the same reason `sortCourses()` puts nulls last: absent and zero are different
claims.

**All three rate tiles break down** (Jack's ask, Aug 30 2026), in the room the tiles already
had. Both read `scoreStats()`'s `tee` / `app` maps — the same maps behind the full
tables on Rounds, so a tile and that table can never disagree about a club.

- **Off the tee** — one row per club, by fairway rate, capped at four. **Par 3s are excluded
  for free rather than by a filter**: `fwN` only counts a hole that recorded a fairway, and
  `fw` is omitted on par 3s by design, so a club used only off par 3s has `fwN === 0` and
  never appears. Jack's words: *"any club I'm hitting on par 4 or par 5s — not par three
  clubs, those are in greens hit."*
- **Into the green** — grouped, and **the union is the point**: a shot at a green lives in `app` on a
  par 4 or 5 and in `tee` on a par 3, where `TEE_OWNS` hands the green to the tee club because
  there the tee shot IS the approach. Reading only `app` would silently drop every par 3.
  Nothing double-counts — a tee entry earns `girN` only on a par 3.
- **Four buckets in club order** — `Woods · 2i–5i · 6i–PW · 50–60°`, a fixed ladder
  (`APPROACH_ORDER`) like `PUTT_DIST`, never sorted by volume. Long and short irons are split
  because they are not the same shot: a 4-iron from 200 and a 9-iron from 140 have no business
  sharing a hit rate, and lumping them hid the comparison the row exists to make. A bucket with
  no attempts does not render, so **Woods appears by itself the first time he goes at a green
  with one** and is invisible until then.
- **The PW is counted with the IRONS (`6i–PW`) — Jack's call, asked rather than guessed.** It
  is genuinely ambiguous (part of the KING TEC iron set, and the 44° anchor of the wedge
  ladder), which is exactly why it was worth one question: the wrong choice would have looked
  precisely as authoritative as the right one.
- Rows are labelled by **range**, not "Irons"/"Wedges" — they are a breakdown of the tile
  above, not a competing name for it.
- **Putting** — **`1-putt` · `2-putt` · `3+ putts` as a share of the holes played, then
  `Given`**, with the ranges he has holed from in the tile's top-right corner (Jack's ask,
  Sep 8 2026: *"where I put the red line we can putt make stats. % of makes that are given
  and then each distance range"*). The headline above them is putts a hole.

  **THE CORNER IS FREE HEIGHT, AND IT IS THE ONLY ROOM LEFT ON THIS BLOCK.** `numTile()`'s
  optional `aside` puts a block beside the label and the number, where every tile already has
  dead space as tall as label + value + caption — about three lines. Anything taller pushes
  the tile down and belongs in a row instead, and there is no row to spare (below).
  `puttMadeAside()` renders one line per range with a make in it and nothing for a range
  without, the same rule the approach buckets follow, so it is exactly as long as his record is.

  **`Given` IS TAKEN OVER THE HOLES THAT RECORDED AN ENDING, NEVER OVER THE HOLES PLAYED.**
  `known = distN + gim + lagIn` — he tapped a made distance, or he tapped Given. Jack, on
  approving this: *"First live round didn't have putts made tracking I don't think. Don't let
  that ruin the stats."* He was right and it would have: a round logged before he was tapping
  either chip carries putt COUNTS and says nothing about how a hole ended, so a denominator of
  `P.holes` would have filed eighteen unrecorded holes as concessions and printed a number far
  too high. **A hole reaches this row by carrying evidence, never by failing to** — the same
  rule the 171% bug bought, and the reason a round that recorded no endings cannot move the
  figure at all. Where `known` is smaller than the holes played, `gameAreas()`'s putting read
  line says how much smaller.

  **`Longest made` came out with this**, and not only because the range list ends with it: it
  was the row the corner block traded for, and its label was being ellipsised to *Longest mad…*
  on a 13 mini. A four-row tile has no room for a fact stated twice.

  **It replaced a tile that read 100%.** It led with the share of lags finishing inside three
  feet, and on his first two live rounds that came out 15 of 15 — because 12 of those second
  putts were **conceded**, and a conceded putt is inside gimme range by definition. The figure
  was arithmetically right and measured his partners' generosity as much as his pace. **A rate
  that can only land near 100% is not a measurement**, and the fix was not to reweight it: it
  was to lead with counts, which cannot be flattered, exist from the first hole, and move with
  every one after. Where that proximity share still appears — `holeTips()`'s `putt-lag` and
  `puttDistTable()` — it now names how many were conceded rather than holed.

  The rows are a share of **holes played**, not of holes he putted on, so a hole he chipped in
  is correctly none of the three and the three need not sum to 100. Chip-ins are named in the
  read line rather than given a row of their own, because of the budget below.
- **FOUR ROWS IS THE PUTTING TILE'S WHOLE BUDGET.** The two bottom tiles share a grid row, so
  the taller one sets its height, and Into the green already runs to four. Each extra line
  costs the block about 18px and the 13 mini is the model that decides it. The first cut of
  this had eight rows and put the block 28–63px past the tab bar on **every** phone. So the
  counts take three rows and `Given` takes the fourth; **the make distances cost no row at
  all**, because they went into the corner instead (above). Putting the ranges in rows and
  `Given` in the corner is the more readable arrangement, and it was measured before it was
  rejected: the tile goes 144px → 171px and the block ends **11px past the tab bar** on a 13
  mini. The full distribution still lives on the round card and in *Putting · by distance*,
  where there is room to split it by one-putt versus lag.
- **One row is not a split**, in the two club breakdowns: it would restate the headline
  underneath itself, so they guard on `< 2` rows. The putting rows are a fixed three and do
  not need the guard.
- **Putting's empty state is an instruction, not a blank** — and it takes the SAME one line
  the row it becomes will take. It was a wrapping `.tcr.tcnote`, which ran to three lines and
  made the **no-data case the tallest one on the page**: a tile with nothing in it was pushing
  the block past the tab bar. Jack's words were "add it for once we start getting that stat",
  and a tile with an unexplained hole in it teaches nothing — but an empty state still has to
  fit the budget the full one does.

**THE BANDS EVERY TILE HAS GO FIRST AND ADJACENT; THE OPTIONAL ONE GOES LAST.** Both grids
follow it — `.stat` is value · label · `.sv`, `.charttile` is label · value · `.sub` ·
`.trend` — each a flex column with only the LAST, optional band pushed down by
`margin-top:auto`. Putting the universal bands adjacent aligns them by construction, and it
survives a label wrapping to two lines.

Both halves of this were learned by getting them wrong, an hour apart, and both are worth
keeping:

- **Stacking and hoping.** Courses had no `.sv` then, so its label sat a whole band higher
  than its neighbours' and the row read as four cards at three heights. (It carries one from
  Sep 8 2026 — how many of his courses have a card on file — so that row now happens to be
  four of four. The rule below is what keeps it safe when the next tile has nothing to put
  there; it is not a rule that every tile must fill the band.) Round Scores' caption sat
  34px below Off the tee's because only one of them carries a sparkline. **Mixing tiles with
  and without an optional row is the normal case, not the edge case.**
- **Bottom-aligning the wrong band.** The first fix pushed `.charttile .sub` down, which
  aligned the captions and opened a 57px hole *between the number and its caption* on every
  tile with no sparkline — Jack's words were "now off the tee is screwed up", and he was
  right. **Slack belongs at the card's bottom edge, where it reads as nothing; slack in the
  middle of a stack reads as broken.** Only ever give `margin-top:auto` to the last child.

At 320px the `.stat` labels give up tracking rather than wrap ("UP & DOWN" is the longest),
the same trade the nav makes at that width. **A `.sv` that wraps there costs the whole block
11px**, because the row is only as short as its tallest card — "2 with cards" under Courses
did exactly that and became "2 logged". Measure a new band at 320 before shipping it.

**THE WHOLE BLOCK IS SIZED TO FIT ABOVE THE FOLD, and only a simulated phone can prove it.**
It ran 38px past the nav on Jack's phone while sitting 47px clear in desktop Chromium, because
`env(safe-area-inset-top)` (~59px) and `env(safe-area-inset-bottom)` (~34px) are real on an
iPhone and **zero everywhere else** — about 90px of the viewport that a local check cannot
see. To check a fold, inject `.hero{padding-top:calc(12px + 59px)}` and
`nav{padding-bottom:calc(10px + 34px)}` and measure the last tile's bottom against the nav's
top; verify across models, because the top inset runs 44–62px (the 13 mini is the tightest
viewport and the last to fit).

**PAIR EACH INSET WITH ITS OWN VIEWPORT — a 13 mini is 375×812, not 320 wide.** 320px is the
horizontal check (chips, tables, `documentElement.scrollWidth`) and belongs to a phone with
no notch at all; measuring a fold at 320 with a notch's insets invents a device and reports a
failure no one can see. Re-measured Sep 8 2026 on real geometries — 13 mini 375×812/50, 13/14
390×844/47, 15 Pro 393×852/59, Pro Max 430×932/59 — with the weather LOADED and a location fix
granted, which is the state Jack's phone is actually in: **3px on a 13 mini, 38px on a 13/14,
34px on a 15 Pro, 114px on a Pro Max.**

Those replace the 15/50/46 recorded here before, and the gap is the same trap as the one in the
next paragraph seen from the other side: **the weather card's EMPTY state is one line and its
loaded state is two**, so a fold measured on a fresh install is flattered by about 12px. The 13
mini has 3px. Treat that caption as full.

**MEASURE IT WITH LIVE ROUNDS SEEDED, NOT ON A FRESH INSTALL.** The tiles GROW as he logs:
the club and putting breakdowns only render once there are rows to render. Every headroom
figure before Sep 8 2026 was taken on a seed install with no live putting data, and on a card
that actually had some the block ran **8px past the nav on a 13 mini** — a fold that had been
signed off and had never been measured in the state Jack's own phone was in. Seed two live
18-hole rounds into `localStorage` and measure both states; a tile's empty state can be the
TALLER one (see *Putting's empty state* above), so neither state stands in for the other.

The space came out of **padding and gaps only — never type size**, since Jack had already said
these numbers read small. The masthead, the jump bar, the weather card, `.stat` and
`.charttile` each gave back a few pixels, and `.nums` (a wrapper on this block alone) closes
up its heading and its two grids because it is one subject, not three. That scoping is
deliberate: the same trim applied to every `h2` in the app would be a change to every page,
verified on none of them.


<!-- original lines 2519-2603 -->
### The labs live behind one nav button (Aug 13 2026)

The bar was at eight tabs and a short-game lab would have made nine, so **Swing · Short Game ·
Putting · Mental now sit behind a single `Game` tab** (`game()` — the hub). `NAV_OF` in
`render()` maps every lab view back to the `game` button so it stays lit. Adding a fifth lab
costs nothing in the nav.

**Three changes on Aug 30 2026, all Jack's, and one principle under all of them: what you
came for goes above what it was derived from.**

1. **On the hub, the "Open the ⟨lab⟩ lab" row sits directly under the four tiles**, not at
   the bottom of the page. It was below a diagnosis that runs several screens on any lab
   with faults open, so picking a lab and entering it were separated by everything the hub
   had to say about it. The diagnosis is what you read INSTEAD of going in, not something to
   scroll past on the way. The selected tile is still a second door (it reads `OPEN LAB ›`),
   which is why the row can be plain rather than shouting.

2. **A lab page reads: which lab · the cheat sheet · the routine · the plans · the
   diagnosis · the film · the rest.** The plans used to sit UNDER the diagnosis, so reaching
   a workshop log meant scrolling past every open fault and everything each was read off.
   Mental already read this way and was left alone. **The swing lab gained one slot on Sep 17
   2026** — `swingReadout()` sits directly AFTER the diagnosis and before everything else,
   because it is the pictures the faults were read off: the fault states the claim, the charts
   under it are the evidence, and separating those two by a film log would make the reader
   scroll to find out why. Any lab that grows a readout goes in the same place.

3. **Every lab page carries a `labBar()` across the top** — a `.segbar.labs` of all four, so
   Putting → Short Game is one tap instead of a trip back through the hub. It has the same
   relationship to the jump bar that the Rounds segmented control does (which lab, then
   where inside it), which is why `buildJumpBar()` places itself after a `.segbar` and the
   order can't invert. FIXED `LABS` order, like the hub and for the same reason. The lab you
   are in is inert rather than a link: a state, not a destination. It maps over `LABS`, so a
   fifth lab joins the bar with nothing to add.

**The hub order is FIXED and must stay that way** (standing instruction, Aug 14 2026): Swing ·
Short Game · Putting · Mental, top down — i.e. `LABS` order. It used to float the last-opened
lab into a "Pick up where you were" block at the top (`S.settings.lastLab`, now removed); Jack
asked for the fixed order instead, because a row that moves defeats the muscle memory that
makes a hub worth having. Don't reintroduce recency sorting here, and add a new lab to the END
of `LABS` rather than reordering it. **The hub is the four labs and nothing else** since
Aug 27 2026 — Round Prep used to sit under them and now lives in Rounds (see below).

### The nav is five tabs (Sep 23 2026)

The nav is **TODAY · BAG · GAME · ROUNDS · COACH** — five equal tabs. Jack removed the
centre Tee shortcut on Sep 23 because it was unnecessary.

- Starting or resuming a live round remains available from Today's primary round button and
  from Round Prep. The `live` view and all existing links to it remain valid; only the bottom
  navigation shortcut was removed.
- **Courses is no longer a tab** and **Round Prep is no longer in the Game hub.** Both are
  segments of **Rounds**, whose three faces are `Cards · Round prep · Courses` — a card, the
  plan written for it, and the course it was played on are three views of one subject, and
  the plan now sits beside the cards it gets judged against (`planHeld()`).
- The segment lives in `roundsSeg`, a **module variable, never saved** — it is a property of
  the view, not of the player. Switching is a `rerender()` (you have not gone anywhere), so
  `current.arg` moves with it.
- **The old view names still work and must keep working.** `SEG_OF` in `render()` resolves
  `scores` → Cards, `preps` → Round prep, `courses` → Courses before anything else happens, so
  every `go('courses')` link, every `render('scores')` in an action, and every `act:go('preps')`
  already sitting in a user's saved `S.updates` still lands where it meant to. Those stored
  update rows are why the aliases are permanent, not a migration step. A link may also carry
  `data-seg` to ask for a face directly (`data-view="rounds" data-seg="prep"`).
- `NAV_OF` maps `round` (a round card) to the Rounds button as well as the four labs to Game,
  and `landed`, `numbers` and `timeline` — the changelog, the Numbers Index and Evidence,
  all hanging off Today — back to the Today button.

The tab glyphs are **inline SVGs** (v199): home, golf bag, progress chart, flag and target.
They use the active tab color and load offline without an icon font or external request.
Icons share one stroke style and remain legible beside their text labels.

v168 validation: the shipped HTML has exactly five nav buttons and none targets `live`;
`startRound()` remains on Today and Round Prep retains its live-round link. Parser/import
regressions pass. Chromium layout QA could not run in this workspace because the runtime
denied Chrome's process-singleton socket; do not claim a browser screenshot for this change.

**Every lab shares one diagnosis renderer.** `diagnosisCard(discipline)` draws open faults with
their detail and collapses settled ones to a line; `faultState()` reads the first word of a
fault's `why`. So a new lab gets a real diagnosis for free, and closing a fault in the feed
removes it from both the lab and Coach's to-do list with no second place to edit.

A new discipline needs four things: an entry in `LABS`, a view in the `render()` map and
`TITLES`, exclusion from `swing()`'s catch-all plan filter, and a row in `briefing()`'s `LAB`
back-link map (plus `SESSION_LAB` if it will have film).


<!-- original lines 3424-3582 -->
### Home ends with What's new — and it has to be fed (Aug 20 2026)

Jack's instruction: *"Make home page the same down to from your coach today. After that make
it showing anything new that is updated for reference. If multiple list them all."* So Home
is unchanged through the coach tip, and everything below it is now a **changelog**: every
change, newest first, grouped by the day it was made, all of them listed rather than the
latest one. (The old *Gear intelligence* card moved to Bag → **Wear**, where the clubs it
describes are; the return-window card and the Decisions / Data links still follow it.)

Two streams merge in `whatsNew()`:

- **The coach feed.** `applyFeed()` calls `recordUpdate()` on every entry it applies, and
  `updateLine()` turns the entry into one line of plain English plus where it landed.
  **A new feed `type` needs a case in `updateLine()`** or it renders as a bare
  `Update · <type>` — the fallback exists so a change can never be invisible, not as a
  substitute for describing it. Text stored there is RAW; `whatsNew()` escapes on render.
- **`RELEASES` in `app.js`** — the app's own notes. The feed carries data; a change to the
  app itself has no other route onto the phone and nowhere else to announce itself.
  **Add a `RELEASES` block every time you bump `BUILD`**, newest first, written for Jack
  rather than for a developer. An update he can't see landed is indistinguishable from one
  that didn't.

Three behaviours worth not breaking:

- **Dates come from the feed id** (`plan-short-putts-20260814-v8` → Aug 14), because that is
  the day the change was made. `entryDate()` prefers it over the entry's own `date`, which
  means different things per type — and on a briefing is the date of a round that may not
  have happened yet.
- **Same headline, same day = one row**, with an `N updates` count. The feed versions a plan
  by re-sending it, which is right for the data and pure noise in a changelog. **The row that
  survives is the NEWEST of the day, and it is already correct because `recordUpdate()` unshifts** —
  `S.updates` is newest-first, so keeping the FIRST row `upDays()` hits for a headline keeps the last
  push. That reads backwards and was "fixed" the wrong way on Sep 8 2026, which made a ladder row
  removed and re-added a few yards down the bag announce itself as *dropped from the ladder*. Caught
  only by opening the page in a browser. Don't re-derive the direction from the loop — check which
  end `recordUpdate()` writes to.
- **`updatesInit` / `seenUpdates`.** On an install that has already applied the whole feed
  the log would open empty, so `backfillUpdates()` replays the feed's tail once and marks it
  — plus every release before the current `BUILD` — already seen. That way the "N new"
  banner on the first open after an upgrade counts only what is genuinely new. Boot renders
  Home before the feed is fetched, so the first render is deliberately read-only; the one
  after it commits.

**Aug 27 2026 (Jack's redesign): the block is titled *What's landed*, folds behind a
`fold()` header, and each row leads with a mono TYPE column** (`UP_TYPE` / `upType()` in
`app.js`) tinted by how strong the evidence behind that kind of change is — burgundy for
film and scorecards, green for a round, green accent for the coaching library, gold for a
number nobody measured, neutral ink for everything else. The day heading moved into the
rows as a right-aligned date. **None of the three behaviours above changed**, and a type
with no `UP_TYPE` row falls through to a neutral `UPDATE` for the same forward-compat
reason `updateLine()` has a default case. Above the changelog, Today also grew three
blocks — the green **weather card** (a restyle of what the Conditions tile already
computed, `playsFactor()` unchanged and temperature-only, which the card says out loud),
**The one thing** (`oneThing()` — `coachFocus()` over `coachSignals()`, i.e. the same pick
Coach leads with, so the top of Today can never quietly outrank the page below it), and the
**start/resume round button**, which absorbed the old round-in-progress banner: one
affordance for one intention. It is now the primary start/resume route after the Tee nav
shortcut was removed on Sep 23.

**Aug 30 2026 — Today carries the LATEST DAY only, and the whole log moved to its own page**
(`landed`, reached from the button under the rows and mapped to the Today nav button).
Jack's words: *"it should be like whatever landed actually that day and then there's a
button to see the entire list."* The block had reached a hundred-odd rows, so the thing
that answers *what is different since yesterday* had become an archive of changes he had
already read — two different questions, and only the first belongs on a home page. Nothing
was cut and none of the three behaviours above changed; `upDays()` builds and collapses the
days once and both renderers read it, so the two can never disagree about what landed.

The rule that makes the split safe is **`upMarkSeen(days, shown)`: only what was actually
put on the screen is marked seen.** Marking the whole log read from Today would retire the
fresh flag on rows he has never been shown, and a "N new" count is worth nothing the moment
it stops meaning what it says. It is additive and then pruned to what is still on the list,
so the set can't grow forever either. Today's meta counts its own day; the button carries
the rest of the count and how many of those are unseen.

**Aug 30 2026 — Today's running order, after Jack swapped the numbers and the one thing:**
weather · **The numbers** (the stat row and the tiles, one block) · start/resume round ·
Round prep · **The one thing** · the coach tip · What's landed · the return window · the
data links. The four chart
tiles sit directly under the weather; the focus sits below Round prep, beside the coach tip
it belongs with. `oneThing()` itself is untouched and still renders `coachFocus()` over
`coachSignals()`, so this was purely where a block sits — not a change to what Today claims
or to the order in which it decides. The rule above still holds: whatever leads Coach is
what that card shows, wherever on the page it happens to be.

**v117 (Sep 18 2026) — this is still the running order.** v116 replaced `home()` with five
new blocks (`workCard` / `scoreboardCard` / `prepCardThin` / shortcuts / a one-liner
changelog) and, worse, **replaced `styles.css` wholesale** — 1,671 lines of Scorecard
Heritage with 43 lines of chip rules. Today rendered as unstyled HTML on the phone:
clipped search, concatenated "The one thingyou logged this live", no cards, no cream
paper, the tab bar sitting on the last line. Do not thin Today by deleting the theme
or the Aug 30 blocks. Findability is additive.

Current `home()`: `wxCard` · `theNumbers` · `startRound` · Round prep · `oneThing` ·
the coach tip · `whatsNew` · `sessionShortcuts` (Days · Cumulative) · the four quick
links · **search** · the return window if any · Numbers / Evidence / Decisions / Data.

**Release verification (v153).** `tests/findability.cjs` checks that BUILD and the
service worker cache version match; it must not pin an old version number. The Pages
workflow runs syntax, feed JSON, findability, existing-install bay migration, round
identity, and importer tests before publishing. Corrections to existing feed IDs
require new update/remove entries: never expect an edited historical entry to replay.
Explicit round correction targets resolve by `feedId` only; an absent target must
not fall back to an unrelated date/course match. Simulator and outdoor records with
explicit `sim` values are distinct even on the same date/course.

**v149 — Today opens on The numbers.** Weather then the four tiles then start round.
Shortcuts and search sit below, not above. That is the Aug 30 order Jack asked for
again. Search, Numbers Index and Evidence stay extra doors, not replacements.

**v148 — every club is Cumulative, not Today.** The remaining/best-5 table and the every-club
path + face lanes were on Today after v143/v145. They belong on `cumulativeView()` only.
Do not put the bag table back on `home()`. Days stay days.

### Findability — provenance, meaning, Numbers, search, Evidence (Sep 18 2026)

The job is to make a number **findable, sourced and understandable**. No new capture
modules. Vocabulary is closed — do not invent a ninth truth kind:

| Chip | Meaning |
|---|---|
| ON-COURSE | Logged live round / GHIN-style course facts |
| BAY | Launch-monitor / Map My Bag session (range-ball caveats apply) |
| TRACKMAN | Combine or an explicit TM field. **Consistency ≠ SD** and must never be labelled ± |
| MEASURED | Explicit measurement (hosel stamp, film metric, scored test) |
| ESTIMATED | Guess, tilde loft, unverified carry |
| OFFER | `meas.carry` parked beside the live ladder, not yet accepted |
| FED | Came from a `coach-feed.json` apply |
| SELF | Mental debrief / Jack-reported |

Helpers live in `app.js`: `provBadge(kind)`, `provOfCarry(row)`, `provOfProfile()`,
`meaningBtn(metric)`, `openMeaning(metric, extra)` (reuses the cheat-sheet
`sheetveil`). `MEANING` is the glossary keyed by metric id — at least `handicap`,
`carry`, `meas.carry`, `cons`, `sd`, `fiveFootMake`, `lagInside3`, `gir`, `putts`,
`combineScore`, `faceAtImpact`, `grooveRounds`, `returnWindow`. Wire is
`data-action="meaning" data-metric="carry"`. Never show a bare carry / handicap /
make-rate without a chip when provenance is knowable. Bay numbers keep the bay
blind-spot (unmarked balls, normalize settings, not handicap authority).

**Numbers Index** is `data-view="numbers"`, entered from Today and the Game hub.
`numbersCatalog(S)` is the single builder — `{ id, label, value, unit?, prov, trend?,
view, seg?, metric }`. Filter chips: All · On-course · Bay · Estimated · Offers.
Tap a row → meaning sheet + “Open in app →” via existing `go` / `open-bay`. Trend
only where a history array already exists; do not fake one.

**Today search** (`#hqSearch`) queries `searchIndex(S)` — the catalog plus club
names, courses, lesson titles, drills, briefings, bay setups. Results grouped
Numbers · Bag · Courses · Labs · Plans. Empty state: *Try ‘5-wood’, ‘combine’,
‘handicap’…*. Debounced; the results box updates in place so the keyboard stays.

**Evidence** is `data-view="timeline"`. Entry: Today “Evidence →”, Game hub, and a
linkrow on Rounds. Not a second changelog — `landed` still owns pushes and
`RELEASES`. Evidence mixes the things that actually happened.

The `evDrawer` tier chips (`live` / `round` / `bay` / `measured` / `snapshot` /
`self`) are a different axis — strength of a finding — and stay. Provenance chips
are what a *number* is. Do not collapse the two vocabularies.



