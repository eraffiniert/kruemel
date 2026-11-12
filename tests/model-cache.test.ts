import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { seedModelCache } from '../src/services/model-cache.ts';

async function fixture() {
  const root = await mkdtemp(path.join(tmpdir(), 'kruemel-cache-test-'));
  const source = path.join(root, 'signed-app/models'), target = path.join(root, 'user-data/models');
  const manifest = 'manifests/registry.ollama.ai/library/test-model/local';
  const content = Buffer.from('Original immutable model weights'), digest = createHash('sha256').update(content).digest('hex');
  const blob = `blobs/sha256-${digest}`;
  await mkdir(path.dirname(path.join(source, manifest)), { recursive: true }); await mkdir(path.join(source, 'blobs'));
  await writeFile(path.join(source, blob), content);
  await writeFile(path.join(source, manifest), JSON.stringify({ config: { digest: `sha256:${digest}`, size: content.length }, layers: [] }));
  return { root, source, target, manifest, blob, content };
}

test('The writable model cache can change without altering any sealed application resource', async () => {
  const f = await fixture();
  try {
    await seedModelCache(f.source, f.target, 'test-model:local');
    assert.deepEqual(await readFile(path.join(f.target, f.blob)), f.content);
    assert.equal(await readFile(path.join(f.target, f.manifest), 'utf8'), await readFile(path.join(f.source, f.manifest), 'utf8'));
    await mkdir(path.join(f.target, 'metadata')); await writeFile(path.join(f.target, 'metadata/cache.json'), '{}');
    await writeFile(path.join(f.target, f.blob), Buffer.alloc(f.content.length, 1));
    assert.deepEqual(await readFile(path.join(f.source, f.blob)), f.content, 'No hard links into signed resources');
    assert.deepEqual((await readdir(f.source)).sort(), ['blobs', 'manifests']);
  } finally { await rm(f.root, { recursive: true, force: true }); }
});

test('Preparing the cache reuses complete weights and repairs an interrupted copy before publishing its manifest', async () => {
  const f = await fixture();
  try {
    await seedModelCache(f.source, f.target, 'test-model:local');
    const before = await stat(path.join(f.target, f.blob));
    await seedModelCache(f.source, f.target, 'test-model:local');
    assert.equal((await stat(path.join(f.target, f.blob))).mtimeMs, before.mtimeMs);
    await writeFile(path.join(f.target, f.blob), 'partial'); await rm(path.join(f.target, f.manifest));
    await seedModelCache(f.source, f.target, 'test-model:local');
    assert.deepEqual(await readFile(path.join(f.target, f.blob)), f.content);
    assert.equal(await readFile(path.join(f.target, f.manifest), 'utf8'), await readFile(path.join(f.source, f.manifest), 'utf8'));
    assert.ok((await readdir(path.join(f.target, 'blobs'))).every(name => !name.endsWith('.tmp')));
  } finally { await rm(f.root, { recursive: true, force: true }); }
});

test('Cancelled setup and invalid model entries cannot write into the application bundle or publish a cache', async () => {
  const f = await fixture();
  try {
    await assert.rejects(seedModelCache(f.source, f.source, 'test-model:local'), /außerhalb/);
    await assert.rejects(seedModelCache(f.source, path.join(f.source, 'nested'), 'test-model:local'), /außerhalb/);
    await assert.rejects(seedModelCache(f.source, f.target, 'test-model:local', AbortSignal.abort()), { name: 'AbortError' });
    await writeFile(path.join(f.source, f.manifest), JSON.stringify({ config: { digest: '../../escape', size: 1 }, layers: [] }));
    await assert.rejects(seedModelCache(f.source, f.target, 'test-model:local'), /Ungültige Modelldatei/);
    await assert.rejects(stat(f.target), { code: 'ENOENT' });
  } finally { await rm(f.root, { recursive: true, force: true }); }
});
