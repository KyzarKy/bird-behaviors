import { clamp, rand, type Bird } from './Bird';
import { behaviorsOf, variantsOf, type SpeciesClass } from './reflect';
import type { Variant, Vec } from './traits';

/** The most birds a flock draws, however big it is in life: enough to read as a flock, few enough to stay legible on a phone. */
export const FLOCK_CAP = 30;

/** Juveniles drawn this much smaller than adults in a flock, so they stand out at flock zoom (real ones are nearly full grown). */
export const JUVENILE_SCALE = 0.82;

/**
 * The birds on the stage: one, or a flock of one species when the Flock setting is on, all in the one shared
 * World. A flock runs its own auto mode in turns: each bird going about its own business for a while, or the
 * whole flock doing one flock behavior together (a behavior marked `flock`), such as moving off as a group.
 * A turn ends only when every bird in it has finished, so nothing is cut off partway through.
 */
export class Flock {
  birds: Bird[];
  /**
   * The turn under way: one flock behavior done together, or each bird on its own, with the individual behaviors
   * it has `left` in this turn and the seconds it `wait`s before the next. Null before the first turn.
   */
  private turn: { together: string } | { own: Map<Bird, { left: number; wait: number }> } | null = null;
  private plan = new Map<Bird, { delay: number; to: Vec | null }>();

  constructor(bird: Bird) {
    this.birds = [bird];
  }

  get lead(): Bird {
    return this.birds[0];
  }

  get on(): boolean {
    return this.birds.length > 1;
  }

  /** The flock behavior under way, or null while each bird goes about its own business. */
  get current(): string | null {
    return this.turn && 'together' in this.turn ? this.turn.together : null;
  }

  /** How much larger or smaller than the species' length `bird` is drawn in a flock. */
  static scaleOf(bird: Bird): number {
    if (bird.variant === 'juvenile') return JUVENILE_SCALE;
    return bird.variant === 'female' ? (bird.look.femaleSize ?? 1) : 1;
  }

  /** How many this species is drawn with when the Flock setting is on; 1 for a bird usually seen alone. */
  static sizeOf(bird: Bird): number {
    return Math.min(FLOCK_CAP, Math.max(1, Math.round(bird.ecology.flockSize)));
  }

  /** Neighbor to neighbor: the species' spacing, squeezed so the whole flock fits on the land or water it is on. */
  get gap(): number {
    const { land, water } = this.lead.world.habitat;
    const room = this.lead.afloat && water ? 96 - (water.from + 4) : land[1] - land[0];
    return Math.min(this.lead.ecology.flockSpacing * this.lead.size, room / Math.max(1, this.birds.length));
  }

  /** How far from the middle of the flock a bird strays on its own. */
  get reach(): number {
    return clamp(this.gap * this.birds.length * 0.6, 8, 40);
  }

  center(): Vec {
    const n = this.birds.length;
    return {
      x: this.birds.reduce((s, b) => s + b.pos.x, 0) / n,
      y: this.birds.reduce((s, b) => s + b.pos.y, 0) / n,
    };
  }

  /** Fill out to the species' flock size around the bird on stage. Where the species has a female plumage, the sexes are mixed. */
  grow() {
    const lead = this.lead;
    const Kind = lead.constructor as SpeciesClass;
    const other: Variant = lead.variant === 'female' ? 'adult' : 'female';
    const mixed = variantsOf(Kind).includes('female');
    lead.flock = this;
    for (let k = 1; k < Flock.sizeOf(lead); k++) {
      const b = new Kind(lead.world, false, mixed && k % 2 ? other : lead.variant);
      b.flock = this;
      this.birds.push(b);
      b.joinNear(lead, k, this.gap);
    }
    for (const b of this.birds) b.scale(Flock.scaleOf(b));
    this.turn = null;
  }

