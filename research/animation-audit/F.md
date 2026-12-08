# Ledger F (shorebirds.ts, 30 units)

Sheets are in `notes/anim-audit/sheets/F/` (plain `--all` runs, seed 1; a few `-close` and `-burst` extras). Every sheet has `<name>.trace.json` beside it.
Beach scene: the water edge is at x about 58. Body lengths (the trace `size`, stage units): Killdeer 6.05, Black Oystercatcher 7.22, Black Turnstone 5.9, Sanderling and Dunlin 5.67, Greater Yellowlegs 6.66, Spotted Sandpiper 5.58, Mew Gull 7.22, California Gull 7.78, Heermann's 7.51, Bonaparte's 6.6, Caspian Tern 7.78, Pigeon Guillemot 6.6, Rhinoceros Auklet 6.92, Marbled Murrelet 6.05, Common Murre 7.22.
Line numbers: `shorebirds.ts` unless a file is named; `Bird.ts` is `src/birds/core/Bird.ts`.
Flock sheets (roost, raft, wheel) are framed on the whole flock, and `--close` does not zoom them. For poses I cropped and enlarged frames from the sheet by hand (scratchpad, not saved). The trace follows the first bird.
The three `roostTogether` units share one method (`Bird.roostTogether`, `Bird.ts:617`) and one cue, as do the two `raftTogether` ones, so their grades repeat. Rendering them once each showed the same poses.

## Killdeer · Run, stop, peck · `Charadriidae.runStopPeck` (forage)
Cue: A burst of fast running, a dead stop with the body drawn upright and the head cocked, then one stab at an insect in the grass or a small crab or worm on the sand. A sandpiper walks steadily and probes without stopping to look.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A burst of fast running | motion | yes | 🟡 | yard sheet: each run is 1.2-1.9 u (0.2-0.3 body lengths) at 5-10 u/s (0.9-1.7 bl/s) lasting 0.1-0.2 s (1.4-1.6 s, 3.2-3.4 s, 5.8-6.2 s). It reads as a step, not a burst; `moveOnGround(foodSpot(4).x, 1.3)` runs only to a spot beside the food it is already at |
| 2 | A dead stop | rhythm/timing | yes | ✅ | speed 10.4 -> 0 in one frame (6.0 -> 6.2 s); then still 0.4-0.9 s every time |
| 3 | Body drawn upright at the stop | pose | yes | ✅ | trace 0.2-0.4 s: pitch 0.3 -> 0.65 in 0.08 s, neck 1.1; frame 0.4 s shows the chest up |
| 4 | Head cocked | pose | yes | 🟡 | head -0.35 (a slight nose-down tilt). The plover's sideways cock cannot be shown in a side view; a stronger nose-down tilt toward the ground is the nearest |
| 5 | One stab at an insect or crab or worm | motion | yes | ✅ | one peck per stop (0.75, 2.52, 3.88, 5.07, 6.88 s): pitch -0.65, head -1.47, crouch 0.44; grasshopper shown at the bill before each take (1.0 s, 2.6 s) |
| 6 | A sandpiper walks steadily and probes without stopping | contrast | no | — | statement about other birds; graded on the sandpiper units |
Verdict: gaps (2)
Tags: ground-gait, head-motion
Fix: (1) Where `Charadriidae.runStopPeck` (`shorebirds.ts:48`), `moveOnGround(x: number, speedMul = 1)` (`Bird.ts:1288`). What: raise `speedMul` to about 2.5-3 and make each run at least about 2.5 body lengths: pick the stop with `foodSpot(runLength)` and, when it is nearer than that, run on past it or start from a point back along the patch. Blast radius: `Charadrius` (`runLength` 3) and `Pluvialis` (`runLength` 8, Black-bellied Plover); both want it. Effort M. (4) `head` -0.35 -> about -0.6 in the same `poseTo`. S. Drawing: nothing new.
Shares fix with: Pluvialis (Black-bellied Plover) runs
Sheets: Killdeer-yard-forage.png (also Killdeer-beach-forage.png, not opened)

## Killdeer · Roost together at high tide · `Bird.roostTogether` (roostTogether)
Cue: When the tide covers the feeding flats, the flock packs close together on the upper beach, every bird facing the same way into the wind, many hunched with the bill tucked into the back feathers, until the water drops again.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The tide covers the feeding flats | effect | no | ❌ | the water line is the same at 0 s and 15.9 s; no flats are drawn covered |
| 2 | The flock packs close together | flock-formation | yes | ✅ | 4.0-12.0 s: 15 birds in one row about 25 u long (x 6-31), overlapping; `rowSpot(..., 0.6)` |
| 3 | On the upper beach | pose | no | ✅ | row sits on the dry sand above the water (x 6-31, water at 58) |
| 4 | Every bird facing the same way into the wind | pose | yes | ✅ | enlarged frames 1.2 s, 4.0 s, 8.6 s: all face the water; trace facing 1 |
| 5 | Many hunched | pose | yes | ✅ | trace 2.0-12.0 s: crouch 0.4, neck 0.7 (from 0.95), head 0.2; enlarged frames show the low round shape |
| 6 | With the bill tucked into the back feathers | pose | yes | ❌ | head 0.2 and the bill still points ahead in every enlarged frame; nobody has the head turned back. All birds hold the identical pose, so "many" (some, not all) is not shown either |
| 7 | Until the water drops again | sequence | no | ❌ | they stand up at 12.5 s (crouch 0, neck 0.95) after a fixed 8-12 s wait; nothing in the scene changes |
Verdict: gaps (3)
Tags: stance, head-motion, scene-object
Fix: (6) Where `Bird.roostTogether` (`Bird.ts:617`), `poseTo(to: Partial<NumericPose>, seconds)` (`Bird.ts:1592`). What: for about half the birds (`Math.random() < 0.5`) pose `{ crouch: 0.4, neck: rest.neck - 0.6, head: about 2.2 }` so the bill lies back along the shoulder; leave the rest hunched with the head up. The renderer rotates the head by `p.head - p.pitch` (`drawBird.ts:393`) so it can be posed that way; there is no tuck drawing, so check with a `--close` frame that the bill reads as laid on the back (no flock `--close` yet: render a single bird `roostTogether` after the tool fix). Blast radius: `raftTogether` (`Bird.ts:598`, same pattern, wants the same "dozing" pose); all `roostTogether` listers (Charadriidae, Haematopodidae, Scolopacidae, waterside gulls). Effort M. (1, 7) A tide: a `world.tide` level that raises the drawn water over the flats for the length of the roost; L, owner's call (Rules questions).
Shares fix with: Black Oystercatcher, Black Turnstone roost; all `raftTogether` (dozing)
Sheets: Killdeer-beach-roostTogether.png (enlarged frames in scratchpad), Killdeer-yard-roostTogether.png (not opened)

