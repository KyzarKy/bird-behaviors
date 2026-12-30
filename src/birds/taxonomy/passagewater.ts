/**
 * Migrant and less frequent waterbirds at Gardiner Beach and Discovery Bay.
 * Most of these are absent for several months. They extend families and genera
 * defined in waterfowl.ts, shorebirds.ts and waterside.ts, and add the orders
 * and families that none of those files has: coots, jaegers and pelicans.
 */
import { Bird, clamp, drawnFlapRate, ease, edgeOn, LANE, MIN_GAP, rand, TAU } from '../core/Bird';
import { offStage } from '../core/bird/measures';
import { type FoodKind, FOODS, SEED_ROWS } from '../core/food';
import type { BehaviorTable, DiveProfile, Ecology, FlightProfile, Formation, Look, Script, Taxon, Variants, Vec } from '../core/traits';
import { SHELVE, STAGE, type World } from '../core/World';
import { Anatidae, Branta, SPRING_CUE, SPRINGS_UP, TIGHT } from './waterfowl';
import { Alcidae, Charadrius, Scolopacidae } from './shorebirds';
import { RedTailedHawk } from './raptors';
import { BaldEagle, Charadriiformes, Laridae, Larus, Pelecaniformes } from './waterside';

type Feeding = 'dabble' | 'dive' | 'graze';

// ============================================================== Shovelers


/** Stage units a second a shoveler swims as it strains the surface: slowly. No source gives a speed. */
const SKIM = 1.7;
/** Held level with the neck out and the bill flat, to skim the surface. */
const SKIMMING = { pitch: 0, neckExt: 1.5, head: -0.2 };

export abstract class Spatula extends Anatidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Spatula',
    common: 'Shovelers and blue-winged ducks',
    note: 'Dabbling ducks with a broad bill. The bill is lined with long comb plates that strain small animals out of the surface water.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.55, agility: 0.55 };

  static override behaviors: BehaviorTable<Spatula> = {
    flyTogether: {
      label: 'Spring up together',
      cue: SPRING_CUE('tight bunch, weaving'),
    },
    takeoffRun: SPRINGS_UP,
  };

  protected override springUp = 1;
  protected override airSpread = TIGHT;
}

export class NorthernShoveler extends Spatula {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Spatula clypeata',
    common: 'Northern Shoveler',
    note: 'The bill is nearly as wide as the head is long. Drake: green head, white breast, chestnut flanks, yellow eye. Small numbers stop on Discovery Bay and the Gardiner creek mouth in spring and fall, a few in winter. Small groups often feed together, swimming close in a circle with bills skimming the surface to stir up food.',
  };

  static override ecology: Partial<Ecology> = {
    // Small flocks that may gather in the hundreds (Smithsonian National Zoo); 30 is the most a flock draws (FLOCK_CAP).
    flockSize: 30,
    call: 'thunk-thunk (the drake, soft and hollow); the hen gives a weak quack',
    presence: [1, 1, 1, 2, 1, 0, 0, 0, 1, 2, 1, 1],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 15, flapRate: 6 };

  static override look: Partial<Look> = {
    length: 0.48,
    build: 0.8,
    neckLength: 0.25,
    headSize: 0.62,
    beakLength: 1.7,
    beakShape: 'spoon',
    head: '#1f5a3e',
    breast: '#f6f6f2',
    body: '#8a3a28',
    belly: '#8a3a28',
    wing: '#8aa0b8',
    wingBar: '#2f8a5a',
    tail: '#2a2a2a',
    beak: '#2a2a2a',
    legs: '#e8802a',
    eye: '#e8c020',
  };
  static override variants: Variants = {
    // The hen: mottled brown with the same huge bill, orange along its edges, and a dark eye.
    female: { head: '#8a6e52', breast: undefined, body: '#8e7356', belly: '#a88c6c', spots: '#4e3a28', beak: '#b07a3a', eye: '#5a4030' },
  };

  static override behaviors: BehaviorTable<NorthernShoveler> = {
    forage: {
      eats: 'plankton',
      label: 'Sieve the surface',
      cue: 'Swims slowly forward, neck stretched out and the big bill skimming the water, swinging it from side to side to strain out tiny animals and seeds. Now and then it turns in a tight circle, which may bring food up. It seldom tips up.',
    },
    circleTogether: {
      eats: 'plankton',
      label: 'Circle together',
      cue: 'The flock swims round and round, head to tail in a tight whirl, bills in the water. The turning water seems to bring tiny animals and seeds up from below, and every bird strains them out as it goes.',
      feeding: true,
      flock: true,
      needs: 'water',
    },
  };

  override forage(): Script {
    return this.sieve();
  }

  /** On ahead over the food, a tight circle now and then, and on again, or back from near the end of it. */
  *sieve(): Script {
    const wet = this.world.swimRange();
    if (!wet) return;
    yield* this.toWater();
    const [lo, hi] = this.mealRange() ?? wet;
    // The bill is out ahead: it is what has to stay over the food.
    const bill = Math.abs(this.billWith({ ...SKIMMING, neck: -0.3 }).x - this.pos.x);
    let way: 1 | -1 = this.pos.x < (lo + hi) / 2 ? 1 : -1;
    if (this.flock?.on) {
      // A flock spreads over two lanes over MIN_GAP apart: to the one with more room, clear of the others.
      const x = this.pos.x + way * 0.3 * this.size;
      const room = (depth: number) => Math.min(...this.group.filter((b) => b !== this).map((b) => Math.hypot(b.pos.x - x, b.depth - depth)));
      yield* this.swimAcross(x, [0, -2 * LANE * this.size].sort((a, b) => room(b) - room(a))[0]);
    }
    for (let leg = 0; leg < 2; leg++) {
      const [r, circles] = [0.4 * this.size, !leg && Math.random() < 0.5];
      const room = (dir: number) => (dir > 0 ? hi - this.pos.x : this.pos.x - lo) - bill - (circles ? r : 0);
      if (room(way) < 6 && room(-way) > room(way)) way = way > 0 ? -1 : 1;
      const x = this.pos.x;
      const far = Math.max(0.5, Math.min(rand(7, 10), room(way)));
      yield* this.skim((t) => ({ x: x + way * SKIM * t }), far / SKIM);
      // Round it the bill points both ways.
      if (!circles || Math.min(room(1), room(-1)) < 0) continue;
      const [x0, d] = [this.pos.x, this.depth];
      const lap = (r * TAU) / (1.6 * SKIM);
      // Round by the other lane (see above).
      const out = d < 0 ? 1 : -1;
      yield* this.skim((t) => ({ x: x0 + way * r * Math.sin((t * TAU) / lap), depth: d + out * LANE * this.size * (1 - Math.cos((t * TAU) / lap)) }), lap);
    }
    yield* this.relax(0.3);
  }

  /** The neck stretched out low and the bill flat in the surface, swinging from side to side. */
  private skim(path: (t: number) => { x: number; depth?: number }, secs: number): Script {
    return this.strainAlong(path, secs, SKIMMING, { sweep: 1 });
  }

  /** The whole flock on one ring, head to tail, two lanes deep (see depth), all with the bill in the water. */
  *circleTogether(): Script {
    const wet = this.world.swimRange();
    if (!wet) return;
    // Every bird works out the same places, before any of them moves.
    const birds = [...this.group].sort((p, q) => p.pos.x - q.pos.x);
    const n = birds.length;
    const size = Math.max(...birds.map((b) => b.size));
    const wide = (0.115 * n) * size;
    const [lo, hi] = this.mealRange() ?? wet;
    const mid = clamp((lo + hi) / 2, wet[0] + wide, wet[1] - wide);
    const way = this.flock?.heading ?? 1;
    const ring = (a: number) => ({ x: mid + wide * Math.cos(a), depth: -LANE * 1.3 * size * (1 + clamp(3 * Math.sin(a), -1, 1)) });
    // The places from left to right go to the birds from left to right.
    const a0 = birds.map((_, i) => ((i + 0.25) * TAU) / n).sort((a, b) => Math.cos(a) - Math.cos(b))[birds.indexOf(this)];
    yield* this.toWater();
    const at = ring(a0);
    yield* this.swimAcross(at.x, at.depth, 1.5);
    this.pose.facing = Math.sin(a0) * way < 0 ? 1 : -1;
    yield* this.regroup(() => this.wait(0.1));
    const lap = (TAU * wide) / (1.5 * this.ecology.groundSpeed);
    yield* this.skim((t) => ring(a0 + (way * t * TAU) / lap), 2.5 * lap);
    yield* this.relax(0.3);
  }
}

// ================================================================== Bay ducks

export abstract class Aythya extends Anatidae {
  static override diving: Partial<DiveProfile> = { depth: 5.5, quickUnder: 3, bottomRun: 3, eatsBelow: 0.7 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Aythya',
    common: 'Bay ducks',
    note: 'Diving ducks with a gray or white-and-black pattern and a blue-gray bill. They dive for mollusks and plants in open water and feed in flocks.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.35, agility: 0.5, flapRate: 7 };
  static override look: Partial<Look> = { beakLength: 0.9 };

  static override behaviors: BehaviorTable<Aythya> = {
    forage: {
      eats: 'shellfish',
      label: 'Dive',
      cue: 'Springs forward and goes under with a small jump, for clams, mussels and snails on the bottom. Small ones are swallowed there, bigger ones brought up.',
    },
    takeoffRun: {
      label: 'Take off from the water',
      needs: 'water',
      cue: 'Patters along the water, wings beating hard and feet slapping the surface, before it lifts clear.',
    },
    holdPlace: {
      label: 'Hold place on the tide',
      needs: 'water',
      cue: 'On a running tide the raft faces the current. The water carries the birds back, and those at the back fly up to the front, so the raft stays where it is.',
      flock: true,
    },
  };

  protected override feeding: Feeding = 'dive';
  protected override diveLeap = 0.3;
  protected override diveSpan = 6;
  protected override diveRest = 0.8;
  protected override runUp = 8;

  /**
   * The raft on a current that sets in toward the shore: two lanes deep, all facing out and carried slowly back, while the
   * bird at the back patters off past the rest, one after another, and comes down in front of the first [AU-GS, BW-GS].
   */
  *holdPlace(): Script {
    const f = this.flock;
    const wet = this.world.swimRange();
    if (!wet) return;
    const EVERY = 1.8; // seconds from one bird leaving the back to the next
    const birds = [...this.group].sort((p, q) => p.pos.x - q.pos.x);
    const n = birds.length;
    const size = Math.max(...birds.map((b) => b.size));
    const gap = Math.min(0.32 * size, (wet[1] - wet[0]) / (n + 1));
    const back = (wet[0] + wet[1] - gap * (n - 1)) / 2;
    const trips = Math.min(n, 8);
    let place = birds.indexOf(this);
    const lane = () => -LANE * size * (1 + (place % 2));
    const start = this.world.time + 3;
    const now = () => clamp(this.world.time - start, 0, trips * EVERY);
    const spot = (t = now()) => back + gap * (place - t / EVERY);
    if (f?.lead === this) f.moveTo((wet[0] + wet[1]) / 2);
    yield* this.toWater();
    yield* this.swimAcross(spot(0), lane(), Math.max(1, Math.hypot(spot(0) - this.pos.x, lane() - this.depth) / 2.6 / this.ecology.groundSpeed));
    this.pose.facing = 1;
    yield* this.waitUntil(start);
    const drift = function* (this: Aythya, until: number): Script {
      while (this.world.time < until) {
        yield;
        this.pos.x = spot();
        // Paddling against it, not quite enough.
        this.pose.stride = 0.5 * Math.sin(this.world.time * 5 + place);
      }
      this.pose.stride = 0;
    };
    if (place < trips) {
      yield* drift.call(this, start + place * EVERY);
      // Out into the open lane in front, and off along the raft.
      yield* this.swimAcross(this.pos.x, 0, 1.5);
      yield* this.runOff(this.pos.x + this.runUp, 0.25 + 0.08 * this.runUp, { pitch: 0.25 });
      place += n;
      yield* this.flyTo({ x: (wet[0] + wet[1]) / 2, y: 0.85 * size }, { land: false, speed: 0.5 });
      yield* this.flyTo({ x: spot(now() + 1.5), y: 0 }, { ease: true, speed: 0.5 });
      // Down, and into its lane as the current takes it.
      this.depthTo = lane();
      yield* this.relax(0.15);
      const { x } = this.pos;
      yield* this.tween(1, (t) => {
        this.pos.x = x + (spot() - x) * t;
        this.depth = this.depthTo * t;
      });
    }
    yield* drift.call(this, start + trips * EVERY + 3);
    yield* this.relax();
  }
}

export class GreaterScaup extends Aythya {
  static override diving: Partial<DiveProfile> = { depth: 7.5, bottomRun: 1, surfaceReach: 0.5, pries: 2, eatsBelow: 0.3 };
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Aythya marila',
    common: 'Greater Scaup',
    note: 'Drake: black head with a green gloss, black breast and tail, pale gray back, white flanks. The white wing stripe runs out into the primaries. Rafts of them winter on open water in Discovery Bay and off the Miller Peninsula, November to March. Winter flocks and rafts number in the thousands.',
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 30,
    call: 'a deep, purring scaup (the hen); the drake gives a soft, cooing whew',
    presence: [2, 2, 2, 1, 0, 0, 0, 0, 0, 1, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { flapRate: 7 };

  static override look: Partial<Look> = {
    length: 0.45,
    build: 0.85,
    neckLength: 0.2,
    headSize: 0.66,
    head: '#26302c',
    breast: '#1c1c1e',
    body: '#b8bcbc',
    belly: '#f6f6f2',
    wing: '#4a4a4c',
    wingBar: '#f4f4f2',
    tail: '#1c1c1e',
    beak: '#6a8aa8',
    legs: '#6a7078',
    eye: '#e8c020',
  };
  static override variants: Variants = {
    // The hen: brown with a white patch at the base of the bill and the same yellow eye.
    female: { faceSpot: '#f0eee8', head: '#5a4232', breast: '#5e4a3a', body: '#7a6a5a', belly: '#e8e4dc', wing: '#5a4e44', tail: '#4a3e34', beak: '#5a6a7a' },
  };

  static override behaviors: BehaviorTable<GreaterScaup> = {
    forage: {
      label: 'Dive',
      cue: 'Springs forward and goes under with a small jump, then pulls mussels and clams off the bottom. It comes up close to where it went down and swallows the bigger ones at the surface. In soft mud it pushes the bill in and opens and closes it fast while swimming forward.',
    },
  };

  // Larger, and it works the deeper water of open bays. Up to a minute under in the field [SB-GS].
  protected override diveTime = 4.5;
  protected override diveSpan = 8;
}

export class LesserScaup extends Aythya {
  static override diving: Partial<DiveProfile> = { surfaceReach: 5 };
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Aythya affinis',
    common: 'Lesser Scaup',
    note: 'Like a Greater Scaup but smaller, with a peaked rear crown and a white wing stripe only on the secondaries. Scarce on salt water; a few mixed in with scaup rafts or on freshwater ponds near Gardiner in winter and early spring. Winter flocks are dense, often hundreds and even thousands of birds.',
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 20,
    call: 'a harsh scaup (the hen); the drake gives a soft whew',
    presence: [1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1],
  };

