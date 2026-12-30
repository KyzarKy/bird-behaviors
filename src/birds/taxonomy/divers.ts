/**
 * Foot-propelled diving waterbirds: loons, grebes and cormorants. Three
 * unrelated orders that all hunt by going under, so the dive itself is
 * Bird.diveUnder() and each family adds what happens around it.
 */
import { Bird, MIN_GAP, clamp, rand } from '../core/Bird';
import type { BehaviorTable, DiveProfile, Ecology, FlightProfile, Look, Script, Taxon, Variants } from '../core/traits';

/**
 * The run across the surface before a heavy swimmer lifts off. It only touches
 * public state, so the three orders share it without a common parent.
 */
function* patter(b: Bird, runUp: number): Script {
  const water = b.world.habitat.water;
  if (!water || !b.afloat) return;
  const p = b.pose;
  const dir = b.pos.x < 75 ? 1 : -1;
  p.facing = dir;
  const x0 = b.pos.x;
  const to = clamp(x0 + dir * runUp, water.from + 2, 96);
  const secs = 0.3 + 0.08 * runUp;
  p.wings = 'open';
  for (let t = 0; t < secs; ) {
    t += yield;
    const k = Math.min(1, t / secs);
    b.pos.x = x0 + (to - x0) * k;
    p.flap = Math.sin(t * 28);
    p.stride = Math.sin(t * 20);
    p.pitch = 0.1 + 0.3 * k;
  }
  b.world.burst('splash', to, 0, 3 + Math.round(runUp / 3), -dir);
}

// ================================================================ Gaviiformes

export abstract class Gaviiformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Gaviiformes',
    common: 'Loons',
    note: 'Big fish-eaters with the legs set so far back that they cannot stand or walk, only shove themselves along on the belly. Dense bones make them ride low and dive deep, and nearly all of them need a long run on the water to take off.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 20,
    power: 0.2,
    agility: 0.25,
    braking: 0.15,
    glide: 0.2,
    flapRate: 4.5,
    flapDuty: 1,
    ceiling: 30,
  };

  static override ecology: Partial<Ecology> = { habitat: 'beach', perches: [], gait: 'walk', groundSpeed: 2.5, swims: true, posture: 0.03 };
  static override look: Partial<Look> = { build: 0.75, neckLength: 0.3, legLength: 0.04, tailLength: 0.08, wingSpan: 1.5, headSize: 0.6, beakShape: 'dagger', beakLength: 1.3, legsTrail: true, feetTrail: 0.13, draft: 0.3 };

  static override behaviors: BehaviorTable<Gaviiformes> = {
    fly: {
      label: 'Take off and fly',
      cue: 'A long flapping, pattering run across the water before it lifts. Then fast, straight flight with the neck stretched out and the big feet trailing past the short tail like a wedge.',
    },
  };

  /** The longest run it makes on the water, in units; no water in the scene is as long as a real loon's runway. */
  protected override runUp = 28;

  /**
   * In toward the shore along the water, off it, straight on low over the beach, round wide and level, and straight
   * back to the water. In a flock all of it is in the flock's room.
   */
  override *fly(): Script {
    if (!this.world.swimRange()) return yield* super.fly();
    yield* this.offAndBack(this.runUp, { pitch: 0.25, neck: 0.3, head: 0 });
  }

  protected override adjustFlightPose() {
    this.pose.neck = 0.2;
    this.pose.neckExt = 1.4;
    this.pose.head = -0.1;
  }
}

export abstract class Gaviidae extends Gaviiformes {
  static override diving: Partial<DiveProfile> = { depth: 11 };
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Gaviidae',
    common: 'Loons',
    note: 'The only family of loons. Solid bones and a long chase underwater: a loon looks before it dives, usually goes under without a splash and chases its fish mainly with its feet.',
  };
  static override ecology: Partial<Ecology> = { flockSize: 3 };

  static override behaviors: BehaviorTable<Gaviidae> = {
    forage: {
      eats: 'baitfish',
      label: 'Peer and dive',
      cue: 'Rides low, looking for fish with the head partly under the water. Then it slips under with hardly a ripple and chases the fish, swimming with its feet.',
    },
    feedTogether: {
      eats: 'baitfish',
      label: 'Feed together',
      cue: 'Small groups feed together, dipping the head to look underwater before diving after small fish.',
      feeding: true,
      flock: true,
    },
  };

  // Means of 40 s (breeding) to 104-111 s (wintering) in the field for Common Loons, shortened like every dive in the
  // app (research/birds/gaviidae.md); no source compares the other loons.
  protected diveTime = 6;
  /** How far a chase goes under water before the fish doubles back. */
  protected diveSpan = 13;
  protected dives = 2;
  /** Whether it goes into its deeper dives with the neck arched and a plunge, not slipping under (see chaseUnder). */
  protected plungesDeep = false;
  /** Head dips before each dive, sitting still. 0: it looks as it swims slowly along, head forward. */
  protected peerDips = 0;

  override forage(): Script {
    return this.peerDive();
  }

  /** Each in its own place in a row across the school, where it goes down and comes up, so no two birds merge. */
  override *feedTogether(): Script {
    const m = this.mealRange();
    // Its place taken before anyone moves (see raftTogether).
    const wet = this.world.swimRange();
    if (!m || !wet || !this.flock?.on) return yield* this.peerDive();
    const [lo, hi] = [Math.max(wet[0] + 4, this.box?.x[0] ?? 0), Math.min(wet[1], this.box?.x[1] ?? 100)];
    const rank = this.placeIn();
    // In three waves, every third bird along the row: one wave is down while the others look round and dip their heads,
    // so the birds under water are few enough each to have their own stretch of it.
    yield* this.peerDive(this.rowSpot(lo, hi, 0.9).x, rank);
  }

  *peerDive(home?: number, rank = 0): Script {
    if (!this.world.habitat.water) return;
    const m = this.mealRange();
    const inFlock = !!this.flock?.on;
    // Alone it starts at the near end of the fish, with the school ahead of it.
    const x = home ?? (inFlock ? this.clearWater(m ? clamp(this.pos.x, ...m) : this.pos.x) : m ? m[0] + rand(0, 3) : null);
    if (x === null) yield* this.toWater();
    else if (this.afloat) yield* this.moveOnGround(x, 2, true);
    else yield* this.flyOver({ x, y: 0 });
    // The head pushed forward and partly under, bill in the water.
    const peer = { neck: -0.4, neckExt: 1.15, head: -0.5, pitch: -0.05 };
    // With the flock, a dive each, its wave going down as the last comes up.
    if (home !== undefined) yield* this.lookAround((rank % 3) * (this.diveTime + 1.2));
    for (let i = 0; i < (home === undefined ? this.dives : 1); i++) {
      if (!this.peerDips) yield* this.swimPeering(this.chaseDir(), peer, [1.8, 2.4]);
      for (let k = 0; k < this.peerDips; k++) {
        yield* this.poseTo(peer, 0.25);
        yield* this.wait(rand(0.5, 0.8));
        if (k < this.peerDips - 1) yield* this.relax(0.25);
      }
      const deep = (home === undefined ? i : rank) % 2 === 1;
      yield* this.chaseUnder(this.diveTime, inFlock ? 8 : this.diveSpan, inFlock ? (home ?? x!) : undefined, home === undefined ? undefined : { at: (rank + 0.5) / this.group.length, deep }, this.plungesDeep ? deep : undefined);
      yield* this.swallowCatch();
      yield* this.relax(0.2);
    }
  }
}

