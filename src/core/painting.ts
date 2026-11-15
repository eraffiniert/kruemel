import{furnitureInfo,FURNITURE_SCALE as S}from'./house.ts';import type{Furnishing}from'../shared/types.ts';
/** The actual unframed canvas in the easel sprite, in room coordinates. */
export function paintingCanvas(f:Furnishing){const i=furnitureInfo(f);return{x:f.x-i.width*S/2+6*S,y:f.y-i.height*S+7*S,width:(i.width-12)*S,height:20*S};}
export function paintingStep(f:Furnishing,floorY:number,pixelScale:number,age:number,remaining:number){const c=paintingCanvas(f),smooth=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};return Math.max(0,Math.min(27,floorY-(c.y+c.height*.72)-16*pixelScale))*Math.min(smooth(age/.3),smooth(remaining/.3));}
