/**
 * Waterfowl: order Anseriformes, family Anatidae. Sixteen species in ten genera,
 * all swimmers. They split three ways by how they feed (dabbling, diving,
 * grazing), and the shared feeding routines live on Anatidae and read per-class
 * numbers, so a teal and a swan upend by the same code and look nothing alike.
 */
import { Bird, clamp, ease, LANE, MIN_GAP, rand } from '../core/Bird';
import type { Prey } from '../core/World';
import { LEDGE, reefTop } from '../core/food';
import type { BehaviorTable, DiveProfile, Ecology, FlightProfile, Formation, Look, Script, Taxon, Variants, Vec } from '../core/traits';

type Feeding = 'dabble' | 'dive' | 'graze';

/** Half the width and height of a flock in the air (see Anatidae.airSpread), for the ducks that fly in a tight bunch. */
export const TIGHT = { x: 9, y: 4.5 };

/** One dabbling duck's takeoff. */
export const SPRINGS_UP = {
  label: 'Take off from the water',
  needs: 'water' as const,
  cue: 'Springs almost straight up off the water with no run, wings smacking the surface on the first beat.',
};

/** How a flock of dabbling ducks takes off. Mallards, pintails and wigeon fly in loose groups, teal and shovelers in small tight bunches. */
export const SPRING_CUE = (flock: string) =>
  `The flock springs almost straight up off the water with no run, wings smacking the surface, and climbs away in a ${flock}.`;

// ============================================================= Anseriformes

export abstract class Anseriformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Anseriformes',
    common: 'Waterfowl',
    note: 'Ducks, geese and swans: broad flat bills with comb-like edges for straining food, webbed feet set well back, and dense waterproof down. They swim far better than they walk.',
  };

  static override ecology: Partial<Ecology> = { habitat: 'beach', perches: [], gait: 'walk', groundSpeed: 3, swims: true, posture: 0.12 };
  // Drakes and ganders are larger than females.
  static override look: Partial<Look> = { femaleSize: 0.92, beakShape: 'stout', legsTrail: false };
}

export abstract class Anatidae extends Anseriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Anatidae',
    common: 'Ducks, geese and swans',
    note: 'The only family of waterfowl in North America. The three ways of feeding sort it: dabblers tip up in the shallows, divers go under, geese and swans graze. Heavy bodies and short wings mean a run across the water before takeoff.',
  };
  static override ecology: Partial<Ecology> = { flockSize: 12 };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 14,
    power: 0.45,
    agility: 0.4,
    braking: 0.3,
    glide: 0.5,
    flapRate: 5,
    flapDuty: 1,
  };

  static override look: Partial<Look> = {
    build: 0.75,
    neckLength: 0.3,
    legLength: 0.1,
    tailLength: 0.2,
    wingSpan: 1.6,
    headSize: 0.55,
    beakShape: 'flat',
    beakLength: 1,
  };

  static override behaviors: BehaviorTable<Anatidae> = {
    forage: {
      eats: { beach: 'eelgrass', yard: 'grass' },
      label: 'Feed',
      cue: 'The way it feeds sorts the family. Tail-up with the head under, bobbing on the surface: a dabbler. Bill-first dive and a long wait: a diver. Walking and cropping like a lawnmower: a goose or swan.',
    },
    takeoffRun: {
      label: 'Take off from the water',
      needs: 'water',
      cue: 'Patters along the surface, flapping hard, before it lifts.',
    },
  };

  /** How its flock flies off in formation (see flyInFormation). */
  protected formation: Formation = { height: 16 };

  /** Off in formation, calling, and back across the whole scene. Listed by the geese and swans. */
  *flyInFormation(): Script {
    const f = this.flock;
    // Sent off again while some are still in the air, they have no need to get ready.
    const signal = f?.birds.some((b) => b.airborne) ? undefined : this.formation.signal;
    if (f && signal) {
      // In a row, room for the front bird to run ahead of it.
      const go = this.world.time + 5;
      const { dir, lo, hi } = this.runway(f);
      const run = 0.7 * this.runUp;
      const spot = this.rowSpot(dir > 0 ? lo : lo + run, dir > 0 ? hi - run : hi, f.gap / this.size);
      yield* this.settle();
      yield* this.moveOnGround(spot.x, 1.5, true);
      this.pose.facing = dir;
      yield* this.signalLeaving(signal, go);
    }
    yield* this.travelInFormation(['up', 'back'], { ...this.formation, signal });
  }

  /** Its number among the flock's lookouts: they look round by turns, those with one number, then the next. */
  protected lookoutTurn(): number {
    return this.flock?.station(this).rank ?? 0;
  }

  /** One in this many of a flock feeding with lookouts looks round at any time. */
  protected lookouts = 4;
  /** Whether a flock feeds noisily, the birds looking up calling. */
  protected clamors = false;

  /**
   * Feed with the flock, some of the birds (see lookouts) at a time breaking off to look round with the neck stretched up, by
   * turns: the first as soon as they are at the food, and again as the last look before it ends. Listed by the geese.
   */
  *feedWithLookouts(): Script {
    const TURN = 3;
    const TURNS = 5;
    const start = this.world.time + 2;
    const group = this.lookoutTurn() % this.lookouts;
    const end = start + TURNS * TURN;
    const rest = this.restingPose();
    const ashore = this.mealRange(true);
    if (ashore) {
      // A row over the food, a neck's reach past either end of it, and on foot exactly to its place.
      const reach = this.groundReach;
      const box = this.box?.x ?? [-Infinity, Infinity];
      const spot = this.rowSpot(Math.max(this.world.clampLand(ashore[0] - reach), box[0]), Math.min(this.world.clampLand(ashore[1] + reach), box[1]), 0.5, undefined, (ashore[0] + ashore[1]) / 2);
      // Three deep: the birds at one depth stand a body length and more apart, and a lookout shows over those in front.
      this.depthTo = this.rowDepth(this.placeIn());
      yield* this.travelTo({ x: spot.x, y: 0 });
      yield* this.moveOnGround(spot.x, 1, true);
      this.pose.facing = spot.x > (ashore[0] + ashore[1]) / 2 ? -1 : 1;
    } else yield* this.toWater();
    const feed = function* (this: Anatidae, until: number): Script {
      // Tipping up takes a few seconds: not again just before its turn to look.
      while (this.world.time < until - (ashore ? 0 : 1.5)) yield* ashore ? this.crop(1, { apart: 0.9, until }) : this.tipUp(1);
    };
    // Until a little into the next group's turn, so someone is always up.
    const look = function* (this: Anatidae, until: number): Script {
      yield* this.settle();
      if (this.clamors) this.say(this.ecology.call, until - this.world.time);
      yield* this.poseTo({ ...rest, neck: rest.neck + 0.35, neckExt: rest.neckExt + 0.3, head: 0 }, 0.3);
      const left = Math.max(2, until - this.world.time);
      const done = this.world.time + left;
      // A look to one side lasts up to a second: the last one ends on time.
      yield* this.alongside(this.lookAround(left - 1), () => {
        if (this.clamors) this.pose.beakOpen = 0.5 + 0.5 * Math.sin(this.world.time * 20);
      });
      this.pose.beakOpen = 0;
      yield* this.wait(done - this.world.time);
    };
    for (let t = group; ; t += this.lookouts) {
      if (t) yield* feed.call(this, t < TURNS ? start + t * TURN : end - 0.5);
      if (t >= TURNS) break;
      yield* look.call(this, Math.min(end, start + (t + 1) * TURN + 0.6));
      if (t === TURNS - 1) break;
    }
    // All in the same step, the heads of those feeding still low.
    yield* this.wait(end - this.world.time);
  }

  /**
   * Dives in waves, each from the same row over the food: the bird that goes first, then the rest in order of how far they are from it, and a bird at
   * the edge of the flock may stay up, or one keeps watch till the rest are done (`sentry`). Only the first bird goes after the one hidden animal the scene draws; the
   * rest dive for what is about. Listed by the diving ducks.
   */
  *diveTogether(): Script {
    const f = this.flock;
    const start = this.world.time + 2.5;
    yield* this.toWater();
    if (!f) return yield* this.diveBout();
    const [lo, hi] = this.world.swimRange()!;
    // Beside the deeper food as well as over it, for room; as far apart for a hen as for a drake.
    const row = this.rowSpot(Math.max(lo, this.deepEnough - 0.5 * this.size, this.box?.x[0] ?? 0), Math.min(hi, this.box?.x[1] ?? hi), (0.5 * f.lead.size) / this.size);
    const first = f.birds.find((b) => f.station(b).rank === 0) ?? f.lead;
    yield* this.wait(Math.max(0, start - this.world.time) + Math.abs(this.pos.x - first.pos.x) * 0.06);
    if (this.sentry) {
      // The clock picks the bird, another each time.
      if (f.birds[Math.floor(start * 10) % f.birds.length] === this && Math.random() < this.sentry) {
        const rest = this.restingPose();
        yield* this.poseTo({ neck: rest.neck + 0.15, neckExt: rest.neckExt + 0.3 }, 0.3);
        while (f.birds.some((b) => b !== this && b.current === this.current)) yield* this.lookAround(1);
        yield* this.relax();
      } else yield* this.diveBout();
      return;
    }
    const xs = f.birds.map((b) => b.pos.x);
    if ((this.pos.x === Math.min(...xs) || this.pos.x === Math.max(...xs)) && Math.random() < 0.5) return yield* this.lookAround(rand(3, 5));
    for (let i = 0; i < this.diveCount; i++) {
      if (i) {
        // Back to its place in the raft, over food deep enough to go under for, and down again with the others.
        yield* this.swimAcross(row.x, -2 * LANE * f.lead.size * (this.placeIn() % 2), 1.5);
        yield* this.waitUntil(start + i * (this.diveTime + Math.max(this.diveRest, 5)) + Math.abs(row.x - row.center) * 0.06);
      }
      yield* this.dive();
    }
  }

  /** Dabblers and grazers loaf and feed ashore as well as on the water; divers keep to the water. */
  override get crossesShore(): boolean {
    return this.feeding !== 'dive';
  }

  /** What forage() does. */
  protected feeding: Feeding = 'dabble';
  /** Whether it has to run along the water to take off, and so flies from the water back to it: the heavy diving ducks. */
  protected get pattersOff(): boolean {
    return this.feeding === 'dive' && !this.springUp;
  }
  /** How often one bird of a small flock diving together stays up to keep watch (see diveTogether). */
  protected sentry = 0;
  protected diveTime = 2;
  protected diveSpan = 8;
  /** Forward jump into a dive, in stage units. */
  protected diveLeap = 0;
  protected diveCount = 3;
  /** Seconds it rests on the surface between dives. */
  protected diveRest = 0;
  /** Seconds spent looking underwater, face down, before each dive. */
  protected lookFirst = 0;
  /** How far it swims with the face under while it looks before a dive. */
  protected lookSwim = 0;
  /** Half the width and height of the flock in the air after it springs up: a loose group (see TIGHT). */
  protected airSpread: Vec = { x: 16, y: 7.5 };

  /**
   * Ducks off the water: dabblers spring up one just after another; diving ducks draw together a way out from the shore
   * and patter off in toward it, the front bird first. Then on climbing as they go away across the scene and back
   * over it, then round and down on the water again, or to food elsewhere (a wigeon's grass) if that is where they are
   * bound. From the land they go as other flocks do.
   */
  override *flyTogether(): Script {
    const f = this.flock;
    const wet = this.world.swimRange();
    const runs = this.pattersOff;
    if (!f || !(this.springUp || runs) || !wet || f.birds.filter((b) => b.afloat).length * 2 < f.birds.length) return yield* super.flyTogether();
    let from = { x: f.center().x, y: 0.5 * this.springUp * f.lead.size };
    let at = this.world.time + 0.3;
    const rank = this.placeIn();
    // Where each comes down: a row, in the order they are in now. Diving ducks go where the flock's plan has them, always
    // on the water, so that their room moves about it and takes in food at either end.
    const planned = f.foodBound || runs;
    let dest = planned ? f.destination(this) : null;
    if (!dest) {
      f.moveTo((wet[0] + wet[1]) / 2);
      const [lo, hi] = this.box!.x;
      dest = { x: this.rowSpot(Math.max(lo, wet[0]), Math.min(hi, wet[1]), f.gap / this.size, undefined, (wet[0] + wet[1]) / 2).x, y: 0 };
    }
    // The front bird first, so none has to pass through one still rising.
    const turn = (rank * 0.6) / f.birds.length + rand(0, 0.03);
    const away = { x: 22, y: 27 };
    if (runs) {
      const GATHER = 2.5;
      const secs = 0.25 + 0.08 * this.runUp;
      const size = Math.max(...f.birds.map((b) => b.size));
      const row = this.rowSpot(wet[0] + this.runUp, 95, (0.35 * size) / this.size, undefined, 95);
      // In three lanes (see LANE), so that a big flock in a short row still shows bird by bird.
      const go = this.world.time + GATHER + turn;
      if (this.afloat) {
        const depth = -LANE * size * (2 - (rank % 3));
        const dist = Math.hypot(row.x - this.pos.x, depth - this.depth);
        yield* this.swimAcross(row.x, depth, Math.max(0.6, dist / ((GATHER - 0.3) * this.ecology.groundSpeed)));
        this.pose.facing = -1;
        yield* this.waitUntil(go);
        // Into one row again as it runs, so none is right behind another in the air.
        this.depthTo = 0;
        yield* this.runOff(Math.max(wet[0], this.pos.x - this.runUp), secs, { pitch: 0.25 });
      } else yield* this.wait(go + secs - this.world.time); // One ashore lifts off as the others do.
      // The course they fall in with is already moving at about the speed of the run as they lift.
      at = go - turn + secs - 0.3;
      from = { x: row.center - this.runUp, y: 0.5 };
    } else yield* this.wait(turn);
    if (!this.airborne) yield* this.takeOff(away);
    // The last leg heads for where they come down, and stops halfway.
    const last = dest.x < 50 ? [{ x: 24, y: 6 }] : [{ x: 24, y: 32 }, { x: 80, y: 6 }];
    // The turn runs through the flock front to back, so that at no moment most of them are edge-on; quicker in a fast
    // flier, which would otherwise fold up on itself.
    yield* this.wheelThrough([away, { x: 78, y: 37 }, ...last], { speed: 0.75, spread: this.airSpread, ripple: 0.045 * this.airSpread.x * Math.min(1, 16 / this.flight.cruiseSpeed), joins: { at, from, rank }, levels: runs });
    if (planned) f.depart();
    yield* this.flyTo(dest, { ease: true });
    yield* this.relax();
  }

  /** A diving duck flies from the water back to the water; the rest also come down ashore. */
  override *fly(): Script {
    if (this.feeding !== 'dive' || !this.world.swimRange()) return yield* super.fly();
    yield* this.offAndBack(this.runUp, { pitch: 0.25 }, { height: 1.2, ease: true });
  }

  override *forage(): Script {
    if (this.feeding === 'dive') yield* this.diveBout();
    else if (this.feeding === 'graze') yield* this.grazeOnLand();
    else yield* this.tipUp();
  }

  *takeoffRun(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    if (!this.afloat) yield* this.travelTo({ x: water.from + rand(8, 30), y: 0 });
    if (!this.afloat) return;
    if (this.springUp) {
      const dir = this.pos.x < 75 ? 1 : -1;
      this.pose.facing = dir;
      yield* this.flyTo({ x: this.within(this.pos.x + dir * 8, 2), y: 2 * this.size }, { land: false });
      return yield* this.toWater();
    }
    // A short round: over the edge of the beach and back.
    yield* this.offAndBack(this.runUp, { pitch: 0.25 }, { out: 34, ease: true });
  }

  protected *diveBout(): Script {
    if (!this.world.habitat.water) return;
    yield* this.toWater();
    for (let i = 0; i < this.diveCount; i++) {
      yield* this.dive();
      if (this.diveRest && i < this.diveCount - 1) yield* this.lookAround(this.diveRest);
    }
  }

  /** One dive for food, and what it brought up swallowed. */
  private *dive(): Script {
    yield* this.beforeDive();
    const m = this.mealRange();
    const dir = m ? ((m[0] + m[1]) / 2 > this.pos.x ? 1 : -1) : this.pos.x > 80 ? -1 : this.pos.x < 68 ? 1 : Math.random() < 0.5 ? -1 : 1;
    yield* this.diveUnder(this.diveTime, dir * Math.min(this.diveSpan * rand(0.7, 1.1), m ? Math.abs((m[0] + m[1]) / 2 - this.pos.x) + 4 : Infinity), this.diveLeap);
    if (this.pose.carry) yield* this.swallow();
  }

  /**
   * A drake displays to one hen on the water: this bird or, if it is a hen, one that comes to her. The other of the two is the
   * nearest flockmate with nothing to do or, alone, one that swims in from the edge of the scene (with the hen at `at` or
   * farther out) and off again when it is over. `near` is body lengths between them. `display` runs on the drake, given
   * the hen's x, how fast to swim up to her, and whether she is there yet. In a flock she first swims out to where there are
   * `room` body lengths of water on either side of her.
   */
  protected *courtHen(display: (drake: this, hen: number, speed?: number, here?: () => boolean) => Script, near: number, { at = 88, room = 0 } = {}): Script {
    const range = this.world.swimRange();
    if (!range) return;
    yield* this.toWater();
    const his = this.variant === 'adult';
    const far = (b: Bird) => Math.abs(b.pos.x - this.pos.x);
    const [lo, hi] = [range[0] + room * this.size, range[1] - room * this.size];
    if (this.flock) {
      const mate = this.flock.birds.filter((b) => b.variant === (his ? 'female' : 'adult') && b.current === null && b.afloat).sort((a, b) => far(a) - far(b))[0] as this | undefined;
      if (!mate) return yield* this.lookAround(1);
      const [drake, hen] = his ? [this, mate] : [mate, this];
      const free = clamp(hen.pos.x, lo, hi);
      const x = free === hen.pos.x ? free : hen.clearWater(free);
      const shows = display(drake, x, undefined, () => Math.abs(hen.pos.x - x) < 0.5);
      this.enlist(mate, his ? mate.watch(this, x) : shows);
      return yield* his ? shows : this.watch(mate, x);
    }
    // Alone, the other swims in from the edge of the scene, and off again when it is over.
    const beside = near * this.size;
    const hers = his ? clamp(this.pos.x + beside, at, hi) : clamp(this.pos.x, lo, Math.min(hi, range[1] - beside));
    const [mate] = this.joinedBy(1, (b) => (his ? b.swimAcross(hers, 0, 3.6) : display(b, hers, 3.6)), { variants: [his ? 'female' : 'adult'], swim: true });
    if (his) yield* display(this, hers, 2.4, () => Math.abs(mate.pos.x - hers) < 0.1);
    else {
      yield* this.moveOnGround(hers);
      yield* this.watch(mate);
    }
    // Out behind this one, if it is in the way.
    if (mate.pos.x < this.pos.x) mate.depthTo = -2 * LANE * this.size;
    yield* this.partyLeaves(undefined, { swim: true });
  }

  /** Keeps her place, at `x`, until `drake` is done. */
  private *watch(drake: this, x = this.pos.x): Script {
    const { current } = this;
    yield* this.swimAcross(x, this.depth, 2);
    while (drake.current === current) yield;
    yield* this.relax();
  }

  /**
   * A drake's way up to the hen at x `hen`, to `near` body lengths from her, facing her: on the side he is on, or the other
   * if there is no room there, or less than `beyond` body lengths of water past her. Returns the side.
   */
  protected *swimBeside(hen: number, near: number, speed: number, beyond = 0): Script<1 | -1> {
    const [lo, hi] = this.world.swimRange()!;
    const fits = (s: number) => hen + s * near * this.size >= lo && hen + s * near * this.size <= hi && (s > 0 ? hen - lo : hi - hen) >= beyond * this.size;
    let side: 1 | -1 = this.pos.x < hen ? -1 : 1;
    if (!fits(side)) side = fits(-side) ? (-side as 1 | -1) : hen - lo > hi - hen ? 1 : -1;
    let x = clamp(hen + side * near * this.size, lo, hi);
    // In a flock, a little nearer or farther if another bird is in that place; with no clear place near it, in a lane farther out, behind the rest.
    const free = this.flock ? this.clearWater(x) : x;
    if (Math.abs(free - x) < 0.35 * this.size) x = free;
    yield* this.swimAcross(x, x === free ? 0 : -2 * LANE * this.size, speed);
    this.pose.facing = -side as 1 | -1;
    return side;
  }

  /**
   * Courting on the water: the drakes swim in from both sides round a hen in the middle of the flock and face her, and
   * each gives `display` `rounds` times, one starting every `step` seconds. The other hens keep to the outside.
   * Returns the hen in the middle and this drake's number (-1: a hen).
   */
  protected *crowdRound(display: () => Script, rounds = 3, step = 0.9): Script<{ hen?: Bird; drake: number }> {
    const wet = this.world.swimRange();
    if (!wet) return { drake: -1 };
    // Every bird works out the same places, before any of them moves.
    const birds = [...this.group].sort((p, q) => p.pos.x - q.pos.x);
    const drakes = birds.filter((b) => b.variant === 'adult');
    const hens = birds.filter((b) => b.variant !== 'adult');
    const hen = hens[Math.floor(hens.length / 2)];
    const who = { hen, drake: drakes.indexOf(this) };
    const size = Math.max(...birds.map((b) => b.size));
    const start = this.world.time;
    const mid = (wet[0] + wet[1]) / 2;
    if (this.flock?.lead === this) this.flock.moveTo(mid);
    yield* this.toWater();
    const GATHER = 3.5;
    const cycle = Math.max(3.6, step * drakes.length);
    const until = (t: number) => this.waitUntil(start + t);
    // Places outward from the hen: the drakes close in, by turns in the lane in front of hers and the one behind it. The
    // other hens are out at the ends, clear of them, in hers.
    const [d, h] = [Math.floor(drakes.length / 2), hens.indexOf(hen)];
    const edge = Math.min(1.95, (wet[1] - wet[0]) / 2 / size);
    const place = () => {
      if (this === hen) return { x: 0, lane: 1 };
      if (this.variant === 'adult') {
        const i = drakes.indexOf(this);
        const [side, k] = i < d ? [-1, d - 1 - i] : [1, i - d];
        return { x: side * (0.6 + 0.3 * k), lane: (k + (side > 0 ? 1 : 0)) % 2 ? 2 : 0 };
      }
      const i = hens.indexOf(this);
      return { x: i < h ? 0.36 * i - edge : edge - 0.36 * (hens.length - 1 - i), lane: 1 };
    };
    const to = place();
    const side = to.x < 0 ? -1 : 1;
    const depth = -to.lane * LANE * size;
    // Into its lane first, then along it, all arriving together: those in one lane keep their order, so none swims through another.
    yield* this.swimAcross(this.pos.x, depth, 1);
    yield* until(0.9);
    const x = mid + to.x * size;
    yield* this.swimAcross(x, depth, Math.max(0.1, Math.abs(x - this.pos.x) / 2.4 / this.ecology.groundSpeed));
    const end = GATHER + rounds * cycle + 1;
    if (this.variant !== 'adult') {
      // She turns from one side to the other; the rest look about.
      while (this.world.time < start + end - 1) {
        yield* this.lookAround(rand(1.5, 3));
        if (this === hen) this.pose.facing = this.pose.facing === 1 ? -1 : 1;
      }
      yield* this.relax();
      return who;
    }
    this.pose.facing = -side as 1 | -1;
    for (let i = 0; i < rounds; i++) {
      yield* until(GATHER + i * cycle + drakes.indexOf(this) * step);
      yield* display();
    }
    yield* until(end);
    return who;
  }

  /** Runs just before each dive. Face-down looking by default; with `lookSwim`, it swims that far while it looks. */
  protected *beforeDive(): Script {
    if (this.lookFirst <= 0) return;
    // Eyes and all under, not just the bill; so not in the last of the shallows, where its head would touch the ground.
    const near = (this.world.swimRange()?.[0] ?? 0) + 1.3;
    if (this.pos.x < near) yield* this.moveOnGround(near);
    yield* this.poseTo({ neck: -0.95, head: -1.25, pitch: -0.18 }, 0.25);
    if (this.lookSwim > 0) {
      const range = this.world.swimRange();
      const m = this.mealRange() ?? range;
      if (m && range) {
        // Toward the middle of the food, so it dives on ahead the way it faces.
        const mid = (m[0] + m[1]) / 2;
        const dir = Math.abs(mid - this.pos.x) > 1 ? Math.sign(mid - this.pos.x) : this.pos.x - this.lookSwim > near && Math.random() < 0.5 ? -1 : 1;
        yield* this.moveOnGround(clamp(this.pos.x + dir * this.lookSwim, Math.max(m[0], near), Math.min(m[1], range[1])), 0.6);
      }
    }
    yield* this.wait(this.lookFirst);
  }

}

