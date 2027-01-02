# Behaviors

A behavior is a public generator method on the class where the behavior arises. Each `yield` is one animation frame.

```ts
// Turdus: the lawn thrushes
*wormHunt(): Script {
  yield* this.toGround(10);
  yield* this.moveOnGround(...);              // run a few steps
  yield* this.poseTo({ pitch: 0.55 }, 0.08);  // stop and stand tall
  yield* this.poseTo({ head: -0.6 }, 0.15);   // cock the head
  yield* this.peck(1, 1.1);                   // stab
}
```

Generators let a sequence that plays out over several seconds read top to bottom, with no state machine and no callbacks. Public generators are what a user can trigger. Protected ones on `Bird` (`flyTo`, `hoverFor`, `moveOnGround`, `peck`, `poseTo`) are the building blocks.

`Bird` is one class built in layers, a file each in [core/bird/](../src/birds/core/bird), each adding to the one before: the body, its pose and the small steps of a script (`body.ts`), flight (`flight.ts`), walking and perching (`ground.ts`), feeding (`feeding.ts`), swimming and diving (`water.ts`), catching and handling prey (`hunting.ts`), and flocks and visiting birds (`flocking.ts`). [Bird.ts](../src/birds/core/Bird.ts) on top has the trait tables, what runs a behavior, and the behaviors every bird has. A new building block goes in the lowest layer that has what it needs. The numbers the layers share, `MIN_GAP` among them, are in `measures.ts`. The layers are not taxa and don't show in the hierarchy.

## Where each one lives

| Behavior | Class | Why there |
| --- | --- | --- |
| `fly`, `forage`, `preen`, `call` | `Bird` | Every bird |
| `dustBathe`, `flush`, and `forage` as scratching | `Galliformes` | All landfowl |
| `sing` | `Passeriformes` | Song needs the songbird voice box |
| `forage` as a sally | `Tyrannidae` | The flycatcher hunting method |
| `cache` | `Corvidae` | Crows and jays hide food |
| `drum`, and `forage` as hitching up a trunk | `Picidae` | Woodpeckers |
| `roost` | `Gallus` | Junglefowl fly up to sleep |
| `mimicHawk` | `StellersJay` | One species' trick |

## Three ways a subclass changes a behavior

1. **Override the method.** `Chicken.flush()` replaces the burst-and-glide with a flapping run.
2. **Override a value the method reads.** `Tyrannidae.sally()` reads `sallyRange` and `returnChance`. The Olive-sided Flycatcher raises both, so it makes long sallies and comes back to the same treetop; the Western Flycatcher lowers both, so it darts from twig to twig inside one tree.
3. **Override a hook the base class calls.** `Bird.flyTo()` calls `adjustFlightPose()` every airborne frame. `Ardeidae` uses it to fold the heron's neck into an S.

The smallest one that works is the right one. A changed number is easier to read and test than a rewritten method.

Diving has a table of its own, `diving`, merged down the lineage like `flight`: how deep, with feet or wings, how it surfaces.

A food that is the same thing in another place (`lawnWorms`, `treeBugs`) names the one it `looksLike` in [food.ts](../src/birds/core/food.ts), and is drawn, peeks and moves like it.

## Declaring a behavior

Each class lists its behaviors in a static table with a label and a field note. The table's type is derived from the class's own methods:

```ts
type BehaviorTable<T> = {
  [K in keyof T as T[K] extends () => Script ? K : never]?: BehaviorSpec;
};
```

So an entry for a method that was renamed or removed fails to compile.

## Feeding is `forage`

Every bird has one feeding behavior, `forage`. A class that feeds its own way overrides `forage()` to call a named method and relabels `forage` in its own table:

```ts
static override behaviors = {
  forage: { label: 'Pass a berry', cue: '…' },
};

override forage(): Script {
  return this.berryPass();
}
```

`berryPass` stays a public method but leaves the table, so the action is listed once and auto mode's `forage` weight covers it. A relabel keeps the weight of the entry it replaces unless it sets its own; `needs` is not carried down, since a relabel is often a different way of doing it. A test fails if a listed behavior's whole body returns another listed behavior.

