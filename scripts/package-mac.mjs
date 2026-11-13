import './build.mjs';
import { copyFile, cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { copyModel } from './copy-model.mjs';
import { MODELS } from '../src/services/ollama.ts';

if (process.platform !== 'darwin') throw new Error('Dieser Build benötigt macOS.');
const root = fileURLToPath(new URL('../', import.meta.url));
// File-provider-managed Documents folders can reapply Finder metadata to app
// bundles. Sign in a temporary directory and deliver a metadata-free archive.
const staging = await mkdtemp(path.join(tmpdir(), 'kruemel-build-'));
const output = path.join(staging, 'Kruemel.app');
const archive = path.resolve(root, '..', 'Kruemel-mac-arm64.zip');
const require = createRequire(import.meta.url);
const electronPath = require('electron');
const electronApp = path.resolve(electronPath, '../../..');
if (!electronApp.endsWith('/Electron.app')) throw new Error('Unerwartete Electron-Laufzeit.');
await rm(output, { recursive: true, force: true });
await cp(electronApp, output, { recursive: true, dereference: false, verbatimSymlinks: true });
const contents = path.join(output, 'Contents');
const resources = path.join(contents, 'Resources');
const payload = path.join(resources, 'app');
await mkdir(payload, { recursive: true });
await Promise.all([
  cp(path.join(root, 'dist'), path.join(payload, 'dist'), { recursive: true }),
  cp(path.join(root, 'assets'), path.join(payload, 'assets'), { recursive: true }),
  cp(path.join(root, 'native/bin'), path.join(payload, 'native/bin'), { recursive: true }),
  cp(path.join(root, 'runtime/ollama'), path.join(payload, 'runtime/ollama'), { recursive: true, verbatimSymlinks: true }),
  cp(path.join(root, 'assets/AppIcon.icns'), path.join(resources, 'AppIcon.icns')),
  rm(path.join(resources, 'default_app.asar'), { force: true }),
]);
const modelSource = process.env.KRUEMEL_MODELS_DIR ?? path.resolve(root, '../../work/ollama-models');
const bundledModels=[];for(const model of MODELS)bundledModels.push(await copyModel(modelSource,path.join(payload,'runtime/models'),model));
const modelInfo={models:bundledModels,bytes:bundledModels.reduce((sum,m)=>sum+m.bytes,0)};
await writeFile(path.join(payload, 'runtime/model-info.json'), JSON.stringify(modelInfo, null, 2));
console.log(`Lokale Modelle gebündelt: ${bundledModels.map(m=>m.model).join(' + ')} (${(modelInfo.bytes / 1e9).toFixed(2)} GB).`);
const source = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
await writeFile(path.join(payload, 'package.json'), JSON.stringify({ name: source.name, productName: source.productName, version: source.version, main: 'dist/main.cjs' }, null, 2));
await rename(path.join(contents, 'MacOS/Electron'), path.join(contents, 'MacOS/Kruemel'));
const plist = path.join(contents, 'Info.plist');
for (const [key, value] of Object.entries({ CFBundleName: 'Krümel', CFBundleDisplayName: 'Krümel', CFBundleExecutable: 'Kruemel', CFBundleIdentifier: 'com.kruemel.desktop', CFBundleShortVersionString: source.version, CFBundleVersion: source.version, CFBundleIconFile: 'AppIcon.icns' })) {
  execFileSync('/usr/bin/plutil', ['-replace', key, '-string', value, plist]);
}
execFileSync('/usr/bin/plutil', ['-replace', 'LSUIElement', '-bool', 'YES', plist]);
execFileSync('/usr/bin/plutil', ['-replace', 'LSMinimumSystemVersion', '-string', '14.0', plist]);
execFileSync('/usr/bin/plutil', ['-replace', 'NSLocationUsageDescription', '-string', 'Krümel verwendet auf Wunsch deinen groben Standort für das Wetter. Alternativ kannst du eine Stadt wählen. Kein dauerhaftes Tracking.', plist]);
execFileSync('/usr/bin/plutil', ['-replace', 'NSScreenCaptureUsageDescription', '-string', 'Krümel betrachtet auf Wunsch den sichtbaren Desktop oder erkennt den Musik-Beat im Systemton. Bilder und Ton verlassen diesen Mac nicht und werden nicht gespeichert. Ausgenommene Apps bleiben ausgeschlossen.', plist]);
execFileSync('/usr/bin/plutil', ['-replace', 'NSAudioCaptureUsageDescription', '-string', 'Krümel erkennt auf Wunsch den Beat im Systemton und tanzt dazu. Kein Mikrofon und keine Tonaufzeichnung.', plist]);
// Finder metadata can be inherited when copying a bundle in Documents.
// Remove only the two attributes that invalidate a new code signature.
for (const attribute of ['com.apple.FinderInfo', 'com.apple.ResourceFork']) {
  try { execFileSync('/usr/bin/xattr', ['-r', '-d', attribute, output], { stdio: 'pipe' }); }
  catch { /* An absent attribute is already clean. codesign verifies the result. */ }
}
execFileSync('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', output], { stdio: 'inherit' });
execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', output], { stdio: 'inherit' });
const stagedArchive = path.join(staging, 'Kruemel-mac-arm64.zip');
execFileSync('/usr/bin/ditto', ['-c', '-k', '--keepParent', '--norsrc', '--noextattr', output, stagedArchive]);
await copyFile(stagedArchive, `${archive}.tmp`, constants.COPYFILE_FICLONE);
await rename(`${archive}.tmp`, archive);
await rm(staging, { recursive: true, force: true });
console.log(`Mac-App gebaut und Signatur geprüft: ${archive}`);
