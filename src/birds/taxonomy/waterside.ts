/**
 * The four orders at Gardiner Beach: eagles, kingfishers, herons and gulls.
 * One file because each order contributes a single species.
 */
import { Bird, clamp, MIN_GAP, rand } from '../core/Bird';
import { STAGE } from '../core/World';
import type { NumericPose } from '../core/bird/measures';
import type { BehaviorSpec, BehaviorTable, Ecology, FlightProfile, Look, Script, Taxon, Variants } from '../core/traits';

// ========================================================= Accipitriformes

export abstract class Accipitriformes extends Bird {
  protected override get takesInFeet() {
    return true;
  }

  static override taxon: Taxon = {
    rank: 'order',
    name: 'Accipitriformes',
    common: 'Hawks, eagles and kites',
    note: 'Daytime raptors: hooked bill, gripping talons, forward-facing eyes.',
  };

  static override look: Partial<Look> = { beakShape: 'hook', eye: '#e8d44a' };
}

export abstract class Accipitridae extends Accipitriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Accipitridae',
    common: 'Hawks and eagles',
    note: 'Broad wings with slotted “fingers” at the tips let these birds ride rising air for hours without a wingbeat.',
  };

  // Females are larger in hawks, eagles and harriers.
  static override look: Partial<Look> = { femaleSize: 1.1 };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 12,
    power: 0.4,
    agility: 0.3,
    braking: 0.25,
    glide: 0.9,
    flapRate: 3,
    flapDuty: 0.25,
    cyclePeriod: 5,
  };

  static override ecology: Partial<Ecology> = { perches: ['treetop', 'post'], gait: 'walk', groundSpeed: 2, posture: 0.55 };

  static override behaviors: BehaviorTable<Accipitridae> = {
    soar: {
      label: 'Soar',
      cue: 'Circles on spread wings, with a few quick flaps between glides.',
    },
  };

  /** How wide its circles are, from the middle. */
  protected soarRadius = 18;

  *soar(): Script {
    yield* this.soarCircles(13, { x: 46, y: 32 }, this.soarRadius);
  }
}

export abstract class Haliaeetus extends Accipitridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Haliaeetus',
    common: 'Sea eagles',
    note: 'Fish eagles of coasts and big water. They take fish from the surface with their feet and steal from Ospreys when they can.',
  };

  // Bigger and heavier than a hawk: slower wingbeats, wider turns, longer glides, wings held flat [BW].
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 14, power: 0.35, agility: 0.2, glide: 0.95, flapRate: 2.5, flapDuty: 0.15, cyclePeriod: 6, setWing: 0, fromBelow: 0.2, wingEase: 0.15 };

  static override behaviors: BehaviorTable<Haliaeetus> = {
    soar: {
      label: 'Soar',
      cue: 'Wide circles without flapping, the wings held flat as a plank. A Red-tailed Hawk raises its wings a very little, a Turkey Vulture in a clear V, and it teeters.',
    },
    forage: {
      eats: 'baitfish',
      label: 'Snatch a fish',
      needs: 'water',
      cue: 'Swoops down from a high perch or cruises low over the water, thrusts its feet forward and snatches the fish off the surface, usually staying dry. A fish too heavy to lift gets towed to shore as the eagle rows with its wings. An Osprey plunges in feet-first with a splash.',
    },
  };

  // The circle seen a little from the side, and low enough that the whole bird, wings raised, stays in the scene.
  override *soar(): Script {
    const y = 32, tall = 3;
    yield* this.soarCircles(13, { x: 46, y }, 18, { tall, rise: STAGE.top - y - tall - 1.1 * this.size });
  }

  override forage(): Script {
    return this.snatchFish();
  }

  *snatchFish(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    // "Hunts from a high perch, swooping down" [AU]: from up in the snag, a glide down and out low over the water.
    yield* this.toPerch(['treetop', 'snag']);
    const perch = { ...this.pos };
    yield* this.lookAround(1.5);
    const first = clamp(this.preySpot({ x: rand(76, 84), y: 0 }).x, 76, 84);
    // The fish it has spotted, just under the surface.
    this.aimAtFish({ x: first, y: -0.4 }, 'fish', 1);
    yield* this.flyTo({ x: water.from - 4, y: 6 }, { land: false, glide: true });
    yield* this.snatchAt({ x: first, y: -0.2 });
    // Up and away with it on strong beats, back to the perch to eat.
    this.stroke = { flapDuty: 1 };
    yield* this.flyTo({ x: first + 10, y: 10 }, { land: false, speed: 0.8, ease: true });
    yield* this.flyTo(perch, { speed: 0.9 });
    this.stroke = {};
    yield* this.eatCatch(3);
    yield* this.lookAround(1);
    // "Also hunts by cruising very low over sea or land" [AU]: out along the water, round, and back toward the shore.
    yield* this.flyTo({ x: water.from + 2, y: 5 }, { land: false });
    // Another fish shows; it passes over and turns back for it.
    const second = rand(71, 74);
    this.aimAtFish({ x: second, y: -0.5 }, 'bigFish', -1);
    yield* this.flyTo({ x: 90, y: 4.5 }, { land: false, speed: 0.8 });
    yield* this.swingRound(5, true, 0.8);
    yield* this.snatchAt({ x: second, y: -0.2 }, { speed: 0.8 });
    // This one is too heavy to lift: it swims, "towing the meal to shore", "rowing" with its wings [ADFG].
    yield* this.haulAshore(water.from - 5);
    yield* this.eatCatch(4);
    yield* this.relax();
  }
}

