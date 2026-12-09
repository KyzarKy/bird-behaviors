# Ledger batch H (25 units, yardbirds.ts: woodpeckers, pigeons and doves, swifts, nighthawk)

Sheets are in `notes/anim-audit/sheets/H/` (plain `--all`; `-close` and `-burst` variants where named). Runs are seed 1, scene `yard`.
Heights: stage top 51 units. Drawn lengths: Downy 5.33, Pileated 7.39, Red-breasted Sapsucker 5.74, Band-tailed Pigeon 6.79, Rock Pigeon 6.6,
Eurasian Collared-Dove 6.53, Mourning Dove 6.4, Vaux's Swift 4.86, Common Nighthawk 5.97.
Trace sampling is 1/30 s, so wing beats above 7 per second alias when read from a sparse table; the beat rates below come from every frame.
Flock units (feedTogether, wheelTogether, flyTogether, roostDrop) are framed on the whole flock and ignore `--close`; the trace follows the first bird.

## Downy Woodpecker · Drum · `Dryobates.drum` (drum)
Cue: A fast, even roll on the most resonant dead wood available. Drumming is the woodpecker's song: it claims territory, and it is far faster than feeding taps.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A fast roll (head hammering) | rhythm/timing | yes | ✅ | trace: 20 strokes in 1.4 s (1.23-2.60 s), about 14 per second; second roll 5.10-6.50 s. neck swings 0.95 to -0.15, head 0 to -0.9 on each stroke |
| 2 | Even (steady beat, no speed-up or gaps) | rhythm/timing | yes | ✅ | stroke minima every 0.067-0.07 s from first to last (1.30, 1.37, 1.43 ... 2.60 s); constant `drumHz` 14 |
| 3 | On the most resonant dead wood available | pose | no | ✅ | flies to `tallestSnag` (the bare grey trunk at x=33), lands 0.6 s at alt 26, top of the snag (sheet 0.6 s) |
| 4 | Drumming is its song, claims territory | no-look | no | — | purpose; text `drrrrrrt` is the only trace |
| 5 | Far faster than feeding taps | contrast | yes | ✅ | roll 14 per second vs the Downy's feeding taps in stemProbe about 2.5 per second (0.4 s per tap, trace 1.0-2.2 s) |
Verdict: matches
Tags: none
Fix: none
Shares fix with: Hairy Woodpecker (same method, 21 per second), Picidae.drum
Sheets: DownyWoodpecker-yard-drum.png (+ .trace.json)
Update (2026-12-08, branch downy-climb): shared `Picidae.drum` cue now "A loud roll on whatever rings loudest ..."; "fast, even" and "far faster than feeding taps" removed (no source). Animation unchanged.

## Downy Woodpecker · Probe weed stems · `Dryobates pubescens.stemProbe` (stemProbe)
Cue: Small enough to work thin stalks and shrub twigs that would bend under a Hairy. Hangs on a weed stem, taps lightly to get at the seed and the grubs inside, and moves on. A Hairy is almost always on a trunk or a big limb.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Works thin weed stalks, not a trunk | pose | yes | ✅ | flies from the snag to the thistle patch (x=40), sheet 0.6-1.0 s; all 4 bouts at x 40.17 |
| 2 | The stalks would bend under a Hairy (this light bird does not bend them) | contrast | yes | 🟡 | seed-head stalks are straight fixed lines (drawFood `seedHeads`), identical with or without the bird; nothing shows weight or lightness |
| 3 | Hangs on the weed stem (clings, body along the stalk) | pose | yes | 🟡 | close sheet 1.0-7.8 s: bird perched across the top of the seed heads, rotation 0 (trace), pitch 0.25-0.7, feet on the heads; no clinging or hanging pose (a trunk clinger has rotation -1.57) |
| 4 | Taps lightly | rhythm/timing | no | ✅ | 4 bouts of 3 pecks at depth 0.6; head swing neck 0.95 to 0.42, head -0.34 (a drum stroke is -0.9); about 2.5 taps per second |
| 5 | To get at the seed (and grubs inside) | prey-handling | no | ✅ | 4 takes (red X) at the seed head; "holds seed" 1.0-7.8 s (the grubs inside are no-look) |
| 6 | Moves on after tapping | sequence | no | ❌ | all four bouts at x 40.17 (trace pecks), same head; run ends 8.1 s with the bird still there |
| 7 | A Hairy is almost always on a trunk or big limb | contrast | no | — | statement about another bird |
Verdict: gaps (3)
Tags: stance, scene-object, ground-gait
Fix: (a) Where `DownyWoodpecker.stemProbe`, yardbirds.ts:101. What: cling to the stalk instead of sitting on it: a variant of `Bird.flyToTrunk` (Bird.ts:1616, `flyToTrunk(trunk: Trunk, y, headUp, side)`) that takes a stalk x and y, rotation about -1.57 or hanging +/-1.57 and `tailAngle -0.5`. Blast radius: none if added as a new helper (`clingTo`); flyToTrunk callers (all Picidae, nuthatches, creepers) unchanged. Drawing: nothing new (rotation already draws clinging). Effort M. (b) Moves on: loop over two or three `preySpot()` stems with a short flight between them (`flyOver`), S. (c) Stalk bending: `drawFood.ts:30` `seedHeads` draws `line(ctx, u.x+0.3, 0, u.x, u.y)`; add a sway from the bird's weight when it is within 1 unit of a unit (read `world.feeders`/bird pos) so the head dips 0.3-0.5 units. Blast radius: seedHeads food is also eaten by finches and sparrows, they would bend it too, wanted. Effort M.
Shares fix with: Picidae.hitchUp (cling helper), seed-eating finches (stalk sway)
Sheets: DownyWoodpecker-yard-stemProbe.png, DownyWoodpecker-yard-stemProbe-close.png
Update (2026-12-08, branch downy-climb): description replaced by the research wording; food is goldenrod galls. Lands on a stalk's top, swings onto the stem head down (65%) or head up (`Bird.swingOnto`), hammers the gall in full jabs (larva taken, hole left), then a second stalk. Stalk bending not done (claim removed, no source).

