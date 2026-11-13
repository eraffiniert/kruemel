import type { MusicFrame } from '../shared/types.ts';
export const emptyMusic=(phase:MusicFrame['phase']='off'):MusicFrame=>({phase,at:Date.now(),beatAt:0,period:500,confidence:0,energy:0,source:'Systemton'});
export function parseMusicFrame(value:unknown):MusicFrame|null{
 const v=value as MusicFrame;if(!v||!['off','permission','waiting','listening','playing','paused','unavailable'].includes(v.phase)||![v.at,v.beatAt,v.period,v.confidence,v.energy].every(Number.isFinite)||v.period<250||v.period>1500)return null;
 return {...v,confidence:Math.max(0,Math.min(1,v.confidence)),energy:Math.max(0,Math.min(1,v.energy)),source:'Systemton'};
}
/** Beat phase comes from real audio onsets; never invent a fixed 120 BPM beat. */
export function musicBeat(frame:MusicFrame,enabled:boolean,available:boolean,now=Date.now()){
 if(!enabled||!available||frame.phase!=='playing'||frame.confidence<.7||now-frame.at>1200||now-frame.at< -300||frame.beatAt<=0||now-frame.beatAt>Math.max(1800,frame.period*2.5))return null;
 const phase=((now-frame.beatAt)%frame.period+frame.period)%frame.period/frame.period;
 return {phase,strength:Math.max(.25,frame.energy),beatAt:frame.beatAt};
}