export class BaldEagle extends Haliaeetus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Haliaeetus leucocephalus',
    common: 'Bald Eagle',
    note: 'Nests in tall trees around Discovery Bay and perches in trees beside the water. Adults are unmistakable. The voice is the surprise: a thin, chittering whinny, not the scream films dub in.',
  };

  static override ecology: Partial<Ecology> = { scenes: { yard: 2 }, habitat: 'beach', call: 'kleek-kik-ik-ik-ik (weak and squeaky)', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  static override look: Partial<Look> = {
    length: 0.85,
    build: 0.6,
    headSize: 0.68,
    neckLength: 0.1,
    legLength: 0.16,
    tailLength: 0.35,
    wingSpan: 2.3,
    beakLength: 0.65,
    body: '#3b2a1e',
    belly: '#35251a',
    head: '#f7f5ee',
    wing: '#33241a',
    tail: '#f7f5ee',
    beak: '#e8b820',
    legs: '#e8b820',
  };
  static override variants: Variants = {
    // First-year: dark brown all over with white blotching underneath and in the wing linings, a dark head and tail, and a dark bill.
    // The white head and tail come in over four to five years.
    juvenile: { head: '#3e2c1e', tail: '#4a3626', beak: '#3a3430', belly: '#5a4634', spots: '#d8ccb6', underwing: '#bfb4a2' },
  };
}

// =========================================================== Coraciiformes

export abstract class Coraciiformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Coraciiformes',
    common: 'Kingfishers and allies',
    note: 'Big-headed, big-billed birds with small, weak feet whose front toes are partly fused. They perch and they fly; they do not walk.',
  };

  static override ecology: Partial<Ecology> = { gait: 'none' };
  static override look: Partial<Look> = { legLength: 0.05 };
}

