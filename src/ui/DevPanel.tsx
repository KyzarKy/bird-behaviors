import { Button, Card, Input, Select } from '@kyzarky/ui';
import { useEffect, useState } from 'react';
import { clock, setDev, TESTS, useDev } from './dev';

/** Replays a sweep failure: the SEED it printed and the test it named, on the bird and scene in view. */
export function DevPanel({ flocks }: { flocks: boolean }) {
  const dev = useDev();
  const [seed, setSeed] = useState(String(dev.replay?.seed ?? ''));
  const [base, setBase] = useState(dev.replay?.base ?? TESTS[0].base);
  const [skip, setSkip] = useState('');
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT(clock.t), 200);
    return () => clearInterval(id);
  }, []);
  if (!dev.on) return null;

  const start = () => setDev({ replay: { seed: Number(seed) || 0, base, run: (dev.replay?.run ?? 0) + 1 }, paused: false });
  return (
    <Card aria-label="Dev mode" className="flex flex-col gap-3 border-dashed text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">Dev mode: replay a sweep seed</h2>
        <span className="text-muted-foreground">devMode(false) in the console hides this</span>
      </div>
      {!flocks ? (
        <p className="text-muted-foreground">Replays are of a flock test; this species does not flock.</p>
      ) : (
        <>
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
            {dev.replay && (
              <Button variant="outline" onClick={() => setDev({ replay: null })}>
                Stop
              </Button>
            )}
          </div>
          {dev.replay && (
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
              <Button variant="outline" disabled={!(Number(skip) > t)} onClick={() => setDev({ skip: Number(skip) })}>
                Skip
              </Button>
            </div>
          )}
          <p className="text-muted-foreground">
            The same random numbers and 1/30 s steps as the test, so the run matches until you click a behavior. The sweep names the bird and scene (pick them
            first) and, under the test, when it went wrong: skip to a second or two before that t.
          </p>
        </>
      )}
    </Card>
  );
}
