import { Button, Card, Checkbox, Link, SegmentedControl, Select, Tag } from '@kyzarky/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { behaviorsOf, lineage, variantsOf, type BirdClass, type SpeciesClass } from '../birds/core/reflect';
import type { Ecology, HabitatId, Variant } from '../birds/core/traits';
import { Flock } from '../birds/core/Flock';
import { HABITATS, World } from '../birds/core/World';
import { classHref, fieldHref } from './route';
import { inScene, levelIn, likeliestIn, MONTHS, PRESENCE, THIS_MONTH } from './season';
import { Stage } from './Stage';
import { seededRandom, withRandom } from '../birds/core/seed';
import { getDev, setDev, useDev } from './dev';
import { DevPanel } from './DevPanel';
import { Playback } from './playback';

export function FieldView({ species, scene }: { species: SpeciesClass; scene: HabitatId }) {
  const [variant, setVariant] = useState<Variant>('adult');
  // Counts up when the plumage picked last is picked again but another bird stayed from the flock: a new bird, then.
  const [again, setAgain] = useState(0);
  const plumages = useMemo(() => {
    const v = variantsOf(species);
    // The default look is the male only when the species has a separate female.
    const name = { adult: v.includes('female') ? 'Male' : 'Adult', female: 'Female', juvenile: 'Juvenile' };
    return v.map((value) => ({ value, label: name[value] }));
  }, [species]);
  // Flock on: the species' flock, every bird in auto mode. Picking a non-flock behavior goes back to one bird.
  const [flockOn, setFlockOn] = useState(false);
  // Dev mode: a replay builds the flock as the flock tests do, from the seed's random numbers (see dev.ts).
  const { replay, recording } = useDev();
  // A recording plays in place of the bird, whichever bird the page is on.
  const playback = useMemo(() => (recording ? new Playback(recording) : undefined), [recording]);
  const { flock: live, rand } = useMemo(() => {
    if (replay) {
      const rand = seededRandom(replay.base, replay.seed);
      const f = withRandom(rand, () => new Flock(new species(new World(HABITATS[scene]))));
      withRandom(rand, () => f.grow());
      return { flock: f, rand };
    }
    const f = new Flock(new species(new World(HABITATS[scene]), true, variant));
    // A new plumage while the flock is on: the new bird leads a new flock.
    if (flockOn) f.grow();
    return { flock: f, rand: undefined };
  }, [species, scene, variant, replay, again]);
  const flock = playback?.flock ?? live;
  useEffect(() => {
    if (replay) setFlockOn(true);
  }, [replay]);
  const bird = flock.lead;
  const flocks = Flock.sizeOf(bird) > 1;
  // Flock behaviors only for a species seen in flocks.
  const behaviors = useMemo(() => behaviorsOf(species).reverse().filter((b) => flocks || b.spec.flock !== true), [species, flocks]);
  const [current, setCurrent] = useState<string | null>(null);
  const [lastKey, setLastKey] = useState<string | null>(null);
  // On phones the controls fold into a drawer, so the behaviors list peeks above the fold.
  const [drawer, setDrawer] = useState(false);
  // A phone's stage is small, so it starts zoomed in on the bird.
  const [closeUp, setCloseUp] = useState(() => window.matchMedia('(max-width: 640px)').matches);
  const [auto, setAuto] = useState(false);
  // A flock runs its own auto mode (see Flock); a bird's own is for when it is alone.
  for (const b of flock.birds) b.auto = auto || flockOn;
  const setFlock = (on: boolean, key?: string) => {
    // Leaving the flock ends a replay.
    if (!on && getDev().replay) setDev({ replay: null });
    if (on) flock.grow();
    else flock.solo(key);
    setFlockOn(on);
  };
  // The switcher: each plumage (Adult for a species with only one), then Flock for a species seen in flocks.
  const views = useMemo(() => [...plumages, ...(flocks ? [{ value: 'flock' as const, label: 'Flock' }] : [])], [plumages, flocks]);
  const view = (v: Variant | 'flock') => {
    if (v === 'flock') return setFlock(true);
    if (flockOn) setFlock(false);
    setVariant(v);
    if (v === variant && flock.lead.variant !== v) setAgain(again + 1);
  };
  const stageRef = useRef<HTMLElement>(null);
  // A new bird or scene was picked, possibly from far down the list: bring the stage back into view.
  useEffect(() => {
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);
  // Keep the bird if it visits the new scene; otherwise show the likeliest bird there.
  const changeScene = (to: HabitatId) => (window.location.hash = fieldHref(inScene(species, to) ? species : likeliestIn(to), to));

  // A flock between flock behaviors shows that each bird is on its own, not the last thing it did together.
  const shown = behaviors.find((b) => b.key === (flockOn ? current : (current ?? lastKey)));
  const why = (key: string) => {
    // In a flock, whoever can do it does (see Flock.solo).
    const lack = flock.birds.some((b) => !b.missing(key)) ? null : bird.missing(key);
    if (lack === 'a male') return 'Only the male does this.';
    return lack && `Needs ${lack}, which ${bird.world.habitat.name} does not have.`;
  };
  const perform = (key: string) => {
    // On a narrow screen the buttons sit below the stage; bring it back into view.
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const kind = behaviors.find((b) => b.key === key)?.spec.flock;
    const together = kind === 'either' ? flockOn : kind;
    if (together) {
      // A flock behavior brings the flock in to do it.
      if (!flockOn) setFlock(true);
      flock.perform(key);
    } else {
      // Anything else is one bird's: the one nearest the middle of the flock that can do it stays and does it, on its own.
      if (flockOn) {
        setFlock(false, key);
        setAuto(false);
      }
      flock.lead.perform(key);
    }
    setLastKey(key);
  };

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section ref={stageRef} aria-labelledby="species-name" className="flex flex-col gap-3">
        <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 id="species-name" className="font-semibold text-2xl tracking-tight">
            {species.taxon.common}
          </h1>
          <span className="text-muted-foreground italic">{species.taxon.name}</span>
          <nav aria-label="Classification" className="flex flex-wrap gap-x-2 text-sm sm:ml-auto">
            {lineage(species).slice(0, -1).map((c, i) => (
              <span key={c.taxon.name}>
                {i > 0 && <span className="mr-2 text-muted-foreground">›</span>}
                <ClassLink cls={c} />
              </span>
            ))}
          </nav>
        </header>

        <Stage flock={flock} closeUp={closeUp} onBehaviorChange={setCurrent} rand={rand} playback={playback} />

        <button
          type="button"
          aria-expanded={drawer}
          aria-controls="stage-controls"
          onClick={() => setDrawer(!drawer)}
          className="flex min-h-11 items-center justify-between rounded-xl border border-border bg-card px-4 text-sm sm:hidden"
        >
          <span className="truncate">
            <span className="font-medium">Scene and settings</span>
            {!drawer && <span className="text-muted-foreground"> · {HABITATS[scene].name}</span>}
          </span>
          <span aria-hidden="true" className={`ml-2 transition-transform ${drawer ? 'rotate-180' : ''}`}>
            ▾
          </span>
        </button>
        {/* A drawer on phones, always open from sm up: the scene and the switcher, then the checkboxes on their own line. */}
        <div id="stage-controls" className={`${drawer ? 'flex' : 'hidden'} flex-col items-start gap-3 sm:flex`}>
          <div className="flex w-full flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
            <Select aria-label="Scene" value={scene} onChange={(e) => changeScene(e.target.value as HabitatId)} className="w-full sm:w-auto">
              {Object.values(HABITATS).map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
            {/* One bird in each of its plumages, or the flock: a flock is always a mix of plumages. */}
            {views.length > 1 && <SegmentedControl label="Bird" value={flockOn ? 'flock' : bird.variant} onChange={view} options={views} />}
          </div>
          {/* A flock is framed whole and runs in auto mode, so both are locked while it is on, keeping their settings. */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <Checkbox label="Close-up" checked={closeUp && !flockOn} disabled={flockOn} title={flockOn ? 'The camera frames the whole flock' : undefined} onChange={(e) => setCloseUp(e.target.checked)} />
            <Checkbox label="Auto" checked={auto || flockOn} disabled={flockOn} title={flockOn ? 'A flock always chooses for itself' : undefined} onChange={(e) => setAuto(e.target.checked)} />
          </div>
        </div>

        <p aria-live="polite" className="min-h-24 rounded-xl border border-border border-l-4 border-l-primary bg-card p-4 leading-relaxed">
          {shown ? (
            <>
              <strong>{shown.spec.label}.</strong> {shown.spec.cue}
            </>
          ) : flockOn ? (
            <>Each bird in the flock is going about its own business: feeding, preening, resting or calling. {species.taxon.note}</>
          ) : (
            <>
              {/* Below xl the behaviors card sits under the stage, often off screen; link to it. */}
              <button
                type="button"
                className="text-primary underline underline-offset-2 xl:hidden"
                onClick={() => document.getElementById('behaviors-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              >
                Pick a behavior (below)
              </button>
              <span className="hidden xl:inline">Pick a behavior</span> to watch, or turn on Auto and let the bird choose. {species.taxon.note}
            </>
          )}
        </p>
        <DevPanel flocks={flocks} />
      </section>

      <div className="flex flex-col gap-6">
        <Card aria-labelledby="behaviors-heading">
          <h2 id="behaviors-heading" className="font-semibold text-lg">
            Behaviors
          </h2>
          <p className="mt-1 text-muted-foreground text-sm">Each is tagged with the class that defines it.</p>
          <ul className="mt-3 flex flex-col gap-3">
            {behaviors.map((b) => (
              <li key={b.key}>
                <Button
                  variant={current === b.key ? 'default' : 'outline'}
                  aria-pressed={current === b.key}
                  // aria-disabled rather than disabled, so the tooltip still shows on hover.
                  aria-disabled={!!why(b.key)}
                  title={why(b.key) ?? undefined}
                  className={`w-full ${why(b.key) ? 'cursor-not-allowed opacity-45 hover:!bg-transparent active:!bg-transparent' : ''}`}
                  onClick={() => !why(b.key) && perform(b.key)}
                >
                  {b.spec.label}
                </Button>
                <p className="mt-1 px-1 text-muted-foreground text-xs">
                  {why(b.key) && <span className="block text-warning">{why(b.key)}</span>}
                  {b.spec.flock === true && <Tag>Flock</Tag>} {b.spec.feeding && <Tag>Feeding</Tag>} <ClassLink cls={b.declaredIn} />
                  {b.implementedIn !== b.declaredIn && (
                    <>
                      , overridden in <ClassLink cls={b.implementedIn} />
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </Card>

        <Card aria-labelledby="notes-heading">
          <h2 id="notes-heading" className="font-semibold text-lg">
            Field notes
          </h2>
          <p className="mt-2 leading-relaxed">{species.taxon.note}</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">{MONTHS[THIS_MONTH]}</dt>
            <dd>{PRESENCE[levelIn(species, scene)]} in this scene</dd>
            <dt className="text-muted-foreground">Here through the year</dt>
            <dd>
              <Calendar levels={MONTHS.map((_, m) => levelIn(species, scene, m))} />
            </dd>
            <dt className="text-muted-foreground">On the ground</dt>
            <dd>{describeGait(bird.ecology)}</dd>
            <dt className="text-muted-foreground">Call</dt>
            <dd>{bird.ecology.call}</dd>
            {bird.ecology.song && (
              <>
                <dt className="text-muted-foreground">Song</dt>
                <dd>{bird.ecology.song}</dd>
              </>
            )}
          </dl>
        </Card>
      </div>
    </div>
  );
}

function ClassLink({ cls }: { cls: BirdClass }) {
  return <Link href={classHref(cls)}>{cls.taxon.name}</Link>;
}

/** Twelve bars, January to December, as tall as the bird is easy to find. This month is filled in the primary color. */
function Calendar({ levels }: { levels: readonly number[] }) {
  const months = levels.map((level, m) => `${MONTHS[m]}: ${PRESENCE[level].toLowerCase()}`);
  return (
    <span role="img" aria-label={months.join(', ')} className="flex h-6 max-w-48 items-end gap-0.5">
      {levels.map((level, m) => (
        <span
          key={m}
          title={months[m]}
          className={`flex-1 rounded-sm ${m === THIS_MONTH ? 'bg-primary' : 'bg-muted-foreground/40'}`}
          style={{ height: `${10 + level * 30}%` }}
        />
      ))}
    </span>
  );
}

function describeGait(e: Ecology) {
  return { walk: 'Walks', run: 'Runs in bursts', hop: 'Hops', none: 'Cannot walk; feet only grip a perch' }[e.gait];
}