export abstract class Alcedinidae extends Coraciiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Alcedinidae',
    common: 'Kingfishers',
    note: 'Plunge-divers. A kingfisher watches the water from a perch or a hover, then dives headfirst for fish.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 11,
    power: 0.65,
    agility: 0.45,
    braking: 0.35,
    hover: 0.55,
    glide: 0.2,
    flapRate: 7,
    // Two or three strokes, then a short glide [PGC], at irregular intervals [TAS], uneven [SW].
    flapBurst: [2, 3],
    flapDuty: 0.5,
    cyclePeriod: 0.8,
    // Set wings drawn a little raised, so the glide shows from the side.
    setWing: 0.35,
  };

  static override ecology: Partial<Ecology> = { perches: ['post'], posture: 0.45 };
  static override look: Partial<Look> = { build: 0.6, headSize: 1.3, beakShape: 'dagger', beakLength: 1, tailLength: 0.3, crest: 'shaggy' };

  static override behaviors: BehaviorTable<Alcedinidae> = {
    forage: {
      eats: 'baitfish',
      label: 'Plunge from a perch',
      cue: 'Sits over the water staring down, then drops headfirst and goes right under. Back on the perch it whacks the fish against the wood with sideways swings of the head, flips it into the air, and swallows it head first.',
    },
    hoverHunt: {
      eats: 'baitfish',
      label: 'Hover and plunge',
      feeding: true,
      cue: 'Hovers over the water on rapidly beating wings, watching for fish, head held dead still while the wings and tail work, then folds its wings and plunges headfirst.',
    },
  };

  override forage(): Script {
    return this.plungeDive();
  }

  *plungeDive(): Script {
    yield* this.toPerch();
    // A post over water deep enough to go right under, if there is a free one.
    const deep = (x: number) => this.world.floorY(x) < -this.size;
    if (!deep(this.pos.x)) {
      const post = this.findPerch(undefined, 'far');
      if (post && deep(post.x)) yield* this.flyOver(post);
    }
    const perch = { ...this.pos };
    const f = perch.x > 80 ? -1 : 1;
    const x = f < 0 ? this.pickFish(f, perch.x - 9, perch.x - 3) : this.pickFish(f, 76, 82);
    this.pose.facing = f;
    // Staring down at the fish.
    yield* this.watchFish(x, f, this.poseTo({ head: -0.95, neck: 0.7 }, 0.2));
    yield* this.watchFish(x, f, this.wait(rand(1.8, 2.6)));
    yield* this.plungeAt(x, { ...this.dive, exit: perch.x });
    yield* this.flyTo(perch);
    yield* this.eatFish();
    yield* this.relax();
  }

  // Not hangOver: it hangs over a fish that swims, keeping its head still and its eye on it.
  *hoverHunt(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    const home = this.findPerch(undefined, 'near') ?? { ...this.pos };
    const f = this.pos.x > 80 ? -1 : 1;
    const x = this.pickFish(f, 76, 86);
    yield* this.flyTo({ x: (this.pos.x + x) / 2, y: 11 }, { land: false });
    // "Hovering high above the water" [SW]; no source gives a figure.
    yield* this.flyTo({ x, y: 17 }, { land: false, speed: 0.6 });
    yield* this.watchFish(x, f, this.hoverFor(5, { aim: -1.1, headStill: true }));
    yield* this.plungeAt(x, { ...this.dive, exit: home.x });
    yield* this.flyTo(home);
    yield* this.eatFish();
    yield* this.relax();
  }

  /** Wings folded, headfirst and right under [TAS, BW]. */
  private readonly dive = { fold: { sweep: 1, raise: 0, pitch: -1.3, twist: 0, shut: true }, under: true };

  /** The fish whacked on the perch, flipped into the air and swallowed head first [PGC, MDC, RD]. */
  protected *eatFish(): Script {
    yield* this.whackCatch(5, { neck: 1.2, head: -1.5, headTurn: 2.2 });
    yield* this.flipAndSwallow();
  }
}

export abstract class Megaceryle extends Alcedinidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Megaceryle',
    common: 'Giant kingfishers',
    note: 'The big, crested, loud kingfishers. Each one patrols a stretch of shoreline it treats as its own.',
  };

  // Female kingfishers are slightly larger than males.
  static override look: Partial<Look> = { femaleSize: 1.03 };

  static override behaviors: BehaviorTable<Megaceryle> = {
    patrol: {
      label: 'Patrol, rattling',
      cue: 'Flies low and direct along the shore in uneven bursts, two or three wingbeats then a short glide, rattling as it goes. You will often hear this bird before you see it.',
    },
  };

  *patrol(): Script {
    yield* this.callThrough(this.shoreRun());
    yield* this.poseTo({ tailAngle: 0.5, crest: 1 }, 0.1);
    yield* this.relax(0.3);
  }

  /**
   * One long run low along the shore, wingtips near the surface [PGC], between a post out on the water and the snag at
   * the other end of the beach ("a high snag" [AU]). From the inner post it first goes out to the end of the water and turns.
   */
  private *shoreRun(): Script {
    // Below its cruising speed, or the run would be over in a moment: the scene is short.
    const low = { land: false, speed: 0.75 };
    if (this.pos.x < 58) {
      const post = this.findPerch(['post'], 'far');
      yield* this.flyTo({ x: 46, y: 3.6 }, low);
      yield* this.flyTo({ x: 80, y: 2.4 }, low);
      return void (yield* post ? this.flyTo(post) : this.settle());
    }
    if (this.pos.x < 80) {
      yield* this.flyTo({ x: 78, y: 2.4 }, low);
      yield* this.flyTo({ x: 89, y: 2.4 }, low);
      yield* this.swingRound(5);
    }
    yield* this.flyTo({ x: 72, y: 2.4 }, low);
    yield* this.flyTo({ x: 46, y: 3.6 }, low);
    const snag = this.findPerch(['snag'], 'near');
    yield* snag ? this.flyTo(snag) : this.settle();
  }
}

