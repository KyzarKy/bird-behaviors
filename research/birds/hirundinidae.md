# Swallows (Hirundinidae)
Last researched: 2026-12-25

Birds: Violet-green Swallow, Tree Swallow, Barn Swallow. Yard and beach scenes. Keys are listed under Sources. `[key-snippet]` was seen only in a search excerpt: a lead, not a source.

## All three
### Telling them apart in the air
| | Height | Wingbeats | Glide |
|---|---|---|---|
| Violet-green | Often higher than other swallows; low over water in bad weather [BW, AU] | Faster than Tree Swallow, "fluttery" [AU, BW, BENT 380] | Less than Tree Swallow [AU, BENT 380] |
| Tree | Low over water or fields, or high among swarms [AU, BW, BENT 391] | Quick, light, flickering [BENT 393] | Often sails on set wings round most of a wide circle [BENT 386]; back humped, wingtips lowered [BENT 393] |
| Barn | Low over fields and water [AU, BW] | Strong strokes, wingtips swept back at the end of each [BENT 392-393] | Some straight sailing between swings left and right [BENT 393] |

- Loggers on breeding birds in New York: mean daily height 69 m for Tree (5 birds) and 34 m for Barn (6); highest 661 m and 273 m; highest around midday; Tree rose with thermals, Barn did not [FRO]. So "low" is where they are noticed, not where they always are.
- Wingbeat rate: Barn 2.5-8.5 a second counting pauses, wind tunnel [BRU-snippet]. Tree about 4.7 climbing, 6.2 at most [BLA-snippet, may be misread]. Violet-green: no source found.
- Code: `flapRate` 12, 10, 9 has the order right but is above the rates found. `glide` is 0.85 for both Violet-green and Tree; Violet-green should be lower.

### Hawk insects on the wing (`Hirundinidae.forage`)
Description now: "Never still in the air: a few quick flaps, a long swoop or glide, a sharp turn toward an insect, and the bill gapes. Height over the ground and how much of the time the wings are set tell the species apart."
- Caught and eaten in the air [AU]. Height and gliding do separate them (table).
- Barn Swallow, wind tunnel: flapping broken by short pauses in the upstroke (flap-gliding) at middle and high speeds; the tail spreads and the body tilts up as it slows; slowest beat at about 8.7-8.9 m/s [PARK]. Its flaps and rests rarely form a regular pattern [BRU-snippet]. It tends to flap through turns, with glides and half-folded pauses in the sharpest [WAR-snippet].
- Bill open at the catch: no source found.
- Verdict: right, incomplete: names no bird. "Long glide" suits the Tree Swallow, less the others.

### Hawk insects together (`Hirundinidae.feedTogether`)
Description now: "The flock feeds together over water or a field, each bird swooping and twisting after flying insects, often low over the surface in bad weather."
- Feed in flocks over open water or ground [BW family text]; low over water in bad weather: Violet-green [BW, AU]. Barn and Tree feed on the ground in bad or cold weather [AU, BW].
- Verdict: right for Violet-green and Tree. For the Barn Swallow, low is normal in any weather.

### Line up on a perch (`Hirundinidae.lineUp`)
Description now: "Swallows rest together in rows on a bare branch or fence, evenly spaced and facing the same way, especially in late summer before they migrate."
- Long rows on wires: Violet-green [BENT 380, EDW], Barn, with other swallows, in late summer [BENT 440, 452]. Tree on fence wires by the thousand [BENT 397-398]; from July, on power lines and roofs [MDC-T]. Violet-greens by the hundred on the branches of one dead pine [BENT 381].
- Spacing, Barn Swallow on a barbed wire fence, middle of the feet to middle of the feet [HUT]:
  - Neighbors averaged 28.2 cm apart (SD 17.5), about 1.5 body lengths. Most sit near the closest distance allowed, with a long tail of wider gaps: regular, not even.
  - Closest a neighbor is let in: mean 11.7 cm (SD 3.9), most often 12-13 cm, about 0.65 body lengths.
  - They do not touch: 2 contacts seen during preening, both ended in one moving off. Exceptions: fledglings are let close, and birds huddle in cold weather [HUT]. Tree Swallows huddled with 0-2 cm gaps in bad weather [GRU-snippet].
