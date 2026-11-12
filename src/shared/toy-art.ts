import type { PixelGrid } from './pixels.ts';
import type { ToyKind } from './types.ts';
export function toyGrid(kind: ToyKind, frame=0): PixelGrid {
  const grid:PixelGrid=Array.from({length:16},()=>Array(20).fill(null));
  const box=(x:number,y:number,w:number,h:number,c:string)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(grid[yy]&&xx>=0&&xx<20)grid[yy][xx]=c;};const ink='#3a4543';
  if(kind==='ball'){for(let y=2;y<15;y++){const half=Math.round(Math.sqrt(Math.max(0,36-(y-8)**2)));box(10-half,y,half*2,1,ink);if(half>1)box(11-half,y,half*2-2,1,y<8?'#e6b781':'#c98f7d');}box(7,4,3,2,'#f7dec0');box(10,3,2,11,'#97b6ad');}
  if(kind==='frisbee'){box(1,7,18,5,ink);box(3,5,14,2,ink);box(3,6,14,5,'#8e9fc0');box(5,7,10,2,'#c5c3d9');box(9,6,2,5,'#e5c880');box(7,8,6,1,'#e5c880');box(4,11,12,1,'#657c9c');}
  if(kind==='plane'){for(let x=1;x<19;x++){const half=Math.floor((19-x)*.33);box(x,8-half,1,half*2+1,ink);if(half>0)box(x,9-half,1,half*2-1,x<11?'#e3dec6':'#fff4d7');}box(3,9,12,1,'#8ea6a0');box(7,10,3,3,'#7c9799');}
  if(kind==='plush'){const rows=['.......##.......','.......##.......','......####......','..############..','...##########...','....########....','....########....','...####..####...','...##......##...'];rows.forEach((r,y)=>[...r].forEach((p,x)=>{if(p==='#')box(x+2,y+3,1,1,'#e4c780');}));box(8,7,1,2,ink);box(12,7,1,2,ink);box(10,10,2,1,'#ac7a78');box(5,7,2,2,'#f2ddaa');}
  if(kind==='mouse'){box(4,7,11,6,ink);box(5,7,10,4,'#aab4b5');box(5,4,4,5,ink);box(6,5,2,3,'#d4a7a3');box(14,8,3,4,'#9ba7ac');box(15,8,1,1,ink);box(4,12,3,2,ink);box(12,12,3,2,ink);box(1,8,4,1,'#b59089');box(1,5,1,4,'#b59089');box(10,5,4,1,'#bd985e');box(11,3+(frame%2),1,3,'#bd985e');}
  return grid;
}
