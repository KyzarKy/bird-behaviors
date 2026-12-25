/**
 * Birds of prey: the rest of the hawks (Accipitriformes, extending waterside.ts),
 * New World vultures, falcons and owls. Each order is small here, so they share a file.
 */
import { Bird, clamp, rand, type NumericPose } from '../core/Bird';
import type { BehaviorTable, Ecology, FlightProfile, Look, PerchKind, Script, Taxon, Variants, Vec } from '../core/traits';
import { AmericanRobin } from './passeriformes';
import { HouseSparrow } from './seedeaters';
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
    note: 'Dark above and white below, with a dark eye stripe and long, narrow wings kinked at the wrist in flight. The female has a streaked necklace. Summer only: arrives in late March or early April, fishes Discovery Bay and the Gardiner shoreline, and is mostly gone by October.',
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
    band: '#6a5240',
    wing: '#44332a',
    tail: '#6b5a4c',
    underwing: '#efece4',
    beak: '#2b2b2b',
    legs: '#8c9aa5',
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

  static override ecology: Partial<Ecology> = { perches: ['post', 'treetop'] };
  static override look: Partial<Look> = { build: 0.65, headSize: 0.7, tailLength: 0.38, tailShape: 'fan', wingSpan: 2.2 };

  static override behaviors: BehaviorTable<Buteo> = {
    kite: {
      eats: 'voles',
      label: 'Kite on the wind',
      feeding: true,
      cue: 'Hangs almost motionless over one spot on set wings with the tail fanned, riding the breeze and watching for voles, then slides sideways to a new spot. Gulls kite too, but a buteo’s wings are broad and rounded.',
    },
    forage: {
      eats: 'voles',
      label: 'Hunt from a perch',
      cue: 'Sits upright and still on a treetop or post for many minutes, head tipped down, then drops on a short glide onto a vole in the grass and mantles over it with the wings spread.',
    },
  };

  override forage(): Script {
    return this.perchHunt();
  }

  *kite(): Script {
    const over = this.huntSpot(24);
    yield* this.flyTo(over ?? { x: this.mid + this.inward * 12, y: 26 }, { land: false });
    const home = { ...this.pos };
    const p = this.pose;
    this.vel = { x: 0, y: 0 };
    // The slide goes toward the middle of the voles' ground, so the drop stays over it.
    const m = this.mealRange();
    const slide = m && home.x > (m[0] + m[1]) / 2 ? -3 : 3;
    for (let t = 0; t < 7; ) {
      const dt = yield;
      t += dt;
      this.airTime += dt;
      // Hangs still on the wind, then slides over a few yards to a new spot and hangs again.
      const k = Math.min(1, Math.max(0, (t - 3) / 1.5));
      this.pos.x = home.x + slide * k * k * (3 - 2 * k) + 0.4 * Math.sin(t * 0.7);
      this.pos.y = home.y + 0.5 * Math.sin(t * 1.1);
      p.wings = 'open';
      // Constant small corrections of the wings and tail against the gusts.
      // Wings held up and spread (seen from the side, flat wings would vanish), trimmed constantly against the gusts.
      p.flap = 0.6 + 0.2 * Math.sin(t * 3.1) * Math.sin(t * 0.9);
      p.pitch = 0.15;
      p.neck = 0.25;
      p.head = -0.6;
      p.tailFan = 1;
    }
    p.tailFan = 0;
    // Hanging in the wind pays off: a steep drop onto a vole below.
    yield* this.grab(this.groundSpot(this.pos.x, 2));
    yield* this.toPerch();
  }

  *perchHunt(): Script {
    yield* this.toPerch();
    const perch = { ...this.pos };
    yield* this.lookAround(2.5);
    yield* this.poseTo({ head: -0.7, neck: 0.6 }, 0.3);
    yield* this.wait(1.2);
    yield* this.grab(this.preySpot(this.groundSpot(perch.x + (perch.x < 50 ? 1 : -1) * 10, 2)), 3);
    yield* this.toPerch();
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

export abstract class Accipiter extends Accipitridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Accipiter',
    common: 'Accipiter hawks',
    note: 'Short rounded wings, a long tail and long legs, built to turn through branches after small birds. They hunt by surprise at close range rather than by soaring.',
  };

  // Flap, flap, flap, glide: a quick burst of beats and a short coast on flat wings.
  static override flight: Partial<FlightProfile> = {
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

  static override behaviors: BehaviorTable<Accipiter> = {
    forage: {
      eats: 'flock',
      label: 'Ambush dash',
      cue: 'Waits out of sight in the trees, then comes through the yard a few feet off the ground, hugging cover, flushes the small birds from the bush and grabs one, and pops up onto a branch on the far side to eat it. Over in seconds. Compare its size and how twisty the line is with the other accipiter.',
    },
  };

  /** Number of straight runs in the dash; more runs means more turns. */
  protected dashLegs = 2;
  /** Height change between runs, in stage units. */
  protected dashJink = 0.6;
  protected dashSpan = 50;
  /** Multiple of cruise speed. */
  protected dashSpeed = 1.3;

  override forage(): Script {
    return this.ambushDash();
  }

  *ambushDash(): Script {
    yield* this.toPerch();
    const perch = { ...this.pos };
    yield* this.lookAround(2);
    const mark = this.preySpot({ x: clamp(perch.x + (perch.x < 50 ? 1 : -1) * this.dashSpan, 6, 94), y: 3 });
    const dir = mark.x > perch.x ? 1 : -1;
    yield* this.poseTo({ pitch: 0.25, neck: 0.5, crouch: 0.3 }, 0.2);
    // A fast, low, jinking run at the flock, which bursts out of cover as it comes.
    this.startlePrey();
    // Each run is at least as long as two of its turns at that speed; a prey spot close to the perch gets fewer
    // runs, or one straight one, as closer jinks would only loop.
    const legs = Math.max(1, Math.min(this.dashLegs, Math.floor(Math.abs(mark.x - perch.x) / (2 * this.turnRadius * this.dashSpeed))));
    for (let i = 1; i < legs; i++) {
      const x = perch.x + ((mark.x - perch.x) * i) / legs;
      yield* this.flyTo({ x, y: Math.max(1, mark.y + (i % 2 ? -1 : 1) * this.dashJink) }, { land: false, speed: this.dashSpeed });
    }
    yield* this.strikeAt(mark, { speed: this.dashSpeed, hold: Infinity });
    this.world.burst('leaf', this.pos.x, this.pos.y, 6, dir);
    yield* this.toPerch();
    yield* this.eatCatch();
    yield* this.relax();
  }

  /**
   * The dash from hiding, over and over: out of the leaves and down, level at `height` toward the shrub, which stands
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
      yield* this.flyTo({ x: this.pos.x + dir * 10, y: height }, { land: false });
      yield* this.flyTo({ x: near - dir * 3, y: height }, { land: false, speed: 1.2, hold: { leaves: 0 } });
      // They all go up as it comes over the shrub. Where the feet meet the one it is after, and where that one is by then.
      this.startlePrey();
      const strike = { feet: 2, pitch: 0.1, neck: 0.25 };
      const tip = this.billWith({ ...strike, roll: 0, rotation: 0, facing: dir }, { x: 0, y: 0 }, false, true);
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
    this.take(Infinity, caught, (2.7 * size) / this.size);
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

  // Two of three dashes miss, as accipiters' attacks do on average (Toland 1986: 33% succeed).
  override forage(): Script {
    return this.dashFromCover(() => new AmericanRobin(this.world, false));
  }
}

export class SharpShinnedHawk extends Accipiter {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Accipiter striatus',
    common: 'Sharp-shinned Hawk',
    note: 'Jay-sized with a small, round head, a square-tipped tail and pencil-thin legs. Scarcer than Cooper’s Hawk at Miller Peninsula, mostly seen in fall and winter hunting the songbird flocks in yards and hedgerows.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, agility: 0.9, flapRate: 7 };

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

  protected override dashLegs = 4;
  protected override dashJink = 2.5;
  protected override dashSpan = 40;
  protected override dashSpeed = 1.5;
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

  static override behaviors: BehaviorTable<Falconidae> = {
    forage: {
      eats: 'flock',
      label: 'Stoop',
      cue: 'Climbs, then folds the wings and falls at a small bird in a steep dive with a hard pull-out. How high it starts is the clue: a Peregrine from far above, a kestrel from a hover only a few feet up.',
    },
  };

  /** Height the dive starts from, in stage units. */
  protected stoopHeight = 40;

  override forage(): Script {
    return this.stoop();
  }

  *stoop(): Script {
    yield* this.toPerch();
    const spot = this.preySpot({ x: this.world.clampLand(this.pos.x + this.inward * 30), y: 1 });
    const dir = spot.x > this.pos.x ? 1 : -1;
    yield* this.flyTo({ x: clamp(spot.x - dir * 20, 10, 90), y: this.stoopHeight }, { land: false });
    // The small birds flush as it tips over, and it strikes one in the air above the cover.
    this.startlePrey();
    yield* this.wait(0.3);
    const mark = { x: spot.x, y: spot.y + 3 };
    yield* this.strikeAt(mark, { speed: 2.8, hold: Infinity });
    this.world.burst('leaf', mark.x, mark.y, 6, dir);
    yield* this.flyTo({ x: clamp(mark.x + dir * 8, 6, 94), y: this.stoopHeight / 2 }, { land: false });
    yield* this.toPerch();
    yield* this.eatCatch();
    yield* this.relax();
  }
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
    eyeLine: '#26292e',
    breast: '#cfcac0',
    wing: '#4a545e',
    tail: '#4a545e',
    beak: '#555555',
    legs: '#e8c040',
  };
  static override variants: Variants = {
    // Juvenile: brown above, buff below with heavy dark streaks.
    juvenile: { body: '#5a4a3e', wing: '#4e4036', tail: '#4e4036', head: '#3e342c', cap: '#3e342c', breast: '#d8c4a8', belly: '#e0ccae', spots: '#5a4030' },
  };

  protected override stoopHeight = 42;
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
    // One of the flock: the size and plain brown it is drawn with (smallBird in drawFood.ts).
    const sparrow = new HouseSparrow(this.world, false, 'female');
    const brown = '#7a5f45', pale = '#c9b89a';
    Object.assign(sparrow.look, { body: brown, head: brown, cap: brown, wing: brown, tail: brown, belly: pale, breast: pale, eyeLine: undefined, wingBar: undefined });
    sparrow.scale(0.65);
    yield* this.runDown(sparrow, { x: lo + 0.15 * (hi - lo), y: 2.5 }, [...turns, lo - rand(0, 1.5)]);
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

  override *stoop(): Script {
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

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, power: 0.6, hover: 0.6, flapRate: 6 };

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
    head: '#7d8fa0',
    cap: '#c46b3c',
    throat: '#f3eee4',
    eyeLine: '#222222',
    spots: '#3a3028',
    wing: '#7d8fa0',
    tail: '#b5602e',
    beak: '#555555',
    legs: '#e8c040',
  };
  static override variants: Variants = {
    // Rusty wings like the back, barred dark across back and tail, and brown streaks on a cream breast.
    female: { wing: '#b26a40', tail: '#b0643a', belly: '#ecdcc4', spots: '#8a5a3a' },
  };

  protected override stoopHeight = 8;

  static override behaviors: BehaviorTable<AmericanKestrel> = {
    hoverHunt: {
      eats: 'voles',
      label: 'Hover-hunt',
      feeding: true,
      cue: 'Hangs in one spot 30 feet up, head steady and tail fanned, wings beating fast, then slides down in steps and drops onto a vole or grasshopper. Hovering over open ground is the field mark. A hawk soars or kites on set wings, and a kestrel flaps the whole time.',
    },
    tailPump: {
      label: 'Pump the tail',
      cue: 'Perched on a wire or post, it bobs its tail up and down every few seconds with a small head bob, scanning the grass below. A Red-tailed Hawk on the same post sits stiff.',
    },
  };

  *hoverHunt(): Script {
    const over = this.huntSpot(14) ?? { x: clamp(this.pos.x + rand(-15, 15), 12, 88), y: 14 };
    yield* this.flyTo(over, { land: false });
    for (let i = 0; i < 3; i++) yield* this.hoverFor(1.2, { aim: -1, drift: { x: 0, y: -3 } });
    yield* this.grab(this.groundSpot(this.pos.x, 1));
    yield* this.toPerch();
    yield* this.relax();
  }

  *tailPump(): Script {
    yield* this.toPerch();
    for (let i = 0; i < 6; i++) {
      yield* this.poseTo({ tailAngle: -0.5, head: -0.5, tailFan: 0.3 }, 0.15);
      yield* this.poseTo({ tailAngle: this.look.tailCock, head: -0.2, tailFan: 0 }, 0.2);
      yield* this.wait(rand(0.3, 0.9));
    }
    yield* this.relax();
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
      cue: 'The body stays put while the head turns far around, up to 270 degrees either way, and bobs up and down to judge how far off something is. Owls cannot move their eyes, so this is how they look.',
    },
    forage: {
      eats: 'voles',
      label: 'Pounce from a perch',
      cue: 'Sits quietly, stares down at a vole in the grass, then swoops without a sound on open wings. At the last moment it pulls its head back and throws its feet forward, talons spread. Mostly a dusk and night hunt; shown here in daylight.',
    },
  };

  /** How far from the perch it drops, in stage units. */
  protected pounceRange = 10;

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
    // Then bobs, looking at something out ahead.
    for (let i = 0; i < 3; i++) {
      yield* this.poseTo({ neck: 1.4, neckExt: 2.6 }, 0.22);
      yield* this.poseTo({ neck: -0.3, neckExt: 1 }, 0.22);
    }
    yield* this.relax(0.3);
  }

  /** The perches it hunts from, if some serve better than the rest of those it uses. */
  protected huntsFrom: PerchKind[] = this.ecology.perches;

  /** To the nearest free perch of `kinds` that is `ok`, or stays on one; any perch where none is. */
  protected *toPerchWhere(ok: (q: Vec) => boolean, kinds = this.ecology.perches): Script {
    const off = (q: Vec) => Math.hypot(q.x - this.pos.x, q.y - this.pos.y);
    const good = this.world.habitat.perches.filter((q) => kinds.includes(q.kind) && this.inBox(q) && this.clearOf(q) && ok(q)).sort((a, b) => off(a) - off(b));
    if (!good.length) return yield* this.toPerch();
    if (!this.airborne && off(good[0]) < 0.5) return;
    this.claim = good[0];
    yield* this.flyOver(good[0]);
  }

  *pounce(): Script {
    // A perch with voles far enough out for a slanting glide down to them.
    const m = this.mealRange();
    const far = (y: number) => 0.85 * y;
    yield* this.toPerchWhere((q) => !!m && Math.max(q.x - m[0], m[1] - q.x) > far(q.y) && Math.max(m[0] - q.x, q.x - m[1]) < 4, this.huntsFrom);
    const perch = { ...this.pos };
    const mark = this.preySpot(this.groundSpot(perch.x + (perch.x < 50 ? 1 : -1) * this.pounceRange, 2), far(perch.y));
    const dir = (this.pose.facing = mark.x > perch.x ? 1 : -1);
    yield* this.lookAround(1.5);
    // Leans out and turns its face down to it.
    yield* this.poseTo({ neck: 0, head: -1.3, pitch: 0.1 }, 0.25);
    yield* this.wait(1.2);
    // A stroke or two, then down on open wings, the head in line with the prey "until the last moment"; then it "pulls
    // its head back, and thrusts its feet forward with the talons spread wide" [OP-HUNT] (research/birds/strigidae.md).
    // From a low perch it sets its wings sooner and strikes from lower down, so it still glides.
    const s = Math.min(1, perch.y / 20);
    const y = Math.min(9, perch.y * 0.4 * s);
    // Straight down onto one right under it, else short of it by the reach of the feet.
    const under = Math.abs(mark.x - perch.x) < this.size * 0.7;
    const x = mark.x - (under ? 0 : dir * this.size * 0.3);
    let t = 0;
    const trim = (dt: number) => {
      if (!this.airborne || (t += dt) < 0.4 * s) return;
      // The body flatter than its path, both wings spread to show either side of it, trimmed a little as it comes down.
      const k = Math.min(1, (t - 0.4 * s) / 0.2), p = this.pose;
      p.flap += (0.6 + 0.1 * Math.sin(t * 4.1) - p.flap) * k;
      p.wingTilt = (0.28 + 0.08 * Math.sin(t * 2.7)) * k;
      p.pitch += (-0.3 - p.pitch) * k;
      p.head += (Math.atan2(mark.y - this.pos.y, Math.abs(mark.x - this.pos.x)) - p.head) * k;
    };
    yield* this.alongside(this.flyTo({ x: x + ((perch.x - x) * y) / perch.y, y }, { land: false, speed: 0.9 }), trim, { after: true });
    this.pose.wingTilt = 0;
    yield* this.grab(mark, 3, {
      pose: { feet: under ? 1 : 1.5, pitch: 0.45, neck: 1.6, neckExt: 1.7, head: -0.5, headThrust: -0.6, flap: 0.6, tailFan: 0.7 },
      mantle: 0.5, tear: this.tearPose,
    });
    // Off ahead and round in the air, back up to its perch.
    yield* this.flyTo({ x: this.within(this.pos.x + dir * 6), y: 8 }, { land: false });
    yield* this.flyTo(perch);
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
      cue: 'Calls from a perch, and the rhythm names the species: a Barred Owl’s eight or nine notes in two phrases against a Great Horned Owl’s five deeper ones. Mostly heard from dusk to dawn; shown here in daylight.',
    },
  };

  /** Pause in seconds after each note. The count of notes is one more than the count of pauses. */
  protected hootGaps: number[] = [0.5, 0.5, 0.5];

  /** The words of the call by the note they start at, where its phrases differ. */
  protected hootWords: Record<number, string> = {};

  *hoot(): Script {
    yield* this.toPerch();
    yield* this.hootOnce();
  }

  /** The whole call, once. */
  protected *hootOnce(): Script {
    yield* this.poseTo({ pitch: 0.85, neck: 1.1 }, 0.3);
    const secs = this.hootGaps.reduce((a, b) => a + b + 0.25, 1.5);
    this.say(this.ecology.call, secs);
    for (const [i, gap] of [...this.hootGaps, 0].entries()) {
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
  protected override pounceRange = 8;

  // research/birds/strigidae.md, Hoot.
  static override behaviors: BehaviorTable<BarredOwl> = {
    hoot: {
      label: 'Hoot',
      cue: 'Calls from a perch, eight or nine notes in two phrases: “who cooks for you, who cooks for you-all”. A mate often answers. Mostly heard from dusk to dawn, though a Barred Owl also calls by day.',
    },
  };

  protected override hootWords = { 0: 'who-cooks-for-you', 4: 'who-cooks-for-you-all' };

  /** Pairs "often call back and forth with their mates" [BW-B]: with no flock about, a mate flies in to a perch near by and answers. */
  override *hoot(): Script {
    if (this.flock?.on) return yield* super.hoot();
    // A perch in a tree of its own, but not across the scene.
    const partner = (p: Vec) => this.world.habitat.perches.find((q) => this.ecology.perches.includes(q.kind) && Math.abs(q.x - p.x) > 1.5 * this.size && Math.hypot(q.x - p.x, q.y - p.y) < 18);
    yield* this.toPerchWhere((q) => !!partner(q));
    const at = partner(this.pos);
    if (!at) return yield* super.hoot();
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

  protected override hootGaps = [1, 0.35, 0.8, 0.8];
  protected override pounceRange = 14;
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
      cue: 'The tail jerks up and down every few seconds while the owl sits still and stares. A hunting owl, usually in good light; a small owl with a long, cocked tail that is not flicking is probably something else.',
    },
    forage: {
      eats: 'flock',
      label: 'Daytime dash',
      cue: 'Perched in the open at the top of a conifer, in full daylight, until it launches on a fast, undulating dash after a songbird. Chickadees and nuthatches scold it, which is often how it gets found.',
    },
  };

  override forage(): Script {
    return this.dayHunt();
  }

  *tailFlick(): Script {
    yield* this.toPerch();
    for (let i = 0; i < 5; i++) {
      yield* this.poseTo({ tailAngle: 0.9, tailFan: 0.4 }, 0.1);
      yield* this.poseTo({ tailAngle: this.look.tailCock - 0.3, tailFan: 0 }, 0.08);
      yield* this.poseTo({ tailAngle: this.look.tailCock }, 0.1);
      yield* this.lookAround(rand(0.6, 1.4));
    }
    yield* this.relax();
  }

  *dayHunt(): Script {
    yield* this.toPerch();
    yield* this.lookAround(2);
    yield* this.poseTo({ tailAngle: 0.9 }, 0.1);
    const mark = this.preySpot({ x: this.within(this.pos.x + this.inward * 25), y: 8 });
    yield* this.strikeAt(mark, { hold: Infinity });
    this.world.burst('leaf', this.pos.x, this.pos.y, 5, mark.x > this.pos.x ? 1 : -1);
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
    note: 'A heart-shaped face, long legs and a slim body, and the most sensitive hearing of any owl. They hunt open ground by flying low over it, not by waiting on a perch.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 8, power: 0.35, agility: 0.5, glide: 0.8, hover: 0.3, flapRate: 4, flapDuty: 0.7 };
  static override ecology: Partial<Ecology> = { perches: ['post', 'branch'], posture: 0.6 };
  static override look: Partial<Look> = { build: 0.5, headSize: 1.4, beakLength: 0.3, tailLength: 0.25, wingSpan: 2.8, legLength: 0.35, eye: '#1a1a1a' };

  static override behaviors: BehaviorTable<Tytonidae> = {
    forage: {
      eats: 'voles',
      label: 'Quarter low, then drop',
      cue: 'Pale and ghostlike, it floats slowly back and forth a few feet over open ground with the head tipped down, listening for voles, hangs for a moment, then drops. Wingbeats are silent and buoyant, unlike a hawk’s. Normally a dusk and night hunt; shown here in daylight.',
    },
  };

  override forage(): Script {
    return this.quarterSearch();
  }

  *quarterSearch(): Script {
    const [a, b] = this.mealRange(true) ?? [20, 50];
    yield* this.quarterOver(a, b, 3, 2, 0.55);
    // Hears one, hangs over it a moment, and drops.
    const mark = this.preySpot(this.groundSpot(this.pos.x, 2));
    yield* this.flyTo({ x: mark.x, y: 3 }, { land: false, speed: 0.5 });
    yield* this.hoverFor(1.2, { aim: -1 });
    yield* this.grab(mark);
    yield* this.toPerch();
    yield* this.relax();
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
    note: 'White heart-shaped face, golden-buff back and white underparts, with no ear tufts. Scarce on the Miller Peninsula, best looked for at dusk over fields and near old outbuildings.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'kschhh (a harsh, raspy screech)',
    presence: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.36,
    body: '#c99a5e',
    belly: '#f6f1e7',
    head: '#f4efe4',
    eyeRing: '#d8b98a',
    spots: '#8c8a84',
    wing: '#c0925a',
    tail: '#d6b684',
    beak: '#e8dcc0',
    legs: '#e8dcc0',
  };
}
