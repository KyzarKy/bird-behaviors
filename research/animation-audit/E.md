# Ledger, batch E (waterfowl, 32 units)

Sheets are in `notes/anim-audit/sheets/E/` (plain `--all` per species, seed 1, beach scene unless noted; `*-close*` and `*-burst*` files are the extra views).
Scale: stage top is 51 units, water starts at x=58 and shelves 0.3 u per u (SHELVE), so x=84 is about 7.8 u deep.
Drawn lengths (body lengths, BL): Mallard 8.05 u, Bufflehead 6.79, Teal 6.79, Pintail 8.46, Wigeon 7.62, Goldeneye ~7.6, Scoter 7.62, Scaup 7.34, Ring-necked 7.04, Ruddy 6.92, Harlequin 7.16, Long-tailed 7.89, Red-breasted Merganser 7.89, Hooded 7.39, Brant 8.36, Canada 9.79, White-fronted 8.75, Trumpeter Swan 11.93.
Things that apply to every unit below:
- All dives (Bufflehead, scaup, scoter, merganser, etc.) are one routine, `Bird.diveUnder` (`src/birds/core/Bird.ts:1116`): a 0.3 s forward tip to pitch about -0.9, then down, along, up. They differ only in `diveTime`, `diveSpan`, `diveLeap`, `beforeDive` and the food.
- `drawBird.ts:308` skips the legs when the bird is afloat or submerged, so no waterfowl foot is ever drawn on the water (paddling, pattering and "splash of the feet" cannot show).
- Flock sheets are framed on the whole flock at fixed zoom (1.2), `--close` does not zoom them, and the trace follows the first bird only. Flock claims are graded from the sheet at that scale plus the code; a per-bird look at the second bird was not possible.
- The `forage` unit rows share one method but each species has its own cue, so each is graded separately.

## Mallard · Dabble and tip up · `Anatidae.forage` (forage)
Cue: Stern in the air, head and neck under, feet paddling to hold position while it pulls up seeds, weed and small snails from the bottom. It reaches only as far as its neck allows, so the length of the upended stretch of body tells long-necked Pintails from short-necked Teal. A diving duck never does this.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Stern in the air (body tipped up) | pose | yes | 🟡 | 1.6-2.6 s: tail above the waterline, but trace min pitch -0.61 (35 deg); 2nd upend at 4.4 s only -0.32, 3rd about -0.6. `upend()` asks for -1.0 (`-clamp(0.5+0.5*reach)`) but `reachDown` stops when the bill meets the bottom, so the tip depends on the water depth under it |
| 2 | Head and neck under | pose | yes | ✅ | trace 0.8-2.6 s: neck -1.45, head -1.50 (straight down), held 2.1 s |
| 3 | Feet paddling to hold position | motion | no | ❌ | position held (x 66.40 constant, 0.8-2.8 s) and code sets `stride` (waterfowl.ts:218), but drawBird.ts:308 draws no legs when afloat; no foot visible in any frame |
| 4 | Pulls up seeds, weed, snails from the bottom | effect | no | ✅ | 2.7 s, 5.9 s, 9.4 s: weed held at the bill on surfacing; 3 takes at the bottom (red X below the box) |
| 5 | Upended stretch tells long-necked Pintail from short-necked Teal | contrast | yes | ✅ | extra sheets `NorthernPintail-beach-forage`, `GreenwingedTeal-beach-forage`: min pitch Pintail -0.87, Mallard -0.61, Teal -0.38; neck-down time 2.5 / 2.1 / 1.8 s. Real but depends on where the weed is (see claim 1) |
| 6 | A diving duck never does this | contrast | no | — | statement about other birds; no diving duck here runs `tipUp` |
Verdict: gaps (2)
Tags: stance, tail-fan, effect
Fix: (a) Feet: `drawBird.ts:308` condition `!flying && !afloat && !bird.submerged`; draw the legs when afloat if `p.stride != 0` (a paddling kick below the waterline, translucent like the submerged body); L. Blast: any afloat bird that sets `stride` (takeoffRun, diveUnder paddling `Bird.ts:1199`, snorkel) would start showing feet, which is wanted. (b) Tip height: `Anatidae.tipUp` (waterfowl.ts:200) picks the spot with `moveOnGround(deepest - ahead)`; add a floor to the pitch by making `reachDown({pitch}, 0.25, low)` (Bird.ts:1505, `low` param) take a `minPitch`, or choose the tip spot deeper by `water.from + (depth + 1)/SHELVE` so the stern reaches about -1.0; S-M. Blast: Brant, Swan, Wigeon, Teal, Pintail all call `tipUp`; deeper tips are wanted for all but Wigeon (see its unit).
Shares fix with: Brant Feed on eelgrass, Trumpeter Swan Upend, American Wigeon Pluck (feet only)
Sheets: Mallard-beach-forage.png, Mallard-beach-forage-close.png, NorthernPintail-beach-forage.png, GreenwingedTeal-beach-forage.png (+ .trace.json)

## Mallard · Take off from the water · `Anatidae.takeoffRun` (takeoffRun)
Cue: Dabbling ducks spring almost straight up. Diving ducks, geese and swans have to patter along the surface, flapping hard, before they lift. The heavier the bird, the longer the run.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Dabbling ducks spring almost straight up | motion | yes | 🟡 | trace 0.63-1.1 s: 0.2 s crouch, then rises 10 u while moving 15 u forward (about 35 deg). Run 2.1 u (0.26 BL), liftoff at 0.63 s. Teal run 0.8 u (0.12 BL) but the same slope (alt 8.0 over x 12.1 in 0.5 s). Climb is `flyTo({x: to+dir*14, y: 9})` (waterfowl.ts:164) for every duck |
| 2 | Diving ducks, geese, swans run along the surface before lifting | contrast | yes | ✅ | extra takeoffRun sheets: run before air Bufflehead 5.1 u (0.75 BL, 0.9 s), Canada 9.1 u (0.93 BL, 1.27 s), Swan 16.1 u (1.35 BL, 1.87 s) |
| 3 | Pattering feet | motion | yes | ❌ | `stride` set (waterfowl.ts:159) but no legs drawn afloat (drawBird.ts:308); one splash burst at the end of the run (waterfowl.ts:163), none along it |
| 4 | Flapping hard during the run | motion | no | ✅ | trace 0.1-0.6 s: wings open, flap swings -0.99..+0.94 each frame pair |
| 5 | Heavier bird, longer run | contrast | yes | ✅ | run length in BL: Teal 0.12, Mallard 0.26, Bufflehead 0.75, Canada 0.93, Swan 1.35 (ordering matches mass) |
Verdict: gaps (2)
Tags: takeoff-landing, ground-gait, splash
Fix: (a) Steeper dabbler climb: `Anatidae.takeoffRun` waterfowl.ts:164, replace the fixed `dir*14, y: 9` with a per-class `climbSlope` field (dabblers about 70 deg: `to + dir*4, y: 12`; divers/geese/swans keep about 35 deg); S. Blast: only waterfowl call takeoffRun. (b) Pattering: the feet fix in the Mallard Dabble unit plus a splash per stride inside the tween (`this.world.burst('splash', ...)` every 0.15 s); M, depends on the drawBird legs-afloat change.
Shares fix with: Mallard Dabble and tip up (feet); every duck/goose with takeoffRun
Sheets: Mallard-beach-takeoffRun.png, Bufflehead/CanadaGoose/TrumpeterSwan/GreenwingedTeal-beach-takeoffRun.png

