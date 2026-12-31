/**
 * Sparrows, finches, blackbirds and their Old World counterparts: the small
 * seed and insect eaters of the yard. Passeriformes and Passerellidae are
 * imported; the other four families (finches, blackbirds, Old World sparrows,
 * starlings) start here.
 *
 * New World sparrows inherit the double-scratch from Passerellidae, each with
 * its own share of it (`scratching`).
 */
import { type Bird, clamp, MIN_GAP, type NumericPose, rand, TAU } from '../core/Bird';
import { CONE_TWIG, type FoodKind } from '../core/food';
import type { Flock } from '../core/Flock';
import { STAGE } from '../core/World';
import type { BehaviorTable, Ecology, FlightProfile, Look, PerchKind, Script, Taxon, Variants, Vec } from '../core/traits';
import { Passerellidae, Passeriformes } from './passeriformes';


// ============================================================ Passerellidae

// ---- Junco

export abstract class Junco extends Passerellidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Junco',
    common: 'Juncos',
    note: 'Ground-feeding sparrows of conifer forest with pale bills and white outer tail feathers, shown whenever the tail is spread.',
  };

  static override ecology: Partial<Ecology> = { perches: ['shrub', 'post', 'branch'] };

  static override behaviors: BehaviorTable<Junco> = {
    forage: {
      eats: { yard: ['fallenSeed', 'litterBugs'], beach: 'fallenSeed' },
      label: 'Hop and pick',
      cue: 'Hops quickly over the ground, turning this way and that and stopping to pick up seeds and insects. Now and then it scratches, with a small hop forward and a kick back with both feet.',
    },
    tailFlash: {
      label: 'Flick the tail, then flush',
      cue: 'Hops over the ground, now and then opening and shutting the tail a little so the white outer feathers show for an instant. When it flies up to cover it spreads the tail wide and the white flashes. A Spotted Towhee shows white only at the tail corners.',
    },
    feedTogether: {
      eats: 'fallenSeed',
      label: 'Feed as a flock',
      cue: 'Winter flocks hop and scratch together on the ground for seeds and insects.',
      feeding: true,
      flock: true,
      weight: 2,
    },
  };

  protected override scratching = 0.15;
  protected override feedingStops = 6;
  protected override feedsIn = 'both' as const;

  /** The tail is spread wide the whole time it is in the air, so the white edges show on takeoff. */
  protected override adjustFlightPose() {
    this.pose.tailFan = 0.9;
  }

  /** Some hops off, and nearer the viewer or farther, for a zigzag; and now and then a flick of the tail first. In a flock it keeps to its row. */
  protected override nextStop(): Vec {
    if (!this.flock?.on) this.depthTo = this.meal?.kind === 'fallenSeed' ? rand(0, 0.6) * this.size : 0;
    return this.foodSpot(8, 3);
  }

  override *peck(...args: Parameters<Passerellidae['peck']>): Script {
    yield* super.peck(...args);
    if (Math.random() < 0.3) yield* this.flickTail();
  }

  /** The tail opened a little and shut again. */
  protected *flickTail(): Script {
    yield* this.poseTo({ tailFan: 0.35 }, 0.06);
    yield* this.wait(0.08);
    yield* this.poseTo({ tailFan: 0 }, 0.08);
  }

  *tailFlash(): Script {
    yield* this.toGround(8);
    for (let i = 0; i < 4; i++) {
      yield* this.moveOnGround(this.foodSpot(8).x);
      yield* this.lookAround(rand(0.4, 0.8));
      if (i % 2) yield* this.flickTail();
    }
    yield* this.toPerch();
    yield* this.relax();
  }
}

export class DarkEyedJunco extends Junco {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Junco hyemalis',
    common: 'Dark-eyed Junco',
    note: 'The Oregon form here: dark slate hood, brown back, pinkish sides, pale pink bill. Present all year on the Miller Peninsula; the flocks on lawns and along the forest edge are largest from fall to spring. In eastern Washington, flocks often number up to 100 birds.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 20, scenes: { beach: 1 },
    call: 'tsip, and a dry smacking tck',
    song: 'a flat, musical trill on one pitch',
    presence: [3, 3, 3, 2, 2, 2, 2, 2, 2, 3, 3, 3],
  };

  static override look: Partial<Look> = {
    length: 0.15,
    build: 0.65,
    tailLength: 0.6,
    body: '#8a6a52',
    belly: '#f2efe8',
    head: '#2b2d31',
    throat: '#2b2d31',
    wing: '#6b5848',
    tail: '#2b2d31',
    tailEdge: '#f4f1ea',
    tailEdgeHides: true,
    beak: '#e6c9b8',
    legs: '#c8a79a',
  };
  static override variants: Variants = {
    // Female: paler, grayer hood and a duller brown back.
    female: { head: '#5a5c60', throat: '#5a5c60', body: '#8a7262' },
    // Juvenile: streaked gray-brown all over, with the same white outer tail feathers.
    juvenile: { head: '#7a7268', throat: '#9a9288', body: '#7e6a58', belly: '#d8d0c4', spots: '#5a4a3e' },
  };
}

// ---- Melospiza

export abstract class Melospiza extends Passerellidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Melospiza',
    common: 'Marsh and song sparrows',
    note: 'Streaky brown sparrows of thickets and wet ground, long in the tail. Their tail wobbles in flight.',
  };

  static override ecology: Partial<Ecology> = { perches: ['shrub', 'post'] };

  static override behaviors: BehaviorTable<Melospiza> = {
    pumpFlight: {
      label: 'Fly low, pumping the tail',
      cue: 'A short, low flight from one thicket to the next with the long tail bobbing up and down. A Dark-eyed Junco flashes white at the same moment; a Song Sparrow shows only brown.',
    },
  };

  protected override adjustFlightPose() {
    this.pose.tailAngle = 0.45 * Math.sin(this.airTime * 22);
  }

  *pumpFlight(): Script {
    const next = this.findPerch(['shrub', 'post'], 'far');
    if (next) yield* this.flyTo(next);
    yield* this.relax();
  }
}

export class SongSparrow extends Melospiza {
  static override behaviors: BehaviorTable<SongSparrow> = {
    forage: {
      eats: { yard: ['litterBugs', 'fallenSeed'], beach: ['wrack', 'fallenSeed'] },
      label: 'Hop, pick, sometimes scratch',
      cue: 'Hops along close to cover, picking insects and seeds off the ground. Sometimes it scratches, with a small hop forward and a kick back with both feet.',
    },
  };

  protected override scratching = 0.3;

  static override taxon: Taxon = {
    rank: 'species',
    name: 'Melospiza melodia',
    common: 'Song Sparrow',
    note: 'Brown, heavily streaked, with the streaks gathering into a dark central spot on the breast. The commonest sparrow of Gardiner and the Discovery Bay shoreline thickets, singing from a bush top most of the year.',
  };

  static override ecology: Partial<Ecology> = { scenes: { beach: 2 },
    call: 'chimp (a flat, nasal chip)',
    song: 'maids-maids-maids, put on your tea-kettle-ettle-ettle',
    presence: [2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.15,
    tailLength: 0.65,
    // Often held up, on the ground too.
    tailCock: 0.6,
    tailShape: 'fan',
    body: '#8b6a4a',
    belly: '#efe9df',
    head: '#8a6648',
    cap: '#7a4e30',
    throat: '#efe9df',
    breast: '#efe9df',
    band: '#5a3b25',
    spots: '#5a3b25',
    wing: '#7a5a3e',
    tail: '#6e5238',
    beak: '#6b5b4c',
    legs: '#c8a58a',
  };
}

// ---- Zonotrichia

export abstract class Zonotrichia extends Passerellidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Zonotrichia',
    common: 'Crowned sparrows',
    note: 'Large, plain-breasted sparrows with striped or colored crowns. They feed in loose flocks on the ground near brush, hopping, pecking and at times scratching.',
  };

  static override ecology: Partial<Ecology> = { perches: ['shrub', 'post'], posture: 0.3 };

  static override behaviors: BehaviorTable<Zonotrichia> = {
    forage: {
      eats: 'fallenSeed',
      label: 'Hop and peck, upright',
      cue: 'Hops over open ground near brush, standing rather upright, and picks up seeds. It scratches the litter with both feet at times, but much less than a towhee or Fox Sparrow.',
    },
    feedTogether: {
      eats: 'fallenSeed',
      label: 'Feed as a flock',
      cue: 'The flock spreads out from the brush onto open ground to feed on fallen seed. At any alarm the birds dash back into cover, sit still, then hop up to look before coming out again.',
      feeding: true,
      flock: true,
      weight: 2,
    },
  };

  /** How upright it stands when it stops to scan. */
  protected alertPitch = 0.5;

  protected override scratching = 0.15;
  protected override feedsIn: 'cover' | 'open' = 'open';

  override *peck(...args: Parameters<Passerellidae['peck']>): Script {
    yield* super.peck(...args);
    yield* this.standTall(rand(0.5, 1));
  }

  private *standTall(seconds: number): Script {
    yield* this.poseTo({ pitch: this.alertPitch, neck: 1.2, head: 0.2 }, 0.1);
    yield* this.lookAround(seconds);
    yield* this.relax(0.1);
  }

  override *feedTogether(): Script {
    yield* super.feedTogether();
    if (!this.flock?.on) return;
    // Those done first take another stop, and another: the alarm comes while they peck.
    yield* this.regroup(() => this.nextBite());
    this.landHop();
    this.walkingTo = null;
    yield* this.dashToCover(this.flock);
  }

  /** On to the next stop and a peck, without the look round, finding nothing: it has had its share of the seed. */
  private *nextBite(): Script {
    yield* this.goOnTo(this.clearStop());
    yield* super.peck(Math.ceil(rand(1, 3)), 1, false);
  }

  /**
   * An alarm: each bird of the flock flies on its own course in among the leaves of the nearest bush and sits there, still and silent; after
   * a while they hop up one by one to the top to look, and come out again (research/birds/passerellidae.md [GS]).
   */
  private *dashToCover(flock: Flock): Script {
    if (flock.lead === this) this.say(this.ecology.call, 0.6);
    yield* this.wait(rand(0.05, 0.35));
    yield* this.intoShrub(1.3, ['shrub', 'thicket']);
    yield* this.wait(rand(3, 4) + this.placeIn() * 0.3);
    // Up onto the leaves over it, if there is room for one more there: taken before another looks for one.
    const { x, y } = this.pos;
    const off = (q: Vec) => Math.hypot(q.x - x, q.y - y);
    const tops = this.world.habitat.perches.filter((q) => q.kind === 'shrub' || q.kind === 'thicket').flatMap((q) => this.world.seatsOn(q, this.size * 0.45));
    const top = tops.filter((q) => off(q) < this.size * 1.5 && this.clearOf(q, MIN_GAP + 0.05)).sort((a, b) => off(a) - off(b))[0];
    if (top) {
      this.claim = top;
      yield* this.poseTo({ cover: 0 }, 0.12);
      yield* this.clamber(top, true);
      yield* this.standTall(rand(1.5, 2.5));
    } else {
      yield* this.wait(rand(1.5, 2.5));
      yield* this.poseTo({ cover: 0 }, 0.12);
    }
    this.depthTo = this.ownRow;
    yield* this.flyOver(this.clearSpot(this.pos.x, 10));
    yield* this.relax();
  }
}

export class WhiteCrownedSparrow extends Zonotrichia {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Zonotrichia leucophrys',
    common: 'White-crowned Sparrow',
    note: 'Crisp black and white head stripes, gray breast, pink-orange bill. The Puget Sound form nests in brushy clearings and the dune edge at Gardiner and along the Miller Peninsula from April to August; a few stay through winter. Winter birds feed in flocks, often with Golden-crowned Sparrows; first-winter birds have brown and tan head stripes.',
  };

  static override ecology: Partial<Ecology> = {
    // Flocks may involve more than 100 birds (National Geographic).
    flockSize: 100, scenes: { beach: 2 },
    call: 'pink! (a sharp, metallic chip)',
    song: 'I-whistle-then-buzz-chee-zee (a clear whistle, then buzzy trills)',
    presence: [1, 1, 2, 3, 3, 3, 3, 3, 2, 2, 1, 1],
  };

  protected override alertPitch = 0.65;

  static override look: Partial<Look> = {
    length: 0.17,
    tailLength: 0.65,
    body: '#8a7a6a',
    belly: '#c6c3bd',
    head: '#b9b6b0',
    cap: '#f5f5f2',
    eyeLine: '#161616',
    throat: '#b9b6b0',
    breast: '#b9b6b0',
    wing: '#7a5e48',
    wingBar: '#e8e3da',
    tail: '#6a5a4a',
    beak: '#e6a852',
    legs: '#c9a98a',
  };
  static override variants: Variants = {
    // First winter: brown and tan head stripes instead of black and white.
    juvenile: { cap: '#c0a07a', eyeLine: '#7a5a3a' },
  };
}

