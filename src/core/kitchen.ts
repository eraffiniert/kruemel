import type { Furnishing } from '../shared/types.ts';
import { furnitureInfo, FURNITURE_SCALE } from './house.ts';
const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export const FRIDGE_SECONDS=3.4;
export function fridgeSample(elapsed:number){const t=Math.max(0,elapsed);return{open:smooth(t/.55)*(1-smooth((t-2.65)/.75)),frame:Math.min(7,Math.max(0,Math.floor((t-.45)/2.7*8))),taken:t>=1.8,retrieval:smooth((t-1.8)/.85)};}

/** A folding kitchen step lets a tiny cook reach real counters without stretching. */
export function kitchenStep(item:Furnishing,floorY:number,pixelScale:number,age:number,remaining:number){
 const row=item.kind==='counter'&&item.design==='island'?3:2,surface=item.y-(furnitureInfo(item).height-row)*FURNITURE_SCALE;
 const height=Math.max(0,Math.min(32,floorY-surface-(item.kind==='counter'?1:2)*pixelScale));
 return height*Math.min(smooth(age/.3),smooth(remaining/.3));
}
