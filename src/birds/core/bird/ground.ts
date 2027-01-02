import { FOODS, type FoodKind } from '../food';
import type { PerchKind, PlaceKind, Script, Vec } from '../traits';
import { STAGE, type Perch, type Trunk } from '../World';
import { TAU, SHARE_GAP, clamp, rand, ease, faceRoll, angleDiff, drawLength, type NumericPose, type PerchPick } from './measures';
import { MIN_GAP, ROW_PACE } from './measures';
import type { Bird } from '../Bird';
import { FlyingBird } from './flight';

/** On its feet: walking and hopping, perches, trunks and stems, and clambering about in a plant. */
export abstract class PerchingBird extends FlyingBird {
  // From the layers above.
  protected abstract peckPose(depth?: number, low?: number | null): Partial<NumericPose>;

  /** The x range of a place this bird can stand in: in the scene or, in a flock, the room it keeps to if the place is in it. */
  protected placeRange(kind: PlaceKind): [number, number] {
    const site = this.world.place(kind);
    if (!site) throw new Error(`no ${kind} in the ${this.world.habitat.id}`);
    const [from, to] = (this.boxSite(site) ?? site).x;
    const edge = this.size * 0.3;
    return [from + edge, to - edge];
  }

  /** Where in a place it goes: anywhere in it, as clear of its flockmates as there is room for. */
  protected placeSpot([from, to]: [number, number]): number {
    let x = rand(from, to);
    for (let k = 0; k < 20 && !this.clearOf({ x, y: 0 }, 0.5 - k * 0.025); k++) x = rand(from, to);
    return x;
  }

  /** `script`, once the bird is at the place it happens at (see BehaviorSpec.at): it goes there unless it already stands there. */
  protected *startAt(kind: PlaceKind, script: Script): Script {
    const range = this.placeRange(kind);
    if (!this.onGround || this.pos.x <= range[0] || this.pos.x >= range[1]) yield* this.travelTo({ x: this.placeSpot(range), y: 0 }, true);
    yield* script;
  }

  /** Whether there is some of `kind` where this bird can feed: in the scene, and in a flock in the room it keeps to. */
  protected canReach(kind: FoodKind): boolean {
    const site = this.world.site(kind);
    return !!site && !!this.boxSite(site, FOODS[kind]);
  }

  /**
   * Shakes its feathers into place: they lift softly, a slight tremor runs through the bird, and they settle. The feathers
   * do the moving, the body hardly does. It is kept small, since in a flock some bird is nearly always at it.
   */
  protected *rouse(): Script {
    const p = this.pose;
    const head = p.head;
    yield* this.poseTo({ puff: 0.2 }, 0.2);
    // The tremor swells and fades as the feathers start to sink; the head swings against it, which holds it still.
    const seconds = 0.25;
    for (let t = 0; t < seconds; ) {
      t += yield;
      const s = 0.008 * Math.sin(Math.PI * Math.min(1, t / seconds)) * Math.sin(t * TAU * 8);
      p.shake = s;
      p.head = head - s;
    }
    p.shake = 0;
    p.head = head;
    yield* this.poseTo({ puff: 0 }, 0.3);
  }

  /** A real shake-out (dust): every feather standing, the whole bird rolling from side to side with its wings half open. */
  protected *shakeOut(): Script {
    const p = this.pose;
    const rest = this.restingPose();
    const seconds = 0.9;
    yield* this.poseTo({ puff: 1, neckExt: rest.neckExt * 0.8, tailFan: 0.6 }, 0.15);
    p.wings = 'open';
    for (let t = 0; t < seconds; ) {
      t += yield;
      const s = Math.sin(Math.min(1, Math.max(0, seconds - t) / 0.15) * (Math.PI / 2)) * Math.sin(t * TAU * 7);
      p.shake = 0.3 * s;
      p.head = rest.head - 0.35 * s;
      // The wings hang half open and flop.
      p.sweep = 0.8;
      p.flap = -0.35 + 0.25 * s;
      p.wingTilt = 0.2 * s;
    }
    p.shake = 0;
    p.wings = 'folded';
    p.sweep = p.flap = p.wingTilt = 0;
    yield* this.poseTo({ puff: 0, neckExt: rest.neckExt, tailFan: 0, head: rest.head }, 0.25);
  }