  static override flight: Partial<FlightProfile> = { flapRate: 8, agility: 0.55 };

  static override look: Partial<Look> = {
    length: 0.42,
    build: 0.8,
    neckLength: 0.2,
    headSize: 0.62,
    crest: 'pointed',
    head: '#2e2c38',
    breast: '#1c1c1e',
    body: '#b4b8b8',
    belly: '#f4f4f0',
    wing: '#4a4a4c',
    wingBar: '#f4f4f2',
    tail: '#1c1c1e',
    beak: '#6a8aa8',
    legs: '#6a7078',
    eye: '#e8c020',
  };
  static override variants: Variants = {
    // The hen: brown with a white patch at the base of the bill and the same yellow eye.
    female: { faceSpot: '#f0eee8', head: '#5a4232', breast: '#5e4a3a', body: '#7a6a5a', belly: '#e8e4dc', wing: '#5a4e44', tail: '#4a3e34', beak: '#5a6a7a' },
  };

  static override behaviors: BehaviorTable<LesserScaup> = {
    forage: {
      label: 'Dive',
      cue: 'Goes under at a slant, stays down about 20 seconds, and comes up a few yards away. Small clams and snails are swallowed on the bottom; a bigger one is brought up. In mud it swims forward with the bill pushed in, opening and closing it fast. Then it dives again, over and over.',
    },
  };

  protected override diveTime = 4.5;
  protected override diveSpan = 6;
}

export class RingNeckedDuck extends Aythya {
  static override diving: Partial<DiveProfile> = { depth: 4.5, bottomRun: 2 };
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Aythya collaris',
    common: 'Ring-necked Duck',
    note: 'Drake: black back and peaked head, a white spur up the side of the breast, pale gray flanks and a bill with a white ring. The chestnut neck ring is hard to see. A bird of ponds and lakes; one or two may turn up in the bay after a freeze or a storm.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'a low, purring growl; usually silent',
    presence: [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1],
  };


  static override flight: Partial<FlightProfile> = { flapRate: 8, agility: 0.55 };

  static override behaviors: BehaviorTable<RingNeckedDuck> = {
    forage: {
      eats: 'eelgrass',
      label: 'Dive',
      cue: 'A small jump and it is under, in water only a few feet deep, for seeds, roots and pondweed, and now and then a snail. Unlike the scaups, it lives mostly on plants. In the shallows it also dabbles at the surface or tips up.',
    },
    takeoffRun: {
      label: 'Take off from the water',
      needs: 'water',
      cue: 'Springs up almost like a dabbling duck, without the long run most diving ducks need.',
    },
    flyTogether: { label: 'Spring up together', cue: SPRING_CUE('loose group') },
    // The sources have rafts on a tide for the scaups; this one is a bird of ponds.
    holdPlace: null,
  };

  static override look: Partial<Look> = {
    length: 0.4,
    build: 0.8,
    neckLength: 0.2,
    headSize: 0.62,
    crest: 'pointed',
    head: '#2a2630',
    breast: '#1e1e20',
    band: '#f6f6f2',
    body: '#2c2c30',
    belly: '#c4c8c8',
    wing: '#3c3c40',
    wingBar: '#9aa0a8',
    tail: '#1c1c1e',
    beak: '#6e7a88',
    // White at the base, a white ring near the tip, and the tip black.
    beakBands: [{ color: '#ffffff', from: 0, to: 0.12 }, { color: '#ffffff', from: 0.6, to: 0.78 }, { color: '#1c1c1e', from: 0.78, to: 1 }],
    legs: '#6a7078',
    eye: '#e8c020',
  };
  static override variants: Variants = {
    // The hen: gray-brown with a white eye ring, a paler face and a dark eye; a faint band on the bill and a dark tip.
    female: { beakBands: [{ color: '#b9c0c6', from: 0.6, to: 0.78 }, { color: '#2a2a2c', from: 0.78, to: 1 }], head: '#7a6e62', breast: '#6e5e50', band: undefined, body: '#6e5e50', belly: '#d8d2c8', wing: '#4e4640', eye: '#6a4a32', eyeRing: '#e8e4dc' },
  };

  // Shallow dives for plants and seeds. 10 to 30 s in the field [DU-DIVE], shortened.
  protected override diveTime = 4;
  protected override diveSpan = 5;
  protected override diveCount = 2;
  protected override springUp = 1;
  protected override runUp = 0;
  protected override twoLanes = true;

  /** Dives, and then tips up in the shallows. */
  override *forage(): Script {
    yield* super.forage();
    yield* this.tipUp(1, true);
  }
}

// ================================================================== Stifftails

export abstract class Oxyura extends Anatidae {
  // Two to ten feet of water in the field [DU-D]; here as far out as gives a flock of 15 the bottom it needs.
  static override diving: Partial<DiveProfile> = { depth: 8.5, strains: 1.6, kicksTogether: true };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Oxyura',
    common: 'Stifftails',
    note: 'Dumpy diving ducks with stiff, spiky tail feathers, often held cocked. The feet sit far back, so they barely walk and rarely fly.',
  };

  // Stub-winged: the heaviest takeoff run of any duck here.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 13, power: 0.3, agility: 0.35, flapRate: 10 };
  static override ecology: Partial<Ecology> = { groundSpeed: 1.5 };
  static override look: Partial<Look> = { build: 0.9, tailShape: 'pointed', tailCock: 0.5, beakLength: 0.8 };

  static override behaviors: BehaviorTable<Oxyura> = {
    forage: {
      eats: 'mud',
      label: 'Strain the mud',
      needs: 'water',
      cue: 'Dives at a slant to the bottom of shallow water, wings shut, kicking with both feet together, and strains mouthfuls of mud through its bill for midge larvae and seeds.',
    },
    slipAway: {
      label: 'Slip away under water',
      needs: 'water',
      flock: 'either',
      // It goes under from danger rather than fly [DAD, AOP], so a flock does this more often than it flies off (weight 2).
      weight: 3,
      cue: 'In danger it goes under rather than fly: it dives and swims off, or sinks slowly out of sight without a ripple.',
    },
    bubbleDisplay: {
      label: 'Bubble display',
      needs: 'water',
      cue: 'Close beside a hen, the drake cocks his tail over his back, swells his neck and drums his bill on his breast, eight or nine blows in about a second, faster and faster until the water froths, and ends with a low croak. A display of the breeding season.',
    },
  };

  protected override feeding: Feeding = 'dive';
  // About 20 s in the field [ODA-D], shortened like every dive.
  protected override diveTime = 2.6;
  protected override runUp = 10;

  /** Each dive starts well short of the mud it ends in, so it goes down at a slant [AOP]. */
  override *forage(): Script {
    // It swims to the mud, not flies, unless it is ashore: reluctant to fly [AU-D].
    if (!this.afloat) yield* this.toWater();
    for (let i = 0; i < this.diveCount; i++) {
      const [lo, hi] = this.mealRange() ?? this.world.swimRange()!;
      // The mud it can reach: out to where the bottom is as deep as it dives.
      const end = Math.min(hi, this.world.habitat.water!.from + this.diving.depth / SHELVE);
      const dir = this.pos.x > (lo + end) / 2 ? -1 : 1;
      if (!this.flock?.on) yield* this.moveOnGround(dir < 0 ? clamp(this.pos.x, lo + 7.4, end + 7) : clamp(this.pos.x, lo - 7, end - 7.4), 2);
      yield* this.diveUnder(this.diveTime, dir * 7.4);
      yield* this.lookAround(rand(0.6, 1.2));
    }
    yield* this.relax();
  }

  /** A hawk comes over, turns back and comes over again. The first time it dives and swims off, the second time it sinks where it is. In a flock they all do, from the one hawk. */
  *slipAway(): Script {
    const start = this.world.time;
    const first = this.group[0] === this;
    if (first) {
      const clock = this.world.time;
      let aim = this.pos.x + (this.pos.x > 82 ? -8 : 8);
      const hawk = new RedTailedHawk(this.world, false);
      this.flyOther(hawk, (t) => {
        const { x, turn } = hawkAt(t);
        // Low over the duck, wherever it has come up, each time.
        if (turn > 0 && turn < 1) aim = this.pos.x;
        return { x: Math.min(x, 118), y: 12 - 7 * Math.exp(-(((x - aim) / 13) ** 2)) };
      }, 2, () => {
        // Rolled edge-on as it turns about.
        const { turn } = hawkAt(this.world.time - clock);
        hawk.pose.roll = edgeOn(Math.abs(2 * turn - 1));
      });
    }
    yield* this.goUnder(start + (first ? 0 : rand(0, 0.4)));
  }

  private *goUnder(start: number): Script {
    const until = (t: number) => this.waitUntil(start + t);
    yield* this.toWater();
    if (this.pos.x < this.deepEnough + 4) yield* this.moveOnGround(this.inBoxX(this.deepEnough + 5), 2);
    const rest = this.restingPose();
    // Diving, it goes along the deep water, whichever way there is more of it.
    const dx = this.inBoxX(this.pos.x + (this.pos.x > 82 ? -1 : 1) * rand(9, 12)) - this.pos.x;
    for (const dives of [true, false]) {
      // When the hawk comes over it, well along on its dive or where it sinks.
      const over = dives ? (HAWK.from - this.pos.x - 0.8 * dx) / HAWK.speed : HAWK.back + (this.pos.x - HAWK.turnsAt) / HAWK.speed;
      yield* until(over - 3.8);
      // Head up, turned to it.
      this.pose.facing = dives ? 1 : -1;
      yield* this.poseTo({ neck: rest.neck + 0.3, neckExt: rest.neckExt + 0.3, head: 0.25 }, 0.2);
      yield* until(over - (dives ? 1.8 : 2.2));
      yield* this.poseTo({ neck: rest.neck, neckExt: rest.neckExt, head: 0 }, 0.15);
      const under = dives ? this.diveUnder(3.4, dx) : this.sinkUnder(1.8, 1.6);
      yield* this.alongside(under, () => (this.pose.murk = clamp((-this.pos.y - 1) / 2, 0, 1)), { after: true });
      this.pose.murk = 0;
    }
    yield* this.relax();
  }

  /** The drake (this one, or for a hen one that comes to her) displays three times close beside a hen. */
  *bubbleDisplay(): Script {
    yield* this.courtHen((drake, ...at) => drake.drumTo(...at), 1.15);
  }

  /** Swims up to a hen at x `hen` (waiting until she is `here`), about 20 cm (half a body length) of water between them [CB], and displays to her. */
  private *drumTo(hen: number, speed = 2.4, here = () => true): Script {
    yield* this.swimBeside(hen, 1.15, speed);
    while (!here()) yield;
    for (let i = 0; i < 3; i++) {
      yield* this.wait(0.6);
      yield* this.drum(Math.random() < 0.4 ? 8 : 9);
      yield* this.wait(0.5);
    }
    yield* this.relax();
  }

  /**
   * Tail over the back, neck swollen, then `blows` of the bill on the breast at a quickening pace and a croak, all in
   * about a second. The first blows only slosh the water; the later ones froth it at the breast [CB].
   */
  private *drum(blows: number): Script {
    const p = this.pose;
    const UP = { neck: 1.35, neckExt: 1.35, head: -0.95 };
    const DOWN = { neck: 1.0, neckExt: 1.05, head: -2 };
    yield* this.poseTo({ ...UP, tailAngle: 1.85, tailFan: 0.3, hunch: 0.5, throat: 1 }, 0.4);
    for (let i = 0, t = 0; i < blows; i++) {
      const gap = 0.13 - (0.07 * i) / (blows - 1);
      for (; t < gap; t += yield) {
        const k = (1 - Math.cos((2 * Math.PI * t) / gap)) / 2;
        for (const key of ['neck', 'neckExt', 'head'] as const) p[key] = UP[key] + (DOWN[key] - UP[key]) * k;
        // Each blow sends a wave through the breast.
        p.throat = 1 - 0.3 * k;
      }
      t -= gap;
      const breast = this.pos.x + p.facing * this.size * 0.3;
      if (i < 3) this.world.emit('splash', breast + p.facing * rand(0.2, 0.6), 0.05 - this.depth, { vx: p.facing * 2, vy: 1.5, gravity: 25, life: 0.3, r: 0.15 });
      else for (let n = 0; n < i; n++) this.world.emit('splash', breast + p.facing * rand(-0.7, 1.3), rand(-0.1, 0.25) - this.depth, { vx: p.facing * rand(0, 1), vy: 0, gravity: 0, life: rand(0.6, 1.3), r: rand(0.14, 0.3) });
    }
    // Head forward with the croak as the neck goes down, the tail farther over still.
    this.say('a low croak', 0.9);
    yield* this.poseTo({ neck: 0.5, neckExt: 1.3, head: 0, beakOpen: 0.25, tailAngle: 2.15 }, 0.1);
    yield* this.wait(0.08);
    yield* this.poseTo({ throat: 0, beakOpen: 0 }, 0.12);
    yield* this.relax(0.4);
  }
}