export class GoldenCrownedSparrow extends Zonotrichia {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Zonotrichia atricapilla',
    common: 'Golden-crowned Sparrow',
    note: 'A yellow crown patch edged in black, on a dull gray-brown bird with a dark bill. A winter visitor from October to April under brush piles and in weedy edges around Gardiner; gone by May to nest in Alaska and northern British Columbia. Winter flocks feed together at the brushy edges; first-winter birds have a duller crown.',
  };

  // Bites off green shoots at the edge of the lawn, too.
  static override behaviors: BehaviorTable<GoldenCrownedSparrow> = {
    forage: {
      eats: ['fallenSeed', 'grass'],
      label: 'Hop, peck, nip shoots',
      cue: 'Hops over the ground near brush, picking up seeds and nipping off buds and green shoots. At times it scratches in the leaf litter.',
    },
  };

  static override ecology: Partial<Ecology> = { flockSize: 12,
    call: 'tseep (a thin, sliding note)',
    song: 'oh dear me (three whistles, each lower than the last)',
    presence: [3, 3, 2, 1, 0, 0, 0, 0, 0, 2, 3, 3],
  };

  // Stays low and hunched where the White-crowned stands tall.
  protected override alertPitch = 0.4;

  static override look: Partial<Look> = {
    length: 0.17,
    tailLength: 0.65,
    body: '#8a7660',
    belly: '#b5afa6',
    head: '#8a7f74',
    cap: '#e8b923',
    eyeLine: '#1a1a1a',
    throat: '#b5afa6',
    breast: '#b5afa6',
    wing: '#7a6048',
    wingBar: '#d8d0c2',
    tail: '#6a5a4a',
    beak: '#5a5048',
    legs: '#7a6a5a',
  };
  static override variants: Variants = {
    // First winter: a duller, smaller gold crown and little or no black.
    juvenile: { cap: '#b8a058', eyeLine: undefined },
  };
}

// ---- Passerella

export abstract class Passerella extends Passerellidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Passerella',
    common: 'Fox sparrows',
    note: 'Big, round sparrows with heavy breast spots and a rusty tail. They scratch harder than any other sparrow.',
  };

  static override behaviors: BehaviorTable<Passerella> = {
    forage: {
      eats: ['fallenSeed', 'litterBugs'],
      label: 'Double-scratch',
      cue: 'Under the brush it jumps forward a little, then kicks back with both feet, again and again, sending a small shower of leaves behind it. It stops often to pick up the seeds and insects it uncovers. A towhee feeds the same way, but a Fox Sparrow is brown, with a heavily spotted breast.',
    },
  };
}

export class FoxSparrow extends Passerella {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Passerella iliaca',
    common: 'Fox Sparrow',
    note: 'The dark Sooty form here: chocolate-brown above, with thick, blotchy spots below that merge on the breast. Arrives in October and stays to April in the thickets around Gardiner, scarce and often alone.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'tchup (a loud smack)',
    song: 'sweet sweet swee-et chew chew (rich, slurred whistles, mostly in spring)',
    presence: [2, 2, 2, 1, 0, 0, 0, 0, 0, 1, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.18,
    build: 0.7,
    tailLength: 0.65,
    body: '#4d3426',
    belly: '#efe9df',
    head: '#5a4030',
    breast: '#efe9df',
    spots: '#4a2f20',
    wing: '#5a3a28',
    tail: '#7a3a1c',
    beak: '#cfa840',
    legs: '#b89a80',
  };
}

// ---- Passerculus

export abstract class Passerculus extends Passerellidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Passerculus',
    common: 'Savannah sparrow',
    note: 'A single species of grassland sparrow that nests on the ground and feeds by walking and running through the grass.',
  };

  static override ecology: Partial<Ecology> = { perches: ['post', 'shrub'], gait: 'run', groundSpeed: 7 };

  static override behaviors: BehaviorTable<Passerculus> = {
    forage: {
      eats: { yard: ['grassBugs', 'lawnSeed'], beach: ['grassBugs', 'fallenSeed'] },
      label: 'Walk and run through the grass',
      cue: 'Walks and runs through the short grass like a mouse, picking up insects and seeds.',
    },
    flush: {
      at: 'grass',
      label: 'Flush in a zigzag',
      cue: 'Startled, it flies up out of the grass in a jerky zigzag, goes a short way, and drops suddenly back into the grass.',
    },
    feedTogether: {
      eats: { yard: 'lawnSeed', beach: 'fallenSeed' },
      label: 'Feed as a flock',
      cue: 'Loose flocks walk and run through the short grass, well apart, picking up insects and seeds.',
      feeding: true,
      flock: true,
    },
  };

  // "Occasionally", and weakly.
  protected override scratching = 0.05;
  protected override feedingStops = 5;

  protected override nextStop(): Vec {
    return this.foodSpot(10, 4);
  }

  /** At a walk, then the rest of the way at a run, low. */
  protected override *goOnTo(spot: Vec): Script {
    const way = spot.x - this.pos.x;
    if (this.onGround && Math.abs(way) < this.footRange) {
      yield* this.moveOnGround(this.pos.x + way * 0.4, 0.5, true);
      yield* this.poseTo({ crouch: 0.35, pitch: 0 }, 0.08);
      yield* this.moveOnGround(spot.x, 1.7);
      yield* this.relax(0.08);
    } else yield* this.travelTo(spot);
  }

  /** Startled out of the grass, and down in it again a short way on. */
  *flush(): Script {
    const [lo, hi] = this.placeRange('grass');
    yield* this.lookAround(rand(0.6, 1.2));
    this.say(this.ecology.call, 1);
    yield* this.zigzagAway({ dir: this.pos.x > (lo + hi) / 2 ? -1 : 1, legs: 3, step: 4, on: 3 });
    yield* this.poseTo({ crouch: 0.4 }, 0.1);
    yield* this.wait(rand(0.6, 1));
    yield* this.relax();
  }
}

export class SavannahSparrow extends Passerculus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Passerculus sandwichensis',
    common: 'Savannah Sparrow',
    note: 'Streaky and pale, with a yellow eyebrow, a short notched tail and pink legs. A summer bird of the beach-grass edge at Gardiner and the open grass on Protection Island and the Miller Peninsula, from April to September.',
  };

  static override ecology: Partial<Ecology> = {
    // Feeds 1 to 10 m from the next (Ginter & Desmond 2005, in research/birds/passerellidae.md): 1 m is 7 of its body lengths.
    flockSize: 8, flockSpacing: 7, scenes: { beach: 3 },
    call: 'tsip (thin)',
    song: 'tip-tip-tip, see-see-see, say-whee (thin and buzzy)',
    presence: [0, 0, 1, 2, 3, 3, 3, 2, 2, 1, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.14,
    tailLength: 0.4,
    body: '#8a7a62',
    belly: '#f2eee6',
    head: '#8a7a62',
    cap: '#7a6a54',
    eyeLine: '#e5c533',
    breast: '#f2eee6',
    spots: '#5a4a3c',
    wing: '#7a6a56',
    tail: '#6a5c4c',
    beak: '#8a7a68',
    legs: '#d8a898',
  };
}

// ============================================================== Fringillidae

/** Where the bill of a finch at a cone goes from its feet (Fringillidae.leaning, hung). */
type ConeReach = Partial<NumericPose> & { head: number };

