import { appSurfaces } from './app-platforms.ts';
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
export function createWorld(viewport: Rect, workArea: Rect, scaleFactor: number, native: NativeFrame | null, options: { bodyHeight: number; footHalfWidth: number; windows: boolean; insideApps?:boolean; housePosition: number; houseSize?: number; dockAnchor?: Rect | null }): World {
  const frame = options.dockAnchor ?? native?.dock?.frame;
  const overlaps = frame && frame.x < viewport.x + viewport.width && frame.x + frame.width > viewport.x && frame.y >= viewport.y && frame.y < viewport.y + viewport.height;
  const exact = native?.dock && overlaps && ['accessibility', 'window'].includes(native.dock.source) && native.dock.orientation === 'bottom';
  const validDock = exact && frame && frame.width >= 200 && frame.height < 250;
  const dockElsewhere = !!native?.dock && ['accessibility','window'].includes(native.dock.source) && !overlaps;
  const reserved = dockElsewhere ? 0 : viewport.y + viewport.height - workArea.y - workArea.height;
  const rawY = validDock && frame ? frame.y : reserved > 12 && native?.dock?.orientation === 'bottom' ? workArea.y + workArea.height : viewport.y + viewport.height;
  const dockY = Math.min(viewport.height, Math.max(options.bodyHeight + 10, rawY - viewport.y));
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
    surfaces: [dock, ...(options.windows && native ? windowSurfaces(native.windows, viewport, options.bodyHeight, options.footHalfWidth) : []),...(options.windows&&options.insideApps&&native?.permissions.accessibility?appSurfaces(native.appLayout,native.windows,viewport,options.bodyHeight,options.footHalfWidth):[])],
    dock, house: { x: houseX, y: dock.y, surfaceId: dock.id, scale: options.houseSize ?? 1 }, dockSource: !validDock && reserved <= 12 ? 'screen' : native?.dock?.source ?? 'reserved',
    permissions: native?.permissions ?? { accessibility: false, capture: false }, nativeAvailable: !!native?.screens.length,
    timestamp: Date.now(),
    windows: native?.windows.map(w => ({ ...w, frame: { ...w.frame, x: w.frame.x - viewport.x, y: w.frame.y - viewport.y } })) ?? [],
    hangEdges: options.windows && native ? windowUndersides(native.windows, viewport, options.bodyHeight, options.footHalfWidth) : [],
  };
}
export function windowUndersides(windows: NativeFrame['windows'], viewport: Rect, bodyHeight: number, halfWidth: number): Surface[] {
  const result: Surface[] = [];
  windows.forEach((window,index) => {
    const r=window.frame,bottom=r.y+r.height,y=bottom-viewport.y;
    if(y<10||y+bodyHeight>viewport.height-4)return;
    let spans:[number,number][]=[[Math.max(viewport.x,r.x),Math.min(viewport.x+viewport.width,r.x+r.width)]];
    for(let i=0;i<index;i++){const front=windows[i].frame;if(front.y<bottom+bodyHeight&&front.y+front.height>bottom-2)spans=subtractIntervals(spans,front.x,front.x+front.width);}
    spans.forEach(([left,right],segment)=>{if(right-left>halfWidth*2+12)result.push({id:`under:${window.id}:${segment}`,kind:'edge',x:left-viewport.x,right:right-viewport.x,y,windowId:window.id,app:window.app,frame:{...r,x:r.x-viewport.x,y:r.y-viewport.y}});});
  });return result;
}

/** The Dock's AX bounding box expands under the pointer. Its home attachment
 * must remain on the unzoomed rail, until display/work-area/orientation changes. */
export class DockAnchor {
  private key = ''; private anchor: Rect | null = null;
  frame(native: NativeFrame | null, viewport: Rect, workArea: Rect): Rect | null {
    const dock = native?.dock;
    if (!dock || dock.orientation !== 'bottom' || !['accessibility', 'window'].includes(dock.source) || dock.frame.x >= viewport.x + viewport.width || dock.frame.x + dock.frame.width <= viewport.x || dock.frame.y < viewport.y || dock.frame.y >= viewport.y + viewport.height) { this.key = ''; this.anchor = null; return null; }
    const key = `${viewport.x}:${viewport.y}:${viewport.width}:${viewport.height}:${workArea.x}:${workArea.y}:${workArea.width}:${workArea.height}:${dock.orientation}:${dock.source}`;
    if (key !== this.key) {
      const reserved = viewport.y + viewport.height - workArea.y - workArea.height;
      this.anchor = { ...dock.frame, y: reserved > 12 ? workArea.y + workArea.height : dock.frame.y };
      this.key = key;
    }
    return this.anchor;
  }
}
