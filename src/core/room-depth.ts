import type { Furnishing } from '../shared/types.ts';
import { furnitureInfo, furnitureSeat } from './house.ts';
export const flatFurniture=(f:Furnishing)=>f.kind==='rug'||f.kind==='tea-set'&&f.design==='picnic'||f.kind==='rabbit-bed'&&f.design==='pillow';
export function furnitureDepth(f:Furnishing){return flatFurniture(f)?1:furnitureInfo(f).wall?8:f.y;}
export function residentDepth(x:number,y:number,items:Furnishing[],seated:boolean){const seat=seated?items.find(f=>{const p=furnitureSeat(f);return p&&Math.abs(p.x-x)<.5&&Math.abs(p.y-y)<.5;}):null;return seat?seat.y+.5:y+.5;}
