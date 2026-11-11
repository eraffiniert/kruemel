import { Container, Sprite, Texture } from 'pixi.js';
// Pixi's static shader bindings keep rendering compatible with our no-eval CSP.
import 'pixi.js/unsafe-eval';
import { pixelGrid } from '../shared/pixels.ts';
import type { Pose } from '../shared/types.ts';

const cache = new Map<string, Texture>();
function texture(pose: Pose, frame: number): Texture {
  const key = `${pose}:${frame}`;
  const previous = cache.get(key);
  if (previous) return previous;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d')!;
  const grid = pixelGrid(pose, frame);
  grid.forEach((row, y) => row.forEach((color, x) => {
    if (color) { context.fillStyle = color; context.fillRect(x, y, 1, 1); }
  }));
  const result = Texture.from(canvas);
  result.source.scaleMode = 'nearest';
  cache.set(key, result);
  return result;
}

export class PixelPet extends Container {
  readonly body: Sprite;
  private shadow: Sprite;
  private current = '';
  constructor(public pixelScale = 3) {
    super();
    const canvas = document.createElement('canvas'); canvas.width = 24; canvas.height = 4;
    const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#30352f';
    ctx.fillRect(3, 0, 18, 4); ctx.fillRect(0, 1, 24, 2);
    const shadowTexture = Texture.from(canvas); shadowTexture.source.scaleMode = 'nearest';
    this.shadow = new Sprite(shadowTexture);
    this.shadow.anchor.set(0.5, 0); this.shadow.scale.set(pixelScale); this.shadow.alpha = 0.12;
    this.shadow.y = 1;
    this.body = new Sprite(texture('idle', 0));
    this.body.anchor.set(0.5, 0.875); this.body.scale.set(pixelScale);
    this.addChild(this.shadow, this.body);
  }
  pose(pose: Pose, frame: number, facing = 1) {
    const key = `${pose}:${frame}`;
    if (key !== this.current) { this.body.texture = texture(pose, frame); this.current = key; }
    this.body.scale.x = this.pixelScale * facing;
    this.shadow.visible = pose !== 'held';
  }
}

export function makeHeart(): Sprite {
  let heart = cache.get('heart');
  if (!heart) {
    const canvas = document.createElement('canvas'); canvas.width = 7; canvas.height = 7;
    const ctx = canvas.getContext('2d')!;
    ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'].forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === '#') { ctx.fillStyle = '#e99780'; ctx.fillRect(x, y, 1, 1); }
    });
    heart = Texture.from(canvas); heart.source.scaleMode = 'nearest'; cache.set('heart', heart);
  }
  const sprite = new Sprite(heart); sprite.anchor.set(0.5); sprite.scale.set(3);
  return sprite;
}
