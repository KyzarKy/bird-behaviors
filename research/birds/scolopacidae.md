# Sandpipers (Scolopacidae): Dunlin, Sanderling and Spotted Sandpiper
Sources used: BirdWeb [BW-DUNL], [BW-SAND]; Audubon Guide [AU-DUNL], [AU-SAND]; Birds of the World free intros [BOW-DUNL], [BOW-SAND]; Audubon Magazine 2009 on flocking (quotes Potts) [AUMAG]; BirdNote / Audubon News on Dunlin and Peregrines [BN]; Dekker & Ydenberg 2004, Condor [DY04]; Martins et al. 2013, PLoS ONE [MA13]; National Park Service [NPS]; Illinois DNR [ILDNR]. Full list at the end.
Last researched: 2026-12-10, for roadmap item 2 (animations match descriptions). Other species of the family not covered in this pass.

Not found in any source read: wingbeat rate in numbers for either species; Sanderling flock wheeling or flashing in unison; a Sanderling calling on takeoff; the height or path of a Sanderling flush flight; the timing of Sanderling runs against the wave (seconds, metres); "legs a blur"; whether a Dunlin flock lands together after a wheel. Could not read: BOW full accounts (paywalled); Potts 1984, Nature 309:344 (Springer login redirect; known only through [AUMAG] and a search-result summary of its abstract); Connors et al. 1981, Auk 98:49 (SORA redirect); USGS Patuxent ID page for Sanderling (HTTP 403).

## Dunlin (Calidris alpina)
### Flight
- Behavior tags "Direct Flight, Rapid Wingbeats, Running, Walking"; wing shape "Pointed, Tapered" [AU-DUNL].
- "In flight it has white underwings, a white line down the middle of the upperwing"; "The white underwings are especially distinctive in flight" [BW-DUNL].
- Wingbeat rate in numbers: no source found.

