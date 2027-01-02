/**
 * Migrant, winter-visitor and scarce land birds of the yard habitat: sparrows,
 * orioles and meadowlarks, a bunting, shrikes, thrushes, pipits, flycatchers,
 * a hawk, owls and three kinds of landfowl. Their orders and many of their
 * families already exist and are imported; only the missing families (Laniidae,
 * Motacillidae) and genera start here.
 *
 * Presence arrays are what separate them from the resident birds: most are
 * zero for several months, and the winter visitors are zero all summer.
 */
import { clamp, ease, FROM_LIMB, rand, type Bird, type NumericPose, TAU } from '../core/Bird';
import type { BehaviorTable, Ecology, FlightProfile, Item, Look, PerchKind, Script, Taxon, Variants, Vec } from '../core/traits';
import { STAGE, topOf, type HangingNest } from '../core/World';
import { ChestnutBackedChickadee } from './forestbirds';
import { Phasianidae } from './galliformes';
import { AmericanCrow, AmericanRobin, Passerellidae, Passeriformes, RedBreastedNuthatch, Tyrannidae, Turdidae } from './passeriformes';
import { Buteo, Strigidae } from './raptors';
import { Icteridae, Melospiza, Zonotrichia } from './seedeaters';
import { Cardinalidae } from './summerbirds';


// ============================================================ Passerellidae

// ---- Spizella

export abstract class Spizella extends Passerellidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Spizella',
    common: 'Chipping and field sparrows',
    note: 'Small, slim, long-tailed sparrows with a plain gray breast and a thin dark line through the eye. They feed on open ground, picking from the surface.',
  };

  static override ecology: Partial<Ecology> = { perches: ['treetop', 'branch', 'shrub'] };
  static override look: Partial<Look> = { build: 0.5, tailLength: 0.7 };

  static override behaviors: BehaviorTable<Spizella> = {
    topTrill: {
      label: 'Long, dry trill',
      cue: 'From a perch it gives one long, dry, unbroken trill on a single pitch, like a sewing machine, again and again. A Dark-eyed Junco’s trill has more of a ring to it, and a Song Sparrow opens with a few separate notes.',
    },
    forage: {
      label: 'Hop and pick',
      cue: 'Hops busily over open ground near trees, picking insects and small seeds off the surface and soon moving on. It rarely scratches the way a towhee does.',
    },
  };

  // Scratching is "virtually absent" in the genus (research/birds/passerellidae.md [CCB]).
  protected override scratching = 0;
  protected override feedingStops = 6;
  protected override feedsIn = 'open' as const;

  protected override nextStop(): Vec {
    return this.foodSpot(8, 3);
  }

  *topTrill(): Script {
    yield* this.toPerch(['treetop', 'branch'], 'far');
    yield* this.poseTo({ pitch: this.restingPose().pitch + 0.25, neck: 1.2, head: 0.5 }, 0.2);
    this.say(`♪ ${this.ecology.song}`, 3);
    yield* this.poseTo({ beakOpen: 0.7 }, 0.1);
    // One unbroken trill: the bill stays open and the tail shivers instead of pulsing note by note.
    for (let t = 0; t < 2.6; ) {
      t += yield;
      this.pose.tailAngle = this.look.tailCock + 0.06 * Math.sin(t * 60);
    }
    yield* this.poseTo({ beakOpen: 0 }, 0.1);
    yield* this.lookAround(1);
    yield* this.relax();
  }
}

export class ChippingSparrow extends Spizella {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Spizella passerina',
    common: 'Chipping Sparrow',
    note: 'Bright rusty cap, white eyebrow, black eyeline and a clean gray breast. A summer visitor to the Miller Peninsula clearings and Gardiner yards, arriving in late April and gone by September.',
  };

  static override ecology: Partial<Ecology> = {
    // Flocks of 25 to 50 birds (Animal Diversity Web), "several dozen" (All About Birds).
    flockSize: 50,
    call: 'tsip (a thin, dry chip)',
    song: 'a dry, mechanical trill, chi-chi-chi-chi-chi-chi',
    presence: [0, 0, 0, 1, 2, 2, 2, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.14,
    body: '#8a6a4a',
    belly: '#cfcdc8',
    breast: '#c3c1bc',
    head: '#b9b8b3',
    cap: '#b5532a',
    eyeLine: '#161616',
    throat: '#cfcdc8',
    wing: '#7a5a3e',
    wingBar: '#e4dfd4',
    tail: '#6a5a4a',
    beak: '#2a2a2a',
    legs: '#c9a98a',
  };
}

// ---- Zonotrichia (genus in seedeaters.ts)

export class WhiteThroatedSparrow extends Zonotrichia {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Zonotrichia albicollis',
    common: 'White-throated Sparrow',
    note: 'Black and white crown stripes, a yellow spot before the eye and a crisp white throat patch on a gray breast. A scarce winter bird in Gardiner brush piles and weedy edges, usually singly in a flock of juncos and White-crowned Sparrows.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'seep (a thin, sharp note) and a hard chink',
    song: 'poor Sam Peabody Peabody Peabody (clear, quavering whistles)',
    presence: [1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1],
  };

  // Stands tall and still between pecks.
  protected override alertPitch = 0.6;
  // "Often" (Audubon), as well as a Song Sparrow does; less than the towhee.
  protected override scratching = 0.6;
  protected override feedsIn: 'cover' | 'open' = 'cover';

  /** Half the time a leaf or two flipped aside with the bill first. */
  protected override *pick(finds: boolean): Script {
    if (Math.random() < 0.5) yield* this.flipLeaves(2);
    yield* super.pick(finds);
  }

  static override look: Partial<Look> = {
    length: 0.17,
    tailLength: 0.65,
    body: '#8a6a4a',
    belly: '#ddd9d0',
    breast: '#8f8f8c',
    head: '#8a8478',
    cap: '#2a2622',
    eyeLine: '#e8c93a',
    throat: '#f7f7f4',
    wing: '#7a5a3e',
    wingBar: '#e0dbd0',
    tail: '#6a5a4a',
    beak: '#5a5650',
    legs: '#c9a98a',
  };

  static override behaviors: BehaviorTable<WhiteThroatedSparrow> = {
    forage: {
      eats: { yard: ['fallenSeed', 'litterBugs'], beach: 'fallenSeed' },
      label: 'Hop and scratch',
      cue: 'Hops under or beside dense brush and often scratches, kicking the leaf litter back with both feet, then picks up the seeds and insects underneath. It also flips leaves aside with a flick of the head.',
    },
    whistle: {
      label: 'Whistle the Peabody song',
      cue: 'From a perch in a tree, usually not a very exposed one, it whistles two long, clear notes, then three quick triplets, often written as “Poor Sam Peabody, Peabody, Peabody”. It sings mostly in spring, and sometimes in winter.',
    },
  };

  *whistle(): Script {
    yield* this.toPerch(['twig']);
    yield* this.poseTo({ pitch: this.restingPose().pitch + 0.3, neck: 1.25, head: 0.5 }, 0.2);
    this.say(`♪ ${this.ecology.song}`, 4);
    for (let i = 0; i < 2; i++) {
      yield* this.poseTo({ beakOpen: 0.8 }, 0.08);
      yield* this.wait(0.55);
      yield* this.poseTo({ beakOpen: 0 }, 0.08);
      yield* this.wait(0.2);
    }
    for (let i = 0; i < 9; i++) {
      yield* this.poseTo({ beakOpen: 0.8 }, 0.05);
      yield* this.poseTo({ beakOpen: 0 }, 0.07);
      if (i % 3 === 2) yield* this.wait(0.3);
    }
    yield* this.relax();
  }
}

// ---- Melospiza (genus in seedeaters.ts)

export class LincolnsSparrow extends Melospiza {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Melospiza lincolnii',
    common: 'Lincoln’s Sparrow',
    note: 'Smaller and more finely streaked than a Song Sparrow, with a buff breast band and a gray face. A migrant in April–May and September–October in thickets at Gardiner and along the Discovery Bay shore, with a few in winter.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'tsup (a soft, flat chip)',
    song: 'a fast, bubbling jumble that rises and then falls',
    presence: [1, 1, 1, 2, 2, 0, 0, 1, 2, 2, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.14,
    tailLength: 0.6,
    body: '#7a6246',
    belly: '#efe9df',
    breast: '#d9c9a4',
    head: '#8f8a80',
    cap: '#6a4a30',
    eyeRing: '#e8e2d4',
    throat: '#efe9df',
    band: '#d3b57a',
    spots: '#4a3a2a',
    wing: '#74583c',
    tail: '#6a523a',
    beak: '#6b5b4c',
    legs: '#c8a58a',
    // Raises the crown feathers into a small peak when disturbed (AAB ID; MDC).
    crest: 'peak',
  };

  static override behaviors: BehaviorTable<LincolnsSparrow> = {
    forage: {
      eats: 'fallenSeed',
      label: 'Skulk through cover',
      cue: 'Hops on the ground under or close to dense brush, scratching in the litter and picking up insects and small seeds, and rarely strays from cover. Now and then it peeks out on a low twig with the back of its head raised in a small peak, then slips back into the brush. A Song Sparrow often perches on top of the bush and flies about in the open.',
    },
  };

  override forage(): Script {
    return this.skulk();
  }

  /**
   * Under the brush: hop from seed to seed, scratching and picking; then out to the brush's edge, up onto a low stem
   * with the crown raised in a peak for a moment, and back down in (research/birds/passerellidae.md).
   */
  *skulk(): Script {
    const brush = this.world.habitat.brush;
    const units = this.world.food.find((f) => f.kind === 'fallenSeed')?.units.filter((u) => brush && u.x > brush.x[0] + 1 && u.x < brush.x[1] - 1);
    if (!brush || !units?.length) return yield* super.forage();
    const reach = this.groundReach;
    const under = (x: number) => clamp(x, brush.x[0] + 1, brush.x[1] - 1);
    const seed = () => units[Math.floor(Math.random() * units.length)].x;
    let at = seed();
    yield* this.travelTo({ x: under(at - this.pose.facing * reach), y: 0 });
    for (let i = 0; i < 4; i++) {
      const x = under(at + (at > this.pos.x ? -reach : reach));
      yield* this.moveOnGround(x, 1, true);
      this.pose.facing = at >= this.pos.x ? 1 : -1;
      for (let k = 0, n = Math.ceil(rand(1, 3)); k < n; k++) yield* this.scratchHop();
      yield* this.peck(1, 0.8);
      yield* this.wait(rand(0.2, 0.5));
      at = seed();
    }
    // A peek out from the nearer edge, on a stem at the top of the brush.
    const edge = this.pos.x - brush.x[0] < brush.x[1] - this.pos.x ? brush.x[0] + 0.4 : brush.x[1] - 0.4;
    yield* this.moveOnGround(edge, 1, true);
    this.pose.facing = edge < (brush.x[0] + brush.x[1]) / 2 ? -1 : 1;
    const x0 = this.pos.x;
    yield* this.tween(0.25, (t) => {
      this.pos.y = brush.h * t + this.size * 0.3 * Math.sin(Math.PI * t);
      this.pose.crouch = 0.3 * Math.sin(Math.PI * t);
    });
    this.pos = { x: x0, y: brush.h };
    yield* this.poseTo({ crest: 1, neck: 1.15, pitch: this.restingPose().pitch + 0.15 }, 0.12);
    this.say(this.ecology.call, 1);
    yield* this.wait(rand(0.8, 1.2));
    yield* this.poseTo({ crest: 0 }, 0.15);
    // Back down into the brush, and a couple of hops on in under it.
    this.pose.facing = x0 > (brush.x[0] + brush.x[1]) / 2 ? -1 : 1;
    const down = x0 + this.pose.facing * this.size * 0.4;
    yield* this.tween(0.2, (t) => {
      this.pos.x = x0 + (down - x0) * t;
      this.pos.y = brush.h * (1 - t) + this.size * 0.15 * Math.sin(Math.PI * t);
    });
    this.pos.y = 0;
    yield* this.moveOnGround(under(down + this.pose.facing * this.size * 1.2), 1, true);
    yield* this.wait(0.6);
    yield* this.relax();
  }
}

