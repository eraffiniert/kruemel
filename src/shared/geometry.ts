import type { HitReport, Rect } from './types.ts';

export function contains(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && y >= rect.y && x < rect.x + rect.width && y < rect.y + rect.height;
}

export function validHitReport(value: unknown, bounds: Rect, interior = false): value is HitReport {
  if (!value || typeof value !== 'object') return false;
  const data = value as Record<string, unknown>;
  return typeof data.dragging === 'boolean' && Array.isArray(data.regions) && data.regions.length <= 48 && data.regions.every(region => {
    if (!region || typeof region !== 'object') return false;
    return ['x', 'y', 'width', 'height'].every(key => typeof region[key] === 'number' && Number.isFinite(region[key]))
      && region.width > 0 && region.width <= (interior ? Math.max(1120,bounds.width) : 560) && region.height > 0 && region.height <= (interior ? Math.max(700,bounds.height) : 320)
      && region.x >= -560 && region.x <= bounds.width + 560 && region.y >= -320 && region.y <= bounds.height + 320;
  });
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
