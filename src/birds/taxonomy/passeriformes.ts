import { clamp, Bird, FROM_LIMB, MIN_GAP, ON_WOOD, rand } from '../core/Bird';
import { FOODS, type FoodKind } from '../core/food';
import { STAGE, type Perch } from '../core/World';
import type { BehaviorTable, Ecology, FlightProfile, Look, PerchKind, Script, Taxon, Variants, Vec } from '../core/traits';

export abstract class Passeriformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Passeriformes',
    common: 'Perching birds',
    note: 'More than half of all bird species. Three toes forward and one back lock onto a twig, and a complex voice box produces true song. Most small ones fly in bounds: a burst of flaps, then wings shut.',
  };

  // Males are a little larger in most songbirds.
  static override look: Partial<Look> = { femaleSize: 0.95 };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 9,
    power: 0.65,
    agility: 0.65,
    braking: 0.5,
    glide: 0.2,
    flapRate: 12,
    flapDuty: 0.55,
    cyclePeriod: 0.45,
    restPose: 'folded',
  };

  static override ecology: Partial<Ecology> = { perches: ['branch', 'shrub', 'post'] };

  static override behaviors: BehaviorTable<Passeriformes> = {
    sing: {
      label: 'Sing',
      cue: 'Song is delivered from a perch, head back and bill open, mostly by males in spring. Learn the rhythm as a phrase and you will find the bird by ear.',
    },
  };

  /** Where it sings from: its usual perches unless a species sets its own. */
  protected songPerches?: PerchKind[];
  /** Notes in one song. */
  protected songNotes = 6;
  /** Songs in one stay on the perch. */
  protected songs = 2;

  *sing(): Script {
    yield* this.toPerch(this.songPerches);
    yield* this.singHere();
  }

  /** Its songs from where it sits. */
  protected *singHere(): Script {
    const rest = this.restingPose();
    yield* this.poseTo({ pitch: rest.pitch + 0.25, neck: 1.2, head: 0.45 }, 0.25);
    yield* this.phrases(this.songs, 2.6, 1);
    yield* this.relax();
  }

  /** `n` songs from where it is, the words up for `seconds`, with a pause after each. */
  protected *phrases(n: number, seconds: number, pause: number): Script {
    for (let i = 0; i < n; i++) {
      this.say(`♪ ${this.ecology.song ?? this.ecology.call}`, seconds);
      yield* this.singNotes(this.songNotes);
      yield* this.wait(pause);
    }
  }

  /** `n` notes of a song from a perch: the bill opens on each, the tail dipping with it. */
  protected *singNotes(n: number): Script {
    for (let i = 0; i < n; i++) {
      yield* this.poseTo({ beakOpen: 1, tailAngle: this.look.tailCock - 0.15 }, 0.1);
      yield* this.poseTo({ beakOpen: 0.2, tailAngle: this.look.tailCock }, 0.14);
    }
    yield* this.poseTo({ beakOpen: 0 }, 0.1);
  }

  // ---- Seeds husked in the bill (finches, grosbeaks and buntings)

  /** Seeds eaten at one stop. */
  protected huskCount = 2;
  /** Seconds it turns a seed in its bill before it cracks it: 2 to 3 for a small seed, all told (research/birds/fringillidae.md: COU). */
  protected huskSeconds = 1.8;

  /** `visit`, and in a crowded flock, where all the places there may be taken, again after a moment, `tries` times in all. False if there was none to the end. */
  protected *orWait(visit: () => Script<boolean>, tries = 3): Script<boolean> {
    for (let k = 1; !(yield* visit()); k++) {
      if (!this.flock?.on || k === tries) return false;
      yield* this.lookAround(rand(0.6, 1.2));
    }
    return true;
  }

  /** Seeds off one free seed head in its room, on top of it or upside down under it if it `hang`s. False if there is none. */
  protected *atSeedHead(hang = false): Script<boolean> {
    if (!this.canReach('seedHeads')) return false;
    this.feedOn('seedHeads');
    // On to another plant where one is free, or the one it is on.
    const on = (u: Vec) => Math.hypot(u.x - this.pos.x, u.y - this.pos.y) < this.size * 0.5;
    // For one that reaches across (picksAtFeet false), only a head with another in reach beside it.
    const all = this.meal!.site.units!;
    const beside = (u: Vec, o: Vec) => Math.abs(Math.abs(o.x - u.x) - this.size * 0.4) < this.size * 0.1 && o.y - u.y > -this.size * 0.2 && o.y - u.y < this.size * 0.4;
    const heads = this.picksAtFeet === false ? all.filter((u) => all.some((o) => beside(u, o))) : all;
    const free = [heads.filter((u) => this.clearOf(u, 0.35) && !on(u)), heads.filter((u) => this.clearOf(u, MIN_GAP + 0.03))].find((us) => us.length) ?? [];
    const seat = free[Math.floor(Math.random() * free.length)];
    if (!seat) return false;
    yield* this.flyTo((this.claim = { ...seat }), { ease: true });
    if (hang) yield* this.poseTo({ rotation: Math.PI * this.pose.facing }, 0.18);
    yield* this.huskSeeds(this.huskCount, hang ? 0.7 : 0.5);
    if (hang) yield* this.poseTo({ rotation: 0 }, 0.18);
    return true;
  }

  /** Picks up `count` seeds one after another where it is, with pecks of `depth`, and husks each. */
  protected *huskSeeds(count: number, depth = 1): Script {
    for (let i = 0; i < count; i++) {
      // An exception to the food rule that what a bird took is back only when the behavior ends: a head holds many seeds,
      // so only the last one taken is gone, and a flock at one patch doesn't strip it.
      this.world.restore(this);
      yield* this.pluck(depth);
      if (!this.pose.carry) continue;
      this.hold(this.pose.carry);
      yield* this.husk();
      yield* this.relax(0.12);
      // The husk is down and gone before the next seed.
      yield* this.wait(0.35);
    }
  }

  /** The peck that takes a seed. */
  protected pluck(depth: number): Script {
    return this.peck(1, depth);
  }

  /** What it holds turned over in the bill for `secs` by small, very quick bill movements, the head at about the angle `head`. */
  protected *rollInBill(secs: number, head: number): Script {
    // The canary's bill moves 13 to 20 times a second [AND]; 10 is about the fastest that still shows.
    for (let turn = 1; turn <= Math.round(secs * 10); turn++) {
      yield* this.poseTo({ beakOpen: 0.5, head, carryTurn: turn * 0.55 }, 0.05);
      yield* this.poseTo({ beakOpen: 0.15, head: head - 0.08 }, 0.05);
    }
  }

  /** The seed in its bill turned over, then bitten, and the husk falls from the bill in two halves (research/birds/fringillidae.md: AND, COU). */
  protected *husk(head = -0.2): Script {
    yield* this.rollInBill(this.huskSeconds, head);
    yield* this.crack(head, 0.14);
    this.hold(null);
    yield* this.poseTo({ beakOpen: 0.4, head }, 0.06);
  }

  /** The side of the bill, a third of the way in from the tip, where the husk drops out (research/birds/fringillidae.md: COU). */
  protected get gape(): Vec {
    const [tip, head] = [this.billTip(), this.headPoint()];
    return { x: tip.x + (head.x - tip.x) / 3, y: tip.y + (head.y - tip.y) / 3 };
  }

  /** The bite: the bill gapes round the seed, then snaps shut on it with a nod, and stays clamped for `clamped` seconds; the husk falls in two halves `r` body lengths across. */
  protected *crack(head: number, clamped: number, r = 0.028): Script {
    yield* this.poseTo({ beakOpen: 0.95, head: head + 0.3 }, 0.09);
    yield* this.wait(0.05);
    yield* this.poseTo({ beakOpen: 0, head: head - 0.3 }, 0.05);
    yield* this.wait(clamped);
    const at = this.gape;
    for (const side of [-1, 1]) this.world.emit('chip', at.x, at.y, { vx: side * rand(0.4, 1.2), vy: 0, gravity: 20, life: 0.6, r: this.size * r });
  }

  // ---- Insects off the leaves and out of the air (flycatchers, warblers, kinglets, vireos, tanagers and grosbeaks)

  // Shares of its insects: the sources say only "often" or "sometimes", so the numbers are ours (research/birds/parulidae.md, regulidae.md, vireonidae.md).
  /** Taken in a moment's hover. */
  protected hovers = 0;
  /** Of the others, taken hanging head down. */
  protected hangs = 0;
  /** Flights out after a flying insect instead, where its `eats` has some. */
  protected sallies = 0;
  /** Insects in one run. */
  protected stops = 6;
  /** Multiple of the usual pause between them. Under 1 is frantic, over 1 is deliberate. */
  protected pace = 1;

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
    // Hovering, it has the length of its body under the leaf, and no other bird there.
    const high = (at: Vec) => at.y > this.size * 1.1 && this.clearOf(this.hoverSpot(at), 0.42);
    const any = () => true;
    const places: ((feet: Vec, at: Vec) => boolean)[] = hover ? [(feet, at) => near(feet) && high(at), (_, at) => high(at), near, any] : [near, any];
    // In a flock with room around it first, then with less, never closer: as the insects ran out, all came to the few left on one limb.
    // A bird that hangs is drawn below its feet, over one that stands there: the bodies have to be clear too.
    const clear = (feet: Vec, at: Vec, gap: number) => this.clearOf(feet, gap) && this.clearOf({ x: feet.x, y: feet.y + (hangs && at.y < feet.y ? -0.7 : 0.7) * this.size }, gap);
    const tests = this.flock?.on ? [0.7, 0.42].flatMap((gap) => places.map((ok) => (feet: Vec, at: Vec) => clear(feet, at, gap) && ok(feet, at))) : places;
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

  /** The wings flicked open and shut `n` times. */
  protected *flickWing(n: number): Script {
    for (let i = 0; i < n; i++) {
      if (i) yield* this.wait(rand(0.1, 0.25));
      this.pose.wings = 'open';
      yield* this.poseTo({ flap: -0.8 }, 0.04);
      yield* this.poseTo({ flap: 0.2 }, 0.04);
      this.pose.wings = 'folded';
    }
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

  /** Its bill snaps loudly at a catch in the air. */
  protected snaps = false;

  /** An insect caught in the air: the bill opens as it closes on it and shuts on it. */
  protected *snatch(bug: Vec): Script {
    this.startlePrey();
    yield* this.gaping(this.sweepTo(bug, { speed: 1.3 }), bug);
    if (this.snaps) this.say('snap!', 0.6);
    yield* this.poseTo({ beakOpen: 0 }, 0.05);
  }

  /**
   * From place to place on the limbs of the leafy tree, on the way it is going while it can, `stops` insects picked off
   * the leaves. `watch` is what it does at each place before it reaches out, and it moves on up to `within` body lengths at a time.
   */
  protected *alongLimbs(stops: number, watch: () => Script, within?: number): Script {
    if (this.meal?.kind !== 'treeBugs') this.feedOn('treeBugs');
    // The one it saw first, if it can get at it.
    const seen = this.takeLead();
    let way = 0;
    for (let i = 0; i < stops; i++) {
      const spots = this.reachesFromLimbs(FROM_LIMB, []).filter((o) => o.feet.x > STAGE.width / 2);
      const on = spots.filter((o) => (o.feet.x - this.pos.x) * way > this.size * 0.3);
      const first = i || !seen ? undefined : spots.find((o) => Math.hypot(o.at.x - seen.x, o.at.y - seen.y) < 0.5);
      const spot = first ?? this.nextOnLimbs(way && on.length ? on : spots, within);
      if (!spot) break;
      const from = this.pos.x;
      if (this.airborne || Math.hypot(spot.feet.x - from, spot.feet.y - this.pos.y) > this.size * 1.5) yield* this.flyTo(spot.feet);
      else yield* this.clamber(spot.feet, true);
      way = Math.sign(this.pos.x - from);
      yield* watch();
      yield* this.reachFor(spot.at, spot.reach, { side: spot.side, hold: Infinity });
      yield* this.wait(0.15);
      yield* this.tossDown();
      yield* this.wait(rand(0.2, 0.5));
    }
  }

  /** Share of the berries it picks in a short hover (a bird that can: `flight.hover`). The numbers are ours. */
  protected hoverPicks = 0;

  /** `count` berries among the twigs, one after another. */
  protected eatBerries(count: number): Script {
    return this.swallowFruit({ neck: 1.1, head: -0.5, pitch: 0.5 }, count, { hover: this.hoverPicks, ok: (_, feet) => this.world.leafy(feet.x, feet.y) });
  }

  /** Turns toward the middle of the food it is after. */
  protected faceMeal() {
    const { x } = this.meal!.site;
    this.pose.facing = (x[0] + x[1]) / 2 > this.pos.x ? 1 : -1;
  }
}

