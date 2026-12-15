import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = resolve(rootDir, 'node_modules/digital-rain-canvas/js');
const targetDir = resolve(rootDir, 'vendor/digital-rain-canvas');

const ENGINE_FILES = [
  'engine.js',
  'engine.d.ts',
  'config.js',
  'config.d.ts',
  'cell.js',
  'simulation.js',
  'pointer.js',
  'renderer.js',
  'power.js',
  'snapshot.js'
];

await rm(targetDir, { recursive: true, force: true });
await mkdir(targetDir, { recursive: true });

for (const file of ENGINE_FILES) {
  await cp(resolve(sourceDir, file), resolve(targetDir, file));
}

console.log(`Synced ${ENGINE_FILES.length} files to vendor/digital-rain-canvas/`);
