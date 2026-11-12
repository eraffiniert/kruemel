import type { Message, Need, PetCommand, PetState, ReactionKind, Settings } from '../shared/types.ts';
import { defaultHouse, sanitizeHouse } from './house.ts';
import { emptyMemory, restoreMemory } from './memory.ts';
import { keepAwake } from './clock.ts';

const HOUR = 3_600_000;
const clamp = (value: number, max = 100, min = 0) => Math.min(max, Math.max(min, value));
export const DEFAULT_SETTINGS: Settings = {
  palette: 'biscuit', hat: 'leaf', size: 1, houseColor: 'terracotta', housePosition: .78, houseSize: 1, houseStyle: 'cottage',
  talkativeness: 'normal', roam: true, windows: true, showEdges: false,
  dockSetupDismissed: false,
  aiEnabled: false, screenEnabled: false, allowedApps: [],
  memoryEnabled: true, aiAgency: true, visionInterval: 25, commentInterval: 90, visionQuality: 'fast',
  dayNight: true, sleepTime: 23 * 60, wakeTime: 7 * 60,
};
export const STAGES = [
  { name: 'Knirps', at: 1, description: 'Klein, neugierig und ungefähr zu 80 % Keks.' },
  { name: 'Streuner', at: 5, description: 'Längere Beine. Größere Pläne. Gleicher Appetit.' },
  { name: 'Gefährte', at: 12, description: 'Ein ziemlich erwachsener Klecks. Meistens.' },
] as const;
export function levelInfo(xp: number) {
  let level = 1, start = 0, next = 45;
  while (xp >= next && level < 30) { start = next; level++; next += 35 + level * 10; }
  const stage = level >= 12 ? 2 : level >= 5 ? 1 : 0;
  return { level, stage, name: STAGES[stage].name, start, next, progress: clamp((xp - start) / (next - start) * 100) };
}
export function petScale(state: PetState): number {
  const level = levelInfo(state.xp).level;
  return Math.round((2.5 + Math.min(level - 1, 18) * .07) * state.settings.size * 4) / 4;
}
export function createState(now = Date.now()): PetState {
  return {
    version: 3, fullness: 78, energy: 85, joy: 72, affection: 0, meals: 0, games: 0,
    highScore: 0, xp: 0, totalActiveMs: 0, sleeping: false, focused: false, paused: false,
    createdAt: now, updatedAt: now, lastSpokeAt: 0, lastWishAt: 0, lastXp: {},
    settings: { ...DEFAULT_SETTINGS, allowedApps: [] }, history: [], reaction: null,
    memory: emptyMemory(), house: defaultHouse(), room: { inside: false, x: 83, action: 'wander' },
    clock: { awakeUntil: 0, nightSleeping: false, lastGreetingAt: 0 },
  };
}

export function sanitizeSettings(value: unknown, base: Settings = DEFAULT_SETTINGS): Settings {
  const next = { ...base, allowedApps: [...base.allowedApps] };
  if (!value || typeof value !== 'object') return next;
  const data = value as Record<string, unknown>;
  const enums = {
    palette: ['biscuit', 'mint', 'peach', 'lavender', 'midnight'],
    hat: ['leaf', 'cowboy', 'beanie', 'crown', 'none'], houseColor: ['terracotta', 'sage', 'blue'],
    talkativeness: ['quiet', 'normal', 'chatty', 'custom'],
    houseStyle: ['cottage', 'forest', 'stone'], visionQuality: ['fast', 'balanced', 'detailed'],
  };
  for (const [key, values] of Object.entries(enums)) if (typeof data[key] === 'string' && values.includes(data[key] as string)) Object.assign(next, { [key]: data[key] });
  for (const key of ['roam', 'windows', 'showEdges', 'dockSetupDismissed', 'aiEnabled', 'screenEnabled', 'memoryEnabled', 'aiAgency', 'dayNight'] as const) if (typeof data[key] === 'boolean') next[key] = data[key];
  if (typeof data.size === 'number' && Number.isFinite(data.size)) next.size = clamp(data.size, 1.3, .75);
  if (typeof data.housePosition === 'number' && Number.isFinite(data.housePosition)) next.housePosition = clamp(data.housePosition, .94, .06);
  for (const [key, min, max] of [['houseSize', .65, 1.5], ['visionInterval', 8, 120], ['commentInterval', 15, 900], ['sleepTime', 0, 1439], ['wakeTime', 0, 1439]] as const) {
    if (typeof data[key] === 'number' && Number.isFinite(data[key])) next[key] = key === 'houseSize' ? clamp(data[key] as number, max, min) : Math.round(clamp(data[key] as number, max, min));
  }
  if (Array.isArray(data.allowedApps)) next.allowedApps = [...new Set(data.allowedApps.filter((item): item is string => typeof item === 'string' && /^[\w.-]{2,160}$/.test(item)))].slice(0, 30);
  if (!next.aiEnabled) next.screenEnabled = false;
  return next;
}