export abstract class Fringillidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Fringillidae',
    common: 'Finches',
    note: 'Seed-eaters with a thick, conical bill that cracks the hull while the tongue turns the seed. They fly in bounds and may call as they go, and move in flocks.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, flapRate: 14, flapDuty: 0.45, cyclePeriod: 0.6, boundDepth: 2.2 };
  static override ecology: Partial<Ecology> = { flockSize: 12, perches: ['branch', 'shrub', 'twig'] };
  static override look: Partial<Look> = { build: 0.65, beakLength: 0.45, tailShape: 'forked', tailLength: 0.5 };

  static override behaviors: BehaviorTable<Fringillidae> = {
    fly: {
      label: 'Fly to a new spot',
      cue: 'Flight rises and dips in bounds: a burst of quick wingbeats climbs, then the bird drops before the next burst. Finches may call as they fly.',
    },
    forage: {
      eats: 'seedHeads',
      label: 'Husk a seed',
      cue: 'Turns each seed in its bill, cracks it, and lets the husk fall.',
    },
    feedTogether: {
      eats: 'seedHeads',
      label: 'Feed together',
      cue: 'Outside the nesting season the flock feeds together in a tree or a weedy patch.',
      feeding: true,
      flock: true,
      weight: 2,
    },
  };

  /** Seeds eaten at one stop. */
  protected huskCount = 2;
  /** Seconds it turns a seed in its bill before it cracks it: 2 to 3 for a small seed, all told (research/birds/fringillidae.md: COU). */
  protected huskSeconds = 1.8;
  /** Share of its stops at a seed head at which it hangs upside down. At cones it hangs at every other one, unless this is 0. */
  protected hanging = 0;
  /** How often it calls between two stops while the flock feeds. */
  protected chatter = 0;
  /** In flight it calls on one bound in this many. */
  protected callEvery = 2;
  protected override rowsDeep = 3;
  protected override piecesEach = 0.75;
  private bound = -1;

  /** In a flock a few of the birds call as they fly, not one bubble over another. */
  protected get isCaller(): boolean {
    return (this.flock?.station(this).rank ?? 0) < 2;
  }

  /** The call comes with the wingbeats that carry it up, not on the dip (research/birds/fringillidae.md: COU, BW, ADW-PS). */
  protected override adjustFlightPose() {
    if (this.airTime < 0.05) this.bound = -1;
    const { cyclePeriod, flapDuty } = this.flight;
    const n = Math.floor(this.airTime / cyclePeriod);
    const calls = n % this.callEvery === 0 && this.isCaller;
    this.pose.beakOpen = calls && this.airTime % cyclePeriod < cyclePeriod * flapDuty ? 0.7 : 0;
    if (n === this.bound) return;
    this.bound = n;
    if (calls) this.say(this.ecology.call, 0.35);
  }

  /** From one seed head to another. */
  override *forage(): Script {
    for (let i = 0; i < 3; i++) if (!(yield* this.orWait(() => this.atSeedHead(Math.random() < this.hanging)))) break;
    yield* this.relax();
  }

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
    const heads = this.meal!.site.units!;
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

  /**
   * Reaches out for a berry of the shrub from among its twigs, and eats what is in it. With `roomy`, only from a place where it
   * can be told from the next bird up there and from those on the ground below. False if none is free.
   */
  protected *atBerry(roomy = false): Script<boolean> {
    if (!this.canReach('berries')) return false;
    this.feedOn('berries');
    const reach = { neck: 1.1, head: -0.5, pitch: 0.5 };
    // Up at the ends of the twigs where there is one, its feet among the leaves.
    const leafy = (feet: Vec) => this.world.leafy(feet.x, feet.y);
    const free = (feet: Vec) => this.clearOf(feet, roomy ? 0.45 : 0.3) && (!roomy || feet.y > this.size * 0.5);
    const berry = this.pieceInReach(reach, false, undefined, [(u, feet) => u.y > 5.5 && leafy(feet) && free(feet), (_, feet) => leafy(feet) && free(feet), (_, feet) => !roomy && free(feet)]);
    if (!berry) return false;
    // Out of its row on the ground on the way up: drawn as low as that up there, it would be on top of a bird below.
    this.depthTo = 0;
    yield* this.reachFor(berry, reach, { hold: Infinity });
    yield* this.relax(0.2);
    yield* this.husk();
    yield* this.relax(0.12);
    yield* this.wait(0.35);
    return true;
  }

  /** Down to the ground for a seed that lies there. False if it found none. */
  protected *offTheGround(kind: FoodKind): Script<boolean> {
    if (!this.canReach(kind)) return false;
    this.feedOn(kind);
    this.depthTo = this.ownRow;
    const had = this.taken;
    yield* this.travelTo(this.clearStop());
    yield* this.huskSeeds(1);
    return this.taken > had;
  }

  protected override nextStop(): Vec {
    return this.foodSpot(10);
  }

  // ---- In a conifer's cones

  /** The bill at a cone, for a bird standing on its twig and for one hanging from it: either way the feet are on the twig. */
  protected leaning: ConeReach = { pitch: -0.7, neck: -0.85, head: -1.2, crouch: 0.8 };
  protected hung: ConeReach = { pitch: 0.1, neck: -0.2, head: -1 };
  /** Whether it gets from cone to cone with bill and feet (billClimb), not in hops. */
  protected climbsWithBill = false;
  /** Seconds it needs to get to a cone and eat a seed out of it. */
  protected coneSeconds = 5.5;
  /** Birds in each group that leaves a tree together, and the seconds between groups. */
  protected partySize = Infinity;
  protected partyGap = 0;

  /** Its number in the flock for the behavior under way (see Flock.station). */
  protected get flockNumber(): number {
    const { rank, side } = this.flock?.station(this) ?? { rank: 0, side: 0 };
    return 2 * rank - (side === 1 ? 1 : 0);
  }

  /** Where its body and its middle (between bill and feet) are, or will be at the cone it is going to; null on its way to neither. */
  protected room: { body: Vec; mid: Vec } | null = null;

  override perform(key: string) {
    super.perform(key);
    // Cut short at a cone, it no longer holds the place there.
    this.room = null;
  }

  protected roomAt(cone: Vec, feet: Vec, hang: boolean) {
    return { body: { x: feet.x, y: feet.y + (hang ? -1 : 1) * this.size * 0.31 }, mid: { x: (cone.x + feet.x) / 2, y: (cone.y + feet.y) / 2 } };
  }

  /** Whether its body there would be `gap` body lengths clear of every flockmate's, where they are and where they are going. */
  protected hasRoom(cone: Vec, feet: Vec, hang: boolean, gap: number): boolean {
    const mine = this.roomAt(cone, feet, hang);
    const far = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y) / this.size;
    return this.group.every((b) => {
      if (b === this || !b.room) return true;
      return far(mine.body, b.room.body) >= gap && far(mine.mid, b.room.mid) >= gap * 0.7;
    });
  }

  /** Whether a cone is one it goes to first. */
  protected prefersCone(_at: Vec): boolean {
    return true;
  }

  /** Seeds out of one cone for as long as there is to be `more` (after so many), upside down if it `hang`s; with `next`, a cone it can clamber to from here. False if none is free. */
  protected *atCone(hang: boolean, more: (seeds: number) => boolean, next = false): Script<boolean> {
    const reach = hang ? this.hung : this.leaning;
    const near = (u: Vec, by: number) => !next || Math.hypot(u.x - this.pos.x, u.y - this.pos.y) < this.size * by;
    // Far enough to climb for: a step or more with the bill, two on its own.
    const off = (feet: Vec) => !next || Math.hypot(feet.x - this.pos.x, feet.y - this.pos.y) > this.size * (this.flock ? 0.52 : 0.88);
    const cone = this.pieceInReach(reach, hang, undefined, [
      (u, feet) => near(u, 1.6) && off(feet) && this.prefersCone(u) && this.hasRoom(u, feet, hang, 0.65) && this.clearOf(feet, 0.3),
      (u, feet) => near(u, 2.4) && this.prefersCone(u) && this.hasRoom(u, feet, hang, 0.5) && this.clearOf(feet, 0.3),
      ...[0.65, 0.5, MIN_GAP + 0.1].map((gap) => (u: Vec, feet: Vec) => near(u, 2.4) && this.hasRoom(u, feet, hang, gap) && this.clearOf(feet, 0.3)),
    ]);
    if (!cone) return false;
    const trees = this.world.food.flatMap((f) => (f.kind === 'cones' ? f.units : []));
    // An exception to the food rule that what a bird took is back only when the behavior ends: a cone holds many seeds, so
    // it is never used up. The one it was at last stays open as it goes; one before that is full again.
    for (const u of trees) if (u.by === this && Math.hypot(u.x - this.pos.x, u.y - this.pos.y) > this.size) u.gone = false;
    this.room = this.roomAt(cone, this.claim ?? this.pos, hang);
    const climb = this.climbsWithBill ? { twigs: trees.map((u) => ({ x: u.x, y: u.y + CONE_TWIG.up })), half: CONE_TWIG.half } : undefined;
    yield* this.reachFor(cone, reach, { hang, climb, hold: Infinity, work: () => this.openCone(reach) });
    yield* this.eatSeed(reach);
    for (let n = 1; more(n); n++) {
      yield* this.openCone(reach);
      // The same cone again, for its next seed (the same exception).
      for (const u of trees) if (u.by === this && u.x === cone.x && u.y === cone.y) u.gone = false;
      this.take(Infinity, cone);
      yield* this.eatSeed(reach);
    }
    return true;
  }

  /** `cones` of them one after another, upside down at those that `hangs` says, and up on its feet again at the end. */
  protected *fromConeToCone(cones: number, hangs: (i: number) => boolean, more: (seeds: number) => boolean = () => false): Script {
    this.feedOn('cones');
    for (let i = 0; i < cones; i++) if (!(yield* this.orWait(() => this.atCone(hangs(i), more, i > 0)))) break;
    if (this.pose.rotation) yield* this.poseTo({ rotation: 0 }, 0.18);
    this.room = null;
  }

  /** The bill in between the scales for the seed. */
  protected *openCone(reach: ConeReach): Script {
    for (let i = 0; i < 2; i++) {
      yield* this.poseTo(reach, 0.12);
      yield* this.wait(0.06);
      yield* this.poseTo({ head: reach.head + 0.3 }, 0.1);
    }
    yield* this.poseTo(reach, 0.12);
  }

  /** The seed it has taken out of a cone, eaten: up on its feet, or upside down as it is. */
  protected *eatSeed(reach: ConeReach): Script {
    const hangs = this.pose.rotation !== 0;
    if (!hangs) yield* this.relax(0.12);
    yield* this.husk(hangs ? reach.head + 0.35 : undefined);
    yield* this.wait(0.2);
  }

  /** The flock spreads through the conifer, each bird from cone to cone in its own time, then leaves for perches in the next tree, a group (partySize) at a time. */
  protected *throughCones(): Script {
    const f = this.flock;
    if (!f) return yield* this.fromConeToCone(3, (i) => this.hanging > 0 && i % 2 === 0);
    const start = this.world.time;
    this.room = null;
    // The room takes in the whole crown.
    if (f.lead === this) f.moveTo(12, 27);
    const place = this.flockNumber;
    const leave = start + 18 + (this.partySize < Infinity ? Math.floor(place / this.partySize) * this.partyGap : 0);
    yield* this.wait(this.stagger);
    this.feedOn('cones');
    const hangs = this.hanging > 0;
    let hang = hangs && place % 2 === 0;
    let at = false;
    while (this.world.time < leave - this.coneSeconds) {
      const seeds = Math.random() < 0.5 ? 1 : 2;
      // With no time for another cone it goes on at this one until shortly before its group leaves.
      const more = (n: number) => this.world.time < leave - this.coneSeconds + 1 && (n < seeds || this.world.time > leave - this.coneSeconds);
      const fed: boolean = (yield* this.atCone(hang, more, at)) || (hangs && (yield* this.atCone(!hang, more, at)));
      if (this.chatter && Math.random() < this.chatter) yield* this.callOut(0.1);
      if (!fed) yield* this.lookAround(0.5);
      at ||= fed;
      hang = hangs && !hang;
    }
    yield* this.readyToGo(leave);
    yield* this.wait(leave - this.world.time);
    yield* this.poseTo({ ...this.restingPose(), rotation: 0 }, 0.2);
    yield* this.toNextTree(f);
    yield* this.relax();
  }

  /** Done with its last cone, until its group leaves: it looks about, and calls. */
  protected *readyToGo(leave: number): Script {
    while (this.world.time < leave - 0.6) {
      if (this.chatter && Math.random() < this.chatter) yield* this.callOut(0.1);
      yield* this.lookAround(Math.min(rand(0.5, 1.2), leave - this.world.time));
    }
  }

  /** Off to a seat in the next tree, the callers first, calling. */
  protected *toNextTree(f: Flock): Script {
    if (this.isCaller) yield* this.callOut(0.1);
    else yield* this.wait(rand(0.2, 0.35));
    this.room = null;
    const seat = f.seat(this, this.ecology.perches, 5, this.size * 0.6, true);
    if (seat) yield* this.flyOver(seat, { ease: true });
    else yield* this.toPerch();
  }
}

// ---- Haemorhous

export abstract class Haemorhous extends Fringillidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Haemorhous',
    common: 'American rosefinches',
    note: 'Males are washed in red, from the head down. House and Purple Finches look alike and are told apart by head pattern and habitat.',
  };
}

export class HouseFinch extends Haemorhous {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Haemorhous mexicanus',
    common: 'House Finch',
    note: 'Males have a red head and breast and brown-streaked flanks; females are plain streaked brown. Regular in weedy fields and on the wires and fence posts around Gardiner and the Miller Peninsula homes, in flocks. Flocks can reach several hundred birds.',
  };

  static override ecology: Partial<Ecology> = {
    // Flocks can reach several hundred birds (All About Birds); 30 is the most a flock draws (FLOCK_CAP).
    flockSize: 30,
    perches: ['post', 'branch', 'shrub'],
    call: 'cheep (a sparrow-like chirp)',
    song: 'a long, jumbled warble that ends in a nasal zhweeer',
    presence: [2, 2, 2, 2, 3, 3, 3, 3, 3, 2, 2, 2],
  };

  static override behaviors: BehaviorTable<HouseFinch> = {
    forage: {
      eats: ['seedHeads', 'lawnSeed'],
      label: 'Husk a seed',
      cue: 'Perches on a weed’s seed head, or picks seeds from the ground below. It cracks each seed in its bill and lets the husk fall.',
    },
    feedTogether: {
      eats: ['seedHeads', 'lawnSeed'],
      label: 'Feed together',
      cue: 'Outside the nesting season the flock feeds together in a weedy patch, some birds perched on the weeds and others on the ground below, husking seeds.',
      feeding: true,
      flock: true,
      weight: 2,
    },
    sing: {
      label: 'Sing',
      cue: 'Sings from a high perch, such as a tree, for long stretches at a time. Males sing all year, and females sing too in spring.',
    },
    call: {
      label: 'Call',
      cue: 'A chirp much like a young House Sparrow’s.',
      weight: 3,
    },
  };

  // No source times it for this bird.
  protected override huskSeconds = 0.7;
  protected override songPerches: PerchKind[] = ['treetop', 'branch'];
  protected override songs = 5;
  protected override fliesAsOne = true;

  /** A short way on along the ground. */
  protected override nextStop(): Vec {
    return this.foodSpot(this.size, this.size * 0.5);
  }

  /** Some seeds from a seed head, then more from the ground below; in a flock, whichever of the two is in its room. */
  override *forage(): Script {
    yield* this.atSeedHead();
    if (this.canReach('lawnSeed')) {
      this.feedOn('lawnSeed');
      // Under the weeds, or nearby in a flock that has them out of its room.
      const under = this.inBoxX(this.canReach('seedHeads') ? clamp(this.pos.x + rand(-6, 6), 20, 41) : this.pos.x);
      if (!this.onGround) yield* this.flyTo({ x: under, y: 0 }, { ease: true });
      this.claim = null;
      for (let i = 0; i < 2; i++) {
        yield* this.moveOnGround(this.clearStop().x);
        yield* this.huskSeeds(1);
      }
    }
    yield* this.relax();
  }

  /**
   * The birds nearest the weeds take the seed heads, spaced out over them, and the rest feed on the ground among
   * the stems, in a row three deep (see depth). Everyone's place is worked out as the flock starts.
   */
  override *feedTogether(): Script {
    const f = this.flock;
    const weeds = this.world.site('seedHeads');
    if (!f || !weeds?.units) return yield* this.forage();
    const mid = (weeds.x[0] + weeds.x[1]) / 2;
    if (f.birds[0] === this) f.moveTo(mid);
    // One size for everybody's sums: the females are drawn smaller.
    const size = Math.max(...f.birds.map((b) => b.size));
    const seats: Vec[] = [];
    for (const u of [...weeds.units].sort((a, b) => a.x - b.x)) if (!seats.length || u.x - seats[seats.length - 1].x > size * 0.65) seats.push(u);
    const near = [...f.birds].sort((a, b) => Math.hypot(a.pos.x - mid, a.pos.y - weeds.y) - Math.hypot(b.pos.x - mid, b.pos.y - weeds.y));
    const up = this.placeIn(near.slice(0, seats.length));
    const down = this.placeIn(near.slice(seats.length));
    // On the grass, short of the shrub.
    this.feedOn('lawnSeed');
    const [lo, end] = [weeds.x[0], weeds.x[1] - size * 0.3];
    const n = Math.max(1, near.length - seats.length - 1);
    const step = clamp((end - lo) / n, MIN_GAP * size, size * 0.7);
    const home = clamp(mid - (step * n) / 2, lo, Math.max(lo, end - step * n)) + down * step;
    this.claim = up >= 0 ? { ...seats[up] } : { x: home, y: 0 };
    if (down >= 0) this.depthTo = this.rowDepth(down, size);
    yield* this.wait(this.stagger * 2.2);
    if (f.station(this).rank < 2) this.say(this.ecology.call, 1.2);
    if (up >= 0) {
      this.feedOn('seedHeads');
      yield* this.flyTo(this.claim, { ease: true });
      yield* this.huskSeeds(5, 0.5);
      return yield* this.relax();
    }
    if (this.onGround && Math.abs(home - this.pos.x) < 10) yield* this.moveOnGround(home, 1, true);
    else yield* this.flyOver({ x: home, y: 0 }, { ease: true });
    // A hop along and back between seeds, everyone the same way, still clear of the next bird if that one
    // hasn't moved yet (a hop can end 0.3 short).
    const slack = clamp(step - 0.4 * size - 0.3, 0, size * 0.3);
    for (let i = 0; i < 4; i++) {
      yield* this.huskSeeds(1);
      yield* this.moveOnGround(home + (i % 2 ? 0 : slack), 1, true);
    }
    yield* this.relax();
  }

  static override look: Partial<Look> = {
    length: 0.15,
    tailLength: 0.55,
    body: '#8a7360',
    belly: '#e8dfd2',
    head: '#c8383a',
    throat: '#d4474a',
    breast: '#d85a4c',
    spots: '#8a5a48',
    wing: '#6d5a48',
    tail: '#5c4c3d',
    beak: '#a89a88',
    legs: '#6a5a4a',
  };
  static override variants: Variants = {
    // Plain gray-brown with blurry brown streaks below, and no red anywhere.
    female: { head: '#8a7864', throat: undefined, breast: undefined, belly: '#e2d8ca', spots: '#7a6250' },
  };
}

