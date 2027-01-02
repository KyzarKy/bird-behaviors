/**
 * Yard birds from three orders: woodpeckers (extending Picidae), pigeons and
 * doves, swifts (extending Apodiformes) and nighthawks.
 */
import { Bird, clamp, drawnFlapRate, MIN_GAP, rand, type Pose } from '../core/Bird';
import type { BehaviorTable, Ecology, FlightProfile, Look, Script, Taxon, Variants, Vec } from '../core/traits';
import { STAGE, type Trunk, type World } from '../core/World';
import { GALL_TOP, WELL } from '../core/food';
import { Flock } from '../core/Flock';
import { Picidae } from './piciformes';
import { Apodiformes, RufousHummingbird } from './apodiformes';

// ================================================================ Picidae

/** The tallest bare trunk is the loudest sounding board. */
const tallestSnag = (world: World) => [...world.habitat.trunks.filter((t) => t.climb)].sort((a, b) => b.climb![1] - a.climb![1])[0];

/**
 * One head stroke; phase advances by pi per stroke. The head swings back from the bark and drives the bill into it,
 * far enough to see (a stroke much smaller than the head is invisible at the roll's speed) and onto the bark.
 */
const strike = (p: Pose, phase: number) => {
  const hit = Math.abs(Math.sin(phase));
  p.neck = 1.2 - 1.8 * hit;
  p.head = 0.2 - 1.3 * hit;
  // The body rocks in from its lean (Picidae posture 0.25) with each blow, so the bill meets the bark.
  p.pitch = 0.25 - 0.5 * hit;
};

// ------------------------------------------------------------- Dryobates

export abstract class Dryobates extends Picidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Dryobates',
    common: 'Pied woodpeckers',
    note: 'Small black-and-white woodpeckers with a white stripe down the back. The species are close to identical in plumage and are told apart by size, bill length and voice.',
  };

  static override look: Partial<Look> = {
    body: '#2a2a2a',
    belly: '#f2efe8',
    head: '#2a2a2a',
    wing: '#2a2a2a',
    wingBar: '#f2f2ee',
    eyeLine: '#f4f4f0',
    tail: '#2a2a2a',
    beak: '#3a3a3a',
    legs: '#5a5a5a',
  };

  /** Strokes per second and length of one roll. */
  protected drumHz = 15;
  protected drumSecs = 1.3;

  // Same routine as Picidae.drum, with the roll speed and length taken from the species.
  override *drum(): Script {
    const snag = tallestSnag(this.world);
    if (!snag?.climb) return;
    yield* this.flyToTrunk(snag, snag.climb[1] - 3, true);
    this.pose.tailAngle = -0.5;
    for (let roll = 0; roll < 2; roll++) {
      yield* this.wait(0.6);
      this.say('drrrrrrt', 1.2);
      let phase = 0;
      for (let t = 0; t < this.drumSecs; ) {
        const dt = yield;
        t += dt;
        phase += dt * Math.PI * this.drumHz;
        strike(this.pose, phase);
      }
      yield* this.relax(0.1);
      this.pose.tailAngle = -0.5;
      yield* this.lookAround(1.5);
    }
  }
}

export class DownyWoodpecker extends Dryobates {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Dryobates pubescens',
    common: 'Downy Woodpecker',
    note: 'The smallest woodpecker here, with a bill about a third the length of its head. Resident at Gardiner and around the Miller Peninsula yards, often on weed stalks and alder twigs; adult males have a red patch on the back of the head; females have none.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 11 };

  static override ecology: Partial<Ecology> = {
    call: 'pik! (soft); whinny that falls in pitch',
    presence: [3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3],
  };

  static override look: Partial<Look> = { length: 0.16, build: 0.55, beakLength: 0.5, tailLength: 0.4, nape: '#c4161c' };
  static override variants: Variants = { female: { nape: undefined } };

  static override behaviors: BehaviorTable<DownyWoodpecker> = {
    forage: {
      label: 'Hitch up the trunk',
      needs: 'bark',
      cue: 'Hitches up the trunk in jerks, springing with both feet at once, tail pressed to the bark as a prop, stopping to tap and probe for beetle grubs and ants. A Downy also works sideways and down the trunk more readily than most woodpeckers.',
    },
    stemProbe: {
      eats: 'galls',
      label: 'Probe weed stems',
      feeding: true,
      cue: 'Small enough to forage on weed stems and slender twigs. Perches on top of a tall weed such as goldenrod and hammers at a gall to get the larva inside, often hanging upside down, then moves on. A Hairy never feeds on weed stalks; it works trunks and big limbs.',
    },
  };

  protected override drumHz = 14;
  // Under a second, shorter than a Hairy's (research/birds/picidae.md, "Drum rates").
  protected override drumSecs = 0.8;
  protected override roam = 0.3;

  /**
   * Lands on top of a goldenrod stalk, then goes down it to the gall, often head first (hanging upside down),
   * otherwise tail first, leaning on its tail, and hammers the gall open for the larva; then the next stalk.
   * research/birds/picidae.md (AAB, Audubon).
   */
  *stemProbe(): Script {
    const galls = [...(this.world.food.find((f) => f.kind === 'galls')?.units ?? [])].sort(() => Math.random() - 0.5);
    for (const gall of galls.slice(0, 2)) {
      const stem = { x: gall.x, width: 0.2 };
      yield* this.flyOver({ x: gall.x, y: gall.y + GALL_TOP });
      yield* this.wait(rand(0.3, 0.6));
      yield* this.swingOnto(stem, Math.random() < 0.35, gall);
      this.pose.tailAngle = -0.5;
      for (let bout = 0; bout < 2; bout++) {
        yield* this.peck(Math.ceil(rand(3, 5)), 1, bout === 0, true);
        this.world.burst('chip', gall.x, gall.y, 2, this.pose.rotation < 0 ? 1 : -1);
        yield* this.wait(rand(0.2, 0.4));
      }
    }
    yield* this.relax();
  }
}

export class HairyWoodpecker extends Dryobates {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Dryobates villosus',
    common: 'Hairy Woodpecker',
    note: 'A near copy of the Downy at robin size, with a bill as long as its head. Uncommon but regular in the conifers at the yard edge around the Miller Peninsula and Discovery Bay; it keeps more to big trunks than the Downy does. Adult males have a narrow red band across the back of the head; females have none.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'PEEK! (sharp, loud); even rattle on one pitch',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = { length: 0.23, build: 0.55, beakLength: 1, tailLength: 0.45, nape: '#c4161c' };

  static override variants: Variants = { female: { nape: undefined } };

  static override behaviors: BehaviorTable<HairyWoodpecker> = {
    forage: {
      label: 'Hitch up the trunk',
      needs: 'bark',
      cue: 'Hitches up trunks and big limbs in jerks, springing with both feet at once, tail pressed to the bark as a prop. It pries off flakes of bark and digs into dead wood for beetle grubs, hammering harder than a Downy.',
    },
    drum: {
      label: 'Drum',
      needs: 'bark',
      cue: 'A loud roll on a dead trunk, branch or pole: about 26 beats in one second, so fast that they run together. A Downy’s roll is slower. Drumming is the woodpecker’s song: it claims territory, and it is far louder than the quiet taps of feeding.',
    },
  };

  protected override taps: [number, number] = [4, 7];
  protected override flakes = 5;
  // Faster than a Downy's, for about a second (research/birds/picidae.md, "Drum rates").
  protected override drumHz = 26;
  protected override drumSecs = 1;
}

// ------------------------------------------------------------- Dryocopus

export abstract class Dryocopus extends Picidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Dryocopus',
    common: 'Black woodpeckers',
    note: 'Crow-sized woodpeckers that dig deep into dead wood for carpenter ants. Their feeding holes are rectangles, often a foot or more long, and the chips pile up on the ground below.',
  };

  static override behaviors: BehaviorTable<Dryocopus> = {
    forage: {
      eats: 'barkBugs',
      label: 'Excavate a hole',
      cue: 'Braces its tail, pulls its long neck far back, and hits the dead wood with powerful single blows, heard as a heavy thunk, to reach the carpenter ants inside. Large chips pile up on the ground below. Often works low, on stumps and fallen logs. No other woodpecker here leaves rectangular holes this big, often a foot or more long.',
    },
    drum: {
      label: 'Drum',
      cue: 'A deep, loud roll that carries a long way through the woods.',
    },
  };

  /** How long the hole gets, in metres: "a foot or more long" (AAB Pileated life history), drawn at the foot. */
  protected holeLength = 0.3048;
  /** How often it works low on the trunk, near the base: "often on logs and near tree bases, at all heights" (AAB overview). */
  protected lowShare = 0.65;

  override forage(): Script {
    return this.excavate();
  }

  /**
   * Clings low on the trunk (often) or anywhere up it, then digs a rectangular hole upward in rounds of three blows,
   * each blow a full pull back of the neck and a heavy strike (`blow`). The hole grows with every blow, large chips fly
   * out and lie where they fall, and it hitches up as the hole lengthens, until the last round breaks into the
   * carpenter ants' gallery. research/birds/picidae.md (AAB, ML 547384101).
   */
  *excavate(): Script {
    const trunk = this.findTrunk();
    if (!trunk?.climb) return;
    const [bottom, top] = trunk.climb;
    const full = (this.holeLength / this.look.length) * this.size;
    const rounds = 4;
    const hit = { neck: -0.7, head: -1.2, pitch: this.ecology.posture - 0.3 };
    // The bill, at the strike, from the feet.
    const reach = () => this.billWith(hit).y - this.pos.y;
    // The hole runs up from the bill's first strike; the feet end a round's climb below it, inside the bark.
    const highest = Math.max(bottom + 1, top - 2 - full);
    const y0 = Math.random() < this.lowShare ? bottom + 1 : bottom + 1 + Math.random() * (highest - bottom - 1);
    const side = yield* this.flyToTrunk(trunk, y0, true);
    this.pose.tailAngle = -0.5;
    const base = this.pos.y + reach();
    // Not sourced: the width; a rectangle narrower than the trunk's face.
    const w = Math.min(full * 0.3, trunk.width * 0.5);
    const cx = clamp(this.billWith(hit).x, trunk.x - trunk.width / 2 + w / 2, trunk.x + trunk.width / 2 - w / 2);
    const hole = this.world.cut(cx, base, w * 0.4, 0.2, this);
    const grow = (k: number) => {
      hole.h = Math.max(0.2, full * k);
      hole.w = w * Math.min(1, 0.4 + k);
      hole.y = base + hole.h / 2 - 0.1;
    };
    for (let round = 0; round < rounds; round++) {
      for (let n = 0; n < 3; n++) {
        yield* this.blow(hit, 1, rand(0.22, 0.36), 0.07);
        const tip = this.billTip();
        grow((round * 3 + n + 1) / (rounds * 3));
        this.world.burst('chip', tip.x, tip.y, 3, side, { speed: 1.2, r: 0.3, stay: this });
        // The last blows break into the carpenter ants' gallery.
        if (round === rounds - 1 && n === 1) yield* this.glimpse();
        if (round === rounds - 1 && n === 2) this.take(1.2);
        yield* this.wait(rand(0.06, 0.25));
      }
      // Back to rest between rounds, the tail kept braced.
      const rest = this.restingPose();
      yield* this.poseTo({ neck: rest.neck, neckExt: rest.neckExt, head: rest.head, pitch: rest.pitch }, 0.15);
      // Up to the hole's new top for the next round.
      if (round < rounds - 1) {
        yield* this.wait(rand(0.2, 0.5));
        yield* this.hitch(base + hole.h - 0.3 - reach() - this.pos.y);
      }
    }
    yield* this.wait(0.6);
    yield* this.relax(0.2);
  }

  override *drum(): Script {
    const snag = tallestSnag(this.world);
    if (!snag?.climb) return;
    yield* this.flyToTrunk(snag, snag.climb[1] - 3, true);
    this.pose.tailAngle = -0.5;
    for (let roll = 0; roll < 2; roll++) {
      yield* this.wait(0.8);
      this.say('DRRRRRRUM', 2.2);
      const secs = 2.6;
      let phase = 0;
      for (let t = 0; t < secs; ) {
        const dt = yield;
        t += dt;
        // Strokes per second climb from 5 to 12 and fall back. (No source gives the Pileated's drum pattern; the cue claims only a roll.)
        phase += dt * Math.PI * (5 + 7 * Math.sin((Math.PI * t) / secs));
        strike(this.pose, phase);
      }
      yield* this.relax(0.15);
      this.pose.tailAngle = -0.5;
      yield* this.lookAround(2);
    }
  }
}

