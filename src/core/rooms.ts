import { hygieneAnchors, BATH_ACTIONS } from './hygiene.ts';
import { paintingCanvas } from './painting.ts';
import { roomBounds, utilityZone } from './room-layout.ts';
import type { Furnishing, HouseState, HouseZone, Rect, RoomAction } from '../shared/types.ts';
import { clampFurniture, clampZoneFurniture, FURNITURE_SCALE as S, furnitureInfo, furnitureTop, furnitureSeat, ROOM_FLOOR } from './house.ts';
import { portals } from './portals.ts';
export { portals, type Portal } from './portals.ts';
export function usePoint(item:Furnishing,action:RoomAction,house:HouseState,bounds={left:15,right:241}){
 const info=furnitureInfo(item),seat=furnitureSeat(item);
 if(item.kind==='toilet'&&action==='toilet')return{...hygieneAnchors(item).seat,facing:1};
 if(item.kind==='bath'&&['bathe','bath-exit'].includes(action))return{...hygieneAnchors(item).resident,facing:1};
 if(item.kind==='bath'&&action==='bath-enter')return{x:item.x+info.width*S*.5+10,y:Math.min(138,item.y+3),facing:-1};
 if(item.kind==='bed'&&['read','stretch','dress','undress'].includes(action))return{x:item.x,y:item.y-9,facing:1};
 if(seat&&['sit','read','stretch','eat-meal','drink'].includes(action))return {...seat,facing:1};
 if(['drink','eat-meal'].includes(action)&&['table','tea-set'].includes(item.kind)){const chair=house.furniture.filter(f=>f.kind==='chair'&&Math.abs(f.x-item.x)<36&&Math.abs(f.y-item.y)<30).sort((a,b)=>Math.abs(a.x-item.x)-Math.abs(b.x-item.x))[0];if(chair){const p=furnitureSeat(chair)!;return {...p,facing:item.x>=p.x?1:-1};}}
 if(action==='bed')return{x:item.x-6.4,y:item.y-7.2,facing:1};
 // A device on a desk uses its actual surface; a nearby chair provides its seat.
 if(action==='type'){
  const chair=house.furniture.filter(f=>f.kind==='chair'&&Math.abs(f.x-item.x)<27&&Math.abs(f.y-item.y)<38).sort((a,b)=>Math.abs(a.x-item.x)-Math.abs(b.x-item.x))[0];
  if(chair){const p=furnitureSeat(chair)!;return {...p,facing:item.x>=p.x?1:-1};}
 }
 if(['wash','fill','toothbrush','paint-clean'].includes(action)&&item.kind==='sink')return{x:hygieneAnchors(item).tap.x+8,y:Math.min(138,item.y+3),facing:-1};
 if(action==='paint'&&item.kind==='desk'&&item.design==='easel'){const c=paintingCanvas(item),right=c.x+c.width+15<=bounds.right;return{x:right?c.x+c.width+15:c.x-15,y:Math.min(138,item.y+3),facing:right?-1:1};}
 if(action==='cook'&&['stove','counter'].includes(item.kind))return{x:item.x+info.width*S*.5+3,y:Math.min(138,item.y+3),facing:-1};
 if(action==='eat-snack')return{x:Math.min(241,item.x+info.width*S*.5+22),y:Math.min(138,item.y+4),facing:-1};
 const side=['watch-tv','listen','warm'].includes(action)?-1:1;
 return{x:Math.max(15,Math.min(241,item.x+side*(info.width*S*.5+8))),y:Math.max(98,Math.min(138,item.y+3)),facing:-side};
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
export function roomLightMode(house:HouseState,zone:HouseZone){return 'auto' as HouseState['lights'];}
export function lampOn(house:HouseState,item:Furnishing,zone:HouseZone,automatic:boolean){const mode=roomLightMode(house,zone);return mode==='on'||mode==='auto'&&(house.lampStates?.[item.id]??automatic);}
export const intentIcon=(action:RoomAction)=>({read:'▤',drink:'☕',bed:'☾',cook:'♨','fetch-food':'♨','eat-meal':'♨',wash:'≈',bathe:'≈',toilet:'…',type:'▣',listen:'♫',sit:'♡','rabbit-feed':'♧','rabbit-play':'♡',switch:'☼'} as Partial<Record<RoomAction,string>>)[action]??'·';
