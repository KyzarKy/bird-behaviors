import { describe, expect, it, vi } from 'vitest';
import { MIN_GAP, drawnFlapRate, type Bird } from './core/Bird';
import { seededRandom } from './core/seed';
import { behaviorsOf, buildTree, lineage, resolveTraits, traitSources, variantsOf, type BirdClass } from './core/reflect';
import { DEEP, HABITATS, STAGE, World, peekSpot } from './core/World';
import { FLOCK_CAP, FRAME, Flock, JUVENILE_SCALE } from './core/Flock';
import { EXTRAS, FOOD_SITES, FOODS, eatsIn, foodsIn, lookOf, type FoodKind } from './core/food';
import { drawFoodBack, PEEKS, PREY } from '../render/drawFood';
import type { BehaviorSpec, BehaviorTable, Ecology, HabitatId, Script } from './core/traits';
import { inScene } from '../ui/season';
import { FLOCK_PAN, frameFlock } from '../ui/Stage';
import { SPECIES } from './taxonomy';
import { Galliformes, Chicken, CaliforniaQuail } from './taxonomy/galliformes';
import { AnnasHummingbird, Trochilidae } from './taxonomy/apodiformes';
import { Colaptes, NorthernFlicker, Picidae } from './taxonomy/piciformes';
import { BaldEagle, BeltedKingfisher } from './taxonomy/waterside';
import { BandTailedPigeon, RedBreastedSapsucker } from './taxonomy/yardbirds';
import { KEEP, recorder } from './core/record';
import { MotionWatch } from './core/motion';
import { Playback } from '../ui/playback';
import { GoldenCrownedKinglet } from './taxonomy/forestbirds';

/** Math.random from a fixed seed for the length of `run`, so a simulated check fails the same way every time. */
// SEED=<n> shifts every seed so the checks try other paths; SEED=random picks a new n each run. A failure names the
// SEED that reproduces it. Unset, the seeds stay fixed.
const SEED = (() => {
  const v: string | undefined = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SEED;
  return v === 'random' ? 1 + Math.floor(Math.random() * 2147483645) : v ? Number(v) : 0;
})();
const seeded = <T>(seed: number, run: () => T): T => {
  const spy = vi.spyOn(Math, 'random').mockImplementation(seededRandom(seed, SEED));
  try {
    return run();
  } catch (e) {
    if (e instanceof Error) e.message += ` (reproduce with SEED=${SEED})`;
    throw e;
  } finally {
    spy.mockRestore();
  }
};

/** A check made in every frame. `expect` costs more than the bird's own step, so it is called only for one that fails. */
const holds = (ok: boolean, why: () => string) => {
  if (!ok) expect.fail(why());
};

const names = (classes: BirdClass[]) => classes.map((c) => c.taxon.name);
const make = (cls: (typeof SPECIES)[number], scene?: HabitatId) => {
  const proto = Object.assign({}, ...lineage(cls).map((c) => (Object.hasOwn(c, 'ecology') ? c.ecology : {})));
  return new cls(new World(HABITATS[scene ?? (proto.habitat as HabitatId)]));
};

/**
 * What no bird does (core/motion.ts): fly, walk or swim tail first for more than this many body lengths, jump from one
 * place to another, or stop dead in midair. Every bird goes through this in each of its behaviors, alone and in a flock.
 */
const TAIL_FIRST = 1.5; // A turn at speed can run to 1.3 (3 birds in 60 runs of every flock); the faults this was made for ran 1.6 to 3.3.
/** Where the real bird does one of these. Only for that: a fault gets fixed, not listed. */
const ODD_MOVES: Record<string, string> = {
  'Red-tailed Hawk: stuck kite': 'the real bird: it hangs still on the wind',
  'Greater Scaup: backward holdPlace': 'the real bird: a raft faces the tide, which carries it slowly back',
  'Lesser Scaup: backward holdPlace': 'the same',
};
const oddMoves = (watches: MotionWatch[], bird: Bird): string[] =>
  watches.flatMap((w) => {
    w.end();
    const name = (bird.constructor as BirdClass).taxon.common;
    return w.faults
      .filter((f) => (f.kind !== 'backward' || f.far > TAIL_FIRST) && !((`${name}: ${f.kind} ${f.behavior}`) in ODD_MOVES))
      .map((f) => `${f.kind} in ${f.behavior} at ${f.at.toFixed(1)} s, ${f.far.toFixed(1)} body lengths, ${f.seconds.toFixed(1)} s`);
  });

describe('the movement check (MotionWatch)', () => {
  const watched = (step: (b: Bird, i: number) => void) => {
    const b = make(BaldEagle);
    b.airborne = true;
    b.pos = { x: 40, y: 30 };
    b.pose.facing = 1;
    const w = new MotionWatch(b);
    for (let i = 0; i < 60; i++) {
      step(b, i);
      w.step(1 / 30);
    }
    w.end();
    return w.faults.map((f) => f.kind);
  };
  it('passes a bird flying the way it faces, and a turn', () => {
    expect(watched((b) => (b.pos.x += 0.5))).toEqual([]);
    expect(watched((b, i) => { b.pos.x += i < 30 ? 0.5 : -0.5; if (i === 36) b.pose.facing = -1; })).toEqual([]);
  });
  it('catches a bird going tail first, jumping, or stopped in midair', () => {
    expect(watched((b) => (b.pos.x -= 0.5))).toEqual(['backward']);
    expect(watched((b, i) => (b.pos.x += i === 20 ? 25 : 0.5))).toEqual(['jump']);
    expect(watched(() => {})).toEqual(['stuck']);
  });
  it('catches a floating bird that is on its legs in the next frame', () => {
    const b = make(SPECIES.find((s) => s.taxon.common === 'Mallard')!, 'beach');
    b.pos = { x: 80, y: 0 };
    const w = new MotionWatch(b);
    w.step(1 / 30);
    b.pos.y = 0.1;
    w.step(1 / 30);
    expect(w.faults.map((f) => f.kind)).toEqual(['pop']);
  });
  it('catches a bird that lands on its belly and is up on its legs in the next frame, and the same at takeoff', () => {
    for (const air of [true, false]) {
      const b = make(SPECIES.find((s) => s.taxon.common === 'Tree Swallow')!, 'yard');
      b.pos = { x: 40, y: 0 };
      const w = new MotionWatch(b);
      for (const up of [air, !air]) Object.assign(b, { airborne: up }).pose.stand = up ? 0 : 1, w.step(1 / 60);
      expect(w.faults.map((f) => f.kind)).toEqual(['pop']);
    }
  });
  it('catches a flock bird that changes rows in one frame, and a bird that doesn’t swim standing on the water or drawn under it', () => {
    const run = (step: (b: Bird, i: number) => void) => {
      const b = make(SPECIES.find((s) => s.taxon.common === 'Dunlin')!, 'beach');
      const w = new MotionWatch(b);
      for (let i = 0; i < 30; i++) step(b, i), w.step(1 / 30);
      w.end();
      return w.faults.map((f) => f.kind);
    };
    expect(run((b, i) => ((b.pos = { x: 50, y: 0 }), (b.depth = i < 15 ? 0 : 1.7)))).toEqual(['pop']);
    expect(run((b) => (b.pos = { x: 61, y: 0 }))).toEqual(['onwater']);
    expect(run((b) => (b.pos = { x: 61, y: b.world.floorY(61) }))).toEqual([]);
    expect(run((b, i) => ((b.airborne = true), (b.pose.facing = 1), (b.pos = { x: 61 + i * 0.4, y: 1.5 }), (b.depth = 3)))).toEqual(['onwater']);
  });
  it('catches a wader in the shallows that is up over the water in the next frame', () => {
    const b = make(SPECIES.find((s) => s.taxon.common === 'Great Blue Heron')!, 'beach');
    b.pos = { x: 62, y: b.world.floorY(62) };
    const w = new MotionWatch(b);
    w.step(1 / 30);
    b.airborne = true;
    b.pos.y = 0.4;
    w.step(1 / 30);
    expect(w.faults.map((f) => f.kind)).toEqual(['pop']);
  });
});

describe('scene needs', () => {
  // A species that relabels a behavior drops the parent's `needs` (reflect.ts), so a relabel that keeps the parent's
  // script must restate it, or the behavior is offered where its script can't run (a gull over fish in the yard).
  it('a behavior run by a script that needs water, rocks or bark is not offered in a scene without them', () => {
    for (const cls of SPECIES)
      for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
        const bird = make(cls, scene);
        for (const b of behaviorsOf(cls)) {
          const at = lineage(cls).findIndex((c) => Object.hasOwn(c, 'behaviors') && (c.behaviors as Record<string, { needs?: string } | null>)[b.key]?.needs);
          if (at < 0 || lineage(cls).slice(at + 1).some((c) => Object.hasOwn(c.prototype, b.key))) continue;
          const need = (lineage(cls)[at].behaviors as Record<string, { needs?: 'water' | 'rocks' | 'bark' }>)[b.key].needs;
          const w = bird.world.habitat;
          const has = need === 'water' ? !!w.water : need === 'rocks' ? w.perches.some((p) => p.kind === 'rock') : w.trunks.some((t) => t.climb);
          if (!has) expect(bird.missing(b.key), `${cls.taxon.common} ${b.key} in ${scene}`).not.toBeNull();
        }
      }
  });
});

describe('hierarchy', () => {
  it('walks class > order > family > genus > species', () => {
    expect(names(lineage(Chicken))).toEqual(['Aves', 'Galliformes', 'Phasianidae', 'Gallus', 'Gallus gallus domesticus']);
    for (const s of SPECIES) expect(lineage(s).map((c) => c.taxon.rank)).toEqual(['class', 'order', 'family', 'genus', 'species']);
  });

  it('places behaviors at the right taxonomic level', () => {
    // Every galliform forages by scratching; a hummingbird forages its own way.
    const forage = (cls: BirdClass) => behaviorsOf(cls).find((b) => b.key === 'forage')!;
    expect(forage(Chicken).implementedIn).toBe(Galliformes);
    expect(forage(Chicken).spec.label).toBe('Scratch and peck');
    expect(forage(CaliforniaQuail).implementedIn).toBe(Galliformes);
    expect(forage(AnnasHummingbird).implementedIn).toBe(Trochilidae);

    const flush = behaviorsOf(Chicken).find((b) => b.key === 'flush')!;
    expect(flush.declaredIn).toBe(Galliformes);
    expect(flush.implementedIn).toBe(Chicken);

    // A flicker is still a woodpecker, but forages its own way.
    const flicker = behaviorsOf(NorthernFlicker);
    expect(flicker.find((b) => b.key === 'drum')!.declaredIn).toBe(Picidae);
    expect(flicker.find((b) => b.key === 'forage')!.implementedIn).toBe(Colaptes);
  });

  it('resolves flight traits from the most specific class that sets them', () => {
    const src = (cls: BirdClass, field: string) => traitSources(cls, 'flight').find((s) => s.field === field)!;
    expect(src(AnnasHummingbird, 'hover')).toMatchObject({ value: 1, from: Trochilidae });
    expect(src(Chicken, 'endurance')).toMatchObject({ value: 2.5, from: Chicken });
    expect(src(Chicken, 'agility').from).toBe(Galliformes);
    // Hummingbird and kingfisher both hover, by different amounts, with no shared ancestor below Bird.
    expect(src(BeltedKingfisher, 'hover').value).toBeGreaterThan(0.3);
    expect(src(BeltedKingfisher, 'hover').value).toBeLessThan(1);
  });

  it('declares each taxon once, however many files extend it', () => {
    const byName = new Map<string, BirdClass>();
    for (const s of SPECIES) for (const c of lineage(s)) expect(byName.get(c.taxon.name) ?? byName.set(c.taxon.name, c).get(c.taxon.name)).toBe(c);
  });

  it('rebuilds one tree from the species list', () => {
    const root = buildTree(SPECIES);
    expect(root.cls.taxon.name).toBe('Aves');
    expect(root.children.length).toBe(18);
  });
});

describe('plumage variants', () => {
  it('merge over the adult look and change nothing else', () => {
    const withVariants = SPECIES.filter((s) => variantsOf(s).length > 1);
    expect(withVariants.length).toBeGreaterThan(0);
    for (const cls of withVariants) {
      const world = new World(HABITATS[make(cls).world.habitat.id]);
      const adult = new cls(world, false);
      for (const v of variantsOf(cls).slice(1)) {
        const bird = new cls(world, false, v);
        expect(bird.variant).toBe(v);
        expect(bird.look).toEqual({ ...adult.look, ...cls.variants![v as 'female' | 'juvenile'] });
        expect(bird.look).not.toEqual(adult.look);
        expect(bird.flight).toEqual(adult.flight);
      }
    }
  });

  it('fall back to the adult for a plumage the species does not have, and are not inherited', () => {
    expect(variantsOf(BaldEagle)).toEqual(['adult', 'juvenile']);
    const eagle = new BaldEagle(new World(HABITATS.beach), false, 'female');
    expect(eagle.variant).toBe('adult');
    expect(eagle.look).toEqual(new BaldEagle(new World(HABITATS.beach), false).look);
    expect(variantsOf(SPECIES.find((s) => s.taxon.common === 'Common Raven')!)).toEqual(['adult']);
  });
});

describe('behavior tables', () => {
  it('keep forage tagged as feeding through every relabel', () => {
    const untagged = SPECIES.filter((s) => !behaviorsOf(s).find((b) => b.key === 'forage')?.spec.feeding).map((s) => s.taxon.common);
    expect(untagged).toEqual([]);
  });

  // A method whose whole body is `return this.other();` is the same action listed twice.
  // Relabel the inherited behavior in the class's own table instead (see forage).
  const alias = (cls: BirdClass, key: string) => {
    const owner = lineage(cls).reverse().find((c) => Object.hasOwn(c.prototype, key))!;
    return String(Object.getOwnPropertyDescriptor(owner.prototype, key)!.value).match(/^\s*\w+\(\)\s*\{\s*return this\.(\w+)\(\);\s*\}$/)?.[1];
  };
  for (const cls of SPECIES) {
    it(`${cls.taxon.common} lists each action once`, () => {
      const keys = behaviorsOf(cls).map((b) => b.key);
      for (const key of keys) expect(keys, `${key} only returns another behavior`).not.toContain(alias(cls, key));
    });
  }
});

/** One that stands in the water (it doesn't swim, or has put its feet down: Bird.floats) stands no deeper than most of the way up its legs. */
const wadesInDepth = (b: Bird) => b.floats || b.airborne || b.pose.rotation !== 0 || -b.pos.y <= b.frame.legFull * 0.7 + 0.05;