export class PurpleFinch extends Haemorhous {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Haemorhous purpureus',
    common: 'Purple Finch',
    note: 'Males are washed raspberry over head, back and breast, with a pale eyebrow and a short notched tail. Found in the conifer edge around Gardiner and the Miller Peninsula, scarce in winter and more regular from April to September. Outside the breeding season often in small flocks, rarely of more than a dozen birds.',
  };

  static override ecology: Partial<Ecology> = {
    // A dozen at most is the rule for the California form, ours (Grinnell & Storer).
    flockSize: 12,
    perches: ['treetop', 'branch'],
    call: 'pik (a dry, metallic note)',
    song: 'a rich, fast warble, longer and smoother than a robin’s',
    presence: [1, 1, 2, 2, 3, 3, 3, 2, 2, 2, 1, 1],
  };

  static override behaviors: BehaviorTable<PurpleFinch> = {
    forage: {
      eats: ['cones', 'berries', 'lawnSeed'],
      label: 'Husk a seed',
      cue: 'Feeds at the tips of branches on seeds, buds and berries, and sometimes in weeds or on the ground. It turns each seed in its thick bill, cracks it, and lets the husk fall.',
    },
    feedTogether: {
      eats: 'cones',
      label: 'Feed together',
      cue: 'Outside the nesting season small flocks feed together on seeds, buds and berries in the outer branches of trees and shrubs.',
    },
  };

  /** Out at the ends of the boughs: of the cones about as high up, the farthest to its side of the trunk. */
  protected override prefersCone(at: Vec): boolean {
    const cones = this.world.site('cones')!;
    const mid = (cones.x[0] + cones.x[1]) / 2;
    const out = (u: Vec) => (u.x - mid) * Math.sign(at.x - mid);
    return cones.units!.every((u) => Math.abs(u.y - at.y) > 1.2 || out(u) <= out(at) + 0.5);
  }

  /** Seeds out of the cones at the tips of the fir's boughs, then berries at the tips of the shrub's twigs, now and then a seed off the ground; in a flock, whichever is in its room, and the ground when all places up there are taken. */
  override *forage(): Script {
    const had = this.taken;
    if (this.canReach('cones')) yield* this.fromConeToCone(2, () => false, (n) => n < this.huskCount);
    if (this.canReach('berries')) for (let i = 0; i < 2; i++) if (!(yield* this.orWait(() => this.atBerry()))) break;
    if (this.taken === had || (!this.flock?.on && Math.random() < 0.3)) yield* this.offTheGround('lawnSeed');
    yield* this.relax();
  }

  override feedTogether(): Script {
    return this.throughCones();
  }

  static override look: Partial<Look> = {
    length: 0.15,
    build: 0.7,
    headSize: 1.1,
    tailLength: 0.4,
    body: '#9a6a62',
    belly: '#f0e8ea',
    head: '#b04070',
    throat: '#c05a7e',
    breast: '#c05a7e',
    eyeLine: '#d8c4c8',
    wing: '#6a4e44',
    tail: '#4f4440',
    beak: '#8e8478',
    legs: '#6a5a4a',
  };
  static override variants: Variants = {
    // Brown and heavily streaked, with a bold white eyebrow and a dark cheek. No raspberry.
    female: { body: '#7a6a58', belly: '#ece4d8', head: '#7a6a58', throat: '#ece4d8', breast: '#e4d8c8', spots: '#5a4a3a', eyeLine: '#f0e8dc', wing: '#5e5042', tail: '#4f4440' },
  };
}

// ---- Spinus

export abstract class Spinus extends Fringillidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Spinus',
    common: 'Siskins and goldfinches',
    note: 'Small, slender-billed finches that feed at the thin tips of twigs, seed heads and cones, sometimes upside down. They fly in deep bounds and often call as their wings carry them up.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 9, flapRate: 15 };
  static override ecology: Partial<Ecology> = { perches: ['branch', 'twig', 'flower'] };
  static override look: Partial<Look> = { build: 0.55, beakLength: 0.4 };

  protected override callEvery = 1;
  /** How many times a flock circles over the place it is going to before it comes down. */
  protected circles = 0;

  /** All up at once and over to the next trees as one flock, close or loose as the species keeps (Ecology.flockSpacing), circling there first if it does. */
  protected override *toNextTree(f: Flock): Script {
    // Nobody before the last is done: they go in the same moment.
    yield* this.regroup(() => this.lookAround(0.2));
    this.room = null;
    // Into the trees, up on the oak's inner limbs too: there is no twig for each of a big flock.
    const seat = f.seat(this, ['branch', 'twig', 'treetop', 'roost'], 5, this.size * 0.6, true);
    const from = f.center();
    const [lo, hi] = f.area!.x;
    const over = (lo + hi) / 2;
    const dir = over > from.x ? 1 : -1;
    // The flight ends half way along its last leg: over the trees either way.
    const turns = this.circles ? Array.from({ length: 1 + 2 * this.circles }, (_, i) => ({ x: over + (i % 2 ? -8 : 8) * dir, y: 34 })) : [{ x: 2 * over - from.x, y: 34 }];
    // Circling, each bird comes round at its own moment, so the flock is never edge-on as one.
    yield* this.wheelThrough(turns, { speed: 0.8, spread: this.looseness, ripple: this.circles ? 0.5 : 0, hold: true, round: this.circles ? { height: 4 } : undefined });
    yield* this.flyTo(seat ?? this.findPerch(undefined, 'near') ?? this.groundSpot(this.pos.x, 8), { ease: true });
  }

  override *flyTogether(): Script {
    const f = this.flock;
    if (!f || f.away) return yield* super.flyTogether();
    yield* this.toNextTree(f);
    yield* this.relax();
  }
}

export class PineSiskin extends Spinus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Spinus pinus',
    common: 'Pine Siskin',
    note: 'A small, heavily streaked brown finch with a sharp bill and yellow in the wing and tail. Flocks come and go with the cone crop: scarce some years, abundant in the Gardiner and Miller Peninsula alders and conifers in others, mostly outside summer. Flocks are tight and noisy, feeding together in one tree and moving on all at once. Winter flocks of over 2,000 have been seen on the outer coast, and migrating flocks can number several thousand.',
  };

  static override ecology: Partial<Ecology> = {
    // Close together in the air (Grinnell & Storer), no figure.
    flockSize: 30, flockSpacing: 1,
    call: 'tit-i-tit, and a rising, buzzy zzzreeee',
    song: 'a rambling jumble of twitters and wheezy buzzes',
    presence: [2, 2, 2, 2, 2, 2, 1, 1, 1, 2, 2, 2],
  };

  static override behaviors: BehaviorTable<PineSiskin> = {
    fly: {
      label: 'Fly to a new spot',
      cue: 'Flies in deep bounds, calling often. The flock keeps close together, each bird rising and falling on its own, and often circles before it lands.',
    },
    forage: {
      eats: ['cones', 'seedHeads', 'lawnSeed'],
      label: 'Hang and feed',
      cue: 'Climbs about cones, twig tips and seed heads, often hanging upside down to pull out the small seeds, and sometimes comes down to the ground for them. Chickadees and goldfinches hang this way too.',
    },
    feedTogether: {
      eats: 'cones',
      label: 'Feed together',
      cue: 'The flock spreads through one tree or weedy patch for the seeds, calling all the while, birds perched every way up, and hulls and bud scales patter down. Then all of them leave at once.',
    },
  };

  protected override hanging = 0.6;
  protected override chatter = 0.6;
  protected override circles = 1;

  /** From cone to cone in the fir, then on to a seed head, now and then a seed off the ground; in a flock, whichever is in its room, and the ground when all places up there are taken. */
  override *forage(): Script {
    const had = this.taken;
    if (this.canReach('cones')) yield* this.fromConeToCone(3, (i) => i % 2 === 0);
    if (this.canReach('seedHeads')) yield* this.orWait(() => this.atSeedHead(Math.random() < this.hanging));
    if (this.taken === had || (!this.flock?.on && Math.random() < 0.3)) yield* this.offTheGround('lawnSeed');
    yield* this.relax();
  }

  override feedTogether(): Script {
    return this.throughCones();
  }

  static override look: Partial<Look> = {
    length: 0.13,
    body: '#8a7a60',
    belly: '#e8e2d2',
    head: '#7a6a54',
    spots: '#4d4034',
    wing: '#5a4c3c',
    wingBar: '#e8d44a',
    // Yellow bases of the flight feathers, a stripe along both sides of the open wing.
    underwing: '#8f8270',
    flightFeathers: '#e5cf3a',
    wingEdge: '#5a4c3c',
    tail: '#4e4438',
    beak: '#5a4e42',
    legs: '#4a3f36',
  };
}

export class AmericanGoldfinch extends Spinus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Spinus tristis',
    common: 'American Goldfinch',
    note: 'Breeding males are bright yellow with a black cap and black wings; females and winter birds are dull olive-brown. Common at Gardiner and the Miller Peninsula from April to September on thistle and dandelion heads; a few stay through winter. Outside the nesting season they travel in loose flocks, from a handful of birds to about 40, often with siskins.',
  };

  static override ecology: Partial<Ecology> = {
    // "Small groups" (Animal Diversity Web), 6 to 8 in a winter half day and 40 in a May morning at one place (Grinnell & Storer): our number
    // in between. Looser in the air than siskins (the same), no figure.
    flockSize: 12, flockSpacing: 2,
    call: 'per-chick-o-ree',
    song: 'a long, bright string of twitters and whistles',
    presence: [1, 1, 1, 2, 3, 3, 3, 3, 3, 2, 1, 1],
  };

  static override behaviors: BehaviorTable<AmericanGoldfinch> = {
    fly: {
      label: 'Fly to a new spot',
      cue: 'Flies in deep bounds: a few quick wingbeats carry it up, then it folds its wings and drops. It often calls on each climb, a light per-chick-o-ree.',
    },
    forage: {
      eats: 'seedHeads',
      label: 'Pick seeds from a seed head',
      cue: 'Lands on a seed head or the stem just below it, bends down and picks out seeds from beside its feet, fluttering its wings to balance as the stem sways. Sometimes it hangs upside down to reach them.',
    },
    feedTogether: {
      eats: 'seedHeads',
      label: 'Feed together',
      cue: 'The flock feeds together on the seed heads of a weedy patch, often several birds on one plant, calling as they fly from one to the next.',
    },
  };

  protected override hanging = 0.25;
  protected override picksAtFeet = true;

  /** On a swaying stem it flutters its wings and spreads its tail to keep its balance as it bends down. */
  protected override *pluck(depth: number): Script {
    if (this.onGround || Math.random() < 0.3) return yield* this.peck(1, depth);
    const p = this.pose;
    p.wings = 'open';
    let t = 0;
    const seed = this.peck(1, depth);
    const wait = this.wait(0.2);
    function* balancing(): Script {
      yield* wait;
      yield* seed;
    }
    yield* this.alongside(balancing(), (dt) => {
      t += dt;
      p.flap = 0.2 + 0.45 * Math.sin(t * 9 * TAU);
      p.tailFan = 0.6 * Math.min(1, t / 0.1);
    });
    p.wings = 'folded';
    p.flap = 0;
    yield* this.poseTo({ tailFan: 0 }, 0.1);
  }

  /** In the middle of the weeds. */
  override *feedTogether(): Script {
    const weeds = this.world.site('seedHeads');
    if (weeds && this.flock?.lead === this) this.flock.moveTo((weeds.x[0] + weeds.x[1]) / 2);
    yield* super.feedTogether();
  }

  static override look: Partial<Look> = {
    length: 0.12,
    body: '#f3d321',
    belly: '#f7e95a',
    head: '#f3d321',
    cap: '#16161a',
    wing: '#1a1a1d',
    wingBar: '#fafafa',
    tail: '#1a1a1d',
    beak: '#f0a064',
    legs: '#b89a80',
  };
  static override variants: Variants = {
    // Dull olive-yellow above, yellow on the throat, with no black cap and duller wings.
    female: { body: '#a8a050', belly: '#d8d088', head: '#b0a850', throat: '#e0d050', cap: undefined, wing: '#3a3a36', tail: '#3a3a36', beak: '#c8a080' },
  };
}

// ---- Loxia

