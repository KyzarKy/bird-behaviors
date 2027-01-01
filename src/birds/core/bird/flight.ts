import type { Script, Vec } from '../traits';
import { STAGE } from '../World';
import { SPEED, TAU, drawnFlapRate, clamp, rand, ease, angleDiff, edgeOn, HELD_FEET, LEGS_DOWN, LAND_MIN, LEVEL, LEGS_UP, GIVE, GIVE_SECONDS, type Pose, type NumericPose, type FlyOpts } from './measures';
import { BirdBody } from './body';

/** The longest a bird is drawn the old way round, in seconds, when it turns back without warning (see rollOver). */
const ROLL_IN = 0.15;

/** Flight: from point to point, hovering, circling, turning, along a set course; the wingbeat, taking off and landing. */
export abstract class FlyingBird extends BirdBody {
  // From the layers above.
  protected abstract settle(move?: boolean): Script;

  /**
   * A flying bird never swaps sides in one frame: turning back, it rolls over, narrows to its edge, shows its other
   * side at the narrowest and rolls back level. A flight that turns back says how far round toward us it has come
   * (`turning`), so the roll keeps to the path and is narrowest as the bird heads neither way. A facing that turns over
   * without that warning is caught up with in ROLL_IN seconds, so nothing flies tail first for longer. Either way it
   * rolls out at the pace of its own turn (halfTurn). Run after every script step, so every flight that turns gets it.
   */
  protected rollOver(dt: number): void {
    const p = this.pose;
    const asked = p.facing;
    const due = this.turning;
    this.turning = 0;
    const aloft = this.airborne && this.wasAirborne;
    if (aloft && !this.turn && (due > 0 || (asked !== this.lastFacing && Math.cos(p.roll) > 0.5 && p.rotation === 0)))
      this.turn = { to: asked, shown: this.lastFacing, over: 0, roll: p.roll };
    const t = this.turn;
    if (t) {
      // A script that sets roll every frame (a teeter, a swing) keeps it; one that doesn't is back to level after a turn.
      const own = p.roll !== t.roll ? p.roll : 0;
      t.to = asked;
      t.over += clamp((t.shown !== asked ? 1 : due) - t.over, (-2 * dt) / this.halfTurn, dt / ROLL_IN);
      if (t.over > 0.95) t.shown = asked;
      const edge = edgeOn(1 - t.over);
      if (aloft) p.facing = t.shown;
      p.roll = t.roll = aloft && edge > Math.abs(own) ? edge : own;
      if (!aloft || (t.over <= 0 && t.shown === asked)) this.turn = null;
    }
    this.lastFacing = p.facing;
    this.wasAirborne = this.airborne;
  }

  /** How long it takes to turn right round in flight, in seconds. */
  protected get halfTurn(): number {
    return Math.PI / this.turnRate;
  }

  /** The turn it is rolling through (see rollOver): the facing asked for, the one drawn, and how far over it is, 1 edge-on. */
  protected turn: { to: 1 | -1; shown: 1 | -1; over: number; roll: number } | null = null;
  /** Turning back this frame: how far round it is, from 0 going straight on to 1 heading neither way. */
  protected turning = 0;
  protected lastFacing: 1 | -1 = 1;
  private wasAirborne = false;

  /** How far down the legs should be this frame (Pose.stand) for a landing (see comeDown); 0 with none coming. */
  private landing = 0;
  /** How much of its nose-down slant is left as it comes down to land (see comeDown): 1 all of it, 0 none. */
  private slant = 1;
  /** The step before: whether it was in the air, how high its body was drawn as it began, and how long it had been on its feet. */
  private footing: { air: boolean; body: number; since: number } | null = null;

  /** It touches down in `secs` seconds: the legs swing down in time, the longer they are the sooner, and take up the soles' height as it gets there, and the nose comes up to level. */
  protected comeDown(secs: number): void {
    this.landing = ease(clamp(1 - secs / Math.max(LAND_MIN, this.frame.legFull / LEGS_DOWN), 0, 1));
    this.slant = clamp((secs - LEVEL) / LEVEL, 0, 1);
  }

