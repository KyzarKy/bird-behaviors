import { foodsIn, FOODS, type FoodKind } from './food';
import { behaviorsOf, type BirdClass } from './reflect';
import { PLACES, type BehaviorTable, type DiveProfile, type Ecology, type FlightProfile, type Look, type Script, type Taxon, type Variant, type Variants } from './traits';
import { FRAME } from './Flock';
import { recorder } from './record';
import { DEEP, STAGE, type World } from './World';
import { LANE, MIN_GAP, ROW_PACE, TAU, WAG_SECONDS, REAR_BOBS, offStage, clamp, rand, CARRIES_ON } from './bird/measures';
import { FlockingBird } from './bird/flocking';

export { TAU, MIN_GAP, LANE, drawnFlapRate, clamp, ease, edgeOn, endOn, rand, drawLength, wingReach, FROM_LIMB, ON_WOOD } from './bird/measures';
export type { Pose, NumericPose, FlyOpts } from './bird/measures';

/**
 * Class Aves. Everything every bird can do lives here, written once and
 * driven by the trait tables, so a hummingbird and an eagle run the same
 * flyTo() and come out looking nothing alike.
 *
 * Public generator methods are behaviors a user can trigger. Protected
 * generator methods are the building blocks subclasses compose them from.
 */
export abstract class Bird extends FlockingBird {
  static taxon: Taxon = {
    rank: 'class',
    name: 'Aves',
    common: 'Bird',
    note: 'Feathered, beaked, egg-laying. Flight, perching, preening and calling are defined once here; every order below only says how it differs.',
  };

  static flight: Partial<FlightProfile> = {
    cruiseSpeed: 10,
    power: 0.5,
    agility: 0.5,
    braking: 0.4,
    hover: 0,
    glide: 0.4,
    flapRate: 6,
    flapDuty: 1,
    cyclePeriod: 1,
    restPose: 'spread',
    endurance: Infinity,
    ceiling: 60,
  };

  static diving: Partial<DiveProfile> = {
    depth: DEEP,
    stroke: 'feet',
    flapHz: 2,
    fold: 0,
    quickUnder: 1,
    bottomRun: 0,
    surfaceReach: 1.5,
    buoyant: false,
    eatsBelow: 0,
    pries: 0,
    strains: 0,
    kicksTogether: false,
  };

  static ecology: Partial<Ecology> = {
    habitat: 'yard',
    perches: ['branch'],
    gait: 'hop',
    groundSpeed: 5,
    headBob: false,
    swims: false,
    flockSize: 1,
    flockSpacing: 1.5,
    posture: 0.15,
    call: 'chip',
  };

  static look: Partial<Look> = {
    length: 0.2,
    build: 0.5,
    neckLength: 0.08,
    legLength: 0.14,
    tailLength: 0.5,
    wingSpan: 1.5,
    headSize: 1,
    beakLength: 0.5,
    beakShape: 'cone',
    tailShape: 'square',
    tailCock: 0,
    crest: 'none',
    legsTrail: false,
    feetTrail: 0,
    draft: 0,
    body: '#8a7a66',
    belly: '#d9d0c2',
    head: '#8a7a66',
    wing: '#6e6152',
    tail: '#5d5245',
    beak: '#333333',
    legs: '#4a4038',
    eye: '#111111',
  };
  static variants?: Variants;

  static behaviors: BehaviorTable<Bird> = {
    flyTogether: {
      label: 'Fly off together',
      cue: 'One bird lifts off and the rest follow within a second or two, keeping together in the air and landing again as a group.',
      flock: true,
      weight: 2,
    },
    fly: {
      label: 'Fly to a new spot',
      cue: 'Watch the wingbeat rhythm and the line it draws through the air: steady rowing, flap-and-bound, flap-and-glide, or soaring. Flight style alone often names the family.',
      weight: 2,
    },
    forage: {
      eats: { yard: 'grassBugs', beach: 'wrack' },
      label: 'Forage',
      cue: 'How a bird feeds is usually its most reliable behavioral field mark.',
      feeding: true,
      weight: 6,
    },
    preen: {
      label: 'Preen and stretch',
      cue: 'Nibbling the breast feathers, a one-wing stretch, then the feathers fluff up a little, shake and settle. A relaxed bird; a good moment to study plumage.',
      weight: 2,
    },
    call: {
      label: 'Call',
      cue: 'Calls are short and given year-round by both sexes, unlike song.',
      weight: 3,
    },
  };

