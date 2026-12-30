import { FOODS, type FoodSite, type Piece } from '../food';
import type { Item, Script, Vec } from '../traits';
import { DEEP, SHELVE, STAGE, WAVE } from '../World';
import type { Bird } from '../Bird';
import { TAU, RUN_EASE, MIN_GAP, LANE, drawnFlapRate, clamp, rand, edgeOn, type NumericPose } from './measures';
import { FeedingBird } from './feeding';

/** How high above the bottom a dabbler still gets hold of the eelgrass, which stands 1.8 tall (drawFood). */
const WEED_REACH = 1.4;

/** On the water and under it: swimming, tipping up, pattering off, and every kind of dive. */
export abstract class SwimmingBird extends FeedingBird {
  // From the layers above.
  abstract call(): Script;

  /** Get onto the water, flying there if need be; one already on it swims over to its food. Paddling about is moveOnGround(). */
  protected *toWater(): Script {
    const spot = this.waterSpot();
    const m = this.mealRange();
    const offFood = !!m && (this.pos.x < m[0] - 2 || this.pos.x > m[1] + 2);
    if (!spot) return;
    if (!this.afloat) yield* this.flyOver(spot);
    else if (offFood) yield* this.moveOnGround(spot.x, 2);
  }

  /** How fast it paddles to a dive at x: `idle` about a body length, farther off with purpose, or the way would take longer than the dive. */
  protected paceTo(x: number, idle: number): number {
    return Math.abs(x - this.pos.x) > this.size ? 2 : idle;
  }

  /** How far the neck stretches as it reaches down, on top of its length at rest. */
  protected get neckStretch(): number {
    return 0.8 + 0.4 * this.reach;
  }

  /** How far the body tips when it upends, in radians: 1.57 is straight down. */
  protected get tipAngle(): number {
    return clamp(0.5 + 0.5 * this.reach, 0.5, 1.4);
  }

  /** Neck straight down and stretched, then the stern up, stopping where the bill meets the bottom. */
  protected *upend(): Script {
    yield* this.reachDown({ neck: -1.45, neckExt: 0.25, head: -1.5 }, 0.2);
    yield* this.reachDown({ neckExt: this.neckStretch }, 0.25);
    yield* this.reachDown({ pitch: -this.tipAngle }, 0.25);
  }

  /** `upended` for each tipAngle. */
  private upendCache: Record<number, { depth: number; ahead: number }> = {};

  /** How deep the bill goes fully upended, and how far ahead of the body, measured on the bird's own drawing in open water. */
  protected get upended(): { depth: number; ahead: number } {
    const angle = this.tipAngle;
    if (this.upendCache[angle]) return this.upendCache[angle];
    const saved = { pos: { ...this.pos }, pose: { ...this.pose } };
    const floorY = this.world.floorY;
    this.world.floorY = () => -Infinity;
    this.pos = { x: 80, y: 0 };
    Object.assign(this.pose, this.restingPose(), { facing: 1, rotation: 0 });
    const down = this.upend();
    while (!down.next(0.02).done);
    this.upendCache[angle] = { depth: -this.billTip().y, ahead: this.billTip().x - this.pos.x };
    this.world.floorY = floorY;
    this.pos = saved.pos;
    Object.assign(this.pose, saved.pose);
    return this.upendCache[angle];
  }

  /** A flock tips up to feed in two lanes (see depth), not all in one row. */
  protected twoLanes = false;

  /** This bird's own place to feed on the water, x and its lane (see freePlace), until it does something else. */
  protected feedPlace: Vec | null = null;

  /**
   * One of `places` (x, and y the depth of its lane) that no flockmate feeds at or floats on, taken for this bird: the one it has if it can
   * keep it. Null if there is none.
   */
  protected freePlace(places: Vec[]): Vec | null {
    const mates = (this.group as unknown as SwimmingBird[]).filter((b) => b !== this && !b.airborne);
    const near = (p: Vec, x: number, depth: number) => Math.hypot(p.x - x, p.y - depth) < MIN_GAP * this.size;
    const free = places.filter((q) => !mates.some((b) => (b.current && b.feedPlace && near(q, b.feedPlace.x, b.feedPlace.y)) || (near(q, b.pos.x, b.depth) && (!b.feedPlace || !b.pose.stride))));
    const mine = this.feedPlace;
    return (this.feedPlace = free.find((q) => mine && near(q, mine.x, mine.y)) ?? free[Math.floor(Math.random() * free.length)] ?? null);
  }

  /**
   * Where a flock with `twoLanes` can tip up over the bed `m`: from where the bill just reaches the bottom fully upended, out to where it still
   * reaches the weed standing on it, in two lanes over MIN_GAP apart.
   */
  protected tipPlaces(m: [number, number]): Vec[] {
    // All by the biggest bird's size and the shortest reach, so that every bird has the same places.
    const birds = this.group as unknown as SwimmingBird[];
    const size = Math.max(...birds.map((b) => b.size));
    const { depth, ahead } = birds.map((b) => b.upended).reduce((a, b) => (b.depth < a.depth ? b : a));
    const { from } = this.world.habitat.water!;
    const lo = Math.max(from + 2, from + (depth - 0.1) / SHELVE - ahead);
    const hi = Math.min(m[1] - ahead, from + (depth + WEED_REACH) / SHELVE - ahead, 94);
    const step = (MIN_GAP + 0.01) * size;
    const n = 1 + Math.floor(Math.max(0, hi - lo) / step);
    return [0, -2 * LANE * size].flatMap((y) => Array.from({ length: n }, (_, i) => ({ x: lo + i * step, y }))).filter(({ x }) => !this.box || (x >= this.box.x[0] && x <= this.box.x[1]));
  }

  /** Swim to `x` and `depth` in a straight line over the surface. */
  protected *swimAcross(x: number, depth: number, speedMul = 1): Script {
    const [x0, d0] = [this.pos.x, this.depth];
    const dist = Math.hypot(x - x0, depth - d0);
    const speed = this.ecology.groundSpeed * speedMul;
    if (Math.abs(x - x0) > 0.05) this.pose.facing = x > x0 ? 1 : -1;
    for (let gone = 0; gone < dist; ) {
      const dt = yield;
      gone = Math.min(dist, gone + speed * dt);
      this.pos.x = x0 + ((x - x0) * gone) / dist;
      this.depth = this.depthTo = d0 + ((depth - d0) * gone) / dist;
      this.pose.stride = Math.sin((gone * TAU) / this.size);
    }
    this.pose.stride = 0;
  }

