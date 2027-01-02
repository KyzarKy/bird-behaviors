import { Bird, clamp, rand } from '../core/Bird';
import type { BehaviorTable, Ecology, FlightProfile, Look, Script, Taxon, Variants, Vec } from '../core/traits';

export abstract class Apodiformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Apodiformes',
    common: 'Swifts and hummingbirds',
    note: '"Footless ones." The legs are so reduced that these birds cannot walk or hop; the feet only grip a perch. Everything else is done on the wing.',
  };

  static override ecology: Partial<Ecology> = { gait: 'none', posture: 0.5 };
  static override look: Partial<Look> = { legLength: 0.04 };
}

export abstract class Trochilidae extends Apodiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Trochilidae',
    common: 'Hummingbirds',
    note: 'The only birds that generate lift on both the downstroke and the upstroke. That is what buys true hovering, backward flight, and stops with no visible deceleration.',
  };

  // Every flight parameter at its limit except glide: a hummingbird cannot coast.
  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 12,
    power: 1,
    agility: 1,
    braking: 1,
    hover: 1,
    glide: 0.05,
    flapRate: 45,
    flapDuty: 1,
  };

  static override ecology: Partial<Ecology> = { perches: ['twig', 'shrub'] };

  static override look: Partial<Look> = {
    build: 0.35,
    headSize: 0.95,
    beakShape: 'needle',
    beakLength: 1.5,
    wingSpan: 1.2,
    tailLength: 0.4,
    wing: '#3d3d3d',
    beak: '#111111',
  };

  static override behaviors: BehaviorTable<Trochilidae> = {
    forage: {
      eats: 'nectar',
      label: 'Feed at flowers',
      cue: 'Flies fast and straight to a flower and hovers in front of it with its bill inside, then backs straight out in reverse and goes on to the next.',
    },
    diveDisplay: {
      label: 'Dive display',
      cue: 'Climbs until it is a speck, then dives in a J and pulls up right over its audience. The sound at the bottom is made by the tail feathers.',
      male: true,
    },
  };

  /** How high the display dive starts, in stage units above the audience. */
  protected diveHeight = 28;
  /** How many dives in a row. */
  protected dives = 2;

  override forage(): Script {
    return this.hoverFeed();
  }

  *hoverFeed(): Script {
    const all = this.world.habitat.perches.filter((q) => q.kind === 'flower');
    // The flowers in bloom, where the nectar is.
    const m = this.mealRange();
    const open = m ? all.filter((q) => q.x >= m[0] - 2 && q.x <= m[1] + 2) : all;
    const flowers = open.length ? open : all;
    for (const flower of flowers) {
      const dir = flower.x >= this.pos.x ? 1 : -1;
      // Hang a short way off the flower, then ease in until the bill tip is in it.
      const off = (reach: number): Vec => ({ x: flower.x - dir * this.size * reach, y: flower.y - this.size * 0.3 });
      // Turning to one beside it, it backs off no farther than its bill needs to clear the flower.
      const to = off(this.pose.facing === dir ? 1.05 : 0.85);
      const by = { x: to.x - this.pos.x, y: to.y - this.pos.y };
      const far = Math.hypot(by.x, by.y);
      // One close by it slides over to, facing it, instead of flying off past it and turning back.
      if (this.airborne && far < this.size * 1.4) {
        this.pose.facing = dir;
        yield* this.hoverFor(far / 10, { drift: by });
      } else yield* this.flyTo(off(1.5), { land: false });
      this.pose.facing = dir;
      yield* this.hoverFor(0.35);
      const bill = this.billTip();
      yield* this.hoverFor(0.25, { drift: { x: flower.x - bill.x, y: flower.y - bill.y } });
      if (open.length) this.take(0.5);
      yield* this.hoverFor(rand(0.9, 1.5));
      // Straight back out, then on to the next.
      yield* this.hoverFor(0.3, { drift: { x: -dir * this.size * 0.8, y: 0.3 } });
      yield* this.hoverFor(0.2);
    }
    yield* this.toPerch();
    yield* this.relax();
  }

  /**
   * A female comes in and perches at `seat` while this bird waits on a perch of its own. Returns the side of her it is
   * on (1 right), which she faces.
   */
  protected *femaleComes(seat: Vec): Script<1 | -1> {
    if (this.airborne || Math.hypot(this.pos.x - seat.x, this.pos.y - seat.y) < this.size * 2) yield* this.toPerch(['twig']);
    const side = this.pos.x >= seat.x ? 1 : -1;
    let here = false;
    this.joinedBy(1, function* (b): Script {
      yield* b.flyTo({ x: seat.x, y: seat.y });
      b.pose.facing = side;
      here = true;
      yield* b.wait(Infinity);
    }, { variants: ['female'], edge: () => (side > 0 ? -1 : 1) });
    while (!here) yield* this.lookAround(0.2);
    yield* this.lookAround(0.5);
    return side;
  }

  /** Where a female perches to be displayed to: a shrub, low down. */
  protected get seat(): Vec {
    return this.world.habitat.perches.find((q) => q.kind === 'shrub') ?? { x: this.mid, y: this.restY(this.mid) };
  }

  /**
   * Dives in a J at a perched female (Myers et al. 2019, Table 1): a slow climb inside the J, round at the top, fast down
   * its long arm and close over her with the tail spread, and a short way up the other side, where the next one starts.
   */
  *diveDisplay(): Script {
    const seat = this.seat;
    const side = yield* this.femaleComes(seat);
    const low = seat.y + this.size * 1.4;
    const high = Math.min(this.sky - low, this.diveHeight);
    // Places by how far they are across from her, away from the side he starts on, and up from the bottom of the dive.
    const at = (x: number, y: number): Vec => ({ x: seat.x - side * high * x, y: low + high * y });
    // The dive: its long arm for u from -1 to 0 (the bottom, over her), its hook from there to 1.
    const j = (u: number) => {
      const a = u < 0 ? (u * Math.PI) / 2 : u * 1.2;
      return u < 0 ? at(-0.45 * Math.sin(a), 0.9 * (1 - Math.cos(a))) : at(-0.3 * Math.sin(a), 0.2 * (1 - Math.cos(a)));
    };
    const from = j(1);
    const [b, c, d] = [at(0.12, 0), at(0.25, 0.4), at(0.25, 0.9)];
    const climb = (k: number): Vec => {
      const mix = (v: 'x' | 'y') => (1 - k) ** 3 * from[v] + 3 * k * (1 - k) ** 2 * b[v] + 3 * k * k * (1 - k) * c[v] + k ** 3 * d[v];
      return { x: mix('x'), y: mix('y') };
    };
    const p = this.pose;
    const out = -side as 1 | -1;
    yield* this.flyTo(from, { land: false });
    for (let i = 0; i < this.dives; i++) {
      yield* this.songBeforeClimb(out);
      yield* this.flyAlong(2.4, (k) => climb(k ** 1.3), { facing: out });
      yield* this.flyAlong(0.6, (k) => at(0.35 - 0.1 * Math.cos(Math.PI * k), 0.9 + 0.1 * Math.sin(Math.PI * k)), { facing: out });
      // Faster and faster down to the bottom, where the tail opens and sounds.
      let sounded = false;
      yield* this.flyAlong(0.9, (k) => j(0.35 * k + 0.65 * k ** 1.9 - 1), { facing: side, each: (k) => {
        p.tailFan = clamp((k - 0.84) / 0.06, 0, 1);
        if (this.foldsInDive) p.wings = k > 0.3 && k < 0.8 ? 'folded' : 'open';
        if (k > 0.84 && !sounded) this.diveSound();
        sounded ||= k > 0.84;
      } });
      // Up the other side, braking hard, then rising on slowly.
      let t = 0;
      const secs = this.hookSeconds;
      yield* this.flyAlong(secs, (k) => j(0.5 * (1 - (1 - k) ** 6) + 0.5 * k), { facing: side, each: (k) => {
        p.tailFan = clamp((this.fanSeconds - k * secs) / 0.08, 0, 1);
        this.riseFromDive(k * secs, t);
        t = k * secs;
      } });
      p.tailAngle = this.look.tailCock;
    }
    yield* this.toPerch(['twig']);
    yield* this.partyLeaves();
    yield* this.relax();
  }

  /** How long the tail stays spread past the bottom of the dive. */
  protected fanSeconds = 0.4;
  /** Whether the wings are closed on the steep part of the dive. */
  protected foldsInDive = false;
  /** What it does in a hover before each climb. */
  protected *songBeforeClimb(_facing: 1 | -1): Script {}

  /** How long the short rise after a dive takes. */
  protected hookSeconds = 0.8;

  /** What it does as it rises after a dive, every frame: `t` seconds past the bottom, `last` the frame before's. */
  protected riseFromDive(_t: number, _last: number) {}

  /** The noise at the bottom of the dive. Each genus has its own. */
  protected diveSound() {
    this.say('bzzzt!', 1);
  }
}

