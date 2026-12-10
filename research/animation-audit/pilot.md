# Pilot ledger (batch `pilot`, 9 units)

Sheets are in `notes/anim-audit/sheets/pilot/` (plain `--all`), `.../close/` (`--close`) and `.../burst/` (`--burst`).
Every run is unseeded, so the times quoted come from the sheet named in each unit; a re-run shifts them by a few tenths and
sometimes changes the route (perch choice). Where that matters I give a rate over several runs.
Scale used for heights: stage top is 51 units; Anna's is 4.76 units long, Rufous about 4.3, Downy 5.33, Flicker 6.47, Brown Pelican 10.61.

## Anna's Hummingbird · Feed at flowers · `Trochilidae.hoverFeed` (forage)
Cue: Arrives fast and stops dead with no slowing. Hangs motionless, bill in the flower, then backs straight out in reverse before pivoting to the next one. Nothing else flies backward.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Arrives fast | rhythm/timing | no | ✅ | forage sheet 3.0-3.3 s: horizontal speed 7 -> 13 -> 18 -> 23 u/s (about 5 body lengths/s) over 0.2 s |
| 2 | Stops dead with no slowing | rhythm/timing | yes | ✅ | trace 3.20-3.33 s: speed 22.9 -> 13.1 -> 0 in two frames; same at 0.33 s (11.1 -> 3.7 -> 0) and 5.33 s |
| 3 | Hangs motionless | pose | yes | ✅ | trace 0.40-0.67 s and 1.0-2.33 s: x and y constant to 0.01 u, pitch 0.45, wings open and beating (flap strobes -0.87/0/0.87) |
| 4 | Bill in the flower | pose | yes | ✅ | close sheet 1.0 s and 6.3 s: bill tip on the bloom, red X (take) on the flower; takes at (43.5, 8), (48, 11), (56, 7.5) match the bloom sites |
| 5 | Backs straight out in reverse | motion | yes | ✅ | trace 2.40-2.73 s: x +3.8 u (0.8 body lengths) while facing -1, y +0.3, pitch constant 0.45; meta `backward` is 0 only because the sheet counts backward on foot/water, not in air |
| 6 | Pivots to the next flower | motion | no | 🟡 | trace 2.87 -> 2.93 s: facing flips -1 -> 1 in one frame (and back at 3.27 s on arrival, 5.67 s with a pitch -0.4 dip): a snap, no turn drawn |
| 7 | Nothing else flies backward | contrast | no | — | statement about other birds; nothing in this animation to grade. No other hummingbird behavior here moves tail-first (shuttle faces its direction of travel) |
Verdict: gaps (1) - minor: the pivot is a snap.
Fix: add a short turn to `Bird.hoverFor`/a `turnTo(dir)` helper (flip `facing` through a 0.08 s narrowing of the body) so every hovering bird pivots visibly.
Shares fix with: shuttle (turn at each end), diveDisplay (turn at the top), any hover-and-turn (kestrel, Osprey, terns).
Sheets: AnnasHummingbird-yard-forage.png, close/AnnasHummingbird-yard-forage.png, burst/AnnasHummingbird-yard-forage.png (2.2-4.0 s), traces beside each

## Anna's Hummingbird · Dive display · `Trochilidae.diveDisplay` (diveDisplay)
Cue: Climbs until it is a speck, then dives in a J and pulls up right over its audience. The sound at the bottom is made by the tail feathers.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Climbs (steeply, straight up) | motion | yes | ✅ | sheet 2.2-3.0 s: pitch 1.02 (nose up), alt 32 -> 48 u in 0.6 s |
| 2 | Climbs until it is a speck | scale/height | yes | 🟡 | peak alt 48 u (10 body lengths, stage top 51); the camera follows so the bird stays full size; only a pale fade at the top of the frame (3.0 s, 7.2 s; burst 4.1 s). On the map the path is tall but the bird is not a speck |
| 3 | Dives | motion | yes | ✅ | sheet 3.1-3.8 s: pitch -1.06, alt 47.9 -> 9.5 u in 0.7 s (about 58 u/s), faster than the climb (26 u/s) |
| 4 | The dive is a J (curve at the bottom, not a straight line) | motion | yes | 🟡 | descent is a straight line at constant pitch -1.06 with no acceleration; curve is a quick hook at the top (pitch 0.83 -> -1.06 in 0.3 s) and a 0.15 s pull-out at the bottom (3.8-4.0 s: pitch -1.06 -> 0 -> 0.98). Map shows the bottom as a closed loop that then runs back at alt 13-14 |
| 5 | Pulls up right over its audience | pose | yes | ✅ | 3.8-3.9 s: lowest point alt 6.9 u about 1.5 u in front of the shrub it faces; sheet frame 3.8 s shows it over the bush |
| 6 | The sound at the bottom | no-look | no | — | sound; the `TEWK!` speech text is the only trace |
| 7 | ...made by the tail feathers (tail spread/flared at the bottom) | pose | no | ❌ | `tailFan` is never set in `diveDisplay`; 3.8 s frame shows the normal tail |
Verdict: gaps (3)
Fix: in `Trochilidae.diveDisplay` ease the descent (speed ramp, curve through the bottom with a mid waypoint) and set `tailFan: 1` for the frames around `diveSound()`; raise the apex to the stage top and shrink the bird there (a `Bird` helper to draw small/faded when above the camera frame is already half there).
Shares fix with: Selasphorus.shuttle (tail fan), every stoop/dive display (Merlin/Peregrine stoop, Osprey).
Sheets: AnnasHummingbird-yard-diveDisplay.png, close/AnnasHummingbird-yard-diveDisplay.png, burst/AnnasHummingbird-yard-diveDisplay.png (3.0-4.2 s missed the dive: the run was 1 s slower, see Mechanisms)

