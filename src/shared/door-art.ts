import type { HouseZone } from './types.ts';
import type { PixelGrid } from './pixels.ts';
import { portals,DOOR_HEIGHT as H,DOOR_WIDTH as W } from '../core/portals.ts';
/** One hinged door for every ordinary doorway, including its closed frame. */
export function doorGrid(open=0,night=false,mark:HouseZone='home'):PixelGrid{
  const g:PixelGrid=Array.from({length:H},()=>Array(W).fill(null));
  const b=(x:number,y:number,w:number,h:number,c:string)=>{for(let j=Math.round(y);j<Math.round(y+h);j++)for(let i=Math.round(x);i<Math.round(x+w);i++)if(g[j]&&i>=0&&i<W)g[j][i]=c;};
  const ink='#514334',wood='#ad855e',edge='#ddbd8c';
  b(0,1,W,53,ink);b(1,2,W-2,2,edge);b(2,4,W-4,48,'#696854');b(4,5,W-8,47,night?'#49514a':'#7e8970');
  for(const x of[1,W-4]){b(x,4,3,49,wood);b(x,4,1,48,edge);}
  const leaf=Math.max(2,Math.round(21*(1-Math.max(0,Math.min(1,open))*.92)));
  b(4,5,leaf,46,ink);b(5,6,Math.max(1,leaf-2),44,'#bf9b6f');b(5,7,1,41,'#e1c18c');
  if(leaf>7){const inner=leaf-6;b(7,10,inner,15,wood);b(8,11,Math.max(1,inner-2),12,night?'#667d81':'#b6cec0');b(7,31,inner,15,'#97714f');b(8,32,Math.max(1,inner-2),12,'#ba9267');
    if(leaf>=19){const x=9;if(mark==='kitchen'){b(x+3,16,6,4,'#748e72');b(x+2,15,8,1,'#94a380');b(x+5,13,2,1,'#748e72');}else if(mark==='bathroom'){b(x+2,17,8,3,'#789d9b');b(x+5,14,1,3,'#789d9b');}else if(mark==='garden'){b(x+5,13,1,9,'#718d68');b(x+2,15,4,2,'#8da776');b(x+6,17,4,2,'#8da776');}else{b(x+3,16,6,5,'#8c9b76');b(x+5,14,2,2,'#8c9b76');}}
    b(4+leaf-4,28,2,4,'#786047');b(4+leaf-4,28,2,2,'#edce86');
  }
  for(const y of[15,41])b(4,y,1,3,ink);
  b(0,52,W,3,'#826447');b(1,52,W-2,1,edge);b(3,55,W-6,1,'#a98a63');return g;
}
export function paintDoors(grid:PixelGrid,zone:HouseZone,night:boolean){for(const p of portals(zone)){if(p.climb)continue;const d=doorGrid(0,night,p.to);d.forEach((row,y)=>row.forEach((c,x)=>{if(c&&grid[p.y+y]?.[p.x+x]!==undefined)grid[p.y+y][p.x+x]=c;}));}return grid;}