  /** Head under and tail up, feet paddling to hold position: dabbling ducks, and coots in the shallows. */
  protected *tipUp(rounds = 3, full = false): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    yield* this.toWater();
    const p = this.pose;
    for (let i = 0; i < rounds; i++) {
      // Out over the weed bed as deep as it can reach the bottom by upending, where it has to tip all the way:
      // the bill, which comes down a head and neck ahead of the body, over the weed.
      const m = this.mealRange();
      const { depth, ahead } = this.upended;
      const deepest = m && Math.min(m[1], water.from + (depth - (full ? 0.1 : 0.3)) / SHELVE);
      // `full`: always where it must tip all the way (a short-necked coot would otherwise just dip its head).
      const at = full ? (deepest ?? 0) : rand(Math.max(m?.[0] ?? 0, (deepest ?? 0) - 3), deepest ?? 0);
      const x = m && deepest ? clamp(at - ahead, water.from + (full ? 2 : 4), 94) : this.foodSpot(6).x;
      if (m && this.twoLanes && this.group.length > 1) {
        const place = this.freePlace(this.tipPlaces(m));
        if (!place) return;
        yield* this.swimAcross(place.x, place.y, 1.5);
      } else yield* this.moveOnGround(x);
      // Head and neck straight down, then the neck stretches and the stern tips up until the bill is on
      // the bottom. In the shallows that is only the neck; in deeper water the bird upends as far as it can.
      p.facing = 1;
      yield* this.upend();
      for (let t = 0; t < 0.8 + 0.6 * this.reach; ) {
        const was = Math.sign(p.stride);
        t += yield;
        p.stride = Math.sin(t * 10);
        // Each kick breaks the surface.
        const foot = Math.sign(p.stride) !== was && this.tippedFeet?.[0];
        if (foot) this.world.burst('splash', this.pos.x + foot.x * p.facing, -this.depth, 2, -p.facing, { speed: 0.45, r: 0.16 });
      }
      p.stride = 0;
      // Up with a beakful of weed.
      if (this.atFood()) this.take();
      yield* this.relax(0.3);
      yield* this.wait(rand(0.2, 0.6));
    }
  }

  /**
   * One frame of a run on the water's surface for `bird` (this one or another in its story), `clock` seconds in:
   * wings beating at the flight's flap rate, feet slapping the water in turn with a splash at each footfall.
   */
  protected patterStep(bird: Bird, clock: number, dt: number, flap = 1) {
    const p = bird.pose;
    const was = Math.sin((clock - dt) * TAU * 4);
    p.wings = 'open';
    p.patter = Math.min(1, clock / 0.2);
    p.flap = flap * Math.sin(clock * TAU * drawnFlapRate(bird.flight.flapRate));
    p.stride = Math.sin(clock * TAU * 4);
    if (bird.afloat && Math.sign(p.stride) !== Math.sign(was)) this.world.burst('splash', bird.pos.x, 0, 1, -p.facing);
  }

  /**
   * Run along the surface to `to` in `secs`, wings beating and feet slapping the water: a coot's takeoff run or chase. Or the ground, for a goose.
   * `pose` holds the head and body while it runs (a charging coot's head low and level). Ends still afloat, feet down.
   */
  protected *runOnWater(to: number, secs: number, pose: Partial<NumericPose> = { pitch: 0.2 }, each?: (t: number, dt: number) => void): Script {
    if (!this.onGround) return;
    const p = this.pose;
    const x0 = this.pos.x;
    p.facing = to >= x0 ? 1 : -1;
    Object.assign(p, pose);
    let clock = 0;
    while (clock < secs) {
      const dt: number = yield;
      clock += dt;
      // Speeding up over the first quarter, then on at a steady run (see RUN_EASE).
      const u = Math.min(1, clock / secs);
      this.pos.x = x0 + (to - x0) * (u < RUN_EASE ? (u * u) / (2 * RUN_EASE) : u - RUN_EASE / 2) / (1 - RUN_EASE / 2);
      this.patterStep(this.me, clock, dt);
      each?.(clock, dt);
    }
    p.patter = p.stride = p.flap = 0;
    p.wings = 'folded';
  }

  /** Drop feet first into an opening whose rim is at `rim` (a swift into a hollow tree), wings held high, out of sight. */
  protected *dropInto(rim: Vec, secs = 0.7): Script {
    const p = this.pose;
    const from = { ...this.pos };
    this.vel = { x: 0, y: 0 };
    this.rim = rim;
    p.wings = 'open';
    const deep = rim.y - this.size * 3;
    yield* this.tween(secs, (t) => {
      this.pos.x = from.x + (rim.x - from.x) * Math.min(1, t * 2);
      this.pos.y = from.y + (deep - from.y) * t * t;
      p.pitch = 1.3 * Math.min(1, t * 3);
      p.flap = 0.9;
      p.head = -0.6;
    });
  }

  /** Out of an opening again, up over its rim and away on the wing. */
  protected *outOf(rim: Vec): Script {
    this.pos = { x: rim.x, y: rim.y - this.size * 3 };
    this.pose.pitch = 1.2;
    yield* this.tween(0.5, (t) => {
      this.pos.y = rim.y - this.size * 3 * (1 - t) + 1.5 * t;
      this.pose.flap = Math.sin(t * 40) * 0.6;
    });
    this.rim = null;
    this.pose.head = 0;
    this.vel = { x: this.pose.facing * this.flight.cruiseSpeed * 0.5, y: 4 };
    yield* this.flyTo({ x: rim.x + rand(8, 16), y: rim.y + rand(6, 10) }, { land: false });
  }

  /** Stage units it runs before it leaves the water. */
  protected runUp = 8;

  /** How far it slides on along the water as it lands, in units, throwing up spray (offAndBack); 0 settles where it comes down. */
  protected skid = 0;

  /** runOnWater, and off the water (or the ground) at its end at running speed, with no stop to wind up. */
  protected *runOff(to: number, secs: number, pose: Partial<NumericPose>): Script {
    const speed = (to - this.pos.x) / secs / (1 - RUN_EASE / 2);
    yield* this.runOnWater(to, secs, pose);
    this.airborne = true;
    this.airTime = 0;
    this.vel = { x: speed, y: 3 + 10 * this.flight.power };
  }

  /**
   * Off the water with a run of `runUp` units (less if there is less water), in along it toward the shore; straight on
   * over the beach at `height` body lengths, round wide and level at `out` (or its room's edge), and back down on the
   * water. With `ease` it levels out as it settles. In a flock all of it is in the flock's room.
   */
  protected *offAndBack(runUp: number, pose: Partial<NumericPose>, { out = 8, height = 0.9, ease = false } = {}): Script {
    const range = this.world.swimRange()!;
    const lo = Math.max(range[0], this.box?.x[0] ?? 0);
    const hi = Math.min(range[1], this.box?.x[1] ?? 100);
    const run = Math.min(runUp, (hi - lo) * 0.85);
    // Out far enough to have the whole run ahead of it.
    const start = Math.max(this.pos.x, lo + run);
    if (!this.afloat) yield* this.flyOver({ x: start, y: 0 });
    // All the way out: stopping short beside a flockmate could leave it no run at all (0 units in 0 s has no speed).
    else yield* this.moveOnGround(start, 2, true);
    const to = Math.max(lo, this.pos.x - run);
    const width = this.size * 1.2;
    const turn = this.within(out + width, 8 + width);
    // One that springs up (springUp) needs no run.
    if (runUp) yield* this.runOff(to, 0.09 * (this.pos.x - to), pose);
    else yield* this.takeOff({ x: turn, y: this.size * height });
    yield* this.flyTo({ x: turn, y: this.size * height }, { land: false });
    yield* this.swingRound(Math.min(width, Math.max(1, turn - (this.box?.x[0] ?? 0))));
    if (this.skid) return yield* this.plowIn(lo, hi);
    const down = rand(lo + (hi - lo) * 0.4, ease ? hi - 6 : hi);
    this.claim = { x: this.flock?.on ? this.clearWater(down) : down, y: 0 };
    yield* this.flyTo(this.claim, { ease });
    yield* this.relax();
  }

  /**
   * On to the right, the way it comes back from the beach, and down heavily between `lo` and `hi`, then plows on along the
   * surface for `skid` units, slowing to a stop: in the longest stretch of water ahead with no flockmate on it, less far
   * if that is shorter.
   */
  private *plowIn(lo: number, hi: number): Script {
    const gap = MIN_GAP * this.size + 0.2;
    // The water from a short glide ahead of it on, and the flockmates in it.
    const near = Math.max(this.pos.x + 10, lo);
    const marks = [near - gap, ...this.matesOnWater().filter((x) => x > near - gap && x < hi + gap).sort((a, b) => a - b), hi + gap];
    const [a, b] = marks.slice(1).map((x, i) => [marks[i] + gap, x - gap]).reduce((p, q) => (q[1] - q[0] > p[1] - p[0] ? q : p));
    const far = Math.min(this.skid, b - a);
    if (far < 1) {
      // No room to slide: it just settles.
      this.claim = { x: this.clearWater(near), y: 0 };
      yield* this.flyTo(this.claim);
      return yield* this.relax();
    }
    const down = rand(a, b - far);
    this.claim = { x: down + far, y: 0 };
    // Low over the water, then straight down onto it at the speed it flies.
    yield* this.flyTo({ x: down - 4, y: 2 }, { land: false });
    const speed = Math.max(8, this.vel.x);
    const slope = this.pos.y / Math.max(1, down - this.pos.x);
    while (this.pos.y > 0) {
      const dt: number = yield;
      this.airTime += dt;
      this.follow({ x: this.pos.x + speed * dt, y: Math.max(0, this.pos.y - slope * speed * dt) }, dt);
    }
    const from = this.pos.x;
    // Short of one that has swum into its way since.
    const x = Math.max(from, Math.min(this.claim.x, ...this.matesOnWater().filter((m) => m > from).map((m) => m - gap)));
    this.touchDown();
    this.world.burst('splash', from, 0, 12, 1);
    // At that speed at first, slowing evenly.
    const secs = (2 * (x - from)) / speed;
    for (let t = 0, wet = 0; t < secs; ) {
      t = Math.min(secs, t + (yield));
      const u = t / secs;
      this.pos.x = from + (x - from) * (2 * u - u * u);
      if (t < wet) continue;
      wet = t + 0.05;
      this.world.burst('splash', this.pos.x + this.size * 0.3, 0, 3, 1);
    }
    yield* this.relax();
  }

  /** A running takeoff from the water (coots): a long run over the surface, then a short, low flight. */
  protected *runAndFly(): Script {
    const range = this.world.swimRange();
    if (!range || !this.afloat) return;
    const dir = this.pos.x - range[0] > range[1] - this.pos.x ? -1 : 1;
    // The run, the flight and the landing all fit in the water ahead, so it never turns back in the air.
    const room = dir > 0 ? range[1] - this.pos.x : this.pos.x - range[0];
    const to = this.pos.x + dir * Math.min(rand(17, 22), room * 0.6);
    yield* this.runOff(to, 0.12 * Math.abs(to - this.pos.x), { pitch: 0.25, neck: 0.4, head: 0 });
    // Then a while in the air, low over the water: on to the far side and back, turning as often as the water takes,
    // for `airSeconds` (a short flight in a flock lasts 1-15 s, feet under about 3 m [TR13, BN]: research/birds/rallidae.md).
    // Seen from the side, a level loop: out, round edge-on at the far end, back, round again (soarCircles).
    // Over the whole water, from the end ahead of it: it flies straight on to that end, so its one turn back is the
    // loop's own, edge-on (soarCircles).
    const radius = Math.max(4, (range[1] - range[0]) / 2 - 3);
    const center = { x: (range[0] + range[1]) / 2, y: rand(2.5, 4) };
    yield* this.soarCircles(rand(...this.airSeconds) - 1.5, center, radius, { rise: 0, flapping: true, from: dir });
    yield* this.flyOver({ x: clamp(this.pos.x + this.pose.facing * 6, range[0] + 1, range[1] - 1), y: 0 });
  }

  /**
   * How far to the side to come up from a dive made at its own place in a raft: on the side with more room, and only as
   * far as the gap leaves, so it never surfaces on a neighbour (MIN_GAP).
   */
  protected surfaceBeside(): number {
    const others = (this.flock?.birds ?? []).filter((b) => b !== this.me).map((b) => b.pos.x - this.pos.x);
    const room = (side: number) => Math.min(Infinity, ...others.filter((d) => d * side > 0).map(Math.abs));
    const side = room(1) >= room(-1) ? 1 : -1;
    return side * Math.min(rand(1, 2), Math.max(0, room(side) - (MIN_GAP * this.size + 0.1)));
  }

  /**
   * Paddling slowly along the surface toward `dir` for `secs` with the head dipped into the water, looking down: all
   * the way under (auks), or in `pose` (a loon's is pushed forward and partly under). `far` is how far it swims, units.
   */
  protected *swimPeering(dir: 1 | -1, pose: Partial<NumericPose> = { neck: -0.35, head: -1.1, pitch: -0.1 }, secs: [number, number] = [1, 1.6], far: [number, number] = [1.5, 3]): Script {
    const [lo, hi] = this.world.swimRange()!;
    this.pose.facing = dir;
    yield* this.poseTo(pose, 0.3);
    const from = this.pos.x;
    let to = clamp(this.inBoxX(from + dir * rand(...far)), lo, hi);
    if (this.flock?.on) {
      // Up to a place clear of the others, unless that is behind it.
      const clear = this.clearWater(to);
      if ((clear - from) * dir > 0) to = clear;
    }
    yield* this.tween(rand(...secs), (t) => {
      this.pos.x = from + (to - from) * t;
      this.pose.stride = Math.sin(t * 14);
    });
    this.pose.stride = 0;
  }

  /** The last thing it does before a dive for food (see diveUnder), right where it goes under. */
  protected *poise(): Script {}

  /**
   * Go under, swim to the food and take it there, and come up again. Loons, grebes, cormorants,
   * sea ducks and auks are unrelated and all hunt this way, so the routine lives here. Without food
   * it surfaces `dx` away. `spring` is how high the forward jump is that some of them make to get under, or works it out there from how far
   * ahead the dive takes the body. Without food, `on` says how far the
   * body slides on ahead while it goes down, and how deep, as a share of the water there: two birds diving side by side
   * part under water instead of becoming one shape.
   */
  protected *diveUnder(seconds: number, dx: number, spring: number | ((far: number) => number) = 0, on?: { ahead: number; deep: number }): Script {
    const water = this.world.habitat.water;
    if (!this.afloat || !water) return;
    const p = this.pose;
    // The last catch is swallowed before it goes under again.
    this.hold(null);
    let from = { ...this.pos };
    const [lo, hi] = this.world.swimRange()!;
    // How far ahead of the body the bill is in each swimming pose: bill down to the bottom, level after a fish.
    const BOTTOM: Partial<NumericPose> = { pitch: -0.5, neck: -0.3, head: -0.6 };
    const LEVEL: Partial<NumericPose> = { pitch: -0.1, neck: 0.1, head: -0.1 };
    const lead = (reach: Partial<NumericPose>) => {
      const saved = { ...p };
      const y0 = this.pos.y;
      this.pos.y = -DEEP;
      Object.assign(p, reach, { facing: 1 });
      const tip = this.billTip();
      const off = { x: tip.x - this.pos.x, y: tip.y - this.pos.y };
      Object.assign(p, saved);
      this.pos.y = y0;
      return off;
    };
    const ahead = Math.max(lead(BOTTOM).x, lead(LEVEL).x);
    // Food at least a bill's reach away, so it swims forward to it rather than backing up under the bill.
    // A fish already showing (where the bird picked its spot on the surface) swims to the one it dives for.
    const shown = this.world.prey && { x: this.world.prey.x, y: this.world.prey.y };
    const caught = this.catchPoint(from.x + dx, from.x, ahead + 0.3 + this.diving.bottomRun);
    if (shown && this.world.prey) Object.assign(this.world.prey, shown);
    // Paddle on the surface first to food farther off than a dive's swim, or back off from food nearer than the bill
    // reaches, so it dives forward onto it.
    if (caught) {
      const gap = caught.x - from.x;
      const side = Math.sign(gap) || p.facing;
      const [swim, start] = this.diving.bottomRun ? [ahead + this.diving.bottomRun + 3, ahead + this.diving.bottomRun] : [8, 5];
      const to = Math.abs(gap) > swim ? caught.x - side * start : Math.abs(gap) < ahead + this.diving.bottomRun * 0.7 ? caught.x - side * (ahead + 0.3 + this.diving.bottomRun) : null;
      if (to !== null && Math.abs(clamp(to, lo, hi) - from.x) > 0.3) {
        // Its clear place first, so it paddles there at the pace of the way it has to go.
        const spot = this.flock?.on ? this.clearWater(clamp(to, lo, hi)) : clamp(to, lo, hi);
        yield* this.moveOnGround(spot, this.paceTo(spot, 1), true);
        from = { ...this.pos };
      }
    }
    // Bottom food is taken from just above it, so the head stays clear of the seabed.
    // A bird that strains the mud has its bill in it.
    const into = this.diving.strains ? 0.35 : 0;
    const food = caught && caught.y <= this.world.floorY(caught.x) + 0.8 ? { x: caught.x, y: caught.y + (into ? -into : 0.4) } : caught;
    const goal = food ?? { x: clamp(from.x + dx, lo, hi), y: this.world.floorY(clamp(from.x + dx, lo, hi)) * 0.5 };
    if (Math.abs(goal.x - from.x) > 0.3) p.facing = goal.x > from.x ? 1 : -1;
    const bottom = !!food && goal.y <= this.world.floorY(goal.x) + 0.8;
    // All the way under if the water is deep enough there, and never into the bottom.
    const under = -(this.frame.b * 1.85 + 0.2);
    const STEEP: Partial<NumericPose> = { pitch: -1.3, neck: -0.2, head: -0.3 };
    // Where the body goes for the bill to be at the food in a pose: never back past where it went under, and never
    // into the bottom, at the body or at the bill.
    const place = (reach: Partial<NumericPose>) => {
      const off = lead(reach);
      const bodyX = clamp(on && !food ? from.x + p.facing * on.ahead : p.facing === 1 ? Math.max(from.x, goal.x - off.x) : Math.min(from.x, goal.x + off.x), lo, hi);
      const billFloor = this.world.floorY(bodyX + p.facing * off.x) + (into ? -into : 0.1) - off.y;
      // Never above the surface: in the shallows, bill down, there may be a little less water than the bird is deep.
      const bodyY = Math.min(-0.06, Math.max(this.world.floorY(bodyX) + 0.1, billFloor, bottom ? goal.y - off.y : Math.min(under, on && !food ? this.world.floorY(bodyX) * on.deep : goal.y - off.y)));
      const bill = { x: bodyX + p.facing * off.x, y: bodyY + off.y };
      return { reach, off, bodyX, bodyY, miss: Math.hypot(bill.x - goal.x, Math.max(0, bill.y - goal.y)) };
    };
    // Level after a fish, bill down for the bottom; head down, steeper, when that leaves the bill short of the food
    // (food nearer than the bill reaches, or shallows that hold the body up).
    // Heading down the slope of the bottom, the bill gets into the mud at a slant in between.
    const SLANT: Partial<NumericPose> = { pitch: -0.85, neck: -0.45, head: -0.8 };
    const tries = (!bottom ? [LEVEL, BOTTOM, STEEP] : into ? [BOTTOM, SLANT, STEEP] : [BOTTOM, STEEP]).map(place);
    const best = food ? (tries.find((t) => t.miss < 0.5) ?? tries.reduce((a, b) => (b.miss < a.miss ? b : a))) : tries[0];
    const { reach, off, bodyX, bodyY } = best;

    // Under water it paddles with its feet, flies with its wings, or both (DiveProfile.stroke).
    const wings = this.diving.stroke !== 'feet';
    const feet = this.diving.stroke !== 'wings';
    const stroke = (kick: number, s: number) => {
      if (feet) p.stride = Math.sin(kick * 12);
      if (wings) {
        p.wings = 'open';
        p.sweep = this.diving.fold;
        p.flap = (1 - this.diving.fold) * Math.sin(s * TAU * this.diving.flapHz);
        // No higher than the water over it: in the shallows the tip would stick out.
        while (p.flap > this.diving.fold - 0.95 && this.wingTip().y > -0.1) p.flap -= 0.05;
      }
    };
    if (food) yield* this.poise();
    const leap = typeof spring === 'number' ? spring : spring(Math.abs(bodyX - from.x));
    // Over and under in a forward roll: with a leap the head comes up first, without one it goes on down from where
    // the bird was looking.
    const neck = leap ? 0.95 : p.neck;
    const pitch = leap ? 0 : p.pitch;
    const head = leap ? 0 : p.head;
    // One already riding low (rideLow) goes on from the depth it is at.
    const low = this.lowInWater();
    // A leap goes forward as it rises and falls, no farther than where the dive takes the body anyway.
    const forward = p.facing * Math.min(1.5 * leap, Math.abs(bodyX - from.x));
    // Out of the water the body stands on its legs, higher than it floats. Crouched by `sunk` it is where it floated: it
    // straightens as the leap rises and crouches again as it falls, so neither starts or ends with a jump in one frame.
    const { cy, b, legFull } = this.frame;
    const swell = () => this.world.swell(this.pos.x);
    const flat = cy - swell();
    const sunk = () => 1 + (b * 0.85 - flat - swell()) / legFull;
    yield* this.tween(0.3, (t) => {
      p.pitch = pitch + (-0.9 - pitch) * t;
      p.neck = neck + (0.15 - neck) * t;
      // Half-open wings are out already as it goes under.
      if (wings && this.diving.fold) Object.assign(p, { wings: 'open', sweep: this.diving.fold, flap: (1 - this.diving.fold) * Math.sin(Math.PI * t) });
      const up = Math.sin(Math.PI * t);
      this.pos.y = low + (leap ? leap * up : -0.3 * t);
      // It counts as afloat until it is 0.05 up (see afloat).
      if (leap) p.crouch = t < 1 ? sunk() * (1 - clamp((this.pos.y - 0.05) / (leap - 0.05), 0, 1)) : 0;
      // Already sliding on, at the speed it keeps on the way down.
      if (leap) this.pos.x = from.x + forward * t;
      else if (on && !food) this.pos.x = from.x + ((bodyX - from.x) * 0.3 * t) / (0.3 + seconds * 0.6);
    });
    // A bird that slips under without a leap hardly leaves a ripple.
    this.world.burst('splash', this.pos.x, 0, leap ? 4 : 1);
    const start = { ...this.pos };
    // Out of its lane on the water (depth) as it goes under: farther off, it would be drawn over the water.
    const lane = Math.min(0, this.depth);
    if (lane) this.depthTo = 0;
    // A fish swims on and meets the bill; food on the bottom stays where it is.
    const units = this.world.food.find((f) => f.kind === this.meal?.kind)?.units.length;
    const fish = food && !units ? this.world.prey : null;
    const swim = fish && { from: { x: fish.x, y: fish.y }, to: { x: bodyX + p.facing * off.x, y: bodyY + off.y } };
    // Down and along to the food, paddling, for as long as the way there takes at half its flying speed.
    yield* this.tween(Math.max(seconds * 0.6, Math.abs(bodyX - start.x) / (this.cruise / 2)), (t) => {
      if (fish && swim) Object.assign(fish, { x: swim.from.x + (swim.to.x - swim.from.x) * t, y: swim.from.y + (swim.to.y - swim.from.y) * t });
      if (lane) this.depth = lane * (1 - Math.min(1, 3 * t));
      this.pos.x = start.x + (bodyX - start.x) * t;
      this.pos.y = start.y + (bodyY - start.y) * (1 - (1 - t) ** this.diving.quickUnder);
      // Down early, it goes on along the bottom, not through it.
      if (this.diving.quickUnder > 1) this.pos.y = Math.max(this.pos.y, Math.min(start.y, this.world.floorY(this.pos.x) + 0.1));
      p.pitch = -0.9 + (0.9 + (reach.pitch ?? 0)) * t;
      p.neck = 0.15 + ((reach.neck ?? 0) - 0.15) * t;
      p.head = head + ((reach.head ?? 0) - head) * t;
      stroke(t * seconds, t * seconds * 0.6);
    });
    // The fish or mussel is right at the bill as it takes it.
    if (food) {
      this.aimAt(this.billTip());
      if (this.diving.pries) yield* this.pryLoose(this.diving.pries, feet);
      if (this.diving.strains) yield* this.strainMud(this.diving.strains);
      else this.take(Infinity);
      if (this.diving.eatsBelow && Math.random() < this.diving.eatsBelow) {
        // Down it goes with a toss of the head, there on the bottom, still kicking to stay down.
        yield* this.alongside(this.poseTo({ neck: p.neck + 0.2, head: p.head + 0.5 }, 0.3), () => feet && (p.stride = Math.sin(this.world.time * 12)));
        this.hold(null);
      }
    }
    // Back up to the surface with it.
    // Where it comes up: on ahead, or back past where it went under if the shore or the edge is too near ahead.
    const deep = { ...this.pos };
    const was = { pitch: p.pitch, neck: p.neck, head: p.head };
    let up = clamp(deep.x + p.facing * this.diving.surfaceReach, lo, hi);
    const back = clamp(deep.x - p.facing * this.diving.surfaceReach, lo, hi);
    if (Math.abs(back - from.x) > 2 * Math.abs(up - from.x)) {
      up = back;
      p.facing = p.facing === 1 ? -1 : 1;
    }
    // In a flock, only where there is room among the birds on the water.
    if (this.flock?.on) {
      up = this.clearWater(up);
      this.claim = { x: up, y: 0 };
      if (Math.abs(up - deep.x) > 0.3) p.facing = up > deep.x ? 1 : -1;
    }
    // As long as the way there takes at half its flying speed: to a clear place far off it would shoot through the water.
    yield* this.tween(Math.max(seconds * (this.diving.buoyant ? 0.3 : 0.4), Math.abs(up - deep.x) / (this.cruise / 2)), (t) => {
      this.pos.x = deep.x + (up - deep.x) * t;
      // A buoyant bird is still rising fast when it gets there.
      this.pos.y = deep.y * (this.diving.buoyant ? Math.sqrt(1 - t) : 1 - t);
      p.pitch = was.pitch + (0.6 - was.pitch) * Math.sin(Math.PI * t * 0.9);
      // The head comes up over the first part of the rise, not in one frame.
      const k = Math.min(1, t * 5);
      p.neck = was.neck + (0.6 - was.neck) * k;
      p.head = was.head * (1 - k);
      stroke(t * seconds, seconds * (0.6 + 0.4 * t));
    });
    this.pos = { x: up, y: 0 };
    p.stride = 0;
    if (wings) Object.assign(p, { wings: 'folded', flap: 0, sweep: 0 });
    this.world.burst('splash', up, 0, this.diving.buoyant ? 8 : 3);
    if (this.diving.buoyant) {
      let s = 0;
      while (s < 1.2) {
        s += yield;
        p.heave = 0.14 * this.size * Math.exp(-3 * s) * Math.sin(s * TAU * 1.7);
      }
      p.heave = 0;
    }
    // Shown at the surface for a moment, then swallowed.
    if (food && this.pose.carry) this.holdTimer = 1.2;
    yield* this.relax(0.25);
  }

  /**
   * Slip under and chase a fish, for `seconds`, up again at `up` (unset: a little on from the catch). It sinks forward
   * without tipping up; the fish flees ahead of the bill, doubles back past the bird, and the bird turns after it and
   * catches it on the way back. `reach` is how far out the chase goes. In a flock every bird has its own fish, and with
   * `lane` its own water: `at` (0..1) along the stretch the chases turn in, near the surface or `deep`. `plunge` is for
   * a bird that does both: true arches the neck, throws itself forward and steeply down and goes to the bottom of its
   * range; false slips under and stays near the top of it.
   */
  protected *chaseUnder(seconds: number, reach: number, up?: number, lane?: { at: number; deep: boolean }, plunge?: boolean): Script {
    const m = this.mealRange();
    if (!this.afloat || !m) return yield* this.diveUnder(seconds, this.diveDx(reach));
    const p = this.pose;
    this.hold(null);
    const { floorY } = this.world;
    const [lo, hi] = this.world.swimRange()!;
    const x0 = this.pos.x;
    const bill = Math.abs(this.billTip().x - x0);
    const seen = this.takeLead();
    const dir = this.chaseDir();
    const under = -(this.frame.b * 1.85 + 0.2);
    // The nearest in it can swim all the way under with its bill toward the shore.
    const near = this.deepEnough + bill;
    // How deep the body swims at x: the bill, a little above it, from half its limit down, as far as the bottom leaves room.
    const billUp = this.frame.b * 1.15;
    const swim = (x: number, facing: number) => {
      const bed = floorY.call(this.world, Math.min(x, x + facing * bill)) + 0.6;
      if (lane) return Math.max(bed, lane.deep ? -this.diving.depth : under);
      const top = Math.max(bed, -this.diving.depth * 0.5 - billUp);
      const bottom = Math.max(bed, -this.diving.depth * 0.9 - billUp);
      return plunge === undefined ? rand(Math.min(top, bottom), top) : plunge ? bottom : top;
    };
    // Out as far as leaves the fish water ahead and the catch in the school.
    const turns = dir > 0 ? [near + 1, 95 - bill] : [near, m[1] - bill - 1];
    const out = lane ? turns[0] + (turns[1] - turns[0]) * lane.at : dir > 0 ? clamp(Math.max(x0 + reach, m[0] + bill + 3), near + 1, 95 - bill) : clamp(Math.min(x0 - reach, m[1] - bill - 3), near, hi);
    const turnBack = lane ? 2.5 : 5;
    const back = dir > 0 ? Math.max(out - turnBack, Math.min(out, Math.max(near, m[0] + bill))) : Math.min(out + turnBack, Math.max(out, m[1] - bill));
    const yOut = swim(out, dir);
    const yBack = swim(back, -dir);
    p.facing = dir as 1 | -1;
    const wet = (x: number, y: number) => clamp(y, floorY.call(this.world, x) + 0.5, -0.8);
    const first = seen ?? { x: x0 + dir * (bill + 6), y: wet(x0 + dir * (bill + 6), under - 1) };
    this.aimAt({ x: first.x, y: first.y });
    const fish = this.world.prey!;
    if (this.look.catchSize) fish.scale = this.fishScale(1.5);
    if (this.flock?.on) {
      this.world.prey = null;
      this.world.chased.push(fish);
    }
    const put = (x: number, y: number) => {
      if (Math.abs(x - fish.x) > 0.01) fish.facing = x > fish.x ? 1 : -1;
      Object.assign(fish, { x, y: wet(x, y) });
    };
    if (plunge) yield* this.poseTo({ neck: 1, neckExt: 1.2, neckCurve: 1, head: -0.7, pitch: 0.1 }, 0.35);
    // Sinks forward, head first but near level.
    const was = { pitch: p.pitch, neck: p.neck, neckExt: p.neckExt, head: p.head, neckCurve: p.neckCurve };
    const tip = plunge ? -1 : -0.35;
    const x1 = x0 + dir * 2.5;
    const y1 = Math.max(under, floorY.call(this.world, x1) + 0.3);
    this.world.burst('splash', x0, 0, plunge ? 4 : 1);
    let clock = 0;
    const kick = (t: number) => (p.stride = Math.sin((clock + t) * 12));
    yield* this.tween(0.9, (t) => {
      this.pos = { x: x0 + (x1 - x0) * t, y: y1 * t * (0.4 + 0.6 * t) };
      // A plunge tips over at once, the rump up as the head goes in.
      p.pitch = was.pitch + (tip - was.pitch) * (plunge ? Math.min(1, 2 * t) : t);
      p.neckCurve = was.neckCurve * Math.max(0, 1 - 3 * t);
      p.neck = was.neck + (-0.1 - was.neck) * t;
      p.neckExt = was.neckExt + (1.2 - was.neckExt) * t;
      p.head = was.head + (-0.3 - was.head) * t;
      kick(t * 0.9);
    });
    clock += 0.9;
    // Swimming from here to there with the bill level and the fish `gap` ahead of it, closing.
    const pursue = (secs: number, to: Vec, gap: [number, number], from?: Vec) => {
      const a = { ...this.pos };
      const [pitch, neck, head] = [p.pitch, p.neck, p.head];
      const slope = clamp(Math.atan2(to.y - a.y, Math.abs(to.x - a.x) || 1), -0.5, 0.5);
      return this.tween(secs, (t) => {
        this.pos = { x: a.x + (to.x - a.x) * t, y: a.y + (to.y - a.y) * t };
        const k = Math.min(1, t / 0.25);
        const tilt = slope * (1 - t * t);
        p.pitch = pitch + (tilt - pitch) * k;
        p.neck = neck + (tilt - neck) * k;
        p.head = head + (tilt - head) * k;
        kick(t * secs);
        const tip = this.billTip();
        const j = from ? Math.min(1, t / 0.4) : 1;
        const x = tip.x + p.facing * (gap[0] + (gap[1] - gap[0]) * t);
        const y = tip.y + 0.7 * Math.sin(t * 9.42) * (1 - t);
        put(from ? from.x + (x - from.x) * j : x, from ? from.y + (y - from.y) * j : y);
      });
    };
    const left = seconds - 0.9 - 0.8 - 1.1;
    yield* pursue(left * 0.6, { x: out, y: yOut }, [5, 1.5], { x: fish.x, y: fish.y });
    clock += left * 0.6;
    // Round to the other side, edge-on as it turns, swinging out by `wide`.
    const wheel = (secs: number, wide: number, each?: (t: number) => void) => {
      const { x } = this.pos;
      const side = p.facing;
      return this.tween(secs, (t) => {
        this.pos.x = x + side * wide * Math.sin(Math.PI * t);
        p.roll = edgeOn(Math.abs(2 * t - 1));
        p.facing = (t < 0.5 ? side : -side) as 1 | -1;
        kick(t * secs);
        each?.(t);
      });
    };
    // The fish doubles back past it, and it wheels round after it.
    const f0 = { x: fish.x, y: fish.y };
    const f1 = { x: out - dir * (bill + 2.5), y: this.billTip().y };
    yield* wheel(0.8, 1.2, (t) => put(f0.x + (f1.x - f0.x) * t, f0.y + (f1.y - f0.y) * t - 1.5 * Math.sin(Math.PI * t)));
    p.roll = 0;
    clock += 0.8;
    yield* pursue(left * 0.4, { x: back, y: yBack }, [2.5, 0]);
    clock += left * 0.4;
    this.world.chased = this.world.chased.filter((q) => q !== fish);
    this.take(Infinity);
    // Up with it.
    // The others have moved since it went under.
    const top = up !== undefined && this.flock?.on && !lane ? this.clearWater(up) : clamp(up ?? back - dir * 7, lo, hi);
    this.claim = { x: top, y: 0 };
    if ((top - this.pos.x) * p.facing < -0.3 * this.size) {
      yield* wheel(0.5, 0.6);
      p.roll = 0;
      clock += 0.5;
    }
    const { x, y } = this.pos;
    const [pitch, neck, head] = [p.pitch, p.neck, p.head];
    const rise = Math.max(1.1, Math.abs(top - x) / 7);
    yield* this.tween(rise, (t) => {
      this.pos = { x: x + (top - x) * t, y: y * (1 - t) };
      p.pitch = pitch * (1 - t) + 0.35 * Math.sin(Math.PI * t);
      p.neck = neck + (0.6 - neck) * t;
      p.head = head * (1 - t);
      kick(t * rise);
    });
    this.pos = { x: top, y: 0 };
    p.stride = 0;
    this.world.burst('splash', top, 0, 3);
    if (p.carry) this.holdTimer = 1.2;
    yield* this.relax(0.25);
  }

  /**
   * Swimming level with the whole head under, crown and all (`pose`), looking about, pick `bites` pieces off what grows
   * close under the surface: at each the head goes down to it, jabs, tugs it off and draws back. In a flock it goes to
   * a piece with room for it on the water.
   */
  protected *pickUnder(bites: number, pose: Partial<NumericPose> = { neck: -1.2, neckExt: 1.6, head: -0.15, pitch: -0.12 }): Script {
    const p = this.pose;
    const [lo, hi] = this.world.swimRange()!;
    const STEEP = -1.45;
    // The bill's place from the bird's on still water, with the head at an angle.
    const tip = (head: number, facing: 1 | -1) => {
      const at = this.billWith({ ...pose, head, facing });
      return { x: at.x - this.pos.x, y: at.y - this.pos.y - p.heave - this.world.swell(this.pos.x) };
    };
    const deepest = tip(STEEP, 1).y - 0.1;
    yield* this.poseTo(pose, 0.35);
    for (let i = 0; i < bites; i++) {
      const pieces = this.world.food.find((f) => f.kind === this.meal?.kind)?.units.filter((u) => !u.gone && u.y > deepest) ?? [];
      const spots = pieces.flatMap((u) =>
        ([1, -1] as const).map((facing) => {
          // The head tips down as far as it takes for the bill to be on it.
          let head = STEEP;
          while (head < -0.3 && tip(head, facing).y < u.y) head += 0.03;
          return { u, facing, head, x: u.x - tip(head, facing).x };
        }),
      );
      const ok = spots.filter((s) => s.x >= lo && s.x <= hi && this.inBoxX(s.x) === s.x);
      const clear = ok.filter((s) => this.clearOf({ x: s.x, y: 0 }, MIN_GAP + 0.05));
      const pool = clear.length ? clear : ok;
      if (!pool.length) break;
      // One it swims forward to, a little way on, inshore if there is room, and not past the others on the water.
      const passes = (x: number) => (this.flock?.birds ?? []).filter((b) => b !== this.me && b.afloat && (b.pos.x - this.pos.x) * (b.pos.x - x) < 0).length;
      const cost = (s: (typeof pool)[number]) => 25 * passes(s.x) + (Math.sign(s.x - this.pos.x) === s.facing ? 0 : 20) + Math.abs(Math.abs(s.x - this.pos.x) - (this.flock?.on ? 0 : 2)) + (s.u.x < 72 ? 0 : this.flock?.on ? 2 : 12);
      const go = pool.reduce((q, s) => (cost(s) < cost(q) ? s : q));
      // Hemmed in by the others: that was its last bite.
      if (i && this.flock?.on && (!clear.length || cost(go) >= 25)) break;
      this.claim = { x: go.x, y: 0 };
      yield* this.moveOnGround(go.x, 0.8, true);
      p.facing = go.facing;
      // Between waves, with time for the peck before the next one gets here.
      const near = () => this.world.surf > 0 && this.world.crest > go.x && this.world.crest - go.x < WAVE.speed * 0.8;
      while (this.world.swell(this.pos.x) > 0.05 || near()) yield;
      yield* this.poseTo({ head: go.head + 0.4, headThrust: -0.5 }, 0.3);
      yield* this.poseTo({ head: go.head, headThrust: 0 }, 0.1);
      yield* this.wait(0.1);
      if (this.atFood()) this.take(0.6, go.u);
      // Tugged off, and the head back up to look for the next.
      yield* this.poseTo({ head: go.head - 0.2, headThrust: -0.6 }, 0.12);
      yield* this.poseTo({ head: pose.head, headThrust: 0 }, 0.35);
      yield* this.wait(0.3);
    }
    yield* this.relax(0.3);
  }

  /**
   * On foot over rocks whose top is at `top(x)`, to x: up out of the water onto them, or down off them and in. It hauls
   * its breast up over the edge, waddles up, and slips back in on its belly. Out of the water it walks on the near face
   * of the rocks, `near` units down from their top (see depth), so neither foot hangs over a slope.
   */
  protected *clamberTo(x: number, top: (x: number) => number, speed = 2.4, near = 0): Script {
    const p = this.pose;
    const dir = x > this.pos.x ? 1 : -1;
    p.facing = dir;
    // How much higher the body is lying on a rock than afloat (see frame).
    const up = this.frame.b * (0.4 + this.look.draft);
    if (this.afloat) {
      this.world.burst('splash', this.pos.x, 0, 4, -dir);
      yield* this.poseTo({ heave: up, pitch: 0.35 }, 0.3);
    } else p.crouch = 1;
    let phase = 0;
    while (Math.abs(x - this.pos.x) > 0.01) {
      const dt = yield;
      const step = Math.min(speed * dt, Math.abs(x - this.pos.x));
      this.pos.x += dir * step;
      const y = top(this.pos.x);
      // Between the water, which may have a wave under it, and the rock the body goes on from the height it was at.
      const swam = this.afloat;
      const body = () => this.pos.y + this.frame.cy;
      const was = body();
      if (y <= 0.06) {
        // At the edge: in the water, or not yet out of it.
        if (this.pos.y > 0) {
          this.pos.y = this.depth = this.depthTo = 0;
          p.crouch = 0;
          p.heave += was - body();
          this.world.burst('splash', this.pos.x, 0, 6, dir);
          return yield* this.relax(0.35);
        }
        continue;
      }
      this.pos.y = y;
      this.depth = this.depthTo = Math.min(near, y);
      phase += (step * TAU) / (this.size * 0.35);
      p.stride = Math.sin(phase);
      p.heave = 0;
      // Flat on its belly at the water's edge, up on its feet as it gets clear of it, leaning into the slope.
      const k = Math.min(1, 6 * dt);
      if (swam) p.crouch += (body() - was) / this.frame.legFull;
      else p.crouch += ((y < 0.12 ? 1 : clamp(1.2 - y * 1.6, 0.15, 1)) - p.crouch) * k;
      p.pitch += (Math.atan(((top(this.pos.x + dir) - y) || 0) * 0.8) + 0.05 - p.pitch) * k;
    }
    p.stride = 0;
  }

  /**
   * Under water, wrench at what the bill has hold of, `times`: the whole body levers up and down about the bill, which
   * stays in the crevice, kicking hard (`feet`).
   */
  protected *pryLoose(times: number, feet = true): Script {
    const p = this.pose;
    const { y } = this.billTip();
    const { head, pitch } = p;
    const hold = () => {
      this.pos.y = Math.min(-0.4, this.pos.y + y - this.billTip().y);
      if (feet) p.stride = Math.sin(this.world.time * 24);
    };
    for (let i = 0; i < times; i++) {
      const way = i % 2 ? 1 : -1;
      yield* this.alongside(this.poseTo({ pitch: pitch + 0.32 * way, head: head - 0.5 * way }, 0.2), hold);
      yield* this.wait(0.06);
    }
    yield* this.alongside(this.poseTo({ pitch, head }, 0.14), hold);
  }

  /** A puff of mud hanging in the water. */
  protected stirMud(x: number, y: number) {
    this.world.emit('dust', x + rand(-0.5, 0.5), y - this.depth, { vx: rand(-0.6, 0.6), vy: rand(0.3, 1), gravity: 0, floor: STAGE.bottom, life: 0.9, r: rand(0.2, 0.4) });
  }

  /** Marches in place for `secs`, each foot stamping `hz` times a second: it spatters wet sand, or in the water stirs up the bottom. `each(t)` runs every frame. */
  protected *tread(secs: number, hz: number, each?: (t: number) => void): Script {
    const p = this.pose;
    const w = TAU * hz;
    for (let t = 0, steps = 0; t < secs; ) {
      t += yield;
      p.stride = Math.sin(t * w);
      p.crouch = 0.15 + 0.1 * Math.abs(Math.sin(t * w));
      p.head = -0.4;
      if (Math.floor((t * w) / Math.PI) > steps) {
        steps++;
        const x = this.pos.x + (steps % 2 ? 0.4 : -0.4);
        if (this.pos.y < 0) for (let i = 0; i < 4; i++) this.stirMud(x + rand(-1, 1), this.pos.y + 0.2);
        else this.world.burst('dust', x, 0.1, 2);
      }
      each?.(t);
    }
    p.stride = 0;
  }

  /** Into the shallows on foot, to stand on the bottom at x, or as far out as it can stand (standMax): a bird swimming there puts its feet down. */
  protected *wadeTo(x: number): Script {
    x = Math.min(x, this.standMax);
    if (this.afloat) {
      yield* this.moveOnGround(x, 1.5, true);
      this.floats = false;
      this.pos.y = this.restY(this.pos.x);
      this.pose.crouch = 1;
      yield* this.relax(0.4);
    } else {
      this.floats = false;
      yield* this.travelTo({ x, y: this.restY(x) }, true);
    }
  }

  /** Seconds it treads with its feet before it digs, to wash the mud off the roots (a swan); 0 doesn't. */
  protected treads = 0;

  /** Its stretch of the shallows while it digs there, one of digSpots. */
  protected digSpot: [number, number] | null = null;

  /** Where it stands to dig: as far out as it can, and in to where its bill still reaches the water; one that treads has its feet in it. */
  get digSite(): FoodSite | null {
    const water = this.world.habitat.water;
    return water && this.digs ? { x: [this.treads ? water.from + 0.3 : water.from - this.groundReach / 2, this.standMax], y: 0, whole: true } : null;
  }

  /**
   * The stretches of it for one bird each, over MIN_GAP apart: all of it for a bird on its own, two for a goose in a flock.
   * ponytail: one row. More could dig at once in rows one behind another (see LANE), once a bird standing out there is drawn with its legs under the water.
   */
  private get digSpots(): [number, number][] {
    const [lo, hi] = this.digSite!.x;
    const gap = (MIN_GAP + 0.02) * this.size;
    const n = this.flock?.on ? 1 + Math.floor((hi - lo) / gap) : 1;
    const wide = (hi - lo - gap * (n - 1)) / n;
    return Array.from({ length: n }, (_, i) => [lo + i * (wide + gap), lo + i * (wide + gap) + wide]);
  }

  /** A place in stretch `spot` with nobody standing by, as far from (or with `near`, near to) where it is as it can be; null if there is none. */
  private digPlace([lo, hi]: [number, number], near = false): number | null {
    const xs = Array.from({ length: 6 }, (_, i) => lo + ((hi - lo) * (i + Math.random())) / 6).filter((x) => this.clearOf({ x, y: this.world.floorY(x) }, MIN_GAP));
    return xs.length ? xs.reduce((a, b) => (Math.abs(b - this.pos.x) < Math.abs(a - this.pos.x) === near ? b : a)) : null;
  }

  /** A stretch to dig in: in its flock's room, not another's, and with a place in it clear of the rest. Null: no room to dig. */
  protected freeDigSpot(): [number, number] | null {
    const site = this.digSite;
    const box = this.box;
    if (!site || (box && (box.x[0] > site.x[0] + 0.5 || box.x[1] < site.x[1] - 0.5 || box.y[0] > 0))) return null;
    const mates = (this.flock?.birds ?? []).filter((b) => b !== this.me) as unknown as SwimmingBird[];
    const gap = MIN_GAP * this.size;
    const free = this.digSpots.filter((s) => !mates.some((b) => b.digSpot && b.digSpot[0] < s[1] + gap && b.digSpot[1] > s[0] - gap) && this.digPlace(s) !== null);
    return free[Math.floor(Math.random() * free.length)] ?? null;
  }

  /**
   * Standing in the shallows, if there is room there, `times` over: a place to stand, and there the bill goes to work (workBottom).
   */
  protected *digInShallows(times: number): Script {
    const spot = (this.digSpot = this.freeDigSpot());
    if (!spot) return;
    const { from } = this.world.habitat.water!;
    const p = this.pose;
    for (let i = 0; i < times; i++) {
      // A step or two on each time, until another bird has come to stand there.
      const x = this.digPlace(spot, !i);
      if (x === null) break;
      yield* this.wadeTo(x);
      // Out from the shore, where the plants grow.
      p.facing = 1;
      yield* this.workBottom();
    }
    // Down on the water again.
    if (this.pos.x > from) {
      yield* this.poseTo({ crouch: 1 }, 0.4);
      this.floats = true;
      this.pos.y = 0;
      this.pose.crouch = 0;
    }
    this.floats = this.ecology.swims;
    // Out of the way of the next one.
    if (this.flock?.on) yield* this.stepAside();
    this.digSpot = null;
  }

  /** Off the shallows it dug in, to a clear spot on the side it is on. */
  protected *stepAside(): Script {
    const { from } = this.world.habitat.water!;
    const aside = (far: number) => (this.afloat ? from + this.size * rand(0.6, far) : this.world.clampLand(from - this.size * rand(0.6, far)));
    let x = aside(1.2);
    for (let k = 0; k < 12 && !this.clearOf({ x, y: 0 }, MIN_GAP); k++) x = aside(1.4 + k * 0.2);
    yield* this.moveOnGround(x, 1.5);
  }

  /**
   * What it does where it stands in the shallows: the bill down to the bottom and into it, digging, then a pull or two until
   * what it has hold of comes loose, and it lifts its head and swallows it.
   */
  protected *workBottom(): Script {
    const p = this.pose;
    if (this.treads) yield* this.tread(this.treads, 1.6);
    yield* this.poseTo({ pitch: this.restingPose().pitch - 0.35, crouch: 0.3, neckExt: this.neckStretch }, 0.3);
    yield* this.reachDown({ neck: -1.3, head: -1.4 }, 0.35, undefined, 0.3);
    const down = { neck: p.neck, head: p.head };
    const jabs = Math.ceil(rand(4, 7));
    for (let j = 0; j < jabs; j++) {
      const bill = this.billTip();
      for (let k = 0; k < 3; k++) this.stirMud(bill.x, bill.y + 0.3);
      yield* this.poseTo({ neck: down.neck + 0.16, head: down.head + 0.3 }, 0.12);
      yield* this.poseTo(down, 0.1);
      yield* this.wait(rand(0.02, 0.1));
    }
    // A grip on it, and it gives a little at each pull.
    yield* this.wait(0.05);
    if (this.atFood()) this.take(1.3);
    const { pitch } = p;
    for (const pull of [0.1, 0.18]) {
      yield* this.poseTo({ pitch: pitch + pull, neck: down.neck + pull * 0.6 }, 0.22);
      yield* this.wait(0.1);
    }
    yield* this.poseTo({ ...this.restingPose() }, 0.3);
    yield* this.swallowCatch();
    yield* this.relax(0.2);
  }

  /** The neck angle that brings the bill tip down to `level(x)` in the pose it is in, or as near as the neck reaches. */
  protected neckTo(level: (x: number) => number): number {
    const p = this.pose;
    const { neck } = p;
    let [lo, hi] = [-1.5, 1.2];
    for (let i = 0; i < 12; i++) {
      p.neck = (lo + hi) / 2;
      const bill = this.billTip();
      if (bill.y > level(bill.x)) hi = p.neck;
      else lo = p.neck;
    }
    p.neck = neck;
    return hi;
  }

  /**
   * Dabbling: for `secs` along `path` (its place, and depth, after t seconds), wading or afloat, held as `hold`, the bill in the water all the
   * while and nibbling to strain it: just under the surface, or with `mud` on the bottom, stirring it up. `sweep` is
   * how far the head swings to either side, in radians.
   */
  protected *strainAlong(path: (t: number) => { x: number; depth?: number }, secs: number, hold: Partial<NumericPose>, { mud = false, sweep = 0 } = {}): Script {
    const p = this.pose;
    const level = (x: number) => (mud ? this.world.floorY(x) : -0.12);
    const saved = { ...p };
    const first = path(0.05).x - path(0).x;
    if (Math.abs(first) > 1e-4) p.facing = first > 0 ? 1 : -1;
    Object.assign(p, hold);
    const neck = this.neckTo(level);
    Object.assign(p, saved, { facing: p.facing });
    yield* this.poseTo({ ...hold, neck }, 0.3);
    for (let t = 0, gone = 0, puffs = 0, bites = 0; t < secs; ) {
      t = Math.min(secs, t + (yield));
      const { x, depth = this.depth } = path(t);
      const dx = x - this.pos.x;
      gone += Math.hypot(dx, depth - this.depth);
      if (Math.abs(dx) > 1e-4) p.facing = dx > 0 ? 1 : -1;
      this.pos = { x, y: this.restY(x) };
      this.depth = this.depthTo = depth;
      p.stride = Math.sin((gone * TAU) / this.size);
      p.beakOpen = 0.12 - 0.12 * Math.cos(t * 4 * TAU);
      // From one side to the other and back in 1.6 s; no source gives a rate.
      p.headTurn = sweep * Math.sin((t * TAU) / 1.6);
      p.neck = this.neckTo(level);
      const bill = this.billTip();
      if (mud && t > puffs * 0.12) puffs++, this.stirMud(bill.x, bill.y + 0.3);
      // A hidden animal is not taken unseen.
      if (t > (bites + 1) * 1.2 && this.atFood() && !FOODS[this.meal!.kind].hidden) {
        // Swallowed as it goes.
        bites++;
        this.take();
        this.hold(null);
      }
    }
    p.stride = p.beakOpen = 0;
  }

  /** Under water, on along the bottom for `secs` with the bill in the mud, opening and shutting it to strain out what is in it, kicking. */
  protected *strainMud(secs: number): Script {
    const p = this.pose;
    const [lo, hi] = this.world.swimRange()!;
    const from = this.pos.x;
    const to = clamp(from + p.facing * 1.6 * secs, lo, hi);
    let puffed = 0;
    let mouthfuls = 0;
    yield* this.tween(secs, (t) => {
      this.pos.x = from + (to - from) * t;
      p.beakOpen = 0.2 - 0.2 * Math.cos(t * secs * 4 * TAU);
      p.stride = Math.sin(this.world.time * 12);
      const bill = this.billTip();
      this.pos.y = Math.min(-0.4, this.pos.y + this.world.floorY(bill.x) - 0.35 - bill.y);
      if (t * secs > puffed) {
        puffed += 0.07;
        this.stirMud(bill.x, bill.y + 0.4);
      }
      if (t * 3 >= mouthfuls + 1) {
        mouthfuls++;
        // Swallowed as it goes.
        this.take();
        this.hold(null);
      }
    });
    p.beakOpen = 0;
  }

  /**
   * A school of small fish just under the surface round x0, milling about, as long as the behavior lasts: returns what
   * moves them, for `others`. They come into view over a second, and go down out of it once `school.gone`.
   */
  protected schoolOfFish(x0: number, school: { gone: boolean }, count = 28, reach = 7): (dt: number) => void {
    const fish = Array.from({ length: count }, () => ({
      p: this.world.emit('fish', x0, -1, { by: this.me, life: Infinity, floor: -Infinity, r: 0.01 }),
      at: rand(0, TAU), turns: rand(0.7, 1), wide: rand(1.2, reach), deep: rand(-0.7, 0.4), size: rand(5.5, 7.5),
    }));
    let shown = 0;
    return (dt) => {
      shown = clamp(shown + (school.gone ? -dt : dt), 0, 1);
      for (const f of fish) {
        f.at += f.turns * dt;
        f.p.x = clamp(x0 + f.wide * Math.cos(f.at), this.world.habitat.water!.from + 3, 97);
        f.p.y = Math.max(this.world.floorY(f.p.x) + 0.3, -1.6 + f.deep + 0.55 * Math.sin(f.at) - 2 * (1 - shown));
        // An item's head is at its top: a quarter turn, and it swims level the way it is going.
        f.p.turn = Math.sin(f.at) > 0 ? Math.PI / 2 : -Math.PI / 2;
        f.p.r = f.size * Math.max(0.01, shown);
      }
    };
  }

  /**
   * Settles lower where it floats, over `secs`, as a grebe does by squeezing the air out of its plumage: until the back
   * is awash with the head up on the neck, or with `headOnly` until just the head is left above the water. It rides that
   * low (Pose.heave) until relax(), and a dive goes on down from there.
   */
  protected *rideLow(secs: number, headOnly = false): Script {
    const p = this.pose;
    const up: Partial<NumericPose> = headOnly ? { pitch: 0, neck: 1.1, neckExt: 0.9, head: 0 } : { pitch: 0, neck: 1.25, neckExt: 1.2, head: 0 };
    const saved = { ...p };
    const { b, cy, hy, hr } = Object.assign(p, up, { heave: 0 }) && this.frame;
    Object.assign(p, saved);
    yield* this.poseTo({ ...up, heave: -cy - (headOnly ? Math.max(b * 1.1, hy - hr * 0.3) : b) }, secs);
  }

  /** The depth of a bird riding low (rideLow), as a height of its own under the water, for a dive to go on down from; 0 if it rides as usual. */
  private lowInWater(): number {
    if (this.pose.heave >= 0) return 0;
    const low = this.frame.cy - this.frame.b * 0.85;
    this.pose.heave = 0;
    return (this.pos.y = low);
  }

  /**
   * Sinks level where it floats, over `secs`, without a ripple, stays under for `stay`, swimming `dx` along, and comes up
   * again as quietly. One riding low (rideLow) sinks from there and comes up as low.
   */
  protected *sinkUnder(secs = 2, stay = 1.5, dx = 0): Script {
    if (!this.afloat) return;
    const { heave } = this.pose;
    const low = this.lowInWater();
    // Down until its head and tail are well under too.
    const under = Math.max(this.world.floorY(this.pos.x) + 0.1, -(this.frame.b * 1.85 + 0.35 * this.size));
    yield* this.tween(secs, (t) => (this.pos.y = low + (under - low) * t));
    const from = this.pos.x;
    if (dx) this.pose.facing = dx > 0 ? 1 : -1;
    yield* this.tween(stay, (t) => {
      this.pos.x = from + dx * t;
      if (dx) this.pose.stride = Math.sin(t * stay * 12);
    });
    this.pose.stride = 0;
    yield* this.tween(secs, (t) => (this.pos.y = under + (low - under) * t));
    this.pos.y = 0;
    this.pose.heave = low && heave;
  }

  /** Where the water gets deep enough to swim all the way under. */
  protected get deepEnough(): number {
    return this.world.habitat.water!.from + (this.frame.b * 1.85 + 0.8) / SHELVE;
  }

  /** The way chaseUnder will go from here: to the fish it saw, else the way with more deep water. */
  protected chaseDir(): 1 | -1 {
    const x = this.pos.x;
    const seen = this.takeLead();
    if (seen && Math.abs(seen.x - x) > 3) return seen.x > x ? 1 : -1;
    return 95 - x >= x - this.deepEnough ? 1 : -1;
  }

  /** Where each flockmate is on the water, or will come up or down. */
  private matesOnWater(): number[] {
    const mates = (this.flock?.birds ?? []).filter((b) => b !== this.me && (!b.airborne || b.claim?.y === 0));
    return mates.map((b) => ((b.submerged || b.airborne) && b.claim ? b.claim.x : b.pos.x));
  }

  /** x, or the nearest place beside it with no flockmate on the water, or coming up or down there, within MIN_GAP (a bird surfacing or settling). */
  protected clearWater(x: number): number {
    const [lo, hi] = this.world.swimRange()!;
    const gap = MIN_GAP * this.size + 0.2;
    const mates = this.matesOnWater();
    for (let d = 0; d < 30; d += 0.3) {
      for (const at of [x + d, x - d]) if (at >= lo && at <= hi && this.inBoxX(at) === at && mates.every((m) => Math.abs(m - at) >= gap)) return at;
    }
    return x;
  }

  /** What it dives for next, of a food with more than one kind of piece; null takes any. */
  protected wanted: Item | null = null;

  /** Where a dive near x ends with the bill on the food: a piece of it, or the water it swims in. Null when not feeding. */
  protected catchPoint(x: number, from = x, ahead = 0): Vec | null {
    const site = this.meal?.site;
    const water = this.world.habitat.water;
    if (!site || !water) return null;
    const patch = this.world.food.find((f) => f.kind === this.meal!.kind);
    // Where the water is deep enough to swim under, if any of the food is.
    const deep = (this.frame.b * 1.85 + 0.6) / SHELVE + water.from;
    const far = (u: Vec) => Math.abs(u.x - from) >= ahead;
    const d = this.diving.depth;
    // Narrow the pieces by each wish in turn, as long as some are left: within its depth, at its usual depth and a
    // bill's reach or more away, then either one, then where the water is deep enough to swim under.
    const prefer = (list: Vec[], ok: (u: Vec) => boolean) => (list.some(ok) ? list.filter(ok) : list);
    const usual = (u: Vec) => -u.y >= d / 2;
    const wet = this.world.swimRange()!;
    let pieces: Vec[] = prefer(patch?.units.filter((u) => !u.gone && u.x > wet[0]) ?? [], (u: Piece) => !this.wanted || u.item === this.wanted);
    for (const ok of [(u: Vec) => -u.y <= d, (u: Vec) => usual(u) && far(u), usual, far, (u: Vec) => u.x > deep]) pieces = prefer(pieces, ok);
    if (pieces.length) return { ...pieces.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] };
    const lo = Math.max(site.x[0], wet[0]);
    const hi = Math.min(site.x[1], wet[1]);
    const range: [number, number] = [hi > deep ? Math.max(lo, deep) : lo, hi];
    // The fish that showed, even in the shallower part of the school: the bird already went for it. Else somewhere in
    // the school, in the deep part if there is one, a bill's reach or more away.
    const seen = this.takeLead();
    if (seen && seen.x >= lo - 1 && seen.x <= hi + 1) return this.aimAt({ x: seen.x, y: seen.y });
    // A depth from half its limit to its limit, inside the food's depth range.
    const spread = site.spread ?? 0;
    const want = clamp(-rand(d / 2, d), site.y - spread, Math.min(-0.6, site.y + spread));
    // Food along the bottom is where the bottom is that deep; a fish is anywhere the water is deeper than it.
    const at = water.from + (site.onBottom ? -want : -want + 0.8) / SHELVE;
    if (site.onBottom) {
      range[0] = clamp(at - 2, lo, hi);
      range[1] = clamp(at + 2, lo, hi);
    } else if (at <= range[1]) range[0] = Math.max(range[0], at);
    let cx = clamp(x, ...range);
    if (!far({ x: cx, y: 0 })) {
      const sides = [from + ahead, from - ahead].filter((v) => v >= range[0] && v <= range[1]);
      if (sides.length) cx = sides.sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
    }
    const floor = this.world.floorY(cx);
    return this.aimAt({ x: cx, y: site.onBottom ? floor + rand(0.3, 1.2) : clamp(want, floor + 0.6, -0.6) });
  }

  /**
   * How far to swim underwater, up to `span`: toward somewhere in the food, else away from the nearer end of the
   * water, or in a flock toward the middle of its room. A bird in a flock comes up in the room (see Flock.area).
   */
  protected diveDx(span: number): number {
    const site = this.meal?.site;
    const wet = this.world.swimRange();
    let dx: number;
    if (site && wet) {
      const x = rand(Math.max(site.x[0], wet[0], this.pos.x - span), Math.min(site.x[1], wet[1], this.pos.x + span));
      dx = clamp(x - this.pos.x, -span, span);
    } else {
      const dir = this.box ? this.inward : this.pos.x > 80 ? -1 : this.pos.x < 68 ? 1 : Math.random() < 0.5 ? -1 : 1;
      dx = dir * span * rand(0.7, 1.1);
    }
    return this.inBoxX(this.pos.x + dx) - this.pos.x || rand(-1, 1);
  }

  /** How big to draw a fish in the water, `length` units long at scale 1, for it to be as big as in the bill (Look.catchSize). */
  protected fishScale(length: number): number {
    return (0.38 * this.look.catchSize! * this.size) / length;
  }
}