## Rufous Hummingbird · Shuttle display · `Selasphorus.shuttle` (shuttle)
Cue: Swings side to side in tight, fast arcs just in front of a perched female, tail fanned, wings buzzing loudly at each pass.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Swings side to side | motion | yes | ✅ | sheet 1.0-3.1 s: 8 alternating passes, x 52.0 <-> 59.5; facing flips at each end (1.03, 1.20, 1.47, 1.77 ... s) |
| 2 | Tight | scale/height | yes | ✅ | pass is 7.5 u = 1.7 body lengths |
| 3 | Fast | rhythm/timing | yes | ✅ | one pass per 0.28 s (about 27 u/s, 6 body lengths/s) |
| 4 | In arcs (U-shaped swing, rising at each end) | motion | yes | ❌ | trace 1.2-3.7 s: y 9.67 - 10.34 (0.14 body lengths), random +/-0.4 jitter; map and close sheet show flat lines |
| 5 | Just in front of a perched female | pose | yes | ❌ | no female drawn; the "audience" is only the shrub's position (audience.x +/-4). Note: a shuttle cannot happen without the female, so the feed-alone rule probably allows her as a `party` bird; owner's call |
| 6 | Tail fanned | pose | yes | 🟡 | `hoverFor` sets `tailFan = 0.2` every frame (hover > 0.9) and `0` when it ends; shuttle sets 1 only after each pass, so the fan is wide for 1-2 frames at each turn (close sheet 2.6 s, 3.2 s) and narrow during the pass (1.0-2.4 s); fully fanned only on the flight away (3.2-4.3 s) |
| 7 | Wings buzzing | motion | no | ✅ | trace 1.5-1.9 s: flap strobes 0/-0.87/0.87 every frame, the normal drawn hover rate |
| 8 | ...loudly at each pass | no-look | no | — | sound; `zeeeeee (wing trill)` is said once, at 0.3 s, not at each pass |
Verdict: gaps (3)
Fix: `Selasphorus.shuttle`: replace `hoverAlong` with an arc (a `hoverArc(to, seconds, dip)` in `Trochilidae`: y = start - sin(pi k) * depth, a U), and give `Bird.hoverFor` a `tailFan` option so displays hold the fan (hoverFor overwrites `tailFan` each frame). The female: put one in `party` perched on the shrub if the owner agrees.
Shares fix with: hoverFor `tailFan` option -> diveDisplay, Anna's/Costa's displays, any spread-tail hover; arc helper -> Calypte dive J.
Sheets: RufousHummingbird-yard-shuttle.png, close/RufousHummingbird-yard-shuttle.png, burst/RufousHummingbird-yard-shuttle.png (1.0-1.9 s)

