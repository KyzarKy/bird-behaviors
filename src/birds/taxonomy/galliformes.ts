import { Bird, MIN_GAP, clamp, rand } from '../core/Bird';
import { Flock } from '../core/Flock';
import type { BehaviorTable, Ecology, FlightProfile, Look, Script, Taxon, Variants, Vec } from '../core/traits';

export abstract class Galliformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Galliformes',
    common: 'Landfowl',
    note: 'Heavy-bodied ground birds with short, round wings and strong scratching feet. They walk everywhere and fly only when they must: a burst of whirring wingbeats, a glide, and back to the ground.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 13,
    power: 0.8,
    agility: 0.3,
    braking: 0.3,
    glide: 0.3,
    flapRate: 14,
    flapDuty: 0.55,
    cyclePeriod: 1.6,
    endurance: 5,
    ceiling: 14,
  };

  static override ecology: Partial<Ecology> = { perches: [], gait: 'walk', groundSpeed: 5, headBob: true, posture: 0.1 };

  static override look: Partial<Look> = {
    // Cocks are larger than hens in most landfowl.
    femaleSize: 0.85,
    build: 0.9,
    headSize: 0.62,
    neckLength: 0.16,
    legLength: 0.2,
    tailLength: 0.35,
    wingSpan: 1.3,
    beakShape: 'stout',
    beakLength: 0.45,
  };

  static override behaviors: BehaviorTable<Galliformes> = {
    forage: {
      eats: 'fallenSeed',
      label: 'Scratch and peck',
      cue: 'One foot at a time rakes backward, then the bird steps back and picks at what it uncovered: seeds, insects, a fallen berry. Compare the towhee, which kicks with both feet at once.',
    },
    dustBathe: {
      at: 'soil',
      label: 'Dust bathe',
      cue: 'Settles into a scrape on its belly and shuffles its wings to throw dust through the feathers, then stands and shakes.',
    },
    flush: {
      label: 'Flush',
      cue: 'Freezes first. Then an explosive, noisy takeoff, a few seconds of whirring wings, a glide on bowed wings, and it lands running.',
    },
  };

  override forage(): Script {
    return this.scratch();
  }

  *scratch(): Script {
    yield* this.toGround();
    const back = this.size * 0.3;
    for (let bout = 0; bout < 3; bout++) {
      // One step past the spot it will peck at, so stepping back brings its bill down on the food there.
      const { x } = this.foodSpot(this.size * 1.4);
      yield* this.moveOnGround(x + (Math.abs(x - this.pos.x) > 0.05 ? Math.sign(x - this.pos.x) : this.pose.facing) * back);
      for (const foot of ['kickNear', 'kickFar', 'kickNear'] as const) {
        yield* this.poseTo({ [foot]: -0.6, pitch: -0.1 }, 0.08);
        yield* this.poseTo({ [foot]: 1 }, 0.1);
        this.world.burst('dust', this.pos.x - this.pose.facing * this.size * 0.4, 0.2, 4, -this.pose.facing);
        yield* this.poseTo({ [foot]: 0 }, 0.1);
      }
      // Step back to look at the scraped patch.
      const x0 = this.pos.x;
      yield* this.tween(0.25, (t) => {
        this.pos.x = x0 - this.pose.facing * back * t;
        this.pose.stride = Math.sin(t * Math.PI * 2);
      });
      yield* this.peck(Math.ceil(rand(1, 4)));
    }
    yield* this.relax();
  }

  /** Wing flicks a second in the dust: slower than a sparrow's, as its wings are bigger. */
  protected dustFlicks = 3.5;

  *dustBathe(): Script {
    yield* this.bathe(this.pos.x, { flicks: this.dustFlicks });
    yield* this.relax();
  }

  /** Seconds it freezes, crouched, before it bursts up; 0 for a bird no source says freezes first. */
  protected flushFreeze = 0.7;
  /** Whether the flight ends in a glide, or the wings whir all the way down. */
  protected flushGlide = true;
  /** Whether it flies into the scene's brush (Habitat.brush) and runs on under it, where there is brush. */
  protected flushToCover = false;

  *flush(): Script {
    yield* this.toGround();
    if (this.flushFreeze) {
      yield* this.poseTo({ crouch: 0.6, neck: 1.3 }, 0.15);
      yield* this.wait(this.flushFreeze);
    }
    const brush = this.flushToCover ? this.world.habitat.brush : undefined;
    // Low over the brush and down on its far side, then back in under it: a flight long enough to see.
    if (brush) return yield* this.burstTo(this.pos.x < (brush.x[0] + brush.x[1]) / 2 ? brush.x[1] - 4 : brush.x[0] + 4, undefined, true);
    const dir = this.inward;
    const landing = this.world.clampLand(this.pos.x + dir * 42);
    this.world.burst('dust', this.pos.x, 0.3, 5);
    if (yield* this.flyTo({ x: this.pos.x + dir * 12, y: Math.min(this.flight.ceiling, 7) }, { land: false })) {
      yield* this.flyTo({ x: landing, y: 0 }, { glide: this.flushGlide });
    }
    yield* this.moveOnGround(this.world.clampLand(this.pos.x + dir * 8), 1.6);
    yield* this.relax();
  }

  /**
   * Bursts up from the ground and flies low and fast to `x` under the brush: up out of a dust puff, wings whirring
   * (or gliding the last leg, per flushGlide), down at the brush's edge, and runs on in under it. With `out` away from
   * `x` (a covey scattering from its middle), or for a bird already at `x` (out on the side with more room), it bursts
   * that way, comes down and runs back in. With `over`, it comes down past the brush's far edge and runs
   * back in.
   */
  protected *burstTo(x: number, out?: -1 | 1, over = false): Script {
    const brush = this.world.habitat.brush!;
    this.world.burst('dust', this.pos.x, 0.3, 5);
    const near = Math.abs(x - this.pos.x) < 8;
    const first = out ?? (near ? (x - brush.x[0] > brush.x[1] - x ? -1 : 1) * -1 : 0);
    // A burst away from its spot comes down after the short flight and runs the rest of the way into the brush
    // [GS24], rather than looping back in the air.
    if (first && Math.sign(x - this.pos.x) === -first) {
      const out = this.world.clampLand(this.pos.x + first * rand(8, 12));
      if (yield* this.flyTo({ x: (this.pos.x + out) / 2, y: Math.min(this.flight.ceiling, rand(3, 5)) }, { land: false })) yield* this.flyTo({ x: out, y: 0 }, { glide: this.flushGlide });
      yield* this.moveOnGround(x, 1.6, true);
      // In among the stems, not in front of them.
      yield* this.stepToDepth();
      return yield* this.relax();
    }
    // Down outside the brush on the side it comes from, then on foot in under the stems.
    const dir = (this.pos.x < x ? 1 : -1) * (over ? -1 : 1);
    const edge = this.world.clampLand(dir > 0 ? Math.min(brush.x[0] - 2, x - 3) : Math.max(brush.x[1] + 2, x + 3));
    const mid = { x: (this.pos.x + edge) / 2, y: Math.min(this.flight.ceiling, rand(4, 6)) };
    if (yield* this.flyTo(mid, { land: false })) yield* this.flyTo({ x: edge, y: 0 }, { glide: this.flushGlide });
    // Exactly there: the spots are already apart, and the crowd rule would stop it short of the brush.
    yield* this.moveOnGround(x, 1.6, true);
    yield* this.stepToDepth();
    yield* this.relax();
  }

  /** Walk to the foot of a low perch, size it up, and flutter onto it. */
  protected *flutterUpTo(perch: Vec): Script {
    const side = this.pos.x < perch.x ? -1 : 1;
    yield* this.travelTo({ x: perch.x + side * 4, y: 0 });
    this.pose.facing = -side as 1 | -1;
    yield* this.poseTo({ crouch: 0.5, head: 0.5 }, 0.4);
    yield* this.wait(0.3);
    yield* this.flyTo(perch);
  }
}

