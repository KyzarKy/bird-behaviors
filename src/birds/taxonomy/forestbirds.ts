/**
 * Songbirds of the forest edge and thicket: chickadee, bushtit, creeper, wrens,
 * kinglets, thrushes, waxwing and vireos. All are Passeriformes, so they share
 * the order's `sing`; each family below adds the way it moves through cover.
 */
import { clamp, ON_WOOD, rand } from '../core/Bird';
import type { NumericPose } from '../core/Bird';
import type { BehaviorTable, Ecology, FlightProfile, Look, PerchKind, Script, Taxon, Variants, Vec } from '../core/traits';
import { STAGE, topOf, type Trunk } from '../core/World';
import { Passeriformes, RedBreastedNuthatch, Turdidae } from './passeriformes';

/** Open-and-close the bill n times, the same gesture `sing` uses. */
function* trill(bird: { pose: { beakOpen: number } }, poseTo: (to: { beakOpen: number }, s: number) => Script, n: number): Script {
  for (let i = 0; i < n; i++) {
    yield* poseTo({ beakOpen: 1 }, 0.07);
    yield* poseTo({ beakOpen: 0.2 }, 0.09);
  }
  bird.pose.beakOpen = 0;
}

// ================================================================== Paridae

export abstract class Paridae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Paridae',
    common: 'Chickadees and titmice',
    note: 'Tiny, round, restless acrobats that never sit still, with strong feet for hanging at any angle. The core of every winter mixed flock.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 7, agility: 0.85, flapRate: 25, flapDuty: 0.5, cyclePeriod: 0.34 };
  static override ecology: Partial<Ecology> = { flockSize: 6, perches: ['branch', 'twig', 'shrub'] };
  static override look: Partial<Look> = { build: 0.75, headSize: 1.15, beakLength: 0.3, tailLength: 0.55 };

  static override behaviors: BehaviorTable<Paridae> = {
    forage: {
      eats: 'leafBugs',
      label: 'Glean upside down',
      cue: 'Flits to the very tip of a twig and swings underneath it to pick caterpillars and insect eggs from the buds. Few other birds this size feed hanging by their feet.',
    },
    seedHammer: {
      eats: 'cones',
      label: 'Hammer open a seed',
      feeding: true,
      cue: 'Takes a conifer seed to a branch, holds it between its feet and hammers it open with its bill.',
    },
    feedTogether: {
      eats: 'treeBugs',
      label: 'Move through the trees together',
      cue: 'In winter small flocks, often joined by kinglets and nuthatches, work through the trees together, calling to keep in touch as they hang from twigs and pick insects from needles, twigs and bark, then make short flights on to the next tree.',
      feeding: true,
      flock: true,
    },
  };

  override forage(): Script {
    return this.hangGlean();
  }

  *hangGlean(): Script {
    for (let visit = 0; visit < 2; visit++) if (!(yield* this.hangAtTwig())) break;
    yield* this.toPerch(['branch']);
    yield* this.relax();
  }

  /** One visit to a twig tip: under it, the head curled up to the leaf, then upright again. False if no piece is free. */
  protected *hangAtTwig(): Script<boolean> {
    const reach = { neck: 0.2, head: -0.8 };
    const leaf = this.pieceInReach(reach, true);
    if (!leaf) return false;
    yield* this.reachFor(leaf, reach, { hang: true, bites: Math.ceil(rand(2, 4)), hold: 0.5 });
    yield* this.wait(rand(0.3, 0.6));
    yield* this.poseTo({ rotation: 0 }, 0.18);
    yield* this.wait(0.2);
    return true;
  }

  /** Two kinglets and a nuthatch: the commonest company of a winter chickadee flock (research/birds/paridae.md). */
  override *feedTogether(): Script {
    const guests = () => [new GoldenCrownedKinglet(this.world, false), new GoldenCrownedKinglet(this.world, false, 'female'), new RedBreastedNuthatch(this.world, false)];
    yield* this.treeToTree(() => this.hangAtTwig(), { guests });
  }

  *seedHammer(): Script {
    // A seed out of a cone on the fir, and off to a branch to hammer it open.
    const reach = { pitch: -0.2, neck: 0.1, head: -0.6 };
    const cone = this.pieceInReach(reach);
    if (!cone) return yield* this.settle();
    yield* this.reachFor(cone, reach, { bites: 3, hold: Infinity });
    yield* this.wait(0.2);
    yield* this.toPerch(['branch']);
    yield* this.hammerHeld({ pitch: -0.5, neck: -1.8, head: -2.5 });
    yield* this.relax();
  }
}

export abstract class Poecile extends Paridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Poecile',
    common: 'Chickadees',
    note: 'Dark cap, dark bib, white cheek. The call names the bird, and more “dee” notes on the end mean a more dangerous predator nearby.',
  };

  static override look: Partial<Look> = { head: '#f4f1ea', throat: '#1d1a18', beak: '#111111', legs: '#4a4f57' };
}

export class ChestnutBackedChickadee extends Poecile {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Poecile rufescens',
    common: 'Chestnut-backed Chickadee',
    note: 'The chickadee of wet Pacific conifer forest. Rich chestnut back and flanks and a dark brown cap. Its call is higher, faster and buzzier than a Black-capped’s. In winter they roam in groups of about six to 12, often with kinglets and nuthatches.',
  };

  static override ecology: Partial<Ecology> = {
    // Alaska's chickadees roam in winter groups of six to 12 (Alaska Department of Fish and Game).
    flockSize: 12, call: 'tsick-a-zee-zee', song: 'thin, buzzy chips (no whistled song)', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  static override look: Partial<Look> = {
    length: 0.12,
    body: '#8a4b2a',
    belly: '#ece7dd',
    cap: '#3b2a22',
    wing: '#6b6e72',
    tail: '#5d6064',
  };
}


export class BlackCappedChickadee extends Poecile {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Poecile atricapillus',
    common: 'Black-capped Chickadee',
    note: 'Black cap and bib, white cheek, gray back, buff flanks. Resident around Discovery Bay and the Miller Peninsula, in deciduous edges more than the dense conifers its chestnut-backed cousin prefers. The only chickadee here that whistles a song. In winter they travel in small flocks, often joined by kinglets, nuthatches and creepers.',
  };

  static override ecology: Partial<Ecology> = {
    // Alaska's chickadees roam in winter groups of six to 12 (Alaska Department of Fish and Game).
    flockSize: 12,
    habitat: 'yard',
    call: 'chick-a-dee-dee-dee',
    song: 'fee-bee (two clear whistled notes, the second lower)',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.13,
    body: '#8d9296',
    belly: '#e6dccb',
    cap: '#1d1a18',
    wing: '#7a7f84',
    tail: '#6b7075',
  };

  static override behaviors: BehaviorTable<BlackCappedChickadee> = {
    feeBee: {
      label: 'Whistle fee-bee',
      cue: 'Throws its head back and whistles two clear notes, the second a step lower, over and over with a short pause between. Heard most in spring and early summer, but also in winter.',
    },
  };

  *feeBee(): Script {
    yield* this.toPerch(['treetop', 'branch']);
    const rest = this.restingPose();
    yield* this.poseTo({ pitch: rest.pitch + 0.3, neck: 1.2, head: 0.8 }, 0.2);
    for (let i = 0; i < 3; i++) {
      this.say('♪ fee-bee', 1.6);
      yield* this.poseTo({ beakOpen: 0.7, head: 1 }, 0.1);
      yield* this.wait(0.45);
      // The bill all but shuts between the two notes: two whistles, not one that slides.
      yield* this.poseTo({ beakOpen: 0.1 }, 0.05);
      yield* this.poseTo({ beakOpen: 0.7, head: 0.8 }, 0.08);
      yield* this.wait(0.45);
      yield* this.poseTo({ beakOpen: 0, head: 0.6 }, 0.1);
      yield* this.wait(0.9);
    }
    yield* this.relax();
  }
}

// ============================================================== Aegithalidae