  /**
   * One bird's dust bath at `x`: it scrapes a hollow with its feet, settles in belly first, throws dust over its back with
   * its wings and rubs its head in it, then stands and shakes. Birds in general do it so (research/birds/passeridae.md:
   * DUST, OMW-D, NWF, SPI; quail in research/birds/odontophoridae.md). `flicks` is wing flicks a second, slower in a big
   * bird. The hollow stays behind.
   */
  protected *bathe(x: number, { flicks = 4.5 }: { flicks?: number } = {}): Script {
    const p = this.pose;
    const w = this.world;
    const rest = this.restingPose();
    if (this.onGround && Math.abs(x - this.pos.x) < 12) yield* this.moveOnGround(x, 1, true);
    else yield* this.flyTo({ x, y: 0 });
    // Digs with its feet, the earth flying out behind.
    const hollow = w.scrape(this.pos.x, this.size * 0.9, this.depth);
    for (let i = 0; i < 8; i++) {
      const foot = i % 2 ? 'kickNear' : 'kickFar';
      yield* this.poseTo({ [foot]: -0.4, pitch: -0.15, crouch: 0.25 }, 0.06);
      yield* this.poseTo({ [foot]: 0.9 }, 0.08);
      w.burst('dust', this.pos.x - p.facing * this.size * 0.25, 0.1, 3, -0.5 * p.facing, { speed: 0.8 });
      hollow.deep = (i + 1) / 8;
      yield* this.poseTo({ [foot]: 0 }, 0.06);
    }
    // Belly down, tail and flight feathers fanned.
    yield* this.poseTo({ crouch: 1, pitch: -0.05, tailFan: 1, puff: 0.5 }, 0.25);
    p.wings = 'open';
    const x0 = this.pos.x;
    for (let bout = 0; bout < 4; bout++) {
      const seconds = 1 + rand(0, 0.3);
      for (let t = 0, puff = 0; t < seconds; ) {
        const dt = yield;
        t += dt;
        // Wings scoop low and flick up over the back, the body rolling and wriggling with them; the head goes down into the dust.
        p.flap = -0.1 + 0.7 * Math.sin(t * TAU * flicks);
        p.roll = 0.45 * Math.sin(t * TAU * 2.2);
        p.pitch = -0.05 + 0.2 * Math.sin(t * TAU * 1.5);
        p.neck = bout % 2 ? 0.1 : 0.7;
        p.head = bout % 2 ? -0.7 : 0;
        this.pos.x = x0 + 0.06 * this.size * Math.sin(t * TAU * 2.2);
        if ((puff -= dt) < 0) {
          puff = 0.07;
          w.burst('dust', this.pos.x - p.facing * rand(-0.1, 0.4) * this.size, 0.3, 3, -0.15 * p.facing, { speed: 1.25, r: rand(0.15, 0.4) });
        }
      }
      yield* this.poseTo({ flap: -0.35, roll: 0, pitch: -0.05 }, 0.08);
      yield* this.wait(rand(0.1, 0.35));
    }
    // Up on its feet, and shakes like a wet dog.
    p.wings = 'folded';
    yield* this.poseTo({ crouch: 0, pitch: rest.pitch, neck: rest.neck, head: 0, puff: 1, flap: 0, tailFan: 0.4 }, 0.25);
    let puff = 0;
    yield* this.alongside(this.shakeOut(), (dt) => {
      if (!p.sweep || (puff -= dt) > 0) return;
      puff = 0.05;
      w.burst('dust', this.pos.x + rand(-0.35, 0.35) * this.size, this.size * rand(0.3, 0.6), 5, 0, { speed: 1.5, r: rand(0.15, 0.4) });
    });
    this.pos.x = x0;
  }

  /**
   * Sit upright with both wings held wide open to either side, still, for `seconds` (a vulture warming in the sun, a
   * cormorant drying). Seen from the side, the near wing stands out behind the back and the far wing in front of the
   * breast, tips drooping. `spread` is how far each wing is held out (Pose.wingTilt), `pitch` how upright it sits,
   * `droop` how far both wings hang down from there (a negative flap: a cormorant's half-spread, drooping wings).
   */
  protected *holdWingsOut(seconds: number, { spread = 1.3, pitch = 1.45, droop = 0 }: { spread?: number; pitch?: number; droop?: number } = {}): Script {
    yield* this.poseTo({ pitch, neck: 0.9, head: -0.1 }, 0.4);
    this.pose.wings = 'open';
    yield* this.poseTo({ flap: -droop, wingTilt: -spread }, 0.6);
    yield* this.wait(seconds);
    yield* this.poseTo({ wingTilt: 0, flap: -0.3 }, 0.4);
    this.pose.wings = 'folded';
    yield* this.relax(0.4);
  }

  /** A random place out on the water, for birds that swim. */
  protected waterSpot(): Vec | null {
    const water = this.world.habitat.water;
    if (!this.ecology.swims || !water) return null;
    // In a flock, near the others unless it is going to its food; where they are bound, while they come in from past the edge.
    const at = this.flock?.center().x ?? 0;
    const c = this.flock && !this.meal ? (this.box && (at < this.box.x[0] || at > this.box.x[1]) ? this.mid : at) : null;
    const [lo, hi] = this.mealRange() ?? (c === null ? [0, 100] : [c - this.flock!.reach, c + this.flock!.reach]);
    // Not on the shallows that others of the flock dig in.
    const least = water.from + (c !== null && this.digs ? 9 : 6);
    return { x: this.inBoxX(rand(Math.max(least, Math.min(lo, 90)), Math.max(water.from + 8, Math.min(hi, 94)))), y: 0 };
  }

  /** Near enough to the water, or in it, that a bird that doesn't swim steps aside inland. */
  protected get atShore(): boolean {
    const water = this.world.habitat.water;
    return !!water && !this.ecology.swims && this.pos.x + this.size * 0.7 > water.from;
  }

  /** The legs, and a head-bobber's head, `gone` units into a walk: the head stays fixed in space while the body walks under it, then snaps forward. */
  protected strideAt(gone: number) {
    const phase = (gone * Math.PI) / (this.size * 0.5);
    this.pose.stride = Math.sin(phase);
    if (this.ecology.headBob) this.pose.headThrust = (0.5 - ((phase / Math.PI) % 1)) * Number(this.ecology.headBob);
  }

