import type { MusicFrame, Settings, World } from '../shared/types.ts';
import type { Body, Motion } from './motion.ts';
import { MusicSession } from './music.ts';

const MUSIC_APPS=new Set(['com.spotify.client','com.apple.Music','com.apple.iTunes']);
/** Use only exposed, walkable roofs. A maximized window is never a stage. */
export function musicStage(world:World,body:Body,excluded:string[]=[],current?:string|null){
  const windows=(world.windows??[]).filter(w=>MUSIC_APPS.has(w.bundle)&&!excluded.includes(w.bundle));
  const candidates=windows.flatMap((w,rank)=>world.surfaces.filter(s=>s.kind==='window'&&s.windowId===w.id&&s.y>=body.height+18&&s.right-s.x>=body.footHalfWidth*2+20).map(s=>({surface:s,rank})));
  return candidates.find(c=>c.surface.id===current)?.surface??candidates.sort((a,b)=>a.rank-b.rank||b.surface.right-b.surface.x-(a.surface.right-a.surface.x))[0]?.surface??null;
}
/** One location for an entire music passage. User actions always release it. */
export class DanceDirector {
  private session=new MusicSession();
  engaged=false;private destination:string|null=null;private chosen=false;
  cancel(motion:Motion){if(this.engaged&&this.destination&&motion.travelGoal?.id===this.destination){motion.travelGoal=null;motion.standStill();}this.engaged=false;this.destination=null;this.chosen=false;}
  update(frame:MusicFrame,settings:Settings,available:boolean,motion:Motion,world:World,now=Date.now()){
    const beat=this.session.update(frame,settings.musicDance,available&&!motion.homeGoal,now);
    if(!beat){this.cancel(motion);return null;}
    if(!this.engaged){this.engaged=true;motion.standStill();}
    if(!this.chosen&&motion.support&&['idle','walk','land','trick'].includes(motion.mode)){
      const stage=musicStage(world,motion.body,settings.excludedApps,motion.supportId);
      if(stage){this.chosen=true;this.destination=stage.id;if(motion.supportId!==stage.id)motion.travelTo(stage.id,(stage.x+stage.right)/2,90);}
    }
    if(this.destination&&!world.surfaces.some(s=>s.id===this.destination)){this.destination=null;this.chosen=false;motion.travelGoal=null;}
    if(this.destination&&motion.supportId!==this.destination)return null;
    if(motion.support&&['idle','walk','land','trick'].includes(motion.mode)){
      if(motion.mode==='walk'&&this.destination&&Math.abs(motion.x-motion.targetX)>1)return null;
      motion.standStill();return beat;
    }
    return null;
  }
  get stage(){return this.destination;}
}