export class BeltedKingfisher extends Megaceryle {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Megaceryle alcyon',
    common: 'Belted Kingfisher',
    note: 'Top-heavy, slate-blue, with a ragged crest and a white collar. On pilings and overhanging branches along Discovery Bay all year. The female, unusually, is the more colorful, with a second, rusty belly band.',
  };

  static override ecology: Partial<Ecology> = { habitat: 'beach', call: 'k-k-k-k-k-k-k-k-k (a dry, mechanical rattle)', presence: [2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 2, 2] };

  static override look: Partial<Look> = {
    length: 0.32,
    body: '#4f7396',
    belly: '#f3f1ea',
    band: '#4f7396',
    head: '#4f7396',
    throat: '#f3f1ea',
    wing: '#46688a',
    tail: '#3c5a78',
    beak: '#222222',
    legs: '#333333',
  };
  static override variants: Variants = {
    // Female: a rusty band across the belly below the blue one.
    female: { breast: '#b5582e' },
  };
}

// ========================================================== Pelecaniformes

export abstract class Pelecaniformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Pelecaniformes',
    common: 'Pelicans, herons and ibises',
    note: 'Large waterbirds that catch fish with the bill.',
  };
}

export abstract class Ardeidae extends Pelecaniformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Ardeidae',
    common: 'Herons and egrets',
    note: 'A modified neck vertebra works like a hinge and lets the neck fold into an S and fire the bill forward like a spear. Herons fly with that S tucked in; cranes fly with the neck straight out.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, power: 0.3, agility: 0.2, braking: 0.25, glide: 0.5, flapRate: 2.3, flapDuty: 1 };
  static override ecology: Partial<Ecology> = { perches: [], gait: 'walk', groundSpeed: 2.5, posture: 0.3 };
  static override look: Partial<Look> = { build: 0.35, headSize: 0.42, neckLength: 0.8, legLength: 0.5, tailLength: 0.2, wingSpan: 1.9, beakShape: 'dagger', beakLength: 1.6, legsTrail: true };

  static override behaviors: BehaviorTable<Ardeidae> = {
    forage: {
      eats: 'minnows',
      label: 'Stalk and strike',
      cue: 'Wades in slow motion, one foot placed at a time, neck easing forward. Freezes completely. The strike itself is too fast to follow; then the head comes up and the fish goes down whole.',
    },
  };

  protected override spawn() {
    const water = this.world.habitat.water;
    if (!water) return super.spawn();
    this.pos = { x: water.from + 5, y: this.world.floorY(water.from + 5) };
  }

  /** At rest the neck is drawn back into its S. */
  protected override restingPose() {
    return { ...super.restingPose(), neck: 1.25, neckExt: 0.6 };
  }

  /** The family flight silhouette: head pulled back onto the shoulders. */
  protected override adjustFlightPose() {
    this.pose.neck = 1;
    this.pose.neckExt = 0.3;
  }

  override forage(): Script {
    return this.stalk();
  }

  *stalk(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    // Stands where three slow steps bring its strike onto the minnows.
    const m = this.mealRange();
    // Always in the shallows, never up on the dry sand.
    const x = clamp(m ? rand(m[0], m[1]) - this.size * 1.15 : water.from + rand(3, 7), water.from + 1, this.wadeMax() - this.size * 0.5);
    yield* this.travelTo({ x, y: this.world.floorY(x) });
    this.pose.facing = 1;
    for (let i = 0; i < 3; i++) {
      yield* this.moveOnGround(this.pos.x + this.size * 0.14, 0.35);
      yield* this.poseTo({ neck: 0.75, neckExt: 0.8 + i * 0.1, pitch: 0.1 - i * 0.08 }, 0.7);
      yield* this.wait(rand(0.4, 0.9));
    }
    // A fish comes within reach and it freezes over it, neck cocked.
    this.aimAt({ x: this.pos.x + this.size * 0.75, y: -0.5 });
    yield* this.poseTo({ neck: 0.45, head: -0.4 }, 0.6);
    yield* this.wait(1.4);
    // The strike: bill into the water at the fish.
    yield* this.reachDown({ neck: -0.45, neckExt: 1.25, head: -0.9, pitch: -0.45 }, 0.06, -0.5);
    this.world.burst('splash', this.billTip().x, 0, 8);
    yield* this.wait(0.12);
    this.take(Infinity);
    yield* this.poseTo({ neck: 1.2, neckExt: 1, head: 0.2, pitch: 0.3 }, 0.45);
    yield* this.wait(0.5);
    yield* this.poseTo({ head: 0.7 }, 0.12);
    this.hold(null);
    yield* this.wait(0.4);
    yield* this.relax(0.6);
  }
}

