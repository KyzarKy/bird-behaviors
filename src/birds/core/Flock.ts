import { clamp, MIN_GAP, rand, SHARE_GAP } from './bird/measures';
import type { Bird } from './Bird';
import { FOODS, foodsIn, needsAll, type FoodSpec } from './food';
import { behaviorsOf, variantsOf, type SpeciesClass } from './reflect';
import type { PerchKind, Variant, Vec } from './traits';
import { STAGE } from './World';

/** The most birds a flock draws, however big it is in life: enough to read as a flock, few enough to stay legible on a phone. */
export const FLOCK_CAP = 30;

/**
 * How many times more birds a flock draws than fit side by side at the species' spacing in one frame. They crowd
 * in closer and overlap, as a real flock does seen from the side, but never more than the species' real flock size.
 */
export const CROWD = 3;

/** Juveniles drawn this much smaller than adults in a flock, so they stand out at flock zoom (real ones are nearly full grown). */
export const JUVENILE_SCALE = 0.82;

/** The camera's zoom on a flock. It holds this zoom and only pans, so the whole flock has to fit in one frame of this size. */
export const FLOCK_ZOOM = 2;
/** A place a flock may move to (see Flock.stops), over food or a named place: the middle of its site, the x range it covers, whether a room needs all of it (see needsAll), and whether the flock comes down beside it, its room over both. */
export type Stop = Vec & { span: [number, number]; whole: boolean; beside?: boolean };
/** How far past the land or water a flock is on a stop may be (see stops): food in the shallows, for a bird on the shore. */
const STOP_SLACK = 5;
export const FRAME = { width: STAGE.width / FLOCK_ZOOM, height: (STAGE.top - STAGE.bottom) / FLOCK_ZOOM };