describe('simulation', () => {
  // Every behavior of every species must run to completion and keep the bird on stage.
  for (const cls of SPECIES) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h)))
    for (const { key, spec } of behaviorsOf(cls)) {
      it(`${cls.taxon.common} (${scene}): ${key}`, () => {
        const bird = make(cls, scene);
        bird.update(1 / 60);
        bird.perform(key);
        let frames = 0;
        const watch = new MotionWatch(bird);
        while (bird.current !== null) {
          bird.world.step(1 / 60);
          bird.update(1 / 60);
          watch.step(1 / 60);
          const { x, y } = bird.pos;
          const t = () => (frames / 60).toFixed(1);
          // One that leaves the scene (BehaviorSpec.leaves) goes past its edge, and is back at the end.
          holds(Number.isFinite(x + y) && (!!spec.leaves || (x >= 0 && x <= 100)) && y > -DEEP - 1 && y < 54, () => `off stage at ${t()}s, x=${x}, y=${y}`);
          // Never head first into the ground or the seabed. A bill may probe in; the head stays out.
          const head = bird.headPoint();
          holds(head.y - head.r * 0.5 >= bird.world.floorY(head.x) - 0.05, () => `head in the ground at ${t()}s, x=${head.x.toFixed(1)}, y=${head.y.toFixed(2)}`);
          // A bird drawn for the story and moved by this one (flyOther), not stepped itself, keeps its legs up in the air.
          for (const o of bird.party) holds(!o.airborne || (o as unknown as { script: unknown }).script !== null || o.pose.stand === 0, () => `${(o.constructor as BirdClass).taxon.common} flies on legs let down at ${t()}s`);
          holds(wadesInDepth(bird), () => `wading over its legs at ${t()}s, x=${x.toFixed(1)}, ${(-y).toFixed(2)} deep`);
          if (++frames > 60 * 90) throw new Error(`${key} did not finish within 90 simulated seconds`);
        }
        expect(bird.pos.x >= 0 && bird.pos.x <= 100, 'not back on stage').toBe(true);
        expect(oddMoves([watch], bird), 'moves as no bird does').toEqual([]);
      });
    }
  }
});

describe('regressions', () => {
  // The Osprey flew on past its plunge to x + 6, which could be 100; held at the edge at 99, it flew into it forever.
  it('a flight to a point past the edge of the scene ends at the edge', () => {
    const bird = make(BaldEagle, 'beach');
    bird.pos = { x: 92, y: 9 };
    const flight = (bird as unknown as { flyTo(t: { x: number; y: number }, o: { land: boolean }): Generator<void, boolean, number> }).flyTo({ x: 104, y: 9 }, { land: false });
    let frames = 0;
    while (!flight.next(1 / 60).done) expect(++frames, 'still flying at the edge').toBeLessThan(60 * 20);
    expect(bird.pos.x).toBeLessThanOrEqual(99);
  });

  // A diving duck at the water's edge swims out to have room for its run. It used to stop short beside a flockmate, at
  // times not moving at all, and a run of no length left it with no place (NaN): gone from the scene, its turn never over.
  it('a duck boxed in by its flock at the edge of the water still has its whole run', () =>
    seeded(23, () => {
      const cls = SPECIES.find((c) => c.taxon.common === 'Hooded Merganser')!;
      for (let run = 0; run < 40; run++) {
        const f = new Flock(make(cls, 'beach'));
        f.grow();
        const edge = f.lead.world.swimRange()![0];
        f.birds.forEach((b, i) => (b.pos = { x: edge + (i * 8) / f.birds.length, y: 0 }));
        const duck = f.lead;
        duck.perform('takeoffRun');
        const ran: number[] = [];
        for (let i = 0; i < 30 * 10 && !duck.airborne; i++) {
          duck.update(1 / 30);
          if (duck.pose.patter > 0) ran.push(duck.pos.x);
        }
        for (let i = 0; i < 30; i++) duck.update(1 / 30);
        expect(Number.isFinite(duck.pos.x), 'still somewhere').toBe(true);
        expect(ran[0] - ran[ran.length - 1], 'units it runs').toBeGreaterThan(3);
      }
    }));

  // From a piling the run-up used to be placed back over the beach, and the turn toward the water went through the sand.
  for (const post of HABITATS.beach.perches.filter((p) => p.kind === 'post')) {
    it(`Bald Eagle fishing from the piling at x=${post.x} never hits the beach`, () => {
      const bird = make(BaldEagle);
      bird.pos = { x: post.x, y: post.y };
      bird.perform('snatchFish');
      for (let frames = 0; bird.current !== null; frames++) {
        bird.update(1 / 60);
        expect(bird.airborne && bird.pos.y < 2 && bird.pos.x < HABITATS.beach.water!.from).toBe(false);
        if (frames > 60 * 90) throw new Error('did not finish');
      }
    });
  }
});

/**
 * Times a bird's facing has flipped in the air over the last half second, at `fps` frames a second. A tight
 * turn round and back flips it twice; three times means it wobbled left and right, as when it climbed steeply
 * flipping at every little drift to either side.
 */
/** When frame `i` of a run at `fps` happens, for a failure message: the second to skip to in the app's dev mode (see src/ui/dev.ts). */
const at = (i: number, fps = 30) => `t=${(i / fps).toFixed(1)} s`;
/** Up to five moments for a failure message, and how many more. */
const moments = (list: string[]) => (list.length ? ` (${list.slice(0, 5).join('; ')}${list.length > 5 ? `; ${list.length - 5} more` : ''})` : '');

const flipCounter = (fps: number) => {
  const seen = new Map<object, number[]>();
  return (b: { pose: { facing: number }; airborne: boolean }, frame: number): number => {
    const flips = seen.get(b) ?? [];
    seen.set(b, flips);
    const last = (b as { lastFacing?: number }).lastFacing;
    if (b.airborne && last !== undefined && last !== b.pose.facing) flips.push(frame);
    (b as { lastFacing?: number }).lastFacing = b.airborne ? b.pose.facing : undefined;
    while (flips.length && flips[0] <= frame - fps / 2) flips.shift();
    return flips.length;
  };
};

describe('auto mode', () => {
  // A bird runs about 6-8 behaviors a minute, so a behavior at 1/20 of the total comes up
  // about once every 2-3 minutes. Anything rarer looks missing to someone watching.
  for (const cls of SPECIES) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
      it(`${cls.taxon.common} (${scene}) does everything it can every few minutes`, () => {
        const options = make(cls, scene).autoOptions();
        const total = options.reduce((sum, o) => sum + o.weight, 0);
        for (const o of options) expect(o.weight / total, o.key).toBeGreaterThanOrEqual(1 / 20);
      });
    }
  }

  for (const cls of SPECIES) {
    it(`${cls.taxon.common} chooses its own behaviors and stays on stage`, () => {
      const bird = make(cls);
      bird.auto = true;
      const seen = new Set<string>();
      const leaving = new Set<string | null>(behaviorsOf(cls).filter((b) => b.spec.leaves).map((b) => b.key));
      const flips = flipCounter(60);
      const watch = new MotionWatch(bird);
      for (let frames = 0; frames < 60 * 120; frames++) {
        bird.world.step(1 / 60);
        bird.update(1 / 60);
        watch.step(1 / 60);
        if (bird.current) seen.add(bird.current);
        holds(flips(bird, frames) < 3, () => `${bird.current}: facing flips back and forth in the air, ${at(frames, 60)}`);
        holds((leaving.has(bird.current) || (bird.pos.x >= 0 && bird.pos.x <= 100)) && bird.pos.y > -DEEP - 1, () => `${bird.current}: off stage at x=${bird.pos.x}, y=${bird.pos.y}, ${at(frames, 60)}`);
        // Its head stays under the top of the scene (wingtips at the top of a beat may go past).
        const head = bird.headPoint();
        holds(head.y + head.r < STAGE.top, () => `${bird.current}: its head goes out the top of the scene, ${at(frames, 60)}`);
      }
      expect(seen.size).toBeGreaterThan(1);
      expect(oddMoves([watch], bird), 'moves as no bird does').toEqual([]);
    });
  }
});

describe('flocks', () => {
  const flocking = SPECIES.filter((cls) => Flock.sizeOf(make(cls)) > 1);

  it('come in the sizes the species sets, up to the cap and what fits one frame', () => {
    expect(flocking.length).toBeGreaterThan(0);
    for (const cls of flocking) {
      const f = new Flock(make(cls));
      f.grow();
      // Fewer where a flock that size would not fit one frame (see 'flock auto mode').
      expect(f.birds.length, cls.taxon.common).toBe(Flock.sizeOf(make(cls)));
      expect(f.birds.length, cls.taxon.common).toBeLessThanOrEqual(Math.min(FLOCK_CAP, make(cls).ecology.flockSize));
      expect(new Set(f.birds.map((b) => b.world)).size, 'one shared world').toBe(1);
      expect(new Set(f.birds.map((b) => b.variant)).size, `${cls.taxon.common}: one of each plumage`).toBe(f.lead.ecology.sexesApart ? 1 : Math.min(f.birds.length, variantsOf(cls).length));
    }
  });

  for (const cls of flocking) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
      it(`${cls.taxon.common} (${scene}) runs as a flock on stage, then goes back to one bird`, () =>
        seeded(7, () => {
          const f = new Flock(make(cls, scene));
          f.grow();
          const world = f.lead.world;
          // A flock behavior is done by everyone at once and leaves the one hidden animal to one bird itself.
          const hidden = (b: (typeof f.birds)[number]) => b.current !== null && behaviorsOf(cls).some((x) => x.key === b.current && !x.spec.flock && foodsIn(x.spec, scene).some((k) => FOODS[k].hidden));
          // Since when a bird has been out past the edge with its behavior over: a flock that passed on is gone (BehaviorSpec.leaves), and the next comes in.
          const since = new Map<(typeof f.birds)[number], number>();
          for (let frames = 0; frames < 30 * 40; frames++) {
            f.update(1 / 30);
            const away = (b: (typeof f.birds)[number]) => behaviorsOf(cls).some((x) => x.key === b.current && x.spec.leaves);
            const goes = behaviorsOf(cls).some((x) => x.spec.leaves === 'gone');
            for (const b of f.birds) {
              if (!goes || away(b) || (b.pos.x >= 0 && b.pos.x <= 100)) since.delete(b);
              else if (!since.has(b)) since.set(b, frames);
            }
            for (const b of f.birds) holds((away(b) || (b.pos.x >= 0 && b.pos.x <= 100) || frames - (since.get(b) ?? -Infinity) < 30 * 5) && b.pos.y > -DEEP - 1 && b.pos.y < STAGE.top, () => `${b.current}: off stage, ${at(frames)}`);
            // The scene draws one hunted animal, so one bird at a time goes after one.
            holds(f.birds.filter(hidden).length <= 1, () => `two birds hunt hidden animals at once, ${at(frames)}`);
          }
          // Each flock behavior: everyone takes part, stays on stage, and is done within a minute.
          for (const { key, spec } of behaviorsOf(cls).filter((x) => x.spec.flock && !f.lead.missing(x.key))) {
            const leaves = !!spec.leaves;
            // A bird still out past the edge from a behavior that left the scene and was cut short (a V crossing)
            // flies back in: it has 5 seconds to be on stage, and stays on it from then. Not one sent off on another flight
            // that leaves: it finishes that, and has to be back when it ends (below).
            const out = new Set(f.birds.filter((b) => b.pos.x < 0 || b.pos.x > 100));
            f.perform(key);
            expect(f.birds.every((b) => b.current === key), `${key}: not everyone joins in`).toBe(true);
            for (let frames = 0; frames < 30 * 60 && f.birds.some((b) => b.current === key); frames++) {
              f.update(1 / 30);
              for (const b of out) if (b.pos.x >= 0 && b.pos.x <= 100) out.delete(b);
              if (frames === 30 * 5 && !leaves) expect(out.size, `${key}: a bird left out past the edge`).toBe(0);
              // A behavior that leaves the scene goes past its edges, and is back on stage once it ends.
              for (const b of f.birds) holds((leaves || out.has(b) || (b.pos.x >= 0 && b.pos.x <= 100)) && b.pos.y > -DEEP - 1 && b.pos.y < STAGE.top, () => `${key}: off stage, ${at(frames)}`);
            }
            expect(f.birds.filter((b) => b.current === key).length, `${key}: still going after a minute`).toBe(0);
            for (const b of f.birds) expect(b.pos.x >= 0 && b.pos.x <= 100, `${key}: ${spec.leaves === 'gone' ? 'still in' : 'not back on'} stage`).toBe(spec.leaves !== 'gone');
          }
          // Back to one bird: the one nearest the middle stays, and the others leave nothing behind.
          const c = f.center();
          const d = (b: (typeof f.birds)[number]) => Math.hypot(b.pos.x - c.x, b.pos.y - c.y);
          const nearest = Math.min(...f.birds.map(d));
          const keep = f.solo();
          expect(d(keep)).toBe(nearest);
          expect(f.birds).toEqual([keep]);
          expect(keep.flock).toBeNull();
          expect([...world.feeders].every((b) => b === keep), 'a bird that left is still feeding').toBe(true);
        }));
    }
  }

  it('a shorebird flushed in zigzags goes the way it faces, also as it comes down', () => {
    for (const [name, key] of [['Wilson’s Snipe', 'flush'], ['Least Sandpiper', 'wheel']])
      for (let seed = 1; seed <= 20; seed++)
        seeded(seed, () => {
          const b = make(SPECIES.find((c) => c.taxon.common === name)!, 'beach');
          b.perform(key);
          let back = 0;
          for (let i = 0; i < 30 * 40 && b.current; i++) {
            const { x } = b.pos;
            b.world.step(1 / 30);
            b.update(1 / 30);
            if (b.airborne) back += Math.max(0, (x - b.pos.x) * b.pose.facing);
          }
          expect(back, `${name}: units tail first`).toBeLessThan(1);
        });
  });

  it('a flock turned off as it takes to the air leaves one bird flying on', () => {
    for (const name of ['Ruddy Duck', 'Surf Scoter', 'Greater Scaup'])
      for (let seed = 1; seed <= 8; seed++)
        seeded(seed, () => {
          const f = new Flock(make(SPECIES.find((c) => c.taxon.common === name)!, 'beach'));
          f.grow();
          f.perform('flyTogether');
          for (let i = 0; i < 15 * seed; i++) f.update(1 / 30);
          f.solo();
          for (let i = 0; i < 30 * 10; i++) f.update(1 / 30);
          expect(Number.isFinite(f.lead.pos.x + f.lead.pos.y), name).toBe(true);
        });
  });

  it('Bufflehead drakes change rows for the ski display no faster than they move', () => {
    for (const seed of [1, 2, 3, 4]) seeded(seed, () => {
      const f = new Flock(make(SPECIES.find((c) => c.taxon.common === 'Bufflehead')!, 'beach'));
      f.grow();
      const drakes = f.birds.filter((b) => b.variant === 'adult');
      for (let n = 0; n < 6; n++) {
        // Not out of the middle of a dive.
        const drake = drakes[n % drakes.length];
        for (let i = 0; i < 30 * 60 && (drake.current !== null || !drake.afloat); i++) f.update(1 / 30);
        drake.perform('skiDisplay');
        const watches = f.birds.map((b) => new MotionWatch(b));
        for (let i = 0; i < 30 * 20; i++) {
          f.update(1 / 30);
          for (const w of watches) w.step(1 / 30);
        }
        for (const w of watches) w.end();
        expect(watches.flatMap((w) => w.faults.filter((x) => x.kind === 'pop'))).toEqual([]);
      }
    });
  });

  // The pelican a gull was robbing stayed in the world's list of feeding birds, and no animal ever peeked again.
  it('Heermann’s Gull: with the flock turned off in the middle of a robbery the pelican is gone too, and animals peek again', () => {
    const cls = flocking.find((c) => c.taxon.common === 'Heermann’s Gull')!;
    let seen = 0;
    for (let seed = 1; seed <= 6; seed++)
      seeded(seed, () => {
        const f = new Flock(make(cls, 'beach'));
        f.grow();
        const robber = () => f.birds.find((b) => b.current === 'pirate' && b.party.length);
        for (let i = 0; i < 30 * 60 * 30 && !robber(); i++) f.update(1 / 30);
        const gull = robber();
        const keep = f.solo();
        if (!gull || keep === gull) return;
        seen++;
        expect([...keep.world.feeders].every((b) => b === keep), 'a bird that left is still feeding').toBe(true);
        let peeks = 0;
        for (let i = 0; i < 30 * 60; i++) {
          f.update(1 / 30);
          if (keep.world.peek) peeks++;
        }
        expect(peeks, 'frames with a peek in the next minute').toBeGreaterThan(0);
      });
    expect(seen, 'robberies cut short').toBeGreaterThan(2);
  });

  // The new birds lined up on the water beside it, and stood there on the bottom, far over their legs.
  it('Heermann’s Gull: with the flock turned on while a gull sits on the water by a pelican, the others stand ashore', () =>
    seeded(5, () => {
      const lead = make(flocking.find((c) => c.taxon.common === 'Heermann’s Gull')!, 'beach');
      const f = new Flock(lead);
      lead.perform('pirate');
      for (let i = 0; i < 30 * 40 && !lead.afloat; i++) f.update(1 / 30);
      expect(lead.afloat, 'sits on the water').toBe(true);
      f.grow();
      for (let i = 0; i < 30 * 20; i++) {
        for (const b of f.birds) holds(b.airborne || b.afloat || b.pos.y > 0 || -b.world.floorY(b.pos.x) < (b.look.legLength * 0.6 + 0.2) * b.size, () => `bird ${f.birds.indexOf(b)} at x ${b.pos.x.toFixed(1)}, ${at(i)}`);
        f.update(1 / 30);
      }
    }));

  // A flock started by a bird on a piling kept its room out over the bay, and its birds walked in over their heads.
  for (const cls of flocking.filter((c) => inScene(c, 'beach') && !make(c).ecology.swims && make(c).ecology.perches.includes('post'))) {
    it(`${cls.taxon.common}: a flock started from a piling wades no deeper than its legs`, () =>
      seeded(19, () => {
        for (const post of HABITATS.beach.perches.filter((p) => p.kind === 'post')) {
          const lead = make(cls, 'beach');
          lead.pos = { x: post.x, y: post.y };
          const f = new Flock(lead);
          f.grow();
          for (let i = 0; i < 30 * 90; i++) {
            f.update(1 / 30);
            for (const b of f.birds) {
              if (b.airborne || b.afloat || b.pos.y > 0) continue;
              // A little over the legs' reach for a gull paddling its feet in the shallows.
              holds(-b.world.floorY(b.pos.x) < (b.look.legLength * 0.6 + 0.2) * b.size, () => `${b.current ?? 'idle'} at x=${b.pos.x.toFixed(1)}: too deep`);
            }
          }
        }
      }));
  }

  // Brant lookouts kept watch where they stood when the flock flew out to the eelgrass, far from it, until they were done.
  for (const cls of flocking.filter((c) => behaviorsOf(c).some((b) => b.key === 'feedWithLookouts'))) {
    for (const h of (Object.keys(HABITATS) as HabitatId[]).filter((id) => inScene(cls, id))) {
      it(`${cls.taxon.common} (${h}): lookouts keep watch at the food with the flock`, () =>
        seeded(23, () => {
          const lead = make(cls, h);
          lead.pos = { x: HABITATS[h].land[0] + 2, y: 0 };
          const f = new Flock(lead);
          f.grow();
          f.perform('feedWithLookouts');
          for (let i = 0; i < 30 * 5; i++) f.update(1 / 30);
          for (const b of f.birds) {
            const site = (b as unknown as { meal: { site: { x: [number, number] } } | null }).meal?.site;
            if (!site || b.airborne || b.current !== 'feedWithLookouts') continue;
            // Within a goose flock's spread of the food; the Brant lookouts were 70 from it.
            const off = Math.max(site.x[0] - b.pos.x, b.pos.x - site.x[1]);
            expect(off, `a bird ${off.toFixed(0)} past the food after 5 s`).toBeLessThan(20);
          }
        }));
    }
  }

  it('a flock behavior that leaves the scene goes past the edge, out of sight, and comes back to land', () =>
    seeded(5, () => {
      const Base = flocking.find((c) => !make(c).ecology.swims && make(c).flight.endurance > 60)!;
      class Away extends Base {
        static override behaviors = { flyTogether: { label: 'Fly off', cue: 'Off out of the scene and back.', flock: true, leaves: true } };
      }
      const f = new Flock(make(Away as unknown as (typeof SPECIES)[number]));
      f.grow();
      f.perform('flyTogether');
      let gone = false;
      for (let frames = 0; frames < 30 * 60 && f.birds.some((b) => b.current === 'flyTogether'); frames++) {
        f.update(1 / 30);
        gone ||= f.birds.every((b) => b.pos.x < 0 || b.pos.x > 100);
      }
      expect(gone, 'the whole flock was out of the scene at once').toBe(true);
      expect(f.birds.filter((b) => b.current === 'flyTogether').length, 'still away after a minute').toBe(0);
      for (const b of f.birds) expect(b.pos.x >= 0 && b.pos.x <= 100 && !b.airborne, 'back on stage and landed').toBe(true);
    }));
});

