/**
 * The vocabulary every class in the hierarchy speaks.
 *
 * Each taxon class may declare four static tables: `flight`, `ecology`,
 * `look`, and `behaviors`. A class only lists what it changes; everything
 * else is inherited from the classes above it (see reflect.ts).
 */
import type { NumericPose } from './bird/measures';
import type { FoodKind } from './food';

/** A behavior is a generator: it yields once per frame and receives dt (seconds). */
export type Script<R = void> = Generator<void, R, number>;

export interface Vec {
  x: number;
  y: number;
}

export type HabitatId = 'yard' | 'beach';
/** `snag`: a bare, broken-off limb of a dead tree, where vultures roost and sun. */
/** `cover`: behind a conifer's crown, for a bird hiding there (Bird.intoCover). */
/** `thicket`: the bushes at the top of the beach, for a flock dashing into cover (Flock.seat); no single bird picks it. */
export type PerchKind = 'treetop' | 'branch' | 'bough' | 'cover' | 'snag' | 'twig' | 'shrub' | 'post' | 'rock' | 'log' | 'flower' | 'roost' | 'thicket';
/** Something a bird holds in its bill or feet. */
export type Item =
  | 'worm'
  | 'clam'
  | 'mussel'
  /** A mussel's meat, snipped out of its shell (the shell stays where it was). */
  | 'meat'
  | 'crab'
  | 'snail'
  | 'fish'
  /** One too heavy for the bird to lift (see Bird.haulAshore). */
  | 'bigFish'
  /** Several small ones in a row, crosswise in the bill (a Rhinoceros Auklet's load for its chick). */
  | 'fishes'
  | 'insect'
  | 'caterpillar'
  | 'grasshopper'
  | 'seed'
  | 'acorn'
  | 'berry'
  | 'cone'
  | 'grass'
  /** A long, dry plant fiber for a nest. */
  | 'fiber'
  | 'weed'
  | 'vole'
  /** A small bird, drawn only as a vague dark shape. */
  | 'prey';

/**
 * A fish carried in the feet against one in the bill (0.3 of the bird long): about a third of the bird long (8 inches
 * for an Osprey, which takes 5-16 [BW]), and one too heavy to lift, over half the bird's length.
 */
export const HELD_FISH = { fish: 1.35, bigFish: 2.2 };

/**
 * The parameters Bird.flyTo() and Bird.hoverFor() read. Two birds with the
 * same code path fly differently only because these numbers differ.
 */
export interface FlightProfile {
  /** Typical level-flight speed, m/s. */
  cruiseSpeed: number;
  /** 0..1 thrust-to-weight: acceleration and how explosively it takes off. */
  power: number;
  /** 0..1 how tightly it can turn. Low values fly wide arcs. */
  agility: number;
  /** 0..1 how abruptly it can stop in midair. 1 stops on a dime. */
  braking: number;
  /** 0 cannot hover; ~0.5 brief, effortful, nose-up; 1 sustained, any direction. */
  hover: number;
  /** 0..1 how little height it loses with wings set. */
  glide: number;
  /** Wingbeats per second. */
  flapRate: number;
  /** How far the wings swing in a beat, as a share of a full beat (unset: 1). A swift's stiff wings flap from the hand, in a short, shallow beat. */
  flapDepth?: number;
  /** 0 steady .. 0.8: how unevenly it beats, bursts of beats running fast and slow by turns, and the glides between them longer and shorter. */
  flapJitter?: number;
  /**
   * Counted bursts instead of a steady cycle: the fewest and most beats in one, each burst beating at its own speed and
   * followed by a glide of its own length, about `cyclePeriod * (1 - flapDuty)` seconds. For a bird flying on its own,
   * not in unison.
   */
  flapBurst?: [number, number];
  /** Fraction of each flap/rest cycle spent flapping. 1 is continuous flapping. */
  flapDuty: number;
  /** Seconds per flap/rest cycle. */
  cyclePeriod: number;
  /** What the wings do between flap bursts: closed (bounding) or held out (gliding). */
  restPose: 'folded' | 'spread';
  /** How deep a closed-wing bird's bounds go: a factor on how fast it drops between bursts, and climbs back in them (unset: 1). */
  boundDepth?: number;
  /** Seconds of flight before it must land. */
  endurance: number;
  /** Highest it will fly, in stage units. */
  ceiling: number;
  /**
   * How high set wings are held when gliding and soaring, as a `flap` value: unset is a level wing (0.12), and
   * soarCircles shows the banking cycle; about 0.55 is a raised V (a vulture's dihedral).
   */
  setWing?: number;
  /** Set wings drawn as if seen a little from below and ahead: the near one this much up and slanting back, the far one as much down and forward (PLANK in drawBird), so level wings (setWing 0) show as one long straight line, not edge-on. */
  fromBelow?: number;
  /** How far the wingtips are drawn back (Pose.sweep) at the end of each beat, and all through a rest between bursts (`flapBurst`), the wings half folded (a Barn Swallow's). Unset: not at all. */
  tipSweep?: number;
  /** Seconds the wings take to ease between beating and set, either way (unset: at once). */
  wingEase?: number;
  /** How far it tips from side to side on set wings, as `wingTilt` (0 steady). The rocking is irregular, as if unsteady. */
  teeter?: number;
}

