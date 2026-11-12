import { constants } from 'node:fs';
import { copyFile, mkdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

/** Ollama writes metadata alongside its weights. Seed a writable store rather
 * than letting it modify the sealed resources inside a signed application. */
export async function seedModelCache(source: string, target: string, model: string, signal?: AbortSignal): Promise<void> {
  signal?.throwIfAborted();
  const inputRoot = path.resolve(source), outputRoot = path.resolve(target);
  if (outputRoot === inputRoot || outputRoot.startsWith(`${inputRoot}${path.sep}`)) throw new Error('Der KI-Cache muss außerhalb des App-Pakets liegen.');
  const [family, tag, extra] = model.split(':');
  if (extra !== undefined || !/^[\w.-]+$/.test(family) || !tag || !/^[\w.-]+$/.test(tag)) throw new Error('Ungültiger Modellname.');
  const relative = path.join('manifests/registry.ollama.ai/library', family, tag);
  const manifestText = await readFile(path.join(inputRoot, relative), 'utf8');
  const manifest = JSON.parse(manifestText);
  if (!manifest.config || !Array.isArray(manifest.layers)) throw new Error('Das gebündelte Modell ist unvollständig.');
  const entries = [manifest.config, ...manifest.layers] as { digest: string; size: number }[];
  // Validate every entry before creating any cache or copying data.
  for (const entry of entries) {
    if (!entry || !/^sha256:[a-f0-9]{64}$/.test(entry.digest) || !Number.isSafeInteger(entry.size) || entry.size < 0) throw new Error('Ungültige Modelldatei.');
    const input = path.join(inputRoot, 'blobs', entry.digest.replace(':', '-'));
    if ((await stat(input)).size !== entry.size) throw new Error('Das gebündelte Modell ist unvollständig.');
  }
  signal?.throwIfAborted();
  await mkdir(path.join(outputRoot, 'blobs'), { recursive: true });
  const copyAtomically = async (input: string, output: string) => {
    const temporary = `${output}.${randomUUID()}.tmp`;
    try {
      // APFS clones share unchanged disk blocks; never use a hard link, since
      // writes through one must not change the signed original.
      await copyFile(input, temporary, constants.COPYFILE_FICLONE);
      signal?.throwIfAborted(); await rename(temporary, output);
    } finally { await rm(temporary, { force: true }); }
  };
  for (const entry of entries) {
    signal?.throwIfAborted();
    const name = entry.digest.replace(':', '-'), output = path.join(outputRoot, 'blobs', name);
    let complete = false;
    try { complete = (await stat(output)).size === entry.size; } catch { /* First launch or an interrupted setup. */ }
    if (!complete) await copyAtomically(path.join(inputRoot, 'blobs', name), output);
  }
  signal?.throwIfAborted();
  const outputManifest = path.join(outputRoot, relative);
  try { if (await readFile(outputManifest, 'utf8') === manifestText) return; } catch { /* Install the selected manifest last. */ }
  await mkdir(path.dirname(outputManifest), { recursive: true });
  await copyAtomically(path.join(inputRoot, relative), outputManifest);
}