describe('drawn wingbeat rate', () => {
  it('is true to life up to 10/s, smooth above, and 20/s for a hummingbird', () => {
    for (const r of [1, 2.5, 7, 10]) expect(drawnFlapRate(r)).toBe(r);
    expect(drawnFlapRate(45)).toBeCloseTo(20, 1);
    expect(drawnFlapRate(60)).toBe(20);
    // No kink at the knee, and faster birds always beat faster on screen.
    expect(drawnFlapRate(10.01) - 10).toBeCloseTo(0.01, 3);
    for (let r = 1; r < 45; r++) expect(drawnFlapRate(r + 1)).toBeGreaterThan(drawnFlapRate(r));
  });
});

// A failing test's recording (see core/record.ts) puts every bird back where it was when the app plays it.
describe('recordings', () => {
  it('play back each bird where it was, the last KEEP seconds of the world stepped last', () =>
    seeded(43, () => {
      const was = recorder.on;
      recorder.on = true;
      recorder.reset();
      try {
        new Flock(make(SPECIES.find((c) => c.taxon.common === 'Bushtit')!)).update(1 / 30);
        const f = new Flock(make(SPECIES.find((c) => c.taxon.common === 'Western Sandpiper')!));
        f.grow();
        for (let i = 0; i < 30 * (KEEP + 5); i++) f.update(1 / 30);
        // Each frame is taken as the world steps, so the last one is from before the last step's birds moved.
        const at = f.birds.map((b) => ({ ...b.pos }));
        f.lead.world.step(1 / 30);
        const rec = recorder.take('test', 0, '')!;
        expect(rec.habitat).toBe(f.lead.world.habitat.id);
        expect(rec.frames[rec.frames.length - 1].t - rec.frames[0].t).toBeLessThanOrEqual(KEEP);
        const play = new Playback(JSON.parse(JSON.stringify(rec)));
        // Played in steps shorter than a frame, as the app's 60 frames a second play 30 a second, it still moves on.
        for (let i = 0; i < 60; i++) play.advance(1 / 60);
        expect(play.t - play.start).toBeCloseTo(1, 1);
        play.seek(play.end);
        expect(play.flock.birds.map((b) => b.pos)).toEqual(at);
        expect(play.flock.birds.map((b) => b.constructor)).toEqual(f.birds.map((b) => b.constructor));
      } finally {
        recorder.on = was;
        recorder.reset();
      }
    }));
});

