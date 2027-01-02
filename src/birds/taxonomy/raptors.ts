/**
 * Birds of prey: the rest of the hawks (Accipitriformes, extending waterside.ts),
 * New World vultures, falcons and owls. Each order is small here, so they share a file.
 */
import { Bird, clamp, drawnFlapRate, ease, rand, TAU, type NumericPose } from '../core/Bird';
import type { BehaviorTable, Ecology, FlightProfile, Look, PerchKind, Script, Taxon, Variants, Vec } from '../core/traits';
import { flockSpots, type World } from '../core/World';
import { AmericanRobin } from './passeriformes';
import { HouseSparrow } from './seedeaters';
import { Dunlin } from './shorebirds';
import { Accipitridae, Accipitriformes } from './waterside';

// ============================================================== Osprey

export abstract class Pandionidae extends Accipitriformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Pandionidae',
    common: 'Osprey',
    note: 'One species, found on every continent but Antarctica. It eats almost nothing but fish. Spiny pads under the toes, an outer toe that swings backward and nostrils that close let it plunge feet-first and hold a slippery fish.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 11,
    power: 0.4,
    agility: 0.35,
    braking: 0.3,
    hover: 0.4,
    glide: 0.7,
    flapRate: 4,
    flapDuty: 0.6,
    cyclePeriod: 3,
    // Set wings held above horizontal [AU].
    setWing: 0.35,
  };

  static override ecology: Partial<Ecology> = { perches: ['post', 'treetop'], gait: 'walk', groundSpeed: 2, posture: 0.5 };

  static override behaviors: BehaviorTable<Pandionidae> = {
    forage: {
      eats: 'baitfish',
      label: 'Hover and plunge',
      needs: 'water',
      cue: 'Flies slowly 30 to 100 feet over the water, stops and hovers with its legs dangling, then dives. At the last second it throws its wings back and its feet forward and hits the water feet-first in a big splash, often going right under. It rises heavily, shakes like a dog in midair and carries the fish head-first, one foot ahead of the other. A Bald Eagle’s strike is a dry snatch from the surface.',
    },
  };

  /** How high over the water it searches and hovers, in the scene. */
  protected searchHeight = 32;

  override forage(): Script {
    return this.plungeDive();
  }

  *plungeDive(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    // Where it goes in: at the fish, or out where the water is deep enough to go right under.
    const x = clamp(this.preySpot({ x: water.from + rand(24, 26), y: 0 }).x, water.from + 24, water.from + 26);
    // It comes back toward the shore to dive.
    this.showAsHeld('fish', -1);
    // The search: one slow pass over the water high up (30 to 100 ft [WM]; heights in the scene are relative), round in
    // a level turn, and back to where it saw the fish.
    const y = this.searchHeight;
    yield* this.flyTo({ x: water.from + 4, y }, { land: false });
    yield* this.flyTo({ x: 88, y }, { land: false, speed: 0.42 });
    yield* this.swingRound(3.5, false, 0.42);
    yield* this.flyTo({ x: x + 3, y: y - 1 }, { land: false, speed: 0.4 });
    // Hangs there "fanning its wings and letting its legs dangle" [WM].
    yield* this.hoverFor(2.5, { aim: -0.9, feet: 1 });
    // Dives between 45 degrees and nearly vertical [WM]; "at the last second" the wings go back and the talons forward
    // [POOLE-snippet]; "disappears completely beneath the water with a dramatic splash" [WM].
    yield* this.plungeAt(x, {
      speed: 1.7, depth: 4, splash: this.size * 1.3,
      fold: { sweep: 0.4, raise: 0.55, pitch: -1, twist: 0 },
      strike: { pitch: -0.1, neck: 0.1, head: -0.6, flap: 0.75, sweep: 0.9, feet: 2 },
    });
    // "Rises heavily from the water" [AU]: a moment laboring at the surface, slow deep beats, then the shake.
    const dir = this.pose.facing;
    yield* this.heaveOut({ x: this.pos.x + dir * 9, y: 12 });
    this.stroke = { flapDuty: 1 };
    yield* this.shakeOff(this.flyTo({ x: this.pos.x + dir * 12, y: 14 }, { land: false, speed: 0.45 }));
    this.stroke = {};
    yield* this.toPerch();
    for (let i = 0; i < 3; i++) yield* this.peck(1, 1.2);
    yield* this.relax();
  }
}

export abstract class Pandion extends Pandionidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Pandion',
    common: 'Ospreys',
    note: 'The only genus in its family.',
  };
}

export class Osprey extends Pandion {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Pandion haliaetus',
    common: 'Osprey',
    note: 'Dark above and white below, with a dark eye stripe and long, narrow wings kinked at the wrist in flight. The female usually has a streaked necklace; the male’s breast is plainer, often clean white. Summer only: arrives in late March or early April, fishes Discovery Bay and the Gardiner shoreline, and is mostly gone by October.',
  };

  static override ecology: Partial<Ecology> = { scenes: { yard: 1 },
    habitat: 'beach',
    call: 'chewk-chewk-chewk (a whistled, rising chirp)',
    presence: [0, 0, 0, 1, 2, 2, 2, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.58,
    build: 0.55,
    headSize: 0.6,
    tailLength: 0.3,
    wingSpan: 2.9,
    wingShape: 'kinked',
    legLength: 0.15,
    body: '#4a382a',
    belly: '#f6f3ec',
    head: '#f6f3ec',
    cap: '#5a4636',
    eyeLine: '#3b2a1e',
    wing: '#44332a',
    tail: '#6b5a4c',
    underwing: '#efece4',
    beak: '#2b2b2b',
    legs: '#8c9aa5',
  };
  static override variants: Variants = {
    // Female: usually a streaked band across the breast, where most males are plain white [ABSA, AR] (research/birds/pandionidae.md).
    female: { band: '#6a5240' },
  };
}

// ===================================================== Buteo, Accipiter, Circus

export abstract class Buteo extends Accipitridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Buteo',
    common: 'Buteo hawks',
    note: 'Broad-winged, short-tailed hawks of open country. They hunt from a high perch or from the air with very little flapping.',
  };

  // Wings set in a V, higher or lower by species, seen a little from below so that both show.
  static override flight: Partial<FlightProfile> = { setWing: 0.12, fromBelow: 0.2, wingEase: 0.15 };
  static override ecology: Partial<Ecology> = { perches: ['post', 'treetop'] };
  static override look: Partial<Look> = { build: 0.65, headSize: 0.7, tailLength: 0.38, tailShape: 'fan', wingSpan: 2.2 };

  static override behaviors: BehaviorTable<Buteo> = {
    kite: {
      eats: 'openVoles',
      label: 'Kite on the wind',
      feeding: true,
      cue: 'Hangs almost motionless over one spot on set wings, riding the wind and watching for voles, then drops on one feet first. Gulls kite too, but a buteo’s wings are broad and rounded.',
    },
  };

  *kite(): Script {
    yield* this.hangAndDrop(24, [7], 1);
  }

  /** Hangs in the wind `height` up, `hangs` times (see hangInWind), with a vole a little ahead of it, and drops on that. */
  protected *hangAndDrop(height: number, hangs: number[], kite: number): Script {
    const vole = this.preySpot(this.groundSpot(this.mid + this.inward * 12, 2));
    // Round to its right first, away from the trees, to come up to it on one course, into the wind.
    if (this.pos.x < vole.x + 16) yield* this.flyTo({ x: vole.x + 20, y: height }, { land: false });
    yield* this.hangOver({ x: vole.x + this.size * 0.75, y: 0 }, height, hangs, { speed: 0.6, shift: 7, hang: (s) => this.hangInWind(s, kite) });
    yield* this.carryToPerch(vole);
  }

  /** Sits and watches, for minutes in the real bird, and swoops. */
  *perchHunt(): Script {
    yield* this.pounceFromPerch(() => this.relax(0.2), (vole, under) => this.carryToPerch(vole, under), { slant: 0.4, watch: 5 });
  }
}

export class RedTailedHawk extends Buteo {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Buteo jamaicensis',
    common: 'Red-tailed Hawk',
    note: 'Brown above with a pale, streaky belly band, dark bars on the front edge of the underwing and a rusty tail on adults. The common hawk over the Miller Peninsula clearings all year, usually on a pole or treetop.',
  };

  static override ecology: Partial<Ecology> = { scenes: { beach: 1 },
    call: 'keeeeer (a hoarse, descending scream)',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  // research/birds/accipitridae.md, Red-tailed Hawk.
  static override behaviors: BehaviorTable<RedTailedHawk> = {
    forage: {
      eats: 'voles',
      label: 'Hunt from a perch',
      cue: 'Sits upright on a treetop, a high limb or a pole and watches the ground for many minutes. When it sees a vole it swoops down, grabs it in its feet and carries it up to a perch to eat.',
    },
    soar: {
      label: 'Soar',
      cue: 'Wide, slow circles with hardly a wingbeat, the wings raised in a very slight V. A Rough-legged Hawk’s V is clearer, and a Bald Eagle holds its wings flat.',
    },
  };

  // High up, and often not at the very top [LEY].
  protected override huntsFrom: PerchKind[] = ['treetop', 'branch', 'snag'];

  override forage(): Script {
    return this.perchHunt();
  }

  static override look: Partial<Look> = {
    length: 0.55,
    body: '#6b4f3a',
    belly: '#efe6d6',
    head: '#6a5040',
    band: '#5a3d2a',
    wing: '#5b4333',
    tail: '#b5532a',
    underwing: '#e9dfcf',
    beak: '#4a4a45',
    legs: '#e0c050',
    eye: '#4b3320',
  };
  static override variants: Variants = {
    // Juvenile: the tail is brown with narrow dark bands, not red; a pale eye.
    juvenile: { tail: '#8a7058', eye: '#c8b080' },
  };
}