export abstract class Aegithalidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Aegithalidae',
    common: 'Long-tailed tits and bushtits',
    note: 'Tiny, long-tailed, social. A flock of a dozen or more keeps in constant contact by voice and crosses open ground one bird at a time.',
  };

  // Weak, fluttering flight: bushtits cross gaps in a string rather than as a group.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 6, power: 0.5, agility: 0.8, flapRate: 22, flapDuty: 0.5, cyclePeriod: 0.4 };
  static override ecology: Partial<Ecology> = { flockSize: 15, perches: ['shrub', 'twig', 'branch'], posture: 0.15 };
  static override look: Partial<Look> = { build: 0.7, headSize: 1.05, beakShape: 'cone', beakLength: 0.25, tailLength: 0.85 };

  static override behaviors: BehaviorTable<Aegithalidae> = {
    forage: {
      eats: 'leafBugs',
      label: 'Stream through the bushes',
      cue: 'Works quickly through the leaves and small twigs, often hanging upside down from a twig end or a leaf to pick aphids and tiny caterpillars, calling softly the whole time. The flock drifts along from bush to bush, the birds following one after another.',
    },
    trickle: {
      label: 'Cross a gap in a string',
      cue: 'The flock flies out in a straggling single file to the next tree or shrub, calling constantly.',
      flock: true,
      weight: 2,
    },
    huddle: {
      label: 'Huddle to roost',
      cue: 'On cold nights the whole flock goes into one dense tree or shrub, and the birds pack side by side along a perch to share warmth.',
      flock: true,
    },
  };

  override forage(): Script {
    return this.streamFlock();
  }

  *streamFlock(): Script {
    this.say(this.ecology.call, 2.5);
    const reach = { neck: 0.2, head: -0.8 };
    for (let stop = 0; stop < 3; stop++) {
      const leaf = this.pieceInReach(reach, true);
      if (!leaf) break;
      yield* this.reachFor(leaf, reach, { hang: true, bites: Math.ceil(rand(2, 4)), hold: 0.4 });
      yield* this.poseTo({ rotation: 0 }, 0.15);
    }
    yield* this.relax();
  }

  /**
   * One after another, each to a twig of its own in another tree or shrub, or the ground there if it is full. The
   * birds at the back go first, past the others, which keeps the string short enough for the camera.
   */
  *trickle(): Script {
    const f = this.flock;
    if (!f) return yield* this.fly();
    this.say(this.ecology.call, 1.5);
    const seat = f.seat(this, this.ecology.perches, 5, this.size * 0.6, true);
    const there = f.area ? (f.area.x[0] + f.area.x[1]) / 2 : f.course.to;
    const dir = Math.sign(there - f.center().x);
    yield* this.wait(f.birds.filter((b) => (b.pos.x - this.pos.x) * dir < 0).length * 0.3);
    yield* this.flyTo(seat ?? this.groundSpot(there, 10));
    yield* this.relax();
  }

  /** The flock pressed into short rows, five to a branch, on the branches nearest its middle, drawn in and still. */
  *huddle(): Script {
    if (!(yield* this.perchInRows(['branch', 'twig'], 5, 0.35))) return yield* this.relax();
    yield* this.poseTo({ crouch: 0.8, neck: -0.2, head: -0.1 }, 0.5);
    yield* this.wait(rand(8, 12));
    yield* this.relax();
  }
}

export abstract class Psaltriparus extends Aegithalidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Psaltriparus',
    common: 'American bushtits',
    note: 'One species. The gray, brown-capped bushtit of western thickets and gardens.',
  };
}

export class Bushtit extends Psaltriparus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Psaltriparus minimus',
    common: 'Bushtit',
    note: 'A plain gray ball with a long tail, smaller than a chickadee. Flocks pass through the Miller Peninsula brush all year. Males have a dark eye, females a pale yellow one. Outside the nesting season they travel in flocks usually of 40 or more, crossing open gaps in a straggling single file, and on cold nights the birds huddle close together in one roost tree.',
  };

  static override ecology: Partial<Ecology> = {
    // Flocks usually of 40 or more (BirdWeb).
    flockSize: 40,
    habitat: 'yard',
    call: 'sit-sit-sit-sit-tsrrrr (high, thin, constant)',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.085,
    body: '#8c8780',
    belly: '#b9b2a6',
    head: '#8d8780',
    cap: '#8c7f6f',
    wing: '#7a7772',
    tail: '#76726c',
    beak: '#222222',
    legs: '#2a2826',
  };

  static override variants: Variants = {
    female: { eye: '#e6d68a' },
  };
}

// ================================================================ Certhiidae

export abstract class Certhiidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Certhiidae',
    common: 'Treecreepers',
    note: 'Bark specialists with a stiff tail used as a prop, long toes and a thin curved bill for pulling insects from crevices. Only creep up.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 6, power: 0.55, flapRate: 15, flapDuty: 0.6, cyclePeriod: 0.5 };
  static override look: Partial<Look> = { build: 0.4, headSize: 0.95, beakShape: 'thin', beakLength: 1, legLength: 0.08, tailLength: 0.9, tailShape: 'pointed' };

  static override behaviors: BehaviorTable<Certhiidae> = {
    forage: {
      eats: 'barkBugs',
      label: 'Spiral up the trunk',
      cue: 'Starts at the foot of a tree and works up in short hitches, picking tiny insects and spiders from the bark, swinging round to the other side now and then. At the top it lets go and flutters down to the base of the next tree. A nuthatch goes down head first; a creeper never does.',
    },
  };

  protected override spawn() {
    const trunk = this.findTrunk();
    if (!trunk?.climb) return super.spawn();
    this.pos = { x: trunk.x + trunk.width / 2, y: trunk.climb[0] + 3 };
    this.cling(1, true);
  }

  override forage(): Script {
    return this.spiralUp();
  }

  *spiralUp(): Script {
    for (let tree = 0; tree < 2; tree++) {
      // A creeper never climbs the same tree twice running: after the top it drops to the foot of another.
      const trunk = this.findTrunk(tree > 0);
      if (!trunk?.climb) return;
      const [bottom, top] = trunk.climb;
      // The drop from the last tree is a flutter down, so the bird arrives at the base.
      let side = yield* this.flyToTrunk(trunk, bottom + 0.5, true);
      for (let step = 0; this.pos.y < top - 2; step++) {
        const y0 = this.pos.y;
        const y1 = Math.min(y0 + this.size * 0.35, top - 2);
        yield* this.tween(0.1, (t) => {
          this.pos.y = y0 + (y1 - y0) * t;
          this.pose.crouch = 0.3 * Math.sin(Math.PI * t);
        });
        yield* this.wait(0.12);
        if (step % 3 === 2 || this.pos.y >= top - 2) yield* this.peck(1, 0.5);
        if (step % 5 === 4) {
          side = -side as 1 | -1;
          this.cling(side, true);
          this.pos.x = trunk.x + (side * trunk.width) / 2;
        }
      }
      if (tree === 0) this.say(this.ecology.call, 1.5);
    }
  }
}

export abstract class Certhia extends Certhiidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Certhia',
    common: 'Treecreepers',
    note: 'The only treecreeper genus. North America has one species, Eurasia several.',
  };
}

export class BrownCreeper extends Certhia {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Certhia americana',
    common: 'Brown Creeper',
    note: 'Streaky brown above and white below, so well matched to bark that it is usually noticed when it moves. Resident in the mature conifers of the Miller Peninsula, most often found by its thin, high call.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'tseee (one thin, high note)',
    song: 'tsee-tsee-tsee-tsoo-eet (thin, high, descending)',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.125,
    body: '#7a5f45',
    belly: '#f2eee6',
    head: '#6e5a46',
    eyeLine: '#e8e0d0',
    wing: '#6b5340',
    wingBar: '#d9b27a',
    tail: '#6a5642',
    beak: '#4a4038',
    legs: '#b49a82',
  };
}

// ============================================================= Troglodytidae

export abstract class Troglodytidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Troglodytidae',
    common: 'Wrens',
    note: 'Small, round, short-winged and loud for their size. Most keep the tail cocked, and most are a bundle of nervous energy that works low through cover.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 7, agility: 0.8, flapRate: 18, flapDuty: 0.6, cyclePeriod: 0.45, ceiling: 28 };
  static override ecology: Partial<Ecology> = { perches: ['shrub', 'twig', 'post'], groundSpeed: 6, posture: 0.2 };
  static override look: Partial<Look> = { build: 0.8, headSize: 1.05, beakShape: 'thin', beakLength: 0.7, tailLength: 0.4, tailCock: 0.9 };

  static override behaviors: BehaviorTable<Troglodytidae> = {
    forage: {
      eats: 'litterBugs',
      label: 'Creep through the litter',
      cue: 'Body low and tail up, it threads between roots and fallen logs in short hops, poking into every crevice for spiders and beetles. It looks more like a mouse than a bird.',
    },
    sing: {
      label: 'Sing',
      cue: 'A burst of song far bigger than the bird: it sings from a low perch, head back, tail up and quivering. Count the length of one song; it is a good way to tell the wrens apart.',
    },
  };

  /** How far its whole body shakes with the notes, in radians (Pose.shake). */
  protected songShake = 0;

  /** Phrases of song per performance; each is about a second. */
  protected songBursts = 3;

  override forage(): Script {
    return this.creep();
  }

  *creep(): Script {
    yield* this.travelTo(this.foodSpot(4));
    for (let i = 0; i < 5; i++) {
      yield* this.poseTo({ crouch: 0.35, pitch: 0.05 }, 0.1);
      yield* this.moveOnGround(this.foodSpot(4).x, 1.5);
      yield* this.peck(Math.ceil(rand(1, 2)), 0.8);
      yield* this.wait(rand(0.05, 0.3));
    }
    yield* this.relax();
  }

  override *sing(): Script {
    yield* this.toPerch(['shrub', 'twig', 'post']);
    const rest = this.restingPose();
    yield* this.poseTo({ pitch: rest.pitch + 0.3, neck: 1.2, head: 0.5, tailAngle: this.look.tailCock + 0.4 }, 0.2);
    this.say(`♪ ${this.ecology.song ?? this.ecology.call}`, this.songBursts * 1.2 + 1);
    for (let burst = 0; burst < this.songBursts; burst++) {
      let t = 0;
      yield* this.alongside(trill(this, (to, s) => this.poseTo(to, s), 7), (dt) => {
        t += dt;
        this.pose.shake = this.songShake * Math.sin(t * 2 * Math.PI * 7);
      });
      this.pose.shake = 0;
      yield* this.poseTo({ tailAngle: this.look.tailCock + 0.2 }, 0.05);
      yield* this.poseTo({ tailAngle: this.look.tailCock + 0.45 }, 0.05);
    }
    yield* this.relax();
  }
}