describe('flock auto mode', () => {
  // A turn on their own or a flock behavior together, and every behavior in a turn finishes before the next starts.
  const sample = SPECIES.filter((cls) => Flock.sizeOf(make(cls)) > 1).slice(0, 4);
  for (const cls of sample) {
    it(`${cls.taxon.common}: nothing is cut off partway through, and flock behaviors are everyone's`, () =>
      seeded(11, () => {
        const f = new Flock(make(cls));
        f.grow();
        let turns = 0;
        let frames = 0;
        for (const [k, b] of f.birds.entries()) {
          const perform = b.perform.bind(b);
          b.perform = (key: string) => {
            expect(b.current, `${key} cut off ${b.current}, bird ${k} at ${at(frames)}`).toBeNull();
            perform(key);
          };
        }
        let was: string | null = null;
        for (; frames < 30 * 150; frames++) {
          f.update(1 / 30);
          if (f.current !== was && (was = f.current)) {
            turns++;
            expect(f.birds.every((b) => b.current === was), `${was}: not everyone joins in, at ${at(frames)}`).toBe(true);
          }
          holds(!f.current || f.birds.every((b) => b.current === null || b.current === f.current), () => `a bird on its own during a flock behavior, at ${at(frames)}`);
        }
        expect(turns, 'no flock behavior in 150 s').toBeGreaterThan(0);
      }));
  }

  // A flock that starts on the ground at the edge of the land or on open ground stands in a row, no two on one spot.
  it('a flock starts with no two birds on the ground on the same spot', () =>
    seeded(17, () => {
      for (const cls of SPECIES.filter((c) => Flock.sizeOf(make(c)) > 1))
        for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h)))
          for (const end of [0, 0.5, 1]) {
            const lead = make(cls, scene);
            if (lead.ecology.gait === 'none') continue;
            const { land } = lead.world.habitat;
            lead.pos = { x: land[0] + (land[1] - land[0]) * end, y: 0 };
            lead.airborne = false;
            const f = new Flock(lead);
            f.grow();
            const x = f.birds.filter((b) => !b.airborne && Math.abs(b.pos.y) < 0.05).map((b) => b.pos.x).sort((a, b) => a - b);
            const least = Math.min(...x.slice(1).map((v, i) => v - x[i]));
            expect(least, `${cls.taxon.common} (${scene}) from ${end}: closest two`).toBeGreaterThan(f.gap * 0.45);
          }
    }));

  // A crowded flock overlaps, but birds on the ground seldom stand on exactly the same spot, where two read as one:
  // birds heading past the edge of the flock's room, or to the water's edge, used to stop on one spot.
  for (const cls of SPECIES.filter((c) => ['Western Sandpiper', 'Dark-eyed Junco'].includes(c.taxon.common) && Flock.sizeOf(make(c)) > 1)) {
    it(`${cls.taxon.common}: birds on the ground are seldom right on top of each other`, () =>
      seeded(17, () => {
        const f = new Flock(make(cls));
        f.grow();
        for (const b of f.birds) b.auto = true;
        let [stacked, seen] = [0, 0];
        const when: string[] = [];
        for (let i = 0; i < 30 * 60; i++) {
          f.update(1 / 30);
          if (i % 30) continue;
          // One in another row (its depth) stands behind it or in front, not on its spot.
          const spots = f.birds.filter((b) => b.onGround).map((b) => [b.pos.x, b.depth]);
          const before = stacked;
          for (const [a, [x, d]] of spots.entries()) {
            seen++;
            if (spots.some(([y, e], k) => k !== a && Math.hypot(y - x, e - d) < 0.2)) stacked++;
          }
          if (stacked > before) when.push(at(i));
        }
        expect(stacked / Math.max(1, seen), `share of the time a bird stands on a flockmate's spot${moments(when)}`).toBeLessThan(0.2);
      }));
  }

  // A flock that lines up in a row (roosting shorebirds, a raft, coots bunched against an eagle) keeps every bird at
  // least MIN_GAP body lengths from the next once they have stopped: closer, two read as one. Dunlins at the end of a
  // roost used to stand on one spot, walked back into the flock's room onto a neighbour's place.
  for (const [name, key] of [['Black Oystercatcher', 'roostTogether'], ['Dunlin', 'roostTogether'], ['Western Sandpiper', 'roostTogether'], ['Pigeon Guillemot', 'raftTogether'], ['American Coot', 'bunchUp']] as const) {
    const cls = SPECIES.find((c) => c.taxon.common === name)!;
    it(`${name}: ${key} keeps every bird MIN_GAP from the next`, () => {
      for (const seed of [1, 2, 3])
        seeded(seed, () => {
          const f = new Flock(make(cls));
          f.grow();
          for (let i = 0; i < 60; i++) f.update(1 / 30);
          f.perform(key);
          let last = new Map<Bird, number>();
          for (let i = 0; i < 40 * 30 && f.current === key; i++) {
            f.update(1 / 30);
            // From 6 s, when every bird has had time to take its place (before, they stand where they were).
            if (i % 10 || i < 6 * 30) continue;
            // Stopped, at the surface or on the ground: not swimming or walking to its place, not diving.
            const still = f.birds.filter((b) => !b.airborne && b.pos.y > -0.5 && Math.abs(b.pos.x - (last.get(b) ?? Infinity)) < 0.02);
            last = new Map(f.birds.map((b) => [b, b.pos.x]));
            for (const b of still) {
              const near = still.find((o) => o !== b && Math.hypot(o.pos.x - b.pos.x, o.pos.y - b.pos.y) < (MIN_GAP - 0.01) * b.size);
              expect(near, `a bird within MIN_GAP of another, at ${b.pos.x.toFixed(1)} and ${near?.pos.x.toFixed(1)}, ${at(i)}`).toBeUndefined();
            }
          }
        });
    });
  }

  // A drake that swims up to a hen among the others stopped on another bird's spot when none near her was clear: 21% of the displays (median of 30 seeds), against 5 to 7% now that he takes a lane behind (at most 16% on any of 100).
  for (const [name, key] of [['Common Goldeneye', 'headThrow'], ['Ruddy Duck', 'bubbleDisplay']] as const)
    it(`${name}: in a flock a drake displays where he can be seen as one bird`, () => {
      let crowded = 0, shows = 0;
      for (let seed = 1; seed <= 12; seed++)
        seeded(seed, () => {
          const f = new Flock(make(SPECIES.find((c) => c.taxon.common === name)!));
          f.grow();
          const on = new Map<Bird, { near: number; all: number }>();
          for (let i = 0; i < 30 * 90; i++) {
            if (i % 90 === 0) f.birds.find((b) => b.current === null && b.variant === 'adult')?.perform(key);
            f.update(1 / 30);
            for (const b of f.birds) {
              const run = on.get(b);
              if (b.current !== key) {
                if (run) shows++;
                if (run && run.near > run.all / 2) crowded++;
                on.delete(b);
              } else if (b.variant === 'adult' && b.afloat) {
                const near = f.birds.some((o) => o !== b && o.afloat && Math.hypot(o.pos.x - b.pos.x, o.depth - b.depth) < (MIN_GAP - 0.01) * b.size);
                on.set(b, { near: (run?.near ?? 0) + +near, all: (run?.all ?? 0) + 1 });
              }
            }
          }
        });
      expect(shows, 'displays seen').toBeGreaterThan(40);
      expect(crowded / shows, 'share of displays on top of another bird for over half their time').toBeLessThan(0.17);
    });

  // Coming up wherever the dive ended, these came up on another bird in 84%, 81% and 72% of their dives (median of 20 runs
  // of this test); in clear water where there is any, in 26%, 28% and 10% (at most 36% in any of 100 runs).
  for (const name of ['American Coot', 'Hooded Merganser', 'Western Grebe'])
    it(`${name}: in a flock it comes up from a dive clear of the others where there is room`, () => {
      let ups = 0, near = 0;
      for (let seed = 1; seed <= 3; seed++)
        seeded(seed, () => {
          const f = new Flock(make(SPECIES.find((c) => c.taxon.common === name)!));
          f.grow();
          const under = new Set<Bird>();
          for (let i = 0; i < 30 * 90; i++) {
            if (i % 90 === 0) f.birds.find((b) => b.current === null)?.perform('forage');
            f.update(1 / 30);
            for (const b of f.birds) {
              if (b.submerged) under.add(b);
              else if (under.delete(b) && b.afloat && b.current === 'forage') {
                ups++;
                near += +f.birds.some((o) => o !== b && o.afloat && Math.hypot(o.pos.x - b.pos.x, o.depth - b.depth) < (MIN_GAP - 0.01) * b.size);
              }
            }
          }
        });
      expect(ups, 'dives seen').toBeGreaterThan(100);
      expect(near / ups, 'share of dives that end on another bird').toBeLessThan(0.45);
    });

  // Sending swimmers of a flock down on the water, off a crowded strip of shore, must not take a cormorant off its perch.
  it('a cormorant of a flock out on the water still flies up to the perch it has found', () =>
    seeded(1, () => {
      const f = new Flock(make(SPECIES.find((c) => c.taxon.common === 'Pelagic Cormorant')!));
      f.grow();
      const post = HABITATS.beach.perches.filter((p) => p.kind === 'post').pop()!;
      f.area = { ...f.area!, x: [62, 96], y: [0, 17] };
      const bird = f.lead as Bird & { findPerch: () => unknown };
      bird.findPerch = () => ({ x: post.x, y: post.y });
      bird.pos = { x: 70, y: 0 };
      bird.perform('fly');
      for (let i = 0; i < 30 * 30 && bird.current === 'fly'; i++) f.update(1 / 30);
      expect([Math.round(bird.pos.x), Math.round(bird.pos.y)]).toEqual([post.x, post.y]);
    }));

  // Picking the flight again while the flock is up left it without a landing plan, and every bird came down on one spot.
  for (const name of ['Canada Goose', 'Snow Goose', 'Brant', 'Trumpeter Swan']) {
    const cls = SPECIES.find((c) => c.taxon.common === name)!;
    it(`${name}: a flock sent off again in the air lands with every bird MIN_GAP from the next`, () => {
      for (const seed of [1, 2, 3])
        seeded(seed, () => {
          const f = new Flock(make(cls, 'beach'));
          f.grow();
          f.perform('flyInFormation');
          for (let i = 0; i < 12 * 30 || (!f.lead.airborne && i < 30 * 30); i++) f.update(1 / 30);
          expect(f.lead.airborne, 'up when it is sent off again').toBe(true);
          f.perform('flyInFormation');
          for (let i = 0; i < 60 * 30 && f.birds.some((b) => b.current === 'flyInFormation'); i++) f.update(1 / 30);
          const xs = f.birds.map((b) => b.pos.x).sort((a, b) => a - b);
          const least = Math.min(...xs.slice(1).map((x, i) => x - xs[i])) / f.lead.size;
          expect(least, 'closest two, body lengths').toBeGreaterThan(MIN_GAP - 0.01);
        });
    });
  }

  // A flock with fewer perches in its room than birds shares them, side by side, so every bird feeds: kinglets used
  // to get one twig each and most gave up at once. Sharing must not draw one hovering kinglet on top of another.
  it('Golden-crowned Kinglet: the whole flock feeds together, never one on top of another', () =>
    seeded(23, () => {
      let [fed, birds, close, seen] = [0, 0, 0, 0];
      for (let run = 0; run < 6; run++) {
        const f = new Flock(make(GoldenCrownedKinglet));
        f.grow();
        for (let i = 0; i < 60; i++) f.update(1 / 30);
        f.perform('feedTogether');
        const busy = new Map(f.birds.map((b) => [b, 0]));
        for (let i = 0; i < 40 * 30 && f.current === 'feedTogether'; i++) {
          f.update(1 / 30);
          const on = f.birds.filter((b) => b.current === 'feedTogether');
          for (const b of on) {
            busy.set(b, busy.get(b)! + 1 / 30);
            seen++;
            if (on.some((o) => o !== b && Math.hypot(o.pos.x - b.pos.x, o.pos.y - b.pos.y) < 0.3 * b.size)) close++;
          }
        }
        const longest = Math.max(...busy.values());
        fed += [...busy.values()].filter((s) => s >= longest / 2).length;
        birds += f.birds.length;
      }
      expect(fed / birds, 'share of the flock feeding for at least half as long as the busiest bird').toBeGreaterThan(0.75);
      expect(close / Math.max(1, seen), 'share of the time a feeding kinglet is on top of another').toBeLessThan(0.1);
    }));

  // Rows used to spread flat to both sides of one perch, off the ends of it into thin air, or down onto the ground.
  for (const cls of SPECIES.filter((c) => Flock.sizeOf(make(c)) > 1)) {
    for (const key of ['lineUp', 'huddle', 'dryTogether', 'sunTogether'].filter((k) => behaviorsOf(cls).some((b) => b.key === k))) {
      for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
        it(`${cls.taxon.common} (${scene}): ${key} seats every bird on something, and none on another`, () =>
          seeded(37, () => {
            const { perches, limbs, props } = HABITATS[scene];
            // Feet on a perch, along a limb, or on top of a log, a rock or a fence rail, as drawn.
            const onWood = ({ x, y }: { x: number; y: number }) =>
              perches.some((q) => Math.hypot(q.x - x, q.y - y) < 0.3) ||
              limbs.some(([x1, y1, x2, y2]) => {
                const t = ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2);
                return t > 0 && t < 1.05 && Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)) < 0.6;
              }) ||
              props.some((o) => Math.abs(x - o.x) <= o.w / 2 && Math.abs(y - o.y - (o.kind === 'rock' ? o.h * Math.sqrt(1 - ((x - o.x) / (o.w / 2)) ** 2) : o.h)) < 0.3);
            for (let run = 0; run < 4; run++) {
              const f = new Flock(make(cls, scene));
              f.grow();
              for (let i = 0; i < 90; i++) f.update(1 / 30);
              f.perform(key);
              // At 5 s, and again at 8: some take that long to cross the scene, others are done by then.
              let most = 0;
              for (const steps of [150, 90]) {
                for (let i = 0; i < steps; i++) f.update(1 / 30);
                // Up off the ground, not hopping about on it: the lowest seat, on the small rock's shoulder, is over 1.
                const up = f.birds.filter((b) => b.current === key && !b.airborne && b.pos.y > 1);
                most = Math.max(most, up.length);
                for (const b of up) {
                  expect(onWood(b.pos), `perched on thin air at ${b.pos.x.toFixed(1)}, ${b.pos.y.toFixed(1)}`).toBe(true);
                  expect(up.some((o) => o !== b && Math.hypot(o.pos.x - b.pos.x, o.pos.y - b.pos.y) < 0.15 * b.size), 'one bird on top of another').toBe(false);
                }
              }
              expect(most, 'birds perched').toBeGreaterThan(Math.min(4, f.birds.length / 2) - 1);
            }
          }));
      }
    }
  }

  // One with no seat used to stay out on the water where it was, and the camera, aimed between it and the rest, cut off half the flock.
  for (const name of ['Brandt’s Cormorant', 'Pelagic Cormorant']) {
    it(`${name}: one with no seat to dry its wings on stays by the others, and not on top of one`, () =>
      seeded(43, () => {
        for (let run = 0; run < 15; run++) {
          const f = new Flock(make(SPECIES.find((c) => c.taxon.common === name)!, 'beach'));
          f.grow();
          for (let i = 0; i < 600; i++) f.update(1 / 30);
          f.perform('dryTogether');
          for (let i = 0; i < 180; i++) f.update(1 / 30);
          const xs = f.birds.map((b) => b.pos.x);
          expect(Math.max(...xs) - Math.min(...xs), 'how far apart the flock is').toBeLessThan(FRAME.width);
          for (const b of f.birds) expect(f.birds.some((o) => o !== b && Math.hypot(o.pos.x - b.pos.x, o.pos.y - b.pos.y) < 0.1 * b.size), 'one on top of another').toBe(false);
        }
      }));
  }

  // Each bird used to look for a free perch where the flock already was, and most found none and stayed put.
  it('Bushtit (yard): the whole flock crosses the gap, one after another, to seats in another tree or shrub', () =>
    seeded(41, () => {
      for (let run = 0; run < 6; run++) {
        const f = new Flock(make(SPECIES.find((c) => c.taxon.common === 'Bushtit')!, 'yard'));
        f.grow();
        for (let i = 0; i < run * 60; i++) f.update(1 / 30);
        const from = f.center().x;
        f.perform('trickle');
        const left = new Map<unknown, number>();
        for (let i = 0; i < 600 && f.birds.some((b) => b.current === 'trickle'); i++) {
          f.update(1 / 30);
          for (const b of f.birds) if (b.airborne && !left.has(b)) left.set(b, i / 30);
        }
        expect(left.size, 'birds that flew').toBe(f.birds.length);
        expect(Math.max(...left.values()) - Math.min(...left.values()), 'seconds from the first to leave to the last').toBeGreaterThan(2);
        expect(Math.abs(f.center().x - from), 'how far the flock went').toBeGreaterThan(12);
        expect(f.birds.filter((b) => b.airborne || b.pos.y > 1).length / f.birds.length, 'share in the tree or shrub').toBeGreaterThan(0.8);
      }
    }));

  // Waxwings stripping a tree together each eat berries of their own, from a twig no flockmate is on, and bring in no
  // extra bird (a lone waxwing's berry pass does); bushtits huddled in rows keep a little apart.
  for (const [name, key] of [['Bushtit', 'huddle'], ['Cedar Waxwing', 'feedTogether']] as const) {
    const cls = SPECIES.find((c) => c.taxon.common === name)!;
    it(`${name}: ${key} with the flock keeps every bird off the others, with no extra birds`, () =>
      seeded(29, () => {
        let [close, seen] = [0, 0];
        for (let run = 0; run < 4; run++) {
          const f = new Flock(make(cls));
          f.grow();
          for (let i = 0; i < 60; i++) f.update(1 / 30);
          f.perform(key);
          for (let i = 0; i < 40 * 30 && f.current === key; i++) {
            f.update(1 / 30);
            expect(f.birds.flatMap((b) => b.party), 'birds brought in from outside the flock').toEqual([]);
            const still = f.birds.filter((b) => b.current === key && !b.airborne && b.pos.y > 0.05);
            for (const b of still) {
              seen++;
              if (still.some((o) => o !== b && Math.hypot(o.pos.x - b.pos.x, o.pos.y - b.pos.y) < 0.2 * b.size)) close++;
            }
          }
        }
        expect(close / Math.max(1, seen), 'share of the time a perched bird is on top of another').toBeLessThan(0.1);
      }));
  }

  // Waiting their turn to set off, birds already in the air used to hang there, and a flock with no perches went nowhere.
  it("Vaux's Swift: the flock flies off together across the scene, no bird stopping in midair", () =>
    seeded(31, () => {
      const cls = SPECIES.find((c) => c.taxon.common === "Vaux's Swift")!;
      let moved = 0;
      for (let run = 0; run < 6; run++) {
        const f = new Flock(make(cls));
        f.update(1 / 30);
        f.grow();
        // Half the runs straight after the flock appears, as a click on the behavior does it.
        for (let i = 0; run % 2 && i < 90; i++) f.update(1 / 30);
        expect(f.birds.filter((b) => !b.airborne || b.pos.y < 3).length, 'swifts on the ground').toBe(0);
        const from = f.center().x;
        f.perform('flyTogether');
        const still = new Map(f.birds.map((b) => [b, 0]));
        for (let i = 0; i < 30 * 20 && f.birds.some((b) => b.current === 'flyTogether'); i++) {
          const was = f.birds.map((b) => ({ ...b.pos }));
          f.update(1 / 30);
          for (const [k, b] of f.birds.entries()) {
            still.set(b, Math.hypot(b.pos.x - was[k].x, b.pos.y - was[k].y) < 0.02 ? still.get(b)! + 1 : 0);
            expect(still.get(b)!, `frames bird ${k} hangs still in the air`).toBeLessThan(6);
          }
        }
        moved += Math.abs(f.center().x - from) / 6;
      }
      expect(moved, 'how far the flock gets').toBeGreaterThan(15);
    }));

  // The camera holds one zoom on a flock (FLOCK_ZOOM) and pans slowly after it (FLOCK_PAN), so the flock has to stay
  // in that frame. A bird or two may be out of it (one swinging wide as it turns, a straggler, the flock strung out
  // as it moves off), but more than that only for moments, under a tenth of the time.
  for (const cls of SPECIES.filter((c) => Flock.sizeOf(make(c)) > 1)) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
      it(`${cls.taxon.common} (${scene}): the flock stays in the camera's frame`, () =>
        seeded(13, () => {
          const f = new Flock(make(cls, scene));
          f.grow();
          const n = f.birds.length;
          expect((n - 1) * f.gap + 2 * (Flock.pad(f.lead.size).x + Flock.turn(f.lead.size)), 'more birds than fit side by side').toBeLessThanOrEqual(FRAME.width + 1e-9);
          // A behavior that never ends holds up the flock's turns.
          const began = new Map<unknown, { key: string | null; at: number }>();
          let over = 0;
          const frames = 30 * 120;
          const few = Math.max(2, Math.floor(n * 0.15));
          const cam = { ...frameFlock(f) };
          const flips = flipCounter(30);
          const watches = f.birds.map((b) => new MotionWatch(b));
          // A wobble now and then (one bird, one moment in the two minutes) is fine; a behavior that wobbles every
          // time it runs shows up two or more times.
          const wobbling = new Set<unknown>();
          const wobbles: string[] = [];
          // The start of each stretch with too many birds out of the frame.
          const outs: string[] = [];
          let wasOut = false;
          for (let i = 0; i < frames; i++) {
            f.update(1 / 30);
            for (const w of watches) w.step(1 / 30);
            for (const [k, b] of f.birds.entries()) {
              // A place that is not a number is nowhere: the bird is gone from the scene for good.
              holds(Number.isFinite(b.pos.x + b.pos.y), () => `bird ${k} is nowhere, in ${b.current} at ${at(i)}`);
              const now = flips(b, i) >= 3;
              if (now && !wobbling.has(b)) wobbles.push(`${b.current}, bird ${k} at ${at(i)}`);
              if (now) wobbling.add(b);
              else wobbling.delete(b);
            }
            for (const b of f.birds) {
              if (b.current !== null && b.current === began.get(b)?.key) holds(i - began.get(b)!.at < 30 * 45, () => `${b.current} never ends: bird ${f.birds.indexOf(b)} began it at ${at(began.get(b)!.at)}`);
              else began.set(b, { key: b.current, at: i });
            }
            // The camera as Stage moves it: after the flock's aim, never past the edge of the stage.
            const aim = frameFlock(f);
            const follow = Math.min(1, FLOCK_PAN / 30);
            cam.x = Math.max(FRAME.width / 2, Math.min(STAGE.width - FRAME.width / 2, cam.x + (aim.x - cam.x) * follow));
            cam.y = Math.max(STAGE.bottom + FRAME.height / 2, Math.min(STAGE.top - FRAME.height / 2, cam.y + (aim.y - cam.y) * follow));
            // Out: its middle is off the screen. A bird partly cut off at the edge still shows.
            // One gone out for fish by itself (Bird.roaming) is out of it on purpose; the camera stays with the rest.
            const out = f.birds.filter((b) => !b.roaming && (Math.abs(b.pos.x - cam.x) > FRAME.width / 2 || Math.abs(b.pos.y + b.size * 0.35 - cam.y) > FRAME.height / 2));
            // A behavior that leaves the scene (Flock.away) takes the birds off screen on purpose.
            const isOut = out.length > few && !f.away;
            if (isOut) over++;
            if (isOut && !wasOut) outs.push(at(i));
            wasOut = isOut;
          }
          expect(over / frames, `share of the time more than ${few} birds are out of the camera's frame${moments(outs)}`).toBeLessThan(0.1);
          expect(wobbles.length, `facing flips back and forth in the air, times${moments(wobbles)}`).toBeLessThan(2);
          expect(oddMoves(watches, f.lead), 'moves as no bird does').toEqual([]);
        }));
    }
  }

  it('draws juveniles smaller and the larger sex larger, but one bird at the species size', () => {
    const cls = SPECIES.find((s) => s.taxon.common === 'Mallard')!;
    const base = make(cls).size;
    const f = new Flock(make(cls));
    f.grow();
    for (const b of f.birds) expect(b.size, b.variant).toBeCloseTo(base * Flock.scaleOf(b));
    const young = make(cls);
    Object.assign(young, { variant: 'juvenile' });
    expect(Flock.scaleOf(young)).toBe(JUVENILE_SCALE);
    const hen = make(cls);
    Object.assign(hen, { variant: 'female', look: { ...hen.look, femaleSize: 0.9 } });
    expect(Flock.scaleOf(hen)).toBe(0.9);
    expect(f.solo().size).toBeCloseTo(base);
  });
});

