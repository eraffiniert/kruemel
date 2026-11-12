import { mkdir, readFile } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { OllamaClient } from '../src/services/ollama.ts';
const root = fileURLToPath(new URL('../', import.meta.url));
const work = path.resolve(root, '../../work'), runtime = path.join(root, 'runtime/ollama');
const executable = path.join(runtime, 'ollama');
function run(command, args) { return new Promise((resolve, reject) => { const child = spawn(command, args, { stdio: 'inherit' }); child.on('error', reject); child.on('exit', code => code === 0 ? resolve() : reject(new Error(`${command}: ${code}`))); }); }
if (process.platform !== 'darwin' || process.arch !== 'arm64') throw new Error('Diese Entwicklungsfassung ist für Apple-Silicon-Macs vorgesehen.');
await mkdir(work, { recursive: true }); await mkdir(runtime, { recursive: true });
if (!existsSync(executable)) {
  const archive = path.join(work, 'ollama-darwin.tgz');
  await run('/usr/bin/curl', ['--fail', '--location', '--retry', '2', 'https://github.com/ollama/ollama/releases/download/v0.40.16/ollama-darwin.tgz', '-o', archive]);
  const hash = createHash('sha256'); for await (const chunk of createReadStream(archive)) hash.update(chunk);
  if (hash.digest('hex') !== 'a743717494315da7cd352982b805f6b992d4b4452ca117fd5fbf86c4ee46fca0') throw new Error('Die Prüfsumme der lokalen KI-Laufzeit stimmt nicht.');
  await run('/usr/bin/tar', ['-xzf', archive, '-C', runtime]);
}
const client = new OllamaClient({ executable, models: process.env.KRUEMEL_MODELS_DIR ?? path.join(work, 'ollama-models'), data: path.join(work, 'ai-setup'), status: value => console.log(value.message ?? value.phase ?? '', value.progress !== undefined ? `${Math.round(value.progress * 100)} %` : '') });
try { await client.prepare(); console.log('Die lokale KI ist eingerichtet.'); } finally { client.close(); }
