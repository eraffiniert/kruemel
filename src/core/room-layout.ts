import type { HouseZone, Rect, Furnishing } from '../shared/types.ts';

/** Utility rooms occupy less floor area, while residents and furniture keep their pixel size. */
export function roomBounds(zone: HouseZone): Rect {
  if (zone === 'kitchen') return { x: 32, y: 34, width: 192, height: 110 };
  if (zone === 'bathroom') return { x: 40, y: 38, width: 176, height: 106 };
  return { x: 0, y: 0, width: 256, height: 144 };
}
export const utilityZone = (zone: HouseZone) => zone === 'kitchen' || zone === 'bathroom';
export function compactPoint(item: Furnishing, zone: HouseZone): Furnishing {
  if (!utilityZone(zone)) return item;
  const b = roomBounds(zone);
  return { ...item, x: Math.round(b.x + 7 + (item.x - 7) * (b.width - 14) / 242) };
}
export const gardenLanterns = [65, 109, 153, 197].map(x => ({ x, y: 34 }));