// ================================================================== Dabblers

export abstract class Anas extends Anatidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Anas',
    common: 'Dabbling ducks',
    note: 'Surface feeders. Their legs sit near the middle of the body, so they walk and climb out easily, and their wings lift them straight off the water. A bright speculum on the wing is common.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.6, agility: 0.55 };

  static override behaviors: BehaviorTable<Anas> = {
    forage: {
      label: 'Dabble and tip up',
      cue: 'Stern in the air, head and neck under, feet paddling to hold position while it pulls up seeds, weed and small snails from the bottom. It reaches only as far as its neck allows: a short-necked teal feeds in a few inches of water. Most diving ducks go right under instead.',
    },
    flyTogether: {
      label: 'Spring up together',
      cue: SPRING_CUE('loose group'),
    },
    takeoffRun: SPRINGS_UP,
    courtGroup: {
      label: 'Court in a group',
      needs: 'water',
      cue: 'From fall into winter, several drakes gather round the hens and display together: a sudden rear-up that flicks a spray of water off the bill with a sharp whistle, and a pose with head and tail raised high.',
      flock: true,
    },
  };

  protected override springUp = 1;
  protected override twoLanes = true;

  /** Bottoms straight up, whatever the length of the neck. */
  protected override get tipAngle(): number {
    return 1.4;
  }

  override *forage(): Script {
    yield* this.tipUp(3, true);
  }

  /** In a flock it waits until there is a place free to tip up in. */
  protected override outOfBox(key: string): boolean {
    const bed = this.world.site('eelgrass');
    return super.outOfBox(key) || (key === 'forage' && !!this.flock?.on && !!bed && !this.freePlace(this.tipPlaces(bed.x)));
  }


  /**
   * The hens in a row, swimming to and fro with the neck stretched low by turns, and the drakes on a ring round them: past
   * the hens in front, round the end and back behind them (see depth). They stop three times, each in a gap of the hens' row,
   * and display toward a hen one after another.
   */
  *courtGroup(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    // Every bird works out the same places, before any of them moves.
    const drake = this.variant === 'adult';
    const birds = [...this.group].sort((p, q) => p.pos.x - q.pos.x);
    const mine = birds.filter((b) => (b.variant === 'adult') === drake);
    const hens = drake ? birds.length - mine.length : mine.length;
    const size = Math.max(...birds.map((b) => b.size));
    const box = this.box?.x ?? [0, 100];
    const [lo, hi] = [Math.max(water.from + 5, box[0]), Math.min(95, box[1])];
    const mid = (lo + hi) / 2;
    const wide = (hi - lo) / 2;
    const lane = LANE * size;
    // Everyone's place along the water when the drakes stop, evenly spaced over it, the hens' spread among the drakes'.
    const across = birds.map((_, k) => (birds.length > 1 ? (2 * k) / (birds.length - 1) - 1 : 0));
    const hensAt = Array.from({ length: hens }, (_, k) => across[Math.floor(((k + 0.5) * birds.length) / hens)]);
    // The ring: out in the front and back lanes well before it comes to the end of the hens' row.
    const steep = 1.4 / Math.sin(Math.acos(Math.min(0.9, Math.max(0, ...hensAt))));
    const ring = (a: number) => ({ x: mid + wide * Math.cos(a), depth: -lane - lane * clamp(steep * Math.sin(a), -1, 1) });
    const j = mine.indexOf(this);
    const start = this.world.time;
    // One drake starts to display every `STEP` seconds, so no more than two are at it at once.
    const drakes = birds.length - hens;
    const STEP = 0.8;
    const [GATHER, SHOW, SWIM] = [3, 2 + STEP * (drakes - 1), 4.5];
    yield* this.toWater();
    const p = this.pose;
    if (!drake) {
      const slot = mid + wide * hensAt[j];
      // As far as leaves her clear of the drakes on either side.
      const roam = clamp((2 * wide) / (birds.length - 1) - 0.27 * size, 0.05 * size, 0.25 * size);
      yield* this.swimAcross(slot, -lane, 2);
      const end = start + GATHER + 3 * SHOW + 2 * SWIM;
      const from = this.world.time;
      const rest = this.restingPose();
      while (this.world.time < end) {
        const dt = yield;
        const t = this.world.time - from;
        // To and fro with the row; every other hen low, then the rest, so no neck is stretched over the next hen's back for long.
        const x = slot + roam * Math.sin(0.9 * t) * Math.min(1, t);
        if (Math.abs(x - this.pos.x) > 0.01) p.facing = x > this.pos.x ? 1 : -1;
        this.pos.x = x;
        p.stride = Math.sin(t * 5);
        const low = (t + (j % 2) * 4) % 8 < 4.4;
        const k = Math.min(1, 6 * dt);
        p.pitch += ((low ? 0 : rest.pitch) - p.pitch) * k;
        p.neck += ((low ? 0 : rest.neck) - p.neck) * k;
        p.neckExt += ((low ? 1.4 : 1) - p.neckExt) * k;
        // Nodding back and forth as she goes.
        p.headThrust = low ? 0.35 * Math.sin(t * 9) : 0;
      }
      p.stride = p.headThrust = 0;
      return yield* this.relax(0.4);
    }
    // Their places as angles on the ring, in front of the hens and behind them by turns, taken in the order the drakes are in.
    const angles = across.filter((u) => !hensAt.includes(u)).map((u, i) => (i % 2 ? 2 * Math.PI - Math.acos(u) : (u < 0 && i === 0 ? 0 : 2 * Math.PI) + Math.acos(u)));
    const round = [...angles].sort((a, b) => a - b);
    let k = round.indexOf(angles[j]);
    const stop = (n: number) => round[n % drakes] + 2 * Math.PI * Math.floor(n / drakes);
    let at = stop(k);
    const turn = Math.max(1, Math.round(drakes * 0.4));
    const first = ring(at);
    yield* this.swimAcross(first.x, first.depth, 2);
    for (let i = 0; i < 3; i++) {
      yield* this.wait(Math.max(0, start + GATHER + i * (SHOW + SWIM) + STEP * (k % drakes) - this.world.time) + rand(0, 0.2));
      p.facing = this.towardHen();
      yield* (i + j) % 2 ? this.headUpTailUp() : this.gruntWhistle();
      yield* this.waitUntil(start + GATHER + i * (SHOW + SWIM) + SHOW);
      if (i === 2) break;
      const a0 = at;
      at = stop((k += turn));
      const x0 = this.pos.x;
      let gone = 0;
      yield* this.tween(SWIM, (t) => {
        const q = ring(a0 + (at - a0) * t);
        if (Math.abs(q.x - this.pos.x) > 0.02) p.facing = q.x > this.pos.x ? 1 : -1;
        gone += Math.abs(q.x - this.pos.x);
        this.pos.x = q.x;
        this.depth = this.depthTo = q.depth;
        p.stride = Math.sin((gone * 2 * Math.PI) / this.size + x0);
      });
      p.stride = 0;
    }
    yield* this.relax();
  }

  /** The way a drake turns to display: toward a hen ahead of him, and away from the nearest drake he would splash. */
  private towardHen(): 1 | -1 {
    const clear = ([1, -1] as const).map((dir) => {
      const ahead = (drakes: boolean) =>
        Math.min(Infinity, ...this.group.filter((b) => b !== this && (b.variant === 'adult') === drakes).map((b) => (b.pos.x - this.pos.x) * dir).filter((d) => d > 0.2 * this.size));
      return ahead(false) < 2 * this.size ? Math.min(100, ahead(true)) : -1;
    });
    return clear[0] === clear[1] ? this.pose.facing : clear[0] > clear[1] ? 1 : -1;
  }

  /** Bill dipped, a sudden rear-up that flicks water off it the way the bird faces, then a grunt as it settles. */
  protected *gruntWhistle(): Script {
    const rest = this.restingPose();
    yield* this.poseTo({ pitch: -0.15, neck: rest.neck - 0.9, head: -1.2 }, 0.2);
    yield* this.poseTo({ pitch: 0.95, neck: 1.5, head: -0.5 }, 0.2);
    const bill = this.billTip();
    this.world.burst('splash', bill.x, bill.y - this.depth, 7, this.pose.facing);
    this.say('a sharp whistle', 0.7);
    yield* this.wait(0.35);
    yield* this.relax(0.4);
    this.say('a low grunt', 0.8);
    yield* this.wait(0.8);
  }

  private *headUpTailUp(): Script {
    yield* this.poseTo({ pitch: 0.1, neck: 1.6, neckExt: 1.9, head: 0.35, tailAngle: 1.35, hunch: 1 }, 0.2);
    this.say('a sharp call', 0.8);
    yield* this.wait(0.8);
    yield* this.relax(0.3);
  }
}

