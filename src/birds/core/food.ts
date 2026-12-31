/**
 * What birds eat, and where each food sits in each scene.
 *
 * A feeding behavior names its food (`eats` in its BehaviorSpec). A scene only
 * shows the foods its current bird eats, plus a fixed extra or two so it never
 * looks bare. Everything here is natural food: see CLAUDE.md.
 */
import type { BehaviorSpec, HabitatId, Item, Vec } from './traits';

export type FoodKind =
  // Plants
  | 'berries'
  | 'acorns'
  | 'cones'
  | 'seedHeads'
  | 'fallenSeed'
  | 'lawnSeed'
  | 'nectar'
  | 'sap'
  | 'grass'
  | 'eelgrass'
  // Small animals
  | 'worms'
  | 'lawnWorms'
  | 'ants'
  | 'grassBugs'
  | 'fieldBugs'
  | 'litterBugs'
  | 'barkBugs'
  | 'galls'
  | 'leafBugs'
  | 'treeBugs'
  /** Insects on the leaves and stems of a stand of tall growth (STAND), which hides a bird working in it. */
  | 'stemBugs'
  | 'swarm'
  /** Insects scattered high in the open sky, above the trees' limbs. */
  | 'skySwarm'
  /** Gnats in the shade under a tree's limbs. */
  | 'shadeSwarm'
  | 'lawnSwarm'
  | 'wideSwarm'
  | 'sandCritters'
  | 'clams'
  | 'mussels'
  | 'shellfish'
  /** Mussels, snails and small crabs in the crevices of wave-washed rocks standing in the water (REEF). */
  | 'reef'
  /** Midge larvae and seeds in the mud on the bottom, strained out of it by the mouthful. */
  | 'mud'
  /** Seeds and tiny animals in the soft mud along the water's edge, sifted out of it. */
  | 'shoreMud'
  | 'wrack'
  | 'plankton'
  | 'minnows'
  | 'baitfish'
  // Larger prey
  | 'voles'
  | 'openVoles'
  | 'flock'
  | 'carrion';

export interface FoodSpec {
  /** Another food this one is drawn, peeks and moves like: the same thing in another place, so that the birds after the one stay where they are. */
  looksLike?: FoodKind;
  /** What shows in the bill or feet after a bird takes some. Null when nothing would: a sip of nectar or sap, a mouthful of plankton, carrion. */
  item: Item | null;
  /** A small animal that keeps out of sight and shows itself now and then (a peek). Plants and the flock are always in view and never peek. */
  hidden?: boolean;
  /** Taken on the wing in long runs through it (see Bird.sweepTo), so a flock bird needs a run's width of it in its room. */
  onWing?: boolean;
  /** Up on stalks that a bird perches on to feed, a head of many seeds on each (see Bird.seedHeadInReach). */
  onStalks?: boolean;
}

export const FOODS: Record<FoodKind, FoodSpec> = {
  berries: { item: 'berry' },
  acorns: { item: 'acorn' },
  // The cone stays on the tree; the bird comes away with its seed.
  cones: { item: 'seed' },
  seedHeads: { item: 'seed', onStalks: true },
  fallenSeed: { item: 'seed' },
  lawnSeed: { item: 'seed' },
  nectar: { item: null },
  sap: { item: null },
  grass: { item: 'grass' },
  eelgrass: { item: 'weed' },
  worms: { item: 'worm', hidden: true },
  lawnWorms: { looksLike: 'worms', item: 'worm', hidden: true },
  ants: { item: 'insect', hidden: true },
  grassBugs: { item: 'grasshopper', hidden: true },
  fieldBugs: { looksLike: 'litterBugs', item: 'insect', hidden: true },
  litterBugs: { item: 'insect', hidden: true },
  barkBugs: { item: 'insect', hidden: true },
  // The gall is drawn on its stem and stays there; the bird digs out the larva inside.
  galls: { item: 'insect' },
  leafBugs: { item: 'caterpillar', hidden: true },
  treeBugs: { looksLike: 'leafBugs', item: 'caterpillar', hidden: true },
  stemBugs: { looksLike: 'leafBugs', item: 'caterpillar', hidden: true },
  swarm: { item: 'insect', onWing: true },
  skySwarm: { looksLike: 'swarm', item: 'insect', onWing: true },
  shadeSwarm: { looksLike: 'swarm', item: 'insect', onWing: true },
  lawnSwarm: { looksLike: 'swarm', item: 'insect', onWing: true },
  wideSwarm: { looksLike: 'swarm', item: 'insect', onWing: true },
  sandCritters: { item: 'crab', hidden: true },
  clams: { item: 'clam' },
  mussels: { item: 'meat' },
  shellfish: { item: 'mussel' },
  reef: { item: 'mussel' },
  mud: { item: null },
  shoreMud: { looksLike: 'mud', item: null },
  wrack: { item: 'insect', hidden: true },
  plankton: { item: null },
  minnows: { item: 'fish', hidden: true },
  baitfish: { item: 'fish', hidden: true },
  voles: { item: 'vole', hidden: true },
  // Out from under the trees, for a hawk that hangs in the open sky over them.
  openVoles: { looksLike: 'voles', item: 'vole', hidden: true },
  flock: { item: 'prey' },
  carrion: { item: null },
};