export abstract class Gavia extends Gaviidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Gavia',
    common: 'Loons',
    note: 'The single genus. In winter all of them are dark above and white below, so the head pattern and the bill shape separate the species.',
  };
}

export class CommonLoon extends Gavia {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Gavia immer',
    common: 'Common Loon',
    note: 'The big one: heavy dagger bill, blocky head, dark gray above and white below in winter, with a ragged white half-collar on the neck. Winter visitor to Discovery Bay from fall to spring; look off Gardiner Beach beyond the pilings. The yodeling is a summer lake sound.',
  };

  // BirdWeb and Audubon: "solitary while feeding, but they congregate in loose flocks at night."
  static override behaviors: BehaviorTable<CommonLoon> = {
    fly: {
      label: 'Take off and fly',
      cue: 'A long flapping, pattering run across the water, often a hundred feet or more, before it lifts. Then fast, straight flight on steady, shallow wingbeats, the neck stretched out and the big feet trailing past the short tail like a wedge.',
    },
    forage: {
      label: 'Peer and dive',
      cue: 'Rides low and swims slowly with the head pushed forward and partly under the water, looking for fish. Then it slips under with hardly a ripple, chases the fish, swimming with its feet, and stays down a long time, often well over half a minute.',
    },
    feedTogether: null,
  };

  static override ecology: Partial<Ecology> = { flockSize: 1,
    call: 'a tremolo laugh, ha-ha-ha-ha-ha (rare in winter); a mournful hoot',
    presence: [3, 3, 2, 2, 1, 1, 1, 0, 1, 2, 3, 3],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 20, flapRate: 4.3, flapDepth: 0.35 };

  static override look: Partial<Look> = {
    length: 0.81,
    build: 0.85,
    headSize: 0.7,
    neckLength: 0.28,
    beakLength: 1.4,
    cap: '#2f3438',
    head: '#454b51',
    throat: '#eeeeec',
    body: '#3f454b',
    belly: '#f4f4f2',
    wing: '#383d42',
    tail: '#383d42',
    beak: '#aeb4b8',
    legs: '#4a4f54',
    eye: '#8a1a1a',
  };
}

export class PacificLoon extends Gavia {
  static override diving: Partial<DiveProfile> = { depth: 9.5 };
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Gavia pacifica',
    common: 'Pacific Loon',
    note: 'Smaller and slimmer than a Common Loon, with a slender straight gray bill and a clean line between the dark gray nape and the white throat. Passes through the Strait in large flights in April and May, with a few singles through the winter. Flocks of several thousand gather where food is plentiful.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 12,
    call: 'a croaking kwow; silent on migration',
    presence: [1, 1, 2, 3, 1, 0, 0, 0, 0, 1, 2, 1],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 21, flapRate: 4.8 };

  // Audubon: "May dip head into water repeatedly, looking for prey, before diving."
  static override behaviors: BehaviorTable<PacificLoon> = {
    forage: {
      label: 'Peer and dive',
      cue: 'Rides low and dips its head into the water again and again, looking for fish. Then it slips under with hardly a ripple and chases the fish, swimming with its feet.',
    },
    feedTogether: {
      label: 'Feed together',
      cue: 'Flocks feed together where small fish gather, each bird dipping its head to look before it dives.',
    },
  };
  protected override peerDips = 3;

  static override look: Partial<Look> = {
    length: 0.65,
    build: 0.65,
    headSize: 0.55,
    neckLength: 0.3,
    beakLength: 1.2,
    cap: '#4a5057',
    head: '#5d646b',
    throat: '#f2f2f0',
    body: '#4a5057',
    belly: '#f4f4f2',
    wing: '#41474d',
    tail: '#41474d',
    beak: '#5b6166',
    legs: '#3f4448',
    eye: '#8a1a1a',
  };
}

export class RedThroatedLoon extends Gavia {
  static override diving: Partial<DiveProfile> = { depth: 7 };
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Gavia stellata',
    common: 'Red-throated Loon',
    note: 'The smallest loon: pale face and neck, a back finely speckled with white, and a thin bill that looks tilted up because the head is held that way. Winter visitor in the Strait, often in the tide lines off Protection Island and along the outer bay.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 4,
    call: 'a goose-like kak-kak-kak in flight; quiet in winter',
    presence: [2, 2, 2, 1, 0, 0, 0, 0, 0, 1, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 20, power: 0.3, flapRate: 5.2 };

  static override behaviors: BehaviorTable<RedThroatedLoon> = {
    fly: {
      label: 'Take off and fly',
      cue: 'Lifts off the water more easily than any other loon, often with hardly a run, and is the only loon that can take off from land. Then fast, very straight flight on quick wings, the neck stretched out and the feet trailing. It lands with a heavy splash and slides to a stop.',
    },
    forage: {
      label: 'Peer and dive',
      cue: 'Rides low, looking for fish with the head partly under the water. Then it slips under with hardly a ripple, or for a deep dive arches its neck and plunges. It chases the fish, swimming with its feet.',
    },
  };

  protected override runUp = 3;
  protected override skid = 9;
  protected override plungesDeep = true;