describe('shrub seats', () => {
  // A shrub seats a flock over the tops of its clumps first and then in among its leaves, at the spacing of every bird
  // that perches in one: each seat in the drawn leaves, a body's room off the ground, and none on top of another.
  for (const [id, h] of Object.entries(HABITATS)) {
    for (const q of h.perches.filter((p) => p.kind === 'shrub')) {
      it(`${id}: the shrub at x=${q.x} seats birds over and in among its leaves`, () => {
        const world = new World(h);
        const clumps = h.foliage.filter((c) => c.y < c.r + 1 && Math.abs(c.x - q.x) < 10);
        const top = (x: number) => Math.max(0, ...clumps.filter((c) => Math.abs(x - c.x) < c.r).map((c) => c.y + Math.sqrt(c.r ** 2 - (x - c.x) ** 2)));
        const sizes = new Set(SPECIES.map((c) => make(c, id as HabitatId)).filter((b) => b.ecology.perches.includes('shrub')).map((b) => b.size));
        for (const size of sizes) {
          const gap = size * 0.6;
          const seats = world.seatsOn(q, gap, true);
          const inside = seats.map((s, i) => [s, i] as const).filter(([s, i]) => i > 0 && s.y < top(s.x) - 1e-6);
          // A bird on its own, or sharing a perch with flockmates, keeps to the tops.
          expect(world.seatsOn(q, gap), 'seats inside for a bird the flock is not seating').toEqual(seats.slice(0, seats.length - inside.length));
          expect(inside.length, `room in among the leaves at a gap of ${gap.toFixed(2)}`).toBeGreaterThan(0);
          // The tops come first, as they did before the shrub had room inside: a bird that found a seat then finds the same one.
          expect(inside[0][1], 'a seat inside before one over the top').toBe(seats.length - inside.length);
          for (const [s] of inside) {
            expect(clumps.some((c) => Math.hypot(s.x - c.x, s.y - c.y) <= c.r), `(${s.x.toFixed(1)}, ${s.y.toFixed(1)}) is out of the leaves`).toBe(true);
            expect(s.y, 'off the ground').toBeGreaterThanOrEqual(1.5);
            expect(top(s.x) - s.y, 'under the top by a body').toBeGreaterThanOrEqual(gap - 1e-6);
          }
          for (const [i, a] of seats.entries()) for (const b of seats.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), 'two seats on one spot').toBeGreaterThan(gap * 0.95);
        }
      });
    }
  }
});

describe('scene requirements', () => {
  // A behavior that gives up on its first frame in a scene is missing something there; it must say what, so the UI can disable it.
  for (const cls of SPECIES) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
      it(`${cls.taxon.common} (${scene}) declares what it needs`, () => {
        for (const { key } of behaviorsOf(cls)) {
          const bird = make(cls, scene);
          if (bird.missing(key)) continue;
          bird.update(1 / 60);
          bird.perform(key);
          bird.update(1 / 60);
          bird.update(1 / 60);
          expect(bird.current, `${key} ends at once`).toBe(key);
        }
      });
    }
  }
});

describe('natural food only', () => {
  // The app shows birds eating what they eat in nature and never portrays or promotes feeders.
  // "Canopy feeders" and the like describe how a bird feeds, not where people put food out.
  const FEEDING_STATION = /(?<!\b(?:canopy|surface|bottom|ground|filter|aerial) )\bfeeders?\b|\bsuet\b|\bbird ?seed\b|\bfeeding stations?\b/i;
  it('never mentions feeders, suet or birdseed', () => {
    const texts = SPECIES.flatMap((s) =>
      lineage(s).flatMap((c) => [c.taxon.note, ...behaviorsOf(c).map((b) => b.spec.cue), ...Object.values(resolveTraits<Ecology>(c, 'ecology')).filter((v) => typeof v === 'string')]),
    );
    expect([...new Set(texts)].filter((t) => FEEDING_STATION.test(t))).toEqual([]);
  });
});