  /**
   * How far a flockmate on the ground is from x, in body lengths, 9 at most. In a flock that keeps to rows (rowsDeep), one in another row is
   * farther by that, and one walking counts where it is bound. A row is changed only as fast as a bird walks (see update), so a
   * standing one counts at the depth it is at, and this one at the depth it will have got to.
   */
  protected elbowRoom(x: number): number {
    const rows = this.rowsDeep > 1;
    const at = (b: Bird) => (rows && b.walkingTo) || b.pos.x;
    // One in the middle of a hop is off the ground, but bound for a place on it.
    const mates = this.flock?.birds.filter((b) => b !== this.me && (b.onGround || b.walkingTo !== null)) ?? [];
    const change = (ROW_PACE * Math.abs(x - this.pos.x)) / this.ecology.groundSpeed;
    const depth = Math.min(this.depth + clamp(this.depthTo - this.depth, -change, change), this.nearestAt(x));
    return Math.min(9, ...mates.map((b) => Math.hypot(at(b) - x, rows ? (b.walkingTo ? b.depthAt(b.walkingTo) : b.depth) - depth : 0) / this.size));
  }

  /** Walk, run or hop to x, as the species' gait dictates, or by `gait` for one that also uses another. Birds that cannot walk fly. */
  protected *moveOnGround(x: number, speedMul = 1, exact = false, gait = this.ecology.gait): Script {
    x = Math.min(this.inBoxX(x), this.wadeMax());
    // Not right on top of a flockmate standing there (a crowd at the water's edge would read as one bird): a step
    // or two short, back the way it came. Not with `exact`, or on a stretch of its own (spreadOver): those are clear of the others' already.
    const room = (q: number) => (exact || this.stretch ? 9 : this.elbowRoom(q));
    // One swimming to a place on the water steps aside on the water, never up onto the shore.
    const shore = this.world.habitat.water?.from ?? Infinity;
    const back = this.afloat && x > shore && x - 2 * this.size <= shore ? 1 : x > this.pos.x ? -1 : x < this.pos.x ? 1 : this.inward;
    const site = this.meal?.site;
    const fed = (q: number) => !!site && q + this.groundReach >= site.x[0] && q - this.groundReach <= site.x[1];
    const good = (q: number) => (!site || fed(q) || !fed(x)) && (q <= shore || x > shore || !!this.ecology.swims);
    const rows = this.rowsDeep > 1;
    if (room(x) < MIN_GAP) {
      const near = [x, ...Array.from({ length: 24 }, (_, i) => (i + 1) / 8).flatMap((k) => [back, -back].map((way) => Math.min(this.inBoxX(x + way * k * this.size), this.wadeMax()))).filter(good)];
      x = near.find((q) => room(q) >= MIN_GAP + 0.03) ?? near.reduce((a, q) => (room(q) > room(a) ? q : a));
    }
    if (!this.onGround || gait === 'none') {
      yield* this.flyOver({ x, y: this.restY(x) });
      return;
    }
    const p = this.pose;
    const dir = x >= this.pos.x ? 1 : -1;
    // Already there: it keeps facing the way it was (toward its food).
    if (Math.abs(x - this.pos.x) > 0.05) p.facing = dir;
    if (rows) this.walkingTo = x;
    if (gait === 'hop') {
      const [long, high] = this.ecology.hop ?? [0.45, 0.12];
      while (Math.abs(x - this.pos.x) > 0.3) {
        const step = Math.min(this.size * long, Math.abs(x - this.pos.x));
        const x0 = this.pos.x;
        const d0 = this.depth;
        const toward = clamp(this.depthTo - d0, -1.2, 1.2);
        this.hopping = true;
        yield* this.tween(0.16 / speedMul, (t) => {
          this.pos.x = x0 + dir * step * t;
          this.pos.y = this.restY(this.pos.x) + this.size * high * Math.sin(Math.PI * t);
          this.depth = d0 + toward * t;
          p.crouch = 0.3 * Math.sin(Math.PI * t);
        });
        this.hopping = false;
        yield* this.wait(0.07);
      }
    } else {
      const speed = this.ecology.groundSpeed * speedMul;
      let gone = 0;
      while (Math.abs(x - this.pos.x) > 0.2) {
        const dt = yield;
        this.pos.x += dir * Math.min(speed * dt, Math.abs(x - this.pos.x));
        this.pos.y = this.restY(this.pos.x);
        this.strideAt((gone += dt * speed));
      }
      p.stride = p.headThrust = 0;
    }
    if (rows) this.walkingTo = null;
  }

  /** How far a walking or running bird goes on foot before it flies instead (see travelTo). */
  protected footRange = 30;

  /** Get to `target` by whichever means suits the distance. */
  protected *travelTo(target: Vec, exact = false): Script {
    if (target.y <= 0.05 && target.x > this.wadeMax()) target = { x: this.wadeMax(), y: this.restY(this.wadeMax()) };
    const gait = this.ecology.gait;
    const span = Math.abs(target.x - this.pos.x);
    const onFoot = this.onGround && target.y <= 0.05 && gait !== 'none' && span < (gait === 'hop' ? 10 : this.footRange);
    if (onFoot || (!(yield* this.flyOver(target)) && target.y <= 0.05)) yield* this.moveOnGround(target.x, 1, exact);
  }

