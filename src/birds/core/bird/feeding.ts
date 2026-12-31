import { foodsIn, FOODS, type FoodKind, type FoodSite } from '../food';
import { behaviorsOf, type BirdClass } from '../reflect';
import type { Script, Vec } from '../traits';
import { peekSpot, STAGE, type Habitat, type World } from '../World';
import { MIN_GAP, clamp, rand, angleDiff, type Pose, type NumericPose } from './measures';
import { PerchingBird } from './ground';

/** Food: finding the place for the next bite, pecking, probing, reaching into a plant, taking it and getting it down. */
export abstract class FeedingBird extends PerchingBird {
  /** A food of the running behavior where it is in the scene; in a flock, only the part in the room it keeps to. */
  protected mealOf(kind: FoodKind | undefined): { kind: FoodKind; site: FoodSite } | null {
    const all = kind ? this.world.site(kind) : null;
    return all && { kind: kind!, site: this.boxSite(all, FOODS[kind!]) ?? all };
  }

  /** Moves the running behavior on to another of the foods it lists (see BehaviorSpec.eats), then helpers go to that one. */
  protected feedOn(kind: FoodKind) {
    if (!this.foods.includes(kind)) throw new Error(`${this.constructor.name}.${this.current} does not eat ${kind}`);
    this.meal = this.mealOf(kind);
    this.lead = this.aim = null;
    if (this.meal) this.world.feeders.add(this.me);
    // The animal it was after, if it was another food, is let go.
    const peek = this.world.peek;
    if (peek?.held && peek.kind !== kind) this.world.peek = null;
    if (this.world.prey?.by === this.me && this.world.prey.kind !== kind) this.world.prey = null;
  }

  /** Moves the running behavior on to the next of the foods it lists that is here, in turn; stays with the one it has if there is no other. */
  protected nextFood() {
    const here = this.foods.filter((k) => {
      const site = this.world.site(k);
      return site && this.boxSite(site, FOODS[k]);
    });
    if (this.meal && here.length > 1) this.feedOn(here[(here.indexOf(this.meal.kind) + 1) % here.length]);
  }

  /** Whether `key` goes to food or a place that is not in the box. */
  protected outOfBox(key: string): boolean {
    return !!this.siteOutOfBox(key);
  }

  /**
   * The place `key` happens at or the food it goes after, if too little of it is in the box (see boxSite). For a
   * behavior that lists several foods, only if none of them is: then the first.
   */
  siteOutOfBox(key: string): FoodSite | null {
    const spec = behaviorsOf(this.constructor as BirdClass).find((b) => b.key === key)?.spec;
    if (spec?.roams) return null;
    const place = spec?.at && this.world.place(spec.at);
    if (place && !this.boxSite(place)) return place;
    const sites = (spec ? foodsIn(spec, this.world.habitat.id) : []).map((kind) => [kind, this.world.site(kind)] as const);
    if (sites.some(([kind, site]) => !site || this.boxSite(site, FOODS[kind]))) return null;
    return sites[0]?.[1] ?? null;
  }

  /**
   * Of the foods a behavior lists, the one it goes to this run: one in the flock's room, the nearest to the flock
   * (or to the bird, alone). A pigeon flock in the oak eats acorns, one by the shrub berries.
   */
  protected nearestFood(kinds: FoodKind[]): FoodKind | undefined {
    if (kinds.length < 2) return kinds[0];
    const here = this.flock?.center() ?? this.pos;
    const sites = kinds.map((kind) => ({ kind, site: this.world.site(kind) })).filter((k) => k.site);
    const inBox = sites.filter((k) => this.boxSite(k.site!, FOODS[k.kind]));
    const far = (k: { site: FoodSite | null }) => Math.hypot((k.site!.x[0] + k.site!.x[1]) / 2 - here.x, k.site!.y - here.y);
    return (inBox.length ? inBox : sites).sort((a, b) => far(a) - far(b))[0]?.kind ?? kinds[0];
  }

  /**
   * Pick `count` berries or other fruit from a plant, one at a time: reach out in pose `reach`, pluck one, and
   * swallow it whole with a toss of the head. Tanagers, and waxwings stripping a tree together. With `hang`, that
   * share of the pieces it tips over for and picks hanging upside down by its feet, holding `hangPose` (wings and tail
   * half open for balance), and the next piece after a hang is a lower one where there is one: it drops down the tree.
   * With `hover`, that share it picks in a short hover from just below (a bird that can: `flight.hover`), and swallows
   * back on a twig. Of several places it goes to one that is `ok`, or waits as for a berry of its own.
   */
  protected *swallowFruit(reach: Partial<NumericPose>, count: number, { hang = 0, hangPose = {}, hangFirst = false, hover = 0, ok }: { hang?: number; hangPose?: Partial<NumericPose>; hangFirst?: boolean; hover?: number; ok?: (piece: Vec, feet: Vec) => boolean } = {}): Script {
    let below = Infinity;
    for (let i = 0, waits = 0; i < count; i++) {
      // `hangFirst`: its first piece is taken hanging, if one can be, so a run always shows it.
      let upside = (hangFirst && i === 0) || Math.random() < hang;
      const hovers = hover > 0 && !upside && Math.random() < hover;
      // Hovering, it has the length of its body under the fruit, off the ground.
      const places = ok || hovers ? [(u: Vec, feet: Vec) => (!ok || ok(u, feet)) && (!hovers || (u.y > this.size * 1.1 && this.inBox({ x: feet.x, y: u.y })))] : [];
      let berry = this.pieceInReach(reach, upside, below, places);
      if (!berry && upside) berry = this.pieceInReach(reach, (upside = false), below, places);
      if (!berry) {
        // In a crowded flock every berry within reach may have a bird at it: it waits its turn a moment.
        if (!this.flock?.on || ++waits > 3) return;
        yield* this.lookAround(rand(0.6, 1.2));
        i--;
        continue;
      }
      if (hovers) yield* this.pickInHover(berry, this.feetFor(berry, reach, false));
      else yield* this.reachFor(berry, { ...reach, ...(upside ? hangPose : {}) }, { hold: Infinity, hang: upside });
      yield* this.poseTo({ neck: 0.95, head: 0, pitch: this.restingPose().pitch }, 0.2);
      yield* this.wait(0.3);
      yield* this.poseTo({ head: 0.8, neck: 1.2 }, 0.15);
      this.hold(null);
      // Back up onto the twig it hung from.
      if (upside) yield* this.poseTo({ rotation: 0 }, 0.18);
      yield* this.relax(0.2);
      below = upside ? this.pos.y - 1 : Infinity;
      yield* this.wait(0.3);
    }
  }

  /** Hovers a moment just below the fruit at `at`, takes it, and lands on the twig at `perch` with it. */
  private *pickInHover(at: Vec, perch: Vec): Script {
    yield* this.hoverPick(at);
    yield* this.flyTo(perch, { ease: true, speed: 0.6 });
  }

  /** Hovers a moment just below a fruit or an insect among the leaves at `at` and takes it. */
  protected *hoverPick(at: Vec): Script {
    // From the side it is on, not round in a loop.
    const f: 1 | -1 = at.x >= this.pos.x ? 1 : -1;
    const aim = 0.3;
    const tip = this.billWith({ rotation: 0, roll: 0, facing: f, pitch: 0.45 + (1 - this.flight.hover) * 0.7, neck: 0.6, head: aim }, { x: 0, y: 0 }, false);
    const spot = { x: at.x - tip.x, y: at.y - tip.y };
    const from = { x: spot.x - f * this.size * 0.5, y: Math.max(spot.y - this.size * 0.3, this.restY(spot.x) + this.size * 0.4) };
    // Up first, even from right beside it.
    if (!this.airborne) yield* this.takeOff(from);
    yield* this.flyTo(from, { land: false, speed: 0.6 });
    this.pose.facing = f;
    yield* this.hoverFor(0.5, { aim, headStill: true, settle: spot });
    this.take(Infinity, at);
    yield* this.hoverFor(0.3, { aim, drift: { x: -f * this.size * 0.1, y: -this.size * 0.15 } });
  }