describe('food in the scene', () => {
  // Every feeding behavior names what it eats, and every scene the bird visits has it.
  for (const cls of SPECIES) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
      it(`${cls.taxon.common} (${scene}) finds its food`, () => {
        const bird = make(cls, scene);
        for (const b of behaviorsOf(cls).filter((b) => b.spec.feeding && !bird.missing(b.key))) {
          const kinds = foodsIn(b.spec, scene);
          expect(kinds.length, `${b.key} names no food`).toBeGreaterThan(0);
          for (const kind of kinds) expect(bird.world.site(kind), `${b.key}: no ${kind} in the ${scene}`).not.toBeNull();
        }
      });
    }
  }

  it('shows only the fixed extras when no bird eats anything else', () => {
    for (const id of Object.keys(HABITATS) as HabitatId[]) {
      const world = new World(HABITATS[id]);
      expect(world.food.map((f) => f.kind)).toEqual(EXTRAS[id]);
      for (const kind of EXTRAS[id]) expect(FOOD_SITES[id][kind]).toBeDefined();
    }
  });

  it('peeks within 10 seconds, then every 10 to 15 seconds, taking turns', () => {
    for (let run = 0; run < 20; run++) {
      const world = new World(HABITATS.yard);
      world.stock(['worms', 'voles']);
      const starts: number[] = [];
      const kinds = new Set<string>();
      for (let t = 0; t < 600; t += 0.1) {
        const before = world.peek;
        world.step(0.1);
        if (world.peek && world.peek !== before) starts.push(t), kinds.add(world.peek.kind);
      }
      expect(starts[0]).toBeLessThan(10);
      for (let i = 1; i < starts.length; i++) {
        expect(starts[i] - starts[i - 1]).toBeGreaterThanOrEqual(9.9);
        expect(starts[i] - starts[i - 1]).toBeLessThanOrEqual(15.1);
      }
      expect([...kinds].sort()).toEqual(['voles', 'worms']);
    }
  });

  it('draws a peek for each small animal that keeps out of sight, and for nothing else', () => {
    const hidden = (Object.keys(FOODS) as FoodKind[]).filter((k) => FOODS[k].hidden).sort();
    expect(Object.keys(PEEKS).sort()).toEqual([...new Set(hidden.map(lookOf))].sort());
  });

  it('draws the animal a bird hunts for every food that is not already in view', () => {
    const hidden = (Object.keys(FOODS) as FoodKind[]).filter((k) => FOODS[k].hidden);
    // And what is picked out of a flock or a swarm on the wing.
    const onWing = (Object.keys(FOODS) as FoodKind[]).filter((k) => FOODS[k].onWing);
    expect(Object.keys(PREY).sort()).toEqual([...new Set([...hidden, ...onWing, 'flock' as const].map(lookOf))].sort());
  });

  // A bird feeds alone unless the behavior cannot happen without another bird: a waxwing hands its berry to a
  // neighbor, a robber chases the bird carrying the fish. Flock feeders feed alone until the scene has a flock setting.
  // The sapsucker guards its wells: another bird comes in and is chased off (research/birds/picidae.md, AAB life history).
  // A coot comes up with weed and a neighbour chases it, trying to snatch it (research/birds/rallidae.md, TR13).
  // A Merlin runs a small bird down in a chase, following every turn it makes (research/birds/falconidae.md, SOD, RSPB).
  // A Cooper's Hawk bursts in on a robin-sized bird, a Sharp-shinned on a sparrow; most get away (research/birds/accipitridae.md, BW-C, AAB-C, TOL).
  // A Peregrine stoops at a flock on the wing, misses, and climbs to try again (falconidae.md, DEK, BUCH).
  // A Pygmy-Owl shoots after a songbird that starts up in front of it (research/birds/strigidae.md).
  const NEEDS_OTHERS = new Set(['Peregrine Falcon:forage', 'Cooper’s Hawk:forage', 'Sharp-shinned Hawk:forage', 'Merlin:forage', 'Merlin:lowChase', 'Northern Pygmy-Owl:forage', 'Cedar Waxwing:forage', 'American Coot:forage', 'Parasitic Jaeger:forage', 'Heermann’s Gull:pirate', 'Red-breasted Sapsucker:forage', 'House Sparrow:forage', 'Townsend’s Solitaire:forage']);

  // Bald Eagles carry the first fish up to a high perch to eat, then come back for another (Haliaeetus.snatchFish).
  // A Northern Shrike wedges each vole in a fork before the next hunt (Laniidae.perchHunt; research/birds/laniidae.md).
  const EATS_ON_PERCH = new Set(['Bald Eagle:forage', 'Northern Shrike:forage']);

  // Every feeding behavior ends with the bird eating: it takes its food at least once, always where that food is,
  // and holds the catch in its bill or feet unless there is nothing to show (nectar, sap, plankton, carrion).
  // A behavior that lists more than one food may take any of them, each where that food is. Returns the foods taken.
  const takesWhereItIs = (cls: (typeof SPECIES)[number], scene: HabitatId, b: { key: string; spec: BehaviorSpec }): Set<FoodKind> => {
      const kinds = foodsIn(b.spec, scene);
      const taken = new Set<FoodKind>();
      for (let run = 0; run < 3; run++) {
        const bird = make(cls, scene);
        if (bird.missing(b.key)) return new Set();
        const sites = kinds.map((k) => bird.world.site(k)!);
        const siteOf = (k: FoodKind) => sites[kinds.indexOf(k)];
        const at: { x: number; y: number; k: FoodKind }[] = [];
        const eat = bird.world.eat.bind(bird.world);
        // Where the bill (or the feet, for a catch in the talons) was each frame.
        const track: number[] = [];
        const takes: number[] = [];
        bird.world.eat = (k, where, by) => {
          // Another bird of the story catches its own (the pelican a gull then robs).
          if (by && by !== bird) return eat(k, where, by);
          const bill = bird.billTip(), talons = bird.footTip();
          // Taken at the bill or the feet, not somewhere the bird isn't.
          const gap = Math.min(Math.hypot(where.x - bill.x, where.y - bill.y), Math.hypot(where.x - bird.pos.x, where.y - bird.pos.y), Math.hypot(where.x - talons.x, where.y - talons.y));
          expect(gap, `takes it ${gap.toFixed(1)} away from its bill and feet`).toBeLessThan(2.5);
          expect(kinds, `takes ${k}, which ${b.key} does not list`).toContain(k);
          const site = siteOf(k);
          takes.push(track.length);
          at.push({ ...where, k });
          taken.add(k);
          // Food on top of something (ants along the drift log): it stands up there to eat, not on the ground below.
          if (site.stand) expect(Math.abs(bird.pos.y - site.y), `feeds from the ground below the ${k} on the log`).toBeLessThan(0.3);
          // An animal that keeps out of sight is seen before it is taken: drawn where the bird takes it.
          if (FOODS[k].hidden) {
            const prey = bird.world.prey;
            expect(prey, `takes a ${k} that was never drawn`).not.toBeNull();
            if (prey) expect(Math.hypot(prey.x - where.x, prey.y - where.y), `takes a ${k} away from where it was drawn`).toBeLessThan(4);
          }
          const patch = bird.world.food.find((f) => f.kind === k)!;
          const left = patch.units.filter((u) => !u.gone).length;
          eat(k, where, by);
          // A berry, a seed, a mussel: the piece it took is gone from the scene.
          if (left) expect(patch.units.filter((u) => !u.gone).length, `takes no ${k} from where it pecks`).toBe(left - 1);
        };
        let held = false;
        bird.update(1 / 60);
        bird.perform(b.key);
        let under = false;
        let others = 0;
        for (let frames = 0; bird.current !== null && frames < 60 * 90; frames++) {
          bird.world.step(1 / 60);
          bird.update(1 / 60);
          others = Math.max(others, bird.party.length);
          // A shrike's vole is only a bundle from the moment it is caught (Laniidae.hold).
          held ||= kinds.some((k) => bird.pose.carry === FOODS[k].item || (k === 'voles' && bird.pose.carry === 'prey') || (k === 'baitfish' && bird.pose.carry === 'fishes'));
          track.push(bird.billTip().x);
          // A diver swallows each catch before it goes under for the next.
          if (bird.submerged && !under) expect(bird.pose.carry, 'dives again still holding its last catch').toBeNull();
          under = bird.submerged;
        }
        expect(at.length, 'never takes any').toBeGreaterThan(0);
        const needs = NEEDS_OTHERS.has(`${cls.taxon.common}:${b.key}`);
        expect(others > 0, needs ? 'never shows the other bird it needs' : 'brings in other birds it could feed without').toBe(needs);
        expect(bird.party, 'other birds stay after the behavior').toEqual([]);
        // From the first bite to the last it stays at the food (at its foods, when it moves from one to another).
        // Insects caught in the air are taken on sallies from a perch, so a flycatcher goes back to its perch between catches.
        // One that carries its catch up to a perch to eat goes back out for the next.
        const margin = kinds.includes('swarm') || kinds.includes('wideSwarm') || EATS_ON_PERCH.has(`${cls.taxon.common}:${b.key}`) ? Infinity : Math.max(8, bird.size);
        const [lo, hi] = [Math.min(...sites.map((s) => s.x[0])), Math.max(...sites.map((s) => s.x[1]))];
        for (const x of track.slice(takes[0], takes[takes.length - 1]))
          expect(x, `wanders to x=${x.toFixed(1)} between bites, away from the ${kinds.join(' and ')}`).toBeGreaterThanOrEqual(lo - margin);
        for (const x of track.slice(takes[0], takes[takes.length - 1]))
          expect(x, `wanders to x=${x.toFixed(1)} between bites, away from the ${kinds.join(' and ')}`).toBeLessThanOrEqual(hi + margin);
        for (const p of at) expect(p.x, `takes it at x=${p.x.toFixed(1)}, away from the ${p.k}`).toBeGreaterThanOrEqual(siteOf(p.k).x[0] - 3);
        for (const p of at) expect(p.x, `takes it at x=${p.x.toFixed(1)}, away from the ${p.k}`).toBeLessThanOrEqual(siteOf(p.k).x[1] + 3);
        // A list is any one of its foods a run (owner, 2026-12-13): it takes one of them, whichever it is at.
        expect(at.length, 'takes any of the foods it lists').toBeGreaterThan(0);
        if (kinds.some((k) => FOODS[k].item)) expect(held, `never holds a ${kinds.map((k) => FOODS[k].item).filter(Boolean).join(' or ')}`).toBe(true);
      }
      return taken;
  };
  for (const cls of SPECIES) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
      for (const b of behaviorsOf(cls).filter((b) => b.spec.feeding)) {
        it(`${cls.taxon.common} (${scene}): ${b.key} takes its food where it is`, () => {
          takesWhereItIs(cls, scene, b);
        });
      }
    }
  }

  // A test bird that lists two foods and goes to each in turn: berries in the yard shrub, then acorns in the oak (Bird.feedOn).
  class TwoFoods extends BandTailedPigeon {
    static override behaviors = { canopyFeed: { label: 'Berries, then acorns', cue: 'Test only.', feeding: true, eats: ['berries', 'acorns'] as FoodKind[] } };
    override *canopyFeed(): Script {
      this.feedOn('berries');
      yield* super.canopyFeed();
      this.feedOn('acorns');
      yield* super.canopyFeed();
    }
  }
  it('a behavior that lists two foods feeds on each, where each is', () => {
    const b = behaviorsOf(TwoFoods).find((x) => x.key === 'canopyFeed')!;
    expect(make(TwoFoods, 'yard').diet()).toEqual(expect.arrayContaining(['berries', 'acorns']));
    expect([...takesWhereItIs(TwoFoods, 'yard', b)].sort()).toEqual(['acorns', 'berries']);
    const bird = make(TwoFoods, 'yard');
    bird.perform('canopyFeed');
    expect(() => (bird as unknown as { feedOn(k: FoodKind): void }).feedOn('worms')).toThrow(/does not eat worms/);
  });

  // A flight that ends mid-roll (Bird.rollOver), then turns back to face its food, ends facing its food. It used to
  // finish the roll the other way, and a kinglet hovering backwards eased its bill to the leaf off the stage.
  class TurnBack extends GoldenCrownedKinglet {
    static override behaviors: BehaviorTable<TurnBack> = { turnBack: { label: 'Turn back', cue: 'Test only.' } };
    *turnBack(): Script {
      yield* this.flyTo({ x: 60, y: 15 }, { land: false });
      yield* this.flyTo({ x: 58, y: 15 }, { land: false });
      this.pose.facing = 1;
      yield* this.hoverFor(1);
    }
  }
  it('a bird that turns back mid-roll ends facing the way it turned', () => {
    const bird = make(TurnBack, 'yard');
    bird.pos = { x: 40, y: 15 };
    bird.update(1 / 60);
    bird.perform('turnBack');
    let rolled = false;
    while (bird.current !== null) {
      bird.update(1 / 60);
      rolled ||= bird.pose.roll > 0.5;
    }
    expect(rolled).toBe(true);
    expect(bird.pose.facing).toBe(1);
  });

  // A list is any of them: each run goes to the food where the bird is (owner, 2026-12-13: a pigeon flock in the oak
  // eats acorns, one by the shrub berries), and a flock takes the behavior wherever any of its foods is in its room.
  class EitherFood extends BandTailedPigeon {
    static override behaviors = { canopyFeed: { label: 'Berries or acorns', cue: 'Test only.', feeding: true, eats: ['berries', 'acorns'] as FoodKind[] } };
  }
  it('a behavior that lists two foods goes to the one where the bird is', () => {
    for (const kind of ['berries', 'acorns'] as const) {
      const bird = make(EitherFood, 'yard');
      const site = bird.world.site(kind)!;
      bird.pos = { x: (site.x[0] + site.x[1]) / 2, y: site.y };
      bird.perform('canopyFeed');
      expect((bird as unknown as { meal: { kind: FoodKind } }).meal.kind, `alone, at the ${kind}`).toBe(kind);
      const f = new Flock(make(EitherFood, 'yard'));
      f.grow();
      f.area = (f as unknown as { anchor(c: { x: number; y: number }, n: number, food: boolean): typeof f.area }).anchor({ x: (site.x[0] + site.x[1]) / 2, y: site.y }, 0, true);
      for (const b of f.birds) b.pos = { x: (site.x[0] + site.x[1]) / 2, y: site.y };
      expect(f.lead.siteOutOfBox('canopyFeed'), `a flock at the ${kind}`).toBeNull();
      f.perform('canopyFeed');
      expect(f.birds.every((b) => (b as unknown as { meal: { kind: FoodKind } }).meal.kind === kind), `a flock at the ${kind} goes to it`).toBe(true);
    }
  });

  // Someone watching should be able to tell what the bird is after from the label or the description.
  const WORDS: Record<FoodKind, RegExp> = {
    berries: /berr|fruit/i,
    acorns: /acorn/i,
    cones: /cone|seed/i,
    seedHeads: /seed/i,
    fallenSeed: /seed/i,
    lawnSeed: /seed/i,
    nectar: /nectar|flower/i,
    sap: /sap/i,
    grass: /grass|graz|green shoots/i,
    eelgrass: /eelgrass|weed|green|roots/i,
    worms: /worm/i,
    lawnWorms: /worm/i,
    ants: /\bants?\b/i,
    grassBugs: /grasshopper|insect|bug|beetle|cricket/i,
    fieldBugs: /insect/i,
    litterBugs: /insect|bug|beetle|grub|spider|millipede/i,
    barkBugs: /insect|bug|beetle|grub|larva|ants?\b|spider/i,
    galls: /gall|larva/i,
    leafBugs: /insect|caterpillar|bug|spider|aphid/i,
    treeBugs: /insect|caterpillar|bug|spider/i,
    stemBugs: /insect|caterpillar|bug|spider|aphid/i,
    skySwarm: /insect|moth|beetle/i,
    lawnSwarm: /insect|fly|flies/i,
    wideSwarm: /insect|fly|flies/i,
    shadeSwarm: /insect|gnat|midge|fl(y|ies)/i,
    swarm: /insect|gnat|midge|fl(y|ies)|moth|bug/i,
    sandCritters: /crab|amphipod|worm|crustacean|invertebrate|sand flea|hopper/i,
    clams: /clam|shell/i,
    mussels: /mussel|shell|limpet|barnacle|snail/i,
    shellfish: /mussel|shell|clam|crab/i,
    reef: /mussel.*snail.*crab/i,
    shoreMud: /mud.*seed/i,
    mud: /mud.*larva.*seed/i,
    wrack: /fl(y|ies)|hopper|insect|sand flea/i,
    plankton: /plankton|krill|copepod|tiny|invertebrate/i,
    minnows: /fish|minnow/i,
    baitfish: /fish|herring|sand lance/i,
    voles: /vole|rodent|mouse|mice/i,
    openVoles: /vole|rodent|mouse|mice/i,
    flock: /bird|sparrow|finch|songbird/i,
    carrion: /carrion|dead|carcass/i,
  };
  for (const cls of SPECIES) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
      for (const b of behaviorsOf(cls).filter((b) => b.spec.feeding)) {
        for (const kind of foodsIn(b.spec, scene)) {
          it(`${cls.taxon.common} (${scene}): ${b.key} says it eats ${kind}`, () => {
            expect(`${b.spec.label}. ${b.spec.cue}`).toMatch(WORDS[kind]);
          });
        }
      }
    }
  }

  it('shows every food without a bird going after it, or has it peek', () => {
    // A canvas that only counts what gets drawn.
    let marks = 0;
    const ctx = new Proxy({}, {
      get: (_, key) => (['fill', 'stroke', 'fillRect'].includes(key as string) ? () => marks++ : typeof key === 'string' && /^[a-z]/.test(key) && !['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'globalAlpha'].includes(key) ? () => {} : undefined),
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    for (const id of Object.keys(HABITATS) as HabitatId[]) {
      for (const kind of Object.keys(FOOD_SITES[id]) as FoodKind[]) {
        const world = new World(HABITATS[id]);
        world.food = [];
        world.stock([kind]);
        world.food = world.food.filter((f) => f.kind === kind);
        marks = 0;
        drawFoodBack(ctx, world);
        const shown = marks > 0 || (kind === 'nectar' && HABITATS[id].perches.some((q) => q.kind === 'flower')) || (kind === 'grass' && HABITATS[id].ground === 'grass');
        expect(shown || (!!FOODS[kind].hidden && !!PEEKS[lookOf(kind)]), `${kind} in the ${id}`).toBe(true);
      }
    }
  });

  // In water shallower than the school swims, a fish that showed used to lie under the seabed, so a loon's chase began
  // with the fish jumping up out of it.
  it('shows a baitfish in the water, not under the bottom', () => {
    const world = new World(HABITATS.beach);
    world.stock(['baitfish']);
    const { x, y } = world.food.find((f) => f.kind === 'baitfish')!.site;
    for (let at = x[0]; at <= x[1]; at += 0.5) {
      const s = peekSpot({ kind: 'baitfish', x: at, y, t: 1, seconds: 2 }, world.habitat);
      expect(s.y, `at ${at}`).toBeGreaterThan(world.floorY(at) + 0.5);
      expect(s.y, `at ${at}`).toBeLessThan(-0.8);
    }
  });

  // It can only stand inland of a crab near the water's edge, so stalking one from the water side made it jump.
  it('a Spotted Sandpiper takes a crab it saw where it showed, from either side of it', () =>
    seeded(1, () => {
      for (let at = 46; at <= 56; at++)
        for (const from of [44, 50, 55, 60]) {
          const bird = make(SPECIES.find((c) => c.taxon.common === 'Spotted Sandpiper')!, 'beach');
          const world = bird.world;
          bird.update(1 / 60);
          bird.pos = { x: from, y: world.floorY(from) };
          world.peek = { kind: 'sandCritters', x: at, y: 0, t: 1, seconds: 2 };
          const spot = peekSpot(world.peek, world.habitat);
          let took: number | null = null;
          world.eat = (_, w) => void (took ??= w.x);
          bird.perform('forage');
          for (let i = 0; i < 60 * 60 && took === null && bird.current; i++) {
            world.step(1 / 60);
            bird.update(1 / 60);
          }
          expect(Math.abs(took! - spot.x), `crab at ${spot.x}, bird from ${from}`).toBeLessThan(1);
        }
    }));

  // A crab past the end of the sand is out of reach, so a plover takes one nearer. It used to try several places and settle
  // on a crab at one while it ran to another, and the crab jumped to it or vanished.
  for (const name of ['Killdeer', 'Black-bellied Plover', 'Semipalmated Plover'])
    it(`${name}: the crab it settles on stays put until it is taken`, () =>
      seeded(3, () => {
        for (let run = 0; run < 100; run++) {
          const bird = make(SPECIES.find((c) => c.taxon.common === name)!, 'beach');
          const world = bird.world;
          bird.update(1 / 60);
          world.peek = { kind: 'sandCritters', x: 55 + Math.random() * 3, y: 0, t: 1, seconds: 2 };
          let taken = false;
          world.eat = () => void (taken = true);
          bird.perform('forage');
          let last = world.prey && { ...world.prey };
          for (let i = 0; i < 60 * 30 && bird.current; i++) {
            world.step(1 / 60);
            bird.update(1 / 60);
            if (taken) break;
            const q = world.prey;
            if (last) expect(q && Math.abs(q.x - last.x), `run ${run}, crab at ${last.x}`).toBeLessThan(2);
            else if (!q) expect(world.peek, `run ${run}`).not.toBeNull();
            last = q && { ...q };
          }
        }
      }));

  // Coming up steeply right under an insect, a bird used to take it on the side it was facing away from, behind its bill.
  it('a Common Nighthawk has its bill at each insect it takes, and stays by the swarm', () =>
    seeded(5, () => {
      for (let run = 0; run < 300; run++) {
        const bird = make(SPECIES.find((c) => c.taxon.common === 'Common Nighthawk')!, 'yard');
        const margin = Math.max(8, bird.size);
        const { x } = bird.world.site('skySwarm')!;
        bird.update(1 / 60);
        let takes = 0;
        bird.world.eat = (_, w) => {
          takes++;
          const bill = bird.billTip();
          expect(Math.hypot(w.x - bill.x, w.y - bill.y), `run ${run}`).toBeLessThan(0.5);
        };
        bird.perform('forage');
        while (bird.current && takes < 9) {
          bird.world.step(1 / 60);
          bird.update(1 / 60);
          if (!takes) continue;
          expect(bird.billTip().x, `run ${run}`).toBeGreaterThan(x[0] - margin);
          expect(bird.billTip().x, `run ${run}`).toBeLessThan(x[1] + margin);
        }
        expect(takes).toBe(9);
      }
    }));

  it('puts back what a bird took once its behavior is over', () => {
    const world = new World(HABITATS.yard);
    const berries = world.food.find((f) => f.kind === 'berries')!;
    const left = () => berries.units.filter((u) => !u.gone).length;
    const all = left();
    world.eat('berries', { x: 50, y: 6 });
    expect(left()).toBe(all - 1);
    for (let t = 0; t <= 120; t += 0.5) world.step(0.5);
    expect(left(), 'nothing grows back by itself').toBe(all - 1);
    world.restore();
    expect(left()).toBe(all);
  });

  it('ends a peek of another animal when feeding starts, and starts none until it is done', () => {
    const flicker = make(NorthernFlicker, 'yard');
    const world = flicker.world;
    world.peek = { kind: 'worms', x: 30, y: 0, t: 0.5, seconds: 2 };
    flicker.perform('forage');
    expect(world.peek).toBeNull();
    for (let t = 0; t < 40 && flicker.current; t += 0.25) {
      flicker.update(0.25);
      world.step(0.25);
      expect(world.peek, 'no new peek while it feeds').toBeNull();
    }
  });

  // An animal of the kind a bird eats that is showing when it starts to feed holds still where it is. Either the bird
  // goes for it and takes it, the animal never jumping or vanishing on the way, or the bird goes for another and it
  // hides as that one shows. A check of only the first frame let birds pick a new target a moment later.
  const seedOf = (s: string) => ([...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483646, 7) || 1);
  for (const cls of SPECIES) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
      for (const [b, kind] of behaviorsOf(cls).filter((b) => b.spec.feeding).flatMap((b) => foodsIn(b.spec, scene).filter((k) => FOODS[k].hidden).map((k) => [b, k] as const))) {
        it(`${cls.taxon.common} (${scene}): ${b.key} goes for the ${kind} that showed, or lets it hide`, () =>
          seeded(seedOf(`${cls.taxon.common}${scene}${b.key}`), () => {
            for (let run = 0; run < 3; run++) {
              const bird = make(cls, scene);
              if (bird.missing(b.key)) return;
              const world = bird.world;
              bird.update(1 / 60);
              const f = world.food.find((f) => f.kind === kind)!;
              const u = f.units[Math.floor(Math.random() * f.units.length)];
              world.peek = { kind, x: u ? u.x : f.site.x[0] + Math.random() * (f.site.x[1] - f.site.x[0]), y: u ? u.y : f.site.y, t: 0.3 + Math.random() * 1.4, seconds: 2 };
              const spot = peekSpot(world.peek, world.habitat);
              let taken = false;
              const eat = world.eat.bind(world);
              world.eat = (k, w) => ((taken = true), eat(k, w));
              bird.perform(b.key);
              let picked = false;
              let last = world.prey && { ...world.prey };
              for (let frames = 0; frames < 60 * 60 && !taken && bird.current; frames++) {
                world.step(1 / 60);
                bird.update(1 / 60);
                if (taken || !bird.current) break;
                const q = world.prey;
                if (!picked && !q) expect(world.peek, 'the animal that showed vanishes before the bird picks one').not.toBeNull();
                if (!picked && q) {
                  picked = Math.hypot(q.x - spot.x, q.y - spot.y) < 2;
                  if (!picked) {
                    expect(world.peek, 'goes for another while the one that showed stays out').toBeNull();
                    break;
                  }
                }
                if (picked) {
                  expect(q, 'the animal it went for vanishes before it is taken').not.toBeNull();
                  if (q && last) expect(Math.hypot(q.x - last.x, q.y - last.y), 'the animal it went for jumps somewhere else').toBeLessThan(2);
                }
                last = q && { ...q };
              }
            }
          }));
      }
    }
  }

  // A dabbler tips up over the eelgrass as deep as it can still reach the bottom, so each bite shows its full upend.
  // The bed used to be so shallow that a swan's neck alone reached the bottom anywhere in it, so it never tipped.
  for (const cls of SPECIES.filter((c) => inScene(c, 'beach'))) {
    const probe = make(cls, 'beach') as unknown as { feeding?: string; tipUp?: unknown };
    const forage = behaviorsOf(cls).find((b) => b.key === 'forage');
    if (probe.feeding !== 'dabble' || !probe.tipUp || !forage || eatsIn(forage.spec, 'beach') !== 'eelgrass') continue;
    it(`${cls.taxon.common} upends to the bottom of the eelgrass`, () =>
      seeded(seedOf(`${cls.taxon.common}upend`), () => {
        const bird = make(cls, 'beach');
        const rest = bird.pose.pitch;
        let bites = 0;
        const eat = bird.world.eat.bind(bird.world);
        bird.world.eat = (k, at) => {
          const b = bird.billTip();
          expect(Math.abs(b.y - bird.world.floorY(b.x)), 'takes the weed with its bill off the bottom').toBeLessThan(0.3);
          expect(bird.pose.pitch, 'takes the weed without tipping up').toBeLessThan(rest - 0.3);
          bites++;
          eat(k, at);
        };
        bird.update(1 / 60);
        bird.perform('forage');
        for (let frames = 0; frames < 60 * 60 && bird.current; frames++) {
          bird.world.step(1 / 60);
          bird.update(1 / 60);
        }
        expect(bites).toBeGreaterThan(0);
      }));
  }

  // Each diver works its own depth: down to at least half its limit where the food goes that deep, and no deeper than
  // the limit. With the mussels only in the shallows, a Long-tailed Duck's deep dive went no deeper than a Bufflehead's.
  for (const cls of SPECIES.filter((c) => inScene(c, 'beach'))) {
    const feeding = behaviorsOf(cls).filter((b) => b.spec.feeding);
    if (!make(cls, 'beach').ecology.swims || !feeding.length) continue;
    it(`${cls.taxon.common} dives to its own depth`, () =>
      seeded(seedOf(`${cls.taxon.common}depth`), () => {
        for (const b of feeding) {
          const bird = make(cls, 'beach');
          if (bird.missing(b.key)) continue;
          const limit = bird.diving.depth;
          bird.update(1 / 60);
          bird.perform(b.key);
          let deepest = 0;
          for (let frames = 0; frames < 60 * 60 && bird.current; frames++) {
            bird.world.step(1 / 60);
            bird.update(1 / 60);
            if (bird.submerged) deepest = Math.max(deepest, -bird.billTip().y);
          }
          const site = bird.world.site(eatsIn(b.spec, 'beach')!);
          if (!deepest || !site) continue;
          // How deep the food goes: the bottom at the outer edge of a bed, or the bottom of a school.
          const food = site.onBottom ? -bird.world.floorY(Math.min(site.x[1], 96)) : -(site.y - (site.spread ?? 0));
          const reach = Math.min(limit / 2, food, -bird.world.floorY(Math.min(site.x[1], 96)) - 0.6);
          expect(deepest, `${b.key}: dives only ${deepest.toFixed(1)} deep, short of its usual ${reach.toFixed(1)}`).toBeGreaterThan(reach - 1);
          expect(deepest, `${b.key}: dives ${deepest.toFixed(1)} deep, past its limit of ${limit}`).toBeLessThan(limit + 1.5);
        }
      }));
  }

  // The animal a bird hunts moves like an animal while it is drawn: it shows, swims or hops, and hides, but never
  // jumps across the scene. The snorkeling mergansers showed a new fish 10 apart at each stop, and a fish deeper than
  // the bill reached jumped up to it. Checked from the start of the behavior, not only once the bird has picked one.
  for (const cls of SPECIES) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
      for (const b of behaviorsOf(cls).filter((b) => b.spec.feeding && foodsIn(b.spec, scene).some((k) => FOODS[k].hidden))) {
        it(`${cls.taxon.common} (${scene}): the animal ${b.key} hunts never jumps while drawn`, () =>
          seeded(seedOf(`${cls.taxon.common}${scene}${b.key}moves`), () => {
            for (let run = 0; run < 3; run++) {
              const bird = make(cls, scene);
              if (bird.missing(b.key)) return;
              bird.update(1 / 60);
              bird.perform(b.key);
              let last = bird.world.prey && { ...bird.world.prey };
              for (let frames = 0; frames < 60 * 60 && bird.current; frames++) {
                bird.world.step(1 / 60);
                bird.update(1 / 60);
                const q = bird.world.prey;
                if (q && last) expect(Math.hypot(q.x - last.x, q.y - last.y), `${(frames / 60).toFixed(2)}s: jumps from ${last.x.toFixed(1)},${last.y.toFixed(1)} to ${q.x.toFixed(1)},${q.y.toFixed(1)}`).toBeLessThan(1);
                last = q && { ...q };
              }
            }
          }));
      }
    }
  }

  // Parts of the pose only one behavior moves: cut short in the middle of it, the next behavior starts without them.
  const LEFT_BEHIND: [string, HabitatId, string, 'patter' | 'epaulet' | 'puff'][] = [
    ['American Coot', 'beach', 'patter', 'patter'],
    ['Red-winged Blackbird', 'yard', 'epauletDisplay', 'epaulet'],
    ['Red-winged Blackbird', 'yard', 'epauletDisplay', 'puff'],
  ];
  for (const [name, scene, key, part] of LEFT_BEHIND)
    it(`${name} (${scene}): ${key} cut short leaves no ${part} behind`, () =>
      seeded(seedOf(`${name}${key}${part}`), () => {
        const bird = make(SPECIES.find((c) => c.taxon.common === name)!, scene);
        bird.update(1 / 60);
        bird.perform(key);
        for (let frames = 0; frames < 60 * 60 && bird.current && bird.pose[part] < 0.5; frames++) {
          bird.world.step(1 / 60);
          bird.update(1 / 60);
        }
        expect(bird.pose[part], 'in the middle of it').toBeGreaterThanOrEqual(0.5);
        bird.perform('preen');
        expect(bird.pose[part]).toBe(0);
      }));

  // Under water a bird swims the way it faces. The dive helper put the body a bill's reach short of food that was
  // closer than that, so the bird rolled forward and then swam backward to it.
  for (const cls of SPECIES.filter((c) => inScene(c, 'beach'))) {
    const feeding = behaviorsOf(cls).filter((b) => b.spec.feeding);
    if (!make(cls, 'beach').ecology.swims || !feeding.length) continue;
    it(`${cls.taxon.common} swims forward under water`, () =>
      seeded(seedOf(cls.taxon.common), () => {
        for (const b of feeding) {
          for (let run = 0; run < 2; run++) {
            const bird = make(cls, 'beach');
            if (bird.missing(b.key)) break;
            bird.update(1 / 60);
            bird.perform(b.key);
            let back = 0;
            for (let frames = 0; frames < 60 * 60 && bird.current; frames++) {
              const x0 = bird.pos.x;
              const was = bird.submerged;
              bird.world.step(1 / 60);
              bird.update(1 / 60);
              if (was && bird.submerged) back += Math.max(0, -(bird.pos.x - x0) * bird.pose.facing);
              if (!bird.submerged) {
                expect(back, `${b.key}: swims ${back.toFixed(1)} backward on one dive`).toBeLessThan(0.3);
                back = 0;
              }
            }
          }
        }
      }));
  }

  // Two feeding behaviors of one bird that move it exactly alike, given the same luck, are one action listed twice.
  // The geese's Feed and Graze both ran grazeOnLand by different routes, which the alias check above can't see.
  for (const cls of SPECIES) {
    for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
      // One bird alone; a flock behavior only ever runs in a flock, where it is the flock's action.
      const feeding = behaviorsOf(cls).filter((b) => b.spec.feeding && !b.spec.flock);
      if (feeding.length < 2) continue;
      it(`${cls.taxon.common} (${scene}) has no two feeding behaviors that are the same action`, () => {
        const trace = (key: string) =>
          seeded(12345, () => {
            const bird = make(cls, scene);
            if (bird.missing(key)) return key;
            bird.update(1 / 60);
            bird.perform(key);
            const out: string[] = [];
            for (let frames = 0; frames < 60 * 90 && bird.current; frames++) {
              bird.world.step(1 / 60);
              bird.update(1 / 60);
              if (frames % 6 === 0) out.push(`${bird.pos.x.toFixed(2)},${bird.pos.y.toFixed(2)},${bird.pose.pitch.toFixed(2)},${bird.pose.neck.toFixed(2)}`);
            }
            return out.join(' ');
          });
        const seen = new Map<string, string>();
        for (const b of feeding) {
          const t = trace(b.key);
          expect(seen.get(t), `${b.key} does exactly what ${seen.get(t)} does`).toBeUndefined();
          seen.set(t, b.key);
        }
      });
    }
  }

  it('Red-breasted Sapsucker licks the wells on the side of the trunk it drilled', () =>
    seeded(99, () => {
      for (let run = 0; run < 12; run++) {
        const bird = make(RedBreastedSapsucker, 'yard');
        // Start on either side of the oak, so it drills on either side.
        bird.pos = { x: run % 2 ? 70 : 99, y: 20 };
        const chips: number[] = [];
        const licks: number[] = [];
        const burst = bird.world.burst.bind(bird.world);
        bird.world.burst = (kind, x, y, n, dir) => (kind === 'chip' && chips.push(x), burst(kind, x, y, n, dir));
        const eat = bird.world.eat.bind(bird.world);
        bird.world.eat = (k, at) => (licks.push(at.x), eat(k, at));
        bird.update(1 / 60);
        bird.perform('forage');
        for (let frames = 0; frames < 60 * 60 && bird.current; frames++) {
          bird.world.step(1 / 60);
          bird.update(1 / 60);
        }
        const trunk = 86;
        expect(chips.length).toBeGreaterThan(0);
        expect(licks.length).toBeGreaterThan(0);
        const side = Math.sign(chips[0] - trunk);
        for (const x of [...chips, ...licks]) expect(Math.sign(x - trunk), 'drills one side and licks the other').toBe(side);
      }
    }));
});