- How a row forms: a bird flies in, hovers, or pushes a sitting bird off, then sidles along to adjust; it sits still for some seconds before preening. Neighbors gape and peck when crowded [HUT]. The flock flies up when disturbed and settles again at once [HUT]; all leave and return with loud twittering within minutes [BENT 381].
- On the perch: preen, stretch a wing down past the tail, scratch the head with a foot, mostly sit quietly [BENT 452-453].
- Facing the same way: no source found.
- Code: `flockSpacing` 1.5 matches the Barn Swallow mean. `MIN_GAP` 0.25 is closer than swallows allow (0.65), so a row should not be packed to it.
- Verdict: rows, fence, bare branch and late summer right. "Evenly" is loose; "facing the same way" unsourced.
- Proposed wording: "Swallows rest side by side in long rows on a bare branch or fence, close but not touching. One that lands too near is met with an open bill or a peck. The rows are longest in late summer, before they migrate."

### Drinking and bathing (not in the app)
- Tree Swallow: glides low over the pond, tips the head down and skims the surface with the bill open for about a second [AUM, BN]. Wings tilted up [BN-snippet].
- Barn Swallow drinks and bathes on the wing [EDW]; a bath is a short dip of the belly or most of the body [forum and newspaper excerpts, `-snippet`].
- Violet-green Swallow: no source found.
- Fits the beach scene only as a dip at the surface; that water is salt and the sources speak of ponds.

### Mobbing (not in the app)
- Barn: a pair chased a Sharp-shinned Hawk high into the air until it left; groups attack a cat, weasel or hawk near the young [BENT 452, 455].
- Tree: give alarm calls, swarm and dive at predators [MDC-T]; groups circle and dive, calling [MCG-snippet].
- Violet-green: no source found.

### Sing (`Passeriformes.sing`)
Description now: "Song is delivered from a perch, head back and bill open, mostly by males in spring. Learn the rhythm as a phrase and you will find the bird by ear."
- Violet-green: before dawn, in erratic, twisting flight within a small area, two or three slight notes over and over, "tsip tseet tsip"; the birds in flight thought to be males [BENT 373-375, 380].
- Tree: in flight and from perches near the nest, 125-140 phrases a minute; one sang without a break from 2:53 to 3:40 a.m. [BENT 396-397].
- Barn: a long, twittering chatter [MDC-B], from before dawn through the day [BENT 454].
- Verdict: incomplete, and misleading for the Violet-green, whose song is described in flight.
- Proposed wording, Violet-green: "Before dawn the male flies back and forth in the dark over a small area, repeating two or three slight notes, tsip tseet tsip." Tree: "A run of liquid, chirping notes, repeated over and over from a perch near the nest or in flight, starting well before sunrise." Barn: "A long, soft twitter with a few harsh notes mixed in, from first light through the day."

### In the app (2026-12-31)
Four stage units to a meter. The order of the three birds is from the sources above; the numbers are ours unless a source is named.

| | Height over the yard, median | Beats, then wings set | Turns |
|---|---|---|---|
| Violet-green | 9 m, at a swarm over the trees (3 m if the high one is out of reach) | 4-7 shallow beats at 9 a second, then set for half of each 1.4 s | loops up and over |
| Tree | 4 m | 3-5 beats at 6 a second, then set for about two thirds of each 2 s, tips lowered | level, 1.5 m wide, on set wings |
| Barn | 0.8 m | 6-8 beats at 6.5 a second (2.5-8.5 [BRU-snippet]), then half folded for a quarter of each 1.8 s; about 7 beats, then 2 or 3 beats' rest in the video [ML425539081] | level, 0.75 m wide |

