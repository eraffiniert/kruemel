import test from 'node:test';
import assert from 'node:assert/strict';
import { Motion, type MotionFlags } from '../src/core/motion.ts';
import { windowSurfaces } from '../src/core/platforms.ts';
import type { World } from '../src/shared/types.ts';
const flags: MotionFlags = { sleeping: false, focused: false, paused: false, roam: false, busy: false };
function world(): World {
  const dock = { id: 'dock', kind: 'dock' as const, x: 0, right: 900, y: 700 };
  return { bounds: { x: 0, y: 30, width: 900, height: 770 }, workArea: { x: 0, y: 30, width: 900, height: 700 }, scaleFactor: 2,
    dock, surfaces: [dock, { id: 'window:1:0', kind: 'window', x: 150, right: 500, y: 300, windowId: 1, frame: { x: 150, y: 300, width: 350, height: 400 } }],
    house: { x: 720, y: 700, surfaceId: 'dock' }, dockSource: 'accessibility', permissions: { accessibility: true, capture: false }, nativeAvailable: true, timestamp: 0 };
}
function motion() { return new Motion(world(), { height: 85, footHalfWidth: 22 }, () => .5); }
function until(m: Motion, predicate: () => boolean, limit = 2400) {
  for (let i = 0; i < limit; i++) { m.tick(1 / 120, flags); if (predicate()) return; }
  assert.fail(`Motion did not settle: ${JSON.stringify({ mode: m.mode, x: m.x, y: m.y, support: m.supportId })}`);
}
test('Walking keeps the foot exactly on its real supporting edge, even near endpoints', () => {
  const m = motion(); m.walkTo(3000);
  for (let i = 0; i < 1500; i++) { m.tick(1 / 120, flags); assert.equal(m.y, 700); assert.ok(m.x <= 878); }
  assert.equal(m.x, 878);
});
test('A jump reaches a window and a deliberate down-jump reaches the Dock', () => {
  const m = motion(); assert.equal(m.jumpTo('window:1:0', 320), true);
  until(m, () => m.supportId === 'window:1:0'); assert.equal(m.y, 300);
  assert.equal(m.jumpTo('dock', 650), true);
  until(m, () => m.supportId === 'dock'); assert.equal(m.y, 700); assert.ok(Math.abs(m.x - 650) < 1);
});
test('Dropping the held pet lands on the first supported window instead of floating or tunnelling', () => {
  const m = motion(); m.hold(); m.dragTo(300, 110); m.release();
  assert.equal(m.pose, 'fall'); until(m, () => !!m.supportId);
  assert.equal(m.supportId, 'window:1:0'); assert.equal(m.y, 300);
});
test('An attached pet follows a moved window; removal makes it fall', () => {
  const m = motion(); m.jumpTo('window:1:0', 300); until(m, () => m.supportId === 'window:1:0');
  const next = world(); next.surfaces[1] = { ...next.surfaces[1], x: 200, right: 550, y: 240 };
  m.setWorld(next); assert.equal(m.y, 240); assert.ok(Math.abs(m.x - 350) < 1);
  m.setWorld({ ...next, surfaces: [next.dock] }); assert.equal(m.supportId, null);
  until(m, () => m.supportId === 'dock'); assert.equal(m.y, 700);
});
test('Going home from a window uses a down-jump, enters the hut and can leave it', () => {
  const m = motion(); m.jumpTo('window:1:0', 300); until(m, () => m.supportId === 'window:1:0');
  m.goHome(); until(m, () => m.insideHouse); assert.equal(m.x, 720); assert.equal(m.y, 700);
  m.leaveHouse(); until(m, () => m.mode === 'idle'); assert.ok(m.x > 720); assert.equal(m.y, 700);
});
test('A climbing pet stays attached when its window moves and falls if that window closes', () => {
  const m = motion(); m.walkTo(126); until(m, () => m.mode === 'idle');
  assert.equal(m.climbTo('window:1:0'), true); until(m, () => m.pose === 'climb');
  const before = { x: m.x, y: m.y }, moved = world();
  moved.surfaces[1] = { ...moved.surfaces[1], x: 225, right: 575, y: 250, frame: { x: 225, y: 250, width: 350, height: 400 } };
  m.setWorld(moved); assert.equal(m.x, before.x + 75); assert.equal(m.y, before.y - 50);
  until(m, () => m.supportId === 'window:1:0'); assert.equal(m.y, 250);
  const closing = motion(); closing.walkTo(126); until(closing, () => closing.mode === 'idle');
  assert.equal(closing.climbTo('window:1:0'), true); until(closing, () => closing.pose === 'climb');
  const closed = world(); closed.surfaces = [closed.dock]; closing.setWorld(closed);
  assert.equal(closing.mode, 'fall'); assert.equal(closing.pose, 'fall');
  until(closing, () => closing.supportId === 'dock'); assert.equal(closing.y, 700);
});
test('Visible ledges exclude occluded windows and windows without headroom', () => {
  const windows = [
    { id: 1, pid: 1, app: 'Front', bundle: 'test.front', frame: { x: 300, y: 120, width: 300, height: 400 } },
    { id: 2, pid: 2, app: 'Behind', bundle: 'test.behind', frame: { x: 100, y: 250, width: 700, height: 400 } },
    { id: 3, pid: 3, app: 'Maximized', bundle: 'test.max', frame: { x: 0, y: 30, width: 900, height: 700 } },
  ];
  const surfaces = windowSurfaces(windows, { x: 0, y: 30, width: 900, height: 770 }, 75, 20);
  assert.equal(surfaces.filter(s => s.windowId === 2).length, 2);
  assert.ok(!surfaces.some(s => s.windowId === 3));
  assert.ok(surfaces.filter(s => s.windowId === 2).every(s => s.right <= 300 || s.x >= 600));
});
