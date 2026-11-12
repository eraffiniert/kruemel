import type { MoodName, PetState, SocialState } from '../shared/types.ts';
const bound = (v: number) => Math.max(0, Math.min(100, v));
export const emptySocial = (): SocialState => ({ unpettedMs: 0, annoyance: 0, comfort: 0, lastTeasedAt: 0, lastMischiefAt: 0, teaseStreak: 0 });
export function moodOf(state: PetState): MoodName {
  if (state.sleeping || state.energy < 20) return 'tired';
  if (state.social.annoyance >= 75) return 'withdrawn';
  if (state.social.annoyance >= 40) return 'annoyed';
  if (state.social.unpettedMs >= 3_600_000) return 'sad';
  if (state.social.comfort > 65) return 'loving';
  if (state.joy > 86) return 'playful';
  if (state.joy > 65 && state.affection > 10) return 'happy';
  return 'curious';
}
export const MOOD_NAMES: Record<MoodName, string> = { curious: 'Neugierig', happy: 'Zufrieden', playful: 'Zum Quatsch aufgelegt', loving: 'Ganz verschmust', sad: 'Vermisst deine Hand', annoyed: 'Ein bisschen grantig', withdrawn: 'Braucht kurz seine Ruhe', tired: 'Schläfrig' };
export function advanceSocial(social: SocialState, ms: number, awake: boolean): SocialState {
  const minutes = ms / 60_000;
  return { ...social, unpettedMs: social.unpettedMs + (awake ? ms : 0), annoyance: bound(social.annoyance - minutes * 1.2), comfort: bound(social.comfort - minutes * 1.8), teaseStreak: minutes > 1 ? 0 : social.teaseStreak };
}
export function affect(state: PetState, action: 'pet' | 'play' | 'tease' | 'tickle' | 'comfort' | 'apologize' | 'feed', now = Date.now()): PetState {
  let s = { ...state.social }, joy = state.joy, affection = state.affection;
  if (action === 'pet') { s.unpettedMs = 0; s.annoyance = bound(s.annoyance - 9); s.comfort = bound(s.comfort + 15); }
  if (action === 'comfort' || action === 'apologize') { s.unpettedMs = 0; s.annoyance = bound(s.annoyance - (action === 'apologize' ? 28 : 17)); s.comfort = bound(s.comfort + 30); joy = bound(joy + 5); affection = bound(affection + .5); }
  if (action === 'play') { s.unpettedMs = Math.max(0, s.unpettedMs - 1_200_000); s.annoyance = bound(s.annoyance - 12); s.comfort = bound(s.comfort + 8); joy = bound(joy + 3); }
  if (action === 'feed') { s.annoyance = bound(s.annoyance - 5); }
  if (action === 'tease' || action === 'tickle') {
    s.teaseStreak = now - s.lastTeasedAt < 30_000 ? s.teaseStreak + 1 : 1; s.lastTeasedAt = now;
    const increase = action === 'tease' ? 24 : s.teaseStreak > 2 ? 20 : 4;
    s.annoyance = bound(s.annoyance + increase); s.comfort = bound(s.comfort - increase); joy = bound(joy + (action === 'tickle' && s.teaseStreak < 3 ? 5 : -4));
  }
  return { ...state, social: s, joy, affection };
}
/** A rare response to repeated deliberate teasing, never loneliness or hunger. */
export function canMakeMischief(state: PetState, now = Date.now(), random = Math.random): boolean {
  return !state.sleeping && !state.paused && !state.focused && state.social.annoyance >= 70 && state.social.teaseStreak >= 3 && now - state.social.lastTeasedAt < 60_000
    && (!state.social.lastMischiefAt || now - state.social.lastMischiefAt >= 1_800_000) && state.messes.length === 0 && random() < .22;
}