## Northern Flicker · Probe for ants · `Colaptes.antProbe` (forage)
Cue: A woodpecker on the ground, on a lawn or the open sand above the beach. Hops, then drives its bill into the ground again and again in one spot, lapping ants with a tongue that reaches two inches past the bill tip.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | On the ground (lawn / open sand) | pose | yes | ✅ | yard sheet 1.1 s on, state ground from 1.07 s; beach sheet 2.0 s on sand at the ant patch |
| 2 | Hops | motion | no | 🟡 | trace: x 28.7 -> 27.5 once (9.4 s) in 25 s; the other two `moveOnGround` calls move 0 u because `foodSpot` is already in reach. Reads as standing and probing |
| 3 | Drives its bill into the ground | motion | yes | ✅ | close sheet 2.3 s, 4.6 s, 7.6 s: head down, bill on the ant mound; red X at the same spot each time |
| 4 | Again and again in one spot | rhythm/timing | yes | ✅ | pecks list: 9 clusters of 3-5 pecks, all within 1.2 u of x 28.7 / 27.5; about 0.4 s per peck, 0.2-0.5 s between clusters |
| 5 | Laps ants with a tongue | motion | yes | ❌ | `beakOpen` max 0 over the whole trace; nothing drawn between the bill and the ants (burst 2.2-2.6 s: ant appears at the tip, then "holds insect") |
| 6 | The tongue reaches two inches past the bill tip | scale/height | yes | ❌ | no tongue; 2 in is about 0.17 of the 12 in body, about 1.1 u beyond the tip |
Verdict: gaps (3)
Fix: add a `tongue` pose field (length in bill lengths) to `Bird.pose`, drawn from the bill tip in `drawBird`; `peck()` extends it on the down-stroke when the food has `tongue: true` in `FOODS` (ants, nectar, sap). Let `foodSpot` ask for a hop of at least one body length when the bird has been in one spot for two clusters.
Shares fix with: tongue -> hummingbirds (nectar), sapsuckers, hitchUp probing, Wryneck-type feeders; hop -> every ground forager.
Sheets: NorthernFlicker-yard-forage.png, NorthernFlicker-beach-forage.png, close/NorthernFlicker-yard-forage.png, burst/NorthernFlicker-yard-forage.png (2.0-2.9 s)
Status 2026-12-08: fixed in the flicker PR (branch `flicker-ant-probe`): flat crouch, jab bouts with look-ups (`Bird.jabBurst`), hops to a new spot, tongue flick (`Pose.tongue`, `Look.tongueReach`) between bouts only. Description changed to research/birds/picidae.md's proposed wording. Claims 5 and 6 now ✅ (tongue drawn, at most 2 in past the bill to scale with the drawn body); claim checks in `src/birds/claims.test.ts`. The tongue comes out once per run while hopping, not on the down-stroke as the fix sketch said: the owner's recall puts it between bouts.

## Northern Flicker · Drum · `Picidae.drum` (drum)
Cue: A fast, even roll on the most resonant dead wood available. Drumming is the woodpecker’s song: it claims territory, and it is far faster than feeding taps.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A fast roll | rhythm/timing | yes | ✅ | code and trace: head/neck cycle at 18 hits/s (`|sin(18 pi t)|`), two 1 s rolls (3.3-4.3 s, 6.7-7.7 s); sheet frames 3.4-3.6 s show the head at different angles |
| 2 | Even | rhythm/timing | yes | ✅ | trace head/neck repeats identically every period (-0.9/-0.1 ... 0/0.9), constant amplitude through the roll |
| 3 | On the most resonant dead wood available | pose | no | ✅ | goes to the tallest bare trunk with bark (grey snag, x 33), lands 3 u below its top; sheet 2.8-9.6 s |
| 4 | Drumming is its song / claims territory | no-look | no | — | purpose; `drrrrrrrrrrrrt` speech text only |
| 5 | Far faster than feeding taps | contrast | yes | ✅ | roll 18 Hz against `peck()` cycle about 0.4 s (2.5 Hz) in antProbe (pecks list) and 0.8-depth taps in hitchUp: about 7x faster |
Verdict: matches
Fix: none. (Note: the hit is drawn by head and neck only, the body does not jolt, and the drawn cycle is aliased on the 30 fps trace - the 10 fps burst cannot show it; a live look is the only check of how it reads.)
Shares fix with: —
Sheets: NorthernFlicker-yard-drum.png, close/NorthernFlicker-yard-drum.png, burst/NorthernFlicker-yard-drum.png (3.1-4.0 s)

