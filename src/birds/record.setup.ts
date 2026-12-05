// With RECORD=<dir>, every test is recorded and a failing one writes its last seconds to <dir>, to open in the app's dev
// mode (devMode() in the browser console). The sweep sets it when it reruns a failing seed. See core/record.ts.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach } from 'vitest';
import { recorder } from './core/record';

const dir = process.env.RECORD;
if (dir) {
  recorder.on = true;
  beforeEach(({ task, onTestFailed }) => {
    recorder.reset();
    onTestFailed(({ errors }) => {
      const rec = recorder.take(task.name, Number(process.env.SEED) || 0, errors?.[0]?.message ?? '');
      if (!rec) return;
      mkdirSync(dir, { recursive: true });
      const file = `${task.name.replace(/[^\w()-]+/g, ' ').trim().slice(0, 120)}.json`;
      // Three decimals is finer than a pixel at any zoom, and a third the size.
      writeFileSync(join(dir, file), JSON.stringify(rec, (_, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)));
    });
  });
}
