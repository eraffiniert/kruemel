import type { Rect } from '../shared/types.ts';
/** Keep the entire click target above the Dock, including at screen corners. */
export function actionLayout(anchor:{x:number;y:number},viewport:{width:number;height:number},count:number,bodyHeight:number,floor?:number){
  const semi=floor!==undefined,n=Math.max(1,count),small=n<=5,width=semi?(small?312:410):(small?268:292),height=semi?(small?140:162):(small?238:256);
  const x=Math.max(4,Math.min(viewport.width-width-4,anchor.x-width/2)),bottom=semi?Math.min(floor!-6,anchor.y-6):viewport.height-4;
  const y=Math.max(4,Math.min(bottom-height,semi?anchor.y-height-6:anchor.y-bodyHeight*.5-height/2));
  const cx=width/2,cy=semi?height-23:height/2,rx=semi?(small?119:167):(small?92:102),ry=semi?(small?88:108):(small?88:94);
  const points=Array.from({length:n},(_,i)=>{const a=semi?-Math.PI+i*Math.PI/Math.max(1,n-1):-Math.PI/2+i*Math.PI*2/n;return{x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry};});
  return{semi,rect:{x,y,width,height} as Rect,points,close:{x:width-13,y:12}};
}
