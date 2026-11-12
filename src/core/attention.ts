import type { Attention, LookDirection, Rect, ScreenScene, Surface, World } from '../shared/types.ts';
import { SUBJECTS } from './memory.ts';
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const clean = (text: string, length: number) => text.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, length);
export function parseScene(value: unknown): ScreenScene | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, any>;
  if (!['document', 'coding', 'social', 'video', 'game', 'creative', 'other', 'unclear'].includes(v.category) || typeof v.description !== 'string' || typeof v.comment !== 'string' || !Number.isFinite(v.confidence)) return null;
  const focus = v.focus && typeof v.focus === 'object' ? v.focus : {};
  let x = Number.isFinite(focus.x) ? focus.x : 500, y = Number.isFinite(focus.y) ? focus.y : 500;
  if (x >= 0 && x <= 1 && y >= 0 && y <= 1) { x *= 1000; y *= 1000; }
  return { category: v.category, subject: SUBJECTS.includes(v.subject) ? v.subject : v.category === 'coding' ? 'code' : v.category === 'document' ? 'text' : v.category === 'creative' ? 'art' : v.category === 'video' ? 'video' : 'other',
    description: clean(v.description, 140), focus: { x: clamp(x, 0, 1000), y: clamp(y, 0, 1000), label: clean(typeof focus.label === 'string' ? focus.label : 'Dein Fenster', 50) },
    confidence: clamp(v.confidence, 0, 1), emotion: ['curious', 'amused', 'surprised', 'calm', 'puzzled'].includes(v.emotion) ? v.emotion : 'curious',
    intent: ['watch', 'approach', 'sit', 'celebrate', 'rest', 'ignore'].includes(v.intent) ? v.intent : 'watch', comment: clean(v.comment, 200) };
}
export function normalizedRegion(value: unknown): Rect | null {
  if (!value || typeof value !== 'object') return null;
  const r = value as Rect;
  if (![r.x, r.y, r.width, r.height].every(Number.isFinite) || r.x < 0 || r.y < 0 || r.width < .015 || r.height < .015 || r.x + r.width > 1.001 || r.y + r.height > 1.001) return null;
  return { x: r.x, y: r.y, width: Math.min(r.width, 1 - r.x), height: Math.min(r.height, 1 - r.y) };
}
export function sceneAttention(scene: ScreenScene, windowId: number, window: Rect, region: Rect | null = null, now = Date.now()): Attention {
  const crop = region ?? { x: 0, y: 0, width: 1, height: 1 };
  const x = scene.confidence >= .5 ? crop.x + scene.focus.x / 1000 * crop.width : .5;
  const y = scene.confidence >= .5 ? crop.y + scene.focus.y / 1000 * crop.height : .5;
  return { at: now, until: now + 45_000, phase: 'ready', windowId, window, point: { x: window.x + window.width * x, y: window.y + window.height * y },
    label: scene.confidence >= .5 ? scene.focus.label : 'Dein Fenster', subject: scene.subject, emotion: scene.emotion, intent: scene.confidence >= .5 ? scene.intent : 'watch', fromModel: true };
}
export function approachSurface(world: World, attention: Attention, halfFoot: number): { surface: Surface; x: number } {
  const candidates = world.surfaces.filter(surface => surface.windowId === attention.windowId && surface.right - surface.x > halfFoot * 2 + 10);
  const surface = candidates.sort((a, b) => Math.abs((a.x + a.right) / 2 - attention.point.x) - Math.abs((b.x + b.right) / 2 - attention.point.x))[0] ?? world.dock;
  return { surface, x: clamp(attention.point.x, surface.x + halfFoot + 4, surface.right - halfFoot - 4) };
}
export class Gaze {
  attention: Attention | null = null; turn = 0; frontUntil = 0; shoulderUntil = 0;
  observe(attention: Attention | null) { this.attention = attention; }
  greet(now = Date.now(), duration = 3500) { this.frontUntil = now + duration; }
  comment(now = Date.now()) { this.shoulderUntil = now + 2100; }
  sample(dt: number, x: number, y: number, height: number, available = true, now = Date.now()): { direction: LookDirection; facing: number; eyeX: number; eyeY: number } {
    const active = available && this.attention && this.attention.until > now && this.frontUntil < now ? this.attention : null;
    const dx = active ? active.point.x - x : 0, dy = active ? active.point.y - (y - height * .65) : 0;
    const desired = active ? this.shoulderUntil > now ? 1 : Math.abs(dx) < 170 && dy < -40 ? 2 : 1 : 0;
    this.turn += clamp(desired - this.turn, -dt * 6, dt * 6);
    let direction: LookDirection = this.turn > 1.6 ? 'back' : this.turn > .45 ? 'quarter' : 'front';
    if (active && Math.abs(dx) > 330 && Math.abs(dy) < 170 && this.turn > .8) direction = 'side';
    return { direction, facing: dx < 0 ? -1 : 1, eyeX: active ? Math.round(clamp(dx / 170, -1, 1)) : 0, eyeY: active ? Math.round(clamp(dy / 220, -1, 1)) : 0 };
  }
}