/** How the bird lives when it is not flying. */
/** How a bird that dives does it (Bird.diveUnder, Bird.chaseUnder). */
export interface DiveProfile {
  /** How deep it dives, in stage units. It works the water from half this down to this, so a deep diver is seen going deep. */
  depth: number;
  /** How it swims under water: paddling with its feet (grebes, loons), flying with its wings, or both (guillemots). */
  stroke: 'feet' | 'wings' | 'both';
  /** Wingbeats a second under water, for a bird that flies there. */
  flapHz: number;
  /** How far it keeps those wings folded back as it flies there: 0 spread (auks), about 0.6 half open (a Long-tailed Duck's), and then open from the moment it goes under. */
  fold: number;
  /** How much of the way down it makes at the start of a dive: 1 sinks steadily, above 1 is out of sight fast and levels off along the bottom, for a long dive. */
  quickUnder: number;
  /** Units it swims along on a dive before the food is at its bill, where there is food that far off: a long dive keeps going instead of hanging in one place. */
  bottomRun: number;
  /** How far past its catch it swims before it comes up, in units: far for a bird that surfaces well away. */
  surfaceReach: number;
  /** Bobs up out of the water as it surfaces and rocks to rest, like a float let go under water (a Harlequin Duck). */
  buoyant: boolean;
  /** Share of its catches swallowed under water, where it takes them, so that it comes up with nothing in the bill: 1 always. */
  eatsBelow: number;
  /** Times it wrenches (Bird.pryLoose) at what it takes under water before it comes loose: shellfish pried out of a crevice. */
  pries: number;
  /** Seconds it strains the mud on the bottom through its bill on a dive (Bird.strainMud), in place of picking one thing up. */
  strains: number;
  /** Kicks with both feet together under water, not in turn (a Ruddy Duck). */
  kicksTogether: boolean;
}

export interface Ecology {
  habitat: HabitatId;
  /** Perch types it uses, most preferred first. Empty means it lives on the ground. */
  perches: PerchKind[];
  /** 'none' means the feet are for perching only. */
  gait: 'walk' | 'hop' | 'run' | 'none';
  /** Stage units per second on foot. */
  groundSpeed: number;
  /** For a hopper, the length and height of one hop in body lengths. Unset: a short one, 0.45 by 0.12. */
  hop?: [number, number];
  /** Pigeon-style head thrust while walking. */
  headBob: boolean | number;
  /** How far the tail is pumped down and up, in radians either way, all the while it is on the ground (see Bird.wagTail): pipits and wagtails. Unset: it isn't. */
  tailWag?: number;
  /** How far the rear half of the body is pumped up and down, in radians of body angle either way, all the while it is on its feet (see Bird.bobRear): the teetering sandpipers. Unset: it isn't. */
  rearBob?: number;
  /**
   * Other scenes it turns up in, each with the most it is ever seen there
   * (0..3, as in `presence`). Its own `habitat` always counts as 3.
   */
  scenes?: Partial<Record<HabitatId, number>>;
  /** Floats on the water instead of wading on the bottom. */
  swims: boolean;
  /**
   * How many are usually together where it is seen, itself included. The Flock setting draws this many, up to
   * FLOCK_CAP. 1 is a bird usually seen alone, which has no Flock setting.
   */
  flockSize: number;
  /** Gap between neighbors in a flock, in body lengths, when there is room for it. */
  flockSpacing: number;
  /**
   * A flock rests in rows, side by side along bare wood (swallows): its room is where there are seats enough for them all, not
   * a perch for each, and it stays in the room its rows are in.
   */
  inRows?: boolean;
  /** Flocks are all males or all females, like the bird that starts them. */
  sexesApart?: boolean;
  /** Share of a flock in juvenile plumage, for a species with one: geese and swans winter in families. */
  flockJuveniles?: number;
  /**
   * How easy it is to find on the Miller Peninsula in each month, January first:
   * 0 absent, 1 scarce, 2 regular, 3 hard to miss.
   */
  presence?: readonly number[];
  /** Resting body angle in radians: 0 horizontal, higher is more upright. */
  posture: number;
  call: string;
  song?: string;
}