export abstract class Troglodytes extends Troglodytidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Troglodytes',
    common: 'Winter and house wrens',
    note: 'The stub-tailed wrens, dark and barred. They bob on bent legs when excited.',
  };

  static override behaviors: BehaviorTable<Troglodytes> = {
    bob: {
      label: 'Bob and curtsy',
      cue: 'Hardly ever still: it twitches from side to side and keeps bobbing its whole body down and up, the stubby tail cocked the whole time.',
    },
  };

  *bob(): Script {
    yield* this.toPerch(['shrub', 'post']);
    this.say(this.ecology.call, 2);
    // A few bobs one way, a twitch round, a few the other. The tail stays cocked: it goes down and up with the body only.
    for (let bout = 0; bout < 4; bout++) {
      for (let i = Math.ceil(rand(1, 3)); i >= 0; i--) {
        yield* this.poseTo({ crouch: 0.55 }, 0.08);
        yield* this.poseTo({ crouch: 0 }, 0.08);
      }
      yield* this.wait(rand(0.15, 0.4));
      if (bout < 3) this.pose.facing = -this.pose.facing as 1 | -1;
    }
    yield* this.relax();
  }
}

export class PacificWren extends Troglodytes {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Troglodytes pacificus',
    common: 'Pacific Wren',
    note: 'A tiny, dark brown, barred bird with a stubby tail held straight up. Lives in root tangles and sword ferns in damp forest on the Miller Peninsula all year. Its song runs to more than a hundred notes in five to ten seconds.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'kip! kip! (a hard double chip)',
    song: 'a long, high, tumbling run of rapid notes, five to ten seconds',
    presence: [2, 2, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2],
  };

  static override behaviors: BehaviorTable<PacificWren> = {
    forage: {
      label: 'Creep through the litter',
      cue: 'Tail cocked, it skips and creeps like a mouse between roots, fallen branches and brush close to the ground, in and out of sight, poking into every crevice for spiders and beetles.',
    },
    sing: {
      label: 'Sing',
      cue: 'A fast, tinkling run of notes with no pause, five to ten seconds long, far bigger than the bird. It sings from a log or stump, or higher up, its tail upright and its whole body shaking.',
    },
  };

  protected override songBursts = 7;
  protected override songShake = 0.05;

  static override look: Partial<Look> = {
    length: 0.1,
    tailLength: 0.3,
    tailCock: 1.1,
    body: '#6b4a30',
    belly: '#8a6a4c',
    head: '#6b4a30',
    eyeLine: '#d8c8a8',
    spots: '#3a2a1c',
    wing: '#5c3f28',
    tail: '#5a3d27',
    beak: '#4a3a30',
    legs: '#a58a72',
  };
}

export abstract class Thryomanes extends Troglodytidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Thryomanes',
    common: 'Bewick’s wren',
    note: 'One species. Long-tailed and white-browed, a bird of thickets and brush.',
  };

  static override behaviors: BehaviorTable<Thryomanes> = {
    forage: {
      eats: ['litterBugs', 'barkBugs'],
      label: 'Flip leaves and probe bark',
      cue: 'Hops through the leaf litter, flipping leaves with its bill, and climbs about on trunks and branches, probing bark crevices for insects and spiders, its long tail often cocked. It beats a catch against a branch, swallows it whole and wipes its bill on the wood.',
    },
    sing: {
      label: 'Sing',
      cue: 'The male sings from a perch to defend his territory and attract a mate: a loud, melodious song with a bubbly warble, a little like a Song Sparrow’s.',
    },
    tailFlick: {
      label: 'Flick the tail sideways',
      cue: 'Often cocks its long tail and wags it from side to side, sometimes fanning the feathers, which shows the small white corners.',
    },
  };

  override *forage(): Script {
    // On the bark first if the animal it saw is there.
    const barkFirst = this.meal?.kind === 'barkBugs' && !!this.takeLead();
    if (!barkFirst) yield* this.turnLitter();
    this.feedOn('barkBugs');
    const at = yield* this.climbBark();
    if (at) yield* this.workLimb(at);
    if (barkFirst) yield* this.turnLitter();
    yield* this.relax();
  }

  /** Short hops through the litter, leaves turned over at each stop. */
  private *turnLitter(): Script {
    if (this.meal?.kind !== 'litterBugs') this.feedOn('litterBugs');
    yield* this.travelTo(this.foodSpot(4));
    for (let i = 0; i < 3; i++) {
      // To the animal it saw, else the farthest of a few spots in the litter, several hops off; the tail cocked on the way.
      yield* this.cockTail();
      const seen = !!this.takeLead();
      let x = Array.from({ length: seen ? 1 : 6 }, () => this.foodSpot(13).x).reduce((a, b) => (Math.abs(b - this.pos.x) > Math.abs(a - this.pos.x) ? b : a));
      if (!seen) {
        // Short of the litter's edge by the length of its head and bill leaning out, so it needn't turn round to find leaves.
        const dir = Math.sign(x - this.pos.x) || this.pose.facing;
        const reach = Math.abs(this.billWith({ ...this.restingPose(), neck: 0, head: 0 }).x - this.pos.x) + 0.5;
        const [lo, hi] = this.meal!.site.x;
        x = clamp(x, dir < 0 ? lo + reach : lo, dir > 0 ? hi - reach : hi);
        this.aimAt({ x: x + dir * this.groundReach, y: 0 }, false);
      }
      yield* this.moveOnGround(x, 1.2);
      yield* this.wait(0.25);
      yield* this.poseTo({ tailAngle: this.look.tailCock }, 0.12);
      yield* this.flipLeaves();
      yield* this.peck(1, 1, false);
      yield* this.peck(1);
      yield* this.tossDown();
    }
  }

  /** The long tail cocked right up over the back, until the next relax() or tailAngle. */
  private cockTail(): Script {
    return this.poseTo({ tailAngle: this.look.tailCock + 0.8 }, 0.15);
  }

  /** Up a trunk in hitches, a probe into the bark after every two and once round to the other side; the last catch stays in the bill. */
  private *climbBark(): Script<{ trunk: Trunk; side: 1 | -1 } | null> {
    // The one its prey is on, else the nearest.
    const near = [...this.world.habitat.trunks].filter((t) => t.climb).sort((a, b) => Math.abs(a.x - this.pos.x) - Math.abs(b.x - this.pos.x))[0];
    const trunk = this.takeLead() ? this.findTrunk() : near;
    if (!trunk?.climb) return null;
    const [bottom, top] = trunk.climb;
    const step = Math.min(this.size * 0.35, (top - bottom - 2) / 6);
    let side = yield* this.flyToTrunk(trunk, bottom + 1, true);
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 2; k++) {
        yield* this.hitch(step);
        yield* this.wait(0.12);
      }
      if (i === 1) side = yield* this.hitch(0, trunk);
      // Bill into the bark, twice: the first turns up an insect, which shows before the second takes it.
      yield* this.peck(1, 1.15, false);
      this.reveal(this.billWith(this.peckPose(1.15, null)));
      yield* this.wait(0.35);
      yield* this.peck(1, 1.15);
      if (i < 2) yield* this.tossDown();
    }
    this.hold(this.pose.carry);
    return { trunk, side };
  }

  /** Out onto the limb on that side with the catch: beaten on the wood and swallowed, the bill wiped, then on along the limb, probing it. */
  private *workLimb({ trunk, side }: { trunk: Trunk; side: 1 | -1 }): Script {
    const limb = this.world.habitat.limbs.find(([x1, , x2]) => Math.abs(x1 - trunk.x) < 1 && Math.sign(x2 - x1) === side);
    if (!limb) return;
    const top = topOf(limb);
    const on = (d: number): Vec => ({ x: limb[0] + side * d, y: top(limb[0] + side * d) });
    const start = trunk.width / 2 + this.size * 0.4;
    yield* this.flyTo(on(start));
    yield* this.beatOnLimb(limb);
    yield* this.tossDown();
    yield* this.relax();
    yield* this.wipeBill(6, this.bentTo(ON_WOOD, top));
    yield* this.cockTail();
    yield* this.wait(0.3);
    for (let i = 1; i <= 4; i++) {
      yield* this.clamber(on(start + i * this.size * 0.22));
      if (i % 2 === 0) {
        yield* this.poseTo(this.bentTo({ ...ON_WOOD, tailAngle: this.look.tailCock }, top, 0.4), 0.12);
        yield* this.wait(0.25);
        yield* this.relax(0.12);
        yield* this.cockTail();
        yield* this.wait(0.35);
      }
    }
  }

  *tailFlick(): Script {
    yield* this.toPerch(['shrub', 'twig']);
    yield* this.poseTo({ tailAngle: this.look.tailCock + 0.7 }, 0.25);
    // Bouts of wagging, every other one with the tail fanned wide.
    for (let i = 0; i < 4; i++) {
      yield* this.swingTail(4, { fan: i % 2 ? 1 : 0.25 });
      yield* this.wait(rand(0.3, 0.7));
    }
    yield* this.relax();
  }
}

