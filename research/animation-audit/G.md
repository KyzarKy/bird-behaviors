# Ledger, batch G (forest-edge songbirds, 24 units)

Sheets: `notes/anim-audit/sheets/G/` (plain `--all`, seed 1, scene `yard`; every unit has only the yard scene) and the same
names with `-close` (`--close`). Flock units (Bushtit trickle/huddle, Waxwing feedTogether/lineUp, Kinglet feedTogether) are framed
on the whole flock, so their `-close` sheet is the plain frame again; for those I cropped and enlarged single frames in the scratchpad
(not saved in the project) and read the trace of the first bird. Times quoted are from the plain sheet unless "close" is said.
Sizes (stage units, body lengths): Bewick's 5.06, Chickadee about 4.6, Creeper 5.01, Bushtit 4.59, Waxwing 5.42, Golden-crowned 4.65,
Hermit 5.42, Hutton's about 5, Pacific Wren 4.76, Varied Thrush 6.05, Warbling Vireo 5.06. Stage top is 51 units.
Trace column order I used: `alt`, `pitch`, `neck`, `head`, `crouch`, `tailAngle`, `tailFan`, `beakOpen`.
Code is all in `src/birds/taxonomy/forestbirds.ts` (written "FB:line") unless named; renderer is `src/render/drawBird.ts` ("DB:line");
`Pose` is `src/birds/core/Bird.ts:38`, `Bird.frame` is `Bird.ts:1724`.

## Bewick's Wren · Creep through the litter · `Troglodytidae.creep` (forage)
Cue: Body low and tail up, it threads between roots and fallen logs in short hops, poking into every crevice for spiders and beetles. It looks more like a mouse than a bird.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Body low | pose | yes | ✅ | close sheet 2.0-9.4 s: body level, legs short; trace pitch 0.05-0.2 (rest 0.2), crouch 0.25-0.35 at every stop |
| 2 | Tail up | pose | yes | ✅ | tailAngle 0.5 rad (29 deg) the whole run; fanned tail cocked above the back in every close frame |
| 3 | Threads between roots and fallen logs | scene/motion | no | 🟡 | path 62.8 -> 68.4 runs along the litter strip past a fence; the yard has no roots or logs (World.ts yard perches: posts, rails, branches), so nothing is threaded |
| 4 | In short hops | motion | yes | ✅ | trace 3.07-3.17 s: one 0.1 s hop of 2.1 u (0.42 body length), peak alt 0.5 u; five hops in 10 s |
| 5 | Poking into every crevice | motion | yes | ✅ | 5 takes (1.95, 3.67, 5.33, 7.23, 8.85 s), each a 2-stab peck, pitch -0.27, neck -0.37, head -0.84; close frames 2.0 s, 4.0 s show bill in the litter |
| 6 | For spiders and beetles | no-look | no | — | beetle drawn at 1.6 s; what it eats is not a look |
| 7 | More like a mouse than a bird | contrast | no | 🟡 | low level body with tail up reads right, but each stop is a hop then 0.8 s still, then two stabs; no scurry. Gestalt claim, judged loosely |
Verdict: gaps (2), both minor: no roots/logs to thread, and the pace is hop-and-stand rather than a scurry.
Tags: scene-object, ground-gait
Fix: (a) Where: yard `HABITATS.yard` (`src/birds/core/World.ts:311`) perches/props; What: a root tangle or log prop along the litter box (x 60-73) that `creep` weaves behind/over; Blast radius: Hermit Thrush hopFreeze, Varied Thrush leafToss, Dark-eyed Junco-type litter foragers all use the same strip (wanted, it is the litter); Drawing: new scene object, `src/render/drawWorld.ts`; Effort L. (b) pace: in `Troglodytidae.creep` (FB:318) shorten `peck` pause and chain 2 hops per stop (`moveOnGround(x, 1.5)` twice); Effort S.
Shares fix with: Pacific Wren bob ("on a stump or root"), Hermit Thrush hopFreeze (hop count)
Sheets: BewicksWren-yard-forage.png, BewicksWren-yard-forage-close.png, traces beside each

## Bewick's Wren · Sing · `Troglodytidae.sing` (sing)
Cue: A burst of song far bigger than the bird: it sings from a low perch, head back, tail up and quivering. Count the length of one song; it is a good way to tell the wrens apart.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A burst of song far bigger than the bird | no-look | no | — | loudness has no look; bill trills (beakOpen 1 <-> 0.2, 7 per burst) are drawn |
| 2 | Sings from a low perch | scale/height | no | ✅ | perch alt 9.2 u = 1.8 body lengths (shrub top), whole run |
| 3 | Head back | pose | yes | ✅ | trace 0.2-3.0 s: pitch 0.5 (rest 0.2), neck 1.2, head 0.5; close frames 0.4-2.8 s: head tipped back, bill up |
| 4 | Tail up | pose | yes | ✅ | tailAngle 0.9 (rest 0.5) held 0.2-3.0 s |
| 5 | Tail quivering | motion | yes | 🟡 | tailAngle goes 0.9 -> 0.95 -> 0.95 in two 0.05 s steps only at the end of each burst (trace 1.6-1.8 s); steady through the trills. One jerk per burst, not a quiver |
| 6 | The length of one song tells wrens apart | rhythm/timing | yes | ✅ | Bewick's `songBursts = 2` (FB:443): bill works 0.4-2.8 s in a 3.2 s run; Pacific Wren sets 7 (FB:384). Length of song is carried by the burst count |
Verdict: gaps (1): the quiver.
Tags: tail-fan
Fix: Where: `Troglodytidae.sing` (FB:329-340) and `trill(bird, poseTo, n)` (FB:11, signature `(bird, poseTo, n: number): Script`). What: add an optional `onBeat?: (i:number)=>void` to `trill` and set `bird.pose.tailAngle = cock + 0.45 + (i%2 ? 0.12 : -0.12)` each beat (0.07+0.09 s) so the tail trembles about 6 Hz through the song; drop the two end steps. Blast radius: `trill` is also called by `WarblingVireo.singWhileGleaning` (FB:1215, no hook = unchanged); `Passeriformes.sing` has its own copy (not touched). Drawing: none, `tailAngle` is drawn (DB:262). Effort S. Depends on: none.
Shares fix with: Pacific Wren sing (same method), any tail-bobbing singer
Sheets: BewicksWren-yard-sing.png, BewicksWren-yard-sing-close.png, traces beside each

