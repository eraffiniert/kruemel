import type { Rect, World } from '../shared/types.ts';
export function binRect(world: World, size = 1): Rect {
  const offset = 80 * size + 31;
  const right = world.house.x + offset;
  const x = right + 18 < world.dock.right ? right : world.house.x - offset;
  return { x: Math.max(3, Math.min(world.bounds.width - 35, x - 16)), y: world.house.y - 42, width: 32, height: 42 };
}
