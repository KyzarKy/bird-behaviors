# Ledger, batch D (32 units)

Sheets: `notes/anim-audit/sheets/D/` (plain `--all` sheets, seed 1), plus `*-close.png` and two `*-burst.png`. A trace sits beside each.
Sizes (drawn length, stage units; stage top is 51): Bald Eagle 9.35, Osprey 8.05, Belted Kingfisher 6.53, Great Blue Heron 10.69, Glaucous-winged Gull 8.15, Red-tailed Hawk 7.89, Cooper's Hawk 7.22, Northern Harrier 7.62, Turkey Vulture 8.55, Peregrine 7.39, Merlin 6.12, Kestrel 6.05, Barred Owl 7.73, Pygmy-Owl 5.42, Barn Owl 6.79.
Renderer facts used below (checked in `src/render/drawBird.ts`): one generic wing for every species (`drawWing`, line 139: a quadratic blob lifted by `flap`, `span` from `wingSpan`); `pose.roll` only squashes the body vertically by `cos(roll)` (line 326); legs are drawn only when not airborne (line 308), except the trailing legs of `legsTrail` birds (line 334); a carried item hangs from the bill (line 256) or is drawn lengthwise under the belly for feet-carriers (line 371); `wings: 'folded'` works in the air.

## Bald Eagle · Snatch a fish · `Haliaeetus.snatchFish` (forage)
Cue: A long, shallow glide low over the water, feet swung forward at the last second, and the fish is lifted off the surface. The eagle barely gets wet. An Osprey plunges in feet-first with a splash.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Long, shallow glide | motion | yes | 🟡 | 2.3-3.3 s: pitch -0.30, wings open and set (flap 0.12), but it covers only 25 u in 1.1 s starting from a perch 9 u up; alt is under 3 u for about 0.4 s (3.0-3.4 s). Shallow yes, long and low no |
| 2 | Low over the water | scale/height | yes | ✅ | strike at 3.33 s alt 0.57 u (0.06 body lengths) |
| 3 | Feet swung forward at the last second | pose | yes | ❌ | burst 3.2-3.5 s: no legs are drawn in flight; only the fish appears under the belly. Trace pitch +0.2 at 3.33 s, nothing else changes |
| 4 | Fish lifted off the surface | motion | yes | ✅ | burst 3.4-3.7 s: carry 'fish', pitch 0.79, alt 0.6 -> 8.5 u |
| 5 | Barely gets wet | effect | no | ✅ | state stays `air` the whole time (no under/afloat); one small splash burst of 5 at the strike (waterside.ts:99); near wing tip dips under the line in burst 3.3 s |
| 6 | Osprey plunges in feet-first with a splash | contrast | no | — | statement about another bird; graded in the Osprey unit |
Verdict: gaps (2) - feet not shown (ID), glide is short and starts high.
Tags: wing-pose, takeoff-landing, timing
Fix: (a) Where: `Haliaeetus.snatchFish` waterside.ts:85, strike at :98-99. What: add a pose field `feet` (0 tucked, 1 forward) and ease it to 1 over 0.3 s before the strike, back to 0 after the lift. Blast radius: new field, defaults 0, nothing else changes. Drawing: needs legs and talons drawn in flight (drawBird.ts:308 gate `!flying`); draw two short legs reaching forward and down from the belly when `feet > 0`. Effort M (renderer). (b) Approach: change the `flyTo({x: strike.x - dir*22, y: 9})` (line 97) to a low approach height of about 2-3 and use `glide: true` over about 40 u. Effort S. Depends: (a) for the feet.
Shares fix with: Osprey (feet-first), Barred Owl pounce (feet forward), Red-tailed Hawk and Cooper's strikes (feet at the catch).
Sheets: BaldEagle-beach-forage.png, BaldEagle-beach-forage-burst.png (2.8-3.7 s), BaldEagle-beach-forage-close.png, traces beside each

## Bald Eagle · Soar · `Accipitridae.soar` (soar)
Cue: Wide circles without flapping. Note how the wings are held: a Bald Eagle’s are flat as a plank, a Turkey Vulture’s are raised in a V and it teeters.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Wide circles | motion | no | ✅ | 1.0-14.9 s: radius 18 u, swings 28 -> 73 u across, climbing 26 -> 43 u (side view shows each circle as a narrow loop) |
| 2 | Without flapping | motion | no | ✅ | trace 2-14 s: zero flap sign changes |
| 3 | Eagle's wings flat as a plank | pose | yes | 🟡 | `soarCircles` sets flap = 0.25 + 0.45 cos(angle) (Bird.ts:1011), range -0.2..0.7; flap above 0.4 for 35% of frames, below 0.15 for 47%. Sheet 2.2 s and 8.6 s show the wing raised tall, 5.4 s flat |
| 4 | Vulture's raised V and teeter | contrast | yes | — | graded in the Turkey Vulture teeter-soar unit; here it matters because the eagle shows the same raised wing half the time |
Verdict: gaps (1) - the eagle's wing is raised for a third of the circle, so "flat" and "V" are not told apart.
Tags: circling-soar, wing-pose
Fix: Where: `Bird.soarCircles(seconds, center, radius)` Bird.ts:982; the flap formula is line 1011. What: add an options argument `{ wing = 0.12, rock = 0 }` and set `p.flap = wing + rock * sin(t * 3.6)` instead of the bank formula (keep the bank effect only if wanted: it is the source of the half-raised look). `Accipitridae.soar` (waterside.ts:56) passes `wing: 0.12` (edge-on plank: drawWing keeps a minimum thickness, line 142). Blast radius: other callers of `soarCircles`: waterside.ts:473 (gull), raptors.ts:499, 547, 555 (vulture), passeriformes.ts:288 (crow), yardbirds.ts:898. Wanted: each can pick its own wing set; defaults must keep today's look until each is set. Drawing: none for this. Effort S. Depends: none. Pair with the vulture fix (below).
Shares fix with: Turkey Vulture teeter-soar, kettle, sunTogether (surplus bird), Glaucous-winged Gull soar, crow soar.
Sheets: BaldEagle-beach-soar.png (+ yard scene BaldEagle-yard-soar.png), traces beside

## Belted Kingfisher · Plunge from a perch · `Alcedinidae.plungeDive` (forage)
Cue: Sits over the water staring down, bobs its head, then drops headfirst and goes right under. Back on the perch it beats the fish against the wood before swallowing it head first.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sits over the water staring down | pose | no | ✅ | 0.2-2.0 s on the post, head -0.7 (bill angled down), fish drawn at x 66 right under the post |
| 2 | Bobs its head | motion | yes | ✅ | 0.4, 1.0, 1.4 s: neck 0.8 -> 1.3 with a tail flick (tailAngle 0.5), three bobs in 1.8 s |
| 3 | Drops headfirst | motion | yes | ✅ | 2.4-2.6 s: pitch -1.06, alt 6.6 -> 0.7 u, speed 22 -> 35 u/s |
| 4 | Goes right under | motion | yes | ✅ | state `under` 2.63-3.27 s (0.64 s), body at y -0.5; bubbles/splash on sheet 2.8 s |
| 5 | Beats the fish against the wood | motion | yes | ✅ | 4.0-4.7 s: head swings 0.5 <-> -0.9 four times (`subdue`, waterside.ts:232); fish swings down along the post face (sheet 4.0-4.6 s) |
| 6 | Swallows it head first | pose | no | 🟡 | fish is carried by its head from the water (drawn head at the bill, tail hanging), so it is already head first; at 4.8 s head lifts and the fish just disappears. No re-grip step |
Verdict: matches (one minor 🟡).
Tags: head-motion, prey-handling
Fix: none required. Optional: show a quick toss-and-catch before swallowing (`subdue` end, waterside.ts:237); effort S.
Shares fix with: -
Sheets: BeltedKingfisher-beach-forage.png, trace beside