  /** Left to itself, the bird picks its own next behavior after each pause. */
  auto = false;
  private last: string | null = null;

  /** The tail wag (see wagTail): seconds into the present pump (below 0, the pause before it) and pumps left till the next pause. */
  private wag = { t: 0, left: 3 };

  /**
   * `stock` false is a bird that only plays a part in another's behavior, such as the tern a jaeger robs: it leaves the scene's food alone.
   * `variant` picks a plumage from the species' `variants`; one it does not have falls back to the adult.
   */
  constructor(world: World, stock = true, variant: Variant = 'adult') {
    super(world, variant);
    this.spawn();
    if (stock) world.stock(this.diet());
  }

  /** Every food this bird can go after in its scene. */
  diet(): FoodKind[] {
    return behaviorsOf(this.constructor as BirdClass)
      .filter((b) => !this.missing(b.key))
      .flatMap((b) => foodsIn(b.spec, this.world.habitat.id));
  }

  /** Start a behavior by method name, replacing whatever was running. */
  override perform(key: string) {
    const method = (this as unknown as Record<string, unknown>)[key];
    if (typeof method !== 'function') throw new Error(`${this.constructor.name} has no behavior "${key}"`);
    const p = this.pose;
    // Whatever the last behavior was in the middle of is over: a new pose field is reset here without being listed.
    for (const [key, rest] of Object.entries(this.restingPose()) as [keyof ReturnType<Bird['restingPose']>, number][]) if (!CARRIES_ON.has(key)) p[key] = rest;
    this.stroke = {};
    this.landHop();
    // Up off its feet in the shallows (see wadeTo).
    if (this.ecology.swims && !this.floats) this.pos.y = Math.max(0, this.pos.y);
    // Cut off while it sat on the water, one that doesn't swim takes wing.
    else if (this.afloat && !this.ecology.swims) this.airborne = true;
    this.floats = this.ecology.swims;
    this.digSpot = this.feedPlace = null;
    this.bobbing.size = 1;
    this.hold(null);
    this.world.feeders.delete(this);
    this.world.restore(this);
    this.dismiss();
    this.rim = null;
    this.met = 0;
    this.current = this.last = key;
    this.aim = null;
    this.walkingTo = null;
    this.depthTo = this.ownRow;
    this.stretch = null;
    this.hiding = false;
    const spec = behaviorsOf(this.constructor as BirdClass).find((b) => b.key === key)?.spec;
    this.foods = spec ? foodsIn(spec, this.world.habitat.id) : [];
    this.roaming = !!spec?.roams;
    // Feeding ends any peek, and none start until it is over. An animal of a kind the bird eats that
    // was showing holds still where it is, and the bird starts on that food: if it goes for it, it is the prey (see aimAt).
    // Not one outside its flock's room, where it can't go.
    const peek = this.world.peek;
    this.meal = (peek && this.foods.includes(peek.kind) && this.canReach(peek.kind) && this.mealOf(peek.kind)) || this.mealOf(this.nearestFood(this.foods));
    this.lead = null;
    if (this.meal) this.world.feeders.add(this);
    if (peek && this.meal) {
      if (peek.kind === this.meal.kind) peek.held = true;
      else this.world.peek = null;
    }
    const script = (method as () => Script).call(this);
    this.script = spec?.at ? this.startAt(spec.at, script) : script;
  }

