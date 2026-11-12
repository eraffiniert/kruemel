import { pixelGrid, PALETTE, type PixelGrid } from './pixels.ts';
import type { HatName, MoodName, OutfitName, PaletteName, Pose, Settings } from './types.ts';
import { FOOT_BASELINE, HANG_HAND_ROW } from './metrics.ts';
export { FOOT_BASELINE } from './metrics.ts';

export const CHARACTER_SIZE = 48;
export const HOUSE_WIDTH = 64, HOUSE_HEIGHT = 56;
export const PALETTES: Record<PaletteName, { label: string; body: string; light: string; shade: string; deep: string; blush: string; accent: string }> = {
  biscuit: { label: 'Vanillekeks', body: '#fff2ce', light: '#fffbe8', shade: '#ebc88b', deep: '#d69e6d', blush: '#ec9b88', accent: '#a5cfa5' },
  mint: { label: 'Minzbonbon', body: '#c5e4c9', light: '#e4f4d8', shade: '#8dbb9c', deep: '#669686', blush: '#e6a38e', accent: '#f4d786' },
  peach: { label: 'Pfirsich', body: '#f8c8aa', light: '#ffe5c7', shade: '#dc9b8c', deep: '#bd7e80', blush: '#d77979', accent: '#b8d7b2' },
  lavender: { label: 'Heidelbeer', body: '#d5c9e8', light: '#eee1f4', shade: '#ada0cf', deep: '#847fae', blush: '#e7a8b9', accent: '#b6d8ce' },
  midnight: { label: 'Sternenstaub', body: '#8998b6', light: '#b7c2d6', shade: '#687a96', deep: '#53647e', blush: '#ce9fa8', accent: '#f0d694' },
};
export const HATS: { id: HatName; label: string; description: string }[] = [
  { id: 'leaf', label: 'Blättchen', description: 'Die originale Klecksfrisur.' },
  { id: 'cowboy', label: 'Cowboyhut', description: 'Howdy, Partner. Ein Fenster wartet.' },
  { id: 'beanie', label: 'Bommelmütze', description: 'Für besonders gemütliche Abenteuer.' },
  { id: 'crown', label: 'Krümelkrone', description: 'Regiert über genau eine Hundehütte.' },
  { id: 'none', label: 'Oben ohne', description: 'Einfach Klecks sein.' },
  { id: 'wizard', label: 'Zauberhut', description: 'Kann angeblich Fenster verhexen.' },
  { id: 'beret', label: 'Baskenmütze', description: 'Hat heute künstlerische Absichten.' },
  { id: 'headphones', label: 'Kopfhörer', description: 'Hört sehr wichtige Klecksmusik.' },
  { id: 'flower', label: 'Blumenkranz', description: 'Ein wandelnder kleiner Frühling.' },
  { id: 'cap', label: 'Arcade-Cap', description: 'Bereit für den nächsten Highscore.' },
  { id: 'frog', label: 'Froschhut', description: 'Quak. Mehr muss man dazu nicht sagen.' },
];
export const OUTFITS: { id: OutfitName; label: string }[] = [{ id: 'none', label: 'Pur Klecks' }, { id: 'scarf', label: 'Kuschelschal' }, { id: 'overalls', label: 'Latzhose' }, { id: 'raincoat', label: 'Regenmantel' }, { id: 'pajamas', label: 'Sternenpyjama' }, { id: 'cape', label: 'Abenteuercape' }, { id: 'sweater', label: 'Ringelpulli' }];
export interface Appearance { palette: PaletteName; hat: HatName; stage: number; outfit?: OutfitName; mood?: MoodName }
/** Dye existing interior body pixels. The silhouette, outlines and feet stay
 * intact even when the body squashes, grows, turns or raises its arms. */