  static override look: Partial<Look> = {
    length: 0.61,
    build: 0.6,
    headSize: 0.5,
    neckLength: 0.32,
    beakShape: 'thin',
    beakLength: 1.2,
    cap: '#59616a',
    head: '#eceeee',
    neck: '#d5d9dc',
    throat: '#f4f4f2',
    body: '#4a5057',
    belly: '#f6f6f4',
    wing: '#444a50',
    wingSpots: '#e6e8ea',
    tail: '#444a50',
    beak: '#6a7075',
    legs: '#3f4448',
    eye: '#8a1a1a',
  };

  protected override restingPose() {
    return { ...super.restingPose(), head: 0.3 };
  }
}

// ========================================================= Podicipediformes

export abstract class Podicipediformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Podicipediformes',
    common: 'Grebes',
    note: 'Compact diving birds with lobed toes instead of webbed feet and legs set far back. They have almost no tail, hold their feathers tight to control buoyancy and rarely fly except at migration.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 17,
    power: 0.25,
    agility: 0.3,
    braking: 0.2,
    glide: 0.1,
    flapRate: 7.5,
    flapDuty: 1,
    ceiling: 25,
  };

  static override ecology: Partial<Ecology> = { habitat: 'beach', perches: [], gait: 'walk', groundSpeed: 2.5, swims: true, posture: 0.12 };
  static override look: Partial<Look> = { build: 0.75, neckLength: 0.4, legLength: 0.04, tailLength: 0.02, wingSpan: 1.5, headSize: 0.8, beakShape: 'dagger', beakLength: 1, legsTrail: true };

  static override behaviors: BehaviorTable<Podicipediformes> = {
    fly: {
      label: 'Take off and fly',
      cue: 'Seldom flies. It runs a long way over the surface, beating the water with wings and feet, before it lifts. Then fast, straight flight on small, very rapid wings, the neck stretched out in front and the feet trailing behind.',
    },
  };

  protected override runUp = 22;

  /** As a loon does: a long run in along the water, straight on low over the beach, round and back to the water. */
  override *fly(): Script {
    if (!this.world.swimRange()) return yield* super.fly();
    yield* this.offAndBack(this.runUp, { pitch: 0.25, neck: 0.3, head: 0 });
  }

  /** Stretched out, the head a little low. */
  protected override adjustFlightPose() {
    this.pose.neck = -0.05;
    this.pose.neckExt = 1.35;
    this.pose.head = -0.15;
  }
}

export abstract class Podicipedidae extends Podicipediformes {
  static override diving: Partial<DiveProfile> = { depth: 5.5 };
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Podicipedidae',
    common: 'Grebes',
    note: 'The only family of grebes. A grebe hunts in dives from the surface and controls how high it floats by squeezing air out of its plumage.',
  };
  static override ecology: Partial<Ecology> = { flockSize: 4 };

  static override behaviors: BehaviorTable<Podicipedidae> = {
    forage: {
      eats: 'baitfish',
      label: 'Leap and dive',
      cue: 'Springs up and forward so the whole body makes an arc, and goes in bill first with the wings held tight, after a small fish. It stays under for half a minute or more.',
    },
    sinkLow: {
      label: 'Sink low',
      cue: 'Squeezes the air out of its feathers and settles until the back is awash and only the neck and head show, then swims along that way. A grebe can ride high like a duck or low like a periscope.',
    },
    raftTogether: {
      label: 'Raft together',
      needs: 'water',
      cue: 'In winter the flock rests together on open water.',
      flock: true,
    },
  };

  protected diveTime = 2;
  protected diveSpan = 7;
  protected diveLeap = 1.1;
  /** How much of the full leap each dive of a bout has, in turn. */
  protected leaps = [1];
  protected dives = 4;

  override forage(): Script {
    return this.leapDive();
  }

  *leapDive(): Script {
    if (!this.world.habitat.water) return;
    yield* this.toWater();
    for (let i = 0; i < this.dives; i++) {
      yield* this.poseTo({ neck: 0.3, head: -1, pitch: -0.05 }, 0.2);
      yield* this.wait(rand(0.2, 0.5));
      yield* this.diveUnder(this.diveTime, this.diveDx(this.diveSpan), this.diveLeap * this.leaps[i % this.leaps.length]);
      yield* this.swallowCatch();
    }
    yield* this.relax();
  }

  *sinkLow(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    yield* this.toWater();
    // Out where it has the depth for it.
    if (this.pos.x < this.deepEnough) yield* this.moveOnGround(this.inBoxX(this.deepEnough + 1));
    yield* this.wait(0.5);
    yield* this.rideLow(1.8);
    yield* this.wait(0.6);
    const dir = this.pos.x > 80 ? -1 : 1;
    yield* this.moveOnGround(clamp(this.pos.x + dir * rand(6, 10), this.deepEnough, 94), 0.8);
    yield* this.wait(1);
    yield* this.relax(1.2);
  }
}

export abstract class Podiceps extends Podicipedidae {
  // Half a minute to nearly a minute under in the field, shortened like every dive: down fast, and on after the fish.
  static override diving: Partial<DiveProfile> = { quickUnder: 4, bottomRun: 3, surfaceReach: 5 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Podiceps',
    common: 'Typical grebes',
    note: 'Medium grebes that are black or dark gray and white in winter, with a dark crown. They dive from the surface close to shore, usually alone or in small, loose groups.',
  };
}

export class HornedGrebe extends Podiceps {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Podiceps auritus',
    common: 'Horned Grebe',
    note: 'Small and crisp in winter: black cap and back, clean white cheek and foreneck, flat-topped head and a short, straight, pale-tipped bill. Winter flocks of a few to a dozen in the shallows off Gardiner Beach from fall to spring. The gold “horns” are a summer feature.',
  };

  // BirdWeb: "Less gregarious than the similar Eared Grebe"; Audubon: it "seldom gathers in large flocks."
  static override behaviors: BehaviorTable<HornedGrebe> = {
    fly: {
      label: 'Take off and fly',
      cue: 'Seldom flies. It runs a long way over the surface, beating the water with wings and feet, before it lifts. Then fast, straight flight on small, very rapid wings, the neck stretched out in front and the feet trailing behind. White patches show in the wings.',
    },
    forage: {
      label: 'Leap and dive',
      cue: 'Springs up and forward so the whole body makes an arc, and goes in bill first with the wings held tight, after a small fish or shrimp. Some dives have only half a jump, or none. It stays under for half a minute or more.',
    },
    raftTogether: null,
  };

  static override ecology: Partial<Ecology> = { flockSize: 1,
    call: 'a rattling trill, krrrrr (mostly summer); silent in winter',
    presence: [3, 3, 2, 1, 0, 0, 0, 0, 1, 2, 3, 3],
  };

  static override flight: Partial<FlightProfile> = { flapRate: 8.5 };

  protected override diveTime = 4.2;
  protected override diveSpan = 6;
  protected override leaps = [1, 0.5, 1, 0];

  static override look: Partial<Look> = {
    length: 0.33,
    build: 0.75,
    neckLength: 0.35,
    headSize: 0.85,
    beakShape: 'cone',
    beakLength: 0.7,
    cap: '#2c2e30',
    head: '#f2f2f0',
    neck: '#f2f2f0',
    body: '#34373a',
    belly: '#f4f4f2',
    wing: '#34373a',
    flightFeathers: '#f4f4f2',
    wingTip: '#34373a',
    tail: '#34373a',
    beak: '#3a3c3e',
    beakBands: [{ color: '#e8e6e0', from: 0.7, to: 1 }],
    legs: '#4a4f54',
    eye: '#b02020',
  };
}

