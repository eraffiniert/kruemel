export interface FallingTreat { id: number; x: number; y: number; speed: number; kind: 'cookie' | 'gold' | 'pepper' }
export interface CatchEvent { kind: 'cookie' | 'pepper' | 'end'; x?: number; y?: number; value?: number }
export class CatchGame {
  width: number; height: number; playerX: number; remaining = 25; score = 0; lives = 3; running = false;
  objects: FallingTreat[] = []; private nextSpawn = .25; private id = 0; private random: () => number;
  constructor(width: number, height: number, random: () => number = Math.random) { this.width = width; this.height = height; this.playerX = width / 2; this.random = random; }
  start() { this.remaining = 25; this.score = 0; this.lives = 3; this.objects = []; this.nextSpawn = .25; this.running = true; }
  moveTo(x: number) { this.playerX = Math.max(30, Math.min(this.width - 30, x)); }
  tick(delta: number): CatchEvent[] {
    if (!this.running) return [];
    const dt = Math.min(.05, Math.max(0, delta)), events: CatchEvent[] = [];
    this.remaining = Math.max(0, this.remaining - dt); this.nextSpawn -= dt;
    if (this.nextSpawn <= 0 && this.remaining > 1) {
      const roll = this.random();
      this.objects.push({ id: ++this.id, x: 24 + this.random() * (this.width - 48), y: -15, speed: 110 + (25 - this.remaining) * 3 + this.random() * 35, kind: roll < .15 ? 'pepper' : roll > .89 ? 'gold' : 'cookie' });
      this.nextSpawn = .44 + this.random() * .2;
    }
    const catchY = this.height - 68;
    this.objects = this.objects.filter(object => {
      const before = object.y; object.y += object.speed * dt;
      if (before <= catchY && object.y >= catchY && Math.abs(object.x - this.playerX) < 31) {
        if (object.kind === 'pepper') { this.lives--; events.push({ kind: 'pepper', x: object.x, y: catchY }); }
        else { const value = object.kind === 'gold' ? 3 : 1; this.score += value; events.push({ kind: 'cookie', x: object.x, y: catchY, value }); }
        return false;
      }
      return object.y < this.height + 20;
    });
    if (this.remaining <= 0 || this.lives <= 0) { this.running = false; events.push({ kind: 'end' }); }
    return events;
  }
}