export abstract class Ardea extends Ardeidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Ardea',
    common: 'Great herons',
    note: 'The tall, patient herons that hunt by standing still, in contrast to the smaller egrets that chase and stir.',
  };
}

export class GreatBlueHeron extends Ardea {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Ardea herodias',
    common: 'Great Blue Heron',
    note: 'Four feet tall and motionless at the tideline. In the air: slow, deep wingbeats, neck folded, legs trailing well past the tail. Startled, it leaves with a croak like tearing canvas.',
  };

  static override ecology: Partial<Ecology> = { habitat: 'beach', call: 'FRAAHNK!', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  static override look: Partial<Look> = {
    length: 1.17,
    body: '#7d8fa3',
    belly: '#6f8196',
    neck: '#a9a3a6',
    head: '#f2f2ee',
    cap: '#1f2630',
    wing: '#64768b',
    tail: '#64768b',
    beak: '#d9a52a',
    legs: '#6b6456',
    eye: '#e8d44a',
  };
}

// ========================================================= Charadriiformes

export abstract class Charadriiformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Charadriiformes',
    common: 'Shorebirds, gulls and auks',
    note: 'The birds of the water’s edge, from sandpipers to puffins.',
  };

  /** Blow after blow at a shell, the head drawn well back each time, in `rounds`, until it breaks: from `down`, the pose with the bill at it, `low` its height. */
  protected *hammerShell(down: Pick<NumericPose, 'pitch' | 'neck' | 'head'>, low: number, rounds = 2): Script {
    for (let round = 0; round < rounds; round++) {
      for (let k = 0; k < 5; k++) {
        yield* this.poseTo({ neck: down.neck + 0.8, head: down.head + 0.7, pitch: down.pitch + 0.2 }, 0.1);
        yield* this.reachDown(down, 0.05, low);
        if (k % 2) this.world.burst('chip', this.billTip().x, this.billTip().y, 2);
      }
      yield* this.wait(rand(0.3, 0.5));
    }
  }

  /** With the bill in at a shell, twists the head to and fro to lever it, over `seconds`. */
  protected *twistShell(seconds = 1.1): Script {
    const p = this.pose;
    const at = { ...this.billTip() };
    const { head, pitch } = p;
    yield* this.tween(seconds, (t) => {
      const s = Math.sin(t * Math.PI * 8);
      p.head = head + 0.15 * s;
      p.pitch = pitch + 0.05 * s;
      this.pinBill(at);
    });
  }
}