/**
 * The hawk's two passes (slipAway): in off the water from past the edge of the scene, over the ducks, about over the shore
 * at `turnsAt` in `turn` seconds, and back over them; `back` is when it has turned. `from` leaves the ducks time to swim out.
 */
const HAWK = { from: 142, speed: 11, turnsAt: 45, turn: 1.6, back: (142 - 45) / 11 + 1.6 };
const hawkAt = (t: number) => {
  const { from, speed, turnsAt, turn, back } = HAWK;
  const u = t - (back - turn);
  return { x: u < 0 ? from - speed * t : u < turn ? turnsAt - speed * u + (speed * u * u) / turn : turnsAt + speed * (t - back), turn: clamp(u / turn, 0, 1) };
};


export class RuddyDuck extends Oxyura {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Oxyura jamaicensis',
    common: 'Ruddy Duck',
    note: 'In winter plumage: gray-brown with a dark cap, and a gray bill. The drake’s cheek is plain white; a dark line crosses the hen’s. The tail is often cocked up. Small groups on the bay and coastal ponds, November to March. Winter flocks often sleep through the day in tight rafts.',
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 15,
    call: 'a soft chuck-uck-uck-uck-urrr (the display); otherwise silent',
    presence: [2, 2, 1, 0, 0, 0, 0, 0, 0, 1, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.38,
    neckLength: 0.15,
    headSize: 0.7,
    tailLength: 0.55,
    body: '#7a6e62',
    belly: '#d8d2c8',
    head: '#6a5e52',
    cap: '#2e2824',
    cheekPatch: '#f4f2ec',
    wing: '#5a5048',
    tail: '#2a2420',
    beak: '#6e747a',
    legs: '#7a8088',
    eye: '#1a1a1a',
  };
  static override variants: Variants = {
    // The hen: like the drake but with a dark line across the pale cheek.
    female: { cap: '#3a3028', cheekPatch: '#d6cfc0', cheekLine: '#3e342c' },
  };
}

// ==================================================================== Geese

export class CacklingGoose extends Branta {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Branta hutchinsii',
    common: 'Cackling Goose',
    note: 'Looks like a small Canada Goose, with a stubby bill, a rounder head and a short neck. Flocks drop in on the fields and shoreline near Gardiner and Sequim in fall, winter and spring, families together, and travel in Vs.',
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 25,
    call: 'ik-ik-ik (high and yelping)',
    presence: [1, 1, 1, 2, 1, 0, 0, 0, 1, 2, 2, 1],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 13, flapRate: 4.5, agility: 0.4 };

  static override look: Partial<Look> = {
    length: 0.65,
    build: 0.8,
    neckLength: 0.4,
    headSize: 0.65,
    beakLength: 0.45,
    head: '#1a1a1a',
    neck: '#1a1a1a',
    throat: '#f6f6f2',
    breast: '#cfc6b4',
    body: '#7e6e5a',
    belly: '#d8d0c0',
    wing: '#665a4a',
    tail: '#1a1a1a',
    beak: '#1a1a1a',
    legs: '#2a2a2a',
  };

  static override behaviors: BehaviorTable<CacklingGoose> = {
    flyInFormation: {
      label: 'Take off, then form a V',
      cue: 'The flock lifts off with high, squeaky honking and falls into a V in the air, the wings beating faster than a Canada Goose’s.',
    },
  };

  protected override formation: Formation = { height: 24, shapes: ['V', 'V'] };

  // Small and quick: shorter run, faster pecking than a Canada Goose.
  protected override grazeBites = 7;
  protected override runUp = 5;
}

export abstract class Anser extends Anatidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Anser',
    common: 'Gray and white geese',
    note: 'Geese with orange or pink bills and legs. They migrate in noisy lines and Vs, high up, and graze on fields and shorelines.',
  };

  static override flight: Partial<FlightProfile> = { power: 0.4, agility: 0.3, glide: 0.6, flapRate: 4 };
  // Winter flocks are families: about a third are birds of the year.
  static override ecology: Partial<Ecology> = { groundSpeed: 3.5, flockSize: 25, flockJuveniles: 0.3 };
  static override look: Partial<Look> = { neckLength: 0.42, headSize: 0.6, beakShape: 'stout', beakLength: 0.7, tailLength: 0.15 };

  static override behaviors: BehaviorTable<Anser> = {
    flyover: {
      label: 'Fly over, calling',
      cue: 'Lines and Vs cross high overhead, calling, and keep going.',
      flock: true,
      leaves: 'gone',
    },
    feedWithLookouts: {
      eats: 'grass',
      label: 'Graze with lookouts',
      cue: 'The flock grazes together, some birds with their heads up.',
      feeding: true,
      flock: true,
    },
    flyInFormation: {
      label: 'Take off in a V, calling',
      cue: 'The flock lifts off, climbs into lines and Vs, and calls on the way.',
      flock: true,
      weight: 2,
      leaves: true,
    },
  };

  protected override feeding: Feeding = 'graze';
  protected override runUp = 8;
  // As high as a migrating flock.
  protected override formation: Formation = { height: 30 };

  protected override restingPose() {
    return { ...super.restingPose(), neck: 1.15, neckExt: 1.1 };
  }

  *flyover(): Script {
    yield* this.travelInFormation(['off', 'pass'], this.formation, 0.3);
  }
}

export class SnowGoose extends Anser {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Anser caerulescens',
    common: 'Snow Goose',
    note: 'White with black wingtips, a pink bill with a dark grin patch and pink legs. A passage migrant between the Fraser and Skagit deltas and Dungeness: mostly high flocks overhead in March and April and from October to December, seldom on the bay itself. Young birds are dusky gray through their first winter and travel with their parents. Up to 55,000 winter in western Washington, usually in large flocks.',
  };

  static override variants: Variants = {
    // First winter: dusky gray-brown above and on the head and neck, with a dark bill and legs.
    juvenile: { body: '#a6a199', head: '#9b968e', wing: '#8a857c', tail: '#9f9a92', belly: '#e4e2dc', beak: '#5e5a58', legs: '#6e6862' },
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 30,
    call: 'houk-houk-houk (nasal, from a whole flock)',
    presence: [1, 1, 0, 1, 0, 0, 0, 0, 0, 1, 2, 1],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 15, flapRate: 4 };

  static override look: Partial<Look> = {
    length: 0.7,
    build: 0.75,
    neckLength: 0.4,
    body: '#f8f8f6',
    belly: '#f8f8f6',
    head: '#f8f8f6',
    wing: '#eeeeec',
    tail: '#f4f4f2',
    wingTip: '#1c1c1e',
    beak: '#e87a8a',
    legs: '#d86a7a',
    eye: '#2a2420',
  };

  static override behaviors: BehaviorTable<SnowGoose> = {
    forage: {
      eats: ['eelgrass', 'grass'],
      label: 'Graze or dig for roots',
      cue: 'Walks over wet ground or wades in the shallows with the head down, digging with its stout bill and pulling up roots and stems. It also crops short new grass and picks up fallen grain.',
    },
    flyover: {
      label: 'Fly over, calling',
      cue: 'Long slanting lines and loose Vs cross high overhead, calling almost without a break, and keep going.',
    },
    feedWithLookouts: {
      eats: 'grass',
      label: 'Graze in a packed flock',
      cue: 'A packed flock feeds in a constant clamor, some birds with their heads up. If an eagle comes near, the noise stops, and a moment later the whole flock goes up at once.',
    },
    flyInFormation: {
      label: 'Rise all at once, then form a V',
      cue: 'The whole flock goes up at once in a roar of wings and voices, circles as it climbs, and then pulls apart into long lines and Vs.',
    },
  };

  // The highest flocks of any goose here.
  protected override formation: Formation = { height: 30 };
  protected override clamors = true;
  protected override digs = true;

  /** It never tips up: on deep water there is nothing for it. */
  protected override outOfBox(key: string): boolean {
    return key === 'forage' ? !this.canReach('grass') && !this.freeDigSpot() : super.outOfBox(key);
  }

  /** Digs in the shallows, first cropping the grass if that is where it is; in a flock, whichever its room has. */
  override *forage(): Script {
    const wet = !!this.freeDigSpot();
    if (this.canReach('grass') && !(wet && this.afloat)) {
      this.feedOn('grass');
      yield* this.travelTo(this.foodSpot(4));
      yield* this.crop(2);
    }
    if (wet) {
      this.feedOn('eelgrass');
      yield* this.digInShallows(3);
    }
    yield* this.relax();
  }

  /** The whole flock up at once, round in a wide loop as it climbs, and then into formation. */
  override *flyInFormation(): Script {
    const f = this.flock;
    if (!f) return yield* this.fly();
    const { dir } = this.runway(f);
    const from = f.center();
    const joins = { at: this.world.time + 0.3, from, rank: this.placeIn() };
    const mid = clamp(from.x, 30, 70);
    // On its way across again when it has been round once.
    const turns = [[1, 14], [-1, 22], [1.6, 30]].map(([side, y]) => ({ x: mid + side * dir * 14, y }));
    this.say(this.ecology.call, 3);
    if (!this.airborne) yield* this.takeOff(turns[0]);
    yield* this.wheelThrough(turns, { speed: 0.5, spread: { x: 14, y: 5 }, arch: 2, joins });
    yield* super.flyInFormation();
  }
}

export class GreaterWhiteFrontedGoose extends Anser {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Anser albifrons',
    common: 'Greater White-fronted Goose',
    note: 'Gray-brown with a white patch around the base of the pink bill, black bars on the belly and orange legs. A migrant in small groups, mostly April and again from September to October, often calling overhead. Young birds lack the white face and the belly bars.',
  };

  static override variants: Variants = {
    // No white at the bill base and no black belly bars; the bill is duller.
    juvenile: { throat: undefined, spots: undefined, beak: '#d4a56e' },
  };

  static override ecology: Partial<Ecology> = {
    flockSize: 12,
    call: 'wik-wik-wik, lyo-lyok (high and laughing)',
    presence: [0, 0, 1, 2, 1, 0, 0, 0, 1, 2, 1, 0],
  };

  // Cruising 17.8 m/s on average [PEN].
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 18, flapRate: 4.5 };

  // Cues and their sources: research/birds/anatidae.md.
  static override behaviors: BehaviorTable<GreaterWhiteFrontedGoose> = {
    forage: {
      eats: ['grass', 'fallenSeed', 'eelgrass'],
      label: 'Graze or tip up',
      cue: 'Walks over short grass with its head down, cropping new growth and picking up fallen seed. In shallow water it upends for weed like a dabbling duck, tail up and head straight down.',
    },
    flyover: {
      label: 'Fly over, calling',
      cue: 'A wavering line or a V crosses overhead, gabbling and laughing the whole way in high-pitched voices, and keeps going.',
    },
    feedWithLookouts: {
      eats: 'grass',
      label: 'Graze with lookouts',
      cue: 'The flock grazes together, and at any moment some birds have stopped to look, neck stretched up, before they go back to feeding while others look up.',
    },
    flyInFormation: {
      label: 'Take off in a V, calling',
      cue: 'The flock lifts off, climbs into wavering lines and Vs, and calls back and forth on the way.',
    },
  };

  /** Ashore and on the water, starting where it is; a flock only where its room has the food. */
  override *forage(): Script {
    const afloat = this.afloat;
    const wet = this.canReach('eelgrass');
    if (wet && afloat) yield* this.upendFor('eelgrass');
    if (this.canReach('grass')) {
      this.feedOn('grass');
      yield* this.travelTo(this.foodSpot(4));
      yield* this.crop(this.grazeBites);
    }
    if (this.canReach('fallenSeed')) {
      this.feedOn('fallenSeed');
      // The middle row: at its feet, clear of the grass.
      yield* this.crop(3, { row: SEED_ROWS[1] });
    }
    yield* this.relax(0.3);
    if (wet && !afloat) yield* this.upendFor('eelgrass');
  }

  /** Tail up and head straight down. */
  protected override get tipAngle(): number {
    return 1.4;
  }

  private *upendFor(plants: FoodKind): Script {
    this.feedOn(plants);
    yield* this.tipUp(2, true);
  }

  static override look: Partial<Look> = {
    length: 0.72,
    build: 0.75,
    body: '#8a7c6a',
    belly: '#d8d0c0',
    head: '#7a6a58',
    throat: '#f6f4ee',
    spots: '#2a2622',
    wing: '#6c6050',
    tail: '#4a4238',
    beak: '#e8885a',
    legs: '#e8902a',
  };

  protected override formation: Formation = { height: 26 };
}

// ===================================================================== Coots

export abstract class Gruiformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Gruiformes',
    common: 'Cranes, rails and coots',
    note: 'A mixed order of marsh and wetland birds with long legs or long toes. The rails and coots in it are weak, reluctant fliers.',
  };
}

