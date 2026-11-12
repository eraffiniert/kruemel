export type TreatKind = 'cookie' | 'gold' | 'pepper' | 'time' | 'heart' | 'gem' | 'magnet' | 'ice' | 'bomb';
export interface FallingTreat { id: number; x: number; y: number; speed: number; kind: TreatKind }
export interface CatchEvent { kind: 'cookie' | 'pepper' | 'bonus' | 'bad' | 'end'; x?: number; y?: number; value?: number; item?: TreatKind }
export class CatchGame {
  width: number; height: number; playerX: number; remaining = 25; score = 0; lives = 3; running = false; magnet = 0; frost = 0; bonusSeconds = 0;
  objects: FallingTreat[] = []; private nextSpawn = .25; private id = 0; private random: () => number; private age = 0;
  constructor(width: number, height: number, random: () => number = Math.random) { this.width = width; this.height = height; this.playerX = width / 2; this.random = random; }
  start() { this.remaining = 25; this.score = 0; this.lives = 3; this.objects = []; this.nextSpawn = .25; this.running = true; this.magnet = this.frost = this.bonusSeconds = this.age = 0; }
  moveTo(x: number) { this.playerX = Math.max(30, Math.min(this.width - 30, x)); }
  tick(delta: number): CatchEvent[] {
    if (!this.running) return [];
    const dt = Math.min(.05, Math.max(0, delta)), events: CatchEvent[] = [];
    this.age += dt; this.remaining = Math.max(0, this.remaining - dt); this.nextSpawn -= dt; this.magnet = Math.max(0,this.magnet-dt); this.frost = Math.max(0,this.frost-dt);
    if (this.nextSpawn <= 0 && this.remaining > 1) {
      const r = this.random();
      const kind: TreatKind = r < .13 ? 'pepper' : r < .19 ? 'bomb' : r < .25 ? 'ice' : r < .34 ? 'time' : r < .39 ? 'heart' : r < .46 ? 'gem' : r < .51 ? 'magnet' : r > .9 ? 'gold' : 'cookie';
      this.objects.push({ id: ++this.id, x: 24 + this.random() * (this.width - 48), y: -15, speed: 110 + Math.min(110,this.age * 2.4) + this.random() * 35, kind });
      this.nextSpawn = .42 + this.random() * .2;
    }
    const catchY = this.height - 68;
    this.objects = this.objects.filter(object => {
      const before = object.y; object.y += object.speed * dt;
      if (this.magnet && !['pepper','bomb','ice'].includes(object.kind) && object.y > this.height * .3) object.x += Math.sign(this.playerX-object.x)*Math.min(Math.abs(this.playerX-object.x),dt*100);
      if (before <= catchY && object.y >= catchY && Math.abs(object.x - this.playerX) < 31) {
        const bad = ['pepper','bomb','ice'].includes(object.kind);
        if (object.kind === 'pepper' || object.kind === 'bomb') { this.lives--; if(object.kind==='bomb')this.score=Math.max(0,this.score-2); }
        else if (object.kind === 'ice') { this.frost = 4; this.remaining = Math.max(0,this.remaining-3); }
        else if (object.kind === 'time') { const added=Math.min(3,30-this.bonusSeconds);this.remaining+=added;this.bonusSeconds+=added; }
        else if (object.kind === 'heart') this.lives=Math.min(4,this.lives+1);
        else if (object.kind === 'magnet') this.magnet=7;
        else this.score += object.kind === 'gold' ? 3 : object.kind === 'gem' ? 5 : 1;
        events.push({kind:bad?object.kind==='pepper'?'pepper':'bad':['time','heart','magnet'].includes(object.kind)?'bonus':'cookie',x:object.x,y:catchY,item:object.kind});return false;
      }
      return object.y < this.height + 20;
    });
    if (this.remaining <= 0 || this.lives <= 0) { this.running = false; events.push({ kind: 'end' }); }
    return events;
  }
}
