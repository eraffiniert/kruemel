import type { PixelGrid } from './pixels.ts';
/** The lower fridge leaf swings aside to reveal food and cold interior shelves. */
export function openFridgeGrid(base:PixelGrid,open:number,taken=false):PixelGrid{
  if(open<=0)return base;const g=base.map(row=>[...row]),h=g.length,w=g[0].length;
  const b=(x:number,y:number,ww:number,hh:number,c:string)=>{for(let j=Math.round(y);j<Math.round(y+hh);j++)for(let i=Math.round(x);i<Math.round(x+ww);i++)if(g[j]&&i>=0&&i<w)g[j][i]=c;};
  b(3,16,w-6,h-21,'#6d918b');b(4,17,w-8,h-23,'#aac2ae');b(5,18,1,h-25,'#e5e9ce');
  for(const y of[23,h-7]){b(4,y,w-8,2,'#d9ddbd');b(5,y+1,w-10,1,'#809a8e');}
  b(w-10,18,4,5,'#c1a177');b(w-9,17,2,1,'#e9d1a2');b(7,19,4,4,'#92ab78');
  if(!taken){b(Math.round(w*.35),h-13,6,5,'#a77548');b(Math.round(w*.35)+1,h-14,4,1,'#c89b63');b(Math.round(w*.35)+1,h-12,1,1,'#685140');b(Math.round(w*.35)+4,h-10,1,1,'#685140');}
  const leaf=Math.max(2,Math.round((w-6)*(1-open*.94)));b(3,16,leaf,h-21,'#75846f');b(4,17,Math.max(1,leaf-2),h-23,'#c7d5bd');b(4,17,1,h-23,'#f4ebd4');if(leaf>5){b(3+leaf-4,21,2,7,'#7a826d');b(3+leaf-3,21,1,6,'#e5c995');}return g;
}