export abstract class Loxia extends Fringillidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Loxia',
    common: 'Crossbills',
    note: 'Finches whose bill tips cross. The crossed tips slip under a cone scale and lever it open.',
  };

  static override ecology: Partial<Ecology> = { perches: ['treetop', 'branch'] };
  // The tongue lifts the seeds out from between the scales. No length found: only just past the bill's tip.
  static override look: Partial<Look> = { beakShape: 'crossed', beakLength: 0.8, headSize: 1.1, tailLength: 0.4, tongueReach: 0.008 };

  static override behaviors: BehaviorTable<Loxia> = {
    fly: {
      label: 'Fly to a new spot',
      cue: 'Flight rises and dips in bounds: a burst of quick wingbeats climbs, then the bird drops before the next burst. It gives hard kip-kip calls as it flies.',
    },
    forage: {
      eats: 'cones',
      label: 'Pry open a cone',
      cue: 'Clambers about a conifer top with bill and feet like a small parrot, often hanging upside down. It pushes its crossed bill between two cone scales, spreads them with a sideways push of the lower jaw, and lifts out the seed with its tongue.',
    },
    feedTogether: {
      eats: 'cones',
      label: 'Feed together on cones',
      cue: 'A small flock spreads through one conifer, clambering and hanging among the cones to pry out the seeds, then moves on to the next tree in groups, calling kip-kip as they fly.',
    },
    sing: {
      label: 'Sing',
      cue: 'Males sing from favorite perches near the nest. Crossbills nest from late summer into early autumn and again from late winter into early spring, so the song is not only a spring sound.',
    },
    call: {
      label: 'Call',
      cue: 'A hard kip-kip, the same note it gives in flight.',
      weight: 3,
    },
  };

  // Groups in all sources, no figures (research/birds/fringillidae.md: FRN). Half a second longer between them, and a flock on its way
  // between two trees farther apart than one frame was out of the camera's sight too long.
  protected override partySize = 5;
  protected override partyGap = 1;
  protected override hanging = 0.5;
  protected override climbsWithBill = true;
  protected override coneSeconds = 7;
  protected override fliesAsOne = true;
  protected override callEvery = 1;

  /** Two in each group, and the flock's first bird. */
  protected override get isCaller(): boolean {
    return this.flockNumber % this.partySize < 2 || this.flock?.lead === this;
  }

  protected override leaning: ConeReach = { pitch: -0.8, neck: -0.7, head: -1.25 };
  protected override hung: ConeReach = { pitch: 0.3, neck: 0.4, head: -0.9 };

  /** In the top of the tree on its own; a flock takes all of it. */
  protected override prefersCone(at: Vec): boolean {
    return !!this.flock || at.y > 27;
  }

  override forage(): Script {
    return this.pryCones();
  }

  *pryCones(): Script {
    // From cone to cone high in a conifer, hanging at every other one, with several seeds out of each (BENK).
    yield* this.fromConeToCone(3, (i) => i % 2 === 0, (n) => n < 2);
    yield* this.toPerch();
    yield* this.relax();
  }

  /** Up to a free twig about a step away, upright, to set off from. Stays where it is if there is none. */
  protected override *readyToGo(leave: number): Script {
    yield* this.wait(leave - 2.5 - this.world.time);
    if (this.world.time >= leave - 1.2) return;
    const twigs = this.world.food.flatMap((f) => (f.kind === 'cones' ? f.units.map((u) => ({ x: u.x, y: u.y + CONE_TWIG.up })) : []));
    // Where its bill will be as it sits there.
    const bill = (t: Vec) => this.billWith({ ...this.restingPose(), rotation: 0, facing: t.x > this.pos.x ? 1 : -1 }, t);
    const near = twigs.filter((t) => {
      const d = Math.hypot(t.x - this.pos.x, t.y - this.pos.y) / this.size;
      return d > 0.45 && d < 0.7;
    });
    const free = [0.65, 0.5, MIN_GAP + 0.1].map((gap) => near.filter((t) => this.hasRoom(bill(t), t, false, gap))).find((ts) => ts.length);
    if (!free) return;
    const to = free.reduce((a, b) => (b.y > a.y ? b : a));
    this.room = this.roomAt(bill(to), to, false);
    yield* this.billClimb(to, twigs, CONE_TWIG.half);
    yield* this.poseTo({ ...this.restingPose(), rotation: 0 }, 0.2);
  }

  /**
   * The crossed bill at work, step by step as Benkman (1987) saw it: slid in between two scales with a biting motion, the
   * lower jaw pushed sideways to part them, driven deeper and pushed again, then the tongue in for the loose seed.
   */
  protected override *openCone(reach: ConeReach): Script {
    const at = (deep: number) => ({ ...reach, neckExt: 0.7 + 0.3 * deep });
    yield* this.poseTo({ ...at(0), beakOpen: 0.25 }, 0.15);
    for (const deep of [0.6, 1]) {
      yield* this.poseTo({ ...at(deep), beakOpen: 0 }, 0.12);
      yield* this.poseTo({ jaw: 1 }, 0.22);
      yield* this.wait(0.2);
      if (deep < 1) yield* this.poseTo({ jaw: 0.2 }, 0.1);
    }
    yield* this.poseTo({ tongue: 1, beakOpen: 0.2 }, 0.15);
    yield* this.wait(0.35);
    yield* this.poseTo({ tongue: 0, jaw: 0, beakOpen: 0.15 }, 0.15);
  }

  /** The seed husked in the bill by small quick movements (about 1.6 to 2.6 s a seed: BENK), then swallowed. */
  protected override *eatSeed(reach: ConeReach): Script {
    const head = reach.head + 0.35;
    yield* this.poseTo({ head, neckExt: 0.7 }, 0.12);
    for (let i = 0; i < 10; i++) yield* this.poseTo({ beakOpen: i % 2 ? 0.1 : 0.45, head: head + (i % 2 ? 0.05 : 0), carryTurn: i * 0.4 }, 0.15);
    this.hold(null);
    yield* this.poseTo({ beakOpen: 0 }, 0.08);
  }

  override feedTogether(): Script {
    return this.throughCones();
  }
}

export class RedCrossbill extends Loxia {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Loxia curvirostra',
    common: 'Red Crossbill',
    note: 'Males are brick red with dark wings and a crossed bill; females are olive-yellow. Scarce and irregular around Gardiner and the Miller Peninsula, in small flocks that follow cone crops, most often in June and July.',
  };

  static override ecology: Partial<Ecology> = {
    // Small flocks year round (BirdWeb): nine in one ponderosa (Finch Research Network), about twenty (Flathead Audubon).
    flockSize: 20,
    call: 'kip-kip (hard and dry, usually heard overhead)',
    song: 'a jumble of warbles and chips',
    presence: [1, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.16,
    build: 0.7,
    body: '#b9372c',
    belly: '#c24a38',
    head: '#b9372c',
    wing: '#3a2f2a',
    tail: '#3a2f2a',
    beak: '#2a2420',
    legs: '#4a4038',
  };
  static override variants: Variants = {
    // Olive-gray with a yellowish rump and breast, and the same dark wings and crossed bill.
    female: { body: '#7e8452', belly: '#a8a868', head: '#7a7e56' },
  };
}

// ---- Hesperiphona

export abstract class Hesperiphona extends Fringillidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Hesperiphona',
    common: 'Evening grosbeaks',
    note: 'Two species of heavy, thick-billed finches, the Evening Grosbeak of northern and western forests and the Hooded Grosbeak of Mexico.',
  };

  static override ecology: Partial<Ecology> = { perches: ['treetop', 'branch'] };
  static override look: Partial<Look> = { beakShape: 'stout', beakLength: 0.5, headSize: 1.2, tailLength: 0.4, tailShape: 'square' };

  static override behaviors: BehaviorTable<Hesperiphona> = {
    forage: {
      eats: ['berries', 'fallenSeed'],
      label: 'Crack a seed',
      cue: 'Takes a large seed or a berry with a stone in its huge bill, works off the skin and flesh, cracks the stone, and swallows the kernel while the shell falls. It feeds in the tops of trees and shrubs and on the ground below.',
    },
    feedTogether: {
      eats: ['berries', 'fallenSeed'],
      label: 'Feed together',
      cue: 'A noisy flock feeds on seeds and berries up in trees and shrubs and on the ground below, calling all the while and flying back and forth between the two.',
    },
  };

  protected override huskSeconds = 1;

  /** The skin and flesh of a berry worked off, then the stone in it, or a big seed, clamped hard till it cracks; the shell falls and the kernel goes down. */
  protected override *husk(head = -0.2): Script {
    if (this.pose.carry === 'berry') {
      for (let i = 0; i < 3; i++) {
        yield* this.rollInBill(0.4, head);
        const at = this.gape;
        this.world.emit('berry', at.x, at.y, { vx: rand(-0.6, 0.6), vy: 0, gravity: 20, life: 0.5, r: this.size * 0.02 });
      }
      this.hold('seed');
    }
    this.pose.carrySize = 1.4;
    yield* this.rollInBill(this.huskSeconds, head);
    yield* this.crack(head, 0.45, 0.045);
    this.pose.carrySize = 0.7;
    yield* this.tossDown();
  }

  /** A berry up in the shrub (`roomy`: see atBerry) or a seed on the ground, and the other if there is no place at the one it wants. */
  private *berryOrSeed(up: boolean, roomy = true): Script<boolean> {
    if (up) return (yield* this.atBerry(roomy)) || (yield* this.offTheGround('fallenSeed'));
    return (yield* this.offTheGround('fallenSeed')) || (yield* this.atBerry(roomy));
  }

  /** Berries up in the shrub, then seeds on the ground below it. */
  override *forage(): Script {
    const had = this.taken;
    for (let i = 0; i < 2; i++) yield* this.atBerry(true);
    for (let i = 0; i < 2; i++) yield* this.offTheGround('fallenSeed');
    if (this.taken === had) yield* this.orWait(() => this.berryOrSeed(false, false), 8);
    yield* this.relax();
  }

  /** Each bird in its own time from the shrub to the ground below, up into the oak beside it, and back. */
  override *feedTogether(): Script {
    const f = this.flock;
    if (!f) return yield* this.forage();
    // Over the shrub and the near limbs of the oak.
    if (f.lead === this) f.moveTo(57);
    const place = this.placeIn();
    const end = this.world.time + 36;
    yield* this.wait(this.stagger * 1.5 + 0.05);
    // Up and down in turn: whoever was last on the ground tries the shrub, and stays below if it is full.
    let wasUp = false;
    for (let i = place; this.world.time < end; i++) {
      if (i % 3 === 2) {
        yield* this.toPerch(['branch', 'twig'], 'any');
        yield* this.callBursts(2);
      } else if (!(yield* this.berryOrSeed(!wasUp))) yield* this.lookAround(0.5);
      else wasUp = !this.onGround;
    }
    yield* this.relax();
  }
}

export class EveningGrosbeak extends Hesperiphona {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Hesperiphona vespertina',
    common: 'Evening Grosbeak',
    note: 'A chunky finch: the male has a dark head with a yellow brow, a yellow body, black wings with a large white patch, and a pale bill, greenish in spring and summer. Irregular at Gardiner and the Miller Peninsula; most records are of small flocks in maples and conifers in winter and spring, cracking seeds. Flocks are noisy, calling constantly as they feed and fly.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 20,
    call: 'peer! (a loud, ringing note, like a House Sparrow’s but louder)',
    song: 'a halting series of the same ringing notes',
    presence: [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1],
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 12, flapRate: 9 };

  static override look: Partial<Look> = {
    length: 0.2,
    build: 0.8,
    body: '#b89a32',
    belly: '#d6b82e',
    head: '#5a4426',
    eyeLine: '#e8c12a',
    throat: '#5a4426',
    wing: '#161616',
    // The white inner flight feathers: the patch shows on the open wing, two bars of it on the folded one.
    wingTip: '#161616',
    flightFeathers: '#f5f5f2',
    wingBar: '#f5f5f2',
    tail: '#161616',
    beak: '#c8d88a',
    legs: '#b89a80',
  };
  static override variants: Variants = {
    // Gray with a yellowish wash on the nape and flanks, a dark whisker, and black-and-white wings.
    female: { body: '#9a9a90', belly: '#c8c4b0', head: '#8a8a84', eyeLine: undefined, throat: '#e8e4d8', wing: '#1e1e1e', wingTip: '#1e1e1e', flightFeathers: '#c4c4bc', tail: '#1e1e1e' },
  };
}

// ================================================================ Icteridae