## Killdeer · Broken-wing display · `Charadrius.brokenWing` (brokenWing)
Cue: Crouches, spreads the rusty tail, drags one wing and flutters it, calling, always moving away from the nest. When the intruder has followed far enough the bird flies off, healthy.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Crouches | pose | yes | ✅ | trace 0.4 s on: crouch 0.35, pitch 0.05 |
| 2 | Spreads the rusty tail | pose | yes | ✅ | tailFan 1, tailAngle -0.2 from 0.4 s; the rufous fan is large in frames 0.4-4.6 s |
| 3 | Drags one wing | pose | yes | ✅ | wings open and hanging down past the belly toward the sand in frames 0.6-4.6 s (one wing visible in side view) |
| 4 | Flutters it | motion | yes | ✅ | flap -0.65 to -1.11 on `-0.9 + 0.25 sin(40 t)`, about 6 Hz; frames show the wing trembling |
| 5 | Calling | no-look | no | — | sound; `kill-DEE` text only |
| 6 | Always moving away from the nest | motion | yes | 🟡 | three legs of 5 u in one direction (x 31 -> 46 over 0.4-4.4 s, speed 3-7 u/s) with 0.3 s stops, so it does move steadily one way; no nest, eggs or intruder are drawn, so "away from" cannot be seen |
| 7 | When the intruder has followed far enough the bird flies off | sequence | no | 🟡 | flies at 4.7 s (alt 5.2 peak, 8.8 u hop, lands at 5.4 s at the water's edge x 55); no intruder drawn to follow it |
| 8 | Healthy | pose | yes | ✅ | after take-off the tail closes and the wing folds (5.4 s: tailFan 0, wings folded, pitch 0.3) |
Verdict: gaps (2) - minor: no nest or intruder, the exit is a short hop
Tags: scene-object, companion, takeoff-landing
Fix: (6, 7) the story needs a nest or an intruder to move away from: either a `scene-object` nest (three eggs in a scrape beside the start spot, drawn in `drawWorld`, hidden otherwise) or a `party` intruder (fox or person) walking in; both are new things on the stage, so owner's call. Cheap part: `Charadrius.brokenWing` (`shorebirds.ts:80`) flies 15 u: raise to about 30 (`this.pos.x + away * 15` -> `* 30`) so the flight-off is longer than a hop. S.
Shares fix with: any distraction display or predator-story behavior
Sheets: Killdeer-beach-brokenWing.png, Killdeer-beach-brokenWing-close.png (not opened), traces beside each

## Black Oystercatcher · Open a mussel · `Haematopodidae.pryShellfish` (forage)
Cue: Stands at the foot of a rock and hammers with short, hard blows, then twists the bill in and levers the shell open. A gull drops the same shellfish from the air instead.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Stands at the foot of a rock | pose | no | ✅ | 0.9-3.6 s: x 39 beside the rock, bill tip on the mussels in the dashed box |
| 2 | Hammers with short, hard blows | motion | yes | 🟡 | code does 3 groups of 5 `headThrust` 0.15 pulses at 0.1 s each; `headThrust` moves the bill only `0.15 x L x 0.12` = 0.13 u (2% of the body). Trace 1.5-3.6 s: bill x 43.6-43.73, y 0.68-0.70. The frames 1.2-3.6 s look identical; only the chip dots (2.2-3.4 s) say anything is happening |
| 3 | Then twists the bill in | motion | yes | ❌ | head -0.75, neck -0.22, pitch -0.15 held constant 1.5-3.6 s; no twist |
| 4 | And levers the shell open | motion | yes | ❌ | no lever (no upward pull with the bill held in the shell) and no shell opening; the mussel just vanishes at 3.8 s (`take`) and the bird lifts its head |
| 5 | A gull drops the same shellfish from the air instead | contrast | no | — | statement about another bird |
Verdict: gaps (3)
Tags: peck-rhythm, head-motion, prey-handling, effect
Fix: Where `Haematopodidae.pryShellfish` (`shorebirds.ts:225`), the `headThrust` loop at 231-235. What: (2) raise `headThrust` to about 0.9 (0.8 u, about 10% of the body) and let it also dip `pitch` by 0.1 on each blow; (3, 4) after the blows, rock the head: `head` swinging between -1.5 and -1.0 and `neck` between -1.4 and -0.9 over 0.15 s four times, then one slow raise (`neck` -> -0.2, `pitch` +0.3 over 0.3 s) with the bill tip held at the mussel (`reachDown` low value), then `take`. The shell opening needs a mussel drawing with two halves (`drawFood.ts`, `shellfish` at 81, drawn as one lump); show it as a `chip` burst plus a half-open shell for 0.3 s. Blast radius: `headThrust` is also set by walking head-bob (`Bird.ts:1325`), so keep the new amplitude local to this method; pryShellfish has no other callers. Drawing: a half-open mussel is new (`drawFood.ts`). Effort M (pose), L (shell).
Shares fix with: stone-flip (Turnstone) for an object that moves when the bill heaves
Sheets: BlackOystercatcher-beach-forage.png

## Black Oystercatcher · Roost together at high tide · `Bird.roostTogether` (roostTogether)
Cue: When the tide covers the feeding flats, the flock packs close together on the upper beach, every bird facing the same way into the wind, many hunched with the bill tucked into the back feathers, until the water drops again.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The tide covers the feeding flats | effect | no | ❌ | water unchanged 0-15 s |
| 2 | The flock packs close together | flock-formation | yes | ✅ | 6.0 s frame: a row of 15 from x 20 to 40 overlapping, taller birds in front |
| 3 | On the upper beach | pose | no | ✅ | row on the sand beside the rock, 20 u from the water |
| 4 | Every bird facing the same way into the wind | pose | yes | ✅ | all face right (toward the water), trace facing 1 |
| 5 | Many hunched | pose | yes | ✅ | crouch 0.4, neck 0.7, head 0.2 (3-9 s); frames show the low round shape |
| 6 | Bill tucked into the back feathers | pose | yes | ❌ | the long orange bill points straight ahead on every bird; none tucked, none differ |
| 7 | Until the water drops again | sequence | no | ❌ | fixed 8-12 s wait, then up at 12 s; nothing in the scene changes |
Verdict: gaps (3)
Tags: stance, head-motion, scene-object
Fix: same as the Killdeer roost; note the oystercatcher's bill is 1.8 x head length, so the back-lying bill needs `head` about 2.6 to lie along the back rather than poke up.
Shares fix with: Killdeer roost, Black Turnstone roost
Sheets: BlackOystercatcher-beach-roostTogether.png (enlarged frames in scratchpad)

## Black Oystercatcher · Piping display · `Haematopus.piping` (piping)
Cue: Two birds walk side by side with bills pointed at the ground, stiff-legged, calling in a shrill run of notes that speeds up and slows down. A territorial argument settled without a fight.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Two birds walk side by side | pose | yes | ❌ | one bird on the sheet (0-6.3 s); `party` is empty |
| 2 | Bills pointed at the ground | pose | yes | ✅ | trace 0.8 s on: head -1, neck 0.4, pitch 0.05; frames 1.2-6.0 s show the bill angled steeply down |
| 3 | Stiff-legged | pose | yes | 🟡 | the normal walk stride (`stride = sin(phase)`) at 2 u/s (0.3 bl/s), four steps of 2.5 u; nothing stiffer than any walk |
| 4 | Calling in a run of notes that speeds up and slows down | rhythm/timing | yes | ❌ | `beakOpen` 0.8 for four equal 0.58 s gapes with 0.16 s closes (0.8-6.1 s): constant tempo |
| 5 | A territorial argument settled without a fight | no-look | no | — | meaning |
Verdict: gaps (3)
Tags: companion, ground-gait, timing
Fix: (1) a second oystercatcher in `party` walking alongside (same `moveOnGround` path, offset 0.6 body lengths in x) is the only way; a piping display cannot happen without the second bird, so the feed-alone rule probably allows it. Owner's call (Rules questions). Where `Haematopus.piping` (`shorebirds.ts:263`), `this.party` as in `robInFlight`/`flyOther` (`Bird.ts:2087`). (4) vary the gape length per step (0.25, 0.15, 0.1, 0.1, 0.15, 0.25 s) so the run of gapes quickens and slows; S. (3) a stiffer gait is `ecology.gait` 'walk' with a reduced stride amplitude: add `strideMul` to `moveOnGround`; S. Effort M for the companion.
Shares fix with: any two-bird display (Selasphorus shuttle female, Whistle display pair)
Sheets: BlackOystercatcher-beach-piping.png

## Black Turnstone · Flip stones and weed · `Arenaria.flipStones` (forage)
Cue: Pushes its bill under the edge of a stone or a mat of seaweed and heaves it over with a jerk of the neck, then picks off the kelp flies and sand hoppers that were hiding underneath. No sandpiper does this.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Pushes its bill under the edge of a stone or a mat of seaweed | motion | yes | 🟡 | 2.1-2.9 s: head -1.17, crouch 0.35, bill y 0.06 at the kelp mat; the bill goes down to the mat, not under it |
| 2 | Heaves it over with a jerk of the neck | motion | yes | 🟡 | the jerk is there (neck -0.88 -> 0.95, pitch -0.36 -> 0.2 in 0.27 s at 2.13-2.4 s, repeated at 2.67 s), but nothing is overturned: the kelp mat and rocks stay put; brown dust puffs appear instead (2.2-3.8 s) |
| 3 | Picks off the kelp flies and sand hoppers that were hiding underneath | motion | no | ✅ | 3 takes (1.3, 3.32, 5.33 s, 3 pecks each); insect in the bill 1.7-2.4 s |
| 4 | No sandpiper does this | contrast | no | — | statement about other birds |
Verdict: gaps (2)
Tags: scene-object, effect, prey-handling
Fix: Where `Arenaria.flipStones` (`shorebirds.ts:383`), the `burst('dust', ...)` at 389. What: the heave needs something to turn over: either let the food piece (`wrack` unit in `food.ts`) tilt or hop in `drawFood` (a `flip` offset on the unit for 0.4 s, set by `world`), or add a small stone to the beach that the turnstone flips. Cheapest: a `world.flip(x)` that offsets the nearest wrack unit up 1.5 u and rotates it 0.8 rad, back to rest over 0.4 s, in sync with the neck jerk. Blast radius: `world.burst` is shared; a new `flip` is additive. Drawing: the wrack unit would need rotation support (`drawFood.ts` draws units at fixed positions). Effort L; `Depends on`: nothing.
Shares fix with: Black Oystercatcher mussel levering (object that moves with the bill)
Sheets: BlackTurnstone-beach-forage.png

## Black Turnstone · Roost together at high tide · `Bird.roostTogether` (roostTogether)
Cue: When the tide covers the feeding flats, the flock packs close together on the upper beach, every bird facing the same way into the wind, many hunched with the bill tucked into the back feathers, until the water drops again.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The tide covers the feeding flats | effect | no | ❌ | water unchanged |
| 2 | The flock packs close together | flock-formation | yes | ✅ | 15 birds in a row x 6-37 u, overlapping |
| 3 | On the upper beach | pose | no | ✅ | on the sand above the water |
| 4 | Every bird facing the same way into the wind | pose | yes | ✅ | all face the water (facing 1) |
| 5 | Many hunched | pose | yes | ✅ | crouch 0.4, neck 0.7, pitch 0.2 |
| 6 | Bill tucked into the back feathers | pose | yes | ❌ | the short wedge bill points ahead on every bird; identical poses |
| 7 | Until the water drops again | sequence | no | ❌ | fixed 8-12 s wait, then up |
Verdict: gaps (3)
Tags: stance, head-motion, scene-object
Fix: as the Killdeer roost.
Shares fix with: Killdeer roost, Black Oystercatcher roost
Sheets: BlackTurnstone-beach-roostTogether.png (enlarged frames in scratchpad)

## Sanderling · Chase the wave edge · `Calidris alba.chaseWaves` (forage)
Cue: Races down the wet sand after a wave slides back, stabs at the tiny crabs and worms it uncovered, and sprints back up the beach ahead of the next one, legs a blur. Other sandpipers keep away from the surf.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Races down the wet sand | motion | yes | 🟡 | 0.3-2.7 s: x 31 -> 58 at 9 u/s (1.6 bl/s); a jog, not a race; `moveOnGround(edge + 1, 2)` |
| 2 | After a wave slides back | effect | yes | ❌ | the waterline never moves (sheet 0-8.9 s): no wave comes or goes |
| 3 | Stabs at the tiny crabs and worms it uncovered | motion | no | ✅ | 4 takes (2.87, 4.43, 6.03, 7.57 s) with a crab in the bill at the water's edge |
| 4 | Sprints back up the beach ahead of the next one | motion | yes | 🟡 | return legs at 18-20 u/s (3.4 bl/s) after each peck (3.9-4.3 s, 5.4-5.7 s, ...), 7 u each, so it does sprint back; with no wave arriving, it is not ahead of anything |
| 5 | Legs a blur | motion | no | 🟡 | stride phase follows speed (about 3.5 cycles/s at 20 u/s): distinct legs, no blur drawn; the renderer has no motion blur |
| 6 | Other sandpipers keep away from the surf | contrast | no | — | statement about other birds |
Verdict: gaps (4)
Tags: scene-object, effect, ground-gait, timing
Fix: Where `Calidris alba.chaseWaves` (`shorebirds.ts:499`). What: a wave-edge object: `world` gets a `surge` (waterline x oscillating by about 6 u, period about 5 s: out then in) that `drawWorld` draws as the shoreline, and `chaseWaves` times its legs to it: down while the line retreats, up when it advances. The 2 s legs and the 0.8 s peck wait already match a 5 s period. Blast radius: every beach bird reads the waterline for `wadeMax`/`edgeOf`; a moving line would change them, so make the surge visual-only (a foam band) unless wanted. Drawing: a moving foam band in `drawWorld` (new). Effort L. (5) legs blur: S, skip unless asked (draw the legs as a translucent arc when `|stride rate| > 3`).
Shares fix with: any surf-line behavior (Whimbrel, Willet on the beach, gulls at the wave edge)
Sheets: Sanderling-beach-forage.png

## Sanderling · Flush and wheel · `Calidris.wheel` (wheel)
Cue: Takes off calling, swings out over the water and back in a low, fast arc. In a flock the whole group turns at once and the flash alternates between dark backs and white bellies.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Takes off calling | sequence | no | ✅ | takes off at 0.2 s with `say(call)`; the call is text only |
| 2 | Swings out over the water | motion | yes | ✅ | x 31 -> 76 (water edge 58), alt 1.5-10 u, 0.3-1.6 s |
| 3 | And back in a low, fast arc | motion | yes | 🟡 | fast (40 u/s, 7 bl/s) and the way back is low; but the turn is a hairpin loop at x 76 (pitch 0.07 -> 1.05 -> -0.32, alt 10-12 u = 2.1 bl at 1.6-2.1 s; the map shows a closed loop), not an arc |
| 4 | In a flock the whole group turns at once | flock-sync | yes | ❌ | Sanderling has no flock wheel (`wheelTogether` is on Dunlin only, `shorebirds.ts:540`); each flock bird would run this `wheel` alone |
| 5 | The flash alternates between dark backs and white bellies | effect | yes | ❌ | rotation 0 and no `roll` anywhere; the frames at 1.6-2.0 s show side views only, the pale belly is always the same |
Verdict: gaps (3)
Tags: flight-style, flock-sync, arc-path
Fix: (3) Where `Calidris.wheel` (`shorebirds.ts:443`): the second `flyTo({ x: Math.min(edge - 8, out - 15), y: 3 })` forces a 180 degree turn at full speed. Add a mid waypoint (`{ x: out - 6, y: 8 }`) so the turn is a banked U; or reuse `flyAsOne` (`Bird.ts:476`) with 3 turns. S/M. (4) add `wheelTogether` to Sanderling's `behaviors` (the file comment at `shorebirds.ts:538` says only Dunlin has a source: needs a source for Sanderling, owner's call). (5) see Dunlin wheel: a `roll` pulse on each turn. Blast radius: `Calidris.wheel` is Calidris only. Effort M.
Shares fix with: Dunlin wheel (roll flash), Calidris flock wheel for other peeps
Sheets: Sanderling-beach-wheel.png

