import { EXTRAS, FOOD_SITES, FOODS, LEDGE, lookOf, type FoodKind, type FoodSite, type Piece } from './food';
import type { Bird } from './Bird';
import { recorder } from './record';
import type { HabitatId, Item, PerchKind, PlaceKind, Vec } from './traits';

/**
 * Stage coordinates: x runs 0..100 left to right, y is height above the
 * ground line. Distances and bird sizes are stylized, not to scale.
 */
export const STAGE = { width: 100, top: 51, bottom: -13 };

/** Depth of the bay where the beach has shelved away, deep enough for a diving bird to swim under. */
export const DEEP = 11;
/** How fast the bottom drops away from the waterline: depth per stage unit out. */
export const SHELVE = 0.3;

export interface Perch extends Vec {
  kind: PerchKind;
}

export interface Trunk {
  x: number;
  top: number;
  width: number;
  /** Height range of bare bark a bird can climb, if any. */
  climb: [number, number] | null;
  color: string;
}

export interface Bough {
  x: number;
  top: number;
  shoulder: number;
  y: number;
  half: number;
  tips: number;
  color: string;
}

/** Where a bough's side bends between its shoulder and its outermost tip: how much of the way out, and of its height up. */
export const BOUGH_BEND = { out: 0.5, up: 0.38 };

export interface Habitat {
  id: HabitatId;
  name: string;
  ground: 'grass' | 'sand';
  /** x range of dry land. */
  land: [number, number];
  /** Water lies to the right of `from`. */
  water?: { from: number };
  /** x range of leaf litter. */
  litter?: [number, number];
  /** Bare earth, where birds dust-bathe (World.place), round the foot of a tree, out to the edge of its crown (the dripline): x of the trunk, x range, and how far toward the viewer it reaches. */
  soil?: { x: number; from: number; to: number; depth: number }[];
  /** Open grass clear of the trees and the shrub, where a grassland bird flushes (World.place): the lawn, or the dune grass. */
  grass?: { from: number; to: number }[];
  /** Low brush under a shrub, x range and height: a tangle of stems drawn over the birds in it (drawBirds), so a bird under it shows only between the stems. */
  brush?: { x: [number, number]; h: number };
  trunks: Trunk[];
  /** x1, y1, x2, y2, thickness */
  limbs: [number, number, number, number, number][];
  /** Twigs in a crown's leaves, as limbs: small birds land on them (Bird.mobbedBy). Not drawn: they are in among the boughs. */
  twigs?: [number, number, number, number, number][];
  foliage: { x: number; y: number; r: number; color: string; front?: boolean }[];
  /**
   * A conifer's crown as layers of drooping boughs, each over the one before, drawn in place of the `front` foliage. A layer
   * spreads from `top`, `shoulder` to either side of `x`, down to its outermost tips at `y`, `half` to either side, with
   * `tips` along its lower edge.
   */
  boughs?: Bough[];
  props: { kind: 'post' | 'rock' | 'log' | 'rail'; x: number; y: number; w: number; h: number }[];
  perches: Perch[];
  /** The tip of a long thorn on a bare twig at a shrub's edge, in front of a bird on its top: where a shrike sticks its prey. */
  thorn?: Vec;
  /** The crotches of the forks in the same twig, where it wedges prey: one up at its top, one low down. */
  forks?: Vec[];
}

export type Limb = Habitat['limbs'][number];
/** Height of the top of a limb at x. */
export const topOf = ([x1, y1, x2, y2, w]: Limb) => (x: number) => y1 + ((y2 - y1) * (x - x1)) / (x2 - x1) + w / 2;

const DEBRIS = ['dust', 'splash', 'chip', 'leaf'] as const;
const isDebris = (k: string): boolean => (DEBRIS as readonly string[]).includes(k);
export type ParticleKind = (typeof DEBRIS)[number] | Item | 'egg';

export interface Particle extends Vec {
  kind: ParticleKind;
  vx: number;
  vy: number;
  gravity: number;
  /** Height at which it stops falling. */
  floor: number;
  life: number;
  /** The bird whose behavior put it down, so only that behavior's end clears it. */
  by?: Bird;
  /** Drawn radius, if not the kind's usual size; for an item, the length of the bird it is drawn to scale with. */
  r?: number;
  /** An item turned this far, in radians counterclockwise. */
  turn?: number;
}

/** A food on show. A piece a bird takes is gone until its behavior ends, then the food is as it was. */
export interface FoodPatch {
  kind: FoodKind;
  site: FoodSite;
  /** `by` is the bird that took a piece; it comes back when that bird's behavior ends. */
  units: (Piece & { gone: boolean; by?: Bird; depth?: number })[];
  /** Set while a hunter is after the flock: it bursts out of cover, and settles back once the hunt is over. */
  flushed: boolean;
  flushedBy?: Bird;
  /** 0 settled .. 1 gone from view, easing toward `flushed`. */
  away: number;
  /** A flock down on the ground past this side of its cover (see World.gather), 0 in it as usual, and how far it has moved there, 0..1. */
  side: 1 | -1 | 0;
  gathered: boolean;
  moved: number;
}