export class PileatedWoodpecker extends Dryocopus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Dryocopus pileatus',
    common: 'Pileated Woodpecker',
    note: 'Crow-sized and black with a flaming red crest and white stripes on the face. Resident in the big timber around Discovery Bay and the Miller Peninsula; listen for the loud, wild call before you see it. The male is red from the bill back, with a red mustache; the female has a black forehead and mustache.',
  };

  // Steady, crow-like flapping, but with a rise and fall at the end of each cycle.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 12, power: 0.5, agility: 0.35, flapRate: 4.5, flapDuty: 0.7, cyclePeriod: 1.3 };

  static override ecology: Partial<Ecology> = {
    call: 'kuk-kuk-kuk-kuk-kuk-kuk (loud, ringing, wandering in pitch)',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.46,
    build: 0.5,
    headSize: 1.1,
    beakLength: 1.1,
    wingSpan: 1.5,
    tailLength: 0.4,
    crest: 'pointed',
    body: '#1f1f21',
    belly: '#26262a',
    head: '#1f1f21',
    cap: '#c4161c',
    mustache: '#c4161c',
    throat: '#f3f3f0',
    eyeLine: '#f3f3f0',
    wing: '#1f1f21',
    underwing: '#f5f5f2',
    tail: '#1f1f21',
    beak: '#4a4a4a',
    legs: '#3a3a3a',
  };
  // Her forehead and mustache are black, the crest still red (research/birds/picidae.md, "Male and female heads").
  static override variants: Variants = { female: { mustache: '#1f1f21', forehead: '#1f1f21' } };
}

// ----------------------------------------------------------- Sphyrapicus

export abstract class Sphyrapicus extends Picidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Sphyrapicus',
    common: 'Sapsuckers',
    note: 'Woodpeckers that drill neat rows of shallow wells in trees and shrubs and lap up the sap with a short, brush-tipped tongue. They spend most of their time near their wells and guard them.',
  };

  static override behaviors: BehaviorTable<Sphyrapicus> = {
    forage: {
      eats: 'sap',
      label: 'Tend sap wells',
      cue: 'Drills rows of small, shallow wells across a trunk, row above row, then stays near them and laps up the sap that seeps out with its brush-tipped tongue, chasing off other birds. Hummingbirds and other woodpeckers come to drink at its wells.',
    },
    drum: {
      label: 'Drum',
      cue: 'Not a smooth roll: an irregular, stuttering drum.',
    },
  };

  override forage(): Script {
    return this.tapWells();
  }

  /**
   * Clings at the edge of its patch of wells, drills a new row across the top of it (each well opened by a few quick
   * blows, reaching across the bark in front), then laps sap at wells in the rows below. Part way through another bird
   * (a Rufous Hummingbird or a Hairy Woodpecker, both drinkers at sapsucker wells) comes in; it threatens, flies at it
   * and comes straight back to the wells. research/birds/picidae.md (BirdWeb, Audubon, AAB, ML 417418551). No source
   * gives the tongue's reach, so no tongue is drawn: only the bill at the well, lapping.
   */
  *tapWells(): Script {
    const trunk = this.findTrunk();
    if (!trunk?.climb) return;
    const sap = this.world.food.find((f) => f.kind === 'sap')?.units.filter((u) => Math.abs(u.x - trunk.x) < trunk.width / 2) ?? [];
    const drill = this.drillPose();
    const ys = [...new Set(sap.map((u) => u.y))].sort((a, b) => a - b);
    const gap = ys.length > 1 ? ys[1] - ys[0] : 0.6;
    const topRow = ys.length ? ys[ys.length - 1] + gap : trunk.climb[0] + 4;
    // Feet low enough that the bill, struck against the bark, meets a well at height y.
    const footFor = (y: number) => y - (this.billWith(drill).y - this.pos.y);
    const side = yield* this.flyToTrunk(trunk, footFor(topRow), true);
    const edge = trunk.x + (side * trunk.width) / 2;
    // The wells on its half of the face, nearest its edge first: what it reaches from there.
    const near = (y: number) =>
      (sap.length ? [...new Set(sap.map((u) => u.x))] : [trunk.x + side * 0.85, trunk.x + side * 0.5, trunk.x + side * 0.15])
        .filter((x) => Math.sign(x - trunk.x) === side)
        .sort((a, b) => Math.abs(a - edge) - Math.abs(b - edge))
        .map((x) => ({ x, y }));
    this.pose.tailAngle = -0.5;
    const reachFor = (well: Vec) => well.x - this.billWith(drill).x;
    const at = (well: Vec) => this.sidle(trunk, reachFor(well), 0.2);
    const home = () => this.sidle(trunk, edge - this.pos.x, 0.2);
    const upTo = (y: number) => this.hitchTo(footFor(y));

    // A new row across the top of the patch.
    for (const well of near(topRow)) {
      yield* at(well);
      let hole = null as ReturnType<World['cut']> | null;
      for (let n = 0; n < 3; n++) {
        yield* this.blow(drill, 0.35, 0.12, 0.05);
        if (!hole) {
          hole = this.world.cut(well.x, well.y, WELL.w * 0.4, WELL.h * 0.6, this);
          this.world.burst('chip', well.x, well.y, 2, side);
        }
        Object.assign(hole, { w: WELL.w * (0.4 + 0.2 * (n + 1)), h: WELL.h * Math.min(1, 0.6 + 0.2 * (n + 1)) });
      }
      yield* this.wait(0.15);
    }
    yield* this.relax(0.1);
    this.pose.tailAngle = -0.5;

    // Laps at wells below, staying with the patch; another bird comes in part way through and is chased off.
    const rows = ys.length ? [...ys].sort(() => Math.random() - 0.5).slice(0, 4) : [topRow];
    for (let i = 0; i < rows.length; i++) {
      if (i === 2) {
        yield* this.chaseFromWells(trunk, side, rows[i]);
        this.pose.tailAngle = -0.5;
      }
      yield* home();
      yield* upTo(rows[i]);
      const wells = near(rows[i]);
      yield* at(wells[Math.floor(Math.random() * Math.min(2, wells.length))]);
      yield* this.lap();
    }
    yield* home();
    yield* this.relax();
    // The chased bird is out of sight before the behavior ends.
    while (this.party.some((o) => o.pos.x > -6 && o.pos.x < 106 && o.pos.y < 56)) yield;
  }

  /** Bill into the bark in front, past the trunk's edge: how it reaches a well from where it clings. */
  protected drillPose() {
    return { neck: -0.9, head: -1.6, pitch: this.ecology.posture - 0.35 };
  }

  /** Bill at the well, a little open, lapping: small dips of the head for a second or two, taking the sap that seeped out. */
  protected *lap(): Script {
    const drill = this.drillPose();
    yield* this.poseTo({ ...drill, beakOpen: 0.35 }, 0.12);
    this.take(0.5);
    // Each dip draws the bill back off the well and puts it in again, the bill opening and closing a little.
    for (let k = Math.ceil(rand(6, 9)); k > 0; k--)
      yield* this.tween(rand(0.15, 0.22), (t) => {
        const lift = Math.sin(Math.PI * t);
        this.pose.neck = drill.neck + 0.3 * lift;
        this.pose.head = drill.head + 0.5 * lift;
        this.pose.beakOpen = 0.35 - 0.25 * lift;
      });
    const rest = this.restingPose();
    yield* this.poseTo({ neck: rest.neck, head: rest.head, pitch: rest.pitch, beakOpen: 0 }, 0.12);
  }

  /**
   * Another bird comes to drink at the wells on the far half of the trunk: it calls, thrusts its head and flicks its
   * wings at it, flies at it, and the other bird turns and leaves; then it flies straight back to the patch (AAB life history:
   * guards them from other sapsuckers, other birds and mammals, with head thrusting, wing flicking and loud calls).
   */
  protected *chaseFromWells(trunk: Trunk, side: 1 | -1, wellY: number): Script {
    const hummer = Math.random() < 0.5;
    const other = hummer ? new RufousHummingbird(this.world, false) : new HairyWoodpecker(this.world, false);
    // It comes down out of the sky on the far side of the trunk, to the wells on that half: a hummingbird hovers with
    // its bill at one, a Hairy clings at the trunk's far edge beside them.
    const far = -side as 1 | -1;
    const from = { x: trunk.x + far * 22, y: 56 };
    // The hummingbird's bill tip on the outermost well of that half, hovering tilted up a little.
    Object.assign(other.pose, { facing: side, pitch: 0.5 });
    other.pos = { x: 0, y: 0 };
    const tip = other.billTip();
    const well = { x: trunk.x + far * (trunk.width / 2 - 0.35), y: wellY };
    const to = hummer ? { x: well.x - tip.x, y: well.y - tip.y } : { x: trunk.x + (far * trunk.width) / 2, y: wellY - other.size * 0.3 };
    // At its own cruising speed, braking over the last few units into the hover or onto the bark.
    const cruise = other.cruise;
    const len = Math.hypot(to.x - from.x, to.y - from.y);
    const brake = Math.min(4, len / 3);
    const coast = (len - brake) / cruise;
    const arrive = coast + (2 * brake) / cruise;
    const along = (t: number) => {
      if (t < coast) return cruise * t;
      const u = Math.min(t, arrive) - coast;
      return len - brake + cruise * u - (cruise * cruise * u * u) / (4 * brake);
    };
    // It flees a little faster than it cruises, up and away the way it came, getting going over 0.2 s.
    const flee = cruise * 1.1, up = 0.48, out = Math.sqrt(1 - up * up);
    let fled = -1;
    const path = (t: number): Vec => {
      if (fled < 0 || t < fled) {
        const k = along(t) / len;
        return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
      }
      const d = t - fled;
      const s = d < 0.2 ? (flee * d * d) / 0.4 : flee * (d - 0.1);
      return { x: to.x + far * out * s, y: to.y + up * s };
    };
    const v = other.pose;
    const clock = this.flyOther(other, path, hummer ? 12 : 8, (t) => {
      if (t < arrive || (fled >= 0 && t >= fled)) return;
      // At the wells, drinking, facing them.
      v.facing = (-far) as 1 | -1;
      if (hummer) v.pitch = 0.5;
      else {
        v.rotation = (-far * Math.PI) / 2;
        v.facing = (-far) as 1 | -1;
        v.wings = 'folded';
        v.pitch = 0.25;
        v.tailAngle = -0.5;
        v.flap = 0;
        other.airborne = false;
      }
    });
    // It lets it get to the wells and drink a moment.
    while (clock() < arrive + rand(0.6, 1)) yield;
    this.say(this.ecology.call, 1.2);
    for (let k = 0; k < 2; k++) {
      // Head thrust out at it, away from the bark, with a flick of the wings.
      this.pose.wings = 'open';
      yield* this.poseTo({ neck: 1.5, head: 0.7, flap: 0.6 }, 0.1);
      yield* this.poseTo({ neck: 0.95, head: this.restingPose().head, flap: -0.2 }, 0.14);
      this.pose.wings = 'folded';
    }
    // Then at it, round the trunk: the other bird turns and goes as it comes.
    fled = clock();
    Object.assign(v, { rotation: 0, wings: 'open', tailAngle: 0, stand: 0 });
    other.airborne = true;
    const c = path(clock() + 0.3);
    // Close in to the trunk: the turn back from a fast chase swings a few units wide (sweep: out to the edge of the site's
    // 8-unit margin at trunk ± 5).
    yield* this.flyTo({ x: clamp(c.x, trunk.x - 3, trunk.x + 3), y: c.y + 1 }, { land: false, speed: 1.5 });
    this.say(this.ecology.call, 0.8);
    yield* this.flyToTrunk(trunk, wellY - (this.billWith(this.drillPose(), this.pos, true).y - this.pos.y), true, side);
  }

  override *drum(): Script {
    const snag = tallestSnag(this.world);
    if (!snag?.climb) return;
    yield* this.flyToTrunk(snag, snag.climb[1] - 3, true);
    this.pose.tailAngle = -0.5;
    for (let burst = 0; burst < 2; burst++) {
      yield* this.wait(0.5);
      this.say('rat-a-tat… tat-tat… tat', 2);
      // Irregular: quick strokes and longer gaps mixed at random, not an even roll (AAB overview: "irregular,
      // stuttering drumming"; no source gives the pattern, so no pattern is drawn).
      for (let n = 0; n < 14; n++) {
        yield* this.poseTo({ neck: -0.15, head: -0.9 }, 0.03);
        yield* this.poseTo({ neck: 0.95, head: 0 }, Math.random() < 0.55 ? rand(0.05, 0.08) : rand(0.18, 0.45));
      }
      yield* this.relax(0.1);
      this.pose.tailAngle = -0.5;
      yield* this.lookAround(1.5);
    }
  }
}

