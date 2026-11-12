import type { DesktopBridge, Selection } from '../shared/types.ts';
export class ShowRegion {
  private layer = document.getElementById('selection-layer')!; private area = document.getElementById('selection-area')!; private window = document.getElementById('selection-window')!;
  private request: Selection | null = null; private start: { x: number; y: number } | null = null;
  get active() { return !!this.request; }
  constructor(private bridge: DesktopBridge) {
    bridge.onSelection(value => {
      this.request = value; this.start = null; this.layer.hidden = !value; this.area.hidden = true;
      if (value) Object.assign(this.window.style, { left: `${value.bounds.x}px`, top: `${value.bounds.y}px`, width: `${value.bounds.width}px`, height: `${value.bounds.height}px` });
    });
    document.getElementById('selection-cancel')!.addEventListener('click', () => this.finish());
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && this.request) this.finish(); });
    this.layer.addEventListener('pointerdown', event => { if (!this.request || (event.target as HTMLElement).closest('button')) return; const e = event as PointerEvent; this.start = this.point(e); this.layer.setPointerCapture(e.pointerId); this.area.hidden = false; this.update(this.start); });
    this.layer.addEventListener('pointermove', event => { if (this.start) this.update(this.point(event as PointerEvent)); });
    this.layer.addEventListener('pointerup', event => {
      if (!this.request || !this.start) return; const end = this.point(event as PointerEvent), r = this.request.bounds;
      const region = { x: (Math.min(this.start.x, end.x) - r.x) / r.width, y: (Math.min(this.start.y, end.y) - r.y) / r.height, width: Math.abs(end.x - this.start.x) / r.width, height: Math.abs(end.y - this.start.y) / r.height };
      if (region.width >= .015 && region.height >= .015) this.bridge.finishSelection(this.request.id, region);
      this.start = null; if (this.layer.hasPointerCapture((event as PointerEvent).pointerId)) this.layer.releasePointerCapture((event as PointerEvent).pointerId);
    });
  }
  private point(event: PointerEvent) { const r = this.request!.bounds; return { x: Math.max(Math.max(0, r.x), Math.min(Math.min(innerWidth, r.x + r.width), event.clientX)), y: Math.max(Math.max(0, r.y), Math.min(Math.min(innerHeight, r.y + r.height), event.clientY)) }; }
  private update(end: { x: number; y: number }) { if (!this.start) return; Object.assign(this.area.style, { left: `${Math.min(this.start.x, end.x)}px`, top: `${Math.min(this.start.y, end.y)}px`, width: `${Math.abs(end.x - this.start.x)}px`, height: `${Math.abs(end.y - this.start.y)}px` }); }
  private finish() { if (this.request) this.bridge.finishSelection(this.request.id, null); }
}