/** Where the small birds of a flock are: in their cover, on the ground past it (World.gather), or on the wing, out of the frame and back. */
export function flockSpots({ site, side, moved: m, away, gathered, flushed }: FoodPatch): (Vec & { face: number; flying: boolean })[] {
  const [lo, hi] = site.x;
  return ([[0.15, 0.2], [0.5, 0.55], [0.85, 0.3]] as const).map(([dx, dy], i) => {
    const down = (side > 0 ? hi : lo) + side * (4.7 + 2.5 * i);
    // Out of its cover they scatter to both sides, from the ground past it all to that side.
    const way = side || (i ? 1 : -1);
    const flying = away > 0 || (m > 0 && m < 1);
    return {
      // Startled, they gather speed as they go, and fan out: the nearest its cover climbs steepest.
      x: (lo + dx * (hi - lo)) * (1 - m) + down * m + way * (side ? 45 : 56) * away * away,
      y: (site.y * dy + (site.y || side ? 1.5 : 0)) * (1 - m) + 3 * Math.sin(Math.PI * m) + (40 - 12 * i) * away,
      face: flying ? ((away > 0 ? flushed : gathered) ? way : -way) : i % 2 ? -1 : 1,
      flying,
    };
  });
}

/** A small animal that keeps out of sight showing itself for a moment. */
export interface Peek extends Vec {
  kind: FoodKind;
  /** Seconds since it began. */
  t: number;
  seconds: number;
  /** Holding still: a bird began feeding on its kind while it showed, and may go for it. */
  held?: boolean;
}

/**
 * Where the animal in a peek is at this moment of it: some run, hop or swim while they show. The
 * drawing follows this, and so does a bird that goes after the one it saw.
 */
export function peekSpot(p: Peek, habitat: Habitat): Vec {
  const t = p.t / p.seconds;
  switch (lookOf(p.kind)) {
    case 'grassBugs':
      return { x: p.x + 2.4 * t, y: p.y + 1.6 * Math.sin(Math.PI * Math.min(1, t * 1.5)) };
    case 'litterBugs':
      return { x: p.x + 1.6 * Math.sin(Math.PI * t), y: p.y };
    case 'barkBugs':
      // From one of its places in the bark (see `World.place`), a little way up the trunk.
      return { x: p.x + 0.3, y: p.y + 1.5 * t };
    case 'leafBugs':
      return { x: p.x - 0.4 + 0.6 * t, y: p.y };
    case 'sandCritters':
      return { x: p.x + 2 * t, y: p.y };
    case 'minnows':
      return { x: p.x + 3 * t, y: p.y };
    case 'voles':
      return { x: p.x + 5 * t, y: p.y };
    case 'baitfish':
      // The school's depth, or just off the bottom where the water is shallower than that.
      return { x: p.x, y: Math.max(p.y, floorAt(habitat, p.x) + 0.6) };
    default:
      return { x: p.x, y: p.y };
  }
}

/** The ground at x: 0 on land, the bottom under water. */
function floorAt({ water }: Habitat, x: number): number {
  return water && x > water.from ? -Math.min(DEEP, (x - water.from) * SHELVE) : 0;
}

/** The one animal a hunting bird is going after, drawn where it is until the bird takes it. */
export interface Prey extends Vec {
  kind: FoodKind;
  by?: Bird;
  /** Drawn this many times its usual size: a fish as big as it will look in the feet (see Bird.aimAtFish). */
  scale?: number;
  /** The way a chased fish swims, 1 right. */
  facing?: 1 | -1;
  /** Bird.depth of the bird after it: drawn that much lower. */
  depth?: number;
}

/**
 * A hole a bird has cut in a trunk's bark (ENGINE.md S5): a Pileated's excavation, a sapsucker's fresh well. `x`, `y`
 * is its centre, `w` by `h` its size; it can grow while the bird works. With `ground`, one pried open in the soil instead,
 * from the surface down, by a bird that far nearer the viewer (Bird.depth). Gone when that bird's behavior ends.
 */
export interface Hole extends Vec {
  w: number;
  h: number;
  by?: Bird;
  ground?: number;
}

/**
 * A pouch nest hanging from a twig at x, `y`, `w` wide and `h` deep when finished. It fills in from fibers wound round
 * the twig (`grown` 0) to the whole pouch (1). Its builder leaves it behind: it stays until `until` (World.time), like a Scrape.
 */
export interface HangingNest extends Vec {
  w: number;
  h: number;
  grown: number;
  /** The twig's rise per unit of x, and the fiber wound round it: `loops` turns so far (part of one while it goes round), the first at `tip`, each `pitch` farther along in x. */
  slope: number;
  tip: Vec;
  pitch: number;
  loops: number;
  /** How far it swings to either side, radians, easing toward `swingTo`. */
  swing: number;
  swingTo: number;
  /** The fiber being worked in: where it comes out of the nest or the coil, the weaver's bill, and how much is left hanging from the bill. */
  strand: { from: Vec; to: Vec; left: number } | null;
  until: number;
  weaver: Bird;
  /** The bird whose behavior this is: the weaver, or the mate she joined. */
  by: Bird;
}