export abstract class Rallidae extends Gruiformes {
  static override diving: Partial<DiveProfile> = { depth: 2.5 };
  // Tipping up it goes all the way, stern high, as a dabbler does [AU, NPS].
  protected override reach = 1.4;
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Rallidae',
    common: 'Rails, gallinules and coots',
    note: 'Thin-bodied marsh birds that walk with a jerking head and flicking tail. Coots keep it up on open water, pumping the head back and forth as they swim.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, power: 0.3, agility: 0.35, braking: 0.2, glide: 0.2, flapRate: 6, ceiling: 10 };
  static override ecology: Partial<Ecology> = { flockSize: 20, perches: [], gait: 'walk', groundSpeed: 3.5, headBob: true, swims: true, posture: 0.12 };
  static override look: Partial<Look> = { build: 0.8, neckLength: 0.2, legLength: 0.2, tailLength: 0.1, wingSpan: 1.6, headSize: 0.6, beakShape: 'stout', beakLength: 0.6 };

  static override behaviors: BehaviorTable<Rallidae> = {
    fly: {
      label: 'Fly to a new spot',
      cue: 'Off the water it runs a long way across the surface, wings flapping hard and feet slapping, before it lifts off; then a short flight, low over the water.',
      weight: 2,
    },
    paddle: {
      label: 'Swim, head pumping',
      cue: 'Swims with the head pumping forward and back.',
      weight: 2,
    },
    forage: {
      eats: 'eelgrass',
      label: 'Dive and tip up',
      cue: 'Dives from the surface and comes up with a strand of green in the bill, and a neighbour chases it, trying to snatch it. It also tips up in the shallows like a dabbling duck.',
    },
    graze: {
      eats: 'grass',
      label: 'Graze ashore',
      feeding: true,
      cue: 'Comes out of the water and walks the shore, cropping the grass. Flocks often forage along the shore or on lawns.',
    },
    bunchUp: {
      label: 'Bunch up against an eagle',
      needs: 'water',
      cue: 'When a Bald Eagle flies over, the scattered flock swims together into a tight pack and splashes hard, raising a confusion of spray; when the eagle stoops, the birds under it dive.',
      flock: true,
    },
  };

  override *fly(): Script {
    if (this.afloat) return yield* this.runAndFly();
    const spot = this.waterSpot();
    if (spot) yield* this.flyOver(spot);
    yield* this.relax();
  }

  *paddle(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    yield* this.toWater();
    const dir = this.pos.x > 75 ? -1 : 1;
    yield* this.moveOnGround(clamp(this.pos.x + dir * rand(8, 14), water.from + 4, 95));
    yield* this.relax();
  }

  /** Coots come ashore to graze, alone or as a flock [AU, BW, BOW]. */
  override get crossesShore(): boolean {
    return true;
  }

  /**
   * Both methods for the weed in one run: dives with a neighbour chasing the diver to snatch the weed it brings up
   * (the first dive), then tips up in the shallows.
   */
  override *forage(): Script {
    const range = this.world.swimRange();
    if (!range) return;
    yield* this.toWater();
    // The neighbour that will chase it, swimming nearby from the start.
    const [thief] = this.company(1, [range[0] + 2, range[1] - 2]) as this[];
    // Until it comes for the weed it keeps out of the forager's way, swimming aside if the forager comes up near it.
    let chasing = false;
    if (thief)
      this.others = (dt) => {
        const gap = thief.pos.x - this.pos.x;
        if (chasing || Math.abs(gap) > 1.3 * this.size) return;
        const side = gap > 0 ? (this.pos.x < range[1] - 1.3 * this.size ? 1 : -1) : this.pos.x > range[0] + 1.3 * this.size ? -1 : 1;
        thief.pose.facing = side;
        thief.pos.x = clamp(thief.pos.x + side * 8 * dt, range[0], range[1]);
      };
    for (let i = 0; i < 2; i++) {
      yield* this.poseTo({ pitch: -0.3, neck: 0.3, head: -0.8 }, 0.2);
      const m = this.mealRange();
      const dir = (m ? (m[0] + m[1]) / 2 > this.pos.x : this.pos.x <= 80) ? 1 : -1;
      yield* this.diveUnder(1.6, dir * rand(2, 4), 0.4);
      if (i === 0 && this.pose.carry && thief) {
        chasing = true;
        yield* this.snatchedAt(thief, range);
        chasing = false;
      }
      if (this.pose.carry) yield* this.swallow();
    }
    yield* this.tipUp(2, true);
  }

  /** Out of the water onto the shore: it swims in to the edge and walks out, then grazes along the shore [AU, BW]. */
  *graze(): Script {
    const water = this.world.habitat.water;
    if (water && this.afloat) {
      yield* this.moveOnGround(water.from + 1);
      // On up the shore to the near end of the grass.
      const m = this.mealRange(true);
      yield* this.moveOnGround(this.world.clampLand(m ? m[1] + 1 : water.from - 6));
    }
    yield* this.grazeOnLand();
  }

  /** Up with weed: a neighbour swims at it to snatch the weed, and it makes off a short way, the other close behind. */
  private *snatchedAt(thief: this, range: [number, number]): Script {
    // It keeps hold of the weed, and makes off away from the neighbour, which comes at it from where it is.
    this.hold(this.pose.carry);
    const away: 1 | -1 = thief.pos.x > this.pos.x ? -1 : 1;
    const t0 = thief.pos.x;
    const b0 = this.pos.x;
    const near = clamp(this.pos.x - away * this.size * 0.9, range[0], range[1]);
    thief.pose.facing = near >= t0 ? 1 : -1;
    // In at it, neck out for the weed.
    yield* this.tween(Math.max(0.6, Math.abs(near - t0) / 8), (t) => {
      thief.pos.x = t0 + (near - t0) * t;
      thief.pose.neck = 0.1;
      thief.pose.neckExt = 0.4 * t;
      thief.pose.stride = Math.sin(t * 30);
    });
    // A short chase, about a second [TR13], both running over the surface, the neighbour close behind.
    thief.pose.facing = away;
    const run = Math.min(8, away > 0 ? range[1] - b0 : b0 - range[0]);
    // It flees head up; the neighbour charges head low and level [GU52].
    yield* this.runOnWater(b0 + away * run, 1, { pitch: 0.2, neck: 0.8 }, (clock, dt) => {
      thief.pos.x = near + (this.pos.x - b0);
      thief.pose.neck = 0.05;
      thief.pose.pitch = 0;
      this.patterStep(thief, clock, dt);
    });
    thief.pose.patter = thief.pose.stride = thief.pose.flap = 0;
    thief.pose.wings = 'folded';
    thief.pose.neckExt = 0;
    // It gives up and swims off, out of the way, toward open water.
    const off = thief.pos.x;
    const out = clamp(Math.max(off, this.pos.x) + 12, range[0], range[1]);
    thief.pose.facing = out >= off ? 1 : -1;
    yield* this.tween(1.6, (t) => {
      thief.pos.x = off + (out - off) * t;
      thief.pose.stride = Math.sin(t * 30);
    });
    thief.pose.stride = 0;
  }

  /** The flock packs and splashes as an eagle comes over (drawn by the flock's lead); when it stoops, the birds under it dive. */
  *bunchUp(): Script {
    const lead = this.flock?.lead ?? this;
    const range = this.world.swimRange();
    const start = this.world.time;
    // The eagle's pass, on the world clock so every bird of the flock sees the same one: in from the land side high,
    // low over the raft, a stoop at its middle, then away up over the water.
    const over = this.flock ? this.flock.center().x : this.pos.x;
    const stoopAt = 7;
    if (lead === this && range) {
      const xs = [over - 70, over, over + 70];
      const path = (t: number) => {
        // Half way across, right over the raft, at the stoop.
        const u = clamp(t / (2 * stoopAt), 0, 1);
        const x = xs[0] + (xs[2] - xs[0]) * u;
        const dip = Math.exp(-(((t - stoopAt) / 0.8) ** 2));
        return { x, y: 14 - 8 * Math.sin(Math.PI * u) + 0 - 4.5 * dip };
      };
      // Slow, deep beats, the wings swept back in the stoop.
      this.flyOther(new BaldEagle(this.world, false), path, 1.5, (t) => {
        this.party[0].pose.sweep = Math.exp(-(((t - stoopAt) / 0.6) ** 2));
      });
    }
    yield* this.raftTogether(true, {
      spacing: 1,
      splashes: 6,
      then: function* (this: Rallidae): Script {
        // Splash on until the stoop; the birds under it go under, the rest beat the water.
        while (this.world.time < start + stoopAt - 0.3) {
          if (Math.random() < 0.35) this.world.burst('splash', this.pos.x, 0, 3, this.pose.facing);
          this.pose.flap = 0;
          yield* this.wait(0.25);
        }
        if (Math.abs(this.pos.x - over) < 4) {
          // Up a little way off, then back to its place in the pack, not onto a neighbour's.
          const home = this.pos.x;
          yield* this.diveUnder(1.4, this.surfaceBeside());
          yield* this.moveOnGround(home, 1, true);
        } else for (let k = 0; k < 4; k++) {
          this.world.burst('splash', this.pos.x, 0, 4, this.pose.facing);
          yield* this.wait(0.25);
        }
        // Spray on until the eagle is gone.
        while (this.world.time < start + 2 * stoopAt - 1.5) {
          if (Math.random() < 0.35) this.world.burst('splash', this.pos.x, 0, 3, this.pose.facing);
          yield* this.wait(0.25);
        }
      }.bind(this),
    });
  }
}

export abstract class Fulica extends Rallidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Fulica',
    common: 'Coots',
    note: 'Slate-black swimmers with a white bill and a frontal shield on the forehead. Each toe has its own lobe of skin, so the foot paddles like a webbed one but still grips the ground.',
  };

  static override behaviors: BehaviorTable<Fulica> = {
    patter: {
      label: 'Patter across the water',
      cue: 'Runs along the surface with the wings beating and the lobed feet slapping the water, in a chase and before a takeoff. A territorial coot charges an intruder with its head low and level; the rival runs off ahead of it head up and, closely pursued, dives to escape. To fly, it runs a long way before it lifts off.',
    },
  };

  /** A chase: it charges a rival, both run over the water, the rival dives; then it runs and takes off. */
  *patter(): Script {
    const range = this.world.swimRange();
    if (!range) return;
    yield* this.toWater();
    if (!this.afloat) return;
    const dir: 1 | -1 = this.pos.x - range[0] > range[1] - this.pos.x ? -1 : 1;
    const [rival] = this.company(1, [range[0] + 1, range[1] - 1]) as this[];
    if (!rival) return yield* this.runAndFly();
    rival.pos.x = clamp(this.pos.x + dir * this.size * 2.5, range[0] + 1, range[1] - 1);
    rival.pose.facing = -dir as 1 | -1;
    this.pose.facing = dir;
    this.say(this.ecology.call, 2);
    // The charge: neck out level, head low, swimming fast at it.
    const CHARGE = { neck: 0.05, neckExt: 0.5, head: -0.1, pitch: 0 };
    yield* this.poseTo(CHARGE, 0.3);
    yield* this.moveOnGround(clamp(rival.pos.x - dir * this.size * 1.1, range[0], range[1]), 1.6);
    // Both splatter away over the water, the rival ahead with its head up and the chaser closing on it.
    rival.pose.facing = dir;
    Object.assign(rival.pose, { neck: 1.3, neckExt: 0.3, head: 0.2, pitch: 0.25 });
    const r0 = rival.pos.x;
    const run = clamp(rival.pos.x + dir * 12, range[0] + 1, range[1] - 1) - r0;
    const to = r0 + run - dir * this.size * 0.8;
    yield* this.runOnWater(to, 1.6, { ...CHARGE, pitch: 0.1 }, (t, dt) => {
      rival.pos.x = r0 + run * Math.min(1, t / 1.6);
      this.patterStep(rival, t, dt);
    });
    rival.pose.patter = rival.pose.stride = rival.pose.flap = 0;
    rival.pose.wings = 'folded';
    // Closely pursued, it dives; the chaser pulls up behind it.
    yield* rival.diveUnder(1.6, dir * rand(2, 3));
    yield* this.relax(0.3);
    // Then a takeoff run, off the way it came.
    yield* this.runAndFly();
  }
}

export class AmericanCoot extends Fulica {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Fulica americana',
    common: 'American Coot',
    note: 'Slate-black with a white bill, a reddish-brown spot near the tip, and white patches under the tail. Not a duck, though it swims like one. Gathers on the sheltered corners of Discovery Bay from fall to spring. Flocks bunch together tightly and splash when an eagle passes low.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'beach',
    call: 'puhk, puhk, kuk-kuk-kuk (a hollow, clucking croak)',
    presence: [2, 2, 2, 1, 0, 0, 0, 0, 1, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.38,
    neckLength: 0.18,
    body: '#3a4044',
    belly: '#4a5156',
    head: '#22272a',
    wing: '#30363a',
    tail: '#22272a',
    beak: '#f1efe8',
    legs: '#a9b070',
    eye: '#8a2a1e',
  };
}

// ============================================================== Plovers, sandpipers

export class SemipalmatedPlover extends Charadrius {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Charadrius semipalmatus',
    common: 'Semipalmated Plover',
    note: 'Brown above, white below, with one dark breast band, an orange bill with a dark tip and orange legs. Smaller than a Killdeer. Migrants stop on the sand and wet gravel at Gardiner in May and from July to September.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 7 };

  static override behaviors: BehaviorTable<SemipalmatedPlover> = {
    forage: {
      eats: 'sandCritters',
      label: 'Run, stop, peck',
      cue: 'Runs a few quick steps with its head up, stops dead and stands still to look, then dabs at a worm or a small crustacean. Sometimes it holds one foot forward and trembles it on the sand to make prey move.',
    },
  };

