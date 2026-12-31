import type { Bird } from './Bird';
import { STAGE } from './World';

/**
 * Watches how a bird moves from frame to frame for what no bird does, whatever the behavior. Read by the simulated tests
 * (`birds.test.ts`, so every bird, scene and seed goes through it) and by the contact sheets.
 *
 * - `backward`: goes against the way it faces for longer than a turn takes. In the air, on foot or in the water. Climbing or
 *   dropping almost straight (within about 14 degrees), a bird goes neither way.
 * - `jump`: is somewhere else in the next frame, farther than it could have moved.
 * - `pop`: its body goes up or down with a jerk as it leaves the water without flying, or comes back (a leap into a dive, a climb
 *   onto a rock); or, taking off from under the surface (the shallows, a plunge), it is out of the water faster than it flies.
 *   Or it lands on its belly and is up on its legs in the next frame, or drops from its legs onto its belly as it takes off.
 *   A swimmer that puts its feet down on the bottom isn't watched: it goes up 0.1 body lengths at once.
 *   Or it is drawn that much higher or lower in the next frame because it changed rows in its flock (Bird.depth) faster than it moves.
 * - `onwater`: a bird that doesn't swim stands on the surface, not on the bottom, or flies over the water in a row so near the viewer that it is drawn under it.
 * - `dash`: swims along under water faster than it flies, for more than a body length and a half.
 * - `stuck`: stays on one spot in midair, though its kind can't hover, or without beating its wings.
 */
export type FaultKind = 'backward' | 'jump' | 'pop' | 'onwater' | 'dash' | 'stuck';
export interface Fault {
  kind: FaultKind;
  behavior: string;
  /** When it began, in seconds, how long it lasted, and how far it went, in body lengths. */
  at: number;
  seconds: number;
  far: number;
}

/** A turn without warning shows the old side for a moment (ROLL_IN in bird/flight.ts), and a steep path wavers: under this many seconds it is no fault, however slowly the bird turns. */
const TURN = 0.4;
const STUCK = 1;
/** Body lengths a second a body goes up or down at most, leaping into a dive (3.6 measured, in an American Coot). */
const POP = 4;
/** Body lengths a second the body goes up or down faster, in the frame a bird lands on its feet or takes off, than in the one before (1.4 measured at most, 300,000 times, alone and in flocks; up to 39 when they landed on their bellies). */
const STEP = 2;
/** Times its cruising speed a bird leaves the water at most. */
const BURST = 1.5;
const DASH = 1.5;

export class MotionWatch {
  readonly faults: Fault[] = [];
  /** Seconds it was watched while in sight. */
  seen = 0;
  /** Going backward in the frame just watched, however briefly. */
  back = false;
  private was: { x: number; y: number; body: number; depth: number; mode: string; upright: boolean; went: number; flap: number } | null = null;
  private run: Fault | null = null;
  private rush: Fault | null = null;
  private still: Fault | null = null;
  private wet: Fault | null = null;
  private time = 0;

  constructor(private readonly bird: Bird) {}

