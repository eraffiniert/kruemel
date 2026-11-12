import type { FurnitureKind, HouseState, Souvenir } from './types.ts';
import type { PixelGrid } from './pixels.ts';
import { furnitureInfo, ROOM_HEIGHT, ROOM_WIDTH } from '../core/house.ts';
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
  // A roof cut open to expose rafters, resting on a solid visible foundation.
  for (let y = 2; y < 20; y++) { const inset = Math.max(1, 19 - y); box(inset, y, ROOM_WIDTH - inset * 2, 1, y % 4 === 0 ? '#9e6553' : '#bf8062'); }
  box(0, 19, ROOM_WIDTH, 77, INK); box(3, 22, 138, 69, wall);
  for (let x = 10; x < 137; x += 11) { box(x, 24, 1, 37, wallShade); for (let y = 28; y < 57; y += 13) { box(x + 4, y, 2, 2, '#fff0cc'); box(x + 5, y - 1, 1, 1, wallShade); } }
  box(3, 61, 138, 31, floor);
  for (let y = 66; y < 91; y += 7) { box(3, y, 138, 1, floorLine); for (let x = (y % 2 ? 6 : 20); x < 138; x += 30) box(x, y - 6, 1, 6, floorLine); }
  box(3, 60, 138, 3, WOOD); box(3, 60, 138, 1, SHADE); box(4, 63, 136, 1, LIGHT);
  box(0, 19, 5, 75, INK); box(2, 22, 2, 69, WOOD); box(139, 19, 5, 75, INK); box(140, 22, 2, 69, WOOD);
  box(0, 19, 144, 5, INK); box(3, 20, 138, 2, LIGHT); box(69, 6, 6, 16, INK); box(71, 7, 2, 13, LIGHT);
  frame(101, 29, 29, 26, LIGHT); frame(104, 31, 23, 20, night ? '#43516f' : '#abd4cf');
  if (night) { box(118, 33, 4, 4, '#f5deb0'); box(120, 32, 3, 4, '#43516f'); box(108, 36, 1, 1, '#f8ecc8'); box(118, 44, 1, 1, '#f8ecc8'); }
  else { box(118, 34, 5, 5, '#f4d48b'); box(105, 44, 21, 5, '#8eae84'); box(111, 42, 6, 3, '#a5bf91'); }
  box(114, 31, 2, 21, WOOD); box(103, 40, 25, 2, WOOD); box(101, 52, 30, 3, SHADE); box(102, 52, 29, 1, LIGHT);
  for (const x of [99, 128]) { box(x, 28, 5, 25, '#b77c79'); box(x + 1, 29, 1, 21, '#d69a89'); box(x, 45, 5, 2, '#e3bf8c'); }
  // Small doorway at floor level, visually grounding the outside/inside path.
  frame(75, 56, 17, 7, '#765742'); box(78, 58, 11, 3, '#4d443b');
  box(0, 91, 144, 5, INK); box(2, 91, 140, 2, LIGHT); box(3, 94, 138, 1, '#826348');
  return grid;
}
export function furnitureGrid(kind: FurnitureKind, variant = 0, frameIndex = 0, night = false, hour = 12, minute = 0): PixelGrid {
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
  }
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