  static override ecology: Partial<Ecology> = {
    // 30 or 40 (Bent 1929); several hundred is the top of the range, on migration. Flocks smaller and more spread out than other shorebirds' (Birds of the World).
    flockSize: 35, flockSpacing: 2,
    call: 'chu-WEE (a rising, two-note whistle)',
    presence: [0, 0, 0, 1, 2, 1, 1, 2, 2, 1, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.18,
    legLength: 0.3,
    beakLength: 0.4,
    body: '#8c7a62',
    belly: '#f6f4ee',
    head: '#8c7a62',
    throat: '#f6f4ee',
    cap: '#3a3028',
    band: '#25211e',
    wing: '#7a6a54',
    tail: '#6a5c48',
    beak: '#e0902a',
    beakBands: [{ color: '#1e1a18', from: 0.55, to: 1 }],
    legs: '#d8902a',
    eye: '#1c1410',
    eyeRing: '#e0a82a',
  };

  // Short dashes and many stops: it hunts the same small patch of gravel.
  protected override runLength = 2.5;
  protected override runCount = 6;
}

export abstract class Numenius extends Scolopacidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Numenius',
    common: 'Curlews',
    note: 'The largest sandpipers, with a long bill that curves downward. They reach into burrows for crabs and worms.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 17, power: 0.5, glide: 0.5, flapRate: 4 };
  static override ecology: Partial<Ecology> = { flockSize: 6, gait: 'walk', groundSpeed: 5, posture: 0.3 };
  static override look: Partial<Look> = { build: 0.4, neckLength: 0.28, legLength: 0.5, wingSpan: 2.2, headSize: 0.6, beakLength: 3 };

  static override behaviors: BehaviorTable<Numenius> = {
    forage: {
      eats: 'sandCritters',
      label: 'Hunt crabs',
      cue: 'Walks the flats watching for crabs and runs to catch one before it reaches its burrow, or reaches in after it with the curved bill. If water is near, it rinses the mud off the crab. It turns it in its bill, breaking off legs and usually the largest claw, and swallows it.',
    },
    roostTogether: {
      label: 'Roost together at high tide',
      cue: 'At high tide the birds gather in a dense roost, often a long flight from the flats where they feed. They squat on the sand or stand on one leg with the bill tucked into the back, and at least one stays on guard.',
      flock: true,
    },
  };

  /** The head tipped down a little, so the curved bill sets off level and droops to its tip. */
  protected override restingPose() {
    return { ...super.restingPose(), head: -0.15 };
  }

  /**
   * Hunts by sight: long, often fast walks with one peck, jab or probe at the end of each, most of them for nothing (39% pecks, 38% jabs
   * up to half the bill deep, 23% probes, Dann 1993), and a run at a crab it has seen: one caught on the mud, one followed into its burrow.
   */
  override *forage(): Script {
    yield* this.toGround();
    const burrow = Math.random() < 0.5 ? 0 : 1;
    for (let i = 0; i < 2; i++) {
      for (let n = 0; n < 2 && !this.takeLead(); n++) yield* this.tryOnce();
      yield* this.chaseCrab(i === burrow);
    }
    yield* this.relax();
  }

  /** On to another spot, a look, and one stab at it, for nothing. */
  private *tryOnce(): Script {
    yield* this.moveOnGround(this.stopSpot(9, this.size * 0.6), rand(1, 1.8));
    yield* this.poseTo({ neck: 0.7, head: -0.45 }, 0.15);
    yield* this.wait(rand(0.2, 0.5));
    const k = Math.random();
    if (k < 0.39) yield* this.peck(1, 1, false);
    else {
      yield* this.poseTo(this.over, 0.15);
      yield* this.bore(k < 0.77 ? rand(0.2, 0.45) : rand(0.55, 0.9));
    }
    yield* this.relax();
  }

  /** Runs at a crab: snapped up on the mud, or gone down its burrow just ahead of the bird, which reaches in after it. */
  private *chaseCrab(burrow: boolean): Script {
    const dir = this.pose.facing;
    const over = Math.abs(this.billWith({ ...this.over, facing: dir }).x - this.pos.x);
    yield* this.chaseOnFoot(9, burrow ? { off: over, dry: true } : {});
    let hole = null as ReturnType<World['cut']> | null;
    if (burrow) {
      const crab = [this.world.prey, ...this.world.chased].find((q) => q?.by === this.me);
      const at = this.pos.x + this.pose.facing * over;
      const dug = (hole = this.world.cut(at, -0.5, 0, 1, this.me, this.depth));
      yield* this.tween(0.25, (t) => {
        dug.w = 1.1 * t;
        if (crab) (crab.scale = 1 - 0.95 * t), (crab.y = -0.4 * t);
      });
      if (crab) crab.scale = 0.01;
      yield* this.poseTo(this.over, 0.15);
      yield* this.bore(rand(0.55, 0.9), rand(0.3, 0.7));
      this.takeOrHide(true);
    } else yield* this.seize();
    if (this.pose.carry) {
      this.hold(this.pose.carry);
      yield* this.rinse();
      yield* this.workCrab();
    }
    // The mud closes over the burrow as it opened.
    if (hole) yield* this.tween(0.25, (t) => void (hole.w = 1.1 * (1 - t)));
  }

  /** Carries the crab to the water, if that is near, and dips it. */
  private *rinse(): Script {
    const water = this.world.habitat.water;
    const x = (water?.from ?? Infinity) + 1 - this.groundReach;
    if (Math.abs(x - this.pos.x) > 12 || !this.inBox({ x, y: 0 })) return;
    yield* this.relax();
    yield* this.moveOnGround(x, 1.3);
    this.pose.facing = 1;
    for (let i = 0; i < 2 && this.pos.x + this.groundReach > water!.from; i++) {
      yield* this.reachDown(this.peckPose(1, 0), 0.2, -0.2);
      this.world.burst('splash', this.billTip().x, 0, 3);
      yield* this.poseTo({ neck: 0.1, head: -0.8 }, 0.15);
    }
  }

  /** Turns the crab over in the bill, legs breaking off, and swallows it. */
  private *workCrab(): Script {
    const rest = this.restingPose();
    yield* this.poseTo({ pitch: rest.pitch, neck: rest.neck, head: -0.1, crouch: 0 }, 0.25);
    for (let i = 0; i < 4; i++) {
      yield* this.poseTo({ beakOpen: 0.3, head: 0.1, carryTurn: i % 2 ? -0.8 : 1.4 }, 0.13);
      yield* this.poseTo({ beakOpen: 0, head: -0.1 }, 0.1);
      const bill = this.billTip();
      if (i % 2) this.world.burst('chip', bill.x, bill.y, 2, 0, { speed: 0.4, r: 0.12 });
      yield* this.wait(0.12);
    }
    yield* this.poseTo({ carryTurn: 0 }, 0.12);
    yield* this.tossDown();
  }
}

export class Whimbrel extends Numenius {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Numenius phaeopus',
    common: 'Whimbrel',
    note: 'A large, brown shorebird with a bill bent sharply down and a striped crown with a pale center. Migrants work the Gardiner tideline and the Miller Peninsula beaches in May and from July to September. In spring, groups of up to several hundred gather on farmland.',
  };

  static override ecology: Partial<Ecology> = {
    // Spring groups of up to several hundred (BirdWeb); 30 is the most a flock draws (FLOCK_CAP).
    flockSize: 30,
    call: 'bibibibibibibi (a rapid, rippling whistle)',
    presence: [0, 0, 0, 1, 2, 0, 1, 2, 2, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.43,
    body: '#8a7660',
    belly: '#d8d0c0',
    head: '#8a7660',
    cap: '#4e4034',
    eyeLine: '#f0e8d8',
    breast: '#b8a890',
    wing: '#7a6650',
    tail: '#6a5a46',
    underwing: '#a4927a',
    beak: '#2a2420',
    beakBend: 0.1,
    legs: '#5a6068',
    eye: '#1c1410',
  };
}

export abstract class Limnodromus extends Scolopacidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Limnodromus',
    common: 'Dowitchers',
    note: 'Medium sandpipers with a very long, straight bill. They feed in dense flocks in shallow water, often up to the belly.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 6, cruiseSpeed: 15 };
  static override ecology: Partial<Ecology> = { gait: 'walk', groundSpeed: 5, posture: 0.2 };
  static override look: Partial<Look> = { build: 0.5, neckLength: 0.12, legLength: 0.35, headSize: 0.6, beakShape: 'needle', beakLength: 2.4 };

  static override behaviors: BehaviorTable<Limnodromus> = {
    forage: {
      eats: 'sandCritters',
      label: 'Probe one patch',
      cue: 'Stands in the shallows, sometimes belly deep, and drives its long bill straight down about once a second, like a slow sewing machine: quick jabs, and deeper probes held in with a quiver, feeling for worms, small clams and crustaceans. After half a minute it walks on a few steps and starts on a new patch.',
    },
    roostTogether: {
      label: 'Rest in the marsh at high tide',
      cue: 'At high tide it goes to the marsh or meadow behind the beach to rest and sleep. There it sits tight until something is nearly upon it, and then the birds flush one at a time.',
      flock: true,
    },
  };

  // Mostly in standing water, and along its edge.
  protected override wades = true;
  protected override feeds: [number, number] = [-8, 6];

  /** One patch for close to half a minute, a brisk walk on, and a start on the next (Burton's timed birds, research/birds/scolopacidae.md). */
  override *forage(): Script {
    const spot = (ok: (x: number) => boolean) => {
      let x = this.foodSpot(99).x;
      for (let k = 0; k < 40 && !ok(x); k++) x = this.foodSpot(99).x;
      return x;
    };
    const wet = this.world.habitat.water?.from ?? 0;
    const x = spot((q) => q > wet - 0.5);
    yield* this.travelTo({ x, y: this.restY(x) });
    yield* this.workPatch(rand(23, 28));
    yield* this.relax();
    yield* this.moveOnGround(spot((q) => Math.abs(q - this.pos.x) > this.size * 0.6), 1.5);
    yield* this.workPatch(rand(5, 7));
    yield* this.relax();
  }

  /** About one thrust a second round one spot: half quick jabs, half probes held in; now and then a slow step, or round to the other side. */
  private *workPatch(seconds: number): Script {
    const end = this.world.time + seconds;
    const c = this.pos.x;
    yield* this.poseTo(this.over, 0.25);
    this.turnToFood(() => this.pos.x + this.pose.facing * this.groundReach);
    // Never three of a kind in a row, so the rhythm stays even.
    let [before, held] = [false, true];
    for (let i = 1; this.world.time < end; i++) {
      [before, held] = [held, before === held ? !held : Math.random() < 0.52];
      yield* this.bore(held ? rand(0.33, 0.95) : rand(0.15, 0.45), held ? rand(0.75, 1.6) : 0, i % 7 === 3);
      if (i % 4) continue;
      const dir = Math.abs(this.pos.x - c) > this.size * 0.2 ? Math.sign(c - this.pos.x) : Math.random() < 0.4 ? -this.pose.facing : this.pose.facing;
      const x = this.pos.x + dir * this.size * 0.15;
      const m = this.mealRange();
      const bill = x + dir * this.groundReach;
      if (!m || (bill > m[0] && bill < m[1] && x < this.wadeMax())) yield* this.moveOnGround(x, 0.3);
    }
  }

  /** Up in the grass above the beach, not on the sand by the water (Bent 1927). */
  override *roostTogether(): Script {
    const x = 18;
    this.flock?.moveTo(x);
    yield* super.roostTogether({ around: x, spacing: 0.9 });
  }
}

export class ShortBilledDowitcher extends Limnodromus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Limnodromus griseus',
    common: 'Short-billed Dowitcher',
    note: 'A stocky sandpiper with a bill about three times the length of the head, a pale line over the eye and a white wedge up the back in flight. Breeding birds are orange below. Migrants on the Discovery Bay flats in May and from July to September. At the spring peak they can number in the tens of thousands at Grays Harbor.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'tu-tu-tu (a quick, mellow triple whistle)',
    presence: [0, 0, 0, 1, 2, 0, 2, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.28,
    body: '#7a6a58',
    belly: '#c9824f',
    head: '#8a7a68',
    cap: '#4a3e32',
    eyeLine: '#efe6d4',
    spots: '#3a3028',
    wing: '#5f5448',
    tail: '#d8d0c0',
    rump: '#f6f3ea',
    wingEdge: '#e6e0d2',
    beak: '#2a2a2a',
    legs: '#8a9a5a',
    eye: '#1a1410',
  };
}