/** One of the birds of the flock in the scene: a sparrow, or a sandpiper on the beach. */
function flockBird(world: World): Bird {
  if (world.habitat.ground !== 'sand') return flockSparrow(world);
  const dunlin = new Dunlin(world, false);
  const brown = '#9a8c78', pale = '#f0ece4';
  Object.assign(dunlin.look, { body: brown, head: brown, wing: brown, tail: brown, breast: brown, belly: pale });
  dunlin.scale(0.65);
  return dunlin;
}

/** One of the small-bird flock a hawk or falcon is after: the size and plain brown it is drawn with (smallBird in drawFood.ts). */
function flockSparrow(world: World): Bird {
  const sparrow = new HouseSparrow(world, false, 'female');
  const brown = '#7a5f45', pale = '#c9b89a';
  Object.assign(sparrow.look, { body: brown, head: brown, cap: brown, wing: brown, tail: brown, belly: pale, breast: pale, eyeLine: undefined, wingBar: undefined });
  sparrow.scale(0.65);
  return sparrow;
}

export abstract class Accipiter extends Accipitridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Accipiter',
    common: 'Accipiter hawks',
    note: 'Short rounded wings, a long tail and long legs, built to turn through branches after small birds. They hunt by surprise at close range rather than by soaring.',
  };

  // Flap, flap, flap, glide: a quick burst of beats and a short coast on flat wings, seen a little from below so that they show.
  static override flight: Partial<FlightProfile> = {
    setWing: 0.12,
    fromBelow: 0.2,
    wingEase: 0.1,
    cruiseSpeed: 12,
    power: 0.6,
    agility: 0.8,
    braking: 0.5,
    glide: 0.5,
    flapRate: 5,
    flapDuty: 0.6,
    cyclePeriod: 1.2,
  };

  static override ecology: Partial<Ecology> = { perches: ['branch', 'treetop'], groundSpeed: 2.5 };
  static override look: Partial<Look> = { build: 0.5, headSize: 0.7, tailLength: 0.6, wingSpan: 2, legLength: 0.3, eye: '#c8452a' };

  /** The bird it is after, feeding by the flock. */
  protected abstract quarry(): Bird;

  // Two of three dashes miss, as accipiters' attacks do on average (Toland 1986: 33% succeed).
  override forage(): Script {
    return this.dashFromCover(() => this.quarry());
  }

  /**
   * The dash from hiding, over and over: out from behind the conifer and down, level at `height` toward the shrub, which stands
   * between the hawk and the birds feeding on the ground past it (the flock, and nearest the shrub one that `quarry` makes),
   * up over the top hugging it, and at that one feet first in a burst of speed as they all go up. The first `misses` slip
   * past the feet, and it swings round back into cover; the last is carried off to a branch and eaten.
   */
  protected *dashFromCover(quarry: () => Bird, { misses = 2, height = 3.5 }: { misses?: number; height?: number } = {}): Script {
    let caught = this.pos;
    for (let i = 0; i <= misses; i++) {
      yield* this.intoCover();
      const [lo, hi] = this.mealRange() ?? [44, 56];
      const dir = this.pos.x < (lo + hi) / 2 ? 1 : -1;
      const [near, far] = dir > 0 ? [lo, hi] : [hi, lo];
      this.pose.facing = dir;
      if (this.meal) this.world.gather(this.meal.kind, dir, this);
      const bird = quarry();
      const prey = this.landQuarry(bird, { x: far + dir * 2.3, y: 0 }, dir);
      yield* this.lookAround(i ? 2 : 3);
      yield* this.poseTo({ pitch: 0.1, neck: 0.5, crouch: 0.3 }, 0.2);
      this.hiding = false;
      yield* this.flyTo({ x: this.pos.x + dir * 10, y: height }, { land: false });
      yield* this.flyTo({ x: near - dir * 3, y: height }, { land: false, speed: 1.2 });
      // They all go up as it comes over the shrub. Where the feet meet the one it is after, and where that one is by then.
      this.startlePrey();
      const strike = Accipiter.GRAB;
      const tip = this.feetIn(strike, dir);
      const meet = { x: far + dir * 2.7, y: height + 1.5 };
      const mark = { x: meet.x - tip.x, y: meet.y - tip.y };
      const miss = i < misses;
      const mid = bird.size * 0.3;
      const to = miss ? { x: meet.x + dir * 3, y: meet.y + 2.5 } : { x: meet.x, y: meet.y - mid };
      const from = this.pos.x;
      const rise = () => prey.rise(clamp((1.2 * (this.pos.x - from)) / (mark.x - from), 0, 1), to);
      yield* this.alongside(this.flyTo({ x: near + dir * 4, y: height + 5 }, { land: false, speed: 1.3 }), rise, { after: true });
      yield* this.alongside(this.flyTo(mark, { land: false, speed: 1.5, hold: strike }), rise, { after: true });
      this.world.burst('leaf', meet.x, meet.y, 6, dir);
      if (miss) {
        // It slips out of reach over the feet, still thrown out as the hawk goes on under it.
        prey.flee();
        yield* this.flyTo({ x: mark.x + dir * 7, y: mark.y }, { land: false, speed: 1.1, hold: strike });
        yield* this.flyTo({ x: mark.x + dir * 13, y: 13 }, { land: false });
        yield* this.swingRound(5);
      } else {
        caught = this.footTip();
        // The feet close on its back and it goes along in them for a moment.
        yield* this.alongside(this.flyTo({ x: mark.x + dir * 5, y: mark.y + 0.5 }, { land: false, speed: 1.1, hold: strike }), () => {
          const foot = this.footTip();
          prey.rise(1, { x: foot.x, y: foot.y - mid });
        }, { after: true });
      }
    }
    // The bird is a bundle in the feet from here on, as big as its body was; the take is where they closed on it.
    const { size } = this.party[0];
    this.dismiss();
    this.takeQuarry(size, caught);
    yield* this.toPerch(['branch']);
    yield* this.eatCatch();
    yield* this.relax();
  }
}

// research/birds/accipitridae.md, Cooper's Hawk.
export class CoopersHawk extends Accipiter {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Accipiter cooperii',
    common: 'Cooper’s Hawk',
    note: 'Crow-sized, with a blue-gray back, a dark cap that stands out from a paler nape, and a long, rounded, white-tipped tail. Regular around Miller Peninsula yards wherever birds gather, mostly outside the summer months.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'kak-kak-kak-kak (a fast, flicker-like chatter)',
    presence: [2, 2, 2, 2, 1, 1, 1, 1, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.43,
    wingSpan: 2.05,
    tailShape: 'fan',
    body: '#5a6b78',
    belly: '#f1e8dd',
    head: '#5a6b78',
    cap: '#3d4a55',
    breast: '#c98f6e',
    wing: '#51616d',
    tail: '#55616b',
    beak: '#4a4a45',
    legs: '#e8c040',
  };
  static override variants: Variants = {
    // Juvenile: brown above, white below with fine brown streaks; a yellow eye.
    juvenile: { body: '#6a5240', head: '#6a5240', cap: '#5a4434', wing: '#5e4838', tail: '#6a5848', breast: undefined, spots: '#6a4a34', eye: '#d8c040' },
  };

  static override behaviors: BehaviorTable<CoopersHawk> = {
    forage: {
      eats: 'flock',
      label: 'Ambush dash',
      cue: 'Waits out of sight in the trees, then comes across the yard fast and low, a few feet off the ground, with a shrub or hedge between it and the birds. They scatter as it bursts in, and most dashes miss. When one works, it grabs a bird in its feet, usually one about the size of a robin or a jay, and carries it off to eat. Compare its size, and how steady its flight is, with the other accipiter.',
    },
  };

  protected override quarry(): Bird {
    return new AmericanRobin(this.world, false);
  }
}

export class SharpShinnedHawk extends Accipiter {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Accipiter striatus',
    common: 'Sharp-shinned Hawk',
    note: 'Jay-sized with a small, round head, a square-tipped tail and pencil-thin legs. Scarcer than Cooper’s Hawk at Miller Peninsula, mostly seen in fall and winter hunting the songbird flocks in yards and hedgerows.',
  };

  // 3 to 6 quick, shallow beats, then a short glide [HW-S, AAB-LH].
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, agility: 0.9, flapRate: 7, flapBurst: [3, 6], flapDepth: 0.7 };

  static override ecology: Partial<Ecology> = {
    call: 'kik-kik-kik-kik (higher and thinner than Cooper’s)',
    presence: [1, 1, 1, 1, 0, 0, 0, 1, 1, 2, 2, 1],
  };

  static override look: Partial<Look> = {
    length: 0.3,
    headSize: 0.6,
    wingSpan: 2,
    legLength: 0.35,
    tailShape: 'square',
    body: '#5f707d',
    belly: '#f1e8dd',
    head: '#5f707d',
    breast: '#d0875a',
    wing: '#56666f',
    tail: '#55616b',
    beak: '#4a4a45',
    legs: '#e8c040',
  };
  static override variants: Variants = {
    // Juvenile: brown above, white below with thick brown streaks; a yellow eye.
    juvenile: { body: '#6a5240', head: '#6a5240', wing: '#5e4838', tail: '#6a5848', breast: undefined, spots: '#7a4a2e', eye: '#d8c040' },
  };

  // research/birds/accipitridae.md, Sharp-shinned Hawk.
  static override behaviors: BehaviorTable<SharpShinnedHawk> = {
    forage: {
      eats: 'flock',
      label: 'Ambush dash',
      cue: 'Waits hidden among the branches, then bursts out fast and low, following the ground and keeping hedges and shrubs between it and the small birds, so they don’t see it until the last moment. They scatter, and most dashes miss. When one works, it grabs a bird about the size of a sparrow in its feet and carries it off. Compare its size and its quick, snappy wingbeats, a few and then a short glide, with the other accipiter.',
    },
    soar: {
      label: 'Soar',
      cue: 'Circles tightly on spread wings, mostly on migration, with a few quick flaps between glides.',
    },
  };

  protected override soarRadius = 9;

  protected override quarry(): Bird {
    return flockSparrow(this.world);
  }
}

