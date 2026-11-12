import { mkdir, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(root, 'native/KruemelBridge.swift');
const output = path.join(root, 'native/bin/KruemelBridge');
const cache = path.resolve(root, '../../work/swift-native-cache');
await mkdir(path.dirname(output), { recursive: true });
await mkdir(cache, { recursive: true });
let build = true;
try { build = (await stat(source)).mtimeMs > (await stat(output)).mtimeMs; } catch {}
if (build) {
  const result = spawnSync('/usr/bin/swiftc', ['-O', '-target', 'arm64-apple-macosx14.0', '-module-cache-path', cache, source, '-o', output], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error('Der native macOS-Helfer konnte nicht gebaut werden.');
  const sign = spawnSync('/usr/bin/codesign', ['--force', '--sign', '-', output], { stdio: 'inherit' });
  if (sign.status !== 0) throw new Error('Der macOS-Helfer konnte nicht signiert werden.');
}
