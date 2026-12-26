import type { Bird, Pose } from './Bird';
import type { FoodKind } from './food';
import type { HangingNest, Hole, Particle, Peek, Prey, Scrape, World } from './World';
import type { HabitatId, Variant, Vec } from './traits';

/**
 * Records what a test's run looked like, so a failing test can be watched in the app's dev mode whatever the test set
 * up (see DevPanel). Off unless a test run turns it on (see record.setup.ts). Every step of a world goes through
 * World.step, which takes a frame here; every bird stepped since the last frame is in it, with the birds in its story.
 */

/** One bird as it was drawn in one frame. */
export interface BirdFrame {
  /** The same number for the same bird in every frame. */
  id: number;
  /** The species, by its scientific name. */
  species: string;
  variant: Variant;
  size: number;
  /** Missing in recordings made before birds had a depth. */
  depth?: number;
  pos: Vec;
  airborne: boolean;
  /** Whether it sits on the water or stands in it (Bird.floats), and the rim it is drawn above (Bird.rim). Missing in older recordings. */
  floats?: boolean;
  rim?: Vec | null;
  /** Behind the conifer (Bird.behind). Missing in older recordings. */
  behind?: boolean;
  pose: Pose;
  current: string | null;
}

export interface Frame {
  /** The world's clock, in seconds since it was made: the t that test failures name. */
  t: number;
  food: { kind: FoodKind; gone: boolean[]; flushed: boolean; away: number; side?: 1 | -1 | 0; moved?: number }[];
  peek: Peek | null;
  prey: Omit<Prey, 'by'> | null;
  /** Missing in recordings made before flocks drew every bird's fish. */
  chased?: Omit<Prey, 'by'>[];
  particles: Omit<Particle, 'by'>[];
  /** What birds have dug, cut and woven, and the waves. Missing in older recordings. */
  holes?: Omit<Hole, 'by'>[];
  scrapes?: Scrape[];
  nests?: Omit<HangingNest, 'by' | 'weaver'>[];
  waves?: { surf: number; time: number; seas: number };
  birds: BirdFrame[];
}

export interface Recording {
  test: string;
  seed: number;
  error: string;
  habitat: HabitatId;
  frames: Frame[];
}

/** How much of the run before the failure is kept, in seconds of the world's clock. */
export const KEEP = 20;

/** JSON has no Infinity: something that lasts until its behavior ends lasts past the end of any recording instead. */
const lasting = (seconds: number) => Math.min(seconds, 1e9);

/** A copy without the birds it belongs to. */
const own = <T extends { by?: Bird }>({ by: _, ...rest }: T): Omit<T, 'by'> => ({ ...rest });

const ids = new WeakMap<Bird, number>();
let next = 0;
let world: World | null = null;
let frames: Frame[] = [];
const seen = new Set<Bird>();

export const recorder = {
  on: false,

  /** A new test: nothing recorded yet. */
  reset() {
    world = null;
    frames = [];
    seen.clear();
  },

  /** `bird` was stepped, so it is in the next frame. */
  saw(bird: Bird) {
    if (this.on) seen.add(bird);
  },

  /**
   * A frame of `w`, as it is before it steps. Only the world stepped last is kept: a test that makes a new world for
   * each run fails in the one it was on.
   */
  frame(w: World) {
    if (!this.on) return;
    // ponytail: one world at a time; a test that steps two worlds in turn keeps only the second.
    if (w !== world) {
      world = w;
      frames = [];
    }
    const birds = [...seen].flatMap((b) => [b, ...b.party]);
    seen.clear();
    frames.push({
      t: w.time,
      food: w.food.map((f) => ({ kind: f.kind, gone: f.units.map((u) => u.gone), flushed: f.flushed, away: f.away, side: f.side, moved: f.moved })),
      peek: w.peek && { ...w.peek },
      prey: w.prey && own(w.prey),
      chased: w.chased.map(own),
      particles: w.particles.map((p) => ({ ...own(p), life: lasting(p.life) })),
      holes: w.holes.map(own),
      scrapes: w.scrapes.map((s) => ({ ...s })),
      nests: w.nests.map(({ by: _, weaver: __, ...n }) => ({ ...n, strand: n.strand && structuredClone(n.strand), until: lasting(n.until) })),
      waves: { surf: w.surf, time: w.waveTime, seas: w.seas },
      birds: [...new Set(birds)].map((b) => {
        if (!ids.has(b)) ids.set(b, next++);
        const species = (b.constructor as unknown as { taxon: { name: string } }).taxon.name;
        return { id: ids.get(b)!, species, variant: b.variant, size: b.size, depth: b.depth, pos: { ...b.pos }, airborne: b.airborne, floats: b.floats, rim: b.rim && { ...b.rim }, behind: b.behind, pose: { ...b.pose }, current: b.current };
      }),
    });
    // Trimmed now and then rather than every frame.
    if (w.time - frames[0].t > 2 * KEEP) frames = frames.filter((f) => f.t >= w.time - KEEP);
  },

  /** The last KEEP seconds, or null if nothing was stepped. */
  take(test: string, seed: number, error: string): Recording | null {
    if (!world || !frames.length) return null;
    const end = frames[frames.length - 1].t;
    return { test, seed, error, habitat: world.habitat.id, frames: frames.filter((f) => f.t >= end - KEEP) };
  },
};