/** The food whose drawing, peek and movements `kind` has. */
export const lookOf = (kind: FoodKind): FoodKind => FOODS[kind].looksLike ?? kind;

/**
 * The twig each cone hangs from: how far above the cone's middle, and how far it runs to either side. Birds at the cone
 * stand on it or hang from it. It is hidden in the fir's leaves: the boughs (Habitat.boughs) reach past every one.
 */
export const CONE_TWIG = { up: 0.9, half: 3 };

/** How far a goldenrod stalk rises above its gall (`galls`: drawn in drawFood, perched on by the Downy). */
export const GALL_TOP = 3.4;

/**
 * A dense stand of cattails, tall grass and weeds in the yard, on show for the birds that eat `stemBugs`: its x range,
 * the height of the growth (taller than a small bird, and drawn over it, see drawFood), and the tops of the stiff stalks
 * standing out of it.
 */
export const STAND: { x: [number, number]; h: number; stalks: Vec[] } = { x: [17, 30], h: 7, stalks: [{ x: 23.4, y: 11.5 }, { x: 27.2, y: 12.4 }] };

/**
 * One big rock in the surf at low tide, on show for the birds that eat `reef`: half ellipses standing on the seabed, each
 * at x, `r` across to either side and up to `top`. The first is its low inshore shoulder, grown with weed just under the
 * surface, for a duck with just its head under; the rest are the ledge, its top out of the water.
 */
const ROCK = (x: number, r: number, top: number) => ({ x, r, top, foot: -0.3 * (x - 58) });
export const REEF = [ROCK(69.6, 5.8, -0.8), ROCK(77, 9, 1.6), ROCK(81.5, 9, 1.9), ROCK(86.2, 8.5, 1.6)];
/** Height of the top of the reef at x, -Infinity off it. */
export const reefTop = (x: number) =>
  Math.max(...REEF.map((o) => (Math.abs(x - o.x) < o.r ? o.foot + (o.top - o.foot) * Math.sqrt(1 - ((x - o.x) / o.r) ** 2) : -Infinity)));
/** The stretch of the reef that is out of the water. */
export const LEDGE: [number, number] = [71.4, 90.8];
/** The crevices in the ledge under water, uneven rows of them at each y: where the prey sits. */
const CREVICES = [-1.2, -2.4, -3.6, -4.8].map((y, k) => ({
  y,
  gaps: Array.from({ length: 13 }, (_, i) => 68.3 + (k % 2) * 1.1 + i * 2.2 + (((i * 5 + k * 3) % 7) - 3) * 0.17),
}));

/** A piece of food drawn in place; `item` is what a bird holds after taking it, if not its food's usual (FoodSpec.item). */
export type Piece = Vec & { item?: Item };

/** Where a food is. */
export interface FoodSite {
  /** The x range birds go to for it. */
  x: [number, number];
  /** Height: 0 on the ground, negative under water, higher in a plant or on a trunk. */
  y: number;
  /** How far above or below `y` it reaches, for food without pieces: insects through a tree crown, a swarm. Defaults to 3. */
  spread?: number;
  /** Pieces drawn in place. One a bird takes is gone until the bird's behavior ends. Small animals have none and only peek. */
  units?: Piece[];
  /** The food is on top of something a bird stands on to feed (the drift log): this x range of it, at height `y`. */
  stand?: [number, number];
  /** The food is in the bark of every climbable trunk: World puts its places there and sets `x`, `y` and `spread` from them. */
  onBark?: boolean;
  /** The food lies along the seabed, at whatever depth the bottom is: a piece's y is its height above the bottom. */
  onBottom?: boolean;
  /** A flock's room has to take in all of it, as it does for a hidden animal without places of its own (see needsAll). */
  whole?: boolean;
}

