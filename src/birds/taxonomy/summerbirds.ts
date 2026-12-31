import { Bird, clamp, FROM_LIMB, MIN_GAP, rand, TAU } from '../core/Bird';
import { FOODS, STAND, type FoodKind } from '../core/food';
import type { BehaviorTable, Ecology, FlightProfile, Look, PerchKind, Script, Taxon, Variants, Vec } from '../core/traits';
import { STAGE } from '../core/World';
import { Contopus, Passeriformes, Tyrannidae } from './passeriformes';

// Summer songbirds of the Miller Peninsula: swallows, warblers, tanagers, grosbeaks and the
// flycatchers that arrive in April and May and are gone by September.

// ============================================================== Hirundinidae

/** Where swallows sit: bare branches, the fence and posts, the drift log. */
const ROWS: PerchKind[] = ['branch', 'post', 'twig', 'treetop', 'snag', 'roost', 'log'];

export abstract class Hirundinidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Hirundinidae',
    common: 'Swallows',
    note: 'Aerial insect-eaters with long pointed wings, tiny bills that open very wide, and feet too small for walking. They feed on the wing all day and perch mostly on wires, twigs and nest boxes.',
  };

  // Uneven bursts of beats with the wings set between them; how long each is tells the species apart (research/birds/hirundinidae.md).
  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 11,
    power: 0.8,
    agility: 0.9,
    braking: 0.3,
    glide: 0.85,
    flapRate: 6,
    restPose: 'spread',
    wingEase: 0.1,
  };

  static override ecology: Partial<Ecology> = { flockSize: 12, perches: ROWS, inRows: true, gait: 'hop', groundSpeed: 2, posture: 0.3 };
  static override look: Partial<Look> = { beakShape: 'thin', beakLength: 0.3, legLength: 0.05, wingSpan: 2, tailShape: 'forked', build: 0.4 };

  static override behaviors: BehaviorTable<Hirundinidae> = {
    forage: {
      eats: 'wideSwarm',
      label: 'Hawk insects on the wing',
      roams: true,
      cue: 'Never still in the air: a few quick flaps, a glide, and a sharp turn after a flying insect.',
    },
    feedTogether: {
      eats: 'wideSwarm',
      label: 'Hawk insects together',
      cue: 'The flock feeds together over water or a field, each bird swooping and twisting after flying insects.',
      feeding: true,
      flock: true,
      weight: 2,
    },
    lineUp: {
      label: 'Line up on a perch',
      cue: 'Swallows rest side by side in long rows on a bare branch or fence, close but not touching. One that lands too near is met with an open bill or a peck. The rows are longest in late summer, before they migrate.',
      flock: true,
    },
  };

  /** Multiple of cruise speed as it hunts. */
  protected swoopSpeed = 1.1;
  /** Width of the level turns it hunts in, in stage units; 0 loops up and over instead. */
  protected swing = 0;
  /** It keeps low over the ground, higher only where a flock needs the room. */
  protected skims = false;
  /** Those turns are on set wings. */
  protected sails = false;

  override *forage(): Script {
    yield* this.hawk(6);
    this.roaming = false;
    yield* this.toPerch();
    yield* this.relax();
  }

  /** `sweeps` insects caught, each on a run of its own through the swarm, the bill opening as it gets there. */
  protected *hawk(sweeps: number): Script {
    for (let i = 0; i < sweeps; i++) {
      const b = this.box;
      const spot = this.preySpot({ x: this.aheadIn(b?.x ?? [15, 85], 6), y: rand(10, 18) }, this.airborne ? 0 : this.size * 1.6, this.size * 1.6);
      // No higher than it flies in the flock's room (see flyTo). Alone, one that skims takes the lowest third.
      const y = this.skims && !this.flock ? 2 + (spot.y - 2) / 3 : Math.min(spot.y, b ? b.y[1] - 3 : Infinity);
      const bug = y < spot.y ? this.aimAt({ x: spot.x, y }) : spot;
      yield* this.gaping(this.sweepTo(bug, { speed: this.swoopSpeed, swing: this.swing, sails: this.sails }), bug);
    }
  }

  /** The flock's room goes to its swarm, however high that is, and once every bird has fed they all come down to rest. */
  override *feedTogether(): Script {
    const food = this.foods[0];
    const site = food && this.world.site(food);
    if (site && this.flock?.birds[0] === this.me) this.flock.moveTo((site.x[0] + site.x[1]) / 2, site.y);
    if (site) this.feedOn(food);
    yield* this.wait(this.stagger * 1.5);
    this.say(this.ecology.call, 1.2);
    yield* this.hawk(5);
    yield* this.regroup(() => this.hawk(1));
    this.pose.beakOpen = 0;
    yield* this.toRow();
    yield* this.relax();
  }

  /** The seat `bird` has in the flock's rows. */
  private rowSeat(bird: Bird): Vec | null | undefined {
    return this.flock?.seat(bird, ROWS, 5, this.size * this.ecology.flockSpacing);
  }

  /** Its place in the flock's rows, as far from the next as there is room for. False if there is none left. */
  protected *toRow(): Script<boolean> {
    const seat = this.rowSeat(this.me);
    if (!seat) return false;
    yield* this.wait(this.stagger * 1.5);
    // Each at a pace of its own, so that two on the way to seats side by side don't fly as one.
    yield* this.flyTo(seat, { speed: 0.85 + 0.1 * ((this.flock?.birds.indexOf(this.me) ?? 0) % 4) });
    return true;
  }

  /** A new flock is in its rows from the start. A bird with no seat, or one on top of the first bird, appears on the wing around it, not on the ground. */
  override takeRow() {
    super.takeRow();
    const lead = this.flock?.birds[0];
    if (!lead || lead === this.me) return;
    const seat = this.rowSeat(this.me);
    if (seat && Math.hypot(seat.x - lead.pos.x, seat.y - lead.pos.y) > this.size * MIN_GAP) {
      this.pos = { ...seat };
      this.airborne = false;
      return;
    }
    const { x: [l, r], y: [, top] } = this.box ?? { x: [1, 99], y: [0, 24] };
    const x = clamp(lead.pos.x, l + 15, r - 15) + rand(-15, 15);
    // Not on out of the flock's room from beside its edge.
    this.joinOnWing({ x, y: rand(top - 14, top - 2) }, x < l + 10 ? 1 : x > r - 10 ? -1 : undefined);
  }

  /** The neighbor it has landed too near to, until it moves off (see lineUp). */
  private pressing: Bird | null = null;

  /**
   * In rows. Every fifth bird comes in late and lands too near a neighbor, which meets it with an open bill and a peck,
   * and moves along to its own place. One with no room left to sit stays on the wing as long as the row sits.
   */
  *lineUp(): Script {
    this.pressing = null;
    const until = this.world.time + rand(11, 14);
    const seat = this.rowSeat(this.me);
    const near = seat && (this.flock?.birds.indexOf(this.me) ?? 0) % 5 === 4 ? this.tooNear(seat) : null;
    if (near) {
      // Taken, so that two late ones don't go for the same gap.
      this.claim = near.at;
      const sits = () => near.mate.current === this.current && !near.mate.airborne && Math.hypot(near.mate.pos.x - near.at.x, near.mate.pos.y - near.at.y) < this.size;
      // In the air already, it hunts on until its neighbor sits.
      for (const late = this.world.time + 5; this.world.time < late && !sits(); ) yield* this.airborne ? this.hawk(1) : this.wait(0.1);
      if (sits()) {
        yield* this.flyTo(near.at);
        this.pressing = near.mate;
        yield* this.wait(rand(0.9, 1.2));
        this.pressing = null;
        this.claim = seat!;
        // Along the wood in small sideways steps, the feet never off it.
        const from = { ...this.pos };
        const steps = Math.ceil(Math.hypot(seat!.x - from.x, seat!.y - from.y));
        yield* this.tween(steps * 0.14, (t) => {
          this.pos = { x: from.x + (seat!.x - from.x) * t, y: from.y + (seat!.y - from.y) * t };
          this.pose.crouch = 0.25 * Math.abs(Math.sin(Math.PI * steps * t));
        });
        this.pose.crouch = 0;
      }
    }
    if (!(yield* this.toRow())) return yield* this.hawk(10);
    this.pose.facing = 1;
    while (this.world.time < until) {
      // Not one that left as the flock was turned off.
      const by = this.flock?.birds.find((b) => b instanceof Hirundinidae && b.pressing === this.me);
      if (by) yield* this.peckAt(by);
      else yield* this.wait(0.1);
    }
    yield* this.relax();
  }

  /** A place on the same wood as `seat`, too near a mate that sits beside it, with nobody on the way from there. */
  private tooNear(seat: Vec): { mate: Bird; at: Vec } | null {
    const far = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y) / this.size;
    const { world, flock } = this;
    const woods = world.habitat.perches.filter((q) => ROWS.includes(q.kind)).map((q) => world.seatsOn(q, 0.3));
    const wood = woods.find((spots) => spots.some((q) => far(q, seat) < 0.1)) ?? [];
    for (const mate of flock?.birds ?? []) {
      const c = mate.claim;
      if (mate === this.me || !c || far(c, seat) < 0.5 || far(c, seat) > 2 || !wood.some((q) => far(q, c) < 0.1)) continue;
      const clear = (q: Vec, to: Vec | null | undefined) => !to || (far(to, q) > 0.28 && far(to, q) + far(to, seat) > far(q, seat) + 0.1);
      // Clear of where every other bird sits now, is going, and has its seat.
      const at = wood.find((q) => Math.abs(far(q, c) - 0.34) < 0.05 && far(q, seat) < far(c, seat) && flock!.birds.every((b) => b === this.me || [b.claim, this.rowSeat(b), b.airborne ? null : b.pos].every((to) => clear(q, to))));
      if (at) return { mate, at };
    }
    return null;
  }

  /** Meets a bird that is `pressing` it with an open bill and quick pecks at it, until it moves off. */
  private *peckAt(by: Bird): Script {
    this.pose.facing = by.pos.x > this.pos.x ? 1 : -1;
    const rest = this.restingPose();
    const gape = { beakOpen: 1, pitch: rest.pitch - 0.15, neckExt: rest.neckExt + 0.2 };
    yield* this.poseTo(gape, 0.12);
    while (this.flock && by instanceof Hirundinidae && by.pressing === this.me && by.current === this.current) {
      yield* this.poseTo({ ...gape, beakOpen: 0.3, pitch: rest.pitch - 0.35, neckExt: rest.neckExt + 0.8 }, 0.08);
      yield* this.poseTo(gape, 0.14);
    }
    yield* this.relax(0.2);
    this.pose.facing = 1;
  }
}