  /** What this scene lacks for a behavior (open water, open grass, rocks, bark to climb, a place), or null if it can be done here. */
  missing(key: string): string | null {
    const { needs, at, male } = behaviorsOf(this.constructor as BirdClass).find((b) => b.key === key)?.spec ?? {};
    if (male && this.variant === 'female') return 'a male';
    if (at && !this.world.place(at)) return PLACES[at];
    if (needs === 'water' && !this.world.habitat.water) return 'open water';
    if (needs === 'rocks' && !this.world.habitat.perches.some((p) => p.kind === 'rock')) return 'rocks';
    if (needs === 'grass' && this.world.habitat.ground !== 'grass') return 'open grass';
    if (needs === 'shrub' && !this.world.habitat.perches.some((p) => p.kind === 'shrub')) return 'a berry bush';
    if (needs === 'bark' && !this.world.habitat.trunks.some((t) => t.climb)) return 'a trunk with bark to climb';
    return null;
  }

  /** What auto mode can pick from in this scene, with each behavior's relative odds. Flock behaviors are the flock's to pick (see Flock). */
  autoOptions(): { key: string; weight: number }[] {
    return behaviorsOf(this.constructor as BirdClass)
      .filter((b) => (!b.spec.flock || (b.spec.flock === 'either' && !this.flock?.on)) && !this.missing(b.key))
      .map((b) => ({ key: b.key, weight: b.spec.weight ?? 1 }));
  }

  /** Whether `key` goes after a small animal that keeps out of sight, which the scene draws one of at a time. */
  private huntsHidden(key: string): boolean {
    const spec = behaviorsOf(this.constructor as BirdClass).find((b) => b.key === key)?.spec;
    return !!spec && foodsIn(spec, this.world.habitat.id).some((k) => FOODS[k].hidden);
  }

  /**
   * A behavior drawn by weight from everything this class can do, never the same one twice running. In a flock
   * a bird waits its turn to hunt a hidden animal, and leaves out what goes to food or a place not in the room it keeps to (see box).
   */
  choose(): string {
    const mates = this.flock?.birds.filter((b) => b !== this) ?? [];
    const hunting = mates.some((b) => b.current !== null && b.huntsHidden(b.current));
    const options = this.autoOptions().filter((b) => b.key !== this.last && !(this.flock && ((hunting && this.huntsHidden(b.key)) || this.outOfBox(b.key))));
    let roll = Math.random() * options.reduce((sum, b) => sum + b.weight, 0);
    return options.find((b) => (roll -= b.weight) < 0)!.key;
  }

  override update(dt: number) {
    recorder.saw(this);
    if (this.speechTimer > 0 && (this.speechTimer -= dt) <= 0) this.pose.speech = null;
    if (!this.script) {
      this.current = null;
      this.script = this.idle();
      this.pause = rand(1.5, 4);
    } else if (this.auto && !this.flock?.on && this.current === null && (this.pause -= dt) <= 0) {
      this.perform(this.choose());
    }
    if (this.holdTimer > 0 && (this.holdTimer -= dt) <= 0) this.hold(null);
    this.others?.(dt);
    // Mid-roll the drawn facing lags (see rollOver): the script sees, and sets, the facing it asked for.
    if (this.turn) this.pose.facing = this.turn.to;
    const drawn = this.pos.y + this.frame.cy;
    if (this.ecology.rearBob) this.unbob();
    const done = this.script.next(dt).done;
    this.rollOver(dt);
    this.swingLegs(dt, drawn);
    if (this.clearOfCrown) this.behind = this.hiding;
    // In the air a flock has its own shape: a bird is out of its row as it climbs, and back in it as it comes down.
    // On a twig, a rail or a log it is where that is, in no row; the top of a rock has room for rows.
    const high = this.pos.y - this.restY(this.pos.x);
    const perched = this.rowsDeep > 1 && !this.airborne && !this.hopping && high > 0.05 && Math.abs(this.pos.y - this.world.rockTop(this.pos.x)) > 0.3;
    const low = perched ? 0 : this.airborne && this.rowsDeep > 1 ? 1 - clamp(high / (1.2 * this.size), 0, 1) : 1;
    const drift = (perched ? 3 * this.size : this.airborne ? (this.rowsDeep > 1 ? 14 : 4) : this.pose.stride ? ROW_PACE : 0) * dt;
    this.depth += clamp(this.depthTo * low - this.depth, -drift, drift);
    // The lanes out on the water (depth below 0) end at the shore: a bird coming in has none left when it gets there.
    const water = this.world.habitat.water;
    this.depth = Math.min(this.depth, this.nearestAt(this.pos.x));
    if (this.depth < 0 && water && !this.airborne) {
      const most = -0.6 * Math.max(0, this.pos.x - water.from);
      if (this.depth < most) this.depth = this.depthTo = most;
    }
    if (this.ecology.tailWag) this.wagTail(dt, this.ecology.tailWag);
    if (this.ecology.rearBob) this.bobRear(dt, this.ecology.rearBob);
    if (done) {
      this.world.feeders.delete(this);
      if (this.current) {
        this.hold(null);
        this.world.restore(this);
        this.dismiss();
      }
      this.meal = this.lead = this.aim = null;
      this.foods = [];
      this.roaming = false;
      this.script = null;
    }
  }