export class RedBreastedSapsucker extends Sphyrapicus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Sphyrapicus ruber',
    common: 'Red-breasted Sapsucker',
    note: 'The whole head and breast are red, with a pale bill and a white patch on a black wing. Uncommon around the Miller Peninsula, mostly seen in fall and winter in alder and orchard trees; the rows of wells are the best sign.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'neeer (nasal mew)',
    presence: [2, 2, 2, 2, 1, 1, 1, 1, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.21,
    build: 0.55,
    beakLength: 0.8,
    body: '#2b2b2b',
    belly: '#e8dca0',
    head: '#b3202a',
    breast: '#b3202a',
    throat: '#b3202a',
    wing: '#2b2b2b',
    wingBar: '#f2f2ee',
    tail: '#2b2b2b',
    beak: '#4a4a4a',
    legs: '#4a4a4a',
  };
}

// ============================================================ Columbiformes

export abstract class Columbiformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Columbiformes',
    common: 'Pigeons and doves',
    note: 'Plump, small-headed, short-billed seed and fruit eaters. They feed their young on crop milk and drink by sucking, without tilting the head back.',
  };

  static override ecology: Partial<Ecology> = { gait: 'walk', groundSpeed: 4, headBob: true, perches: ['branch', 'post', 'treetop'], posture: 0.3 };
}