// ---------------------------------------------------------------- pheasants

export abstract class Phasianidae extends Galliformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Phasianidae',
    common: 'Pheasants, grouse and allies',
    note: 'The larger landfowl. Males are often ornamented with combs, wattles and long tail feathers.',
  };

  /** Steps along the low branches of a shrub and plucks its berries. For grouse, which don't scratch for food. */
  protected *browse(): Script {
    // On foot to the near edge of the shrub.
    const { x } = this.world.site('berries')!;
    yield* this.travelTo({ x: this.pos.x < (x[0] + x[1]) / 2 ? x[0] : x[1], y: 0 });
    yield* this.swallowFruit({ neck: 1.1, head: 0.2, pitch: 0.2 }, 3, { ok: (_, feet) => this.world.leafy(feet.x, feet.y) });
    yield* this.relax();
  }

  /** Up onto the top rail of the fence, or its post: the yard's one raised pole. */
  protected *ontoRail(): Script {
    const post = this.findPerch(['post'], 'near');
    if (!post) return yield* this.toGround();
    const rail = this.world.seatsOn({ ...post, kind: 'post' }, this.size).slice(1);
    // The middle of the rail, or what is free of it: flockmates may be up there.
    const mid = rail[Math.floor(rail.length / 2)] ?? post;
    const seat = [...rail, post].filter((q) => this.clearOf(q, 0.9)).sort((a, b) => Math.abs(a.x - mid.x) - Math.abs(b.x - mid.x))[0];
    if (!seat) return yield* this.toGround();
    this.claim = seat;
    yield* this.flutterUpTo(seat);
  }
}