export class BewicksWren extends Thryomanes {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Thryomanes bewickii',
    common: 'Bewick’s Wren',
    note: 'Brown above and gray-white below, with a bold white eyebrow and a long tail with small white corners. Lives all year in thickets, shrubby edges and open woods at low elevations. Usually alone outside the breeding season.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'jeeet (a harsh, buzzy note)',
    song: 'a loud, melodious, bubbly warble (a little like a Song Sparrow’s)',
    // Common all year at low elevations in western Washington (BirdWeb).
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  protected override songBursts = 2;

  static override look: Partial<Look> = {
    length: 0.13,
    tailLength: 0.75,
    tailCorners: '#f4f1ea',
    bigInsects: true,
    tailCock: 0.5,
    beakLength: 0.8,
    body: '#7a6048',
    belly: '#d6d0c4',
    head: '#6f573f',
    eyeLine: '#f4f1ea',
    wing: '#6a523c',
    tail: '#5a4632',
    beak: '#4a4038',
    legs: '#7a6a5a',
  };
}

// ================================================================= Regulidae

export abstract class Regulidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Regulidae',
    common: 'Kinglets',
    note: 'Among the smallest songbirds in North America. They are hardly ever still as they feed at the ends of branches, and flick their wings again and again.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 6, power: 0.55, agility: 0.9, braking: 0.7, hover: 0.5, flapRate: 28, flapDuty: 0.6, cyclePeriod: 0.3 };
  static override ecology: Partial<Ecology> = { flockSize: 6, perches: ['twig', 'branch'], posture: 0.2 };
  static override look: Partial<Look> = { build: 0.8, headSize: 1.1, beakShape: 'thin', beakLength: 0.35, tailLength: 0.45 };

  // Kinglets hurry.
  protected override pace = 0.5;
  protected override stops = 7;
  /** Wing flicks between one insect and the next. */
  protected flicks = 1;

  override forage(): Script {
    return this.glean();
  }

  /** From place to place among the leaves, with flicks of the wings at each. */
  *flickWings(): Script {
    for (let i = 0; i < 7; i++) {
      yield* this.hopOn();
      yield* this.flickWing(this.flicks);
      yield* this.wait(rand(0.2, 0.5));
    }
    yield* this.relax();
  }

  /** On to another place among the leaves, a hop from here; from anywhere else, to a perch where it feeds. */
  private *hopOn(): Script {
    for (let k = 0; k < 40 && !this.airborne; k++) {
      const to = { x: this.pos.x + rand(-1.5, 1.5) * this.size, y: this.pos.y + rand(-0.8, 0.8) * this.size };
      if (Math.hypot(to.x - this.pos.x, to.y - this.pos.y) < this.size * 0.6 || to.y < 2 || !this.worksAt(to) || !this.inBox(to) || !this.clearOf(to)) continue;
      this.claim = to;
      return yield* this.clamber(to, true);
    }
    yield* this.toPerchWhere((q) => this.worksAt(q) && Math.hypot(q.x - this.pos.x, q.y - this.pos.y) > this.size * 0.6, ['twig', 'bough', 'branch', 'roost']);
  }

  /** A tiny insect, gone at once. */
  protected override *tossDown(): Script {
    yield* this.wait(0.15);
    this.hold(null);
  }

  protected override *betweenBites(): Script {
    yield* this.flickWing(this.flicks);
    yield* super.betweenBites();
  }
}

export abstract class Regulus extends Regulidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Regulus',
    common: 'Crowned kinglets',
    note: 'Olive and gray, with a patch of bright color on the crown. The name means “little king.”',
  };

  static override look: Partial<Look> = { wingBar: '#f4f1ea', beak: '#222222', legs: '#4a4038' };
}

export class GoldenCrownedKinglet extends Regulus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Regulus satrapa',
    common: 'Golden-crowned Kinglet',
    note: 'Olive above, gray below, with a black-bordered yellow crown, a white eyebrow, and a dark eye line. Resident in the conifers of the Miller Peninsula, often in winter flocks with chickadees and creepers. Heard before seen.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'tsee-tsee-tsee (extremely high and thin)',
    song: 'tsee tsee tsee, then a short chattering jumble',
    presence: [3, 3, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3],
  };

  static override behaviors: BehaviorTable<GoldenCrownedKinglet> = {
    sing: {
      label: 'Sing',
      cue: 'The song is a series of thin, wiry, rising notes that ends in a rapid, tumbling chatter.',
    },
    forage: {
      eats: 'treeBugs',
      label: 'Hop and hang at the twig tips',
      cue: 'Hops along the twigs and often hangs upside down from the tips to pick tiny insects and their eggs from the undersides of needles. Now and then it hovers for a moment to reach one.',
    },
    flickWings: {
      label: 'Flick the wings',
      cue: 'Flicks its wings open and shut in quick flutters as it hops through the twigs.',
    },
    feedTogether: {
      eats: 'treeBugs',
      label: 'Feed together',
      cue: 'Small winter flocks work through the trees together, mostly conifers, hopping, hanging from twig tips and now and then hovering for tiny insects. They keep up high, thin calls, often with chickadees.',
      feeding: true,
      flock: true,
    },
  };

  protected override hovers = 0.15;
  protected override piecesEach = 1;
  protected override hangs = 0.5;

  /** Alone it keeps to the fir. */
  protected override worksAt(feet: Vec): boolean {
    return super.worksAt(feet) && (!!this.flock?.on || feet.x < STAGE.width / 2);
  }

  /** With every place taken by its flock it waits for one. */
  protected override *nextInsect(): Script<boolean> {
    return yield* this.orWait(() => super.nextInsect());
  }

  /** From tree to tree, off the needles and leaves. */
  override *feedTogether(): Script {
    yield* this.treeToTree(() => this.nextInsect());
  }

  static override look: Partial<Look> = {
    length: 0.09,
    body: '#8f9a5a',
    belly: '#d8d8c8',
    // A white face: above the eye line it is the eyebrow [BW].
    head: '#ecebe0',
    cap: '#f0b429',
    eyeLine: '#16181a',
    wing: '#6e7448',
    tail: '#6b6f4a',
  };
  static override variants: Variants = {
    // Female: the crown stripe is all yellow, with no orange center.
    female: { cap: '#f2d23a' },
  };
}