export function fitClothing(grid: PixelGrid, outfit: OutfitName, squish = false, back = false) {
  if(outfit==='none')return;
  const top=squish?32:29,ink='#30352f';
  const fabric=outfit==='raincoat'?'#d3b45a':outfit==='overalls'?'#7898a6':outfit==='pajamas'?'#aaa1c4':outfit==='sweater'?'#bc8d7b':outfit==='scarf'?'#b77973':'#9385ad';
  const shade=outfit==='raincoat'?'#ad914b':outfit==='overalls'?'#526f83':outfit==='pajamas'?'#81789e':outfit==='sweater'?'#96695f':outfit==='scarf'?'#8d5e61':'#6e678c';
  const dye=(x:number,y:number,c:string)=>{if(grid[y]?.[x]&&grid[y][x]!==ink)grid[y][x]=c;};
  for(let y=outfit==='cape'&&back?22:top;y<35;y++){
    const row=grid[y],left=row.findIndex(Boolean),right=row.reduce((at,c,x)=>c?x:at,-1);
    for(let x=left+1;x<right;x++){
      if(outfit==='scarf'&&y>top+1&&!(x>=29&&x<=32))continue;
      if(outfit==='overalls'&&y<top+2&&!(x>=19&&x<=29))continue;
      if(outfit==='cape'&&!back&&x>left+3&&x<right-3)continue;
      dye(x,y,x<left+3||x>right-3?shade:fabric);
    }
  }
  if(outfit==='scarf'){for(let y=top;y<35;y++)dye(30,y,y===top?'#d6a18a':shade);}
  if(outfit==='overalls'){
    for(const x of[17,30])for(let y=top-1;y<top+3;y++)dye(x,y,fabric);
    for(const x of[18,30])dye(x,top+1,'#edcf86');
    for(let y=top+3;y<35;y++)dye(24,y,shade);for(let x=21;x<28;x++)dye(x,top+2,shade);
  }
  if(outfit==='pajamas'){for(const[x,y]of[[17,top+1],[30,top+3],[25,top+1]]){dye(x,y,'#efdc9e');}for(let y=top;y<35;y++)dye(24,y,shade);}
  if(outfit==='sweater')for(let x=10;x<39;x++){dye(x,top+2,'#e5bda0');dye(x,34,shade);}
  if(outfit==='raincoat')for(let y=top;y<35;y++){dye(24,y,shade);if(y%2)dye(25,y,'#e9cf80');}
}
const empty = (width: number, height: number): PixelGrid => Array.from({ length: height }, () => Array<string | null>(width).fill(null));
function painter(grid: PixelGrid) {
  return (x: number, y: number, width: number, height: number, color: string | null) => {
    for (let py = Math.round(y); py < Math.round(y + height); py++) for (let px = Math.round(x); px < Math.round(x + width); px++) if (grid[py] && px >= 0 && px < grid[py].length) grid[py][px] = color;
  };
}
export function characterGrid(pose: Pose = 'idle', frame = 0, appearance: Appearance = { palette: 'biscuit', hat: 'leaf', stage: 0 }): PixelGrid {
  const mapped: Pose = pose === 'run' ? 'walk' : ['climb', 'think', 'proud', 'look', 'wave', 'stretch', 'dance'].includes(pose) ? 'idle'
    : ['fall', 'held'].includes(pose) ? 'held' : ['yawn', 'sneeze'].includes(pose) ? 'happy'
    : ['land', 'sit', 'roll', 'perch'].includes(pose) ? 'eat' : pose === 'sad' || pose === 'annoyed' ? 'sulk' : pose === 'love' ? 'happy' : ['hang', 'glide', 'read', 'drink', 'type', 'guitar'].includes(pose) ? 'idle' : pose;
  const squish = ['land', 'sit', 'roll', 'perch'].includes(pose) || pose === 'eat' && frame % 2 === 0;
  const source = pixelGrid(mapped, squish ? 0 : frame % 4);
  const src = painter(source), p = PALETTE;
  if (appearance.hat !== 'leaf') src(0, 0, 32, 7, null);
  if (appearance.stage >= 1) {
    // New markings and changing proportions distinguish an older form even
    // when the player temporarily previews every stage at the same scale.
    src(7, 23, 18, 1, p.mint); src(12, 24, 8, 1, p.leaf);
    if (!['happy', 'sleep', 'eat'].includes(mapped)) { src(9, 13, 4, 1, p.outline); src(19, 13, 4, 1, p.outline); }
  }
  if (appearance.stage >= 2) {
    src(7, 6, 3, 4, p.outline); src(8, 7, 2, 3, p.cream);
    src(22, 6, 3, 4, p.outline); src(22, 7, 2, 3, p.cream);
    src(0, 21, 4, 2, p.outline); src(0, 19, 2, 3, p.outline); src(1, 20, 2, 2, p.mint);
    src(13, 24, 6, 2, p.mint); src(15, 26, 2, 1, p.leaf);
  }
  if (appearance.stage >= 3) {
    src(12,3,3,4,p.outline);src(13,3,1,3,p.mint);src(17,2,3,5,p.outline);src(18,3,1,3,p.leaf);
    src(10,24,3,1,p.light);src(20,24,3,1,p.light);
  }
  if (appearance.stage >= 4) {
    src(2,8,5,6,p.outline);src(3,9,3,4,p.cream);src(25,8,5,6,p.outline);src(26,9,3,4,p.cream);
    src(3,10,1,2,p.blush);src(28,10,1,2,p.blush);
  }
  if (appearance.stage >= 5) {
    for(const x of[7,23]){src(x,1,2,7,p.outline);src(x,2,1,5,p.shade);src(x-2,3,5,1,p.outline);}
    src(13,23,6,1,p.mint);src(15,22,2,3,p.mint);src(15,23,2,1,p.light);
  }
  if (appearance.stage >= 6) {
    src(0,17,4,5,p.outline);src(1,17,3,3,p.cream);src(28,17,4,5,p.outline);src(28,17,3,3,p.cream);
    for(const x of[8,22]){src(x,23,3,1,p.light);src(x+1,22,1,3,p.light);}
  }
  if (appearance.stage >= 7) {
    for(const x of[1,28]){src(x,12,3,3,p.outline);src(x,18,3,3,p.outline);src(x+1,13,1,7,p.light);}
    src(12,25,8,1,p.light);src(14,26,4,1,p.cream);src(15,3,2,3,p.light);
  }
  if (mapped === 'eat') { src(10, 25, 12, 1, p.shade); }
  if (pose === 'yawn' || pose === 'fall') {
    src(13, 19, 6, 4, p.outline); src(14, 20, 4, 2, p.blush);
  }
  if (pose === 'look') { src(10, 15, 3, 4, p.cream); src(19, 15, 3, 4, p.cream); src(11, 15, 2, 4, p.outline); src(20, 15, 2, 4, p.outline); }
  const colors = PALETTES[appearance.palette];
  const remap: Record<string, string> = { [p.cream]: colors.body, [p.light]: colors.light, [p.shade]: colors.shade, [p.deep]: colors.deep, [p.blush]: colors.blush, [p.mint]: colors.accent };
  let grid = empty(48, 48);
  source.forEach((row, y) => row.forEach((color, x) => {
    if (!color || pose === 'perch' && y >= 25) return;
    let px = x + 8, py = y + 8 + (pose === 'perch' ? 3 : 0);
    if (pose === 'stretch' && y < 26) py -= Math.round((26 - y) / 10);
    if (pose === 'dance' && y < 25) px += frame % 2 === 0 ? -1 : 1;
    if (grid[py]?.[px] !== undefined) grid[py][px] = remap[color] ?? color;
  }));
  const box = painter(grid), ink = p.outline;
  if (pose === 'wave' || pose === 'proud') {
    const hand = frame % 2 ? 18 : 15;
    box(36, 23, 3, 5, ink); box(38, hand, 3, 10, ink); box(37, hand, 5, 3, ink); box(38, hand, 3, 2, colors.body);
  }
  if (pose === 'dance') {
    const up = frame % 2 ? 0 : 5;
    box(5, 21 - up, 3, 9, ink); box(7, 25, 5, 3, ink); box(39, 16 + up, 3, 9, ink); box(35, 25, 5, 3, ink);
    box(5, 20 - up, 4, 3, colors.body); box(38, 15 + up, 4, 3, colors.body);
  }
  if (pose === 'fall' || pose === 'climb') {
    const wing = frame % 2 ? -4 : 3;
    box(4, 20 + wing, 8, 3, ink); box(2, 18 + wing, 4, 4, ink); box(3, 19 + wing, 3, 2, colors.body);
    box(36, 20 - wing, 8, 3, ink); box(42, 18 - wing, 4, 4, ink); box(42, 19 - wing, 3, 2, colors.body);
    if (pose === 'fall') { box(39, 14, 2, 4, '#9dc5d1'); box(40, 15, 2, 2, '#9dc5d1'); }
  }
  if (pose === 'think') { box(30, 27, 5, 3, ink); box(30, 27, 3, 2, colors.body); }
  if(pose==='glide'){
    box(9,20,4,10,ink);box(36,20,4,10,ink);box(10,20,2,8,colors.body);box(37,20,2,8,colors.body);
  }
  if (pose === 'hang') {
    box(9, HANG_HAND_ROW, 5, 3, ink); box(35, HANG_HAND_ROW, 5, 3, ink); box(10, HANG_HAND_ROW, 3, 2, colors.body); box(36, HANG_HAND_ROW, 3, 2, colors.body);
    box(11, 6, 3, 18, ink); box(36, 6, 3, 18, ink); box(12, 6, 1, 17, colors.body); box(37, 6, 1, 17, colors.body);
    if (frame % 2) { box(19, 33, 3, 3, colors.deep); box(27, 34, 4, 2, colors.deep); }
  }
  fitClothing(grid,appearance.outfit ?? 'none',squish);
  if (pose === 'sad' || appearance.mood === 'sad') {
    box(17, 22, 5, 6, ink); box(27, 22, 5, 6, ink); box(18, 22, 2, 2, '#fffdf5'); box(28, 22, 2, 2, '#fffdf5');
    box(17, 27, 5, 1, '#a5cad6'); box(27, 27, 5, 1, '#a5cad6'); box(23, 30, 3, 1, ink); box(22, 31, 1, 1, ink); box(26, 31, 1, 1, ink);
  } else if (pose === 'annoyed' || appearance.mood === 'annoyed' || appearance.mood === 'withdrawn') {
    box(16, 22, 6, 1, ink); box(17, 23, 6, 1, ink); box(27, 23, 6, 1, ink); box(28, 22, 6, 1, ink); box(23, 30, 5, 1, ink);
  }
  if (pose === 'read') {
    // The book is held BELOW the mouth. It cannot look like glasses anymore.
    box(14, 30, 21, 6, '#647da2'); box(15, 30, 9, 4, '#fff7df'); box(25, 30, 9, 4, '#e9dab6'); box(24, 30, 1, 5, '#756f86');
    box(17, 31, 5, 1, '#978974'); box(27, 31 + frame % 2, 5, 1, '#978974'); box(16, 33, 6, 1, '#c6b99b'); box(14, 35, 21, 1, '#495d81'); box(12, 31, 3, 3, ink); box(13, 31, 2, 2, colors.body); box(34, 31, 3, 3, ink); box(34, 31, 2, 2,colors.body);
  }
  if (pose === 'drink') { box(29, 28, 7, 6, '#abc8c2'); box(35, 29, 3, 3, ink); box(30, 27, 5, 1, '#604c3e'); if (frame % 2) box(31, 24, 1, 2, '#d3dbce'); }
  if (pose === 'type') { box(12, 31, 24, 4, '#778b91'); for (let x = 15; x < 34; x += 4) box(x, 32, 2, 1, '#d1d4be'); box(frame % 2 ? 17 : 25, 30, 5, 2, colors.body); }
  if (pose === 'guitar') { box(29, 23, 2, 10, '#80654c'); box(23, 29, 10, 6, '#c49356'); box(26, 30, 3, 3, '#564a3d'); box(24, 31 + frame % 2, 10, 1, '#ecd49f'); }
  if (pose === 'sneeze') {
    box(26, 27, 8, 3, ink); box(27, 27, 6, 2, colors.body);
    if (frame % 3 === 1) { box(39, 24, 3, 2, '#c2d3ce'); box(43, 21, 2, 2, '#c2d3ce'); box(43, 28, 3, 2, '#c2d3ce'); }
  }
  if (pose === 'eat' && frame % 2) { box(26, 28, 2, 2, colors.deep); box(30, 31, 1, 1, colors.shade); box(19, 29, 1, 1, colors.deep); }
  const brim = (squish ? 20 : 15) + (pose === 'perch' ? 3 : 0) + (pose === 'stretch' ? -2 : 0) + (pose === 'fall' && frame % 3 === 1 ? -2 : 0);
  if (appearance.hat === 'cowboy') {
    box(18, brim - 9, 12, 2, ink); box(16, brim - 7, 16, 7, ink);
    box(18, brim - 7, 12, 5, '#bb8856'); box(19, brim - 7, 5, 1, '#d8ad6a');
    box(17, brim - 2, 14, 2, '#725944'); box(11, brim, 26, 3, ink);
    box(9, brim - 1, 4, 3, ink); box(35, brim - 1, 4, 3, ink);
    box(12, brim, 24, 1, '#cf9c5e'); box(10, brim - 1, 2, 1, '#cf9c5e'); box(36, brim - 1, 2, 1, '#cf9c5e');
  } else if (appearance.hat === 'beanie') {
    box(18, brim - 9, 12, 2, ink); box(16, brim - 7, 16, 7, ink); box(18, brim - 7, 12, 6, '#91afa8');
    box(14, brim - 1, 20, 4, ink); box(15, brim, 18, 2, '#bbd1bd');
    box(22, brim - 13, 5, 4, ink); box(23, brim - 12, 3, 2, '#e5b276');
    for (let x = 18; x < 30; x += 3) box(x, brim - 6, 1, 4, '#73978e');
  } else if (appearance.hat === 'crown') {
    box(14, brim - 7, 20, 9, ink); box(15, brim - 6, 18, 7, '#e4bd62');
    box(16, brim - 11, 3, 6, ink); box(23, brim - 13, 3, 8, ink); box(30, brim - 11, 3, 6, ink);
    box(17, brim - 10, 1, 5, '#e4bd62'); box(24, brim - 12, 1, 7, '#e4bd62'); box(31, brim - 10, 1, 5, '#e4bd62');
    box(18, brim - 3, 2, 2, '#da9283'); box(24, brim - 3, 2, 2, '#87b6a8'); box(29, brim - 3, 2, 2, '#da9283');
  } else if (appearance.hat === 'wizard') {
    for (let y = 0; y < 13; y++) { const half = 1 + Math.floor(y / 2); box(24 - half, brim - 13 + y, half * 2, 1, '#7d80ac'); }
    box(12, brim, 25, 2, ink); box(13, brim, 23, 1, '#a2a1c6'); box(23, brim - 7, 3, 1, '#f2d27c'); box(24, brim - 8, 1, 3, '#f2d27c');
  } else if (appearance.hat === 'beret') {
    box(16, brim - 5, 19, 5, ink); box(14, brim - 4, 23, 3, '#a96e6b'); box(18, brim - 5, 15, 2, '#c38a7d'); box(27, brim - 7, 2, 2, ink);
  } else if (appearance.hat === 'headphones') {
    box(13, brim - 6, 22, 2, ink); box(12, brim - 4, 3, 13, '#6f8898'); box(34, brim - 4, 3, 13, '#6f8898'); box(11, brim + 3, 6, 7, ink); box(32, brim + 3, 6, 7, ink); box(12, brim + 4, 4, 4, '#a7beb6'); box(33, brim + 4, 4, 4, '#a7beb6');
  } else if (appearance.hat === 'flower') {
    box(14, brim - 1, 21, 2, '#789562'); for (const x of [15, 23, 31]) { box(x - 1, brim - 4, 5, 3, '#dba69e'); box(x, brim - 5, 3, 5, '#e6b6a3'); box(x + 1, brim - 3, 1, 1, '#f4d987'); }
  } else if (appearance.hat === 'cap') {
    box(17, brim - 7, 16, 7, '#698f91'); box(14, brim - 3, 3, 4, '#698f91'); box(14, brim, 25, 2, ink); box(22, brim - 5, 4, 3, '#f1d18a');
  } else if (appearance.hat === 'frog') {
    box(14, brim - 5, 21, 7, '#81a671'); box(15, brim - 8, 6, 5, '#81a671'); box(28, brim - 8, 6, 5, '#81a671'); box(17, brim - 7, 2, 2, ink); box(30, brim - 7, 2, 2, ink); box(20, brim - 1, 9, 1, '#466648');
  }
  if (pose === 'perch') {
    const left = frame % 2 ? 0 : 2;
    box(18, 36, 3, 5 + left, ink); box(27, 36, 3, 7 - left, ink);
    box(18, 39 + left, 5, 2, ink); box(26, 41 - left, 5, 2, ink);
    box(19, 39 + left, 3, 1, colors.deep); box(27, 41 - left, 3, 1, colors.deep);
  }
  if (pose === 'roll') {
    const rotated = empty(48, 48), draw = painter(rotated), turns = frame % 4;
    grid.forEach((row, y) => row.forEach((color, x) => {
      if (!color) return;
      let rx = x - 24, ry = y - 24;
      for (let i = 0; i < turns; i++) [rx, ry] = [-ry, rx];
      draw(rx + 24, ry + 24, 1, 1, color);
    }));
    const bottom = Math.max(...rotated.flatMap((row, y) => row.some(Boolean) ? [y] : []));
    grid = empty(48, 48); const align = painter(grid);
    rotated.forEach((row, y) => row.forEach((color, x) => { if (color) align(x, y + FOOT_BASELINE - 1 - bottom, 1, 1, color); }));
  }
  return grid;
}