  /**
   * The legs, up in flight, down for a landing and up again after takeoff (Pose.stand), so the body's height never jumps:
   * leaving the ground or coming down on it, they start at the length that keeps it moving as it was. On the ground they give
   * a little and straighten. Run after every script step, so every landing and takeoff gets it, whatever flew it. Not
   * afloat, where the legs don't show, nor clinging to bark. `drawn`: how high the body was drawn in the last frame.
   */
  protected swingLegs(dt: number, drawn: number): void {
    const p = this.pose, air = this.airborne;
    const asked = this.landing, was = this.footing, went = was ? drawn - was.body : 0;
    this.landing = 0;
    const since = !air && was && !was.air ? was.since + dt : was ? 0 : Infinity;
    if (!was || this.afloat || this.submerged || this.clinging) p.stand = air ? 0 : 1;
    else {
      const { legFull, legLen, cy } = this.frame;
      if (air !== was.air) p.stand = clamp((drawn + went - this.pos.y - (cy - legLen)) / (legFull * (1 - p.crouch)), 0, 1) || 0;
      else if (air) p.stand += clamp(asked - p.stand, (-LEGS_UP * dt) / legFull, (1.6 * LEGS_DOWN * dt) / legFull);
      else if (since < GIVE_SECONDS) p.stand = Math.max(Math.min(p.stand, 1 - GIVE), p.stand - (GIVE * dt) / GIVE_SECONDS);
      else p.stand = Math.min(1, p.stand + Math.min(4, (1.6 * LEGS_DOWN) / legFull) * dt);
    }
    this.footing = { air, body: drawn, since };
  }

