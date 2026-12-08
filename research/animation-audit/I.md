# Ledger, batch I (33 units: loons, grebes, cormorants, water-passage birds)

All sheets are in `notes/anim-audit/sheets/I/` (plain `--all`, scene `beach`, seed 1; extra `-close`, `-burst`, `-s<N>` files named per unit). Only the beach scene exists for these birds.
Sizes (drawn length, stage units; stage top is 51): Common Loon 9.17, Pacific Loon 8.41, Horned Grebe 6.6, Western Grebe 8.36, Pied-billed 6.6, Double-crested Cormorant 9.17, Pelagic 8.65, American Coot 6.92, Ancient Murrelet 6.05, Common Tern 6.6, Greater Scaup 7.34, White-fronted Goose 8.75, Shoveler 7.51, Jaeger 7.39, Phalarope 5.5, Ruddy 6.92, Snipe 6.19.
Facts used throughout: `drawBird` draws legs only when the bird is on the ground (`drawBird.ts:308`, not afloat, not airborne); `wings` is `'folded' | 'open'` and an open wing is one profile lobe whose angle is `flap` (about +0.9 up, -0.9 hanging down, `drawBird.ts:139`); the trace follows only the first bird of a flock.

## Common Loon · Take off and fly · `Gaviiformes.fly` (fly)
Cue: A long pattering run across the water, wings beating, before it lifts. Then fast, straight flight with the neck stretched out, a slight hump over the shoulders and the big feet trailing behind the short tail.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A long run across the water before it lifts | motion | yes | 🟡 | 0.0-1.4 s: runs 14 u (1.5 body lengths) at 9.9 u/s, 1.4 s, pitch 0.14 -> 0.39; short for "long" |
| 2 | Pattering: feet slapping the surface | motion | yes | ❌ | `stride` is animated but legs are not drawn afloat; only one splash burst at the end of the run (1.4-1.8 s frames show 3-5 droplets) |
| 3 | Wings beating during the run | motion | no | ✅ | 0.2-1.4 s: wings open, flap -0.97 .. +0.99 about 5 beats/s |
| 4 | Fast flight | rhythm/timing | no | ✅ | 2.2-2.6 s: 18-24 u/s (2.6 body lengths/s), 4.1 beats/s |
| 5 | Straight flight | motion | no | 🟡 | at lift-off (1.6 s) `facing` flips +1 -> -1 and it flies back over its own run, 18 u, arcs to 7.4 u and lands 4.6 u from where it started (3.1 s); run direction `x < 75` and flight direction `x < 76` disagree once the run passes 76 |
| 6 | Neck stretched out | pose | no | ✅ | trace neck 0.2, neckExt 1.15 (adjustFlightPose); close sheet 2.0-2.6 s, neck and bill level, long |
| 7 | Slight hump over the shoulders | pose | no | ❌ | close sheet 2.0-2.6 s: back is a smooth oval; nothing drawn as a hump |
| 8 | Big feet trailing behind the short tail | pose | yes | ❌ | `legsTrail` draws one thin leg-colored stroke (`drawBird.ts:334`); in the close sheet 2.0-2.8 s no feet or legs are visible behind the tail |
Verdict: gaps (5)
Tags: `takeoff-landing`, `ground-gait`, `flight-style`, `arc-path`, `effect`
Fix: (a) Where: `patter()` helper `divers.ts:13`, `function* patter(b: Bird, runUp: number)`; callers `Gaviiformes.fly` 67, `Podicipediformes.fly` 299, `Suliformes.fly` 658, `Phalacrocoracidae.cross` 767. What: make it return its direction and have the callers fly that way (`const dir = yield* patter(...)`), lengthen `runUp` for loons (14 -> about 24, 2.5 body lengths), and add a splash puff every 0.15 s along the run instead of one at the end. Blast radius: all three orders; wanted. Effort S. (b) Feet: `drawBird.ts:308` draw the legs when `afloat && Math.abs(p.stride) > 0.05 && p.wings === 'open'` (feet slapping the surface), and in `drawBird.ts:334` draw a small foot (short line across the end, like the ground legs, `drawBird.ts:318`) at the trailing leg tip. Blast radius: every afloat bird that sets `stride` while wings are open (coot patter, murrelet scurry, Western Grebe rush, Suliformes patter); wanted. Effort M. (c) Hump: a `Look.hump` field drawn as a bump on the back outline; low value, skip unless owner wants it (ID rank low). Depends on: none.
Shares fix with: Horned Grebe fly, Double-crested Cormorant fly (water start), coot/murrelet patter units, Western Grebe rush
Sheets: CommonLoon-beach-fly.png, CommonLoon-beach-fly-close.png, traces beside each

## Common Loon · Peer and dive · `Gaviidae.peerDive` (forage)
Cue: Rides low with the face laid flat in the water, looking for fish. Then it slides under, usually with no leap and hardly a ripple, and stays down far longer than a grebe or a duck, coming up a long way off. Compare how long each loon stays down.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Rides low | pose | no | 🟡 | trace crouch 0, pitch -0.1 while looking; the loon floats at the same height as any swimming bird (no `sink` at the waterline) |
| 2 | Face laid flat in the water, looking for fish | pose | yes | ✅ | 2.0-3.0 s: head -1.3, neck 0.1, held 1.2 s before each dive; sheet frames 2.4 s and 3.0 s show the bill and face pointed into the water |
| 3 | Slides under with no leap | motion | yes | ✅ | 3.07 s: afloat -> under with peakAlt 0 (leap 0); forward roll pitch -0.23 -> -0.87 over 0.3 s |
| 4 | Hardly a ripple | effect | no | ✅ | one 4-droplet burst going under, one 3-droplet burst coming up (same as grebes: no contrast drawn) |
| 5 | Stays down far longer than a grebe or duck | rhythm/timing | yes | ✅ | under 3.07-6.73 s = 3.7 s; Horned Grebe 1.6 s, coot 1.6 s, scaup 3.0 s (diveTime 3.5 vs 1.6-2.4) |
| 6 | Comes up a long way off | scale/height | yes | ❌ | surfaces at x 83.37 after going under at 81.01: 2.4 u (0.26 body lengths); with food in the scene `diveUnder` swims to the fish and ignores `diveSpan` 12 |
| 7 | Compare how long each loon stays down | contrast | no | 🟡 | Pacific 2.8 s / Common 3.5 s / Red-throated 2.2 s `diveTime` in code; sheet measures: Common 3.7 s under, Pacific 3.0 s (see Pacific unit); visible but only on separate runs |
Verdict: gaps (2)
Tags: `swim-pose`, `dive-under`
Fix: Where: `Bird.diveUnder` `Bird.ts:1116`, `protected *diveUnder(seconds: number, dx: number, leap = 0)`. What: when the bird is a long-range diver, pick the food's catch point from the fish school farther along (`catchPoint(from.x + dx, ...)` uses the nearest fish): add an option `{ range }` or a species field `diveRange` (loon about 14 u, grebe about 5) that biases the chosen fish and the fish's spawn point; the hunt site is the data in `food.ts`, so a loon should spawn/aim at a school 10-14 u off. `peerDive` already passes `diveSpan` 12 but it only applies without food. Blast radius: the 10 callers (cormorants, grebes, coots, scaup, murrelets, Brant, etc.); only divers with a `diveSpan` set would change. Effort M. Rides low: add `sink` pose field used by `drawBird` to lower the body below the waterline (also needed by Horned Grebe sinkLow, Pied-billed forage); Effort M. Depends on: `sink` shared with sinkLow.
Shares fix with: Horned Grebe sinkLow, Pied-billed Grebe forage (sink); every diveUnder caller (range)
Sheets: CommonLoon-beach-forage.png (+ trace)

## Pacific Loon · Feed together · `Gaviidae.feedTogether` (feedTogether)
Cue: Small groups feed together, dipping the head to look underwater before diving after small fish.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Small groups | scale/height | no | 🟡 | sheet: "flock of 9"; ecology `flockSize` is 3 so the flock setting exceeds the loon's real group (cap ~30 is by rule) |
| 2 | Dip the head to look underwater | pose | yes | ✅ | trace 2.0-2.8 s, 7.5-9.5 s: head -1.3 neck 0.1, held 0.8 s before each dive (peekTime 0.8) |
| 3 | Then dive after small fish | motion | yes | ✅ | 2.8 s afloat -> under; fish taken at 4.7 s and 11.5 s; 36 takes on the map |
Verdict: matches
Tags: none
Fix: none. Note: the flock stacks heavily in the frames (9 birds in about 8 u), which hides the head-dips; a looser spread (`rowSpot`/box width) would show them.
Shares fix with: Cormorant feedTogether
Sheets: PacificLoon-beach-feedTogether.png (+ trace)