export class RedNeckedGrebe extends Podiceps {
  static override diving: Partial<DiveProfile> = { depth: 7 };
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Podiceps grisegena',
    common: 'Red-necked Grebe',
    note: 'Larger and longer-necked than a Horned Grebe, with a dingy gray neck in winter, a dark cap and a heavy bill that is yellow at the base. One of the common winter grebes on Discovery Bay and the Strait, October to April, often a little offshore.',
  };

  // BirdWeb: "Washington's wintering Red-necked Grebes are solitary."
  static override behaviors: BehaviorTable<RedNeckedGrebe> = {
    fly: {
      label: 'Take off and fly',
      cue: 'Seldom flies. It runs a long way over the surface, beating the water with wings and feet, before it lifts. Then fast, straight flight low over the water on small, very rapid wings, the neck stretched out in front and the feet trailing behind. White patches show in the wings.',
    },
    forage: {
      label: 'Leap and dive',
      cue: 'When nothing hurries it, leaps clear of the water in a curving plunge and goes straight down with its wings closed, after a small fish. It stays under for half a minute to nearly a minute.',
    },
    raftTogether: null,
  };

  static override ecology: Partial<Ecology> = { flockSize: 1,
    call: 'a loud, braying series, ah-ah-ah-kerr (summer); mostly silent in winter',
    presence: [2, 2, 2, 2, 0, 0, 0, 0, 1, 2, 3, 2],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 18, flapRate: 6.5 };

  protected override airSeconds: [number, number] = [5, 6.5];

  /** A long run and low over the water, there and back, as it passes along the coast a few feet up [BENT]. */
  override *fly(): Script {
    yield* this.toWater();
    // From the near end of the water, for the longest run it has.
    const range = this.world.swimRange();
    if (range) yield* this.moveOnGround(this.inBoxX(range[0]), 2);
    yield* this.runAndFly();
    yield* this.relax();
  }

  // The bigger bird dives deeper and farther, with fewer dives.
  protected override diveTime = 5;
  protected override diveSpan = 9;
  protected override dives = 3;

  static override look: Partial<Look> = {
    length: 0.47,
    build: 0.7,
    neckLength: 0.45,
    headSize: 0.8,
    beakShape: 'stout',
    beakLength: 1,
    cap: '#363a3d',
    head: '#b8bcbe',
    throat: '#d2d5d6',
    neck: '#8d9194',
    body: '#4a4e51',
    belly: '#eceeee',
    wing: '#43474a',
    flightFeathers: '#eceeee',
    wingTip: '#43474a',
    tail: '#43474a',
    beak: '#3a3a38',
    beakBands: [{ color: '#d6b43a', from: 0, to: 0.5 }],
    legs: '#4a4f54',
    eye: '#2a2420',
  };
}

/** A rush two birds share (Aechmophorus.rush): how many are in place, of how many and where the hindmost starts and ends. */
interface Rush { ready: number; birds: number; from: number; to: number }

export abstract class Aechmophorus extends Podicipedidae {
  static override diving: Partial<DiveProfile> = { depth: 8, bottomRun: 3 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Aechmophorus',
    common: 'Large long-necked grebes',
    note: 'The biggest North American grebes, with very long necks and long, thin bills. The neck can thrust the bill forward like a spear at a fish, and two birds or more perform a rushing display, running upright side by side across the water.',
  };

  static override behaviors: BehaviorTable<Aechmophorus> = {
    fly: {
      label: 'Take off and fly',
      cue: 'Seldom flies, and has a hard time getting off the water: it runs over the surface first. Once up it is fast, the long neck and slender body stretched out in one straight line, the big feet trailing and the small wings beating very fast. A white stripe shows in the wing.',
    },
    forage: {
      label: 'Leap and dive',
      cue: 'Springs forward with a stroke of its feet, almost clearing the water, and goes in head first with its wings tightly closed, after a small fish.',
    },
    rush: {
      label: 'Rushing display',
      needs: 'water',
      cue: 'Rises upright, neck curved and wings held back, and runs across the surface with its feet slapping, then tips forward and dives. Usually two birds or more rush side by side at the same speed. A display of the breeding season.',
    },
  };

  protected override diveTime = 2.4;
  protected override diveSpan = 9;
  protected override runUp = 14;

  protected override adjustFlightPose() {
    this.pose.neck = 0.2;
    this.pose.neckExt = 1.25;
    this.pose.head = -0.2;
  }

  /** How long a rush lasts, in seconds: about 4, up to 7 (Clifton et al. 2015, research/birds/podicipedidae.md). */
  protected rushSeconds = 4;

  /** Two birds rush side by side: a flockmate with nothing to do, or alone one drawn for it. */
  *rush(): Script {
    if (!this.world.habitat.water) return;
    yield* this.toWater();
    const gap = this.size * 0.5;
    // The longest run the water leaves (a real one is 5-20 m): out from the shallows, ending where it is deep enough
    // to dive on ahead, with room for both birds to part under water.
    const [near, far] = this.world.swimRange()!;
    const from = Math.max(near, this.box?.x[0] ?? 0);
    const to = Math.max(this.deepEnough + 3, Math.min(far - this.partAhead, this.box?.x[1] ?? 100) - gap);
    const run: Rush = { ready: 0, birds: 1, from, to };
    this.say(this.ecology.call, 2);
    // Each on its own side, so neither swims through the other.
    let aside = 0;
    const mates = this.joinedBy(1, (b) => {
      if (b.pos.x < this.pos.x) aside = gap;
      return b.rushAlong(run, gap - aside);
    }, { variants: [], beside: true });
    run.birds += mates.length;
    yield* this.rushAlong(run, aside);
    yield* this.partyLeaves(undefined, { swim: true });
  }

