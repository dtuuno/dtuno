// Rename the ESM build output from index.js to index.mjs so the export map
// can expose a true ESM entrypoint alongside the CommonJS one.
import { renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const esmDist = join(here, '..', 'dist-esm');
const dist = join(here, '..', 'dist');

renameSync(join(esmDist, 'index.js'), join(dist, 'index.mjs'));
