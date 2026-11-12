import type { CookieDrop, Surface, ToyKind } from '../shared/types.ts';
import { MEAL_SECONDS } from '../shared/animation.ts';

/** A draggable one-way-platform body. Its centre stays 11 px above its ledge. */
export class FallingCookie {
  readonly id: string; x: number; y: number; vx = 0; vy = 0; bounces = 0; settled = false; eating = 0; done = false; held = false; surfaceId: string | null = null;
  private previous: Surface | null = null;
  private ignoreSurfaceId:string|null=null;
  readonly kind?: ToyKind;
  get interactionDuration() { return this.kind ? 3.5 : MEAL_SECONDS; }
  constructor(drop: CookieDrop) { this.id = drop.id; this.x = drop.x; this.y = drop.y; this.kind=drop.kind;if(this.kind==='plane')this.vx=110; }
  grab() { this.held = true; this.settled = false; this.eating = 0; this.surfaceId = null; this.previous = null; this.ignoreSurfaceId=null;this.vx = this.vy = 0; }
  dragTo(x: number, y: number) { this.x = x; this.y = y; }
  release(vx = 0, vy = 0,ignoreSurfaceId:string|null=null) { this.held = false; this.vx = Math.max(-750, Math.min(750, vx)); this.vy = Math.max(-700, Math.min(700, vy)); this.bounces = 0;this.ignoreSurfaceId=ignoreSurfaceId; }
  tick(dt: number, dock: Surface, eating: boolean, paused = false, surfaces: Surface[] = [dock], boundsWidth = dock.right): boolean {
    if (paused || this.done || this.held) return false;
    dt = Math.max(0, Math.min(.1, dt));
    if (this.settled) {
      const support = surfaces.find(s => s.id === this.surfaceId);
      if (!support) { this.settled = false; this.surfaceId = null; this.previous = null; this.vy = 0; }
      else {
        if (this.previous) this.x += support.x - this.previous.x;
        this.x = Math.max(support.x + 12, Math.min(support.right - 12, this.x)); this.y = support.y - 11; this.previous = { ...support };
        if(this.kind==='mouse'&&!eating){this.x=Math.max(support.x+14,Math.min(support.right-14,this.x+Math.sin(Date.now()/1500)*dt*12));}
        if (eating) { this.eating += dt; if (this.eating >= this.interactionDuration) { this.done = true; return true; } }
        else this.eating = 0;
        return false;
      }
    }
    let left = dt;
    while (left > 0 && !this.settled) {
      const step = Math.min(left, 1 / 120), before = this.y;
      const gravity=this.kind==='plane'?220:this.kind==='frisbee'?520:920;
      this.x += this.vx * step; this.y += this.vy * step + gravity/2 * step * step; this.vy += gravity * step;
      if(this.kind==='plane')this.vy=Math.min(110,this.vy);
      if (this.x < 12 || this.x > boundsWidth - 12) { this.x = Math.max(12, Math.min(boundsWidth - 12, this.x)); this.vx *= -.55; }
      if (this.vy >= 0) {
        const support = surfaces.filter(s => s.id!==this.ignoreSurfaceId&&this.x >= s.x + 11 && this.x <= s.right - 11 && before + 11 <= s.y + .01 && this.y + 11 >= s.y).sort((a, b) => a.y - b.y)[0];
        if (support) {
          this.y = support.y - 11; this.bounces++; this.vx *= .45;
          if (this.bounces >= (this.kind==='ball'?6:3) || this.vy < 65) { this.settled = true; this.vx = this.vy = 0; this.surfaceId = support.id; this.previous = { ...support }; }
          else this.vy *= this.kind==='ball'?-.58:this.kind==='plush'?-.16:-.28;
        }
      }
      if(this.ignoreSurfaceId){const skipped=surfaces.find(s=>s.id===this.ignoreSurfaceId);if(!skipped||this.y-11>skipped.y)this.ignoreSurfaceId=null;}
      left -= step;
    }
    if (this.y > dock.y + 100) { this.x = Math.max(dock.x + 13, Math.min(dock.right - 13, this.x)); this.y = dock.y - 60; this.vx=this.vy=0;this.ignoreSurfaceId=null; }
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
