import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import './generate-assets.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
await mkdir(path.join(root, 'dist'), { recursive: true });
await Promise.all([
  build({ entryPoints: [path.join(root, 'src/main.ts')], outfile: path.join(root, 'dist/main.cjs'), platform: 'node', format: 'cjs', bundle: true, external: ['electron'], target: 'node22', sourcemap: true }),
  build({ entryPoints: [path.join(root, 'src/preload.ts')], outfile: path.join(root, 'dist/preload.cjs'), platform: 'node', format: 'cjs', bundle: true, external: ['electron'], target: 'node22' }),
  build({ entryPoints: { home: path.join(root, 'src/renderer/home.ts'), pet: path.join(root, 'src/renderer/pet.ts') }, outdir: path.join(root, 'dist'), platform: 'browser', format: 'esm', bundle: true, splitting: true, target: 'chrome130', sourcemap: true }),
  ...['home.html', 'home.css', 'pet.html', 'pet.css'].map(file => copyFile(path.join(root, 'src/renderer', file), path.join(root, 'dist', file))),
]);
console.log('Krümel gebaut.');