// ================================================================ Icteridae

// ---- Sturnella

export abstract class Sturnella extends Icteridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Sturnella',
    common: 'Meadowlarks',
    note: 'Streaked, short-tailed grassland birds with a long, pointed bill, a yellow breast crossed by a black V, and white outer tail feathers. They are blackbirds, not larks.',
  };

  // Stiff, shallow flutters between glides on set wings: counted, so that they show in its short, low flights too.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, flapRate: 8, flapBurst: [3, 5], flapDuty: 0.55, cyclePeriod: 0.9, restPose: 'spread', glide: 0.55 };
  static override ecology: Partial<Ecology> = { flockSize: 8, flockSpacing: 2, perches: ['post', 'shrub'], posture: 0.45 };
  static override look: Partial<Look> = { build: 0.75, beakShape: 'dagger', beakLength: 0.9, tailLength: 0.4, tailShape: 'square', tailEdge: '#f4f1ea', tailEdgeHides: true, band: '#161616' };

  static override behaviors: BehaviorTable<Sturnella> = {
    postSong: {
      label: 'Sing from a post or shrub',
      cue: 'The male sits on top of a post or shrub with his head thrown back, the yellow breast and black V in full view, and sings a clear whistle that falls into a flutelike gurgle. Between songs he gives short calls, and with each one the tail snaps open and flashes its white edges.',
    },
    forage: {
      eats: ['fieldBugs', 'lawnSeed'],
      label: 'Walk and probe',
      cue: 'Walks through the grass, pushes its closed bill into the ground and opens it to pry a hole, then takes the grub or insect inside. It also picks up insects and seeds from the surface.',
    },
    feedTogether: {
      eats: ['lawnSeed', 'fieldBugs'],
      label: 'Feed spread over the field',
      cue: 'In winter a loose flock spreads over the field, each bird walking and probing the ground on its own for insects and picking up seeds.',
      feeding: true,
      flock: true,
      weight: 2,
    },
    fly: {
      label: 'Fly to a new spot',
      cue: 'Goes up from the grass with its white tail edges showing and flies off low: a burst of quick, stiff wingbeats, a short glide, then another burst.',
      weight: 2,
    },
    flyTogether: {
      label: 'Flush one after another',
      cue: 'The flock goes up loosely, some birds late, one after another. Each takes a course of its own low over the grass, in bursts of wingbeats and short glides, and comes down apart from the rest.',
      flock: true,
      weight: 2,
    },
    // A loose flock whose birds act on their own, roosting on the ground in small groups [GS-WM, STAN-WM]: no rolling flock, no roost in the trees.
    rollFeed: null,
    chorus: null,
  };

  protected override keepsLow = 5;

  /** It gapes for what is in the ground, and pecks a seed from the surface (research/birds/icteridae.md: ABC-WM, MDC-WM, AAB-LH). */
  protected override bite(eat = true): Script {
    return this.meal?.kind === 'lawnSeed' ? super.bite(eat) : this.pryOpen();
  }

  /** On to fresh ground, not back to the hole it has just made; in a flock, wherever there is room. */
  protected override nextStop(): Vec {
    return this.flock ? super.nextStop() : this.foodSpot(8, 3);
  }

  /** Spread over the whole field, each then walking and feeding on its own. */
  override *feedTogether(): Script {
    const f = this.flock;
    if (!f) return yield* this.forage();
    if (f.birds[0] === this) f.moveTo(this.world.site('lawnSeed')!.x.reduce((a, b) => a + b) / 2);
    yield* this.spreadOver('lawnSeed', f.birds);
    // From there each goes where it likes, clear of the others.
    this.stretch = null;
    yield* this.forage();
  }

  /** The white outer tail feathers show in flight. */
  protected override adjustFlightPose() {
    this.pose.tailFan = 0.7;
  }

  *postSong(): Script {
    yield* this.toPerch(['post', 'shrub']);
    const rest = this.restingPose();
    for (let i = 0; i < 2; i++) {
      // About 1.5 s [NG]: the whistle in one breath, then the gurgle.
      yield* this.poseTo({ pitch: rest.pitch + 0.3, neck: 1.3, head: 0.9 }, 0.25);
      this.say(`♪ ${this.ecology.song}`, 1.6);
      yield* this.poseTo({ beakOpen: 1 }, 0.1);
      yield* this.wait(0.6);
      for (let k = 0; k < 6; k++) yield* this.poseTo({ beakOpen: k % 2 ? 0.8 : 0.4 }, 0.12);
      yield* this.poseTo({ beakOpen: 0 }, 0.1);
      yield* this.wait(0.7);
      yield* this.poseTo({ pitch: rest.pitch + 0.1, neck: 1.1, head: 0.1 }, 0.25);
      for (let k = 0; k < 2; k++) {
        this.say('chupp', 0.5);
        yield* this.poseTo({ beakOpen: 0.6, tailFan: 1 }, 0.07);
        yield* this.poseTo({ beakOpen: 0, tailFan: 0 }, 0.14);
        yield* this.wait(0.6);
      }
    }
    yield* this.relax();
  }
}

export class WesternMeadowlark extends Sturnella {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Sturnella neglecta',
    common: 'Western Meadowlark',
    note: 'Brown and streaked above, bright yellow below with a black V. Mostly a bird of winter fields and fence lines around Sequim and the Miller Peninsula clearings, with a few singing males in spring. In winter, loose flocks of about 10 to 75 feed in the fields and roost on the ground in small groups. Male and female look alike.',
  };

  static override ecology: Partial<Ecology> = {
    // Winter flocks of 10 to 75 (Grinnell and Storer), 40 to 100 (Birds of Stanford).
    flockSize: 40,
    call: 'chupp (a low, harsh chuck) and a dry rattle',
    song: 'a bubbling, flute-like series of gurgling whistles',
    presence: [2, 2, 2, 1, 1, 1, 1, 1, 1, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.24,
    body: '#8a7456',
    belly: '#f1c92a',
    breast: '#f1c92a',
    throat: '#f4d233',
    head: '#a0916f',
    cap: '#6e5a3e',
    eyeLine: '#e0d8b8',
    wing: '#7a6648',
    tail: '#7a6a55',
    beak: '#9a948c',
    legs: '#d6b9a4',
  };
}

// ---- Icterus