## Dunlin · Probe the sand · `Scolopacidae.probe` (forage)
Cue: Walks without stopping and pushes the bill in again and again, like a sewing machine, feeling for worms and tiny crabs. Compare where each species feeds: Western in the shallows, Dunlin at the edge, Least on the dry mud above.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Walks without stopping | motion | yes | ❌ | walks 7 u/s from 0.3 to 2.7 s, then stops for each of 3 bouts: still 2.9-3.7 s, 4.3-4.8 s, 5.3-6.4 s (speed 0) |
| 2 | Pushes the bill in again and again, like a sewing machine | rhythm/timing | yes | 🟡 | burst 2.8-3.8 s: 6 stitches 0.12 s apart (8 per second), so the rhythm is right; the bill y goes 0.62-0.75 (0.13 u = 2% of the body) so little moves; the head just looks held down |
| 3 | Feeling for worms and tiny crabs | prey | no | ✅ | crab shown at the bill (2.8 s) and held (3.7 s); 2 takes |
| 4 | Dunlin feeds at the edge | scale/height | yes | ✅ | feeding x 50-57, the waterline at 58; `feedOffset = -3` |
| 5 | Western in the shallows, Least on the dry mud above | contrast | no | — | statement about other species (their `feedOffset` is +1.5 and -8) |
Verdict: gaps (2)
Tags: ground-gait, peck-rhythm
Fix: Where `Scolopacidae.probe` (`shorebirds.ts:343`), the `poseTo({ neck: ... }, 0.04)` stitch loop at 353; `poseTo(to: Partial<NumericPose>, seconds)` (`Bird.ts:1592`). What: (1) walk while probing: replace the stop-and-stitch with stitches interleaved with a slow `moveOnGround` step (stitch while the legs move at about 2-3 u/s) or at least shorten the stops: walk between stitches of 2-3 stitches each. (2) deepen the stitch: alternate `neck` -0.3 / -0.9 and `pitch` rest -0.45 / -0.6 so the bill moves about 1 u (15% of body). Blast radius: all Scolopacidae probers (Western, Least, Dunlin, Phalarope inherits `probe` override separately); a deeper stitch makes Least (`probeStitch` 1, picker) too jabby, so scale it with `probeStitch`. Effort M. Depends on: none.
Shares fix with: Western Sandpiper, Least Sandpiper probe; Phalarope probe
Sheets: Dunlin-beach-forage.png, Dunlin-beach-forage-burst.png (2.8-3.8 s)