/** v1 saves migrate automatically. Absence never creates care debt. */
export function restoreState(value: unknown, now = Date.now()): PetState {
  const state = createState(now);
  if (!value || typeof value !== 'object') return state;
  const saved = value as Record<string, unknown>;
  if (![1, 2, 3].includes(Number(saved.version))) return state;
  for (const key of ['fullness', 'energy', 'joy', 'affection'] as const) if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) state[key] = clamp(saved[key]);
  for (const key of ['meals', 'games', 'highScore', 'xp', 'totalActiveMs'] as const) if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) state[key] = Math.floor(clamp(saved[key], 1e10));
  for (const key of ['sleeping', 'focused'] as const) if (typeof saved[key] === 'boolean') state[key] = saved[key];
  for (const key of ['createdAt', 'lastSpokeAt', 'lastWishAt'] as const) if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) state[key] = clamp(saved[key], now);
  state.settings = sanitizeSettings(saved.settings);
  if (saved.settings && typeof saved.settings === 'object' && !('commentInterval' in saved.settings)) {
    state.settings.commentInterval = state.settings.talkativeness === 'quiet' ? 900 : state.settings.talkativeness === 'chatty' ? 30 : 90;
  }
  state.house = sanitizeHouse(saved.house); state.memory = restoreMemory(saved.memory, now);
  if (saved.room && typeof saved.room === 'object') {
    const room = saved.room as Record<string, unknown>;
    state.room = { inside: room.inside === true, x: typeof room.x === 'number' && Number.isFinite(room.x) ? Math.max(15, Math.min(129, room.x)) : 83,
      action: ['wander', 'bed', 'read', 'admire', 'water'].includes(String(room.action)) ? room.action as PetState['room']['action'] : 'wander' };
  }
  if (saved.clock && typeof saved.clock === 'object') {
    const clock = saved.clock as Record<string, unknown>;
    state.clock = { awakeUntil: typeof clock.awakeUntil === 'number' && Number.isFinite(clock.awakeUntil) ? Math.min(now + 3_600_000, clock.awakeUntil) : 0,
      nightSleeping: clock.nightSleeping === true, lastGreetingAt: typeof clock.lastGreetingAt === 'number' && Number.isFinite(clock.lastGreetingAt) ? Math.max(0, Math.min(now, clock.lastGreetingAt)) : 0 };
  }
  if (Array.isArray(saved.history)) state.history = saved.history.filter((item): item is Message => !!item && typeof item === 'object' && ['pet', 'you'].includes(item.role) && typeof item.text === 'string' && item.text.length <= 500 && Number.isFinite(item.at) && ['local', 'model'].includes(item.source)).slice(-30);
  if (saved.lastXp && typeof saved.lastXp === 'object') for (const key of ['pet', 'feed', 'play', 'game', 'passive', 'chat']) {
    const at = (saved.lastXp as Record<string, unknown>)[key]; if (typeof at === 'number' && Number.isFinite(at)) state.lastXp[key] = clamp(at, now);
  }
  return state;
}

