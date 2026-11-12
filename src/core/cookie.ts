import type { CookieDrop, Surface } from '../shared/types.ts';

export class FallingCookie {
  readonly id: string; x: number; y: number; vy = 0; bounces = 0; settled = false; eating = 0; done = false;
  constructor(drop: CookieDrop) { this.id = drop.id; this.x = drop.x; this.y = drop.y; }
  tick(dt: number, dock: Surface, eating: boolean, paused = false): boolean {
    if (paused || this.done) return false;
    dt = Math.max(0, Math.min(.1, dt)); this.x = Math.max(dock.x + 13, Math.min(dock.right - 13, this.x));
    const floor = dock.y - 11;
    if (!this.settled) {
      this.y += this.vy * dt + 460 * dt * dt; this.vy += 920 * dt;
      if (this.y >= floor && this.vy > 0) {
        this.y = floor; this.bounces++;
        if (this.bounces >= 3 || this.vy < 65) { this.settled = true; this.vy = 0; } else this.vy *= -.28;
      }
    } else {
      this.y = floor;
      if (eating) { this.eating += dt; if (this.eating >= 1.6) { this.done = true; return true; } }
    }
    return false;
  }
}
export function cookiePosition(dock: Surface, houseX: number, houseSize: number, random = Math.random): number {
  const margin = 35, clearance = 80 * houseSize + margin;
  const spans = [[dock.x + margin, houseX - clearance], [houseX + clearance, dock.right - margin]].filter(([a, b]) => b > a + 8);
  if (!spans.length) return Math.max(dock.x + margin, Math.min(dock.right - margin, houseX - clearance));
  const length = spans.reduce((sum, [a, b]) => sum + b - a, 0); let cursor = random() * length;
  for (const [a, b] of spans) { if (cursor <= b - a) return a + cursor; cursor -= b - a; }
  return spans.at(-1)![1];
}
