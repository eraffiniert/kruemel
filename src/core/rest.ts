import type { PetState } from '../shared/types.ts';
import { clockStatus } from './clock.ts';

export const IDLE_SLEEP_SECONDS = 10 * 60;
export const OFFLINE_SETTLE_MS = 5 * 60_000;
export const REST_PER_HOUR = 36;
const duration = (from:number,now:number) => Number.isFinite(from)&&from>=0&&from<=now?Math.min(7*86_400_000,now-from):0;

/** Absence restores energy only. No hunger, loneliness, XP or care debt. */
export function recoverRest(state:PetState,from:number,now=Date.now()):PetState{
  return {...state,energy:Math.min(100,state.energy+duration(from,now)/3_600_000*REST_PER_HOUR),updatedAt:now};
}
export function beginAutomaticRest(state:PetState,kind:'idle'|'system',now=Date.now()):PetState{
  if(kind==='idle'&&state.sleeping)return state;
  if(kind==='system'&&state.rest.kind==='system')return state;
  return {...state,sleeping:true,reaction:null,rest:{kind,since:now},...(kind==='system'?{room:{...state.room,inside:true,action:'bed' as const}}:{})};
}
export function finishSystemRest(state:PetState,now=Date.now()):PetState{
  const next=state.rest.kind==='system'?recoverRest(state,state.rest.since,now):state;
  return {...next,rest:{kind:null,since:0},updatedAt:now};
}
export function restoreOfflineRest(state:PetState,saved:Record<string,unknown>,now:number):PetState{
  const raw=saved.rest as Partial<PetState['rest']>|undefined,stamp=typeof saved.updatedAt==='number'&&Number.isFinite(saved.updatedAt)&&saved.updatedAt>=0&&saved.updatedAt<=now?saved.updatedAt:now;
  const system=state.sleeping&&raw?.kind==='system'&&typeof raw.since==='number'&&raw.since>=0&&raw.since<=stamp;
  const from=system?raw.since!:state.sleeping?stamp:Math.min(now,stamp+OFFLINE_SETTLE_MS);
  const rested=recoverRest(state,from,now),automatic=system||raw?.kind==='idle';
  const wake=(automatic||rested.energy>=99.5)&&!clockStatus(rested.settings,rested.clock.awakeUntil,now).sleeping;
  return {...rested,sleeping:wake?false:rested.sleeping,rest:{kind:null,since:0}};
}