## Mallard · Court in a group · `Anas.courtGroup` (courtGroup)
Cue: From fall into winter, several drakes gather round the hens and display together: a sudden rear-up that flicks a spray of water off the bill with a sharp whistle, and a pose with head and tail raised high.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Several drakes gather round the hens | sequence | no | 🟡 | sheet 0-14.9 s (flock of 9): hens in a left cluster, drakes in a right cluster about 12 u apart; no one moves toward the hens |
| 2 | Display together, in bursts | rhythm/timing | no | ✅ | code: each drake waits `rand(0.5,2.5)` between 3 displays, offset by `stagger*2`; first bird displays at 1.8-2.4 s, 3.5-4.6 s, then twice more |
| 3 | Sudden rear-up | motion | yes | 🟡 | trace 2.0-2.2 s: pitch 0.15 -> 0.45 in 0.2 s (fast) but only 26 deg; neck 0.97 -> 1.30; body does not lift out of the water (alt 0) |
| 4 | Flicks a spray of water off the bill | effect | yes | 🟡 | `burst('splash', billTip.x, 0, 3)` fires at the dip (1.9 s, head -1.0, pitch -0.15), before the rear-up; 3 particles on the surface, not thrown off the bill at the rear-up (sheet burst 1.7-2.6 s) |
| 5 | Sharp whistle | no-look | no | — | sound; `say('a sharp whistle')` only draws text |
| 6 | Pose with head and tail raised high | pose | yes | ✅ | trace 3.5-4.5 s: neck 1.45, head 0.40, tailAngle 0.35 -> 0.80, held 0.6 s; (small at flock zoom, graded from the trace) |
| 7 | Season (fall into winter) | no-look | no | — | text |
Verdict: gaps (3)
Tags: flock-formation, stance, splash
Fix: (a) Rear-up: `Anas.courtGroup` waterfowl.ts:316 -> pitch 0.45 -> about 0.9 and add `crouch` negative / `rise` so the body lifts out of the water (needs a `rise` pose field; or raise `pos.y` by 0.4 BL during the rear-up with `this.pos.y`); M. (b) Spray: move the `burst` from the dip (line 315) to the top of the rear-up and pass 6-8 particles with an upward-forward velocity; check `World.burst` signature (World.ts:48 `DEBRIS`) for an angle argument; S-M. (c) Gather: `courtGroup` could `moveOnGround` toward the hens' x before displaying; M. Blast: `Bucephala.courtGroup` (Goldeneye) has the same gather gap.
Shares fix with: Common Goldeneye Court in a group (gather)
Sheets: Mallard-beach-courtGroup.png, Mallard-beach-courtGroup-close-burst.png (close does not zoom flocks)

## American Wigeon · Pluck at the surface · `Anatidae.forage` (forage, `Mareca` cue)
Cue: Mostly stays level, dipping the bill to pull weed off the surface or off the bottom of the shallows, with little tipping up. Compare the Mallard's full upend.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Mostly stays level | pose | yes | 🟡 | trace: min pitch -0.39 (22 deg) at 2.5-3.8 s, vs Mallard -0.61; Teal -0.38. Not level, and the neck goes fully straight down (-1.45, head -1.5) exactly as the Mallard's |
| 2 | Dips the bill to pull weed off the surface | motion | yes | ❌ | all 3 takes are at the bottom (red X below the waterline, sheet 3.8 s, 6.4 s, 9.1 s); no surface take anywhere |
| 3 | Or off the bottom of the shallows | motion | no | ✅ | takes at the seabed; weed held on surfacing |
| 4 | Little tipping up, in contrast with the Mallard | contrast | yes | 🟡 | same `tipUp` as the Mallard with `reach` 0.6 (waterfowl.ts:525) giving a smaller tilt (-0.39 vs -0.61); the two are hard to tell apart in the sheets |
Verdict: gaps (3)
Tags: stance, head-motion, scene-object
Fix: add a level-dip variant to `Anatidae`: `protected feedStyle: 'upend' | 'dip'`; in `tipUp` (waterfowl.ts:200) for `'dip'` skip `upend()` and instead `reachDown({neck: -0.7, head: -0.6, neckExt: ...}, 0.2)` with pitch held 0.1, a brief 0.3 s nip, repeated 3-4 times per stop; take from the bottom where it is shallow and from a floating weed piece otherwise. A surface take needs food at the surface: a `scene-object` (floating weed / eelgrass patch at y 0 in `World` food kinds, `src/birds/core/food.ts`) or reuse the existing bottom food and accept bottom-only. Set `Mareca.feedStyle = 'dip'` (waterfowl.ts:480 area). Effort M (pose only) or L (surface food). Blast: only Mareca (Wigeon) uses it.
Shares fix with: none in this batch
Sheets: AmericanWigeon-beach-forage.png

## American Wigeon · Graze ashore · `Mareca.graze` (graze)
Cue: Comes up the beach and crops short grass like a small goose, walking steadily with the head low. Mallards and Pintails seldom do this.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Comes up the beach | motion | no | ❌ | 0.2-2.6 s: it flies from the water (x 68) to the grass at x 13, peak 14 u high, 2.4 s in the air (`travelTo` flies when afloat); no walk out of the water |
| 2 | Crops short grass like a small goose | motion | yes | ✅ | 5 takes, bill to the ground (neck -0.61, head -1.0, crouch 0.30), grass held; 4 pecks of 0.4 s per bite |
| 3 | Walking steadily | ground-gait | no | ✅ | trace 3.0-3.6 s and 5.6-6.4 s: 0.6 u per 0.2 s (3 u/s, 0.4 BL/s) constant; 13.3 u walked in 13.3 s on the ground |
| 4 | Head low | pose | yes | 🟡 | while walking neck 0.95, head 0.0 (level and upright); the head is low only during the bites |
| 5 | Mallards and Pintails seldom do this | contrast | no | — | other birds; `Anas` has no `graze` behavior |
Verdict: gaps (2)
Tags: takeoff-landing, ground-gait, head-motion
Fix: (a) Walk up the beach: `Anatidae.grazeOnLand` waterfowl.ts:258 calls `travelTo`, which flies from the water. Add a `walkOut` option to `Bird.travelTo` (or a small `*toShoreOnFoot()`: `moveOnGround` to `water.from`, then walk the sand) used by dabblers/wigeons; M. Blast: every `travelTo` caller (grazers: geese, Wigeon; many non-waterfowl) so make it opt-in. (b) Head low while walking: in `moveOnGround` for graze birds set `poseTo({neck: rest.neck - 0.4, head: -0.6})` while walking (a `grazing` flag on `Anatidae`); S. Blast: Canada, White-fronted and Wigeon walks.
Shares fix with: Canada Goose Feed, Greater White-fronted Goose Feed (walking head height)
Sheets: AmericanWigeon-beach-graze.png

## Bufflehead · Dive · `Anatidae.forage` (forage, `Bucephala` cue)
Cue: Pops up and down with a small forward jump, spending only a few seconds under, and comes up with a small mussel or crab from the bottom. It surfaces within a few yards of where it went down.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Pops up and down (repeated short dives) | sequence | yes | ✅ | events: 5 dives, at 0.77, 4.27, 7.77 s, ...; each surfaces, swallows, paddles, then goes again |
| 2 | Small forward jump | motion | yes | 🟡 | trace 0.6-0.8 s: y peaks at 0.16 u (0.02 BL) while pitch goes to -0.79; reads as a tip-over rather than a hop (sheet 0.6-0.8 s) |
| 3 | Only a few seconds under | timing | no | 🟡 | 1.26 s under (0.77 -> 2.03 s); `diveTime` 1.2 (waterfowl.ts:647). Shorter than "a few seconds" |
| 4 | Comes up with a small mussel or crab | effect | no | 🟡 | mussel carried at 1.6-2.9 s (eats 'shellfish' is mussel only); no crab |
| 5 | Surfaces within a few yards | scale | no | ✅ | dx 1.8-1.9 u (0.27 BL) on each dive |
Verdict: gaps (3)
Tags: dive-under, takeoff-landing, timing
Fix: `Bird.diveUnder` (Bird.ts:1116) leap: the Bufflehead sets `diveLeap = 0.3` (waterfowl.ts:567) which gives a 0.16 u hop. Raise to about 1.2 (0.18 BL) for Bucephala and aythyas so the forward hop is visible, S. `diveTime` 1.2 -> 2.0 for Bufflehead would match "a few seconds" but must stay below the Scaup's 3.0 (the Scaup cue says "much longer than a Bufflehead"); S. Blast: `diveLeap` is shared by `Aythya`, `Bucephala`, `Melanitta`, `Histrionicus`, `Clangula` and some alcids, so raise it per class, not in `diveUnder`.
Shares fix with: Greater Scaup Dive, Ring-necked Duck Dive, Harlequin Dive in the surf, Long-tailed Dive deep (leap value)
Sheets: Bufflehead-beach-forage.png