  /** Bites per graze ashore (grazeOnLand). */
  protected grazeBites = 4;

  /** Walk ashore and crop low plants: geese, wigeon, coots. */
  protected *grazeOnLand(): Script {
    yield* this.travelTo(this.mealRange(true) ? this.foodSpot(4) : { x: this.world.clampLand(this.world.habitat.land[1] - rand(2, 18)), y: 0 });
    yield* this.crop(this.grazeBites);
    yield* this.relax(0.3);
    yield* this.lookAround(1.2);
    yield* this.relax();
  }

  /** The head-down stance a grazing bird walks in and comes back up to between pecks. */
  private get grazing() {
    return { pitch: this.restingPose().pitch - 0.2, neck: -0.45, head: -0.75, crouch: 0 };
  }

  /**
   * `bites` times a few steps on and a few pecks at the plants, the head and neck kept low all the while, walking too.
   * `row` is the row of fallen seed it works along (SEED_ROWS), walking toward the viewer to it first. `apart` is the
   * body lengths it keeps from a flockmate grazing at its own depth, so their heads and tails don't run together.
   * It stops at the world time `until`, partway through its pecks if need be. `pace` is how fast it walks.
   */
  protected *crop(bites: number, { row = { x: 0, depth: this.depthTo }, apart = MIN_GAP, until = Infinity, pace = 1 } = {}): Script {
    const low = this.grazing;
    this.depthTo = row.depth;
    for (let i = 0; i < bites; i++) {
      yield* this.poseTo(low, 0.2);
      const x = this.grazeStep(apart) + row.x;
      yield* this.stepToDepth(9);
      if (Math.abs(x - this.pos.x) > 0.2 && this.world.time < until - 1.5) yield* this.moveOnGround(x, pace);
      // A walk ends up to 0.2 short: onto a seed it leans the rest of the way.
      const short = this.meal?.site.units && Math.abs(x - this.pos.x) < 0.3 ? x - this.pos.x : 0;
      const x0 = this.pos.x;
      if (short) yield* this.tween(0.1, (t) => void (this.pos.x = x0 + short * t));
      const pecks = Math.ceil(rand(2, 4));
      if (until === Infinity) yield* this.peck(pecks, 0.9, true, false, low);
      else for (let p = 0; p < pecks && this.world.time < until; p++) yield* this.peck(1, 0.9, true, false, low);
    }
  }

  /** Where a grazing bird steps to: on the way it is going, or back when its bill would leave the food; nowhere with a flockmate in the way. */
  private grazeStep(apart: number): number {
    const m = this.mealRange(true);
    if (!m || this.meal?.site.units) return this.foodSpot(5).x;
    const go = (dir: number) => this.pos.x + dir * rand(0.25, 0.45) * this.size;
    const fits = (x: number) => {
      const dir = x > this.pos.x ? 1 : -1;
      const bill = x + dir * this.groundReach;
      return bill > m[0] && bill < m[1] && this.world.clampLand(x) === x && this.inBox({ x, y: 0 });
    };
    const clear = (x: number) => !this.flock?.birds.some((b) => b !== this.me && b.onGround && Math.abs(b.pos.x - x) < Math.min((Math.abs(b.depth - this.depth) < 0.5 ? apart : MIN_GAP) * this.size, Math.abs(b.pos.x - this.pos.x)));
    const options = [go(this.pose.facing), go(-this.pose.facing)].filter(fits);
    if (!options.length) return this.flock ? this.pos.x : this.foodSpot(5).x;
    return options.find(clear) ?? this.pos.x;
  }

  /** Swallow what it came up with, head back, at the surface: ducks, coots. */
  protected *swallow(): Script {
    this.hold(this.pose.carry);
    yield* this.poseTo({ neck: 1.2, head: 0.5 }, 0.15);
    yield* this.wait(0.4);
    this.hold(null);
    yield* this.relax(0.15);
  }

  /** Peck `times` times. The first takes the food the behavior is after if the bill is on it, unless `eat` is false. */
  /**
   * The pose a peck's jab of `depth` (1 a full one) goes to from here: a short jab where nothing below stops the bill
   * (in a plant, hanging on bark), else down to the food or the ground (reachDown stops it where the bill gets there).
   */
  protected override peckPose(depth = 1, low = this.peckHeight()): Partial<NumericPose> {
    const pitch = this.restingPose().pitch;
    return low === null ? { pitch: pitch - 0.55 * depth, neck: -0.6 * depth, head: -1.1 * depth } : { pitch: pitch - 0.9 * depth, neck: -1.4, head: -1.5, crouch: 0.45 };
  }

  /** Whether it bends down to the head it stands on and those beside its feet, not across to a taller one; false: across to another, never down between its toes. */
  protected picksAtFeet?: boolean;

  /**
   * For a bird up on a weed (or hanging from it) after its seeds: the pose that brings the bill onto a seed head, the one
   * that takes the least bending, a neighbor's or the one under its feet, and which way to face for it. Null if it isn't
   * on one, or none is in reach.
   */
  private seedHeadInReach(): { facing: 1 | -1; pose: Partial<NumericPose> } | null {
    if (!this.meal || !FOODS[this.meal.kind].onStalks || this.airborne || this.onGround || this.clinging) return null;
    // An exception to the food rule that what a bird took is back only when the behavior ends: a head holds many seeds,
    // so the one it picked at last is full again. A flockmate's will do if there is no other.
    this.world.restore(this.me);
    const near = this.world.food.find((f) => f.kind === this.meal!.kind)!.units.filter((u) => Math.hypot(u.x - this.pos.x, u.y - this.pos.y) < this.size && (!this.picksAtFeet || u.y < this.pos.y + 0.3) && (this.picksAtFeet !== false || Math.abs(u.x - this.pos.x) > this.size * 0.3));
    const rest = this.restingPose();
    let best: { facing: 1 | -1; pose: Partial<NumericPose> } | null = null;
    let least = Infinity;
    // Upside down it can't turn round without letting go.
    for (const facing of this.pose.rotation === 0 ? ([this.pose.facing, -this.pose.facing] as (1 | -1)[]) : [this.pose.facing])
      // Far enough to curl right up to the head its own feet are on: hanging, there may be no other in reach.
      for (let bend = 0; bend <= 2; bend += 0.1)
        for (let neck = 0.6; neck >= -1.5; neck -= 0.3)
          for (let head = 0; head >= -2.4; head -= 0.2) {
            const bent = bend * 2 + (0.6 - neck) * 0.4 - head * 0.5 + (facing === this.pose.facing ? 0 : 0.8);
            if (bent >= least) continue;
            const pose = { pitch: rest.pitch - bend, neck, head, crouch: 0.3 };
            const tip = this.billWith({ ...pose, facing });
            const hit = near.filter((u) => Math.hypot(u.x - tip.x, u.y - tip.y) < 0.3);
            const cost = bent + (hit.every((u) => u.gone) ? 9 : 0);
            if (hit.length && cost < least) [best, least] = [{ facing, pose }, cost];
          }
    return best;
  }