// ------------------------------------------------------------------ Calypte

export abstract class Calypte extends Trochilidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Calypte',
    common: 'Helmeted hummingbirds',
    note: 'The iridescent gorget extends up over the crown like a helmet. Males sing, which is unusual for North American hummingbirds.',
  };

  static override behaviors: BehaviorTable<Calypte> = {
    diveDisplay: {
      label: 'Dive display',
      cue: 'The male hovers and sings, climbs about 100 feet, then dives steeply with folded wings over a perched female or a rival. He pulls up in a J just above, fanning his tail for an instant so the outer feathers make one loud chirp, and swings back up. In sunshine he usually dives facing the sun, so his throat flashes.',
      male: true,
    },
  };

  // Research/birds/trochilidae.md: the wings closed on the way down, the tail open for an instant at the bottom (60 ms in the real bird, a little longer here to be seen).
  protected override foldsInDive = true;
  protected override fanSeconds = 0.12;
  protected override *songBeforeClimb(facing: 1 | -1): Script {
    this.pose.facing = facing;
    this.say(`♪ ${this.ecology.song}`, 1.2);
    let t = 0;
    yield* this.alongside(this.hoverFor(1.3), (dt) => (this.pose.beakOpen = 0.15 + 0.15 * Math.sin((t += dt) * 40)), { after: true });
    this.pose.beakOpen = 0;
  }

  // The highest dive of any North American hummingbird.
  protected override diveHeight = 38;

  protected override diveSound() {
    this.say('TEWK!', 0.55);
  }
}