export class RubyCrownedKinglet extends Regulus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Corthylio calendula',
    common: 'Ruby-crowned Kinglet',
    note: 'Plain olive with a bold broken white eye-ring and a dark bar behind the white wingbar. The red crown is almost always hidden and shows only when a male is excited. Winters in thickets at Discovery Bay and the Miller Peninsula, and passes through in spring and fall.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 1,
    habitat: 'yard',
    perches: ['twig', 'shrub'],
    call: 'je-dit (a dry, scolding chatter)',
    song: 'a thin start, then a long, rich, rolling tumble of notes',
    presence: [2, 2, 2, 2, 2, 0, 0, 1, 2, 3, 2, 2],
  };

  protected override hovers = 0.5;
  protected override hangs = 0.1;
  protected override sallies = 0.05;
  protected override flicks = 3;

  static override look: Partial<Look> = {
    length: 0.1,
    // The red lies hidden until he raises it [AU, BW].
    crest: 'peak',
    capHides: true,
    body: '#8c9462',
    belly: '#d9d6bc',
    head: '#8c9462',
    cap: '#c0242c',
    eyeRing: '#f4f1ea',
    wing: '#6c7250',
    tail: '#686c4c',
  };
  static override variants: Variants = {
    // Female: no red crown patch.
    female: { cap: undefined, crest: 'none' },
  };

  static override behaviors: BehaviorTable<RubyCrownedKinglet> = {
    sing: {
      label: 'Sing',
      cue: 'The song is an excited, jumbled, musical chatter, long and very loud for so tiny a bird.',
    },
    forage: {
      eats: ['leafBugs', 'treeBugs', 'swarm', 'shadeSwarm'],
      label: 'Hover and glean in the leaves',
      cue: 'Flits through twigs and brush, picking tiny insects from the leaves. It often hovers for a moment at a leaf or twig tip, then moves on. It hangs upside down less than the Golden-crowned Kinglet.',
    },
    flickWings: {
      label: 'Flick the wings',
      cue: 'Flicks its wings open and shut again and again as it moves through the twigs. Hutton’s Vireo, which looks similar, flicks much less often.',
    },
    crestFlash: {
      label: 'Flash the red crest',
      cue: 'An excited male raises the red feathers on his crown, facing a rival, a predator or a mate, often leaning forward or crouching and fluttering his wings as he sings. The red is hidden the rest of the time.',
    },
  };

  /** On a limb of the oak, at a rival, who raises his own, or at a female, on the same limb. Picked for a female, she sits there and a male comes. */
  *crestFlash(): Script {
    const hers = this.variant === 'female';
    const [limb] = this.world.habitat.perches.filter((q) => q.kind === 'branch').sort((a, b) => b.x - a.x);
    const [out, , inner] = this.world.seatsOn(limb, this.size * 0.9);
    yield* this.flyTo(inner);
    let there = false, seen = false;
    this.joinedBy(1, function* (b): Script {
      yield* b.flyTo(out);
      b.pose.facing = -1;
      there = true;
      if (hers) yield* b.flashCrown();
      else while (!seen) yield* b.lookAround(0.3);
      if (b.variant !== 'female' && !hers) yield* b.flashCrown();
      there = false;
      for (;;) yield* b.lookAround(1);
    }, { variants: [hers || Math.random() < 0.5 ? 'adult' : 'female'], edge: () => 1 });
    while (!there) yield* this.lookAround(0.3);
    this.pose.facing = 1;
    if (!hers) yield* this.flashCrown();
    seen = true;
    while (there) yield* this.lookAround(0.3);
    yield* this.partyLeaves(undefined, { side: 1 });
    yield* this.relax();
  }

  /** Leaning forward in a half crouch, the red up and the wings fluttering, singing [AU, EDW, ADW-R]. */
  protected *flashCrown(): Script {
    const rest = this.restingPose();
    yield* this.poseTo({ crest: 1, crouch: 0.5, pitch: rest.pitch - 0.3, neck: 0.8, head: -0.1 }, 0.2);
    this.say(`♪ ${this.ecology.song}`, 2.4);
    for (let i = 0; i < 9; i++) {
      this.pose.beakOpen = i % 2 ? 0.2 : 1;
      yield* this.flickWing(2);
      yield* this.wait(0.06);
    }
    yield* this.poseTo({ crest: 0, beakOpen: 0 }, 0.25);
    yield* this.relax();
  }
}

// ================================================================= Turdidae

export abstract class Ixoreus extends Turdidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Ixoreus',
    common: 'Varied thrush',
    note: 'One species. A thrush of dark damp conifer forest that comes down into yards in winter.',
  };

  static override look: Partial<Look> = { tailLength: 0.5 };

  static override behaviors: BehaviorTable<Ixoreus> = {
    longWhistle: {
      label: 'Sing the long whistle',
      cue: 'One long, eerie, buzzing whistle that swells and fades away, a pause, then another at a different pitch. The bird keeps still on its perch while it sings, most often at dawn, at dusk and after rain, and is heard far more often than seen.',
    },
    forage: {
      eats: 'litterBugs',
      label: 'Toss the leaf litter',
      cue: 'Springs forward, grabs a billful of dead leaves and hops back in the same moment, scattering them. It stands still for an instant, then searches the bared ground for insects, and starts again.',
    },
    feedTogether: {
      eats: 'berries',
      feeding: true,
      flock: true,
      label: 'Gather at the berries',
      cue: 'In fall and winter a loose flock gathers where there is fruit. Each bird picks berries among the twigs for itself, then sits on a perch nearby.',
    },
  };

  override forage(): Script {
    return this.leafToss();
  }

  /** The sequence Rathbun saw many times in western Washington [BENT p. 90] (research/birds/turdidae.md); the distances are ours. */
  *leafToss(): Script {
    yield* this.travelTo(this.foodSpot(4));
    for (let i = 0; i < 4; i++) {
      yield* this.moveOnGround(this.foodSpot(4).x, 0.8);
      const hop = () => this.moveOnGround(this.pos.x + this.pose.facing * this.size * 0.45, 1.3, false, 'hop');
      yield* hop();
      yield* this.flipLeaves(6, 0.5);
      yield* this.poseTo({ pitch: this.restingPose().pitch, neck: 0.9, head: -0.3 }, 0.1);
      yield* this.wait(rand(0.4, 0.7));
      // Up to the bared spot, and over it.
      yield* hop();
      yield* this.poseTo({ neck: 0.3, head: -0.9 }, 0.12);
      yield* this.wait(rand(0.3, 0.5));
      yield* this.peck(1);
    }
    yield* this.relax();
  }

  *longWhistle(): Script {
    yield* this.toPerch(['treetop', 'branch'], 'far');
    const rest = this.restingPose();
    yield* this.poseTo({ pitch: rest.pitch + 0.2, neck: 1.25, head: 0.5 }, 0.3);
    for (let note = 0; note < 3; note++) {
      this.say(['♪ eeeeeee…', '♪ uuuuuuu… (lower)', '♪ iiiiiii… (higher)'][note], 2.8);
      yield* this.poseTo({ beakOpen: 0.6 }, 0.1);
      yield* this.wait(2.6);
      yield* this.poseTo({ beakOpen: 0 }, 0.1);
      yield* this.wait(1.4);
    }
    yield* this.relax();
  }
}

export class VariedThrush extends Ixoreus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Ixoreus naevius',
    common: 'Varied Thrush',
    note: 'Like a robin dressed in slate and orange, with a black breast band, an orange eyebrow and orange wing bars. Regular in Miller Peninsula yards from October to March, usually under shrubs or at the edge of the forest. Mostly alone or in pairs, but in fall and winter loose flocks gather where there is fruit or acorns. Breeds higher in the Olympics.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    // Two or three to ten together in oak groves [BENT p. 94], eight at one bush [BENT p. 100]; loose [BOW], the spacing ours.
    flockSize: 8, flockSpacing: 2,
    perches: ['branch', 'shrub', 'post'],
    call: 'chup (soft and low)',
    song: 'one long, eerie, buzzy whistle, then a pause, then another',
    presence: [3, 3, 2, 1, 1, 1, 1, 1, 1, 2, 3, 3],
  };

  static override look: Partial<Look> = {
    length: 0.25,
    body: '#4a5668',
    belly: '#d37a2e',
    breast: '#d37a2e',
    band: '#1d2024',
    head: '#4a5668',
    eyeLine: '#d37a2e',
    wing: '#3a4350',
    wingBar: '#d9a05a',
    tail: '#3a4350',
    beak: '#222222',
    legs: '#a8825f',
  };
  static override variants: Variants = {
    // Female: brown above instead of slate, with a paler orange breast and a faint breast band.
    female: { body: '#6a6252', head: '#6a6252', wing: '#5a5244', tail: '#5a5244', band: '#7a705e', breast: '#d8955a', belly: '#d8955a', eyeLine: '#d8955a' },
  };
}

export abstract class Catharus extends Turdidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Catharus',
    common: 'Spotted thrushes',
    note: 'Brown above and spotted below, shy, with flute-like songs among the finest of any North American bird. They feed on the forest floor and freeze when watched.',
  };

  static override ecology: Partial<Ecology> = { perches: ['shrub', 'branch'], gait: 'hop', groundSpeed: 7, posture: 0.4 };
  static override look: Partial<Look> = { length: 0.17, build: 0.55, legLength: 0.2, tailLength: 0.5, beakLength: 0.5 };

  static override behaviors: BehaviorTable<Catharus> = {
    forage: {
      eats: 'litterBugs',
      label: 'Hop and freeze',
      cue: 'Takes several quick hops over the leaf litter, then stands upright and still for a few seconds, looking, before it goes on. It picks insects off the ground.',
    },
  };

  /** Share of its stops where it throws a leaf aside to look under it. */
  protected throwsLeaf = 0;

  override forage(): Script {
    return this.hopFreeze();
  }

  *hopFreeze(): Script {
    yield* this.toGround(10);
    for (let i = 0; i < 3; i++) {
      yield* this.moveOnGround(this.foodSpot(5).x, 0.8);
      yield* this.poseTo({ pitch: 0.55, neck: 1.2 }, 0.1);
      yield* this.wait(rand(1.5, 2.5));
      yield* this.relax(0.1);
      if (Math.random() < this.throwsLeaf) {
        yield* this.flipLeaves(2);
        yield* this.poseTo({ neck: 0.3, head: -0.9 }, 0.1);
        yield* this.wait(rand(0.5, 0.9));
      }
      yield* this.peck(1);
    }
    yield* this.relax();
  }
}