  /**
   * A species with `ecology.tailWag` pumps its tail down and then up again and again whenever it is on the ground,
   * standing or walking, with only a short, uneven pause now and then. Off the ground the tail goes back to rest.
   */
  private wagTail(dt: number, reach: number): void {
    const p = this.pose;
    const rest = this.look.tailCock;
    if (!this.onGround) {
      p.tailAngle += clamp(rest - p.tailAngle, -4 * dt, 4 * dt);
      this.wag.t = 0;
      return;
    }
    const w = this.wag;
    w.t += dt;
    if (w.t >= WAG_SECONDS) {
      w.t = 0;
      if (--w.left <= 0) [w.t, w.left] = [-rand(0.1, 0.35), Math.ceil(rand(2, 6))];
    }
    p.tailAngle = rest - reach * Math.sin((Math.max(0, w.t) / WAG_SECONDS) * TAU);
  }

  /**
   * A species with `ecology.rearBob` pumps the rear half of its body and its tail up and down without a stop, standing,
   * walking or feeding. It goes on top of whatever pose the script holds: the body tips and the legs give just enough to
   * keep the base of the neck at its height, so the head and the bill stay where the script put them.
   */
  private bobRear(dt: number, reach: number): void {
    const b = this.bobbing;
    const p = this.pose;
    if (this.airborne || this.afloat || this.submerged || this.clinging) return void (b.ease = 0);
    b.t += dt;
    b.ease += clamp(b.size - b.ease, -dt / 0.2, dt / 0.2);
    const head = this.headPoint().y;
    b.pitch = reach * b.ease * Math.sin(b.t * REAR_BOBS * TAU);
    b.tailAngle = -1.2 * b.pitch;
    p.pitch += b.pitch;
    p.tailAngle += b.tailAngle;
    b.crouch = (this.headPoint().y - head) / this.frame.legFull;
    p.crouch += b.crouch;
  }

  /** Takes last frame's rear bob back out of the pose, so the script goes on from the pose it set. */
  private unbob(): void {
    const b = this.bobbing;
    for (const k of ['pitch', 'crouch', 'tailAngle'] as const) (this.pose[k] -= b[k]), (b[k] = 0);
  }