export function advanceState(state: PetState, now: number, resting = state.sleeping): PetState {
  const ms = Math.max(0, Math.min(now - state.updatedAt, 60_000));
  if (state.paused) return { ...state, updatedAt: now };
  const elapsed = ms / HOUR;
  let next: PetState = {
    ...state, fullness: clamp(state.fullness - elapsed * (resting ? 2 : 7)),
    energy: clamp(state.energy + elapsed * (resting ? 36 : -6)),
    joy: clamp(state.joy - elapsed * (resting ? 1 : 5)), totalActiveMs: state.totalActiveMs + ms,
    updatedAt: now, reaction: state.reaction && state.reaction.until > now ? state.reaction : null,
  };
  if (!resting && Math.floor(next.totalActiveMs / 900_000) > Math.floor(state.totalActiveMs / 900_000)) next = awardXp(next, 'passive', 3, now, 800_000);
  return next;
}

export function say(state: PetState, kind: ReactionKind, text: string, now = Date.now(), options: { duration?: number; wish?: Need; source?: 'local' | 'model'; remember?: boolean } = {}): PetState {
  const clean = text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, 240);
  if (!clean) return state;
  const source = options.source ?? 'local';
  return {
    ...state, lastSpokeAt: now,
    reaction: { kind, text: clean, until: now + (options.duration ?? Math.max(4500, Math.min(8500, clean.length * 65))), id: Math.max(now, (state.reaction?.id ?? 0) + 1), wish: options.wish, source },
    history: options.remember === false ? state.history : [...state.history, { role: 'pet', text: clean, at: now, source } as Message].slice(-30),
  };
}
export function awardXp(state: PetState, source: string, amount: number, now: number, cooldown = 60_000): PetState {
  if (now - (state.lastXp[source] ?? -Infinity) < cooldown) return state;
  const before = levelInfo(state.xp), next = { ...state, xp: state.xp + amount, lastXp: { ...state.lastXp, [source]: now } };
  const after = levelInfo(next.xp);
  if (after.stage > before.stage) return say(next, 'evolve', after.stage === 1 ? 'Mehr Beine. Mehr Mut. Gleicher Keksbedarf. Ich bin jetzt ein Streuner!' : 'Ich bin jetzt ein Gefährte. Erwachsen genug, um selbst Unfug zu planen.', now, { duration: 8500 });
  if (after.level > before.level) return say(next, 'evolve', `Level ${after.level}! Ich bin gewachsen. Mein Appetit leider auch.`, now);
  return next;
}