  /**
   * With `jab`, a short jab straight at what is in front of the bill (a gall on the stem it clings to), never down to the food's height.
   * `rest` is the pose it comes back up to after each peck: a grazing goose's head stays low.
   */
  protected *peck(times = 1, depth = 1, eat = true, jab = false, rest: Pick<NumericPose, 'pitch' | 'neck' | 'head' | 'crouch'> = this.restingPose()): Script {
    // Where the bill will come down, not where the raised head has it: at the edge of a patch those can be either side of the edge.
    this.turnToFood(() => (this.onGround && !jab ? this.pos.x + this.pose.facing * this.groundReach : this.billTip().x));
    // Down to the food, or the ground, or what it holds in its feet: a long-legged bird reaches further.
    const head = jab || !eat ? null : this.seedHeadInReach();
    if (head) this.pose.facing = head.facing;
    const low = jab || head ? null : this.peckHeight();
    const up = head?.pose ?? this.peckPose(depth, null);
    const down = this.peckPose(depth, 0);
    for (let i = 0; i < times; i++) {
      // The animal shows where the bill is about to land, not where it is now: up in a plant or on bark, or no
      // deeper than the bill reaches in water (a fish of the school deeper down stays out of sight).
      const reach = low === null ? this.billWith(up) : this.billWith(down);
      const where = low === null ? reach : this.submergedAt(reach) ? { x: reach.x, y: Math.max(low, reach.y) } : undefined;
      const spot = eat && i === 0 && (yield* this.glimpse(where));
      if (low === null) yield* this.poseTo(up, 0.09);
      else yield* this.reachDown(down, 0.09, low - 0.3 * (depth - 1));
      if (spot) this.aimAt(this.billTip());
      if (eat && i === 0) this.takeOrHide(spot);
      yield* this.wait(0.04);
      yield* this.poseTo({ pitch: rest.pitch, neck: rest.neck, head: rest.head, crouch: rest.crouch }, 0.11);
      yield* this.wait(rand(0.08, 0.22));
    }
  }

  /**
   * Hunts an animal it has seen some way off on the ground: crouched
   * low (`stance`) it stalks at `slow` times its walk, then dashes the last `dash` body lengths at `fast` times and grabs it. The animal
   * shows from before it starts until it is taken. A bird that bobs its rear (Ecology.rearBob) bobs less while it is low.
   */
  protected *stalkAndDash(range: number, { dash = 1.3, slow = 0.3, fast = 3.5, stance = { crouch: 0.55, pitch: 0, neck: 0.2 } }: { dash?: number; slow?: number; fast?: number; stance?: Partial<NumericPose> } = {}): Script {
    // The farthest of a few, for room to stalk (the one it saw in a peek is every one of them).
    const far = (x: number) => Math.abs(x - this.pos.x);
    const x = Array.from({ length: 12 }, () => this.foodSpot(range).x).reduce((a, b) => (far(b) > far(a) ? b : a));
    // One nearer than that it still stalks part of the way.
    const run = Math.min(this.size * dash, far(x) * 0.8);
    const dir = x > this.pos.x ? 1 : -1;
    this.reveal({ x: x + dir * this.groundReach, y: this.restY(x) });
    this.pose.facing = dir;
    yield* this.wait(0.3);
    this.bobbing.size = 0.3;
    yield* this.poseTo(stance, 0.3);
    yield* this.moveOnGround(x - dir * run, slow);
    yield* this.wait(0.25);
    yield* this.moveOnGround(x, fast);
    this.bobbing.size = 1;
    yield* this.seize();
  }

  /** Takes the animal it has had in sight (see reveal) with one quick jab, down to `low`. */
  protected *seize(low = this.peckHeight() ?? -Infinity): Script {
    const from = this.lead;
    let t = 0;
    // It is at the bill as that gets there, without a jump.
    yield* this.alongside(this.reachDown(this.peckPose(), 0.09, low), (dt) => {
      const k = Math.min(1, (t += dt) / 0.09);
      const bill = this.billTip();
      if (from) this.aimAt({ x: from.x + (bill.x - from.x) * k, y: Math.min(from.y, from.y + (bill.y - from.y) * k) });
    }, { after: true });
    this.aimAt(this.billTip());
    this.takeOrHide(true);
    yield* this.wait(0.05);
    yield* this.relax();
  }

  /** From the ground, snaps up an insect that flies in over its head: a quick reach up (`reach`), the bill shutting on it. */
  protected *snapUp(reach: Partial<NumericPose> = { pitch: 0.75, neck: 1.3, neckExt: 1.8, head: 0.9 }): Script {
    const p = this.pose;
    const bug = this.billWith(reach);
    yield* this.poseTo({ head: 0.4 }, 0.1);
    yield* this.tween(0.5, (t) => void this.aimAt({ x: bug.x + p.facing * 4 * (1 - t), y: bug.y + 2 * (1 - t) + 0.4 * Math.sin(t * 9) * (1 - t) }));
    yield* this.poseTo({ ...reach, beakOpen: 0.6 }, 0.08);
    this.take(0.6, bug);
    yield* this.poseTo({ beakOpen: 0 }, 0.05);
    yield* this.wait(0.1);
    yield* this.relax();
  }

  /**
   * Food just behind it: turn round to it first. Only the bill's x (`billX`, as the bird will hold it) matters.
   * Not while clinging to bark: turning round there would turn it head-down. The animal it saw, wherever in the
   * food it is, decides it instead.
   */
  protected turnToFood(billX: () => number) {
    const site = this.meal?.site;
    const off = (x: number) => (site ? Math.max(0, site.x[0] - x, x - site.x[1]) : 0);
    if (this.faceLead() || !site || this.pose.carry || this.pose.rotation !== 0) return;
    // Whichever way brings the bill nearer the food: just short of it one way is better than well off it the other.
    const miss = off(billX());
    if (!miss) return;
    this.pose.facing = this.pose.facing === 1 ? -1 : 1;
    if (off(billX()) >= miss) this.pose.facing = this.pose.facing === 1 ? -1 : 1;
  }

  /**
   * A bout of small rapid jabs in one spot (ENGINE.md M6): the bill goes down into the food and stays there while
   * the head bobs a little, `amp` of the way back up, at a gap that changes from jab to jab within `gap` seconds,
   * for `seconds`. `stance` is the head-down pose (a flicker crouches flat; a sandpiper would lean in). The first
   * jab takes the food, as a peck's does. `into` is how far the bill goes into the ground. Ends head-down: the caller decides whether it looks up or jabs on.
   */
  protected *jabBurst(seconds: number, stance: Partial<NumericPose>, gap: [number, number] = [0.1, 0.28], amp = 0.25, eat = true, into = 0): Script {
    // On the ground the bill comes down where a peck's would (`billWith` gives a point below the ground there).
    this.turnToFood(() => (this.onGround ? this.pos.x + this.pose.facing * this.groundReach : this.billWith(stance).x));
    const low = this.peckHeight();
    const reach = this.billWith(stance);
    const where = low === null ? reach : { x: reach.x, y: Math.max(low, reach.y) };
    const spot = eat && (yield* this.glimpse(where));
    // The body settles into the stance first, so the bill touching down doesn't stop it half-crouched.
    const { neck, head, ...body } = stance;
    yield* this.poseTo(body, 0.1);
    yield* this.reachDown({ neck, head }, 0.1, low ?? -Infinity, into);
    if (spot) this.aimAt(this.billTip());
    if (eat) this.takeOrHide(spot);
    const p = this.pose;
    const down = { neck: p.neck, head: p.head };
    // The rhythm drifts: each bout has its own tempo, and each jab strays from it.
    const tempo = rand(0, 1);
    for (let left = seconds; left > 0; ) {
      const g = gap[0] + (gap[1] - gap[0]) * Math.min(1, Math.max(0, tempo + rand(-0.35, 0.35)));
      yield* this.tween(g, (t) => {
        const lift = amp * Math.sin(Math.PI * t);
        p.neck = down.neck + 0.6 * lift;
        p.head = down.head + lift;
      });
      left -= g;
    }
  }