export class Mallard extends Anas {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Anas platyrhynchos',
    common: 'Mallard',
    note: 'Drake: green head, white collar, chestnut breast, yellow bill, curled black tail feathers. Hen: mottled brown with an orange bill. Along the shore of Discovery Bay and the Gardiner Beach creek mouth all year, often tame. From fall into spring, groups of drakes court the hens together, and a flock springs almost straight up off the water.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'QUACK, quack-quack-quack (the hen); the drake gives a soft rhaeb',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { flapRate: 5, cruiseSpeed: 15 };

  static override behaviors: BehaviorTable<Mallard> = {
    courtGroup: {
      label: 'Court in a group',
      needs: 'water',
      cue: 'From fall into spring, four or five drakes swim round the hens and display. Each dips his bill, rears up with a whistle and flicks a spray of water toward a hen, then grunts as he settles, or jerks his head and tail up high with a sharp call. A hen eggs them on, swimming with her neck stretched low over the water.',
      flock: true,
    },
  };

  static override look: Partial<Look> = {
    length: 0.58,
    build: 0.8,
    tailCock: 0.35,
    head: '#1f6a42',
    neck: '#f4f4f0',
    breast: '#6b3a2a',
    body: '#a9a49a',
    belly: '#c9c5bc',
    wing: '#8b8478',
    wingBar: '#2a4a9a',
    tail: '#2a2a2a',
    beak: '#dcc02a',
    legs: '#e07a2a',
  };
  static override variants: Variants = {
    // The hen: mottled brown with a dark line through the eye and an orange bill with a dark saddle. The blue speculum is the same.
    female: { head: '#8a6a4a', neck: undefined, breast: undefined, body: '#8a6a48', belly: '#a68a68', wing: '#7a6650', tail: '#8a7258', eyeLine: '#3a2a1e', spots: '#4e3a28', beak: '#d0782a', tailCock: 0.15 },
  };
}

export class NorthernPintail extends Anas {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Anas acuta',
    common: 'Northern Pintail',
    note: 'Slim and long-necked. The drake has a chocolate head, a white stripe up the neck and a needle-like central tail. Scarce winter visitor on Discovery Bay, more often seen in the fields and sloughs toward Dungeness. Winter flocks gather in the open fields and sloughs, where groups of drakes court the hens together.',
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 10,
    call: 'prrip, prrip (the drake’s soft double whistle); the hen gives a weak quack',
    presence: [2, 2, 1, 1, 0, 0, 0, 0, 1, 1, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 16, flapRate: 5.5, agility: 0.6 };

  static override look: Partial<Look> = {
    length: 0.66,
    build: 0.6,
    neckLength: 0.42,
    tailLength: 0.4,
    tailShape: 'pointed',
    head: '#6e4c38',
    neck: '#f6f6f2',
    throat: '#f6f6f2',
    breast: '#f6f6f2',
    body: '#a8a8a2',
    belly: '#f2f2ee',
    wing: '#8d8a82',
    wingBar: '#7a5a2a',
    tail: '#1f1f1f',
    beak: '#5a6a78',
    legs: '#6b7480',
  };
  static override variants: Variants = {
    // The hen: plain buffy-brown head, mottled brown body, gray bill and a shorter pointed tail.
    female: { head: '#8a6e52', neck: undefined, throat: undefined, breast: undefined, body: '#8e7356', belly: '#cdb99a', wing: '#7a6650', wingBar: '#6e5a42', tail: '#7a6248', spots: '#4e3a28', beak: '#3a3e44', tailLength: 0.25 },
  };

  static override behaviors: BehaviorTable<NorthernPintail> = {
    forage: {
      label: 'Dabble and tip up',
      cue: 'Tail up, head and long neck straight down, it feels for seeds and weed in the mud on the bottom, feet paddling to hold its place. The long neck reaches down to food a short-necked teal can’t.',
    },
    courtGroup: {
      label: 'Court in a group',
      needs: 'water',
      cue: 'From winter into spring, several drakes crowd round one hen, whistling and displaying. When she flies, they go after her.',
      flock: true,
    },
  };

  protected override reach = 1.6;

  /**
   * All round one hen. When she flies, the drakes go after her: each along the way she went a moment before, a little farther
   * behind than the last, and down behind her in two lanes (see depth).
   */
  override *courtGroup(): Script {
    const { hen, drake } = yield* this.crowdRound(() => this.gruntWhistle(), 2);
    if (!hen || (this !== hen && drake < 0)) return;
    const home = hen.pos.x;
    // They come down on the side with fewer of the other hens, who have not moved.
    const others = this.group.filter((b) => b !== hen && b.variant !== 'adult');
    const way = others.filter((b) => b.pos.x > home).length * 2 > others.length ? -1 : 1;
    if (this === hen) {
      this.flock?.moveTo(78, 8); // Room in the air over the water too.
      for (const [x, y] of [[15, 7.5], [0, 8.5], [-15, 7], [0, 8], [15, 7.5]]) yield* this.flyTo({ x: 78 + way * x, y }, { land: false, speed: 0.6 });
      // Low before she gets there, so she doesn't fly past.
      yield* this.flyTo({ x: home + way * 8, y: 4.5 }, { land: false, speed: 0.6 });
      yield* this.flyTo({ x: home, y: 0 }, { ease: true, speed: 0.6 });
      return yield* this.relax();
    }
    const size = Math.max(...this.group.map((b) => b.size));
    const trail: Vec[] = [];
    const lag = 0.15 + 0.1 * drake;
    const keep = () => void (hen.airborne && trail.push({ x: hen.pos.x, y: hen.pos.y }));
    while (!hen.airborne && hen.current === this.current) yield;
    yield* this.alongside(this.wait(lag), keep);
    this.depthTo = -LANE * size * (drake % 2 ? 2 : 0);
    yield* this.alongside(this.takeOff({ x: hen.pos.x, y: 8 }), keep);
    // Neighbors in the line fly at two heights, those bound for the far lane (drawn higher already) above the others.
    const over = drake % 2 ? 0.3 * size : 0;
    let gap: Vec | null = null;
    for (let t = 0; hen.airborne; ) {
      const dt: number = yield;
      t += dt;
      keep();
      this.airTime += dt;
      const p = trail[Math.max(0, trail.length - 1 - Math.round(lag / dt))];
      gap ??= { x: this.pos.x - p.x, y: this.pos.y - p.y - over };
      const left = 1 - ease(Math.min(1, t));
      this.follow({ x: p.x + gap.x * left, y: p.y + over + gap.y * left }, dt, { turn: 9 });
    }
    const x = home + way * size * (0.6 + 0.42 * Math.floor(drake / 2));
    yield* this.flyTo({ x, y: 0 }, { ease: true, speed: 0.6 });
    this.pose.facing = -way as 1 | -1;
    yield* this.relax();
  }
}