// ================================================================= Corvidae

export abstract class Corvidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Corvidae',
    common: 'Crows and jays',
    note: 'Big, bold, clever generalists. They hide food for later and remember where, and they watch who is watching them do it.',
  };
  static override ecology: Partial<Ecology> = { flockSize: 6 };

  // Unlike small songbirds, corvids row along with steady wingbeats.
  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 11,
    power: 0.55,
    agility: 0.5,
    glide: 0.45,
    flapRate: 4.5,
    flapDuty: 1,
    restPose: 'spread',
  };

  static override look: Partial<Look> = { build: 0.55, beakShape: 'stout', beakLength: 0.65, legLength: 0.2 };

  static override behaviors: BehaviorTable<Corvidae> = {
    forage: {
      eats: { yard: 'grassBugs', beach: 'wrack' },
      label: 'Walk and pick',
      cue: 'Walks (a jay hops) with a confident swagger, picking up grasshoppers and beetles in the grass, or turning over the beach seaweed for kelp flies and sand hoppers. Corvids eat almost anything they find.',
    },
    cache: {
      eats: { yard: 'acorns', beach: 'clams' },
      label: 'Cache food',
      feeding: true,
      cue: 'Picks up an acorn (on the beach, a clam), carries it off, looks around to see who is watching, jabs it into the ground, then pulls a leaf over the spot.',
    },
  };

  override *forage(): Script {
    yield* this.toGround();
    for (let i = 0; i < 4; i++) {
      yield* this.moveOnGround(this.foodSpot(7).x);
      yield* this.poseTo({ head: -0.5 }, 0.15);
      yield* this.wait(rand(0.3, 0.7));
      yield* this.peck(Math.ceil(rand(0, 2)));
    }
    yield* this.relax();
  }

  /** Pieces it carries off at a time, in its throat and bill, to bury one by one. */
  protected cacheLoad = 1;

  *cache(): Script {
    yield* this.toGround();
    let piece = this.pose.carry;
    for (let i = 0; i < this.cacheLoad; i++) {
      // The one it has goes down into its throat.
      if (i) this.hold(null);
      yield* this.moveOnGround(this.foodSpot(6).x);
      yield* this.peck(1);
      piece = this.pose.carry ?? piece;
    }
    // None lies where its flock is: nothing to hide.
    if (!piece) return yield* this.relax();
    this.hold(piece);
    yield* this.lookAround(1.2);
    // Done with the food there: its jabs at the cache don't turn it back that way.
    this.meal = null;
    // Away from where it found it: on foot, or with a load on the wing, farther with other birds watching [KA15].
    const dir = this.inward;
    if (this.cacheLoad > 1) yield* this.flyTo({ x: this.world.clampLand(this.pos.x + dir * (this.flock?.on ? rand(26, 34) : rand(12, 18))), y: 0 });
    else yield* this.moveOnGround(this.world.clampLand(this.pos.x + dir * rand(7, 12)));
    for (let i = 1; i <= this.cacheLoad; i++) {
      if (i > 1) yield* this.moveOnGround(this.world.clampLand(this.pos.x + dir * this.size * rand(1, 1.6)));
      yield* this.lookAround(this.cacheLoad > 1 ? 0.6 : 1);
      yield* this.peck(1, 1.2, false);
      this.hold(null);
      yield* this.peck(this.cacheLoad > 1 ? 2 : 3, 1.2, false);
      // Cover it.
      for (let k = 0; k < 2; k++) {
        yield* this.poseTo({ neck: -0.3, head: -0.9, pitch: -0.35 }, 0.12);
        this.world.burst('leaf', this.pos.x + this.pose.facing * this.size * 0.5, 0.2, 2);
        yield* this.relax(0.15);
      }
      // The next one comes up out of its throat.
      if (i < this.cacheLoad) this.hold(piece);
    }
    yield* this.lookAround(1);
    yield* this.relax();
  }
}