- Over the beach the Barn Swallow hunts at 0.5 to 3.5 m; the Tree and the Violet-green share a swarm at 2 to 6 m, so there only the wingbeats, the turns and the colors tell those two apart.
- Swarms for a flock: `lawnSwarm` (low, for the Barn Swallow) and `wideSwarm` (for the other two), 3 to 3.5 m deep and 8.5 to 11 m long, so that a whole flock spreads out in it. Alone, a Barn Swallow keeps to the lowest third. A Barn Swallow flock reaches 3.5 m up, higher than the sources' few feet, for room to draw 15 birds.
- Rows: at `flockSpacing` where there is room, on most branches closer, 0.55 to 0.7 body lengths (closest a neighbor lets another in: 0.65 [HUT]). One bird in five lands at about a third of a body length, is met with an open bill and pecks, and moves along within about a second.
- The Violet-green's white rump patches show in flight; on a perch the folded wing covers them.
- Barn Swallow `flockSize` 20 (draws 15), from the 15-50 at one fence [HUT].
- Not shown: the Tree Swallow taking insects off the water, the white spots in the Barn Swallow's tail, the Tree Swallow's browner first-year female.

## Violet-green Swallow (Tachycineta thalassina)
### Flight
- Highly acrobatic; more fluttery than the Tree Swallow [BW]; faster beats, less gliding [AU]. On clear, warm days circles at a great height; otherwise sweeps low over fields, ponds and streams in loose flocks [BENT 380].
### Hawk insects on the wing, alone and together (`forage`, `feedTogether`)
- Food only from the air, often high [BOW]. Joins other swallows and White-throated Swifts [AU].
- Proposed wording (`forage`): "Circles high over the trees with quick, fluttery wingbeats and short glides, turning sharply after small flying insects. It comes down low over water in bad weather. A Tree Swallow beats its wings more slowly and glides more." **2026-12-30:** Corrected: long glides between quick, shallow beats, and low over water and fields with no word on bad weather ([BW, AU] tie it to that). The Tree Swallow still glides the most of any swallow. [AAB-LH 2026-12]
### Setting, flock, plumage
- Forest edge with snags, towns, open water [BW]. In our scenes: high over the yard and the beach; rests on the bare snag.
- Flocks of several hundred are common when feeding and on migration [BOW]; nests alone or up to 25 pairs [BW]. `flockSize` 30 is low for a big flock, fine for a loose one. **2026-12-30:** Groups up to several hundred: confirms it. [AAB-LH 2026-12]
- Female duller, with a smudged face [AU, BW]: the female variant is right. White goes over the eye and shows as two rump patches [BW].

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Violet-green_Swallow/lifehistory
- Feeds in groups up to several hundred, with other swallows and swifts; skims low over water and fields, in any weather by this page, and also high up. Quick, shallow wingbeats between long glides; looks fluttery and a little off balance. Suns itself and preens often.
### For the browser
- Glide share in numbers, mobbing: not on the Life History page.

## Tree Swallow (Tachycineta bicolor)
### Flight
- Long curves, often sailing on set wings [BENT 386]; short runs, then it seems to hang for a moment [BENT 393].
### Hawk insects on the wing, alone and together (`forage`, `feedTogether`)
- Swoops low over water or fields and picks some food off the surface in flight [BW, AU]; also crisscrosses high through swarms [BENT 391].
- Also eats berries, chiefly bayberries, when insects are scarce [AU].
- Proposed wording (`forage`): "Flies in long curves low over water or a meadow, a few quick flaps and then a glide with the wingtips lowered, and snaps up insects in the air or off the surface of the water."
### Setting, flock, plumage
- Open country near water [AU, BW]. In our scenes: over the lawn and the shallows; rests on the snag and fence.
- Traveling flocks of 20-30 [BENT 386]: `flockSize` 20 is right. Late summer 1,000 or more [MDC-T].
- Male and female adults alike; a first-year female is brown above, like a juvenile without the gray breast band [BW]. The app has adult and juvenile: right, first-year female missing.

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Tree_Swallow/lifehistory
- Glides more than any other swallow. Usually feeds within 40 ft of the ground, dawn to dusk, with twists and turns; many may gather in one swarm of insects. Bathes by skimming the body on the water, then rises fast shaking off drops. Plays with feathers in the air: drops one, others race for it. Flocks swarm and dive at predators.
### For the browser
- Glide share in numbers, spacing on a perch: not on the Life History page; Blake 1948 (Auk 65:54-62)

