import { Container, Graphics, Sprite } from 'pixi.js';
import { clampFurniture, defaultHouse, FURNITURE, furnitureInfo, ROOM_FLOOR, ROOM_HEIGHT, ROOM_WIDTH, RoomLife } from '../core/house.ts';
import { levelInfo } from '../core/state.ts';
import { furnitureGrid, roomGrid, souvenirGrid } from '../shared/interior-art.ts';
import { sleepingFaceGrid } from '../shared/art.ts';
import { contains } from '../shared/geometry.ts';
import type { ClockStatus, DesktopBridge, Furnishing, FurnitureKind, HouseState, PetState, Rect, World } from '../shared/types.ts';
import { gridTexture, makeGlyph, PixelPet } from './sprite.ts';

export class HouseInterior extends Container {
  expanded = false; editing = false; rect: Rect = { x: 0, y: 0, width: 1, height: 1 };
  readonly life = new RoomLife();
  private background = new Sprite(); private actor = new PixelPet(.68); private face = new Sprite(); private selection = new Graphics();
  private objects = new Map<string, { sprite: Sprite; key: string }>(); private souvenirs = new Map<string, Sprite>(); private zeds = [makeGlyph('z'), makeGlyph('Z')];
  private book = new Sprite(); private drops = [makeGlyph('dust'), makeGlyph('dust'), makeGlyph('dust')];
  private tools = document.querySelector<HTMLElement>('#room-tools')!; private catalog = document.querySelector<HTMLElement>('#room-catalog')!;
  private selected: string | null = null; private draft: HouseState | null = null; private undo: HouseState[] = [];
  private localHouse: HouseState | null = null; private editVersion = 0;
  private drag: { id: string; dx: number; dy: number; moved: boolean } | null = null;
  private state!: PetState; private clock!: ClockStatus; private backgroundKey = ''; private frameClock = 0; private pendingX: number | null = null;
  constructor(private bridge: DesktopBridge) {
    super(); this.sortableChildren = true; this.visible = false;
    // Krümel walks along the front of the cutaway. Keep his awake body above
    // the movable furniture, including a bed placed at the front of the floor.
    this.background.zIndex = 0; this.actor.zIndex = ROOM_HEIGHT; this.face.zIndex = 105; this.selection.zIndex = 120;
    this.face.anchor.set(.5, 1); this.face.scale.set(.8); this.addChild(this.background, this.actor, this.face, this.selection);
    for (const z of this.zeds) { z.zIndex = 110; z.scale.set(.6); this.addChild(z); }
    this.book.anchor.set(.5, 1); this.book.scale.set(.7); this.book.zIndex = ROOM_HEIGHT + 1; this.addChild(this.book);
    for (const drop of this.drops) { drop.zIndex = ROOM_HEIGHT + 2; drop.scale.set(.35); drop.tint = '#82b5ca'; this.addChild(drop); }
    const action = (id: string, fn: () => void) => document.getElementById(id)!.addEventListener('click', fn);
    action('room-close', () => bridge.command('close-house'));
    action('room-leave', () => bridge.command('wake'));
    action('room-bed', () => bridge.command('sleep'));
    action('room-edit', () => { this.editing = !this.editing; this.catalog.hidden = !this.editing; document.getElementById('room-palette')!.hidden = !this.editing; document.getElementById('room-edit')!.setAttribute('aria-pressed', String(this.editing)); });
    action('room-variant', () => { const house = this.current; const item = house.furniture.find(item => item.id === this.selected); if (item) this.save({ ...house, furniture: house.furniture.map(f => f.id === item.id ? { ...f, variant: (f.variant + 1) % 3 } : f) }); });
    action('room-delete', () => { const house = this.current; const item = house.furniture.find(item => item.id === this.selected); if (item && (item.kind !== 'bed' || house.furniture.filter(f => f.kind === 'bed').length > 1)) { this.selected = null; this.save({ ...house, furniture: house.furniture.filter(f => f.id !== item.id) }); } });
    action('room-undo', () => { const previous = this.undo.pop(); if (previous) this.save(previous, false); });
    for (const info of FURNITURE) {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.furniture = info.kind; button.title = info.name; button.setAttribute('aria-label', `${info.name} hinzufügen`);
      const canvas = document.createElement('canvas'), pixels = furnitureGrid(info.kind); canvas.width = info.width; canvas.height = info.height;
      const ctx = canvas.getContext('2d')!; pixels.forEach((row, y) => row.forEach((c, x) => { if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); } }));
      const label = document.createElement('span'); label.textContent = info.name; button.append(canvas, label); button.addEventListener('click', () => this.add(info.kind)); this.catalog.appendChild(button);
    }
    for (const [id, field, options] of [['room-walls', 'wallpaper', ['linen', 'sage', 'night']], ['room-floors', 'floor', ['oak', 'walnut', 'stone']]] as const) {
      const labels = field === 'wallpaper' ? ['Leinen', 'Salbei', 'Abendblau'] : ['Eiche', 'Nussbaum', 'Stein'];
      options.forEach((value, index) => { const button = document.createElement('button'); button.textContent = labels[index]; button.dataset.value = value; button.addEventListener('click', () => this.save({ ...this.current, [field]: value })); document.getElementById(id)!.appendChild(button); });
    }
  }
  private get current() { return this.draft ?? this.localHouse ?? this.state.house; }
  setExpanded(expanded: boolean) {
    this.expanded = expanded; this.visible = expanded; this.tools.hidden = !expanded;
    if (!expanded) { this.drag = null; this.draft = null; }
  }
  entered(x?: number) { this.life.enter(x); if (this.pendingX !== null) { this.life.walkTo(this.pendingX); this.pendingX = null; } }
  private save(house: HouseState, rememberUndo = true) {
    if (rememberUndo) this.undo = [...this.undo, structuredClone(this.localHouse ?? this.state.house)].slice(-20);
    const version = ++this.editVersion; this.localHouse = house; this.draft = house;
    void this.bridge.setHouse(house).then(saved => { if (version === this.editVersion) { this.localHouse = saved; this.draft = null; } }).catch(() => { if (version === this.editVersion) { this.localHouse = null; this.draft = null; document.getElementById('room-caption')!.textContent = 'Konnte gerade nicht speichern. Versuch es noch einmal.'; } });
  }
  private add(kind: FurnitureKind) {
    const house = this.current; if (house.furniture.length >= 24) return;
    const id = `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, info = furnitureInfo(kind);
    const item = clampFurniture({ id, kind, x: 72 + house.furniture.length % 3 * 10, y: info.wall ? 48 : 84, variant: 0 });
    this.selected = id; this.save({ ...house, furniture: [...house.furniture, item] });
  }
  update(state: PetState, world: World, clock: ClockStatus, dt: number, inside: boolean) {
    this.state = state; this.clock = clock; this.frameClock += dt;
    if (this.localHouse && JSON.stringify(state.house) === JSON.stringify(this.localHouse)) this.localHouse = null;
    if (inside) this.life.tick(dt, state.house, state.sleeping, state.paused || !!world.locked);
    if (!this.expanded) return;
    const toolsHeight = this.tools.offsetHeight || 43;
    const s = Math.max(1.3, Math.min(3.4 * state.settings.houseSize, (world.bounds.width - 24) / ROOM_WIDTH, (world.dock.y - toolsHeight - 20) / ROOM_HEIGHT));
    const w = ROOM_WIDTH * s, h = ROOM_HEIGHT * s, left = Math.max(8, Math.min(world.bounds.width - w - 8, world.house.x - w / 2)), top = world.house.y - h;
    this.scale.set(s); this.position.set(Math.round(left), Math.round(top)); this.rect = { x: left, y: top, width: w, height: h };
    this.tools.style.width = `${Math.round(w)}px`; this.tools.style.left = `${Math.round(left)}px`; this.tools.style.top = `${Math.max(4, Math.round(top - toolsHeight - 5))}px`;
    const house = this.current, key = `${house.wallpaper}:${house.floor}:${clock.night}`;
    if (key !== this.backgroundKey) { this.background.texture = gridTexture(roomGrid(house, clock.night), `room:${key}`); this.backgroundKey = key; }
    const alive = new Set(house.furniture.map(item => item.id));
    for (const [id, entry] of this.objects) if (!alive.has(id)) { entry.sprite.destroy(); this.objects.delete(id); }
    const hour = Number(clock.time.slice(0, 2)), minute = Number(clock.time.slice(3));
    for (const item of house.furniture) {
      let entry = this.objects.get(item.id); if (!entry) { const sprite = new Sprite(); sprite.anchor.set(.5, 1); entry = { sprite, key: '' }; this.objects.set(item.id, entry); this.addChild(sprite); }
      const frame = item.kind === 'aquarium' ? Math.floor(this.frameClock * .7) % 3 : 0;
      const itemKey = `${item.kind}:${item.variant}:${frame}:${item.kind === 'clock' ? clock.time : item.kind === 'lamp' ? clock.night : ''}`;
      if (entry.key !== itemKey) { entry.sprite.texture = gridTexture(furnitureGrid(item.kind, item.variant, frame, clock.night, hour, minute), `furniture:${itemKey}`); entry.key = itemKey; }
      entry.sprite.position.set(item.x, item.y); entry.sprite.zIndex = item.kind === 'rug' ? 1 : furnitureInfo(item.kind).wall ? 8 : item.y;
    }
    const stage = levelInfo(state.xp).stage, appearance = { palette: state.settings.palette, hat: state.settings.hat, stage };
    const active = inside && !state.paused, resting = this.life.resting && state.sleeping;
    this.actor.visible = active && !resting; this.face.visible = active && resting;
    this.actor.configure(.68 * state.settings.size * (1 + stage * .06), appearance);
    const pose = this.life.moving ? 'walk' : this.life.action === 'read' ? 'sit' : this.life.action === 'water' ? 'wave' : 'look';
    this.actor.pose(pose, Math.floor(this.frameClock * 5) % 4, this.life.facing, this.life.moving ? 'front' : this.life.action === 'admire' ? 'back' : 'quarter');
    this.actor.position.set(this.life.x, ROOM_FLOOR);
    const page = Math.floor(this.frameClock * .8) % 2;
    const rows = ['.......#.......', '.######.######.', '#######.#######', '#.....#.#.....#', '#.....#.#.....#', '#.###.#.#.###.#', '#.....#.#.....#', '#######.#######'];
    this.book.texture = gridTexture(rows.map((row, y) => [...row].map((cell, x) => cell === '#' ? x === 7 ? '#735743' : y === 1 || y === 7 ? '#7d9c8a' : page && x > 7 ? '#f4e2b6' : '#c6bda0' : null)), `room-book:${page}`);
    this.book.visible = active && !this.life.moving && this.life.action === 'read'; this.book.position.set(this.life.x + 7, ROOM_FLOOR - 5);
    this.drops.forEach((drop, i) => { drop.visible = active && !this.life.moving && this.life.action === 'water'; const t = (this.frameClock * .65 + i * .3) % 1; drop.position.set(this.life.x + 9 + i * 2, ROOM_FLOOR - 16 + t * 12); drop.alpha = 1 - t; });
    const bed = house.furniture.find(item => item.kind === 'bed') ?? defaultHouse().furniture[0];
    this.face.texture = gridTexture(sleepingFaceGrid(appearance, Math.floor(this.frameClock) % 2), `bed-face:${appearance.palette}:${stage}:${Math.floor(this.frameClock) % 2}`);
    this.face.position.set(bed.x - 9, bed.y - 10);
    this.zeds.forEach((z, i) => { z.visible = active && resting; const t = (this.frameClock * .21 + i * .5) % 1; z.position.set(bed.x + 3 + t * 6, bed.y - 22 - t * 22); z.alpha = (1 - t) * .8; });
    for (const id of state.memory.souvenirs) {
      let sprite = this.souvenirs.get(id); if (!sprite) { sprite = new Sprite(gridTexture(souvenirGrid(id), `souvenir:${id}`)); sprite.zIndex = 12; sprite.scale.set(.7); this.souvenirs.set(id, sprite); this.addChild(sprite); }
      sprite.visible = true; sprite.position.set(39 + state.memory.souvenirs.indexOf(id) * 12, 26);
    }
    for (const [id, sprite] of this.souvenirs) if (!state.memory.souvenirs.includes(id as typeof state.memory.souvenirs[number])) sprite.visible = false;
    this.selection.clear(); const selected = house.furniture.find(item => item.id === this.selected);
    if (this.editing && selected) { const info = furnitureInfo(selected.kind); this.selection.rect(selected.x - info.width / 2 - 1, selected.y - info.height - 1, info.width + 2, info.height + 2).stroke({ color: '#f4dc92', width: 1 }); }
    document.getElementById('room-caption')!.textContent = inside ? resting ? `Pssst. ${clock.time} · Krümel schläft im Bett.` : this.life.moving ? 'Kleine Füße. Großes Zuhause.' : this.life.action === 'read' ? 'Er blättert sehr gewissenhaft.' : this.life.action === 'water' ? 'Die Pflanze bekommt Gesellschaft.' : 'Krümel macht es sich gemütlich.' : 'Krümel ist auf dem Weg nach Hause …';
    if (this.editing) document.getElementById('room-caption')!.textContent = selected ? `${furnitureInfo(selected.kind).name} · im Raum ziehen oder die Farbe wechseln.` : 'Möbel wählen und im Raum ziehen · im Katalog seitlich scrollen für mehr.';
    for (const button of this.catalog.querySelectorAll('button')) (button as HTMLButtonElement).disabled = house.furniture.length >= 24;
    if (this.editing && house.furniture.length >= 24 && !selected) document.getElementById('room-caption')!.textContent = 'Ganz schön kuschelig! Entferne erst ein Möbelstück, um Platz für ein neues zu machen.';
    (document.getElementById('room-delete') as HTMLButtonElement).disabled = !selected || selected.kind === 'bed' && house.furniture.filter(item => item.kind === 'bed').length <= 1;
    (document.getElementById('room-variant') as HTMLButtonElement).disabled = !selected;
    (document.getElementById('room-undo') as HTMLButtonElement).disabled = !this.undo.length;
    for (const [id, value] of [['room-walls', house.wallpaper], ['room-floors', house.floor]]) for (const button of document.getElementById(id)!.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.value === value));
  }
  toolRect(): Rect | null { if (!this.expanded) return null; const r = this.tools.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }
  down(x: number, y: number): boolean {
    if (!this.expanded || !contains(this.rect, x, y)) return false;
    const local = { x: (x - this.x) / this.scale.x, y: (y - this.y) / this.scale.y };
    const items = [...this.current.furniture].sort((a, b) => b.y - a.y);
    const item = items.find(item => { const info = furnitureInfo(item.kind); return contains({ x: item.x - info.width / 2, y: item.y - info.height, width: info.width, height: info.height }, local.x, local.y); });
    if (this.editing) { this.selected = item?.id ?? null; if (item) this.drag = { id: item.id, dx: local.x - item.x, dy: local.y - item.y, moved: false }; }
    else if (item?.kind === 'bed') { if (this.state.sleeping) { this.bridge.command('stay-awake'); this.life.walkTo(item.x + 18); } else this.bridge.command('sleep'); }
    else { this.pendingX = local.x; this.life.walkTo(local.x); if (this.state.sleeping) this.bridge.command('stay-awake'); if (!this.state.room.inside) this.bridge.command('home'); }
    return true;
  }
  move(x: number, y: number) {
    if (!this.drag) return;
    const item = this.current.furniture.find(item => item.id === this.drag!.id); if (!item) return;
    const next = clampFurniture({ ...item, x: (x - this.x) / this.scale.x - this.drag.dx, y: (y - this.y) / this.scale.y - this.drag.dy });
    this.drag.moved = this.drag.moved || item.x !== next.x || item.y !== next.y;
    this.draft = { ...this.current, furniture: this.current.furniture.map(item => item.id === next.id ? next : item) };
  }
  up() { if (this.drag?.moved && this.draft) this.save(this.draft); this.drag = null; }
  get dragging() { return !!this.drag; }
}