## Pileated Woodpecker · Excavate a hole · `Dryocopus.excavate` (forage)
Cue: Braces its tail, throws its whole body back, and hits the trunk with single heavy blows to reach the carpenter ants inside. Chips fly several feet. No other woodpecker here leaves holes this big or this squared off.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Braces its tail against the trunk | pose | no | 🟡 | tailAngle -0.5 from 0.07 s on and held; close sheet 0.4-5.7 s: tail points down and away, body stands a third of a body width off the bark, tail tip does not visibly press it |
| 2 | Throws its whole body back (wind-up) | motion | yes | ❌ | trace 0-2.2 s: pitch 0.25, crouch 0, rotation -1.57 constant through every blow; only neck (1.2 to -0.7) and head (0.5 to -1.2) move |
| 3 | Single heavy blows (separate, spaced) | rhythm/timing | yes | ✅ | 4 rounds of 3 blows, 0.2 s apart (0.27, 0.47, 0.67 s), then a 0.3-0.7 s pause; burst sheet 0.3-0.8 s shows wind-up (bill up, 0.3 s) and strike (0.5 s) |
| 4 | Hits the trunk | motion | no | ✅ | burst 0.5 s: bill tip on the bark at neck -0.36, head -0.9 |
| 5 | To reach the carpenter ants inside | prey-handling | no | ✅ | last round: ant shown at the bill 4.2 s, take (red X) 4.6 s, "holds insect" 4.6-5.6 s |
| 6 | Chips fly several feet | effect | no | 🟡 | 5 chip dots per blow (r 0.18) at about 7 u/s for 0.5-1.0 s, so they travel 0.5 body lengths (about 3.5 u), the Pileated is 7.4 long; sheet 0.8-1.0 s |
| 7 | No other woodpecker leaves holes this big or squared | contrast | yes | ❌ | no hole is drawn: the trunk is the same at 0.0 s and 5.7 s |
Verdict: gaps (4)
Tags: stance, wing-pose, effect, scene-object
Fix: (a) Body throw: in `Dryocopus.excavate` (yardbirds.ts:160) add `pitch` to the wind-up and strike poses (about +0.9 at the wind-up so the bird leans well off the trunk, about -0.1 on the blow, with `crouch 0.25` on the blow), alongside the existing `neck`/`head`. Blast radius: this method only. Effort S. (b) Chips: `World.burst(kind, x, y, count, dirX)` (World.ts:232) has fixed speeds; add an optional `speed = 1` multiplier and call it with about 2.5 and count 8 here. Other callers (dust, splash, chip in Picidae.hitchUp, tapWells) keep the default. Effort S. (c) Hole: a trunk feature drawn on the snag: add `holes?: {y, w, h}[]` to the `Trunk` type in the habitat and draw dark squared cut-outs in `drawWorld` for trunks; `excavate` appends one hole (about 1.2 x 2 units) on its last round and `world.restore` removes it when the behavior ends (food rule: nothing runs down). Blast radius: none for other birds. Effort L. (d) Tail: with the bird standing off the trunk, move `flyToTrunk`'s stand-off so the tail tip touches; Blast radius: all clingers. Effort M.
Shares fix with: Picidae.hitchUp chips, Sphyrapicus.tapWells (wells could be real square cut-outs from the same trunk holes list)
Sheets: PileatedWoodpecker-yard-forage.png, PileatedWoodpecker-yard-forage-close.png, PileatedWoodpecker-yard-forage-burst.png (0.2-2.1 s)
Update (2026-12-09, branch pileated-sapsucker): description replaced by the research wording. Each blow is `Picidae.blow` (neck stretched far back, body upright, then the strike); a rectangular hole (`World.cut`, S5) grows blow by blow to a foot at the bird's scale as it hitches up; large chips (`World.burst` with `stay`) pile at the base; low on the trunk about 65% of runs. "Throws its whole body back" and "chips fly several feet" removed (research: neck pull; chips collect below). Claim checks in claims.test.ts; sheets in notes/impl/pileated-sapsucker/.

## Pileated Woodpecker · Drum · `Dryocopus.drum` (drum)
Cue: A slow, loud roll that speeds up and then trails off, carrying a long way through the woods. A Hairy or Downy is much faster and much quieter.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A slow roll | rhythm/timing | yes | ✅ | strokes 0.16 s apart at the start (1.47-1.63 s, about 6 per second), mean about 8 per second over a 2.6 s roll |
| 2 | Speeds up then trails off | rhythm/timing | yes | ✅ | intervals 0.16, 0.14, 0.10, 0.07 s at the middle (3.0-3.2 s, about 14 per second sampled), then 0.13-0.17 s by 3.97 s; second roll 7.67-10.13 s the same shape |
| 3 | Loud, carries a long way | no-look | no | — | sound; speech text `DRRRRRRUM` 2.2 s |
| 4 | A Hairy or Downy is much faster | contrast | yes | 🟡 | Pileated peak 12 strokes per second (code `5 + 7 sin`) vs Downy 14 and Hairy 21 sustained: slower, but at the peak almost the same as a Downy |
| 5 | ...and much quieter | no-look | no | — | sound |
Verdict: gaps (1)
Tags: peck-rhythm
Fix: Where `Dryocopus.drum`, yardbirds.ts:195 (`5 + 7 * Math.sin(...)`). What: lower the range to about 3 to 8 strokes per second so the peak sits clearly under the Downy's 14. Blast radius: this method only. Effort S.
Shares fix with: none
Sheets: PileatedWoodpecker-yard-drum.png
Update (2026-12-09, branch pileated-sapsucker): cue is now "A deep, loud roll that carries a long way through the woods." (the speed shape and the Hairy/Downy comparison had no source). Animation unchanged.

## Red-breasted Sapsucker · Tend sap wells · `Sphyrapicus.tapWells` (forage)
Cue: Drills a column of small square holes up one trunk, flies off, and comes back to lick them in order. Other woodpeckers peck at random and do not return to the same spot.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Drills holes in a column up one trunk | motion | yes | ✅ | 2.5-6.0 s: 4 rows, bird hitches up (crouch 0.4 over 0.15 s) 3 drill strokes per row (neck -0.15, head -0.9), chips at each row (sheet 4.6 s) |
| 2 | The holes are small and square | pose | no | 🟡 | close sheet 2.6-5.8 s: wells drawn as round dark discs with an amber dot (drawFood `sap`, `disc(...0.2)`); in two staggered columns (x 85.5 and 86.5), and already there before the bird drills |
| 3 | Flies off | sequence | yes | ✅ | 5.97 s leaves the trunk, perches in the next tree at 7.07 s |
| 4 | Comes back to the same trunk | sequence | yes | ✅ | 9.23 s leaves again, lands on the same trunk at x 84.8 at 10.3 s, on the same side |
| 5 | Licks them in order | sequence | yes | ✅ | takes (red X) bottom to top at 10.5-13 s, 4 wells, 0.35 s hold each, same order as the drilling |
| 6 | The lick itself (tongue at the well) | motion | no | ❌ | 10.6-12.4 s: bill touches the well with the drill pose; no tongue drawn (drawBird has no tongue) |
| 7 | Other woodpeckers peck at random, never return | contrast | no | — | statement about other birds |
Verdict: gaps (2)
Tags: tongue, scene-object
Fix: (a) Square wells: drawFood.ts:23 `sap` draws two `disc`s per unit; draw a dark square (about 0.4 x 0.4) with a small amber droplet. Blast radius: sap food is only the sapsucker's. Effort S. (b) Tongue: needs a pose field `tongue` (0..1) in `Pose` (Bird.ts:38) and a thin pink line from `billTip()` in `drawHead` (drawBird.ts:178) that extends by `tongue` bill lengths. Set it 0 to 0.6 during the `take()` hold in `tapWells` (yardbirds.ts:311). Blast radius: opt-in field defaults 0. Effort L (drawing). Depends on: nothing.
Shares fix with: Colaptes.antProbe (tongue two inches past the bill), hummingbirds hoverFeed (tongue), tongue-lapping behaviors in other batches
Sheets: RedbreastedSapsucker-yard-forage.png, RedbreastedSapsucker-yard-forage-close.png
Update (2026-12-09, branch pileated-sapsucker): description replaced by the research wording. Wells are rectangles in tight horizontal rows; it drills a new row across the top (holes via `World.cut`, reaching across the bark with `Bird.sidle`), laps at wells below (bill open, head dipping), and chases off a hummingbird or Hairy before going straight back. No tongue: no sourced reach. Claim checks in claims.test.ts.