export abstract class Tachycineta extends Hirundinidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Tachycineta',
    common: 'Glossy swallows',
    note: 'Iridescent blue or green above, clean white below, with only a shallow notch in the tail. Both western species nest in old woodpecker holes and nest boxes.',
  };

  static override look: Partial<Look> = { tailLength: 0.5, belly: '#f6f6f2', throat: '#f6f6f2' };
}

export class VioletGreenSwallow extends Tachycineta {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Tachycineta thalassina',
    common: 'Violet-green Swallow',
    note: 'Green back, violet rump, and white that wraps up over the eye and onto the flanks so the rump shows as two white patches. Feeds high over the Miller Peninsula clearings and the Gardiner bluffs from April to August. In fall migration, thousands gather in south-central Washington.',
  };

  // Quick, shallow beats between long glides [AAB-LH]; faster than a Tree Swallow's, and less gliding [AU].
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 12, flapRate: 9, flapDepth: 0.7, flapBurst: [4, 7], flapDuty: 0.5, cyclePeriod: 1.4, setWing: 0.1, fromBelow: 0.3 };
  static override ecology: Partial<Ecology> = {
    // Thousands gather in fall migration (BirdWeb); 30 is the most a flock draws (FLOCK_CAP).
    flockSize: 30, scenes: { beach: 3 },
    habitat: 'yard',
    call: 'chit-chit, tsip',
    song: 'tsip tseet tsip',
    presence: [0, 0, 1, 3, 3, 3, 3, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.13,
    body: '#3b8a5a',
    head: '#2f7a62',
    cap: '#2f7a62',
    wing: '#2b2f3a',
    tail: '#2b2f3a',
    beak: '#222222',
    legs: '#4a4038',
    rump: '#f6f6f2',
  };
  static override variants: Variants = {
    // Female: duller and browner above, with less white on the face.
    female: { body: '#4e6e58', head: '#566a5e', cap: '#566a5e' },
  };

  static override behaviors: BehaviorTable<VioletGreenSwallow> = {
    forage: {
      eats: { yard: ['skySwarm', 'wideSwarm'], beach: 'wideSwarm' },
      label: 'Hawk insects on the wing',
      roams: true,
      cue: 'Circles high over the trees, often higher than other swallows, or skims low over water and fields. Bursts of quick, shallow wingbeats between long glides look fluttery and a little off balance. It turns sharply after small flying insects. A Tree Swallow beats its wings more slowly and glides even more.',
    },
    feedTogether: {
      eats: { yard: ['skySwarm', 'wideSwarm'], beach: 'wideSwarm' },
      label: 'Hawk insects together',
      cue: 'A loose flock, sometimes several hundred birds, circles and twists after small flying insects, high over the trees or low over water and fields. Other swallows and swifts often join in.',
      feeding: true,
      flock: true,
      weight: 2,
    },
    sing: {
      label: 'Sing',
      cue: 'Before dawn the male flies back and forth in the dark over a small area, twisting this way and that, and repeats two or three slight notes: tsip tseet tsip.',
    },
  };

  protected override swoopSpeed = 1.3;

  /** Up to the insects high overhead, unless they are out of the flock's room. */
  protected override nearestFood(kinds: FoodKind[]): FoodKind | undefined {
    return kinds.find((k) => this.canReach(k)) ?? super.nearestFood(kinds);
  }

  /** In flight, over a small area [BENT]: erratic, back and forth, the notes over and over. */
  override *sing(): Script {
    const b = this.box;
    const over = { x: this.within(this.pos.x + this.inward * 14, 16), y: Math.min(b ? b.y[1] - 6 : Infinity, rand(20, 28)) };
    let t = 0;
    const notes = (dt: number) => {
      // A phrase of three notes, a fifth of a second each, every second or so.
      const was = t;
      t += dt;
      if (Math.floor(was / 1.2) !== Math.floor(t / 1.2) || !was) this.say(`♪ ${this.ecology.song}`, 1);
      const k = t % 1.2;
      this.pose.beakOpen = k < 0.6 && k % 0.2 < 0.12 ? 0.8 : 0;
    };
    for (let i = 0, side = this.inward; i < 7; i++, side = -side as 1 | -1)
      yield* this.alongside(this.flyTo({ x: over.x + side * rand(5, 9), y: over.y + rand(-3, 3) }, { land: false }), notes, { after: true });
    this.pose.beakOpen = 0;
    yield* this.toPerch();
    yield* this.relax();
  }
}

export class TreeSwallow extends Tachycineta {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Tachycineta bicolor',
    common: 'Tree Swallow',
    note: 'Glossy blue-green above, white below, with a white throat that stops at a clean dark cap and no white on the rump. The earliest swallow back, from March, perching on bare twigs and nest boxes in the yard. Gathers in flocks in late summer before migrating.',
  };

  // The most gliding of the three: a few quick beats, then a long sail with the wingtips lowered, in long curves [AAB-LH, BENT 386, 393].
  static override flight: Partial<FlightProfile> = { flapRate: 6, flapBurst: [3, 5], flapDuty: 0.35, cyclePeriod: 2, setWing: -0.12, fromBelow: 0.3, agility: 0.6 };
  static override ecology: Partial<Ecology> = { flockSize: 20, scenes: { beach: 2 },
    habitat: 'yard',
    call: 'chee-weet, chi-veet',
    song: 'liquid gurgling twitters, chee-ter-weet',
    presence: [0, 0, 2, 3, 3, 3, 2, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.13,
    body: '#2a5a86',
    head: '#244f78',
    cap: '#244f78',
    wing: '#1f2d3d',
    tail: '#1f2d3d',
    beak: '#222222',
    legs: '#4a4038',
  };
  static override variants: Variants = {
    // Juvenile: plain gray-brown above, with a faint gray-brown wash across the breast.
    juvenile: { body: '#6a6662', head: '#6a6662', cap: '#6a6662', wing: '#4e4a46', tail: '#4e4a46' },
  };

  static override behaviors: BehaviorTable<TreeSwallow> = {
    forage: {
      eats: 'wideSwarm',
      label: 'Hawk insects on the wing',
      roams: true,
      cue: 'Flies in long curves low over water or a meadow: a few quick flaps, then a long glide with the wingtips lowered, often right round a wide turn. It snaps up insects in the air, and glides more than any other swallow.',
    },
    feedTogether: {
      eats: 'wideSwarm',
      label: 'Hawk insects together',
      cue: 'Many birds gather at one swarm of insects, usually within 40 feet of the ground, each gliding through it in long curves with sudden twists and turns.',
      feeding: true,
      flock: true,
      weight: 2,
    },
    sing: {
      label: 'Sing',
      cue: 'A run of liquid, chirping notes, repeated over and over from a perch near the nest or in flight, starting well before sunrise.',
    },
  };

  protected override swing = 6;
  protected override sails = true;
}