export abstract class Circus extends Accipitridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Circus',
    common: 'Harriers',
    note: 'Long-winged, long-tailed hawks that hunt by flying low over marsh and grass. An owl-like facial disc helps them locate prey by sound.',
  };

  static override flight: Partial<FlightProfile> = { 
    cruiseSpeed: 10, power: 0.35, agility: 0.5, braking: 0.3, glide: 0.7, hover: 0.4, flapRate: 3.2, flapDuty: 0.3, cyclePeriod: 3,
    // Glides often, the wings in a shallow V, tilting and rocking on them [ADFG-H, MDC-H, ADW-H] (research/birds/accipitridae.md).
    setWing: 0.25, teeter: 0.4, wingEase: 0.15,
  };
  static override ecology: Partial<Ecology> = { perches: ['post', 'log', 'rock'], groundSpeed: 2.5 };
  static override look: Partial<Look> = { build: 0.4, headSize: 0.7, tailLength: 0.6, tailShape: 'square', wingSpan: 2.3, legLength: 0.3 };

  static override behaviors: BehaviorTable<Circus> = {
    // Slightly raised, rocking like a vulture [ADFG-H, MDC-H, RRP] (research/birds/accipitridae.md).
    soar: {
      label: 'Soar',
      cue: 'Wide circles without flapping, the long wings raised a little above level in a shallow V, tilting and rocking from side to side. A Turkey Vulture rocks too, with its wings in a deeper V; a Bald Eagle’s are flat as a plank.',
    },
    forage: {
      eats: 'voles',
      label: 'Quarter low over the ground',
      cue: 'Glides back and forth a few feet above the grass with wings held in a shallow V, rocking from side to side as it looks and listens for voles. A Turkey Vulture holds its wings the same way but doesn’t hunt this low. When it finds one it hovers a moment, then drops feet-first into the grass.',
    },
  };

  override forage(): Script {
    return this.quarter();
  }

  *quarter(): Script {
    // Low back-and-forth over open ground, head down, level round at each end; it hovers over what it heard and drops on it.
    const [a, far] = this.mealRange(true) ?? (this.pos.x < 30 ? [this.pos.x, 52] : [8, this.pos.x]);
    // The passes run on past a small patch of voles, long enough to show the glide.
    const b = Math.max(far, this.world.clampLand(a + 36));
    let t = 0;
    const look = (dt: number) => {
      if (this.airborne) t += dt;
      this.pose.head = -Math.min(1, t * 2) * (0.6 + 0.2 * Math.sin(t * 1.9));
    };
    yield* this.alongside(this.quarterOver(a, b, 5, 2, 0.65, { glide: true, swing: 5 }), look, { after: true });
    yield* this.alongside(this.swingRound(5, true, 0.6), look, { after: true });
    const mark = this.preySpot(this.groundSpot(this.pos.x + this.pose.facing * 10, 2));
    yield* this.alongside(this.flyTo({ x: mark.x, y: 8 }, { land: false, speed: 0.6 }), look, { after: true });
    // Not hangOver: its look down runs on through the approach.
    yield* this.hoverFor(1.4, { aim: -1 });
    yield* this.grab(mark, 3, { pose: { pitch: 0.2, neck: 0.3, head: -0.8, flap: 0.6 }, mantle: 0.45, tear: { pitch: -0.6, neck: -1.6, head: -2.2, crouch: 0.3 } });
  }
}

export class NorthernHarrier extends Circus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Circus hudsonius',
    common: 'Northern Harrier',
    note: 'A white rump patch above a long tail marks every plumage. Adult males are pale gray, females brown with a streaked buff belly, and juveniles brown with plain orange-brown underparts. Winters over the marsh and grass at Gardiner and the head of Discovery Bay, October to March.',
  };

  static override ecology: Partial<Ecology> = { scenes: { yard: 1 },
    habitat: 'beach',
    call: 'kek-kek-kek-kek (thin and rapid, rarely heard)',
    presence: [2, 2, 2, 1, 0, 0, 0, 1, 1, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.5,
    body: '#8e99a3',
    belly: '#f4f1ea',
    head: '#8e99a3',
    eyeRing: '#d8d4cb',
    wing: '#8e99a3',
    tail: '#d3d5d6',
    rump: '#ffffff',
    beak: '#3a3a3a',
    legs: '#e8c040',
  };
  static override variants: Variants = {
    // Female: brown above with a streaked buff belly; the white rump patch is the same.
    female: { body: '#7a5a3e', head: '#7a5a3e', wing: '#6e5038', tail: '#9a7a58', belly: '#d8c0a0', spots: '#7a5a3e', eyeRing: '#c8b498' },
    // Juvenile: dark brown above with plain, warm cinnamon underparts.
    juvenile: { body: '#5e4430', head: '#5e4430', wing: '#54402e', tail: '#8a6a4a', belly: '#c88a5a', eyeRing: '#c8a47a' },
  };
}

// =============================================================== Vultures

export abstract class Cathartiformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Cathartiformes',
    common: 'New World vultures',
    note: 'Scavengers with bare heads and weak feet that cannot grip prey. Unrelated to Old World vultures, and unlike hawks they find carrion partly by smell.',
  };

  static override look: Partial<Look> = { beakShape: 'hook' };
}

export abstract class Cathartidae extends Cathartiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Cathartidae',
    common: 'New World vultures',
    note: 'Big, light-bodied soaring birds that look for rising air before they leave the roost, so they appear late in the morning. They spread their wings to the sun to warm up and dry out.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 12,
    power: 0.3,
    agility: 0.2,
    braking: 0.2,
    glide: 0.95,
    flapRate: 2.5,
    flapDuty: 0.15,
    cyclePeriod: 6,
    ceiling: 50,
    // Soars with the wings raised in a shallow V and rocks from side to side on them (BirdWeb, Audubon, All About Birds).
    setWing: 0.22,
    teeter: 0.3,
  };

  static override ecology: Partial<Ecology> = { flockSize: 4, perches: ['treetop', 'snag', 'post'], gait: 'walk', groundSpeed: 2.5, posture: 0.5 };
  static override look: Partial<Look> = { build: 0.55, headSize: 0.45, tailLength: 0.4, wingSpan: 2.6, legLength: 0.2 };

  static override behaviors: BehaviorTable<Cathartidae> = {
    forage: {
      label: 'Find carrion',
      cue: 'Flies low over open ground or just above the trees on wings raised in a V, rocking as it goes, working back and forth over one spot. On the ground it moves in hops. It finds carrion by smell, which few birds can do, even when the carrion is hidden under cover.',
      eats: 'carrion',
    },
    teeterSoar: {
      label: 'Teeter-soar',
      cue: 'Sails low over open ground and along the edges of trees on wings held up in a shallow V, tipping from side to side as if unsteady and almost never flapping. Two-toned underwings: dark wing linings, silvery flight feathers. An eagle usually holds its wings flat.',
    },
    sunWings: {
      label: 'Spread wings in the sun',
      cue: 'Perched upright with both wings held wide open and its back square to the sun, still for minutes at a time (up to about 19), usually on a cold or wet morning once direct sun reaches it.',
    },
    kettle: {
      label: 'Kettle on a thermal',
      cue: 'A group circles together on rising warm air, climbing as it circles.',
      flock: true,
    },
    sunTogether: {
      label: 'Spread wings at the roost',
      cue: 'Several birds sit on the same snag or treetop in the morning, each with its wings held wide open to the sun, before any of them leaves to soar.',
      flock: true,
    },
  };

  /** Seconds it holds its wings open to the sun (the real bird: minutes, up to about 19). */
  protected sunTime = 6;

  override forage(): Script {
    return this.carrionSearch();
  }

  /** Low over the ground, back and forth on raised, rocking wings, turning level at each end. */
  *teeterSoar(): Script {
    const x0 = clamp(this.pos.x, 25, 75);
    yield* this.quarterOver(clamp(x0 - 22, 8, 92), clamp(x0 + 22, 8, 92), rand(11, 15), 3, 0.6, { glide: true, swing: 5 });
  }

  *sunWings(): Script {
    yield* this.toPerch();
    yield* this.holdWingsOut(this.sunTime);
  }

  /** Search low and slowly, then come down short of what it found and hop up to it. */
  *carrionSearch(): Script {
    const x0 = this.pos.x;
    const m = this.mealRange(true);
    const at = m && (m[0] + m[1]) / 2;
    if (at) yield* this.quarterOver(this.world.clampLand(at - 14), this.world.clampLand(at + 14), 7, 2, 0.6, { glide: true, swing: 4 });
    else yield* this.flyTo({ x: clamp(x0 + (x0 < 50 ? 24 : -24), 8, 92), y: 7 }, { land: false, speed: 0.6, glide: true });
    // Heading away from the carrion at the end of the last pass, it swings round level first.
    if (at && (at - this.pos.x) * this.pose.facing < 0) yield* this.swingRound(4, true);
    // Down two or three hops short of the carrion, then hop up to it: on this side if there is room to glide down
    // ahead of it, else just past it (it can't brake in a few units, and would loop back round).
    const to = at ? this.foodSpot(8).x : undefined;
    const off = rand(2, 2.8) * this.size * 0.45;
    const dir = (at ?? this.pos.x) >= this.pos.x ? 1 : -1;
    const side = to !== undefined && (to - off * dir - this.pos.x) * dir < 12 ? -dir : dir;
    const spot = to !== undefined ? { x: this.world.clampLand(to - side * off), y: 0 } : this.groundSpot(this.pos.x, 3);
    yield* this.flyTo(spot, { glide: true });
    yield* this.moveOnGround(to ?? this.world.clampLand(spot.x + dir * 4));
    yield* this.peck(3, 1.2);
    yield* this.relax();
  }

  /**
   * Each bird circles the same thermal at its own height, climbing, then they glide off
   * one by one from the top. The flock's room is a band of sky (the fixed flock frame), so the heights spread through it.
   */
  *kettle(): Script {
    const f = this.flock;
    // The first bird moves the room up off the ground into the sky over the middle of the scene.
    if (f && f.birds[0] === this) f.moveTo(48, 30);
    const box = this.box;
    const n = f?.birds.length ?? 1;
    const i = f ? f.birds.indexOf(this) : 0;
    const k = n > 1 ? i / (n - 1) : 0;
    const room = box ? box.y[1] - box.y[0] : 24;
    const rise = room * 0.35;
    const y = (box ? box.y[0] : 18) + 1 + k * (room - rise - 1);
    yield* this.wait(this.stagger * 2);
    // One by one from the top, gliding out the way it faces: the lower ones circle on until their turn.
    yield* this.soarCircles(12 + (1 - k) * 2, { x: 48, y }, 10 + rand(0, 6), { rise });
    const edge = this.pose.facing > 0 ? (box?.x[1] ?? 95) : (box?.x[0] ?? 5);
    yield* this.flyTo({ x: edge, y: this.pos.y - 3 }, { land: false, glide: true });
  }

  /**
   * A few to a perch, then wings out, and when they have sunned, one at a time they leave to soar. One with no room
   * left to sit circles over the others on set wings until they go (the flock's room is up at the perches, so it
   * can't wait on the ground far below them).
   */
  *sunTogether(): Script {
    if (!(yield* this.perchInRows(['treetop', 'snag', 'branch', 'post'], 3, 1))) {
      const top = this.box?.y[1] ?? this.pos.y + 8;
      return yield* this.soarCircles(this.sunTime + 4, { x: this.mid, y: top - 5 }, 12, { rise: 0 });
    }
    yield* this.holdWingsOut(this.sunTime);
    yield* this.wait(rand(0.3, 2.5));
    yield* this.soarCircles(4, { x: this.mid, y: this.pos.y + 6 }, 12);
  }
}