/** A box that bird positions (the feet) keep inside. */
export interface Box {
  x: [number, number];
  y: [number, number];
}
const inside = (q: Vec, box: Box) => q.x >= box.x[0] && q.x <= box.x[1] && q.y >= box.y[0] && q.y <= box.y[1];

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
  /**
   * Where the birds keep to, so the flock stays in one frame (see FRAME): around where the flock is while each goes
   * about its own business, or where it is going while it moves off together.
   */
  area: Box | null = null;
  /** The room the flock moves to if the behavior under way takes it somewhere (see destination). */
  private moveArea: Box | null = null;
  /** The stop (see stops) the flock is heading for if it moves off, and the one it moved to last, if any. */
  private nextStop: Vec | null = null;
  private stop: Vec | null = null;
  /** While the flock is off past the edge of the scene (see Bird.flyTogether), no room holds the birds. */
  away = false;
  /** The behavior just over took the flock out of the scene for good (see BehaviorSpec.leaves). */
  private passedOn = false;
  private ownTurns = 0;
  /** Each bird's seat in the rows the flock is perched in (see seat), or null until the behavior under way asks. */
  private seats: Map<Bird, Vec> | null = null;
  /** The perch kinds `seats` were worked out for: a behavior that moves the flock on to other perches (a roost) seats it again. */
  private seatKinds = '';
  private plan = new Map<Bird, { delay: number; to: Vec | null; rank: number; side: -1 | 0 | 1 }>();
  /** Which way the flock is heading when it moves, and the middle of where it starts and where it is going. */
  heading: 1 | -1 = 1;
  course = { from: 50, to: 50 };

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

  /** Room around a bird's feet that has to be in the frame for all of it to show. */
  static pad(size: number) {
    return { x: size * 0.7, below: size * 0.3, above: size * 1.0 };
  }

  /** Room left in the frame around the flock's room (see area) for a bird swinging wide as it turns in the air. */
  static turn(size: number): number {
    return size * 0.4;
  }

  /**
   * How many this species is drawn with when the Flock setting is on; 1 for a bird usually seen alone. A flock
   * bigger than a frame holds side by side at the species' spacing is drawn `CROWD` times as many as fit.
   */
  static sizeOf(bird: Bird): number {
    const fit = 1 + Math.floor(Flock.span(bird.size) / (bird.ecology.flockSpacing * bird.size));
    return Math.min(FLOCK_CAP, CROWD * fit, Math.max(1, Math.round(bird.ecology.flockSize)));
  }

  /** Half the width of a flock's room (see anchor) for birds this size: half a frame, less the room the birds take. */
  static half(size: number): number {
    return FRAME.width / 2 - Flock.pad(size).x - Flock.turn(size);
  }

  /** How wide a row of birds this size can be and still be all in one frame, turning included. */
  static span(size: number): number {
    return FRAME.width - 2 * (Flock.pad(size).x + Flock.turn(size));
  }

  /**
   * Neighbor to neighbor: the species' spacing, squeezed so the whole flock fits in one frame side by side, and on
   * the land or water it is on.
   */
  get gap(): number {
    return this.gapFor(this.birds.length);
  }

  private gapFor(birds: number): number {
    const { land } = this.lead.world.habitat;
    const wet = this.lead.world.swimRange();
    const n = Math.max(1, birds);
    const room = this.lead.afloat && wet ? wet[1] - wet[0] : land[1] - land[0];
    return Math.min(this.lead.ecology.flockSpacing * this.lead.size, Flock.span(this.lead.size) / Math.max(1, n - 1), room / n);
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

  /**
   * Fill out to the species' flock size around the bird on stage. Where the species has a female plumage the
   * sexes are mixed, and `flockJuveniles` of the flock are in juvenile plumage where it has one.
   */
  grow() {
    const lead = this.lead;
    const Kind = lead.constructor as SpeciesClass;
    const variants = lead.ecology.sexesApart ? [lead.variant] : variantsOf(Kind);
    const other: Variant = lead.ecology.sexesApart ? lead.variant : lead.variant === 'female' ? 'adult' : 'female';
    const young = variants.includes('juvenile') ? (lead.ecology.flockJuveniles ?? 0) : 0;
    const every = young > 0 ? Math.max(2, Math.round(1 / young)) : Infinity;
    // One bird in each plumage the species has comes first, as far as the flock's size allows.
    const first = variants.filter((v) => v !== lead.variant);
    lead.flock = this;
    this.area = this.anchor(lead.pos, Flock.sizeOf(lead));
    // The gap of the whole flock: worked out from the birds so far, it shrank with each one and put the last on one spot.
    const gap = this.gapFor(Flock.sizeOf(lead));
    for (let k = 1; k < Flock.sizeOf(lead); k++) {
      const v: Variant = first[k - 1] ?? (k % every === 0 ? 'juvenile' : variants.includes('female') && k % 2 ? other : lead.variant === 'juvenile' ? 'adult' : lead.variant);
      const b = new Kind(lead.world, false, v);
      b.flock = this;
      this.birds.push(b);
      b.joinNear(lead, k, gap);
    }
    for (const b of this.birds) {
      b.scale(Flock.scaleOf(b));
      b.takeRow();
    }
    this.turn = null;
  }

  /**
   * A frame's worth of room around `c` (by default where the flock is now), less the room the birds themselves
   * take: as wide as the frame, and one band of height, the ground and low perches or up in the trees, whichever
   * most of the flock is in. Up in the trees only where there is a perch there for each of the `n` birds (or
   * the birds never perch). For birds that don't swim its middle is no farther out than the edge of the land, unless
   * it is over their `food`: a room around a piling out in the bay has no ground in it, and birds walked into the water.
   */
  private anchor(c?: Vec, n = this.birds.length, food = false): Box {
    const size = Math.max(...this.birds.map((b) => b.size));
    const pad = Flock.pad(size);
    const half = Flock.half(size);
    const tall = FRAME.height - pad.below - pad.above - Flock.turn(size);
    const high = this.birds.filter((b) => b.pos.y > tall / 2);
    // Most of the flock up high: the band is on the middle bird by height, which is one of them. The mean of the
    // high birds alone would sit above the middle of a flock that is always in the air, and the band crept up off it.
    const ys = this.birds.map((b) => b.pos.y).sort((p, q) => p - q);
    const at = c ?? { x: this.center().x, y: !this.comesDown && high.length * 2 > this.birds.length ? ys[Math.floor(ys.length / 2)] : -Infinity };
    const { land, water } = this.lead.world.habitat;
    const out = water && !this.lead.ecology.swims && !food ? land[1] : Infinity;
    const x = clamp(Math.min(at.x, out), half + 1, STAGE.width - half - 1);
    // No lower than the ground or the bottom of the water, so a frame on dry land is not half soil.
    const world = this.lead.world;
    const floor = Math.min(world.floorY(x - half), world.floorY(x + half));
    const band = (y: number): Box => {
      const y0 = clamp(y - tall / 2, Math.max(STAGE.bottom + pad.below, floor), STAGE.top - pad.above - tall);
      return { x: [x - half, x + half], y: [y0, y0 + tall] };
    };
    const up = band(at.y);
    return !this.lead.ecology.perches.length || this.perchesIn(up) >= n ? up : band(-Infinity);
  }

  /** Whether these are birds that swim and never perch (geese, ducks): caught in the air, a flock's room is still down below. */
  private get comesDown(): boolean {
    const { swims, perches } = this.lead.ecology;
    return !!swims && !perches.length;
  }

  /** How many perches the species uses are in `box`; for a flock that rests in rows, how many seats along them. */
  private perchesIn(box: Box): number {
    const lead = this.lead;
    const perches = lead.world.habitat.perches.filter((q) => lead.ecology.perches.includes(q.kind) && q.y <= lead.flight.ceiling);
    const seats: Vec[] = lead.ecology.inRows ? perches.flatMap((q) => lead.world.seatsOn(q, lead.size * SHARE_GAP)) : perches;
    // Both posts of a fence give the rail's seats.
    return new Set(seats.filter((q) => inside(q, box)).map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`)).size;
  }

  /**
   * Back to one bird: the one nearest the middle of the flock stays where it is; the rest leave, taking back whatever
   * they had going. With a behavior to do next, the nearest that can do it (only a male, say).
   */
  solo(key?: string): Bird {
    const c = this.center();
    const d = (b: Bird) => Math.hypot(b.pos.x - c.x, b.pos.y - c.y);
    const able = key ? this.birds.filter((b) => !b.missing(key)) : [];
    const keep = (able.length ? able : this.birds).reduce((a, b) => (d(b) < d(a) ? b : a));
    for (const b of this.birds) {
      b.flock = null;
      if (b === keep) continue;
      // With them go the birds in their stories, such as the pelican a gull robs.
      b.dismiss();
      b.world.feeders.delete(b);
      b.world.restore(b);
    }
    this.birds = [keep];
    this.plan.clear();
    this.turn = null;
    this.area = this.moveArea = this.seats = this.stop = this.nextStop = null;
    this.away = this.passedOn = false;
    // One bird is drawn at the species' size, whatever its plumage, so plumages compare side by side.
    keep.scale(1);
    keep.takeRow();
    return keep;
  }

  /** The flock that passed on is gone: the birds that come in next do so low, on the same heading, from beyond the other edge. */
  private comeIn() {
    if (!this.passedOn) return;
    const right = this.center().x < STAGE.width / 2;
    // Close behind each other, the first just out of sight.
    [...this.birds].sort((a, b) => a.pos.x - b.pos.x).forEach((b, i) => {
      const out = b.size * 0.8 + (right ? i : this.birds.length - 1 - i) * b.size * MIN_GAP;
      b.pos = { x: right ? STAGE.width + out : -out, y: b.size * 0.6 };
    });
    this.away = this.passedOn = false;
  }

  /** Every bird does `key`, a flock behavior. */
  perform(key: string) {
    this.comeIn();
    this.seats = null;
    this.planMove();
    // A flock that feeds together does it at the food, or at its place: with too little of it in the room, the room moves over it.
    const site = this.lead.siteOutOfBox(key);
    if (site) this.area = this.anchor({ x: (site.x[0] + site.x[1]) / 2, y: site.y }, undefined, true);
    // One that takes place on the water does it there: a room mostly ashore (a flock grazing) moves out over it.
    const wet = this.lead.world.swimRange();
    const spec = behaviorsOf(this.lead.constructor as SpeciesClass).find((b) => b.key === key)?.spec;
    const a = this.area;
    if (spec?.needs === 'water' && wet && a && a.x[1] - Math.max(a.x[0], wet[0]) < (a.x[1] - a.x[0]) / 2)
      this.area = this.anchor({ x: wet[0] + FRAME.width / 2, y: 0 }, undefined, true);
    this.away = !!behaviorsOf(this.lead.constructor as SpeciesClass).find((b) => b.key === key)?.spec.leaves;
    for (const b of this.birds) b.perform(key);
    this.turn = { together: key };
  }

  /**
   * Moves the flock's room (see area) to `x`, for a flock behavior that goes to a place of its own, such as a school of
   * fish. With `y`, the room is the band of sky around that height, perches or not: a flock that stays in the air.
   */
  moveTo(x: number, y = -Infinity) {
    this.area = this.anchor({ x, y }, y === -Infinity ? undefined : 0, true);
  }

  /**
   * `bird`'s seat with the whole flock perched in rows, about `perRow` to a perch of `kinds` and `gap` apart, or null
   * if there is none left for it. With `away`, in another part of the scene, where the flock's room moves. With `deep`, in
   * among a shrub's leaves before on top of them; with a bird's length, only there, its head in them too. Worked out once for everyone, so no two birds get one seat, and
   * again when the behavior asks for other kinds of perch.
   */
  seat(bird: Bird, kinds: PerchKind[], perRow: number, gap: number, away = false, deep: boolean | number = false): Vec | null {
    const key = `${kinds.join()}${away ? ' away' : ''}${deep ? ' deep' : ''}`;
    if (!this.seats || key !== this.seatKinds) [this.seats, this.seatKinds] = [this.seatAll(kinds, perRow, gap, away, deep), key];
    return this.seats.get(bird) ?? null;
  }

  /**
   * Seats are only where there is something to sit on (see World.seatsOn), on the perches nearest the flock first.
   * Short of room, longer rows; then the part of the scene with seats for everyone, where the flock's room moves;
   * then closer together, down to `MIN_GAP`. Any birds still left over get no seat, and the nearest ones sit.
   */
  private seatAll(kinds: PerchKind[], perRow: number, gap: number, away: boolean, deep: boolean | number): Map<Bird, Vec> {
    const { world, flight } = this.lead;
    const c = this.center();
    const d = (q: Vec) => Math.hypot(q.x - c.x, q.y - c.y);
    const spots = world.habitat.perches.filter((q) => kinds.includes(q.kind) && q.y <= flight.ceiling).sort((p, q) => d(p) - d(q));
    // Over each perch, and between each two.
    const over = spots.flatMap((p, i) => spots.slice(i).map((q) => this.anchor({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, 0)));
    const rooms = away ? over.filter((r) => Math.abs((r.x[0] + r.x[1]) / 2 - c.x) > 20) : [this.area ?? this.anchor(), ...over];
    const fill = (room: Box, apart: number) => {
      const side = Math.sign((room.x[0] + room.x[1]) / 2 - c.x);
      const all: Vec[] = [];
      const [rows, longer]: [Vec[], Vec[]] = [[], []];
      for (const q of spots) {
        let inRow = 0;
        for (const s of world.seatsOn(q, apart, true, deep)) {
          // A roost (`roost`) keeps every bird whole in the scene, none cut off by its edge.
          if (kinds.includes('roost') && Math.min(s.x, STAGE.width - s.x) < this.lead.size * 0.55) continue;
          if (s.x < room.x[0] || s.x > room.x[1] || s.y < room.y[0] || s.y > room.y[1]) continue;
          // Going away: not back to the tree it is in, or off to both sides.
          if (away && (s.x - c.x) * side < 12) continue;
          if (all.some((t) => Math.hypot(t.x - s.x, t.y - s.y) < apart * 0.9)) continue;
          all.push(s);
          (inRow++ < perRow ? rows : longer).push(s);
        }
      }
      return { room, seats: [...rows, ...longer] };
    };
    const n = this.birds.length;
    let best: { room: Box; seats: Vec[] } = { room: this.area ?? this.anchor(), seats: [] };
    // Down to where no two seats (at least 0.9 apart, above) are closer than MIN_GAP, that spacing tried last.
    const tight = Math.min(gap, (this.lead.size * MIN_GAP) / 0.9);
    for (let apart = gap; best.seats.length < n; apart = apart > tight ? Math.max(tight, apart * 0.85) : 0) {
      if (!apart) break;
      for (const room of rooms) {
        const f = fill(room, apart);
        if (f.seats.length > best.seats.length) best = f;
        if (best.seats.length >= n) break;
      }
    }
    if (!best.seats.length) return new Map();
    this.area = best.room;
    const seats = best.seats.slice(0, n).sort((p, q) => p.x - q.x);
    const mid = seats[seats.length >> 1];
    const sitting = [...this.birds].sort((p, q) => Math.hypot(p.pos.x - mid.x, p.pos.y - mid.y) - Math.hypot(q.pos.x - mid.x, q.pos.y - mid.y)).slice(0, seats.length);
    // All claimed now, before a bird without a seat looks for a spot of its own and takes one.
    for (const b of this.birds) b.claim = null;
    const seated = new Map<Bird, Vec>();
    // A flock that rests in rows is in them already: who sits at a seat keeps it, and only the others move.
    if (this.lead.ecology.inRows)
      for (const b of sitting) {
        const own = seats.find((q) => !b.airborne && ![...seated.values()].includes(q) && Math.hypot(q.x - b.pos.x, q.y - b.pos.y) < tight / 2);
        if (own) seated.set(b, own);
      }
    const free = seats.filter((q) => ![...seated.values()].includes(q));
    sitting.filter((b) => !seated.has(b)).sort((p, q) => p.pos.x - q.pos.x).forEach((b, i) => seated.set(b, free[i]));
    for (const [b, seat] of seated) b.claim = seat;
    return seated;
  }

  /** How long `bird` waits before it joins in what the flock is doing. */
  delay(bird: Bird): number {
    return this.plan.get(bird)?.delay ?? 0;
  }

  /**
   * `bird`'s station for the behavior under way: `rank` 0 is the bird that goes first, and the rest are ranked
   * by how far back they are, alternating `side` (1 or -1) so there are two even arms.
   */
  station(bird: Bird): { rank: number; side: -1 | 0 | 1 } {
    const p = this.plan.get(bird);
    return p ? { rank: p.rank, side: p.side } : { rank: 0, side: 0 };
  }

  /**
   * The flock sets off to where it is going: its room (see area) moves there. A flock behavior that moves the
   * flock calls this as the first bird leaves; one that stays put never does, and keeps the room it has. The two
   * ways a room moves are this and moveTo.
   */
  depart() {
    if (this.moveArea) [this.area, this.moveArea, this.stop] = [this.moveArea, null, this.nextStop];
  }

  /** Whether the move under way is to food (see stops). */
  get foodBound(): boolean {
    return !!this.nextStop;
  }

  /** Where `bird` goes when the flock moves (see depart), or null for a perch of its own. */
  destination(bird: Bird): Vec | null {
    return this.plan.get(bird)?.to ?? null;
  }

  /** Steps the world once and every bird in it, and moves the flock's auto mode along (see `turn`). */
  update(dt: number) {
    this.lead.world.step(dt);
    this.comeIn();
    for (const b of this.birds) b.update(dt);
    if (!this.on) return;
    const turn = this.turn;
    if (turn && 'own' in turn) {
      // Each bird starts its next behavior a moment after the last one ends, until it has done its share.
      for (const [b, t] of turn.own) {
        if (t.left > 0 && b.current === null && (t.wait -= dt) <= 0) {
          // One that ended up out of the flock's room (see area), above or below the others too, flies back first.
          b.perform(this.strays(b) ? 'fly' : b.choose());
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
   * After a flock behavior, always a turn on their own; after that, a flock behavior more often than not, and
   * always after two turns on their own. A turn on their own gives each bird one or two behaviors, the first
   * after up to a few seconds, all kept to the room around where the flock is (see area).
   */
  private nextTurn() {
    const options = behaviorsOf(this.lead.constructor as SpeciesClass).filter((b) => b.spec.flock && !this.lead.missing(b.key));
    if (this.turn && 'own' in this.turn && options.length && (this.ownTurns >= 2 || Math.random() < 0.6)) {
      this.ownTurns = 0;
      let roll = Math.random() * options.reduce((sum, b) => sum + (b.spec.weight ?? 1), 0);
      this.perform((options.find((b) => (roll -= b.spec.weight ?? 1) < 0) ?? options[0]).key);
      return;
    }
    this.ownTurns++;
    const last = this.current;
    this.passedOn = options.some((b) => b.key === last && b.spec.leaves === 'gone');
    // Still at the stop it moved to, the room stays over that food, even off the shore for a bird that doesn't swim.
    const c = this.center();
    // One whose moves together take it out of the scene to a roost, never to a stop, goes to one now and then for a
    // turn on its own instead: the birds out of the new room fly to it first (see strays).
    const stops = options.some((b) => b.spec.leaves) && Math.random() < 0.3 ? this.stops() : [];
    if (stops.length) this.stop = stops[Math.floor(Math.random() * stops.length)];
    const atStop = !!this.stop && (stops.length > 0 || Math.abs(c.x - this.stop.x) < FRAME.width / 2);
    // Where the next birds come in (see comeIn), when the last ones are gone.
    if (this.passedOn) this.area = this.anchor({ x: STAGE.width - c.x, y: 0 });
    else this.area = this.anchor(atStop ? { x: this.stop!.x, y: this.stop!.y } : undefined, atStop ? 0 : undefined, atStop);
    this.turn = { own: new Map(this.birds.map((b) => [b, { left: 1 + Math.floor(Math.random() * 2), wait: this.strays(b) ? 0 : rand(0, 4) }])) };
  }

  /** Whether `b` is out of the flock's room and can fly back to it. Checked whenever it starts a behavior of its own. */
  private strays(b: Bird): boolean {
    const a = this.area;
    return !!a && !inside(b.pos, a) && b.autoOptions().some((o) => o.key === 'fly');
  }

  /**
   * Where everyone goes if the flock moves off: to the far side of the land or water it is on, or, for a bird
   * that `crossesShore`, to whichever of the land and the water is farther. Destinations keep the birds' order
   * along x. Stations are separate: the bird that goes first, then the rest alternating sides behind it, so a
   * V gets two even arms. A perched flock picks perches, one bird to each, all in one frame's room (see area),
   * in a stretch of trees or shrubs away from where it is now. Half the time, if it has any, it goes to one of its
   * stops instead (see stops).
   */
  private planMove() {
    const lead = this.lead;
    const { land } = lead.world.habitat;
    const wet = lead.world.swimRange();
    const afloat = lead.afloat && !!wet;
    const perched = !afloat && !lead.landsOnGround && (lead.airborne || lead.pos.y > 0.05);
    const c = this.center().x;
    const options: [number, number][] = [afloat ? wet! : land];
    // Down in the open: on one side of the brush under the shrub or the other.
    const brush = lead.landsOnGround && lead.world.habitat.brush?.x;
    if (brush) options.splice(0, 1, [land[0], brush[0] - lead.size / 2], [brush[1] + lead.size / 2, land[1]]);
    if (wet && lead.crossesShore) options.push(afloat ? land : wet);
    const far = (r: [number, number]) => Math.max(Math.abs(r[0] - c), Math.abs(r[1] - c));
    // A perched flock finds its food up there without (see perchArea); a flock that never perches (swifts) does use them.
    // Only one it is not at already: food it can not feed on from the room it is in, across or (for birds in the air) up or down.
    const room = this.area ?? this.anchor();
    const away = (s: Stop) => s.span[1] < room.x[0] + 3 || s.span[0] > room.x[1] - 3 || s.y < room.y[0] - 3 || s.y > room.y[1] || (s.whole && (s.span[0] < room.x[0] || s.span[1] > room.x[1]));
    // Nor one below the flock, for one that comes down from its perches: it would land where it was.
    const over = (s: Stop) => lead.landsOnGround && Math.abs(s.x - c) < (this.gap * (this.birds.length - 1)) / 2;
    const stops = perched && lead.ecology.perches.length ? [] : this.stops().filter((s) => away(s) && !over(s));
    const stop = stops.length && Math.random() < 0.5 ? stops[Math.floor(Math.random() * stops.length)] : null;
    this.nextStop = stop;
    // Going to a stop, on the land or water it is in, and as far as the food reaches past it (shore food in the shallows).
    const home = stop && this.stopRanges().find((r) => stop.x >= r[0] - STOP_SLACK && stop.x <= r[1] + STOP_SLACK);
    const [lo, hi]: [number, number] = home && stop ? [Math.min(home[0], stop.span[0]), Math.min(Math.max(home[1], stop.span[1]), lead.wadeMax())] : options.reduce((a, b) => (far(b) > far(a) ? b : a));
    const n = this.birds.length;
    // One that comes down from anywhere lands no wider than it stood, unless it is a loose one, which spreads out again.
    const xs = this.birds.map((b) => b.pos.x);
    const stood = lead.landsOnGround && lead.ecology.flockSpacing < 2 ? Math.max(MIN_GAP * lead.size, (Math.max(...xs) - Math.min(...xs)) / Math.max(1, n - 1)) : Infinity;
    const gap = Math.min(this.gap, (hi - lo) / Math.max(1, n), stood);
    const half = Math.min((gap * (n - 1)) / 2, (hi - lo) / 2);
    const mid = (lo + hi) / 2;
    // The half of the range away from where the flock is now, and at least half a frame from it where there is room.
    const between = (a: number, b: number) => clamp(rand(Math.min(a, b), Math.max(a, b)), lo + half, hi - half);
    const to = stop ? clamp(stop.x, lo + half, hi - half) : c > mid ? between(lo + half, Math.min(mid, c - FRAME.width / 2)) : between(Math.max(mid, c + FRAME.width / 2), hi - half);
    if (stop?.beside) stop.x = to;
    this.heading = to >= c ? 1 : -1;
    this.course = { from: c, to };
    this.area = this.anchor();
    // The room on the food itself, wherever the birds can stand for it (no deeper than they wade).
    this.moveArea = stop ? this.anchor({ x: stop.x, y: stop.y }, 0, true) : perched ? this.perchArea(to) : this.anchor({ x: to, y: 0 });
    this.plan.clear();
    // Fisher-Yates: a sort with a random comparator is biased, and orders differently in Node and the browser, so the
    // same seed would draw different runs in the tests and on a contact sheet.
    const stations = [...this.birds];
    for (let i = stations.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [stations[i], stations[j]] = [stations[j], stations[i]];
    }
    [...this.birds]
      .sort((a, b) => a.pos.x - b.pos.x)
      .forEach((b, i) => {
        const k = stations.indexOf(b);
        this.plan.set(b, {
          delay: k * rand(0.05, 0.12),
          to: perched ? null : { x: clamp(to - half + i * gap, lo, hi), y: 0 },
          rank: Math.ceil(k / 2),
          side: k === 0 ? 0 : k % 2 ? 1 : -1,
        });
      });
  }

  /**
   * The middle of each food and place (BehaviorSpec.at) the birds' own behaviors go to (not the flock's) on the ground or the water (anywhere for
   * birds that never perch: food up in the trees a perched flock finds by itself), on the land or water it is on, or
   * the other (see stopRanges): places it may move to (see planMove), so in a flock every behavior of
   * its own comes up now and then. And the shallows it digs in (Bird.digSite). A bird's own behavior only starts with its food or place in the room (see Bird.choose).
   */
  stops(): Stop[] {
    const lead = this.lead;
    const { id } = lead.world.habitat;
    const ranges = this.stopRanges();
    const table = behaviorsOf(lead.constructor as SpeciesClass);
    const out: Stop[] = [];
    const shallows = lead.digSite;
    if (shallows) out.push({ x: (shallows.x[0] + shallows.x[1]) / 2, y: 0, span: shallows.x, whole: true, beside: true });
    for (const { key } of lead.autoOptions()) {
      const { spec } = table.find((b) => b.key === key)!;
      const sites = foodsIn(spec, id).map((kind) => ({ site: lead.world.site(kind), food: FOODS[kind] as FoodSpec | undefined }));
      if (spec.at) sites.push({ site: lead.world.place(spec.at), food: undefined });
      for (const { site, food } of sites) {
        // Food just off the shallows it digs in comes with that stop.
        if (site && shallows && site.x[0] >= shallows.x[0] && site.x[1] <= shallows.x[1] + STOP_SLACK) continue;
        const x = site && (site.x[0] + site.x[1]) / 2;
        // At ground or water level (anywhere for birds that never perch), and not out past where a bird that doesn't swim can wade.
        const level = site && (site.y <= 0.5 || !lead.ecology.perches.length) && site.x[0] <= lead.wadeMax();
        if (site && x !== null && level && ranges.some((r) => x >= r[0] - STOP_SLACK && x <= r[1] + STOP_SLACK)) out.push({ x, y: site.y, span: site.x, whole: needsAll(site, food) });
      }
    }
    return out;
  }

  /** Where a flock's stops may be: the land or water it is on, and the other for a bird that crossesShore or, off the water, swims. */
  private stopRanges(): [number, number][] {
    const lead = this.lead;
    const wet = lead.world.swimRange();
    const afloat = lead.afloat && !!wet;
    const ranges: [number, number][] = [afloat ? wet! : lead.walkRange];
    if (wet && (lead.crossesShore || (!afloat && lead.ecology.swims))) ranges.push(afloat ? lead.world.habitat.land : wet);
    return ranges;
  }

  /**
   * A frame's room around perches the lead can use, with a perch for every bird if there is such a place, away from
   * here if it can be. For a bird with no perches (swifts), a room at `x`, as high up as the flock is now.
   */
  private perchArea(x: number): Box {
    const lead = this.lead;
    const ok = lead.world.habitat.perches.filter((q) => lead.ecology.perches.includes(q.kind) && q.y <= lead.flight.ceiling);
    const c = this.center();
    const options = ok.map((q) => {
      const box = this.anchor(q);
      return { box, room: Math.min(this.perchesIn(box), this.birds.length), away: Math.abs((box.x[0] + box.x[1]) / 2 - c.x) > 15 };
    });
    if (!options.length) return this.anchor({ x, y: this.comesDown ? 0 : c.y });
    const most = Math.max(...options.map((o) => o.room));
    const best = options.filter((o) => o.room === most);
    const off = best.filter((o) => o.away);
    const pool = off.length ? off : best;
    return pool[Math.floor(Math.random() * pool.length)].box;
  }
}
