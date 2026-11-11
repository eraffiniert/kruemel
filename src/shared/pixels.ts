import type { Pose } from './types.ts';

export const PALETTE = {
  outline: '#30352f', cream: '#fff2ce', light: '#fffbe8', shade: '#ebc88b',
  deep: '#d69e6d', blush: '#ec9b88', mint: '#a5cfa5', leaf: '#5e8d6c', white: '#fffdf5',
};
export type PixelGrid = (string | null)[][];
export const PIXEL_SIZE = 32;

/** Original 32 × 32 sprite, generated on a hard pixel grid without smoothing. */
export function pixelGrid(pose: Pose = 'idle', frame = 0): PixelGrid {
  const grid: PixelGrid = Array.from({ length: 32 }, () => Array<string | null>(32).fill(null));
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    for (let py = y; py < y + h; py++) for (let px = x; px < x + w; px++) {
      if (py >= 0 && py < 32 && px >= 0 && px < 32) grid[py][px] = color;
    }
  };
  const p = PALETTE;
  const asleep = pose === 'sleep';
  const squish = asleep || (pose === 'eat' && frame % 2 === 0);
  const top = squish ? 12 : 7;
  const rows = squish
    ? [[11, 20], [8, 23], [6, 25], [5, 26], [4, 27], [4, 27], [3, 28], [3, 28], [3, 28], [4, 27], [5, 26], [7, 24], [10, 21]]
    : [[13, 18], [10, 21], [8, 23], [7, 24], [6, 25], [5, 26], [5, 26], [4, 27], [4, 27], [4, 27], [3, 28], [3, 28], [3, 28], [3, 28], [4, 27], [4, 27], [5, 26], [6, 25], [8, 23], [11, 20]];
  const body = new Set<string>();
  for (let row = 0; row < rows.length; row++) for (let x = rows[row][0]; x <= rows[row][1]; x++) body.add(`${x},${top + row}`);
  for (const point of body) {
    const [x, y] = point.split(',').map(Number);
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !body.has(`${x + dx},${y + dy}`));
    grid[y][x] = edge ? p.outline : y >= 23 ? p.shade : x < 10 && y < 16 ? p.light : p.cream;
  }
  // A tiny leaf makes the silhouette recognizable even at desktop size.
  box(14, top - 3, 2, 4, p.outline);
  box(16, top - 4, 4, 1, p.outline);
  box(16, top - 3, 5, 2, p.outline);
  box(16, top - 3, 3, 1, p.mint);
  box(16, top - 2, 3, 1, p.leaf);
  if (pose !== 'held') {
    const left = pose === 'walk' && frame % 2 === 0 ? 1 : 0;
    const right = pose === 'walk' && frame % 2 === 1 ? 1 : 0;
    box(8 - left, 26, 5, 2, p.outline); box(19 + right, 26, 5, 2, p.outline);
    box(9 - left, 26, 3, 1, p.deep); box(20 + right, 26, 3, 1, p.deep);
  } else {
    box(9, 26, 3, 4, p.outline); box(20, 26, 3, 4, p.outline);
    box(10, 26, 1, 3, p.deep); box(21, 26, 1, 3, p.deep);
  }
  const faceY = asleep ? 18 : 15;
  if (asleep || pose === 'happy') {
    box(9, faceY + 1, 4, 1, p.outline); box(19, faceY + 1, 4, 1, p.outline);
    if (!asleep) { box(10, faceY, 2, 1, p.outline); box(20, faceY, 2, 1, p.outline); }
  } else if (pose === 'sulk') {
    box(9, faceY, 4, 1, p.outline); box(19, faceY, 4, 1, p.outline);
    box(11, faceY + 1, 2, 2, p.outline); box(19, faceY + 1, 2, 2, p.outline);
  } else if (frame === 3 && pose === 'idle') {
    box(10, faceY + 2, 3, 1, p.outline); box(19, faceY + 2, 3, 1, p.outline);
  } else {
    box(10, faceY, 3, 4, p.outline); box(19, faceY, 3, 4, p.outline);
    box(10, faceY, 1, 1, p.white); box(19, faceY, 1, 1, p.white);
  }
  box(7, faceY + 4, 3, 1, p.blush); box(22, faceY + 4, 3, 1, p.blush);
  if (pose === 'eat' || pose === 'held') {
    box(15, faceY + 4, 2, 2, p.outline);
  } else if (pose === 'sulk') {
    box(14, faceY + 5, 4, 1, p.outline);
  } else {
    box(14, faceY + 5, 1, 1, p.outline); box(17, faceY + 5, 1, 1, p.outline);
    box(15, faceY + 6, 2, 1, p.outline);
  }
  if (pose === 'happy' || pose === 'jump') {
    box(1, 17 - frame % 2, 3, 2, p.outline); box(28, 17 - frame % 2, 3, 2, p.outline);
    box(2, 17 - frame % 2, 1, 1, p.cream); box(29, 17 - frame % 2, 1, 1, p.cream);
  }
  return grid;
}