describe('behavior tables', () => {
  it('a class takes away an inherited behavior with null', () => {
    class NoFly extends Chicken {
      static override behaviors = { fly: null };
    }
    expect(behaviorsOf(Chicken).some((b) => b.key === 'fly')).toBe(true);
    expect(behaviorsOf(NoFly).some((b) => b.key === 'fly')).toBe(false);
  });
});

describe('flock mode reaches every behavior', () => {
  // Every behavior of a bird's own is possible in flock mode: a flock in auto mode, moving about the scene (to its
  // stops among other places, see Flock.stops), gets each of them started by some bird within 20 minutes. One still
  // out of reach is listed here, `species (scene): key`, until its bird's PR fixes it; the list must match exactly,
  // so a fix takes its line off. A species that feeds only alone would go here too, with its source.
  // None left (2026-12-26): the terns and a Heermann's Gull go out of the flock's room for fish and come back (BehaviorSpec.roams).
  const EXPECTED_OUT_OF_REACH: string[] = [];

  // Snow Geese dug standing on the bottom of deep water: the place to dig was moved into the flock's room, wherever that was.
  it('a flock digs in the shallows only as deep as its birds can stand, no more at once than there is room for', () => {
    for (const cls of SPECIES.filter((c) => make(c, 'beach').digSite)) {
      let digging = 0;
      for (let seed = 1; seed <= 10; seed++)
        seeded(seed, () => {
          const f = new Flock(make(cls, 'beach'));
          f.grow();
          for (let i = 0; i < 30 * 60 * 10; i++) {
            f.update(1 / 30);
            const standing = f.birds.filter((b) => !b.floats && !b.airborne);
            for (const b of standing) holds(wadesInDepth(b), () => `${cls.taxon.common}, seed ${seed}: ${(-b.pos.y).toFixed(1)} deep at x ${b.pos.x.toFixed(1)}`);
            const [lo, hi] = f.lead.digSite!.x;
            holds(standing.length <= 1 + (hi - lo) / (MIN_GAP * f.lead.size), () => `${cls.taxon.common}, seed ${seed}: ${standing.length} at once`);
            if (standing.length) digging++;
          }
        });
      expect(digging / 30, `${cls.taxon.common}: seconds with one digging`).toBeGreaterThan(30);
    }
  });

  // One hidden animal can show anywhere along its food's site, so a flock's room has to take in all of it. A room with
  // part of the minnows in it counted as at them, and about half of the flocks never moved over to fish.
  it('a flock with part of a hidden food in its room moves over to take in all of it', () => {
    for (let seed = 1; seed <= 8; seed++)
      seeded(seed, () => {
        const f = new Flock(make(SPECIES.find((c) => c.taxon.common === 'Hooded Merganser')!, 'beach'));
        f.grow();
        let fished = false;
        for (let i = 0; i < 30 * 60 * 20 && !fished; i++) {
          f.update(1 / 30);
          fished = f.birds.some((b) => b.current === 'forage');
        }
        expect(fished, 'some bird goes fishing within 20 minutes').toBe(true);
      });
  });

  // Five flocks each, started wherever the species starts: a behavior that comes up in any of them is in reach.
  it('every behavior of its own comes up in a flock in auto mode', () => {
    const out: string[] = [];
    for (const cls of SPECIES.filter((c) => Flock.sizeOf(make(c)) > 1)) {
      for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h))) {
        const want = new Set(make(cls, scene).autoOptions().map((o) => o.key));
        const seen = new Set<string>();
        for (const seed of [37, 41, 43, 47, 53])
          seeded(seed, () => {
            const f = new Flock(make(cls, scene));
            f.grow();
            for (let i = 0; i < 30 * 60 * 20 && seen.size < want.size; i++) {
              f.update(1 / 30);
              for (const b of f.birds) if (b.current && want.has(b.current)) seen.add(b.current);
            }
          });
        for (const key of want) if (!seen.has(key)) out.push(`${cls.taxon.common} (${scene}): ${key}`);
      }
    }
    expect(out.sort()).toEqual([...EXPECTED_OUT_OF_REACH].sort());
  });
});