## Barn Swallow (Hirundo rustica)
### Flight
- Skims low with a flowing, graceful flight [AU]; steady and strong, swinging right and left [BENT 392-393]; often close over the grass tops and the pond [BENT 454-455]. Relatively long runs of flapping, short glides [BLA-snippet].
### Hawk insects on the wing, alone and together (`forage`, `feedTogether`)
- Larger insects, mostly flies [MDC-B, AU]. Sometimes feeds on the ground in bad weather [BW, AU].
- Proposed wording (`forage`): "Skims low over the grass or water with strong, steady wingbeats and short glides, swinging left and right and turning sharply to catch flies in the air."
### Setting, flock, plumage
- Open land with buildings, near water [BW]. In our scenes: low over the lawn and the water; rests on the fence.
- 15-50 at one fence in late summer [HUT]; up to about 5,000 at a roost [BENT 453]. `flockSize` 12 is a little low.
- Female slightly duller, with a shorter tail [BW]: the female variant is right. Juveniles have much shorter tails [BW]. White spots in the spread tail [AU, MDC-B]: not drawn.

### All About Birds, Life History (read 2026-12-30) [AAB-LH 2026-12]
- https://www.allaboutbirds.org/guide/Barn_Swallow/lifehistory
- Smooth, fluid wingbeats, wingtips drawn back at the end of each stroke. Lower than most swallows, nearly touching ground or water. Mostly single, fairly large insects, not swarms. In cold weather picks flies off walls. Drinks and bathes on the wing: a mouthful, or the belly touched to the surface. Rivals may grapple and tumble to the ground. Mobs hawks and gulls.
### For the browser
- Park et al. 2001 full text for beats a second

## Sources
All accessed 2026-12-25.
- [BW] BirdWeb, https://www.birdweb.org/birdweb/bird/ + violet-green_swallow, tree_swallow, barn_swallow
- [AU] Audubon Guide, https://www.audubon.org/field-guide/bird/ + violet-green-swallow, tree-swallow, barn-swallow
- [BOW] Birds of the World, Violet-green Swallow, free introduction, https://birdsoftheworld.org/bow/species/vigswa/cur/introduction
- [BENT n] Bent 1942, Life Histories of North American Flycatchers, Larks, Swallows, USNM Bull. 179, page n (approximate, from running heads); https://archive.org/stream/bulletinunitedst1791942unit/bulletinunitedst1791942unit_djvu.txt
- [HUT] Hutton 1978, Spacing of perched swallows, Wilson Bull. 90:396-403; https://archive.org/stream/biostor-200270/biostor-200270_djvu.txt (scanned text; Barn and Cliff Swallows, Kansas)
- [FRO] Flight altitudes of three swallow species, Frontiers in Ecology and Evolution 2018, 6:182, table 1; https://www.frontiersin.org/articles/10.3389/fevo.2018.00182/full (read through a page summary)
- [PARK] Park, Rosén & Hedenström 2001, Flight kinematics of the barn swallow, J. Exp. Biol. 204:2741, abstract; https://lup.lub.lu.se/record/131562
- [ML425539081] Macaulay Library, Barn Swallow video, https://macaulaylibrary.org/asset/425539081 (watched 2026-12; probably slowed, so only counts in beats are used)
- [EDW] Ehrlich, Dobkin & Wheye 1988, Stanford Birds, https://web.stanford.edu/group/stanfordbirds/text/species/ + Violet-green_Swallow.html, Barn_Swallow.html
- [MDC-T], [MDC-B] Missouri Dept. of Conservation, https://mdc.mo.gov/discover-nature/field-guide/ + tree-swallow, barn-swallow
- [AUM] Audubon Magazine, How do birds drink on the fly, https://www.audubon.org/magazine/how-do-birds-drink-fly
- [BN] BirdNote, https://birdnote.org/node/15058
- Search excerpts only: [BRU-snippet] Flexibility in flight behaviour of barn swallows, J. Exp. Biol. 204:1473; [WAR-snippet] Warrick et al. 2016, Phil. Trans. R. Soc. B, doi 10.1098/rstb.2015.0391; [BLA-snippet] Blake 1948, Auk 65:54-62; [GRU-snippet] Grubb 1973, Auk 90:432-433; [MCG-snippet] McGill study of Tree Swallow mobbing groups; [BN-snippet] BirdNote, Drinking on the wing
