# Chickadees and Titmice (Paridae)
Sources used: BirdWeb [BW]; Audubon Guide [AU]; Birds of the World free intro [BOW]; Stanford Birds species page [EDW]; Friends of Edgewood Park [FOE]; Pennsylvania Game Commission, Chickadees (genus-level, Black-capped and Carolina) [PGC]; Audubon magazine, Dunne 2025 [AUMAG]; BirdNote photo caption [BN]; Blodgett Forest mixed-flock study, search snippet only [BLOD-snippet]. Full list at the end.
Last researched: 2026-12-10, for roadmap item 2 (animations match descriptions).

Scope: Chestnut-backed Chickadee only. Claims settled: `seedHammer` (ledger ❌ 3, 🟡 4) and `feedTogether` (ledger ❌ 2, ❌ 6, 🟡 1, 3, 5). `hangGlean` is "matches" in the audit; noted only where sources add to it.

Not found in any source read: wingbeat rate in numbers; any Chestnut-backed-specific account of holding a seed under the feet or hammering it (only genus/family-level or a photo caption); "takes one seed and leaves"; finch-style seed-head cracking as a contrast; Chestnut-backed flock size; spacing between flockmates; how long a flock stays in one tree. Could not read: Blodgett Forest flock paper, Condor 89(4):739-745 (SORA redirects to digitalcommons.usf.edu, which refuses fetches); Lundquist & Manuwal 1988, Stud. Avian Biol. 13:218-225 (same redirect); Root 1964, Condor 66(3); Kleintjes & Dahlsten 1994, Condor 96:647-653; BOW full account (paywalled); All About Birds (blog mirror 403).

## Chestnut-backed Chickadee (Poecile rufescens)
### Flight
- Behavior tags "Direct Flight, Flitter, Rapid Wingbeats"; wing shape "Rounded" [AU].
- "They especially like clinging upside down to a twig or making short flights from tree to tree." "These flights are usually done when feeding and are best described as a slow bobbing flight." [FOE]
- Genus level (Black-capped and Carolina, not this species): "They fly in an undulating manner, with rapid wingbeats, rarely going farther than 50 feet at a time." [PGC]
- "sometimes takes food while hovering" [AU].
- Wingbeat rate in numbers: no source found. Audit trace (flap-and-fold bounds, `hangGlean` claim 1 ✅) agrees with "bobbing" [FOE] and genus "undulating" [PGC]; Audubon's "Direct Flight" tag is the outlier (check AAB, see browser list).

### Glean upside down (`hangGlean`) (audit: matches)
- "They forage by hopping along twigs and branches and gleaning their surfaces or by probing into bark crevices for food." "They often hang upside-down to get at the undersides of branches and needles." [BW]
- "Forages mostly by hopping among twigs and branches and gleaning food from surface, often hanging upside down to reach underside of branches. Often probes in crevices in bark, and sometimes takes food while hovering." [AU]
- Focus on "insects that live on Douglas fir"; also "considerable use of insects and arthropod foods from broad-leaved trees" [BOW]. Chickadees "forage more often on finer foliage than titmice, which forage more frequently on branches" [EDW].
- Nothing read contradicts the description. "Spiders and their eggs" in diet [EDW]; "insect eggs" in the cue is consistent.

### Hammer open a seed (`seedHammer`) (audit: gaps 2)
Description now: "Takes one seed and leaves. On a branch it pins the seed under both feet and hammers it open with its bill; it never sits on a seed head cracking seeds like a finch."
- Seeds in diet: "seeds (especially of conifers)" [AU]; "seeds include mostly conif." [EDW].
- Holds the seed with the feet: a BirdNote photo caption of this species: they "nibble on them while holding the seed in between their feet" [BN]. Only source naming Chestnut-backed; context is not wild food, so treat as posture evidence only.
- Hammering: family/genus level only: "Some like chickadees, titmice, and nuthatches hammer them open" [AUMAG]. BirdWeb, Audubon Guide and BOW intro say nothing on seed handling [BW, AU, BOW].
- Caching: "store food in the fall and retrieve it in winter" [BW]; "May store food, recovering it later" [AU]. Genus level: "cache excess seeds in holes or bark crevices" [PGC].
- "Takes one seed and leaves": no source found for this species. "Never sits on a seed head cracking seeds like a finch": no source found.
- Bearing on the audit: ledger ❌ 3 (no seed under the feet) is a real gap: the one species source shows the seed held between the feet [BN], so the planned `hold('seed')` + `carryInFeet` fix matches. 🟡 4 (bill strikes nothing) goes away with the same fix. Blow rate (audit: 10 Hz, 5-blow bursts): no source found; settle by video.
- Verdict on the description: incomplete, partly unsourced. Feet hold the seed: supported weakly [BN]. Hammers with bill: family level only [AUMAG]. "Takes one seed and leaves" and the finch contrast: no source; keep while the browser/video search is open, remove if still unsourced.
- Proposed wording (pending browser and video): "Takes a conifer seed to a branch, holds it between its feet and hammers it open with its bill."