export abstract class Icterus extends Icteridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Icterus',
    common: 'Orioles',
    note: 'Slim-billed, orange and black icterids of leafy trees. Unlike the ground-walking blackbirds, they spend their time in the canopy, and they weave a hanging pouch nest.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 1, perches: ['twig', 'branch', 'treetop'], gait: 'hop', groundSpeed: 5, posture: 0.35 };
  static override look: Partial<Look> = { beakShape: 'dagger', beakLength: 0.75, tailLength: 0.6 };

  // From tree to tree.
  override readonly landsOnGround: boolean = false;

  static override behaviors: BehaviorTable<Icterus> = {
    forage: {
      eats: ['treeBugs', 'nectar'],
      label: 'Glean in the canopy',
      cue: 'Gleans insects high in a leafy tree, hopping from branch to branch and often hanging upside down to reach them, and beats a caterpillar against the branch before swallowing it. It also drinks nectar from flowers.',
    },
    weaveNest: {
      label: 'Weave the hanging nest',
      cue: 'The female flies to the drooping tip of a branch with a long plant fiber, winds it round the twig and weaves it in with rapid jabs and pulls of the bill. The finished nest is a deep, grayish pouch that swings from the end of the branch.',
    },
    // Orioles feed in trees, usually alone [BW, AU]: no flock rolling over the grass, no blackbird roost.
    rollFeed: null,
    chorus: null,
  };

  override forage(): Script {
    return this.glean();
  }

  /**
   * From limb to limb of a tree in short hops, every other insect taken hanging under the wood, the last beaten on it;
   * then down to a flower for nectar (research/birds/icteridae.md: AAB, BW, AU).
   */
  override *glean(): Script {
    const under = [{ pitch: -0.2, neck: 0.3, head: 0 }, { pitch: -0.2, neck: 0.3, head: -0.3 }, { pitch: 0.1, neck: 0.6, head: 0.8 }, { pitch: 0.35, neck: 0.9, head: 0.8 }, { pitch: 0.35, neck: 1.2, head: -0.3 }, { pitch: -0.2, neck: 1.2, head: 0.8 }];
    // The one it saw first, wherever that is.
    const seen = this.takeLead();
    if (seen) {
      yield* this.reachFor(seen, FROM_LIMB[1]);
      yield* this.tossDown();
    }
    for (let i = 0; i < 5; i++) {
      // The oak, the leafy tree; a new spot each time, a hop off where there is one. The last on a limb long enough to beat it on.
      const spots = this.reachesFromLimbs(FROM_LIMB, under).filter((o) => o.feet.x > STAGE.width / 2 && o.hang === (i % 2 === 1) && (i < 4 || Math.abs(o.limb[2] - o.limb[0]) > this.size * 1.5));
      const spot = this.nextOnLimbs(spots);
      if (!spot) break;
      yield* this.reachFor(spot.at, spot.reach, { hang: spot.hang, side: spot.side, hold: Infinity, flutter: true });
      yield* this.wait(0.15);
      if (spot.hang) yield* this.poseTo({ rotation: 0 }, 0.18);
      if (i === 4) {
        // On top of the limb, far enough in from its tip to have wood in front of the bill, facing up its slope.
        const [x1, y1, x2, y2] = spot.limb;
        const out = Math.sign(x2 - x1);
        const x = out > 0 ? Math.min(this.pos.x, x2 - this.size / 2) : Math.max(this.pos.x, x2 + this.size / 2);
        yield* this.clamber({ x, y: topOf(spot.limb)(x) });
        this.pose.facing = (y2 - y1) / (x2 - x1) > 0 ? 1 : -1;
        yield* this.beatOnLimb(spot.limb);
      }
      yield* this.tossDown();
      yield* this.wait(rand(0.2, 0.5));
    }
    yield* this.sipNectar(FROM_LIMB[1]);
    yield* this.relax();
  }

  /** Perched by the flower with the nearest footing, bill down into it a few times. */
  private *sipNectar(reach: Partial<NumericPose>): Script {
    const { perches } = this.world.habitat;
    const top = perches.find((q) => q.kind === 'shrub');
    const flower = top && perches.filter((q) => q.kind === 'flower').sort((a, b) => Math.abs(a.x - top.x) - Math.abs(b.x - top.x))[0];
    if (!flower || !this.world.site('nectar')) return;
    this.feedOn('nectar');
    yield* this.reachFor(flower, reach, { side: flower.x > top.x ? 1 : -1 });
    for (let i = 0; i < 3; i++) {
      yield* this.wait(rand(0.5, 0.8));
      if (i === 2) break;
      yield* this.poseTo({ neck: 0.95, head: 0.2 }, 0.15);
      yield* this.wait(0.3);
      yield* this.poseTo(reach, 0.15);
    }
    yield* this.relax();
  }

  /** The female weaves; a male perches by while a female does it (BW, AU, ADW: the female weaves, the male may help). */
  *weaveNest(): Script {
    const twig = this.world.habitat.perches.filter((q) => q.kind === 'twig').sort((a, b) => Math.abs(a.x - STAGE.width / 2) - Math.abs(b.x - STAGE.width / 2))[0];
    if (!twig) return;
    if (this.variant === 'female') return yield* this.buildNest(twig);
    // On the limb beside her, well in from its tip, out of her way.
    const branch = this.world.habitat.perches.filter((q) => q.kind === 'branch').sort((a, b) => Math.hypot(a.x - twig.x, a.y - twig.y) - Math.hypot(b.x - twig.x, b.y - twig.y))[0];
    if (branch) yield* this.flyOver(this.world.seatsOn(branch, this.size * 1.6)[1] ?? branch);
    const home = { ...this.pos };
    const toward: 1 | -1 = twig.x < home.x ? -1 : 1;
    this.pose.facing = toward;
    const owner = this;
    let done = false;
    this.joinedBy(1, function* (hen): Script {
      yield* hen.buildNest(twig, owner);
      done = true;
      yield* hen.lookAround(60);
    }, { variants: ['female'] });
    // He looks about, turns round, and shifts along the limb and back.
    for (let i = 0; !done; i++) {
      yield* this.lookAround(rand(1.2, 2.2));
      if (done) break;
      if (i % 3 === 0 && branch) yield* this.clamber(i % 2 ? home : this.world.seatsOn(branch, this.size * 1.85)[1] ?? home);
      this.pose.facing = i % 3 === 1 ? (-toward as 1 | -1) : toward;
    }
    yield* this.relax();
  }

  /**
   * Three trips stand for one to two weeks of work [AUM]: a fiber from the ground each time, wound round the twig, then
   * thrust into the pouch and drawn out again (research/birds/icteridae.md). The pouch is 4 to 8 inches deep [BN] on a
   * bird about 7 to 8 long. Hanging under the twig to reach it is how this bird feeds [AAB]; no source gives her posture at the nest.
   */
  private *buildNest(twig: Vec, owner: Bird = this): Script {
    const { world } = this;
    const limb = world.habitat.limbs.find(([, , x2, y2]) => Math.hypot(x2 - twig.x, y2 - twig.y) < 1);
    if (!limb) return;
    const [x1, y1, x2, y2] = limb;
    const slope = (y2 - y1) / (x2 - x1);
    // From the tip, `in_` along the twig: standing there the bill goes round it 1.85 units nearer the tip.
    const along = Math.sign(x1 - x2) as 1 | -1;
    const side = -along as 1 | -1;
    const on = (in_: number): Vec => ({ x: x2 + along * in_, y: y2 + slope * along * in_ });
    const ground = { x: this.within(on(this.size).x, 3), y: 0 };
    // Dry fibers lying in the grass, where her bill comes down.
    const fibers = [0, 0.5, 1].map((d) => world.emit('fiber', ground.x + along * (this.size * 0.42 + d), 0.2, { life: Infinity, by: owner, r: this.size, turn: along * (Math.PI / 2) }));
    let nest: HangingNest | null = null;
    for (let trip = 0; trip < 3; trip++) {
      yield* this.flyTo(ground);
      this.pose.facing = along;
      yield* this.peck(1, 1, false);
      yield* this.poseTo(this.peckPose(1, 0), 0.12);
      fibers[trip].life = 0;
      this.hold('fiber');
      yield* this.poseTo(this.restingPose(), 0.2);
      yield* this.wait(0.3);
      const from = nest?.loops ?? 0;
      const turns = trip ? 2 : 4;
      const foot = (loop: number) => on(0.15 + 1.85 + loop * this.size * 0.55 * 0.11);
      yield* this.flyTo(foot(from));
      this.pose.facing = side;
      nest ??= world.hangNest(on(0), along, slope, this.size * 0.55, this.size * 0.75, this, owner);
      nest.swingTo = 0.04;
      this.hold(null);
      yield* this.wind(nest, turns, foot);
      yield* this.threaded(nest, 1, this.clamber(on(this.size * 0.77)));
      // Hung under the twig, she goes on with it in the pouch.
      this.pose.facing = along;
      nest.strand = null;
      yield* this.threaded(nest, 1, this.poseTo({ ...this.restingPose(), rotation: -Math.PI * side }, 0.2));
      yield* this.stitch(
        nest,
        10,
        (trip + 1) / 3,
        trip ? { pitch: 0.35, neck: 0.6, head: 0, headThrust: 0.6 } : { pitch: 0.2, neck: 0.3, head: -0.3, headThrust: 0.6 },
        trip ? { pitch: 0.35, neck: 1.2, head: 1, headThrust: -0.6 } : { pitch: 0.35, neck: 0.9, head: 0.6, headThrust: -0.6 },
      );
      nest.strand = null;
      yield* this.poseTo({ ...this.restingPose(), rotation: 0 }, 0.2);
      // Off her weight, it swings.
      nest.swingTo = 0.16;
    }
    // Finished: she looks it over.
    this.pose.facing = side;
    yield* this.lookAround(7);
    yield* this.relax();
  }

  /** Runs `main` with the fiber, `left` of it (0..1) still to go in, running from the coil (while `winding`) or the pouch's side to the bill. */
  private threaded(nest: HangingNest, left: number, main: Script, winding = false): Script {
    const reach = () => {
      const k = Math.max(0, Math.ceil(nest.loops) - 1);
      const from = winding ? { x: nest.tip.x + nest.pitch * k, y: nest.tip.y + nest.pitch * k * nest.slope } : { x: nest.x + Math.sign(nest.pitch) * nest.w * 0.15, y: nest.y - nest.h * (0.1 + 0.35 * nest.grown) };
      nest.strand = { from, to: this.billTip(), left: left * this.size * 0.6 };
    };
    reach();
    return this.alongside(main, reach, { after: true });
  }

  /** The fiber wound `turns` times round the twig: the bill goes over it, down the far side, under and up again, a loop a turn, and she shifts along to `foot` for the next. */
  private *wind(nest: HangingNest, turns: number, foot: (loop: number) => Vec): Script {
    const round = [{ pitch: -1.2, neck: -1.25, head: -0.6, crouch: 0.3 }, { pitch: -1, neck: -1.5, head: -1, crouch: 0.6 }, { pitch: -0.3, neck: -1.5, head: -1.2, crouch: 0 }];
    const start = nest.loops;
    yield* this.threaded(nest, 1, this.poseTo(round[2], 0.15), true);
    for (let i = 0; i < turns; i++) {
      const [a, b] = [foot(start + i), foot(start + i + 1)];
      for (const [k, pose] of round.entries())
        yield* this.threaded(nest, 1, this.alongside(this.poseTo(pose, 0.17), (dt) => {
          nest.loops = Math.min(start + i + (k + 1) / 3, nest.loops + dt / 0.51);
          if (k < 2) return;
          this.pos.x = Math.min(Math.max(a.x, b.x), Math.max(Math.min(a.x, b.x), this.pos.x + ((b.x - a.x) * dt) / 0.17));
          this.pos.y = a.y + (this.pos.x - a.x) * nest.slope;
        }), true);
      nest.loops = start + i + 1;
    }
  }

  /** `n` quick thrusts of the bill into the nest and long pulls back out, the fiber getting shorter, until it has `grown` to `to`. */
  private *stitch(nest: HangingNest, n: number, to: number, jab: Partial<NumericPose>, draw: Partial<NumericPose>): Script {
    const step = (to - nest.grown) / n;
    for (let i = 0; i < n; i++) {
      for (const [pose, seconds] of [[jab, 0.08], [draw, 0.16], [draw, i % 4 === 3 ? 0.25 : 0.04]] as const) yield* this.threaded(nest, 1 - i / n, this.poseTo(pose, seconds));
      nest.grown += step;
    }
  }
}

export class BullocksOriole extends Icterus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Icterus bullockii',
    common: 'Bullock’s Oriole',
    note: 'The male is bright orange with a black crown, eyeline and bib and a large white wing patch. Scarce in the Gardiner and Sequim area from May to July, usually in tall deciduous trees near water.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'kip (a dry note) and a harsh chatter',
    song: 'a short, rough series of whistles and chatters',
    presence: [0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.19,
    body: '#2a2a2a',
    belly: '#f6b84a',
    breast: '#f08a1c',
    head: '#f08a1c',
    cap: '#161616',
    eyeLine: '#161616',
    throat: '#161616',
    wing: '#2a2a2a',
    wingBar: '#f4f4ee',
    tail: '#d88a1e',
    beak: '#4a4a4a',
    legs: '#7a8aa0',
  };
  static override variants: Variants = {
    // Grayish above, dull yellow-orange on the head, breast and tail, whitish belly and two white wing bars.
    female: { body: '#8a8a84', belly: '#e8e2d0', breast: '#e8c060', head: '#e0b850', cap: undefined, eyeLine: undefined, throat: undefined, wing: '#5e5e5a', tail: '#c8a040' },
  };
}

// ============================================================== Cardinalidae

// Also declared in summerbirds.ts for the tanager and grosbeak. Keep only one when the files are merged.
export abstract class Passerina extends Cardinalidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Passerina',
    common: 'Buntings',
    note: 'Small, finch-sized cardinals with a short conical bill. The males are blue and sing from the top of a shrub in open, brushy country.',
  };

  static override ecology: Partial<Ecology> = { perches: ['shrub', 'treetop', 'branch'] };
  static override look: Partial<Look> = { build: 0.55, beakShape: 'cone', beakLength: 0.45, tailLength: 0.55 };

  static override behaviors: BehaviorTable<Passerina> = {
    forage: {
      eats: 'grassBugs',
      label: 'Hop and pick insects',
      cue: 'Hops along the ground and through low plants, picking off grasshoppers, caterpillars and beetles.',
    },
    crackSeed: {
      eats: 'seedHeads',
      label: 'Eat seeds from the heads',
      feeding: true,
      cue: 'Eats the seeds of grasses and weeds from the standing seed heads, cracking them in its small, cone-shaped bill.',
    },
    pluckFruit: {
      eats: 'berries',
      label: 'Pluck a berry',
      feeding: true,
      cue: 'Reaches out from a perch in a berry bush and picks a berry. It eats berries as well as seeds and insects.',
    },
    pairedSong: {
      label: 'Sing notes in pairs',
      cue: 'The male sings from the top of a bush or small tree. The song is fast and high, and many of its notes come in quick pairs, sometimes in threes.',
    },
  };

  /**
   * Two songs. Each note comes twice, now and then three times, before the next one, all evenly quick with no longer gap
   * between different ones (research/birds/cardinalidae.md: EMLEN): the bill opens as wide each time for the same note.
   */
  *pairedSong(): Script {
    yield* this.toPerch(['shrub'], 'any');
    for (let song = 0; song < 2; song++) {
      yield* this.poseTo({ pitch: this.restingPose().pitch + 0.25, neck: 1.2, head: 0.3 }, 0.2);
      this.say(`♪ ${this.ecology.song}`, 1.8);
      for (let note = 0; note < 5; note++) {
        const wide = note % 2 ? 0.55 : 1;
        for (let n = Math.random() < 0.2 ? 3 : 2; n > 0; n--) {
          yield* this.poseTo({ beakOpen: wide, head: 0.2 + 0.3 * wide }, 0.07);
          yield* this.poseTo({ beakOpen: 0.1 }, 0.07);
        }
      }
      yield* this.poseTo({ beakOpen: 0 }, 0.1);
      yield* this.relax();
      yield* this.lookAround(rand(2, 3));
    }
    yield* this.relax();
  }
}

