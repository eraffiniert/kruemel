import { Container, Sprite, Texture } from 'pixi.js';
import 'pixi.js/unsafe-eval';
import { characterGrid, FOOT_BASELINE, houseGrid, sleepingFaceGrid, type Appearance } from '../shared/art.ts';
import { lookingGrid } from '../shared/looking.ts';
import { gearGrid } from '../shared/gear-art.ts';
import type { PixelGrid } from '../shared/pixels.ts';
import type { LookDirection, Pose, Settings } from '../shared/types.ts';
const cache = new Map<string, Texture>();
export function gridTexture(grid: PixelGrid, key: string): Texture {
  const cached = cache.get(key);
  if (cached) { cache.delete(key); cache.set(key, cached); return cached; }
  const canvas = document.createElement('canvas'); canvas.width = grid[0].length; canvas.height = grid.length;
  const context = canvas.getContext('2d')!;
  grid.forEach((row, y) => row.forEach((color, x) => { if (color) { context.fillStyle = color; context.fillRect(x, y, 1, 1); } }));
  const texture = Texture.from(canvas); texture.source.scaleMode = 'nearest'; cache.set(key, texture);
  // An evicted texture can still belong to a visible sprite. Pixi's texture GC
  // handles the GPU resource after its users disappear; never destroy it here.
  if (cache.size > 900) { const oldest = cache.keys().next().value; if (oldest) cache.delete(oldest); }
  return texture;
}
const appearanceKey = (appearance: Appearance) => `${appearance.palette}:${appearance.hat}:${appearance.stage}:${appearance.outfit ?? 'none'}:${appearance.mood ?? 'curious'}`;
export class PixelPet extends Container {
  readonly body: Sprite;
  readonly gear = new Sprite();
  pixelScale: number;
  appearance: Appearance;
  private current = '';
  constructor(scale = 3, appearance: Appearance = { palette: 'biscuit', hat: 'leaf', stage: 0 }) {
    super(); this.pixelScale = scale; this.appearance = appearance;
    this.body = new Sprite(gridTexture(characterGrid('idle', 0, appearance), `pet:${appearanceKey(appearance)}:idle:0`));
    this.body.anchor.set(.5, FOOT_BASELINE / 48); this.body.scale.set(scale);
    this.gear.anchor.set(.5,72/80);this.gear.visible=false;this.addChild(this.gear,this.body);
  }
  configure(scale: number, appearance: Appearance) { this.pixelScale = scale; this.appearance = appearance; }
  equip(kind:'none'|'jetpack'|'parachute',frame=0){this.gear.visible=kind!=='none';if(kind==='none')return;this.gear.texture=gridTexture(gearGrid(kind,frame%2),`gear:${kind}:${frame%2}`);this.gear.scale.set(this.pixelScale*.9*Math.sign(this.body.scale.x),this.pixelScale*.9);}
  pose(pose: Pose, frame: number, facing = 1, direction: LookDirection = 'front', eyeX = 0, eyeY = 0) {
    frame = Math.floor(frame) % 4;
    const key = `pet:${appearanceKey(this.appearance)}:${pose}:${frame}:${direction}:${eyeX}:${eyeY}`;
    if (key !== this.current) { this.body.texture = gridTexture(lookingGrid(pose, frame, this.appearance, direction, eyeX, eyeY), key); this.current = key; }
    this.body.scale.set(this.pixelScale * facing, this.pixelScale);
  }
}
export class PixelHouse {
  back = new Sprite(); front = new Sprite(); face = new Sprite();
  resident=new PixelPet(.65);private roomX=108;
  private houseKey = ''; private faceKey = ''; private scale = 1;
  constructor() {
    for (const sprite of [this.back, this.front]) { sprite.anchor.set(.5, 1); sprite.scale.set(2.5); }
    this.face.anchor.set(.5, 1); this.face.scale.set(2.5);
    this.face.visible=false;this.resident.visible=false;
  }
  update(settings: Settings, appearance: Appearance, occupied: boolean, frame = 0, asleep = false, night = false,room?:{x:number;pose:Pose;frame:number;facing:number}) {
    this.scale = settings.houseSize;
    this.roomX=room?.x??108;this.resident.configure(.65*settings.houseSize*(1+appearance.stage*.03),appearance);this.resident.pose(room?.pose??'idle',room?.frame??frame,room?.facing??1);this.resident.visible=occupied&&!asleep;
    for (const sprite of [this.back, this.front, this.face]) sprite.scale.set(2.5 * settings.houseSize);
    const houseKey = `${settings.houseColor}:${settings.houseStyle}:${asleep || night}`;
    if (this.houseKey !== houseKey) {
      for (const [name, sprite] of [['back', this.back], ['front', this.front]] as const) {
        sprite.texture = gridTexture(houseGrid(settings.houseColor, name === 'front', asleep || night, settings.houseStyle), `house:${houseKey}:${name}`);
      }
      this.houseKey = houseKey;
    }
    const faceKey = `${appearanceKey(appearance)}:${frame % 2}:${asleep}`;
    if (faceKey !== this.faceKey) { this.face.texture = gridTexture(sleepingFaceGrid(appearance, frame, asleep), `face:${faceKey}`); this.faceKey = faceKey; }
  }
  position(x: number, y: number) { this.back.position.set(x, y); this.front.position.set(x, y); this.face.position.set(x, y - 8 * this.scale);this.resident.position.set(x+(Math.max(15,Math.min(177,this.roomX))/192-.5)*74*this.scale,y-8*this.scale); }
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