  override *fly(): Script {
    // A flock up in the trees (see box) has no ground in its room: with no perch free there, the bird stays put.
    const high = !!this.box && this.box.y[0] > 0.05;
    let dest = this.findPerch(undefined, 'far') ?? (high ? null : this.groundSpot(this.mid + this.inward * 35, 8));
    // A flock out on the water has no ground in its room either: a place on the water, clear of the others (they all came down on one spot).
    // The same for one that swims when its room is mostly water: they would crowd the strip of shore in it. Not one that has found a perch.
    if (dest && this.flock?.on && (!this.inBox(dest) || (this.ecology.swims && dest.y <= 0.05 && this.mid > (this.world.habitat.water?.from ?? Infinity)))) {
      // In either lane, for a flock that keeps in two.
      let lane: number | undefined;
      for (let k = 0; k < 30 && (dest = this.waterSpot() ?? dest) && !this.clearOf(dest, 0.4 - k * 0.005, (lane = this.twoLanes ? -2 * LANE * this.size * (k % 2) : undefined)); k++);
      this.depthTo = lane ?? this.ownRow;
      this.claim = dest;
    }
    // In rows, to a clear place in its own.
    for (let k = 0; this.rowsDeep > 1 && dest && k < 20 && !this.clearOf(dest, MIN_GAP + 0.05, this.depthAt(dest.x)); k++) dest = this.groundSpot(this.mid + this.inward * 35, 12);
    if (!dest) return yield* this.lookAround(rand(2, 4));
    if (this.rowsDeep > 1) this.claim = dest;
    if (!(yield* this.flyOver(dest)) && dest.y <= 0.05) yield* this.moveOnGround(dest.x);
    this.headIn();
    yield* this.relax();
  }

  /** The whole flock feeds at once, a perch or spot each, with a contact call as it starts. Listed by flocking families. */
  *feedTogether(): Script {
    const seed = this.seedPatch;
    if (this.flock && this.meal && seed) {
      if (this.flock.birds[0] === this) this.flock.moveTo((seed.x[0] + seed.x[1]) / 2);
      yield* this.spreadOver(this.meal.kind, this.flock.birds);
      this.say(this.ecology.call, 1.2);
      return yield* this.feedInFlock();
    }
    yield* this.wait(this.stagger * 1.5);
    this.say(this.ecology.call, 1.2);
    // One left outside the flock's room joins the others first, even if it then finds nothing to eat there.
    if (!this.inBox(this.pos)) {
      const x = this.inBoxX(this.pos.x);
      yield* this.travelTo({ x, y: this.restY(x) });
    }
    yield* this.feedInFlock();
  }

  /**
   * A raft: the flock swims into a tight cluster on the water and rests, hunched. With `splash`, each bird beats
   * the water as it bunches up. Listed by swimming birds. `opts` loosen it: `spacing` and `mates` (body lengths
   * between birds, and between the two of a pair; see rowSpot), `inshore` (units out from the waterline it rests
   * within), `doze` (rests in bouts of dozing, head sunk and bill drooping, between short looks round) and `neckIn` (how far
   * the neck stays out at rest, for a long-necked bird that draws it in: Pose.neckExt). `loose`: unevenly spaced, facing either way.
   */
  *raftTogether(splash = false, opts: { spacing?: number; mates?: number; inshore?: number; doze?: boolean; neckIn?: number; splashes?: number; loose?: boolean; then?: () => Script } = {}): Script {
    const water = this.world.habitat.water;
    if (!water || !this.ecology.swims) return yield* this.relax();
    // Its place in the row, taken before anyone moves: every bird sorts the same positions, so no two take one spot.
    // Within the flock's box too, where it can swim to.
    const box = this.box?.x ?? [0, 100];
    const lo = Math.max(water.from + 5, box[0]);
    const hi = Math.min(opts.inshore ? water.from + opts.inshore : 95, box[1]);
    const spot = this.rowSpot(lo, Math.max(lo, hi), opts.spacing ?? 0.6, opts.mates, undefined, opts.loose ? 1 : 0).x;
    yield* this.toWater();
    // Exactly there: rowSpot keeps it clear of the others, and a step aside would land on a neighbour's spot.
    yield* this.moveOnGround(spot, 1, true);
    if (opts.loose && Math.random() < 0.5) this.pose.facing = this.pose.facing === 1 ? -1 : 1;
    for (let k = 0; splash && k < (opts.splashes ?? 3); k++) {
      this.world.burst('splash', this.pos.x, 0, 4, this.pose.facing);
      yield* this.wait(rand(0.2, 0.5));
    }
    // What the packed raft does next, in place of sitting out the rest.
    if (opts.then) {
      yield* opts.then();
      return yield* this.relax();
    }
    const rest = this.restingPose();
    const neckExt = opts.neckIn ?? rest.neckExt;
    if (!opts.doze) {
      yield* this.poseTo({ crouch: 0.3, neck: rest.neck - 0.25, neckExt, head: 0.1 }, 0.5);
      yield* this.wait(rand(8, 12));
      return yield* this.relax();
    }
    // Each bird on its own clock: long dozes, a short look round between them.
    const end = this.world.time + rand(9, 13);
    yield* this.poseTo({ neckExt }, 0.4);
    yield* this.wait(rand(0, 3));
    while (this.world.time < end) {
      yield* this.poseTo({ crouch: 0.4, neck: rest.neck - 0.55, neckExt, head: -0.35 }, 0.6);
      yield* this.wait(Math.min(rand(3, 5), Math.max(0, end - this.world.time)));
      if (this.world.time >= end) break;
      yield* this.poseTo({ crouch: 0.2, neck: rest.neck, neckExt: (neckExt + rest.neckExt) / 2, head: 0.15 }, 0.3);
      yield* this.wait(rand(0.6, 1.2));
    }
    yield* this.relax();
  }

