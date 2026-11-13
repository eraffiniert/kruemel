import { householdGrid, decorateHome } from './household-art.ts';
import type { FurnitureKind, HouseState, Souvenir } from './types.ts';
import type { PixelGrid } from './pixels.ts';
import { furnitureInfo, ROOM_HEIGHT, ROOM_WIDTH, ROOM_WALL_FOOT, ROOM_LADDER_X } from '../core/house.ts';
import { alternateFurniture } from './furniture-designs.ts';
const INK = '#493f38', WOOD = '#aa7750', LIGHT = '#d9aa73', SHADE = '#78543f';
function draw(width: number, height: number) {
  const grid: PixelGrid = Array.from({ length: height }, () => Array(width).fill(null));
  const box = (x: number, y: number, w: number, h: number, color: string) => { for (let yy = Math.round(y); yy < Math.round(y + h); yy++) for (let xx = Math.round(x); xx < Math.round(x + w); xx++) if (grid[yy] && xx >= 0 && xx < width) grid[yy][xx] = color; };
  const frame = (x: number, y: number, w: number, h: number, fill: string, border = INK) => { box(x, y, w, h, border); box(x + 1, y + 1, w - 2, h - 2, fill); };
  return { grid, box, frame };
}
/** Original cozy pixel architecture; no game sprites or textures are copied. */
export function roomGrid(house: HouseState, night: boolean): PixelGrid {
  const { grid, box, frame } = draw(ROOM_WIDTH, ROOM_HEIGHT);
  const wall = house.wallpaper === 'sage' ? '#c3d0a5' : house.wallpaper === 'night' ? '#afb9c9' : '#efdbb1';
  const wallShade = house.wallpaper === 'sage' ? '#a8ba8c' : house.wallpaper === 'night' ? '#8b9bb5' : '#dcc494';
  const floor = house.floor === 'walnut' ? '#a87959' : house.floor === 'stone' ? '#a6aca3' : '#d4a16b';
  const floorLine = house.floor === 'stone' ? '#7f8d86' : '#b27d51';
  for (let y = 2; y < 20; y++) { const inset = Math.max(1, 19 - y); box(inset, y, ROOM_WIDTH - inset * 2, 1, y % 4 === 0 ? '#9e6553' : '#bf8062'); }
  box(0, 19, ROOM_WIDTH, ROOM_HEIGHT - 19, INK); box(3, 22, ROOM_WIDTH - 6, ROOM_HEIGHT - 27, wall);
  for (let x = 10; x < ROOM_WIDTH - 7; x += 12) { box(x, 24, 1, ROOM_WALL_FOOT-25, wallShade); for (let y = 28; y < ROOM_WALL_FOOT-5; y += 14) { box(x + 4, y, 2, 2, '#fff0cc'); box(x + 5, y - 1, 1, 1, wallShade); } }
  box(3, ROOM_WALL_FOOT, ROOM_WIDTH - 6, ROOM_HEIGHT-ROOM_WALL_FOOT-5, floor);
  for (let y = ROOM_WALL_FOOT+8; y < ROOM_HEIGHT - 5; y += 8) { box(3, y, ROOM_WIDTH - 6, 1, floorLine); for (let x = y%16?18:35; x < ROOM_WIDTH - 7; x += 36) box(x, y - 7, 1, 7, floorLine); }
  box(3, ROOM_WALL_FOOT-2, ROOM_WIDTH - 6, 3, WOOD); box(3, ROOM_WALL_FOOT-2, ROOM_WIDTH - 6, 1, SHADE); box(4, ROOM_WALL_FOOT+1, ROOM_WIDTH - 8, 1, LIGHT);
  for (const x of [0, ROOM_WIDTH - 5]) { box(x, 19, 5, ROOM_HEIGHT - 21, INK); box(x + 2, 22, 2, ROOM_HEIGHT - 27, WOOD); }
  box(0, 19, ROOM_WIDTH, 5, INK); box(3, 20, ROOM_WIDTH - 6, 2, LIGHT); box(ROOM_WIDTH / 2 - 3, 6, 6, 16, INK); box(ROOM_WIDTH / 2 - 1, 7, 2, 13, LIGHT);
  const wx = ROOM_WIDTH - 82;
  frame(wx, 37, 38, 36, LIGHT); frame(wx + 3, 40, 32, 28, night ? '#344361' : '#abd4cf');
  if (night) { box(wx + 24, 43, 5, 5, '#f5deb0'); box(wx + 27, 41, 4, 5, '#344361'); box(wx + 8, 48, 1, 1, '#f8ecc8'); box(wx + 25, 61, 1, 1, '#f8ecc8'); }
  else { box(wx + 25, 43, 6, 6, '#f4d48b'); box(wx + 4, 60, 30, 7, '#8eae84'); box(wx + 14, 57, 9, 5, '#a5bf91'); }
  box(wx + 18, 40, 2, 28, WOOD); box(wx + 3, 53, 32, 2, WOOD); box(wx-1, 69, 40, 4, SHADE); box(wx, 69, 38, 1, LIGHT);
  for (const x of [wx - 3, wx + 34]) { box(x, 36, 6, 35, '#b77c79'); box(x + 1, 37, 1, 30, '#d69a89'); box(x, 60, 6, 2, '#e3bf8c'); }
  frame(ROOM_WIDTH / 2 - 12, 80, 24, 9, '#765742'); box(ROOM_WIDTH / 2 - 9, 82, 18, 4, '#4d443b');
  // A complete doorway ends at the wall/floor junction, with a real threshold.
  // Its proportions match the pet instead of stretching a narrow slab down the floor.
  frame(9,35,29,55,SHADE);box(8,34,31,4,INK);box(9,35,29,2,LIGHT);
  box(11,38,3,49,WOOD);box(11,38,1,49,LIGHT);box(34,38,3,49,WOOD);box(36,38,1,49,SHADE);
  frame(14,38,20,48,WOOD);box(15,39,18,45,'#b58b5e');box(16,40,1,42,'#ccaa77');box(32,40,1,43,SHADE);
  frame(17,42,14,17,LIGHT);frame(18,43,12,14,night?'#344361':'#a4c5b4');box(23,43,1,14,WOOD);box(18,50,12,1,WOOD);box(19,44,1,5,'#d7dfc6');
  frame(17,64,13,17,SHADE);box(18,65,11,14,'#ad8054');box(18,65,11,1,LIGHT);box(19,67,1,10,'#bd9565');
  box(30,61,2,6,SHADE);box(30,62,2,3,'#e4c77d');box(30,62,1,1,'#fff0bd');
  box(14,47,1,3,INK);box(14,75,1,3,INK);box(8,87,31,4,SHADE);box(9,87,29,1,LIGHT);box(11,91,25,1,'#a37954');
  // A clear attic bay: the ladder has a top opening, rails, rungs and feet.
  const lx=ROOM_LADDER_X;
  frame(lx-14,34,27,25,SHADE);frame(lx-11,37,21,20,'#4d443b');box(lx-9,38,17,1,'#2f332e');box(lx-14,34,27,2,LIGHT);
  for(let y=53;y<135;y++){const lean=Math.round((135-y)/22);box(lx-9+lean,y,3,1,SHADE);box(lx-8+lean,y,1,1,LIGHT);box(lx+6+lean,y,3,1,WOOD);box(lx+6+lean,y,1,1,LIGHT);}
  for(let y=59;y<133;y+=8){const lean=Math.round((135-y)/22);box(lx-6+lean,y,12,3,SHADE);box(lx-6+lean,y,12,1,LIGHT);box(lx-5+lean,y+1,10,1,WOOD);}
  box(lx-11,134,6,2,SHADE);box(lx+5,134,6,2,SHADE);
  box(0, ROOM_HEIGHT - 5, ROOM_WIDTH, 5, INK); box(2, ROOM_HEIGHT - 5, ROOM_WIDTH - 4, 2, LIGHT); box(3, ROOM_HEIGHT - 2, ROOM_WIDTH - 6, 1, '#826348');
  if (night) {
    const tint = (color: string, warm = false) => { const rgb = [1,3,5].map(i => parseInt(color.slice(i,i+2),16)); return '#' + rgb.map((v,i) => Math.round(v * (warm ? .85 : .62) + [21,25,38][i] * (warm ? .15 : .38)).toString(16).padStart(2,'0')).join(''); };
    grid.forEach((row,y) => row.forEach((c,x) => { if (c && !['#f5deb0','#f8ecc8'].includes(c)) grid[y][x] = tint(c); }));
    if (house.lights !== 'off') for (const lamp of house.furniture.filter(f => f.kind === 'lamp' || f.kind === 'fireplace')) {
      const scale = house.furnitureScale ?? .8, top = lamp.y - (lamp.kind === 'lamp' ? 25 : 15) * scale;
      for (let y = Math.floor(top); y < ROOM_HEIGHT - 5; y++) {
        const half = 7 + (y - top) * .55;
        for (let x = Math.floor(lamp.x - half); x < lamp.x + half; x++) if (grid[y]?.[x]) {
          const c = grid[y][x]!, rgb = [1,3,5].map(i => parseInt(c.slice(i,i+2),16));
          const strength = .14 * Math.max(0, 1 - Math.abs(x - lamp.x) / (half + 1));
          grid[y][x] = '#' + rgb.map((v,i) => Math.round(v * (1-strength) + [255,214,145][i] * strength).toString(16).padStart(2,'0')).join('');
        }
      }
    }
  }
  return decorateHome(grid);
}
export function furnitureGrid(kind: FurnitureKind, variant = 0, frameIndex = 0, night = false, hour = 12, minute = 0, style: HouseState['furnitureStyle'] = 'country',design='classic'): PixelGrid {
  const household=householdGrid(kind,design,variant,frameIndex,style);if(household)return household;
  if(design!=='classic'&&furnitureInfo(kind,design).design===design)return alternateFurniture(kind,design,variant,frameIndex,night,style);
  const info = furnitureInfo(kind), { grid, box, frame } = draw(info.width, info.height), w = info.width, h = info.height;
  const cloth = ['#8da9b0', '#bb8b86', '#9aac7b'][variant % 3], lightCloth = ['#bfd2ce', '#e5b7a1', '#c7d5a3'][variant % 3];
  if (kind === 'bed') {
    frame(0, 6, w, 21, WOOD); box(2, 8, 36, 16, '#eee0bc'); box(1, 3, 3, 25, INK); box(2, 2, 2, 2, LIGHT);
    frame(5, 9, 10, 10, '#f7edd4', '#c5ac8b'); box(6, 10, 8, 2, '#fff7df');
    box(15, 8, 23, 17, cloth); box(15, 8, 22, 3, lightCloth); box(19, 13, 5, 4, lightCloth); box(28, 20, 5, 4, lightCloth);
    box(17, 22, 20, 2, '#587d83'); box(36, 5, 3, 23, INK); box(37, 6, 1, 19, LIGHT); box(2, 26, 4, 4, SHADE); box(34, 26, 4, 4, SHADE);
  } else if (kind === 'table') {
    frame(0, 5, w, 8, WOOD); box(2, 6, w - 4, 3, LIGHT); box(3, 13, 4, 11, SHADE); box(w - 7, 13, 4, 11, SHADE); box(4, 13, 1, 9, WOOD);
    frame(9, 1, 8, 5, '#efe2bd'); box(11, 0, 3, 2, '#a6b78a');
  } else if (kind === 'chair') {
    frame(1, 1, w - 2, 15, WOOD); box(3, 3, w - 6, 2, LIGHT); box(4, 7, 2, 6, SHADE); box(10, 7, 2, 6, SHADE);
    frame(0, 14, w, 5, cloth); box(1, 19, 3, 6, SHADE); box(w - 4, 19, 3, 6, SHADE);
  } else if (kind === 'bookshelf') {
    frame(0, 0, w, h - 1, SHADE); box(2, 2, w - 4, h - 4, '#675443');
    const bookColors = ['#99b594', '#b88778', '#c9aa71', '#8da5b6', '#cfb6a0'];
    for (let shelf = 0; shelf < 3; shelf++) {
      for (let i = 0; i < 6; i++) { const bh = 5 + (i + shelf + variant) % 4; box(3 + i * 3.5, 10 + shelf * 11 - bh, 3, bh, bookColors[(i + variant) % 5]); box(4 + i * 3.5, 8 + shelf * 11 - bh, 1, 2, '#e4d3ab'); }
      box(1, 11 + shelf * 11, w - 2, 2, WOOD); box(2, 11 + shelf * 11, w - 4, 1, LIGHT);
    }
  } else if (kind === 'plant') {
    frame(4, 19, 11, 9, '#bb8265'); box(3, 18, 13, 3, '#dfad82'); box(8, 3, 2, 16, '#557e59');
    for (const [x, y] of [[2, 9], [11, 6], [3, 2], [10, 13]]) { box(x, y, 6, 4, '#698e65'); box(x + 1, y, 4, 2, '#a8bf82'); }
    if (variant === 1) { box(4, 1, 3, 3, '#d89a8c'); box(11, 7, 3, 3, '#e4be80'); }
  } else if (kind === 'lamp') {
    box(8, 9, 3, 22, SHADE); frame(3, 29, 13, 5, WOOD);
    for (let y = 1; y < 14; y++) { const half = 4 + Math.floor(y / 3); box(9 - half, y, half * 2, 1, y === 13 ? SHADE : night ? '#f3d897' : lightCloth); }
    box(7, 2, 2, 10, night ? '#fff0ba' : '#d9d5b3');
  } else if (kind === 'rug') {
    box(2, 1, w - 4, h - 2, cloth); box(0, 3, w, h - 6, cloth); box(4, 3, w - 8, h - 6, lightCloth); box(7, 5, w - 14, 2, cloth);
    for (let x = 2; x < w; x += 3) { box(x, 0, 1, 1, '#ebdcb7'); box(x, h - 1, 1, 1, '#ebdcb7'); }
  } else if (kind === 'picture') {
    frame(0, 0, w, h, SHADE); frame(2, 2, w - 4, h - 4, '#eee2b9', LIGHT);
    if (variant === 0) { box(6, 8, 10, 9, '#9b927f'); box(6, 5, 3, 5, '#9b927f'); box(13, 5, 3, 5, '#9b927f'); box(8, 10, 1, 2, INK); box(13, 10, 1, 2, INK); }
    else if (variant === 1) { box(10, 8, 2, 11, '#75956d'); box(7, 5, 8, 6, '#cb9885'); box(9, 7, 4, 2, '#f1d28b'); }
    else { box(9, 5, 4, 11, '#cfad66'); box(6, 8, 10, 4, '#cfad66'); }
  } else if (kind === 'aquarium') {
    frame(1, 2, w - 2, 22, '#a3c5c5'); box(3, 4, w - 6, 17, '#6f9da7'); box(3, 19, w - 6, 3, '#d5bf8a');
    box(6, 12, 2, 7, '#8eaf83'); box(8, 10, 2, 5, '#8eaf83'); const fish = 12 + frameIndex % 3 * 2; box(fish, 10, 6, 3, '#ecc27f'); box(fish - 2, 9, 2, 5, '#d89c72'); box(fish + 4, 10, 1, 1, INK);
    box(1, 1, w - 2, 3, SHADE); box(2, 24, 4, 5, SHADE); box(w - 6, 24, 4, 5, SHADE);
  } else if (kind === 'cookie-jar') {
    frame(1, 4, w - 2, h - 5, '#c6b58b'); box(3, 6, 4, 11, '#f0ddb1'); frame(0, 2, w, 4, cloth); box(6, 0, 5, 2, SHADE);
    box(8, 10, 5, 5, '#b38453'); box(9, 11, 1, 1, SHADE); box(11, 13, 1, 1, SHADE);
  } else if (kind === 'mushroom') {
    frame(7, 9, 6, 11, '#e2c89e'); box(4, 16, 12, 2, SHADE);
    for (let y = 1; y < 12; y++) { const half = Math.min(9, 3 + y); box(10 - half, y, half * 2, 1, y > 9 ? '#a86f62' : ['#c58473', '#91a77b', '#b2a0bc'][variant % 3]); }
    box(6, 3, 3, 3, '#f3dfb5'); box(13, 6, 3, 2, '#f3dfb5');
  } else if (kind === 'clock') {
    frame(1, 0, w - 2, 19, WOOD); frame(3, 2, w - 6, 14, '#f0dfb8');
    box(8, 3, 1, 2, SHADE); box(8, 13, 1, 2, SHADE); box(4, 8, 2, 1, SHADE); box(12, 8, 2, 1, SHADE);
    const a = (hour % 12 + minute / 60) / 12 * Math.PI * 2, b = minute / 60 * Math.PI * 2;
    for (let i = 0; i <= 3; i++) box(Math.round(8 + Math.sin(a) * i), Math.round(8 - Math.cos(a) * i), 1, 1, INK);
    for (let i = 0; i <= 5; i++) box(Math.round(8 + Math.sin(b) * i), Math.round(8 - Math.cos(b) * i), 1, 1, INK);
    box(8, 18, 1, 4, SHADE); box(7, 21, 3, 2, LIGHT);
  } else if (kind === 'sofa') {
    frame(2, 2, w - 4, 18, cloth); box(4, 4, w - 8, 7, lightCloth); frame(0, 9, 6, 12, cloth); frame(w - 6, 9, 6, 12, cloth); box(7, 13, w - 14, 7, cloth); box(18, 12, 1, 8, SHADE); box(4, 21, 4, 3, SHADE); box(w - 8, 21, 4, 3, SHADE);
  } else if (kind === 'computer') {
    frame(2,0,w-4,15,'#8baba6');frame(4,2,w-8,11,'#344b52');box(6,4,8,1,'#b5d09c');box(6,7,12,1,'#d9ba7e');box(12,15,3,4,SHADE);box(8,18,11,2,WOOD);frame(2,20,w-4,2,'#b9c6ae');
  } else if (kind === 'desk') {
    frame(0,h-12,w,5,WOOD);box(2,h-7,3,7,SHADE);box(w-5,h-7,3,7,SHADE);box(2,h-11,w-4,1,LIGHT);frame(w-13,h-7,9,5,'#ba9870');box(w-10,h-6,2,1,INK);frame(5,h-15,13,4,'#e9dbb9');box(7,h-14,8,1,'#c4b08c');
  } else if (kind === 'tv') {
    frame(1, 5, w - 2, 18, WOOD); frame(4, 8, w - 10, 12, '#8ba4a1'); box(5, 9, w - 12, 10, frameIndex % 2 ? '#9aaf8f' : '#8da9b4'); box(7 + frameIndex * 2, 12, 6, 5, '#d8c48e'); box(w - 5, 10, 2, 2, '#d2bb8b'); box(w - 5, 16, 2, 2, '#d2bb8b'); box(5, 23, 3, 5, SHADE); box(w - 8, 23, 3, 5, SHADE); box(10, 1, 1, 5, INK); box(11, 3, 5, 1, INK);
  } else if (kind === 'record-player') {
    frame(1, 8, w - 2, 16, WOOD); frame(1, 0, w - 2, 8, lightCloth); box(5, 10, 14, 6, '#394541'); box(8, 9, 8, 8, '#394541'); box(11, 11, 3, 3, cloth); box(20, 10, 2, 9, '#d9c39b'); box(4, 24, 3, 4, SHADE); box(w - 7, 24, 3, 4, SHADE); box(5, 19, 5, 2, SHADE);
  } else if (kind === 'fireplace') {
    frame(2, 6, w - 4, h - 7, '#a59885'); box(0, 4, w, 4, WOOD); frame(6, 13, w - 12, h - 15, '#493f3d'); box(9, h - 7, 12, 2, '#795d45'); if (night) { box(12, h - 13, 7, 7, '#d58d4f'); box(14 + frameIndex % 2, h - 17, 3, 9, '#f3ca71'); box(16, h - 11, 2, 5, '#ffe6a2'); } box(2, h - 2, w - 4, 2, SHADE);
  } else if (kind === 'tea-set') {
    frame(0, h - 12, w, 5, WOOD); box(3, h - 7, 3, 7, SHADE); box(w - 6, h - 7, 3, 7, SHADE); frame(3, 3, 10, 7, lightCloth); box(5, 1, 5, 2, cloth); box(13, 4, 3, 3, cloth); frame(18, 6, 5, 4, '#f1dfbb'); if (frameIndex % 2) box(19, 2, 1, 2, '#cdd4bd');
  } else if (kind === 'wardrobe') {
    frame(1, 0, w - 2, h - 2, WOOD); frame(3, 3, w / 2 - 4, h - 8, LIGHT); frame(w / 2, 3, w / 2 - 3, h - 8, LIGHT); box(w / 2 - 3, 20, 1, 3, INK); box(w / 2 + 2, 20, 1, 3, INK); box(3, h - 3, 4, 3, SHADE); box(w - 7, h - 3, 4, 3, SHADE);
  } else if (kind === 'carrot-bowl' || kind === 'water-bowl') {
    frame(1, h - 6, w - 2, 5, cloth); box(3, h - 4, w - 6, 2, lightCloth); box(3, h - 7, w - 6, 2, kind === 'water-bowl' ? '#8ebec8' : '#8f7752');
    if (kind === 'carrot-bowl') { box(5, 3, 3, 6, '#d79b5e'); box(8, 4, 3, 4, '#e7b270'); box(6, 1, 1, 3, '#71935e'); box(9, 2, 1, 3, '#71935e'); }
  } else if (kind === 'rabbit-bed') {
    frame(1, 6, w - 2, h - 7, '#b2966c'); box(3, 4, w - 6, 6, lightCloth); box(5, 5, w - 10, 2, cloth); for (let x = 3; x < w - 3; x += 4) box(x, 11, 1, 3, '#dfbf86');
  } else if (kind === 'tunnel') {
    frame(2, 4, w - 4, h - 5, cloth); box(6, 1, w - 12, 4, lightCloth); box(3, 8, 8, h - 10, '#504d45'); box(5, 6, 4, 3, '#504d45'); box(12, 4, 1, h - 5, lightCloth); box(21, 4, 1, h - 5, lightCloth);
  } else if (kind === 'guitar') {
    box(8, 1, 3, 20, SHADE); box(7, 0, 5, 6, WOOD); frame(4, 17, 10, 10, '#c8985c'); frame(2, 23, 14, 10, '#d9ae6e'); box(7, 21, 5, 5, '#66513f'); box(9, 5, 1, 26, '#e8cf99');
  } else if (kind === 'toybox') {
    frame(1, 8, w - 2, 14, WOOD); box(3, 10, w - 6, 9, cloth); box(5, 2, 7, 8, '#b3bfa0'); box(15, 4, 7, 6, '#c18c7c'); box(19, 1, 3, 4, '#c18c7c'); box(7, 15, 13, 2, lightCloth);
  }
  if (style && style !== 'country') {
    const colors: Record<string,string> = style === 'scandi' ? { [WOOD]: '#c5bba4', [LIGHT]: '#eee7ce', [SHADE]: '#8a8c7d' } : style === 'arcade' ? { [WOOD]: '#6d7095', [LIGHT]: '#b4a2c4', [SHADE]: '#494f72' } : { [WOOD]: '#7c9368', [LIGHT]: '#bdc394', [SHADE]: '#516f54' };
    grid.forEach((row,y) => row.forEach((c,x) => { if (c && colors[c]) grid[y][x] = colors[c]; }));
    if (style === 'arcade' && !['picture','clock','plant','water-bowl','carrot-bowl'].includes(kind)) { box(3, h - 7, Math.max(2, w - 6), 1, '#d6aa9e'); box(3, h - 5, Math.max(2, w - 6), 1, '#9bbfba'); }
  }
  return grid;
}
export function rabbitGrid(frameIndex = 0, action: 'idle' | 'hop' | 'eat' | 'sleep' | 'play' = 'idle'): PixelGrid {
  const { grid, box } = draw(20, 16), white = '#eee5ce', shade = '#cabda6';
  box(5, 7, 12, 7, INK); box(6, 7, 10, 6, white); box(3, 9, 4, 4, white); box(15, 8, 3, 5, white);
  if (action === 'sleep') { box(5, 6, 9, 3, white); box(14, 10, 3, 1, INK); }
  else { const wiggle = action === 'hop' || action === 'play' ? frameIndex % 2 : 0; box(7, 1 + wiggle, 3, 7, INK); box(8, 2 + wiggle, 1, 5, '#d9a8a1'); box(12, 0, 3, 8, INK); box(13, 1, 1, 5, '#d9a8a1'); box(14, 9, 2, 2, INK); box(14, 9, 1, 1, '#fff8e8'); }
  box(7, 13, 8, 2, shade); box(4, 14, 4, 2, shade); box(13, 14, 4, 2, shade); box(17, 11, 2, 1, '#c58f87');
  if (action === 'eat') { box(17, 12, 2, 3, '#dfa26a'); box(18, 10, 1, 2, '#7f9d6b'); if (frameIndex % 2) box(16, 12, 1, 1, '#c58f87'); }
  return grid;
}
export function souvenirGrid(kind: Souvenir): PixelGrid {
  const { grid, box } = draw(14, 14);
  if (kind === 'cat') { box(3, 5, 8, 7, '#d9bb8e'); box(3, 2, 3, 5, '#d9bb8e'); box(8, 2, 3, 5, '#d9bb8e'); box(5, 7, 1, 2, INK); box(8, 7, 1, 2, INK); }
  else if (kind === 'flower') { box(6, 5, 2, 8, '#789364'); box(4, 2, 6, 6, '#d59b8a'); box(6, 4, 2, 2, '#f2d38d'); }
  else if (kind === 'star') { box(5, 1, 3, 11, '#e7c078'); box(1, 5, 11, 3, '#e7c078'); }
  else { box(2, 3, 2, 8, '#91a8af'); box(4, 1, 3, 2, '#91a8af'); box(4, 11, 3, 2, '#91a8af'); box(10, 3, 2, 8, '#91a8af'); }
  return grid;
}