## Downy Woodpecker · Hitch up the trunk · `Picidae.hitchUp` (forage)
Cue: Lands low and works upward in jerks, tail pressed to the bark as a prop, stopping to tap and probe for beetle grubs and ants. Reaches the top, drops to the base of the next tree, and starts again.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Lands low | scale/height | no | ✅ | trace: lands at y 9.4 (climb bottom + 1), 1.8 body lengths over the grass; sheet 0.8-1.0 s |
| 2 | Works upward in jerks | motion | yes | ✅ | trace 3.7-4.4 s: three hops of 2.1 u (0.4 body) each in 0.1 s, 0.16 s rest, crouch 0.3-0.4 on each |
| 3 | Tail pressed to the bark as a prop | pose | yes | ✅ | `tailAngle` -0.5 all climb; close sheet 3.8-11.6 s: tail braced down against the trunk |
| 4 | Stops to tap and probe | motion | yes | ✅ | pecks list: 3-4 taps at speed 0.8 after every third hop (3.65, 6.43, 9.73, 12.67 s); chips fly, bug glimpse at bill (close 3.8 s, 10.0 s) |
| 5 | For beetle grubs and ants (a grub shown, then eaten) | effect | no | ✅ | "prey" bug at the tap site, then "holds insect" (sheet 2.2-2.6 s, 4.8 s, 7.8-8.0 s) |
| 6 | Reaches the top | pose | no | ✅ | final y 28.6 near the top of the climb range (close sheet 12-13.8 s) |
| 7 | Drops to the base of the next tree and starts again | sequence | yes | ❌ | the loop just ends at the top; trace ends at y 28.6, state perch, no flight (sheet 12.2 s). The yard has only one climbable trunk |
Verdict: gaps (1)
Fix: `Picidae.hitchUp`: after the loop, `findTrunk(next)` (exists in `Bird`) and `flyToTrunk(next, bottom + 1, true)`, repeat once; with one climbable trunk (yard) drop to the base of the same trunk. Needs a second climbable tree in the yard for the real case.
Shares fix with: creeper/nuthatch climbing behaviors (same "next tree" step), sapsucker.
Sheets: DownyWoodpecker-yard-forage.png, close/DownyWoodpecker-yard-forage.png
Update (2026-12-08, branch downy-climb): description replaced by the research wording (research/birds/picidae.md); "lands low" and the next-tree loop removed (no source). Each hitch is now a crouch then a spring (`Bird.hitch`); the Downy also hitches down tail first and round the trunk (`roam` 0.3), and its bill tips toward the bark while clinging. Claim checks in claims.test.ts; sheets in notes/impl/downy/.

## Brown Pelican · Plunge-dive · `Pelecanus occidentalis.plungeDive` (forage)
Cue: Circles 30 feet or more above the water, then folds the wings and drops headfirst with a huge splash onto a school of fish. It comes up with the pouch full, tips the bill down to drain the water, then swallows. No other large waterbird here dives from this height.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Circles above the water | motion | no | ❌ | sheet map: climbs on a straight diagonal (0.4-2.0 s) and drops; close run shows a loop at 2.4-3.4 s that is only the U-turn to the dive point (`flyTo x-12` then `x-2`), not circling |
| 2 | 30 feet or more above the water | scale/height | yes | 🟡 | dive starts at peakAlt 15 u (plain sheet) and 24.5 u (close run), i.e. 1.4-2.3 body lengths; 30 ft is about 8 body lengths (about 85 u, above the stage top of 51). Code hard-codes y 14-15 |
| 3 | Folds the wings | pose | yes | 🟡 | trace 3.5-3.9 s (close run): wings "open", flap 0.12, wings drawn raised behind the body (burst 2.2-3.0 s), not swept back; flap goes to 1 only at entry |
| 4 | Drops headfirst | motion | yes | ✅ | entry pitch -1.01 (about 58 deg nose down) with accelerating fall (10.8 -> 17 -> 23 u/s) 2.2-2.8 s; map shows a steep line |
| 5 | Huge splash | effect | no | 🟡 | a few white dots at the entry point (3.0-3.4 s, close 4.4-4.7 s), far smaller than the 10 u bird |
| 6 | Onto a school of fish | pose | yes | ✅ | enters at the marked prey (take X inside the dashed box, green fish line), 2.93 s at x 80.4 |
| 7 | Comes up with the pouch full | pose | no | 🟡 | 3.6-4.6 s: a single fish held at the bill tip; pouch shows no bulge |
| 8 | Tips the bill down to drain the water | motion | no | ✅ | trace 4.8-5.4 s: head -1.16 to -1.2, neck 0.8 (bill pointing down, 0.5 s); no water drawn running out |
| 9 | Then swallows | sequence | no | ✅ | 5.6 s: head 0.83, neck 1.3 (head thrown back), carry becomes null |
| 10 | No other large waterbird here dives from this height | contrast | yes | 🟡 | this bird starts 15-24 u against the Common Tern's 6 u; not compared with the Osprey's hover height (other unit), and the pelican's dive is nowhere near as high as 30 ft |
Verdict: gaps (6)
Fix: `BrownPelican.plungeDive`: take the start height from a `diveHeight` field (as `Trochilidae` has) near the stage top limited by `flight.ceiling`, use `Bird.soarCircles` for a circle or two before the fold, `poseTo({ wings: 'folded' })` for the fall, and give `plungeAt` a `splash` size parameter (bigger burst for large birds); draw the pouch swelling when `carry` is set.
Shares fix with: `soarCircles` -> Osprey search, Bald Eagle; `plungeAt` splash size -> Sterna, Hydroprogne, Alcedinidae (scaled by bird size); folded-fall -> tern, gannet-style dives.
Sheets: BrownPelican-beach-forage.png, close/BrownPelican-beach-forage.png, burst/BrownPelican-beach-forage.png (2.0-3.0 s)
Update (2026-12-08, branch pelican-dive): description replaced by the research wording (research/birds/pelecanidae.md). Now circles at the top of the stage (peakAlt 42.8), drops with wings swept back and raised, twisting (roll 0.9), entry pitch -1.45 bill first, a spray column about 2 body lengths, then afloat: pouch full, bill down to drain, head thrown back to swallow. Claim checks in claims.test.ts; sheets in notes/impl/pelican/.

