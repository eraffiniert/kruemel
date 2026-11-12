import type { FurnitureKind, Furnishing, HouseState, RoomAction } from '../shared/types.ts';

export const ROOM_WIDTH = 144, ROOM_HEIGHT = 96, ROOM_FLOOR = 86;
export const FURNITURE: { kind: FurnitureKind; name: string; width: number; height: number; wall?: boolean }[] = [
  { kind: 'bed', name: 'Kuschelbett', width: 40, height: 30 }, { kind: 'table', name: 'Holztisch', width: 26, height: 24 },
  { kind: 'chair', name: 'Lieblingsstuhl', width: 16, height: 25 }, { kind: 'bookshelf', name: 'Bücherregal', width: 26, height: 39 },
  { kind: 'plant', name: 'Zimmerpflanze', width: 19, height: 29 }, { kind: 'lamp', name: 'Leselampe', width: 19, height: 34 },
  { kind: 'rug', name: 'Kuscheliger Teppich', width: 42, height: 12 }, { kind: 'picture', name: 'Wandbild', width: 22, height: 22, wall: true },
  { kind: 'aquarium', name: 'Mini-Aquarium', width: 29, height: 29 }, { kind: 'cookie-jar', name: 'Keksdose', width: 17, height: 21 },
  { kind: 'mushroom', name: 'Pilzhocker', width: 20, height: 20 }, { kind: 'clock', name: 'Wanduhr', width: 18, height: 23, wall: true },
];
export const furnitureInfo = (kind: FurnitureKind) => FURNITURE.find(item => item.kind === kind)!;
export const defaultHouse = (): HouseState => ({ wallpaper: 'linen', floor: 'oak', furniture: [
  { id: 'bed', kind: 'bed', x: 36, y: 88, variant: 0 }, { id: 'rug', kind: 'rug', x: 80, y: 90, variant: 0 },
  { id: 'shelf', kind: 'bookshelf', x: 28, y: 68, variant: 0 }, { id: 'plant', kind: 'plant', x: 124, y: 86, variant: 0 },
  { id: 'lamp', kind: 'lamp', x: 62, y: 70, variant: 0 }, { id: 'picture', kind: 'picture', x: 76, y: 48, variant: 0 },
] });
export function clampFurniture(item: Furnishing): Furnishing {
  const info = furnitureInfo(item.kind), half = info.width / 2;
  return { ...item, x: Math.round(Math.max(7 + half, Math.min(137 - half, item.x)) / 2) * 2,
    y: Math.round(Math.max(info.wall ? 24 + info.height : 65, Math.min(info.wall ? 57 : 90, item.y)) / 2) * 2,
    variant: Math.max(0, Math.min(2, Math.round(item.variant))) };
}
export function sanitizeHouse(value: unknown, base: HouseState = defaultHouse()): HouseState {
  const next = { ...base, furniture: base.furniture.map(item => ({ ...item })) };
  if (!value || typeof value !== 'object') return next;
  const data = value as Record<string, unknown>;
  if (['linen', 'sage', 'night'].includes(String(data.wallpaper))) next.wallpaper = data.wallpaper as HouseState['wallpaper'];
  if (['oak', 'walnut', 'stone'].includes(String(data.floor))) next.floor = data.floor as HouseState['floor'];
  if (Array.isArray(data.furniture)) {
    const used = new Set<string>();
    next.furniture = data.furniture.slice(0, 24).flatMap(raw => {
      if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !/^[\w-]{1,60}$/.test(raw.id) || used.has(raw.id) || !FURNITURE.some(info => info.kind === raw.kind) || ![raw.x, raw.y, raw.variant].every(Number.isFinite)) return [];
      used.add(raw.id); return [clampFurniture({ id: raw.id, kind: raw.kind, x: raw.x, y: raw.y, variant: raw.variant })];
    });
    if (!next.furniture.some(item => item.kind === 'bed')) {
      const bed = { ...defaultHouse().furniture[0] }; let suffix = 0;
      while (used.has(bed.id)) bed.id = `bed-required-${++suffix}`;
      next.furniture = [bed, ...next.furniture.slice(0, 23)];
    }
  }
  return next;
}
export class RoomLife {
  x = 83; target = 83; action: RoomAction = 'wander'; elapsed = 0; age = 0; facing = 1;
  private random: () => number;
  constructor(random = Math.random) { this.random = random; }
  enter(x = 83) { this.x = this.target = Math.max(15, Math.min(129, x)); this.action = 'wander'; this.elapsed = this.age = 0; }
  walkTo(x: number) { this.target = Math.max(15, Math.min(129, x)); this.action = 'wander'; this.elapsed = 0; }
  get moving() { return Math.abs(this.target - this.x) > .3; }
  get resting() { return this.action === 'bed' && !this.moving; }
  tick(dt: number, house: HouseState, asleep: boolean, paused: boolean) {
    if (paused) return; dt = Math.max(0, Math.min(.1, dt)); this.age += dt; this.elapsed += dt;
    const bed = house.furniture.find(item => item.kind === 'bed')!;
    if (asleep) { this.target = bed.x - 8; this.action = 'bed'; }
    else if (this.action === 'bed') { this.action = 'wander'; this.target = 82; this.elapsed = 0; }
    if (this.moving) {
      const d = this.target - this.x; this.facing = d > 0 ? 1 : -1;
      this.x += Math.sign(d) * Math.min(Math.abs(d), dt * 21); return;
    }
    if (!asleep && this.elapsed > 5 + this.random() * 5) {
      this.elapsed = 0;
      const choice = this.random(), kind = choice < .3 ? 'bookshelf' : choice < .6 ? 'plant' : 'picture';
      const item = house.furniture.find(item => item.kind === kind);
      this.action = kind === 'bookshelf' ? 'read' : kind === 'plant' ? 'water' : 'admire';
      this.target = item ? Math.max(16, Math.min(128, item.x + (kind === 'bookshelf' ? 13 : -12))) : 22 + this.random() * 100;
    }
  }
}