export abstract class Gallus extends Phasianidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Gallus',
    common: 'Junglefowl',
    note: 'Forest-floor birds of South and Southeast Asia. Even the wild ones fly mainly to reach a roost for the night.',
  };
  static override ecology: Partial<Ecology> = { flockSize: 6 };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 9, endurance: 4, ceiling: 12 };
  static override look: Partial<Look> = { crest: 'comb', tailShape: 'fan', tailCock: 0.7, tailLength: 0.5 };

  static override behaviors: BehaviorTable<Gallus> = {
    roost: {
      label: 'Fly up to roost',
      cue: 'As the light fades it goes up in short, flapping flights from one branch to the next higher one, and settles as high as it can get before dark.',
    },
    feedTogether: {
      eats: { yard: ['fallenSeed', 'litterBugs'], beach: 'wrack' },
      label: 'Scratch together',
      cue: 'The flock spreads out and works the ground together, each bird scratching backward with one foot and then the other and stepping back to look for insects and seeds, clucking softly to keep in touch.',
      feeding: true,
      flock: true,
    },
  };

  /** The flock works one patch a run, all of it together: the nearest, or the next one if it is at that already. */
  override *feedTogether(): Script {
    const f = this.flock;
    if (f?.on && this.foods.length > 1) {
      // Worked out by every bird in the same step, before any moves, so they all come to the same one.
      const here = f.birds.reduce((sum, b) => sum + b.pos.x, 0) / f.birds.length;
      const patches = this.foods.map((kind) => ({ kind, x: this.world.site(kind)!.x })).sort((p, q) => Math.abs(p.x[0] + p.x[1] - 2 * here) - Math.abs(q.x[0] + q.x[1] - 2 * here));
      const seen = this.world.peek?.held ? this.world.peek.kind : null;
      const to = patches.find((p) => p.kind === seen) ?? patches.find((p) => here < p.x[0] || here > p.x[1]) ?? patches[0];
      if (f.birds[0] === this) f.moveTo((to.x[0] + to.x[1]) / 2);
      yield* this.wait(0.05);
      this.feedOn(to.kind);
    }
    yield* super.feedTogether();
  }

  *roost(): Script {
    const perch = this.findPerch(['post'], 'near');
    if (!perch) return;
    // By way of the fence's rails, the lowest first.
    const rails = this.world.habitat.props.filter((o) => o.kind === 'rail' && Math.abs(o.x - perch.x) <= o.w / 2 + 0.1).sort((a, b) => a.y - b.y);
    for (const r of rails) {
      const step = { x: perch.x + Math.sign(r.x - perch.x) * this.size * 0.8, y: r.y + r.h };
      // Another bird is on its way up there: it stays down this time.
      if (!this.clearOf(step)) return yield* this.toGround();
      this.claim = step;
      if (r === rails[0]) yield* this.flutterUpTo(step);
      else yield* this.flyTo(step);
      yield* this.lookAround(rand(0.6, 1.2));
    }
    if (!this.clearOf(perch)) return yield* this.toGround();
    this.claim = perch;
    yield* this.flyTo(perch);
    yield* this.poseTo({ crouch: 0.8 }, 0.6);
    yield* this.wait(2);
    yield* this.relax(0.4);
  }
}