  /**
   * Down to the ground nearby, or to where the food is if it is on the ground. With `level` (and no food) it comes down
   * on a slant, its body level, to open ground at least as far off as it was high, not nose-down to a spot under it.
   */
  protected *toGround(range = 8, level = false): Script {
    const m = this.mealRange(true);
    // Beside the food, not on it, so the bill comes down on it.
    if (m && (this.pos.x < m[0] - 2 || this.pos.x > m[1] + 2 || !this.onGround))
      yield* this.travelTo(((x) => ({ x, y: this.restY(x) }))(this.beside(this.mealX(m), ...(this.meal?.site.stand ?? this.world.habitat.land))));
    else if (!this.onGround && level) {
      const x = this.inBoxX(this.besideBrush(this.world.clampLand(this.inBoxX(this.pos.x + this.inward * Math.max(range, this.pos.y * 1.5))), 1.5));
      yield* this.flyTo({ x, y: this.restY(x) }, { hold: { pitch: 0.1 }, ease: true });
    } else if (!this.onGround) yield* this.travelTo(this.groundSpot(this.pos.x, range));
  }

  /**
   * Down to the ground about `d` short of a spot in the food, for a bird that goes the last stretch on foot: returns
   * where to stand for the bill to come down on that spot. Less than `d` where there is no room for it, or if it already
   * stands off from the animal it saw.
   */
  protected *toGroundShort(d: number): Script<number> {
    const m = this.mealRange(true);
    if (!m) {
      yield* this.toGround(d);
      return this.pos.x;
    }
    const off = this.groundReach;
    const lead = this.takeLead();
    if (lead && this.onGround && Math.abs(lead.x - this.pos.x) > off + this.size) return lead.x - Math.sign(lead.x - this.pos.x) * off;
    const land = this.world.habitat.land;
    const lo = Math.max(land[0], this.box?.x[0] ?? land[0]);
    const hi = Math.min(land[1], this.box?.x[1] ?? land[1], this.wadeMax());
    const spots = lead ? [lead.x] : Array.from({ length: 24 }, () => rand(m[0], m[1]));
    for (; d > 1; d *= 0.8) {
      const all = spots
        .flatMap((b) => [1, -1].map((dir) => ({ dir, stand: b - dir * off, from: b - dir * (off + d) })))
        .filter((w) => [w.stand, w.from].every((x) => x >= lo && x <= hi));
      if (!all.length) continue;
      // Along the food if there is room, rather than from outside it (in under a bush, say).
      const along = all.filter((w) => w.from >= m[0] && w.from <= m[1]);
      const ways = along.length ? along : all;
      // On foot, from as near as it can; in the air, on the way it is flying, so it doesn't turn about when it lands.
      const on = ways.filter((w) => w.dir === Math.sign(w.from - this.pos.x));
      const way = this.onGround ? ways.reduce((a, w) => (Math.abs(w.from - this.pos.x) < Math.abs(a.from - this.pos.x) ? w : a)) : (on[0] ?? ways[0]);
      if (!this.onGround || Math.abs(way.from - this.pos.x) > 1) yield* this.travelTo({ x: way.from, y: this.restY(way.from) });
      return way.stand;
    }
    yield* this.toGround();
    return this.pos.x;
  }

  protected *toPerch(kinds: PerchKind[] = this.ecology.perches, pick: PerchPick = 'near'): Script {
    const m = this.mealRange();
    const here = this.world.habitat.perches.some(
      (q) => kinds.includes(q.kind) && Math.hypot(q.x - this.pos.x, q.y - this.pos.y) < 0.5 && (!m || (q.x >= m[0] - 4 && q.x <= m[1] + 4)),
    );
    // Not if it is standing where a flockmate sits or is about to, or away from where the flock is now.
    const move = !this.clearOf(this.pos, 0.2) || !this.inBox(this.pos);
    if (here && !this.airborne && !move) return yield* this.settle();
    const perch = this.findPerch(kinds, pick);
    if (perch) yield* this.flyOver(perch);
    else yield* this.settle(move);
  }

  /**
   * Flies round behind the conifer to a `cover` perch, where the crown hides it (see behind) until it flies out from
   * there with `hiding` off; an ordinary perch where there is none. One in front of the crown comes out from it first.
   */
  protected *intoCover(): Script {
    const spot = this.world.habitat.perches.find((q) => q.kind === 'cover');
    if (!spot) return yield* this.toPerch();
    if (!this.behind && !this.clearOfCrown) {
      const side = spot.x < STAGE.width / 2 ? 1 : -1;
      const edge = Math.max(...this.world.habitat.boughs!.map((o) => o.half)) + this.size;
      yield* this.flyTo({ x: spot.x + side * (edge + 4), y: Math.max(this.pos.y, 8) }, { land: false });
    }
    this.hiding = true;
    yield* this.flyTo(spot);
  }

  /**
   * Settles lengthwise along a limb stout and long enough to lie on, its body in line with the wood, as a nightjar
   * does; most birds sit across a perch. Without such a limb, an ordinary perch.
   */
  protected *lieAlongLimb(): Script {
    const { limbs, foliage } = this.world.habitat;
    const spots = limbs
      .filter(([x1, y1, x2, y2, w]) => w >= 0.5 && Math.abs(y2 - y1) < Math.abs(x2 - x1) && Math.hypot(x2 - x1, y2 - y1) > this.size * 1.4)
      .map(([x1, y1, x2, y2, w]) => {
        const slope = Math.atan((y2 - y1) / (x2 - x1));
        // Nearer the tip than the trunk, on top of the wood.
        return { x: x1 + (x2 - x1) * 0.62, y: y1 + (y2 - y1) * 0.62 + w / 2 / Math.cos(slope), slope };
      })
      .filter((s) => this.inBox(s) && this.clearOf(s, 1) && !foliage.some((c) => c.front && Math.hypot(c.x - s.x, c.y - s.y) < c.r));
    const spot = spots[Math.floor(Math.random() * spots.length)];
    if (!spot) return yield* this.toPerch(undefined, 'any');
    yield* this.flyTo(spot);
    yield* this.poseTo({ pitch: spot.slope * this.pose.facing, crouch: 1 }, 0.4);
  }

