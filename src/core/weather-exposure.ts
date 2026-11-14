import type { Rect } from '../shared/types.ts';
/** Sky beyond both sides and above the pergola belongs to the same garden. */
export const GARDEN_WEATHER:Rect={x:0,y:3,width:256,height:136};
export const gardenSheltered=(x:number,y:number)=>(x<37&&y>=36)||(x>=34&&x<236&&y>=7&&y<12);
export const crossesShelter=(x:number,y:number,xx:number,yy:number)=>
  (Math.min(x,xx)<37&&Math.max(y,yy)>=36)||
  (Math.max(x,xx)>=34&&Math.min(x,xx)<236&&y<12&&yy>=7);