export abstract class Cyanocitta extends Corvidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Cyanocitta',
    common: 'Crested jays',
    note: 'The two blue, crested jays of North America: Steller’s in the West and the Blue Jay in the East. The crest is a mood gauge, flat when calm and straight up when agitated.',
  };

  // Jays break the corvid rowing pattern: a few flaps, then a glide on spread wings.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, agility: 0.65, flapRate: 6, flapDuty: 0.55, cyclePeriod: 1.5 };
  static override look: Partial<Look> = { crest: 'pointed', tailLength: 0.7 };

  static override behaviors: BehaviorTable<Cyanocitta> = {
    crestDisplay: {
      label: 'Scold with crest up',
      cue: 'The crest, nearly flat while it feeds, stands straight up as it scolds a predator with a harsh, rapid shack-shack-shack.',
    },
  };

  *crestDisplay(): Script {
    yield* this.settle();
    yield* this.poseTo({ crest: 1, pitch: 0.3 }, 0.12);
    this.say(this.ecology.call, 2.2);
    for (let i = 0; i < 9; i++) {
      yield* this.poseTo({ beakOpen: 1, head: 0.15 }, 0.07);
      yield* this.poseTo({ beakOpen: 0, head: 0 }, 0.08);
      yield* this.wait(i % 4 === 3 ? 0.5 : 0.07);
    }
    yield* this.wait(0.4);
    yield* this.relax(0.5);
  }
}

export class StellersJay extends Cyanocitta {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Cyanocitta stelleri',
    common: "Steller's Jay",
    note: 'The jay of the conifer forest. Charcoal head and shoulders fading to deep blue. Moves in bold hops, on the ground and along the big limbs of conifers, and travels in small groups except when it nests.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 4, call: 'shack-shack-shack-shack!', song: 'quiet whisper-song of clicks and gurgles', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  static override look: Partial<Look> = {
    length: 0.3,
    body: '#1f4e9c',
    belly: '#2a62b8',
    breast: '#22252d',
    head: '#1c1f26',
    wing: '#1a4fa8',
    wingBar: '#0e2a5c',
    tail: '#17408a',
    beak: '#111111',
    legs: '#111111',
  };

  static override behaviors: BehaviorTable<StellersJay> = {
    forage: {
      eats: 'grassBugs',
      label: 'Drop from a tree to feed',
      cue: 'Works through the trees and drops to the ground for insects, acorns, seeds and berries. It pounds a hard nut open with its bill.',
    },
    cache: {
      eats: 'acorns',
      label: 'Bury acorns',
      roams: true,
      feeding: true,
      cue: 'Fills its throat with several acorns, flies off and buries them one at a time, covering each from every side. With other jays watching, it goes farther away first.',
    },
    mimicHawk: {
      label: 'Imitate a hawk',
      cue: 'A convincing Red-tailed Hawk scream from inside a tree, most often early in the breeding season, at home with its mate nearby. If the “hawk” is at eye level in a fir, check for a jay.',
    },
  };

  protected override cacheLoad = 3;

  override *forage(): Script {
    yield* this.toPerch(['branch']);
    yield* this.lookAround(1);
    yield* super.forage();
  }

  *mimicHawk(): Script {
    yield* this.toPerch(['branch']);
    yield* this.poseTo({ crest: 0.6, neck: 1.2, head: 0.3, beakOpen: 1 }, 0.15);
    this.say('keeeeeeer!  (Red-tailed Hawk imitation)', 2.5);
    yield* this.wait(1.4);
    yield* this.poseTo({ beakOpen: 0 }, 0.1);
    yield* this.lookAround(1.2);
    yield* this.relax();
  }
}

export abstract class Corvus extends Corvidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Corvus',
    common: 'Crows and ravens',
    note: 'All black, all smart. They walk rather than hop. Telling crow from raven is a matter of tail shape, voice, and whether it soars.',
  };

  static override ecology: Partial<Ecology> = { gait: 'walk', groundSpeed: 4.5, perches: ['branch', 'treetop', 'log', 'post'] };

  static override look: Partial<Look> = {
    body: '#17171a',
    belly: '#1b1b1f',
    head: '#17171a',
    wing: '#202026',
    tail: '#141417',
    beak: '#0e0e10',
    legs: '#0e0e10',
    tailLength: 0.55,
  };
}

export class AmericanCrow extends Corvus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Corvus brachyrhynchos',
    common: 'American Crow',
    note: 'The beach crows of Puget Sound were once split as “Northwestern Crow.” Square tail, steady rowing flight with no soaring, and a plain caw. Outside the nesting season they feed in loose flocks and gather at big shared roosts each night. Winter roosts sometimes number in the hundreds of thousands. Feeding groups are mostly families of 2–6, sometimes 10–100.',
  };

  // Feeding groups of 2-6, sometimes 10-100 (Langley 2014).
  static override ecology: Partial<Ecology> = { flockSize: 20, scenes: { yard: 3 }, habitat: 'beach', call: 'caw! caw! caw!', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };
  static override look: Partial<Look> = { length: 0.45 };

  static override behaviors: BehaviorTable<AmericanCrow> = {
    dropShellfish: {
      eats: 'clams',
      label: 'Drop a clam on the rocks',
      feeding: true,
      needs: 'rocks',
      // [AU, BW] drop hard-shelled prey on rock; [ZA78] almost vertical climb, a dip before release, a dive after it,
      // 4.36 drops a shell on average, higher over successive drops (research/birds/corvidae.md).
      cue: 'Picks up a shellfish at the tideline, flies almost straight up over rock, dips a little and lets go, then dives after it. It drops the same shell again and again until it breaks, often a little higher each time.',
    },
    feedTogether: {
      // Earthworms and insects [AAB-OV]; under the seaweed for amphipods on the beach [WB84]; 1-2 lookouts with a third
      // of winter flocks [KK83]. "Loose", "walks across" and where the lookouts sit have no source (research/birds/corvidae.md).
      eats: { yard: ['grassBugs', 'worms'], beach: ['wrack', 'grassBugs'] },
      label: 'Feed as a flock',
      cue: 'A group feeds on the ground in a field or on a beach, picking up earthworms and insects and poking under seaweed for sand hoppers. Often one or two birds keep watch as lookouts while the rest feed.',
      feeding: true,
      flock: true,
    },
    flyTogether: {
      label: 'Stream to the evening roost',
      // [LA14, CR17] staging, then uneven arrival from every direction; winter roosts [AU, BW, AAB-OV]. Calling in
      // flight on the way has no source (research/birds/corvidae.md).
      cue: 'Late in the day, crows gather in trees or on open ground near the roost, then fly in in loose, uneven streams, small groups joining from every direction until the trees fill. Mostly a winter sight.',
      // The flock flies off out of the scene to gather, and comes back to the roost trees in groups (see awayGroups).
      leaves: true,
    },
  };

  protected override awayGroups = 3;
  protected override awayRoost: PerchKind[] = ['treetop', 'branch', 'snag'];

  dropShellfish(): Script {
    // About two body lengths higher each drop, all three within the stage; 5.23 m mean [ZA78] does not fit the stage.
    return this.dropOnRocks({ drops: 3, rise: 6, dip: 1.5, straightUp: true });
  }

  protected override feedInFlock(): Script {
    return this.feedWithSentinels(this.flock && this.flock.birds.length >= 8 ? 2 : 1, ['log', 'rock', 'post', 'shrub'], 1.2);
  }
}