export class LazuliBunting extends Passerina {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Passerina amoena',
    common: 'Lazuli Bunting',
    note: 'The male is sky blue above with a rusty breast band, white belly and two white wing bars. Scarce from May to August in the brushy clearings of the Miller Peninsula and the edges of Gardiner yards.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'tsit (a dry, sharp note)',
    song: 'sweet-sweet, chew-chew, sweer-sweer, zee-zee (paired notes, falling)',
    presence: [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.14,
    body: '#4d8fd0',
    belly: '#f4f1ea',
    breast: '#d9884a',
    head: '#3a82d0',
    wing: '#4a6fa0',
    wingBar: '#f4f4ee',
    tail: '#4a7bb8',
    beak: '#4a4a4a',
    legs: '#444444',
  };
  static override variants: Variants = {
    // Female: plain warm brown with a buff breast and a hint of blue in the tail.
    female: { body: '#9a8a70', head: '#9a8a70', breast: '#d8b890', wing: '#7a6a58', wingBar: '#d8d0c0', tail: '#7a8a9a' },
  };
}

// ================================================================== Laniidae

export abstract class Laniidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Laniidae',
    common: 'Shrikes',
    note: 'Songbirds that hunt like small hawks: a hooked, toothed bill and a hunter’s patience. The feet are too weak to hold prey, so the catch is jammed onto a thorn or barbed wire and torn up there.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, hover: 0.3, flapRate: 10, flapDuty: 0.65, cyclePeriod: 0.6 };
  static override ecology: Partial<Ecology> = { perches: ['shrub', 'treetop', 'post'], posture: 0.5 };
  static override look: Partial<Look> = { build: 0.65, headSize: 1.1, beakShape: 'hook', beakLength: 0.5, tailLength: 0.7, itemScale: 1.6 };

  static override behaviors: BehaviorTable<Laniidae> = {
    forage: {
      eats: 'voles',
      label: 'Hunt from a high perch',
      cue: 'Sits in the open on the top of a tree, shrub or post and scans the ground for voles. It flies straight down onto one, sometimes hovering over it first, kills it with a bite to the neck and a shake of its head, and carries it off to wedge in a fork of twigs.',
    },
    impale: {
      eats: 'grassBugs',
      label: 'Impale prey on a thorn',
      feeding: true,
      cue: 'Sticks its catch (a vole, a small bird, or a large insect such as a grasshopper) on a thorn or a barb of wire, or wedges it in a fork of twigs, because its feet are too weak to hold it. Then it tears off pieces with its hooked bill, and often leaves the rest there and comes back to it later.',
    },
  };

  override forage(): Script {
    return this.perchHunt();
  }

  /** A vole is only a dark, shapeless bundle from the moment it is caught (CLAUDE.md, carrion). */
  protected override hold(item: Item | null, seconds?: number, underfoot?: boolean) {
    super.hold(item === 'vole' ? 'prey' : item, seconds, underfoot);
  }

  /** From the top of a tall tree straight down onto a vole, then from the shrub, hovering over the next one first [AAB]. */
  *perchHunt(): Script {
    for (const hover of [false, true]) {
      if (!hover) yield* this.toLookout();
      yield* this.lookAround(1.8);
      const spot = this.preySpot(this.groundSpot(this.pos.x + this.inward * 9, 2));
      this.pose.facing = spot.x > this.pos.x ? 1 : -1;
      yield* this.poseTo({ head: -0.6, neck: 0.8 }, 0.2);
      yield* this.wait(0.5);
      if (hover) {
        yield* this.hangOver(spot, 7, [1]);
      }
      yield* this.strikeAt(spot, { land: true, speed: 1.4, hold: Infinity });
      yield* this.killBite();
      // Up onto the shrub beside a forked twig, to push it down into the fork, where it stays.
      const top = this.findPerch(['shrub'], 'near');
      const fork = this.world.habitat.forks?.[hover ? 1 : 0];
      if (!top || !fork) return yield* this.relax();
      const off = (q: Vec) => Math.abs(q.x - (fork.x - this.size * 0.5));
      yield* this.flyOver(this.world.seatsOn({ ...top, kind: 'shrub' }, this.size * 0.2).reduce((a, b) => (off(b) < off(a) ? b : a)));
      yield* this.fixCatch({ x: fork.x, y: fork.y + this.size * 0.17 });
      yield* this.wait(0.5);
      yield* this.flyTo(top);
    }
    yield* this.lookAround(0.8);
    yield* this.relax();
  }

  /** The bare top of a tall tree: not one whose crown, drawn in front of the birds, would hide the drop from it. */
  private *toLookout(): Script {
    const open = (q: Vec) => !this.world.habitat.foliage.some((c) => c.front && Math.abs(c.x - q.x) < c.r);
    yield* this.toPerchWhere(open, ['treetop'], () => this.toPerch(['treetop', 'shrub', 'post'], 'any'));
  }

  *impale(): Script {
    const { thorn } = this.world.habitat;
    // Drops from a lookout onto a grasshopper in the grass.
    yield* this.toLookout();
    yield* this.lookAround(1.2);
    yield* this.strikeAt(this.preySpot(this.groundSpot(this.pos.x + this.inward * 9, 2)), { land: true, speed: 1.4, hold: Infinity });
    yield* this.wait(0.3);
    const perch = this.findPerch(['shrub'], 'near');
    if (!thorn || !perch) return yield* this.relax();
    yield* this.flyOver(perch);
    const stuck = yield* this.fixCatch(thorn);
    if (!stuck) return;
    yield* this.wait(0.4);
    yield* this.tearAt(stuck, 2, 0.6);
    // Off to its lookout with the rest left hanging, and back to finish it.
    yield* this.toLookout();
    yield* this.lookAround(1.5);
    yield* this.flyOver(perch);
    this.pose.facing = thorn.x > this.pos.x ? 1 : -1;
    yield* this.tearAt(stuck, 2, 0);
    yield* this.lookAround(0.6);
    yield* this.relax();
  }
}

export abstract class Lanius extends Laniidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Lanius',
    common: 'Typical shrikes',
    note: 'Gray, black and white shrikes with a black mask and a heavy hooked bill. Northern Shrike and Loggerhead Shrike are the two North American species.',
  };

  static override look: Partial<Look> = { eyeLine: '#18181a' };
}

export class NorthernShrike extends Lanius {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Lanius borealis',
    common: 'Northern Shrike',
    note: 'Pale gray above, faintly barred with gray below, with a narrow black mask, thinnest in front of the eye, and white patches in black wings. A scarce winter visitor to open fields and brush at Gardiner and the Miller Peninsula, from late October to mid-April.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'shek-shek (a harsh, grating scold)',
    song: 'a jumbled warble of squeaks and whistles, often mimicking other birds',
    presence: [1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.25,
    body: '#8e9298',
    belly: '#e8e6e0',
    spots: '#a09e98',
    head: '#8e9298',
    wing: '#2a2a2e',
    wingBar: '#f2f2f0',
    tail: '#2a2a2e',
    beak: '#2a2a2a',
    legs: '#222222',
  };
}

// ================================================================= Turdidae

// ---- Myadestes

export abstract class Myadestes extends Turdidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Myadestes',
    common: 'Solitaires',
    note: 'Slim, long-tailed thrushes of mountain forest. In winter each one moves to a lowland berry tree and defends it alone.',
  };

  // Slow, leisurely beats, not swift [AAB-LH, BENT p. 324] (research/birds/turdidae.md).
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 9, flapRate: 6, hover: 0.35 };
  static override ecology: Partial<Ecology> = { perches: ['treetop', 'branch'], gait: 'hop', groundSpeed: 5, posture: 0.55 };
  static override look: Partial<Look> = { build: 0.45, beakLength: 0.4, tailLength: 0.8, eyeRing: '#f1eee6' };

  static override behaviors: BehaviorTable<Myadestes> = {
    forage: {
      eats: 'berries',
      label: 'Guard a berry tree',
      cue: 'Spends the winter guarding a patch of berries, often junipers. It perches upright on an exposed treetop, sings and calls to show the place is taken, and chases off other solitaires and other birds that come for the fruit. It plucks the berries among the twigs, sometimes hovering for a moment.',
    },
  };

  override forage(): Script {
    return this.guardBerries();
  }

  protected override hoverPicks = 0.3;

  /** Its lookout is the bare treetop nearest the berries. A robin comes for them, and it drives it off before it feeds itself. */
  *guardBerries(): Script {
    const { x: [lo, hi] } = this.meal!.site;
    const mid = (lo + hi) / 2;
    const tops = this.world.habitat.perches.filter((q) => q.kind === 'treetop').sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid));
    yield* this.toPerchWhere((q) => q.x === tops[0].x, ['treetop']);
    const post = { ...this.pos };
    this.pose.facing = mid > post.x ? 1 : -1;
    this.say(`♪ ${this.ecology.song}`, 2.6);
    for (let i = 0; i < 9; i++) {
      yield* this.poseTo({ beakOpen: 0.8, neck: 1.1, head: 0.3 }, 0.14);
      yield* this.poseTo({ beakOpen: 0.15 }, 0.1);
    }
    yield* this.relax(0.2);
    let arrived = false;
    const top = this.world.habitat.perches.find((q) => q.kind === 'shrub')!;
    const [thief] = this.joinedBy(1, function* (b): Script {
      yield* b.flyTo({ x: top.x, y: top.y });
      arrived = true;
      for (;;) yield* b.lookAround(1);
    }, { guests: [new AmericanRobin(this.world, false)], edge: () => 1 });
    while (!arrived) yield* this.lookAround(0.3);
    this.say(this.ecology.call, 1.2);
    yield* this.flyTo({ x: thief.pos.x - 6, y: thief.pos.y + 3 }, { land: false, speed: 1.6 });
    // After it until it is well away, and round again.
    let after = true;
    const chase = function* (this: Myadestes): Script {
      // No faster than the robin, so it stays behind it.
      if (after) yield* this.flyTo({ x: 82, y: 11 }, { land: false });
      else yield* this.airborne ? this.flyTo(post) : this.lookAround(0.5);
      after = false;
    }.bind(this);
    yield* this.partyLeaves(chase, { side: 1 });
    yield* this.eatBerries(2);
    yield* this.flyTo(post);
    yield* this.lookAround(1);
    yield* this.relax(0.2);
  }
}