## Belted Kingfisher · Hover and plunge · `Alcedinidae.hoverHunt` (hoverHunt)
Cue: With no perch handy it swings up and hovers 20 to 40 feet over the water, bill pointing straight down at a fish, body nearly vertical, then folds and drops. Compare the hummingbird’s level, effortless hover.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Swings up and hovers | motion | no | ✅ | 0.2-1.2 s climbs to alt 12.4 u, hovers 1.2-6.0 s (x 75.0-75.5) |
| 2 | 20 to 40 feet up | scale/height | yes | ❌ | hover alt 11.6-12.4 u = 1.9 body lengths (size 6.53), only 3 u above the perch it left (9 u). 20-40 ft is about 20-40 body lengths |
| 3 | Bill pointing straight down at a fish | pose | yes | 🟡 | close sheet 2.4-5.0 s: bill about 60 degrees below level (head -1.1 on body pitch 0.76), fish drawn at (75, -4.6) |
| 4 | Body nearly vertical | pose | yes | 🟡 | pitch 0.76 rad (44 degrees up from level), tail fanned and cocked down; "nearly vertical" is about 1.3+ |
| 5 | Folds and drops | motion | yes | 🟡 | 6.0-6.6 s: pitch -1.03, alt 12 -> -1.2 u, speed 27 u/s; but wings stay open and raised (flap 0.98), close sheet 6.4 s shows them spread |
| 6 | Compare the hummingbird's level hover | contrast | no | ✅ | this hover is tilted, tail fanned and bobbing (slop 0.4 u), the hummingbird's is level (pitch 0.45): the contrast is visible |
Verdict: gaps (4) - height, body angle, bill angle, wings not folded.
Tags: hover-pose, dive-height, wing-pose
Fix: (a) Height: `hoverHunt` waterside.ts:219-220 `flyTo({x, y: 12})`; heights in body lengths cannot fit the stage (see Rules questions). Within the stage a hover at 35-40 u is possible. S for the value. (b) Pose: `Bird.hoverFor(seconds, {aim, drift})` Bird.ts:952 sets `p.pitch = 0.45 + (1-h)*0.7` (line 969). Add an option `lean` (pitch override) and pass `lean: 1.25, aim: -0.4` from kingfisher (and Osprey, kestrel). Blast radius: hoverFor callers apodiformes.ts:79-118, forestbirds.ts:520-527, passageland.ts:673/984/1050, passagewater.ts:1037, raptors.ts:53/848/1198, shorebirds.ts:854/1034/1103, waterside.ts:221/491; only those passing `lean` change. Effort M (the tilt option). (c) Fold: `plungeAt` (Bird.ts:1899) could set `p.wings = 'folded'` once pitch < -0.8 (kingfisher, tern, osprey would fold; wanted for kingfisher, wrong for terns that keep wings up? check tern cue). Effort S. Depends: none.
Shares fix with: Osprey hover, Kestrel hover, Barn Owl hang.
Sheets: BeltedKingfisher-beach-hoverHunt.png, BeltedKingfisher-beach-hoverHunt-close.png, traces beside

## Belted Kingfisher · Patrol, rattling · `Megaceryle.patrol` (patrol)
Cue: Flies low and direct along the shore with oddly uneven wingbeats, rattling as it goes. You will hear this bird before you see it.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flies low | scale/height | no | ✅ | 0.4-1.4 s alt 8.4 -> 4.4 -> 6.7 u (0.7-1.3 body lengths) |
| 2 | Direct along the shore | motion | no | ✅ | straight pass post to post, x 66 -> 90 in 1.4 s, one shallow dip |
| 3 | Oddly uneven wingbeats | rhythm/timing | yes | ❌ | flap trace at 1/30 s, 0.27-1.3 s: a pure sine, same period (about 0.4 s, 12 frames) every beat; then a glide. Nothing irregular |
| 4 | Rattling as it goes | no-look | no | — | sound; `say(call, 3)` (waterside.ts:263) draws nothing visible on the sheet |
| 5 | Heard before seen | no-look | no | — | sound |
Verdict: gaps (1) - the ID-critical uneven wingbeat is missing.
Tags: flight-style
Fix: Where: `Bird.flightPose(flapping)` Bird.ts:1033, flap at line 1047 `Math.sin(this.airTime * TAU * drawnFlapRate(f.flapRate))`. What: add a FlightProfile field `flapUneven` (0 to 1) that jitters the phase (phase += uneven * 0.6 * sin(2.7 t) or random stalls of 0.1 s every 3-4 beats). Set on `Megaceryle` (traits.ts FlightProfile; waterside.ts Alcedinidae.flight). Blast radius: none unless set. Drawing: none. Effort M. Depends: none.
Shares fix with: other flap-signature flights (woodpecker undulation, nighthawk, tern) if they need an irregular beat.
Sheets: BeltedKingfisher-beach-patrol.png, trace beside

## Great Blue Heron · Stalk and strike · `Ardeidae.stalk` (forage)
Cue: Wades in slow motion, one foot placed at a time, neck easing forward. Freezes completely. The strike itself is too fast to follow; then the head comes up and the fish goes down whole.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Wades in slow motion | rhythm/timing | yes | ✅ | 3.5-6.0 s: x 60.5 -> 61.8, speed 0.9 u/s (0.08 body lengths/s); three steps each followed by a 2-3 s pause. (The approach to the spot, 0-3 s, walks at 2.6 u/s.) |
| 2 | One foot at a time | motion | no | 🟡 | from code: `moveOnGround` swings both legs in antiphase (`stride`); each step is 1.5 u in 0.35 s; no deliberate lift-and-place. Sheet frames too small to read the legs |
| 3 | Neck easing forward | motion | yes | ✅ | sheet 2.6, 5.8, 8.8 s: head further forward each step (neck 0.75, neckExt 0.8 -> 1.0, pitch 0.1 -> -0.06) |
| 4 | Freezes completely | pose | yes | ✅ | 8.8-10.0 s identical frames (x 63.1, neck 0.73); 10.5-11.9 s neck 0.45 head -0.4 held 1.4 s |
| 5 | Strike too fast to follow | rhythm/timing | yes | ✅ | 11.9-12.0 s: neck 0.45 -> -0.45, head -0.9 in 0.06 s (2 frames), bill to the water, splash |
| 6 | Head comes up | motion | no | ✅ | 12.1-12.6 s neck up to 1.1-1.2 with the fish aloft |
| 7 | Fish goes down whole | motion | no | ✅ | 13.5 s head thrown back 0.7, fish gone (`hold(null)`) |
Verdict: matches (one minor 🟡 on the foot placement).
Tags: ground-gait
Fix: optional S: in `stalk` (waterside.ts:361) lift the leading leg for the step by using `kickNear` in the tween.
Shares fix with: other waders' slow steps
Sheets: GreatBlueHeron-beach-forage.png, trace beside

## Glaucous-winged Gull · Soar · `Laridae.soar` (soar)
Cue: Circles and glides on long, narrow, slightly bent wings. The wing shape separates it from an eagle at any distance.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Circles and glides | motion | no | ✅ | 1.4-12.4 s, radius 15 u, no flapping (flap -0.2..0.7 is the bank formula), alt 28 -> 36 u |
| 2 | Long, narrow, slightly bent wings | pose | yes | ❌ | sheet 1.4-2.6 s: the same broad triangular wing as the Bald Eagle's; one generic wing shape (drawBird.ts:139), only `wingSpan` differs (2.1 vs 2.3). No bend |
| 3 | Wing shape separates it from an eagle | contrast | yes | ❌ | gull and eagle sheets are indistinguishable apart from colour and size |
Verdict: gaps (2) - both ID-critical, one cause.
Tags: wing-pose, circling-soar
Fix: Where: `drawWing(ctx, color, a, b, span, flap)` drawBird.ts:139; `Look` in traits.ts. What: add a `wingShape` look field (`'broad'` default, `'long'`, `'bent'`) and draw the wing as two segments (shoulder to wrist, wrist to tip) with the outer part angled back for `'bent'` and a thinner tapered outline for `'long'`. `Laridae` look (waterside.ts:447) sets `wingShape: 'bent'` and a larger `wingSpan` (about 2.6) so it is clearly longer and narrower than an eagle's plank. Blast radius: all open-wing frames of every bird (default `'broad'` keeps them as now); terns, shorebirds, pelicans, swallows need their own shape later. Drawing: new wing outline needed. Effort L. Depends: none; the Bald Eagle plank fix (soarCircles `wing`) pairs with it.
Shares fix with: Red-tailed Hawk kite (broad rounded), Osprey (kinked wrist), Peregrine (pointed), harrier, Turkey Vulture, any species whose cue names a wing shape.
Sheets: GlaucouswingedGull-beach-soar.png (+ yard), trace beside

## Glaucous-winged Gull · Loaf together · `Bird.roostTogether` (roostTogether)
Cue: Between tides and in rough weather the flock stands together on the beach or a spit, resting, preening and bickering over space.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flock stands together on the beach | pose | yes | ✅ | sheet 1.2-15 s: nine gulls in a tight row at x 33-44 on the upper beach, all facing the same way |
| 2 | Resting | pose | no | ✅ | crouch 0.4, neck lowered 0.25 (Bird.ts:625) held 8-12 s |
| 3 | Preening | motion | yes | ❌ | trace of the first bird 1.4-15 s: pose constant; no preen movement anywhere in the sheet |
| 4 | Bickering over space | motion | yes | ❌ | no lunges, steps or jostling; nobody moves after settling |
Verdict: gaps (2) - the two activities that make it "loafing" are absent; it is a statue row.
Tags: flock-sync, head-motion, companion
Fix: Where: `Bird.roostTogether` Bird.ts:617; the stillness is `yield* this.wait(rand(8, 12))` (line 626). What: replace the wait by a loop that, every 1-3 s, picks an idle: preen (head to the back with `poseTo({head: 1.2, neck: 0.5}, 0.3)` and quick nibbles, or reuse `Bird.preen`), a stretch, or a bicker (neck thrust at the neighbour with `beakOpen` 1, the neighbour leans away by a small `poseTo`). Blast radius: `roostTogether` is listed by shorebirds (shorebirds.ts:33, 214, 326) and waterside.ts:459; all would gain the idle loop (wanted: they roost too, but ones where bickering is wrong should set `bicker: false`). Drawing: preen pose reuses existing head angles; check `drawHead` can show the bill at the back. Effort M. Depends: none. Needs flock mode for the bickering (neighbours exist only there).
Shares fix with: other roost/loaf behaviors (sandpiper and plover roosts, cormorant)
Sheets: GlaucouswingedGull-beach-roostTogether.png (+ yard), trace beside

