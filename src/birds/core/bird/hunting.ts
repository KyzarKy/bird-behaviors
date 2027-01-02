import { HELD_FISH, type PerchKind, type Script, type Vec } from '../traits';
import { type Particle, topOf, type Limb } from '../World';
import type { Bird } from '../Bird';
import { TAU, drawnFlapRate, clamp, rand, ease, edgeOn, ON_WOOD, type Pose, type NumericPose, type FlyOpts } from './measures';
import { SwimmingBird } from './water';

/** Prey that has to be caught, and what is done with it: strikes, plunges, chases, sallies, and a catch killed, beaten, fixed, torn or swallowed. */
export abstract class HuntingBird extends SwimmingBird {
  /** The other birds in the behavior's story go, and with them whatever they were feeding on. */
  dismiss() {
    for (const o of this.party) {
      this.world.feeders.delete(o);
      this.world.restore(o);
    }
    this.others = null;
    this.party = [];
  }

  /**
   * The catch at the end of a pounce, a drop from a hover or a sally: the prey is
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
      // Facing it, or as it does already, dropping on one about below it.
      const dir = Math.abs(target.x - this.pos.x) < this.size * 0.15 ? this.pose.facing : target.x > this.pos.x ? 1 : -1;
      if (ahead) this.pose.facing = dir;
      const foot = ahead ? this.billWith({ rotation: 0, roll: 0, facing: dir, ...pose }, { x: 0, y: 0 }, false, true) : { x: 0, y: -this.frame.legFull };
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
          // The feet stay on the ground, the body sinking over them. One that came down steeply is lower than its legs
          // are long: it eases up onto them by the end, and doesn't pop up as it touches down.
          const over = this.pos.y + target.y - this.footTip().y;
          this.pos = { x: from.x + (target.x - from.x) * t, y: Math.min(this.pos.y, over) + Math.max(0, over - this.pos.y) * t * t };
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
   * bursts out, turning on the way to face `exit`, the x it leaves toward. `stay` keeps it down that many seconds longer.
   */
  protected *plungeAt(
    x: number,
    { speed = 1.6, depth = 1.2, miss = false, fold, splash = 0, surface = false, strike, under = false, stay = 0, exit = null }: {
      speed?: number; depth?: number; miss?: boolean;
      fold?: { sweep: number; raise: number; pitch: number; twist: number; shut?: boolean; bend?: number };
      splash?: number; surface?: boolean; strike?: Partial<NumericPose>; under?: boolean; stay?: number; exit?: number | null;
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
      yield* this.wait(stay);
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
   * Another bird in this behavior's story flying `path` (seconds since it appeared to position) until the
   * behavior ends: a jaeger's victim, the crow a kingbird chases off. Returns the seconds it has flown. `pose(t)`, if
   * given, runs after each frame's flying pose, to set another (hovering at a flower, clinging to a trunk).
   */
  protected flyOther(other: Bird, path: (t: number) => Vec, flapHz = 4, pose?: (t: number) => void): () => number {
    return this.flyOthers([other], path, flapHz, pose);
  }

  /** flyOther for several birds at once: `path` and `pose` also get which one it is. One taken out of `party` is left alone from then on. */
  protected flyOthers(birds: Bird[], path: (t: number, i: number) => Vec, flapHz = 4, pose?: (t: number, i: number) => void): () => number {
    birds.forEach((other, i) => {
      other.airborne = true;
      other.pos = path(0, i);
      Object.assign(other.pose, { wings: 'open', carryInFeet: false, neck: 0.25, head: 0, rotation: 0, stand: 0, facing: path(0.05, i).x >= path(0, i).x ? 1 : -1 });
    });
    this.party = [...birds];
    let clock = 0;
    this.others = (dt) => {
      clock += dt;
      birds.forEach((other, i) => {
        if (!this.party.includes(other)) return;
        const v = other.pose;
        const a = path(clock, i);
        const b = path(clock + 0.05, i);
        other.pos = a;
        v.facing = b.x >= a.x ? 1 : -1;
        v.pitch = clamp(Math.atan2(b.y - a.y, Math.abs(b.x - a.x)) * 0.7, -0.8, 0.8);
        v.flap = Math.sin(clock * TAU * flapHz + i * 2);
        pose?.(clock, i);
        // Not stepped itself (see swingLegs): legs up in the air, on them when it is down.
        v.stand = other.airborne ? 0 : 1;
      });
    };
    return () => clock;
  }

  /**
   * Run down `quarry`, a smaller bird that breaks out of cover at `from`: a level chase low over the ground, `speed`
   * units a second at about `height`. The quarry jinks, doubling back at each x of `turns` in order, and is caught in
   * the feet as it reaches the last. The hunter keeps to its line `lag` seconds behind and up to `rise` above it,
   * swooping down at it halfway along a long first leg and at every turn, where it slips back underneath; it closes on set
   * wings for the last swoop. Falcons, and any hawk that tail-chases birds. Starts from the air, at any distance. A quarry
   * already on the wing goes `start` units a second to begin with. `strike`: the pose it takes it in, feet thrown forward, not tucked up under it.
   */
  protected *runDown(quarry: Bird, from: Vec, turns: number[], { speed = 24, height = 4, rise = 4.8, lag = 0.3, start = speed, strike }: { strike?: Partial<NumericPose>; speed?: number; start?: number; height?: number; rise?: number; lag?: number } = {}): Script {
    // The quarry's line, worked out ahead so the hunter can follow it: it brakes and turns about in 0.36 s.
    const STEP = 1 / 120;
    const brake = speed / 0.18;
    const line: Vec[] = [];
    const swoops: number[] = [];
    const phase = rand(0, TAU);
    let x = from.x, v = Math.sign(turns[0] - x) * start;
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
    this.startlePrey();
    const clock = this.flyOther(quarry, at, drawnFlapRate(quarry.flight.flapRate), (t) => {
      const [p, q] = [at(t - 0.02), at(t + 0.02)];
      this.bankTurn(quarry, (q.x - p.x) / 0.04, (q.y - p.y) / 0.04, speed);
    });
    // The feet, not the body, come to its middle.
    const foot = strike && this.feetIn(strike, Math.sign(line[line.length - 1].x - line[line.length - 2].x) as 1 | -1);
    const tip = foot ? { x: foot.x, y: foot.y - quarry.size * 0.3 } : { x: 0, y: 0 };
    const reach = (t: number) => ease(clamp(1 - (end - t) / 0.3, 0, 1));
    const goal = (t: number): Vec => {
      const q = at(t - lag * (1 - ease(clamp(1 - (end - t) / 0.5, 0, 1))));
      // It pulls up hard out of a swoop, so it keeps its speed as it comes about.
      const near = ease(Math.min(1, ...swoops.map((s) => (t < s ? (s - t) / 0.45 : (t - s) / 0.3))));
      const over = (1.5 + (rise - 1.5) * near) * ease(clamp((end - t) / 0.4, 0, 1));
      // It keeps its height over the bird itself, not over where the bird was.
      const out = reach(t);
      return { x: q.x - tip.x * out, y: at(t).y + over - tip.y * out };
    };
    const chase = this.flyLine(goal, end, clock, speed);
    yield* strike ? this.alongside(chase, () => {
      for (const key of Object.keys(strike) as (keyof NumericPose)[]) this.pose[key] += (strike[key]! - this.pose[key]) * reach(clock());
    }, { after: true }) : chase;
    this.pose.roll = 0;
    this.dismiss();
    if (strike) this.takeQuarry(quarry.size);
    else this.take(Infinity, { ...this.pos });
  }

  /** The strike at a bird in the air: feet thrown out ahead of the body. */
  protected static readonly GRAB = { feet: 2, pitch: 0.1, neck: 0.25 };

  /** A bird `size` big is in the feet: a bundle as big as its body was. */
  protected takeQuarry(size: number, at = this.footTip()) {
    this.take(Infinity, at, (2.7 * size) / this.size);
  }

  /** The pose of `b`, chasing or chased at up to `speed`: turning about, it rolls edge-on and keeps level, so its facing never flips from one frame to the next. */
  protected bankTurn(b: Bird, vx: number, vy: number, speed: number) {
    b.pose.roll = edgeOn(Math.min(1, Math.abs(vx) / speed));
    if (vx) b.pose.facing = vx > 0 ? 1 : -1;
    b.pose.pitch = clamp(Math.atan2(vy, Math.max(Math.abs(vx), speed * 0.8)) * 0.7, -0.6, 0.6);
  }

  /**
   * Fly the line `goal(t)` (seconds on `clock`, which starts at `from`) of a chase until `end`, banking through its turns,
   * on set wings for the last quarter second. It comes onto that line smoothly from wherever, and however fast, it was
   * flying (a critically damped spring, `K` how stiff).
   */
  protected *flyLine(goal: (t: number) => Vec, end: number, clock: () => number, speed: number, { from = 0, K = 6 } = {}): Script {
    const g0 = goal(from), g1 = goal(from + 0.02);
    const off = { x: this.pos.x - g0.x, y: this.pos.y - g0.y };
    const dv = { x: this.vel.x - (g1.x - g0.x) / 0.02, y: this.vel.y - (g1.y - g0.y) / 0.02 };
    for (let t = from; t < end; ) {
      const dt = yield;
      this.airTime += dt;
      t = Math.min(end, clock());
      const s = t - from;
      const g = goal(t), fade = Math.exp(-K * s);
      const pos = { x: clamp(g.x + (off.x + (dv.x + K * off.x) * s) * fade, 1, 99), y: Math.max(1, g.y + (off.y + (dv.y + K * off.y) * s) * fade) };
      this.follow(pos, dt, { flapping: end - t > 0.25 });
      this.bankTurn(this.me, this.vel.x, this.vel.y, speed);
    }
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
    this.floats = true;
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
    this.floats = false;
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
    // Biting, it leans out farther than it sits.
    this.headIn(this.size * 0.2);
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
    const fixed = this.world.emit(item, at.x, at.y, { life: Infinity, by: this.me, r: this.size * (this.look.itemScale ?? 1) });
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

  /** Flip a catch into the air, end over end, catch it by the head and swallow it head first, the tail last to go. */
  protected *flipAndSwallow(): Script {
    const item = this.pose.carry;
    if (!item) return;
    yield* this.poseTo({ neck: 0.7, head: -0.3 }, 0.12);
    yield* this.poseTo({ neck: 1.2, head: 0.9, beakOpen: 0.5 }, 0.1);
    const from = this.billTip();
    const to = this.billWith({ neck: 1.2, head: 1.15 });
    this.hold(null);
    const tossed = this.world.emit(item, from.x, from.y, { life: 9, by: this.me, turn: this.pose.facing * 0.9, r: this.size });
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
    yield* this.gulpDown();
  }

  /** Works a fish in the bill round till it lies head first along it, sometimes at the second try, and swallows it: tattlers, herons. */
  protected *swallowHeadFirst(): Script {
    const item = this.pose.carry;
    if (!item) return;
    this.hold(item);
    const rest = this.restingPose();
    yield* this.poseTo({ pitch: rest.pitch, neck: rest.neck, head: 0.15, crouch: 0 }, 0.2);
    if (Math.random() < 0.5) {
      yield* this.poseTo({ carryTurn: 0.8, beakOpen: 0.35, head: 0.3 }, 0.14);
      yield* this.poseTo({ carryTurn: 0.15, beakOpen: 0.05, head: 0.1 }, 0.12);
      yield* this.wait(0.2);
    }
    yield* this.poseTo({ carryTurn: 0.9, beakOpen: 0.35, head: 0.3 }, 0.14);
    yield* this.poseTo({ beakOpen: 0.1 }, 0.1);
    yield* this.poseTo({ carryTurn: Math.PI / 2, beakOpen: 0.35, head: 0.6, neck: 1.1 }, 0.16);
    this.pose.carryTurn = 0;
    this.pose.swallow = 0.01;
    yield* this.gulpDown();
    yield* this.relax();
  }

  /** Swallows the catch in its bill head first, in gulps, the bill raised. */
  protected *gulpDown(): Script {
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
   * Hunts from the air: hangs `height` over the prey at `at`, once for each of the seconds in `hangs`, each time gliding
   * `shift` units on ahead, so that the last one is right over it, or drawing in its wings to fall `drop` units straight down. `hang`: how it
   * hangs, on beating wings unless set.
   */
  protected *hangOver(at: Vec, height: number, hangs: number[], { speed = 1, shift = 0, drop = 0, hang = (s: number) => this.hoverFor(s, { aim: -1 }) }: { speed?: number; shift?: number; drop?: number; hang?: (seconds: number) => Script } = {}): Script {
    const n = hangs.length - 1, off = at.x - this.pos.x;
    // All on the side it comes from, so it faces one way from the first to the last.
    const step = n ? Math.sign(off) * Math.min(shift, Math.abs(off) / n) : 0;
    for (const [i, s] of hangs.entries()) {
      if (i && drop) {
        const { x, y } = this.pos, { sweep, flap } = this.pose;
        yield* this.flyAlong(0.45, (k) => ({ x, y: y - drop * ease(k) }), { facing: this.pose.facing, each: (k) => {
          const shut = Math.sin(Math.PI * k);
          Object.assign(this.pose, { sweep: sweep + 0.7 * shut, flap: flap * (1 - shut) + 0.3 * shut, pitch: 0.15 - 0.4 * shut });
        } });
      } else yield* this.flyTo({ x: at.x - step * (n - i), y: height }, { land: false, speed, glide: i > 0 && this.pos.y > height - 1 });
      yield* hang(s);
    }
  }

  /** The perches it hunts from, if some serve better than the rest of those it uses. */
  protected huntsFrom?: PerchKind[];

  /**
   * Watches the ground from a perch with prey far enough out for a slanting glide down (`slant` units out for each unit
   * of height), then swoops: a stroke or two, and down on open wings to a point over the prey. `ready` is what it does
   * once it has seen the prey, before it goes; `strike` takes the prey, `under` if that is right below. `watch`: seconds
   * it sits first. Returns the perch. Owls, buteos and the kestrel.
   */
  protected *pounceFromPerch(ready: () => Script, strike: (mark: Vec, under: boolean) => Script, { slant = 0.85, watch = 1.5 } = {}): Script<Vec> {
    const m = this.mealRange();
    const far = (y: number) => slant * y;
    yield* this.toPerchWhere((q) => !!m && Math.max(q.x - m[0], m[1] - q.x) > far(q.y) && Math.max(m[0] - q.x, q.x - m[1]) < 4, this.huntsFrom ?? this.ecology.perches);
    const perch = { ...this.pos };
    const mark = this.preySpot(this.groundSpot(perch.x + this.inward * 10, 2), far(perch.y));
    const dir = (this.pose.facing = mark.x > perch.x ? 1 : -1);
    yield* this.lookAround(watch);
    yield* ready();
    yield* this.wait(1.2);
    // From a low perch it sets its wings sooner and strikes from lower down, so it still glides.
    const s = Math.min(1, perch.y / 20);
    const y = Math.min(9, perch.y * 0.4 * s);
    // Straight down onto one right under it, else short of it by the reach of the feet.
    const under = Math.abs(mark.x - perch.x) < this.size * 0.7;
    const x = mark.x - (under ? 0 : dir * this.size * 0.3);
    let t = 0;
    const trim = (dt: number) => {
      if (!this.airborne || (t += dt) < 0.4 * s) return;
      // The body flatter than its path, both wings spread to show either side of it, trimmed a little as it comes down.
      const k = Math.min(1, (t - 0.4 * s) / 0.2), p = this.pose;
      p.flap += (0.6 + 0.1 * Math.sin(t * 4.1) - p.flap) * k;
      p.wingTilt = (0.28 + 0.08 * Math.sin(t * 2.7)) * k;
      p.pitch += (-0.3 - p.pitch) * k;
      p.head += (Math.atan2(mark.y - this.pos.y, Math.abs(mark.x - this.pos.x)) - p.head) * k;
    };
    yield* this.alongside(this.flyTo({ x: x + ((perch.x - x) * y) / perch.y, y }, { land: false, speed: 0.9 }), trim, { after: true });
    this.pose.wingTilt = 0;
    yield* strike(mark, under);
    return perch;
  }

  /**
   * Down feet first onto small prey at `mark`, the wings drawn in, and as soon as it has it in its feet, up to a perch
   * with it to eat, or with `up` false eats it where it caught it. `under`: it drops on one right below, the feet
   * straight down, not ahead of it. Buteos and the kestrel.
   */
  protected *carryToPerch(mark: Vec, under = false, up = true): Script {
    yield* this.strikeAt(mark, { land: true, speed: 0.9, hold: Infinity, pose: { feet: under ? 1 : 1.5, pitch: 0.35, neck: 0.4, head: -0.8, flap: 0.5, sweep: 0.6 } });
    this.world.burst('dust', mark.x, 0, 4);
    yield* this.wait(0.4);
    if (up) yield* this.toPerch(this.huntsFrom);
    else yield* this.relax();
    yield* this.eatCatch();
    yield* this.relax();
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
   * Flies through a swarm to `bug` and snaps it up, for a bird that hawks insects on the wing. It takes each one
   * on a long, level run: one that is not well out ahead of it (behind it, or straight above or below) it first
   * swings round to come at from the side, not back and forth or up and down inside a swarm smaller than its turn.
   * With `swing` it turns back to one behind it in a level turn that many units wide (swingRound), not up and over, so a
   * low flier stays low; on set wings if it `sails`.
   */
  protected *sweepTo(bug: Vec, { swing = 0, sails = false, ...opts }: FlyOpts & { swing?: number; sails?: boolean } = {}): Script {
    if (swing && this.airborne) {
      const on = this.pose.facing;
      const run = Math.abs(this.billTip().x - this.pos.x) + swing * rand(1, 1.3);
      if ((bug.x - this.pos.x) * on < run) {
        const [lo, hi] = this.box?.x ?? [1, 99];
        const x = clamp(on > 0 ? Math.max(this.pos.x, bug.x + run) : Math.min(this.pos.x, bug.x - run), lo + swing, hi - swing);
        if ((x - this.pos.x) * on > 2) yield* this.flyTo({ x, y: bug.y }, { ...opts, land: false });
        // Tighter where it is close to the edge of the scene, so that it doesn't swing out past it.
        yield* this.swingRound(clamp(on > 0 ? 99 - this.pos.x : this.pos.x - 1, 0.5, swing), sails);
      }
    }
    // Ahead is the way it is going, which a steep climb or dive can leave different from the way it faces.
    const dir = Math.abs(this.vel.x) > 0.5 ? Math.sign(this.vel.x) : this.pose.facing;
    // The bill gets there first, so the run is that much shorter.
    const reach = Math.abs(this.billTip().x - this.pos.x);
    if (this.airborne && (bug.x - this.pos.x) * dir - reach < Math.abs(bug.y - this.pos.y)) {
      // The run starts level with the bug: on this side of it if that is still ahead, else on past both, to swing
      // round and come back at it.
      const run = reach + (swing ? swing * rand(1, 1.3) : rand(6, 10));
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
   * a short dart farther on, taken at its own speed with the bill open wide (see gaping). With a `wind` blowing toward
   * that side, slow against it and fast back with it.
   */
  protected *zigzagHunt(catches: number, wind: 1 | -1 | 0 = 0): Script {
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
      const speed = !wind ? rand(0.8, 1.3) : Math.sign(bug.x - this.pos.x) === wind ? rand(1.3, 1.6) : rand(0.65, 0.85);
      yield* this.gaping(this.sweepTo(bug, { speed, pace }), bug);
    }
  }
}
