# Herons and Egrets (Ardeidae)
Sources used: BirdWeb [BW]; Audubon Guide [AU]; Birds of the World free intro [BOW]; Audubon Magazine, heron necks [AUMAG]; National Wildlife (NWF) 1993 [NWF]; Pennsylvania Game Commission [PGC]; Illinois DNR [ILDNR]; Missouri Dept. of Conservation [MDC]; University of Puget Sound museum [UPS]; East Idaho News, Schiess column [SCH]; UW False Bay student study abstract [UWFB]; Feathered Photography blog [FP]. Full list at the end.
Last researched: 2026-12-10 (second pass 2026-12-25), for roadmap item 2 (animations match descriptions).

Ledger scope: one unit, `Ardeidae.stalk` (D.md), verdict matches, one 🟡 (claim 2, one foot at a time). No ❌, ⛔ or ❓ claims. Flight (neck pulled in) and takeoff are covered from the species and family notes, which make flight claims.

Not found in any source read: a measured Great Blue Heron wingbeat rate (only one observer's count, below), takeoff sequence for this species (crouch, jump, first strokes), walking speed or step timing while stalking, length of a freeze, strike duration in numbers, "like tearing canvas". Could not read: BOW full account (paywalled); Condor v50n04 p148-151 (SORA redirects to digitalcommons.usf.edu); UWFB full paper (abstract only); WDFW heron page (404).

## Great Blue Heron (Ardea herodias)
### Flight
- "flying high overhead, with slow wingbeats, its head hunched back onto its shoulders" [AU]; "often seen flying high overhead with slow wing-beats"; "typically holds its head in toward its body with its neck bent" [BW].
- Behavior tags "Direct Flight, Soaring"; wing shape "Broad, Fingered, Long, Pointed"; wingspan 5 ft 6 in to 6 ft 7 in [AU]; "six-foot wingspan" [BW].
- Wingbeat rate: Peterson saw one "cruise down Manhattan's Fifth Avenue at a leisurely 20 miles per hour, two wingbeats a second" [NWF]. Single observation; no measured study found. (Code `flapRate: 2.3`; a search lead gave 2.7-2.8 /s for night herons and Green Heron, other species, not read.)
- Wing stroke: "deep, pumping wing strokes" (herons generally) [PGC]; "Their wingbeats are deep and slow" [MDC]; "a slow, deliberate wing beat with its feet trailing and a tightly curled neck" [SCH].
- Neck: "held in an 'S' formation during flight" [ILDNR]; "head and neck drawn back in an S-shape" [PGC]; "rubbery neck in a loop" [NWF]. Why: top-heavy bill and neck, "it's better balance not to have something sticking way out in front" (Kushlan) [AUMAG]. Exceptions with the neck out: courting males "flying in circles above the colony with the neck extended" [AU, UPS]; birds arriving at ponds in Green's decoy study had necks stretched out [AUMAG].
- Legs: "legs trailing straight out behind its body" [ILDNR]; "legs held straight to the rear" [PGC]; "collapsible legs trailing like loose baggage" [NWF]. "Well past the tail": no source read (AAB ID page likely; see browser list).
- Takeoff: "Great Blue Herons take off with neck extended, but then pull it into a graceful S shape as they fly" [UPS]. When approached by people, "usually take off in slow flight, with head and neck drawn back in an S-shape" and legs to the rear [PGC]; startled herons "flapped slowly out of the water" [PGC]. Water and duckweed "trailing off of the feet as the heron takes off" [FP, photo blog]. [UPS] (neck out at takeoff) and [PGC] (neck drawn back) differ; video should settle it. Crouch or jump before liftoff: no source for this species.
- Landing: must "alight with care to avoid crippling its appendages" [NWF].
- **Landing, filmed** (one bird onto a nest in a tree, no sign of slow motion) [ML464905, read 2026-12-30]: the legs start down about 0.9 to 1.2 s before touchdown, hang bent under the body at 0.4 to 0.5 s and reach forward for the last 0.2 to 0.3 s. The body tips up steeply for the last 0.5 s, the neck up in an S. Large braking beats until touchdown; then the wings stay half open and raised about 1.5 s more before they fold (not drawn yet). How far the legs bend at touchdown: hidden by twigs, no source.
- Bearing on code: `adjustFlightPose` (neck folded, legs trailing via `legsTrail`) matches [AU, BW, ILDNR, PGC]; `flapRate 2.3` is near the one sourced count of 2/s [NWF]. A takeoff with the neck briefly out then folding is sourced once [UPS].

### Stalk and strike (`forage`)
Description now: "Wades in slow motion, one foot placed at a time, neck easing forward. Freezes completely. The strike itself is too fast to follow; then the head comes up and the fish goes down whole."
- Two methods: "standing still or walking very slowly in shallow water, waiting for fish to swim near" [AU]; "stand silently ... waiting for prey to come by"; "will also stalk prey slowly and deliberately" [BW]; "stand at the water's edge or walk slowly through the shallows"; the Great Blue "usually wades in deeper water" [PGC]; wades "often belly deep" [BOW].
- Waiting posture: "Body erect, head and neck outstretched, it will 'stand and wait'" [NWF]; but also "The neck is drawn back in a curve, and the bird stares intently in front of it" [UPS]; strike often starts "with its head bent back into the coiled 'S'" [AUMAG]. Leaning "slightly toward the sun" to cut glare (Krebs & Partridge, BC coast) [AUMAG].
- Freeze: "can stand still for long periods and then react with lightning speed" [MDC]. Duration in numbers: no source found.
- Strike: "a rapid thrust of the bill" [AU]; "lightning-quick blow, with plenty of force to penetrate the water" [PGC]; "starts off apparently slow, but then extends really, really fast" (Frederick); "in the blink of an eye ... catch prey in its beak or spear it like a kebab" [AUMAG]. "Most prey is captured between the mandibles, but larger fish may be speared" [UPS].
- After the catch: "Usually Great Blue herons spear their prey behind the head, quickly flip it in the air and swallow it head first"; "with a flip of its head ... tossed the squirming fish, caught it and swallowed the snack whole" [SCH]. "Herons swallow food whole" [PGC].
- Alone: herons at False Bay "do not engage in cooperative foraging and prefer to feed solitarily" [UWFB]. Solo animation is right.
- "One foot placed at a time" (ledger 🟡 2): "walking very slowly" [AU], "slowly and deliberately" [BW] support slow steps; a lift-and-place per foot: no text source found (video).
- Verdict on the description: right, slightly incomplete. Slow wading [AU, BW, PGC], freezing [MDC, NWF], too-fast strike [AU, PGC, AUMAG], head up and fish swallowed whole [SCH, PGC] all sourced. Incomplete: the flip of the fish before swallowing head first is sourced and drawable [SCH]; the animation already raises the fish and throws the head back. "Neck easing forward" fits a slow start [AUMAG]; neither it nor "one foot placed at a time" has a direct quote.
- Proposed wording (optional): "Wades in slow motion, neck easing forward, or stands and waits. Freezes completely. The strike itself is too fast to follow; then the head comes up, flips the fish, and it goes down whole, head first."

### Species and family notes (look claims)
- Species note: "Four feet tall" — length 3 ft 2 in to 4 ft 6 in [AU]; "three feet tall" [MDC]; length 42-52 in [ILDNR]. Length is not standing height; "four feet tall" is unsupported by any source read, and [MDC] says three. Suggest "Over three feet tall" or "Four feet long", pending AAB.
- "motionless at the tideline": stands silently waiting [BW]; wades shorelines of oceans [BOW]. Right.
- "slow, deep wingbeats, neck folded, legs trailing well past the tail": slow, deep [AU, MDC, PGC], neck folded [AU, BW, ILDNR], legs trailing [ILDNR, PGC, NWF] right; "well past the tail" not found in text read.
- "Startled, it leaves with a croak like tearing canvas": calls given as "A harsh squawk" [AU], "low call of 'frahnk, frawnk, frawnk'" [ILDNR], "low, harsh 'gwock,' often heard in flight" [MDC]. No source read ties a croak to flushing; "tearing canvas" no source found. The croak was sourced later: see Second pass.
- Family note: hinged neck vertebra — "one uniquely long vertebra in the neck that acts as a sort of hinge" [AUMAG]. Right. Herons tuck the neck, cranes extend it — cranes "fly with their necks extended rather than tucked in like herons" [PGC]. Right.
- Genus note (egrets "chase and stir"): not researched (egrets not in this species list).

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Great_Blue_Heron/lifehistory
- Wades slowly or stands stock still, usually alone. Impales larger fish and often shakes them before swallowing; smaller prey is grabbed. Neck in an S in flight, legs trailing, dangled as it comes in to land. Threat to other herons: walks up with head thrown back, wings out, bill to the sky.

### For the browser (All About Birds, Macaulay video)
- Legs trailing "well past the tail"; height vs length ("four feet tall"); flight style and takeoff — https://www.allaboutbirds.org/guide/Great_Blue_Heron/id
- Croak when flushed, "like tearing canvas" — https://www.allaboutbirds.org/guide/Great_Blue_Heron/sounds
- Video: takeoff (neck out then folding [UPS] vs neck drawn back [PGC]; any crouch or jump; strokes until airborne), lift-and-place steps while stalking, freeze length, fish flip before swallowing — https://search.macaulaylibrary.org/catalog?taxonCode=grbher3&mediaType=video

### Second pass (2026-12-25)
What the first pass left open:
- **Croak when flushed: now sourced.** Generally quiet; disturbed and flying off to safer water, it gives a "kronk-kronk" [BN-H]. Surprised while hunting, it squawks as it leaves [ALM]. Usually silent, but sounds off when disturbed, from sharp squawks to deep croaks [ABC-H]. "Like tearing canvas": still no source; drop the simile, keep the croak: "Startled, it flies off with a harsh, croaking squawk."
- **Stalk and stand.** Standing or walking slowly took 83.8% (SD 26.1) of the time in 50 watches of 20 minutes, San Juan Island, Washington; it stood more on rocks and walked slowly more on a sand flat; quick walking was rare [UW21]. Both "stalk" and "upright stand and wait" are its main methods [UW14]. So the app may show either; on the beach's sand, slow walking with stops fits.
- Depth: knee- and leg-deep herons succeeded more than twice as often as ankle-deep ones (knee about 8.5-12 in, leg 12.7-18 in) [UW14].
- **Waiting posture:** motionless in knee-deep water, neck drawn back in coils [BN-H]. Agrees with [UPS, AUMAG].
- **Strike:** the long neck straightens and the bill grabs or impales the prey [ABC-H]; a forceful plunge of the bill into the water [UW14]. Strikes: 2.01 a minute alone, 1.01 with others near, about 39% successful [UW-snippet]. Misses are therefore normal.
- **Handling:** it shuffles the fish into the bill, then swallows it whole [BN-H]; handling takes noticeable time before the swallow [UW14], longer for bigger prey [UW-snippet]. With [SCH]: turned head first.
- **Wingbeat rate:** still no measured value (Pennycuick 1990, J. Exp. Biol. 150:171-185, may list the species; 403).
- Still not found: crouch or jump at takeoff, step timing, length of a freeze, seconds to swallow.
- Verdict on `forage`: right, slightly incomplete, as before. "One foot placed at a time" and "neck easing forward": no direct source.
- Proposed wording (replaces the one above): "Wades very slowly, or stands and waits with its neck drawn back. Then it freezes, and the neck shoots out too fast to follow. The head comes up with the fish, works it round in the bill and swallows it whole, head first."
- Alone: usually [ABC-H, UWFB]. Male and female: no source read describes a visible difference.

## Sources
- [BW] Seattle Audubon BirdWeb, Great Blue Heron, https://www.birdweb.org/birdweb/bird/great_blue_heron, accessed 2026-12-10
- [AU] Audubon Guide to North American Birds, Great Blue Heron, https://www.audubon.org/field-guide/bird/great-blue-heron, accessed 2026-12-10
- [BOW] Birds of the World, Great Blue Heron, introduction, https://birdsoftheworld.org/bow/species/grbher3/cur/introduction, accessed 2026-12-10
- [AUMAG] Audubon Magazine, "More Than You Ever Wanted to Know About Heron Necks", https://www.audubon.org/magazine/more-you-ever-wanted-know-about-heron-necks, accessed 2026-12-10
- [NWF] National Wildlife Federation, National Wildlife 1993, "Bird of Myth and Elegance", https://nwf.org/Magazines/National-Wildlife/1993/Bird-of-Myth-and-Elegance, accessed 2026-12-10
- [PGC] Pennsylvania Game Commission, Herons, https://www.pa.gov/agencies/pgc/wildlife/discover-pa-wildlife/herons, accessed 2026-12-10
- [ILDNR] Illinois DNR, Wild About Birds: Great Blue Heron, https://dnr.illinois.gov/education/wildaboutpages/wildaboutbirds/wildaboutbirdspelicans/wabgreatblueheron.html, accessed 2026-12-10
- [MDC] Missouri Department of Conservation, "Gawking at the Great Blue Heron", https://mdc.mo.gov/blogs/discover-nature-notes/gawking-great-blue-heron, accessed 2026-12-10
- [UPS] University of Puget Sound, Slater Museum, Great Blue Heron, https://www.pugetsound.edu/great-blue-heron, accessed 2026-12-10
- [SCH] East Idaho News, Schiess, "Great Blue Heron – Ultimate fishermen", https://www.eastidahonews.com/?p=256857, accessed 2026-12-10
- [UWFB] UW ResearchWorks, "Foraging Behavior and Success in Great Blue Herons at False Bay, San Juan Island" (abstract), https://digital.lib.washington.edu/researchworks/items/5cc852b4-a9aa-4914-9398-65f55ac2fd21, accessed 2026-12-10
- [FP] Feathered Photography, "Fourteen image series of a great blue heron taking off and in flight", https://featheredphotography.com/blog/2018/10/23/fourteen-image-series-of-a-great-blue-heron-taking-off-and-in-flight/, accessed 2026-12-10
- Added 2026-12-25:
- [BN-H] BirdNote, Great Blue Heron, https://birdnote.org/node/10902
- [ALM] The Old Farmer's Almanac, https://almanac.com/bird-sounds-great-blue-heron
- [ABC-H] American Bird Conservancy, https://abcbirds.org/bird/great-blue-heron/
- [UW14] Rillera, Sebek & Vitruk 2014, student report, Friday Harbor Laboratories, https://digital.lib.washington.edu/researchworks/bitstreams/3e33676c-5508-48a4-9612-3478b69e1e94/download
- [UW21] Clark, Harbaugh & Jadallah 2021, student report, https://digital.lib.washington.edu/researchworks/bitstreams/f9df7b6a-eeb1-4997-8a6a-e0bd6c97a851/download
- [ML464905] Macaulay Library video, Great Blue Heron, https://macaulaylibrary.org/asset/464905, watched 2026-12-30
- [UW-snippet] other False Bay student reports, search excerpt only
