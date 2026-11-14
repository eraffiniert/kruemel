import type { Pose } from '../shared/types.ts';
export const DANCE_MOVES=['dance','shuffle','twist','disco'] as const;
export const isDancePose=(pose:Pose)=>DANCE_MOVES.includes(pose as typeof DANCE_MOVES[number]);
export class DanceSequence {
  private previous:number|null=null; beats=0;
  update(phase:number|null){if(phase===null){this.previous=null;this.beats=0;return;}if(this.previous!==null&&this.previous-phase>.5)this.beats++;this.previous=phase;}
  get pose():typeof DANCE_MOVES[number]{return DANCE_MOVES[Math.floor(this.beats/8)%DANCE_MOVES.length];}
}