## Glaucous-winged Gull · Gather over a school of fish · `Laridae.gatherOverFish` (gatherOverFish)
Cue: When a school of small fish is pushed up to the surface, gulls come from all sides and hang over the spot in a noisy, wheeling crowd, each dropping to snatch at the water and climbing again.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A school of small fish is at the surface | effect | yes | ❌ | no fish, boil or ripple drawn anywhere in the sheet (2-10 s); the behavior has no `eats` (waterside.ts:464-469) |
| 2 | Gulls come from all sides | flock-formation | no | 🟡 | 0.4-2.6 s: all nine start on the beach at the left and fly one way to x 61-82; none arrives from the water side |
| 3 | Hang over the spot in a wheeling crowd | pose | yes | ✅ | sheet 3.0-8.0 s: all within x 61-82 u, hovering 0.3-0.8 s between drops (hoverFor), wheeling climbs between |
| 4 | Each drops to snatch at the water | motion | yes | ✅ | trace: dips to alt 0.04-0.19 u at 2.63, 4.17, 5.4, 6.77, 8.17 s (4 drops per bird) |
| 5 | Climbing again | motion | no | ✅ | after each dip alt rises to 4-9 u, toward the middle of the school |
| 6 | Noisy | no-look | no | — | sound |
Verdict: gaps (2) - no fish school drawn (ID-critical: it is what the crowd is about), and arrival from one side only.
Tags: scene-object, flock-formation
Fix: (a) Where: `Laridae.behaviors.gatherOverFish` waterside.ts:464; the plan x0 at :483. What: add `eats: 'baitfish'` so the scene draws the existing baitfish school (same food the eagle uses) at the patch, and move the patch x to the school's site (`mealRange`). Blast radius: food rules require a feeding behavior to take its food: either mark `feeding` and take a fish per drop (`take`), or draw the school as a scene fixture for this behavior only. Effort M; needs an owner decision (see Rules questions). (b) Arrival: `Flock.perform` stagger / start positions from both sides, or have half the flock run `flyTo` from an off-screen edge; effort M. Depends: (a).
Shares fix with: other flock-feeding behaviors that need a shared food (terns, cormorants, murres)
Sheets: GlaucouswingedGull-beach-gatherOverFish.png, trace beside

## Glaucous-winged Gull · Drop a clam on the rocks · `Larus.dropShellfish` (dropShellfish)
Cue: The same trick the crows use, learned independently: carry the clam up, drop it on something hard, follow it down.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Carries the clam up | motion | yes | ✅ | 2.2-3.2 s: clam in the bill, climbs to alt 22 u (2.7 body lengths) |
| 2 | Drops it on something hard | motion | yes | ✅ | released 3.2 s over the rock; falls to the rock top; chips burst there at 4.6 s |
| 3 | Follows it down | motion | yes | ✅ | 3.6-4.27 s: pitch -0.94, lands on the rock at 4.27 s right after the clam lands; then pecks at it (4.57 s) |
| 4 | Same trick as crows, learned independently | no-look | no | — | statement about origin |
Verdict: matches. (Height is 2.7 body lengths where real gulls drop from far higher: stage limit, not graded.)
Tags: dive-height
Fix: none
Shares fix with: Crow drop-on-rocks (same `Bird.dropOnRocks`, Bird.ts:1546)
Sheets: GlaucouswingedGull-beach-dropShellfish.png, trace beside

## Glaucous-winged Gull · Foot-paddle · `Larus.footPaddle` (footPaddle)
Cue: Stands on wet sand at the tideline, or a soaked lawn, and marches rapidly in place. The vibration brings worms, small crabs and sand hoppers to the surface; it steps back and picks them off.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Stands on wet sand at the tideline | pose | no | ✅ | 0.8-2.4 s at x 46, on the tideline; crouch 0.2, head -0.4 |
| 2 | Marches rapidly in place | motion | yes | ✅ | `stride = sin(14 t)` (waterside.ts:545): legs alternate about 2.2 times a second for 1.6 s while x stays 46.1 (trace 0.8-2.4 s) |
| 3 | The vibration brings food to the surface | effect | yes | 🟡 | dust puffs on each stamp (line 550); no animal rises: a crab shows only at the bill, 2.8 s, after the march |
| 4 | Steps back | motion | no | 🟡 | 2.4 s x 46.1 -> 44.5 in 0.25 s (-0.2 body lengths), but after the pecks `this.pos.x = x0` (line 557) snaps it forward again: x 44.5 at 3.2 s, 46 at 4.2 s |
| 5 | Picks them off | motion | yes | ✅ | takes at 2.8, 6.0, 9.0 s, crab in the bill |
Verdict: gaps (2) - the food never visibly rises; a 1.6 u snap at the end of each bout.
Tags: ground-gait, effect
Fix: (a) Where: `Larus.footPaddle` waterside.ts:538-558. Replace the final `this.pos.x = x0` with a `tween` back (S). (b) Show the animal coming up during the march: `this.aimAt(spot)` at the start of the second half of each bout so the prey is drawn at the site (peek-like), or `world.prey` fade in. Blast radius: aimAt is used everywhere; only this call is added. Effort S-M.
Shares fix with: Plover foot-trembling, any other foot-stirring behavior
Sheets: GlaucouswingedGull-beach-footPaddle.png (+ yard footPaddle), trace beside

## Glaucous-winged Gull · Long call · `Larus.longCall` (longCall)
Cue: Head goes down to the feet, then is thrown up and back as the bird trumpets a long series of notes. A territorial announcement, given standing.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Head goes down to the feet | pose | yes | 🟡 | close sheet 0.4-0.6 s: neck -0.3, head -1, pitch -0.2; the head dips to breast height with the bill angled down, not to the feet |
| 2 | Thrown up and back | motion | yes | ✅ | 0.6-1.0 s: neck 1.35, head 0.9, pitch 0.3, bill pointing up and back (close sheet 1.0 s) |
| 3 | Trumpets a long series of notes | rhythm/timing | yes | ✅ | beakOpen 1.0 <-> 0.4 every 0.24 s, seven cycles, 1.0-3.0 s |
| 4 | A territorial announcement | no-look | no | — | purpose |
| 5 | Given standing | pose | no | ✅ | on the rock throughout (alt 3.0, state perch) |
Verdict: gaps (1) - the dip does not reach the feet.
Tags: head-motion, stance
Fix: Where: `Larus.longCall` waterside.ts:564 `poseTo({ neck: -0.3, head: -1, pitch: -0.2 }, 0.3)`. What: bow lower, `neck -0.9, head -1.2, pitch -0.5, crouch 0.2` so the bill ends at the feet (check with `billTip()`). Blast radius: only Larus. Effort S.
Shares fix with: -
Sheets: GlaucouswingedGull-beach-longCall.png, GlaucouswingedGull-beach-longCall-close.png, traces beside

