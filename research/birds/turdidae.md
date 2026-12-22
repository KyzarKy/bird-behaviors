# Thrushes (Turdidae)
Sources used: BirdWeb [BW]; Audubon Guide [AU]; Birds of the World free intro [BOW]; Audubon magazine 2026 [AUM]; Butler, BC Field Ornithologists [BUT]; Queen's Univ. Biological Station project page for Montgomerie & Weatherhead 1997 [MW97]; Montana State Univ. Acoustic Atlas [MSU]; Forest Preserve District of Will County [WC]; National Geographic [NG]; BirdNote [BN]. Full list at the end.
Last researched: 2026-12-10, for roadmap item 2 (animations match descriptions). American Robin only; Townsend's Solitaire not covered here.

Not found in any source read: wingbeat rate in numbers, number or length of steps in a run, length of a stand, angle or direction of the head-cock, whether robins hunt on beaches or in beach grass, what share of berries are taken by hovering versus perched. Could not read: Heppner 1965, Condor 67:247-256 (SORA PDF redirects to digitalcommons.usf.edu root; only search-result snippets seen, marked [HEP65-snippet]); Montgomerie & Weatherhead 1997, Animal Behaviour 54:143-151 (paywalled; read through [MW97] project page and secondary pages); Vanderhoff & Eason 2008, Wilson J. Ornithol. 120 (BioOne page returned empty); Paszkowski 1982 Auk 99:701 and Sallabanks 1993 (SORA redirect); BOW full account (paywalled).

## American Robin (Turdus migratorius)
### Flight
- Behavior tags "Direct Flight, Running"; wing shape "Pointed" [AU].
- "Flight: quick, flicking wingbeats followed by short, closed-wing glides." [NG]
- In long grass robins may hop or fly just above the ground with slow, powerful wingbeats: All About Birds, seen only as a search-result summary (for the browser).
- "Migrates in flocks, often by day" [AU].
- Wingbeat rate in numbers: no source found. Height, takeoff and landing habits: no source found.
- Bearing on the code comment on `Turdidae` ("Strong, direct flight with barely a pause between wingbeats"): "direct" matches [AU]; "barely a pause" is not in any source and [NG] describes short closed-wing glides between bursts. Check the AAB ID page and video before changing.