export abstract class Cathartes extends Cathartidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Cathartes',
    common: 'Smell-hunting vultures',
    note: 'The vultures with the best sense of smell, which let them find carrion under a forest canopy.',
  };
}

export class TurkeyVulture extends Cathartes {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Cathartes aura',
    common: 'Turkey Vulture',
    note: 'Blackish with a small, bare red head and a long tail. A summer visitor over the Miller Peninsula, arriving in March and gone by October. Look for it over open ground on warm afternoons. Often in small groups that roost together and circle together on thermals. In migration, groups of up to 400 cross the Strait of Juan de Fuca.',
  };

  static override ecology: Partial<Ecology> = {
    // Migrating groups of up to 400 cross the Strait of Juan de Fuca (BirdWeb).
    flockSize: 400, scenes: { beach: 2 },
    call: 'hsss (a hiss; it has no true voice)',
    presence: [0, 0, 1, 2, 2, 2, 2, 2, 2, 1, 0, 0],
    // "On the ground they move with ungainly hops" (All About Birds).
    gait: 'hop',
  };

  static override look: Partial<Look> = {
    length: 0.68,
    body: '#3b332e',
    belly: '#3b332e',
    head: '#c8412f',
    wing: '#3b332e',
    tail: '#3b332e',
    // Two-toned underwing: blackish linings, silvery gray flight feathers (Univ. Arizona Extension, All About Birds).
    flightFeathers: '#a9a49d',
    beak: '#e8e2d0',
    legs: '#d9a89a',
    eye: '#2a2018',
  };
  static override variants: Variants = {
    // Juvenile: a dark gray head instead of red.
    juvenile: { head: '#4a4642' },
  };
}

// ================================================================ Falcons

export abstract class Falconiformes extends Bird {
  protected override get takesInFeet() {
    return true;
  }

  static override taxon: Taxon = {
    rank: 'order',
    name: 'Falconiformes',
    common: 'Falcons and caracaras',
    note: 'Closer to parrots and songbirds than to hawks. A notch on the bill, called the tooth, lets a falcon kill by biting the neck.',
  };

  static override look: Partial<Look> = { beakShape: 'hook', eye: '#2a2018' };
}

export abstract class Falconidae extends Falconiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Falconidae',
    common: 'Falcons',
    note: 'Long, pointed wings and fast, stiff wingbeats. Falcons strike from above or from behind at speed, where hawks glide down on broad wings.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 14,
    power: 0.7,
    agility: 0.6,
    braking: 0.5,
    glide: 0.5,
    flapRate: 5,
    flapDuty: 0.8,
    cyclePeriod: 2,
    ceiling: 50,
  };

  static override ecology: Partial<Ecology> = { perches: ['treetop', 'post'], gait: 'walk', groundSpeed: 3, posture: 0.5 };
  // Female falcons are larger than males.
  static override look: Partial<Look> = { femaleSize: 1.1, build: 0.6, headSize: 0.8, tailLength: 0.4, wingSpan: 2.2, legLength: 0.14 };

}

export abstract class Falco extends Falconidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Falco',
    common: 'True falcons',
    note: 'The typical falcons, from the kestrels to the Peregrine. Each is built for a different kind of chase.',
  };
}

export class PeregrineFalcon extends Falco {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Falco peregrinus',
    common: 'Peregrine Falcon',
    note: 'Crow-sized, with a dark hood and a wide dark moustache over a white throat, and a barred belly. Hunts shorebirds and ducks along Discovery Bay and off Protection Island, most often October to April.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 4.5, power: 0.75 };