export class TownsendsSolitaire extends Myadestes {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Myadestes townsendi',
    common: 'Townsend’s Solitaire',
    note: 'Plain gray with a bold white eye-ring, buff wing patches and white outer tail feathers. A scarce fall and winter bird of juniper and berry trees along the Miller Peninsula, found on a high bare perch.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'heek (a clear, flute-like single note)',
    song: 'a long, rambling warble, sung in winter to defend a berry tree',
    presence: [1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.22,
    body: '#8b8e94',
    belly: '#a6a9ae',
    head: '#8b8e94',
    wing: '#6a6c72',
    wingBar: '#d9ab68',
    tail: '#4a4b50',
    beak: '#2a2a2a',
    legs: '#2a2a2a',
  };
}

// ---- Sialia

export abstract class Sialia extends Turdidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Sialia',
    common: 'Bluebirds',
    note: 'Small thrushes of open country, blue above in the male. They hunt from a low perch by dropping on insects in short grass.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, hover: 0.35, flapRate: 11, flapDuty: 0.8 };
  static override ecology: Partial<Ecology> = { perches: ['post', 'shrub', 'branch'], gait: 'hop', groundSpeed: 5, posture: 0.45 };
  static override look: Partial<Look> = { build: 0.6, legLength: 0.15, beakLength: 0.45, tailLength: 0.55 };

  static override behaviors: BehaviorTable<Sialia> = {
    forage: {
      eats: 'grassBugs',
      label: 'Drop on an insect',
      cue: 'Sits quietly on a low post or branch, watching the grass, then flutters down to take an insect on the ground. Sometimes it stops first and hovers for a second or two, looking down, before it drops.',
    },
  };

  protected override hoverPicks = 0.3;

  /** Share of its hunts with a hover first: "sometimes" [AU]; the number is ours (research/birds/turdidae.md). */
  protected hoversFirst = 0.25;

  override forage(): Script {
    return this.dropHunt();
  }

  *dropHunt(): Script {
    yield* this.toPerch(['post', 'shrub'], 'any');
    const perch = { ...this.pos };
    yield* this.lookAround(1.6);
    const spot = this.preySpot(this.groundSpot(perch.x + (perch.x < 50 ? 1 : -1) * rand(4, 8), 1));
    this.pose.facing = spot.x > perch.x ? 1 : -1;
    yield* this.poseTo({ head: -0.6, neck: 0.8 }, 0.15);
    if (Math.random() < this.hoversFirst) yield* this.hangOver(spot, 3, [1.2]);
    yield* this.strikeAt(spot, { land: true, speed: 0.7, hold: Infinity });
    yield* this.peck(1, 1.2);
    yield* this.flyTo(perch);
    yield* this.relax();
  }
}

export class WesternBluebird extends Sialia {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Sialia mexicana',
    common: 'Western Bluebird',
    note: 'The male is deep blue above and on the throat with a rusty breast and a gray belly. The female is duller and grayer, with a white eye-ring. Scarce in open clearings and pasture edges on the Miller Peninsula and at Gardiner, mostly April to October. In winter bluebirds gather in small, loose flocks, mostly of 5 to 25.',
  };

  static override ecology: Partial<Ecology> = {
    // 6 to 25 [BENT p. 273], 5 to 15 [BENT p. 274]; loose, the spacing ours (research/birds/turdidae.md).
    flockSize: 12, flockSpacing: 1.5,
    call: 'kew (a soft, falling note)',
    song: 'a few quiet, rolling phrases, chur-lee chur-lee',
    presence: [1, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.17,
    body: '#3a68c0',
    belly: '#e4e0d8',
    breast: '#b85a30',
    throat: '#3a68c0',
    head: '#3a68c0',
    wing: '#3a68c0',
    tail: '#3560b0',
    beak: '#222222',
    legs: '#222222',
  };
  static override variants: Variants = {
    // Female: gray-brown head and back, a pale orange breast and blue wings.
    female: { body: '#8a8478', head: '#8a8478', throat: '#c8c0b4', breast: '#c8885a', wing: '#5a78b0', tail: '#5a78b0', eyeRing: '#f4f1ea' },
  };

  static override behaviors: BehaviorTable<WesternBluebird> = {
    feedTogether: {
      eats: 'berries',
      feeding: true,
      flock: true,
      label: 'Strip a berry bush',
      cue: 'In winter a small, loose flock gathers where there are berries. Each bird picks and swallows berries one after another, then moves to a perch nearby and sits quietly before it feeds again.',
    },
  };
}

// ============================================================== Motacillidae

export abstract class Motacillidae extends Passeriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Motacillidae',
    common: 'Pipits and wagtails',
    note: 'Slim, long-tailed ground birds that walk instead of hopping and keep the tail moving. They call as they flush and fly in an undulating line.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 10, perches: ['post', 'shrub'], gait: 'walk', groundSpeed: 5, posture: 0.2, headBob: true, tailWag: 0.3 };
  static override look: Partial<Look> = { build: 0.45, headSize: 0.9, legLength: 0.2, tailLength: 0.7, beakShape: 'thin', beakLength: 0.6 };

  static override behaviors: BehaviorTable<Motacillidae> = {
    forage: {
      eats: { yard: 'fieldBugs', beach: 'grassBugs' },
      label: 'Walk, bobbing the tail',
      cue: 'Walks over open ground, nodding the head with its steps and wagging the tail down and up almost without pause, even when it stands. It scans for insects, pecks them up, and at times runs at one before it strikes.',
    },
    feedTogether: {
      eats: { yard: 'fieldBugs', beach: 'grassBugs' },
      label: 'Feed as a flock',
      cue: 'A flock walks across a field or beach, wagging their tails and picking up insects. Flushed, the birds fly up calling, circle around, and come back down in steps to land near where they rose.',
      feeding: true,
      flock: true,
      weight: 2,
    },
  };

  /** Walks, stops to scan, and pecks; on the second round it sees one farther off and runs the last of the way. The tail wags all along (ecology.tailWag). */
  override *forage(): Script {
    yield* this.toGround(10);
    for (let i = 0; i < 4; i++) {
      const run = this.size * 2;
      let x = this.foodSpot(7).x;
      if (i === 1) for (let k = 0; k < 12 && Math.abs(x - this.pos.x) < run + 2; k++) x = this.foodSpot(18).x;
      if (i === 1) {
        const dir = Math.sign(x - this.pos.x);
        if (Math.abs(x - this.pos.x) > run) yield* this.moveOnGround(x - dir * run);
        // The insect shows ahead of it, and it runs at that.
        this.reveal({ x: x + dir * this.groundReach, y: 0 });
        yield* this.wait(0.4);
        yield* this.moveOnGround(x, 3);
      } else {
        yield* this.moveOnGround(x);
        yield* this.lookAround(rand(0.6, 1));
      }
      yield* this.peck(1);
    }
    yield* this.relax();
  }

  /** Across the field on foot together, then up, round and back down (research/birds/motacillidae.md). */
  override *feedTogether(): Script {
    if (!this.flock) return yield* this.forage();
    yield* this.walkAcross(() => this.peck(1), 0.3, 0.7);
    // The first ones across go on feeding where they are till the last are.
    yield* this.regroup(function* (this: Motacillidae) {
      yield* this.lookAround(rand(0.4, 0.9));
      yield* this.peck(1);
    }.bind(this));
    yield* this.flushAndReturn();
  }
}

export abstract class Anthus extends Motacillidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Anthus',
    common: 'Pipits',
    note: 'Streaked, buff-brown birds of open ground, tundra and shorelines. Outside the breeding season they feed in flocks on bare fields.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, flapRate: 11, flapDuty: 0.55, cyclePeriod: 0.8 };

  static override behaviors: BehaviorTable<Anthus> = {
    flushCalling: {
      label: 'Flush, calling',
      cue: 'Calls a sharp pi-pit and springs into the air, flashing the white edges of its tail, then goes off in a bouncing line. It circles around and comes back down in steps, often to almost the same spot it rose from.',
    },
  };

  *flushCalling(): Script {
    // From open ground, not from under a bush.
    const under = (x: number) => this.besideBrush(x, 1) !== x;
    const spot = this.groundSpot(this.pos.x, 8);
    // Out on the wide part of the lawn.
    if (under(spot.x)) spot.x = this.inBoxX(this.clearOfBrush(this.world.habitat.land, 1.5, -Infinity)[1]);
    if (!this.onGround || under(this.pos.x)) yield* this.travelTo(spot);
    yield* this.lookAround(1);
    yield* this.flushAndReturn();
  }

  /** The tail is spread as it rises, so the white outer feathers flash, and closes once it is away. */
  protected override adjustFlightPose() {
    this.pose.tailFan = clamp((1 - this.airTime) / 0.3, 0, 1);
  }
}

export class AmericanPipit extends Anthus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Anthus rubescens',
    common: 'American Pipit',
    note: 'Slim, grayish-brown with a streaked buff breast, thin bill, dark legs and white outer tail feathers. A migrant on fields and the Discovery Bay shore in April and from September to November, and local in winter. Migrant flocks walk across fields and beaches, bobbing their tails.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 15,
    call: 'pip-it (a thin, two-note call, often given in flight)',
    song: 'a rapid, repeated chwee-chwee-chwee on its breeding grounds',
    presence: [1, 1, 1, 2, 1, 0, 0, 0, 2, 2, 2, 1],
  };

  static override look: Partial<Look> = {
    length: 0.16,
    body: '#8a7e6e',
    belly: '#e2cfae',
    breast: '#d9c4a0',
    spots: '#5a4a3a',
    head: '#8a7e6e',
    eyeRing: '#e8e0d0',
    wing: '#6a5e50',
    wingBar: '#d8cdb8',
    tail: '#5a5048',
    tailEdge: '#f4f1ea',
    beak: '#3a3a3a',
    legs: '#2a2a2a',
  };
}

// ============================================================== Tyrannidae

// ---- Tyrannus