export class GreenWingedTeal extends Anas {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Anas crecca',
    common: 'Green-winged Teal',
    note: 'The smallest dabbler. The drake has a chestnut head with a green eye patch, a vertical white bar on the shoulder and a buff patch under the tail. Small groups on the creek mouth and sheltered shore at Gardiner in winter. Flocks fly fast and tight, twisting and turning together, and spring straight up off the water when flushed. Flocks are usually small, but flocks of thousands also occur.',
  };

  static override ecology: Partial<Ecology> = {
    // Flocks of thousands also occur (BirdWeb); 30 is the most a flock draws (FLOCK_CAP).
    flockSize: 30,
    call: 'krick, krick (the drake’s high, ringing whistle)',
    presence: [2, 2, 2, 1, 0, 0, 0, 1, 1, 2, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 15, power: 0.75, agility: 0.75, flapRate: 8 };

  static override look: Partial<Look> = {
    length: 0.36,
    build: 0.7,
    neckLength: 0.22,
    headSize: 0.6,
    beakLength: 0.8,
    head: '#a8523a',
    eyeLine: '#2f8a4a',
    breast: '#c8a888',
    spots: '#3a3a3a',
    band: '#f4f4f0',
    body: '#9a9a94',
    belly: '#f2f0e8',
    wing: '#8a8478',
    wingBar: '#2f9a4a',
    tail: '#2a2a2a',
    beak: '#2a2a2a',
    legs: '#7a7a80',
  };
  static override variants: Variants = {
    // The hen: small and mottled brown with a dark line through the eye. The green speculum is the same.
    female: { head: '#8a6e52', eyeLine: '#3a2a1e', breast: undefined, band: undefined, spots: '#4e3a28', body: '#8a7052', belly: '#d8ccb4', tail: '#6e5a44' },
  };

  protected override reach = 0.5;
  protected override airSpread = TIGHT;

  static override behaviors: BehaviorTable<GreenWingedTeal> = {
    forage: {
      eats: ['shoreMud', 'eelgrass'],
      label: 'Sift the mud',
      cue: 'Wades or swims at the muddy edge in an inch or two of water, bill down, sifting the mud for seeds and tiny animals. It can tip up for weed too, but its short neck reaches only a few inches down.',
    },
    courtGroup: {
      label: 'Court in a group',
      needs: 'water',
      cue: 'From midwinter, drakes gather round the hens and run through one display after another. In one, a drake rears up, bends his head down and shakes his bill in the water with a sharp whistle.',
      flock: true,
    },
    flyTogether: { label: 'Spring up together', cue: SPRING_CUE('tight bunch, twisting and turning as one') },
  };

  protected override digs = true;

  /** The mud is where it feeds: with none of it in its flock's room, or no place free there, it waits. */
  protected override outOfBox(key: string): boolean {
    return key === 'forage' ? !this.canReach('shoreMud') || (!!this.flock?.on && !this.freeDigSpot() && !this.freePlace(this.mudPlaces)) : super.outOfBox(key);
  }

  /** On foot at the water's edge, if there is room, then afloat just out from it (in a flock one or the other). It tips up a little farther out now and then. */
  override *forage(): Script {
    this.feedOn('shoreMud');
    const alone = !this.flock?.on;
    const wades = !!this.freeDigSpot() && (alone || Math.random() < 0.5 || !this.freePlace(this.mudPlaces));
    if (wades) yield* this.digInShallows(1);
    const place = alone ? { x: this.world.habitat.water!.from + 5.5, y: 0 } : wades ? null : this.freePlace(this.mudPlaces);
    if (place) yield* this.siftAfloat(place);
    if (Math.random() < 0.3 && this.canReach('eelgrass')) {
      yield* this.relax();
      this.feedOn('eelgrass');
      yield* this.tipUp(1, true);
    } else if (place && !alone) yield* this.stepAside();
    yield* this.relax();
  }

  /** Out past the mud, so that others can get at it: to the nearest open water in either lane (see depth), and there it stays. */
  protected override *stepAside(): Script {
    yield* this.relax(0.2);
    const lo = this.world.habitat.water!.from + 9;
    const hi = Math.min(94, this.box?.x[1] ?? 94);
    const spots = Array.from({ length: 2 * Math.ceil(hi - lo) }, (_, i) => ({ x: lo + (i >> 1), y: i % 2 ? -2 * LANE * this.size : 0 }));
    const to = [0.5, 0.4, MIN_GAP].flatMap((gap) => spots.find((q) => this.clearOf({ x: q.x, y: 0 }, gap, q.y)) ?? [])[0];
    if (!to) return;
    this.claim = { x: to.x, y: 0 };
    yield* this.swimAcross(to.x, to.y, 1.8);
  }

  protected override *workBottom(): Script {
    const x = this.pos.x;
    const far = Math.max(0, Math.min(1.2, this.digSpot![1] - x));
    yield* this.strainAlong((t) => ({ x: x + far * (t / 5) }), 5, { pitch: -0.3, neckExt: 1.2, head: -1, crouch: 0.2 }, { mud: true });
    yield* this.relax(0.3);
  }

  /** Where a flock floats with the mud in reach of the bill, facing the shore, clear of those that wade: in two lanes over MIN_GAP apart. */
  private get mudPlaces(): Vec[] {
    const { from } = this.world.habitat.water!;
    const far = -2 * LANE * Math.max(...this.group.map((b) => b.size));
    return [{ x: from + 3.6, y: 0 }, { x: from + 5.7, y: 0 }, { x: from + 4.6, y: far }];
  }

  private *siftAfloat({ x, y }: Vec): Script {
    if (!this.afloat) yield* this.flyOver({ x, y: 0 });
    yield* this.swimAcross(x, y, 1.8);
    this.pose.facing = -1;
    // In a flock it keeps to its place.
    const speed = this.flock?.on ? 0 : 0.4;
    yield* this.strainAlong((t) => ({ x: x - speed * t }), 6, { pitch: -0.25, neckExt: 1.6, head: -1 }, { mud: true });
  }

  /** Reared up with the head bent down in front, shaking the bill in the water as he whistles. */
  protected override *gruntWhistle(): Script {
    const p = this.pose;
    const up = { pitch: 0.55, neckExt: 1.7, head: -1.9 };
    yield* this.poseTo({ pitch: 0.6, neck: 1.3, head: -0.6 }, 0.25);
    const saved = { ...p };
    Object.assign(p, up);
    const neck = this.neckTo(() => -0.3);
    Object.assign(p, saved);
    yield* this.poseTo({ ...up, neck }, 0.2);
    this.say('a sharp whistle', 0.7);
    for (let i = 0; i < 8; i++) {
      yield* this.poseTo({ headTurn: i % 2 ? 0 : 0.8 }, 0.06);
      if (i % 2) this.world.burst('splash', this.billTip().x, -this.depth, 1, p.facing, { speed: 0.4, r: 0.14 });
    }
    yield* this.relax(0.4);
  }
}

export abstract class Mareca extends Anatidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Mareca',
    common: 'Wigeons',
    note: 'Short-billed dabblers that eat as much plant matter as any duck, grazing on land and plucking eelgrass and algae from the surface.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.6, agility: 0.55 };

  static override behaviors: BehaviorTable<Mareca> = {
    forage: {
      label: 'Pluck at the surface',
      cue: 'Swims level in the shallows, picking weed off the surface or putting its head and neck under for it. Sometimes it tips up.',
    },
    graze: {
      eats: 'grass',
      label: 'Graze ashore',
      feeding: true,
      cue: 'Walks over short grass, cropping new shoots like a small goose. Its short bill is shaped for it, and flocks spend much of the winter this way, even on lawns.',
    },
    flyTogether: {
      label: 'Spring up together',
      cue: SPRING_CUE('loose group, twisting and turning'),
    },
    takeoffRun: SPRINGS_UP,
  };

  protected override springUp = 1;
  protected override grazeBites = 5;

  /** This time it tips right up, tail in the air. */
  private tailUp = false;

  protected override get tipAngle(): number {
    return this.tailUp ? 1.4 : super.tipAngle;
  }

  /** Nearly level, with only the head and neck under; now and then it tips up. */
  override *forage(): Script {
    for (let i = 0; i < 3; i++) {
      this.tailUp = Math.random() < 0.15;
      yield* this.tipUp(1, this.tailUp);
    }
    this.tailUp = false;
  }

  graze(): Script {
    return this.grazeOnLand();
  }
}

export class AmericanWigeon extends Mareca {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Mareca americana',
    common: 'American Wigeon',
    note: 'Drake: white crown, green swath behind the eye, pinkish flanks and a small pale-blue bill with a black tip. Rafts of whistling birds on Discovery Bay from fall to early spring, and often seen grazing at the edge of Gardiner Beach. Flocks graze together on the shore grass as well as feeding on the water.',
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 25,
    call: 'whee-whee-WHEW (the drake’s three-note whistle)',
    presence: [3, 3, 2, 1, 0, 0, 0, 0, 1, 2, 3, 3],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 14, flapRate: 6 };

  static override look: Partial<Look> = {
    length: 0.5,
    neckLength: 0.24,
    beakLength: 0.7,
    head: '#9a9a94',
    cap: '#f1ead0',
    eyeLine: '#2f6b4a',
    breast: '#c0806a',
    body: '#b8806a',
    belly: '#f6f6f2',
    wing: '#8a8680',
    wingBar: '#f6f6f2',
    tail: '#2a2a2a',
    beak: '#9aa8b8',
    legs: '#7a7a80',
  };
  static override variants: Variants = {
    // The hen: gray-brown head without the white crown or green swath, warm rusty flanks and a grayer shoulder patch.
    female: { head: '#8e8a84', cap: undefined, eyeLine: undefined, breast: '#a87a62', body: '#a8765e', wingBar: '#b0aca4', spots: '#5a4a3e' },
  };

  protected override reach = 0.6;
}

// =============================================================== Sea ducks

export abstract class Bucephala extends Anatidae {
  static override diving: Partial<DiveProfile> = { depth: 7, quickUnder: 3, bottomRun: 3, eatsBelow: 1 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Bucephala',
    common: 'Goldeneyes and Bufflehead',
    note: 'Compact, big-headed diving ducks that nest in tree cavities. The drakes court on the water, each species with a display of its own.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.35, agility: 0.5, flapRate: 8 };
  static override look: Partial<Look> = { beakLength: 0.6 };

  static override behaviors: BehaviorTable<Bucephala> = {
    forage: {
      eats: 'shellfish',
      label: 'Dive',
      cue: 'Slips under, swallows small crabs, shrimps and shellfish on the bottom, and comes up with nothing in its bill.',
    },
    diveTogether: {
      eats: 'shellfish',
      label: 'Dive together',
      cue: 'A whole section of the flock goes under at the same time, for shellfish and crabs in winter.',
      feeding: true,
      flock: true,
    },
  };

  protected override feeding: Feeding = 'dive';
  protected override diveLeap = 0.3;
}

export class Bufflehead extends Bucephala {
  static override diving: Partial<DiveProfile> = { depth: 6.5, buoyant: true };
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Bucephala albeola',
    common: 'Bufflehead',
    note: 'Our smallest diving duck. The drake has a dark head with a large white patch behind the eye and a white body. Small flocks along the Discovery Bay shore from late fall into April. All the birds in a small flock may dive at the same time.',
  };

  static override behaviors: BehaviorTable<Bufflehead> = {
    forage: {
      label: 'Dive',
      cue: 'A small forward jump and it is gone, for 10 to 25 seconds. It swallows shrimp, small crabs and snails on the bottom and bobs up again with nothing in its bill, then soon dives again.',
    },
    diveTogether: {
      label: 'Dive together',
      cue: 'The birds of a small flock go under within a few seconds of each other, for shellfish and crabs in winter. Often one stays up to keep watch until the others are done.',
    },
    takeoffRun: {
      label: 'Take off from the water',
      needs: 'water',
      cue: 'Lifts off after only a few pattering steps. Bigger diving ducks need a long run.',
    },
    skiDisplay: {
      label: 'Fly over and ski in',
      needs: 'water',
      cue: 'The drake puffs out his head and bobs it up and down very fast in front of a hen. Then he flies low over her and lands skiing on his pink feet, crest raised, and lifts his wings with a jerk. Seen in winter, and most in spring.',
    },
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 8,
    call: 'a low squeaky growl; usually silent',
    presence: [3, 3, 3, 2, 1, 0, 0, 0, 0, 2, 3, 3],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 14, power: 0.5, flapRate: 10 };

  static override look: Partial<Look> = {
    length: 0.36,
    build: 0.85,
    neckLength: 0.18,
    headSize: 0.8,
    crest: 'puff',
    beakLength: 0.5,
    head: '#2e3f5a',
    cap: '#f6f6f2',
    body: '#f4f4f0',
    belly: '#f6f6f2',
    wing: '#262629',
    wingBar: '#f6f6f2',
    tail: '#7a7a80',
    beak: '#6b7480',
    legs: '#e8a0b0',
  };
  static override variants: Variants = {
    // The hen: dark gray-brown with a paler belly. Behind the eye, a small white oval.
    female: { head: '#3a3a3e', cap: undefined, cheek: '#f2f2ee', body: '#5a5856', belly: '#d8d6d0', wing: '#2e2e30', tail: '#4a4a4c', beak: '#3a3a3c', legs: '#8a8088' },
  };

  // 12 to 27 s in the field (research/birds/anatidae-2.md), shortened like every dive. The runway is short for a diver.
  protected override diveTime = 4;
  protected override diveSpan = 4;
  protected override diveCount = 4;
  protected override diveRest = 0.8;
  protected override runUp = 5;
  protected override sentry = 0.75;

  *skiDisplay(): Script {
    yield* this.courtHen((drake, ...at) => drake.skiPast(...at), 1.4, { at: 80, room: 1.7 });
  }