## Bewick's Wren · Flick the tail sideways · `Thryomanes.tailFlick` (tailFlick)
Cue: The long tail is swung from side to side and fanned, flashing white corners. A Pacific Wren holds its short tail straight up and bobs the whole body instead.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Long tail swung from side to side | motion | yes | ❌ | trace 0.5-2.5 s: only `tailAngle` moves (0.4 -> 0.55/0.6/0.75 -> 0.4), an up-down tilt, six times; `drawTail` (DB:262) has no lateral axis and `Pose` has no sway field; close sheet frames are the same silhouette |
| 2 | And fanned | pose | yes | 🟡 | `tailFan` 0 -> 1 -> 0 over 0.15 s (trace 0.6-0.7 s, 1.2 s, 1.7 s, 2.1 s). The Bewick's tail is already drawn as a fan (`tailShape: 'fan'` forces spread 0.6, DB:264), so the flick only widens it from 1.0b to 1.45b for 0.15 s; no 0.2 s sheet frame shows it |
| 3 | Flashing white corners | effect | yes | ❌ | the tail is one colour (#5a4632) in every frame; `Look` has no tail-corner colour, `drawTail` fills one shape |
| 4 | A Pacific Wren holds its short tail up and bobs instead | contrast | no | — | statement about another bird; Pacific Wren's own units are `bob` and `sing` |
Verdict: gaps (3), the two ID ones are the swing and the white corners.
Tags: tail-fan, effect
Fix: Where: `Pose` (Bird.ts:38) + `drawTail(ctx, k, a, b, angle, fan)` (DB:262) + `Thryomanes.tailFlick` (FB:417) + `Look` (`traits.ts:131` area). What: (1) new `Pose.tailSway` (-1..1); in a side view show it as foreshortening, `w1 *= cos(sway*0.9)` plus a small `ctx.rotate` offset so the tail visibly narrows and widens twice per flick; call `poseTo({tailSway: ±1})` alternately instead of `tailAngle +0.25`. (2) new optional `Look.tailCorners?: string` (white) drawn as two small triangles at the outer tip of the tail when `fan` > 0.3, so the corners appear only in the flick (Bewick's: '#f4f1ea'). (3) lower the fan floor: set `tailShape` back to 'rounded' and let the flick supply the spread. Blast radius: `drawTail` is called for every bird, but new fields default to 0/undefined so no one else changes; `tailFan` users (galliformes.ts:90-100 turkey, raptors.ts:165, passageland.ts:242-253, apodiformes.ts:196) unaffected. Drawing: new (sway foreshortening, corner patches). Effort M for sway, M for corners. Depends on: none.
Shares fix with: other tail-flashers (Dark-eyed Junco tail flash, `passageland.ts:242-253`; towhees; mockingbird wing-flash is separate)
Sheets: BewicksWren-yard-tailFlick.png, BewicksWren-yard-tailFlick-close.png, traces beside each

## Black-capped Chickadee · Whistle fee-bee · `Poecile atricapillus.feeBee` (feeBee)
Cue: Head up, bill open, two pure whistled notes with the second a step lower. A Chestnut-backed Chickadee never does this; it only buzzes and chips.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Head up | pose | yes | ✅ | trace 1.87-5.1 s: pitch 0.4 (rest 0.15), neck 1.2, head 0.35-0.6; close frame 2.0 s: bill about 50 deg up |
| 2 | Bill open | pose | yes | ✅ | beakOpen 0.7 at 2.0-2.93 s, 4.13-4.67 s, again 6 s; closed in between (close frames 2.4, 3.4 s) |
| 3 | Two whistled notes | sequence | yes | 🟡 | each phrase is one open-bill hold of 0.9 s with a head step in the middle (trace 2.53 s); the bill never closes between the two notes, so they are not two separate sounds. Three phrases, 0.9 s shut between |
| 4 | Second note a step lower | pose | yes | ✅ | head 0.6 -> 0.35 at 2.53 s (0.25 rad, 14 deg); close frames 2.2 vs 2.8 s show the head dip |
| 5 | A Chestnut-backed Chickadee never does this | contrast | no | — | statement about another bird |
Verdict: gaps (1), minor: the two notes run together.
Tags: bill-pose, head-motion
Fix: Where: `feeBee` (FB:58-66). What: a 0.05 s `poseTo({beakOpen: 0.1})` between the high and low note (after the first `wait(0.45)`), then reopen to 0.7. Blast radius: this species only. Drawing: none. Effort S.
Shares fix with: Varied Thrush longWhistle (per-note pitch), Swainson's spiralSong; see Mechanisms (note helper)
Sheets: BlackcappedChickadee-yard-feeBee.png, BlackcappedChickadee-yard-feeBee-close.png, traces beside each

## Brown Creeper · Spiral up the trunk · `Certhiidae.spiralUp` (forage)
Cue: Starts at the foot of a tree and works up in short hitches, picking tiny insects and spiders from the bark, swinging round to the other side now and then. At the top it lets go and flutters down to the base of the next tree. A nuthatch goes down head first; a creeper never does.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Starts at the foot of a tree | sequence | no | ✅ | 0.0 s: clinging at alt 5 (`spawn` puts it at `climb[0]+3`, FB:212); same on the second tree, 12.33 s alt 4.25 |
| 2 | Works up in short hitches | motion/rhythm | yes | ✅ | trace 0.33-7.0 s: rises of 1.75 u (0.35 body length) in 0.1 s, held 0.12 s, a peck every third hitch; alt 5 -> 28.8, never decreases |
| 3 | Picking tiny insects and spiders from the bark | motion | no | ✅ | 5 pecks on the trunk (1.02, 2.5, 4.0, 5.45, 6.88 s; head -0.52, neck -0.22), insect drawn at 1.2 s, 2.6 s; red X on the bark |
| 4 | Swinging round to the other side now and then | motion | no | 🟡 | trace 2.0 -> 2.33 s: x 32.95 -> 31.05 in one frame and facing flips; again at 5.0 s. Every fifth hitch, but it is a snap across the trunk, not a swing round |
| 5 | At the top lets go and flutters down | motion | yes | ✅ | 7.67 s state air from peak alt 28.8; flapping descent 28.8 -> 3.3 u over 4.5 s (8.0-12.0 s) |
| 6 | To the base of the next tree | sequence | no | ✅ | lands on the next trunk at x 84.8, alt 4.25 (12.33 s) and starts climbing |
| 7 | A nuthatch goes down head first; a creeper never does | contrast | yes | ✅ | rotation +-1.57 (head up) for the whole climb; alt monotone up while clinging |
Verdict: gaps (1), minor: the side swap is a teleport.
Tags: climb
Fix: Where: `spiralUp` (FB:236-241). What: replace the instant `pos.x = trunk.x + side*width/2` with a 0.15 s tween of `pos.x` plus `crouch` 0.3 so the bird slides round. Blast radius: `Certhiidae` only (`cling` itself, Bird.ts:1610, is shared with woodpeckers and nuthatches; not touched). Drawing: none (a tween is enough on a 3.8-wide trunk). Effort S.
Sheets: BrownCreeper-yard-forage.png, BrownCreeper-yard-forage-close.png, traces beside each

## Bushtit · Stream through the bushes · `Aegithalidae.streamFlock` (forage)
Cue: Hangs upside down at the twig tips picking off aphids and tiny caterpillars, then moves on to the next bush within seconds, calling the whole way. Flocks travel this way, one bird after another in a string.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Hangs upside down at the twig tips | pose | yes | ✅ | trace 3.8-4.8 s and 7.0-8.0 s: rotation +-3.14 at (96, 20.3) and (76, 22.0), the ends of branches; close sheet 4.2 s and 7.6 s: belly up, feet on the twig above the bird |
| 2 | Picking off aphids and tiny caterpillars | motion | no | ✅ | head -0.6 to -0.8, neck 0.2 while inverted; takes at 4.4 s, 7.6 s, 11.4 s, caterpillar drawn in bill (close 4.2 s) |
| 3 | Moves on to the next bush within seconds | timing | no | ✅ | stops of 1.6 s (3.6-5.2) and 1.4 s (6.8-8.2), then 1.4-2.4 s flights to the next twig; third stop on the berry shrub at 10.8 s |
| 4 | Calling the whole way | no-look | no | — | sound |
| 5 | Flocks travel this way, one bird after another in a string | formation | no | ❌ | this unit is solo (`flock: false`), one bird; the string is the `trickle` unit below. By the flock rule the flock waits for the flock toggle, so this is expected |
Verdict: gaps (1), by design (see Rules questions 3).
Tags: flock-formation
Fix: none for the solo unit; the string is graded under trickle.
Sheets: Bushtit-yard-forage.png, Bushtit-yard-forage-close.png, traces beside each

## Bushtit · Cross a gap in a string · `Aegithalidae.trickle` (trickle)
Cue: The flock flies out in a straggling single file to the next tree or shrub, calling constantly.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The flock flies out | motion | no | ✅ | 0.6-6.0 s: all 18 birds leave the shrub area for the tree at x 80-98 |
| 2 | In a straggling single file | formation | yes | 🟡 | frames 3.0-4.6 s: birds strung along one diagonal, 0.3 s apart (`wait(rank*0.3)`, FB:132). But the spacing is even, not straggling, and from 5.0 s every bird takes its own seat so the file ends as a clump at the tree |
| 3 | To the next tree or shrub | scale | no | ✅ | from the shrub (x 51) to the broadleaf tree (x 80-98), 45 u |
| 4 | Calling constantly | no-look | no | — | sound |
Verdict: gaps (1), minor.
Tags: flock-formation, timing
Fix: Where: `Aegithalidae.trickle` (FB:125). What: jitter the stagger (`rank*0.3 + rand(-0.15,0.25)`) so the string has gaps, and have `seat` spread them along a branch rather than a pile. Blast radius: Bushtit only. Effort S.
Sheets: Bushtit-yard-trickle.png (close sheet is identical framing), trace beside

## Bushtit · Huddle to roost · `Aegithalidae.huddle` (huddle)
Cue: On cold nights the flock gathers in a sheltered tree and the birds huddle close together in a tight mass, fluffed into gray balls to share warmth through the night.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The flock gathers in a sheltered tree | sequence | no | ✅ | 0.6-5.2 s all 18 fly into the leafy tree (x 80-98) |
| 2 | Huddle close together in a tight mass | formation | yes | 🟡 | spacing 0.35 body lengths, five to a branch (FB:139); crop of 14.4 s: two shoulder-to-shoulder rows along two branches, overlapping. A bar of birds rather than a mass |
| 3 | Fluffed into gray balls | pose | yes | ❌ | trace 4.0-15.3 s: crouch 0.8, neck -0.2, head -0.1. `crouch` only shortens the legs (`Bird.frame`, Bird.ts:1732) and the neck tucks; the body ellipse (DB:356) is unchanged, crop 14.4 s shows the same slim profile with the tail out |
| 4 | To share warmth through the night | no-look | no | — | purpose |
| 5 | On cold nights | no-look | no | — | not drawable here |
Verdict: gaps (2).
Tags: stance, flock-formation
Fix: Where: `Pose` (Bird.ts:38), `Bird.frame` (Bird.ts:1724: `a = L*0.27`, `b = a*(0.5+0.35*build)`), body draw DB:356-361, `Aegithalidae.huddle` (FB:140). What: new `Pose.fluff` (0..1): `a *= 1 + 0.3*fluff`, `b *= 1 + 0.55*fluff`, tail length *0.8, so a bushtit becomes a ball; huddle sets `fluff: 0.9` with the crouch. Blast radius: `frame` feeds bill position for every bird, but `fluff` defaults to 0. Same helper is wanted by `Bird.raftTogether` (Bird.ts:608) and `roostTogether` (Bird.ts:626) hunched poses (optional). Tighter mass: spacing 0.35 -> 0.2 and two rows sharing one branch. Drawing: new (body scaling). Effort M. Depends on: none.
Shares fix with: Bird.roostTogether / raftTogether, any "fluffed against the cold" cue (chickadee, kinglet winter roost)
Sheets: Bushtit-yard-huddle.png (close sheet identical framing), trace beside

## Cedar Waxwing · Pass a berry · `Bombycillidae.berryPass` (forage)
Cue: A bird picks a berry and, instead of eating it, sidles along the branch and hands it to a neighbor, who may hand it on. Berries are swallowed whole with a toss of the head.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A bird picks a berry | motion | yes | ✅ | peck at 0.4 s (x 48.08), red X on a berry, berry carried 0.6-2.3 s (close sheet) |
| 2 | Instead of eating it, sidles along the branch | motion | yes | 🟡 | trace 1.07-1.5 s: x 48.08 -> 48.88 (0.8 u = 0.15 body length) in 0.45 s with 0.25 u bobs; close frames 1.0-1.4 s: it barely moves |
| 3 | Hands it to a neighbor | sequence | yes | ✅ | close 1.6-2.3 s: both lean bill to bill, carry passes to the neighbor at 2.3 s (`mate.pose.carry`, FB:992). The neighbor is needed for the behavior (allowed) |
| 4 | Who may hand it on | sequence | no | ❌ | the neighbor always swallows it (FB:998-1000); it never passes it to a third. The cue says "may", so optional |
| 5 | Berries swallowed whole with a toss of the head | motion | yes | ✅ | neighbor 2.6-2.9 s head 0.8, neck +0.3, bill open; own berry at 3.3-3.5 s head 0.8, neck 1.3, beakOpen 1 |
Verdict: gaps (2), both minor.
Tags: ground-gait, prey-handling, companion
Fix: (a) Where: `berryPass` `SIDLE = 0.8` (FB:962). What: 0.8 -> about 0.4 body length (2.2 u), with `lo/hi` (FB:964, 45.5-55.5) kept so both stay in the shrub. Effort S. (b) hand-on: a second `tween` where the mate turns to a third bird would need another companion: Effort L, not recommended. Blast radius: Bombycillidae only.
Shares fix with: Perch hop helper (Hutton's slow hop), see Mechanisms
Sheets: CedarWaxwing-yard-forage.png, CedarWaxwing-yard-forage-close.png, traces beside each

## Cedar Waxwing · Flycatch from a treetop · `Bombycillidae.flycatch` (flycatch)
Cue: Sits on an exposed treetop, darts out after an insect, and returns to the same lookout. It sallies like a flycatcher but is stockier and keeps a crest.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sits on an exposed treetop | pose | no | ✅ | perch (37, 27.3), 5 body lengths up on the bare pole, 1.33-2.67 s |
| 2 | Darts out after an insect | motion | yes | ✅ | 2.83-3.5 s: pitch -0.84, about 28 u/s to the swarm at (44, 12.7), red X at 3.5 s; 3 sallies |
| 3 | Returns to the same lookout | sequence | yes | ✅ | lands at (37, 27.3) at 4.83 s, 8.33 s, 12.2 s, same x every time |
| 4 | Sallies like a flycatcher | contrast | no | ✅ | look, dart, snap, return, repeated three times with 1.5-2 s of watching between |
| 5 | Stockier, keeps a crest | contrast | no | ✅ | pointed crest visible in every close frame 1.4-12 s; stockiness is `look.build 0.65` (FB:909) |
Verdict: matches.
Sheets: CedarWaxwing-yard-flycatch.png, CedarWaxwing-yard-flycatch-close.png, traces beside each

## Cedar Waxwing · Strip a fruiting tree together · `Bird.feedTogether` -> `Bombycillidae.feedInFlock` (feedTogether)
Cue: The flock drops into a fruiting tree or shrub all at once and works it over, swallowing berries whole, then lifts off together.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Drops into a fruiting tree or shrub all at once | motion | yes | 🟡 | 0.0-2.0 s: staggered arrival (`stagger*1.5`), most on the shrub by 1.7 s. Two of the 15 stay on the ground at the fence (crop 4.0 s) for the whole run |
| 2 | Works it over, swallowing berries whole | motion | yes | ✅ | 9 takes (red X on berries 2.0-7 s); lead bird reaches (pitch -0.34, trace 4.3-5.3 s, 7.0-8.0 s) and tosses its head (`swallowFruit`, Bird.ts:539) |
| 3 | Then lifts off together | sequence | yes | ❌ | the sheet ends at 8.2 s with the flock still in the shrub; `Bird.feedTogether` (Bird.ts:525) returns after `feedInFlock`, nothing in the behavior takes off |
Verdict: gaps (2).
Tags: flock-sync, takeoff-landing
Fix: Where: `Bombycillidae.feedInFlock` (FB:944, signature `protected override feedInFlock(): Script`). What: after `swallowFruit`, a shared-time departure: wait until the flock's last bird is done (read `this.flock`), then `flyTo({x: pos.x + dir*35, y: pos.y + 8}, {land: false})` for everyone with no stagger (that is the "together"). Blast radius: `Bird.feedTogether` is the default for all flocking families via `feedInFlock`; override only in Bombycillidae, so only waxwings change. Drawing: none. Effort M. Depends on: none. The ground birds: raise the berry cap or let `findPerch` seat them; skip, a rate issue (2 of 15).
Shares fix with: Kinglet feedTogether (also ends in place), any flock feed that should end with a lift-off
Sheets: CedarWaxwing-yard-feedTogether.png (close sheet identical framing), trace beside

## Cedar Waxwing · Sit shoulder to shoulder · `Bombycillidae.lineUp` (lineUp)
Cue: Between feeding bouts the flock perches close together in a row along a bare branch, sleek and upright, giving thin, high trills.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Perches close together in a row | formation | yes | ✅ | 5.0-13.9 s: 15 birds in rows of four on three tree branches, spacing 0.42 body lengths (FB:1026); crop of 5.6 s |
| 2 | Along a bare branch | scene | no | ✅ | the branches are bare sticks (leaf clumps sit at their ends) |
| 3 | Sleek and upright | pose | yes | ✅ | pitch 0.65 (rest 0.4), neck 1.05 held 3-13.9 s; crest up in the crop |
| 4 | Giving thin, high trills | no-look | no | — | sound; bill stays shut (beakOpen 0) |
| 5 | Between feeding bouts | no-look | no | — | context |
Verdict: matches.
Sheets: CedarWaxwing-yard-lineUp.png (close sheet identical framing), trace beside

## Golden-crowned Kinglet · Hover-glean at a twig tip · `Regulidae.hoverGlean` (forage)
Cue: Flutters in place at the very end of a branch, picking tiny insects and caterpillars from needles and buds it never lands on, then flits to the next. Chickadees hang from twigs; kinglets hover in front of them.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flutters in place at the very end of a branch | motion | yes | ✅ | trace 0.8-2.8 s: x 73.6-74.1, alt 20.0-20.9 (+-0.45 u), wings beating (flap -1..1), pitch 0.8; frame 1.6 s beside the leaf cluster at the branch tip |
| 2 | Picking tiny insects and caterpillars | motion | no | ✅ | bill to the leaf, take at 3.2-3.6 s ("holds caterpillar"), 3 takes in the run. (The tree has broad leaves, not needles) |
| 3 | Never lands on them | pose | yes | ✅ | state air for 0.4-19.3 s except the end; lands only after the three visits to flick its wings |
| 4 | Then flits to the next | motion | no | 🟡 | 3.8-7.2 s: a 3.4 s flight of 25 u at 8-14 u/s to a berry shrub, then a 4 s flight back; `findPerch(undefined,'any')` (FB:507) picks far twigs. A cross-scene flight, not a flit |
| 5 | Chickadees hang; kinglets hover in front | contrast | yes | ✅ | hovers upright (pitch 0.8) one body length off the leaf, never hangs (rotation 0 throughout) |
Verdict: gaps (1), minor.
Tags: flight-style
Fix: Where: `hoverGlean` FB:507. What: choose the next twig `'near'` when solo (`this.flock?.on ? 'any' : 'near'`), keeping 'any' in a flock where it spreads birds. Blast radius: Regulidae only. Effort S.
Shares fix with: Ruby-crowned Kinglet (same method)
Sheets: GoldencrownedKinglet-yard-forage.png, GoldencrownedKinglet-yard-forage-close.png, traces beside each

## Golden-crowned Kinglet · Flick the wings · `Regulidae.flickWings` (flickWings)
Cue: Both wings snap open and shut about every second, even when the bird is otherwise still. Hutton’s Vireo, which looks similar, does not do this.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Both wings snap open and shut | motion | yes | ✅ | trace 0.03-0.13 s: wings open, flap -0.3 -> -0.8 -> 0.13, folded; close frame 0.4 s shows the wing raised; six flicks |
| 2 | About every second | rhythm/timing | yes | 🟡 | flicks start at 0.03, 0.33, 0.63, 0.9, 1.1, 1.47 s: about 0.3 s apart, three a second, wing open 0.1 s. Code: `wait(rand(0.1,0.3))` plus 0.17 s (FB:562) |
| 3 | Even when otherwise still | pose | yes | ✅ | perched, pitch 0.2, nothing else moves for the 2 s |
| 4 | Hutton's Vireo does not do this | contrast | no | — | statement about another bird; Hutton's has no `flickWings` (it is not in `Vireonidae`'s table) |
Verdict: gaps (1), ID-critical because the rhythm is the point.
Tags: timing, wing-pose
Fix: Where: `Regulidae.flickWings` (FB:555), `flicks` (FB:498, default 6). What: `wait(rand(0.1,0.3))` -> `wait(rand(0.7,1.2))` and default `flicks` 6 -> 4 (run about 4 s). Blast radius: `RubyCrownedKinglet.flicks = 10` (FB:630) would become 10 s of slow flicking, so set it back to 5; `hoverGlean` ends with `flickWings` (FB:532), becoming slower (wanted, same cue); `crestFlash` has its own loop (not touched). Drawing: none. Effort S.
Shares fix with: Ruby-crowned Kinglet (flicks field), hoverGlean ending
Sheets: GoldencrownedKinglet-yard-flickWings.png, GoldencrownedKinglet-yard-flickWings-close.png, traces beside each

## Golden-crowned Kinglet · Feed together · `Bird.feedTogether` -> `Regulidae.hoverGlean` (feedTogether)
Cue: Small winter flocks work through the conifers together, occasionally hovering for tiny insects and keeping up constant high, thin calls, often with chickadees.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Work through the conifers together | formation | no | 🟡 | flock of 6 sweeps the broadleaf tree and the berry shrub (frames 2.6-15 s, 12 takes). The yard has a conifer at the left edge; the birds never use it |
| 2 | Occasionally hovering for tiny insects | motion | yes | ✅ | lead bird hovers 2.67-4.5 s and 6.67-8.8 s at a leaf, pitch 0.8, flap beating, x constant to 0.5 u |
| 3 | Constant high, thin calls | no-look | no | — | sound |
| 4 | Often with chickadees | companion | no | ❌ | six kinglets only; no other species drawn. "Often" so optional |
Verdict: gaps (2), minor.
Tags: companion, scene-object
Fix: (a) Where: `hoverGlean` twig choice (`findPerch(undefined,'any')`, FB:507): prefer a conifer `treetop`/`branch` perch when the yard has one near x 5-15. Effort S/M. (b) mixed flock: see Rules questions 1.
Shares fix with: Golden-crowned/Ruby-crowned forage (twig choice)
Sheets: GoldencrownedKinglet-yard-feedTogether.png (close sheet identical framing), trace beside

## Hermit Thrush · Hop and freeze · `Catharus.hopFreeze` (forage)
Cue: Two or three quick hops under the shrubs, then it stands bolt upright and motionless, watching. Unlike a robin it does not cock its head or stab the lawn; it takes insects from the litter.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Two or three quick hops | motion/rhythm | yes | 🟡 | trace 3.2-3.47 s, 5.6-6.0 s: one hop of 1.9 u (0.35 body length), 0.3 s, before each freeze; the loop (FB:789) is hop, freeze, stab, three times, so one hop per freeze rather than two or three |
| 2 | Then stands bolt upright | pose | yes | ✅ | trace 1.33-2.2 s: pitch 0.55 (rest 0.4), neck 1.2 held 0.8-1.5 s each; close frames 1.6-2.2 s |
| 3 | Motionless, watching | pose | yes | ✅ | x, alt and head (0.0) constant for the hold, speed 0 |
| 4 | Does not cock its head (unlike a robin) | contrast | yes | ✅ | head 0.0 through every hold; no tilt |
| 5 | Does not stab the lawn; takes insects from the litter | contrast | yes | ✅ | 3 one-stab takes (2.8, 5.2, 7.47 s: pitch -0.34, head -1.23) at x 65.6-69.8, inside the orange litter box; beetle drawn at 2.4, 4.8, 7.0 s |
Verdict: gaps (1), the hop count (ID-critical, it is the "hop" of hop-and-freeze).
Tags: ground-gait, timing
Fix: Where: `hopFreeze` (FB:787-797). What: inner loop `for (h = 0; h < Math.ceil(rand(2,3)); h++) yield* this.moveOnGround(this.foodSpot(5).x, 1.0)` before the upright pose; keep one stab after the freeze. Blast radius: `Catharus` (Hermit and Swainson's); wanted. Drawing: none. Effort S.
Shares fix with: Swainson's Thrush forage (same method)
Sheets: HermitThrush-yard-forage.png, HermitThrush-yard-forage-close.png, traces beside each

## Hermit Thrush · Raise and lower the tail · `Catharus guttatus.tailRaise` (tailRaise)
Cue: The tail jerks up, then sinks back slowly over a couple of seconds, with a soft chup. Of the brown thrushes, only the Hermit does this; the reddish tail confirms it.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The tail jerks up | motion | yes | ✅ | trace 0.0-0.13 s and 3.2-3.33 s: tailAngle 0 -> 0.9 rad (51 deg) in 0.1 s; close frame 0.2 s |
| 2 | Then sinks back slowly over a couple of seconds | timing | yes | ✅ | 0.53 -> 2.67 s: tailAngle 0.9 -> 0 smoothly (2.2 s), close frames 0.8-2.4 s; twice |
| 3 | With a soft chup | no-look | no | — | sound |
| 4 | Only the Hermit does this among brown thrushes | contrast | no | — | statement about other birds |
| 5 | The reddish tail confirms it | pose/colour | yes | ✅ | tail #9a4b2a rust against olive-brown body in every close frame |
Verdict: matches.
Sheets: HermitThrush-yard-tailRaise.png, HermitThrush-yard-tailRaise-close.png, traces beside each

## Hutton’s Vireo · Peer and glean · `Vireonidae.peerAndGlean` (forage)
Cue: A slow hop, a pause with the head tilted one way and then the other, then a reach under a leaf for a caterpillar. Compare the near-constant motion of a kinglet.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A slow hop | motion | yes | 🟡 | it flies between stops (`flyTo(next, {speed: 0.6})`, FB:1114): 0.27-2.9 s, 6.67-9.07 s, 12.8-15.3 s, slow flapping flights of 2.4-2.6 s over 3-20 u; no hop along a branch |
| 2 | A pause with the head tilted one way, then the other | pose | yes | 🟡 | trace 3.07-4.13 s head +0.35 held 1 s, 4.27-5.2 s head -0.35 held 1 s (twice more later). It is head up / head down (+-20 deg) because the view is side-on; a sideways tilt has no drawing |
| 3 | Then a reach under a leaf for a caterpillar | motion | yes | ✅ | 5.47-6.27 s: neck 0.3, head -1.1, pitch -0.3, bill at the leaf, take at 5.9 s, caterpillar drawn 5.6 s |
| 4 | Compare the near-constant motion of a kinglet | contrast | no | ✅ | about 2 s of stillness at every stop (trace speed 0 for 3.07-5.3 s, 9.07-11.5 s), against the kinglet's always-beating hover |
Verdict: gaps (2).
Tags: ground-gait, head-motion, flight-style
Fix: (a) hop: Where: `peerAndGlean` (FB:1111-1114). What: when the next perch is within about 6 u, move with a 0.3 s tween arc (`pos.y += 0.5*sin(pi*t)`) instead of `flyTo`; same arc as the waxwing sidle (FB:977-980), so lift it into a shared `hopTo(vec, seconds)` on `Bird`. Blast radius: new helper, no change elsewhere until adopted; Effort M. (b) tilt: show the tilt as a head roll: `Pose.headRoll` drawn as a small bill foreshortening plus head-ellipse squash in `drawHead` (DB:150); Effort L, low value; alternative keep the up/down reading and accept the 🟡. Depends on: none.
Shares fix with: Waxwing berryPass sidle, Warbling Vireo hops
Sheets: HuttonsVireo-yard-forage.png, HuttonsVireo-yard-forage-close.png, traces beside each

## Pacific Wren · Bob and curtsy · `Troglodytes.bob` (bob)
Cue: Rapid knee-bends on a stump or root, the tail dipping with the body. Given when it is alarmed or interested, often with chips.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Rapid knee-bends | motion/rhythm | yes | ✅ | trace 0.0-1.4 s: crouch 0 <-> 0.5 every 0.14 s, nine bends (7 a second); legs shorten and body drops in the close sheet |
| 2 | On a stump or root | scene | no | 🟡 | sits on the shrub top (alt 9.2) because `toPerch(['shrub','post'])` (FB:359) picks the nearest; the yard has no stump or root |
| 3 | The tail dipping with the body | motion | yes | ✅ | tailAngle 1.3 upright, 0.8 crouched, in phase with crouch (0.07 s steps) |
| 4 | When alarmed or interested, often with chips | no-look | no | — | context and sound |
Verdict: gaps (1), minor, scene only.
Tags: scene-object, stance
Fix: Where: `bob` perch kinds (FB:359) `['shrub','post']` -> `['post','log','rock']` and a stump or log prop in the yard (see Rules questions 2). Effort S if a post is acceptable (the fence post at (62, 6) is a stump-like perch), L for a real stump.
Shares fix with: Bewick's Wren creep (roots/logs)
Sheets: PacificWren-yard-bob.png, PacificWren-yard-bob-close.png, traces beside each

## Ruby-crowned Kinglet · Flash the red crest · `Corthylio calendula.crestFlash` (crestFlash)
Cue: Crown feathers lift to show a small patch of red, with scolding and constant wing flicks. Males do it in excitement; the patch is hidden the rest of the time.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Crown feathers lift | motion | yes | ✅ | trace 0.0-0.1 s crest 0 -> 1; close frames 0.2-1.8 s show the pointed crest standing; it falls 1.8-2.1 s |
| 2 | To show a small patch of red | pose | yes | 🟡 | a red cap is already drawn at crest 0 (close frames 0.0 s and 2.1 s): `drawHead` fills the crest shape and the cap in `look.cap` #c0242c regardless of `pose.crest` (DB:154, 218). The lift adds a red spike; it does not reveal anything |
| 3 | With scolding | no-look | no | — | sound |
| 4 | And constant wing flicks | rhythm | no | ✅ | four flicks at 0.2, 0.5, 0.9, 1.3 s (0.3-0.4 s apart), flap -0.4 to -0.7 |
| 5 | Males do it in excitement | no-look | no | — | context; the female variant has no cap or crest (`variants.female`, FB:645) |
| 6 | The patch is hidden the rest of the time | pose | yes | ⛔ | red is visible in this run before and after the flash (close 0.0 s, 2.1 s) and in every other behavior of this bird, because the red is in `look.cap` |
Verdict: gaps (2), both ID-critical; #6 is contradicted.
Tags: effect, bill-pose
Fix: Where: `drawHead` (DB:150-220), `Look` (traits.ts), `RubyCrownedKinglet.look` (FB:632). What: new optional `Look.capHidden: string` (the colour shown when the crest is down, here the head olive '#8c9462'); `drawHead` mixes from `capHidden` to `cap` by `pose.crest` (full red only above about 0.5), for both the crest shape and the cap shape at DB:218. Set `capHidden` on the Ruby-crowned male only. Blast radius: the other pointed-crest birds (waxwing, cardinal, Steller's Jay) have no `capHidden`, so unchanged; the `crest` pose is also used by `berryPass` (FB:973) which would then, correctly, not matter. Drawing: new (colour blend in head). Effort M. Depends on: none. Rules questions 5 first (the species card/legend also shows the red).
Shares fix with: any bird whose colour is hidden until display (Red-breasted-style flashes, Anna's gorget flash is separate)
Sheets: RubycrownedKinglet-yard-crestFlash.png, RubycrownedKinglet-yard-crestFlash-close.png, traces beside each

## Swainson’s Thrush · Sing the rising spiral · `Catharus ustulatus.spiralSong` (spiralSong)
Cue: Each phrase starts low and spirals upward, a ladder of flute notes. The head tips higher with each step. Hermit Thrush phrases rise and fall instead.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Each phrase starts low | pose | yes | ✅ | trace 1.3 s: head 0.02, neck 0.96, pitch 0.4, then a lift |
| 2 | Spirals upward | motion | yes | ✅ | 1.3-3.1 s: head 0.02 -> 0.6, neck 0.96 -> 1.3, pitch 0.4 -> 0.6 in six steps; close frames 1.6-3.2 s show the bill climbing |
| 3 | A ladder of flute notes | sequence | yes | 🟡 | six bill open/close pulses, but each step is a 0.2 s tween then a 0.1 s bill pulse (FB:840-841), so the head drifts up rather than stepping; the steps are hard to see between frames |
| 4 | The head tips higher with each step | pose | yes | ✅ | head +0.1 and neck +0.06 per step (FB:840) |
| 5 | Hermit Thrush phrases rise and fall instead | contrast | no | — | statement about another bird; Hermit has no song behavior here |
Verdict: gaps (1), minor.
Tags: head-motion, timing
Fix: Where: `spiralSong` (FB:839-842). What: make each step a 0.06 s jump with a 0.2 s hold (`poseTo(..., 0.06)` then `wait`), so the ladder reads as steps. Blast radius: this method only. Effort S.
Shares fix with: feeBee, longWhistle (per-note pitch); see Mechanisms
Sheets: SwainsonsThrush-yard-spiralSong.png, SwainsonsThrush-yard-spiralSong-close.png, traces beside each

## Varied Thrush · Toss the leaf litter · `Ixoreus.leafToss` (forage)
Cue: Sweeps its bill sideways through the leaves, flinging them over its shoulder to uncover insects and seeds. A robin pulls worms from lawns; this one works under the shrubs.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sweeps its bill sideways through the leaves | motion | yes | 🟡 | trace 1.93-2.13 s: bill dips (pitch -0.35, neck -0.88, head -1.17) and comes back; x constant at 63.14. A vertical dip held 0.2 s, not a sideways sweep |
| 2 | Flinging them over its shoulder | effect | yes | ✅ | `world.burst('leaf')` of 5 leaves at 1.4-1.6 s, they fly up behind the bird (bird faces right, leaves left of the tail); also at 3.3 s, 4.7 s |
| 3 | To uncover insects and seeds | effect | no | ✅ | beetle appears in the cleared spot right after the toss (1.6 s, 3.0 s, 4.4 s, 5.8 s), four takes. Seeds are not drawn |
| 4 | A robin pulls worms from lawns; this one works under the shrubs | contrast | no | ✅ | works the leaf-litter strip at the shrub/fence (x 63-65), never the lawn |
Verdict: gaps (1).
Tags: head-motion, effect
Fix: Where: `leafToss` (FB:704-707). What: after the dip, a 0.2 s drag: `poseTo({head: -0.5, headThrust: 0.6}, 0.2)` plus a 0.4 u `pos.x` slide forward while the leaves burst, then back; `headThrust` is already drawn (`Bird.frame`, Bird.ts:1735). Blast radius: this method only (`world.burst('leaf')` users elsewhere untouched). Effort S.
Shares fix with: Fox Sparrow / towhee double-scratch (`passeriformes.ts:117, 745`) use the same burst; not needed
Sheets: VariedThrush-yard-forage.png, VariedThrush-yard-forage-close.png, traces beside each

## Varied Thrush · Sing the long whistle · `Ixoreus.longWhistle` (longWhistle)
Cue: One long, eerie, slightly buzzy note held for two or three seconds, then silence, then another at a different pitch. It carries across the forest and is usually the first sign the bird is there.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | One long note held two or three seconds | rhythm/timing | yes | ✅ | beakOpen 0.6 held 2.6 s (2.8-5.4, 7.2-9.8, 11.4-14.0 s) |
| 2 | Eerie, slightly buzzy | no-look | no | — | sound quality |
| 3 | Then silence | sequence | no | ✅ | bill shut and still for 1.6 s (5.6-7.0 s etc.) |
| 4 | Then another at a different pitch | sequence/contrast | yes | ❌ | neck 1.25, head 0.5, pitch 0.55 are the same in all three notes (trace 2.83-15.5 s); only the bill moves, so nothing shows the pitch changing |
| 5 | Carries across the forest, usually the first sign | no-look | no | — | sound and context (it does sing from the far treetop, `toPerch(..., 'far')`) |
Verdict: gaps (1), ID-critical.
Tags: head-motion, bill-pose
Fix: Where: `longWhistle` (FB:717-723). What: set a different `head`/`neck` per note, e.g. `[{head:0.3,neck:1.15},{head:0.75,neck:1.3},{head:0.5,neck:1.2}]` via `poseTo` 0.15 s before each `beakOpen`. Blast radius: this method only. Effort S.
Shares fix with: feeBee, spiralSong; see Mechanisms
Sheets: VariedThrush-yard-longWhistle.png, VariedThrush-yard-longWhistle-close.png, traces beside each

## Warbling Vireo · Sing while foraging · `Vireo gilvus.singWhileGleaning` (singWhileGleaning)
Cue: Warbles from inside the foliage and keeps picking caterpillars off the leaves between phrases, often well above eye level. It sings from the nest too.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Warbles from inside the foliage | pose/scene | yes | 🟡 | sings on a branch (21.4 u, 17.1 u) with a leaf clump behind it, close frames 4.2-5.6 s; the bird is drawn in front of the leaves, not within them |
| 2 | Keeps picking caterpillars between phrases | sequence | yes | ✅ | sing 3.67-5.2 s (8 bill trills), then reach (pitch -0.3, head -1.15 at 5.67 s, 6.17 s) and takes at 5.23 s and 8.83 s; second phrase 7.33-8.83 s |
| 3 | Often well above eye level | scale/height | no | ✅ | perches at 21.4 and 17.1 u (4.2 and 3.4 body lengths), starts from 27.3 |
| 4 | It sings from the nest too | no-look | no | — | context |
Verdict: gaps (1), minor.
Tags: scene-object
Fix: Where: `Perch` data for yard `branch`/`twig` (World.ts:311+). What: draw the foliage clump in front of the perch (z-order in `drawWorld.ts`) so the bird shows partly behind leaves; or accept. Effort M, low value. Blast radius: every bird on those perches.
Sheets: WarblingVireo-yard-singWhileGleaning.png, WarblingVireo-yard-singWhileGleaning-close.png, traces beside each

## Rules questions
1. Mixed-species flocks (Golden-crowned Kinglet feedTogether "often with chickadees"; Bushtit and kinglet winter flocks in the Black-capped Chickadee note). The companion rule says a bird feeds alone and the flock waits for the toggle; a second species in the flock is a new thing. Draw a few chickadees in the kinglet flock, or leave the "often" unshown? Affects: Golden-crowned Kinglet feedTogether (#15).
2. The yard has no roots, logs or stumps, only posts, rails, branches and a shrub. Two cues name them (Bewick's "roots and fallen logs", Pacific Wren "stump or root"). Add one log or root prop on the litter strip (x 60-73), or accept a fence post and the litter strip as stand-ins? Affects: Bewick's Wren creep (#1), Pacific Wren bob (#19), also helps Hermit hopFreeze and Varied leafToss.
3. Bushtit stream "one bird after another in a string" is a flock behavior in the solo cue. Leave it to the flock toggle (the `trickle` unit shows it) and accept ❌ on the solo unit, or reword (owner decides; descriptions stay hands-off). Affects: Bushtit forage (#6).
4. Side-view limits: a sideways tail swing (Bewick's tailFlick) and a sideways head tilt (Hutton's Vireo peer) have no true drawing. Is foreshortening (tail narrows/widens; head squash) an acceptable reading, or should they stay 🟡/❌? Affects: Bewick's tailFlick (#3), Hutton's peerAndGlean (#18).
5. Ruby-crowned Kinglet's red crown: making it hidden at rest changes how the bird looks on every card and in every other behavior (it is the field mark many users would expect to see). Hide it per the cue, or keep it visible always and show only the lift? Affects: Ruby-crowned Kinglet crestFlash (#20) and its other behaviors.
6. Kinglet "conifers": the yard's foraging trees are broadleaf; the cue is about conifers. Use the yard's one conifer (x about 5-15) for the kinglet hover, or leave it? Affects: Golden-crowned hoverGlean/feedTogether (#13, #15).

## Mechanisms
- Per-note song helper: feeBee (two notes, second lower), longWhistle (note-to-note pitch), spiralSong (steps), singWhileGleaning (phrase) all hand-write the same open-bill and head-step sequence. One `*notes(steps: {head, neck?, beak, hold}[])` on `Passeriformes` would fix #4, #21, #23 and be reused by every singer cue that says "rises", "falls", "second note lower" (Hermit song, Song Sparrow, sparrows). Effort M, then S per bird.
- `Pose.fluff` (body inflation): huddle, `roostTogether`, `raftTogether`, cold-weather and "fluffed" cues (chickadee, kinglet roost). Effort M; the only place that needs touching is `Bird.frame` (Bird.ts:1724) and the body draw (DB:356).
- Hide-then-reveal colour (`Look.capHidden`, or a general `Look.display` set of colours drawn only when `pose.crest` is up): Ruby-crowned crown; likely also gorget/patch birds (Anna's, kingfisher crest, Red-breasted Sapsucker is not).
- Tail sway and corner patches (`Pose.tailSway`, `Look.tailCorners`): Bewick's, plus every "flashes white outer tail feathers" cue (juncos, towhees, mockingbird, Eastern Kingbird) in other batches.
- `Bird.hopTo(vec, seconds)`: a short arc between nearby perches; the vireo "slow hop", the waxwing sidle, kinglet flits, warbler hops.
- Timing numbers in family fields: `flickWings` rate (Regulidae), `SIDLE`, `songBursts`; keep as protected fields so a species overrides a value, as `flicks` already does.
- Flock endings: `feedTogether` and `huddle` end by relaxing in place; cues that say "then lifts off together" need a shared-time departure in `feedInFlock`.