  /**
   * Pries in the ground: the shut bill goes `into` of its length into the soil, then opens there, which widens the hole
   * (World.cut), the head tips to bring the eye to it, and what it was after shows in the hole, is taken and swallowed. Starlings; blackbirds and meadowlarks do it too.
   */
  protected *pryOpen({ into = 0.45, look = 0.45 }: { into?: number; look?: number } = {}): Script {
    this.turnToFood(() => this.pos.x + this.pose.facing * this.groundReach);
    const { neck, head, ...body } = this.peckPose(1, 0);
    const bill = this.look.beakLength * 2 * this.frame.hr;
    const deep = into * bill;
    yield* this.poseTo({ ...body, beakOpen: 0 }, 0.12);
    yield* this.reachDown({ neck, head }, 0.12);
    yield* this.reachDown({ neck, head: head! - 0.6 }, 0.1, undefined, deep);
    const at = this.billTip();
    yield* this.wait(0.15);
    // No hole till it opens. Wider than a call or a bite (1), to show against the soil.
    const hole = this.world.cut(at.x, at.y / 2, 0, -at.y, this.me, this.depth);
    yield* this.tween(0.25, (t) => {
      this.pose.beakOpen = 1.8 * t;
      hole.w = 1.3 * t * bill;
      // Between the two halves, one of which opens toward its feet.
      hole.x = at.x - this.pose.facing * 0.25 * t * bill;
    });
    this.aimAt(at);
    // Drawn small enough to stay down in the hole.
    const food = [this.world.prey, ...this.world.chased].find((q) => q?.by === this.me);
    if (food) food.scale = 0.4;
    yield* this.poseTo({ headTilt: 0.6 }, 0.12);
    yield* this.wait(look);
    yield* this.poseTo({ beakOpen: 0, headTilt: 0 }, 0.1);
    this.takeOrHide(true);
    if (this.pose.carry) yield* this.swallow();
    else yield* this.relax(0.2);
  }

  /**
   * A tongue flick (ENGINE.md R3): bill a little open, the tongue shot straight out along it, its tip swung a little
   * to one side, then drawn back, over `seconds` (the default 0.2 s is the flicker's blink-fast flick). The head
   * doesn't move. Never past `Look.tongueReach`.
   */
  protected *tongueFlick(reach = 1, seconds = 0.2): Script {
    const p = this.pose;
    const side = Math.random() < 0.5 ? -1 : 1;
    yield* this.poseTo({ beakOpen: 0.3 }, seconds * 0.15);
    yield* this.poseTo({ tongue: Math.min(1, reach) }, seconds * 0.25);
    yield* this.poseTo({ tongueSide: side * rand(0.3, 0.6) }, seconds * 0.2);
    yield* this.poseTo({ tongue: 0, tongueSide: 0 }, seconds * 0.25);
    yield* this.poseTo({ beakOpen: 0 }, seconds * 0.15);
    p.tongue = p.tongueSide = 0;
  }

  /**
   * After a glimpse that `shown` the animal: take it if the bill is at the food, else it hides again rather than
   * staying drawn. A hidden animal that didn't show isn't taken.
   */
  protected takeOrHide(shown: boolean, hold?: number) {
    if (!this.meal) return;
    if (!this.pose.carry && this.atFood() && (shown || !FOODS[this.meal.kind].hidden)) this.take(hold);
    else if (shown) {
      this.world.prey = this.lead = null;
      this.world.release(this.me);
    }
  }

  /**
   * A hidden animal (a caterpillar under a leaf, a grub in the bark, a crab in the sand) shows at the
   * bill for a moment as the bird goes for it, so it is seen before it is taken. True if it showed.
   */
  protected *glimpse(where?: Vec): Generator<void, boolean, number> {
    const site = this.meal?.site;
    if (!site || !FOODS[this.meal!.kind].hidden || this.pose.carry) return false;
    if (!where) this.faceLead();
    // Where the bill is about to come down (`where`, if the caller knows): on the ground just ahead of the feet,
    // else (up in a plant, on bark) right at the bill.
    const low = this.takesInFeet || this.pose.rotation !== 0 || !this.onGround ? null : this.peckHeight();
    const at = where ?? (this.takesInFeet ? { ...this.pos } : low === null ? this.billTip() : { x: this.pos.x + this.pose.facing * this.groundReach, y: low });
    // Off the patch is nothing to find, unless it is going for the animal it picked out, which may be at the patch's
    // edge or have moved a little past it: that one comes to the bill.
    const lead = this.takeLead();
    const forLead = !!lead && Math.abs(lead.x - at.x) < 4;
    if (!forLead && (at.x < site.x[0] - 3 || at.x > site.x[1] + 3)) return false;
    // A fish already showing swims to where the bill comes down (up from deeper than the bill reaches, say) rather
    // than jumping there.
    const fish = this.world.prey;
    if (fish && (this.submergedAt(fish) || this.submergedAt(at))) {
      const from = { x: fish.x, y: fish.y };
      this.lead = { x: at.x, y: at.y };
      yield* this.tween(0.3, (t) => Object.assign(fish, { x: from.x + (at.x - from.x) * t, y: from.y + (at.y - from.y) * t }));
      return true;
    }
    this.aimAt(at);
    yield* this.wait(0.3);
    return true;
  }

  /** Standing (not clinging) by the animal it saw: turn to it. True if there is one to face. */
  private faceLead(): boolean {
    const lead = this.takeLead();
    if (!lead || !this.meal || this.pose.carry || this.pose.rotation !== 0) return false;
    if (Math.abs(lead.x - this.pos.x) > 0.3 && Math.sign(lead.x - this.pos.x) !== this.pose.facing) this.pose.facing = this.pose.facing === 1 ? -1 : 1;
    return true;
  }

  /** How low a peck goes: to the food on or under the ground or water, to the ground, or to the feet on a perch. Null: food up in a plant, peck as usual. */
  protected peckHeight(): number | null {
    // Clinging to bark or a stem, head up or down, it strikes the bark in front of it, never down to a height: a
    // reach down would stop at once with the bill already level with the grub, taking it without a peck.
    if (this.clinging) return null;
    // A catch pinned under its feet (see drawBird).
    if (this.pose.carry && this.pose.carryInFeet) return this.pos.y + this.size * 0.12;
    const site = this.meal?.site;
    const b = this.billTip();
    if (site) {
      const piece = site.units?.reduce<Vec | null>((best, u) => (!best || Math.hypot(u.x - b.x, u.y - b.y) < Math.hypot(best.x - b.x, best.y - b.y) ? u : best), null);
      if (piece && Math.abs(piece.y - this.pos.y) < this.size) return piece.y;
      if (site.y <= 0 && this.onGround) return Math.max(site.y, this.world.floorY(b.x));
      if (site.stand && Math.abs(this.pos.y - site.y) < 0.3) return site.y;
      if (site.y > 0) return null;
    }
    if (this.onGround) return this.world.floorY(b.x);
    return this.pose.rotation === 0 ? this.pos.y : null;
  }

