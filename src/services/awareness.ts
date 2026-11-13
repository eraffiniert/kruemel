import { validHomePlan } from '../core/home-context.ts';
import { sceneAttention } from '../core/attention.ts';
import { speechFacts } from '../core/speech.ts';
import { imageChanged } from '../core/personality.ts';
import { isAllowedApp, mayCapture } from '../core/privacy.ts';
import { observeScene, rememberUser, textId } from '../core/memory.ts';
import { currentNeed, localReply, say } from '../core/state.ts';
import type { Activity, AIStatus, Attention, NativeFrame, PetState, ReactionKind, Rect, ScreenScene, World, Need } from '../shared/types.ts';
import type { OllamaClient } from './ollama.ts';
import { StoryDirector } from '../core/stories.ts';
import { groundScene, statusEvidence, sceneTextHint } from '../core/visual-evidence.ts';

export type Target = NativeFrame['windows'][number] & { displayId?: number; contextKey?: string };
export interface AwarenessHost {
  state(): PetState; world(): World; activity(): Activity;
  flags(): { locked: boolean; suspended: boolean; permission: boolean; occupied?: boolean };
  target(manual: boolean): Target | null; currentWindow(id: number): Target | null;
  capture(target: Target, options: { maxEdge: number; region: Rect | null }): Promise<Record<string, unknown>>;
  commit(state: PetState): void; attention(value: Attention | null): void; intent(intent: string): void; status(value: Partial<AIStatus>): void;
  trace?(event: string): void;
}
export class Awareness {
  private stories=new StoryDirector();
  private busy: 'vision' | 'remark' | 'chat' | null = null;
  private generation = 0; private nextLook = 0; private lastWindow = 0; private lastAttempt = 0; private lastAgency = 0;
  private lastScene: { value: ScreenScene; windowId: number; bundle: string; key:string; at: number; fingerprint: string; textFingerprint:string; cropped: boolean } | null = null;
  private pending: { reason: string; fallback: string; kind: ReactionKind; until: number } | null = null;
  private firstScreenComment = true;
  private noticeKey = ''; private scanCount = 0; private discoveryCount=0;
  private speechQueue:NonNullable<PetState['reaction']>[]=[];
  private ai: OllamaClient; private host: AwarenessHost;
  constructor(ai: OllamaClient, host: AwarenessHost) { this.ai = ai; this.host = host; }
  get active() { return this.busy; }
  private canSee(target: Target | null, manual = false): target is Target {
    const state = this.host.state(), flags = this.host.flags();
    const live = target ? this.host.currentWindow(target.id) : null;
    const allowed = target?.displayId !== undefined ? state.settings.screenMode === 'desktop' : !!target && isAllowedApp(state.settings, target.bundle);
    return !!target && !!live && live.bundle === target.bundle && mayCapture(state.settings, { ...flags, allowed, paused: state.paused, focused: state.focused, sleeping: state.sleeping || this.host.activity().roomAction === 'bed', manual });
  }
  private localRect(target: Target): Rect { const bounds = this.host.world().bounds; return { ...target.frame, x: target.frame.x - bounds.x, y: target.frame.y - bounds.y }; }
  private context(now = Date.now()): string {
    const state = this.host.state(), scene = this.lastScene;
    const target=this.host.target(true);
    return state.settings.screenEnabled && scene && (scene.bundle === 'desktop' ? state.settings.screenMode === 'desktop' : isAllowedApp(state.settings, scene.bundle)) && target?.bundle === scene.bundle && `${target.id}:${target.contextKey??''}`===scene.key && now - scene.at < (scene.value.statusEvidence?12_000:60_000) ? `${scene.value.statusEvidence==='error'?'Aktuell textgeprüfte Fehlermeldung: ':''}${scene.value.description}; Blickziel: ${scene.value.focus.label}` : '';
  }
  notice(target: Target | null, now = Date.now()) {
    if (!this.canSee(target) || `${target.id}:${target.contextKey ?? ''}` === this.noticeKey) return;
    if(this.stories.current?.kind==='detective'){this.stories.cancel();this.host.intent('story:stop');}
    this.noticeKey = `${target.id}:${target.contextKey ?? ''}`;
    this.host.trace?.(`notice:${this.noticeKey}`);
    this.lastWindow = target.id;
    if (this.busy === 'vision') this.cancelVision();
    const rect = this.localRect(target);
    this.host.attention({ at: now, until: now + 35_000, phase: 'noticed', windowId: target.id, window: rect, point: { x: rect.x + rect.width / 2, y: rect.y + rect.height * .45 }, label: target.app, subject: 'other', emotion: 'curious', intent: 'watch', fromModel: false });
    this.nextLook = now + 1600; this.host.status({ nextLookAt: this.nextLook });
  }
  invalidate() { this.stories.cancel();this.host.intent('story:stop');this.cancelVision(); this.lastScene = null; this.lastWindow = 0; this.noticeKey = ''; this.firstScreenComment = true; this.host.attention(null); this.nextLook = 0; this.lastAttempt = Date.now(); }
  cancelVision() { if (this.busy === 'vision') { this.host.trace?.('cancel.vision'); this.generation++; this.ai.cancel(); this.busy = null; } }
  cancelAll() { this.stories.cancel();this.host.intent('story:stop');this.host.trace?.('cancel.all'); this.generation++; this.ai.cancel(); this.busy = null; this.pending = null; this.speechQueue=[]; }
  personalize(reaction:NonNullable<PetState['reaction']>){
    this.speechQueue=this.speechQueue.filter(r=>r.kind!==reaction.kind);this.speechQueue.push(reaction);this.speechQueue=this.speechQueue.slice(-5);
    if(this.busy==='vision')this.cancelVision();if(!this.busy)void this.nextSpeech();
  }
  private async nextSpeech(){const r=this.speechQueue.shift();if(!r)return;await this.remark(speechFacts(r,this.host.state()), '',r.kind,{wish:r.wish});}
  tick(now = Date.now()) {
    const state = this.host.state(), flags = this.host.flags();
    if (!state.settings.aiEnabled || state.paused || state.focused || flags.locked || flags.suspended) {if(this.stories.current){this.stories.cancel();this.host.intent('story:stop');}return;}
    if(state.settings.stories&&state.settings.aiAgency&&!flags.occupied&&!state.sleeping)for(const intent of this.stories.tick(now))this.host.intent(intent);
    else if(this.stories.current){this.stories.cancel();this.host.intent('story:stop');}
    this.notice(this.host.target(false), now);
    if(this.speechQueue.length&&!this.busy){void this.nextSpeech();return;}
    if (this.pending && !this.busy) { const item = this.pending; this.pending = null; if (item.until > now) void this.remark(item.reason, item.fallback, item.kind); return; }
    if (this.busy) return;
    if (flags.occupied) return;
    if (state.settings.screenEnabled && now >= this.nextLook && !state.sleeping) { void this.scan(); return; }
    if (!state.sleeping && !state.reaction && now - state.lastSpokeAt >= state.settings.commentInterval * 1000 && now - this.lastAttempt >= 15_000 && now - state.createdAt > 10_000) {
      const need = currentNeed(state), reason = need === 'food' ? 'Du hast gerade etwas Hunger. Bitte deinen Menschen freundlich um einen Keks.' : need === 'play' ? 'Du hättest Lust auf ein gemeinsames Spiel.' : need === 'sleep' ? 'Du bist müde und möchtest bald in deine Hütte.' : this.host.activity().insideHouse ? 'Du beschäftigst dich gerade in deiner eingerichteten Hütte.' : 'Du bist bei deinem Menschen. Greife eine passende Beobachtung oder Erinnerung auf; gern auch nur einen kleinen Gedanken.';
      void this.remark(reason, need === 'food' ? 'Mein Bauch hat gerade ziemlich deutlich Keks gesagt.' : 'Ich bin gern hier. Auch ohne besonderen Anlass.', 'autonomy');
    }
  }
  async scan(manual = false, region: Rect | null = null, chosen?: Target) {
    const target = chosen ?? this.host.target(manual);
    if (!this.canSee(target, manual)) { if (manual) this.host.status({ message: this.host.state().settings.screenMode === 'desktop' ? 'Bitte Bildwahrnehmung einschalten und macOS die Bildschirmaufnahme erlauben.' : 'Bitte Bildwahrnehmung einschalten, macOS die Aufnahme erlauben und eine App freigeben.' }); this.nextLook = Date.now() + 3000; return; }
    if (this.busy) { if (manual) this.host.status({ message: 'Ein kleiner Gedanke läuft noch. Gleich kann Krümel wieder hinschauen.' }); return; }
    // A requested look already notices this target. The next world tick must
    // not cancel that in-flight capture as though it were an app switch.
    this.noticeKey = `${target.id}:${target.contextKey ?? ''}`;
    const ticket = ++this.generation; this.busy = 'vision';
    const settings = this.host.state().settings;
    const privacyKey = `${settings.screenMode}:${settings.excludedApps.join(',')}`;
    const privacyMatches = () => { const current = this.host.state().settings; return `${current.screenMode}:${current.excludedApps.join(',')}` === privacyKey; };
    let hint = '';
    const activity=this.host.activity(),nearby=this.host.world().windows?.find(w=>activity.x>=w.frame.x-70&&activity.x<=w.frame.x+w.frame.width+70&&Math.abs(activity.y-w.frame.y-w.frame.height)<220&&isAllowedApp(settings,w.bundle));
    const perched = this.host.world().surfaces.find(s => s.id === activity.surfaceId)?.windowId ?? activity.windowId ?? nearby?.id;
    const perchedWindow = perched ? this.host.currentWindow(perched) : null;
    if (target.displayId !== undefined && perchedWindow && isAllowedApp(settings, perchedWindow.bundle)) {
      hint = `Du bist gerade direkt am Fenster von ${perchedWindow.app}. Sei neugierig auf seine konkret sichtbare Tätigkeit und kommentiere sie frech und liebevoll.`;
      if (!manual && !region && ++this.scanCount % 2 === 0) {
        const r = perchedWindow.frame, frame = target.frame;
        const x = Math.max(frame.x, r.x), y = Math.max(frame.y, r.y), right = Math.min(frame.x + frame.width, r.x + r.width), bottom = Math.min(frame.y + frame.height, r.y + r.height);
        if (right - x > 60 && bottom - y > 60) region = { x: (x - frame.x) / frame.width, y: (y - frame.y) / frame.height, width: (right - x) / frame.width, height: (bottom - y) / frame.height };
      }
    }
    if(!manual&&++this.discoveryCount%3===2)hint+=' Stelle dieses Mal eine kurze konkrete Frage zum sichtbaren Motiv, statt es nur zu beschreiben.';
    this.nextLook = Date.now() + settings.visionInterval * 1000; this.host.status({ nextLookAt: this.nextLook });
    const rect = this.localRect(target), noticed = sceneAttention({ category: 'other', subject: 'other', description: '', focus: { x: 500, y: 450, label: target.app }, confidence: 1, emotion: 'curious', intent: 'watch', comment: '' }, target.id, rect, region);
    this.host.attention({ ...noticed, phase: 'thinking', fromModel: false });
    try {
      const maxEdge = { fast: 448, balanced: 640, detailed: 896 }[settings.visionQuality];
      this.host.trace?.('capture.start');
      const result = await this.host.capture(target, { maxEdge, region });
      this.host.trace?.(`capture.done:mask=${result.maskedFraction ?? 0}`);
      if (ticket !== this.generation || !this.canSee(target, manual) || !privacyMatches()) { this.host.trace?.(`discard.capture:${ticket}/${this.generation}`); return; }
      if (typeof result.image !== 'string' || typeof result.fingerprint !== 'string') throw new Error('Dieses Fenster lässt sich gerade nicht aufnehmen.');
      if (typeof result.bundle === 'string' && result.bundle !== target.bundle) return;
      if (typeof result.maskedFraction === 'number' && result.maskedFraction >= .98) { this.lastScene = null; this.host.attention(null); this.host.status({ phase: 'ready', message: 'Diese Ansicht ist durch deine App-Ausnahmen abgedeckt. Krümel schaut hier nicht hinein.' }); return; }
      const cached = this.lastScene,textFingerprint=textId(sceneTextHint(result.textEvidence));
      if (!manual && !region && !cached?.cropped && cached?.windowId === target.id && cached.key===`${target.id}:${target.contextKey??''}` && cached.textFingerprint===textFingerprint && !cached.value.statusEvidence && !statusEvidence(result.textEvidence,'error') && !statusEvidence(result.textEvidence,'success') && !imageChanged(cached.fingerprint, result.fingerprint)) {
        this.lastScene = { ...cached, at: Date.now() };
        this.host.attention(this.attentionFor(cached.value, target, null));
        this.host.status({ phase: 'ready', message: 'Krümel beobachtet weiter. Das Bild hat sich kaum verändert.' });
        return;
      }
      this.host.trace?.('model.start');
      let { context } = await this.ai.describe(result.image, this.host.state(), this.context(), !!region, hint, result.textEvidence);
      this.host.trace?.('model.done');
      if (ticket !== this.generation || !this.canSee(target, manual) || !privacyMatches()) { this.host.trace?.(`discard.model:${ticket}/${this.generation}`); return; }
      if(context.statusEvidence==='error'){
        // A model reply can arrive after the human has already fixed the
        // problem. Recheck the same permitted pixels before speaking/storing.
        const latest=await this.host.capture(target,{maxEdge,region});
        if(ticket!==this.generation||!this.canSee(target,manual)||!privacyMatches())return;
        if(!statusEvidence(latest.textEvidence,'error')){context=groundScene(context);this.host.status({lastContext:context.description,targetLabel:context.focus.label});}
      }
      const current = this.host.target(manual);
      if (current?.id !== target.id && !chosen) return;
      const attended = this.attentionFor(context, target, region);
      if(!attended){this.lastScene=null;this.host.attention(null);this.host.status({phase:'ready',message:'Dieser Bereich gehört zu einer ausgenommenen App. Krümel schaut woanders hin.'});return;}
      const memoryBundle = attended && attended.windowId > 0 ? this.host.currentWindow(attended.windowId)?.bundle ?? target.bundle : target.bundle;
      const observed = observeScene(this.host.state(), context, memoryBundle);
      this.host.commit(observed.state);
      this.lastScene = { value: context, windowId: target.id, bundle: target.bundle,key:`${target.id}:${target.contextKey??''}`, at: Date.now(), fingerprint: result.fingerprint,textFingerprint, cropped: !!region };
      this.host.attention(attended);
      const storyActions=this.stories.observe(context,memoryBundle,attended.windowId,this.host.state(),Date.now(),manual);for(const intent of storyActions)this.host.intent(intent);
      const state = this.host.state(), canSpeak = manual || !state.reaction && (this.firstScreenComment && Date.now() - state.lastSpokeAt > 8000 || Date.now() - state.lastSpokeAt >= state.settings.commentInterval * 1000);
      if (!this.stories.current&&!storyActions.length&&context.confidence >= .5 && state.settings.aiAgency && !state.focused && !state.sleeping && Date.now() - this.lastAgency > 12_000) {
        this.host.intent(`ai:${context.intent}`); this.lastAgency = Date.now();
      }
      if (canSpeak) {
        let text = context.comment;
        if (observed.transition) { const thought = await this.ai.remark(observed.transition, this.host.state(), this.context()); text = thought.reply; }
        if (ticket !== this.generation || !this.canSee(target, manual) || !privacyMatches()) return;
        if (text) { this.host.commit(say(this.host.state(), 'ai', text, Date.now(), { source: 'model' })); this.firstScreenComment = false; }
      }
    } catch (error) {
      this.host.trace?.(`scan.error:${error instanceof Error ? error.message : 'unknown'}`);
      if (ticket === this.generation && this.host.state().settings.aiEnabled && !(error instanceof Error && error.name === 'AbortError')) this.host.status({ phase: 'error', message: error instanceof Error ? error.message : 'Krümel konnte gerade nicht hinschauen.' });
    } finally { if (ticket === this.generation) this.busy = null; }
  }
  private attentionFor(scene: ScreenScene, target: Target, region: Rect | null): Attention | null {
    const attention = sceneAttention(scene, target.id, this.localRect(this.host.currentWindow(target.id) ?? target), region);
    if (target.displayId !== undefined) {
      const window = this.host.world().windows?.find(w => attention.point.x >= w.frame.x && attention.point.x < w.frame.x + w.frame.width && attention.point.y >= w.frame.y && attention.point.y < w.frame.y + w.frame.height);
      if (window) {
        if (!isAllowedApp(this.host.state().settings, window.bundle)) return null;
        attention.windowId = window.id; attention.window = window.frame;
      }
    }
    return attention;
  }
  async remark(reason: string, fallback: string, kind: ReactionKind = 'autonomy', options:{wish?:Need;context?:boolean}={}) {
    const state = this.host.state(), flags = this.host.flags();
    if (state.paused || flags.locked || flags.suspended) return;
    if (!state.settings.aiEnabled) { this.host.commit(say(state, kind, fallback)); return fallback; }
    if (this.busy === 'chat') { this.pending = { reason, fallback, kind, until: Date.now() + 10_000 }; return; }
    if (this.busy === 'vision') this.cancelVision();
    if (this.busy) { this.pending = { reason, fallback, kind, until: Date.now() + 10_000 }; return; }
    const ticket = ++this.generation; this.busy = 'remark'; this.lastAttempt = Date.now();
    try {
      const thought = await this.ai.remark(reason, state, options.context===false?'':this.context(),kind==='autonomy');
      const latest = this.host.state(), currentFlags = this.host.flags();
      if (ticket !== this.generation || !latest.settings.aiEnabled || latest.paused || currentFlags.locked || currentFlags.suspended || latest.sleeping && kind === 'autonomy') return;
      this.host.commit(say(latest, kind, thought.reply, Date.now(), { source: 'model',wish:options.wish }));
      if (!this.stories.current&&latest.settings.aiAgency && !latest.focused && !latest.sleeping && kind === 'autonomy') this.host.intent(validHomePlan(latest,thought.objectId)?`room-plan:${thought.objectId}`:`ai:${thought.intent}`);
      return thought.reply;
    } catch (error) {
      if (ticket === this.generation && this.host.state().settings.aiEnabled && !(error instanceof Error && error.name === 'AbortError')) this.host.status({phase:'error',message:'Krümels lokaler KI-Kopf braucht gerade einen Moment. Du kannst ihn unter Krümels Kopf neu starten.'});
    } finally { if (ticket === this.generation) this.busy = null; }
  }
  async chat(input: string): Promise<string> {
    if (this.busy === 'chat') throw new Error('Deine vorige Nachricht wird noch beantwortet.');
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