## Red-breasted Sapsucker · Drum · `Sphyrapicus.drum` (drum)
Cue: Not a roll. A quick burst that slows into separate taps, like a stuttering Morse code, and it is repeated at the same pace. Downy and Hairy keep an even beat.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Not a roll (no steady rattle) | rhythm/timing | yes | ✅ | strokes at 1.17, 1.23, 1.33, 1.47, 1.57, 1.70, 1.87, 2.03, 2.27, 2.50, 2.83, 3.17, 3.57, 4.00, 4.57 s: gaps grow 0.06 to 0.57 s |
| 2 | A quick burst that slows into separate taps | rhythm/timing | yes | ✅ | same strokes: 0.06 s gaps at the start, about 0.5 s apart at the end |
| 3 | Like a stuttering Morse code | rhythm/timing | yes | 🟡 | each gap is the last times rand(1.1, 1.3): a smooth, steadily slowing run with only 10 percent jitter; no clusters or long-short grouping |
| 4 | Repeated at the same pace | rhythm/timing | yes | ✅ | second burst 7.90-10.83 s: 0.10 s gaps growing to 0.5 s, same shape, 2.9 s vs 3.4 s long |
| 5 | Downy and Hairy keep an even beat | contrast | no | — | statement about other birds (the Downy unit shows an even 14 per second) |
Verdict: gaps (1) - minor: no stutter grouping.
Tags: peck-rhythm
Fix: Where `Sphyrapicus.drum`, yardbirds.ts:327 (`gap *= rand(1.1, 1.3)`). What: alternate short and long gaps (for example multiply by 1.1 then add a 0.15 s rest every 2-3 taps). Blast radius: this method only. Effort S.
Shares fix with: none
Sheets: RedbreastedSapsucker-yard-drum.png
Update (2026-12-09, branch pileated-sapsucker): cue is now "Not a smooth roll: an irregular, stuttering drum." Strokes at quick and slow gaps mixed at random; the burst-that-slows shape, "repeated at the same pace" and the Downy/Hairy comparison had no source.

## Band-tailed Pigeon · Walk and peck seeds · `Columbidae.forage` (forage)
Cue: Walks with a steady head-nod, pecking up seeds from the ground as it goes. Compare the stop-and-stab of a robin.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Walks on the ground | motion | no | ✅ | ground gait at 4 u/s, 1.5 s onward; sheet 1.6-7.2 s |
| 2 | With a steady head-nod | motion | yes | 🟡 | `moveOnGround` sets `headThrust` only while it steps (Bird.ts:1325); walking is 4 steps in 6.2 s, each 0.1-0.37 s and 0.4-1.4 u long (1.5-1.87, 3.07-3.17, 4.53-4.77, 5.97-6.33 s), 1.2 s in all; the head is still while it stands and pecks |
| 3 | Pecking up seeds as it goes (peck while walking) | motion | yes | 🟡 | it never pecks while moving: 3 pecks at each halt, 0.4 s apart (1.83, 2.22, 2.58 s; 3.15-4.05 s; 4.75-5.48 s; 6.3-7.07 s), speed 0.8, deep (neck -0.93, pitch -0.28); 7 takes |
| 4 | Compare the stop-and-stab of a robin (it does not stop and stab) | contrast | yes | 🟡 | the drawn rhythm (short step, halt, three stabs) is a stop-and-stab, so the contrast is not visible |
Verdict: gaps (3)
Tags: ground-gait, peck-rhythm
Fix: Where `Columbidae.forage`, yardbirds.ts:444 (currently `moveOnGround(foodSpot(5).x)` then 3 x `peck(1, 0.8)`). What: peck in stride. Add an optional `onStride?: () => Script`-style hook, or simpler a `pecksWhileWalking = n` parameter, to `Bird.moveOnGround` (Bird.ts:1285 area) that every two to three steps dips the head (`poseTo({neck:-0.5, head:-0.9}, 0.08)`) without stopping, and make the walk 3-6 u so the nod shows. Blast radius: moveOnGround is used by every walker; the parameter is opt-in. Effort M. Also log `headThrust` in the trace rows so the nod can be graded numerically.
Shares fix with: Columbidae.feedTogether (Rock Pigeon), Mourning Dove and Rock Pigeon forage (same method), other walk-and-peck birds (gamebirds, doves) in later batches
Sheets: BandtailedPigeon-yard-forage.png, BandtailedPigeon-yard-forage-close.png

## Band-tailed Pigeon · Burst into flight · `Columbidae.clapOff` (clapOff)
Cue: Crouches, then leaves the ground in one explosive takeoff with a noisy clap or whistle from the wings. Doves and pigeons all do it; the sound differs by species.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Crouches first | pose | yes | ✅ | close sheet 1.6 s: crouch 0.5, neck 1.2 held 1.53-1.8 s (0.27 s) |
| 2 | One explosive takeoff | motion | yes | ✅ | trace 1.77-2.17 s: speed 0 to 12.5 u/s in one frame, 37 u/s by 2.17 s (5.5 body lengths per second), wings open at once, alt +0.4 per frame |
| 3 | Noisy clap or whistle from the wings | no-look | no | — | sound; speech text `CLAP-clap-clap! (loud wings)` at the crouch; a dust burst (4 puffs) on the ground at the takeoff |
| 4 | All doves and pigeons do it, sound differs by species | contrast | no | — | statement about other birds |
Verdict: matches
Tags: none
Fix: none
Shares fix with: all Columbidae
Sheets: BandtailedPigeon-yard-clapOff.png, BandtailedPigeon-yard-clapOff-close.png

## Band-tailed Pigeon · Display flight · `Columbidae.displayFlight` (displayFlight)
Cue: Rises in a steep, noisy climb, then spreads the wings and tail and glides down on stiff, motionless wings. A courting bird does this in sight of a mate.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Rises in a steep climb | motion | yes | ✅ | trace 0.2-1.0 s: pitch 0.91 (52 degrees), alt 6.4 to 34 u, 43 u/s |
| 2 | Noisy | no-look | no | — | sound; speech text at the top |
| 3 | Spreads the wings | pose | yes | ✅ | wings open from 0.2 s; flap held at 0.12 from 1.1 s (sheet 1.2-2.2 s) |
| 4 | Spreads the tail | pose | yes | ❌ | tailFan 0 in every row 0-3.6 s; `flightPose` resets `tailFan = 0` each airborne frame (Bird.ts:977) |
| 5 | Glides down on stiff, motionless wings | motion | yes | ✅ | 1.1-2.3 s: flap 0.12 constant, pitch -0.77, alt 38.7 to 11.7, speed 30-40; flapping resumes 2.4 s for the landing |
| 6 | A courting bird does this in sight of a mate | no-look | no | — | no second bird drawn; see Rules questions |
Verdict: gaps (1)
Tags: tail-fan, flight-style, companion
Fix: Where `Columbidae.displayFlight`, yardbirds.ts:464. What: `flyTo` (Bird.ts:801, `FlyOpts {speed, land, glide}`) overwrites `tailFan` every frame (Bird.ts:977), so add an optional `tailFan?: number` to `FlyOpts` that `flightPose` uses instead of 0 (and pass 1 for the glide leg), or run `alongside(..., () => pose.tailFan = 1)`. Blast radius: opt-in; every other flyTo unchanged. Effort M (the FlyOpts change) or S (alongside). Drawing: `drawTail` already fans the tail (drawBird.ts:264).
Shares fix with: Anna's diveDisplay and Selasphorus.shuttle from the pilot (tail fan in flight), pigeon strut, any tail-spreading flight
Sheets: BandtailedPigeon-yard-displayFlight.png