/** Whether a flock's room has to take in all of a site: a hidden animal could show anywhere along it. */
export const needsAll = (site: FoodSite, { hidden }: Partial<FoodSpec> = {}): boolean => !!site.whole || (!!hidden && !site.units);

/** Every food a behavior goes after in a scene, the one it starts on first. */
export function foodsIn(spec: BehaviorSpec, habitat: HabitatId): FoodKind[] {
  const e = spec.eats;
  const here = typeof e === 'string' || Array.isArray(e) ? e : e?.[habitat];
  return here === undefined ? [] : ([] as FoodKind[]).concat(here);
}

/** The food a behavior starts on in a scene, if any. */
export function eatsIn(spec: BehaviorSpec, habitat: HabitatId): FoodKind | null {
  return foodsIn(spec, habitat)[0] ?? null;
}

/** Shown in a scene whatever bird is in it. */
export const EXTRAS: Record<HabitatId, FoodKind[]> = { yard: ['berries'], beach: ['wrack'] };

// A fixed seed, so food is laid out the same way every time.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (lo: number, hi: number) => lo + rnd() * (hi - lo);

/** n points inside the given circles (a tree crown or a bush). */
function inCrowns(n: number, crowns: [number, number, number][]): Vec[] {
  return Array.from({ length: n }, (_, i) => {
    const [x, y, r] = crowns[i % crowns.length];
    const a = between(0, Math.PI * 2);
    const d = r * Math.sqrt(between(0.1, 0.75));
    return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d };
  });
}
/** How far toward the viewer (Bird.depth) the beach grass grows: under the front row of a grazing goose flock too. */
export const GRASS_DEPTH = 6.5;

/** Seed on the ground lies in three rows, each as far toward the viewer as `depth` (Bird.depth) and `x` along from the food's units. */
export const SEED_ROWS = [
  { x: 0, depth: 0 },
  { x: 0.4, depth: 1.9 },
  { x: -0.3, depth: 3.8 },
];

/** `some` pieces and more between them, in staggered rows through the crown, none closer than 2 to one of `some`. */
function fillCrown(some: Vec[], crown: [number, number, number][]): Vec[] {
  const more: Vec[] = [];
  for (let row = 0; row < 13; row++)
    for (let x = 4 + (row % 2) * 1.7; x < 22; x += 3.4) {
      const q = { x, y: 12 + row * 2.2 };
      if (crown.some(([cx, cy, r]) => Math.hypot(q.x - cx, q.y - cy) < r - 0.7) && some.every((u) => Math.hypot(u.x - q.x, u.y - q.y) > 2)) more.push(q);
    }
  return [...some, ...more];
}
const along = (n: number, lo: number, hi: number, y = 0): Vec[] =>
  Array.from({ length: n }, (_, i) => ({ x: lo + ((i + between(0.2, 0.8)) * (hi - lo)) / n, y }));

/** Where the wells sit across one row on the oak's trunk (x 84.8 to 87.2). */
export const SAP_ROW = [85.15, 85.5, 85.85, 86.15, 86.5, 86.85];
/** A sapsucker's well: wider than tall (ML 417418551). */
export const WELL = { w: 0.24, h: 0.14 };

const SHRUB: [number, number, number][] = [[46, 3.6, 4], [50.5, 4.6, 4.6], [54, 3.2, 3.4]];
const OAK: [number, number, number][] = [[86, 31, 8], [78, 27, 6], [94, 29, 6], [86, 37, 6]];
const FIR: [number, number, number][] = [[12, 32.5, 5.4], [11.5, 26, 7], [12.5, 18.5, 8.2]];
const FIR_TOP: [number, number, number] = [12, 38, 3.6];

const REEF_ITEMS: Item[] = ['mussel', 'snail', 'crab'];