export abstract class Icteridae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Icteridae',
    common: 'Blackbirds and allies',
    note: 'New World songbirds with a sharp, conical bill and strong jaw muscles that open the bill to pry. Open-country birds that walk rather than hop, and males that display with spread wings and fluffed feathers.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, flapRate: 8, flapDuty: 0.85, cyclePeriod: 0.6 };
  static override ecology: Partial<Ecology> = { flockSize: 20, perches: ['post', 'branch', 'shrub'], gait: 'walk', groundSpeed: 6, posture: 0.3 };
  // Blackbird males are clearly larger than females.
  static override look: Partial<Look> = { femaleSize: 0.88, build: 0.6, beakLength: 0.7, beakShape: 'cone' };

  override readonly landsOnGround: boolean = true;

  static override behaviors: BehaviorTable<Icteridae> = {
    forage: {
      eats: { yard: 'worms', beach: 'wrack' },
      label: 'Walk and peck',
      cue: 'Strides across the grass picking up insects, worms and seeds, or along the beach wrack snapping up kelp flies, walking without hopping. A sparrow of similar size hops.',
    },
    rollFeed: {
      // Seeds on the lawn in the yard: winter flocks, on seeds then, feed on open ground [AAB].
      eats: { yard: 'lawnSeed', beach: 'wrack' },
      label: 'Roll across the field',
      cue: 'A feeding flock walks across the grass picking up insects, worms and seeds (or along the beach wrack), and birds at the back keep flying over the rest to land in front, so the flock rolls along the ground.',
      feeding: true,
      flock: true,
      weight: 2,
    },
    chorus: {
      label: 'Gather and call before roosting',
      cue: 'Late in the day the flock stops in a tree or two near the roost, calling noisily for a while, then flies low into dense cover and settles for the night, where the din goes on.',
      flock: true,
    },
  };

  protected override rowsDeep = 3;
  /** How far it holds its tail up from rest (Look.tailCock) while it walks and feeds, radians. */
  protected feedingTail = 0;
  /** The dense cover the flock flies into from the trees where it gathered, or null if it roosts in those trees. */
  protected roostsIn: PerchKind[] | null = ['shrub'];
  /** Whether it sings as well as calls before roosting. */
  protected singsAtRoost = false;

  override forage(): Script {
    return this.walkForage();
  }

  /** Walks from stop to stop, on to the next of the foods it eats at each, if there is more than one. */
  *walkForage(): Script {
    yield* this.toGround(10);
    for (let i = 0; i < 4; i++) {
      if (i) this.nextFood();
      if (this.feedingTail) yield* this.poseTo({ tailAngle: this.look.tailCock + this.feedingTail }, 0.2);
      yield* this.moveOnGround(this.clearStop().x);
      yield* this.bite();
    }
    yield* this.relax();
  }

  protected override nextStop(): Vec {
    return this.foodSpot(6);
  }

  /** What it does at a stop. */
  protected bite(eat = true): Script {
    return this.peck(Math.ceil(rand(1, 2)), 0.8, eat);
  }

  *rollFeed(): Script {
    if (!this.flock) return yield* this.walkForage();
    const had = this.taken;
    const [from, to] = this.world.site(this.meal!.kind)!.x;
    let pecked = false;
    yield* this.rollInRows(
      function* (this: Icteridae): Script {
        // Down again after a leap.
        if (this.feedingTail) yield* this.poseTo({ tailAngle: this.look.tailCock + this.feedingTail }, 0.1);
        const bill = this.pos.x + this.pose.facing * this.groundReach;
        if (bill < from || bill > to) return yield* this.lookAround(0.2);
        // One find each, so there is one for everyone; its other pecks find nothing. On a little to a seed that is left.
        const left = this.taken === had && pecked ? this.seedLeft(true) : undefined;
        const on = left ? (left.x - this.pos.x) * this.pose.facing : 0;
        if (left && on > 0 && on < this.size * 0.5) yield* this.moveOnGround(left.x);
        yield* this.bite(this.taken === had);
        pecked = true;
      }.bind(this),
      { every: 0.9, pace: 0.3, stepSeconds: 0.5, level: [0.08, 0.9] },
    );
    // One whose neighbors had all the seed near it walks to the nearest that is left, or back onto the wrack.
    const left = this.taken === had ? this.seedLeft(true) ?? this.clearStop() : undefined;
    if (!left) return;
    this.claim = left;
    yield* this.moveOnGround(left.x);
    yield* this.bite();
    yield* this.relax();
  }

  /** Up into a tree or two, calling in bursts, then low into dense cover to roost, or there where they are (research/birds/icteridae.md: MU, BENT, GS-BB). */
  *chorus(): Script {
    // Calling hard, with little pause: "the unspeakable din" of a blackbird roost [Allen in BENT].
    return yield* this.chorusIn(['treetop', 'branch', 'twig', 'snag', 'roost'], { roost: this.roostsIn ?? undefined, bursts: this.roostsIn ? 10 : 16, pause: [0.1, 0.4], songs: this.singsAtRoost });
  }
}

// ---- Agelaius

export abstract class Agelaius extends Icteridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Agelaius',
    common: 'Marsh blackbirds',
    note: 'Males with colored shoulder patches that they show off from a high perch to hold a territory in a marsh or wet field.',
  };

  // A female Red-winged Blackbird is about a fifth shorter than the male.
  static override look: Partial<Look> = { femaleSize: 0.8 };

  static override behaviors: BehaviorTable<Agelaius> = {
    epauletDisplay: {
      label: 'Song-spread',
      cue: 'Fluffed up on a post on his territory, the male hunches his shoulders forward and points his bill down, lowers and spreads his tail and half-opens his drooped wings, lifting the red epaulets as he sings. Between songs on his territory some red and yellow still shows; feeding in a flock, he hides all but a thin yellow line.',
    },
    // The yard has no cattails: its dense cover is the shrub by the fence.
    chorus: {
      label: 'Gather and call before roosting',
      cue: 'Late in the day the flock stops in a tree or two near the roost, singing and calling noisily for a while, then flies low into a dense shrub and settles for the night, where the din goes on.',
    },
  };

  protected override singsAtRoost = true;

  /**
   * Song-spread (research/birds/icteridae.md: AAB-RW, AU, BENT, EDW): on a post of his territory, red and yellow showing
   * between songs; for each song he fluffs up, hunches forward with the bill pointed down, lowers and fans the tail,
   * and half-opens his drooped, quivering wings with the epaulets raised. A song lasts about a second [BENT Saunders].
   */
  *epauletDisplay(): Script {
    // Onto a post, settling from the flight into the perched angle.
    const post = this.findPerch(['post'], 'near');
    if (post) yield* this.flyOver(post, { ease: true });
    const between = { ...this.restingPose(), epaulet: 0.5, puff: 0.2 };
    yield* this.poseTo(between, 0.3);
    for (let i = 0; i < 3; i++) {
      yield* this.wait(rand(0.8, 1.4));
      this.pose.wings = 'open';
      yield* this.poseTo({ puff: 1, pitch: -0.15, neck: 0.3, neckExt: 0.5, head: -1.3, tailAngle: -0.9, tailFan: 1, flap: -0.45, epaulet: 1 }, 0.25);
      this.say(`♪ ${this.ecology.song ?? this.ecology.call}`, 1.4);
      for (let k = 0; k < 12; k++) yield* this.poseTo({ flap: k % 2 ? -0.37 : -0.53, beakOpen: k < 9 ? (k % 3 ? 0.5 : 1) : 0.2 }, 0.1);
      this.pose.wings = 'folded';
      // Back to the between-song look, and after the last song he stays so on his post: some red still shows.
      yield* this.poseTo(between, i < 2 ? 0.3 : 0.6);
    }
  }
}

export class RedWingedBlackbird extends Agelaius {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Agelaius phoeniceus',
    common: 'Red-winged Blackbird',
    note: 'The male is black with a red and yellow shoulder patch; the female is heavily streaked brown, like a large sparrow. Nests in the wet grass and cattails around Discovery Bay and visits yards in flocks; most visible from March to August. In fall and winter they gather in large flocks, often with other blackbirds and starlings, that feed across fields and gather noisily in the treetops before roosting. In fall and winter they roost with other blackbirds and starlings in flocks of thousands or millions.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 30,
    call: 'chack (a hard, dry note)',
    song: 'conk-la-reeee',
    presence: [1, 1, 2, 3, 3, 3, 3, 3, 2, 2, 1, 1],
  };

  // The red epaulet with its pale yellow lower edge [AU, BW, BENT Townsend]; how much shows is Pose.epaulet.
  static override look: Partial<Look> = {
    length: 0.22,
    tailLength: 0.6,
    tailShape: 'fan',
    body: '#141416',
    belly: '#141416',
    head: '#141416',
    wing: '#141416',
    epaulet: '#e03a1e',
    epauletEdge: '#f0dc8c',
    tail: '#141416',
    beak: '#222222',
    legs: '#222222',
  };
  static override variants: Variants = {
    // Brown and heavily streaked like a large sparrow, with a pale eyebrow and a buff-tinged throat. No red shoulder.
    female: { body: '#5a4632', belly: '#ddd0bc', head: '#5a4632', throat: '#e6d2b4', eyeLine: '#d8c8ae', spots: '#3e2e20', wing: '#4a3a2a', epaulet: undefined, epauletEdge: undefined, tail: '#3e3024', beak: '#3a3430', legs: '#3a3430' },
  };
}

// ---- Euphagus

export abstract class Euphagus extends Icteridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Euphagus',
    common: 'Grackle-like blackbirds',
    note: 'Glossy black, long-tailed blackbirds of open ground that walk in flocks.',
  };

  // The only icterid here with the pigeon-style head jerk.
  static override ecology: Partial<Ecology> = { headBob: true };
  static override look: Partial<Look> = { tailLength: 0.65 };

  static override behaviors: BehaviorTable<Euphagus> = {
    forage: {
      eats: { yard: ['worms', 'lawnSeed'], beach: 'wrack' },
      label: 'Walk and peck',
      cue: 'Walks across the grass or along the beach wrack with its tail low, its head jerking forward at every step, and stops every few steps to pull out an insect, a worm or a seed.',
    },
    chorus: {
      label: 'Gather in the trees to roost',
      cue: 'At nightfall the flock flies in and gathers in the trees by the roost, perched together through the branches and calling, then settles there for the night.',
      flock: true,
    },
    sing: {
      label: 'Sing',
      cue: 'The song is a single short, wheezy note, given from a perch again and again. There is no phrase to learn.',
    },
  };

  protected override roostsIn = null;
  protected override songNotes = 1;
  protected override songs = 3;

  /** A few steps on each time: the walk is what tells it, by its head. */
  protected override nextStop(): Vec {
    return this.foodSpot(6, 2);
  }
}

export class BrewersBlackbird extends Euphagus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Euphagus cyanocephalus',
    common: 'Brewer’s Blackbird',
    note: 'The male is glossy black with a purple head and a pale yellow eye; the female is gray-brown with a dark eye. Uncommon at Gardiner and the Miller Peninsula, in parking lots and farm fields, more often in flocks from spring to fall. Flocks, often with other blackbirds, walk across lawns and lots together and gather in trees at nightfall to roost. Winter flocks elsewhere run to hundreds of birds.',
  };

  static override ecology: Partial<Ecology> = { scenes: { beach: 2 },
    call: 'tchk (a hard click)',
    song: 'a creaky, wheezy ksh-eeek',
    presence: [1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.23,
    body: '#1c1c24',
    belly: '#1c1c24',
    head: '#2a2036',
    wing: '#1e2a26',
    tail: '#1a2a26',
    beak: '#111111',
    legs: '#111111',
    eye: '#f0e9a6',
  };
  static override variants: Variants = {
    // Plain gray-brown, a little darker on the wings and tail, with a dark eye.
    female: { body: '#5e554c', belly: '#6a6158', head: '#625950', wing: '#4e463e', tail: '#4a423a', eye: '#2a2420' },
  };
}

// ---- Molothrus

/** What two cowbirds in a display share: the flock they are in, whose turn it is to bow, and whether he is done. */
interface Bowing {
  flock: Molothrus['flock'];
  turn: string;
  over: boolean;
}

