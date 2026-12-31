import type { Item, Look, Vec } from '../traits';
import { STAGE } from '../World';
import type { Bird } from '../Bird';

/** The pose, and the numbers and small sums the parts of Bird share. */

/** Stage units per second for each m/s of real airspeed. */
export const SPEED = 2.2;
/** A full turn, in radians. */
export const TAU = Math.PI * 2;
/** Share of a run on the water (runOnWater) spent speeding up. */
export const RUN_EASE = 0.25;
/** Flockmates sharing a perch sit this many body lengths apart: overlapping a little, as a tight flock does, never one on top of another. */
export const SHARE_GAP = 0.6;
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

/** Units a second a bird on foot moves toward the viewer or away as it changes rows (Bird.depth). */
export const ROW_PACE = 1.5;

/** Seconds a wagging tail takes to go down, up and back (see Bird.wagTail). No source gives a rate; this one reads as a pump, not a quiver. */
export const WAG_SECONDS = 0.36;
/** Pumps a second of the rear bob (Ecology.rearBob). No source gives a rate (research/birds/scolopacidae.md). */
export const REAR_BOBS = 2.9;

/** Out of sight past an edge of the scene. */
export const offStage = (b: Bird) => b.pos.x < -10 || b.pos.x > STAGE.width + 10;
/** Wingbeats up to this rate are drawn at their real speed: at 60 frames a second each beat still gets six frames. */
export const TRUE_TO_LIFE_FLAP = 10;
/** The fastest beat a 60 Hz screen draws smoothly, three frames per beat. The hummingbird's 45 is drawn here. */
export const MAX_DRAWN_FLAP = 20;
/** Chosen so the curve passes through (45, 20): solves k * ln(1 + 35 / k) = 10. */
export const FLAP_KNEE = 4.68;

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
export const ease = (t: number) => t * t * (3 - 2 * t);
/** The roll of a bird turning round in the air, for every such turn: `off` is how far it is from heading straight at us or away (0, all but edge-on, `most`) to level again (1). */
export const edgeOn = (off: number, most = 1.45) => most * (1 - ease(Math.min(1, off)));
/** How long a body turned by Pose.yaw looks against side-on: end-on, as wide as it is, about 0.4 of its length. */
export const endOn = (yaw: number) => Math.hypot(Math.cos(yaw), 0.4 * Math.sin(yaw));
/**
 * How far a clinging bird is turned toward us (`roll`) at `k` of the way across the bark in front, from one edge of the
 * trunk (0) to the other (1): side-on to us half way, foreshortened to its narrowest.
 */
export const faceRoll = (k: number) => (Math.PI / 2) * 0.85 * Math.sin(Math.PI * clamp(k, 0, 1));
export const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** A place for each of `n` birds in a flock, up to `spread` from its middle: evenly spaced over an oval (a sunflower's seeds), so no two fly as one. Left to right. */
export const flockPlaces = (n: number, spread: Vec): Vec[] =>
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

/** Ways to reach an insect on a leaf standing on a limb: level, a little down, down in front of the feet, and up. */
export const FROM_LIMB = [{ pitch: 0.35, neck: 0.95, head: 0 }, { pitch: 0.2, neck: 0.6, head: -0.2 }, { pitch: -0.2, neck: 0.3, head: -0.6 }, { pitch: 0.6, neck: 1.2, head: 0.5 }];

/** The parts of the pose a new behavior moves on from smoothly (see Bird.perform): how the body, head, tail and wings are held. */
export const CARRIES_ON: ReadonlySet<keyof NumericPose> = new Set(['pitch', 'neck', 'neckExt', 'head', 'tailAngle', 'tailFan', 'crouch', 'flap', 'cover']);

/** Units a second a bird's legs come down before it lands, on average: a Great Blue Heron's in about a second, as filmed, short ones in LAND_MIN (research/birds/ardeidae.md). */
export const LEGS_DOWN = 5;
/** The least time, in seconds, a bird takes to let its legs down, however short. No source gives one: enough for the feet to show before it lands. */
export const LAND_MIN = 0.5;
/** By this many seconds before it lands on its feet a bird's body is level, no longer nose down; only then it tips up to stand. */
export const LEVEL = 0.3;
/** Units a second the legs go up again after takeoff, on which the bird has pushed off. No source gives a rate: slower than it climbs, so the body doesn't sink back. */
export const LEGS_UP = 4;
/** Share of the legs' length they give at touchdown, over GIVE_SECONDS, before they straighten. Not to be seen in the clips (a flycatcher's doesn't show, a heron's was hidden): a little. */
export const GIVE = 0.15;
export const GIVE_SECONDS = 0.1;

/** Pose.feet of a bird flying with a fish in its feet: the legs partly let down, the fish clear of the belly. */
export const HELD_FEET = 0.45;

/** What the renderer reads each frame. Behaviors animate a bird by writing here. */
export interface Pose {
  facing: 1 | -1;
  /** Whole-bird rotation about the feet: clinging to bark, hanging under a twig. */
  rotation: number;
  /** Rocked this far about the feet by a shake or a tremor, on top of `rotation`, so one cut short leaves the bird upright. */
  shake: number;
  /** Roll about the direction of travel. */
  roll: number;
  /** Turned toward us or away on the spot, in radians from the side `facing` gives: 0 side-on, about 1.57 end-on, drawn as much shorter as endOn says (a phalarope spinning). */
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
  /**
   * How far the legs hold the body up off the soles: 0 up out of the way in flight .. 1 their full length, standing.
   * `pos` is at the soles, so letting the legs down in the air raises the body over it. Set after every step
   * (FlyingBird.swingLegs), not by the scripts.
   */
  stand: number;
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
  /** Land with the legs up: onto bark, which it clings to. */
  legsUp?: boolean;
  /** Fly on past the edge of the scene, out of sight. */
  exit?: boolean;
}

export type PerchPick = 'near' | 'far' | 'any';

/** Places to land on top of a limb or twig (Habitat.limbs), halfway along it and out. */
export const alongLimb = ([x1, y1, x2, y2, w]: [number, number, number, number, number]): Vec[] =>
  [0.5, 0.75, 1].map((k) => ({ x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k + w / 2 }));