export function houseGrid(color: Settings['houseColor'], front = false, asleep = false, style: Settings['houseStyle'] = 'cottage'): PixelGrid {
  const grid = empty(HOUSE_WIDTH, HOUSE_HEIGHT), box = painter(grid), ink = '#30352f';
  const roof = color === 'sage' ? '#89a98a' : color === 'blue' ? '#8da7b7' : '#c98b70';
  const roofShade = color === 'sage' ? '#64866e' : color === 'blue' ? '#667f99' : '#9e675a';
  if (!front) {
    box(9, 24, 46, 30, ink); box(11, 25, 42, 28, '#e8d8af');
    for (let y = 29; y < 53; y += 7) box(11, y, 42, 1, '#cfbc92');
    box(24, 29, 16, 25, ink); box(21, 34, 22, 20, ink); box(23, 35, 18, 18, '#55574a'); box(26, 31, 12, 22, '#55574a');
    box(24, 45, 16, 8, asleep ? '#c5b58e' : '#716852');
    box(6, 52, 52, 4, ink); box(8, 52, 48, 2, '#bdac85');
  } else {
    box(9, 25, 12, 27, '#e8d8af'); box(43, 25, 12, 27, '#e8d8af');
    box(9, 25, 2, 27, ink); box(53, 25, 2, 27, ink);
    for (let y = 29; y < 52; y += 7) { box(11, y, 10, 1, '#cfbc92'); box(43, y, 10, 1, '#cfbc92'); }
    box(21, 34, 2, 20, ink); box(41, 34, 2, 20, ink); box(24, 29, 2, 6, ink); box(38, 29, 2, 6, ink); box(26, 28, 12, 2, ink);
  }
  for (let y = 4; y < 24; y++) {
    const extent = Math.floor((y - 3) * 1.37);
    box(32 - extent, y, extent * 2, 1, ink);
    if (extent > 2) box(34 - extent, y, extent * 2 - 4, 1, y % 5 === 0 ? roofShade : roof);
  }
  box(3, 23, 58, 4, ink); box(5, 23, 54, 2, roofShade);
  box(28, 19, 8, 6, ink); box(29, 20, 6, 4, '#f4dfac');
  // A tiny K on the name plaque.
  box(30, 20, 1, 4, ink); box(33, 20, 1, 1, ink); box(32, 21, 1, 2, ink); box(33, 23, 1, 1, ink);
  if (front) { box(7, 53, 50, 3, ink); box(9, 53, 46, 1, '#bdac85'); }
  box(48, 33, 3, 5, ink); box(49, 34, 1, 3, asleep ? '#f5d68e' : '#b8bda2');
  if (style === 'stone') {
    grid.forEach((row, y) => row.forEach((pixel, x) => { if (pixel === '#e8d8af') grid[y][x] = (Math.floor(y / 5) + Math.floor(x / 8)) % 2 ? '#a8b3b1' : '#c2c9bc'; if (pixel === '#cfbc92') grid[y][x] = '#889b95'; }));
    box(10, 27, 9, 2, '#d3d8c4'); box(44, 43, 8, 2, '#d3d8c4');
  } else if (style === 'forest') {
    for (const x of [9, 51]) for (let y = 25; y < 49; y += 5) { box(x, y, 3, 5, '#6d8e68'); box(x - 2, y + 1, 3, 2, '#a0b47c'); }
    box(13, 45, 5, 2, '#c9988b'); box(46, 39, 4, 2, '#dec087');
  }
  return grid;
}
export function sleepingFaceGrid(appearance: Appearance, frame = 0, asleep = true): PixelGrid {
  const grid = empty(24, 16), box = painter(grid), p = PALETTES[appearance.palette], ink = '#30352f';
  box(6, 2, 12, 1, ink); box(3, 3, 18, 2, ink); box(2, 5, 20, 9, ink); box(4, 14, 16, 2, ink);
  box(6, 3, 12, 1, p.body); box(4, 4, 16, 10, p.body); box(3, 6, 18, 7, p.body); box(5, 14, 14, 1, p.shade);
  box(5, 8, 4, 1, ink); box(15, 8, 4, 1, ink); box(4, 10, 3, 1, p.blush); box(17, 10, 3, 1, p.blush);
  box(11, 11, 2, frame % 2 ? 2 : 1, ink);
  if (!asleep && frame % 2 === 0) { box(6, 6, 2, 3, ink); box(16, 6, 2, 3, ink); box(6, 6, 1, 1, '#fffdf5'); box(16, 6, 1, 1, '#fffdf5'); }
  return grid;
}