## Brown Pelican · Skim the swell · `Pelecanidae.skim` (skim)
Cue: Glides in a line just above the water with the wingtips close to the surface, flapping a few times and then gliding again. The air cushion under the wings saves energy. Cormorants flap continuously and fly lower.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Glides in a line | motion | yes | 🟡 | clean run (start x 26, 4 of 10 runs, plus 2 from x 44): straight line, alt 3.2 -> 1.2 u over 3 s. Runs from the east perches (x 66 and 90, 4 of 10) make a climbing U-turn first (peak 17-18 u = 1.7 body lengths, sheet 2.0-3.0 s) and come back down a diagonal |
| 2 | Just above the water | scale/height | yes | 🟡 | glide is 1.2-1.6 u (0.11-0.15 body lengths) up, but only over the last 1 s (x > 64, 2.0-3.0 s in the clean run); the first 2 s is over beach sand at 3 u; 1 of 10 runs dips below the surface (state "under" 1.03-1.97 s, alt -2.6, close/burst run) |
| 3 | Wingtips close to the surface | pose | yes | 🟡 | glide holds flap 0.12 with wings edge-on from the side, so no wing is visible (frames 2.2-2.9 s); the wingtips never read as near the water |
| 4 | Flaps a few times and then glides | sequence | yes | ✅ | clean run: about 5 flaps 0.4-1.9 s, glide 2.0-3.0 s at flap 0.12 |
| 5 | ...and then again | rhythm/timing | yes | 🟡 | only one flap-then-glide cycle per skim, 3 s long; no repeat |
| 6 | The air cushion saves energy | no-look | no | — | |
| 7 | Cormorants flap continuously and fly lower | contrast | yes | ✅ | the pelican side is shown (a glide with a flap burst, not continuous flapping); the cormorant's own flight is another unit |
Verdict: gaps (4)
Fix: `Pelecanidae.skim`: pick the entry end nearest the bird so it never U-turns, start the low line over the water (not the beach), clamp the first leg's descent (the 10% case dives under), repeat flap-burst/glide cycles by alternating `flyTo` with `glide: true` over the length of the water, and drop the wings a little in the glide (`flap` -0.3 with the wingtip near the surface).
Shares fix with: lineFlight (low line over the water), cormorant low flight, shearwater/gull skimming; the "approach from the near end" rule -> any behavior that flies a leg between two fixed points (Sterna patrol, Hydroprogne).
Sheets: BrownPelican-beach-skim.png, close/BrownPelican-beach-skim.png, burst/BrownPelican-beach-skim.png (0.4-2.3 s, shows the dive-under run); 10-run rates were measured from throwaway sheets outside the project
Update (2026-12-08, branch pelican-dive): description replaced by the research wording; wingtips, air cushion and cormorant claims removed (no source). Now one way only from the nearer end, 0.2-2.7 u over the water, rising and falling, flap burst then long glide, landing on the water ahead.