### Move through the trees together (`feedTogether`) (audit: gaps 4)
Description now: "Winter flocks work through the trees together, birds spread out a little, calling back and forth as they hang from twigs and pick insects from the bark, then drift on to the next tree."
- Winter flocks are mixed-species: "territorial, but they join mixed-species flocks in winter" [BW, FOE]. "During winter, they forage in mixed-species flocks with other chickadees, primarily the Black-capped Chickadee, as well as other small birds such as kinglets", nuthatches and Mountain Chickadee also named [BOW]. "In winter, form mixed-species flocks with other chickadees, kinglets, nuthatches, warblers, bushtits, Brown Creepers, and juncos." [EDW]
- Western Sierra Nevada (Blodgett Forest): Golden-crowned Kinglets, Chestnut-backed Chickadees and Red-breasted Nuthatches the most abundant flock members, Brown Creepers moderately common; flocks larger in early winter [BLOD-snippet; search summary of the PDF, not read].
- Moving tree to tree: "short flights from tree to tree", "usually done when feeding" [FOE]. Genus level: flights "rarely going farther than 50 feet at a time" [PGC].
- Calling: genus level: "chick-a-deedee-dee calls that flock members use to keep in contact while foraging" [PGC]. Species: "A squeaky chick-a-dee, somewhat shriller and faster than that of other chickadees" [AU].
- Flock size: no Chestnut-backed source. Genus level: "generally comprised three to 12 birds made up of mated pairs as well as individuals" [PGC].
- Spacing between birds ("spread out a little"): no source found.
- Where they pick food: twigs, branch surfaces, bark crevices, needle undersides [BW, AU]; finer foliage more than branches [EDW]. "Pick insects from the bark" alone is too narrow.
- Claim by claim:
  - 1 work through the trees together: right [BW, BOW, FOE].
  - 2 spread out a little: no source found (keep pending video; ledger ❌ is an animation gap either way: ten birds on two leaf clusters reads as a pile).
  - 3 calling back and forth: right at genus level [PGC].
  - 4 hang from twigs: right [BW, AU].
  - 5 pick insects from the bark: incomplete; mostly twigs and foliage, also bark crevices [BW, AU, EDW]. Our leaf-and-twig picking already fits the sources better than the cue.
  - 6 drift on to the next tree: right [FOE; genus PGC]. Ledger ❌ 6 is a real gap.
  - Missing: the flock is mixed-species (kinglets, nuthatches, Black-capped Chickadees, creepers) [BOW, EDW, BLOD-snippet]. Per the companions rule, the real behavior has other species; this links to ledger G.md open question 1 (mixed flocks with the Golden-crowned Kinglet).
- Verdict on the description: incomplete. Bark-only is wrong in emphasis; mixed species unmentioned; spacing unsourced.
- Proposed wording: "In winter small flocks, often joined by kinglets and nuthatches, work through the trees together, calling to keep in touch as they hang from twigs and pick insects from needles, twigs and bark, then make short flights on to the next tree."

### For the browser (All About Birds)
- Flight: direct or undulating? (AU tag says "Direct Flight") — https://www.allaboutbirds.org/guide/Chestnut-backed_Chickadee/lifehistory
- Seed handling: holds seed under feet and hammers; carries one seed away; any wild-food example (conifer seed) — https://www.allaboutbirds.org/guide/Chestnut-backed_Chickadee/lifehistory
- Winter flock size, companion species, contact calls, spacing — https://www.allaboutbirds.org/guide/Chestnut-backed_Chickadee/overview and /lifehistory
- BOW full account (Foraging, Social behavior sections): seed handling, flock size and movement — https://birdsoftheworld.org/bow/species/chbchi/cur/behavior
- Macaulay Library video: seed held between feet and hammering (blow rate, burst length); flock spacing and tree-to-tree movement — https://search.macaulaylibrary.org/catalog?taxonCode=chbchi&mediaType=video

## Sources
- [BW] Seattle Audubon BirdWeb, Chestnut-backed Chickadee, https://www.birdweb.org/birdweb/bird/chestnut-backed_chickadee, accessed 2026-12-10
- [AU] Audubon Guide to North American Birds, Chestnut-backed Chickadee, https://www.audubon.org/field-guide/bird/chestnut-backed-chickadee, accessed 2026-12-10
- [BOW] Birds of the World, Chestnut-backed Chickadee, introduction (free part), https://birdsoftheworld.org/bow/species/chbchi/cur/introduction, accessed 2026-12-10
- [EDW] Ehrlich, Dobkin & Wheye, Stanford Birds, Chestnut-backed Chickadee, https://web.stanford.edu/group/stanfordbirds/text/uspecies/Chestnut-backed_Chickadee.html, accessed 2026-12-10
- [FOE] Friends of Edgewood Park and Natural Preserve, Chestnut-backed Chickadee, https://friendsofedgewood.org/?p=5551, accessed 2026-12-10
- [PGC] Pennsylvania Game Commission, Chickadees (Black-capped and Carolina; genus level only), https://www.pa.gov/en/agencies/pgc/wildlife/discover-pa-wildlife/chickadees.html, accessed 2026-12-10
- [AUMAG] Pete Dunne, "How Plant Seeds Reshaped the Lives—and Evolution—of Birds", Audubon magazine, 2025-03-04, https://www.audubon.org/magazine/how-plant-seeds-reshaped-lives-and-evolution-birds, accessed 2026-12-10
- [BN] BirdNote, Chestnut-backed Chickadee photo caption, https://www.birdnote.org/node/14946, accessed 2026-12-10
- [BLOD-snippet] Blodgett Forest winter mixed-flock study, Condor 89(4):739-745, https://sora.unm.edu/sites/default/files/journals/condor/v089n04/p0739-p0745.pdf (unreadable: redirects; content from search summary only), accessed 2026-12-10
