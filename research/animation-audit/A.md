# Batch A ledger (20 units)

Sheets: `notes/anim-audit/sheets/A/`. Plain `--all` sheets (seed 1) for every unit; `-close-burst-a/-b` files are `--close --burst` runs of the unit named.
Scale: stage top 51 u. Chicken 7.34 u long, California Quail 6.05, American Crow 7.34, Glaucous-winged Gull 8.15, Mallard 8.05, House Finch 5.24, Pine Siskin 5.06, House Sparrow 5.33, Black-headed Grosbeak 5.74.
Flock units: the sheet trace follows only the first bird, so I also ran the same flocks headless with a scratch script (same seeds' mechanism, not the identical run) to get per-bird takeoff/landing times and spread; those numbers are quoted as "flock run" and are repeatable across seeds 1-3 unless a rate is given.
Where a flock behavior's cue is shared by several species (Chicken/crow/Mallard `flyTogether`) each cue was graded on its own species' run.

## Chicken · Fly off together · `Aves.flyTogether` (flyTogether)
Cue: One bird lifts off and the rest follow within a second or two, keeping together in the air and landing again as a group.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | One bird lifts off first | sequence | yes | ✅ | flock run: first bird airborne 0.3 s, the rest 0.4-0.9 s; sheet 0.4-1.0 s shows one bird up while the others still stand |
| 2 | The rest follow within a second or two | rhythm/timing | yes | ✅ | all 6 airborne by 0.9 s (stagger = 0.05-0.12 s x rank); seeds 2, 3: last takeoff 0.8 s, 0.8 s. Faster than "a second or two" but reads as following |
| 3 | Keeping together in the air | pose | yes | 🟡 | flock run seed 1: x spread 39 u (5 body lengths) at 0.1 s, still 42 u at 2.6 s: every bird flies the same course from where it stood, so the loose start line is carried through; no tightening. Sheet 2.0-3.0 s: one bird well behind the rest |
| 4 | Landing again as a group | sequence | yes | 🟡 | landing times 3.6, 3.8, 3.8, 5.0, 7.3, 7.4 s (seed 1); 3.6-5.8 s (seed 2); 3.4-4.8 s (seed 3). Chicken endurance 2.5 s: birds spent short of their spot come down early and walk the rest, so landing is spread over 1-4 s and 20-30 u |
Verdict: gaps (2)
Tags: flock-formation, flock-sync, timing
Fix: Where: `Aves.flyTogether` (Bird.ts:632) uses `flyOver(dest)` per bird with no shared pace, unlike `flyAsOne`/`formationFlight` (Bird.ts:485, 605). What: for a short-range flock like this one, fly each leg paced to a common arrival time (`flyAsOne` computes `speed` from the time left; reuse it with a single turn: `flyAsOne(1, () => dest, {x:0,y:0}, every)`), and clamp `dest` within one flight's range (`flight.endurance * cruiseSpeed`) so nobody lands short. Blast radius: every species on the default `flyTogether` (about 100); wanted, but loosens/tightens many flocks, so re-render a sample. Drawing: none. Effort M. Depends on: none.
Shares fix with: Mallard flyTogether, American Crow flyTogether (same method)
Sheets: Chicken-yard-flyTogether.png (+ .trace.json)

## Chicken · Fly to a new spot · `Aves.fly` (fly)
Cue: Watch the wingbeat rhythm and the line it draws through the air: steady rowing, flap-and-bound, flap-and-glide, or soaring. Flight style alone often names the family.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A characteristic wingbeat rhythm (which of rowing / bound / glide / soar is not said for this bird) | rhythm/timing | yes | ❓ | cue is the generic family-neutral text, so there is nothing to compare. Drawn: flapDuty 1, so wings beat the whole way (flap -0.99..0.87 every frame, 0.4-2.8 s), then wings held out at flap 0.12 for the last 0.8 s of descent |
| 2 | A characteristic line through the air (same) | motion | yes | ❓ | drawn: a straight 10-degree climb 0.3-2.8 s to 7.2 u (1 body length), then a straight 0.8 s drop at pitch -0.77 onto the landing; map shows a triangle |
| 3 | Flight style names the family | contrast | no | — | statement about identification, nothing to draw |
Verdict: gaps (2) - ungradable, not wrong
Tags: flight-style
Fix: this is the base-class cue shown for every bird that does not override `fly` (Bird.ts:163). It needs a per-species or per-family `fly` cue that names the style (the siskin and finch units show the pattern), after which the style can be graded. Descriptions are the owner's to change (see Rules questions R1). Where: `static behaviors.fly` on each family (e.g. `Gallus` for the chicken). Effort S per family once the text exists. Blast radius: none to motion.
Shares fix with: every species that uses the generic `fly` cue
Sheets: Chicken-yard-fly.png

## Chicken · Scratch and peck · `Galliformes.scratch` (forage)
Cue: One foot at a time rakes backward, then the bird steps back and picks at what it uncovered: seeds, insects, a fallen berry. Compare the towhee, which kicks with both feet at once.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | One foot at a time rakes backward | motion | yes | ✅ | close burst 0.2-0.5 s: near foot sweeps back with dust behind; 0.4-0.5 s the other leg; code `kickNear, kickFar, kickNear` each 0.28 s, never together |
| 2 | Then the bird steps back | motion | yes | ✅ | burst 1.0-1.2 s: x 31.2 -> 29.0 (0.3 body lengths) while facing +x; sheet map shows magenta backward segment, meta backward 0.8 s |
| 3 | Picks at what it uncovered | pose | yes | ✅ | pecks at 1.22 s (3), 4.13 s (2), 6.62 s (2) at x 29, the scraped patch; bill to the ground, red X takes at the patch |
| 4 | Seeds, insects, a fallen berry (what it eats) | effect | no | ✅ | seed shown held in bill ("holds seed") at 1.3-1.6 s |
| 5 | The towhee kicks with both feet at once | contrast | no | — | statement about another bird (the towhee's own unit shows it, `passeriformes.ts:742`) |
Verdict: matches
Tags: none
Fix: none
Shares fix with: -
Sheets: Chicken-yard-forage.png, Chicken-yard-forage-close-burst-a.png (0-1.9 s)

## Chicken · Preen and stretch · `Aves.preen` (preen)
Cue: Nibbling the breast feathers, a one-wing stretch, then a full-body shake. A relaxed bird; a good moment to study plumage.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Nibbling the breast feathers | motion | yes | ✅ | trace 0.3-1.0 s: neck 0.1, head -1.8..-2.2 (four 0.16 s nibbles, bill turned back into the breast); burst 0.1-1.2 s shows head tucked on breast |
| 2 | A one-wing stretch | pose | yes | 🟡 | trace 1.3-2.4 s: wings open, flap -0.8 held 0.6 s, tailFan 1; burst 1.4-2.3 s shows a wing dropped down with the tail wide. Both wings take the same flap (`drawBird` draws near and far wing from one `flap`), and no leg stretch, so it reads as a droop rather than a stretch |
| 3 | Then a full-body shake | motion | yes | 🟡 | trace 2.5-3.1 s: five 0.1 s cycles of pitch +0.12/-0.08 (about 0.2 rad total) and tailFan 0.3-0.8; burst 2.4-2.9 s shows a slight body wobble; no feather ruffle |
| 4 | A relaxed bird | no-look | no | — | state of mind |
Verdict: gaps (2)
Tags: wing-pose, stance, effect
Fix: Where: `Aves.preen` (Bird.ts:687). What: (a) for the stretch add an optional `pose.wingNear`-style one-wing flag (or a `flapFar` field the renderer uses for the far wing, `drawBird.ts:345-349`) so one wing is raised/extended while the other stays folded; raise flap to about +0.9 (up) instead of -0.8 (down) for species whose cue says "stretch" (a raised wing reads as stretch, a lowered one as a droop); (b) for the shake use pitch +/-0.25 and `roll` 0.3 (`pose.roll` exists, `drawBird.ts:326`, currently unused here) so the body squashes side to side. Blast radius: every bird on the default `preen` (many families override it); wanted. Drawing: needs a far-wing field (small renderer change); no feather-ruffle drawing exists. Effort M. Depends on: none.
Shares fix with: all default `preen` units in other batches
Sheets: Chicken-yard-preen.png, Chicken-yard-preen-close-burst-a.png (0-1.5 s), Chicken-yard-preen-close-burst-b.png (1.4-2.9 s)

## Chicken · Call · `Aves.call` (call)
Cue: Calls are short and given year-round by both sexes, unlike song.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Calls are short | rhythm/timing | yes | ✅ | trace 0.03-1.2 s: four bill gapes (beakOpen 0 -> 1 -> 0 in 0.22 s each, head 0.2), speech "buk... buk..." for 2.4 s |
| 2 | Given year-round by both sexes | no-look | no | — | seasonal/sex fact; nothing to draw (hen and cock `variant` both run it) |
| 3 | Unlike song | contrast | no | — | the chicken has no song behavior to compare with |
Verdict: matches
Tags: none
Fix: none
Shares fix with: -
Sheets: Chicken-yard-call.png, Chicken-yard-call-close-burst-a.png

## Chicken · Dust bathe · `Galliformes.dustBathe` (dustBathe)
Cue: Settles into a scrape on its belly and shuffles its wings to throw dust through the feathers, then stands and shakes.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Settles onto its belly | pose | yes | ✅ | trace 0-0.53 s: crouch 0 -> 1, pitch -0.05; sheet 0.4-0.8 s body flat on the ground |
| 2 | Into a scrape (a hollow in the ground) | scale/height | no | ❌ | no depression drawn; the ground is flat under the bird in every frame |
| 3 | Shuffles its wings | motion | yes | ✅ | trace 0.8-3.5 s: wings open, flap oscillating -0.45..0.15 (sin(22 t) around -0.15), pitch +-0.2 rocking at 5 rad/s, tailFan 0.8 |
| 4 | Throwing dust through the feathers | effect | yes | 🟡 | `burst('dust')` every 0.25 s, 3 specks at belly height (sheet 1.0-3.4 s: small tan dots round the body); the specks fall beside the bird rather than flying up through the plumage |
| 5 | Then stands | sequence | yes | ✅ | trace 3.73-4.0 s: crouch 0.56 -> 0, wings folded |
| 6 | And shakes | motion | yes | 🟡 | trace 4.0-4.5 s: five pitch +0.25/0 cycles with tailFan 1/0.4 and a final dust burst of 6; same weak wobble as preen |
Verdict: gaps (3)
Tags: effect, scene-object, stance
Fix: Where: `Galliformes.dustBathe` (galliformes.ts:81). What: (a) draw a scrape: `world.burst` cannot hold, so add a small ground decal object (`scene-object`, Effort L) or fake it by lowering the bird's feet 0.3 u (`crouch` 1 plus `pos.y` -0.3, Effort S, legs are hidden at crouch 1 so a shallower stance looks sunk in); (b) throw dust upward and out: `burst('dust', x, y, n, dir)` with an upward velocity bias, 6-8 specks per puff at 0.15 s; (c) shake with `roll`. Blast radius: other `dustBathe`/`dustBath` users (Sparrow `dustBath`, towhee etc.); the dust change is wanted. Drawing: scrape needs a new decal or a renderer ground-dip. Effort M. Depends on: none.
Shares fix with: House Sparrow dustBath and any dust-bath behavior in other batches
Sheets: Chicken-yard-dustBathe.png

## Chicken · Panic flap-run · `Gallus gallus domesticus.flush` (flush)
Cue: Where a quail explodes into the air, a startled chicken runs with its wings beating, getting a foot or two of lift at best.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Runs | motion | yes | ✅ | trace 0-2.2 s: x 31 -> 57 at 12 u/s (1.6 body lengths/s, 2.4 x walking pace), stride animated |
| 2 | With its wings beating | motion | yes | ✅ | wings open throughout, flap = sin(50 t) (drawn at the capped rate); sheet 0.6-2.0 s wings visibly up and down |
| 3 | Getting a foot or two of lift at best | scale/height | yes | 🟡 | peak alt 1.6 u = 0.22 body lengths, about 4-5 inches at chicken scale; four 0.7 s bounds (alt 0 -> 1.6 -> 0 at 0.73, 1.43, 2.13 s). Lower than a foot, so it reads as bouncing rather than lifting |
| 4 | Where a quail explodes into the air | contrast | yes | — | refers to the quail unit; the chicken has no freeze/explode phase here and the cue does not claim one |
Verdict: gaps (1) - minor (lift is less than the cue's "foot or two")
Tags: dive-height
Fix: Where: `Chicken.flush` (galliformes.ts:221). What: `this.pos.y = 1.6 * ...` -> about 3.5 (a foot is about 1.5-2 u at 7.34 u for 55 cm); keep the 4.5 rad/s rate. Blast radius: this method only. Effort S.
Shares fix with: -
Sheets: Chicken-yard-flush.png

## Chicken · Fly up to roost · `Gallus.roost` (roost)
Cue: Walks to the base of a perch, crouches and stares up at it, then goes up in one labored, flapping jump.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Walks to the base of a perch | motion | yes | ✅ | trace 0-5.4 s walking 5 u/s from x 31 to 57.8, stops 4 u short of the post at x 62 |
| 2 | Crouches | pose | yes | ✅ | trace 5.4-6.2 s: crouch 0 -> 0.5 |
| 3 | And stares up at it | pose | yes | 🟡 | head 0.5 only; neck stays 0.95 and pitch 0.14 (0.1 at rest), so the head tilts up 0.5 rad but the body does not rear; held 0.6 s incl. 0.3 s wait. Reads as a small head lift in the sheet at 5.8-6.2 s |
| 4 | Then one jump | sequence | yes | ✅ | one flight 6.37-7.07 s, pitch 0.66, flap strobing, straight to the post (alt 6 u, 0.8 body lengths) |
| 5 | Labored, flapping | rhythm/timing | yes | ✅ | wings open throughout the 0.7 s, flap -0.59/0/0.59/0.95 at about 8 Hz; low speed 9.9 u/s |
Verdict: gaps (1) - minor
Tags: stance, head-motion
Fix: Where: `Galliformes.flutterUpTo` (galliformes.ts:121): `poseTo({ crouch: 0.5, head: 0.5 }, 0.4)`. What: add `pitch: 0.4, neck: 1.2` (head up, body angled up) and hold 0.8 s. Blast radius: also Quail `sentinel` (wanted: it looks up at the post). Effort S.
Shares fix with: California Quail sentinel
Sheets: Chicken-yard-roost.png

## Chicken · Scratch together · `Gallus.feedTogether` (feedTogether)
Cue: The flock spreads out and works the ground together, each bird scratching backward with one foot and then the other and stepping back to look for insects and seeds, clucking softly to keep in touch.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The flock spreads out | pose | no | 🟡 | flock run: 6 birds occupy x 63-78 (15 u, 2 body lengths) from 8 s to the end; sheet 9.4-22 s birds overlap in pairs. Spread comes from the food site, not from the flock |
| 2 | Works the ground together | sequence | no | ✅ | 18 takes over 24 s from several birds; all on the ground from 8 s |
| 3 | Each bird scratching backward, one foot then the other | motion | yes | ✅ | each bird runs `scratch()` (`feedInFlock -> forage`), same kick/step-back as the forage unit |
| 4 | Stepping back to look for insects and seeds | motion | yes | ✅ | sheet map: BACKWARD 0.8 s, pecks at the scraped patch; meta shows insect held (6.5 s, 9.8 s, 12.2 s) |
| 5 | Clucking softly to keep in touch | no-look | no | — | `say(call, 1.2)` once per bird at the start only; sound |
Verdict: gaps (1)
Tags: flock-formation
Fix: Where: `Bird.feedTogether` (Bird.ts:525) / the flock's feeding room (`Flock.area`, `Bird.foodSpot`). What: give each bird a stand-off of at least 1.5 body lengths (`flockSpacing` ecology value, quail already 1.2) when picking its `foodSpot`, widening the site if the flock does not fit. Blast radius: every feeding flock; wanted. Effort M. Depends on: none.
Shares fix with: California Quail coveyFeed (spacing), House Sparrow feedTogether
Sheets: Chicken-yard-feedTogether.png

## California Quail · Flush · `Galliformes.flush` (flush)
Cue: Freezes first. Then an explosive, noisy takeoff, a few seconds of whirring wings, a glide on bowed wings, and it lands running.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Freezes first | pose | yes | ✅ | trace 0-0.9 s: crouch 0.6, neck 1.3, no movement for 0.7 s; sheet 0.2-0.8 s hunched and still |
| 2 | Explosive takeoff | motion | yes | ✅ | 1.0-1.2 s: speed 12.6 -> 22.5 -> 30.5 u/s, pitch 0.71, dust burst at the feet (sheet 1.2-1.4 s) |
| 3 | Noisy | no-look | no | — | sound |
| 4 | A few seconds of whirring wings | rhythm/timing | yes | 🟡 | flap strobes (0.98, -0.02, -0.96, 0.49, 0.72) only 1.0-1.5 s, 0.5 s; then flap fixed 0.12 for the next 1.1 s. Cue says a few seconds |
| 5 | A glide on bowed wings | pose | yes | 🟡 | 1.6-2.6 s: wings open at flap 0.12, pitch -0.2, steady descent 7.6 -> 0.4 u: the glide is there, but the wing is drawn as a flat stripe along the body (close burst 1.6-2.4 s); no downward bow |
| 6 | Lands running | sequence | yes | ✅ | 2.7 s touchdown at speed 26 then 17.6 u/s on the ground for 0.4 s (2.9 body lengths/s), stops at 3.2 s |
Verdict: gaps (2)
Tags: flight-style, wing-pose, timing
Fix: Where: `Galliformes.flush` (galliformes.ts:106): the first leg `flyTo({x+12, y: min(ceiling, 7)}, {land:false})` is short, so flapping ends at 0.6 s. What: lengthen the first leg (x +22, 1.5-2 s) so the whirring runs about 1.5-2 s, then glide. For bowed wings: add a `pose.wingBow` (0..1) the renderer applies in `drawWing` (`drawBird.ts`, called with `p.flap`) to curve the wing down at the tip, set 0.8 during `glide:true` legs when `restPose` is 'spread'. Blast radius: `wingBow` would apply to every spread-wing glide (gulls, hawks); default 0 changes nothing. Drawing: needs the wing curve in `drawWing`. Effort S (leg) + M (bow). Depends on: wingBow only for item 5.
Shares fix with: California Quail coveyFlush (same flight), any `glide:true` landing
Sheets: CaliforniaQuail-yard-flush.png, CaliforniaQuail-yard-flush-close-burst-a.png (0.9-2.8 s)

## California Quail · Stand sentinel · `Callipepla.sentinel` (sentinel)
Cue: While the covey feeds, one male flutters to a fence post and stands tall, calling. Look up for the lone quail above the others.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | One male | pose | no | ✅ | sheet: adult male plumage (black throat, plume) |
| 2 | Flutters to a fence post | motion | yes | ✅ | trace 3.3-3.8 s: crouch/head wind-up 2.6-3.2 s then 0.43 s flight, pitch 0.67, onto the post at x 62, alt 6 |
| 3 | Stands tall | pose | yes | ✅ | trace 4.0 s on: pitch 0.45, neck 1.25 (rest 0.1/0.95); sheet 4.2-11.6 s upright, chest out |
| 4 | Calling | motion | yes | ✅ | beakOpen 1 with head 0.3 at 4.2-4.6, 6.8-7.2 s (three gapes), `chi-CA-go!` said each time |
| 5 | While the covey feeds (others on the ground below) | contrast | yes | ❌ | the standalone behavior draws no other quail: sheet 3.8-11.6 s shows the male alone. In the flock version (`coveyFeed`) see that unit: a sentry reached the post in only 7 of 20 seeds |
| 6 | Look up for the lone quail above the others | scale/height | yes | 🟡 | height 6 u = 1 body length above the ground is right for a fence post, but "above the others" needs others (as 5); the camera shows only him |
Verdict: gaps (2)
Tags: companion, scene-object
Fix: Where: `Callipepla.sentinel` (galliformes.ts:334) run alone has no covey. Two options: (a) accept it (a lone sentinel is the "feed alone" rule), and note that the sentinel unit is only meaningful in `coveyFeed`; (b) when run by one bird, spawn ground quail in `party` (`Bird.party`, drawn by the sheet) scratching below. Blast radius: option b adds companions, which the feed-alone rule forbids unless strictly necessary; owner's call (R2). Effort M for b.
Shares fix with: coveyFeed (the post must be in reach)
Sheets: CaliforniaQuail-yard-sentinel.png

## California Quail · Feed as a covey · `Callipepla.coveyFeed` (coveyFeed)
Cue: The covey works the ground together, scratching and pecking for fallen seed a few feet apart, while one male stands watch from a post above.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The covey works the ground together | sequence | no | ✅ | 18 quail on the ground from 0.1 s on, 14 takes in 11.4 s (seed 1) |
| 2 | Scratching | motion | yes | ✅ | every non-sentry runs `scratch()` (kick + dust + step back); sheet 1.6-3.8 s dust at the front of the covey |
| 3 | And pecking for fallen seed | motion | no | ✅ | red X takes at the seed patch, `seed` taken (14) |
| 4 | A few feet apart | scale/height | yes | ⛔ | flock run: 18 birds in x 20-47 (27 u, 4.5 body lengths; about 0.25 body lengths per bird), so they overlap. Sheet 2.5-7.0 s a single dark pile at the food site |
| 5 | While one male stands watch from a post above | contrast | yes | ❌ | 13 of 20 seeds (1-5, 10-13, 17-20 in my runs) no bird ever leaves the ground (max alt 0): `sentinel` returns at once because `findPerch(['post'])` is limited to the flock's room (`pickPerch ... this.inBox(q)`, Bird.ts) and the post at x 62 is outside it. In 7 of 20 seeds (6, 7, 8, 9, 14, 15, 16) the male perches on the post (seed 6 sheet 2.2 s on) |
Verdict: gaps (2)
Tags: scene-object, flock-formation
Fix: Where: `Callipepla.coveyFeed` (galliformes.ts:293) / `Bird.pickPerch` box filter. What: choose the covey's feeding room so a post lies in it (`Flock.anchor`/`area` option `needs: 'post'`), or let `sentinel` ignore the box for 'post' perches (`findPerch(['post'], 'near', {anyBox: true})`) and fly out of the room; the sentry should be chosen only if a post is reachable, else the cue fails silently as now. For spacing: a per-bird stand-off in `foodSpot` (see Chicken feedTogether). Blast radius: `findPerch`/`pickPerch` are shared by every perching flock, so add the option only for sentries. Effort M. Depends on: none.
Shares fix with: Chicken feedTogether (spacing), Crow feedTogether lookouts
Sheets: CaliforniaQuail-yard-coveyFeed.png (no sentry), CaliforniaQuail-yard-coveyFeed-s6.png (sentry on post)

## California Quail · Flush as a covey · `Callipepla.coveyFlush` (coveyFlush)
Cue: The whole covey bursts up at once on whirring wings and scatters to cover.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The whole covey bursts up at once | rhythm/timing | yes | ✅ | flock run seed 1: all 18 airborne between 0.7 and 1.1 s (a 0.4 s window); seed 2: 0.7-1.1 s |
| 2 | On whirring wings | motion | yes | ✅ | each bird flaps for the first 0.5-0.6 s (sheet 1.2-1.6 s a cloud of flapping birds) |
| 3 | Scatters | motion | yes | 🟡 | each bird flies to its own landing 15-40 u off in its own direction, but the group's extent barely changes: x range 9.4-49.5 (40 u) before, 11.4-44.6 (33 u) after; mean x 29.4 -> 28.1. Reads as a hop and settle in place, not scattering |
| 4 | To cover | scene-object | yes | ❌ | landing is `pos.x + dir*rand(15,40)` on open ground, no reference to the shrub (x about 40-47) or the tall grass; sheet 2.0-5.8 s the covey sits on bare lawn in front of the shrub |
Verdict: gaps (2)
Tags: flock-formation, arc-path, scene-object
Fix: Where: `Callipepla.coveyFlush` (galliformes.ts:303). What: pick `landing` from the habitat's cover perches/shrubs (`world.habitat.perches` kind 'shrub' have x, y; land on the ground at the base `x +/- 3`, or tuck under it), assigning birds alternately to the nearest shrub and to a second spot 25+ u away so the covey divides; widen `dir` choice so about half go each way. Blast radius: this method only. Drawing: a bird "inside" cover would need drawing behind the shrub (layering, see `drawFoodFront`/`drawFoodBack`, which already handle hidden animals); otherwise land just in front of it. Effort M. Depends on: none.
Shares fix with: any covey/flock flush (other Callipepla, Odontophoridae units)
Sheets: CaliforniaQuail-yard-coveyFlush.png

## American Crow · Stream to the evening roost · `Aves.flyTogether` (flyTogether)
Cue: Late in the day crows fly in loose, straggling streams toward a shared night roost, calling as they go, small groups joining from every direction.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Late in the day | effect | no | ❌ | scene stays mid-day: no dusk sky or tint exists in `render/drawWorld.ts` (grep for dusk/evening finds nothing) |
| 2 | Fly in loose, straggling streams | pose | yes | 🟡 | flock run: takeoffs 0.3-1.3 s apart, x spread 30-60 u in flight, stream leaves the frame as one line at 24 u/s (sheet 1.2-2.8 s); loose, but every bird goes the same speed so there is little straggle |
| 3 | Toward a shared night roost | motion | yes | ✅ | `leaves: true`: the flock exits the frame to the left (x -15 at 4.0 s), is gone about 7 s, and returns (11 s) to land on the perches at 14.7 s |
| 4 | Calling as they go | no-look | no | — | sound; no `say()` in `flyTogether`, so no speech text appears either |
| 5 | Small groups joining from every direction | sequence | yes | ❌ | the 12 birds leave and return from the same side together; no group arrives from another direction (return: x -15 -> 72, all 12 in a 14-20 u band) |
Verdict: gaps (3)
Tags: flock-formation, scene-object, companion
Fix: Where: `Aves.flyTogether` away branch (Bird.ts:635-648) and `Flock.away`. What: (a) straggle: give each bird a speed factor 0.8-1.2 and a longer stagger (`f.delay` x 3) when the spec has `leaves`; (b) on the way back, split into 2-3 groups arriving at staggered times from both edges (`f.away` return with `x: rand side`), using `flyAsOne`-style group offsets; (c) dusk: a scene tint toggle for this behavior. Blast radius: other `leaves: true` flocks (grep `leaves: true`); wanted. Drawing: (c) a sky tint layer in `drawWorld.ts` (Effort M, see R3). Effort M. Depends on: none.
Shares fix with: other `leaves` flocks; Chicken/Mallard flyTogether (pacing)
Sheets: AmericanCrow-yard-flyTogether.png (beach scene runs the same method: AmericanCrow-beach-flyTogether.png)

## Glaucous-winged Gull · Pick along the tideline · `Aves.forage` (forage)
Cue: Walks the drift of seaweed at the tideline, snapping up the kelp flies and sand hoppers that swarm out of it. On a lawn it walks and picks up worms instead.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Walks the drift of seaweed at the tideline | motion | yes | 🟡 | beach sheet: lands on the wrack (0.63 s) and stays within x 37.6-40 (2.4 u = 0.3 body lengths); 4.7 u walked in 5.3 s. Wrack is shown (orange site, kelp drawn), the gull works one spot rather than walking along it |
| 2 | Snapping up the kelp flies and sand hoppers | motion | yes | ✅ | close burst 1.2-2.2 s: a dark insect hops out of the kelp, bill snaps it (red X at 1.6 s, "holds insect"), 3 pecks (1.17, 2.67, 4.52 s) |
| 3 | That swarm out of it | effect | no | 🟡 | one animal at a time ("prey 35,0.0" then 36), no swarm |
| 4 | On a lawn it walks and picks up worms | motion | yes | ✅ | yard sheet: lands at x 31, pecks 1.8, 4.28, 5.83 s, worm drawn pulled out and held in the bill (2.2, 4.7 s); walked 5.4 u |
Verdict: gaps (2) - minor
Tags: ground-gait, effect
Fix: Where: `Aves.forage` (Bird.ts:678) takes `foodSpot(6)` three times; for a long wrack/lawn site raise the stride: `foodSpot(6)` -> `foodSpot(this.size * 1.5)` so each bout steps at least 1.5 body lengths along the drift (Effort S, blast: every default forage bird; wanted, though items on small sites will clamp). Swarm: let `world.stock` hold 2-3 `kelpFly` units that hop out in sequence (food data, `food.ts`, Effort M). Drawing: none. Depends on: none.
Shares fix with: other default `forage` (Aves.forage) users
Sheets: GlaucouswingedGull-beach-forage.png, GlaucouswingedGull-beach-forage-close-burst-a.png (0.9-2.9 s), GlaucouswingedGull-yard-forage.png

## House Finch · Fly to a new spot · `Aves.fly` (fly)
Cue: Flight is a series of bounds: a few quick wingbeats climb, the wings close, and the bird dips. A finch usually calls on the way, which a sparrow in a short hop does not.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flight is a series of bounds | motion | yes | ✅ | trace 0.27-2.47 s: five bounds of 0.47 s, flap bursts alternating with folded-wing coasts |
| 2 | A few quick wingbeats climb | motion | yes | ✅ | each flap phase 0.27 s (flapRate 14) at pitch +0.2..+0.5, alt +0.5..+1.3 u per bound |
| 3 | The wings close | pose | yes | ✅ | `wings: folded` for 0.13-0.2 s each cycle (0.6-0.7, 0.93-1.13, 1.47-1.67 s) |
| 4 | And the bird dips | motion | yes | 🟡 | pitch -0.06..-0.16 and alt drop only 0.2-0.3 u (0.05 body lengths) per coast; the line is a rising wave with about 0.1 body-length ripples (map and sheet 1.0-2.2 s). A dip is hard to see |
| 5 | A finch usually calls on the way | effect | yes | ❌ | House Finch has no per-bound call: only `Spinus` overrides `adjustFlightPose` (seedeaters.ts:603); nothing is said in flight |
| 6 | Which a sparrow in a short hop does not | contrast | no | — | statement about another bird; the sparrow's flight is separate |
Verdict: gaps (2)
Tags: flight-style, effect
Fix: Where: `Bird.flightPose`/`flyTo` (Bird.ts:1033, 868) set the bound as `sink = 10` (folded) while `flapDuty` is 0.45; the coast lasts about 0.15-0.25 s so the drop is 10*0.2 = 2 u at most and is eaten by the climb term `sink*(1-duty)/duty`. What: add `flight.boundDepth` (multiplier, default 1) scaling both terms of `wy` in `flyTo` (Bird.ts:868); finch about 2.5. Calls: add `callEvery` to `Fringillidae` like `Spinus` (move `adjustFlightPose`'s bound-counter up to `Fringillidae`, `callEvery = 2`). Blast radius: `boundDepth` default 1 changes nothing; all passerine bounders opt in; moving the counter up makes goldfinches/siskins/finches/grosbeaks call, wanted. Drawing: none. Effort M. Depends on: none.
Shares fix with: Pine Siskin fly (bound depth, call cadence), any flap-and-bound unit (woodpeckers, other finches)
Sheets: HouseFinch-yard-fly.png

## Pine Siskin · Fly to a new spot · `Aves.fly` (fly)
Cue: Deep, rolling bounds, a call on each dip. The pattern repeats along the whole flight line, so you hear the rhythm before you see the bird.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Deep, rolling bounds | motion | yes | 🟡 | seven bounds in 3 s (cycle 0.4 s): alt +1.0 per flap phase, -0.3 per coast (pitch -0.16..+0.58); amplitude about 0.3-1 u = 0.06-0.2 body lengths. Rolling yes, deep no (map and sheet 1.0-2.2 s show gentle ripples) |
| 2 | A call on each dip | rhythm/timing | yes | 🟡 | `callEvery = 3`: speech text on bounds 0, 3, 6 (t about 0.2, 1.4, 2.6 s) = 3 calls over 7 bounds; the cue says every dip. (Sound is no-look, but the cadence is drawn as speech text) |
| 3 | The pattern repeats along the whole flight line | rhythm/timing | yes | ✅ | bounds 0.27-2.93 s evenly 0.4 s apart over x 43.5 -> 97 |
| 4 | You hear the rhythm before you see the bird | no-look | no | — | sound |
Verdict: gaps (2)
Tags: flight-style, effect
Fix: Where: `Spinus` (seedeaters.ts:595-610): `protected callEvery = 3` (siskin) -> 1; `PineSiskin` comment says "less per bound than a goldfinch", which contradicts the cue, so set `callEvery = 1` or leave goldfinch at 2. Depth: same `flight.boundDepth` as House Finch (about 4 for siskin: deep). Blast radius: callEvery only affects siskins/goldfinches. Effort S (call) + M (depth, shared). Depends on: boundDepth from House Finch fix.
Shares fix with: House Finch fly (boundDepth)
Sheets: PineSiskin-yard-fly.png

## House Sparrow · Hop and peck seeds · `Aves.forage` (forage)
Cue: Hops about on the ground in a chattering group, picking up fallen seed and squabbling over it. Never far from buildings.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Hops about on the ground | motion | yes | 🟡 | gait hop works (ecology default `hop`), but each hop is 0.14 s, 0.64 u high (0.12 body lengths) and the bird covers only x 35.5-39 (3.5 u) in 4.3 s: 7 of 112 ground frames moving. Reads as shuffling in place |
| 2 | In a chattering group | companion | yes | ❌ | one bird, no group; chatter is sound. Group feeding is the flock behavior `feedTogether`, which waits for the flock setting |
| 3 | Picking up fallen seed | motion | yes | ✅ | pecks at 1.25 (2), 2.32 (3), 4.13 s (2); seed held in bill ("holds seed" 1.4-2.8 s) |
| 4 | Squabbling over it | motion | no | ❌ | nothing contested (no second bird) |
| 5 | Never far from buildings | no-look | no | — | habitat note; the yard scene has a fence but no building |
Verdict: gaps (3)
Tags: ground-gait, companion
Fix: Where: `Bird.moveOnGround` hop branch (Bird.ts:1304) and `Aves.forage` (Bird.ts:678). What: lengthen the hop (height 0.3 body lengths, 1 body length per hop) and make forage bouts cover 2-3 body lengths via `foodSpot(6)` -> `foodSpot(this.size*2)`. Group/squabble: only in the flock version, so items 2 and 4 are a Rules question (R2). Blast radius: all hoppers (sparrows, finches, towhees, robins); wanted, but it speeds up foraging birds, so check food-site clamps. Effort S-M. Depends on: none.
Shares fix with: House Sparrow feedTogether; every hop-gait forager in other batches
Sheets: HouseSparrow-yard-forage.png

## Mallard · Spring up together · `Aves.flyTogether` (flyTogether)
Cue: When startled, the whole flock springs straight up off the water at once, with no run, and climbs away in a tight bunch.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The whole flock springs up at once | rhythm/timing | yes | 🟡 | flock run: 9 ducks airborne between 0.2 and 1.1 s (0.9 s spread, stagger up to 0.12 s x 8 ranks); sheet 0.2-1.2 s a wave rather than a pop |
| 2 | Straight up off the water | motion | yes | ❌ | takeoff is a diagonal dash: first bird alt 1.27 -> 6.7 u in 0.5 s while x 65.6 -> 51.4 (speed 33 u/s, climb angle about 35 degrees, pitch 0.26); sheet 0.6-1.4 s the birds slant away. A spring-jump would be near-vertical (pitch about 1.2) |
| 3 | With no run | motion | yes | ✅ | afloat -> air with no paddling or splash, x constant until 0.37 s (trace) |
| 4 | Climbs away | motion | yes | 🟡 | climbs to 12.8-14 u (1.7 body lengths) by 1.5 s, then descends and lands at x 8-38 by 2.4-3.3 s (the flock's destination 40 u away); it never leaves, so "away" is one low hop across the beach |
| 5 | In a tight bunch | pose | yes | 🟡 | spread 21 u at start (2.6 body lengths), 40 u at 1.8 s, 30 u at landing; stays a loose group |
Verdict: gaps (4)
Tags: takeoff-landing, arc-path, flock-formation
Fix: Where: `Aves.flyTogether` -> `flyOver` (Bird.ts:632, 959) and `takeOff` (Bird.ts:1019). What: add a `springUp` option to `takeOff`/`flyTo`: climb first to about 2-3 body lengths nearly vertical (pitch about 1.2, vx about 0.2 of cruise) before turning toward the destination; set from the Anas `flyTogether` behavior (waterfowl.ts:287 has the spec, the method is the default one) by an `Anas.springUp = true` flag read in `flyTogether`. Tight bunch: use `flyAsOne` paced arrival like the Chicken unit. Blast radius: `Anas` only for springUp; the pacing change is the Chicken fix. Drawing: none. Effort M. Depends on: Chicken flyTogether pacing for item 5.
Shares fix with: Chicken flyTogether (pacing), other dabbler `flyTogether` units (Wigeon, Pintail, teal share the cue at waterfowl.ts:476 and passagewater.ts:33)
Sheets: Mallard-beach-flyTogether.png

## Black-headed Grosbeak · Hop and pick insects · `Aves.forage` (forage)
Cue: Comes down into low growth or onto the ground to pick off grasshoppers and other insects. A grosbeak more often gleans up in the foliage; a bunting feeds mainly low.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Comes down onto the ground | motion | yes | ✅ | trace 0.2-1.57 s flies from the shrub (x 51) to the lawn, lands x 25 |
| 2 | Or into low growth | pose | no | — | an either/or: the run goes to the ground, which satisfies the cue; no low-growth variant is drawn |
| 3 | Hops about | motion | yes | 🟡 | same short hop as the sparrow: 0.64-0.69 u hops, x 22.7-26.6, 8 of 140 ground frames moving |
| 4 | Picks off grasshoppers and other insects | motion | yes | ✅ | pecks 1.77 (2), 3.48 (3), 5.5 s (2); grasshopper drawn and held in the bill ("holds grasshopper" 2.2-2.6, 3.9-4.6, 5.9-6.4 s) |
| 5 | A grosbeak more often gleans up in the foliage | contrast | no | — | a frequency statement; this unit's job is the ground version (gleaning is another behavior, if any) |
| 6 | A bunting feeds mainly low | contrast | no | — | statement about another bird |
Verdict: gaps (1) - minor (hop size, shared with sparrow)
Tags: ground-gait
Fix: see House Sparrow (hop length/height in `Bird.moveOnGround`, bout stride in `Aves.forage`).
Shares fix with: House Sparrow forage
Sheets: BlackheadedGrosbeak-yard-forage.png

## Rules questions

- **R1 (owner): per-species `fly` cues.** The generic `fly` cue ("Watch the wingbeat rhythm... soaring") appears on every bird that has no `fly` override, so for those birds the animation cannot be graded. Units affected: Chicken fly (and every default-cue fly unit in other batches). Writing a species cue that names the style needs the cue-text owner and a cited source (descriptions hands-off).
- **R2 (owner): companions for sentinel and sparrow group.** Quail `sentinel` run alone shows no covey; sparrow "chattering group... squabbling" and quail sentinel need other birds drawn, which the feed-alone rule only allows when strictly necessary. Units: California Quail sentinel (#5-6), House Sparrow forage (#2, #4). Options: leave as is and treat these as flock-only claims (coveyFeed already carries the sentry, but only in 7 of 20 seeds), or allow `party` birds.
- **R3 (owner): dusk for the evening roost.** The crow stream's "late in the day" would need a sky tint or similar scene-wide effect the renderer lacks (`drawWorld.ts`). Unit: American Crow flyTogether (#1). Worth it only if other cues (owls, roosts, murmurations "toward dusk") are going to use it.
- **R4 (owner): vertical height vs the stage.** Chicken flush lift ("a foot or two") is 0.5-1 body length; fits easily. No stage-height conflicts in this batch.

## Mechanisms

1. **Flock pacing** (`flyAsOne` for a single leg, common arrival time, destination clamped to endurance): Chicken, Mallard, Crow flyTogether; likely every default `flyTogether` unit.
2. **Flock spacing in feeding** (stand-off of 1.5 body lengths in `foodSpot` for flock members): Chicken feedTogether, quail coveyFeed, sparrow feedTogether.
3. **`flight.boundDepth`** (scale the flap/coast vertical term in `flyTo`, Bird.ts:868): House Finch, Pine Siskin, and every flap-and-bound passerine (goldfinch, woodpeckers, wagtails, etc.).
4. **Call cadence in flight** (move Spinus's bound-counter `adjustFlightPose` up to `Fringillidae`; `callEvery` per species).
5. **`springUp` takeoff** (near-vertical first climb): Mallard and the other dabbler flush units; also hummingbird/helicopter-type takeoffs in other batches.
6. **`wingBow` and one-wing flags in the renderer** (`drawWing`, far wing from its own field): quail glide, chicken/default preen stretch, other stretching and glide units.
7. **Perch lookup constrained to the flock's room** (`pickPerch` box filter): quail sentinel works only when a post happens to be in the room (7/20 seeds). Same trap applies to any flock behavior that needs one scene object (lookouts in crow feedTogether, etc.).
8. **Ground decals/scrape** (dust bathe hollow): Chicken, Sparrow dustBath, towhee/quail dust baths.
