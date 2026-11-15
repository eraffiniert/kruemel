import { paintingCanvas, paintingStep } from '../core/painting.ts';
import { hygieneAnchors, BATH_ACTIONS, washingStep, toiletSample, bathWater } from '../core/hygiene.ts';
import { drawDailyProps, drawHygiene, hygieneFront, artworkGrid } from './routine-art.ts';
import { WALLS, FLOORS, GROUPS, STYLES, editorPlacement } from '../core/decor.ts';
import { materialSample } from '../shared/surface-art.ts';
import { paintPixelCanvas } from './canvas-pixels.ts';
import { DailyLife, DAILY_KINDS, DAILY_NAMES, availableDaily } from '../core/daily-life.ts';
import { albumPicture, albumImageKey, ALBUM_WIDTH, ALBUM_HEIGHT } from '../shared/album-art.ts';
import { WeatherScene } from './weather-scene.ts';
import { weatherProfile } from '../core/weather-effects.ts';
import { fridgeSample, kitchenStep } from '../core/kitchen.ts';
import { mealSample } from '../shared/animation.ts';
import { doorOpenness } from '../core/portals.ts';
import { doorGrid } from '../shared/door-art.ts';
import { furnitureDepth, residentDepth } from '../core/room-depth.ts';
import { roomBounds, utilityZone, gardenLanterns } from '../core/room-layout.ts';
import { fillRoomLighting } from '../shared/room-lighting.ts';
import type { PixelGrid } from '../shared/pixels.ts';
import { paintIntention, hasIntention, intentionLabel } from '../shared/intention-art.ts';
import { portals, placement, roomLightMode, lampOn } from '../core/rooms.ts';
import { activeWeather, daylight, weatherKind, weatherLabel } from '../core/weather.ts';
import { Container, Graphics, Sprite } from 'pixi.js';
import { clampFurniture, clampZoneFurniture, resolveSupports, defaultHouse, FURNITURE, furnitureInfo, furnitureDesigns, furnitureSeat, FURNITURE_SCALE, MAX_FURNITURE, ROOM_FLOOR, ROOM_HEIGHT, ROOM_WIDTH, ROOM_DOOR_X, ROOM_LADDER_X, RoomLife, zoneHouse, ZONE_NAMES } from '../core/house.ts';
import { RabbitLife, RabbitDuo } from '../core/rabbit.ts';
import { moodOf } from '../core/emotions.ts';
import { levelInfo } from '../core/state.ts';
import { furnitureGrid, rabbitGrid, roomGrid, souvenirGrid } from '../shared/interior-art.ts';
import { sleepingFaceGrid } from '../shared/art.ts';
import { zoneGrid } from '../shared/living-art.ts';
import { animationSample } from '../shared/animation.ts';
import { musicBeat, MusicSession } from '../core/music.ts';
import type { SoundBank } from './sound.ts';
import { contains } from '../shared/geometry.ts';
import type { ClockStatus, DesktopBridge, FurnitureKind, HouseState, HouseZone, Furnishing, PetState, Pose, Rect, World, MusicFrame, FurnitureStyle, DailyRoutine, WallMaterial, FloorMaterial } from '../shared/types.ts';
import { gridTexture, makeGlyph, PixelPet, PixelLayer } from './sprite.ts';

const FRONT_ACTIONS=new Set(['cook','fetch-food','eat-snack','wash','fill','dry','toothbrush','bathe','toilet','flush','brush','pour','paint-clean','vinyl-load','vinyl-unload','paint','bath-enter','bath-exit']);

