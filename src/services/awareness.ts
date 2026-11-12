import { sceneAttention } from '../core/attention.ts';
import { imageChanged } from '../core/personality.ts';
import { isAllowedApp, mayCapture } from '../core/privacy.ts';
import { observeScene, rememberUser } from '../core/memory.ts';
import { currentNeed, localReply, say } from '../core/state.ts';
import type { Activity, AIStatus, Attention, NativeFrame, PetState, ReactionKind, Rect, ScreenScene, World } from '../shared/types.ts';
import type { OllamaClient } from './ollama.ts';

export type Target = NativeFrame['windows'][number];
export interface AwarenessHost {
  state(): PetState; world(): World; activity(): Activity;
  flags(): { locked: boolean; suspended: boolean; permission: boolean };
  target(manual: boolean): Target | null; currentWindow(id: number): Target | null;
  capture(target: Target, options: { maxEdge: number; region: Rect | null }): Promise<Record<string, unknown>>;
  commit(state: PetState): void; attention(value: Attention | null): void; intent(intent: string): void; status(value: Partial<AIStatus>): void;
}
export class Awareness {
  private busy: 'vision' | 'remark' | 'chat' | null = null;
  private generation = 0; private nextLook = 0; private lastWindow = 0; private lastAttempt = 0; private lastAgency = 0;
  private lastScene: { value: ScreenScene; windowId: number; bundle: string; at: number; fingerprint: string; cropped: boolean } | null = null;
  private pending: { reason: string; fallback: string; kind: ReactionKind; until: number } | null = null;
  private firstScreenComment = true;
  private ai: OllamaClient; private host: AwarenessHost;
  constructor(ai: OllamaClient, host: AwarenessHost) { this.ai = ai; this.host = host; }
  get active() { return this.busy; }
  private canSee(target: Target | null, manual = false): target is Target {
    const state = this.host.state(), flags = this.host.flags();
    const live = target ? this.host.currentWindow(target.id) : null;
    return !!target && !!live && live.bundle === target.bundle && mayCapture(state.settings, { ...flags, allowed: isAllowedApp(state.settings, target.bundle), paused: state.paused, focused: state.focused, sleeping: state.sleeping || this.host.activity().roomAction === 'bed', manual });
  }
  private localRect(target: Target): Rect { const bounds = this.host.world().bounds; return { ...target.frame, x: target.frame.x - bounds.x, y: target.frame.y - bounds.y }; }
  private context(now = Date.now()): string {
    const state = this.host.state(), scene = this.lastScene;
    return state.settings.screenEnabled && scene && isAllowedApp(state.settings, scene.bundle) && this.host.target(true)?.bundle === scene.bundle && now - scene.at < 180_000 ? `${scene.value.description}; Blickziel: ${scene.value.focus.label}` : '';
  }
  notice(target: Target | null, now = Date.now()) {
    if (!this.canSee(target) || target.id === this.lastWindow) return;
    this.lastWindow = target.id;
    if (this.busy === 'vision') this.cancelVision();
    const rect = this.localRect(target);
    this.host.attention({ at: now, until: now + 35_000, phase: 'noticed', windowId: target.id, window: rect, point: { x: rect.x + rect.width / 2, y: rect.y + rect.height * .45 }, label: target.app, subject: 'other', emotion: 'curious', intent: 'watch', fromModel: false });
    this.nextLook = now + 1600; this.host.status({ nextLookAt: this.nextLook });
  }
  invalidate() { this.cancelVision(); this.lastScene = null; this.lastWindow = 0; this.firstScreenComment = true; this.host.attention(null); this.nextLook = 0; this.lastAttempt = Date.now(); }
  cancelVision() { if (this.busy === 'vision') { this.generation++; this.ai.cancel(); this.busy = null; } }
  cancelAll() { this.generation++; this.ai.cancel(); this.busy = null; this.pending = null; }
  tick(now = Date.now()) {
    const state = this.host.state(), flags = this.host.flags();
    if (!state.settings.aiEnabled || state.paused || state.focused || flags.locked || flags.suspended) return;
    this.notice(this.host.target(false), now);
    if (this.pending && !this.busy) { const item = this.pending; this.pending = null; if (item.until > now) void this.remark(item.reason, item.fallback, item.kind); return; }
    if (this.busy) return;
    if (state.settings.screenEnabled && now >= this.nextLook && !state.sleeping) { void this.scan(); return; }
    if (!state.sleeping && !state.reaction && now - state.lastSpokeAt >= state.settings.commentInterval * 1000 && now - this.lastAttempt >= 15_000 && now - state.createdAt > 10_000) {
      const need = currentNeed(state), reason = need === 'food' ? 'Du hast gerade etwas Hunger. Bitte deinen Menschen freundlich um einen Keks.' : need === 'play' ? 'Du hättest Lust auf ein gemeinsames Spiel.' : need === 'sleep' ? 'Du bist müde und möchtest bald in deine Hütte.' : this.host.activity().insideHouse ? 'Du beschäftigst dich gerade in deiner eingerichteten Hütte.' : 'Du bist bei deinem Menschen. Greife eine passende Beobachtung oder Erinnerung auf; gern auch nur einen kleinen Gedanken.';
      void this.remark(reason, need === 'food' ? 'Mein Bauch hat gerade ziemlich deutlich Keks gesagt.' : 'Ich bin gern hier. Auch ohne besonderen Anlass.', 'autonomy');
    }
  }
  async scan(manual = false, region: Rect | null = null, chosen?: Target) {
    const target = chosen ?? this.host.target(manual);
    if (!this.canSee(target, manual)) { if (manual) this.host.status({ message: 'Bitte Bildwahrnehmung einschalten, macOS die Aufnahme erlauben und eine App freigeben.' }); this.nextLook = Date.now() + 3000; return; }
    if (this.busy) { if (manual) this.host.status({ message: 'Ein kleiner Gedanke läuft noch. Gleich kann Krümel wieder hinschauen.' }); return; }
    const ticket = ++this.generation; this.busy = 'vision';
    const settings = this.host.state().settings;
    this.nextLook = Date.now() + settings.visionInterval * 1000; this.host.status({ nextLookAt: this.nextLook });
    const rect = this.localRect(target), noticed = sceneAttention({ category: 'other', subject: 'other', description: '', focus: { x: 500, y: 450, label: target.app }, confidence: 1, emotion: 'curious', intent: 'watch', comment: '' }, target.id, rect, region);
    this.host.attention({ ...noticed, phase: 'thinking', fromModel: false });
    try {
      const maxEdge = { fast: 448, balanced: 640, detailed: 896 }[settings.visionQuality];
      const result = await this.host.capture(target, { maxEdge, region });
      if (ticket !== this.generation || !this.canSee(target, manual)) return;
      if (typeof result.image !== 'string' || typeof result.fingerprint !== 'string') throw new Error('Dieses Fenster lässt sich gerade nicht aufnehmen.');
      if (typeof result.bundle === 'string' && result.bundle !== target.bundle) return;
      const cached = this.lastScene;
      if (!manual && !region && !cached?.cropped && cached?.windowId === target.id && !imageChanged(cached.fingerprint, result.fingerprint)) {
        this.lastScene = { ...cached, at: Date.now() };
        this.host.attention(sceneAttention(cached.value, target.id, this.localRect(this.host.currentWindow(target.id) ?? target)));
        this.host.status({ phase: 'ready', message: 'Krümel beobachtet weiter. Das Bild hat sich kaum verändert.' });
        return;
      }
      const { context } = await this.ai.describe(result.image, this.host.state(), this.context(), !!region);
      if (ticket !== this.generation || !this.canSee(target, manual)) return;
      const current = this.host.target(manual);
      if (current?.id !== target.id && !chosen) return;
      const observed = observeScene(this.host.state(), context, target.bundle);
      this.host.commit(observed.state);
      this.lastScene = { value: context, windowId: target.id, bundle: target.bundle, at: Date.now(), fingerprint: result.fingerprint, cropped: !!region };
      this.host.attention(sceneAttention(context, target.id, this.localRect(this.host.currentWindow(target.id) ?? target), region));
      const state = this.host.state(), canSpeak = manual || !state.reaction && (this.firstScreenComment && Date.now() - state.lastSpokeAt > 8000 || Date.now() - state.lastSpokeAt >= state.settings.commentInterval * 1000);
      if (context.confidence >= .5 && state.settings.aiAgency && !state.focused && !state.sleeping && Date.now() - this.lastAgency > 12_000) {
        this.host.intent(`ai:${context.intent}`); this.lastAgency = Date.now();
      }
      if (canSpeak) {
        let text = context.comment;
        if (observed.transition) { const thought = await this.ai.remark(observed.transition, this.host.state(), this.context()); text = thought.reply; }
        if (ticket !== this.generation || !this.canSee(target, manual)) return;
        if (context.confidence < .45) text = 'Da bin ich mir noch nicht sicher. Ich schaue lieber etwas genauer hin.';
        if (text) { this.host.commit(say(this.host.state(), 'ai', text, Date.now(), { source: context.confidence < .45 ? 'local' : 'model' })); this.firstScreenComment = false; }
      }
    } catch (error) {
      if (ticket === this.generation && this.host.state().settings.aiEnabled && !(error instanceof Error && error.name === 'AbortError')) this.host.status({ phase: 'error', message: error instanceof Error ? error.message : 'Krümel konnte gerade nicht hinschauen.' });
    } finally { if (ticket === this.generation) this.busy = null; }
  }
  async remark(reason: string, fallback: string, kind: ReactionKind = 'autonomy') {
    const state = this.host.state(), flags = this.host.flags();
    if (state.paused || flags.locked || flags.suspended) return;
    if (!state.settings.aiEnabled) { this.host.commit(say(state, kind, fallback)); return; }
    if (this.busy === 'chat') { this.pending = { reason, fallback, kind, until: Date.now() + 10_000 }; return; }
    if (this.busy === 'vision') this.cancelVision();
    if (this.busy) { this.pending = { reason, fallback, kind, until: Date.now() + 10_000 }; return; }
    const ticket = ++this.generation; this.busy = 'remark'; this.lastAttempt = Date.now();
    try {
      const thought = await this.ai.remark(reason, state, this.context());
      const latest = this.host.state(), currentFlags = this.host.flags();
      if (ticket !== this.generation || !latest.settings.aiEnabled || latest.paused || currentFlags.locked || currentFlags.suspended || latest.sleeping && kind === 'autonomy') return;
      this.host.commit(say(latest, kind, thought.reply, Date.now(), { source: 'model' }));
      if (latest.settings.aiAgency && !latest.focused && !latest.sleeping && kind === 'autonomy') this.host.intent(`ai:${thought.intent}`);
    } catch (error) {
      if (ticket === this.generation && this.host.state().settings.aiEnabled && !(error instanceof Error && error.name === 'AbortError')) this.host.commit(say(this.host.state(), kind, fallback));
    } finally { if (ticket === this.generation) this.busy = null; }
  }
  async chat(input: string): Promise<string> {
    if (this.busy === 'chat') return 'Ein Gedanke nach dem anderen, Partner.';
    this.cancelAll();
    let state = rememberUser(this.host.state(), input); this.host.commit(state);
    if (!state.settings.aiEnabled) { state = localReply(state, input); this.host.commit(state); return state.reaction?.text ?? ''; }
    const ticket = ++this.generation; this.busy = 'chat';
    try {
      const reply = await this.ai.chat(input, state, this.context());
      state = this.host.state(); if (ticket !== this.generation || !state.settings.aiEnabled) return '';
      state = { ...state, history: [...state.history, { role: 'you' as const, text: input, at: Date.now(), source: 'model' as const }].slice(-30) };
      this.host.commit(say(state, 'chat', reply, Date.now(), { source: 'model' })); return reply;
    } catch (error) { if (ticket !== this.generation || !this.host.state().settings.aiEnabled) return ''; throw error; }
    finally { if (ticket === this.generation) this.busy = null; }
  }
}