export abstract class Molothrus extends Icteridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Molothrus',
    common: 'Cowbirds',
    note: 'Brood parasites: females lay in other birds’ nests, so the young are raised by hosts such as sparrows and warblers.',
  };

  // Straight, with constant wingbeats (research/birds/icteridae.md: AAB-LH).
  static override flight: Partial<FlightProfile> = { flapDuty: 1 };
  static override look: Partial<Look> = { beakLength: 0.45, tailLength: 0.5, build: 0.7 };

  static override behaviors: BehaviorTable<Molothrus> = {
    bowDisplay: {
      label: 'Bow-spread display',
      cue: 'The male turns to face another cowbird, puffs up his head and chest, spreads his tail and pumps his spread wings as he sings, then bows deep as he folds them. He bows lowest to other males, at times until his bill touches the ground, and more gently to a female.',
      at: 'grass',
    },
    forage: {
      eats: ['lawnSeed', 'fieldBugs'],
      label: 'Walk and peck',
      cue: 'Walks over open grass picking up seeds and insects, often with its tail cocked up. Where there are cattle or horses it keeps close to them and takes the insects they stir up.',
    },
    rollFeed: {
      eats: 'lawnSeed',
      label: 'Roll across the field',
      cue: 'A feeding flock, usually mixed with blackbirds and starlings, walks across the grass picking up seeds and insects, tails often cocked. Birds at the back keep flying over the rest to land in front, so the flock rolls along the ground.',
    },
    fly: {
      label: 'Fly to a new spot',
      cue: 'Flies straight, its wings beating steadily all the way, without a glide or a dip.',
      weight: 2,
    },
  };

  protected override feedingTail = 0.8;

  /**
   * On the ground, between a male and another that stands by or flies in (research/birds/icteridae.md: OR12, LASK, AAB-LH): three
   * displays. Only males display: before a female it is a male that comes to her. With no one free, or no room, he sings alone,
   * without the display, and she looks about.
   */
  *bowDisplay(): Script {
    const his = this.variant !== 'female';
    const gap = 1.4 * this.size;
    const range = this.placeRange('grass');
    const free = (x: number) => x > range[0] && x < range[1] && this.clearOf({ x, y: 0 }, 0.4, this.depthTo);
    // A place for this one and one beside it for the other, both clear of the flock.
    let [x, side] = [this.pos.x, this.inward];
    for (let k = 0; k < 40 && !(free(x) && free(x + side * gap)); k++) {
      x = rand(...range);
      side = Math.random() < 0.5 ? 1 : -1;
    }
    const who = (b: Bird) => his || b.variant !== 'female';
    if (this.flock && !(this.standingBy.some(who) && free(x) && free(x + side * gap))) return yield* his ? this.phrases(2, 1.5, 1) : this.lookAround(1);
    const show = { flock: this.flock, turn: 'his', over: false };
    const [other] = this.joinedBy(1, function* (this: Molothrus, b: Molothrus): Script {
      b.depthTo = this.depthTo;
      yield* his ? b.bowBack(this, x + side * gap, show) : b.bowTo(this, x + side * gap, show);
      b.depthTo = b.ownRow;
      yield* b.relax();
    }.bind(this), { edge: () => side, variants: [his && Math.random() >= 0.7 ? 'female' : 'adult'], who });
    yield* his ? this.bowTo(other, x, show) : this.bowBack(other, x, show);
    if (!show.flock) yield* this.partyLeaves();
    yield* this.relax();
  }

  /** To its place in a display, on foot if it is near. */
  private *takePlace(x: number): Script {
    this.claim = { x, y: 0 };
    if (this.onGround && Math.abs(x - this.pos.x) < 12) yield* this.moveOnGround(x, 1, true);
    else yield* this.flyTo(this.claim, { ease: true });
    yield* this.stepToDepth();
  }

  /** His part of the display, from `x`, until the flock the two are in is turned off. */
  private *bowTo(other: Molothrus, x: number, show: Bowing): Script {
    const on = () => this.flock === show.flock;
    yield* this.takePlace(x);
    const here = () => other.onGround && other.claim !== null && Math.abs(other.pos.x - other.claim.x) < 0.5;
    for (let t = 0; t < 8 && on() && !here(); t += 0.1) yield* this.wait(0.1);
    for (let i = 0; i < 3 && on(); i++) {
      this.pose.facing = other.pos.x > this.pos.x ? 1 : -1;
      yield* this.bowSpread(other.variant !== 'female');
      show.turn = 'other';
      for (let t = 0; t < 5 && on() && show.turn !== 'his'; t += 0.1) yield* this.wait(0.1);
    }
    show.over = true;
    yield* this.relax();
  }

  /** The part of the one he displays to, at `x`: a male bows back after each, a female looks on. */
  private *bowBack(him: Molothrus, x: number, show: Bowing): Script {
    const until = this.world.time + 25;
    yield* this.takePlace(x);
    while (!show.over && this.flock === show.flock && him.current === this.current && this.world.time < until) {
      this.pose.facing = him.pos.x > this.pos.x ? 1 : -1;
      if (show.turn === 'other') {
        if (this.variant !== 'female') yield* this.bowSpread(true);
        show.turn = 'his';
      }
      yield* this.wait(0.1);
    }
  }

  /**
   * One display, about 3.4 s [OR12]: head and chest feathers up, the bill lifted, tail and wings spread, the wings pumped as he
   * sings; then the bow as he draws the wings in: `deep`, until the bill is on the ground, or half as far.
   */
  protected *bowSpread(deep: boolean): Script {
    const rest = this.restingPose();
    yield* this.poseTo({ puff: 1, pitch: rest.pitch + 0.2, neck: 1.2, head: 0.5 }, 0.4);
    this.say(`♪ ${this.ecology.song}`, 1.8);
    this.pose.wings = 'open';
    yield* this.poseTo({ flap: 0.5, tailFan: 1, tailAngle: 0.7, beakOpen: 0.8 }, 0.25);
    const wide = deep ? 0.85 : 0.6;
    for (let i = 0; i < 3; i++) {
      yield* this.poseTo({ flap: 0.1, beakOpen: 0.4 }, 0.18);
      yield* this.poseTo({ flap: wide, beakOpen: 1 }, 0.18);
    }
    const bow = deep ? { pitch: rest.pitch - 1.1, neck: -1.4, head: -1.5, crouch: 0.45 } : { pitch: rest.pitch - 0.5, neck: 0.1, head: -0.8 };
    yield* this.reachDown({ ...bow, flap: 0 }, 0.45, 0);
    this.pose.wings = 'folded';
    yield* this.poseTo({ beakOpen: 0 }, 0.1);
    yield* this.wait(0.4);
    yield* this.relax(0.4);
  }
}

export class BrownHeadedCowbird extends Molothrus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Molothrus ater',
    common: 'Brown-headed Cowbird',
    note: 'Short, thick bill; the male has a brown head on a glossy black body, the female is plain gray-brown. Uncommon around Gardiner and the Miller Peninsula, in yards and horse pastures from April to August. After the breeding season they feed on the ground in flocks of about 50 to 200, usually mixed with blackbirds and starlings and often around livestock. Winter roosts shared with blackbirds can number more than 100,000 birds.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 50,
    call: 'a dry chatter or rattle',
    song: 'glug-glug-gleee (a liquid gurgle, then a thin whistle)',
    presence: [0, 0, 1, 2, 2, 2, 2, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.19,
    body: '#17171a',
    belly: '#17171a',
    head: '#5a3d2a',
    wing: '#17171a',
    tail: '#17171a',
    beak: '#222222',
    legs: '#222222',
  };
  static override variants: Variants = {
    // Plain gray-brown all over, paler on the throat.
    female: { body: '#7a6e62', belly: '#8e8276', head: '#7e7266', throat: '#a89c8e', wing: '#6a5e52', tail: '#625648' },
  };
}

// ================================================================= Passeridae

export abstract class Passeridae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Passeridae',
    common: 'Old World sparrows',
    note: 'Not related to the New World sparrows, only similar in looks. Stocky, thick-billed, social birds that live around people.',
  };

  // Straight, with constant flapping and no gliding; usually low (research/birds/passeridae.md: ADW, NZ).
  static override flight: Partial<FlightProfile> = { flapDuty: 1 };
  static override ecology: Partial<Ecology> = { flockSize: 12, perches: ['post', 'branch', 'shrub'], hop: [0.8, 0.22] };
  static override look: Partial<Look> = { build: 0.75, beakLength: 0.4 };

  static override behaviors: BehaviorTable<Passeridae> = {
    fly: {
      label: 'Fly to a new spot',
      cue: 'Flies low and straight, beating its wings all the way without a glide. A finch rises and dips.',
      weight: 2,
    },
    flyTogether: {
      label: 'Fly off together',
      cue: 'The flock flies off together on a straight line, wings beating all the way, and lands again as a group.',
      flock: true,
      weight: 2,
    },
    forage: {
      eats: 'fallenSeed',
      label: 'Hop and peck seeds',
      cue: 'Hops about on the ground in a group, picking up fallen grass and weed seed and squabbling over it. A bird threatens another with its body level, head pushed forward, wings half open and tail up, then lifts the wings, fans the tail and opens its bill. Never far from buildings.',
    },
    dustBath: {
      at: 'soil',
      label: 'Dust-bathe',
      cue: 'Scrapes a hollow in dry, bare soil with its feet, settles in belly first, and flicks dust over its back with its wings. Then it shakes hard and the dust flies. Several bathe together, and the shallow hollows remain.',
    },
    feedTogether: {
      eats: 'lawnSeed',
      label: 'Feed as a flock',
      cue: 'The flock hops and pecks together for fallen seed, and crowded birds squabble over it. Startled, the flock bursts up and dives into the nearest bushes.',
      feeding: true,
      flock: true,
      weight: 2,
    },
    chorus: {
      label: 'Chirp together in a hedge',
      cue: 'At midday and toward evening the flock gathers inside a dense shrub and chirps together, often for an hour or more. You hear them long before you see them, and they fall silent if you come close.',
      flock: true,
    },
    sing: {
      label: 'Sing',
      cue: 'The song is a plain chirp, repeated. There is no phrase to learn.',
    },
    call: {
      label: 'Call',
      cue: 'Simple chirps, given all year by both sexes.',
      weight: 3,
    },
  };

  protected override keepsLow = 7;

  /** Alone, across the scene to a low perch or the ground; in a flock, wherever there is room for it. */
  override *fly(): Script {
    if (this.flock) return yield* super.fly();
    const low = this.pos.y < 10 ? this.findPerch(['shrub', 'post'], 'far') : null;
    yield* this.flyOver(low && Math.abs(low.x - this.pos.x) > 25 ? low : this.groundSpot(this.mid + this.inward * 30, 6));
    yield* this.relax();
  }

  protected override fliesAsOne = true;
  protected override flockLevel = 1.5;

  /** A hop or two within `range` body lengths of `home` and a peck or two there. Another's helper (`eats` false) leaves the seed for the bird whose behavior it is. */
  private *hopAndPeck(home: number, range = 1, eats = true): Script {
    const side = this.pos.x > home ? -1 : 1;
    yield* this.moveOnGround(this.world.clampLand(home + side * rand(0.6, 1) * range * this.size), 1, true);
    yield* this.peck(Math.ceil(rand(1, 3)), 1, eats);
  }

  /**
   * The threat over a seed (All About Birds): body level, head pushed forward, wings partly spread, tail up; then
   * stronger, wings lifted, tail fanned, bill open; and a hop at `rival`.
   */
  protected *threaten(rival: Bird, hold = 0.6): Script {
    const dir = rival.pos.x > this.pos.x ? 1 : -1;
    yield* this.moveOnGround(rival.pos.x - dir * this.size * 1.2, 1.2, true);
    this.pose.facing = dir;
    yield* this.poseTo({ pitch: 0, neck: 0.15, neckExt: 2, head: 0, crouch: 0.35, tailAngle: 0.55 }, 0.12);
    this.pose.wings = 'open';
    yield* this.poseTo({ flap: -0.45, sweep: -0.3 }, 0.12);
    // Closing in on it as it threatens.
    const x0 = this.pos.x;
    yield* this.tween(hold, (t) => {
      this.pos.x = x0 + dir * this.size * 0.2 * t;
    });
    yield* this.poseTo({ flap: 0.75, tailFan: 1, beakOpen: 1 }, 0.12);
    yield* this.wait(hold);
    yield* this.moveOnGround(this.pos.x + dir * this.size * 0.5, 1.4, true);
    yield* this.wait(0.15);
    yield* this.relax(0.15);
  }

  /** The other side of a squabble: it shrinks down from the threat, backs off as the wings go up, then turns and flutters off. */
  protected *giveWay(to: Bird): Script {
    const away = this.pos.x > to.pos.x ? 1 : -1;
    this.pose.facing = -away as 1 | -1;
    // Until the other is in front of it and threatening.
    for (let t = 0; t < 4 && to.pose.wings !== 'open' && to.current === this.current; t += 0.05) yield* this.wait(0.05);
    yield* this.poseTo({ pitch: 0.3, neck: 0.5, neckExt: 0.3, crouch: 0.8 }, 0.15);
    for (let t = 0; t < 4 && to.pose.flap <= 0.6 && to.current === this.current; t += 0.05) yield* this.wait(0.05);
    // A hop back, still facing it.
    const x0 = this.pos.x;
    yield* this.tween(0.18, (t) => {
      this.pos = { x: x0 + away * this.size * 0.3 * t, y: this.size * 0.12 * Math.sin(Math.PI * t) };
    });
    yield* this.wait(0.12);
    yield* this.relax(0.05);
    yield* this.flyOver({ x: this.within(this.pos.x + away * this.size * 1.8, 4), y: 0 }, { speed: 1.1 });
    yield* this.lookAround(0.8);
  }

  /** In a group: others come down to feed beside it, and it drives one off a seed. */
  override *forage(): Script {
    // On the open part of the seed, beside the shrub, not in under it.
    const [lo, hi] = this.mealRange(true) ?? [this.pos.x, this.pos.x];
    const home = clamp((this.world.habitat.brush?.x[0] ?? this.pos.x) - this.size * 0.55, lo, hi);
    yield* this.travelTo({ x: home, y: 0 });
    let squabble: 'no' | 'wanted' | 'on' = 'no';
    let over = false;
    const until = this.world.time + 25;
    const lead = this;
    const mates = this.joinedBy(4, function* (b, i): Script {
      // The one it squabbles with out in the open, the rest along the seed; in rows apart in depth.
      const spot = lead.within(home + [-1.6, 1.25, 2.05, 2.85][i] * lead.size, 4);
      b.depthTo = [0.3, 0.3, 0.6, 0.3][i] * b.size;
      yield* b.wait([0, 0, 0.5, 1][i]);
      yield* b.flyTo({ x: spot, y: 0 });
      while (!over && lead.current === b.current && b.world.time < until) {
        if (i === 0 && squabble === 'wanted') {
          squabble = 'on';
          yield* b.giveWay(lead);
          squabble = 'no';
        } else yield* b.hopAndPeck(spot, 0.4, false);
        yield* b.wait(rand(0.1, 0.5));
      }
      yield* b.relax();
    }, { edge: (i) => (i ? 1 : -1) });
    for (let round = 0; round < 4; round++) {
      yield* this.hopAndPeck(home, 0.7);
      if (round !== 1 || !mates.length) continue;
      squabble = 'wanted';
      for (let t = 0; t < 4 && squabble !== ('on' as string); t += 0.1) yield* this.wait(0.1);
      if (squabble === ('on' as string)) yield* this.threaten(mates[0]);
      // The seed it won.
      yield* this.peck(2);
    }
    over = true;
    yield* this.relax();
    yield* this.partyLeaves(() => this.hopAndPeck(home, 0.7));
    yield* this.relax();
  }

  /** Spread over the lawn three deep, hopping and pecking; two pairs squabble, one after the other; then, startled, all up into the shrub at once. */
  override *feedTogether(): Script {
    const f = this.flock;
    const seed = this.world.site('lawnSeed');
    if (!f || !seed) {
      yield* this.toGround();
      for (let i = 0; i < 3; i++) yield* this.hopAndPeck(this.foodSpot(this.size * 1.5).x, 0.5);
      return yield* this.relax();
    }
    // Clear of the shrub, so they are seen to fly into it.
    const [lo, hi] = [seed.x[0], seed.x[1] - this.size * 0.4];
    if (f.birds[0] === this) f.moveTo((lo + hi) / 2);
    const order = [...f.birds].sort((a, b) => a.pos.x - b.pos.x);
    const place = order.indexOf(this);
    const n = order.length;
    // Every bird's room has moved before any sets off, and with it the seed it can reach.
    yield* this.wait(0.05 + this.stagger);
    this.feedOn('lawnSeed');
    const home = lo + ((hi - lo) * (place + 0.5)) / n;
    this.depthTo = [0, 0.4, 0.8][place % 3] * this.size;
    yield* this.travelTo({ x: home, y: 0 });
    const feed = () => this.hopAndPeck(home, 0.38);
    for (let i = 0; i < 3; i++) yield* feed();
    yield* this.regroup(() => this.peck());
    // In the front row the middle two, one after the other, each drive the bird at the end off, outward, where there is room; the rest feed on.
    for (const [by, at] of [[5, 2], [8, 11]]) {
      if (place === by && order[at]) yield* this.threaten(order[at]);
      else if (place === at) yield* this.giveWay(order[by]);
      else for (let i = 0; i < 2; i++) yield* feed();
      yield* this.regroup(() => this.peck());
    }
    yield* feed();
    yield* this.regroup(() => this.peck());
    // Startled: heads up, and gone.
    yield* this.poseTo({ neck: 1.4, neckExt: 1.3 }, 0.08);
    yield* this.wait(0.25 + rand(0, 0.15));
    yield* this.intoShrub(1.3);
    yield* this.lookAround(1.5);
    yield* this.relax();
  }

  /** To the middle of the bare patch, with room for company on both sides, unless others are bathing there already. */
  protected override placeSpot(range: [number, number]): number {
    return this.othersAtIt ? super.placeSpot(range) : (range[0] + range[1]) / 2;
  }

  /** Whether a flockmate is doing the same behavior already. */
  private get othersAtIt(): boolean {
    return !!this.flock?.birds.some((b) => b !== this && b.current === this.current);
  }

  /** Several at a bare patch, a hollow each. */
  *dustBath(): Script {
    const w = this.world;
    const step = this.size * 1.35;
    // One that comes to others already bathing takes a spot beside them, and brings no more.
    if (this.othersAtIt) {
      yield* this.bathe(this.pos.x);
      return yield* this.relax();
    }
    const mid = this.placeSpot(this.placeRange('soil'));
    let bathing = 0;
    this.joinedBy(2, function* (o, i): Script {
      bathing++;
      o.depthTo = (i + 1) * o.size * 0.12;
      yield* o.wait(i ? 0 : 1.5);
      yield* o.bathe(o.world.clampLand(mid + (i ? 1 : -1) * step));
      // Outward, away from the one still bathing.
      yield* o.offHollow(i ? 1 : -1);
      bathing--;
      yield* o.lookAround(1.5);
      yield* o.relax();
    }, { edge: (i) => (i ? 1 : -1) });
    yield* this.bathe(mid);
    // It stays where it is, clear of the others, until they are done; then their hollows are left beside its own.
    for (const until = w.time + 6; w.time < until && bathing; ) yield* this.lookAround(0.3);
    yield* this.offHollow(1);
    yield* this.lookAround(1.5);
    yield* this.partyLeaves();
    yield* this.relax();
  }

  /** Hops off to one side of its hollow, which stays behind it. */
  private *offHollow(dir: 1 | -1): Script {
    yield* this.moveOnGround(this.within(this.pos.x + dir * this.size * 0.55, 3), 1, true);
  }

  /** Into the shrub together, out of sight, and chirping; then all fall silent for a while before they start again. */
  *chorus(): Script {
    yield* this.wait(this.stagger * 1.5);
    yield* this.intoShrub();
    yield* this.callBursts(12, [0.15, 0.7]);
    yield* this.regroup(() => this.callBursts(1, [0.15, 0.7]));
    this.pose.speech = null;
    yield* this.lookAround(2.5);
    yield* this.callBursts(3, [0.2, 1]);
    yield* this.relax();
  }
}