  /** Bobs before the hen, a low flight over her, down on the feet, the wings jerked up, and more bobs [BN-BU, TOWN]. */
  private *skiPast(hen: number, speed = 2.4, here = () => true): Script {
    const p = this.pose;
    const s = this.size;
    const dir = -(yield* this.swimBeside(hen, 1.4, speed, 2.2)) as 1 | -1;
    while (!here()) yield;
    // In a flock, out to the nearest to us meanwhile, so that he is seen among the others.
    this.depthTo = 0.02;
    yield* this.alongside(this.bobHead(7), (dt) => void (this.depth = Math.min(0.02, this.depth + 0.25 * s * dt)));
    yield* this.runOff(this.pos.x + dir * 0.3 * s, 0.25, { pitch: 0.2 });
    this.vel.y /= 2; // Low over her.
    const low = { land: false, speed: 0.5, hold: { neck: 0 } };
    yield* this.flyTo({ x: hen, y: 0.75 * s }, low);
    const end = this.clearWater(hen + dir * 2.2 * s);
    yield* this.flyTo({ x: end - dir * s, y: 0.3 * s }, low);
    // Down on the feet, thrust forward, and on over the water on them, breast and head high, till it sinks in.
    const from = { ...this.pos };
    const held = { pitch: p.pitch, neck: p.neck };
    const secs = clamp((2 * Math.abs(end - from.x)) / Math.max(8, Math.abs(this.vel.x)), 0.5, 1.2);
    p.facing = end > from.x ? 1 : -1;
    for (let t = 0, wet = 0; t < secs; ) {
      t = Math.min(secs, t + (yield));
      const u = t / secs;
      const k = Math.min(1, u / 0.25);
      Object.assign(p, { pitch: held.pitch + (0.3 - held.pitch) * k, neck: held.neck + (1.1 - held.neck) * k, crest: k, feet: 2 * k, flap: 0.6 });
      this.pos.x = from.x + (end - from.x) * (2 * u - u * u);
      // Down till the soles are on the surface.
      this.pos.y = k < 1 ? from.y + (0.04 * s - from.y) * k : this.pos.y - this.footTip().y;
      if (k === 1 && t > wet) {
        wet = t + 0.05;
        this.world.burst('splash', this.footTip().x, 0, 2, p.facing);
      }
    }
    const { cy } = this.frame;
    const { y } = this.pos;
    this.airborne = false;
    this.pos.y = 0;
    // Down from there into the water, with no drop in one frame.
    p.heave = Math.max(0, y + cy - this.frame.cy);
    this.vel = { x: 0, y: 0 };
    p.feet = 0;
    // Head thrust forward and the wings up sharply behind it.
    yield* this.poseTo({ pitch: 0.1, neck: 0.4, neckExt: 1.6, flap: 1, heave: 0 }, 0.12);
    yield* this.wait(0.15);
    yield* this.poseTo({ flap: 0.2 }, 0.1);
    p.wings = 'folded';
    p.flap = 0;
    p.facing = -dir as 1 | -1;
    yield* this.bobHead(5);
    this.depth = this.depthTo = 0;
    yield* this.relax();
  }

  /** The head puffed out and bobbed up and down, `times` over, about four times a second. */
  private *bobHead(times: number): Script {
    yield* this.poseTo({ crest: 1, neck: 0.7, neckExt: 0.7, neckCurve: 0, pitch: this.restingPose().pitch }, 0.2);
    for (let i = 0; i < times; i++) {
      yield* this.poseTo({ neck: 1.25, neckExt: 1.45 }, 0.12);
      yield* this.poseTo({ neck: 0.7, neckExt: 0.7 }, 0.12);
    }
  }
}

export class CommonGoldeneye extends Bucephala {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Bucephala clangula',
    common: 'Common Goldeneye',
    note: 'Drake: glossy green head with a round white spot at the base of the bill, white body, black back. Yellow eye in both sexes. A few at a time off Gardiner Beach and in the bay from November to March. The wings whistle in flight. From midwinter, several drakes court a hen together on the water, throwing their heads far back.',
  };

  static override ecology: Partial<Ecology> = {
    // Often in flocks of 4 to 40, up to several hundred (All About Birds).
    flockSize: 40,
    call: 'speer-ick (the drake in display); the wings whistle in flight',
    presence: [2, 2, 2, 1, 0, 0, 0, 0, 0, 1, 2, 2],
  };

  static override behaviors: BehaviorTable<CommonGoldeneye> = {
    forage: {
      label: 'Dive',
      cue: 'Sleeks its feathers, jerks its head and slips under for about 25 seconds. Small crabs, shrimps and mussels are swallowed on the bottom. It rests about as long at the surface, then dives again.',
    },
    takeoffRun: {
      label: 'Take off from the water',
      needs: 'water',
      cue: 'A short run across the water, then up, the wings whistling.',
    },
    headThrow: {
      label: 'Head-throw display',
      needs: 'water',
      cue: 'Winter and early spring. The drake whips his head back until it touches his rump, bill to the sky, then slings it forward with a buzzy call while both feet kick a spurt of water up behind him. It takes little more than a second.',
    },
    courtGroup: {
      label: 'Court in a group',
      needs: 'water',
      cue: 'From midwinter, several drakes crowd round one hen, throwing their heads back and kicking up water. She swims off or dives, and they all go after her.',
      flock: true,
    },
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 15, flapRate: 9 };

  static override look: Partial<Look> = {
    length: 0.46,
    build: 0.8,
    neckLength: 0.22,
    headSize: 0.85,
    head: '#1c4a3a',
    faceSpot: '#f8f8f4',
    body: '#f8f8f4',
    belly: '#f8f8f4',
    wing: '#222222',
    wingBar: '#f6f6f2',
    tail: '#4a4a4a',
    beak: '#262626',
    eye: '#e8c020',
    legs: '#e8a020',
  };
  static override variants: Variants = {
    // The hen: chocolate-brown head, white collar, gray body and a dark bill; the eye is the same gold.
    female: { head: '#6a3e26', faceSpot: undefined, neck: '#f2f2ee', body: '#8a8c90', belly: '#e8e8e4', wing: '#3a3a3c', beak: '#4a4436' },
  };

  // About 25 s under and 20 s up in the field [BOR-CG], both shortened.
  protected override diveTime = 5;
  protected override diveSpan = 8;
  protected override diveRest = 4;
  protected override runUp = 6;

  /** Feathers pressed flat, and the head jerked a little up and back [LIND]. */
  protected override *poise(): Script {
    const rest = this.restingPose();
    yield* this.poseTo({ puff: -0.5, neck: rest.neck - 0.1 }, 0.3);
    yield* this.poseTo({ neck: rest.neck + 0.35, head: 0.3 }, 0.08);
    yield* this.poseTo({ neck: rest.neck, head: 0 }, 0.1);
  }

  *headThrow(): Script {
    yield* this.courtHen((drake, ...at) => drake.throwTo(...at), 1.15);
  }

  /** Swims up to the hen and throws his head three times. */
  private *throwTo(hen: number, speed = 2.4, here = () => true): Script {
    yield* this.swimBeside(hen, 1.15, speed);
    while (!here()) yield;
    for (let i = 0; i < 3; i++) {
      yield* this.throwHead();
      yield* this.wait(rand(0.8, 1.6));
    }
  }

  /** One throw, 1.29 s on average from film [SB-DISP]: the kick is at the end, and the water goes up behind [LIND]. */
  private *throwHead(): Script {
    const p = this.pose;
    yield* this.poseTo({ neck: 0.4, neckExt: 1.2, head: -0.1 }, 0.13);
    yield* this.poseTo({ neck: 2.95, neckExt: 1.6, head: 1.6, pitch: 0.12 }, 0.2);
    yield* this.wait(0.3);
    const x = this.pos.x - p.facing * this.size * 0.5;
    this.world.burst('splash', x, -this.depth, 10, -p.facing, { speed: 1.2 });
    this.say('speer-ick', 0.7);
    // Forward, the breast dipping and the rump up as both feet kick, then the neck straight up.
    yield* this.poseTo({ neck: 0.5, head: 0, pitch: -0.18, tailFan: 0.7, beakOpen: 0.6 }, 0.13);
    yield* this.poseTo({ neck: 1.4, neckExt: 1.4, pitch: 0 }, 0.12);
    yield* this.wait(0.12);
    yield* this.relax(0.3);
  }

  /**
   * Round one hen, throwing their heads. She swims off, the drakes rush after her, and she dives; they dive at once after
   * her, head for where she comes up and display round her again [LIND].
   */
  *courtGroup(): Script {
    const { hen, drake } = yield* this.crowdRound(() => this.throwHead(), 2, 0.5);
    const [lo, hi] = this.world.swimRange()!;
    if (!hen) return;
    const courting = () => this.group.some((b) => b.variant === 'adult' && b.current === this.current);
    // The other hens keep their places till it is over.
    if (this !== hen && drake < 0) {
      while (courting()) yield* this.lookAround(1);
      return yield* this.relax();
    }
    const off = 0.8 * this.size;
    const { depth } = this;
    if (this === hen) {
      yield* this.swimAcross(this.pos.x - off, this.depth, 2);
      yield* this.wait(0.8);
      // Out where it is deep.
      yield* this.dodge(this.pos.x + 2 * off, 0.6);
      yield* this.swimAcross(this.pos.x, depth);
      while (courting()) yield* this.lookAround(1);
      return yield* this.relax();
    }
    const home = hen.pos.x;
    // Their places round her: one each, and still so wherever she goes.
    const place = this.pos.x - home;
    while (hen.current === this.current && Math.abs(hen.pos.x - home) < 0.5) yield;
    yield* this.wait(0.1 * drake);
    yield* this.swimAcross(clamp(home - off + place, lo, hi), depth, 2.6);
    this.pose.facing = place > 0 ? -1 : 1;
    while (hen.current === this.current && !hen.submerged) yield;
    yield* this.wait(0.15 + 0.1 * drake);
    yield* this.dodge(clamp(home + off + place, lo, hi), drake % 2 ? 0.45 : 0.75);
    yield* this.swimAcross(clamp(hen.pos.x + place, lo, hi), depth, 1.5);
    this.pose.facing = place > 0 ? -1 : 1;
    yield* this.wait(0.5 * drake);
    yield* this.throwHead();
    yield* this.relax();
  }

  /** Under water to `x`, `deep` as a share of the depth there: a courtship dive, about 5 s [LIND]. */
  private *dodge(x: number, deep: number): Script {
    const dx = x - this.pos.x;
    yield* this.diveUnder(4, dx, 0, { ahead: Math.max(1, Math.abs(dx) - this.diving.surfaceReach), deep });
  }
}

export abstract class Melanitta extends Anatidae {
  // Wings half open under water, the feet doing most of the work.
  static override diving: Partial<DiveProfile> = { depth: 7.5, stroke: 'both', fold: 0.6, bottomRun: 3, quickUnder: 3, eatsBelow: 0.5 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Melanitta',
    common: 'Scoters',
    note: 'Heavy, dark sea ducks that dive in deeper water for mussels and clams and swallow them whole. Large flocks gather on the Strait in winter.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.3, agility: 0.3, flapRate: 6, cruiseSpeed: 13 };
  static override look: Partial<Look> = { build: 0.9, headSize: 0.7, beakLength: 0.85 };

  static override behaviors: BehaviorTable<Melanitta> = {
    forage: {
      eats: 'shellfish',
      label: 'Dive for mussels',
      cue: 'Springs forward with the wings half open and goes under, kicking down to pull mussels and clams off the bottom. A small one is swallowed below; a big one is brought up and swallowed whole, shell and all.',
    },
    takeoffRun: {
      label: 'Take off from the water',
      needs: 'water',
      cue: 'Needs a running start: patters along the water, wings beating hard, before it lifts clear. In flight the wings whistle.',
    },
    diveTogether: {
      eats: 'shellfish',
      label: 'Dive in waves',
      cue: 'One scoter dives for mussels, the birds beside it follow, and within seconds most of the raft is gone, to pop up again nearly together. Diving together may help them keep their catch from the gulls that wait to steal it.',
      feeding: true,
      flock: true,
    },
  };

  protected override feeding: Feeding = 'dive';
  protected override diveTime = 4;
  protected override diveSpan = 10;
  protected override runUp = 12;
}

export class SurfScoter extends Melanitta {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Melanitta perspicillata',
    common: 'Surf Scoter',
    note: 'Drake: black with a white patch on the forehead and another on the nape, and a swollen, orange, white and black bill. The most numerous scoter on Discovery Bay, found just off Gardiner Beach most of the year. Dives with the wings half open. Rafts dive in waves, one bird starting and the rest following within moments, which may help them keep their catch from gulls.',
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 30,
    call: 'a low, liquid gurgle; mostly silent',
    presence: [3, 3, 3, 3, 2, 1, 1, 1, 2, 3, 3, 3],
  };

  static override look: Partial<Look> = {
    length: 0.5,
    body: '#1a1a1a',
    belly: '#262626',
    head: '#1a1a1a',
    cap: '#f4f4f0',
    capParted: true,
    wing: '#161616',
    tail: '#161616',
    beak: '#e8602a',
    eye: '#f4f4f0',
    legs: '#e8a030',
  };
  static override variants: Variants = {
    // The hen: dark brown with a dark bill, and a pale patch on the face before and behind the eye.
    female: { body: '#4a443e', belly: '#6a645c', head: '#3e3832', cap: undefined, faceSpot: '#c8c0b4', cheek: '#a89e90', wing: '#3a3530', tail: '#3a3530', beak: '#2e2e2e', legs: '#a08060' },
  };

  protected override diveLeap = 0.5;
}

