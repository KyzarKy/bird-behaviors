import type { Bird, Pose } from './Bird';
import type { Flock } from './Flock';
import { flockSpots } from './World';

/**
 * A trace of how a bird moved through a behavior, read by the contact-sheet tool (`scripts/sheets.mjs`) and by the
 * claim checks in `src/birds/claims.test.ts`. Angles are radians; pitch 0 is level, negative is nose-down. Lengths
 * are stage units; divide by `size` (the drawn body length) for body lengths.
 */
export type TraceState = 'air' | 'under' | 'afloat' | 'wading' | 'ground' | 'perch';

export interface TraceRow {
  t: number; x: number; y: number;
  /** How much nearer the viewer it is drawn (Bird.depth). */
  depth: number;
  /** Height above the ground, or above the water surface where there is water (negative is under it). */
  alt: number;
  /** Along the path, vertical too, in units per second. */
  speed: number;
  state: TraceState;
  pitch: number; rotation: number;
  /** Rocked about the feet by a shake or a tremor (Pose.shake), on top of `rotation`. */
  shake: number;
  roll: number;
  /** Turned toward us or away on the spot (Pose.yaw): 0 side-on, 1.57 end-on. */
  yaw: number; near: number; neck: number; neckExt: number; neckCurve: number; head: number; headThrust: number;
  /** The head rolled over to turn the near eye down (positive) or the far eye down (negative): Pose.headTilt. */
  headTilt: number;
  /** The head turned about the neck (Pose.headTurn), and how far a catch held head first has gone down (Pose.swallow). */
  headTurn: number; swallow: number;
  /** How far what the bill holds is turned over in it (Pose.carryTurn). */
  carryTurn: number;
  /** How far in from its end the bill grips what it holds (Pose.carryGrip), and the wings' bend at the wrist (Pose.wingBend). */
  carryGrip: number; wingBend: number;
  crouch: number; wings: 'folded' | 'open'; flap: number; facing: number; stride: number;
  /** Running on the water's surface, feet slapping (Pose.patter, 0..1). */
  patter: number;
  /** How far below the rim of an opening it has gone into (Bird.rim), 0 outside or above it. */
  inside: number;
  /** The foot raked furthest back or reached furthest forward (kickNear, kickFar: -1..1): a scratch. */
  kick: number;
  crest: number; tailAngle: number; tailFan: number; tailSway: number; beakOpen: number; carry: Pose['carry'];
  /** What it carries is held down between its feet (Pose.underfoot). */
  underfoot: boolean;
  bill: [number, number];
  /** Tongue out past the bill tip, in stage units (straight-line, so a side swing reads a little shorter), and its swing. */
  tongue: number; tongueSide: number;
  /** The lower jaw pushed sideways (Pose.jaw, 0..1). */
  jaw: number;
  /** Wings swept back toward the tail (0..1) and the pouch swollen with water (0..1). */
  sweep: number; throat: number;
  /** Gone out of sight under water (Pose.murk). */
  murk: number;
  /** The legs in flight (Pose.feet: 0 tucked, 1 dangling, 2 thrust forward) and where the talons are. */
  feet: number; foot: [number, number];
  /** How far the legs hold the body up off `y` (Pose.stand): 0 up in flight .. 1 standing. */
  stand: number;
  /** How far from the hip the foot of a trailing leg is drawn as it is let down or drawn up (Bird.trailingLeg), and that foot's height; null with none. */
  leg: [number, number] | null;
  /** The near wing lowered and the far wing raised by this much flap (Pose.wingTilt): a teeter, or wings held out to either side. */
  wingTilt: number;
  /** Where the tip of the open near wing is drawn (Bird.wingTip), null folded. */
  wingTip: [number, number] | null;
  /** How much of the shoulder patch shows (Pose.epaulet: 0 the edge only, 1 raised in full) and how fluffed out the bird is (Pose.puff; below 0, drawn in thin). */
  epaulet: number; puff: number;
  /** The near wing drawn across the front (Pose.wingAcross, 0..1). */
  wingAcross: number;
  /** The wings lying out on the ground (Pose.drape). */
  drape: number;
  /** The words in the bubble over it (Pose.speech): a call, or a sound its wings make. */
  speech: string | null;
  /** How far the eye is shut (Pose.eyeShut, 0..1). */
  eyeShut: number;
  /** How far in among a shrub's leaves it is hidden (Pose.cover, 0..1). */
  cover: number;
  /** One leg drawn up, standing on the other (Pose.legUp, 0..1). */
  legUp: number;
  /** Behind the conifer, its crown drawn over the bird (Bird.behind). */
  behind: boolean;
  /** x of each egg of a nest on the ground (see World.layEggs). */
  eggs: number[];
  /** Which side a banking bird shows (Pose.bank): 1 its underside, -1 its back. */
  bank: number;
  /** Where the front of the wave on the beach is (World.wash), or null with no waves running. */
  wash: number | null;
  /** Top of the spray from any splash in the scene, above the water surface; 0 with none in the air. */
  splash: number;
  /** The body drawn up short (Pose.hunch). */
  hunch: number;
  /** How far a swimmer rides above its usual waterline (Pose.heave), and how far a wave is lifting the water there (World.swell). */
  heave: number;
  swell: number;
  /** The top of the head and the underside of the body, where they are drawn. */
  crown: number; keel: number;
  /** Heights over the water of the two feet of a bird tipped tail-up (Bird.tippedFeet), else null. */
  kicks: number[] | null;
  /** Where the animal this bird is after is drawn (`World.prey`, `World.chased`), null with none. */
  prey: [number, number] | null;
  /** How many times its usual size that animal is drawn (`Prey.scale`), 0 with none. */
  preyScale: number;
  /** Small fish in the air over the water, flicking up out of a school at the surface. */
  leaping: number;
  /** x, y of each fish of a school milling under the surface (Bird.schoolOfFish), once it is in full view. */
  school: [number, number][];
  /** Each catch this bird has fixed in place (on a thorn, in a fork): x, y and the bird length it is drawn to scale with, so it shrinks as pieces are torn off. */
  stuck: [number, number, number][];
  /** Holes cut in the bark (`World.holes`): centre x, y and size w, h of each. */
  holes: [number, number, number, number][];
  /** x of each loose fiber lying on the ground. */
  fibers: number[];
  /** Hanging nests (`World.nests`): x, y, how far built, swing, turns of fiber round the twig and x of the first, and the fiber being woven (where it leaves the nest, then its end), then the weaver's bill x, y, what it carries and whether it is in female plumage. */
  nests: { x: number; y: number; w: number; h: number; grown: number; swing: number; loops: number; tip: number; strand: [number, number, number, number] | null; left: number; bill: [number, number]; carry: string | null; female: boolean }[];
  /** Hollows dug in the ground (`World.scrapes`): x, width and how deep, 0..1, of each. */
  scrapes: [number, number, number][];
  /** Specks of dust in the air, and the height of the highest. */
  dust: [number, number];
  /** x of each leaf in the air. */
  leaves: number[];
  /** Specks of mud stirred up in the water. */
  mud: number;
  /** Chips lying on the ground (thrown with `stay`, they don't fade) and the size they are drawn. */
  chipsDown: number; chipR: number;
  /** Chips and husks in the air, falling. */
  chipsFalling: number;
  /** Food pieces taken and not yet back (`World.eat`), each x, y: a mussel opened and left lying as an empty shell. */
  gone: [number, number][];
  /** Where the birds of a gathered flock are (flockSpots), empty with none. */
  flock: [number, number][];
  /** How big what it carries is drawn (Pose.carrySize). */
  carrySize: number;
  /** Where the other birds in the behavior's story are (`Bird.party`): an intruder chased off, a robber's victim. Each is x, y, its cruising speed (`Bird.cruise`), its neck angle (Pose.neck: a fleeing coot's head up), Pose.patter, Pose.head, Pose.crest, Pose.facing and what it carries. */
  others: [number, number, number, number, number, number, number, number, string | null][];
}