export abstract class Passer extends Passeridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Passer',
    common: 'Old World sparrows',
    note: 'The sparrows of buildings and farmyards across Europe, Asia and Africa. The House Sparrow has been introduced worldwide.',
  };
}

export class HouseSparrow extends Passer {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Passer domesticus',
    common: 'House Sparrow',
    note: 'The male has a gray crown, black bib and chestnut nape; the female is plain buff with a pale eyebrow. Scarce on the Miller Peninsula and around Gardiner, regular near farms and buildings toward Sequim and in the weedy edges of yards. About 10 to 20 birds feed, preen, dust-bathe and roost together, and gather in dense shrubs to chirp.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'cheep, chirrup (a harsh, repeated chatter)',
    song: 'a repeated cheep-cheep-cheep',
    presence: [1, 1, 1, 1, 2, 2, 2, 2, 2, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.16,
    body: '#8a6a48',
    belly: '#cfc8bc',
    head: '#c9c4bc',
    cap: '#8a8d92',
    eyeLine: '#7a3a1e',
    throat: '#1a1a1a',
    breast: '#cfc8bc',
    wing: '#7a5a3e',
    wingBar: '#f2efe6',
    tail: '#6a5a48',
    beak: '#2b2b2b',
    legs: '#b09a88',
  };
  static override variants: Variants = {
    // Female: plain buff-brown with a pale eyebrow; no gray crown, black bib or chestnut.
    female: { head: '#a89a88', cap: '#8a7a68', eyeLine: '#d8ccb8', throat: undefined, breast: '#d4ccbe' },
  };
}

// ================================================================== Sturnidae

export abstract class Sturnidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Sturnidae',
    common: 'Starlings and mynas',
    note: 'Gregarious, noisy, strong-footed birds that walk, mimic other birds and sounds, and feed by prying the bill open in the ground.',
  };

  // Steady, fast wingbeats on triangular wings, with brief glides.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 15, power: 0.7, agility: 0.5, flapRate: 11, flapDuty: 0.85, cyclePeriod: 0.8, restPose: 'spread', glide: 0.5 };
  static override ecology: Partial<Ecology> = { flockSize: 30, perches: ['branch', 'post', 'treetop'], gait: 'walk', groundSpeed: 7, posture: 0.25 };
  static override look: Partial<Look> = { build: 0.7, beakShape: 'dagger', beakLength: 0.9, wingSpan: 1.7, legLength: 0.2, tailLength: 0.3 };

  static override behaviors: BehaviorTable<Sturnidae> = {
    forage: {
      eats: { yard: 'worms', beach: 'wrack' },
      label: 'Probe by gaping',
      cue: 'Walks over the short grass, often quite fast, pushes the closed bill into the ground and opens it there to make a small hole, then looks into it for worms and grubs. It probes the seaweed on a beach for insects the same way. A robin stabs at a worm; a starling pries.',
    },
    rollFeed: {
      eats: { yard: 'lawnWorms' },
      label: 'Roll across the field',
      cue: 'A feeding flock moves across the short grass, probing for worms and grubs. Birds at the back keep overtaking the leaders and feeding in front of them, so the whole flock rolls across the field.',
      needs: 'grass',
      feeding: true,
      flock: true,
      weight: 2,
    },
    murmurate: {
      label: 'Wheel before roosting',
      cue: 'As dusk approaches the birds gather into one flock that wheels and turns in the sky over the roost. Each bird follows the turns of the birds around it, so the whole cloud tilts, stretches and bunches up as one. Then the birds drop down together into the roost, often in trees.',
      flock: true,
    },
  };

  override forage(): Script {
    return this.gapeProbe();
  }

  /** Walks on, fast twice out of three, and pries (research/birds/sturnidae.md: AAB, NZ, BTO, MDC). */
  *gapeProbe(): Script {
    let x = yield* this.toGroundShort(16);
    for (let i = 0; i < 3; i++) {
      // Not back to a hole it has already made, where there is room for another.
      const old = (to: number) => this.world.holes.some((h) => h.by === this && Math.abs(to + Math.sign(to - this.pos.x) * this.groundReach - h.x) < this.size * 0.2);
      for (let k = 0; i && k < 20 && (!k || old(x)); k++) x = this.foodSpot(9, k < 4 ? 4 : 0).x;
      yield* this.moveOnGround(x, i === 1 ? 1 : 1.8);
      yield* this.pryOpen();
    }
    yield* this.relax();
  }

  /** The birds at the back pass the leaders on the wing, the only way past them in the drawing (research: NZ says "overtake"). */
  *rollFeed(): Script {
    if (!this.flock) return yield* this.gapeProbe();
    yield* this.rollInRows(() => this.pryOpen({ look: rand(0.3, 0.6) }));
  }

  /**
   * Murmuration (research/birds/sturnidae.md: BAL, BTO, GOOD): up from wherever they are into one cloud over the roost,
   * where it wheels, each turn running through the flock, tilting and changing shape; then all down into the one tree.
   */
  *murmurate(): Script {
    const f = this.flock;
    if (!f) return yield* this.fly();
    const seat = f.seat(this, ['branch', 'twig', 'snag', 'roost', 'treetop'], 8, this.size * 0.55);
    // The trunk of the tree they roost in, the same for every bird.
    const near = seat?.x ?? this.mid;
    const roost = this.world.habitat.trunks.reduce((a, t) => (Math.abs(t.x - near) < Math.abs(a - near) ? t.x : a), Infinity);
    const inward = roost > STAGE.width / 2 ? -1 : 1;
    // As near over the roost as the cloud fits in the scene. Wide loops and tight ones, so the turns come at uneven
    // intervals; the last leg stops halfway, high over the roost, and they drop from there.
    const turns = [2, 22, 4, 14, 0, 28, -14].map((x, j, all) => ({ x: clamp(roost, 13, 87) + inward * x, y: j === all.length - 1 ? 32 : 34 }));
    yield* this.wheelThrough(turns, {
      speed: 0.6,
      spread: { x: 11, y: 5.5 },
      ripple: 0.4,
      arch: 2.2,
      shape: (j) => ({ x: 0.95 + 0.3 * Math.sin(j * 1.9), y: 0.95 - 0.3 * Math.sin(j * 1.9), tilt: 0.25 * Math.cos(j * 1.3) }),
    });
    yield* this.flyTo(seat ?? this.findPerch(['branch', 'twig', 'snag', 'treetop'], 'near') ?? this.groundSpot(this.pos.x, 8), { ease: true });
    yield* this.relax();
  }
}

export abstract class Sturnus extends Sturnidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Sturnus',
    common: 'Starlings',
    note: 'The Old World starlings. The European Starling was released in New York in 1890 and has spread across the continent.',
  };
}

export class EuropeanStarling extends Sturnus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Sturnus vulgaris',
    common: 'European Starling',
    note: 'Black with a green and purple gloss, a short square tail and a long pointed bill that is yellow in spring and dark in fall; winter birds are speckled white. Common at Gardiner and the Miller Peninsula all year, on lawns and in nest holes in dead trees. Flocks all year, larger in fall and winter; in summer, flocks of mostly juveniles, 20 to 100 or more. A feeding flock rolls across a field as birds at the back overtake the leaders. As dusk approaches, flocks from a few hundred to tens of thousands of birds wheel together (murmurations) before dropping into a roost. Juveniles are plain gray-brown with a dark bill.',
  };

  static override ecology: Partial<Ecology> = { scenes: { beach: 2 },
    flockJuveniles: 0.25,
    call: 'a drawn-out, descending sleeee',
    song: 'whistles, clicks and rattles mixed with mimicry of other birds',
    presence: [2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.21,
    body: '#1d2321',
    belly: '#1d2321',
    head: '#2a2438',
    wing: '#252a28',
    tail: '#1d2321',
    beak: '#e5c933',
    legs: '#c56a5a',
  };

  // Plain mousy gray-brown, unstreaked, with a dark bill.
  static override variants: Variants = {
    juvenile: { body: '#7b7266', belly: '#8d8476', head: '#776e63', wing: '#665e55', tail: '#665e55', beak: '#2e2925', legs: '#8a6a5e' },
  };
}