## Horned Grebe · Take off and fly · `Podicipediformes.fly` (fly)
Cue: Grebes fly only when they must. A long patter over the surface on lobed feet, then fast, whirring flight low over the water with the neck stretched, a hunched look and the feet trailing. White secondaries show in flight on some.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A long patter over the surface on lobed feet | motion | yes | 🟡 | 0.0-1.0 s: 8.9 u run at 8.5 u/s (1.35 body lengths), then a 0.3 s stop (1.0-1.3 s, crouch 0.48) before lift-off; no feet drawn, one splash at 1.3 s |
| 2 | Fast, whirring flight | rhythm/timing | no | ✅ | 1.4-2.4 s: 8.3 beats/s, 17-25 u/s |
| 3 | Low over the water | scale/height | no | 🟡 | peakAlt 7.3 u (1.1 body lengths) on a 1.2 s arc that lands at the stage edge (x 94); a hop, not a low line |
| 4 | Neck stretched | pose | no | ✅ | neck 0.2, neckExt 1.25 |
| 5 | Hunched look | pose | no | 🟡 | head -0.2 on a stretched neck; no hunch (back stays the same round oval) |
| 6 | Feet trailing | pose | no | ❌ | same one-stroke leg as the loon, not visible (close not needed: frames 1.8-2.2 s show nothing behind the body) |
| 7 | White secondaries show in flight on some | effect | no | ❌ | Horned Grebe `look` sets only `wing: '#34373a'`; `wingBar`/`underwing` unset, wing is all dark (sheet 1.6-2.2 s). Real Horned Grebe has white secondaries |
Verdict: gaps (5)
Tags: `takeoff-landing`, `flight-style`, `effect`, `wing-pose`
Fix: Shared patter/feet fixes as the Common Loon unit. White secondaries: `HornedGrebe.look` `divers.ts:~410`, add `wingBar: '#f4f4f2'` (field exists, `traits.ts:151`, drawn `drawBird.ts:401`) or `underwing`; Effort S, blast radius one species (RedNeckedGrebe/Western would need their own data). Low flight: `Podicipediformes.fly` `divers.ts:299` uses `flyOver` whose midpoint rises to `3 + span*0.2`; pass a lower midpoint for these (new `flyOver` option `rise`); Effort S. Depends on: patter fix (Loon unit).
Shares fix with: Common Loon fly
Sheets: HornedGrebe-beach-fly.png (+ trace)

## Horned Grebe · Leap and dive · `Podicipedidae.leapDive` (forage)
Cue: A quick glance below, then a forward jump that arches the body out of the water and a head-first plunge after a small fish. The dive is short and the bird comes up not far away. A loon slips under with no arch and stays down longer.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A quick glance below | pose | no | ✅ | 1.6-2.2 s: head -1, neck 0.3, held 0.2-0.5 s |
| 2 | A forward jump | motion | yes | ❌ | 2.07-2.3 s: x 81.01 -> 81.01; the jump is straight up (`diveUnder` leap = `sin(pi t) * leap`, no x term) |
| 3 | That arches the body out of the water | motion | yes | 🟡 | peak 0.95 u (0.14 body lengths) at 2.27 s with pitch -0.05 -> -0.83 as a rigid rotation; barely clears the surface, no curved back |
| 4 | Head-first plunge | motion | yes | ✅ | 2.3 s entry pitch -0.89, head down |
| 5 | Dive is short | rhythm/timing | no | ✅ | 2.3-3.9 s = 1.6 s under (loon 3.7 s) |
| 6 | Comes up not far away | scale/height | no | ✅ | surfaces 1.8 u from entry (0.27 body lengths) |
| 7 | A loon slips under with no arch and stays down longer | contrast | no | ✅ | loon 3.7 s under, no hop (peakAlt 0) vs grebe 1.6 s with 0.95 u hop; contrast exists in numbers, weak in frames |
Verdict: gaps (2)
Tags: `dive-under`, `arc-path`, `takeoff-landing`
Fix: Where: `Bird.diveUnder` `Bird.ts:1116` forward roll tween (`this.pos.y = leap * Math.sin(Math.PI * t) - 0.3 * t; p.pitch = -0.9 * t`). What: add forward travel `this.pos.x += facing * leap * 1.5 * t` and a pitch arc (up to +0.4 at the top, then -0.9) so the bird arches; raise `diveLeap` 1.1 -> about 2 (0.3 body lengths) for the genus. Blast radius: every caller passing `leap > 0` (cormorant 0.5, coot 0.4, murrelet 0.2, grebes, sea ducks via `diveLeap`); the forward travel must not move the bird past `lo/hi`; wanted. Drawing: none. Effort M. Depends on: none.
Shares fix with: Cormorant fishDive (hop), coot forage (small jump), Aythya/seaduck diveLeap, Pied-billed (needs leap 0, unchanged)
Sheets: HornedGrebe-beach-forage.png (+ trace)

## Horned Grebe · Sink low · `Podicipedidae.sinkLow` (sinkLow)
Cue: Squeezes the air out of its feathers and settles until the back is awash and only the neck and head show, then swims along that way. A grebe can ride high like a duck or low like a periscope.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Squeezes the air out and settles lower | motion | yes | ✅ | 0.0-0.9 s: crouch 0 -> 0.8, body eases down; close sheet 0.0 s vs 1.2 s, white belly line sinks |
| 2 | Until the back is awash, only neck and head show | pose | yes | 🟡 | close sheet 1.2-6.0 s: the flank and back are still above the water; only the belly sinks by about a third of the body depth. No frame shows just the neck and head |
| 3 | Then swims along that way | motion | yes | ✅ | 0.9-4.8 s crouch held 0.8 while it moves 7.9 u at 2 u/s |
| 4 | Can ride high like a duck or low like a periscope | contrast | no | 🟡 | high/low both exist (crouch 0 at 0 s vs 0.8); the periscope extreme is not reached |
Verdict: gaps (2)
Tags: `swim-pose`, `stance`
Fix: Where: `Podicipedidae.sinkLow` `divers.ts:364` sets `crouch: 0.8`; the renderer maps crouch to a lowered body only (`Bird.frame`). What: a `sink` pose field (0-1) that moves the waterline up the body: in `drawBird`, when afloat, clip the body at `pos.y + body height * (1 - sink)`, so at `sink: 0.9` only neck and head show; neckExt up to 1.2 as now. Blast radius: nothing until set; also serves Loon forage, Pied-billed forage, cormorant swim pose. Drawing: needs the new clip (not drawable today: the waterline is drawn by `drawWorld` over a fixed bird offset). Effort L. Depends on: none.
Shares fix with: Pied-billed Grebe forage, Common Loon peerDive (rides low), Double-crested Cormorant fishDive (swims low)
Sheets: HornedGrebe-beach-sinkLow.png, HornedGrebe-beach-sinkLow-close.png (+ traces)

## Western Grebe · Raft together · `Podicipedidae.raftTogether` (raftTogether)
Cue: In winter the flock rests together on open water.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The flock rests together on open water | pose | yes | ✅ | flock of 9 gathered into one 8-12 u wide cluster by 3.0 s, crouch 0.3 neck 0.7, held to 15 s with no movement (trace 3-15 s) |
| 2 | In winter | no-look | no | — | season is a scene filter, nothing to see |
Verdict: matches
Tags: none
Fix: none. The long white necks cross in the 0.6-2.2 s frames while the birds converge; fine.
Shares fix with: coot bunchUp (same `raftTogether`)
Sheets: WesternGrebe-beach-raftTogether.png (+ trace)

## Western Grebe · Rushing display · `Aechmophorus.rush` (rush)
Cue: Rises upright, neck arched, and runs across the surface with the feet slapping and a wake behind, then dives. A pair does it side by side in perfect step. Nothing else on the bay runs on water like this.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Rises upright | pose | yes | ✅ | 0.0-0.4 s: pitch 0.12 -> 0.55, neck 1.3 |
| 2 | Neck arched | pose | yes | 🟡 | neck 1.3, head 0.3: the neck is a straight stalk tilted up in the sheet (0.6-2.4 s), no S curve |
| 3 | Runs across the surface | motion | yes | ✅ | 0.6-2.6 s: 14 u (1.7 body lengths), speed up to 9.5 u/s |
| 4 | Feet slapping | motion | yes | ❌ | `stride` animates, but afloat birds draw no legs (`drawBird.ts:308`); frames 1.0-2.4 s show the body plowing, the belly in the water, no feet |
| 5 | A wake behind | effect | yes | 🟡 | splash bursts of 1 droplet with probability 0.25 per frame: a scatter of dots behind (1.0-2.6 s), no wake line |
| 6 | Then dives | motion | no | ✅ | 2.73 s afloat -> under, 2.2 s under |
| 7 | A pair side by side in perfect step | contrast | yes | ❌ | one bird only |
| 8 | Nothing else on the bay runs on water like this | contrast | no | — | statement about other birds (coot patter and loon patter exist but are different) |
Verdict: gaps (4)
Tags: `ground-gait`, `effect`, `companion`, `stance`, `splash`
Fix: Where: `Aechmophorus.rush` `divers.ts:496`. What: (a) feet and wake: the shared afloat-feet drawing (Loon fly fix b); raise the body so the belly clears the water while running (`pitch 0.55` plus a `lift` pose field, or `pos.y = +0.3`) and use a continuous splash stream with a trailing line (`world.burst('splash', ..., 3)` every frame at the feet); Effort M. (b) arched neck: a `neckArch` pose field adding a curve in the neck path (`Bird.frame` neck points, `drawBird` neck stroke); Effort L. (c) pair: needs a second Western Grebe drawn in the `party` list running in step (`flyOther`-style path, `Bird.ts:2081`); Effort L. Depends on: afloat feet drawing for (a); rules question for (c).
Shares fix with: Fulica.patter, Synthliboramphus.scurry, Gaviiformes fly (feet)
Sheets: WesternGrebe-beach-rush.png (+ trace)

