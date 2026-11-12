import type { NativeFrame, Rect, Surface, World } from '../shared/types.ts';

export function subtractIntervals(intervals: [number, number][], from: number, to: number): [number, number][] {
  if (to <= from) return intervals;
  return intervals.flatMap(([left, right]): [number, number][] => {
    if (to <= left || from >= right) return [[left, right]];
    const result: [number, number][] = [];
    if (from > left) result.push([left, Math.min(from, right)]);
    if (to < right) result.push([Math.max(to, left), right]);
    return result;
  });
}
export function windowSurfaces(windows: NativeFrame['windows'], viewport: Rect, bodyHeight: number, footHalfWidth: number): Surface[] {
  const surfaces: Surface[] = [];
  for (let index = 0; index < windows.length; index++) {
    const window = windows[index], r = window.frame;
    const y = r.y - viewport.y;
    // A maximized window has no headroom. Walking on its off-screen top would
    // hide the pet, so that edge is deliberately not a standing surface.
    if (y < bodyHeight + 10 || y > viewport.height - 15) continue;
    let intervals: [number, number][] = [[Math.max(viewport.x, r.x), Math.min(viewport.x + viewport.width, r.x + r.width)]];
    for (let front = 0; front < index; front++) {
      const obstacle = windows[front].frame;
      if (obstacle.y <= r.y + 2 && obstacle.y + obstacle.height > r.y - 2) intervals = subtractIntervals(intervals, obstacle.x, obstacle.x + obstacle.width);
    }
    intervals.forEach(([left, right], segment) => {
      if (right - left < footHalfWidth * 2 + 12) return;
      surfaces.push({ id: `window:${window.id}:${segment}`, kind: 'window', x: left - viewport.x, right: right - viewport.x, y,
        windowId: window.id, app: window.app, frame: { x: r.x - viewport.x, y, width: r.width, height: r.height } });
    });
  }
  return surfaces;
}
export function createWorld(viewport: Rect, workArea: Rect, scaleFactor: number, native: NativeFrame | null, options: { bodyHeight: number; footHalfWidth: number; windows: boolean; housePosition: number; houseSize?: number }): World {
  const frame = native?.dock?.frame;
  const exact = native?.dock && ['accessibility', 'window'].includes(native.dock.source) && native.dock.orientation === 'bottom';
  const validDock = exact && frame && frame.width >= 200 && frame.height < 250;
  const rawY = native?.dock?.orientation === 'bottom' && frame ? frame.y : workArea.y + workArea.height;
  const dockY = Math.min(viewport.height - 4, Math.max(options.bodyHeight + 10, rawY - viewport.y));
  const dock: Surface = {
    id: 'dock', kind: validDock ? 'dock' : 'edge',
    x: validDock ? Math.max(0, frame.x - viewport.x) : 0,
    right: validDock ? Math.min(viewport.width, frame.x + frame.width - viewport.x) : viewport.width,
    y: dockY,
  };
  const houseMargin = Math.min((dock.right - dock.x) / 2, 84 * (options.houseSize ?? 1) + 8);
  const houseX = Math.max(dock.x + houseMargin, Math.min(dock.right - houseMargin, dock.x + (dock.right - dock.x) * options.housePosition));
  return {
    bounds: viewport, workArea, scaleFactor,
    surfaces: [dock, ...(options.windows && native ? windowSurfaces(native.windows, viewport, options.bodyHeight, options.footHalfWidth) : [])],
    dock, house: { x: houseX, y: dock.y, surfaceId: dock.id, scale: options.houseSize ?? 1 }, dockSource: native?.dock?.source ?? 'reserved',
    permissions: native?.permissions ?? { accessibility: false, capture: false }, nativeAvailable: !!native?.screens.length,
    timestamp: Date.now(),
  };
}