## Dunlin · Wheel as a flock · `Calidris.wheelTogether` (wheelTogether)
Cue: The whole flock lifts at once and flies low and fast over the water, twisting and banking in unison, so the flock flashes dark backs, then white underwings, before it swings back in and lands together.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The whole flock lifts at once | flock-sync | yes | ✅ | frames 0.2-0.8 s: all 15 off within about 0.5 s |
| 2 | Flies low and fast | motion | yes | ✅ | first bird alt 4.5-11.8 u (0.8-2.1 bl), speed 18-34 u/s (3-6 bl/s) |
| 3 | Over the water | pose | yes | ❌ | the first bird's x stays 19-50 (the waterline is at 58) and the frames show the flock above the beach and rocks the whole time; `flyAsOne` holds each turn to the flock's room (`inBoxX`) |
| 4 | Twisting and banking in unison | flight-style | yes | 🟡 | the flock turns together (frames 1.4-4.8 s, one clump); the turns are 6 tight loops with facing flips at 1.2, 1.8, 2.7, 3.9 s and pitch swings -0.77 to 1.0; no roll or bank (rotation 0) |
| 5 | Flashes dark backs, then white underwings | effect | yes | ❌ | no roll: the birds always show the same side; the Dunlin `look` has no `underwing` colour, belly and back stay as at rest |
| 6 | Swings back in and lands together | sequence | no | ✅ | lands at 5.4 s at x 36 with the others (clump on the ground by 5.6 s) |
Verdict: gaps (3)
Tags: flock-formation, flight-style, wing-pose
Fix: (3) Where `Calidris.wheelTogether` (`shorebirds.ts:456`): the waypoints are at `edge + 6..26` but the flock room (`Flock.area`, one frame wide) clips them. Either let this behavior set `leaves`-style travel (the docs say a move "goes at least half a frame away where there is room, and the camera pans after it") or shift the room toward the water first: add `moves: true` for this behavior in the behaviors table so the room follows. Check how `Flock.perform` treats `leaves` (`Flock.ts`). M. (5) a `roll` pulse: add to `flyAsOne` (`Bird.ts:476`) a `bank` option that tweens `pose.roll` from 0 to about 1.3 and back across each turn, with the wings 'open' showing the underwing when roll > 1; the renderer scales the body by `cos(roll)` (`drawBird.ts:326`), so a roll through pi/2 squashes to a line and out the other side: add the `underwing` colour to Dunlin and draw the white wing when `cos(roll) < 0`. Blast radius: `flyAsOne` also serves the swift and swallow flocks (grep `flyAsOne`); optional param, so no change elsewhere. Drawing: underwing view when rolled (the field `underwing` exists on Black-bellied Plover and Caspian Tern; check `drawWing`). Effort L. Depends on: none.
Shares fix with: Sanderling wheel, any flock wheel or murmuration (swifts, Bonaparte's)
Sheets: Dunlin-beach-wheelTogether.png

## Greater Yellowlegs · Chase minnows · `Tringa melanoleuca.chaseMinnows` (forage)
Cue: Runs through knee-deep water swinging the bill from side to side to scythe up small fish. A Lesser Yellowlegs picks at the surface instead.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Runs | motion | yes | 🟡 | 1.9-4.8 s: four legs of 4 u at 6-7.5 u/s (about 1 bl/s) with a stop between; a wade, not a run |
| 2 | Through knee-deep water | scale/height | no | ✅ | y -1.2 to -2.3 u; legs (0.6 of the body) show about half under in frames 2.0-4.8 s |
| 3 | Swinging the bill from side to side | motion | yes | 🟡 | the bill stays down (head -0.93 to -1.39, tip y 0.6-1.8) and the whole bird shuttles x 61.8 <-> 65.8 and turns round at each end (facing flips at 2.67, 3.47, 4.27 s); no bill-only sweep |
| 4 | To scythe up small fish | motion | no | 🟡 | one jab at the end (4.98 s, fish shown at 5.0 s and taken at 5.4 s); no fish drawn during the sweeps |
| 5 | A Lesser Yellowlegs picks at the surface instead | contrast | no | — | statement about another bird |
Verdict: gaps (3)
Tags: ground-gait, head-motion, swim-pose
Fix: Where `Tringa melanoleuca.chaseMinnows` (`shorebirds.ts:700`). What: (1) legs at speed 2 (`moveOnGround`-style, or `tween` time 0.8 -> 0.4 s) so it runs; (3) sweep the head: keep the body travelling one way and swing `head`/`neck` between -1.4 and -0.6 with `pose.head = -1.0 + 0.5 sin(t * 12)` while moving, not turning round at every leg; a sweep of the bill tip about 2 u. Effort S/M. Blast radius: this method only.
Shares fix with: other wading hunters (Snowy Egret foot-stir, Whimbrel)
Sheets: GreaterYellowlegs-beach-forage.png

## Greater Yellowlegs · Bob and call · `Tringa.bob` (bob)
Cue: Dips the whole front of the body in quick bobs while calling. A wary yellowlegs on a mudflat sounds an alarm for every bird in earshot.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Dips the whole front of the body | motion | yes | ✅ | per bob crouch 0 -> 0.35 and neck 1.1 -> 0.95, pitch 0.4 -> 0.25: bill y 6.47 -> 5.26 (1.2 u, 18% of the body); frames 0.2-1.8 s |
| 2 | In quick bobs | rhythm/timing | yes | ✅ | 6 bobs 0.27 s apart (3.7 per second), 0.13-1.57 s |
| 3 | While calling | no-look | no | — | sound; `tew-tew-tew` text |
| 4 | Sounds an alarm for every bird in earshot | no-look | no | — | sound and meaning |
Verdict: matches
Tags: none
Fix: none. (The whole behavior is 1.8 s long, short for a display; not a cue claim.)
Shares fix with: -
Sheets: GreaterYellowlegs-beach-bob.png

## Spotted Sandpiper · Probe the sand · `Actitis.forage` (forage)
Cue: Walks without stopping and pushes the bill in again and again, like a sewing machine, feeling for worms and tiny crabs. Compare where each species feeds: Western in the shallows, Dunlin at the edge, Least on the dry mud above.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Walks without stopping | motion | yes | ⛔ | three walks of 1 u (0.6-1.2 s, 3.0-3.4 s, 5.6-5.8 s) each followed by 1.2 s standing still teetering, then a peck; stands 5-6 of 8 s |
| 2 | Pushes the bill in again and again, like a sewing machine | rhythm/timing | yes | ❌ | one peck per stop (2.22, 4.58, 6.95 s, 2.4 s apart); `Actitis.forage` is teeter + one `peck(1, 0.8)` |
| 3 | Feeling for worms and tiny crabs | prey | no | ✅ | crab held after each peck (2.6-3.2 s, 4.9-5.4 s, 7.4 s) |
| 4 | Compare where each species feeds | contrast | no | — | statement about other species |
Verdict: gaps (2)
Tags: peck-rhythm, ground-gait, timing
Fix: this is an inherited cue on a method that does something else: `Actitis` overrides `forage` (`shorebirds.ts:783`) with a picker's walk-teeter-peck but does not relabel the entry, so the Scolopacidae cue ("Probe the sand ... sewing machine") shows. Either change the animation to match (a probe: call `Scolopacidae.probe` with the teeter running), or give `Actitis` its own `forage` label and cue (descriptions are hands-off: owner's call, Rules questions). If the animation changes: `Actitis.forage` -> `yield* this.probe()` and keep `teeterFor` running between stitches (interleave `teeterFor(0.3)` with the stitch loop in `Scolopacidae.probe`). Effort M.
Shares fix with: Dunlin / Least / Western probe fixes
Sheets: SpottedSandpiper-beach-forage.png