export abstract class Columbidae extends Columbiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Columbidae',
    common: 'Pigeons and doves',
    note: 'Big flight muscles make a fast takeoff, often with a loud wing clap. The head thrusts forward and holds while the body catches up, which is what makes the walk look nodding.',
  };
  static override ecology: Partial<Ecology> = { flockSize: 10 };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 15,
    power: 0.75,
    agility: 0.45,
    braking: 0.3,
    glide: 0.5,
    flapRate: 7,
    flapDuty: 1,
  };

  static override look: Partial<Look> = {
    crop: true,
    build: 0.7,
    neckLength: 0.1,
    legLength: 0.1,
    tailLength: 0.45,
    wingSpan: 1.9,
    headSize: 0.65,
    beakLength: 0.55,
    tailShape: 'fan',
  };

  static override behaviors: BehaviorTable<Columbidae> = {
    forage: {
      label: 'Walk and peck seeds',
      cue: 'Walks with a steady head-nod, pecking up seeds from the ground as it goes. Compare the stop-and-stab of a robin.',
      eats: 'fallenSeed',
    },
    clapOff: {
      label: 'Burst into flight',
      cue: 'Crouches, then leaves the ground in one explosive takeoff with a noisy clap or whistle from the wings. Doves and pigeons all do it; the sound differs by species.',
    },
    displayFlight: {
      label: 'Display flight',
      cue: 'Rises in a steep, noisy climb, then spreads the wings and tail and glides down on stiff, motionless wings. A courting bird does this in sight of a mate.',
    },
    feedTogether: {
      eats: 'fallenSeed',
      label: 'Feed as a flock',
      cue: 'The flock walks and pecks together for fallen seed, heads bobbing, and claps up all at once when startled.',
      feeding: true,
      flock: true,
      leaves: true,
      weight: 2,
    },
    wheelTogether: {
      label: 'Wheel around together',
      cue: 'The flock lifts off together and circles in tight, synchronized loops, flashing as it turns, before swinging back down to land in a group.',
      flock: true,
    },
  };

  /** What the wings do at takeoff and at the top of the display. */
  protected wingSound = 'clatter';
  /** How high the display climb goes. */
  protected displayHeight = 30;

  override *forage(): Script {
    yield* this.toGround();
    yield* this.walkAndPeck(4);
    yield* this.relax();
  }

  /** How far it walks between bouts of pecking, at most and at least. */
  protected stroll: [number, number] = [6, 2];

  /** `rounds` of a walk over to another spot on the food and three quick pecks. */
  protected *walkAndPeck(rounds: number): Script {
    for (let i = 0; i < rounds; i++) {
      // Far enough each time for the nodding walk to show.
      yield* this.moveOnGround(this.foodSpot(...this.stroll).x);
      for (let j = 0; j < 3; j++) yield* this.peck(1, 0.8);
    }
  }

  *clapOff(): Script {
    yield* this.toGround();
    yield* this.peck(2);
    yield* this.poseTo({ crouch: 0.5, neck: 1.2 }, 0.12);
    this.say(this.wingSound, 1.6);
    this.world.burst('dust', this.pos.x, 0, 4, this.pose.facing);
    const dest = this.findPerch(undefined, 'far');
    if (dest) yield* this.flyOver(dest);
    yield* this.relax();
  }

  /** Beats at takeoff whose upstroke brings the wings together over the back (a pigeon's clap); 0 for a dove. */
  protected claps = 0;

  /** `flight` from the ground or a perch, the wings meeting over the back on its first beats (see claps). */
  protected *clapUp(flight: Script<unknown>): Script {
    if (!this.claps) return void (yield* flight);
    const secs = this.claps / drawnFlapRate(this.flight.flapRate);
    let aloft = 0;
    yield* this.alongside(flight, (dt) => {
      if (this.airborne && (aloft += dt) < secs && this.pose.flap > 0) this.pose.flap = Math.min(1.3, this.pose.flap * 2.2);
    }, { after: true });
  }

  /** Head up with a start, and the sound of its wings as it goes. */
  private *startle(heard = true): Script {
    yield* this.poseTo({ neck: 1.4, neckExt: 1.3 }, 0.1);
    if (heard) this.say(this.wingSound, 1.6);
  }

  /** Startled off the ground, away fast and straight. */
  protected *startleOff(): Script {
    yield* this.toGround(8, true);
    yield* this.lookAround(0.65);
    yield* this.startle();
    yield* this.clapUp(this.flyOver(this.findPerch(undefined, 'far') ?? this.groundSpot(this.mid + this.inward * 35, 8), { speed: 1.3 }));
    yield* this.relax();
  }

  /**
   * Spread over all the seed three deep (see depth), each bird walking to and fro over its own stretch and pecking, so no
   * two stand on one spot. Then one takes fright and the rest go up after it within a moment, off past the edge of the scene, and come back later.
   */
  override *feedTogether(): Script {
    const f = this.flock;
    const seed = this.world.site('fallenSeed');
    if (!f || !seed) return yield* this.forage();
    const lead = f.birds[0] === this;
    if (lead) {
      f.away = false;
      f.moveTo((seed.x[0] + seed.x[1]) / 2);
    }
    const n = f.birds.length;
    const place = this.placeIn();
    // Every bird's room has moved before any sets off, and with it the seed it can reach.
    yield* this.wait(0.05 + this.stagger);
    this.feedOn('fallenSeed');
    const home = seed.x[0] + ((seed.x[1] - seed.x[0]) * place) / (n - 1);
    this.depthTo = this.rowDepth(place);
    // Its stretch either side of home, clear of the next bird in its own row.
    const walk = Math.min(2.2, ((1.5 * (seed.x[1] - seed.x[0])) / (n - 1)) - MIN_GAP * this.size * 0.6);
    if (!this.onGround || Math.abs(home - this.pos.x) > 4) yield* this.flyOver({ x: home, y: 0 }, { ease: true });
    let way = place % 2 ? 1 : -1;
    // On foot, to and fro, until it is in its row.
    while (Math.abs(this.depth - this.depthTo) > 0.1) yield* this.moveOnGround(home + (way = -way) * walk, 1, true);
    const feed = function* (this: Columbidae): Script {
      yield* this.moveOnGround(home + (way = -way) * walk, 1, true);
      yield* this.peck(1, 0.8);
      yield* this.peck(1, 0.8);
      yield* this.peck(1, 0.8);
    }.bind(this);
    for (let i = 0; i < 4; i++) yield* feed();
    yield* this.regroup(feed);
    const out: 1 | -1 = f.center().x < STAGE.width / 2 ? 1 : -1;
    if (lead) f.away = true;
    if (!lead) yield* this.wait(rand(0.25, 0.5));
    this.depthTo = 0;
    yield* this.startle(lead);
    yield* this.clapUp(this.flyTo({ x: out > 0 ? STAGE.width + 15 : -15, y: rand(11, 19) }, { land: false, speed: 1.4 }));
    yield* this.untilAllOff(f);
    // Back from the edge they left by, to a row of their own places, the far ones first.
    const [lo, hi] = this.world.habitat.land;
    const half = Flock.half(this.size);
    const c = out > 0 ? hi - half : lo + half;
    yield* this.wait(0.5 + 0.15 * (out > 0 ? place : n - 1 - place));
    if (f.away) {
      f.away = false;
      f.moveTo(c);
    }
    const [a, b] = [Math.max(lo, c - half), Math.min(hi, c + half)];
    yield* this.flyTo({ x: a + ((b - a) * place) / (n - 1), y: 0 }, { ease: true });
    yield* this.relax();
  }

  *displayFlight(): Script {
    const dir = this.inward;
    const top = { x: this.within(this.pos.x + dir * 8), y: this.displayHeight };
    yield* this.flyTo(top, { land: false, speed: 1.15 });
    this.say(this.wingSound, 1.5);
    yield* this.flyTo({ x: this.within(top.x + dir * 24), y: 11 }, { land: false, glide: true, speed: 0.8 });
    yield* this.toPerch();
    yield* this.relax();
  }

  /**
   * Up together and round in circles, one way and then the other, seen from the side: undersides showing on the near half
   * of each and backs on the far half, the whole flock turning as one, then down together where it started.
   */
  *wheelTogether(): Script {
    const f = this.flock;
    if (!f) return yield* this.fly();
    const home = f.course.from;
    const box = this.box!;
    const spread = { x: 7, y: 4.5 };
    const h = (box.y[0] + box.y[1]) / 2 + 3;
    const [lo, hi] = [box.x[0] + spread.x - 4, box.x[1] - spread.x + 4];
    const row = this.rowSpot(...this.world.habitat.land, 0.7, undefined, home, 1).x;
    // Out first to the side with more room, and round three and a half times.
    const first = f.center().x < (lo + hi) / 2 ? hi : lo;
    const turns = Array.from({ length: 7 }, (_, i) => ({ x: i % 2 ? lo + hi - first : first, y: h }));
    const through = yield* this.wheelThrough(turns, { speed: 0.9, spread, ripple: 0.15, round: { height: 5, across: 3 } });
    // All down within a moment of each other.
    const speed = Math.hypot(row - this.pos.x, this.pos.y) / (this.cruise * Math.max(0.3, through + 1.2 - this.world.time));
    yield* this.flyTo({ x: row, y: 0 }, { ease: true, speed: clamp(speed, 0.6, 1.4) });
    yield* this.relax();
  }
}

// ------------------------------------------------------------ Patagioenas

export abstract class Patagioenas extends Columbidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Patagioenas',
    common: 'New World pigeons',
    note: 'Large forest pigeons that feed in trees. They climb about the outer twigs for berries and fly in fast flocks.',
  };

  static override behaviors: BehaviorTable<Patagioenas> = {
    canopyFeed: {
      eats: 'berries',
      label: 'Reach for berries',
      feeding: true,
      // research/birds/columbidae.md: leans forward off balance on slender branches, wings and tail half spread to steady
      // it, and hangs upside down for berries (Peeters 1962, Audubon); shrub fruits too (All About Birds). No source for
      // flapping, the tilt up or the dove contrast, so they are gone (owner, 2026-12-18).
      cue: 'A pigeon in a fruiting tree or shrub leans far out along a thin twig for one berry after another, wings and tail half open for balance, and for one of them tips right over and hangs upside down.',
    },
    // Display flight, feeding flock and wheeling flock per research/birds/columbidae.md (Peeters 1962, Grinnell &
    // Storer 1924, BirdWeb, Audubon, All About Birds). The other pigeons and doves keep the family's cues.
    displayFlight: {
      label: 'Display flight',
      cue: 'A male glides out from a high perch on fully spread wings and tail, head stretched forward, and sails a wide circle with a chirping call. Near the end the wingtips quiver in fast, shallow beats and he slows as he finishes the circle. It marks his nesting grove; several males often fly it at once.',
    },
    feedTogether: {
      // Acorns in the oak (Band-tailed Pigeons hang upside down for acorns too: All About Birds; Willard 1916 in
      // Peeters 1962) and berries in the shrub: the flock feeds in both at once (owner, 2026-12-18; see feedTogether).
      eats: ['acorns', 'berries'],
      label: 'Feed together in fruiting trees and shrubs',
      cue: 'The flock settles into fruiting trees and shrubs and spreads through them, climbing out along thin branches. Some tip forward and hang upside down by their feet, wings and tail half open, to pick acorns or berries, then drop to a lower branch.',
      leaves: false,
    },
    wheelTogether: {
      label: 'Wheel around together',
      cue: 'Startled, often by a hawk, the flock bursts up together with clapping wings, spread tails showing white, and circles wide over the trees several times. Then a few birds settle back, and the rest follow.',
    },
  };

  /**
   * From the top of a tall tree: out on a level glide, wings and tail spread and head forward, then a wide circle on
   * set wings, seen from the side as a sweep out one way and back, then out the other way and back. On the last half the
   * wingtips quiver and it slows, then it lands in a tree (Peeters 1962).
   */
  override *displayFlight(): Script {
    const p = this.pose;
    yield* this.toPerch(['treetop'], 'any');
    const [lo, hi] = this.box?.x ?? [8, 92];
    const out = this.within(this.pos.x + this.inward * 10);
    const width = clamp(Math.min(out - lo, hi - out) - 3, 6, 20);
    const spread = () => {
      p.tailFan = 1;
      p.neck = 0.05;
      p.neckExt = 1.4;
      p.head = 0;
    };
    this.say('chirping call', 7);
    yield* this.alongside(this.flyTo({ x: out, y: this.pos.y - 2 }, { land: false, glide: true, speed: 0.8 }), spread, { after: true });
    yield* this.alongside(this.swingRound(width, true), spread, { after: true });
    // Fast, shallow beats of the outer wing, about twice its flying wingbeat (Peeters: "rapid, shallow, almost
    // quivering"), slowing, from the last half of the circle all the way in to land.
    const rate = drawnFlapRate(this.flight.flapRate * 2) * Math.PI * 2;
    const quiver = () => {
      spread();
      if (this.airborne) p.flap = 0.12 + 0.2 * Math.sin(this.world.time * rate);
    };
    yield* this.alongside(this.swingRound(width, true, 0.36), quiver, { after: true });
    // On into a tree ahead: turning back to one behind would loop.
    const ahead = this.world.habitat.perches
      .filter((q) => (q.kind === 'treetop' || q.kind === 'branch') && (q.x - this.pos.x) * p.facing > 5 && this.inBox(q))
      .sort((a, b) => Math.abs(a.x - this.pos.x) - Math.abs(b.x - this.pos.x))[0];
    if (ahead) yield* this.alongside(this.flyTo(ahead, { glide: true, speed: 0.45 }), quiver, { after: true });
    else yield* this.toPerch(['treetop', 'branch']);
    yield* this.relax();
  }

  /**
   * The flock spreads over both foods: the room covers the shrub and the oak's low limbs nearest it, and every other
   * bird takes acorns, the rest berries. Each picks there, a share of them hanging upside down.
   */
  override *feedTogether(): Script {
    const f = this.flock;
    const shrub = this.world.site('berries');
    if (f && shrub && f.birds[0] === this) f.moveTo(shrub.x[0] - 1 + Flock.half(this.size));
    yield* this.wait(this.stagger * 1.5 + 0.05);
    if (f) this.feedOn(f.birds.indexOf(this) % 2 ? 'acorns' : 'berries');
    yield* this.feedInFlock();
    yield* this.relax();
  }

  protected override feedInFlock(): Script {
    const reach = { neck: 1.5, head: 0.3, pitch: this.restingPose().pitch - 0.2 };
    // Hanging, wings and tail half spread to steady it (Peeters 1962). The flock's first bird hangs for its first piece,
    // so every run shows some hanging (owner decision 10).
    return this.swallowFruit(reach, 3, { hang: 0.25, hangPose: { flap: -0.35, tailFan: 0.5 }, hangFirst: !this.flock || this.flock.birds[0] === this });
  }

  /**
   * Up all at once with a clap of wings and tails spread, wide circles up over the trees in a loose flock, each turn a
   * level swing seen from the side, then a few birds settle back down and the rest come after one more circle.
   */
  override *wheelTogether(): Script {
    const f = this.flock;
    if (!f) return yield* this.fly();
    const home = f.course.from;
    const lead = f.birds[0] === this;
    if (lead) {
      f.moveTo(f.center().x, 36);
      this.say(this.wingSound, 1.4);
    }
    const box = this.box!;
    const swing = 6;
    // Its own place in the loose flock.
    const off = { x: rand(-3, 3), y: rand(-3, 3) };
    const mid = (box.y[0] + box.y[1]) / 2;
    const ends = [box.x[0] + swing + 3, box.x[1] - swing - 3];
    let end = this.pos.x - ends[0] > ends[1] - this.pos.x ? 0 : 1;
    this.pose.tailFan = 1;
    // The first few birds back down after three circles, the rest after a fourth.
    const legs = f.birds.indexOf(this) < 3 ? 6 : 8;
    for (let i = 0; i < legs; i++) {
      yield* this.flyTo({ x: ends[end] + off.x, y: mid + off.y + rand(-1.5, 1.5) }, { land: false });
      this.pose.tailFan = 1;
      if (i < legs - 1) yield* this.swingRound(swing);
      end = 1 - end;
    }
    yield* this.flyTo(this.groundSpot(home, f.reach / 2));
    yield* this.relax();
  }

  /**
   * Leans far out along a twig for each berry, neck long, wings and tail half open and held to steady it, and the
   * first it hangs upside down for (Peeters 1962).
   */
  *canopyFeed(): Script {
    const lean = { neck: 1.5, head: 0.3, pitch: this.restingPose().pitch - 0.2, flap: -0.35, tailFan: 0.5 };
    yield* this.swallowFruit(lean, 3, { hangFirst: true, hangPose: lean });
    yield* this.relax();
  }
}