/** Everything the renderer needs. Proportions are relative so they scale with `length`. */
export interface Look {
  /** Real body length in meters. */
  length: number;
  /** The female's length as a share of the male's, for drawing a mixed flock: above 1 where females are larger, as in hawks and owls. */
  femaleSize?: number;
  /** 0 slender .. 1 rotund. */
  build: number;
  /** Fractions of body length. */
  neckLength: number;
  legLength: number;
  tailLength: number;
  wingSpan: number;
  /** 1 is typical for a songbird. */
  headSize: number;
  /** Both eyes face forward, as an owl's: a turned head (`Pose.headTurn`) shows the face from the front, and its plain back. */
  frontEyes?: boolean;
  /** Multiple of head diameter. */
  beakLength: number;
  /** What it holds in its bill, drawn this many times the usual size for a bird its length (1 if unset): a shrike takes big prey. */
  itemScale?: number;
  /** How far the tongue reaches past the bill tip, in meters, from a source (`Pose.tongue` 1 is this far). */
  tongueReach?: number;
  /** Colour of the inside of the mouth, shown in the gape when the bill opens (a guillemot's scarlet). Unset: not drawn. */
  mouth?: string;
  /** A wide mouth split far back under the eye (a nightjar's): how far it opens, in radians, up and down each. Drawn in the `mouth` colour. Unset: only the bill opens. */
  gape?: number;
  /** Outline of the open wing: unset is the broad default; 'pointed' is long and tapering to a point swept back (a large gull's);
   * 'angled' is long and pointed with a bend at the wrist (a nighthawk's), `wingBar` crossing its outer part, and folds
   * back over the tail; 'kinked' is the same bend with a blunt, fingered tip (an Osprey's), folded like the default. */
  wingShape?: 'pointed' | 'angled' | 'kinked';
  /** Color of a throat pouch under the bill, for a pelican. */
  pouch?: string;
  /** Pose.throat swells a round crop in front of the neck (pigeons), not the whole neck and breast. */
  crop?: boolean;
  /** Color of an air sac on the side of the neck, ringed in white, that Pose.throat opens (a male Sooty Grouse). */
  airSac?: string;
  /** Size of a fish held in the bill, as a multiple of the usual 0.38 of the bird's length; the fish it chases is drawn as big. */
  catchSize?: number;
  /** How far the bill bows between its base and its tip, as a share of its length: above 0 it curves down to the tip (a curlew's), below 0 a little up (a yellowlegs'). Unset: straight. */
  beakBend?: number;
  /** 'flat' is a duck's: deep at the base, a little dished along the top, the broad flat tip rounded. */
  beakShape: 'cone' | 'stout' | 'thin' | 'needle' | 'dagger' | 'hook' | 'chisel' | 'crossed' | 'spoon' | 'flat';
  /** 'plumes' is a short pointed tail with its long middle feathers drawn out to a thin point (a Long-tailed Duck drake's). */
  tailShape: 'square' | 'fan' | 'pointed' | 'forked' | 'plumes';
  /** How far in the notch of a 'forked' tail goes, as a share of its length: 0.2 unless set, a tern's deep fork more. */
  tailFork?: number;
  /** Resting tail angle above horizontal, radians. */
  tailCock: number;
  crest: 'none' | 'pointed' | 'plume' | 'comb' | 'shaggy' | 'peak' | 'puff' | 'fan';
  /** Legs trail behind in flight instead of tucking. */
  legsTrail: boolean;
  /** How far big feet stick out past the tail in flight, in body lengths, drawn as a wedge (loons); 0 draws thin legs, if they trail. */
  feetTrail: number;
  /** How much deeper than most swimmers it sits in the water, as a share of its body's half-depth (loons ride low). */
  draft: number;
  body: string;
  belly: string;
  head: string;
  wing: string;
  tail: string;
  /** A pale band across the end of the tail (a Band-tailed Pigeon's), widest when the tail is spread. Unset: none. */
  tailBand?: string;
  /** `tailBand` drawn as this many narrow dark bars side by side instead of one band (a male Rough-legged Hawk's 3). */
  tailBars?: number;
  /** The outer tail feathers, down both edges of the tail (a pipit's white), widest when the tail is spread. Unset: like the rest. */
  tailEdge?: string;
  /** Share of each half of the tail that `tailEdge` takes, 0.4 unless set: a kingbird's is narrow. */
  tailEdgeWidth?: number;
  /** `tailEdge` hardly shows while the tail is shut, and comes out as it opens (a junco's). Unset: it shows either way. */
  tailEdgeHides?: boolean;
  /** Only the outer tips of the tail (a Bewick's Wren's small white corners), widest when the tail is spread. Unset: like the rest. */
  tailCorners?: string;
  /** Insects it holds in the bill are drawn as a sizable beetle or spider, legs and all, not a speck (a bird whose cue shows what it does with one). */
  bigInsects?: boolean;
  beak: string;
  /** Bands of another color across the bill, `from` and `to` as shares of its length from the base: a ring, a pale tip, a base of its own color. */
  beakBands?: { color: string; from: number; to: number }[];
  legs: string;
  eye: string;
  neck?: string;
  cap?: string;
  /** The cap is two patches, on the forehead and the nape, the head's own color between them (a Surf Scoter's). */
  capParted?: boolean;
  /** The cap shows only while the crest is raised, a patch on the crown (a Ruby-crowned Kinglet's). */
  capHides?: boolean;
  /** The front of the cap, from the bill to over the eye (a female Pileated's black forehead). */
  forehead?: string;
  /** A patch on the back of the head (a male Downy's red). */
  nape?: string;
  /** A stripe back from the corner of the bill (a male flicker's red). */
  mustache?: string;
  throat?: string;
  breast?: string;
  /** The sides, below the folded wing, where they differ from the belly between them (a towhee's rust). */
  sides?: string;
  band?: string;
  /** A second breast band in front of the first (a Killdeer's). */
  band2?: string;
  spots?: string;
  /** `spots` drawn as thin bars across the underparts, close together (a Peregrine's barred belly). */
  spotBars?: boolean;
  /** Pale lines running the length of the back (a snipe's). */
  backStripes?: string;
  /** A few dark spots on the folded wing (a Mourning Dove's). `spots` are on the underparts. */
  wingSpots?: string;
  eyeLine?: string;
  /** A patch on the side of the head, behind and below the eye. */
  cheek?: string;
  /** A round spot at the base of the bill, in front of the eye and below it (a goldeneye's). */
  faceSpot?: string;
  /** A large pale patch from the bill back over the cheek, below the eye, and a line across it (a Ruddy Duck's). */
  cheekPatch?: string;
  cheekLine?: string;
  /** Dark bars from the eye down over a pale face (falcons): how far in front of the middle of the head each is, and how wide, in head radii. */
  faceBars?: { color: string; at: number[]; width: number };
  /** A broad mask over the eye and cheek, from the bill to the back of the head (a yellowthroat's), and the pale border along its top. */
  mask?: string;
  maskEdge?: string;
  eyeRing?: string;
  /** A small comma under and behind the eye (a White-winged Scoter's). */
  eyeMark?: string;
  wingBar?: string;
  /** A stripe down the length of the open wing's upper side, seen only in flight (many sandpipers). `wingBar` is on the folded wing. */
  wingStripe?: string;
  /** A shoulder patch on the wing (a Red-winged Blackbird's red), shown as much as `Pose.epaulet` says. */
  epaulet?: string;
  /** The edge along the bottom of `epaulet` (its yellow), the part that shows when the patch is hidden. */
  epauletEdge?: string;
  underwing?: string;
  /** A patch where the underwing meets the body (a Black-bellied Plover's black wing pits): only seen in flight. */
  wingPit?: string;
  /** The outer third of the wing, both sides, when it differs from the rest: a white goose's or a gull's black primaries. Not drawn on an 'angled' or 'kinked' wing. */
  wingTip?: string;
  /** White spots in the dark `wingTip` (the "mirrors" of many gulls). */
  wingTipSpots?: string;
  /** A thin border along the rear edge of the open wing (a Heermann's Gull's white, a Bonaparte's black); not drawn on an 'angled' or 'kinked' wing, or one bent at the wrist. */
  wingEdge?: string;
  /** Dark flecks over the crown, the nape and behind the eye (many gulls outside the breeding season). */
  headStreaks?: string;
  /** A patch above the base of the tail that contrasts with the back (a harrier's white rump). */
  rump?: string;
  /**
   * Flight feathers paler than the rest of the wing: drawn as the open wing's trailing half (a two-toned underwing), or with
   * `wingTip` in the wing's own color only its inner part (the white patch of a White-winged Scoter, a merganser or a grebe).
   */
  flightFeathers?: string;
}

