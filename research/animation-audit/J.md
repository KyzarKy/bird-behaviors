# Ledger, batch J (25 units, passageland.ts)

Sheets are in `notes/anim-audit/sheets/J/` (plain `--all`, seed 1), `.../J/close/` (`--close`, files end `-close`) and one burst per
unit where noted. Every trace is `<sheet>.trace.json` beside its PNG. Sizes (body length in stage units): Chipping 5.15, White-throated
5.42, Lincoln's 5.15, Meadowlark 5.97, Bullock's 5.58, Lazuli 5.15, Northern Shrike 6.05, Solitaire 5.82, Bluebird 5.42, Pipit 5.33,
Kingbird 5.82, Say's Phoebe 5.42, Rough-legged 7.73, Saw-whet 5.67, Screech 5.82, Short-eared 6.92, Ruffed Grouse 7.22, Sooty 7.51,
Pheasant 8.89. Stage top is 51. Yard perches: shrub top (51, 9.2), posts (62, 6) and (72, 6), branches (21, 22.8), (37, 27.3),
(74, 21.4), (97, 24.4), snag top (32, 34), conifer top (12, 44).

Drawing facts checked in `src/render/drawBird.ts` and used below: the eye is always an open round dot (lines 251-254, no lid or squint);
`tail` is one colour with a fan angle (`drawTail`, line 262, no white outer feathers); `beakOpen` rotates the lower bill by 0.3 rad
at most (line 181); `roll` only squashes the body vertically by `cos(roll)` (line 326), so a 0.3 roll is a 4.5% squash; there is one
near wing and one far wing at 0.8 alpha, both driven by the same `flap`; no throat sac, no fluff/puff scale.

## Chipping Sparrow · Trill from the top · `Spizella.topTrill` (topTrill)
Cue: Climbs to the highest bare twig, tilts the head back and gives one long, dry, unbroken trill on a single pitch. It sounds like a sewing machine. A Dark-eyed Junco’s trill is slower and more musical, and a Song Sparrow opens with separate notes.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Climbs to the highest bare twig | motion/scale | yes | ✅ | sheet 0.4-3.3 s: climbs from the shrub (alt 9) to the conifer spire at (12, 44), 3.4 s, 86% of stage height; the brown bare stub shows at the top (3.4 s) |
| 2 | Tilts the head back | pose | yes | ✅ | trace 3.6-6.1 s: pitch 0.40 (rest 0.15), neck 1.2, head 0.5; close sheet 4.0 s shows the bill pointing up |
| 3 | One long unbroken trill | rhythm/timing | yes | ✅ | trace beakOpen 0.7 held from 3.5 s to 6.1 s (2.6 s) with no closing; tail shivers ±0.06 rad at about 9 Hz. The gape is only 0.2 rad on a 5-unit bird, small in the close sheet |
| 4 | Single pitch, dry, sewing machine | no-look | no | — | sound |
| 5 | Junco slower and more musical; Song Sparrow opens with separate notes | contrast | no | — | statements about other birds' sound |
Verdict: matches
Tags: none
Fix: none
Shares fix with: Zonotrichia.whistle, Sturnella.postSong, Passerina.pairedSong use the same head-back pose and an open-close bill
Sheets: ChippingSparrow-yard-topTrill.png, close/ChippingSparrow-yard-topTrill-close.png

## White-throated Sparrow · Whistle the Peabody song · `Zonotrichia albicollis.whistle` (whistle)
Cue: Stretches tall on a low perch with the white throat thrown forward and sings two long, clear notes followed by three triplets. The song is the usual way to find one in a winter flock of other crowned sparrows.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Stretches tall | pose | yes | ✅ | trace 0.4-4.3 s: pitch 0.60 (rest 0.30), neck 1.25 |
| 2 | On a low perch | scale/height | no | ✅ | perch is the berry shrub top, alt 9.2 (1.7 body lengths); the lowest perch of `['shrub','post']` is the post at 6, so a lower one exists but 9.2 reads as low |
| 3 | White throat thrown forward | pose | yes | ✅ | close sheet 1.0-3.0 s: head 0.5 back, the white throat patch shows under the bill |
| 4 | Two long, clear notes | rhythm/timing | yes | ✅ | beakOpen 0.8 for 0.55 s, gap 0.2 s, twice (0.35-1.0 s, 1.2-1.9 s) |
| 5 | Then three triplets | rhythm/timing | yes | ✅ | nine pulses of 0.05 open / 0.07 closed in groups of three with 0.3 s between (2.2-4.2 s); each pulse is 0.12 s, so a 0.2 s sheet step shows them only as flickers, the trace shows the groups |
| 6 | Usual way to find one in a winter flock | no-look | no | — | purpose |
Verdict: matches
Tags: none
Fix: none
Shares fix with: —
Sheets: WhitethroatedSparrow-yard-whistle.png, close/WhitethroatedSparrow-yard-whistle-close.png