## Pied-billed Grebe · Sink out of sight · `Podilymbus.leapDive` (forage)
Cue: No leap. The body settles lower and lower as it squeezes air out of its plumage, until only the head is above water, then it goes straight down after a small fish and comes up close by, often near cover. Most other grebes jump.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | No leap | motion | yes | ✅ | 2.93 s afloat -> under with peakAlt 0 (diveLeap 0); no perch/air state |
| 2 | Body settles lower and lower | motion | yes | ✅ | 1.5-2.7 s: crouch 0 -> 0.8 over 1.1 s, again 7.5-8.4 s and 13.2-14.4 s before each dive |
| 3 | Until only the head is above water | pose | yes | 🟡 | crouch 0.8 only lowers the belly about a third (see Horned Grebe sinkLow close sheet); back and flank stay above water in frames 2.2 s, 8.4 s |
| 4 | Goes straight down | motion | no | ✅ | 2.93-3.3 s: pitch -0.17 -> -0.88, x moves 0.2 u |
| 5 | Comes up close by | scale/height | no | ✅ | surfaces 1.8 u from entry (5.5 s, 11.4 s, 17.2 s) |
| 6 | Often near cover | scene | no | ❌ | no vegetation at the dive spot on the beach sheet (frames 4.6-8.4 s: open water over the eelgrass bed) |
| 7 | Most other grebes jump | contrast | no | ✅ | this one has leap 0, Horned/Western have 1.1 |
Verdict: gaps (2)
Tags: `swim-pose`, `stance`, `scene-object`
Fix: sink: same `sink` field as Horned Grebe sinkLow (`Podilymbus.leapDive` `divers.ts:575` poseTo `{ crouch: 0.8 ... }` -> `{ sink: 0.9 }`). Cover: only if the owner wants a reed clump in the beach water (scene-object, Effort L, not ID). Depends on: `sink`.
Shares fix with: Horned Grebe sinkLow
Sheets: PiedbilledGrebe-beach-forage.png (+ trace)

## Double-crested Cormorant · Take off and fly · `Suliformes.fly` (fly)
Cue: From the water it pattering-runs on the surface, flapping hard. From a post it just drops and flaps. In flight the neck is stretched out and the wingbeat is steady and fast, with no gliding bursts like a gull.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | From the water: pattering run, flapping hard | motion | yes | 🟡 | the default run starts on the rock perch (0.27 s perch -> air in seeds 1-6), so this branch is not on the sheet; code `patter(this, 8)`: 0.94 s, 8 u (0.9 body lengths), same helper as the loon. The Pelagic/vFlight sheets also start from the perch |
| 2 | From a post it just drops and flaps | motion | yes | 🟡 | 0.0-0.4 s: crouch 0.43 then springs up and forward, alt 3.0 -> 3.9 u (rises, does not drop); the bird flies level at 4-7 u |
| 3 | Neck stretched out in flight | pose | no | ✅ | neck 0.3, neckExt 1.1; frames 0.6-1.8 s |
| 4 | Steady, fast wingbeat | rhythm/timing | yes | ✅ | 4.6 beats/s, amp 0.99, only 5% of frames near zero flap |
| 5 | No gliding bursts like a gull | contrast | yes | ✅ | flap trace continuous 0.4-2.2 s; no wings-set intervals |
Verdict: gaps (2)
Tags: `takeoff-landing`, `ground-gait`
Fix: Drop from a perch: in `Bird.fly` / `Suliformes.fly` (`divers.ts:658`), after perch take-off let the bird fall first: `yield* this.flyTo({ x: this.pos.x + dir * 2, y: this.pos.y - 2 }, { land: false, speed: 0.5 })` before the level leg; Effort S, blast radius Suliformes only. The water branch needs a way to start the run afloat: the owner's test is `afloat`, not changeable by a sheet; to see it, run `fly` after `forage` (note for the sheet tool: `--start=afloat`). Depends on: patter fix.
Shares fix with: Gaviiformes.fly, Podicipediformes.fly (patter), vFlight/skimLow (start)
Sheets: DoublecrestedCormorant-beach-fly.png (+ trace); seeds 2-6 as `-s2` .. `-s6` checked for the perch start

## Double-crested Cormorant · Dive for fish · `Phalacrocoracidae.fishDive` (forage)
Cue: Swims low with the bill tilted up, gives a small forward surge and a hop, then goes under. Compare a loon, which slips under without the hop. After a dive it often swims to a perch to dry.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Swims low | pose | no | 🟡 | crouch 0, afloat at normal height |
| 2 | Bill tilted up | pose | yes | 🟡 | `restingPose` afloat sets head 0.2, pitch 0.05; bill points about level to slightly up in frames 2.2 s, 6.0 s; a hooked tip is drawn |
| 3 | A small forward surge | motion | no | 🟡 | `moveOnGround(foodSpot(4).x, 0.8)`: 0.6-1.5 u at 2 u/s over 0.3-0.7 s (6.0-6.3 s trace); a slow paddle, no burst of speed |
| 4 | And a hop | motion | yes | 🟡 | 2.33-2.43 s, 6.43-6.53 s: peakAlt 0.36 u (0.04 body lengths), 0.1 s; present but too small to see in frames |
| 5 | Then goes under | motion | yes | ✅ | 2.47 s afloat -> under, pitch -0.79 |
| 6 | Compare a loon: slips under without the hop | contrast | yes | 🟡 | loon peakAlt 0, cormorant 0.36 u; a viewer cannot tell the two apart |
| 7 | After a dive it often swims to a perch to dry | motion | no | ❌ | after each dive it stays afloat at the fish spot (x 83-89), never goes to the pilings/rock |
Verdict: gaps (6)
Tags: `dive-under`, `takeoff-landing`, `swim-pose`, `scene-object`
Fix: Where: `Phalacrocoracidae.fishDive` `divers.ts:724`, `diveUnder(this.diveTime, dx, 0.5)`. What: leap 0.5 -> about 1.2 (0.13 body lengths) with the forward-roll fix (see Horned Grebe leapDive); surge: `moveOnGround(x, 0.8)` -> speed 1.6 and a 0.3 s crouch before it; after the last dive `yield* this.toPerch()` with swimming to a post (a post exists in the water at x 70/90; `findPerch(['post','rock'])`). Blast radius: `fishDive` is shared by Pelagic, Brandt's and Double-crested; wanted. Effort M. Depends on: diveUnder leap fix.
Shares fix with: Horned Grebe leapDive, coot forage, dryWings (perching)
Sheets: DoublecrestedCormorant-beach-forage.png (+ trace)