/** A shallow hollow a bird has dug in bare soil, `w` across, `deep` 0 untouched .. 1 finished. It stays after the bird has gone, until `until` (World.time). */
export interface Scrape {
  x: number;
  w: number;
  deep: number;
  /** Bird.depth of the bird that dug it. */
  depth: number;
  until: number;
}

/**
 * The waves on a beach (ENGINE.md S3), seconds: each runs `up` the sand, slides `back`, and the next comes `every` so
 * often, reaching `reach` units above the waterline. Over the reef each is seen coming in, `height` high, at `speed`
 * units a second (World.swell). No source gives a period or a length; these are ours.
 */
export const WAVE = { up: 1.4, back: 1.5, every: 4.6, reach: 11, speed: 9, height: 1.3 };

/** How far from the bill a piece of food can be and still be taken. */
const REACH = 4;

export class World {
  particles: Particle[] = [];
  food: FoodPatch[] = [];
  peek: Peek | null = null;
  prey: Prey | null = null;
  /** In a flock, the animal each bird is after: the fish a diver chases (Bird.chaseUnder), what one on the ground pecks at (Bird.aimAt). Drawn like `prey`. */
  chased: Prey[] = [];
  holes: Hole[] = [];
  scrapes: Scrape[] = [];
  nests: HangingNest[] = [];
  /** Birds feeding right now. While any is, no peeks start, so none shows beside the animal one is after. */
  feeders = new Set<Bird>();
  /** Birds working the wave edge: while any is, waves run up the beach. Drawn only; the waterline birds wade from stays put. The number is how high it wants the waves over the reef (1 the usual). */
  surfers = new Map<Bird, number>();
  /** 0 calm .. 1 waves running in full, and seconds into the wave now on the beach (see WAVE). */
  surf = 0;
  waveTime = 0;
  /** How high the waves over the reef are now, against WAVE.height. */
  seas = 1;
  /** x of the front of the wave now: at the waterline between waves, up to WAVE.reach above it. */
  get wash(): number {
    const t = this.waveTime;
    const up = t < WAVE.up ? Math.sin((Math.PI * t) / (2 * WAVE.up)) : t < WAVE.up + WAVE.back ? 0.5 + 0.5 * Math.cos((Math.PI * (t - WAVE.up)) / WAVE.back) : 0;
    return (this.habitat.water?.from ?? STAGE.width) - WAVE.reach * up * this.surf;
  }
  /** x of the wave rolling in over the reef: out at the edge of the scene as the last one starts up the beach, at the waterline as its own turn comes. */
  get crest(): number {
    return (this.habitat.water?.from ?? STAGE.width) + WAVE.speed * (WAVE.every - this.waveTime);
  }
  /**
   * How far the wave coming in lifts the water at x: steep toward the shore, a long back behind, growing as it comes
   * into view and spent at the waterline. Only over the reef (`reef` on show), and only while waves run (see surfers).
   */
  swell(x: number): number {
    const from = this.habitat.water?.from;
    if (from === undefined || x <= from || this.surf <= 0 || !this.site('reef')) return 0;
    const at = this.crest;
    const grown = Math.min(1, (from + WAVE.speed * WAVE.every - at) / 8, (at - from) / 3);
    return WAVE.height * this.seas * this.surf * grown * Math.exp(-(((x - at) / (x < at ? 1.6 : 3.5)) ** 2));
  }
  get feeding(): boolean {
    return this.feeders.size > 0;
  }
  /** Seconds since the scene was made. */
  time = 0;
  // The first peek comes within a few seconds of a bird arriving, then one every 10 to 15 seconds.
  private nextPeek = 2 + Math.random() * 6;
  private peeked = 0;

  constructor(readonly habitat: Habitat) {
    this.stock([]);
  }

  /** Show these foods, plus the scene's fixed extras, and nothing else. */
  stock(kinds: FoodKind[]) {
    const sites = FOOD_SITES[this.habitat.id];
    this.food = [...new Set([...EXTRAS[this.habitat.id], ...kinds])].flatMap((kind) => {
      const site = sites[kind] && this.onTrunks(sites[kind]);
      return site ? [{ kind, site, units: (site.units ?? []).map((u) => ({ ...u, y: site.onBottom ? this.floorY(u.x) + u.y : u.y, gone: false })), flushed: false, away: 0, side: 0 as const, gathered: false, moved: 0 }] : [];
    });
  }

  /** Food in the bark goes on every climbable trunk: places every 2 up its bark, to the top (a bill clinging at the top of the climb reaches there), and the x range across them. */
  private onTrunks(site: FoodSite): FoodSite {
    const trunks = this.habitat.trunks.filter((t) => t.climb);
    if (!site.onBark || !trunks.length) return site;
    const units: Vec[] = [];
    for (const { x, climb } of trunks) for (let y = climb![0] + 1; y <= climb![1]; y += 2) units.push({ x, y });
    const xs = trunks.map((t) => t.x);
    const ys = units.map((u) => u.y);
    const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
    return { ...site, x: [Math.min(...xs) - 1.5, Math.max(...xs) + 1.5], y: (y0 + y1) / 2, spread: (y1 - y0) / 2 + 1, units };
  }

