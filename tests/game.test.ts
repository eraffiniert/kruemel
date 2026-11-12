import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceState, applyCommand, createState, finishGame, restoreState, stateLabel } from '../src/core/state.ts';
import { contains, validRegion } from '../src/shared/geometry.ts';
import { pixelGrid } from '../src/shared/pixels.ts';

test('Care survives saving and reopening, without charging offline time', () => {
  const initial = createState(1_000);
  const fed = applyCommand(initial, 'feed', 2_000);
  const played = finishGame(fed, 12, 30_000);
  const loaded = restoreState(JSON.parse(JSON.stringify(played)), 7 * 86_400_000);
  assert.equal(loaded.fullness, played.fullness);
  assert.equal(loaded.games, 1);
  assert.equal(loaded.meals, 1);
  assert.equal(loaded.reaction, null);
  assert.equal(loaded.updatedAt, 7 * 86_400_000);
});

test('Sleep restores energy over repeated real ticks and waking resumes activity', () => {
  let state = applyCommand({ ...createState(0), energy: 10 }, 'sleep', 0);
  for (let minute = 1; minute <= 120; minute++) state = advanceState(state, minute * 60_000);
  assert.ok(state.energy > 75 && state.energy <= 100);
  assert.ok(state.fullness > 70);
  const awake = applyCommand(state, 'wake', state.updatedAt);
  assert.equal(awake.sleeping, false);
  assert.notEqual(stateLabel(awake), 'Im Traumland');
});

test('Pausing freezes needs and a later resume never creates a time penalty', () => {
  const initial = createState(1_000);
  const paused = applyCommand(initial, 'pause', 1_000);
  const later = advanceState(paused, 2 * 86_400_000);
  assert.equal(later.fullness, initial.fullness);
  assert.equal(later.energy, initial.energy);
  const resumed = applyCommand(later, 'resume', later.updatedAt);
  assert.equal(resumed.paused, false);
  assert.equal(resumed.fullness, initial.fullness);
});

test('A clock jump or machine suspend cannot empty needs in a single tick', () => {
  const initial = createState(0);
  const resumed = advanceState(initial, 10 * 86_400_000);
  assert.ok(initial.fullness - resumed.fullness < 1);
  assert.ok(initial.energy - resumed.energy < 1);
  const backward = advanceState(initial, -10_000);
  assert.equal(backward.energy, initial.energy);
});

test('Corrupt or manipulated saves are repaired and unknown fields are discarded', () => {
  const restored = restoreState({ version: 1, fullness: -50, energy: Infinity, joy: 200, games: -8, sleeping: 'yes', createdAt: Infinity, execute: 'something' }, 100);
  assert.equal(restored.fullness, 0);
  assert.equal(restored.joy, 100);
  assert.ok(Number.isFinite(restored.energy));
  assert.equal(restored.games, 0);
  assert.equal(restored.sleeping, false);
  assert.equal('execute' in restored, false);
  assert.equal(restoreState(null, 100).version, 4);
});

test('Stroking a sleeping pet preserves sleep; food wakes it; focus can be toggled', () => {
  const sleeping = applyCommand(createState(0), 'sleep', 0);
  const petted = applyCommand(sleeping, 'pet', 100);
  assert.equal(petted.sleeping, true);
  assert.ok(petted.affection > sleeping.affection);
  assert.equal(applyCommand(petted, 'feed', 200).sleeping, false);
  const focused = applyCommand(petted, 'focus', 300);
  assert.equal(focused.focused, true);
  assert.equal(applyCommand(focused, 'focus', 400).focused, false);
});

test('Only a bounded pet hit region may capture desktop clicks', () => {
  const bounds = { x: 0, y: 0, width: 1512, height: 982 };
  assert.equal(validRegion({ x: 100, y: 700, width: 84, height: 81, held: false }, bounds), true);
  assert.equal(validRegion({ ...bounds, held: true }, bounds), false);
  assert.equal(validRegion({ x: NaN, y: 0, width: 80, height: 80, held: false }, bounds), false);
  const pet = { x: 100, y: 700, width: 84, height: 81 };
  assert.equal(contains(pet, 110, 710), true);
  assert.equal(contains(pet, 99, 710), false);
  assert.equal(contains(pet, 184, 710), false);
  assert.equal(contains(pet, 110, 781), false);
});

test('Every animation frame retains a transparent background and a finite pixel grid', () => {
  for (const pose of ['idle', 'walk', 'happy', 'eat', 'sleep', 'held', 'sulk', 'jump'] as const) {
    for (let frame = 0; frame < 4; frame++) {
      const pixels = pixelGrid(pose, frame);
      assert.equal(pixels.length, 32);
      assert.ok(pixels.every(row => row.length === 32));
      assert.equal(pixels[0][0], null);
      assert.ok(pixels.flat().filter(Boolean).length > 150);
    }
  }
});