  /** One bird's part in a rush, `aside` ahead of the hindmost: swims to its place, rises, runs, tips forward and dives. */
  protected *rushAlong(run: Rush, aside: number): Script {
    if (!this.afloat) yield* this.toWater();
    const p = this.pose;
    yield* this.moveOnGround(run.from + aside, 2, true);
    // Side by side facing the same way while one waits for the other, and round together: necks never cross.
    p.facing = -1;
    run.ready++;
    for (let t = 0; run.ready < run.birds && t < 6; ) t += yield;
    p.facing = 1;
    // Up on its feet in the first strides, the whole body out of the water, wings held stiffly back, and the head and
    // neck still from there on.
    const rest = { ...p };
    const UP = { neck: 1.35, neckExt: 1.05, neckCurve: 1, pitch: 1.05, head: 0.05, flap: 0.5, sweep: 0.75, patter: 1.35 };
    const RISE = 0.35, TIP = 0.35;
    const secs = this.rushSeconds;
    const [x0, x1] = [run.from + aside, run.to + aside];
    // Fast at once, steady, then slowing over the last quarter to under half the speed.
    const pace = (u: number) => Math.min(1, u / 0.12, 1 - (0.6 * Math.max(0, u - 0.75)) / 0.25);
    const whole = 0.94 - 0.075;
    let gone = 0, steps = 0;
    for (let t = 0; t < secs; ) {
      const dt: number = yield;
      t += dt;
      const u = Math.min(1, t / secs);
      gone += (pace(u) * dt) / secs / whole;
      this.pos.x = x0 + (x1 - x0) * Math.min(1, gone);
      // 20 steps a second at first, 16 through the run, 10 at the end.
      const beat = ((u < 0.12 ? 20 : u < 0.75 ? 16 : 16 - 6 * ((u - 0.75) / 0.25)) / 8) * dt;
      this.patterStep(this, (steps += beat), beat, 0);
      const k = Math.min(1, t / RISE);
      for (const key of Object.keys(UP) as (keyof typeof UP)[]) p[key] = rest[key] + (UP[key] - rest[key]) * k;
      // Forward from upright over the last strides, into the dive.
      const tip = Math.max(0, 1 - (secs - t) / TIP);
      p.pitch -= 0.95 * tip;
      p.neck -= 1.05 * tip;
      p.patter *= 1 - 0.8 * tip;
      p.flap *= 1 - tip;
      p.neckCurve *= 1 - tip;
    }
    Object.assign(p, { stride: 0, patter: 0, flap: 0, sweep: 0, neckCurve: 0, wings: 'folded' });
    // The one ahead slides on, not so deep; the hindmost goes down steeply.
    yield* this.diveUnder(2, 3, 0, aside ? { ahead: this.partAhead, deep: 0.4 } : { ahead: 1, deep: 0.8 });
    yield* this.relax();
  }

  /** How far the bird ahead slides on under water as a rush ends, in units, so the two part. */
  protected partAhead = 6;

  /** At rest the long neck is drawn in, and each bird looks round now and then. */
  override *raftTogether(): Script {
    yield* super.raftTogether(false, { doze: true, neckIn: 0.45 });
  }
}

export class WesternGrebe extends Aechmophorus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Aechmophorus occidentalis',
    common: 'Western Grebe',
    note: 'Long white neck and a black cap that reaches down past the eye (on the very similar Clark’s Grebe it stops above it), with a greenish-yellow bill. Winter visitor to the bay and Strait, scattered flocks off Gardiner Beach from fall to spring, in smaller numbers than a few decades ago. Highly gregarious, wintering in large flocks. Winter flocks in Bellingham Bay once numbered in the thousands; a few hundred winter on Lake Washington and in Elliott Bay.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 30,
    call: 'a two-note, creaky krrreeet-kreet',
    presence: [2, 2, 2, 1, 0, 0, 0, 0, 1, 2, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 18, flapRate: 5.5 };

  static override look: Partial<Look> = {
    length: 0.64,
    build: 0.55,
    neckLength: 0.65,
    headSize: 0.6,
    beakLength: 1.9,
    cap: '#1c1d1e',
    head: '#f4f4f1',
    neck: '#f4f4f1',
    throat: '#f4f4f1',
    body: '#3a3d40',
    belly: '#f6f6f3',
    wing: '#3a3d40',
    wingStripe: '#f4f4f1',
    tail: '#3a3d40',
    beak: '#c4c25a',
    legs: '#4a4f54',
    eye: '#b02020',
  };
}

export abstract class Podilymbus extends Podicipedidae {
  static override diving: Partial<DiveProfile> = { depth: 4, quickUnder: 4, bottomRun: 3, surfaceReach: 5 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Podilymbus',
    common: 'Thick-billed grebes',
    note: 'Brown, thick-billed grebes of ponds and marshes. Now and then they sink out of sight instead of diving.',
  };

  static override behaviors: BehaviorTable<Podilymbus> = {
    forage: {
      label: 'Dive',
      cue: 'Tips forward and goes under head first, then hunts small fish and shrimps under water. In a hurry it plunges and is gone in a flash.',
    },
    sinkAway: {
      label: 'Sink out of sight',
      needs: 'water',
      cue: 'Now and then, when something worries it, lets the air out of its body and feathers and sinks where it sits, until only the head shows and then nothing, with hardly a ripple. It comes up again with little more than its head out of the water.',
      weight: 0.75,
    },
    raftTogether: null,
  };

  protected override diveTime = 4;
  protected override diveSpan = 5;
  protected override diveLeap = 0.3;
  protected override dives = 3;

  /** Down until only the head shows, a wait like that, and under; up again some way off, only the head out, and at last riding high. */
  *sinkAway(): Script {
    if (!this.world.swimRange()) return;
    yield* this.toWater();
    const out = this.inBoxX(this.deepEnough + 5);
    if (this.pos.x < out) yield* this.moveOnGround(out, 1.5);
    yield* this.rideLow(1.6, true);
    yield* this.wait(rand(1, 2));
    yield* this.sinkUnder(0.9, 2.5, this.inBoxX(this.pos.x + (this.pos.x > 80 ? -1 : 1) * rand(6, 9)) - this.pos.x);
    yield* this.wait(rand(1.5, 2.5));
    yield* this.relax(1.2);
  }
}