export class Chicken extends Gallus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Gallus gallus domesticus',
    common: 'Chicken',
    note: 'Domestic junglefowl, bred heavier than its wings were built for. Not a Miller Peninsula native, but the bird that started this project.',
  };

  // Same wings as a junglefowl carrying twice the weight: slow, low, and done in seconds.
  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 4.5,
    power: 0.3,
    glide: 0.1,
    flapRate: 8,
    flapDuty: 1,
    endurance: 2.5,
    ceiling: 8,
  };

  static override ecology: Partial<Ecology> = { call: 'buk… buk… buk-buk-bu-GAWK!', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  static override look: Partial<Look> = {
    length: 0.45,
    body: '#a4532a',
    belly: '#b9683a',
    head: '#a4532a',
    wing: '#8c4423',
    tail: '#2d2a26',
    beak: '#d9b45a',
    legs: '#d9b45a',
  };
  static override variants: Variants = {
    // Hen: smaller and browner, with a shorter tail.
    female: { body: '#a8764a', belly: '#b88a5a', head: '#9a6a40', wing: '#8a6038', tail: '#6a4a30', tailLength: 0.35 },
  };

  static override behaviors: BehaviorTable<Chicken> = {
    flush: {
      label: 'Panic flap-run',
      cue: 'Where a quail explodes into the air, a startled chicken runs with its wings beating, getting a foot or two of lift at best.',
    },
  };

  override *flush(): Script {
    yield* this.toGround();
    this.say('BAWK!', 1);
    const dir = this.inward;
    const end = this.world.clampLand(this.inBoxX(this.pos.x + dir * 26));
    const p = this.pose;
    p.facing = dir;
    p.wings = 'open';
    for (let t = 0; Math.abs(end - this.pos.x) > 0.3; ) {
      const dt = yield;
      t += dt;
      this.pos.x += dir * Math.min(this.ecology.groundSpeed * 2.4 * dt, Math.abs(end - this.pos.x));
      // Wing-assisted bounds: the feet keep coming back down.
      this.pos.y = 1.6 * Math.max(0, Math.sin(t * 4.5));
      p.flap = Math.sin(t * 50);
      p.stride = Math.sin(t * 30);
      p.pitch = 0.15;
    }
    this.pos.y = 0;
    p.wings = 'folded';
    yield* this.relax();
  }
}

// --------------------------------------------------------- New World quail

export abstract class Odontophoridae extends Galliformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Odontophoridae',
    common: 'New World quail',
    note: 'Small, round, sociable landfowl that live in coveys and would always rather run than fly.',
  };

  // Quail sexes are nearly the same size.
  static override look: Partial<Look> = { femaleSize: 0.98 };

  // Fall and winter coveys are usually 25 to 60 birds, feeding and roosting together.
  static override ecology: Partial<Ecology> = { flockSize: 30, flockSpacing: 1.2, gait: 'run', groundSpeed: 11 };

  // They "would always rather run than fly": flying is the last resort (research/birds/odontophoridae.md: SB, MROSD),
  // so a quail runs across the whole yard rather than fly it.
  protected override footRange = 70;
}