  site(kind: FoodKind | null): FoodSite | null {
    return this.food.find((f) => f.kind === kind)?.site ?? null;
  }

  /** Where a named place is, on dry land, read from what is drawn there; null in a scene without one. */
  place(kind: PlaceKind): FoodSite | null {
    // ponytail: the first patch, and no wider than a flock's room (34 for chickens), which has to take in all of it. Pick
    // the nearest once a scene has several, and take a part of one that is wider.
    const o = this.habitat[kind]?.[0];
    return o ? { x: [this.clampLand(o.from), this.clampLand(o.to)], y: 0, whole: true } : null;
  }

  /** A bird took some at `at`: the nearest piece within reach goes, and so does the animal it was after. */
  eat(kind: FoodKind, at: Vec, by?: Bird) {
    this.prey = null;
    if (by) this.release(by);
    const piece = this.pieceAt(kind, at);
    if (piece) {
      piece.gone = true;
      piece.by = by;
      piece.depth = by?.depth;
    }
  }

  /** The nearest piece of `kind` still there within reach of a bill (or feet) at `at`. */
  pieceAt(kind: FoodKind, at: Vec) {
    const d = (u: Vec) => Math.hypot(u.x - at.x, u.y - at.y);
    return this.food.find((f) => f.kind === kind)?.units.filter((u) => !u.gone && d(u) < REACH).sort((a, b) => d(a) - d(b))[0];
  }

  /** The animal of its own `by` was after in a flock is gone. */
  release(by: Bird) {
    this.chased = this.chased.filter((q) => q.by !== by);
  }

  /**
   * `by`'s behavior is over: what it took goes back, and what it put down or flushed with it. With no bird
   * given, everything does. In a flock each bird only undoes its own.
   */
  restore(by?: Bird) {
    const mine = (o?: Bird) => !by || o === by;
    for (const f of this.food) {
      if (mine(f.flushedBy)) f.flushed = f.gathered = false;
      for (const u of f.units) if (mine(u.by)) u.gone = false;
    }
    if (by) this.surfers.delete(by);
    else this.surfers.clear();
    if (mine(this.prey?.by)) this.prey = null;
    this.chased = this.chased.filter((q) => !mine(q.by));
    this.holes = this.holes.filter((h) => !mine(h.by));
    if (!by) this.scrapes = [];
    if (!by) this.nests = [];
    for (const n of this.nests) if (mine(n.by) && n.until === Infinity) Object.assign(n, { strand: null, until: this.time + 45 });
    // A shell, fish or grasshopper the behavior put down goes with it, and chips it left lying; dust and splashes play out.
    this.particles = this.particles.filter((p) => (isDebris(p.kind) && !p.by) || !mine(p.by));
    if (this.peek?.held && !this.feeding) this.peek = null;
  }

  /** A hunter is coming in: the flock bursts out of cover until the hunt is over. */
  startle(kind: FoodKind, by?: Bird) {
    const patch = this.food.find((f) => f.kind === kind);
    if (patch) {
      patch.flushed = true;
      patch.flushedBy = by;
    }
  }

  /** The flock takes off, and `by`'s behavior draws its birds from here on: they are gone from their cover at once, and back once it ends. */
  takeUp(kind: FoodKind, by: Bird) {
    this.startle(kind, by);
    const patch = this.food.find((f) => f.kind === kind);
    if (patch) patch.away = 1;
  }

  /**
   * The flock comes down to feed on the ground on the `side` of its cover, back from where it fled to if it did, until
   * `by`'s behavior ends. From then on it flies off to that side when startled, not to both.
   */
  gather(kind: FoodKind, side: 1 | -1, by?: Bird) {
    const patch = this.food.find((f) => f.kind === kind);
    if (patch) Object.assign(patch, { side, gathered: true, flushed: false, flushedBy: by });
  }

