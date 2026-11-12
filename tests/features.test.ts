import test from 'node:test';
import assert from 'node:assert/strict';
import { characterGrid, FOOT_BASELINE, houseGrid, sleepingFaceGrid } from '../src/shared/art.ts';
import { applyCommand, awardXp, createState, levelInfo, maybeSpeak, restoreState, sanitizeSettings } from '../src/core/state.ts';
import { isAllowedApp, mayCapture } from '../src/core/privacy.ts';
import { CatchGame } from '../src/core/catch-game.ts';
import { parseContext, imageChanged } from '../src/core/personality.ts';
import { createWorld } from '../src/core/platforms.ts';
import type { NativeFrame, Pose } from '../src/shared/types.ts';

test('Every grounded animation keeps its lowest visible pixel on the foot baseline, with every hat and life stage', () => {
  const poses: Pose[] = ['idle', 'walk', 'run', 'happy', 'eat', 'sulk', 'land', 'wave', 'dance', 'stretch', 'roll', 'sneeze', 'look', 'think', 'yawn', 'proud', 'sit'];
  for (const stage of [0, 1, 2]) for (const hat of ['leaf', 'cowboy', 'beanie', 'crown', 'none'] as const) for (const pose of poses) for (let frame = 0; frame < 4; frame++) {
    const grid = characterGrid(pose, frame, { palette: 'biscuit', hat, stage });
    const bottom = Math.max(...grid.flatMap((row, y) => row.some(Boolean) ? [y] : []));
    assert.equal(grid.length, 48); assert.ok(grid.every(row => row.length === 48));
    assert.equal(bottom, FOOT_BASELINE - 1, `${stage}/${hat}/${pose}/${frame}`);
  }
});
test('The hut has a solid foundation; the sleeping face has a transparent background', () => {
  for (const color of ['terracotta', 'sage', 'blue'] as const) {
    const grid = houseGrid(color); assert.equal(grid.length, 56); assert.ok(grid[55].some(Boolean));
    const front = houseGrid(color, true, true); assert.ok(front[55].some(Boolean));
  }
  const face = sleepingFaceGrid({ palette: 'mint', hat: 'cowboy', stage: 2 });
  assert.equal(face[0][0], null); assert.ok(face.flat().filter(Boolean).length > 100);
});
test('Old care survives migration and all AI access starts off for a v1 save', () => {
  const migrated = restoreState({ version: 1, fullness: 62, joy: 51, energy: 90, meals: 9, games: 4, sleeping: false }, 1000);
  assert.equal(migrated.fullness, 62); assert.equal(migrated.meals, 9); assert.equal(migrated.version, 4);
  assert.equal(migrated.settings.aiEnabled, false); assert.equal(migrated.settings.screenEnabled, false); assert.deepEqual(migrated.settings.allowedApps, []);
});
test('Care awards experience with a cooldown; both evolutions are reachable and saves retain them', () => {
  const a = awardXp(createState(0), 'pet', 3, 1000, 90_000);
  const spammed = awardXp(a, 'pet', 3, 1001, 90_000); assert.equal(spammed.xp, a.xp);
  const evolved = awardXp({ ...createState(0), xp: 239 }, 'game', 10, 1000, 0);
  assert.equal(levelInfo(evolved.xp).stage, 1); assert.equal(evolved.reaction?.kind, 'evolve');
  const grown = awardXp({ ...evolved, xp: 1044 }, 'game', 20, 2000, 0);
  assert.equal(levelInfo(grown.xp).stage, 2); assert.equal(levelInfo(restoreState(grown, 5000).xp).stage, 2);
});
test('Wishes have a real answer path and a focus mode never starts automatic chatter', () => {
  const hungry = { ...createState(0), fullness: 15 };
  const wish = maybeSpeak(hungry, 1_000_000); assert.equal(wish.reaction?.wish, 'food');
  const fed = applyCommand(wish, 'feed', 1_000_100); assert.ok(fed.fullness > wish.fullness);
  assert.equal(maybeSpeak(fed, 1_000_500).reaction?.kind, fed.reaction?.kind);
  const focused = { ...hungry, focused: true }; assert.equal(maybeSpeak(focused, 2_000_000), focused);
});
test('Screen capture requires every opt-in gate, including exceptions; manual requests cannot bypass a locked screen', () => {
  const defaults = createState().settings;
  const flags = { permission: true, allowed: true, locked: false, suspended: false, paused: false, focused: false, sleeping: false, manual: false };
  assert.equal(mayCapture(defaults, flags), false);
  const enabled = { ...defaults, aiEnabled: true, screenEnabled: true, screenMode: 'selected' as const, allowedApps: ['com.example.editor'] };
  assert.equal(mayCapture(enabled, flags), true);
  for (const key of ['permission', 'allowed'] as const) assert.equal(mayCapture(enabled, { ...flags, [key]: false }), false);
  for (const key of ['locked', 'suspended', 'paused', 'focused', 'sleeping'] as const) assert.equal(mayCapture(enabled, { ...flags, [key]: true }), false);
  assert.equal(mayCapture(enabled, { ...flags, locked: true, manual: true }), false);
  assert.equal(isAllowedApp(enabled, 'com.example.editor'), true); assert.equal(isAllowedApp({...enabled,excludedApps:['com.example.browser']}, 'com.example.browser'), false);
  assert.equal(isAllowedApp({ ...enabled, allowedApps: ['com.dashlane.app'] }, 'com.dashlane.app'), false);
  const off = sanitizeSettings({ aiEnabled: false }, enabled); assert.equal(off.screenEnabled, false);
});
test('Only bounded, known wardrobe settings and valid context replies are accepted', () => {
  const settings = sanitizeSettings({ hat: 'execute', size: 500, palette: '<script>', excludedApps: ['com.example.private','com.example.private','../secret'], allowedApps: ['com.example.editor', 'com.example.editor', '../secret'] });
  assert.equal(settings.hat, 'leaf'); assert.equal(settings.size, 1.3); assert.equal(settings.palette, 'biscuit'); assert.deepEqual(settings.allowedApps, []); assert.deepEqual(settings.excludedApps,['com.example.private']);
  assert.equal(parseContext({ category: 'hack', description: 'x', comment: 'x', confidence: 1 }), null);
  assert.equal(parseContext({ category: 'coding', description: 'editor', comment: '<b>Ich zähle Klammern.</b>', confidence: 3 })?.comment, 'Ich zähle Klammern.');
  const fingerprint = btoa(String.fromCharCode(...Array(256).fill(120))); assert.equal(imageChanged(fingerprint, fingerprint), false);
});
test('The real minigame scores caught cookies, penalizes peppers and ends after its clock', () => {
  const game = new CatchGame(600, 370, () => .5); game.start();
  game.objects.push({ id: 1000, x: game.playerX, y: 300, speed: 200, kind: 'cookie' }); game.tick(.04); assert.equal(game.score, 1);
  game.objects.push({ id: 1001, x: game.playerX, y: 300, speed: 200, kind: 'pepper' }); game.tick(.04); assert.equal(game.lives, 2);
  let ended = false; for (let i = 0; i < 700 && game.running; i++) if (game.tick(.04).some(event => event.kind === 'end')) ended = true;
  assert.equal(ended, true); assert.equal(game.running, false); assert.deepEqual(game.tick(.04), []);
});
test('A vertical or hidden Dock cannot accidentally create a floating horizontal home', () => {
  const native: NativeFrame = { screens: [], windows: [], dock: { source: 'accessibility', orientation: 'left', frame: { x: 0, y: 200, width: 70, height: 500 } }, activeApp: { name: '', bundle: '' }, permissions: { accessibility: true, capture: false }, timestamp: 0 };
  const world = createWorld({ x: 0, y: 30, width: 900, height: 770 }, { x: 70, y: 30, width: 830, height: 770 }, 2, native, { bodyHeight: 90, footHalfWidth: 25, windows: true, housePosition: .75 });
  assert.ok(world.dock.y > 700); assert.equal(world.dock.kind, 'edge'); assert.equal(world.house.y, world.dock.y);
});