## Double-crested Cormorant · Spread wings to dry · `Phalacrocoracidae.dryWings` (dryWings)
Cue: Stands on a post or rock facing the wind with both wings held out and drooping, and stays like that for minutes. No gull or duck does this; it identifies a cormorant at a distance. Note how long each species holds the pose.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Stands on a post or rock | pose | no | ✅ | perches on the rock at x 44 (alt 3) |
| 2 | Facing the wind | no-look | no | — | direction is not set by wind in the scene |
| 3 | Both wings held out | pose | yes | ❌ | 0.5-9.5 s: `wings 'open'`, flap +0.15, `drawWing` lift = max(span sin(0.18), 0.1 span): a thin sliver; close sheet 1.0-9.0 s shows a slightly larger brown wing patch on the back, nothing held out |
| 4 | Drooping | pose | yes | ❌ | flap is +0.15 (slightly raised); a drooping wing needs negative flap (about -0.55, as in the flight frames where flap -0.9 hangs down) |
| 5 | Stays like that for minutes | rhythm/timing | yes | 🟡 | held 6 s (`dryTime`), perfectly still apart from a shiver at 2 s intervals; minutes are compressed to seconds (Pelagic/Urile `dryTime` 4) |
| 6 | Note how long each species holds the pose | contrast | no | 🟡 | `dryTime` 6 vs 4 s is coded; difference not visible without timing |
| 7 | No gull or duck does this | contrast | no | — | statement about other birds |
Verdict: gaps (4)
Tags: `wing-pose`, `timing`
Fix: Where: `Phalacrocoracidae.spreadWings` `divers.ts:751` (`poseTo({ flap: 0.15, tailFan: 0.3 })`). What: change to a held drooped wing: `flap: -0.55` with `wings: 'open'` so the wing hangs out and down (hanging lobe as at flap -0.9 in the flight frames), plus a second wing drawn mirror-offset behind the body (see below). Drawing: `drawWing` (`drawBird.ts:139`) draws one profile lobe; for a spread pair, `drawBird.ts:332-345` draws the underwing at `a*0.12` offset with alpha 0.8 so two lobes show, but with both at the same flap they overlap; add a `wingSpread` pose field (0-1) that offsets the far wing's flap by about 0.35 and widens the span, so both wings read as out and drooping. Blast radius: `spreadWings` is private to cormorants (dryWings and dryTogether); also `preen` (`Bird.ts:~700`) uses `flap -0.8` for a one-wing stretch, unaffected. Raise `dryTime` to about 20 s (rate is a rule/judgment call). Effort M. Depends on: none.
Shares fix with: Cormorant dryTogether
Sheets: DoublecrestedCormorant-beach-dryWings.png, DoublecrestedCormorant-beach-dryWings-close.png (+ traces)

## Double-crested Cormorant · Fish together · `Phalacrocoracidae.feedTogether` (feedTogether)
Cue: Birds sometimes forage together in groups, diving for fish.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Forage together in groups | pose | no | ✅ | flock of 9 gathered at x 80-90, 27 takes, birds overlapping heavily in frames 5.9-30 s |
| 2 | Diving for fish | motion | yes | ✅ | first bird: dives at 3.9 s, 8.7 s, 15.3 s; fish held at the surface |
Verdict: matches
Tags: none
Fix: none (same stacking comment as the Pacific Loon unit; the first bird also flies in from the rock, which is fine).
Shares fix with: Pacific Loon feedTogether
Sheets: DoublecrestedCormorant-beach-feedTogether.png (+ trace)

## Double-crested Cormorant · Dry wings side by side · `Phalacrocoracidae.dryTogether` (dryTogether)
Cue: After fishing, the flock perches together on pilings or rocks, every one holding its wings spread out to dry.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The flock perches together on pilings or rocks | pose | yes | 🟡 | flock of 9 lands in one clump at x 28-37 (frames 1.6-11 s) on and around one rock/tussock; birds overlap into a pile, not a row; alt 1.6 (on the sand), not on the rock top |
| 2 | Every one holding its wings spread out | pose | yes | ❌ | wings open flap +0.15 (trace 2-10 s): same as dryWings, no wing visibly out in any frame |
Verdict: gaps (2)
Tags: `wing-pose`, `flock-formation`
Fix: wing fix as in dryWings (shared `spreadWings`); spacing: `perchInRows(kinds, perRow, spacing)` `Bird.ts:~565` (`dryTogether` passes `4, 0.7`): at 0.7 body lengths nine birds stack; raise to 1.6 (wings need room) and spread over the available posts and rocks. Blast radius: `perchInRows` callers (waxwing/swallow rows etc.): pass per-call. Effort S. Depends on: wing fix.
Shares fix with: Cormorant dryWings
Sheets: DoublecrestedCormorant-beach-dryTogether.png (+ trace)

## Double-crested Cormorant · Fly high across the bay · `Nannopterum.vFlight` (vFlight)
Cue: Crosses the bay well above the water in a V or ragged line, steady wingbeats, neck kinked upward in the middle. Compare the Pelagic and Brandt’s Cormorants, which skim the waves.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Crosses the bay well above the water | scale/height | yes | 🟡 | peakAlt 14.5 u (1.6 body lengths) at 1.2-1.5 s, climbs from 3 and is back to 0 by 2.4 s: a hump, not a level crossing; camera follows so the height is only visible on the map |
| 2 | In a V or ragged line | contrast | yes | ❌ | one bird; cormorants have no `flyInFormation` and `flock` is not set on `vFlight` |
| 3 | Steady wingbeats | rhythm/timing | no | ✅ | 4.6 beats/s continuous |
| 4 | Neck kinked upward in the middle | pose | yes | ❌ | adjustFlightPose neck 0.3, neckExt 1.1, head 0.15: straight neck, level head (frames 0.9-1.8 s) |
| 5 | Compare Pelagic and Brandt’s, which skim | contrast | yes | ✅ | Pelagic skimLow peak 3.1 u and 0.4 u mid-crossing vs 14.5 u here |
Verdict: gaps (3)
Tags: `flight-style`, `flock-formation`, `arc-path`, `bill-pose`, `companion`
Fix: Where: `Nannopterum.vFlight` `divers.ts:793` -> `cross(14)` `divers.ts:767`. What: (a) level crossing: `cross` flies `flyTo(mid, y: height)` then `flyTo(x, 0)`; add a second level waypoint at `height` before the descent and start the descent only near the landing; Effort S. (b) kink: in `Suliformes.adjustFlightPose` `divers.ts:~664` the Double-crested should raise the neck then drop the head (`neck 0.6, neckExt 1.0, head -0.5`); `Nannopterum` override of `adjustFlightPose`; Effort S (visible only if the neck path draws the kink: `Bird.frame` uses neck angle + head angle, so a bent neck needs `neck` about 0.7 and `head` about -0.6; verify in a close sheet). (c) V: needs `flock: true` and `formationFlight('V', 14)` (`Bird.ts:660`); cormorants are flocking ecology; that is a flock-mode behavior (Rules question). Depends on: none.
Shares fix with: Pelagic skimLow (cross), Anser flyInFormation (V)
Sheets: DoublecrestedCormorant-beach-vFlight.png (+ trace)

## Pelagic Cormorant · Skim the waves · `Urile.skimLow` (skimLow)
Cue: Flies in a straight, fast line a few feet above the water, neck stretched out, wings beating steadily. Compare the Double-crested Cormorant, which crosses the bay high and in a V.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Straight line | motion | yes | ✅ | map and frames 0.6-2.4 s: one nearly level line, alt 3.0 -> 0.4 u |
| 2 | Fast | rhythm/timing | no | ✅ | 35 u/s at 1.2 s (3.8 body lengths/s) |
| 3 | A few feet above the water | scale/height | yes | ✅ | 1.99 u (0.2 body lengths) at 1.2 s, 0.7 u at 1.8 s, 0.4 u at 2.1 s; skimming |
| 4 | Neck stretched out | pose | no | ✅ | neck 0.3, neckExt 1.1 |
| 5 | Wings beating steadily | rhythm/timing | no | ✅ | continuous flap, amp 1.0 |
| 6 | Compare Double-crested: high, in a V | contrast | yes | ✅ | 14.5 u vs 3.1 u peak (see vFlight) |
Verdict: matches
Tags: none
Fix: none. Note the start is a descending line from the rock perch (alt 3), so the first 1.2 s are higher than the crossing; fine.
Shares fix with: Double-crested vFlight
Sheets: PelagicCormorant-beach-skimLow.png (+ trace)

