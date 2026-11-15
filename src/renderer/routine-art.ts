import { Graphics } from 'pixi.js';
import type { DailyLife } from '../core/daily-life.ts';
import type { RoomLife } from '../core/room-life.ts';
import { bathWater, hygieneAnchors, toiletSample } from '../core/hygiene.ts';
import { furnitureInfo } from '../core/house.ts';
import { furnitureGrid } from '../shared/interior-art.ts';
import type { Furnishing, FurnitureStyle, RoomAction } from '../shared/types.ts';
export { artworkGrid } from '../shared/artwork-art.ts';
export function hygieneFront(f:Furnishing,style?:FurnitureStyle){const grid=furnitureGrid(f.kind,f.variant,0,false,12,0,f.style??style,f.design),row=hygieneAnchors(f).frontRow;return grid.map((line,y)=>line.map(c=>y>=row?c:null));}
export function drawHygiene(g:Graphics,f:Furnishing,action:RoomAction,elapsed:number,t:number){
 const a=hygieneAnchors(f),w=a.water;
 if(f.kind==='toilet'){

  const q=toiletSample(elapsed);let y=w.y+1,show=action==='toilet'&&(q.falling||q.landed)||action==='flush'&&elapsed<.65;
  if(q.falling&&action==='toilet')y=w.y-1+q.drop*2.5;
  if(show){const x=w.x+2;g.rect(x-2,y+1,5,2).fill('#87634e').rect(x-1,y-1,3,3).fill('#a07b57').rect(x,y-2,2,2).fill('#b18c60').rect(x-1,y,1,1).fill('#c6a373');}
  if(action==='toilet'&&q.falling&&q.drop>.8)for(const side of[-1,1])g.rect(w.x+side*4,w.y-3,1,2).fill('#bbd8cf');
  if(action==='flush'&&elapsed<1.2){for(let i=0;i<5;i++){const angle=t*9+i*1.25;g.rect(w.x+Math.cos(angle)*(4-elapsed),w.y+Math.sin(angle)*1.5,2,1).fill(i%2?'#e5eee0':'#8bb8bc');}g.rect(a.left+a.width-7,a.top+3,3,1).fill(elapsed<.4?'#9a8b61':'#d8c79a');}
 }else if(f.kind==='bath'){
  const shower=f.design==='shower',level=bathWater(action,elapsed);
  if(shower){if(['bath-fill','bathe','bath-enter','bath-exit'].includes(action)){for(let i=0;i<8;i++){const y=a.top+14+(t*24+i*5)%Math.max(4,a.height-19);g.rect(f.x-6+i%4*4,y,1,2).fill({color:'#c3e4df',alpha:.8});}g.rect(f.x-5,a.top+13,11,1).fill('#f3eddb');}}
  else if(level>0){g.ellipse(w.x,w.y+2+(1-level)*3,a.width*.34,2*level).fill('#8fbfc3');for(let i=0;i<5;i++){const x=w.x-a.width*.24+i*a.width*.12,y=w.y+1+Math.sin(t*2+i)*.4;g.rect(x,y,3,1).fill('#d9e6d7');}if(action==='bathe'){
   for(let i=0;i<4;i++){const p=(elapsed*.22+i*.25)%1,x=w.x-8+i*5+Math.sin(t+i)*2,y=w.y-7-p*12;g.rect(x,y,2,2).fill({color:'#e8f0df',alpha:1-p});g.rect(x,y,1,1).fill({color:'#b8d7cd',alpha:1-p});}
   // A little yellow duck bobs beside Krümel, separate from his face.
   const x=w.x+a.width*.28,y=w.y-3+Math.sin(t*2)*.5;g.rect(x-2,y,5,2).fill('#dfbd68').rect(x,y-2,3,3).fill('#f0d58a').rect(x+3,y-1,2,1).fill('#c98f59').rect(x+1,y-2,1,1).fill('#4e5142');
  }}
  if(!shower&&action==='bath-fill'){const x=a.left+a.width-7;for(let i=0;i<4;i++)g.rect(x,w.y-5+i*2+(t*9%2),1,2).fill('#b9dbd6');}
 }
}
export function drawDailyProps(g:Graphics,d:DailyLife,life:RoomLife,x:number,y:number,t:number,target?:Furnishing){
 if(!d.active&&!d.paintStain)return;const dir=life.facing,a=life.action,carry=d.carry,hand=x+dir*7,bob=life.moving?Math.sin(t*6)*.5:0,hy=y-8+bob;
 if(carry==='cup'||carry==='cup-book'){
  const cx=hand+(a==='drink'?-dir*2:0),cy=hy-(a==='drink'?3:0);g.rect(cx-3,cy-3,6,5).fill('#536c61').rect(cx-2,cy-3,4,3).fill('#f0e3bd').rect(cx+3,cy-2,2,3).fill('#a68b61').rect(cx-2,cy-4,4,1).fill('#9a7652');
  if(['brew','drink','read','pour'].includes(a))for(let i=0;i<2;i++){const p=(t*.5+i*.5)%1;g.rect(cx+i*2-1,cy-5-p*6,1,2).fill({color:'#e8e6d0',alpha:(1-p)*.7});}
  if(carry==='cup-book'&&life.moving){g.rect(x-dir*7-3,hy-1,7,5).fill('#927450').rect(x-dir*7-2,hy,5,2).fill('#e6dcc1');}
 }else if(carry==='kettle'){
  let kx=hand,ky=hy;if(a==='brew'&&target){kx=target.x;ky=target.y-(furnitureInfo(target).height-2)*.8-4;}g.ellipse(kx,ky,5,4).fill('#9cbab2').rect(kx-3,ky-5,6,2).fill('#5f8179').rect(kx-1,ky-7,2,2).fill('#ba9866').rect(kx+dir*4-(dir<0?3:0),ky-2,4,2).fill('#b8cfc0');if(a==='brew')for(let i=0;i<2;i++)g.rect(kx+i*3-2,ky-8-(t*.5+i*.5)%1*6,1,3).fill('#e8e6ce');
  if(a==='pour'&&!life.moving){const cx=kx+dir*10;g.rect(cx-3,ky+5,6,5).fill('#f0e3bd').rect(cx-2,ky+5,4,1).fill('#a07c51').rect(cx+3,ky+6,2,3).fill('#a68b61');for(let i=0;i<3;i++)g.rect(kx+dir*(7+i),ky+i*2+(t*8%2),1,2).fill('#bd9460');}
 }else if(carry==='can'){
  const tilt=a==='water'||a==='pour';g.rect(hand-4,hy-3,8,6).fill('#7faaa4').rect(hand-3,hy-2,6,1).fill('#b9d4bd').rect(hand-5,hy-2,1,4).fill('#4d736e').rect(hand+3,hy-3,5,2).fill('#9abdb3');
  if(tilt)for(let i=0;i<3;i++)g.rect(hand+dir*(7+i),hy+i*2+(t*9%2),1,2).fill('#b4d8d4');
 }else if(carry==='brush'&&a!=='paint'){g.rect(hand,hy-7,1,10).fill('#b18b59').rect(hand-1,hy-9,3,4).fill(d.paintStain?'#c48e7f':'#a9b99a');}
 else if(carry==='carrot'){g.rect(hand,hy-4,3,6).fill('#da9f60').rect(hand+1,hy+2,1,2).fill('#bf874e').rect(hand,hy-6,1,3).fill('#79a06b').rect(hand+2,hy-6,1,2).fill('#9ab87e');}
 else if(carry==='record'){g.rect(hand-5,hy-7,10,11).fill('#c3a680').circle(hand,hy-2,4).fill('#394b43').circle(hand,hy-2,1).fill('#e5c982');}
 if(d.paintStain)g.rect(x-5,y-11,2,2).fill('#c28378');
 if(a==='pour'&&!life.moving&&carry==='cup')for(let i=0;i<3;i++)g.rect(hand-3,hy-8+i*2,1,2).fill('#bd9460');
}
