import type { PetCommand, PetState, ReactionKind } from '../shared/types.ts';

const HOUR = 3_600_000;
const clamp = (value: number) => Math.min(100, Math.max(0, value));

export function createState(now = Date.now()): PetState {
  return {
    version: 1, fullness: 78, energy: 85, joy: 72, affection: 0,
    meals: 0, games: 0, sleeping: false, focused: false, paused: false,
    createdAt: now, updatedAt: now, reaction: null,
  };
}

/** Restore only known values. Closed-app time never creates care debt. */
export function restoreState(value: unknown, now = Date.now()): PetState {
  const state = createState(now);
  if (!value || typeof value !== 'object' || (value as Record<string, unknown>).version !== 1) return state;
  const saved = value as Record<string, unknown>;
  for (const key of ['fullness', 'energy', 'joy', 'affection'] as const) {
    if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) state[key] = clamp(saved[key]);
  }
  for (const key of ['meals', 'games'] as const) {
    if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) state[key] = Math.max(0, Math.floor(saved[key]));
  }
  for (const key of ['sleeping', 'focused'] as const) {
    if (typeof saved[key] === 'boolean') state[key] = saved[key];
  }
  if (typeof saved.createdAt === 'number' && Number.isFinite(saved.createdAt)) state.createdAt = Math.min(now, Math.max(0, saved.createdAt));
  return state;
}

export function advanceState(state: PetState, now: number): PetState {
  // A suspend/resume or clock change must never drain hours of needs in one tick.
  const elapsed = Math.max(0, Math.min(now - state.updatedAt, 60_000)) / HOUR;
  if (state.paused) return { ...state, updatedAt: now };
  return {
    ...state,
    fullness: clamp(state.fullness - elapsed * (state.sleeping ? 2 : 7)),
    energy: clamp(state.energy + elapsed * (state.sleeping ? 36 : -6)),
    joy: clamp(state.joy - elapsed * (state.sleeping ? 1 : 5)),
    updatedAt: now,
    reaction: state.reaction && state.reaction.until > now ? state.reaction : null,
  };
}

function react(state: PetState, kind: ReactionKind, text: string, now: number, duration = 4500): PetState {
  return { ...state, reaction: { kind, text, until: now + duration, id: now } };
}

export function applyCommand(state: PetState, command: PetCommand, now = Date.now()): PetState {
  let next = advanceState(state, now);
  switch (command) {
    case 'pet':
      next = { ...next, joy: clamp(next.joy + 2), affection: clamp(next.affection + 0.5) };
      return react(next, 'pet', next.sleeping ? 'Mmmh. Fünf Minuten noch.' : ['Okay. Du darfst bleiben.', 'Ja. Genau da.', 'Ich schnurre nur aus Höflichkeit.'][Math.floor(now / 1000) % 3], now, 2800);
    case 'feed':
      next = { ...next, sleeping: false, fullness: clamp(next.fullness + 18), joy: clamp(next.joy + 4), meals: next.meals + 1 };
      return react(next, 'feed', ['Krümel für Krümel. Für mich.', 'Akzeptabel. Mehr davon.', 'Das war der Vorsnack, oder?'][state.meals % 3], now);
    case 'play':
      next = { ...next, sleeping: false, joy: clamp(next.joy + 14), energy: clamp(next.energy - 3), games: next.games + 1 };
      return react(next, 'play', ['Ich war schneller. Zählt trotzdem.', 'Achtung. Klecks im Anflug!', 'Neuer Rekord: sehr niedlich.'][state.games % 3], now);
    case 'sleep': return react({ ...next, sleeping: true }, 'sleep', 'Ich bin dann mal Deko.', now, 3000);
    case 'wake': return react({ ...next, sleeping: false }, 'wake', 'Ich habe nur die Augen geprüft.', now);
    case 'focus':
      next = { ...next, focused: !next.focused };
      return react(next, 'focus', next.focused ? 'Du machst. Ich halte Wache.' : 'Feierabend für meine Zurückhaltung.', now);
    case 'pause': return { ...next, paused: true, reaction: null };
    case 'resume': return { ...next, paused: false, updatedAt: now };
    case 'recall': return react(next, 'hello', 'Hier bin ich. Absichtlich.', now);
  }
}

export function stateLabel(state: PetState): string {
  if (state.paused) return 'Kleine Auszeit';
  if (state.sleeping) return 'Im Traumland';
  if (state.focused) return 'Hält leise Wache';
  if (state.fullness < 25) return 'Denkt an Snacks';
  if (state.energy < 25) return 'Ziemlich verschlafen';
  if (state.joy < 25) return 'Könnte Gesellschaft brauchen';
  return 'Bereit für Unfug';
}