export abstract class Hirundo extends Hirundinidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Hirundo',
    common: 'Barn swallows',
    note: 'Deeply forked tails with long outer streamers, built of mud on human structures. They fly lower and farther than the glossy swallows.',
  };

  static override look: Partial<Look> = { tailLength: 0.85, wingSpan: 2.1 };
}

export class BarnSwallow extends Hirundo {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Hirundo rustica',
    common: 'Barn Swallow',
    note: 'Steel-blue back, rusty throat and forehead, buff belly and a long, deeply forked tail. Skims the grass and the water within a few feet of the surface. Common April to September around Discovery Bay farms and the Gardiner bluffs.',
  };

  // About seven strong, smooth beats, the wingtips drawn back at the end of each, then two or three beats' time with the wings half folded [ML425539081, AAB-LH].
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, flapRate: 6.5, flapBurst: [6, 8], flapDuty: 0.75, cyclePeriod: 1.8, glide: 0.7, tipSweep: 0.6 };
  // 15-50 at one fence in late summer [HUT].
  static override ecology: Partial<Ecology> = { flockSize: 20, scenes: { beach: 3 },
    habitat: 'yard',
    call: 'kvick-kvick, witt-witt',
    song: 'a long, rambling twitter ending in a dry rattle',
    presence: [0, 0, 0, 3, 3, 3, 3, 3, 2, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.18,
    body: '#1f3f7a',
    belly: '#dc9a62',
    head: '#1f3f7a',
    cap: '#b5522b',
    throat: '#b5522b',
    band: '#1f3f7a',
    wing: '#17284a',
    tail: '#17284a',
    beak: '#222222',
    legs: '#4a4038',
  };
  static override variants: Variants = {
    // Female: paler buff underparts and shorter tail streamers.
    female: { belly: '#e8c8a8', tailLength: 0.6 },
  };

  static override behaviors: BehaviorTable<BarnSwallow> = {
    forage: {
      eats: 'lawnSwarm',
      label: 'Hawk insects on the wing',
      roams: true,
      cue: 'Skims low over the grass or water with strong, smooth wingbeats, the wingtips drawn back at the end of each, and short rests with the wings half folded. It swings left and right and turns sharply to catch flies in the air, usually one fairly large insect at a time.',
    },
    feedTogether: {
      eats: 'lawnSwarm',
      label: 'Hawk insects together',
      cue: 'The birds skim back and forth low over a field or water, lower than most swallows, each turning sharply after flies of its own.',
      feeding: true,
      flock: true,
      weight: 2,
    },
    sing: {
      label: 'Sing',
      cue: 'A long, soft twitter with a few harsh notes mixed in, from first light through the day.',
    },
  };

  protected override swoopSpeed = 1.2;
  protected override swing = 3;
  protected override skims = true;
}

// ================================================================== Parulidae

export abstract class Parulidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Parulidae',
    common: 'New World warblers',
    note: 'Small, thin-billed, restless insect-gleaners that work leaves and twig tips and rarely sit still. Mostly migrants here, with males in bright plumage from April to September.',
  };

  // Every one of them hovers, but only briefly, to take an insect off a leaf (research/birds/parulidae.md: AU).
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 8, power: 0.6, agility: 0.85, flapRate: 16, flapDuty: 0.6, cyclePeriod: 0.4, hover: 0.7 };
  static override ecology: Partial<Ecology> = { perches: ['twig', 'branch', 'shrub'] };
  static override look: Partial<Look> = { build: 0.4, beakShape: 'thin', beakLength: 0.5, tailLength: 0.55, headSize: 0.95 };

  static override behaviors: BehaviorTable<Parulidae> = {
    forage: {
      eats: 'leafBugs',
      label: 'Glean from twig tips',
      cue: 'Picks caterpillars and other insects off the leaves and buds, now and then hovering a moment to take one.',
    },
  };

  // Shares of its insects: the sources say only "often" or "sometimes", so the numbers are ours (research/birds/parulidae.md).
  /** Taken in a moment's hover. */
  protected hovers = 0.2;
  /** Of the others, taken hanging head down. */
  protected hangs = 0;
  /** Flights out after a flying insect instead, where its `eats` has some. */
  protected sallies = 0;
  /** Insects in one run. */
  protected stops = 6;
  /** Multiple of the usual pause between them. Under 1 is frantic, over 1 is deliberate. */
  protected pace = 1;

  override forage(): Script {
    return this.glean();
  }

  *glean(): Script {
    for (let i = 0; i < this.stops; i++) if (!(yield* this.nextInsect())) break;
    if (this.airborne) yield* this.toPerch();
    yield* this.relax();
  }

  /** One insect, in the air or off a leaf; in a flock, where every leaf may be taken, in the air then. False if there is none. */
  protected *nextInsect(): Script<boolean> {
    const flies = () => this.foodsHere(true)[0];
    const first = Math.random() < this.sallies ? flies() : undefined;
    if (!first) for (const kind of this.foodsHere(false)) {
      if (this.meal?.kind !== kind) this.feedOn(kind);
      if (yield* this.fromLeaf()) return true;
    }
    const fly = first ?? (this.flock?.on ? flies() : undefined);
    if (!fly) return false;
    if (this.meal?.kind !== fly) this.feedOn(fly);
    yield* this.dart();
    return true;
  }

  /** Its foods in the air (`onWing`) or on the leaves that it can get at here: the one it is after first, then the nearest. */
  private foodsHere(onWing: boolean): FoodKind[] {
    const all = this.foods.filter((k) => !FOODS[k].onWing === !onWing && this.canReach(k));
    const first = all.find((k) => k === this.meal?.kind) ?? this.nearestFood(all);
    return first ? [first, ...all.filter((k) => k !== first)] : [];
  }

  /** Whether it feeds with its feet there. */
  protected worksAt(feet: Vec): boolean {
    return this.world.leafy(feet.x, feet.y);
  }

  /** One insect off a leaf not far from the last, reaching down, out or up for it, hanging or in a hover. False if none is free. */
  protected *fromLeaf(hover = Math.random() < this.hovers): Script<boolean> {
    const hangs = !hover && Math.random() < this.hangs;
    const near = (feet: Vec) => Math.hypot(feet.x - this.pos.x, feet.y - this.pos.y) < this.size * 3;
    const upright = [...FROM_LIMB].sort(() => Math.random() - 0.5).map((reach) => ({ reach, hang: false }));
    const reaches = hangs ? [{ reach: { neck: 0.2, head: -0.8 }, hang: true }, ...upright] : upright;
    // Hovering, it has the length of its body under the leaf.
    const high = (at: Vec) => at.y > this.size * 1.1;
    const any = () => true;
    const tests: ((feet: Vec, at: Vec) => boolean)[] = hover ? [(feet, at) => near(feet) && high(at), (_, at) => high(at), near, any] : [near, any];
    for (const ok of tests)
      for (const { reach, hang } of reaches) {
        const at = this.pieceInReach(reach, hang, undefined, [(u, feet) => this.worksAt(feet) && ok(feet, u)]);
        if (!at) continue;
        if (hover && high(at)) yield* this.pickInHover(this.aimAt(at), this.feetFor(at, reach, false));
        else yield* this.reachFor(at, reach, { hang, hold: Infinity, flutter: true });
        yield* this.wait(0.1);
        if (hang) yield* this.poseTo({ rotation: 0 }, 0.18);
        yield* this.tossDown();
        yield* this.betweenBites();
        return true;
      }
    return false;
  }

  /** What it does before it moves on. */
  protected *betweenBites(): Script {
    yield* this.wait(rand(0.2, 0.5) * this.pace);
  }

  /** Out after a flying insect, a short way off to the side of it that has more room. */
  protected *dart(): Script {
    const { x: [lo, hi], y, spread = 0 } = this.meal!.site;
    const dir = this.pos.x < (lo + hi) / 2 ? 1 : -1;
    const x = clamp(this.pos.x + dir * rand(1.6, 4) * this.size, lo + rand(0, 3), hi - rand(0, 3));
    yield* this.snatch(this.aimAt(this.takeLead() ?? { x, y: y + rand(-1, 1) * spread }));
  }
}