export class PiedBilledGrebe extends Podilymbus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Podilymbus podiceps',
    common: 'Pied-billed Grebe',
    note: 'Brown and plump, with a short, thick, chicken-like bill, a white patch under the tail and no neck to speak of. A bird of freshwater ponds that is scarce on the bay itself, where it sits in sheltered corners in winter.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 1,
    call: 'cuk-cuk-cuk-cow-cow-cow (a spring call from ponds); quiet in winter',
    presence: [1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1],
  };

  static override flight: Partial<FlightProfile> = { flapRate: 8, cruiseSpeed: 15 };

  static override look: Partial<Look> = {
    length: 0.33,
    build: 0.85,
    neckLength: 0.3,
    headSize: 0.9,
    beakShape: 'stout',
    beakLength: 0.6,
    tailLength: 0.03,
    head: '#7a6048',
    throat: '#ece6da',
    eyeRing: '#f0ece2',
    body: '#80674f',
    belly: '#c9bca8',
    wing: '#6f5842',
    tail: '#6f5842',
    beak: '#cdb98e',
    legs: '#4a4038',
    eye: '#2a2018',
  };
}

// ================================================================= Suliformes

export abstract class Suliformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Suliformes',
    common: 'Cormorants and relatives',
    note: 'Fish-eaters with all four toes joined by webbing, a hooked bill tip and plumage that gets wet. They swim low with the bill tilted up, and they have to take off with a run across the water.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 16,
    power: 0.35,
    agility: 0.35,
    braking: 0.25,
    glide: 0.35,
    flapRate: 4.5,
    flapDuty: 1,
    ceiling: 30,
  };

  static override ecology: Partial<Ecology> = { habitat: 'beach', perches: ['post', 'rock'], gait: 'walk', groundSpeed: 2.5, swims: true, posture: 0.7 };
  static override look: Partial<Look> = { build: 0.55, neckLength: 0.45, legLength: 0.1, tailLength: 0.3, wingSpan: 1.7, headSize: 0.5, beakShape: 'hook', beakLength: 1.4, legsTrail: false };

  static override behaviors: BehaviorTable<Suliformes> = {
    fly: {
      label: 'Take off and fly',
      cue: 'From the water it pattering-runs on the surface, flapping hard. From a post it just drops and flaps. In flight the neck is stretched out and the wingbeat is steady and fast, with no gliding bursts like a gull.',
    },
  };

  protected override runUp = 8;

  override *fly(): Script {
    yield* patter(this, this.runUp);
    yield* super.fly();
  }

  protected override adjustFlightPose() {
    this.pose.neck = 0.3;
    this.pose.neckExt = 1.1;
    this.pose.head = 0.15;
  }

  /** Drawn in, a long neck more, so that the bill is on the breast and not in the air ahead of it. */
  protected override get preenNeck() {
    const { build, neckLength } = this.look;
    return { neck: 0.7, neckExt: Math.min(1, (0.17 + 0.4 * build) / neckLength) };
  }

  /** Upright on a perch, flat and low with the bill tilted up on the water. */
  protected override restingPose() {
    return this.afloat ? { ...super.restingPose(), pitch: 0.05, head: 0.2 } : super.restingPose();
  }

  /** A bird on a piling over the water is not swimming. */
  override get afloat(): boolean {
    return super.afloat && this.pos.y < 0.5;
  }
}

