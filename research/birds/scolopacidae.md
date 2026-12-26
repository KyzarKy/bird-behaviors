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
- Probe depth: a probe is defined as "more than 5 mm of the bill" in the sediment [MA13]. Winter birds "predominantly adopted a tactile foraging technique (probing)", mostly for small buried bivalves; spring birds used "a visual foraging strategy", pecking for worms [MA13].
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

### For the browser (All About Birds, Macaulay Library)
- Dunlin walk-and-probe sequence (a search snippet says AAB describes probing the area around it, then walking forward) — https://www.allaboutbirds.org/guide/Dunlin/lifehistory
- Dunlin flock: low over water? lands together after wheeling? — https://www.allaboutbirds.org/guide/Dunlin/lifehistory and ML video of Dunlin flocks wheeling (count the turns, height over water, ripple across the flock, landing).
- Dunlin probing rhythm on video: stitches per bout, steps between bouts, bill depth — ML Dunlin foraging clips.
- Sanderling: does a flock wheel and turn in unison, flashing? calls on takeoff? flight height and path when flushed — https://www.allaboutbirds.org/guide/Sanderling/lifehistory and ML Sanderling flock-flight video.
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

### For the browser (All About Birds, Macaulay Library)
- Teeter: rate per second, rear vs head movement, does it teeter standing still and when alarmed; a search snippet says AAB calls it "almost constantly bobbing their tail end in a smooth motion" while foraging — https://www.allaboutbirds.org/guide/Spotted_Sandpiper/id and /lifehistory; ML clips of a standing and a walking bird (count bobs per second, how many clips agree).
- Forage: pick vs probe, crouch-stalk-dash sequence, picks per minute, steps between picks — https://www.allaboutbirds.org/guide/Spotted_Sandpiper/lifehistory and /food; ML foraging clips.
- Flight: wingbeat rate, burst and glide lengths, height over water, takeoff and landing (does it teeter right after landing?) — https://www.allaboutbirds.org/guide/Spotted_Sandpiper/id; ML flight clips.
- Lead to read: Grinnell & Storer 1924 (field notes 1919), "Animal Life in the Yosemite", Spotted Sandpiper ("every second or two") — https://www.nps.gov/parkhistory/online_books/grinnell/birds26.htm returned a landing page to the fetcher; try in the browser.

### Sources (Spotted Sandpiper)
- [BW-SPSA] Seattle Audubon BirdWeb, Spotted Sandpiper, https://www.birdweb.org/birdweb/bird/spotted_sandpiper, accessed 2026-12-10
- [AU-SPSA] Audubon Guide to North American Birds, Spotted Sandpiper, https://www.audubon.org/field-guide/bird/spotted-sandpiper, accessed 2026-12-10
- [BOW-SPSA] Birds of the World, Spotted Sandpiper, introduction (free part), https://birdsoftheworld.org/bow/species/sposan/cur/introduction, accessed 2026-12-10
- [ABC-SPSA] American Bird Conservancy, Spotted Sandpiper, https://abcbirds.org/birds/spotted-sandpiper/, accessed 2026-12-21
- [MDC-SPSA] Missouri Department of Conservation, Field Guide: Spotted Sandpiper, https://mdc.mo.gov/node/219150, accessed 2026-12-10
