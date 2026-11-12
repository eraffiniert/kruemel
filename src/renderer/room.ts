import { Container, Graphics, Sprite } from 'pixi.js';
import { clampFurniture, defaultHouse, FURNITURE, furnitureInfo, furnitureDesigns, FURNITURE_SCALE, MAX_FURNITURE, ROOM_FLOOR, ROOM_HEIGHT, ROOM_WIDTH, RoomLife } from '../core/house.ts';
import { RabbitLife } from '../core/rabbit.ts';
import { moodOf } from '../core/emotions.ts';
import { levelInfo } from '../core/state.ts';
import { furnitureGrid, rabbitGrid, roomGrid, souvenirGrid } from '../shared/interior-art.ts';
import { sleepingFaceGrid } from '../shared/art.ts';
import { contains } from '../shared/geometry.ts';
import type { ClockStatus, DesktopBridge, FurnitureKind, HouseState, PetState, Pose, Rect, World } from '../shared/types.ts';
import { gridTexture, makeGlyph, PixelPet } from './sprite.ts';

export class HouseInterior extends Container {
  expanded = false; editing = false; rect: Rect = { x: 0, y: 0, width: 1, height: 1 };
  readonly life = new RoomLife(); readonly rabbit = new RabbitLife();
  private background = new Sprite(); private actor = new PixelPet(.7); private face = new Sprite(); private bunny = new Sprite(); private selection = new Graphics();
  private objects = new Map<string, { sprite: Sprite; key: string }>(); private souvenirs = new Map<string, Sprite>(); private zeds = [makeGlyph('z'), makeGlyph('Z')];
  private roomEffects = [makeGlyph('music'), makeGlyph('music'), makeGlyph('dust'), makeGlyph('dust'), makeGlyph('dust'), makeGlyph('ball')];
  private tools = document.querySelector<HTMLElement>('#room-tools')!; private catalog = document.querySelector<HTMLElement>('#room-catalog')!;
  private selected: string | null = null; private draft: HouseState | null = null; private undo: HouseState[] = [];
  private localHouse: HouseState | null = null; private editVersion = 0;
  private drag: { id: string; dx: number; dy: number; moved: boolean } | null = null;
  private state!: PetState; private backgroundKey = ''; private frameClock = 0; private pendingX: number | null = null;
  private catalogKind:FurnitureKind='bed';private pickingNew=true;private designKey='';
  private careAction = ''; private careAt = 0; private catalogKey = '';
  constructor(private bridge: DesktopBridge) {
    super(); this.sortableChildren = true; this.visible = false;
    this.background.zIndex = 0; this.actor.zIndex = ROOM_HEIGHT + 2; this.face.zIndex = ROOM_HEIGHT + 3; this.bunny.zIndex = ROOM_HEIGHT + 4; this.selection.zIndex = 150;
    this.face.anchor.set(.5, 1); this.bunny.anchor.set(.5, 1); this.addChild(this.background, this.actor, this.face, this.bunny, this.selection);
    for (const z of this.zeds) { z.zIndex = 140; z.scale.set(.5); this.addChild(z); }
    for (const effect of this.roomEffects) { effect.zIndex = 135; effect.scale.set(.4); this.addChild(effect); }
    const action = (id: string, fn: () => void) => document.getElementById(id)!.addEventListener('click', fn);
    action('room-close', () => bridge.command('close-house')); action('room-leave', () => bridge.command('wake')); action('room-bed', () => bridge.command('sleep'));
    action('room-rabbit-feed', () => { bridge.command('rabbit-feed'); this.rabbit.feed(this.state.house.furniture.find(f => f.kind === 'carrot-bowl')?.x ?? 143); });
    action('room-rabbit-play', () => { bridge.command('rabbit-play'); this.rabbit.play(); });
    action('room-edit',()=>{this.editing=!this.editing;this.catalog.hidden=!this.editing;document.getElementById('room-config')!.hidden=!this.editing;document.getElementById('room-palette')!.hidden=!this.editing;document.getElementById('room-edit')!.setAttribute('aria-pressed',String(this.editing));document.getElementById('room-edit')!.textContent=this.editing?'EINRICHTEN ▴':'EINRICHTEN ▾';this.renderDesigns();});
    action('room-variant', () => { const house = this.current, item = house.furniture.find(item => item.id === this.selected); if (item) this.save({ ...house, furniture: house.furniture.map(f => f.id === item.id ? { ...f, variant: (f.variant + 1) % 3 } : f) }); });
    action('room-delete', () => { const house = this.current, item = house.furniture.find(item => item.id === this.selected); if (item && (item.kind !== 'bed' || house.furniture.filter(f => f.kind === 'bed').length > 1)) { this.selected = null; this.save({ ...house, furniture: house.furniture.filter(f => f.id !== item.id) }); } });
    action('room-undo', () => { const previous = this.undo.pop(); if (previous) this.save(previous, false); });
    for (const info of FURNITURE) {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.furniture = info.kind; button.title = info.name; button.setAttribute('aria-label', `${info.name} Varianten`);
      const canvas = document.createElement('canvas'); canvas.width = info.width; canvas.height = info.height;
      const label = document.createElement('span'); label.textContent = info.name; button.append(canvas, label); button.addEventListener('click',()=>{this.catalogKind=info.kind;this.pickingNew=true;this.selected=null;this.renderDesigns();}); this.catalog.appendChild(button);
    }
    for (const [id, field, options, labels] of [
      ['room-walls', 'wallpaper', ['linen', 'sage', 'night'], ['Leinen', 'Salbei', 'Abendblau']],
      ['room-floors', 'floor', ['oak', 'walnut', 'stone'], ['Eiche', 'Nussbaum', 'Stein']],
      ['room-styles', 'furnitureStyle', ['country', 'scandi', 'arcade', 'forest'], ['Landhaus', 'Skandi', 'Arcade', 'Wald']],
      ['room-lights', 'lights', ['auto', 'on', 'off'], ['Mac', 'An', 'Aus']],
    ] as const) options.forEach((value, index) => { const button = document.createElement('button'); button.textContent = labels[index]; button.dataset.value = value; button.addEventListener('click', () => this.save({ ...this.current, [field]: value })); document.getElementById(id)!.appendChild(button); });
  }
  private get current() { return this.draft ?? this.localHouse ?? this.state.house; }
  setExpanded(expanded: boolean) { this.expanded = expanded; this.visible = expanded; this.tools.hidden = !expanded; this.editing=false;this.catalog.hidden=true;document.getElementById('room-config')!.hidden=true;document.getElementById('room-palette')!.hidden=true;document.getElementById('room-edit')!.setAttribute('aria-pressed','false');document.getElementById('room-edit')!.textContent='EINRICHTEN ▾';if (!expanded) { this.drag = null; this.draft = null; } }
  entered(x?: number) { this.life.enter(x); if (this.pendingX !== null) { this.life.walkTo(this.pendingX); this.pendingX = null; } }
  private save(house: HouseState, rememberUndo = true) {
    if (rememberUndo) this.undo = [...this.undo, structuredClone(this.localHouse ?? this.state.house)].slice(-20);
    const version = ++this.editVersion; this.localHouse = house; this.draft = house;
    void this.bridge.setHouse(house).then(saved => { if (version === this.editVersion) { this.localHouse = saved; this.draft = null; } }).catch(() => { if (version === this.editVersion) { this.localHouse = null; this.draft = null; document.getElementById('room-caption')!.textContent = 'Konnte gerade nicht speichern. Versuch es noch einmal.'; } });
  }
  private add(kind: FurnitureKind,design='classic') {
    const house = this.current; if (house.furniture.length >= MAX_FURNITURE) return;
    const id = `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, info = furnitureInfo(kind,design);
    const item = clampFurniture({ id, kind, design, x: 80 + house.furniture.length % 5 * 16, y: info.wall ? 58 : 98, variant: 0 }, house.furnitureScale);
    this.selected = id;this.pickingNew=false; this.save({ ...house, furniture: [...house.furniture, item] });
  }
  private renderDesigns(){
    if(!this.state)return;const item=this.current.furniture.find(f=>f.id===this.selected),kind=!this.pickingNew&&item?item.kind:this.catalogKind,key=`${kind}:${item?.id}:${item?.design}:${this.pickingNew}:${this.current.furnitureStyle}`;
    if(key===this.designKey)return;this.designKey=key;const root=document.getElementById('room-designs')!;root.replaceChildren();document.getElementById('room-design-label')!.textContent=this.pickingNew?'VARIANTE WÄHLEN UND HINZUFÜGEN':'DESIGN DES AUSGEWÄHLTEN MÖBELS';
    for(const design of furnitureDesigns(kind)){const button=document.createElement('button');button.dataset.design=design.id;button.setAttribute('aria-pressed',String(!this.pickingNew&&(item?.design??'classic')===design.id));button.title=`${design.name} · ${design.width} × ${design.height}`;const canvas=document.createElement('canvas'),grid=furnitureGrid(kind,0,0,false,12,0,this.current.furnitureStyle,design.id);canvas.width=design.width;canvas.height=design.height;const c=canvas.getContext('2d')!;grid.forEach((row,y)=>row.forEach((color,x)=>{if(color){c.fillStyle=color;c.fillRect(x,y,1,1);}}));const label=document.createElement('span');label.textContent=design.name;button.append(canvas,label);button.addEventListener('click',()=>{if(this.pickingNew||!item)this.add(kind,design.id);else this.save({...this.current,furniture:this.current.furniture.map(f=>f.id===item.id?clampFurniture({...f,design:design.id}):f)});this.designKey='';this.renderDesigns();});root.appendChild(button);}
  }
  get residentPose():Pose{const a=this.life.action;return this.life.moving?'walk':a==='paint'?'paint':a==='stretch'?'stretch':a==='play-toy'?'proud':a==='read'?'read':a==='sit'||a==='watch-tv'?'perch':a==='drink'?'drink':a==='type'?'type':a==='guitar'?'guitar':a==='listen'||a==='rabbit-play'?'dance':a==='water'||a==='feed-fish'||a==='rabbit-feed'?'wave':a==='warm'?'stretch':'look';}
  get residentFrame(){return Math.floor(this.frameClock*5)%4;}
  rabbitAction(action: 'feed' | 'play') { if (action === 'feed') this.rabbit.feed(this.state?.house.furniture.find(f => f.kind === 'carrot-bowl')?.x ?? 143); else this.rabbit.play(); }
  update(state: PetState, world: World, clock: ClockStatus, dt: number, inside: boolean) {
    this.state = state; const paused = state.paused || !!world.locked; if (!paused) this.frameClock += dt;
    if (this.localHouse && JSON.stringify(state.house) === JSON.stringify(this.localHouse)) this.localHouse = null;
    if (inside) this.life.tick(dt, state.house, state.sleeping, paused);
    this.rabbit.tick(dt, ROOM_WIDTH, paused, state.sleeping);
    const caring = inside && !this.life.moving && ['rabbit-feed','rabbit-play'].includes(this.life.action) && !paused;
    const careKey = caring ? `${this.life.action}:${this.life.targetItem}` : '';
    if (careKey && (careKey !== this.careAction || this.frameClock - this.careAt > 35)) {
      this.careAt = this.frameClock; const feed = this.life.action === 'rabbit-feed'; this.bridge.careRabbit(feed ? 'feed' : 'play'); this.rabbitAction(feed ? 'feed' : 'play');
    }
    this.careAction = careKey;
    if (inside && !paused && !state.sleeping && this.life.action === 'wander' && !this.life.moving && this.frameClock - this.careAt > 20 && (state.rabbit.hunger < 40 || state.rabbit.joy < 35)) {
      const item = state.house.furniture.find(f => f.kind === (state.rabbit.hunger < 40 ? 'carrot-bowl' : 'toybox'));
      if (item) this.life.interact(item);
    }
    if (!this.expanded) return;
    const toolsHeight = this.tools.offsetHeight || 70;
    const s = Math.max(1.2, Math.min(3.4 * state.settings.houseSize, (world.bounds.width - 24) / ROOM_WIDTH, (world.house.y - toolsHeight - 20) / ROOM_HEIGHT));
    const w = ROOM_WIDTH * s, h = ROOM_HEIGHT * s, left = Math.max(8, Math.min(world.bounds.width - w - 8, world.house.x - w / 2)), top = world.house.y - h;
    this.scale.set(s); this.position.set(Math.round(left), Math.round(top)); this.rect = { x: left, y: top, width: w, height: h };
    this.tools.style.width = `${Math.round(w)}px`; this.tools.style.left = `${Math.round(left)}px`; this.tools.style.top = `${Math.max(4, Math.round(top - toolsHeight - 5))}px`;
    const house = this.current, dark = clock.dark ?? clock.night, lit = house.lights === 'on' || house.lights !== 'off' && dark, fs = FURNITURE_SCALE;
    const key = JSON.stringify([house.wallpaper, house.floor, dark, house.lights, fs, house.furniture.filter(f => f.kind === 'lamp' || f.kind === 'fireplace')]);
    if (key !== this.backgroundKey) { this.background.texture = gridTexture(roomGrid(house, dark), `room:${key}`); this.backgroundKey = key; }
    const catalogKey = `${house.furnitureStyle}`;
    if (catalogKey !== this.catalogKey) {
      this.catalogKey = catalogKey;
      for (const button of this.catalog.querySelectorAll<HTMLButtonElement>('button')) { const canvas = button.querySelector('canvas')!, context = canvas.getContext('2d')!; context.clearRect(0,0,canvas.width,canvas.height); furnitureGrid(button.dataset.furniture as FurnitureKind,0,0,false,12,0,house.furnitureStyle).forEach((row,y) => row.forEach((c,x) => { if(c) { context.fillStyle=c; context.fillRect(x,y,1,1); } })); }
    }
    const alive = new Set(house.furniture.map(item => item.id));
    for (const [id, entry] of this.objects) if (!alive.has(id)) { entry.sprite.destroy(); this.objects.delete(id); }
    const hour = Number(clock.time.slice(0, 2)), minute = Number(clock.time.slice(3));
    for (const item of house.furniture) {
      let entry = this.objects.get(item.id); if (!entry) { const sprite = new Sprite(); sprite.anchor.set(.5, 1); entry = { sprite, key: '' }; this.objects.set(item.id, entry); this.addChild(sprite); }
      const frame = ['aquarium','tv','fireplace','tea-set'].includes(item.kind) ? Math.floor(this.frameClock * .7) % 3 : 0;
      const itemKey = `${item.kind}:${item.design??'classic'}:${item.variant}:${frame}:${house.furnitureStyle}:${item.kind === 'clock' ? clock.time : item.kind === 'lamp' || item.kind === 'fireplace' ? lit : ''}`;
      if (entry.key !== itemKey) { entry.sprite.texture = gridTexture(furnitureGrid(item.kind, item.variant, frame, lit, hour, minute, house.furnitureStyle,item.design), `furniture:${itemKey}`); entry.key = itemKey; }
      entry.sprite.position.set(item.x, item.y); entry.sprite.scale.set(fs); entry.sprite.zIndex = item.kind === 'rug' ? 1 : furnitureInfo(item).wall ? 8 : item.y;
      entry.sprite.tint = dark && !['lamp','fireplace'].includes(item.kind) ? '#d0c5b7' : '#ffffff';
    }
    const stage = levelInfo(state.xp).stage, appearance = { palette: state.settings.palette, hat: state.settings.hat, stage, outfit: state.settings.outfit, mood: moodOf(state) };
    const active = inside && !state.paused, resting = this.life.resting && state.sleeping;
    this.actor.visible = active && !resting; this.face.visible = active && resting;
    this.actor.configure(.7 * state.settings.size * (1 + stage * .06), appearance); this.actor.body.tint = dark ? '#e4d3ba' : '#ffffff';
    const action = this.life.action, target = house.furniture.find(f => f.id === this.life.targetItem);
    const pose=this.residentPose;
    this.actor.pose(pose, Math.floor(this.frameClock * 5) % 4, this.life.facing, this.life.moving || action === 'read' || pose === 'type' ? 'front' : action === 'admire' || action === 'watch-tv' ? 'back' : 'quarter');
    const seated = !this.life.moving && action === 'sit' && target;
    this.actor.position.set(this.life.x, seated ? target.y - 6 * fs : ROOM_FLOOR);
    this.roomEffects.forEach((effect,i) => {
      if(i===5){effect.visible=active&&!this.life.moving&&action==='play-toy';effect.position.set(this.life.x+10,ROOM_FLOOR-12-Math.abs(Math.sin(this.frameClock*5))*9);effect.scale.set(.45);return;}
      const music = i < 2, visible = active && !this.life.moving && (music ? action === 'listen' || action === 'guitar' : action === 'water' || action === 'feed-fish' || action === 'rabbit-feed');
      effect.visible = visible; const t = (this.frameClock * (music ? .3 : .65) + i * .3) % 1;
      effect.position.set(this.life.x + (music ? 8 + t * 12 : 10 + i * 2), ROOM_FLOOR - (music ? 19 + t * 18 : 20 - t * 16)); effect.alpha = 1 - t; effect.tint = action === 'water' ? '#82b5ca' : action === 'rabbit-feed' ? '#d3a46b' : '#d8bb75';
    });
    const bed = house.furniture.find(item => item.kind === 'bed') ?? defaultHouse().furniture[0];
    this.face.scale.set(.58 * state.settings.size); this.face.texture = gridTexture(sleepingFaceGrid(appearance, Math.floor(this.frameClock) % 2), `bed-face:${appearance.palette}:${stage}:${Math.floor(this.frameClock) % 2}`); this.face.position.set(bed.x - 9 * fs, bed.y - 9 * fs);
    this.zeds.forEach((z,i) => { z.visible = active && resting; const t = (this.frameClock * .21 + i * .5) % 1; z.position.set(bed.x + 3 + t * 6, bed.y - 19 - t * 20); z.alpha = (1-t) * .8; });
    const bunnyAction = state.sleeping ? 'sleep' : this.rabbit.eating ? 'eat' : this.rabbit.playing ? 'play' : this.rabbit.hopping ? 'hop' : 'idle';
    const bunnyFrame = Math.floor(this.rabbit.phase * 6) % 4;
    this.bunny.texture = gridTexture(rabbitGrid(bunnyFrame,bunnyAction), `bunny:${bunnyAction}:${bunnyFrame}`); this.bunny.visible = !state.paused;
    this.bunny.scale.set(.5 * this.rabbit.facing,.5); this.bunny.tint = dark ? '#ddd0bb' : '#ffffff';
    const hop = this.rabbit.hopping && !state.sleeping ? Math.abs(Math.sin(this.rabbit.phase * 9)) * (this.rabbit.playing ? 6 : 3) : 0;
    this.bunny.position.set(this.rabbit.x, ROOM_FLOOR + 4 - hop);
    for (const id of state.memory.souvenirs) { let sprite = this.souvenirs.get(id); if (!sprite) { sprite = new Sprite(gridTexture(souvenirGrid(id), `souvenir:${id}`)); sprite.zIndex = 12; sprite.scale.set(.6); this.souvenirs.set(id,sprite); this.addChild(sprite); } sprite.visible = true; sprite.position.set(47 + state.memory.souvenirs.indexOf(id) * 12, 27); }
    for (const [id,sprite] of this.souvenirs) if (!state.memory.souvenirs.includes(id as typeof state.memory.souvenirs[number])) sprite.visible = false;
    this.selection.clear(); const selected = house.furniture.find(item => item.id === this.selected);
    if (this.editing && selected) { const info = furnitureInfo(selected); this.selection.rect(selected.x - info.width * fs / 2 - 1, selected.y - info.height * fs - 1, info.width * fs + 2, info.height * fs + 2).stroke({color:'#f4dc92',width:1}); }
    const descriptions: Partial<Record<typeof action,string>> = { paint:'Ein neues kleines Kunstwerk entsteht.', 'play-toy':'Zeit für Bälle, Bauklötze und kleine Abenteuer.', stretch:'Ein wenig Klecksgymnastik tut gut.', read:'Ein richtiges Buch. Sehr wichtige Kleckslektüre.', sit:'Beine baumeln. Pläne schmieden.', water:'Die Pflanze bekommt ein Schlückchen.', 'feed-fish':'Ein winziges Festmahl für die Fische.', type:'Er tippt ausgesprochen geschäftig.', 'watch-tv':'Heute im Klecksfernsehen.', listen:'Seine Lieblingsplatte läuft.', drink:'Zeit für eine gemütliche Tasse.', warm:'Am Kamin lassen sich Gedanken auftauen.', guitar:'Ein kleines Privatkonzert.', 'rabbit-feed':'Möhrchen wird versorgt.', 'rabbit-play':'Möhrchen und Krümel spielen zusammen.' };
    document.getElementById('room-caption')!.textContent = !inside ? 'Krümel ist auf dem Weg nach Hause …' : resting ? `Pssst. ${clock.time} · Krümel schläft im Bett.` : this.life.moving ? 'Kleine Füße. Großes Zuhause.' : descriptions[action] ?? 'Krümel macht es sich gemütlich.';
    if (this.editing) document.getElementById('room-caption')!.textContent = selected ? `${furnitureInfo(selected).name} · ziehen, Farbe wechseln oder entfernen.` : `Bis zu ${MAX_FURNITURE} Möbel · wähle ein Möbel und sein Design.`;
    document.getElementById('room-rabbit-status')!.textContent = `Möhrchen · Futter ${Math.round(state.rabbit.hunger)} % · Spiellaune ${Math.round(state.rabbit.joy)} %`;
    for (const button of this.catalog.querySelectorAll('button')) (button as HTMLButtonElement).disabled = house.furniture.length >= MAX_FURNITURE;
    (document.getElementById('room-delete') as HTMLButtonElement).disabled = !selected || selected.kind === 'bed' && house.furniture.filter(item => item.kind === 'bed').length <= 1;
    (document.getElementById('room-variant') as HTMLButtonElement).disabled = !selected; (document.getElementById('room-undo') as HTMLButtonElement).disabled = !this.undo.length;
    if(this.editing)this.renderDesigns();
    for (const [id,value] of [['room-walls',house.wallpaper],['room-floors',house.floor],['room-styles',house.furnitureStyle],['room-lights',house.lights]] as const) for (const button of document.getElementById(id)!.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset.value===value));
  }
  toolRect(): Rect | null { if (!this.expanded) return null; const r=this.tools.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; }
  down(x: number,y: number): boolean {
    if (!this.expanded || !contains(this.rect,x,y)) return false;
    const local={x:(x-this.x)/this.scale.x,y:(y-this.y)/this.scale.y}, fs=FURNITURE_SCALE;
    const item=[...this.current.furniture].sort((a,b)=>b.y-a.y).find(item=>{const info=furnitureInfo(item);return contains({x:item.x-info.width*fs/2,y:item.y-info.height*fs,width:info.width*fs,height:info.height*fs},local.x,local.y);});
    if(this.editing){this.selected=item?.id??null;this.pickingNew=!item;if(item)this.catalogKind=item.kind;this.renderDesigns();if(item)this.drag={id:item.id,dx:local.x-item.x,dy:local.y-item.y,moved:false};}
    else if (Math.abs(local.x-this.rabbit.x)<8 && local.y>ROOM_FLOOR-12) {this.rabbit.play();this.life.walkTo(this.rabbit.x-12);this.life.action='rabbit-play';this.bridge.careRabbit('play');}
    else if(item?.kind==='bed'){if(this.state.sleeping){this.bridge.command('stay-awake');this.life.walkTo(item.x+22);}else this.bridge.command('sleep');}
    else if(item?.kind==='lamp'){this.save({...this.current,lights:this.current.lights==='on'?'off':'on'});this.life.interact(item);}
    else {if(item)this.life.interact(item);else{this.pendingX=local.x;this.life.walkTo(local.x);}if(this.state.sleeping)this.bridge.command('stay-awake');if(!this.state.room.inside)this.bridge.command('home');}
    return true;
  }
  move(x:number,y:number){if(!this.drag)return;const item=this.current.furniture.find(item=>item.id===this.drag!.id);if(!item)return;const next=clampFurniture({...item,x:(x-this.x)/this.scale.x-this.drag.dx,y:(y-this.y)/this.scale.y-this.drag.dy},this.current.furnitureScale);this.drag.moved=this.drag.moved||item.x!==next.x||item.y!==next.y;this.draft={...this.current,furniture:this.current.furniture.map(item=>item.id===next.id?next:item)};}
  up(){if(this.drag?.moved&&this.draft)this.save(this.draft);this.drag=null;}
  get dragging(){return !!this.drag;}
}
