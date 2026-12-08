# Batch B ledger (30 units)

Sheets are in `notes/anim-audit/sheets/B/` (plain `--all` sheet per unit, seed 1; extra `-close`, `-close-burst` files noted per unit). Every trace number below comes from the `.trace.json` beside the sheet.
Body lengths (`size`, stage units): Olive-sided Flycatcher 5.58, Steller's Jay 6.4, Raven 8.25, Robin 6.05, Chickadee 4.96, Nuthatch 4.86, Towhee 5.74, Fox Sparrow 5.5, Crow 7.34, Violet-green Swallow 5.06, Orange-crowned 5.06, Yellow-rumped 5.15, Western Tanager 5.5. Stage top is 51 units.
Line numbers: `Bird.ts` = `src/birds/core/Bird.ts`, `pass` = `src/birds/taxonomy/passeriformes.ts`, `summer` = `src/birds/taxonomy/summerbirds.ts`, `drawBird` = `src/render/drawBird.ts`.
Note: the Fox Sparrow's `doubleScratch` override (calls the Passerellidae one twice) is in `src/birds/taxonomy/seedeaters.ts:307`, though the batch lists `passeriformes.ts`.
The sheet tool's meta.json is overwritten by every run, so only the PNG/trace files are reliable evidence.

## Olive-sided Flycatcher · Sally for insects · `Tyrannidae.sally` (forage)
Cue: Upright on an exposed perch, head swiveling. A sudden dart out, an audible bill snap, and a loop back to a perch. How far it goes and whether it returns to the same spot separates the species.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Upright on an exposed perch | pose | yes | ✅ | sheet 0.0 s, 1.6 s: sits on the bare snag top at alt 44 (stage top 51), trace pitch 0.6 (upright), wings folded |
| 2 | Head swiveling | motion | no | 🟡 | `lookAround` head angle only +-0.35 rad (trace head -0.4 at 3.2 s); the head nods up/down in side view, nothing turns |
| 3 | A sudden dart out | motion | yes | 🟡 | 3.5 s: speed 0 -> 20 -> 28 u/s in 0.2 s (sudden start), but then a straight 1.8 s diagonal run (3.5-5.3 s) over 38 u (7 body lengths) down to the swarm: it reads as gliding to a bush, not a dart |
| 4 | An audible bill snap | effect | yes | 🟡 | `say('snap!')` plus beakOpen 1 for 0.06 s (2 frames) at 5.3 s, after the catch while the insect is already in the bill; the open bill is hardly visible |
| 5 | Loops back to a perch | sequence | yes | ✅ | 5.3-7.7 s: arcs out of the catch (pitch -0.93 -> +0.58) and returns to the same perch x=12; all three sallies end on the same snag (3.4, 7.97, 15.0 s landings at x=12) |
| 6 | How far it goes separates the species | contrast | yes | 🟡 | `sallyRange` 20 (Contopus) is ignored in the yard: `preySpot` takes the swarm site, so the dart is 38 u to (50, 12.7-16) whatever the range; only a scene without a swarm uses the number |
| 7 | Whether it returns to the same spot separates the species | contrast | yes | ✅ | `returnChance` 0.85 for Contopus: 3 of 3 returns to the same perch in this run (landings x=12.0, 12.0, 12.0); base class 0.5 branches to `findPerch` |
Verdict: gaps (4)
Tags: flight-style, timing, effect, bill-pose, head-motion
Fix: (a) Where `Tyrannidae.sally` (pass:344) and `Bird.preySpot` (Bird.ts ~2318). What: clamp the bug to `perch ± sallyRange` (sample the swarm inside that distance, or let `aimAt` choose the nearest swarm point), so the dart is 1-3 body lengths for Empidonax and about 3-4 for Contopus instead of always the swarm site; speed up `strikeAt` for sallies (`speed: 1.8`). (b) Snap: put the beak snap on arrival, before `take`, open 0.12 s and give `strikeAt` an option `snap: true` that sets `beakOpen` to 1 for 4 frames before `take`. Blast radius: `preySpot` is used by every aerial hunter (swallows, warblers' flycatch, hummingbirds, shrikes); clamp only inside `sally`. Drawing: none, `beakOpen` exists. Effort: S (snap), M (range clamp). Depends on: none.
Shares fix with: `YellowRumpedWarbler.flycatch`, `Hirundinidae.hawk` (swarm distance), any `strikeAt` sally
Sheets: OlivesidedFlycatcher-yard-forage.png (+ .trace.json)

## Olive-sided Flycatcher · Sing · `Passeriformes.sing` (sing)
Cue: Song is delivered from a perch, head back and bill open, mostly by males in spring. Learn the rhythm as a phrase and you will find the bird by ear.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Delivered from a perch | pose | no | ✅ | 0.0-5.9 s: stays on the snag at (32, 34), state perch throughout |
| 2 | Head back | pose | yes | ✅ | trace 0.27 s onward: pitch 0.60 -> 0.85, neck 1.2, head +0.45 (chin up, throat out); visible in all sheet frames from 0.4 s |
| 3 | Bill open | pose | yes | ✅ | beakOpen 1.0 / 0.2 alternating every 0.24 s (0.4-1.9 s and 3.0-4.5 s); open bill visible at 0.4 s, 1.2 s |
| 4 | Mostly by males in spring | no-look | no | — | who/when, not visible |
| 5 | The rhythm is a phrase you learn | rhythm/timing | yes | 🟡 | two phrases of six identical notes, 1.6 s each with a 1 s rest (trace 0.4-1.9 s and 3.0-4.5 s). The structure is a phrase, but it is the same six-beat pattern for every species; the species' `song` string only shows in the speech bubble |
Verdict: gaps (1)
Tags: timing, bill-pose
Fix: Where `Passeriformes.sing` (pass:36). What: read note count and spacing from a per-species `ecology.songRhythm` (e.g. `[1, 1, 1]` + gaps, "Quick, THREE BEERS" = one short, three long) in place of `for (i < 6)` and the fixed 0.1/0.14 s; default stays six even notes. Blast radius: every Passeriformes `sing` (about 60 species), unchanged when the field is absent; `Geothlypis.popUp` has its own copy of the loop (summer:564). Drawing: none. Effort: M (field plus data for species that have a distinctive phrase). Depends on: none.
Shares fix with: `Geothlypis.popUp`, `StellersJay`-style whisper songs, `Bird.chorusIn` (calls)
Sheets: OlivesidedFlycatcher-yard-sing.png

## Steller's Jay · Walk and pick · `Corvidae.forage` (forage)
Cue: Walks (a jay hops) with a confident swagger, picking up grasshoppers and beetles in the grass, or turning over the beach seaweed for kelp flies and sand hoppers. Corvids eat almost anything they find.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A jay hops | motion | yes | ✅ | gait `hop` (Corvidae default); trace 5.4 s and 6.8 s: state perch with alt 0.51 mid-hop, crouch 0.2-0.3, x steps of about 1.1 u. Only two hops in the run (the bird flew in from the shrub next to the food) |
| 2 | Confident swagger | motion | no | ❓ | the cue does not say what it looks like; a hop has no swagger drawn (no strut, no head thrust) |
| 3 | Picking up grasshoppers and beetles in the grass | motion | yes | ✅ | 4 takes, 2.4, 5.1, 6.5, 8.1 s (trace pecks at x=21-23); grasshopper drawn at the take (2.4 s, 5.0 s) |
| 4 | Beach: turning over seaweed | motion | no | — | Steller's Jay has no beach scene (only yard sheet exists), nothing to render |
| 5 | Eats almost anything | no-look | no | — | diet, not visible |
Verdict: matches
Tags: ground-gait
Fix: none needed for this unit. Optional: a visible swagger would be `p.headThrust` on hops (exists for walkers only, Bird.ts moveOnGround 1320) and is not worth doing for a jay.
Shares fix with: -
Sheets: StellersJay-yard-forage.png

## Steller's Jay · Cache food · `Corvidae.cache` (cache)
Cue: Picks up an acorn (on the beach, a clam), carries it off, looks around to see who is watching, jabs it into the ground, then pulls a leaf over the spot.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Picks up an acorn | sequence | yes | ✅ | 2.35 s peck at x=86.7, acorn in the bill from 2.5 s (carry `acorn`) |
| 2 | Carries it off | sequence | yes | ✅ | 4.5-5.6 s: hops 11 u (86.7 -> 75.5) with the acorn still in the bill |
| 3 | Looks around to see who is watching | motion | yes | 🟡 | `lookAround` at 2.7-4.3 s and 5.6-6.4 s: head only swings -0.31..+0.34 rad with the body facing one way; no turn of the head toward a watcher |
| 4 | Jabs it into the ground | motion | yes | ✅ | 6.5-7.8 s: pecks (n=1 then n=3 at speed 1.2) with pitch -0.56, head -0.94, acorn leaves the bill |
| 5 | Pulls a leaf over the spot | effect | yes | 🟡 | 6.7-8.5 s: two head-down dips with a leaf burst (2 particles) from the bill; leaves fly but nothing is pulled and no cover remains on the spot (frames 9.2-10.3 s show bare ground) |
Verdict: gaps (2)
Tags: head-motion, effect, scene-object
Fix: Where `Corvidae.cache` (pass:102) and `World.burst` (World.ts:232). What: spawn the 'leaf' particles with `floor` and `life` large so they land on the cache spot and stay (like `emit(..., { floor, life })` in `dropOnRocks`), and sweep the head sideways in the covering motion; for the glance, drive `p.facing` flips plus a head turn of about 1.0 rad. Blast radius: `burst('leaf')` is also used by `doubleScratch`; only add the persistent leaf in `cache`. Drawing: persistent leaf particle is already drawn as debris; nothing new. Effort: S-M. Depends on: none.
Shares fix with: `Bird.lookAround` users (canopyCreep, popUp, cache), crow `cache` on the beach (clam)
Sheets: StellersJay-yard-cache.png

## Steller's Jay · Scold with crest up · `Cyanocitta.crestDisplay` (crestDisplay)
Cue: Crest snaps fully upright, harsh calls, and big springy hops with the whole body bouncing.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Crest snaps fully upright | motion | yes | ✅ | trace 0.0-0.13 s: crest 0 -> 1 in 0.13 s, held at 1 until 1.93 s; sheet 0.4 s shows the pointed crest straight up |
| 2 | Harsh calls | effect | no | 🟡 | bill opens (beakOpen 0.7) 4 times at 0.2, 0.53, 0.87, 1.2 s with the call bubble; the sound itself is no-look |
| 3 | Big springy hops | motion | yes | ❌ | alt stays 9.2 for the whole run (trace 0-2.4 s); the "hops" are crouch 0.34-0.37 for 0.07 s, four times, on the shrub top; the feet never leave the perch. The code's `moveOnGround` branch needs `onGround`, which a bird on the shrub never is |
| 4 | Whole body bouncing | motion | yes | 🟡 | crouch dip of 0.37 (body squashes about a third) shows a bob, not a bounce: no rise, no landing |
Verdict: gaps (3)
Tags: ground-gait, stance, timing
Fix: Where `Cyanocitta.crestDisplay` (pass:144). What: replace the crouch/uncrouch loop with a `hopInPlace(height)` tween (rise `pos.y += size * 0.5` over 0.12 s with crouch 0 on the way up, crouch 0.4 on landing), 4 times with the call, and when on the ground also `moveOnGround` as now. Same tween shape as `moveOnGround`'s hop (Bird.ts:1304), so factor the arc into a helper `hop(dx, height)`. Blast radius: `moveOnGround` hop users (every hopper) only if the helper replaces the inline tween; keep behaviour identical by default. Drawing: none (legs already plant under the body). Effort: M. Depends on: none.
Shares fix with: `Bird.hop` helper for finches/sparrows `doubleScratch` (hop-forward), any display with a bounce
Sheets: StellersJay-yard-crestDisplay.png

## Steller's Jay · Imitate a hawk · `StellersJay.mimicHawk` (mimicHawk)
Cue: A convincing Red-tailed Hawk scream from inside a tree, often as it arrives where other birds are feeding. If the "hawk" is at eye level in a fir, check for a jay.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A convincing hawk scream | effect | yes | 🟡 | speech bubble "keeeeeeer! (Red-tailed Hawk imitation)" and bill wide open (beakOpen 1) from 1.5 s to 2.83 s, neck stretched 1.2, crest 0.6; the sound is no-look but the open-billed pose is drawn |
| 2 | From inside a tree | pose | no | 🟡 | perches on a branch stub of a bare snag at (37, 27.3) (state perch 1.3-4.9 s), not in foliage or a fir |
| 3 | Often as it arrives where other birds are feeding | sequence | no | — | context with other birds; no-look in a lone-bird display |
| 4 | At eye level in a fir, check for a jay | contrast | no | — | a field-ID tip about where to look, nothing animated |
Verdict: gaps (2)
Tags: scene-object, bill-pose
Fix: Where `StellersJay.mimicHawk` (pass:189) via `toPerch(['branch'])`. What: let the perch pick prefer a conifer branch if the scene has one (`findPerch` with a new kind `fir`), otherwise nothing changes; the yard has a fir at the left edge but no perch is registered on it. Blast radius: `toPerch(['branch'])` callers use the snag branch today. Drawing: none. Effort: S if the fir already counts as a perch kind; otherwise M. Depends on: none.
Shares fix with: -
Sheets: StellersJay-yard-mimicHawk.png

## Common Raven · Soar · `Corvus corax.soar` (soar)
Cue: Circles on flat, set wings like a hawk. A crow flaps the whole way. Check the tail: a raven's comes to a wedge.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Circles | motion | yes | 🟡 | trace 0.8-11.6 s: x runs 36 -> 68 -> 36 -> 57 while `facing` flips at each end (1.4 s, 5.6 s, 9.8 s); the path is a flat ellipse seen edge-on, so it reads as back-and-forth with a bank, not a circle (map path shows a thin figure) |
| 2 | Flat, set wings | pose | yes | ✅ | wings open, flap 0.05 constant from 0.8 s (no flapping: glide 0.85 so `flapNow` is false); sheet 3.0-5.4 s shows level outstretched wings, bank shows the wing up at 0.8 s and 9.2 s |
| 3 | Like a hawk | motion | no | ✅ | height climbs 34 -> 42 u while circling (thermal gain, trace alt 34.2 at 0.8 s, 42.1 at 11.2 s) |
| 4 | A crow flaps the whole way | contrast | yes | — | statement about another bird; the raven here never flaps, the crow has no soar behavior to compare |
| 5 | A raven's tail comes to a wedge | contrast | yes | 🟡 | look `tailShape: 'pointed'` (drawBird.ts:272) is drawn, but at flight width (`w1` = 0.35 b) it is a short narrow tab; in the close sheet (`CommonRaven-yard-soar-close.png`) 2.0-4.6 s the tail reads as a plain stub, no wedge, since no tailFan is set while soaring |
Verdict: gaps (2)
Tags: circling-soar, tail-fan
Fix: (a) Tail: Where `Bird.soarCircles` (Bird.ts:982) and `drawTail` (drawBird.ts:261, signature `drawTail(ctx, k, a, b, angle, fan)`). What: set `p.tailFan` about 0.5 for the soaring species when `look.tailShape === 'pointed'` so the wedge's width shows (w1 = b * (0.35 + 1.1 * fan)); or widen `w1` for pointed tails at rest. Blast radius: other pointed-tail soarers (harriers? check `tailShape: 'pointed'` users) and every `soarCircles` caller (eagles, Osprey, vultures, gulls) if done in `soarCircles`; do it behind a look flag. (b) Circle: draw the far/near half of the turn with the body foreshortened (`pose.roll` scale or a narrower wing span) so the loop reads as a circle; `drawBird` has `roll` as a vertical scale (drawBird.ts:326). Drawing: foreshortened turning view is new for (b). Effort: S (a), L (b). Depends on: none.
Shares fix with: every `soarCircles` user (Bald Eagle, Turkey Vulture, Osprey, gulls); `CommonRaven.barrelRoll` (roll draw)
Sheets: CommonRaven-yard-soar.png, CommonRaven-yard-soar-close.png (beach sheets exist, same method)

## Common Raven · Roll in flight · `Corvus corax.barrelRoll` (barrelRoll)
Cue: Mid-flight it tucks a wing and flips onto its back for a second, often with a croak. Play, as far as anyone can tell.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Mid-flight | pose | no | ✅ | roll starts at 0.7 s after a 36 -> 36 climb to alt 36 (4.4 body lengths up) |
| 2 | Tucks a wing | pose | yes | ❌ | wings stay `open` and flap fixed at 0.5 for the whole roll (trace 0.7-1.6 s); no wing folded or pulled in. (`wings` is a single enum, `Pose.wings` 'open'/'folded'/'spread', so no one-wing tuck exists) |
| 3 | Flips onto its back | motion | yes | 🟡 | `roll` goes 0 -> pi over 0.3 s (drawn as `scale(1, cos roll)`, drawBird.ts:326): the body squashes to a sliver at 0.8 s, then shows mirrored; sheet 1.0-1.6 s shows the inverted bird but it is a vertical mirror of the sprite, not a rotation. The pitch also stays 1.02 (58 degrees nose-up) through the whole roll while the bird moves level, so the back is not horizontal |
| 4 | For a second | rhythm/timing | yes | 🟡 | roll = pi only for 0.4 s (0.3 up, 0.4 inverted, 0.3 out); total roll 1.0 s |
| 5 | Often with a croak | effect | no | ✅ | bubble "kraaak!" at the start (`say`, 1 s) |
Verdict: gaps (3)
Tags: wing-pose, flight-style
Fix: Where `CommonRaven.barrelRoll` (pass:291), `Pose.roll` (Bird.ts:~60) and `drawBird` (drawBird.ts:326). What: (a) set `pose.pitch` to about 0.1 at the start of the roll (it inherits the take-off pitch 1.02 from `flyTo`); (b) hold the inverted phase to 0.8 s (`t/0.25` and total 1.4 s); (c) add `pose.wingTuck` (0..1, near wing pulled in) so the near wing draws folded at roll about pi/2 and pi; `drawBird` already draws wings as paths, add a scale on the near wing. Blast radius: `roll` is only read in drawBird and also by the Yellow-rumped Warbler bank (roll 0.7), ravens only for `barrelRoll`; a `wingTuck` field is new and defaults 0. Drawing: yes, a one-wing tuck is new. Effort: S (a, b), M (c). Depends on: none.
Shares fix with: `YellowRumpedWarbler.flycatch` (bank uses `roll`), any tumble/aerobatic display (Peregrine/Merlin roll, falcon flip)
Sheets: CommonRaven-yard-barrelRoll.png (beach sheet exists)

## American Robin · Run, stop and stab · `Turdus.wormHunt` (forage)
Cue: Runs a few steps, stops dead and stands tall, cocks its head to one side, then stabs at a worm in the lawn, or at an insect in the beach grass. The head tilt is the bird looking, not listening: its eyes are on the sides of its head.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Runs a few steps | motion | yes | ❌ | the robin flies in (0.27-1.33 s) and lands at x=30.0, right at the worm; the "runs" are three moves of 0.2-0.3 u each (x 30.0 -> 30.2 -> 30.5, trace 2.8 s, 4.67 s), speed 4.5 u/s for about 3 frames. No run is seen, on lawn or beach |
| 2 | Stops dead | rhythm/timing | yes | ✅ | each stop is instant: speed 4.5 -> 0 in one frame (2.8 -> 2.93 s) |
| 3 | Stands tall | pose | yes | ✅ | pitch 0.55, neck 1.2 for about 0.7 s three times (1.47-1.87 s, 2.93-3.6 s, 4.8-5.33 s); sheet 2.0 s shows the upright chest-out stance |
| 4 | Cocks its head to one side | pose | yes | 🟡 | after each stand: pitch 0.15, neck 0.5, head -0.6 for 0.5-0.9 s; in side view this is the head dipped forward and down, which is a look at the ground, not a sideways tilt |
| 5 | Stabs at a worm | motion | yes | ✅ | 6.12 s peck speed 1.1, pitch -0.4 head -1.22 at 6.53 s, red X on the worm at 6.5 s, holds worm 6.5-8.0 s |
| 6 | Head tilt is looking, not listening | no-look | no | — | an explanation |
Verdict: gaps (2)
Tags: ground-gait, head-motion
Fix: Where `Turdus.wormHunt` (pass:445) with `foodSpot(7)` and `toGround(10)`. What: the spot is chosen after `toGround`, so the bird lands within 0.5 u of the worm and "runs" nothing; take the worm site first, `toGround` at least 8-10 u short of it on the side it walks from, then run (`moveOnGround`, run gait, groundSpeed 9 u/s) the three legs of 2-3 u each. For the tilt, a `headTilt` pose value (roll of the head about its long axis) is not drawable; accept the dipped head. Blast radius: `toGround(range)` is shared by every ground feeder; only pass an offset spot to `wormHunt`. Drawing: sideways head tilt not drawable (head pose is pitch only). Effort: S. Depends on: none.
Shares fix with: other lawn hunters that land on the food (`Charadriidae` run-stop birds, killdeer, pipits)
Sheets: AmericanRobin-yard-forage.png, AmericanRobin-beach-forage.png

## Chestnut-backed Chickadee · Glean upside down · `Paridae.hangGlean` (forage)
Cue: Flits to the very tip of a twig and swings underneath it to pick caterpillars and insect eggs from the buds. Few other birds this size feed hanging by their feet.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flits | flight-style | no | ✅ | trace 0.27-3.0 s: flap and fold bounds (flap 0.5/-0.3 alternating, wings folded in about a third of frames, pitch swings +0.5/-0.3), a bounding flight |
| 2 | To the very tip of a twig | pose | yes | ✅ | lands at (95.7, 20.3) at the end of the outermost twig with the leaf cluster (close-burst 3.1 s) |
| 3 | Swings underneath it | motion | yes | ✅ | rotation -0.08 -> -3.14 in 0.3 s (3.07-3.33 s), fully inverted from 3.3 s |
| 4 | Hangs by its feet | pose | yes | ✅ | close-burst 3.3-4.8 s: body hangs under the twig, feet visible above the back gripping the twig, head curled up toward the leaf |
| 5 | Picks caterpillars from the buds | motion | yes | ✅ | take at 4.4 s (holds caterpillar 4.4-4.6 s) and 8.2 s; neck 0.2, head -0.8 nods at 0.2-0.4 s intervals |
| 6 | Insect eggs | no-look | no | — | not drawn as a separate item |
| 7 | Few other birds this size feed hanging | contrast | no | — | claim about other birds |
Verdict: matches
Tags: -
Fix: none. (Sheet `ChestnutbackedChickadee-yard-forage-close-burst.png` shows the inverted pose clearly.)
Shares fix with: -
Sheets: ChestnutbackedChickadee-yard-forage.png, ChestnutbackedChickadee-yard-forage-close-burst.png (3.0-4.8 s)

## Chestnut-backed Chickadee · Hammer open a seed · `Paridae.seedHammer` (seedHammer)
Cue: Takes one seed and leaves. On a branch it pins the seed under both feet and hammers it open with its bill; it never sits on a seed head cracking seeds like a finch.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Takes one seed | motion | yes | ✅ | 0.98 s peck x=40.17, seed in the bill from 1.0 s |
| 2 | And leaves | sequence | yes | ✅ | 1.8-3.2 s: flies up 4.6 -> 27.3 u to a snag branch (x 40 -> 37) with the seed |
| 3 | On a branch, pins the seed under both feet | pose | yes | ❌ | at landing (3.2 s) `hold(null)` removes the seed from the pose; for the 5 s of hammering nothing is drawn under the feet (sheet 3.2-8.4 s) and `carryInFeet` is false |
| 4 | Hammers it open with its bill | motion | yes | 🟡 | trace 3.2-8.4 s: 3 bursts of 5 blows (pitch -0.5/-0.2, head -1.4/-0.9, 0.1 s per blow, 10 Hz), 'chip' burst after each; the bill strikes nothing because there is no seed, but the blows read as hammering |
| 5 | Never sits on a seed head cracking | contrast | yes | ✅ | cracks on the branch at 27 u, not on the weeds; the seed head visit lasts 0.4 s |
Verdict: gaps (2)
Tags: prey-handling, stance, effect
Fix: Where `Paridae.seedHammer` (pass:556) and `Bird.take`/`hold` (Bird.ts:1698-1715, `pose.carryInFeet`). What: after `toPerch(['branch'])` keep the seed: `this.hold('seed'); this.pose.carryInFeet = true;` for the three bursts, then `hold(null)` after the last; `drawBird` already draws a carried item at the feet when `carryInFeet` (drawBird.ts:371). Blast radius: `hold` is used by every carrier; `carryInFeet` is also set by `take()` for raptors (Bird.ts:1710), so reset it to false after. Drawing: item at feet already exists. Effort: S. Depends on: none.
Shares fix with: `Bird.crackSeed`-style handling for other tit/jay species (jays' acorn hold), `Corvidae.cache` (the acorn is in the bill, correct there)
Sheets: ChestnutbackedChickadee-yard-seedHammer.png

## Chestnut-backed Chickadee · Move through the trees together · `Paridae.feedTogether` (feedTogether)
Cue: Winter flocks work through the trees together, birds spread out a little, calling back and forth as they hang from twigs and pick insects from the bark, then drift on to the next tree.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Work through the trees together | sequence | yes | 🟡 | flock of 12: all end up in one tree (x about 70-98, sheet 2.6-6.4 s); they move from the shrub and ground to the tree, but that is one hop |
| 2 | Birds spread out a little | pose | yes | ❌ | sheet 3.4-6.4 s: ten of twelve birds overlap on two leaf clusters (a few body lengths across), and the 7 takes are all on the same twig sites (map: red X pile) |
| 3 | Calling back and forth | effect | no | 🟡 | `say(call)` at the start only (1.2 s bubble each); no exchange later in the run |
| 4 | Hang from twigs | pose | yes | ✅ | the lead bird (trace) hangs inverted rotation -3.14 from 3.2 s (same `hangGlean` as the solo); others in the pile look inverted too |
| 5 | Pick insects from the bark | motion | no | 🟡 | picks caterpillars off leaves (food `leafBugs` is on twig tips and leaf clusters), not off bark |
| 6 | Then drift on to the next tree | sequence | yes | ❌ | the run is 6.4 s and ends in the same tree where it began feeding; no second tree |
Verdict: gaps (4)
Tags: flock-formation, flock-sync, timing
Fix: Where `Bird.feedTogether` (Bird.ts:525) and `Bird.feedInFlock` (Bird.ts:537, returns `forage()`); add `Paridae.feedInFlock` override. What: hangGlean for 2 visits at one tree, then `flyTo` the next tree's twig site (`findPerch` with `pick: 'far'`, the habitat has 2-3 trees) and glean again, with each bird choosing its own twig piece (`pieceInReach` already skips pieces a flockmate aims at, `pickPiece`, Bird.ts:~2305); add a spacing constraint in `Flock.seat`-style so birds are at least about 0.7 body length apart. Blast radius: `Bird.feedInFlock` default is shared by every flocking forager; override in Paridae only. Drawing: none. Effort: M (two-tree route, spacing). Depends on: none.
Shares fix with: `Bombycilla`/`Regulus` flock feeding, `Psaltriparus` (bushtits), any flock foraging in a tree
Sheets: ChestnutbackedChickadee-yard-feedTogether.png

## Red-breasted Nuthatch · Creep down the trunk · `Sittidae.creepDown` (forage)
Cue: Head-first down the bark in short jerks, picking insects out of the cracks and pausing to crane its head out and look around. A small bird pointing downward on a trunk is a nuthatch.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Head-first down the bark | pose | yes | ✅ | rotation -1.57 on the trunk from the first frame; sheet 1.2-9.7 s: head toward the ground, black cap at the lower end, y 26 -> 3.7 over 9.7 s |
| 2 | In short jerks | motion | yes | ✅ | 4 steps per descent leg, each 0.1 s over 0.4 body lengths (about 1.9 u) with crouch 0.3-0.4 and 0.1 s stops (trace 0.5-1.0 s, 3.3-4.0 s, 6.3-7.0 s: speed 15-28 u/s then 0) |
| 3 | Picking insects out of the cracks | motion | yes | ✅ | 3 takes at 2.08, 4.93, 8.22 s (peck n=2, speed 0.8, x=32.95, trunk face), red X on the bark and the bug shown at the take |
| 4 | Pausing to crane its head out and look around | pose | yes | ✅ | every fourth step: neck 1.5, head 1.1 for 0.5-0.9 s (1.33-2.0 s, 4.33-4.83 s, 7.33-8.0 s), the head out level from the bark |
| 5 | A small bird pointing downward on a trunk is a nuthatch | contrast | yes | ✅ | the head-down posture is the signature shown in 1 |
Verdict: matches
Tags: -
Fix: none.
Shares fix with: -
Sheets: RedbreastedNuthatch-yard-forage.png

## Spotted Towhee · Double-scratch · `Passerellidae.doubleScratch` (forage)
Cue: A quick hop forward, then both feet kick backward together, throwing leaves behind it (or, on the beach, the seaweed of the wrack line) to uncover insects, sand fleas and seeds. You often hear the rustling in the litter before you see the bird. A chicken scratches one foot at a time.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A quick hop forward | motion | yes | ✅ | trace 3.37-3.43 s: x +1.7 u (0.3 body lengths) with alt up to 0.4 in 0.08 s |
| 2 | Then both feet kick backward together | pose | yes | 🟡 | 3.47-3.57 s: `kickNear = kickFar` swing (feet move 0.4 body lengths back, drawBird.ts:313) while the body hops up to 0.83 u and back; in the close-burst (3.4-4.3 s) the thin legs are mostly lost in the litter and the kick reads as a small shuffle |
| 3 | Throwing leaves behind it | effect | yes | ✅ | burst 'leaf' x3 behind the bird each cycle; close-burst 3.5, 3.7, 3.9 s: brown flecks fly back and up (up to 1 body length) |
| 4 | Beach: seaweed of the wrack line | effect | no | 🟡 | beach sheet 3.2-8.0 s: the same brown leaf flecks fly; the wrack kelp is not drawn flung, only the 'leaf' particle |
| 5 | To uncover insects, sand fleas, seeds | effect | no | ✅ | 3 takes (1.67, 3.88, 6.08 s) on the uncovered spot, the insect drawn at the take |
| 6 | You often hear the rustling | no-look | no | — | sound |
| 7 | A chicken scratches one foot at a time | contrast | yes | — | claim about another bird; this one kicks both feet at once (kickNear and kickFar are set together), consistent |
Verdict: gaps (2)
Tags: ground-gait, effect, wing-pose
Fix: Where `Passerellidae.doubleScratch` (pass:729) and `drawBird` legs (drawBird.ts:308-324). What: draw the kick as feet extended back, not only a swing: give `kick` a pitch, lower `fy` to ground level at the maximum and raise the leg width to `L*0.03`; for the beach, burst a new particle kind 'wrack' (kelp-brown strands) in place of 'leaf' when `habitat === 'beach'`. Blast radius: `kickNear/kickFar` are drawn for the galliform scratch too (chicken scratches one foot at a time, set separately), so the leg change affects both; check the Chicken sheet. Drawing: yes a wrack particle (`World.ts:48` `DEBRIS`). Effort: M. Depends on: none.
Shares fix with: Fox Sparrow `doubleScratch`, `Galliformes` scratch (kick draw), any `burst('leaf')` user on the beach
Sheets: SpottedTowhee-yard-forage.png, SpottedTowhee-beach-forage.png, SpottedTowhee-yard-forage-close-burst.png (3.3-4.3 s)

## American Crow · Drop a clam on the rocks · `Corvus brachyrhynchos.dropShellfish` (dropShellfish)
Cue: Digs a clam at the tideline, flies straight up over rock or pavement, lets go, and follows it down. If it does not break, it goes higher.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Digs a clam at the tideline | motion | yes | ✅ | 1.07 s peck n=3 at x=51.8 (tideline, orange box), clam in the bill from 1.3 s |
| 2 | Flies straight up | motion | yes | 🟡 | 2.67-3.5 s: pitch 0.93 (53 degrees nose-up), rises 23 u (3.1 body lengths) while moving 5 u sideways; steep but not vertical |
| 3 | Over rock or pavement | pose | yes | ✅ | releases at x=40-46, over the rock at x=44 (map: loop lies over the rock) |
| 4 | Lets go | motion | yes | ✅ | 3.5-3.8 s: the clam leaves the bill at the top and falls (grey shell in the frames 3.6-4.2 s) |
| 5 | Follows it down | motion | yes | ✅ | 3.67-4.67 s: dives pitch -0.92 from 23 u to 3 u in 1.0 s, landing on the rock next to the shell |
| 6 | If it does not break, it goes higher | sequence | yes | ❌ | the second climb peaks at alt 23.2 (6.5-6.7 s) against 23.0 for the first (3.5-3.7 s): the same height, since both flights target `rock.y + 17` (`dropOnRocks`, Bird.ts:1560) |
Verdict: gaps (2)
Tags: dive-height, timing, effect
Fix: Where `Bird.dropOnRocks` (Bird.ts:1546, loop at ~1558). What: raise the drop height each try: `y: rock.y + 17 + 9 * (tries0 - tries)`, i.e. about 17 on the first and 26 on the second (second try needs room: stage top 51, rock top about 6). Increase the chance of a second try to make the contrast visible (currently `Math.random() < 0.5 ? 2 : 1`, so half the runs never show it). Blast radius: gulls (`Larus.dropShellfish`) call the same helper; the same escalation is true for gulls, wanted. Drawing: none. Effort: S. Depends on: none.
Shares fix with: Glaucous-winged Gull `dropShellfish`
Sheets: AmericanCrow-beach-dropShellfish.png

## American Crow · Feed as a flock · `Corvus brachyrhynchos.feedTogether` (feedTogether)
Cue: A loose group walks across a field or beach together, picking up insects and turning over seaweed for sand hoppers, while one or two birds watch from a perch above.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A loose group walks across a field or beach together | motion | yes | ❌ | flock of 12, yard 19.6 s and beach 15.8 s: the birds stand in one clump about 6-8 u across (yard sheet 8.5-14.7 s: a dark bar, bodies overlapping) and the lead bird moves 17 -> 23 u only (beach 24-34). No advance across the ground and not loose |
| 2 | Picking up insects | motion | yes | ✅ | yard: 40 takes (red X pile at x about 18-24), grasshopper held at 6.8 s, 9.5 s |
| 3 | Turning over seaweed for sand hoppers (beach) | effect | no | ❌ | beach sheet (39 takes): crows peck at the wrack site, no flipping of the kelp drawn |
| 4 | One or two birds watch from a perch above | contrast | yes | ❌ | no flock member is on a perch in 19.6 s; every bird is on the ground in the clump (`feedInFlock` = `forage` for all) |
Verdict: gaps (3)
Tags: flock-formation, flock-sync, companion, scene-object, effect
Fix: Where `Bird.feedInFlock` (Bird.ts:537) / `Bird.rollAcross` (Bird.ts:502); add `AmericanCrow.feedInFlock` override. What: `yield* this.rollAcross(find => this.peck(...))` (walks the flock across the land, one bird finds the animal, already used by House Sparrow seedeaters.ts:887 and 1241) and make `Flock.station(this).rank` 0 or 1 birds the sentinels: `findPerch(['treetop','post'])`, then `lookAround(8)`, back to the flock after. Wrack flip: a 'wrack' debris burst or a scene `wrack` item that moves. Blast radius: Bird default `feedInFlock` stays; Corvus override affects Common Raven's flock too if put on `Corvus`, wanted for flocking corvids (jay flocks too, put on `Corvidae`). Drawing: none for the walk; a flipped wrack item is new. Effort: M (walk), M (sentinel); the wrack flip L. Depends on: none.
Shares fix with: `Corvidae` flock foragers (Common Raven, jays), `rollAcross` users, `Hirundinidae.lineUp`-style perch roles
Sheets: AmericanCrow-yard-feedTogether.png, AmericanCrow-beach-feedTogether.png

## Fox Sparrow · Double-scratch · `Passerellidae.doubleScratch` (forage, `Passerella` override in seedeaters.ts:307)
Cue: Two long bouts of hop-and-kick, with leaves flying a body length behind it, enough to hear from across the yard, then it picks up the beetles and grubs it turned up. A towhee does the same, but a Fox Sparrow is the only one with a spotted, rust-tailed look.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Two long bouts | sequence | yes | ✅ | trace: bout 1 at 1.2-6.1 s, bout 2 at 7.8-12.9 s (6 hop-and-kick cycles each, `super.doubleScratch()` twice), about 5 s each |
| 2 | Hop-and-kick | motion | yes | 🟡 | same as the towhee: hop forward 1.7 u then the feet swing back 0.4 body lengths (trace 3.37-3.57 s); legs thin and mostly hidden in the litter |
| 3 | Leaves flying a body length behind it | scale/height | no | 🟡 | 3 'leaf' particles per kick starting 0.4 body lengths behind (`pos.x - f*size*0.4`); the sheet (8.4 s) shows flecks reaching about 1 body length, but only 3 particles |
| 4 | Enough to hear across the yard | no-look | no | — | sound |
| 5 | Then picks up the beetles and grubs it turned up | sequence | yes | 🟡 | 6 takes (pecks at 1.67, 3.88, 6.08, 9.07, 11.15, 12.93 s) fall inside the bouts, after every second kick, not after the bouts; the insects are on the spot (2.1 s, 4.2 s holds) |
| 6 | Only one with a spotted, rust-tailed look | contrast | yes | ✅ | breast spots `#4a2f20` on a pale breast and `tail: #7a3a1c` (rust brown); visible at 2.1 s |
Verdict: gaps (3)
Tags: ground-gait, effect, timing
Fix: Where `Passerella.doubleScratch` (seedeaters.ts:307), `Passerellidae.doubleScratch` (pass:729). What: give `doubleScratch` a `bouts` parameter and a `peck(2)` of the food after each bout, not every second cycle: `for (i < 6) ... if (i === 5) peck` and tune the kick (see Spotted Towhee fix); more leaf particles for the sparrows ('leaf' burst count 3 -> 6, with `dirX`). Blast radius: Passerellidae species, Fox Sparrow, Towhee (same helper). Drawing: none. Effort: S. Depends on: Spotted Towhee fix for the kick drawing.
Shares fix with: Spotted Towhee `doubleScratch`
Sheets: FoxSparrow-yard-forage.png

## Violet-green Swallow · Hawk insects on the wing · `Hirundinidae.hawk` (forage)
Cue: Never still in the air: a few quick flaps, a long swoop or glide, a sharp turn toward an insect, and the bill gapes. Height over the ground and how much of the time the wings are set tell the species apart.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Never still in the air | motion | yes | ✅ | yard 0.27-3.87 s: speed 25-39 u/s throughout, no hover (trace); 5 takes |
| 2 | A few quick flaps | rhythm/timing | yes | 🟡 | flap oscillates every frame for 93 % of the airtime in the yard run (set wings only 7 %, trace flap series), so it is continuous flapping rather than a few flaps |
| 3 | A long swoop or glide | flight-style | yes | 🟡 | `sweepTo({ glide: i % 2 === 1 })` flies set wings only while "cruising"; the beach run shows three set-wing runs (0.80-1.17, 1.40-1.60, 2.73-3.53 s, 30 % of airtime) but the yard run only 7 %; the pitch-swoop (alt 12.9 -> 6.9 -> 22 u) is there |
| 4 | A sharp turn toward an insect | motion | yes | ✅ | 1.2-1.7 s hairpin: pitch -0.75 and y 14 -> 6.9 u in 0.4 s, path loops visible on the map (sheet 1.6-2.4 s) |
| 5 | The bill gapes | effect | yes | 🟡 | beakOpen is 1 for the whole sweep (0.13-3.0 s, `hawk` sets it before `sweepTo`), not as it nears an insect |
| 6 | Height over the ground tells the species apart | contrast | yes | ✅ | Violet-green `hawkLow` 12, `hawkHigh` 34 (trace alt 6.9-27 u) vs the default 4-18 (Tree Swallow is lower); a number per species |
| 7 | How much of the time the wings are set tells the species apart | contrast | yes | 🟡 | `glideEvery` 2 vs 4 per species exists, but the set-wing share is 7 % (yard) to 30 % (beach) for the same species, so run-to-run noise exceeds the species difference |
Verdict: gaps (4)
Tags: flight-style, bill-pose, timing
Fix: Where `Hirundinidae.hawk` (summer:67) and `Bird.flyTo` (Bird.ts:801, `flapping = glide ? dist < 3 && land : !cruising || phase < flapDuty`, line 861). What: (a) a sweep is rarely "cruising", so `glide` is often ignored; for a `glide` sweep force `flapping = false` except in the last 0.3 s, e.g. a `FlyOpts.setWings: true`; (b) set `beakOpen = 1` only within about 3 body lengths of the bug (a distance check inside `sweepTo`); (c) flaps: `flapDuty` less than 1 so the quick-flaps-then-glide rhythm repeats within a sweep (cyclePeriod). Blast radius: `sweepTo` is shared by swifts, nighthawks, martins, hummingbird feeders; `flyTo` is the base of every flight, so change only the `glide` branch. Drawing: none. Effort: M. Depends on: none.
Shares fix with: swallow `feedTogether`, `Chordeiles` (nighthawk), swift hawking
Sheets: VioletgreenSwallow-yard-forage.png, VioletgreenSwallow-beach-forage.png

## Violet-green Swallow · Hawk insects together · `Hirundinidae.feedTogether` (feedTogether)
Cue: The flock feeds together over water or a field, each bird swooping and twisting after flying insects, often low over the surface in bad weather.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The flock feeds together | flock-sync | yes | ✅ | beach: 18 birds all hawking inside the swarm box, 90 takes in 7.7 s (sheet 0.6-3.1 s) |
| 2 | Each bird swooping and twisting after insects | motion | yes | ✅ | lead bird: pitch -0.75..+0.8, y 6.9-27 u, loops; flockmates cross at different heights and directions in every frame of the beach sheet |
| 3 | Over water or a field | scene-object | no | 🟡 | the swarm sits over the beach sand/rocks (3-8 u high) on the beach and over the lawn in the yard; no water for the beach scene's swarm, though there is a bay on the right |
| 4 | Often low over the surface in bad weather | contrast | no | 🟡 | height is 3-8 u on the beach (alt min 0, max 33), but there is no weather/low-mode; the low height is the swarm site, not a condition |
Verdict: gaps (2)
Tags: scene-object, flock-formation
Fix: Where the swarm site in `src/birds/core/food.ts` (`swarm`, per scene) and `Hirundinidae.feedTogether`. What: for the beach add a swarm site over the water (a second `x` range with `y` about 3), and choose it for swallows; no weather mode is needed (a low `hawkHigh` when a `lowSky` flag is set could be added, optional). Blast radius: `swarm` is the food of every aerial insect hunter (swifts, nighthawks, Olive-sided flycatchers); a second site would be picked at random by all. Drawing: none. Effort: S. Depends on: none.
Shares fix with: `Hirundinidae.hawk`, other `swarm` eaters on the beach
Sheets: VioletgreenSwallow-beach-feedTogether.png, VioletgreenSwallow-yard-feedTogether.png

## Violet-green Swallow · Line up on a perch · `Hirundinidae.lineUp` (lineUp)
Cue: Swallows rest together in rows on a bare branch or fence, evenly spaced and facing the same way, especially in late summer before they migrate.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Rest together in rows on a bare branch or fence | pose | yes | ✅ | yard sheet 3.4-13.3 s: birds in a row along the tree branch and along the fence top; stay 6-10 s |
| 2 | Evenly spaced | pose | yes | ✅ | `Flock.seat(spacing 0.55 body lengths)` gives a regular row (yard sheet 5.2-13.3 s), tightly packed |
| 3 | Facing the same way | pose | yes | ✅ | `pose.facing = 1` for each after landing; every bird faces right in the yard sheet |
| 4 | Especially in late summer before they migrate | no-look | no | — | season |
| 5 | Beach scene | scene-object | no | 🟡 | the beach has no branch or fence; the row sits on a low drift log/rock at the left (beach sheet 3.4-11.3 s) and the first bird (the traced one) never gets a seat and keeps hawking the whole time (map: loops, `hawk(12)` fallback) |
Verdict: gaps (1) - beach only
Tags: scene-object, flock-formation
Fix: Where `Hirundinidae.lineUp` (summer:81) and `perchInRows` (Bird.ts:563). What: the beach needs a perch row with enough seats (a fence or a longer log; `Flock.seat` runs out of room and the extra bird falls back to `hawk(12)`); add a post/fence to the beach scene or widen the log's seat count (6-7 u per 5 birds). Blast radius: all flock `lineUp` users on the beach. Drawing: a beach fence is a scene object. Effort: M. Depends on: none.
Shares fix with: every `perchInRows` user (waxwing `lineUp`, finches)
Sheets: VioletgreenSwallow-yard-lineUp.png, VioletgreenSwallow-beach-lineUp.png

## Orange-crowned Warbler · Glean from twig tips · `Parulidae.glean` (forage)
Cue: Flits from tip to tip, picking caterpillars and other insects off the leaves and buds, with a flick of the tail between pecks. Compare the height it works and how long it stays at each stop; a warbler that never pauses is typical.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flits from tip to tip | motion | yes | ✅ | 4 stops (x=70, 98, 51, 70; alt 17, 24, 9, 17) reached by short bounding flights (0.2-1.2 s each, flap/fold) |
| 2 | Picking caterpillars off the leaves and buds | motion | yes | ✅ | 5 takes, 8 pecks (n=2 at 1.38, 2.87, 6.25, 7.78 s ...), caterpillar held 1.8-2.0 s and 3.3-3.4 s |
| 3 | A flick of the tail between pecks | motion | yes | 🟡 | tailAngle 0 -> 0.3 rad after each peck (2.5 s, 4.2 s) but held 0.3-0.4 s (0.06 up, 0.12-0.36 s wait, 0.06 down): a raise-and-hold, not a flick |
| 4 | Compare the height it works | contrast | yes | ✅ | `gleanPerches` per species (Orange-crowned `['shrub','twig']`, Townsend's treetops) and the stops range 9-24 u |
| 5 | Compare how long it stays at each stop | contrast | yes | ✅ | `pace` per species (1.2 here, Wilson's 0.4, Black-throated Gray 2.5); stays 3.3 s at each stop here |
| 6 | A warbler that never pauses is typical | contrast | no | 🟡 | stops of 3.3 s with 0.4-1.0 s of dead stillness between peck and tail raise (trace 1.4-1.7 s, 2.0-2.2 s); this species is the deliberate one (pace 1.2), so it contradicts "never pauses" while the Wilson's (0.4) fits |
Verdict: gaps (2)
Tags: peck-rhythm, timing
Fix: Where `Parulidae.glean` (summer:259). What: make the tail flick quick and not held (`tailAngle` up 0.04 s, down 0.06 s, no `wait` between) and move the wait to the end of the peck; scale the wait by `pace` as now. Blast radius: every warbler; Wilson's (pace 0.4) gains the frantic look. Drawing: none. Effort: S. Depends on: none.
Shares fix with: Yellow-rumped Warbler `glean`, Common Yellowthroat `glean`, `Parulidae` family
Sheets: OrangecrownedWarbler-yard-forage.png

## Yellow-rumped Warbler · Flycatch from a perch · `Setophaga coronata.flycatch` (forage)
Cue: Darts out from a branch to snap an insect, banks, and returns. The tail fans on the turn and flashes the yellow rump. Other warblers here glean from leaves and rarely do this.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Darts out from a branch | motion | yes | ✅ | 1.7-2.6 s: pitch -0.85, speed about 26 u/s, drops 14 u (2.7 body lengths) to the swarm; 3 sallies |
| 2 | To snap an insect | effect | yes | ✅ | 2.67-2.8 s: beakOpen up to 1, 'snap!' bubble, takes at 2.6, 5.9, 9.3 s (insect held) |
| 3 | Banks | pose | yes | 🟡 | `roll` 0.7 for 0.1 s at the catch (close-burst 2.7 s): a vertical squash of the sprite (`scale(1, cos roll)`), over before the turn at 3.0-3.4 s where the wings tilt through the pitch loop |
| 4 | Returns | sequence | yes | ✅ | 3.2-4.1 s: loops up to the same perch (x=37.0 at 1.53, 4.13, 7.4, 10.8 s) |
| 5 | The tail fans on the turn | pose | yes | 🟡 | tailFan 1.0 at 2.73 s for about 0.2 s (close-burst 2.7 s shows the tail spread wide), but at the catch and not at the turn that follows (pitch loop 2.87-3.2 s, tailFan 0) |
| 6 | Flashes the yellow rump | pose | yes | ❌ | no rump colour exists: the Look has no `rump` field and `drawBird` has no rump patch (grep `rump` in `src/render/drawBird.ts` and `traits.ts` is empty); the fanned tail is dark gray (close-burst 2.7 s) with only the yellow throat and flank spot showing |
| 7 | Other warblers glean and rarely do this | contrast | no | — | claim about other birds |
Verdict: gaps (3)
Tags: tail-fan, wing-pose, effect, timing
Fix: (a) Rump: Where `Look` in `src/birds/core/traits.ts` and `drawBird` (drawBird.ts, body path). What: add `look.rump?: string` and paint a rump patch where the tail meets the back (above the tail root, drawn before the tail) in `drawBody`; set `#f2cf3a` for this species. Blast radius: new optional field, default none, other species unaffected; it also lets Violet-green Swallow (violet rump), Savannah Sparrow etc. use it. (b) Timing: move the fan to the turn in `flycatch` (summer:381): keep `tailFan: 1` from the catch through the first 0.3 s of the `flyTo(home)` (set it, then clear it with a delayed tween) and bank for 0.3 s. Drawing: yes, rump patch is new. Effort: M (a), S (b). Depends on: none.
Shares fix with: `Hirundinidae` (violet rump on Violet-green), any species with a rump or tail field mark (Northern Flicker, Northern Harrier)
Sheets: YellowrumpedWarbler-yard-forage.png, YellowrumpedWarbler-yard-forage-close-burst.png (2.4-3.4 s)

## Yellow-rumped Warbler · Glean from twig tips · `Parulidae.glean` (glean)
Cue: Between sallies it works the twigs like any other warbler, picking caterpillars off the leaves and buds.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Works the twigs like any other warbler | motion | yes | ✅ | 4 stops (x=74, 98, 70, 74), tip to tip flights, same `glean` as the family; 8 pecks |
| 2 | Picking caterpillars off leaves and buds | motion | yes | ✅ | takes at 2.1, 3.5, 6.7, 8.4, 11.5, 13.1 s (holds caterpillar) |
| 3 | Between sallies | sequence | no | — | context: this behavior runs as its own choice, not interleaved in the sally; no-look |
Verdict: matches
Tags: -
Fix: none (family fix for the tail flick, see Orange-crowned).
Shares fix with: Orange-crowned Warbler `glean`
Sheets: YellowrumpedWarbler-yard-glean.png

## Wilson's Warbler · Wag the tail · `Cardellina.tailWag` (tailWag)
Cue: Stands on a low twig and flips the tail up and around in a jerky circle, again and again. A warbler that never stops moving its tail is this genus.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Stands on a low twig | pose | no | ✅ | on the shrub top at alt 9.2 (trace), upright |
| 2 | Flips the tail up | motion | yes | ✅ | tailAngle 0 -> 0.7 rad (40 degrees) in 0.1 s with tailFan 0.6 (trace 0.03-0.13 s), back to -0.1 in 0.1 s |
| 3 | Up and around in a jerky circle | motion | yes | 🟡 | a one-axis up-down flip (angle -0.1 .. 0.7) with a 0.15 s hold between; the tail only pivots in the side view, no circle |
| 4 | Again and again | rhythm/timing | yes | 🟡 | 5 flips at 0.4 s intervals over 2.2 s; the cycle repeats but ends after 2.2 s, "never stops" is a short bout |
| 5 | A warbler that never stops moving its tail is this genus | contrast | yes | — | ID rule; only 2.2 s of tailwag in this behavior and the glean has its own tail raises |
Verdict: gaps (2)
Tags: tail-fan, timing
Fix: Where `Cardellina.tailWag` (summer:491). What: loop for about 5-6 s (i < 12) and add a lateral component by alternating `tailFan` and tail angle (`tailAngle` up then `tailFan` out then angle down) so the tail traces a loop in the side view; the renderer only rotates the tail (drawTail, drawBird.ts:261), so a circle is not drawable beyond the angle plus fan. Blast radius: Cardellina only. Drawing: a circular tail path needs a lateral tail offset field; not drawable now. Effort: S (longer bout), L (circle drawing). Depends on: none.
Shares fix with: `Empidonax.tailFlick`, `Seiurus`/`Motacilla` wagtails and other tail bobbers
Sheets: WilsonsWarbler-yard-tailWag.png

## Common Yellowthroat · Glean low · `Parulidae.glean` (forage)
Cue: Works low through grass and weeds, mostly out of sight, hopping and picking insects off stems near the ground.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Works low | pose | yes | ✅ | after landing at 1.9 s the bird stays on the ground (alt 0-4.8, `gleanPerches ['shrub']` but `mealRange(true)` sends it to the grass food at x=17-25) |
| 2 | Through grass and weeds, mostly out of sight | scene-object | yes | ❌ | the yard lawn is bare: the bird is in full view on open turf in every frame (sheet 2.0-15.5 s); no grass or weeds drawn to hide it |
| 3 | Hopping | motion | no | 🟡 | it moves between spots by short flights (alt 4.7-4.8 u, trace 5.1-5.8 s and 8.9-9.6 s, 6.9 u apart), not hops |
| 4 | Picking insects off stems near the ground | motion | yes | 🟡 | 8 takes at x=16.6-24.6 on the ground (grasshopper on the turf); no stems, the bill is down at ground level |
Verdict: gaps (3)
Tags: scene-object, ground-gait
Fix: Where `Parulidae.glean` (summer:259) and `Bird.moveOnGround` (Bird.ts:1288, hop gait only if `ecology.gait === 'hop'`); the scene in `src/birds/core/World.ts` habitats. What: (a) add a `tallGrass` scene object (grass clumps tall enough to hide a 5-u bird, drawn in front of the bird) at the grassBugs site; (b) for hopping, set `ecology.gait: 'hop'` on Geothlypis so `glean` uses `moveOnGround` between close spots (`foodSpot(8)` is within about 8 u, but `glean` uses `flyOver`, summer:262: replace with `moveOnGround` when both spots are on land and under 8 u apart). Blast radius: (a) other grass-site foragers (Savannah Sparrow, pipits) would also hide; wanted. (b) `glean` is the shared warbler method; limit by distance. Drawing: yes, a foreground grass layer (drawn after birds). Effort: L (a), S (b). Depends on: none.
Shares fix with: Savannah Sparrow `forage`, `Anthus` pipit, any "mostly out of sight" bird (rails, bitterns)
Sheets: CommonYellowthroat-yard-forage.png

## Common Yellowthroat · Pop up and sing · `Geothlypis.popUp` (popUp)
Cue: Skulks in the low cover, then flies up to an open post or twig, throws its head back to sing, and drops straight back in. The song is the best way to find one.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Skulks in the low cover | pose | yes | ❌ | it starts on the top of the berry shrub at (51, 9.2) in full view, head turns only (trace 0.7-1.3 s head -0.2/-0.3); no cover to be in and not hidden |
| 2 | Flies up to an open post or twig | motion | yes | 🟡 | 1.4-2.6 s: flies 21 u level-ish to the fence post at (72, 6.0), alt 9.2 -> 6.0 (it goes down, not up); it is open (fence top) |
| 3 | Throws its head back to sing | pose | yes | ✅ | 2.7-4.3 s: pitch 0.40, neck 1.2, head 0.45 (chin up) with beakOpen 1/0.3 five times; sheet 3.0-4.2 s |
| 4 | Drops straight back in | motion | yes | ❌ | 4.7-5.9 s: returns the way it came, level glide (alt 6.0 -> 9.0, x 72 -> 51 over 1.2 s) to the shrub top; not a drop, and it lands on top of the shrub rather than into it |
| 5 | The song is the best way to find one | no-look | no | — | advice |
Verdict: gaps (3)
Tags: takeoff-landing, scene-object, arc-path
Fix: Where `Geothlypis.popUp` (summer:564). What: start inside the shrub (a `cover` perch: draw the bird behind the shrub front layer, or at `y` 3 and the shrub drawn over), pick the post nearest and higher than the shrub (fence post top, snag) and fly up at an arc; on return `flyTo` straight down into the shrub (`pos.y` falling at speed 1.5, wings half-folded). Blast radius: `Geothlypis` only; hiding needs the scene layer to draw some shrubs over the bird (`World` draw order). Drawing: a draw-over-bird layer is new. Effort: L (layer), S (route/descent). Depends on: tallGrass/cover layer from the Common Yellowthroat glean fix.
Shares fix with: Common Yellowthroat `glean` (cover layer), any skulker that pops up (wrens, sparrows, Marsh Wren)
Sheets: CommonYellowthroat-yard-popUp.png

## Western Tanager · Work along the canopy · `Piranga.canopyCreep` (forage)
Cue: Moves from branch to branch at a slow pace, stopping to stare for several seconds before reaching out to take an insect or a berry. Compare the pause length with a warbler's.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Moves from branch to branch at a slow pace | motion | yes | ✅ | flights at `speed: 0.6` (13 u/s, 2.4 body lengths/s; 2.8 s for a 37 u hop, 0.27-3.07 s) vs the warbler's quick bounds |
| 2 | Stopping to stare for several seconds | pose | yes | 🟡 | stops 3.07-6.0 s and 8.8-11.8 s (about 3 s), `lookAround` head swings -0.32..+0.3 rad rather than a fixed stare; the body is still |
| 3 | Before reaching out | sequence | yes | ✅ | 6.0-6.4 s: neck 1.3, head 0.3 leaning out, peck at 6.17 s, take holds caterpillar 6.6-7.2 s |
| 4 | To take an insect or a berry | motion | no | ✅ | caterpillar here (`eats: leafBugs`); berries are taken by `pluckFruit` |
| 5 | Compare the pause length with a warbler's | contrast | yes | 🟡 | the Tanager stops 3.0-3.7 s; the Orange-crowned Warbler 3.3 s per stop (pace 1.2); the difference only shows against Wilson's (0.4) and Yellow-rumped glean (about 2.5 s); the contrast is within run-to-run noise |
Verdict: gaps (2)
Tags: timing, head-motion
Fix: Where `Piranga.canopyCreep` (summer:669, `lookAround(rand(1.5, 3))`) and `Parulidae.pace`. What: lengthen the Tanager's stare to `rand(3, 6)` and hold the head fixed (`poseTo({ head: 0.1 })` and a slow 0.2 s turn once) instead of `lookAround`'s 0.25-0.9 s glances; leave the warbler pauses as set (pace per species). Blast radius: Piranga (Western Tanager and the Summer Tanager if present). Drawing: none. Effort: S. Depends on: none.
Shares fix with: Orange-crowned Warbler `glean`, other slow canopy birds (vireos, `Vireo` pace)
Sheets: WesternTanager-yard-forage.png

## Western Tanager · Pluck a berry · `Cardinalidae.pluckFruit` (pluckFruit)
Cue: Reaches out from a perch, snips a berry with the heavy bill, then tips its head back and swallows it whole. Fruit is a large part of the late-summer diet.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Reaches out from a perch | pose | yes | ✅ | 1.4-1.6 s: pitch 0.5, neck 1.1, head -0.5 on the shrub top (alt 6.0), the red berry at the bill |
| 2 | Snips a berry with the heavy bill | motion | yes | 🟡 | the berry appears in the bill at 1.6 s (take) and beakOpen stays 0 through the run (trace 0-4.7 s): the snip is a pose change and no bite |
| 3 | Then tips its head back | pose | yes | ✅ | 2.1-2.3 s: neck 1.2, head 0.8 (head thrown back), 3.5-4.1 s same for the second berry |
| 4 | Swallows it whole | motion | yes | ✅ | the berry in the bill vanishes at 2.2 s (carry `berry` 1.6-2.2 s) and at 4.2 s |
| 5 | Fruit is a large part of the diet | no-look | no | — | diet |
Verdict: gaps (1)
Tags: bill-pose
Fix: Where `Bird.swallowFruit` (Bird.ts:~540) after `reachFor`. What: open the bill before the take (`beakOpen: 0.8` for 0.1 s as the bill reaches the berry) and snap shut on it; one line in `reachFor` (Bird.ts:1833) or `swallowFruit`. Blast radius: all fruit eaters (waxwings, thrushes, tanagers, finches via `reachFor`), wanted. Drawing: none. Effort: S. Depends on: none.
Shares fix with: waxwing berry feeding, `reachFor` users (grosbeaks, pigeons)
Sheets: WesternTanager-yard-pluckFruit.png

## Black-headed Grosbeak · Crack a seed · `Pheucticus.crackSeed` (crackSeed)
Cue: Takes a seed to a branch and works it between the two halves of the bill with a slow, rolling chewing motion, then drops the husk. A finch does the same on a smaller scale; the grosbeak takes visibly longer.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Takes a seed to a branch | sequence | yes | ✅ | 0.87 s take at the seed head (x=40, alt 4.6), flies 4.6 -> 27 u to the branch carrying it (seed in the bill 1.0-4.2 s) |
| 2 | Works it between the two halves of the bill | motion | yes | ✅ | seed visible in the bill while the bill opens and closes (sheet 2.8-4.4 s) |
| 3 | A slow, rolling chewing motion | rhythm/timing | yes | ❌ | beakOpen 0.56 <-> 0.04 every 0.24 s (about 4 chews/s, trace 2.6-3.2 s): a quick open-close, not slow; no rolling (the head sways -0.28/-0.02 only) |
| 4 | Then drops the husk | effect | no | 🟡 | after 6 chews (1.5 s) the seed disappears and a 3-particle 'chip' burst follows; the husk itself is not shown falling |
| 5 | A finch does the same on a smaller scale; the grosbeak takes visibly longer | contrast | yes | 🟡 | 1.5 s of chewing; the finch's `crackSeed` shares the same 6 cycles, so any time contrast comes only from its own numbers (the Black-headed Grosbeak has the same code as the other `Pheucticus`/finch users); check the finch to compare |
Verdict: gaps (3)
Tags: bill-pose, timing, effect
Fix: Where `Pheucticus.crackSeed` (summer:735). What: make the chew slow and rolling: 0.35-0.5 s cycles (`poseTo({ beakOpen: 0.6, head: -0.3 }, 0.25)` then closed 0.25) for 8 chews (about 4 s) with a lateral `head` sway of +-0.15 each cycle; then drop the husk as a small falling 'chip' (a `world.emit('husk', ...)` with gravity) at the bill. Give the finch case a smaller cycle count. Blast radius: Pheucticus only; check `Fringillidae`'s version for the contrast. Drawing: bill roll is not drawable beyond `beakOpen`; head sway is available. Effort: S. Depends on: none.
Shares fix with: `Paridae.seedHammer` (seed handling), finch `crackSeed` (contrast pair)
Sheets: BlackheadedGrosbeak-yard-crackSeed.png

## Western Flycatcher · Flick the tail up · `Empidonax.tailFlick` (tailFlick)
Cue: Perched upright, the tail jerks sharply upward and drops back slowly, many times a minute. Empidonax flick up; a phoebe wags its tail down and up.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Perched upright | pose | no | ✅ | pitch 0.60 for the whole run (trace 0-4.8 s), the vertical stance from 0.0 s in the sheet |
| 2 | The tail jerks sharply upward | motion | yes | ✅ | tailAngle 0 -> 0.6 rad (34 degrees) in 0.07 s (trace 0.0-0.1 s, 0.93-1.0 s, 2.53-2.6 s); the raised tail shows at 1.0, 2.0, 2.6, 3.6 s |
| 3 | And drops back slowly | rhythm/timing | yes | 🟡 | down in 0.12 s vs 0.07 s up, 1.7 times as slow, still quick (0.6 -> 0 in 7 frames) |
| 4 | Many times a minute | rhythm/timing | no | ✅ | 5 flicks in 4.8 s (one every 0.4-1.0 s, `wait(rand(0.4, 1))`), about 60 a minute |
| 5 | Empidonax flick up; a phoebe wags down and up | contrast | yes | ✅ | the tail starts at `tailCock` (0) and goes up only (never below 0); the phoebe's down-and-up is a different species' behavior |
Verdict: gaps (1)
Tags: tail-fan, timing
Fix: Where `Empidonax.tailFlick` (summer:803). What: slow the drop: `poseTo({ tailAngle: tailCock }, 0.3)` instead of 0.12 and keep the 0.07 s snap up. Blast radius: Empidonax only (Pacific-slope/Western Flycatcher, Hammond's, Dusky, Willow). Drawing: none. Effort: S. Depends on: none.
Shares fix with: `Cardellina.tailWag`, `Sayornis.tailFlick` (phoebe, down-and-up wag, `raptors.ts:1114` is a different class)
Sheets: WesternFlycatcher-yard-tailFlick.png

## Rules questions

1. **Sentinel crow in the flock (American Crow `feedTogether`).** The cue wants "one or two birds watch from a perch above". That is a flockmate doing something different on a perch, not a companion bird in the sense of the rules (it is already part of the flock), so I read it as allowed, but the flock rule says "a bird feeds alone"; confirm that a flock behavior may give some members a perch job. Affects: American Crow feedTogether, any corvid or goose flock with sentinels.
2. **Tall grass cover and a draw-over layer.** "Out of sight" for the Common Yellowthroat (glean, popUp) needs a grass or shrub layer drawn over the bird; the current scene objects are drawn under birds. Needs a new scene object (tallGrass) and a draw order change. Affects: Common Yellowthroat forage and popUp, Savannah Sparrow, any skulker.
3. **Wrack/seaweed being flung or turned over.** Crow `feedTogether` (beach) and Spotted Towhee beach scratch want kelp flung; today only the 'leaf' particle exists. A new particle kind or a movable wrack item is a scene-art decision. Affects: American Crow feedTogether, Spotted Towhee beach, Fox Sparrow beach, Corvidae forage on the beach.
4. **Bill snap sounds and "calls".** Several cues describe sounds (snap, scream, rustle). I graded the visible part (bill open, bubble) and called the sound no-look; say if a mouth-open bubble counts as showing the sound.
5. **Sally distance is set by where the swarm is, not by the species' `sallyRange`** (Olive-sided Flycatcher). Making range matter means placing the swarm nearer the perch or sampling it close to the perch; the swarm site is shared by every aerial feeder. Affects: Tyrannidae.sally, Setophaga flycatch, Hirundinidae.

## Mechanisms

- **Hop helper with height** (`hop(dx, height)` from `moveOnGround`'s inline tween): Steller's Jay crest display, towhee/sparrow hop-forward, Common Yellowthroat low hops, any scold or display bounce.
- **Shared item at the feet** (`hold(item)` + `carryInFeet` while perched): Chickadee seedHammer (seed pinned), jays and nuthatches wedging a nut, tits and woodpeckers holding a cone.
- **Beak open at the strike** (`strikeAt` option `snap`, bill opens only near the prey): Olive-sided Flycatcher snap, swallow gape, Yellow-rumped flycatch snap, swifts and nighthawks.
- **Tail pose through the turn** (hold `tailFan` through the return flight, `look.rump` patch): Yellow-rumped flycatch, Raven wedge in the soar, Wilson's/Empidonax flicks, any tail display.
- **Per-species rhythm data** (song note pattern, flick up/down times, chew cycle): `sing` rhythm, `tailFlick`, `crackSeed`, `Parulidae.glean` flick; one `ecology` or class-field per behavior rather than fixed numbers in the generator.
- **Flock roles and routes** (`feedInFlock` overrides using `rollAcross`, `Flock.station().rank` for sentinels, two-tree route with spacing): Crow `feedTogether`, Chickadee `feedTogether`, other flocking feeders (Brewer's Blackbird, finches).
- **Scene cover layer** (a tall-grass or shrub layer drawn over the bird plus a draw order): Common Yellowthroat (both units), Savannah Sparrow, wrens, rails.
- **Escalating retry** (drop height rises each try): crow and gull `dropShellfish`.
- **Seeded run variance**: the swallow glide share swung between 7 % (yard) and 30 % (beach); behaviors that rest on "how much of the time" need a rate check across seeds (use `--seed=2..` before fixing).
