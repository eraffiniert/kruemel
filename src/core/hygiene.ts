import { furnitureInfo, FURNITURE_SCALE as S } from './house.ts';
import type { Furnishing, RoomAction } from '../shared/types.ts';
export const BATH_ACTIONS:RoomAction[]=['bath-fill','bath-enter','bathe','bath-exit','bath-drain'];
export function hygieneAnchors(f:Furnishing){
 const i=furnitureInfo(f),left=f.x-i.width*S/2,top=f.y-i.height*S,vintage=f.design==='vintage',shower=f.design==='shower';
 const row=f.kind==='sink'?(f.design==='vanity'?12:f.design==='basin'?9:11):f.kind==='toilet'?(vintage?18:16):shower?i.height-8:10;
 const sinkX=f.kind==='sink'&&f.design==='vanity'?left+12.5*S:f.x,tap={x:left+(f.design==='vanity'?17:f.design==='basin'?i.width/2-1:i.width/2-2)*S,y:top+(f.design==='vanity'?7:f.design==='basin'?5:6)*S};
 return{left,top,width:i.width*S,height:i.height*S,tap,water:{x:sinkX,y:top+row*S},seat:{x:f.x-1,y:top+(row-1)*S},resident:{x:f.x+(shower?0:-1),y:top+(shower?i.height-5:row+4)*S},frontRow:f.kind==='toilet'?(vintage?21:19):shower?i.height-7:13};
}
/** Exactly one comic drop per visit; the bowl, not the floor, receives it. */
export function toiletSample(elapsed:number){const falling=elapsed>=2.05&&elapsed<2.65,p=Math.max(0,Math.min(1,(elapsed-2.05)/.6));return{falling,drop:p*p,landed:elapsed>=2.65,concentrating:elapsed>1.2&&elapsed<2.3};}
export function bathWater(action:RoomAction,elapsed:number){return action==='bath-fill'?Math.min(1,elapsed/2.5):action==='bath-drain'?Math.max(0,1-elapsed/1.5):['bath-enter','bathe','bath-exit'].includes(action)?1:0;}

export function washingStep(f:Furnishing,floorY:number,pixelScale:number,age:number,remaining:number,action:RoomAction){
 if(f.kind!=='sink'&&f.kind!=='bath')return 0;const i=furnitureInfo(f),row=f.kind==='bath'?(f.design==='shower'?24:2):f.design==='vanity'?12:f.design==='basin'?9:11,water=f.y-(i.height-row)*S,hand=action==='toothbrush'?25:f.kind==='bath'?23:29;
 const smooth=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};return Math.max(0,Math.min(27,floorY-water-(36-hand)*pixelScale))*Math.min(smooth(age/.3),smooth(remaining/.3));
}