export interface TraceEvent extends Pick<TraceRow, 't' | 'x' | 'pitch' | 'rotation' | 'neck' | 'head' | 'crouch' | 'wings' | 'flap' | 'facing'> {
  from: TraceState;
  to: TraceState;
  /** The highest `alt` reached in the state it left: the height a dive fell from. */
  peakAlt: number;
}

/** One `peck()` call: when, how many jabs, how deep (1 is a full jab), and where. */
export interface TracePeck { t: number; n: number; depth: number; x: number }

/** One catch or bite (`take()`): when, where, and how far the bill tip was from it. */
export interface TraceTake { t: number; x: number; y: number; gap: number }

export interface BirdTrace { rows: TraceRow[]; events: TraceEvent[]; pecks: TracePeck[]; takes: TraceTake[] }

const r2 = (v: number) => Math.round(v * 100) / 100;

function swung(bird: Bird): [number, number] | null {
  if (!bird.airborne || !bird.look.legsTrail || !bird.pose.stand) return null;
  const { hip, foot } = bird.trailingLeg();
  return [r2(Math.hypot(foot.x - hip.x, foot.y - hip.y)), r2(bird.pos.y + foot.y)];
}

function chips(bird: Bird) {
  const down = bird.world.particles.filter((q) => q.kind === 'chip' && q.gravity === 0 && q.y <= q.floor + 0.01);
  return { chipsFalling: bird.world.particles.filter((q) => q.kind === 'chip' && q.gravity > 0).length, chipsDown: down.length, chipR: r2(Math.max(0, ...down.map((q) => q.r ?? 0.18))) };
}

