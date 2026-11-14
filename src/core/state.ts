import { restoreWeather, coarse } from './weather.ts';
import type { Message, Need, PetCommand, PetState, ReactionKind, Settings } from '../shared/types.ts';
import { defaultHouse, sanitizeHouse, roomPoint, ROOM_WIDTH } from './house.ts';
import { emptyMemory, restoreMemory, memoryAliases } from './memory.ts';
import { keepAwake } from './clock.ts';
import { affect, advanceSocial, emptySocial, moodOf, MOOD_NAMES } from './emotions.ts';
import { advanceRabbit, careForRabbit, createRabbit } from './rabbit.ts';
import { cleanSpeech } from './speech.ts';
import { createLife, restoreLife } from './life.ts';
import { restoreProps } from './playground.ts';
import { restoreOfflineRest } from './rest.ts';

const HOUR = 3_600_000;
const clamp = (value: number, max = 100, min = 0) => Math.min(max, Math.max(min, value));
export const DEFAULT_SETTINGS: Settings = {
  palette: 'biscuit', hat: 'leaf', size: 1, houseColor: 'terracotta', housePosition: .78, houseSize: 1, houseStyle: 'cottage',
  talkativeness: 'normal', roam: true, windows: true, insideApps:true, showEdges: false,
  dockSetupDismissed: false,
  aiEnabled: false, screenEnabled: false, allowedApps: [], screenMode: 'desktop', excludedApps: [], outfit: 'none', sounds: false, soundVolume: .25, musicDance:false,
  memoryEnabled: true, aiAgency: true, visionInterval: 25, commentInterval: 90, visionQuality: 'fast',
  dayNight: true, sleepTime: 23 * 60, wakeTime: 7 * 60,
  physicalHumor:true,stories:true,humorStyle:'dry',houseTier:-1,weatherEnabled:false,weatherPlace:'',weatherLatitude:0,weatherLongitude:0,weatherSource:'city',houseMusic:false,
};
export const STAGES = [
  { name: 'Knirps', at: 1, description: 'Klein, neugierig und voller ziemlich großer Ideen.' },
  { name: 'Streuner', at: 5, description: 'Längere Beine. Größere Pläne. Gleicher Appetit.' },
  { name: 'Gefährte', at: 12, description: 'Ein ziemlich erwachsener Klecks. Meistens.' },
  { name: 'Abenteurer', at: 18, description: 'Ein wilder Schopf und große Entdeckerlust.' },
  { name: 'Entdecker', at: 24, description: 'Neue Lauscher für die Geschichten deines Alltags.' },
  { name: 'Hüter', at: 32, description: 'Ein sanfter Beschützer mit kleinen Geweihspitzen.' },
] as const;
export function levelInfo(xp: number) {
  let level = 1, start = 0, next = 45;
  while (xp >= next && level < 80) { start = next; level++; next += 35 + level * 10; }
  const stage = STAGES.reduce((at,item,index) => level >= item.at ? index : at,0);
  return { level, stage, name: STAGES[stage].name, start, next, progress: clamp((xp - start) / (next - start) * 100) };
}
export function petScale(state: PetState): number {
  const level = levelInfo(state.xp).level;
  return Math.round((2.5 + Math.min(level - 1, 55) * .04 + levelInfo(state.xp).stage * .05) * state.settings.size * 4) / 4;
}
export function createState(now = Date.now()): PetState {
  return {
    version: 4, fullness: 78, energy: 85, joy: 72, affection: 0, meals: 0, games: 0,
    highScore: 0, xp: 0, totalActiveMs: 0, sleeping: false, focused: false, paused: false,
    createdAt: now, updatedAt: now, lastSpokeAt: 0, lastWishAt: 0, lastXp: {},
    settings: { ...DEFAULT_SETTINGS, allowedApps: [], excludedApps: [] }, history: [], reaction: null,
    social: emptySocial(), rabbit: createRabbit(), messes: [], jumpHighScore: 0, flightHighScore:0,weather:null,
    memory: emptyMemory(), house: defaultHouse(), room: { inside: false, x: ROOM_WIDTH/2, action: 'wander' },
    life:createLife(),playground:[],
    clock: { awakeUntil: 0, nightSleeping: false, lastGreetingAt: 0 },
    rest: { kind: null, since: 0 },
  };
}