  /** To the nearest free perch of `kinds` that is `ok`, or stays on one; `otherwise` where there is none: any perch. */
  protected *toPerchWhere(ok: (q: Perch) => boolean, kinds = this.ecology.perches, otherwise = () => this.toPerch()): Script {
    const off = (q: Vec) => Math.hypot(q.x - this.pos.x, q.y - this.pos.y);
    const good = this.world.habitat.perches.filter((q) => kinds.includes(q.kind) && this.inBox(q) && this.clearOf(q) && ok(q)).sort((a, b) => off(a) - off(b));
    if (!good.length) return void (yield* otherwise());
    if (!this.airborne && off(good[0]) < 0.5) return;
    this.claim = good[0];
    yield* this.flyOver(good[0]);
  }

  /** If caught in the air with nothing to do, or told to `move`, land somewhere sensible; if caught hanging upside down from a twig, or half way round to it, turn upright. */
  protected override *settle(move = false): Script {
    const p = this.pose;
    if (!this.airborne && p.rotation && !(this.clung && this.clinging)) {
      p.rotation = angleDiff(p.rotation, 0);
      yield* this.poseTo({ rotation: 0 }, 0.18);
    }
    if (!this.airborne && !move) return;
    const b = this.box;
    const near = b && !this.inBox(this.pos) ? (b.x[0] + b.x[1]) / 2 : this.pos.x;
    const down = (range: number) => {
      const water = this.waterSpot();
      return water && this.world.floorY(water.x) < 0 ? water : this.groundSpot(near, range);
    };
    let spot = this.findPerch(undefined, 'near') ?? down(6);
    // In a flock, farther off if need be, and closer to the others where it is crowded, rather than on top of one.
    for (let k = 1; k <= 30 && !this.clearOf(spot, 0.25 - k * 0.004); k++) spot = down(6 + k);
    this.claim = spot;
    yield* this.flyTo(spot);
  }

  /** A place to come down on the ground about `near`, clear of the flock, farther off and closer to the others where it is crowded. */
  protected clearSpot(near: number, range: number): Vec {
    let spot = this.groundSpot(near, range);
    for (let k = 1; k <= 30 && !this.clearOf(spot, 0.4 - k * 0.009); k++) spot = this.groundSpot(near, range + k);
    return (this.claim = spot);
  }

  /** Drawn at `factor` times the species' length: a flock shows the larger sex larger and juveniles smaller. */
  scale(factor: number) {
    this.size = drawLength(this.look.length) * factor;
    this.reachCache = null;
  }

  /** Stick to a vertical surface. `side` is which side of it the bird is on. */
  protected cling(side: 1 | -1, headUp: boolean) {
    this.clung = true;
    this.pose.rotation = (-side * Math.PI) / 2;
    this.pose.facing = (headUp ? -side : side) as 1 | -1;
    this.pose.head = this.restingPose().head;
  }

  /**
   * Onto the trunk (or a weed stem: anything upright with an x and a width) at height y, on `side` of it (by default
   * the side the bird is on). Returns the side.
   */
  protected *flyToTrunk(trunk: Pick<Trunk, 'x' | 'width'>, y: number, headUp: boolean, side: 1 | -1 = this.pos.x >= trunk.x ? 1 : -1): Script<1 | -1> {
    yield* this.flyTo({ x: trunk.x + (side * trunk.width) / 2, y }, { legsUp: true });
    this.cling(side, headUp);
    return side;
  }

  /**
   * From standing on top of an upright stem (a weed stalk), swing onto its side, head up or head down, then hitch
   * along it until a jab (peck with `jab`) of `depth` lands on `at` (a gall on the stem): the stem then runs through the feet.
   */
  protected *swingOnto(stem: Pick<Trunk, 'x' | 'width'>, headUp: boolean, at: Vec, depth = 1): Script {
    const f = this.pose.facing;
    const side = (headUp ? -f : f) as 1 | -1;
    const x0 = this.pos.x, x1 = stem.x + (side * stem.width) / 2;
    yield* this.tween(0.2, (t) => {
      this.pose.rotation = ((-side * Math.PI) / 2) * t;
      this.pos.x = x0 + (x1 - x0) * t;
    });
    this.cling(side, headUp);
    const step = this.size * 0.4;
    const jab = () => this.billWith(this.peckPose(depth, null));
    for (let d = at.y - jab().y; Math.abs(d) > 0.05; d = at.y - jab().y) {
      yield* this.hitch(clamp(d, -step, step));
      yield* this.wait(0.12);
    }
    const dx = at.x - jab().x;
    yield* this.tween(0.08, (t) => (this.pos.x = x1 + dx * t));
  }