  /**
   * High-tide roost: the flock packs into a tight row on the upper beach. Listed
   * by the shorebirds. Some birds sleep and the rest preen. With `sleep` it is a sleeping flock (see sleepInFlock); with `then` all face the same way, and that is what each does there. `opts`: `spacing` and `mates` (body lengths between birds and between the two of a pair, see
   * rowSpot), `onRocks` (the row is centred on the rocks, and the birds over them
   * stand on top), `twoRows` (sleepers on the ground stand every other one half a body length nearer the viewer), `around` (x of the middle of the row, elsewhere than where the flock is) and `spread` (at the end they spread out over the shore, away from each other, to feed again).
   */
  *roostTogether(opts: { spacing?: number; sleep?: boolean; mates?: number; onRocks?: boolean; twoRows?: boolean; around?: number; spread?: boolean; then?: () => Script } = {}): Script {
    const { land, water, props } = this.world.habitat;
    const rocks = opts.onRocks ? props.filter((o) => o.kind === 'rock') : [];
    const around = rocks.length ? (Math.min(...rocks.map((o) => o.x - o.w / 2)) + Math.max(...rocks.map((o) => o.x + o.w / 2))) / 2 : opts.around;
    // The flock's room takes in the rocks and runs up to the water's edge, the rocks at that end and open shore behind
    // them, so birds that don't fit on the rocks stand on the sand beside them instead of on one another.
    if (around !== undefined) this.flock?.moveTo(water ? Math.min(around, water.from - FRAME.width / 2) : around);
    // Sleepers lie out in the open: on the lawn, not in the brush at the end of it.
    const open = opts.sleep ? this.clearOfBrush([0, Infinity], 0.6, -Infinity)[1] : Infinity;
    if (open < Infinity) this.flock?.moveTo((land[0] + 3 + open) / 2);
    // Shoulder to shoulder, closer still if that is what it takes to fit (`spacing`, body lengths, loosens it). A
    // loafing flock takes its places before anyone moves, inside the flock's box, and goes to them exactly (as a raft
    // does), so the birds keep their space.
    // In the flock's room: a row past it would be walked back in by inBoxX onto a neighbour's spot.
    const box = this.box?.x ?? [0, 100];
    const lo = Math.max(land[0] + 3, box[0]);
    const spot = this.rowSpot(lo, Math.max(lo, Math.min((water ? water.from : land[1]) - 3, box[1], open)), opts.spacing ?? 0.6, opts.mates, around);
    const y = rocks.length ? this.world.rockTop(spot.x) : 0;
    const front = opts.twoRows && y === 0 ? 0.5 * this.size * (this.placeIn() % 2) : null;
    yield* this.wait(this.stagger * 2);
    // Sleepers on their feet stand nearer the viewer than those lying down, so their legs show.
    if (opts.sleep) this.depthTo = front ?? (this.sleepRole === 'lie' ? 0 : this.size * 0.25);
    yield* this.travelTo({ x: spot.x, y });
    if (this.onGround && y === 0) yield* this.moveOnGround(spot.x, 1, true);
    if (opts.sleep) {
      // The rest of the way toward the viewer (see depth), in small steps.
      yield* this.stepToDepth();
      return yield* this.sleepInFlock();
    }
    // Into the wind: the same way for everyone.
    this.pose.facing = water && water.from > spot.center ? 1 : -1;
    if (opts.then) {
      yield* opts.then();
      return yield* this.relax();
    }
    const rest = this.restingPose();
    // Loafing: some birds sit down and sleep, the rest stand and preen now and then.
    const end = this.world.time + rand(9, 13);
    if (Math.random() < 0.5) {
      yield* this.poseTo({ crouch: 1, neck: rest.neck - 0.6, head: -0.3 }, 0.6);
      yield* this.waitUntil(end);
    } else {
      yield* this.wait(rand(0, 2));
      while (this.world.time < end - 1.5) {
        yield* this.nibble();
        yield* this.poseTo({ neck: rest.neck, head: 0, pitch: rest.pitch }, 0.25);
        yield* this.wait(Math.min(rand(1, 2.5), Math.max(0, end - this.world.time)));
      }
    }
    yield* this.relax();
    if (!opts.spread) return;
    // Out over the shore, down off the rocks: the row stretched over all the room there is, keeping its order.
    yield* this.wait(rand(0, 1.5));
    const [a, b] = [Math.max(land[0] + 1, box[0] + 1), Math.min(water ? water.from - 1 : land[1], box[1] - 1)];
    const k = spot.half > 0 ? (spot.x - spot.center) / spot.half : 0;
    // Exactly there, with no jitter: the stretched row keeps the roost's spacing, so no two end up as one.
    // Never narrower than the roost was: a shore with less room than that keeps the roost's row.
    const x = (a + b) / 2 + k * Math.max((b - a) / 2, spot.half);
    yield* this.travelTo({ x, y: 0 });
    if (this.onGround) yield* this.moveOnGround(x, 1, true);
    yield* this.relax();
  }