## Bufflehead · Head-throw display · `Bucephala.headThrow` (headThrow)
Cue: Winter and early spring. The head is flung back until the crown touches the rump, bill pointing at the sky, then snapped forward with a splash of the feet. The Goldeneye's throw is wide and slow, the Bufflehead's is a quick nod.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Head flung back until the crown touches the rump | pose | yes | ❌ | close burst 0.2-0.6 s: neck 1.55 (about vertical), head +0.55, pitch 0.13; the head is held upright over the neck, nowhere near the rump (Goldeneye at throwForce 1: neck 1.8, head 1.1, still upright) |
| 2 | Bill pointing at the sky | pose | yes | 🟡 | Bufflehead bill about 45 deg up and forward at 0.3-0.5 s; the Goldeneye's is near vertical (close sheet) |
| 3 | Snapped forward | motion | yes | ✅ | trace 0.55-0.65 s: neck 1.55 -> 0.30, pitch 0.13 -> -0.08 in 0.08 s |
| 4 | Splash of the feet | effect | no | 🟡 | 3-particle burst at the bow (`pos.x + facing*size*0.4`, waterfowl.ts:581) at 0.7-0.8 s, ahead of the head, not at the stern where the feet are |
| 5 | Goldeneye wide and slow, Bufflehead quick nod | contrast | yes | 🟡 | throw time 0.1+0.1k: Bufflehead 0.15 s, Goldeneye 0.2 s; hold 0.2 s both; cycle 1.15 s vs 1.2 s; angle difference real (head 0.55 vs 1.1) but not "slow" |
| 6 | Winter and early spring | no-look | no | — | season |
Verdict: gaps (4)
Tags: head-motion, effect, timing
Fix: `Bucephala.headThrow` waterfowl.ts:572-584: raise the throw angle so the crown reaches the back: `head: 1.1*k` -> about `head: 2.0*k` and `neck: 1.3 + 0.5*k` held near vertical (check the drawn head at head > 1.6; neck hinge has no cap in `drawBird`); make the Goldeneye wind-up slow (`0.1 + 0.3*k` s and hold 0.4) and the Bufflehead a 0.08 s nod with no hold; move the splash to the stern: `this.pos.x - facing*size*0.35`. Effort S (values), M if the head draw needs a stop at the back. Blast: `Bucephala.courtGroup` calls `headThrow` (waterfowl.ts:593); Goldeneye/Bufflehead only.
Shares fix with: Common Goldeneye Court in a group
Sheets: Bufflehead-beach-headThrow.png, Bufflehead-beach-headThrow-close-burst.png, CommonGoldeneye-beach-headThrow-close-burst.png

## Bufflehead · Dive together · `Bucephala.diveTogether` (diveTogether, flock)
Cue: All the birds in a small flock may dive at the same time, for shellfish and crabs in winter.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Birds dive at the same time | rhythm/timing | yes | ✅ | code: `diveTogether` (waterfowl.ts:106) waits until `start + |dx|*0.06` then dives, so all dive within about 1.5 s; sheet 3.6-8.3 s: the flock cluster goes down together, first bird under at 3.87 s |
| 2 | Small flock; "may" (not all) | scale | no | ✅ | flock of 8; one bird at the right edge stays up the whole sheet (edge birds skip 50 percent) |
| 3 | For shellfish | effect | no | ✅ | 30 takes (red X) on the bottom; mussel carried at each surfacing |
| 4 | Winter | no-look | no | — | season |
Verdict: matches
Tags: dive-under, flock-sync
Fix: none needed. (Limit: per-bird states of the other seven birds are not in the trace; judged from the sheet and code.)
Shares fix with: Surf Scoter Dive in waves
Sheets: Bufflehead-beach-diveTogether.png

## Common Goldeneye · Court in a group · `Bucephala.courtGroup` (courtGroup, flock)
Cue: From midwinter, several drakes gather round a hen and throw their heads far back one after another.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Several drakes gather round a hen | sequence | no | 🟡 | sheet 0-9.2 s (flock of 12): hens in a left cluster, 3-4 drakes in a right cluster about 12 u away; nobody closes in |
| 2 | Heads thrown far back | pose | yes | 🟡 | close burst 0.2-0.5 s: neck 1.8, head 1.1, bill vertical; head is upright, not far back (see Bufflehead head-throw claim 1) |
| 3 | One after another | sequence | yes | ✅ | each drake waits `rand(0.5,3)` + `stagger*2` then does 3 throws (waterfowl.ts:591-593); throws overlap little in the sheet (1.0-8.6 s) |
| 4 | Midwinter | no-look | no | — | season |
Verdict: gaps (2)
Tags: head-motion, flock-formation
Fix: same as Bufflehead head-throw (angle) and Mallard court (gather); no extra change.
Shares fix with: Bufflehead Head-throw display, Mallard Court in a group
Sheets: CommonGoldeneye-beach-courtGroup.png, CommonGoldeneye-beach-headThrow-close-burst.png

## Surf Scoter · Dive for mussels · `Anatidae.forage` (forage, `Melanitta` cue)
Cue: A quick flick of the wings, then under. Dives are long for the depth, with the bird hunting along the bottom for mussels. Coming up, a mussel may be swallowed whole at the surface with a few jerks of the neck.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A quick flick of the wings, then under | motion | yes | ✅ | `Melanitta.beforeDive` (waterfowl.ts:731): wings open, flap -0.9 / +0.9 / 0 in 0.19 s, then folded and the dive; trace shows `open` just before each entry |
| 2 | Long dives for the depth | timing | no | ✅ | 3.0 s under on every dive (Bufflehead 1.26 s); depths -2.9..-5.7 u |
| 3 | Hunting along the bottom | motion | no | 🟡 | horizontal travel under water 1.8-4.2 u (0.23-0.56 BL); mostly down-and-up, not along |
| 4 | Mussel swallowed whole at the surface | effect | no | ✅ | carry 'mussel' held at the surface about 1.2 s, then `swallow()` |
| 5 | A few jerks of the neck | head-motion | no | 🟡 | one head-back (neck 1.2, head 0.5 for 0.4 s, waterfowl.ts:248), no repeated jerks |
Verdict: gaps (2)
Tags: head-motion, dive-under
Fix: `Anatidae.swallow` waterfowl.ts:248: replace the single hold by 3 quick tosses: `for (i<3) { poseTo({neck:1.3, head:0.6}, 0.08); poseTo({neck:1.0, head:0.1}, 0.08) }`; S. Blast: all diving ducks (Bufflehead, scaups, scoters, mergansers) share `swallow`; mergansers want a head-first gulp, so fine.
Shares fix with: Red-breasted Merganser Pursuit dive (swallow)
Sheets: SurfScoter-beach-forage.png, SurfScoter-beach-forage-close-burst.png