export class BandTailedPigeon extends Patagioenas {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Patagioenas fasciata',
    common: 'Band-tailed Pigeon',
    note: 'Our native pigeon: purple-gray with a white crescent on the nape, a yellow bill with a dark tip, yellow feet and a pale band across the end of the tail. Scarce in winter; common from spring into fall in tall trees around the Miller Peninsula and Discovery Bay. Often in flocks, feeding together in fruiting trees.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 17, flapRate: 5.5 };

  static override ecology: Partial<Ecology> = { flockSize: 15,
    call: 'whoo-whoo… whoo (low, owl-like, two or three notes)',
    presence: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.36,
    build: 0.75,
    body: '#8e8aa0',
    belly: '#a8a4b4',
    head: '#9a8aa0',
    neck: '#7d8f70',
    band: '#f2f2f0',
    wing: '#767689',
    tail: '#8a8a96',
    // "gray fading to a pale gray band at the tip" (All About Birds).
    tailBand: '#c9c9cc',
    beak: '#e8c030',
    legs: '#e8c030',
    eye: '#2a2a2a',
  };

  // The loudest takeoff of the group.
  protected override wingSound = 'CLAP-clap-clap! (loud wings)';
}

// --------------------------------------------------------------- Columba

export abstract class Columba extends Columbidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Columba',
    common: 'Old World pigeons',
    note: 'Pigeons of cliffs and open country. The domestic pigeon, bred from the wild rock dove, lives in cities and farms on every continent.',
  };

  static override behaviors: BehaviorTable<Columba> = {
    // research/birds/columbidae.md, Rock Pigeon.
    forage: {
      label: 'Walk and peck seeds',
      cue: 'Walks over open ground pecking up seeds, its head jerking back and forth with every step.',
      eats: 'fallenSeed',
    },
    clapOff: {
      label: 'Burst into flight',
      cue: 'Startled, it takes off with a loud clatter of clapping wings and flies away fast and straight on steady wingbeats.',
    },
    displayFlight: {
      label: 'Display flight',
      cue: 'A male flies out from his perch with a few loud claps of his wings, struck together over his back, then glides with the wings held up in a deep V and the tail a little spread.',
    },
    feedTogether: {
      eats: 'fallenSeed',
      label: 'Feed as a flock',
      cue: 'The flock walks and pecks together for fallen seed, heads bobbing. When something startles one bird, the clap of its wings as it takes off sends the rest up after it.',
      feeding: true,
      flock: true,
      leaves: true,
      weight: 2,
    },
    wheelTogether: {
      label: 'Wheel around together',
      cue: 'The flock circles overhead close together, every bird turning at once, now one way and now the other, and the white undersides of the wings flash.',
      flock: true,
    },
    strut: {
      label: 'Strut and bow',
      cue: 'A male puffs out his throat, spreads his tail, bows low and circles the female, cooing, and follows her around.',
    },
  };

  protected override claps = 5;

  override clapOff(): Script {
    return this.startleOff();
  }

  /** Off a perch on clapping wings, then a long glide on wings held up in a V. */
  override *displayFlight(): Script {
    yield* this.toPerch(['branch', 'post']);
    const dir = this.inward;
    const [lo, hi] = this.box?.x ?? [8, 92];
    const room = dir > 0 ? hi - this.pos.x : this.pos.x - lo;
    const out = Math.min(14, room / 3);
    const top = { x: this.pos.x + dir * out, y: Math.min(this.sky, Math.max(this.pos.y + 7, this.displayHeight)) };
    this.say(this.wingSound, 1.4);
    yield* this.clapUp(this.flyTo(top, { land: false }));
    // Down to a perch well ahead, or to the ground if there is none.
    const ahead = this.world.habitat.perches
      .filter((q) => (q.kind === 'branch' || q.kind === 'post') && (q.x - top.x) * dir > 18 && q.y < top.y - 2 && this.inBox(q))
      .sort((p, q) => Math.abs(p.x - top.x) - Math.abs(q.x - top.x))[0];
    const glide = { glide: true, speed: 0.75, hold: { flap: 0.7, wingTilt: 0.2, tailFan: 0.5 } };
    if (ahead) yield* this.flyTo(ahead, glide);
    else yield* this.flyTo({ x: this.world.clampLand(this.within(top.x + dir * Math.min(45, room - out), 14)), y: 0 }, glide);
    yield* this.relax();
  }

  /** The flockmates strutting, or being strutted to. */
  private get strutting(): Bird[] {
    return (this.flock?.birds ?? []).filter((b) => b !== this.me && b.current === 'strut');
  }

  /** One pair at a time in a flock: a second in the same row would walk through the first. */
  override autoOptions() {
    const options = super.autoOptions();
    return this.strutting.length ? options.filter((o) => o.key !== 'strut') : options;
  }

  /**
   * To a female, a flockmate or one that flies in: throat and neck swollen and tail spread, he bows low with a coo and
   * walks round behind her, bows again on her other side and comes back in front of her. She walks off a little way, and he
   * hurries after her and starts again.
   */
  *strut(): Script {
    // One already at it when he starts (picked by hand, see autoOptions) finishes first: there is one row to strut in.
    const rivals = this.strutting;
    while (rivals.some((b) => b.current === 'strut')) yield* this.lookAround(0.5);
    yield* this.toGround(8, true);
    const S = this.size;
    const him = this;
    // In the open, clear of the shrub: toward the side with more room, starting farther back if it is short.
    const { land, brush } = this.world.habitat;
    const box = this.box?.x ?? land;
    let [lo, hi] = [Math.max(land[0], box[0]) + 3, Math.min(land[1], box[1]) - 3];
    if (brush && brush.x[1] > lo && brush.x[0] < hi) {
      const here = this.pos.x < (brush.x[0] + brush.x[1]) / 2 && brush.x[0] - lo > 3 * S;
      if (here || hi - brush.x[1] > 3 * S) [lo, hi] = this.clearOfBrush([lo, hi], 0.5, here ? -Infinity : Infinity);
    }
    const side = hi - this.pos.x > this.pos.x - lo ? 1 : -1;
    // How far from her he keeps, beside her and behind or in front of her.
    const beside = 1.3 * S, past = 0.4 * S;
    const step = Math.min(2.2 * S, hi - lo - 2 * beside);
    const back = 2 * beside + step;
    const from = side > 0 ? clamp(this.pos.x, lo, hi - back) : clamp(this.pos.x, lo + back, hi);
    // Nearer to us than the line the rest stand on, so there is room to pass behind her; in a flock a step more, so no bird stands on another.
    const row = past + (this.flock ? 0.35 * S : 0);
    this.depthTo = row;
    // Exactly there: a step short for a flockmate in the way would put her walk past the end of the flock's room.
    if (Math.abs(from - this.pos.x) > 15) yield* this.flyOver({ x: from, y: 0 }, { ease: true });
    else if (Math.abs(from - this.pos.x) > 0.3) yield* this.moveOnGround(from, 1, true);
    yield* this.stepToDepth();
    // In a flock he waits for one with nothing to do. With all of them busy, he has nobody to show off to, and lets it be.
    for (let t = 0; this.flock && !this.standingBy.length; t += 0.1) {
      if (t > 10) {
        this.depthTo = 0;
        return yield* this.relax();
      }
      yield* this.wait(0.1);
    }
    let goal = this.pos.x + side * beside;
    let over = false;
    const until = this.world.time + 30;
    const [hen] = this.joinedBy(1, function* (b): Script {
      b.depthTo = row;
      if (!b.onGround) yield* b.flyTo({ x: goal, y: 0 }, { ease: true });
      while (!over && him.current === b.current && b.world.time < until) {
        if (Math.abs(b.pos.x - goal) > 0.3) yield* b.moveOnGround(goal, 1.4, true);
        yield* b.stepToDepth();
        // Always, or a goal she cannot reach would keep her at it without a frame passing.
        yield* b.wait(0.1);
      }
      b.depthTo = 0;
      yield* b.relax();
    }, { edge: () => side, variants: ['adult'] });
    const near = () => !hen || (hen.onGround && Math.abs(hen.pos.x - goal) < 0.5);
    for (let t = 0; t < 5 && !near(); t += 0.1) yield* this.wait(0.1);
    const show = { throat: 1, neck: 1.25, neckExt: 1.15, head: -0.45, tailFan: 1, tailAngle: 0.45, pitch: 0.35 };
    for (let i = 0; i < 4; i++) {
      if (hen) this.pose.facing = hen.pos.x > this.pos.x ? 1 : -1;
      yield* this.poseTo(show, 0.3);
      this.say("coo-roo-c'too-coo", 1.8);
      yield* this.poseTo({ pitch: -0.5, crouch: 0.4, neck: -0.25, head: -0.5, tailAngle: 0.1 }, 0.3);
      yield* this.wait(0.45);
      yield* this.poseTo({ ...show, crouch: 0 }, 0.3);
      // Behind her to her other side, and in front of her back again.
      const pace = this.ecology.groundSpeed * 2.2;
      yield* this.tween((2.2 * beside) / pace, (t) => {
        const a = Math.PI * (i + t);
        this.pos.x = goal - side * beside * Math.cos(a);
        this.depth = this.depthTo = row - past * Math.sin(a);
        this.pose.facing = i % 2 ? (side < 0 ? 1 : -1) : side;
        this.strideAt(t * 2.2 * beside);
      });
      this.pose.stride = this.pose.headThrust = 0;
      if (i !== 1) continue;
      // She is off, and he after her.
      goal += side * step;
      yield* this.wait(0.35);
      yield* this.moveOnGround(goal - side * beside, 1.6, true);
      for (let t = 0; t < 2 && !near(); t += 0.1) yield* this.wait(0.1);
    }
    over = true;
    this.depthTo = 0;
    yield* this.relax(0.4);
    if (!this.flock) yield* this.partyLeaves();
    yield* this.relax();
  }
}