export class WhiteWingedScoter extends Melanitta {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Melanitta deglandi',
    common: 'White-winged Scoter',
    note: 'The largest scoter. Black with a white wing patch that is often hidden on the water and shows in flight, a small white comma under and behind the eye, and an orange bill. Fewer than Surf Scoters on the bay, with groups farther out. It dives with the wings partly open. Flocks dive in waves, the rest following the first bird down within moments.',
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 20,
    call: 'a hoarse, low croak; mostly silent',
    presence: [2, 2, 2, 2, 1, 1, 0, 1, 1, 2, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { power: 0.28, cruiseSpeed: 14, flapRate: 5.5 };

  static override look: Partial<Look> = {
    length: 0.55,
    body: '#1a1a1a',
    belly: '#262626',
    head: '#1a1a1a',
    eyeMark: '#f4f4f0',
    wing: '#161616',
    wingBar: '#f6f6f2',
    // The white secondaries, a patch on the inner half of the open wing.
    flightFeathers: '#f6f6f2',
    wingTip: '#161616',
    tail: '#161616',
    beak: '#e8782a',
    eye: '#f4f4f0',
    legs: '#d8606a',
  };
  static override variants: Variants = {
    // The hen: dark brown with the same white wing patch, a dark bill, and a pale patch on the face before and behind the eye.
    female: { body: '#4a443e', belly: '#6a645c', head: '#3e3832', eyeMark: undefined, faceSpot: '#a89e90', cheek: '#a89e90', wing: '#3a3530', wingTip: '#3a3530', tail: '#3a3530', beak: '#3a3a3a', eye: '#4a3a2a', legs: '#a07060' },
  };

  static override behaviors: BehaviorTable<WhiteWingedScoter> = {
    forage: {
      eats: 'shellfish',
      label: 'Dive for mussels',
      cue: 'Opens its wings a little and goes under, sometimes for close to a minute, using wings and feet to reach the bottom. Small clams and mussels are swallowed below, big ones brought up and swallowed whole, shell and all.',
    },
  };

  protected override diveTime = 4.5;
}

export abstract class Histrionicus extends Anatidae {
  static override diving: Partial<DiveProfile> = { depth: 5, buoyant: true, pries: 3 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Histrionicus',
    common: 'Harlequin Duck',
    note: 'A single species that feeds in white water along rocky coasts and breeds on fast mountain streams.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.45, agility: 0.6, flapRate: 7 };

  static override behaviors: BehaviorTable<Histrionicus> = {
    forage: {
      eats: 'reef',
      label: 'Dive in the surf',
      cue: 'Dives again and again into the surf close to shore, over wave-pounded rocks, and pries mussels, snails and small crabs out of the crevices, popping back up like a float. In the shallows it swims with just its head under, picking food off weedy rocks.',
    },
    haulOut: {
      label: 'Haul out on a rock',
      needs: 'water',
      cue: 'At low tide, a small group climbs out of the water onto wave-washed rocks and huddles there to rest, going back in when the waves return. The habit gives it the name “rock duck.”',
      flock: true,
    },
  };

  protected override feeding: Feeding = 'dive';
  protected override diveTime = 2.4;
  protected override diveSpan = 5;
  protected override diveLeap = 0.4;
  protected override runUp = 5;

  // research/birds/anatidae.md: dives into the waves and pries prey from crevices [WCS, HWW], head-under feeding round weedy boulders [REG].
  override *forage(): Script {
    yield* this.toWater();
    this.world.surfers.set(this, 1);
    for (this.wanted of ['mussel', 'snail', 'crab'] as const) {
      // In a flock each works its own stretch of the ledge.
      const dx = this.flock?.on ? this.rowSpot(72, 88, 0.4).x - this.pos.x : (this.pos.x > 78 ? -1 : 1) * rand(3, this.diveSpan);
      yield* this.diveUnder(this.diveTime, dx, this.diveLeap);
      if (this.pose.carry) yield* this.swallow();
    }
    this.wanted = null;
    yield* this.pickUnder(3);
  }

  /**
   * The flock gathers at both ends of the ledge while waves still wash it. They die down and the birds climb out, those
   * for the middle first, and rest side by side; the waves come back and they go in again, the outer birds first [WCS].
   */
  *haulOut(): Script {
    const birds = [...this.group].sort((p, q) => p.pos.x - q.pos.x);
    const i = birds.indexOf(this);
    const start = this.world.time;
    this.flock?.moveTo((LEDGE[0] + LEDGE[1]) / 2);
    this.world.surfers.set(this, 1);
    const seat = this.rowSpot(LEDGE[0] + 0.7, LEDGE[1] - 0.7, 0.45, undefined, (LEDGE[0] + LEDGE[1]) / 2).x;
    // The birds of this end, the first the one for the middle of the ledge.
    const left = Math.ceil(birds.length / 2);
    const [side, k, n] = i < left ? [-1, left - 1 - i, left] : [1, i - left, birds.length - left];
    const [lo, hi] = this.world.swimRange()!;
    const edge = side < 0 ? LEDGE[0] - 0.4 : LEDGE[1] + 0.4;
    const gap = Math.min(0.32 * this.size, Math.abs((side < 0 ? lo : hi) - edge) / Math.max(1, n - 1));
    const spot = edge + side * k * gap;
    const until = (t: number) => this.waitUntil(start + t);
    yield* this.toWater();
    yield* this.swimAcross(spot, 0, 1.8);
    this.pose.facing = -side as 1 | -1;
    yield* until(6);
    this.world.surfers.delete(this);
    yield* until(7.5 + k * 1.1);
    yield* this.swimAcross(edge, 0, 1);
    // In one row along the rock, each a shade nearer us than the one outside it.
    const near = 0.35 + 0.08 * (n - k);
    yield* this.clamberTo(seat, reefTop, 2.4, near);
    // Round to face the water it came from, so every head is clear of the bird behind.
    yield* this.wait(0.4);
    this.pose.facing = side as 1 | -1;
    const rest = this.restingPose();
    yield* this.poseTo({ crouch: 1, pitch: 0.05, neck: rest.neck - 0.1, neckExt: 0.8 }, 0.5);
    // Now and then one of them raises its head for a look.
    while (this.world.time < start + 21) {
      yield* this.wait(rand(2, 5));
      if (this.world.time > start + 19) break;
      yield* this.poseTo({ neck: rest.neck, neckExt: 1.1 }, 0.3);
      yield* this.wait(rand(0.6, 1.2));
      yield* this.poseTo({ neck: rest.neck - 0.1, neckExt: 0.8 }, 0.4);
    }
    // The waves are back, higher now, and wash up the rock.
    this.world.surfers.set(this, 1.6);
    yield* until(24.5 + (n - 1 - k) * 0.9);
    yield* this.poseTo({ crouch: 0.3, neck: rest.neck, neckExt: 1 }, 0.3);
    yield* this.clamberTo(edge, reefTop, 3.4, near);
    yield* this.swimAcross(spot, 0, 1.5);
    yield* this.relax();
    yield* until(32);
  }
}

export class HarlequinDuck extends Histrionicus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Histrionicus histrionicus',
    common: 'Harlequin Duck',
    note: 'Drake: slate blue with chestnut flanks and crisp white spots and bars on the head and body. Small groups on rocky shorelines around the Miller Peninsula and Protection Island from fall to spring; look at the rocks, not open water. Winter groups average five to eight birds, up to about 25. They rest together on rocks the waves wash, which gives them the name “rock duck.”',
  };