  /**
   * One hitch along a trunk while clinging: a quick crouch, then a spring with both feet at once to `dy` up (negative
   * goes down, tail first, head still up). With `around`, it shuffles round the trunk to the other side instead: it
   * crosses the bark in front over `aroundSecs`, its body narrowing (foreshortened, `roll`) as it turns side-on to us,
   * and flips to the other side at the narrowest. Returns the side it is on.
   */
  protected *hitch(dy: number, around?: Pick<Trunk, 'x' | 'width'>, aroundSecs = 0.4): Script<1 | -1> {
    const side: 1 | -1 = this.pose.rotation < 0 ? 1 : -1;
    const headUp = this.pose.facing === -side;
    const x0 = this.pos.x, y0 = this.pos.y;
    const x1 = around ? around.x - (side * around.width) / 2 : x0;
    yield* this.poseTo({ crouch: 0.4 }, 0.06);
    let turned = false;
    const secs = around ? aroundSecs : 0.1;
    // Round the trunk at an even pace, so no frame jumps; a hitch up or down is a quick spring (eased).
    for (let t = 0; t < secs; ) {
      t = Math.min(secs, t + (yield));
      const k = around ? t / secs : ease(t / secs);
      this.pos.x = x0 + (x1 - x0) * k;
      this.pos.y = y0 + dy * k;
      this.pose.crouch = 0.4 * (1 - k);
      if (around) this.pose.roll = faceRoll(k);
      if (around && !turned && k >= 0.5) {
        this.cling(side === 1 ? -1 : 1, headUp);
        turned = true;
      }
    }
    this.pose.roll = 0;
    return around ? (side === 1 ? -1 : 1) : side;
  }

  /** While clinging, turns end for end where it is, its body swinging round on the bark (foreshortened, `yaw`) over `secs`. */
  protected *turnOnBark(secs = 0.35): Script {
    const from = this.pose.facing;
    yield* this.tween(secs, (t) => {
      this.pose.yaw = Math.PI * (t < 0.5 ? t : 1 - t);
      this.pose.facing = (t < 0.5 ? from : -from) as 1 | -1;
    });
    this.pose.yaw = 0;
  }

  /** While clinging, hitch up or down to height `y` in springs no longer than `step`, pausing between them. */
  protected *hitchTo(y: number, step = this.size * 0.4, pause = 0.12): Script {
    for (let d = y - this.pos.y; Math.abs(d) > 0.02; d = y - this.pos.y) {
      yield* this.hitch(clamp(d, -step, step));
      if (Math.abs(y - this.pos.y) > 0.02) yield* this.wait(pause);
    }
  }

  /**
   * While clinging, shift `dx` across the bark in front of the trunk and back (to reach a well further along a row) over
   * `secs`, the body turning toward us as it leaves the trunk's edge (half as far as on a hitch round the trunk: it reaches
   * across, it doesn't go round). Never off the bark.
   */
  protected *sidle(trunk: Pick<Trunk, 'x' | 'width'>, dx: number, secs = 0.25): Script {
    const side: 1 | -1 = this.pose.rotation < 0 ? 1 : -1;
    const edge = trunk.x + (side * trunk.width) / 2;
    const x0 = this.pos.x;
    const x1 = clamp(x0 + dx, trunk.x - trunk.width / 2, trunk.x + trunk.width / 2);
    yield* this.tween(secs, (t) => {
      this.pos.x = x0 + (x1 - x0) * t;
      this.pose.roll = 0.5 * faceRoll(Math.abs(this.pos.x - edge) / trunk.width);
    });
  }

  /**
   * A climbable trunk to work: the one the animal it saw is on, else one with the food on it (any of them, for
   * insects in the bark), and with `next`, not the one it is on.
   */
  protected findTrunk(next = false): Trunk | null {
    const all = this.world.habitat.trunks.filter((t) => t.climb);
    // In a flock, one in its room, bark and all, if there is one.
    const box = this.box;
    const inRoom = box ? all.filter((t) => t.x >= box.x[0] && t.x <= box.x[1] && t.climb![1] >= box.y[0] + 1) : [];
    const trunks = inRoom.length ? inRoom : all;
    const m = this.mealRange();
    const fed = m ? trunks.filter((t) => t.x >= m[0] - 3 && t.x <= m[1] + 3) : [];
    const pick = (ts: Trunk[]) => ts[Math.floor(Math.random() * ts.length)];
    const away = (ts: Trunk[]) => ts.filter((t) => Math.abs(t.x - this.pos.x) > 3);
    const lead = this.takeLead();
    const seen = lead && fed.find((t) => Math.abs(t.x - lead.x) < 3);
    if (seen) return seen;
    if (!next && fed.length) return pick(fed);
    const pool = [away(fed), away(trunks), trunks].find((ts) => ts.length) ?? [];
    return pick(pool) ?? null;
  }

  protected findPerch(kinds: PerchKind[] = this.ecology.perches, pick: PerchPick = 'any'): Vec | null {
    this.claim = this.pickPerch(kinds, pick);
    return this.claim;
  }

