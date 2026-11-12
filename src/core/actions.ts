import type { Rect } from '../shared/types.ts';
/** Keep the entire click target above the Dock, including at screen corners. */
export function actionLayout(anchor:{x:number;y:number},viewport:{width:number;height:number},count:number,bodyHeight:number,floor?:number){
  const semi=floor!==undefined,n=Math.max(1,count),small=n<=5,width=semi?(small?286:370):(small?244:270),height=semi?(small?128:146):(small?218:238);
  const x=Math.max(4,Math.min(viewport.width-width-4,anchor.x-width/2)),bottom=semi?Math.min(floor!-6,anchor.y-6):viewport.height-4;
  const y=Math.max(4,Math.min(bottom-height,semi?anchor.y-height-6:anchor.y-bodyHeight*.5-height/2));
  const cx=width/2,cy=semi?height-20:height/2,rx=semi?(small?110:152):(small?85:96),ry=semi?(small?80:94):(small?80:88);
  const points=Array.from({length:n},(_,i)=>{const a=semi?-Math.PI+i*Math.PI/Math.max(1,n-1):-Math.PI/2+i*Math.PI*2/n;return{x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry};});
  return{semi,rect:{x,y,width,height} as Rect,points,close:{x:width-13,y:12}};
}