export abstract class Laridae extends Charadriiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Laridae',
    common: 'Gulls and terns',
    note: 'Long, narrow wings make gulls nearly effortless in a sea breeze: they hang in place facing the wind (kiting) and glide for minutes. They walk well, swim well, and eat anything.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 11,
    agility: 0.55,
    hover: 0.25,
    glide: 0.85,
    flapRate: 3.2,
    flapDuty: 0.5,
    cyclePeriod: 3,
  };

  static override ecology: Partial<Ecology> = { flockSize: 15, flockJuveniles: 0.25, habitat: 'beach', perches: ['post', 'rock', 'log'], gait: 'walk', groundSpeed: 4, posture: 0.1 };
  static override look: Partial<Look> = { build: 0.6, headSize: 0.75, legLength: 0.16, tailLength: 0.3, wingSpan: 2.1, beakShape: 'stout', beakLength: 0.7 };

  static override behaviors: BehaviorTable<Laridae> = {
    forage: {
      eats: { beach: 'wrack', yard: 'worms' },
      label: 'Pick along the tideline',
      cue: 'Walks the drift of seaweed at the tideline, snapping up the kelp flies and sand hoppers that swarm out of it. On a lawn it walks and picks up worms instead.',
    },
    roostTogether: {
      label: 'Loaf together',
      cue: 'The flock stands together on the beach or a spit, resting and preening.',
      flock: true,
    },
    gatherOverFish: {
      label: 'Gather over a school of fish',
      needs: 'water',
      cue: 'When a school of small fish comes to the surface, birds fly in from all sides and hang over it in a noisy crowd, each dropping to snatch a fish and climbing again.',
      flock: true,
    },
  };

  /** Listed by those a source has soaring, not the Bonaparte's Gull and the Common Tern: every source has them flap. */
  *soar(): Script {
    yield* this.soarCircles(11, { x: 58, y: 28 }, 15);
  }

  /** Down to the water at `x` in flight, body and head bent down, until the bill is in it, to pick something from the surface. */
  protected *dipTo(x: number, speed = 0.8): Script {
    yield* this.flyTo({ x, y: -0.1 }, { land: false, speed, bill: true, hold: { pitch: -0.45, neck: -0.5, head: -1 } });
    this.world.burst('splash', this.billTip().x, 0, 3);
  }

  /** In a flock it paddles only while there is a clear place for it in the narrow strip of shallows. */
  protected override outOfBox(key: string): boolean {
    return super.outOfBox(key) || (key === 'footPaddle' && this.paddle.wet && !!this.flock?.on && this.paddleSpot() === null);
  }

  /** A place in the shallows it can stand in, clear of the others; null if there is none. */
  private paddleSpot(): number | null {
    const from = this.world.habitat.water?.from;
    if (from === undefined) return null;
    const free = Array.from({ length: 6 }, () => rand(from + 0.8, this.standMax)).filter((x) => this.clearOf({ x, y: this.world.floorY(x) }, MIN_GAP + 0.05));
    return free[0] ?? null;
  }

  /**
   * The crowd over a school of fish: everyone heads for the same patch of water, from both sides, then hovers, drops to
   * the surface and climbs again with a fish a few times, swallowing it out at the edge of the crowd. The patch comes from the flock's plan, so every bird goes to the same one.
   */
  *gatherOverFish(): Script {
    const water = this.world.habitat.water;
    if (!water) return yield* this.soar();
    const u = (((this.flock?.course.to ?? rand(0, 100)) * 7.31) % 1 + 1) % 1;
    // Room to come in from beyond it too.
    const x0 = water.from + 10 + u * Math.max(0, 80 - water.from - 10);
    this.flock?.moveTo(x0);
    const rank = this.flock?.station(this).rank ?? 0;
    const school = { gone: false };
    if (rank === 0) {
      // The school milling round just under the surface, and small fish flicking up out of the water over it, the
      // whole time the crowd is there.
      const swim = this.schoolOfFish(x0, school, 40, 10);
      let next = 0;
      this.others = (dt) => {
        swim(dt);
        if (school.gone || (next -= dt) > 0) return;
        next = rand(0.15, 0.4);
        this.world.emit('fish', clamp(x0 + rand(-7, 7), water.from + 2, 97), 0.1, { vx: rand(-1.5, 1.5), vy: rand(3, 5), gravity: 14, floor: 0, life: 0.7 });
      };
    }
    // Each keeps to a place of its own in the crowd, spread along the school and in height, so it is no tangle.
    const c = x0 + 18 * ((rank * 0.618) % 1) - 9, high = 4 + 9 * ((rank * 0.755) % 1);
    yield* this.wait(this.stagger * 1.5);
    // From all sides: every other bird swings round to come in over the school from the far side.
    if (rank % 2) {
      const far = this.pos.x < x0 ? 1 : -1;
      yield* this.flyTo({ x: clamp(x0 + far * 17, water.from + 2, 97), y: rand(13, 17) }, { land: false });
    }
    yield* this.flyTo({ x: clamp(c + rand(-1, 1), water.from + 2, 97), y: high }, { land: false });
    // The first bird keeps at it until the rest have had theirs: the school stays as long as it does.
    const more = () => rank === 0 && this.group.some((b) => b !== this && b.current === this.current && !b.met);
    for (let i = 0; i < 4 || (i < 9 && more()); i++) {
      // It drops and climbs back toward its place, so the crowd stays over the school.
      const off = this.pos.x - x0;
      const dir = Math.abs(off) > 7 ? (off > 0 ? -1 : 1) : Math.abs(c - this.pos.x) > 1.5 ? (Math.sign(c - this.pos.x) as 1 | -1) : this.pose.facing;
      // It hangs where it is before each drop (as long as it can hover), so the drop starts from there, not from a
      // fast pass that has to swing round to come back down, and it turns round, if it has to, while it hangs.
      this.pose.facing = dir;
      yield* this.hoverFor(rand(0.3, 0.8));
      // The climb swings up out of the drop as wide as the bird turns; a climb point any closer it would overshoot and loop back to.
      const x = this.pos.x;
      const drop = clamp(x + dir * (0.45 * this.size + rand(0.5, 1.5)), x0 - 10, x0 + 10);
      yield* this.dipTo(clamp(drop, water.from + 2, 97), 1.2);
      // Up with a fish, swallowed out at the edge of the crowd.
      this.hold('fish');
      yield* this.flyTo({ x: clamp(this.pos.x + dir * (this.turnRadius + rand(0, 2)), water.from + 2, 97), y: high }, { land: false });
      this.hold(null);
    }
    school.gone = true;
    this.met++;
    // Home to the beach, out of the flock's room over the school: held to it, they would crowd the shallows at its edge.
    this.roaming = true;
    yield* this.settle();
    yield* this.relax();
  }

  /** Foot-paddling: stamps per foot a second, seconds a bout, bouts, and whether it stands in the shallows, not on wet sand. */
  protected paddle = { hz: 14 / (2 * Math.PI), seconds: 1.6, bouts: 3, wet: true };

  /** Treads fast in one spot, stops, and strikes at what came up in front of it. Listed by the gulls (PADDLE), not the terns. */
  *footPaddle(): Script {
    const water = this.world.habitat.water;
    const { hz, seconds, bouts, wet } = this.paddle;
    // Its place is taken before it goes, and it goes there exactly.
    const spot = wet && water ? this.paddleSpot() ?? rand(water.from + 0.8, this.standMax) : null;
    const dry = () => (this.mealRange(true) ? this.foodSpot(18).x : water ? water.from - 2 : this.pos.x);
    let x = spot ?? dry();
    for (let k = 0; k < 12 && spot === null && !this.clearOf({ x, y: 0 }, MIN_GAP + 0.05); k++) x = dry();
    const to = (this.claim = { x, y: this.restY(x) });
    yield* this.travelTo(to, true);
    for (let bout = 0; bout < bouts; bout++) {
      // Facing the food (or the animal it saw), so what comes up is where it will strike.
      this.turnToFood(() => this.pos.x + this.pose.facing * this.groundReach);
      yield* this.tread(seconds, hz);
      yield* this.wait(0.2);
      yield* this.peck(Math.ceil(rand(1, 3)));
    }
    yield* this.relax();
    // Out of the narrow strip of shallows again, to leave it to the next.
    if (this.flock?.on && spot !== null) yield* this.moveOnGround(this.clearSpot(water!.from - 9, 5).x);
  }

}