export abstract class Leiothlypis extends Parulidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Leiothlypis',
    common: 'Plain-plumaged warblers',
    note: 'Drab, unstreaked olive warblers with almost nothing to see in the plumage. They work low brush and fine twigs, and the voice and the feeding height do most of the identifying.',
  };

  static override ecology: Partial<Ecology> = { perches: ['shrub', 'twig'] };
}

export class OrangeCrownedWarbler extends Leiothlypis {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Leiothlypis celata',
    common: 'Orange-crowned Warbler',
    note: 'Plain olive-yellow with faint breast streaks and a broken eye-ring; the orange crown is nearly always hidden. Among the first warblers back in April and common in salal and alder edge through the summer.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'a sharp, dry chip',
    song: 'a weak trill that fades and drops in pitch at the end',
    presence: [0, 0, 1, 3, 3, 3, 2, 2, 2, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.13,
    body: '#8a9a4a',
    belly: '#c4cc6e',
    head: '#8f9c58',
    eyeLine: '#4f5a2a',
    eyeRing: '#d8dc9a',
    wing: '#6f7d3a',
    tail: '#5f6c32',
    beak: '#5a5a4a',
    legs: '#5a5a4a',
  };

  static override behaviors: BehaviorTable<OrangeCrownedWarbler> = {
    forage: {
      eats: ['leafBugs', 'swarm', 'shadeSwarm'],
      label: 'Glean from twig tips',
      cue: 'Works mostly low, in bushes and small trees, often flicking its tail, and picks insects from leaves, buds and flowers. To reach a tip it leans far out, stretches up, or hangs head down under the spray. Now and then it hovers under a leaf or flies out after an insect.',
    },
    sing: {
      label: 'Sing',
      cue: 'The male sings a simple trill that speeds up and drops in pitch toward the end.',
    },
  };

  protected override hangs = 0.25;
  protected override sallies = 0.08;

  /** Often a flick of the tail. */
  protected override *betweenBites(): Script {
    if (Math.random() < 0.7) {
      yield* this.poseTo({ tailAngle: this.look.tailCock + 0.35 }, 0.06);
      yield* this.poseTo({ tailAngle: this.look.tailCock }, 0.08);
    }
    yield* super.betweenBites();
  }
}

export abstract class Setophaga extends Parulidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Setophaga',
    common: 'Wood-warblers',
    note: 'The largest warbler genus, mostly canopy feeders with white wing bars and white in the tail. Several species flutter out to catch insects in the air as well as gleaning them.',
  };

  static override look: Partial<Look> = { wingBar: '#f4f4f0' };

  protected override songPerches: PerchKind[] = ['treetop'];

  /** From the top of the tallest tree (research/birds/parulidae.md: BENT, AU). */
  override *sing(): Script {
    const tops = this.world.habitat.perches.filter((q) => q.kind === 'treetop').map((q) => q.y);
    yield* this.toPerchWhere((q) => q.y === Math.max(...tops), ['treetop']);
    yield* super.sing();
  }
}

export class YellowRumpedWarbler extends Setophaga {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Setophaga coronata',
    common: 'Yellow-rumped Warbler',
    note: 'Gray with a bright yellow rump, yellow flank patches and, in the western Audubon’s form, a yellow throat. The only warbler regular here in winter, in small numbers, and common in April and in autumn migration. In winter and on migration usually in flocks of its own kind, of 25 or more, sometimes hundreds.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'check (loud, flat)',
    song: 'a slow, weak warble that rises or falls at the end',
    // Winter flocks "sometimes containing 25 or more" (Bent); others of hundreds.
    flockSize: 25,
    presence: [1, 1, 2, 3, 3, 1, 0, 1, 3, 3, 2, 1],
  };

  static override look: Partial<Look> = {
    length: 0.14,
    body: '#6b7480',
    belly: '#e9e9e4',
    breast: '#3a3a40',
    throat: '#f2cf3a',
    head: '#6b7480',
    cap: '#6b7480',
    // Yellow on the rump and flanks; white tail spots that show when the tail opens.
    rump: '#f2cf3a',
    sides: '#f2cf3a',
    wing: '#3a3d44',
    tail: '#3a3a40',
    tailCorners: '#f4f4f0',
    beak: '#222222',
    legs: '#222222',
  };
  static override variants: Variants = {
    // Female: browner gray above with less black on the breast.
    female: { body: '#7a7468', head: '#7a7468', cap: '#7a7468', breast: '#6a6660' },
  };

  static override behaviors: BehaviorTable<YellowRumpedWarbler> = {
    forage: {
      eats: 'swarm',
      label: 'Flycatch from a perch',
      cue: 'Sits on an open perch with its head turning, then darts out after a flying insect, snaps it up and lands again, sometimes after catching a second one on the way. The tail spreads on the turn to show its white spots, and the yellow rump shows as it flies away. It often feeds this way.',
    },
    glean: {
      eats: ['leafBugs', 'treeBugs', 'swarm', 'shadeSwarm'],
      label: 'Glean from twig tips',
      feeding: true,
      cue: 'Works the twigs and outer leaves for caterpillars and other insects, a little less hurried than most warblers. Sometimes it hovers for a moment to pick one off a leaf, or darts out after one in the air. It also feeds on the ground and clings to trunks.',
      weight: 2,
    },
    pluckFruit: {
      eats: 'berries',
      label: 'Swallow berries',
      feeding: true,
      cue: 'Perches in a berry bush and swallows one berry after another. It can digest the wax on some of them, which no other warbler does, so it can winter farther north.',
    },
    feedTogether: {
      eats: ['treeBugs', 'shadeSwarm', 'swarm'],
      label: 'Move through the trees together',
      cue: 'In winter and on migration a flock, nearly all of its own kind, streams from tree to tree. The birds spread out to pick insects off the leaves and dart out after flying ones, calling check as they go.',
      feeding: true,
      flock: true,
    },
    sing: {
      label: 'Sing',
      cue: 'The male sings a slow, weak warble that rises or falls at the end, from the top of a tall conifer, often staying on the one perch for a long time.',
    },
  };

  protected override pace = 1.5;
  protected override sallies = 0.15;
  // Not to a corner of the shrub where a few berries are for the whole flock.
  protected override piecesEach = 0.5;
  protected override rowsDeep = 3;

  override *forage(): Script {
    const { x } = this.world.site('swarm')!;
    const open = (q: Vec) => !this.world.leafy(q.x, q.y) && Math.abs(q.x - (x[0] + x[1]) / 2) < 22;
    yield* this.toPerchWhere(open, ['branch', 'treetop', 'post']);
    for (let i = 0; i < 3; i++) {
      const home = { ...this.pos };
      yield* this.lookAround(rand(0.8, 1.6));
      yield* this.dart();
      if (Math.random() < 0.3) yield* this.dart();
      // To another perch if a flockmate has taken it.
      const to = this.clearOf(home, 0.3) ? home : (this.findPerch(undefined, 'near') ?? home);
      this.claim = to;
      // The tail spread as it turns back.
      let t = 0;
      yield* this.alongside(this.flyTo(to), (dt) => {
        t += dt;
        this.pose.tailFan = clamp(Math.min(t * 8, (0.9 - t) * 4), 0, 1);
      });
      yield* this.relax();
    }
  }

  /** One berry after another, in among the leaves of the shrub; fewer each in a flock, so that there are some for all. */
  *pluckFruit(): Script {
    yield* this.swallowFruit({ neck: 1.1, head: -0.5, pitch: 0.5 }, this.flock?.on ? 2 : 4, { ok: (_, feet) => this.world.leafy(feet.x, feet.y) });
  }

  /** From tree to tree, off the leaves or in the air. */
  override *feedTogether(): Script {
    this.feedOn('treeBugs');
    yield* this.treeToTree(() => this.nextInsect());
  }

  /** Back to a twig from an insect in the air, before it goes on. */
  override *nextInsect(): Script<boolean> {
    const fed = yield* super.nextInsect();
    if (this.airborne) yield* this.toPerch(['branch', 'twig', 'treetop', 'roost', 'shrub'], 'any');
    return fed;
  }
}

