# True-up plan: the 110 birds left

Written 2026-12-25 from the research in `research/birds/`. A bird's verdicts, facts and proposed wordings are in its family's file; this says what is shared, where things happen and in what order. Read both.

Rule of thumb for every batch: **text first** (most verdicts are wording), then numbers and fields, then an extended helper, and only then a new movement. A behavior whose verdict is "right" gets a claim check and no edit.

## 1. What the scenes already have

**Yard**
| Thing | Where (x) | Used now by |
|---|---|---|
| Lawn: `worms`, `lawnWorms`, `fieldBugs`, `grassBugs`, `lawnSeed`, `grass`, `voles` | 5-44 | robin, crow, gulls, blackbirds, pipit, Killdeer, geese, dabblers, all vole hunters |
| Fir: `cones`, `treeBugs`, twigs, low bough (`bough`), hidden spot by the trunk (`cover`), treetop | 1-24 | chickadees, crossbill, Saw-whet Owl, Cooper's Hawk |
| Bare snag: bark, one limb, treetop | 32 | trunk climbers, flycatchers, singers |
| Seed heads, fallen seed, weed stand (`stemBugs`), goldenrod galls (each only for the birds that use it) | 17-56 | finches, sparrows, doves, game birds, yellowthroat, Downy |
| Shrub: `berries`, `leafBugs`, flowers, thorn, brush, the small-bird `flock` | 42-58 | waxwing, pigeon, tanager, solitaire, warblers, hummingbirds, shrike, hawks |
| Leaf litter (`litterBugs`), fence: two posts and rails | 60-73 | sparrows, thrushes, wrens, Chicken, post singers |
| Oak: `acorns`, `sap`, `leafBugs`, `treeBugs`, low limbs, roost limbs; bare soil under it | 68-98 (soil 68.7 on) | gleaners, jay, sapsucker, dust bathers |
| In the air: `swarm`, `skySwarm` | 42-52, 32-74 | flycatchers, swallows, swift, nighthawk |

**Beach**
| Thing | Where (x) | Used now by |
|---|---|---|
| Snag with bare limbs; dune `grass`, `fallenSeed`, `grassBugs`, `voles` | 1-33 | eagle, vulture, roosts, geese, coot, wigeon, sparrows |
| Drift log (`ants`), wrack line | 20-42 | flicker, gulls, turnstone, songbirds |
| Rocks with `mussels`; `clams`; wet sand (`sandCritters`) | 42-64 | oystercatcher, gulls, crow, all sandpipers and plovers |
| Mud at the water's edge (`shoreMud`) | 57.5-64 | Green-winged Teal |
| Shallows: `minnows`, inner `eelgrass` | 60-72 | heron, yellowlegs, mergansers, dabblers, geese, swan |
| Open water: `shellfish`, `reef` with its ledge, `mud`, `plankton`, `baitfish`, two pilings | 62-94 | divers, auks, loons, grebes, terns, Harlequin, Ruddy |

## 2. What the birds need, put on that list

| Need | Birds | Served by |
|---|---|---|
| Insects in foliage, not on the ground | Black-headed Grosbeak, both kinglets, vireos, warblers, Western Flycatcher (flights inside a tree) | `leafBugs` and `treeBugs` |
| Berries: perched, or snatched in a short hover | robin flock, Western Bluebird, Townsend's Solitaire, waxwing, tanager, grosbeak, Yellow-rumped Warbler, Varied Thrush | the one shrub |
| Browsing (leaves, berries, buds) | Ruffed and Sooty Grouse, in place of scratching | the shrub's `berries`; the fir for a Sooty Grouse in a tree |
| Seed on standing heads | Lazuli Bunting (in place of berries), goldfinch, siskin, Chipping Sparrow | `seedHeads` |
| A drop from a perch to the ground | bluebird, kingbird, Say's Phoebe, kestrel, buteos, owls | posts, snag, oak limbs over `grassBugs` and `voles` |
| Mud and roots at the water's edge | Green-winged Teal, Snow Goose, Trumpeter Swan | built in batches 1 and 2: `shoreMud` (`looksLike: 'mud'`, inshore of the Ruddy Duck's) for the teal only; Snow Goose and swan dig for `eelgrass` in the shallows |
| A victim to rob | Heermann's Gull: a Brown Pelican with fish in its pouch. American Wigeon: a coot or diving duck | birds the app has, as `party` |
| A dense tree to roost in | robin flock | the fir |
| Out of sight before an ambush | Sharp-shinned Hawk | the `cover` perch behind the fir (`Bird.intoCover`) |
| Dust to bathe in | Chicken, pheasant, Bewick's Wren (kestrel: "sometimes", one source, not now) | the soil under the oak, through `at: 'soil'` |
| Wet grass | Wilson's Snipe | nothing fits exactly. The wet sand at the water's edge stays; the text says where the real bird probes |
| Rocks to feed on | Black Turnstone, Pelagic Cormorant | the rocks and the reef |

