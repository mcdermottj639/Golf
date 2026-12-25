# Caddie HQ: Play Links and Classic Links

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (5057027) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you touch either golf game. Search first (`grep -n "word" docs/claude/links.md`), then read those lines.

<!-- original lines 4523-4882 -->
## Caddie HQ Links — Play Links (v308, December 16 2026)

**Phone and Book controls (v313 draft).** In Play Links v4, Flyover places distance labels around the Back button using its measured bounds. Keep the existing shot path and yardages. `tests/links-live-browser.cjs` checks the bunker label at Granite Links 27 at 390 × 844 and 320 × 620. The plan and hole map changes apply only inside Lab → Classic Links.

**Default entry.** Today → Play Links, Overview → Play Links, Today → Tools → Play Links, Round prep, search and the one-time `?links` shortcut all open the full-width game. Book is opt-in. The top-left arrow returns to Caddie HQ. Today returns to Today. Lab → Classic Links retains the existing daily game, historical records and shareable cards. The old Slingshot selection is retired. Legacy players default to Trace if necessary. The open stripe proposal for the Classic renderer is separate.

**Boundaries.** Load links-game.js before app.js so the very first Overview and history restoration can launch it. The same-origin document links-v4/index.html runs in a modal, with outer safe insets. It accepts course directory entries and the existing course-pack loader plus a copy of carry rows. The game uses stock playing carry by default and can switch to measured carry. Generic examples fill a missing bag. Game edits, saved lines, putting sessions and tournament records are stored only under chqlinks:v4:*. No Caddie HQ round, bag row, course plan, handicap or Classic score is written. Dismount the document when leaving. Avoid remounting on background feeds. An unavailable initial map tries saved maps, then offers retry, Classic or return.

**Courses.** Filter unmapped holes while retaining physical numbers and matching the original tee positions. The current directory includes 477 playable holes at 26 courses. Three scorecard-only courses have no playable geometry. Tournament nines need the entire named nine. Preserve the existing verified downloads and cache policy, and never embed or precache an extra copy of a pack. Scenery, elevation, green contours, weather and shot outcomes are simulations. Keep OpenStreetMap attribution. Aiming, flyover and overlay share a camera model. Planning and replay consume no shots. Four swing inputs, three putting styles, a nine-putt ladder, 100 samples per club, notebook and tournament play are accessed from the game.

**Verification.** Keep all runtime assets in sw.js and tests/live-shell.cjs. Run tests/links-live-{courses,bag,career,browser}.cjs, tests/links-exit-browser.cjs and tests/links-practice.cjs. Browser suites use isolated storage. Physical iOS audio and GPU performance require hardware verification.

### Classic Links (original game, v277 onward)

**What it is.** A perspective golf game played on the app's mapped courses with Jack's own
bag. Full shots use a behind-ball 3D view and a following camera; putting and the optional hole map remain 2D. Entry: Play Links → Lab → Classic Links. The view is `links` (parent `rounds`); it uses the compact `cpfocus` masthead like Course
Prep, and while a round is on screen `body.lk-ingame` hides the masthead and bottom nav so the hole
canvas and the control dock fit one phone screen (Quit inside the game restores them).

