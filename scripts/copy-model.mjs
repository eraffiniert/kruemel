import { copyFile, mkdir, readFile, stat } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';

/** Copy only the selected manifest and the blobs it references. Benchmark
 * models stay in the development cache and never inflate the delivered app. */
export async function copyModel(source, target, model) {
  const [family, tag] = model.split(':');
  if (!/^[\w.-]+$/.test(family) || !/^[\w.-]+$/.test(tag)) throw new Error('Ungültiger Modellname.');
  const relative = path.join('manifests/registry.ollama.ai/library', family, tag);
  const manifestPath = path.join(source, relative);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const entries = [manifest.config, ...manifest.layers];
  await mkdir(path.join(target, path.dirname(relative)), { recursive: true });
  await mkdir(path.join(target, 'blobs'), { recursive: true });
  let size = 0;
  for (const entry of entries) {
    if (!/^sha256:[a-f0-9]{64}$/.test(entry.digest) || !Number.isSafeInteger(entry.size)) throw new Error('Ungültige Modelldatei.');
    const filename = entry.digest.replace(':', '-');
    const input = path.join(source, 'blobs', filename), output = path.join(target, 'blobs', filename);
    if ((await stat(input)).size !== entry.size) throw new Error('Der lokale Modellcache ist unvollständig. Bitte setup:ai ausführen.');
    await copyFile(input, output, constants.COPYFILE_FICLONE); size += entry.size;
  }
  await copyFile(manifestPath, path.join(target, relative));
  return { model, bytes: size, blobs: entries.length };
}