  step(dt: number) {
    recorder.frame(this);
    this.time += dt;
    this.surf = Math.max(0, Math.min(1, this.surf + (this.surfers.size ? dt : -dt)));
    if (this.surfers.size) this.seas += Math.max(-dt, Math.min(dt, Math.max(...this.surfers.values()) - this.seas));
    const crest = this.crest;
    this.waveTime = this.surf > 0 ? (this.waveTime + dt) % WAVE.every : 0;
    // The wave breaks on the seaward end of the ledge.
    if (this.surf > 0.5 && crest > LEDGE[1] - 1 && this.crest <= LEDGE[1] - 1 && this.site('reef')) this.spout(LEDGE[1] - 1, 4 * this.seas, 45 * this.seas, 5 * this.seas);
    this.scrapes = this.scrapes.filter((s) => s.until > this.time);
    this.nests = this.nests.filter((n) => n.until > this.time);
    for (const n of this.nests) n.swing += (n.swingTo - n.swing) * Math.min(1, 2 * dt);
    for (const f of this.food) {
      f.away = Math.max(0, Math.min(1, f.away + (f.flushed ? dt / (f.side ? 1.6 : 2) : -dt / 2)));
      // Out of the frame it changes places at once.
      f.moved = f.away >= 1 ? +f.gathered : Math.max(0, Math.min(1, f.moved + (f.gathered ? dt : -dt) / 1.5));
    }
    if (this.peek && !this.peek.held && (this.peek.t += dt) > this.peek.seconds) this.peek = null;
    if (!this.feeding && (this.nextPeek -= dt) <= 0) {
      // Only small animals that keep out of sight peek, taking turns. Plants and the flock are always in view.
      const hidden = this.food.filter((f) => FOODS[f.kind].hidden);
      const f = hidden[this.peeked++ % Math.max(1, hidden.length)];
      if (f) {
        // At one of its places when it has them (a caterpillar under a leaf), else anywhere along its patch.
        const [lo, hi] = f.site.x;
        const u = f.units[Math.floor(Math.random() * f.units.length)];
        this.peek = { kind: f.kind, x: u ? u.x : lo + Math.random() * (hi - lo), y: u ? u.y : f.site.y, t: 0, seconds: 2 };
      }
      this.nextPeek = 10 + Math.random() * 5;
    }
    for (const p of this.particles) {
      p.life -= dt;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < p.floor) {
        p.y = p.floor;
        p.vx = p.vy = p.gravity = 0;
      }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  emit(kind: ParticleKind, x: number, y: number, opts: Partial<Particle> = {}): Particle {
    const p: Particle = { kind, x, y, vx: 0, vy: 0, gravity: 0, floor: 0, life: 1, ...opts };
    this.particles.push(p);
    return p;
  }

  /** A nest on the bare ground at x, four eggs in a scrape, there until `by`'s behavior ends. Drawn behind the birds, so one sitting on it hides it. */
  layEggs(x: number, by: Bird) {
    for (let i = 0; i < 4; i++) this.emit('egg', x + (i - 1.5) * 0.75, 0.3, { life: Infinity, by });
  }

  /**
   * A puff of debris. `dirX` biases which way it flies. Options: `speed` scales how fast it is thrown, `r` its drawn
   * size, and `stay` (the bird whose behavior threw it) leaves it lying where it falls until that behavior ends.
   */
  burst(kind: ParticleKind, x: number, y: number, count: number, dirX = 0, opts: { speed?: number; r?: number; stay?: Bird } = {}) {
    const { speed = 1, r, stay } = opts;
    for (let i = 0; i < count; i++) {
      this.emit(kind, x, y, {
        vx: speed * (dirX * (2 + Math.random() * 5) + (Math.random() - 0.5) * 4),
        vy: speed * (2 + Math.random() * 6),
        gravity: 25,
        life: stay ? Infinity : 0.5 + Math.random() * 0.5,
        ...(r ? { r } : {}),
        ...(stay ? { by: stay } : {}),
      });
    }
  }

  /** A bird's feet rake the ground from x back to `to`, and what is loose there flies on: leaves where some are drawn, the litter or the leaves among fallen seed; sand on a beach; nothing off the lawn. */
  kickUp(x: number, to: number) {
    const dirX = Math.sign(to - x);
    const seed = this.site('fallenSeed');
    const leaves = [this.habitat.litter, seed?.x].some((r) => r && Math.max(x, to) >= r[0] && Math.min(x, to) <= r[1]);
    if (this.habitat.ground === 'sand') this.burst('dust', to, 0.2, 3, dirX);
    else if (leaves) this.burst('leaf', to, 0.2, 4, dirX);
  }

  /** Cut a hole in the bark (or the `ground`, see Hole) at x, y, `w` by `h`; it lasts until `by`'s behavior ends. Grow it by changing its size. */
  cut(x: number, y: number, w: number, h: number, by?: Bird, ground?: number): Hole {
    const hole = { x, y, w, h, by, ground };
    this.holes.push(hole);
    return hole;
  }

  /** Start a pouch nest at the end `tip` of a twig that runs the way `along` (1 right) and rises by `slope`, `w` wide and `h` deep once finished: wind it on with `loops`, build it with `grown`. An older nest there goes. */
  hangNest(tip: Vec, along: 1 | -1, slope: number, w: number, h: number, weaver: Bird, by = weaver): HangingNest {
    const x = tip.x + along * w * 0.42;
    const nest: HangingNest = { x, y: tip.y + slope * (x - tip.x), w, h, grown: 0, slope, tip: { x: tip.x + along * 0.15, y: tip.y + slope * along * 0.15 }, pitch: along * w * 0.11, loops: 0, swing: 0, swingTo: 0.04, strand: null, until: Infinity, weaver, by };
    this.nests = [nest];
    return nest;
  }

  /** Start a hollow in the ground at x, `w` across; deepen it by raising its `deep`. It lasts well past the behavior that dug it. */
  scrape(x: number, w: number, depth = 0): Scrape {
    const s = { x, w, depth, deep: 0, until: this.time + 45 };
    this.scrapes.push(s);
    return s;
  }

  /**
   * A narrow column of spray thrown up from the water surface at x, its top `height` units up: a big plunge-diver's
   * splash (ENGINE.md M1), against `burst`'s low puff. Falls back to the water and is gone. `wide` spreads it over that
   * many units, thrown outward and lower toward the sides (a crown, not a column).
   */
  spout(x: number, height: number, count = 70, wide = 0) {
    const g = 60;
    for (let i = 0; i < count; i++) {
      const side = wide ? Math.random() * 2 - 1 : 0;
      const vy = Math.sqrt(2 * g * height) * (0.45 + 0.55 * Math.random()) * (wide ? 1 - 0.35 * Math.abs(side) : 1);
      this.emit('splash', x + (Math.random() - 0.5) * 1.2 + (side * wide) / 2, 0, { vx: (Math.random() - 0.5) * height * 0.12 + side * wide * 0.5, vy, gravity: g, life: (2 * vy) / g, r: 0.45 });
    }
  }

  /** Height of the top of the rocks at x (each drawn as a half ellipse, w across and h high: see drawWorld), 0 off them. */
  rockTop(x: number): number {
    const over = this.habitat.props.filter((o) => o.kind === 'rock' && Math.abs(x - o.x) < o.w / 2);
    return Math.max(0, ...over.map((o) => o.y + o.h * Math.sqrt(1 - ((x - o.x) / (o.w / 2)) ** 2)));
  }

  /** Whether a trunk, in front of any leaves, is drawn at a point; `room` widens it by that much on both sides. */
  private onTrunk(x: number, y: number, room = 0): boolean {
    return this.habitat.trunks.some((t) => Math.abs(x - t.x) < t.width / 2 + room && y < t.top);
  }

  /** Whether what is drawn at a point is leaves: none past the edge of them or of the scene, nor on a trunk that stands in front. */
  leafy(x: number, y: number): boolean {
    const { foliage } = this.habitat;
    return x > 0 && foliage.some((c) => Math.hypot(x - c.x, y - c.y) <= c.r) && !this.onTrunk(x, y);
  }

  /** Height of whatever a bird's feet would rest on: 0 on land, the bottom under water. */
  floorY(x: number): number {
    return floorAt(this.habitat, x);
  }

  /** x range of open water a swimming bird keeps to, clear of the shore and the right edge of the scene; null with no water. */
  swimRange(): [number, number] | null {
    const w = this.habitat.water;
    return w ? [w.from + 4, STAGE.width - 4] : null;
  }

  /**
   * Spots to sit at perch `q`, `gap` apart along what holds it up, nearest `q` first: back along the limb from a
   * branch or twig tip, over a log, a rock or the leaves of a shrub (and with `inShrub` in among them, first with `deep`; only there, its head in them too, if `deep` is a bird's length), or along the top rail of
   * the fence a post is in. A treetop or a lone post has room for one. Every spot is on something drawn (see
   * drawWorld), never in the air beside it.
   */
  seatsOn(q: Perch, gap: number, inShrub = false, deep: boolean | number = false): Vec[] {
    const { limbs, props, foliage } = this.habitat;
    const seats: Vec[] = [{ x: q.x, y: q.y }];
    const limb = limbs.find(([, , x2, y2]) => Math.hypot(x2 - q.x, y2 - q.y) < 1);
    if (limb) {
      const [x1, y1, x2, y2] = limb;
      const len = Math.hypot(x1 - x2, y1 - y2);
      // Short of the trunk it grows from.
      for (let s = gap; s <= len - 1.5; s += gap) seats.push({ x: q.x + ((x1 - x2) * s) / len, y: q.y + ((y1 - y2) * s) / len });
    }
    const top = props.find((o) => o.kind === q.kind && Math.abs(o.x - q.x) < 1);
    if (top?.kind === 'log' || top?.kind === 'rock') {
      const rock = top.kind === 'rock';
      for (let s = gap; s <= (rock ? top.w * 0.4 : top.w / 2 - 0.5); s += gap) {
        const y = rock ? top.h * Math.sqrt(1 - (s / (top.w / 2)) ** 2) : q.y;
        seats.push({ x: q.x + s, y }, { x: q.x - s, y });
      }
    }
    if (q.kind === 'shrub' || q.kind === 'thicket') {
      // Over the tops of the round clumps that make it up, which stand on the ground.
      const clumps = foliage.filter((c) => c.y < c.r + 1 && Math.abs(c.x - q.x) < 10);
      const leaves = (x: number) => Math.max(0, ...clumps.filter((c) => Math.abs(x - c.x) < c.r).map((c) => c.y + Math.sqrt(c.r ** 2 - (x - c.x) ** 2)));
      for (let s = gap; s < 12; s += gap) for (const x of [q.x + s, q.x - s]) if (leaves(x) > 3 && !this.onTrunk(x, leaves(x), 0.3)) seats.push({ x, y: leaves(x) });
      // With `inShrub`, then in among the leaves, a body's room under the top and off the ground, once the tops are
      // taken: only for a flock that goes into the shrub together (Flock.seat), not every bird that perches on one.
      const inside: Vec[] = [];
      // For a bird of the length `deep`, its feet and its head too.
      const inLeaves = (x: number, y: number) => (typeof deep === 'number' ? this.leafy(x, y) && this.leafy(x, y + 0.75 * deep) : clumps.some((c) => Math.hypot(x - c.x, y - c.y) <= c.r));
      for (let s = 0; s < 12; s += gap)
        for (const x of s ? [q.x + s, q.x - s] : [q.x]) for (let y = leaves(x) - gap; y >= 1.5; y -= gap) if (inShrub && inLeaves(x, y)) inside.push({ x, y });
      inside.sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y));
      if (typeof deep === 'number') return inside;
      if (deep) seats.unshift(...inside);
      else seats.push(...inside);
    }
    if (top?.kind === 'post') {
      const rail = props.filter((o) => o.kind === 'rail' && Math.abs(o.x - q.x) <= o.w / 2 + 0.1).sort((a, b) => b.y - a.y)[0];
      if (rail) {
        // The same spots from either post, spread evenly between them.
        const n = Math.floor((rail.w - 2) / gap) + 1;
        const row = Array.from({ length: n }, (_, i) => ({ x: rail.x + (i - (n - 1) / 2) * gap, y: rail.y + rail.h }));
        seats.push(...row.sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x)));
      }
    }
    return seats;
  }

  clampLand(x: number): number {
    const [lo, hi] = this.habitat.land;
    return Math.max(lo, Math.min(hi, x));
  }
}