## Osprey · Hover and plunge · `Pandionidae.plungeDive` (forage)
Cue: Flies a slow search line 50 feet over the water, stops and hovers with the bill pointing down, then drops feet-first into a big splash and often goes in to the body. It climbs out, shakes like a dog in midair and carries the fish head-first. A Bald Eagle’s strike is a dry snatch from the surface.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Slow search line 50 feet over the water | scale/height | no | 🟡 | 0.3-1.4 s: one 17 u/s pass at alt 15 u (1.9 body lengths, 50 ft is about 20+); one pass only |
| 2 | Stops and hovers, bill pointing down | pose | yes | ✅ | 1.5-4.0 s: speed ~1-2 u/s, pitch 0.87, head -0.9, tail fanned, wings beating |
| 3 | Drops feet-first | pose | yes | ⛔ | 4.4-5.0 s: `plungeAt` dive pose pitch -1, head 0 (Bird.ts:1909): the bird goes in head and bill first, wings open; no legs are drawn at all (burst 4.6-5.0 s) |
| 4 | Into a big splash | effect | yes | 🟡 | burst 5.0-5.3 s: a small white puff of 12 particles (Bird.ts:~1960), under half a body length |
| 5 | Often goes in to the body | effect | no | ✅ | state `under` 4.7-5.43 s, body at y -1.1 (0.7 s), body drawn under the surface line |
| 6 | Climbs out | motion | no | ✅ | 5.43-6.0 s pitch 0.83, alt 1.3 -> 9 u with the fish |
| 7 | Shakes like a dog in midair | motion | yes | ❌ | 6.0-6.6 s: `p.roll = 0.35 sin(...)` (raptors.ts:58) only squashes the body by cos(0.35) = 0.94; no shake visible on the sheet |
| 8 | Carries the fish head-first | pose | no | 🟡 | fish is in the feet under the belly, rotated 90 degrees (drawBird.ts:371-375); the item's tail triangle is the far end, so by the drawing code the tail leads. Too small to confirm in the close sheet 6.4-7.4 s |
| 9 | Eagle's strike is a dry snatch | contrast | no | — | graded in the Bald Eagle unit |
Verdict: gaps (5) - entry is head-first (contradicts the cue and the contrast with the eagle), no shake, small splash, hover height.
Tags: water-entry, splash, wing-pose, dive-height, prey-handling
Fix: (a) Feet-first entry. Where: `Bird.plungeAt(x, {speed, depth, miss})` Bird.ts:1899; the dive pose is `{pitch: -1, neck: 0.25, head: 0}` (line 1909). What: new option `feetFirst: boolean`; when set, the pose is pitch about -1.3 with wings raised (flap 0.6), head level with the body, and `feet` forward (see eagle fix). `Pandionidae.plungeDive` (raptors.ts:54) passes it. `billWith(dive, ...)` (line 1914) must use the pose that matches (the body drop point is computed from the bill tip, so a feet-first entry needs the foot point instead: add `feetTip()` or just use the body centre). Blast radius: callers passagewater.ts:1038, 1350, shorebirds.ts:1104, waterside.ts:208/222: unchanged unless they pass the flag. Drawing: legs and talons in flight (drawBird.ts:308 gate). Effort L. Depends: the `feet` pose field. (b) Shake: replace `p.roll` with `p.rotation = 0.35 sin()` (whole-body rotation, already drawn; raptors.ts:58). Effort S. (c) Splash: give `plungeAt` a `splash` scale (count 12 -> 30) for the osprey. Effort S. (d) Head-first fish: rotate the feet-carried item the other way (drawBird.ts:373 `ctx.rotate(Math.PI / 2)` -> `-Math.PI / 2` or flip the item) so the head leads; other feet-carriers (hawks, falcons, owls carrying birds) are a shapeless bundle so are unaffected. Effort S.
Shares fix with: Bald Eagle feet, Barred Owl feet, Belted Kingfisher height/tilt, tern/pelican plunges.
Sheets: Osprey-beach-forage.png, Osprey-beach-forage-close.png, Osprey-beach-forage-burst.png (4.4-5.6 s), traces beside

## Red-tailed Hawk · Hunt from a perch · `Buteo.perchHunt` (forage)
Cue: Sits upright and still on a treetop or post for many minutes, head tipped down, then drops on a short glide onto a vole in the grass and mantles over it with the wings spread.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sits upright and still for many minutes | pose | yes | 🟡 | 2.1-7.0 s upright (pitch 0.55) on the pole, but the head turns (lookAround, head -0.2 -> +0.3, 2.4-5.1 s) and the sit is 5 s, not minutes |
| 2 | Head tipped down | pose | yes | ✅ | 5.7-6.9 s: head -0.7, neck 0.6 |
| 3 | Drops on a short glide onto a vole | motion | yes | 🟡 | 7.2-9.0 s: pitch -1.02 (60 degrees), speed 22 u/s, from alt 34 u (4.3 body lengths): a steep dive, not a short glide |
| 4 | Mantles over it with the wings spread | pose | yes | ✅ | 9.0-9.9 s: wings open, flap -0.5 (drooped), crouch 0.5 over the vole; folds at 10.0 s |
Verdict: gaps (2) - dive, not glide; restlessness while perched.
Tags: takeoff-landing, flight-style, head-motion
Fix: Where: `Bird.grab(spot, bites)` (called by perchHunt raptors.ts:179) -> `strikeAt(spot, {land: true, speed: 0.9, hold: Infinity})` Bird.ts:1885 -> `flyTo(target, {land, speed})`. What: pass `glide: true` (an existing `FlyOpts` field, Bird.ts:801) from `grab` through an options argument `grab(spot, bites, {glide})`, so the buteo drops on set wings at a shallow angle. Cue also says "short": a hawk on a 34 u pole means a 34 u glide; lower the perch preference (`ecology.perches` Buteo post only) or accept. Blast radius: grab callers: kite raptors.ts:169 (wants a steep drop, leave), quarter :387, kestrel :849, pounce :941, barn owl :1199; only perchHunt passes the flag. Effort S. Depends: none. For (1) in `perchHunt` replace `lookAround(2.5)` with a hold of the head still (`this.wait`), effort S.
Shares fix with: Barred Owl pounce (glide, mantle), Cooper's low approach
Sheets: RedtailedHawk-yard-forage.png (+ beach), trace beside

## Red-tailed Hawk · Kite on the wind · `Buteo.kite` (kite)
Cue: Hangs almost motionless over one spot on set wings with the tail fanned, riding the breeze and watching for voles, then slides sideways to a new spot. Gulls kite too, but a buteo’s wings are broad and rounded.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Hangs almost motionless over one spot | motion | yes | ✅ | 2.2-5.0 s: x 29.0-29.2, y within 0.5 u |
| 2 | On set wings | pose | yes | ✅ | flap 0.6 +- 0.2 (raptors.ts:161), no sign changes after takeoff |
| 3 | Tail fanned | pose | yes | ✅ | tailFan 1 (orange fan in sheet 2.6-9.2 s) |
| 4 | Watching for voles | pose | no | ✅ | head -0.6 (bill tipped down) |
| 5 | Slides sideways to a new spot | motion | yes | 🟡 | 5.0-6.5 s: x 29 -> 32 (3 u, 0.4 body lengths); "a new spot" is hardly new |
| 6 | Buteo's wings are broad and rounded (vs gull) | contrast | yes | ❌ | one generic wing (drawBird.ts:139); at flap 0.6 it is a tall narrow raised blob, not broad or rounded |
Verdict: gaps (2).
Tags: hover-pose, wing-pose, effect
Fix: (a) Slide: `kite` raptors.ts:149 `slide = ... 3 : -3` -> 8-10. S. (b) Wing shape: `wingShape: 'broad'` look field (see gull soar fix), for Buteo: rounded fingers at the tip, short and wide. L (shared). Depends on the wing-shape work.
Shares fix with: Gull soar (wing shape)
Sheets: RedtailedHawk-yard-kite.png (+ beach), trace beside

## Cooper's Hawk · Ambush dash · `Accipiter.ambushDash` (forage)
Cue: Waits out of sight in the trees, then comes through the yard a few feet off the ground, hugging cover, flushes the small birds from the bush and grabs one, and pops up onto a branch on the far side to eat it. Over in seconds. Compare its size and how twisty the line is with the other accipiter.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Waits out of sight in the trees | pose | yes | ❌ | 0-3.6 s: perched in plain view on a bare pole top at alt 34 u; nothing covers it |
| 2 | Comes through a few feet off the ground, hugging cover | scale/height | yes | 🟡 | 4.0-5.1 s: dives 34 -> 5 u at pitch -0.9 (from 4.7 body lengths up), then 0.4 s at 5-8 u over the bush top. Only the end is low |
| 3 | Flushes the small birds from the bush | effect | yes | ✅ | sheet 4.6 s: two small birds burst out; leaf puff at the strike 5.3 s |
| 4 | Grabs one | motion | no | ✅ | take at 5.3 s, alt 8.5 u (prey in feet) |
| 5 | Pops up onto a branch on the far side | motion | yes | ❌ | 6.37 s lands at x 37, 5 u from where it started (x 32); the strike was at x 52. The perch is on the near side |
| 6 | To eat it | motion | no | ✅ | 6.3-9.4 s four pecks (`eatCatch`) |
| 7 | Over in seconds | rhythm/timing | no | ✅ | dash 3.9 -> 6.4 s (2.5 s) |
| 8 | Size and twistiness vs the other accipiter | contrast | yes | ✅ | Cooper's: length 0.43 vs Sharpie 0.30; legs = 1 (one straight run, no jink) vs Sharpie's `dashLegs` 4, jink 2.5 (raptors.ts:353-356). Cooper's side of the contrast is right |
Verdict: gaps (3) - not hidden, only the last part is low, wrong landing side.
Tags: scene-object, arc-path, takeoff-landing
Fix: (a) Hidden perch: raptors.ts:261 `toPerch()` picks the nearest `branch`/`treetop`; the yard's treetop is a bare pole. Needs foliage in front of one perch (scene-object: a conifer or leafy clump drawn in front of the hawk, see Rules questions) or a perch inside the existing conifer. Effort L. (b) Low approach: after the 0.2 s crouch (line 265), first leg `flyTo({x: perch.x + dir*8, y: mark.y + 1}, {glide: true})` so it drops quickly to cover height, then the runs. Effort S. (c) Far side: replace `yield* this.toPerch()` (line 277) with a perch beyond the mark (`findPerch(kinds, 'far')` exists, used at raptors.ts:548 and waterside.ts:261; add a `beyond: x` filter). Blast radius: `ambushDash` is shared by Sharp-shinned Hawk (same fix wanted); `toPerch` itself unchanged. Effort S-M.
Shares fix with: Sharp-shinned Hawk, Pygmy-Owl dayHunt (dive from high pole), Merlin lowChase (starts too high)
Sheets: CoopersHawk-yard-forage.png, trace beside