export class SwainsonsThrush extends Catharus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Catharus ustulatus',
    common: 'Swainson’s Thrush',
    note: 'Olive-brown above, buffy spotted breast, and a buff eye-ring that gives a “spectacled” look. Summer breeder in the shady Miller Peninsula woods and thickets from May to September. The song is heard far more often than the bird is seen.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'whit (a liquid, drip-like note)',
    song: 'whip-poor-will-a-will-a-zee-zee (a flute-like phrase spiraling upward)',
    presence: [0, 0, 0, 0, 2, 3, 3, 3, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    body: '#7a6a52',
    belly: '#e9e2d3',
    breast: '#d8c8a0',
    head: '#7a6a52',
    spots: '#6a5a44',
    eyeRing: '#e6d6a8',
    wing: '#76664e',
    tail: '#76664e',
    beak: '#b0987a',
    legs: '#b69a80',
  };

  static override flight: Partial<FlightProfile> = { hover: 0.35 };

  static override behaviors: BehaviorTable<SwainsonsThrush> = {
    spiralSong: {
      label: 'Sing the rising spiral',
      cue: 'Sings from inside the cover. Each phrase starts low and climbs in a spiral of flutelike notes, getting thinner toward the top. Every phrase starts on about the same pitch, about one every six seconds, and it goes on well into dusk.',
    },
    forage: {
      eats: ['litterBugs', 'leafBugs'],
      label: 'Hop and freeze',
      cue: 'Hops or runs a little way over the shady ground, then stops and draws itself up tall to look, as a robin does. It takes insects from the leaf litter, but feeds in trees and shrubs more than other brown thrushes, often hovering to pick an insect off a leaf.',
    },
  };

  // In the trees: short hops along the twigs, and hovers at leaves [AAB-LH, AU, BW] (research/birds/turdidae.md); the shares are ours.
  protected override hovers = 0.6;
  protected override stops = 3;
  protected override pace = 2;

  override forage(): Script {
    const seen = this.takeLead() && this.meal?.kind;
    if (seen ? seen === 'litterBugs' : Math.random() < 0.5) {
      this.feedOn('litterBugs');
      return this.hopFreeze();
    }
    this.feedOn('leafBugs');
    return this.glean();
  }

  /** Two phrases, about six seconds from one to the next [BENT p. 184]. */
  *spiralSong(): Script {
    // In among the leaves of the oak, with leaves on both sides, not on top of the bush.
    yield* this.toPerchWhere((q) => [-0.5, 0.5].every((d) => this.world.leafy(q.x + d * this.size, q.y + 0.4 * this.size)), ['roost', 'branch', 'twig']);
    yield* this.poseTo({ pitch: this.restingPose().pitch + 0.1, neck: 1.1, head: 0.25 }, 0.2);
    for (let phrase = 0; phrase < 2; phrase++) {
      this.say(`♪ ${this.ecology.song}`, 2.4);
      for (let note = 0; note < 8; note++) {
        yield* this.poseTo({ beakOpen: 1 }, 0.15);
        yield* this.poseTo({ beakOpen: 0.2 }, 0.1);
      }
      yield* this.poseTo({ beakOpen: 0 }, 0.1);
      if (!phrase) yield* this.wait(3.9);
    }
    yield* this.relax();
  }
}

export class HermitThrush extends Catharus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Catharus guttatus',
    common: 'Hermit Thrush',
    note: 'Plain brown with a reddish tail, a bold eye-ring and a spotted breast. A few winter in thickets at Discovery Bay and on the Miller Peninsula, and more pass through in spring and fall. It does not sing here in winter.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'chup (low, dry)',
    song: 'a clear flute note, then a rising and falling spiral on different pitches',
    presence: [1, 1, 1, 2, 1, 0, 0, 0, 1, 2, 2, 1],
  };

  static override look: Partial<Look> = {
    body: '#7d6650',
    belly: '#ece6da',
    breast: '#e2d6c0',
    head: '#7d6650',
    spots: '#5b4a3a',
    eyeRing: '#f1eadb',
    wing: '#725e49',
    tail: '#9a4b2a',
    beak: '#a08a6e',
    legs: '#b8a088',
  };

  static override behaviors: BehaviorTable<HermitThrush> = {
    tailRaise: {
      label: 'Raise and lower the tail',
      cue: 'Flicks its wings, jerks its tail up and lets it sink slowly, often with a low chuck. It does this when it lands or is uneasy, and other brown thrushes seldom do. The reddish tail confirms it.',
    },
    patLeaves: {
      eats: 'litterBugs',
      feeding: true,
      label: 'Pat the leaves',
      cue: 'Stands on the leaf litter and pats it rapidly with one foot, moves a few steps and pats again, then dashes at an insect it has stirred up.',
    },
    forage: {
      eats: 'litterBugs',
      label: 'Hop and freeze',
      cue: 'Takes several quick hops over the leaf litter, then stands upright and still for a few seconds, looking, before it goes on. It picks insects off the ground, or grabs a dead leaf in its bill, flings it aside and stares at the spot underneath.',
    },
  };

  protected override throwsLeaf = 0.6;

  /** One to three seconds of it in a place, the tail down as the foot goes up [CHAT74, THURBER] (research/birds/turdidae.md). */
  *patLeaves(): Script {
    yield* this.travelTo(this.foodSpot(4));
    for (let i = 0; i < 3; i++) {
      if (i) yield* this.moveOnGround(this.foodSpot(2).x, 0.6);
      yield* this.poseTo({ pitch: this.restingPose().pitch - 0.1, neck: 0.5, head: -0.6 }, 0.15);
      yield* this.trembleFoot(rand(1, 2), { reach: -0.3, tail: 0.15 });
      yield* this.wait(0.2);
    }
    yield* this.moveOnGround(this.foodSpot(3).x, 1.8);
    yield* this.peck(1);
    yield* this.relax();
  }

  *tailRaise(): Script {
    yield* this.settle();
    for (let i = 0; i < 2; i++) {
      yield* this.flickWing(2);
      yield* this.poseTo({ tailAngle: 0.9, pitch: this.restingPose().pitch + 0.1 }, 0.1);
      this.say('chup', 1);
      yield* this.wait(0.4);
      yield* this.poseTo({ tailAngle: this.look.tailCock }, 2.2);
      yield* this.wait(0.4);
    }
    yield* this.relax();
  }
}

// ============================================================= Bombycillidae

/** A berry going back and forth between two waxwings: the place, its middle and how high it is at each x; the pair, the one that brought it first, and their flock (null out of one); who has it; how many more times it changes bills (-1 once it is eaten); who leans in now; and when they give up. */
interface BerryPass {
  at: { x: number; top: (x: number) => number };
  pair: Bombycillidae[];
  flock: Bombycillidae['flock'];
  has: Bombycillidae;
  left: number;
  leaning: Set<Bombycillidae>;
  until: number;
}