  static override ecology: Partial<Ecology> = {
    // Mean winter groups of 4.7 feeding, 7.1 roosting and 7.7 courting (Rodway 2006, Waterbirds); 5 to 25 (ADFG).
    flockSize: 7,
    call: 'ek-ek-ek (a squeaky, mouse-like squeal)',
    presence: [2, 2, 2, 1, 0, 0, 0, 0, 1, 1, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.42,
    build: 0.8,
    headSize: 0.8,
    beakLength: 0.55,
    tailLength: 0.3,
    tailShape: 'pointed',
    head: '#34506e',
    eyeLine: '#b4562a',
    spots: '#f6f6f2',
    band: '#f6f6f2',
    body: '#4d6d8d',
    belly: '#4d6d8d',
    wing: '#41607f',
    tail: '#26323f',
    beak: '#6b7480',
    legs: '#6b7480',
  };
  static override variants: Variants = {
    // The hen: plain dusky brown. Her small white face spots are not drawn.
    female: { head: '#4e4840', eyeLine: undefined, spots: undefined, band: undefined, body: '#5a544c', belly: '#8a847a', wing: '#4a443e', tail: '#3e3a34' },
  };
}

export abstract class Clangula extends Anatidae {
  static override diving: Partial<DiveProfile> = { depth: 11, stroke: 'both', fold: 0.6, quickUnder: 3, bottomRun: 3.5 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Clangula',
    common: 'Long-tailed Duck',
    note: 'A single species. A sea duck of the far north that winters on cold open water and dives deeper than any other duck here, its wings half open under water.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.4, agility: 0.6, flapRate: 6 };

  static override behaviors: BehaviorTable<Clangula> = {
    forage: {
      eats: 'shellfish',
      label: 'Dive deep',
      cue: 'Goes under with its wings half open and beats them as it swims down, kicking with its feet too, to pick mussels and other shellfish off the bottom. Most diving ducks use their feet alone. While it feeds it spends far more time under than on top.',
    },
    yodel: {
      label: 'Yodel',
      needs: 'water',
      cue: 'From early winter, several drakes crowd round a hen. Each shakes his head and lifts his long tail high, then bows and tosses his head back, bill to the sky, with a rolling, musical ow-owdle-ow, again and again. The calls of a flock carry a long way.',
      flock: true,
    },
  };

  protected override feeding: Feeding = 'dive';
  // 25 to 60 s under in the field, several times longer than on top (research/birds/anatidae.md), here shortened like every dive.
  protected override diveTime = 5.5;
  protected override diveSpan = 12;
  protected override runUp = 8;

  *yodel(): Script {
    yield* this.crowdRound(() => this.yodelOnce());
  }

  /** The head shaken and the tail raised, a bow, then the head tossed back, bill to the sky, calling. */
  private *yodelOnce(): Script {
    const rest = this.restingPose();
    yield* this.poseTo({ tailAngle: 1.1, neck: rest.neck + 0.2 }, 0.2);
    yield* this.tween(0.7, (t) => (this.pose.headTurn = 0.9 * Math.sin(3 * Math.PI * 2 * t)));
    yield* this.poseTo({ neck: 0.1, head: -0.7, neckExt: 1.3 }, 0.25);
    yield* this.wait(0.15);
    this.say(this.ecology.call, 0.85);
    yield* this.poseTo({ neck: 1.8, head: 1.95, neckExt: 1.8, pitch: 0.2, beakOpen: 0.45 }, 0.2);
    // Four notes, the bill opening a little on each: wide open and upright, the halves read as two horns.
    yield* this.tween(0.9, (t) => (this.pose.beakOpen = 0.28 + 0.17 * Math.cos(4 * Math.PI * 2 * t)));
    this.pose.beakOpen = 0;
    yield* this.relax(0.3);
  }
}

export class LongTailedDuck extends Clangula {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Clangula hyemalis',
    common: 'Long-tailed Duck',
    note: 'Winter drake: mostly white with a dark cheek patch, dark chest, a short pink-banded bill and two long central tail feathers. Scarce to regular in the bay and Strait from November to April. Winter flocks are noisy with yodeling calls and can number in the hundreds. A dive for food lasts 25 to 60 seconds.',
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 20,
    call: 'ow-ow-owdle-ow (a yodeling, musical chorus)',
    presence: [2, 2, 2, 1, 0, 0, 0, 0, 0, 1, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.55,
    neckLength: 0.2,
    headSize: 0.8,
    beakLength: 0.45,
    tailLength: 0.65,
    tailShape: 'plumes',
    tailCock: 0.2,
    head: '#f2f0ec',
    neck: '#f6f6f2',
    cheek: '#6b4a3a',
    breast: '#3a2a22',
    body: '#f2f0ec',
    belly: '#f6f6f2',
    wing: '#3a2a22',
    tail: '#2a2a2a',
    beak: '#d98ca0',
    legs: '#7a7a80',
  };
  static override variants: Variants = {
    // The hen in winter: pale face with a dark crown and cheek, brown back and breast, short tail.
    female: { head: '#e8e4dc', cap: '#4a3e34', neck: undefined, cheek: '#6a5a4a', breast: '#7a6a5a', body: '#8a7a68', wing: '#4a3e34', beak: '#3a3e44', tailLength: 0.25, tailShape: 'pointed' },
  };
}

// ============================================================== Mergansers

/** Face under water to the eyes, bill ahead, looking for fish as it swims. */
const SNORKEL = { neck: -0.6, neckExt: 1.1, head: -0.5, pitch: -0.08 };

export abstract class Mergus extends Anatidae {
  static override diving: Partial<DiveProfile> = { depth: 5.5 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Mergus',
    common: 'Mergansers',
    note: 'Fish-eating ducks with a thin, serrated, hooked bill. They hunt by sight, so they look underwater before they dive.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.4, agility: 0.45, flapRate: 6.5 };
  // Fish of 4-6 in [AAB-RB], a quarter of the bird's length.
  static override look: Partial<Look> = { build: 0.55, neckLength: 0.38, beakShape: 'thin', beakLength: 1.4, catchSize: 0.63 };

  static override behaviors: BehaviorTable<Mergus> = {
    forage: {
      eats: 'baitfish',
      label: 'Pursuit dive',
      cue: 'Swims along with its face in the water, then dives and chases small fish, wings shut, kicking with its feet.',
    },
    snorkel: {
      eats: 'baitfish',
      label: 'Snorkel',
      feeding: true,
      cue: 'Cruises along with the head down and its eyes just under the surface, like a snorkeler, scanning for fish before it dives.',
    },
    takeoffRun: {
      label: 'Take off from the water',
      needs: 'water',
      cue: 'Runs along the water, wings beating hard, before it lifts clear.',
    },
    driveFish: {
      // The school out in the bay, which they push into the shallows and catch there.
      eats: ['minnows', 'baitfish'],
      label: 'Hunt fish as a team',
      cue: 'A group lines up and drives a school of small fish into very shallow water, then scoops them up without diving.',
      feeding: true,
      flock: true,
    },
  };

  protected override feeding: Feeding = 'dive';
  protected override diveTime = 4.5;
  /** How far a chase goes under water before the fish doubles back. */
  protected override diveSpan = 10;
  protected override diveCount = 2;
  protected override runUp = 10;

  /** Swims along looking under water, then goes under after a fish. */
  protected override *diveBout(): Script {
    yield* this.toWater();
    for (let i = 0; i < this.diveCount; i++) {
      yield* this.swimPeering(this.chaseDir(), SNORKEL, [1.8, 2.4], [5, 7]);
      yield* this.dashAfterFish();
    }
  }

  /** In a flock it comes up about where it went down, clear of the others. */
  private *dashAfterFish(): Script {
    const inFlock = !!this.flock?.on;
    yield* this.chaseUnder(this.diveTime, inFlock ? 8 : this.diveSpan, inFlock ? this.clearWater(this.pos.x) : undefined);
    yield* this.swallowCatch();
    yield* this.relax(0.2);
  }

  /** A long cruise over the school, eyes under, up for a look round, on a little farther, and down after a fish. */
  *snorkel(): Script {
    yield* this.toWater();
    const m = this.mealRange() ?? this.world.swimRange();
    if (!m) return;
    const dir = m[1] - this.pos.x > this.pos.x - m[0] ? 1 : -1;
    yield* this.swimPeering(dir, SNORKEL, [4.5, 5.5], [11, 14]);
    yield* this.relax(0.25);
    yield* this.wait(0.4);
    yield* this.swimPeering(this.chaseDir(), SNORKEL, [2, 2.5], [4, 5]);
    yield* this.dashAfterFish();
  }

  /**
   * The group lines up abreast of the shore, one behind another as we look along the line, and swims in, faces under,
   * with the school fleeing ahead of it; where the water is too shallow for the fish to get away, each scoops up its
   * two. Everyone keeps to one clock, set before any of them moves.
   */
  *driveFish(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    const [GATHER, DRIVE] = [4, 5.5];
    const start = this.world.time + GATHER;
    const birds = [...this.group].sort((a, b) => a.pos.x - b.pos.x);
    const rank = birds.indexOf(this);
    const size = Math.max(...birds.map((b) => b.size));
    // An even line slanting across the lanes three times (see LANE), no bird over another in its own lane, closing up
    // a little as they come in. They start as far out as the scene has water for the last of them.
    const [WIDE, CLOSE] = [0.31, 0.28];
    const x = water.from + 7.5 + size * CLOSE * rank;
    const x0 = 95 - size * WIDE * (birds.length - 1 - rank);
    const depth = -LANE * size * (2 - (rank % 3));
    this.feedOn('minnows');
    this.world.peek = null;
    const ahead = this.billWith({ ...SNORKEL, facing: 1 }, { x: 80, y: 0 }).x - 80;
    const scale = this.fishScale(1.25);
    let fish = [0, 1].map((k) => ({ kind: 'minnows' as const, x: 0, y: 0, by: this as Bird, facing: -1 as 1 | -1, scale, k }));
    let free = fish;
    // The school keeps ahead of the first bill, packed into less and less water, till it has nowhere left to go and
    // breaks back under the line, this bird's two to it.
    const n = 2 * birds.length;
    const [lead0, lead1] = [95 - size * WIDE * (birds.length - 1) - ahead - 1, water.from + 7.5 - ahead - 0.5];
    const swim = (dt: number) => {
      const t = this.world.time - start;
      const u = clamp(t / DRIVE, 0, 1);
      const [a, b] = [water.from + 2.2 + 3.5 * (1 - u), lead0 + (lead1 - lead0) * u];
      for (const q of free) {
        const i = 2 * rank + q.k;
        const w = t * 2.2 + i * 1.7;
        const back = t > DRIVE;
        const to = back ? x - ahead - 0.6 - 1.4 * q.k + 0.5 * Math.sin(w) : a + (b - a) * (((i * 7) % n) + 0.5) / n + 0.4 * Math.sin(w);
        const step = q.x && back ? clamp(to - q.x, -11 * dt, 11 * dt) : to - (q.x || to);
        if (Math.abs(step) > 0.01) q.facing = back && step > 0 ? 1 : -1;
        q.x = q.x ? q.x + step : to;
        q.y = clamp(-0.6 - 0.75 * (i % 5) + 0.2 * Math.sin(w * 1.7), Math.min(this.world.floorY(q.x) + 0.4, -0.45), -0.45);
      }
    };
    swim(0);
    this.showSchool(fish, true);
    const main = function* (this: Mergus): Script {
      if (!this.afloat) yield* this.flyOver({ x: x0, y: 0 });
      const dist = Math.hypot(x0 - this.pos.x, depth - this.depth);
      yield* this.swimAcross(x0, depth, clamp(dist / (Math.max(0.5, start - 0.4 - this.world.time) * this.ecology.groundSpeed), 1, 3));
      this.pose.facing = -1;
      yield* this.poseTo(SNORKEL, 0.3);
      yield* this.waitUntil(start);
      const from = this.pos.x;
      while (this.world.time < start + DRIVE) {
        yield;
        const u = clamp((this.world.time - start) / DRIVE, 0, 1);
        this.pos.x = from + (x - from) * u;
        this.pose.stride = Math.sin(u * DRIVE * 7 + rank);
      }
      this.pose.stride = 0;
      // As the school reaches it, the front of the line first.
      yield* this.wait(0.3 + 0.28 * rank);
      for (const q of fish) {
        // Level through the shallow water, bill open, the fish darting into it.
        const scoop = { pitch: -0.12, neck: -0.5, neckExt: 1.3, head: -0.25 };
        const bed = this.world.floorY(this.pos.x - ahead - 1) + 0.3;
        while (scoop.head < 0.3 && this.billWith(scoop).y < bed) scoop.head += 0.05;
        const to = this.billWith(scoop);
        const f0 = { x: q.x, y: q.y };
        free = free.filter((o) => o !== q);
        this.showSchool([q, ...free], true);
        q.facing = to.x > q.x ? 1 : -1;
        yield* this.alongside(this.poseTo({ ...scoop, beakOpen: 0.4 }, 0.3), () => {
          const tip = this.billTip();
          const k = clamp(1 - Math.hypot(to.x - tip.x, to.y - tip.y) / 2, 0, 1);
          Object.assign(q, { x: f0.x + (to.x - f0.x) * k, y: f0.y + (to.y - f0.y) * k, depth: this.depth * k });
        });
        this.take(Infinity);
        this.showSchool(free, false);
        yield* this.poseTo({ beakOpen: 0 }, 0.08);
        yield* this.swallow();
        yield* this.poseTo(SNORKEL, 0.25);
        yield* this.wait(rand(0.3, 0.7));
      }
    }.bind(this);
    yield* this.alongside(main(), swim, { after: true });
    yield* this.relax();
  }

  /** Draws these fish of the school as this bird's own; alone, the first is the one it `hunts`. */
  private showSchool(fish: Prey[], hunts: boolean) {
    this.world.release(this);
    const alone = hunts && !this.flock?.on;
    if (alone) this.world.prey = fish[0];
    this.world.chased.push(...(alone ? fish.slice(1) : fish));
  }
}

export class RedBreastedMerganser extends Mergus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Mergus serrator',
    common: 'Red-breasted Merganser',
    note: 'Drake: dark green head with a shaggy double crest, white collar, streaked rusty breast and a thin red bill. The common merganser on salt water: groups in the bay and off Gardiner Beach from fall to spring. Groups sometimes hunt together, lining up to drive small fish into very shallow water and scooping them up without diving. Flocks are small, 5 to 15 birds on migration.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'a hoarse, rasping krrr; mostly silent',
    presence: [3, 3, 2, 2, 1, 0, 0, 0, 0, 1, 2, 3],
  };

  // Mean 20.0 m/s [PEN: research/birds/anatidae.md].
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 20 };

  static override look: Partial<Look> = {
    length: 0.55,
    crest: 'shaggy',
    head: '#1f4a3a',
    neck: '#f6f6f2',
    breast: '#a8643a',
    body: '#7a7a7a',
    belly: '#f6f6f2',
    wing: '#3a3a3a',
    wingBar: '#f6f6f2',
    tail: '#7a7a7a',
    beak: '#c8281e',
    eye: '#c82820',
    legs: '#d8301e',
  };
  static override variants: Variants = {
    // The hen: rusty head with the same shaggy crest, gray body and breast.
    female: { head: '#a85a32', neck: undefined, breast: '#b8b4ae', body: '#8a8a88', wing: '#4a4a4c', tail: '#7a7a7a', eye: '#7a3a2a' },
  };
}

export class CommonMerganser extends Mergus {
  static override diving: Partial<DiveProfile> = { depth: 7, kicksTogether: true };
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Mergus merganser',
    common: 'Common Merganser',
    note: 'Larger and heavier. Drake: smooth dark green head, no shaggy crest, a clean white body with a salmon wash, thick red bill. Mainly a river duck; a few turn up on Discovery Bay in winter, usually near stream mouths.',
  };

  // Audubon: it searches for fish alone. The group hunt is the Red-breasted Merganser's.
  static override behaviors: BehaviorTable<CommonMerganser> = { driveFish: null };

  static override ecology: Partial<Ecology> = {
    flockSize: 10,
    call: 'a low, harsh karr; mostly silent',
    presence: [2, 2, 1, 1, 0, 0, 0, 0, 0, 1, 1, 2],
  };

  // About 70 km/h [ADW-CM] and 8 wingbeats a second [LAP: research/birds/anatidae-2.md].
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 19, power: 0.35, flapRate: 8 };

  static override look: Partial<Look> = {
    length: 0.65,
    headSize: 0.65,
    beakLength: 1.5,
    tailLength: 0.25,
    head: '#1a4a3a',
    breast: '#f1e4d4',
    body: '#f6f2ea',
    belly: '#f4efe6',
    wing: '#2a2a2a',
    wingBar: '#f6f6f2',
    // The white of the inner half of the open wing.
    flightFeathers: '#f6f6f2',
    wingTip: '#2a2a2a',
    tail: '#7a7a7a',
    beak: '#d8281e',
    eye: '#4a2a1a',
    legs: '#e8402a',
  };
  static override variants: Variants = {
    // The hen: rusty head sharply set off from a white chin and gray body.
    female: { head: '#9a4a2a', throat: '#f6f2ea', breast: '#c8c8c4', body: '#9a9c9e', belly: '#e8e6e0', wing: '#4a4a4c', wingTip: '#4a4a4c' },
  };

  // The bigger bird dives longer and farther, and needs a longer run to take off.
  protected override diveTime = 5.2;
  protected override diveSpan = 12;
  protected override runUp = 13;
}

