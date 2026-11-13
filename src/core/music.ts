import type { MusicFrame } from '../shared/types.ts';
export const emptyMusic=(phase:MusicFrame['phase']='off'):MusicFrame=>({phase,at:Date.now(),beatAt:0,period:500,confidence:0,energy:0,source:'Systemton'});
export function parseMusicFrame(value:unknown):MusicFrame|null{
 const v=value as MusicFrame;if(!v||!['off','permission','waiting','listening','playing','paused','unavailable'].includes(v.phase)||![v.at,v.beatAt,v.period,v.confidence,v.energy].every(Number.isFinite)||v.period<250||v.period>1500)return null;
 if(v.audibleAt!==undefined&&(!Number.isFinite(v.audibleAt)||v.audibleAt<0))return null;
 return {...v,confidence:Math.max(0,Math.min(1,v.confidence)),energy:Math.max(0,Math.min(1,v.energy)),source:'Systemton'};
}
/** beatAt is a phase anchor, not the last onset. Fresh native playing frames
 * already require recent confirmed onsets; an old valid grid must keep dancing. */
export function musicBeat(frame:MusicFrame,enabled:boolean,available:boolean,now=Date.now()){
 if(!enabled||!available||frame.phase!=='playing'||frame.confidence<.7||now-frame.at>1200||now-frame.at< -300||frame.beatAt<=0||frame.beatAt>now+300)return null;
 const phase=((now-frame.beatAt)%frame.period+frame.period)%frame.period/frame.period;
 return {phase,strength:Math.max(.25,frame.energy),beatAt:frame.beatAt};
}
/** A music passage survives a missing kick, but never survives real silence.
 * Only a measured rhythm can start a session. No PCM or song history is kept. */
export class MusicSession {
 private last:ReturnType<typeof musicBeat>=null;private period=500;private lockedAt=0;private audibleAt=0;
 reset(){this.last=null;this.lockedAt=0;this.audibleAt=0;}
 update(frame:MusicFrame,enabled:boolean,available:boolean,now=Date.now()){
  if(!enabled||!available||!['playing','listening'].includes(frame.phase)||now-frame.at>1500||now<frame.at-300){this.reset();return null;}
  this.audibleAt=Math.max(this.audibleAt,Math.min(now,frame.audibleAt??(frame.energy>.0001?frame.at:0)));
  const measured=musicBeat(frame,enabled,available,now);
  if(measured){this.last=measured;this.period=frame.period;this.lockedAt=Math.max(this.lockedAt,frame.at);}
  if(!this.last||now-this.audibleAt>2000||now-this.lockedAt>5000){this.reset();return null;}
  const certain=!!measured,phase=((now-this.last.beatAt)%this.period+this.period)%this.period/this.period;
  return {...this.last,phase,strength:certain?Math.max(.25,frame.energy):.22};
 }
}