export class TownsendsWarbler extends Setophaga {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Setophaga townsendi',
    common: "Townsend's Warbler",
    note: 'Black throat and ear patch on a bright yellow face, with olive back and streaked flanks. Feeds in the tops of the firs; most often seen in migration in April to May and again in August and September, a few in winter.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    perches: ['treetop', 'branch', 'twig'],
    call: 'a sharp, high chip',
    song: 'weezy weezy weezy tseet, wheezing and rising',
    presence: [1, 0, 0, 2, 2, 1, 1, 2, 2, 1, 0, 1],
  };

  static override look: Partial<Look> = {
    length: 0.12,
    body: '#7f8a3a',
    belly: '#f4f0d0',
    breast: '#f2d83a',
    head: '#f2d83a',
    cap: '#161616',
    throat: '#161616',
    eyeLine: '#161616',
    wing: '#3a3d44',
    tail: '#3a3d44',
    // White outer tail feathers that show in flight [BW].
    tailEdge: '#f4f4f0',
    tailEdgeHides: true,
    beak: '#222222',
    legs: '#222222',
  };
  static override variants: Variants = {
    // Female: a yellow throat and an olive, not black, cheek patch and crown.
    female: { throat: '#f2d83a', cap: '#4a5030', eyeLine: '#4a5030' },
  };

  static override behaviors: BehaviorTable<TownsendsWarbler> = {
    forage: {
      eats: ['treeBugs', 'skySwarm'],
      label: 'Glean high in the firs',
      cue: 'Hurries through the tops of the firs, working at the tips of the branches for caterpillars and other insects, often hovering a moment to pick one off the needles. It rarely stops long before it moves on, and sometimes it flies out after an insect.',
    },
    sing: {
      label: 'Sing',
      cue: 'The male sings from high in a conifer: a rising series, the first wheezy phrase given three or four times, then a different ending.',
    },
  };

  protected override hovers = 0.4;
  protected override sallies = 0.1;
  protected override stops = 7;
  protected override pace = 0.5;

  /** In the upper half of the fir. */
  protected override worksAt(feet: Vec): boolean {
    return super.worksAt(feet) && feet.y > 22 && feet.x < STAGE.width / 2;
  }

  /** Back to the very top of the fir, and on from there. */
  protected override *dart(): Script {
    yield* super.dart();
    yield* this.toPerchWhere((q) => q.x < STAGE.width / 4, ['treetop']);
  }
}

export class BlackThroatedGrayWarbler extends Setophaga {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Setophaga nigrescens',
    common: 'Black-throated Gray Warbler',
    note: 'Crisp black, white and gray: black crown and cheek, white eyebrow, black throat, with a small yellow spot in front of the eye. Slower and more deliberate than other warblers, in mixed alder and fir from late April to August.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'a soft, flat tsip',
    song: 'weezy weezy weezy weezy-tee, buzzy and even',
    presence: [0, 0, 0, 2, 3, 3, 3, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.13,
    body: '#6f7780',
    belly: '#f4f4f2',
    head: '#f0f0ec',
    cap: '#161616',
    throat: '#161616',
    eyeLine: '#161616',
    wing: '#3f444b',
    tail: '#3f444b',
    beak: '#222222',
    legs: '#222222',
  };
  static override variants: Variants = {
    // Female: a white throat and a grayer crown.
    female: { throat: '#f0f0ec', cap: '#3a3a3a' },
  };

  static override behaviors: BehaviorTable<BlackThroatedGrayWarbler> = {
    forage: {
      eats: ['treeBugs', 'shadeSwarm'],
      label: 'Glean along the limbs',
      cue: 'Works methodically along the limbs of oaks and firs in slow hops, looking around, then leaning over to look under a leaf or reaching up to the twigs above for green caterpillars. Now and then it hovers for a moment or flies out after an insect.',
    },
    sing: {
      label: 'Sing',
      cue: 'The male sings from the top of a tree, over and over without moving: a series of buzzes that rises, then falls.',
    },
  };

  protected override hovers = 0.12;
  protected override sallies = 0.12;
  protected override pace = 2;

  /** On the wood of the leafy tree, not in the twigs, with a look around before it reaches out. */
  protected override *fromLeaf(hover = Math.random() < this.hovers): Script<boolean> {
    if (hover) return yield* super.fromLeaf(true);
    const had = this.taken;
    yield* this.alongLimbs(1, () => this.lookAround(rand(0.5, 1)));
    yield* this.betweenBites();
    return this.taken > had;
  }

  protected override worksAt(feet: Vec): boolean {
    return super.worksAt(feet) && feet.x > STAGE.width / 2;
  }
}

export abstract class Cardellina extends Parulidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Cardellina',
    common: 'Hooded warblers',
    note: 'Bright yellow warblers with a plain face and a black cap or hood. They keep the tail in constant motion.',
  };

  static override behaviors: BehaviorTable<Cardellina> = {
    tailWag: {
      label: 'Wag the tail',
      cue: 'As it hops from twig to twig it often jerks its longish tail up and waves it from side to side or around. The tail and the constant hopping help tell it from other small yellow birds.',
    },
  };

  /** A place among the leaves of the shrub, a hop from here if there is one. */
  private seatInside(): Vec | undefined {
    const bush = this.world.habitat.perches.find((q) => q.kind === 'shrub');
    const off = (q: Vec) => Math.hypot(q.x - this.pos.x, q.y - this.pos.y) / this.size;
    const seats = bush ? this.world.seatsOn(bush, this.size * 0.5, true, this.size).filter((q) => q.y > 2 && off(q) > 0.6 && this.inBox(q) && this.clearOf(q)) : [];
    const near = seats.filter((q) => off(q) < 1.6);
    return near.length ? near[Math.floor(Math.random() * near.length)] : seats.sort((a, b) => off(a) - off(b))[0];
  }

  /** Into the shrub, or on to another place in it: a hop, or a flight from farther off. */
  protected *hopInside(): Script {
    const seat = this.seatInside();
    if (!seat) return yield* this.toPerch(['shrub']);
    this.claim = seat;
    if (this.airborne || Math.hypot(seat.x - this.pos.x, seat.y - this.pos.y) > this.size * 1.6) yield* this.flyTo(seat);
    else yield* this.clamber(seat, true);
  }

  *tailWag(): Script {
    yield* this.hopInside();
    for (let i = 0; i < 8; i++) {
      yield* this.hopInside();
      yield* this.jerkTail();
      yield* this.wait(rand(0.1, 0.4));
    }
    yield* this.relax();
  }

  /** The tail jerked up, then waved from side to side on the way down. */
  protected *jerkTail(): Script {
    yield* this.poseTo({ tailAngle: 1.1 }, 0.1);
    yield* this.poseTo({ tailAngle: 0.6, tailSway: 0.9 }, 0.12);
    yield* this.poseTo({ tailAngle: 0.2, tailSway: -0.9 }, 0.16);
    yield* this.poseTo({ tailAngle: this.look.tailCock, tailSway: 0 }, 0.1);
  }

  protected override *betweenBites(): Script {
    if (Math.random() < 0.6) yield* this.jerkTail();
    yield* super.betweenBites();
  }
}

export class WilsonsWarbler extends Cardellina {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Cardellina pusilla',
    common: "Wilson's Warbler",
    note: 'A small, yellow-faced warbler with a round black cap like a tiny beret and no wing bars. A shrub-layer bird in alder and willow thickets, common May to August and heard before it is seen.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    perches: ['shrub', 'twig'],
    call: 'a flat, nasal timp',
    song: 'chi-chi-chi-chi-chi-chi, a fast chatter that drops at the end',
    presence: [0, 0, 0, 2, 3, 3, 3, 2, 2, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.11,
    body: '#8ba33a',
    belly: '#f2dd3a',
    head: '#f2dd3a',
    cap: '#111111',
    wing: '#6f8530',
    tail: '#6f8530',
    beak: '#7a6a4a',
    legs: '#b48a6a',
  };
  static override variants: Variants = {
    // Female: the cap a little duller; in the race that breeds in western Washington it is dark black too [BW].
    female: { cap: '#2a2c18' },
  };