export function sanitizeSettings(value: unknown, base: Settings = DEFAULT_SETTINGS): Settings {
  const next = { ...base, memoryEnabled:true, allowedApps: [...base.allowedApps], excludedApps: [...base.excludedApps] };
  if (!value || typeof value !== 'object') return next;
  const data = value as Record<string, unknown>;
  const enums = {
    palette: ['biscuit', 'mint', 'peach', 'lavender', 'midnight'],
    hat: ['leaf', 'cowboy', 'beanie', 'crown', 'none', 'wizard', 'beret', 'headphones', 'flower', 'cap', 'frog','detective'], outfit: ['none', 'scarf', 'overalls', 'raincoat', 'pajamas', 'cape', 'sweater'], screenMode: ['desktop', 'selected'], houseColor: ['terracotta', 'sage', 'blue'],
    talkativeness: ['quiet', 'normal', 'chatty', 'custom'],
    houseStyle: ['cottage', 'forest', 'stone'], visionQuality: ['fast', 'balanced', 'detailed'],
    humorStyle:['dry','gentle','absurd'],
  };
  for (const [key, values] of Object.entries(enums)) if (typeof data[key] === 'string' && values.includes(data[key] as string)) Object.assign(next, { [key]: data[key] });
  for (const key of ['roam', 'windows','insideApps', 'showEdges', 'dockSetupDismissed', 'aiEnabled', 'screenEnabled', 'aiAgency', 'dayNight', 'sounds'] as const) if (typeof data[key] === 'boolean') next[key] = data[key];
  if (typeof data.soundVolume === 'number' && Number.isFinite(data.soundVolume)) next.soundVolume = clamp(data.soundVolume, 1);
  for(const key of ['physicalHumor','stories','musicDance']as const)if(typeof data[key]==='boolean')next[key]=data[key];
  if (typeof data.size === 'number' && Number.isFinite(data.size)) next.size = clamp(data.size, 1.3, .75);
  if (typeof data.housePosition === 'number' && Number.isFinite(data.housePosition)) next.housePosition = clamp(data.housePosition, .94, .06);
  for (const [key, min, max] of [['houseSize', .65, 1.5], ['visionInterval', 8, 120], ['commentInterval', 15, 900], ['sleepTime', 0, 1439], ['wakeTime', 0, 1439]] as const) {
    if (typeof data[key] === 'number' && Number.isFinite(data[key])) next[key] = key === 'houseSize' ? clamp(data[key] as number, max, min) : Math.round(clamp(data[key] as number, max, min));
  }
  if (Array.isArray(data.allowedApps)) next.allowedApps = [...new Set(data.allowedApps.filter((item): item is string => typeof item === 'string' && /^[\w.-]{2,160}$/.test(item)))].slice(0, 30);
  if (Array.isArray(data.excludedApps)) next.excludedApps = [...new Set(data.excludedApps.filter((item): item is string => typeof item === 'string' && /^[\w.-]{2,160}$/.test(item)))].slice(0, 100);
  if(typeof data.houseTier==='number'&&Number.isFinite(data.houseTier))next.houseTier=Math.max(-1,Math.min(5,Math.round(data.houseTier)));
  for(const key of ['weatherEnabled','houseMusic'] as const)if(typeof data[key]==='boolean')next[key]=data[key];
  if(typeof data.weatherPlace==='string')next.weatherPlace=data.weatherPlace.replace(/[<>\n\r]/g,'').slice(0,100);
  if(data.weatherSource==='city'||data.weatherSource==='location')next.weatherSource=data.weatherSource;
  for(const [key,limit]of [['weatherLatitude',90],['weatherLongitude',180]]as const)if(typeof data[key]==='number'&&Number.isFinite(data[key]))next[key]=coarse(Math.max(-limit,Math.min(limit,data[key])));
  // Old saves are supported, but observation has one policy: desktop plus exceptions.
  next.screenMode = 'desktop'; next.allowedApps = [];
  if (!next.aiEnabled) next.screenEnabled = false;
  return next;
}