## Surf Scoter · Dive in waves · `Melanitta.diveTogether` (diveTogether, flock)
Cue: One scoter dives for mussels, the birds beside it follow, and within seconds most of the raft is gone, to pop up again nearly together. Diving together may help them keep their catch from the gulls that wait to steal it.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | One dives first, the others follow in order | sequence | yes | ✅ | code: first = rank 0, others wait `|dx|*0.06` (waterfowl.ts:112); sheet 3.8-6.2 s: first dive at 3.8 s, the cluster follows within 2.4 s |
| 2 | Most of the raft gone within seconds | timing | yes | ✅ | sheet 5.9-7.6 s: cluster mostly under; one bird at the left edge stays up all run |
| 3 | Pop up again nearly together | rhythm/timing | yes | ✅ | same `diveTime` 3.0 for all; surface 6.8-8.2 s cluster, mussels held |
| 4 | Gulls waiting to steal; may help keep the catch | no-look | no | — | explanation; no gull drawn |
Verdict: matches
Tags: dive-under, flock-sync
Fix: none needed. (Limit as for the Bufflehead dive-together unit.)
Shares fix with: Bufflehead Dive together
Sheets: SurfScoter-beach-diveTogether.png

## Harlequin Duck · Dive in the surf · `Anatidae.forage` (forage, `Histrionicus` cue)
Cue: Bobs like a cork in the surf and goes under between waves to pull mussels off the bottom; along rocky shores it works the rock face for crabs too. Other ducks stay out of the surf zone.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Bobs like a cork in the surf | motion | yes | ❌ | trace: alt 0 (y = 0.00) whenever afloat; the water scene has no waves or swell (grep: no wave offset in World/Bird/drawBird) |
| 2 | Goes under between waves | timing | yes | ❌ | no waves, so no timing against them; dives start 0.27, 4.27, 9.1 s on the code's own schedule |
| 3 | Pulls mussels off the bottom | effect | no | ✅ | mussel carried after each dive, takes on the bottom (sheet 1.8-12 s) |
| 4 | Works the rock face for crabs along rocky shores | scene-object | no | ❌ | no crab, no rock face used; the dive is on the sand slope (no rock-face food or dive site in the scene) |
| 5 | Other ducks stay out of the surf zone | contrast | no | — | statement about other birds |
Verdict: gaps (3)
Tags: swim-pose, scene-object, effect
Fix: (a) Surf bob: add a `swell` to the water: `World.swellY(x, t)` (small sine, 0.25 u at 0.5 Hz) added to `pos.y` of every afloat bird each frame in `Bird.update`, and a matching wave line in the water renderer; L (touches every swimmer). Cheaper: `Histrionicus` only applies `pos.y = 0.3*sin(t*3)` while afloat plus a few white spray particles; M. (b) Dive on the wave trough: time `diveBout` start to the swell phase; depends on (a). (c) Rock-face crabs: needs a rock scene object with a crab food kind (`food.ts`) and `catchPoint` support for a vertical face; L. Blast: (a-swell) all swimmers (wanted for ducks, loons, gulls afloat; check the e2e/test height assertions `Math.abs(pos.y) < 0.05` in `Bird.afloat`, Bird.ts:1078 would break).
Shares fix with: none in this batch (any "bobs on waves" cue elsewhere: gulls, grebes, auks)
Sheets: HarlequinDuck-beach-forage.png

## Harlequin Duck · Haul out on a rock · `Histrionicus.haulOut` (haulOut)
Cue: Climbs onto a wave-washed rock to rest, head tucked, often in a tight group. Few other ducks roost on rocks the way harlequins do.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Climbs onto a rock | takeoff-landing | no | ❌ | 0.3-1.4 s: flies from the water (x 68) to a boulder at x 44, perch alt 3.0, 1.1 s of flight; no climb out of the water |
| 2 | Wave-washed rock | scene-object | no | ❌ | rock is a plain grey boulder on dry sand (x 44), no wave or spray at it; the waterline is about 14 u away |
| 3 | Rests | pose | no | ✅ | stands 1.4-6.4 s |
| 4 | Head tucked | pose | yes | ✅ | trace 4.4-6.2 s: neck 0.10, head -2.20, crouch 0.40; crop of sheet 5.8-6.0 s: head laid back on the body, bill out of sight |
| 5 | Often in a tight group | companion | no | ❌ | one bird (flock false) |
| 6 | Few other ducks roost on rocks | contrast | no | — | statement about other birds |
Verdict: gaps (3)
Tags: takeoff-landing, scene-object, companion
Fix: (a) Walk-up: let `haulOut` do `moveOnGround(water.from)` then hop onto the rock, or a short flap-hop `flyTo` with low arc (`Bird.flyTo` options), M. (b) Wave-washed: a rock at the waterline with periodic spray bursts (`world.burst('splash', rockX, rockTop, 4)` every 2 s at the rock base); needs a rock prop whose x sits at the water edge (World.ts:385 puts rocks at x 44-49, on land); the rock choice `toPerch(['rock'], 'near')` (waterfowl.ts:844) can't pick a wet one; L. (c) Tight group: see Rules questions.
Shares fix with: none
Sheets: HarlequinDuck-beach-haulOut.png

## Long-tailed Duck · Dive deep · `Anatidae.forage` (forage, `Clangula` cue)
Cue: Leaps clear of the water to go under and stays down longer than the other ducks, using the wings underwater to reach mussels and other shellfish on the bottom. It comes up well away from where it went down.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Leaps clear of the water | motion | yes | ❌ | trace: y peaks at 0.45 u (0.06 BL) before the dive; close burst 0-0.9 s shows the bird simply tipping forward at the surface |
| 2 | Stays down longer than the other ducks | timing | yes | ✅ | 3.57-3.60 s under vs Scaup 3.04, Scoter 3.03, Bufflehead 1.26; only 0.5 s longer than the next |
| 3 | Uses the wings underwater | pose | yes | ❌ | wings 'folded' the whole time under (trace), drawn translucent with no wing stroke (sheet 2.4-4.4 s) |
| 4 | Mussels and shellfish on the bottom | effect | no | ✅ | mussel held after each dive; depths -5.1..-7.1 u (deepest of the batch) |
| 5 | Comes up well away from where it went down | scale | no | 🟡 | dx 2.8-3.8 u (0.35-0.48 BL), same as the others; `diveSpan` 12 is cut by the food's position (`catchPoint`) |
Verdict: gaps (3)
Tags: dive-height, dive-under, wing-pose
Fix: (a) Leap: `Clangula.diveLeap = 0.6` (waterfowl.ts:918) -> about 2.5 (0.3 BL) so it clears the water; the leap in `diveUnder` is `leap*sin(pi t)` over 0.3 s (Bird.ts:1183); S. (b) Wings under: in `diveUnder` add an option (`underWings`, field on `Bird`, default false): during the 0.6-seconds tween (Bird.ts:1192) set `p.wings='open'` and `p.flap = 0.8*sin(t*seconds*10)`; check that drawBird draws open wings on a submerged bird (the translucent underwater draw should); M. Set `Clangula.underWings = true`; `Melanitta.diveWings` (waterfowl.ts:729, currently just holds the wings open) can fold into it. Blast: `diveUnder` is called by divers.ts (5 sites), shorebirds.ts (2), passagewater.ts:616; leave default false. (c) Farther surfacing: raise `diveSpan` and make `catchPoint` prefer food at `from.x + diveSpan*0.8`; M.
Shares fix with: Surf Scoter Dive for mussels (wings flick), White-winged scoter wings (not in batch), Ancient Murrelet underwater wings (other batch)
Sheets: LongtailedDuck-beach-forage.png, LongtailedDuck-beach-forage-close-burst.png