export const FOOD_SITES: Record<HabitatId, Partial<Record<FoodKind, FoodSite>>> = {
  yard: {
    berries: { x: [45, 56], y: 6, units: inCrowns(16, SHRUB).map((p) => ({ x: p.x, y: Math.max(1.2, p.y + 1.2) })) },
    // In the crown and a few fallen. The fixed spots after the first dozen fill out the crown for a feeding pigeon
    // flock (fixed, so the layout of everything after is kept).
    acorns: {
      x: [69, 96],
      y: 0,
      units: [
        ...inCrowns(12, OAK),
        ...along(3, 82, 91),
        ...[[75, 24], [77, 30], [81, 33], [83, 26], [85, 35], [88, 40], [89, 27], [91, 33], [93, 25], [96, 30], [84, 29.5], [87, 23.5]].map(([x, y]) => ({ x, y })),
        // In the leafy sprays at the ends of the low limbs on the left of the crown, the side nearest the shrub, low
        // enough for a pigeon flock's room to take in both (Band-tailed Pigeon feedTogether).
        ...[[69.3, 17.6], [70.2, 16.6], [71.5, 17.2], [72.4, 18.6], [70, 19.4], [71.4, 20], [74, 20.4], [75.4, 20.3], [68.9, 18.9], [70.9, 18.4], [72, 16.2], [73.6, 17.6], [75.1, 18.3], [76.4, 19]].map(([x, y]) => ({ x, y })),
      ],
    },
    // The spots after the first nine fill the crown to its top, a cone each and more for a crossbill flock (worked out
    // without the random numbers, so the layout of everything after is kept).
    cones: { x: [5, 21], y: 22, units: fillCrown(inCrowns(9, FIR), [...FIR, FIR_TOP]) },
    // A sapsucker's wells on the oak: horizontal rows across the trunk, stacked tightly, row above row, in a patch about
    // the bird's body size (research/birds/picidae.md: BirdWeb, Audubon, ML 417418551).
    sap: { x: [85, 87], y: 8, units: [6.6, 7.2, 7.8, 8.4, 9, 9.6].flatMap((y) => SAP_ROW.map((x) => ({ x, y }))) },
    // A patch wide enough for a finch flock to feed on and under (research/birds/fringillidae.md). All but the first six are
    // at fixed spots, so the layout of everything after is kept.
    seedHeads: { x: [17, 42], y: 6, units: [...along(6, 37.6, 41.8).map((p, i) => ({ x: p.x, y: 4.6 + ((i * 5) % 3) * 0.9 })), { x: 34.4, y: 5.4 }, { x: 35.2, y: 4.5 }, { x: 36.1, y: 6.2 }, { x: 36.9, y: 5.2 }, ...Array.from({ length: 14 }, (_, i) => ({ x: 17.7 + i * 1.18 + ((i * 3) % 5) * 0.12, y: 4.5 + ((i * 5) % 3) * 0.8 }))] },
    // On the open grass, and on into the litter under the shrub (fixed spots, so the layout of everything after is kept).
    fallenSeed: { x: [33, 56], y: 0, units: [...along(14, 33, 43, 0.12), ...[44.4, 45.9, 47.1, 48.6, 50.2, 51.5, 52.9, 54.6, 55.7].map((x) => ({ x, y: 0.12 }))] },
    // Scattered over the open lawn, past the fir's trunk and up to the shrub: a winter blackbird flock rolls across it
    // (Icteridae rollFeed; research/birds/icteridae.md: seeds in winter, flocks feeding on open ground [AAB]). A food of
    // its own, so the birds that take fallenSeed stay near the shrub. It reaches just into the brush, which rollInRows
    // stops short of.
    lawnSeed: { x: [5, 44], y: 0, units: [5.6, 7.3, 8.9, 10.8, 13.1, 14.7, 16.4, 18.6, 20.1, 21.9, 23.8, 25.2, 27.1, 28.9, 30.6, 32.2, 33.6, 34.3, 35, 35.8, 36.5, 37.1, 38, 38.6, 39.4, 40.1, 40.7, 41.5, 42.2, 42.8].map((x) => ({ x, y: 0.12 })) },
    nectar: { x: [43, 57], y: 8.5, spread: 2.5 },
    grass: { x: [16, 44], y: 0 },
    worms: { x: [14, 44], y: 0 },
    // Over the open lawn, short of the shrub, room for a flock of starlings to roll across it (research/birds/sturnidae.md). A food of its
    // own, so the birds that take worms stay where they are.
    lawnWorms: { x: [5, 41], y: 0 },
    ants: { x: [24, 27], y: 0 },
    grassBugs: { x: [15, 30], y: 0 },
    // All over the open lawn, room for a whole flock of pipits to walk across (research/birds/motacillidae.md). A food of its
    // own, so the birds that take grassBugs stay where they are.
    fieldBugs: { x: [5, 43], y: 0 },
    litterBugs: { x: [60, 73], y: 0 },
    barkBugs: { x: [0, 100], y: 15, onBark: true },
    // Ball galls part way up a clump of last year's goldenrod stalks, in the weed patch by the snag (the Downy's).
    galls: { x: [37, 43], y: 6, units: [[38, 5.4], [40.2, 6.5], [42.2, 5.8]].map(([x, y]) => ({ x, y })) },
    // Under the leaves at the ends of the low oak limbs, along the bottom of the crown, and at the twig tips of the shrub.
    leafBugs: {
      x: [44, 98],
      y: 18,
      units: [[70.6, 16.5], [71.9, 17], [74.4, 20.6], [75.8, 21.2], [96.6, 20.3], [97.8, 19.5], [79, 21.6], [92.5, 23.6], [45.2, 3.6], [46.5, 5.4], [50.5, 6.8], [54, 4.4]].map(([x, y]) => ({ x, y })),
    },
    // Through whole trees, for a flock working from one to the next (chickadees; research/birds/paridae.md): on the fir at
    // the edge of its crown, mostly down its open side, where a bird hanging there shows; under the bark of the snag's
    // limb; and on the oak under its low limbs and through its crown. A food of its own, so the birds that take leafBugs
    // keep to the low limbs and the shrub.
    treeBugs: {
      x: [4, 98],
      y: 23,
      units: [
        [16.8, 11.6], [18.9, 13.4], [20.2, 15.6], [20.7, 18], [20.4, 20.6], [19.4, 23], [18.6, 25.4], [18.4, 27.8], [17.6, 30.2], [17.6, 32.4], [17, 34.8], [15.4, 37],
        [4.8, 16.5], [5, 20.8], [4.8, 26.5], [6.8, 33], [9, 11.2], [12.8, 10.6],
        [33.6, 24.7], [35.2, 25.7], [36.8, 26.6],
        [71.9, 17], [70.6, 16.5], [74.4, 20.6], [83.4, 16.7], [80.8, 17.7], [78.2, 18.8], [75.8, 19.9],
        [88.6, 19], [91.2, 20.4], [93.8, 21.9], [96.6, 20.3], [97.4, 24.5],
        [72.6, 25.5], [73.6, 29.6], [76.5, 24], [77.5, 31.8], [80.5, 27.5], [82.8, 23.6], [84.4, 32], [86.2, 26.4], [89.6, 24], [90.2, 30], [93.4, 26.4], [95, 31.6],
      ].map(([x, y]) => ({ x, y })),
    },
    // On the leaves inside the stand, low down, and the last three on its top leaves.
    stemBugs: {
      x: STAND.x,
      y: 4,
      units: [[18.3, 3.6], [19.6, 4.6], [20.8, 3.2], [22, 4.3], [23.2, 3.5], [24.4, 4.8], [25.5, 3.3], [26.7, 4.4], [27.9, 3.6], [28.9, 4.5], [20.3, 6.6], [24.2, 6.8], [28.2, 6.5]].map(([x, y]) => ({ x, y })),
    },
    swarm: { x: [42, 52], y: 15, spread: 2.5 },
    // High over the clearing, between the snag and the oak: where a nighthawk hunts.
    skySwarm: { x: [32, 74], y: 38, spread: 6 },
    // Under the oak's low limbs, for a flycatcher that hunts inside a tree.
    shadeSwarm: { x: [71, 95], y: 12.5, spread: 2.5 },
    // Flies over the open lawn, for swallows that skim the grass: room for a flock.
    lawnSwarm: { x: [11, 50], y: 8, spread: 6 },
    // Over the shrub and the fence, wide and deep enough for a flock of swallows.
    wideSwarm: { x: [32, 66], y: 17, spread: 7 },
    voles: { x: [16, 44], y: 0 },
    openVoles: { x: [39, 44], y: 0 },
    flock: { x: [44, 56], y: 4, spread: 4 },
    carrion: { x: [91, 95], y: 0 },
  },
  beach: {
    // In among the drift log, up to the wrack line: room for a goose flock to graze spread out.
    grass: { x: [4, 33], y: 0 },
    // From the dune grass on along the foot of the drift log: room for a feeding flock.
    fallenSeed: { x: [5, 28], y: 0, units: along(23, 5, 28, 0.12) },
    grassBugs: { x: [5, 17], y: 0 },
    voles: { x: [5, 17], y: 0 },
    openVoles: { x: [24, 28], y: 0 },
    // Along the top of the drift log.
    ants: { x: [21, 31], y: 1.6, stand: [19.5, 32.5] },
    // In the wet ground up from the water's edge.
    worms: { x: [46, 53], y: 0 },
    wrack: { x: [33, 42], y: 0 },
    carrion: { x: [36, 39], y: 0 },
    swarm: { x: [33, 43], y: 5, spread: 2.5 },
    // Low over the sand and the water's edge, and a higher one: each wide enough for a flock of swallows.
    lawnSwarm: { x: [31, 73], y: 8, spread: 6 },
    wideSwarm: { x: [28, 62], y: 16, spread: 7 },
    // Mussels and clams on the bottom from the shallows out to the deep water, for the diving ducks: a Bufflehead
    // works the inner end, a Long-tailed Duck the outer.
    // Thickest where most divers feed, enough there for a raft of nine diving three times over (fixed spots after the first 16,
    // so the layout of everything after is kept).
    shellfish: { x: [62, 92], y: -5.6, spread: 4.6, onBottom: true, units: [...along(16, 62, 92, 0.35), ...Array.from({ length: 20 }, (_, i) => ({ x: 71.2 + 0.63 * i + 0.2 * Math.sin(i * 5), y: i % 3 ? 0.35 : 0.55 }))] },
    // In the ledge's crevices, all the way under, and on the face of its weedy shoulder.
    reef: {
      x: [64, 89],
      y: -3,
      spread: 1.9,
      units: [
        ...CREVICES.slice(1).flatMap(({ y, gaps }, k) =>
          gaps.map((x, i) => ({ x, y, item: REEF_ITEMS[(i + k) % 3] })).filter((u) => u.x > 72 && u.x < 89 && y > -0.3 * (u.x - 58) + 0.9),
        ),
        ...[[65.6, -1.85], [66.2, -2.15], [66.8, -2.3], [69, -2.05], [69.8, -2.4], [70.3, -2.2]].map(([x, y], i) => ({ x, y, item: REEF_ITEMS[i % 2] })),
      ],
    },
    // From where a duck can get all the way under out to deep water (fixed spots, so the layout of everything after is kept).
    mud: { x: [71, 90], y: -6.8, spread: 2.9, onBottom: true, units: Array.from({ length: 34 }, (_, i) => ({ x: 71.2 + i * 0.56, y: 0.05 - ((i * 3) % 4) * 0.12, item: i % 3 ? ('worm' as const) : ('seed' as const) })) },
    // Under the first few inches of water. Each piece just in the top of the bottom, which falls 0.3 in 1 from x 58 (SHELVE).
    shoreMud: { x: [57.5, 64], y: -0.8, spread: 1.4, units: Array.from({ length: 26 }, (_, i) => 57.6 + i * 0.25).map((x, i) => ({ x, y: 0.05 - Math.max(0, x - 58) * 0.3 - ((i * 3) % 4) * 0.1, item: i % 3 ? ('seed' as const) : ('worm' as const) })) },
    // Clusters at the foot of the rocks, clear of the wrack line so they can be seen.
    mussels: { x: [42, 51], y: 1.5, units: [[42.6, 0.3], [43.2, 0.7], [43.8, 0.3], [46.4, 0.3], [47, 0.7], [47.6, 0.35], [48.2, 0.75], [50.4, 0.3], [51, 0.25], [50.8, 0.7]].map(([x, y]) => ({ x, y })) },
    sandCritters: { x: [46, 64], y: 0 },
    clams: { x: [52, 57.5], y: 0, units: along(6, 52, 57.5, 0.05) },
    flock: { x: [50, 56], y: 0 },
    // Small fish in the shallows, near the surface: for waders, kingfishers and the Hooded Merganser.
    minnows: { x: [60, 72], y: -0.8, spread: 1 },
    // A meadow rooted on the bottom from the shallows out into deep water, the blades reaching up toward the surface:
    // from just under the surface inshore to the bottom ten deep at the outer edge.
    eelgrass: { x: [60, 92], y: -5.2, spread: 5.1, onBottom: true },
    // Wide enough for a ring of shovelers with their bills in it.
    plankton: { x: [66, 94], y: 0 },
    // A school of herring and sand lance from near the surface down to the deep water.
    baitfish: { x: [70, 94], y: -5.5, spread: 4 },
  },
};
