import { foodsIn, FOODS, type FoodKind, type FoodSite, type FoodSpec, type Piece } from './food';
import { behaviorsOf, resolveTraits, variantsOf, type BirdClass } from './reflect';
import { HELD_FISH, type BehaviorTable, type DiveProfile, Ecology, type FlightProfile, type Item, type Look, type PerchKind, type Script, type Taxon, type Variant, type Variants, type Vec } from './traits';
import { Flock, FRAME, type Box } from './Flock';
import { recorder } from './record';
import { DEEP, peekSpot, SHELVE, STAGE, type Habitat, type Particle, type Perch, type Trunk, WAVE, type World, topOf, type Limb } from './World';

/** Stage units per second for each m/s of real airspeed. */
const SPEED = 2.2;
/** A full turn, in radians. */
export const TAU = Math.PI * 2;
/** Share of a run on the water (runOnWater) spent speeding up. */
const RUN_EASE = 0.25;
/** Flockmates sharing a perch sit this many body lengths apart: overlapping a little, as a tight flock does, never one on top of another. */
const SHARE_GAP = 0.6;
/**
 * The closest two flockmates ever stand, in body lengths. Overlap is fine (a 2D scene of a crowded flock
 * has to have it), but closer than this two birds read as one. A project rule (CLAUDE.md): change it here.
 */
export const MIN_GAP = 0.25;

/**
 * Body lengths between two lanes of a flock on the water (see Bird.depth). The lanes fit on the strip of open water in
 * front of the far shore (OPEN_WATER), and the first and last are over MIN_GAP apart; birds in neighbouring lanes also keep apart along x.
 */
export const LANE = 0.14;

/** Seconds a wagging tail takes to go down, up and back (see Bird.wagTail). No source gives a rate; this one reads as a pump, not a quiver. */
const WAG_SECONDS = 0.36;
/** Pumps a second of the rear bob (Ecology.rearBob). No source gives a rate (research/birds/scolopacidae.md). */
const REAR_BOBS = 2.9;

/** Out of sight past an edge of the scene. */
const offStage = (b: Bird) => b.pos.x < -10 || b.pos.x > STAGE.width + 10;
/** Wingbeats up to this rate are drawn at their real speed: at 60 frames a second each beat still gets six frames. */
const TRUE_TO_LIFE_FLAP = 10;
/** The fastest beat a 60 Hz screen draws smoothly, three frames per beat. The hummingbird's 45 is drawn here. */
const MAX_DRAWN_FLAP = 20;
/** Chosen so the curve passes through (45, 20): solves k * ln(1 + 35 / k) = 10. */
const FLAP_KNEE = 4.68;

/**
 * Real wingbeats per second to drawn ones. Up to 10 a second they are left
 * alone. Above that the extra is compressed on a log curve that starts at
 * the same slope, so there is no visible kink, and reaches 20 at the
 * hummingbird's 45. A chickadee's 25 is drawn at about 17; an eagle's 2.5 at 2.5.
 */
export const drawnFlapRate = (real: number) =>
  real <= TRUE_TO_LIFE_FLAP ? real : Math.min(MAX_DRAWN_FLAP, TRUE_TO_LIFE_FLAP + FLAP_KNEE * Math.log(1 + (real - TRUE_TO_LIFE_FLAP) / FLAP_KNEE));

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
const ease = (t: number) => t * t * (3 - 2 * t);
/**
 * How far a clinging bird is turned toward us (`roll`) at `k` of the way across the bark in front, from one edge of the
 * trunk (0) to the other (1): side-on to us half way, foreshortened to its narrowest.
 */