## Spotted Sandpiper · Teeter · `Actitis.teeter` (teeter)
Cue: The rear half pumps up and down about three times a second, whether feeding, standing or alarmed. Other sandpipers do not do this constantly; a bobbing tail at the water's edge is nearly enough to name it.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The rear half pumps up and down | motion | yes | 🟡 | `teeterFor` swings the whole body: pitch -0.17 to 0.27 (about 25 degrees peak to peak) plus tailAngle +/-0.3; the head bobs too (bill y 2.66-3.11, 0.45 u). Frames 1.0-2.0 s show a rocking body with the tail flicking, not a rear that moves against a still front |
| 2 | About three times a second | rhythm/timing | yes | ✅ | `sin(18 t)` = 2.9 Hz: pitch peaks at 0.57, 0.9, 1.23, 1.6 s (period 0.33 s) |
| 3 | Whether feeding, standing or alarmed | sequence | yes | 🟡 | teeters when standing (`teeter`, 0.5-4.4 s) and for 1.2 s before each peck in `forage`; it stops while walking (speed 5 u/s) and for each stab, and there is no alarmed version |
| 4 | Other sandpipers do not do this constantly | contrast | no | — | statement about other birds |
Verdict: gaps (2)
Tags: stance, timing
Fix: Where `Actitis.teeterFor` (`shorebirds.ts:766`): `p.pitch = rest.pitch - 0.1 + 0.22 s; p.tailAngle = rest.tailAngle + 0.3 s`. What: pitch swings the whole body about its centre. Put the pump into the rear only: lower the `pitch` amplitude to about 0.08 and raise `tailAngle` to +/-0.6 so the tail end moves more than the head, or add a `rearPump` pose field (drawBird offsets the tail and rump but not the head). (3) run `teeterFor` as a background phase while walking (a `Bird`-level `ambient` generator or set `pose.tailAngle` each frame in `moveOnGround` when `ecology.teeters`) so it never stops. Blast radius: Actitis only (Spotted and Common Sandpiper). Drawing: a rear-only pump may need `drawBird.ts` (tail angle exists; a body-rear lift does not). Effort M (ambient), L (rear-only pose).
Shares fix with: any rhythmic tail pump (Dipper bob, wagtail, phoebe tail-wag)
Sheets: SpottedSandpiper-beach-teeter.png

## Short-billed (Mew) Gull · Dip-feed · `Larus brachyrhynchus.dipFeed` (dipFeed)
Cue: Hovers on fast wingbeats a metre above the water and dips to take plankton and tiny shrimp from the surface without landing. Larger gulls land or plunge.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Hovers on fast wingbeats | pose | yes | ✅ | 2.0-3.5 s: speed <= 4 u/s, pitch 0.97 tail down, flap period about 0.17 s (6 Hz), frames show the wing beating |
| 2 | A metre above the water | scale/height | no | 🟡 | hover alt 1.9-3.1 u = 0.26-0.43 body lengths; a metre over a 41 cm gull is about 2.4 body lengths (17 u) |
| 3 | Dips to take plankton and shrimp from the surface | motion | yes | ✅ | 3.5-4.0 s: pitch -0.52, alt 3 -> 0.3 u, splash, take (red X) at 4.0 s, then up to 7 u |
| 4 | Without landing | pose | yes | ✅ | wings stay open and beating through the dip; the state flickers `afloat` for 0.07 s only (3.93-4.0 s) at the touch |
| 5 | Larger gulls land or plunge | contrast | no | — | statement about other birds |
Verdict: gaps (1) - minor: hover is low
Tags: hover-pose, dive-height
Fix: Where `Larus brachyrhynchus.dipFeed` (`shorebirds.ts:849`): `flyTo({ x, y: 2.5 })` then `hoverFor(1.5, { aim: -0.9 })`. Raise the hover to y about 10 (about 1.4 body lengths; the real metre needs 17, which fits the stage) and drop to the water for the dip. S. Blast radius: this method only.
Shares fix with: Bonaparte's skim (same low-hover scale)
Sheets: ShortbilledMewGull-beach-dipFeed.png

## California Gull · Work the wrack line · `Larus californicus.wrackLine` (forage)
Cue: Walks the line of seaweed at the high-tide mark, turning over debris and snapping up the kelp flies and sand hoppers that swarm out. Gulls like this one are more often scavenging than hunting.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Walks the line of seaweed at the high-tide mark | motion | yes | 🟡 | walks 44 -> 37 u at 4 u/s (0.6-1.8 s) to the wrack, then works one spot: x 37.0-37.7 for 6 s, four shuffles of 0.2-0.7 u; it does not follow the line |
| 2 | Turning over debris | motion | yes | ❌ | head goes straight down (pitch -0.5, head -1, crouch 0.3, bill y 0.0-0.6 at 2.1, 5.4, 6.9 s) and straight up; the wrack mat does not move and nothing is turned |
| 3 | Snapping up the kelp flies and sand hoppers that swarm out | motion | yes | 🟡 | 4 takes (1.67, 2.97, 4.48, 6.03 s) with an insect in the bill and a head-up swallow (4.2 s, 5.7 s: head 0.58, neck 1.19); nothing swarms: one dot at the bill before each take |
| 4 | More often scavenging than hunting | contrast | no | — | statement about the species |
Verdict: gaps (3)
Tags: ground-gait, scene-object, effect, prey-handling
Fix: Where `Larus californicus.wrackLine` (`shorebirds.ts:911`), `moveOnGround(this.foodSpot(6).x)` at 915. What: (1) make each step 3-5 u along the wrack, not 6 u from the same spot: `foodSpot` chooses the nearest piece, so pass an advancing target (`wrack.x[0] + i * span / 4`). (2) the same `flip` as Black Turnstone: a wrack unit that lifts and turns when the bill goes under. (3) a few flies (the `emit` particle, as in `robInFlight`, `Bird.ts:2065`) lifting off the mat for 0.5 s. Blast radius: `foodSpot` is shared; only pass an explicit x here. Effort M (walk), L (flip, flies).
Shares fix with: Black Turnstone flip
Sheets: CaliforniaGull-beach-forage.png

## Heermann's Gull · Steal a fish · `Larus heermanni.pirate` (pirate)
Cue: Chases another seabird, here a Caspian Tern, low over the water, matching every twist, until the victim drops its catch. It lands with the stolen fish and swallows it fast.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Chases another seabird, a Caspian Tern | pose | yes | ✅ | the tern (black cap, red bill, fish in the bill) flies ahead and the gull follows in frames 1.8-5.0 s |
| 2 | Low over the water | scale/height | no | 🟡 | chase alt 3.7-12 u (0.5-1.6 bl) for 1.1-2.7 s, but the pair loop up to alt 20 u (2.7 bl, 2.9-3.2 s) |
| 3 | Matching every twist | motion | yes | ✅ | the gull's path (blue) copies the tern's loop and dips with a 0.3 s lag, 2.9-5.0 s |
| 4 | Until the victim drops its catch | sequence | yes | ✅ | burst 4.7-5.6 s: the tern holds the fish to 5.0 s, the fish falls at 5.1 s and the gull has it at 5.3 s |
| 5 | Lands with the stolen fish | sequence | no | ✅ | lands at 5.87 s, x 52, carry fish |
| 6 | Swallows it fast | motion | no | 🟡 | after landing two bill taps at 5.8 s and the fish disappears at 6.8 s with the head level (head 0, neck 0.95 from 6.47 s): no head-back gulp |
Verdict: gaps (2) - minor
Tags: prey-handling, timing
Fix: Where `Larus heermanni.pirate` (`shorebirds.ts:970`): after landing it does `peck(2, 1.2)` (the bird has no fish to peck at the ground). Replace with the head-back swallow already used by `Hydroprogne.plungeDive` (`poseTo({ head: 0.7, neck: 1.2 }, 0.15)` then `hold(null)`, `shorebirds.ts:1107`) or the shared `swallowCatch` (`Bird.ts`, "Swallow what it came up with, head back"). S. Blast radius: this method only.
Shares fix with: Caspian Tern end of plunge (already swallows with head back)
Sheets: HeermannsGull-beach-pirate.png, HeermannsGull-beach-pirate-burst.png (4.7-5.6 s)

## Bonaparte's Gull · Skim and dip · `Chroicocephalus.skimDips` (skimDips)
Cue: Flutters low over the water and dips down three or four times in a row to pick plankton and tiny shrimp from the surface, climbing between dips. Tern-like, and nothing a Larus gull does.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flutters low over the water | motion | yes | ✅ | alt 0.3-3.5 u (0.5 bl) from 1.4 to 4.4 s, wings beating (hover 0.45, flapRate 4.5) |
| 2 | Dips down three or four times in a row | rhythm/timing | yes | ✅ | three dips at 1.8, 2.7, 3.7 s (0.95 s apart), alt 0.3-0.9 at each, splash and take at each (3 red X on the map) |
| 3 | To pick plankton and tiny shrimp from the surface | motion | no | ✅ | one take per dip at the surface |
| 4 | Climbing between dips | motion | yes | ✅ | alt back to 3.1-3.5 u at 2.0, 3.0, 3.8 s, with a short hover (pitch 0.83) before the next dip |
| 5 | Tern-like, nothing a Larus gull does | contrast | no | — | statement about other birds |
Verdict: matches
Tags: none
Fix: none.
Shares fix with: -
Sheets: BonapartesGull-beach-skimDips.png