Field notes tag every feeding behavior "Feeding", since labels such as "Toss the leaf litter" don't say so. `forage` sets `feeding: true` once in `Bird` and a relabel keeps it; any other behavior about finding, catching, handling or eating food sets it itself.

## Food in the scene

Each feeding behavior names what it eats with `eats`: one food (`eats: 'berries'`), a list of foods it may take (`eats: ['acorns', 'berries']`), or either of these per scene (`eats: { yard: 'worms', beach: 'sandCritters' }`). With a list, each run goes to one food: the one a peek is showing, else the one where the bird is (in a flock's room, the nearest to the flock; alone, the nearest to the bird). A flock takes the behavior wherever any of its foods is in its room. A script may still move on to another listed food with `feedOn(kind)`; every helper then goes to that food. A relabel keeps the food of the entry it replaces unless it sets its own. Foods and where they sit in each scene are in `src/birds/core/food.ts`.

A behavior that happens at a place that isn't food says so with `at` (`at: 'soil'` for a dust bath). `World.place` reads where the place is from the object that is drawn, so the birds follow if it moves. The bird goes there before the behavior starts (`startAt`; override `placeSpot` for a certain spot in it), and the script finds its room with `placeRange`. For a flock it works like food: the flock may move there (`Flock.stops`), and a bird starts the behavior only while the whole place is in the flock's room. A scene without the place does not offer the behavior. The kinds of place are in `PLACES` (`src/birds/core/traits.ts`). Unlike `needs`, a relabel keeps `at`.

- **The scene shows only what its bird eats.** When a bird is made, it stocks its `World` with the foods of every behavior it can do there, plus the scene's fixed extras (berries on the yard shrub, a wrack line on the beach). Nothing else is drawn, so the scene stays uncluttered.
- **Birds go to the food.** While a feeding behavior runs, `toGround`, `findPerch`, `findTrunk` and `waterSpot` pick a spot at that food when it has one there, so a sapsucker goes to the oak with the sap wells and a duck flying in lands by the eelgrass. On foot or afloat, `foodSpot(range)` picks the next step: a point where the bill, not the body, comes down on the food, approached so the bird faces it. How far ahead of the feet the bill comes down is measured on the bird's own drawing (`groundReach`). `preySpot` does the same for hunts from the air: over the voles, into the swarm, at a fish in the school. A bird that doesn't swim wades no deeper than most of the way up its legs (`wadeMax`).
- **The bill is where the drawing puts it.** `Bird.frame` holds the body's proportions and where the head is this frame; `drawBird` draws from the same numbers, so `billTip()` and `headPoint()` are exact. `peck()` brings the bill down to the food, the ground or the bottom and stops there (`reachDown`): a long-legged bird crouches and tips further, a swan's neck reaches the bottom of the shallows and no further.
- **Every feeding behavior ends with the bird eating.** `take()` is the one place a bird eats: it removes the nearest piece of the food from the scene and puts that food's item in the bill (or, for hawks, falcons and owls, the feet). `peck()` calls it when the bill is on the food, and `strikeAt()` is the catch at the end of a pounce, a drop from a hover and some sallies. Plunge-divers use `plungeAt()`. With `strike` it goes in feet first and takes the fish in its talons (an Osprey). Divers go under with `diveUnder()`: they swim down to the fish or the mussel, take it there, and come up with it, or swallow it down there (`eatsBelow`, the share a species swallows under water). What a food leaves in the bill is set once in `FOODS`: a berry, a crab from the wet sand, a mussel from the bed, a fish, a grasshopper. Nectar, sap, plankton and carrion leave nothing to show. A tern may miss a plunge or two, but the last one catches.
- **The animal a bird hunts is drawn until it is caught.** Small animals keep out of sight, so while a bird goes after one, that one is drawn where it is (`world.prey`, set by `aimAt`): the worm the robin pulls, the grasshopper the pipit snaps up, the fish the merganser chases underwater, the small bird a hawk dashes at. A bird that finds one where it stands (a caterpillar under a leaf, a grub in the bark, a crab in the sand) shows it at the bill for a moment before it takes it (`glimpse`). The drawings are the `PREY` table in `src/render/drawFood.ts`.
- **Other birds come in when the real behavior has them.** A behavior draws other birds when the real behavior involves them: a jaeger robs a tern (`robInFlight`), which comes in with a fish, is chased through every twist, and two times in three flies off with its fish; a Heermann's Gull waits in front of a Brown Pelican that plunges with its own script (`BrownPelican.plungeDive`) and snatches the fish (the one time another bird of the story takes food from the scene itself); two waxwings pass a berry back and forth on the fence rail, bill to bill (`joinedBy`); a kingbird chases off an intruder; a Merlin runs down a House Sparrow that jinks ahead of it (`runDown`); chickadees and a nuthatch gather round a roosting saw-whet and scold it (`mobbedBy`). Flockmates play the part when the Flock setting is on; otherwise new birds are drawn, of another species when the behavior calls for one. Behaviors a species does only in a group are flock behaviors (see [Flocks](#flocks)); a bird that is only "often" in a group does it alone unless the Flock setting is on. Other birds in a behavior's story are in the bird's `party`, are drawn with it, take none of the food, and leave when the behavior ends.
- **Divers swallow each catch.** A fish or mussel brought up is shown at the surface for a moment, then swallowed (one eaten below never shows there), and never carried down into the next dive.
- **Hunters watch from near the food.** A bird that hunts from a perch picks the perch nearest the food, and harriers, Barn and Short-eared Owls and vultures search in low passes back and forth over it (`quarterOver`).
- **A hunter startles its prey.** As the hunter comes in, `startlePrey()` sends up the flock of small birds: it bursts out of the bush, and drifts back in once the hunt is over. Where the behavior draws the flock's birds itself (a Peregrine's stoop), `World.takeUp` hands them over.
- **Food comes back when the behavior ends.** A piece a bird takes is gone while it eats, and everything is back as it was once the behavior is over (`world.restore`). Nothing runs down or regrows on a timer. In a flock of sparrows each takes no more than its share of the seed in one run (`Passerellidae.fairShare`), so there is one for everyone; its other pecks find nothing. The exception is berries, seed heads and cones, which hold far more than is drawn: what a bird took there is back when it goes for the next, within the same behavior, so a flock doesn't strip them (waxwings at the shrub, finches, grosbeaks and buntings on the weeds, crossbills at the cones); a finch also puts back seed it husks off the ground.
- **Peeks are for animals that keep out of sight.** Now and then one of them shows itself for two seconds: a worm stretches out of the lawn, a grasshopper hops, a beetle runs out of the leaves, a vole runs between grass clumps, minnows dart through the shallows, baitfish flash at the surface. Plants, the swarm and the flock are always in view, so they don't peek. Which foods are hidden is set in `FOODS`; the peek drawings are a table in `src/render/drawFood.ts`, and a test checks the two match. The first peek comes within 10 seconds of a bird arriving, then one every 10 to 15 seconds; with more than one hidden animal they take turns. Small animals are drawn about twice life size so they can be seen.
- **Carrion is never drawn as an animal.** It is a dull mound behind a grass tussock in the yard, or inside a heap of kelp on the beach, and it never peeks. A small bird caught by a hawk is only a dark bundle in the feet.