export class RockPigeon extends Columba {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Columba livia',
    common: 'Rock Pigeon',
    note: 'Slate-gray with a green and purple neck, two black bars on the wing and a white rump; feral birds come in many other colors. Resident around farms and buildings near Gardiner and Sequim, less so in the woods of the Miller Peninsula. Lives in flocks, usually of 50 to 500 birds, depending on the food.',
  };

  // 18 m/s: homing pigeons on GPS (PLoS Comput. Biol. 2022, doi:10.1371/journal.pcbi.1009772).
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 18, flapRate: 6 };

  static override ecology: Partial<Ecology> = {
    // The head goes about 5 cm forward at each step, a sixth of the bird's length (Michael Land, in Live Science).
    headBob: 1.3,
    // Flocks of 50 to 500, depending on the food (Gibbs et al. 2010, in Wikipedia).
    flockSize: 50,
    scenes: { beach: 2 },
    call: "coo-roo-c'too-coo",
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.33,
    // Narrow when shut, so that a tail 'slightly spread' in the glide (oiseaux-birds) shows.
    tailShape: 'square',
    body: '#8e949c',
    belly: '#9ca2aa',
    head: '#6f7480',
    neck: '#5d8a7a',
    wing: '#8e949c',
    // "In flight, shows contrasty white underwings" (Audubon).
    underwing: '#f0f1f2',
    wingBar: '#2c2c30',
    tail: '#6a6e76',
    beak: '#3a3a3a',
    legs: '#c04a5a',
    eye: '#d86a1c',
  };

  protected override stroll: [number, number] = [10, 5];
  protected override wingSound = 'clap-clap-clap\u00a0(wings)';
  protected override displayHeight = 26;
}

// ----------------------------------------------------------- Streptopelia

export abstract class Streptopelia extends Columbidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Streptopelia',
    common: 'Collared doves',
    note: 'Pale doves with a black half-collar at the nape. Several species have spread out of Asia and Africa and live around houses and farms.',
  };

  static override behaviors: BehaviorTable<Streptopelia> = {
    perchCoo: {
      label: 'Coo from a high perch',
      cue: 'The male sits on a high perch and coos three notes, the middle one the longest and loudest, up to a dozen times in a row. After a pause he starts again, or flies up in his display flight.',
    },
  };

  *perchCoo(): Script {
    yield* this.toPerch(['treetop', 'post', 'branch'], 'far');
    // Sitting as it sat: the bow belongs to another display, made to a female (research/birds/columbidae.md).
    for (let i = 0, n = Math.round(rand(6, 9)); i < n; i++) {
      this.say('koo-KOO-kook', 1.2);
      for (const [open, secs] of [[0.15, 0.2], [0.25, 0.45], [0.15, 0.2]] as const) {
        yield* this.poseTo({ beakOpen: open }, 0.06);
        yield* this.wait(secs);
        yield* this.poseTo({ beakOpen: 0 }, 0.06);
      }
      yield* this.wait(rand(0.35, 0.55));
    }
    yield* this.lookAround(1.5);
    yield* this.relax();
  }
}

export class EurasianCollaredDove extends Streptopelia {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Streptopelia decaocto',
    common: 'Eurasian Collared-Dove',
    note: 'Pale buff-gray with a thin black collar and a broad square tail tipped in white. Introduced; common year-round around farms, fields and rooftops from Sequim to Gardiner, and on the edge of the Miller Peninsula.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 6.5 };

  static override ecology: Partial<Ecology> = {
    // Flocks of 10 to several hundred gather at prime spots (All About Birds); 30 is the most a flock draws (FLOCK_CAP).
    flockSize: 30, scenes: { beach: 1 },
    call: 'koo-KOO-kook (three notes, middle one stressed); harsh hwaah in flight',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.32,
    build: 0.7,
    tailLength: 0.5,
    tailShape: 'square',
    body: '#c9bba8',
    belly: '#dad0c2',
    head: '#cfc3b2',
    band: '#1d1d1f',
    wing: '#a89a88',
    tail: '#8b7f72',
    beak: '#333333',
    legs: '#b6475a',
    eye: '#7a1c1c',
  };

  // The highest climb of the group, then a long glide down.
  protected override wingSound = 'koo-KOO-kook (call at the top)';
  protected override displayHeight = 40;
}

// ---------------------------------------------------------------- Zenaida

export abstract class Zenaida extends Columbidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Zenaida',
    common: 'Zenaida doves',
    note: 'Slender New World doves with a long pointed tail. They feed on the ground and sunbathe there too, often a few side by side.',
  };

  static override behaviors: BehaviorTable<Zenaida> = {
    sunLean: {
      label: 'Sunbathe',
      cue: 'Lies belly down on open ground, fluffs its feathers and lets both wings droop outward to bare its back and rump to the sun, eyes nearly closed as if dozing.',
    },
    // research/birds/columbidae.md (Audubon, Mass Audubon, Pennsylvania Game Commission, National Park Service, Coleman
    // 2008). The family's cues are about pigeons.
    forage: {
      label: 'Walk and peck seeds',
      cue: 'Walks along the ground with its head bobbing, picking up seeds in quick bouts of pecking and never scratching for them. Once its crop is full it flies up to a perch to rest and digest.',
      eats: 'fallenSeed',
    },
    clapOff: {
      label: 'Burst into flight',
      cue: 'Startled, it springs off the ground with a sharp whistle from its wings and flies off fast and straight.',
    },
    displayFlight: {
      label: 'Display flight',
      cue: 'A courting male flies up from his perch with noisy wingbeats, then sails down in long, wide circles over his mate on stiff, fully spread wings, bowed a little below the body.',
      male: true,
    },
    feedTogether: {
      eats: 'fallenSeed',
      label: 'Feed as a flock',
      cue: 'The flock walks and pecks together for fallen seed, heads bobbing. Startled, the birds go up in a rush of whistling wings and fly off fast.',
      feeding: true,
      flock: true,
      leaves: true,
      weight: 2,
    },
    // No source for a dove flock wheeling: its flight is direct.
    wheelTogether: null,
  };

  /** Belly on the ground, both wings lying out on it to either side, the back bared (BirdNote). */
  *sunLean(): Script {
    yield* this.toGround(8, true);
    yield* this.poseTo({ crouch: 1, pitch: 0.05, neck: 0.6 }, 0.5);
    yield* this.poseTo({ puff: 1 }, 0.4);
    yield* this.poseTo({ drape: 1, bank: -1, tailFan: 0.4 }, 0.8);
    yield* this.poseTo({ eyeShut: 0.8, neck: 0.4 }, 0.4);
    yield* this.wait(rand(6, 8));
    yield* this.poseTo({ eyeShut: 0, drape: 0, bank: 0, tailFan: 0 }, 0.4);
    yield* this.relax(0.4);
  }

  /** Fills its crop, then goes up to rest and digest (Audubon). */
  override *forage(): Script {
    yield* super.forage();
    yield* this.toPerch();
    yield* this.poseTo({ puff: 0.4, neck: 0.7 }, 0.4);
    yield* this.wait(rand(2, 3));
    yield* this.relax();
  }

  override clapOff(): Script {
    return this.startleOff();
  }

  /** Wings held straight out to either side and bowed: seen a little from the side, the near one long below the body. */
  static readonly SAIL = { flap: -0.2, wingTilt: 0.35, sweep: -0.4 };

  /** Up over his mate, a flockmate or a bird drawn on the ground, and down round two circles, each seen from the side as a sweep out one way and back, then the other. */
  override *displayFlight(): Script {
    const f = this.flock;
    // Not from a treetop: there is no sky left above it to climb into.
    yield* this.toPerch(['branch', 'post']);
    const near = f?.birds.filter((b) => b !== this && b.variant === 'female').sort((a, b) => Math.abs(a.pos.x - this.pos.x) - Math.abs(b.pos.x - this.pos.x))[0];
    const [lo, hi] = this.box?.x ?? [8, 92];
    let mate = near;
    if (!mate) {
      // In the open, not in under the shrub.
      const spot = { x: this.world.clampLand(this.besideBrush(this.pos.x + this.inward * 18, 3 / this.size)), y: 0 };
      let here = false;
      [mate] = this.joinedBy(1, function* (b): Script {
        yield* b.flyTo(spot);
        here = true;
        for (;;) yield* b.lookAround(1);
      }, { variants: ['female'], edge: () => (spot.x < STAGE.width / 2 ? -1 : 1) });
      while (!here) yield* this.lookAround(0.3);
    }
    const x = clamp(mate.pos.x, Math.min(lo + 10, this.mid), Math.max(hi - 10, this.mid));
    const width = clamp(Math.min(x - lo, hi - x), 6, 16);
    this.say(this.wingSound, 1.5);
    yield* this.flyTo({ x, y: Math.min(this.sky, Math.max(this.displayHeight, this.pos.y + 14)) }, { land: false, speed: 1.1 });
    const drop = Math.max(0, this.pos.y - 10) / 4;
    const bowed = () => {
      // The near wing reaching out toward us, the far one just showing past the back, both tips low.
      if (this.airborne) Object.assign(this.pose, Zenaida.SAIL);
    };
    for (let i = 0; i < 4; i++) yield* this.alongside(this.swingRound(width, true, 0.75, drop), bowed, { after: true });
    yield* this.toPerch();
    yield* this.partyLeaves();
    yield* this.relax();
  }

}