/** v1 saves migrate automatically. Absence never creates care debt. */
export function restoreState(value: unknown, now = Date.now()): PetState {
  const state = createState(now);
  if (!value || typeof value !== 'object') return state;
  const saved = value as Record<string, unknown>;
  if (![1, 2, 3, 4].includes(Number(saved.version))) return state;
  for (const key of ['fullness', 'energy', 'joy', 'affection'] as const) if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) state[key] = clamp(saved[key]);
  for (const key of ['meals', 'games', 'highScore', 'jumpHighScore', 'flightHighScore', 'xp', 'totalActiveMs'] as const) if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) state[key] = Math.floor(clamp(saved[key], 1e10));
  for (const key of ['sleeping', 'focused'] as const) if (typeof saved[key] === 'boolean') state[key] = saved[key];
  for (const key of ['createdAt', 'lastSpokeAt', 'lastWishAt'] as const) if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) state[key] = clamp(saved[key], now);
  state.settings = sanitizeSettings(saved.settings);
  if (saved.settings && typeof saved.settings === 'object' && !('commentInterval' in saved.settings)) {
    state.settings.commentInterval = state.settings.talkativeness === 'quiet' ? 900 : state.settings.talkativeness === 'chatty' ? 30 : 90;
  }
  state.weather=restoreWeather(saved.weather,now);
  state.house = sanitizeHouse(saved.house); state.memory = restoreMemory(saved.memory, now);
  state.life=restoreLife(saved.life,now);const aliases=memoryAliases(saved.memory,state.memory);state.life.album=state.life.album.map(a=>a.memoryId&&aliases.has(a.memoryId)?{...a,memoryId:aliases.get(a.memoryId)}:a);state.playground=restoreProps(saved.playground);
  if (saved.social && typeof saved.social === 'object') {
    const social = saved.social as Record<string, unknown>;
    for (const key of ['unpettedMs', 'annoyance', 'comfort', 'lastTeasedAt', 'lastMischiefAt', 'teaseStreak'] as const) if (typeof social[key] === 'number' && Number.isFinite(social[key])) state.social[key] = clamp(social[key] as number, key === 'annoyance' || key === 'comfort' ? 100 : key === 'unpettedMs' ? 86_400_000 : key === 'teaseStreak' ? 20 : now);
  }
  if (saved.rabbit && typeof saved.rabbit === 'object') {
    const rabbit = saved.rabbit as Record<string, unknown>;
    for (const key of ['hunger', 'joy', 'bond', 'fed', 'played', 'lastCareAt'] as const) if (typeof rabbit[key] === 'number' && Number.isFinite(rabbit[key])) state.rabbit[key] = clamp(rabbit[key] as number, key === 'lastCareAt' ? now : key === 'fed' || key === 'played' ? 100000 : 100);
    for (const key of ['lastFedAt','lastPlayedAt'] as const) if (typeof rabbit[key] === 'number' && Number.isFinite(rabbit[key])) state.rabbit[key] = clamp(rabbit[key] as number,now);
  }
  if (Array.isArray(saved.messes)) state.messes = saved.messes.filter(m => m && typeof m.id === 'string' && /^[\w-]{1,64}$/.test(m.id) && typeof m.surfaceId === 'string' && [m.x, m.y, m.at].every(Number.isFinite)).slice(0, 1).map(m => ({ id: m.id, x: clamp(m.x, 100000), y: clamp(m.y, 100000), at: Math.min(now, m.at), surfaceId: m.surfaceId.slice(0, 80), ...(Number.isSafeInteger(m.windowId) ? { windowId: m.windowId } : {}) }));
  if (saved.room && typeof saved.room === 'object') {
    const room = saved.room as Record<string, unknown>;
    const layout=(saved.house as {layoutVersion?:number}|undefined)?.layoutVersion??1;
    state.room = { inside: room.inside === true, x: typeof room.x === 'number' && Number.isFinite(room.x) ? Math.max(15, Math.min(ROOM_WIDTH-15, roomPoint(room.x,0,layout).x)) : ROOM_WIDTH/2,
      action: ['wander', 'bed', 'read', 'admire', 'water', 'sit', 'drink', 'feed-fish', 'type', 'watch-tv', 'listen', 'warm', 'guitar', 'rabbit-feed', 'rabbit-play', 'paint', 'play-toy', 'stretch', 'fetch-food','cook','eat-meal','eat-snack','wash','toilet','bathe','mirror','switch','flush'].includes(String(room.action)) ? room.action as PetState['room']['action'] : 'wander' };
  }
  if(saved.room&&typeof saved.room==='object'){const r=saved.room as Record<string,unknown>;if(['home','attic','garden','kitchen','bathroom'].includes(String(r.zone)))state.room.zone=r.zone as PetState['room']['zone'];}
  if (saved.clock && typeof saved.clock === 'object') {
    const clock = saved.clock as Record<string, unknown>;
    state.clock = { awakeUntil: typeof clock.awakeUntil === 'number' && Number.isFinite(clock.awakeUntil) ? Math.min(now + 3_600_000, clock.awakeUntil) : 0,
      nightSleeping: clock.nightSleeping === true, lastGreetingAt: typeof clock.lastGreetingAt === 'number' && Number.isFinite(clock.lastGreetingAt) ? Math.max(0, Math.min(now, clock.lastGreetingAt)) : 0 };
  }
  if (Array.isArray(saved.history)) state.history = saved.history.filter((item): item is Message => !!item && typeof item === 'object' && ['pet', 'you'].includes(item.role) && typeof item.text === 'string' && item.text.length <= 500 && Number.isFinite(item.at) && ['local', 'model'].includes(item.source)).slice(-30);
  state.history=state.history.map(m=>m.role==='pet'?{...m,text:cleanSpeech(m.text)}:m).filter(m=>m.text);
  if (saved.lastXp && typeof saved.lastXp === 'object') for (const key of ['pet', 'feed', 'play', 'game', 'passive', 'chat']) {
    const at = (saved.lastXp as Record<string, unknown>)[key]; if (typeof at === 'number' && Number.isFinite(at)) state.lastXp[key] = clamp(at, now);
  }
  return restoreOfflineRest(state,saved,now);
}