  /** The whole flock moves off: each bird takes off a moment after the one before and lands near the others. */
  *flyTogether(): Script {
    const f = this.flock;
    if (!f) return yield* this.fly();
    if (this.fliesAsOne && !f.away) return yield* this.crossAsOne(f);
    yield* this.wait(this.stagger);
    if (f.away) {
      // Off past the edge of the scene the way the flock is going, out of sight until the whole flock is (or a
      // while has gone by), then back in a moment apart as they left, so they come back together.
      // In groups (see awayGroups), each bird keeps a pace of its own, so the stream straggles.
      const groups = Math.min(this.awayGroups, f.birds.length);
      const pace = groups > 1 ? rand(0.85, 1.15) : 1;
      // One still off stage from a run cut short (even just past the edge) is back in at once; the rest go and come back.
      if (this.pos.x >= 0 && this.pos.x <= STAGE.width) {
        yield* this.flyTo({ x: f.heading > 0 ? STAGE.width + 15 : -15, y: Math.min(14, this.flight.ceiling) }, { land: false, speed: pace });
        yield* this.untilAllOff(f);
        // Its group, in the order the birds stand in the flock, so each group is birds from all along it; every other
        // group comes back in from the far edge, out of sight, and each a few seconds after the one before.
        const g = groups > 1 ? [...f.birds].sort((p, q) => f.delay(p) - f.delay(q)).indexOf(this) % groups : 0;
        if (g % 2) this.pos.x = f.heading > 0 ? -15 : STAGE.width + 15;
        yield* this.wait(5 + f.delay(this) + g * 3);
        // Back: the flock keeps to its room again (a bird still out of sight flies in from past the edge). Coming
        // to a roost in groups, not till the last is in sight.
        if (!this.awayRoost) f.away = false;
      }
      this.airTime = 0;
      if (this.awayRoost) {
        // Into the trees of the roost, a seat each (or beside another on a perch), at its own pace.
        f.depart();
        const seat = f.seat(this, this.awayRoost, 4, this.size * 0.9) ?? this.findPerch(this.awayRoost, 'near');
        if (!seat || !(yield* this.flyTo(seat, { speed: pace }))) yield* this.flyTo({ x: this.world.clampLand(this.mid), y: 0 });
        if (!f.birds.some(offStage)) f.away = false;
        return yield* this.relax();
      }
    }
    // With no spot of its own in the flock's plan, it goes where it would fly to alone: a swift stays in the air.
    f.depart();
    const dest = f.destination(this);
    if (!dest) return yield* this.fly();
    if (!(yield* this.flyOver(dest)) && dest.y <= 0.05) yield* this.moveOnGround(dest.x);
    yield* this.relax();
  }