## American Coot · Fly to a new spot · `Rallidae.fly` (fly)
Cue: Watch the wingbeat rhythm and the line it draws through the air: steady rowing, flap-and-bound, flap-and-glide, or soaring. Flight style alone often names the family.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Wingbeat rhythm is steady rowing (the coot's style) | rhythm/timing | yes | ✅ | 0.4-1.2 s: 8.6 beats/s, amp 0.95, no gaps; matches the rail/coot family style |
| 2 | The line it draws through the air | motion | yes | 🟡 | a 0.9 s arc, 10 u, peak 5.6 u (0.8 body lengths); the real coot first patters along the water; `Rallidae.fly` jumps straight up from rest with no run |
| 3 | Flap-and-bound, flap-and-glide, soaring | contrast | no | — | describe other families; not for this bird |
| 4 | Flight style names the family | no-look | no | — | |
Verdict: matches (the cue is generic; the real-bird patter takeoff is a gap the cue does not state, see the coot patter unit)
Tags: `takeoff-landing`
Fix: optional: `Rallidae.fly` `passagewater.ts:593` could call `Fulica.patter` first (add the run into the shared Rallidae takeoff). Effort S; blast radius Rallidae only. Not required by the cue.
Shares fix with: Phalarope fly (generic cue), patter helper
Sheets: AmericanCoot-beach-fly.png (+ trace)

## American Coot · Dive and graze · `Rallidae.forage` (forage)
Cue: Leans forward and goes under with a small jump, bobbing up like a cork a few yards on with a strand of green in the bill. Unlike a duck it also upends and climbs out to graze on the shore.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Leans forward | pose | yes | ✅ | 0.0-0.3 s, 2.7-3.5 s: pitch -0.3, neck 0.3, head -0.8 |
| 2 | Goes under with a small jump | motion | yes | 🟡 | 0.33-0.47 s: peakAlt 0.26 u (0.04 body lengths) over 0.1 s (diveUnder leap 0.4), x unchanged |
| 3 | Bobbing up like a cork | motion | no | ✅ | 1.8 s pitch +0.55 and speed 4.5 u/s, pops up at the surface (2.07 s) |
| 4 | A few yards on | scale/height | no | 🟡 | surfaces 2 u from entry (0.3 body lengths) |
| 5 | A strand of green in the bill | effect | no | ✅ | frames 1.5-2.2 s: weed held (trace carry set 1.5-2.4 s) |
| 6 | Unlike a duck, it also upends | contrast | yes | ❌ | never shown; the method only calls `diveUnder` three times |
| 7 | And climbs out to graze on the shore | motion | yes | ❌ | never leaves the water in this run; food (eelgrass) is submerged |
Verdict: gaps (4)
Tags: `dive-under`, `upend`, `ground-gait`, `takeoff-landing`
Fix: Where: `Rallidae.forage` `passagewater.ts:608`. What: after the dives add a branch (random, about 1 in 3 runs): upend (a `tipUp`-like pose, pitch -1.3, tail up; `Anatidae.tipUp` exists in `waterfowl.ts`, reusable via a shared `Bird.upend(seconds)`), and a shore graze: `travelTo` the beach (`wadeMax`) and `peck()` at shoreline grass (`FOODS` needs a shore grass food for coots, `food.ts`). Blast radius: Rallidae only if kept in this class; moving `tipUp` into `Bird` affects Anatidae (no change). Drawing: none. Effort L (new food at the shore). Depends on: none.
Shares fix with: Horned Grebe leapDive (leap), Rallidae sinks
Sheets: AmericanCoot-beach-forage.png (+ trace)

## American Coot · Swim, head pumping · `Rallidae.paddle` (paddle)
Cue: The head jerks forward and back with each stroke of the feet, like a pigeon’s on the ground. Ducks and grebes glide with the head still.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The head jerks forward and back | motion | yes | ✅ | close burst 0.6-2.4 s: head swings relative to the body, about 0.8 u (0.12 body lengths) per jerk, a sawtooth (`headThrust`, `Bird.ts:1325`); visible in the burst, subtle in the plain sheet |
| 2 | With each stroke of the feet | rhythm/timing | yes | 🟡 | one jerk per second (phase rate `speed*pi/(size*0.5)`); the feet are not drawn afloat, so no stroke is seen to pair with the jerk |
| 3 | Like a pigeon’s on the ground | contrast | no | ✅ | same snap-forward sawtooth the ground walkers use |
| 4 | Ducks and grebes glide with the head still | contrast | yes | ✅ | grebes/ducks have `headBob` false: head constant (Horned Grebe sinkLow trace head 0.01-0.3) |
Verdict: gaps (1)
Tags: `head-motion`, `ground-gait`
Fix: Where: `Bird.moveOnGround` `Bird.ts:1325` sets `headThrust` from walking phase; add the afloat-feet drawing (Loon fly fix b) so each stroke is paired with the jerk, and raise the amplitude `headThrust * L * 0.12` (`Bird.ts:1737`) to 0.2 for the coot. Blast radius: all headBob birds (Galliformes, pigeons, Rallidae); amplitude per-species via an `ecology.headBobAmount`. Effort S-M. Depends on: afloat feet.
Shares fix with: afloat-feet drawing (all patter/rush units)
Sheets: AmericanCoot-beach-paddle.png, AmericanCoot-beach-paddle-close-burst.png (0.5-2.4 s), traces

## American Coot · Bunch up against an eagle · `Rallidae.bunchUp` (bunchUp)
Cue: When a Bald Eagle passes low, the scattered flock swims together into a tight pack and birds beat the water into spray, making it hard for the eagle to single one out.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | When a Bald Eagle passes low | scene | yes | ❌ | no eagle drawn; the flock just starts |
| 2 | The scattered flock swims together into a tight pack | motion | yes | ✅ | flock of 12 moves from x 68-97 into one cluster at x 70-80 by 3.0 s and holds it 10 s (frames 0.6-12.4 s) |
| 3 | Birds beat the water into spray | effect | yes | 🟡 | 3 bursts of 4 droplets per bird at arrival (frames 1.2-2.8 s, small white dots), wings stay folded (trace wings folded, flap 0); a quiet cluster after 3 s |
| 4 | Hard for the eagle to single one out | no-look | no | — | |
Verdict: gaps (2)
Tags: `flock-formation`, `effect`, `scene-object`, `wing-pose`
Fix: Where: `Rallidae.bunchUp` `passagewater.ts:621` -> `Bird.raftTogether(splash)` `Bird.ts:598`. What: spray: loop the splash burst through the first 4 s with wings half open and beating (`p.wings='open'; p.flap = 0.6*sin(...)`) for a random third of the birds, plus a wing-slap that is drawn; an eagle: a passing drawn eagle companion (`flyOther`, `Bird.ts:2081`) with the party list (Rules question). Blast radius: `raftTogether(true)` is used only here. Effort M (spray), L (eagle). Depends on: eagle needs an owner decision.
Shares fix with: Western Grebe raft (same helper), Marbled/Ancient Murrelet scurry (eagle/boat approach)
Sheets: AmericanCoot-beach-bunchUp.png (+ trace)

## American Coot · Patter across the water · `Fulica.patter` (patter)
Cue: Runs along the surface with the wings beating and the feet slapping, for a takeoff or in a chase between rival coots. No duck runs on the water so noisily or for so long.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Runs along the surface | motion | yes | ✅ | 0.2-1.6 s: 14 u (2 body lengths), up to 13 u/s |
| 2 | Wings beating | motion | yes | ✅ | flap amp 0.5 at about 11 Hz; wing visible at 1.2 s; half the amplitude of flight |
| 3 | Feet slapping | motion | yes | ❌ | `stride` animated, legs not drawn afloat; only splash dots behind |
| 4 | Noisily | effect | no | 🟡 | splash probability 0.2 per frame, 2 droplets: light spray (frames 0.4-1.4 s) |
| 5 | For a takeoff or in a chase between rival coots | contrast | yes | ❌ | it runs 1.6 s then settles back (1.8 s folded); no lift-off, no second coot |
| 6 | No duck runs on the water so noisily or for so long | contrast | no | 🟡 | 1.6 s here vs `takeoffRun` 0.25 + 0.08*8 = 0.9 s for ducks: longer, but not by much |
Verdict: gaps (3)
Tags: `ground-gait`, `effect`, `companion`, `takeoff-landing`
Fix: Where: `Fulica.patter` `passagewater.ts:641`. What: feet via the afloat-feet drawing; lengthen to 2.4 s and 24 u; end randomly in a takeoff (`flyTo` after the run) or a second coot (`party` rival) running in the opposite direction (Rules question); more splash (`world.burst('splash', ..., 2)` every frame). Blast radius: `patter` is Fulica only. Effort S (lengthen, splash), L (rival). Depends on: afloat feet.
Shares fix with: Western Grebe rush, murrelet scurry, loon patter (feet)
Sheets: AmericanCoot-beach-patter.png (+ trace)

## Ancient Murrelet · Scurry and flush · `Synthliboramphus.scurry` (scurry)
Cue: When a boat or an eagle approaches, runs across the water with the wings whirring and then skims off just above the waves. A Marbled Murrelet flushes with a similar run but climbs and flies off higher.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | When a boat or an eagle approaches | scene | no | ❌ | no boat or eagle drawn |
| 2 | Runs across the water, wings whirring | motion | yes | ✅ | 0.2-1.4 s: 10 u (1.7 body lengths), flap 14.8 beats/s, amp 0.9 |
| 3 | Skims off just above the waves | scale/height | yes | 🟡 | 1.8-2.6 s: alt 1.1-2.0 u (0.3 body lengths) for 0.8 s and 21 u; then it reaches the stage edge (x 99), climbs to 19.5 u and doubles back (2.8-3.8 s) and lands at x 67.7 |
| 4 | Marbled Murrelet climbs and flies off higher | contrast | yes | ⛔ | the Ancient's own flush ends with a climb to 20 u (3.3 body lengths) at 3.0-3.4 s (a loop at the edge of the stage), which is the behavior the cue says belongs to the Marbled |
Verdict: gaps (3)
Tags: `takeoff-landing`, `arc-path`, `scene-object`, `effect`
Fix: Where: `Synthliboramphus.scurry` `passagewater.ts:1189`: `flyTo({ x: within(to + dir*20, 2), y: 1.8 })` then `toWater()`. What: choose `dir` toward open water (the stage right edge is 4 u away at x 99), or turn the skim direction, so the bird skims 20+ u and then lands: pick `dir = pos.x < 60 ? 1 : -1` and `to + dir*20` limited to `[water.from+2, 96]`; no climb back. The pause 1.4-1.7 s before lift-off (crouch 0.4) is a hesitation; skip it. Blast radius: Synthliboramphus only (Ancient, Scripps's/Xantus's). Effort S. Boat/eagle: Rules question. Depends on: none.
Shares fix with: coot bunchUp (threat object)
Sheets: AncientMurrelet-beach-scurry.png (+ trace)

## Common Tern · Hover and plunge · `Sterna.plungeDive` (forage)
Cue: Flies slowly with the head and bill pointed down, stops in a short hover over a small fish, then folds and drops. If it misses it climbs and tries again a short way on. Smaller than a Caspian Tern, with a thin bill and quicker, lighter wingbeats.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Flies slowly | rhythm/timing | yes | 🟡 | 0.6-2.0 s: level at 24 u/s (3.7 body lengths/s) to the spot, overshoots to x 90 and doubles back (2.4 s); only the last 0.4 s slows (14 u/s) |
| 2 | With the head and bill pointed down | pose | yes | ❌ | cruise pose pitch 0.06, neck 0.25, head 0: bill level (frames 0.8-2.8 s); bill points down only in the hover (head -1.2) |
| 3 | Stops in a short hover | motion | yes | ✅ | 3.0-3.9 s: speed 1-2 u/s, alt 6.4 -> 5.5, pitch 0.8, head -1.2, tail fanned, wings beating (flap 0.65 -> -0.29) |
| 4 | Then folds and drops | motion | yes | 🟡 | 4.0-4.4 s: pitch -1.09, 5.5 -> 0 u at 23 u/s, wings still `open` with flap -0.95 (swept back/down in frames 4.0-4.2 s, not folded) |
| 5 | If it misses it climbs and tries again a short way on | sequence | yes | ✅ | seed 8 (`-s8` files): miss at 3.2 s (under, no catch, no carry), climbs out at 4.0 s, tries again 5.5 u on (x 76 -> 81, plunge at 5.9 s) and catches; two plunges (a miss then a catch) in seeds 8 and 9, one plunge in seeds 1-7: 2 of 9 runs show a miss |
| 6 | Smaller than a Caspian Tern | contrast | no | — | no Caspian drawn; tern length 6.6 vs gull/Caspian is a data difference |
| 7 | Thin bill, quicker lighter wingbeats | effect | no | ✅ | `beakShape: dagger`; 5.1 beats/s, amp 1.0 |
Verdict: gaps (3)
Tags: `flight-style`, `hover-pose`, `bill-pose`, `wing-pose`
Fix: Where: `Sterna` `passagewater.ts:999`; add `protected override adjustFlightPose()` (the hook Gaviiformes/Suliformes use, `Bird.ts` `flyTo` calls it every airborne frame) setting `pose.head = -0.6; pose.neck = 0.35` (bill down in cruise), and `plungeDive` `passagewater.ts:1025` `flyTo({ x: at, y: 6 }, { speed: 0.6 })` already slows the approach; the first leg `flyTo({x: x - step, y: 7})` (`speed` default 1) -> `speed: 0.6`. Folded drop: `plungeAt` `Bird.ts:1899` sets `dive` pitch -1; add `wings: 'folded'` at the start of the drop when the flight is a plunge (`opts.fold`), and `open` again on exit. Blast radius: `plungeAt` has 6 callers (Brown Pelican, Belted Kingfisher, terns, Osprey, Caspian Tern); wanted for terns, kingfisher; the Osprey strikes feet-first (leave open). Effort S (bill-down, speed), M (fold). Depends on: none.
Shares fix with: Brown Pelican plungeDive, Belted Kingfisher plunge, Osprey (plungeAt)
Sheets: CommonTern-beach-forage.png, CommonTern-beach-forage-s2..s9 (+ traces; s8 has the miss)

## Greater Scaup · Dive together · `Anatidae.diveTogether` (diveTogether)
Cue: One bird dives for shellfish and those around it follow within moments, so a wave of dives runs through the flock.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | One bird dives for shellfish | motion | yes | ✅ | 3.1 s afloat -> under (pitch -0.73), mussel held at 5.0-6.0 s; 30 takes by the flock |
| 2 | Those around it follow within moments | rhythm/timing | yes | 🟡 | code delays each bird by `0.06 s/u` from the leader plus a 2.5 s start (`waterfowl.ts:112`); the trace follows only the first bird (first dive 3.1 s), and the sheet frames (5.0-18.6 s) show several birds under at once but cannot show the order |
| 3 | A wave of dives runs through the flock | sequence | yes | 🟡 | same: per-bird start times are not in the trace; frames cluster the dives (5.3-5.9 s, 10.2-11.5 s) as rounds |
Verdict: gaps (2) (both are about what the trace cannot show, not a visible defect)
Tags: `flock-sync`, `dive-under`
Fix: no code fix proved needed. Tool: the trace should list every bird's `afloat>under` times in a flock run (a `flockEvents` array) so wave order can be graded. Effort S in `scripts/sheets.mjs`.
Shares fix with: all flock units where timing across birds matters (Pacific Loon feedTogether, cormorant feedTogether)
Sheets: GreaterScaup-beach-diveTogether.png (+ trace)

## Greater White-fronted Goose · Fly over, calling · `Anser.flyover` (flyover)
Cue: Crosses the bay high up, calling the whole way, and swings round to drop onto the water. Migrating flocks pass over Discovery Bay in spring and fall without stopping, so the voice often comes first.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Crosses the bay high up | scale/height | yes | 🟡 | peakAlt 28.9 u (3.3 body lengths) at 1.6 s; but it heads inland (x 68 -> 1.5) over the land, not across the water (the bay is x > 60) |
| 2 | Calling the whole way | no-look | no | — | sound; `say(call, 4)` shows the call text for 4 s of the 5.9 s; bill never opens |
| 3 | Swings round to drop onto the water | motion | yes | ✅ | 3.0-3.2 s: hairpin at x 1.5, alt 21, facing -1 -> +1; descends back along 4.0-5.6 s and lands at x 64.9 on the water |
| 4 | Migrating flocks pass without stopping | contrast | no | — | nothing to see; the bird does land |
Verdict: gaps (1)
Tags: `arc-path`, `flight-style`
Fix: Where: `Anser.flyover` `passagewater.ts:462`: first leg `flyTo({ x: this.mid, y: 30 })`, second `flyTo({ x: dir > 0 ? 92 : 8, y: 27 })` with `dir = this.inward`; for a bay-crossing flight the direction should be across the water: use `water.from + 35` as the far end. Effort S. Blast radius: Anser only (Snow Goose). Depends on: none.
Shares fix with: Brant/Canada flyover (any Anatidae flyover)
Sheets: GreaterWhitefrontedGoose-beach-flyover.png (+ trace)

## Greater White-fronted Goose · Graze with lookouts · `Anatidae.feedWithLookouts` (feedWithLookouts)
Cue: The flock grazes shoulder to shoulder while a few birds stand tall on watch. When one gives the alarm, every head comes up, and the flock often lifts off together.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Grazes shoulder to shoulder | pose | yes | ✅ | flock of 9 packs into x 16-20 on the grass (frames 2.4-13 s), 24 takes |
| 2 | A few birds stand tall on watch | pose | yes | 🟡 | `rank % 4 === 1` (2 of 9): neck 1.15 -> 1.45 (+26%), head turning -0.31 .. +0.04 for 3.2-7 s (trace); a modest rise in the sheet |
| 3 | When one gives the alarm, every head comes up | sequence | yes | ❌ | no alarm event: each lookout watches 3-6 s alone and goes back to grazing; the others never raise their heads |
| 4 | The flock often lifts off together | sequence | yes | ❌ | none (the run ends with the flock still grazing at 16 s) |
Verdict: gaps (2)
Tags: `flock-sync`, `head-motion`, `stance`
Fix: Where: `Anatidae.feedWithLookouts` `waterfowl.ts:85`. What: after the lookout's watch, a shared flock event: set `flock.alarm = world.time` (a field on `Flock`), every bird checks it in its graze loop (`grazeOnLand` bite loop) and raises its head (poseTo neck +0.3, 0.6 s) when `alarm` is set, and with probability 0.5 the whole flock `flyTogether`. Blast radius: `Flock` class, `grazeOnLand`; geese and swans (`feedWithLookouts` is listed by Anser, Branta, Cygnus). Effort L. Depends on: none.
Shares fix with: House Sparrow/dove flock alarm units elsewhere (flock-sync)
Sheets: GreaterWhitefrontedGoose-beach-feedWithLookouts.png (+ trace)

## Greater White-fronted Goose · Take off in a V, calling · `Anatidae.flyInFormation` (flyInFormation)
Cue: The whole flock calls as it lifts off and climbs into lines and Vs.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | The whole flock calls | effect | no | 🟡 | `say(call, 2)` is called only by the bird at rank 0 (`waterfowl.ts:81`); one call is drawn |
| 2 | As it lifts off | motion | yes | ✅ | 0.4 s afloat -> air, pitch 0.62, flapping, all birds within 0.8 s (frames 0.4-1.0 s) |
| 3 | Climbs into lines and Vs | pose | yes | 🟡 | frames 1.4-2.2 s show a loose diagonal band of 6-9 birds at alt 6-14 u; no clear V apex or arms; peak 14.5 u (1.7 body lengths) on a 2.5 s flight that lands on the grass at x 20 (the `altitude` of 30 is not reached) |
Verdict: gaps (2)
Tags: `flock-formation`, `flight-style`, `effect`
Fix: Where: `Anatidae.flyInFormation` `waterfowl.ts:78` -> `Bird.formationFlight` `Bird.ts:660`. What: let every bird `say` (probability 0.5, staggered) and fly the formation leg at `formationHeight` (30) before landing: the destination is picked by `f.destination(this)` close to the start; add a minimum cruising time (about 4 s) before descending. Blast radius: all formation flyers (geese, swans, cormorant-if-added, cranes). Effort S-M. Depends on: none.
Shares fix with: Double-crested vFlight (V shape)
Sheets: GreaterWhitefrontedGoose-beach-flyInFormation.png (+ trace)

## Northern Shoveler · Sieve the surface · `Spatula.sieve` (forage)
Cue: Swims in tight circles with the big bill laid flat on the water, sweeping it from side to side to strain out plankton. A Mallard upends; a shoveler rarely does.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Swims in tight circles | motion | yes | 🟡 | 1.5-8.3 s: x oscillates 76.9-81.8 with a 2.1 s period and `facing` flips at each end (instant flip, no turn); the side view of a circle reads as a shuttle |
| 2 | Big bill laid flat on the water | pose | yes | 🟡 | head -0.7, neck 0.1, pitch -0.05: bill angled about 40 degrees down with its tip on the water (frames 2.0-7.0 s), not flat |
| 3 | Sweeping the bill side to side | motion | yes | ❌ | head is a constant -0.7; only the body moves |
| 4 | To strain out plankton | no-look | no | — | |
| 5 | A Mallard upends; a shoveler rarely does | contrast | no | ✅ | no upend in 8.6 s |
Verdict: gaps (3)
Tags: `swim-pose`, `bill-pose`, `head-motion`
Fix: Where: `Spatula.sieve` `passagewater.ts:91`, tween loop sets `facing` and `x` only. What: add `p.head = -0.7 + 0.15 * sin(a * 3)` and `p.beakOpen`; lay the bill flatter (`pitch -0.05, head -0.45, neck 0.15`); ease the facing flip with a narrowing (the pilot's `turnTo` helper idea). Blast radius: Spatula only. Effort S. Drawing: the bill is a fixed shape (`drawBird.ts:178`); a flat bill is a pose, no change. Depends on: `turnTo` (pilot Mechanisms).
Shares fix with: Phalarope spin (facing flips), other circling swimmers
Sheets: NorthernShoveler-beach-forage.png (+ trace)

## Parasitic Jaeger · Chase and rob a tern · `Stercorariidae.pirate` (forage)
Cue: Shadows a tern or gull carrying a fish, matching every twist and turn at speed until the victim drops it. The jaeger then swoops down and catches the fish before it hits the water.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | A tern carrying a fish | pose | yes | ✅ | a Common Tern (drawn, carry set) flies in from the far end; fish in the feet/bill at 2.7-5.0 s |
| 2 | Shadows it, matching every twist and turn | motion | yes | 🟡 | 2.7-5.0 s: the jaeger overlaps the tern at 3-5 u behind, copying its path; the tern's weave is a 3 u sine every 2.6 s, slight |
| 3 | At speed | rhythm/timing | yes | 🟡 | chase speeds 4.5-8 u/s (0.6-1.1 body lengths/s), jaeger pitch 0.69 (nose up); its cruise is 49 u/s; slow-motion, while the run in and the swoop are 48-52 u/s |
| 4 | Until the victim drops the fish | sequence | yes | ✅ | 5.07 s: tern carry null, fish emitted |
| 5 | The jaeger swoops down and catches the fish before it hits the water | motion | yes | ✅ | 5.07-5.33 s: alt 10.2 -> 5.0 at 52 u/s, take (red X) at about alt 5 mid-air at 5.2 s, fish in bill (carry) |
Verdict: gaps (2) - both mild: the chase is slow and gentle
Tags: `flight-style`, `arc-path`, `prey-handling`
Fix: Where: `Bird.robInFlight` `Bird.ts:2037`: `path` weave `y: 9 + 3 * sin(t * 2.4)` and `x0 + dir*t*4.5`; `flyTo(..., { speed: 1.4 })`. What: raise victim speed to 12 u/s and the weave to amplitude 5 with period 1.6 s, `speed: 1.8` for the chaser. Blast radius: `robInFlight` callers: Jaegers, Heermann's Gull (robs a pelican/tern), kingbird chase variant uses `flyOther`. Effort S. Depends on: none.
Shares fix with: Heermann's Gull robInFlight
Sheets: ParasiticJaeger-beach-forage.png (+ trace)

## Red-necked Phalarope · Fly to a new spot · `Phalaropus.fly` (fly)
Cue: Watch the wingbeat rhythm and the line it draws through the air: steady rowing, flap-and-bound, flap-and-glide, or soaring. Flight style alone often names the family.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Wingbeat rhythm is quick, steady flapping | rhythm/timing | yes | ✅ | 0.4-0.9 s: 10.7 beats/s, amp 0.95, no glides |
| 2 | The line it draws | motion | yes | 🟡 | a 0.7 s hop of 10 u with a peak of 5.3 u; the same flyOver arc as the coot; a flight too short to show any rhythm of line (bounding would need seconds) |
| 3 | Others (flap-and-bound etc.) | contrast | no | — | |
Verdict: matches (generic cue; flight too short to show a bound)
Tags: `flight-style`
Fix: optional: `Phalaropus.fly` `passagewater.ts:875` flies `waterSpot()` only 10 u; lengthen to 25 u and add a flap-bound pattern (`flapDuty < 1` in `FlightProfile`, field exists). Effort S. Not required by the cue.
Shares fix with: American Coot fly
Sheets: RedneckedPhalarope-beach-fly.png (+ trace)

## Ruddy Duck · Bubble display · `Oxyura.bubbleDisplay` (bubbleDisplay)
Cue: The drake cocks the tail up over the back, then pounds his bill against the inflated breast so that bubbles boil up around him. Given from late winter on.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Cocks the tail up over the back | pose | yes | 🟡 | tailAngle 0.9 at rest (look `tailCock` 0.9) -> 1.2 in the display (trace 0.2-2.2 s); the tail is already cocked at rest, so no change to see (close burst 0.1-1.2 s) |
| 2 | Then pounds the bill against the breast | motion | yes | ✅ | 6 strikes in 2.4 s: head 0.3 -> -1.1, neck 0.2, bill tip y 0.05 at the water by the breast (close burst 0.3 s, 0.6 s, 1.0 s) |
| 3 | The inflated breast | pose | yes | ❌ | no breast puff or neck swelling drawn; the body outline is the same as at rest |
| 4 | Bubbles boil up around him | effect | yes | 🟡 | `burst('splash', ..., 3)` per strike: about 3 white dots at the breast, a few frames each (close burst); no sustained boil |
| 5 | Given from late winter on | no-look | no | — | |
Verdict: gaps (3)
Tags: `effect`, `splash`, `wing-pose`, `stance`, `bill-pose`
Fix: Where: `Oxyura.bubbleDisplay` `passagewater.ts:320`. What: (a) tail: raise `tailAngle` 1.2 -> 1.5 only during the display (rest 0.9 stays), plus `tailFan 0.5`; Effort S. (b) bubbles: burst count 3 -> 8 and spawn over the breast with an upward drift, `life` 0.8 s; `world.burst('bubble', ...)` needs a bubble particle (rings) in `drawWorld`; Effort M. (c) inflated breast: a `puff` pose field (0-1) scaling the chest ellipse in `drawBird` body (`drawBird.ts` body shape, `Bird.frame.b`); Effort M. Blast radius: nothing else sets `puff` (also useful for pigeon/grouse display units). Depends on: none.
Shares fix with: any displays that inflate (grouse/pigeon) and splash-heavy displays
Sheets: RuddyDuck-beach-bubbleDisplay.png, RuddyDuck-beach-bubbleDisplay-close-burst.png (+ traces)

## Whimbrel · Probe for crabs · `Numenius.reachProbe` (forage)
Cue: Pushes the long bill deep into a burrow and holds it there, then draws out a crab, gives it a shake and swallows it whole. A dowitcher probes with a stitching motion and never pulls out anything this big.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Pushes the long bill deep into a burrow | pose | yes | 🟡 | 4.53-5.07 s: pitch -0.2, neck -0.2, head -1.1 puts the bill tip on the sand at a slant (frames 4.6-5.0 s); no burrow drawn, tip at the surface, not buried |
| 2 | Holds it there | rhythm/timing | yes | ✅ | 0.8 s (4.53-5.33 s, `glimpse` + wait 0.2-0.6 s) with no motion |
| 3 | Then draws out a crab | motion | yes | ✅ | 5.1-5.4 s: crab appears at the tip and rises with the head (frames 5.1 s, 5.2 s, 5.4 s), `holds crab` |
| 4 | Gives it a shake | motion | yes | ❌ | after the pull the head goes 0.08 -> 0.25 -> 0.5 (a single tilt back); no shake (trace 5.33-5.6 s, 7.2-7.5 s) |
| 5 | Swallows it whole | motion | no | ✅ | head 0.5 toss, then `hold(null)` removes the crab (5.6 s) |
| 6 | A dowitcher probes with a stitching motion, never pulls out anything this big | contrast | no | — | other bird; the dowitcher has its own `probe` |
Verdict: gaps (2)
Tags: `prey-handling`, `bill-pose`, `head-motion`, `scene-object`
Fix: Where: `Numenius.reachProbe` `passagewater.ts:758`: after `takeOrHide` add `for 3x: poseTo({ head: 0.3 }, 0.07); poseTo({ head: 0.7 }, 0.07)` to shake the crab (a `Bird.shakeCatch(n)` helper would also serve herons, gulls); deep burrow: a `burrow` scene object (dark hole) on the sand food site and `pitch -0.45, head -1.3` so the bill points more steeply. Blast radius: `shakeCatch` new; no existing callers change. Effort S (shake), L (burrow). Depends on: none.
Shares fix with: heron/gull prey shaking units, dowitcher probe
Sheets: Whimbrel-beach-forage.png (+ trace)

## Wilson’s Snipe · Freeze, then flush · `Gallinago.flush` (flush)
Cue: Crouches motionless in the grass for seconds, then explodes upward with a harsh rasp and zigzags away before it climbs and circles back. Most people only ever see this part.
| # | Claim | Kind | ID | Grade | Evidence |
|---|---|---|---|---|---|
| 1 | Crouches motionless | pose | yes | ✅ | 0.4-2.0 s: crouch 0.45, neck 0.7, all values constant, speed 0 |
| 2 | In the grass | scene | yes | ❌ | the bird sits on open sand at x 31 (frames 0.0-2.0 s), only a distant tuft behind it; nothing hides it |
| 3 | For seconds | rhythm/timing | yes | ✅ | 1.8 s (code 1.2-2.0 s) |
| 4 | Explodes upward | motion | yes | ✅ | 2.0-2.6 s: speed 0 -> 18 -> 30 -> 51 u/s, climbs to 11 u in 0.6 s, pitch 0.67 |
| 5 | A harsh rasp | no-look | no | — | `say(call, 1.5)` text |
| 6 | Zigzags away | motion | yes | 🟡 | 2.4-3.2 s: path alternates up/down by 3-8 u at 3 legs and x moves monotonically to 11 then reverses once at 3.0 s: a climbing wave and one reversal, not left-right-left |
| 7 | Before it climbs and circles back | sequence | yes | ✅ | peak 21.3 u at 3.2 s, loops back through x 11-34 and lands at 34 (3 u from the start) at 4.4 s |
Verdict: gaps (2)
Tags: `stance`, `scene-object`, `flight-style`, `arc-path`
Fix: Where: `Gallinago.flush` `passagewater.ts:953`: `flyTo(..., { y: (i%2 ? 8 : 4) + 3*i, speed 1.4 })` with x steps of `dir*5*(i+1)`. What: alternate the x direction too: `x0 + dir * (i % 2 ? 3 : 7) * (i + 1) ...` so the path reverses at least twice before it climbs; make the freeze hide behind grass: needs a grass tussock food-site-like scene object at the bird's spot (`world.habitat` tuft: the sheet shows one at x 38); `toGround` to the tuft (`groundSpot`). Blast radius: Gallinago only; scene tuft reuse. Effort S (zigzag), M (hide). Depends on: none.
Shares fix with: Sora/Virginia Rail hide-and-flush units
Sheets: WilsonsSnipe-beach-flush.png (+ trace)

## Rules questions
1. Pairs and chases (`companion`): Western Grebe rush ("a pair does it side by side"), American Coot patter ("chase between rival coots"). Draw a second bird, or leave the claim unmet because the rule says a bird feeds alone and only displays that cannot happen without a partner may bring one in? A pair display is exactly one that cannot happen without a partner, but it is not feeding. Units: Western Grebe rush, Coot patter.
2. Threat objects: a Bald Eagle or boat for American Coot bunchUp and Ancient Murrelet scurry. The jaeger already draws a victim tern as a companion; an eagle that passes low is similar. Allowed, or leave the trigger unmet? Units: Coot bunchUp, Ancient Murrelet scurry.
3. V and lined flights as flock-only behavior: Double-crested vFlight cue says "in a V or ragged line" but the behavior is a single-bird crossing. Make a flock version only with the flock toggle (the rule), or add a note that this sheet is the single-bird case? Unit: Double-crested vFlight (also goose flyInFormation shows the same ceiling).
4. New scene objects: reed cover at the Pied-billed dive spot, a burrow hole at the Whimbrel food site, tall grass over the Snipe's freeze spot, shore grass for the coot's grazing. Each is a scene-object (Effort L) and none changes what the bird eats. Units: Pied-billed forage, Whimbrel forage, Snipe flush, Coot forage.
5. Time compression: "stays like that for minutes" (cormorant dryWings) and "stays down far longer" (loon). Holds of 6 s and 3.7 s are in the sim; real holds are minutes and a minute. Raise `dryTime` to about 20 s and loon `diveTime` to about 6 s, or keep the compressed values? Units: dryWings, dryTogether, loon peerDive.
6. Hump over the shoulders (loon flight) and the hunched look (grebe flight): needs a back-shape field. Worth an L-sized renderer change for two low-rank claims, or drop the claims? Units: Common Loon fly, Horned Grebe fly.

## Mechanisms
1. Afloat feet (`drawBird.ts:308`): legs are skipped for `afloat` birds, so every "patter", "feet slapping" and "pumping stroke" claim is invisible (loon/grebe/coot/murrelet patter, Western Grebe rush, coot paddle). One change: draw the legs when `afloat && |stride| > 0.05` (with a short foot line), plus a continuous splash stream. Affects 8 units in this batch and every afloat bird with wings open.
2. `sink` pose field: lower the waterline up the body (loon "rides low", Horned Grebe sinkLow, Pied-billed forage, cormorant swim). One new pose field and a clip in `drawBird`. 4 units.
3. `diveUnder` shape (`Bird.ts:1116`): a forward and arched leap (grebe, cormorant, coot "small jump") and a surfacing distance that respects a species `diveRange` (loon "comes up a long way off"). 6 units, 10 callers.
4. Patter/liftoff helper (`divers.ts:13`): return the run direction and have the lift-off continue the same way (the loon flies back over its own run when the run ends past x 76); lengthen runUps. 4 callers in divers, 3 flight units here.
5. Wing pose: a held drooping/spread wing (`flap -0.55` plus a `wingSpread` offset for the far wing). Cormorant dryWings and dryTogether (ID-critical); also useful for any raised-wings display.
6. Flock sync event (`Flock.alarm`): "every head comes up, flock lifts off" (geese), `bunchUp` reaction to a threat; likely needed by every flock behavior with an alarm cue (starling, shorebird roost, sparrow).
7. Sterna/plunge-diver cruise pose via `adjustFlightPose` (bill down) and a fold flag in `plungeAt`; other plunge divers (kingfisher, pelican) share it.
8. Trace gaps for flock units: the trace only follows the first bird, so flock-wave claims (scaup dive wave, goose V, raft spacing) can only be read from frames. A `flockEvents` list (every bird's state changes) in the trace would let these be graded.