**New objects: one candidate.** The Ruffed Grouse drums on a fence post now, because the yard has no log, and no source has it on a post. Batch 24 first tries the lower fence rail. If that reads wrong, one plain fallen log at the edge of the leaf litter. Nothing else needs an object.

## 3. Shared movements, poses and drawing

| Movement | Birds | Class, and what it extends |
|---|---|---|
| **Turn in the air** at the bird's own pace | every flying bird | `FlyingBird.rollOver`, timed by `turnRate`; one edge-on curve for `rollOver`, `soarCircles`, `swingRound`, `wheelThrough`, the fish chase and the coots' eagle |
| **A place by its name** | dust bathers; later log, litter, shrub | `World.place`, with `at` in the behavior table; `bareEarth` becomes a call to it |
| **Formation flight** | Canada, Cackling and Snow Goose (V), swan (low, loose line), Brant (low, wavering line) | `travelInFormation` as the White-fronted has it, with shape and height as data |
| **Dive from the surface**: feathers sleek, one two-footed kick, wings closed or half open; food swallowed below | scaups, Ring-necked, Bufflehead, goldeneye, scoters, grebes, loons, cormorants, murre | `diveUnder` and `DiveProfile`. New: a field for "comes up with nothing to show", only if `eats` can't say it |
| **A flock goes under**, together or in a wave, one bird staying up | goldeneye, Bufflehead, Surf Scoter | the existing `diveTogether`; how many stay up is a field |
| **Pattering run** | Horned and Red-necked Grebe, Pacific Loon, murre; short or none: Red-throated Loon, Bufflehead, goldeneye, Ring-necked | `runOnWater`, `runAndFly`; the length per bird |
| **Hover, then drop to the ground** | Say's Phoebe, kingbird, bluebird, kestrel, Rough-legged Hawk, Short-eared Owl | `hoverHunt` is written four times and more. One on `Bird` with height, seconds, number of hangs and what it takes |
| **Watch from a perch, drop on it** | bluebird, kingbird, kestrel, buteos, owls | the raptors' perch hunt and the owls' `pounce`: read both, share what is the same |
| **Glean, with a share of hanging and hovering** | kinglets, vireos, warblers, chickadees, Bushtit | `hangAtTwig` (Paridae) and `hoverGlean` (Regulidae) move to their nearest shared class; each bird has its share of each |
| **Sally**, with range and return | flycatchers, waxwing, warblers, solitaire | `Tyrannidae.sally` and `sallyRange`, `returnChance`: numbers from the study in `tyrannidae.md` |
| **Berry snatched in a hover** | robin flock, bluebird, waxwing, solitaire | an option of `swallowFruit` |
| **Double-scratch** that ends where it began | towhee, Fox, White-throated, Song (sometimes), junco (little); not Chipping | `Passerellidae.doubleScratch`; a share per bird, the rest pecks from the surface |
| **Husk a seed** 2-3 s, husk falling from the side of the bill | Purple Finch, siskin, goldfinch, Evening Grosbeak | what the House Finch has |
| **Gape in the ground** | meadowlark, Brewer's | the starling's |
| **Glide on lowered wings** | Collared-Dove, Mourning Dove | `Columbidae`'s display flight |
| **Tread with the feet** | Bonaparte's Gull as well as the Short-billed; one-foot tremble: Semipalmated Plover, Killdeer | the gulls' on `Larus` moves up to `Laridae`; the plovers' on `Charadrius` |
| **Whirr, then glide** | Ruffed Grouse, pheasant | the quail's flush |
| **Dust bath** | Chicken, pheasant; Bewick's Wren | `Bird.bathe`, already shared by the House Sparrow and the landfowl; the bill rake, head rub and lying on the side as options |
| **Male's red** | flicker, Downy, Hairy, Pileated | first `cheek`, `throat`, `cap`; else one or two `Look` fields for any bird |

**On one bird only, so it stays there:** Bufflehead display, goldeneye kick-throw, waxwing side-hop, Anna's dive, raven roll, Ruffed Grouse drum, Sooty hoot, creeper spiral, screech-owl stub, phalarope spin, shovelers circling.

**Descriptions that name other birds.** Drop the comparison wherever the research calls it wrong, in every batch. A shared text a bird inherits is rewritten for that bird: the owls' hoot, the hawks' soar, "Glean from twig tips", "Sally for insects".

## 4. Batches, in order

One PR each unless noted. *Alone* = matches its research: checks and small text only.

**A. Turning** (plan 1 B). Air as above; the roll follows the direction of flight. Ground: `Pose.yaw` and `turnRound` go; the Rock Pigeon circles his mate on foot. Touches every flying bird; approved birds change only in how they turn.
**B. Places by name** (plan 4 A, B). Nothing moves on screen, except that a flock without soil in its room goes to it.

