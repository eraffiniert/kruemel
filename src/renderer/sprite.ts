import { Container, Sprite, Texture } from 'pixi.js';
import 'pixi.js/unsafe-eval';
import { characterGrid, FOOT_BASELINE, houseGrid, sleepingFaceGrid, type Appearance } from '../shared/art.ts';
import type { PixelGrid } from '../shared/pixels.ts';
import type { Pose, Settings } from '../shared/types.ts';
const cache = new Map<string, Texture>();
export function gridTexture(grid: PixelGrid, key: string): Texture {
  const cached = cache.get(key);
  if (cached) { cache.delete(key); cache.set(key, cached); return cached; }
  const canvas = document.createElement('canvas'); canvas.width = grid[0].length; canvas.height = grid.length;
  const context = canvas.getContext('2d')!;
  grid.forEach((row, y) => row.forEach((color, x) => { if (color) { context.fillStyle = color; context.fillRect(x, y, 1, 1); } }));
  const texture = Texture.from(canvas); texture.source.scaleMode = 'nearest'; cache.set(key, texture);
  if (cache.size > 500) { const oldest = cache.keys().next().value; if (oldest) { cache.get(oldest)?.destroy(true); cache.delete(oldest); } }
  return texture;
}
const appearanceKey = (appearance: Appearance) => `${appearance.palette}:${appearance.hat}:${appearance.stage}`;
export class PixelPet extends Container {
  readonly body: Sprite;
  pixelScale: number;
  appearance: Appearance;
  private current = '';
  constructor(scale = 3, appearance: Appearance = { palette: 'biscuit', hat: 'leaf', stage: 0 }) {
    super(); this.pixelScale = scale; this.appearance = appearance;
    this.body = new Sprite(gridTexture(characterGrid('idle', 0, appearance), `pet:${appearanceKey(appearance)}:idle:0`));
    this.body.anchor.set(.5, FOOT_BASELINE / 48); this.body.scale.set(scale); this.addChild(this.body);
  }
  configure(scale: number, appearance: Appearance) { this.pixelScale = scale; this.appearance = appearance; }
  pose(pose: Pose, frame: number, facing = 1) {
    frame = Math.floor(frame) % 4;
    const key = `pet:${appearanceKey(this.appearance)}:${pose}:${frame}`;
    if (key !== this.current) { this.body.texture = gridTexture(characterGrid(pose, frame, this.appearance), key); this.current = key; }
    this.body.scale.set(this.pixelScale * facing, this.pixelScale);
  }
}
export class PixelHouse {
  back = new Sprite(); front = new Sprite(); face = new Sprite();
  private houseKey = ''; private faceKey = '';
  constructor() {
    for (const sprite of [this.back, this.front]) { sprite.anchor.set(.5, 1); sprite.scale.set(2.5); }
    this.face.anchor.set(.5, 1); this.face.scale.set(2.5);
  }
  update(settings: Settings, appearance: Appearance, asleep: boolean, frame = 0) {
    const houseKey = `${settings.houseColor}:${asleep}`;
    if (this.houseKey !== houseKey) {
      for (const [name, sprite] of [['back', this.back], ['front', this.front]] as const) {
        sprite.texture = gridTexture(houseGrid(settings.houseColor, name === 'front', asleep), `house:${houseKey}:${name}`);
      }
      this.houseKey = houseKey;
    }
    const faceKey = `${appearanceKey(appearance)}:${frame % 2}`;
    if (faceKey !== this.faceKey) { this.face.texture = gridTexture(sleepingFaceGrid(appearance, frame), `face:${faceKey}`); this.faceKey = faceKey; }
  }
  position(x: number, y: number) { this.back.position.set(x, y); this.front.position.set(x, y); this.face.position.set(x, y - 8); }
}
export function makeGlyph(kind: 'heart' | 'star' | 'dust' | 'z' | 'Z' | 'cookie' | 'pepper'): Sprite {
  const patterns: Record<typeof kind, { rows: string[]; color: string }> = {
    heart: { rows: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], color: '#e99780' },
    star: { rows: ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'], color: '#ddb965' },
    dust: { rows: ['.#.', '###', '.#.'], color: '#c7c0aa' },
    z: { rows: ['#####', '...#.', '..#..', '.#...', '#####'], color: '#829a87' },
    Z: { rows: ['######', '....#.', '...#..', '..#...', '.#....', '######'], color: '#637e71' },
    cookie: { rows: ['..####..', '.######.', '########', '##.##.##', '########', '###.####', '.######.', '..####..'], color: '#d7a35d' },
    pepper: { rows: ['....##..', '...##...', '..####..', '.######.', '.######.', '..####..', '...##...', '...#....'], color: '#c78070' },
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