## Band-tailed Pigeon · Feed together in a fruiting tree · `Columbidae.feedTogether` -> `Bird.feedInFlock` -> `Columbidae.forage` (feedTogether)
Cue: The flock settles into a fruiting tree together, climbing about among the branches, sometimes hanging upside down to reach the berries.
(The Patagioenas table entry relabels `feedTogether` and sets `eats: berries`, but `Patagioenas` does not override `feedInFlock` (Bird.ts:537), so each bird runs the ground-walking `Columbidae.forage`.)
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The flock settles into a fruiting tree together | pose | yes | ❌ | first bird: air to ground at 0.8 s, no state change to 18.7 s (rotation 0); sheet 1.7-14.4 s: the whole flock of 12 is a clump at ground level at the shrub and fence, pecking; the first bird's 12 pecks are at x 57-68 on bare ground while the takes (red X) cluster at the shrub's foot |
| 2 | Climbing about among the branches | motion | yes | ❌ | no bird leaves the ground in the sampled run (sheet frames 1.7-14.4 s) |
| 3 | Sometimes hanging upside down to reach berries | pose | yes | ❌ | no rotation other than 0 in the trace; none seen in any frame |
Verdict: gaps (3)
Tags: climb, flock-sync, stance
Fix: Where `Patagioenas` (yardbirds.ts:~513): override `feedInFlock` (the hook at Bird.ts:537, as `forestbirds.ts:944` does for waxwings) to run the `canopyFeed` reach (or `swallowFruit(reach, n)`, Bird.ts:545) so each bird perches in the shrub and reaches. Add `hang: true` for about one reach in four: `reachFor(at, reach, { hang })` (Bird.ts:1833, signature `reachFor(at: Vec, reach: Partial<NumericPose>, { hang = false, bites = 1, hold = 0.7 })`) already swings the bird upside down (rotation +/-pi). Blast radius: Patagioenas only (one species here). Effort M. Depends on: the canopyFeed fixes below (tilt and flap hold), so the flock shows the same pose.
Shares fix with: Patagioenas.canopyFeed (shared reach pose), waxwing/tanager `swallowFruit` flocks
Sheets: BandtailedPigeon-yard-feedTogether.png, BandtailedPigeon-yard-feedTogether-close.png (the close request is ignored for flocks, same framing)

## Band-tailed Pigeon · Wheel around together · `Columbidae.wheelTogether` (wheelTogether)
Cue: The flock lifts off together and circles in tight, synchronized loops, flashing as it turns, before swinging back down to land in a group.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The flock lifts off together | flock-sync (sequence) | no | ✅ | sheet 0.2-0.6 s: the whole flock of 12 airborne within 0.5 s of the first |
| 2 | Circles in tight, synchronized loops | motion | yes | 🟡 | shared 7-point path (yardbirds.ts:481): x swings 61 to 87 to 61 to 83 to 52 over 7 s at alt 10-22, the flock stays compact (sheet 1.6-6.4 s, map); but the turns are U-turns, facing flips in one frame (1.0, 2.0, 3.4, 5.0 s) so it reads as sweeps back and forth, not loops |
| 3 | Flashing as it turns | effect | yes | ❌ | `roll` is never set (it is a squash anyway, drawBird.ts:326), wings keep one colour (`underwing ?? wing`) through every turn; nothing flashes |
| 4 | Swings back down to land in a group | sequence | no | ✅ | 6.4-7.3 s: alt 16 to 0, all land at x 68-72 and stand packed together 8.0-9.0 s |
Verdict: gaps (2)
Tags: flock-formation, wing-pose, flight-style
Fix: Where `Columbidae.wheelTogether` (yardbirds.ts:475) and `Bird.flyAsOne` (Bird.ts:476, `flyAsOne(turns, at, spread, every, squeeze)`). What: (a) flash: give the pigeon `Look.underwing` a pale colour (Pileated already uses `underwing`, `drawBird` reads `k.underwing ?? k.wing`) and, during each turn in `flyAsOne`, set `pose.roll` to about 0.9 (or drive a "bank" that swaps which wing face shows) so the pale side shows for about 0.3 s per turn; (b) make the turn a loop: add a mid-waypoint on the inside of each turn and set `facing` to flip through a body squeeze (turnTo helper, see strut). Blast radius: `flyAsOne` is used by Apodidae.flyTogether and the shorebird wheel (shorebirds.ts:456): a banking flash is wanted there too (sandpipers flash). Effort M. Drawing: drawBird already scales the body by cos(roll); a true bank needs a wing-face swap, L if wanted.
Shares fix with: Calidris/shorebird wheelTogether, Vaux's Swift flyTogether (turn quality), turnTo (strut spin)
Sheets: BandtailedPigeon-yard-wheelTogether.png, BandtailedPigeon-yard-wheelTogether-close.png

## Band-tailed Pigeon · Reach for berries · `Patagioenas.canopyFeed` (canopyFeed)
Cue: A pigeon in the treetop, neck stretched out far and body tilted up, flapping to stay balanced on a thin twig. A ground-feeding dove or town pigeon almost never does this.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | In the treetop | scale/height | no | 🟡 | perch alt 1.9-3.9 u (0.3-0.6 body lengths) in the low berry shrub (food x 45-56); there is no tree with berries in the yard |
| 2 | Neck stretched out far | pose | yes | ✅ | reach pose `neckExt 1.7` (rest 1.0); close sheet 2.4-3.0 s: bill carried well up and forward of the chest |
| 3 | Body tilted up | pose | yes | ✅ | pitch 0.70 during each reach (1.5-1.7, 2.6-2.8, 4.0-4.2 s) vs resting 0.30 |
| 4 | Flapping to stay balanced | motion | yes | 🟡 | wings open with flap amplitude about 0.5 (-0.49 to 0.40) for only 0.3-0.4 s per reach, then wings fold (1.8 s, 2.9 s, 4.3 s) while the bird is still holding the pose |
| 5 | On a thin twig | scene-object | no | 🟡 | state perch at the shrub crown but no twig is drawn under the feet in any frame (1.4-5.0 s) |
| 6 | A ground dove or town pigeon almost never does this | contrast | no | — | statement about other birds |
Verdict: gaps (3)
Tags: wing-pose, scene-object, stance
Fix: Where `Patagioenas.canopyFeed`, yardbirds.ts:511 (the `alongside` callback sets `flap = sin(time*9)*0.5`, then `wings = 'folded'` at the end of each pass). What: raise amplitude to about 0.9, keep `wings = 'open'` for the whole `reachFor` hold (move the fold to after `hold`), and add a second wing-beat at the end. Blast radius: this method. Effort S. Twig: draw a short thin twig under a bird in state perch inside a shrub (`drawWorld`, from the `perches` list), Effort M, shared with other shrub perchers.
Shares fix with: Patagioenas.feedTogether (shared reach), waxwing/tanager reaches
Sheets: BandtailedPigeon-yard-canopyFeed.png, BandtailedPigeon-yard-canopyFeed-close.png

## Rock Pigeon · Feed as a flock · `Columbidae.feedTogether` -> `Bird.feedInFlock` -> `Columbidae.forage` (feedTogether)
Cue: The flock walks and pecks together for fallen seed, heads bobbing, and claps up all at once when startled.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Walks and pecks together for fallen seed | motion | yes | 🟡 | flock of 12 lands at the seed patch (1.4-2.8 s) and pecks as a clump (14 takes, sheet 4.2-11.4 s); first bird walks only 4 short steps (0.4-1.4 u) between 3-peck stops (pecks at 2.28, 2.75, 3.23; 4.4, 4.77, 5.22 s ...) |
| 2 | Heads bobbing | motion | yes | 🟡 | nod only inside the short steps (see forage unit); heads are still while pecking |
| 3 | Claps up all at once when startled | motion | yes | ❌ | no startle in the 17.8 s run: the flock never lifts together after landing; `Bird.feedTogether` (Bird.ts:525) has no startle path |
Verdict: gaps (3)
Tags: flock-sync, ground-gait, takeoff-landing
Fix: Where `Columbidae`: override `feedInFlock` (Bird.ts:537) to do the forage and then, after about 6-10 s, have the whole flock run `clapOff`'s takeoff (yardbirds.ts:453) in the same frame (a flock-wide trigger: the first bird to "see" a threat sets a flag on `Flock` that every flockmate checks each frame during feedInFlock; `world.startle` exists for hunters). Blast radius: other `feedTogether` flocks would not change unless they opt in (geese, sparrows could reuse it). Effort M-L (new Flock signal). Depends on: walk-and-peck fix for the bobbing.
Shares fix with: Columbidae.forage (walk-and-peck), Canada Goose/House Sparrow flock feed, clapOff
Sheets: RockPigeon-yard-feedTogether.png, RockPigeon-yard-feedTogether-close.png