### Probe the sand (`Scolopacidae.probe`) (audit: gaps 2; ❌ 1 walks without stopping, 🟡 2 stitch depth)
Description now: "Walks without stopping and pushes the bill in again and again, like a sewing machine, feeling for worms and tiny crabs. Compare where each species feeds: Western in the shallows, Dunlin at the edge, Least on the dry mud above."
- Methods: "Forages by picking at items on surface or by probing in mud, sometimes with very rapid 'stitching' motion, probing several times per second" [AU-DUNL]. "they either pick food from the surface or probe in the mud" [BW-DUNL].
- Gait: "They feed on exposed mud or in shallow water, making short runs interspersed with periods of feeding" [BW-DUNL]. Measured on Tagus estuary mudflats: "134±6.0 (SE) steps/min in winter and 163±6.1 (SE) steps/min in spring", with "74.0±2.8 (SE) pecks/min in winter and 72.3±5.5 (SE) in spring"; the lower winter step rate "results from the prolonged searching times" of probing [MA13]. So the bird keeps stepping while it feeds, but slows or pauses while probing.
- Probe depth: a probe is defined as "more than 5 mm of the bill" in the sediment [MA13]. Winter birds "predominantly adopted a tactile foraging technique (probing)", mostly for small buried bivalves; spring birds used "a visual foraging strategy", pecking for worms [MA13]. **2026-12-30:** Mostly less than a quarter inch (6 mm) deep. The two can both be right: a probe just over 5 mm counts in the study. The app pushed the bill in 21 mm at every thrust; since 2026-12-30 three stops in four stay at 6 mm. [AAB-LH 2026-12]
- Prey: "Clams, worms, insect larvae, and amphipods figure prominently in the diet" [BOW-DUNL]; on the coast "wide variety of small creatures found in intertidal zone" [AU-DUNL]. Crabs named for Dunlin: no source found.
- Where: "exposed mud or in shallow water" [BW-DUNL]; winter "mainly mudflats, but also sand beaches, rocky shores" [AU-DUNL]. Feeds by day or night with the tide [BW-DUNL, AU-DUNL].
- Verdict on the description: incomplete. "Walks without stopping" is contradicted: BirdWeb says short runs with periods of feeding between [BW-DUNL]; steady stepping during foraging is measured [MA13], so the right picture is walk, slow, stitch, walk on (the ledger's fix "walk between stitches of 2-3 stitches each" fits this). "Again and again, like a sewing machine" is right ("stitching", "several times per second" [AU-DUNL]). "Feeling for" is right (tactile probing [MA13]). "Worms" right [BOW-DUNL, MA13]; "tiny crabs" has no Dunlin source (clams and amphipods do [BOW-DUNL]). "Dunlin at the edge" matches "exposed mud or shallow water" [BW-DUNL]; the comparison with Western and Least is outside this file (other species).
- Proposed wording (Dunlin part; the comparison sentence unchanged): "Walks over wet mud in short runs, stopping to push the bill in several times a second in a rapid stitch, like a sewing machine, feeling for small clams, worms and tiny crustaceans."

### Wheel as a flock (`Calidris.wheelTogether`) (audit: gaps 3; ❌ 3 over the water, ❌ 5 flash, 🟡 4 banking)
Description now: "The whole flock lifts at once and flies low and fast over the water, twisting and banking in unison, so the flock flashes dark backs, then white underwings, before it swings back in and lands together."
- Twisting and banking in unison: "in flight, these flocks may twist and bank in unison, in impressive aerial maneuvers" [AU-DUNL]. "As a flock twists and turns together in flight, white flashes of underwing are evident from a distance" [BW-DUNL].
- The flash: "they all veer at the same moment, flashing their bright white underparts" and the flock reforms "into an hourglass shape with shocking swiftness"; "By turning rapidly or simply tilting a bit on their axis, dunlins are able to shift the appearance of their plumage", "creating a swift flashing effect that might startle or confuse predators" [AUMAG]. "the shorebirds flash white and dark, rippling through the sky" when a Peregrine dives on the flock [BN]. Drawable: a small tilt is enough to switch the side shown; the white is underwing [BW-DUNL] and underparts [AUMAG].
- How the turn spreads: from frame-by-frame film of Dunlin flocks, Potts showed "a turn ripples through a flock" like a stadium wave; the wave propagates "at least three times faster" than if birds watched only their nearest neighbours [AUMAG]. Per a search-result summary of the Potts 1984 abstract (not read directly): one bird may start the manoeuvre, and the wave starts slowly then speeds up. Drawable: a fast ripple across the flock, not a perfectly simultaneous flip of every bird. Ripple speed in m/s or ms per bird: no source found.
- Why and where: displays are "most impressive" when "trying to escape predation by Peregrine Falcons and Merlins" [BW-DUNL]. At Boundary Bay, BC, "Dunlin flocks fly out over the ocean and remain in flight for 2-4 hr until the tide turns" at high tide, "Flying far from shore, at varying altitudes depending on weather conditions" [DY04]. Peregrine attacks succeeded 44% of the time over the shore zone vs 11% over tide flats and ocean [DY04].
- Lifting at once: a stealth Peregrine attack could catch a Dunlin "the moment the flock flushed in alarm" [DY04] (implies a mass flush; no source states timing).
- "Low": no source found ("varying altitudes" [DY04]). "Swings back in and lands together": no source found.
- Verdict on the description: right on the main claims, by claim: twisting and banking in unison right [AU-DUNL, BW-DUNL]; flashing dark and white right [BW-DUNL, BN, AUMAG] (the ledger ❌ 5 needs the roll/tilt; "tilting a bit" is enough [AUMAG]); over the water right [DY04] (ledger ❌ 3: the flock must go out over the water). "Low" and "lands together" unsourced: keep while video is checked.
- Proposed wording: none yet (pending video on "low" and the landing). If those fail: "The whole flock lifts and flies out over the water, twisting and banking in unison; each turn ripples through the birds, so the flock flashes dark backs, then white underwings, before it swings back in."

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Dunlin/lifehistory
- Probes all round where it stands, then walks on. Mostly probes less than a quarter inch deep. Swallows at once, prey drawn up the bill by water. (Nothing on how a flock wheels or lands.)

## Sanderling (Calidris alba)
### Flight
- Behavior tags "Direct Flight, Rapid Wingbeats, Running"; wing shape "Pointed, Tapered" [AU-SAND].
- "In flight, shows a bold white wing stripe" [AU-SAND]; "a white stripe on each wing that can be seen when the bird is in flight" [ILDNR].
- Wingbeat rate, flight height, flush-flight path: no source found.

### Chase the wave edge (`Calidris alba.chaseWaves`) (audit: gaps 4; ❌ 2 no wave, 🟡 1, 4, 5)
Description now: "Races down the wet sand after a wave slides back, stabs at the tiny crabs and worms it uncovered, and sprints back up the beach ahead of the next one, legs a blur. Other sandpipers keep away from the surf."
- "running down to the water's edge with an outgoing wave, and racing back up the beach to avoid the next incoming wave" [BW-SAND]. "move quickly, running ahead of incoming waves and chasing after receding ones" [BOW-SAND]. "runs up and down the beach 'like a clockwork toy,' chasing the receding waves" [AU-SAND]. "often seen running toward and then away from waves" [ILDNR].
- Speed: "the only sandpiper that lacks a hind toe, which allows it to be a strong runner" [BW-SAND]; lacking a hind toe enables it "to run fast" [NPS]. Run speed in numbers: no source found. "Legs a blur": no source found ("clockwork toy" [AU-SAND] is the nearest).
- Feeding: "Chases the waves mostly to find sand crabs, which lie buried in intertidal zone" [AU-SAND]; "pick and probe wet sand left by receding waves" [NPS]; "They feed by probing, and leave bands of holes along a beach" [BW-SAND]; also "move rapidly while picking items from surface" [AU-SAND].
- Others in the surf: "Dunlins and Western Sandpipers also do this, so this behavior is not diagnostic" [BW-SAND].
- Wave period, run length, time at the water before turning: no source found (needs video).
- Verdict on the description: wrong on one claim. Down after the wave, back ahead of the next: right [BW-SAND, BOW-SAND, AU-SAND] (ledger ❌ 2: needs a moving wave edge). Stabs at tiny crabs it uncovered: right [AU-SAND, NPS]. "Worms": no Sanderling source read (a paper title found in search, Ardea 97(1), reports "low dietary importance of polychaetes"; not read). "Legs a blur": unsourced. "Other sandpipers keep away from the surf": wrong [BW-SAND].
- Proposed wording: "Races down the wet sand after a wave slides back, probes and picks for the sand crabs it uncovered, and sprints back up the beach ahead of the next one. Dunlin and Western Sandpipers sometimes do it too, but none so steadily."
  (Note: "none so steadily" leans on "the quintessential surf-dodger" [BW-SAND] and "At most seasons found on sandy beaches washed by waves" [AU-SAND]; drop the clause if the owner wants a stricter reading.)

### Flush and wheel (`Calidris.wheel`) (audit: gaps 3; 🟡 3 hairpin, ❌ 4 no flock wheel, ❌ 5 no flash)
Description now: "Takes off calling, swings out over the water and back in a low, fast arc. In a flock the whole group turns at once and the flash alternates between dark backs and white bellies."
- Flocking: "Sanderlings flock, and members of different flocks interchange freely" [BW-SAND]; "Sanderlings feed in flocks" [ILDNR]; non-breeders "roam in conspecific, non-territorial flocks" [BOW-SAND].
- Synchronized turning or flashing in Sanderling flocks: no source found in BirdWeb, Audubon, BOW intro, NPS or Illinois DNR, nor in a web search (ledger Rules question 6).
- Calling on takeoff: no source found. Out over the water and back, low, fast arc: no source found.
- Visible in flight: the bold white wing stripe [AU-SAND, ILDNR], so a flash would read as the wing stripe, not only the belly.
- Verdict on the description: unsourced, not yet wrong. Every claim lacks a source so far. Per the brief, keep it while the browser and video search is open. If nothing turns up, the description PR drops the flock sentence (and Sanderling does not get `wheelTogether`). The Dunlin's flock-wheel sources [BW-DUNL, AU-DUNL, AUMAG] cover Dunlin only.
- Proposed wording (only if browser and video find no support): "Takes off and flies off low along the beach, the white wing stripe flashing, then drops back to the sand a little way on." Even this needs a source for "low along the beach" before use; otherwise reduce to "Takes off, flashing a bold white wing stripe, and lands again farther along the beach."

### Added 2026-12-21 (read through a page-summarizing fetch, for the Dunlin and Sanderling true-up)
- Sanderling flock flight, sourced now: "They fly in tightly coordinated, often very large flocks that swoop low over the waves", and "land on the run in front of waves" [UCR]. "Flocks take flight when disturbed and fly quickly to a nearby area of shore to continue foraging"; flocks from a few birds to over 80, "tightly packed" [ADW-SAND]. Under threat from a falcon, a tight ball that careens erratically over the ocean (a search summary of the All About Birds life history page; page not read). So Sanderling gets `wheelTogether`. Still unsourced: calling on takeoff; the whole flock showing backs, then bellies.
- Sanderling in flight: "a white wing stripe that is bordered by black" [ADW-SAND]. Winter food includes sand crabs, isopods and polychaete worms [ADW-SAND]. "Bicycling" action of the legs [WIKI-SAND].
- Dunlin turns: "the entire flock will turn in a coordinated motion", which can create "a flash of color from light to dark"; no apparent leader; by day a "stitch feed method" of rapid probing [BK-DUNL]. Still unsourced: how low the flock flies; landing together.
- Nothing was looked up for Western and Least Sandpipers; they keep the old `probe` and `wheel` descriptions.

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Sanderling/lifehistory
- Runs down after a wave to take what it leaves or probe the wet sand; also skims shallow pools on the run. Roosts on beaches in closely packed flocks, up to thousands, standing or squatting against the wind and jostling for the least exposed places. From a falcon the flock flies up in a tight ball that careens over the sea.

### For the browser (All About Birds, Macaulay Library)
- Dunlin flock: low over water? lands together after wheeling? Not on the Life History page. ML video of Dunlin flocks wheeling (count the turns, height over water, ripple across the flock, landing).
- Dunlin probing rhythm on video: stitches per bout, steps between bouts — ML Dunlin foraging clips.
- Sanderling: does a flock flash as it turns? calls on takeoff? flight height and path when flushed: not on the Life History page — ML Sanderling flock-flight video.
- Sanderling wave chase timing: seconds per run down and up, distance, how long it probes before turning, leg cadence ("blur") — ML Sanderling foraging video; also https://www.allaboutbirds.org/guide/Sanderling/food for worms vs crabs.

## Sources
- [BW-DUNL] Seattle Audubon BirdWeb, Dunlin, https://www.birdweb.org/birdweb/bird/dunlin, accessed 2026-12-10
- [BW-SAND] Seattle Audubon BirdWeb, Sanderling, https://www.birdweb.org/birdweb/bird/sanderling, accessed 2026-12-10
- [AU-DUNL] Audubon Guide to North American Birds, Dunlin, https://www.audubon.org/field-guide/bird/dunlin, accessed 2026-12-10
- [AU-SAND] Audubon Guide to North American Birds, Sanderling, https://www.audubon.org/field-guide/bird/sanderling, accessed 2026-12-10
- [BOW-DUNL] Birds of the World, Dunlin, introduction (free part), https://birdsoftheworld.org/bow/species/dunlin/cur/introduction, accessed 2026-12-10
- [BOW-SAND] Birds of the World, Sanderling, introduction (free part), https://birdsoftheworld.org/bow/species/sander/cur/introduction, accessed 2026-12-10
- [AUMAG] Audubon Magazine, "How a Flock of Birds Can Fly and Move Together" (March-April 2009; quotes W. Potts on his Dunlin films), https://www.audubon.org/magazine/march-april-2009/how-flock-birds-can-fly-and-move-together, accessed 2026-12-10
- [BN] BirdNote, Dunlin and Peregrine Falcons (same story as Audubon News, https://audubon.org/news/how-peregrine-falcon-comeback-has-forced-dunlins-adapt, not read), https://birdnote.org/node/14664, accessed 2026-12-10
- [DY04] Dekker, D. & Ydenberg, R. 2004. Raptor predation on wintering Dunlins in relation to the tidal cycle. Condor 106(2):415-419. PDF: https://www.sfu.ca/biology/wildberg/NewCWEPage/papers/DekkerYdenbergCondor04.pdf, accessed 2026-12-10
- [MA13] Martins, R.C., Catry, T., Santos, C.D., Palmeirim, J.M. & Granadeiro, J.P. 2013. Seasonal variations in the diet and foraging behaviour of Dunlins Calidris alpina in a South European estuary. PLoS ONE 8(12): e81174. https://pmc.ncbi.nlm.nih.gov/articles/PMC3849249/, accessed 2026-12-10
- [NPS] National Park Service, Sanderling, https://www.nps.gov/articles/sanderling.htm, accessed 2026-12-10
- [ILDNR] Illinois DNR, Wild About Birds: Sanderling, https://dnr.illinois.gov/education/wildaboutpages/wildaboutbirds/wildaboutbirdsshorebirds/family---scolopacidae/wabsanderling.html, accessed 2026-12-10
- [UCR] Mark Chappell, University of California Riverside, Sanderlings in flight, https://faculty.ucr.edu/~chappell/INW/birds2/sanderlingsfly.shtml, accessed 2026-12-21
- [ADW-SAND] Animal Diversity Web, Calidris alba, https://animaldiversity.org/accounts/Calidris_alba, accessed 2026-12-21
- [BK-DUNL] BioKIDS (Animal Diversity Web), Calidris alpina, https://biokids.umich.edu/critters/Calidris_alpina/, accessed 2026-12-21
- [WIKI-SAND] Wikipedia, Sanderling, https://en.wikipedia.org/wiki/Sanderling, accessed 2026-12-21
- Not read (lead only): Potts, W.K. 1984. The chorus-line hypothesis of manoeuvre coordination in avian flocks. Nature 309:344-345, https://www.nature.com/articles/309344a0

## Spotted Sandpiper (Actitis macularius)
Sources used (this section): BirdWeb [BW-SPSA]; Audubon Guide [AU-SPSA]; Birds of the World free intro [BOW-SPSA]; Missouri Dept. of Conservation [MDC-SPSA]. Last researched: 2026-12-10, for roadmap item 2.

Not found in any source read: teeter rate in numbers (a web-search summary cites a 1919 Yosemite account, Grinnell & Storer, "Animal Life in the Yosemite", as "every second or two"; the NPS pages that should hold it returned the Park History landing page, so not read); wingbeat rate in numbers; whether it teeters when alarmed or in flight. Could not read: BOW full account (paywalled; Reed, Oring & Gray 2013 is the likely source for rates); Tennessee Wildlife Resources Agency page (HTTP 403).

### Flight
- "they fly low over the water with shallow, stiff wing-beats and bursts of flapping and gliding" [BW-SPSA].
- "When startled, it skims away low over the water, with rapid bursts of shallow wingbeats and short, stiff-winged glides"; "Bobbing behavior and stiff flight are good clues" [AU-SPSA].
- "The unique flight of this species-low over the water with shallow, stiff wing beats-is also characteristic" [BOW-SPSA].
- "flies with stiff, rapid wingbeats"; "stiff, shallow wingbeats" [MDC-SPSA].
- Behavior tags "Direct Flight, Rapid Wingbeats, Running"; wing shape "Pointed, Short, Tapered" [AU-SPSA].
- Drawable: low over the water, wings stiff with a shallow stroke (small amplitude), rapid; flapping comes in bursts broken by short glides on stiff wings [BW-SPSA, AU-SPSA]. Height in metres, wingbeat rate, burst and glide lengths: no source found.

### Probe the sand (`Actitis.forage`) (audit: gaps 2; ⛔ 1 walks without stopping, ❌ 2 sewing machine)
Description now: "Walks without stopping and pushes the bill in again and again, like a sewing machine, feeling for worms and tiny crabs. Compare where each species feeds: Western in the shallows, Dunlin at the edge, Least on the dry mud above."
- Methods: "Picks up items from surface of ground or water; snatches flying insects out of the air"; "Plucks small items from shallow water"; "On open flats, may crouch low, stalk slowly, then dash forward to catch insects or small crabs" [AU-SPSA]. "they pick up items from the surface of the ground or water, but will also grab insects out of the air"; "They forage right at the edge of a body of water" [BW-SPSA].
- Probing: MDC says "They forage actively, probing mud and sand with their slender bills, sometimes darting or lunging after prey" [MDC-SPSA] (the paragraph reads as a general sandpiper note; BirdWeb lists probing only as a family technique, not for this species [BW-SPSA]). Repeated rapid stitching: no source found for this species.
- Gait while feeding: "Teeters and nods as it walks, constantly bobbing its tail" [MDC-SPSA]; bobs its rear "while walking along shorelines" [AU-SPSA]. Drawable: walk with the teeter running, stop or crouch, stalk, dash, single pick or snatch. Pick rate, steps between picks: no source found.
- Prey: "a wide variety of insects, also earthworms, crabs, crayfish, small mollusks" [AU-SPSA]; "insects, crustaceans, worms, other invertebrates, and fish" [MDC-SPSA]. So worms and crabs are right.
- Where: "Pebbly lake shores, ponds, streamsides; in winter, also seashores" [AU-SPSA]; prefers fresh water, salt water in migration, including beaches [BW-SPSA]. Solitary, "seldom seen in flocks" [BW-SPSA].
- Verdict on the description: wrong (for this species; the cue is the inherited Scolopacidae one, ledger Rules question 5). "Walks without stopping": no source; sources describe walking with stops, crouching, slow stalking and a dash [AU-SPSA]. "Pushes the bill in again and again, like a sewing machine": no Spotted Sandpiper source; it mainly picks from the surface and snatches insects [AU-SPSA, BW-SPSA]; probing is named only by MDC, without repetition [MDC-SPSA]. "Feeling for": no source (picking and stalking are visual by description, but no source says "visual" either). "Worms and tiny crabs": right [AU-SPSA]. The comparison sentence is about other species. The animation (walk, teeter, one peck, crab) is closer to the sources than the cue.
- Proposed wording (a label of its own, e.g. "Pick and stalk"): "Teeters along the water's edge, picking insects and small crabs off the ground or the shallows. On open flats it may crouch, stalk slowly, then dash forward to grab one, and it snaps flying insects out of the air."

### Teeter (`Actitis.teeter`) (audit: gaps 2; 🟡 1 rear half, 🟡 3 feeding/standing/alarmed)
Description now: "The rear half pumps up and down about three times a second, whether feeding, standing or alarmed. Other sandpipers do not do this constantly; a bobbing tail at the water's edge is nearly enough to name it."
- Rear half: "bobs the rear half of its body up and down in an odd teetering motion" [AU-SPSA]; "bobbing their rears up and down" [BW-SPSA]. MDC adds the head: "Teeters and nods as it walks, constantly bobbing its tail" [MDC-SPSA]. Drawable: the rear pumps; the front nods but less is said about it (amplitude ratio: no source found). Supports the ledger fix (rear moves more than the head).
- Rate, 2026-12-23: the owner compared the app's 2.9 a second with a video and it matches. Kept.
- Rate: "about three times a second": no source found. The only lead is "every second or two" from the 1919 Yosemite account via a search summary (not read; it conflicts with three per second). Needs video or the BOW full account.
- When: while walking [AU-SPSA, MDC-SPSA]; "constantly" [MDC-SPSA]; "teetering along the water's edge" [BOW-SPSA]. While standing still or when alarmed: no source found. In flight it does not apply (no source either way).
- Distinctiveness: "this can be a good way to identify them" [BW-SPSA]; "Bobbing behavior and stiff flight are good clues" [AU-SPSA]; common names "teeter-peep, teeter-bob" [BOW-SPSA]. "Other sandpipers do not do this constantly": no source compares directly.
- Verdict on the description: incomplete. Rear half pumping: right [AU-SPSA, BW-SPSA]. "About three times a second": unsourced and possibly wrong (lead says every second or two). "Feeding, standing or alarmed": only walking/feeding and "constantly" are sourced. "Nearly enough to name it": right in substance [BW-SPSA, AU-SPSA]. Keep the unsourced parts while the browser and video search is open.
- Proposed wording (if rate and alarm stay unsourced): "Bobs the rear half of its body up and down almost constantly as it walks the water's edge, nodding as it goes. The teetering, with its stiff, low flight, is enough to name it."

### What the app uses (2026-12-21)
- Teeter: "constantly raises and lowers its rear in a characteristic 'teetering' gait while walking and feeding" [ABC-SPSA], with [AU-SPSA, BW-SPSA, MDC-SPSA]. The rear and tail pump all the while it is on its feet; the head nods as it walks [MDC-SPSA].
- Forage: "may probe into sand or mud with its bill, chase prey on foot or in mid-air, and glean insects off vegetation" [ABC-SPSA]; picking, plucking from shallow water, crouch, stalk, dash and flying insects [AU-SPSA, BW-SPSA]. ABC's "may probe" is not in the description.
- Prey also: "midges, mayflies, flies and their aquatic larvae"; "grasshoppers, beetles, worms, snails, and small crustaceans" [ABC-SPSA].
- Still unsourced: the bob rate (the app keeps 2.9 a second, from before) and teetering while alarmed. The Grinnell and Storer page still can't be fetched (nps.gov serves the landing page, npshistory.com resets the connection).

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Spotted_Sandpiper/lifehistory
- Walks a winding path and darts at prey, the tail end bobbing smoothly almost all the time; probes, lunges, picks from plants, snaps at flying insects. Flies low over water, stuttering bursts of fast beats with very short glides. (No rate.)

### For the browser (All About Birds, Macaulay Library)
- Teeter: rate per second, rear vs head movement, does it teeter standing still and when alarmed — https://www.allaboutbirds.org/guide/Spotted_Sandpiper/id; ML clips of a standing and a walking bird (count bobs per second, how many clips agree).
- Forage: picks per minute, steps between picks — https://www.allaboutbirds.org/guide/Spotted_Sandpiper/food; ML foraging clips.
- Flight: wingbeat rate, burst and glide lengths, height over water, takeoff and landing (does it teeter right after landing?) — https://www.allaboutbirds.org/guide/Spotted_Sandpiper/id; ML flight clips.
- Lead to read: Grinnell & Storer 1924 (field notes 1919), "Animal Life in the Yosemite", Spotted Sandpiper ("every second or two") — https://www.nps.gov/parkhistory/online_books/grinnell/birds26.htm returned a landing page to the fetcher; try in the browser.

### Sources (Spotted Sandpiper)
- [BW-SPSA] Seattle Audubon BirdWeb, Spotted Sandpiper, https://www.birdweb.org/birdweb/bird/spotted_sandpiper, accessed 2026-12-10
- [AU-SPSA] Audubon Guide to North American Birds, Spotted Sandpiper, https://www.audubon.org/field-guide/bird/spotted-sandpiper, accessed 2026-12-10
- [BOW-SPSA] Birds of the World, Spotted Sandpiper, introduction (free part), https://birdsoftheworld.org/bow/species/sposan/cur/introduction, accessed 2026-12-10
- [ABC-SPSA] American Bird Conservancy, Spotted Sandpiper, https://abcbirds.org/birds/spotted-sandpiper/, accessed 2026-12-21
- [MDC-SPSA] Missouri Department of Conservation, Field Guide: Spotted Sandpiper, https://mdc.mo.gov/node/219150, accessed 2026-12-10

# Added 2026-12-25: eight more sandpipers
Western Sandpiper, Least Sandpiper, Short-billed Dowitcher, Black Turnstone, Greater Yellowlegs, Red-necked Phalarope, Whimbrel, Wilson's Snipe. Keys for this part are listed at its end. [BENT1] and [BENT2] are public-domain species accounts from the 1920s that also quote other observers.

## Cues shared by these species
### Probe the sand (`forage`, on Western, Least, Dowitcher and Snipe)
Description now: "Walks without stopping and pushes the bill in again and again, like a sewing machine, feeling for worms and tiny crabs. Compare where each species feeds: Western in the shallows, Dunlin at the edge, Least on the dry mud above."
- The comparison is right: Western feeds in deeper water than other peeps [BW-WESA], Least at the upper edge of the flats, often in the plants [BW-LESA].
- The four birds feed in four different ways (below), so one cue can't fit them all. By species: **Western** probes as it walks; **Least** picks; **Dowitcher** stands in one spot and probes deep; **Snipe** probes slowly in wet grass.

### Roost together at high tide (`roostTogether`, on all eight)
Description now: "When the tide covers the feeding flats, the flock packs close together on the upper beach, every bird facing the same way into the wind, many hunched with the bill tucked into the back feathers, until the water drops again."
- Shorebirds in general: at high tide they rest, preen, digest and sleep in groups or large flocks on the upper beach or nearby, returning to places used before [QLD]. One leg tucked up is common in sandpipers, turnstones and plovers [NZP-LEG]. **Facing into the wind: no source found for any species.** **2026-12-30:** Now sourced for the Sanderling only: packed flocks, standing or squatting against the wind, jostling for the least exposed places. For the others still no source. [AAB-LH 2026-12]
- Whimbrel: right. Dense roosts at high tide, often a long flight from the feeding flats [BW-WHIM]. They squat on the sand with the bill tucked, or stand on one leg, with at least one bird on guard [BENT2]. One flock roosted at the water's lower edge and moved only when the rising water reached it [DANN].
- Dowitcher: partly. At high tide it goes to salt marsh or meadow to rest and sleep. There it often "lies close", which in Bent means that it sits tight until nearly stepped on, as a snipe does; the birds flush singly [BENT1] (corrected 2026-12-26: it does not say that they lie close together, or that most lie down). Not the upper beach.
- Turnstone: rocks and jetties, often with other rock shorebirds [key-snippet, All About Birds]. Not packed on sand. **2026-12-30:** Feeds and roosts mostly on rocks: the snippet is confirmed. [AAB-LH 2026-12]
- Yellowlegs: offshore rocks and reefs where feeding is tidal [ADW-GRYE]; often stands on one foot [STAN]. **2026-12-30:** Rather solitary by day, but roosts at night in fairly dense flocks with other shorebirds. [AAB-LH 2026-12]
- Least: usually roosts alone or in small groups [BW-LESA], so a packed flock of 20 is wrong for it. **2026-12-30:** Roosts in marsh plants near the feeding place, usually scattered in small groups: confirms it. [AAB-LH 2026-12]
- Western: no source found for its roost.
- **Phalarope: wrong.** Outside breeding it lives on the sea for up to nine months, riding on the water [BOW-RNPH]. No source has it roosting on a beach at high tide.
- **Snipe: wrong.** Solitary, wet grass, seldom on open flats [AU-WISN]; it lies crouched in cover [BENT1].
- Proposed wording for the shared cue: "When the tide covers the feeding flats, the flock gathers close together above the water to rest. Some birds stand on one leg, many tuck the bill into the back feathers, and a few stay awake and watch."

## Western Sandpiper (Calidris mauri)
### Flight
- Compact flocks (see wheel). White stripe along the wing and white on both sides of the tail [BW-WESA]. Wingbeat rate: no source found.
### Probe the sand (`forage`)
- Walks in shallow water or on mud, often with the head in the water, and mostly probes; also picks from the surface by sight [BW-WESA, AU-WESA]. Constantly on the move while feeding, chattering softly [BENT1].
- Feeds at the very edge of the water, following it down and running back before it comes in, skimming the bill over mud just uncovered [BENT1]. (See Sanderling: BirdWeb says Westerns chase waves too.) Grazes biofilm, a film of algae and microbes on the mud [BOW-WESA].
- Prey: amphipods and other crustaceans, small mollusks, marine worms, insects [AU-WESA].
- Verdict: right ("without stopping" fits this one). Tiny crabs by name: no source.
- Proposed wording: "Walks steadily through the shallows, often with its head in the water, probing the mud again and again for worms and tiny crustaceans. Its longer bill lets it feed in deeper water than the other small sandpipers."
### Flush and wheel (`wheel`)
Description now: "Takes off calling, swings out over the water and back in a low, fast arc. In a flock the whole group turns at once and the flash alternates between dark backs and white bellies."
- All spring into the air at the same moment, form a compact body, rise, fall, wheel and turn in harmony; may split and reunite; the white underparts flash as they turn; it may repeat several times, then the flock lands without warning and quickly scatters to feed. Calls on taking wing [BENT1].
- Verdict: right. "Out over the water", "low": no source found.
- Proposed wording: "The whole flock springs up at once and bunches tight, wheeling, rising and falling together. The white bellies flash at each turn. Then it lands as suddenly and the birds scatter to feed."
### Setting, flock, plumage
- Open mudflats, tidal estuaries, sandy beaches [AU-WESA]. Spring flocks huge, hundreds of thousands at major stopovers [BOW-WESA]; counts at Grays Harbor in April 2026 of 780 to 18,200 in a day [FWS]. Sexes alike in plumage, female slightly longer-billed [BW-WESA].

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Western_Sandpiper/lifehistory
- Feeds in or at the edge of water seldom over 2 inches deep. Females probe more, males peck more, often on drier ground. Skims or slurps the film on the mud.

## Least Sandpiper (Calidris minutilla)
### Flight
- A bird flushed alone darts off in irregular zigzags like a snipe, calling. Birds flushed one by one from grass soon join into a flock, circle, turning this way and that, and drop suddenly, often near where they started [BENT1].
### Probe the sand (`forage`)
- Walks slowly with the head down, **picking** tiny items from the surface rather than probing [BW-LESA]; mostly picks, sometimes probes [AU-LESA]. In marsh, scattered through short grass, snapping up insects [BENT1].
- Verdict: **wrong.** Not a sewing machine and not without stopping to probe. Where it feeds is right.
- Proposed label and wording: "Pick over the mud": "Walks slowly with its head down along the upper edge of the flats, often among the plants, picking tiny insects and crustaceans off the surface. It only sometimes probes."
### Flush and wheel (`wheel`)
- Little flocks fly up, circle the area and settle again, giving thin, reedy cries [AU-LESA].
- Verdict: calling and circling back are right; "over the water", the flash of white bellies: no source found for this species.
- Proposed wording: "Flies up with thin, reedy cries, the flock circling and turning together, and drops back down close to where it started. A bird flushed alone zigzags away like a snipe."
### Setting, flock, plumage
- In flight: a white stripe down the wing, white on either side of the tail; yellow legs [BW-LESA, read again 2026-12-26 through a page-summarizing fetch]. No source gives a number for a "small group"; the app draws 8.
- Drier spots than the other small sandpipers [BOW-LESA], sheltered muddy marsh edges [AU-LESA]. Small groups [BW-LESA]. Sexes alike [AU-LESA].

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Least_Sandpiper/lifehistory
- Damp mud at the edges of the flats, cobble beach, openings in marsh plants; pecks at the surface and probes damp mud. Roosts in marsh plants near the feeding place, usually scattered in small groups.

## Short-billed Dowitcher (Limnodromus griseus)
### Flight
- Swift, steady; compact flocks, sometimes with maneuvers high in the air; lands in a tight bunch, then scatters [BENT1]. White blaze up the back, pale trailing edge on the wing [BW-SBDO].
### Probe the sand (`forage`)
- **It does not stitch.** Timed study, mostly this species [BURT]: two actions only.
  - Jab: in and straight out, under 0.5 s, mostly less than half the bill.
  - Probe: held in, usually with a fast up-and-down quiver, a third to the full bill, 1.7 s on average (103 timed; longest 7.3 s).
  - Rate: 60.6 actions a minute on average (36 to 110), 48% jabs and 52% probes: about one a second.
  - Pattern: works one small patch for about 30 s, pivoting around itself with a slow step or two, walks on briskly for a few seconds, and starts again. The bill is lifted clear of the mud between jabs and held at 70-80 degrees.
  - Mostly in pools, often up to the belly.
- Other sources use the sewing-machine image for the head going up and down as it walks slowly [BW-SBDO], quick full-length strokes, often with the whole head under water [BENT1]. Deliberate, standing in one spot or moving slowly [AU-SBDO].
- Verdict: **wrong** on "walks without stopping" and on the speed of the stitch; the up-and-down image itself is sourced. Food by touch: right. Worms, crustaceans, mollusks [COSEWIC]; small clams likely in [BURT].
- Proposed wording: "Stands in the shallows, sometimes belly deep, and drives its long bill straight down about once a second, like a slow sewing machine, feeling for worms and small clams. After half a minute it walks a few steps and starts on a new patch."
### Setting, flock, plumage
- Mudflats, shallow water [AU-SBDO]. Very large, dense flocks [BW-SBDO]; feeding birds in compact groups or strung in a long line near the water's edge [BENT1]. Sexes alike in plumage; female longer-billed [BW-SBDO].

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Short-billed_Dowitcher/lifehistory
- Walks forward, then probes different spots by swiveling its body in place, and walks on. Swallows prey below the mud, but pulls larger worms out. Flocks feed together peaceably.

## Black Turnstone (Arenaria melanocephala)
### Flight
- Flushed from rocks, a flock of about 30 drew into close formation, circled in unison low over the water, rising and falling, and came back to the same rocks. Bold black and white in flight; a rattling cry on takeoff [BENT2].
### Flip stones and weed (`forage`)
Description now: "Pushes its bill under the edge of a stone or a mat of seaweed and heaves it over with a jerk of the neck, then picks off the kelp flies and sand hoppers that were hiding underneath. No sandpiper does this."
- Black Turnstone: on beaches it turns over rocks, shells and seaweed [AU-BLTU, BOW-BLTU]; turns patches of weed bottom up or brushes them aside [BENT2].
- How, from the **Ruddy** Turnstone [BENT2]: small objects with a stoop and a quick jerk of head and neck; for a larger one it sets its **breast** against it and pushes with all its strength; it also roots through piles of weed like a pig, tossing bits in the air. It flips weed aside, then pecks several times; on beach wrack it eats kelp-fly larvae and pupae [FULL]. The Black Turnstone is said to plow into heavy wrack with its whole body too [key-snippet, All About Birds].
- Several birds turning one object together: no source found.
- **Main feeding is on rocks:** walks slowly, pries limpets off with the bill, opens barnacles by prying or hammering [AU-BLTU]. The app has no such behavior; the scene has rocks and mussels.
- "No sandpiper does this": it is itself in the sandpiper family (Scolopacidae), so the sentence is wrong as written.
- Verdict: right on the flip; incomplete (rocks); last sentence wrong. Sand hoppers by name: no source for the Black Turnstone.
- Proposed wording: "Pushes its short bill under a stone or a mat of seaweed and flips it with a jerk of the neck, then picks up the fly larvae and small animals underneath. On the rocks it pries off limpets and hammers barnacles open."
### Setting, flock, plumage
- Rocky shores, jetties, kelp beds; also beaches and flats [BW-BLTU, ODFW-BLTU]. Small flocks, sometimes 100 or more [BW-BLTU]. Male slightly more contrasted on the head [BW-BLTU]; a watcher would hardly see it.
- Marks [BW-BLTU, read again 2026-12-26 through a page-summarizing fetch]: white on the back, the wings and the base of the tail in flight, white underwings, white belly; legs orange-brown.

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Black_Turnstone/lifehistory
- Walks jerkily, flips stones, shells, weed and driftwood; pries mussels, limpets and barnacles off and stabs into the shell, or hammers. In heavy weed it "snowplows" in with its whole body. On sand it sometimes runs back and forth with the waves. Feeds and roosts mostly on rocks.

## Greater Yellowlegs (Tringa melanoleuca)
### Flight
- Swift, strong, on long downward-sweeping strokes. On landing it holds the wings straight up a moment, folds them, and gives a few jerky nods [BENT1]. White tail, barred at the end [BW-GRYE].
- Landing, filmed, but onto water to swim [Macaulay Library video ML201474801, https://macaulaylibrary.org/asset/201474801, read 2026-12-30]: the legs already hang before the feet touch; they skip along the surface for about half a second, the body steep and the wings beating about 8 times a second. A landing on its feet: no clip found.
- Feet showing behind the tail in flight: no source found (2026-12-30), so the legs are drawn tucked.
### Chase minnows (`forage`)
Description now: "Runs through knee-deep water swinging the bill from side to side to scythe up small fish. A Lesser Yellowlegs picks at the surface instead."
- **Two separate methods.** (1) Runs after fish and other fast prey [BW-GRYE, AU-GRYE]: spots a fish, runs quickly after it, then lunges and stabs [ADW-GRYE]. One account has it lowering head and neck, sprinting through the water and striking quickly to right and left [BENT1]. (2) Walks forward swinging the head with the bill tip in the water, stirring up prey [AU-GRYE, BW-GRYE].
- A caught fish is worked up the bill, turned head first and swallowed, sometimes after several tries [BENT1].
- "A Lesser Yellowlegs picks at the surface instead": BirdWeb says the Lesser uses the side-to-side swing **more** than the Greater [BW-GRYE]. Misleading.
- Verdict: incomplete; the last sentence wrong.
- Proposed wording: "Wades slowly, then dashes through the shallows after a small fish, lunging and stabbing with its long bill. It turns the fish head first to swallow it. Sometimes it walks along swinging the bill tip from side to side through the water."
### Bob and call (`bob`)
Description now: "Dips the whole front of the body in quick bobs while calling. A wary yellowlegs on a mudflat sounds an alarm for every bird in earshot."
- Bobs the front half of the body; often first to give the alarm, which alerts all birds near [BW-GRYE]. Bobs its head and calls loudly when someone approaches [AU-GRYE]. Verdict: right.
### Setting, flock, plumage
- Shallow water. Less social than most; singly or in small parties, 40 is a rare high [BW-GRYE, BENT1]: a flock of 4 fits. Defends a feeding territory in winter [STAN]. Sexes alike [AU-GRYE].
- Marks [BW-GRYE, read again 2026-12-26]: bill slender and slightly upturned, legs long and bright yellow, tail white with bars near the end.

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Greater_Yellowlegs/lifehistory
- High-stepping walk, now and then a dash after prey; quick stabs at the surface in shallow water. Rather solitary by day; roosts at night in fairly dense flocks with other shorebirds.

## Red-necked Phalarope (Phalaropus lobatus)
### Flight
- White stripe down the middle of the wing in all plumages [BW-RNPH]. Flutters over the crests of small breakers [BENT1]. Wingbeat rate: no source found.
### Spin on the water (`forage`)
Description now: "Swims in quick circles, sometimes ten or more in a row, then picks at the surface. The spin pulls plankton up from below. No other sandpiper swims at all."
- **Rate:** about one turn a second, pecking at the surface **the whole time**, 180 pecks a minute, each under half a second [DES, reporting the 1996 Nature study]: about 3 pecks a turn (our division). An older account agrees: two or three jabs in each revolution [BENT1].
- **Direction:** no source read says whether one bird always turns the same way; secondary pages disagree [key-snippet].
- **How:** kicks the surface water away so deeper water flows up [DES], from as deep as a foot [BN-RNPH]; turns in a small circle or around one spot with alternate strokes of the lobed feet, sometimes for a long time [BENT1]. The number of turns in a row: no source found.
- Also: a landed flock scatters and swims in zigzags or circles, jabbing nervously [BENT1]. It picks from the surface without spinning too [BW-RNPH, AU-RNPH].
- "No other sandpiper swims at all": too strong. "Unlike any other sandpipers, forages mostly while swimming" is what the source supports [AU-RNPH]; the other two phalaropes also spin [BOW-RNPH].
- Verdict: wrong on "then picks" (it pecks as it spins); the rest right or unsourced as marked.
- Proposed wording: "Spins on the water like a top, about once a second, pecking two or three times in each turn. Its kicking feet push the surface water away, so deeper water rises and brings tiny animals up to its bill."
### Setting, flock, plumage
- **Which sex is drawn now: the breeding female.** The app's colors (dark slate head, rust neck `#c0552e`, white throat, no pale line over the eye) match the female: dark head and cheeks, deep rufous neck, white throat, only a small white spot above the eye [BW-RNPH, BTO]. The breeding **male** is duller, with more white above the eye, making a line [BW-RNPH]. By the project's rule (`look` is the male, `variants.female` the female) it needs both. It is the one bird here whose female is the brighter.
- Marks [BW-RNPH, read again 2026-12-26]: breeding female dark gray above with brown stripes along the back, deep rufous neck, white throat; the male duller, with a white line at the eye where she has a small spot; a white stripe down the middle of the wing in every plumage.
- Fall and winter: both sexes gray above, white below, black patch through the eye [AU-RNPH, BOW-RNPH].
- Tide rips and upwellings at sea, also quiet shallows; 10-12 birds are regular, larger numbers offshore [ODFW-RNPH]; also around drifting seaweed, where it runs about on top to feed [BENT1].

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Red-necked_Phalarope/lifehistory
- Sits on the water and spins fast in circles. (Nothing on which way or how long.)

## Whimbrel (Numenius phaeopus)
- **Name:** Audubon now lists the North American bird as Hudsonian Whimbrel [AU-WHIM]; a search summary dates the split to 2025 [key-snippet]. The app's common and scientific names are from before it. For the owner to decide.
### Flight
- Moderate, firm wingstrokes. High in V-shaped flocks or long irregular lines on migration; going to and from the roost, often in long lines low over the water. Runs down the beach slope for a quick takeoff [BENT2]. Plain brown in flight, no contrast [AU-WHIM].
### Probe for crabs (`forage`)
Description now: "Pushes the long bill deep into a burrow and holds it there, then draws out a crab, gives it a shake and swallows it whole. A dowitcher probes with a stitching motion and never pulls out anything this big."
- Watched on mudflats in Australia (another subspecies) [DANN]: single feeding actions with long, often fast walks or runs between, hunting **by sight**, chasing crabs over the mud or cutting them off at the burrow. 39% pecks, 38% jabs (up to half the bill), 23% probes (half to all of it). Pecks caught nothing seen; 12% of jabs and 24% of probes ended in a swallow. Most crabs came out of shallow burrows.
- Handling: turned in the bill, which often breaks off legs and claws; sometimes carried to a pool and washed first [DANN]. May break off the legs and crush the shell before swallowing the body [AU-WHIM]. **Shaking: no source found.** Holding the bill in the burrow: no source found. Handling time: no source found. **2026-12-30:** It rinses the mud off and usually takes off the largest claw before eating. [DANN] has the washing only "sometimes"; the app now rinses when water is near. [AAB-LH 2026-12]
- Despite the bill it does not seem to probe deeply [AU-WHIM]; it picks from the surface more than other curlews do [BW-WHIM]. The bill's curve matches a fiddler crab's burrow [BW-WHIM], but fiddler crabs are a winter food farther south.
- "Dowitcher ... stitching": wrong, see the dowitcher above.
- Verdict: wrong on the shake; "swallows it whole" incomplete; deep and held unsourced.
- Proposed wording: "Walks the flats watching for crabs and runs to catch one before it reaches its burrow, or reaches in after it with the curved bill. It turns the crab in its bill, often breaking off the legs, sometimes rinses it in a pool, and swallows it."
### Setting, flock, plumage
- Mudflats, also rocky shores, sandy beaches, marsh, fields [AU-WHIM]. Feeds singly or in small groups at low tide [BW-WHIM]; 25-30 feeding birds covered 15-20 yards [BENT2]. Farmland flocks up to several hundred in spring [BW-WHIM]; 40-50 not uncommon in Washington [BENT2]; 8-34 a day at Grays Harbor in April 2026 [FWS]. Flock size 30 fits. Sexes alike [AU-WHIM].
- Marks [BW-WHIM, read again 2026-12-26]: bill long and curved down, dark and light stripes on the head, brown all over in flight. The page says nothing on wading.

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12] (the site calls it Hudsonian Whimbrel)
- https://www.allaboutbirds.org/guide/Hudsonian_Whimbrel/lifehistory
- Finds the burrow by sight, draws the crab out with its long bill, rinses the mud off it and usually takes off the largest claw before eating it. Keeps a feeding territory, also in winter, and drives off one that comes too close, briefly, with little contact. Roosts in flocks with smaller shorebirds. (No shake.)

## Wilson's Snipe (Gallinago delicata)
### Probe the sand (`forage`)
- Moves slowly through plants, probing deep in mud with a repeated up-and-down, sewing-machine motion [BW-WISN, MDC-WISN]. Up to half the bill shows as it works; swallows without taking the bill out of the mud [BENT1]. The tip is sensitive and bends to grab prey underground [AU-WISN]. Stamps to make prey move [ADW-WISN].
- Prey: insects, larvae, earthworms [AU-WISN]. Crabs: no source.
- Where: wet fields, bogs, ditches; seldom open mudflats [AU-WISN]. "The sand" is wrong as a place; it belongs in the wet grass above the beach, as its own note says.
- Verdict: the motion is right; the label, the place and the crabs are wrong.
- Proposed label and wording: "Probe the wet ground": "Moves slowly through wet grass, pushing its very long bill straight down again and again like a sewing machine. The bendable tip feels for worms and insect larvae, which it often swallows without lifting the bill."
### Freeze, then flush (`flush`)
Description now: "Crouches motionless in the grass for seconds, then explodes upward with a harsh rasp and zigzags away before it climbs and circles back. Most people only ever see this part."
- Lies crouched, trusting its pattern, and flushes only when nearly stepped on; first flies low, dodging and zigzagging (usually, not always) [BENT1]. Rasping call on flushing [AU-WISN, ADW-WISN, BOW-WISN]. The usual view of the bird [BOW-WISN].
- Length of the freeze: no source found. **Climbs and circles back: no source found.** When it lands after a high flight it pitches down suddenly from a great height, then flutters or drops straight down with wings raised [BENT1].
- Verdict: right except "climbs and circles back", unsourced.
- Proposed wording: "Crouches motionless in the grass, its stripes like dead stems, until you almost step on it. Then it bursts up with a harsh rasp and zigzags away low and fast. This is how most people see a snipe."
### Setting, flock, plumage
- Solitary; flushes singly, though several may be close by [AU-WISN, BENT1]. Small flocks of up to 50 in flight are recorded [ADW-WISN]. Flock size 1 is right, so `roostTogether` doesn't fit. Sexes alike [BW-WISN].
- Marks [BW-WISN, read again 2026-12-26]: buff stripes along the head and the back, straight and very long bill, rusty tail that hardly shows on the ground.

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Wilsons_Snipe/lifehistory
- Eats mostly insect larvae, also snails, crustaceans and worms. Swallows small prey without pulling the bill out. Sleeps much of the day, feeds at dusk and dawn. Flushed: bursts from cover in a zigzag. Over 60 miles an hour. (Nothing on climbing or circling after.)

### For the browser
- Spin direction and turns in a row: not on the Life History page; Macaulay clips; unread: Obst et al. 1996, Nature 384:121 (503).
- Whimbrel crab handling, seconds: Macaulay clips.
- Black Turnstone: territory in the flock: not on the Life History page.
- Snipe after the zigzag (climb, circle, landing): not on the Life History page; Macaulay clips.
- Which way a high-tide roost faces, for the others (the Sanderling faces the wind): Macaulay roost clips in wind.

### Sources (part added 2026-12-25; all accessed that day)
- [BW-...] BirdWeb, https://www.birdweb.org/birdweb/bird/ + western_sandpiper, least_sandpiper, short-billed_dowitcher, black_turnstone, greater_yellowlegs, red-necked_phalarope, whimbrel, wilsons_snipe
- [AU-...] Audubon, https://www.audubon.org/field-guide/bird/ + western-sandpiper, least-sandpiper, short-billed-dowitcher, black-turnstone, greater-yellowlegs, red-necked-phalarope, hudsonian-whimbrel, wilsons-snipe
- [BOW-...] Birds of the World free introductions, https://birdsoftheworld.org/bow/species/ + wessan, leasan, blktur, renpha, wilsni1 + /cur/introduction
- [BENT1] Bent, A. C. 1927. Life Histories of North American Shore Birds, Part 1, https://gutenberg.org/cache/epub/47028/pg47028-images.html (Northern Phalarope, Wilson Snipe, Dowitcher, Least and Western Sandpipers, Greater Yellow-legs)
- [BENT2] same, Part 2, 1929, https://www.gutenberg.org/cache/epub/77498/pg77498-images.html (Hudsonian Curlew, which is the Whimbrel; Turnstone; Black Turnstone)
- [BURT] Burton, P. J. K. The feeding techniques of Stilt Sandpipers and dowitchers (Texas), https://archive.org/download/biostor-74490/biostor-74490_djvu.txt
- [COSEWIC] COSEWIC 2024, Short-billed Dowitcher, https://www.canada.ca/en/environment-climate-change/services/species-risk-public-registry/cosewic-assessments-status-reports/short-billed-dowitcher-2024.html
- [DANN] Dann, P. 1993. Abundance, diet and feeding behaviour of the Whimbrel in Rhyll Inlet, Victoria. Corella 17(2):52-57, https://absa.asn.au/wp-content/uploads/2021/08/Cor-Vol-17-Pg52-57_Behaviour_Whimbrel.pdf
- [FULL] Fuller, R. A. 2003. Factors influencing foraging decisions in ruddy turnstones. PhD thesis, Durham University, https://etheses.durham.ac.uk/id/eprint/4108/
- [DES] Deseret News 1996-11-28, on the Nature paper, https://www.deseret.com/1996/11/28/19279533/type-of-sandpiper-spins-a-vortex-quickly-dines-on-plankton-prey
- [BN-RNPH] BirdNote, https://birdnote.org/node/11117
- [BTO] BTO, https://www.bto.org/understanding-birds/birdfacts/red-necked-phalarope
- [ADW-GRYE], [ADW-WISN] Animal Diversity Web, https://animaldiversity.org/accounts/Tringa_melanoleuca/, Gallinago_delicata/
- [STAN] Stanford Birds, https://stanford.edu/group/stanfordbirds/text/species/Greater_Yellowlegs.html
- [MDC-WISN] Missouri Dept. of Conservation, https://mdc.mo.gov/discover-nature/field-guide/wilsons-snipe
- [ODFW-BLTU], [ODFW-RNPH] https://myodfw.com/wildlife-viewing/species/black-turnstone, red-necked-phalarope
- [FWS] US Fish and Wildlife Service, Grays Harbor counts, spring 2026, https://www.fws.gov/story/2026-04/shorebird-numbers
- [QLD] Queensland wetland agency, Roosting (Shorebirds), https://wetlandinfo.des.qld.gov.au/wetlands/ecology/components/biota/fauna/fauna-taxon/birds/shore-bird/roosting-habitat.html
- [NZP-LEG] Smithsonian National Zoo, Why Do Shorebirds Stand on One Leg?, https://nationalzoo.si.edu/node/17466