/** Foot-paddling, for the gulls that do it (Laridae.footPaddle). */
export const PADDLE: BehaviorSpec = {
  eats: { yard: 'worms', beach: 'sandCritters' },
  label: 'Foot-paddle',
  feeding: true,
  cue: 'Stands in an inch of water at the tide\'s edge and treads fast, one foot then the other. This stirs small crustaceans and other animals up from the sand, and it stops to peck them from the surface.',
};

export abstract class Larus extends Laridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Larus',
    common: 'Large white-headed gulls',
    note: 'The big four-year gulls. All of them give the long call, the display everyone thinks of as “the seagull sound.”',
  };

  // Long and tapering in all of them (Audubon and BirdWeb for the Glaucous-winged; the others fly and look alike, Bent 1921).
  static override look: Partial<Look> = { wingShape: 'pointed' };

  static override behaviors: BehaviorTable<Larus> = {
    dropShellfish: {
      eats: 'clams',
      label: 'Drop a clam on the rocks',
      feeding: true,
      needs: 'rocks',
      cue: 'Carries a clam into the air, drops it on the rocks and follows it down. If the shell holds, it picks the clam up and drops it again.',
    },
    footPaddle: PADDLE,
    longCall: {
      label: 'Long call',
      cue: 'Head goes down to the feet, then is thrown up and back as the bird trumpets a long series of notes. A territorial announcement, given standing.',
    },
  };

  dropShellfish(): Script {
    return this.dropOnRocks();
  }

  *longCall(): Script {
    yield* this.settle();
    yield* this.poseTo({ neck: -0.3, head: -1, pitch: -0.2 }, 0.3);
    yield* this.wait(0.3);
    this.say(this.ecology.call, 3);
    yield* this.poseTo({ neck: 1.35, head: 0.9, pitch: 0.3, beakOpen: 1 }, 0.3);
    for (let i = 0; i < 7; i++) {
      yield* this.poseTo({ beakOpen: 0.4 }, 0.12);
      yield* this.poseTo({ beakOpen: 1 }, 0.12);
    }
    yield* this.relax(0.4);
  }
}