  static override ecology: Partial<Ecology> = { scenes: { yard: 1 },
    habitat: 'beach',
    perches: ['post', 'rock', 'treetop'],
    call: 'kak-kak-kak-kak (harsh and fast)',
    presence: [2, 2, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.46,
    build: 0.65,
    body: '#58636e',
    belly: '#e8e0d2',
    head: '#2d333b',
    cap: '#2d333b',
    throat: '#f2f0ea',
    // A wide moustache over a white cheek, and thin bars below [MDC-P, BW-P].
    cheekPatch: '#f2f0ea',
    faceBars: { color: '#2d333b', at: [0.2], width: 0.6 },
    spots: '#5c6066',
    spotBars: true,
    wing: '#4a545e',
    tail: '#4a545e',
    beak: '#555555',
    legs: '#e8c040',
  };
  static override variants: Variants = {
    // Juvenile: brown above, buff below with heavy dark streaks.
    juvenile: { body: '#5a4a3e', wing: '#4e4036', tail: '#4e4036', head: '#3e342c', cap: '#3e342c', cheekPatch: '#e0ccae', faceBars: { color: '#3e342c', at: [0.2], width: 0.45 }, breast: '#d8c4a8', belly: '#e0ccae', spots: '#5a4030', spotBars: false },
  };

  // research/birds/falconidae.md, Peregrine Falcon.
  static override behaviors: BehaviorTable<PeregrineFalcon> = {
    forage: {
      eats: 'flock',
      label: 'Stoop',
      cue: 'Climbs high above a flock, folds its wings and falls almost straight down, then levels out hard and strikes with its feet. It misses more often than not, and climbs to try again. Sometimes it runs down a single bird that has split off, in a level chase. What it catches it carries to a perch to eat.',
    },
  };

  override forage(): Script {
    return this.stoop();
  }

  /** Seconds the flock takes to wheel over one way and back. */
  private static WHEEL = 4.4;

  /**
   * The flock is up, those that were down and more that join them from the right, and wheels low over where it was, in a loose
   * bunch. The first of them flies lowest, and it is the one the falcon goes for: every half WHEEL it passes `pass`. `split`:
   * the falcon comes through at that time, the bunch opens for a moment and, if it is a `miss`, that bird jinks up out of
   * reach. `leave`: they are off, out of the frame, the way `dir` points.
   */
  private flockUp() {
    const [lo, hi] = this.meal?.site.x ?? [44, 56];
    const patch = this.world.food.find((f) => f.kind === this.meal?.kind);
    const down = patch ? flockSpots(patch) : [];
    const mid = (lo + hi) / 2;
    const birds = Array.from({ length: 8 }, () => flockBird(this.world));
    const slots = birds.map((_, i) => (i ? { x: 4.6 * Math.sin(i * 2.4), y: 0.6 + 2.2 * Math.cos(i * 1.7), late: 0.03 * i } : { x: 0, y: -2.6, late: 0 }));
    // The ones that were down, and the rest from out of the frame.
    const from = birds.map((_, i): Vec => (down[i] ?? { x: 101 + 2.5 * i, y: 9 + (i % 3) }));
    let hit = -Infinity, dodge = 0, off = Infinity, way = 1;
    const path = (t: number, i: number): Vec => {
      const { x, y, late } = slots[i], w = (TAU * (t - late)) / PeregrineFalcon.WHEEL;
      const open = i ? 1 + Math.exp(-(((t - hit - 0.25) / 0.35) ** 2)) : 1;
      const up = i ? 0 : dodge * ease(clamp((t - hit + 0.22) / 0.2, 0, 1)) * (1 - ease(clamp((t - hit - 0.3) / 1, 0, 1)));
      const k = ease(clamp(t / 3, 0, 1)), out = Math.max(0, t - off);
      return {
        x: from[i].x + (mid + 13 * Math.sin(w) + x * open - from[i].x) * k + way * (10 * out + 14 * out * out),
        y: from[i].y + (13 + 1.2 * Math.sin(2 * w) + y * open + up - from[i].y) * k + 3 * out,
      };
    };
    const clock = this.flyOthers(birds, path, drawnFlapRate(birds[0].flight.flapRate), (t, i) => {
      const [p, q] = [path(t - 0.02, i), path(t + 0.02, i)];
      this.bankTurn(birds[i], (q.x - p.x) / 0.04, (q.y - p.y) / 0.04, 18);
    });
    if (this.meal) this.world.takeUp(this.meal.kind, this);
    return {
      birds, clock, pass: { x: mid, y: 13 + slots[0].y },
      split: (t: number, miss: boolean) => { hit = t; dodge = miss ? 4 : 0; },
      leave: (dir: 1 | -1) => { off = clock(); way = dir; },
    };
  }

  /** Two of three stoops miss; the third catches, or in one hunt of three it runs down a bird that split off instead. */
  *stoop(): Script {
    yield* this.toPerch();
    yield* this.lookAround(1.5);
    const flock = this.flockUp(), [quarry] = flock.birds;
    const strike = { ...PeregrineFalcon.GRAB, flap: 0.5 };
    const chases = Math.random() < 1 / 3;
    let dir: 1 | -1 = this.pos.x < flock.pass.x ? 1 : -1;
    for (let i = 0; i < 3; i++, dir = dir > 0 ? -1 : 1) {
      if (i === 2 && chases) {
        yield* this.swingRound(7, false, 1.4);
        yield* this.chaseSplit(flock, dir, strike);
        dir = this.pose.facing;
        yield* this.goOnPast(dir, strike);
        break;
      }
      const tip = this.feetIn(strike, dir);
      const miss = i < 2;
      yield* this.stoopAt({ x: flock.pass.x - tip.x, y: flock.pass.y + quarry.size * 0.3 - tip.y }, dir, flock.clock, (t) => flock.split(t, miss), strike, i === 1 && chases);
      if (!miss) {
        const { size } = quarry;
        this.party = this.party.filter((b) => b !== quarry);
        this.takeQuarry(size);
        flock.leave(dir > 0 ? -1 : 1);
      }
      yield* this.goOnPast(dir, strike);
    }
    yield* this.toPerch();
    yield* this.eatCatch();
    yield* this.relax();
    this.dismiss();
  }

  /** On past the strike, the feet still out. */
  private goOnPast(dir: 1 | -1, strike: Partial<NumericPose>): Script<unknown> {
    return this.flyTo({ x: this.pos.x + dir * 8, y: this.pos.y + 1 }, { land: false, glide: true, speed: 1.6, hold: strike });
  }

  /**
   * One stoop, heading `dir`: up on beating wings to high over the flock, timed for when it next comes by, and down with the
   * wings shut, nearly straight, to level out at `at` as the bird it is after passes there (`split` is told when), feet out in the
   * pose `strike`. With `meets`, as it passes the other way, so that the falcon has only to turn to be behind it.
   */
  private *stoopAt(at: Vec, dir: 1 | -1, clock: () => number, split: (t: number) => void, strike: Partial<NumericPose>, meets = false): Script {
    // Down at 80 degrees, then round in a curve of this radius until it is level.
    const FALL = 1.35, STEEP = 1.4, R = 9;
    const top = this.sky - 1;
    const drop = (top - at.y - R * (1 - Math.cos(STEEP))) / Math.sin(STEEP), length = drop + R * STEEP;
    const start = { x: at.x - dir * (drop * Math.cos(STEEP) + R * Math.sin(STEEP)), y: top };
    // Out to one side and back over it as it climbs, slower or faster to be there in time.
    const turn = { x: clamp(start.x - dir * 13, 8, 92), y: clamp(this.pos.y + 14, 28, top - 6) };
    const far = (a: Vec, b = this.pos) => Math.hypot(a.x - b.x, a.y - b.y);
    const back = far(start, turn) + Math.PI * 5, half = PeregrineFalcon.WHEEL / 2;
    let pass = Math.ceil(Math.max(3.5, clock() + FALL + (far(turn) + back) / 24) / half);
    // It passes heading right first, then left, and so on.
    if (meets && (pass % 2 ? -1 : 1) === dir) pass++;
    const when = pass * half;
    const pace = (left: number) => left / Math.max(0.1, when - FALL - clock()) / this.cruise;
    yield* this.flyTo(turn, { land: false, pace: () => pace(far(turn) + back) });
    if (this.pose.facing !== dir) yield* this.swingRound(5, false, pace(back));
    yield* this.flyTo(start, { land: false, pace: () => pace(far(start)) });
    split(when);
    const off = { x: this.pos.x - start.x, y: this.pos.y - start.y }, tipped = this.pose.pitch;
    yield* this.flyAlong(when - clock(), (k) => {
      // Faster and faster all the way.
      const s = length * (0.2 * k + 0.8 * k * k), a = Math.max(0, s - drop) / R, fell = Math.min(s, drop);
      return {
        x: start.x + off.x * (1 - k) + dir * (fell * Math.cos(STEEP) + R * (Math.sin(STEEP) - Math.sin(STEEP - a))),
        y: start.y + off.y * (1 - k) - fell * Math.sin(STEEP) - R * (Math.cos(STEEP - a) - Math.cos(STEEP)),
      };
    }, { facing: dir, each: (k) => {
      const shut = ease(clamp(k / 0.2, 0, 1)) * (1 - 0.7 * ease(clamp((k - 0.8) / 0.2, 0, 1)));
      // The body in line with its path, not as flat as in ordinary flight.
      const path = Math.atan2(this.vel.y, Math.abs(this.vel.x));
      Object.assign(this.pose, { sweep: shut, flap: 0.5 - 0.2 * shut, pitch: tipped + (path - tipped) * ease(clamp(k / 0.3, 0, 1)) });
      const out = ease(clamp((k - 0.88) / 0.12, 0, 1));
      for (const key of Object.keys(strike) as (keyof NumericPose)[]) this.pose[key] += (strike[key]! - this.pose[key]) * out;
    } });
  }

  /** The bird it is after splits off as the rest leave, and is run down in a level chase (runDown), doubling back once. */
  private *chaseSplit({ birds, pass, leave }: ReturnType<PeregrineFalcon['flockUp']>, dir: 1 | -1, strike: Partial<NumericPose>): Script {
    const [quarry, ...rest] = birds, fly = this.others!;
    leave(dir > 0 ? -1 : 1);
    const chase = this.runDown(quarry, { ...quarry.pos }, [pass.x + dir * rand(20, 24), pass.x + rand(-3, 3)], { speed: 28, height: 9, start: 12, strike });
    yield* this.alongside(chase, (dt) => {
      this.party = rest;
      fly(dt);
      this.party = birds;
    });
  }
}

export class Merlin extends Falco {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Falco columbarius',
    common: 'Merlin',
    note: 'A small, compact falcon, streaked below, with narrow whitish bands across a dark tail. The scarce, blackish Northwest coast form winters around the yards and fields of the Miller Peninsula from October to March.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 16, power: 0.8, agility: 0.8, glide: 0.3, flapRate: 7, flapDuty: 0.9 };

