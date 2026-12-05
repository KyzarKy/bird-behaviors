import { Button, Card, Input, Select } from '@kyzarky/ui';
import { useEffect, useState } from 'react';
import type { Recording } from '../birds/core/record';
import { HABITATS } from '../birds/core/World';
import { SPECIES } from '../birds/taxonomy';
import { clock, setDev, TESTS, useDev } from './dev';
import { fieldHref } from './route';

/**
 * Replays a sweep failure: the SEED it printed and the test it named, on the bird and scene in view. Or plays the
 * recording the sweep wrote of any failing test, from recordings/ (see core/record.ts).
 */
export function DevPanel({ flocks }: { flocks: boolean }) {
  const dev = useDev();
  const [seed, setSeed] = useState(String(dev.replay?.seed ?? ''));
  const [base, setBase] = useState(dev.replay?.base ?? TESTS[0].base);
  const [skip, setSkip] = useState('');
  const [t, setT] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => {
    const id = setInterval(() => setT(clock.t), 200);
    return () => clearInterval(id);
  }, []);
  if (!dev.on) return null;

  const start = () => setDev({ replay: { seed: Number(seed) || 0, base, run: (dev.replay?.run ?? 0) + 1 }, recording: null, paused: false });
  const open = async (file: File | undefined) => {
    if (!file) return;
    try {
      const rec = JSON.parse(await file.text()) as Recording;
      const first = rec.frames?.[0]?.birds?.[0];
      const species = first && SPECIES.find((s) => s.taxon.name === first.species);
      if (!species || !(rec.habitat in HABITATS)) throw new Error('not a recording this version of the app can play');
      setError('');
      // On that bird's page, so the heading and notes are about the bird in it.
      window.location.hash = fieldHref(species, rec.habitat);
      setDev({ recording: rec, replay: null, paused: true, skip: null });
    } catch (e) {
      setError(`${file.name}: ${e instanceof Error ? e.message : e}`);
    }
  };
  const rec = dev.recording;
  const playing = dev.replay || rec;
  return (
    <Card aria-label="Dev mode" className="flex flex-col gap-3 border-dashed text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">Dev mode: replay a sweep failure</h2>
        <span className="text-muted-foreground">devMode(false) in the console hides this</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="font-medium" htmlFor="dev-recording">
          Open a recording
        </label>
        <input id="dev-recording" type="file" accept=".json,application/json" onChange={(e) => open(e.target.files?.[0])} className="min-w-0 flex-1" />
      </div>
      {error && <p className="text-warning">{error}</p>}
      {rec && (
        <p>
          <strong>{rec.test}</strong> (SEED={rec.seed}): {rec.error}
          <span className="block text-muted-foreground">
            Recorded from t = {rec.frames[0].t.toFixed(1)} s to {rec.frames[rec.frames.length - 1].t.toFixed(1)} s, when the test failed. It starts paused
            at the beginning.
          </span>
        </p>
      )}
      {!rec && !flocks ? (
        <p className="text-muted-foreground">Replays are of a flock test; this species does not flock.</p>
      ) : (
        !rec && (
          <div className="flex flex-wrap items-center gap-2">
            <Input aria-label="SEED" placeholder="SEED from the sweep" inputMode="numeric" value={seed} onChange={(e) => setSeed(e.target.value.trim())} className="w-44" />
            <Select aria-label="Test" value={base} onChange={(e) => setBase(Number(e.target.value))} className="min-w-0 flex-1">
              {TESTS.map((x) => (
                <option key={x.base} value={x.base}>
                  {x.name}
                </option>
              ))}
            </Select>
            <Button onClick={start}>{dev.replay ? 'Restart' : 'Replay'}</Button>
          </div>
        )
      )}
      {playing && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 font-mono tabular-nums">t = {t.toFixed(1)} s</span>
          <Button variant="outline" onClick={() => setDev({ paused: !dev.paused })}>
            {dev.paused ? 'Play' : 'Pause'}
          </Button>
          <Select aria-label="Speed" value={dev.speed} onChange={(e) => setDev({ speed: Number(e.target.value) })}>
            {[0.25, 1, 4, 16].map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </Select>
          <Input aria-label="Skip to second" placeholder="Skip to s" inputMode="decimal" value={skip} onChange={(e) => setSkip(e.target.value)} className="w-28" />
          {/* A recording can go back as well as forward; a replay only forward. */}
          <Button variant="outline" disabled={!(Number(skip) > t || (rec && skip !== '' && Number.isFinite(Number(skip))))} onClick={() => setDev({ skip: Number(skip) })}>
            Skip
          </Button>
          <Button variant="outline" onClick={() => setDev({ replay: null, recording: null })}>
            Stop
          </Button>
        </div>
      )}
      <p className="text-muted-foreground">
        {rec
          ? 'Nothing is simulated: each frame is put back as the test had it, so clicking a behavior does nothing useful here.'
          : 'The same random numbers and 1/30 s steps as the test, so the run matches until you click a behavior. The sweep names the bird and scene (pick them first) and, under the test, when it went wrong: skip to a second or two before that t.'}
        {' '}
        The sweep writes a recording of each failing test to recordings/&lt;SEED&gt;/.
      </p>
    </Card>
  );
}
