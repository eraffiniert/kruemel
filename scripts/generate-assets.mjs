import { mkdir, writeFile as writeRaw, rename, rm } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { pixelGrid } from '../src/shared/pixels.ts';

// Replace generated files atomically; File Provider can hold an old asset open.
async function writeFile(target,data){const temp=new URL('.'+target.pathname.split('/').at(-1)+'.build-'+process.pid,target);try{await writeRaw(temp,data);await rename(temp,target);}finally{await rm(temp,{force:true}).catch(()=>{});}}
const assetRoot = new URL('../assets/', import.meta.url);
await mkdir(assetRoot, { recursive: true });

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return (value ^ 0xffffffff) >>> 0;
}
function chunk(kind, data) {
  const type = Buffer.from(kind);
  const size = Buffer.alloc(4); size.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4); checksum.writeUInt32BE(crc32(Buffer.concat([type, data])));
  return Buffer.concat([size, type, data, checksum]);
}
export function png(width, height, pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 6;
  const scanlines = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) Buffer.from(pixels.subarray(y * width * 4, (y + 1) * width * 4)).copy(scanlines, y * (width * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(scanlines)), chunk('IEND', Buffer.alloc(0))]);
}
function rgba(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255]; }
const grid = pixelGrid('idle');
function render(width, height, scale, offsetX, offsetY, backdrop) {
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const gx = Math.floor((x - offsetX) / scale), gy = Math.floor((y - offsetY) / scale);
    const color = grid[gy]?.[gx];
    if (color) pixels.set(rgba(color), (y * width + x) * 4);
    else if (backdrop) pixels.set(rgba(backdrop), (y * width + x) * 4);
  }
  return png(width, height, pixels);
}
await writeFile(new URL('kruemel.png', assetRoot), render(256, 256, 8, 0, 0));
const iconPng = render(1024, 1024, 24, 128, 128, '#f6d790');
await writeFile(new URL('icon.png', assetRoot), iconPng);
const iconChunk = Buffer.alloc(8); iconChunk.write('ic10'); iconChunk.writeUInt32BE(iconPng.length + 8, 4);
const iconHeader = Buffer.alloc(8); iconHeader.write('icns'); iconHeader.writeUInt32BE(iconPng.length + 16, 4);
await writeFile(new URL('AppIcon.icns', assetRoot), Buffer.concat([iconHeader, iconChunk, iconPng]));
const trayPixels = new Uint8Array(36 * 36 * 4);
for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
  if (grid[y][x] && (grid[y][x] === '#30352f' || y === 25)) trayPixels.set([0, 0, 0, 255], ((y + 2) * 36 + x + 2) * 4);
}
await writeFile(new URL('trayTemplate@2x.png', assetRoot), png(36, 36, trayPixels));
const small = new Uint8Array(18 * 18 * 4);
for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) {
  const alpha = Math.max(...[0, 1].flatMap(dy => [0, 1].map(dx => trayPixels[((y * 2 + dy) * 36 + x * 2 + dx) * 4 + 3])));
  small.set([0, 0, 0, alpha], (y * 18 + x) * 4);
}
await writeFile(new URL('trayTemplate.png', assetRoot), png(18, 18, small));