### Run, stop and stab (`Turdus.wormHunt`, forage) (audit: gaps 2; ❌ 1 runs, 🟡 4 head tilt)
Description now: "Runs a few steps, stops dead and stands tall, cocks its head to one side, then stabs at a worm in the lawn, or at an insect in the beach grass. The head tilt is the bird looking, not listening: its eyes are on the sides of its head."
- Gait: "They move about by both running and hopping" [BW]; "running and hopping on lawns with an upright stance"; "Does much foraging on the ground, running and pausing on open lawns" [AU]; "a run-and-stop pattern typical of terrestrial thrushes", on "lawns and other areas of short vegetation" [NG].
- Sequence (162 sequences by 7 robins, May-June 2020): robins "make alternate short runs or hops and brief pauses"; while searching they stand "erect and motionless"; it "cocks its head to look or listen"; then the "attack", the bill "thrust into the soil to catch the worm" [BUT]. Hops and runs come before each "standing still" event and "might serve to get the worms to move" (author's hypothesis) [BUT].
- Head: robins "frequently turned their heads as if looking at the ground, especially before approaching a worm" [BUT]. Heppner split the worm-finding act into the "head-cock" and the "bill-pounce" [HEP65-snippet]. Eyes on the sides of the head: the bird tilts to look with one eye, then turns to look with the other (K. McGowan, quoted) [WC].
- Feet: "I did not see any robin reposition its feet" during the stand [BUT].
- Companions: during nesting, robins "foraged alone or with one other robin on all occasions, and never in flocks" [BUT]. Outside the breeding season they forage in flocks [AU, BW]. A lone bird on a lawn fits the breeding season; no companion needed.
- Sight vs hearing: Heppner 1965 concluded robins find worms by sight; "Robins seem to peer down into the burrows and jam their bills in those that are occupied" [AUM, WC]. Montgomerie & Weatherhead 1997: in aviary trials robins found buried prey with visual, smell and touch cues removed, and white noise cut their success; "vision is the predominant mode of prey detection", but hearing is used too [MW97, MSU, AUM]. A 2020 field study found "no clear evidence that robins were listening for prey" and concluded the stand is a search for "subtle movements by worms" [BUT]. [AUM] also raises a third reading: the cocked head may point one eye at the sky to watch for predators.
- Step count, run length, stand length, head-cock angle: no source found (for video).
- Bearing on audit ❌ 1 (lands on the worm, no run): every source has runs or hops before each stand [AU, BUT, NG]; the ledger fix (land short, run 2-3 legs) is supported. "Runs" vs hops: both occur [BW, AU, BUT].
- Bearing on audit 🟡 4 (dipped head in side view): sources describe a head-cock that brings one eye to bear [WC] and turning the head "as if looking at the ground" [BUT]; a dipped head is a fair stand-in, a sideways roll is the real pose.
- Verdict on the description: incomplete, one claim wrong.
  - "Runs a few steps": right [AU, NG, BUT] (also hops [BW, BUT]); "a few" unsourced.
  - "Stops dead and stands tall": right ("erect and motionless" [BUT]; "upright stance" [AU]).
  - "Cocks its head to one side": right [HEP65-snippet, BUT, WC].
  - "Stabs at a worm in the lawn": right [BUT, AUM].
  - "Or at an insect in the beach grass": insects on the ground right [BW: "ground-dwelling insects"]; beach grass no source found (keep while open).
  - "Looking, not listening": wrong as an absolute. Sight is the main sense [MW97, BUT], but experiments show it also hears prey [MW97]; the 1965 sight-only view was contradicted [AUM, MW97]. The eyes-on-the-side reason is right [WC].
- Proposed wording: "Runs or hops a few steps, stops dead and stands tall, cocks its head to one side, then stabs its bill into the lawn for a worm, or at an insect in the beach grass. The tilt brings one eye to bear on the ground, since its eyes are on the sides of its head; it mainly hunts by sight, but experiments show it can hear prey in the soil too."

- Used in the app (2026-12-21): three legs of a body length or so (two run, one hopped), a dead stop after each, body upright, then the head rolled to turn one eye to the ground (`Pose.headTilt`), at the last stop one eye and then the other [WC], then the stab, into the soil for a worm. The cue says "short runs or hops" [BUT] and "an insect on the ground" [BW] in place of the unsourced "a few steps" and "beach grass". The lengths, speeds and hold times are drawing choices: no source gives numbers. Flight: closed-wing glides of about a quarter second between bursts of beats [NG]; the length is a drawing choice too.

### Plumage and flocks (re-read 2026-12-21)
- Dark gray-brown back, rusty-orange breast, white spots around the eye like a broken eye-ring, young spotted [BW]. Gray back, brick-red chest, streaks on a white chin, small white spots around the eye and usually on the tail corners; males usually blacker-headed and slightly richer in color than females; juveniles heavily spotted below [AU].
- "About the size of a Robin" is one of Audubon's size classes for other species (its Varied Thrush page): the robin as a yardstick.
- When not nesting it usually forages in flocks [AU]; large flocks outside the breeding season [BW]. No typical number in either; "by the hundreds" [AU]. The app shows it alone (`flockSize` 1), which fits the breeding season only: open question for the owner.

### Berry feeding (no audited unit; for a future behavior or the solitaire cue)
- "In winter, their diet shifts to berries and other fruit"; "Outside of the breeding season, robins tend to form large flocks, often feeding in berry-producing trees" [BW].
- "Feeds heavily on fruit, especially in winter", "mainly wild berries"; "In winter, American Robin flocks gather in wooded areas where trees or shrubs have good crops of berries"; in fall and winter "by the hundreds in roaming flocks, concentrating at sources of food" [AU]. Flocks of hundreds or thousands "track fruit resources" from communal roosts [BOW].
- Robins "make short hovering moves and quick aerial snatches to grab at berries", because berries "may hang from slim stems that won't support the bird's weight" and robins are heavy [BN].
- Perched plucking and swallowing whole: a 1980s grape study (search snippet only, unread) says robins pluck single grapes on the vine and swallow them whole. Share of hover vs perched takes: no source found.
- Bearing on `Myadestes.guardBerries` cue ("Robins and waxwings feed in flocks"): robins right [BW, AU, BOW].

### For the browser (All About Birds)
- Foraging: run/hop and stop, head-cock, sight vs hearing wording — https://www.allaboutbirds.org/guide/American_Robin/lifehistory
- Flight: "slow, powerful wingbeats" low over long grass; any flap-glide wording — https://www.allaboutbirds.org/guide/American_Robin/id
- Berry taking (perched vs hover-snatch) — https://www.allaboutbirds.org/guide/American_Robin/food
- Video (Macaulay Library): run length in steps, stand length, head-cock direction and angle (sideways roll vs dip), hover-snatch at berries, flap-glide rhythm.

## Sources
- [BW] Seattle Audubon BirdWeb, American Robin, https://www.birdweb.org/birdweb/bird/american_robin, accessed 2026-12-10
- [AU] Audubon Guide to North American Birds, American Robin, https://www.audubon.org/field-guide/bird/american-robin, accessed 2026-12-10
- [BOW] Birds of the World, American Robin, introduction, https://birdsoftheworld.org/bow/species/amerob/cur/introduction, accessed 2026-12-10
- [AUM] McGlashen, A., "How Do American Robins Find Worms? Behold the Rich Sensory World of Birds", Audubon magazine, 2026-04-09, https://www.audubon.org/magazine/how-do-american-robins-find-worms-behold-rich-sensory-world-of-birds, accessed 2026-12-10
- [BUT] Butler, R. W., "How do American Robins Find Earthworms?", BC Field Ornithologists, https://bcfo.ca/how-do-american-robins-find-earthworms/, accessed 2026-12-10
- [MW97] Montgomerie, R. D. & Weatherhead, P. J. 1997, "How robins find worms", Animal Behaviour 54:143-151; project page https://research.qubs.ca/projects/how-robins-find-worms, accessed 2026-12-10
- [MSU] Montana State University Acoustic Atlas, "Can robins hear worms?", https://www.lib.montana.edu/acoustic-atlas/acoustic-atlas-blog/posts/can-robins-hear-worms.html, accessed 2026-12-10
- [WC] Forest Preserve District of Will County, "Nature curiosity: How do robins find worms?", 2023-04-14, https://www.reconnectwithnature.org/news-events/the-buzz/nature-curiosity-how-do-robins-find-worms, accessed 2026-12-10
- [HEP65-snippet] Heppner, F. 1965, "Sensory Mechanisms and Environmental Clues Used by the American Robin in Locating Earthworms", Condor 67:247-256, https://sora.unm.edu/sites/default/files/journals/condor/v067n03/p0247-p0256.pdf (not readable; search snippet only), accessed 2026-12-10
- [NG] National Geographic, American Robin, https://www.nationalgeographic.com/animals/birds/facts/american-robin, accessed 2026-12-10
- [BN] BirdNote, "Snatching Berries on the Wing", 2020-03-04, https://birdnote.org/node/15806, accessed 2026-12-10