Tests hold every feeding behavior of every bird, in every scene it visits, to these rules:

- It names a food, the scene has that food, and the food shows without the bird doing anything (drawn, or a hidden animal that peeks).
- The label or the description says what the food is.
- The bird takes its food at least once, only where that food is, with its bill or feet at the spot, and holds the right item. A piece it takes is gone from the scene.
- From the first bite to the last it stays at the food. Insects caught on sallies from a perch are the exception.
- No bird ever puts its head into the ground or the seabed, and a bird that doesn't swim never wades over its legs. These two hold for every behavior, not only feeding.
- An animal that keeps out of sight is drawn where the bird takes it.
- A diver never goes under still holding its last catch.
- Only the behaviors that need another bird (such as the robbers, the waxwing's berry pass, the cowbird's bow) bring one in, and it is gone when the behavior ends.

A species with a second, genuinely different way to feed lists that method too. The Rough-legged Hawk forages by hovering and still has the perch hunt of its genus; the Yellow-rumped Warbler flycatches and still gleans.

## Auto mode

Left to itself, a bird draws its next behavior by `weight` (default 1) from everything the scene allows, never the same one twice running. Feeding is 6 and calls are 3, on `Bird`, so those are what you see most; `fly` and `preen` are 2, and displays and songs keep 1. A bird runs about 6–8 behaviors a minute, so a test holds every behavior to at least 1/20 of the total for every species in every scene it visits: everything a bird can do comes up every 2–3 minutes.