export abstract class Phalaropus extends Scolopacidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Phalaropus',
    common: 'Phalaropes',
    note: 'Sandpipers that swim, with lobed toes. The female is the brighter sex and the male raises the young. Outside the breeding season they live on the open sea.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 14, flapRate: 9, agility: 0.8 };
  static override ecology: Partial<Ecology> = { gait: 'walk', groundSpeed: 2.5, swims: true, posture: 0.2 };
  static override look: Partial<Look> = { build: 0.5, neckLength: 0.18, legLength: 0.15, headSize: 0.7, beakShape: 'needle', beakLength: 1.1 };

  // On the water, not in rows on the ground.
  protected override rowsDeep = 1;
  protected override twoLanes = true;

  static override behaviors: BehaviorTable<Phalaropus> = {
    // It lives on the water; no source has it roosting on a beach (research/birds/scolopacidae.md).
    roostTogether: null,
    forage: {
      eats: 'plankton',
      label: 'Spin on the water',
      cue: 'Spins on the water like a top, about once a second, pecking two or three times in each turn. Its kicking feet push the surface water away, so deeper water rises and brings tiny animals up to its bill.',
    },
  };

  override *fly(): Script {
    const spot = this.waterSpot();
    if (spot) yield* this.flyOver(spot);
    yield* this.relax();
  }

  /** Two bouts of spinning, a short swim between them picking from the surface, each in a place of its own in a flock. */
  override *forage(): Script {
    if (!this.world.habitat.water) return;
    yield* this.toWater();
    for (let i = 0; i < 2; i++) {
      const place = this.flock?.on ? this.spinPlace() : { x: this.foodSpot(6).x, y: this.depth };
      if (place) yield* this.swimAcross(place.x, place.y, 1.6);
      yield* this.spin(Math.round(rand(6, 9)));
      yield* this.wait(rand(0.2, 0.5));
    }
    yield* this.relax();
  }

  /** A place clear of the others to turn in, near if there is one. */
  private spinPlace(): Vec | null {
    const [lo, hi] = this.mealRange() ?? this.world.swimRange()!;
    const step = (MIN_GAP + 0.2) * this.size;
    const all = [0, -2 * LANE * this.size].flatMap((y) => Array.from({ length: 1 + Math.floor((hi - lo) / step) }, (_, i) => ({ x: lo + i * step, y })));
    return this.freePlace(all.filter((q) => Math.abs(q.x - this.pos.x) < 9)) ?? this.freePlace(all);
  }

  /**
   * Turns on the spot, `turns` times, one a second, kicking, and pecks at the surface all the while, two or three times a turn (research: one
   * turn a second and 180 pecks a minute, Obst et al. 1996). No source says which way it turns: each bout either way.
   */
  protected *spin(turns: number): Script {
    const p = this.pose;
    const up = { neck: 0.7, neckExt: 1, head: -0.35 };
    yield* this.poseTo(up, 0.12);
    const saved = p.head;
    p.head = -0.85;
    const low = this.neckTo(() => -0.05);
    p.head = saved;
    const way = Math.random() < 0.5 ? 1 : -1;
    const from = p.facing > 0 ? 0 : Math.PI;
    const [x0, r] = [this.pos.x, 0.06 * this.size];
    // Seconds into a peck, 0.3 long, and till the next.
    let [peck, next, kicks] = [-1, 0.15, 0];
    for (let t = 0; t < turns; ) {
      const dt: number = yield;
      t = Math.min(turns, t + dt);
      const a = from + way * TAU * t;
      p.facing = Math.cos(a) >= 0 ? 1 : -1;
      p.yaw = Math.atan2(Math.sin(a), Math.abs(Math.cos(a)));
      this.pos.x = x0 + way * r * Math.sin(a);
      p.stride = Math.sin(t * TAU * 4);
      if (t * 4 > kicks) kicks++, this.world.burst('splash', this.pos.x, -this.depth, 1, 0, { speed: 0.4, r: 0.14 });
      if ((next -= dt) <= 0) (peck = 0), (next = rand(0.31, 0.4));
      if (peck < 0) continue;
      const before = peck;
      peck += dt;
      const k = Math.sin(Math.PI * Math.min(1, peck / 0.3));
      p.neck = up.neck + (low - up.neck) * k;
      p.head = up.head + (-0.85 - up.head) * k;
      if (before < 0.15 && peck >= 0.15 && this.atFood()) this.take();
      if (peck >= 0.3) peck = -1;
    }
    p.yaw = p.stride = 0;
  }
}

export class RedNeckedPhalarope extends Phalaropus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Phalaropus lobatus',
    common: 'Red-necked Phalarope',
    note: 'A tiny, needle-billed swimmer. In breeding plumage the female is the brighter one: dark head, white throat, deep rusty neck. The male is duller, with a white line over the eye. In fall both are gray and white with a dark eye patch. Seen on tide rips and quiet water off Gardiner in May and from July to September.',
  };

  static override ecology: Partial<Ecology> = {
    // 10 to 12 together is regular, more offshore (Oregon Department of Fish and Wildlife).
    flockSize: 12,
    call: 'kirrit (short and sharp)',
    presence: [0, 0, 0, 0, 2, 0, 1, 2, 2, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.18,
    body: '#666a6e',
    belly: '#f6f4ee',
    head: '#666c72',
    neck: '#b07a5c',
    throat: '#f6f4ee',
    eyeLine: '#f6f4ee',
    wing: '#6b6f74',
    wingStripe: '#f4f2ea',
    backStripes: '#a98a62',
    tail: '#565c62',
    beak: '#1a1a1a',
    legs: '#4a5058',
    eye: '#111111',
  };
  // The brighter sex (BirdWeb, BTO).
  static override variants: Variants = {
    female: { body: '#4e5660', head: '#4a5560', neck: '#c0552e', eyeLine: undefined, wing: '#555d66', tail: '#454c54' },
  };
}

export abstract class Gallinago extends Scolopacidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Gallinago',
    common: 'Snipes',
    note: 'Short-legged, long-billed sandpipers of wet ground. Streaked plumage hides them in grass, and they sit tight until almost stepped on.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 8, agility: 0.85 };
  static override ecology: Partial<Ecology> = { flockSize: 1, gait: 'walk', groundSpeed: 3, posture: 0.25 };
  static override look: Partial<Look> = { build: 0.55, neckLength: 0.08, legLength: 0.25, headSize: 0.7, beakLength: 2.4 };

  static override behaviors: BehaviorTable<Gallinago> = {
    forage: {
      eats: 'worms',
      label: 'Probe the wet ground',
      cue: 'Moves slowly through wet grass, pushing its very long bill straight down again and again like a sewing machine. The bendable tip feels for worms and insect larvae, which it often swallows without lifting the bill.',
    },
    // Solitary (Audubon, Bent 1927).
    roostTogether: null,
    flush: {
      label: 'Freeze, then flush',
      cue: 'Crouches motionless in the grass, its stripes like dead stems, until you almost step on it. Then it bursts up with a harsh rasp and zigzags away low and fast. This is how most people see a snipe.',
    },
  };

  /** Straight down half the bill or more, again and again; what it finds it often swallows with the bill still in the ground (Bent 1927), and it lifts out the last. */
  protected override *stitchHere(last = false): Script {
    const seen = this.takeLead();
    if (seen) {
      // One it saw on the surface it picks up there, standing where the bill comes straight down on it.
      const side = seen.x > this.pos.x ? 1 : -1;
      yield* this.moveOnGround(seen.x - side * Math.abs(this.billWith(this.over).x - this.pos.x), 1, true);
      this.pose.facing = side;
      yield* this.poseTo(this.over, 0.15);
      yield* this.bore(0.9, 0.3, true);
      return yield* this.relax(0.12);
    }
    yield* this.poseTo(this.over, 0.15);
    this.turnToFood(() => this.pos.x + this.pose.facing * this.groundReach);
    for (let k = 0; k < 6; k++) yield* this.bore(rand(0.5, 0.9));
    const below = !last && Math.random() < 0.8;
    let t = 0, shown = false;
    yield* this.alongside(this.bore(0.9, 0.5), (dt) => {
      // The worm shows small at the tip of the bill, down in the ground, and goes down there or comes up with the bill.
      if (t < 0.25 && t + dt >= 0.25 && this.atFood()) this.aimAt(this.billTip()), (shown = true);
      const worm = [this.world.prey, ...this.world.chased].find((q) => q?.by === this.me);
      if (worm) Object.assign(worm, this.billTip(), { scale: 0.4 });
      if (below && t < 0.55 && t + dt >= 0.55 && worm) this.take(), this.hold(null);
      t += dt;
    }, { after: true });
    if (!below) this.takeOrHide(shown, 0.35);
    yield* this.relax(0.12);
  }

  *flush(): Script {
    yield* this.toGround();
    yield* this.poseTo({ crouch: 0.45, pitch: 0.05, neck: 0.7 }, 0.25);
    yield* this.wait(rand(1.2, 2));
    this.say(this.ecology.call, 1.5);
    // Low, as it starts (Bent 1927).
    yield* this.zigzagAway();
  }
}

export class WilsonsSnipe extends Gallinago {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Gallinago delicata',
    common: 'Wilson’s Snipe',
    note: 'Cryptic brown and buff, striped on the head and back, with a very long bill, short legs and a rusty tail. Winters in the wet grass above the beach at Gardiner and the Miller Peninsula, and flushes at close range.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'scaip! (a harsh rasp when flushed)',
    presence: [2, 2, 2, 1, 0, 0, 0, 1, 1, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.27,
    body: '#7a6448',
    belly: '#f0ebe0',
    head: '#6e5a40',
    cap: '#3e3226',
    eyeLine: '#e8d8b0',
    spots: '#d0b070',
    backStripes: '#d9c08a',
    wing: '#6e5a40',
    tail: '#a8643a',
    beak: '#7a6a50',
    legs: '#9aa070',
    eye: '#1a1410',
  };
}

// ====================================================================== Terns

export abstract class Sterna extends Laridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Sterna',
    common: 'Typical terns',
    note: 'Slim, long-winged, fork-tailed birds with a black cap and a thin, pointed bill. They fly with the bill pointed down, looking for fish.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, agility: 0.8, hover: 0.5, glide: 0.5, flapRate: 4, flapDuty: 1 };
  static override look: Partial<Look> = { build: 0.35, headSize: 0.7, legLength: 0.1, tailLength: 0.4, tailShape: 'forked', tailFork: 0.6, wingSpan: 2.6, wingShape: 'pointed', beakShape: 'dagger', beakLength: 1 };

  static override behaviors: BehaviorTable<Sterna> = {
    forage: {
      eats: 'baitfish',
      label: 'Hover and plunge',
      roams: true,
      cue: 'Flies slowly with the head and bill pointed down, stops in a short hover over a small fish, then half folds its wings and drops, from about 3 meters up, and is under for about a second. If it misses it climbs and tries again a short way on. Smaller than a Caspian Tern, with a thin bill and quicker, lighter wingbeats.',
    },
  };

  protected override holdsCrosswise = true;
  /** It meets the fish head down, on the line of its dive. */
  protected override sunkPose = { pitch: -1.2, head: -1.2 };

  /** Tries before it gives up and goes back to the post. */
  protected attempts = 3;

  override forage(): Script {
    return this.plungeDive();
  }

  *plungeDive(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    // The first plunge is at the fish it marked; the tries after it go on along the water, toward the side with more room, no farther in than it can get under.
    const [lo, hi] = [water.from + 19, 92];
    const x = clamp(this.preySpot({ x: water.from + rand(16, 30), y: 0 }).x - 1, lo, hi);
    const step = x < (lo + hi) / 2 ? Math.min(6, (hi - x) / (this.attempts - 1)) : -Math.min(6, (x - lo) / (this.attempts - 1));
    // Heights in the scene are relative: it dives from 2.9 m on average (Dunn 1972), lower than a Caspian Tern does.
    const y = 13;
    yield* this.billDown(this.flyTo({ x: x - step, y: y + 1 }, { land: false, speed: 0.8 }), -0.8);
    // Often a miss or two before a fish.
    const tries = Math.ceil(rand(0, this.attempts)) || 1;
    for (let i = 0; i < tries; i++) {
      const at = x + i * step;
      yield* this.billDown(this.flyTo({ x: at, y }, { land: false, speed: 0.5 }), -0.8);
      yield* this.hoverFor(rand(0.8, 1.8), { aim: -1.2, settle: { x: at, y } });
      // Straight down, the wings partly closed, and under for about a second (mean 1.0 s, Dunn 1972).
      yield* this.plungeAt(at + Math.sign(step), { speed: 1.8, fold: { sweep: 0.6, raise: 0.5, pitch: -1.2, twist: 0, bend: 1 }, under: true, stay: rand(0.4, 0.7), miss: i < tries - 1 });
    }
    this.roaming = false;
    yield* this.flyTo(this.findPerch() ?? this.clearSpot(water.from - 8, 6));
    yield* this.poseTo({ head: 0.7, neck: 1.2 }, 0.15);
    this.hold(null);
    yield* this.relax();
  }
}

export class CommonTern extends Sterna {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Sterna hirundo',
    common: 'Common Tern',
    note: 'Pale gray above, white below, with a black cap, a red bill with a dark tip and a deeply forked tail. Small numbers pass through Discovery Bay in May and from July to September, usually over the tide rips. Migrant flocks rest on beaches and pilings.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 20,
    call: 'kee-arr (drawn out and falling)',
    presence: [0, 0, 0, 0, 1, 0, 1, 2, 2, 1, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.33,
    body: '#f6f6f4',
    belly: '#eef0f0',
    head: '#f6f6f4',
    cap: '#1b1b1b',
    wing: '#a8b0b8',
    wingTip: '#6a7178',
    tail: '#f2f2ef',
    beak: '#e8452a',
    beakBands: [{ color: '#2a2422', from: 0.82, to: 1 }],
    legs: '#d8402a',
    eye: '#1a1410',
  };
  static override variants: Variants = {
    // Juvenile: brownish scaling on the back, a dusky cap and a dark bill.
    juvenile: { cap: '#3a3a3a', spots: '#9a8a78', beakBands: undefined, beak: '#5a3a2a', legs: '#e0907a' },
  };
}

// ================================================================== Jaegers