## Lincoln’s Sparrow · Skulk through cover · `Melospiza lincolnii.skulk` (forage)
Cue: Creeps with the body low and the head drawn in, picking up fallen seed, stopping often, and stays under the brush. It pops up for a moment on a low stem, raises the crown and drops back out of sight. Song Sparrows sit up on top of the bush.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Creeps with the body low | pose | yes | 🟡 | trace 1.5-6.3 s: crouch 0.5-0.55, pitch -0.05 at each stop (close sheet 2.0-6.6 s shows it low); it moves between stops in small hops (state flips ground/perch at alt 0.4, 2.37 s, 3.9 s, 5.37 s), not a creep |
| 2 | Head drawn in | pose | yes | ✅ | trace neck 0.5 (rest 0.95) at every stop; close sheet 3.0 s |
| 3 | Picking up fallen seed | motion | no | ✅ | 4 takes (1.93, 3.37, 4.85, 6.13 s), "holds seed" in the caption |
| 4 | Stopping often | rhythm/timing | no | ✅ | four stops of 0.3-0.7 s plus a peck each, one move of 0.5-2 units between |
| 5 | Stays under the brush | scale/height | yes | ❌ | the seed site is on open grass at x 35-40, 12 units left of the shrub (x 51); the bird is in front of the bushes with nothing over it in every frame 1.4-6.6 s |
| 6 | Pops up for a moment on a low stem | motion | yes | ⛔ | 7.0-8.0 s it flies to the shrub TOP (51, 9.2) and sits upright (pitch 0.45, neck 1.2) from 8.0 to 9.0 s and past: the Song Sparrow behaviour the cue contrasts with. Not a low stem, not brief |
| 7 | Raises the crown | pose | yes | ❌ | no crest value is set (crest 0 throughout); only the whole head tilts (neck 1.2) |
| 8 | Drops back out of sight | motion | yes | ❌ | the run ends on top of the bush in full view (8.0-9.0 s, `relax()`) |
| 9 | Song Sparrows sit up on top of the bush | contrast | yes | ⛔ | see 6: this bird does exactly that |
Verdict: gaps (6)
Tags: scene-object, stance, head-motion, timing, arc-path
Fix: Where `LincolnsSparrow.skulk` (passageland.ts:200). What: (a) end it by hopping to a low stem instead of `toPerch(['shrub'])`: add a low `'stem'` perch to the yard (World.ts perch list near line 357, e.g. two at y 2-3 inside the shrub's edge) or reuse the shrub's lower edge, then hold 0.6 s, `relax(0.2)` and hop back to the foodSpot; (b) make the food site sit at the base of the bush: the `fallenSeed` site in `food.ts` (`FOODS`) should be under the shrub (x 44-58, y 0) and the bird walks `foodSpot` inside it, drawn behind the shrub front (see Drawing); (c) crown raise: a `crest` pose value used on `cap`. Blast radius: moving the fallenSeed site changes every bird that eats it (Song Sparrow, juncos, towhees: grep `fallenSeed`), wanted since it is the same ground cover; a new `'stem'` perch is only picked by birds that name it. Drawing: needs a foreground layer so the shrub covers the bird (the shrub is drawn in the scene behind birds; no occluder layer exists, check `src/render/drawScene.ts`), and a crown/cap raise (`crest` is drawn only for `pointed`, `shaggy`, `comb`, `plume` at drawBird.ts:156-175; add a short `'cap'` kind that lifts the cap colour). Effort: L (occluder) / M (stem perch + crest). Depends on: scene occluder layer for #5 and #8.
Shares fix with: Sparrow/towhee/thrasher ground foragers that "skulk under cover" (Hermit Thrush, Fox Sparrow, Spotted Towhee if batched), every cue that says "under the brush" or "out of sight"
Sheets: LincolnsSparrow-yard-forage.png, close/LincolnsSparrow-yard-forage-close.png

## Western Meadowlark · Sing from a fence post · `Sturnella.postSong` (postSong)
Cue: Chest thrust out and head back so the yellow and the black V show from far off. After each phrase it flicks the tail open and the white outer feathers flash. A pipit or a sparrow never sits this tall on a post.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Chest thrust out, head back | pose | yes | ✅ | trace 0.4-3.2 s: pitch 0.75 (rest 0.45), neck 1.3, head 0.6; close sheet 1.0 s shows the yellow breast and black V facing the viewer |
| 2 | Sings from a fence post | scene-object | no | 🟡 | `toPerch(['post','shrub'])` takes the nearest, and the bird starts at the shrub (51, 9.2) beside it, so it sang from the berry shrub top at 9.2, not a post (posts at 62 and 72, alt 6). From another start it would pick a post |
| 3 | Flicks the tail open after each phrase | motion | yes | ✅ | trace 1.2 s and 2.6 s: tailFan 0.95 / 0.68 and tailAngle +0.33 / +0.24 for about 0.2 s right after the bill closes; two phrases. The tail is already half open (`tailShape 'fan'` gives spread 0.6) so the change is 0.6 to 0.95 |
| 4 | The white outer feathers flash | effect | yes | ❌ | the tail is one colour (#7a6a55); no white edge exists anywhere in `drawTail`, so the flick shows brown only |
| 5 | Sits this tall; a pipit or sparrow never does | contrast | yes | ✅ | pitch 0.75 vs Pipit rest 0.2 and Chipping Sparrow song pose 0.40 |
Verdict: gaps (2)
Tags: effect, scene-object
Fix: Where drawBird.ts:262 `drawTail(ctx, k, a, b, angle, fan)` and `Look` (traits.ts). What: add a `tailEdge?: string` look colour drawn as two thin outer strips of the fan wedge, shown by the same `fan` value (so the white shows more as the fan opens); Meadowlark `tailEdge: '#f4f4ee'`. `postSong` needs no change; set the same pose for #4. Blast radius: every bird with white outer tail feathers (Pipit, junco, kingbird, solitaire, meadowlark, towhee) can then opt in; none change unless given a `tailEdge`. Optional for #2: pass `['post']` first (`this.findPerch(['post'],'near') ? ...`) so the meadowlark prefers a post; S. Drawing: `tailEdge` strips, M. Effort: M. Depends on: —
Shares fix with: Anthus (white outer tail feathers in flight), Myadestes.guardBerries (the tail flick at the end), dark-eyed junco tail flash if present, Tyrannus
Sheets: WesternMeadowlark-yard-postSong.png, close/WesternMeadowlark-yard-postSong-close.png

## Bullock’s Oriole · Glean in the canopy · `Icterus.glean` (forage)
Cue: Works along twigs and flower clusters high in a leafy tree, pecking at insects and nectar, then pauses to look around. The blackbirds it is related to walk on the ground.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | High in a leafy tree | scale/height | yes | ✅ | lands on the tree branch at (74, 21.4), 1.9 s; foliage fills the frame 2.2-8.8 s |
| 2 | Works along twigs | motion | yes | ❌ | all three peck bouts at x 74 (takes at 1.87, 3.72, 6.10 s at x 74); the bird never moves along the branch or between twigs (x 74.0 from 2.0 s to 8.8 s) |
| 3 | Flower clusters, nectar | scene-object | no | ❌ | the tree has no flowers; the only food is a caterpillar (`leafBugs`) shown at 2.2, 4.0, 6.2 s |
| 4 | Pecking at insects | motion | no | ✅ | 3 takes, "holds caterpillar", caterpillar peeks at the bill |
| 5 | Pauses to look around | motion | no | ✅ | trace head -0.34 / +0.3 / 0.04 between pecks (5.6-6.8 s, 3.2-4.0 s), 0.4-0.9 s each |
| 6 | Blackbirds walk on the ground | contrast | no | — | statement about other birds |
Verdict: gaps (2)
Tags: ground-gait, scene-object, arc-path
Fix: Where `Icterus.glean` (passageland.ts:322), `this.toPerch(['twig','branch'],'any')`. What: hop to a different twig or branch perch between bouts: inside the loop, `yield* this.toPerch(['twig','branch'], 'any')` again for bouts 2 and 3 (the yard has branches at 21, 37, 74, 97 and twigs at 70, 98). A bird walking along one branch is not possible with perches only, so small hops of 3-6 units along the same branch would need a `moveAlong(branch)` helper. Flowers: the yard has `'flower'` perches (PerchKind) on the shrub only; add nectar as a `leafBugs`/`nectar` site on the tree's blossom clusters (`food.ts`) and let `glean` take from it. Blast radius: `toPerch` per bout changes any behavior that copies this loop (Passerina/others call `toPerch` once); only glean changes. Drawing: flower clusters on the tree (scene object). Effort: S for moving between perches, L for tree flowers. Depends on: —
Shares fix with: Setophaga/warbler gleaners (`summerbirds.ts:259` glean), vireos, kinglets, any "works along twigs" cue
Sheets: BullocksOriole-yard-forage.png

## Bullock’s Oriole · Weave the hanging nest · `Icterus.weaveNest` (weaveNest)
Cue: Picks up a grass strand, flies to the drooping tip of a twig, hangs beneath it and threads the fiber through with the bill. The finished nest is a pouch that swings from the end of a branch.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Picks up a grass strand | pose | no | 🟡 | 1.55 s: it dives from the perch to the ground (pitch -1.05) and pecks twice at x 36 (1.8-2.4 s), but the thing it then carries is a `'seed'` (a black oval, `pose.carry = 'seed'` at line 336); the `'grass'` item already exists in `Item` and `drawItem` |
| 2 | Flies to the drooping tip of a twig | motion | yes | ✅ | 2.7-5.4 s: flies 61 units with the item to the twig at (98, 19.1), which is the drooping twig tip at the tree's right edge |
| 3 | Hangs beneath it | pose | yes | ✅ | trace 5.7-7.2 s: rotation 3.14 (upside down), facing -1; 5.8-7.0 s sheet frames show it inverted under the twig end |
| 4 | Threads the fiber through with the bill | motion | yes | 🟡 | 4 head dips (head -0.83 / -0.3, neck 0.26 / 0.8) at 0.22 s each, 5.7-7.2 s; but the carried item is still in the bill through every dip and vanishes at the end (7.5 s), so nothing is threaded |
| 5 | The finished nest is a pouch swinging from the branch end | scene-object | yes | ❌ | no pouch is drawn at any point; the twig tip is bare at 7.7 s |
Verdict: gaps (3)
Tags: prey-handling, scene-object, wing-pose
Fix: Where `Icterus.weaveNest` (passageland.ts:331-347). What: `pose.carry = 'grass'` (S). For #4, leave a strand hanging: after the dips `this.world.emit('grass', ...)` with `gravity 0`, `life ~8`, `by: this` at the twig tip (same pattern as `Laniidae.impale` line 518), and for #5 a `nest` scene prop: new `Item`/prop kind `'nestPouch'` drawn as a teardrop hanging from the twig end, `emit`ted once the dips end and kept for the rest of the behavior (food rule: gone when the behavior ends, `world.restore`). Blast radius: `carry='grass'` only affects this method (grep: one `carry = 'seed'` of this shape); a new emitted item is local. Drawing: a hanging pouch (one teardrop path with a darker opening), drawFood.ts/drawScene prop, M. Effort: S (item) + M (pouch). Depends on: —
Shares fix with: other nest builders if listed (Bushtit hanging nest, swallow mud), `Laniidae.impale` (the same "item stays at a spot" emit)
Sheets: BullocksOriole-yard-weaveNest.png

## Lazuli Bunting · Sing in pairs · `Passerina.pairedSong` (pairedSong)
Cue: Sings from the top of a bush with the head thrown back, and repeats nearly every phrase twice before moving on to a new one. The doubled phrases, plus the blue head, separate it from a finch.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sings from the top of a bush | pose | no | ✅ | on the shrub top (51, 9.2) the whole 3.1 s |
| 2 | Head thrown back | pose | yes | ✅ | trace 0.2-2.9 s: pitch 0.40 (rest 0.15), neck 1.2, head 0.45; close sheet 1.0 s |
| 3 | Repeats each phrase twice | rhythm/timing | yes | ✅ | beakOpen pulses (open 0.07 s, shut 0.09 s) come as 2 per group at 0.3/0.5 s, 0.9/1.1, 1.6/1.8, 2.2/2.4 s, with 0.25 s between groups |
| 4 | Then moves to a new phrase | rhythm/timing | yes | 🟡 | the four groups are identical in gape (1.0 / 0.1) and head pose; nothing differs between "phrases" so the viewer sees a regular pair rhythm but not new phrases |
| 5 | Blue head separates it from a finch | contrast | no | — | look, not an animation |
Verdict: gaps (1) - minor
Tags: head-motion
Fix: Where `Passerina.pairedSong` (passageland.ts:406-419). What: vary each phrase a little (alternate the head pose 0.45 / 0.3 and the gape 1.0 / 0.6 per phrase, or add a short head turn between groups) so the viewer sees "new phrase". S. Blast radius: Passerina has only the Lazuli in this file, plus the same genus in summerbirds.ts (check, "also declared"); wanted. Effort: S. Depends on: —
Shares fix with: —
Sheets: LazuliBunting-yard-pairedSong.png, close/LazuliBunting-yard-pairedSong-close.png

## Northern Shrike · Hunt from a high perch · `Laniidae.perchHunt` (forage)
Cue: Sits bolt upright on the very top of a shrub, post or snag and scans the ground for voles. Then a low swoop, a catch, and a climb back to a perch. A kestrel hovers to hunt; a shrike waits.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sits bolt upright on the very top | pose | yes | 🟡 | trace 1.8-5.1 s: on the top of the dead snag (32, 34), pitch 0.5 (28 degrees from level), neck 0.95; upright rather than bolt upright (pitch 0.7+ would be). The close sheet shows an angled body |
| 2 | Scans the ground | motion | yes | ✅ | trace 4.5-5.1 s: head -0.5, neck 0.8 (peering down), earlier head moves ±0.3 (lookAround 2 s) |
| 3 | A low swoop | arc-path | yes | ❌ | 5.2-6.7 s: pitch -0.8 to -0.9, alt 34 to 2.4 in 1.5 s, 6 body lengths straight down; a steep dive, not low and flat |
| 4 | A catch | motion | no | ✅ | take at 6.72 s at x 17, "holds vole" 6.7 s, vole drawn on the grass at 6.4 s |
| 5 | Climb back to a perch | motion | no | ✅ | 7.7-9.6 s: pitch 0.8-0.9, alt 0 to 34, back on the same snag (32, 34) |
| 6 | A shrike waits (contrast with a kestrel hovering) | contrast | yes | ✅ | 1.8-5.1 s perched 3.3 s, no hover |
Verdict: gaps (2)
Tags: arc-path, dive-height
Fix: Where `Laniidae.perchHunt` (passageland.ts:486-496), `strikeAt(spot, { land: true, speed: 1.2, hold: Infinity })` (Bird.ts:1885, current signature `strikeAt(target: Vec, { land, speed, hold })`). What: (a) pick a lower perch: `toPerch(['shrub','treetop','post'], 'any')` chose the snag top (treetop kind, 34 high); prefer `['post','shrub']` first (6-9 high, 1-1.5 body lengths) so the swoop is genuinely low; (b) or give `strikeAt` an `approach: 'glide'` option that keeps pitch above -0.3 until the last 20% of the path (a flat run in at ground level, then a short flare). (c) For "bolt upright", set `posture` pose pitch 0.7 on the perch (`poseTo({pitch: rest+0.2})` after `toPerch`). Blast radius: `strikeAt` is used by the raptors, bluebird and phoebe; an opt-in `approach` leaves them unchanged. Effort: S (perch order and pitch) / M (approach option). Depends on: —
Shares fix with: `Laniidae.impale` first leg, Rough-legged `perchHunt` (the hawk drops from the same snag, which is right for a hawk), `Sialia.dropHunt`, kestrel and falcon perch hunts
Sheets: NorthernShrike-yard-forage.png, close/NorthernShrike-yard-forage-close.png

## Northern Shrike · Impale prey on a thorn · `Laniidae.impale` (impale)
Cue: Carries its catch (a vole, a small bird, or early and late in the season a grasshopper) to a thorn, a twig fork or a splinter on a fence post and jams it on, then tears off pieces. Impaled prey left on a thorn or a wire fence is the sign of a shrike.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Carries its catch (a grasshopper here) | motion | yes | ✅ | 5.4-7.5 s: grasshopper in the bill all the way to the post |
| 2 | To a thorn, twig fork or splinter on a fence post | scene-object | yes | 🟡 | lands on the post top (62, 6) at 7.33 s; the grasshopper is stuck on the post's side at `spike.x + facing*(w/2+0.1), y-0.5` (line 511); the burst sheet 8.1-9.6 s shows it as a few pixels under the bird; no thorn, fork or wire is drawn |
| 3 | Jams it on | motion | yes | 🟡 | trace 7.8-9.6 s: three thrusts, pitch rest-0.3 and head -0.9 / -1.1, neck 0.3 / -0.77, 0.18 s each; reads as a jab, but the prey is on the far side from the bill in the burst, so nothing visibly goes onto anything |
| 4 | Tears off pieces | prey-handling | yes | 🟡 | `peck(3, 1, false)` (8.3 s): three head-down jabs at the post with no bill item and no pieces; same pose as the jam |
| 5 | Impaled prey left on a thorn or wire is the sign | effect | yes | ❌ | `stuck.life = 0` at line 522 once `relax()` ends: the prey vanishes when the bird finishes (food rule: restored), so there is no moment where it hangs unattended; also no wire on the yard fence |
| 6 | A vole or small bird is also carried | no-look | no | — | alternatives; this run draws only the grasshopper |
Verdict: gaps (4)
Tags: prey-handling, scene-object, effect
Fix: Where `Laniidae.impale` (passageland.ts:498-523), `world.emit(item, at.x, at.y, { gravity: 0, floor: at.y, life: 8, by: this })`. What: (a) make the impaled prey bigger and on the near face: draw it at the bird's bill height beside the post, with `emit(..., { scale: 2 })` (check `emit` options in World.ts) or a dedicated `'impaled'` prop that draws a thorn (short dark spike) with the item hanging on it; (b) pull the head away with the item in the bill for the tear: after each jab `this.hold(item)` then `hold(null)` and take a small piece (`world.emit` of a smaller bit) so the pieces shrink the stuck prey; (c) leave the prey: set `stuck.life = 6` instead of 0 and add the leftover to the post for several seconds after the bird flies off (needs the behavior to return, or `world.restore` to be applied later than `relax()`). Blast radius: `emit`/prop only used here; the food rule says "food comes back when the behavior ends", so (c) needs the owner's decision (below). Drawing: a thorn and a hanging prey, M. Effort: M. Depends on: the Rules questions item on impaled prey.
Shares fix with: Loggerhead Shrike (same family method), any "caches/leaves food on a spike" behavior (jay caching)
Sheets: NorthernShrike-yard-impale.png, close/NorthernShrike-yard-impale-close-burst.png (7.3-9.7 s)

## Townsend’s Solitaire · Guard a berry tree · `Myadestes.guardBerries` (forage)
Cue: Perches upright on top of the berry tree or bush it has claimed for the winter and chases off any other bird that comes for the fruit. It drops in to eat the berries and goes straight back to the same lookout. Robins and waxwings feed in flocks; a solitaire is always alone.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Perches upright on top of the berry bush | pose | yes | ✅ | 1.3-4.4 s on the shrub top (51, 9.2), pitch 0.55 (posture 0.55), neck 0.95 |
| 2 | Chases off any other bird that comes for the fruit | sequence | yes | ❌ | no other bird appears; the 1.2 s call bubble (about 1.3 s) is the only guard action. The cue's defining behavior |
| 3 | Drops in to eat the berries | motion | yes | ✅ | takes at 4.77 s (x 53.6, alt 3.2) and 7.5 s (x 49.95, alt 8); berry in bill 4.9-5.4 s and 7.6-8.1 s |
| 4 | Straight back to the same lookout | motion | yes | ✅ | events 5.8 s and 8.23 s: back on (51, 9.2) both times, 0.4-0.6 s after the take |
| 5 | A solitaire is always alone (robins and waxwings in flocks) | contrast | no | ✅ | one bird in every frame |
Verdict: gaps (1)
Tags: companion, timing
Fix: Where `Myadestes.guardBerries` (passageland.ts:592-609), `flyOther` helper (Bird.ts, used by `Tyrannus.chaseIntruder` line 851 with an `AmericanCrow`). What: after `lookAround(2)` fly a second bird in: `this.flyOther(new AmericanRobin(this.world, false), path, 3)` toward the bush at about 2.4 s, and `flyTo` it from the post with `speed 1.6`, drive it off, return. It is the "cannot happen without one" case (the cue's identity), so it fits the companion rule, but needs the owner's OK. A call-only substitute is not a chase. Blast radius: the companion machinery is per behavior (party); `Tyrannus.chaseIntruder` already uses it. Effort: M. Depends on: Rules questions item 1.
Shares fix with: Tyrannus.chaseIntruder (same flyOther chase), Mockingbird/hummingbird territory chases elsewhere in the app
Sheets: TownsendsSolitaire-yard-forage.png

## Western Bluebird · Hover and drop · `Sialia.dropHunt` (forage)
Cue: Watches the grass from a low post, then flies out and hovers for a second, head down, before dropping on an insect and returning to the same perch. A kingfisher hovers over water; a bluebird hovers over a lawn.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Watches the grass from a low post | pose | no | ✅ | 0.8-3.0 s on the fence post (62, 6), head -0.32 / 0.13 looks, then -0.6, neck 0.8 (peering down) at 2.9 s |
| 2 | Flies out and hovers for a second | motion | yes | ✅ | 5.0-6.1 s over x 23 (speed 0.7-3 u/s), alt 2.4-3.6, pitch 0.91; 1.1 s |
| 3 | Head down | pose | yes | ✅ | trace 5.0-6.0 s: head -1.0, neck 0.6; sheet 5.0-6.4 s bill points at the grass |
| 4 | Drops on an insect | motion | yes | ✅ | 6.2-6.6 s: pitch -1.07, take at 6.42 s (grasshopper) |
| 5 | Returns to the same perch | motion | no | ✅ | 7.1-9.0 s back on (62, 6) |
| 6 | A kingfisher hovers over water; a bluebird over a lawn | contrast | no | — | statement about other birds |
Verdict: matches
Tags: none
Fix: none. Note: the hover is about 0.6 body lengths over the grass (alt 3 on a 5.4-unit bird). That reads as hovering on the grass rather than over it, but the cue gives no height.
Shares fix with: Sayornis saya hoverHunt (same flyTo/hoverFor/strikeAt, but there the cue says "a few feet", see that unit)
Sheets: WesternBluebird-yard-forage.png

## American Pipit · Walk, bobbing the tail · `Motacillidae.tailBob` (forage)
Cue: Walks in short, quick steps picking up grasshoppers and other insects, and every few steps pumps the tail up and down. A sparrow hops and does not bob. A spotted sandpiper bobs the rear half of the body, a pipit only the tail.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Walks in short, quick steps | motion | yes | ✅ | gait `walk`, 5 u/s (about 1 body length/s), moves of 1-4 units between stops (3.3, 4.9-5.1, 6.9-7.5 s); the sheet shows stepping legs, not hops |
| 2 | Picking up grasshoppers | motion | no | ✅ | 4 takes (2.40, 4.07, 5.92, 8.32 s), grasshopper drawn and in the bill |
| 3 | Every few steps pumps the tail up and down | motion | yes | ✅ | trace 1.9-2.4, 3.3-3.9, 5.1-5.9, 7.7-8.1 s: three pumps of tailAngle -0.1 to +0.5 (0.6 rad), 0.2 s each, before each peck. The pumps happen standing, after each step run, not during it |
| 4 | Only the tail, not the rear half of the body | contrast | yes | ✅ | pitch constant 0.2 through every pump; the body never moves |
| 5 | A sparrow hops and does not bob | contrast | no | — | statement about other birds; the pipit here walks, and no hop |
Verdict: matches
Tags: none
Fix: none
Shares fix with: —
Sheets: AmericanPipit-yard-forage.png

## American Pipit · Feed as a flock · `Motacillidae.feedTogether` (feedTogether)
Cue: A loose flock walks across a field or beach together, bobbing their tails and picking up insects, then flushes all at once, calling, and circles before landing again.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A loose flock walks across a field together | flock-formation | yes | 🟡 | flock of 15 lands at x 18-33 (2.2 s) and shuffles about 14 units left then right (lead bird 32 to 18 to 36 over 16 s); all fifteen sit in a strip about 15 units wide, overlapping (sheet 5.2-7.8 s: a red mass of takes); not loose, and not walking across |
| 2 | Bobbing their tails | motion | yes | ✅ | lead bird tailAngle 0.34-0.5 pumps at 6.0, 8.5, 10.5 s (same `tailBob` as the single bird) |
| 3 | Picking up insects | motion | no | ✅ | 47 takes on the map, lead bird's at 6.2, 8.47, 10.88, 13.23 s |
| 4 | Then flushes all at once, calling | flock-sync | yes | ❌ | nothing flushes: the lead bird's trace stays on the ground 2.2-16 s and the 13.3-16.2 s burst sheet shows the whole flock still feeding. `feedTogether` is `wait`, `say(call)`, `feedInFlock()` which is `forage()` (Bird.ts:525-540) |
| 5 | Circles before landing again | arc-path | yes | ❌ | no flight after the arrival at 2.2 s |
Verdict: gaps (3)
Tags: flock-sync, circling-soar, flock-formation, takeoff-landing
Fix: Where `Bird.feedTogether` (Bird.ts:525) which calls `feedInFlock()` (Bird.ts:538), and `Anthus.flushCalling` (passageland.ts:777), `Flock.perform` (core/Flock.ts). What: make the Motacillidae override `feedInFlock()` to `forage()` for a fixed 8-10 s and then run a flock flush: every bird takes off together (use the stagger `this.stagger` for 0-0.3 s), calls, flies one loop (`soarCircles(2, center, radius)` at Bird.ts:982 or two `flyTo` legs at alt 15-25) and lands again on the ground near where it started (`groundSpot`). A `leaves` or "returns" variant of the flock behavior already exists for `flyTogether` (Bird.ts:632); copy its shape. Blast radius: `feedInFlock` is overridden by waxwings and others; only a Motacillidae override changes. Effort: L (new flock flush-and-circle helper). Depends on: Anthus.flushCalling fix (shares the circle).
Shares fix with: American Pipit flushCalling, Western Meadowlark/finch/sparrow flocks if their cues also say "flushes together", `Galliformes.flush`
Sheets: AmericanPipit-yard-feedTogether.png, AmericanPipit-yard-feedTogether-burst.png (13.3-16.2 s)

## American Pipit · Flush, calling · `Anthus.flushCalling` (flushCalling)
Cue: Flies up from underfoot with a thin pi-pit and goes off in a deep, bouncing line. The bird often circles high and drops back down some way off.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flies up from underfoot | takeoff-landing | yes | 🟡 | 2.0-2.2 s: it springs off the ground at pitch -0.03, alt 0.96 with speed 21 u/s, flat; sits still for 1.2 s before (wait + lookAround 1 s) so it is not startled |
| 2 | With a thin pi-pit | no-look | no | — | call text only |
| 3 | Goes off in a deep, bouncing line | flight-style | yes | 🟡 | 2.2-3.0 s: alt 0.96, 0.93, 0.40, 0.40, 0.16 (flat, sinking), pitch -0.28 to +0.18, wings open/folded alternately, speed 21-27 u/s; the sheet 2.4-3.0 s shows a level skim; the undulation has no height |
| 4 | Often circles high | circling-soar | yes | ❌ | no climb: flies 23 units at alt below 1 and lands at 26.8 (3.03 s); peak alt 1.28 |
| 5 | Drops back down some way off | takeoff-landing | no | ✅ | lands at x 26.8, 23 units from the start (50.3), 3.03 s |
Verdict: gaps (3)
Tags: flight-style, circling-soar, takeoff-landing
Fix: Where `Anthus.flushCalling` (passageland.ts:777-784), `flyTo(target, { speed: 1.2 })` (Bird.ts:801). What: (a) spring up first: `flyTo({x: pos.x + dir*3, y: 7}, {land:false, speed:1.4})` so the takeoff climbs steeply (pitch about 0.8); (b) the bounce: give the pipit family an undulating `adjustFlightPose` hook or `flyTo` a `bound: 3` option (alt amplitude about 3 units per 0.8 s cycle, up while flapping, down with wings folded) via `FlightProfile.cyclePeriod`, which Anthus sets to 0.8 and `flapDuty 0.55` but the path does not follow; (c) circle: `soarCircles(2.5, {x: pos.x + dir*10, y: 18}, 8)` (Bird.ts:982) before the final `flyTo` land. Blast radius: the undulating path hook would also change every bird with `cyclePeriod`/`flapDuty` flight (woodpeckers, finches), wanted for those with a "bounding flight" cue and unwanted otherwise, so make it a profile flag (`bounding: true`). Effort: M (bounce) + S (circle and climb). Depends on: —
Shares fix with: American Pipit feedTogether (circle), `Galliformes.flush`, finches and woodpeckers "bounding flight" cues (flight-style)
Sheets: AmericanPipit-yard-flushCalling.png

## Western Kingbird · Chase an intruder · `Tyrannus.chaseIntruder` (chaseIntruder)
Cue: Leaves its perch in a steep climb, calling, to chase a bigger bird right out of the territory, then drops back onto the same post. A phoebe or pewee sallies for insects only.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Leaves its perch in a steep climb | motion | yes | ✅ | 3.0-4.3 s: pitch 0.83-0.86, alt 6 to 44 in 1.2 s (6.5 body lengths) |
| 2 | Calling | no-look | no | — | say bubble at 2.9 s |
| 3 | Chases a bigger bird | sequence | yes | ✅ | a crow (about 1.6x longer) flies over from the right; the kingbird dives on its back in repeated passes (pitch ±0.8, 4.5-9.3 s), sheet 4.0-9.0 s |
| 4 | Right out of the territory | sequence | no | ✅ | crow flees left off the scene (frame 9.4 s top left), kingbird stops following at x 31 |
| 5 | Drops back onto the same post | motion | yes | ✅ | 9.3-11.2 s: pitch -0.6, alt 33 to 6, lands on (62, 6) |
| 6 | A phoebe or pewee sallies for insects only | contrast | no | — | statement about other birds |
Verdict: matches
Tags: none
Fix: none
Shares fix with: —
Sheets: WesternKingbird-yard-chaseIntruder.png

## Say’s Phoebe · Dip the tail · `Sayornis.tailDip` (tailDip)
Cue: Sits on a post or low branch and every few seconds sweeps the tail down and back up. A pewee or Empidonax flycatcher holds its tail still, so a flycatcher that wags is a phoebe.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sits on a post or low branch | pose | no | ✅ | on the shrub top (51, 9.2); `['post','shrub']` |
| 2 | Sweeps the tail down and back up | motion | yes | ✅ | trace: tailAngle 0.1 down to -0.3/-0.42 and back, 0.15 s down, 0.2 s up (0.1 s step: 1.1-1.3, 2.3-2.5, 3.7-3.9, 4.7-4.9 s); five dips |
| 3 | Every few seconds | rhythm/timing | yes | 🟡 | dips at about 0.2, 1.3, 2.3, 3.7, 4.7 s: every 1.0-1.4 s, quicker than a few seconds; the interval is `lookAround(0.4-0.9)` plus the 0.35 s dip |
| 4 | Flycatchers that hold the tail still | contrast | yes | — | statement about other birds; no other flycatcher method moves the tail (they only sally) |
Verdict: gaps (1) - minor
Tags: timing
Fix: Where `Sayornis.tailDip` (passageland.ts:929-937). What: `lookAround(rand(0.4, 0.9))` to `lookAround(rand(1.5, 3))` (S), and keep 3-4 dips per run. Blast radius: this method only. Effort: S. Depends on: —
Shares fix with: —
Sheets: SaysPhoebe-yard-tailDip.png

## Say’s Phoebe · Hover over the field · `Sayornis saya.hoverHunt` (hoverHunt)
Cue: Leaves the post and hovers a few feet over short grass, bill pointing down, before dropping or snatching an insect and returning. The Eastern Phoebe and the pewees do not hover.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Leaves the post and hovers | motion | yes | ✅ | 2.8-4.7 s flies from the post (62, 6) to x 21, hovers 4.8-6.0 s (1.2 s), speed 0.7-2.6 u/s |
| 2 | A few feet over short grass | scale/height | yes | 🟡 | hover alt 3.4-4.5 (0.7-0.8 body lengths); a few feet is about 5-7 body lengths (about 30 units); it hovers almost on the grass |
| 3 | Bill pointing down | pose | yes | ✅ | trace 4.8-5.8 s: pitch 0.87, head -0.9 (sheet 5.0-5.8 s bill tilted down at the grass) |
| 4 | Dropping or snatching an insect | motion | yes | ✅ | 6.0-6.3 s pitch -1.07, take "snap!" 6.2 s, grasshopper in bill 6.2-7.2 s |
| 5 | Returns | motion | no | ✅ | 6.4-8.2 s back on (62, 6) |
| 6 | Eastern Phoebe and pewees do not hover | contrast | no | — | statement about other birds |
Verdict: gaps (1)
Tags: dive-height, hover-pose
Fix: Where `SaysPhoebe.hoverHunt` (passageland.ts:978), `yield* this.flyTo({ x, y: 4 }, { land: false })` (line 983). What: raise the hover point to `y: 14` (about 2.6 body lengths, well clear of the grass but still on screen), then `strikeAt({x, y: 0.5}, { speed: 0.8 })` drops from there. Blast radius: this method only (the bluebird `dropHunt` uses `y: 3` in line 672; its cue gives no height). Effort: S. Depends on: —
Shares fix with: Western Bluebird dropHunt (optional), `Buteo.hoverHunt` (raptors.ts:845)
Sheets: SaysPhoebe-yard-hoverHunt.png

## Rough-legged Hawk · Hover over a field · `Buteo lagopus.hoverHunt` (forage)
Cue: Hangs in one spot on rapidly beating wings, tail fanned and head down watching for voles, then slides sideways and hangs again. A Red-tailed Hawk mostly sits and watches, or kites on a steady wind without flapping.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Hangs in one spot | pose | yes | ✅ | 1.9-5.6 s: x 28.6-29.1, alt 15.5-16.5, speed 0.5-2.4 u/s (0.5 body length of wobble) |
| 2 | On rapidly beating wings | rhythm/timing | yes | ✅ | flap sin at 3.9 Hz (8 upstrokes in 2.0 s, `flapRate 3 * 1.3`), wings open; `drawnFlapRate(3.9)` is true to life for a hawk |
| 3 | Tail fanned | pose | yes | ✅ | tailFan 1.0 throughout (`hoverFor` sets 1 when hover < 0.9); the white fan shows in sheet 3.4-9.0 s |
| 4 | Head down | pose | yes | ✅ | head -1.0, pitch 0.8 (nose-up body, head hung down), sheet 2.8-9.0 s |
| 5 | Then slides sideways and hangs again | motion | yes | 🟡 | 5.87-6.13 s: x 29.3 to 32.0 (2.7 units, 0.35 body length) in 0.27 s at pitch -0.47 and speed 16, then hangs at x 32.2 (6.1-9.3 s). A small hop, not a slide of a few body lengths; the second drop target is 3 units either side of the vole |
| 6 | A Red-tailed Hawk mostly sits or kites | contrast | no | — | statement about another bird |
Verdict: gaps (1) - minor
Tags: hover-pose, arc-path
Fix: Where `RoughLeggedHawk.hoverHunt` (passageland.ts:1045-1055), `flyTo({ x: clamp(vole.x + (i ? -1 : 1) * 3, 6, 94), y: 14 }, { land: false, glide: true })` (line 1051). What: widen the slide to about 3 body lengths (`* 3` to `* 9`) and give the slide a level, wings-held-open `glide: true` path at constant y (keep y 16, do not drop to 14); make the pitch stay near 0.2 during the slide. Blast radius: this method only; `Buteo.hoverHunt` at raptors.ts:845 is a separate method. Effort: S. Depends on: —
Shares fix with: Buteo.hoverHunt / kestrel and Osprey hover-and-slide in raptors.ts
Sheets: RoughleggedHawk-yard-forage.png

## Rough-legged Hawk · Hunt from a perch · `Buteo lagopus.perchHunt` (perchHunt)
Cue: Just as often it sits on a pole or a fence post at the edge of a field and drops on a vole from there, like a Red-tailed Hawk.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sits on a pole or a fence post at the field edge | pose | yes | ✅ | 2.0-7.0 s on the dead snag top (32, 34), pitch 0.55, head scans (-0.7 to 0.3); 4.4 body lengths high, a pole |
| 2 | Drops on a vole from there | motion | yes | ✅ | 7.1-8.9 s: pitch -1.0, alt 34 to 0, take at 10.15 s, vole in the feet |
| 3 | Just as often as the hover; like a Red-tailed Hawk | no-look | no | — | frequency/other bird |
Verdict: matches
Tags: none
Fix: none
Shares fix with: —
Sheets: RoughleggedHawk-yard-perchHunt.png

## Northern Saw-whet Owl · Doze on the roost · `Aegolius.dozeRoost` (dozeRoost)
Cue: Round and fluffed with the head sunk into the shoulders, eyes half shut, on a low branch against the trunk. It opens one eye now and then. A screech-owl roosting in the open stretches thin and raises its ear tufts instead.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Round and fluffed | pose | yes | 🟡 | trace 0.4-3.0 s: crouch 0.35, neck 0.5, pitch 0.40 (rest 0.55); body looks hunched forward on the branch, but no puffing: the body ellipse is the same size (close sheet 1.0-2.8 s) |
| 2 | Head sunk into the shoulders | pose | yes | ✅ | neck 0.5, head -0.25 (rest neck 0.95); the head sits down on the shoulders in the close sheet |
| 3 | Eyes half shut | pose | yes | ❌ | the eye is a round yellow dot with a pupil at all times (drawBird.ts:251-254), wide open in every close frame 0.4-4.4 s |
| 4 | Opens one eye now and then | motion | yes | ❌ | no lid exists; the 3.2-4.4 s motion is neck 0.9 and head 0.3 (looking around), not an eye opening |
| 5 | On a low branch against the trunk | scale/height | no | 🟡 | perch (37, 27.3), 5 body lengths up on the snag beside the trunk; the yard has no low branch (branches at y 21-27, snag 34). The bird sits about 2 body lengths out from the trunk |
| 6 | Screech-owl stretches thin instead | contrast | yes | ✅ | the screech-owl `stubPose` here is tall and thin (pitch 1.0); this one stays round |
Verdict: gaps (4)
Tags: wing-pose, stance, scene-object, bill-pose
Fix: Where `Aegolius.dozeRoost` (passageland.ts:1081-1088), `drawBird.ts:251-254` eye drawing, `Pose`/`NumericPose` (Bird.ts:71). What: add a pose value `eyeOpen` (0..1, default 1, `restingPose` sets 1) that the renderer uses as the eye's vertical scale (a half-shut eye is a squashed ellipse, 0.35; shut is a line); dozeRoost does `poseTo({ eyeOpen: 0.35 }, 0.5)` then every 1.5 s `poseTo({eyeOpen: 1}, 0.12)`, hold 0.4 s, back. For "fluffed" add `fluff` (0..1, body ellipse scaled by up to 1.12 and a bumpier outline) or reuse `crouch` + a body scale; move the owl in against the trunk by adding a branch perch near the trunk (a new `'branch'` at x ≈ trunk + 1.5 units, y ≈ 12). Blast radius: `eyeOpen` default 1 changes nothing for others; owls/doves/herons that sleep (grep "sleep|roost|doze" in cues) can then opt in; a `restingPose` change must reset it. Drawing: eye squash/line and a puffed body outline. Effort: M (eye) + M (fluff) + S (perch). Depends on: —
Shares fix with: Megascops.stubPose (eyes to slits), every roosting/sleeping cue (Barn Owl, Great Horned Owl doze, heron roost, shorebird tuck), `Gallus.roost`
Sheets: NorthernSawwhetOwl-yard-dozeRoost.png, close/NorthernSawwhetOwl-yard-dozeRoost-close.png

## Western Screech-Owl · Freeze as a stub · `Megascops.stubPose` (stubPose)
Cue: Pulls the body in tall and thin, raises the ear tufts and closes the eyes to slits, so it looks like a broken branch stub. A saw-whet stays round and fluffed.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Body pulled in tall and thin | pose | yes | ✅ | trace 0.4-3.4 s: pitch 1.0 (rest 0.60), neck 1.45, neckExt 0.8; the close sheet 1.0-3.4 s shows an upright narrow profile |
| 2 | Raises the ear tufts | pose | yes | ✅ | crest 1.0 (0.4-3.4 s): tufts pointing up in every frame |
| 3 | Closes the eyes to slits | pose | yes | ❌ | the yellow eye is a round dot in every frame (drawBird.ts:251-254) |
| 4 | Looks like a broken branch stub | effect | yes | 🟡 | the bird is upright in grey on a branch beside the snag top, but its yellow eye and bill read as a bird; at the 3 s hold it sits still. Partly the missing slits |
| 5 | A saw-whet stays round and fluffed | contrast | yes | ✅ | the saw-whet unit has crouch 0.35 and pitch 0.40 |
Verdict: gaps (2)
Tags: stance, bill-pose
Fix: Where drawBird.ts:251-254 (eyes). What: `eyeOpen` pose value as for the saw-whet (stubPose: `poseTo({ eyeOpen: 0.15 })`). Blast radius and Drawing: as in the saw-whet unit. Effort: M. Depends on: the `eyeOpen` pose value (same fix).
Shares fix with: Aegolius.dozeRoost, all roost/sleep poses
Sheets: WesternScreechOwl-yard-stubPose.png, close/WesternScreechOwl-yard-stubPose-close.png

## Short-eared Owl · Quarter the field · `Asio.quarter` (forage)
Cue: Flies back and forth a few feet above the grass in a loose, wobbling, moth-like flight, tilting from wing to wing, then drops onto a vole. A harrier does the same by day with a white rump and a steadier tilt; a short-eared owl hunts at dusk.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flies back and forth | arc-path | yes | ✅ | 0.5-10.9 s: left from x 62 to 6 (0.5-4.8 s), turns, right to x 39 (4.8-7.2 s); two legs of the four the code asks for (`within` clamp turned it) |
| 2 | A few feet above the grass | scale/height | yes | 🟡 | trace 1.1-4.5 s: alt 2.2-3.3 on a 6.9-unit bird (0.3-0.5 body length); the legs would touch grass; a few feet is about 3-5 body lengths |
| 3 | Loose, wobbling, moth-like flight | flight-style | yes | 🟡 | alt wobble only ±0.5 u, pitch ±0.1, speed 12 u/s, wings flap 2-3 Hz from `flapRate 3`; the sheet 1.2-4.0 s shows a steady skim, mostly in a straight line |
| 4 | Tilting from wing to wing | motion | yes | ❌ | `adjustFlightPose` sets `roll = 0.3 sin(airTime*2.4)` (line 1222), but the renderer only squashes the body by `cos(roll)` (drawBird.ts:326): a 4.5% squash, invisible; both wings flap identically, so no wing is seen lower than the other |
| 5 | Then drops onto a vole | motion | yes | ✅ | 6.1-7.2 s pitch -0.3, alt 4 to 0, take at 8.27 s, vole in the feet |
| 6 | Harrier does the same by day with a white rump; owl at dusk | contrast | no | — | other bird / time of day |
Verdict: gaps (3)
Tags: flight-style, wing-pose, dive-height
Fix: Where `Asio.adjustFlightPose` (passageland.ts:1221-1223), `drawBird.ts:326-352` wing drawing, `Asio.quarter` (line 1225). What: (a) draw the roll: when `p.roll` is nonzero, scale the near wing's span by `1 + 0.8*sin(roll)` and the far wing by `1 - 0.8*sin(roll)` (the far one tilts up, the near one lowers), and tilt the body slightly (`rotate(roll*0.25)`); `Pose.roll` is already in the pose; (b) raise the pass height to y 8-12 (`rand(8, 12)` and `y: 8` start at lines 1228, 1234); (c) loosen the flight: add `0.4*sin(airTime*3.1)` to y and ±0.15 pitch in the same `adjustFlightPose`. Blast radius: `Pose.roll` is set at passeriformes.ts:304 and 306 (a roll for another bird) and by Asio only; drawing roll as wing asymmetry would change those too, wanted if they are true rolls (check them), and the harrier `Circus.quarter` (raptors.ts:383) does not set roll. Drawing: asymmetric near/far wing length, M. Effort: M. Depends on: —
Shares fix with: Circus.quarter (a "steadier tilt": same helper with smaller amplitude), Barn Owl quartering, kites and shearwaters that "tilt/shear" (`roll` cues), passeriformes.ts roll uses
Sheets: ShortearedOwl-yard-forage.png

## Ruffed Grouse · Drum on a log · `Bonasa.drum` (drum)
Cue: Stands upright on a log, stump or post and beats the wings forward and up in accelerating strokes: a slow thump, thump, thump that speeds into a roll like a distant engine starting. The only sound is the air, not the voice.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Stands upright on a log, stump or post | pose | yes | ✅ | 6.8-11.0 s on the fence post (62, 6): pitch 0.55, neck 1.25, tailFan 0.6; frames 7.0-11.0 s |
| 2 | Beats the wings forward and up | motion | yes | ✅ | wings open from 7.8 s, flap swings -1..1; wings visibly raised and fanned in sheet 8.2, 9.4, 9.8, 10.6 s; dust puffs from the post (effect) |
| 3 | Accelerating strokes | rhythm/timing | yes | ✅ | upstroke intervals from the trace: 0.27, 0.23, 0.20, 0.20, 0.13, 0.17, 0.13, 0.14, 0.10, 0.10, 0.10 s (8.2-10.83 s), i.e. 3.7 Hz rising to about 10 Hz |
| 4 | A slow thump, thump, thump to start | rhythm/timing | yes | 🟡 | the first three strokes are only 0.4, 0.27, 0.23 s apart (about 3 Hz), not a slow, separate thump (about one a second); the whole roll lasts 3.2 s |
| 5 | Roll like a distant engine starting | rhythm/timing | yes | 🟡 | the end is a continuous blur at about 10-12 Hz with no distinct drum phase; the 30 fps trace and sheet cannot show it more finely |
| 6 | Only the sound is the air, not the voice | no-look | no | — | sound |
Verdict: gaps (2) - minor
Tags: timing, peck-rhythm
Fix: Where `Bonasa.drum` (passageland.ts:1292-1313), the loop `phase += dt * Math.min(12, 1 + t * 3.5) * TAU`. What: slow the start so the first 3-4 beats are about 0.7 s apart: use a rate curve `rate = 1.4 + 11 * (t/3.2)^3` for 3.2 s (about 1.4 Hz at the start, 12 Hz at the end), or lengthen to 5 s with `rate = 1.2 + 11*(t/5)^2.5`. Keep the dust `next` timer in step with the beats. Blast radius: Bonasa only; the other `drum` methods are woodpecker bills (piciformes.ts:82, yardbirds.ts:50/180/317), separate. Effort: S. Depends on: —
Shares fix with: —
Sheets: RuffedGrouse-yard-drum.png, close/RuffedGrouse-yard-drum-close.png

## Sooty Grouse · Hoot from a conifer · `Dendragapus.boom` (boom)
Cue: Flies up into a conifer, puffs out the neck and hoots five low, muffled notes that are felt more than heard. The bird is hard to spot against the branches, and the sound seems to come from several directions.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flies up into a conifer | motion | yes | ✅ | 2.2-3.0 s pitch 0.98, alt 0 to 22.8 in 0.8 s, onto the conifer branch (21, 22.8); frames 2.4-3.4 s show the foliage |
| 2 | Puffs out the neck | pose | yes | ❌ | `neckExt` goes 1.1 to 1.5 (neck stretches 36%) with `neck 1.1`; nothing inflates, and the male's yellow neck sac (cue of `taxon`) is not drawn: throat colour is dark grey (#3a3c44). Close sheet 3.4-8.4 s: the neck looks like a slightly longer neck |
| 3 | Five low hoots | rhythm/timing | yes | ✅ | beakOpen pulses (0.2) at about 3.4, 4.6, 5.8, 7.0, 8.0 s, five in 5 s, each with a neckExt stretch; the gape is 0.06 rad, hardly visible |
| 4 | Hard to spot against the branches | effect | no | 🟡 | the dark grey bird sits against dark green foliage and reads slightly camouflaged (sheet 3.4-8.4 s); the bird is also centred and framed by the camera, so it is easy to find |
| 5 | Sound from several directions | no-look | no | — | sound |
Verdict: gaps (2)
Tags: bill-pose, effect, head-motion
Fix: Where `Dendragapus.boom` (passageland.ts:1364-1377), `drawBird.ts` head/neck (lines 379-392). What: add a `throatSac` pose value (0..1) and a `Look.sac?: string` colour (Sooty `'#e0a020'` for the male, `undefined` for the female so she shows none); the renderer draws a circle of radius `hr * (0.9 * sac)` at the lower neck, in the sac colour with a thin outline; boom does `poseTo({ throatSac: 1 }, 0.3)` before the hoots and pulses it to 1.2 on each hoot (replacing the `neckExt` stretch). Blast radius: new field only; also usable for Sage-Grouse, prairie-chickens, frigatebird gular and Ruffed Grouse's ruff (separate `ruff` value) if those cues are in the app (grep `sac|pouch|puff`). Drawing: a neck sac circle, M. Effort: M. Depends on: —
Shares fix with: other inflating-throat displays (frigatebird, sage grouse if present), Phasianus.crow (neck)
Sheets: SootyGrouse-yard-boom.png, close/SootyGrouse-yard-boom-close.png

## Ring-necked Pheasant · Crow and whirr · `Phasianus.crow` (crow)
Cue: The male stands tall with the neck stretched, gives a hoarse two-note crow, then beats his wings in a whirring burst. The wings are the surprise: the crow is followed by their sound.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Stands tall with the neck stretched | pose | yes | ✅ | trace 0.3-2.2 s: pitch 0.70 (rest 0.10), neck 1.5, neckExt 1.2; close sheet 0.4-2.2 s |
| 2 | A hoarse two-note crow | rhythm/timing | yes | ❌ | beakOpen 1.0 held once, 0.8-1.3 s (0.4 s), head 0.5: a single gape; the code does `beakOpen: 1`, wait 0.4, `beakOpen 0` once (line 1439-1441). KOR-kok is two notes |
| 3 | Then beats his wings in a whirring burst | motion | yes | ✅ | 1.33-2.2 s (0.9 s) wings open, flap `sin(70t)` about 11 Hz (upstrokes at 0.07-0.1 s intervals), wing blurs in sheet 1.4-2.2 s |
| 4 | The wings come after the crow | sequence | yes | ✅ | gape closes at 1.3 s, wings open at 1.33 s |
| 5 | The sound is a surprise | no-look | no | — | sound |
Verdict: gaps (1)
Tags: bill-pose, timing
Fix: Where `Phasianus.crow` (passageland.ts:1434-1449). What: replace the single gape with two: `beakOpen 1, wait 0.18, beakOpen 0.2, wait 0.06, beakOpen 1, wait 0.3, beakOpen 0` with a small head throw each (head 0.5 to 0.7 to 0.5), about 0.8 s in all, and move `say(call)` to the first gape. Blast radius: Phasianus only. Effort: S. Depends on: —
Shares fix with: other two-note calls (bobwhite, quail "Chi-ca-go") if their methods are single-gape
Sheets: RingneckedPheasant-yard-crow.png, close/RingneckedPheasant-yard-crow-close.png

## Rules questions

1. **Companion bird for the solitaire's chase** (Townsend's Solitaire · Guard a berry tree). The cue's first claim is chasing other birds off the berries; it can't be drawn without a second bird (same pattern as `Tyrannus.chaseIntruder`). Is this the "cannot happen without one" case? If yes, the fix is M; if no, the cue stays at ❌ for its main action.
2. **Impaled prey left behind** (Northern Shrike · Impale prey on a thorn). "Impaled prey left on a thorn is the sign of a shrike" needs the impaled prey to still be on the thorn after the bird goes. The food rule says food is restored when the behavior ends. Allow impaled prey to stay a few seconds after the shrike flies off?
3. **A low perch for the owl** (Saw-whet doze). The yard has no low branch (all at y 21-27). Add a branch perch at about y 10-12 against a trunk, or accept the high one?
4. **Scene occluders** (Lincoln's Sparrow skulk, "stays under the brush"). Hiding a bird behind foreground foliage needs a draw layer in front of the bird, which does not exist. Is a shrub front layer acceptable? The carrion rule (hidden behind cover) suggests it may already exist for the mound: check before asking.
5. **Hover heights that fit the stage** (Say's Phoebe "a few feet", Short-eared Owl "a few feet above the grass"). A few feet is about 5 body lengths for a phoebe and about 3-5 for an owl; both fit (hover at y 14-30, quarter at y 8-12). The Rough-legged Hawk's and bluebird's hovers are fine as they are. Confirm "a few feet" may be drawn at roughly 3-6 body lengths.

## Mechanisms

- **`eyeOpen` pose value** (drawBird.ts:251-254, `Pose`, `restingPose`): half-shut, slit and closed eyes, a blink. Needed by saw-whet doze, screech-owl stub, and every roost or sleep cue (owls, herons, ducks asleep, shorebird tuck). One new numeric pose field, default 1, plus a one-line renderer scale.
- **`tailEdge` look colour** in `drawTail` (drawBird.ts:262): white outer tail feathers for meadowlark, pipit, junco, kingbird, solitaire, towhee; shown more as `tailFan` rises.
- **Wing asymmetry for `roll`** (drawBird.ts:326-352): the pose already has `roll`; drawing it as unequal near and far wings makes tilting and teetering visible for Short-eared Owl, harrier, kites, shearwaters and any `roll` user.
- **`throatSac` pose and `Look.sac` colour**: the Sooty Grouse neck sac, and other inflating-throat displays.
- **Low-flat `strikeAt` approach** (Bird.ts:1885): an `approach: 'glide'` option, or simply preferring low perches in perch hunts, to make a "low swoop" (shrike, kestrel-type perch hunts); same for the high-perch dive from a 34-high snag.
- **Flock flush-and-circle** helper: `feedTogether` for Motacillidae and other flocking ground feeders should end in `flush: takeoff together, call, one loop (soarCircles), land` (Pipit feedTogether and flushCalling, meadowlark/finch flocks).
- **Perch-to-perch hops inside a glean/skulk loop**: gleaners that "work along twigs" (Bullock's Oriole, warblers) call `toPerch` once; calling it per bout moves them along the tree.
- **Item carry kinds**: `carry = 'seed'` for a grass strand (weaveNest); `'grass'` already exists; check other carries of the wrong item when the cue names one.
- **Pace of a drum or hoot**: `Bonasa.drum` starts at about 3 Hz instead of a slow thump; a cubic ramp fixes it.