export abstract class Tyrannus extends Tyrannidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Tyrannus',
    common: 'Kingbirds',
    note: 'Large-headed, yellow-bellied flycatchers of open country. They perch on wires and fence posts in plain view and attack hawks and crows that pass over.',
  };

  static override ecology: Partial<Ecology> = { perches: ['post', 'treetop'], posture: 0.55 };
  static override look: Partial<Look> = { build: 0.6, tailLength: 0.6, beakShape: 'stout', beakLength: 0.55 };

  static override behaviors: BehaviorTable<Tyrannus> = {
    chaseIntruder: {
      label: 'Chase an intruder',
      cue: 'Flies up at a hawk, crow or raven that comes near its nest, calling harshly with its tail spread to show the white edges. It dives at the big bird’s back, sometimes riding on it and pecking, until the intruder has left.',
    },
    hoverHunt: {
      eats: 'fieldBugs',
      label: 'Hover over the field',
      feeding: true,
      cue: 'Flies out from a low perch and hovers over the grass, then drops to the ground to seize an insect and carries it back to the perch.',
    },
  };

  protected override returnChance = 0.75;
  protected override offSurface = 0.35;
  protected override secondCatch = 0.35;
  protected override bringsBack = 0.4;
  protected override beatsCatch = true;
  // Not from a treetop: it takes insects low over the field [BK].
  protected override huntsFrom: PerchKind[] = ['post', 'shrub'];

  hoverHunt(): Script {
    return this.hangAndDrop(6, [1.3]);
  }

  *chaseIntruder(): Script {
    yield* this.toPerch(['post', 'treetop']);
    const home = { ...this.pos };
    // A crow comes over the territory from the far side, flying past above the post.
    const dir: 1 | -1 = home.x < 50 ? 1 : -1;
    const x0 = dir === 1 ? -4 : 104;
    let fleeing = -1;
    const path = (t: number): Vec =>
      fleeing < 0 || t < fleeing
        ? { x: x0 + dir * t * 7, y: 38 + Math.sin(t * 1.3) }
        : // Harried, it speeds up and climbs away out of the scene.
          { x: x0 + dir * (fleeing * 7 + (t - fleeing) * 10), y: 38 + Math.sin(fleeing * 1.3) + (t - fleeing) * 0.4 };
    const clock = this.flyOther(new AmericanCrow(this.world, false), path, 3.5);
    this.pose.facing = (-dir) as 1 | -1;
    yield* this.lookAround(0.6);
    // Spots it coming and goes up at it, calling.
    while (Math.abs(path(clock()).x - home.x) > 22 || dir * (path(clock()).x - x0) < 14) yield;
    this.say(this.ecology.call, 1.6);
    const cut = path(clock() + 1.2);
    const fan = () => void (this.pose.tailFan = 1);
    yield* this.alongside(this.flyTo({ x: cut.x - dir * 3, y: cut.y + 5 }, { land: false, speed: 1.6 }), fan, { after: true });
    fleeing = clock();
    // Dives onto its back, again and again, until it is well out of the territory; every other time it rides there a moment and pecks.
    const back = { x: -dir * 0.8, y: this.size * 0.42 }, above = { x: -dir * 3.5, y: 6 };
    const inScene = () => dir * (path(clock()).x - home.x) < 30 && dir * (path(clock()).x - x0) < 96;
    for (let i = 0; inScene(); i++) {
      const c = path(clock());
      let from = { x: this.pos.x - c.x, y: this.pos.y - c.y };
      const offTo = (to: Vec) => (k: number) => {
        const at = path(clock()), e = ease(k);
        return { x: at.x + from.x + (to.x - from.x) * e, y: at.y + from.y + (to.y - from.y) * e };
      };
      yield* this.flyAlong(0.55, offTo(back), { facing: dir, each: fan });
      from = back;
      if (i % 2 === 0) {
        this.say('kit-kit-kit', 0.8);
        yield* this.flyAlong(0.8, offTo(back), { facing: dir, each: (k) => {
          fan();
          this.pose.head = -1.1 * Math.abs(Math.sin(k * 3 * Math.PI));
        } });
      }
      yield* this.flyAlong(0.6, offTo(above), { facing: dir, each: fan });
    }
    // Then back to its post, the tail shut again, while the crow carries on out of sight.
    yield* this.flyTo(home, { hold: { tailFan: 0 } });
    yield* this.relax(0.3);
    while (path(clock()).x > -6 && path(clock()).x < 106) yield;
  }
}

export class WesternKingbird extends Tyrannus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Tyrannus verticalis',
    common: 'Western Kingbird',
    note: 'Pale gray head and breast, a lemon-yellow belly and a dark tail edged with white. A scarce spring arrival to Sequim and Gardiner pastures, usually seen on a wire or post from May to July.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'whit (a sharp, high note) and a twittering kit-kit-kit',
    song: 'a rapid, excited twitter that ends on a stressed note',
    presence: [0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0],
  };

  protected override songs = 3;

  static override behaviors: BehaviorTable<WesternKingbird> = {
    forage: {
      eats: ['swarm', 'fieldBugs', 'litterBugs'],
      label: 'Sally for insects',
      cue: 'From a wire, post or low bush it makes quick flights to snap up flying insects, sometimes two or more in one trip, or drops to the ground for one. It usually comes back to the same perch, where it beats a big insect on the wood.',
    },
    sing: {
      label: 'Sing',
      cue: 'A high, squeaky, sputtering song from a wire or dead limb, repeated without a break before first light.',
    },
  };

  static override look: Partial<Look> = {
    length: 0.22,
    // Narrow white edges [AU, BW].
    tailEdge: '#f6f4ee',
    tailEdgeWidth: 0.2,
    body: '#8a9096',
    belly: '#f0d440',
    breast: '#b9bec2',
    throat: '#e6e8ea',
    head: '#a7adb2',
    wing: '#4a4a4e',
    tail: '#3a3a3e',
    beak: '#222222',
    legs: '#222222',
  };
}

// ---- Sayornis

export abstract class Sayornis extends Tyrannidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Sayornis',
    common: 'Phoebes',
    note: 'Plain, long-tailed flycatchers that hunt from low perches and are among the first to return in spring. They keep dipping their tails.',
  };

  static override ecology: Partial<Ecology> = { perches: ['post', 'shrub'], posture: 0.45 };
  static override look: Partial<Look> = { tailLength: 0.7 };

  protected override returnChance = 0.9;
  protected override snaps = true;

  static override behaviors: BehaviorTable<Sayornis> = {
    tailDip: {
      label: 'Dip the tail',
      cue: 'Perched on a post or low bush, it keeps dipping its tail down and back up. All phoebes do this.',
    },
  };

  /** One flick of the tail [BENT 170-171]. */
  protected override *landed(): Script {
    yield* this.relax(0.1);
    yield* this.poseTo({ tailAngle: this.look.tailCock - 0.5 }, 0.1);
    yield* this.relax(0.15);
  }

  *tailDip(): Script {
    yield* this.toPerch(['post', 'shrub']);
    for (let i = 0; i < 5; i++) {
      yield* this.poseTo({ tailAngle: this.look.tailCock - 0.5 }, 0.15);
      yield* this.poseTo({ tailAngle: this.look.tailCock + 0.1 }, 0.2);
      yield* this.lookAround(rand(0.4, 0.9));
    }
    yield* this.relax();
  }
}

export class SaysPhoebe extends Sayornis {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Sayornis saya',
    common: 'Say’s Phoebe',
    note: 'Gray-brown above with a cinnamon belly and a black tail. A scarce migrant in open fields and fence lines near Gardiner and Sequim, earliest in March and April, with a few more in September.',
  };

  static override flight: Partial<FlightProfile> = { hover: 0.4 };

  static override ecology: Partial<Ecology> = {
    call: 'pee-ur (a plaintive, downslurred whistle)',
    song: 'pit-tsee-ar',
    presence: [0, 1, 2, 2, 1, 0, 0, 0, 1, 1, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.17,
    body: '#8a7d70',
    belly: '#d79a62',
    breast: '#a89a8a',
    throat: '#a89a8a',
    head: '#7a6e63',
    wing: '#5a5048',
    tail: '#2a2624',
    beak: '#222222',
    legs: '#222222',
  };

  static override behaviors: BehaviorTable<SaysPhoebe> = {
    forage: {
      eats: ['swarm', 'fieldBugs', 'litterBugs'],
      label: 'Sally for insects',
      cue: 'From a low post, bush or rock it darts out to snap up an insect in the air, or drops to pick one off the ground, and flicks its black tail as it lands back on the perch.',
    },
    hoverHunt: {
      eats: 'fieldBugs',
      label: 'Hover over the field',
      feeding: true,
      cue: 'Hovers low over the field, watching the grass, then drops to the ground to seize an insect. It hunts this way most where there are few high perches.',
    },
    sing: {
      label: 'Sing',
      cue: 'A quick, whistled pit-tsee-ar from an open perch. Sometimes the male flutters up into the air and adds a rough trill.',
    },
  };

  protected override offSurface = 0.4;
  protected override songNotes = 3;
  protected override songs = 3;

  /** Low, and on over the grass from one place to the next until it sees something [AU, BW]. */
  hoverHunt(): Script {
    return this.hangAndDrop(4.5, [1, 1.2], 6);
  }

  override *sing(): Script {
    yield* super.sing();
    // "Now and then" [BENT 171].
    if (Math.random() < 0.6) return;
    const perch = { ...this.pos };
    yield* this.flyTo({ x: perch.x + this.inward * 3, y: perch.y + this.size * 1.6 }, { land: false, speed: 0.5 });
    this.say('♪ trrrrrr', 1.6);
    let t = 0;
    yield* this.alongside(this.hoverFor(1.5), (dt) => void (this.pose.beakOpen = 0.5 + 0.4 * Math.sin((t += dt) * 60)), { after: true });
    this.pose.beakOpen = 0;
    yield* this.flyTo(perch, { speed: 0.5, ease: true });
    yield* this.relax();
  }
}

// ================================================================ Accipitridae

export class RoughLeggedHawk extends Buteo {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Buteo lagopus',
    common: 'Rough-legged Hawk',
    note: 'A white tail with a dark tip. The female usually has a pale head, a solid black belly, black wrist patches under the wing and one dark band at the tip of the tail. The male is usually grayer above, with a dark bib, a mottled belly and several dark bands at the tip of the tail. A scarce winter bird over the fields around Sequim and the open Miller Peninsula clearings, October to March.',
  };

  // A buteo that hovers on the wind more than the others, its V clearer, teetering slightly [HW-RL].
  static override flight: Partial<FlightProfile> = { hover: 0.5, flapRate: 3, setWing: 0.28, teeter: 0.12 };

  static override ecology: Partial<Ecology> = {
    call: 'peee-ur (a thin, catlike, descending squeal)',
    presence: [1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.52,
    wingSpan: 2.4,
    legLength: 0.1,
    beakLength: 0.5,
    body: '#6b645c',
    belly: '#efe8dc',
    breast: '#3a332d',
    spots: '#4a4038',
    head: '#b5ab9c',
    wing: '#5a544d',
    tail: '#ece7dc',
    tailBand: '#2a2420',
    tailBars: 3,
    underwing: '#f0ece2',
    beak: '#3a3a3a',
    legs: '#d8cdb0',
    eye: '#4b3320',
  };
  static override variants: Variants = {
    // Browner above, with a paler head and breast, a solid black belly and one dark band on the tail [HW-RL, BW-RL, NPS-RL].
    female: { body: '#6a523c', wing: '#5a4432', head: '#d8cdb8', breast: '#e6dcc8', belly: '#231d19', spots: undefined, tailBars: 1 },
  };

  static override behaviors: BehaviorTable<RoughLeggedHawk> = {
    forage: {
      eats: 'openVoles',
      label: 'Hover over a field',
      weight: 3,
      cue: 'Faces into the wind and hangs over one spot on beating wings, its head perfectly still while the body and tail shift with each gust. When the wind is strong enough it stops flapping and just hangs. Then it pulls in its wings and drops feet first on a vole. A Red-tailed Hawk mostly sits and watches.',
    },
    // The way its genus hunts most.
    perchHunt: {
      eats: 'voles',
      label: 'Hunt from a perch',
      feeding: true,
      weight: 6,
      cue: 'More often it sits on a pole, a fence post or the thinnest twigs at the top of a tree, and drops on a vole from there.',
    },
    soar: {
      label: 'Soar',
      cue: 'Wide, slow circles with hardly a wingbeat, the wings raised in a clear V, teetering slightly, less than a Northern Harrier does. A Red-tailed Hawk’s V is very slight.',
    },
  };

  /** Hangs, glides a little way on and hangs again: 2 to 7 seconds each in the real bird (Macaulay ML611711208, ML201466801). */
  override *forage(): Script {
    yield* this.hangAndDrop(20, [rand(4, 6), rand(4, 6)], 0.35);
  }
}

