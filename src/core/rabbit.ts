import type { RabbitState } from '../shared/types.ts';
const cap = (v: number) => Math.max(0, Math.min(100, v));
export const createRabbit = (): RabbitState => ({ name: 'Möhrchen', hunger: 78, joy: 75, bond: 10, fed: 0, played: 0, lastCareAt: 0 });
export function advanceRabbit(rabbit: RabbitState, ms: number): RabbitState {
  return { ...rabbit, hunger: cap(rabbit.hunger - ms / 3_600_000 * 8), joy: cap(rabbit.joy - ms / 3_600_000 * 5) };
}
export function careForRabbit(rabbit: RabbitState, action: 'feed' | 'play', now = Date.now()): RabbitState {
  const last = action === 'feed' ? rabbit.lastFedAt : rabbit.lastPlayedAt;
  if (last && now - last < 5000) return rabbit;
  return { ...rabbit, hunger: cap(rabbit.hunger + (action === 'feed' ? 23 : 0)), joy: cap(rabbit.joy + (action === 'play' ? 22 : 5)), bond: cap(rabbit.bond + 1), fed: rabbit.fed + (action === 'feed' ? 1 : 0), played: rabbit.played + (action === 'play' ? 1 : 0), lastCareAt: now, ...(action === 'feed' ? { lastFedAt: now } : { lastPlayedAt: now }) };
}
export class RabbitLife {
  x = 150; target = 150; phase = 0; timer = 3; facing = 1; eating = 0; playing = 0;
  tick(dt: number, floorWidth: number, paused: boolean, sleeping = false, random = Math.random) {
    if (paused) return; dt = Math.min(.1, Math.max(0, dt)); this.phase += dt; this.timer -= dt; this.eating = Math.max(0, this.eating - dt); this.playing = Math.max(0, this.playing - dt);
    if (sleeping || this.eating) return;
    if (this.timer <= 0) { this.timer = 3 + random() * 5; this.target = 14 + random() * (floorWidth - 28); }
    const dx = this.target - this.x; if (Math.abs(dx) > .5) { this.facing = dx > 0 ? 1 : -1; this.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * (this.playing ? 33 : 17)); }
  }
  get hopping() { return Math.abs(this.target - this.x) > .5; }
  feed(x = this.x) { this.x = this.target = x; this.eating = 4; }
  play() { this.playing = 8; this.timer = 0; }
}