export class CommonRaven extends Corvus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Corvus corax',
    common: 'Common Raven',
    note: 'A third larger than a crow, with a wedge-shaped tail, a heavy bill and a shaggy throat. Usually alone, in pairs or a few together, usually high, and usually heard first. Crowds gather only at a big find or a winter roost, where there can be hundreds.',
  };

  // The quickest way to split it from a crow: ravens soar, crows do not.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 12, glide: 0.85, flapRate: 3.5, flapDuty: 0.35, cyclePeriod: 3.2 };
  static override ecology: Partial<Ecology> = {
    // By day in twos to fives [LO11]; the big crowds are winter roosts (research/birds/corvidae.md).
    flockSize: 4, scenes: { beach: 2 }, call: 'kraaak… kraaak…', perches: ['treetop', 'branch'], presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };
  static override look: Partial<Look> = { length: 0.62, tailShape: 'pointed', tailLength: 0.6, beakLength: 0.85, wingSpan: 2 };

  static override behaviors: BehaviorTable<CommonRaven> = {
    soar: {
      label: 'Soar',
      cue: 'Circles on flat, set wings like a hawk. A crow flaps the whole way. Check the tail: a raven’s comes to a wedge.',
    },
    barrelRoll: {
      label: 'Roll in flight',
      cue: 'In midair it closes its wings, flips onto its back, drops a little and rights itself, often several times in a row. It may be play, courtship or a claim to territory.',
    },
  };

  *soar(): Script {
    yield* this.soarCircles(11, { x: 52, y: 34 }, 16);
  }

  /** Two or three half-rolls with a glide of a second or more between; it drops while on its back and climbs again after [VV84]. */
  *barrelRoll(): Script {
    const dir = this.inward;
    yield* this.flyTo({ x: clamp(this.mid - dir * 42, 8, 92), y: 36 }, { land: false });
    // If it comes out there flying away from the middle, it swings round first: it rolls the way it flies.
    if (this.pose.facing !== dir) yield* this.swingRound(5);
    const vx = dir * this.flight.cruiseSpeed * 1.05;
    const rolls = Math.random() < 0.5 ? 2 : 3;
    const top = this.pos.y;
    // Room ahead for a glide and one more roll.
    const room = () => (dir > 0 ? 97 - this.pos.x : this.pos.x - 3) > Math.abs(vx) * 2;
    for (let i = 0; i < rolls; i++) {
      this.pose.wings = 'folded';
      const y0 = this.pos.y;
      for (let t = 0; t < 1; ) {
        const dt = yield;
        t = Math.min(1, t + dt / 0.8);
        this.pos.x += vx * dt;
        this.pos.y = y0 - 3 * t * t;
        // Half roll onto the back, a beat inverted, and back the way it came.
        this.pose.roll = Math.PI * Math.min(1, t / 0.3, (1 - t) / 0.3);
      }
      this.pose.roll = 0;
      this.pose.wings = 'open';
      this.pose.flap = 0.2;
      if (i === rolls - 1 || !room()) break;
      const low = this.pos.y;
      const secs = rand(1, 1.2);
      for (let t = 0; t < 1; ) {
        const dt = yield;
        t = Math.min(1, t + dt / secs);
        this.pos.x += vx * dt;
        this.pos.y = low + (top - low) * t * t * (3 - 2 * t);
      }
    }
    yield* this.toPerch(undefined, 'far');
    yield* this.relax();
  }
}

// =============================================================== Tyrannidae