export abstract class Callipepla extends Odontophoridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Callipepla',
    common: 'Crested quail',
    note: 'Quail of the dry West with a forward-drooping head plume.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 14, power: 0.9 };
  static override look: Partial<Look> = { crest: 'plume' };

  // research/birds/odontophoridae.md. No source has a freeze before the flush or a glide after it: the wings whir
  // ("Flight direct, with rapidly whirring wings" [GS24]) and it runs on under the brush after the flight [GS24].
  protected override flushFreeze = 0;
  protected override flushGlide = false;
  protected override flushToCover = true;

  static override behaviors: BehaviorTable<Callipepla> = {
    flush: {
      label: 'Flush',
      cue: 'An explosive, noisy takeoff on rapidly whirring wings, a fast, low flight, and it drops down by the brush and runs in under it.',
    },
    sentinel: {
      label: 'Stand sentinel',
      cue: 'A male runs to the foot of a fence post and gets to the top in one short flight, then keeps watch almost motionless, head turning this way and that, now and then giving a call. A lone quail perched in plain view usually means the covey is close by.',
    },
    coveyFeed: {
      eats: 'fallenSeed',
      label: 'Feed as a covey',
      cue: 'The covey spreads over open ground near cover, each bird working forward on its own, scratching and pecking for seeds, while one male keeps watch from a fence post above.',
      feeding: true,
      flock: true,
    },
    coveyFlush: {
      label: 'Flush as a covey',
      cue: 'The whole covey bursts up at once on whirring wings and scatters to cover.',
      flock: true,
    },
  };

  /**
   * One male stands sentinel on a post while the rest of the covey scratches for seed below. The first bird moves
   * the covey's room so its right edge takes in the fence post nearest the food: a sentinel keeps watch over the covey.
   */
  *coveyFeed(): Script {
    const f = this.flock;
    const seed = this.world.site('fallenSeed');
    if (f && seed && f.birds[0] === this) {
      const posts = this.world.habitat.perches.filter((q) => q.kind === 'post');
      const post = posts.sort((p, q) => Math.abs(p.x - seed.x[1]) - Math.abs(q.x - seed.x[1]))[0];
      if (post) f.moveTo(post.x + 2 - Flock.half(this.size));
    }
    const sentry = f?.birds.find((b) => b.variant === 'adult');
    if (f && sentry !== this) yield* this.spreadOver('fallenSeed', f.birds.filter((b) => b !== sentry));
    else yield* this.wait(0.05);
    if (sentry === this) yield* this.sentinel();
    else yield* this.scratch();
  }

  /**
   * Everyone bursts up within a moment of each other and scatters, each to its own spot under the brush, coming in
   * from its own side, and sits tight there; then calls and runs back to meet the others where the flock regroups.
   */
  *coveyFlush(): Script {
    const brush = this.world.habitat.brush;
    const f = this.flock;
    // The first bird moves the covey's room the least it can to take in all the brush, so every bird reaches cover.
    if (brush && f && f.birds[0] === this) {
      const room = Flock.half(this.size) - 1;
      f.moveTo(clamp(f.center().x, brush.x[1] - room, brush.x[0] + room));
    }
    // Its place along the brush, in the order they stand, taken before anyone moves: no two take one spot, and lines
    // cross as little as can be.
    const order = f ? [...f.birds].sort((p, q) => p.pos.x - q.pos.x) : [this];
    const k = order.indexOf(this);
    yield* this.toGround();
    yield* this.poseTo({ crouch: 0.6, neck: 1.3 }, 0.15);
    yield* this.wait(0.4 + this.stagger * 0.2);
    if (brush && f) {
      // Bursting out every which way: one bird one way, the next the other, but not out of the covey's room.
      const b = this.box;
      let out: -1 | 1 = k % 2 ? 1 : -1;
      if (b && (this.pos.x + out * 8 < b.x[0] || this.pos.x + out * 8 > b.x[1])) out = -out as -1 | 1;
      // MIN_GAP apart (no two drawn as one), centred on the brush: a big covey fills it and the last few sit at its edges.
      const gap = MIN_GAP * this.size + 0.1;
      yield* this.burstTo((brush.x[0] + brush.x[1]) / 2 + (k - (order.length - 1) / 2) * gap, out);
    } else {
      const b = this.box;
      const dir = b && Math.min(this.pos.x - b.x[0], b.x[1] - this.pos.x) < 15 ? this.inward : Math.random() < 0.5 ? -1 : 1;
      const landing = this.world.clampLand(this.inBoxX(this.pos.x + dir * rand(15, 40)));
      this.world.burst('dust', this.pos.x, 0.3, 5);
      if (yield* this.flyTo({ x: this.pos.x + dir * rand(5, 12), y: Math.min(this.flight.ceiling, rand(4, 8)) }, { land: false })) {
        yield* this.flyTo({ x: landing, y: 0 }, { glide: this.flushGlide });
      }
      yield* this.moveOnGround(this.world.clampLand(this.pos.x + dir * 4), 1.6);
    }
    // Sitting tight and quiet in cover a while ("remained in the trees and kept quiet" [GS24]).
    yield* this.poseTo({ crouch: 0.7, neck: 0.8 }, 0.2);
    yield* this.wait(rand(4, 6));
    yield* this.relax();
    yield* this.callOut(0);
    // They gather closer than they spread out to feed: a tight knot around where the flock's line would be.
    f?.depart();
    const meet = f?.destination(this);
    if (f && meet) {
      const mid = f.birds.reduce((sum, b) => sum + (f.destination(b)?.x ?? b.pos.x), 0) / f.birds.length;
      yield* this.moveOnGround(clamp(mid + (meet.x - mid) * 0.4, ...this.world.habitat.land), 1.4);
    }
    yield* this.relax();
  }

  /**
   * Runs to the foot of a post and up in one short flight [WI03], then watches almost motionless, only the head
   * turning [WI03, GS24], with a call now and then.
   */
  *sentinel(): Script {
    const post = this.findPerch(['post'], 'near');
    // None free: it feeds with the others, not left standing by itself wherever it was.
    if (!post) return yield* this.scratch();
    yield* this.flutterUpTo(post);
    for (let i = 0; i < 3; i++) {
      yield* this.lookAround(rand(1.2, 1.8));
      yield* this.callOut(0.4);
    }
    yield* this.lookAround(rand(1.2, 1.8));
    yield* this.relax();
  }
}

