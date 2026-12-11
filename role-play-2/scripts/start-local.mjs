import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { loadLocalKey } from './local-key.mjs';

if (process.env.VERCEL !== '1') loadLocalKey();

const require = createRequire(import.meta.url);
const result = spawnSync(process.execPath, [require.resolve('next/dist/bin/next'), ...process.argv.slice(2)], {
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