export class HouseInterior extends Container {
  expanded = false; editing = false; rect: Rect = { x: 0, y: 0, width: 1, height: 1 };
  readonly life = new RoomLife(); readonly rabbit = new RabbitLife();
  zone:HouseZone='home';readonly duo=new RabbitDuo();private crossing:{to:HouseZone;from:HouseZone;after?:HouseZone;phase:number;age:number;duration:number;startY:number;exitY:number;entryY:number}|null=null;
  private weatherScene:WeatherScene;private weatherEffects=new Graphics();private shadeLayer=new PixelLayer(ROOM_WIDTH,ROOM_HEIGHT);private warmLayer=new PixelLayer(ROOM_WIDTH,ROOM_HEIGHT);private shade=new Sprite(this.shadeLayer.texture);private warmth=new Sprite(this.warmLayer.texture);private doors=new Container();private doorSprites=new Map<string,Sprite>();private backgroundGrid:PixelGrid=[];private hoverItem:string|null=null;private hoverAt=0;private remove=document.getElementById('room-remove') as HTMLButtonElement;private ghost=new Sprite();private preview:Furnishing|null=null;private previewValid=false;private hoverPortal:ReturnType<typeof portals>[number]|null=null;private autoLit=new Set<HouseZone>();private record:string|null=null;private quietMusicUntil=0;private recordBeat=0;private session=new MusicSession();private mealAt=-600;private weatherSceneAt=-600;private roomEventAt=0;private enteredState=false;private pointer={x:-100,y:-100};private shadeKey='';private intentKey='';private postcardKey='';private postcardPaints=0;private outdoorLight=1;private weatherWatching=0;private warmAfterWeather=false;private shadeAt=-120;
  private bathFront=new Sprite();private hygieneEffects=new Graphics();private painting=new Sprite();private paintingKey='';private workLift=0;private atmosphere=new Graphics();private heldProps=new Graphics();private postcard=new Sprite();private stepAt=0;private zoneAge=0;private book:{x:number;y:number;until:number;zone:HouseZone;holder:string}|null=null;
  private inspired:{kind:'artist'|'botanist';started:boolean;age:number}|null=null;private atmosphereAt=-1;
  private beat:ReturnType<typeof musicBeat>=null;
  private background = new Sprite(); private actor = new PixelPet(.7); private face = new Sprite(); private bunny = new Sprite(); private selection = new Graphics();
  private objects = new Map<string, { sprite: Sprite; key: string }>(); private souvenirs = new Map<string, Sprite>(); private zeds = [makeGlyph('z'), makeGlyph('Z')];
  private roomEffects = [makeGlyph('music'), makeGlyph('music'), makeGlyph('dust'), makeGlyph('dust'), makeGlyph('dust'), makeGlyph('ball')];
  private tools = document.querySelector<HTMLElement>('#room-tools')!; private catalog = document.querySelector<HTMLElement>('#room-catalog')!;
  private selected: string | null = null; private draft: HouseState | null = null; private undo: HouseState[] = [];
  private localHouse: HouseState | null = null; private editVersion = 0;
  private drag: { id: string; dx: number; dy: number; moved: boolean } | null = null;
  private state!: PetState; private backgroundKey = ''; private frameClock = 0; private pendingX: number | null = null;
  readonly daily=new DailyLife();private dailyRabbitStep=-1;private dirtyToilet:string|null=null;private switchDesired:boolean|null=null;private dailyAt=0;private lastSleeping=false;private pendingBedtime=false;private pendingMorning=false;private dailyReceipt='';private dailyPlace='';private pane:'furniture'|'walls'|'floors'='furniture';private category='living';private chosenStyle:FurnitureStyle='country';private chosenColor=0;private editorKey='';private materialKey='';private materialGroup='';private surfacePreview:Partial<Pick<HouseState,'wallpaper'|'floor'>>|null=null;private lightHoldUntil=0;
  private catalogKind:FurnitureKind='bed';private pickingNew=true;private designKey='';
  private offersHouse:HouseState|null=null;private offersWeather='';private offers:DailyRoutine[]=[];
  private careAction = ''; private careAt = 0; private catalogKey = '';
  constructor(private bridge: DesktopBridge,private sounds?:SoundBank) {
    super();this.weatherScene=new WeatherScene(sounds);this.addChild(...this.weatherScene.layers); this.sortableChildren = true; this.visible = false;
    this.background.zIndex = 0; this.actor.zIndex = ROOM_HEIGHT + 2; this.face.zIndex = ROOM_HEIGHT + 3; this.bunny.zIndex = ROOM_HEIGHT + 4; this.selection.zIndex = 150;
    this.face.anchor.set(.5, 1); this.bunny.anchor.set(.5, 1); this.addChild(this.background, this.actor, this.face, this.bunny, this.selection);
    this.atmosphere.zIndex=132;this.bathFront.anchor.set(.5,1);this.bathFront.scale.set(FURNITURE_SCALE);this.bathFront.visible=false;this.painting.anchor.set(.5,1);this.painting.zIndex=11;this.painting.scale.set(.6);this.painting.visible=false;this.addChild(this.bathFront,this.hygieneEffects,this.painting);this.hygieneEffects.eventMode='none';this.bathFront.eventMode='none';this.painting.eventMode='none';this.postcard.zIndex=10;this.postcard.anchor.set(.5,1);this.postcard.visible=false;this.addChild(this.postcard,this.atmosphere,this.heldProps,this.weatherEffects,this.doors,this.shade,this.warmth,this.ghost);this.weatherEffects.zIndex=4;this.doors.zIndex=3;this.shade.zIndex=148;this.warmth.zIndex=149;for(const effect of[this.weatherEffects,this.doors,this.shade,this.warmth,this.atmosphere,this.heldProps])effect.eventMode='none';this.ghost.zIndex=151;this.ghost.anchor.set(.5,1);this.ghost.scale.set(FURNITURE_SCALE);this.ghost.visible=false;
    for (const z of this.zeds) { z.zIndex = 140; z.scale.set(.5); this.addChild(z); }
    for (const effect of this.roomEffects) { effect.zIndex = 135; effect.scale.set(.4); this.addChild(effect); }
    const action = (id: string, fn: () => void) => document.getElementById(id)!.addEventListener('click', fn);
    action('room-close', () => bridge.command('close-house')); action('room-leave', () => bridge.command('wake')); action('room-bed', () => {if(!this.startDaily('bedtime'))bridge.command('sleep');});
    action('room-rabbit-feed', () => { bridge.command('rabbit-feed'); this.rabbit.feed(this.current.furniture.find(f => f.kind === 'carrot-bowl')?.x ?? 143); });
    action('room-rabbit-play', () => { bridge.command('rabbit-play'); this.rabbit.play(); });
    action('room-edit',()=>{this.editing=!this.editing;if(this.editing){this.cancelDaily();this.life.walkTo(this.life.x,this.life.y);this.category=this.zone==='bathroom'?'bathroom':this.zone==='kitchen'?'kitchen':'living';this.catalogKey='';this.catalogKind=GROUPS[this.category].kinds[0];this.pane='furniture';}this.catalog.hidden=!this.editing;document.getElementById('room-config')!.hidden=!this.editing;document.getElementById('room-palette')!.hidden=!this.editing;document.getElementById('room-edit')!.setAttribute('aria-pressed',String(this.editing));document.getElementById('room-edit')!.textContent=this.editing?'EINRICHTEN ▴':'EINRICHTEN ▾';this.preview=null;this.renderDesigns();});
    action('room-use',()=>{const item=this.current.furniture.find(f=>f.id===this.selected);if(item){this.editing=false;this.catalog.hidden=true;document.getElementById('room-config')!.hidden=true;this.use(item);}});
    action('room-duplicate',()=>{const item=this.current.furniture.find(f=>f.id===this.selected);if(item){this.preview={...item,id:this.newId()};this.pickingNew=true;this.selected=null;this.designKey='';this.renderDesigns();}});
    action('room-move',()=>{this.preview=null;document.getElementById('room-caption')!.textContent='Ziehe das markierte Möbel an seinen neuen Platz.';});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){this.preview=null;this.ghost.visible=false;this.drag=null;this.draft=null;}});
    action('room-variant', () => { const house = this.current, item = house.furniture.find(item => item.id === this.selected); if (item) this.save({ ...house, furniture: house.furniture.map(f => f.id === item.id ? { ...f, variant: (f.variant + 1) % 3 } : f) }); });
    action('room-delete',()=>this.removeItem(this.selected));this.remove.addEventListener('click',e=>{e.stopPropagation();this.removeItem(this.remove.dataset.id??null);});
    action('room-undo', () => { const previous = this.undo.pop(); if (previous) this.save(previous, false,true); });
    for(const button of document.querySelectorAll<HTMLButtonElement>('#room-zones button'))button.addEventListener('click',()=>this.requestZone(button.dataset.zone as HouseZone));
    for(const b of document.querySelectorAll<HTMLButtonElement>('[data-pane]'))b.addEventListener('click',()=>{this.pane=b.dataset.pane as typeof this.pane;this.surfacePreview=null;this.materialKey='';this.materialGroup='';this.renderCatalog();});
    for(const [key,g]of Object.entries(GROUPS)){const b=document.createElement('button');b.textContent=g.name;b.dataset.group=key;b.addEventListener('click',()=>{this.category=key;this.catalogKey='';this.renderCatalog();});document.getElementById('room-groups')!.appendChild(b);}
    for(const [style,name]of Object.entries(STYLES)){const b=document.createElement('button');b.textContent=name;b.dataset.value=style;b.addEventListener('click',()=>{this.chosenStyle=style as FurnitureStyle;this.applyItemAppearance({style:this.chosenStyle});});document.getElementById('room-styles')!.appendChild(b);}
    for(let i=0;i<3;i++){const b=document.createElement('button');b.dataset.color=String(i);b.title=['Nebelblau','Warmes Rosé','Blattgrün'][i];b.setAttribute('aria-label',b.title);b.innerHTML='<span style="background:'+['#91acb0','#bf938b','#a7b98a'][i]+'"></span>';b.addEventListener('click',()=>{this.chosenColor=i;this.applyItemAppearance({variant:i});});document.getElementById('room-colors')!.appendChild(b);}
    for(const kind of DAILY_KINDS){const b=document.createElement('button');b.dataset.daily=kind;b.textContent=DAILY_NAMES[kind];b.addEventListener('click',()=>{(document.getElementById('room-daily-menu')as HTMLDetailsElement).open=false;this.startDaily(kind);});document.getElementById('room-daily-list')!.appendChild(b);}
    action('room-daily-cancel',()=>this.cancelDaily());

  }
  private get full(){return this.draft??this.localHouse??this.state.house;}
  private get current() { return zoneHouse(this.full,this.zone); }
  private get behaviorHouse(){const house=this.current;return this.state.settings.memoryEnabled?house:{...house,preferences:undefined};}
  private mergeZone(house:HouseState){return{...house,wallpaper:this.full.wallpaper,floor:this.full.floor,furniture:this.zone==='home'?house.furniture:this.full.furniture,rooms:this.zone==='home'?house.rooms:{...this.full.rooms,[this.zone]:house.furniture}};}

  setExpanded(expanded: boolean) { this.expanded = expanded;if(!expanded)this.weatherScene.stop(); this.visible = expanded; this.tools.hidden = !expanded; this.editing=false;this.catalog.hidden=true;document.getElementById('room-config')!.hidden=true;document.getElementById('room-palette')!.hidden=true;document.getElementById('room-edit')!.setAttribute('aria-pressed','false');document.getElementById('room-edit')!.textContent='EINRICHTEN ▾';this.remove.hidden=true;if (!expanded) {this.catalog.replaceChildren();document.getElementById('room-designs')!.replaceChildren();document.getElementById('room-walls')!.replaceChildren();document.getElementById('room-floors')!.replaceChildren();this.catalogKey='';this.designKey='';this.materialKey=''; this.drag = null; this.draft = null;this.preview=null;document.getElementById('room-portal')!.hidden=true;document.getElementById('room-intent')!.hidden=true; } }
  private setLifeBounds(){const b=roomBounds(this.zone);this.life.bounds={left:b.x+16,right:b.x+b.width-16,top:utilityZone(this.zone)?104:this.zone==='garden'?121:98,bottom:138};}
  entered(x?: number,y=ROOM_FLOOR) { this.setLifeBounds();this.life.enter(x,y); if (this.pendingX !== null) { this.life.walkTo(this.pendingX); this.pendingX = null; } }
  entrance(){const p=portals(this.zone)[0];return{local:{...p.foot},x:this.x+p.foot.x*this.scale.x,y:this.y+p.foot.y*this.scale.y};}
  private save(house: HouseState, rememberUndo = true,whole=false) {
    if (rememberUndo) this.undo = [...this.undo, structuredClone(this.localHouse ?? this.state.house)].slice(-20);
    house=resolveSupports(house);if(!whole)house=this.mergeZone(house);
    const version = ++this.editVersion; this.localHouse = house; this.draft = house;
    void this.bridge.setHouse(house).then(saved => { if (version === this.editVersion) { this.localHouse = saved; this.draft = null; } }).catch(() => { if (version === this.editVersion) { this.localHouse = null; this.draft = null; document.getElementById('room-caption')!.textContent = 'Konnte gerade nicht speichern. Versuch es noch einmal.'; } });
  }
  private removeItem(id:string|null){const house=this.current,item=house.furniture.find(f=>f.id===id);if(!item||this.zone==='home'&&item.kind==='bed'&&house.furniture.filter(f=>f.kind==='bed').length<2)return;this.selected=null;this.hoverItem=null;this.remove.hidden=true;this.save({...house,furniture:house.furniture.filter(f=>f.id!==id)});}
  private hitFurniture(x:number,y:number){return [...this.current.furniture].sort((a,b)=>furnitureDepth(a)-furnitureDepth(b)).reverse().find(item=>{const info=furnitureInfo(item);return contains({x:item.x-info.width*FURNITURE_SCALE/2,y:item.y-info.height*FURNITURE_SCALE,width:info.width*FURNITURE_SCALE,height:info.height*FURNITURE_SCALE},x,y);});}
  private newId(){return `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;}
  private add(kind:FurnitureKind,design='classic'){
    if(this.current.furniture.length>=MAX_FURNITURE)return;
    this.preview=clampFurniture({id:this.newId(),kind,design,x:128,y:ROOM_FLOOR,variant:this.chosenColor,style:this.chosenStyle});this.pickingNew=true;this.selected=null;
  }
  private use(item:Furnishing){
    const wasPlaying=item.kind==='record-player'&&this.record===item.id;this.preview=null;this.ghost.visible=false;this.duo.cancel();this.inspired=null;this.zoneAge=0;this.roomEventAt=0;this.cancelDaily();
    if(item.kind==='bookshelf'&&this.startDaily('tea-reading',item.id))return;
    if(item.kind==='plant'&&this.startDaily('plant-care',item.id))return;
    if(item.kind==='desk'&&item.design==='easel'&&this.startDaily('painting',item.id))return;
    if(['carrot-bowl','water-bowl','rabbit-bed'].includes(item.kind)&&this.startDaily('rabbit-care',item.id))return;
    if(wasPlaying){this.record=null;this.life.walkTo(this.life.x,this.life.y);return;}
    if(item.kind==='record-player'&&this.record!==item.id&&this.startDaily('record-night',item.id))return;
    if(item.kind==='lamp'){this.lightHoldUntil=this.frameClock+60;
      const on=lampOn(this.current,item,this.zone,this.autoLit.has(this.zone));this.switchDesired=!on;
      this.save({...this.current,lampStates:{...this.full.lampStates,[item.id]:!on},roomLights:{...this.full.roomLights,[this.zone]:'auto'}});
      this.life.interact(item,this.behaviorHouse,'switch');
    }else{this.life.interact(item,this.behaviorHouse);if(this.outdoorLight<.45&&this.frameClock>this.lightHoldUntil&&!this.autoLit.has(this.zone)&&roomLightMode(this.current,this.zone)==='auto'){const lamp=this.current.furniture.find(f=>f.kind==='lamp');if(lamp)this.life.before(lamp,'switch');}}
  }
  private applyItemAppearance(value:Partial<Furnishing>){
    const item=this.current.furniture.find(f=>f.id===this.selected);if(!this.pickingNew&&item)this.save({...this.current,furniture:this.current.furniture.map(f=>f.id===item.id?{...f,...value}:f)});else if(this.preview)this.preview={...this.preview,...value};this.designKey='';this.renderDesigns();
  }
  private renderCatalog(){
    if(!this.state)return;document.getElementById('room-furniture-pane')!.hidden=this.pane!=='furniture';document.getElementById('room-material-pane')!.hidden=this.pane==='furniture';
    for(const b of document.querySelectorAll<HTMLButtonElement>('[data-pane]'))b.setAttribute('aria-pressed',String(b.dataset.pane===this.pane));
    const key=this.category+':'+this.editing;if(key!==this.catalogKey){this.catalogKey=key;this.catalog.replaceChildren();if(this.editing)for(const info of FURNITURE.filter(f=>GROUPS[this.category].kinds.includes(f.kind))){const b=document.createElement('button');b.dataset.furniture=info.kind;b.title=info.name;const c=document.createElement('canvas');paintPixelCanvas(c,furnitureGrid(info.kind));const label=document.createElement('span');label.textContent=info.name;b.append(c,label);b.addEventListener('click',()=>{this.catalogKind=info.kind;this.pickingNew=true;this.selected=null;this.add(info.kind);this.designKey='';this.renderDesigns();});this.catalog.appendChild(b);}}
    for(const b of document.querySelectorAll<HTMLButtonElement>('#room-groups button'))b.setAttribute('aria-pressed',String(b.dataset.group===this.category));
    if(this.pane!=='furniture')this.renderMaterials();
  }
  private renderMaterials(group?:string){
    const walls=this.pane==='walls',items=walls?WALLS:FLOORS;group=group||this.materialGroup||items[0].group;if(!items.some(i=>i.group===group))group=items[0].group;this.materialGroup=group;const key=this.pane+':'+group+':'+this.current.wallpaper+':'+this.current.floor;
    if(key===this.materialKey)return;this.materialKey=key;const groups=[...new Set(items.map(i=>i.group))],selected=group??groups[0],nav=document.getElementById('room-material-groups')!;nav.replaceChildren();
    for(const g of groups){const b=document.createElement('button');b.textContent=g;b.setAttribute('aria-pressed',String(g===selected));b.addEventListener('click',()=>this.renderMaterials(g));nav.appendChild(b);}
    for(const id of ['room-walls','room-floors']){document.getElementById(id)!.hidden=id!==(walls?'room-walls':'room-floors');document.getElementById(id)!.replaceChildren();}
    const root=document.getElementById(walls?'room-walls':'room-floors')!;
    for(const v of items.filter(i=>i.group===selected)){const b=document.createElement('button');b.dataset.value=v.id;b.setAttribute('aria-pressed',String(v.id===(walls?this.current.wallpaper:this.current.floor)));const c=document.createElement('canvas');paintPixelCanvas(c,materialSample(v.id));const label=document.createElement('span');label.textContent=v.name;b.append(c,label);b.addEventListener('pointerenter',()=>{this.surfacePreview=walls?{wallpaper:v.id as WallMaterial}:{floor:v.id as FloorMaterial};});b.addEventListener('pointerleave',()=>{this.surfacePreview=null;});b.addEventListener('click',()=>{const finish={wallpaper:this.current.wallpaper,floor:this.current.floor,...(walls?{wallpaper:v.id as WallMaterial}:{floor:v.id as FloorMaterial})};this.surfacePreview=null;this.save({...this.current,surfaces:{...this.full.surfaces,[this.zone]:finish}});this.materialKey='';this.renderMaterials(selected);});root.appendChild(b);}
  }
  private renderDesigns(){
    if(!this.state)return;this.renderCatalog();if(this.pane!=='furniture'){document.getElementById('room-designs')!.replaceChildren();this.designKey='';return;}const item=this.current.furniture.find(f=>f.id===this.selected),kind=!this.pickingNew&&item?item.kind:this.catalogKind,style=this.pickingNew?(this.preview?.style??this.chosenStyle):(item?.style??this.current.furnitureStyle??'country'),color=(!this.pickingNew?item?.variant:this.preview?.variant)??this.chosenColor,key=`${kind}:${item?.id}:${item?.design}:${this.pickingNew}:${style}:${color}:${this.preview?.design}`;
    if(key===this.designKey)return;this.designKey=key;const root=document.getElementById('room-designs')!;root.replaceChildren();document.getElementById('room-design-label')!.textContent=this.pickingNew?'MODELL WÄHLEN · IM RAUM PLATZIEREN · ESC BEENDET':'DIESES MÖBEL GESTALTEN';
    if(this.editing)for(const d of furnitureDesigns(kind)){const b=document.createElement('button');b.dataset.design=d.id;b.setAttribute('aria-pressed',String((!this.pickingNew?item?.design:this.preview?.design)===d.id));b.title=d.name;const c=document.createElement('canvas');paintPixelCanvas(c,furnitureGrid(kind,color,0,false,12,0,style,d.id));const label=document.createElement('span');label.textContent=d.name;b.append(c,label);b.addEventListener('click',()=>{if(this.pickingNew||!item)this.add(kind,d.id);else this.save({...this.current,furniture:this.current.furniture.map(f=>f.id===item.id?clampZoneFurniture({...f,design:d.id},this.zone):f)});this.designKey='';this.renderDesigns();});root.appendChild(b);}
    for(const b of document.querySelectorAll<HTMLButtonElement>('#room-styles button'))b.setAttribute('aria-pressed',String(b.dataset.value===style));for(const b of document.querySelectorAll<HTMLButtonElement>('#room-colors button'))b.setAttribute('aria-pressed',String(Number(b.dataset.color)===color));
  }

  private get rabbitCarePoint(){const b=roomBounds(this.zone),f=this.current.furniture.find(f=>f.id===this.life.targetItem);return Math.max(b.x+10,Math.min(b.x+b.width-10,this.life.action==='rabbit-feed'?(f?.x??this.life.x):this.life.x+this.life.facing*9));}
  private get waitingForRabbit(){return this.daily.kind==='rabbit-care'&&!this.life.moving&&['rabbit-feed','brush','sit'].includes(this.life.action)&&Math.abs(this.rabbit.x-this.rabbitCarePoint)>3;}
  get residentPose():Pose{
    const a=this.life.action,target=this.current.furniture.find(f=>f.id===this.life.targetItem),seat=target&&furnitureSeat(target);
    if((this.crossing?.phase===1&&(this.zone==='attic'||this.crossing.to==='attic'))||(this.crossing?.phase===2&&this.zone==='home'&&this.crossing.from==='attic'&&this.crossing.age<1))return'climb';
    if(this.life.moving||this.crossing?.phase===0)return'walk';
    if(this.waitingForRabbit)return'look';if(this.daily.kind==='rabbit-care'&&a==='sit')return'love';
    if(this.daily.active&&this.life.moving)return'walk';if(a==='wash'||a==='fill'||a==='paint-clean')return'wash';if(a==='dry')return'dry';if(a==='toothbrush')return'toothbrush';if(a==='brush')return'brush';if(a==='pour'||a==='water')return'pour';if(a==='bathe')return'bathe';if(a==='flush')return'flush';if(a==='toilet')return'toilet';if(a==='vinyl-load'||a==='vinyl-unload')return'vinyl';if(a==='collect'||a==='dress'||a==='undress'||a==='bath-fill'||a==='bath-drain')return'reach';if(a==='bath-enter'||a==='bath-exit')return'climb';if(a==='brew')return'look';if(a==='inspect'&&target?.kind==='toilet')return'reach';
    if(a==='eat-meal'||a==='eat-snack')return'eat';if(a==='cook')return target?.kind==='counter'?'knead':'cook';if(a==='fetch-food')return'reach';if(this.beat)return'dance';
    return this.duo.pose??(a==='paint'?'paint':a==='stretch'?(seat?'recline':'stretch'):a==='play-toy'?'proud':a==='read'?(seat?'read-seated':'read'):a==='sit'?(seat?'perch':'sit'):a==='watch-tv'?'sit':a==='drink'?'drink':a==='type'?'type':a==='guitar'?'guitar':a==='listen'||a==='rabbit-play'?'dance':a==='feed-fish'||a==='rabbit-feed'?'wave':a==='warm'?'stretch':'look');
  }
  get residentFrame(){return this.beat?Math.floor(this.beat.phase*8):animationSample(this.residentPose,this.frameClock).frame;}
  get dancing(){return !!this.beat;}
  get music(){return this.beat;}
  footPoint(){return{x:this.x+this.actor.x*this.scale.x,y:this.y+this.actor.y*this.scale.y};}
  snapshot(){const target=this.current.furniture.find(f=>f.id===this.life.targetItem),c=this.crossing;return{rabbit:{x:this.rabbit.x,target:this.rabbit.target,waiting:this.waitingForRabbit},painting:{visible:this.painting.visible,depth:this.painting.zIndex,key:this.paintingKey,x:this.painting.x,y:this.painting.y,width:this.painting.width,height:this.painting.height},hygiene:{alpha:this.actor.alpha,front:this.bathFront.visible,drop:this.life.action==='toilet'?toiletSample(this.life.actionElapsed):null,water:bathWater(this.life.action,this.life.actionElapsed)},daily:{kind:this.daily.kind,index:this.daily.index,carry:this.daily.carry,step:this.daily.step,pajamas:this.daily.pajamas,paintStain:this.daily.paintStain},menu:{x:this.tools.offsetLeft,y:this.tools.offsetTop,width:this.tools.offsetWidth,height:this.tools.offsetHeight},zone:this.zone,pointer:this.pointer,hoverPortal:this.hoverPortal?.to,editing:this.editing,width:ROOM_WIDTH,height:ROOM_HEIGHT,rect:this.rect,origin:{x:this.x,y:this.y,scale:this.scale.x},bounds:roomBounds(this.zone),lightMode:roomLightMode(this.current,this.zone),actor:{x:this.actor.x,y:this.actor.y,facing:this.life.facing,moving:this.life.moving,destination:{x:this.life.target,y:this.life.targetY},pose:this.residentPose,depth:this.actor.zIndex,workStep:this.workLift,danceMove:this.actor.danceMove,danceChoice:this.actor.danceChoice},action:this.life.action,actionElapsed:this.life.actionElapsed,carryingSnack:this.life.carryingSnack,weather:this.weatherScene.snapshot(),postcard:{visible:this.postcard.visible,key:this.postcardKey,paints:this.postcardPaints,width:this.postcard.width,height:this.postcard.height},crossing:c?{from:c.from,to:c.to,phase:c.phase,age:c.age,exitY:c.exitY}:null,target:target?{id:target.id,x:target.x,y:target.y,kind:target.kind,design:target.design,seat:furnitureSeat(target)}:null};}
  rabbitAction(action: 'feed' | 'play') {this.duo.cancel();if (action === 'feed') this.rabbit.feed(this.state?this.current.furniture.find(f => f.kind === 'carrot-bowl')?.x??143:143); else {this.rabbit.play();this.duo.request();} }
  cancelDaily(){if(this.daily.active){this.bridge.lifeEvent('daily-cancel',this.daily.token);this.life.walkTo(this.life.x,this.life.y);if(this.crossing){this.crossing.after=undefined;if(this.crossing.phase===0)this.crossing=null;}}this.daily.cancel();this.dailyReceipt='';this.record=null;}
  private dailyOffers(){const house=this.full,w=activeWeather(this.state.settings,this.state.weather),rain=!!w&&(w.rain>0||w.snow>0),night=this.outdoorLight<.3,key=rain+':'+night;if(house!==this.offersHouse||key!==this.offersWeather){this.offersHouse=house;this.offersWeather=key;this.offers=availableDaily(house,{rain,night});}return this.offers;}
  startDaily(kind:DailyRoutine|'morning',targetId?:string){
    if(!this.state||this.state.paused||this.state.focused||this.editing||this.crossing)return false;
    const w=activeWeather(this.state.settings,this.state.weather),rain=!!w&&(w.rain>0||w.snow>0),subject=this.state.memory.interests.nature?'nature':this.state.memory.interests.animal?'animal':'art',token=crypto.randomUUID();
    if(!this.daily.start(kind,this.full,{rain,night:this.outdoorLight<.3,subject,seed:Math.floor(Math.random()*100000),targetId},token))return false;
    this.duo.cancel();this.inspired=null;this.roomEventAt=0;this.life.walkTo(this.life.x,this.life.y);this.record=null;this.dailyAt=this.frameClock;this.dailyRabbitStep=-1;this.dailyPlace='';if(kind!=='morning')this.bridge.lifeEvent('daily-start',kind+'|'+token+'|'+this.daily.seed+'|'+(targetId??''));return true;
  }
  private tickDaily(dt:number,inside:boolean,paused:boolean){
    if(!this.daily.active)return;if(!inside||this.editing||this.state.focused){this.cancelDaily();return;}if(paused)return;this.daily.age+=dt;
    if(this.daily.age>360||!this.daily.validate(this.full)){this.cancelDaily();return;}const step=this.daily.step;if(!step||this.crossing)return;
    if(step.zone!==this.zone){this.requestZone(step.zone,true,true);return;}if(this.daily.started||this.life.busy||this.life.moving)return;
    const item=this.current.furniture.find(f=>f.id===step.id);if(!item){this.cancelDaily();return;}
    if(this.outdoorLight<.45&&this.frameClock>this.lightHoldUntil&&!this.autoLit.has(this.zone)&&step.effect!=='lights-out'&&step.action!=='bed'){
      const lamp=this.current.furniture.find(f=>f.kind==='lamp');if(lamp){this.life.perform(lamp,this.behaviorHouse,'switch',.7);return;}
    }
    if(this.outdoorLight>.75&&this.frameClock>this.lightHoldUntil&&step.effect!=='lights-out'){const lamp=this.current.furniture.find(f=>f.kind==='lamp'&&this.full.lampStates?.[f.id]===true);if(lamp){this.switchDesired=false;this.life.perform(lamp,this.behaviorHouse,'switch',.7);return;}}
    this.daily.started=true;this.life.perform(item,this.behaviorHouse,step.action,step.seconds);if(['read','drink'].includes(step.action))this.dailyPlace=item.id;
  }
  requestZone(to:HouseZone,sleeping=false,routine=false){
    if(to===this.zone||this.crossing)return;if(!routine)this.cancelDaily();this.duo.cancel();this.drag=null;this.draft=null;this.selected=null;this.preview=null;this.surfacePreview=null;
    if(this.state?.sleeping&&!sleeping)this.bridge.command('stay-awake');
    const after=this.zone!=='home'&&to!=='home'?to:undefined;if(after)to='home';
    const portal=portals(this.zone).find(p=>p.to===to)!,x=portal.foot.x,exitY=portal.foot.y,startY=this.actor.y||ROOM_FLOOR;
    this.zoneAge=0;this.crossing={to,from:this.zone,after,phase:0,age:0,startY,exitY,entryY:ROOM_FLOOR,duration:Math.max(.4,Math.abs(x-this.life.x)/24,Math.abs(exitY-startY)/24)};this.life.walkTo(x,exitY);
  }
  quietMusic(seconds=8){this.quietMusicUntil=this.frameClock+seconds;this.session.reset();}
  plan(id:string){if(id.startsWith('daily:')&&DAILY_KINDS.includes(id.slice(6)as DailyRoutine)){if(!this.daily.active&&!this.life.busy&&!this.beat)this.startDaily(id.slice(6)as DailyRoutine);return;}if(!this.state||!this.state.settings.aiAgency||this.state.paused||this.state.focused||this.state.sleeping||this.crossing||this.editing||this.life.busy||this.beat)return;const item=this.current.furniture.find(f=>f.id===id);if(!item||item.kind==='lamp'&&roomLightMode(this.current,this.zone)!=='auto')return;if(item.kind==='bed')this.bridge.command('sleep');else if(item.kind==='lamp'){if(this.full.lampStates?.[item.id]!==false)this.life.interact(item,this.behaviorHouse,'switch');}else this.use(item);}
  inspiration(kind:'artist'|'botanist'){if(this.beat||this.daily.active)return;if(this.startDaily(kind==='artist'?'painting':'plant-care'))return;this.inspired={kind,started:false,age:0};const zone=kind==='artist'?'attic':'garden';if(this.zone!==zone)this.requestZone(zone);}
  update(state: PetState, world: World, clock: ClockStatus, dt: number, inside: boolean, music?:MusicFrame) {
    this.state = state;let layout=roomBounds(this.zone);this.life.bounds={left:layout.x+16,right:layout.x+layout.width-16,top:utilityZone(this.zone)?104:this.zone==='garden'?121:98,bottom:138};if(!this.enteredState){this.enteredState=true;this.zone=state.room.zone??'home';this.lastSleeping=state.sleeping;this.life.enter(state.room.x);} const paused = state.paused || !!world.locked; if (!paused) this.frameClock += dt;
    if (this.localHouse && JSON.stringify(state.house) === JSON.stringify(this.localHouse)) this.localHouse = null;
    if(inside&&!paused)this.zoneAge+=dt;
    if((world.locked||state.rest.kind||state.sleeping&&!this.daily.isBedtime)&&this.daily.active)this.cancelDaily();
    if(state.sleeping&&!this.lastSleeping&&!state.rest.kind&&this.frameClock-this.dailyAt>3)this.pendingBedtime=true;
    if(!state.sleeping&&this.lastSleeping){this.pendingMorning=true;this.pendingBedtime=false;}
    if(inside&&!paused&&!this.editing&&!this.crossing){if(this.pendingBedtime&&state.sleeping&&!state.rest.kind&&this.startDaily('bedtime'))this.pendingBedtime=false;else if(this.pendingMorning&&!state.sleeping&&this.startDaily('morning'))this.pendingMorning=false;}
    this.lastSleeping=state.sleeping;
    const sleeping=state.sleeping&&!this.daily.isBedtime;
    if(sleeping){this.inspired=null;if(this.crossing?.to!=='home')this.crossing=null;}
    if(inside&&sleeping&&this.zone!=='home'&&!this.crossing)this.requestZone('home',true);
    const weather=activeWeather(state.settings,state.weather),light=daylight(weather,clock.night),canAct=inside&&!paused&&!sleeping&&!state.focused&&!this.editing&&!this.crossing&&!this.duo.kind&&!this.inspired;
    if(this.record&&!this.current.furniture.some(f=>f.id===this.record)||sleeping)this.record=null;
    this.outdoorLight=light;
    if(this.daily.step?.action==='vinyl-unload')this.record=null;
    if(this.life.action==='listen'&&!this.life.moving){const source=this.current.furniture.find(f=>f.id===this.life.targetItem&&f.kind==='record-player');if(source)this.record=source.id;}
    const canDance=canAct&&(!this.daily.active||this.daily.step?.action==='listen')&&this.frameClock>this.quietMusicUntil&&!this.life.moving&&['wander','listen'].includes(this.life.action);
    this.beat=this.record&&canDance?{phase:(this.frameClock%(.6))/.6,strength:.5,beatAt:0}:music?this.session.update(music,state.settings.musicDance,canDance):null;
    if(this.record&&state.settings.houseMusic&&inside&&!paused&&!sleeping){const beat=Math.floor(this.frameClock/.6);if(beat!==this.recordBeat){this.recordBeat=beat;this.sounds?.recordNote(beat);}}
    if(canAct&&this.zone==='garden'&&light<.45&&this.frameClock>this.lightHoldUntil&&roomLightMode(this.current,this.zone)==='auto')this.autoLit.add('garden');
    if(canAct&&light>.75&&this.frameClock>this.lightHoldUntil)this.autoLit.delete('garden');
    if(canAct&&!this.daily.active&&!this.life.busy&&!this.beat){
      if(light>.75&&this.frameClock>this.lightHoldUntil){const lamp=this.current.furniture.find(f=>f.kind==='lamp'&&this.full.lampStates?.[f.id]===true);if(lamp){this.switchDesired=false;this.life.interact(lamp,this.behaviorHouse,'switch');}}
      if(light<.45&&this.frameClock>this.lightHoldUntil&&!this.autoLit.has(this.zone)&&roomLightMode(this.current,this.zone)==='auto'){const lamp=this.current.furniture.find(f=>f.kind==='lamp');if(lamp)this.life.interact(lamp,this.behaviorHouse,'switch');}
      if(!this.life.busy&&state.fullness<40&&this.frameClock-this.mealAt>180){if(this.zone!=='kitchen')this.requestZone('kitchen');else{this.mealAt=this.frameClock;this.life.routine('meal',this.behaviorHouse);}}
    }
    if(canAct&&!this.daily.active&&this.zone==='garden'&&weather&&weather.temperature>28&&!this.life.busy&&!this.beat&&this.frameClock-this.shadeAt>120){const seat=this.current.furniture.find(f=>f.kind==='chair');if(seat){this.shadeAt=this.frameClock;this.life.interact(seat,this.behaviorHouse);}}
    if(sleeping&&this.life.resting){this.autoLit.delete(this.zone);if(this.current.furniture.some(f=>f.kind==='lamp'&&this.full.lampStates?.[f.id]===true))this.save({...this.current,lampStates:{...this.full.lampStates,...Object.fromEntries(this.current.furniture.filter(f=>f.kind==='lamp').map(f=>[f.id,false]))}},false);}
    if(inside&&!paused&&!state.sleeping&&!this.editing&&!this.crossing&&!this.duo.kind&&!this.inspired&&!this.life.moving&&!this.beat&&!this.life.busy&&!this.roomEventAt&&!this.daily.active&&this.zoneAge>90)this.requestZone(this.zone==='home'?'attic':this.zone==='attic'?'garden':this.zone==='garden'?'kitchen':this.zone==='kitchen'?'bathroom':'home');
    if(canAct&&!this.daily.active&&!this.life.busy&&!this.beat&&this.frameClock-this.dailyAt>180){const options=availableDaily(this.full,{rain:!!weather&&(weather.rain>0||weather.snow>0),night:light<.3}).filter(k=>k!=='bedtime'&&(!state.life.daily?.[k]||Date.now()-state.life.daily[k]!.at>600000));if(options.length)this.startDaily(options[Math.floor(Math.random()*options.length)]);else this.dailyAt=this.frameClock;}
    this.tickDaily(dt,inside,paused);
    if(this.daily.kind==='rabbit-care'&&this.daily.started&&!this.life.moving&&this.dailyRabbitStep!==this.daily.index){this.dailyRabbitStep=this.daily.index;if(this.life.action==='rabbit-feed'){this.rabbit.target=this.rabbitCarePoint;this.rabbit.timer=8;}else if(this.life.action==='rabbit-play')this.rabbit.play();else if(this.life.action==='brush'){this.rabbit.target=this.rabbitCarePoint;this.rabbit.timer=6;}}
    if(this.daily.kind==='rabbit-care'&&!this.life.moving&&['rabbit-feed','brush','sit'].includes(this.life.action)){this.rabbit.target=this.rabbitCarePoint;this.rabbit.timer=5;if(this.life.action==='rabbit-feed'&&!this.waitingForRabbit)this.rabbit.eating=3;}
    if (inside) this.life.tick(this.waitingForRabbit?0:dt, this.behaviorHouse, sleeping&&this.zone==='home'&&!this.crossing, paused||this.editing&&!this.crossing,!this.duo.kind&&!this.crossing&&!this.inspired&&!this.beat&&!this.roomEventAt&&!this.daily.active);
    if(inside&&this.crossing&&!paused){
      const c=this.crossing;c.age+=dt;
      if(c.phase===0&&!this.life.moving&&c.age>=c.duration){c.phase=1;c.age=0;}
      else if(c.phase===1&&c.age>.35){this.zone=c.to;const entry=portals(this.zone).find(p=>p.to===c.from)??portals(this.zone)[0],entryX=entry.foot.x;this.setLifeBounds();this.life.enter(entryX,entry.foot.y);this.life.walkTo(ROOM_WIDTH/2);this.rabbit.x=this.rabbit.target=42;this.rabbit.timer=3;c.phase=2;c.age=0;c.entryY=entry.foot.y;c.duration=Math.max(.4,Math.abs(entryX-ROOM_WIDTH/2)/24);this.backgroundKey='';this.selected=null;this.undo=[];this.designKey='';if(this.editing){this.category=this.zone==='bathroom'?'bathroom':this.zone==='kitchen'?'kitchen':'living';this.catalogKind=GROUPS[this.category].kinds[0];this.catalogKey='';this.materialKey='';}}
      else if(c.phase===2&&c.age>.4&&!this.life.moving){const after=c.after;this.crossing=null;this.bridge.lifeEvent('visit',this.zone);if(after&&(!state.sleeping||this.daily.isBedtime))this.requestZone(after,true,this.daily.active);}
    }
    const done=this.life.takeCompleted();
    if(done&&inside){
      if(done.action==='bath-enter'||done.action==='bath-exit'){const f=this.current.furniture.find(f=>f.id===done.id);if(f){const p=done.action==='bath-enter'?hygieneAnchors(f).resident:{x:f.x+furnitureInfo(f).width*.4+10,y:Math.min(138,f.y+3)};this.life.relocate(p.x,p.y);}}
      if(done.action==='switch'){const off=this.switchDesired===false||this.daily.active&&this.daily.step?.effect==='lights-out';this.switchDesired=null;if(off){this.autoLit.delete(this.zone);this.save({...this.current,lampStates:{...this.full.lampStates,...Object.fromEntries(this.current.furniture.filter(f=>f.kind==='lamp').map(f=>[f.id,false]))}},false);}else{this.autoLit.add(this.zone);if(this.current.furniture.some(f=>f.kind==='lamp'&&this.full.lampStates?.[f.id]===false))this.save({...this.current,lampStates:{...this.full.lampStates,...Object.fromEntries(this.current.furniture.filter(f=>f.kind==='lamp').map(f=>[f.id,true]))}},false);}}
      const wasDaily=this.daily.active;this.daily.advance(done.id,done.action);const finished=this.daily.takeCompleted();
      if(finished){if(finished!=='morning'){this.bridge.lifeEvent('daily-complete',[finished,this.daily.token,this.daily.subject,this.dailyPlace].join('|'));if(finished==='bedtime')this.bridge.command('sleep');}this.dailyAt=this.frameClock;}
      if(!wasDaily){if(done.action==='eat-snack')this.bridge.lifeEvent('fridge-snack',done.id);else if(done.action==='eat-meal')this.bridge.lifeEvent('meal',done.id);else if(done.final&&['bathroom','bath'].includes(done.routine??''))this.bridge.lifeEvent('hygiene',this.zone+':'+(done.source??done.id)+':'+done.routine);else if(!done.routine&&['read','drink','sit','type','cook','wash','bathe','mirror','toilet'].includes(done.action))this.bridge.lifeEvent('furniture',`${this.zone}:${done.id}:${done.action}`);}
    }

    // Only remember weather after both friends really reach the window.
    if(canAct&&!this.daily.active&&weather&&!this.life.busy&&!this.beat&&!this.roomEventAt&&this.frameClock-this.weatherSceneAt>600&&weatherProfile(weather).type!=='clear'){
      this.weatherSceneAt=this.frameClock;this.weatherWatching=0;this.life.walkTo(this.zone==='garden'?122:190,this.zone==='garden'?126:112);this.rabbit.target=this.life.target+12;this.rabbit.timer=30;this.roomEventAt=this.frameClock;
    }
    if(this.roomEventAt){
      if(!inside||paused||state.sleeping||this.editing||this.crossing||!weather){this.roomEventAt=0;this.weatherWatching=0;}
      else{this.rabbit.target=Math.min(230,this.life.target+12);this.rabbit.timer=30;if(!this.life.moving&&Math.abs(this.rabbit.x-this.rabbit.target)<3)this.weatherWatching+=dt;if(this.weatherWatching>3){this.roomEventAt=0;this.bridge.lifeEvent('weather-scene',weatherProfile(weather).type);this.warmAfterWeather=['rain','snow'].includes(weatherKind(weather));}}
    }
    if(this.warmAfterWeather&&canAct&&!this.daily.active&&!this.roomEventAt&&!this.life.busy){const heater=this.current.furniture.find(f=>f.kind==='fireplace')??this.current.furniture.find(f=>f.kind==='sofa'||f.kind==='bed');if(heater){this.life.interact(heater,this.behaviorHouse,heater.kind==='fireplace'?'warm':'sit');this.rabbit.target=this.life.target+13;this.rabbit.timer=20;this.warmAfterWeather=false;}else if(this.zone!=='home')this.requestZone('home');else this.warmAfterWeather=false;}
    layout=roomBounds(this.zone);this.setLifeBounds();
    this.rabbit.tick(dt, ROOM_WIDTH, paused, state.sleeping);this.rabbit.x=Math.max(layout.x+10,Math.min(layout.x+layout.width-10,this.rabbit.x));this.rabbit.target=Math.max(layout.x+10,Math.min(layout.x+layout.width-10,this.rabbit.target));
    const duoDone=this.duo.tick(dt,this.life,this.rabbit,this.current.furniture,inside&&!paused&&!state.sleeping&&!this.editing&&!this.crossing&&!this.inspired&&!this.life.busy&&!this.beat&&!this.roomEventAt&&!this.daily.active);
    if(duoDone){this.bridge.lifeEvent('rabbit',duoDone);this.bridge.careRabbit(['seat','brush','slippers'].includes(duoDone)?'feed':'play');this.sounds?.play('rabbit');}
    if(this.inspired&&inside&&!this.crossing&&!paused){const inspiration=this.inspired;if(!inspiration.started){const item=this.current.furniture.find(f=>inspiration.kind==='artist'?f.kind==='desk'&&f.design==='easel':f.kind==='plant');if(item){this.duo.cancel();this.life.interact(item);inspiration.started=true;}else this.inspired=null;}else if(!this.life.moving){inspiration.age+=dt;if(inspiration.age>3){this.bridge.lifeEvent('room-story',inspiration.kind);this.inspired=null;}}}
    if(inside&&this.life.moving&&!paused&&this.frameClock-this.stepAt>.32){this.stepAt=this.frameClock;const rug=this.current.furniture.some(f=>f.kind==='rug'&&Math.abs(f.x-this.life.x)<furnitureInfo(f).width*.4);this.sounds?.play(rug?'step-soft':this.current.floor==='stone'?'step-stone':'step-wood');}
    const caring = inside && !this.crossing&&!this.inspired&&!this.duo.kind&&!this.life.moving && ['rabbit-feed','rabbit-play'].includes(this.life.action) && !paused&&!this.daily.active;
    const careKey = caring ? `${this.life.action}:${this.life.targetItem}` : '';
    if (careKey && (careKey !== this.careAction || this.frameClock - this.careAt > 35)) {
      this.careAt = this.frameClock; const feed = this.life.action === 'rabbit-feed'; this.bridge.careRabbit(feed ? 'feed' : 'play'); this.rabbitAction(feed ? 'feed' : 'play');
    }
    this.careAction = careKey;
    if (inside && !paused && !state.sleeping && !this.crossing&&!this.inspired&&!this.duo.kind&&this.life.action === 'wander' && !this.life.moving && this.frameClock - this.careAt > 20 && (state.rabbit.hunger < 40 || state.rabbit.joy < 35)) {
      const item = this.current.furniture.find(f => f.kind === (state.rabbit.hunger < 40 ? 'carrot-bowl' : 'toybox'));
      if (item) this.life.interact(item);
    }
    if (!this.expanded) {this.weatherScene.stop();return;}
    const s = Math.max(.5, Math.min(3.4 * state.settings.houseSize, (world.bounds.width - 24) / ROOM_WIDTH, (world.house.y - 125) / ROOM_HEIGHT));
    const w = ROOM_WIDTH * s, h = ROOM_HEIGHT * s, left = Math.max(8, Math.min(world.bounds.width - w - 8, world.house.x - w / 2)), top = world.house.y - h;
    this.tools.dataset.zone=this.zone;const weatherText=document.getElementById('room-weather')!;weatherText.hidden=!weather;weatherText.querySelector('span')!.textContent=weather?weatherLabel(weather)+' · ':'';
    this.scale.set(s); this.position.set(Math.round(left), Math.round(top)); this.rect = { x: left+layout.x*s, y: top+layout.y*s, width: layout.width*s, height: layout.height*s };this.hover(this.pointer.x,this.pointer.y);
    const house = this.current, dark = light<.45, lit = this.zone==='garden'&&roomLightMode(house,this.zone)!=='off'&&(roomLightMode(house,this.zone)==='on'||this.autoLit.has(this.zone))||house.furniture.some(f=>['lamp','fireplace'].includes(f.kind)&&lampOn(house,f,this.zone,this.autoLit.has(this.zone))), fs = FURNITURE_SCALE;
    const renderHouse=this.surfacePreview?{...house,...this.surfacePreview,surfaces:{...house.surfaces,[this.zone]:{wallpaper:this.surfacePreview.wallpaper??house.wallpaper,floor:this.surfacePreview.floor??house.floor}}}:house;const key = JSON.stringify([this.zone,renderHouse.wallpaper, renderHouse.floor,!!renderHouse.surfaces?.[this.zone], dark, lit, fs, house.furniture.filter(f => f.kind === 'lamp' || f.kind === 'fireplace')]);
    if (key !== this.backgroundKey) { this.backgroundGrid=zoneGrid({...renderHouse,lights:lit?'on':'off'},this.zone,dark,false);this.background.texture = gridTexture(this.backgroundGrid, `room:${key}`);this.shadeKey=''; this.backgroundKey = key; }
    for(const button of this.tools.querySelectorAll<HTMLButtonElement>('#room-zones button')){button.setAttribute('aria-pressed',String(button.dataset.zone===this.zone));button.disabled=!!this.crossing;}
    this.weatherScene.update(weather,this.zone,this.backgroundGrid,this.backgroundKey,this.frameClock,dt,dark,lit,!paused);
    const alive = new Set(house.furniture.map(item => item.id));
    for (const [id, entry] of this.objects) if (!alive.has(id)) { entry.sprite.destroy(); this.objects.delete(id); }
    const hour = Number(clock.time.slice(0, 2)), minute = Number(clock.time.slice(3));
    for (const item of house.furniture) {
      let entry = this.objects.get(item.id); if (!entry) { const sprite = new Sprite(); sprite.anchor.set(.5, 1); entry = { sprite, key: '' }; this.objects.set(item.id, entry); this.addChild(sprite); }
      const itemLit=lampOn(house,item,this.zone,this.autoLit.has(this.zone));
      const fetch=item.kind==='fridge'&&this.life.targetItem===item.id&&this.life.action==='fetch-food'&&!this.life.moving?fridgeSample(this.life.actionElapsed):null;
      const heat=item.kind==='stove'&&this.life.targetItem===item.id&&['cook','brew'].includes(this.life.action)&&!this.life.moving;
      const toilet=item.kind==='toilet'&&this.life.targetItem===item.id&&!this.life.moving;const lid=toilet?this.life.action==='inspect'?Math.min(8,Math.round(this.life.actionElapsed/.8*8)):this.life.action==='flush'?Math.max(0,Math.round((1-Math.max(0,this.life.actionElapsed-1.1)/.5)*8)):this.life.action==='toilet'?8:0:this.dirtyToilet===item.id?8:0;
      const frame = item.kind==='toilet'?lid:heat?1+Math.floor(this.frameClock*4)%3:fetch?Math.round(fetch.open*7)+(fetch.taken?16:0):['aquarium','tv','fireplace','tea-set','record-player'].includes(item.kind) ? Math.floor(this.frameClock * .7) % 3 : 0;
      const itemKey = `${item.kind}:${item.design??'classic'}:${item.variant}:${frame}:${item.style??house.furnitureStyle}:${item.kind === 'clock' ? clock.time : item.kind === 'lamp' || item.kind === 'fireplace' ? itemLit : ''}`;
      if (entry.key !== itemKey) { entry.sprite.texture = gridTexture(furnitureGrid(item.kind, item.variant, frame, itemLit, hour, minute, item.style??house.furnitureStyle,item.design), `furniture:${itemKey}`); entry.key = itemKey; }
      const cushion=!this.life.moving&&this.life.targetItem===item.id&&['sit','read','stretch'].includes(this.life.action)&&['sofa','chair'].includes(item.kind);
      entry.sprite.position.set(item.x, item.y); entry.sprite.scale.set(fs,fs*(cushion?.92:1)); entry.sprite.zIndex = furnitureDepth(item);
      entry.sprite.skew.x=this.zone==='garden'&&item.kind==='plant'?Math.sin(this.frameClock*1.7+item.x)*Math.abs(weatherProfile(weather).wind)*.06:0;
      entry.sprite.tint = '#ffffff';
    }
    const stage = levelInfo(state.xp).stage, appearance = { palette: state.settings.palette, hat: this.daily.pajamas?'none':state.settings.hat, stage, outfit: this.daily.pajamas?'pajamas':this.zone==='garden'&&weatherKind(weather)==='rain'&&state.settings.outfit==='none'?'raincoat':state.settings.outfit, mood: moodOf(state) };
    const active = inside && !state.paused, resting = this.life.resting && sleeping&&this.zone==='home';
    this.actor.visible = active && !resting; this.face.visible = active && resting;
    this.actor.configure(.7 * state.settings.size * (1 + stage * .06), appearance); this.actor.body.tint = '#ffffff';
    const action = this.life.action, target = house.furniture.find(f => f.id === this.life.targetItem);
    const pose=this.residentPose;
    this.actor.music(this.beat?.phase??null,this.beat?.strength??0,state.energy);this.actor.animate(pose,paused?0:dt,this.life.facing,FRONT_ACTIONS.has(action)?'front':action==='type'?'back':this.beat||this.life.moving||action==='read'||pose==='recline'?'front':action==='admire'||action==='watch-tv'?'back':'quarter',0,0,action==='fetch-food'?fridgeSample(this.life.actionElapsed).frame:action==='eat-snack'?mealSample(this.life.actionElapsed).frame:undefined);
    const seat=!this.life.moving&&target&&['sit','read','stretch','eat-meal','drink'].includes(action)?furnitureSeat(target):null;
    let walkY=this.life.y;const crossing=this.crossing;
    if(crossing){const p=Math.min(1,crossing.age/crossing.duration),ease=p*p*(3-2*p);walkY=crossing.phase===0?crossing.startY+(crossing.exitY-crossing.startY)*ease:crossing.phase===1?crossing.exitY:crossing.entryY+(ROOM_FLOOR-crossing.entryY)*ease;if(crossing.phase===1&&this.zone==='home'&&crossing.to==='attic')walkY-=Math.min(1,crossing.age/.35)*30;}
    this.workLift=action==='paint'&&!this.life.moving&&target?paintingStep(target,this.life.y,this.actor.pixelScale,this.life.actionElapsed,this.life.actionRemaining):action==='cook'&&!this.life.moving&&target?kitchenStep(target,this.life.y,this.actor.pixelScale,this.life.actionElapsed,this.life.actionRemaining):!this.life.moving&&target&&['wash','fill','toothbrush','paint-clean','bath-fill','bath-drain'].includes(action)?washingStep(target,this.life.y,this.actor.pixelScale,this.life.actionElapsed,this.life.actionRemaining,action):0;
    this.actor.position.set(seat?.x??this.life.x,(seat?.y??walkY)-this.workLift);this.actor.zIndex=residentDepth(this.actor.x,seat?.y??walkY,house.furniture,!this.life.moving&&['sit','read','stretch','eat-meal','drink','type'].includes(action));
    if(this.daily.kind==='painting'&&action==='paint'&&this.life.actionElapsed>3)this.daily.paintStain=true;
    if(target?.kind==='bath'&&!this.life.moving&&['bath-enter','bath-exit'].includes(action)){const inside=hygieneAnchors(target).resident,outside={x:target.x+furnitureInfo(target).width*.4+10,y:Math.min(138,target.y+3)},p=Math.min(1,this.life.actionElapsed/(action==='bath-enter'?1.2:1.4)),q=p*p*(3-2*p),from=action==='bath-enter'?outside:inside,to=action==='bath-enter'?inside:outside;this.actor.position.set(from.x+(to.x-from.x)*q,from.y+(to.y-from.y)*q-Math.sin(p*Math.PI)*7);}
    this.heldProps.zIndex=this.actor.zIndex+.3;this.drawHeldProps();drawDailyProps(this.heldProps,this.daily,this.life,this.actor.x,this.actor.y,this.frameClock,target);
    if(target?.kind==='toilet'&&action==='toilet'&&this.life.actionElapsed>=2.65)this.dirtyToilet=target.id;if(target?.kind==='toilet'&&action==='flush'&&this.life.actionElapsed>.65)this.dirtyToilet=null;
    this.bathFront.visible=false;this.hygieneEffects.clear();if(this.dirtyToilet&&(!target||target.id!==this.dirtyToilet||this.life.moving)){const dirty=house.furniture.find(f=>f.id===this.dirtyToilet);if(dirty){this.hygieneEffects.zIndex=dirty.y+.2;drawHygiene(this.hygieneEffects,dirty,'toilet',3,this.frameClock);}}if(target&&!this.life.moving&&['bath','toilet'].includes(target.kind)){const h=hygieneAnchors(target);this.hygieneEffects.zIndex=this.actor.zIndex-.1;drawHygiene(this.hygieneEffects,target,action,this.life.actionElapsed,this.frameClock);if(action==='toilet'||['bathe','bath-enter','bath-exit'].includes(action)){this.actor.zIndex=target.y+.2;this.bathFront.visible=true;this.bathFront.texture=gridTexture(hygieneFront(target,house.furnitureStyle),`rim:${target.kind}:${target.design}:${target.variant}:${target.style??house.furnitureStyle}`);this.bathFront.position.set(target.x,target.y);this.bathFront.zIndex=this.actor.zIndex+.15;this.hygieneEffects.zIndex=this.actor.zIndex-.1;}}
    const paintedId=this.daily.kind==='painting'?this.daily.steps.find(s=>s.action==='paint')?.id:this.full.artwork?.itemId,easel=paintedId?house.furniture.find(f=>f.id===paintedId&&f.kind==='desk'&&f.design==='easel'):house.furniture.find(f=>f.kind==='desk'&&f.design==='easel'),work=this.full.artwork,paintingNow=this.daily.kind==='painting'&&(this.daily.painted||action==='paint'&&!this.life.moving);this.painting.visible=!!easel&&(!!work||paintingNow);if(easel&&this.painting.visible){const subject=paintingNow?this.daily.subject:work!.subject,seed=paintingNow?this.daily.seed:work!.seed,progress=paintingNow&&action==='paint'?Math.min(8,Math.floor(this.life.actionElapsed/this.daily.step!.seconds*8)):8,k=subject+':'+seed+':'+progress;if(k!==this.paintingKey){this.paintingKey=k;this.painting.texture=gridTexture(artworkGrid(subject,seed,progress),'artwork:'+k);}const c=paintingCanvas(easel);this.painting.position.set(c.x+c.width/2,c.y+c.height);this.painting.width=c.width;this.painting.height=c.height;this.painting.zIndex=furnitureDepth(easel)+.1;}
    this.actor.alpha=this.crossing?.phase===1?Math.max(0,1-this.crossing.age/.35):this.crossing?.phase===2?Math.min(1,this.crossing.age/.35):1;
    if(!this.daily.active&&action==='read'&&!this.life.moving&&target)this.book={x:target.x,y:seat?seat.y-2:target.y-furnitureInfo(target).height*fs+1,until:this.frameClock+22,zone:this.zone,holder:target.id};
    this.roomEffects.forEach((effect,i) => {
      if(i===5){effect.visible=active&&!this.life.moving&&action==='play-toy';effect.position.set(this.life.x+10,ROOM_FLOOR-12-Math.abs(Math.sin(this.frameClock*5))*9);effect.scale.set(.45);return;}
      const music = i < 2, visible = active && !this.life.moving && (music ? action === 'listen' || action === 'guitar'||!!this.beat : action === 'water' || action === 'feed-fish' || action === 'rabbit-feed');
      effect.visible = visible; const t = (this.frameClock * (music ? .3 : .65) + i * .3) % 1;
      effect.position.set(this.life.x + (music ? 8 + t * 12 : 10 + i * 2), this.life.y - (music ? 19 + t * 18 : 20 - t * 16)); effect.alpha = 1 - t; effect.tint = action === 'water' ? '#82b5ca' : action === 'rabbit-feed' ? '#d3a46b' : '#d8bb75';
    });
    const bed = house.furniture.find(item => item.kind === 'bed') ?? defaultHouse().furniture[0];
    this.face.scale.set(.58 * state.settings.size); this.face.texture = gridTexture(sleepingFaceGrid(appearance, Math.floor(this.frameClock) % 2), `bed-face:${appearance.palette}:${stage}:${Math.floor(this.frameClock) % 2}`); this.face.position.set(bed.x - 9 * fs, bed.y - 9 * fs);
    this.zeds.forEach((z,i) => { z.visible = active && resting; const t = (this.frameClock * .21 + i * .5) % 1; z.position.set(bed.x + 3 + t * 6, bed.y - 19 - t * 20); z.alpha = (1-t) * .8; });
    const bunnyAction = sleeping ? 'sleep' : this.rabbit.eating ? 'eat' : this.rabbit.playing ? 'play' : this.rabbit.hopping ? 'hop' : 'idle';
    const bunnyFrame = Math.floor(this.rabbit.phase * 6) % 4;
    this.bunny.texture = gridTexture(rabbitGrid(bunnyFrame,bunnyAction), `bunny:${bunnyAction}:${bunnyFrame}`); this.bunny.visible = !state.paused;
    this.bunny.scale.set(.5 * this.rabbit.facing,.5); this.bunny.tint = '#ffffff';
    const hop = this.rabbit.hopping && !state.sleeping ? Math.abs(Math.sin(this.rabbit.phase * 9)) * (this.rabbit.playing ? 6 : 3) : 0;
    this.bunny.position.set(this.rabbit.x, ROOM_FLOOR + 4 - hop);
    if(this.duo.kind==='seat'&&this.duo.phase<2)this.bunny.y=this.duo.seatY;
    this.bunny.alpha=this.actor.alpha;
    for (const id of state.memory.souvenirs) { let sprite = this.souvenirs.get(id); if (!sprite) { sprite = new Sprite(gridTexture(souvenirGrid(id), `souvenir:${id}`)); sprite.zIndex = 12; sprite.scale.set(.6); this.souvenirs.set(id,sprite); this.addChild(sprite); } sprite.visible = true; sprite.position.set(47 + state.memory.souvenirs.indexOf(id) * 12, 27); }
    for (const [id,sprite] of this.souvenirs) if (!state.memory.souvenirs.includes(id as typeof state.memory.souvenirs[number])) sprite.visible = false;
    this.selection.clear(); const selected = house.furniture.find(item => item.id === this.selected);
    if (this.editing && selected) { const info = furnitureInfo(selected); this.selection.rect(selected.x - info.width * fs / 2 - 1, selected.y - info.height * fs - 1, info.width * fs + 2, info.height * fs + 2).stroke({color:'#f4dc92',width:1}); }
    const descriptions: Partial<Record<typeof action,string>> = { 'eat-snack':'Ein kleiner Abstecher zum Vorrat. Mit Qualitätskontrolle.', 'fetch-food':'Eine kleine Auswahl aus dem Vorrat.',cook:'Heute duftet es nach etwas Selbstgekochtem.','eat-meal':'Guten Appetit, kleiner Klecks.',wash:'Hände waschen, Ärmel hoch.',bathe:'Ein Schaumberg mit Klecks.',toilet:'Ein kurzer Besuch beim Porzellanthron.',mirror:'Die Frisur sitzt. Fast.',switch:'Noch ein wenig Licht.', paint:'Ein neues kleines Kunstwerk entsteht.', 'play-toy':'Zeit für Bälle, Bauklötze und kleine Abenteuer.', stretch:'Ein wenig Klecksgymnastik tut gut.', read:'Ein richtiges Buch. Sehr wichtige Kleckslektüre.', sit:'Beine baumeln. Pläne schmieden.', water:'Die Pflanze bekommt ein Schlückchen.', 'feed-fish':'Ein winziges Festmahl für die Fische.', type:'Er tippt ausgesprochen geschäftig.', 'watch-tv':'Heute im Klecksfernsehen.', listen:'Seine Lieblingsplatte läuft.', drink:'Zeit für eine gemütliche Tasse.', warm:'Am Kamin lassen sich Gedanken auftauen.', guitar:'Ein kleines Privatkonzert.', 'rabbit-feed':'Möhrchen wird versorgt.', 'rabbit-play':'Möhrchen und Krümel spielen zusammen.' };
    const intent=document.getElementById('room-intent')!,nextIntent=this.life.intention;
    intent.hidden=!inside||!this.life.moving||!this.life.targetItem||!hasIntention(nextIntent)||this.editing||!!this.crossing;
    if(!intent.hidden){if(this.intentKey!==nextIntent){this.intentKey=nextIntent;const canvas=document.createElement('canvas');paintIntention(canvas,nextIntent);intent.replaceChildren(canvas);intent.setAttribute('aria-label',intentionLabel(nextIntent));}const actorTop=this.actor.getBounds().y+3*s;intent.style.left=`${this.x+this.actor.x*s+9}px`;intent.style.top=`${actorTop-4}px`;}
    const hovered=this.current.furniture.find(f=>f.id===this.hoverItem),showRemove=this.editing&&!this.preview&&!this.drag&&!!hovered&&this.frameClock-this.hoverAt>.2;
    this.remove.hidden=!showRemove;if(hovered&&showRemove){const info=furnitureInfo(hovered),deletable=this.zone!=='home'||hovered.kind!=='bed'||this.current.furniture.filter(f=>f.kind==='bed').length>1;this.remove.dataset.id=hovered.id;this.remove.disabled=!deletable;this.remove.title=deletable?`${info.name} entfernen`:'Ein Schlafplatz bleibt für Krümel erhalten.';this.remove.style.left=`${this.x+(hovered.x+info.width*fs/2)*s-9}px`;this.remove.style.top=`${this.y+(hovered.y-info.height*fs)*s-7}px`;}
    document.getElementById('room-caption')!.textContent = this.crossing?`Auf dem Weg: ${ZONE_NAMES[this.crossing.to]} …`:this.duo.kind?({cuddle:'Zwei kleine Freunde. Eine gemütliche Pause.',slippers:'Möhrchen hat die Hausschuhe umgeparkt.',seat:'Möhrchen hat den Lieblingsplatz reserviert.',brush:'Ein Pinsel gegen eine Karotte. Harte Verhandlungen.',chase:'Fang mich doch, du kleines Langohr!'}[this.duo.kind]):!inside ? 'Krümel ist auf dem Weg nach Hause …' : resting ? `Pssst. ${clock.time} · Krümel schläft im Bett.` : this.life.moving ? 'Kleine Füße. Großes Zuhause.' : descriptions[action] ?? 'Krümel macht es sich gemütlich.';
    if (this.editing) document.getElementById('room-caption')!.textContent = this.preview?`${furnitureInfo(this.preview).name} · ${this.previewValid?'Klicken zum Platzieren. Weitere Exemplare möglich.': 'Freien Platz wählen.'} Esc beendet.`:selected ? `${furnitureInfo(selected).name} · benutzen, duplizieren oder ziehen.` : `Bis zu ${MAX_FURNITURE} Möbel · wähle ein Möbel und sein Design.`;
    document.getElementById('room-rabbit-status')!.textContent = `Möhrchen · Futter ${Math.round(state.rabbit.hunger)} % · Spiellaune ${Math.round(state.rabbit.joy)} %`;
    for (const button of this.catalog.querySelectorAll('button')) (button as HTMLButtonElement).disabled = house.furniture.length >= MAX_FURNITURE;
    (document.getElementById('room-delete') as HTMLButtonElement).disabled = !selected || this.zone==='home'&&selected.kind === 'bed' && house.furniture.filter(item => item.kind === 'bed').length <= 1;
    (document.getElementById('room-variant') as HTMLButtonElement).disabled = !selected; (document.getElementById('room-undo') as HTMLButtonElement).disabled = !this.undo.length;
    if(this.editing)this.renderDesigns();
    document.getElementById('room-palette')!.hidden=!this.editing||!selected;
    document.getElementById('room-daily-cancel')!.hidden=!this.daily.active;
    const offers=this.dailyOffers();for(const b of document.querySelectorAll<HTMLButtonElement>('[data-daily]')){b.disabled=!offers.includes(b.dataset.daily as DailyRoutine)||this.daily.active||!!this.crossing||this.editing||paused||state.focused;b.title=b.disabled?'Benötigte Möbel platzieren oder laufende Aktion beenden.':'';}
    const framed=state.life.album.find(a=>a.id===state.life.framed);this.postcard.visible=!!framed&&this.zone==='home';
    if(framed){const picture=house.furniture.find(f=>f.kind==='picture');const imageKey=albumImageKey(framed);if(imageKey!==this.postcardKey){this.postcardKey=imageKey;this.postcardPaints++;this.postcard.texture=gridTexture(albumPicture(framed),imageKey);}this.postcard.width=picture?15:25;this.postcard.height=this.postcard.width*ALBUM_HEIGHT/ALBUM_WIDTH;this.postcard.position.set(picture?.x??ROOM_WIDTH/2,(picture?.y??70)-4);}
    if(this.frameClock-this.atmosphereAt>.09){this.atmosphereAt=this.frameClock;this.drawAtmosphere(dark,lit);this.drawWeatherLight(light);}
    this.ghost.visible=this.editing&&!!this.preview;if(this.preview){const f=this.preview;this.ghost.texture=gridTexture(furnitureGrid(f.kind,f.variant,0,false,12,0,f.style??house.furnitureStyle,f.design),`preview:${f.kind}:${f.design}:${f.variant}:${f.style??house.furnitureStyle}`);this.ghost.position.set(f.x,f.y);this.ghost.alpha=.55;this.ghost.tint=this.previewValid?'#ffffff':'#d08070';}
    for(const id of ['room-use','room-duplicate','room-move'])(document.getElementById(id) as HTMLButtonElement).disabled=!selected||id==='room-duplicate'&&house.furniture.length>=MAX_FURNITURE;
    this.placeTools({x:0,y:0,width:world.bounds.width,height:world.bounds.height});
  }
  private placeTools(screen:Rect){
    const config=document.getElementById('room-config')!;let menu=editorPlacement(this.rect,screen,70,this.editing);
    for(let pass=0;pass<2;pass++){const height=this.tools.offsetHeight+Math.max(0,config.hidden?0:config.scrollHeight-config.clientHeight);menu=editorPlacement(this.rect,screen,height||70,this.editing);const width=menu.width+'px',max=menu.maxHeight+'px';if(this.tools.style.width!==width)this.tools.style.width=width;if(this.tools.style.maxHeight!==max)this.tools.style.maxHeight=max;}
    this.tools.style.left=menu.x+'px';this.tools.style.top=(menu.side?menu.y:Math.max(6,this.rect.y-this.tools.offsetHeight-6))+'px';this.tools.dataset.side=String(menu.side);
  }
  private drawHeldProps(){
    const g=this.heldProps;g.clear();const a=this.life.action,f=this.current.furniture.find(f=>f.id===this.life.targetItem);if(!f)return;if(this.workLift>.3){const x=this.life.x,y=this.life.y,h=this.workLift;g.moveTo(x-6,y-h).lineTo(x-8,y).lineTo(x-5,y).lineTo(x-3,y-h).fill('#795d43');g.moveTo(x+4,y-h).lineTo(x+7,y).lineTo(x+9,y).lineTo(x+6,y-h).fill('#795d43');g.rect(x-5,y-h*.48,12,2).fill('#bb9769');g.rect(x-8,y-h,17,2).fill('#a78056').rect(x-8,y-h,17,.8).fill('#dec18b');}let x=this.life.x+this.life.facing*7,y=this.life.y-8,visible=this.life.carryingSnack,bites=0;
    if(a==='fetch-food'&&!this.life.moving&&this.life.fetchingSnack){const s=fridgeSample(this.life.actionElapsed),info=furnitureInfo(f);visible=s.taken;const from={x:f.x-info.width*.4+(info.width*.35+3)*.8,y:f.y-info.height*.8+(info.height-11)*.8};x=from.x+(x-from.x)*s.retrieval;y=from.y+(y-from.y)*s.retrieval;}
    if(a==='eat-snack'&&!this.life.moving){const s=mealSample(this.life.actionElapsed);visible=s.visible;bites=s.bites;x=this.life.x+this.life.facing*s.x*.7;y=this.life.y+s.y*.7-3;}
    if(visible){const width=Math.max(2,6-bites*1.5);g.rect(x-3,y-3,width,5).fill('#c7965d').rect(x-2,y-4,Math.max(1,width-2),1).fill('#e4b77b').rect(x-2,y-2,1,1).fill('#74563b');for(let i=0;i<bites;i++)g.rect(x+4+i,y+2+i,1,1).fill('#d9af72');}
  }
  private drawAtmosphere(dark:boolean,lit:boolean){
    const g=this.atmosphere;g.clear();const t=this.frameClock,house=this.current;
    const c=this.crossing;for(const sprite of this.doorSprites.values())sprite.visible=false;
    for(const p of portals(this.zone)){if(p.climb)continue;const id=`${this.zone}:${p.to}`;let sprite=this.doorSprites.get(id);if(!sprite){sprite=new Sprite();this.doorSprites.set(id,sprite);this.doors.addChild(sprite);}const active=c&&p.to===(c.phase===2?c.from:c.to),frame=active?Math.round(doorOpenness(c.phase,c.age,c.duration)*7):0;sprite.visible=true;sprite.position.set(p.x,p.y);sprite.texture=gridTexture(doorGrid(frame/7,dark,p.to),`door:${p.to}:${dark}:${frame}`);}
    if(this.zone==='home'){for(const x of[ROOM_WIDTH-85,ROOM_WIDTH-48]){const sway=Math.round(Math.sin(t*.6+(x%2))*(.8+Math.min(2,(activeWeather(this.state.settings,this.state.weather)?.wind??0)/20)));g.rect(x+sway,62,4,8).fill(dark?'#936e6a':'#c58d86');g.rect(x+sway+1,64,1,4).fill('#d9b395');}}
    if(!dark||lit){for(let i=0;i<6;i++){const f=(t*.025+i*.17)%1;g.rect(145+i*7+Math.round(Math.sin(t*.4+i)),40+f*54,1,1).fill({color:dark?'#ebce97':'#fff1ca',alpha:Math.sin(f*Math.PI)*.38});}}
    for(const item of house.furniture.filter(f=>f.kind==='tea-set'))for(let i=0;i<2;i++){const p=(t*.45+i*.5)%1;g.rect(item.x-2+Math.round(Math.sin(p*5+i)),item.y-furnitureInfo(item).height*.8-p*9,1,3).fill({color:'#ede4ce',alpha:(1-p)*.6});}
    if(this.life.carryingBook&&this.life.moving){const x=this.life.x+this.life.facing*7,y=this.life.y-9;g.rect(x-3,y,7,5).fill('#927357');g.rect(x-2,y,5,4).fill('#e7d7ac');g.rect(x+1,y,1,4).fill('#b49b73');}
    if(this.book&&this.book.until>t&&this.book.zone===this.zone&&!(this.life.action==='read'&&this.life.targetItem===this.book.holder&&!this.life.moving)){const{x,y}=this.book;g.rect(x-6,y,12,3).fill('#8a694c');g.rect(x-5,y-1,5,3).fill('#eee2bc');g.rect(x,y-1,5,3).fill('#dccc9e');g.rect(x,y-1,1,3).fill('#9a805e');}
    if(this.duo.kind){const d=this.duo,x=(d.kind==='brush'||d.kind==='slippers')&&d.phase<2?this.rabbit.x+5:this.life.x+10;
      if(d.kind==='brush'){g.rect(x,ROOM_FLOOR-9,1,8).fill('#94704c');g.rect(x-1,ROOM_FLOOR-11,3,3).fill('#89a66d');}
      if(d.kind==='slippers'){g.rect(x-3,ROOM_FLOOR+2,7,3).fill('#8a9f9f');g.rect(x+1,ROOM_FLOOR,4,3).fill('#b3c5b6');}
      if(d.phase===1&&['seat','brush','slippers'].includes(d.kind??'')){g.rect(this.life.x+9,ROOM_FLOOR-14,3,6).fill('#d99d59');g.rect(this.life.x+9,ROOM_FLOOR-16,4,2).fill('#86a36a');}
      if(d.kind==='cuddle'&&d.phase===1)for(let i=0;i<2;i++){const y=ROOM_FLOOR-25-((t*.7+i*.5)%1)*9;g.rect(this.life.x+10+i*5,y,3,2).fill({color:'#da9a8a',alpha:.7});}
    }
  }
  private drawWeatherLight(light:number){
    const house=this.current,g=this.weatherEffects,t=this.frameClock;g.clear();
    const lightKey=JSON.stringify([this.zone,Math.round(light*32),house.roomLights?.[this.zone],house.lights,house.lampStates,this.autoLit.has(this.zone),house.furniture.filter(f=>['lamp','fireplace','computer'].includes(f.kind))]);
    if(lightKey!==this.shadeKey){this.shadeKey=lightKey;
      const sources=house.furniture.filter(f=>['lamp','fireplace'].includes(f.kind)&&lampOn(house,f,this.zone,this.autoLit.has(this.zone))).map(f=>({x:f.x,y:f.y-16,radius:f.kind==='fireplace'?170:155,strength:1}));
      if(this.zone==='garden'&&(roomLightMode(house,this.zone)==='on'||roomLightMode(house,this.zone)==='auto'&&this.autoLit.has(this.zone)))sources.push(...gardenLanterns.map(p=>({...p,radius:205,strength:1.3})));
      fillRoomLighting(this.backgroundGrid,light,sources,this.shadeLayer.pixels,this.warmLayer.pixels,this.zone==='garden');this.shadeLayer.upload();this.warmLayer.upload();
    }
    if(this.hoverPortal&&!this.editing){const p=this.hoverPortal;g.rect(p.x,p.y,p.width,p.height).stroke({color:'#f5deb0',width:1,alpha:.7});}
    const record=house.furniture.find(f=>f.id===this.record);if(record){const x=record.x,y=record.y-18;g.circle(x,y,4).fill('#393e3b');const a=t*3;g.rect(x+Math.cos(a)*2,y+Math.sin(a),1,1).fill('#d5c290');}
    if(!this.life.moving&&['wash','fill','toothbrush','paint-clean'].includes(this.life.action)){const sink=house.furniture.find(f=>f.id===this.life.targetItem&&f.kind==='sink');if(sink){const a=hygieneAnchors(sink),x=a.tap.x;for(let i=0;i<5;i++)this.atmosphere.rect(x,a.tap.y+(t*12+i*1.3)%Math.max(3,a.water.y-a.tap.y),1,2).fill('#b4d8d3');if(this.life.action==='wash'||this.life.action==='paint-clean')for(let i=0;i<3;i++)this.atmosphere.rect(x-3+i*3,a.water.y-1+Math.sin(t*3+i),2,1).fill('#e7efdd');}}
    if(this.life.action==='eat-meal'&&!this.life.moving){const x=this.life.x+this.life.facing*10,y=this.life.y-7;this.atmosphere.rect(x-5,y,10,3).fill('#e8e2c9').rect(x-3,y-2,6,3).fill(['#c69b6b','#d49f63','#e5bf78'][this.state.meals%3]);}
    if(['cook','brew'].includes(this.life.action)&&!this.life.moving){const target=house.furniture.find(f=>f.id===this.life.targetItem);if(target)for(let i=0;i<3;i++){const p=(t*.5+i*.33)%1;this.atmosphere.rect(target.x-3+i*3,target.y-20-p*12,1,this.life.action==='wash'?3:2).fill({color:this.life.action==='wash'?'#b6d9db':'#f2ecdc',alpha:(1-p)*.7});}}

  }
  toolRect(): Rect | null { if (!this.expanded) return null; const r=this.tools.getBoundingClientRect(),menu=document.getElementById('room-daily-menu')as HTMLDetailsElement,list=menu.open?document.getElementById('room-daily-list')!.getBoundingClientRect():r,x=Math.min(r.x,list.x),y=Math.min(r.y,list.y);return{x,y,width:Math.max(r.right,list.right)-x,height:Math.max(r.bottom,list.bottom)-y}; }
  down(x:number,y:number):boolean{
    if(!this.expanded||!contains(this.rect,x,y))return false;
    this.zoneAge=0;this.duo.cancel();this.inspired=null;this.roomEventAt=0;if(this.crossing)return true;
    const local={x:(x-this.x)/this.scale.x,y:(y-this.y)/this.scale.y},fs=FURNITURE_SCALE;
    if(!this.editing&&this.zone==='garden'&&gardenLanterns.some(p=>Math.abs(local.x-p.x)<7&&Math.abs(local.y-p.y)<10)){const on=this.autoLit.has(this.zone);if(on)this.autoLit.delete(this.zone);else this.autoLit.add(this.zone);this.lightHoldUntil=this.frameClock+60;return true;}
    if(this.editing&&this.preview){if(this.current.furniture.length>=MAX_FURNITURE)return true;const result=placement({...this.preview,x:local.x,y:local.y},this.current,this.zone);this.previewValid=result.valid;if(result.valid){this.save({...this.current,furniture:[...this.current.furniture,result.item]});this.preview={...result.item,id:this.newId()};}return true;}
    const portal=portals(this.zone).find(p=>contains(p,local.x,local.y));if(portal&&!this.editing){this.requestZone(portal.to);return true;}
    const item=this.hitFurniture(local.x,local.y);
    if(this.editing){this.selected=item?.id??null;this.pickingNew=!item;if(item)this.catalogKind=item.kind;this.designKey='';this.renderDesigns();if(item)this.drag={id:item.id,dx:local.x-item.x,dy:local.y-item.y,moved:false};}
    else if(Math.abs(local.x-this.rabbit.x)<8&&local.y>ROOM_FLOOR-12){this.cancelDaily();this.rabbit.play();this.life.walkTo(this.rabbit.x-12);this.life.action='rabbit-play';this.bridge.careRabbit('play');}
    else if(item?.kind==='bed'){if(this.state.sleeping){this.bridge.command('stay-awake');this.life.walkTo(item.x+22);}else if(!this.startDaily('bedtime'))this.bridge.command('sleep');}
    else{if(item)this.use(item);else{this.cancelDaily();this.pendingX=local.x;this.life.walkTo(local.x,Math.max(this.life.bounds.top,Math.min(138,local.y)));}if(this.state.sleeping)this.bridge.command('stay-awake');if(!this.state.room.inside)this.bridge.command('home');}
    return true;
  }
  hover(x:number,y:number){
    this.pointer={x,y};if(!this.expanded)return;const local={x:(x-this.x)/this.scale.x,y:(y-this.y)/this.scale.y};
    const item=this.editing&&!this.preview?this.hitFurniture(local.x,local.y):undefined;if(item?.id!==this.hoverItem){this.hoverItem=item?.id??null;this.hoverAt=this.frameClock;}
    this.hoverPortal=!this.editing&&!this.crossing?portals(this.zone).find(p=>contains(p,local.x,local.y))??null:null;
    const tip=document.getElementById('room-portal')!;tip.hidden=!this.hoverPortal;if(this.hoverPortal){tip.textContent=`→ ${ZONE_NAMES[this.hoverPortal.to]}`;tip.style.left=`${x+12}px`;tip.style.top=`${y-28}px`;}
    if(this.preview&&this.editing){const result=placement({...this.preview,x:local.x,y:local.y},this.current,this.zone);this.preview=result.item;this.previewValid=result.valid;}
  }
  move(x:number,y:number){this.hover(x,y);if(!this.drag)return;const item=this.current.furniture.find(f=>f.id===this.drag!.id);if(!item)return;const result=placement({...item,x:(x-this.x)/this.scale.x-this.drag.dx,y:(y-this.y)/this.scale.y-this.drag.dy},this.current,this.zone);if(!result.valid)return;this.drag.moved=this.drag.moved||item.x!==result.item.x||item.y!==result.item.y;this.draft=this.mergeZone(resolveSupports({...this.current,furniture:this.current.furniture.map(f=>f.id===item.id?result.item:f)}));}
  up(){if(this.drag?.moved&&this.draft)this.save(this.draft,true,true);this.drag=null;}
  get dragging(){return !!this.drag;}
}