export abstract class Tyrannidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Tyrannidae',
    common: 'Tyrant flycatchers',
    note: 'Sit-and-wait insect hunters. They perch upright, most of them in the open, fly out after a passing insect, and land on the same perch or another. Many species look alike, so perch height, posture and voice do the work.',
  };

  // Built for the out-and-back: quick launch, tight turn, hard stop on the perch.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, power: 0.85, agility: 0.9, braking: 0.65, hover: 0.2, flapDuty: 0.85 };
  static override ecology: Partial<Ecology> = { perches: ['treetop', 'post', 'branch'], posture: 0.6 };
  static override look: Partial<Look> = { beakShape: 'thin', beakLength: 0.6, legLength: 0.08, headSize: 1.1 };

  static override behaviors: BehaviorTable<Tyrannidae> = {
    forage: {
      eats: 'swarm',
      label: 'Sally for insects',
      cue: 'Sits upright and still, then darts out after an insect and lands on a perch again. How far it goes and whether it returns to the same spot separates the species.',
    },
  };

  /** How far from its perch it takes an insect, in stage units, about 4 to a meter (research/birds/tyrannidae.md). */
  protected sallyRange: [number, number] = [5, 18];
  /** Chance of returning to the perch it left rather than moving on. */
  protected returnChance = 0.5;
  /** Share of its catches that it takes off the ground or off a leaf, not out of the air. */
  protected offSurface = 0;
  /** Chance that it goes on to a second insect in the air before it lands. */
  protected secondCatch = 0;
  /** Share of its catches too big to swallow in the air: it brings those back to the perch. */
  protected bringsBack = 0;
  /** Beats a catch it has brought back on the perch before it swallows it. */
  protected beatsCatch = false;
  override forage(): Script {
    return this.sally();
  }

  *sally(): Script {
    if (this.airborne || !this.watchSeats().some((q) => Math.hypot(q.x - this.pos.x, q.y - this.pos.y) < 0.5)) yield* this.toPerchWhere((q) => this.watchesFrom(q), this.huntsFrom);
    for (let i = 0; i < 4; i++) {
      const perch = { ...this.pos };
      // The animal it has seen already, first.
      if (!this.takeLead()) this.pickFood(perch);
      this.faceMeal();
      yield* this.lookAround(rand(1, 2.2));
      const bug = this.insectFrom(perch);
      this.pose.facing = bug.x > perch.x ? 1 : -1;
      yield* this.poseTo({ head: bug.y > perch.y ? 0.4 : -0.4 }, 0.08);
      yield* this.wait(0.15);
      const kind = this.meal!.kind;
      if (FOODS[kind].onWing) {
        yield* this.snatch(bug);
        if (Math.random() < this.secondCatch) yield* this.snatch(this.insectFrom(perch));
      } else if (this.meal!.site.y > 0) yield* this.hoverPick(bug);
      else yield* this.dropOnto(bug);
      if (this.pose.carry && (!FOODS[kind].onWing || Math.random() < this.bringsBack)) this.hold(this.pose.carry);
      const to = Math.random() < this.returnChance ? perch : this.nextSeat(perch);
      // From a hover it turns to where it is going first.
      if (!FOODS[kind].onWing) this.pose.facing = to.x > this.pos.x ? 1 : -1;
      yield* this.flyTo(to);
      // It came back with its tail to the insects: down, it turns round to watch them.
      yield* this.wait(0.15);
      this.faceMeal();
      yield* this.landed();
      yield* this.eatHeld();
    }
  }

  /** Down onto the ground beside an insect, and it is in the bill with one peck. */
  protected *dropOnto(bug: Vec): Script {
    this.startlePrey();
    yield* this.flyTo({ x: this.beside(bug.x, ...this.walkRange), y: 0 });
    // Down past one right under the perch, it turns to it.
    this.pose.facing = bug.x > this.pos.x ? 1 : -1;
    yield* this.peck(1);
    if (this.pose.carry) this.hold(this.pose.carry);
  }

  /** What it does as it lands from a sally. */
  protected landed(): Script {
    return this.relax(0.15);
  }

  /** What it has brought back to the perch goes down, beaten on the wood first if that is its way. */
  protected *eatHeld(): Script {
    if (!this.pose.carry || this.holdTimer !== Infinity) return;
    const { y } = this.pos;
    if (this.beatsCatch) yield* this.whackCatch(3, this.bentTo({ ...ON_WOOD, headTurn: 1 }, () => y));
    yield* this.tossDown();
  }

  /**
   * Hangs on beating wings low over the grass, `height` up, once for each of the seconds in `hangs`, `shift` units farther on
   * each time, then drops on an insect and takes it back to its perch.
   */
  protected *hangAndDrop(height: number, hangs: number[], shift = 0): Script {
    // From the edge of the lawn.
    yield* this.toPerchWhere(() => true, ['shrub']);
    const perch = { ...this.pos };
    yield* this.lookAround(1.5);
    const bug = this.insectFrom(perch, [8, 28]);
    const dir = bug.x > perch.x ? 1 : -1;
    // Over the place where it will stand to take it.
    yield* this.hangOver({ x: bug.x - dir * this.groundReach, y: 0 }, height, hangs, { shift, hang: (s) => this.hoverFor(s, { aim: -0.9 }) });
    yield* this.dropOnto(bug);
    yield* this.flyTo(perch);
    yield* this.landed();
    yield* this.eatHeld();
    yield* this.relax();
  }

  /** Whether it hunts from the perch at `q`: the first food it lists is in reach, and it is a bare one, unless it hunts from twigs, inside a tree. */
  private watchesFrom(q: Perch): boolean {
    return this.farTo(this.foods[0], q) <= this.sallyRange[1] && (this.watchKinds.includes('twig') || this.bare(q, q));
  }

  private get watchKinds(): PerchKind[] {
    return this.huntsFrom ?? this.ecology.perches;
  }

  /** Clear of the leaves by a small bird's length; the top of a shrub counts as open. */
  private bare(at: Vec, on: Perch): boolean {
    return on.kind === 'shrub' || !this.world.habitat.foliage.some((c) => Math.hypot(at.x - c.x, at.y - c.y) < c.r + 2);
  }

  /** Every place it watches from: its perches, and along the branches they are on, where those are bare. */
  private watchSeats(): Vec[] {
    return this.world.habitat.perches.filter((q) => this.watchKinds.includes(q.kind) && this.watchesFrom(q)).flatMap((q) => this.world.seatsOn(q, this.size * 0.7).filter((s, i) => !i || this.bare(s, q)));
  }

  /** Somewhere else to land than the perch it `left`: farther along the same branch or on one close by, a middling sally away at most, else the nearest. */
  private nextSeat(left: Vec): Vec {
    const off = (q: Vec) => Math.hypot(q.x - left.x, q.y - left.y);
    const seats = this.watchSeats().filter((q) => off(q) > this.size * 0.5 && this.slants(q, this.pos) && this.inBox(q) && this.clearOf(q)).sort((a, b) => off(a) - off(b));
    const near = seats.filter((q) => off(q) <= (this.sallyRange[0] + this.sallyRange[1]) / 2);
    return (this.claim = seats[Math.floor(Math.random() * clamp(near.length, 1, 3))] ?? left);
  }

  /** Not nearly straight above or below `from`: going back that way it would not have turned round in time. */
  private slants(p: Vec, from: Vec): boolean {
    return Math.abs(p.x - from.x) > 0.6 * Math.abs(p.y - from.y);
  }

  /** How far a food is from `from`, at its nearest. */
  private farTo(kind: FoodKind, from: Vec): number {
    const site = this.mealOf(kind)?.site;
    if (!site) return Infinity;
    const { x: [lo, hi], y, spread = 0, units } = site;
    return Math.min(...(units ?? [{ x: clamp(from.x, lo, hi), y: clamp(from.y, y - spread, y + spread) }]).map((u) => Math.hypot(u.x - from.x, u.y - from.y)));
  }

  /** Which of its foods it goes for next: one in reach of the perch, in the air or (`offSurface`) not. */
  private pickFood(perch: Vec) {
    const off = Math.random() < this.offSurface;
    const near = this.foods.filter((k) => this.farTo(k, perch) <= this.sallyRange[1]);
    const right = near.filter((k) => !FOODS[k].onWing === off);
    const pool = [right, near].find((ks) => ks.length) ?? [this.foods.reduce((a, b) => (this.farTo(b, perch) < this.farTo(a, perch) ? b : a))];
    this.feedOn(pool[Math.floor(Math.random() * pool.length)]);
  }

  /** An insect of the food it is after, `lo` to `hi` from the perch at `from`, or as near to that as there is one; the one it saw, unless that is up in a tree out of its reach. */
  private insectFrom(from: Vec, [lo, hi] = this.sallyRange): Vec {
    const { x, y, spread = 0 } = this.meal!.site;
    const off = (p: Vec) => Math.hypot(p.x - from.x, p.y - from.y);
    const lead = this.takeLead();
    if (lead && (y <= 0 || off(lead) < 2 * hi)) return this.aimAt(lead);
    const units = this.world.food.find((f) => f.kind === this.meal!.kind)!.units;
    const all = units.length ? units.filter((u) => !u.gone && u.x > this.size && u.x < STAGE.width - this.size) : Array.from({ length: 40 }, () => ({ x: rand(...x), y: y + rand(-1, 1) * spread }));
    // As far out as it means to go, or as near to that as there is one.
    const far = rand(lo, hi);
    const aslant = FOODS[this.meal!.kind].onWing ? all.filter((p) => this.slants(p, from)) : [];
    const at = (aslant.length ? aslant : all).reduce((a, b) => (Math.abs(off(b) - far) < Math.abs(off(a) - far) ? b : a));
    return this.aimAt({ x: at.x, y: at.y });
  }
}

export abstract class Contopus extends Tyrannidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Contopus',
    common: 'Pewees',
    note: 'The long-winged flycatchers that watch from bare twigs in the open, make long sallies, and often come back to the same perch.',
  };

  static override ecology: Partial<Ecology> = { perches: ['treetop'] };

  protected override snaps = true;
}