## Long-tailed Duck · Yodel · `Clangula.yodel` (yodel)
Cue: The drake throws the head up and back, cocks the long tail and gives a rolling, musical call. Winter flocks are noisy, nothing like the silent scoters.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Throws the head up and back | pose | yes | 🟡 | trace 0.2-0.4 s: neck 1.4, head 0.8, pitch 0.3, beak open 1.0; close burst 0.2-0.4 s: head up, bill about 45 deg up and forward, not back |
| 2 | Cocks the long tail | pose | yes | 🟡 | tailAngle 0.3 -> 0.9; the drawn tail is a short dark wedge that lifts slightly (close burst 0.2-0.3 s); `tailLength` 0.45 does not read as "long" |
| 3 | Rolling musical call | no-look | no | — | sound; `say(...)` text only |
| 4 | Noisy flocks vs silent scoters | contrast | no | — | statement about flocks and other birds |
| 5 | Repeated (3 cycles) | rhythm/timing | no | ✅ | 3 cycles of 0.18 / 0.15 / 0.2 s + 0.3 s wait |
Verdict: gaps (2)
Tags: head-motion, tail-fan, bill-pose
Fix: `Clangula.yodel` waterfowl.ts:925: `head: 0.8` -> about 1.6 and `neck 1.4` so the bill points back over the shoulders; `tailAngle: 0.9` -> 1.3; and lengthen the drawn tail for this species: `LongTailedDuck.look.tailLength` 0.45 -> about 0.9 (waterfowl.ts:953, drawn length `tailLength*2*a` in drawBird.ts `drawTail`); S. Blast: `tailLength` also changes the swimming/flying silhouette of this species only (wanted: the real bird has a long tail in winter drake plumage).
Shares fix with: Bufflehead head-throw (head back angle)
Sheets: LongtailedDuck-beach-yodel.png, LongtailedDuck-beach-yodel-close-burst.png

## Red-breasted Merganser · Pursuit dive · `Anatidae.forage` (forage, `Mergus` cue)
Cue: Swims with the face in the water, then dives in a smooth forward roll and chases fish underwater. Fish are swallowed head first at the surface.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Swims with the face in the water | pose | yes | 🟡 | trace 1.5-2.4 s: neck 0.10, head -1.30, pitch -0.10, bill y -0.58 (under the surface), held 1.0 s (`lookFirst`); but x constant 81.01, so it does not swim |
| 2 | Dives in a smooth forward roll | motion | yes | 🟡 | trace 2.5-2.9 s: pitch -0.07 -> -0.90 in 0.3 s, body tips head-first and slides down; smooth, but a tilt, not a roll over |
| 3 | Chases fish underwater | motion | yes | 🟡 | fish swims to the bill (sheet 3.4-4.1 s); the bird drops to y -4.9 with only 0.3 u of travel then rises; total dx 1.8 u |
| 4 | Fish swallowed at the surface | prey-handling | no | ✅ | fish held 5.1-5.9 s at the surface, neck back (neck 1.2, head 0.5) |
| 5 | Swallowed head first | prey-handling | yes | ❌ | the fish is drawn hanging from the bill tip (sheet 5.4-5.8 s), no head-first orientation or slide down the throat |
Verdict: gaps (4)
Tags: swim-pose, dive-under, prey-handling
Fix: (a) Swim while looking: `Anatidae.beforeDive` waterfowl.ts:241 -> `moveOnGround(x + dir*rand(3,6), 0.6)` during `lookFirst` for `Mergus`; S. (b) Chase: `diveUnder` goes straight to the food point; for fish targets add a second leg that follows `world.prey` for 0.5 s (the prey already swims toward the bill, Bird.ts:1190); M. (c) Head-first: orient the carried fish with `p.carry` pointing head toward the bird (check `drawItem` in drawBird for a fish orientation, drawBird.ts `drawItem`) and tilt the neck back as it slides in; M-L, unknown drawItem support. Blast: (c) any fish eater that swallows (loons, cormorants, grebes in divers.ts) uses `hold`/`swallow` of their own.
Shares fix with: Surf Scoter (swallow tosses), Hooded Merganser Look and dive (look while swimming)
Sheets: RedbreastedMerganser-beach-forage.png, RedbreastedMerganser-beach-forage-close-burst.png

## Red-breasted Merganser · Snorkel · `Mergus.snorkel` (snorkel)
Cue: Cruises along with the head down and the bill underwater, scanning for fish before committing to a dive. No other duck does this for long.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Cruises along | ground-gait | yes | 🟡 | trace: x spans only 76.9-81.0 (4 u, 0.5 BL) in 4.9 s, three hops of up to 3 u at speed 0.7 (`moveOnGround(..., 0.7)`); mostly stationary |
| 2 | Head down, bill underwater | pose | yes | ✅ | neck 0.10, neckExt 0.9, head -1.30; bill y about -0.6 while scanning (below the surface), sheet 2.2-5.2 s |
| 3 | Scanning for fish before committing to a dive | sequence | yes | 🟡 | 3 stops of 0.6 s then a lunge (`peck(1,1)`, bill to y -3.5 at 5.6 s); it never goes on to a full dive |
| 4 | No other duck does this for long | contrast | no | — | other birds; `lookFirst` before dives is 0.7-1.3 s for the other mergansers |
Verdict: gaps (2)
Tags: swim-pose, ground-gait
Fix: `Mergus.snorkel` waterfowl.ts:1014: make the three stops longer legs (`rand(6,10)` u at speed 1.0) so it visibly cruises; end with `yield* this.diveBout()` after the lunge only if the scan found a fish (or drop the lunge). S. Blast: `snorkel` is Mergus-only.
Shares fix with: Red-breasted Merganser Pursuit dive (swim while looking)
Sheets: RedbreastedMerganser-beach-snorkel.png

## Red-breasted Merganser · Hunt fish as a team · `Mergus.driveFish` (driveFish, flock)
Cue: A group lines up and drives a school of small fish into very shallow water, then scoops them up without diving.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A group lines up | flock-formation | yes | ✅ | sheet 2.2-5.0 s (flock of 9): a tight row of heads-down birds, same waterline |
| 2 | Drives the school into very shallow water | motion | yes | ❌ | after landing (1.3 s) the row stays at x 70-95 with the leader at x 84 (depth about 7.8 u, about 1 BL) until 5.2 s; no advance toward the shore; water starts at x 58 |
| 3 | Scoops them up without diving | motion | yes | ✅ | 5.2-7.0 s: pecks with bills in the water (8 takes, red X), no dive events |
| 4 | A school of small fish is visible | scene-object | no | 🟡 | one `prey` fish appears at 5.2 s only (sheet), not a school during the drive |
Verdict: gaps (2)
Tags: flock-formation, ground-gait, scene-object
Fix: `Mergus.driveFish` waterfowl.ts:1029: after lining up, `moveOnGround` the whole row toward the shore, e.g. from `water.from + 14 + i*gap` to `water.from + 5 + i*gap` at speed 0.6 over 3 s, with the heads-down pose held; the food (baitfish school) should sit in the shallow range, so check the baitfish `catchPoint`/site (`food.ts`) puts it near x 62-66 for this behavior. M. Depends on: shallow baitfish site.
Shares fix with: none
Sheets: RedbreastedMerganser-beach-driveFish.png