## Caspian Tern · Hover and plunge · `Hydroprogne.plungeDive` (forage)
Cue: Patrols with the bill angled down, stops to hover for a moment over a fish, then folds and drops headfirst into the water. A gull never dives from the air like this.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Patrols with the bill angled down | pose | yes | ❌ | 0.4-1.6 s: pitch 0.09, head 0, bill level and rising with the body (alt 4 -> 8) |
| 2 | Stops to hover for a moment over a fish | pose | yes | ✅ | 1.8-3.3 s: speed <= 2.8 u/s, alt 8.5-9.5 u (1.2 bl), pitch 0.87, tailFan 1, bill down (`aim -1.1`); frames 2.0-3.2 s |
| 3 | Then folds | pose | yes | ❌ | wings stay open: event at 3.9 s: wings open, flap -0.99; frames 3.4-3.8 s show the wing up and out |
| 4 | And drops headfirst | motion | yes | ✅ | from 3.4 s pitch -1.02 and alt 9.2 -> -1.1 u in 0.55 s (about 25 u/s) |
| 5 | Into the water | effect | no | ✅ | splash and the fish taken at 4.5 s (red X); back out at 4.67 s |
| 6 | A gull never dives from the air like this | contrast | no | — | statement about other birds |
Verdict: gaps (2)
Tags: wing-pose, bill-pose, flight-style
Fix: (3) Where `Bird.plungeAt` (`Bird.ts:1899`): the drop is `flyTo(body, { land: false, speed })` with pitch/neck/head eased to `dive` (`{ pitch: -1, neck: 0.25, head: 0 }`) but `flightPose` sets `wings: 'open'` each frame. Set `this.pose.wings = 'folded'` inside the descent loop once pitch < -0.6 (at the line `this.pose.pitch += ...` about `Bird.ts:1950`), and back to open when it leaves the water. Blast radius: `plungeAt` callers: `passagewater.ts:1038` (terns), `1350`, `raptors.ts:54` (Osprey), `waterside.ts:208` and `222` (kingfisher, pelican?) - folded wings are right for all plunge-divers, but check the Osprey (which rolls its wings back and takes feet first) and pelican look. Drawing: a folded wing is `wings: 'folded'`, already drawn. (1) Where `Hydroprogne.plungeDive` (`shorebirds.ts:1097`): add a `Hydroprogne.adjustFlightPose()` override setting `pose.head = -0.5` (like `Actitis.adjustFlightPose`, `shorebirds.ts:761`) while patrolling; the `hoverFor aim` then takes over at 1.1. S. Effort S, S.
Shares fix with: all plunge-dive birds (Common Tern, Belted Kingfisher, Osprey, Brown Pelican)
Sheets: CaspianTern-beach-forage.png

## Pigeon Guillemot · Fly to a new spot · `Alcidae.fly` (fly)
Cue: Fast, low and direct over the water, with wingbeats so quick they whir. It turns wide, lands on the water with a skid and never perches.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Fast | rhythm/timing | no | ✅ | speed 21.9 u/s (3.3 bl/s) at 0.7-1.0 s |
| 2 | Low | scale/height | yes | ✅ | peak alt 5.8 u (0.9 bl) |
| 3 | Direct | motion | yes | 🟡 | `flyOver` makes a 10 u hop (1.5 bl): up to 5.8 u and back, a bounce rather than a straight run; the map shows an arc |
| 4 | Wingbeats so quick they whir | motion | yes | ✅ | flap changes sign every 1-2 frames (period about 0.1 s, 9-10 Hz): 0.37-1.2 s |
| 5 | It turns wide | motion | no | ❌ | goes straight to the spot, facing 1 throughout; no turn |
| 6 | Lands on the water with a skid | motion | yes | ⛔ | 1.0-1.3 s: pitch -0.68 -> -1.05 at alt 4.4 -> 0.95 u (nose-down), then drops onto the water (`touchDown` snaps to rest pose, pitch 0.35); no splash, no slide |
| 7 | Never perches | pose | no | ✅ | stays `afloat` throughout; `perches: []` |
Verdict: gaps (3)
Tags: takeoff-landing, effect, flight-style, arc-path
Fix: (6) Where `Bird.touchDown` (`Bird.ts:1057`): it snaps pose and speed to rest. For a swimmer landing on water: in `flyTo`'s final approach (`Bird.ts:914`) flare (pitch +0.35 over the last 0.2 s), `world.burst('splash', x, 0, 3, facing)` and a 2 u slide in `facing` with the speed decaying over 0.3 s. Blast radius: every swimming bird landing on water (ducks, loons, grebes, gulls on water); a splash and slide are right for them too. Effort M. (3, 5) `Alcidae.fly` (`shorebirds.ts:1197`): `flyOver(waterSpot())`; pick `waterSpot()` at least 25 u away so the hop turns into a flight, and add a mid-point off to one side for the wide turn. S. Drawing: nothing new.
Shares fix with: every water landing (all swimmers), Rhinoceros Auklet and Murrelet landings
Sheets: PigeonGuillemot-beach-fly.png

## Pigeon Guillemot · Dive for fish · `Alcidae.dive` (forage)
Cue: Peers under the surface, then slips under and flies with its wings. It stays down for many seconds and comes up some way off. Loons and grebes dive with their feet instead.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Peers under the surface | pose | yes | ✅ | 1.6-2.1 s (and before every dive): head -0.8, neck 0.7, 0.5-0.7 s |
| 2 | Slips under | motion | yes | ✅ | 2.13-2.4 s forward roll, pitch -0.9, splash, down to y -1.1 at 2.67 s |
| 3 | Flies with its wings | pose | yes | ⛔ | trace 2.4-4.4 s (state `under`): wings `folded`, flap 0 the whole time; `diveUnder` drives `stride` (feet), the way a grebe dives |
| 4 | Stays down for many seconds | rhythm/timing | no | 🟡 | 2.2 s under (2.2-4.4 s, 6.6-8.7 s, 11.0-13.2 s: `diveTime` 2 for Cepphus); "many" suggests more |
| 5 | Comes up some way off | motion | yes | 🟡 | surfaces 2.6 u from where it went under (81.0 -> 83.6), 0.4 body lengths; the four dives chain 81 -> 83.6 -> 85.4 -> 87.2 -> 89.4 |
| 6 | Loons and grebes dive with their feet instead | contrast | no | — | statement about other birds; see claim 3 |
Verdict: gaps (4)
Tags: dive-under, wing-pose, swim-pose
Fix: (3) Where `Bird.diveUnder` (`Bird.ts:1116`), the two underwater `tween`s (about 1160-1185) set `p.stride = Math.sin(t * seconds * 12)`. Add a protected `wingPropelled = false` flag on `Bird`, true in `Alcidae`; when set, the tweens set `p.wings = 'open'` and `p.flap = Math.sin(t * seconds * 2 * TAU * 3)` (3-4 beats a second) instead of `stride`, and the surfacing resets `wings = 'folded'`. Blast radius: `diveUnder` callers in `divers.ts`, `waterfowl.ts:235`, `passagewater.ts:616` (flag defaults to off, so they keep feet; sea ducks and scoters use wings underwater, so a flag also fits them if wanted). Drawing: the bird is drawn tinted when `under`; check that `drawBird` draws the open wing (`drawWing(ctx, k.wing, a, b, span, p.flap)`, `drawBird.ts:~400`) under the translucent water layer. Effort M. (4, 5) `Alcidae.diveTime`/`diveReach` (`shorebirds.ts:1188-1191`) -> 3-5 s and a reach of at least 3 body lengths, and the sheet ends sooner than the long dives; S.
Shares fix with: all alcids (guillemot, auklet, murrelet, murre), any wing-propelled diver (scoter, eider)
Sheets: PigeonGuillemot-beach-forage.png