export function advanceState(state: PetState, now: number, resting = state.sleeping): PetState {
  const ms = Math.max(0, Math.min(now - state.updatedAt, 60_000));
  if (state.paused) return { ...state, updatedAt: now };
  const elapsed = ms / HOUR;
  let next: PetState = {
    ...state, fullness: clamp(state.fullness - elapsed * (resting ? 2 : 7)),
    energy: clamp(state.energy + elapsed * (resting ? 36 : -6)),
    joy: clamp(state.joy - elapsed * (resting ? 1 : 5)), totalActiveMs: state.totalActiveMs + ms,
    social: advanceSocial(state.social, ms, !state.sleeping), rabbit: advanceRabbit(state.rabbit, ms * (resting ? .3 : 1)),
    updatedAt: now, reaction: state.reaction && state.reaction.until > now ? state.reaction : null,
  };
  if (!resting && Math.floor(next.totalActiveMs / 900_000) > Math.floor(state.totalActiveMs / 900_000)) next = awardXp(next, 'passive', 3, now, 800_000);
  return next;
}

export function say(state: PetState, kind: ReactionKind, text: string, now = Date.now(), options: { duration?: number; wish?: Need; source?: 'local' | 'model'; remember?: boolean; event?:string; detail?:string } = {}): PetState {
  const clean = cleanSpeech(text);
  if (!clean) return state;
  const source = options.source ?? 'local';
  return {
    ...state, lastSpokeAt: now,
    reaction: { kind, text: clean, until: now + (options.duration ?? Math.max(4500, Math.min(8500, clean.length * 65))), id: Math.max(now, (state.reaction?.id ?? 0) + 1), wish: options.wish, source, event:options.event, detail:options.detail },
    history: options.remember === false ? state.history : [...state.history, { role: 'pet', text: clean, at: now, source } as Message].slice(-30),
  };
}
export function awardXp(state: PetState, source: string, amount: number, now: number, cooldown = 60_000): PetState {
  if (now - (state.lastXp[source] ?? -Infinity) < cooldown) return state;
  const before = levelInfo(state.xp), next = { ...state, xp: state.xp + amount, lastXp: { ...state.lastXp, [source]: now } };
  const after = levelInfo(next.xp);
  if (after.stage > before.stage) return say(next, 'evolve', `Ich bin jetzt ${after.name}. Größer, flauschiger und bereit für neue Abenteuer!`, now, { duration: 8500,event:'evolve' });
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
    sleep: ['Ich würde gern in meine Hütte. Meine Augen werden schwer.', 'Zeit für meine waagerechte Weiterbildung. Ein Nickerchen?', 'Meine Energie trägt schon Schlafanzug. Ich kuschle mich gleich ein.'],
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

export function applyCommand(state:PetState,command:PetCommand,now=Date.now()):PetState{
  const next=performCommand(state,command,now);
  return next.reaction&&next.reaction.id!==state.reaction?.id&&next.reaction.source==='local'?{...next,reaction:{...next.reaction,event:next.reaction.kind==='evolve'?'evolve':command}}:next;
}
function performCommand(state: PetState, command: PetCommand, now = Date.now()): PetState {
  let next = advanceState(state, now);
  switch (command) {
    case 'pet':
      next = affect(next, 'pet', now);
      next = { ...next, joy: clamp(next.joy + 2), affection: clamp(next.affection + .5) };
      if (!state.lastSpokeAt || now - state.lastSpokeAt > 10_000) next = say(next, 'pet', next.sleeping ? 'Mmmh. Fünf Minuten noch.' : choose(['Ja. Genau da.', 'Ich schnurre nur aus Höflichkeit.', 'Okay. Du darfst bleiben.', 'Mein Kopf hat deine Hand vermisst.', 'Mehr davon. Für die Wissenschaft.'], now / 1000), now, { duration: 3000, remember: false });
      return awardXp(next, 'pet', 3, now, 90_000);
    case 'feed':
      next = affect(next, 'feed', now);
      next = { ...next, sleeping: false, fullness: clamp(next.fullness + 18), joy: clamp(next.joy + 4), meals: next.meals + 1 };
      next = say(next, 'feed', choose(['Das war der Vorsnack, oder?', 'Krümel für Krümel. Für mich.', 'Akzeptabel. Mehr davon.', 'Fünf Sterne. Einen davon habe ich aufgegessen.', 'Mein Bauch applaudiert leise.', 'Ich kaue nach einem streng geheimen Verfahren.'], state.meals), now);
      return awardXp(next, 'feed', 6, now, 180_000);
    case 'play':
      next = affect(next, 'play', now);
      next = { ...next, sleeping: false, joy: clamp(next.joy + 6), energy: clamp(next.energy - 1) };
      next = say(next, 'play', choose(['Achtung. Klecks im Anflug!', 'Neuer Rekord: sehr niedlich.', 'Das nennt man kontrolliertes Chaos.', 'Ich habe Hummeln in den Pixeln.'], now / 1000), now);
      return awardXp(next, 'play', 3, now, 120_000);
    case 'sleep': return say({ ...next, sleeping: true,rest:{kind:null,since:0} }, 'sleep', 'Ich geh in meine Hütte. Bitte meine Träume nicht wecken.', now, { duration: 4500 });
    case 'home': return say(next, 'hello', 'Einmal kurz nach dem Rechten kuscheln.', now);
    case 'wake': return say({...keepAwake(next, 3_600_000, now),rest:{kind:null,since:0}}, 'wake', choose(['Ich habe nur die Augen geprüft.', 'Bin wach. Bin schön. Habe Pläne.', 'Ich habe im Traum ein Fenster erobert.'], now / 1000), now);
    case 'focus': return say({ ...next, focused: !next.focused }, 'focus', !next.focused ? 'Du machst. Ich halte leise Wache.' : 'Feierabend für meine Zurückhaltung.', now);
    case 'pause': return { ...next, paused: true, reaction: null };
    case 'resume': return { ...next, paused: false, updatedAt: now };
    case 'recall': return say({ ...next, paused: false }, 'hello', 'Hier bin ich. Absichtlich.', now);
    case 'explore': return say({ ...next, sleeping: false }, 'play', 'Da oben sieht es nach einem Abenteuer aus.', now);
    case 'trick': return say({ ...next, sleeping: false }, 'play', choose(['Bitte nicht nachmachen. Außer du bist ein Klecks.', 'Meine Würde bleibt kurz hier liegen.', 'Applaus ist in Keksform erlaubt.'], now / 1000), now);
    case 'wish': return requestWish(next, now);
    case 'later': return say({ ...next, lastWishAt: now }, 'hello', 'Alles gut. Ich beschäftige mich klecksständig.', now, { duration: 3500 });
    case 'clear-chat': return { ...next, history: [], reaction: null };
    case 'stay-awake': return say(keepAwake(next, 3_600_000, now), 'hello', 'Nachtschicht mit dir. Ich übernehme die wichtige Gesellschaft.', now);
    case 'tease': case 'tickle':
      next = affect(next, command, now);
      return say(next, 'tease', next.social.annoyance >= 70 ? 'So. Meine Würde und ich ziehen uns kurz zurück.' : next.social.annoyance >= 40 ? choose(['Du sammelst gerade Minuspunkte, du Frechdachs.', 'Noch einmal und ich werde sehr demonstrativ winzig.', 'Meine Geduld hat übrigens keine unendlichen Pixel.'], next.social.teaseStreak) : command === 'tickle' ? 'Hihi! Meine Pixel sind kitzelig!' : 'He! Den Pieks habe ich aufgeschrieben.', now, { duration: 4000 });
    case 'comfort': case 'apologize':
      return say(affect(next, command, now), 'comfort', command === 'apologize' ? 'Na gut. Frieden. Aber mit feierlichem Kopftätscheln.' : 'Okay. Hier ist es doch ziemlich schön bei dir.', now);
    case 'hang': return say(next, 'play', 'Armtraining. Sehr wichtig für einen Klecks.', now);
    case 'rabbit-feed': case 'rabbit-play': {
      const rabbit = careForRabbit(next.rabbit, command === 'rabbit-feed' ? 'feed' : 'play', now);
      return say({ ...affect(next, 'play', now), rabbit }, 'rabbit', command === 'rabbit-feed' ? 'Möhrchen, dein Salatmenü wartet!' : 'Möhrchen und ich sind ein ausgesprochen flauschiges Team.', now);
    }
    case 'open-house': return keepAwake(next, 900_000, now);
    case 'close-house': return next;
  }
}

export function finishGame(state: PetState, score: number, now = Date.now(), kind: import('../shared/types.ts').GameKind = 'catch'): PetState {
  const record = kind === 'flight' ? state.flightHighScore : kind === 'jump' ? state.jumpHighScore : state.highScore;
  let next = { ...affect(advanceState(state, now), 'play', now), sleeping: false, games: state.games + 1, highScore: kind === 'catch' ? Math.max(state.highScore, score) : state.highScore, jumpHighScore: kind === 'jump' ? Math.max(state.jumpHighScore, score) : state.jumpHighScore, flightHighScore:kind==='flight'?Math.max(state.flightHighScore,score):state.flightHighScore, joy: clamp(state.joy + 18), energy: clamp(state.energy - 4) };
  next = say(next, 'play', score > record ? `${score} Punkte! Neuer Rekord. Ich bin offiziell beeindruckend.` : `${score} Punkte! Unsere Teamarbeit kann sich sehen lassen.`, now,{event:kind==='flight'?'game-flight':kind==='jump'?'game-jump':'game-catch',detail:String(score)});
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
  if (['sad', 'annoyed', 'withdrawn', 'loving'].includes(moodOf(state))) return MOOD_NAMES[moodOf(state)];
  if (state.fullness < 25) return 'Denkt an Snacks';
  if (state.energy < 25) return 'Ziemlich verschlafen';
  if (state.joy < 25) return 'Hat Lust auf Gesellschaft';
  return 'Bereit für Unfug';
}
