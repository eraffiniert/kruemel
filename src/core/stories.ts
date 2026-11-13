import type { PetState, ScreenScene } from '../shared/types.ts';
import { verifiedFault, verifiedSuccess } from './visual-evidence.ts';
export type StoryKind='detective'|'artist'|'botanist';
export interface Story {kind:StoryKind;bundle:string;windowId:number;at:number;step:number}
/** A single bounded plan. Inference chooses the observed motif; the clock runs its physical beats. */
export class StoryDirector{
 current:Story|null=null;private lastStart=0;
 observe(scene:ScreenScene,bundle:string,windowId:number,state:PetState,now=Date.now(),requested=false):string[]{
  if(!state.settings.stories||!state.settings.aiAgency||state.focused||scene.confidence<.6)return[];
  if(this.current?.kind==='detective'&&this.current.bundle===bundle&&verifiedSuccess(scene)){
   this.current=null;this.lastStart=now;return['story:solved'];
  }
  if(this.current?.kind==='detective'&&this.current.bundle===bundle&&!verifiedFault(scene)){
   this.current=null;this.lastStart=now;return['story:stop'];
  }
  if(this.current||now-this.lastStart<180_000||!requested&&scene.intent==='ignore'||scene.intent==='rest'&&state.energy<25)return[];
  const kind=verifiedFault(scene)?'detective':scene.subject==='art'?'artist':scene.subject==='nature'?'botanist':null;
  if(!kind)return[];this.current={kind,bundle,windowId,at:now,step:0};this.lastStart=now;
  return[`story:${kind}:${windowId}`];
 }
 tick(now=Date.now()):string[]{
  const s=this.current;if(!s)return[];const age=now-s.at;
  if(age>180_000){this.current=null;return['story:stop'];}
  if(s.step===0&&age>18_000){s.step=1;return[`story:notes:${s.kind}`];}
  if(s.step===1&&age>42_000){s.step=2;return[s.kind==='detective'?'story:watch':`story:home:${s.kind}`];}
  return[];
 }
 cancel(){this.current=null;}
}