const choose = (items: string[], index: number) => items[Math.abs(Math.floor(index)) % items.length];
export function currentNeed(state: PetState): Need {
  if (state.energy < 30) return 'sleep';
  if (state.fullness < 40) return 'food';
  if (state.joy < 45) return 'play';
  return 'company';
}
export function requestWish(state: PetState, now = Date.now()): PetState {
  const need = currentNeed(state);
  const lines: Record<Need, string[]> = {
    food: ['Mein Bauch hat gerade Keks gesagt. Sehr deutlich.', 'Hättest du einen Snack? Ich würde ihn fachgerecht verschwinden lassen.', 'Ich bin nicht hungrig. Ich denke nur sehr laut an Kekse.'],
    play: ['Eine kleine Runde spielen? Meine Füße haben Quatsch vor.', 'Ich habe Energie für exakt einen großartigen Unfug. Du auch?', 'Mein Spieltrieb klopft an. Ich lasse ihn mal rein.'],
    sleep: ['Ich würde gern in meine Hütte. Meine Augen werden schwer.', 'Zeit für meine waagerechte Weiterbildung. Ein Nickerchen?', 'Mein Akku ist ein bisschen krümelig. Ich kuschle mich gleich ein.'],
    company: ['Einmal über den Kopf? Nur für die Frisur natürlich.', 'Ich wollte nur kurz sagen: Ich bin gern hier.', 'Du, ich, ein bisschen Unfug. Klingt nach einem Plan.'],
  };
  return { ...say(state, 'wish', choose(lines[need], now / 1000), now, { wish: need, duration: 8500 }), lastWishAt: now };
}
export function maybeSpeak(state: PetState, now: number): PetState {
  if (state.paused || state.sleeping || state.focused || state.reaction) return state;
  const interval = state.settings.commentInterval * 1000;
  if (now - state.lastSpokeAt < interval || now - state.createdAt < 90_000) return state;
  if (currentNeed(state) !== 'company' && now - state.lastWishAt > interval * 1.5) return requestWish(state, now);
  return say(state, 'autonomy', choose([
    'Diese Kante hier? Erstklassige Aussicht.', 'Ich bewache deinen Desktop. Bisher null Drachen.',
    'Falls jemand fragt: Das war Absicht.', 'Mein Haus. Meine Regeln. Deine Kekse.',
    'Ich habe gerade sehr professionell herumgestanden.', 'Heute sehe ich besonders pixelperfekt aus.',
    'Ich trainiere für die Klecks-Olympiade. Disziplin: gemütlich.', 'Keine Sorge. Ich passe auf deine Fenster auf.',
    'Ich bin klein. Meine Pläne sind es nicht.', 'Ein Cowboyhut macht mich mindestens drei Pixel mutiger.',
  ], now / 1000), now);
}

export function applyCommand(state: PetState, command: PetCommand, now = Date.now()): PetState {
  let next = advanceState(state, now);
  switch (command) {
    case 'pet':
      next = { ...next, joy: clamp(next.joy + 2), affection: clamp(next.affection + .5) };
      if (!state.lastSpokeAt || now - state.lastSpokeAt > 10_000) next = say(next, 'pet', next.sleeping ? 'Mmmh. Fünf Minuten noch.' : choose(['Ja. Genau da.', 'Ich schnurre nur aus Höflichkeit.', 'Okay. Du darfst bleiben.', 'Mein Kopf hat deine Hand vermisst.', 'Mehr davon. Für die Wissenschaft.'], now / 1000), now, { duration: 3000, remember: false });
      return awardXp(next, 'pet', 3, now, 90_000);
    case 'feed':
      next = { ...next, sleeping: false, fullness: clamp(next.fullness + 18), joy: clamp(next.joy + 4), meals: next.meals + 1 };
      next = say(next, 'feed', choose(['Das war der Vorsnack, oder?', 'Krümel für Krümel. Für mich.', 'Akzeptabel. Mehr davon.', 'Fünf Sterne. Einen davon habe ich aufgegessen.', 'Mein Bauch applaudiert leise.', 'Ich kaue nach einem streng geheimen Verfahren.'], state.meals), now);
      return awardXp(next, 'feed', 6, now, 180_000);
    case 'play':
      next = { ...next, sleeping: false, joy: clamp(next.joy + 6), energy: clamp(next.energy - 1) };
      next = say(next, 'play', choose(['Achtung. Klecks im Anflug!', 'Neuer Rekord: sehr niedlich.', 'Das nennt man kontrolliertes Chaos.', 'Ich habe Hummeln in den Pixeln.'], now / 1000), now);
      return awardXp(next, 'play', 3, now, 120_000);
    case 'sleep': return say({ ...next, sleeping: true }, 'sleep', 'Ich geh in meine Hütte. Bitte die Kekse nicht wecken.', now, { duration: 4500 });
    case 'home': return say(next, 'hello', 'Einmal kurz nach dem Rechten kuscheln.', now);
    case 'wake': return say(keepAwake(next, 3_600_000, now), 'wake', choose(['Ich habe nur die Augen geprüft.', 'Bin wach. Bin schön. Bin hungrig.', 'Ich habe von einem sehr großen Keks geträumt.'], now / 1000), now);
    case 'focus': return say({ ...next, focused: !next.focused }, 'focus', !next.focused ? 'Du machst. Ich halte leise Wache.' : 'Feierabend für meine Zurückhaltung.', now);
    case 'pause': return { ...next, paused: true, reaction: null };
    case 'resume': return { ...next, paused: false, updatedAt: now };
    case 'recall': return say({ ...next, paused: false }, 'hello', 'Hier bin ich. Absichtlich.', now);
    case 'explore': return say({ ...next, sleeping: false }, 'play', 'Da oben sieht es nach einem Abenteuer aus.', now);
    case 'trick': return say({ ...next, sleeping: false }, 'play', choose(['Bitte nicht nachmachen. Außer du bist ein Klecks.', 'Meine Würde bleibt kurz hier liegen.', 'Applaus ist in Keksform erlaubt.'], now / 1000), now);
    case 'wish': return requestWish(next, now);
    case 'later': return say({ ...next, lastWishAt: now }, 'hello', 'Alles gut. Ich beschäftige mich klecksständig.', now, { duration: 3500 });
    case 'clear-chat': return { ...next, history: [], reaction: null };
    case 'stay-awake': return say(keepAwake(next, 3_600_000, now), 'hello', 'Nachtschicht mit dir. Ich stelle schon mal die Keksdose bereit.', now);
    case 'open-house': return keepAwake(next, 900_000, now);
    case 'close-house': return next;
  }
}