## Hooded Merganser · Look and dive · `Anatidae.forage` (forage, `Lophodytes` cue)
Cue: Short looks underwater, then a quick dive after small fish and crayfish in shallow water. It stays in sheltered coves, not open bay.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Short looks underwater | pose | yes | ✅ | trace: face down (head -1.3) for 0.7 s before each of 3 dives (`lookFirst` 0.7, waterfowl.ts:1154); bill y -0.9 |
| 2 | Quick dive | timing | yes | ✅ | roll 0.3 s, 1.95 s under; Hooded dives are the shortest of the mergansers (RBME 2.4 s) |
| 3 | After small fish | effect | no | ✅ | fish carried after each dive (trace `carry` 'fish') |
| 4 | Crayfish | effect | no | ❌ | only baitfish-type minnows are drawn |
| 5 | Shallow water; sheltered coves, not open bay | no-look | no | — | scene choice, not an animation |
Verdict: gaps (1) - minor (crayfish)
Tags: prey-handling
Fix: optional: a crayfish food kind (`food.ts`) for `Lophodytes`; S-M, only if the owner wants it (research-driven rule: cue says crayfish).
Shares fix with: none
Sheets: HoodedMerganser-beach-forage.png

## Hooded Merganser · Fan the crest · `Lophodytes.crestFan` (crestFan)
Cue: The drake raises the crest into a big round fan and lowers it again. Raised, the white patch shows from far off; lowered, the head is slim and dark.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Raises the crest into a big round fan | pose | yes | ❌ | trace: `crest` goes 0 -> 1 (0.2 s) three times, but nothing changes on screen: `Hooded.look.crest = 'plume'` draws the fixed quail topknot (drawBird.ts:240-249 ignores `p.crest`); close burst 0.1-0.8 s shows one small black curl, no fan |
| 2 | Lowers it again | pose | yes | ❌ | no visible change (same reason) |
| 3 | Raised, the white patch shows from far off | contrast | yes | ❌ | the white `cap` patch is drawn the same raised or lowered |
| 4 | Lowered, the head is slim and dark | contrast | yes | ❌ | no lowered state differs; head looks the same |
| 5 | Held about 0.6 s three times | rhythm/timing | no | ✅ | trace: crest 1 for 0.6 s, back to 0 over 0.25 s, 3 cycles |
Verdict: gaps (4)
Tags: bill-pose, head-motion
Fix: Where: `Look.crest` union (traits.ts:132) and the head drawing in `drawBird.ts` (crest blocks at lines 156-240; 'plume' at 240 is the quail's fixed curl, galliformes.ts:271 uses it). What: add `crest: 'fan'`: a rounded half-disc behind the head of radius `hr*(0.6 + 1.3*p.crest)` in the head colour with the white patch (`k.cap`) as a band across it, rising from the nape; at `p.crest = 0` the head stays slim. Change `Lophodytes.look.crest` (waterfowl.ts:1137) to 'fan'. Blast: none (new kind); the quail 'plume' is untouched. Drawing: yes, a new head shape; effort L. Also the cue says "white patch shows from far off", so the cap patch must widen with `p.crest`.
Shares fix with: none (other crest displays use 'pointed'/'shaggy' which already respond to `p.crest`)
Sheets: HoodedMerganser-beach-crestFan.png, HoodedMerganser-beach-crestFan-close-burst.png

## Brant · Feed on eelgrass · `Anatidae.forage` (forage, `Brant` cue)
Cue: Tips up like a dabbling duck in the shallows to pull eelgrass, with the tail in the air. Canada Geese graze on land; Brant stay on the water and the tideline.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Tips up like a dabbling duck | pose | yes | ✅ | trace: neck -1.45, head -1.5, 2.1 s under on 3 upends; same `tipUp` as the Mallard |
| 2 | Tail in the air | pose | yes | 🟡 | min pitch -0.62 (36 deg), sheet 2.2-5.2 s: tail clear of the water by about 30 deg, not upright |
| 3 | Pulls eelgrass | effect | no | ✅ | weed held at 2.2 s, 5.4 s, 8.8 s |
| 4 | Stays on the water and the tideline, unlike Canada Geese | contrast | yes | ✅ | whole run afloat in the shallows (state afloat throughout, x 66-68) |
Verdict: gaps (1)
Tags: stance, tail-fan
Fix: same as Mallard Dabble claim 1 (tip depth in `tipUp`).
Shares fix with: Mallard Dabble and tip up, Trumpeter Swan Upend
Sheets: Brant-beach-forage.png

## Brant · Feed with lookouts · `Anatidae.feedWithLookouts` (feedWithLookouts, flock)
Cue: The flock feeds together in the shallows, tipping up for eelgrass, while a few birds float with heads up, watching.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flock feeds together in the shallows, tipping up | sequence | no | ✅ | sheet 0-14.8 s (flock of 9): birds upending in a row at the waterline; 24 takes on the bottom |
| 2 | A few birds float with heads up, watching | pose | yes | ✅ | code: every 4th by rank (rank % 4 == 1) goes heads-up (neck +0.3) for `rand(3,6)` s (waterfowl.ts:87-96); sheet 6.7-10.7 s: one or two upright necks at the left end |
Verdict: matches
Tags: flock-sync
Fix: none needed. (Limit: flock zoom; heads-up count read from the sheet and code, not per-bird traces.)
Shares fix with: Canada Goose Graze with lookouts
Sheets: Brant-beach-feedWithLookouts.png

## Brant · Fly off in a long line · `Anatidae.flyInFormation` (flyInFormation, flock)
Cue: Flocks fly in long, wavering lines and loose bunches, calling a low ruk-ruk.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Long lines | flock-formation | yes | 🟡 | sheet 0.6-2.4 s: the 9 birds string out over about 15-20 u with a clump near the front; flight lasts only 3.6 s from beach to beach, low (height 7, waterfowl.ts:1302) |
| 2 | Wavering | flight-style | yes | ✅ | `formationFlight('line')` adds `sin(rank*1.7)*step*0.3` of height wobble (Bird.ts:667); visible as uneven heights in 1.0-2.0 s |
| 3 | Loose bunches | flock-formation | no | ✅ | the front birds bunch (1.4-2.0 s) |
| 4 | Calling a low ruk-ruk | no-look | no | — | sound; `say(call)` from rank 0 only |
Verdict: gaps (1)
Tags: flock-formation, flight-style
Fix: `Bird.formationFlight` Bird.ts:660: for 'line' the spacing `step = min(size*1.1, 60/n)` shrinks with n (6.7 u for 9 birds) so the line is short; give 'line' a larger cap, `Math.min(size*1.6, 90/n)`, and a longer flight (`f.course` span) for Brant; S-M. Blast: Brant only uses 'line' (swans use 'V' by default with `formation` unset: waterfowl.ts:71). Check birds.test formation spacing assertions.
Shares fix with: none
Sheets: Brant-beach-flyInFormation.png

## Canada Goose · Feed · `Anatidae.forage` (forage, `Branta` cue)
Cue: Mostly grazes ashore, walking and cropping grass with the head down. On the water it dips its head and neck under for water plants, and sometimes upends like a dabbling duck.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Mostly grazes ashore, cropping grass | motion | yes | ✅ | 0-12.8 s: flies ashore (0.3-2.4 s), 6 takes at the grass; bill to the ground (neck -0.38, head -0.9, crouch 0.27) |
| 2 | Walking | ground-gait | no | 🟡 | beach scene: 7.0 u walked in 13 s on the ground (about 0.7 BL); yard scene (CanadaGoose-yard-forage): 17.1 u in 15.9 s. Mostly stationary bites |
| 3 | Head down | pose | yes | 🟡 | between bites neck 1.15, head 0 (upright); head down only for each bite |
| 4 | On the water dips head and neck under for plants | motion | no | ❌ | `Branta.feeding = 'graze'` always flies ashore; no on-water feeding for this goose |
| 5 | Sometimes upends like a dabbling duck | motion | no | ❌ | no `tipUp` for Canada |
Verdict: gaps (3)
Tags: ground-gait, head-motion, takeoff-landing
Fix: (a) Head low while walking: see Wigeon graze fix (b). (b) On-water feeding: give `Branta` a `waterShare` (0.3) so `forage` sometimes runs `tipUp` or a neck-dip with `reachDown` when afloat with food in the shallows (`Anatidae.forage` waterfowl.ts:139 branches on `feeding`); M. Blast: `Branta` only (Brant uses 'dabble').
Shares fix with: American Wigeon Graze ashore
Sheets: CanadaGoose-beach-forage.png, CanadaGoose-yard-forage.png

## Canada Goose · Graze with lookouts · `Anatidae.feedWithLookouts` (feedWithLookouts, flock)
Cue: The flock grazes together, heads down, while a few birds stand with necks stretched up, watching. They take turns, and an alarm call puts every head up at once.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flock grazes together, heads down | sequence | no | ✅ | sheet 3.3-23.8 s (flock of 6): bills at the grass, 25 takes |
| 2 | A few stand with necks stretched up, watching | pose | yes | ✅ | ranks 1 and 5 do `neck +0.3, neckExt +0.15` (neck 1.45) for 3-6 s (waterfowl.ts:94); upright necks at the right of the flock at 8.9-9.8 s |
| 3 | They take turns | sequence | no | ❌ | each lookout stands once at the start, then grazes; no rotation (code: one `lookAround` per bird before `forage`) |
| 4 | Alarm call puts every head up at once | sequence | no | ❌ | no alarm event in `feedWithLookouts` |
Verdict: gaps (2)
Tags: flock-sync, head-motion
Fix: `Anatidae.feedWithLookouts` waterfowl.ts:85: loop the flock: each bird alternates graze bout / lookout by a rotating index (`(rank + round) % 4 == 1`, `round` from `world.time/8`) and add one alarm event: at a random time all birds `poseTo({neck: rest.neck+0.3, neckExt: +0.15}, 0.1)` for 1.5 s with `say('alarm call')`, using a shared `Flock` flag (`Flock.ts`); M. Blast: Brant and `Anser` (White-fronted) use the same method; wanted. Limit: needs Flock to expose a shared timer.
Shares fix with: Brant Feed with lookouts, Greater White-fronted Goose Feed
Sheets: CanadaGoose-beach-feedWithLookouts.png

## Canada Goose · Take off in a V · `Anatidae.flyInFormation` (flyInFormation, flock)
Cue: The low grunting turns to loud honking as they lift off, and in the air the flock falls into a V or a slanting line.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Low grunting turns to loud honking as they lift | no-look | no | — | sound; `say(call, 2)` from rank 0 only |
| 2 | Lift off | takeoff-landing | no | ✅ | sheet 0.2-1.0 s: birds run and rise from the water in sequence |
| 3 | Falls into a V or a slanting line | flock-formation | yes | ✅ | sheet 1.0-2.4 s: staggered diagonal line (the V seen from the side), height 16 |
Verdict: matches
Tags: flock-formation
Fix: none needed.
Shares fix with: Trumpeter Swan, Greater White-fronted Goose formation
Sheets: CanadaGoose-beach-flyInFormation.png

## Trumpeter Swan · Upend · `Anatidae.forage` (forage, `Cygnus` cue)
Cue: The neck goes straight down to the bottom, pulling roots and eelgrass. In the shallows the neck alone reaches; in deeper water the whole front of the body tips after it, tail high. It reaches farther than any duck and stays under longer.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Neck straight down to the bottom | pose | yes | ✅ | sheet 8.8-14.6 s: neck hangs straight down to the seabed, bill on the bottom (red X) |
| 2 | Pulls roots and eelgrass | effect | no | ✅ | weed held 10.9 s, 14.7 s (roots not drawn) |
| 3 | In the shallows the neck alone reaches | pose | yes | 🟡 | the swan swims out to x 88 (0-8 s) and every upend (3) is there, at depth about 9 u; no shallow, neck-only case appears |
| 4 | In deeper water the front of the body tips, tail high | pose | yes | 🟡 | trace min pitch -0.80 (46 deg) at x 87-89 (Pintail -0.87, Mallard -0.61); sheet shows a tilt of about 40 deg, tail low-ish, not "tail high" |
| 5 | Reaches farther than any duck | contrast | no | ✅ | bill reaches the bottom at about 9 u depth (0.75 BL) vs duck depths 2-5 u |
| 6 | Stays under longer | contrast | no | 🟡 | neck-down 2.7 s vs Pintail 2.5, Mallard 2.1, Teal 1.8 |
Verdict: gaps (3)
Tags: stance, tail-fan, timing
Fix: (a) `Anatidae.tipUp` waterfowl.ts:205-211: for `reach` >= 1.5 pick the spot at random between the shallows (`water.from + 6..14`, neck only) and the deepest it can reach, so both cases appear across the 3 stops; S. (b) Tail high: `upend()` waterfowl.ts:177 pitch `-clamp(0.5+0.5*reach, 0.5, 1.4)` = -1.4 for the swan is cut short by `reachDown` at the bottom; deepen the spot (see Mallard fix (b)) or lengthen `Cygnus.neckStretch` so the bill hits bottom later in the tip; S-M. (c) Timing: `tipUp` hold `0.8+0.6*reach` s -> 1.6+1.0*reach for `Cygnus`; S.
Shares fix with: Mallard Dabble and tip up, Brant Feed on eelgrass
Sheets: TrumpeterSwan-beach-forage.png

## Trumpeter Swan · Take off together in a line · `Anatidae.flyInFormation` (flyInFormation, flock)
Cue: A family takes off together, the gray cygnets with their white parents, and flies low in a line or a shallow V on slow, heavy wingbeats.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Family takes off together | sequence | no | ✅ | sheet 0.2-1.0 s: the six birds lift in sequence |
| 2 | Gray cygnets with white parents | pose | yes | ✅ | variants: `juvenile` gray-brown birds in the line (sheet 1.0-2.2 s), white adults |
| 3 | Flies low in a line or shallow V | flight-style | yes | ✅ | formation height 12 (`Cygnus.formationHeight`), shallow diagonal line |
| 4 | Slow heavy wingbeats | flight-style | yes | ✅ | `flapRate` 2.5 (Canada 3, Brant 4.5): big slow strokes in the sheet |
Verdict: matches
Tags: flock-formation, flight-style
Fix: none needed.
Shares fix with: Canada Goose Take off in a V
Sheets: TrumpeterSwan-beach-flyInFormation.png

## Greater Scaup · Dive · `Anatidae.forage` (forage, `Aythya` cue)
Cue: Springs forward and goes under with a small jump, and stays down much longer than a Bufflehead. It comes up a little way from where it went down with mussels and clams from the bottom.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Springs forward with a small jump | motion | yes | 🟡 | y peak 0.16 u (0.02 BL), entry pitch -0.73; a tip-over (see Bufflehead claim 2) |
| 2 | Stays down much longer than a Bufflehead | timing | yes | ✅ | 3.04 s under vs Bufflehead 1.26 s |
| 3 | Comes up a little way from where it went down | scale | no | ✅ | dx 5.3, 3.6, 2.9 u (0.4-0.7 BL) |
| 4 | Mussels and clams from the bottom | effect | no | ✅ | mussel carried after each dive (clam not distinguished); depth -4.0..-6.0 u |
Verdict: gaps (1)
Tags: dive-height, dive-under
Fix: same as Bufflehead Dive (leap value for `Aythya.diveLeap`, passagewater.ts:143).
Shares fix with: Bufflehead Dive, Ring-necked Duck Dive
Sheets: GreaterScaup-beach-forage.png, GreaterScaup-beach-forage-close-burst.png

## Greater White-fronted Goose · Feed · `Anatidae.forage` (forage, `Anser` cue)
Cue: Grazes ashore in a tight flock, walking and cropping with the head down, a few birds always standing watch.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Grazes ashore | motion | yes | ✅ | flies ashore 0.3-2.7 s, 4 takes at the grass (neck -0.38, head -0.9) |
| 2 | Walking and cropping | ground-gait | no | 🟡 | 8.7 u walked over 9.9 s, in 3 short walks between bites |
| 3 | Head down | pose | yes | 🟡 | neck 1.15, head 0 between bites; head down only at the bite |
| 4 | In a tight flock | flock-formation | no | ❌ | solo bird; flock feeding waits for the flock setting |
| 5 | A few birds always standing watch | companion | no | ❌ | solo bird; the flock version is `feedWithLookouts` (separate unit, not in this batch) |
Verdict: gaps (3)
Tags: ground-gait, head-motion, companion
Fix: head low while walking (see Wigeon graze fix (b)); flock and watch claims: see Rules questions.
Shares fix with: American Wigeon Graze ashore, Canada Goose Feed
Sheets: GreaterWhitefrontedGoose-beach-forage.png

## Ring-necked Duck · Dive · `Anatidae.forage` (forage, `Aythya` cue, plants)
Cue: Springs forward and goes under with a small jump, and stays down much longer than a Bufflehead. It comes up a little way from where it went down with pondweed and seeds from the bottom, and now and then a snail. Unlike the scaups, it lives mostly on plants.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Springs forward with a small jump | motion | yes | 🟡 | y peak 0.16 u (0.02 BL); tip-over |
| 2 | Stays down much longer than a Bufflehead | timing | yes | 🟡 | 1.83 s vs 1.26 s (1.45x); the Scaup's is 3.04 s. `diveTime` 2.4 in the code (passagewater.ts:229) is cut to 1.83 s by the short swim to shallow food |
| 3 | Comes up a little way from where it went down | scale | no | ✅ | dx 1.8-2.0 u (0.25-0.29 BL) |
| 4 | Pondweed and seeds from the bottom | effect | no | ✅ | weed carried each time (sheet 2.7 s, 4.2 s, ...); no seeds or snail |
| 5 | Unlike the scaups, lives mostly on plants | contrast | yes | ✅ | brings up weed where the Greater Scaup brings up mussels |
Verdict: gaps (2)
Tags: dive-height, timing
Fix: same as Bufflehead Dive for the leap; for the time under, the food is in shallow water (-1.9..-2.9 u) so the dive is short: `diveTime` is the total, the swim is 60 percent of it (Bird.ts:1192), so raise `RingNeckedDuck.diveTime` to 3 (passagewater.ts:229); S.
Shares fix with: Greater Scaup Dive, Bufflehead Dive
Sheets: RingneckedDuck-beach-forage.png

## Ruddy Duck · Sink and dive · `Anatidae.forage` (forage, `Oxyura` cue)
Cue: Slides under without a jump and without much splash, the tail the last thing to go, and works the bottom for midge larvae, seeds and bits of weed. Unlike a scaup, it also dives to escape rather than flying.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Slides under without a jump | motion | yes | ✅ | trace: y max 0.00 before entry (`diveLeap` 0), entry pitch -0.17 |
| 2 | Without much splash | effect | no | 🟡 | one 4-particle burst at entry (Bird.ts:1185) plus 3 on surfacing, same as every diver |
| 3 | The tail the last thing to go | pose | yes | 🟡 | close bursts 0.1-1.7 s: head down, the cocked stiff tail is the last part visible, but the food is in the shallows (depth -0.9..-2.7 u) so the body never fully sinks and the tail stays above the water the whole dive |
| 4 | Works the bottom for larvae, seeds, weed | effect | no | 🟡 | weed carried; no larvae or seeds |
| 5 | Dives to escape rather than flying | contrast | yes | ❌ | no escape-dive anywhere (grep: no startle/escape behavior for waterfowl; `startle` only moves prey) |
Verdict: gaps (3)
Tags: dive-under, splash, scene-object
Fix: (a) Escape dive: add `Oxyura.escapeDive` behavior (a quick dive to deep water from the start, no fly-off) or make the `startle`/flee path dive for `Oxyura`; M, needs an owner decision on adding a behavior row. (b) Splash: scale the entry `burst` with a `splashSize` field (Bird.ts:1185 passes 4); 2 for Oxyura; S. (c) Tail last: deeper food site so the bird fully sinks; M, depends on the food depth for this meal.
Shares fix with: none
Sheets: RuddyDuck-beach-forage.png, RuddyDuck-beach-forage-close-burst.png, RuddyDuck-beach-forage-close-burst-0.8-1.7.png

## Rules questions
1. A companion or flock in a solo display: Harlequin "often in a tight group" (haulOut) and White-fronted Goose "a tight flock, a few birds always standing watch" (forage). The rules say a bird feeds alone and flocks wait for the flock toggle; both cues describe a group. Option: leave these claims ungraded for the solo unit and rely on the flock sibling (the goose has `feedWithLookouts`; the harlequin has no flock sibling for hauling out). Needs a decision: add a flock `haulOut` for harlequins, or drop the claim from grading.
2. Waves/surf: Harlequin "bobs like a cork in the surf and goes under between waves" needs a swell on the water (every afloat bird would bob, and `Bird.afloat` tests `Math.abs(pos.y) < 0.05`). Wanted for harlequins only, for all swimmers, or not at all?
3. A wave-washed rock at the waterline, and a rock face with crabs, are new scene objects (Harlequin haul out and rock-face crabs).
4. Crayfish (Hooded Merganser), midge larvae and seeds (Ruddy, Ring-necked), snail (Ring-necked): new food kinds, or accept that "weed"/"fish"/"mussel" stand in? Affects 4 units.
5. Dive times: "a few seconds under" (Bufflehead, 1.26 s drawn) vs "much longer than a Bufflehead" (scaups, 3.0 s) leaves little room on a 3.5-4 s dive; raising the Bufflehead means raising the others too. Is a drawn dive allowed to run 5+ s?
6. Head throw to the rump (Bufflehead and Goldeneye): the head would fold behind the neck, hiding the bill; OK to draw the bill pointing back-up with the crown at the rump or should it stay readable?

## Mechanisms
- Legs on the water (`drawBird.ts:308`): one change draws feet when afloat/submerged and paddling; fixes Mallard paddling, takeoff pattering, "splash of the feet" (3 units here; also grebes, coots, phalaropes, loons elsewhere).
- Dive entry and surface (`Bird.diveUnder`, Bird.ts:1116): per-class `diveLeap` raised to a visible hop (0.15-0.3 BL; 5 units here), an `underWings` option for wing-propelled divers (Long-tailed Duck, scoters, murrelets, auks), a splash-size field (Ruddy), and a second leg to chase fish (mergansers, loons, cormorants).
- `swallow()` (waterfowl.ts:248): rapid neck tosses and a head-first fish; used by scoters and mergansers.
- Tip-up depth (`tipUp`/`upend`, waterfowl.ts:174-226): choose spots so the bill reaches the bottom near full tilt (swan, Mallard, Brant, Pintail) and add a level-dip style (Wigeon) via a `feedStyle` field.
- Head display angles: `headThrow`, `yodel`, `courtGroup` all stop short of the cue (head up, not back). One shared `throwHead(k)` helper on `Bucephala`/`Clangula` would serve both.
- Crest drawing: a new `crest: 'fan'` kind in drawBird (traits.ts:132); other raised-crest displays (other batches) may want the same.
- Flock behaviors that need a shared flock timer/flag: lookout rotation and alarm (Canada, Brant, White-fronted), and a "gather" move for courtship (Mallard, Goldeneye).
- Water scene: swell/bob for surf birds, a shallow baitfish site for the driven school, a wet rock.
- Sheet tool limits: flock sheets cannot be zoomed or traced per bird, so flock claims about posture (head up, split of dives) are hard to grade; `--burst` without `--all` silently makes nothing for a flock behavior; `meta.json` is overwritten by each run, so only the last batch of runs is recorded there.