export abstract class Bombycillidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Bombycillidae',
    common: 'Waxwings',
    note: 'Sleek, crested, berry-eating flock birds. They live on fruit most of the year and turn to flying insects in summer.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, agility: 0.6, flapRate: 14, flapDuty: 0.9, cyclePeriod: 0.6, hover: 0.3 };
  static override ecology: Partial<Ecology> = { flockSize: 15, perches: ['treetop', 'branch', 'shrub'], posture: 0.4 };
  static override look: Partial<Look> = { build: 0.65, headSize: 1.05, crest: 'pointed', beakShape: 'cone', beakLength: 0.4, tailLength: 0.45 };

  static override behaviors: BehaviorTable<Bombycillidae> = {
    forage: {
      eats: 'berries',
      label: 'Pass a berry',
      cue: 'Two birds, usually a courting pair, pass a berry back and forth. Each takes it, makes one small hop sideways, pauses, then hops back and offers it again, often several times, until one swallows it, usually the female. Now and then a berry goes along a whole row.',
    },
    flycatch: {
      eats: 'swarm',
      label: 'Flycatch from a treetop',
      feeding: true,
      cue: 'Sits on an exposed treetop, often a dead one, darts out after a flying insect and returns to a perch. In summer several often do this together, most often over water. The crest tells it from a flycatcher.',
    },
    feedTogether: {
      eats: 'berries',
      label: 'Strip a fruiting tree together',
      cue: 'The flock drops into a fruiting tree or shrub all at once. Each bird plucks berries one at a time and swallows them whole, usually perched on a twig, sometimes in a brief hover just below a bunch. Between bouts they sit quiet in rows on bare branches, then come back, and in the end the flock lifts off together.',
      feeding: true,
      flock: true,
      weight: 2,
    },
    sing: {
      label: 'Trill and hiss',
      cue: 'It has no true song. What you hear are very high, thin trills and hisses, given perched and in flight. A feeding flock keeps up a soft, hissing chatter.',
    },
    call: { cue: 'High trills and a thin, lisping “tseee”, given perched and in flight. With no true song, these are what you hear all year.', label: 'Call', weight: 3 },
    lineUp: {
      label: 'Sit shoulder to shoulder',
      cue: 'Between feeding bouts the flock perches close together in a row along a bare branch, sleek and upright, giving thin, high trills.',
      flock: true,
    },
  };

  protected override rowsDeep = 3;

  override forage(): Script {
    return this.berryPass();
  }

  /**
   * Berries of the shrub, leaning down to each from the twig (BENT), with a share picked in a short hover from below: mostly it
   * is perched (research/birds/bombycillidae.md: AAB-LH).
   */
  private *pickBerries(count: number): Script {
    this.feedOn('berries');
    for (let i = 0; i < count; i++) {
      const reach = this.berryReach();
      if (!reach) return;
      yield* this.swallowFruit(reach, 1, { hover: 0.2, ok: this.roomToEat });
      // In a flock what it had is there again for the next: a shrub holds many more than are drawn, and a flock would strip it.
      if (this.flock?.on) this.world.restore(this);
    }
  }

  /** Its feet among the leaves, off the ground, with as much room as pieceInReach asks for: with none there, it looks further. */
  private roomToEat = (_: Vec, feet: Vec) => this.world.leafy(feet.x, feet.y) && feet.y > this.size * 0.5 && this.inBox(feet) && this.clearOf(feet, 0.3);

  /** How it can reach a berry from a place that is `ok` now: leaning down to it, or else out. */
  private berryReach(ok = this.roomToEat): Partial<NumericPose> | undefined {
    return [{ pitch: -0.25, neck: 0, head: -0.7 }, this.leanOut].find((r) => this.pieceInReach(r, false, undefined, [ok]));
  }

  /** Plucks a berry and holds on to it, in a crowd from any place that is free. False if there is none. */
  private *fetchBerry(): Script<boolean> {
    this.feedOn('berries');
    const any = () => true;
    const reach = this.berryReach() ?? this.berryReach(any);
    const berry = reach && this.pieceInReach(reach, false, undefined, [this.roomToEat, any]);
    if (!berry) return false;
    yield* this.reachFor(berry, reach, { hold: Infinity });
    yield* this.relax(0.2);
    return true;
  }

  /**
   * As many as have room come down on the shrub at once and swallow a few berries each, then fly up to sit quiet in rows on
   * bare limbs while others eat, and come back (BENT); in the end the whole flock goes up into the tree together.
   */
  override *feedTogether(): Script {
    const f = this.flock;
    if (!f) return yield* this.pickBerries(3);
    // The shrub, the fence and the oak's low limbs.
    if (f.birds[0] === this) f.moveTo(62);
    yield* this.wait(this.stagger * 1.5 + 0.05);
    this.say(this.ecology.call, 1.2);
    const end = this.world.time + 18;
    const before = this.taken;
    const hungry = () => this.world.time < end || (this.taken < before + 2 && this.world.time < end + 14);
    let seated = false;
    while (hungry()) {
      const had = this.taken;
      yield* this.pickBerries(3);
      const ate = this.taken > had;
      if (ate || !seated) yield* this.flyTo((this.claim = this.bareSeat()), { ease: true });
      seated = true;
      yield* this.wait(ate ? rand(1, 2) : rand(0.3, 0.8));
    }
    yield* this.regroup(() => this.lookAround(0.3));
    const next = f.seat(this.me, ['roost', 'branch', 'twig'], 5, this.size * 0.42);
    yield* this.flyTo(next ?? this.findPerch(undefined, 'near') ?? this.clearSpot(this.pos.x, 8), { ease: true });
    yield* this.relax();
  }

  /** The nearest free seat in the flock's room on a bare limb or the fence, close by the next bird, or else some other perch. */
  private bareSeat(): Vec {
    const gap = this.size * 0.35;
    const far = (s: Vec) => Math.hypot(s.x - this.pos.x, s.y - this.pos.y);
    return this.world.habitat.perches
      .filter((q) => ['branch', 'twig', 'post'].includes(q.kind))
      .flatMap((q) => this.world.seatsOn(q, gap))
      .filter((s) => this.inBox(s) && this.clearOf(s, 0.33))
      .sort((a, b) => far(a) - far(b))[0] ?? this.findPerch(undefined, 'near') ?? this.pos;
  }

  /**
   * He takes a berry to another on the fence rail or the top of the shrub, and the two pass it back and forth, bill to bill. Whoever has it turns
   * away, hops one small step aside, stands erect about a second, hops back and offers it (BENT, BN, TW1). After an odd
   * number of passes she has it, and eats it: how it usually ends (AAB-LH). In a flock the other is a flockmate with
   * nothing to do; with none free, or no room, he eats the berry himself.
   */
  *berryPass(): Script {
    if (!(yield* this.orWait(() => this.fetchBerry(), 8))) return yield* this.relax();
    const free = () => {
      // Whoever joins him may be sitting there already.
      const [mate] = this.standingBy;
      return this.flock && !mate ? undefined : this.passPlaces.find((at) => ([1, -1] as const).every((s) => ((q) => this.inBox(q) && this.clearOf(q, 0.35, undefined, mate))(this.besideMate(at, s))));
    };
    for (let t = 0; t < 6 && !free(); t += 0.3) yield* this.wait(0.3);
    const at = free();
    if (!at) return yield* this.tossDown();
    const side: 1 | -1 = this.pos.x < at.x ? 1 : -1;
    this.claim = this.besideMate(at, side);
    const pass: BerryPass = { at, pair: [this], flock: this.flock, has: this, left: Math.random() < 0.8 ? 5 : Math.random() < 0.5 ? 4 : 6, leaning: new Set(), until: this.world.time + 40 };
    pass.pair.push(...this.joinedBy(1, (b) => b.passBerry(-side as 1 | -1, pass), { variants: ['adult'], edge: () => side }));
    yield* this.passBerry(side, pass);
    if (!pass.flock) yield* this.partyLeaves();
    yield* this.relax();
  }

  /** Leaning out to a berry or to its mate's bill. */
  private get leanOut() {
    return { neck: 1.5, head: 0.35, pitch: this.restingPose().pitch - 0.25 };
  }

  /** Where two can pass a berry: on the top rail of the fence, or over the crown of the shrub. */
  private get passPlaces(): BerryPass['at'][] {
    const { props, foliage, perches } = this.world.habitat;
    const rail = props.filter((o) => o.kind === 'rail').sort((a, b) => b.y - a.y)[0];
    const top = perches.find((q) => q.kind === 'shrub');
    const crown = top && foliage.find((c) => Math.abs(c.x - top.x) < 1 && Math.abs(c.y + c.r - top.y) < 1);
    return [...(rail ? [{ x: rail.x, top: () => rail.y + rail.h }] : []), ...(crown ? [{ x: crown.x, top: (x: number) => crown.y - 0.1 + Math.sqrt(crown.r ** 2 - (x - crown.x) ** 2) }] : [])];
  }

  /** Where it stands for its bill, leaning out, to be in the middle of the place, a berry's width from the mate's; `side` is the way it faces. `aside`: a hop farther out. */
  private besideMate(at: BerryPass['at'], side: 1 | -1, aside = 0): Vec {
    const tip = this.billWith({ ...this.leanOut, facing: 1, rotation: 0 }, { x: 0, y: 0 }, true);
    const x = at.x - side * (tip.x + 0.12 + aside * this.size * 0.17);
    return { x, y: at.top(x) };
  }

  /** One bird's part in passing a berry, on the side of the place where it faces `side`. */
  private *passBerry(side: 1 | -1, pass: BerryPass): Script {
    const [him] = pass.pair;
    const mate = () => pass.pair.find((b) => b !== this)!;
    // With the flock turned off, its partner is gone.
    const on = () => pass.left >= 0 && this.flock === pass.flock && him.current === this.current && this.world.time < pass.until;
    const home = this.besideMate(pass.at, side);
    yield* this.flyTo((this.claim = home), { ease: true });
    while (on()) {
      this.pose.facing = side;
      yield* this.poseTo({ ...this.restingPose(), crest: 0.8 }, 0.15);
      while (on() && (pass.has === this ? mate().airborne : !pass.leaning.has(mate()))) yield* this.wait(0.05);
      if (!on()) break;
      // Both lean in, and the berry changes bills.
      pass.leaning.add(this);
      yield* this.poseTo(this.leanOut, 0.3);
      while (on() && !pass.leaning.has(mate())) yield* this.wait(0.05);
      const gives = pass.has === this;
      yield* this.wait(gives ? 0.45 : 0.6);
      if (gives && on()) {
        mate().hold(this.pose.carry);
        this.hold(null);
        pass.has = mate();
        pass.left--;
      }
      yield* this.wait(gives ? 0.3 : 0.1);
      pass.leaning.delete(this);
      yield* this.poseTo(this.restingPose(), 0.2);
      if (gives || pass.has !== this) continue;
      // Turns away and hops aside with it, stands erect a moment, and hops back to offer it, or eats it.
      this.pose.facing = -side as 1 | -1;
      yield* this.clamber(this.besideMate(pass.at, side, 1));
      const rest = this.restingPose();
      yield* this.poseTo({ pitch: rest.pitch + 0.2, neck: rest.neck + 0.15 }, 0.15);
      yield* this.wait(rand(0.8, 1.1));
      if (!pass.left) {
        yield* this.tossDown();
        pass.left = -1;
      } else {
        yield* this.clamber(home);
      }
    }
    yield* this.tossDown();
    yield* this.relax();
  }

  *flycatch(): Script {
    // A bare treetop where one is free.
    yield* this.toPerchWhere(() => true, ['treetop'], () => this.toPerch(['branch']));
    for (let i = 0; i < 3; i++) {
      const perch = { ...this.pos };
      const dir = perch.x > 60 ? -1 : 1;
      const bug = this.preySpot({ x: clamp(perch.x + dir * rand(8, 18), 4, 96), y: clamp(perch.y + rand(-2, 5), 4, 50) });
      yield* this.lookAround(rand(0.8, 1.6));
      yield* this.strikeAt(bug, { speed: 1.2, hold: 0.5 });
      this.say('snap!', 0.5);
      yield* this.flyTo(perch);
      yield* this.relax(0.15);
    }
  }

  /** A tight row on a branch, sleek and upright, trilling now and then. */
  *lineUp(): Script {
    if (!(yield* this.perchInRows(['branch', 'treetop', 'twig'], 4, 0.42))) return yield* this.relax();
    const rest = this.restingPose();
    yield* this.poseTo({ pitch: rest.pitch + 0.25, neck: rest.neck + 0.1 }, 0.3);
    for (let i = 0; i < 3; i++) {
      yield* this.wait(rand(2, 4));
      this.say(this.ecology.call, 1);
    }
    yield* this.relax();
  }
}