export abstract class Lophodytes extends Anatidae {
  static override diving: Partial<DiveProfile> = { depth: 3 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Lophodytes',
    common: 'Hooded Merganser',
    note: 'A single species. The smallest merganser, a cavity nester of wooded ponds with a bill thinner than its relatives and a fan-shaped crest.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.5, agility: 0.6, flapRate: 8, cruiseSpeed: 13 };
  static override look: Partial<Look> = { build: 0.6, neckLength: 0.3, headSize: 0.85, beakShape: 'thin', beakLength: 1, crest: 'fan' };

  // research/birds/anatidae.md: All About Birds [AAB], Audubon [AU], BirdWeb [BW], BirdNote [BN], Johnsgard [JMC].
  static override behaviors: BehaviorTable<Lophodytes> = {
    forage: {
      eats: 'minnows',
      label: 'Look and dive',
      cue: 'Swims with its head underwater, looking for prey, then dives after small fish in clear, shallow water.',
    },
    crestFan: {
      needs: 'water',
      label: 'Fan the crest',
      cue: 'Courting a hen, with other drakes around her, the drake fans the crest into a big round white disc edged in black, larger than the rest of the head, shaking his head; lowered, it trails behind as a thin white stripe. Then he jerks the head back until it touches his back, crest raised, with a froglike croak, and the hen bobs her head.',
    },
  };

  protected override feeding: Feeding = 'dive';
  protected override diveTime = 1.8;
  protected override diveSpan = 6;
  protected override lookFirst = 0.7;
  protected override lookSwim = 4;
  protected override runUp = 4;

  /**
   * Group courtship [AAB]: a hen with drakes around her. Each round he fans the crest (shaking the head in two rounds
   * of three), and in the last two he throws the head back to touch his back with the crest up and croaks; the other
   * drakes fan theirs in turn and the hen bobs her head. No source gives a hold time or a count: three rounds.
   */
  *crestFan(): Script {
    yield* this.toWater();
    const range = this.world.swimRange()!;
    // The party in a row on the open water: a rival, this drake and the hen he faces, and another rival beyond her.
    const gap = this.size * 1.15;
    const mid = clamp((range[0] + range[1]) / 2, range[0] + gap * 1.8, range[1] - gap * 1.8);
    const dir: 1 | -1 = this.pos.x <= mid ? 1 : -1;
    const at = mid - dir * gap * 0.5;
    // The hen and the other drakes are there from the start; he swims out to her.
    const [hen, ...rivals] = this.company(3, [-Infinity, Infinity], ['female']) as Lophodytes[];
    // The rival on his side keeps a body length and more from where he starts, as well as from where he stops.
    const behind = dir === 1 ? Math.max(range[0], Math.min(at - gap * 1.3, this.pos.x - gap)) : Math.min(range[1], Math.max(at + gap * 1.3, this.pos.x + gap));
    const spots = [at + dir * gap, behind, at + dir * gap * 2];
    [hen, ...rivals].forEach((b, i) => {
      b.pos = { x: spots[i], y: this.pos.y };
      b.pose.facing = (spots[0] > b.pos.x ? 1 : -1) as 1 | -1;
    });
    hen.pose.facing = -dir as 1 | -1;
    yield* this.moveOnGround(at, 1);
    this.pose.facing = dir;
    const henRest = hen.restingPose();
    let t = 0;
    const side = (dt: number) => {
      t += dt;
      // Her bob: a dip of the head and neck about every 1.2 s.
      {
        const bob = Math.max(0, Math.sin(t * 5.2)) ** 2;
        hen.pose.neck = henRest.neck + 0.25 * bob;
        hen.pose.head = -0.45 * bob;
      }
      // The other drakes fan theirs in turn, out of step with each other.
      rivals.forEach((r, i) => {
        r.pose.crest = clamp(1.6 * Math.sin(t * 1.3 + 1.5 + i * 2.2), 0, 1);
      });
    };
    const rounds = function* (this: Lophodytes): Script {
      for (let i = 0; i < 3; i++) {
        yield* this.poseTo({ crest: 1, neck: 1.1, head: 0 }, 0.25);
        if (i !== 1) {
          // Shaking the head, crest up.
          for (let s = 0; s < 3; s++) {
            yield* this.poseTo({ head: 0.3 }, 0.07);
            yield* this.poseTo({ head: -0.3 }, 0.07);
          }
          yield* this.poseTo({ head: 0 }, 0.07);
        }
        yield* this.wait(0.5);
        if (i > 0) {
          // The head-throw: jerked back until the crown touches the back, crest up, croaking.
          this.say(this.ecology.call, 1.2);
          yield* this.poseTo({ neck: 2.35, neckExt: 1.35, head: 1.6, beakOpen: 0.5 }, 0.15);
          yield* this.wait(0.35);
          yield* this.poseTo({ neck: 1.1, neckExt: 1, head: 0, beakOpen: 0 }, 0.15);
          yield* this.wait(0.3);
        }
        yield* this.poseTo({ crest: 0, neck: 0.8 }, 0.3);
        yield* this.wait(0.5);
      }
    }.bind(this);
    yield* this.alongside(rounds(), side, { after: true });
    yield* this.relax();
  }
}

export class HoodedMerganser extends Lophodytes {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Lophodytes cucullatus',
    common: 'Hooded Merganser',
    note: 'Drake: black head with a white fan-shaped patch, two black bars on the white breast and chestnut flanks. Small groups in sheltered water such as the Gardiner Beach lagoon from late fall to spring.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'a low, frog-like croak, hrrroo',
    presence: [2, 2, 2, 1, 0, 0, 0, 0, 0, 1, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.46,
    tailLength: 0.35,
    tailShape: 'fan',
    head: '#1a1a1a',
    cap: '#f6f6f2',
    breast: '#f4f4f0',
    band: '#1a1a1a',
    body: '#8a4a2a',
    belly: '#f4f4f0',
    wing: '#26262a',
    tail: '#3a3028',
    beak: '#26262a',
    eye: '#e8c020',
    legs: '#c8a888',
  };
  static override variants: Variants = {
    // The hen: gray-brown with a cinnamon crest and a dark bill with a yellowish base.
    female: { head: '#5a4a3e', cap: '#a8703e', breast: '#6a5e52', band: undefined, body: '#6e5e50', belly: '#e8e4dc', wing: '#3a3430', eye: '#8a5a3a', beak: '#a08a50' },
  };
}

// ================================================================== Geese

export abstract class Branta extends Anatidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Branta',
    common: 'Black-necked geese',
    note: 'Geese with black heads and necks and short, strong bills. They walk well and eat plants, mostly grass and aquatic vegetation.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.4, agility: 0.3, glide: 0.6, flapRate: 4 };

  static override ecology: Partial<Ecology> = { groundSpeed: 3.5, flockSize: 20 };
  static override look: Partial<Look> = { neckLength: 0.45, headSize: 0.6, beakShape: 'stout', beakLength: 0.7, tailLength: 0.15 };

  static override behaviors: BehaviorTable<Branta> = {
    forage: {
      eats: 'grass',
      label: 'Graze or tip up',
      cue: 'Mostly grazes ashore, walking and cropping grass with the head down. On the water it dips its head and neck under for water plants, and sometimes upends like a dabbling duck.',
    },
    feedWithLookouts: {
      eats: 'grass',
      label: 'Graze with lookouts',
      cue: 'The flock grazes together, heads down, while at any moment a few birds stand with necks stretched up, watching.',
      feeding: true,
      flock: true,
    },
    flyInFormation: {
      label: 'Take off, then form a V',
      cue: 'The flock lifts off honking, and in the air it falls into a V.',
      flock: true,
      weight: 2,
      leaves: true,
    },
  };

  protected override feeding: Feeding = 'graze';
  protected override runUp = 7;

  /** In the order they stand in, so that most turns have a bird at an end or in the back row, whose neck shows; birds at the edge of a group watch more [FRA]. */
  protected override lookoutTurn(): number {
    return this.placeIn();
  }

  /** Geese hold the neck upright. */
  protected override restingPose() {
    return { ...super.restingPose(), neck: 1.15, neckExt: 1.1 };
  }
}

export class Brant extends Branta {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Branta bernicla',
    common: 'Brant',
    note: 'A small, dark sea goose with a black head and neck and a partial white necklace. Winter and spring on Discovery Bay, a local specialty, feeding on eelgrass at low tide in the shallows off Gardiner Beach. Rarely seen away from salt water. Flocks fly in long, wavering lines and tight bunches; migrating flocks may fly very high.',
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 25,
    call: 'ruk-ruk',
    presence: [2, 2, 3, 3, 1, 0, 0, 0, 0, 0, 1, 2],
  };

  // 16.4 m/s on average [PEN].
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 16, flapRate: 4.5, agility: 0.4 };

  static override look: Partial<Look> = {
    length: 0.64,
    build: 0.8,
    neckLength: 0.4,
    head: '#1f1f22',
    neck: '#1f1f22',
    band: '#f6f6f2',
    body: '#4a4440',
    belly: '#8a8680',
    wing: '#3a3632',
    tail: '#1a1a1a',
    beak: '#1a1a1a',
    legs: '#1a1a1a',
  };

  static override behaviors: BehaviorTable<Brant> = {
    forage: {
      eats: 'eelgrass',
      label: 'Feed on eelgrass',
      cue: 'Tips up like a dabbling duck in the shallows to pull eelgrass, with the tail in the air. Canada Geese graze on land; Brant stay on the water and the tideline.',
    },
    feedWithLookouts: {
      eats: 'eelgrass',
      label: 'Feed with lookouts',
      cue: 'The flock feeds together in the shallows, tipping up for eelgrass, and at any moment about as many birds float with heads up, watching, as are feeding.',
    },
    flyInFormation: {
      label: 'Fly off in a long line',
      cue: 'The flock flies fast and low over the water in a long, wavering line, side by side or in single file, or bunched close, with throaty calls.',
    },
  };

  protected override feeding: Feeding = 'dabble';
  protected override reach = 1;
  protected override runUp = 6;
  protected override formation: Formation = { height: 8, shapes: ['line', 'bunch'] };
  protected override lookouts = 2;
}

export class CanadaGoose extends Branta {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Branta canadensis',
    common: 'Canada Goose',
    note: 'Black neck and head with a white chinstrap, brown body. Around Gardiner Beach and the Miller Peninsula shore all year, grazing the grass above the beach and loafing on the water. Winter flocks are made of families that stay together, and they fly in Vs. Flocks may hold over 1,000 birds.',
  };

  static override ecology: Partial<Ecology> = { scenes: { yard: 2 },
    call: 'ah-HONK, ah-HONK',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 13, power: 0.35, flapRate: 3, agility: 0.25 };

  static override look: Partial<Look> = {
    length: 0.95,
    build: 0.75,
    neckLength: 0.55,
    beakLength: 0.8,
    head: '#1a1a1a',
    neck: '#1a1a1a',
    throat: '#f6f6f2',
    breast: '#d4ccbc',
    body: '#8a7a66',
    belly: '#d8d0c0',
    wing: '#6e6152',
    tail: '#1a1a1a',
    beak: '#1a1a1a',
    legs: '#2a2a2a',
  };

  static override behaviors: BehaviorTable<CanadaGoose> = {
    flyInFormation: {
      label: 'Take off, then form a V',
      cue: 'Necks go up, bills toss and the grunting swells. Then the geese run and lift off one behind another, honking, and in the air they string out into a V, often with one arm longer.',
    },
  };

  protected override formation: Formation = {
    height: 20,
    shapes: ['V', 'V'],
    signal: [{ neck: 1.4, neckExt: 1.35, head: 0.1, beakOpen: 0 }, { neck: 1.45, neckExt: 1.35, head: 0.85, beakOpen: 0.5 }],
  };

  // Heavier than a Brant: more bites, and the longest run of the geese.
  protected override grazeBites = 6;
  protected override runUp = 9;
}

export abstract class Cygnus extends Anatidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Cygnus',
    common: 'Swans',
    note: 'The largest waterfowl. Long necks let them reach the bottom in water too deep for geese; they upend rather than dive.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.25, agility: 0.15, glide: 0.7, flapRate: 2.5, cruiseSpeed: 12 };

  // Families of two adults and their cygnets, often with a few other families.
  static override ecology: Partial<Ecology> = { groundSpeed: 2.5, posture: 0.2, flockSize: 6, flockSpacing: 1.2, flockJuveniles: 0.4 };
  static override look: Partial<Look> = { build: 0.7, neckLength: 0.85, legLength: 0.12, headSize: 0.4, beakShape: 'stout', beakLength: 1.1, wingSpan: 2.2 };

  static override behaviors: BehaviorTable<Cygnus> = {
    forage: {
      label: 'Upend',
      cue: 'In the shallows the long neck alone reaches the bottom; in deeper water the body tips up after it, tail high and neck straight down. It pulls eelgrass leaves and digs out roots, treading with its big feet to wash the mud away. It reaches deeper than any dabbling duck.',
    },
    flyInFormation: {
      label: 'Take off together in a line',
      cue: 'The family bobs heads and calls, faster and faster, until one bird starts to run, feet slapping the water, and the rest follow. They fly low in a loose, slanting line, the gray young with their white parents.',
      flock: true,
      weight: 2,
      leaves: true,
    },
  };

  // The bill down nearly to the base of the neck, and up again [TSS].
  protected override formation: Formation = {
    height: 12,
    shapes: ['line', 'line'],
    signal: [{ neck: 1.4, neckExt: 1.2, head: 0, beakOpen: 0 }, { neck: 0.7, neckExt: 0.6, head: -0.5, beakOpen: 0.4 }],
  };

  protected override feeding: Feeding = 'dabble';
  protected override reach = 2;
  protected override runUp = 16;
  // "For several seconds" [MCK].
  protected override treads = 3;
  protected override digs = true;

  protected override outOfBox(key: string): boolean {
    return super.outOfBox(key) && !(key === 'forage' && this.freeDigSpot());
  }

  /** In the shallows first, with the neck alone, then out where it has to upend. */
  override *forage(): Script {
    if (this.freeDigSpot()) {
      yield* this.digInShallows(1);
      yield* this.moveOnGround(this.inBoxX(85), 2);
    }
    yield* this.tipUp(2);
  }

  /** The neck is already long: it reaches down at its length at rest, and the body tips for the rest. */
  protected override get neckStretch(): number {
    return this.restingPose().neckExt;
  }

  /** A swan holds the neck straight and tall. */
  protected override restingPose() {
    return { ...super.restingPose(), neck: 1.4, neckExt: 1.2 };
  }
}

export class TrumpeterSwan extends Cygnus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Cygnus buccinator',
    common: 'Trumpeter Swan',
    note: 'All white with a straight, black bill that meets the forehead without a notch, and no yellow at the bill base. Scarce in winter around Discovery Bay and the Sequim farmland; a few may rest on the bay. Families stay together through the winter, and the cygnets are gray until they are about a year old.',
  };

  static override variants: Variants = {
    // A cygnet: gray-brown all over, darkest on the head and neck, with a pinkish bill and legs.
    juvenile: { head: '#9a9288', neck: '#a39c92', body: '#b0aaa0', belly: '#c6c2ba', wing: '#a8a298', tail: '#aca69c', beak: '#a86a6a', legs: '#9a7f7a' },
  };

  static override ecology: Partial<Ecology> = {
    call: 'hoo-hoo (low and nasal, like a French horn)',
    presence: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 1.5,
    head: '#f6f6f2',
    neck: '#f8f8f6',
    body: '#f8f8f6',
    belly: '#f8f8f6',
    wing: '#f4f4f2',
    tail: '#f8f8f6',
    beak: '#1a1a1a',
    legs: '#1a1a1a',
    eye: '#222222',
  };
}