export const HABITATS: Record<HabitatId, Habitat> = {
  yard: {
    id: 'yard',
    name: 'Backyard at the forest edge',
    ground: 'grass',
    land: [4, 96],
    litter: [60, 73],
    // Only under the oak: a patch at every tree leaves too little lawn.
    soil: [{ x: 86, from: 68.7, to: 103, depth: 5.5 }],
    grass: [{ from: 10, to: 40 }],
    // Under the shrub (x 42-58), where a skulker scratches.
    brush: { x: [43, 57], h: 2.2 },
    trunks: [
      // The fir's crown is drawn in front of birds, so its bark is climbable only below the crown.
      { x: 12, top: 44, width: 2.2, climb: [2, 10], color: '#5b4636' },
      { x: 32, top: 34, width: 1.9, climb: [2, 30], color: '#8d8478' },
      { x: 86, top: 22, width: 2.4, climb: [2, 15], color: '#6b5443' },
    ],
    limbs: [
      [12, 21, 21, 22.5, 0.6],
      // A low bough of the fir, under its leaves.
      [12, 11.6, 21, 13.04, 0.4],
      [32, 24, 37, 27, 0.5],
      [86, 16, 74, 21, 0.8],
      [86, 18, 97, 24, 0.8],
      [86, 21, 84, 31, 0.7],
      [77, 19.8, 70, 17, 0.25],
      [94, 22.4, 98, 19, 0.25],
      [85.5, 23, 76, 27, 0.4],
      [85, 25.5, 96, 29, 0.4],
    ],
    boughs: [
      { x: 12, top: 20, shoulder: 8.4, y: 11, half: 11.8, tips: 8, color: '#25492f' },
      { x: 12, top: 23.5, shoulder: 8.5, y: 18, half: 11.5, tips: 8, color: '#2f5d3a' },
      { x: 12, top: 28.5, shoulder: 7.5, y: 21.8, half: 11.2, tips: 7, color: '#25492f' },
      { x: 12, top: 35, shoulder: 6, y: 27.5, half: 10.3, tips: 7, color: '#2f5d3a' },
      { x: 12, top: 39.5, shoulder: 3, y: 33.4, half: 8.9, tips: 6, color: '#25492f' },
      { x: 12, top: 43.4, shoulder: 0.3, y: 38.3, half: 6.7, tips: 5, color: '#2f5d3a' },
    ],
    // In among the fir's leaves, round its low bough.
    twigs: [
      [12, 11.4, 9.2, 12.2, 0.22],
      [8, 12, 4.6, 13, 0.22],
      [11.6, 16, 8.6, 17, 0.22],
      [8, 15.8, 4, 17.4, 0.22],
      [11.6, 20, 8.4, 21.2, 0.22],
      [7.6, 20.2, 5, 21, 0.22],
      [12, 24.2, 8.6, 25.2, 0.22],
      [22, 15.6, 22.4, 14, 0.22],
      [21.9, 19, 23, 18, 0.22],
      [22, 23.6, 22.6, 22.4, 0.22],
    ],
    foliage: [
      { x: 12, y: 38, r: 3.6, color: '#2f5d3a', front: true },
      { x: 12, y: 32.5, r: 5.4, color: '#2f5d3a', front: true },
      { x: 11.5, y: 26, r: 7, color: '#25492f', front: true },
      { x: 12.5, y: 18.5, r: 8.2, color: '#2f5d3a', front: true },
      { x: 86, y: 31, r: 8, color: '#7fae5a' },
      { x: 78, y: 27, r: 6, color: '#8ab864' },
      { x: 94, y: 29, r: 6, color: '#8ab864' },
      { x: 86, y: 37, r: 6, color: '#7fae5a' },
      // Leafy sprays at the ends of the low oak limbs, where gleaners work.
      { x: 70.8, y: 18.3, r: 2.1, color: '#8ab864' },
      { x: 74.6, y: 22.5, r: 2.2, color: '#7fae5a' },
      { x: 97.2, y: 20.3, r: 2.1, color: '#8ab864' },
      { x: 46, y: 3.6, r: 4, color: '#4f8a4a' },
      { x: 50.5, y: 4.6, r: 4.6, color: '#458043' },
      { x: 54, y: 3.2, r: 3.4, color: '#4f8a4a' },
    ],
    props: [
      { kind: 'post', x: 62, y: 0, w: 1, h: 6 },
      { kind: 'post', x: 72, y: 0, w: 1, h: 6 },
      { kind: 'rail', x: 67, y: 4.2, w: 10, h: 0.6 },
      { kind: 'rail', x: 67, y: 2.2, w: 10, h: 0.6 },
    ],
    thorn: { x: 54.3, y: 10.9 },
    forks: [{ x: 55.3, y: 11.4 }, { x: 53.9, y: 8.2 }],
    perches: [
      { kind: 'treetop', x: 12, y: 44 },
      { kind: 'treetop', x: 32, y: 34 },
      { kind: 'branch', x: 21, y: 22.8 },
      // Behind the fir's crown, near the trunk: the boughs hide all of a hawk there.
      { kind: 'cover', x: 13, y: 15 },
      // Halfway out along its low bough, where a small owl roosts and hunts from.
      { kind: 'bough', x: 16.4, y: 12.5 },
      { kind: 'branch', x: 37, y: 27.3 },
      { kind: 'branch', x: 74, y: 21.4 },
      { kind: 'branch', x: 97, y: 24.4 },
      { kind: 'twig', x: 70, y: 17.1 },
      { kind: 'twig', x: 98, y: 19.1 },
      // Two limbs up in the oak's crown, for a roosting flock (Flock.seat) and a Western Flycatcher, which keeps inside the tree.
      { kind: 'roost', x: 76, y: 27.3 },
      { kind: 'roost', x: 96, y: 29.3 },
      { kind: 'shrub', x: 51, y: 9.2 },
      { kind: 'post', x: 62, y: 6 },
      { kind: 'post', x: 72, y: 6 },
      { kind: 'flower', x: 43.5, y: 8 },
      { kind: 'flower', x: 48, y: 11 },
      { kind: 'flower', x: 56, y: 7.5 },
    ],
  },
  beach: {
    id: 'beach',
    name: 'Gardiner Beach on Discovery Bay',
    ground: 'sand',
    land: [4, 55],
    water: { from: 58 },
    grass: [{ from: 5, to: 28 }],
    // A bare snag above the beach: bark from the foot to just under the top.
    trunks: [{ x: 8, top: 42, width: 2.2, climb: [2, 38], color: '#8d8478' }],
    // Two bare, broken-off limbs (`snag` perches): a roost snag that seats a small group of vultures sunning together.
    // The rest are for a big roosting flock (`roost`, Flock.seat): the single birds keep to the perches they had.
    limbs: [[8, 30, 16, 33, 0.6], [8, 35, 1.5, 37.5, 0.5], [8, 25, 17, 27.5, 0.5], [8, 19.5, 20, 22, 0.45], [8, 37, 17, 40, 0.4], [8, 28, 1, 30, 0.4], [8, 21.5, 1, 23.5, 0.45]],
    foliage: [
      { x: 1, y: 7, r: 9, color: '#3a6b45' },
      { x: 15, y: 3, r: 4.5, color: '#4f8a4a' },
    ],
    props: [
      { kind: 'log', x: 26, y: 0, w: 13, h: 1.6 },
      { kind: 'rock', x: 44, y: 0, w: 8, h: 3 },
      { kind: 'rock', x: 49, y: 0, w: 5, h: 1.8 },
      { kind: 'post', x: 66, y: -2, w: 1.3, h: 11 },
      { kind: 'post', x: 90, y: -3, w: 1.3, h: 10 },
    ],
    perches: [
      { kind: 'treetop', x: 8, y: 42 },
      { kind: 'branch', x: 16, y: 33.3 },
      { kind: 'snag', x: 1.5, y: 37.8 },
      { kind: 'snag', x: 17, y: 27.8 },
      { kind: 'roost', x: 20, y: 22.3 },
      { kind: 'roost', x: 17, y: 40.3 },
      { kind: 'roost', x: 1, y: 30.3 },
      { kind: 'roost', x: 1, y: 23.8 },
      { kind: 'thicket', x: 10.9, y: 4.85 },
      { kind: 'log', x: 26, y: 1.6 },
      { kind: 'rock', x: 44, y: 3 },
      { kind: 'post', x: 66, y: 9 },
      { kind: 'post', x: 90, y: 7 },
    ],
  },
};
