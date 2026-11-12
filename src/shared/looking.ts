import { characterGrid, fitClothing, PALETTES, type Appearance } from './art.ts';
import type { LookDirection, Pose } from './types.ts';
import type { PixelGrid } from './pixels.ts';

/** Separate front/three-quarter/profile/back artwork keeps every foot pixel
 * on the original baseline, rather than rotating a flat sprite in space. */
export function lookingGrid(pose: Pose, frame: number, appearance: Appearance, direction: LookDirection, eyeX = 0, eyeY = 0): PixelGrid {
  let grid = characterGrid(pose, frame, appearance);
  if (direction === 'front' && (!eyeX && !eyeY || !['idle', 'look', 'think', 'sit'].includes(pose))) return grid;
  const p = PALETTES[appearance.palette], ink = '#30352f', offset = pose === 'perch'||pose==='read-seated' ? 3 : 0;
  const box = (x: number, y: number, w: number, h: number, color: string) => { y += offset; for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (grid[yy]?.[xx]) grid[yy][xx] = color; };
  // Erase the face only inside the silhouette; arms, feet and the hat survive.
  box(15, 21, 18, 8, p.body);
  if (direction === 'back') {
    box(17, 22, 2, 7, p.light); box(30, 24, 2, 5, p.shade);
    if (appearance.stage >= 1) { box(15, 31, 18, 2, p.accent); box(23, 31, 3, 4, p.accent); }
    box(22, 19, 2, 1, p.shade); box(25, 20, 2, 1, p.shade);
    fitClothing(grid,appearance.outfit??'none',pose==='perch'||pose==='read-seated'||pose==='sit',true);
    if (!appearance.outfit || appearance.outfit === 'none' || appearance.outfit === 'scarf') { box(24, 30, 1, 3, p.shade); box(23, 32, 1, 1, p.shade); box(25, 32, 1, 1, p.shade); }
    return grid;
  }
  if (direction === 'side') {
    const narrow: PixelGrid = grid.map(row => Array(row.length).fill(null));
    grid.forEach((row, y) => row.forEach((color, x) => { if (color) narrow[y][Math.round(24 + (x - 24) * .8)] = color; })); grid = narrow;
    box(30, 23 + eyeY, 2, 4, ink); box(30, 23 + eyeY, 1, 1, '#fffdf5');
    box(31, 28, 3, 1, p.blush); box(33, 29, 2, 1, ink);
  } else if (direction === 'quarter') {
    box(24 + Math.max(0, eyeX), 23 + eyeY, 3, 4, ink); box(25, 23 + eyeY, 1, 1, '#fffdf5');
    box(32, 24 + eyeY, 2, 3, ink); box(23, 28, 3, 1, p.blush); box(30, 29, 2, 1, ink);
    if (appearance.stage >= 1) box(23, 21, 4, 1, ink);
  } else {
    for (const x of [18, 27]) { box(x + eyeX, 23 + eyeY, 3, 4, ink); box(x + eyeX, 23 + eyeY, 1, 1, '#fffdf5'); }
    box(15, 27, 3, 1, p.blush); box(30, 27, 3, 1, p.blush);
    box(22, 28, 1, 1, ink); box(25, 28, 1, 1, ink); box(23, 29, 2, 1, ink);
  }
  if (appearance.mood === 'sad' || pose === 'sad') {
    const eyes = direction === 'quarter' ? [24, 32] : direction === 'side' ? [30] : [18, 27];
    for (const x of eyes) { box(x, 23, 4, 5, ink); box(x, 23, 2, 2, '#fffdf5'); box(x, 27, 4, 1, '#a5cad6'); }
  } else if (appearance.mood === 'annoyed' || appearance.mood === 'withdrawn') {
    const left = direction === 'quarter' ? 23 : direction === 'side' ? 28 : 16;
    box(left,21,3,1,ink);box(left+2,22,3,1,ink);if(direction!=='side'){box(left+10,22,3,1,ink);box(left+12,21,3,1,ink);}box(direction==='quarter'?29:22,30,4,1,ink);
  } else if (appearance.mood === 'loving') {
    box(direction==='quarter'?22:15,27,4,2,p.blush);box(direction==='quarter'?33:30,27,3,2,p.blush);
  }
  return grid;
}
