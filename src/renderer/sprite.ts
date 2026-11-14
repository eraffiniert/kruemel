import { paintPixelCanvas } from './canvas-pixels.ts';
import { DanceSequence } from '../core/dance-moves.ts';
import { Container, Sprite, Texture } from 'pixi.js';
import 'pixi.js/unsafe-eval';
import { characterGrid, FOOT_BASELINE, houseGrid, sleepingFaceGrid, type Appearance } from '../shared/art.ts';
import { lookingGrid } from '../shared/looking.ts';
import { gearGrid } from '../shared/gear-art.ts';
import { storyGear } from '../shared/living-art.ts';
import { ROOM_WIDTH } from '../core/house.ts';
import { animationSample } from '../shared/animation.ts';
import { magnifierGrid, sunglassesGrid } from '../shared/accessories.ts';
import type { PixelGrid } from '../shared/pixels.ts';
import type { LookDirection, Pose, Settings } from '../shared/types.ts';
const cache = new Map<string, Texture>();
export function gridTexture(grid: PixelGrid, key: string): Texture {
  const cached = cache.get(key);
  if (cached) { cache.delete(key); cache.set(key, cached); return cached; }
  const canvas = document.createElement('canvas'); canvas.width = grid[0].length; canvas.height = grid.length;
  if(canvas.width*canvas.height>=9600)paintPixelCanvas(canvas,grid);
  else{const context = canvas.getContext('2d')!;grid.forEach((row, y) => row.forEach((color, x) => { if (color) { context.fillStyle = color; context.fillRect(x, y, 1, 1); } }));}
  const texture = Texture.from(canvas,true); texture.source.scaleMode = 'nearest'; cache.set(key, texture);
  // An evicted texture can still belong to a visible sprite. Pixi's texture GC
  // handles the GPU resource after its users disappear; never destroy it here.
  if (cache.size > 900) { const oldest = cache.keys().next().value; if (oldest) cache.delete(oldest); }
  return texture;
}
const appearanceKey = (appearance: Appearance) => `${appearance.palette}:${appearance.hat}:${appearance.stage}:${appearance.outfit ?? 'none'}:${appearance.mood ?? 'curious'}`;
/** Two reusable CPU-backed light maps avoid thousands of retained Canvas draw commands. */
export class PixelLayer {
  readonly canvas=document.createElement('canvas');
  readonly texture:Texture;
  private context:CanvasRenderingContext2D;
  private buffer:ImageData;
  constructor(width:number,height:number){
    this.canvas.width=width;this.canvas.height=height;
    this.context=this.canvas.getContext('2d',{willReadFrequently:true})!;
    this.buffer=this.context.createImageData(width,height);
    this.texture=Texture.from(this.canvas,true);this.texture.source.scaleMode='nearest';
  }
  get pixels(){return this.buffer.data;}
  upload(){this.context.putImageData(this.buffer,0,0);this.texture.source.update();}
}
export class PixelPet extends Container {
  readonly body: Sprite;
  readonly gear = new Sprite();
  private hatFlight=new Sprite();private accessory=new Sprite();private accessoryKind:string|null=null;private detective=false;
  private gag:{kind:'hat'|'lean'|'squeak';t:number}|null=null;
  pixelScale: number;
  appearance: Appearance;
  private current = '';
  private animationPose:Pose='idle';private animationAge=0;
  private choreography=new DanceSequence();
  get danceMove(){return this.choreography.pose;}
  get danceChoice(){return{move:this.choreography.pose,duration:this.choreography.duration,nextIn:this.choreography.nextIn,beats:this.choreography.beats};}
  private musicPhase:number|null=null;private musicStrength=0;
  constructor(scale = 3, appearance: Appearance = { palette: 'biscuit', hat: 'leaf', stage: 0 }) {
    super(); this.pixelScale = scale; this.appearance = appearance;
    this.body = new Sprite(gridTexture(characterGrid('idle', 0, appearance), `pet:${appearanceKey(appearance)}:idle:0`));
    this.body.anchor.set(.5, FOOT_BASELINE / 48); this.body.scale.set(scale);
    this.gear.anchor.set(.5,72/80);this.gear.visible=false;this.hatFlight.anchor.set(.5,FOOT_BASELINE/48);this.hatFlight.visible=false;this.accessory.anchor.set(.5,1);this.accessory.visible=false;this.addChild(this.gear,this.body,this.hatFlight,this.accessory);
  }
  configure(scale: number, appearance: Appearance) { this.pixelScale = scale; this.appearance = appearance; }
  humor(kind:'hat'|'lean'|'squeak'|null,t=0){this.gag=kind?{kind,t:Math.max(0,Math.min(1,t))}:null;}
  story(kind:'detective'|'notes'|'plant'|'brush'|null,detective=false){this.accessoryKind=kind;this.detective=detective;}
  music(phase:number|null,strength=0,energy=75){this.choreography.update(phase,{energy,mood:this.appearance.mood});this.musicPhase=phase;this.musicStrength=strength;}
  equip(kind:'none'|'jetpack'|'parachute',frame=0){this.gear.visible=kind!=='none';if(kind==='none')return;this.gear.texture=gridTexture(gearGrid(kind,frame%2),`gear:${kind}:${frame%2}`);this.gear.scale.set(this.pixelScale*.9*Math.sign(this.body.scale.x),this.pixelScale*.9);}
  pose(pose: Pose, frame: number, facing = 1, direction: LookDirection = 'front', eyeX = 0, eyeY = 0) {
    frame = Math.max(0,Math.floor(frame)) % 8;
    const look={...this.appearance,hat:this.gag?.kind==='hat'?'none' as const:this.detective?'detective' as const:this.appearance.hat};
    const detectiveProp=this.accessoryKind==='detective',magnifier=detectiveProp&&['idle','look','think','walk','run','sit','perch'].includes(pose),disco=this.musicPhase!==null;
    const key = `pet:${appearanceKey(look)}:${pose}:${frame}:${direction}:${eyeX}:${eyeY}:${magnifier}:${disco}`;
    if (key !== this.current) { let grid=lookingGrid(pose,frame,look,direction,eyeX,eyeY);if(magnifier)grid=magnifierGrid(grid,direction,frame,look);if(disco)grid=sunglassesGrid(grid,direction);this.body.texture = gridTexture(grid,key); this.current = key; }
    this.body.scale.set(this.pixelScale * facing, this.pixelScale);
    const wave=this.gag?Math.sin(this.gag.t*Math.PI):0;this.body.rotation=pose==='recline'?-.28*facing:0;this.body.skew.x=this.gag?.kind==='lean'?-wave*.13*facing:0;
    if(this.gag?.kind==='lean')this.body.scale.set(this.pixelScale*facing*(1+wave*.04),this.pixelScale*(1-wave*.025));
    this.hatFlight.visible=this.gag?.kind==='hat'&&this.appearance.hat!=='none';
    if(this.hatFlight.visible){const h={...this.appearance,hat:this.detective?'detective' as const:this.appearance.hat},grid=characterGrid('idle',0,h),plain=characterGrid('idle',0,{...h,hat:'none'});this.hatFlight.texture=gridTexture(grid.map((row,y)=>row.map((c,x)=>y<23&&c!==plain[y][x]?c:null)),`flying-hat:${appearanceKey(h)}`);this.hatFlight.scale.set(this.pixelScale*facing,this.pixelScale);this.hatFlight.position.set(wave*5*this.pixelScale*facing,-wave*7*this.pixelScale);this.hatFlight.rotation=wave*.25*facing;}
    this.accessory.visible=!!this.accessoryKind&&!detectiveProp&&!(this.accessoryKind==='notes'&&['read','read-seated'].includes(pose));
    if(this.accessoryKind&&this.accessory.visible){this.accessory.texture=gridTexture(storyGear(this.accessoryKind as 'notes'),`story-prop:${this.accessoryKind}`);const notes=this.accessoryKind==='notes';this.accessory.scale.set(this.pixelScale*(notes ? .6 : .75)*facing,this.pixelScale*(notes ? .6 : .75));this.accessory.position.set((notes?0:9)*this.pixelScale*facing,(notes?0:-2)*this.pixelScale);}
  }
  animate(pose:Pose,dt:number,facing=1,direction:LookDirection='front',eyeX=0,eyeY=0,mealFrame?:number){
    if(pose!==this.animationPose){this.animationPose=pose;this.animationAge=0;}else this.animationAge+=Math.max(0,Math.min(.1,dt));
    if(this.musicPhase!==null&&pose==='dance')pose=this.choreography.pose;const sample=animationSample(pose,this.animationAge);this.pose(pose,this.musicPhase!==null?Math.floor(this.musicPhase*8):mealFrame??sample.frame,facing,direction,eyeX,eyeY);
    if(this.musicPhase===null){this.body.scale.x*=sample.scaleX;this.body.scale.y*=sample.scaleY;}
    if(this.musicPhase!==null){const sway=Math.sin(this.musicPhase*Math.PI*2),bounce=Math.exp(-this.musicPhase*9)*this.musicStrength;this.body.rotation=0;this.body.skew.x=pose==='robot'?(Math.floor(this.musicPhase*4)%2?-.025:.025):sway*.03;this.body.scale.x*=1+bounce*.05;this.body.scale.y*=1-bounce*.07;}
  }
}
export class PixelHouse {
  back = new Sprite(); front = new Sprite(); face = new Sprite();
  resident=new PixelPet(.65);private roomX=ROOM_WIDTH/2;
  private houseKey = ''; private faceKey = ''; private scale = 1;
  constructor() {
    for (const sprite of [this.back, this.front]) { sprite.anchor.set(.5, 1); sprite.scale.set(2.5); }
    this.face.anchor.set(.5, 1); this.face.scale.set(2.5);
    this.face.visible=false;this.resident.visible=false;
  }
  update(settings: Settings, appearance: Appearance, occupied: boolean, frame = 0, asleep = false, night = false,room?:{x:number;pose:Pose;frame:number;facing:number;music?:{phase:number;strength:number}|null;energy?:number}) {
    this.scale = settings.houseSize;
    this.roomX=room?.x??ROOM_WIDTH/2;this.resident.configure(.65*settings.houseSize*(1+appearance.stage*.03),appearance);this.resident.music(room?.music?.phase??null,room?.music?.strength??0,room?.energy??75);this.resident.animate(room?.pose??'idle',0,room?.facing??1,'front',0,0,room?.frame??frame);this.resident.visible=occupied&&!asleep;
    for (const sprite of [this.back, this.front, this.face]) sprite.scale.set(2.5 * settings.houseSize);
    const tier=settings.houseTier<0?appearance.stage:Math.min(settings.houseTier,appearance.stage);
    const houseKey = `${tier}:${settings.houseColor}:${settings.houseStyle}:${asleep || night}`;
    if (this.houseKey !== houseKey) {
      for (const [name, sprite] of [['back', this.back], ['front', this.front]] as const) {
        sprite.texture = gridTexture(houseGrid(settings.houseColor, name === 'front', asleep || night, settings.houseStyle,tier), `house:${houseKey}:${name}`);
      }
      this.houseKey = houseKey;
    }
    const faceKey = `${appearanceKey(appearance)}:${frame % 2}:${asleep}`;
    if (faceKey !== this.faceKey) { this.face.texture = gridTexture(sleepingFaceGrid(appearance, frame, asleep), `face:${faceKey}`); this.faceKey = faceKey; }
  }
  position(x: number, y: number) { this.back.position.set(x, y); this.front.position.set(x, y); this.face.position.set(x, y - 8 * this.scale);this.resident.position.set(x+(Math.max(15,Math.min(ROOM_WIDTH-15,this.roomX))/ROOM_WIDTH-.5)*74*this.scale,y-8*this.scale); }
}
export type GlyphKind = 'heart' | 'star' | 'dust' | 'z' | 'Z' | 'cookie' | 'pepper' | 'time' | 'gem' | 'magnet' | 'ice' | 'bomb' | 'poop' | 'bin' | 'music' | 'carrot' | 'ball';
export function makeGlyph(kind: GlyphKind): Sprite {
  const patterns: Record<typeof kind, { rows: string[]; color: string }> = {
    heart: { rows: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], color: '#e99780' },
    star: { rows: ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'], color: '#ddb965' },
    dust: { rows: ['.#.', '###', '.#.'], color: '#c7c0aa' },
    z: { rows: ['#####', '...#.', '..#..', '.#...', '#####'], color: '#829a87' },
    Z: { rows: ['######', '....#.', '...#..', '..#...', '.#....', '######'], color: '#637e71' },
    cookie: { rows: ['..####..', '.######.', '########', '##.##.##', '########', '###.####', '.######.', '..####..'], color: '#d7a35d' },
    pepper: { rows: ['....##..', '...##...', '..####..', '.######.', '.######.', '..####..', '...##...', '...#....'], color: '#c78070' },
    time: { rows: ['..####..', '.######.', '###.####', '###.####', '###...##', '########', '.######.', '..####..'], color: '#8dbdc3' },
    gem: { rows: ['..####..', '.######.', '###..###', '.######.', '..####..', '...##...'], color: '#bd9ac9' },
    magnet: { rows: ['##...##', '##...##', '##...##', '###.###', '.#####.'], color: '#c1787a' },
    ice: { rows: ['.#...#.', '..#.#..', '...#...', '#######', '...#...', '..#.#..', '.#...#.'], color: '#9ccbd5' },
    bomb: { rows: ['....#...', '...#.#..', '..####..', '.######.', '##..####', '########', '.######.', '..####..'], color: '#6d7684' },
    poop: { rows: ['....##....', '...###....', '...####...', '..######..', '.########.', '##########', '.########.'], color: '#a77c52' },
    bin: { rows: ['...####...', '..######..', '##########', '.########.', '.##.##.##.', '.##.##.##.', '.##.##.##.', '.##.##.##.', '.########.', '..######..'], color: '#819b8a' },
    music: { rows: ['..#####', '..#...#', '..#...#', '..#...#', '###.###', '###.###'], color: '#d9b86e' },
    carrot: { rows: ['...#.#..', '....#...', '..####..', '..####..', '...###..', '...##...', '....#...'], color: '#d89a5e' },
    ball: { rows: ['..####..', '.######.', '###..###', '##....##', '###..###', '.######.', '..####..'], color: '#b09ac3' },
  };
  const { rows, color } = patterns[kind];
  const texture = gridTexture(rows.map(row => [...row].map(cell => cell === '#' ? color : null)), `glyph:${kind}`);
  const sprite = new Sprite(texture); sprite.anchor.set(.5); sprite.scale.set(kind === 'dust' ? 2 : 3); return sprite;
}
export function makeHeart() { return makeGlyph('heart'); }
export function makeShadow(): Sprite {
  const texture = gridTexture(['....################....', '.######################.', '########################', '.######################.'].map(row => [...row].map(cell => cell === '#' ? '#30352f' : null)), 'shadow');
  const sprite = new Sprite(texture); sprite.anchor.set(.5, 1); sprite.alpha = .12; return sprite;
}