export class AnnasHummingbird extends Calypte {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Calypte anna',
    common: "Anna's Hummingbird",
    note: 'Year-round on the Olympic Peninsula, even through snow. Stocky and gray-green; the male’s whole head flashes rose-magenta when it turns toward you.',
  };

  static override ecology: Partial<Ecology> = { call: 'tzip… tzip…', song: 'bzz-bzz-bzz chrrr zwee (thin, scratchy)', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  static override look: Partial<Look> = {
    length: 0.1,
    body: '#5f8f5a',
    belly: '#b9bdb4',
    head: '#c2255c',
    throat: '#d6336c',
    tail: '#3f5a45',
  };
  static override variants: Variants = {
    // Female: green crown and a grayish throat, usually with a small rose spot in the middle.
    female: { head: '#5f8f5a', throat: '#c4bfb4' },
  };
}

// --------------------------------------------------------------- Selasphorus

export abstract class Selasphorus extends Trochilidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Selasphorus',
    common: 'Flame-bearers',
    note: 'Small, partly rufous, and quick to chase other hummingbirds. The wings of adult males trill in flight.',
  };

  // Female Rufous-type hummingbirds are slightly larger than males.
  static override look: Partial<Look> = { femaleSize: 1.06, tailShape: 'pointed' };

  static override behaviors: BehaviorTable<Selasphorus> = {
    shuttle: {
      label: 'Shuttle display',
      cue: 'Flies back and forth in a bouncy flight just in front of a perched female, facing her with his orange-red throat flared, wings buzzing at each pass.',
      male: true,
    },
    diveDisplay: {
      label: 'Dive display',
      cue: 'Climbs high, turns and dives steeply in a J, close over a female. Near the bottom he spreads his tail, and its feathers make a buzzy “chu-chu-chu-chuuu”. Then he swings up a little way, flipping his tail up and down. He often makes several dives in a row.',
      male: true,
    },
  };

  // 3.6 dives in a row on average (Myers et al. 2019).
  protected override dives = 3;

  protected override diveSound() {
    this.say('chu-chu-chu-chuuu', 0.55);
  }

  protected override hookSeconds = 1.6;

  /** The "writhing" that ends a dive: rising still, the tail flipped up and down as the wings chirrup, about eight times. */
  protected override riseFromDive(t: number, last: number) {
    const from = 0.45;
    if (t < from) return;
    if (last < from) this.say('ch-ch-ch-ch', this.hookSeconds - from);
    this.pose.tailAngle = this.look.tailCock + 0.7 * Math.sin(((t - from) / (this.hookSeconds - from)) * 8 * 2 * Math.PI);
  }

  /**
   * He stays to one side of her, so it is seen from beside her: the passes across her front come nearer and go off
   * again, and he faces her all the while, as the real bird does (Myers et al. 2019).
   */
  *shuttle(): Script {
    const seat = this.seat;
    const side = yield* this.femaleComes(seat);
    const p = this.pose;
    const near = (d: number): Vec => ({ x: seat.x + side * this.size * d, y: seat.y + this.size * rand(0.35, 0.6) });
    yield* this.flyTo(near(2.6), { land: false });
    p.facing = -side as 1 | -1;
    const passes = function* (this: Selasphorus): Script {
      for (let pass = 0; pass < 14; pass++) {
        const to = near(pass % 2 ? 2.6 : 1.35);
        this.say('zeee', 0.3);
        yield* this.hoverFor(0.42, { drift: { x: to.x - this.pos.x, y: to.y - this.pos.y }, bounce: this.size * rand(0.2, 0.4) });
      }
    }.call(this);
    yield* this.alongside(passes, (dt) => (p.throat = Math.min(1, p.throat + 4 * dt)));
    p.throat = 0;
    yield* this.toPerch(['twig']);
    yield* this.partyLeaves();
    yield* this.relax();
  }
}

export class RufousHummingbird extends Selasphorus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Selasphorus rufus',
    common: 'Rufous Hummingbird',
    note: 'Arrives from late February to early March, as the red-flowering currant blooms. Males leave in June and July, females and young by September. Smaller than an Anna’s; the male is bright orange, and chases other hummingbirds from his flowers.',
  };

  static override ecology: Partial<Ecology> = { call: 'chip-chip-chip (hard, scolding)', presence: [0, 0, 2, 3, 3, 3, 3, 2, 1, 0, 0, 0] };

  static override look: Partial<Look> = {
    length: 0.09,
    body: '#c56a1e',
    belly: '#f0e3cf',
    breast: '#f4efe6',
    head: '#c56a1e',
    throat: '#e8451e',
    tail: '#b5591a',
  };
  static override variants: Variants = {
    // Green above, white below with rufous flanks, a white throat dotted with green and a small orange center spot,
    // and a rufous-based tail with white tips.
    female: { body: '#5c8a4a', head: '#5c8a4a', belly: '#e8c49a', throat: '#f2ece2', spots: '#c8501e' },
  };
}
