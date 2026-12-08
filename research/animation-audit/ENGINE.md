# Engine plan (draft, 2026-12-06)

Source: the ledgers in `ledger/` (pilot + A–J, about 300 unit sections, 41 strict matches). Tag counts across
all units: scene-object 54, timing 48, wing-pose 46, effect 45, head-motion 44, ground-gait 44, stance 43,
flight-style 40, flock-formation 36, takeoff-landing 30, bill-pose 30, arc-path 24, flock-sync 22, companion 21,
prey-handling 18, dive-height 16, dive-under 15, tail-fan 13, swim-pose 11. Line numbers below come from the
agents' reads; recheck each one when its PR starts.

Calibration: 7 of 7 spot checks agreed (PROGRESS.md). No batch redo.

Grades in the ledgers: ✅ shown · 🟡 partly (present but weak) · ❌ missing · ⛔ contradicted (the animation shows the
opposite of the description, e.g. a wing hanging down where the cue says lifted) · — nothing to see (sound, purpose).

## Why so few match
Most gaps trace back to a handful of things the engine can't do yet, not to per-species tuning:
1. **The renderer can't draw it.** No legs on a swimming or flying bird, the far wing copies the near wing,
   `roll` only squashes the body, one wing shape, no tongue, no eyelid, no throat swell, no fluff, no head yaw,
   one tail colour, wing patches vanish when the wing opens, the cap is always shown.
2. **A shared helper overwrites the pose.** `flightPose` zeroes `tailFan` and caps pitch; `hoverFor` resets
   tail, neck and head; nothing selects folded wings mid-dive.
3. **Amplitudes too small to see.** Probe stitches and hammering move the bill about 2% of the body; dive hops
   0.04 body lengths; bows of 14°.
4. **Flocks have no shared clock or signal.** No unison, no alarm, no lift-off together, no bank flash.
5. **The scene lacks the thing.** Cover to hide in, a moving waterline, something to flip, holes in trunks.

## Mechanisms, each designed once against every known caller