/**
 * Where the bird is, by its position as well as its flags: a plunge-diver stays `airborne` through the splash, and a
 * wader standing knee-deep is `wading`, not under.
 */
export function traceState(bird: Bird): TraceState {
  const water = bird.world.habitat.water;
  const wet = !!water && bird.pos.x > water.from && bird.pos.y < 0.2;
  // A swimmer sitting on the water rests on it (onGround), but it floats; it doesn't wade.
  if (bird.afloat) return 'afloat';
  if (bird.onGround) return wet ? 'wading' : 'ground';
  if (wet && !bird.airborne && !bird.floats && bird.pos.y < 0) return 'wading';
  if (wet) return bird.pos.y < -0.05 ? 'under' : 'afloat';
  // Off the ground and not flying: perched, or in the air for a hop (read `alt` to tell them apart).
  return bird.airborne ? 'air' : 'perch';
}

/** Records one bird. Call `record(t)` every 1/30 s; `pecks` fill in as the bird calls `peck()`. */
export class Tracer implements BirdTrace {
  rows: TraceRow[] = [];
  events: TraceEvent[] = [];
  pecks: TracePeck[] = [];
  takes: TraceTake[] = [];
  private state: TraceState;
  private peakAlt = -Infinity;
  private last: { x: number; y: number };
  private t = 0;

  constructor(private bird: Bird) {
    const self = this;
    this.state = traceState(bird);
    this.last = { x: bird.pos.x, y: bird.pos.y };
    // `peck` is protected; the trace wraps it from outside, the way a spy would.
    const b = bird as unknown as { peck: (times?: number, depth?: number, eat?: boolean, jab?: boolean, rest?: object) => Generator };
    const peck = b.peck.bind(bird);
    b.peck = function* (times = 1, depth = 1, eat = true, jab = false, rest) {
      self.pecks.push({ t: r2(self.t), n: times, depth, x: r2(bird.pos.x) });
      return yield* peck(times, depth, eat, jab, rest);
    };
    const e = bird as unknown as { take: (hold?: number, at?: { x: number; y: number }, size?: number) => void };
    const take = e.take.bind(bird);
    e.take = (hold, at, size) => {
      const bill = bird.billTip();
      const { x, y } = at ?? bill;
      self.takes.push({ t: r2(self.t), x: r2(x), y: r2(y), gap: r2(Math.hypot(x - bill.x, y - bill.y)) });
      take(hold, at, size);
    };
  }