  /** poseTo, but stopping where the bill meets the ground or the bottom (or `low`): a long neck reaches the bottom, not into it, unless `into` lets it go that far in. */
  protected override *reachDown(to: Partial<NumericPose>, seconds: number, low = -Infinity, into = 0): Script {
    const p = this.pose as unknown as Record<string, number>;
    const keys = Object.keys(to) as (keyof NumericPose)[];
    const from = keys.map((k) => p[k]);
    const set = (t: number) => keys.forEach((k, i) => (p[k] = from[i] + (to[k]! - from[i]) * t));
    const below = () => {
      const b = this.billTip();
      return b.y < Math.max(low, this.world.floorY(b.x)) - into;
    };
    let last = 0;
    yield* this.tween(seconds, (t) => {
      if (last < 0) return;
      set(t);
      if (!below()) return void (last = t);
      // Gone past it this frame: find where the bill just touches.
      let lo = last;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + t) / 2;
        set(mid);
        if (below()) t = mid;
        else lo = mid;
      }
      set(lo);
      last = -1;
    });
  }

  /**
   * Keeps the bill tip on `at` while the head and neck move: the legs bend or straighten (crouch) to hold its height,
   * and the body shifts along the ground to hold its x. For a bird working its bill inside something it can't lift: an
   * oystercatcher rocking its head to lever a mussel open, or stepping round the shell with the bill still in it.
   */
  protected pinBill(at: Vec) {
    const p = this.pose;
    let [lo, hi] = [0, 0.9];
    for (let i = 0; i < 12; i++) {
      p.crouch = (lo + hi) / 2;
      if (this.billTip().y > at.y) lo = p.crouch;
      else hi = p.crouch;
    }
    this.pos.x += at.x - this.billTip().x;
  }

  /**
   * Carry a hard-shelled item up and drop it on the rocks until it cracks.
   * Crows and gulls are unrelated and both do this, so the routine lives here
   * and each family exposes it under its own behavior.
   *
   * `drops` is how many times it drops the shell (the last one breaks it; by default one or two), `rise` how much
   * higher each drop after the first goes, `dip` the height it loses just before it lets go, and `straightUp` that it
   * first flies low to the rock and climbs from there almost vertically (Northwestern Crows [Zach 1978]).
   */
  protected *dropOnRocks({ drops = Math.random() < 0.5 ? 2 : 1, rise = 0, dip = 0, straightUp = false }: { drops?: number; rise?: number; dip?: number; straightUp?: boolean } = {}): Script {
    // Any rock will do, including one the bird is already standing on.
    const rock = this.world.habitat.perches.find((q) => q.kind === 'rock');
    if (!rock) return;
    const item = (this.meal && FOODS[this.meal.kind].item) || 'clam';
    yield* this.travelTo(this.mealRange(true) ? this.foodSpot(4) : { x: this.world.clampLand(rock.x + 9), y: 0 });
    // Digs for it, and keeps hold of it from the peck that takes it.
    yield* this.peck(2, 1, false);
    yield* this.peck(1);
    this.hold(item);
    // It drops the shell onto the rock top just ahead of where it will stand, so the bill comes down on it.
    const at = { x: rock.x + this.groundReach, y: rock.y - 0.2 };
    let shell = null as ReturnType<World['emit']> | null;
    for (let tries = drops; tries > 0; tries--) {
      const top = Math.min(rock.y + 17 + rise * (drops - tries), this.flight.ceiling, STAGE.top - 6);
      // Onto the rock first, then up from it: the climb is all but vertical.
      if (straightUp && Math.hypot(this.pos.x - rock.x, this.pos.y - rock.y) > 1) yield* this.flyTo({ x: rock.x, y: rock.y });
      yield* this.flyTo({ x: at.x, y: top + dip }, { land: false });
      if (dip) {
        // It stalls and sinks a little, levelling, before it lets go.
        const [y0, pitch] = [this.pos.y, this.pose.pitch];
        this.vel = { x: 0, y: 0 };
        yield* this.tween(0.35, (t) => {
          this.pos.y = y0 - dip * t;
          this.pose.pitch = pitch * (1 - t);
        });
      }
      // It hangs there a moment, facing the way it comes down: from the end of the climb it would swing round and drop tail first.
      else {
        this.pose.facing = -1;
        yield* this.hoverFor(0.3);
      }
      this.hold(null);
      shell = this.world.emit(item, at.x, this.pos.y, { gravity: 30, floor: at.y, life: 30, by: this.me });
      // The clam goes first, and it follows: it hangs there till the clam is well on its way, and comes down no faster.
      if (!dip) yield* this.hoverFor(0.5);
      yield* this.flyTo({ x: rock.x, y: rock.y }, { speed: dip ? 1 : 0.8 });
      this.pose.facing = 1;
      yield* this.wait(0.3);
      if (tries > 1) {
        // Not broken. Pick it up and go again, higher.
        yield* this.peck(1, 1, false);
        shell.life = 0;
        this.hold(item);
      }
    }
    this.world.burst('chip', at.x, at.y, 5);
    yield* this.peck(4, 0.8);
    if (shell) shell.life = 0;
    yield* this.relax();
  }

  /**
   * Take some of the food the running behavior is after. A piece goes from
   * the scene where the bill (or the feet) are, and the catch shows for
   * `hold` seconds; Infinity holds it until the behavior lets go with hold(null).
   * peck(), diveUnder() and strikeAt() call this when they land on the food.
   */
  protected take(hold = 0.7, at: Vec = this.takesInFeet ? this.pos : this.billTip(), size = 1) {
    if (!this.meal) return;
    this.lead = null;
    this.taken++;
    const item = this.world.pieceAt(this.meal.kind, at)?.item ?? FOODS[this.meal.kind].item;
    this.world.eat(this.meal.kind, at, this.me);
    if (item) this.hold(item, hold);
    this.pose.carrySize = size;
  }

  /** The pose for reaching `reach` facing `f`, upside down if `hang`, starting from the resting pose. */
  private reachPose(reach: Partial<NumericPose>, f: 1 | -1, hang: boolean): Partial<Pose> {
    return { ...this.restingPose(), ...reach, facing: f, rotation: hang ? Math.PI * f : 0 };
  }

  /** Which way to face to reach food at `at` from here. Hanging upside down turns the bill the other way. */
  private reachFacing(at: Vec, hang: boolean): 1 | -1 {
    const toward: 1 | -1 = Math.abs(at.x - this.pos.x) < 0.5 ? this.pose.facing : at.x > this.pos.x ? 1 : -1;
    return hang ? (-toward as 1 | -1) : toward;
  }

  /** Where the feet go for the bill to be on `at` in the reaching pose. */
  private feetFor(at: Vec, reach: Partial<NumericPose>, hang: boolean, f = this.reachFacing(at, hang)): Vec {
    const tip = this.billWith(this.reachPose(reach, f, hang), at, true);
    return { x: at.x - (tip.x - at.x), y: at.y - (tip.y - at.y) };
  }

  /** A piece of the food the bird can reach from above the ground and inside the scene, for reachFor(). Null if none is left. With `below`, one lower than that where there is one; with `prefer`, one that passes the first of
   * these tests that any passes (given the piece and where the feet would go), and null if none does. */
  protected pieceInReach(reach: Partial<NumericPose>, hang = false, below = Infinity, prefer: ((u: Vec, feet: Vec) => boolean)[] = []): Vec | null {
    const patch = this.meal && this.world.food.find((f) => f.kind === this.meal!.kind);
    const box = this.box;
    const all = patch?.units.filter((u) => {
      if (u.gone) return false;
      // In a flock, only pieces in the room it keeps to (see boxSite).
      if (box && (u.x < box.x[0] || u.x > box.x[1] || u.y > box.y[1])) return false;
      const feet = this.feetFor(u, reach, hang);
      // Nor one it would have to stand above or below the room for: flyTo would set it down on the ground instead.
      if (box && (feet.y < box.y[0] - 0.5 || feet.y > box.y[1] + 0.5)) return false;
      // Hanging, the head is below the feet: not for a piece lying on the ground.
      if (hang && u.y < this.restY(u.x) + this.size * 0.5) return false;
      return feet.x > 2 && feet.x < 98 && feet.y >= this.restY(feet.x) + 0.3;
    });
    // One it stands lower than `below` for, where there is such a piece: a branch or two down, not all the way to the ground.
    const lower = below === Infinity ? all : all?.filter((u) => ((y) => y < below && y > below - this.size * 2)(this.feetFor(u, reach, hang).y));
    let ok = lower?.length ? lower : all;
    if (prefer.length) ok = prefer.map((test) => ok?.filter((u) => test(u, this.feetFor(u, reach, hang)))).find((us) => us?.length);
    if (!ok?.length) return null;
    const lead = this.takeLead();
    const led = lead && ok.find((u) => Math.hypot(u.x - lead.x, u.y - lead.y) < 0.5);
    if (led) return { ...led };
    // In a flock, only a piece it can reach from a spot no flockmate stands on or is heading for: neighboring berries
    // often share one, and two birds there would be drawn one on top of the other. None free is null for now.
    if (this.flock?.on) {
      const roomy = ok.filter((u) => this.clearOf(this.feetFor(u, reach, hang), 0.3));
      if (!roomy.length) return null;
      const piece = this.pickPiece(roomy);
      this.claim = this.feetFor(piece, reach, hang);
      return { ...piece };
    }
    return { ...this.pickPiece(ok) };
  }

  /**
   * The pieces of the food among a tree's leaves it can reach from a drawn limb, standing on the wood in one of the poses `up` or
   * hanging under it in one of `hang`: for reachFor(). A piece's own spot in the leaves may have no wood under it.
   */
  protected reachesFromLimbs(up: Partial<NumericPose>[], hang: Partial<NumericPose>[]) {
    // Not one too steep to stand across.
    const limbs = this.world.habitat.limbs.filter(([x1, y1, x2, y2]) => Math.abs(y2 - y1) < Math.abs(x2 - x1));
    const units = this.world.food.find((f) => f.kind === this.meal?.kind)?.units.filter((u) => !u.gone && this.world.habitat.foliage.some((f) => Math.hypot(f.x - u.x, f.y - u.y) < f.r - 0.1)) ?? [];
    const out: { at: Vec; feet: Vec; reach: Partial<NumericPose>; hang: boolean; side: 1 | -1; limb: Habitat['limbs'][number] }[] = [];
    for (const [poses, down] of [[up, false], [hang, true]] as const)
      for (const reach of poses)
        for (const side of [1, -1] as const) {
          // Where the bill is from the feet, the same for every piece.
          const tip = this.billWith(this.reachPose(reach, down ? (-side as 1 | -1) : side, down), { x: 0, y: 0 }, true);
          for (const at of units) {
            const feet = { x: at.x - tip.x, y: at.y - tip.y };
            const limb = limbs.find(([x1, y1, x2, y2]) => feet.x > Math.min(x1, x2) && feet.x < Math.max(x1, x2) && Math.abs(y1 + ((y2 - y1) * (feet.x - x1)) / (x2 - x1) - feet.y) < 0.35);
            if (limb) out.push({ at: { x: at.x, y: at.y }, feet, reach, hang: down, side, limb });
          }
        }
    return out;
  }

  /** Which of the `spots` on a tree's limbs (reachesFromLimbs) to move on to: any one `within` that many body lengths, else the nearest. Never the one it is at. */
  protected nextOnLimbs<S extends { feet: Vec }>(spots: S[], within = 1.5): S | undefined {
    const far = ({ feet }: S) => Math.hypot(feet.x - this.pos.x, feet.y - this.pos.y);
    const others = spots.filter((o) => far(o) > this.size * 0.3);
    const near = others.filter((o) => far(o) < this.size * within);
    return near.length ? near[Math.floor(Math.random() * near.length)] : others.sort((a, b) => far(a) - far(b))[0];
  }

  /**
   * Pick food from a plant or a twig: a berry, a cone, a caterpillar under a leaf. The bird lands where
   * its bill, in pose `reach`, is on the piece at `at`, swings upside down first if it `hang`s, works at
   * it `bites` times (or does `work` instead), and takes it there. `side`: which way of its feet the piece will be (1
   * right), if not the way it is from here (reachesFromLimbs). `flutter`: see clamber. With `climb`, the plant's twigs,
   * it gets about there with bill and feet (billClimb). Orioles, chickadees, bushtits, grosbeaks, pigeons and crossbills.
   */
  protected *reachFor(at: Vec, reach: Partial<NumericPose>, { hang = false, bites = 1, hold = 0.7, side, flutter = false, climb, work }: { hang?: boolean; bites?: number; hold?: number; side?: 1 | -1; flutter?: boolean; climb?: { twigs: Vec[]; half: number }; work?: () => Script } = {}): Script {
    const f = side ? ((hang ? -side : side) as 1 | -1) : this.reachFacing(at, hang);
    const feet = this.feetFor(at, reach, hang, f);
    const p = this.pose;
    const gap = Math.hypot(feet.x - this.pos.x, feet.y - this.pos.y);
    if (this.airborne || gap > Math.max(4, this.size * (climb ? 2.5 : 1.5))) yield* this.flyTo(feet);
    else if (climb) yield* this.billClimb(feet, climb.twigs, climb.half);
    else if (gap > 0.3) {
      // Within the same plant it clambers across rather than taking off.
      yield* this.clamber(feet, flutter);
    }
    p.facing = f;
    if (climb) {
      // From however the climb left it, the short way round.
      const want = hang ? Math.PI * f : 0;
      p.rotation = want + angleDiff(p.rotation, want);
      yield* this.poseTo({ ...this.restingPose(), rotation: want }, 0.2);
    }
    // A reach that sets the wings (half open for balance, hanging) opens them, whatever landing folded them.
    if (reach.flap !== undefined) p.wings = 'open';
    // Wings and tail go to the reach's setting as it tips over, steadying it on the way round.
    const steady = Object.fromEntries((['flap', 'tailFan'] as const).filter((k) => reach[k] !== undefined).map((k) => [k, reach[k]]));
    if (hang) yield* this.poseTo({ rotation: Math.PI * f, ...steady }, 0.18);
    // A hidden animal shows on its leaf as the bird spots it.
    if (this.meal && FOODS[this.meal.kind].hidden) {
      this.aimAt(at);
      yield* this.wait(0.3);
    }
    const rest = this.restingPose();
    const half = Object.fromEntries(Object.keys(reach).map((k) => [k, ((rest as Record<string, number>)[k] + reach[k as keyof NumericPose]!) / 2]));
    if (work) yield* work();
    else for (let i = 0; i < bites; i++) {
      yield* this.poseTo(reach, 0.12);
      if (i < bites - 1) yield* this.poseTo(half, 0.1);
    }
    this.take(hold, at);
  }

  /** Whether the bill (or feet) are at the food the running behavior is after. */
  protected atFood(): boolean {
    const site = this.meal?.site;
    if (!site) return false;
    const b = this.takesInFeet ? this.pos : this.billTip();
    // The animal it picked out of a peek may have run or swum a little past the edge of the patch: it is still food.
    if (this.lead && Math.hypot(this.lead.x - b.x, this.lead.y - b.y) < 2) return true;
    if (b.x < site.x[0] - 2 || b.x > site.x[1] + 2) return false;
    const pieces = this.world.food.find((f) => f.kind === this.meal!.kind)?.units.filter((u) => !u.gone);
    if (site.units) return !!pieces?.some((u) => Math.hypot(u.x - b.x, u.y - b.y) < 4);
    // A bed along the bottom (eelgrass) is at the bottom, however deep that is there.
    if (site.onBottom) return b.y - this.world.floorY(b.x) <= 1.5;
    return Math.abs(b.y - site.y) <= (site.spread ?? 3);
  }

  /** Swallow a small catch with a short toss of the head: dipped, thrown up and back, the catch sliding in, and level again. */
  protected *tossDown(): Script {
    if (!this.pose.carry) return;
    this.hold(this.pose.carry);
    const rest = this.restingPose();
    yield* this.poseTo({ pitch: rest.pitch, neck: rest.neck, head: rest.head - 0.2, headTurn: 0 }, 0.12);
    yield* this.wait(0.25);
    yield* this.poseTo({ neck: rest.neck + 0.3, head: rest.head + 0.9, beakOpen: 0.5 }, 0.12);
    yield* this.poseTo({ swallow: 1 }, 0.15);
    this.hold(null);
    this.pose.swallow = 0;
    yield* this.poseTo({ beakOpen: 0 }, 0.08);
    yield* this.poseTo({ neck: rest.neck, head: rest.head }, 0.15);
  }

  /** Swallow what it came up with, head back. */
  protected *swallowCatch(): Script {
    if (!this.pose.carry) return;
    this.hold(this.pose.carry);
    yield* this.poseTo({ neck: 1.2, head: 0.5 }, 0.15);
    yield* this.wait(0.5);
    this.hold(null);
  }

  /** Warn the prey: a hunter is coming in. */
  protected startlePrey() {
    if (this.meal) this.world.startle(this.meal.kind, this.me);
  }

  /** The animal this bird is going after is at `at`: it is drawn there until the bird takes it. Returns `at`. */
  protected aimAt<V extends Vec>(at: V, show = true): V {
    if (!this.meal) return at;
    // An animal held in a peek becomes the prey if this is where it is; if the bird goes for another, it hides as
    // that one shows.
    const p = this.world.peek;
    if (p?.held) {
      const s = peekSpot(p, this.world.habitat);
      const near = Math.hypot(at.x - s.x, at.y - s.y) < 1.5;
      if (near) this.lead = { x: at.x, y: at.y };
      if (near || show) this.world.peek = null;
    }
    // Picking where to go (`show` false) draws nothing yet, unless this is the animal it saw: a hidden animal shows
    // when the bill comes down, so it never has to move from where it was guessed to where the bill lands.
    const seen = this.lead && Math.hypot(at.x - this.lead.x, at.y - this.lead.y) < 0.01;
    const animal = show || seen ? { kind: this.meal.kind, x: at.x, y: at.y, by: this.me, depth: this.depth } : null;
    // A flock feeding on the ground together: an animal for each bird, not one that jumps from bird to bird.
    if (this.flock?.current && this.onGround && !this.submergedAt(at)) {
      this.world.release(this.me);
      if (animal) this.world.chased.push(animal);
    } else this.world.prey = animal;
    return at;
  }

  /**
   * Something the bird stirred up shows at `at` before it strikes (a gull's foot-paddling): it becomes the animal the
   * bird goes for, so the strike turns to it and lands there instead of turning away to the patch.
   */
  protected reveal(at: Vec) {
    if (!this.meal) return;
    this.lead = { x: at.x, y: at.y };
    this.aimAt(at);
  }

  /**
   * Somewhere within `range` to move to on foot or on the water: on the food while feeding, else around here. On food
   * it goes at least `min` where there is a spot that far off, so a walker's walk between pecks shows.
   */
  protected foodSpot(range: number, min = 0): Vec {
    const site = this.meal?.site;
    const water = this.world.habitat.water;
    const land = this.walkRange;
    const wet: [number, number] | null = water ? [water.from + 4, 94] : null;
    const over = (r: [number, number]) => !!site && site.x[1] >= r[0] && site.x[0] <= r[1];
    // Afloat it stays on the water unless the food is only ashore (geese coming up to graze).
    let [lo, hi] = this.afloat && wet && (!site || over(wet) || !over(land)) ? wet : land;
    // Food on top of a log is eaten from up on the log.
    if (site?.stand) [lo, hi] = [Math.max(lo, site.stand[0]), Math.min(hi, site.stand[1])];
    const box = this.box;
    if (box && Math.max(lo, box.x[0]) < Math.min(hi, box.x[1])) [lo, hi] = [Math.max(lo, box.x[0]), Math.min(hi, box.x[1])];
    const at = (x: number) => ({ x, y: this.restY(x) });
    if (!site || !over([lo, hi])) return at(clamp(this.pos.x + rand(-range, range), lo, hi));
    // Walking turns the bird to face the way it goes, so it reaches a bill point b by walking toward
    // it and stopping a head-and-bill short: from the right of here if b is far enough right, and so on.
    const off = this.groundReach;
    const gap = off + 0.2;
    const bodyFor = (b: number) => (b > this.pos.x ? b - off : b + off);
    const ok = (b: number) => Math.abs(b - this.pos.x) >= gap && bodyFor(b) >= lo && bodyFor(b) <= hi;
    const pieces = site.units?.filter((u) => Math.abs(u.y - this.restY(u.x)) < 1.5).map((u) => u.x);
    let options: number[];
    if (pieces?.length) {
      // Not back to a piece it took itself, unless it has had every other: the bill would come down on nothing, and the piece beside it go.
      const had = this.world.food.find((f) => f.kind === this.meal!.kind)?.units.filter((u) => u.gone && u.by === this.me).map((u) => u.x) ?? [];
      options = pieces.filter((x) => ok(x) && !had.includes(x));
      if (!options.length) options = pieces.filter(ok);
    } else {
      // Sample the stretch of food; the reachable part of it is at most two intervals.
      options = [];
      for (let i = 0; i <= 24; i++) {
        const b = site.x[0] + ((site.x[1] - site.x[0]) * i) / 24;
        if (ok(b)) options.push(b);
      }
    }
    // A patch too small to walk up to facing it (an ant mound): stand at its edge; peck() turns round to it.
    // The animal it saw, if it can stand beside it.
    const lead = this.takeLead();
    const reachable = (x: number) => x >= site.x[0] - 3 && x <= site.x[1] + 3 && Math.abs(Math.abs(this.beside(x, lo, hi) - x) - off) < 0.01;
    if (!options.length || (lead && !ok(lead.x) && reachable(lead.x))) {
      const mid = lead?.x ?? (site.x[0] + site.x[1]) / 2;
      this.aimAt(lead ?? { x: mid, y: this.aimY(site) }, false);
      const x = this.beside(mid, lo, hi);
      // Standing there already: it turns to the food, as walking up to it would have.
      if (Math.abs(x - this.pos.x) <= 0.05 && Math.abs(mid - x) > 0.3) this.pose.facing = mid > x ? 1 : -1;
      return at(x);
    }
    const own = this.stretch;
    if (own && options.length) {
      const inOwn = (x: number) => Math.abs(x - own.x) <= own.reach && x >= lo && x <= hi;
      const near = options.filter((b) => inOwn(bodyFor(b)));
      // At the end of the patch, or with the nearest seeds eaten, nothing lies ahead on its own stretch either way: rather than
      // walk off it onto a neighbor's, it goes back to a piece it has had, or to where it has the food behind it and peck() turns it round.
      const pastEnd = (x: number) => (x > this.pos.x ? x + off > site.x[1] : x - off < site.x[0]);
      const back = near.length ? [] : (pieces ?? []).flatMap((b) => [...(ok(b) ? [bodyFor(b)] : []), ...[b - off, b + off].filter((x) => Math.abs(x - this.pos.x) > 0.3 && pastEnd(x))]).filter(inOwn);
      if (back.length) return at(back[Math.floor(Math.random() * back.length)]);
      const away = (b: number) => Math.abs(bodyFor(b) - own.x);
      const least = Math.min(...options.map(away));
      options = near.length ? near : options.filter((b) => away(b) <= least);
    }
    const near = options.filter((b) => Math.abs(b - this.pos.x) <= range + off);
    const far = min ? near.filter((b) => Math.abs(b - this.pos.x) >= min + off) : near;
    const pool = far.length ? far : near.length ? near : options;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    // Not nudged past what it can reach: an animal it settled on there would be lost when it next looks for it.
    const nudged = pieces?.length ? pick : pick + rand(-0.2, 0.2);
    const b = lead && ok(lead.x) ? lead.x : ok(nudged) ? nudged : pick;
    this.aimAt(lead && b === lead.x ? lead : { x: b, y: this.aimY(site) }, false);
    const x = clamp(bodyFor(b), lo, hi);
    // The jitter can leave the spot a step's width from here, too little for walking to turn the bird to it.
    if (Math.abs(x - this.pos.x) <= 0.05) this.pose.facing = b > x ? 1 : -1;
    return at(x);
  }

  /** Beside the nearest piece of its food nobody has taken, if it comes in pieces; with `clear`, one with room beside it in its row, if there is one. */
  protected seedLeft(clear = false): Vec | undefined {
    const far = (u: Vec) => Math.abs(u.x - this.pos.x);
    const seeds = this.world.food.find((f) => f.kind === this.meal?.kind)?.units.filter((u) => !u.gone && this.inBox(u)).sort((a, b) => far(a) - far(b)) ?? [];
    const spots = seeds.map((u) => ({ x: this.beside(u.x, ...this.walkRange), y: 0 }));
    return (clear && spots.find((p) => this.clearOf(p, MIN_GAP + 0.05, this.depthTo))) || spots[0];
  }

  /** Its next stop: in a flock, the first of a dozen with nobody there or on the way there; with none, the nearest free place to the last of them, beside the food if need be. */
  protected clearStop(): Vec {
    let spot = this.nextStop();
    const free = (q: Vec) => this.clearOf(q, MIN_GAP + 0.05, this.depthAt(q.x));
    for (let k = 0; k < 12 && !free(spot); k++) spot = this.nextStop();
    if (!free(spot)) {
      const beside = Array.from({ length: 16 }, (_, i) => ((i + 1) / 8) * this.size).flatMap((d) => [spot.x - d, spot.x + d]).map((x) => this.inBoxX(this.world.clampLand(x)));
      spot = beside.map((x) => ({ x, y: this.restY(x) })).find(free) ?? spot;
    }
    return (this.claim = spot);
  }

  /** Where it feeds next. */
  protected nextStop(): Vec {
    return this.foodSpot(4);
  }

  /** How deep to look for food in water from the surface: no deeper than the bill reaches. Elsewhere, the food's height. */
  private aimY(site: FoodSite): number {
    if (!this.afloat || site.y >= 0 || site.units) return site.y;
    const rest = this.restingPose();
    return Math.max(site.y, this.billWith({ pitch: rest.pitch - 0.9, neck: -1.4, head: -1.5, crouch: 0.45 }).y);
  }

  /** The point a strike aims at: on the food, else `fallback`. */
  /**
   * One of `pieces` at random, and in a flock one no flockmate is going for while there is one, so two are not
   * drawn at the same berry or leaf. Remembered as this bird's aim for the rest of the behavior.
   */
  private pickPiece<V extends Vec>(pieces: V[]): V {
    const taken = (u: Vec) => !!this.flock?.birds.some((b) => b !== this.me && b.aim && Math.hypot(b.aim.x - u.x, b.aim.y - u.y) < 0.5);
    const open = pieces.filter((u) => !taken(u));
    const pool = open.length ? open : pieces;
    const piece = pool[Math.floor(Math.random() * pool.length)];
    this.aim = piece;
    return piece;
  }

  /**
   * An x in the range for the next catch, at least `min` away from a bird already flying through it: ahead while there
   * is room ahead, more than `room`, not behind it. Turning back after every catch, it would flick left and right.
   */
  protected aheadIn([lo, hi]: [number, number], min = 2, room = 0): number {
    // In a flock, a bird in the air keeps to the part of it a turn inside the room, while there is any: at the edge
    // it has no room to swing round past a catch, and it flicks back and forth between bugs a wingspan apart.
    const box = this.box;
    if (box && this.airborne) {
      const inner: [number, number] = [Math.max(lo, box.x[0] + this.turnRadius), Math.min(hi, box.x[1] - this.turnRadius)];
      if (inner[1] > inner[0]) [lo, hi] = inner;
    }
    const right: [number, number] = [Math.max(lo, this.pos.x + min), hi];
    const left: [number, number] = [lo, Math.min(hi, this.pos.x - min)];
    const ways = !this.airborne ? [] : this.pose.facing > 0 ? [right, left] : [left, right];
    return rand(...(ways.find(([a, b]) => b > a + room) ?? [lo, hi]));
  }

  /** Of these insects the one on whose way, over the next second or so, the fewest flying flockmates are, each on its way to its own. */
  private clearest(spots: Vec[]): Vec {
    const mates = this.flock!.birds.filter((b) => b !== this.me && b.airborne);
    const near = (p: Vec, q: Vec) => Math.abs(p.x - q.x) < 2.5 && Math.abs(p.y - q.y) < 1.3;
    const at = (b: { pos: Vec; pose: { facing: number } }, to: Vec, s: number) => {
      // To one behind it, a body length on before it is round.
      const on = b.pose.facing, back = (to.x - b.pos.x) * on < 0 ? this.size : 0, far = s * this.cruise;
      const k = Math.min(1, far / Math.max(1, Math.abs(to.x - b.pos.x)));
      return { x: b.pos.x + on * (back && far > back ? 2 * back - far : far), y: b.pos.y + (to.y - b.pos.y) * k };
    };
    const crowd = (q: Vec) => [0.2, 0.4, 0.6, 0.8, 1, 1.2].reduce((n, s) => n + mates.filter((m) => near(at(this.me, q, s), at(m, m.aim ?? m.pos, s))).length, 0);
    return spots.map((q) => ({ q, n: crowd(q) })).reduce((a, b) => (b.n < a.n ? b : a)).q;
  }

  /**
   * Where the next catch is. One it picks itself is at least `away` to either side of the bird, or at the far end of food that does not reach so far;
   * and at least `min` ahead of it on the wing (see aheadIn), or, with less than a third of the food there, anywhere.
   * With `apart`, in a flock on the wing, out of the way of the others (see clearest).
   */
  protected preySpot(fallback: Vec, away = 0, min?: number, apart = false): Vec {
    const site = this.meal?.site;
    if (!site) return fallback;
    const lead = this.takeLead();
    if (lead) return this.aimAt(lead);
    const piece = site.units?.length ? this.pickPiece(site.units) : null;
    if (piece) return { ...piece };
    const spots = Array.from({ length: apart && this.flock ? 16 : 1 }, () => this.looseSpot(site, away, min));
    return this.aimAt(spots.length > 1 ? this.clearest(spots) : spots[0]);
  }

  /** Anywhere through a loose swarm or flock's depth, but not into the ground under it; a fish stays in the water. For `away` and `min` see preySpot. */
  private looseSpot(site: FoodSite, away: number, min?: number): Vec {
    let x = this.aheadIn(site.x, min, min && (site.x[1] - site.x[0]) / 3);
    if (away) {
      const [lo, hi] = site.x, me = this.pos.x;
      const sides = [[lo, Math.min(hi, me - away)], [Math.max(lo, me + away), hi]].filter(([a, b]) => b > a);
      const side = sides[Math.floor(Math.random() * sides.length)];
      x = side ? rand(side[0], side[1]) : me - lo > hi - me ? lo : hi;
    }
    const y = site.y + (site.spread ? rand(-1, 1) * site.spread : 0);
    return { x, y: site.y > 0 ? Math.max(1, y) : site.y < 0 ? clamp(y, this.world.floorY(x) + 0.6, -0.4) : y };
  }
}