  /** After each step of `dt` seconds. */
  step(dt: number): void {
    const b = this.bird;
    this.time += dt;
    const was = this.was;
    // Out past the edge, down in a chimney or deep under water nobody sees it, and scripts put it where they need it.
    const seen = b.pos.x >= 0 && b.pos.x <= STAGE.width && b.pose.murk < 0.5 && b.rim === null;
    const mode = b.airborne ? 'air' : b.submerged || b.afloat ? 'water' : 'land';
    this.was = seen ? { x: b.pos.x, y: b.pos.y, body: b.pos.y + b.frame.cy, depth: b.depth, mode, upright: b.pose.rotation === 0, went: was ? b.pos.y + b.frame.cy - was.body : 0, flap: b.pose.flap } : null;
    this.back = false;
    if (!seen || !was) return this.end();
    this.seen += dt;
    const dx = b.pos.x - was.x;
    const dy = b.pos.y - was.y;
    const far = Math.hypot(dx, dy);
    const behavior = b.current ?? 'nothing';
    const fault = (kind: FaultKind, size = 0): Fault => ({ kind, behavior, at: this.time, seconds: 0, far: size / b.size });
    // Four times its top speed, and more than a hop.
    if (far > 4 * b.cruise * dt + b.size * 0.8) this.faults.push(fault('jump', far));

    const from = b.world.habitat.water?.from ?? Infinity;
    const went = this.was!.went, rise = Math.abs(went);
    if (mode !== was.mode && mode !== 'air' && was.mode !== 'air' && Math.min(b.pos.x, was.x) > from && Math.max(b.pos.y, was.y) > 0 && rise > POP * b.size * dt) this.faults.push(fault('pop', rise));
    if (mode === 'air' && was.y < 0 && was.x > from && dy > BURST * b.cruise * dt) this.faults.push(fault('pop', dy));
    // Off its feet or onto them, faster than it was going. Against bark or under a twig it swings about its feet instead.
    else if ((mode === 'air' ? was.mode === 'land' : mode === 'land' && was.mode === 'air') && b.pose.rotation === 0 && was.upright && Math.max(went - Math.max(0, was.went), Math.min(0, was.went) - went) > STEP * b.size * dt) this.faults.push(fault('pop', rise));

    const row = Math.abs(b.depth - was.depth);
    if (row > (mode === 'air' || was.mode === 'air' ? BURST * b.cruise : POP * b.size) * dt) this.faults.push(fault('pop', row));
    // Within a step of the shore it is still on the sand, and one that rests on the water for a moment (Bird.floats) sits on it.
    const sunk = mode === 'air' ? b.depth > 0.05 * b.size && b.pos.y < b.size : b.pos.y < 0.3 && b.pos.y > b.world.floorY(b.pos.x) + 0.04 * b.size;
    if (!b.ecology.swims && !b.floats && b.pos.x > from && sunk) {
      this.wet ??= fault('onwater');
      this.wet.seconds += dt;
    } else this.endWet();

    if (mode === 'water' && was.mode === 'water' && b.submerged && Math.abs(dx) > b.cruise * dt) {
      this.rush ??= fault('dash');
      this.rush.seconds += dt;
      this.rush.far += Math.abs(dx) / b.size;
    } else this.endRush();

    // Hanging in the wind or hovering, a bird drifts either way: only a real pace counts.
    this.back = was.mode === mode && -dx * b.pose.facing > (mode === 'air' ? Math.max(0.1 * b.cruise * dt, 0.25 * Math.abs(dy)) : 0.005 * b.size);
    if (this.back) {
      this.run ??= fault('backward');
      this.run.seconds += dt;
      this.run.far += Math.abs(dx) / b.size;
    } else this.endRun();

    // Down on the water after a plunge it is still in flight to the engine, but afloat to look at.
    const up = mode === 'air' && was.mode === 'air' && b.pos.y > Math.max(0, b.world.floorY(b.pos.x)) + 0.3 * b.size;
    if (up && (b.flight.hover < 0.2 || b.pose.wings === 'folded' || b.pose.flap === was.flap) && far < 0.02 * b.cruise * dt) (this.still ??= fault('stuck')).seconds += dt;
    else this.endStill();
  }

  /** Close what is still going on; call once after the last step. */
  end(): void {
    this.endRun();
    this.endRush();
    this.endStill();
    this.endWet();
  }

  private endRun() {
    if (this.run && this.run.seconds > TURN && this.run.far > 0.5) this.faults.push(this.run);
    this.run = null;
  }

  private endRush() {
    if (this.rush && this.rush.far > DASH) this.faults.push(this.rush);
    this.rush = null;
  }

  private endWet() {
    if (this.wet && this.wet.seconds > 0.1) this.faults.push(this.wet);
    this.wet = null;
  }

  private endStill() {
    if (this.still && this.still.seconds > STUCK) this.faults.push(this.still);
    this.still = null;
  }
}