/**
 * Plumages that differ from the species' `look`, which is the adult male (or the adult, where the sexes look alike).
 * Each is merged over the resolved look. Set an optional color to `undefined` to remove that patch.
 */
export interface Variants {
  female?: Partial<Look>;
  juvenile?: Partial<Look>;
}
export type Variant = 'adult' | keyof Variants;

export type Rank = 'class' | 'order' | 'family' | 'genus' | 'species';

export interface Taxon {
  rank: Rank;
  /** Scientific name. */
  name: string;
  common: string;
  note: string;
}

/** Named places in a scene that aren't food, each with what the field notes call it (see World.place). */
export const PLACES = { soil: 'bare soil', grass: 'open grass' } as const;
export type PlaceKind = keyof typeof PLACES;

/** How a flock of geese, swans or cormorants flies off in formation (see Bird.travelInFormation). */
export interface Formation {
  /** In stage units. */
  height: number;
  /** Going, and coming back: a V, a slanting, wavering line, or a tight bunch. */
  shapes?: ['V' | 'line' | 'bunch', 'V' | 'line' | 'bunch'];
  /** What tells the others it is about to go: it moves between these two poses, faster and faster. Then they run and lift off one behind another; without it they lift off within a second. */
  signal?: [Partial<NumericPose>, Partial<NumericPose>];
  /** How far the line wavers up and down, in body lengths either way; 0.22 unless set. */
  wave?: number;
  /** No calling back and forth as they fly. */
  silent?: boolean;
}

