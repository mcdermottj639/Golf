# Caddie HQ: courses, maps, plans and rankings

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (5057027) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you touch Course Prep, a course pack, a map, a briefing, course rankings or the location button. Search first (`grep -n "word" docs/claude/course-prep.md`), then read those lines.

<!-- original lines 437-873 -->
## Course Prep (v240, October 8 2026)

The map toolbar replaces its Simple map shortcut with Hole plan; the guide offers the same action beside Full hole. It opens a viewport-centered, scrollable modal (explicit fixed inset and auto margins) for the explicitly selected course and physical hole, with existing standing advice, club override and personal note. Close/Escape returns focus without replacing the map/guide or changing state. Simple map remains the automatic offline/no-key fallback.

3D draws only the active shot/measurement path from the current tee or GPS origin. Do not add the original reference centerline underneath it: a custom tee otherwise produces a second crossing line. Optional carry/roll rings remain, and the original route geometry remains available to the simple map, guides, camera framing and landing calculation.

The club landing is an opening suggestion only. A valid target tap takes precedence immediately: one red pin at the tapped coordinate with distance to it and left to green. A compact reset-shot icon replaces the club overlay during manual-target mode in prep and live maps. It clears only the current target, stops foreground location/flyover, returns to the tee camera and restores the club preview; selected club, custom tee, notes and reviews remain intact. This manual-target mode survives redraws, map-style switches and camera reset; opening another hole/course, choosing a club or clearing the target restores the club preview. Saved targets remain intact on navigation.

Course Prep measures available viewport space above the bottom navigation, including safe areas, and fits the complete map or full guide plus its zoom/style controls within it. Compact mobile headers retain all controls. Height uses document position so scrolling does not resize the visual; window/visual viewport resizing recalculates it. Live dialogs retain their independent sizing.

Four 3D camera/shot-plan controls sit in two compact rows beside the hole title and above the map; mobile hole arrows stack to preserve space. Stop sits below the map beside Clear target. There is no duplicate Tee camera button: Reset view returns to the starting tee view. Live dialogs keep their existing control area.

**Fly hole is a scripted tour (v247, approved by Jack October 9 2026).** It replaces the v211/v223 flyover that hopped between every route point in 2.8-second legs at a fixed 200 m / 58°. Google's 3D camera only flies point to point — `flyCameraTo` is a parabolic start-to-end move with no waypoint or easing option; `flyCameraAround` orbits; `stopCameraAnimation()` halts in place (Maps JS 3D reference, checked October 9 2026) — so smoothness comes from FEW, LONG legs plus holds, not from more points. `flyoverScript()` builds the tour from data the map already uses: a 2.5 s move to a low camera behind the saved/reference tee looking at the first stop (150 m, 66°), a hold, then legs to the **landing** (the club preview's landing, or the saved target when there is no preview — a manual target, GPS measuring or no measured club), any interior route vertex beyond it where the hole really bends (>12°, more than 40 yd from the green), and the **green** (200 m, 52°). Each leg faces its next stop and lasts 3.5–6 s by distance. At the green, `flyCameraAround` (36 s, `repeatCount:1`) is stopped after 9 s (13.5 s on a par 3), a partial sweep. Par 3s never get a landing stop. The sweep is optional decoration: an SDK that refuses it simply ends the tour at the green.