// ===================================================================== Owls

// ---- Aegolius

export abstract class Aegolius extends Strigidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Aegolius',
    common: 'Boreal owls',
    note: 'Small, round-headed owls with a pale facial disc. They roost by day in dense conifers and sit so tight that a person can walk almost up to one.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 9, power: 0.55, agility: 0.6, flapRate: 7, flapDuty: 0.6, cyclePeriod: 1.2 };
  static override ecology: Partial<Ecology> = { perches: ['bough', 'branch'], posture: 0.55 };
  static override look: Partial<Look> = { build: 0.7, headSize: 1.4, tailLength: 0.28, wingSpan: 1.7, legLength: 0.1 };

  static override behaviors: BehaviorTable<Aegolius> = {
    dozeRoost: {
      label: 'Doze on the roost',
      cue: 'Sits still and silent on a low branch in a dense evergreen, usually partway out from the trunk, and is easy to walk past. Small songbirds that find it gather round and scold. Under threat it freezes instead of flying: it stretches thin, like a branch stub, often with one wing drawn across its front. It has no ear tufts; a screech-owl does.',
    },
  };

  *dozeRoost(): Script {
    // research/birds/strigidae.md, Doze on the roost.
    yield* this.toPerchWhere(() => true, ['bough']);
    yield* this.poseTo({ crouch: 0.35, puff: 0.5, neck: 0.5, neckExt: 0.6, pitch: 0.7, eyeShut: 0.7 }, 0.8);
    yield* this.wait(1.5);
    const birds = [...Array.from({ length: 6 }, () => new ChestnutBackedChickadee(this.world, false)), new RedBreastedNuthatch(this.world, false)];
    this.mobbedBy(birds);
    while (!birds.some((b) => Math.hypot(b.pos.x - this.pos.x, b.pos.y - this.pos.y) < 2.5 * this.size)) yield;
    yield* this.poseTo({ crouch: 0, puff: -1, neck: 1.5, neckExt: 1, pitch: 1.25, eyeShut: 0, wingAcross: 1 }, 0.4);
    yield* this.wait(7);
    yield* this.partyLeaves(() => this.wait(0.2), { around: (b, to) => this.wayRound(b, to) });
    yield* this.wait(0.8);
    yield* this.relax(1);
  }
}

export class NorthernSawWhetOwl extends Aegolius {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Aegolius acadicus',
    common: 'Northern Saw-whet Owl',
    note: 'Smaller than a robin, with a big round head, no ear tufts and a streaked chest. Hard to see on the Miller Peninsula and at Gardiner, but it toots steadily at night in late winter and spring.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'too-too-too-too-too-too (a steady, whistled toot, about two a second)',
    presence: [1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1],
  };

  // research/birds/strigidae.md, Hoot.
  static override behaviors: BehaviorTable<NorthernSawWhetOwl> = {
    hoot: {
      label: 'Hoot',
      cue: 'Calls from a perch: an even string of whistled toots, about two a second, that can go on for hours with hardly a break. A night call, mostly of late winter and spring; shown here in daylight.',
    },
  };

  // A long, even series of toots with no breaks.
  protected override hootGaps = Array.from({ length: 23 }, () => 0.28);
  // Low perches, 6 to 12 feet up [BW-S].
  protected override huntsFrom: PerchKind[] = ['bough'];

  static override look: Partial<Look> = {
    length: 0.2,
    body: '#7a5a40',
    belly: '#f0e8dc',
    spots: '#8a5a3a',
    head: '#a89480',
    eyeRing: '#e8dcc8',
    wing: '#6a4a34',
    tail: '#6a4a34',
    beak: '#222222',
    legs: '#e8dcc8',
    eye: '#e8c820',
  };
}

// ---- Megascops

export abstract class Megascops extends Strigidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Megascops',
    common: 'Screech-owls',
    note: 'Small, eared owls of woodland edge and backyards. They roost in tree holes and against trunks, where the bark pattern hides them.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 9, power: 0.55, agility: 0.6, flapRate: 6, flapDuty: 0.65, cyclePeriod: 1.2 };
  static override ecology: Partial<Ecology> = { perches: ['branch'], posture: 0.6 };
  static override look: Partial<Look> = { build: 0.65, crest: 'pointed', headSize: 1.25, tailLength: 0.3, wingSpan: 1.9 };

  static override behaviors: BehaviorTable<Megascops> = {
    stubPose: {
      label: 'Freeze as a stub',
      cue: 'When it feels threatened it stands tall and thin, raises its ear tufts, closes its eyes to slits and stays perfectly still, so it looks like a broken branch stub. A saw-whet can stretch thin too, but it has no ear tufts.',
    },
  };

  *stubPose(): Script {
    yield* this.toPerch(['branch'], 'near');
    yield* this.poseTo({ neck: 1.45, neckExt: 0.8, pitch: 1.25, crest: 1, puff: -1, eyeShut: 0.6 }, 0.4);
    yield* this.wait(3);
    yield* this.relax(0.4);
  }
}

export class WesternScreechOwl extends Megascops {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Megascops kennicottii',
    common: 'Western Screech-Owl',
    note: 'Gray, with ear tufts, a streaked chest and a dark bill. Scarce and mostly heard at night around Gardiner and the Miller Peninsula, where it calls from the forest edge.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'boo-boo-boo-boo-boo-boobooboo (a bouncing-ball series that speeds up)',
    presence: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  };

  // research/birds/strigidae.md, Hoot.
  static override behaviors: BehaviorTable<WesternScreechOwl> = {
    hoot: {
      label: 'Hoot',
      cue: 'A run of short, soft hoots that speeds up like a ball bouncing to a stop. A pair may call in duet. Heard at night; shown here in daylight.',
    },
  };

  // The hoots speed up like a ball coming to rest.
  protected override hootGaps = [0.9, 0.7, 0.5, 0.4, 0.3, 0.25, 0.2, 0.16];
  protected override hootNote = 'boo';

  static override look: Partial<Look> = {
    length: 0.22,
    body: '#8a8a82',
    belly: '#d9d4c8',
    spots: '#4a4640',
    head: '#8a8a82',
    wing: '#7a7a72',
    tail: '#6a6a62',
    beak: '#3a3a3a',
    legs: '#d8d0c0',
    eye: '#e8c820',
  };
}

// ---- Asio

export abstract class Asio extends Strigidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Asio',
    common: 'Eared owls',
    note: 'Long-winged owls with short ear tufts that nest on or near the ground and hunt by quartering open ground at dusk.',
  };

  // Long, floppy wings flown low over the ground.
  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 8,
    power: 0.3,
    agility: 0.55,
    glide: 0.6,
    flapRate: 3,
    flapDuty: 0.55,
    cyclePeriod: 1.6,
    restPose: 'spread',
    ceiling: 12,
    hover: 0.3,
    // Wings in a slight V [BW-E, BOW-E], the beats irregular [NYDEC] (research/birds/strigidae.md).
    setWing: 0.25,
    wingEase: 0.15,
    flapJitter: 0.5,
  };

  static override ecology: Partial<Ecology> = { perches: ['post'], posture: 0.5 };
  static override look: Partial<Look> = { build: 0.6, headSize: 1.2, wingSpan: 2.8 };

  static override behaviors: BehaviorTable<Asio> = {
    forage: {
      eats: 'voles',
      label: 'Quarter the field',
      cue: 'Flies back and forth a few feet above the grass on slow, floppy wingbeats like a giant moth, wings raised in a slight V, listening for voles. Sometimes it hovers a moment, then drops. A Northern Harrier hunts the same way but has a white rump. Mostly out at dawn and dusk, sometimes by day.',
    },
  };

  override forage(): Script {
    return this.quarterAndDrop(0.7, 10, 0.5);
  }

  protected override adjustFlightPose() {
    this.pose.roll = 0.3 * Math.sin(this.airTime * 2.4);
  }
}

export class ShortEaredOwl extends Asio {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Asio flammeus',
    common: 'Short-eared Owl',
    note: 'Buff and streaked, with black patches around yellow eyes and a pale, wide-winged look in the air. A scarce winter bird over open fields and the Dungeness lowlands near Sequim from October to March, flying at dusk. Usually alone, but they gather in winter, and only then: up to six have hunted over one field, each for itself, and they roost together on the ground in the grass, sometimes 20 or more. Males are usually paler, white to buff below; females are usually tawny or rusty below.',
  };

  static override ecology: Partial<Ecology> = {
    // 3 to 6 over one field [BOS]; they share it and don't fly as a group (research/birds/strigidae.md). The spacing is ours.
    flockSize: 4, flockSpacing: 2,
    // It rests on the ground in the grass [FEIS], and goes to a post only for the dance.
    perches: [],
    call: 'a raspy, barking kee-yow',
    presence: [1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.38,
    body: '#a07a4a',
    belly: '#efe3c8',
    spots: '#5a4026',
    head: '#a68a60',
    eyeRing: '#161616',
    wing: '#8a6a40',
    tail: '#8a7048',
    underwing: '#f0e6d0',
    beak: '#222222',
    legs: '#e8dcc0',
    eye: '#f0d020',
  };
  static override variants: Variants = {
    // Female: tawny to rusty below, darker above [NYDEC, BW-E] (research/birds/strigidae.md).
    female: { body: '#8c6638', belly: '#cf9a5c', head: '#94744a', wing: '#785630', tail: '#7a6040' },
  };

  static override behaviors: BehaviorTable<ShortEaredOwl> = {
    // Its hoots are given in the air; none from a perch were found.
    hoot: null,
    // They share a field, they don't go about as a flock [BOS, ADW-E].
    flyTogether: null,
    feedTogether: {
      eats: 'voles',
      flock: true,
      label: 'Hunt over one field',
      cue: 'In winter several hunt over the same field at dusk, each for itself: they cross and recross low over the grass on slow, floppy wingbeats, and one after another drops on a vole. They share the field but don’t fly as a flock.',
    },
    skyDance: {
      label: 'Sky dance',
      cue: 'The male courts in the air. He spirals up, hovers with a run of short, fast hoots, then dives, clapping his wings together under his body. In winter these owls are mostly silent.',
    },
  };

  /** One after another, well apart in time: each hunts for itself. */
  override *feedTogether(): Script {
    yield* this.wait(1.8 * (this.flock?.birds.indexOf(this.me) ?? 0));
    yield* this.forage();
  }

  /** He dances for a female on a fence post, and comes down on the other one. Picked for a female, she sits there and a male comes. */
  *skyDance(): Script {
    const hers = this.variant === 'female';
    // His is the post nearer the open sky he dances in, so neither flies through the other.
    const posts = this.world.habitat.perches.filter((q) => q.kind === 'post').sort((a, b) => a.x - b.x);
    const his = posts[0], herPost = posts[posts.length - 1];
    yield* this.toPerchWhere((q) => q.x === (hers ? herPost : his).x, ['post']);
    let ready = false, over = false;
    const [mate] = this.joinedBy(1, function* (b): Script {
      if (hers) yield* b.danceAloft();
      const { x, y } = hers ? his : herPost;
      yield* b.flyTo({ x, y });
      ready = true;
      while (!over) yield* b.lookAround(1);
      yield* b.settle(true);
      yield* b.relax();
    }, { variants: [hers ? 'adult' : 'female'], edge: () => (hers ? -1 : 1), who: (b) => (b.variant === 'female') !== hers });
    // In a flock with nobody free, he dances by himself.
    while (mate && !ready) yield* this.lookAround(0.3);
    if (!hers) {
      yield* this.danceAloft();
      yield* this.flyTo({ x: his.x, y: his.y });
    }
    yield* this.lookAround(0.6);
    yield* this.partyLeaves(undefined, { side: hers ? -1 : 1 });
    over = true;
    yield* this.relax();
  }

  /** Up in a spiral, a hover with his hoots, and a dive with the wings meeting under him in bursts [AU-E, AAB-LH] (research/birds/strigidae.md). */
  private *danceAloft(): Script {
    const [low, top, wide] = [9, 34, 7];
    // In the open sky between the trees.
    yield* this.flyTo({ x: STAGE.width / 2 - wide / 2, y: low }, { land: false });
    for (let i = 0; i < 4; i++) yield* this.swingRound(wide, false, 0.8, (low - top) / 4);
    this.say('hoo-hoo-hoo-hoo-hoo-hoo', 2);
    yield* this.hoverFor(2);
    const from = { ...this.pos }, dir = this.pose.facing;
    yield* this.flyAlong(1.8, (k) => ({ x: from.x + dir * 14 * k, y: from.y + (low - from.y) * ease(k) }), { each: (k) => {
      // Two bursts of claps, the tips together below the body, and the wings held out between.
      const clapping = k < 1 && k % 0.5 < 0.32;
      if (clapping) this.say('clap-clap-clap (wings)', 0.05);
      this.pose.flap = clapping ? -0.75 - 0.55 * Math.sin(this.airTime * TAU * 6) : 0.2;
    } });
  }
}

