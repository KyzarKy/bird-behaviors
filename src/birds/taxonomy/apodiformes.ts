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
      yield* this.flyTo({ x: flower.x - dir * this.size * 1.5, y: flower.y - this.size * 0.3 }, { land: false });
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

  /** A female comes in and perches at `seat`, facing `side`, while this bird waits for her, hovering there. */
  protected *femaleComes(seat: Vec, side: 1 | -1): Script {
    let here = false;
    this.joinedBy(1, function* (b): Script {
      yield* b.flyTo({ x: seat.x, y: seat.y });
      b.pose.facing = side;
      here = true;
      yield* b.wait(Infinity);
    }, { variants: ['female'], edge: () => (side > 0 ? -1 : 1) });
    while (!here) yield* this.hoverFor(0.2);
    yield* this.hoverFor(0.4);
  }

  /** Where a female perches to be displayed to: a shrub, low down. */
  protected get seat(): Vec {
    return this.world.habitat.perches.find((q) => q.kind === 'shrub') ?? { x: this.mid, y: this.restY(this.mid) };
  }

  /**
   * Dives in a J at a perched female (Myers et al. 2019, Table 1): up a long curve, round at the top, down the same curve
   * and close over her with the tail spread, and a short way up the other side, where the next one starts.
   */
  *diveDisplay(): Script {
    const seat = this.seat;
    // The J's long arm goes up on the side with more room.
    const s = seat.x > 50 ? -1 : 1;
    const low = seat.y + this.size * 1.4;
    const high = Math.min(this.sky - low, this.diveHeight);
    // The J: its long arm for u from -1 (the top) to 0 (the bottom, over her), its hook from there to 1.
    const j = (u: number): Vec => {
      const a = u < 0 ? (u * Math.PI) / 2 : u * 1.2;
      return u < 0 ? { x: seat.x - s * 0.45 * high * Math.sin(a), y: low + high * (1 - Math.cos(a)) } : { x: seat.x - s * 0.3 * high * Math.sin(a), y: low + 0.2 * high * (1 - Math.cos(a)) };
    };
    const p = this.pose;
    yield* this.flyTo(j(1), { land: false });
    p.facing = s;
    yield* this.femaleComes(seat, s);
    for (let i = 0; i < this.dives; i++) {
      p.facing = s;
      yield* this.hoverFor(0.35);
      yield* this.flyAlong(1.7, (k) => j(1 - 2 * (0.5 - 0.5 * Math.cos(Math.PI * k))), { facing: s });
      // Faster and faster down to the bottom.
      yield* this.flyAlong(0.9, (k) => j(k ** 1.5 - 1), { facing: -s as 1 | -1, each: (k) => (p.tailFan = clamp((k - 0.75) / 0.08, 0, 1)) });
      this.diveSound();
      yield* this.flyAlong(0.65, (k) => j(0.8 * (1 - (1 - k) ** 2)), { facing: -s as 1 | -1, each: (k) => (p.tailFan = clamp((0.35 - k) / 0.15, 0, 1)) });
      yield* this.afterDive(j(1));
    }
    yield* this.toPerch(['twig']);
    yield* this.partyLeaves();
    yield* this.relax();
  }

  /** What it does as it slows at the end of a dive, rising the last bit to `top`, where the next one starts. */
  protected *afterDive(top: Vec): Script {
    yield* this.hoverFor(0.5, { drift: { x: top.x - this.pos.x, y: top.y - this.pos.y } });
  }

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

  // The highest dive of any North American hummingbird.
  protected override diveHeight = 38;

  protected override diveSound() {
    this.say('TEWK!', 1.2);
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
    },
    diveDisplay: {
      label: 'Dive display',
      cue: 'Climbs high, turns and dives steeply in a J, close over a female. Near the bottom he spreads his tail, and its feathers make a buzzy “chu-chu-chu-chuuu”. Then he swings up a little way, flipping his tail up and down. He often makes several dives in a row.',
    },
  };

  // 3.6 dives in a row on average (Myers et al. 2019).
  protected override dives = 3;

  protected override diveSound() {
    this.say('chu-chu-chu-chuuu', 0.7);
  }

  /** The "writhing" that ends a dive: the tail flipped up and down as the wings chirrup, about eight times. */
  protected override *afterDive(top: Vec): Script {
    this.say('ch-ch-ch-ch', 1);
    let t = 0;
    yield* this.alongside(this.hoverFor(1.2, { drift: { x: top.x - this.pos.x, y: top.y - this.pos.y } }), (dt) => {
      t += dt;
      this.pose.tailAngle = 0.7 * Math.sin((t / 1.2) * 8 * 2 * Math.PI);
    }, { after: true });
  }

  /**
   * He stays to one side of her, so it is seen from beside her: the passes across her front come nearer and go off
   * again, and he faces her all the while, as the real bird does (Myers et al. 2019).
   */
  *shuttle(): Script {
    const seat = this.seat;
    const side = this.pos.x >= seat.x ? 1 : -1;
    const p = this.pose;
    const near = (d: number): Vec => ({ x: seat.x + side * this.size * d, y: seat.y + this.size * rand(0.35, 0.6) });
    yield* this.flyTo(near(2.6), { land: false });
    p.facing = -side as 1 | -1;
    yield* this.femaleComes(seat, side);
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