  /** Back to one bird: the one nearest the middle of the flock stays where it is; the rest leave, taking back whatever they had going. */
  solo(): Bird {
    const c = this.center();
    const d = (b: Bird) => Math.hypot(b.pos.x - c.x, b.pos.y - c.y);
    const keep = this.birds.reduce((a, b) => (d(b) < d(a) ? b : a));
    for (const b of this.birds) {
      b.flock = null;
      if (b === keep) continue;
      b.world.feeders.delete(b);
      b.world.restore(b);
    }
    this.birds = [keep];
    this.plan.clear();
    this.turn = null;
    // One bird is drawn at the species' size, whatever its plumage, so plumages compare side by side.
    keep.scale(1);
    return keep;
  }

  /** Every bird does `key`, a flock behavior. */
  perform(key: string) {
    this.planMove();
    for (const b of this.birds) b.perform(key);
    this.turn = { together: key };
  }

  /** How long `bird` waits before it joins in what the flock is doing. */
  delay(bird: Bird): number {
    return this.plan.get(bird)?.delay ?? 0;
  }

  /** Where `bird` goes when the flock moves, or null for a perch of its own. */
  destination(bird: Bird): Vec | null {
    return this.plan.get(bird)?.to ?? null;
  }

  /** Steps the world once and every bird in it, and moves the flock's auto mode along (see `turn`). */
  update(dt: number) {
    this.lead.world.step(dt);
    for (const b of this.birds) b.update(dt);
    if (!this.on) return;
    const turn = this.turn;
    if (turn && 'own' in turn) {
      // Each bird starts its next behavior a moment after the last one ends, until it has done its share.
      for (const [b, t] of turn.own) {
        if (t.left > 0 && b.current === null && (t.wait -= dt) <= 0) {
          b.perform(b.choose());
          t.left--;
          t.wait = rand(1, 3);
        }
      }
      if ([...turn.own.values()].some((t) => t.left > 0)) return;
    }
    if (this.birds.some((b) => b.current !== null)) return;
    this.nextTurn();
  }

  /**
   * After a flock behavior, always a turn on their own; after that, a flock behavior more often than not. A turn
   * on their own gives each bird one or two behaviors, the first after up to a few seconds.
   */
  private nextTurn() {
    const options = behaviorsOf(this.lead.constructor as SpeciesClass).filter((b) => b.spec.flock && !this.lead.missing(b.key));
    if (this.turn && 'own' in this.turn && options.length && Math.random() < 0.6) {
      let roll = Math.random() * options.reduce((sum, b) => sum + (b.spec.weight ?? 1), 0);
      this.perform((options.find((b) => (roll -= b.spec.weight ?? 1) < 0) ?? options[0]).key);
      return;
    }
    this.turn = { own: new Map(this.birds.map((b) => [b, { left: 1 + Math.floor(Math.random() * 2), wait: rand(0, 4) }])) };
  }

  /**
   * Where everyone goes if the flock moves off: to the far side of the land or water it is on, in the same
   * order and spacing, taking off one after another. A perched flock picks perches, one bird to each.
   */
  private planMove() {
    const lead = this.lead;
    const { land, water } = lead.world.habitat;
    const afloat = lead.afloat && !!water;
    const perched = !afloat && (lead.airborne || lead.pos.y > 0.05);
    const [lo, hi] = afloat ? [water!.from + 4, 96] : land;
    const gap = this.gap;
    const span = gap * (this.birds.length - 1);
    const c = this.center().x;
    const mid = (lo + hi) / 2;
    const half = Math.min(span / 2, (hi - lo) / 2);
    const to = c > mid ? rand(lo + half, Math.max(lo + half, mid)) : rand(Math.min(hi - half, mid), hi - half);
    const order = [...this.birds].sort((a, b) => a.pos.x - b.pos.x);
    const first = Math.floor(Math.random() * order.length);
    this.plan.clear();
    order.forEach((b, i) => {
      const x = clamp(to - half + i * gap, lo, hi);
      this.plan.set(b, { delay: Math.abs(i - first) * rand(0.08, 0.3), to: perched ? null : { x, y: 0 } });
    });
  }
}