const faceRoll = (k: number) => (Math.PI / 2) * 0.85 * Math.sin(Math.PI * clamp(k, 0, 1));
const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** A place for each of `n` birds in a flock, up to `spread` from its middle: evenly spaced over an oval (a sunflower's seeds), so no two fly as one. Left to right. */
const flockPlaces = (n: number, spread: Vec): Vec[] =>
  Array.from({ length: n }, (_, i) => {
    const out = Math.sqrt((i + 0.5) / n);
    return { x: spread.x * out * Math.cos(i * 2.4), y: spread.y * out * Math.sin(i * 2.4) };
  }).sort((a, b) => a.x - b.x);

/** Small birds are drawn larger than life so their movements stay readable. */
export const drawLength = (meters: number) => 3 + 7 * meters ** 0.6;

/** Where an open wing's tip is drawn from its root, in the body's frame: `lift` up or down and `tipX` along the body. */
export function wingReach(a: number, span: number, flap: number, sweep: number, shape?: Look['wingShape']) {
  // Swept back (a plunge-diver's dive), the tip reaches toward the tail and the wing stands less far off the body.
  const lift = span * Math.sin(flap * 1.2) * (1 - 0.4 * sweep);
  // A wing bent at the wrist reaches farthest, a pointed one farther than most, its tip swept back.
  if (shape === 'angled' || shape === 'kinked') return { lift, tipX: -a * 0.35 - span * (0.38 + 0.45 * sweep) };
  return { lift, tipX: -a * 0.25 - span * ((shape === 'pointed' ? 0.32 : 0.14) + 0.55 * sweep) };
}

/** The pose bent down to the wood it stands on, as far as bentTo takes it. */
export const ON_WOOD = { pitch: -0.45, neck: -0.9, head: -1.3 };

/** The parts of the pose a new behavior moves on from smoothly (see Bird.perform): how the body, head, tail and wings are held. */
const CARRIES_ON: ReadonlySet<keyof NumericPose> = new Set(['pitch', 'neck', 'neckExt', 'head', 'tailAngle', 'tailFan', 'crouch', 'flap', 'cover']);

/** Pose.feet of a bird flying with a fish in its feet: the legs partly let down, the fish clear of the belly. */
const HELD_FEET = 0.45;

/** What the renderer reads each frame. Behaviors animate a bird by writing here. */
export interface Pose {
  facing: 1 | -1;
  /** Whole-bird rotation about the feet: clinging to bark, hanging under a twig. */
  rotation: number;
  /** Rocked this far about the feet by a shake or a tremor, on top of `rotation`, so one cut short leaves the bird upright. */
  shake: number;
  /** Roll about the direction of travel. */
  roll: number;
  /** The whole bird turned about its feet, in radians, from the side `facing` gives: about 1.5 straight at us (or away), pi the other side, 2 pi all the way round (see turnRound). */
  yaw: number;
  /** -1 on the far side of a circle in the air .. 1 on the near side: drawn that much smaller or larger (see wheelThrough). */
  near: number;
  /** Body angle: 0 horizontal, positive head-up. */
  pitch: number;
  /** Neck direction and how far it is extended (0..1+). */
  neck: number;
  neckExt: number;
  /** 0 straight .. 1 the neck curved in an S between the breast and the head: bowed forward below, back above. The head stays where neck and neckExt put it. */
  neckCurve: number;
  /** Head angle: 0 level, negative bill-down. */
  head: number;
  headThrust: number;
  /** The head rolled about the bill, in radians: the near eye turned down to the ground (positive) or up to the sky, the far eye then down (negative). */
  headTilt: number;
  /** The head turned about the neck, in radians: 0 in profile, about 1.5 the bill straight at us (or away), past that swung over to the other side. With `Look.frontEyes` the sign counts: above 0 it turns toward us first, below 0 away. */
  headTurn: number;
  /** A catch in the bill: 0 held crosswise, above 0 lengthwise, its head in the bill, going down: 1 is gone. */
  swallow: number;
  tailAngle: number;
  tailFan: number;
  /** The tail swung to one side, in radians: 0 straight back, positive toward us (drawn in front of the rump), negative away (partly behind the body). */
  tailSway: number;
  /** 0 standing tall .. 1 sitting on its belly. */
  crouch: number;
  crest: number;
  beakOpen: number;
  /** 0 .. 1: the lower jaw pushed sideways, the way its crossed tip points (with `beakShape: 'crossed'`), so the two tips stand apart. */
  jaw: number;
  /** Tongue out past the bill tip: 0 in .. 1 at the species' sourced reach (`Look.tongueReach`). */
  tongue: number;
  /** -1..1: the tongue tip swung to one side or the other of straight ahead along the bill. */
  tongueSide: number;
  /** 0 spread out to the side .. 1 swept back along the body, tips toward the tail: a plunge-diver's wings (ENGINE.md M1). */
  sweep: number;
  /**
   * The legs in flight: 0 tucked up out of sight .. 1 dangling straight down .. 2 thrust forward past the breast, talons
   * first (a raptor's strike). `frame.foot` is where they reach.
   */
  feet: number;
  /** 0 slack .. 1 swollen: a pelican's pouch full of water (with `Look.pouch`), or a gorget flared (a `Look.throat` with no pouch), or the crop (`Look.crop`, a pigeon's coo), or with none of these the neck and breast (a Ruddy Duck's display). */
  throat: number;
  /** -1..1 walking leg swing. */
  stride: number;
  /** 0 swimming .. 1 running on the water's surface: the body rides up and the feet, swinging with `stride`, slap the water. Above 1 it rides higher still, for an upright body to clear the water. */
  patter: number;
  /** -1 reaching forward .. 1 raked back, per foot. */
  kickNear: number;
  kickFar: number;
  wings: 'folded' | 'open';
  /** -1 downstroke .. 1 upstroke. */
  flap: number;
  /**
   * The two wings held at different heights, in `flap` units: the near wing at flap - wingTilt, the far wing at
   * flap + wingTilt. A soaring bird tipping from side to side (a vulture's teeter), or, on an upright bird, both
   * wings held out to either side (spread to the sun).
   */
  wingTilt: number;
  /**
   * How much of a shoulder patch shows (with `Look.epaulet`): 0 only the thin edge below it (`Look.epauletEdge`), about
   * 0.5 the patch and its edge as a male perches on his territory, 1 raised in full in a display.
   */
  epaulet: number;
  /**
   * Which side of a banking bird faces us: 0 side-on, 1 tilted to show the belly and the undersides of both wings, -1
   * the back and the tops of both. The outline doesn't change (that is `roll`); only the colors do.
   */
  bank: number;
  /** 0 folded .. 1 both wings lying out on the ground to either side of a bird on its belly, its back bared (sunbathing). Drawn while the wings are 'folded'. */
  drape: number;
  /** 0 at rest .. 1 fluffed out: the body and head drawn up to a fifth deeper, the feather tips standing out along the back. Below 0 the feathers are drawn in tight, down to -1: the body a third thinner and longer (an owl gone thin as a branch stub). */
  puff: number;
  /** 0 folded at the side .. 1 the near wing, still folded, drawn round across the front of the body and raised almost to the bill (a threatened owl). */
  wingAcross: number;
  /** 0 .. 1 the body drawn up short between a raised head and a tail cocked straight up: a dabbling drake's head-up-tail-up. */
  hunch: number;
  /** How far a swimming bird rides above its usual waterline, in stage units: bobbing up, or hauling itself out. */
  heave: number;
  /** 0 .. 1 how far a bird under water has gone out of sight in it. */
  murk: number;
  /** 0 open .. 1 shut: a roosting nightjar's squint. */
  eyeShut: number;
  /** 0 in full view .. 1 hidden among the leaves of a shrub; between, only what is round its head and breast shows, as through a gap in them. Lasts until it flies. */
  cover: number;
  /** 0 both feet down .. 1 one leg drawn up into the belly feathers, standing on the other (a resting shorebird). */
  legUp: number;
  /** 0 in view .. 1 the leaves round the nearest `cover` perch drawn over it, so it shows only between them (Bird.intoCover). */
  leaves: number;
  carry: Item | null;
  /** How far what the bill holds has been turned over in it, in radians (a finch working a seed). */
  carryTurn: number;
  /** 0 the bill holds a fish by its end .. 1 by the middle, crosswise. */
  carryGrip: number;
  /** 0 .. 1 the open wings bent at the wrist, the hand swept back (a tern flexing its wings into a dive). */
  wingBend: number;
  carryInFeet: boolean;
  /** What it carries in its feet drawn this many times its usual size: prey nearly as big as the bird it was. */
  carrySize: number;
  /** What it carries is held down on the perch between its feet, to be hammered (see Bird.hammerHeld). */
  underfoot: boolean;
  speech: string | null;
}

export type NumericPose = { [K in keyof Pose as Pose[K] extends number ? (number extends Pose[K] ? K : never) : never]: number };

export interface FlyOpts {
  /** Multiple of cruise speed. */
  speed?: number;
  /** Touch down at the target. False passes through it still flying. */
  land?: boolean;
  /** Hold the wings set instead of flapping. */
  glide?: boolean;
  /** Called every frame: a factor on `speed`, for a bird keeping its place behind another. */
  pace?: () => number;
  /** Turn the body to its flying angle and, on landing, to its resting one over a moment instead of in one frame. */
  ease?: boolean;
  /** Pose fields held for the whole leg instead of the flight pose's own, reached within about 0.1 s: wings set in a dive, or flexed down to brake. */
  hold?: Partial<NumericPose>;
  /** Bring the tip of the bill to the target, not the body: a catch on the wing. */
  bill?: boolean;
  /** Fly on past the edge of the scene, out of sight. */
  exit?: boolean;
}

type PerchPick = 'near' | 'far' | 'any';

/** Places to land on top of a limb or twig (Habitat.limbs), halfway along it and out. */
const alongLimb = ([x1, y1, x2, y2, w]: [number, number, number, number, number]): Vec[] =>
  [0.5, 0.75, 1].map((k) => ({ x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k + w / 2 }));

/**
 * Class Aves. Everything every bird can do lives here, written once and
 * driven by the trait tables, so a hummingbird and an eagle run the same
 * flyTo() and come out looking nothing alike.
 *
 * Public generator methods are behaviors a user can trigger. Protected
 * generator methods are the building blocks subclasses compose them from.
 */
export abstract class Bird {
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
    surfacesClear: false,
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

  readonly flight: FlightProfile;
  readonly ecology: Ecology;
  readonly look: Look;
  /** How it dives and swims under water. */
  readonly diving: DiveProfile;
  /** The plumage shown (see Bird.variants). */
  readonly variant: Variant;
  /** Drawn body length in stage units. */
  /** Drawn length in stage units. A bird in a flock is drawn larger or smaller by plumage (see scale). */
  size: number;
  readonly pose: Pose;

  pos: Vec = { x: 50, y: 0 };
  vel: Vec = { x: 0, y: 0 };
  airborne = false;
  /** Key of the behavior in progress, or null when idling. */
  current: string | null = null;
  /** Left to itself, the bird picks its own next behavior after each pause. */
  auto = false;

  /** Seconds since takeoff. Drives the flap cycle and endurance. */
  protected airTime = 0;
  /**
   * Flying in unison with its flock (see formationFlight): flap and glide go by the world's clock, which every bird
   * shares, instead of by this bird's own time aloft, so the wings of the whole flock rise and fall together.
   * ponytail: the one shared flock clock ENGINE.md M8 asks for, as far as a line of pelicans needs it; flock-wide
   * alarms and lift-offs are still to come.
   */
  protected unison = false;
  private script: Script | null = null;
  private speechTimer = 0;
  /** Seconds of idling left before an autonomous bird does something. */
  private pause = 0;
  private last: string | null = null;
  /** The food the running behavior is after, so the bird goes where it is and takes it there. */
  protected meal: { kind: FoodKind; site: FoodSite } | null = null;
  /** Every food the running behavior lists, the first being the one it started on unless a peek showed another. */
  private foods: FoodKind[] = [];
  /**
   * The animal the bird picked out of a peek (see aimAt): every place-picking helper goes back to it
   * until the bird takes something or misses it.
   */
  private lead: Vec | null = null;
  /** Where the bird would like to feed first: the animal it picked out, else one still held in a peek of the kind it eats. */
  protected takeLead(): Vec | null {
    const p = this.world.peek;
    return this.lead ?? (p?.held && p.kind === this.meal?.kind ? peekSpot(p, this.world.habitat) : null);
  }
  /** How many times this bird has taken food (see take()). */
  taken = 0;
  /** Seconds left before the bird lets go of what it holds. */
  private holdTimer = 0;
  /** Runs every frame until the behavior ends: moves the other birds in its story (party), or keeps something going (fish leaping over a school). */
  protected others: ((dt: number) => void) | null = null;
  /** Other birds in the story of the running behavior, such as the tern a jaeger robs. Drawn, and moved by this bird. */
  party: Bird[] = [];
  /**
   * How much nearer the viewer than y 0 of the ground it is, in stage units: drawn that much lower and over the birds
   * behind it (see drawBirds), so a flock on a field has depth. On the water, below 0: farther out, higher on the open water in front of the far shore. Drawn only: `pos` and all the checks on it leave it out.
   */
  depth = 0;
  /** The depth it is making for: it gets there flying or walking, never standing. */
  protected depthTo = 0;
  /** The rim of an opening the bird has gone into, such as a hollow tree's broken top: drawn only above it. Null outside. */
  rim: Vec | null = null;
  /** The flock this bird is in when the Flock setting is on, else null. */
  flock: Flock | null = null;
  /** The perch this bird last picked, so flockmates pick others. */
  claim: Vec | null = null;
  /** The piece of food this bird last picked to go for (see preySpot), so flockmates pick others. */
  private aim: Vec | null = null;
  /** Where a bird of a rolling flock is walking to (see rollAcross). */
  private walkingTo: number | null = null;
  /** Its place in a flock rolling in rows, counted from the back (see rollInRows). */
  private place = 0;
  /** How many times it has waited for its flock in the running behavior (see regroup). */
  private met = 0;
  /** The tail wag (see wagTail): seconds into the present pump (below 0, the pause before it) and pumps left till the next pause. */
  private wag = { t: 0, left: 3 };
  /** The rear bob (see bobRear): its clock, how much of it shows now (`ease`, moving to `size`: 1, or less for a bird keeping low), and what it added to the pose last frame. */
  private bobbing = { t: 0, ease: 0, size: 1, pitch: 0, crouch: 0, tailAngle: 0 };

  /**
   * `stock` false is a bird that only plays a part in another's behavior, such as the tern a jaeger robs: it leaves the scene's food alone.
   * `variant` picks a plumage from the species' `variants`; one it does not have falls back to the adult.
   */
  constructor(
    readonly world: World,
    stock = true,
    variant: Variant = 'adult',
  ) {
    const cls = this.constructor as BirdClass;
    this.flight = resolveTraits<FlightProfile>(cls, 'flight');
    this.ecology = resolveTraits<Ecology>(cls, 'ecology');
    this.diving = resolveTraits<DiveProfile>(cls, 'diving');
    this.variant = variantsOf(cls).includes(variant) ? variant : 'adult';
    this.look = { ...resolveTraits<Look>(cls, 'look'), ...(this.variant !== 'adult' && cls.variants?.[this.variant]) };
    this.size = drawLength(this.look.length);
    this.pose = {
      facing: 1,
      rotation: 0,
      wings: 'folded',
      carry: null,
      carryInFeet: false,
      carrySize: 1,
      underfoot: false,
      speech: null,
      ...this.restingPose(),
    };
    this.spawn();
    if (stock) world.stock(this.diet());
  }

  /** Every food this bird can go after in its scene. */
  diet(): FoodKind[] {
    return behaviorsOf(this.constructor as BirdClass)
      .filter((b) => !this.missing(b.key))
      .flatMap((b) => foodsIn(b.spec, this.world.habitat.id));
  }

  // ---------------------------------------------------------------- driving

  /** Start a behavior by method name, replacing whatever was running. */
  perform(key: string) {
    const method = (this as unknown as Record<string, unknown>)[key];
    if (typeof method !== 'function') throw new Error(`${this.constructor.name} has no behavior "${key}"`);
    const p = this.pose;
    // Whatever the last behavior was in the middle of is over: a new pose field is reset here without being listed.
    for (const [key, rest] of Object.entries(this.restingPose()) as [keyof ReturnType<Bird['restingPose']>, number][]) if (!CARRIES_ON.has(key)) p[key] = rest;
    this.stroke = {};
    this.rowing = false;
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
    this.depthTo = 0;
    const spec = behaviorsOf(this.constructor as BirdClass).find((b) => b.key === key)?.spec;
    this.foods = spec ? foodsIn(spec, this.world.habitat.id) : [];
    // Feeding ends any peek, and none start until it is over. An animal of a kind the bird eats that
    // was showing holds still where it is, and the bird starts on that food: if it goes for it, it is the prey (see aimAt).
    const peek = this.world.peek;
    this.meal = (peek && this.foods.includes(peek.kind) && this.mealOf(peek.kind)) || this.mealOf(this.nearestFood(this.foods));
    this.lead = null;
    if (this.meal) this.world.feeders.add(this);
    if (peek && this.meal) {
      if (peek.kind === this.meal.kind) peek.held = true;
      else this.world.peek = null;
    }
    this.script = (method as () => Script).call(this);
  }

  /** A food of the running behavior where it is in the scene; in a flock, only the part in the room it keeps to. */
  private mealOf(kind: FoodKind | undefined): { kind: FoodKind; site: FoodSite } | null {
    const all = kind ? this.world.site(kind) : null;
    return all && { kind: kind!, site: this.boxSite(all, FOODS[kind!]) ?? all };
  }

  /** Moves the running behavior on to another of the foods it lists (see BehaviorSpec.eats), then helpers go to that one. */
  protected feedOn(kind: FoodKind) {
    if (!this.foods.includes(kind)) throw new Error(`${this.constructor.name}.${this.current} does not eat ${kind}`);
    this.meal = this.mealOf(kind);
    this.lead = this.aim = null;
    if (this.meal) this.world.feeders.add(this);
    // The animal it was after, if it was another food, is let go.
    const peek = this.world.peek;
    if (peek?.held && peek.kind !== kind) this.world.peek = null;
    if (this.world.prey?.by === this && this.world.prey.kind !== kind) this.world.prey = null;
  }

  /** Moves the running behavior on to the next of the foods it lists that is here, in turn; stays with the one it has if there is no other. */
  protected nextFood() {
    const here = this.foods.filter((k) => {
      const site = this.world.site(k);
      return site && this.boxSite(site, FOODS[k]);
    });
    if (this.meal && here.length > 1) this.feedOn(here[(here.indexOf(this.meal.kind) + 1) % here.length]);
  }

  /** What this scene lacks for a behavior (open water, open grass, rocks, bark to climb), or null if it can be done here. */
  missing(key: string): string | null {
    const needs = behaviorsOf(this.constructor as BirdClass).find((b) => b.key === key)?.spec.needs;
    if (needs === 'water' && !this.world.habitat.water) return 'open water';
    if (needs === 'rocks' && !this.world.habitat.perches.some((p) => p.kind === 'rock')) return 'rocks';
    if (needs === 'grass' && this.world.habitat.ground !== 'grass') return 'open grass';
    if (needs === 'bark' && !this.world.habitat.trunks.some((t) => t.climb)) return 'a trunk with bark to climb';
    return null;
  }

  /** What auto mode can pick from in this scene, with each behavior's relative odds. Flock behaviors are the flock's to pick (see Flock). */
  autoOptions(): { key: string; weight: number }[] {
    return behaviorsOf(this.constructor as BirdClass)
      .filter((b) => !b.spec.flock && !this.missing(b.key))
      .map((b) => ({ key: b.key, weight: b.spec.weight ?? 1 }));
  }

  /** Whether `key` goes after a small animal that keeps out of sight, which the scene draws one of at a time. */
  private huntsHidden(key: string): boolean {
    const spec = behaviorsOf(this.constructor as BirdClass).find((b) => b.key === key)?.spec;
    return !!spec && foodsIn(spec, this.world.habitat.id).some((k) => FOODS[k].hidden);
  }

  /**
   * A behavior drawn by weight from everything this class can do, never the same one twice running. In a flock
   * a bird waits its turn to hunt a hidden animal, and leaves out food that is not in the room it keeps to (see box).
   */
  choose(): string {
    const mates = this.flock?.birds.filter((b) => b !== this) ?? [];
    const hunting = mates.some((b) => b.current !== null && b.huntsHidden(b.current));
    const options = this.autoOptions().filter((b) => b.key !== this.last && !(this.flock && ((hunting && this.huntsHidden(b.key)) || this.outOfBox(b.key))));
    let roll = Math.random() * options.reduce((sum, b) => sum + b.weight, 0);
    return options.find((b) => (roll -= b.weight) < 0)!.key;
  }

  /** The room this bird keeps to in a flock (see Flock.area), else null. */
  protected get box(): Box | null {
    return this.flock && !this.flock.away && !this.unison ? this.flock.area : null;
  }

  /** The middle of the box across, or of the scene. */
  protected get mid(): number {
    const b = this.box;
    return b ? (b.x[0] + b.x[1]) / 2 : STAGE.width / 2;
  }

  /** Toward the middle of the box, or of the scene: the way to go for room to run, fly or display. */
  protected get inward(): 1 | -1 {
    return this.pos.x > this.mid ? -1 : 1;
  }

  /** x kept `margin` in from the edges of the scene, and in a flock inside the box too, as flyTo would hold a point it passes through. */
  protected within(x: number, margin = 8): number {
    const v = clamp(x, margin, STAGE.width - margin);
    const b = this.box;
    return b ? clamp(v, b.x[0], b.x[1]) : v;
  }

  /** The birds this one does a flock behavior with: its flock, or just itself. */
  protected get group(): this[] {
    return (this.flock?.birds as this[] | undefined) ?? [this];
  }

  /** Its place among `birds`, counted from the left. */
  protected placeIn(birds: Bird[] = this.group): number {
    return [...birds].sort((a, b) => a.pos.x - b.pos.x).indexOf(this);
  }

  /** How near the viewer (see depth) the bird at `place` stands in a flock on the ground three deep: neighbors along x are never side by side, so each shows. */
  protected rowDepth(place: number, size = this.size): number {
    return (place % 3) * size * 0.3;
  }

  /** The part of the ground from `lo` to `hi` on the side of the shrub that x is on, `margin` body lengths clear of the brush under it. */
  protected clearOfBrush([lo, hi]: readonly [number, number], margin: number, x = this.pos.x): [number, number] {
    const brush = this.world.habitat.brush?.x;
    if (!brush || brush[1] <= lo || brush[0] >= hi) return [lo, hi];
    const off = margin * this.size;
    return x < (brush[0] + brush[1]) / 2 ? [lo, Math.min(hi, brush[0] - off)] : [Math.max(lo, brush[1] + off), hi];
  }

  /** x, or beside the brush under the shrub, `margin` body lengths clear of it, if that is where x is: on the bird's own side of it if it is going that way. */
  protected besideBrush(x: number, margin: number): number {
    const brush = this.world.habitat.brush?.x;
    const off = margin * this.size;
    if (!brush || x <= brush[0] - off || x >= brush[1] + off) return x;
    return this.inward > 0 && this.pos.x < brush[0] ? brush[0] - off : brush[1] + off;
  }

  /**
   * Seconds this bird waits before it joins in what the flock is doing (see Flock.delay); none alone, and none for a
   * bird already in the air, which would hang there motionless.
   */
  protected get stagger(): number {
    return this.airborne ? 0 : (this.flock?.delay(this) ?? 0);
  }

  /**
   * This bird's place in a row of its group, in the same order along x, `spacing` body lengths apart (closer if
   * that is what it takes to fit between `lo` and `hi`), centered as near the middle of the group (or `around`) as fits.
   * `loose` (0..1) lets each bird stand off its even place by up to that share of the room its gap has over MIN_GAP.
   */
  protected rowSpot(lo: number, hi: number, spacing: number, mates?: number, around?: number, loose = 0): { x: number; center: number; half: number } {
    const birds = this.group;
    const n = birds.length;
    // With `mates`, the row is pairs: two birds `mates` body lengths apart, each pair `spacing` from the next. Short
    // of room, the gaps between pairs close up first, to twice the mates' gap, so mates still sit closer together.
    const room = (hi - lo) / this.size;
    if (mates !== undefined && n > 2) spacing = clamp((room - (n % 2 ? 0 : mates)) / Math.ceil(n / 2 - 1), Math.min(spacing, 3 * mates), spacing);
    const at = (i: number) => (mates === undefined ? i * spacing : Math.floor(i / 2) * spacing + (i % 2) * mates);
    const width = at(n - 1) * this.size;
    // Squeezed to fit, but never closer than MIN_GAP: a row that still doesn't fit runs past lo and hi, centered.
    const gap = mates === undefined ? spacing : Math.min(spacing, mates);
    const k = width > hi - lo ? Math.max((hi - lo) / width, MIN_GAP / gap) : 1;
    const half = (width * k) / 2;
    const center = half * 2 > hi - lo ? (lo + hi) / 2 : clamp(around ?? this.flock?.center().x ?? this.pos.x, lo + half, hi - half);
    const i = this.placeIn();
    const slack = Math.max(0, (Math.min(spacing, mates ?? spacing) * k - MIN_GAP) / 2) * this.size * loose;
    return { x: center - half + at(i) * this.size * k + (slack ? rand(-slack, slack) : 0), center, half };
  }

  /**
   * x moved into the box, if there is one: as far back in from the edge as it was past it, so birds all heading
   * past one edge spread out instead of stopping on the same spot.
   */
  protected inBoxX(x: number): number {
    const b = this.box;
    if (!b) return x;
    const [lo, hi] = b.x;
    return clamp(x > hi ? 2 * hi - x : x < lo ? 2 * lo - x : x, lo, hi);
  }

  /**
   * The part of `site` in the box: what a bird in a flock feeds from. Null if too little of it is there, or it is
   * too high or low, or too narrow for a run through it (food taken on the wing), or the food is a hidden animal
   * that could show anywhere along the site (it has no places of its own) and the site is not all in the box.
   */
  private boxSite(site: FoodSite, { hidden, onWing }: Partial<FoodSpec> = {}): FoodSite | null {
    const b = this.box;
    if (!b) return site;
    const lo = Math.max(site.x[0], b.x[0]);
    const hi = Math.min(site.x[1], b.x[1]);
    const y = site.onBottom ? -DEEP : site.y;
    // No slack above: the box's top already leaves just the room a bird's head takes in the frame.
    if (hi - lo < (onWing ? 10 : 3) || y < b.y[0] - 3 || y > b.y[1] || (hidden && !site.units && (lo > site.x[0] || hi < site.x[1]))) return null;
    const stand: [number, number] | undefined = site.stand && [Math.max(lo, site.stand[0]), Math.min(hi, site.stand[1])];
    if (stand && stand[1] - stand[0] < 2) return null;
    const units = site.units?.filter((u) => u.x >= lo && u.x <= hi && u.y <= b.y[1]);
    if (units && !units.length) return null;
    return { ...site, x: [lo, hi], units, stand };
  }

  /** The x range of bare earth there is for this bird to dust-bathe in, in the scene or, in a flock, the room it keeps to; null if none. */
  protected bareEarth(): [number, number] | null {
    const [from, to] = this.world.habitat.land;
    const edge = this.size * 0.3;
    // ponytail: the first patch that will do; pick the nearest once a scene has several.
    for (const s of this.world.habitat.soil ?? []) {
      const lo = Math.max(s.from, from, this.box?.x[0] ?? from) + edge;
      const hi = Math.min(s.to, to, this.box?.x[1] ?? to) - edge;
      if (lo < hi) return [lo, hi];
    }
    return null;
  }

  /** Whether there is some of `kind` where this bird can feed: in the scene, and in a flock in the room it keeps to. */
  protected canReach(kind: FoodKind): boolean {
    const site = this.world.site(kind);
    return !!site && !!this.boxSite(site, FOODS[kind]);
  }

  /** Whether `key` goes after food that is not in the box. */
  private outOfBox(key: string): boolean {
    return !!this.foodOutOfBox(key);
  }

  /**
   * The food `key` goes after, if too little of it is in the box to feed from (see boxSite). For a behavior that
   * lists several, only if none of them is: then the first.
   */
  foodOutOfBox(key: string): FoodSite | null {
    const spec = behaviorsOf(this.constructor as BirdClass).find((b) => b.key === key)?.spec;
    const sites = (spec ? foodsIn(spec, this.world.habitat.id) : []).map((kind) => [kind, this.world.site(kind)] as const);
    if (sites.some(([kind, site]) => !site || this.boxSite(site, FOODS[kind]))) return null;
    return sites[0]?.[1] ?? null;
  }

  /**
   * Of the foods a behavior lists, the one it goes to this run: one in the flock's room, the nearest to the flock
   * (or to the bird, alone). A pigeon flock in the oak eats acorns, one by the shrub berries.
   */
  private nearestFood(kinds: FoodKind[]): FoodKind | undefined {
    if (kinds.length < 2) return kinds[0];
    const here = this.flock?.center() ?? this.pos;
    const sites = kinds.map((kind) => ({ kind, site: this.world.site(kind) })).filter((k) => k.site);
    const inBox = sites.filter((k) => this.boxSite(k.site!, FOODS[k.kind]));
    const far = (k: { site: FoodSite | null }) => Math.hypot((k.site!.x[0] + k.site!.x[1]) / 2 - here.x, k.site!.y - here.y);
    return (inBox.length ? inBox : sites).sort((a, b) => far(a) - far(b))[0]?.kind ?? kinds[0];
  }

  update(dt: number) {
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
    if (this.ecology.rearBob) this.unbob();
    const done = this.script.next(dt).done;
    this.rollOver(dt);
    const drift = (this.airborne ? 4 : this.pose.stride ? 1.5 : 0) * dt;
    this.depth += clamp(this.depthTo - this.depth, -drift, drift);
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
      this.script = null;
    }
  }

  /**
   * A flying bird never swaps sides in one frame. When its facing turns over in the air (a circle, a wheel, a flight
   * back the way it came) while it is not already rolled edge-on, it rolls over instead: the body narrows to its
   * edge over `TURN_SECONDS`, the facing turns over at the narrowest, and it rolls back, as in swingRound. Run after
   * every script step, so every flight that turns gets it.
   */
  private rollOver(dt: number): void {
    const p = this.pose;
    const t = this.turn;
    // A script that sets roll every frame (a teeter, a swing) keeps it; one that doesn't is back to level after a turn.
    const own = t && p.roll !== t.roll ? p.roll : 0;
    if (!this.airborne || !this.wasAirborne) {
      if (t) p.roll = own;
      this.turn = null;
    } else if (t) {
      // Turned back mid-roll (a flight that ends rolling, then faces its food): it rolls back the way it came.
      if (p.facing !== t.to) {
        t.to = p.facing;
        t.elapsed = Bird.TURN_SECONDS - t.elapsed;
      }
      t.elapsed += dt;
      const k = Math.min(1, t.elapsed / Bird.TURN_SECONDS);
      p.facing = k < 0.5 ? (t.to === 1 ? -1 : 1) : t.to;
      const edge = 1.45 * Math.sin(Math.PI * k);
      p.roll = Math.abs(own) > edge ? own : edge;
      t.roll = p.roll;
      if (k >= 1) {
        p.roll = own;
        this.turn = null;
      }
    } else if (p.facing !== this.lastFacing && Math.cos(p.roll) > 0.5 && p.rotation === 0) {
      this.turn = { to: p.facing, elapsed: 0, roll: p.roll };
      this.rollOver(0);
      return;
    }
    this.lastFacing = p.facing;
    this.wasAirborne = this.airborne;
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

  /** How long a roll-over takes (see rollOver). */
  static readonly TURN_SECONDS = 0.3;
  private turn: { to: 1 | -1; elapsed: number; roll: number } | null = null;
  private lastFacing: 1 | -1 = 1;
  private wasAirborne = false;

  // -------------------------------------------------------------- behaviors

  *fly(): Script {
    // A flock up in the trees (see box) has no ground in its room: with no perch free there, the bird stays put.
    const high = !!this.box && this.box.y[0] > 0.05;
    const dest = this.findPerch(undefined, 'far') ?? (high ? null : this.groundSpot(this.mid + this.inward * 35, 8));
    if (!dest) return yield* this.lookAround(rand(2, 4));
    if (!(yield* this.flyOver(dest)) && dest.y <= 0.05) yield* this.moveOnGround(dest.x);
    yield* this.relax();
  }

  /**
   * Fly the flock's shared path: `at(j)` is the middle of the flock at turn j, and this bird keeps its own place in
   * the group, up to `spread` from the middle and scaled by `squeeze(j)`. Each leg is paced to end `every` seconds
   * after the last, so the birds reach every turn together and the flock holds its shape.
   */
  protected *flyAsOne(turns: number, at: (j: number) => Vec, spread: Vec, every: number, squeeze: (j: number) => number = () => 1): Script {
    const a = rand(0, TAU);
    const d = Math.sqrt(Math.random());
    const top = Math.min(this.flight.ceiling, STAGE.top - 6);
    const start = this.world.time;
    for (let j = 0; j < turns; j++) {
      // A turn past the edge of the flock's room is folded back into it (see inBoxX), so the path keeps its swings
      // instead of piling every turn up at the edge.
      const c = { x: this.inBoxX(at(j).x), y: at(j).y };
      const s = squeeze(j);
      // Held to the room as flyTo would hold it, so its place in the flock can put several turns on the room's edge.
      const to = { x: this.within(c.x + Math.cos(a + j * 0.4) * d * spread.x * s, 3), y: clamp(c.y + Math.sin(a + j * 0.4) * d * spread.y * s, 1.5, top) };
      // A turn that comes to all but where it is, is no turn: flown, the short leg turns it round and back in a
      // moment. It goes on to the next.
      if (j < turns - 1 && Math.hypot(to.x - this.pos.x, to.y - this.pos.y) < 4) continue;
      const left = Math.max(0.4, start + (j + 1) * every - this.world.time);
      const speed = clamp(Math.hypot(to.x - this.pos.x, to.y - this.pos.y) / (this.flight.cruiseSpeed * left), 0.6, 1.8);
      yield* this.flyTo(to, { land: false, speed });
    }
  }

  /**
   * Level, sweeping turns seen from the side (a flock of sandpipers wheeling, or one bird swinging out and back): the
   * flock runs from where it is through each point of `turns`, slowing across the scene and rolling edge-on as it
   * comes round at each, and quickest halfway between. The turns lean one way, then the other, so every leg after the
   * first shows the other side of the birds (Pose.bank): underparts, then backs. Each bird keeps its own place, up to
   * `spread` from the middle, places spaced evenly. With `ripple` a turn runs through the flock from its front end to
   * its back in that many seconds. `shape(j)` is the flock's outline at the end of leg j: `spread` stretched `x` and `y` times and
   * tilted (its slope), passing smoothly from one to the next. With `arch` the flock doesn't go straight back at a turn but
   * round: each leg bows `arch` units a second of its length, up one way and down the other, so the legs join into
   * loops, and nobody turns quite edge-on. With `joins`, the flight set off at world time `at` from `from`, and each bird, in
   * the air already, falls in from wherever it is when it starts (birds that lift off one after another), into the
   * place of its `rank` along x as they set off. With `levels` they lean only in the turns and fly the legs side-on. Ends in the air halfway along the last leg, at full speed, for a landing or another
   * flight to carry on from. With `round` the turns are circles, not sweeps out and back along a line: `round.height` up on the
   * near side, where the birds show their undersides, and as far down on the far side, smaller, showing their backs. On the leg
   * `round.across` the flock cuts across the middle, rolling over halfway, and circles the other way from there.
   * Without `joins`, every bird must start it in the same step. Returns the world time at which the last of the
   * flock is through, the same for every bird, so they can time what comes next together.
   */
  protected *wheelThrough(turns: Vec[], { speed = 1, spread = { x: 0, y: 0 }, ripple = 0, arch = 0, shape, joins, levels = false, round }: { speed?: number; spread?: Vec; ripple?: number; arch?: number; shape?: (j: number) => { x: number; y: number; tilt: number }; joins?: { at: number; from: Vec; rank: number }; levels?: boolean; round?: { height: number; across?: number } } = {}): Script<number> {
    const birds = this.group;
    const c0 = joins ? joins.from : this.flock && birds.length > 1 && (spread.x || spread.y) ? this.flock.center() : { ...this.pos };
    // In the order they stand in, so none crosses the rest to its place, nor from it down to a row (rowSpot).
    const place = flockPlaces(birds.length, spread)[joins ? joins.rank : this.placeIn(birds)];
    const lag = spread.x ? ripple * (0.5 - (0.5 * place.x) / spread.x) : 0;
    const path = [c0, ...turns];
    // A leg runs on a half cosine: its middle, the fastest part, is at flying speed.
    const secs = turns.map((q, j) => Math.max(0.6, (Math.PI * Math.hypot(q.x - path[j].x, q.y - path[j].y)) / (2 * this.cruise * speed)));
    const ends = secs.map((_, j) => secs.slice(0, j + 1).reduce((a, b) => a + b, 0));
    const stop = ends[ends.length - 1] - secs[secs.length - 1] / 2;
    if (!this.airborne) yield* this.takeOff(turns[0]);
    // Its own wingbeat, not one beat for the whole flock.
    this.airTime = Math.random();
    const t0 = joins ? this.world.time - joins.at : 0;
    const through = this.world.time - t0 + stop + ripple;
    // Edge-on at each turn, and where it cuts across the circle.
    const rolls = [...ends.slice(0, -1), ...(round?.across === undefined ? [] : [ends[round.across] - secs[round.across] / 2])];
    const course = (at: number) => {
      const j = Math.max(0, ends.findIndex((e) => at < e));
      const [a, b] = [path[j], path[j + 1]];
      const gone = (at - ends[j] + secs[j]) / secs[j];
      const s = 0.5 - 0.5 * Math.cos(Math.PI * gone);
      const bow = (j % 2 ? -1 : 1) * arch * secs[j] * Math.sin(Math.PI * gone);
      // Where on the circle: 1 nearest us, -1 farthest. The first leg only swings into it, and the one across goes from
      // side to side at half the height, so the flock never jerks up or down from one leg to the next.
      const side = (j % 2 ? 1 : -1) * (round?.across !== undefined && j > round.across ? -1 : 1);
      const near = !round ? 0 : side * (j === round.across ? Math.sin(2 * Math.PI * gone) / 2 : Math.sin(Math.PI * gone) * (j ? 1 : gone));
      return { j, s, side: j === round?.across && gone > 0.5 ? -side : side, near, x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s + bow + near * (round?.height ?? 0), right: b.x >= a.x };
    };
    const c = course(t0);
    const from = { x: this.pos.x - c.x, y: this.pos.y - c.y };
    const p = this.pose;
    for (let t = t0, at = t0; at < stop; ) {
      const dt = yield;
      t += dt;
      this.airTime += dt;
      const joined = Math.min(1, (t - t0) / (secs[0] - t0));
      // They all set off at once; the ripple is in the turns.
      at = Math.max(0, t - lag * joined);
      const { j, s, side, near: closer, x: cx, y: cy, right } = course(at);
      const m = joined * joined * (3 - 2 * joined);
      const [u, v] = shape ? [shape(j - 1), shape(j)] : [];
      const mix = (k: 'x' | 'y' | 'tilt') => u![k] + (v![k] - u![k]) * s;
      const own = u ? { x: place.x * mix('x'), y: place.y * mix('y') + place.x * mix('tilt') } : place;
      const x = clamp(cx + from.x + (own.x - from.x) * m, 1, 99);
      const y = Math.max(this.restY(x) + 0.4 * m, cy + from.y + (own.y - from.y) * m);
      this.vel = { x: (x - this.pos.x) / dt, y: (y - this.pos.y) / dt };
      this.pos = { x, y };
      this.flightPose(true);
      p.facing = right ? 1 : -1;
      // Edge-on at each turn, for a turn's length (see rollOver), and level again by the end.
      const near = Math.min(...rolls.map((e) => Math.abs(at - e))) / Bird.TURN_SECONDS;
      p.roll = near < 1 ? (arch ? 1.2 : 1.45) * (0.5 + 0.5 * Math.cos(Math.PI * near)) : 0;
      // With `levels`, side-on again while still partly rolled, so the change of side is lost in the turn.
      p.bank = j === 0 ? 0 : side * Math.min(1, (stop - at) / 0.2, levels ? Math.max(0, 1 - near / 0.6) : 1);
      p.near = closer * Math.min(1, (stop - at) / 0.5);
    }
    p.roll = p.bank = p.near = 0;
    return through;
  }

  /**
   * A rolling feeding flock: lined up at one end of its food (or of the land), each bird feeds a step at a time with
   * `step` and walks on a little between steps, and the bird left at the back flies up over the rest to land in front,
   * so the flock rolls along the food in one direction until its front reaches the far end. `spacing` is body lengths
   * between neighbours walking, `landing` how far in front of the leading bird a leap comes down.
   * `step(true)` may take the one hidden animal the scene draws, so only the bird that leads gets true.
   * With `leaps` false nobody flies: the whole flock walks across, `stride` body lengths at a time (at most), three
   * deep (see depth), so that neighbours along x are not side by side and each bird shows.
   */
  protected *rollAcross(step: (find: boolean) => Script, spacing = 0.55, landing = 0.8, { leaps = true, stride = 0.4 }: { leaps?: boolean; stride?: number } = {}): Script {
    const f = this.flock;
    if (!f) return;
    const size = Math.max(...f.birds.map((o) => o.size));
    const [lo, hi] = this.world.habitat.land;
    // All of the food's strip, not just the part in the flock's room: the room moves to the roll (below).
    const all = this.meal && this.world.site(this.meal.kind);
    let [a, b]: [number, number] = all && all.y === 0 ? [Math.max(lo, all.x[0]), Math.min(hi, all.x[1])] : this.mealRange(true) ?? [lo + 2, hi - 2];
    // On the side of the shrub with more of it.
    const brush = this.world.habitat.brush?.x;
    if (brush) [a, b] = this.clearOfBrush([a, b], (0.6 * size) / this.size, brush[0] > (a + b) / 2 ? -Infinity : Infinity);
    const c = f.center().x;
    const dir = b - c >= c - a ? 1 : -1;
    const [start, end] = dir > 0 ? [a, b] : [b, a];
    // A whole flock rolls (never fewer birds to fit the food): packed as close as it takes to leave room for three
    // leaps along the worms, down to MIN_GAP, never wider than the species' own spacing; a big flock on a short strip
    // also lands its leapers closer in front (half a body length at least), so the roll goes on for several leaps.
    const n = Math.max(1, f.birds.length - 1);
    const g = Math.max(MIN_GAP * size + 0.1, Math.min(size * spacing, (Math.abs(b - a) - 3 * size * landing) / n));
    const ahead = clamp((Math.abs(b - a) - g * n) / 5, size * 0.5, size * landing);
    const order = [...f.birds].sort((p, q) => p.pos.x * dir - q.pos.x * dir);
    const home = start + dir * g * order.indexOf(this);
    if (!leaps) this.depthTo = (order.indexOf(this) % 3) * size * 0.3;
    // Walking, each bird goes on to its own place in the row at the far end.
    const stop = (end - dir * (ahead + g * (n - order.indexOf(this)))) * dir;
    const done = () => (leaps ? Math.max(...spots()) + ahead > end * dir : this.pos.x * dir > stop - 0.5);
    if (this.box && (this.inBoxX(a) !== a || this.inBoxX(b) !== b)) f.moveTo((a + b) / 2);
    yield* this.wait(this.stagger);
    // The food in the room where it is now.
    if (this.meal) this.feedOn(this.meal.kind);
    // Flown to (a hop if it is near), not walked: walking, the crowd would stop it short, on top of another.
    if (Math.abs(home - this.pos.x) > 0.5 || !this.onGround) yield* this.flyOver({ x: home, y: this.restY(home) }, { ease: true });
    const finds = f.station(this).rank === 0;
    const spots = () => f.birds.filter((o) => o.onGround || (o.claim && o.claim.y === 0)).map((o) => (o.claim && !o.onGround ? o.claim.x : o.pos.x) * dir);
    // Feeds, then each turn leaps or walks on, and feeds again where it is.
    yield* step(finds);
    // On foot nobody sets off into the place of one still coming down.
    if (!leaps) yield* this.regroup(() => step(finds));
    for (let i = 0; i < 40; i++) {
      const at = spots();
      const front = Math.max(...at);
      if (done()) break;
      // One leap at a time, the next bird going once the last is down.
      if (leaps && this.pos.x * dir <= Math.min(...at) + g * 0.3 && !f.birds.some((o) => o !== this && o.airborne)) {
        // Up over the backs of the rest (higher than a bird stands), along, and down in front of the leader, wherever
        // it has walked to meanwhile.
        this.claim = { x: Math.min(front + ahead, end * dir) * dir, y: 0 };
        const up = size * 1.3;
        const opts = { land: false, ease: true };
        const lead = () => Math.max(...f.birds.filter((o) => o !== this && o.onGround).map((o) => (o.walkingTo ?? o.pos.x) * dir));
        const over = (yield* this.flyTo({ x: this.pos.x + dir * size * 0.3, y: up }, opts)) && (yield* this.flyTo({ x: front * dir, y: up }, opts)) && (yield* this.flyTo({ x: lead() * dir, y: up }, opts));
        const x = Math.min(lead() + ahead, end * dir) * dir;
        this.claim = { x, y: 0 };
        if (!over || !(yield* this.flyTo({ x, y: 0 }, { ease: true }))) yield* this.moveOnGround(x);
        this.claim = null;
      } else {
        // On a little, as far as the bird in front leaves room, and not on under one already coming down in front
        // (past the leader, over its landing spot): one still on its way lands in front of wherever the leader got to.
        const next = Math.min(...f.birds.filter((o) => o.onGround && o.pos.x * dir > this.pos.x * dir + 0.01).map((o) => o.pos.x * dir), Infinity);
        const down = f.birds.filter((o) => o.airborne && o.claim?.y === 0 && Math.abs(o.pos.x - o.claim.x) <= ahead * 1.05).map((o) => o.claim!.x * dir - ahead);
        const x = Math.min(this.pos.x * dir + rand(0.625, 1) * stride * size, next - (leaps ? g : Math.max(MIN_GAP * size, g * 0.8)), leaps ? end * dir - ahead : stop, ...down) * dir;
        // In a big flock on a short strip the leader feeds where it is and only the leaps take the front on.
        if ((x - this.pos.x) * dir > 0.2 && (!leaps || next < Infinity || ahead >= size * landing)) {
          // Where it is going, for a leaper to land in front of.
          this.walkingTo = x;
          yield* this.moveOnGround(x);
          this.walkingTo = null;
        }
      }
      if (done()) break;
      yield* step(finds);
    }
    yield* this.relax();
  }

  /** Steps toward the viewer or away until it is at the depth it is making for (depthTo), the legs going at `pace`. */
  protected *stepToDepth(pace = 14): Script {
    for (let t = 0; Math.abs(this.depthTo - this.depth) > 0.05; ) this.pose.stride = Math.sin((t += yield) * pace) || 0.01;
    this.pose.stride = 0;
  }

  /**
   * A big rolling feeding flock, in `rows` rows (see depth) that cross its food in one direction: every bird feeds a
   * `step`, walks on a little and feeds again, while the rearmost keep flying over the rest, several on their way at
   * once, to land in front (rollAcross goes one at a time). `spacing` is the most body lengths between
   * one bird and the next along the way, in whichever row; `step` takes about `stepSeconds`.
   */
  protected *rollInRows(step: () => Script, { rows = 3, spacing = 0.3, stepSeconds = 2 }: { rows?: number; spacing?: number; stepSeconds?: number } = {}): Script {
    const f = this.flock;
    const all = this.meal && this.world.site(this.meal.kind);
    if (!f || !all) return;
    const { world } = this;
    const size = Math.max(...f.birds.map((o) => o.size));
    const n = f.birds.length;
    const land = world.habitat.land;
    const [a, b] = [Math.max(land[0], all.x[0]), Math.min(land[1], all.x[1])];
    const dir = f.center().x < (a + b) / 2 ? 1 : -1;
    // The front bird's bill still comes down on the food at the far end.
    const start = dir > 0 ? a : b;
    const length = b - a - this.groundReach;
    // One timetable for the whole flock, worked out in the same step by every bird. Place `i` counts from the back and
    // moves on at `pace`; a bird that flies over takes the next place in front of all.
    const gap = Math.min(size * spacing, (length * 0.45) / Math.max(1, n - 1));
    const every = Math.max(0.42, 4 / n);
    const pace = size * 0.15;
    // After the last has gone over they feed and walk on for `after` seconds, at half the pace.
    const after = stepSeconds * 2;
    const until = (length - gap * (n - 1) - (pace * after) / 2) / (gap / every + pace);
    this.place = [...f.birds].sort((p, q) => p.pos.x * dir - q.pos.x * dir).indexOf(this);
    // Not in even ranks.
    const off = rand(-0.08, 0.08) * size;
    const at = (t: number) => start + dir * clamp(gap * this.place + pace * (clamp(t, 0, until) + clamp(t - until, 0, after) / 2) + off, 0, length);
    const row = () => (this.depthTo = (this.place % rows) * size * 0.3);
    row();
    // The clock starts when most of them are down.
    const zero = world.time + Math.max(...f.birds.map((o) => Math.hypot(o.pos.x - start, o.pos.y))) / this.cruise + 0.6;
    const now = () => world.time - zero;
    f.moveTo((a + b) / 2);
    yield* this.wait(this.stagger * 0.5);
    this.feedOn(this.meal!.kind);
    const home = at(0);
    this.claim = { x: home, y: 0 };
    if (!(yield* this.flyOver({ x: home, y: 0 }, { ease: true }))) yield* this.moveOnGround(home, 1, true);
    this.claim = null;
    yield* this.stepToDepth();
    let fed = false;
    const round = function* (this: Bird): Script {
      const leap = this.place * every;
      if (leap < until && now() > leap - stepSeconds * 0.8) {
        // Its turn: head up till then, and over the backs of the rest.
        if (now() < leap) yield* this.relax(0.15);
        while (now() < leap) yield;
        this.place = Math.max(...f.birds.map((o) => o.place)) + 1;
        const x = at(now() + 1.4);
        this.claim = { x, y: 0 };
        row();
        const up = size * rand(1.1, 1.6);
        const opts = { land: false, ease: true };
        const from = this.pos.x;
        const over = (yield* this.flyTo({ x: from + (x - from) * 0.3, y: up }, opts)) && (yield* this.flyTo({ x: from + (x - from) * 0.75, y: up }, opts));
        if (!over || !(yield* this.flyTo({ x, y: 0 }, { ease: true }))) yield* this.moveOnGround(x, 1, true);
        this.claim = null;
        yield* this.stepToDepth();
      } else {
        // On to its place by now, short of the next bird in its row.
        const next = Math.min(...f.birds.filter((o) => o !== this && Math.abs(o.depthTo - this.depthTo) < size * 0.1).map((o) => (o.onGround ? o.pos.x : (o.claim?.x ?? Infinity * dir)) * dir).filter((x) => x > this.pos.x * dir));
        const x = Math.min(at(now()) * dir, next - (MIN_GAP + 0.03) * size) * dir;
        // Never the same spot twice: with no room to go on, it looks up till there is.
        if (fed && (x - this.pos.x) * dir < size * 0.13) {
          return yield* this.lookAround(0.3);
        }
        if ((x - this.pos.x) * dir > 0.25) yield* this.moveOnGround(x, 0.7, true);
      }
      yield* step();
      fed = true;
    }.bind(this);
    while (now() < until + after / 2) yield* round();
    // Feeding on till all are done: they stop together, or the rows would close up into one while some still feed.
    yield* this.regroup(round);
  }

  /** The whole flock feeds at once, a perch or spot each, with a contact call as it starts. Listed by flocking families. */
  *feedTogether(): Script {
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
   * For a flock that feeds up in a tree: the first bird moves the flock's room (see Flock.moveTo) to the middle of the
   * food left, the crown with most of it, not the ground under the tree that a feeding flock's room otherwise goes to.
   */
  protected feedUp() {
    const f = this.flock;
    const units = this.meal && this.world.food.find((k) => k.kind === this.meal!.kind)?.units.filter((u) => !u.gone);
    if (!f || f.birds[0] !== this || !units?.length) return;
    const mid = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];
    f.moveTo(mid(units.map((u) => u.x)), mid(units.map((u) => u.y)));
  }

  /** The other birds in the behavior's story go, and with them whatever they were feeding on. */
  dismiss() {
    for (const o of this.party) {
      this.world.feeders.delete(o);
      this.world.restore(o);
    }
    this.others = null;
    this.party = [];
  }

  /** The middle of each tree a food in pieces is in, left to right: pieces over 15 apart are in different trees. */
  private groves(): Vec[] {
    const units = [...(this.world.food.find((k) => k.kind === this.meal?.kind)?.units ?? [])].sort((a, b) => a.x - b.x);
    const trees: Vec[][] = [];
    units.forEach((u, i) => (i && u.x - units[i - 1].x < 15 ? trees[trees.length - 1].push(u) : trees.push([u])));
    const mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
    return trees.map((t) => ({ x: mid(t.map((u) => u.x)), y: mid(t.map((u) => u.y)) }));
  }

  /**
   * A flock working through the trees: `seconds` in each of `trees`, the nearest first, every bird making `visit` after
   * visit (false when nothing is free) with a contact call every third one, and each flying on to the next tree as it
   * finishes where it is. The flock's first bird moves the room (see Flock.moveTo). `guests`, birds of other species
   * that travel with it, come in from the near edge, forage their own way in the flock's room, and leave at the end.
   */
  protected *treeToTree(visit: () => Script<boolean>, { seconds = 9, trees = 2, guests }: { seconds?: number; trees?: number; guests?: () => Bird[] } = {}): Script {
    const f = this.flock;
    if (!f) return void (yield* visit());
    const start = this.world.time;
    const me = f.birds.indexOf(this);
    let mixed: Flock | null = null;
    if (me === 0) {
      const c = f.center().x;
      const route = this.groves().sort((a, b) => Math.abs(a.x - c) - Math.abs(b.x - c)).slice(0, trees);
      let leg = -1;
      const go = () => {
        f.moveTo(route[++leg].x, route[leg].y);
        if (mixed) mixed.area = f.area;
        for (const g of this.party) this.forageAlong(g);
      };
      go();
      this.party = guests?.() ?? [];
      if (this.party.length) {
        // Guests keep to the flock's room and clear of its birds, but the flock is not theirs to lead or count.
        mixed = new Flock(this.party[0]);
        mixed.birds = [...this.party, ...f.birds];
        mixed.area = f.area;
        const left = route[0].x < STAGE.width / 2;
        this.party.forEach((g, i) => {
          g.flock = mixed;
          g.pos = { x: left ? -11 - 3 * i : STAGE.width + 11 + 3 * i, y: route[0].y + 3 * (i - 1) };
          g.pose.facing = left ? 1 : -1;
          g.airborne = true;
          this.forageAlong(g);
        });
      }
      this.others = (dt) => {
        if (leg < route.length - 1 && this.world.time - start >= seconds * (leg + 1)) go();
        for (const g of this.party) {
          if (mixed!.away && offStage(g)) continue;
          g.update(dt);
          if (!g.current && !mixed!.away) this.forageAlong(g);
        }
      };
    }
    yield* this.wait(this.stagger * 1.5 + 0.05);
    for (let i = me; this.world.time - start < seconds * trees; i++) {
      const fed = yield* visit();
      if (i % 3 === 0) yield* this.callOut();
      if (!fed) {
        if (!this.inBox(this.pos)) yield* this.toPerch();
        yield* this.lookAround(0.5);
      }
    }
    if (mixed) {
      // No room holds the guests any more.
      (mixed as Flock).away = true;
      yield* this.partyLeaves();
    }
    yield* this.relax();
  }

  /** Sets `guest` foraging its own way, a gleaner on the pieces of this bird's food in the room (see treeToTree). */
  private forageAlong(guest: Bird) {
    guest.perform('forage');
    if (guest.meal && this.meal) guest.meal = guest.mealOf(this.meal.kind);
  }

  /** How this bird feeds when the whole flock feeds together (see feedTogether): its own forage, unless that needs a partner. */
  protected feedInFlock(): Script {
    return this.forage();
  }

  /** Until every bird of the flock doing this behavior has got to this point of it too (15 s at most), goes on doing `meanwhile`. */
  protected *regroup(meanwhile: () => Script): Script {
    const n = ++this.met;
    const until = this.world.time + 15;
    let doing = meanwhile();
    while (this.world.time < until && this.group.some((b) => b.current === this.current && b.met < n)) {
      if (doing.next(yield).done) doing = meanwhile();
    }
    yield* this.relax(0.1);
  }

  /**
   * Flushed off the ground: a call, a spring into the air, off in the species' own flight to a place `out` from here,
   * round in a circle and a half and more, `height` up and `tall` (see soarCircles), and back down in steps, level between drops, to land where it rose.
   * A flock goes up one after another within a moment and circles together, each bird keeping its own side of the flock.
   */
  protected *flushAndReturn({ out = 28, height = 17, radius = this.group.length > 1 ? 8 : 11, tall = 2, steps = 3 }: { out?: number; height?: number; radius?: number; tall?: number; steps?: number } = {}): Script {
    const home = { ...this.pos };
    const box = this.box;
    const mates = this.group.length > 1;
    const c = mates && this.flock ? this.flock.center().x : home.x;
    const dir = (box ? c > (box.x[0] + box.x[1]) / 2 : c > this.mid) ? -1 : 1;
    // Its own place in the flock, drawn in enough that the whole flock circles as one, with room for all of it.
    const own = mates ? { x: (home.x - c) * 0.6, y: rand(-3, 3) } : { x: 0, y: 0 };
    const half = Math.max(...this.group.map((b) => Math.abs(b.pos.x - c))) * 0.6 + radius;
    const [lo, hi] = box?.x ?? [3, STAGE.width - 3];
    const top = Math.min(height, (box?.y[1] ?? this.sky) - 6) + own.y;
    yield* this.wait(this.stagger);
    // The notes come just before it takes wing. In a flock a few of the calls are written out, not one over another.
    if (!mates || (this.flock?.station(this).rank ?? 0) < 2) this.say(this.ecology.call, 1.6);
    yield* this.poseTo({ beakOpen: 1, crouch: 0.4 }, 0.1);
    yield* this.poseTo({ beakOpen: 0 }, 0.1);
    yield* this.flyTo({ x: this.within(home.x + dir * 3, 3), y: 8 }, { land: false, speed: 1.2 });
    const mid = (hi - lo < 2 * half ? (lo + hi) / 2 : clamp(c + dir * out, lo + half, hi - half)) + own.x;
    const w = (this.cruise * 0.8) / radius;
    yield* this.soarCircles((1.75 * TAU) / w, { x: mid, y: top }, radius, { rise: 0, flapping: true, from: -dir as 1 | -1, tall });
    const high = this.pos.y;
    for (let i = 1; i < steps; i++) {
      const y = high * (1 - i / steps);
      // Down a step, then on level: toward home, or, already over it, on the way it is going, to turn back on a later step.
      const x0 = this.pos.x;
      const dx = home.x - x0;
      let run = (Math.abs(dx) > 7 ? Math.sign(dx) : this.pose.facing) * Math.max(7, Math.abs(dx) / (steps - i + 1));
      if (this.within(x0 + run, 3) !== x0 + run) run = -run;
      yield* this.flyTo({ x: x0 + run * 0.35, y }, { land: false, speed: 0.7 });
      yield* this.flyTo({ x: x0 + run, y }, { land: false, speed: 0.7 });
    }
    yield* this.flyTo(home, { ease: true, speed: 0.8 });
    yield* this.relax();
  }

  /** Waits, 10 s at most, until every bird of the flock is out of sight past an edge. */
  protected *untilAllOff(f: Flock): Script {
    for (let t = 0; t < 10 && !f.birds.every(offStage); t += 0.25) yield* this.wait(0.25);
  }

  /** One contact call, the bill open while it lasts. */
  protected *callOut(open = 0.3): Script {
    this.say(this.ecology.call, 1.2);
    yield* this.poseTo({ beakOpen: 1, head: 0.3 }, 0.1);
    yield* this.wait(open);
    yield* this.poseTo({ beakOpen: 0, head: 0 }, 0.1);
  }

  /**
   * A flock feeding on the ground with `lookouts` of its birds (the first to set off) keeping watch, heads up and
   * calling now and then, while the rest feed: each from a perch of `kinds` in the flock's room if there is one, else
   * standing at the edge of the group. The feeders spread out over the foods the behavior lists, each in its own place
   * in a row `spacing` body lengths apart, and work the food within reach of it.
   */
  protected *feedWithSentinels(lookouts: number, kinds: PerchKind[], spacing: number, rounds = 4): Script {
    const f = this.flock;
    if (!f) return yield* this.forage();
    const order = [...f.birds].sort((p, q) => f.delay(p) - f.delay(q));
    const k = order.indexOf(this);
    if (k < lookouts) {
      const perch = this.findPerch(kinds, 'near');
      if (perch) yield* this.flyTo(perch);
      else {
        // At the end of the group, one each side, clear of the others.
        const b = this.box;
        const x = b ? (k % 2 ? b.x[0] + 2 : b.x[1] - 2) : this.pos.x;
        yield* this.travelTo({ x: this.world.clampLand(x), y: 0 });
      }
      const rest = this.restingPose();
      for (let i = 0; i < rounds; i++) {
        // Standing tall, neck stretched up: plainly not feeding.
        yield* this.poseTo({ neck: rest.neck + 0.5, neckExt: rest.neckExt + 0.3, pitch: rest.pitch + 0.15 }, 0.2);
        yield* this.lookAround(rand(1.6, 2.4));
        yield* this.callOut();
      }
      return yield* this.relax();
    }
    // Its place in a row over all the food in the flock's room (the stretches of each food laid end to end), out to
    // where its bill still reaches the food (a peck turns it to the food); the food at that place is its own.
    const b = this.box;
    const reach = this.groundReach;
    const land = this.world.habitat.land;
    const parts = this.foods
      .map((kind) => ({ kind, x: this.world.site(kind)?.x }))
      .filter((p): p is { kind: FoodKind; x: [number, number] } => !!p.x)
      .map((p) => ({ kind: p.kind, lo: Math.max(p.x[0] - reach * 0.8, b?.x[0] ?? -Infinity, land[0] + 1), hi: Math.min(p.x[1] + reach * 0.8, b?.x[1] ?? Infinity, land[1] - 1) }))
      .filter((p) => p.hi > p.lo)
      .sort((p, q) => p.lo - q.lo);
    // Overlapping foods (worms and grasshoppers in one lawn) are one stretch, the first listed food's.
    const runs: typeof parts = [];
    for (const p of parts) {
      const last = runs[runs.length - 1];
      if (last && p.lo <= last.hi) last.hi = Math.max(last.hi, p.hi);
      else runs.push({ ...p });
    }
    if (!runs.length) return yield* this.forage();
    const total = runs.reduce((sum, r) => sum + r.hi - r.lo, 0);
    // The feeders alone, in the order they stand, evenly over the food (no closer than `spacing` body lengths where there is room).
    const feeders = order.slice(lookouts).sort((p, q) => p.pos.x - q.pos.x);
    const step = Math.min(total / feeders.length, spacing * this.size);
    let along = total / 2 + (feeders.indexOf(this) - (feeders.length - 1) / 2) * step;
    const run = runs.find((r) => (along -= r.hi - r.lo) <= 0) ?? runs[runs.length - 1];
    const home = clamp(run.hi + Math.min(0, along), run.lo, run.hi);
    // In a lawn of two foods, the one under it: the narrower one where it is on both.
    const here = parts.filter((p) => home >= p.lo - 0.01 && home <= p.hi + 0.01).sort((p, q) => p.hi - p.lo - (q.hi - q.lo));
    this.feedOn((here[0] ?? run).kind);
    yield* this.toGround();
    // Kept clear of the others by its place in the row: it walks there exactly, and works the food a step either side.
    yield* this.moveOnGround(home, 1, true);
    for (let i = 0; i < rounds; i++) {
      yield* this.moveOnGround(clamp(home + rand(-0.8, 0.8), run.lo, run.hi), 1, true);
      // At the edge of the food it turns to it, if it walked there facing away.
      const site = this.meal?.site.x;
      if (site && (this.billTip().x < site[0] || this.billTip().x > site[1])) this.pose.facing = this.pos.x < (site[0] + site[1]) / 2 ? 1 : -1;
      yield* this.peck(Math.ceil(rand(1, 3)));
    }
    yield* this.relax();
  }

  /**
   * Pick `count` berries or other fruit from a plant, one at a time: reach out in pose `reach`, pluck one, and
   * swallow it whole with a toss of the head. Tanagers, and waxwings stripping a tree together. With `hang`, that
   * share of the pieces it tips over for and picks hanging upside down by its feet, holding `hangPose` (wings and tail
   * half open for balance), and the next piece after a hang is a lower one where there is one: it drops down the tree.
   */
  protected *swallowFruit(reach: Partial<NumericPose>, count: number, { hang = 0, hangPose = {}, hangFirst = false }: { hang?: number; hangPose?: Partial<NumericPose>; hangFirst?: boolean } = {}): Script {
    let below = Infinity;
    for (let i = 0, waits = 0; i < count; i++) {
      // `hangFirst`: its first piece is taken hanging, if one can be, so a run always shows it.
      let upside = (hangFirst && i === 0) || Math.random() < hang;
      let berry = this.pieceInReach(reach, upside, below);
      if (!berry && upside) berry = this.pieceInReach(reach, (upside = false), below);
      if (!berry) {
        // In a crowded flock every berry within reach may have a bird at it: it waits its turn a moment.
        if (!this.flock?.on || ++waits > 3) return;
        yield* this.lookAround(rand(0.6, 1.2));
        i--;
        continue;
      }
      yield* this.reachFor(berry, { ...reach, ...(upside ? hangPose : {}) }, { hold: Infinity, hang: upside });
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

  /**
   * The flock perched in rows, about `perRow` to a perch, on perches of `kinds`, `spacing` body lengths apart where
   * there is room (see Flock.seat). False if there is nowhere to perch.
   */
  protected *perchInRows(kinds: PerchKind[], perRow: number, spacing: number): Script<boolean> {
    const seat = this.flock ? this.flock.seat(this, kinds, perRow, this.size * spacing) : this.findPerch(kinds, 'near');
    if (!seat) return false;
    yield* this.wait(this.stagger * 1.5);
    yield* this.flyTo(seat);
    return true;
  }

  /**
   * Up onto perches of `kinds`, the flock seated on them together (see Flock.seat: its room moves to where the perches
   * are, so it goes up into the trees even from the ground), calling and singing in `bursts`. With `roost`, the flock
   * then flies low into perches of those kinds (a dense shrub: in among its leaves) and goes on calling there. `pause`
   * is the range of seconds between one bird's calls.
   */
  protected *chorusIn(kinds: PerchKind[], { bursts = 8, roost, pause }: { bursts?: number; roost?: PerchKind[]; pause?: [number, number] } = {}): Script {
    if (!(yield* this.perchInRows(kinds, 3, 1))) {
      // With no seat left for it, a perch of its own near the others, else it calls from the ground beside them.
      yield* this.wait(this.stagger * 1.5);
      const perch = this.findPerch(kinds, 'any');
      if (perch) yield* this.flyTo(perch);
      else if (this.box) yield* this.travelTo(this.groundSpot(this.pos.x, 0));
    }
    yield* this.callBursts(bursts, pause);
    // In among the leaves, low: at a roost every perch "not so high as to be conspicuous" fills (Allen, in
    // research/birds/icteridae.md).
    const seat = roost && (this.flock ? this.flock.seat(this, roost, 8, this.size * 0.8, false, true) : this.findPerch(roost, 'near'));
    if (seat) {
      // Low: down to just over the cover early on the way, then in.
      yield* this.flyTo({ x: this.pos.x + (seat.x - this.pos.x) * 0.3, y: Math.min(this.pos.y, seat.y + 1.5) }, { land: false });
      yield* this.flyTo(seat);
      yield* this.callBursts(6, pause);
    }
    yield* this.relax();
  }

  /** Calls and songs in `n` bursts, `pause` seconds apart, the bill open for each: a noisy flock, many calling at once. */
  protected *callBursts(n: number, [p0, p1]: [number, number] = [0.3, 1.2]): Script {
    for (let i = 0; i < n; i++) {
      yield* this.wait(rand(p0, p1));
      // A song holds the bill open longer than a call: a blackbird's runs about 0.8 to 1.6 s (Saunders, in
      // research/birds/icteridae.md).
      const song = Math.random() < 0.5 ? this.ecology.song : undefined;
      this.say(song ?? this.ecology.call, 1.5);
      yield* this.poseTo({ beakOpen: 0.6 }, 0.1);
      yield* this.wait(song ? 0.9 : 0.4);
      yield* this.poseTo({ beakOpen: 0 }, 0.1);
    }
  }

  /**
   * A raft: the flock swims into a tight cluster on the water and rests, hunched. With `splash`, each bird beats
   * the water as it bunches up. Listed by swimming birds. `opts` loosen it: `spacing` and `mates` (body lengths
   * between birds, and between the two of a pair; see rowSpot), `inshore` (units out from the waterline it rests
   * within), `doze` (rests in bouts of dozing, head sunk and bill drooping, between short looks round) and `neckIn` (how far
   * the neck stays out at rest, for a long-necked bird that draws it in: Pose.neckExt).
   */
  *raftTogether(splash = false, opts: { spacing?: number; mates?: number; inshore?: number; doze?: boolean; neckIn?: number; splashes?: number; then?: () => Script } = {}): Script {
    const water = this.world.habitat.water;
    if (!water || !this.ecology.swims) return yield* this.relax();
    // Its place in the row, taken before anyone moves: every bird sorts the same positions, so no two take one spot.
    // Within the flock's box too, where it can swim to.
    const box = this.box?.x ?? [0, 100];
    const lo = Math.max(water.from + 5, box[0]);
    const hi = Math.min(opts.inshore ? water.from + opts.inshore : 95, box[1]);
    const spot = this.rowSpot(lo, Math.max(lo, hi), opts.spacing ?? 0.6, opts.mates).x;
    yield* this.toWater();
    // Exactly there: rowSpot keeps it clear of the others, and a step aside would land on a neighbour's spot.
    yield* this.moveOnGround(spot, 1, true);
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
   * High-tide roost: the flock packs into a tight row on the upper beach, all facing the same way, hunched. Listed
   * by the shorebirds. With `sleep` it is a sleeping flock instead (see sleepInFlock). `opts`: `spacing` and `mates` (body lengths between birds and between the two of a pair, see
   * rowSpot), `loaf` (some sleep, the rest preen), `onRocks` (the row is centred on the rocks, and the birds over them
   * stand on top) and `spread` (at the end they spread out over the shore, away from each other, to feed again).
   */
  *roostTogether(opts: { spacing?: number; loaf?: boolean; sleep?: boolean; mates?: number; onRocks?: boolean; spread?: boolean } = {}): Script {
    const { land, water, props } = this.world.habitat;
    const rocks = opts.onRocks ? props.filter((o) => o.kind === 'rock') : [];
    const around = rocks.length ? (Math.min(...rocks.map((o) => o.x - o.w / 2)) + Math.max(...rocks.map((o) => o.x + o.w / 2))) / 2 : undefined;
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
    yield* this.wait(this.stagger * 2);
    // Sleepers on their feet stand nearer the viewer than those lying down, so their legs show.
    if (opts.sleep && this.sleepRole !== 'lie') this.depthTo = this.size * 0.25;
    yield* this.travelTo({ x: spot.x, y });
    if (this.onGround && y === 0) yield* this.moveOnGround(spot.x, 1, true);
    if (opts.sleep) {
      // The rest of the way toward the viewer (see depth), in small steps.
      yield* this.stepToDepth();
      return yield* this.sleepInFlock();
    }
    // Into the wind: the same way for everyone.
    this.pose.facing = water && water.from > spot.center ? 1 : -1;
    const rest = this.restingPose();
    if (!opts.loaf) {
      yield* this.poseTo({ crouch: 0.4, neck: rest.neck - 0.25, head: 0.2 }, 0.5);
      yield* this.wait(rand(8, 12));
      return yield* this.relax();
    }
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

  /** What it does in a sleeping flock: two birds spread through it watch, every third sleeps standing, the rest lie down. */
  private get sleepRole(): 'watch' | 'stand' | 'lie' {
    const n = this.group.length;
    const i = this.group.indexOf(this);
    if (n > 3 && (i === 1 || i === (n >> 1) + 1)) return 'watch';
    return i % 3 === 2 ? 'stand' : 'lie';
  }

  /**
   * Asleep in its place in the flock: most birds crouched on the ground, every third standing on one foot, all opening
   * their eyes for a look round from time to time; two birds spread through the flock stay awake and watch.
   */
  protected *sleepInFlock(seconds = rand(11, 14)): Script {
    const end = this.world.time + seconds;
    const rest = this.restingPose();
    if (this.sleepRole === 'watch') {
      while (this.world.time < end) {
        yield* this.poseTo({ neck: rest.neck + 0.3, neckExt: 1.6, pitch: rest.pitch + 0.15 }, 0.25);
        yield* this.lookAround(rand(1.5, 3));
        // Round to watch the other way.
        this.pose.facing = this.pose.facing === 1 ? -1 : 1;
      }
      return yield* this.relax();
    }
    const stance = this.sleepRole === 'stand' ? { crouch: 0.1, legUp: 1 } : { crouch: 0.95, pitch: 0.05 };
    yield* this.wait(rand(0, 0.8));
    while (this.world.time < end) {
      yield* this.poseTo({ ...stance, neck: rest.neck - 0.6, neckExt: 0.5, head: -0.25, eyeShut: 1, puff: 0.5 }, 0.5);
      yield* this.wait(Math.min(rand(3, 5), Math.max(0, end - this.world.time)));
      if (this.world.time >= end) break;
      yield* this.poseTo({ neck: rest.neck, neckExt: 1, head: 0.1, eyeShut: 0 }, 0.25);
      yield* this.wait(rand(0.5, 1));
    }
    yield* this.relax(0.4);
  }

  /** A flock that leaves the scene (a behavior with `leaves`) comes back in this many groups, from both edges in turn, a few seconds apart. */
  protected awayGroups = 1;
  /** Where a flock that left settles when it comes back: a seat each on these perches (a night roost), else where the flock's plan puts it. */
  protected awayRoost: PerchKind[] | null = null;

  /** Whether the flock moves off as one loose flock, all in the air together, and comes down on one patch of ground (see crossAsOne), instead of each bird flying to a spot of its own. */
  protected fliesAsOne = false;
  /** The height, in body lengths, such a flock keeps level at all the way across (a low, straight flier); null: over in a shallow arc. */
  protected flockLevel: number | null = null;

  /**
   * One loose flock across the scene: the birds lift off within a second of the first, close up to a place each in the
   * flock (rising and dipping in bounds of their own, if they fly in bounds), all go the same way, and come down in a loose
   * bunch, three deep, on the open ground at the far side. Every bird must start it in the same step.
   */
  private *crossAsOne(f: Flock): Script {
    const start = this.world.time;
    const size = Math.max(...f.birds.map((b) => b.size));
    const n = f.birds.length;
    const c0 = f.center();
    const [lo, hi] = this.world.habitat.land;
    // A loose bunch, not an even row: the gaps between neighbors all differ (by the birds' own delays, which everyone can
    // work out alike), none under MIN_GAP, and neighbors stand at different depths.
    const order = [...f.birds].sort((a, b) => a.pos.x - b.pos.x);
    const late = Math.max(...order.map((b) => f.delay(b)), 0.01);
    const spots: { x: number; row: number }[] = [];
    const i = order.indexOf(this);
    for (const b of order) {
      const last = spots[spots.length - 1];
      const u = f.delay(b) / late;
      spots.push(last ? { x: last.x + size * (MIN_GAP + 0.02 + 0.35 * u * u), row: (last.row + (u > 0.4 ? 1 : 2)) % 3 } : { x: 0, row: 0 });
    }
    const half = spots[n - 1].x / 2;
    const end = c0.x > (lo + hi) / 2 ? lo + half : hi - half;
    const home = { x: end - half + spots[i].x, y: 0 };
    const dir = end > c0.x ? 1 : -1;
    const place = flockPlaces(n, { x: size * 2.6, y: size })[i];
    const secs = Math.max(3.6, 1.2 + (Math.PI * Math.abs(end - c0.x)) / (1.7 * this.cruise));
    const lift = f.delay(this) * 0.6;
    const down = secs - f.delay(this) * 0.3;
    // The room goes to where they come down; until then nothing holds them (their places are worked out).
    if (f.birds[0] === this) f.moveTo(end);
    this.claim = home;
    this.depthTo = spots[i].row * size * 0.35;
    if (!this.airborne) {
      yield* this.wait(lift);
      yield* this.takeOff({ x: end, y: this.flockLevel === null ? 20 : size * this.flockLevel });
    }
    const from = { ...this.pos };
    const left = this.world.time - start;
    const { restPose, flapDuty, cyclePeriod, boundDepth = 1 } = this.flight;
    const bound = restPose === 'folded' && flapDuty < 1 ? size * 0.2 * boundDepth : 0;
    this.airTime = 0.1 + Math.random() * cyclePeriod;
    const smooth = (v: number) => ease(clamp(v, 0, 1));
    const p = this.pose;
    for (let t = left; t < down; ) {
      const dt = yield;
      t += dt;
      this.airTime += dt;
      const s = 0.5 - 0.5 * Math.cos((Math.PI * Math.min(t, secs)) / secs);
      const phase = (this.airTime % cyclePeriod) / cyclePeriod;
      const wave = phase < flapDuty ? smooth(phase / flapDuty) : 1 - smooth((phase - flapDuty) / (1 - flapDuty));
      const joined = smooth((t - left) / 1.1);
      const landing = smooth((t - down + 1.2) / 1.2);
      const course = this.flockLevel === null ? c0.y * (1 - s) + size * 2.8 * Math.sin(Math.PI * s) : size * this.flockLevel;
      const at = { x: c0.x + (end - c0.x) * s + place.x, y: course + place.y + bound * (wave - 0.5) };
      // One that set off ahead of the rest flies on slowly until they are up with it, never back to them (only to its own place, if it is past that).
      const togo = (home.x - this.pos.x) * dir;
      const slowest = togo < 0 ? -Infinity : Math.min(0.25 * this.cruise * dt, togo);
      const x = clamp(this.pos.x + dir * Math.max(slowest, ((from.x + (at.x - from.x) * joined) * (1 - landing) + home.x * landing - this.pos.x) * dir), 1, 99);
      const y = Math.max(this.restY(x) + 0.3 * joined * (1 - landing), (from.y + (at.y - from.y) * joined) * (1 - landing) + home.y * landing);
      this.vel = { x: (x - this.pos.x) / dt, y: (y - this.pos.y) / dt };
      this.pos = { x, y };
      const was = p.pitch;
      this.flightPose(landing > 0.3 || joined < 0.5 || phase < flapDuty);
      // Level or tipped up as it comes down, not nose first.
      const aim = p.pitch * (1 - landing) + 0.35 * landing;
      p.pitch = was + clamp(aim - was, -5 * dt, 5 * dt);
    }
    this.pos = home;
    const pitch = p.pitch;
    this.touchDown();
    p.pitch = pitch;
    yield* this.relax(0.2);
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

  /**
   * Fly with the flock in formation to where it is going (see Flock): up to `height`, across, and down to this
   * bird's own landing spot. Each bird flies the same course offset to its station, so the shape holds as they
   * go: a V (the arms a step back and a little above or below the bird ahead, seen from the side) or one long,
   * wavering line.
   *
   * `unison` (a line only) flies single file in step, the way pelicans travel: each bird's place is its order
   * along the way it goes, so none cross; as far apart as one frame holds the whole line; all at `height`, however
   * low, flapping and gliding together on the world's clock (see `unison`). With `overWater` the line heads out over
   * the water and, going out, the birds come down on it in a row.
   *
   * A V that leaves the scene (a flock behavior with `leaves`, see Flock.away) crosses the whole of it: see crossInV.
   */
  protected *formationFlight(shape: 'V' | 'line', height: number, { unison = false, overWater = false } = {}): Script {
    const f = this.flock;
    if (!f) return yield* this.fly();
    if (unison && shape === 'line') return yield* this.lineInUnison(f, height, overWater);
    const { rank, side } = f.station(this);
    const step = Math.min(this.size * 1.1, (shape === 'V' ? 90 : 60) / f.birds.length);
    const back = shape === 'V' ? rank * step : (2 * rank - (side > 0 ? 1 : 0)) * step;
    const up = shape === 'V' ? side * rank * step * 0.45 : Math.sin(rank * 1.7) * step * 0.3;
    const y = clamp(Math.min(height, this.flight.ceiling) + up, 5, STAGE.top - 4);
    f.depart();
    if (f.away && shape === 'V') return yield* this.crossInV(f, Math.min(height, this.flight.ceiling) + side * rank * step * 0.25, back, overWater);
    const dir = f.heading;
    const dest = f.destination(this) ?? this.findPerch(undefined, 'far') ?? this.groundSpot(f.course.to, 6);
    yield* this.wait(this.stagger);
    yield* this.flyTo({ x: this.within(f.course.from + dir * 10 - dir * back, 2), y }, { land: false });
    yield* this.flyTo({ x: this.within(f.course.to + dir * 6 - dir * back, 2), y }, { land: false });
    if (!(yield* this.flyTo(dest)) && dest.y <= 0.05) yield* this.moveOnGround(dest.x);
    yield* this.relax();
  }

  /**
   * A V that crosses the whole scene (see formationFlight): off out of sight by one edge, then back in from it
   * already in formation, at `y` and `back` behind the lead, unhurried across to the far side, and down there, on the
   * water in a row with `overWater` (the flock's room moves there), else where the flock was going. Its arms step up
   * and down less than a V that stays (a quarter of a step per place), so the whole V fits the flock's frame.
   */
  private *crossInV(f: Flock, height: number, back: number, overWater: boolean): Script {
    const y = clamp(height, 5, STAGE.top - 4);
    // Out by the land side to come back over the land and on out across the water (`overWater`), else the nearer side.
    const water = overWater ? this.world.habitat.water : undefined;
    const left = water ? water.from > STAGE.width / 2 : f.course.from < STAGE.width / 2;
    const edge = left ? -15 : STAGE.width + 15;
    const dir = edge < 0 ? 1 : -1;
    yield* this.wait(this.stagger);
    yield* this.flyTo({ x: edge, y: Math.min(14, this.flight.ceiling) }, { land: false });
    yield* this.untilAllOff(f);
    // Out of sight at the edge, each bird takes its height, and sets off as far behind the lead as its station.
    const speed = 0.4;
    this.pos = { x: edge, y };
    this.pose.facing = dir;
    this.airTime = 0;
    yield* this.wait(back / (this.flight.cruiseSpeed * SPEED * speed));
    // Already under way inward, level, so it doesn't swing round and climb as it comes in.
    this.vel = { x: dir * this.flight.cruiseSpeed * SPEED * speed, y: 0 };
    // Where it comes down: with `overWater`, a row on the water from its far end back, in station order, so none
    // crosses another coming down; the flock's room goes there.
    const wet = overWater && this.ecology.swims ? this.world.swimRange() : null;
    let dest: Vec;
    let room: number | null = null;
    if (wet) {
      const n = f.birds.length;
      const order = (b: Bird) => 2 * f.station(b).rank + (f.station(b).side < 0 ? 1 : 0);
      const k = [...f.birds].sort((a, b) => order(a) - order(b)).indexOf(this);
      const gap = Math.min(f.gap, (wet[1] - wet[0]) / Math.max(1, n));
      const end = dir > 0 ? wet[1] - 1 : wet[0] + 1;
      dest = { x: end - dir * k * gap, y: 0 };
      room = end - (dir * (n - 1) * gap) / 2;
    } else dest = f.destination(this) ?? this.findPerch(undefined, 'far') ?? this.groundSpot(f.course.to, 6);
    // Across at height, the shape held (every bird flies the same course offset by its station), each on until it is
    // over its place, then down. The flock has no room while it is away (see box), so nothing holds the V down to the
    // room it left; the room comes back, over where they land, as the first comes down.
    const far = wet ? dest.x : (dir > 0 ? STAGE.width - 8 : 8) - dir * back;
    yield* this.flyTo({ x: far, y }, { land: false, speed });
    if (f.away) {
      f.away = false;
      if (room !== null) f.moveTo(room);
    }
    if (!(yield* this.flyTo(dest)) && dest.y <= 0.05) yield* this.moveOnGround(dest.x);
    yield* this.relax();
  }

  /**
   * A flock behavior with `leaves`, for geese: `trips` across the sky in formation, then a landing. Every bird must
   * start it in the same step: each trip is flown by the world's clock, so all are in the same shape at the same moment.
   * - `up` (first): off the ground or the water and climbing the long way across, forming a V as they go, out of sight at the edge.
   * - `off` (first): away out of sight by the near edge.
   * - `pass`: back in from that edge and across at `height`, a wavering line that spreads into a V, and out at the far side.
   *   Last for a behavior whose flock is then `gone` (BehaviorSpec.leaves).
   * - `line` (last): in from the edge farther from where they land, a wavering line, each bird dropping out of it over its place.
   * They call back and forth all the way. `speed` is a share of cruising speed.
   */
  protected *travelInFormation(trips: ('up' | 'off' | 'pass' | 'line')[], height: number, speed = 0.4): Script {
    const f = this.flock;
    if (!f?.away) return yield* this.fly();
    const n = f.birds.length;
    const size = Math.max(...f.birds.map((b) => b.size));
    const v = this.cruise * speed;
    const c = f.center().x;
    // The whole shape in one frame, with the length of a bird to spare.
    const room = FRAME.width - size * 1.8;
    const step = { v: Math.min(size, room / Math.max(1, Math.ceil((n - 1) / 2))), line: Math.min(size, (room + size * 0.6) / Math.max(1, n - 1)) };
    // A line slants up from its front, each bird clear of the next one's wings, as steep as one frame has height for.
    const slant = Math.min(size * 0.3, (FRAME.height - size * 1.2) / Math.max(1, n - 1));
    // Just out of sight past the edge, wings and all: no farther, so the sky isn't left empty between trips.
    const edge = size * 0.8;
    // Where each lands, before the plan's room moves; a flock with no plan for the ground comes down round where it was.
    const spots = f.birds.map((b) => f.destination(b)?.x ?? c).sort((a, b) => a - b);
    const landing = spots.reduce((a, b) => a + b, 0) / n;
    f.depart();
    let dir: 1 | -1 = trips[0] === 'up' ? (c < STAGE.width / 2 ? 1 : -1) : c < STAGE.width / 2 ? -1 : 1;
    // In the order they stand in, front first, and it stays that way, so none crosses the rest.
    let k = [...f.birds].sort((a, b) => (b.pos.x - a.pos.x) * dir).indexOf(this);
    const start = this.world.time;
    let begins = start;
    for (const trip of trips) {
      const first = trip === trips[0];
      const home = trip === 'line' ? (dir = landing > STAGE.width / 2 ? 1 : -1) && (dir > 0 ? spots[n - 1 - k] : spots[k]) : null;
      const out = STAGE.width / 2 + dir * (STAGE.width / 2 + edge);
      const x0 = first ? Math.max(...f.birds.map((b) => b.pos.x * dir)) * dir + dir * 2 : STAGE.width - out;
      const RAMP = first ? 1.5 : 0;
      // Until the last bird of the longest shape is out of sight.
      const ends = begins + (Math.abs(out - x0) + room) / v + RAMP / 2;
      // The front of the flock is over the middle of the scene halfway through a pass: by then the line has begun to open out.
      const opens = begins + (Math.abs(out - x0) * 0.5) / v;
      const at = (now: number) => {
        const t = now - begins;
        const line = trip === 'line' ? 1 : trip === 'pass' ? 1 - ease(clamp((now - opens) / 2, 0, 1)) : 0;
        const rank = Math.ceil(k / 2);
        const back = line * k * step.line + (1 - line) * rank * step.v;
        const lift = (1 - line) * (k % 2 ? 1 : -1) * rank * step.v * 0.3 + line * ((k - (n - 1) / 2) * slant + size * 0.22 * Math.sin(1.9 * t - k * 0.6));
        const lead = t < RAMP ? (t * t) / (2 * RAMP) : t - RAMP / 2;
        return { x: x0 + dir * (v * lead - back), y: height * (first ? ease(clamp(t / 3.2, 0, 1)) : 1) + lift };
      };
      if (first && !this.airborne) {
        yield* this.wait(this.stagger * 0.7);
        yield* this.takeOff({ x: out, y: height });
      } else if (!first) {
        this.pos = at(this.world.time);
        // Out of sight: no roll over to turn round (rollOver).
        this.pose.facing = this.lastFacing = dir;
      }
      this.airTime = Math.random();
      const t0 = this.world.time;
      const p0 = at(t0);
      const gap = first ? { x: this.pos.x - p0.x, y: this.pos.y - p0.y } : { x: 0, y: 0 };
      // Back and forth: every third second each, one after another from up and down the line, so some are always calling.
      let next = begins + ((k * 4) % n) * (3 / n);
      let open = 0;
      while (this.world.time < ends) {
        // Over its way down: enough room ahead for a long slant.
        if (home !== null && (home - this.pos.x) * dir < this.pos.y * 1.3 + 4) break;
        const dt = yield;
        this.airTime += dt;
        const now = this.world.time;
        const w = 1 - ease(clamp((now - t0) / 2.4, 0, 1));
        const q = at(now);
        // Falling in, a bird ahead of its place waits for it at an easy pace; it never backs up.
        const x = first ? this.pos.x + dir * clamp((q.x + gap.x * w - this.pos.x) * dir, 0.3 * v * dt, 2.2 * v * dt) : q.x;
        const y = Math.max(this.restY(x) + 0.4, q.y + gap.y * w);
        this.vel = { x: (x - this.pos.x) / dt, y: (y - this.pos.y) / dt };
        this.pos = { x, y };
        const was = this.pose.pitch;
        this.flightPose(true);
        this.pose.pitch = was + clamp(this.pose.pitch - was, -3 * dt, 3 * dt);
        if (now >= next) {
          this.say(this.ecology.call, 1);
          open = now + 0.8;
          next += 3 + rand(-0.15, 0.15);
        }
        this.pose.beakOpen = now < open ? 0.5 + 0.5 * Math.sin((open - now) * 20) : 0;
      }
      this.pose.beakOpen = 0;
      if (home !== null) {
        // The room comes back, over where they land, as the first one drops.
        f.away = false;
        yield* this.flyTo({ x: home, y: 0 }, { ease: true, speed: 0.55 });
        if (this.onGround) yield* this.moveOnGround(home, 1, true);
        return yield* this.relax();
      }
      begins = ends;
      yield* this.wait(begins - this.world.time);
      // On out of the far side of the scene and round behind it: the way back in is from where they went out.
      if (trip === 'off' || trip === 'up') dir = -dir as 1 | -1;
    }
  }

  private *lineInUnison(f: Flock, height: number, overWater: boolean): Script {
    f.depart();
    const wet = this.world.swimRange();
    const toWater = overWater && !!wet && this.ecology.swims;
    const n = f.birds.length;
    // Toward the water and out over it, or the way the flock is going; worked out from where the flock was when it
    // set off (Flock.course), so every bird gets the same answer.
    const dir = toWater ? (f.course.from < (wet![0] + wet![1]) / 2 ? 1 : -1) : f.heading;
    // Nose to tail a little under a body length apart, as long a line as one frame holds (the camera follows the
    // birds while the flock flies, so the line is held to no room).
    const gap = Math.min(this.size * 1.5, (FRAME.width - this.size * 1.2) / Math.max(1, n - 1));
    const order = [...f.birds].sort((a, b) => (b.pos.x - a.pos.x) * dir);
    const k = order.indexOf(this);
    const len = (n - 1) * gap;
    // Every place a little ahead of the bird that takes it, so the line forms up as they go and none turns back;
    // farther for one dropping off a perch, which needs the room to level off.
    const ahead = order.map((b, i) => b.pos.x * dir + 4 + Math.max(0, b.pos.y - height) * 0.3 + i * gap);
    const lead0 = dir * clamp(Math.max(...ahead), dir > 0 ? 3 + len : -97, dir > 0 ? 90 : -(10 + len));
    const lead1 = dir > 0 ? 97 : 3;
    const at = (lead: number, b: Bird, i: number) => {
      const x = lead - dir * i * gap;
      return { x, y: Math.max(height, b.restY(x) + 1.5) };
    };
    // Paced so the whole line is in place together (as in flyAsOne), the farthest at cruising speed.
    const dist = (b: Bird, i: number) => Math.hypot(at(lead0, b, i).x - b.pos.x, at(lead0, b, i).y - b.pos.y);
    const far = Math.max(1, ...order.map(dist));
    const swims = toWater && dir > 0;
    const land = swims ? { x: wet![1] - k * f.gap, y: 0 } : (f.destination(this) ?? this.findPerch(undefined, 'far') ?? this.groundSpot(f.course.to, 6));
    this.unison = true;
    try {
      // The nearest go a little slower, so no one is in place and off along the line well ahead of the rest.
      const to = at(lead0, this, k);
      const speed = clamp(dist(this, k) / far, 0.8, 1);
      // Down from a high perch it levels off a little above its place first, or its drop carries it on down below the line.
      if (this.pos.y > to.y + 3) yield* this.flyTo({ x: this.pos.x + (to.x - this.pos.x) * 0.6, y: to.y + 2 }, { land: false, speed });
      yield* this.flyTo(to, { land: false, speed });
      // On along the line at about half speed, slow enough for the camera to keep up, each bird keeping its place a
      // gap behind the one ahead: closing up when it has dropped back, easing off when it is too close.
      const end = at(lead1, this, k);
      const ahead = order[k - 1];
      const pace = ahead ? () => clamp(1 + ((ahead.pos.x - this.pos.x) * dir - gap) / gap, 0.5, 1.6) : undefined;
      if (Math.abs(end.x - this.pos.x) > 4) yield* this.flyTo(end, { land: false, speed: 0.55, pace });
      if (!(yield* this.flyTo(land)) && land.y <= 0.05) yield* this.moveOnGround(land.x);
    } finally {
      this.unison = false;
    }
    yield* this.relax();
  }

  *forage(): Script {
    yield* this.toGround();
    for (let i = 0; i < 3; i++) {
      yield* this.moveOnGround(this.foodSpot(6).x);
      yield* this.peck(Math.ceil(rand(1, 3)));
    }
    yield* this.relax();
  }

  /** The bill down into the breast feathers, and nibbling there. */
  private *nibble(): Script {
    yield* this.poseTo({ neck: 0.1, head: -1.9, pitch: this.restingPose().pitch + 0.1 }, 0.25);
    for (let i = 0; i < 4; i++) {
      yield* this.poseTo({ head: -2.2 }, 0.08);
      yield* this.poseTo({ head: -1.8 }, 0.08);
    }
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

  *call(): Script {
    yield* this.settle();
    this.say(this.ecology.call, 2.4);
    for (let i = 0; i < 4; i++) {
      yield* this.poseTo({ beakOpen: 1, head: 0.2 }, 0.08);
      yield* this.poseTo({ beakOpen: 0 }, 0.14);
    }
    yield* this.relax();
  }

  // ------------------------------------------------------ overridable hooks

  /**
   * Place this new flock member `k` places out from `lead`, alternating sides, `gap` apart: afloat beside it,
   * on the ground beside it, or on a free perch if it is perched.
   */
  joinNear(lead: Bird, k: number, gap: number) {
    const off = (k: number) => (k % 2 ? -1 : 1) * Math.ceil(k / 2) * gap;
    const others = (this.flock?.birds ?? []).filter((b) => b !== this);
    // Past the end of the water or the land, on at the other end of the row instead of all on the last spot.
    const inRow = ([lo, hi]: [number, number]) => {
      const free = (x: number) => x >= lo && x <= hi && others.every((b) => b.pos.y > 0.05 || Math.abs(b.pos.x - x) > gap * 0.5);
      const place = Array.from({ length: k + 40 }, (_, i) => (i < 40 ? k + i : i - 39)).find((j) => free(lead.pos.x + off(j)));
      return { x: clamp(lead.pos.x + off(place ?? k), lo, hi), y: 0 };
    };
    const wet = this.world.swimRange();
    if (lead.afloat && wet) this.pos = inRow(wet);
    else {
      this.pos = { ...lead.pos };
      const perch = lead.pos.y > 0.05 || lead.airborne ? this.findPerch(undefined, 'near') : null;
      // Beside a lead out on a piling, the rest line up back from the water's edge, not all on it.
      const { land } = this.world.habitat;
      this.pos = perch ? { x: perch.x, y: perch.y } : wet && lead.pos.x > land[1] ? { x: this.world.clampLand(land[1] - k * gap), y: 0 } : inRow(land);
    }
    this.airborne = false;
    this.pose.facing = Math.random() < 0.5 ? 1 : -1;
  }

  /** A swimmer that also comes ashore, so its flock may move between the water and the land. */
  get crossesShore(): boolean {
    return false;
  }

  /** Where a new bird appears. Runs at the end of the constructor. */
  protected spawn() {
    const perch = this.findPerch(undefined, 'any');
    this.pos = perch ? { x: perch.x, y: perch.y } : (this.waterSpot() ?? this.groundSpot(40, 12));
  }

  /** The pose the bird returns to between actions. */
  protected restingPose(): Omit<NumericPose, 'rotation' | 'carrySize'> {
    return {
      shake: 0,
      roll: 0,
      yaw: 0,
      near: 0,
      pitch: this.ecology.posture,
      neck: 0.95,
      neckExt: 1,
      neckCurve: 0,
      // On bark or a stem the body leans out from it (posture), so the head tips back in: the bill toward what it climbs.
      head: this.clinging ? -(this.ecology.posture + 0.25) : 0,
      headThrust: 0,
      headTurn: 0,
      swallow: 0,
      carryTurn: 0,
      carryGrip: 0,
      wingBend: 0,
      tailAngle: this.look.tailCock,
      tailFan: 0,
      tailSway: 0,
      crouch: 0,
      crest: 0,
      beakOpen: 0,
      jaw: 0,
      tongue: 0,
      tongueSide: 0,
      headTilt: 0,
      sweep: 0,
      feet: 0,
      throat: 0,
      murk: 0,
      stride: 0,
      patter: 0,
      kickNear: 0,
      kickFar: 0,
      flap: 0,
      wingTilt: 0,
      epaulet: 0,
      bank: 0,
      puff: 0,
      wingAcross: 0,
      drape: 0,
      hunch: 0,
      heave: 0,
      eyeShut: 0,
      cover: this.pose?.cover ?? 0,
      legUp: 0,
      leaves: 0,
    };
  }

  /** Called every airborne frame after the generic flight pose is set. */
  protected adjustFlightPose() {}

  /** What the bird does when nothing has been asked of it. */
  protected *idle(): Script {
    yield* this.settle();
    yield* this.relax(0.3);
    for (;;) {
      // Right on top of a flockmate, however they got there: a step aside.
      if (this.onGround && this.flock?.birds.some((b) => b !== this && b.onGround && Math.abs(b.pos.x - this.pos.x) < this.size * 0.2))
        yield* this.moveOnGround(this.pos.x + (this.atShore || Math.random() < 0.5 ? -1 : 1) * rand(0.4, 0.7) * this.size);
      yield* this.lookAround(rand(1, 3));
    }
  }

  // ------------------------------------------------------------- flight

  /**
   * The one flight routine. Steers toward `target` and returns whether it got
   * there; a bird that runs out of endurance or ceiling lands short instead.
   *
   *   cruiseSpeed, power, braking  how fast it goes, launches and stops
   *   agility                      how sharply the path can bend
   *   flapDuty, cyclePeriod        the rhythm of flapping and resting
   *   restPose, glide              what resting costs in height
   *   endurance, ceiling           when it has to give up
   */
  protected *flyTo(target: Vec, { speed = 1, land = true, glide = false, pace, ease = false, hold, bill = false, exit = false }: FlyOpts = {}): Script<boolean> {
    const f = { ...this.flight, ...this.stroke };
    const cruise = f.cruiseSpeed * SPEED * speed;
    const accel = 12 + 80 * f.power;
    const decel = 10 + 230 * f.braking ** 2;
    const turnRate = this.turnRate;
    // Height lost per second while not flapping: a closed-wing bound drops like a
    // thrown ball, set wings sink only as fast as the glide ratio allows.
    const sink = f.restPose === 'folded' ? 10 : 7 * (1 - f.glide);

    // Already there: no flight at all, not a pop straight up and a loop back down onto the same spot.
    if (!this.airborne && Math.hypot(target.x - this.pos.x, target.y - this.pos.y) < 0.6) return true;
    if (!this.airborne) yield* this.takeOff(target);

    // The bird stays between x 1 and 99, so a target past that is reached at the edge, not chased into it forever;
    // a flock that is away (see flyTogether) goes on past the edge, out of sight, and a bird still out there comes back in.
    const off = exit || this.flock?.away ? 20 : Math.max(0, 1 - this.pos.x, this.pos.x - 99);
    let goal = { x: clamp(target.x, 1 - off, 99 + off), y: target.y };
    let reached = true;
    // Which way a turn back toward the goal goes (see below), kept for the whole leg.
    let side = 0;
    // In a flock it keeps to its box. Its perches and spots are all in the box; anything else it lands under, on the ground.
    const box = this.box;
    if (box && (goal.x < box.x[0] || goal.x > box.x[1] || goal.y < box.y[0] - 0.5 || goal.y > box.y[1] + 0.5)) {
      // A landing spot folds back in from the edge (see inBoxX); a point it only passes through stops at the
      // edge, so it never ends up beyond where it is going and has to loop back.
      const x = land ? Math.min(this.inBoxX(goal.x), this.wadeMax()) : clamp(goal.x, box.x[0], box.x[1]);
      goal = { x, y: land ? this.restY(x) : clamp(goal.y, box.y[0], box.y[1]) };
    }
    // A point in the air it passes through stays low enough in the box to leave room for the turn, and off the ground.
    if (box && !land) goal.y = Math.max(this.restY(goal.x) + 2, Math.min(goal.y, box.y[1] - 3));
    if (target.y > f.ceiling) {
      const x = Math.min(goal.x, this.wadeMax());
      goal = { x, y: this.restY(x) };
      reached = false;
      land = true;
    }
    let legTime = 0;
    const mark = goal;

    for (;;) {
      const dt = yield;
      this.airTime += dt;
      legTime += dt;
      if (bill && reached) {
        // Short of it by the bill's reach on the side it comes from, whichever way it faces for now: the goal stays put as it turns round.
        // Right over or under it, coming up or down at it, there is no such side: it takes it the way it faces, not behind itself.
        const tip = this.billTip();
        const reach = Math.abs(tip.x - this.pos.x);
        const side = Math.abs(mark.x - this.pos.x) > reach * 1.5 ? Math.sign(mark.x - this.pos.x) : this.pose.facing;
        goal = { x: mark.x - side * reach, y: mark.y - (tip.y - this.pos.y) };
      }

      if (reached && this.airTime > f.endurance) {
        // Spent. Come down wherever it happens to be.
        const x = this.world.clampLand(this.inBoxX(this.pos.x + this.pose.facing * 5));
        goal = { x, y: this.restY(x) };
        reached = false;
        land = glide = true;
      }

      const dx = goal.x - this.pos.x;
      const dy = goal.y - this.pos.y;
      const dist = Math.hypot(dx, dy);
      const v = Math.hypot(this.vel.x, this.vel.y);
      if (dist < Math.max(0.6, v * dt * 1.5)) break;

      const cruising = dist > 7 && legTime > 0.35;
      const phase = (this.flightClock % f.cyclePeriod) / f.cyclePeriod;
      // In unison the clock alone says when to flap, so a bird that starts a leg a moment after the rest, or nears
      // the end of one first, keeps in step; only coming down does it beat its wings on its own. An erratic flier's
      // rhythm (flapJitter) runs on through its short darts the same way.
      const flapping = glide ? dist < 3 && land : f.flapBurst ? this.inBurst() : (!cruising && (land || !(this.unison || f.flapJitter))) || phase < f.flapDuty;

      // Brake early enough to arrive under control: poor brakers need a long approach.
      const now = pace ? cruise * pace() : cruise;
      const wantSpeed = land ? Math.min(now, Math.sqrt(2 * decel * dist) + 1.5) : now;
      let wx = (dx / dist) * wantSpeed;
      let wy = (dy / dist) * wantSpeed;
      // The flap/rest cycle shows up as a rise and fall around the line of travel. Bounds are deepest flying level:
      // going up to a perch overhead, a deep drop would eat the whole climb.
      const drop = sink * (1 + ((f.boundDepth ?? 1) - 1) * Math.abs(dx / dist));
      if (cruising && !glide && f.flapDuty < 1) wy += flapping ? (drop * (1 - f.flapDuty)) / f.flapDuty : -drop;

      const want = Math.atan2(wy, wx);
      const wantMag = Math.hypot(wx, wy);
      let heading = v > 0.5 ? Math.atan2(this.vel.y, this.vel.x) : want;
      let turn = angleDiff(want, heading);
      const room = this.pos.y - this.restY(this.pos.x);
      // Turn rate tightens close in (and after a long miss) so nothing orbits its target forever. Not while it
      // turns round to a point behind it with room below for the wider turn: a hairpin there flicks it left and
      // right, a goal it circles past ends up beside it, and then the turn tightens. Low over the ground or the
      // water, as pulling up out of a dip, it still turns tight, or the swing would take it under.
      // In a flock, out of the box it turns back harder, so a slow turner's wide swing stays near the frame.
      const strayed = !!box && (this.pos.x < box.x[0] || this.pos.x > box.x[1] || this.pos.y > box.y[1]);
      const homing = Math.abs(turn) > 2 && room > (2.5 * v) / turnRate ? 1 : 1 + 6 / Math.max(dist, 1);
      const maxTurn = turnRate * dt * homing * (legTime > 8 ? 5 : 1) * (strayed ? 3 : 1);
      // A near-reversal keeps turning the way it started. With the goal straight behind, the shorter way (and
      // which way is down) flips from one frame to the next, and the bird would wobble on, facing left and
      // right, without turning round.
      if (Math.abs(turn) > 2 && side) {
        if (Math.sign(turn) !== side) turn += side * TAU;
      }
      else if (Math.abs(turn) > 2) {
        // Starting one back down after a climb, or back up after a drop, it swings out the way it faces, so its
        // facing doesn't flip one way and back. Pulling out of a dive, though, it turns up first, not on down.
        const alt = turn - Math.sign(turn) * TAU;
        const pullsUp = Math.sin(heading) > -0.3 || Math.sign(alt) === Math.sign(Math.cos(heading));
        if (Math.abs(turn) > 2.6 && Math.abs(dx) < Math.abs(dy) && Math.cos(heading + turn / 2) * this.pose.facing < 0 && pullsUp) turn = alt;
        // With no room below, it goes up and over, not down through the ground. Turning through level flight is
        // fine; only a turn that would swing it steeply down goes the other way. Landing on a spot more below it
        // than beside it, down is where it is going: it drops onto it, not loops up and over it.
        if (Math.sin(heading + turn / 2) < -0.5 && room < (2.5 * v) / turnRate && !(land && Math.abs(dx) < -dy)) turn -= Math.sign(turn) * TAU;
      }
      side = Math.abs(turn) > 2 ? Math.sign(turn) : 0;
      heading += clamp(turn, -maxTurn, maxTurn);
      const nv = v < wantMag ? Math.min(wantMag, v + accel * dt) : Math.max(wantMag, v - decel * dt);
      this.vel = { x: Math.cos(heading) * nv, y: Math.sin(heading) * nv };
      this.pos.x = clamp(this.pos.x + this.vel.x * dt, 1 - off, 99 + off);
      this.pos.y += this.vel.y * dt;
      if (dist > 2) this.pos.y = Math.max(this.pos.y, this.restY(this.pos.x) + 0.4);
      // A wide turn swings it up, but not out of the top of the scene.
      this.pos.y = Math.min(this.pos.y, Math.max(goal.y, this.sky));

      const was = this.pose.pitch;
      const before = hold && { ...this.pose };
      this.flightPose(flapping);
      if (before) for (const k of Object.keys(hold) as (keyof NumericPose)[]) this.pose[k] = before[k] + clamp(hold[k]! - before[k], -14 * dt, 14 * dt);
      // Eased, the body tips at most 3 radians a second (a tenth of a radian a frame), not at once.
      if (ease) this.pose.pitch = was + clamp(this.pose.pitch - was, -3 * dt, 3 * dt);
    }

    this.pos = { x: goal.x, y: goal.y };
    if (land) {
      const pitch = this.pose.pitch;
      this.touchDown();
      // With `ease`, the body comes from its flying angle to its resting one over a moment, not in one frame.
      if (ease) {
        this.pose.pitch = pitch;
        const rest = this.restingPose().pitch;
        yield* this.poseTo({ pitch: rest }, Math.max(0.2, Math.abs(rest - pitch) * 0.5));
      }
    }
    return reached;
  }

  /** The time its flap-and-glide rhythm runs on: its own time aloft, or the world's in a flock flying in unison. */
  protected get flightClock(): number {
    const t = this.unison ? this.world.time : this.airTime;
    // Uneven beats: the clock runs fast and slow by turns (never backward while flapJitter is under 0.8).
    return t + (this.flight.flapJitter ?? 0) * (0.11 * Math.sin(t * 5.3) + 0.07 * Math.sin(t * 8.9 + 1));
  }

  /** The burst of beats (`flapBurst`) it is in, or in the glide after: when it began, its beats a second, when it ends and the next begins. */
  private burst = { from: 0, rate: 0, end: 0, next: 0 };

  /** Whether a bird with `flapBurst` is beating its wings now, starting the next burst when it is due. */
  private inBurst(): boolean {
    const { flapBurst: [lo, hi] = [1, 1], flapRate, cyclePeriod, flapDuty } = this.flight;
    const t = this.airTime;
    if (t >= this.burst.next || t < this.burst.from) {
      const rate = drawnFlapRate(flapRate) * rand(0.7, 1);
      const end = t + (lo + Math.floor(Math.random() * (hi - lo + 1))) / rate;
      this.burst = { from: t, rate, end, next: end + cyclePeriod * (1 - flapDuty) * rand(0.75, 1.35) };
    }
    return t < this.burst.end;
  }

  /** A wingbeat of its own for the running behavior, in place of the species' (a display's stiff, choppy beats). */
  protected stroke: Partial<Pick<FlightProfile, 'flapRate' | 'flapDepth' | 'flapDuty'>> = {};

  /** The wings' height in a beat at time `t`. A shallow beat swings about a level wing (0.12), not about the full stroke's middle. */
  private beat(t: number, faster = 1): number {
    const { flapRate, flapDepth: depth = 1 } = { ...this.flight, ...this.stroke };
    return depth * Math.sin(t * TAU * drawnFlapRate(flapRate * faster)) + (1 - depth) * 0.12;
  }

  /** How fast it turns in flight, in radians a second. */
  protected get turnRate(): number {
    return 1 + 9 * this.flight.agility;
  }

  /** Its cruising speed in flight, in world units a second. */
  get cruise(): number {
    return this.flight.cruiseSpeed * SPEED;
  }

  /** How wide it turns at cruising speed: a point closer than this beside or behind it it can only reach by looping. */
  protected get turnRadius(): number {
    return this.cruise / this.turnRate;
  }

  /** The highest it flies on its own: low enough that its body stays in the scene. */
  protected get sky(): number {
    return STAGE.top - this.size * 0.6;
  }

  /**
   * flyTo, but climbing first when both ends are near the ground: higher the farther it goes, and only a low arc
   * for a hop of a step or two, which would otherwise go nearly straight up and have to loop back down.
   */
  protected *flyOver(target: Vec, opts: FlyOpts = {}): Script<boolean> {
    const span = Math.abs(target.x - this.pos.x);
    if (target.y < 2 && this.pos.y < 2 && span >= 1) {
      const mid = { x: (this.pos.x + target.x) / 2, y: Math.min(this.flight.ceiling, 3 + span * 0.2 + this.springUp * this.size, 0.5 + span * 0.6) };
      if (!(yield* this.flyTo(mid, { land: false }))) return false;
    }
    return yield* this.flyTo(target, opts);
  }

  /**
   * Hold position in the air for up to `seconds`. The `hover` trait decides
   * how long that really lasts, how much the bird wobbles and how upright it
   * has to hang to manage it. `drift` moves the hover point, which is how a
   * hummingbird flies backward; weak hoverers should leave it alone. `headStill` keeps the head at one point in the
   * air while the wings and tail beat and the body rocks under it (a kingfisher watching a fish). `feet`: legs let
   * down as it hangs there (Pose.feet). `settle`: it first slows from its flight over SETTLE seconds to this point,
   * rearing up into the hover's pose on the way, instead of stopping at once where it is. `bounce`: the drift is one
   * bounce that high, slow at both ends (a hummingbird's shuttle).
   */
  protected *hoverFor(seconds: number, { aim = 0, drift = { x: 0, y: 0 }, headStill = false, feet = 0, settle, bounce = 0 }: { aim?: number; drift?: Vec; headStill?: boolean; feet?: number; settle?: Vec; bounce?: number } = {}): Script {
    const h = this.flight.hover;
    if (!this.airborne || h < 0.15) return;
    const hold = h > 0.9 ? seconds : Math.min(seconds, 1 + 9 * h);
    const slop = (1 - h) * 0.9;
    const from = { ...this.pos };
    const p = this.pose;
    this.vel = { x: 0, y: 0 };
    p.wings = 'open';
    p.rotation = p.wingTilt = p.bank = 0;
    let head: Vec | null = null;
    if (settle) {
      const SETTLE = 0.6;
      const v = { ...this.pos }, was = { pitch: p.pitch, neck: p.neck, head: p.head, tailFan: p.tailFan, tailAngle: p.tailAngle };
      const to = { pitch: 0.45 + (1 - h) * 0.7, neck: 0.6, head: aim, tailFan: h > 0.9 ? 0.2 : 1, tailAngle: h > 0.9 ? 0 : -0.5 };
      let last = 0;
      yield* this.tween(SETTLE, (t) => {
        this.airTime += (t - last) * SETTLE;
        last = t;
        const slow = 1 - (1 - t) ** 2;
        this.pos = { x: v.x + (settle.x - v.x) * slow, y: v.y + (settle.y - v.y) * slow };
        for (const k of Object.keys(to) as (keyof typeof to)[]) p[k] = was[k] + (to[k] - was[k]) * ease(t);
        p.flap = this.beat(this.airTime, 1 + 0.3 * t);
      });
      Object.assign(from, settle);
    }
    for (let t = 0; t < hold; ) {
      const dt = yield;
      t += dt;
      this.airTime += dt;
      const at = Math.min(1, t / hold);
      const k = bounce ? ease(at) : at;
      this.pos.x = from.x + drift.x * k + slop * 0.6 * Math.sin(t * 2.3);
      this.pos.y = from.y + drift.y * k + slop * Math.sin(t * 5.1) + bounce * Math.sin(Math.PI * at);
      p.pitch = 0.45 + (1 - h) * 0.7;
      p.tailFan = h > 0.9 ? 0.2 : 1;
      p.tailAngle = h > 0.9 ? 0 : -0.5;
      p.neck = 0.6;
      p.head = aim;
      p.feet = feet * Math.min(1, t / 0.4);
      p.flap = this.beat(this.airTime, 1.3);
      if (headStill) {
        // The tail pumps with the wings, and the body tips a little on each stroke.
        p.tailAngle += 0.35 * p.flap;
        p.pitch += 0.05 * p.flap;
      }
      this.adjustFlightPose();
      if (headStill) {
        const at = this.headPoint();
        head ??= at;
        this.pos.x += head.x - at.x;
        this.pos.y += head.y - at.y;
      }
    }
    p.tailFan = 0;
    p.tailAngle = this.look.tailCock;
  }

  /**
   * Circle on set wings. Poor gliders have to keep adding flaps. `rise` caps how far it climbs above where it starts
   * circling (unset: as high as the scene, or the top of the flock's box, allows). `flapping`: a bird that doesn't
   * glide flies the same loop with its wings beating all the way round (a coot's short flight). `from`: the end of the
   * loop it starts at, -1 the left (heading right) or 1 the right (heading left). `tall`: how far the circle, seen a
   * little from the side, reaches above and below its middle, the bird higher heading right and lower heading left.
   */
  protected *soarCircles(seconds: number, center: Vec, radius: number, { rise = Infinity, flapping = false, from = -1, tall = 0 }: { rise?: number; flapping?: boolean; from?: 1 | -1; tall?: number } = {}): Script {
    const box = this.box;
    if (box) {
      radius = Math.min(radius, (box.x[1] - box.x[0]) / 2);
      center = { x: clamp(center.x, box.x[0] + radius, box.x[1] - radius), y: clamp(center.y, box.y[0], box.y[1]) };
    }
    yield* this.flyTo({ x: center.x + from * radius, y: center.y }, { land: false });
    const f = this.flight;
    const w = (f.cruiseSpeed * SPEED * (flapping ? 0.8 : 0.45)) / radius;
    const y0 = this.pos.y;
    const p = this.pose;
    let angle = from < 0 ? 0 : Math.PI;
    // A bird that flies in bounds keeps bounding as it circles: up while it flaps, down with its wings shut.
    const bounds = flapping && f.restPose === 'folded' && f.flapDuty < 1;
    let bob = 0;
    let vy = 0;
    for (let t = 0; t < seconds; ) {
      const dt = yield;
      t += dt;
      this.airTime += dt;
      angle += w * dt;
      this.vel = { x: radius * w * Math.sin(angle), y: 0 };
      this.pos.x = clamp(center.x - radius * Math.cos(angle), 1, 99);
      // Climbing in the thermal, as high as the scene allows, or the top of the box in a flock.
      this.pos.y = Math.min(Math.max(y0, Math.min(box ? box.y[1] : this.sky, y0 + rise)), y0 + t * 0.9 * f.glide) + tall * Math.sin(angle);
      const beat = !bounds || (this.flightClock % f.cyclePeriod) / f.cyclePeriod < f.flapDuty;
      if (bounds) {
        vy += clamp((beat ? (10 * (1 - f.flapDuty)) / f.flapDuty : -10) - bob * 2 - vy, -80 * dt, 80 * dt);
        bob += vy * dt;
        this.pos.y += bob;
      }
      // Round the far and near sides of the circle it flies toward or away from us, so it is seen edge-on there,
      // narrowest as it heads straight at us or away, and turns to face the other way at that moment (see rollOver).
      const across = Math.sin(angle);
      if (across !== 0) p.facing = across > 0 ? 1 : -1;
      // The circle starts where it heads toward or away from us: it rolls into that over a turn's length, not at once
      // (a facing it came in with the other way turns over in rollOver).
      const edge = 1.45 * Math.max(0, 1 - Math.abs(across) / 0.5) * Math.min(1, t / Bird.TURN_SECONDS);
      p.roll = 0;
      p.wings = beat ? 'open' : 'folded';
      p.pitch = 0.05 + (tall && 0.7 * Math.atan2(tall * Math.cos(angle), radius * Math.max(0.35, Math.abs(Math.sin(angle))))) + (bounds ? 0.7 * Math.atan2(vy, Math.max(4, Math.abs(this.vel.x))) : 0);
      p.neck = 0.25;
      const was = { ...p };
      const flapNow = flapping || (f.glide < 0.7 && t % 3 < 0.7);
      if (flapNow) {
        p.flap = this.beat(this.airTime);
        p.wingTilt = 0;
      } else if (f.setWing !== undefined) this.setWings();
      // Banking through the turn shows first the top of the wings, then the underside.
      else p.flap = 0.25 + 0.45 * Math.cos(angle);
      this.easeWings(was, flapNow);
      // A roll the wings set (a teeter) shows unless the turn rolls it further.
      if (Math.abs(p.roll) < edge) p.roll = edge;
      this.adjustFlightPose();
    }
    p.roll = 0;
    // It leaves the circle at full speed the way it faces. Only the part of its speed across the scene was kept
    // above, and from close to nothing the next flight would start off whichever way that happened to point.
    this.vel = { x: p.facing * radius * w, y: 0 };
  }

  protected *takeOff(toward?: Vec): Script {
    const p = this.pose;
    if (toward && Math.abs(toward.x - this.pos.x) > 0.5) p.facing = toward.x > this.pos.x ? 1 : -1;
    // Heavy, underpowered birds need a visible wind-up.
    if (p.rotation === 0) yield* this.poseTo({ crouch: 0.5, pitch: 0.2 }, 0.08 + 0.25 * (1 - this.flight.power));
    p.rotation = 0;
    p.crouch = p.cover = 0;
    this.airborne = true;
    this.airTime = 0;
    const lift = 3 + 10 * this.flight.power;
    const up = toward && toward.y < this.pos.y - 1 ? 0.3 : 1;
    this.vel = { x: p.facing * lift * 0.5, y: lift * up };
    if (this.springUp && this.pos.y < 0.05) yield* this.spring(toward);
  }

  /** Body lengths a bird that springs into the air (a dabbling duck) climbs nearly straight up off the ground or the water before it heads off; 0 slants off at once. */
  protected springUp = 0;

  /** The spring at takeoff (see springUp): one hard downstroke, the wings smacking the water, then steeply up. Less high for a short hop. */
  private *spring(toward?: Vec): Script {
    const p = this.pose;
    const { x, y } = this.pos;
    const top = y + Math.min(this.springUp * this.size, toward ? Math.max(0.5 * Math.abs(toward.x - x), toward.y - y) : Infinity);
    const wet = this.world.habitat.water && x > this.world.habitat.water.from;
    p.wings = 'open';
    yield* this.tween(0.1, (t) => {
      p.flap = 1 - 2 * t;
      p.pitch = 0.2 + 0.6 * t;
    });
    if (wet) for (const side of [-1, 1]) this.world.burst('splash', x + side * this.size * 0.3, 0, 4, side);
    // The beat goes on from the bottom of that stroke.
    this.airTime = 0.75 / drawnFlapRate(this.flight.flapRate);
    let v = this.vel.y;
    while (this.pos.y < top) {
      const dt = yield;
      this.airTime += dt;
      v = Math.min(0.6 * this.cruise, v + (12 + 80 * this.flight.power) * dt);
      this.vel = { x: p.facing * 0.2 * v, y: v };
      this.pos.x = clamp(this.pos.x + this.vel.x * dt, 1, 99);
      this.pos.y += v * dt;
      this.flightPose(true);
    }
  }

  /** Where a flying bird began to go against the way it faces (see flightPose). Null while it goes the way it faces. */
  private against: number | null = null;

  private flightPose(flapping: boolean) {
    const p = this.pose;
    const f = this.flight;
    const was = { ...p };
    // It turns to face the other way only once it is really going that way. Climbing or dropping steeply, a
    // little drift to either side would flip it back and forth. But going that way steadily, it turns however steep the path.
    if (this.vel.x * p.facing >= 0) this.against = null;
    else this.against ??= this.pos.x;
    const steady = this.against !== null && (this.against - this.pos.x) * p.facing > 0.4 * this.size;
    if (steady || Math.abs(this.vel.x) > Math.max(1, 0.5 * Math.hypot(this.vel.x, this.vel.y))) p.facing = this.vel.x > 0 ? 1 : -1;
    p.rotation = 0;
    p.pitch = clamp(Math.atan2(this.vel.y, Math.abs(this.vel.x)) * 0.7, -1.2, 1.2);
    p.neck = 0.25;
    p.neckExt = 1;
    p.head = 0;
    p.stride = p.crouch = p.sweep = p.wingBend = 0;
    // A fish, or prey too big to tuck up, hangs below the belly in the feet; the legs draw back to that from a strike over a few frames.
    p.feet = p.carryInFeet && (p.carry === 'fish' || (p.carry === 'prey' && p.carrySize > 1)) ? HELD_FEET + (p.feet - HELD_FEET) * 0.85 : p.carry === 'prey' ? p.feet * 0.85 : 0;
    p.wingTilt = 0;
    if (f.flapBurst && flapping) flapping = this.inBurst();
    if (flapping) {
      p.wings = 'open';
      p.flap = f.flapBurst ? Math.sin((this.airTime - this.burst.from) * TAU * this.burst.rate) : this.beat(this.flightClock);
    } else if (f.restPose === 'folded') {
      p.wings = 'folded';
    } else {
      p.wings = 'open';
      if (f.setWing !== undefined) this.setWings();
      else p.flap = 0.12;
    }
    this.easeWings(was, flapping);
    this.adjustFlightPose();
  }

  /**
   * Set wings at the species' `setWing` height, tipping by `teeter`: an unsteady rock, two swings out of step so no
   * two tips are alike, about one a second.
   */
  private setWings() {
    const f = this.flight;
    const t = this.airTime;
    this.pose.wings = 'open';
    this.pose.flap = f.setWing ?? 0.12;
    const tilt = (f.teeter ?? 0) * (0.65 * Math.sin(t * 3.1) + 0.35 * Math.sin(t * 7.3 + 1));
    this.pose.wingTilt = tilt - (f.fromBelow ?? 0);
    // The body rolls with the wings (drawn edge-on a little, see drawBird).
    if (f.teeter) this.pose.roll = 0.6 * tilt;
  }

  /** The last change between beating and set wings: when, and how far the wings then were from where they go. */
  private wingChange = { beating: true, at: -Infinity, flap: 0, wingTilt: 0 };

  /** Carries the wings over from the last frame's pose `was` when they go from beating to set or back, over `wingEase`. */
  private easeWings(was: Pose, beating: boolean) {
    this.carryWings(was, beating);
    // Tipped with its near wing up, a rocking bird shows us its underside; with it down, its back.
    if (this.flight.teeter) this.pose.bank = clamp(-2.5 * this.pose.wingTilt, -1, 1);
  }

  private carryWings(was: Pose, beating: boolean) {
    const secs = this.flight.wingEase;
    if (!secs) return;
    const p = this.pose, now = this.world.time;
    if (was.wings !== 'open') this.wingChange = { beating, at: -Infinity, flap: 0, wingTilt: 0 };
    else if (beating !== this.wingChange.beating) this.wingChange = { beating, at: now, flap: was.flap - p.flap, wingTilt: was.wingTilt - p.wingTilt };
    const c = this.wingChange;
    const left = 1 - (now - c.at) / secs;
    if (left <= 0) return;
    p.flap += c.flap * left;
    p.wingTilt += c.wingTilt * left;
  }

  private touchDown() {
    this.airborne = false;
    this.airTime = 0;
    this.vel = { x: 0, y: 0 };
    Object.assign(this.pose, this.restingPose(), { wings: 'folded' });
  }

  // ------------------------------------------------------------- ground

  /** Where the feet rest at x: the ground, the bottom for a wader, the surface for a swimmer. */
  protected restY(x: number): number {
    const water = this.world.habitat.water;
    // Up on the log the food is on.
    const site = this.meal?.site;
    if (site?.stand && x >= site.stand[0] && x <= site.stand[1]) return site.y;
    return (this.ecology.swims || this.rowing) && water && x > water.from ? 0 : this.world.floorY(x);
  }

  /** Sitting on the water. The renderer hides the legs and lowers the body. */
  get afloat(): boolean {
    const water = this.world.habitat.water;
    return (this.ecology.swims || this.rowing) && !this.airborne && !!water && this.pos.x > water.from && Math.abs(this.pos.y) < 0.05;
  }

  /** Down on the water, though it is no swimmer: an eagle rowing a heavy fish ashore (see haulAshore). */
  rowing = false;

  /** A random place out on the water, for birds that swim. */
  protected waterSpot(): Vec | null {
    const water = this.world.habitat.water;
    if (!this.ecology.swims || !water) return null;
    // In a flock, near the others unless it is going to its food.
    const c = this.flock && !this.meal ? this.flock.center().x : null;
    const [lo, hi] = this.mealRange() ?? (c === null ? [0, 100] : [c - this.flock!.reach, c + this.flock!.reach]);
    return { x: this.inBoxX(rand(Math.max(water.from + 6, Math.min(lo, 90)), Math.max(water.from + 8, Math.min(hi, 94)))), y: 0 };
  }

  /** Get onto the water, flying there if need be. Paddling about is moveOnGround(). */
  protected *toWater(): Script {
    const spot = this.waterSpot();
    const m = this.mealRange();
    const offFood = !!m && (this.pos.x < m[0] - 2 || this.pos.x > m[1] + 2);
    if (spot && (!this.afloat || offFood)) yield* this.flyOver(spot);
  }

  /** How far down it reaches when it upends (tipUp): 0.5 is a teal, 2 is a swan. */
  protected reach = 1;
  /** Bites per graze ashore (grazeOnLand). */
  protected grazeBites = 4;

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

  private upendCache: { depth: number; ahead: number } | null = null;

  /** How deep the bill goes fully upended, and how far ahead of the body, measured on the bird's own drawing in open water. */
  protected get upended(): { depth: number; ahead: number } {
    if (this.upendCache) return this.upendCache;
    const saved = { pos: { ...this.pos }, pose: { ...this.pose } };
    const floorY = this.world.floorY;
    this.world.floorY = () => -Infinity;
    this.pos = { x: 80, y: 0 };
    Object.assign(this.pose, this.restingPose(), { facing: 1, rotation: 0 });
    const down = this.upend();
    while (!down.next(0.02).done);
    this.upendCache = { depth: -this.billTip().y, ahead: this.billTip().x - this.pos.x };
    this.world.floorY = floorY;
    this.pos = saved.pos;
    Object.assign(this.pose, saved.pose);
    return this.upendCache;
  }

  /** A flock tips up to feed in two lanes (see depth), not all in one row. */
  protected twoLanes = false;

  /**
   * In a flock with `twoLanes`, this bird's own place to tip up over the bed `m`, clear of the rest: one bird in the near
   * lane, where its bill just reaches the bottom we see; the others farther out from us, spread along the bed on past it, not quite in line.
   */
  private feedPlace(m: [number, number]): { x: number; depth: number } {
    const birds = this.group;
    const i = birds.indexOf(this) - 1;
    // All by the first bird's reach (a hen's is not a drake's), so that they are evenly spaced.
    const { depth, ahead } = birds[0].upended;
    const spot = clamp(Math.min(m[1], this.world.habitat.water!.from + (depth - 0.1) / SHELVE) - ahead, this.world.habitat.water!.from + 2, 94);
    const end = Math.min(m[1], this.box?.x[1] ?? 94, 94) - ahead;
    if (i < 0) return { x: spot, depth: 0 };
    return { x: spot + (i / Math.max(1, birds.length - 2)) * Math.max(0, end - spot), depth: -(i % 2 ? 2.6 : 2) * LANE * birds[0].size };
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
        const place = this.feedPlace(m);
        yield* this.swimAcross(place.x, place.depth, 1.5);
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
   * It stops at the world time `until`, partway through its pecks if need be.
   */
  protected *crop(bites: number, { row = { x: 0, depth: this.depthTo }, apart = MIN_GAP, until = Infinity } = {}): Script {
    const low = this.grazing;
    this.depthTo = row.depth;
    for (let i = 0; i < bites; i++) {
      yield* this.poseTo(low, 0.2);
      const x = this.grazeStep(apart) + row.x;
      yield* this.stepToDepth(9);
      if (Math.abs(x - this.pos.x) > 0.2 && this.world.time < until - 1.5) yield* this.moveOnGround(x);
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
    const clear = (x: number) => !this.flock?.birds.some((b) => b !== this && b.onGround && Math.abs(b.pos.x - x) < Math.min((Math.abs(b.depth - this.depth) < 0.5 ? apart : MIN_GAP) * this.size, Math.abs(b.pos.x - this.pos.x)));
    const options = [go(this.pose.facing), go(-this.pose.facing)].filter(fits);
    if (!options.length) return this.flock ? this.pos.x : this.foodSpot(5).x;
    return options.find(clear) ?? this.pos.x;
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
    if (Math.sign(p.stride) !== Math.sign(was)) this.world.burst('splash', bird.pos.x, 0, 1, -p.facing);
  }

  /**
   * Run along the surface to `to` in `secs`, wings beating and feet slapping the water: a coot's takeoff run or chase.
   * `pose` holds the head and body while it runs (a charging coot's head low and level). Ends still afloat, feet down.
   */
  protected *runOnWater(to: number, secs: number, pose: Partial<NumericPose> = { pitch: 0.2 }, each?: (t: number, dt: number) => void): Script {
    if (!this.afloat) return;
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
      this.patterStep(this, clock, dt);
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

  /** runOnWater, and off the water at its end at running speed, with no stop to wind up. */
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
    yield* this.runOff(to, 0.09 * (this.pos.x - to), pose);
    const width = this.size * 1.2;
    const turn = this.within(out + width, 8 + width);
    yield* this.flyTo({ x: turn, y: this.size * height }, { land: false });
    yield* this.swingRound(Math.min(width, Math.max(1, turn - (this.box?.x[0] ?? 0))));
    yield* this.flyTo({ x: rand(lo + (hi - lo) * 0.4, ease ? hi - 6 : hi), y: 0 }, { ease });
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

  /** How long a short flight off the water lasts, seconds (runAndFly). */
  protected airSeconds: [number, number] = [4, 8];

  /** Swallow what it came up with, head back, at the surface: ducks, coots. */
  protected *swallow(): Script {
    this.hold(this.pose.carry);
    yield* this.poseTo({ neck: 1.2, head: 0.5 }, 0.15);
    yield* this.wait(0.4);
    this.hold(null);
    yield* this.relax(0.15);
  }

  /** Swimming under the surface: no legs showing, body level with where it swims. */
  /** A point under the water's surface. */
  protected submergedAt(at: Vec): boolean {
    const water = this.world.habitat.water;
    return !!water && at.x > water.from && at.y < -0.05;
  }

  get submerged(): boolean {
    const water = this.world.habitat.water;
    return this.ecology.swims && !this.airborne && !!water && this.pos.x > water.from && this.pos.y < -0.05;
  }

  /**
   * How far to the side to come up from a dive made at its own place in a raft: on the side with more room, and only as
   * far as the gap leaves, so it never surfaces on a neighbour (MIN_GAP).
   */
  protected surfaceBeside(): number {
    const others = (this.flock?.birds ?? []).filter((b) => b !== this).map((b) => b.pos.x - this.pos.x);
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
    const to = clamp(this.inBoxX(from + dir * rand(...far)), lo, hi);
    yield* this.tween(rand(...secs), (t) => {
      this.pos.x = from + (to - from) * t;
      this.pose.stride = Math.sin(t * 14);
    });
    this.pose.stride = 0;
  }

  /**
   * Go under, swim to the food and take it there, and come up again. Loons, grebes, cormorants,
   * sea ducks and auks are unrelated and all hunt this way, so the routine lives here. Without food
   * it surfaces `dx` away. `leap` is the forward jump some of them make to get under. Without food, `on` says how far the
   * body slides on ahead while it goes down, and how deep, as a share of the water there: two birds diving side by side
   * part under water instead of becoming one shape.
   */
  protected *diveUnder(seconds: number, dx: number, leap = 0, on?: { ahead: number; deep: number }): Script {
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
        yield* this.moveOnGround(clamp(to, lo, hi));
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
      const bodyY = Math.max(this.world.floorY(bodyX) + 0.1, billFloor, bottom ? goal.y - off.y : Math.min(under, on && !food ? this.world.floorY(bodyX) * on.deep : goal.y - off.y));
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
      }
    };
    // Over and under in a forward roll: with a leap the head comes up first, without one it goes on down from where
    // the bird was looking.
    const neck = leap ? 0.95 : p.neck;
    const pitch = leap ? 0 : p.pitch;
    const head = leap ? 0 : p.head;
    yield* this.tween(0.3, (t) => {
      p.pitch = pitch + (-0.9 - pitch) * t;
      p.neck = neck + (0.15 - neck) * t;
      // Half-open wings are out already as it goes under.
      if (wings && this.diving.fold) Object.assign(p, { wings: 'open', sweep: this.diving.fold, flap: (1 - this.diving.fold) * Math.sin(Math.PI * t) });
      this.pos.y = leap * Math.sin(Math.PI * t) - 0.3 * t;
      // Already sliding on, at the speed it keeps on the way down.
      if (on && !food) this.pos.x = from.x + ((bodyX - from.x) * 0.3 * t) / (0.3 + seconds * 0.6);
    });
    // A bird that slips under without a leap hardly leaves a ripple.
    this.world.burst('splash', from.x, 0, leap ? 4 : 1);
    const start = { ...this.pos };
    // A fish swims on and meets the bill; food on the bottom stays where it is.
    const units = this.world.food.find((f) => f.kind === this.meal?.kind)?.units.length;
    const fish = food && !units ? this.world.prey : null;
    const swim = fish && { from: { x: fish.x, y: fish.y }, to: { x: bodyX + p.facing * off.x, y: bodyY + off.y } };
    // Down and along to the food, paddling.
    yield* this.tween(seconds * 0.6, (t) => {
      if (fish && swim) Object.assign(fish, { x: swim.from.x + (swim.to.x - swim.from.x) * t, y: swim.from.y + (swim.to.y - swim.from.y) * t });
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
    }
    // Back up to the surface with it.
    // Where it comes up: on ahead, or back past where it went under if the shore or the edge is too near ahead.
    const deep = { ...this.pos };
    let up = clamp(deep.x + p.facing * this.diving.surfaceReach, lo, hi);
    const back = clamp(deep.x - p.facing * this.diving.surfaceReach, lo, hi);
    if (Math.abs(back - from.x) > 2 * Math.abs(up - from.x)) {
      up = back;
      p.facing = p.facing === 1 ? -1 : 1;
    }
    if (this.diving.surfacesClear && this.flock?.on) {
      up = this.clearWater(up);
      this.claim = { x: up, y: 0 };
      if (Math.abs(up - deep.x) > 0.3) p.facing = up > deep.x ? 1 : -1;
    }
    yield* this.tween(seconds * (this.diving.buoyant ? 0.3 : 0.4), (t) => {
      this.pos.x = deep.x + (up - deep.x) * t;
      // A buoyant bird is still rising fast when it gets there.
      this.pos.y = deep.y * (this.diving.buoyant ? Math.sqrt(1 - t) : 1 - t);
      p.pitch = (reach.pitch ?? 0) + (0.6 - (reach.pitch ?? 0)) * Math.sin(Math.PI * t * 0.9);
      // The head comes up over the first part of the rise, not in one frame.
      const k = Math.min(1, t * 5);
      p.neck = (reach.neck ?? 0) + (0.6 - (reach.neck ?? 0)) * k;
      p.head = (reach.head ?? 0) * (1 - k);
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
   * `lane` its own water: `at` (0..1) along the stretch the chases turn in, near the surface or `deep`.
   */
  protected *chaseUnder(seconds: number, reach: number, up?: number, lane?: { at: number; deep: boolean }): Script {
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
      const top = -this.diving.depth * 0.5 - billUp;
      return Math.max(bed, rand(Math.min(top, Math.max(bed, -this.diving.depth * 0.9 - billUp)), top));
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
    // Sinks forward, head first but near level.
    const was = { pitch: p.pitch, neck: p.neck, neckExt: p.neckExt, head: p.head };
    const x1 = x0 + dir * 2.5;
    const y1 = Math.max(under, floorY.call(this.world, x1) + 0.3);
    this.world.burst('splash', x0, 0, 1);
    let clock = 0;
    const kick = (t: number) => (p.stride = Math.sin((clock + t) * 12));
    yield* this.tween(0.9, (t) => {
      this.pos = { x: x0 + (x1 - x0) * t, y: y1 * t * (0.4 + 0.6 * t) };
      p.pitch = was.pitch + (-0.35 - was.pitch) * t;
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
    // The fish doubles back past it, and it wheels round after it, edge-on as it turns.
    const f0 = { x: fish.x, y: fish.y };
    const f1 = { x: out - dir * (bill + 2.5), y: this.billTip().y };
    yield* this.tween(0.8, (t) => {
      this.pos.x = out + dir * 1.2 * Math.sin(Math.PI * t);
      p.roll = 1.45 * Math.sin(Math.PI * t);
      p.facing = (t < 0.5 ? dir : -dir) as 1 | -1;
      kick(t * 0.8);
      put(f0.x + (f1.x - f0.x) * t, f0.y + (f1.y - f0.y) * t - 1.5 * Math.sin(Math.PI * t));
    });
    p.roll = 0;
    clock += 0.8;
    yield* pursue(left * 0.4, { x: back, y: yBack }, [2.5, 0]);
    clock += left * 0.4;
    this.world.chased = this.world.chased.filter((q) => q !== fish);
    this.take(Infinity);
    // Up with it.
    const top = clamp(up ?? back - dir * 7, lo, hi);
    const { x, y } = this.pos;
    const [pitch, neck, head] = [p.pitch, p.neck, p.head];
    if (Math.abs(top - x) > bill) p.facing = top > x ? 1 : -1;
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
      const passes = (x: number) => (this.flock?.birds ?? []).filter((b) => b !== this && b.afloat && (b.pos.x - this.pos.x) * (b.pos.x - x) < 0).length;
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
    }
    const from = this.pos.x;
    let phase = 0;
    while (Math.abs(x - this.pos.x) > 0.01) {
      const dt = yield;
      const step = Math.min(speed * dt, Math.abs(x - this.pos.x));
      this.pos.x += dir * step;
      const y = top(this.pos.x);
      if (y <= 0.06) {
        // At the edge: in the water, or not yet out of it.
        if (this.pos.y > 0) {
          this.pos.y = this.depth = this.depthTo = 0;
          Object.assign(p, { crouch: 0, heave: up });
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
      p.crouch = Math.abs(this.pos.x - from) < step * 1.5 || y < 0.12 ? 1 : p.crouch + (clamp(1.2 - y * 1.6, 0.15, 1) - p.crouch) * k;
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
        this.world.emit('dust', bill.x + rand(-0.5, 0.5), bill.y + 0.4, { vx: rand(-0.6, 0.6), vy: rand(0.3, 1), gravity: 0, floor: STAGE.bottom, life: 0.9, r: rand(0.2, 0.4) });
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

  /** Sinks level where it floats, over `secs`, without a ripple, stays under for `stay` and comes up again as quietly. */
  protected *sinkUnder(secs = 2, stay = 1.5): Script {
    if (!this.afloat) return;
    // Down until its head and tail are well under too.
    const under = Math.max(this.world.floorY(this.pos.x) + 0.1, -(this.frame.b * 1.85 + 0.35 * this.size));
    yield* this.tween(secs, (t) => (this.pos.y = under * t));
    yield* this.wait(stay);
    yield* this.tween(secs, (t) => (this.pos.y = under * (1 - t)));
    this.pos.y = 0;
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

  /** x, or the nearest place beside it with no flockmate on the water, or coming up there, within MIN_GAP (a bird surfacing or settling). */
  protected clearWater(x: number): number {
    const [lo, hi] = this.world.swimRange()!;
    const gap = MIN_GAP * this.size + 0.2;
    const mates = (this.flock?.birds ?? []).filter((b) => b !== this && !b.airborne);
    for (let d = 0; d < 30; d += 0.3) {
      for (const at of [x + d, x - d]) if (at >= lo && at <= hi && this.inBoxX(at) === at && mates.every((b) => Math.abs((b.submerged && b.claim ? b.claim.x : b.pos.x) - at) >= gap)) return at;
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

  get onGround(): boolean {
    return !this.airborne && this.pose.rotation === 0 && Math.abs(this.pos.y - this.restY(this.pos.x)) < 0.05;
  }

  /** Near enough to the water, or in it, that a bird that doesn't swim steps aside inland. */
  private get atShore(): boolean {
    const water = this.world.habitat.water;
    return !!water && !this.ecology.swims && this.pos.x + this.size * 0.7 > water.from;
  }

  /** How far out a bird that doesn't swim can wade: until the water is most of the way up its legs. */
  wadeMax(): number {
    const water = this.world.habitat.water;
    if (!water || this.ecology.swims) return 100;
    return water.from + (this.look.legLength * this.size * 0.6) / SHELVE;
  }

  /** Walk, run or hop to x, as the species' gait dictates, or by `gait` for one that also uses another. Birds that cannot walk fly. */
  protected *moveOnGround(x: number, speedMul = 1, exact = false, gait = this.ecology.gait): Script {
    x = Math.min(this.inBoxX(x), this.wadeMax());
    // Not right on top of a flockmate standing there (a crowd at the water's edge would read as one bird): a step
    // or two short, back the way it came. Not with `exact`, for a spot already kept clear of the others' (rowSpot).
    const mates = exact ? [] : (this.flock?.birds.filter((b) => b !== this && b.onGround) ?? []);
    const back = x > this.pos.x ? -1 : x < this.pos.x ? 1 : this.inward;
    for (let k = 0; k < 4 && mates.some((b) => Math.abs(b.pos.x - x) < this.size * 0.2); k++) x = Math.min(this.inBoxX(x + back * rand(0.25, 0.5) * this.size), this.wadeMax());
    if (!this.onGround || gait === 'none') {
      yield* this.flyOver({ x, y: this.restY(x) });
      return;
    }
    const p = this.pose;
    const dir = x >= this.pos.x ? 1 : -1;
    // Already there: it keeps facing the way it was (toward its food).
    if (Math.abs(x - this.pos.x) > 0.05) p.facing = dir;
    if (gait === 'hop') {
      const [long, high] = this.ecology.hop ?? [0.45, 0.12];
      while (Math.abs(x - this.pos.x) > 0.3) {
        const step = Math.min(this.size * long, Math.abs(x - this.pos.x));
        const x0 = this.pos.x;
        const d0 = this.depth;
        const toward = clamp(this.depthTo - d0, -1.2, 1.2);
        yield* this.tween(0.16 / speedMul, (t) => {
          this.pos.x = x0 + dir * step * t;
          this.pos.y = this.restY(this.pos.x) + this.size * high * Math.sin(Math.PI * t);
          this.depth = d0 + toward * t;
          p.crouch = 0.3 * Math.sin(Math.PI * t);
        });
        yield* this.wait(0.07);
      }
    } else {
      const speed = this.ecology.groundSpeed * speedMul;
      let phase = 0;
      while (Math.abs(x - this.pos.x) > 0.2) {
        const dt = yield;
        this.pos.x += dir * Math.min(speed * dt, Math.abs(x - this.pos.x));
        this.pos.y = this.restY(this.pos.x);
        phase += (dt * speed * Math.PI) / (this.size * 0.5);
        p.stride = Math.sin(phase);
        // The head stays fixed in space while the body walks under it, then snaps forward.
        if (this.ecology.headBob) p.headThrust = (0.5 - ((phase / Math.PI) % 1)) * Number(this.ecology.headBob);
      }
      p.stride = p.headThrust = 0;
    }
  }

  /** How far a walking or running bird goes on foot before it flies instead (see travelTo). */
  protected footRange = 30;

  /** Get to `target` by whichever means suits the distance. */
  protected *travelTo(target: Vec): Script {
    if (target.y <= 0.05 && target.x > this.wadeMax()) target = { x: this.wadeMax(), y: this.restY(this.wadeMax()) };
    const gait = this.ecology.gait;
    const span = Math.abs(target.x - this.pos.x);
    const onFoot = this.onGround && target.y <= 0.05 && gait !== 'none' && span < (gait === 'hop' ? 10 : this.footRange);
    if (onFoot || (!(yield* this.flyOver(target)) && target.y <= 0.05)) yield* this.moveOnGround(target.x);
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

  /** Somewhere along the food at x range m: where the animal it saw is, if it is there. */
  private mealX(m: [number, number]): number {
    const lead = this.takeLead();
    return lead && lead.x >= m[0] && lead.x <= m[1] ? lead.x : rand(m[0], m[1]);
  }

  protected *toPerch(kinds: PerchKind[] = this.ecology.perches, pick: PerchPick = 'near'): Script {
    const m = this.mealRange();
    const here = this.world.habitat.perches.some(
      (q) => kinds.includes(q.kind) && Math.hypot(q.x - this.pos.x, q.y - this.pos.y) < 0.5 && (!m || (q.x >= m[0] - 4 && q.x <= m[1] + 4)),
    );
    // Not if it is standing where a flockmate sits or is about to, or away from where the flock is now.
    const move = !this.clearOf(this.pos, 0.2) || !this.inBox(this.pos);
    if (here && !this.airborne && !move) return;
    const perch = this.findPerch(kinds, pick);
    if (perch) yield* this.flyOver(perch);
    else yield* this.settle(move);
  }

  /** Flies in among a tree's leaves (a `cover` perch), which hide it (Pose.leaves) until it leaves; an ordinary perch where there is none. */
  protected *intoCover(): Script {
    const here = this.world.habitat.perches.find((q) => q.kind === 'cover' && Math.hypot(q.x - this.pos.x, q.y - this.pos.y) < 3);
    const spot = here ?? this.findPerch(['cover'], 'near');
    if (!spot) return yield* this.toPerch();
    yield* this.flyTo(spot, { hold: { leaves: 1 } });
    this.pose.leaves = 1;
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
  protected *toPerchWhere(ok: (q: Vec) => boolean, kinds = this.ecology.perches, otherwise = () => this.toPerch()): Script {
    const off = (q: Vec) => Math.hypot(q.x - this.pos.x, q.y - this.pos.y);
    const good = this.world.habitat.perches.filter((q) => kinds.includes(q.kind) && this.inBox(q) && this.clearOf(q) && ok(q)).sort((a, b) => off(a) - off(b));
    if (!good.length) return void (yield* otherwise());
    if (!this.airborne && off(good[0]) < 0.5) return;
    this.claim = good[0];
    yield* this.flyOver(good[0]);
  }


  /** If caught in the air with nothing to do, or told to `move`, land somewhere sensible; if caught half way round to hang from a twig, or back up from it, go the rest of the way. */
  protected *settle(move = false): Script {
    const turn = this.pose.rotation;
    if (!this.airborne && ![0, Math.PI / 2, Math.PI].includes(Math.abs(turn))) yield* this.poseTo({ rotation: Math.abs(turn) > Math.PI / 2 ? Math.PI * Math.sign(turn) : 0 }, 0.15);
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

  /** Peck `times` times. The first takes the food the behavior is after if the bill is on it, unless `eat` is false. */
  /**
   * The pose a peck's jab of `depth` (1 a full one) goes to from here: a short jab where nothing below stops the bill
   * (in a plant, hanging on bark), else down to the food or the ground (reachDown stops it where the bill gets there).
   */
  protected peckPose(depth = 1, low = this.peckHeight()): Partial<NumericPose> {
    const pitch = this.restingPose().pitch;
    return low === null ? { pitch: pitch - 0.55 * depth, neck: -0.6 * depth, head: -1.1 * depth } : { pitch: pitch - 0.9 * depth, neck: -1.4, head: -1.5, crouch: 0.45 };
  }

  /**
   * For a bird up on a weed (or hanging from it) after its seeds: the pose that brings the bill onto a seed head, the one
   * that takes the least bending, a neighbor's or the one under its feet, and which way to face for it. Null if it isn't
   * on one, or none is in reach.
   */
  private seedHeadInReach(): { facing: 1 | -1; pose: Partial<NumericPose> } | null {
    if (!this.meal || !FOODS[this.meal.kind].onStalks || this.airborne || this.onGround || this.clinging) return null;
    // An exception to the food rule that what a bird took is back only when the behavior ends: a head holds many seeds,
    // so the one it picked at last is full again. A flockmate's will do if there is no other.
    this.world.restore(this);
    const near = this.world.food.find((f) => f.kind === this.meal!.kind)!.units.filter((u) => Math.hypot(u.x - this.pos.x, u.y - this.pos.y) < this.size);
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
    this.turnToFood(() => this.billTip().x);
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
    yield* this.reachDown(this.peckPose(), 0.09, low);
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
    if (!this.faceLead() && site && !this.pose.carry && this.pose.rotation === 0 && off(billX()) > 0) {
      this.pose.facing = this.pose.facing === 1 ? -1 : 1;
      if (off(billX()) > 0) this.pose.facing = this.pose.facing === 1 ? -1 : 1;
    }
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
    const hole = this.world.cut(at.x, at.y / 2, 0, -at.y, this, this.depth);
    yield* this.tween(0.25, (t) => {
      this.pose.beakOpen = 1.8 * t;
      hole.w = 1.3 * t * bill;
      // Between the two halves, one of which opens toward its feet.
      hole.x = at.x - this.pose.facing * 0.25 * t * bill;
    });
    this.aimAt(at);
    // Drawn small enough to stay down in the hole.
    const food = [this.world.prey, ...this.world.chased].find((q) => q?.by === this);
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
      this.world.release(this);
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
    if (fish && this.submergedAt(fish)) {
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

  private reachCache: number | null = null;

  /** Drawn at `factor` times the species' length: a flock shows the larger sex larger and juveniles smaller. */
  scale(factor: number) {
    this.size = drawLength(this.look.length) * factor;
    this.reachCache = null;
  }

  /** How far ahead of its feet the bill comes down when it pecks at the ground, measured on the bird's own drawing. */
  protected get groundReach(): number {
    if (this.reachCache !== null) return this.reachCache;
    const saved = { pos: { ...this.pos }, airborne: this.airborne, pose: { ...this.pose } };
    this.pos = { x: 30, y: 0 };
    this.airborne = false;
    Object.assign(this.pose, this.restingPose(), { facing: 1, rotation: 0 });
    const rest = this.restingPose();
    const down = this.reachDown({ pitch: rest.pitch - 0.9, neck: -1.4, head: -1.5, crouch: 0.45 }, 0.09, 0);
    while (!down.next(0.02).done);
    this.reachCache = Math.max(0.3, this.billTip().x - this.pos.x);
    Object.assign(this, { pos: saved.pos, airborne: saved.airborne });
    Object.assign(this.pose, saved.pose);
    return this.reachCache;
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
  protected *reachDown(to: Partial<NumericPose>, seconds: number, low = -Infinity, into = 0): Script {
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

  protected *lookAround(seconds: number): Script {
    while (seconds > 0) {
      const pause = rand(0.25, 0.9);
      yield* this.poseTo({ head: rand(-0.35, 0.35) }, 0.08);
      yield* this.wait(pause);
      seconds -= pause + 0.08;
    }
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
    yield* this.peck(3);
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
      this.hold(null);
      shell = this.world.emit(item, at.x, this.pos.y, { gravity: 30, floor: at.y, life: 30, by: this });
      yield* this.flyTo({ x: rock.x, y: rock.y });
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

  // ----------------------------------------------------------- utilities

  /** Waits for the world's clock to get to `time`, if it hasn't. */
  protected *waitUntil(time: number): Script {
    yield* this.wait(Math.max(0, time - this.world.time));
  }

  protected *wait(seconds: number): Script {
    while (seconds > 0) seconds -= yield;
  }

  protected *tween(seconds: number, apply: (t: number) => void): Script {
    for (let t = 0; t < seconds; ) {
      t += yield;
      apply(ease(Math.min(1, t / seconds)));
    }
    apply(1);
  }

  /** Ease the listed pose values from wherever they are now. */
  protected *poseTo(to: Partial<NumericPose>, seconds: number): Script {
    const p = this.pose as unknown as Record<string, number>;
    const keys = Object.keys(to) as (keyof NumericPose)[];
    const from = keys.map((k) => p[k]);
    yield* this.tween(seconds, (t) => keys.forEach((k, i) => (p[k] = from[i] + (to[k]! - from[i]) * t)));
  }

  /** Turns about on its feet, stepping round, in `halves` half turns of `seconds` in all: 1 to face the other way, 2 a full circle. */
  protected *turnRound(halves: number, seconds: number): Script {
    const p = this.pose;
    yield* this.tween(seconds, (t) => {
      p.yaw = Math.PI * halves * t;
      p.stride = Math.sin(Math.PI * 4 * halves * t);
    });
    p.yaw = p.stride = 0;
    if (halves % 2) p.facing = p.facing === 1 ? -1 : 1;
  }

  protected *relax(seconds = 0.2): Script {
    if (!this.airborne) this.pose.wings = 'folded';
    yield* this.poseTo(this.restingPose(), seconds);
  }

  protected say(text: string, seconds = 2) {
    this.pose.speech = text;
    this.speechTimer = seconds;
  }

  /** Stick to a vertical surface. `side` is which side of it the bird is on. */
  protected cling(side: 1 | -1, headUp: boolean) {
    this.pose.rotation = (-side * Math.PI) / 2;
    this.pose.facing = (headUp ? -side : side) as 1 | -1;
    this.pose.head = this.restingPose().head;
  }

  /** Turned onto its side against bark or a stem (see cling). */
  get clinging(): boolean {
    return !!this.pose && Math.abs(Math.abs(this.pose.rotation) - Math.PI / 2) < 0.05;
  }

  /**
   * Onto the trunk (or a weed stem: anything upright with an x and a width) at height y, on `side` of it (by default
   * the side the bird is on). Returns the side.
   */
  protected *flyToTrunk(trunk: Pick<Trunk, 'x' | 'width'>, y: number, headUp: boolean, side: 1 | -1 = this.pos.x >= trunk.x ? 1 : -1): Script<1 | -1> {
    yield* this.flyTo({ x: trunk.x + (side * trunk.width) / 2, y });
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

  /**
   * Whether no flockmate stands at `p`, or is on its way there, within `gap` body lengths: a spot this bird can
   * take without being drawn on top of one. Always true for a bird on its own.
   */
  protected clearOf(p: Vec, gap = 0.5): boolean {
    const near = (q: Vec | null, r: number) => !!q && Math.hypot(q.x - p.x, q.y - p.y) < r;
    const by = (b: Bird, r: number) => b !== this && (near(b.pos, r) || near(b.claim, r));
    // Birds of other species along with the flock (its first bird's party, see treeToTree) count too, with room for the
    // sway of one hovering.
    const f = this.flock;
    return !f || !(f.birds.some((b) => by(b, this.size * gap)) || f.lead.party.some((b) => by(b, this.size * (gap + 0.25))));
  }

  private pickPerch(kinds: PerchKind[], pick: PerchPick): Vec | null {
    const d = (q: Vec) => Math.hypot(q.x - this.pos.x, q.y - this.pos.y);
    // In a flock, a perch to each bird while there are enough: none that a flockmate sits on or is heading for.
    const close = (a: Vec | null, q: Vec) => !!a && Math.hypot(a.x - q.x, a.y - q.y) < 1.5;
    const held = (q: Vec) => !!this.flock?.birds.some((b) => b !== this && (close(b.claim, q) || close(b.pos, q)));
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

  // ------------------------------------------------------------- feeding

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
    this.world.eat(this.meal.kind, at, this);
    if (item) this.hold(item, hold);
    this.pose.carrySize = size;
  }

  /** Hold an item in the bill or feet for `seconds`, or let go with null. With `underfoot`, down on the perch between the feet. */
  protected hold(item: Item | null, seconds = Infinity, underfoot = false) {
    this.pose.carry = item;
    this.pose.carrySize = 1;
    this.pose.carryTurn = 0;
    this.pose.carryGrip = item && this.holdsCrosswise ? 1 : 0;
    this.pose.underfoot = !!item && underfoot;
    this.pose.carryInFeet = !!item && this.takesInFeet;
    this.holdTimer = item ? seconds : 0;
  }

  /** Whether it holds a catch in the bill by the middle, crosswise, rather than by the end. */
  protected holdsCrosswise = false;

  /** Raptors and owls take prey in their feet; other birds use the bill. */
  protected get takesInFeet(): boolean {
    return false;
  }

  /**
   * The body's proportions and where the head sits this frame, in the body's own frame: x forward
   * along the body, y up, origin at the body's center. drawBird draws from these numbers, so
   * billTip() and headPoint() are exactly where the drawing puts the bill and head.
   */
  get frame() {
    const k = this.look;
    const p = this.pose;
    const L = this.size;
    const a0 = L * 0.27;
    const tight = Math.max(0, -p.puff);
    const a = a0 * (1 - 0.3 * (p.hunch || 0)) * (1 + 0.35 * tight);
    // Fluffed out, only the body looks bigger: the head, and the eye and bill sized by it, stay as they are.
    const slim = a0 * (0.5 + 0.35 * k.build);
    const deep = slim * (1 + 0.2 * Math.max(0, p.puff));
    const b = deep * (1 - 0.35 * tight);
    const hr = slim * (1 - 0.15 * tight) * 0.62 * k.headSize;
    const legFull = k.legLength * L;
    const legLen = this.airborne || this.afloat || this.submerged ? 0 : legFull * (1 - p.crouch);
    // A swimming bird rides with the lower third of its body under the surface.
    // Going under it settles from there to where it swims over its own depth, not in one frame.
    const float = b * (0.45 - k.draft);
    const down = this.submerged ? Math.min(1, -this.pos.y / b) : 0;
    // Lifted by a wave passing under it (World.swell), less and less as it goes under.
    const lift = this.afloat || this.submerged ? (p.heave + this.world.swell(this.pos.x)) * (1 - down) : 0;
    const cy = this.afloat || this.submerged ? float + (b * 0.85 - float) * down + lift : legLen + deep * 0.85;
    const neckLen = k.neckLength * 2 * a0 * p.neckExt + hr * 0.5;
    const neckAngle = p.neck - p.pitch;
    const hx = a * 0.7 + Math.cos(neckAngle) * neckLen + p.headThrust * L * 0.12;
    const hy = b * 0.3 + Math.sin(neckAngle) * neckLen;
    // The feet in flight (Pose.feet): tucked against the belly, let down to hang straight below, or swung out ahead.
    const out = Math.min(1, p.feet);
    const swing = Math.max(0, p.feet - 1);
    const hang = -Math.PI / 2 - p.pitch * out;
    const legAngle = hang + (-0.6 - hang) * swing;
    const leg = b * 0.4 + (L * 0.34 - b * 0.4) * out + L * 0.08 * swing;
    const hip = { x: -a * 0.05 + a * 0.4 * swing, y: -b * 0.6 };
    const foot = { x: hip.x + leg * Math.cos(legAngle), y: hip.y + leg * Math.sin(legAngle) };
    return { a, b, hr, legFull, legLen, cy, neckLen, hx, hy, hip, foot, beakLen: k.beakLength * 2 * hr };
  }

  /**
   * The feet of a swimmer tipped tail-up, or null: out behind the belly at the surface, kicking in turn (Pose.stride)
   * just in and out of the water. From its place on the surface, x the way it faces.
   */
  get tippedFeet(): Vec[] | null {
    if (!this.afloat || this.pose.pitch > -0.35) return null;
    const { b } = this.frame;
    return [-1, 1].map((side) => ({ x: -b * 0.6 - this.size * (0.17 - 0.02 * side), y: side * this.pose.stride * this.size * 0.09 }));
  }

  /** A point in the body's frame (see frame), in stage coordinates. */
  protected toStage(x: number, y: number): Vec {
    const p = this.pose;
    const cos = Math.cos(p.pitch);
    const sin = Math.sin(p.pitch);
    const bx = (x * cos - y * sin) * p.facing * Math.cos(p.yaw);
    const by = (x * sin + y * cos) * Math.cos(p.roll) + this.frame.cy;
    const rc = Math.cos(p.rotation + p.shake);
    const rs = Math.sin(p.rotation + p.shake);
    return { x: this.pos.x + bx * rc - by * rs, y: this.pos.y + bx * rs + by * rc };
  }

  /** A point `along` the head's axis from its center: 0 is the center of the head. */
  private alongHead(along: number): Vec {
    const f = this.frame;
    const { head, headTurn, pitch } = this.pose;
    // In the scene's frame, a turned head is foreshortened along x only; then into the body's frame (see drawBird).
    const u = along * Math.cos(head) * Math.cos(headTurn), v = along * Math.sin(head);
    return this.toStage(f.hx + u * Math.cos(pitch) + v * Math.sin(pitch), f.hy + v * Math.cos(pitch) - u * Math.sin(pitch));
  }

  /** Where the tip of the open near wing is drawn. */
  wingTip(): Vec {
    const p = this.pose;
    const { a, b } = this.frame;
    const { lift, tipX } = wingReach(a, this.wingLength, p.flap - p.wingTilt, p.sweep, this.look.wingShape);
    return this.toStage(tipX, lift + b * 0.25);
  }

  /** One wing's length as drawn. */
  get wingLength() {
    return this.look.wingSpan * this.size * 0.42;
  }

  /** The tip of the bill, where it is drawn. */
  billTip(): Vec {
    const f = this.frame;
    return this.alongHead(f.hr * 0.75 + f.beakLen);
  }

  /** The talons of a bird in the air, where they are drawn. */
  footTip(): Vec {
    const { x, y } = this.frame.foot;
    return this.toStage(x, y);
  }

  /** The center of the head, and its radius. */
  headPoint(): Vec & { r: number } {
    return { ...this.alongHead(0), r: this.frame.hr };
  }

  /** Where the bill tip (or, with `feet`, the talons) would be with the pose changed by `to` and the feet at `at`. The bird is left as it was. */
  protected billWith(to: Partial<Pose>, at: Vec = this.pos, perched = !this.airborne, feet = false): Vec {
    const saved = { pos: this.pos, airborne: this.airborne, pose: { ...this.pose } };
    this.pos = { ...at };
    this.airborne = !perched;
    Object.assign(this.pose, to);
    const tip = feet ? this.footTip() : this.billTip();
    Object.assign(this, { pos: saved.pos, airborne: saved.airborne });
    Object.assign(this.pose, saved.pose);
    return tip;
  }

  /** Where the talons are from the bird flying toward `dir` in the pose `strike`. */
  protected feetIn(strike: Partial<NumericPose>, dir: 1 | -1): Vec {
    return this.billWith({ ...strike, roll: 0, rotation: 0, facing: dir }, { x: 0, y: 0 }, false, true);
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

  /**
   * The catch at the end of a pounce, plunge, sally or stoop: the prey is
   * startled as the hunter comes in, and the hunter takes it at `target`. With `pose`, held on
   * the way (legs let down), it comes down on its feet, the body going on from where it was in the air. Feet thrust out
   * ahead (`feet` above 1, an owl) hold the prey from the first touch, and the body comes in over them.
   */
  protected *strikeAt(target: Vec, { land = false, speed = 1.3, hold = 1.2, pose }: { land?: boolean; speed?: number; hold?: number; pose?: Partial<NumericPose> } = {}): Script {
    // At the animal it saw, if it saw one.
    target = this.takeLead() ?? target;
    this.startlePrey();
    this.aimAt(target);
    if (land && pose) {
      // In the air `pos` is under the body, on the ground under the feet: a leg's length apart. It slows at the last.
      const ahead = (pose.feet ?? 0) > 1;
      const foot = ahead ? this.billWith({ rotation: 0, roll: 0, facing: target.x > this.pos.x ? 1 : -1, ...pose }, { x: 0, y: 0 }, false, true) : { x: 0, y: -this.frame.legFull };
      const to = { x: target.x - foot.x, y: target.y - foot.y };
      const pace = () => clamp(Math.hypot(to.x - this.pos.x, to.y - this.pos.y) / (this.size * 0.4), 0.4, 1);
      yield* this.flyTo(to, { land: false, speed, hold: pose, pace });
      if (ahead) {
        this.vel = { x: 0, y: 0 };
        this.take(hold, target);
        const { feet, pitch } = this.pose, from = { ...this.pos };
        yield* this.tween(0.35, (t) => {
          this.pose.feet = feet + (this.legsDown - feet) * t;
          this.pose.pitch = pitch + (this.restingPose().pitch - pitch) * t;
          // The feet stay on the ground, the body sinking and never rising again over them.
          this.pos = { x: from.x + (target.x - from.x) * t, y: Math.min(this.pos.y, this.pos.y + target.y - this.footTip().y) };
        });
      }
      const { pitch, neck, head, flap } = this.pose;
      this.pos = { ...target };
      this.touchDown();
      Object.assign(this.pose, { pitch, neck, head, flap, wings: 'open' });
      if (ahead) return;
    } else yield* this.flyTo(target, { land, speed, hold: pose });
    this.take(hold, target);
  }

  /**
   * Plunge-dive at x from wherever the bird is in the air, come up with a
   * fish and burst back out. Ospreys, kingfishers, terns and pelicans.
   * `miss` comes up empty, as many plunges do; the last one of a behavior should not.
   *
   * The rest are for a big diver's plunge (ENGINE.md M1); left out, the dive is as it always was. `fold` holds the
   * wings swept back (`sweep`, 0..1) and raised (`raise`, as `flap`) all the way down, enters at `pitch` instead of
   * -1 with the bill pointing down along the body, and rolls the body `twist` radians on the way down. `splash` throws up a narrow column of spray that high
   * (stage units) instead of the small burst. `surface` comes up and sits on the water, wings folded, instead of
   * bursting back out into the air (a swimmer only). `strike` goes in feet first (an Osprey): in the last moments of
   * the dive it takes this pose, the wings thrown back and `Pose.feet` forward, the talons take the fish as they hit
   * the water, and it goes on under to `depth`, in water at least that deep, leveling out with the wings trailing.
   *
   * With `bend` in `fold`, the open wings bend at the wrist (Pose.wingBend) by that much on the way down.
   * With `shut`, the wings close right against the body once they have swung back. `under` goes right under
   * bill first (ENGINE.md M1), not with `strike`: it moves out to where the water is deep enough, goes on down below the
   * surface, levelling, takes the fish there (pick it with pickFish, so that it is there), and swims up before it
   * bursts out, turning on the way to face `exit`, the x it leaves toward.
   */
  protected *plungeAt(
    x: number,
    { speed = 1.6, depth = 1.2, miss = false, fold, splash = 0, surface = false, strike, under = false, exit = null }: {
      speed?: number; depth?: number; miss?: boolean;
      fold?: { sweep: number; raise: number; pitch: number; twist: number; shut?: boolean; bend?: number };
      splash?: number; surface?: boolean; strike?: Partial<NumericPose>; under?: boolean; exit?: number | null;
    } = {},
  ): Script {
    // The body drops at x, head down, the bill going in a little ahead of it; in shallows too thin for the bill to
    // get under, the drop moves out to the first place deep enough. The bird faces the way it goes to get there,
    // turning at the top if it has to (unless the drop is about under it), and keeps that facing all the way down:
    // a dive does not turn round, or fly backward.
    // Folded, the bill points down the line of the body (head is in the scene's frame): head first.
    const dive: Partial<Pose> = { pitch: fold?.pitch ?? -1, neck: 0.25, head: fold?.pitch ?? 0 };
    // What reaches the fish: the bill in the dive, or the feet in the strike.
    const entry: Partial<Pose> = strike ? { ...strike, pitch: -0.1, head: 0, flap: 0.15, sweep: 1 } : { ...dive, ...(fold && { flap: fold.raise, sweep: fold.sweep, roll: fold.twist }) };
    const tipNow = () => (strike ? this.footTip() : this.billTip());
    const m = this.mealRange();
    const drop = (f: 1 | -1, bill?: number) => {
      const facing = this.pose.facing;
      this.pose.facing = f;
      const tip = this.billWith(strike ?? dive, this.pos, false, !!strike);
      this.pose.facing = facing;
      const dx = tip.x - this.pos.x, dy = tip.y - this.pos.y;
      // The bill stays over the fish and in the scene, and the body in the scene; the body goes as deep as the bill
      // needs, but not into the bottom.
      const [lo, hi] = [Math.max(3, (m?.[0] ?? 3) - 1), Math.min(96, (m?.[1] ?? 96) + 1)];
      const bodyAt = (bill: number) => {
        const bx = clamp(clamp(bill, lo, hi) - dx, 1, 99);
        return { x: bx, y: Math.max(Math.min(-depth, -0.7 - dy), this.world.floorY(bx) + this.size * 0.4) };
      };
      let body = bodyAt(bill ?? x + dx);
      const shallow = () => body.y + dy > -0.5 || (strike && body.y > 0.1 - depth) || (under && this.world.floorY(body.x) > -this.size * 0.8);
      while (shallow() && body.x + dx < Math.min(94, hi)) body = bodyAt(body.x + dx + 0.5);
      return { f, dx, body, back: (body.x - this.pos.x) * f < -0.5 };
    };
    const f0: 1 | -1 = Math.abs(x - this.pos.x) > 1 ? (x > this.pos.x ? 1 : -1) : this.pose.facing;
    // Behind it whichever way it faces (it is right over the fish): straight down instead, the fish coming the
    // short way to the bill.
    const now = this.pose.facing;
    const other: 1 | -1 = now === 1 ? -1 : 1;
    let plan = drop(f0);
    if (plan.back) plan = drop(now, this.pos.x + drop(now).dx);
    if (plan.back) plan = drop(other, this.pos.x + drop(other).dx);
    if (plan.back) plan = drop(f0 === 1 ? -1 : 1);
    const { f, dx, body } = plan;
    this.pose.facing = f;
    x = body.x + dx;
    // Plunge-divers take fish from the top of the water: a fish already showing swims up and over to where the bill
    // goes in as the bird comes down, never hiding and showing again somewhere else; the one it went for is not missed.
    const shown = this.world.prey;
    if (shown && this.lead && Math.hypot(shown.x - this.lead.x, shown.y - this.lead.y) < 0.01) miss = false;
    const fish = shown ?? (this.meal ? this.aimAt({ x, y: -0.6 }) && this.world.prey : null);
    const sunk = this.sunkAt(body.x, f);
    const meet = under ? sunk.bill : { x, y: -0.6 };
    const swim = (dt: number) => {
      if (!fish) return;
      const k = Math.min(1, dt * 6);
      const [mx, my] = [(meet.x - fish.x) * k, (meet.y - fish.y) * k];
      const cap = Math.min(1, (12 * dt) / (Math.hypot(mx, my) || 1));
      fish.x += mx * cap;
      fish.y += my * cap;
    };
    // The flight down, held to its facing and easing into the head-down pose on the way. It folds and drops: the
    // way it was flying doesn't carry it on past the spot.
    this.vel = { x: 0, y: -1 };
    const down = this.flyTo(body, { land: false, speed });
    // Folded: tipping over into the dive in the first moments, the wings swinging back and up, the body tilting
    // past what flightPose allows (it keeps level flight's pitch to its flight path) and turning on its long axis.
    let tilt = this.pose.pitch, bow = this.pose.head, fell = 0, thrown = 0, wet = false;
    // The strike's pose so far, over the flight pose flyTo sets each frame.
    const thrust: Partial<NumericPose> = {}, legs = this.pose.feet;
    const splashUp = () => {
      wet = true;
      const at = strike ? tipNow().x : body.x;
      // A body going in feet first throws the water out to the sides, wider than itself.
      if (splash > 0) this.world.spout(at, splash, strike ? 170 : undefined, strike ? this.size * 1.6 : 0);
      if (strike || !splash) this.world.burst('splash', at, 0, strike ? 30 : 12, 0, { speed: strike ? 1.6 : 1 });
    };
    for (;;) {
      const dt = yield;
      swim(dt);
      if (down.next(dt).done) break;
      this.pose.facing = f;
      const k = Math.min(1, dt * 8);
      for (const key of ['neck', 'head'] as const) this.pose[key] += (dive[key]! - this.pose[key]) * k;
      if (!fold) {
        this.pose.pitch += (dive.pitch! - this.pose.pitch) * k;
        continue;
      }
      fell += dt;
      const tip = Math.min(1, fell / 0.35);
      tilt += (dive.pitch! - tilt) * Math.min(1, dt * 6);
      bow += (dive.head! - bow) * Math.min(1, dt * 6);
      Object.assign(this.pose, { pitch: tilt, head: bow, wings: fold.shut && tip > 0.3 ? 'folded' : 'open', flap: fold.raise * tip, sweep: fold.sweep * tip, roll: fold.twist * Math.min(1, fell / 0.8), wingBend: (fold.bend ?? 0) * Math.min(1, fell / 0.5) });
      if (!strike) continue;
      // The last moments before the water: the wings go back and the feet swing out ahead, over about a fifth of a second.
      if (this.pos.y < -this.vel.y * 0.4) thrown = Math.min(1, thrown + dt / 0.2);
      // Until then the legs come up out of the way.
      if (!thrown) {
        this.pose.feet = legs * Math.max(0, 1 - fell / 0.3);
        continue;
      }
      const to = (wet ? entry : strike) as Partial<NumericPose>;
      for (const key of Object.keys(to) as (keyof NumericPose)[]) thrust[key] = this.pose[key] = (thrust[key] ?? this.pose[key]) + (to[key]! - (thrust[key] ?? this.pose[key])) * (wet ? k : ease(thrown));
      if (!wet && this.footTip().y < 0) {
        splashUp();
        if (!miss) this.take(Infinity, this.footTip());
      }
    }
    this.pose.facing = f;
    yield* this.alongside(this.poseTo(entry, 0.06), swim);
    if (under) {
      // In, and on down until the tail is under too, the body levelling as it goes, clear of the bottom, and wings held
      // part open closing against it.
      splashUp();
      const from = this.pos.y, p0 = this.pose.pitch, h0 = this.pose.head, flap = this.pose.flap;
      this.vel = { x: 0, y: 0 };
      yield* this.alongside(this.tween(0.25, (t) => {
        this.pos.y = from + (sunk.y - from) * t;
        Object.assign(this.pose, { pitch: p0 + (sunk.pose.pitch - p0) * t, head: h0 + (sunk.pose.head - h0) * t, flap: flap * Math.max(0, 1 - 2 * t), wings: t < 0.5 ? this.pose.wings : 'folded' });
      }), swim);
    }
    // The last of the way to wherever the bill really went in: just under the surface, if the shallows kept the bill
    // from going deeper.
    const bill = tipNow();
    const at = { x: bill.x, y: strike || under ? bill.y : clamp(bill.y, -0.6, -0.3) };
    if (fish && !this.pose.carry && !(under && Math.hypot(at.x - fish.x, at.y - fish.y) < 0.3)) {
      const from = { x: fish.x, y: fish.y };
      yield* this.tween(Math.max(0.1, Math.hypot(at.x - from.x, at.y - from.y) / 10), (t) => Object.assign(fish, { x: from.x + (at.x - from.x) * t, y: from.y + (at.y - from.y) * t }));
    }
    if (!wet) splashUp();
    // Held head-down in the water while it grabs, so the bill stays on the fish.
    const held = { ...this.pose };
    yield* this.alongside(this.wait(under ? 0.05 : 0.35), () => Object.assign(this.pose, held));
    if (!miss && !this.pose.carry) this.take(Infinity, at);
    // A missed fish gets away.
    else if (fish) this.world.prey = this.lead = null;
    if (surface && this.ecology.swims) {
      // Bobs up where it went in and sits on the water, wings closing.
      const from = { ...this.pos }, up = this.restY(from.x), p0 = { ...this.pose };
      this.vel = { x: 0, y: 0 };
      yield* this.tween(0.45, (t) => {
        this.pos.y = from.y + (up - from.y) * t;
        Object.assign(this.pose, { pitch: p0.pitch * (1 - t), roll: p0.roll * (1 - t), sweep: p0.sweep * (1 - t), flap: p0.flap * (1 - t) });
      });
      this.world.burst('splash', this.pos.x, 0, 6);
      this.touchDown();
      return;
    }
    if (under) {
      // Turns up and swims for the surface.
      const from = this.pos.y, p0 = this.pose.pitch, h0 = this.pose.head;
      this.pose.sweep = 0;
      if (exit !== null && Math.abs(exit - this.pos.x) > 0.5) this.pose.facing = exit > this.pos.x ? 1 : -1;
      yield* this.tween(0.3, (t) => {
        this.pos.y = from * (1 - t);
        Object.assign(this.pose, { pitch: p0 + (0.8 - p0) * t, head: h0 + (0.3 - h0) * t });
      });
    }
    this.vel = { x: under ? 4 * this.pose.facing : 0, y: 8 };
    this.world.burst('splash', body.x, 0, 6);
  }

  /** How it lies at the bottom of a plungeAt dive with `under`, as it takes the fish: levelled out, or still head down, the fish straight below the dive. */
  protected sunkPose = { pitch: -0.4, head: -0.3 };

  /** Where a plungeAt dive with `under` that goes in at `x` facing `f` ends: the body levelled below the surface, clear of the bottom, and the bill, where the fish has to be. */
  private sunkAt(x: number, f: 1 | -1) {
    const pose = { ...this.sunkPose, neck: 0.25 };
    const level = Math.max(-this.size * 0.65, this.world.floorY(x) + this.size * 0.15);
    // The bill clear of the bottom too.
    const tip = this.billWith({ ...pose, facing: f }, { x, y: level }, false);
    const y = level + Math.max(0, this.world.floorY(tip.x) + 0.3 - tip.y);
    return { y, pose, bill: this.billWith({ ...pose, facing: f }, { x, y }, false) };
  }

  /** Pick a fish for a dive with `under`, facing `f` and going in between `lo` and `hi`: the one it saw, or one its bill can come right down to. Returns where to go in. */
  protected pickFish(f: 1 | -1, lo: number, hi: number): number {
    const seen = this.takeLead();
    const x = seen ? clamp(seen.x - (this.sunkAt(hi, f).bill.x - hi), lo, hi) : rand(lo, hi);
    this.aimAt(seen ?? this.sunkAt(x, f).bill);
    return x;
  }

  /** Watch the fish while `main` runs, before diving at it from `x` facing `f`: one out of the bill's reach swims up into it. */
  protected *watchFish(x: number, f: 1 | -1, main: Script<unknown>): Script {
    const { bill } = this.sunkAt(x, f);
    yield* this.alongside(main, (dt) => {
      const fish = this.world.prey;
      if (!fish) return;
      const d = Math.hypot(bill.x - fish.x, bill.y - fish.y);
      const k = Math.min(1, (5 * dt) / (d || 1));
      fish.x += (bill.x - fish.x) * k;
      fish.y += (bill.y - fish.y) * k;
    });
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

  /**
   * Run `main` to the end, calling `side` every frame alongside it. With `after`, `side` runs once `main` has set the
   * frame's pose, so it can hold something flyTo would set (a display's stretched neck, quivering wingtips).
   */
  protected *alongside(main: Script<unknown>, side: (dt: number) => void, { after = false } = {}): Script {
    for (;;) {
      const dt = yield;
      if (!after) side(dt);
      const done = main.next(dt).done;
      if (after) side(dt);
      if (done) return;
    }
  }

  /**
   * Others of its kind beside it, only for a behavior that cannot happen alone (a waxwing hands its
   * berry to a neighbor). They sit still, a body and a half apart, for the behavior to place and move.
   * Birds that feed in flocks feed alone until the scene has a flock setting. `variants` gives each one's plumage in
   * turn (a hen among drakes); the rest are adults.
   */
  protected company(n: number, range: [number, number] = this.world.habitat.land, variants: Variant[] = []): Bird[] {
    const Kind = this.constructor as new (world: World, stock: boolean, variant?: Variant) => Bird;
    const [lo, hi] = range;
    const gap = this.size * 1.6;
    const flock: Bird[] = [];
    // Alternate sides outward from the bird, skipping spots off the land or too close to another.
    for (let k = 1; flock.length < n && k < 4 * n + 4; k++) {
      const x = this.pos.x + (k % 2 ? -1 : 1) * gap * Math.ceil(k / 2);
      if (x < lo || x > hi || flock.some((o) => Math.abs(o.pos.x - x) < gap)) continue;
      const b = new Kind(this.world, false, variants[flock.length]);
      b.pos = { x, y: this.pos.y };
      b.airborne = false;
      b.pose.facing = Math.random() < 0.5 ? 1 : -1;
      flock.push(b);
    }
    this.party = flock;
    return flock;
  }

  /**
   * Up to `n` others of its kind join in, each doing the script `doing` gives it: flockmates standing by with nothing to
   * do, the nearest first; alone, birds drawn for it (`variants` as in company), which fly in from the nearer edge and
   * stay until the behavior ends (partyLeaves sends them off first). `edge` picks the edge for each (-1 left). A
   * flockmate's script has to end by itself. With `beside`, drawn birds are near it from the start, as company puts them,
   * all on its seaward side (toward the right edge), where they can come and go without passing it. With `swim` they come on the
   * water, from past the right edge. `guests` are the birds
   * to come instead, of other species, with a flock or without.
   */
  protected joinedBy(n: number, doing: (bird: this, i: number) => Script, { variants = ['female', 'adult'], edge, beside = false, swim = false, guests }: { variants?: Variant[]; edge?: (i: number) => -1 | 1; beside?: boolean; swim?: boolean; guests?: Bird[] } = {}): this[] {
    const far = (b: Bird) => Math.hypot(b.pos.x - this.pos.x, b.pos.y - this.pos.y);
    if (guests) this.party = guests;
    const flockmates = this.flock && !guests;
    const birds = (guests ? guests : this.flock ? this.flock.birds.filter((b) => b !== this && b.current === null && !b.airborne).sort((a, b) => far(a) - far(b)).slice(0, n) : this.company(n, [beside ? this.pos.x : -Infinity, Infinity], variants)) as this[];
    birds.forEach((b, i) => {
      if (!flockmates && swim) {
        b.pos = { x: STAGE.width + 8 + 4 * i, y: 0 };
        b.pose.facing = -1;
      } else if (!flockmates && !beside) {
        const left = edge ? edge(i) < 0 : this.pos.x < STAGE.width / 2;
        b.pos = { x: left ? -6 - 4 * i : STAGE.width + 6 + 4 * i, y: 7 + i };
        b.pose.facing = left ? 1 : -1;
        b.airborne = true;
      }
      this.enlist(b, doing(b, i));
    });
    if (!flockmates) this.others = (dt) => birds.forEach((b) => b.update(dt));
    return birds;
  }

  /** Gives another of its kind its part in this behavior. A flockmate's has to end by itself. */
  protected enlist(b: this, part: Script) {
    b.current = this.current;
    b.script = part;
  }

  /** Whether `b` at `q` would be drawn across this perched bird. */
  private crowds(q: Vec, b: Bird): boolean {
    return Math.abs(q.x - this.pos.x) < this.size * 0.3 + b.size * 0.55 && q.y > this.pos.y - b.size && q.y < this.pos.y + this.size * 1.15;
  }

  /** The points `b` flies by on its way `to` a place so as not to cross in front of this perched bird: underneath it. None if the straight way is clear. */
  protected wayRound(b: Bird, to: Vec): Vec[] {
    const from = b.pos;
    let clear = true;
    for (let k = 0; k <= 1; k += 0.05) clear &&= !this.crowds({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }, b);
    if (clear) return [];
    const side = from.x < this.pos.x ? -1 : 1;
    const out = this.size * 0.3 + b.size * 1.2;
    // Down on its own side first, no farther out than it is: having to turn back there, it would loop up across this bird.
    return [side * Math.min(out, Math.abs(from.x - this.pos.x)), -side * out].map((dx) => ({ x: this.pos.x + dx, y: this.pos.y - b.size * 1.6 }));
  }

  /**
   * Small birds that have found this one at its roost gather round it and scold: they flit from spot to spot
   * on the twigs and bare limbs nearest it, always facing it and never across it, until partyLeaves sends them off.
   */
  protected mobbedBy(mobbers: Bird[]) {
    const { limbs, twigs = [], foliage } = this.world.habitat;
    const at = { x: this.pos.x, y: this.pos.y + this.size * 0.4 };
    const spots = [
      ...limbs.flatMap((l) => alongLimb(l)).filter((q) => !foliage.some((c) => c.front && Math.hypot(c.x - q.x, c.y - q.y) < c.r)),
      ...twigs.flatMap((l) => alongLimb(l)),
    ].filter((q) => q.y < this.pos.y || Math.abs(q.x - this.pos.x) > this.size * 0.3 + mobbers[0].size * 0.8)
      .filter((q) => !this.crowds(q, mobbers[0])).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y)).slice(0, 23);
    const around = (b: Bird, to: Vec) => this.wayRound(b, to);
    this.joinedBy(mobbers.length, function* (b): Script {
      const taken = (q: Vec) => mobbers.some((o) => o !== b && [o.claim, o.pos].some((p) => p && Math.hypot(p.x - q.x, p.y - q.y) < b.size * 0.8));
      for (;;) {
        const free = spots.filter((q) => !taken(q) && Math.hypot(q.x - b.pos.x, q.y - b.pos.y) > b.size * 0.7);
        const near = free.filter((q) => Math.hypot(q.x - b.pos.x, q.y - b.pos.y) < b.size * 3 && !around(b, q).length);
        const pool = b.airborne ? free : near;
        if (pool.length) {
          b.claim = pool[Math.floor(Math.random() * pool.length)];
          for (const q of around(b, b.claim)) yield* b.flyTo(q, { land: false });
          yield* b.flyTo(b.claim);
        }
        b.pose.facing = at.x > b.pos.x ? 1 : -1;
        for (let n = Math.ceil(rand(0, 2)); n > 0; n--) {
          // One bubble at a time; the rest scold with the bill only.
          if (!mobbers.some((o) => o.pose.speech)) b.say(b.ecology.call, 1);
          yield* b.poseTo({ beakOpen: 1, head: 0.1 }, 0.08);
          yield* b.wait(0.25);
          yield* b.poseTo({ beakOpen: 0, head: 0 }, 0.08);
          yield* b.wait(rand(0.1, 0.3));
        }
      }
    }, { guests: mobbers });
  }

  /** The birds drawn for this behavior (see joinedBy) fly off one after another past the nearer edge, while this one looks round, or goes on doing `meanwhile`. `around` gives the points each flies by on its way out (wayRound). With `swim` they swim out past the right edge instead. */
  protected *partyLeaves(meanwhile: () => Script = () => this.lookAround(0.5), { around, swim = false }: { around?: (b: Bird, to: Vec) => Vec[]; swim?: boolean } = {}): Script {
    this.party.forEach((b, i) => {
      b.current = this.current;
      b.script = (function* (): Script {
        yield* b.wait(0.25 * i);
        if (swim) {
          b.pose.facing = 1;
          for (let t = 0; !offStage(b); ) {
            const dt: number = yield;
            b.pos.x += b.ecology.groundSpeed * 2 * dt;
            b.pose.stride = Math.sin((t += dt) * 8);
          }
          yield* b.wait(Infinity);
        }
        const dir = b.pos.x < STAGE.width / 2 ? -1 : 1;
        const out = { x: dir < 0 ? -12 : STAGE.width + 12, y: 9 + i };
        for (const q of around ? around(b, out) : [{ x: b.pos.x + dir * 6, y: 7 + i }]) yield* b.flyTo(q, { land: false });
        yield* b.flyTo(out, { land: false, exit: true });
        // Out there until the behavior ends, not back in to perch.
        yield* b.wait(Infinity);
      })();
    });
    for (const until = this.world.time + 7; this.world.time < until && !this.party.every(offStage); ) yield* meanwhile();
  }

  /**
   * Rob `victim`, another bird carrying a fish: chase it through every twist and turn until it drops
   * the fish, and catch the fish before it hits the water. Jaegers and Heermann's Gulls are unrelated
   * and both do this. The victim is drawn for the rest of the behavior, flying off empty.
   */
  protected *robInFlight(victim: Bird): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    const item = (this.meal && FOODS[this.meal.kind].item) || 'fish';
    // The victim comes in over the water with its catch, from the far end of the bay.
    const dir: 1 | -1 = this.pos.x < 77 ? -1 : 1;
    const x0 = dir === -1 ? 97 : water.from + 2;
    const CHASE = 5;
    const v = victim.pose;
    v.carry = item;
    let dropped = false;
    // Weaving and climbing to shake off the chaser, then off and away once it has let go of the fish.
    const path = (t: number): Vec =>
      dropped ? { x: clamp(x0 + dir * (CHASE * 4.5 + (t - CHASE) * 9), 1, 99), y: 9 + (t - CHASE) * 4 } : { x: x0 + dir * t * 4.5, y: 9 + 3 * Math.sin(t * 2.4) };
    const clock = this.flyOther(victim, path);
    // Up to meet it, then in behind it, matching every turn.
    yield* this.wait(0.6);
    const behind = () => ({ x: victim.pos.x - dir * 3, y: victim.pos.y - 0.5 });
    const off = () => ({ x: this.pos.x - behind().x, y: this.pos.y - behind().y });
    while (clock() < CHASE && Math.hypot(off().x, off().y) > 4) {
      const ahead = path(clock() + 0.4);
      yield* this.flyTo({ x: ahead.x - dir * 3, y: ahead.y - 0.5 }, { land: false, speed: 1.4 });
    }
    const gap = off();
    yield* this.flyAlong(CHASE - clock(), (k) => {
      const left = Math.max(0, 1 - k * 3);
      const to = behind();
      return { x: to.x + gap.x * left, y: to.y + gap.y * left };
    }, { facing: dir });
    // The victim lets go of its fish, and the robber drops after it.
    dropped = true;
    v.carry = null;
    const from = { ...victim.billTip() };
    const fish = this.world.emit(item, from.x, from.y, { vx: dir * 2, gravity: 6, floor: 0, life: 4, by: this });
    const at = { x: from.x + dir * 2.4, y: Math.max(1.2, from.y - 3) };
    this.startlePrey();
    yield* this.alongside(this.flyTo(at, { land: false, speed: 1.9 }), () => {
      // The fish falls to meet it.
      const k = clamp(1 - Math.hypot(at.x - this.pos.x, at.y - this.pos.y) / 10, 0, 1);
      fish.x += (at.x - fish.x) * k * 0.2;
      fish.y += (at.y - fish.y) * k * 0.2;
    });
    fish.life = 0;
    // The dropped fish, caught where it falls.
    this.aimAt(at);
    this.take(Infinity, at);
  }

  /**
   * Another bird in this behavior's story flying `path` (seconds since it appeared to position) until the
   * behavior ends: a jaeger's victim, the crow a kingbird chases off. Returns the seconds it has flown. `pose(t)`, if
   * given, runs after each frame's flying pose, to set another (hovering at a flower, clinging to a trunk).
   */
  protected flyOther(other: Bird, path: (t: number) => Vec, flapHz = 4, pose?: (t: number) => void): () => number {
    const v = other.pose;
    other.airborne = true;
    other.pos = path(0);
    Object.assign(v, { wings: 'open', carryInFeet: false, neck: 0.25, head: 0, rotation: 0, facing: path(0.05).x >= path(0).x ? 1 : -1 });
    this.party = [other];
    let clock = 0;
    this.others = (dt) => {
      clock += dt;
      const a = path(clock);
      const b = path(clock + 0.05);
      other.pos = a;
      v.facing = b.x >= a.x ? 1 : -1;
      v.pitch = clamp(Math.atan2(b.y - a.y, Math.abs(b.x - a.x)) * 0.7, -0.8, 0.8);
      v.flap = Math.sin(clock * TAU * flapHz);
      pose?.(clock);
    };
    return () => clock;
  }

  /**
   * Run down `quarry`, a smaller bird that breaks out of cover at `from`: a level chase low over the ground, `speed`
   * units a second at about `height`. The quarry jinks, doubling back at each x of `turns` in order, and is caught in
   * the feet as it reaches the last. The hunter keeps to its line `lag` seconds behind and up to `rise` above it,
   * swooping down at it halfway along a long first leg and at every turn, where it slips back underneath; it closes on set
   * wings for the last swoop. Falcons, and any hawk that tail-chases birds. Starts from the air, at any distance.
   */
  protected *runDown(quarry: Bird, from: Vec, turns: number[], { speed = 24, height = 4, rise = 4.8, lag = 0.3 }: { speed?: number; height?: number; rise?: number; lag?: number } = {}): Script {
    // The quarry's line, worked out ahead so the hunter can follow it: it brakes and turns about in 0.36 s.
    const STEP = 1 / 120;
    const brake = speed / 0.18;
    const line: Vec[] = [];
    const swoops: number[] = [];
    const phase = rand(0, TAU);
    let x = from.x, v = Math.sign(turns[0] - x) * speed;
    const lead = Math.sign(v);
    turns.forEach((to, i) => {
      const dir = Math.sign(to - x);
      const last = i === turns.length - 1;
      const stop = last ? to : to - (dir * speed * 0.18) / 2;
      while ((stop - x) * dir > 0) {
        v = clamp(v + dir * brake * STEP, -speed, speed);
        x += v * STEP;
        const t = line.length * STEP;
        const up = ease(Math.min(1, t / 0.5));
        line.push({ x, y: from.y + (height + 1.2 * Math.sin(phase + t * 5.5) - from.y) * up });
      }
      const now = line.length * STEP;
      if (i === 0 && now > 1) swoops.push(now / 2);
      // Over it just after it turns, where their lines cross.
      if (!last) swoops.push(now + 0.18 + lag / 2);
    });
    const end = (line.length - 1) * STEP;
    // Before it broke cover: the hunter's own run in toward it, along the same line.
    const at = (t: number): Vec => (t < 0 ? { x: from.x + lead * speed * t, y: from.y } : line[Math.min(line.length - 1, Math.round(t / STEP))]);
    // Turning about, a bird rolls edge-on and keeps level, so its facing never flips from one frame to the next.
    const bank = (b: Bird, vx: number, vy: number) => {
      const k = Math.min(1, Math.abs(vx) / speed);
      b.pose.roll = 1.3 * (1 - k ** 4);
      b.pose.pitch = clamp(Math.atan2(vy, Math.max(Math.abs(vx), speed * 0.8)) * 0.7, -0.6, 0.6);
    };
    this.startlePrey();
    const clock = this.flyOther(quarry, at, drawnFlapRate(quarry.flight.flapRate), (t) => {
      const [p, q] = [at(t - 0.02), at(t + 0.02)];
      bank(quarry, (q.x - p.x) / 0.04, (q.y - p.y) / 0.04);
    });
    const goal = (t: number): Vec => {
      const q = at(t - lag * (1 - ease(clamp(1 - (end - t) / 0.5, 0, 1))));
      // It pulls up hard out of a swoop, so it keeps its speed as it comes about.
      const near = ease(Math.min(1, ...swoops.map((s) => (t < s ? (s - t) / 0.45 : (t - s) / 0.3))));
      const over = (1.5 + (rise - 1.5) * near) * ease(clamp((end - t) / 0.4, 0, 1));
      // It keeps its height over the bird itself, not over where the bird was.
      return { x: q.x, y: at(t).y + over };
    };
    // It comes onto that line smoothly from wherever, and however fast, it was flying (a critically damped spring).
    const g0 = goal(0), g1 = goal(0.02), K = 6;
    const off = { x: this.pos.x - g0.x, y: this.pos.y - g0.y };
    const dv = { x: this.vel.x - (g1.x - g0.x) / 0.02, y: this.vel.y - (g1.y - g0.y) / 0.02 };
    for (let t = 0; t < end; ) {
      const dt = yield;
      this.airTime += dt;
      t = Math.min(end, clock());
      const g = goal(t), fade = Math.exp(-K * t);
      const pos = { x: g.x + (off.x + (dv.x + K * off.x) * t) * fade, y: Math.max(1, g.y + (off.y + (dv.y + K * off.y) * t) * fade) };
      this.vel = { x: (pos.x - this.pos.x) / dt, y: (pos.y - this.pos.y) / dt };
      this.pos = pos;
      this.flightPose(end - t > 0.25);
      bank(this, this.vel.x, this.vel.y);
    }
    this.pose.roll = 0;
    this.party = [];
    this.others = null;
    this.take(Infinity, { ...this.pos });
  }

  /**
   * `quarry`, a bird that comes down on the ground at `at` from the side `dir` points to and feeds there until a hunter
   * coming the other way flushes it: `rise(k, to)` has it `k` (0..1) of the way up from the ground to `to`, as the hunter
   * closes in. Then either it is taken there, or it gets away: `flee` sends it on up and out of the frame ahead.
   */
  protected landQuarry(quarry: Bird, at: Vec, dir: 1 | -1) {
    const IN = 1.5;
    const rest = { ...quarry.pose, facing: dir };
    let spot = at;
    let fled = Infinity;
    const clock = this.flyOther(quarry, (t) => {
      const k = 1 - Math.min(1, t / IN), out = Math.max(0, t - fled);
      return { x: spot.x + dir * (42 * k + 34 * out), y: spot.y + 14 * k * k + 30 * out };
    }, drawnFlapRate(quarry.flight.flapRate), (t) => {
      quarry.airborne = t < IN || spot !== at;
      // Pecking now and then while it stands there.
      if (!quarry.airborne) Object.assign(quarry.pose, rest, t % 1.1 > 0.8 ? { pitch: -0.5, head: -0.6 } : {});
      else Object.assign(quarry.pose, { wings: 'open', facing: spot === at ? -dir : dir }, spot === at ? {} : { pitch: 0.5 });
    });
    return {
      rise: (k: number, to: Vec) => { if (k > 0) spot = { x: at.x + (to.x - at.x) * k, y: at.y + (to.y - at.y) * k }; },
      flee: () => { fled = clock(); },
    };
  }

  /**
   * aimAt for a fish it will carry off in its feet: drawn from now on as long as it will be there, and lying the way it
   * will hang, head away from the bird as it comes in heading `dir`, so nothing changes at the catch.
   */
  protected aimAtFish(at: Vec, item: 'fish' | 'bigFish', dir: 1 | -1) {
    this.aimAt(at);
    this.showAsHeld(item, dir);
  }

  /** How big to draw a fish in the water, `length` units long at scale 1, for it to be as big as in the bill (Look.catchSize). */
  protected fishScale(length: number): number {
    return (0.38 * this.look.catchSize! * this.size) / length;
  }

  /** The fish it is after, wherever it is now, drawn as aimAtFish does. */
  protected showAsHeld(item: 'fish' | 'bigFish', dir: 1 | -1) {
    const held = this.takesInFeet ? HELD_FISH[item] : 1;
    // The fish in the water is 1.5 units long at scale 1 (drawFood), a held one 0.3 of the bird, times HELD_FISH in the feet.
    if (this.world.prey) Object.assign(this.world.prey, { scale: (0.3 * held * this.size) / 1.5, facing: dir });
  }

  /**
   * Comes in low on set wings and takes what is at the surface at `at` in its feet as it passes, staying in the air:
   * the feet swing out ahead (Pose.feet) over the last `reach` units, and the talons are what reaches it. Hardly a splash.
   */
  protected *snatchAt(at: Vec, { reach = 8, speed = 1 }: { reach?: number; speed?: number } = {}): Script {
    const dir = at.x >= this.pos.x ? 1 : -1;
    const strike: Partial<NumericPose> = { feet: 2, pitch: 0.05, neck: 0, flap: 0.5 };
    const tip = this.feetIn(strike, dir);
    const goal = { x: at.x - tip.x, y: at.y - tip.y };
    // Leveling out short of it, so it doesn't sink past it into the water.
    yield* this.flyTo({ x: goal.x - dir * reach, y: goal.y + 1.2 }, { land: false, glide: true, speed });
    yield* this.flyTo(goal, { land: false, glide: true, speed, hold: strike });
    this.world.burst('splash', at.x, 0, 5);
    this.take(Infinity, this.footTip());
  }

  /**
   * What it has just snatched (snatchAt) is too heavy to lift: it beats hard, gets nowhere and comes down on the water,
   * then rows to the shore with both wings at once, towing the catch, and walks out with it to `to`. For a bird that
   * doesn't swim otherwise.
   */
  protected *haulAshore(to: number, { speed = 2.6, strokes = 0.8 }: { speed?: number; strokes?: number } = {}): Script {
    const water = this.world.habitat.water;
    if (!water || this.pos.x <= water.from) return;
    this.hold('bigFish');
    const p = this.pose;
    const was = { ...p }, y0 = this.pos.y, v0 = this.vel.x;
    // Where the body floats, measured from the feet (see frame).
    const { b } = this.frame;
    const down = b * (0.45 - this.look.draft) - b * 0.85;
    let t = 0;
    while (t < 1.4) {
      const dt = yield;
      t += dt;
      this.airTime += dt;
      const u = Math.min(1, t / 1.4);
      this.pos.x += v0 * (1 - u) ** 3 * dt;
      // Up a little on the first beats, then the weight wins.
      this.pos.y = y0 + (down - y0) * u * u + 1.2 * Math.sin(Math.PI * u);
      p.wings = 'open';
      const ease = Math.min(1, t / 0.2);
      p.flap = was.flap * (1 - ease) + ease * Math.sin(t * TAU * drawnFlapRate(this.flight.flapRate * 1.4));
      p.feet = was.feet * (1 - u);
      p.pitch = was.pitch + (0.2 - was.pitch) * u;
      p.wingTilt = was.wingTilt * (1 - ease);
      p.neck = was.neck + (0.7 - was.neck) * u;
    }
    this.world.burst('splash', this.pos.x, 0, 8);
    this.airborne = false;
    this.rowing = true;
    this.vel = { x: 0, y: 0 };
    this.pos.y = 0;
    p.facing = -1;
    const from = { flap: p.flap, sweep: p.sweep };
    // One stroke: wings lifted out of the water and forward, then pulled down and back through it; the bird surges on the pull.
    for (let c = 0; this.pos.x > water.from + 0.3; ) {
      const dt = yield;
      const a = c * TAU * strokes;
      c += dt;
      const next = c * TAU * strokes;
      const pull = Math.max(0, Math.sin(next));
      const ease = Math.min(1, c / 0.25);
      p.flap = from.flap * (1 - ease) + ease * (0.2 + 0.7 * Math.cos(next));
      p.sweep = from.sweep * (1 - ease) + ease * (0.35 - 0.35 * Math.cos(next));
      p.pitch = 0.2 + 0.08 * Math.sin(next);
      this.pos.x = Math.max(water.from + 0.2, this.pos.x - speed * (0.45 + 1.7 * pull) * dt);
      // The wings slap down on the water a third of the way through the pull.
      if (Math.floor(a / TAU + 0.8) !== Math.floor(next / TAU + 0.8)) this.world.burst('splash', this.pos.x + 1, 0, 6);
    }
    // Aground: up on its feet, wings shut, and out of the water on foot, dragging it.
    this.rowing = false;
    this.pos.x = water.from;
    this.pos.y = this.restY(water.from);
    p.crouch = 1;
    p.wings = 'folded';
    p.sweep = p.flap = 0;
    yield* this.poseTo(this.restingPose(), 0.5);
    yield* this.moveOnGround(to);
  }

  /** Tear at a catch held in the feet, bite by bite, until it is gone. Hawks, falcons and owls on a perch. */
  protected *eatCatch(bites = 4): Script {
    for (let i = 0; i < bites; i++) {
      yield* this.peck(1, 1.1);
      yield* this.wait(0.25);
    }
    this.hold(null);
  }

  /**
   * Put what it carries in the bill down on the perch between its feet and hammer it open: `bursts` of `blows`, the bill
   * coming down on it each time in the pose `strike` (the one in which this bird's bill reaches its own feet), a look
   * round after each, then the kernel swallowed. Chickadees; titmice and jays hold a seed or an acorn the same way.
   */
  protected *hammerHeld(strike: Partial<NumericPose>, { bursts = 3, blows = 5 }: { bursts?: number; blows?: number } = {}): Script {
    const item = this.pose.carry;
    if (!item) return;
    const rest = this.restingPose() as Record<string, number>;
    // Drawn back from the seed between blows, still bent over it.
    const back = Object.fromEntries(Object.entries(strike).map(([k, v]) => [k, v + (rest[k] - v) * 0.35]));
    yield* this.poseTo(strike, 0.25);
    this.hold(item, Infinity, true);
    yield* this.wait(0.2);
    for (let i = 0; i < bursts; i++) {
      for (let hit = 0; hit < blows; hit++) {
        yield* this.poseTo(back, 0.07);
        yield* this.poseTo(strike, 0.05);
        yield* this.wait(0.03);
      }
      const at = this.billTip();
      this.world.burst('chip', at.x, at.y, 2, 0, { speed: 0.5 });
      yield* this.relax(0.15);
      yield* this.lookAround(0.5);
    }
    // Picks the kernel out and swallows it.
    yield* this.poseTo(strike, 0.15);
    yield* this.swallowCatch();
  }

  /** Bites down on a catch on the ground and shakes its head hard with it. Shrikes. */
  protected *killBite(shakes = 4): Script {
    yield* this.poseTo({ beakOpen: 0.6 }, 0.08);
    yield* this.reachDown(this.peckPose(), 0.09, this.peckHeight() ?? -Infinity);
    yield* this.poseTo({ beakOpen: 0 }, 0.06);
    yield* this.wait(0.45);
    // Head up off the ground, then swung from one side right over to the other and back.
    yield* this.poseTo({ pitch: this.restingPose().pitch - 0.3, neck: 0.6, head: -0.4, crouch: 0.1 }, 0.12);
    for (let i = 0; i < shakes * 2; i++) yield* this.poseTo({ headTurn: i % 2 ? 0.5 : 2.6 }, 0.09);
    yield* this.relax();
  }

  /** Fixes what the bill holds at `at` in front of it (on a thorn, in a fork): held over it and pushed down, three times, and left there until the behavior ends. Shrikes. */
  protected *fixCatch(at: Vec): Script<Particle | null> {
    const item = this.pose.carry;
    if (!item) return null;
    this.pose.facing = at.x > this.pos.x ? 1 : -1;
    const over = this.bendTo({ x: at.x, y: at.y + this.size * 0.14 });
    const on = this.bendTo(at);
    yield* this.poseTo(over, 0.3);
    for (let i = 0; i < 3; i++) {
      yield* this.poseTo(on, 0.1);
      yield* this.wait(0.12);
      if (i < 2) yield* this.poseTo(over, 0.14);
    }
    this.hold(null);
    const fixed = this.world.emit(item, at.x, at.y, { life: Infinity, by: this, r: this.size * (this.look.itemScale ?? 1) });
    yield* this.wait(0.12);
    yield* this.relax();
    return fixed;
  }

  /** The pose that brings the bill tip nearest `at` from where the bird stands, with the least bending. Searched in wide steps, then in small ones round the best of those: trying every pose in small steps held up the frame. */
  protected bendTo(at: Vec): Partial<NumericPose> {
    const { pitch } = this.restingPose();
    let best = { bend: 0, neck: 1.1, head: 0 }, least = Infinity;
    const search = (mid: typeof best, step: number, n: [number, number, number]) => {
      for (let i = -n[0]; i <= n[0]; i++)
        for (let j = -n[1]; j <= n[1]; j++)
          for (let k = -n[2]; k <= n[2]; k++) {
            const bend = clamp(mid.bend + i * step, -0.3, 1.6), neck = clamp(mid.neck + j * 2 * step, -1.5, 1.1), head = clamp(mid.head + k * step, -1.6, 0.4);
            const bent = Math.abs(bend) * 2 + (1.1 - neck) * 0.4 + Math.abs(head) * 0.5;
            if (bent >= least) continue;
            const tip = this.billWith({ pitch: pitch - bend, neck, head });
            const cost = Math.max(0, Math.hypot(tip.x - at.x, tip.y - at.y) - 0.15) * 20 + bent;
            if (cost < least) [best, least] = [{ bend, neck, head }, cost];
          }
    };
    search({ bend: 0.6, neck: -0.2, head: -0.6 }, 0.3, [3, 2, 3]);
    search(best, 0.1, [2, 2, 2]);
    search(best, 0.05, [1, 1, 1]);
    return { pitch: pitch - best.bend, neck: best.neck, head: best.head };
  }

  /** Tears `bites` pieces off a catch fixed in front of it (on a thorn), pulling back on each and swallowing it; the catch shrinks to `left` of its full size, gone at 0. */
  protected *tearAt(catchOn: Particle, bites: number, left: number): Script {
    const from = catchOn.r!;
    for (let i = 1; i <= bites; i++) {
      const at = this.bendTo({ x: catchOn.x, y: catchOn.y - 0.06 * from });
      yield* this.poseTo({ ...at, beakOpen: 0.4 }, 0.15);
      yield* this.poseTo({ beakOpen: 0 }, 0.06);
      // Two tugs against the hold of the thorn before the piece comes away.
      for (let k = 0; k < 2; k++) {
        yield* this.poseTo({ pitch: at.pitch! + 0.12, head: at.head! + 0.15 }, 0.09);
        yield* this.poseTo(at, 0.07);
      }
      catchOn.r = from + (left * this.size * (this.look.itemScale ?? 1) - from) * (i / bites);
      if (catchOn.r < 0.01) catchOn.life = 0;
      this.hold('meat');
      yield* this.relax(0.15);
      yield* this.swallowCatch();
      yield* this.relax();
    }
  }

  /** A catch beaten on the limb it stands on, the bill coming down onto the wood. */
  protected *beatOnLimb(limb: Limb): Script {
    yield* this.whackCatch(4, this.bentTo({ ...ON_WOOD, headTurn: 1 }, topOf(limb)));
  }

  /**
   * Beat a catch held in the bill against the perch: `blows` swings of the head from one side, up, over to the other
   * and down onto the wood, the head turning as it swings. `down` is the end of the swing, where the bill brings the
   * catch onto this bird's perch. Kingfishers.
   */
  protected *whackCatch(blows: number, down: Partial<NumericPose>): Script {
    if (!this.pose.carry) return;
    this.hold(this.pose.carry);
    for (let i = 0; i < blows; i++) {
      yield* this.poseTo({ neck: 1.1, head: 0.35, headTurn: 0.5, crest: 0.6 }, 0.16);
      yield* this.poseTo(down, 0.1);
      yield* this.wait(0.12);
    }
    yield* this.poseTo({ neck: 0.9, head: 0.1, headTurn: 0 }, 0.18);
    yield* this.wait(0.25);
  }

  /** Perched: how far toward the pose `to` it bends for the bill to come `into` below the wood, whose top is at `top(x)` (a sloping limb). */
  protected bentTo(to: Partial<NumericPose>, top: (x: number) => number, into = 0): Partial<NumericPose> {
    const rest = this.restingPose() as Record<string, number>;
    const at = (k: number) => Object.fromEntries(Object.entries(to).map(([key, v]) => [key, rest[key] + (v - rest[key]) * k])) as Partial<NumericPose>;
    let k = 0;
    // The turn of the head is part of the pose at every step, not something it bends into.
    const pose = () => (to.headTurn === undefined ? at(k) : { ...at(k), headTurn: to.headTurn });
    for (let tip = this.billWith(pose()); k < 1 && tip.y > top(tip.x) - into; tip = this.billWith(pose())) k += 0.02;
    return pose();
  }

  /**
   * Wipe the bill on the perch: bent down to it (`down`, the pose that brings the bill onto the wood), `strokes` quick
   * drags along it, one side of the bill and then the other.
   */
  protected *wipeBill(strokes: number, down: Partial<NumericPose>): Script {
    yield* this.poseTo({ ...down, headThrust: 0.6, headTurn: 0.2 }, 0.15);
    for (let i = 0; i < strokes; i++) {
      const out = i % 2 === 1;
      yield* this.poseTo({ headThrust: out ? 0.6 : -0.6, headTurn: out ? 0.2 : 1 }, 0.12);
    }
    yield* this.relax();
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

  /** Turn leaves over on the ground with the bill: down under them, then a quick flick up that sends `leaves` off it. */
  protected *flipLeaves(leaves = 3): Script {
    yield* this.reachDown(this.peckPose(1, 0), 0.1, this.world.floorY(this.pos.x));
    const at = this.billTip();
    this.world.burst('leaf', at.x, at.y + 0.2, leaves, this.pose.facing);
    yield* this.poseTo({ neck: 0.1, head: -0.3, crouch: 0.2 }, 0.08);
    yield* this.wait(0.15);
  }

  /** Flip a catch into the air, end over end, catch it by the head and swallow it head first, the tail last to go. */
  protected *flipAndSwallow(): Script {
    const item = this.pose.carry;
    if (!item) return;
    yield* this.poseTo({ neck: 0.7, head: -0.3 }, 0.12);
    yield* this.poseTo({ neck: 1.2, head: 0.9, beakOpen: 0.5 }, 0.1);
    const from = this.billTip();
    const to = this.billWith({ neck: 1.2, head: 1.15 });
    this.hold(null);
    const tossed = this.world.emit(item, from.x, from.y, { life: 9, by: this, turn: this.pose.facing * 0.9, r: this.size });
    const [seconds, rise] = [0.6, this.size * 0.55];
    for (let t = 0; t < seconds; ) {
      t += yield;
      const k = Math.min(1, t / seconds);
      tossed.x = from.x + (to.x - from.x) * k;
      tossed.y = from.y + (to.y - from.y) * k + 4 * rise * k * (1 - k);
      // From crosswise in the bill, end over end, to lengthwise along it, head down.
      tossed.turn = this.pose.facing * (0.9 + (1.15 - 1.5 * Math.PI - 0.9) * k);
      this.pose.head = 0.9 + 0.25 * k;
    }
    tossed.life = 0;
    this.pose.swallow = 0.01;
    this.hold(item);
    yield* this.wait(0.2);
    // Down in gulps.
    for (const s of [0.35, 0.7, 1]) {
      yield* this.poseTo({ swallow: s, beakOpen: 0.35, neck: 1.1 }, 0.16);
      yield* this.poseTo({ beakOpen: 0.2, neck: 1.25 }, 0.12);
    }
    this.hold(null);
    this.pose.swallow = 0;
    yield* this.poseTo({ head: 0.3, beakOpen: 0 }, 0.2);
  }

  /** Call all the while `main` runs, a flight above all: rattle after rattle, the bill chattering open, with a breath between. */
  protected *callThrough(main: Script<unknown>, { rattle = 1.5, breath = 0.35 }: { rattle?: number; breath?: number } = {}): Script {
    let t = 0;
    yield* this.alongside(main, (dt) => {
      t += dt;
      const on = t % (rattle + breath) < rattle;
      this.pose.beakOpen = on ? 0.6 + 0.35 * Math.sin(t * TAU * 9) : 0;
      if (on) this.say(this.ecology.call, 0.2);
    }, { after: true });
    this.pose.beakOpen = 0;
  }

  /** Swallow what it came up with, head back. */
  protected *swallowCatch(): Script {
    if (!this.pose.carry) return;
    this.hold(this.pose.carry);
    yield* this.poseTo({ neck: 1.2, head: 0.5 }, 0.15);
    yield* this.wait(0.5);
    this.hold(null);
  }

  /** Fly `main` with the head bent down to `aim`, eased in over a moment: a bird searching the water below it. */
  protected *billDown(main: Script<unknown>, aim: number): Script {
    let head = this.pose.head;
    yield* this.alongside(main, (dt) => {
      head += (aim - head) * Math.min(1, dt * 6);
      this.pose.head = head;
    }, { after: true });
  }

  /**
   * Swallow the catch in the bill while `main` flies on: `after` seconds in, the head comes up, the catch is turned to
   * lie along the bill and goes down in `gulps`. `main` has to last long enough (after + 0.35 + 0.3 * gulps seconds).
   */
  protected *swallowInFlight(main: Script<unknown>, { after = 0.4, gulps = 3 }: { after?: number; gulps?: number } = {}): Script {
    const p = this.pose;
    this.hold(p.carry);
    const TURN = 0.35;
    let t = -after;
    yield* this.alongside(main, (dt) => {
      t += dt;
      if (t < 0) return;
      const up = ease(Math.min(1, t / TURN));
      const g = (t - TURN) / 0.3;
      const back = g > gulps ? Math.max(0, 1 - (g - gulps) * 1.5) : 1;
      p.head = 0.6 * up * back;
      p.neck += 0.35 * up * back;
      if (!p.carry) return;
      if (this.holdsCrosswise) p.carryGrip = 1 - up;
      if (g >= gulps) {
        this.hold(null);
        p.swallow = p.carryTurn = p.beakOpen = 0;
      } else if (g >= 0) {
        p.carryTurn = 0;
        p.swallow = Math.max(0.01, (Math.floor(g) + Math.min(1, (g % 1) * 2)) / gulps);
        p.beakOpen = 0.35 * Math.sin(Math.PI * (g % 1));
      } else p.carryTurn = (Math.PI / 2) * up;
    }, { after: true });
    this.hold(null);
    p.swallow = p.carryTurn = p.beakOpen = 0;
  }

  /**
   * Come down on `spot` slowing all the way: past a point low short of it, then the last of it with the body reared up
   * and the tail spread to brake, easing down to its standing pose.
   */
  protected *flareDown(spot: Vec): Script {
    const dir = Math.sign(spot.x - this.pos.x) || 1;
    yield* this.flyTo({ x: spot.x - dir * this.size * 0.9, y: spot.y + this.size * 0.35 }, { land: false, speed: 0.55, ease: true });
    yield* this.flyTo(spot, { speed: 0.25, hold: { pitch: 0.65, tailFan: 1, head: -0.3 }, ease: true });
    this.pose.tailFan = 0;
  }

  /**
   * A level U-turn seen from the side: the turn swings out toward the viewer or away, so it shows as the bird running
   * on `width` units, rolled edge-on as it turns, and coming back the other way at the same height. For a bird whose
   * turns are wide (auks), and for skims and low patrols that must not loop up to turn (ENGINE.md M3). With `glide`
   * it turns on set wings; `speed` (a multiple of cruise speed) paces it, and it comes down `drop` on the way round.
   */
  protected *swingRound(width: number, glide = false, speed?: number, drop = 0): Script {
    const dir = this.pose.facing;
    const x0 = this.pos.x;
    const y0 = this.pos.y;
    // `speed`, a multiple of cruise speed, sets the pace of the turn: a display flight slowing as it ends.
    const v = speed ? this.cruise * speed : Math.max(Math.hypot(this.vel.x, this.vel.y), this.cruise * 0.5);
    let last = this.world.time;
    yield* this.tween((Math.PI * width) / v, (t) => {
      this.airTime += this.world.time - last;
      last = this.world.time;
      this.pos = { x: x0 + dir * width * Math.sin(Math.PI * t), y: y0 - drop * t };
      this.vel = { x: dir * v * Math.cos(Math.PI * t), y: 0 };
      this.flightPose(!glide);
      this.pose.roll = 1.3 * Math.sin(Math.PI * t);
    });
    this.pose.roll = 0;
  }

  /**
   * Fly a set curve in the air: `path(k)` from k = 0 to 1 over `seconds`, wings beating, the body turning along it at up
   * to 9 radians a second. `facing`: the side it faces all the way, for a curve that runs straight up or down (left out,
   * the way it is going). `each` runs after each frame's flying pose. For a display's dive in a J, which flyTo, steering
   * from point to point, would loop.
   */
  protected *flyAlong(seconds: number, path: (k: number) => Vec, { facing, each }: { facing?: 1 | -1; each?: (k: number) => void } = {}): Script {
    for (let t = 0; t < seconds; ) {
      const dt = yield;
      t += dt;
      this.airTime += dt;
      const k = Math.min(1, t / seconds);
      const to = path(k);
      this.vel = { x: (to.x - this.pos.x) / dt, y: (to.y - this.pos.y) / dt };
      this.pos = to;
      const { pitch } = this.pose;
      this.flightPose(true);
      if (facing) this.pose.facing = facing;
      this.pose.pitch = pitch + clamp(this.pose.pitch - pitch, -9 * dt, 9 * dt);
      each?.(k);
    }
  }

  /**
   * Low passes back and forth over the stretch from a to b, starting from the nearer end, the way a
   * harrier, a barn owl or a vulture searches open ground. Ends over whichever end the last pass reaches.
   * `glide` flies the passes on set wings. `swing` turns at each end in a level swing of that many units
   * (swingRound) instead of looping up and round, so the passes stay at one height.
   */
  protected *quarterOver(a: number, b: number, height: number, passes = 2, speed = 0.6, { glide = false, swing = 0 }: { glide?: boolean; swing?: number } = {}): Script {
    let [from, to] = Math.abs(this.pos.x - a) < Math.abs(this.pos.x - b) ? [a, b] : [b, a];
    yield* this.flyTo({ x: from, y: height }, { land: false });
    if (swing && (to - from) * this.pose.facing < 0) yield* this.swingRound(swing, glide);
    for (let i = 0; i < passes; i++) {
      // The swing carries it `swing` past where it starts turning, so it starts that much short of the end.
      const end = swing ? to - Math.sign(to - from) * swing : to;
      yield* this.flyTo({ x: (from + end) / 2, y: height + 0.8 }, { land: false, speed, glide });
      yield* this.flyTo({ x: end, y: height }, { land: false, speed, glide });
      if (swing && i < passes - 1) yield* this.swingRound(swing, glide);
      [from, to] = [to, from];
    }
  }

  /** Warn the prey: a hunter is coming in. */
  protected startlePrey() {
    if (this.meal) this.world.startle(this.meal.kind, this);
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
    const animal = show || seen ? { kind: this.meal.kind, x: at.x, y: at.y, by: this, depth: this.depth } : null;
    // A flock feeding on the ground together: an animal for each bird, not one that jumps from bird to bird.
    if (this.flock?.current && this.onGround && !this.submergedAt(at)) {
      this.world.release(this);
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
   * Struggles up out of the water with a load: `seconds` laboring at the surface, the wings beating deep and slow and
   * spray flying at each stroke, then a climb to `to` that starts slow and surges a little with every downstroke. Ospreys.
   */
  protected *heaveOut(to: Vec, { seconds = 1, speed = 0.45, flapRate = 2.5 } = {}): Script {
    const stroke = this.stroke;
    this.stroke = { flapRate, flapDuty: 1 };
    const from = { ...this.pos };
    const p = this.pose, p0 = { ...p }, dir = p.facing;
    let beats = Math.floor(this.airTime * flapRate);
    this.vel = { x: 0, y: 0 };
    yield* this.alongside(this.tween(seconds, (t) => {
      const up = ease(Math.min(1, t / 0.45));
      this.flightPose(true);
      p.pitch = p0.pitch + (0.55 - p0.pitch) * up;
      p.sweep = p0.sweep * (1 - up);
      p.flap = p0.flap + (p.flap - p0.flap) * up;
      // Up to the surface, then wallowing there, half out at each stroke.
      this.pos = { x: from.x + dir * t, y: from.y * (1 - up) + up * (-0.5 - 0.4 * p.flap) };
    }), (dt) => {
      this.airTime += dt;
      const n = Math.floor(this.airTime * flapRate);
      if (n > beats && this.pos.y > -1.5) this.world.burst('splash', this.pos.x, 0, 12, 0, { speed: 1.2 });
      beats = n;
    });
    let t = 0;
    const pace = () => Math.min(1, 0.25 + t * 0.5) * (1 - 0.35 * Math.cos(this.airTime * TAU * drawnFlapRate(flapRate)));
    // Shallow at first, then steeper, so it isn't a ruler-straight line.
    const legs = [{ x: this.pos.x + (to.x - this.pos.x) * 0.45, y: to.y * 0.22 }, to];
    for (const leg of legs) yield* this.alongside(this.flyTo(leg, { land: false, speed, pace, ease: true }), (dt) => (t += dt));
    this.stroke = stroke;
  }

  /**
   * Shakes the water off as it flies on along `flight` (a flyTo), the way a wet dog does: the whole body rocking
   * quickly to and fro, the wings with it, and drops flying off. Ospreys.
   */
  protected *shakeOff(flight: Script<unknown>, seconds = 1.2, hz = 5): Script {
    const p = this.pose;
    let t = 0, drops = 0;
    yield* this.alongside(flight, (dt) => {
      t += dt;
      const on = t < seconds ? Math.sin(Math.PI * Math.min(1, (t / seconds) * 1.2)) : 0;
      const s = Math.max(0, on) * Math.sin(t * TAU * hz);
      p.shake = 0.35 * s;
      if (t < seconds && t > drops * 0.07) {
        drops++;
        const { x, y } = this.toStage(0, 0);
        this.world.burst('splash', x, y, 4, s > 0 ? 1 : -1);
      }
    });
    p.shake = 0;
  }

  /**
   * Drop onto prey on the ground, mantle over it with wings spread, then tear at it. Hawks, owls and the harrier.
   * It comes down on its feet, `pose` held on the way. `mantle` is how the wings are then held (as `flap`), and `tear` the
   * pose in which this bird's bill reaches the catch under its feet, for slow bites there (tearHeld) instead of pecks.
   */
  protected *grab(spot: Vec, bites = 2, { pose, mantle = -0.5, tear }: { pose?: Partial<NumericPose>; mantle?: number; tear?: Partial<NumericPose> } = {}): Script {
    spot = this.takeLead() ?? spot;
    yield* this.strikeAt(spot, { land: true, speed: 0.9, hold: Infinity, pose: { feet: this.legsDown, ...pose } });
    this.world.burst('dust', spot.x, 0, 4);
    this.pose.wings = 'open';
    const { pitch, neck, head } = this.restingPose();
    yield* this.poseTo({ pitch, neck, head, crouch: 0.5, flap: mantle }, 0.2);
    yield* this.wait(0.8);
    yield* this.relax();
    if (tear) yield* this.tearHeld(tear, bites);
    else yield* this.peck(bites, 0.9);
  }

  /** The Pose.feet at which the legs hang as far below the body in the air as they are long standing. */
  private get legsDown(): number {
    const { b, legFull } = this.frame;
    return clamp((legFull - b * 0.15) / (this.size * 0.34 - b * 0.4), 0, 1);
  }

  /** Bends to the catch in its feet, takes hold in the pose `at`, pulls and swallows, `bites` times, less of it left each time. */
  protected *tearHeld(at: Partial<NumericPose>, bites: number): Script {
    for (let i = 0; i < bites; i++) {
      yield* this.poseTo(at, 0.2);
      yield* this.wait(0.35);
      this.pose.carrySize *= 0.85;
      yield* this.relax(0.25);
      yield* this.wait(0.3);
    }
  }

  /**
   * Somewhere within `range` to move to on foot or on the water: on the food while feeding, else around here. On food
   * it goes at least `min` where there is a spot that far off, so a walker's walk between pecks shows.
   */
  protected foodSpot(range: number, min = 0): Vec {
    const site = this.meal?.site;
    const water = this.world.habitat.water;
    const land = this.world.habitat.land;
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
    if (pieces?.length) options = pieces.filter(ok);
    else {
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

  /** How deep to look for food in water from the surface: no deeper than the bill reaches. Elsewhere, the food's height. */
  private aimY(site: FoodSite): number {
    if (!this.afloat || site.y >= 0 || site.units) return site.y;
    const rest = this.restingPose();
    return Math.max(site.y, this.billWith({ pitch: rest.pitch - 0.9, neck: -1.4, head: -1.5, crouch: 0.45 }).y);
  }

  /** Where to stand for the bill to come down on the ground at x = b: a head and bill to one side of it, the side nearer the bird. */
  protected beside(b: number, lo: number, hi: number): number {
    const sides = [b - this.groundReach, b + this.groundReach].filter((x) => x >= lo && x <= Math.min(hi, this.wadeMax()));
    if (!sides.length) return clamp(b, lo, hi);
    return sides.reduce((a, c) => (Math.abs(c - this.pos.x) < Math.abs(a - this.pos.x) ? c : a));
  }

  /** A point `height` above the food, for a bird that hunts from the air; null when not feeding. */
  protected huntSpot(height: number): Vec | null {
    const site = this.meal?.site;
    if (!site) return null;
    const x = this.takeLead()?.x ?? rand(site.x[0], site.x[1]);
    this.aimAt({ x, y: site.y }, false);
    return { x, y: Math.min(this.flight.ceiling, site.y + height) };
  }

  /**
   * Flies through a swarm to `bug` and snaps it up, for a bird that hawks insects on the wing. It takes each one
   * on a long, level run: one that is not well out ahead of it (behind it, or straight above or below) it first
   * swings round to come at from the side, not back and forth or up and down inside a swarm smaller than its turn.
   */
  protected *sweepTo(bug: Vec, opts: FlyOpts = {}): Script {
    // Ahead is the way it is going, which a steep climb or dive can leave different from the way it faces.
    const dir = Math.abs(this.vel.x) > 0.5 ? Math.sign(this.vel.x) : this.pose.facing;
    // The bill gets there first, so the run is that much shorter.
    const reach = Math.abs(this.billTip().x - this.pos.x);
    if (this.airborne && (bug.x - this.pos.x) * dir - reach < Math.abs(bug.y - this.pos.y)) {
      // The run starts level with the bug: on this side of it if that is still ahead, else on past both, to swing
      // round and come back at it.
      const run = reach + rand(6, 10);
      let x = (bug.x - dir * run - this.pos.x) * dir > 0 ? bug.x - dir * run : (dir > 0 ? Math.max(bug.x, this.pos.x) : Math.min(bug.x, this.pos.x)) + dir * run;
      // No room on past it (the edge of the flock's room or the stage): it turns round now, to the start of a run
      // between it and the bug, and comes at the bug from there, not past it to the edge and round in a loop.
      const [lo, hi] = this.box?.x ?? [1, 99];
      if (x < lo || x > hi) x = clamp(bug.x + dir * run, lo, hi);
      // A start behind it and closer than its turn is wide it would only loop round, and one the edge has pushed
      // in near the bug leaves a run too short to straighten out of the turn before it: the turn alone brings it
      // round to the bug, so it heads straight for that.
      const back = (this.pos.x - x) * dir;
      if ((back <= 0 || back >= 2 * this.turnRadius) && Math.abs(bug.x - x) >= this.turnRadius) yield* this.flyTo({ x, y: bug.y }, { ...opts, land: false });
    }
    yield* this.flyTo(bug, { ...opts, land: false, bill: true });
    this.take(0.3, bug);
  }

  /** Flies `leg` with the bill opening wide as the bird closes on `bug`, and shutting whenever it is not near one. */
  protected gaping(leg: Script<unknown>, bug: Vec | null): Script {
    const p = this.pose;
    return this.alongside(leg, (dt) => {
      const near = this.airborne && !!bug && Math.hypot(bug.x - this.pos.x, bug.y - this.pos.y) < this.size * 1.5;
      p.beakOpen = clamp(p.beakOpen + (near ? 9 : -9) * dt, 0, 1);
    });
  }

  /**
   * Jerky, bounding hawking through a deep swarm: each insect is on the other side, above or below, of the last one and
   * a short dart farther on, taken at its own speed with the bill open wide (see gaping).
   */
  protected *zigzagHunt(catches: number): Script {
    const site = this.meal?.site;
    let up = Math.random() < 0.5 ? 1 : -1;
    for (let i = 0; i < catches; i++, up = -up) {
      let bug = this.preySpot({ x: this.within(this.pos.x + rand(-22, 22)), y: rand(22, 42) });
      if (site) {
        // Short of the swarm's ends, to leave some of the turn back inside it.
        const [lo, hi] = [site.x[0] + 10, site.x[1] - 10];
        const on = this.pos.x + this.pose.facing * rand(9, 14);
        bug = this.aimAt({ x: this.airborne && on > lo && on < hi ? on : clamp(bug.x, lo, hi), y: site.y + up * rand(0.4, 0.9) * (site.spread ?? 3) });
      }
      // A last quick lunge as it closes on the insect.
      const pace = () => (Math.hypot(bug.x - this.pos.x, bug.y - this.pos.y) < this.size * 1.6 ? 1.5 : 1);
      yield* this.gaping(this.sweepTo(bug, { speed: rand(0.8, 1.3), pace }), bug);
    }
  }

  /** The point a strike aims at: on the food, else `fallback`. */
  /**
   * One of `pieces` at random, and in a flock one no flockmate is going for while there is one, so two are not
   * drawn at the same berry or leaf. Remembered as this bird's aim for the rest of the behavior.
   */
  private pickPiece<V extends Vec>(pieces: V[]): V {
    const taken = (u: Vec) => !!this.flock?.birds.some((b) => b !== this && b.aim && Math.hypot(b.aim.x - u.x, b.aim.y - u.y) < 0.5);
    const open = pieces.filter((u) => !taken(u));
    const pool = open.length ? open : pieces;
    const piece = pool[Math.floor(Math.random() * pool.length)];
    this.aim = piece;
    return piece;
  }

  /**
   * An x in the range for the next catch, at least `min` away from a bird already flying through it: ahead while there
   * is room ahead, not behind it. Turning back after every catch, it would flick left and right.
   */
  protected aheadIn([lo, hi]: [number, number], min = 2): number {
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
    return rand(...(ways.find(([a, b]) => b > a) ?? [lo, hi]));
  }

  /** Where the next catch is. One it picks itself is at least `away` to either side of the bird, or at the far end of food that does not reach so far. */
  protected preySpot(fallback: Vec, away = 0): Vec {
    const site = this.meal?.site;
    if (!site) return fallback;
    const lead = this.takeLead();
    if (lead) return this.aimAt(lead);
    const piece = site.units?.length ? this.pickPiece(site.units) : null;
    if (piece) return { ...piece };
    // Anywhere through a loose swarm or flock's depth, but not into the ground under it; a fish stays in the water.
    let x = this.aheadIn(site.x);
    if (away) {
      const [lo, hi] = site.x, me = this.pos.x;
      const sides = [[lo, me - away], [me + away, hi]].filter(([a, b]) => b > a);
      const side = sides[Math.floor(Math.random() * sides.length)];
      x = side ? rand(side[0], side[1]) : me - lo > hi - me ? lo : hi;
    }
    const y = site.y + (site.spread ? rand(-1, 1) * site.spread : 0);
    return this.aimAt({ x, y: site.y > 0 ? Math.max(1, y) : site.y < 0 ? clamp(y, this.world.floorY(x) + 0.6, -0.4) : y });
  }

  /** The x range of the food the running behavior is after, optionally only if it lies on dry ground. */
  protected mealRange(onLand = false): [number, number] | null {
    const site = this.meal?.site;
    if (!site) return null;
    const [lo, hi] = this.world.habitat.land;
    if (onLand && ((site.y !== 0 && !site.stand) || site.x[1] < lo || site.x[0] > hi)) return null;
    return onLand ? [Math.max(lo, site.x[0]), Math.min(hi, site.x[1])] : site.x;
  }

  protected groundSpot(near: number, range: number): Vec {
    return { x: this.world.clampLand(this.inBoxX(near + rand(-range, range))), y: 0 };
  }

  /** Whether a point is in the box, or there is none. */
  protected inBox(q: Vec): boolean {
    const b = this.box;
    return !b || (q.x >= b.x[0] && q.x <= b.x[1] && q.y >= b.y[0] && q.y <= b.y[1]);
  }
}