  static override behaviors: BehaviorTable<WilsonsWarbler> = {
    forage: {
      eats: ['leafBugs', 'swarm'],
      label: 'Glean in the bushes',
      cue: 'Hops quickly through low bushes, seldom more than ten feet up, picking insects off leaves and twigs, with a jerk of the tail between. It flutters up to snatch one from under a leaf, hovering for a moment, and often darts out after a flying insect.',
    },
    sing: {
      label: 'Sing',
      cue: 'The male sings a fast chatter that drops in pitch in the second half, mostly from inside the bushes; he does not look for an open perch.',
    },
  };

  protected override hovers = 0.3;
  protected override sallies = 0.3;
  // The most frantic of the group: barely a pause.
  protected override pace = 0.4;

  /** Low in the shrub, up to ten feet. */
  protected override worksAt(feet: Vec): boolean {
    return super.worksAt(feet) && feet.y < 12;
  }

  /** From in among the leaves of the shrub. */
  override *sing(): Script {
    yield* this.hopInside();
    yield* this.singHere();
  }
}

export abstract class Geothlypis extends Parulidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Geothlypis',
    common: 'Yellowthroats',
    note: 'Marsh and thicket warblers that keep close to the ground in dense cover. Males come up onto a tall stalk to sing.',
  };

  static override behaviors: BehaviorTable<Geothlypis> = {
    forage: {
      eats: 'stemBugs',
      label: 'Glean low',
      cue: 'Works low through grass, weeds and wet thickets, mostly out of sight, hopping and picking insects off leaves and stems near the ground, now and then hovering a moment to take one.',
    },
    popUp: {
      label: 'Pop up and sing',
      cue: 'Skulks in the low cover, then comes up to the top of a tall stalk or twig to sing, and soon drops back out of sight. Now and then he sings in flight instead, rising well above the cover with a burst of call notes and garbled song, then dropping silently back in. The rough call note often gives him away.',
    },
  };

  static override ecology: Partial<Ecology> = { perches: ['shrub', 'post'] };
  protected override pace = 0.8;

  /** In among the stems of the stand: from leaf to leaf in short hops, then up for a moment's hover at a top leaf, and back in. */
  override *glean(): Script {
    const reach = { pitch: this.restingPose().pitch + 0.1, neck: 0.7, head: 0.2 };
    const leaves = this.world.food.find((f) => f.kind === 'stemBugs')?.units ?? [];
    const free = (top: boolean) => leaves.filter((u) => !u.gone && u.y > 6 === top);
    const pick = <V>(list: V[]): V | undefined => list[Math.floor(Math.random() * list.length)];
    // The one it saw, or any low one; then each a hop or so from the last.
    const seen = this.pieceInReach(reach);
    let at = seen && seen.y < 6 ? seen : pick(free(false));
    if (!at) return yield* super.glean();
    for (let i = 0; i < 7 && at; i++) {
      yield* this.reachFor(at, reach, { hold: 0.5 });
      yield* this.poseTo({ ...this.restingPose(), tailAngle: this.look.tailCock + 0.5 }, 0.12);
      yield* this.wait(rand(0.3, 0.7) * this.pace);
      if (i === 3) {
        // A top leaf a little way off, so it is already facing it when it gets there.
        const from = this.pos.x;
        yield* this.hoverAt(pick(free(true).filter((u) => Math.abs(u.x - from) > this.size * 0.7))!);
      }
      const x = this.pos.x;
      const near = free(false).filter((u) => Math.abs(u.x - x) > 1 && Math.abs(u.x - x) < 5);
      at = pick(near.length ? near : free(false));
    }
    yield* this.relax();
  }

  /** Up out of the cover to hover a moment at `leaf`, take what is on it, and drop back in. */
  private *hoverAt(leaf: Vec): Script {
    const side = leaf.x > this.pos.x ? 1 : -1;
    this.pose.facing = side;
    yield* this.flyTo({ x: leaf.x - side * this.size * 0.55, y: leaf.y + 0.6 }, { land: false });
    this.aimAt(leaf);
    // In to the leaf, then the bill at it for a moment.
    for (const secs of [0.25, 0.25, 0.4]) {
      const bill = this.billTip();
      yield* this.hoverFor(secs, { aim: -0.5, drift: { x: leaf.x - bill.x, y: leaf.y - bill.y } });
    }
    this.take(0.6, leaf);
    yield* this.hoverFor(0.2, { aim: -0.2 });
    yield* this.dropIn(leaf.x - side * 3);
  }

  /** Down into the cover at x, on a stem low among the leaves, out of sight. */
  private dropIn(x: number): Script<boolean> {
    return this.flyTo({ x, y: 1.4 }, { glide: true });
  }

  *popUp(): Script {
    const stalk = STAND.stalks[Math.floor(Math.random() * STAND.stalks.length)];
    const under = { x: stalk.x + 0.2, y: 1.4 };
    const hidden = this.pos.x > STAND.x[0] && this.pos.x < STAND.x[1] && this.pos.y < 3 && !this.airborne;
    const start = { x: stalk.x - rand(3, 4), y: 1.4 };
    if (hidden) yield* this.clamber(start);
    else yield* this.flyTo(start);
    yield* this.lookAround(0.7);
    // The rough call from inside the cover, a few times.
    for (let i = 0; i < 3; i++) {
      this.say('tchep!', 0.5);
      yield* this.poseTo({ beakOpen: 0.8 }, 0.06);
      yield* this.wait(0.3);
      yield* this.poseTo({ beakOpen: 0 }, 0.08);
      yield* this.wait(0.18);
    }
    // Up the stalk in hops to its top, a song, and back down in.
    yield* this.clamber(under);
    for (let i = 1; i <= 4; i++) {
      yield* this.clamber({ x: under.x + ((stalk.x - under.x) * i) / 4, y: under.y + ((stalk.y - under.y) * i) / 4 });
      yield* this.wait(0.08);
    }
    yield* this.poseTo({ pitch: this.restingPose().pitch + 0.25, neck: 1.2, head: 0.3 }, 0.2);
    yield* this.phrases(2, 2, 0.6);
    // Back in on the side of the stand away from the middle, with room to swing over it in the flight song.
    const over = stalk.x < 25 ? 1 : -1;
    const back = stalk.x - over * 1.5;
    yield* this.dropIn(back);
    yield* this.relax();
    yield* this.wait(rand(1, 1.6));
    // The flight song: up from the cover singing, the song over at the top, then a silent drop back into the stand.
    // Call notes as it climbs in an arc, then a burst of song as it hangs at the top.
    this.pose.facing = over;
    let t = 0;
    const sing = (rate: number) => (dt: number) => void (this.pose.beakOpen = Math.sin((t += dt * rate * Math.PI * 2)) > 0 ? 1 : 0.2);
    this.say('♪ tchep, tchep, tchep', 1.6);
    yield* this.alongside(this.flyTo({ x: back + over * 4, y: STAND.h + 9 }, { land: false, speed: 0.7 }), sing(3), { after: true });
    yield* this.alongside(this.flyTo({ x: back + over * 5.5, y: STAND.h + 18 }, { land: false, speed: 0.7 }), sing(3), { after: true });
    this.say('♪♪♪ wichity-tchep-wich-wichity-tchep!', 1);
    yield* this.alongside(this.hoverFor(1), sing(7), { after: true });
    this.pose.beakOpen = 0;
    yield* this.dropIn(this.pos.x);
    yield* this.relax();
    yield* this.wait(0.8);
  }
}

export class CommonYellowthroat extends Geothlypis {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Geothlypis trichas',
    common: 'Common Yellowthroat',
    note: 'Males wear a black bandit mask with a white border above it, over a bright yellow throat; females are plain olive with a yellow throat and no mask. In wet thickets and tall grass near Gardiner and Discovery Bay from early April to late September.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'a dry, husky tchep',
    song: 'wichity-wichity-wichity-wich',
    presence: [0, 0, 0, 2, 3, 3, 3, 3, 2, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.12,
    body: '#7a7f3a',
    belly: '#e8e0c0',
    breast: '#f2d83a',
    throat: '#f2d83a',
    head: '#7a7f3a',
    mask: '#111111',
    maskEdge: '#f0f0ec',
    wing: '#5f6430',
    tail: '#5f6430',
    beak: '#222222',
    legs: '#b48a6a',
  };
  static override variants: Variants = {
    // Female: no black mask; a plain olive face and a duller yellow throat.
    female: { mask: undefined, maskEdge: undefined, throat: '#e8d860', breast: '#e8d860' },
    // Juvenile: like the female, without the yellow throat (BirdWeb).
    juvenile: { mask: undefined, maskEdge: undefined, throat: '#cdc49a', breast: '#cdc49a' },
  };
}

