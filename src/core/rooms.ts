import { roomBounds, utilityZone } from './room-layout.ts';
import type { Furnishing, HouseState, HouseZone, Rect, RoomAction } from '../shared/types.ts';
import { clampFurniture, clampZoneFurniture, FURNITURE_SCALE as S, furnitureInfo, furnitureTop, furnitureSeat, ROOM_FLOOR } from './house.ts';
export interface Portal extends Rect { to:HouseZone; x:number; y:number; foot:{x:number;y:number}; climb?:boolean }
export const portals=(zone:HouseZone):Portal[]=>zone==='home'?[
 {x:9,y:35,width:29,height:56,to:'garden',foot:{x:24,y:94}},
 {x:83,y:40,width:25,height:52,to:'kitchen',foot:{x:95,y:97}},
 {x:128,y:40,width:25,height:52,to:'bathroom',foot:{x:140,y:97}},
 {x:222,y:34,width:27,height:103,to:'attic',foot:{x:235,y:132},climb:true},
]:[{x:zone==='attic'?10:utilityZone(zone)?roomBounds(zone).x+5:6,y:zone==='attic'?105:zone==='garden'?77:42,width:32,height:zone==='attic'?31:58,to:'home',foot:{x:utilityZone(zone)?roomBounds(zone).x+20:24,y:zone==='attic'||zone==='garden'?132:103},climb:zone==='attic'}];
export function usePoint(item:Furnishing,action:RoomAction,house:HouseState){
 const info=furnitureInfo(item),seat=furnitureSeat(item);
 if(seat&&['sit','read','stretch','eat-meal','drink'].includes(action))return {...seat,facing:1};
 if(['drink','eat-meal'].includes(action)&&['table','tea-set'].includes(item.kind)){const chair=house.furniture.filter(f=>f.kind==='chair'&&Math.abs(f.x-item.x)<36&&Math.abs(f.y-item.y)<30).sort((a,b)=>Math.abs(a.x-item.x)-Math.abs(b.x-item.x))[0];if(chair){const p=furnitureSeat(chair)!;return {...p,facing:item.x>=p.x?1:-1};}}
 if(action==='bed')return{x:item.x-6.4,y:item.y-7.2,facing:1};
 // A device on a desk uses its actual surface; a nearby chair provides its seat.
 if(action==='type'){
  const chair=house.furniture.filter(f=>f.kind==='chair'&&Math.abs(f.x-item.x)<27&&Math.abs(f.y-item.y)<38).sort((a,b)=>Math.abs(a.x-item.x)-Math.abs(b.x-item.x))[0];
  if(chair){const p=furnitureSeat(chair)!;return {...p,facing:item.x>=p.x?1:-1};}
 }
 const side=['watch-tv','listen','warm'].includes(action)?-1:1;
 return{x:Math.max(15,Math.min(241,item.x+side*(info.width*S*.5+8))),y:Math.max(98,Math.min(ROOM_FLOOR,item.y+3)),facing:-side};
}
export function placement(item:Furnishing,house:HouseState,zone:HouseZone){
 const {supportId:_old,...plain}=item;let next=clampZoneFurniture(plain,zone);const info=furnitureInfo(next),w=info.width*S;
 // Tabletop items snap only to a real support surface, otherwise stay on the floor.
 if(['computer','tea-set','cookie-jar'].includes(item.kind)){
  const support=house.furniture.find(f=>f.id!==item.id&&['desk','table','counter'].includes(f.kind)&&Math.abs(f.x-item.x)<furnitureInfo(f).width*S*.45&&Math.abs(item.y-furnitureTop(f))<15);
  if(support)next={...next,x:Math.round(support.x),y:furnitureTop(support),supportId:support.id};
 }
 const blocked=portals(zone).some(p=>next.x+w/2>p.x-2&&next.x-w/2<p.x+p.width+2&&(info.wall?next.y>p.y&&next.y-info.height*S<p.y+p.height:Math.abs(next.y-p.foot.y)<12));
 const overlap=house.furniture.some(f=>f.id!==item.id&&f.kind!=='rug'&&item.kind!=='rug'&&!!furnitureInfo(f).wall===!!info.wall&&Math.abs(f.x-next.x)<(furnitureInfo(f).width*S+w)*.42&&Math.abs(f.y-next.y)<(info.wall?12:5));
 return {item:next,valid:!blocked&&!overlap,reason:blocked?'Der Durchgang braucht Platz.':overlap?'Hier steht bereits etwas.':''};
}
export function roomLightMode(house:HouseState,zone:HouseZone){return house.roomLights?.[zone]??house.lights??'auto';}
export function lampOn(house:HouseState,item:Furnishing,zone:HouseZone,automatic:boolean){const mode=roomLightMode(house,zone);return mode==='on'||mode==='auto'&&(house.lampStates?.[item.id]??automatic);}
export const intentIcon=(action:RoomAction)=>({read:'▤',drink:'☕',bed:'☾',cook:'♨','fetch-food':'♨','eat-meal':'♨',wash:'≈',bathe:'≈',toilet:'…',type:'▣',listen:'♫',sit:'♡','rabbit-feed':'♧','rabbit-play':'♡',switch:'☼'} as Partial<Record<RoomAction,string>>)[action]??'·';