  record(t: number) {
    const { bird } = this;
    this.t = t;
    const p = bird.pose, x = bird.pos.x, s = traceState(bird);
    const water = bird.world.habitat.water;
    const alt = water && x > water.from ? bird.pos.y : bird.pos.y - bird.world.floorY(x);
    const pose = { pitch: r2(p.pitch), rotation: r2(p.rotation), neck: r2(p.neck), head: r2(p.head), crouch: r2(p.crouch), wings: p.wings, flap: r2(p.flap), facing: p.facing };
    if (s !== this.state) {
      this.events.push({ t: r2(t), from: this.state, to: s, ...pose, peakAlt: r2(this.peakAlt), x: r2(x) });
      this.state = s;
      this.peakAlt = -Infinity;
    }
    this.peakAlt = Math.max(this.peakAlt, alt);
    const bill = bird.billTip(), foot = bird.footTip();
    const w = bird.world;
    const at = w.chased.find((q) => q.by === bird) ?? (w.prey?.by === bird ? w.prey : null);
    const dt = this.rows.length ? t - this.rows[this.rows.length - 1].t : 0;
    const speed = dt > 0 ? Math.hypot(x - this.last.x, bird.pos.y - this.last.y) / dt : 0;
    this.rows.push({
      t: r2(t), x: r2(x), y: r2(bird.pos.y), depth: r2(bird.depth), alt: r2(alt), speed: r2(speed), state: s, ...pose,
      shake: Math.round(p.shake * 1000) / 1000, roll: r2(p.roll), yaw: r2(p.yaw), near: r2(p.near), neckExt: r2(p.neckExt), neckCurve: r2(p.neckCurve), headThrust: r2(p.headThrust), headTilt: r2(p.headTilt), headTurn: r2(p.headTurn), swallow: r2(p.swallow), carryTurn: r2(p.carryTurn), carryGrip: r2(p.carryGrip), wingBend: r2(p.wingBend), stride: r2(p.stride), patter: r2(p.patter),
      inside: r2(bird.rim ? Math.max(0, bird.rim.y - bird.pos.y) : 0),
      kick: r2(Math.abs(p.kickNear) > Math.abs(p.kickFar) ? p.kickNear : p.kickFar),
      crest: r2(p.crest), tailAngle: r2(p.tailAngle), tailFan: r2(p.tailFan), tailSway: r2(p.tailSway), beakOpen: r2(p.beakOpen),
      carry: p.carry ?? null, underfoot: p.underfoot, bill: [r2(bill.x), r2(bill.y)],
      tongue: r2(p.tongue * (bird.look.tongueReach ?? 0) * (bird.size / bird.look.length)), tongueSide: r2(p.tongueSide), jaw: r2(p.jaw),
      sweep: r2(p.sweep), feet: r2(p.feet), stand: r2(p.stand), leg: swung(bird), foot: [r2(foot.x), r2(foot.y)], throat: r2(p.throat), murk: r2(p.murk), wingTilt: r2(p.wingTilt), wingTip: p.wings === 'open' ? [r2(bird.wingTip().x), r2(bird.wingTip().y)] : null, epaulet: r2(p.epaulet), puff: r2(p.puff), wingAcross: r2(p.wingAcross), drape: r2(p.drape), speech: p.speech, eyeShut: r2(p.eyeShut), cover: r2(p.cover), legUp: r2(p.legUp), behind: bird.behind, hunch: r2(p.hunch), heave: r2(p.heave), swell: r2(bird.world.swell(x)), crown: r2(bird.headPoint().y + bird.headPoint().r), keel: r2(bird.pos.y + bird.frame.cy - bird.frame.b), kicks: bird.tippedFeet?.map((f) => r2(f.y)) ?? null, eggs: bird.world.particles.filter((q) => q.kind === 'egg').map((q) => r2(q.x)), bank: r2(p.bank), wash: bird.world.surf > 0 ? r2(bird.world.wash) : null,
      splash: r2(Math.max(0, ...bird.world.particles.filter((q) => q.kind === 'splash').map((q) => q.y))),
      prey: at ? [r2(at.x), r2(at.y)] : null, preyScale: at ? r2(at.scale ?? 1) : 0,
      leaping: bird.world.particles.filter((q) => q.kind === 'fish' && q.floor !== -Infinity).length,
      school: bird.world.particles.filter((q) => q.kind === 'fish' && q.floor === -Infinity && (q.r ?? 0) > 4).map((q) => [r2(q.x), r2(q.y)]),
      stuck: bird.world.particles.filter((q) => q.by === bird && (q.kind === 'grasshopper' || q.kind === 'prey') && q.life === Infinity).map((q) => [r2(q.x), r2(q.y), r2(q.r ?? 0)]),
      holes: bird.world.holes.map((h) => [r2(h.x), r2(h.y), r2(h.w), r2(h.h)]),
      fibers: bird.world.particles.filter((q) => q.kind === 'fiber').map((q) => r2(q.x)),
      nests: bird.world.nests.map((n) => ({ x: r2(n.x), y: r2(n.y), w: r2(n.w), h: r2(n.h), grown: r2(n.grown), swing: r2(n.swing), loops: r2(n.loops), tip: r2(n.tip.x), strand: n.strand && ([n.strand.from.x, n.strand.from.y, n.strand.to.x, n.strand.to.y].map(r2) as [number, number, number, number]), left: r2(n.strand?.left ?? 0), bill: ((b) => [r2(b.x), r2(b.y)] as [number, number])(n.weaver.billTip()), carry: n.weaver.pose.carry ?? null, female: n.weaver.variant === 'female' })),
      scrapes: bird.world.scrapes.map((s) => [r2(s.x), r2(s.w), r2(s.deep)]),
      dust: ((d) => [d.length, r2(Math.max(0, ...d.map((q) => q.y)))])(bird.world.particles.filter((q) => q.kind === 'dust' && q.y > 0)),
      leaves: bird.world.particles.filter((q) => q.kind === 'leaf').map((q) => r2(q.x)),
      mud: bird.world.particles.filter((q) => q.kind === 'dust' && q.y <= 0).length,
      ...chips(bird),
      gone: bird.world.food.flatMap((f) => f.units.filter((u) => u.gone).map((u): [number, number] => [r2(u.x), r2(u.y)])),
      flock: bird.world.food.filter((f) => f.side && f.away < 1).flatMap((f) => flockSpots(f).map((q): [number, number] => [r2(q.x), r2(q.y)])), carrySize: r2(p.carrySize),
      others: bird.party.map((o) => [r2(o.pos.x), r2(o.pos.y), r2(o.cruise), r2(o.pose.neck), r2(o.pose.patter), r2(o.pose.head), r2(o.pose.crest), o.pose.facing, o.pose.carry]),
    });
    this.last = { x, y: bird.pos.y };
  }