  static override ecology: Partial<Ecology> = {
    call: 'ki-ki-ki-ki-ki (a shrill, rapid chatter)',
    presence: [2, 2, 1, 0, 0, 0, 0, 0, 1, 1, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.26,
    build: 0.7,
    wingSpan: 2.2,
    tailLength: 0.45,
    body: '#4d4944',
    belly: '#cdbba8',
    head: '#4d4944',
    breast: '#8a6e58',
    // "All are streaked below" (Audubon).
    spots: '#4a3c30',
    eyeLine: '#3a3632',
    wing: '#45413c',
    tail: '#4d4944',
    beak: '#555555',
    legs: '#e8c040',
  };
  static override variants: Variants = {
    // Female: brown above instead of slate.
    female: { body: '#6a5440', head: '#6a5440', wing: '#5e4a38', tail: '#6a5440' },
  };

  // research/birds/falconidae.md, Merlin.
  static override behaviors: BehaviorTable<Merlin> = {
    forage: {
      eats: 'flock',
      label: 'Stoop at a flock',
      cue: 'Climbs high in plain view, then stoops at a flock of small birds and chases down one that gets separated. It seldom dives as steeply as a Peregrine.',
    },
    lowChase: {
      eats: 'flock',
      label: 'Low chase',
      feeding: true,
      cue: 'Drops from a low perch and streaks across open ground a few feet up on rapid wingbeats, then runs a small bird down in a level chase, swooping again and again as it jinks. A Sharp-shinned Hawk comes through the trees; the Merlin sprints after its prey in the open air.',
    },
  };

  /** A sparrow breaks from the shrub over the open lawn, doubling back at each of `turns`, and is run down near the shrub again. */
  private *chaseSparrow(turns: number[]): Script {
    const [lo, hi] = this.mealRange() ?? [44, 56];
    yield* this.runDown(flockSparrow(this.world), { x: lo + 0.15 * (hi - lo), y: 2.5 }, [...turns, lo - rand(0, 1.5)]);
    // Up over the shrub to a perch to pluck and eat it.
    yield* this.flyTo({ x: (lo + hi) / 2, y: 14 }, { land: false });
    yield* this.toPerch(['post']);
    yield* this.eatCatch();
    yield* this.relax();
  }

  *lowChase(): Script {
    yield* this.toPerch(['post']);
    yield* this.lookAround(1);
    // Down to just over the ground first, then along it.
    yield* this.flyTo({ x: this.pos.x - 5, y: 3.5 }, { land: false });
    yield* this.chaseSparrow([rand(14, 17), rand(31, 35), rand(17, 21)]);
  }

  override *forage(): Script {
    yield* this.toPerch(['post']);
    // Up over the clearing one way and back the other, to well above everything.
    yield* this.flyTo({ x: 40, y: 24 }, { land: false });
    yield* this.flyTo({ x: 86, y: 42 }, { land: false });
    yield* this.swingRound(5);
    const flock = this.mealRange() ?? [44, 56];
    yield* this.flyTo({ x: flock[1], y: 9 }, { land: false, speed: 1.4, hold: { sweep: 0.6, flap: 0.3 } });
    yield* this.chaseSparrow([rand(18, 24)]);
  }
}

export class AmericanKestrel extends Falco {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Falco sparverius',
    common: 'American Kestrel',
    note: 'The smallest falcon, jay-sized, with two black stripes on a pale face and a rusty back and tail. Scarce on the Miller Peninsula. Look on wires and fence posts at field edges in spring, fall and winter.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, power: 0.6, hover: 0.6, flapRate: 6, setWing: 0.12, fromBelow: 0.2, wingEase: 0.1 };

  static override ecology: Partial<Ecology> = {
    perches: ['post', 'branch', 'treetop'],
    call: 'killy-killy-killy (a thin, shrill laugh)',
    presence: [1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.25,
    build: 0.5,
    tailLength: 0.55,
    wingSpan: 2.3,
    body: '#b8663a',
    belly: '#e9d9c3',
    // A gray crown and two black bars down a white face, in both sexes [MDC-K, BW-K, AU-K].
    head: '#7d8fa0',
    throat: '#f3eee4',
    cheekPatch: '#f3eee4',
    faceBars: { color: '#222222', at: [0.25, -0.6], width: 0.28 },
    spots: '#3a3028',
    wing: '#7d8fa0',
    tail: '#b5602e',
    // One broad black band near the tip [BW-K, MDC-K]; the female has many narrow ones.
    tailBand: '#26221f',
    beak: '#555555',
    legs: '#e8c040',
  };
  static override variants: Variants = {
    // Rusty wings like the back, barred dark across back and tail, and brown streaks on a cream breast.
    female: { wing: '#b26a40', tail: '#b0643a', tailBars: 5, belly: '#ecdcc4', spots: '#8a5a3a' },
  };

  // research/birds/falconidae.md, American Kestrel: a perch is 88% of its hunting time, a hover 10% [TOL].
  static override behaviors: BehaviorTable<AmericanKestrel> = {
    forage: {
      eats: ['voles', 'grassBugs'],
      label: 'Hunt from a perch',
      cue: 'Sits on a high branch, a treetop or a post and watches the grass, on the same perch for a long time or on a new one every few minutes. It bobs its head, pumps its tail, then swoops down and seizes a vole or a grasshopper in its feet. It may eat a small catch on the ground, and carries a bigger one back up.',
    },
    hoverHunt: {
      eats: 'openVoles',
      label: 'Hover-hunt',
      feeding: true,
      cue: 'Faces the wind and hangs over one spot, wings beating fast with short glides between, the tail shifting with each gust and the head perfectly still. It may drop lower a time or two before it plunges on a vole or a grasshopper. It hovers mostly where good perches are few. A Rough-legged Hawk hovers too, but it is many times bigger.',
    },
    tailPump: {
      label: 'Pump the tail',
      cue: 'Just after landing it pumps its tail, down and quickly back up, about every two or three seconds, probably to keep its balance. While it watches the grass it does so only now and then, and again just before it goes for prey, often with a bob of the head.',
    },
  };

  // One hunt in two it tries another perch first. A grasshopper it eats where it caught it.
  override *forage(): Script {
    if (Math.random() < 0.5) {
      yield* this.toOtherPerch();
      yield* this.lookAround(2.5);
    }
    yield* this.pounceFromPerch(() => this.pumpTail(true), (mark, under) => this.carryToPerch(mark, under, this.meal?.kind !== 'grassBugs'), { slant: 0.4, watch: 3 });
  }

  /** Hangs, and once or twice more a little lower, in open sky, then plunges on a vole on the open grass. */
  *hoverHunt(): Script {
    const vole = this.preySpot(this.groundSpot(this.mid, 2));
    // From its right, away from the snag, level with where it will hang first, and far enough out to come up to it on one course.
    yield* this.flyTo({ x: vole.x + 20, y: 21 }, { land: false });
    // It goes on for a quarter second's flight as it stops (hangInWind), and then has the vole just ahead of it.
    const x = vole.x + this.size * 0.4 + this.cruise * 0.25;
    const hangs = Array.from({ length: Math.random() < 0.5 ? 2 : 3 }, () => rand(3, 4.5));
    yield* this.hangOver({ x, y: 0 }, 20, hangs, { drop: 3, hang: (s) => this.hangInWind(s, 0.15) });
    yield* this.carryToPerch(vole);
  }

  private *toOtherPerch(): Script {
    const from = { ...this.pos };
    yield* this.toPerchWhere((q) => Math.hypot(q.x - from.x, q.y - from.y) > 3);
  }

  /** The tail quickly down and back up, with `bob` a bob of the head too. */
  private *pumpTail(bob = false): Script {
    const { neck, head } = this.restingPose();
    yield* this.poseTo({ tailAngle: -0.5, tailFan: 0.3, ...(bob && { neck: neck - 0.3, head: head - 0.3 }) }, 0.15);
    yield* this.poseTo({ tailAngle: this.look.tailCock, tailFan: 0, ...(bob && { neck, head }) }, 0.2);
  }

  // 4 in 10 seconds after landing, and one in 10 in the last seconds before it goes for prey [SUI].
  *tailPump(): Script {
    yield* this.toOtherPerch();
    for (let i = 0; i < 4; i++) {
      yield* this.pumpTail();
      yield* this.wait(rand(1.8, 2.4));
    }
    yield* this.lookAround(4);
    yield* this.pumpTail(true);
    yield* this.relax();
    yield* this.wait(0.6);
  }
}

// ================================================================== Owls

export abstract class Strigiformes extends Bird {
  protected override get takesInFeet() {
    return true;
  }

  static override taxon: Taxon = {
    rank: 'order',
    name: 'Strigiformes',
    common: 'Owls',
    note: 'Forward-facing eyes fixed in their sockets, so an owl turns its whole head to look. Fringed flight feathers make the wings nearly silent, and the ears sit at different heights to place prey by sound.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 9,
    power: 0.4,
    agility: 0.45,
    braking: 0.35,
    glide: 0.7,
    flapRate: 4,
    flapDuty: 0.75,
    cyclePeriod: 2.5,
  };

  static override ecology: Partial<Ecology> = { perches: ['branch', 'treetop'], gait: 'walk', groundSpeed: 1.5, posture: 0.65 };

  static override look: Partial<Look> = {
    // Female owls are a little larger than males.
    femaleSize: 1.07,
    build: 0.75,
    neckLength: 0.05,
    headSize: 1.3,
    frontEyes: true,
    beakShape: 'hook',
    beakLength: 0.35,
    tailLength: 0.35,
    wingSpan: 2.2,
    legLength: 0.12,
    eye: '#e8b820',
  };

  static override behaviors: BehaviorTable<Strigiformes> = {
    headSwivel: {
      label: 'Swivel the head',
      cue: 'The body stays put while the head turns far around, up to 270 degrees either way, and bobs up and down and sways from side to side to judge how far off something is. Owls cannot move their eyes, so this is how they look.',
    },
    forage: {
      eats: 'voles',
      label: 'Pounce from a perch',
      cue: 'Sits quietly, stares down at a vole in the grass, then swoops without a sound on open wings. At the last moment it pulls its head back and throws its feet forward, talons spread. Mostly a dusk and night hunt; shown here in daylight.',
    },
  };

  override forage(): Script {
    return this.pounce();
  }