export class OliveSidedFlycatcher extends Contopus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Contopus cooperi',
    common: 'Olive-sided Flycatcher',
    note: 'On the very tip of the tallest snag from May to August. Big-headed and short-tailed, with dark flanks like an unbuttoned vest over a white front. The song carries half a mile.',
  };

  // Always in the air, never from a leaf or the ground [AU, BBI]; back to the same perch or, after a long flight, another
  // favorite one [BENT 298], without numbers (research/birds/tyrannidae.md).
  protected override sallyRange: [number, number] = [18, 36];
  protected override returnChance = 0.85;
  protected override bringsBack = 0.4;
  protected override beatsCatch = true;
  protected override songNotes = 3;
  protected override songs = 3;

  static override behaviors: BehaviorTable<OliveSidedFlycatcher> = {
    forage: {
      eats: ['skySwarm', 'swarm'],
      label: 'Sally for insects',
      cue: 'Sits bolt upright on the topmost dead branch, then flies a long way out after a passing bee, wasp or other insect and snaps it up in the air. It usually comes back to the same perch, and beats a big insect against the wood before eating it.',
    },
    sing: {
      label: 'Sing',
      cue: 'From the top of the tallest snag the male whistles a loud three-note song, quick, three beers, over and over. He sings fastest before sunrise and goes on through the day.',
    },
  };

  // Bolt upright [AU].
  static override ecology: Partial<Ecology> = { posture: 0.95, call: 'pip-pip-pip', song: 'Quick, THREE BEERS!', presence: [0, 0, 0, 0, 2, 3, 3, 2, 1, 0, 0, 0] };

  static override look: Partial<Look> = {
    length: 0.19,
    headSize: 1.2,
    tailLength: 0.4,
    wingSpan: 1.7,
    body: '#5e6152',
    belly: '#f1eee4',
    breast: '#6a6d5e',
    throat: '#f1eee4',
    head: '#55584b',
    wing: '#45473d',
    tail: '#45473d',
    beak: '#222222',
    legs: '#222222',
  };
}

// ================================================================= Turdidae

export abstract class Turdidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Turdidae',
    common: 'Thrushes',
    note: 'Plump, upright, long-legged songbirds that feed on the ground and sing from the treetops at dawn and dusk.',
  };

  // Direct flight (research/birds/turdidae.md [AU]), the wings shut only briefly between bursts of beats.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, flapRate: 9, flapDuty: 0.8, cyclePeriod: 0.6 };
  static override ecology: Partial<Ecology> = { gait: 'run', groundSpeed: 9, posture: 0.35 };
  static override look: Partial<Look> = { build: 0.6, legLength: 0.2, beakShape: 'thin', beakLength: 0.55, tailLength: 0.55 };

  /** The flock's room goes to the middle of the food: with half the bush outside it, half of the birds found no berry. */
  override *feedTogether(): Script {
    const site = this.meal?.site;
    if (site && this.flock?.birds[0] === this) this.flock.moveTo((site.x[0] + site.x[1]) / 2);
    yield* super.feedTogether();
  }

  /** A flock feeds on berries: a few each, then to a perch nearby to sit quietly until there is room for more [BENT p. 271]. */
  protected override *feedInFlock(): Script {
    const before = this.taken;
    // A bird that finds every berry taken sits by and comes back for its turn.
    for (let i = 0; i < 4 && this.taken === before; i++) {
      yield* this.eatBerries(2);
      // Off the bush: on it, it would be in the way of the next.
      yield* this.toPerch(['post', 'branch']);
      yield* this.lookAround(rand(1.5, 3));
    }
    yield* this.relax();
  }
}

export abstract class Turdus extends Turdidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Turdus',
    common: 'True thrushes',
    note: 'The robin’s genus. The American Robin hunts in the run-and-stop pattern typical of thrushes that feed on the ground.',
  };

  // Quick, flicking wingbeats followed by short, closed-wing glides (research/birds/turdidae.md [NG]).
  static override flight: Partial<FlightProfile> = { flapDuty: 0.7, cyclePeriod: 0.8 };

  static override behaviors: BehaviorTable<Turdus> = {
    forage: {
      eats: { yard: 'worms', beach: 'grassBugs' },
      label: 'Run, stop and stab',
      cue: 'Makes short runs or hops over open ground, stops dead and stands tall, cocks its head to one side, then stabs its bill into the soil for a worm, or at an insect on the ground. The tilt brings one eye to bear on the ground, since its eyes are on the sides of its head. It hunts mainly by sight, but experiments show it can also hear prey in the soil.',
    },
  };

  override forage(): Script {
    return this.wormHunt();
  }

  /**
   * Down short of the food, then three short legs to it on foot, two run and one hopped, with a stop after each: bolt
   * upright and still, then the head cocked to turn one eye to the ground. At the last stop it looks with one eye and
   * then the other (research/birds/turdidae.md [WC]) before it stabs. `at`: to there from where it is, instead.
   */
  *wormHunt(at?: number): Script {
    // Three hops are 1.35 body lengths (see moveOnGround).
    const stand = at ?? (yield* this.toGroundShort(this.size * 1.35 * 3));
    const x0 = this.pos.x;
    const hopped = Math.floor(Math.random() * 3);
    let side = Math.random() < 0.5 ? 1 : -1;
    // The bill tips with it: down with the near eye down, up a little with the far eye down.
    const cock = () => this.poseTo({ headTilt: 0.7 * (side *= -1), head: side > 0 ? -0.6 : 0.35 }, 0.12);
    for (let i = 0; i < 3; i++) {
      yield* this.poseTo({ pitch: 0.15, neck: this.restingPose().neck, head: 0, headTilt: 0 }, 0.08);
      const x = x0 + ((stand - x0) * (i + 1)) / 3;
      if (i === hopped) yield* this.moveOnGround(x, 1, false, 'hop');
      else yield* this.moveOnGround(x, 1.6);
      yield* this.poseTo({ pitch: 0.75, neck: 1.3, head: 0 }, 0.08);
      yield* this.wait(rand(0.6, 1));
      // The animal shows, and it turns an eye to it.
      if (i === 2) this.reveal({ x: this.pos.x + this.pose.facing * this.groundReach, y: 0 });
      yield* cock();
      yield* this.wait(rand(0.6, 0.9));
      if (i === 2) {
        yield* cock();
        yield* this.wait(rand(0.6, 0.9));
      }
    }
    // The stab, straight from the look: into the soil for a worm, onto an insect.
    const worm = this.world.prey?.kind === 'worms';
    const jab = { ...this.peckPose(1, 0), headTilt: 0 };
    yield* this.reachDown(jab, 0.12);
    if (worm) {
      // On into the soil beside the worm, which shows above it, and out again with the worm in the bill.
      this.aimAt({ x: this.billTip().x, y: 0 });
      yield* this.reachDown(jab, 0.05, undefined, 0.5);
      yield* this.wait(0.12);
      yield* this.poseTo({ pitch: -0.25, neck: -0.9, head: -0.8, crouch: 0.2 }, 0.1);
    }
    this.takeOrHide(true);
    this.hold(this.pose.carry);
    // Tug of war.
    if (worm)
      for (let i = 0; i < 3; i++) {
        yield* this.poseTo({ pitch: 0.1 + i * 0.15, neck: 0.3 + i * 0.3, head: -0.5 + i * 0.25, crouch: 0 }, 0.25);
        yield* this.wait(0.15);
      }
    yield* this.swallow();
  }
}