  override *forage(): Script {
    yield* this.toGround();
    for (let i = 0; i < 3; i++) {
      yield* this.moveOnGround(this.foodSpot(6).x);
      yield* this.peck(Math.ceil(rand(1, 3)));
    }
    yield* this.relax();
  }

  *preen(): Script {
    yield* this.settle();
    yield* this.nibble();
    yield* this.relax(0.25);
    // One-wing stretch.
    this.pose.wings = 'open';
    yield* this.poseTo({ flap: -0.8, tailFan: 1 }, 0.4);
    yield* this.wait(0.5);
    yield* this.poseTo({ flap: 0, tailFan: 0 }, 0.3);
    this.pose.wings = 'folded';
    yield* this.rouse();
    yield* this.relax();
  }

  override *call(): Script {
    yield* this.settle();
    this.say(this.ecology.call, 2.4);
    for (let i = 0; i < 4; i++) {
      yield* this.poseTo({ beakOpen: 1, head: 0.2 }, 0.08);
      yield* this.poseTo({ beakOpen: 0 }, 0.14);
    }
    yield* this.relax();
  }

  /** Whether its flock, flying off together, always comes down on open ground, from a perch too (see Flock.planMove). */
  readonly landsOnGround: boolean = false;

  /** A swimmer that also comes ashore, so its flock may move between the water and the land. */
  get crossesShore(): boolean {
    return false;
  }

  /** Where a new bird appears. Runs at the end of the constructor. */
  protected spawn() {
    const perch = this.findPerch(undefined, 'any');
    this.pos = perch ? { x: perch.x, y: perch.y } : (this.waterSpot() ?? this.groundSpot(40, 12));
  }

  /** What the bird does when nothing has been asked of it. */
  protected *idle(): Script {
    yield* this.settle();
    yield* this.relax(0.3);
    for (;;) {
      // Right on top of a flockmate, however they got there: a step aside. In a flock in rows, one in its own row.
      const rows = this.rowsDeep > 1;
      if (this.onGround && this.flock?.birds.some((b) => b !== this && b.onGround && Math.hypot(b.pos.x - this.pos.x, rows ? b.depth - this.depth : 0) < this.size * (rows ? MIN_GAP : 0.2)))
        yield* this.moveOnGround(this.pos.x + (this.atShore || Math.random() < 0.5 ? -1 : 1) * rand(0.4, 0.7) * this.size);
      yield* this.lookAround(rand(1, 3));
    }
  }
}