## Pigeon Guillemot · Raft together · `Bird.raftTogether` (raftTogether)
Cue: Flocks rest together in loose rafts on open water, preening and dozing.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flocks rest together | pose | yes | ✅ | 4-14 s: crouch 0.3, neck 0.7, head 0.1, still for 10 s; all 12 sit on the water |
| 2 | In loose rafts | flock-formation | no | 🟡 | packed 0.6 spacing: four tight clumps touching, with gaps between (enlarged frames 5.4-12.6 s) |
| 3 | On open water | pose | no | ✅ | afloat at x 73-85 on the deep side |
| 4 | Preening | motion | yes | ❌ | head 0.1 and neck 0.7 constant 4-14 s; no bird turns its head to its back or wing |
| 5 | Dozing | pose | yes | ❌ | all birds hold the same alert hunch; the head is not tucked and nobody changes (eye and bill visible) |
Verdict: gaps (3)
Tags: stance, head-motion, flock-formation
Fix: Where `Bird.raftTogether` (`Bird.ts:598`), the rest `poseTo({ crouch: 0.3, neck: rest.neck - 0.25, head: 0.1 }, 0.5)` and `wait(rand(8, 12))`. What: split the wait into 3-4 short phases per bird; in each, pick preen (`head` sweeps to the back: `head` 2.0 for 0.4 s, `neck` 0.5, repeated 3 times), doze (`head` 2.4, the tuck from the roost fix), or idle, staggered by bird. Raise `spacing` to about 1.0 for "loose". There is a `Bird.preen()` behavior (listed for every bird, `Bird.ts:~700`): reuse its poses in the raft instead of writing new ones. Blast radius: `raftTogether` callers: Alcidae, Synthliboramphus, `passagewater.ts:622` (`raftTogether(true)`), grebes (`divers.ts:335`); all want preening and dozing. Effort M. Depends on: the tuck from the roost fix.
Shares fix with: roost units (tuck), all raft units
Sheets: PigeonGuillemot-beach-raftTogether.png (enlarged frames in scratchpad)