  *headSwivel(): Script {
    yield* this.settle();
    // 270 degrees round one way, back, and round the other [JHU] (research/birds/strigidae.md); the speed is ours.
    yield* this.poseTo({ neck: 1.4, head: 0 }, 0.2);
    for (const way of [-1, 1]) {
      yield* this.poseTo({ headTurn: way * 1.5 * Math.PI }, 1.2);
      yield* this.wait(0.7);
      yield* this.poseTo({ headTurn: 0 }, 1.1);
      yield* this.wait(0.3);
    }
    // Then with its face to us it sways from side to side, the body still [AUD-BOB, ORI, BW].
    yield* this.poseTo({ headTurn: Math.PI / 2 }, 0.4);
    for (const side of [1, -1, 1, -1]) yield* this.poseTo({ headThrust: side * 0.8 }, 0.35);
    yield* this.poseTo({ headThrust: 0 }, 0.2);
    yield* this.poseTo({ headTurn: 0 }, 0.4);
    // And bobs, looking at something out ahead.
    yield* this.bobHead(3);
    yield* this.relax(0.3);
  }

  /** The head up and down on a stretched neck, the body still. */
  protected *bobHead(times: number): Script {
    for (let i = 0; i < times; i++) {
      yield* this.poseTo({ neck: 1.4, neckExt: 2.6 }, 0.22);
      yield* this.poseTo({ neck: -0.3, neckExt: 1 }, 0.22);
    }
  }

  *pounce(): Script {
    const perch = yield* this.pounceFromPerch(
      // Leans out and turns its face down to it.
      () => this.poseTo({ neck: 0, head: -1.3, pitch: 0.1 }, 0.25),
      (mark, under) => this.feetFirst(mark, under),
    );
    // Off ahead and round in the air, back up to its perch.
    yield* this.flyTo({ x: this.within(this.pos.x + this.pose.facing * 6), y: 8 }, { land: false });
    yield* this.flyTo(perch);
    yield* this.relax();
  }

  /**
   * The head in line with the prey "until the last moment"; then it "pulls its head back, and thrusts its feet
   * forward with the talons spread wide" [OP-HUNT] (research/birds/strigidae.md). `under`: onto one right below.
   */
  private feetFirst(mark: Vec, under = false): Script {
    return this.grab(mark, 3, {
      pose: { feet: under ? 1 : 1.5, pitch: 0.45, neck: 1.6, neckExt: 1.7, head: -0.5, headThrust: -0.6, flap: 0.6, tailFan: 0.7 },
      mantle: 0.5, tear: this.tearPose,
    });
  }

  /**
   * Hunts on the wing: slowly back and forth low over the grass, then, in `hovers` of the hunts, up to `height` to hang
   * a moment just short of the vole it heard; from there or straight out of its flight it dives head first, and strikes
   * with its feet. Barn and Short-eared Owls (research/birds/tytonidae.md, strigidae.md).
   */
  protected *quarterAndDrop(speed: number, height: number, hovers: number): Script {
    const [a, b] = this.mealRange(true) ?? [20, 50];
    // Every other owl over one field keeps a little higher, so that they pass over each other.
    const low = 4.5 + (this.flock ? 2 * (this.flock.birds.indexOf(this.me) % 2) : 0);
    yield* this.quarterOver(a, b, low, 2, speed, { swing: 4 });
    let mark = this.preySpot(this.groundSpot(this.pos.x - this.pose.facing * 14, 2), 10);
    // Not the one another owl is at, or going for: two on one spot read as one bird.
    for (let i = 0; i < 30 && this.flock && !this.clearOf({ x: mark.x, y: 0 }, 0.8 - i * 0.01); i++) mark = { x: rand(a, b), y: 0 };
    this.claim = { x: mark.x, y: 0 };
    // One behind it, or too near to come down on at a slant: on past that, and round, to come at it from a little way off.
    const on = this.pose.facing;
    if ((mark.x - this.pos.x) * on < 10) {
      if ((mark.x - this.pos.x) * on > -8) yield* this.flyTo({ x: this.within(mark.x + on * 10), y: 4.5 }, { land: false, speed });
      yield* this.swingRound(4);
    }
    const dir = this.pose.facing;
    if (Math.random() < hovers) yield* this.hangOver({ x: mark.x - dir * 4, y: 0 }, height, [1.5], { speed: 0.6 });
    // Else up a little on the way, to come down on it at a slant.
    else yield* this.flyTo({ x: mark.x - dir * 6, y: 6.5 }, { land: false, speed: 0.6 });
    // Face first at it, the wings half shut.
    yield* this.flyTo({ x: mark.x - dir * 3, y: 3.5 }, { land: false, hold: { pitch: -0.8, head: -0.9, flap: 0.5, sweep: 0.5 } });
    yield* this.feetFirst(mark);
    yield* this.toPerch();
    yield* this.relax();
  }

  /** The pose in which the bill reaches what is under its feet. */
  protected tearPose: Partial<NumericPose> = { pitch: 0, neck: -1, head: -2.2 };
}

export abstract class Strigidae extends Strigiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Strigidae',
    common: 'Typical owls',
    note: 'Most of the world’s owls. They are known by their hooting, which carries a long way at night and marks a territory.',
  };

  static override behaviors: BehaviorTable<Strigidae> = {
    hoot: {
      label: 'Hoot',
      cue: 'Calls from a perch, and the rhythm of the notes names the species. Mostly heard from dusk to dawn; shown here in daylight.',
    },
  };

  /** Pause in seconds after each note. The count of notes is one more than the count of pauses. */
  protected hootGaps: number[] = [0.5, 0.5, 0.5];

  /** The words of the call by the note they start at, where its phrases differ. */
  protected hootWords: Record<number, string> = {};

  /** One note in letters, for a call its bubble gives note by note, in time with the bill. */
  protected hootNote: string | null = null;

  /** With no flock about, a mate flies in to a perch near by and answers. */
  protected duets = false;

  *hoot(): Script {
    // A perch in a tree of its own, but not across the scene.
    const partner = (p: Vec) => this.world.habitat.perches.find((q) => this.ecology.perches.includes(q.kind) && Math.abs(q.x - p.x) > 1.5 * this.size && Math.hypot(q.x - p.x, q.y - p.y) < 18);
    const duet = this.duets && !this.flock?.on;
    if (duet) yield* this.toPerchWhere((q) => !!partner(q));
    const at = duet && partner(this.pos);
    if (!at) {
      yield* this.toPerch();
      return yield* this.hootOnce();
    }
    // In from out of sight on the far side of its perch, so it lands facing this one.
    const side = at.x > this.pos.x ? 1 : -1;
    let landed = false, called = false, answered = false;
    const [mate] = this.joinedBy(1, function* (b): Script {
      yield* b.flyTo({ x: at.x, y: at.y });
      landed = true;
      while (!called) yield;
      yield* b.hootOnce();
      answered = true;
      yield* b.wait(Infinity);
    }, { variants: [], edge: () => side });
    mate.pos.y = at.y + 4;
    yield* this.hootOnce();
    while (!landed) yield;
    // Turns its head to it if it is behind.
    if ((at.x - this.pos.x) * this.pose.facing < 0) yield* this.poseTo({ headTurn: 2.7 }, 0.6);
    called = true;
    while (!answered) yield;
    yield* this.wait(0.6);
    yield* this.relax(0.6);
    yield* this.partyLeaves();
    yield* this.relax();
  }

  /** The whole call, once. */
  protected *hootOnce(): Script {
    yield* this.poseTo({ pitch: 0.85, neck: 1.1 }, 0.3);
    const secs = this.hootGaps.reduce((a, b) => a + b + 0.25, 1.5);
    if (!this.hootNote) this.say(this.ecology.call, secs);
    for (const [i, gap] of [...this.hootGaps, 0].entries()) {
      if (this.hootNote) this.say(this.hootNote, 0.25);
      if (this.hootWords[i]) this.say(this.hootWords[i], secs);
      yield* this.poseTo({ beakOpen: 0.6, head: 0.25 }, 0.12);
      yield* this.poseTo({ beakOpen: 0, head: 0 }, 0.1);
      yield* this.wait(gap);
    }
    this.pose.speech = null;
    yield* this.relax();
  }
}

export abstract class Strix extends Strigidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Strix',
    common: 'Wood owls',
    note: 'Round-headed owls with no ear tufts and dark eyes, of mature forest.',
  };

  static override ecology: Partial<Ecology> = { perches: ['branch', 'treetop'] };
  static override look: Partial<Look> = { eye: '#1b1410' };
}

export class BarredOwl extends Strix {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Strix varia',
    common: 'Barred Owl',
    note: 'Round head, dark eyes, barred chest and streaked belly. An eastern owl that spread west in the last century and is now regular in the Miller Peninsula forest, often calling by day on cloudy afternoons.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 4 };

  static override ecology: Partial<Ecology> = {
    call: 'who-cooks-for-you, who-cooks-for-you-all',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.52,
    build: 0.8,
    wingSpan: 2.1,
    body: '#7a6858',
    belly: '#e6dccb',
    head: '#8a7664',
    breast: '#8a7664',
    spots: '#6b4f3a',
    eyeRing: '#c9bfae',
    wing: '#6e5e4f',
    tail: '#6b5a4b',
    beak: '#e0c060',
    legs: '#d8c8a8',
  };

  protected override hootGaps = [0.3, 0.3, 0.3, 0.8, 0.3, 0.3, 0.3, 0.3];

  // research/birds/strigidae.md, Hoot.
  static override behaviors: BehaviorTable<BarredOwl> = {
    hoot: {
      label: 'Hoot',
      cue: 'Calls from a perch, eight or nine notes in two phrases: “who cooks for you, who cooks for you-all”. A mate often answers. Mostly heard from dusk to dawn, though a Barred Owl also calls by day.',
    },
  };