export abstract class Stercorariidae extends Charadriiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Stercorariidae',
    common: 'Skuas and jaegers',
    note: 'Dark, hawk-like seabirds with a hooked bill. They spend the nonbreeding season at sea, where they steal food from gulls and terns.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 16, power: 0.7, agility: 0.85, braking: 0.4, glide: 0.6, flapRate: 4, flapDuty: 0.8, cyclePeriod: 2 };
  static override ecology: Partial<Ecology> = { habitat: 'beach', perches: ['rock', 'post'], gait: 'walk', groundSpeed: 3, posture: 0.15 };
  static override look: Partial<Look> = { build: 0.5, headSize: 0.7, legLength: 0.15, tailLength: 0.3, wingSpan: 2.6, beakShape: 'hook', beakLength: 0.7 };

  static override behaviors: BehaviorTable<Stercorariidae> = {
    forage: {
      eats: 'baitfish',
      label: 'Chase and rob a tern',
      cue: 'Bursts in on a tern or small gull carrying a fish and chases it through every twist and turn until it drops the catch, then swoops and takes the fish in the air. About two chases in three fail: the tern keeps its fish, and the jaeger gives up.',
    },
  };

  override forage(): Script {
    return this.pirate();
  }

  /** One chase after another until one succeeds: two in three fail (32.6% of 95 chases by a lone adult won the fish, Arcos 2000). */
  *pirate(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    // The victims are Common Terns coming in from the tide rips with a fish.
    let victim: Bird;
    const failures = Math.ceil(rand(0, 3));
    for (let i = 0; i < failures; i++) yield* this.robInFlight(new CommonTern(this.world, false), false);
    yield* this.robInFlight((victim = new CommonTern(this.world, false)), true);
    const dir = this.pose.facing;
    // Levelling out of the swoop, well over the water.
    yield* this.flyTo({ x: clamp(this.pos.x + dir * 8, water.from + 2, 95), y: Math.max(8, this.pos.y - 3) }, { land: false });
    yield* this.flyTo(this.findPerch() ?? this.groundSpot(water.from - 8, 6));
    yield* this.poseTo({ head: 0.7, neck: 1.2 }, 0.15);
    this.hold(null);
    yield* this.relax();
    while (!offStage(victim)) yield;
  }

  /**
   * One chase after `victim`, which comes in over the water with a fish and, once the robber is on it, dodges: up, down
   * and to both sides, in sharp turns and small circles. If it `drops` the fish, the robber catches it before it hits the
   * water; if not, it pulls away and off with it. Either way it flies out of the scene.
   */
  protected *robInFlight(victim: Bird, drops: boolean): Script {
    const from = this.world.habitat.water!.from;
    const SPEED = 27, STEP = 1 / 60, LAG = 0.3;
    const item = (this.meal && FOODS[this.meal.kind].item) || 'fish';
    victim.pose.carry = item;
    const y0 = rand(11, 17);
    let start = Infinity;
    const line: Vec[] = [];
    // In a straight line from past the edge until the chase begins, then along `line`, then away, climbing.
    const out = { x: 1, y: 0.35 };
    const path = (t: number): Vec => {
      if (t < start) return { x: STAGE.width + 8 - 17 * t, y: y0 + 0.8 * Math.sin(t * 2) };
      const k = (t - start) / STEP, i = Math.floor(k), last = line[line.length - 1];
      if (i < line.length - 1) return { x: line[i].x + (line[i + 1].x - line[i].x) * (k - i), y: line[i].y + (line[i + 1].y - line[i].y) * (k - i) };
      const more = (k - line.length + 1) * STEP * SPEED;
      return { x: last.x + out.x * more, y: last.y + out.y * more };
    };
    const clock = this.flyOther(victim, path, drawnFlapRate(victim.flight.flapRate), (t) => {
      const [p, q] = [path(t - 0.02), path(t + 0.02)];
      this.bankTurn(victim, (q.x - p.x) / 0.04, (q.y - p.y) / 0.04, t < start ? 17 : SPEED);
    });
    // Straight at it, fast.
    let leg: Script<boolean> | null = null;
    while (victim.pos.x > 90 || Math.hypot(victim.pos.x - this.pos.x, victim.pos.y - this.pos.y) > 15) {
      const dt = yield;
      leg ??= this.flyTo({ x: clamp(victim.pos.x, from + 8, 94), y: victim.pos.y + 3 }, { land: false, speed: 1.1 });
      if (leg.next(dt).done) leg = null;
    }
    // The dodging, worked out ahead so the robber can follow it: a course seen from the side, `way` round from heading
    // right, so a circle shows as a run back and forth, and `climb` its slope.
    const seconds = drops ? rand(9, 12) : rand(4, 7);
    let { x, y } = victim.pos, way = Math.PI, climb = 0, spin = 0, slope = 0, next = 0;
    for (let t = 0; t < seconds + 40; t += STEP) {
      // It lets go over open water, high enough for the robber to get under the fish.
      if (t > seconds && (!drops || (x > 78 && x < 87 && y > 13 && Math.abs(Math.cos(way)) > 0.8))) break;
      if (t >= next) {
        next = t + rand(0.35, 0.9);
        spin = Math.random() < 0.3 ? 0 : (Math.random() < 0.5 ? -1 : 1) * rand(3, 6.5);
        slope = rand(-0.9, 0.9);
      }
      // Turned back from the shore and the edge of the scene, and from the water and the sky.
      const back = x < from + 10 ? 1 : x > 91 ? -1 : 0;
      if (back && Math.cos(way) * back < 0.7) spin = 6.5 * (Math.sin(way) * back > 0 ? -1 : 1);
      if (y < 8) slope = 0.8;
      if (y > 30) slope = -0.8;
      way += spin * STEP;
      climb += clamp(slope - climb, -5 * STEP, 5 * STEP);
      x += SPEED * Math.cos(way) * Math.cos(climb) * STEP;
      y += SPEED * Math.sin(climb) * STEP;
      line.push({ x, y });
    }
    out.x = Math.cos(way) < 0 ? -0.94 : 0.94;
    start = clock();
    const end = start + (line.length - 1) * STEP;
    // Behind it all the way; one that gets away leaves the robber farther and farther behind at the end.
    const goal = (t: number): Vec => {
      const q = path(Math.max(start, t - LAG - (drops ? 0 : 0.5 * ease(clamp((t - end + 1.5) / 1.5, 0, 1)))));
      return { x: q.x, y: q.y - 0.6 };
    };
    yield* this.flyLine(goal, end, clock, SPEED, { from: start, K: 3 });
    this.pose.roll = 0;
    if (!drops) {
      // It gives up: slower, and round over the water while the tern goes.
      const ends = [from + 8, 92];
      let k = this.pose.facing > 0 ? 1 : 0;
      if (Math.abs(ends[k] - this.pos.x) < 8) k = 1 - k;
      for (; !offStage(victim); k = 1 - k) yield* this.flyTo({ x: ends[k], y: 16 }, { land: false, speed: 0.6 });
      return;
    }
    // The victim lets go of its fish, and the robber drops after it.
    victim.pose.carry = null;
    const dir = victim.pose.facing;
    const tip = victim.billTip();
    const fish = this.world.emit(item, tip.x, tip.y, { vx: dir * 2, gravity: 6, floor: 0, life: 4, by: this.me });
    const at = { x: tip.x + dir * 2.4, y: Math.max(1.2, tip.y - 3) };
    this.startlePrey();
    yield* this.alongside(this.flyTo(at, { land: false, speed: 1.9 }), () => {
      // The fish falls to meet it.
      const k = clamp(1 - Math.hypot(at.x - this.pos.x, at.y - this.pos.y) / 10, 0, 1);
      fish.x += (at.x - fish.x) * k * 0.2;
      fish.y += (at.y - fish.y) * k * 0.2;
    });
    fish.life = 0;
    // The dropped fish, caught where it falls.
    this.aimAt(at);
    this.take(Infinity, at);
  }
}

export abstract class Stercorarius extends Stercorariidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Stercorarius',
    common: 'Jaegers',
    note: 'Gull-sized, falcon-like piracy specialists. The central tail feathers project as a short point or a long streamer, depending on the species.',
  };

  // Falcon-like, with a white flash across the outer part (National Zoo, ODFW).
  static override look: Partial<Look> = { tailShape: 'pointed', wingShape: 'angled' };
}

export class ParasiticJaeger extends Stercorarius {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Stercorarius parasiticus',
    common: 'Parasitic Jaeger',
    note: 'Dark brown or pale-bellied, with a white flash at the base of the primaries and a short pointed tail. Fast and falcon-like. A fall migrant off Gardiner and Protection Island, chasing terns and Bonaparte’s Gulls over the tide rips, August to October.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'beach',
    call: 'a nasal, mewing ka-wow (rarely heard away from the nest)',
    presence: [0, 0, 0, 0, 1, 0, 0, 1, 2, 2, 1, 0],
  };

  static override look: Partial<Look> = {
    length: 0.46,
    body: '#6a6358',
    belly: '#f2efe6',
    head: '#6a6358',
    cap: '#2c2824',
    throat: '#f2efe6',
    wing: '#4e4840',
    wingBar: '#f2efe6',
    tail: '#3a3630',
    beak: '#2e2c2a',
    legs: '#2a2a2a',
    eye: '#1a1410',
  };
}

// ================================================================== Murrelets

export abstract class Synthliboramphus extends Alcidae {
  // Up again near its place: a flock dives as a raft (feedRounds).
  static override diving: Partial<DiveProfile> = { depth: 7.5, surfaceReach: 1.5 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Synthliboramphus',
    common: 'Pacific murrelets',
    note: 'Small, round-bodied auks that nest in burrows on islands. The chicks leave for the sea within days. Unlike the Brachyramphus murrelets they stay at sea and winter in flocks.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 10, ceiling: 4 };

  protected override diveTime = 2.2;
  protected override diveReach = 7;

  static override behaviors: BehaviorTable<Synthliboramphus> = {
    scurry: {
      label: 'Scurry and flush',
      // alcidae.md (Ancient Murrelet second pass): takes off directly from the water [AU-ANMU], rapid wingbeats
      // [AU-ANMU], flies low over the sea [HKBWS]; Marbled also flies off low when approached [AU-MAMU, BW-MAMU].
      // No source for a boat or eagle as the trigger, a run across the water, or "whirring".
      cue: 'When approached, it takes off straight from the water on rapidly beating wings and flies off low and direct over the sea. A Marbled Murrelet flushed by a boat also flies off low.',
    },
    raftTogether: {
      label: 'Raft together',
      needs: 'water',
      // Small groups or flocks of up to 30 [HKBWS, BW-ANMU]; "sometimes dive nearly simultaneously" [AAB-ANMU-LH].
      // No source for resurfacing together or for close spacing.
      cue: 'Small flocks sit together on the water. When feeding they sometimes dive at almost the same moment.',
      flock: true,
    },
  };

  *scurry(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    yield* this.toWater();
    // Straight up off the water with no run [AU-ANMU], then low and direct over the sea [HKBWS].
    // Off over the water the way there is more of it, never over the land.
    const [lo, hi] = [water.from + 2, 96];
    const dir = hi - this.pos.x >= this.pos.x - lo ? 1 : -1;
    yield* this.flyTo({ x: clamp(this.pos.x + dir * 30, lo, hi), y: this.size * 0.8 }, { land: false });
    yield* this.toWater();
    yield* this.relax();
  }

  /**
   * Feeding rounds on the water: each bird dives on its own, except in one round of three, when they all go under
   * at almost the same moment ("sometimes dive nearly simultaneously" [AAB-ANMU-LH]).
   */
  override *raftTogether(): Script {
    const start = this.world.time;
    // A body length apart where there is room; a full flock on the beach water packs to about a quarter of that (no source gives the spacing).
    yield* super.raftTogether(false, { spacing: 1, then: () => this.feedRounds(start) });
  }

  private *feedRounds(start: number): Script {
    const home = this.pos.x;
    // In one of the two rounds one by one, a bird may sit it out, so the flock doesn't move in lockstep.
    const skip = Math.random() < 0.3 ? (Math.random() < 0.5 ? 0 : 2) : -1;
    for (const [k, at] of [8, 15, 22].entries()) {
      if (k === skip) continue;
      const when = start + at + (k === 1 ? rand(0, 0.3) : rand(-2.5, 2.5));
      yield* this.waitUntil(when);
      yield* this.diveUnder(this.diveTime, this.surfaceBeside());
      yield* this.moveOnGround(home, 1, true);
    }
  }
}

export class AncientMurrelet extends Synthliboramphus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Synthliboramphus antiquus',
    common: 'Ancient Murrelet',
    note: 'Black head and throat, a white streak behind the eye, a gray back, a pale bill and white underparts. Small flocks come into the Strait of Juan de Fuca and Discovery Bay late in the fall and are rare after January. Winter flocks of up to 30 are common.',
  };

  static override ecology: Partial<Ecology> = {
    // Winter flocks of up to 30 are common (BirdWeb).
    flockSize: 30,
    call: 'a thin, whistled chirp, often from a flock',
    presence: [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.25,
    build: 0.8,
    beakShape: 'stout',
    beakLength: 0.55,
    body: '#5a6068',
    belly: '#f4f3ef',
    head: '#1e1e22',
    throat: '#1c1c20',
    eyeLine: '#f6f6f2',
    wing: '#4e545a',
    tail: '#3e444a',
    beak: '#e8e0d0',
    legs: '#8a8e90',
    eye: '#111111',
  };
}

// ==================================================================== Pelicans