export abstract class Phalacrocoracidae extends Suliformes {
  static override diving: Partial<DiveProfile> = { depth: 7.5 };
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Phalacrocoracidae',
    common: 'Cormorants',
    note: 'Unlike ducks and loons, cormorant feathers soak up water, which cuts buoyancy for diving. The price is that a cormorant has to stand with its wings spread to dry out after every fishing trip.',
  };
  static override ecology: Partial<Ecology> = { flockSize: 8 };

  static override behaviors: BehaviorTable<Phalacrocoracidae> = {
    dryWings: {
      label: 'Spread wings to dry',
      cue: 'After fishing, stands upright on a rock or piling with both wings held half open to dry, and may stay like that for a long time.',
    },
    forage: {
      eats: 'baitfish',
      label: 'Dive for fish',
      cue: 'Swims low, then dives from the surface and paddles down with its feet, mostly after fish near the bottom. After a bout of fishing it often goes to a rock or piling to dry its wings.',
    },
    feedTogether: {
      eats: 'baitfish',
      label: 'Fish together',
      cue: 'Birds sometimes forage together in groups, diving for fish.',
      feeding: true,
      flock: true,
    },
    dryTogether: {
      label: 'Dry wings side by side',
      cue: 'After fishing, the flock gathers on rocks or pilings, many of them with their wings held half open to dry.',
      flock: true,
    },
  };

  protected diveTime = 2.5;
  protected diveSpan = 8;
  protected dives = 3;
  /** How high it springs before it goes under; 0 slips under. Only Brandt's has a source for a leap (phalacrocoracidae.md). */
  protected diveLeap = 0;
  /** Seconds it holds the wings out. */
  protected dryTime = 6;

  override forage(): Script {
    return this.fishDive();
  }

  /**
   * Alone, two bouts, with its wings dried on a perch after the second (owner decision 10: a "sometimes" shows as some
   * rounds of one animation; the drying comes last because a bird stays at its food from the first catch to the last).
   */
  *fishDive(): Script {
    if (!this.world.habitat.water) return;
    // A bird fishing with the flock stays with it.
    const rounds = this.flock?.on ? 1 : 2;
    for (let round = 0; round < rounds; round++) {
      yield* this.fishBout();
      // A rest on the water between bouts; the drying after the last.
      if (round < rounds - 1) yield* this.wait(rand(1.2, 2));
    }
    if (rounds > 1) yield* this.dryWings();
  }

  /** Out to the water and a bout of `dives` dives, swallowing each catch at the surface. */
  private *fishBout(): Script {
    yield* this.toWater();
    for (let i = 0; i < this.dives; i++) {
      const { x } = this.foodSpot(4);
      if (this.flock?.on) {
        const clear = this.clearWater(x);
        yield* this.moveOnGround(clear, this.paceTo(clear, 0.8), true);
      } else yield* this.moveOnGround(x, 0.8);
      // Afloat a moment first: one just down from the air would go straight on under.
      yield* this.wait(0.5);
      yield* this.diveUnder(this.diveTime, this.diveDx(this.diveSpan), (far) => this.clearLeap(far));
      if (this.pose.carry) {
        this.hold(this.pose.carry);
        yield* this.poseTo({ neck: 1.3, head: 0.6 }, 0.2);
        yield* this.wait(0.6);
        this.hold(null);
      }
    }
    yield* this.relax();
  }

  /** Its leap, if it comes down (`far` ahead at most, see diveUnder) clear of the others on the water; else it slips under. */
  private clearLeap(far = Infinity): number {
    const x = this.pos.x + this.pose.facing * Math.min(1.5 * this.diveLeap, far);
    const gap = MIN_GAP * this.size + 0.2;
    // One under water counts where it is about to come up, and where it is till its back is well down; one paddling, all along the way it goes meanwhile.
    const back = -2 * this.frame.b;
    const way = (b: Bird) => (b.pose.stride ? b.pose.facing * 0.4 * b.ecology.groundSpeed : 0);
    const near = (b: Bird) =>
      b.submerged ? (b.pos.y > back && Math.abs(b.pos.x - x) < gap) || (b.pos.y > -4 && !!b.claim && Math.abs(b.claim.x - x) < gap) : b.pos.y < 3 && Math.abs(clamp(x, Math.min(b.pos.x, b.pos.x + way(b)), Math.max(b.pos.x, b.pos.x + way(b))) - x) < gap;
    return this.flock?.birds.some((b) => b !== this.me && near(b)) ? 0 : this.diveLeap;
  }

  /** One that leaps waits a moment for the others to make room ahead of it, unless one floats where it is: then it goes at once. */
  protected override *poise(): Script {
    const alone = () => !this.flock?.birds.some((b) => b !== this.me && b.afloat && Math.abs(b.pos.x - this.pos.x) < MIN_GAP * this.size);
    for (let t = 0; this.diveLeap && t < 2 && !this.clearLeap() && alone(); ) t += yield;
  }

  *dryWings(): Script {
    yield* this.toPerch();
    yield* this.spreadWings();
  }

  /** Side by side on the pilings or rocks, a few to each, then wings out: three birds in four, the rest only stand there. */
  *dryTogether(): Script {
    const idle = this.placeIn() % 4 === 2;
    if (!(yield* this.perchInRows(['post', 'rock', 'log', 'branch'], 4, 0.7))) {
      // No seat left: up on the rocks beside the others, where there is room.
      const { rockTop } = this.world;
      const spots = Array.from({ length: 200 }, (_, i) => i * 0.5).map((x) => ({ x, y: rockTop.call(this.world, x) })).filter((q) => q.y > 1 && this.clearOf(q, MIN_GAP));
      const spot = spots.sort((a, b) => Math.abs(a.x - this.pos.x) - Math.abs(b.x - this.pos.x))[0];
      if (!spot) return yield* this.dryWings();
      this.claim = spot;
      yield* this.wait(this.stagger * 1.5);
      // It may be a step outside the flock's room, which would set it down on the sand.
      yield* this.flyTo(spot, { exit: true });
    }
    if (idle) return yield* this.lookAround(this.dryTime);
    yield* this.spreadWings();
  }

  /** Upright, both wings held out half-spread and drooping a little (AU, EDW88 in research/birds/phalacrocoracidae.md). */
  protected *spreadWings(): Script {
    yield* this.holdWingsOut(this.dryTime, { spread: 0.75, droop: 0.35, pitch: 1.1 });
  }

  /** Cross the bay at `height`, landing back on the water. */
  protected *cross(height: number): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    yield* patter(this, this.runUp);
    const x = this.pos.x > 76 ? water.from + 8 : 92;
    // Down to it soon, off a rock or piling, and level from there.
    const go = x - this.pos.x;
    yield* this.flyTo({ x: this.pos.x + go * 0.3, y: height }, { land: false });
    yield* this.flyTo({ x: x - go * 0.15, y: height }, { land: false });
    yield* this.flyTo({ x, y: 0 });
    yield* this.relax();
  }
}

export abstract class Nannopterum extends Phalacrocoracidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Nannopterum',
    common: 'Double-crested and Neotropic cormorants',
    note: 'Cormorants of lakes, rivers and bays as well as the coast. They travel in lines and Vs.',
  };

  // Cues per research/birds/phalacrocoracidae.md (Double-crested only); Pelagic and Brandt's keep the family's.
  static override behaviors: BehaviorTable<Nannopterum> = {
    dryWings: {
      label: 'Spread wings to dry',
      cue: 'After fishing, stands upright on a post, rock or snag with both wings held half-spread, drying its soaked feathers in the sun and breeze. The pose identifies a cormorant at a distance.',
    },
    forage: {
      label: 'Dive for fish',
      cue: 'Swims low with the bill tilted up, then goes under. After a bout of fishing it often goes to a perch to dry its wings.',
    },
    // No source has Double-crested Cormorants drying in groups (only Pelagic: research/birds/phalacrocoracidae.md), so
    // it is not a flock behavior for them (owner, 2026-12-13); alone it would be dryWings again, so it goes.
    dryTogether: null,
    vFlight: {
      label: 'Fly across the bay in a V',
      cue: 'Flocks cross the bay in long lines or loose V’s, each bird’s neck showing a slight crook just behind the head. Compare Brandt’s Cormorant, which flies in long lines low over the water.',
      flock: true,
      leaves: true,
    },
  };

  /** The neck rises a little from the body and bends at the head: a crook just behind it (AU, BW). */
  protected override adjustFlightPose() {
    super.adjustFlightPose();
    this.pose.neck = 0.4;
    this.pose.head = -0.3;
  }

  *vFlight(): Script {
    yield* this.formationFlight('V', 16, { overWater: true });
  }
}

export class DoubleCrestedCormorant extends Nannopterum {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Nannopterum auritum',
    common: 'Double-crested Cormorant',
    note: 'Black with an orange-yellow patch of bare skin at the base of the bill and a kink in the neck in flight. The one that perches on pilings in the bay and flies in lines over the water. Present all year, most numerous in late summer and fall. Groups sometimes fish together.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 12,
    perches: ['post', 'log', 'rock'],
    call: 'a low, pig-like grunt, urrrrk (at the nest and roost); silent otherwise',
    presence: [2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 17, flapRate: 4 };

  // Likes shallow, sheltered water: shorter dives than the open-coast cormorants, and long drying sessions.
  protected override diveTime = 2.2;
  protected override diveSpan = 7;
  protected override dryTime = 8;

