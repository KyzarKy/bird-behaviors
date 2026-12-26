# Osprey (Pandionidae)
Sources used: BirdWeb [BW]; Audubon Guide [AU]; Birds of the World free intro [BOW]; The Peregrine Fund [PF]; Minnesota DNR [MNDNR]; Wingmasters (raptor education) [WM]; Poole, *Return of the Osprey* (Cornell Univ. Press), search snippet only [POOLE-snippet]. Full list at the end.
Last researched: 2026-12-25 (male and female), 2026-12-21 (notes; the rest 2026-12-10), for roadmap item 2 (animations match descriptions).

Not found in any source read: wingbeat rate in numbers; hover duration in seconds; bill/head angle during the hover; splash size in numbers; time under water; how long or how many times the midair shake lasts. Could not read: Hawk Mountain, Chesapeake Bay Program, Mass Audubon (all 403); All About Birds (403, for the browser); Poole's "Fishing" chapter on Manifold (404 on fetch; one sentence seen only in a search snippet); Tim Laman slow-motion dive blog (TLS certificate error); BOW full account (paywalled).

## Osprey (Pandion haliaetus)
### Looks, diet and season (added 2026-12-21, for the family and species notes)
- Breast and belly "mostly white, with some dark streaks"; face "bisected by a dark eye-stripe" [BW]. Dark back, "black wrist patches" below [AU]. Upperparts dark brown, underparts white; the streaked "necklace" is the female's [WM].
- Diet: "Almost entirely fish", rarely small mammals, birds or reptiles [AU]; the same in [BW]; [PF] adds frogs and crustaceans. So "only fish" is too strong.
- Feet: spicules under the toes [WM]; the toes can be held two forward and two back [BW, PF]. Nostrils close under water [WM, PF]. Every continent except Antarctica [WM, PF].
- Washington: returns "in late March or early April; most of the population leaves in August or September" [BW].
- Dive angle: from 45 degrees to nearly vertical [WM]. Eats the fish on a high perch [PF].
- App use: dives from high on the stage (heights are relative), about 5 across in 30 down, nearly vertical. The plunge always goes right under, since [WM] says "often" and there is one plunge per run.

