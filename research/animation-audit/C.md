# Ledger, batch C (24 units, seedeaters.ts: juncos, sparrows, finches, blackbirds, cowbird, starling)

Sheets: `notes/anim-audit/sheets/C/` (plain `--all` sheet for each unit, yard scene, seed 1; `-close` for stance/flock units; `forage-s2/s3/s4` for the Savannah run).
Scale: Junco 5.24 stage units long, White-crowned 5.42, Savannah 5.15, Song Sparrow 5.24, House Finch 5.24, Pine Siskin 5.06, Red Crossbill 5.33, Evening Grosbeak 5.67, Red-winged Blackbird 5.82, Cowbird 5.58, House Sparrow 5.33, Starling 5.74. Stage top is 51.
Line refs below are in `src/birds/taxonomy/seedeaters.ts` unless a file is named. `Bird.ts` is `src/birds/core/Bird.ts`.
Flock sheets: the camera frames the whole flock (birds about 4 px tall in the 330 px cell) and `--close` does not zoom a flock, and the trace follows the first bird only. Flock claims about pose are graded from that bird's trace plus what the frames show at that scale. Beach scenes were not rendered (Icteridae/Sturnidae/Passerellidae methods run unchanged there, only the food differs).

## Dark-eyed Junco · Flick the tail, then flush · `Junco.tailFlash` (tailFlash)
Cue: Hops over the ground and keeps snapping the tail open and shut. The white outer feathers flash, and the same white edges show in a flash when it flies up to a low perch. Towhees and other sparrows have no white in the tail.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Hops over the ground | motion | no | ✅ | trace 2.1-2.2, 3.6-3.9 s: hops 0.5-0.6 u high (0.1 body length) between pecks; close sheet 2.2-4.0 s |
| 2 | Keeps snapping the tail open and shut | rhythm/timing | yes | 🟡 | tailFan 0 -> 1.0 in 0.06 s, held 0.2 s, shut in 0.1 s: 1.7-2.0, 3.2-3.5, 4.9-5.2 s. Three flicks in 6.2 s, one per hop-and-peck cycle (about every 1.6 s), not "keeps snapping" |
| 3 | The white outer feathers flash | effect | yes | ❌ | close sheet 1.8, 3.2, 5.0 s: the fan opens (tailFan 1, tailAngle +0.3) but it is one flat gray triangle (`look.tail` #80858c). `drawTail` (drawBird.ts:262) draws a single filled shape, no edge colour. The code comment at line 78 admits it |
| 4 | The same white edges flash when it flies up to a low perch | effect | yes | 🟡 | trace 5.5-6.0 s: tailFan 0.9 for the whole 0.5 s flight (set in `adjustFlightPose` :46), pitch 0.2, flies to the shrub top (9.2 u, 1.8 body lengths). The fan opens, gray not white, and stays open the whole flight rather than flashing |
| 5 | Towhees and other sparrows have no white in the tail | contrast | no | — | statement about other birds; the junco's own white is claim 3 |
Verdict: gaps (3) - the white is the ID and it is missing; the flick is too sparse.
Tags: tail-fan, plumage-detail (new: tail edge colour), timing
Fix: Where: `drawTail(ctx, k, a, b, angle, fan)` drawBird.ts:262; `Look` in traits.ts (next to `tail`, `tailShape`). What: new optional `Look.tailEdge?: string`; when set, draw the outer 25% of the tail polygon on each side in that colour (two thin triangles along the `w1` edges), visible at any fan but widest when fan is 1. Junco look sets `tailEdge: '#f4f4f0'` (and the juvenile variant keeps it). In `tailFlash` :52 do 2-3 flicks per cycle (`poseTo` tailFan 1/0 with 0.08 s gaps) instead of one. Blast radius: only birds that set `tailEdge` change; other callers of `drawTail` untouched. Wanted. Drawing: needs the new edge drawing (renderer cannot draw a two-tone tail now). Effort: M for the edge, S for the extra flicks. Depends on: nothing.
Shares fix with: tail edge also serves any other white-outer-tail bird (towhee contrast, Eastern Kingbird tip, harrier rump if a `rump` patch is added).
Sheets: DarkeyedJunco-yard-tailFlash.png, DarkeyedJunco-yard-tailFlash-close.png (+ .trace.json)

## Dark-eyed Junco · Feed as a flock · `Junco.feedTogether` → `Passerellidae.doubleScratch` (feedTogether)
(Impl listed as Junco.feedTogether; Junco has no override, so the flock runs the shared `feedTogether` Bird.ts:525 → `forage()` = `Passerellidae.doubleScratch`, passeriformes.ts:729.)
Cue: Winter flocks hop and scratch together on the ground for seeds and insects.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Hop on the ground | motion | yes | ✅ | first bird's trace 2.50-5.13 s: repeating 0.2 s hops, peak 0.35 then 0.76 u, six per bout (doubleScratch loop of 6) |
| 2 | Scratch | motion | yes | ✅ | each hop ends in a two-footed backward kick (kickNear/kickFar = sin) with a `leaf` burst behind it (passeriformes.ts:739-745). Kick not resolvable at flock scale in the sheet; read from code and from the 0.12 s kick beats in the trace |
| 3 | Together, on the ground | contrast | no | ✅ | sheet 3.2-6.4 s: all 15 birds at one patch by the fence (x 62-71), 45 takes |
| 4 | For seeds and insects | effect | no | ✅ | takes of `litterBugs` (insect drawn, "holds insect" 3.4-6.1 s); no seed drawn, insects only |
Verdict: matches
Tags: -
Fix: none
Shares fix with: -
Sheets: DarkeyedJunco-yard-feedTogether.png, DarkeyedJunco-yard-feedTogether-close.png

## Song Sparrow · Fly low, pumping the tail · `Melospiza.pumpFlight` (pumpFlight)
Cue: A short, low flight from one thicket to the next with the long tail bobbing up and down. A Dark-eyed Junco flashes white at the same moment; a Song Sparrow shows only brown.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Short, low flight | scale/height | no | ✅ | trace 0.2-1.47 s: 21 u covered (4 body lengths), altitude 9.2 -> 6.0 u, never above 1.8 body lengths |
| 2 | From one thicket to the next | scene | no | 🟡 | lands on the fence post at x 72 (6 u), not a shrub: `findPerch(['shrub','post'], 'far')` :124 picks any. Start is the shrub top |
| 3 | Long tail bobbing up and down | motion | yes | ✅ | `adjustFlightPose` :119: tailAngle = 0.45 sin(22 t), so +-26 degrees at 3.5 Hz; trace 0.27-1.40 s swings +0.45 -> -0.43 -> +0.39 every 0.29 s; frames 0.6-1.4 s show the tail tilted up and down |
| 4 | A Junco flashes white at the same moment | contrast | no | — | other bird (Junco has no pump; its fan is graded in the junco unit) |
| 5 | A Song Sparrow shows only brown | contrast | no | ✅ | tailFan 0 throughout, tail `#6e5238`, no white drawn |
Verdict: gaps (1) - minor, the landing perch.
Tags: scene-object (landing perch choice)
Fix: Where: `Melospiza.pumpFlight` :123. What: `findPerch(['shrub'], 'far')`. Blast radius: only this method. Effort: S. Depends on: nothing.
Shares fix with: -
Sheets: SongSparrow-yard-pumpFlight.png

## White-crowned Sparrow · Hop, peck, look up · `Zonotrichia.hopFeed` (forage)
Cue: Three short hops, a peck at the fallen seed, then it stands tall with head up and scans before the next hop. This is the usual feeding pattern, with little leaf-kicking, unlike a towhee or Fox Sparrow.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Three short hops | sequence | yes | 🟡 | `moveOnGround(foodSpot(4).x)` :201 hops 0.45 body lengths a hop until it is there, so a bird already near the seed makes one: sheet 1.1-1.3 s one hop (1.4 u), 3.4 s one hop (0.7 u), 6.5-6.7 s one hop (2 u). Three cycles, one hop each |
| 2 | A peck at the fallen seed | motion | yes | ✅ | pecks at 1.3 s (2), 3.55 s (3), 6.72 s (3), bill at the seed row; takes at 1.4, 3.7, 6.8 s ("holds seed") |
| 3 | Stands tall, head up, scans | pose | yes | ✅ | trace 2.2-3.3 s, 4.8-6.4 s, 8.1-8.9 s: pitch 0.65 (rest 0.3), neck 1.2, head -0.08..0.29 (lookAround), held 1.0-1.7 s; sheet 2.4-3.0 s shows it upright |
| 4 | Scan comes before the next hop | sequence | no | ✅ | order in trace: peck, upright 1.0-1.7 s, hop (3.4 s, 6.5 s) |
| 5 | Little leaf-kicking | contrast | yes | ✅ | kickNear/kickFar 0, no `leaf` bursts in this method |
| 6 | Unlike a towhee or Fox Sparrow | contrast | no | — | other birds |
Verdict: gaps (1)
Tags: ground-gait
Fix: Where: `Zonotrichia.hopFeed` :198. What: before each peck, hop three times: `for (k<3) yield* this.moveOnGround(this.pos.x + dir*this.size*0.4)` (or a `hops(n)` helper), keeping the net travel to the seed. Blast radius: only Zonotrichia (White- and Golden-crowned, and their flocks via `feedInFlock`). Wanted. Effort: S. Depends on: nothing.
Shares fix with: `Zonotrichia` flock unit below
Sheets: WhitecrownedSparrow-yard-forage.png

## White-crowned Sparrow · Feed as a flock · `Bird.feedTogether` → `Zonotrichia.hopFeed` (feedTogether)
Cue: Winter flocks feed together on the ground near brush, scratching for fallen seed, and dash back into cover together at any alarm.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Feed together on the ground near brush | contrast | no | ✅ | sheet 3.6-8.2 s: flock at one patch (x 36-39, 14 takes) a few units from the shrub |
| 2 | Scratching for fallen seed | motion | yes | ❌ | the flock runs `hopFeed` (hop, peck, scan): no kicks, no leaf bursts (trace kick 0, `crouch`/pitch only). Also contradicts the species' own forage cue ("little leaf-kicking") |
| 3 | Dash back into cover together at any alarm | sequence | no | ❌ | nothing startles the flock; run ends at 13.4 s with the birds still at the patch (`feedTogether` Bird.ts:525 has no alarm ending). The scene has no alarm source |
Verdict: gaps (2)
Tags: flock-sync, ground-gait, timing
Fix: Where: `Bird.feedTogether` Bird.ts:525 and `Zonotrichia.feedInFlock` (inherits `Bird.feedInFlock` :537). What: (a) add an optional ending to `feedTogether`: after the feeding, one bird (`f.station(this).rank===0`) takes off and `flyTogether` (Bird.ts:632) carries the rest into the nearest shrub; a field `Ecology.flushToCover` marks species whose cue says so; (b) the scratch claim conflicts with the single-bird cue, see Rules questions. Blast radius: the ending applies to every flock feed that opts in (House Sparrow, Savannah and House Finch cues also ask for it). Effort: M. Depends on: decision on the scratch conflict.
Shares fix with: House Sparrow feedTogether, House Finch feedTogether, Crossbill feedTogether, Savannah feedTogether (all want a flock "flush" ending)
Sheets: WhitecrownedSparrow-yard-feedTogether.png, WhitecrownedSparrow-yard-feedTogether-close.png

## Savannah Sparrow · Run, freeze, flush and drop · `Passerculus.runAndDrop` (forage)
Cue: Runs through the grass like a mouse after grasshoppers and other insects, freezes with its head down, then flushes low and drops back into cover a few yards on. Compare a Song Sparrow, which dives into a thicket, and a towhee, which scratches.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Runs through the grass like a mouse | motion | yes | 🟡 | seed 1: bird flies to 23.8 u (1.9 s) and the "run" is 0.3 s, 1.3 u (2.0-2.1 s). Seeds 2 and 4: runs of 7-10 u (ground x 19.5-30.5 and 19.0-29.4). Speed 9.8 u/s (1.9 body lengths/s, `gait: 'run'` ×1.4), drawn with the same stride and upright pitch 0.15 as a walk |
| 2 | After grasshoppers and other insects | effect | no | ✅ | grasshopper drawn at the spot, taken at 3.5 s ("holds grasshopper" 3.9-4.2 s) |
| 3 | Freezes with its head down | pose | yes | 🟡 | trace 2.1-3.1 s: crouch 0.5, neck 0.5, head 0, pitch 0.15, motionless 1.0 s. Crouched and still, but the head is not lowered (head 0; the peck pose goes to -1.0) |
| 4 | Flushes low | motion | yes | ✅ | 3.2-3.5 s: wings open, pitch 0.71, peak 1.7 u (0.34 body length), 0.3 s |
| 5 | Drops back into cover a few yards on | motion | no | 🟡 | lands 2.5 u (0.5 body length) ahead on open grass; no cover object; "few yards" cannot fit the stage at the bird's drawn scale, but it could go further |
| 6 | Song Sparrow dives into thicket; towhee scratches | contrast | no | — | other birds |
Verdict: gaps (3)
Tags: ground-gait, stance, head-motion, arc-path
Fix: Where: `Passerculus.runAndDrop` :374; `Bird.moveOnGround` Bird.ts:1288 (non-hop branch); `toGround` Bird.ts:1341. What: (a) land farther from the food (`toGround(20)`) so the run is 8+ units; (b) when `ecology.gait === 'run'` set `pitch -0.05, crouch 0.15` during the run so it reads as low and fast, and use speedMul 1.8; (c) freeze pose `{ crouch 0.5, neck 0.5, head -0.7 }`; (d) flush 6-8 u ahead (`flyOver` to foodSpot ≥ 6 u away). Blast radius: (b) touches every non-hop walker only if gated on 'run' (only the Savannah Sparrow has it); (a) and (c) are local. Effort: S-M. Depends on: nothing.
Shares fix with: Savannah feedTogether
Sheets: SavannahSparrow-yard-forage.png, SavannahSparrow-yard-forage-s2.png, -s3.png, -s4.png

## Savannah Sparrow · Feed as a flock · `Bird.feedTogether` → `Passerculus.runAndDrop` (feedTogether)
Cue: Loose flocks walk and run through the short grass picking up insects, flushing ahead of a walker.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Walk and run through short grass | motion | yes | ✅ | first bird 2.17-3.67 s: 14 u at 7 then 9.8 u/s, on the ground (alt 0) |
| 2 | Picking up insects | motion | no | 🟡 | the first bird takes one grasshopper (peck 5.62 s) in 8.9 s; 8 takes for the flock. It spends 1.2 s frozen (3.83-5.03 s, crouch 0.5) between runs |
| 3 | Flushing ahead of a walker | effect | no | ❌ | there is no walker; the flush is the bird's own timer (5.03 s), a flush-and-drop of 5.5 u. |
Verdict: gaps (2)
Tags: scene-object, flock-sync
Fix: Where: `Passerculus.feedInFlock` (inherits `forage()` = `runAndDrop`). What: for the flock use a walk-and-peck loop (like `Icteridae.walkForage` :876 with `gait run`), flush only on a trigger. A walker is a new scene object, see Rules questions. Effort: M (loop) / L (walker). Depends on: walker decision.
Shares fix with: Savannah forage (run pose)
Sheets: SavannahSparrow-yard-feedTogether.png, SavannahSparrow-yard-feedTogether-close.png

## House Finch · Husk a seed · `Fringillidae.seedHusk` (forage)
Cue: Sits on a seed head or a branch, rolls one seed in its bill, and drops the husk. It eats the seed and spits the hull. A chickadee carries the seed away and hammers it.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sits on a seed head or branch | pose | no | ✅ | lands on the seed-head stalks at 0.87 s, perched at alt 4.6 u through 5.8 s |
| 2 | Rolls one seed in its bill | motion | yes | 🟡 | `carry` seed from 1.3 s; beakOpen 0.8 <-> 0 four times with head -0.3/-0.5 per seed (1.3-1.9 s, 2.4-3.1 s, 3.7-4.3 s, ...). In the close burst 1.2-2.2 s the bill barely parts and the seed is a speck: not readable as rolling |
| 3 | Drops the husk | effect | yes | 🟡 | carry cleared at 1.9, 3.1, 4.4 s plus 2 `chip` particles at y+0.5 (:467); close burst 1.9-2.2 s shows nothing falling |
| 4 | Eats the seed, spits the hull | prey-handling | no | 🟡 | same event as 3: the seed disappears from the bill and the chip burst is the only "spit"; no separate swallow |
| 5 | Chickadee carries it off and hammers it | contrast | no | — | other bird |
Verdict: gaps (3)
Tags: prey-handling, effect, bill-pose
Fix: Where: `Fringillidae.seedHusk` :457, chip burst :467. What: at the drop, `world.emit` 3-4 `husk` particles (small pale flakes, vx 1-3 away from the bill, gravity 25, life 0.8) from `billTip()` instead of `burst('chip', x, y+0.5, 2)`; raise the roll gape to `beakOpen 0.4` with a 0.05 s sideways head wag so it reads as rolling. Blast radius: every `seedHusk` user (Purple Finch, Evening Grosbeak, Haemorhous, Goldfinch if it uses it); wanted. Drawing: the renderer draws a small `chip` already; a husk flake needs a particle style in drawWorld.ts:140 (S). Effort: S-M. Depends on: nothing.
Shares fix with: Evening Grosbeak crack
Sheets: HouseFinch-yard-forage.png, HouseFinch-yard-forage-close-burst.png

## House Finch · Feed together · `Bird.feedTogether` → `Fringillidae.seedHusk` (feedTogether)
Cue: The flock settles into one weedy patch or tree and feeds together, each bird on its own seed head, until one flies and the rest follow.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Settles into one patch and feeds together | contrast | no | ✅ | sheet 1.9-8.0 s: all at the seed-head patch (x 38-40), 6 takes |
| 2 | Each bird on its own seed head | pose | no | 🟡 | about 5 heads drawn for 15 birds; frames 3.4-8.0 s show the birds stacked on top of each other over the same heads |
| 3 | Until one flies and the rest follow | sequence | yes | ❌ | the run just ends at 8.7 s with everyone still seated; first bird: only p>a at 1.13 s and a>p at 1.9 s |
Verdict: gaps (2)
Tags: flock-sync, scene-object
Fix: Where: `Bird.feedTogether` Bird.ts:525 / `flyTogether` Bird.ts:632. What: ending in which one bird leaves and the rest follow (see White-crowned flock). More seed heads in the food site for a flock, or birds also use shrub/branch perches nearby (`perches: ['branch','shrub','twig']` already). Blast radius: all flock feeds that opt in. Effort: M. Depends on: the flock-ending fix.
Shares fix with: White-crowned feedTogether, Crossbill feedTogether, House Sparrow feedTogether
Sheets: HouseFinch-yard-feedTogether.png, HouseFinch-yard-feedTogether-close.png

## Pine Siskin · Hang and feed · `Spinus.hangFeed` (forage)
Cue: Lands on the tip of a seed head or twig and swings upside down to pick at it, fluttering the wings for balance. Only chickadees and crossbills hang like this.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Lands on the tip of a seed head | pose | no | ✅ | 0.53 s lands at alt 5.5 u on the stalks, close sheet 0.8 s |
| 2 | Swings upside down | pose | yes | ✅ | rotation 0 -> -3.14 over 0.18 s (0.6-0.8 s), held to 4.13 s, back at 4.27 s; close sheet 0.8-4.0 s: belly up, feet on the stems. The swing is a 0.18 s snap |
| 3 | To pick at it | motion | no | ✅ | pecks at 0.7, 1.63, 2.92 s (2 each) |
| 4 | Fluttering the wings for balance | motion | yes | ❌ | flap 0 and wings folded for the whole hang (trace 0.7-4.13 s); close sheet shows folded wing at every frame |
| 5 | Only chickadees and crossbills hang like this | contrast | no | — | other birds |
Verdict: gaps (1) - the flutter is missing.
Tags: wing-pose, flutter (new: small wing flicks while perched)
Fix: Where: `Spinus.hangFeed` :611-622; helper to add in `Bird.ts`. What: new `protected *flutter(seconds, amp = 0.35)`: `pose.wings='open'` and flap oscillating ±amp at about 8 Hz, then folded; call it for 0.3-0.5 s between pecks while upside down. Blast radius: new helper, only callers change (Goldfinch via `hangFeed`; chickadee/crossbill hangs could use it). Drawing: open wing at flap ±0.35 is drawn by `drawWing` (drawBird.ts:139) and reads as a flick; the wing must clear the hanging body, check at rotation π. Effort: M. Depends on: nothing.
Shares fix with: Goldfinch hangFeed (same method), dustBath wing flutter, bowDisplay
Sheets: PineSiskin-yard-forage.png, PineSiskin-yard-forage-close.png

## Red Crossbill · Pry open a cone · `Loxia.pryCones` (forage)
Cue: Climbs about a conifer top using bill and feet like a small parrot, hangs from a cone, and twists its bill sideways to spread the scales. Seeds and scales drop. Nothing else in the yard feeds this way.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Climbs about a conifer top with bill and feet like a parrot | motion | yes | 🟡 | moves between cones by short flights (pitch about 1.0, wings open, 5.5-6.3 s and 8.1-8.5 s: 12 u up) and one 4 u slide while perched (3.2-3.5 s); no bill-assisted clambering, no stepping |
| 2 | Hangs from a cone | pose | yes | ❌ | rotation 0 for the whole run (trace 1.6-8.0 s), perched upright with pitch -0.3, head -0.9; Spinus uses rotation π for its hang, this does not |
| 3 | Twists its bill sideways to spread the scales | motion | yes | 🟡 | beakOpen 0.4 <-> 0.8 with head -0.45 <-> -0.9, five bites per cone (1.6-2.7 s, 3.6-4.7 s, 6.4-7.6 s). No sideways turn, and the bill sprite is a single hooked cone (`beakShape: 'hook'`), tips not crossed |
| 4 | Seeds and scales drop | effect | no | 🟡 | 3 `seed` particles per cone (dark specks at 3.6, 5.0, 8.0 s); no scale pieces, specks are tiny |
| 5 | Nothing else in the yard feeds this way | contrast | no | — | statement about other birds |
Verdict: gaps (4)
Tags: climb, bill-pose, effect, stance
Fix: Where: `Loxia.pryCones` :727; `Bird.reachFor` Bird.ts:1833 (already has a `hang` option); `drawBird.ts` bill (~line 179 `beakShape` table). What: (a) pass `{ hang: true }` to `reachFor` so it hangs under the cone (rotation about π, as `Spinus`); (b) a sideways bill twist: `beakShape: 'crossed'` drawing two overlapping tips plus a `beakTwist` pose (0..1) that skews the lower tip; (c) emit 'scale' particles (flat brown flakes) with the seeds. Blast radius: (a) every `reachFor` caller that sets `hang` (check chickadee/nuthatch); (b) only crossbill if it is a new shape. Drawing: crossed bill tips are not drawable now (L). Effort: (a) S, (b) L, (c) S. Depends on: nothing.
Shares fix with: Crossbill feedTogether
Sheets: RedCrossbill-yard-forage.png, RedCrossbill-yard-forage-close.png

## Red Crossbill · Feed together on cones · `Bird.feedTogether` → `Loxia.pryCones` (feedTogether)
Cue: The flock works through one conifer together, birds hanging from the cones to pry the scales apart, calling kip-kip as they go, then all move on to the next tree.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Works through one conifer together | contrast | no | 🟡 | sheet 2.0-5.0 s: about 6 birds on the conifer (x 10), about 9 stand on the ground at its base and by the shrub (frames 3.0-5.0 s show a row of red birds on the ground). Not enough cones within reach: `pieceInReach` returns null and `pryCones` breaks :733 |
| 2 | Hanging from the cones, prying the scales apart | pose | yes | ❌ | same as the single-bird unit: upright, not hanging; trace first bird 0 pecks, rotation 0 |
| 3 | Calling kip-kip as they go | effect | no | — | sound; a speech bubble of the call shows at the start (Bird.ts:527) |
| 4 | Then all move on to the next tree | sequence | no | ❌ | run ends at 5.0 s with the flock where it is |
Verdict: gaps (3)
Tags: flock-sync, climb, scene-object
Fix: Where: `Loxia.pryCones` :733 (`if (!cone) break` leaves the bird with nothing to do); the conifer food site (scene) for flock size. What: more cones on the conifer for a flock, or birds queue by hanging from branches; plus the hang fix and a move-on ending. Blast radius: cones are crossbill-only food. Effort: M-L (scene). Depends on: Red Crossbill pry hang fix; flock-ending fix.
Shares fix with: Red Crossbill pryCones, House Finch feedTogether
Sheets: RedCrossbill-yard-feedTogether.png, RedCrossbill-yard-feedTogether-close.png

## Evening Grosbeak · Crack a seed · `Fringillidae.seedHusk` (forage)
Cue: One large seed at a time, held in the huge bill and cracked with an audible pop. It sheds the hulls rather than carrying them off, and eats few seeds per visit compared with a House Finch.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | One large seed at a time, few seeds per visit | contrast | yes | ✅ | `huskCount = 1` (:797) against the finch's 3; one seed carried 1.4-2.3 s, run is 2.6 s |
| 2 | Held in the huge bill | pose | yes | ✅ | beakLength 0.9, stout bill drawn pale and large in sheet 1.4-2.2 s; carry seed at 1.4-2.3 s |
| 3 | Cracked (a hard squeeze, then the pop) | motion | no | 🟡 | same four fast gape cycles as the finch (0.07 s each, 1.67-2.27 s), no pause or single hard bite; the pop is a sound |
| 4 | Sheds the hulls rather than carrying them off | effect | no | 🟡 | carry cleared at 2.33 s with a 2-particle `chip` burst; hulls not visible in the sheet |
Verdict: gaps (2) - both minor.
Tags: prey-handling, effect, bill-pose
Fix: Where: `seedHusk` :457. What: a `crush` option (single slow bite: beakOpen 0.3 hold 0.4 s, then a 0.05 s snap and visible hull flakes). Blast radius: same helper as House Finch; opt in by `huskStyle` field on the family. Effort: S. Depends on: House Finch husk flake effect.
Shares fix with: House Finch Husk a seed
Sheets: EveningGrosbeak-yard-forage.png

## Red-winged Blackbird · Walk and peck · `Icteridae.walkForage` (forage)
Cue: Strides across the grass picking up insects, worms and seeds, or along the beach wrack snapping up kelp flies, walking without hopping. A sparrow of similar size hops.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Strides across the grass | motion | yes | ✅ | ground state, steady 6 u/s (1 body length/s) 2.83-3.5, 4.67-5.33, 6.67-7.33 s; stride swing |
| 2 | Picking up worms, insects, seeds | effect | no | ✅ | worm drawn and lifted ("holds worm" 1.9-2.6 s, 3.9-4.6 s, 6.0-6.4 s, 7.7-8.4 s), pecks follow each walk |
| 3 | Along the beach wrack, snapping kelp flies | scene | no | ❓ | beach scene not rendered; same method, food differs |
| 4 | Walking without hopping | motion | yes | ✅ | alt 0.0 u all through the ground phases (a hop gait in the junco peaks 0.35-0.76 u) |
| 5 | A sparrow of similar size hops | contrast | no | — | other bird; the junco/sparrow units in this batch do hop |
Verdict: matches
Tags: -
Fix: none
Shares fix with: -
Sheets: RedwingedBlackbird-yard-forage.png

## Red-winged Blackbird · Roll across the field · `Bird.rollAcross` via `Icteridae.rollFeed` (rollFeed)
Cue: A feeding flock walks across the grass picking up insects, worms and seeds (or along the beach wrack), and birds at the back keep flying over the rest to land in front, so the flock rolls along the ground.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flock walks across the grass picking things up | motion | no | ✅ | first bird on the ground 2.1-21.9 s, 8 pecks (2.1-13.6 s), 8 takes |
| 2 | Birds at the back keep flying over the rest to land in front | motion | yes | 🟡 | trace: g>a at 6.7 s and 12.57 s, each a 1.0 s hop forward of 18-22 u (x 47 -> 25 and 35 -> 13) landing at the front: leapfrog happens twice in 22 s. But peak altitude is 1.0 u (0.17 body length), so it skims through the line rather than over it; frames 7.0-8.4 s show overlap |
| 3 | So the flock rolls along the ground | sequence | yes | ✅ | flock path in the sheet moves right to left 47 -> 12 u over 14 s |
Verdict: gaps (1)
Tags: arc-path, flock-formation
Fix: Where: `Bird.rollAcross` Bird.ts:502, the `flyTo({ x, y: 0 })` hop at the end of the loop. What: fly via a midpoint `y ≈ size*1.5` (use `flyOver` Bird.ts:937 with a higher arc, or a `FlyOpts.arc`). Blast radius: all `rollFeed` flocks (Starling too); wanted. Effort: S. Depends on: nothing.
Shares fix with: Starling rollFeed
Sheets: RedwingedBlackbird-yard-rollFeed.png, RedwingedBlackbird-yard-rollFeed-close.png

## Red-winged Blackbird · Gather and call before roosting · `Icteridae.chorus` → `Bird.chorusIn` (chorus)
Cue: Late in the day the flock collects in the treetops and fills them with constant noisy chatter and song before dropping into the roost for the night.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flock collects in the treetops | pose | yes | ❌ | first bird: perch -> air at 1.17 s -> ground at 1.73 s. Sheet 2.6-14.6 s: a row of birds on the ground along the fence, one in the shrub top. `chorusIn(['treetop','branch'])` falls back to `groundSpot` when `findPerch` finds nothing in the flock's box (Bird.ts:578-585); the scene has treetops (crossbill perches at x 37, 27 u) |
| 2 | Fills them with constant noisy chatter and song | rhythm/timing | no | 🟡 | each bird opens the bill 4 times, 0.5 s each, about every 3 s (4.2, 7.7, 10.2, 12.6 s) with an alternating call/song bubble; not constant |
| 3 | Dropping into the roost for the night | sequence | no | ❌ | the run ends with the birds where they gathered (14.6 s) |
Verdict: gaps (3)
Tags: flock-formation, scene-object, timing
Fix: Where: `Bird.chorusIn` Bird.ts:578; `findPerch` Bird.ts:1634 (`'any'` pick restricted to the flock box). What: let the chorus search perches of the given kinds anywhere within the scene (or widen the box for `chorus`), tree tops first; add a final `flyTo` to shrub/ground "roost" after 6-8 calls. Blast radius: every chorus user (House Sparrow chorus, other `chorus` keys): wanted. Effort: M. Depends on: nothing.
Shares fix with: House Sparrow chorus
Sheets: RedwingedBlackbird-yard-chorus.png, RedwingedBlackbird-yard-chorus-close.png

## Red-winged Blackbird · Song-spread · `Agelaius.epauletDisplay` (epauletDisplay)
Cue: Stands tall on a post, tail fanned, and spreads the shoulders to show the red epaulets as it sings. The epaulets are hidden when the bird is at rest, and sometimes only a yellow edge shows.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Stands tall on a post | pose | no | ✅ | pitch 0.6 (rest 0.3), neck 1.2, head 0.35 for 0.2-2.3 s; on the shrub top, not a post (`toPerch(['post','shrub'])`) |
| 2 | Tail fanned | pose | yes | ✅ | tailFan pulses 0.4 -> 1.0 (look is `tailShape 'fan'`); close sheet 1.0, 1.7 s |
| 3 | Spreads the shoulders to show the red epaulets | pose | yes | ⛔ | during the song the wing is `open` (0.2-2.3 s) and `drawBird` draws the open wing in plain `look.wing` black (drawBird.ts:397-398); the red `wingBar` is only drawn in the folded branch. Close sheet 0.4-2.2 s: the bird is entirely black |
| 4 | Sings | effect | no | ✅ | ♪ bubble, bill gape pulses 0.94 at 1.0 s and 1.0 at 1.7 s |
| 5 | The epaulets are hidden when the bird is at rest | contrast | yes | ⛔ | the folded wing draws the red bar (drawBird.ts:401-409): close sheet 0.0, 0.2 s and 2.4-2.5 s show red slashes on the resting bird, the opposite of the cue |
| 6 | Sometimes only a yellow edge shows | effect | no | ❌ | no yellow drawn anywhere |
Verdict: gaps (4) - the epaulet is shown at rest and hidden in the display.
Tags: wing-pose, plumage-detail (new), effect
Fix: Where: `drawBird` wing section drawBird.ts:345-410 (`if (open)` at :397, folded `wingBar` stripes :401-409); `Look` (`wingBar`, `underwing`); `Pose` Bird.ts:42-70. What: new `Look.epaulet?: string` and `epauletEdge?: string`, plus a numeric `Pose.epaulet` (0 hidden .. 1 shown). Draw a red patch (with a yellow lower edge when `epaulet` < 0.6) at the wing's shoulder, scaled by `pose.epaulet`, in both the open and the folded branch; the Red-winged look drops `wingBar` for `epaulet`. `epauletDisplay` :916 sets `epaulet: 1` with the open wing and resets it to 0 at the end (`poseTo` handles numeric pose keys). Blast radius: only species with `epaulet`; the female variant already clears `wingBar`. Drawing: not drawable today (renderer cannot colour the open wing separately). Effort: M. Depends on: nothing.
Shares fix with: any shoulder or wing-patch display (Cowbird bow does not need it); `wingBar` on the open wing also fixes other open-wing displays that lose their bar (check `wingBar` users, 58 look entries)
Sheets: RedwingedBlackbird-yard-epauletDisplay.png, RedwingedBlackbird-yard-epauletDisplay-close.png

## Brown-headed Cowbird · Bow-spread display · `Molothrus.bowDisplay` (bowDisplay)
Cue: The male puffs up, spreads wings and tail, and bows head down while giving a bubbling song. The bow and the glugging notes are distinctive; a Red-winged Blackbird stands tall and shows red.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Puffs up | pose | no | ❌ | no puff field in `Pose`; body outline unchanged (close sheet 1.0 vs 1.6 s) |
| 2 | Spreads wings | pose | yes | ✅ | wings open, flap 0.6 from 1.3 s; close sheet 1.4-2.0 s: black wing raised above the back |
| 3 | Spreads tail | pose | yes | ✅ | tailFan 1.0 from 1.3 s (0.97 at 1.3 s); the fan stands up at the rear in 1.4-2.0 s |
| 4 | Bows head down | pose | yes | ✅ | 1.3-2.1 s: pitch -0.45, neck 0.2, head -0.8, bill open 1.0; held 0.8 s |
| 5 | Bubbling song | effect | no | — | sound; ♪ "glug-glug-gleee" bubble shown |
| 6 | A Red-winged Blackbird stands tall and shows red | contrast | no | 🟡 | cowbird side clear (bow vs RWBL pitch +0.6); but the RWBL unit shows no red during its display (see epauletDisplay) |
Verdict: gaps (1) - puff.
Tags: stance, wing-pose
Fix: Where: `Pose` Bird.ts:42; `drawBird` body (drawBird.ts ~300-345). What: numeric `puff` (0..1) scaling body half-depth and head by up to +18% (and neck width), set to 1 in `bowDisplay` :1030 with the bow, 0 at the end. Blast radius: only callers that set it (new). Wanted for any fluff-up display (cowbird, grouse, pigeon). Effort: M. Depends on: nothing.
Shares fix with: other displays that "puff up" in other batches
Sheets: BrownheadedCowbird-yard-bowDisplay.png, BrownheadedCowbird-yard-bowDisplay-close.png

## House Sparrow · Dust-bathe · `Passeridae.dustBath` (dustBath)
Cue: Squats on bare ground, flutters the wings and shuffles in a cloud of dust. It does this in groups, and the shallow dents it makes remain.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Squats on bare ground | pose | yes | 🟡 | crouch 0.8 from 1.0 to 1.9 s; the ground is lawn grass, not bare |
| 2 | Flutters the wings | motion | yes | 🟡 | flap alternates +-0.4-0.7 each 0.1 s (1.1-1.9 s) but the open wing is drawn short and half hidden by the body (close sheet 1.2-1.8 s: a small flick) |
| 3 | Shuffles in the dust | motion | yes | ❌ | x constant 50.5 for 1.0-2.1 s; the code sets `roll ±0.3`, which `drawBird` renders as `scale(1, cos(roll))`, a 4% squash (drawBird.ts:326): invisible |
| 4 | In a cloud of dust | effect | yes | 🟡 | 8 `dust` bursts of 3 particles at 0.3 u (1.1-1.9 s): tan clumps around the bird in 1.4-2.4 s, small and chunky, not a cloud |
| 5 | Does this in groups | contrast | no | ❌ | one bird (feeds alone rule) |
| 6 | The shallow dents it makes remain | effect | no | ❌ | nothing remains on the ground after 2.7 s |
Verdict: gaps (5)
Tags: stance, effect, wing-pose, scene-object, companion
Fix: Where: `Passeridae.dustBath` :1110-1126. What: replace the `roll` with real shuffling: alternate `pos.x ±0.25*size` and `rotation ±0.2` (about the feet) each 0.1 s with the flap; make the dust a bigger puff (`burst('dust', x, 0.5, 6)`) over the bout. Dents: a persistent ground decal drawn where the bath was (see Rules questions). Blast radius: `dustBath` is Passeridae-only. Effort: S for shuffle/dust, L for dents. Depends on: dents need a scene object.
Shares fix with: -
Sheets: HouseSparrow-yard-dustBath.png, HouseSparrow-yard-dustBath-close.png

## House Sparrow · Feed as a flock · `Bird.feedTogether` → forage (feedTogether)
Cue: The flock hops and pecks together for fallen seed, chirping constantly, and flies up into the nearest hedge all at once when startled.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Hops and pecks together for fallen seed | motion | yes | ✅ | first bird 1.4-5.1 s: hop cycles (p>g peaks 0.59, 0.64 u) and pecks of 3 at 1.85, 3.62, 5.15 s; flock 14 takes at one patch (x 40-44) |
| 2 | Chirping constantly | rhythm/timing | no | 🟡 | one call bubble per bird at the start (1.2 s) then silent for 7 s |
| 3 | Flies up into the nearest hedge all at once when startled | sequence | no | ❌ | nothing startles the flock; run ends at 8.2 s on the ground |
Verdict: gaps (2)
Tags: flock-sync, timing
Fix: Where: `Bird.feedTogether` Bird.ts:525. What: repeat `say(call)` every 2-4 s during the feed; the flush ending (see White-crowned flock). Blast radius: all flocks. Effort: S + M. Depends on: flock-ending fix.
Shares fix with: White-crowned, House Finch, Crossbill, Savannah flock feeds
Sheets: HouseSparrow-yard-feedTogether.png, HouseSparrow-yard-feedTogether-close.png

## House Sparrow · Chirp together in a hedge · `Passeridae.chorus` → `Bird.chorusIn` (chorus)
Cue: The flock gathers inside a dense shrub and chirps together for minutes at a time, a loud social chorus that is heard long before the birds are seen.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flock gathers inside a dense shrub | pose | yes | 🟡 | all 12 perch on the shrub (1.6-14.9 s) but drawn on top of and over its front face, not inside it |
| 2 | Chirps together | effect | yes | ✅ | bill gape 0.6 pulses 0.5 s long (3.6, 5.7, 8.5, 11.0 s for the first bird) with call bubbles across the flock |
| 3 | For minutes at a time | rhythm/timing | no | 🟡 | 15 s run, a gape every 2.5-3 s |
| 4 | Loud, heard before the birds are seen | effect | no | — | sound |
Verdict: gaps (2)
Tags: flock-formation, timing
Fix: Where: `Bird.chorusIn` Bird.ts:578-596 (loop count 4); `drawBird` layering. What: more bursts (8-12) with shorter gaps for `chorus`; drawing birds behind the front foliage layer needs draw-order support (L). Blast radius: all chorus users; the number of bursts is wanted everywhere. Effort: S (count), L (inside the shrub). Depends on: nothing.
Shares fix with: Red-winged Blackbird chorus
Sheets: HouseSparrow-yard-chorus.png, HouseSparrow-yard-chorus-close.png

## European Starling · Probe by gaping · `Sturnidae.gapeProbe` (forage)
Cue: Walks briskly, pushes the closed bill into the turf (or the beach wrack, after kelp flies), then opens it to widen the hole and look in. A robin pulls worms with a stab; a starling pries.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Walks briskly | motion | no | ✅ | 7 u/s (1.2 body lengths/s) at 3.0-3.5 s (the Icterid walk is 6) |
| 2 | Pushes the closed bill into the turf | pose | yes | 🟡 | 1.87-2.27 s: pitch -0.35, head -0.9, bill tip held at y 0.53 u, bill closed; the tip is above the ground line, no insertion drawn, no peck() call (pecks []) |
| 3 | Then opens it to widen the hole | motion | yes | ✅ | beakOpen 0 -> 1 over 0.2 s (2.27-2.47 s), held to 2.73 s; burst 2.3-2.7 s shows the gape |
| 4 | And look in | pose | yes | 🟡 | no hole drawn and the head does not tilt to look; the worm shows beside the bill from 1.9 s, before the bill opens |
| 5 | A robin pulls worms with a stab; a starling pries | contrast | no | — | other bird |
Verdict: gaps (2)
Tags: prey-handling, head-motion, bill-pose
Fix: Where: `Sturnidae.pry` :150 (private). What: dip the bill below the ground (`reachDown` depth, bill tip y -0.3) while it is closed, draw a small hole decal at the site, then gape; show the worm only on the gape. Blast radius: `pry` is Sturnidae-only (also used by rollFeed). Drawing: a dark hole/turf cut at ground level is a new scene effect (S-M). Effort: M. Depends on: nothing.
Shares fix with: Starling rollFeed
Sheets: EuropeanStarling-yard-forage.png, EuropeanStarling-yard-forage-close-burst.png

## European Starling · Roll across the field · `Bird.rollAcross` via `Sturnidae.rollFeed` (rollFeed)
Cue: The flock probes its way across the grass for worms and grubs (or along the beach wrack), packed close and moving in one direction. Birds left at the back keep flying over the others to land at the front, so the whole flock rolls across the field.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Probes its way across the grass | motion | no | ✅ | pry poses repeat; 3 takes, flock in head-down pose 4.5-16.6 s |
| 2 | Packed close | pose | no | ✅ | sheet 5.8-16.6 s: 15 birds in about 10 u |
| 3 | Moving in one direction | motion | yes | 🟡 | first bird x 27 -> 21 (3.3-10.7 s), then +7 u back to 28 at 11.3-12.7 s (a step "back the way it came" from `moveOnGround`'s crowd rule); net flock displacement about 6 u in 17 s |
| 4 | Birds at the back keep flying over the others to land at the front | motion | yes | ❌ | no flyover after landing at 3.07 s: first bird has only p>a (1.43 s) and a>g (3.07 s) events, and no frame between 4.5 and 17.8 s shows a bird flying over the flock. Compare Red-winged Blackbird, same helper, two leaps in 22 s |
| 5 | So the whole flock rolls | sequence | yes | ❌ | the flock stays around x 20-30 for 14 s |
Verdict: gaps (3)
Tags: flock-formation, arc-path, ground-gait
Fix: Where: `Bird.rollAcross` Bird.ts:502-523: its test `this.pos.x*dir <= min(down) + f.gap` and the 8-iteration loop with the early `break` at `down.length===0`/land edge; `Sturnidae.pry` is a ~0.8 s step so 8 steps finish within the pry time. What: investigate why the leapfrog never triggers for this flock (heading, `f.gap`, `lo/hi` break at the left tree x 20); make the step advance at least `f.gap` each iteration. Blast radius: `rollAcross` users (RWBL works). Effort: M. Depends on: nothing.
Shares fix with: Red-winged Blackbird rollFeed
Sheets: EuropeanStarling-yard-rollFeed.png, EuropeanStarling-yard-rollFeed-close.png

## European Starling · Wheel before roosting · `Sturnidae.murmurate` (murmurate)
Cue: Toward dusk the flock flies in a tight, shifting cloud, every bird matching the turns of its nearest neighbors, so the whole cloud twists and swells as one. Then it pours down into a roost tree.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flies in a tight cloud | flock-formation | yes | ✅ | sheet 0.8-5.8 s: 15 birds within 10-25 u at altitude 17-23 u (3-4 body lengths) |
| 2 | Cloud shifts, twists and swells | flock-formation | yes | 🟡 | cloud compresses (1.0-3.6 s) and stretches into a line about 25 u wide (4.0-5.8 s) as `flyAsOne` squeezes; the whole cloud follows one looped path (blue line), speed 19.8 u/s steady |
| 3 | Every bird matches its neighbours' turns | flock-sync | yes | ✅ | all birds share the same loop phase (`flyAsOne` Bird.ts:476); coherent in the frames |
| 4 | Then pours down into a roost tree | sequence | no | 🟡 | dive at 6.0-6.3 s (pitch -0.46, 32 u/s); the birds land scattered on the tree, fence and ground (7.2-9.9 s), not into one tree |
Verdict: gaps (2)
Tags: flock-formation, takeoff-landing
Fix: Where: `Sturnidae.murmurate` :1248 (`findPerch(undefined,'far')` after the loops). What: roost target = `findPerch(['treetop','branch'])` with `groundSpot` only as fallback, birds drop in 0.3 s stagger. Blast radius: only this method. Effort: S. Depends on: nothing.
Shares fix with: Red-winged Blackbird chorus (perch choice)
Sheets: EuropeanStarling-yard-murmurate.png, EuropeanStarling-yard-murmurate-close.png

## Rules questions
1. **White-crowned flock: scratch vs hop-and-peck.** The flock cue says "scratching for fallen seed"; the single-bird cue says the species does it "with little leaf-kicking". The animation matches the single-bird cue. Descriptions are hands-off, so which is right? Units: White-crowned feedTogether.
2. **Flock departure endings.** Four flock cues end with a startle or move-on (White-crowned "dash back into cover", House Sparrow "flies up into the nearest hedge", House Finch "one flies and the rest follow", Crossbill "move on to the next tree"). Implementing needs either an invented alarm (no visible source) or a bird that leaves first. Is a spontaneous leave-and-follow acceptable with no alarm drawn? Units: White-crowned, House Sparrow, House Finch, Crossbill feedTogether.
3. **A walker for the Savannah flush.** "Flushing ahead of a walker" needs a person or dog drawn in the scene. Allowed, or leave the flush self-timed? Unit: Savannah feedTogether.
4. **Dust bath in groups and dents.** "In groups" needs companions (rule: a bird feeds alone unless it cannot happen without others; dust-bathing can be done alone); "dents remain" needs a persistent ground decal. Units: House Sparrow dustBath.
5. **Inside the hedge.** House Sparrow chorus "inside a dense shrub" needs birds drawn behind a foliage layer (hiding part of them). OK, or keep them on top? Unit: House Sparrow chorus.
6. **More cones.** A crossbill flock of 15 has about 6 cones within reach; the rest stand on the ground. More cones on the conifer (scene object) or fewer birds? Units: Crossbill feedTogether.
7. **Crossed bill.** Drawing crossed tips changes the bird sprite; is it wanted given "descriptions are about the real bird"? Unit: Crossbill pryCones.
8. **Yellow edge of the epaulet.** "Sometimes only a yellow edge shows" is optional in the cue. Draw it as a variant (random per run) or not at all? Unit: epauletDisplay.
9. **Beach scenes.** Icteridae walkForage/rollFeed and Starling gape claims about beach wrack were not graded here.

## Mechanisms
- **Tail edge / plumage patch drawing** (`Look.tailEdge`, `Look.epaulet` + `Pose.epaulet`): the renderer draws one colour per feature; white outer tail feathers and the red shoulder are ID marks. Also wanted for towhee/kingbird tails, wingbars on open wings (`wingBar` is skipped when the wing is open, drawBird.ts:397).
- **Flock ending** (leave-and-follow, startle): one change in `Bird.feedTogether` Bird.ts:525 with `flyTogether` Bird.ts:632, serves four units here and likely most flock feeds in other batches.
- **`flutter()` helper** for wing flicks while perched or hanging (siskin, dust bath, cowbird, hummingbird-style balance).
- **`puff` pose** for fluffed-up displays.
- **Chorus perch search** (`chorusIn` falls to the ground when no perch is in the flock's box): affects every chorus behavior.
- **Husk / hull / scale particles from `billTip()`** instead of a fixed `chip` burst: House Finch, Grosbeak, Crossbill.
- **`hang: true` in `reachFor`** for the crossbill (option exists, not used).
- **Hop count / run gait pose in `moveOnGround`** (Bird.ts:1288): short targets give one hop; the 'run' gait is drawn as a walk.
- **Rolling flock leapfrog height and trigger** (`rollAcross`): low skim for blackbirds, never triggers for the starling flock.
- **Tooling:** flock sheets cannot be zoomed (`--close` does not frame a flock) and the trace follows one bird; per-bird states for the whole flock would let flock claims be graded properly.