**Sizing (v253, from Jack's first phone screenshot).** `.lk-game` is a flex column whose height is
`100dvh − var(--lk-top) − env(safe-area-inset-bottom) − 10px` (fallback `--lk-vh` from
`visualViewport.height`); `fit()` only measures the section's top. The stage is `flex:1` and the dock
is `flex:0 0 auto`, so the canvas takes whatever the controls leave. v252 used `innerHeight` with no
safe-area allowance and put `overflow:hidden` on the body, so on an iPhone the Strike button sat under
the home indicator and could not be scrolled to — never lock page scroll in-game; the canvas already
has `touch-action:none`. **The wider bug was `margin:0 auto` on a flex-column child**: it cancels
stretch, so `.lk-game` and the menu `.wrap` laid out at max-content (520 px) and were clipped on a
390 px phone — the hole was centred on a canvas the player could only see three quarters of. Both carry
`width:100%` now. The menu leads with the picked course, Front 9 / Back 9 / 18 and **Tee off**, with a
compact two-column course grid underneath (14 full-width cards had pushed Tee off ~800 px down).

**Module contract.** `links-game.js` exposes `window.CaddieLinks = {render, mount(node, bridge),
unmount, debug}`. `render()` returns the markup; `render('links')` in app.js then calls
`mount(document.getElementById('lk-root'), { state:()=>S, clubCanon, toast, onExit })`. Every other view
calls `unmount()`, which cancels the animation frame, timers, listeners and the body class. The
module never reads or writes golf state: it only READS `S.carries` through the bridge and writes its
own `localStorage` keys `chqlinks:mode|course|len|boost|best|cam|hand|records`. Those keys are deliberately outside
golf backups (game preferences, not golf data).

**Courses.** The menu lists `window.CADDIE_PREP_COURSES` (the generated directory). On Tee off the
game calls `CaddieCoursePacks.ensure(id)` — the same download/cache path as Course Prep — and
converts the pack once per session (`convertPack`): lat/lon → local yards on a tangent plane at the
course center, Ramer–Douglas–Peucker simplification (0.8 yd greens/bunkers/tees, 1.5 yd otherwise),
and a tee snap: each hole's first route point moves to the centroid of the mapped tee polygon whose
route length best matches the default-tee card yardage (within 35 yd and closer than the raw route).
Holes with `mapReady:false` or no path are skipped; Front 9 / Back 9 / 18 filter by hole number, so
Metedeconk 19–27 and Beekman's third nine are not playable until mapped. Where a pack has no green
or fairway polygon the game draws one (a 13-yd green at the pin; a fairway strip along the route) and
generates trees between holes; these are game art, never written back to packs.

**Bag.** `liveBag()` builds the club list from `S.carries`: id = `clubCanon(club)`, carry =
`meas.carry` when a TrackMan measurement is parked on the row, else the live `carry`; consistency =
`meas.cons` or a category default. Left/right tendency, side spread and roll come from a built-in
table of Jack's Map My Bag sessions (9/14 driver, 10/1 everything else) keyed by canon id, with
category defaults for clubs that table lacks (marked `~` in the menu's bag table). A menu slider adds
0–25% (default +10%) to every carry and roll because indoor Normalize-on readings run short of
outdoor stock numbers — a starting guess, not a measurement. Editing carries belongs in Bag, not here.

**Shot model.** Carry = club carry × lie factor (rough .92, bunker .80, trees .55) × shape/trajectory
factor; wind adds ±0.5%/1% per mph along the line (×0.5 low, ×1.4 high) and a crosswind drift.
Landing noise is Gaussian: long/short SD = consistency/2 × swing fraction × lie spread, lateral SD =
measured side spread, both scaled by contact quality (pured ×0.45, solid ×1, struck ×1.7) and by
over-swing. The club's average side bias is added every shot (the 4H starts right, the 50° left).
Roll = measured roll × swing fraction² × surface (fairway .85, green .5, rough .3) × shape (draw +15%,
fade −10%, low ×1.6, high ×0.5). Water = +1 and a drop behind the entry point; OB = stroke and
distance. Gimmes inside 2 ft are conceded and counted.

**Swing styles** (menu, remembered): *Slingshot* — tap the course to aim, pull the side grip down
and release. The rail fits 0–110% power inside the stage; slide more than 65 px sideways to cancel.
The aim stays fixed while loading power. Use the drawer for draw/fade and Low/Stock/High;
release jitter grades contact. Arrow keys adjust rail power and Enter/Space swings; Escape cancels.
*Trace* — draw the swing: down = backswing
(length = power), up through = path angle, finish x = face; face-to-path gives curve per ball-flight
laws; a short follow-through is a punch. *Shape dial* — set draw/fade, trajectory and Full/¾/½, then
Strike: a ring closes on the ball and the tap timing is contact (center/toe/heel). In all styles a
tap on the hole sets the target line and the camera turns to it.

**Putting.** Each hole's green has a seeded slope (overall tilt 0.4–1.8% plus a crown or bowl),
drawn as downhill chevrons in a zoomed green view. The ball rolls with stimp-style deceleration
(1.9 ft/s²), slope acceleration (g × 5/7 × grade) and lip-outs above ~4.6 ft/s. The player sets the
line by tapping and sees the predicted path at perfect pace (binary-searched to
finish 1.5 ft past); the side rail scales that speed, with 100% ideal pace. Start line gets ~0.2° noise.
The sage green palette and lighter, more widely spaced slope arrows keep the ball readable.
Playback now samples the unchanged simulated path over a distance-based 1–3.2 seconds (120 ms
with reduced motion). It never changes the final ball position, lip-out or score. During playback,
the readout shows feet/inches to the cup and the original putt length; Finish putt resolves it once.

**Camera and rendering (v261).** `links-scene.js` lazy-loads the local Three.js r186 ES module. It
renders the same local-yard polygons used by scoring, original simulated tree positions as instanced
alpha-cutout billboards, a ball, club, flag, projected landing ring and flight trail. Perspective camera
starts 18 yd behind / 11 yd above the tee ball (14 / 8 on other lies), then follows full shots. Tap aiming raycasts against the
planar ground; sky/distant rays retain the last valid aim. `chqlinks:cam` remembers Shot / Hole;
on the green the 2D putting view overrides it. The mini-map filters out fairways and greens assigned
to other holes. DPR is capped at 1.5, trees at 1,100 near the active route, and geometries are merged
by surface. Idle frames stop after the camera settles (water ripples hold them ~4 s longer — see *Water
ripples*). Context loss or module/texture load failure
falls back to the existing Canvas 2D renderer. Unmount disposes GPU resources and guards late imports.
The original Canvas static-layer cache and dynamic overlays remain the map/putting/fallback path.
Reduced motion skips chase movement and flight effects.
Camera easing uses elapsed time, not a fixed fraction per frame. Planar surfaces draw as an ordered
paint stack (wood, fairway, tee, water, bunker lip, sand, green, address mat) with depth tests/writes
disabled only for those overlays. The rough base still writes depth and objects keep normal depth
tests. Tiny height offsets alone allowed competing ground surfaces at shallow camera angles;
the stack removes that conflict without changing course geometry or scoring. Near clip is 0.5 yd.
This addresses Jack's recorded fairway flicker; native iPhone GPU reproduction/confirmation is pending.

**Sun-cast shadows (v273, PR #81; authored as v265, rebased as v267 then v273).** One `SUN` record in `links-scene.js`, derived from the existing
directional light (south-west, 49.7° up — a fixed afternoon), drives every ground shadow in the 3D view:
`dir` is the light's ground direction away from the sun, `stretch` = cot(elevation) is how far a point
at height 1 throws its shadow, `along` = 1/sin(elevation) is how much a round shape lengthens, and
`flat` is the quaternion that lays a unit plane on the ground pointing along `dir`. A tree's canopy
shadow is an ellipse thrown from the crown's centre (62% of the tree's height) by `hc × stretch`,
`0.88 × height` across and `along` times that lengthwise — v255–v264 parked a round blob beside every
trunk on the same side whatever the light. The flagstick throws a 0.12-yd strip `3 × stretch` long from
the pin. The ball's shadow sits under a resting ball and slides along `dir` by `height × stretch` in
flight, still shrinking with height but fading half as fast as v258 (`.65/(1+h/90)`) so it stays
readable at apex. Shadows are the same `shadowMat` radial texture as before (instanced for trees), so
the frame cost is unchanged: `debug().drawMs()` measured 4.24 → 2.46 ms at 390 and 2.31 → 1.36 ms at
320 in headless SwiftShader, the same 27–28 draw calls, which is noise either way. The 2D hole map and
putting view keep their stylised fixed-offset blobs; `scene.info()` now reports `sun`, `ballShadow`,
`ballPos` and `poleShadow` so a test can assert where a shadow went. Verified by
`tests/links-shadows-browser.cjs`: an isolated-renderer fixture reads WebGL pixels (ground under the thrown
shadow darker than the mirrored point and open fairway; the sun side of the trunk unshaded; flight offset
16.97 yd at 20 yd up along `dir`; the pole strip 1.5 × stretch from the pin), then the real app at
390×844 and 320×690 (14 courses, Wianno, 3D triangles, slingshot flight → aim, map paints, Night mode,
Quit and re-enter, golf state unchanged, zero errors). Nothing about a lie, bounce, score or pack changes,
so it is not behind a flag.

**Mown stripes (v312, branch links/20261204-mown-stripes).** Fairway and tee ground materials (the clones in `groundMaterials`) get an `onBeforeCompile` patch: after `#include <map_fragment>` the colour is multiplied by `mix(.9,1.08,smoothstep(-.18,.18,sin(dot(vMapUv,uStripeDir)*π/uStripeW)))`, i.e. alternating 6-yd bands (`stripe.w`). Ground UVs are the shape's local yard coordinates, so the band coordinate is in yards. `setHole` sets `uStripeDir` to the unit vector perpendicular to the first→last route point (so bands run tee to green); `info().stripe = {dir, width}`. Shading only: no polygon, lie, roll or score changes, so no flag; green, rough, sand and the 2D map are unchanged. The patch assumes three's fragment text contains `void main() {` and `#include <map_fragment>`; `tests/links-stripes-browser.cjs` catches a silent loss (pixel read: light band centres >6% brighter than dark ones on a synthetic fairway, no alternation along the hole; real app at 390×844 and 320×690). SwiftShader `drawMs()` main 1.09 / 1.12 ms vs 1.38 / 1.10 ms (noise). Real-device look unverified.

**Sunlit canopies (v294, PR #103, branch links/20261116-sunlit-canopies).** A tree crown is a camera-facing InstancedMesh card
(`leafMat`, a `MeshBasicMaterial` patched in `onBeforeCompile`), so it was one flat tint. The patch now passes the card's UV
to the fragment shader, which treats the card as a rough sphere: a normal `(q.x*.95, q.y*.8, .6)` from the UV, lit by
`uLeafSun`. That uniform is the same `sun` light that drives `SUN` and the ground shadows, rotated into camera space every
`render()` (`matrixWorldInverse` applied to the normalized light position), so the lit side of a crown always faces the
side the shadows fall away from. The lit side is warm and brighter (tone ×1.14), the far side cool and dim (×.56) and the
lower edge darkened (`ao` .6) where branches overlap. Vertex billboarding, card size, position and alpha cutout are untouched:
scenery only, so no lie, shot or score changes and it is not behind a flag. The two replacements assume three's shader text
contains `void main() {` and `#include <map_fragment>`; if a three upgrade changes either, the trees silently go flat again,
and `tests/links-canopies-browser.cjs` catches that (pixel read: sun side of a crown brighter and warmer than the far side by
a margin, `info().leafSun` a unit vector). Frame time, 390×844 / 320×690 SwiftShader `drawMs()`: main 1.26 / 1.16 ms, v294
1.00 / 1.17 ms (noise). Real-device look unverified. The 2D hole map is unchanged. The per-club dispersion item remains open:
Jack skipped PR #96 (bay dispersion), so do not resume it unless he asks.

**Water ripples (v277, PR #84, branch links/20261104-water-ripples).** The 3D water was a flat `MeshStandardMaterial`
teal (v252–v275). `waterMat` in `links-scene.js` is now one `ShaderMaterial` shared by every water polygon
(`groundMaterials.water` is the same object, not a clone, so one clock drives every pond): three sine wave
trains cross the surface in world yards (wavelengths ~11 / 5 / 2 yd), their analytic slope is the normal, and
the fragment mixes a deep and a shallow teal by wave height, a sky tint by Fresnel (so the surface turns pale
and bluer along a glancing look from the low tee camera), and a specular glint from the same `sun` light.
It includes three's fog, tone-mapping and colour-space chunks so it sits in the scene like the standard
materials; it keeps the paint-stack rules (depthTest/depthWrite off, renderOrder −60). **The clock only runs
when asked**: `render({ripple})` adds the frame's own `dt` to `waterTime` while `ripple` is true, so waking
never jumps the pattern, and `info()` reports `water` (mapped water near this hole, set in `setHole`) and
`waterTime`. On the game side `RIPPLE_MS` (4 s): any motion in `tick()` (camera, flight, fx, meter) sets
`rippleUntil = ts + RIPPLE_MS`; a `draw()` from outside the loop (a tap, a pull, a club change) calls
`wakeWater()`, which does the same and kicks the loop; and `tick()` stays busy on ripples alone only until
`rippleUntil`, so the idle-frame stop still holds — the water rests ~4 s after the last thing moved. Reduced
motion never ripples (clock stays 0). `debug().water` is `{has, rippling, msLeft, loop}`. Scenery only: a
water lie is the mapped polygon's call, and no shot, roll, penalty or score changes, so it is not behind a
flag. The 2D hole map and putting view keep their static stripe highlight. Verified by
`tests/links-water-browser.cjs`: an isolated-renderer fixture with a pond 48–72 yd out (the clock advances by
the frames' elapsed time while rippling and holds at rest; the surface pixels change while rippling and are
identical between two resting frames; a dry hole reports no water), then the real app at 390×844 and 320×690
on Wianno front 9 (hole 1 has mapped water in range: ripples alive right after the intro camera, asleep with
the loop stopped after the window, alive through a slingshot flight, asleep again; map paints; Night; Quit and
re-enter; golf state unchanged; zero errors) and a reduced-motion context (water present, still, clock 0).
Frame time is in the PR; the shader covers a few small polygons, so no measurable change was expected.

**Partial-swing spread flag (v297, beta, off by default).** Shot spread already scaled linearly with `frac` (shot carry ÷ the club's full carry), so a ½ swing scattered half as much as a full one. With `chqlinks:flags.tightPartial` on (menu checkbox *Tighter ¾ and ½ swings*, under the distance slider), `partialTight(frac)` in `links-game.js` uses `frac × (0.6 + 0.4 × frac)` for `frac < 1`: ¾ → 0.675 of full spread (10% tighter than before), ½ → 0.40 (20% tighter). It feeds `forecast()`'s `sc`/`sl`, so the landing oval and the Gaussian landing noise agree. Full swings (`frac ≥ 1`), putting, roll, contact grading and the flag-off path are untouched. The flag lives in `chqlinks:flags` (outside golf backups) and is read through `flagOn()`, so any later scoring-affecting option should use the same key. The numbers are a game-feel guess, not measured dispersion; per-club measured partial-swing spread from bay sessions remains the open item.

**Landing inspection.** Landing spot moves to an elevated close-up centered on the current
predicted carry point. Its anchor and heading stay fixed during tap/drag aiming; it never moves
the ball or takes a stroke. Back to tee/ball returns to the address view with aim/club/shape intact.
Landing inspection hides swing input, works in all three styles and the map fallback, and resets
on a new hole, replay or full-hole map selection. It is transient, not persisted with camera preference.
The close-up uses existing game geometry, not a new Google map or surveyed terrain.

**Classic phone controls (v313).** The header contains the Caddie HQ exit, current hole and scorecard
toggle. Club and shape controls open in drawers. Trace and Shape dial are the current swing choices.
The putting rail sets power without changing aim. Switch side mirrors the rail, map and plan.
At widths up to 450 CSS pixels, stack Caddie plan below the hole map on the same edge. Side by
side, the plan could cover the ball and club even without any horizontal overflow. Check both hands
against the projected ball position with `node tests/links-classic-dial-browser.cjs`. When an open
scorecard shortens the stage, hide the map thumbnail first, then move Landing spot to the opposite
edge as needed. The test checks map taps with an open scorecard at 320×524, opens and closes the
hole plan and follows a touch swing from aim through flight to the next shot. The launcher's initial
Tempo icon uses the same `tempo` key as the swing selector. Browser console errors fail the test.
Native buttons/summary controls retain keyboard operation. Flight hides the dock and adds distance
so far plus Skip flight (Finish putt on the green); skipping resolves the existing shot exactly once. Caddie plan opens the existing
read-only standing-plan dialog. The stage, dock and safe areas share the visible viewport at 320/390 px.

**Shot rehearsal.** Try shot again snapshots round state before each swing, restores the same ball,
lie, wind, hole scores and round counters, cancels gimme/animation timers, and marks the entire round
as practice. Practice completion never writes best scores; daily challenges cannot retry. The next
hole clears the retry snapshot. No golf records are read for writes or restored by this feature.

**Course records and the shareable scorecard (v264, PR #80).** `finish()` now does three things it
did not: it appends the round to `chqlinks:records[course:len]` (`{d, tp, tot, par, holes, fir, gir,
putts, longest, daily}`, newest first, capped at `RECORD_MAX` 20), renders a record line on the
round-complete screen (first round here · practice not added · or `N rounds · best · average · previous
up to five`), and draws a **scorecard PNG** with `scorecardCanvas()` — 1080 px wide, 1350 tall for 18
holes and 1190 for nine, fixed palette (`CARD`) because the picture leaves the app and cannot lean on
Night-mode tokens: pine header with course, place, tees and the local date (`localDay()`, never
`toISOString()`), score to par, one Hole/Par/Score block per nine with birdie circles (double for
eagle), bogey squares (double for double) and a gold disc for an ace, four stat tiles, a legend and a
footer saying it is a simulated game, so the image cannot pass for a real-course card. The preview
`<img>` is a data URL (long-press saves it on iPhone); **Share scorecard** uses `navigator.share` with
the PNG `File` where `canShare` allows it (an `AbortError` counts as handled), otherwise it clicks the
hidden **Save image** `<a download>` whose blob URL is revoked on the next card and on unmount.
Practice rounds reach neither best scores nor records — the rule best already followed. The course
picker reads `Best of N` once `records[id:18]` holds more than one round, else `Best 18`; 9-hole records
never touch that label. Same commit fixed a startup bug: `pick` was validated against `COURSES`, the
in-memory geometry cache that is always empty at boot, so the remembered course was silently reset to
the first in the directory on every re-entry; it is checked against the directory now. `debug()` gained
`records` and `card {w, h, save, href}`. Verified by `tests/links-scorecard-browser.cjs` (390×844 and
320×690: 14 courses, 3D triangles, one rail stroke, map canvas painted, both card sizes with pixel
colours, the download fallback, records 1→2 with a practice round skipped, the Best of N label, the
remembered course, Night mode, unchanged golf state, zero errors) and `tests/links-practice.cjs`, which
runs the real `finish()` in a VM and now asserts records as well as best. Two older suites fail on
main a14c2c1 before this change and were left alone: `links-power-browser` waits for a `2i` club chip
that left the bag in v262, and `links-recap-browser` reads a putt `anim` that has already finished.

**Hole recap (v261).** Every hole-out opens a persistent, focusable recap in the stage, with hole/par,
score name, strokes, round-to-par, putts, fairway, GIR, penalties and the actual shot log. On short
phones the recap scrolls while Next hole/See your card and Try shot again stay in the dock. It does
not fade with the shot banner. Only the in-memory round gets `h.shots`, `h.penalties`, `h.fairway`
and `h.recap`; no new storage keys or golf-record writes. Retry restores the log/counters as well as
the ball and makes the round practice-only. Direct hole-outs within par minus two now count GIR;
stroke totals and the existing gimme/penalty rules are unchanged. A special callout comes from the
last actual shot: ace, bunker hole-out, chip-in within 50 yd, other hole-out, or holed putt at least
15 ft. A gimme gets a Tap-in row and never a special-shot claim. Old result banners are cleared
on the next swing and new hole.

**Distance audit (v258).** Pound Ridge hole 1's source route endpoints measure 399.3854 yd; Granite
card yardage is 380 and the pack contains zero tee polygons. There is insufficient geometry to locate
the exact Granite tee. Keep the source route unchanged; label the header as card distance and explain
mapped endpoint uncertainty in Map distances. Predicted landing is labeled Carry, pin is separately
marked, and the readout gives carry short/long along the aim line plus expected lateral drift.
Distances during the pull update with power. Do not rescale routes to force agreement with a card.

**Visual polish (v258).** Separate metal iron/wedge blades with grooves versus wood heads, grip and
power-linked club animation. Bunker lips have decorative relief within/at polygon borders, while
scoring polygons stay unchanged. Pin badge and red flag improve visibility. The 3D ball shadow
shrinks/fades with altitude using its own material, without affecting tree shadows (the PR #81 shadow change keeps the
shrink, halves the fade and moves it with the sun — see *Sun-cast shadows*). Bunker lip depth
is illustrative, not a surveyed measurement; ground remains planar.

**Accuracy.** Geometry coverage varies. Pound Ridge's current pack contains routes but only two
fairways, one green, five bunkers and three water features. Missing surfaces are the existing game's
approximations. Tree silhouettes, tee address mat, sky and breaks are simulated. Ground stays planar:
no surveyed elevations or real green breaks are available. The menu explicitly distinguishes these
from mapped routes/hazards. Do not describe this as a surveyed digital twin or photo-exact course.
The renderer never changes pack files, collision/lie geometry, carry/dispersion, penalties or scores.

**Google source boundary (checked October 23 2026).** The separate Course Prep Google viewer is
not an export license for Links. Google Maps Platform Terms §3.2.3 restrict extracting content,
creating derived content, and terrain models from Elevation API values:
https://cloud.google.com/maps-platform/terms . Elevation responses also have variable/interpolated
resolution: https://developers.google.com/maps/documentation/elevation/requests-elevation .
Do not trace Google imagery into the offline game packs or treat imagery as proof of today's tees,
pins or real green breaks. Use official club evidence and appropriately licensed reusable geography
for persisted course facts; label coverage gaps. No Google content was imported for v259.

**Ball flight trail (v255, PR #79).** During a full shot `stepAnim()` appends `{p, hy, worldHeight}` to
`anim.trail` every frame (capped at `TRAIL_MAX` 110) — the ground position and the ball's height in
map-derived yards (`A.h / view.s`); v257 also stores the unscaled physical arc in `worldHeight` for 3D, so a camera that re-frames after landing redraws the arc at the right
height instead of in stale pixels. `drawTrail()` strokes the ground track as one soft dark line and the
arc as per-segment white strokes whose alpha and width grow toward the head, so the tail fades. When
the ball lands, `A.landedAt` is stamped and `drawPuff()` spreads a ring there over `FX_MS` (1.5 s):
sand-coloured with grains in a bunker, a double splash ring in water, plain elsewhere. `finishShot()`
hands the trail and landing to the module variable `fx`, which `tick()` keeps animating (busy) until
it expires, then nulls; `startHole()`, Quit and `unmount()` clear it. The in-flight shadow shrinks
and fades with height (`hf = 1/(1+h/45)`): radii are `3.4*(0.6+0.4*hf)` and
`2.2*(0.6+0.4*hf)`. Removed additive height terms during PR #79 review because they
made the shadow grow despite the shrink wording. At heights 0/45/90, horizontal radii
are 3.4/2.72/2.4933 pixels; opacity is 0.3/0.15/0.1. This complements the flight trail
as an altitude cue.
Reduced motion records no trail and no puff (the flight is 1 ms there anyway). Nothing in this touches
`swing()`, `finishShot()`'s outcomes, roll or scoring, so it is not behind a flag. `debug()` now also
reports `anim {kind, trail, landed}`, `fx {age, trail, lie}` and a `drawMs()` sampler (30 full
static+dynamic draws, mean ms) for frame-time comparisons.

**Tests.** `node --check links-game.js`. Browser checks used for v252 (Playwright, 400×860 and night
mode): Rounds/Overview entry, 14 courses listed, Wianno pack load, slingshot shot, quit/remount, no
console errors. v253 measured 320×568 · 375×667 · 390×844 · 430×932: Tee off above the fold on all
four, `.lk-game` spanning the view width, dock bottom inside the viewport, shape row 80 px, no errors
— but `env()` is 0 in Chromium, so the 34 px home-indicator margin is only proven by arithmetic until
Jack's phone confirms it. The v252 check at 400×860 missed the clipping because the game section is
`max-width:520px` and 400 px only clips 120 px of trees. The v257 browser suite exercises the new thumb pad and perspective aiming; keep tests around gesture changes.

**v260 tee view.** At Jack’s request, the tee camera rises from 8 to 11 world yards and moves back from 14 to 18, preserving the behind-ball viewpoint and ball framing. Other lies, landing inspection (55), flight camera, aiming and physics are unchanged.

**v260 HUD spacing.** Projected pin/carry labels use measured HUD rectangles to choose the nearest unobstructed placement, with an 8px gap from Landing spot, power rail, map, plan, wind/lie and distance/shot chips and from each other. Switching rail side immediately redraws labels. Extremely cramped stages hide an unplaceable label rather than cover a control; distances remain in the dock. No course geometry, physics, scoring or golf-record changes. `tests/links-hud-browser.cjs` covers 320/390/430px phones with a simulated safe-area inset, both rail sides, hole 10, landing aim, camera heights and return, and unchanged golf state. The 3D offline test reads the actual SW cache version instead of hard-coding v259.

**v261 validation.** `tests/links-terrain-browser.cjs` checks actual rendered pixels across 12 flight
camera positions/heights: fairway, green, sand and water remain distinct. It isolates the renderer
instead of replacing an active app's DOM (which left pending app callbacks targeting removed nodes).
`tests/links-recap-browser.cjs` drives deterministic shots through the real finish/recap UI at
320×568 reduced-motion and 390×844 animated, both with a simulated 67 px inset: chip-in, bunker,
ace, gimme, long putt, penalty, retry, next hole and final card. It checks stroke/putt/penalty totals,
unchanged putt endpoint, persistent recap/focus, reachable Next, log rollback, cleared banners and
unchanged golf records. Test-only fixtures are injected into served source, never a production API.
Keep the 3D, HUD, landing, power, practice and Pages verification checks around these changes.
Browser rendering is Chromium/SwiftShader, not a physical iPhone Safari certification.

**v259 validation.** `tests/links-landing-browser.cjs` passed five cases: 320×568 Slingshot,
390×844 touch/reduced-motion Slingshot with simulated top inset, Trace, Shape dial and no-WebGL
fallback. Checks include a reachable 44 px button, fixed camera during tap/drag aiming, retained
aim/club on return, no accidental stroke, full-hole-map reset, Back to ball after a shot, replay reset,
no page errors and unchanged golf records. The full 3D suite, power/exit suites, practice-score check
and complete Pages verification suite passed. The 3D harness now awaits dialog removal before
asserting restored focus, avoiding a close-event race. Native iPhone Safari feel remains unverified.

**v258 validation.** `tests/links-power-browser.cjs` passed 320×568, 390×844 with a simulated
59 px top inset, and 430×932: contained 110% grip travel, partial-power carry, aim preservation,
pointer cancellation, lateral cancellation, handedness, same-lie replay, keyboard swing, daily
replay exclusion, no page errors and unchanged golf records. `tests/links-practice.cjs` checks the
actual finish function excludes practice scores while saving eligible best rounds. The exit suite,
full 3D suite (touch, putting/next hole, Night/reduced motion, WebGL fallback/context loss and cold
offline) and complete Pages verification suite passed. Native iPhone Safari performance/gesture
feel is still unverified; simulated safe-area checks are not on-device tests.

**v257 validation.** `node tests/links-3d-browser.cjs` passed real WebGL at 320×568 and 390×844
(including a simulated 59 px top inset), perspective aim, club/shape selection, current-hole map toggle,
standing-plan dialog/focus, one-stroke flight/skip, keyboard controls and exit during flight. Touch
input, Night mode and reduced motion completed a scored hole through putting into hole 2. Wianno
also rendered; initial WebGL failure and context loss stayed playable in the map. Cold offline startup
loaded the renderer, vendor module and texture from the installed cache. Golf state was unchanged.
`tests/links-exit-browser.cjs` and the complete Pages data verification suite passed. Native iPhone
Safari GPU performance and safe-area rendering still require device confirmation; these are Chromium
browser checks, not a claim of an on-device Safari test.

**v256 validation.** `node tests/links-exit-browser.cjs` checks 320×568 and 390×844, plus a simulated 59 px top inset: visible 45 px exit target, no horizontal overflow, dock reachable, Home/nav restored, repeat mount/exit, unchanged golf state and no page errors. The complete Pages verification suite passed. Native iPhone blur still needs device confirmation; Chromium only validates the inset layout.

**v256 safe exit.** The in-game body supplies top safe-area padding because its normal masthead is hidden. A 44 px minimum Back to Caddie HQ button calls the app bridge to render Home; render unmounts Links and restores the masthead/navigation. Leaving discards the current game without changing golf records. Keep this exit visible when adjusting viewport sizing.

**Classic backlog.** Surveyed terrain elevations and fuller feature coverage are needed for faithful course
rehearsal. Graphics: 3D putting when it
can preserve readability (canopy lighting shipped as v294, shadows as v273, mown stripes built as v312). The current renderer already includes textured surfaces, decorative trees, sun-cast
shadows and rippling water. Game: per-club dispersion from every bay session instead of
the built-in table; green firmness and uphill/downhill carry.
Standing plans are now available from each hole.
Rules for that task: one improvement per run, feature-flag anything that changes scoring, never touch
packs or feeds, keep `node --check` green, bump BUILD/CACHE, add a RELEASES item and update this
section, and log the run in the handoff.
History: ball trail + landing puff — v255, PR #79, already merged; v256 exit/safe area also on main.
Shipped: course records + shareable scorecard image — v264, PR #80, merged to main as da3ab17 on October 26.
Shipped: sun-cast shadows for trees, flagstick and ball — PR #81 (branch links/20261028-sun-shadows), merged by
Jack on November 3 as v273 (main 7441a68). Authored as v265 on October 28; the course batch took v266 on main the
same day, so the branch was rebased and renumbered v267 on October 30 — and v267–v272 then landed on main, so
the November 2 run rebased it again onto e2449cf and renumbered it v273 (BUILD = CACHE = next integer after
main). The rule stands for every links/ PR: if main moves before the merge, rebase and renumber the same way.
Shipped: water ripples in the 3D view — PR #84, branch links/20261104-water-ripples, awaiting Jack's merge.
Authored as v276 on November 4 (main 2733fe9); the fourth course batch took v276 on main the same morning, so
the midday run rebased it onto 52b7144 and renumbered it v277.
Shipped: sunlit canopies — PR #103, merged as v294 (main 2cb6c44).
Shipped: tighter ¾ and ½ swings (beta flag `tightPartial`) — PR #106, merged as v297 (main 294d3e3). See *Partial-swing spread flag* above.
Built, awaiting Jack's 'merge' reply: mown fairway stripes — branch links/20261204-mown-stripes, authored December 4 as v299, renumbered v312 on main 1dd4d6c; PR number in os/links. See *Mown stripes* above.


