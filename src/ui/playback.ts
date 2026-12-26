import type { Bird } from '../birds/core/Bird';
import { Flock } from '../birds/core/Flock';
import type { Frame, Recording } from '../birds/core/record';
import { HABITATS, World, type HangingNest } from '../birds/core/World';
import { SPECIES } from '../birds/taxonomy';

/**
 * Plays a test's recording (see core/record.ts) on the stage: nothing is simulated, each frame puts the birds, food
 * and particles back where they were. The birds are real ones of each species, so drawing them is the app's own.
 */
export class Playback {
  readonly world: World;
  /** What the stage draws: a flock that never steps, holding the birds in the frame on show. */
  readonly flock: Flock;
  private birds = new Map<number, Bird>();
  private i = 0;
  /** Where playback is on the world's clock: between frames, so steps shorter than a frame add up. */
  private at = 0;

  constructor(readonly recording: Recording) {
    this.world = new World(HABITATS[recording.habitat]);
    this.flock = new Flock(this.bird(recording.frames[0].birds[0]));
    this.at = this.start;
    this.show(0);
  }

  get start(): number {
    return this.recording.frames[0].t;
  }

  get end(): number {
    return this.recording.frames[this.recording.frames.length - 1].t;
  }

  /** The world's clock on the frame on show. */
  get t(): number {
    return this.recording.frames[this.i].t;
  }

  /** On by `dt` seconds of the world's clock, stopping at the last frame. */
  advance(dt: number) {
    this.seek(Math.min(this.at + dt, this.end));
  }

  /** To the last frame at or before `t`. */
  seek(t: number) {
    this.at = t;
    const frames = this.recording.frames;
    let i = t < this.t ? 0 : this.i;
    while (i + 1 < frames.length && frames[i + 1].t <= t + 1e-9) i++;
    if (i !== this.i) this.show(i);
  }

  private bird(b: Frame['birds'][number]): Bird {
    let bird = this.birds.get(b.id);
    if (!bird) {
      const Kind = SPECIES.find((s) => s.taxon.name === b.species);
      if (!Kind) throw new Error(`No species ${b.species} in this version of the app`);
      bird = new Kind(this.world, false, b.variant);
      this.birds.set(b.id, bird);
    }
    bird.size = b.size;
    bird.depth = b.depth ?? 0;
    bird.pos = { ...b.pos };
    bird.airborne = b.airborne;
    bird.floats = b.floats ?? bird.ecology.swims;
    bird.rim = b.rim ?? null;
    bird.behind = b.behind ?? false;
    bird.current = b.current;
    Object.assign(bird.pose, b.pose);
    return bird;
  }

  private show(i: number) {
    this.i = i;
    const f = this.recording.frames[i];
    const w = this.world;
    w.time = f.t;
    // A bird that stocked another food partway through the test changes what is out.
    if (f.food.map((x) => x.kind).join() !== w.food.map((x) => x.kind).join()) w.stock(f.food.map((x) => x.kind));
    f.food.forEach((x, k) => {
      const patch = w.food[k];
      if (!patch) return;
      patch.flushed = x.flushed;
      patch.away = x.away;
      patch.side = x.side ?? 0;
      patch.moved = x.moved ?? 0;
      patch.units.forEach((u, j) => (u.gone = x.gone[j] ?? false));
    });
    w.peek = f.peek && { ...f.peek };
    w.prey = f.prey && { ...f.prey };
    w.chased = (f.chased ?? []).map((q) => ({ ...q }));
    w.particles = f.particles.map((p) => ({ ...p }));
    w.holes = (f.holes ?? []).map((h) => ({ ...h }));
    w.scrapes = (f.scrapes ?? []).map((s) => ({ ...s }));
    // Nothing is stepped here, so a nest's weaver is not needed.
    w.nests = (f.nests ?? []).map((n) => ({ ...n }) as HangingNest);
    [w.surf, w.waveTime, w.seas] = f.waves ? [f.waves.surf, f.waves.time, f.waves.seas] : [0, 0, 1];
    const birds = f.birds.map((b) => this.bird(b));
    if (birds.length) this.flock.birds = birds;
  }
}