// ================================================================== Landfowl

// ---- Bonasa

export abstract class Bonasa extends Phasianidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Bonasa',
    common: 'Ruffed grouse',
    note: 'A woodland grouse with a small crest, a dark ruff on the neck and a fan tail with a dark band. The male announces his territory by beating his wings, not by calling.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 14, power: 0.9 };
  static override look: Partial<Look> = { build: 0.8, crest: 'pointed', tailShape: 'fan', tailLength: 0.5 };

  static override behaviors: BehaviorTable<Bonasa> = {
    forage: {
      eats: 'berries',
      needs: 'shrub',
      label: 'Pluck berries and buds',
      cue: 'Walks slowly through cover and along low branches, plucking berries, leaves and buds. In winter it lives mostly on the buds of trees.',
    },
    drum: {
      male: true,
      label: 'Drum on a log',
      cue: 'The male stands on a log with his tail braced against it and beats his wings in front of his chest: slow thumps that speed into a whir, like a distant engine starting, about ten seconds in all. The wings strike only air.',
    },
  };

  override forage(): Script {
    return this.browse();
  }

  *drum(): Script {
    yield* this.ontoRail();
    yield* this.poseTo({ pitch: 0.55, neck: 1.25, tailFan: 1 }, 0.4);
    yield* this.wait(0.6);
    this.say('thump… thump… thump-thump-thumpthumpthrrr', 9);
    this.pose.wings = 'open';
    // About 45 beats in nine and a half seconds: one a second at first, too fast to count at the end [GA12].
    for (let t = 0, phase = 0; t < 9.5; ) {
      const dt = yield;
      t += dt;
      phase += dt * (1 + 0.123 * t * t) * TAU;
      this.pose.flap = Math.sin(phase);
    }
    this.pose.wings = 'folded';
    yield* this.relax(0.4);
  }
}

export class RuffedGrouse extends Bonasa {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Bonasa umbellus',
    common: 'Ruffed Grouse',
    note: 'Mottled brown or gray, with a dark ruff and a banded fan tail. Scarce in the alder and conifer forest of the Miller Peninsula; the drumming of males in spring is how most are found.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'a low, quiet pit-pit and a hiss',
    presence: [1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.43,
    body: '#8a6a44',
    belly: '#e0d4b8',
    spots: '#5a4630',
    head: '#8a6a44',
    neck: '#2a2420',
    wing: '#7a5e3c',
    tail: '#8a6a44',
    beak: '#3a3a3a',
    legs: '#7a6a58',
  };
}

// ---- Dendragapus

export abstract class Dendragapus extends Phasianidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Dendragapus',
    common: 'Blue grouse',
    note: 'Large forest grouse of western mountains. They eat conifer needles through the winter and spend much of the year high in the trees.',
  };

  // The tallest flyer among the landfowl here: it goes up into a conifer to display.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 14, endurance: 8, ceiling: 26 };
  static override look: Partial<Look> = { build: 0.85, tailLength: 0.45, tailShape: 'square' };

  static override behaviors: BehaviorTable<Dendragapus> = {
    forage: {
      eats: 'berries',
      needs: 'shrub',
      label: 'Nip leaves and berries',
      cue: 'Walks slowly, nipping leaves, flowers and berries and picking up insects. In winter it moves up into the conifers and lives mostly on needles.',
    },
    boom: {
      male: true,
      label: 'Hoot from a conifer',
      cue: 'High in a conifer, on a branch close to the trunk, the male opens his neck feathers to show a yellow air sac ringed in white and gives about six deep hoots, like someone blowing across a jug. They can carry half a mile; the bird itself is hard to see.',
    },
  };

  override forage(): Script {
    return this.browse();
  }

  *boom(): Script {
    // The conifer's limbs, not the oak's, and in next to the trunk.
    const fir = this.world.habitat.boughs?.[0];
    const limb = fir && this.world.habitat.perches.filter((p) => p.kind === 'branch' && Math.abs(p.x - fir.x) < fir.half).sort((a, b) => b.y - a.y)[0];
    if (!limb) return;
    const spot = this.world.seatsOn(limb, this.size * 0.6).at(-1)!;
    yield* this.flutterUpTo(spot);
    yield* this.poseTo({ pitch: 0.5, neck: 1.1, neckExt: 1.25, crouch: 0.2, throat: 0.8 }, 0.3);
    this.say(this.ecology.call, 6);
    for (let i = 0; i < 6; i++) {
      yield* this.poseTo({ neckExt: 1.5, beakOpen: 0.2, throat: 1 }, 0.25);
      yield* this.poseTo({ neckExt: 1.1, beakOpen: 0, throat: 0.8 }, 0.35);
      yield* this.wait(0.5);
    }
    yield* this.relax(0.3);
    yield* this.flyTo(this.groundSpot(this.pos.x, 6), { glide: true });
  }
}

export class SootyGrouse extends Dendragapus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Dendragapus fuliginosus',
    common: 'Sooty Grouse',
    note: 'Dark slate-gray, with an orange comb over the eye and a yellow neck sac in the male. A scarce bird of the Olympic Peninsula forest, more often heard than seen on the Miller Peninsula, in spring.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'hoo-hoo-hoo-hoo-hoo-hoo (about six deep hoots)',
    presence: [1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.48,
    body: '#4a4e58',
    belly: '#5a5e68',
    spots: '#e8e8e4',
    head: '#4a4e58',
    throat: '#3a3c44',
    airSac: '#e0b32c',
    eyeRing: '#e8941c',
    wing: '#5a5048',
    tail: '#2a2c30',
    beak: '#222222',
    legs: '#6a6258',
  };
  static override variants: Variants = {
    // Female: mottled brown all over, without the orange comb over the eye that males show.
    female: { body: '#7a6450', head: '#7a6450', belly: '#9a8470', throat: '#8a7460', airSac: undefined, spots: '#3a2e24', eyeRing: undefined, wing: '#6a5644' },
  };
}

// ---- Phasianus

export abstract class Phasianus extends Phasianidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Phasianus',
    common: 'Pheasants',
    note: 'Long-tailed Asian landfowl. The males are brightly colored and loud, and they have been released as game birds across North America.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 14, power: 0.9, endurance: 4, ceiling: 12 };
  static override ecology: Partial<Ecology> = { gait: 'run', groundSpeed: 7 };
  // A hen pheasant lacks the cock’s long tail, so she is much shorter overall.
  static override look: Partial<Look> = { femaleSize: 0.7, build: 0.7, headSize: 0.55, neckLength: 0.2, tailLength: 1, tailShape: 'pointed', tailCock: 0.05 };

  static override behaviors: BehaviorTable<Phasianus> = {
    crow: {
      male: true,
      label: 'Crow and whirr',
      cue: 'From a raised spot the male gives a hoarse two-note crow and follows it at once with a short burst of whirring wingbeats. From far off you may hear only the crow.',
    },
  };

  *crow(): Script {
    yield* this.ontoRail();
    yield* this.poseTo({ pitch: 0.7, neck: 1.5, neckExt: 1.2 }, 0.25);
    yield* this.wait(0.4);
    this.say(this.ecology.call, 2);
    yield* this.poseTo({ beakOpen: 1, head: 0.5 }, 0.1);
    yield* this.wait(0.4);
    yield* this.poseTo({ beakOpen: 0 }, 0.08);
    this.pose.wings = 'open';
    for (let t = 0; t < 0.9; ) {
      t += yield;
      this.pose.flap = Math.sin(t * 70);
    }
    this.pose.wings = 'folded';
    yield* this.relax(0.4);
  }
}

export class RingNeckedPheasant extends Phasianus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Phasianus colchicus',
    common: 'Ring-necked Pheasant',
    note: 'The male has a dark green head, a red face wattle, a white neck ring, a coppery body and a very long tail. Introduced and local, with a few in the fields and brushy edges of the Sequim–Dungeness lowlands. Winter flocks are often all of one sex: a few males, or more females, up to about 30.',
  };

  static override ecology: Partial<Ecology> = {
    // Small groups of males, larger ones of females [BW-P, AU-P]; the number is ours.
    flockSize: 6, flockSpacing: 1.5, sexesApart: true,
    call: 'KOR-kok! (a hoarse, two-note crow)',
    presence: [1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.75,
    body: '#b0652a',
    belly: '#8a4a24',
    breast: '#a85a28',
    head: '#1f4a3a',
    neck: '#f4f1e8',
    eyeRing: '#c0201a',
    wing: '#9a8a64',
    tail: '#a8864a',
    beak: '#d8d0a8',
    legs: '#9a8a78',
  };
  static override variants: Variants = {
    // Mottled buff and brown all over, with a shorter tail and no ring, wattle or green head.
    female: { length: 0.55, tailLength: 0.75, body: '#a8885a', belly: '#c4a878', breast: undefined, head: '#a08058', neck: undefined, eyeRing: undefined, wing: '#8a7450', tail: '#9a7c4e', spots: '#5a4430' },
  };
}