// ============================================================== Cardinalidae

export abstract class Cardinalidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Cardinalidae',
    common: 'Cardinals, tanagers and grosbeaks',
    note: 'Heavy-billed, brightly colored songbirds. The males are among the most colorful summer birds in the Pacific Northwest, and both sexes eat fruit as well as insects and seeds.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, power: 0.65, agility: 0.6, flapRate: 12, flapDuty: 0.7, cyclePeriod: 0.5 };
  static override look: Partial<Look> = { build: 0.6, beakShape: 'stout', beakLength: 0.7, tailLength: 0.6 };

  static override behaviors: BehaviorTable<Cardinalidae> = {
    forage: {
      eats: 'grassBugs',
      label: 'Hop and pick insects',
      cue: 'Comes down into low growth or onto the ground to pick off grasshoppers and other insects.',
    },
    pluckFruit: {
      eats: 'berries',
      label: 'Pluck a berry',
      feeding: true,
      cue: 'Reaches out from a perch, picks a berry and eats it.',
    },
  };

  /** Share of the berries it picks in a short hover (a bird that can: `flight.hover`). */
  protected hoverPicks = 0;

  *pluckFruit(): Script {
    // In among the leaves of the shrub, beside a berry, and reach out for it.
    yield* this.swallowFruit({ neck: 1.1, head: -0.5, pitch: 0.5 }, 3, { hover: this.hoverPicks, ok: (_, feet) => this.world.leafy(feet.x, feet.y) });
  }

  /** From one seed head to another, a few seeds cracked at each. */
  *crackSeed(): Script {
    for (let i = 0; i < 2; i++) if (!(yield* this.orWait(() => this.atSeedHead()))) break;
    yield* this.relax();
  }
}

export abstract class Piranga extends Cardinalidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Piranga',
    common: 'Tanagers',
    note: 'Slow, deliberate canopy birds. They sit still between moves through the treetops and are easily overlooked until one calls.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 12, power: 0.75, flapRate: 13, flapDuty: 0.9, hover: 0.3 };
  static override ecology: Partial<Ecology> = { perches: ['treetop', 'branch'] };

  static override behaviors: BehaviorTable<Piranga> = {
    forage: {
      eats: ['treeBugs', 'swarm'],
      label: 'Work along the canopy',
      cue: 'Works through the treetops slowly and deliberately. It sits still, turning only its head from side to side, then picks an insect from the leaves and moves on along the canopy. Now and then it flies out to catch one in the air.',
    },
    pluckFruit: {
      eats: 'berries',
      label: 'Pluck a berry',
      feeding: true,
      cue: 'Reaches from a perch and picks a berry with its stout bill, or takes one in a short hover. It eats mostly insects while nesting and more fruit later in the year.',
    },
  };

  protected override hoverPicks = 0.4;

  override forage(): Script {
    return this.canopyCreep();
  }

  /** Insects off the leaves with a long still look round before each, and now and then one caught in the air (research/birds/cardinalidae.md: AAB-LH, AU). */
  *canopyCreep(): Script {
    yield* this.alongLimbs(4, () => this.turnHead(), 3);
    if (Math.random() < 0.4) {
      const perch = { ...this.pos };
      yield* this.turnHead();
      this.feedOn('swarm');
      yield* this.strikeAt(this.preySpot(perch), { speed: 1, hold: 0.5 });
      yield* this.flyTo(perch, { ease: true });
    }
    yield* this.relax();
  }

  /** Quite still but for the head, turned slowly to one side and the other. */
  protected *turnHead(): Script {
    yield* this.relax();
    for (const to of [1.1, 0, 2.3, 0.9, 0]) {
      yield* this.poseTo({ headTurn: to }, 0.25);
      yield* this.wait(rand(0.3, 0.6));
    }
  }
}

export class WesternTanager extends Piranga {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Piranga ludoviciana',
    common: 'Western Tanager',
    note: 'Males have a red face, yellow body, black back and wings, and two wing bars. Females are olive-yellow with wing bars. Arrives in May and sings from the tops of the firs through July.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'pit-ick, pit-er-ick',
    song: 'a hoarse, robin-like phrase, pirrit-pit-ter-it, rising and falling',
    presence: [0, 0, 0, 1, 3, 3, 3, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.18,
    body: '#1d1d1d',
    belly: '#f2d83a',
    breast: '#f2d83a',
    head: '#d8332a',
    throat: '#d8332a',
    wing: '#1d1d1d',
    wingBar: '#f2e8a8',
    tail: '#1d1d1d',
    beak: '#d8c06a',
    legs: '#444444',
  };
  static override variants: Variants = {
    // Female: olive-yellow with gray-olive wings; no red or black.
    female: { body: '#7a7a3a', head: '#c8c040', throat: '#d8d040', breast: '#d8d050', belly: '#e0d860', wing: '#4a4a3a', tail: '#4a4a3a' },
  };
}

export abstract class Pheucticus extends Cardinalidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Pheucticus',
    common: 'Grosbeaks',
    note: 'Big, thick-billed songbirds that crush hard seeds and also take insects and fruit. The bill is the tool for it and the shape to look for.',
  };

  static override look: Partial<Look> = { beakLength: 0.5, headSize: 1.15 };
  protected override picksAtFeet = false;

  static override behaviors: BehaviorTable<Pheucticus> = {
    forage: {
      eats: ['treeBugs', 'leafBugs'],
      label: 'Hop and pick insects',
      cue: 'Hops along the branches through the leaves of trees and shrubs, picking off caterpillars, beetles and other insects. Sometimes it comes down to low growth or the ground.',
    },
    pluckFruit: {
      eats: 'berries',
      label: 'Pluck a berry',
      feeding: true,
      cue: 'Reaches from a perch and picks a berry with its short, thick bill. After nesting it often goes where there are many berries.',
    },
    crackSeed: {
      eats: 'seedHeads',
      label: 'Crack a seed',
      feeding: true,
      cue: 'Cracks a seed in its short, thick bill and eats the kernel.',
    },
    songFlight: {
      label: 'Sing in flight',
      cue: 'The male flutters up several feet from a perch with his wings and tail spread, singing nearly without a break for 8 to 10 seconds, then lands on the same perch.',
    },
  };

  /** Up among the leaves of the tree, then of the shrub under it, or the other way round if it saw an insect there. */
  override *forage(): Script {
    const low = this.meal?.kind === 'leafBugs' && !!this.takeLead();
    if (low) yield* this.throughShrub();
    yield* this.alongLimbs(3, () => this.lookAround(rand(0.2, 0.6)));
    if (!low) yield* this.throughShrub();
    yield* this.relax();
  }

  /** Two insects off the leaves of the shrub, hopping up through it. */
  private *throughShrub(): Script {
    if (this.meal?.kind !== 'leafBugs') this.feedOn('leafBugs');
    const reach = { neck: 1.1, head: -0.3, pitch: 0.5 };
    const inShrub = (_: Vec, feet: Vec) => this.world.leafy(feet.x, feet.y) && feet.x < 60;
    for (let i = 0; i < 2; i++) {
      const bug = this.pieceInReach(reach, false, undefined, [inShrub]);
      if (!bug) break;
      yield* this.reachFor(bug, reach, { hold: Infinity, flutter: true });
      yield* this.wait(0.15);
      yield* this.tossDown();
      yield* this.lookAround(rand(0.3, 0.7));
    }
  }

  /** One slow loop up off a perch and back to it in 8 to 10 s [AAB-LH], tail spread, the bill hardly ever shut. */
  *songFlight(): Script {
    const [out, up] = [this.size * 1.2, this.size * 2];
    // With room for the loop on both sides.
    yield* this.toPerchWhere((q) => q.x > out + 3 && q.x < STAGE.width - out - 3, ['treetop', 'branch']);
    const perch = { ...this.pos };
    const dir = this.inward;
    const secs = rand(7.8, 9);
    const loop = (k: number) => ({ x: perch.x + dir * out * Math.sin(TAU * k), y: perch.y + (up / 2) * (1 - Math.cos(TAU * k)) });
    yield* this.takeOff(loop(0.1));
    const from = { ...this.pos };
    let said = 0;
    yield* this.flyAlong(secs, (k) => {
      // From where the takeoff left it, eased onto the loop.
      const at = loop(0.95 * k), left = Math.max(0, 1 - k * 12);
      return { x: at.x + (from.x - perch.x) * left, y: at.y + (from.y - perch.y) * left };
    }, { each: (k) => {
      Object.assign(this.pose, { tailFan: Math.min(1, k * 12), pitch: 0.3, beakOpen: 0.55 + 0.45 * Math.sin(k * secs * TAU * 3) });
      if (k * secs > said * 2.6) {
        this.say(`♪ ${this.ecology.song}`, 2.4);
        said++;
      }
    } });
    this.pose.beakOpen = 0;
    yield* this.flyTo(perch, { speed: 0.4, ease: true, hold: { tailFan: 0 } });
    yield* this.relax();
  }
}