export class CaliforniaQuail extends Callipepla {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Callipepla californica',
    common: 'California Quail',
    note: 'Common in the brushy edges of the Sequim–Gardiner rain shadow. Plump, gray, scaly-bellied, with a black teardrop plume. From fall through winter they live in coveys, mostly family groups that can number more than 75, that feed and roost together, and a male often stands watch from a post while the rest feed. A flushed covey scatters, then gathers again to the chi-CA-go assembly call.',
  };

  static override ecology: Partial<Ecology> = { call: 'chi-CA-go!', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  static override variants: Variants = {
    // Plain gray-brown head with a shorter plume: no black throat, white face lines or chestnut cap.
    female: { head: '#6e655b', cap: undefined, throat: '#cbbd9f', eyeLine: undefined, breast: '#79808a' },
    // Grayish brown and mottled all over, with a pale belly that lacks the adults' scaling and a short plume.
    juvenile: { head: '#7a6f61', cap: undefined, throat: '#d4c8ae', eyeLine: undefined, breast: undefined, body: '#7a6f61', belly: '#d8ccb4', spots: '#4e4034', wing: '#6c5f4e', tail: '#7a6f61' },
  };

  static override look: Partial<Look> = {
    length: 0.25,
    body: '#6d7684',
    belly: '#cdb88c',
    breast: '#7d8794',
    head: '#3a2a22',
    cap: '#6a4326',
    throat: '#141414',
    eyeLine: '#f2f2f2',
    spots: '#5a4630',
    wing: '#7a6a55',
    tail: '#6d7684',
    beak: '#222222',
    legs: '#444444',
  };
}