## Pigeon Guillemot · Whistle display · `Cepphus.whistleDisplay` (whistleDisplay)
Cue: Rises up on the water, stretches the neck and whistles with the bill open, showing the red mouth lining. Pairs do this together in spring near the nest cliffs.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Rises up on the water | pose | yes | 🟡 | pitch 0.35 -> 0.6 (a 14 degree tilt), crouch 0; the body does not lift (close sheet 0.2-2.6 s) |
| 2 | Stretches the neck | pose | yes | 🟡 | neck 0.95 -> 1.3 (+37%); visible but modest |
| 3 | Whistles with the bill open | pose | yes | ✅ | beakOpen 1.0 for 0.6 s at 0.2, 1.2, 2.2 s (three whistles) |
| 4 | Showing the red mouth lining | effect | yes | ❌ | the gape is two dark bill halves; no red anywhere in the close frames (the `look` has no mouth colour and `drawBird.ts:178-200` draws the gape by rotating the bill) |
| 5 | Pairs do this together | pose | yes | ❌ | one bird |
Verdict: gaps (4)
Tags: bill-pose, stance, companion
Fix: (4) Where `drawBird.ts:178-200` (the beak): add `Look.mouth?: string` and, when `p.beakOpen > 0.2`, fill the wedge between the upper and lower bill with that colour (a triangle from the bill base to the two tips). Set `mouth: '#d8283a'` on the Pigeon Guillemot `look`. Blast radius: only species that set `mouth` (any other open-bill singer could add it). Drawing: the wedge is new, S/M. (1, 2) `Cepphus.whistleDisplay` (`shorebirds.ts:1239`): raise `pitch` to about 0.9 and `neck` to about 1.5, with `crouch` -0.1 (if the renderer allows a negative value; else lift `pos.y` 0.5 u). S. (5) a second guillemot in `party`, calling in turn: owner's call (Rules questions). Effort M overall.
Shares fix with: any display with a coloured mouth (Phoebe? no; Anna's Hummingbird gape not red), Piping Oystercatcher (pair)
Sheets: PigeonGuillemot-beach-whistleDisplay.png, PigeonGuillemot-beach-whistleDisplay-close.png

## Rhinoceros Auklet · Carry fish to the colony · `Cerorhinca.carryFishHome` (carryFishHome)
Cue: Surfaces with several small fish held crosswise in the bill and flies straight out toward the colony on Protection Island, low and fast. It does not eat them.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Surfaces with several small fish | pose | yes | 🟡 | one fish (one `take`, carry 'fish', 3.47 s) |
| 2 | Held crosswise in the bill | pose | yes | ❌ | the one fish hangs vertically from the bill tip, belly toward the bird (crop of 5.0 s and 5.4 s) |
| 3 | Flies straight out toward the colony | motion | yes | ✅ | 5.87 s: x 83 -> 97 at alt 0.9-2.3 u, speed 10 -> 29 u/s, off the right edge by 6.5 s |
| 4 | Low and fast | scale/height | yes | ✅ | alt 0.9-2.3 u (0.3 bl); 29 u/s = 4.2 bl/s |
| 5 | It does not eat them | sequence | yes | ✅ | the fish stays in the bill 3.5-6.5 s with no swallow (`hold(this.pose.carry)` then `hold(null)` only after the flight) |
Verdict: gaps (2)
Tags: prey-handling, bill-pose
Fix: Where `drawBird.ts:256` (`if (p.carry && !p.carryInFeet) { translate(hr*0.75 + len*0.9, 0); drawItem(ctx, p.carry, bird.size) }`) and `Item` (`traits.ts:21`). What: add an `Item` 'fishRow' that `drawItem` draws as three small fish side by side, crosswise (long axis perpendicular to the bill, hanging from either side of it), about 0.4 of the bill length each; `carryFishHome` (`shorebirds.ts:1307`) swaps `this.pose.carry` for 'fishRow' after `diveUnder` (`this.hold('fishRow')`). Blast radius: new item only; `FOODS.baitfish` keeps 'fish' so single-fish feeders are unchanged. Drawing: three crosswise fish are new (`drawFood.ts` `drawItem`). Effort M (L if `hold` rules need a new item kind in `FOODS`).
Shares fix with: Atlantic Puffin / any alcid or tern carrying several fish
Sheets: RhinocerosAuklet-beach-carryFishHome.png

## Marbled Murrelet · Dawn flight inland · `Brachyramphus.dawnFlight` (dawnFlight)
Cue: Leaves the water at first light, climbs and flies fast and straight over the land, calling in flight. No other auk does this. It returns to the bay later.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Leaves the water at first light | scale/height | no | ❌ | leaves the water at 0.27 s; the sky is the same blue as in every scene (no dawn tint) |
| 2 | Climbs | motion | yes | ✅ | alt 0 -> 19 u in 2 s (3 bl), up to 43 u on the return arc |
| 3 | Flies fast over the land | motion | yes | ✅ | 52 u/s (8.7 bl/s) at 1.3-2.1 s, crossing the shore at 0.7 s and the whole beach to x 1 |
| 4 | Straight | motion | yes | 🟡 | the outbound leg is a straight line, but the turn at the left edge is a looping hairpin (2.4-3.0 s: pitch 1.09, alt 30 -> 42 u, facing flips at 2.67 s) and the return is a long diagonal glide down from alt 42 |
| 5 | Calling in flight | no-look | no | — | sound; `keer!` text |
| 6 | No other auk does this | contrast | no | — | statement about other birds |
| 7 | It returns to the bay later | sequence | no | 🟡 | back on the water at 5.67 s, 0.2 s after the turn: no wait inland |
Verdict: gaps (3)
Tags: flight-style, arc-path, timing
Fix: (4, 7) Where `Brachyramphus.dawnFlight` (`shorebirds.ts:1374`): `flyTo({ x: rand(8, 14), y: 16 })`, `wait(0.2)`, `flyTo(waterSpot)`. The 180 degree turn at the edge is what loops. Add a turn waypoint (`{ x: x - 5, y: 22 }`) and a 2-3 s `wait` with the bird circling inland (a small `soarCircles`-like loop, `Bird.ts:~985`) before returning, and return at the same height as it went (`y: 12`) rather than diving from 42. S. (1) a dawn sky tint is a scene change: owner's call (Rules questions). Blast radius: this method only.
Shares fix with: -
Sheets: MarbledMurrelet-beach-dawnFlight.png

## Common Murre · Stand up and flap · `Uria.wingFlap` (wingFlap)
Cue: Rises almost upright on the water, flaps the wings for a few seconds, and settles back down. The only auk that does this after diving.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Rises almost upright on the water | pose | yes | 🟡 | pitch 0.5 -> 1.0 (57 degrees from level), neck 1.3 at 0.4-2.4 s; the frames show a bird sitting up about halfway, not almost vertical (about 1.35-1.45 would be) |
| 2 | Flaps the wings for a few seconds | motion | yes | ✅ | wings open 0.4-2.6 s (2.2 s), flap +/-1 throughout |
| 3 | Settles back down | sequence | no | ✅ | pitch 1 -> 0.5 and neck 1.3 -> 0.95 by 3.0 s |
| 4 | After diving | sequence | yes | ❌ | nothing precedes it: `toWater()` then the stand-up; the bird is dry and has not dived |
| 5 | The only auk that does this | contrast | no | — | statement about other birds |
Verdict: gaps (2)
Tags: stance, wing-pose, timing
Fix: Where `Uria.wingFlap` (`shorebirds.ts:1437`): (1) `poseTo({ pitch: 1, neck: 1.3 }, 0.35)` -> `pitch: 1.4`. S. (4) run one short dive first: `yield* this.diveUnder(this.diveTime, ...)` (reuse `Alcidae.dive`'s inner call, `shorebirds.ts:1211`) before standing up, so the flap follows a dive. The behavior then takes 8 s instead of 3; acceptable. Blast radius: this method only. Effort S/M.
Shares fix with: cormorant wing-spreading after diving (not in this batch, but the same "after a dive" sequence)
Sheets: CommonMurre-beach-wingFlap.png

## Ancient Murrelet · Raft together · `Bird.raftTogether` (raftTogether)
Cue: Small flocks sit close together on the water, diving and resurfacing as a group.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Small flocks sit close together on the water | flock-formation | no | ✅ | 15 birds in clumps at x 73-83 from 4 s |
| 2 | Diving | motion | yes | ❌ | the first bird's state is `afloat` all 16.6 s and the frames show nobody go under |
| 3 | And resurfacing as a group | flock-sync | yes | ❌ | same: no dive, so no group resurfacing; every bird sits still 10 s (crouch 0.3) |
Verdict: gaps (2)
Tags: dive-under, flock-sync
Fix: Where `Bird.raftTogether` (`Bird.ts:598`, `raftTogether(splash = false)`); Ancient Murrelet inherits it from `Synthliboramphus` (`passagewater.ts:1181`, no override). What: add a `dives` option (`raftTogether(splash = false, dives = 0)`): after settling, do `dives` rounds of `wait(rand(1, 2))` then `diveUnder(2.2, 0)` at one flock-wide start time (use `this.flock.station(this).rank * 0.1` delay, as the roost and wheel do), so the raft goes under together and comes up together. `Synthliboramphus` overrides `raftTogether()` to call `super.raftTogether(false, 2)`. Blast radius: the other raft users keep `dives = 0`. Effort M. Depends on: `diveUnder` works in a flock box (it uses `world.swimRange`); check flock overlap.
Shares fix with: Pigeon Guillemot, Brant? (no: Marbled Murrelet/Scoter rafts)
Sheets: AncientMurrelet-beach-raftTogether.png

## Red-necked Phalarope · Spin on the water · `Phalaropus.probe` (forage)
Cue: Swims in quick circles, sometimes ten or more in a row, then picks at the surface. The spin pulls plankton up from below. No other sandpiper swims at all.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Swims in quick circles | motion | yes | 🟡 | 1.2-3.8 s: `facing` flips every 0.08 s (four flips per bout) with x fixed at 79.84; a mirror flicker in place, no travel round a circle (the nearest a side view comes to one) |
| 2 | Sometimes ten or more in a row | rhythm/timing | yes | ❌ | four flips (two circles) per bout, then a peck: five bouts of 2 circles, never 10 in a row |
| 3 | Then picks at the surface | motion | no | ✅ | five takes at the same x (1.6, 2.6, 3.6 s ...): head -0.9, neck 0.2 dips, plankton taken |
| 4 | The spin pulls plankton up from below | no-look | no | — | mechanism |
| 5 | No other sandpiper swims at all | contrast | no | — | statement about other birds |
Verdict: gaps (2)
Tags: swim-pose, timing, effect
Fix: Where `Phalaropus.probe` (`passagewater.ts:881`): the inner `for k < 4` flips `p.facing` every 0.08 s. What: make each circle a 0.45 s loop: `tween` x through a small ellipse (+/- 1.5 u) with `facing` following the sign of dx, and a ripple `burst('splash', x, 0, 1)` at the turn; do 8-12 circles, then the peck. Blast radius: this method only. Effort M.
Shares fix with: Wilson's/Red Phalarope (same genus)
Sheets: RedneckedPhalarope-beach-forage.png

## Rules questions

1. **A second bird in a display.** Piping Display (Black Oystercatcher), Whistle Display (Pigeon Guillemot) cannot happen without a partner, as the Heermann's Gull chase needs the tern. Is a `party` bird allowed for these two? Affects: Black Oystercatcher piping, Pigeon Guillemot whistle display.
2. **A nest or an intruder for the broken-wing display.** "Moving away from the nest" and "when the intruder has followed far enough" need either a nest (a new scene object) or a second bird (a fox or a person) on the stage. Affects: Killdeer broken-wing display.
3. **A tide that rises and falls.** The roost cue starts "when the tide covers the feeding flats" and ends "until the water drops again", and the Sanderling cue is built on waves sliding back. Both need a moving waterline or foam band (visual only; the world's waterline is used by every beach bird for positions). Affects: Killdeer, Black Oystercatcher and Black Turnstone roost; Sanderling chase the wave edge.
4. **Something to flip.** The Turnstone cue (stone or weed mat heaved over) and the California Gull (turning over debris) need a wrack unit or stone that moves. Is a flipping wrack unit (or a small stone on the beach) allowed? Affects: Black Turnstone, California Gull.
5. **Spotted Sandpiper cue.** `Actitis.forage` shows a walk-teeter-peck but wears the inherited sandpiper cue ("walks without stopping, sewing machine"). Descriptions are hands-off: change the animation to a probing walk, or give Actitis its own cue? Affects: Spotted Sandpiper "Probe the sand".
6. **Sanderling has no flock wheel.** Its cue describes the flock turning together, but only the Dunlin lists `wheelTogether` (the comment in `shorebirds.ts:538` says other Calidris wait for a source). Does Sanderling need a source and the flock behavior, or should its cue lose the flock sentence? Affects: Sanderling flush and wheel.
7. **A dawn sky.** "Leaves the water at first light" shows nothing because the sky never changes. A one-off tint during the behavior is the only way. Probably not worth it. Affects: Marbled Murrelet dawn flight.
8. **Stage height for a metre hover.** The Mew Gull's dip-feed hover should be about 17 u above the water (a metre over a 41 cm bird); the stage fits it (top 51). Say if that scale should hold. Affects: Short-billed Gull dip-feed (and the same scale for tern hovers).

## Mechanisms

- **Head turned back / tucked bill** (`pose.head` about 2.2-2.6 with `neck` low): roost (3 units), raft dozing (2 units, Pigeon Guillemot), and every bird that sleeps or preens (not in this batch). One `Bird.tuckBill()` pose helper, plus `Bird.preen`'s back sweep, covers them all.
- **Roll / bank in flock turns** (`flyAsOne` `bank` option, with an `underwing` colour on the look): Dunlin and Sanderling wheel flashes; swift, swallow and Bonaparte's flocks will need the same.
- **Water landing** (splash plus a 2 u skid in `Bird.touchDown`, `Bird.ts:1057`): the guillemot `fly`, and every swimming bird landing on water (ducks, loons, grebes, gulls). Wanted everywhere.
- **Folded wings in a plunge** (`plungeAt` sets `wings: 'folded'` past pitch -0.6, `Bird.ts:1899`): Caspian Tern here; terns, kingfisher and pelican use the same helper.
- **Wing-propelled diving** (`wingPropelled` flag read in `diveUnder`, `Bird.ts:1116`): all alcids, and scoters and eiders if the owner wants them. `diveUnder` drives `stride` for everyone today.
- **A thing that moves when the bill moves** (wrack unit tilt, mussel half-open): Turnstone, Oystercatcher, California Gull. A `world.flip` / half-open shell in `drawFood`.
- **Moving waterline** (visual foam band): Sanderling, and the roost tide. One scene object serves both.
- **Companion bird in a display** (`party`): Oystercatcher piping, guillemot whistle, plus the Rufous shuttle female in the pilot.
- **Small-amplitude stitches and thrusts** (probe stitch, mussel hammer, bill y 0.1-0.15 u): `headThrust` 0.15 and `neck` -0.3/-0.55 move the bill about 2% of the body, so rhythms that are right in the code are close to invisible. Raise the amplitudes to 10-15% of the body (about 0.7-1.0 u) in `probe` and `pryShellfish`.
- **Inherited cue on an overridden method** (Spotted Sandpiper forage): a method that does something else but keeps the family cue. Expect more in other batches; grade the cue, not the intent.
- **Tool**: flock sheets are too wide for poses; `--close` should zoom a flock (already in PROGRESS.md). A one-bird `--close` of `roostTogether`/`raftTogether` would have shown the hunch directly.