  private pickPerch(kinds: PerchKind[], pick: PerchPick): Vec | null {
    const d = (q: Vec) => Math.hypot(q.x - this.pos.x, q.y - this.pos.y);
    // In a flock, a perch to each bird while there are enough: none that a flockmate sits on or is heading for.
    const close = (a: Vec | null, q: Vec) => !!a && Math.hypot(a.x - q.x, a.y - q.y) < 1.5;
    const held = (q: Vec) => !!this.flock?.birds.some((b) => b !== this.me && (close(b.claim, q) || close(b.pos, q)));
    const usable = this.world.habitat.perches
      .filter((q) => kinds.includes(q.kind) && q.y <= this.flight.ceiling && d(q) > 3 && this.inBox(q))
      .sort((a, b) => d(a) - d(b));
    const free = usable.filter((q) => !held(q));
    if (free.length) return this.choosePerch(free, pick);
    // Too few perches for the flock: it shares one with room, sitting beside the birds already on it, not on top of them.
    for (let shared = usable; shared.length; ) {
      const q = this.choosePerch(shared, pick);
      const spot = this.besideOn(q);
      if (spot) return spot;
      shared = shared.filter((p) => p !== q);
    }
    return null;
  }

  /** One of `options` (nearest first), by `pick`, near the food the behavior is after if it can be. */
  private choosePerch(options: Perch[], pick: PerchPick): Perch {
    // Near the food if there is a perch there.
    const m = this.mealRange();
    // With food in pieces (caterpillars under leaves), a perch with one in reach of the bill.
    const pieces = this.world.food.find((f) => f.kind === this.meal?.kind)?.units.filter((u) => !u.gone) ?? [];
    const near = (q: Vec) => q.x >= m![0] - 4 && q.x <= m![1] + 4 && (!pieces.length || pieces.some((u) => Math.hypot(u.x - q.x, u.y - q.y) < 3.5));
    const fed = m && pick !== 'far' ? options.filter(near) : [];
    if (fed.length) return fed[Math.floor(Math.random() * fed.length)];
    // Otherwise the perch nearest the food, so a hunter is not watching it from across the scene.
    if (m && pick !== 'far') return options.reduce((a, b) => (Math.abs(b.x - (m[0] + m[1]) / 2) < Math.abs(a.x - (m[0] + m[1]) / 2) ? b : a));
    if (pick === 'near') return options[0];
    if (pick === 'far') return options[options.length - 1];
    return options[Math.floor(Math.random() * options.length)];
  }

  /** A free spot at perch `q` beside the flockmates already there, `SHARE_GAP` body lengths apart (see World.seatsOn). Null if it is full. */
  private besideOn(q: Perch): Vec | null {
    return this.world.seatsOn(q, this.size * SHARE_GAP).find((s) => this.inBox(s) && this.clearOf(s)) ?? null;
  }

  /** One hop to `to` within the plant it is in, up, down or across, without taking off. With `flutter`, a hop of over half a body length is a leap in an arc, with a few beats of the wings. */
  protected *clamber(to: Vec, flutter = false): Script {
    const p = this.pose;
    const from = { ...this.pos };
    if (Math.abs(to.x - from.x) > 0.3) p.facing = to.x > from.x ? 1 : -1;
    if (p.rotation !== 0) yield* this.poseTo({ rotation: 0 }, 0.12);
    const gap = Math.hypot(to.x - from.x, to.y - from.y);
    if (flutter && gap > this.size * 0.5) {
      const beats = Math.max(2, Math.round(gap / this.size * 2.5));
      const pitch = p.pitch;
      yield* this.poseTo({ crouch: 0.5 }, 0.08);
      p.wings = 'open';
      yield* this.tween(0.12 + beats * 0.09, (t) => {
        this.pos.x = from.x + (to.x - from.x) * t;
        this.pos.y = from.y + (to.y - from.y) * t + (this.size * 0.12 + gap * 0.18) * Math.sin(Math.PI * t);
        p.flap = 0.1 + 0.8 * Math.cos(t * beats * TAU);
        p.crouch = 0.5 * Math.max(0, 1 - 4 * t);
        p.pitch = pitch + 0.25 * Math.sin(Math.PI * t);
      });
      p.wings = 'folded';
      p.flap = 0;
      return yield* this.poseTo({ crouch: 0 }, 0.06);
    }
    yield* this.tween(0.15 + gap * 0.06, (t) => {
      this.pos.x = from.x + (to.x - from.x) * t;
      this.pos.y = from.y + (to.y - from.y) * t + this.size * 0.1 * Math.sin(Math.PI * t);
      p.crouch = 0.3 * Math.sin(Math.PI * t);
    });
  }

