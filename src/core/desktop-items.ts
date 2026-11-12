import type { Rect, World } from '../shared/types.ts';
export function binRect(world: World, size = 1): Rect {
  const width=32*size,height=40*size,offset = 65 * size + width/2+5*size;
  const right = world.house.x + offset;
  const x = right + width/2 < world.dock.right ? right : world.house.x - offset;
  return { x: Math.max(3, Math.min(world.bounds.width-width-3, x-width/2)), y: world.house.y-height, width, height };
}