### Male and female (added 2026-12-25)
- The female tends to have a streakier breast, with much variation [BW].
- Adult females have a broad band of streaks across the upper breast; most adult males are clean white there, but some have a thin, paler chain of streaks [ABSA, the Australian subspecies].
- Most females have more spots and streaks, some a dark band; most males have fewer, some nearly none. The sexes overlap [AR].
- Size: females are heavier (1600-2000 g to the male's 1200-1600 g), plain only with the two side by side [AR].
- How often the band gives the right answer, as a percentage: no source found.
- Verdict: the necklace is a tendency, not proof. The species note, "The female has a streaked necklace", is too sure.
- Proposed wording: "The female usually has a streaked necklace; the male's breast is usually plain white."
- For the app: it draws one variant, with the band. By the project's rule (typical bird of each, "usually" in the text) this supports two: male with a clean breast, female with the band and slightly larger.

### Flight
- "long wings, which are bent at the wrist"; "most often confused with gulls"; "Ospreys have a bounce to their flight that gulls lack" [BW].
- "They fly with slow wing-beats interspersed with glides" [BW].
- "In flight, the long wings are held above horizontal, with a distinct bend at wrist"; "Soaring at a distance, suggests a large gull more than a hawk" [AU].
- Wing shape "Fingered, Long, Narrow"; behavior tags "Direct Flight, Soaring" [AU].
- "the bird shows a characteristic bend or crook in its narrow wings" [WM].
- Wingbeat rate in numbers: no source found.
- Drawable summary: long narrow wings kinked at the wrist and held slightly above horizontal (shallow dihedral, gull-like M), slow beats broken by glides, a slight bounce. Bears on the ledger's shared wing-shape fix (D.md, `Look.wingShape`: "Osprey (kinked)") and the `soarCircles` plank vs dihedral option.

### Hover and plunge (`plungeDive`, forage)
Description now: "Flies a slow search line 50 feet over the water, stops and hovers with the bill pointing down, then drops feet-first into a big splash and often goes in to the body. It climbs out, shakes like a dog in midair and carries the fish head-first. A Bald Eagle's strike is a dry snatch from the surface."

Search flight and height (ledger 🟡 1)
- "Flies slowly over water, pausing to hover when fish spotted below" [AU]; "fly low and slowly over the water" [PF].
- "A hunting osprey typically flies 30 to 100 feet above the water, often in circles or in figure eights" [WM].
- Dives "from heights of 30-120 feet" [PF]. MNDNR: "dive from great heights".
- "50 feet" as a single figure: no source found; it sits inside both ranges. Search path in circles or figure eights [WM], not only a straight line.

Hover (ledger ✅ 2)
- "Ospreys hover over the water" [BW]; may "hover briefly over a spot that looks promising" [PF].
- Hovers "fanning its wings and letting its legs dangle" [WM]. Drawable: legs hang down during the hover (the app draws no legs in flight; ledger D.md `feet` pose).
- Hovering is "beating your wings so that you stay in place, like a giant kingfisher or hummingbird" [POOLE-snippet].
- Bill pointing down: no source found in text (looking down is implied by spotting fish; check video).

Feet-first drop (ledger ⛔ 3)
- "plunging feet first when they spot prey" [BW]; "plunges feet-first, grasping prey in its talons" [AU]; "dives feet first to capture prey" [BOW]; "dive feet-first all the way into the water" [PF]; "usually plunge feet-first" [MNDNR]; "our only raptor to habitually plunge feetfirst into water" [WM].
- Sequence: "at the last second before hitting the water, to throw your wings back and your talons forward, striking feet first" [POOLE-snippet]. Drawable: dive in, then at the end wings swing back/up and legs thrust forward ahead of the body; talons hit first. Confirm with ML video (angle of the body during the fall, how long legs are forward). Note this conflicts with the ledger's F.md/I.md suggestion to fold wings for all plungers: the Osprey's wings go back, not folded to the body, per this one source; settle on video.

Splash and going under (ledger 🟡 4, ✅ 5)
- "often disappears completely beneath the water with a dramatic splash" [WM]; can "completely submerge themselves underwater" and still fly off [PF].
- Depth: "accessing only about the top meter of water" [BOW]; "down to 3 feet underwater" [MNDNR].
- Splash size in numbers: no source found. "Dramatic" [WM] supports "big"; the 12-particle puff under half a body length (ledger) is too small.

Climb out (ledger ✅ 6)
- "the bird rises heavily from the water and flies away" [AU]; comes out "drenched but still airborne" [PF]. Drawable: laboured, heavy wingbeats on the climb.

Shake in midair (ledger ❌ 7)
- "Seconds later it reappears, shaking water from its dense plumage like a dog" [WM]; often seen "shaking the excess water from their feathers in mid-air" [PF].
- Shake duration/count: no source found (video).

Fish carry (ledger 🟡 8)
- "usually flies with it held headfirst" [BW]; "carrying the fish head-forward with its feet" [AU]; turns the catch so "its head faces forward in a streamlined position" [PF].
- "carried headfirst ... with both feet holding on, one in front of the other" [WM]. Drawable: fish lengthwise under the body, head toward the bird's head, one foot ahead of the other.

- Verdict on the description: incomplete. Slow search over water right [AU, PF]; "50 feet" unsourced as a single figure (sources give 30-100 ft [WM] and dives from 30-120 ft [PF]); hover right [BW, PF]; bill down no text source; feet-first right [BW, AU, BOW, PF, MNDNR, WM]; big splash right [WM]; goes under right [PF, WM] ("to the body" is less than sources allow: it can go fully under [WM, PF]); climbs out right [AU]; shakes like a dog in midair right [WM, PF]; carries head-first right [BW, AU, PF, WM]. Missing drawable cues with sources: legs dangling in the hover [WM], wings thrown back with talons forward at the last second [POOLE-snippet]. Eagle contrast not researched here (Bald Eagle unit).
- Proposed wording: "Flies slowly 30 to 100 feet over the water, stops and hovers with its legs dangling, then dives, throws its wings back and its feet forward at the last second, and hits the water feet-first in a big splash, sometimes going right under. It rises heavily, shakes like a dog in midair and carries the fish head-first, one foot ahead of the other. A Bald Eagle's strike is a dry snatch from the surface."
- Stage note (not a bird fact): 30 ft is the low end of both sourced ranges [WM, PF], which may ease the height question in ledger D.md Rules question 1.

### For the browser (All About Birds)
- Hunting height, hover posture (bill/head down?), wing position in the dive, submerging, midair shake — https://www.allaboutbirds.org/guide/Osprey/overview and /lifehistory
- Wingbeat speed or flap description in flight — https://www.allaboutbirds.org/guide/Osprey/id
- Video (Macaulay Library, macaulaylibrary.org, search "Osprey dive"): body angle during the fall; when legs swing forward; wings back vs folded at entry; splash height vs bird; time under; shake length and count; hover head angle and leg dangle. Note how many clips agree.
- Poole, *Return of the Osprey*, chapters "Fishing" and "The Dive" (Manifold, 404 on fetch): full dive mechanics — https://cornellpress.manifoldapp.org/read/return-of-the-osprey/section/4d913d15-7714-4fb8-b51d-25e6482c3d29

## Sources
- [BW] Seattle Audubon BirdWeb, Osprey, https://www.birdweb.org/birdweb/bird/osprey, accessed 2026-12-10
- [AU] Audubon Guide to North American Birds, Osprey, https://www.audubon.org/field-guide/bird/osprey, accessed 2026-12-10
- [BOW] Birds of the World, Osprey, free introduction, https://birdsoftheworld.org/bow/species/osprey/cur/introduction, accessed 2026-12-10
- [PF] The Peregrine Fund, Osprey, https://peregrinefund.org/explore-raptors-species/osprey/osprey, accessed 2026-12-10
- [MNDNR] Minnesota DNR, Osprey, https://www.dnr.state.mn.us/birds/osprey.html, accessed 2026-12-10
- [WM] Wingmasters, Osprey, https://www.wingmasters.net/osprey.htm, accessed 2026-12-10
- [POOLE-snippet] Poole, A. F., *Return of the Osprey*, Cornell University Press, "Fishing" chapter, https://cornellpress.manifoldapp.org/read/return-of-the-osprey/section/4d913d15-7714-4fb8-b51d-25e6482c3d29 (page 404 on fetch; text seen only in a web search snippet), accessed 2026-12-10
- [ABSA] Australian Bird Study Association, Bird in the Hand: Osprey (2019), https://absa.asn.au/wp-content/uploads/2019/06/Osprey.pdf, accessed 2026-12-25
- [AR] Avian Report, Osprey: Appearance and Identification (secondary), https://avianreport.com/osprey-appearance-identification, accessed 2026-12-25