export function finishGame(state: PetState, score: number, now = Date.now()): PetState {
  let next = { ...advanceState(state, now), sleeping: false, games: state.games + 1, highScore: Math.max(state.highScore, score), joy: clamp(state.joy + 18), energy: clamp(state.energy - 4) };
  next = say(next, 'play', score > state.highScore ? `${score} Kekspunkte! Neuer Rekord. Ich bin offiziell beeindruckend.` : `${score} Kekspunkte! Sehr ordentlich. Ich nehme die essbaren.`, now);
  return awardXp(next, 'game', Math.min(24, 8 + Math.floor(score / 4)), now, 25_000);
}
export function localReply(state: PetState, input: string, now = Date.now()): PetState {
  const text = input.trim().slice(0, 400);
  let next = { ...state, history: [...state.history, { role: 'you', text, at: now, source: 'local' } as Message].slice(-30) };
  let answer = 'Ich habe dich gehört. Für längere Plaudereien kannst du meinen lokalen KI-Kopf einschalten.';
  if (/hallo|hey|hi\b|guten/i.test(text)) answer = 'Na du. Schön, dass du bei mir reinschaust.';
  else if (/wie geht|was möcht|was willst|brauch/i.test(text)) return requestWish(next, now);
  else if (/lieb|süß|niedlich|gut gemacht/i.test(text)) answer = 'Danke. Ich werde jetzt ganz diskret drei Pixel röter.';
  else if (/schlaf|müde|nacht/i.test(text)) return applyCommand(next, 'sleep', now);
  else if (/keks|essen|snack|hunger/i.test(text)) answer = 'Du hast mein Lieblingswort gesagt. Den Keks nehme ich gern über den Snack-Knopf.';
  else if (/arbeit|lern|ruhe|konzentrier/i.test(text)) answer = 'Verstanden. Ich kann leise Gesellschaft. Wirklich.';
  else if (/hut|cowboy/i.test(text)) answer = 'Howdy. Der Wilde Westen beginnt direkt hinter deinem Browser.';
  return awardXp(say(next, 'chat', answer, now), 'chat', 2, now, 180_000);
}
export function stateLabel(state: PetState): string {
  if (state.paused) return 'Kleine Auszeit';
  if (state.sleeping) return 'Auf dem Weg ins Traumland';
  if (state.focused) return 'Hält leise Wache';
  if (state.fullness < 25) return 'Denkt an Snacks';
  if (state.energy < 25) return 'Ziemlich verschlafen';
  if (state.joy < 25) return 'Hat Lust auf Gesellschaft';
  return 'Bereit für Unfug';
}