  protected override hootWords = { 0: 'who-cooks-for-you', 4: 'who-cooks-for-you-all' };

  // Pairs "often call back and forth with their mates" [BW-B].
  protected override duets = true;
}

export abstract class Bubo extends Strigidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Bubo',
    common: 'Horned and eagle owls',
    note: 'The big, powerful owls with ear tufts and heavy feet. They take prey as large as a skunk or another owl.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, power: 0.35, glide: 0.8, flapRate: 3.3 };
  static override ecology: Partial<Ecology> = { perches: ['treetop', 'branch'] };
  static override look: Partial<Look> = { crest: 'pointed' };
}

export class GreatHornedOwl extends Bubo {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Bubo virginianus',
    common: 'Great Horned Owl',
    note: 'Large and bulky, with ear tufts, yellow eyes and a white throat patch. Resident on the Miller Peninsula and the most likely owl to be heard hooting in winter, when pairs are setting up territories.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'hoo, hoo-hoo, hoo, hoo (deep and muffled)',
    presence: [2, 2, 2, 2, 1, 1, 1, 1, 1, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.55,
    build: 0.85,
    wingSpan: 2.5,
    body: '#6a5a4a',
    belly: '#d8c8ae',
    head: '#7a6350',
    throat: '#f3efe6',
    breast: '#8f7c66',
    eyeRing: '#b5703a',
    wing: '#5c4d3f',
    tail: '#5c4d3f',
    beak: '#3a3a3a',
    legs: '#c8b090',
    eye: '#e8c020',
  };

  // research/birds/strigidae.md, Hoot.
  static override behaviors: BehaviorTable<GreatHornedOwl> = {
    hoot: {
      label: 'Hoot',
      cue: 'Calls from a perch: about five deep, muffled hoots in an uneven rhythm. A mate often answers, the male in the deeper voice though he is the smaller bird. Mostly heard from dusk to midnight and again before dawn; shown here in daylight.',
    },
  };

  protected override hootGaps = [1, 0.35, 0.8, 0.8];
  protected override duets = true;
}

export abstract class Glaucidium extends Strigidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Glaucidium',
    common: 'Pygmy owls',
    note: 'Sparrow- to jay-sized owls that hunt in daylight, often after songbirds. Two dark spots on the back of the head look like a second pair of eyes.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 10,
    power: 0.7,
    agility: 0.85,
    braking: 0.55,
    glide: 0.3,
    flapRate: 10,
    flapDuty: 0.5,
    cyclePeriod: 0.8,
    restPose: 'folded',
  };

  static override ecology: Partial<Ecology> = { perches: ['treetop', 'branch'], posture: 0.6 };
  static override look: Partial<Look> = { tailLength: 0.5, tailCock: 0.2, wingSpan: 2.2 };

  static override behaviors: BehaviorTable<Glaucidium> = {
    tailFlick: {
      label: 'Flick the tail',
      cue: 'Perched, it flicks its long tail up and down, often holding it cocked to one side, and bobs its head. It does this most when it is excited.',
    },
    forage: {
      eats: 'flock',
      label: 'Daytime dash',
      cue: 'Sits in the open at the top of a conifer or a dead tree in daylight, then drops off the perch and shoots after a songbird on fast wingbeats, straight into a bush if it has to. Between perches it flies low, dipping like a woodpecker, and swoops up at the end. Chickadees and nuthatches scold it, which is often how it gets found.',
    },
  };

  protected override huntsFrom: PerchKind[] = ['treetop'];

  override forage(): Script {
    return this.dayHunt();
  }

  *tailFlick(): Script {
    yield* this.toPerch();
    for (let i = 0; i < 5; i++) {
      yield* this.poseTo({ tailAngle: 0.9, tailFan: 0.4 }, 0.1);
      yield* this.poseTo({ tailAngle: this.look.tailCock - 0.3, tailFan: 0 }, 0.08);
      yield* this.poseTo({ tailAngle: this.look.tailCock }, 0.1);
      if (i % 2) {
        yield* this.bobHead(2);
        yield* this.relax(0.15);
      }
      yield* this.poseTo({ tailSway: 0.5 }, 0.1);
      yield* this.lookAround(rand(0.6, 1.4));
    }
    yield* this.relax();
  }

  /** The songbird it is after comes down in the bush between the others there, and starts up as the owl is almost on it. */
  *dayHunt(): Script {
    yield* this.toPerch(this.huntsFrom);
    const [lo, hi] = this.mealRange() ?? [44, 56];
    const at = { x: lo + (hi - lo) * (Math.random() < 0.5 ? 0.33 : 0.68), y: 5 };
    const dir = (this.pose.facing = at.x > this.pos.x ? 1 : -1);
    const bird = flockSparrow(this.world), { size } = bird;
    const prey = this.landQuarry(bird, at, dir);
    yield* this.lookAround(2);
    yield* this.poseTo({ tailAngle: 0.9 }, 0.1);
    this.startlePrey();
    const strike = Glaucidium.GRAB;
    const tip = this.feetIn(strike, dir);
    const to = { x: at.x + dir, y: at.y + 2 };
    const mark = { x: to.x - tip.x, y: to.y + size * 0.3 - tip.y };
    const rise = () => prey.rise(clamp(1 - Math.hypot(mark.x - this.pos.x, mark.y - this.pos.y) / 7, 0, 1), to);
    yield* this.alongside(this.flyTo({ x: mark.x - dir * 3, y: mark.y + 2 }, { land: false, speed: 1.3 }), rise, { after: true });
    yield* this.alongside(this.flyTo(mark, { land: false, speed: 1.3, hold: strike }), rise, { after: true });
    this.dismiss();
    this.takeQuarry(size);
    this.world.burst('leaf', to.x, to.y, 5, dir);
    yield* this.toPerch();
    yield* this.eatCatch();
    yield* this.relax();
  }
}

export class NorthernPygmyOwl extends Glaucidium {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Glaucidium gnoma',
    common: 'Northern Pygmy-Owl',
    note: 'Starling-sized, brown, with a streaked belly, a small round head and a long tail it jerks. Scarce and easily missed on the Miller Peninsula. It hunts by day and is found by following the alarm calls of chickadees.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'toot… toot… toot (a steady, whistled series)',
    presence: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  };

  // research/birds/strigidae.md, Hoot.
  static override behaviors: BehaviorTable<NorthernPygmyOwl> = {
    hoot: {
      label: 'Hoot',
      cue: 'One whistled toot after another, evenly spaced, a second or two apart, often from the very top of a tall tree and often by day.',
    },
  };

  protected override hootGaps = Array.from({ length: 7 }, () => 1.2);
  protected override hootNote = 'toot';

  static override look: Partial<Look> = {
    length: 0.17,
    build: 0.7,
    headSize: 1.3,
    body: '#7a6048',
    belly: '#f0e8da',
    head: '#7a6048',
    cap: '#6e5640',
    throat: '#f5f0e6',
    spots: '#6b4f3a',
    wing: '#6e5640',
    tail: '#5c4838',
    beak: '#d8c860',
    legs: '#d8c8a8',
  };
}

export abstract class Tytonidae extends Strigiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Tytonidae',
    common: 'Barn owls',
    note: 'A heart-shaped face, long legs and a slim body, and the most sensitive hearing of any owl. They hunt open ground by flying low over it, and from low perches too.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 8, power: 0.35, agility: 0.5, glide: 0.8, hover: 0.3, flapRate: 4, flapDuty: 0.7 };
  static override ecology: Partial<Ecology> = { perches: ['post', 'branch'], posture: 0.6 };
  static override look: Partial<Look> = { build: 0.5, headSize: 1.4, beakLength: 0.3, tailLength: 0.25, wingSpan: 2.8, legLength: 0.35, eye: '#1a1a1a' };

  static override behaviors: BehaviorTable<Tytonidae> = {
    forage: {
      eats: 'voles',
      label: 'Quarter low, then drop',
      cue: 'Pale and silent, it flies slowly back and forth a few feet over open ground on soft wingbeats, listening for voles. It often hovers a moment, then dives head first and at the last instant swings its long legs forward to strike. It also hunts from a post, mostly in winter. Normally a dusk and night hunt; shown here in daylight.',
    },
  };

  override forage(): Script {
    return this.quarterAndDrop(0.55, 8, 0.75);
  }
}

export abstract class Tyto extends Tytonidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Tyto',
    common: 'Barn owls',
    note: 'The barn owls proper, found on every continent but Antarctica.',
  };
}

export class BarnOwl extends Tyto {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Tyto alba',
    common: 'Barn Owl',
    note: 'White heart-shaped face, golden-buff back and white underparts, with no ear tufts. Males are usually paler, white below with few or no spots; females are usually buff on the breast, with dark spots. Scarce on the Miller Peninsula, best looked for at dusk over fields and near old outbuildings.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'kschhh (a harsh, raspy screech)',
    presence: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.36,
    body: '#c99a5e',
    belly: '#f8f4ec',
    head: '#f4efe4',
    eyeRing: '#d8b98a',
    wing: '#c0925a',
    tail: '#d6b684',
    beak: '#e8dcc0',
    legs: '#e8dcc0',
  };
  static override variants: Variants = {
    // Female: darker above, buff on the breast, dark spots below [BOT, BW] (research/birds/tytonidae.md).
    female: { body: '#b98848', wing: '#ae7f46', belly: '#f3e4c6', breast: '#e6c084', spots: '#3e362c' },
  };
}