export abstract class Bombycilla extends Bombycillidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Bombycilla',
    common: 'Waxwings',
    note: 'Named for the red, waxy tips on the wing feathers. Three species worldwide.',
  };
}

export class CedarWaxwing extends Bombycilla {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Bombycilla cedrorum',
    common: 'Cedar Waxwing',
    note: 'Silky brown with a pale yellow belly, a black mask, a crest, and a yellow tail band. The waxy red wing tips are small and show only up close. Flocks move through Gardiner and the Miller Peninsula yards, most often from May to October, to strip berries and take insects over water. Almost always in flocks, which descend on fruiting trees together and strip them quickly. Flocks are largest in fall and winter, into the thousands.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    call: 'sreee (a high, thin, trilled hiss)',
    presence: [1, 1, 1, 2, 2, 3, 3, 3, 3, 2, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.17,
    body: '#a58a68',
    belly: '#e8dca0',
    breast: '#b79a74',
    head: '#a58a68',
    cap: '#a58a68',
    throat: '#2a2420',
    eyeLine: '#16181a',
    wing: '#8a8e92',
    // Two red dots near the end of the folded wing, the waxy tips of its inner flight feathers (BENT); the wing's own color round them.
    wingTip: '#8a8e92',
    wingTipSpots: '#d2342a',
    tail: '#7a7d80',
    tailBand: '#f0cf3a',
    beak: '#222222',
    legs: '#2a2420',
  };
  static override variants: Variants = {
    // Juvenile: grayer, with blurry streaks on the breast and belly and a smaller mask.
    juvenile: { body: '#9a8e7e', breast: '#b0a490', belly: '#e0d8c0', spots: '#8a7a68', throat: undefined },
  };
}

// ================================================================ Vireonidae

export abstract class Vireonidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Vireonidae',
    common: 'Vireos',
    note: 'Thick-billed, thick-headed, rather deliberate leaf-gleaners. Where warblers and kinglets are quick, vireos stop to look before reaching.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 7, agility: 0.6, flapRate: 16, flapDuty: 0.7, cyclePeriod: 0.5, hover: 0.7 };
  static override ecology: Partial<Ecology> = { perches: ['branch', 'twig'], posture: 0.25 };
  static override look: Partial<Look> = { build: 0.65, headSize: 1.1, beakShape: 'cone', beakLength: 0.45, tailLength: 0.45 };

  // Slow and deliberate, and at twig tips it hangs now and then [BW, AUMAG, AAB-LH].
  protected override pace = 2;
  protected override stops = 5;
  protected override hangs = 0.1;

  override forage(): Script {
    return this.glean();
  }

  /** Looks about before it moves on. */
  protected override *betweenBites(): Script {
    yield* this.lookAround(rand(0.4, 0.8) * this.pace);
  }
}

export abstract class Vireo extends Vireonidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Vireo',
    common: 'Vireos',
    note: 'The one large genus in the family: most are olive or gray above, plain below, and sing the same short phrase over and over.',
  };
}

export class HuttonsVireo extends Vireo {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Vireo huttoni',
    common: 'Hutton’s Vireo',
    note: 'Looks like a Ruby-crowned Kinglet, but it is bigger and slower, with a thicker bill, blue-gray legs and no black bar behind the white wing bar. It flicks its wings much less often. Resident but scarce on the Miller Peninsula, in mossy oak and fir at the forest edge; most often found by its repeated song in late winter.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    perches: ['twig', 'branch', 'shrub'],
    call: 'a nasal, rising rah-weeee',
    song: 'zu-wee, zu-wee, zu-wee (monotonous, repeated)',
    presence: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
  };

  static override behaviors: BehaviorTable<HuttonsVireo> = {
    sing: {
      label: 'Sing',
      cue: 'Sings one two-part phrase over and over, sliding up or down, starting in late winter. In the breeding season it hardly stops.',
    },
    forage: {
      eats: ['leafBugs', 'treeBugs'],
      label: 'Peer and glean',
      cue: 'Hops from twig to twig, pausing to peer about and look under leaves, then picks off a caterpillar or beetle. Often it hovers for a moment to reach one. It is less restless than a kinglet.',
    },
  };

  protected override hovers = 0.35;

  static override look: Partial<Look> = {
    length: 0.125,
    body: '#8a9068',
    belly: '#d6d3b8',
    head: '#8a8f78',
    eyeRing: '#f4f1ea',
    wing: '#6d7058',
    wingBar: '#f4f1ea',
    tail: '#6a6e5a',
    beak: '#6b727a',
    legs: '#6f8696',
  };
}

export class WarblingVireo extends Vireo {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Vireo gilvus',
    common: 'Warbling Vireo',
    note: 'A plain, gray-olive bird with a pale eyebrow and no wingbars, easy to overlook. Summer visitor to the deciduous trees at Discovery Bay and the Miller Peninsula from May to August, where it is heard far more often than seen.',
  };

  static override ecology: Partial<Ecology> = {
    habitat: 'yard',
    perches: ['branch', 'treetop'],
    call: 'a nasal, wheezy ehh',
    song: 'a rich, running warble that rises to a note at the end',
    presence: [0, 0, 0, 0, 2, 3, 3, 3, 1, 0, 0, 0],
  };

  protected override pace = 1.5;
  protected override hovers = 0.4;
  // High among the leaves, not on a bare top [EDW, ABC].
  protected override songPerches: PerchKind[] = ['roost'];

  static override look: Partial<Look> = {
    length: 0.13,
    body: '#8f9378',
    belly: '#efeede',
    head: '#a0a38f',
    wing: '#767963',
    tail: '#727560',
    beak: '#5a6068',
    legs: '#6a7580',
  };

  static override behaviors: BehaviorTable<WarblingVireo> = {
    sing: {
      label: 'Sing',
      cue: 'A long, unhurried run of warbled notes, not short separate phrases like those of other vireos. It comes mostly from high in the leaves of a tall tree, where the bird is easier to hear than to see.',
    },
    forage: {
      eats: 'treeBugs',
      label: 'Search the outer twigs',
      cue: 'Moves along the outer twigs, mostly high in leafy trees, stopping to look around, then picks a caterpillar off a twig or a leaf, often with a brief hover.',
    },
    singWhileGleaning: {
      eats: 'treeBugs',
      label: 'Sing while foraging',
      feeding: true,
      cue: 'Warbles from inside the leaves, often high in a tree, and picks caterpillars off the twigs and leaves between songs. Males even sing on the nest.',
    },
  };

  /** In the leafy tree, up in the crown. */
  protected override worksAt(feet: Vec): boolean {
    return super.worksAt(feet) && feet.x > STAGE.width / 2 && feet.y > 20;
  }

  /** An insect, a song from where it swallowed it, and on to the next. */
  *singWhileGleaning(): Script {
    for (let i = 0; i < 4; i++) {
      if (!(yield* this.nextInsect())) break;
      yield* this.poseTo({ pitch: this.restingPose().pitch + 0.2, neck: 1.2, head: 0.4 }, 0.15);
      this.say(`♪ ${this.ecology.song}`, 2.4);
      yield* trill(this, (to, s) => this.poseTo(to, s), 15);
      yield* this.relax(0.1);
    }
    if (this.airborne) yield* this.toPerch();
    yield* this.relax();
  }
}
