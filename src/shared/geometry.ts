import type { Rect } from './types.ts';

export function contains(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && y >= rect.y && x < rect.x + rect.width && y < rect.y + rect.height;
}

export function validRegion(value: unknown, bounds: Rect): value is Rect & { held: boolean } {
  if (!value || typeof value !== 'object') return false;
  const region = value as Record<string, unknown>;
  return ['x', 'y', 'width', 'height'].every(key => typeof region[key] === 'number' && Number.isFinite(region[key]))
    && (region.width as number) > 0 && (region.width as number) <= 256
    && (region.height as number) > 0 && (region.height as number) <= 256
    && (region.x as number) >= -256 && (region.x as number) <= bounds.width + 256
    && (region.y as number) >= -256 && (region.y as number) <= bounds.height + 256
    && typeof region.held === 'boolean';
}