export interface BehaviorSpec {
  label: string;
  /** What a birder should watch for. */
  cue: string;
  /** Something the scene must have for the behavior to make sense. */
  needs?: 'water' | 'rocks' | 'bark' | 'grass' | 'shrub';
  /** Only the male does it: not offered for a bird drawn as a female. */
  male?: boolean;
  /** Relative odds of the bird choosing this on its own. Defaults to 1. */
  weight?: number;
  /** Finding, catching, handling or eating food. Shown as a tag, since many labels don't say so. */
  feeding?: boolean;
  /**
   * Done by the whole flock together. Listed only for species seen in flocks; picking it turns the Flock setting on.
   * `'either'`: one bird does it alone, and in a flock the whole flock does.
   */
  flock?: boolean | 'either';
  /** In a flock, the one bird doing it goes out of the flock's room, and of the camera's frame, for food that is out there, and comes back (see Bird.roaming). */
  roams?: boolean;
  /**
   * It takes the flock, or the one bird that does it, off past the edge of the scene for a while before it comes back
   * (see Bird.flyTogether). `'gone'`: it ends out there, the flock passing on, and the next turn brings birds in from the other edge.
   */
  leaves?: boolean | 'gone';
  /**
   * The food it goes after, if it differs by scene then per scene. A list means any of them: each run it goes to the
   * one where it is (in the flock's room, nearest; see Bird.nearestFood), and a script may move on to another with
   * `Bird.feedOn`. The scene shows every food listed while this bird is in it.
   */
  eats?: FoodKind | FoodKind[] | Partial<Record<HabitatId, FoodKind | FoodKind[]>>;
  /** The place it happens at. The bird gets there first (Bird.startAt), and a flock's room has to take it in, as with food. */
  at?: PlaceKind;
}

/**
 * Maps a class's public, zero-argument Script methods to their descriptions.
 * Keys are checked against the class, so a typo or a renamed method fails to compile.
 */
export type BehaviorTable<T> = {
  /** null takes away a behavior the class would otherwise inherit. */
  [K in keyof T as T[K] extends () => Script ? K : never]?: BehaviorSpec | null;
};

/** The static side shared by every class in the hierarchy. */
export interface TaxonStatics {
  taxon: Taxon;
  flight: Partial<FlightProfile>;
  ecology: Partial<Ecology>;
  diving: Partial<DiveProfile>;
  look: Partial<Look>;
  behaviors: object;
  /** Read from the species itself only (see variantsOf), since plumage colors are species-specific. */
  variants?: Variants;
}