export abstract class Pelecanidae extends Pelecaniformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Pelecanidae',
    common: 'Pelicans',
    note: 'Huge birds with a throat pouch hung from a very long bill. The pouch scoops fish and drains water before the bird swallows.',
  };

  // "Heavy flaps interspersed with long glides" [BW]: under half of each cycle flapping. Floats and swims on the
  // water after a dive [ML 668065260, ML 655211889]. Sources in research/birds/pelecanidae.md.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 12, power: 0.25, agility: 0.2, braking: 0.15, glide: 0.85, flapRate: 2.2, flapDuty: 0.35, cyclePeriod: 4, ceiling: 25 };
  static override ecology: Partial<Ecology> = { flockSize: 8, flockJuveniles: 0.25, perches: ['post', 'rock', 'log'], gait: 'walk', groundSpeed: 2, posture: 0.2, swims: true };
  static override look: Partial<Look> = { build: 0.7, neckLength: 0.4, legLength: 0.1, tailLength: 0.18, wingSpan: 1.75, headSize: 0.45, beakShape: 'stout', beakLength: 2.4 };

  static override behaviors: BehaviorTable<Pelecanidae> = {
    skim: {
      label: 'Skim the swell',
      cue: 'Glides in a line just above the water, rising and falling with the swells, a few heavy flaps and then a long glide.',
    },
    lineFlight: {
      label: 'Fly in a line',
      cue: 'Pelicans travel in single file or a V low over the waves, flapping and gliding in unison; higher up they fly in loose formation.',
      flock: true,
      weight: 2,
    },
  };

  protected override restingPose() {
    return { ...super.restingPose(), neck: 1.25, neckExt: 0.6 };
  }

  /**
   * Low along the water from the end nearer the bird, out the way it is going (it never turns back): a few heavy
   * flaps, then a long glide, and again while there is water left, rising and falling a little as it goes, then
   * down onto the water ahead.
   */
  *skim(): Script {
    const wet = this.world.swimRange();
    if (!wet) return;
    const [lo, hi] = wet;
    const dir = this.pos.x < (lo + hi) / 2 ? 1 : -1;
    // Farther out from a high perch, so it drops off ahead in a slant rather than hooking back down under itself.
    const out = 3 + 0.6 * Math.max(0, this.pos.y - 3);
    const start = dir > 0 ? clamp(this.pos.x + out, lo, hi - 20) : clamp(this.pos.x - out, lo + 20, hi);
    // The glides end short of the far end of the water, where it comes down on it, ahead: it never turns back.
    const end = dir > 0 ? hi - 4 : lo + 4;
    const swell = rand(0, Math.PI * 2);
    const y = (x: number) => 2 + 0.7 * Math.sin(swell + x * 0.35);
    yield* this.flyTo({ x: start, y: y(start) }, { land: false, speed: 0.6 });
    for (let x = start, flaps = true; (end - x) * dir > 1; flaps = !flaps) {
      // A few beats, then a glide two or three times as long, slowing a little as it goes.
      const leg = flaps ? 7 : rand(18, 24);
      const stop = dir > 0 ? Math.min(end, x + leg) : Math.max(end, x - leg);
      for (; (stop - x) * dir > 0.5; ) {
        x = dir > 0 ? Math.min(stop, x + 5) : Math.max(stop, x - 5);
        yield* this.flyTo({ x, y: y(x) }, { land: false, glide: !flaps, speed: flaps ? 0.4 : 0.32 });
      }
    }
    yield* this.flyTo({ x: dir > 0 ? hi : lo, y: 0 });
    yield* this.relax();
  }

  *lineFlight(): Script {
    yield* this.formationFlight('line', 3, { overWater: true });
  }
}

export abstract class Pelecanus extends Pelecanidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Pelecanus',
    common: 'Pelicans',
    note: 'The only genus of pelicans. The white species feed together by herding fish in the shallows; the Brown Pelican is the one that dives.',
  };
}

export class BrownPelican extends Pelecanus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Pelecanus occidentalis',
    common: 'Brown Pelican',
    note: 'Gray-brown and very large, with a pale yellow head and a long bill and pouch. Adults in breeding plumage have a chestnut hind neck. After breeding in California and Mexico, a few come north to the Salish Sea in late summer and fall, and one may turn up on a Gardiner piling or over the bay. Travels in single file low over the water, the birds flapping and gliding in unison.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 10,
    habitat: 'beach',
    call: 'usually silent; the young give a hoarse croak',
    presence: [0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 1, 0],
  };

  static override look: Partial<Look> = {
    length: 1.15,
    body: '#6d6860',
    belly: '#4a3c32',
    head: '#f4eed0',
    cap: '#f2e4a0',
    neck: '#5a3a28',
    wing: '#7d786e',
    tail: '#6a655c',
    beak: '#a09a8a',
    pouch: '#5a5048',
    legs: '#2a2a2a',
    eye: '#2a2420',
  };
  static override variants: Variants = {
    // Young birds: plain gray-brown, with a brown head and neck and a whitish belly.
    juvenile: { head: '#8a7c6a', cap: undefined, neck: '#7a6c5a', belly: '#d8d0c0', body: '#7a7064' },
  };

  static override behaviors: BehaviorTable<BrownPelican> = {
    forage: {
      eats: 'baitfish',
      label: 'Plunge-dive',
      cue: 'Circles 30 feet or more above the water, sometimes as high as 60, then swings the wings back and drops headfirst, twisting to the left, with a huge splash onto a school of fish. It comes up with the pouch full of water, tips the bill down to drain it, then throws its head back to swallow. It is the only pelican here that dives from the air.',
    },
  };

  // Dives from 30 to 60 ft up [BW, AU]: heights in the scene are relative, so near the top of the stage (the owner:
  // "a really high dive"), with the ceiling raised to reach it.
  static override flight: Partial<FlightProfile> = { ceiling: 44 };
  diveHeight = 40;
  /** Seconds the pouch drains before it lifts the bill; longer with a gull waiting in front of it (HeermannsGull.pirate). */
  drainSeconds = 1.4;

  override forage(): Script {
    return this.plungeDive();
  }

  *plungeDive(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    const x = this.preySpot({ x: water.from + rand(12, 26), y: 0 }).x;
    const top = Math.min(this.sky, this.diveHeight);
    // Up high over the school and round in a circle on set wings [AAB-OV], then over into the dive.
    const r = 7;
    if (this.pos.y < top - 6) yield* this.flyTo({ x: x - r, y: top - 6 }, { land: false });
    yield* this.soarCircles(rand(3.5, 5.5), { x, y: top }, r);
    // Wings swept back and raised in a V above the back, not tucked tight; a steep head-first drop, twisting to the
    // left [AAB-LH, AAB-OV, ML 668065260, ML 655211889]. The splash a narrow white column about twice the bird's
    // height [ML 668065260]. Comes up and sits on the water.
    yield* this.plungeAt(x, { speed: 2.4, fold: { sweep: 0.85, raise: 0.8, pitch: -1.45, twist: 0.9 }, splash: this.size * 2, surface: true });
    // The pouch full of water [AAB-LH]: the bill held down on the water to drain it, then the neck up with the bill
    // still pointing down, then the head thrown back, bill up, to swallow [AU, ML 668065260].
    this.pose.throat = 1;
    yield* this.poseTo({ head: -1.15, neck: 0.75 }, 0.35);
    yield* this.tween(this.drainSeconds, (t) => (this.pose.throat = 1 - 0.6 * t));
    yield* this.poseTo({ head: -1.0, neck: 1.25, throat: 0.25 }, 0.4);
    yield* this.tween(0.8, (t) => (this.pose.throat = 0.25 * (1 - t)));
    yield* this.poseTo({ head: 1.0, neck: 1.4, throat: 0 }, 0.2);
    yield* this.wait(0.4);
    this.hold(null);
    yield* this.relax(0.4);
    yield* this.wait(rand(1, 2));
    yield* this.flyTo(this.findPerch() ?? this.groundSpot(water.from - 8, 6));
    yield* this.relax();
  }
}

// ================================================== The gull that robs pelicans

export class HeermannsGull extends Larus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Larus heermanni',
    common: 'Heermann’s Gull',
    note: 'Slate-gray body, bright red bill with a black tip, black legs, and a black tail and dark wings edged with white. The head is white in the breeding season; by the time most are here, in late summer and fall, it is streaked with dark gray. A summer-to-fall visitor from Mexico: look for it from July to November off Gardiner Beach and along the Miller Peninsula shore. Young birds are all dark chocolate brown.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 3.4, glide: 0.8 };

  static override ecology: Partial<Ecology> = { flockSize: 12,
    call: 'whee-ow (whining), nasal ow-ow-ow',
    presence: [0, 0, 0, 0, 0, 1, 2, 3, 3, 2, 1, 0],
  };

  // research/birds/laridae-2.md (Bent 1921, BirdWeb, Audubon).
  static override behaviors: BehaviorTable<HeermannsGull> = {
    soar: {
      label: 'Soar',
      cue: 'Glides on long, pointed wings like the larger gulls. In the air it is rarely in a large flock.',
    },
    forage: {
      label: 'Pick along the tideline',
      cue: 'Walks the tideline and the kelp, picking up small crustaceans, shellfish and insects. Most of its food is fish, taken from the surface in flight or from other birds.',
    },
    pirate: {
      eats: 'baitfish',
      label: 'Steal a fish',
      feeding: true,
      needs: 'water',
      roams: true,
      cue: 'Follows a Brown Pelican and settles in front of it as it comes up from a dive, whining while the pouch drains. When the pelican lifts its bill to swallow, the gull snatches the fish from the pouch. Several gulls may mob one pelican until it spills some of its catch. They also rob terns and smaller gulls, sometimes after a long chase.',
    },
  };

  /** A Brown Pelican comes in and plunges on its own (BrownPelican.plungeDive); the gull goes to it as it comes up. */
  *pirate(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    const pelican = new BrownPelican(this.world, false);
    pelican.drainSeconds = rand(5, 7);
    // Whole in the scene, wings and all, as it circles; it comes in over the beach, the way it starts its circle.
    pelican.diveHeight = 26;
    Object.assign(pelican, { pos: { x: -12, y: 25 }, airborne: true });
    pelican.pose.facing = 1;
    pelican.perform('forage');
    this.party = [pelican];
    this.others = (dt) => pelican.update(dt);
    // Follows it, back and forth low over the water below it, until it is down.
    yield* this.wait(1);
    const over = () => clamp(pelican.pos.x, water.from + 12, 90);
    let down: Script<boolean> | null = null;
    for (let side = -1; !pelican.afloat; ) {
      const dt = yield;
      if (!down) down = this.flyTo({ x: over() + side * 9, y: 8 }, { land: false, speed: 0.7 });
      if (down.next(dt).done) [down, side] = [null, -side];
    }
    // Down on the water in front of it, just out of the bill's way, facing it.
    const f = pelican.pose.facing as 1 | -1;
    const spot = Math.min(96.5, pelican.billTip().x + f * this.size * 0.55);
    this.floats = true;
    // From beyond, so it comes down toward the pelican.
    yield* this.flyTo({ x: Math.min(99, spot + f * this.size * 0.5), y: 3 }, { land: false });
    this.pose.facing = f === 1 ? -1 : 1;
    yield* this.flyTo({ x: spot, y: 0 }, { ease: true });
    // It waits there, whining, while the pouch drains, until the pelican lifts its bill to swallow.
    this.say(this.ecology.call, 2);
    let t = 0;
    while (pelican.pose.carry && !(pelican.pose.neck > 1.2 && pelican.pose.head > -0.95)) {
      t += yield;
      Object.assign(this.pose, { neck: 1, head: 0.25, beakOpen: Math.max(0, Math.sin(t * 5)) * 0.7 });
    }
    // Up at it on beating wings, the bill into the pouch.
    const pose = { pitch: 0.5, neck: 0.9, head: 0.35, beakOpen: 0.6 };
    const from = { ...this.pos };
    Object.assign(this, { airborne: true, floats: false });
    this.pose.wings = 'open';
    const pouch = (): Vec => {
      const h = pelican.headPoint(), b = pelican.billTip();
      return { x: h.x + (b.x - h.x) * 0.55, y: h.y + (b.y - h.y) * 0.55 - 0.3 };
    };
    this.startlePrey();
    yield* this.alongside(this.poseTo(pose, 0.22), (dt) => {
      this.airTime += dt;
      this.pose.flap = Math.cos(this.airTime * 25);
      const reach = this.billWith(pose, { x: 0, y: 0 });
      const to = pouch(), k = ease(Math.min(1, this.airTime / 0.2));
      this.pos = { x: from.x + (to.x - reach.x - from.x) * k, y: from.y + (to.y - reach.y - from.y) * k };
    });
    const at = this.billTip();
    this.aimAt(at);
    pelican.pose.carry = null;
    this.take(Infinity, at);
    this.pose.beakOpen = 0;
    // Off with it, up and away from the pelican, swallowing it on the way back.
    this.pose.facing = f;
    this.vel = { x: 4 * f, y: 4 };
    yield* this.flyTo({ x: clamp(this.pos.x + f * 5, water.from + 4, 95), y: 10 }, { land: false });
    this.roaming = false;
    yield* this.swallowInFlight(this.flyTo(this.clearSpot(water.from - 9, 5)));
    yield* this.partyLeaves();
    yield* this.relax();
  }

  static override look: Partial<Look> = {
    length: 0.48,
    wingSpan: 2.5,
    beakLength: 0.9,
    body: '#6c6f74',
    belly: '#5f6368',
    // Outside breeding, as most seen here are (`presence`, August to October).
    head: '#d3cfc8',
    headStreaks: '#4a4846',
    wing: '#3f4348',
    wingEdge: '#f2f2ef',
    tail: '#1b1b1b',
    tailBand: '#f2f2ef',
    beak: '#d8402a',
    beakBands: [{ color: '#1c1c1e', from: 0.7, to: 1 }],
    legs: '#1a1a1a',
    eye: '#1a1410',
  };
  static override variants: Variants = {
    // First year: dark chocolate brown all over, the bill pinkish with a dark tip.
    juvenile: { body: '#4e4640', belly: '#4a423c', head: '#4e4640', headStreaks: undefined, wingEdge: undefined, tailBand: undefined, wing: '#3a3430', tail: '#2a2622', beak: '#c08a80' },
  };
}