Captions (`#cp-fly-caption`) show only what the app already states — the scorecard line, the existing club-preview text (club · carry · left, the same arithmetic as the on-map summary) or the saved target's yardages, and the standing plan's own Plan / Leaves / Green / Avoid rows and the user's club call. **Never put new advice in a caption**; a blank row is omitted. The caption sits at the TOP of the canvas so Google's attribution along the bottom stays visible, ignores pointer events, and the club overlay hides (`.cp-flying`) while the tour runs. Any `pointerdown` or `wheel` on the map (capture phase on the Map3DElement, so the SDK's own handlers cannot swallow it) or the Stop button ends the tour; the touch that stops it suppresses `gmp-click` for 800 ms so stopping never drops a target pin. A tour never writes golf state. Legs advance on `gmp-animationend` with a duration + 1.2 s timer fallback; an end event in a leg's first 60% belongs to the previous move and is ignored. `flyWaiters` let Stop release a pending hold or flight at once. Reduced motion uses instant cuts, keeps the holds so captions can be read, and skips the sweep. A natural finish leaves the green caption up for 5 s; a 75 s cap still calls `stopFlyover()`. The same tour runs in live-round popups.

`tests/course-prep-flyover-browser.cjs` drives the real UI with the mocked SDK (the test adds a logging `flyCameraAround` to the mocked scene and fails on any camera call made before a stop completes): camera order, headings and ranges, caption copy, Google end-event advance, the stopped sweep, touch and Stop cancellation without a stray pin, reduced motion on a par 3, caption fit at 320/390/1440, and the full tour in the live popup for all 72 mapped holes on all four courses (timers compressed in-page), with golf state unchanged. It certifies the script, not how Google's real easing looks: the leg timings and camera heights are first guesses awaiting Jack's look on his phone, and tuning them is expected.

**Camera moves after Google SDK 3.66.8 (v248, October 12 2026).** Jack's phone showed *Camera animation unavailable* and a camera sitting in the treetops. The real SDK (3.66.8b, loaded without a key in a desktop browser) still ACCEPTS our endCamera — RELATIVE_TO_GROUND + altitude 0 passes validation, CLAMP_TO_GROUND is still rejected — so the rejection happens past validation, in the renderer, and **the exact cause was not reproduced**: no keyed device was available. What was established from the shipped SDK code: `flyCameraTo` is async and only awaits the 3D scene's readiness when `durationMillis > 0`, and the app sent 0 ms for the opening tee frame on a just-created map. So `moveGoogleCamera()` now sends at least 1 ms, the first framing waits up to 3 s for `gmp-steadychange` (a camera action the player starts meanwhile wins), a rejection is retried once after 700 ms, a flight that never settles stops blocking the queue after its duration + 4 s, and the final failure logs and TOASTS Google's own message (first 80 chars) — so the next report carries the reason instead of a guess. Treat 1 ms as an inference from minified code, not documented behaviour.

**v249 — the same root cause in four more places (bug-echo sweep, October 12 2026).** 3.66.8's camera calls return promises that settle only when the MOTION ends (and reject when interrupted), while the app was written for calls that return at once. So: (1) `stopFlyover()` queued its stop behind the running flight, so Stop and a touch waited out the whole leg — now `haltCamera()` calls `stopCameraAnimation()` immediately and queues on that stop, so a new flight still cannot start before it completes; (2) the green sweep `await`ed `flyCameraAround` to its end before the ~9 s stop timer even started — now it is started, a 250 ms race catches an outright refusal, and it returns; (3) the sweep's own stop uses `haltCamera()`; (4) the fallback framing and (5) the constructor no longer park a TILTED camera at absolute altitude 0, which on an inland course sat it in the treetops (Jack's screenshot): both use `safeOverhead()` — tilt 0, 900 m, directly above the point, so an unknown ground height cannot shift the view sideways. The fallback still reuses a real observed altitude (> 0) when the scene has one. Verified only against a mock that settles at the end of motion and rejects on stop (`tests/course-prep-camera-settle-browser.cjs`) (Stop latency 1,293 ms on v248 vs 29 ms on v249 mid-leg; sweep never stopped within 14 s on v248, stopped at ~9.3 s on v249); `tests/course-prep-browser.cjs`'s mock still returns at once, so the standing suites cannot see this class of bug. 900 m is a margin chosen for the four catalog courses, all near sea level; a mountain course would need it revisited.

Interactive maps distinguish the blue T tee icon (blue location dot when using GPS), green flag, and red target/club landing pin. Google 3D uses static SVG templates without importing the optional marker library; Simple map uses the same tee/flag artwork. Marker identities remain stable and geographic positions are unchanged.

Rounds leads with **Explore courses**. Generic entry opens the nearest supported course using the same saved `S.here` location as Live Round. The picker sorts by straight-line distance and labels miles. Explicit course links keep their intended course; hole navigation and redraws never auto-select another course. Use my location refreshes the shared fix on a deliberate tap; a late callback must not interrupt navigation. No location means stable catalog order. Reset view beside the map-style controls returns 3D to its starting tee camera and Simple map to the focused hole without clearing targets or notes. Browser double-tap zoom is disabled with `touch-action:manipulation`, retaining pinch zoom and scrolling. The picker contains 19 catalog courses and 369 physical scorecard holes.
Metedeconk, Beekman and Granite Links each have 27 physical holes with explicit nine selectors and ordered routings; the others have 18.
There are 367 guides and 356 enabled measuring maps.
Metedeconk 19–27 have official illustrations but no verified measuring route.
Lakeside 2 and 6 have neither guide nor map while route/card discrepancies are checked. Individual standing plans and
Explorer link directly to their course. Every supported live hole opens its own map
in a popup over the scorecard. `courseprep` maps back to Rounds in navigation.
Standing research is integrated through the read-only `standingPlan` callback: course focus, rules and routine expand in the workspace; the current physical hole shows its play, leaves, green, avoid, note and reasons. The full-hole plan combines standing advice with personal map notes and club overrides; live map popups show the current standing hole too. Exact course names win, with declared aliases as fallback. User club calls use the standing briefing’s course key so changes agree across maps, briefings and live prep. Opening maps does not copy or mutate research or golf state.

`course-prep.js` receives narrow course-ID callbacks from `initCoursePrep()`; it must
never replace the full player state. Course `storageKey` retains the legacy
`S.coursePrep.poundRidge` unchanged; new records are `S.coursePrep.wianno` and
`S.coursePrep['sterling-farms']` and `S.coursePrep.metedeconk`. Each holds its own selected tee and distance source,
per-tee/per-hole notes, reviewed flags, tee/target positions and rollout assumptions.
Simply opening/switching maps must never write player state. Course changes invalidate
pending image/map/camera callbacks, clear overlays before map detach, stop and discard
GPS, reset the framing and start at hole 1. Bounds come from the selected course pack;
never accept a location or saved target from a different course. Google credentials
remain one shared device setting. Retry state includes course ID; legacy resume records
without it still refer to Pound Ridge, and a live popup resumes only for the matching
live course AND hole. Existing `S.planCalls` remains the authority for club choices,
shared with the regular briefing and live-round prep. Club choices are per course/hole;
notes and map positions are per tee/hole. All are included in normal golf backups.
The live-hole header offers **Hole guide** when the hole has official artwork or
a usable route for a Caddie HQ illustration, plus **Interactive map** only for a
verified mapped hole. `openGuide(courseId,n)` and
`openLiveMap(courseId,n)` open native modal dialogs over the round; Close,
Escape and the backdrop return focus to the button without changing the live hole,
score or notes. Navigation closes the dialog. Image failure shows a connection hint
and official source link. The guide never loads Google or writes player state.
The map reuses the planner's renderer, targets, yardages, optional foreground GPS,
camera controls and Google setup. It opens in 3D (Simple map without a key/offline).
Guide/map switching stays in the popup for the current live hole. No all-hole selector
or planner jump appears there. Changing map style rerenders only the popup, never
the scorecard underneath. Closing it also stops location tracking and flyovers.
Retry/reconnecting preserves the live popup only if the saved live course/hole still
matches; otherwise it returns to prep. Popup open/close and style changes never write
golf state. Explicit target/tee edits use the existing per-tee/per-hole prep record.

Saved playing carries remain the default. The optional range source reads the latest
available struck-shot batch from `swingEvolutionRows()`, showing date, sample and setup;
it never writes those measurements into the Bag. Unset clubs remain visible. Carry
rings express distance, not shot dispersion; manually entered rollout is a scenario,
not a forecast of fairway conditions. With a saved target, the planner ranks up to
three current carry-ladder clubs by absolute carry-distance difference. The approach
comparison uses target-to-mapped-green distance and the same selected source. These
are arithmetic comparisons, explicitly not hazard-aware or safety recommendations;
unset carries are omitted from comparisons but stay visible in the bag choices.
Choosing a comparison only changes the existing tee-club plan call. Save review & next
marks that tee/hole reviewed and advances to the next unreviewed hole, wrapping once.
Never infer green contours, today's pins,
forced carries or safe landing zones from incomplete map geometry.

Pound Ridge’s scorecard image is printed **01/24**, read October 8, 2026. Seven tee
yardage rows are available; Pine's men's rating is absent and must remain unset.
The new apply-once layout corrects older third-party ratings without rewriting rounds.
The new standing briefing preserves the prior researched material in labelled archive
sections; older feed records remain byte-for-byte intact. `fetchFeed()` loads
`course-prep-feed.json` last. OpenStreetMap's reference tee is unspecified: choosing a
scorecard tee changes yardage, not the start of the route. Users can set their actual
tee. Source geometry, IDs, ODbL attribution and licensing live in `data/course-prep/`.
Official hole illustrations load from the club and are not added to the app's offline
cache or rehosted. Prep and live-round dialogs share the same image loader. Keep each
image hidden until its load event and full decode complete, with a loading indicator
in the reserved frame. A streamed JPEG already has natural dimensions after only its
first rows arrive: v215 displayed those rows and could stay as a top strip on a stalled
download (reproduced with the club's JPEG). naturalWidth alone is not readiness.
After an error or 12-second timeout, retry once with a fresh URL; then show Retry image
and retain the guide/map navigation. Manual retry also uses a fresh URL. Clean up
timers/handlers on hole/view changes, navigation and popup close; late image callbacks
must never replace a newer hole. Do not alter the illustration's aspect ratio. Zoomed portions must remain scroll-reachable;
Full hole must show its complete tee-to-green extent. Validate delayed/chunked downloads, timeout/error recovery, rapid hole
switches, and the full image in prep and live dialogs at 320/390 widths.
**v276 (Jack, Nov 4 2026): five played-list packs add Princeton Country Club, Makefield Highlands, Mountain View (NJ), Northampton Valley and Westover.** Northampton and Westover have all 36 numbered source routes and inherit the shared guide, interactive map and live-hole links. Princeton, Makefield and Mountain View have exact sourced scorecards and 18-hole live setup, but all 54 holes are `mapReady=false`: show “Map under review,” never a synthetic guide or interactive-map button. All five packs are on-demand nonfavorites; do not add them to shell-cache assets. `tests/course-expansion-4.cjs` and `tests/course-expansion-4-browser.cjs` cover totals, partial coverage, downloads and the 9→10 live boundary.
**v275 (Jack, Nov 3 2026): the initial view is Hole guide ONLY where the club publishes its own illustration (`h.guide` — Pound Ridge, Metedeconk); a mapped hole without club art opens on Interactive map**, because a Caddie HQ drawing is only as good as its OSM (Lakeside maps 2 fairways for 18 holes). `mapFirst()` reads the directory's `mappedGuide` flag, since the pack may not be hydrated yet. The guide tab stays first in order and one tap away; hole changes still keep the chosen mode. `tests/course-prep-map-first-browser.cjs` covers it. Earlier rule, now narrowed: **Hole guide is the first tab and the initial view again (v248, Jack, October 12 2026)**, reversing v243/v244: Interactive map is the second tab, in prep and in live popups, and opens 3D with a key online or Simple map without one. A hole with no guide still opens its map. Within that tab, official illustrations retain priority online where present; downloaded mapped guides take priority offline. A compact
Club illustration / Caddie HQ guide switch makes both available. Wianno's mapped
holes and Sterling hole 12 use the generated guide when Hole guide is selected. The same renderer is used
in prep and the live dialog. `hole-guide.js` projects the source coordinates from
tee (bottom) to green (top), expands cross-hole width for legibility (explicitly
not to scale; never used for distance measurements), draws real fairway/green/bunker/water/tee outlines,
and adds mowing/grass texture and canopy styling within mapped woodland only.
Tree glyphs and shading are decorative, not precise tree positions, elevation or
putting contours. Never manufacture playable outlines to fill missing data. The
art explicitly identifies incomplete hazard coverage and OSM attribution; it is not
an official club illustration or a distance-measuring surface. It needs no key or
network. Future mapped course packs receive the renderer automatically. Do not use
an AI-generated imaginary course layout as a real guide. The user-approved mockup
was a design direction; shipped playable shapes must come from source geometry.
`hasGuide` is shared by prep and live; image-only holes must remain accessible when
`mapReady:false`. A failed external image can offer the generated guide when available.
v226 restores Full hole (100%) as the default for every newly opened guide in prep
and live dialogs. The v225 140% default was rejected because it disrupted the working
guides. Keep zoom optional (100–240%) in a compact single row above the illustration; Full hole restores all
image edges. Use actual scrollable dimensions, not clipped transforms, and preserve
the original aspect ratio. Zoom/scroll must never write golf state or reload images.
At 100%, both kinds of guide fit fully; SVG masks/filters use an explicit user-space
frame so near-vertical holes do not collapse into a narrow strip.

Par 4/5 interactive maps derive a tee-shot preview without saving state: explicit club
choice first, a matching undated course-plan recommendation second, otherwise the
longest available carry at/below a saved target or 30 yards short of the mapped green
(shortest measured club if none fit). This is a distance-only starting suggestion,
not a hazard/dispersion/conditions optimizer. Unset saved club carries remain unset.
Carry landing uses a straight shot aimed at the saved target or the first intersection
of a carry-radius circle with the mapped route, never cumulative dogleg length.
Show a compact single-row club/carry selector, carry circle and separate projected marker on opening. Keep recommendation source and yards-left details below the map; do not restore the large overlaid card. Retain saved targets in state, but hide their pin and aim line while the tee preview is active: exactly one fairway pin shows the club landing. The on-map summary starts with that landing. A new target tap ends the preview and replaces the landing marker/summary with the exact tapped target and both yardages. Par 3s and holes without verified geometry have no
automatic tee preview. Active GPS measurement pauses it, preserving current-position
yardages. The starting/Reset 3D camera frames the tee and projected landing; Whole hole
still shows the full route. Club changes update overlays without resetting the camera.
Opening, navigation and suggestions never write `S.planCalls` or course notes/targets.

The prep workspace is guide-first: a compact app header and course picker, then the hole heading,
previous/next buttons and guide/map surface. Hole browsing and review progress sit
below the map. Course/tee settings, shot planning and notes follow on phones and sit
beside the map on desktop. Downloads, the full-round plan, Google setup and sources
are secondary sections; downloads start collapsed. Do not reintroduce a tall hero,
download card, tee settings or full hole grid above the map. Measurement-origin
controls and guide styles follow the visual; compact guide zoom controls precede it. `body.cpfocus`
compacts only the Course Prep shell; keep its back, search and theme controls. Verify the actual artwork
and map surface appear in the first phone viewport at 320 and 390 pixels.

Changing holes retains the selected guide or interactive map mode (including 3D or
Simple map), whether using arrows, hole/nine buttons or the full-round plan. Hole/nine
jumps return the map to view. A newly opened course still starts with its guide.
A hole without verified map geometry keeps the selected map tab and explains the
coverage gap; never substitute another hole or invent geometry. View changes never
write golf state. `tests/course-prep-layout-browser.cjs` exercises above-the-fold
placement, retained views, physical-nine boundaries and unchanged state.
Inside Interactive map, 3D is the only imagery mode (v224); Simple map remains the
offline alternative. Overhead UI, map library loading and 2D overlay code are removed.
Legacy satellite resume values normalize to 3D; do not discard the resumed course/hole. Within
prep, retain the last chosen map style in memory across guide/hole navigation. Opening
a live map popup starts in 3D. No key defaults map entry to Simple map; explicit imagery buttons still
explain connection setup. Going offline while viewing imagery selects Simple map without
changing tee, target, location or plan data; returning online never auto-loads Google.
Google reconnect alone restores the requested map view so Retry still retries Maps.
If the illustration cannot load, its fallback offers the offline course map.
The focused map rotates the actual coordinates to put the active measuring reference
(tee or live location) below the green. Its inverse transform handles taps; the course overview remains north-up.
Focused mode draws only that hole’s route, sourced polygons and 100-yard arcs from
the active reference. Do not invent fairway/hazard outlines where the OSM data is missing. Target
comparisons are shown only after a landing point is set; a green fallback must never
pretend a target has been chosen or show a misleading zero-yard approach.

**Use my location** starts a foreground `watchPosition` only after an explicit tap.
The location, accuracy and timestamp stay in memory; no GPS coordinate or trail is
written to golf state, backups or browser storage. The saved/manual tee remains intact.
The common `origin()` supplies all distance readouts, target labels, carry rings and
club comparisons, with **Measuring from** showing My location / Your tee / Reference tee.
GPS fixes must be inside the existing course bounds, at most 25 meters estimated
accuracy and less than 45 seconds old. Poor/stale readings, timeout, denial and off-course
positions explicitly return to the tee with a status message. A fresh acquisition has
15 seconds to arrive; normal sensor options request high accuracy, no cached fix and a
12-second timeout. The accuracy estimate is displayed in yards, not a guarantee of a
laser measurement. Location requests are only useful on-course; never use a home fix
for a course yardage. **Use tee** and **Set tee** stop location. Navigation away,
pagehide and backgrounding also stop/clear it; foregrounding requires another tap.
`unmount(view === 'courseprep')` preserves one watch across internal redraws and hole
changes while releasing it on other navigation. Epoch guards ignore late callbacks.
Location updates preserve Google camera position and never change the saved tee.

Google Maps loads only when 3D is selected with a key configured and the browser is online.
Enable Maps JavaScript API + billing and restrict the browser key to that API and
`https://mcdermottj639.github.io/*`. Setup stores it separately in
`caddiehq_google_maps_key_v1`, outside golf backups; deployments can alternatively
provide `window.CADDIE_GOOGLE_MAPS_KEY`. Do not commit an unrestricted key. Map objects
are reused, asynchronous loads have navigation guards, and leaving a hole cancels
its flyover (see *Fly hole is a scripted tour* above). 3D owns a maximum of three reusable Marker3DElements (measuring origin,
green, and either the saved target or projected carry landing); update their positions/labels for the current hole rather
than create a new set on every GPS/target update. Keep a separate registry of route/ring
lines. Clear owned overlays before detaching the map on redraw, view/hole navigation,
error or dialog close, while Google's renderer can still unregister them. Clearing a
target also clears/removes its pin. Never delete arbitrary SDK children. Browser checks
must verify current-hole coordinates/labels, bounded marker count and removal before
map detach in both prep and live dialogs. The real Google SDK 3.66.7 accepts marker
reuse and position/label clearing with null; it rejects an empty-string label. Keep
that contract in the browser mock. API validation without a key does not certify
licensed imagery on the phone. The selected target has a distance-to-target / distance-left-to-green label
in both interactive map modes. Before a target is chosen, the mapped green shows its
distance from the active reference. 3D uses only the existing Marker3DElement label,
with no custom PinElement dependency. Overhead/Satellite was removed in v224.
3D uses greedy gesture handling for one-finger panning; pinch zoom remains
available. The caption explains that swiping outside the map scrolls the page, and
**Shot plan ↓** scrolls to club choices without changing map, target or location state.
The controls also retain the numeric distances; carry rings can be hidden. Whole hole and
Green close-up explicitly reframe existing map objects. Normal club changes retain
the camera; first arrival on a different hole frames it. 3D uses terrain-clamped camera
positions and basic Marker3DElements with short labels. v207 made custom PinElements
a startup dependency; Jack then reported 3D failing after it had worked. v208 removes
that optional dependency and scopes initialization/drawing failures to the active view.
The exact iPhone exception was not available: do not claim a proven device-specific cause.
Non-auth failures show a fixed loading-stage description, never raw errors or credentials;
known authorization failures retain their specific Google error advice. No Google
imagery or derived geometry is cached; the service worker now
intercepts only same-origin requests. Offline routes and notes remain usable with no key.

After an authorization rejection, merely clearing the planner's error does not retry
Google: the loaded SDK retains its failed session. **Reload & retry** (and reconnecting
the same rejected key) reloads the page and restores the hole/view using a consumed-once
`sessionStorage` value; it does not reset the user's golf data or saved key. Auth failure
invalidates pending map loads so they cannot replace the error with a stale blank map.
The existing browser suite verifies actual navigation and a new Google loader request
for both Retry and reconnecting the same rejected key. The initial rejection's cause
cannot be inferred from the generic auth callback; check the actual Cloud configuration
or Google's console error before asserting a specific cause. The lazy Maps loader
observes only documented Maps API error messages on console.error/warn, preserves
the original log behavior, and retains/displays only the error-code token in memory
(no URL, raw message or key). Known codes map to specific setup instructions; the
generic callback remains a fallback. Global authorization failures persist across
map modes and override later 3D initialization errors until a real page reload. Caddie HQ uses the Websites
restriction even when installed on an iPhone home screen.

**Course expansion (v250):** The first batch is live at release commit
`4969322e51f11188a410e99dbb228693a0ab1d08` (publication and Pages jobs succeeded;
public app/directory/pack bytes matched the tested checkout on October 14).
 `onboarding-queue.json` is the durable played-course queue.
Run `node scripts/reconcile-course-queue.cjs` after catalog/feed changes; it reconstructs
seed plus ordered course-add/remove feeds, never the autocomplete database. Preserve
bucket exclusions, explicit removals, simulator separation, exact course/nine identities,
evidence, source gaps and completion commits. Bonita Bay's umbrella entry is grouped
with Bay Island for onboarding only; historical records are untouched. Springfield's
stored PA location is unverified; the older umbrella Shadow Wood entry is unresolved (North
and South have their own entries since v327).
Five courses per run is a cap. Repairs do not count as new courses. Review capacity
after two successful batches; do not increase the cap without Jack's instruction.

**Course expansion (v251):** The October 21 batch adds Hudson Hills, Beekman, Bally's
Golf Links at Ferry Point, Saxon Woods and Van Cortlandt as on-demand nonfavorites:
99 new physical holes, 99 guides and 97 maps. Beekman is a 27-hole facility with exact
Highland/Valley/Taconic nines, source refs 1–9 on each nine and all six ordered 18-hole
routings. Physical IDs are Highland 1–9, Valley 10–18 and Taconic 19–27; never infer
Jack's historical pairing from the saved name. Highland 4 and Valley 4 have official
scorecard art but no source route, so they stay map-unavailable. The official Beekman
Blue row is omitted because its Valley hole values disagree with the printed combination
summary; White and Gold reconcile.

Ferry Point's canonical identity is now Bally's, while exact Trump aliases and storage
key `trump_links_at_ferry_point` preserve old joins. Hudson OSM hole 18 has an erroneous
raw par 6 tag; two published scorecards say par 4 and the exact numbered route ends in
its green. `routeTagCorrections` validates the original tag, source URL, date and note
without changing raw OSM. `sourceRef` plus `sourceNine` validates 27-hole routes with
repeated 1–9 refs. Four enabled routes with absent/non-containing green polygons carry
explicit `mapVerification`; do not generalize that exception without card, route and
course-placement evidence. `batch-2026-10-21.json` holds source hashes and arithmetic.
The cap remains five after the second batch: retrieval parallelizes, but identity and
map review are still judgment-bound.

**Course expansion (v266):** The October 28 batch adds Granite Links, Bass River,
The Golf Club at Basin Harbor, Vermont National and Fox Hollow (Branchburg, NJ) as
on-demand nonfavorites: 99 new physical holes, 99 guides and 99 interactive maps.
Granite is one 27-hole facility with Granite, Quincy and Milton nines. Physical IDs
1–9, 10–18 and 19–27 distinguish them; `sourceRef` remains 1–9 on each nine and
`sourceNineTag:"golf:links"` validates the original OSM physical-nine tag. All six
ordered combinations are available, with Jack's saved Granite/Quincy routing first.
Do not collapse or rewrite the historical Granite Links round.

Bass River uses the official 2026 card and detailed course tour. The page's introductory
hole-9 sentence conflicts with its own detailed tour/card; hole 9 remains the card's
355-yard par 4 and hole 15 is the 169-yard par 3. Six raw OSM par tags are preserved
under explicit `routeTagCorrections`. The Red row is omitted because its hole values
do not reconcile to its printed total. Basin Harbor uses one internally consistent
published card because the new official site has identity/course details but no card;
other public editions conflict and are not mixed. Vermont National omits Gold/Blue
because displayed holes total 6,342 while the official page prints 6,292. Fox Hollow
uses the club's posted image but omits rating/slope because the current USGA lengths
conflict materially with that image. `batch-2026-10-28.json` records source hashes,
tee arithmetic and the 99/99 route-to-green review.

Islands End and New York Country Club remain `source-gap` queue entries after a bounded
pass: neither exposes reusable original hole routes, and New York Country Club also has
unreconciled scorecard/USGA lengths. Do not substitute proprietary flyovers or town pins.
The queue now has 19 supported saved entries (16 fully mapped), 29 remaining unique
entries and one onboarding-only Bonita Bay duplicate. After three successful five-course
batches, the cap remains five: the latest run reached full coverage, but scorecard edition,
licensing and physical-route review remain judgment-bound.

The October 14 batch adds 88 guides/maps from original OSM coordinates. Lakeside 2/6
are withheld because route lengths differ from included official tees by over 100 yards.
A numbered OSM route missing `par` must carry per-hole `parSource` equal to the card URL,
a dated course verification and `mapVerification`; never add fabricated tags to raw OSM.
Contradictory existing par tags still fail. Include only tee sets compatible with the
shared per-hole par/handicap model. Source conflicts and omitted tees are in each card
note and the queue. Richter's per-hole GolfTraxx yardages reconcile to official totals,
but conflicting official ratings stay null. New courses are on-demand nonfavorites,
never shell-cache assets. `tests/course-expansion.cjs` checks source endpoints, distinct
Red/Black routing, withheld holes, queue exclusions and provenance rejection. The focused
browser test checks mobile prep, offline packs and live-hole 9/10 linking using the
existing renderer. It does not certify live Google imagery.

**v289 course expansion (November 11, 2026):** Quail Brook, Middletown Country Club,
Broad Run, Old Corkscrew and Quail Village are on-demand nonfavorite packs. The first
four have 18 verified numbered routes apiece. Quail Village has 13; holes 14–18 stay
`mapReady:false` because two remaining in-boundary routes are unnumbered and no safe
assignment exists. Keep Quail Village distinct from adjacent Quail Creek Country Club.
Its OSM hole 7 par-3 tag is preserved and corrected through `routeTagCorrections` against
the published par-4 card. Old Corkscrew is a historical layout: its official site says
daily operations concluded while the property transitions to Pandion Club. Never present
that pack as a currently playable course. `tests/course-expansion-5.cjs` protects the 90
scorecard holes, 85 maps/guides, original route IDs, map gaps and on-demand behavior.

**v327 and v328 Shadow Wood (December 26, 2026, Jack's request):** `shadow-wood-north` and
`shadow-wood-south` are on-demand nonfavorites: 36 holes. v327 shipped them scorecard-only, because
OpenStreetMap draws the club outline and no hole routes, greens or fairways; both `-osm.json` files
still have no features and stay that way. **v328 gives all 36 holes a route traced by Caddie HQ from
public-domain US government aerial photos** (NOAA's Hurricane Ian response flights, fall 2022, about
0.5 m per pixel, matched to USDA/USGS NAIP so the coordinates follow the orthoimagery). Never trace
routes from Google imagery. The routes live in `<id>-trace.json` with source, license, method and
accuracy; a pack that uses them carries a `trace` block and each hole a `traceId` instead of an
`osmId`. `scripts/build-course-prep.cjs` refuses a trace that is not public domain, a hole with both
ids, or a traced id that does not start with `trace-`. **A traced course is never credited to
OpenStreetMap:** `mapCredit()` in `course-prep.js` writes the guide caption, the map caption and the
Sources line from `course.trace`, and the Sources download points at the `-trace.json` file.
**v339** supersedes the v338 imagery and outlines. Each trace feature carries a `photo` with its
local source, route points, outlines and `yardsPerUnit` in the 390 × 385 photo frame. The files are
1170 × 1155 crops from 30 cm USDA NAIP (April 13, 2025). The 2023 flight provides a second green
check and helps identify faint North mowing lines. Sand can include waste areas. Neither sand nor
water outlines establish local rules. Keep every feature scoped to one physical hole.

Rebuild with `node scripts/build-course-prep.cjs`, then `node scripts/reconcile-course-queue.cjs`
if card sources changed. The generator checks the image registration at every bend. The scale is
the ellipsoidal endpoint distance divided by the image endpoint separation. Keep the NAIP overview
at `today/sw/grounds.webp` and its three geographic anchors in `course-satellite.js` together.
The service worker installs that layer and the 36 detail photos. Google links use only the public
route. The illustrated guide uses straight-line distances from route points to green center.
`today/range-map.js` uses a straight carry radius and the inverse SVG transform for taps. Back,
center and front are taken along the approach through the mapped centroid. Estimated rear tees
are unrelated to the selected scorecard row. Never infer an actual tee marker or pin from the card.
Set ball and target coordinates stay in memory. In v340 `today/shot-planner.js` keeps an editable
sequence keyed by course, tee and hole in the Today frame. Plan shots uses the same photo scale,
rotates the course upright and maps screen taps through the inverse camera before measuring. The
shot strip shows distances to the chosen targets. Full carries are compared independently. A reload
clears the sequence. No data from this view goes into scores or Google links. Sterling Farms and card-only courses keep their
existing renderers.

North keeps the confirmed par-5 opening and the GolfPass stroke indexes. GreenChip's I–V yardage
rows have the opposite nine first, so swap nines to preserve physical hole IDs. South uses its
published order, still awaiting field confirmation. FSGA confirms men's full-round ratings and
slopes. Keep the existing tee and score keys. The older saved entry
"Shadow Wood Country Club" stays: which course it recorded is unresolved, and the Preserve is
a separate site. `tests/course-expansion-6.cjs` covers the cards, the trace provenance, the yardage
agreement and the Play photos; `tests/course-expansion-6-browser.cjs` drives prep, the live hole and
Play at 320 and 390. **v329:** South has a standing plan
(`briefing-shadowwood-south-standing-20261226`) made from the card and the same photos, not from a
round. Keep it that way until Jack reports a round there: hazards by side and by yards from White, no
club named, no slope or green contour, and a rewrite, as a new feed entry, once he says what he saw.
North has no plan. Play's Round prep row calls `window.todayPrep(course)`, which matches the course
name exactly so North never opens South's plan.

**Adding courses:** author a `data/course-prep/<id>.json` pack and its corresponding
`<id>-osm.json` source subset, then add its slug to `catalog.json`. Run
`node scripts/build-course-prep.cjs`; CI runs `--check` to reject stale generated data.
The generator validates unique IDs/names/storage keys, 9/18-hole packs or a 27-hole
facility with explicit physical nines and ordered 9/18-hole live routings,
ordered hole numbers, tee totals, pars, stroke indexes, coordinates inside course bounds,
and original OSM ways/par/ref matches. Metedeconk's club-linked SkyFox tour supplies
all 27 illustrations, pars and four tee yardage rows; their 18-hole combinations
reconcile to the tour's published Founders/Pines/Tournament totals. Stroke indexes
and ratings for mixed nines are not inferred. First/second-nine OSM routes retain
original coordinates; the third nine has official images but no checked route.
Missing-route holes have an empty path and `mapReady:false`, and must never reach
GPS, distance or Google drawing code. Live setup exposes explicit nine order when
Metedeconk is selected. Store `routingId`/`routingLabel` in the draft and round, keep
physical hole numbers in the hole array, and preserve play order. Historical layouts
only prefill a new routed round if its routing ID matches. No existing rounds are
renumbered or migrated. Course-note/club joins continue to use physical hole IDs.
A source route can be held with `mapReady:false` plus `mapNote`. Retain the source
coordinates for the audit, omit it from map overview and live-map buttons, and show
Map under review in prep with no GPS, pins or mapped yardages. Wianno hole 2 is enabled after player confirmation on October 8, 2026:
its endpoint already lies in polygon 989266485 south of West Bay Road, which OSM
incorrectly tags as a tee. `featureCorrections` records the confirmed tee-to-green
classification correction; the generator validates the source tag and provenance,
then changes only the generated feature kind. Preserve all original coordinates.
Sterling hole 3 initially appeared to lack a green because the first query rectangle
cut it off; the final source query includes the whole course. Source import completeness
and endpoint checks are separate from preserving the raw coordinate values.
Current additional packs use one published Blue tee card each: Wianno 6,086 yards
(18Birdies, consistent with the existing standing plan/card) and Sterling Farms 6,158
(Grassy). Their UI and source notes explicitly label third-party transcription and
leave unverified ratings/slope unset. They are not claimed to be freshly verified club
cards. The official Sterling tour supplies images, not those tee yardages. Further
tee sets require individually sourced rows, not geometry-derived scorecard yardages.
`publishedCard()` uses the catalog only below existing feed corrections and base cards;
Jack’s actual historical layouts still win in live setup. No existing round is rewritten.
An onboarded course without a standing briefing can still expose saved calls/notes via
an ephemeral empty briefing with its canonical name. Exact declared aliases enable live
map matching; never fuzzy-match one layout to another. Guide images are loaded from the
club’s host with the existing full-decode/retry path, never copied into the repository.
**Course downloads (v221):** Do not add course geometry or source subsets to the shell
service-worker assets. The generator emits a small `course-prep-data.js` directory,
`data/course-prep/packs/<id>.json`, and `data/course-prep/coverage.json`. The directory
retains scorecards/aliases/routings for synchronous live setup and search; paths and
feature polygons load only when a course is opened. SHA-256 versions are generated
from the exact pack bytes. Schema version 1, stable course/storage keys and explicit
`<course-id>:<physical-hole-number>` IDs protect joins; never renumber physical holes
or repurpose IDs. Existing saved keys and physical numbers remain unchanged.

`course-packs.js` owns Cache Storage `caddiehq-course-packs-v1`, separate from the
versioned shell cache and `caddiehq_v1` golf data. Download preferences use only
`caddiehq_course_downloads_v1`. Pound Ridge, Wianno, Sterling Farms and Metedeconk
are default favorites; explicit user overrides persist. Startup/reconnection fetches
favorite packs sequentially without hydrating their geometry into startup memory.
Other courses load on demand. Keep all favorites plus the five most recent nonfavorites
up to 30 MiB; trim only disposable packs, never local golf state. Explicit Download
for offline pins a course. Explicit removal unpins it and removes only its cached pack.
A currently open course may remain in memory until reload.

Validate successful HTTP, SHA-256, schema, course/storage identity, physical holes
and route shape before a single cache.put replaces a previous pack. Failed updates
fall back to the verified previous copy; a cache quota failure still permits online
use but must not report available offline. Concurrent requests share one download.
Downloaded updates do not change an already displayed route mid-round; reload uses
the new copy. Availability reads the actual cache, including after returning to the
app; stored preference alone is never evidence that the browser retained a pack.
Async prep/dialog loading must be guarded against navigation and closed popups.
Missing downloads replace only the map surface; scorecards, club choices and saved
notes remain available and editable from directory metadata while offline.

The service worker preserves the pack cache across shell upgrades and bypasses pack
requests so it cannot cache unverified responses or duplicate evicted packs. Never
clear caches belonging to another application on the same origin. Offline guides
prefer Caddie HQ geometry where available; Google imagery and official external art
are not downloaded. Metedeconk 19–27 still lack mapped guides/simple maps offline.
Browser eviction can remove offline downloads; the UI checks status and offers retry.

For a batch, author several source packs, run the generator once, and inspect the
coverage report for missing maps and explained exceptions. Commit the directory,
packs and report together. Do not expand the default favorites set when onboarding
new courses. Run `tests/course-packs.cjs` for failed updates, quota/eviction, favorites,
LRU and golf-state isolation; `tests/course-packs-browser.cjs` covers lazy geometry,
real offline reload, mobile layouts, live maps, missing packs/retry and retained notes.

`tests/course-prep.cjs` checks scorecard arithmetic, source geometry, geometry math,
feed idempotence and preservation of golf state and personal calls. The real-browser
`tests/course-guides-browser.cjs` checks source-based art at 320/390/1440 widths,
all 27 Metedeconk images, every ordered nine combination, physical-hole live popups,
offline artwork and unchanged records. External club images use fixtures in automated
checks; fixture checks do not certify the club CDN.
`tests/course-prep-browser.cjs` exercises 320/390/1440 layouts, editing, persistence,
range-source isolation, backup round trips and offline use. **It and three suites built on
it — `course-prep-layout-browser`, `course-packs-browser`, `course-guides-browser` — stop at
their opening step on v246, checked October 9 2026 before the v247 change:** `prep()` still
clicks the Simple map toolbar button v240 removed, and the others still expect the
pre-v244 guide-first entry. They were not repaired in v247 or v248, so none of them currently
certifies anything (v248 restores guide-first entry, which may un-break the second cause but
was not checked; the removed Simple map button still breaks `prep()`);
`course-prep-nearby-browser` and `course-prep-flyover-browser` pass on v248 — the flyover
suite now taps the Interactive map tab first, and accepts 1 ms reduced-motion cuts.
Repair the shared helpers before trusting a pass from any of the four. Google adapter checks use
a mock API. Jack confirmed real Satellite and 3D imagery on his iPhone after enabling
Maps JavaScript API (October 8); automated tests do not certify live Google imagery.
Browser checks cover all 18 Pound Ridge guide links, real modal focus/close behavior, image errors,
round-state preservation, carry comparisons, overlay toggles and camera reuse. They also
verify on-map yardages, actual browser Geolocation with simulated on-course positions,
denied/unavailable/timeout GPS, off-course and inaccurate/stale fixes, cancellation,
background/navigation cleanup and absence of GPS writes to player state. Google
rendering itself still uses a mock; these tests cannot verify Jack’s physical GPS or iPhone imagery.
Multi-course checks cover 320/390/1440 selectors, independent notes/targets/calls,
course-specific pins and camera bearings, GPS cancellation and late-callback rejection,
live popups/Google retry restoring the correct course, Explorer destinations, backup
contents and offline switching. Image fixtures exercise layout/lifecycle; they do not
certify a remote club CDN’s uptime.


<!-- original lines 2288-2382 -->
### Nearest first (Aug 21 2026)

Jack asked for the standing course plans to be ordered nearest to furthest, off the
location the app already asks for. Three pieces:

- **`S.here`** — his last position fix, `{lat, lon, ts}`, rounded to three decimals.
  `fetchWeather()` used to ask the phone for a position and throw it away; it now stores it
  with `setHere()` and, since Sep 8 2026, **reads it back rather than asking again** — see
  *Never ask for a position on your own initiative* below. `fetchHere()` asks for one on its
  own (the *Sort by distance* button) without pulling the weather down. **The sort is
  arithmetic on the phone** — nothing about where he is is sent anywhere for it, and that is
  worth keeping true.
- **`geo` feed entries** — a coordinate is a researched fact about the world, so it
  arrives the way a scorecard does and carries `place`, `src` and **`prec`**. `prec` is
  `exact` when it is the club's own coordinate and `town` when it is the town centre
  standing in for one; anything other than `exact` renders with a **`≈`**, because a
  placement is not a measurement.
- **`byDistance()` / `courseMiles()`** — great-circle miles, nulls last and stable, so a
  course with no coordinate on file **keeps its place at the bottom rather than
  disappearing**. `coursePlans().standing` is sorted, which means the live logger's course
  picker inherits the same order for free.

Two things the UI must keep saying: that the list is sorted and from when (`standingNote()`
prints the date of the fix), and that these are **straight-line miles, not drive time** —
an hour up the Merritt and an hour to the Cape are not the same hour. With no fix at all
the list renders in its original order with a button, never silently re-sorted.

**Every course on his list has a fix on file (Aug 21 2026)** — measured Sep 12 2026 in a
browser rather than counted from the feed: **50 courses, 50 fixes, none missing**, 15 of them
on the club's own coordinate and 35 on the town centre standing in for it. Note a `geo` is not
one-per-course: `courseMatches()` keys it on the name before the em dash, so the single
Fairchild Wheeler fix covers **both** its eighteens. Add a course and add its `geo` in the same
push: a course with no location is not broken, but it can only ever sit at
the bottom of a distance sort, and the sort is the reason the coordinates exist.

### Never ask for a position on your own initiative (Sep 8 2026)

Jack: *"I have to click allow for this all the time. Any way we can make it so once I click
it once it saves to memory."* The honest answer is that **the page cannot make a grant
stick** — whether "Allow" is remembered is iOS's decision, and for a home-screen web app it
frequently is not. What a page controls is the other half, and it is the whole of the fix:

> **The number of permission prompts IS the number of `getCurrentPosition()` calls.**

`fetchWeather()` was making one on **every open**. The weather went stale after thirty
minutes, the boot refresh fired, and it went straight back to the OS for a fix that was
already sitting in `S.here` on disk. Ten opens produced eleven prompts; the same ten now
produce one, and that one is the tap he made.

The rules that keep it there:

- **`askHere()` is the ONLY place in the app that talks to `navigator.geolocation`.** One
  call site is what makes "why is it prompting?" answerable by reading rather than guessing.
  `fetchHere()` and `fetchWeather()` both go through it.
- **Cache first, always.** `fetchWeather()` pulls the forecast at `S.here` and involves no
  permission at all. A coordinate rounded to 100m does not go off overnight.
- **Only a deliberate tap may reach the OS**, and there are three: the empty weather card on
  a device that has never given a fix up, `moved?` on that card, and the distance sorts. A
  boot, a re-render or a plain refresh must never ask. `if(!manual) return` is the guard.
- **Say when the reading is not from here.** The trade for not asking is that the weather
  follows his last fix rather than him. Invisible and harmless while the fix is today's, so
  the card says nothing; the moment it is older it names the day the fix was taken, with
  `moved?` beside it. `hereOld()` is the predicate.
- **That caption is a two-line budget, not a paragraph.** Naming the fix's day AND keeping
  "tap to refresh" ran `.wxc` to three lines on a 13 mini and put the numbers block 2px past
  the tab bar. The slot SWAPS — once the fix is stale, re-reading the weather at yesterday's
  spot is not the useful tap anyway. Measured on real viewports, not invented ones: see
  below.

### The rankings sort three ways (Aug 21 2026)

Jack asked for Courses to sort by rating, PR and distance. `COURSE_SORTS` / `sortCourses()` /
`courseSortNote()` do it, with the picked sort kept in `S.settings.courseSort`. Rating is the
default and what an empty setting falls back to.

The rules that make it safe to add a fourth:

- **Nulls go last, never to zero.** A course he hasn't rated is not a course he rated 0, and
  one with no score on file is not one he shot nothing at. `sortCourses()` puts every null at
  the bottom whichever key is picked, so a sort is only ever a re-ordering — nothing drops
  off the page for want of a value.
- **PR sorts on `coursePR()`, not on the typed field** (Sep 8 2026). A round he logged that
  beat his old PR is a fact the app can see, and a list sorting by the stale number while
  the row beside it printed the new one would be the worst of both. See *A round has to
  reach the handicap*.
- **Direction is per key**: rating counts DOWN from the best, a PR and a distance both count
  UP from the lowest.
- **`courseSortNote()` says which order the list is in**, and how many are sitting at the
  bottom for want of a value — the same rule `standingNote()` follows in Round Prep, and for
  the same reason: a list that silently re-ordered itself is worse than one that never did.
- **Distance degrades rather than failing.** With no `S.here` the list renders in its RATING
  order and the note says so, with a button that asks for a fix; picking *Nearest* with no fix
  calls `fetchHere(true)` there and then, so the chip is the request. Deny it and nothing
  moves.


<!-- original lines 2446-2518 -->
### Two rows, one course (Aug 21 2026)

`course-add` only dedupes on an **exact** name match, so a batch import is how the list grows
a second row for a course he had already typed himself — caught the day his round history
landed, where he had *Mammoth Dunes* and the import added *Sand Valley Golf Resort — Mammoth
Dunes* beside it. So when you push courses in bulk:

- **His spelling wins where he already has the row.** There is no `course-update`, so a
  `course-add` for a course he already has under another name cannot patch it — it can only
  duplicate it. Remove the import's row and put the `geo` on HIS name instead.
- **`courseDupes()`** flags the pairs on the Courses page and does nothing else. It never
  merges and never deletes: the rating, PR and notes on those rows are his, and picking
  between two of his rows is not a heuristic's job. Two courses at one facility are written
  `Facility — Course` and are never flagged against each other.

### Two eighteens, one facility (Sep 12 2026)

`Facility — Course` had never actually been exercised until Fairchild Wheeler, which is 36
holes as **Black** and **Red**. Writing a standing plan for each exposed that
`courseMatches()` strips an em-dash suffix on **BOTH** sides, so every plan at a facility
matches every round at it. That tolerance is correct for an **event** suffix — "Beekman Golf
Course — Scramble" is a plan for a round logged as plain "Beekman Golf Course" — and wrong
for two different golf courses.

**So wherever a match picks ONE THING TO SHOW HIM, an exact name wins outright and the
tolerant set is only the fallback.** `preferExact(list, name, of)` in `app.js` is that rule
in one place; it narrows and never widens, so with no exact hit every caller behaves exactly
as it did before. Three callers, and each was really broken:

- **`liveBriefing()`** — the serious one. With both plans matching, the winner was
  `all.find(b => !b.date)`, i.e. **whichever applied first**. Driven in a browser on the
  pre-fix build: a round started on the Red was served the **Black's** plan on all eighteen
  hole screens. A wrong tee call that looks exactly like a researched one is the whole
  failure this file's research rules exist to prevent, and here the app produced it by itself.
- **`planHeld()`** — grades a card through `liveBriefing()`, so it would have marked a round
  against the other course's plan.
- **`courseShape()`** — a round on the Black fed the Red plan's own history block.

**`priorLayout()`, `priorTee()` and `holeRecord()` were already safe**, because they key on
the exact lowercased name rather than through `courseMatches()`. Worth knowing before
"fixing" them.

**The claim that did NOT survive checking, and it is the reason to drive these rather than
reason about them:** the course picker looked like it should collapse the two into one row,
and the first draft of the release note said so. Measured before and after, it lists both
correctly on either build — `livePicks()` gets the second row from its every-other-course
group. `planPlayName()` was hardened the same way regardless, because resolving a plan to
another course's name is wrong whether or not a symptom is visible today. **State the
symptom you reproduced, not the one the code reads like it should have.**

### Writing briefings (they render in layers — write for that)

`briefing()` renders a plan as four layers, so depth is opt-in rather than a wall of text:

1. `focus` — the whole plan in a sentence or two. Always visible.
2. `rules[]` — the "If you read nothing else" chips. **Renders with or without `steps`**, so
   every plan should carry them.
3. `steps[]` — the numbered routine, if the plan has one.
4. `sections[]` — a collapsed accordion. Each shows its title plus one summary line and
   opens on tap; there's an Expand-all control.

**Give every section a `k`** — one plain sentence saying what that section *concludes*, not
what it's about ("Don't manufacture lean with your hands" beats "Two mechanisms sit under
this"). Without `k` the app falls back to the section's opening sentence, which is why old
briefings still read fine, but an authored `k` is much better. Bodies may use blank lines
for paragraph breaks — `prose()` honours them (a single `\n` does nothing).

Keep `h2`s few: the jump bar at the top of every view is built from them. One row,
swipe sideways — do not wrap it onto two lines.

- **Round-prep briefing**: append a `briefing` entry (dated = one round; undated =
  standing plan, singleton per course/title).


