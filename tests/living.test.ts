import test from 'node:test';
import assert from 'node:assert/strict';
import { clockStatus, greetAfterWake, keepAwake, reconcileClock } from '../src/core/clock.ts';
import { createState, restoreState, sanitizeSettings } from '../src/core/state.ts';
import { emptyMemory, forgetMemory, memoryPrompt, observeScene, rememberUser, restoreMemory } from '../src/core/memory.ts';
import { defaultHouse, FURNITURE, RoomLife, sanitizeHouse, ROOM_WIDTH, ROOM_HEIGHT } from '../src/core/house.ts';
import { MEAL_SECONDS } from '../src/shared/animation.ts';
import { cookiePosition, FallingCookie } from '../src/core/cookie.ts';
import { Gaze, normalizedRegion, parseScene, sceneAttention } from '../src/core/attention.ts';
import { lookingGrid } from '../src/shared/looking.ts';
import { FOOT_BASELINE } from '../src/shared/art.ts';
import { furnitureGrid, roomGrid } from '../src/shared/interior-art.ts';
import { Motion } from '../src/core/motion.ts';
import type { HatName, LookDirection, ScreenScene, World } from '../src/shared/types.ts';

const at = (hour: number, minute = 0) => new Date(2026, 10, 12, hour, minute).getTime();
const scene = (subject: ScreenScene['subject'] = 'code'): ScreenScene => ({ category: 'coding', subject,...(subject==='error'||subject==='success'?{statusEvidence:subject}:{}), description: 'A deliberately private name@example.com is never persisted as a screen memory.', focus: { x: 750, y: 300, label: 'Code' }, confidence: .9, emotion: 'curious', intent: 'approach', comment: 'Ich zähle die Klammern.' });
test('Local clock crosses midnight, respects exact bedtime/morning and a temporary awake override', () => {
  const state = createState(at(22));
  for (const hour of [23, 0, 6]) assert.equal(clockStatus(state.settings, 0, at(hour)).sleeping, true);
  for (const hour of [7, 12, 22]) assert.equal(clockStatus(state.settings, 0, at(hour)).sleeping, false);
  const night = reconcileClock(state, at(23)); assert.equal(night.event, 'sleep'); assert.equal(night.state.sleeping, true);
  assert.equal(reconcileClock(night.state, at(23, 1)).event, null);
  const morning = reconcileClock(night.state, at(7)); assert.equal(morning.event, 'wake'); assert.equal(morning.state.sleeping, false);
  const override = keepAwake(night.state, 3_600_000, at(0)); assert.equal(reconcileClock(override, at(0, 30)).event, null); assert.equal(reconcileClock(override, at(1, 1)).event, 'sleep');
  assert.equal(reconcileClock({ ...state, sleeping: true }, at(12)).state.sleeping, true, 'Manual daytime naps are preserved');
  assert.equal(clockStatus({ ...state.settings, sleepTime: 600, wakeTime: 600 }, 0, at(12)).sleeping, false);
});
test('Computer wake greets once, allows a short nighttime hello and then resumes the night schedule', () => {
  const initial = { ...createState(at(0)), sleeping: true };
  const wake = greetAfterWake(initial, at(1)); assert.equal(wake.greet, true); assert.equal(wake.state.sleeping, false);
  assert.equal(greetAfterWake(wake.state, at(1) + 1000).greet, false);
  assert.equal(reconcileClock(wake.state, at(1) + 60_000).state.sleeping, false);
  assert.equal(reconcileClock(wake.state, at(1) + 91_000).event, 'sleep');
  assert.equal(greetAfterWake({ ...initial, paused: true }, at(1)).greet, false);
});
test('Explicit preferences, shared discoveries and learned interests survive reopening without storing screen text', () => {
  let state = rememberUser(createState(0), 'Merke dir, ich mag Katzen und lerne Italienisch.', 1000);
  assert.match(memoryPrompt(state), /Italienisch/);
  for (const time of [2000, 650_000, 1_300_000]) state = observeScene(state, scene('animal'), 'example.editor', time).state;
  assert.ok(state.memory.souvenirs.includes('cat'));
  assert.equal(state.memory.records.find(m => m.kind === 'observation')?.count, 3);
  assert.ok(state.memory.records.every(record => !record.text.includes('name@example.com')));
  const restored = restoreState(JSON.parse(JSON.stringify(state)), 1_400_000); assert.deepEqual(restored.memory, state.memory);
  const frozen = { ...restored, settings: { ...restored.settings, memoryEnabled: false } };
  assert.equal(observeScene(frozen, scene(), 'example.editor', 300_000).state, frozen);
  assert.equal(rememberUser(frozen, 'Merke dir, ich mag Tee.', 300_000), frozen);
  const cleared=rememberUser(restored,'Vergiss bitte alle Erinnerungen.',1_500_000);assert.deepEqual(cleared.memory.records,[]);assert.equal(cleared.memory.contextSince,1_500_000);assert.deepEqual(cleared.life.album,[]);
});
test('A visible error followed by success becomes a shared event rather than two unrelated captions', () => {
  let state = observeScene(createState(0), scene('error'), 'example.editor', 1000).state;
  const next = observeScene(state, scene('success'), 'example.editor', 60_000);
  assert.match(next.transition, /Fortschritt/); assert.ok(next.state.memory.records.some(m => m.kind === 'shared'));
  state = next.state; assert.equal(observeScene(state, scene('code'), 'example.other', 70_000).transition, '');
  assert.equal(restoreMemory({ records: [{ kind: 'preference', text: '<script>x</script>', at: Infinity }], interests: { code: 10000, hack: 4 }, souvenirs: ['cat', 'execute'] }, 100).interests.code, 100);
  const codeWithError = { ...scene('code'), description: 'Build failed due to syntax error.' };
  const first = observeScene(createState(0), codeWithError, 'example.editor', 1000).state;
  const fixed = observeScene(first, { ...scene('code'), description: 'Build successful, no errors.' }, 'example.editor', 2000);
  assert.equal(fixed.transition, '', 'A model-written build caption without text evidence cannot establish a real failure or success');
  assert.equal(first.memory.records.at(-1)?.subject,'code');
});
test('House edits preserve a bed, clamp furniture to its room and retain independent house sizing', () => {
  const house = sanitizeHouse({ wallpaper: 'night', floor: 'walnut', furniture: [{ id: 'plant', kind: 'plant', x: -500, y: 900, variant: 100 }, { id: 'x', kind: 'execute', x: 0, y: 0, variant: 0 }] });
  assert.ok(house.furniture.some(item => item.kind === 'bed')); assert.equal(house.furniture.length, 2);
  const plant = house.furniture.find(item => item.kind === 'plant')!; assert.ok(plant.x > 0 && plant.y <= ROOM_HEIGHT-6); assert.equal(plant.variant, 2);
  const settings = sanitizeSettings({ houseSize: 1.5, size: .75, visionInterval: -100, commentInterval: 10000 });
  assert.equal(settings.houseSize, 1.5); assert.equal(settings.size, .75); assert.equal(settings.visionInterval, 8); assert.equal(settings.commentInterval, 900);
  const state = createState(0); state.house = house; state.settings = settings; assert.deepEqual(restoreState(state, 100).house, house);
  assert.equal(restoreState({ version: 2, xp: 123, settings: { talkativeness: 'quiet' } }, 100).settings.commentInterval, 900);
});
test('Indoor life walks to the actual bed before sleeping, wakes indoors, and stays within the room', () => {
  const life = new RoomLife(() => .2), house = defaultHouse(); life.enter(120);
  life.tick(.1, house, true, false); assert.equal(life.resting, false);
  for (let i = 0; i < 100; i++) life.tick(.1, house, true, false);
  assert.equal(life.resting, true); assert.ok(Math.abs(life.x - (house.furniture[0].x - 8 * (house.furnitureScale ?? .8))) < .5);
  life.tick(.1, house, false, false); assert.equal(life.resting, false);
  for (let i = 0; i < 2000; i++) { life.tick(.1, house, false, false); assert.ok(life.x >= 15 && life.x <= ROOM_WIDTH-15); }
  const x = life.x; life.tick(.1, house, false, true); assert.equal(life.x, x);
});
test('A dropped cookie bounces onto the Dock and only completes after real eating time', () => {
  const dock = { id: 'dock', kind: 'dock' as const, x: 0, right: 1000, y: 700 };
  const cookie = new FallingCookie({ id: 'test', x: 300, y: 450, at: 0 });
  for (let i = 0; i < 240; i++) assert.equal(cookie.tick(1 / 120, dock, false), false);
  assert.equal(cookie.settled, true); assert.equal(cookie.y, 689); assert.equal(cookie.done, false);
  for (let i = 0; i < 100; i++) cookie.tick(1 / 120, dock, true, true); assert.equal(cookie.eating, 0);
  let ate = false; for (let i = 0; i < Math.ceil((MEAL_SECONDS+.1)*120); i++) ate = cookie.tick(1 / 120, dock, true) || ate;
  assert.equal(ate, true); assert.equal(cookie.done, true);
  for (const r of [0, .3, .6, .999]) assert.ok(Math.abs(cookiePosition(dock, 700, 1.5, () => r) - 700) > 140);
});
test('Purposeful food travel can finish despite a speech bubble, without forcing the resident out when the view closes', () => {
  const dock = { id: 'dock', kind: 'dock' as const, x: 0, right: 900, y: 700 };
  const world: World = { bounds: { x: 0, y: 0, width: 900, height: 800 }, workArea: { x: 0, y: 0, width: 900, height: 700 }, scaleFactor: 2, dock, surfaces: [dock], house: { x: 700, y: 700, surfaceId: 'dock' }, dockSource: 'window', permissions: { accessibility: true, capture: false }, nativeAvailable: true, timestamp: 0 };
  const m = new Motion(world, { height: 90, footHalfWidth: 22 }, () => .5); m.restoreInside();
  m.tick(.1, { sleeping: false, focused: false, paused: false, roam: false, busy: false, keepInside: true }); assert.equal(m.insideHouse, true);
  m.travelTo('dock', 250);
  for (let i = 0; i < 1500; i++) m.tick(1 / 120, { sleeping: false, focused: false, paused: false, roam: false, busy: true });
  assert.ok(Math.abs(m.x - 250) < 1); assert.equal(m.y, 700); assert.equal(m.insideHouse, false);
});
test('Model gaze maps the chosen crop into screen coordinates and rejects malformed selections', () => {
  const parsed = parseScene(scene())!; const a = sceneAttention(parsed, 4, { x: 200, y: 100, width: 800, height: 600 }, { x: .2, y: .1, width: .4, height: .5 }, 100);
  assert.equal(a.point.x, 600); assert.equal(a.point.y, 250); assert.equal(a.fromModel, true);
  assert.equal(normalizedRegion({ x: 0, y: 0, width: 2, height: 1 }), null);
  assert.equal(normalizedRegion({ x: 0, y: 0, width: .001, height: .5 }), null);
  assert.equal(parseScene({ ...scene(), confidence: NaN }), null);
  assert.equal(parseScene({ ...scene(), intent: 'run-shell-code' })?.intent, 'watch');
  const gaze = new Gaze(); gaze.observe({ ...a, point: { x: 500, y: 100 }, until: 5000 });
  const first = gaze.sample(.01, 500, 700, 100, true, 200); assert.equal(first.direction, 'front');
  let last = first; for (let i = 0; i < 50; i++) last = gaze.sample(.01, 500, 700, 100, true, 200 + i * 10); assert.equal(last.direction, 'back');
  gaze.greet(1000, 2000); for (let i = 0; i < 50; i++) last = gaze.sample(.01, 500, 700, 100, true, 1000 + i * 10); assert.equal(last.direction, 'front');
});
test('All four body views preserve grounded feet and every furniture drawing remains an original finite pixel grid', () => {
  for (const direction of ['front', 'quarter', 'side', 'back'] as LookDirection[]) for (const hat of ['none', 'cowboy', 'crown', 'leaf', 'beanie'] as HatName[]) for (let stage = 0; stage < 3; stage++) for (let frame = 0; frame < 4; frame++) {
    const grid = lookingGrid('walk', frame, { palette: 'biscuit', hat, stage }, direction, 1, -1);
    assert.equal(Math.max(...grid.flatMap((row, y) => row.some(Boolean) ? [y] : [])), FOOT_BASELINE - 1);
  }
  for (const info of FURNITURE) for (let variant = 0; variant < 3; variant++) {
    const grid = furnitureGrid(info.kind, variant, 1, true, 23, 45); assert.equal(grid.length, info.height); assert.ok(grid.some(row => row.some(Boolean))); assert.ok(grid.every(row => row.length === info.width));
  }
  assert.ok(roomGrid(defaultHouse(), true).at(-1)!.every(Boolean));
});

