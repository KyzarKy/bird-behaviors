import { FOODS, type FoodKind, type FoodSite } from '../food';
import type { Formation, PerchKind, Script, Variant, Vec } from '../traits';
import { Flock, FRAME } from '../Flock';
import { STAGE, type World } from '../World';
import type { Bird } from '../Bird';
import { SPEED, TAU, MIN_GAP, offStage, clamp, rand, ease, edgeOn, flockPlaces, alongLimb, type NumericPose } from './measures';
import { HuntingBird } from './hunting';

/** Pose.cover of a bird looking out of a shrub. */
const PEEKING = 0.7;

/** With others: how a flock flies, feeds, calls and rests together, and the birds that come in for another's behavior and leave again. */
export abstract class FlockingBird extends HuntingBird {
  // From the layers above.
  abstract update(dt: number): void;
  abstract perform(key: string): void;
  abstract forage(): Script;
  abstract fly(): Script;

  /** Its place in a flock rolling in rows, counted from the back (see rollInRows). */
  private place = 0;

  /** How many times it has waited for its flock in the running behavior (see regroup). */
  protected met = 0;

  /**
   * Seconds this bird waits before it joins in what the flock is doing (see Flock.delay); none alone, and none for a
   * bird already in the air, which would hang there motionless.
   */
  protected get stagger(): number {
    return this.airborne ? 0 : (this.flock?.delay(this.me) ?? 0);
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
    // The flock may be turned off on the way (Flock.solo): the one that stays has the only place left.
    const place = flockPlaces(birds.length, spread)[joins ? Math.min(joins.rank, birds.length - 1) : this.placeIn(birds)];
    const lag = spread.x ? ripple * (0.5 - (0.5 * place.x) / spread.x) : 0;
    const path = [c0, ...turns];
    // A leg runs on a half cosine: its middle, the fastest part, is at flying speed.
    const secs = turns.map((q, j) => Math.max(0.6, (Math.PI * Math.hypot(q.x - path[j].x, q.y - path[j].y)) / (2 * this.cruise * speed)));
    const ends = secs.map((_, j) => secs.slice(0, j + 1).reduce((a, b) => a + b, 0));
    const stop = ends[ends.length - 1] - secs[secs.length - 1] / 2;
    if (!this.airborne) yield* this.takeOff(turns[0]);
    const bounds = this.flight.restPose === 'folded' && this.flight.flapDuty < 1;
    // Its own wingbeat, and bounds, not one beat for the whole flock.
    this.airTime = Math.random() * (bounds ? this.flight.cyclePeriod : 1);
    const t0 = joins ? this.world.time - joins.at : 0;
    const through = this.world.time - t0 + stop + ripple;
    // Edge-on at each turn, and where it cuts across the circle.
    const rolls = [...ends.slice(0, -1), ...(round?.across === undefined ? [] : [ends[round.across] - secs[round.across] / 2])];
    // Half of one: the time a bird takes to turn round, and long enough in a quick one for the whole flock's turn to show.
    const half = Math.max(0.6, this.halfTurn) / 2;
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
      const x = cx + from.x + (own.x - from.x) * m;
      const { lift, beats } = bounds ? this.bounding() : { lift: 0, beats: true };
      const y = Math.max(this.restY(x) + 0.4 * m, cy + from.y + (own.y - from.y) * m + lift * m);
      // A flock away from the scene may come in from past the edge, or go out over it.
      this.follow({ x: this.flock?.away ? x : clamp(x, 1, 99), y }, dt, bounds ? { flapping: beats, turn: 5 } : {});
      p.facing = right ? 1 : -1;
      // Edge-on at each turn, and level again by the end.
      const near = Math.min(...rolls.map((e) => Math.abs(at - e))) / half;
      p.roll = edgeOn(near, arch ? 1.2 : undefined);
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
   * With `leaps` false nobody flies: the whole flock walks across, `stride` body lengths at a time (at most), three
   * deep (see depth), so that neighbours along x are not side by side and each bird shows.
   */
  protected *rollAcross(step: () => Script, spacing = 0.55, landing = 0.8, { leaps = true, stride = 0.4 }: { leaps?: boolean; stride?: number } = {}): Script {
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
    // leaps along the worms, down to MIN_GAP (in its own row), never wider than the species' own spacing; a big flock on a short strip
    // also lands its leapers closer in front (half a body length at least), so the roll goes on for several leaps.
    const n = Math.max(1, f.birds.length - 1);
    // In rows (rowsDeep) the next bird along x is in another row, so it may stand closer, and closer still, down to a third, to fit a short strip.
    const near = MIN_GAP * size;
    const least = this.rowsDeep > 1 ? clamp(Math.abs(b - a) / n, near / 3 + 0.1, near / 2 + 0.1) : near + 0.1;
    const g = Math.max(least, Math.min(size * spacing, (Math.abs(b - a) - 3 * size * landing) / n));
    const ahead = clamp((Math.abs(b - a) - g * n) / 5, size * 0.5, size * landing);
    const order = [...f.birds].sort((p, q) => p.pos.x * dir - q.pos.x * dir);
    const home = start + dir * g * order.indexOf(this.me);
    // Seed lies three rows deep; a flock that doesn't keep to rows otherwise (rowsDeep) leaps along worms in one line.
    if (!leaps || this.seedPatch || this.rowsDeep > 1) this.depthTo = (order.indexOf(this.me) % 3) * size * 0.3;
    // Walking, each bird goes on to its own place in the row at the far end.
    const stop = (end - dir * (ahead + g * (n - order.indexOf(this.me)))) * dir;
    const done = () => (leaps ? Math.max(...spots()) + ahead > end * dir : this.pos.x * dir > stop - 0.5);
    if (this.box && (this.inBoxX(a) !== a || this.inBoxX(b) !== b)) f.moveTo((a + b) / 2);
    yield* this.wait(this.stagger);
    // The food in the room where it is now.
    if (this.meal) this.feedOn(this.meal.kind);
    // Flown to (a hop if it is near), not walked: walking, the crowd would stop it short, on top of another.
    if (Math.abs(home - this.pos.x) > 0.5 || !this.onGround) yield* this.flyOver({ x: home, y: this.restY(home) }, { ease: true });
    yield* this.stepToDepth();
    const spots = () => f.birds.filter((o) => o.onGround || (o.claim && o.claim.y === 0)).map((o) => (o.claim && !o.onGround ? o.claim.x : o.pos.x) * dir);
    // Feeds, then each turn leaps or walks on, and feeds again where it is.
    yield* step();
    // Nobody rolls on until all are in the row: on foot it would set off into the place of one still coming down, and one still on its
    // way past the far end would look like the front having got there, so a bird would stop and hold up every leap behind it.
    yield* this.regroup(step);
    for (let i = 0; i < 40; i++) {
      const at = spots();
      const front = Math.max(...at);
      if (done()) break;
      // One leap at a time, the next bird going once the last is down.
      if (leaps && this.pos.x * dir <= Math.min(...at) + g * 0.3 && !f.birds.some((o) => o !== this.me && o.airborne)) {
        // Up over the backs of the rest (higher than a bird stands), along, and down in front of the leader, wherever
        // it has walked to meanwhile.
        this.claim = { x: Math.min(front + ahead, end * dir) * dir, y: 0 };
        const up = size * 1.3;
        const opts = { land: false, ease: true };
        const lead = () => Math.max(...f.birds.filter((o) => o !== this.me && o.onGround).map((o) => (o.walkingTo ?? o.pos.x) * dir));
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
          yield* this.moveOnGround(x, 1, true);
          this.walkingTo = null;
        }
      }
      if (done()) break;
      yield* step();
    }
    yield* this.relax();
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
    this.place = [...f.birds].sort((p, q) => p.pos.x * dir - q.pos.x * dir).indexOf(this.me);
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
    }.bind(this.me);
    while (now() < until + after / 2) yield* round();
    // Feeding on till all are done: they stop together, or the rows would close up into one while some still feed.
    yield* this.regroup(round);
  }

  /**
   * For a flock that feeds up in a tree: the first bird moves the flock's room (see Flock.moveTo) to the middle of the
   * food left, the crown with most of it, not the ground under the tree that a feeding flock's room otherwise goes to.
   */
  protected feedUp() {
    const f = this.flock;
    const units = this.meal && this.world.food.find((k) => k.kind === this.meal!.kind)?.units.filter((u) => !u.gone);
    if (!f || f.birds[0] !== this.me || !units?.length) return;
    const mid = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];
    f.moveTo(mid(units.map((u) => u.x)), mid(units.map((u) => u.y)));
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
    const me = f.birds.indexOf(this.me);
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
    if (!this.airborne) yield* this.relax(0.1);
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
    if (!mates || (this.flock?.station(this.me).rank ?? 0) < 2) this.say(this.ecology.call, 1.6);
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
    const k = order.indexOf(this.me);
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
    let along = total / 2 + (feeders.indexOf(this.me) - (feeders.length - 1) / 2) * step;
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
   * The flock perched in rows, about `perRow` to a perch, on perches of `kinds`, `spacing` body lengths apart where
   * there is room (see Flock.seat). False if there is nowhere to perch.
   */
  protected *perchInRows(kinds: PerchKind[], perRow: number, spacing: number): Script<boolean> {
    const seat = this.flock ? this.flock.seat(this.me, kinds, perRow, this.size * spacing) : this.findPerch(kinds, 'near');
    if (!seat) return false;
    yield* this.wait(this.stagger * 1.5);
    yield* this.flyTo(seat);
    return true;
  }

  /**
   * Up onto perches of `kinds`, the flock seated on them together (see Flock.seat: its room moves to where the perches
   * are, so it goes up into the trees even from the ground), calling and singing in `bursts`, or only calling (`songs` false). With `roost`, the flock
   * then flies low into perches of those kinds (a dense shrub: in among its leaves) and goes on calling there. `pause`
   * is the range of seconds between one bird's calls.
   */
  protected *chorusIn(kinds: PerchKind[], { bursts = 8, roost, pause, songs }: { bursts?: number; roost?: PerchKind[]; pause?: [number, number]; songs?: boolean } = {}): Script {
    if (!(yield* this.perchInRows(kinds, 3, 1))) {
      // With no seat left for it, a perch of its own near the others, else it calls from the ground beside them.
      yield* this.wait(this.stagger * 1.5);
      const perch = this.findPerch(kinds, 'any');
      if (perch) yield* this.flyTo(perch);
      else if (this.box) yield* this.travelTo(this.groundSpot(this.pos.x, 0));
    }
    yield* this.callBursts(bursts, pause, songs);
    // In among the leaves, low: at a roost every perch "not so high as to be conspicuous" fills (Allen, in
    // research/birds/icteridae.md).
    const seat = roost && (this.flock ? this.flock.seat(this.me, roost, 8, this.size * 0.8, false, true) : this.findPerch(roost, 'near'));
    if (seat) {
      // Low: down to just over the cover early on the way, then in.
      yield* this.flyTo({ x: this.pos.x + (seat.x - this.pos.x) * 0.3, y: Math.min(this.pos.y, seat.y + 1.5) }, { land: false });
      yield* this.flyTo(seat);
      yield* this.callBursts(6, pause, songs);
    }
    yield* this.relax();
  }

  /** With the whole flock into the nearest dense shrub, in among its leaves, most out of sight and a few looking out. */
  protected *intoShrub(speed = 1, kinds: PerchKind[] = ['shrub']): Script {
    const seat = this.flock ? this.flock.seat(this.me, kinds, 12, this.size * 0.45, false, this.size) : this.findPerch(kinds, 'near');
    // On its seat among the leaves, no longer in a row in front of them.
    this.depthTo = 0;
    if (seat) yield* this.flyTo(seat, { speed });
    else yield* this.toPerch(kinds);
    yield* this.poseTo({ ...this.restingPose(), cover: this.peeks() ? PEEKING : 1 }, 0.25);
  }

  /** Whether this bird is one of the few of the flock in view in the shrub: up to four, clear of one another, where all that shows of one is among the leaves. */
  private peeks(): boolean {
    const seen: Vec[] = [];
    const L = this.size;
    // The gap it shows through at rest (see drawBird), from its feet. It turns the way that keeps that among the leaves.
    const now = { ...this.pose };
    const head = Object.assign(this.pose, this.restingPose()) && this.headPoint();
    Object.assign(this.pose, now);
    const [dx, dy] = [Math.abs(head.x - this.pos.x) - 0.07 * L, head.y - this.pos.y - 0.06 * L];
    const ring = Array.from({ length: 16 }, (_, i) => (i / 16) * TAU).map((a) => ({ x: L * (1 - PEEKING) * Math.cos(a), y: L * (1 - PEEKING) * Math.sin(a) }));
    const f = this.pose.facing;
    const way = (at: Vec) => ([f, -f] as (1 | -1)[]).find((d) => ring.every((r) => this.world.leafy(at.x + d * dx + r.x, at.y + dy + r.y)));
    const spot = (b: Bird) => b.claim ?? b.pos;
    for (const b of [...(this.flock?.birds ?? [this.me])].sort((p, q) => spot(p).x - spot(q).x)) {
      const at = spot(b);
      if (seen.length === 4 || seen.some((q) => Math.hypot(q.x - at.x, q.y - at.y) < L * 0.75) || !way(at)) continue;
      if (b === this.me) {
        this.pose.facing = way(at)!;
        return true;
      }
      seen.push(at);
    }
    return false;
  }

  /** Calls and songs (or with `songs` false only calls) in `n` bursts, `pause` seconds apart, the bill open for each: a noisy flock, many calling at once. */
  protected *callBursts(n: number, [p0, p1]: [number, number] = [0.3, 1.2], songs = true): Script {
    for (let i = 0; i < n; i++) {
      yield* this.wait(rand(p0, p1));
      // A song holds the bill open longer than a call: a blackbird's runs about 0.8 to 1.6 s (Saunders, in
      // research/birds/icteridae.md).
      const song = Math.random() < 0.5 && songs ? this.ecology.song : undefined;
      this.say(song ?? this.ecology.call, 1.5);
      yield* this.poseTo({ beakOpen: 0.6 }, 0.1);
      yield* this.wait(song ? 0.9 : 0.4);
      yield* this.poseTo({ beakOpen: 0 }, 0.1);
    }
  }

  /** Whether most of a sleeping flock lie down, and every third bird stands; else the other way round. */
  protected sleepsDown = true;
  /** Whether it sleeps with its head turned back and the bill in the feathers. */
  protected tucksBill = false;

  /** What it does in a sleeping flock: two birds spread through it watch, the rest lie or stand (sleepsDown). */
  protected get sleepRole(): 'watch' | 'stand' | 'lie' {
    const n = this.group.length;
    const i = this.group.indexOf(this);
    if (n > 3 && (i === 1 || i === (n >> 1) + 1)) return 'watch';
    return (i % 3 === 2) === this.sleepsDown ? 'stand' : 'lie';
  }

  /**
   * Asleep in its place in the flock: some birds crouched on the ground, some standing on one foot (sleepsDown), all opening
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
      yield* this.poseTo({ ...stance, neck: rest.neck - 0.6, neckExt: 0.5, head: -0.25, eyeShut: 1, puff: 0.5, ...(this.tucksBill ? { headTurn: 2.7 } : {}) }, 0.5);
      yield* this.wait(Math.min(rand(3, 5), Math.max(0, end - this.world.time)));
      if (this.world.time >= end) break;
      yield* this.poseTo({ neck: rest.neck, neckExt: 1, head: 0.1, eyeShut: 0, headTurn: 0 }, 0.25);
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

  /** How far the birds of one flock in the air are from its middle: the closer the species keeps (Ecology.flockSpacing), the less. */
  protected get looseness(): Vec {
    const size = Math.max(...this.group.map((b) => b.size));
    return { x: size * 2.6 * (this.ecology.flockSpacing / 1.5), y: size };
  }

  /** For a bird that flies in bounds, on a course worked out ahead: how far above its line it is now, rising while its wings beat (`beats`) and dropping with them shut. No bounds: always 0, beating. */
  protected bounding(size = this.size): { lift: number; beats: boolean } {
    const { restPose, flapDuty, cyclePeriod, boundDepth = 1 } = this.flight;
    const phase = (this.airTime % cyclePeriod) / cyclePeriod;
    const beats = phase < flapDuty;
    if (restPose !== 'folded' || flapDuty >= 1) return { lift: 0, beats };
    const wave = beats ? ease(phase / flapDuty) : 1 - ease((phase - flapDuty) / (1 - flapDuty));
    return { lift: size * 0.2 * boundDepth * (wave - 0.5), beats };
  }

  /**
   * One loose flock across the scene: the birds lift off within a second of the first, close up to a place each in the
   * flock (rising and dipping in bounds of their own, if they fly in bounds), all go the same way, and come down in a loose
   * bunch, three deep, on the open ground at the far side. Every bird must start it in the same step.
   */
  protected *crossAsOne(f: Flock): Script {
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
    const i = order.indexOf(this.me);
    for (const b of order) {
      const last = spots[spots.length - 1];
      const u = f.delay(b) / late;
      spots.push(last ? { x: last.x + size * (MIN_GAP + 0.02 + 0.35 * u * u), row: (last.row + (u > 0.4 ? 1 : 2)) % 3 } : { x: 0, row: 0 });
    }
    const half = spots[n - 1].x / 2;
    const end = c0.x > (lo + hi) / 2 ? lo + half : hi - half;
    const home = { x: end - half + spots[i].x, y: 0 };
    const dir = end > c0.x ? 1 : -1;
    const place = flockPlaces(n, this.looseness)[i];
    const secs = Math.max(3.6, 1.2 + (Math.PI * Math.abs(end - c0.x)) / (1.7 * this.cruise));
    const lift = f.delay(this.me) * 0.6;
    const down = secs - f.delay(this.me) * 0.3;
    // The room goes to where they come down; until then nothing holds them (their places are worked out).
    if (f.birds[0] === this.me) f.moveTo(end);
    this.claim = home;
    this.depthTo = spots[i].row * size * 0.35;
    if (!this.airborne) {
      yield* this.wait(lift);
      yield* this.takeOff({ x: end, y: this.flockLevel === null ? 20 : size * this.flockLevel });
    }
    const from = { ...this.pos };
    const left = this.world.time - start;
    this.airTime = 0.1 + Math.random() * this.flight.cyclePeriod;
    const smooth = (v: number) => ease(clamp(v, 0, 1));
    const p = this.pose;
    for (let t = left; t < down; ) {
      const dt = yield;
      t += dt;
      this.airTime += dt;
      const s = 0.5 - 0.5 * Math.cos((Math.PI * Math.min(t, secs)) / secs);
      const { lift, beats } = this.bounding(size);
      const joined = smooth((t - left) / 1.1);
      const landing = smooth((t - down + 1.2) / 1.2);
      const course = this.flockLevel === null ? c0.y * (1 - s) + size * 2.8 * Math.sin(Math.PI * s) : size * this.flockLevel;
      const at = { x: c0.x + (end - c0.x) * s + place.x, y: course + place.y + lift };
      // One that set off ahead of the rest flies on slowly until they are up with it, never back to them (only to its own place, if it is past that).
      const togo = (home.x - this.pos.x) * dir;
      const slowest = togo < 0 ? -Infinity : Math.min(0.25 * this.cruise * dt, togo);
      const x = clamp(this.pos.x + dir * Math.max(slowest, ((from.x + (at.x - from.x) * joined) * (1 - landing) + home.x * landing - this.pos.x) * dir), 1, 99);
      const y = Math.max(this.restY(x) + 0.3 * joined * (1 - landing), (from.y + (at.y - from.y) * joined) * (1 - landing) + home.y * landing);
      this.comeDown(down - t);
      // Level or tipped up as it comes down, not nose first.
      this.follow({ x, y }, dt, { flapping: landing > 0.3 || joined < 0.5 || beats, turn: 5, tilt: (pitch) => pitch * (1 - landing) + 0.35 * landing });
    }
    this.pos = home;
    const pitch = p.pitch;
    this.touchDown();
    p.pitch = pitch;
    yield* this.relax(0.2);
  }

  /**
   * Fly with the flock in formation to where it is going (see Flock) and down to this bird's own landing spot. Each
   * bird flies the same course offset to its station, so the shape holds as they go.
   *
   * A V (the arms a step back and a little above or below the bird ahead, seen from the side) leaves the scene (a flock
   * behavior with `leaves`, see Flock.away) and crosses the whole of it: see crossInV.
   *
   * A line flies single file in step, the way pelicans travel: each bird's place is its order along the way it goes, so
   * none cross; as far apart as one frame holds the whole line; all at `height`, however low, flapping and gliding
   * together on the world's clock (see `unison`). With `overWater` the line heads out over the water and, going out, the
   * birds come down on it in a row.
   */
  protected *formationFlight(shape: 'V' | 'line', height: number, { overWater = false } = {}): Script {
    const f = this.flock;
    if (!f) return yield* this.fly();
    if (shape === 'line') return yield* this.lineInUnison(f, height, overWater);
    const { rank, side } = f.station(this.me);
    const step = Math.min(this.size * 1.1, 90 / f.birds.length);
    f.depart();
    yield* this.crossInV(f, Math.min(height, this.flight.ceiling) + side * rank * step * 0.25, rank * step, overWater);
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
      const k = [...f.birds].sort((a, b) => order(a) - order(b)).indexOf(this.me);
      const gap = Math.min(f.gap, (wet[1] - wet[0]) / Math.max(1, n));
      const end = dir > 0 ? wet[1] - 1 : wet[0] + 1;
      dest = { x: end - dir * k * gap, y: 0 };
      room = end - (dir * (n - 1) * gap) / 2;
    } else dest = f.destination(this.me) ?? this.findPerch(undefined, 'far') ?? this.groundSpot(f.course.to, 6);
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
   * Waiting to go with the flock: from the first pose of `signal` to the second and back, calling, faster and faster up
   * to the world time `go`, and at that pace on to `until`.
   */
  protected *signalLeaving(signal: [Partial<NumericPose>, Partial<NumericPose>], go: number, until = go, silent = false): Script {
    const [up, sign] = signal;
    let next = this.world.time + rand(0, 1.2);
    for (;;) {
      const left = until - this.world.time - 0.07;
      // As many as fit, the last one ending as it goes.
      const times = Math.round(left / (0.26 + 0.18 * clamp(go - this.world.time, 0, 4)));
      if (left < 0.2) break;
      const beat = times < 2 ? left / 2 : 0.13 + 0.09 * clamp(go - this.world.time, 0, 4);
      if (!silent && this.world.time >= next) {
        this.say(this.ecology.call, 0.9);
        next += rand(1.2, 1.8);
      }
      yield* this.poseTo(sign, beat);
      yield* this.poseTo(up, beat);
    }
    yield* this.waitUntil(until);
  }

  /** How far short of its landing place a bird leaves the formation at height `y`: room for a long slant. */
  private fallsOut(y: number): number {
    return y * 1.3 + 4;
  }

  /** The run of land or water a flock runs along to take off, and which way: the longer way across the scene. */
  protected runway(f: Flock): { dir: 1 | -1; lo: number; hi: number } {
    const wet = f.lead.afloat && this.world.swimRange();
    const [lo, hi] = wet || this.world.habitat.land;
    return { dir: f.center().x < STAGE.width / 2 ? 1 : -1, lo, hi };
  }

  /**
   * A flock behavior with `leaves`, for geese and cormorants: `trips` across the sky in formation, then a landing. Every bird must
   * start it in the same step: each trip is flown by the world's clock, so all are in the same shape at the same moment.
   * - `up` (first): off the ground or the water and climbing the long way across, forming a V as they go, out of sight at the edge.
   *   A flock already in the air goes on the way it is flying.
   * - `off` (first): away out of sight by the near edge.
   * - `pass`: back in from that edge and across at `height`, from the second of the `shapes` (a wavering line) into the first (a V), and out at the far side.
   *   Last for a behavior whose flock is then `gone` (BehaviorSpec.leaves).
   * - `back` (last): in from the edge farther from where they land, a wavering line, each bird dropping out of it over its place.
   * They call back and forth all the way, unless `silent`. `speed` is a share of cruising speed. `shapes` are the ones they fly in going and
   * coming back. With `signal` they lift off one behind another, each giving it (see signalLeaving) until its turn, then
   * running with beating wings to where the one before it took off.
   */
  protected *travelInFormation(trips: ('up' | 'off' | 'pass' | 'back')[], { height, shapes = ['V', 'line'], signal, wave: sway = 0.22, silent }: Formation, speed = 0.4): Script {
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
    // And low down, only as steep as keeps the front bird clear of the ground.
    const slant = Math.min(size * 0.3, Math.min(FRAME.height - size * 1.2, 2 * height - size) / Math.max(1, n - 1));
    const bunch = flockPlaces(n, { x: size * 1.9, y: Math.min(size * 0.7, height - size * 0.4) });
    // Just out of sight past the edge, wings and all: no farther, so the sky isn't left empty between trips.
    const edge = size * 0.8;
    // Where each lands, before the plan's room moves; a flock with no plan for the ground (sent off again while in the
    // air) comes down in a row under where it was.
    const planned = f.birds.every((b) => f.destination(b));
    const wet = this.world.swimRange();
    const [lo, hi] = wet && this.ecology.swims && c > this.world.habitat.land[1] ? wet : this.world.habitat.land;
    const row = this.rowSpot(lo, hi, f.gap / this.size, undefined, c);
    const spots = f.birds.map((b, i) => (planned ? f.destination(b)!.x : row.center + (n > 1 ? (2 * i) / (n - 1) - 1 : 0) * row.half)).sort((a, b) => a - b);
    const landing = spots.reduce((a, b) => a + b, 0) / n;
    f.depart();
    if (!planned) f.moveTo(landing);
    const runway = this.runway(f);
    let dir: 1 | -1 = trips[0] !== 'up' ? (c < STAGE.width / 2 ? -1 : 1) : f.lead.airborne ? f.lead.pose.facing : runway.dir;
    // In the order they stand in, front first, and it stays that way, so none crosses the rest.
    let k = [...f.birds].sort((a, b) => (b.pos.x - a.pos.x) * dir).indexOf(this.me);
    const front = Math.max(...f.birds.map((b) => b.pos.x * dir)) * dir;
    // Where they all lift off, and what the first bird's run to it takes.
    const lift = clamp(front + dir * this.runUp, runway.lo, runway.hi);
    const run = (x: number) => Math.max(0.3, Math.abs(lift - x) / v);
    let begins = this.world.time + (signal ? run(front) : 0);
    // Already up (they circled first): on at the same pace, and into the formation as slowly as the farthest has to drop back.
    const aloft = f.birds.every((b) => b.airborne);
    // Birds that lift off one by one are hardly in their V before they are out of sight: if they would drop out of it to land as soon as they are all back, they cross once more first.
    const inward = Math.abs((landing > STAGE.width / 2 ? spots[n - 1] : spots[0]) - (landing > STAGE.width / 2 ? -edge : STAGE.width + edge));
    if (signal && shapes[1] === 'V' && inward - this.fallsOut(height) - edge - Math.ceil((n - 1) / 2) * step.v < 3 * v) trips = trips.flatMap((t) => (t === 'back' ? ['pass', t] : [t]));
    for (const trip of trips) {
      const first = trip === trips[0];
      const home = trip === 'back' ? (dir = landing > STAGE.width / 2 ? 1 : -1) && (dir > 0 ? spots[n - 1 - k] : spots[k]) : null;
      const out = STAGE.width / 2 + dir * (STAGE.width / 2 + edge);
      const x0 = !first ? STAGE.width - out : signal ? lift : front + dir * 2;
      const RAMP = first && !signal && !aloft ? 1.5 : 0;
      // Until the last bird of the longest shape is out of sight.
      const ends = begins + (Math.abs(out - x0) + room) / v + RAMP / 2;
      // The front of the flock is over the middle of the scene halfway through a pass: by then the line has begun to open out.
      const opens = begins + (Math.abs(out - x0) * 0.5) / v;
      const at = (now: number) => {
        const t = now - begins;
        const rank = Math.ceil(k / 2);
        const wave = size * sway * Math.sin(1.9 * t - k * 0.6);
        const places = {
          V: { back: rank * step.v, up: (k % 2 ? 1 : -1) * rank * step.v * 0.3 },
          line: { back: k * step.line, up: (k - (n - 1) / 2) * slant + wave },
          bunch: { back: size * 1.9 - bunch[n - 1 - k].x, up: bunch[n - 1 - k].y + wave * 0.3 },
        };
        const [from, to] = trip === 'pass' ? [places[shapes[1]], places[shapes[0]]] : [places[shapes[first ? 0 : 1]], places[shapes[first ? 0 : 1]]];
        const open = ease(clamp((now - opens) / 2, 0, 1));
        const lead = RAMP && t < RAMP ? (t * t) / (2 * RAMP) : t - RAMP / 2;
        const climb = first && !aloft ? ease(clamp(t / 3.2, 0, 1)) : 1;
        return { x: x0 + dir * (v * lead - from.back - (to.back - from.back) * open), y: height * climb + from.up + (to.up - from.up) * open };
      };
      if (first && signal && !this.airborne) {
        const left = this.world.time;
        yield* this.signalLeaving(signal, left, left + k * 0.35, silent);
        yield* this.runOff(lift, run(this.pos.x), { ...signal[0], pitch: 0.2, beakOpen: 0 });
      } else if (first && !this.airborne) {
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
      const falling = aloft ? Math.max(2.4, (3.5 * Math.abs(gap.x)) / v) : 2.4;
      // Back and forth: every third second each, one after another from up and down the line, so some are always calling.
      let next = begins + ((k * 4) % n) * (3 / n);
      let open = 0;
      while (this.world.time < ends) {
        if (home !== null && (home - this.pos.x) * dir < this.fallsOut(this.pos.y)) break;
        const dt = yield;
        this.airTime += dt;
        const now = this.world.time;
        const w = 1 - ease(clamp((now - t0) / falling, 0, 1));
        const q = at(now);
        // Falling in, a bird ahead of its place waits for it at an easy pace; it never backs up.
        const x = first ? this.pos.x + dir * clamp((q.x + gap.x * w - this.pos.x) * dir, 0.3 * v * dt, 2.2 * v * dt) : q.x;
        const y = Math.max(this.restY(x) + 0.4, q.y + gap.y * w);
        this.follow({ x, y }, dt, { turn: 3 });
        if (!silent && now >= next) {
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
    const k = order.indexOf(this.me);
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
    const land = swims ? { x: wet![1] - k * f.gap, y: 0 } : (f.destination(this.me) ?? this.findPerch(undefined, 'far') ?? this.groundSpot(f.course.to, 6));
    this.unison = true;
    try {
      // The nearest go a little slower, so no one is in place and off along the line well ahead of the rest.
      const to = at(lead0, this.me, k);
      const speed = clamp(dist(this.me, k) / far, 0.8, 1);
      // Down from a high perch it levels off a little above its place first, or its drop carries it on down below the line.
      if (this.pos.y > to.y + 3) yield* this.flyTo({ x: this.pos.x + (to.x - this.pos.x) * 0.6, y: to.y + 2 }, { land: false, speed });
      yield* this.flyTo(to, { land: false, speed });
      // On along the line at about half speed, slow enough for the camera to keep up, each bird keeping its place a
      // gap behind the one ahead: closing up when it has dropped back, easing off when it is too close.
      const end = at(lead1, this.me, k);
      const ahead = order[k - 1];
      const pace = ahead ? () => clamp(1 + ((ahead.pos.x - this.pos.x) * dir - gap) / gap, 0.5, 1.6) : undefined;
      if (Math.abs(end.x - this.pos.x) > 4) yield* this.flyTo(end, { land: false, speed: 0.55, pace });
      if (!(yield* this.flyTo(land)) && land.y <= 0.05) yield* this.moveOnGround(land.x);
    } finally {
      this.unison = false;
    }
    yield* this.relax();
  }

  /**
   * Place this new flock member `k` places out from `lead`, alternating sides, `gap` apart: afloat beside it,
   * on the ground beside it, or on a free perch if it is perched.
   */
  joinNear(lead: Bird, k: number, gap: number) {
    const off = (k: number) => (k % 2 ? -1 : 1) * Math.ceil(k / 2) * gap;
    const others = (this.flock?.birds ?? []).filter((b) => b !== this.me);
    // Past the end of the water or the land, on at the other end of the row instead of all on the last spot.
    const inRow = ([lo, hi]: [number, number]) => {
      const free = (x: number) => x >= lo && x <= hi && others.every((b) => b.pos.y > 0.05 || Math.abs(b.pos.x - x) > gap * 0.5);
      const place = Array.from({ length: k + 40 }, (_, i) => (i < 40 ? k + i : i - 39)).find((j) => free(lead.pos.x + off(j)));
      return { x: clamp(lead.pos.x + off(place ?? k), lo, hi), y: 0 };
    };
    const wet = this.world.swimRange();
    // Not round a gull resting on the water for a moment (HeermannsGull.pirate): the rest can't.
    if (lead.afloat && this.ecology.swims && wet) this.pos = inRow(wet);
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

  /**
   * Others of its kind beside it, only for a behavior that cannot happen alone (a dabbling hen's
   * suitors, joinedBy). They sit still, a body and a half apart, for the behavior to place and move.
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

  /** The flockmates on their feet with nothing to do, the nearest first: who can join in (see joinedBy). */
  protected get standingBy(): Bird[] {
    const far = (b: Bird) => Math.hypot(b.pos.x - this.pos.x, b.pos.y - this.pos.y);
    return (this.flock?.birds ?? []).filter((b) => b !== this.me && b.current === null && !b.airborne).sort((a, b) => far(a) - far(b));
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
    if (guests) this.party = guests;
    const flockmates = this.flock && !guests;
    const birds = (guests ? guests : this.flock ? this.standingBy.slice(0, n) : this.company(n, [beside ? this.pos.x : -Infinity, Infinity], variants)) as Bird[] as unknown as this[];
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
    // Called in the middle of a hop, it comes down first.
    b.landHop();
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
      const taken = (q: Vec) => mobbers.some((o) => o !== b.me && [o.claim, o.pos].some((p) => p && Math.hypot(p.x - q.x, p.y - q.y) < b.size * 0.8));
      for (;;) {
        const free = spots.filter((q) => !taken(q) && Math.hypot(q.x - b.pos.x, q.y - b.pos.y) > b.size * 0.7);
        const near = free.filter((q) => Math.hypot(q.x - b.pos.x, q.y - b.pos.y) < b.size * 3 && !around(b.me, q).length);
        const pool = b.airborne ? free : near;
        if (pool.length) {
          b.claim = pool[Math.floor(Math.random() * pool.length)];
          for (const q of around(b.me, b.claim)) yield* b.flyTo(q, { land: false });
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

  /** The birds drawn for this behavior (see joinedBy) fly off one after another past the nearer edge, while this one looks round, or goes on doing `meanwhile`. `around` gives the points each flies by on its way out (wayRound). `side` is the edge they leave by, if not the nearer (-1 left). With `swim` they swim out past the right edge instead. */
  protected *partyLeaves(meanwhile: () => Script = () => this.lookAround(0.5), { around, side, swim = false }: { around?: (b: Bird, to: Vec) => Vec[]; side?: -1 | 1; swim?: boolean } = {}): Script {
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
        const dir = side ?? (b.pos.x < STAGE.width / 2 ? -1 : 1);
        const out = { x: dir < 0 ? -12 : STAGE.width + 12, y: 9 + i };
        for (const q of around ? around(b, out) : [{ x: b.pos.x + dir * 6, y: 7 + i }]) yield* b.flyTo(q, { land: false });
        yield* b.flyTo(out, { land: false, exit: true });
        // Out there until the behavior ends, not back in to perch.
        yield* b.wait(Infinity);
      })();
    });
    for (const until = this.world.time + 7; this.world.time < until && !this.party.every(offStage); ) yield* meanwhile();
  }

  /** The patch of seed on the ground this bird is feeding from, if it is: the whole of it, not just the part in the flock's room. */
  protected get seedPatch(): FoodSite | null {
    const site = this.meal && FOODS[this.meal.kind].item === 'seed' ? this.world.site(this.meal.kind) : null;
    return site?.units && site.y === 0 ? site : null;
  }

  /**
   * Spreads `birds` of the flock over the whole of a patch of seed on the ground, in three rows (see depth), each to a
   * stretch of its own, clear of the next bird in its row; foodSpot then keeps it there. Everyone's place is worked out
   * at once, before any sets off, so every bird must start it in the same step.
   */
  protected *spreadOver(kind: FoodKind, birds: Bird[]): Script {
    const site = this.world.site(kind);
    if (!site) return;
    const size = Math.max(...birds.map((b) => b.size));
    const place = [...birds].sort((a, b) => a.pos.x - b.pos.x).indexOf(this.me);
    const step = (site.x[1] - site.x[0]) / birds.length;
    // Every bird's room has moved before any sets off, and with it the seed it can reach.
    yield* this.wait(0.05 + this.stagger);
    this.feedOn(kind);
    const x = site.x[0] + step * (place + 0.5);
    this.stretch = { x, reach: clamp((3 * step - MIN_GAP * size) / 2, 0.3, size * 0.5) };
    this.depthTo = (place % 3) * size * 0.3;
    yield* this.travelTo({ x, y: 0 });
    yield* this.stepToDepth();
  }
}
