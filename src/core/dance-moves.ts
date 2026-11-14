import type { MoodName, Pose } from '../shared/types.ts';
export const DANCE_MOVES=['dance','shuffle','twist','disco','robot'] as const;
export const isDancePose=(pose:Pose)=>DANCE_MOVES.includes(pose as typeof DANCE_MOVES[number]);
export interface DanceFeeling {energy?:number;mood?:MoodName}
/** Tiny local decisions, once per phrase: no model call or growing beat history. */
export class DanceSequence {
  private previous:number|null=null;private current:typeof DANCE_MOVES[number]='dance';
  private last:typeof DANCE_MOVES[number]|null=null;private remaining=0;beats=0;duration=0;
  private random:()=>number;
  constructor(random:()=>number=Math.random){this.random=random;}
  update(phase:number|null,feeling:DanceFeeling={}){
    if(phase===null){this.previous=null;this.remaining=0;this.beats=0;this.duration=0;return;}
    if(this.previous===null)this.choose(feeling);
    else if(this.previous-phase>.5){this.beats=(this.beats+1)%4096;if(--this.remaining<=0)this.choose(feeling);}
    this.previous=phase;
  }
  private choose({energy=75,mood='curious'}:DanceFeeling){
    const weights=DANCE_MOVES.map(move=>{
      if(this.duration&&move===this.current)return 0;
      let n=move===this.last? .35:1;
      if(move==='dance'||move==='twist')n*=energy<40?2:1;
      if(move==='shuffle'||move==='disco')n*=energy>65?1.7:.55;
      if(mood==='playful'&&(move==='shuffle'||move==='robot'))n*=1.5;
      if(mood==='curious'&&move==='robot')n*=1.4;
      if(mood==='loving'&&move==='twist')n*=1.5;
      return n;
    });
    let pick=Math.max(0,Math.min(.999999,this.random()))*weights.reduce((a,b)=>a+b,0),index=0;
    for(;index<weights.length-1;index++){pick-=weights[index];if(pick<0)break;}
    this.last=this.current;this.current=DANCE_MOVES[index];
    const lengths=energy<40?[8,12,16,20]:energy>75?[4,6,8,12]:[4,8,12,16];
    this.duration=lengths[Math.floor(Math.max(0,Math.min(.999999,this.random()))*lengths.length)];this.remaining=this.duration;
  }
  get pose(){return this.current;}
  get nextIn(){return this.remaining;}
}