  static override look: Partial<Look> = {
    length: 0.81,
    build: 0.6,
    neckLength: 0.5,
    headSize: 0.5,
    beakLength: 1.4,
    throat: '#e0902a',
    body: '#2b2a28',
    belly: '#2b2a28',
    head: '#2b2a28',
    wing: '#4a4338',
    tail: '#232220',
    beak: '#8c7a4a',
    legs: '#232220',
    eye: '#2f8a8a',
  };
  static override variants: Variants = {
    // Young birds: brown, with a pale buff neck and breast.
    juvenile: { body: '#4a4036', belly: '#c8b89a', head: '#5a4e42', wing: '#3e362e', tail: '#2e2822' },
  };
}

export abstract class Urile extends Phalacrocoracidae {
  static override diving: Partial<DiveProfile> = { depth: 10 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Urile',
    common: 'Rock cormorants',
    note: 'Glossy, slim-necked cormorants of rocky coasts, usually found on rocks and cliffs and fishing in clean salt water. They nest on cliff ledges.',
  };

  static override behaviors: BehaviorTable<Urile> = {
    skimLow: {
      label: 'Skim the waves',
      cue: 'Flies straight and low over the water, neck stretched out, wings beating steadily.',
    },
  };

  static override look: Partial<Look> = { neckLength: 0.52, beakShape: 'thin', beakLength: 1.2 };

  protected override diveTime = 3;
  protected override diveSpan = 10;
  protected override dryTime = 4;

  *skimLow(): Script {
    yield* this.cross(1.8);
  }
}

export class PelagicCormorant extends Urile {
  static override diving: Partial<DiveProfile> = { depth: 11 };
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Urile pelagicus',
    common: 'Pelagic Cormorant',
    note: 'The slimmest cormorant, with a thin neck, a thin dark bill and a small head. In summer a white patch shows on the flank. Nests on the cliffs of Protection Island and is present all year, often on rocks and pilings along the bay.',
  };

  // BirdWeb: "Feeding is a solitary activity." It still dries its wings with the others.
  static override behaviors: BehaviorTable<PelagicCormorant> = {
    forage: {
      label: 'Dive for fish',
      cue: 'Swims low, then dives from the surface and paddles down with its feet to hunt small fish and shrimps near the bottom, often around rocks. It fishes alone. Afterwards it goes to a rock or piling to dry its wings.',
    },
    feedTogether: null,
  };

  static override ecology: Partial<Ecology> = { flockSize: 6,
    perches: ['rock', 'post'],
    call: 'a soft, hissing croak at the nest; usually silent',
    presence: [2, 2, 2, 2, 2, 3, 3, 3, 2, 2, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 16, flapRate: 5.5 };

  // Deepest and longest dives of the three.
  protected override diveTime = 3.2;
  protected override dryTime = 3;
  protected override runUp = 7;

  static override look: Partial<Look> = {
    length: 0.7,
    build: 0.4,
    neckLength: 0.55,
    headSize: 0.42,
    beakLength: 1.1,
    throat: '#8a2f2a',
    body: '#232a2a',
    belly: '#232a2a',
    head: '#232a2a',
    wing: '#2e3636',
    tail: '#1d2222',
    beak: '#3a3a3a',
    legs: '#2a2222',
    eye: '#2f8a6a',
  };
}

export class BrandtsCormorant extends Urile {
  // The speed of its leap takes it on down.
  static override diving: Partial<DiveProfile> = { quickUnder: 3 };
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Urile penicillatus',
    common: 'Brandt’s Cormorant',
    note: 'The stocky black cormorant of the open coast, with a buff band across the throat and short tail. Not resident at Discovery Bay; seen on the Strait from late summer through winter on rocks and over the water, often in long, low lines.',
  };

  static override behaviors: BehaviorTable<BrandtsCormorant> = {
    forage: {
      label: 'Dive for fish',
      cue: 'Swims low, then leaps clear of the water and goes in head first, and paddles down with its feet, mostly after fish near the bottom. After a bout of fishing it often goes to a rock or piling to dry its wings for a short while.',
    },
    feedTogether: {
      label: 'Fish together',
      cue: 'Often fishes in flocks. Where a school gathers, many birds crowd the water, long necks up, and dive again and again.',
    },
    dryWings: {
      label: 'Spread wings to dry',
      cue: 'After fishing, stands upright on a rock or piling with both wings held half open to dry. Unlike other cormorants, it does not hold them out for long.',
    },
    dryTogether: {
      label: 'Dry wings side by side',
      cue: 'After fishing, the flock gathers on rocks or pilings. Many of the birds hold their wings half open to dry, but only for a short time, and then rest with them folded.',
      flock: true,
    },
    // Its best mark: "long lines low over the water" (AU, BW in research/birds/phalacrocoracidae.md).
    skimLow: {
      label: 'Skim the waves',
      cue: 'Flies straight and low over the water, neck stretched out, wings beating steadily. Flocks string out in long lines.',
      flock: 'either',
      leaves: true,
      weight: 2,
    },
  };

  override *dryTogether(): Script {
    yield* super.dryTogether();
    yield* this.lookAround(rand(4, 6));
  }

  override *skimLow(): Script {
    if (!this.flock?.away) return yield* super.skimLow();
    // Out across the scene in a line and back in one, down on the water.
    yield* this.travelInFormation(['up', 'back'], { height: 5, shapes: ['line', 'line'], wave: 0.08, silent: true });
  }

  static override ecology: Partial<Ecology> = { flockSize: 15,
    perches: ['rock', 'post'],
    call: 'a low grunt; silent away from the colony',
    presence: [2, 2, 1, 1, 0, 0, 0, 1, 2, 2, 2, 2],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 17, flapRate: 4.5 };

  // Strong, steady diver of open water: longest runs, long dives. Unlike the others it does not hold its wings out for long [AAB-LH].
  protected override diveSpan = 11;
  protected override diveLeap = 1.4;
  protected override dryTime = 1.5;
  protected override runUp = 10;

  static override look: Partial<Look> = {
    length: 0.84,
    build: 0.65,
    neckLength: 0.42,
    headSize: 0.5,
    tailLength: 0.22,
    beakLength: 1.3,
    throat: '#b39a6c',
    body: '#1e2020',
    belly: '#1e2020',
    head: '#1e2020',
    wing: '#2a2c2c',
    tail: '#1a1c1c',
    beak: '#3a3a3a',
    legs: '#1e1e1e',
    eye: '#2f8a8a',
  };
}