  toJSON(): BirdTrace {
    return { rows: this.rows, events: this.events, pecks: this.pecks, takes: this.takes };
  }
}

/**
 * Runs a behavior to its end (or 90 s) and traces every bird in it: the one bird, or every bird of a flock.
 * `onStep(t, frame)` runs once after the behavior starts (frame 0) and after every 1/60 s step.
 */
export function runTraced(lead: Bird, key: string, opts: { flock?: Flock | null; onStep?: (t: number, frame: number) => void } = {}) {
  const { flock = null, onStep } = opts;
  const birds = flock ? flock.birds : [lead];
  const tracers = birds.map((b) => new Tracer(b));
  if (flock) flock.perform(key);
  else lead.perform(key);
  for (const tr of tracers) tr.record(0);
  onStep?.(0, 0);
  let t = 0, frame = 0;
  while (birds.some((b) => b.current !== null) && frame < 60 * 90) {
    if (flock) flock.update(1 / 60);
    else {
      lead.world.step(1 / 60);
      lead.update(1 / 60);
    }
    t += 1 / 60;
    if (++frame % 2 === 0) for (const tr of tracers) tr.record(t);
    onStep?.(t, frame);
  }
  return { seconds: t, traces: tracers.map((tr) => tr.toJSON()) };
}