export class GlaucousWingedGull extends Larus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Larus glaucescens',
    common: 'Glaucous-winged Gull',
    note: 'The default big gull of the Salish Sea. Pale gray back with wingtips the same gray (no black), pink legs, and a red spot on the bill. Loafing flocks gather on beaches and spits, and young birds, plain gray-brown with a black bill through their first year, mix in with the adults.',
  };

  static override ecology: Partial<Ecology> = { scenes: { yard: 1 }, call: 'keow… keow… kyow-kyow-kyow-kyow!', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  // research/birds/laridae.md (BirdWeb, Audubon, All About Birds, O'Donnell 2008, Porter 1980, Phillips et al. 2005).
  static override behaviors: BehaviorTable<GlaucousWingedGull> = {
    soar: {
      label: 'Soar',
      cue: 'Soars and glides on long, pointed wings, then flies on with slow wingbeats. The pointed, tapering wing looks quite unlike an eagle\'s broad, flat plank.',
    },
    roostTogether: {
      label: 'Loaf together',
      cue: 'Away from low tide, flocks gather on a beach, spit or rock above the wash. They sit and sleep or stand and preen.',
    },
    gatherOverFish: {
      label: 'Gather over a school of fish',
      needs: 'water',
      cue: 'When a school of small fish comes to the surface, gulls fly in from all sides and gather over it in a noisy crowd. Each drops to snatch a fish from the surface, then flies to the edge of the crowd to swallow it.',
    },
    footPaddle: {
      label: 'Foot-paddle',
      cue: 'Stands on wet sand at the tideline, or on a soaked lawn, and treads rapidly in place, both feet stamping in turn, for several seconds at a time. The treading brings buried animals or worms up; then it pauses and strikes at what has come up in front of it.',
    },
  };

  // About 3.2 stamps per foot a second, in bouts of 4 s or more, on a lawn or wet sand (O'Donnell 2008).
  protected override paddle = { hz: 3.2, seconds: 4, bouts: 2, wet: false };

  override *roostTogether(): Script {
    yield* super.roostTogether({ spacing: 1 });
  }

  // After the circles it flies on, flapping slowly, to somewhere new.
  override *soar(): Script {
    yield* super.soar();
    yield* this.fly();
  }

  static override look: Partial<Look> = {
    length: 0.6,
    body: '#f5f5f2',
    belly: '#fbfbf9',
    head: '#f5f5f2',
    wing: '#9ea7b0',
    tail: '#f5f5f2',
    beak: '#e8c020',
    legs: '#e59aa0',
    eye: '#222222',
  };
  static override variants: Variants = {
    // First year: plain gray-brown all over with a black bill.
    juvenile: { body: '#a8a29a', belly: '#b4aea6', head: '#aaa49c', wing: '#8e8880', tail: '#7a746c', spots: '#8a8278', beak: '#2a2a2a', legs: '#d09098' },
  };
}