export class MourningDove extends Zenaida {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Zenaida macroura',
    common: 'Mourning Dove',
    note: 'Slim and warm buff with black spots on the wing, a small head and a long pointed tail edged in white. The male usually has a blue-gray crown and a pinkish breast; the female is a plainer brown. Scarce in winter; most numerous from April to September on the dry ground and open lots around Sequim and the Miller Peninsula. Outside the nesting season they often feed in small flocks on the ground.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 16, power: 0.8, agility: 0.5, flapRate: 7.5 };

  static override ecology: Partial<Ecology> = {
    // Flocks of a few to 20 or more birds (Pennsylvania Game Commission).
    flockSize: 20,
    call: 'cooOO-coo, coo, coo (mournful, slow)',
    presence: [1, 1, 1, 2, 2, 2, 2, 2, 2, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.3,
    build: 0.5,
    headSize: 0.6,
    tailLength: 0.6,
    tailShape: 'pointed',
    body: '#b39a82',
    belly: '#d8c0a6',
    head: '#bba58e',
    cap: '#8d96a2',
    breast: '#dba99c',
    // Black spots on the wing, pointed wings, white along the edge of the tail (Audubon).
    wingSpots: '#2a2a2a',
    wingShape: 'pointed',
    tailEdge: '#f0eeea',
    eyeRing: '#6fa8d8',
    wing: '#9a8a78',
    tail: '#7f7366',
    beak: '#2a2a2a',
    legs: '#c4506a',
  };
  static override variants: Variants = {
    // Female: duller, plain brown, without the blue-gray crown or the pink breast [MD-AU, MD-NCW] (research/birds/columbidae.md).
    female: { cap: undefined, breast: undefined, head: '#b5a08a', belly: '#cdb9a3' },
  };

  // The wing feathers whistle at takeoff (Audubon, Coleman 2008).
  protected override wingSound = 'whistling\u00a0wings';
  protected override displayHeight = 30;
}

// ================================================================ Apodidae

export abstract class Apodidae extends Apodiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Apodidae',
    common: 'Swifts',
    note: 'Cigar-bodied aerial specialists that eat, drink, mate and gather nest material in flight. Their feet cannot perch on a branch; they cling to vertical walls, hollow trees and chimneys.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 16,
    power: 0.6,
    agility: 0.8,
    braking: 0.3,
    glide: 0.65,
    flapRate: 10,
    // Stiff wings that stay out and beat from the hand [AU, NPS]: a short, shallow beat (no source gives an angle).
    flapDepth: 0.4,
    flapDuty: 0.7,
    cyclePeriod: 0.5,
    ceiling: 48,
  };

  static override ecology: Partial<Ecology> = { flockSize: 15, perches: [] };

  static override look: Partial<Look> = {
    build: 0.4,
    neckLength: 0.03,
    tailLength: 0.2,
    wingSpan: 2.5,
    headSize: 0.8,
    beakShape: 'cone',
    beakLength: 0.25,
  };

  static override behaviors: BehaviorTable<Apodidae> = {
    forage: {
      eats: 'swarm',
      label: 'Hawk insects',
      cue: 'Continuous flight at all heights over the clearing, in erratic swoops with sudden turns, taking insects on the wing. The stiff wings stay out, never folding in to the body as a swallow’s do, and beat together, so fast they seem to twinkle.',
    },
    roostDrop: {
      label: 'Roost circle',
      cue: 'At dusk the flock swirls above a hollow tree or chimney, swooping in as if to enter. Then the first few drop in and the rest pour after them, each bird falling feet first with its wings held high, and vanish into it: inside, out of sight, they hang from the wall by their claws, never on a branch.',
      flock: true,
    },
    flyTogether: {
      label: 'Fly as a flock',
      cue: 'Often seen in flocks, coursing back and forth over a good feeding area in fast, fluttery, stiff-winged flight. There is no takeoff or landing to watch for: swifts can’t perch on a twig, and at rest they cling to an upright surface, such as the inside of a hollow tree.',
    },
    fly: {
      label: 'Fly to a new spot',
      cue: 'It never lands on a wire or branch: any swift you see at rest on one is a swallow. A swift flies the whole time it is in view.',
    },
    preen: {
      label: 'Glide',
      cue: 'Wings set, coasting a moment between bursts of rapid wingbeats: its glides are short.',
    },
    call: {
      label: 'Call',
      cue: 'Thin chipping and twittering given in flight, often by pairs or groups. Listen for it overhead before you find the bird.',
    },
  };

  protected override spawn() {
    this.pos = { x: rand(30, 70), y: rand(20, 32) };
    this.airborne = true;
    this.pose.wings = 'open';
  }

  /** A flock's swifts appear on the wing around the first one, already flying: none is ever on the ground. */
  override joinNear(lead: Bird) {
    this.joinOnWing({ x: this.within(lead.pos.x + rand(-15, 15)), y: clamp(lead.pos.y + rand(-7, 7), 6, this.sky) });
  }

  /** A swift never lands, so nothing below ever has to bring it down. */
  protected override *settle(): Script {}

  protected override *idle(): Script {
    for (;;) yield* this.hawkInsects();
  }

  /** A new place in the air, on the far side of the stage, or of the box in a flock. */
  protected airSpot(): Vec {
    const b = this.box;
    const right = this.pos.x > this.mid;
    if (b) return { x: right ? rand(b.x[0], b.x[0] + (b.x[1] - b.x[0]) / 3) : rand(b.x[1] - (b.x[1] - b.x[0]) / 3, b.x[1]), y: rand(Math.max(b.y[0] + 3, 6), Math.max(b.y[1] - 3, 8)) };
    return { x: right ? rand(10, 35) : rand(65, 90), y: rand(14, 44) };
  }

  override forage(): Script {
    return this.hawkInsects();
  }

  override *fly(): Script {
    yield* this.flyTo(this.airSpot(), { land: false });
  }

  override *call(): Script {
    this.say(this.ecology.call, 2.4);
    yield* this.flyTo(this.airSpot(), { land: false });
  }

  /** A short coast on set wings between bursts of flapping [SIB: Vaux's glides less, and for shorter periods]. */
  override *preen(): Script {
    const a = this.airSpot();
    // A glide of about 25 units, some 0.6 s at a swift’s speed, after a quarter of the way flapping.
    const x0 = this.pos.x;
    const dir = Math.sign(a.x - x0) || 1;
    const x1 = x0 + (a.x - x0) * 0.25;
    yield* this.flyTo({ x: x1, y: a.y }, { land: false });
    yield* this.flyTo({ x: x1 + dir * Math.min(25, Math.abs(a.x - x0) * 0.7), y: a.y }, { land: false, glide: true });
    yield* this.flyTo(a, { land: false });
    yield* this.flyTo(this.airSpot(), { land: false });
  }

  /** Already in the air, the flock closes up as it crosses the scene, then swings round together where it has got to. */
  override *flyTogether(): Script {
    const f = this.flock;
    if (!f) return yield* this.fly();
    f.depart();
    const r = Math.sqrt(f.birds.length) * this.size * 0.6;
    const y = f.area ? (f.area.y[0] + f.area.y[1]) / 2 : 28;
    // Across the room and back, rising one way and dropping the other.
    const path = [{ x: 12, y: 4 }, { x: -12, y: 7 }, { x: 13, y: -2 }, { x: -11, y: -6 }, { x: 12, y: 2 }];
    yield* this.flyAsOne(path.length, (j) => ({ x: this.mid + f.heading * path[j].x, y: y + path[j].y }), { x: r * 1.3, y: r * 0.6 }, 1.5);
  }

  *hawkInsects(): Script {
    // Through the swarm, then off at another height, high or low, and back ("at all heights": high over the trees or low [AU, BW, NPS]).
    for (let i = 0; i < 4; i++) {
      yield* this.sweepTo(this.preySpot(this.airSpot()), { speed: rand(0.9, 1.2) });
      yield* this.flyTo(this.airSpot(), { land: false, speed: rand(0.9, 1.2) });
    }
  }

  /**
   * At dusk the flock circles over the hollow snag (x 32, its broken top at y 34) and swoops at it as if to go in; then
   * the first few drop in and the rest pour after them, each falling feet first with its wings held high, and hang
   * inside out of sight [BOW, BN1, BN2, AAB]. They come out again over the top before the next behavior.
   */
  /** Seconds the flock stays in the roost once every bird is in (set by the first bird, see roostDrop). */
  protected roostHold = 4;

  *roostDrop(): Script {
    const rim = { x: 32, y: 34 };
    // A flock moves its room to the band of sky over the roost's top, where the swirl and the drop happen.
    this.flock?.moveTo(rim.x + 4, rim.y + 8);
    const birds = this.flock?.birds ?? [this];
    const i = Math.max(0, birds.indexOf(this));
    // A swirl over the top: each bird on its own height and turn, flapping, the circles tightening and dropping
    // toward the opening like a funnel [AAB-ID, BN1].
    const phase = rand(0, 2 * Math.PI);
    const high = rand(6, 16);
    const swirl = function* (this: Apodidae, laps: number, from: number, to: number): Script {
      const steps = Math.max(1, Math.round(laps * 4));
      for (let k = 1; k <= steps; k++) {
        const u = k / steps;
        const r = 10 - 6 * (from + (to - from) * u);
        const h = high * (1 - 0.7 * (from + (to - from) * u)) + 2;
        const at = phase + (k * Math.PI) / 2;
        // Under its ceiling: a point above that is taken as too high to reach, and the bird comes down (see flyTo).
        yield* this.flyTo({ x: rim.x + 3 + r * Math.cos(at), y: Math.min(rim.y + h + 0.3 * r * Math.sin(at), this.flight.ceiling - 1) }, { land: false });
      }
    };
    yield* swirl.call(this, 1.5, 0, 0.4);
    // Swooping in at the top as if to enter, and up again [BOW].
    yield* this.flyTo({ x: rim.x + rand(-1.5, 1.5), y: rim.y + rand(2.5, 4) }, { land: false, speed: 1.5 });
    yield* this.flyTo({ x: rim.x + rand(5, 10), y: rim.y + high * 0.6 + 2 }, { land: false });
    // The first few go in, then the rest pour in after them, one close behind another.
    const first = 3;
    if (i >= first) yield* swirl.call(this, 0.5 + (i - first) * 0.05, 0.4, 0.9);
    yield* this.flyTo({ x: rim.x, y: rim.y + 2.5 }, { land: false, speed: 1.4 });
    yield* this.dropInto(rim);
    // Hanging inside until the whole flock is in, then 3-5 s more, the same for all, before they come out (owner,
    // 2026-12-13: the loop compresses the night, but long enough to show they stay in there a while).
    while (birds.some((b) => !b.rim || b.pos.y > b.rim.y - 1)) yield* this.wait(0.1);
    const lead = birds[0] as this;
    if (lead === this) this.roostHold = rand(3, 5);
    yield* this.wait(lead.roostHold + i * 0.1);
    yield* this.outOf(rim);
  }
}