test('Perching rests the seated body on the platform while its legs dangle below it', () => {
  for (const direction of ['front', 'quarter', 'side', 'back'] as LookDirection[]) for (let frame = 0; frame < 4; frame++) {
    const grid = lookingGrid('perch', frame, { palette: 'mint', hat: 'cowboy', stage: 1 }, direction);
    assert.ok(grid[FOOT_BASELINE - 1].filter(Boolean).length >= 4, 'Seated body touches the support plane');
    assert.ok(grid.slice(FOOT_BASELINE).some(row => row.some(Boolean)), 'Legs extend below the actual edge');
  }
});
test('A resident can choose another stay indoors, and leaving a larger hut clears its facade', () => {
  const dock = { id: 'dock', kind: 'dock' as const, x: 0, right: 1000, y: 700 };
  const world: World = { bounds: { x: 0, y: 0, width: 1000, height: 800 }, workArea: { x: 0, y: 0, width: 1000, height: 700 }, scaleFactor: 2, dock, surfaces: [dock], house: { x: 700, y: 700, surfaceId: 'dock', scale: 1.5 }, dockSource: 'window', permissions: { accessibility: true, capture: false }, nativeAvailable: true, timestamp: 0 };
  const flags = { sleeping: false, focused: false, paused: false, roam: false, busy: false };
  const cozy = new Motion(world, { height: 90, footHalfWidth: 22 }, () => .9); cozy.restoreInside();
  for (let i = 0; i < 1000; i++) cozy.tick(.1, flags); assert.equal(cozy.insideHouse, true);
  const explorer = new Motion(world, { height: 90, footHalfWidth: 22 }, () => .1); explorer.restoreInside();
  for (let i = 0; i < 600; i++) explorer.tick(.1, flags); assert.equal(explorer.insideHouse, false); assert.ok(Math.abs(explorer.x - world.house.x) > 130); assert.equal(explorer.y, 700);
});
