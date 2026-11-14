import type { HouseZone, Rect } from '../shared/types.ts';
import { roomBounds, utilityZone } from './room-layout.ts';
export interface Portal extends Rect { to:HouseZone; foot:{x:number;y:number}; climb?:boolean }
export const DOOR_WIDTH=29,DOOR_HEIGHT=56;
export const wallFloor=(zone:HouseZone)=>utilityZone(zone)?100:zone==='garden'?132:90;
const door=(zone:HouseZone,x:number,to:HouseZone):Portal=>({x,y:wallFloor(zone)+2-DOOR_HEIGHT,width:DOOR_WIDTH,height:DOOR_HEIGHT,to,foot:{x:x+DOOR_WIDTH/2,y:wallFloor(zone)+4}});
/** Static art, animation, hit testing and feet share the exact same thresholds. */
export function portals(zone:HouseZone):Portal[]{
  if(zone==='home')return[door(zone,9,'garden'),door(zone,83,'kitchen'),door(zone,128,'bathroom'),{x:222,y:34,width:27,height:103,to:'attic',foot:{x:235,y:132},climb:true}];
  if(zone==='attic')return[{x:10,y:105,width:32,height:31,to:'home',foot:{x:24,y:132},climb:true}];
  return[door(zone,utilityZone(zone)?roomBounds(zone).x+5:6,'home')];
}
const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
/** Door speed is independent of the room size and the distance the pet walked. */
export function doorOpenness(phase:number,age:number,duration:number){return phase===0?1-smooth((duration-age)/.55):phase===1?1:1-smooth((age-.15)/.55);}