export abstract class Chaetura extends Apodidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Chaetura',
    common: 'Spine-tailed swifts',
    note: 'Small, short-tailed swifts whose tail feathers end in stiff spines used as a prop against the inside of a hollow tree or chimney.',
  };
}

export class VauxsSwift extends Chaetura {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Chaetura vauxi',
    common: "Vaux's Swift",
    note: 'A small sooty-brown "cigar with wings", paler on the throat and rump, with a very short tail. Arrives in late April and leaves by early October; look up over Gardiner, Discovery Bay and the Miller Peninsula clearings, especially before rain and at dusk.',
  };

  static override ecology: Partial<Ecology> = {
    // Communal roosts of up to tens of thousands (All About Birds); 30 is the most a flock draws (FLOCK_CAP).
    flockSize: 30,
    call: 'chip-chip-chip (dry, insect-like twittering)',
    presence: [0, 0, 0, 1, 2, 3, 3, 3, 2, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.11,
    body: '#5d5648',
    belly: '#a79f8e',
    head: '#4a4439',
    throat: '#c8c1b2',
    wing: '#3b362e',
    tail: '#3b362e',
    beak: '#222222',
    legs: '#444444',
  };
}

// ======================================================== Caprimulgiformes

export abstract class Caprimulgiformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Caprimulgiformes',
    common: 'Nightjars and allies',
    note: 'Night and dusk insect-eaters with a tiny bill that opens into a very wide mouth, large dark eyes and mottled bark-colored plumage that makes them nearly invisible when they sit still.',
  };

  static override ecology: Partial<Ecology> = { gait: 'none', perches: ['branch', 'post'], posture: 0.05 };
}

export abstract class Caprimulgidae extends Caprimulgiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Caprimulgidae',
    common: 'Nightjars and nighthawks',
    note: 'The name means "goat sucker", from the old and false story that they milk goats. They catch moths and beetles in an open mouth with soft, silent wingbeats.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 11,
    power: 0.55,
    agility: 0.9,
    braking: 0.3,
    glide: 0.7,
    flapRate: 5,
    // Uneven, fast-slow bursts of beats between short glides [AU, AU-NJ, MDC in research/birds/caprimulgidae.md].
    flapDuty: 0.65,
    cyclePeriod: 1,
    flapJitter: 0.7,
    // Set wings are drawn a little raised, so the long bent wing shows from the side in a glide.
    setWing: 0.4,
  };

  static override look: Partial<Look> = {
    build: 0.4,
    neckLength: 0.03,
    legLength: 0.04,
    tailLength: 0.5,
    wingSpan: 2.3,
    headSize: 1,
    beakShape: 'cone',
    beakLength: 0.3,
    tailShape: 'forked',
    wingShape: 'angled',
    gape: 0.9,
    mouth: '#4a2a2a',
  };

  static override behaviors: BehaviorTable<Caprimulgidae> = {
    forage: {
      eats: 'skySwarm',
      label: 'Hawk insects',
      cue: 'Erratic and high, in jerky, bounding zigzags on long, pointed, angled wings. Quick wingbeats come in uneven fast-slow bursts between short glides, and the bird darts after each insect to scoop it up in its wide mouth.',
      roams: true,
    },
    roostStill: {
      label: 'Roost on a branch',
      cue: 'Squats lengthwise along a limb, not across it as most birds do, head sunk into the shoulders and wingtips over the tail, eyes squeezed nearly shut. It looks like part of the branch.',
    },
  };

  override forage(): Script {
    return this.hawkInsects();
  }

  *hawkInsects(): Script {
    yield* this.zigzagHunt(9);
    this.roaming = false;
    yield* this.gaping(this.toPerch(), null);
    yield* this.relax();
  }

  *roostStill(): Script {
    yield* this.lieAlongLimb();
    yield* this.poseTo({ neck: 0, neckExt: 0, headThrust: -0.35, eyeShut: 0.85 }, 0.6);
    yield* this.wait(rand(4, 6));
    yield* this.relax();
  }
}

export abstract class Chordeiles extends Caprimulgidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Chordeiles',
    common: 'Nighthawks',
    note: 'Nightjars that hunt in the air at dusk instead of from the ground. The males dive in display, and the wing feathers make the noise.',
  };

  static override behaviors: BehaviorTable<Chordeiles> = {
    boomDive: {
      label: 'Booming dive',
      cue: 'The male circles high on stiff, choppy wingbeats, then dives steeply toward the ground. Near the bottom he flexes the wings sharply downward and swoops back up, and air rushing through the wingtip feathers makes a deep whoosh.',
    },
    gatherAtDusk: {
      eats: 'skySwarm',
      label: 'Gather at dusk to migrate',
      cue: 'In late August, nighthawks heading south gather at dusk in a loose flock high over the trees. Each works slowly into the wind, veers after insects and wheels back fast downwind, and the flock stays over one patch of ground to feed before it moves on.',
      flock: true,
    },
  };

  /** Taylor 2009 (research/birds/caprimulgidae.md): every bird on its own course, all in the same wind. */
  *gatherAtDusk(): Script {
    // The flock's room goes up to the swarm, as the swallows' does.
    const site = this.world.site('skySwarm');
    if (site && this.flock?.birds[0] === this.me) this.flock.moveTo((site.x[0] + site.x[1]) / 2, site.y);
    yield* this.wait(this.stagger * 1.5);
    yield* this.zigzagHunt(12, 1);
    yield* this.gaping(this.toPerch(), null);
    yield* this.relax();
  }

  *boomDive(): Script {
    // Over the open lawn left of the yard's shrub, with room to swoop up to the right.
    const center = { x: rand(26, 30), y: this.sky - 4 };
    this.stroke = { flapRate: 8, flapDepth: 0.45 };
    // Two and a quarter times round, to the top of the circle, and straight over it into the dive at speed.
    yield* this.soarCircles((4.5 * Math.PI * 7) / (this.cruise * 0.8), center, 7, { rise: 0, flapping: true, tall: 3 });
    this.stroke = {};
    // Down with the wings set, not beating; then they flex down as brakes and he swings up [AU, AU-MAG, NA].
    const x = this.pos.x;
    yield* this.flyTo({ x: x + 5, y: 7 }, { land: false, speed: 2.2, hold: { pitch: -1.35, flap: 0.5, sweep: 0.35 } });
    this.say('BWOOOM', 1.4);
    yield* this.flyTo({ x: x + 14, y: 12 }, { land: false, speed: 1.5, hold: { flap: -1.1 } });
    yield* this.flyTo({ x: x + 24, y: 34 }, { land: false, speed: 1.2 });
    yield* this.toPerch();
    yield* this.relax();
  }
}

export class CommonNighthawk extends Chordeiles {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Chordeiles minor',
    common: 'Common Nighthawk',
    note: 'Long pointed wings with a white bar across each, a white throat and a notched tail. Scarce from June to August, over the Miller Peninsula clearings and Discovery Bay at dusk; not a hawk. Alone or in pairs while nesting; in late August they migrate in loose flocks, often of 20 or more, elsewhere sometimes hundreds.',
  };

  static override ecology: Partial<Ecology> = {
    // Migrating flocks: 20 or more in 47 counts over 15 years (Taylor 2009); often hundreds range-wide (BirdWeb).
    flockSize: 20,
    call: 'peent! (nasal, buzzy)',
    presence: [0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.24,
    body: '#4b4238',
    belly: '#a3957f',
    head: '#4b4238',
    throat: '#f5f3ee',
    spots: '#3a322a',
    wing: '#3b342c',
    wingBar: '#f5f3ee',
    tail: '#3b342c',
    beak: '#2a2a2a',
    legs: '#6a5a4a',
    eye: '#111111',
  };
}
