import type { ClockStatus, PetState, Settings } from '../shared/types.ts';

/** Calendar hours deliberately use the computer's local clock, including DST. */
export function clockStatus(settings: Settings, awakeUntil = 0, now = Date.now(), systemDark = false): ClockStatus {
  const date = new Date(now), minute = date.getHours() * 60 + date.getMinutes();
  const start = settings.sleepTime, end = settings.wakeTime;
  const night = start !== end && (start > end ? minute >= start || minute < end : minute >= start && minute < end);
  const hour = date.getHours();
  return { time: `${String(hour).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
    phase: night ? 'night' : hour < 11 ? 'morning' : hour < 18 ? 'day' : 'evening', night, dark: night || systemDark,
    sleeping: settings.dayNight && night && awakeUntil <= now, awakeUntil,
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone };
}
export function reconcileClock(state: PetState, now = Date.now()): { state: PetState; event: 'sleep' | 'wake' | null } {
  if (state.paused) return { state, event: null };
  const status = clockStatus(state.settings, state.clock.awakeUntil, now);
  if (status.sleeping && state.sleeping && !state.clock.nightSleeping) return { state: { ...state, clock: { ...state.clock, nightSleeping: true } }, event: null };
  if (status.sleeping && !state.sleeping) return { state: { ...state, sleeping: true, clock: { ...state.clock, nightSleeping: true } }, event: 'sleep' };
  if ((!state.settings.dayNight || !status.night || state.clock.awakeUntil > now) && state.clock.nightSleeping) {
    return { state: { ...state, sleeping: false, clock: { ...state.clock, nightSleeping: false } }, event: 'wake' };
  }
  return { state, event: null };
}
export function keepAwake(state: PetState, duration = 3_600_000, now = Date.now()): PetState {
  return { ...state, sleeping: false, rest:{kind:null,since:0}, clock: { ...state.clock, nightSleeping: false, awakeUntil: Math.max(state.clock.awakeUntil, now + duration) } };
}
export function greetAfterWake(state: PetState, now = Date.now()): { state: PetState; greet: boolean } {
  if (state.paused) return { state, greet: false };
  const next = keepAwake(state, 90_000, now);
  if(now-state.clock.lastGreetingAt<30_000)return{state:{...next,updatedAt:now},greet:false};
  return { state: { ...next, updatedAt: now, clock: { ...next.clock, lastGreetingAt: now } }, greet: true };
}
export const clockPrompt = (state: PetState, now = Date.now()) => {
  const clock = clockStatus(state.settings, state.clock.awakeUntil, now);
  return `Rechnerzeit ${clock.time}, ${clock.phase === 'night' ? 'Nacht' : clock.phase === 'morning' ? 'Morgen' : clock.phase === 'evening' ? 'Abend' : 'Tag'}. ${clock.sleeping ? 'Deine Schlafenszeit.' : 'Dein Mensch ist gerade da.'}`;
};