## Flocks

Flock, the last choice in the bird switcher after the plumages (`src/birds/core/Flock.ts`), fills the stage with up to `ecology.flockSize` birds of the species: `CROWD` (3) times as many as fit side by side in one frame at the species' spacing, and at most `FLOCK_CAP` (30). A species with a flock size of 1 is usually seen alone and has no Flock choice; one with a single plumage gets Adult and Flock. `flockSpacing` is the gap between neighbors in body lengths, squeezed so the flock fits one frame (the birds crowd in and overlap, as a real flock does seen from the side) and the land or water it is on.

- **One world, many birds.** Every bird in the flock runs its own auto mode in the one shared `World`. What a bird changes in the world is its own: a piece of food it took (`by` on the piece), the animal it is hunting (`world.prey.by`), the shell it dropped, and the birds in its story. Each comes back or goes when that bird's behavior ends, not when a flockmate's does. `world.feeders` holds every bird feeding right now, and no peek starts while any is.
- **What a bird does on its own in a flock.** It doesn't fly off alone (the flock moves together), it picks a perch no flockmate is on or heading for, it swims near the others unless it is going to its food, and it waits its turn to hunt a hidden animal, since the scene draws one at a time. Plovers, sandpipers, finches, blackbirds, waxwings and the New World sparrows stand and feed in rows, one a little nearer the viewer than the next (`rowsDeep`), so that birds side by side both show.
- **Flock behaviors.** A behavior with `flock: true` is done by the whole flock: `Flock.perform` plans it (who goes first, where each bird lands) and every bird runs it. The flock picks one every 25 to 45 seconds. `flyTogether`, on `Bird`, is the one every flocking species has: the birds take off one after another and land in the same order on the far side of the land or water they were on, or each on a perch of its own. Flock behaviors are listed only for species seen in flocks, and never picked by one bird alone. With `flock: 'either'` (a Ruddy Duck slipping under from a hawk) one bird does it alone, and in a flock the whole flock does; `npm run sheets -- <outdir> <regex> --all --flock` draws the flock.
- **Room and travel.** On its own, a bird in a flock keeps to a room one frame across at flock zoom (`Flock.area`), so the camera can show everyone without zooming. A flock behavior keeps that room unless it moves the flock: a move goes at least half a frame away where there is room, and the camera pans after it. A behavior with `leaves: true` takes the flock off past the edge of the scene, out of sight for a few seconds, and back in to land. So does one that a single bird does, on its own or out of a flock that stays (a Rhinoceros Auklet flying off with its fish). A behavior with `roams: true` lets the one bird doing it out of the flock's room, and of the camera's frame, to food that is out there (a tern's fish), while the camera stays with the rest; its script sets `this.roaming = false` when it turns for home, so it comes down among them. For a flock behavior with `leaves: 'gone'`, it ends out there, the flock passing on, and the next turn brings birds in low from the other edge. A species drops a behavior its genus or family lists by setting it to `null` in its own `behaviors`.
- **The page.** Flock locks Auto on and Close-up off, keeping both settings for later; the two checkboxes sit on their own line below the switcher. The camera frames the whole flock. Picking a flock behavior switches to Flock. Picking a plumage, or any other behavior, goes back to one bird with Auto off: for a behavior, the bird nearest the middle of the flock that can do it stays where it is and does it (a behavior marked `male` is never a female's, and is not offered for one). Where the species has a female plumage, the flock mixes the sexes (unless its flocks are of one sex, `ecology.sexesApart`, like the Ring-necked Pheasant's), and it always has one bird in each plumage the species has (as far as its size allows).