## Brown Pelican · Fly in a line · `Pelecanidae.lineFlight` (lineFlight)
Cue: Pelicans travel in single file low over the waves, flapping and gliding in unison.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | In single file | pose | yes | 🟡 | `formationFlight('line', 4)` stations are 10 u apart (about 1 body length) with +/-3 u wave; the clamp `within(.., 2)` piles the rear birds at the scene edge, so burst 1.0-2.2 s shows 3-4 birds overlapping within about 12 u at different heights, one bird ahead, not a line |
| 2 | Low over the waves | scale/height | yes | 🟡 | lead alt 1.6 -> 9.0 u (0.15 -> 0.85 body lengths) on a steady climb to a post; crosses sand first, over water only from x 48 (1.4 s on) |
| 3 | Flapping | motion | yes | ✅ | lead flap strobes 0.6-2.1 s |
| 4 | ...and gliding | motion | yes | ❌ | lead never glides: flap values vary through the whole 2 s flight (flap 0.12 never appears) |
| 5 | In unison | rhythm/timing | yes | ❌ | burst 0.8-1.9 s: wings of the birds up and down at once, each at its own phase (flap is driven by each bird's own `airTime`); take-offs staggered 0.05-0.12 s per rank |
Verdict: gaps (4)
Fix: `Bird.formationFlight`: drive the flap/glide phase from a flock clock (a `Flock.time`) instead of each bird's `airTime` so all wings rise together, and alternate flap bursts and glides on that clock; keep the line over water by choosing a course that crosses the water and a low `height`; don't clamp rear stations to the scene edge (shorten `step` or start them already in line).
Shares fix with: `flyTogether` and V formation (geese, `formationFlight('V', ...)`), skim (flap-glide cycles).
Sheets: BrownPelican-beach-lineFlight.png, burst/BrownPelican-beach-lineFlight.png (0.5-2.5 s). The sheet stops when the lead lands (2.6 s), so the followers are never seen arriving.
Update (2026-12-08, branch pelican-dive): `formationFlight(..., { unison, overWater })`: single file in order along the heading, a frame-length line, at 3 u, flap and glide on the world clock (wings in step 93% of the all-aloft frames on seed 1), out over the water and down on it in a row. The shared flock clock for V flights and flyTogether (M8) is still open.

## Mechanisms

1. **Hold a pose through `hoverFor`.** `hoverFor` rewrites `tailFan`, `tailAngle`, `neck`, `head` each frame and resets them at the end, so any behavior that wants a spread tail while hovering (shuttle, dive-display) loses it. A `tailFan` (and `facing`) option on `hoverFor` fixes it once.
2. **A visible turn.** Facing flips in one frame everywhere (pivot at the flower, shuttle ends, dive top). One `turnTo(dir)` helper in `Bird`.
3. **Arcs and curves.** `flyTo` is straight lines between waypoints; shuttle arcs, the dive J and the pelican circles need a curve helper (`arcTo` or use `soarCircles`) in `Bird`.
4. **A tongue.** A `tongue` pose field drawn from the bill tip, used by `peck()` for foods marked `tongue` (ants, nectar, sap); several woodpecker, hummingbird and sapsucker cues ask for it.
5. **Scale of "high".** Cues quote real heights (30 ft, "a speck") against a 51-unit stage and 10-unit birds; the pelican starts at 1.4-2.3 body lengths. Each tall dive needs a `diveHeight` field near the stage top.
6. **Flock timing.** `formationFlight` has no shared clock, so flapping is never in unison and the line collapses at the scene edge; fix once for lineFlight, V flights and `flyTogether`.
7. **Approach from the near end.** Behaviors that fly between fixed points (skim, patrols) U-turn or dive into the water when the bird's perch is on the wrong side; 5 of 10 skims did.
8. **Companion birds in displays.** The shuttle's "perched female" and the dive's "audience" are drawn as nothing. Decide once whether a display counts as a behavior that cannot happen without another bird (feed-alone rule) before the other 280 units are graded.

## Tool notes

- Sheets are unseeded: the same unit varies by seconds and by route between runs, so a `--burst` window chosen from one run can miss the event (the dive-display burst 3.0-4.2 s caught only the climb). A `--seed` option would fix it.
- `close/` and `burst/` output overwrite the plain sheet with the same name; I put them in subfolders.
- Flock sheets stop when the lead lands and the trace follows only the lead, so line/V formations and unison cannot be graded from a trace; frames are the only evidence and they are cut off.
- Trace `speed` is horizontal only (a vertical dive reads 3 u/s); `tailFan`, `wings` detail (only open/folded) and `beakOpen` as a tongue are not recorded.
- No units conversion in the trace (stage units to metres); heights in feet had to be derived from `size` and the species' real length.