## Northern Harrier · Quarter low over the ground · `Circus.quarter` (forage)
Cue: Glides back and forth a few feet above the grass with wings held in a shallow V, rocking from side to side and tipping to look down for voles. No other hawk flies this low and this slowly. It ends in a sudden drop onto one.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Glides back and forth a few feet above the grass | motion | yes | ✅ | 0.9-6.0 s: two passes (x 62 -> 14 -> 46) at alt 2.4-3.2 u (0.35 body lengths), 15 u/s |
| 2 | Wings held in a shallow V | pose | yes | 🟡 | `adjustFlightPose` (raptors.ts:391) sets flap 0.55 only on frames where flap is exactly 0.12, i.e. glide frames: 24 of 178 air frames. The rest are full-amplitude flaps (35 sign changes in 5.9 s, about 3 Hz) |
| 3 | Rocking from side to side | motion | yes | ❌ | `p.roll = 0.25 sin(1.6 t)` (raptors.ts:395) squashes the body by cos(0.25) = 0.97: invisible in every frame of the sheet |
| 4 | Tipping to look down | pose | yes | ❌ | head 0, neck 0.25 through all passes (trace); head goes down only at the strike |
| 5 | No other hawk flies this low and slowly | scale/height | yes | ✅ | alt 2.4-3.2 u and 15 u/s, the lowest and slowest hunt of the hawks here (Cooper's 5-34 u, Red-tail 34 u) |
| 6 | Ends in a sudden drop onto one | motion | yes | ✅ | 6.0-6.6 s alt 4.4 -> 0 in 0.6 s, pitch -0.4, mantle at 6.6 s |
Verdict: gaps (3) - the V is mostly lost to flapping, no rocking, no tipping.
Tags: wing-pose, flight-style, head-motion
Fix: Where: `Circus.adjustFlightPose` raptors.ts:391 (runs after `flightPose` every air frame) and `Bird.quarterOver` Bird.ts:2122. What: (1) `quarterOver` flies its passes with `glide: true` (FlyOpts exists) so wings are set between turns; the harrier then keeps `flap = 0.55 + 0.2 sin(0.9 t)` (rocking drawn by the wing lift, since `roll` does not show) while low; (2) in `adjustFlightPose` also set `p.head = -0.6` when `pos.y < 6` and speed is low. Replace `p.roll` by the flap rock (or implement roll in drawBird: shear the wing and body outline). Blast radius: `quarterOver` callers: Turkey Vulture carrionSearch raptors.ts:522 (V and set wings wanted), Barn Owl quarterSearch :1194 (buoyant flapping wanted: pass `glide: false`). Effort M. Depends: none.
Shares fix with: Turkey Vulture teeter-soar (rock by wing lift), Barn Owl (head tipped), Bald Eagle plank
Sheets: NorthernHarrier-yard-forage.png (+ beach), trace beside

## Turkey Vulture · Find carrion · `Cathartidae.carrionSearch` (forage)
Cue: Low, slow passes back and forth, then it drops a short way off and walks the last few steps. It finds food by smell, which few birds can do.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Low, slow passes back and forth | motion | yes | 🟡 | 0.8-3.6 s: alt 7-7.7 u (0.9 body lengths) at 16-26 u/s; but each turn climbs to 12-19 u and loops (sheet 2.4-2.8, 3.2, 4.4-5.6 s) before the drop |
| 2 | Drops a short way off | motion | yes | ✅ | 4.8-5.7 s: from alt 18 u, pitch -1.0, lands at x 89.7, carrion at x ~92 |
| 3 | Walks the last few steps | ground-gait | yes | 🟡 | 6.0-6.8 s: x 89.7 -> 91.0 (1.3 u, 0.15 body lengths), 2.5 u/s: about one step |
| 4 | Finds food by smell | no-look | no | — | sense (no head-down sniff is drawn; none required) |
Verdict: gaps (2) - weak walk, climbing loops between passes.
Tags: arc-path, ground-gait, timing
Fix: (a) Walk: raptors.ts:527 `at - dir * 4` -> `at - dir * 8`. S. (b) Loops: `quarterOver` (Bird.ts:2122) makes `flyTo` turn at each end with the bird's turn radius; flying the passes at constant height with a wider turn (or reversing the pass without a climb: lower `flyTo` curve) avoids the climb. M. Blast radius for (b): Barn Owl (same helper).
Shares fix with: Harrier, Barn Owl (quarterOver)
Sheets: TurkeyVulture-yard-forage.png (+ beach), trace beside

## Turkey Vulture · Teeter-soar · `Cathartidae.teeterSoar` (teeterSoar)
Cue: Circles low on wings held up in a V, rocking from side to side as if unsteady and almost never flapping. Two-toned underwings: dark wing linings, silvery flight feathers. An eagle holds its wings flat.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Circles low | scale/height | no | 🟡 | 2.0-15 s alt 22 -> 34 u (2.5-4 body lengths), only slightly lower than the eagle's 26-43 |
| 2 | Wings held up in a V | pose | yes | 🟡 | flap range -0.2..0.7, above 0.4 for 44% of frames, identical to the eagle. `adjustFlightPose` (raptors.ts:535) raises the wing only when flap == 0.12, which `soarCircles` never leaves (Bird.ts:1011) |
| 3 | Rocking from side to side | motion | yes | ❌ | `p.roll = 0.3 sin(1.7 t)` (raptors.ts:539): squashes the body by cos(0.3) = 0.955; nothing visible in 2-15 s |
| 4 | Almost never flapping | motion | no | ✅ | zero sign changes in flap 2-15 s |
| 5 | Two-toned underwings | pose | no | 🟡 | `look.underwing` (#a9a49d) is used for the far wing only, behind the body at 80% alpha (drawBird.ts:388); the near wing is plain dark; no lining/flight-feather split on one wing |
| 6 | An eagle holds its wings flat | contrast | yes | ❌ | eagle and vulture sheets show the same raised-wing cycle (see Bald Eagle soar) |
Verdict: gaps (5) - the unit's whole point (V, teeter, contrast with the eagle) is not told.
Tags: circling-soar, wing-pose
Fix: Where: `Bird.soarCircles` Bird.ts:982 (flap at :1011) and `Cathartidae.teeterSoar` raptors.ts:498. What: the `{wing, rock}` option described for the Bald Eagle soar: `wing: 0.6, rock: 0.25` at about 0.6 Hz gives a constant V that visibly tips (the wing lift swings 0.35-0.85 each side of the V); remove the useless `roll` in `adjustFlightPose` :539. Two-tone: draw the wing in two bands (`underwing` colour for the trailing half) in `drawWing` when `look.underwing` is set (drawBird.ts:139). Lower the soar height (`y: 22` -> 14) so it reads as low. Blast radius: the `wing/rock` option is per call; `Cathartidae.adjustFlightPose` also affects the vulture while hovering/gliding in `quarterOver` and kettle (wanted V). Drawing: a two-band wing for the underwing. Effort M. Depends: none.
Shares fix with: Bald Eagle soar (plank), kettle, sunTogether surplus, Northern Harrier V/rock
Sheets: TurkeyVulture-beach-teeterSoar.png (+ yard), trace beside

## Turkey Vulture · Spread wings in the sun · `Cathartidae.sunWings` (sunWings)
Cue: Perched with both wings held wide open and the back to the sun, motionless for many minutes, usually on a bright morning after rain or fog. No hawk or eagle does this.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Perched | pose | no | ✅ | on the post, 0-6.7 s |
| 2 | Both wings held wide open | pose | yes | ❌ | `openWings` (raptors.ts:507-514): wings 'open' with flap 0.2: close sheet 1.2-6.0 s shows a hunched bird with a dark fan (tailFan 0.8, pitch 0.7) at the left; the wing is an edge-on sliver (lift = span*sin(0.24), clamped to 0.1 span) |
| 3 | Back to the sun | pose | no | — | there is no sun in the scene, so no orientation to show |
| 4 | Motionless for many minutes | rhythm/timing | yes | 🟡 | 1.0-6.0 s completely still (trace constant: pitch 0.7, fan 0.8), 5 s rather than minutes |
| 5 | No hawk or eagle does this | contrast | no | — | statement about other birds |
Verdict: gaps (1) - ID-critical: the spread wings are not drawn.
Tags: wing-pose, stance
Fix: Where: `Cathartidae.openWings` raptors.ts:507 `poseTo({flap: 0.2, tailFan: 0.8, pitch: 0.7}, 0.6)`. What: the real pose has the wings held out and down; in the side view show them as both wings drooped open: `flap: -0.75` for the near wing and a mirrored far wing; drawWing needs a second wing at a different lift. Add a pose field `wingSpread` (0..1) that draws the far wing at the same lift but offset forward 15% and lower alpha, and a hook that stops the flap oscillation. Cheapest form: `flap: 0.95` (raised full) for a clear spread-wing silhouette held for 5 s, which reads as held because nothing moves. Blast radius: `openWings` also drives sunTogether (raptors.ts:558); other 'open wings on a perch' behaviors (cormorant dry-wings, divers.ts:747 `dryWings`) use the same drawing. Drawing: second wing optional. Effort S (value) or M (second wing). Depends: none.
Shares fix with: sunTogether, cormorant wing-drying (divers.ts `dryWings`), anhinga
Sheets: TurkeyVulture-beach-sunWings.png, TurkeyVulture-beach-sunWings-close.png (+ yard), traces beside

## Turkey Vulture · Kettle on a thermal · `Cathartidae.kettle` (kettle)
Cue: A group circles together on rising warm air, birds at different heights all turning the same way.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A group circles together on rising air | flock-formation | yes | ✅ | sheet 3.0-13.8 s: the nine birds loop as one clump over x 16-47 u, with radii 10-18 u |
| 2 | Birds at different heights | scale/height | yes | ❌ | sheet 3.0-13.0 s: all birds in one horizontal stack at the top of the frame. Code asks for `y: 18 + rank * 4` (raptors.ts:547) but `soarCircles` clamps to the flock room (`box.y`) and climbs every bird to `box.y[1]` (Bird.ts:982-1004) |
| 3 | All turning the same way | motion | yes | ✅ | every bird advances `angle` by the same sign (Bird.ts:1000); no counter-rotation visible in the sheet |
Verdict: gaps (1) - heights.
Tags: flock-formation, circling-soar
Fix: Where: `Cathartidae.kettle` raptors.ts:543 and `Bird.soarCircles` Bird.ts:982-1004 (`center.y` is clamped into the box; climb target `box.y[1]`). What: when a flock room (`box`) exists, spread the birds through the room's height by rank: `y0 = box.y[0] + (rank / (flockSize-1)) * (box.y[1]-box.y[0])` and climb only to `y0 + 0.2*room`, never to the top for everyone. Blast radius: other flock soars through `soarCircles` (sunTogether surplus raptors.ts:555; crows/gulls in flock); wanted. Effort M. Depends: none. Respect the fixed 2x flock frame (the heights stay inside the room).
Shares fix with: sunTogether surplus birds
Sheets: TurkeyVulture-beach-kettle.png (+ yard), trace beside

## Turkey Vulture · Spread wings at the roost · `Cathartidae.sunTogether` (sunTogether)
Cue: Several birds sit on the same snag or treetop in the morning, each with its wings held wide open to the sun, before any of them leaves to soar.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Several birds sit on the same snag or treetop | flock-formation | yes | ✅ | sheet 2.8-11.4 s: three vultures on the left snag top (x 1-13 u, `perchInRows(..., 3, 1)`) with more on neighbouring perches |
| 2 | In the morning | no-look | no | — | time of day |
| 3 | Each with its wings held wide open | pose | yes | ❌ | same `openWings` as sunWings (raptors.ts:558): hunched birds with a fanned tail, no spread wings visible (sheet 4.4-9.0 s) |
| 4 | Before any of them leaves to soar | sequence | no | 🟡 | the bird without room circles for 6 s (raptors.ts:555) while the others hold their pose (sheet 4.4-9.0 s, two birds circling at the top); the surplus bird ends on the ground at x 27 (event 11.37 s air -> ground) |
Verdict: gaps (2).
Tags: wing-pose, flock-formation, takeoff-landing
Fix: (a) wing pose: the `openWings` fix above. (b) Surplus bird: instead of `soarCircles` then `toPerch` (raptors.ts:554-556), land on the nearest free perch or on the ground beside the group and open its wings there. Effort S. Blast radius: only this behavior.
Shares fix with: sunWings
Sheets: TurkeyVulture-beach-sunTogether.png (+ yard), trace beside

## Peregrine Falcon · Stoop · `Falconidae.stoop` (forage)
Cue: Climbs, then folds the wings and falls at a small bird in a steep dive with a hard pull-out. How high it starts is the clue: a Peregrine from far above, a Merlin from a low rise, a kestrel from a hover only a few feet up.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Climbs | motion | no | ✅ | 1.2-2.4 s pitch 0.96, alt 9 -> 42 u |
| 2 | Folds the wings | pose | yes | ❌ | 3.0-3.6 s: `wings: 'open'`, flap -0.89 -> 0.12 -> 0.71 (still flapping) through the dive; the sheet shows the wings out. Only folded when perched |
| 3 | Falls in a steep dive | motion | yes | 🟡 | pitch -0.58 to -0.51 (30 degrees), speed 54 -> 86 u/s (11 body lengths/s); `flightPose` caps pitch at 0.7 * atan2 (Bird.ts:1037) |
| 4 | Hard pull-out | motion | yes | ✅ | 3.9 s pitch -0.51 -> +0.56 in 0.3 s, alt 4 -> 20 u, speed 74 -> 54 |
| 5 | How high it starts is the clue (Peregrine far above) | scale/height | yes | ✅ | peak alt 43.5 u (5.9 body lengths), the highest of the three; Merlin `stoopHeight` 14, kestrel 8 (raptors.ts:762, 830) |
| 6 | Merlin from a low rise, kestrel from a hover a few feet up | contrast | no | — | other species; graded in their own units |
Verdict: gaps (2) - wings not folded, dive angle moderate.
Tags: dive-height, wing-pose, arc-path
Fix: Where: `Falconidae.stoop` raptors.ts:660, `strikeAt(mark, {speed: 2.8, hold: Infinity})` Bird.ts:1885, `flightPose` Bird.ts:1033. What: add a `fold` option to `strikeAt`/`flyTo` (sets a bird field `diving`) that makes `flightPose` use `wings = 'folded'`, `tailFan 0`, and lifts the pitch cap to -1.35 (`clamp` at line 1037); the stoop uses a steeper approach (start x only 8-10 u from the mark, not 20 u). Blast radius: `strikeAt` callers: ambushDash raptors.ts:275, lowChase :783, dayHunt :1130, Bird.grab :2160, Falconidae.stoop: only the stoop sets `fold`. Folded wings already draw (drawBird.ts:405). Effort M. Depends: none.
Shares fix with: Merlin lowChase (not a stoop, but needs its own fix), kingfisher/tern dives (folded entry)
Sheets: PeregrineFalcon-beach-forage.png (+ yard), trace beside

## Merlin · Low chase · `Falco columbarius.lowChase` (lowChase)
Cue: Streaks across open ground a few feet up on rapid, shallow wingbeats, following every jink of a small bird, with no ambush and no cover. A Sharp-shinned Hawk waits hidden and comes through trees; the Merlin runs the prey down in the open.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Streaks across open ground a few feet up | scale/height | yes | ❌ | 2.7-4.0 s: starts from the pole at alt 34 u and dives at pitch -0.98 (speed 49 u/s); below 5 u only for 0.3 s (3.6-3.9 s). Reads as a stoop |
| 2 | Rapid, shallow wingbeats | rhythm/timing | yes | 🟡 | flap alternates sign about every 0.1 s (rapid, Merlin `flapRate` 7, `flapDuty` 0.9) but at full amplitude (+-1) |
| 3 | Following every jink of a small bird | motion | yes | ❌ | two straight `flyTo` legs (raptors.ts:780-782); x rises monotonically 32 -> 52 u over 3.0-4.0 s; the prey (flock) never changes course the bird follows |
| 4 | No ambush, no cover | contrast | yes | 🟡 | waits on a visible pole (nothing hides it) so "no cover" holds, but "perch then dive" is the shape of an ambush |
| 5 | The Merlin runs the prey down in the open | motion | yes | ❌ | the whole chase is 1.0 s in a line; take at 4.0 s |
| 6 | Sharp-shinned waits hidden and comes through trees | contrast | no | — | other species |
Verdict: gaps (4).
Tags: arc-path, flight-style, takeoff-landing, companion
Fix: Where: `Merlin.lowChase` raptors.ts:773-789. What: (1) start the chase from the lowest perch (`post` only) and add a first `flyTo` at `y: 2.5` right out of the take-off; (2) replace the two straight legs by 4-5 alternating legs with +-1.5 u height and direction changes that track a drawn small bird: the prey animal needs a moving drawn target (`world.prey` follows a scripted zigzag path; the flock food already draws small birds). Blast radius: `strikeAt` and the prey table in drawFood.ts: new moving-prey feature would be shared by Cooper's Hawk and Sharp-shin dashes. Drawing: a drawn small bird fleeing (reuse the flock birds' glyph). Effort L. Depends: none. A cheaper version: S for (1) and a zigzag in the Merlin's own path.
Shares fix with: Cooper's Hawk (low approach), Sharp-shinned Hawk (jinks), Peregrine (separate)
Sheets: Merlin-yard-lowChase.png, trace beside

## American Kestrel · Hover-hunt · `Falco sparverius.hoverHunt` (hoverHunt)
Cue: Hangs in one spot 30 feet up, head steady and tail fanned, wings beating fast, then slides down in steps and drops onto a vole or grasshopper. Hovering over open ground is the field mark. A hawk soars or kites on set wings, and a kestrel flaps the whole time.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Hangs in one spot 30 feet up | scale/height | yes | 🟡 | 2.0-3.0 s alt 13.8 -> 11 u = 2.3 body lengths (size 6.05); 30 ft is about 30+ body lengths, not drawable in the stage. Position holds (x 29.0-29.1) |
| 2 | Head steady | pose | no | ✅ | head -1 constant through the hover |
| 3 | Tail fanned | pose | yes | ✅ | tailFan 1 (orange fan visible, sheet 2.4-5.4 s) |
| 4 | Wings beating fast | rhythm/timing | yes | ✅ | flap strobing at `drawnFlapRate(6*1.3)` throughout 2.4-5.6 s |
| 5 | Slides down in steps | motion | yes | 🟡 | 2.4-5.6 s alt 13.6 -> 4.9 at a steady -2.8 u/s: `hoverFor(1.2, {drift: y -3})` x 3 (raptors.ts:848) runs one smooth descent, no stops |
| 6 | Drops onto a vole | motion | yes | ✅ | 5.6-6.1 s pitch -1.09, alt 4.9 -> 0, mantle at 6.1 s |
| 7 | Hovering over open ground is the field mark | no-look | no | — | statement |
| 8 | A hawk kites on set wings, a kestrel flaps the whole time | contrast | yes | ✅ | this hover is continuously flapping; the Red-tailed kite is set-winged |
Verdict: gaps (2) - height (stage), no steps.
Tags: hover-pose, dive-height, timing
Fix: (a) Steps: raptors.ts:848 replace the drift with `drift: {y: -3}` applied over only the first 0.3 s of each `hoverFor`, i.e. an option `driftSeconds` on `hoverFor` (Bird.ts:952, `k = min(1, t/hold)` at line 966 -> `min(1, t/driftSeconds)`). Blast radius: hoverFor callers listed in the kingfisher hoverHunt unit; default unchanged. Effort M. (b) Height: S value change within stage limits (Rules questions).
Shares fix with: Belted Kingfisher / Osprey hover heights, hummingbird (driftSeconds)
Sheets: AmericanKestrel-yard-hoverHunt.png, trace beside

## American Kestrel · Pump the tail · `Falco sparverius.tailPump` (tailPump)
Cue: Perched on a wire or post, it bobs its tail up and down every few seconds with a small head bob, scanning the grass below. A Red-tailed Hawk on the same post sits stiff.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Perched on a wire or post | pose | no | ✅ | on the fence post |
| 2 | Bobs its tail up and down | motion | yes | ✅ | close sheet 0.2, 1.2, 2.2, 3.3, 4.5, 5.4 s: tail swings from the cocked rest to -0.5 and back (tailFan 0.3), clearly visible |
| 3 | Every few seconds | rhythm/timing | yes | 🟡 | six pumps 1.0-1.3 s apart (waits 0.3-0.9 s + 0.35 s motion): faster than "every few seconds" |
| 4 | A small head bob | motion | no | ✅ | head -0.5 <-> -0.2 with each pump |
| 5 | Scanning the grass below | pose | no | ✅ | head down (-0.2..-0.5) |
| 6 | A Red-tailed Hawk sits stiff | contrast | no | — | other bird |
Verdict: matches (rhythm a little fast).
Tags: timing
Fix: S: raptors.ts:859 `wait(rand(0.3, 0.9))` -> `rand(1.5, 3)` so it is every few seconds.
Shares fix with: -
Sheets: AmericanKestrel-yard-tailPump.png, AmericanKestrel-yard-tailPump-close.png, traces beside

## Barred Owl · Pounce from a perch · `Strigiformes.pounce` (forage)
Cue: Sits motionless, stares down at a vole in the grass, then drops without a sound on spread wings with the feet thrust forward, and mantles over it. Normally a dusk and night hunt; shown here in daylight.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Sits motionless | pose | no | ✅ | 0-3.0 s on the branch; only a brief head turn (lookAround) |
| 2 | Stares down at a vole | pose | yes | ✅ | 2.2-3.0 s head -1, pitch 0.3, neck 0.3 |
| 3 | Drops on spread wings | motion | yes | 🟡 | 3.2-4.8 s: pitch -0.89, alt 27 -> 1.4 u, wings open but flapping (flap -0.99 <-> 0.87 about 1.3 Hz); silent glide is not shown |
| 4 | Feet thrust forward | pose | yes | ❌ | no legs are drawn in flight (drawBird.ts:308); sheet 4.0-4.6 s shows no feet |
| 5 | Mantles over it | pose | yes | ✅ | 5.0-5.8 s wings open (flap -0.5), crouch 0.5 over the vole |
| 6 | Without a sound; dusk and night | no-look | no | — | sound / time of day |
Verdict: gaps (2) - feet, flapping on the drop.
Tags: takeoff-landing, wing-pose, flight-style
Fix: Where: `Strigiformes.pounce` raptors.ts:935 -> `Bird.grab(spot)` Bird.ts:2160 -> `strikeAt`. What: (1) `grab` option `{glide: true}` (shared with the buteo fix) so wings are set on the drop; (2) `feet` pose field and a `strikeAt` hook that eases `feet` forward over the last 0.4 s and back after the landing (eagle fix). Blast radius: grab callers (Buteo, Circus, kestrel, barn owl); the `feet` pose is per call. Drawing: legs in flight, as for the eagle. Effort M (feet) / S (glide). Depends: `feet` drawing.
Shares fix with: Bald Eagle feet, Osprey feet-first, Red-tailed Hawk (glide), barn owl strike
Sheets: BarredOwl-yard-forage.png, trace beside

## Barred Owl · Swivel the head · `Strigiformes.headSwivel` (headSwivel)
Cue: The body stays put while the head turns far around, up to 270 degrees, and tilts or bobs to line up a sound. Owls cannot move their eyes, so this is how they look.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The body stays put | pose | yes | ✅ | x, alt and pitch (0.65) constant for 2.3 s |
| 2 | The head turns far around, up to 270 degrees | motion | yes | ❌ | close sheet 0.4-1.2 s: neck 1.45, head 1.0, neckExt 1.15 only tips the head up and back; the face never turns away from the viewer and there is no way to draw it (no head yaw in `Pose`) |
| 3 | Tilts or bobs to line up a sound | motion | yes | 🟡 | 1.4-1.8 s: two quick dips (head 0.4 -> -0.3, neck 1.1 -> 0.9), small |
| 4 | Owls cannot move their eyes | no-look | no | — | fact |
Verdict: gaps (2) - the defining motion is not drawable with the current head.
Tags: head-motion
Fix: Where: `Pose` (Bird.ts:~65) and `drawHead` drawBird.ts:151; `Strigiformes.headSwivel` raptors.ts:925. What: new pose field `headTurn` (-1..1, 0 forward, 1 = turned 270 degrees to look behind): the head ellipse narrows (scale x by cos(headTurn * PI)), the bill and eye slide to the far side and, past 0.5, the face disc is hidden (back of the head) before the face reappears on the other side. `headSwivel` eases `headTurn` 0 -> 1 over 0.7 s, holds, bobs `head` +-0.3, then returns. Blast radius: new field defaults 0; `lookAround` could use small turns later (every bird). Drawing: new head states (face-away, back of head). Effort L. Depends: none.
Shares fix with: Barn Owl and Pygmy-Owl `lookAround`, owls in general; nightjar? no
Sheets: BarredOwl-yard-headSwivel.png, BarredOwl-yard-headSwivel-close.png, traces beside

## Barred Owl · Hoot · `Strigidae.hoot` (hoot)
Cue: Upright on a branch, leaning forward with the bill opening for each note. The rhythm names the species: a Barred Owl’s eight or nine notes in two phrases against a Great Horned Owl’s five deeper ones. Really a dusk-to-night behavior, shown in daylight.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Upright on a branch | pose | no | ✅ | on the branch, pitch 0.85 |
| 2 | Leaning forward | pose | no | ❌ | pitch rises from 0.65 to 0.85 (more upright, `hoot` raptors.ts:970) and head +0.25 tips the bill up; no forward lean |
| 3 | Bill opening for each note | motion | yes | ✅ | beakOpen 0.6 for 0.12 s per note, nine opens counted (0.40, 0.97, 1.53, 2.10, 3.13, 3.70, 4.27, 4.83, 5.40 s); small on this owl's short bill (close sheet) |
| 4 | Barred Owl: eight or nine notes in two phrases | rhythm/timing | yes | ✅ | nine notes: 4 then 5, gaps 0.57 s within a phrase and 1.03 s between (hootGaps raptors.ts:1024) |
| 5 | Great Horned Owl's five deeper notes | contrast | no | — | other species (its `hootGaps` has five notes) |
| 6 | Dusk-to-night behavior | no-look | no | — | time of day |
Verdict: gaps (1) - lean; the rhythm (ID-critical) matches.
Tags: stance, bill-pose
Fix: Where: `Strigidae.hoot` raptors.ts:970 `poseTo({ pitch: 0.85, neck: 1.1 }, 0.3)`. What: lean forward with `pitch 0.35, neck 0.8` and dip `head -0.2` on each note instead of +0.25. Blast radius: all Strigidae (Barred, Great Horned, Pygmy hooting?) which is wanted. Effort S.
Shares fix with: -
Sheets: BarredOwl-yard-hoot.png, BarredOwl-yard-hoot-close.png, traces beside

## Northern Pygmy-Owl · Daytime dash · `Glaucidium.dayHunt` (forage)
Cue: Perched in the open at the top of a conifer, in full daylight, until it launches on a fast, undulating dash after a songbird. Chickadees and nuthatches scold it, which is often how it gets found.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Perched in the open at the top of a conifer | pose | no | 🟡 | 0-3.7 s perched in the open on the bare pole top (alt 34 u); a conifer is drawn elsewhere in the scene, not used |
| 2 | In full daylight | no-look | no | — | light |
| 3 | A fast, undulating dash | motion | yes | ✅ | 3.9-5.1 s: speed 20-37 u/s (about 6 body lengths/s), pitch -0.7..-0.8, wings alternate folded/open (`restPose: 'folded'`, flapDuty 0.5, cyclePeriod 0.8), path rises and falls (sheet 5.8-8.4 s trails) |
| 4 | Chickadees and nuthatches scold it | no-look | no | — | sound (mobbing birds would be companions; none drawn) |
Verdict: matches (one minor 🟡).
Tags: companion
Fix: optional S: let the owl use the conifer top as its perch (`perches: ['treetop']` picks the pole); needs the conifer registered as a perch. No fix for the scolding (Rules questions).
Shares fix with: -
Sheets: NorthernPygmyOwl-yard-forage.png, trace beside

## Northern Pygmy-Owl · Flick the tail · `Glaucidium.tailFlick` (tailFlick)
Cue: The tail jerks up and down every few seconds while the owl sits still and stares. A hunting owl, usually in good light; a small owl with a long, cocked tail that is not flicking is probably something else.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The tail jerks up and down | motion | yes | ✅ | close sheet 3.6 and 4.6 s: tail fans up (tailAngle 0.9, fan 0.4) in 0.1 s and drops in 0.08 s; flicks at 0.07, 1.43, 3.57, 4.57, 6.1 s |
| 2 | Every few seconds | rhythm/timing | yes | ✅ | gaps 1.4, 2.1, 1.0, 1.5 s (a little quick) |
| 3 | While the owl sits still and stares | pose | no | 🟡 | `lookAround` between flicks turns the head (head -0.3..+0.13, close sheet), so it is not fixed on one stare |
| 4 | A small owl with a long, cocked tail that is not flicking is probably something else | contrast | no | ✅ | resting tail is cocked (`tailCock` 0.2, raptors.ts:1096) and drawn so; no flick unless this behavior runs |
Verdict: matches (one minor 🟡).
Tags: head-motion
Fix: optional S: in `tailFlick` (raptors.ts:1120) replace `lookAround(rand(0.6, 1.4))` with `wait` and one slow head turn.
Shares fix with: -
Sheets: NorthernPygmyOwl-yard-tailFlick.png, NorthernPygmyOwl-yard-tailFlick-close.png, traces beside

## Barn Owl · Quarter low, then drop · `Tytonidae.quarterSearch` (forage)
Cue: Pale and ghostlike, it floats slowly back and forth a few feet over open ground with the head tipped down, listening for voles, hangs for a moment, then drops. Wingbeats are silent and buoyant, unlike a hawk’s. Normally a dusk and night hunt; shown here in daylight.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Pale and ghostlike | pose | no | ✅ | white face, buff back and pale underparts (look data) |
| 2 | Floats slowly back and forth a few feet over open ground | motion | yes | ✅ | 0.6-9.0 s: alt 3.0-5.3 u (0.5-0.8 body lengths), speed 9.7 u/s, two passes plus turns |
| 3 | Head tipped down, listening | pose | yes | ❌ | head 0 and neck 0.25 during all passes; the head is down only in the hang (9.6-10.6 s, head -1) |
| 4 | Hangs for a moment | motion | yes | ✅ | 9.6-10.6 s hover: speed 2.5 u/s, pitch 0.94, tail fanned |
| 5 | Then drops | motion | yes | ✅ | 10.8-11.4 s pitch -1.07, alt 2.3 -> 0, then mantle |
| 6 | Wingbeats silent and buoyant, unlike a hawk's | rhythm/timing | yes | 🟡 | flap is a regular full-amplitude sine (about 1.1 Hz, +-0.99), the same as a hawk's; "silent" is sound; "buoyant" (slow, deep, with glides) is not distinguished |
Verdict: gaps (2).
Tags: head-motion, flight-style
Fix: Where: add `Tytonidae.adjustFlightPose` raptors.ts (new override of the hook `Bird.adjustFlightPose`, used by Circus at :391): when `pos.y < 6` set `p.head = -0.6`; for the buoyant stroke give `Tytonidae` `flight.flapRate` a lower value (3 vs 4) and `flapDuty` 0.4 so beats alternate with glides. Blast radius: Tytonidae only (Barn Owl is its only species here). Effort S. Depends: none.
Shares fix with: Northern Harrier (tipping to look down)
Sheets: BarnOwl-yard-forage.png, trace beside

## Rules questions
1. Heights that cannot fit. Kingfisher hover (20-40 ft is about 30 body lengths), Osprey hover (50 ft), Kestrel hover (30 ft), Peregrine stoop ("far above"), clam drop, kettle spread. At body-length scale these are 100-250 u, the stage top is 51 u and the flock frame is fixed at 2x. Options: (a) accept stage-limited heights and say so, (b) allow the camera to follow a tall hover (a one-bird camera already follows), (c) rescale just the hover/stoop heights (a stated "art scale"). Affects: Belted Kingfisher hoverHunt, Osprey forage, Kestrel hoverHunt, Peregrine stoop, Glaucous-winged Gull dropShellfish.
2. A hiding place for the ambush. Cooper's Hawk "waits out of sight in the trees": needs a perch drawn behind foliage (a new scene object or the conifer used as cover) so it is not visible until it dashes. Also the Sharp-shinned Hawk, and Pygmy-Owl "top of a conifer". Affects: Cooper's Hawk ambushDash, Northern Pygmy-Owl dayHunt.
3. Drawn companions. Pygmy-Owl "chickadees and nuthatches scold it", Merlin "following every jink of a small bird" (needs a drawn fleeing bird the hawk follows). Current rule: companions only when strictly necessary. Is a fleeing prey bird part of the food (the flock is already drawn as prey) or a companion? Affects: Merlin lowChase, Pygmy-Owl dayHunt.
4. A school of fish for the gull crowd. `gatherOverFish` has no `eats`, so nothing is drawn. Should it name the existing baitfish food (and take a fish per drop), or stay a pure flock display with a drawn surface boil? Affects: Glaucous-winged Gull gatherOverFish.
5. A sun in the scene. "Back to the sun" (vulture sunWings, sunTogether) has no meaning without one; skip the claim, or add a sun to the sky? Affects: Turkey Vulture sunWings, sunTogether.
6. Durations: "many minutes" (perch hunt, sun-bathing). The animation shows 5 s; confirm this stays a compression.

## Mechanisms
- `feet` pose in flight (new `Pose.feet` plus legs drawn when airborne, `drawBird.ts:308`): Bald Eagle snatch, Osprey feet-first, Barred Owl pounce, and any hawk, falcon or owl strike that names the feet. L.
- `soarCircles` `{wing, rock}` options (Bird.ts:982/1011): flat plank (eagle), V (vulture), rocking by wing lift (vulture, harrier, kite). Replaces the unused `roll`, which is invisible in the renderer (`drawBird.ts:326`, only squashes by cos(roll)); any behavior that sets `roll` (harrier, vulture, Osprey shake) should switch to `rotation` or flap swing. S-M.
- Per-species wing shape (`Look.wingShape`, `drawWing` drawBird.ts:139): gull (long, narrow, bent), buteo (broad, rounded), Osprey (kinked), falcons (pointed); two-tone underwing for vultures. L, shared by every cue that names a wing shape.
- `grab(spot, bites, {glide})` and `strikeAt` `fold` option (Bird.ts:1885/2160): set-winged glide drop (buteo, owl), folded steep dive (stoop). S-M. Also lift the `flightPose` pitch cap (Bird.ts:1037).
- `hoverFor` options `lean` (body angle) and `driftSeconds` (Bird.ts:952): nearly-vertical kingfisher/Osprey hover, stepped slide of the kestrel. M.
- `plungeAt` `feetFirst` and `splash` scale (Bird.ts:1899): Osprey. L (feet drawing).
- `Pose.headTurn` (head yaw, `drawHead` drawBird.ts:151): owl swivel; `lookAround` of every bird could then turn rather than tilt. L.
- `quarterOver` `glide`/`head` (Bird.ts:2122) and a `Tytonidae.adjustFlightPose` override: harrier V and tipping, barn owl head tipped, vulture set wings. M.
- `roostTogether` idle loop (Bird.ts:617): preen, stretch, bicker for every loafing flock (gulls, shorebirds, cormorants). M.
- `flapUneven` flight-profile field (Bird.ts:1047): irregular beat for the kingfisher's patrol; reusable for other cues with a named rhythm. M.
- Flock soars spread by rank within the fixed room (`soarCircles` with `box`): kettle, sunTogether surplus. M.
- Far-side perch for the ambush landing (`findPerch(... 'far')` plus a `beyond` filter): Cooper's and Sharp-shinned. S-M.