1. **Geese and swan.** Labels "Graze or tip up" (Canada, Cackling), "Graze or dig for roots" (Snow), "Graze" (swan ashore). Formations. Snow Geese rise as one and circle first. Brant: about as many watching as feeding. Swan: bobs and calls before a run; treads. *Alone:* eelgrass and lookout motions.
2. **Dabbling ducks.** Teal sifts mud. Shoveler sieves forward; a flock circles. Wigeon text; robbing a coot if it comes cheaply through `party`. Pintail and teal courtship texts of their own. *Alone:* spring takeoff.
3. **Bay ducks, Bufflehead, goldeneye.** Dive lengths, nothing in the bill. Two displays instead of one. The goldeneye hen dives and the drakes follow. Scaups: drop the claim that rafts dive together, or show what is sourced (birds at the back fly to the front).
4. **Scoters, Common Merganser.** *Alone*, nearly: Surf Scoter's note on wings, a word or two for the White-winged.
5. **Grebes and loons.** Dive lengths and wordings. Pied-billed: ordinary dives as a rule, sinking when worried, no raft. Red-throated Loon springs up. *Alone:* Pacific Loon.
6. **Cormorants and auks.** Brandt's in a line. Auklet waits on the water. Murrelet: pairs (`flockSize` 2). Murre: wings half open as it dives. *Alone:* wing drying.
7. **Gulls, tern, jaeger.** Heermann's robs a pelican. Out-of-room fishing for a flock (owner approved): the two terns' lines off `EXPECTED_OUT_OF_REACH`, and see whether the pelican takes off the third and last, Heermann's Gull (batch 2 took off two). Glaucous-winged Gull moving backwards in a flock: measure after A. Jaeger: two chases in three fail. *Alone:* tern hover and plunge.
8. **Small shorebirds.** Least picks. Dowitcher stands and probes about once a second. Flock sizes of the plovers. *Alone:* Western Sandpiper.
9. **Other shorebirds.** Phalarope pecks as it spins, male variant. Whimbrel's crab. Turnstone on the rocks. Snipe text; high-tide roosts only where sourced.
10. **Scratching sparrows.** The scratch as above; junco tail; song sparrow a share. *Alone:* Song Sparrow's flight.
11. **Flocking sparrows.** White-throated scratches; Chipping does not. Savannah's zigzag flush apart from feeding, flock spread out. *Alone:* the crowned flocks.
12. **Finches.** Calls on the way up, husking, Purple Finch flock 12.
13. **Blackbirds.** Brewer's head jerk, cowbird's cocked tail and pumping bow, meadowlark gapes and doesn't join a tree roost.
14. **Fruit and seed eaters.** Waxwing passes with its side-hop, back and forth. Grosbeak up in the leaves. Bunting on seed heads; "Sing in pairs" renamed.
15. **Hawks.** Soar text and wing angle for each. Sharp-shinned's ambush. Rough-legged male and female. The shared hover and perch hunt are built here, or in a PR of their own just before.
16. **Falcons.** Kestrel hunts from a perch first. Peregrine misses, strikes with the feet.
17. **Owls.** A hoot text for each. Short-eared hovers. Male and female: Short-eared, Barn. *Alone:* Pygmy-Owl dash, stub pose.
18. **Flycatchers.** Return and range. Western Flycatcher inside the tree. Kingbird's drop and white tail edge.
19. **Swallows.** Flight numbers; the hawking flight after A.
20. **Warblers.** Text for each; Wilson's wags as it hops; shares of hover and sally. Yellow-rumped flock.
21. **Kinglets and vireos.** Golden-crowned hops and hangs. Ruby-crowned has no flock of its own.
22. **Thrushes.** Varied's grab and backward hop. Solitaire sings. Bluebird mostly without a hover; winter flock with berries, shared with the robin flock (plan 3 A), its own PR just before.
23. **Trunks and twigs.** Fee-bee head back; nuthatch in all directions; Bushtit pace; wren's bob; woodpecker males (plan 3 B), Hairy variants. *Alone:* creeper.
24. **Game birds.** Shared bath; browsing grouse; drum; hoot of six notes; Chicken up to roost by stages; pheasant flocks of one sex.
25. **Crow family.** Jay's caches one by one, its hawk call; raven's roll as a series with a drop. *Alone:* raven's soar, once batch 15 has the wing angles.
26. **Three singles.** Anna's dive; Collared-Dove without a bow on every coo; heron flips its fish. *Alone:* Anna's at flowers.
27. **Plan 3 for birds already done.** Osprey and Mourning Dove males and females; nighthawk passage; Bewick's Wren's dust bath.

After that: the engine fixes in `ROADMAP.md`.

**Order that matters:** A and B first; 3 before 4; 8 before 9; 10 before 11; 12 before 14 before 22; 15 before 16, 17 and 25; 18 before 20 before 21.

## 5. Kept as it is until the owner says otherwise
- `MIN_GAP` holds for roosting Bushtits, though real ones touch.
- Names: Warbling Vireo and Whimbrel stay, though both were split.
- Texts with "no source found" and nothing against them stay.
