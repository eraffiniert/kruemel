import type { AvatarPlace, AvatarPresence, Rect } from '../shared/types.ts';
export const avatarIsAt=(presence:AvatarPresence,place:AvatarPlace)=>place==='desktop'?presence.phase!=='mounted':presence.phase==='mounted'&&presence.place===place;
export function avatarDestination(rect:unknown,window:Rect,place:'game'|'wardrobe'):{x:number;y:number}|null{
  if(!rect||typeof rect!=='object')return null;const r=rect as Rect;
  if(![r.x,r.y,r.width,r.height].every(Number.isFinite)||r.width<30||r.height<30||r.x<0||r.y<0||r.x+r.width>window.width+2||r.y+r.height>window.height+2)return null;
  return{x:window.x+r.x+r.width/2,y:window.y+r.y+r.height-(place==='wardrobe'?43:12)};
}
export function transferPoint(from:{x:number;y:number},to:{x:number;y:number},progress:number){
  const t=Math.max(0,Math.min(1,progress)),ease=t*t*(3-2*t);
  return{x:from.x+(to.x-from.x)*ease,y:from.y+(to.y-from.y)*ease-Math.sin(Math.PI*t)*Math.min(120,45+Math.abs(to.x-from.x)*.12)};
}