  /**
   * Climbs to `to` through a plant with bill and feet, like a small parrot, by way of its `twigs` (the middle of each,
   * `half` to either side): it reaches out and takes hold of the next one with its bill, swings itself over, the bill
   * holding on, and puts its feet where the bill had hold. At any slant, head down too.
   */
  protected *billClimb(to: Vec, twigs: Vec[], half: number): Script {
    const p = this.pose;
    if (Math.abs(to.x - this.pos.x) > 0.3) p.facing = to.x > this.pos.x ? 1 : -1;
    const drawn = { pitch: 0.9, neck: 1.2, neckExt: 0.4, head: -0.5, crouch: 0.8 };
    const out = { pitch: 0.4, neck: 0.3, neckExt: 2.2, head: 0.4, crouch: 0.3 };
    const keys = Object.keys(out) as (keyof typeof out)[];
    const between = (k: number) => Object.fromEntries(keys.map((key) => [key, drawn[key] + (out[key] - drawn[key]) * k])) as typeof out;
    const tip = (pose: Partial<NumericPose>) => this.billWith({ ...this.restingPose(), ...pose, rotation: 0 }, { x: 0, y: 0 }, true);
    const far = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
    const reach = (k: number) => far(tip(between(k)), { x: 0, y: 0 });
    const [least, most] = [reach(0), Math.min(reach(1), this.size * 0.7)];
    const spots = twigs.flatMap((t) => [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((k) => ({ x: t.x + k * half, y: t.y })));
    for (let i = 0; i < 12 && far(this.pos, to) > 0.1; i++) {
      const left = far(this.pos, to);
      let near = left <= most ? [to] : spots.filter((q) => far(q, this.pos) > least && far(q, this.pos) < most && far(q, to) < left - 1);
      // Leaving a full step for the end where it can, not a shuffle.
      const whole = near.filter((q) => far(q, to) === 0 || far(q, to) > least);
      if (whole.length) near = whole;
      const hold = near.length ? near.reduce((a, b) => (far(b, to) < far(a, to) ? b : a)) : to;
      const d = far(hold, this.pos);
      // Too near to need the bill, or nothing to take hold of on the way.
      if (d < least || d > most) {
        yield* this.clamber(hold);
        continue;
      }
      let k = 0;
      while (k < 1 && reach(k) < d) k += 0.04;
      const full = between(k), at = tip(full);
      const turn = p.rotation + angleDiff(Math.atan2(hold.y - this.pos.y, hold.x - this.pos.x) - Math.atan2(at.y, at.x), p.rotation);
      yield* this.poseTo({ ...full, rotation: turn, beakOpen: 0.7 }, 0.3);
      yield* this.poseTo({ beakOpen: 0 }, 0.08);
      yield* this.wait(0.12);
      const grip = this.billTip();
      yield* this.tween(0.28, (t) => {
        for (const key of keys) p[key] = full[key] + (drawn[key] - full[key]) * t;
        const b = this.billWith({}, { x: 0, y: 0 });
        this.pos = { x: grip.x - b.x, y: grip.y - b.y };
        p.stride = Math.sin(TAU * t) * 0.8;
      });
      const from = { ...this.pos };
      const pose = Object.fromEntries(keys.map((key) => [key, p[key]])) as typeof out;
      const sat = { pitch: 0.6, neck: 0.9, neckExt: 0.9, head: 0.2, crouch: 0.3 };
      yield* this.tween(0.2, (t) => {
        this.pos = { x: from.x + (hold.x - from.x) * t, y: from.y + (hold.y - from.y) * t };
        for (const key of keys) p[key] = pose[key] + (sat[key] - pose[key]) * t;
        p.beakOpen = 0.3 * Math.sin(Math.PI * t);
      });
      p.stride = p.beakOpen = 0;
    }
    // However it turned on the way, the short way back upright.
    p.rotation = angleDiff(p.rotation, 0);
  }

  /**
   * Swing the tail from side to side `swings` times, `sway` radians either way (Pose.tailSway), `seconds` from one side to
   * the other. It spreads by `fan` before the first swing and closes after the last, straight back again.
   */
  protected *swingTail(swings: number, { sway = 1, fan = 0, seconds = 0.3 }: { sway?: number; fan?: number; seconds?: number } = {}): Script {
    yield* this.poseTo({ tailFan: fan }, 0.25);
    for (let i = 0; i < swings; i++) yield* this.poseTo({ tailSway: i % 2 ? -sway : sway }, i ? seconds : seconds / 2);
    yield* this.poseTo({ tailSway: 0 }, seconds / 2);
    yield* this.poseTo({ tailFan: 0 }, 0.25);
  }

  /**
   * Pats the ground fast with one foot for `seconds`, to stir up what hides there: reached out by `reach` (Pose.kickNear),
   * up off the ground and down on it. With `tail`, the tail goes down by that much as the foot goes up.
   */
  protected *trembleFoot(seconds: number, { reach = -0.75, tail = 0 }: { reach?: number; tail?: number } = {}): Script {
    const p = this.pose, tail0 = p.tailAngle;
    for (let t = 0; t < seconds; ) {
      t += yield;
      const up = Math.sin(t * 50);
      p.kickNear = reach + 0.1 * up;
      p.legUp = 0.14 + 0.14 * up;
      p.tailAngle = tail0 - tail * up;
    }
    p.kickNear = p.legUp = 0;
    p.tailAngle = tail0;
  }

  /**
   * Turn leaves over on the ground with the bill: down under them, then a quick flick up that sends `leaves` off it.
   * With `back`, it hops back that many body lengths as it throws them.
   */
  protected *flipLeaves(leaves = 3, back = 0): Script {
    yield* this.reachDown(this.peckPose(1, 0), 0.1, this.world.floorY(this.pos.x));
    const at = this.billTip();
    this.world.burst('leaf', at.x, at.y + 0.2, leaves, this.pose.facing);
    if (back) {
      const x0 = this.pos.x, to = this.world.clampLand(x0 - this.pose.facing * back * this.size);
      this.hopping = true;
      let t = 0;
      yield* this.alongside(this.poseTo({ neck: 0.5, head: 0.1, crouch: 0 }, 0.16), (dt) => {
        t = Math.min(1, t + dt / 0.16);
        this.pos = { x: x0 + (to - x0) * t, y: this.size * 0.12 * Math.sin(Math.PI * t) };
      });
      this.pos.y = 0;
      this.hopping = false;
    } else yield* this.poseTo({ neck: 0.1, head: -0.3, crouch: 0.2 }, 0.08);
    yield* this.wait(0.15);
  }
}