export class AmericanRobin extends Turdus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Turdus migratorius',
    common: 'American Robin',
    note: 'The yardstick bird: other species are described as “smaller than a robin.” Gray-brown above, brick-orange below, with a broken white eye-ring. Outside the nesting season robins gather in loose flocks, usually 10 to 50 and sometimes hundreds, and go where there is fruit.',
  };

  // Short hovers at berries on stems too thin to hold it [BN] (research/birds/turdidae.md).
  static override flight: Partial<FlightProfile> = { hover: 0.3 };

  static override ecology: Partial<Ecology> = {
    // About a dozen on a winter lawn, each well apart [BENT, in research/birds/turdidae.md]; the spacing is ours.
    flockSize: 12, flockSpacing: 2.5,
    scenes: { beach: 1 }, call: 'tut-tut-tut… peek!', song: 'cheerily, cheer-up, cheer-up, cheerily', presence: [2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2],
  };

  static override behaviors: BehaviorTable<AmericanRobin> = {
    pluckFruit: {
      eats: 'berries',
      needs: 'shrub',
      label: 'Take berries',
      feeding: true,
      cue: 'Where a twig is strong enough it perches and plucks a berry; where the stem is too thin to hold it, it flutters up and snatches one in the air. Berries are much of its food in fall and winter.',
    },
    feedTogether: {
      eats: 'berries',
      needs: 'shrub',
      label: 'Strip a berry tree together',
      feeding: true,
      flock: true,
      cue: 'The flock settles where there are berries and strips them, some birds perched and plucking, some fluttering up to snatch one in the air. When the berries are gone the whole flock moves on.',
    },
    lawnTogether: {
      eats: 'worms',
      needs: 'grass',
      label: 'Spread over the lawn',
      feeding: true,
      flock: true,
      cue: 'Each robin hunts worms and insects for itself on its own piece of ground: a short run or hop, a dead stop, a look, a stab. They keep apart and don’t move in step.',
    },
  };

  protected override hoverPicks = 0.4;

  *pluckFruit(): Script {
    yield* this.eatBerries(3);
  }

  /** Each in its own time on its own piece of ground. */
  *lawnTogether(): Script {
    const ground = this.mealRange(true);
    if (!ground) return;
    const [lo, hi] = ground;
    const { center, half } = this.rowSpot(lo + 1, hi - 1, this.ecology.flockSpacing!);
    // Four rows deep, so the next bird in its own row is four places away, and it has that room to run in.
    const size = Math.max(...this.group.map((b) => b.size));
    const gap = (2 * half) / Math.max(1, this.group.length - 1);
    // Its place in the flock's list, not along x: they don't all start at once, and two would take the same one.
    const place = this.group.indexOf(this);
    const own = center - half + place * gap;
    this.depthTo = this.rowDepth(place, size, 4);
    const run = clamp((4 * gap - MIN_GAP * size * 1.6) / 2, 0, size * 0.8);
    yield* this.wait(rand(0, 4));
    yield* this.travelTo({ x: own, y: 0 });
    // To one side of its place, then back across it.
    const side = Math.random() < 0.5 ? 1 : -1;
    for (const d of [side, -side]) {
      yield* this.wormHunt(this.within(own + d * run));
      yield* this.wait(rand(0, 1));
    }
    yield* this.relax();
  }

  static override look: Partial<Look> = {
    length: 0.25,
    body: '#6b6660',
    belly: '#c8551f',
    breast: '#c8551f',
    head: '#2e2b29',
    throat: '#e8e4dc',
    eyeRing: '#ffffff',
    wing: '#5c5751',
    tail: '#3d3936',
    beak: '#e0b030',
    legs: '#5a4632',
  };
  static override variants: Variants = {
    // Female: a paler, gray-brown head and a paler orange breast.
    female: { head: '#55504a', breast: '#d07a46', belly: '#d07a46' },
    // Juvenile: a pale, black-spotted breast and a speckled back.
    juvenile: { breast: '#d8a070', belly: '#e0b890', spots: '#3a2e24' },
  };
}

// ================================================================= Sittidae

export abstract class Sittidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Sittidae',
    common: 'Nuthatches',
    note: 'Compact bark-climbers with a long hind claw and no need of the tail for support, which frees them to go down a trunk head first and find what the upward-climbing woodpeckers miss.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 8, flapRate: 18, cyclePeriod: 0.4 };
  static override look: Partial<Look> = { build: 0.6, tailLength: 0.25, beakShape: 'chisel', beakLength: 0.75, legLength: 0.08 };

  static override behaviors: BehaviorTable<Sittidae> = {
    forage: {
      eats: 'barkBugs',
      label: 'Scramble over the bark',
      cue: 'Scrambles over the bark in short jerks: up, sideways and often head-first down the trunk, zigzagging as it goes, picking insects out of the cracks. It holds on with its strong claws alone and never props itself on its tail.',
    },
  };

  protected override spawn() {
    const trunk = this.findTrunk();
    if (!trunk?.climb) return super.spawn();
    this.pos = { x: trunk.x + trunk.width / 2, y: trunk.climb[1] - 4 };
    this.cling(1, false);
  }

  override forage(): Script {
    return this.scramble();
  }

  /**
   * Over the bark in jerks, head first whichever way it goes: a stretch up or down, a peck or two in a crack, then round
   * to the other side of the trunk, often turning end for end there. Every run goes both ways.
   */
  *scramble(): Script {
    const trunk = this.findTrunk();
    if (!trunk?.climb) return;
    const top = trunk.climb[1] - 1;
    // Along with a flock, not far down out of its room.
    const bottom = Math.max(trunk.climb[0] + this.size * 0.4, this.box ? Math.min(top - this.size * 2, this.box.y[0] - this.size - 2) : 0);
    const step = this.size * 0.4;
    let up = Math.random() < 0.5;
    yield* this.flyToTrunk(trunk, rand(bottom + (top - bottom) * 0.35, bottom + (top - bottom) * 0.65), up);
    for (let leg = 0; leg < 5; leg++) {
      for (let n = Math.ceil(rand(2, 5)); n > 0; n--) {
        const dy = up ? Math.min(step, top - this.pos.y) : Math.max(-step, bottom - this.pos.y);
        if (Math.abs(dy) < 0.05) break;
        yield* this.hitch(dy);
        yield* this.wait(rand(0.08, 0.16));
      }
      yield* this.peck(Math.ceil(rand(1, 3)), 0.8);
      if (leg === 1) this.say(this.ecology.call, 1.6);
      yield* this.wait(rand(0.2, 0.6));
      // The other way from an end of the climb, after the first stretch, and as often as not.
      const turn = (up ? top - this.pos.y : this.pos.y - bottom) < step || leg === 0 || Math.random() < 0.5;
      if (leg === 4) break;
      yield* this.hitch(0, trunk);
      if (!turn) continue;
      up = !up;
      yield* this.turnOnBark();
    }
  }
}

export abstract class Sitta extends Sittidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Sitta',
    common: 'Nuthatches',
    note: 'The only genus in the family. The name comes from wedging a nut in a bark crevice and hacking it open.',
  };
}

export class RedBreastedNuthatch extends Sitta {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Sitta canadensis',
    common: 'Red-breasted Nuthatch',
    note: 'The conifer nuthatch. Blue-gray back, rusty underparts, and a black line through the eye under a white eyebrow. Sounds like a tiny tin horn.',
  };

  static override ecology: Partial<Ecology> = { call: 'yank-yank-yank', song: 'eeen-eeen-eeen-eeen (nasal, rapid)', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  static override look: Partial<Look> = {
    length: 0.11,
    body: '#5f7890',
    belly: '#c98248',
    head: '#f4f1ea',
    cap: '#16181a',
    eyeLine: '#16181a',
    wing: '#4f667c',
    tail: '#3c4f60',
    beak: '#222222',
    legs: '#333333',
  };
  static override variants: Variants = {
    // Female: the cap and eye stripe are dark gray, not black, and the underparts are paler.
    female: { cap: '#56606a', eyeLine: '#56606a', belly: '#d8a070' },
  };
}