## Rock Pigeon · Strut and bow · `Columba.strut` (strut)
Cue: A male puffs his throat, fans his tail, bows low and spins on the spot, cooing, and follows the female around. A dove does not do this on the ground.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Puffs his throat | pose | yes | ❌ | pose sets neck 1.2 and `neckExt 1.3`, but the drawing has no throat swell (drawBird throat is a fixed colour patch, drawBird.ts:224); close sheet 1.0-3.4 s the neck just lengthens |
| 2 | Fans his tail | pose | yes | ✅ | tailFan 1, tailAngle 0.5 from 1.0 s to 4.1 s; fan wedge visible on every close-sheet frame |
| 3 | Bows low | pose | yes | 🟡 | at each turn pitch dips 0.40 to -0.24 and back in 0.3 s (1.9-2.2 s, 3.0-3.3 s), crouch 0: a 14 degree nod, not low |
| 4 | Spins on the spot | motion | yes | 🟡 | `facing` flips between 1 and -1 in one frame at 1.9 s and 3.0 s: three half-turn pops, no turning drawn; the bird also walks about 3 u between turns (1.3-1.8, 2.5-2.9, 3.6-4.1 s) |
| 5 | Cooing | no-look | no | — | sound; text `coo-roo-c'too-coo` |
| 6 | Follows the female around | sequence | no | ❌ | no female drawn; it walks 3 u each way |
| 7 | A dove does not do this on the ground | contrast | no | — | statement about other birds |
Verdict: gaps (4)
Tags: stance, tail-fan, bill-pose, ground-gait, companion
Fix: Where `Columba.strut`, yardbirds.ts:584. What: (a) throat puff: a pose field `throat` (0..1, new in `Pose`, Bird.ts:38) that scales a throat ellipse in `drawHead` (drawBird.ts:200 already draws a pouch below the bill with `Look.pouch`; reuse that path with `p.throat` and the species' neck colour), set to 1 here; effort M-L. (b) Spin: add `Bird.turnTo(dir)` that narrows the body (scale x to 0.15 over 0.08 s, flip `facing`, widen) so a flip reads as a turn, and do two flips in a row for a full spin; effort M, shared with pivots (hummingbird pivot in the pilot ledger). (c) Deeper bow: `pitch -0.7, crouch 0.3` for 0.3 s; effort S. (d) Female: see Rules questions. Blast radius: Columba only; `turnTo` would change look of every bird that flips `facing` through it (opt-in).
Shares fix with: pilot Anna's pivot (turnTo), Eurasian Collared-Dove perchCoo (throat swell), Sharp-tailed/Ruffed Grouse displays in later batches
Sheets: RockPigeon-yard-strut.png, RockPigeon-yard-strut-close.png

## Eurasian Collared-Dove · Coo from a high perch · `Streptopelia.perchCoo` (perchCoo)
Cue: Sits high on a treetop or post and bows forward on each coo, tail spread and throat swelling. The song is a steady three-note phrase repeated for minutes.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sits high on a treetop or post | scale/height | no | 🟡 | `toPerch(['treetop','post','branch'], 'far')` chose the fence post at alt 6 (0.9 body lengths); yard treetops are 25-40 u; stands on the fence all 8 s |
| 2 | Bows forward on each coo | pose | yes | 🟡 | each coo: pitch 0.30 to 0.05 (14 degrees) for 1.1 s with neckExt 1.2 (0.6-1.2, 2.7-3.6, 5.4-6.3 s); the bow is a level-out, not a dip forward; one bow per phrase |
| 3 | Tail spread | pose | yes | ✅ | tailFan 0.7 during each coo (0.6-1.2 s etc.); fan visible in sheet 0.8 s and 2.6 s |
| 4 | Throat swelling | pose | yes | ❌ | only `beakOpen 0.4` is set; no throat change drawn |
| 5 | A steady three-note phrase repeated for minutes | rhythm/timing | yes | 🟡 | one `say('koo-KOO-kook')` and one hold per cycle, 3 cycles about 2.7 s apart, then it stops at 8 s; no three-pulse beat in the pose (and no head turns during a coo, only between) |
Verdict: gaps (4)
Tags: stance, bill-pose, timing
Fix: Where `Streptopelia.perchCoo`, yardbirds.ts:650. What: (a) three pulses per phrase: for each coo do three short bows (`pitch 0.05` for 0.2 s, back to 0.3 for 0.1 s) with the middle one deeper and `beakOpen` pulsing, then a 1 s rest; effort S. (b) Deeper bow: pitch -0.2; effort S. (c) Throat swell: `throat` pose field (see strut); effort M-L. (d) Height: prefer the highest perch (the `treetop` kind, `findPerch(..., 'far')` may pick any); S. Blast radius: this method; throat field opt-in.
Shares fix with: Columba.strut (throat), Mourning Dove song (other batches)
Sheets: EurasianCollaredDove-yard-perchCoo.png

## Mourning Dove · Sunbathe · `Zenaida.sunLean` (sunLean)
Cue: Tips over onto one side on open ground, one wing lifted and the feathers fluffed, and stays like that for a minute with the eyes half shut. It can look injured; it is not.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | On open ground | pose | no | ✅ | lands at 0.67 s, state ground at x=71 |
| 2 | Tips over onto one side | pose | yes | 🟡 | `roll 0.6` is drawn as a vertical squash (drawBird.ts:326, `scale(1, cos(roll))`, 0.83), plus crouch 0.4; rotation 0, pitch 0.3 in the trace: the bird squats, it does not tip |
| 3 | One wing lifted | pose | yes | ⛔ | wings open, flap -0.6: the visible wing hangs down in front of the body, below the back (close sheet 1.0-5.2 s); lifted would be positive flap |
| 4 | Feathers fluffed | pose | no | ❌ | no fluff field; outline is unchanged from standing |
| 5 | Stays like that for a minute | rhythm/timing | no | 🟡 | held 1.2-5.2 s (about 4 s, `wait(rand(3,5))`) |
| 6 | Eyes half shut | pose | yes | ❌ | the eye is always a full open circle (drawBird.ts:253) |
| 7 | It can look injured; it is not | no-look | no | — | interpretation |
Verdict: gaps (5)
Tags: stance, wing-pose, timing
Fix: Where `Zenaida.sunLean`, yardbirds.ts:718 (`poseTo({ roll: 0.6, flap: -0.6, crouch: 0.4 }, 0.5)`). What: (a) tip: set `rotation` to about 0.5 toward the camera-facing side (whole-bird rotation about the feet) with `crouch 0.5`, instead of relying on roll; effort S, but check that the legs still read as planted (`rotation` is used for clinging, drawBird rotates the whole figure); (b) lifted wing: `flap` about +0.9 (up) and `wings 'open'`; effort S; (c) fluff and half-shut eye need two new pose fields, `fluff` (0..1, body ellipse x1.15 with a ragged outline) and `eyeShut` (0..1, draw the eye as an arc/line, drawBird.ts:253); effort M each. Blast radius: the pose fields are opt-in; sunLean is Zenaida-only. Depends on: none.
Shares fix with: Northern Flicker/other sunning birds in later batches, Nighthawk roostStill (eyeShut)
Sheets: MourningDove-yard-sunLean.png, MourningDove-yard-sunLean-close.png

## Vaux's Swift · Fly as a flock · `Apodidae.flyTogether` (flyTogether)
Cue: Often seen in flocks, coursing back and forth over a good feeding area in fast, fluttery, stiff-winged flight. There is no takeoff or landing to watch for: swifts can't perch on a twig, and at rest they cling to an upright surface, such as the inside of a hollow tree.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | In a flock | flock-formation | no | ✅ | flock of 18 stays together across 6.3 s |
| 2 | Coursing back and forth | motion | yes | ✅ | first bird x 35 -> 71 (1.2 s) -> 48 (2.4 s) -> 70 (3.3 s) -> 51 (4.5 s) -> 72 (6.0 s), five legs; map shows the zigzag |
| 3 | Over a good feeding area | scene-object | no | 🟡 | the swarm (grey dots) sits at y 12-17; the flock courses at alt 20-40, above it, and nothing in the behavior links them (sheet 1.2 s) |
| 4 | Fast | scale/height | no | ✅ | speed 21-48 u/s (4-10 body lengths per second) |
| 5 | Fluttery, stiff-winged flight | motion | yes | 🟡 | fluttery: yes, flap at about 10 per second (3-frame cycle); stiff: no, flap amplitude is the full +/-0.87 on both wings together |
| 6 | No takeoff or landing | sequence | yes | ✅ | state air for the whole run; the flock joins airborne (`joinNear`, yardbirds.ts:~839); no landing |
| 7 | They can't perch on a twig, cling to upright surfaces at rest | no-look | no | — | not shown anywhere |
Verdict: gaps (2)
Tags: flight-style, wing-pose, flock-formation
Fix: see the swift hawkInsects unit: shallow flap amplitude and alternating wings fixes live in `Bird.flightPose` and `drawBird`. Where for the feeding area: `Apodidae.flyTogether` (yardbirds.ts:878) takes `y` from `f.area` centre: lower the course to the swarm band (`y ~ 14-22`) so the flock passes over the dots. Effort S.
Shares fix with: Apodidae.hawkInsects, roostDrop, fly, call (all use the same flapping wing)
Sheets: VauxsSwift-yard-flyTogether.png, VauxsSwift-yard-flyTogether-close.png (close ignored for flocks)

## Vaux's Swift · Fly to a new spot · `Apodidae.fly` (fly)
Cue: It never lands on a wire or branch: any swift you see at rest on one is a swallow. A swift flies the whole time it is in view.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Never lands on a wire or branch | sequence | yes | ✅ | trace: state air in every row, no events; `settle()` is empty (yardbirds.ts:~846) so no behavior brings it down |
| 2 | Any swift seen at rest on one is a swallow | contrast | no | — | statement about another bird |
| 3 | Flies the whole time it is in view | sequence | yes | ✅ | the bird is spawned airborne and every swift sheet in this batch (fly, forage, preen, call, flyTogether, roostDrop) shows state air throughout |
Verdict: matches
Tags: none
Fix: none
Shares fix with: Apodidae.call (identical flight, `flyTo(airSpot, land false)`)
Sheets: VauxsSwift-yard-fly.png

## Vaux's Swift · Hawk insects · `Apodidae.hawkInsects` (forage)
Cue: Continuous flight at all heights, in long loops with sudden turns. The wings are bowed and stiff and seem to flicker alternately, not beat together. A swallow flaps and glides on a more relaxed rhythm.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Continuous flight | motion | yes | ✅ | state air all 3.8 s; flap continuous, with 0.1 s pauses at 1.43-1.5 and 2.1 s |
| 2 | At all heights | scale/height | no | 🟡 | alt 13.3-29.1 (2.7-6 body lengths, ceiling 48); the catches are at the swarm band y 12-17 and airSpot picks y 14-44 |
| 3 | Long loops with sudden turns | motion | yes | ✅ | close sheet: map shows loops (radius about 4-6 u) and sharp reversals; pitch swings -0.56 to 1.04; facing flips at 1.3, 2.7 s etc.; 6 catches |
| 4 | Wings bowed | pose | yes | ❌ | `drawWing` is one quadratic blade, no bow (drawBird.ts:139) |
| 5 | Wings stiff | pose | yes | ⛔ | flap goes -0.87 to +0.87 every 0.1 s: a full-amplitude beat; close sheet 0.6-3.8 s shows a long dark blade swinging from vertical to hanging |
| 6 | Flicker alternately, not beat together | motion | yes | ⛔ | near and far wing are drawn from the same `p.flap` (drawBird.ts:349 and 398): they always move together |
| 7 | A swallow flaps and glides on a more relaxed rhythm | contrast | no | — | statement about another bird |
Verdict: gaps (4)
Tags: wing-pose, flight-style
Fix: Where `drawBird.ts:339-398` (`drawWing(ctx, color, a, b, span, flap)`, signature at drawBird.ts:139). What: (a) alternate wings: add `Pose.flapFar` (default = `flap`), draw the far wing (the `underwing` pass at 349) with `flapFar`, and in `Apodidae` override `adjustFlightPose` (called from `flyTo`, Bird.ts:975) to set `flapFar = -flap`; (b) stiffness: a species `flapAmp` (swift about 0.3, in FlightProfile or Look) multiplying `p.flap` in `flightPose` (Bird.ts:~965 `p.flap = sin(...)`); (c) bowed wings: a `Look.wingShape: 'bowed'` option in `drawWing` that adds a control-point bend (swifts and nighthawk long wings). Blast radius: all opt-in with defaults identical to today; Apodidae, Caprimulgidae and maybe swallows adopt. Effort M (a+b), M (c). (d) heights: in `hawkInsects` (yardbirds.ts:889) pick airSpot y from the full 8-44 range, S.
Shares fix with: Swift flyTogether, roostDrop, call, fly, preen; Common Nighthawk hawkInsects (irregular wings); swallows
Sheets: VauxsSwift-yard-forage.png, VauxsSwift-yard-forage-close.png

## Vaux's Swift · Glide · `Apodidae.preen` (preen)
Cue: Wings set, held in a shallow V, coasting. Swifts do not preen or call from a perch because they have none, so the only pause in the flicker is the glide.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Wings set (not beating) | pose | yes | ✅ | flap 0.12 constant 0.2-1.6 s; wings open |
| 2 | Held in a shallow V | pose | yes | 🟡 | side view: wing edge-on slab slightly above the back (flap 0.12 draws a lift of 0.14 span); a V cannot be told from a flat wing, and `drawWing` forces a minimum thickness (drawBird.ts:141) |
| 3 | Coasting | motion | yes | 🟡 | speed 35 u/s constant and alt rises 29 to 34 over 1.6 s: a straight flat glide with no sink or slowing (`flyTo(... glide true)`) |
| 4 | The only pause in the flicker is the glide | sequence | no | ✅ | the behavior is a 1.6 s glide with no beats (1 sign change in flap); every other swift behavior flaps |
| 5 | Swifts do not preen or call from a perch | no-look | no | — | negative statement |
Verdict: gaps (2) - minor.
Tags: wing-pose, flight-style
Fix: Where `Apodidae.preen`, yardbirds.ts:873 (`flyTo(airSpot, {land:false, glide:true})`). What: add a gentle sink (flyTo's glide uses `sink = 7*(1-glide)` for non-landing, Bird.ts:809) and a small V: `Look.dihedral` or a fixed `flap` of 0.3 for swifts. Blast radius: Apodidae. Effort S.
Shares fix with: Apodiformes flight in other batches
Sheets: VauxsSwift-yard-preen.png, VauxsSwift-yard-preen-close.png

## Vaux's Swift · Call · `Apodidae.call` (call)
Cue: Thin chipping and twittering given in flight, often by pairs or groups. Listen for it overhead before you find the bird.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Given in flight | pose | no | ✅ | state air throughout; `say` then a normal flight (identical to the fly unit) |
| 2 | Thin chipping and twittering | no-look | no | — | sound |
| 3 | Often by pairs or groups | no-look | no | — | not drawn; the cue is about the sound |
| 4 | Listen for it overhead before you find the bird | no-look | no | — | instruction |
Verdict: matches
Tags: none
Fix: none
Shares fix with: Apodidae.fly
Sheets: VauxsSwift-yard-call.png

## Vaux's Swift · Roost circle · `Apodidae.roostDrop` (roostDrop)
Cue: At dusk the birds gather in circling flocks above a hollow tree or chimney and drop into it one after another, wings held up. They roost clinging to the inside wall, never on a branch.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | At dusk | no-look | no | — | the scenes have no time of day |
| 2 | Gather in circling flocks | motion | yes | 🟡 | `soarCircles` (Bird.ts:982) seen edge-on: first bird swings x 36-56 at constant alt 21-24 (speed falls to 1-4 u/s at each end, 15 mid-way): a back-and-forth glide that reads as a line, not a circle; the flock of 18 stays together (sheet 0.6-8.4 s) |
| 3 | Above a hollow tree or chimney | scene-object | yes | 🟡 | the circle is centred x=46 (yardbirds.ts:898), the snag stand-in is at x=32; no hollow, opening or chimney is drawn |
| 4 | Drop into it one after another | sequence | yes | ❌ | 8.7-9.4 s: the bird flies to (32, 34) then (44, 28) (yardbirds.ts:899-900), dips to alt 15 and climbs out; nobody enters or disappears |
| 5 | Wings held up | pose | yes | 🟡 | during the circle flap 0.7 (raised) at 4.5-5.7 and 7.5-8.4 s, down to -0.19 in between; on the drop leg it is flapping at -0.87 |
| 6 | Roost clinging to the inside wall, never on a branch | no-look | no | — | the roost itself is not shown |
Verdict: gaps (3)
Tags: circling-soar, scene-object, wing-pose, flock-sync, takeoff-landing
Fix: Where `Apodidae.roostDrop`, yardbirds.ts:895, and `Bird.soarCircles` (Bird.ts:982, `soarCircles(seconds, center, radius)`). What: (a) draw a dark opening at the top of the snag (a `Habitat.props` entry or a flag on the `Trunk`, `hollow: {y}`); (b) centre the circles over it (`soarCircles(8, {x: snag.x + 4, y: 34}, 10)`); (c) the drop: each bird dives to the opening with wings up (`pose.flap = 0.8`, pitch -1.2 through an `alongside` callback), staggered by `f.delay(this)`, and then is hidden (a `Bird.hidden` flag the renderer skips, restored when the behavior ends). (d) to make the circle read as a circle, give the orbit a depth cue: `soarCircles` could modulate `pos.y` by +/-0.15 radius over the orbit and scale the bird size slightly (near side larger). Blast radius: soarCircles is shared with hawks, gulls and vultures (raptors.ts:499, 547; waterside.ts:57, 473; passeriformes.ts:288): the vertical wobble would change them all, a wanted improvement; test code that requires every bird visible must allow `hidden`. Effort L (hidden state and hollow). Depends on: none.
Shares fix with: kettling raptors and vultures (circle drawing), any bird that disappears into a cavity (swallows, wrens in later batches)
Sheets: VauxsSwift-yard-roostDrop.png, VauxsSwift-yard-roostDrop-close.png (close ignored for flocks)

## Common Nighthawk · Hawk insects · `Caprimulgidae.hawkInsects` (forage)
Cue: Erratic and high, in loose bounding turns on long, pointed, slightly bent wings. Wings are quicker and more irregular than a gull's, and the bird twists to chase each insect.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Erratic | motion | yes | ✅ | pitch swings -0.52 to 1.05; facing flips at 1.6, 2.6, 2.8, 4.0, 4.8 s; 7 catches in 5.6 s |
| 2 | High | scale/height | yes | 🟡 | alt 6 (perch) to 27 at most, loops at 13-21 (2-4.5 body lengths, stage top 51); the swarm band is y 12-17 |
| 3 | Loose bounding turns | motion | yes | ✅ | close sheet 1.4-5.0 s: wide loops (radius about 5 u) between sweeps; flyTo with wide turn radius |
| 4 | Long, pointed, slightly bent wings | pose | no | 🟡 | long, pointed blade (wingSpan 2.3); no bend (drawWing quadratic) |
| 5 | Wings quicker and more irregular than a gull's | rhythm/timing | yes | ❌ | flap is a clean sine at about 5 per second, same amplitude +/-1 for every beat from 0.6 to 3 s (frame values -0.5, 0.5, 1.0, 0.5, -0.5, -1.0 repeating); no irregular gaps or varied amplitude |
| 6 | Twists to chase each insect | motion | yes | ✅ | before each take pitch jumps by about 1.2 rad in 0.2 s and the bird turns (1.4-1.6 s, 2.6-2.8 s, 3.6-3.8 s) |
Verdict: gaps (3)
Tags: flight-style, wing-pose, dive-height
Fix: Where `Caprimulgidae.hawkInsects`, yardbirds.ts:1002, and `Bird.flightPose` (Bird.ts:~965). What: irregular beat: add `FlightProfile.flapJitter` (0..1) that modulates the flap phase and amplitude each cycle (`p.flap = amp(t) * sin(phase(t))` with amp varying 0.5-1 and 0.1-0.2 s hovers at random), set about 0.5 for nighthawks; height: choose the sweep y from 25-45 (yardbirds.ts:1004 `rand(22, 42)` is already high but `preySpot` pulls it to the swarm band at 12-17: either move the nighthawk's swarm up in `food.ts` or let it climb between catches); bent wings as in the swift unit (`Look.wingShape`). Blast radius: opt-in. Effort M.
Shares fix with: Vaux's Swift hawkInsects (alternation, bowed wings), swallows and kites later
Sheets: CommonNighthawk-yard-forage.png, CommonNighthawk-yard-forage-close.png

## Common Nighthawk · Roost on a branch · `Caprimulgidae.roostStill` (roostStill)
Cue: Sits lengthwise along a limb, not across it as other birds do, eyes nearly shut. It is nearly invisible and almost never seen this way.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sits lengthwise along a limb | pose | yes | ✅ | perched on the fence rail (a horizontal rail drawn left to right) with the body horizontal (pitch 0.05), crouch 0.5, neck 0.6: along the rail (close sheet 0.7-4.6 s); the rail is a fence, not a limb |
| 2 | Not across it as other birds do | contrast | yes | 🟡 | the same pose every perched bird uses (`toPerch`, rotation 0): in a side view across and along cannot be told apart, so the contrast is invisible |
| 3 | Eyes nearly shut | pose | yes | ❌ | the eye is a full circle throughout (drawBird.ts:253); no pose field |
| 4 | Nearly invisible, almost never seen | no-look | no | — | camouflage / rarity |
Verdict: gaps (2)
Tags: stance, scene-object
Fix: (a) eyes: new `Pose.eyeShut` (0..1) in `Pose` (Bird.ts:38), drawn as a thin arc instead of the eye disc at drawBird.ts:253, set 0.8 in `roostStill` (yardbirds.ts:1010); effort M (new field plus drawing). (b) lengthwise: show the contrast by perching on a limb drawn end-on or diagonal (`findPerch(['branch'])` picks the fence post here because of `perches: ['branch','post']`): restrict to `branch` and add a `Pose.across` flag for ordinary perchers that draws a short foreshortened body (cos of a yaw angle) when sitting across; effort L. Blast radius: `across` would affect every perched bird, risky; prefer to leave 2 as a Rules question.
Shares fix with: Mourning Dove sunLean (eyeShut), any dozing/roosting bird (owls, nightjars)
Sheets: CommonNighthawk-yard-roostStill.png, CommonNighthawk-yard-roostStill-close.png

## Common Nighthawk · Booming dive · `Chordeiles.boomDive` (boomDive)
Cue: The male climbs high, folds the wings and falls steeply, then turns up at the bottom with a deep whoosh from the wing feathers. The bird is a dot at the top of the dive, so watch the sky.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Climbs high | scale/height | yes | ✅ | trace 0.3-1.9 s: pitch 0.95, alt 6 to 46 u (7.7 body lengths; stage top 51) |
| 2 | Folds the wings | pose | yes | ⛔ | wings open and flapping (flap +/-0.5, 0.12) through the whole dive 2.0-2.8 s while speed rises 29 to 53 u/s; close sheet 2.2-2.8 s shows the full wing blade out |
| 3 | Falls steeply | motion | yes | ✅ | 2.1-2.8 s: pitch -0.78 (45 degrees), alt 45 to 12 in 0.8 s; steeper than the climb is long |
| 4 | Turns up at the bottom | motion | yes | ✅ | 2.8-3.0 s: pitch -0.8 to -0.16 to 0.52, lowest alt 11.6, climbing again at 33-47 u/s |
| 5 | A deep whoosh from the wing feathers | no-look | no | — | sound; text `BWOOOM` only |
| 6 | The bird is a dot at the top of the dive | scale/height | no | 🟡 | the camera follows, so at alt 46 the bird is full size (close sheet 1.9-2.0 s); as in the pilot, a pale fade or smaller draw at the top would be needed |
| 7 | So watch the sky | no-look | no | — | instruction |
Verdict: gaps (2)
Tags: wing-pose, dive-height, flight-style
Fix: Where `Chordeiles.boomDive`, yardbirds.ts:1033 (`flyTo({x(20), 14}, {land:false, speed:2.2})`). What: add `FlyOpts.fold?: boolean` to `flyTo` (Bird.ts:801; `FlyOpts` at Bird.ts:77) so `flightPose` sets `wings 'folded'` and stops the flap while it is true; pass it for the dive leg only, and let the pull-up leg unfold. `Pose.wings` already has 'folded' and `drawBird` draws the folded ellipse, so no drawing change (check a folded swept shape reads in flight; L if a swept-back wing outline is wanted). Blast radius: opt-in; stoops and plunge dives (Peregrine, Merlin, Osprey, terns in the pilot and other batches) can use it. Effort M. Dot at the top: see Mechanisms.
Shares fix with: pilot Anna's diveDisplay, falcon stoops, plunge-divers (folded wings), hummingbird diveDisplay
Sheets: CommonNighthawk-yard-boomDive.png, CommonNighthawk-yard-boomDive-close.png

## Rules questions

1. **A mate or female drawn in a display** (Band-tailed Pigeon displayFlight "in sight of a mate"; Rock Pigeon strut "follows the female around"). The rules draw other birds only when a behavior cannot happen without one. The strut's follow cannot be seen without one; the display flight can be (a solo bird does the glide). Allow a female companion in `strut`, or accept the claim as no-look and drop the follow? Units: Rock Pigeon strut; Band-tailed Pigeon displayFlight (claim 6).
2. **A hollow tree or chimney in the yard for swifts** (roostDrop: "drop into it", "clinging to the inside wall"). Needs a new scene object (an opening on the snag at x=32) and a bird that disappears into it. Units: Vaux's Swift roostDrop.
3. **A hole cut into the trunk by the Pileated** (excavate: "holes this big, squared off"). A trunk that changes while a behavior runs; fine under "food comes back when the behavior ends" if the hole is removed at the end, but it is a new kind of scene state. Units: Pileated excavate. (The sapsucker's square wells could ride on the same mechanism.)
4. **A real fruiting tree vs the low berry shrub** (Band-tailed Pigeon canopyFeed "in the treetop", feedTogether "fruiting tree"). The yard's only berries are on the low shrub (food x 45-56, y about 6). Add berries to the big tree's crown so pigeons reach them high up, or accept the shrub? Units: Band-tailed Pigeon canopyFeed, feedTogether.
5. **Time compression of "stays for a minute"** (Mourning Dove sunLean holds 4 s; other long rests such as roostStill 3-5 s, perchCoo "for minutes"). Is a few seconds acceptable for cues that say minutes? Units: sunLean, perchCoo, roostStill.
6. **Contrast with other birds as a drawn thing**: "across a limb as other birds do" (nighthawk roostStill) cannot show in a side view. Accept as no-look? Units: Common Nighthawk roostStill (claim 2).
7. **Stalks that bend under a Hairy** (Downy stemProbe): needs the stalk to flex under weight; confirm it is wanted for the contrast claim. Units: Downy stemProbe (claim 2).

## Mechanisms

- **Alternating wing flicker and stiff amplitude** (swift family): `drawBird.ts` draws the far wing with the same `flap` as the near wing (drawBird.ts:349 and 398). A `Pose.flapFar` and a species `flapAmp`, set from `adjustFlightPose`, fixes Vaux's Swift forage, flyTogether, roostDrop, fly, call and would also serve swallows. Units: 5 of mine.
- **Folded wings in a dive** (`FlyOpts.fold`): boomDive here, plus the pilot's diveDisplay and every stoop and plunge in other batches. `Pose.wings` already has 'folded'; flightPose just never selects it mid-dive.
- **Tail fan in flight** (`FlyOpts.tailFan`): `flightPose` zeroes `tailFan` each frame (Bird.ts:977), so no flying behavior can fan the tail; displayFlight here, the pilot's hummingbird displays, Rock Pigeon strut is on the ground and unaffected.
- **Body-state pose fields** `throat` (swell), `fluff`, `eyeShut`: absent from `Pose` (Bird.ts:38) and `drawHead` (drawBird.ts:178-254). Needed for Rock Pigeon strut, collared dove perchCoo, Mourning Dove sunLean, nighthawk roostStill; I expect owls, nightjars, grouse and many songbirds (throat puffing, fluffed roosting) to need them too.
- **`Bird.turnTo(dir)`**: flips of `facing` are one-frame pops (strut spin, wheelTogether turns, the pilot's hummingbird pivot). A short body squeeze through the flip fixes all of them.
- **Walk-and-peck in stride**: `moveOnGround` has no way to dip the head while moving, and `headThrust` is only set while stepping. Needed by pigeons and doves here, probably gamebirds and sparrows elsewhere. The trace does not log `headThrust`, which made the nod hard to grade; add it to the trace rows.
- **Tongue**: no tongue in `drawBird`; sapsucker lick here, flicker ants and hummingbird feeding elsewhere.
- **Trunk and scene changes**: holes cut in a trunk (Pileated), an opening in a snag (swift roost), a twig under a perched pigeon, bending seed stalks (Downy). Each is a small new scene feature; a `Trunk.holes` list covers the first two.
- **`World.burst` speed**: `burst()` has fixed speeds; a multiplier lets "chips fly several feet" without touching other callers.
- **Flock-wide signal** (startle): the Rock Pigeon "claps up all at once" and any flock cue that needs every bird to react in the same frame needs a `Flock` trigger; none exists.
- **Camera and "a dot at the top"**: same as the pilot, the camera follows the bird so a bird that climbs to the stage top is still drawn full size.