describe('water and land', () => {
  // A behavior on the water gets the bird into the water first, and one on land gets it ashore: no splashing or
  // diving on dry ground, wherever the bird (or the flock) was when it started. One that still does is listed here,
  // `species (scene): key from land|water`, until its bird's PR fixes it; the list must match exactly.
  const EXPECTED_WRONG_SURFACE: string[] = [];

  /** Whether `x` is dry ground: short of the water, and not under it. */
  const dry = (world: World, x: number) => !world.habitat.water || (x < world.habitat.water.from - 1 && world.floorY(x) >= -0.01);

  it('a swimmer steps aside for a flockmate on the water, not up onto the shore', () =>
    seeded(29, () => {
      const f = new Flock(make(SPECIES.find((c) => c.taxon.common === 'Ring-necked Duck')!, 'beach'));
      f.grow();
      const [bird] = f.birds;
      const { from } = bird.world.habitat.water!;
      f.area = null;
      for (const start of [from + 1, from + 20])
        for (let i = 0; i < 50; i++) {
          // Two in a row, so that one step aside is not enough.
          f.birds.forEach((b, k) => (b.pos = { x: [start, from + 4, from + 1.5][k] ?? 90, y: 0 }));
          const swim = (bird as unknown as { moveOnGround(x: number): Generator<void, void, number> }).moveOnGround(from + 4);
          for (let s = swim.next(); !s.done; ) s = swim.next(1 / 30);
          expect(bird.afloat, `from ${start}: at ${bird.pos.x.toFixed(1)}`).toBe(true);
        }
    }));

  it('splashes only on the water, starting from land or from the water, alone or as a flock', () =>
    seeded(31, () => {
      const wrong = new Set<string>();
      for (const cls of SPECIES.filter((c) => make(c).ecology.swims)) {
        for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h) && HABITATS[h].water)) {
          for (const from of ['land', 'water'] as const) {
            const place = (b: Bird) => {
              const { land, water } = b.world.habitat;
              b.pos = from === 'land' ? { x: (land[0] + water!.from) / 2, y: b.world.floorY((land[0] + water!.from) / 2) } : { x: water!.from + 20, y: 0 };
              b.airborne = false;
            };
            const watch = (world: World, key: string, birds: () => Bird[]) => {
              const burst = world.burst.bind(world);
              world.burst = (kind, x, ...rest) => {
                if (kind === 'splash' && dry(world, x)) wrong.add(`${cls.taxon.common} (${scene}): ${key} from ${from}`);
                return burst(kind, x, ...rest);
              };
              return birds;
            };
            for (const { key, spec } of behaviorsOf(cls)) {
              if (spec.flock) {
                const lead = make(cls, scene);
                if (lead.missing(key)) continue;
                place(lead);
                const f = new Flock(lead);
                f.grow();
                watch(lead.world, key, () => f.birds);
                f.perform(key);
                for (let i = 0; i < 30 * 60 && f.birds.some((b) => b.current === key); i++) f.update(1 / 30);
              } else {
                const bird = make(cls, scene);
                if (bird.missing(key)) continue;
                place(bird);
                watch(bird.world, key, () => [bird]);
                bird.update(1 / 60);
                bird.perform(key);
                for (let i = 0; i < 60 * 90 && bird.current !== null; i++) {
                  bird.world.step(1 / 60);
                  bird.update(1 / 60);
                }
              }
            }
          }
        }
      }
      expect([...wrong].sort()).toEqual([...EXPECTED_WRONG_SURFACE].sort());
    }));
});

describe('bare soil in the yard', () => {
  const { soil = [], trunks, foliage } = HABITATS.yard;
  it('lies round the foot of the oak, out to its dripline', () => {
    const oak = trunks[2];
    expect(soil.map((s) => s.x)).toEqual([oak.x]);
    // The leaves on the right of the scene, over a bird's reach, are the oak's.
    for (const f of foliage.filter((q) => q.y > 10 && q.x > 60))
      expect(f.x - f.r > soil[0].from - 0.5 && f.x + f.r < soil[0].to + 0.5, `leaves at ${f.x}, ${f.y}`).toBe(true);
  });
});

describe('a behavior that happens at a place', () => {
  // The yard as it is, and with the soil on its dry land slid over to the left, clear of the shrub.
  const [oak] = HABITATS.yard.soil!;
  const yards = { 'as drawn': HABITATS.yard, 'slid to the left': { ...HABITATS.yard, soil: [{ ...oak, x: oak.x - 55, from: oak.from - 55, to: HABITATS.yard.land[1] - 55 }] } };
  const users = SPECIES.flatMap((cls) => behaviorsOf(cls).filter((b) => b.spec.at === 'soil').map(({ key }) => ({ cls, key })));
  /** The x of every hollow dug from here on. */
  const hollows = (world: World): number[] => {
    const xs: number[] = [];
    const scrape = world.scrape.bind(world);
    world.scrape = (x, ...rest) => (xs.push(x), scrape(x, ...rest));
    return xs;
  };

  it('is what the dust baths are, and only offered where the place is', () => {
    expect(users.map((u) => u.cls.taxon.common).sort()).toEqual(['California Quail', 'Chicken', 'House Sparrow', 'Ring-necked Pheasant', 'Ruffed Grouse', 'Sooty Grouse']);
    for (const { cls, key } of users) {
      expect(new cls(new World(HABITATS.yard)).missing(key)).toBeNull();
      const beach = new cls(new World(HABITATS.beach));
      expect(beach.missing(key)).toBe('bare soil');
      expect(beach.autoOptions().map((o) => o.key)).not.toContain(key);
    }
  });

  for (const [name, yard] of Object.entries(yards)) {
    const [{ from, to }] = yard.soil!;
    const onSoil = (xs: number[], who: string) => {
      expect(xs.length, `${who} bathes`).toBeGreaterThan(0);
      expect(xs.filter((x) => x < from || x > to), `${who}: hollows off the soil`).toEqual([]);
    };

    it(`the bird goes to the soil, ${name}`, () => {
      for (const { cls, key } of users)
        for (let seed = 1; seed <= 5; seed++)
          seeded(seed, () => {
            const bird = new cls(new World(yard));
            const xs = hollows(bird.world);
            bird.update(1 / 60);
            bird.perform(key);
            for (let i = 0; i < 60 * 60 && bird.current === key; i++) {
              bird.world.step(1 / 60);
              bird.update(1 / 60);
            }
            onSoil(xs, cls.taxon.common);
          });
    });

    it(`a flock bathes only on the soil, ${name}, and not while its room has none`, () => {
      for (const { cls, key } of users.filter((u) => Flock.sizeOf(make(u.cls)) > 1))
        for (let seed = 1; seed <= 3; seed++)
          seeded(seed, () => {
            const f = new Flock(new cls(new World(yard)));
            f.grow();
            const xs = hollows(f.lead.world);
            const wide = f.area!.x[1] - f.area!.x[0];
            const picks = (x: number) => {
              f.area = { ...f.area!, x: [x, x + wide] };
              return Array.from({ length: 200 }, () => f.lead.choose());
            };
            // At the far end of the yard from the soil, then over it.
            const over = Math.min(from - 1, 99 - wide);
            expect(picks(from > 50 ? 1 : 99 - wide)).not.toContain(key);
            expect(picks(over)).toContain(key);
            // Two bathe there to start with; then the flock goes about the yard on its own.
            for (const b of f.birds.slice(0, 2)) b.perform(key);
            for (let i = 0; i < 30 * 60 * 20; i++) f.update(1 / 30);
            onSoil(xs, `${cls.taxon.common} flock`);
          });
    });
  }

  // Without a spot of its own, every sparrow that joins goes to the middle of the patch and digs where another is bathing: 83% of them, against 4% (60 flocks each).
  it('a House Sparrow that comes to others bathing digs beside them, not on their spot', () => {
    let close = 0, all = 0;
    for (let seed = 1; seed <= 10; seed++)
      seeded(seed, () => {
        const f = new Flock(make(SPECIES.find((c) => c.taxon.common === 'House Sparrow')!, 'yard'));
        f.grow();
        const [{ from, to }] = HABITATS.yard.soil!;
        const wide = f.area!.x[1] - f.area!.x[0];
        f.area = { ...f.area!, x: [Math.min(from - 1, 99 - wide), Math.max(from - 1 + wide, to)] };
        const dug: { x: number; t: number }[] = [];
        const { world } = f.lead;
        const scrape = world.scrape.bind(world);
        world.scrape = (x, ...rest) => {
          const now = dug.filter((d) => world.time - d.t < 8);
          if (now.length) all++;
          if (now.some((d) => Math.abs(d.x - x) < MIN_GAP * f.lead.size)) close++;
          dug.push({ x, t: world.time });
          return scrape(x, ...rest);
        };
        // One more comes to bathe every two seconds.
        for (let i = 0; i < 30 * 60; i++) {
          if (i % 60 === 0) f.birds.find((b) => b.current !== 'dustBath')?.perform('dustBath');
          f.update(1 / 30);
        }
      });
    expect(all, 'hollows dug while others bathe').toBeGreaterThan(50);
    expect(close / all, 'share of them on the spot of another').toBeLessThan(0.15);
  });
});

// A behavior is a generator that is simply dropped when another is asked for, so whatever it was in the middle of has to be
// undone from outside (Bird.perform). A kingfisher cut off in mid gulp drew its next fish half swallowed, and a bird cut off
// in a shake stood tilted, and could not walk.
describe('a behavior cut short', () => {
  /** Held smoothly into the next behavior, not reset (CARRIES_ON in core/bird/measures.ts), or not part of the resting pose. */
  const CARRIED = ['pitch', 'neck', 'neckExt', 'head', 'tailAngle', 'tailFan', 'crouch', 'flap', 'cover', 'facing', 'rotation', 'wings', 'speech', 'stand'];
  for (const cls of SPECIES)
    it(`${cls.taxon.common} is left with nothing of it in its pose`, () =>
      seeded(23, () => {
        for (const scene of (Object.keys(HABITATS) as HabitatId[]).filter((h) => inScene(cls, h)))
          for (const { key, spec } of behaviorsOf(cls)) {
            const bird = make(cls, scene);
            if (spec.flock || bird.missing(key)) continue;
            const settled = Object.fromEntries(Object.entries(bird.pose).filter(([k]) => !CARRIED.includes(k)));
            for (const share of [0.3, 0.6, 0.9]) {
              bird.perform(key);
              for (let left = share * 14 * (0.5 + Math.random()); left > 0 && bird.current; left -= 1 / 30) {
                bird.world.step(1 / 30);
                bird.update(1 / 30);
              }
              const before = bird.pose.rotation;
              bird.perform('call');
              const now = Object.fromEntries(Object.entries(bird.pose).filter(([k]) => !CARRIED.includes(k)));
              expect(now, `${key} (${scene})`).toEqual(settled);
              expect(bird.party, `${key} (${scene})`).toEqual([]);
              for (let i = 0; i < 30 * 12; i++) {
                bird.world.step(1 / 30);
                bird.update(1 / 30);
              }
              // Upright, on bark or upside down; nothing in between.
              const turn = Math.abs(bird.pose.rotation) / (Math.PI / 2);
              expect(Math.abs(turn - Math.round(turn)), `${key} (${scene}): stands at an angle, from ${before}`).toBeLessThan(0.01);
            }
          }
      }));
});