// ============================================================ Passerellidae

export abstract class Passerellidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Passerellidae',
    common: 'New World sparrows',
    note: 'Seed-eaters of the ground and the brush pile. Many uncover food with a move unrelated landfowl never use: a two-footed backward hop-kick.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 8, power: 0.6, flapDuty: 0.7, cyclePeriod: 0.5 };
  static override ecology: Partial<Ecology> = { perches: ['shrub', 'post'] };
  static override look: Partial<Look> = { build: 0.6, beakLength: 0.4 };

  static override behaviors: BehaviorTable<Passerellidae> = {
    forage: {
      eats: { yard: ['litterBugs', 'fallenSeed'], beach: 'fallenSeed' },
      label: 'Double-scratch',
      cue: 'A small hop forward, then at once a hop back that rakes both feet through the leaves and throws them out behind it. After a few of these in one place it looks at the bared spot and picks up the insects and seeds there.',
    },
  };

  /** Share of its stops at which it scratches (0: never); at the others it only picks from the surface. */
  protected scratching = 0.9;
  /** Stops in one run of feeding. */
  protected feedingStops = 4;
  /** Where it feeds on the seed by the shrub: under the brush, on the open ground beside it, or all over the patch. */
  protected feedsIn: 'cover' | 'open' | 'both' = 'cover';
  protected override rowsDeep = 3;
  protected override piecesEach = 1;

  override *forage(): Script {
    this.toItsPart();
    const had = this.taken;
    for (let i = 0; i < this.feedingStops; i++) {
      // Now and then on to the other thing it eats here, half way through.
      if (i * 2 === this.feedingStops && !this.pose.carry && Math.random() < 0.5) {
        this.nextFood();
        this.toItsPart();
      }
      // A latecomer whose neighbors had all the seed near it ends at the nearest that is left.
      const left = i === this.feedingStops - 1 && this.taken === had && this.flock?.on ? this.seedLeft() : undefined;
      yield* this.goOnTo(left ?? this.clearStop());
      // No source has any of them scratch in seaweed, and there is nothing to rake off growing grass.
      const finds = this.taken - had < this.fairShare;
      if (!['wrack', 'grass'].includes(this.meal?.kind ?? '') && Math.random() < this.scratching) yield* this.doubleScratch(undefined, finds);
      else yield* this.pick(finds);
    }
    yield* this.relax();
  }

  /** Seeds it takes in one run at most: in a flock its share of what lies there, so there is one for everyone. Its other pecks find nothing. */
  private get fairShare(): number {
    const seeds = this.meal?.site.units;
    return seeds && this.flock?.on ? Math.max(1, Math.floor(seeds.length / this.flock.birds.length)) : Infinity;
  }

  /** A stop without a scratch. */
  protected pick(finds: boolean): Script {
    return this.peck(Math.ceil(rand(1, 3)), 1, finds);
  }

  /** Its way from one stop to the next. */
  protected goOnTo(spot: Vec): Script {
    return this.travelTo(spot);
  }

  /** Seed lies under the shrub and out on the open grass, and it keeps to its part of that (feedsIn). In a flock its own stretch of the patch comes first. */
  private toItsPart() {
    const { brush } = this.world.habitat;
    if (this.feedsIn === 'both' || this.flock?.on) return;
    const [lo, hi] = !brush ? [0, 0] : this.feedsIn === 'cover' ? brush.x : [this.meal?.site.x[0] ?? 0, brush.x[0] - 0.5];
    this.stretch = brush && this.meal?.kind === 'fallenSeed' ? { x: (lo + hi) / 2, reach: (hi - lo) / 2 } : null;
  }

  /** A few scratches in a row in one place, then a look at the bared spot, and what lay there picked up, if it `finds` anything. */
  *doubleScratch(times = Math.ceil(rand(1, 4)), finds = true): Script {
    for (let i = 0; i < times; i++) yield* this.scratchHop();
    yield* this.wait(rand(0.25, 0.5));
    yield* this.peck(Math.ceil(rand(1, 3)), 1, finds);
  }

  /**
   * One double-scratch, ending where it began (research/birds/passerellidae.md). It stands with the bill pointing down at the spot; a small hop
   * brings both feet forward, and the head rises a little; a second, hardly off the ground, rakes both back to where they
   * were. What lies loose there flies out behind.
   */
  protected *scratchHop(): Script {
    const p = this.pose;
    const f = p.facing;
    const x0 = this.pos.x;
    const pitch = this.restingPose().pitch - 0.4;
    yield* this.poseTo({ pitch, neck: 0.2, head: -0.9, crouch: 0 }, 0.08);
    this.hopping = true;
    yield* this.tween(0.1, (t) => {
      this.pos.x = x0 + f * this.size * 0.12 * t;
      this.pos.y = this.size * 0.08 * Math.sin(Math.PI * t);
      p.kickNear = p.kickFar = -t;
      p.pitch = pitch + 0.25 * t;
    });
    this.world.kickUp(x0 + f * this.size * 0.4, x0 - f * this.size * 0.1);
    yield* this.tween(0.12, (t) => {
      this.pos.x = x0 + f * this.size * 0.12 * (1 - t);
      this.pos.y = this.size * 0.03 * Math.sin(Math.PI * t);
      p.kickNear = p.kickFar = 2 * t - 1;
      p.pitch = pitch + 0.25 * (1 - t);
    });
    this.pos = { x: x0, y: 0 };
    this.hopping = false;
    yield* this.poseTo({ kickNear: 0, kickFar: 0 }, 0.06);
  }
}

export abstract class Pipilo extends Passerellidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Pipilo',
    common: 'Towhees',
    note: 'Oversized, long-tailed sparrows that live under bushes. The most committed double-scratchers in the family.',
  };

  static override look: Partial<Look> = { tailLength: 0.75, tailCock: 0.5 };

  static override behaviors: BehaviorTable<Pipilo> = {
    forage: {
      label: 'Double-scratch',
      cue: 'Under the brush it hops forward a little, then at once back, raking both feet through the leaves and throwing them out behind it. After a few of these in one place it looks at the bared spot and picks up the insects and seeds there. You often hear the rustling in the litter before you see the bird.',
    },
  };

  /** The tail, held up at an angle on the ground and on a perch, trails in flight, fanned: the white corners show. */
  protected override adjustFlightPose() {
    this.pose.tailAngle = 0;
    this.pose.tailFan = 0.6;
  }
}

export class SpottedTowhee extends Pipilo {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Pipilo maculatus',
    common: 'Spotted Towhee',
    note: 'Black hood, red eye, rufous flanks, white belly, white spots on the wing and white corners on the tail. Lives in the salal and sword fern and rarely comes far out of cover.',
  };

  static override ecology: Partial<Ecology> = { scenes: { beach: 1 }, call: 'meeewww? (a rising, catlike whine)', song: 'chup-chup-zeeeeeee', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  static override look: Partial<Look> = {
    length: 0.21,
    body: '#1b1b1d',
    belly: '#f2efe8',
    sides: '#b5531f',
    breast: '#1b1b1d',
    head: '#1b1b1d',
    wing: '#1b1b1d',
    wingBar: '#ffffff',
    tail: '#1b1b1d',
    tailCorners: '#f4f1ea',
    beak: '#111111',
    legs: '#b48a6a',
    eye: '#c0201a',
  };
  static override variants: Variants = {
    // Female: the hood and back are dark brown instead of black.
    female: { head: '#4a3a30', breast: '#4a3a30', body: '#4a3a30', wing: '#3e3028', tail: '#3e3028' },
  };
}