  /** Called every airborne frame after the generic flight pose is set. */
  protected adjustFlightPose() {}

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
  protected *flyTo(target: Vec, { speed = 1, land = true, glide = false, pace, ease = false, hold, bill = false, legsUp = false, exit = false }: FlyOpts = {}): Script<boolean> {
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
    // The box as it was when the bird chose where to go: a room that moved on while it took off sent it to the ground at the edge.
    const box = exit ? null : this.box;
    if (!this.airborne) yield* this.takeOff(target);

    // The bird stays between x 1 and 99, so a target past that is reached at the edge, not chased into it forever;
    // a flock that is away (see flyTogether) goes on past the edge, out of sight, and a bird still out there comes back in.
    const off = exit || this.flock?.away ? 20 : Math.max(0, 1 - this.pos.x, this.pos.x - 99);
    let goal = { x: clamp(target.x, 1 - off, 99 + off), y: target.y };
    // One that doesn't swim comes down on the bottom of the shallows, not on the water.
    if (land && target.y === 0 && goal.x > (this.world.habitat.water?.from ?? Infinity)) goal.y = this.restY(goal.x);
    let reached = true;
    // Which way a turn back toward the goal goes (see below), kept for the whole leg.
    let side = 0;
    // In a flock it keeps to its box. Its perches and spots are all in the box; anything else it lands under, on the ground.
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
    // Down on its feet at the end of it: not afloat, nor against bark.
    const onFeet = () => land && !legsUp && !(this.floats && goal.y <= 0.05 && goal.x > (this.world.habitat.water?.from ?? Infinity));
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
      // On its legs, or feet first (strikeAt), it goes the last of it straight in, not in one step; on its legs, no faster than `most`.
      const most = onFeet() ? Math.max(6, 1.5 * this.size) : Infinity, settling = clamp(v, 6, most);
      const last = dist < Math.max(0.6, v * dt * 1.5);
      if (last && ((!onFeet() && !hold?.feet) || dist <= settling * dt)) break;

      const cruising = dist > 7 && legTime > 0.35;
      const phase = (this.flightClock % f.cyclePeriod) / f.cyclePeriod;
      // In unison the clock alone says when to flap, so a bird that starts a leg a moment after the rest, or nears
      // the end of one first, keeps in step; only coming down does it beat its wings on its own. An erratic flier's
      // rhythm (flapJitter) runs on through its short darts the same way.
      // One that glides for seconds between its beats (a buteo, an eagle, a vulture) beats all the way up a climb: its speed carries it up on set wings a moment, not to a treetop.
      const climbs = !glide && f.restPose === 'spread' && f.cyclePeriod * (1 - f.flapDuty) > 3 && dy > 2 && dy > 0.25 * Math.abs(dx);
      const flapping = climbs || (glide ? dist < 3 && land : f.flapBurst ? this.inBurst() : (!cruising && (land || !(this.unison || f.flapJitter))) || phase < f.flapDuty);

      // Brake early enough to arrive under control: poor brakers need a long approach.
      const now = pace ? cruise * pace() : cruise;
      const wantSpeed = land ? Math.min(now, Math.sqrt(2 * decel * dist) + 1.5) : now;
      let wx = (dx / dist) * wantSpeed;
      let wy = (dy / dist) * wantSpeed;
      // The flap/rest cycle shows up as a rise and fall around the line of travel. Bounds are deepest flying level:
      // going up to a perch overhead, a deep drop would eat the whole climb.
      const drop = sink * (1 + ((f.boundDepth ?? 1) - 1) * Math.abs(dx / dist));
      if (cruising && !glide && !climbs && f.flapDuty < 1) wy += flapping ? (drop * (1 - f.flapDuty)) / f.flapDuty : -drop;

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
      if (last) heading = Math.atan2(dy, dx);
      const nv = last ? settling : v < wantMag ? Math.min(wantMag, v + accel * dt) : Math.max(wantMag, v - decel * dt);
      this.vel = { x: Math.cos(heading) * nv, y: Math.sin(heading) * nv };
      this.pos.x = clamp(this.pos.x + this.vel.x * dt, 1 - off, 99 + off);
      const h = this.pos.y;
      this.pos.y += this.vel.y * dt;
      // Over the ground, and over the water, for one that doesn't swim too, unless it is going under it.
      const wet = goal.y >= 0 && this.pos.x > (this.world.habitat.water?.from ?? Infinity);
      const rest = this.restY(this.pos.x);
      this.pos.y = Math.max(this.pos.y, dist > 2 ? rest + 0.4 : Math.min(rest, goal.y, h), dist > 2 && wet ? Math.min(0.4, h) : -Infinity);
      // A wide turn swings it up, but not out of the top of the scene.
      this.pos.y = Math.min(this.pos.y, Math.max(goal.y, this.sky));

      if (onFeet()) {
        // At this speed to where it brakes, and from there slowing evenly to the speed of the last of it.
        const end = Math.min(most, Math.sqrt(1.2 * decel) + 1.5);
        const brake = Math.min(dist, Math.max(0, nv - 1.5) ** 2 / (2 * decel));
        this.comeDown((dist - brake) / Math.max(1, nv) + (2 * brake) / (nv + Math.min(nv, end)) - 2 * dt);
      }
      const was = this.pose.pitch;
      const before = hold && { ...this.pose };
      // Going back the other way, well off straight up or down: it turns over as its path comes round through the vertical.
      const back = Math.cos(want) * this.pose.facing < -0.5;
      const on = Math.cos(heading) * this.pose.facing;
      if (back && on > 0) this.turning = 1 - Math.asin(Math.min(1, on)) / (Math.PI / 2);
      this.flightPose(flapping, back);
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
  protected burst = { from: 0, rate: 0, end: 0, next: 0 };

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

  /** The wings' height in a beat at time `t`. */
  private beat(t: number, faster = 1): number {
    return this.stroked(t * drawnFlapRate({ ...this.flight, ...this.stroke }.flapRate * faster));
  }

  /** The wings' height `beats` beats in. A shallow beat swings about a level wing (0.12), not about the full stroke's middle. */
  private stroked(beats: number): number {
    const { flapDepth: depth = 1 } = { ...this.flight, ...this.stroke };
    return depth * Math.sin(beats * TAU) + (1 - depth) * 0.12;
  }

  /** How fast it turns in flight, in radians a second. */
  protected get turnRate(): number {
    return 1 + 9 * this.flight.agility;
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
   * One that `keepsLow` flies a longish way to a low place level at that height, down to it first from a tree.
   */
  protected *flyOver(target: Vec, opts: FlyOpts = {}): Script<boolean> {
    const down = Math.max(6, this.pos.y * 0.9);
    if (this.keepsLow && target.y < 10 && Math.abs(target.x - this.pos.x) > down + 12) {
      const dir = Math.sign(target.x - this.pos.x);
      for (const x of [this.pos.x + dir * down, target.x - dir * 6]) if (!(yield* this.flyTo({ x, y: this.keepsLow }, { ...opts, land: false }))) return false;
    }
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
   * Hangs over one spot in the wind for `seconds`: the head stays at one point in the air while the body and tail shift
   * under it with the gusts. On beating wings, and with them held out still for the last `kite` share of the time, as the
   * wind blows harder. Buteos.
   */
  protected *hangInWind(seconds: number, kite = 1): Script {
    // It comes to a stop over about this many seconds.
    const STOP = 0.25;
    const p = this.pose, from = { ...p }, v = this.vel, spot = this.headPoint();
    const { flapRate, setWing = 0.12, fromBelow = 0 } = this.flight;
    this.vel = { x: 0, y: 0 };
    p.wings = 'open';
    p.rotation = 0;
    for (let t = 0; t < seconds; ) {
      const dt = yield;
      t += dt;
      this.airTime += dt;
      const was = { ...p };
      const gust = 0.6 * Math.sin(t * 1.9) + 0.4 * Math.sin(t * 4.3 + 1);
      const beating = t < seconds * (1 - kite);
      const to = { pitch: (beating ? 0.35 : 0.15) + 0.1 * gust, neck: 0.4, head: -0.7, tailFan: (beating ? 0.8 : 0.3) + 0.2 * gust, tailAngle: -0.2 + 0.2 * gust, feet: 0.4, roll: 0 };
      const k = ease(Math.min(1, t / 0.5));
      for (const key of Object.keys(to) as (keyof typeof to)[]) p[key] = from[key] + (to[key] - from[key]) * k;
      // Shallow beats, from well above the back down to level (Macaulay ML611711208, Rough-legged Hawk).
      p.flap = beating ? 0.3 + 0.35 * Math.sin(this.airTime * TAU * drawnFlapRate(flapRate * 1.3)) : setWing + 0.06 * gust;
      p.wingTilt = beating ? 0 : -fromBelow;
      this.easeWings(was, beating);
      const run = STOP * (1 - Math.exp(-t / STOP)), at = this.headPoint();
      this.pos.x += spot.x + v.x * run - at.x;
      this.pos.y += spot.y + v.y * run - at.y;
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
    let edge = 0;
    // On past its time until it is side-on again: ending edge-on, it would snap round in one frame.
    for (let t = 0; t < seconds || edge > 0; ) {
      const dt = yield;
      t += dt;
      this.airTime += dt;
      angle += w * dt;
      this.vel = { x: radius * w * Math.sin(angle), y: 0 };
      this.pos.x = clamp(center.x - radius * Math.cos(angle), 1, 99);
      // Climbing in the thermal all the while, as high as the scene allows, or the top of the box in a flock.
      const room = Math.max(0, Math.min(box ? box.y[1] - y0 : this.sky - y0, rise));
      this.pos.y = y0 + t * Math.min(0.9 * f.glide, room / seconds) + tall * Math.sin(angle);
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
      // The circle starts where it heads toward or away from us: it rolls into that over half a turn's time, not at once
      // (a facing it came in with the other way turns over in rollOver).
      edge = edgeOn(Math.abs(across) / 0.5) * Math.min(1, (2 * t) / this.halfTurn);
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
    this.clung = false;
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

  /** The height at which it keeps level on a longish flight to a low place, not up over an arc (see flyOver); 0: it climbs. */
  protected keepsLow = 0;

  private flightPose(flapping: boolean, back = false) {
    const p = this.pose;
    const f = this.flight;
    const was = { ...p };
    // It turns to face the other way only once it is really going that way. Climbing or dropping steeply, a
    // little drift to either side would flip it back and forth. But going that way steadily, or turning `back`, it turns however steep the path.
    if (this.vel.x * p.facing >= 0) this.against = null;
    else this.against ??= this.pos.x;
    const steady = this.against !== null && (this.against - this.pos.x) * p.facing > 0.4 * this.size;
    if (steady || (back && this.vel.x * p.facing < 0) || Math.abs(this.vel.x) > Math.max(1, 0.5 * Math.hypot(this.vel.x, this.vel.y))) p.facing = this.vel.x > 0 ? 1 : -1;
    p.rotation = 0;
    // Less steep than its path, but along it at the edge-on middle of a turn, or the body would jump from one slant to the other there.
    const over = this.turn?.over ?? 0;
    p.pitch = clamp(Math.atan2(this.vel.y, Math.abs(this.vel.x)) * (0.7 + 0.3 * over), -1.2 - 0.37 * over, 1.2 + 0.37 * over);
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
      p.flap = f.flapBurst ? this.stroked((this.airTime - this.burst.from) * this.burst.rate) : this.beat(this.flightClock);
    } else if (f.restPose === 'folded') {
      p.wings = 'folded';
    } else {
      p.wings = 'open';
      if (f.setWing !== undefined) this.setWings();
      else p.flap = 0.12;
    }
    this.easeWings(was, flapping);
    if (f.tipSweep) {
      // Back as each stroke ends, below; in a rest, back within a tenth of a second and out again as long before the next beat.
      const { end, next } = this.burst, t = this.airTime;
      p.sweep = f.tipSweep * (flapping ? clamp(-p.flap, 0, 1) : clamp(Math.min(t - end, next - t) / 0.1, 0, 1));
    }
    this.adjustFlightPose();
    if (p.pitch < 0) p.pitch *= this.slant;
    this.slant = 1;
    // With the legs down for a landing the body tips up and the neck rises to how it stands.
    const rest = this.restingPose();
    for (const k of ['pitch', 'neck', 'neckExt', 'head'] as const) p[k] += (rest[k] - p[k]) * p.stand;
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

  protected touchDown() {
    this.airborne = false;
    this.airTime = 0;
    this.vel = { x: 0, y: 0 };
    Object.assign(this.pose, this.restingPose(), { wings: 'folded', stand: 1 });
  }

  /** How long a short flight off the water lasts, seconds (runAndFly). */
  protected airSeconds: [number, number] = [4, 8];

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
    // Coming in climbing, dropping or faster, it goes on a little that way and eases into the turn over about this many seconds.
    const EASE = 0.15;
    const over = { x: this.vel.x - dir * v, y: this.vel.y };
    const seconds = (Math.PI * width) / v;
    // At one pace all the way: it neither starts nor ends at a stop.
    for (let since = 0; since < seconds; ) {
      const dt = yield;
      this.airTime += dt;
      since = Math.min(seconds, since + dt);
      const t = since / seconds, fade = Math.exp(-since / EASE);
      this.pos = { x: x0 + dir * width * Math.sin(Math.PI * t) + over.x * since * fade, y: y0 - drop * t + over.y * since * fade };
      const left = (1 - since / EASE) * fade;
      this.vel = { x: dir * v * Math.cos(Math.PI * t) + over.x * left, y: over.y * left };
      const was = this.pose.pitch;
      this.flightPose(!glide);
      this.pose.pitch = was + clamp(this.pose.pitch - was, -5 * dt, 5 * dt);
      // Quickest through edge-on, where it is only a sliver.
      this.pose.roll = edgeOn(Math.abs(2 * ease(t) - 1));
    }
    this.pose.roll = 0;
  }

  /**
   * One frame of `dt` seconds along a course worked out ahead (a flock's shared path, a curve, a chase): the bird is at
   * `to`, moving as fast as that takes, its wings beating (or not `flapping`) and its body along the way it goes, or as
   * `tilt` makes of that, turning no faster than `turn` radians a second.
   */
  protected follow(to: Vec, dt: number, { flapping = true, turn = Infinity, tilt }: { flapping?: boolean; turn?: number; tilt?: (pitch: number) => number } = {}) {
    this.vel = { x: (to.x - this.pos.x) / dt, y: (to.y - this.pos.y) / dt };
    this.pos = to;
    const p = this.pose, was = p.pitch;
    this.flightPose(flapping);
    p.pitch = was + clamp((tilt ? tilt(p.pitch) : p.pitch) - was, -turn * dt, turn * dt);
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
      this.follow(path(k), dt, { turn: 9 });
      if (facing) this.pose.facing = facing;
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
   * Flushed alone: up and away one way (`dir`) in sharp, low zigzags, `legs` of them, each `step` units on, and down again `on` units past the
   * last one, with room to come down ahead of it. By default a wader's, a good way along the shore, away from the water.
   */
  protected *zigzagAway({ dir = this.pos.x > 30 ? -1 : 1, legs = 5, step = 4.4, on = 6 }: { dir?: 1 | -1; legs?: number; step?: number; on?: number } = {}): Script {
    const x0 = this.pos.x;
    for (let i = 0; i < legs; i++) yield* this.flyTo({ x: this.within(x0 + dir * step * (i + 1), 2), y: i % 2 ? 2.5 : 5 }, { land: false, speed: 1.4 });
    yield* this.flyTo(this.groundSpot(x0 + dir * (step * legs + on), 3));
    yield* this.relax();
  }
}