### Renderer (`src/render/drawBird.ts`, `Pose` in `Bird.ts`)
| # | Change | Known callers | Effort |
|---|---|---|---|
| R1 | **Legs when afloat or airborne**: draw legs on a swimming bird whenever it paddles (stride above 0.05); `Pose.feet` (tucked / trailing / reaching) in flight | patter and takeoff runs (loon, grebes, coot, murrelets, Mallard), Western Grebe rush, coot paddle, Osprey feet-first, Bald Eagle snatch, Barred Owl pounce, loon/grebe trailing feet | M |
| R2 | **Wings**: `Pose.flapFar` (own far-wing flap), draw `roll` as unequal near/far wings, `Look.wingShape` (long-bent, broad, kinked, pointed), held spread/droop wing, wingbar and epaulet on the open wing | swifts (5), harrier V and tipping, Short-eared Owl, vulture V and spread, kites, Raven roll, Osprey kink, Peregrine/falcons, cormorant drying, Red-winged epaulet, every bank in flock turns | L (split in two PRs: flapFar+roll, then shape+patches) |
| R3 | **Face**: `Pose.tongue`, `Pose.eyeOpen` (default 1), `Pose.throat` (swell, with `Look.sac` colour), `Pose.headTurn` (yaw) | tongue: flicker ants, sapsucker wells, hummingbirds; eyes: owls roosting, nighthawk, Mourning Dove, every sleep/tuck; throat: Rock Pigeon, collared dove, Sooty Grouse, singers; yaw: owl swivel, `lookAround` | M each |
| R4 | **Body**: `Pose.fluff` (inflate outline), `Pose.sink` (waterline up the body) | fluff: Bushtit huddle, roosts, rafts, Mourning Dove, saw-whet, Ruddy breast; sink: grebes, loon riding low, cormorant swim | M |
| R5 | **Tail and crest**: `Look.tailEdge` (white outer feathers, shown more as `tailFan` rises), tail corners, `crest: 'fan'`, `'plume'` honouring `p.crest`, `Look.capHidden` (colour drawn only when the crest is raised; the Ruby-crowned Kinglet's red crown shows only in the crest flash) | junco, meadowlark, pipit, towhee, kingbird, solitaire, Bewick's; mergansers; Ruby-crowned Kinglet | S–M |

### Motion helpers (`src/birds/core/Bird.ts`)
| # | Change | Known callers | Effort |
|---|---|---|---|
| M1 | **Dives from the air**: `FlyOpts.fold` and `plungeAt` folding wings past pitch -0.6; `feetFirst`; a per-species `diveHeight` near the stage top (heights are relative); splash scale; lift `flightPose`'s pitch cap; circling climb before the drop | Brown Pelican, Common/Caspian Tern, Belted Kingfisher, Osprey, Peregrine stoop, nighthawk boom, Anna's dive | M |
| M2 | **Dives from the water** (`diveUnder`): a visible forward, arched leap per class; `wingPropelled` (wings open, legs still under water); `diveRange` for surfacing far off; a second underwater leg | grebes, cormorants, coot, loons, all alcids (guillemot, murres, murrelets, auklet), scoters, mergansers, scaup | M |
| M3 | **Paths and turns**: `turnTo(dir)` (no one-frame facing flips), `arcTo` curves, approach from the near end, patter lift-off continues the run's direction, skims that don't hit the stage edge, `strikeAt` low-flat approach | hummingbird pivot and shuttle, strut spin, flock wheels, pelican circles, skims (5 of 10 U-turned), loon/grebe takeoff, Ancient Murrelet scurry (⛔), shrike swoop | M |
| M4 | **Hover and soar options**: `hoverFor {tailFan, facing, lean, drift}` without the reset; `flightPose` keeps `tailFan`; `soarCircles {wing: plank/V, rock, box}` | Rufous shuttle, Anna's display, kingfisher/Osprey/kestrel hover, Band-tailed display flight, eagle/vulture/harrier soar, kettles | S–M |
| M5 | **Ground gait**: `hop(dx, h)`/`hopTo`, a real run gait, hop counts, walk-and-peck (head dips while moving, `headThrust` in stride), perch-to-perch steps inside glean loops | jays, towhees, sparrows, robin (never runs), Killdeer burst, Hermit Thrush hops, pigeons and doves, Dunlin walking probe, vireo/oriole/warbler gleaning, Lincoln's skulk | M |
| M6 | **Bill rhythms**: bursts of jabs at a varying rate in one spot, probe and hammer amplitude raised to 10–15% of the body, per-species rhythm fields, `notes()` song helper (per-note head/beak steps), bill snap at the strike, `swallow()` tosses | Northern Flicker (stance, bursts, tongue), Dunlin sewing machine, Oystercatcher mussel, sapsucker, feeBee/longWhistle/spiralSong, flycatchers, scoters/mergansers | M |
| M7 | **Poses**: `tuckBill()`, `throwHead(k)`, deeper bows, upend depth | roosts and rafts, Bufflehead/Goldeneye/Long-tailed displays, Rock Pigeon bow, dabbler tip-ups | S |
| M8 | **Flocks**: a shared clock (unison flaps, V and lines that hold), `flyAsOne {bank}` with an underwing/belly flash, `Flock.alarm` (every bird reacts in one frame), flock endings (lift off together, leave-and-follow, flush-call-circle-land), roles (sentinel/lookout perches outside the flock's room), feeding spacing, `roostTogether` idle (tuck, preen, doze) | Dunlin/Sanderling wheel, geese lookouts and V, Rock Pigeon clap-up, Cedar Waxwing lift-off, pipits, White-crowned/House Sparrow/House Finch/Crossbill endings, crow and quail sentinels, starling roll, skimmers' unison, every roost/raft | L (2–3 PRs) |

### Scene (`World.ts`, `drawWorld.ts`)
| # | Change | Callers | Effort |
|---|---|---|---|
| S1 | **Every tree climbable** (decision 5): climb ranges on the yard conifer and beach trunk | all trunk-climbers (woodpeckers, creepers, nuthatches, sapsuckers) | M, own PR |
| S2 | **Cover drawn over the bird** (a front foliage/grass layer at existing shrubs and grass) | Common Yellowthroat ×2, Lincoln's skulk (⛔), Savannah, Cooper's/Sharp-shinned ambush, snipe freeze, House Sparrow chorus | M |
| S3 | **Moving waterline** (visual foam band and swash on the beach) | Sanderling wave chase, shorebird roosts on the tide | M |
| S4 | **Things that move under the bill**: a wrack mat or stone that flips, a mussel that gapes, `World.burst` speed multiplier | Black Turnstone, California Gull, Oystercatcher, Pileated chips, beach towhee/crow | M |
| S5 | **Trunk features**: `Trunk.holes` (square wells, an excavated hole, a swift-roost opening on the snag), removed when the behavior ends | Pileated, Red-breasted Sapsucker, Vaux's Swift roost | M |
| — | Defer unless asked: logs/roots, a low owl branch, reeds, a burrow, sun, dusk/dawn tint, swell | single units each | — |

### Companions (owner decisions 2026-12-05 and 2026-12-07)
- **Other birds come in when the real behavior has them** (chases, theft, berry passing, intruders, threats,
  mates). Flockmates when the flock is on; otherwise new birds, of another species when needed.
- **C1 Mating tag and mate**: `mating: true` on behaviors whose cue calls it courtship or aims it at a mate;
  the UI tag beside feeding and flock; the mate drawn in the right plumage (same plumage if the species has
  no variant), a flockmate when the flock is on. Candidates: Rufous shuttle, Anna's dive, Rock Pigeon strut,
  Band-tailed display flight, Western Grebe rush, Oystercatcher piping, guillemot whistle, Goldeneye/Mallard
  courtship groups, Lazuli paired song.
- **C2 Other companions**: Townsend's Solitaire's chased bird, coot rivals, Merlin's quarry, Pygmy-Owl mobbers,
  an eagle over the coot raft and the murrelets, a walker flushing the Savannah Sparrow, an intruder for the
  Killdeer broken-wing, chickadees with the kinglet flock.
- **C3 Group-only behaviors become flock behaviors** (`flock: true`) when research says the species does it only
  in a group (candidates: Bushtit string, quail sentinel, Double-crested V). "Often in a group" stays a solo
  behavior, drawn as one bird unless the flock is on.

## Owner decisions that shape the work (2026-12-07)
- **Research first, always.** No change without sources. Research is saved, condensed with sources, in
  `research/birds/<family>.md` (CLAUDE.md rule), whether or not the app uses it yet.
- **Descriptions follow the research.** A wrong label or cue is rewritten (with sources, shown in the PR); a right
  one gets its animation fixed or built. This settles: Spotted Sandpiper forage cue, Sanderling flock wheel,
  White-crowned scratching, and the generic `fly` cue (every species gets its own flight description, matched by
  its `flight` parameters).
- **Holds of 4–6 s stay** for cues that say "for minutes", so nothing looks broken.
- **Sideways motion by foreshortening** (Bewick's tail swing, Hutton's head tilt): try it and look.
- **Impaled prey may stay** on the thorn a few seconds after the shrike leaves.
- **Scene objects as needed**: base scene if several behaviors there would use it and it looks natural there;
  otherwise drawn only for the birds or behaviors that need it.

## Kickoff order

### Step 0: housekeeping (2 PRs)
- **#41 tooling**: add the open sheet fixes from PROGRESS.md (`--close` frames a flock, a trace row per flock bird,
  roll/stride/headThrust/neckExt columns, per-run meta.json, knee-deep wader not "under", `--start=afloat`, the
  `--seed` file-name bug).
- **Audit ledger + rules PR**: the ledger and this plan under `research/animation-audit/`, plus the CLAUDE.md and
  `docs/behaviors.md` rule changes (research first and saved; descriptions follow research; companions; group-only
  behaviors are flock behaviors).

### Step 1: research, always ahead of code
- **Format**: `research/birds/<family>.md`, one section per species: flight style (flap/glide pattern, undulation,
  wingbeat rate, soaring), and for each audited behavior with a gap: what the real bird does that can be drawn
  (pose, rhythm, height, sequence), whether our label and cue are right, and the sources. Condensed, every fact cited.
- **Who**: Sonnet research agents, one per taxonomy file, BirdWeb and Audubon by fetch; All About Birds pages and
  Macaulay stills I read myself in the browser for claims the agents can't settle. I check every agent's sources.
- **Pilot**: Picidae (flicker, woodpeckers, sapsuckers) + Pelecanidae first. I check the format and the sources and
  measure the cost before sending the rest.
- **Order**: the families the next code PRs need first, staying at least two PRs ahead; the rest after, at a pace
  that fits the usage windows.

### Step 2: descriptions (text PRs, per taxonomy file)
- Every species gets its own flight description from research (replacing the generic `fly` cue).
- Cues research shows are wrong are rewritten with sources (Spotted Sandpiper, Sanderling, White-crowned, and any
  others the research turns up). Each PR lists old text, new text and sources.
- Flight parameters that must change to match the new flight description go in the same PR, with sheets and a sweep.

### Step 3: engine PRs (write one, merge one; a helper PR carries its first bird)
1. **Northern Flicker** — M6 bursts + R3 tongue + crouched stance. The user's own example and video.
2. **Brown Pelican** — M1 (fold, height, circle, splash) + pouch. Then terns, kingfisher in their own PRs.
3. **Every tree climbable** — S1, before-and-after sheets for every trunk-climber.
4. **Legs on the water and in the air** — R1, first bird Common Loon (patter, trailing feet); Osprey feet-first follows on M1 + R1.
5. **Far wing and roll** — R2 part 1, first bird Vaux's Swift; then harrier, Short-eared Owl, vulture.
6. **Flock clock and alarm** — M8 part 1, first bird Dunlin (wheel, bank flash); geese, pigeons, waxwings follow.
7. **Eyes, fluff, throat** — R3/R4, first bird Mourning Dove sunbathe (wing lifted, tip, fluff, eyes).
8. **Tail edge and tail fan in flight** — R5 + M4, first bird Dark-eyed Junco; meadowlark, Band-tailed after.
9. **Water dives** — M2, first bird Pigeon Guillemot (wing-propelled ⛔); grebes, cormorants, loon after.
10. **Ground gait** — M5, first bird American Robin (run-stop); pigeons' walk-and-peck after.
11. **Mating tag** — C1, first bird Rock Pigeon strut (with M7 bow, R3 throat).
12. **Companions and group-only flock behaviors** — C2/C3, first bird Townsend's Solitaire (chased bird).
13. **Turns and arcs** — M3, first bird Rufous Hummingbird shuttle (with M4 tail fan).
14. **Cover layer** — S2, first bird Common Yellowthroat.
Then the remaining species, most ID-critical gaps first, each reusing the helpers above.

Every engine PR: research cited from `research/birds/`, a claim table (before / after / evidence), before and after
sheets, a claim check in `src/birds/claims.test.ts` for every claim it fixes (on seeds 1–3), new trace columns or sheet
support for anything those checks need, a blind-review subagent's grades, `npm run verify`, a 20-seed sweep. Claude
never merges.

## Steps (what the owner reviews at a time)
A step is one or two PRs, small enough to review in one sitting; the next step starts after the owner has looked.
- Step 1: tooling (#41: shared trace, claim-check harness, sheet fixes) + the ledger-and-rules PR.
- Step 2: research pilot (Picidae, Pelecanidae) as one research-only PR, with the cost measured.
- Step 3: the Northern Flicker engine PR.
- Step 4: research for the next families + the Brown Pelican engine PR.
- Then one engine PR per step, with the research for the PRs two ahead landing beside it as a research-only PR.