export class BlackHeadedGrosbeak extends Pheucticus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Pheucticus melanocephalus',
    common: 'Black-headed Grosbeak',
    note: 'Males are orange and black with white wing patches and a short, thick, pale bill; females are streaked brown with a white eyebrow. Arrives in May and sings from deciduous trees in the yard until August.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 10 };
  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'pik (sharp and squeaky)',
    song: 'a long, rich, robin-like warble, faster and more slurred than a robin’s',
    presence: [0, 0, 0, 2, 3, 3, 3, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.21,
    body: '#c8661f',
    belly: '#e5a23a',
    head: '#1a1a1a',
    cap: '#1a1a1a',
    wing: '#1a1a1a',
    // The white patch of the open wing, two bars of it on the folded one; yellow under the wing (BW).
    wingTip: '#1a1a1a',
    flightFeathers: '#ffffff',
    underwing: '#e8c832',
    wingBar: '#ffffff',
    tail: '#1a1a1a',
    beak: '#a8a090',
    legs: '#6a6a6a',
  };
  static override variants: Variants = {
    // Female: brown with a striped head and a buff breast.
    female: { head: '#4a3a2a', cap: '#3a2a1e', eyeLine: '#f6f2ea', body: '#7a5a3a', belly: '#e8c890', wing: '#4a3a2a', wingTip: undefined, flightFeathers: undefined, tail: '#4a3a2a' },
  };
}

// ======================================================== Empidonax and Contopus

/** An open wing held as near to a folded one as it is drawn. */
const SHUT = { flap: -0.12, sweep: 1 };

export abstract class Empidonax extends Tyrannidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Empidonax',
    common: 'Empidonax flycatchers',
    note: 'Small olive flycatchers with eye-rings and pale wing bars that are famously hard to tell apart by plumage. Voice, habitat and habits do it instead.',
  };

  static override ecology: Partial<Ecology> = { perches: ['branch', 'twig'] };

  static override behaviors: BehaviorTable<Empidonax> = {
    tailFlick: {
      // A twitch of wings and tail together, 0.03 to 0.07 s, three or four in a row after landing and then one now and
      // then: one bird filmed (research/birds/tyrannidae.md, ML201785521).
      label: 'Flick the tail',
      cue: 'Perched upright in the shade, it flicks its tail often, the wings twitching with it: a few quick flicks as it lands, then one now and then. A phoebe dips its tail smoothly instead.',
    },
  };

  *tailFlick(): Script {
    const at = { ...this.pos };
    yield* this.toPerch();
    // On its perch already, it hops to another, to land.
    if (Math.hypot(at.x - this.pos.x, at.y - this.pos.y) < 0.5) yield* this.flyTo(this.findPerch(undefined, 'near') ?? at);
    yield* this.landed();
    for (let i = 0; i < 4; i++) {
      yield* this.wait(rand(0.5, 1.3));
      yield* this.flick();
    }
    yield* this.relax();
  }

  /** Wings and tail twitch together. */
  private *flick(): Script {
    // The wings only part way out, swept back beside the tail, and shut again: the tail moves more than they do.
    const p = this.pose, was = { flap: p.flap, sweep: p.sweep };
    Object.assign(p, { wings: 'open', ...SHUT });
    yield* this.poseTo({ tailAngle: this.look.tailCock + 0.5, flap: -0.3, sweep: 0.7 }, 0.05);
    yield* this.poseTo({ tailAngle: this.look.tailCock, ...SHUT }, 0.05);
    Object.assign(p, { wings: 'folded', ...was });
  }

  protected override *landed(): Script {
    yield* this.relax(0.1);
    for (let i = 0; i < 3; i++) {
      yield* this.flick();
      yield* this.wait(0.06);
    }
  }
}

export class WesternFlycatcher extends Empidonax {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Empidonax difficilis',
    common: 'Western Flycatcher',
    note: 'Olive-brown with yellowish underparts, a teardrop eye-ring and two buffy wing bars. A shade bird of mossy alder and fir, giving a rising suweet from May to August. Splits into Pacific-slope and Cordilleran; Pacific-slope is the local one.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    // Inside the oak, not out on the bare snag's limb.
    perches: ['twig', 'roost'],
    call: 'suweet (thin, rising)',
    song: 'pseet, ptsick, seet',
    presence: [0, 0, 0, 1, 3, 3, 3, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.15,
    body: '#7d7a45',
    belly: '#e6d97a',
    breast: '#b0a85a',
    throat: '#e6d97a',
    head: '#716f40',
    eyeRing: '#f0efe0',
    wingBar: '#d9d6b8',
    wing: '#5c5a34',
    tail: '#5c5a34',
    beak: '#5a4a3a',
    legs: '#333333',
  };

  // Half of its flights go 1 to 3 m, 2.7% end on the same spot, and 40% take prey off a leaf or twig, mostly from a
  // hover: 113 flights [VER] (research/birds/tyrannidae.md).
  protected override sallyRange: [number, number] = [4, 12];
  protected override returnChance = 0.03;
  protected override offSurface = 0.4;
  protected override huntsFrom: PerchKind[] = ['twig', 'branch', 'roost'];
  protected override songPerches: PerchKind[] = ['twig'];
  protected override songNotes = 3;
  protected override songs = 4;

  static override behaviors: BehaviorTable<WesternFlycatcher> = {
    forage: {
      eats: ['treeBugs', 'shadeSwarm'],
      label: 'Dart about inside a tree',
      cue: 'Watches from a shaded perch inside the tree and makes short darts, a few feet at a time, to catch an insect in the air or to hover at a leaf or twig and pick one off. It nearly always lands on a different twig.',
    },
    sing: {
      label: 'Sing',
      cue: 'From a twig 10 to 20 feet up in the shade the male repeats three thin, high notes, pseet, ptsick, seet, often with hardly a pause.',
    },
  };
}

export class WesternWoodPewee extends Contopus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Contopus sordidulus',
    common: 'Western Wood-Pewee',
    note: 'Dusky gray-brown with a vested look, dull wing bars and no eye-ring, smaller than the Olive-sided Flycatcher. Arrives in May and repeats its nasal peeer from the same dead branch at the forest edge until August.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    perches: ['branch', 'treetop'],
    call: 'pee-eeer (nasal, falling)',
    song: 'peeeeer (burry, sliding down)',
    presence: [0, 0, 0, 0, 3, 3, 3, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.15,
    wingSpan: 1.8,
    body: '#6d6a5a',
    belly: '#cfc9b0',
    breast: '#85806c',
    throat: '#d6d1b8',
    head: '#5f5c4e',
    wingBar: '#a8a38a',
    wing: '#4a483e',
    tail: '#4a483e',
    beak: '#2a2a2a',
    legs: '#222222',
  };

  // Half of its flights go 2 to 7 m, 38% end on the same spot, 98.7% take the insect in the air: 323 flights [VER]
  // (research/birds/tyrannidae.md).
  protected override sallyRange: [number, number] = [8, 27];
  protected override returnChance = 0.38;
  protected override bringsBack = 0.3;
  protected override songNotes = 1;
  protected override songs = 4;

  static override behaviors: BehaviorTable<WesternWoodPewee> = {
    forage: {
      eats: ['swarm', 'skySwarm'],
      label: 'Sally for insects',
      cue: 'Sits upright on a bare branch at the edge of the tree and flies out into the open to snap up a fly or other insect. It lands back on the same branch or one close by, and may be off again within seconds.',
    },
    sing: {
      label: 'Sing',
      cue: 'A harsh, nasal peeer that slides down, repeated from a bare branch even on hot afternoons and until late in the evening.',
    },
  };
}
