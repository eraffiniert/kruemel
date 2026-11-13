import type { PixelGrid } from './pixels.ts';
/** Original little biplane, transparent cockpit leaves the same pet visible. */
export function planeGrid(frame=0,part:'all'|'back'|'front'='all'):PixelGrid{
 const g:PixelGrid=Array.from({length:24},()=>Array(48).fill(null));
 const b=(x:number,y:number,w:number,h:number,c:string)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(g[j]&&i>=0&&i<48)g[j][i]=c;};
 const ink='#414c45',wing='#c3946c',light='#e8bc87',body='#8caea0';
 b(4,14,37,6,ink);b(5,14,34,4,body);b(7,15,28,1,'#c2d5b4');b(2,7,5,10,ink);b(3,8,3,7,wing);b(1,15,8,3,ink);b(2,15,6,1,light);
 b(11,8,2,7,ink);b(32,8,2,7,ink);b(6,6,33,3,ink);b(7,6,31,1,light);b(8,7,29,1,wing);
 b(13,17,23,4,ink);b(14,17,21,2,wing);b(14,17,21,1,light);b(18,21,2,2,ink);b(28,21,2,2,ink);b(17,22,4,2,ink);b(27,22,4,2,ink);
 b(38,12,5,7,ink);b(39,13,3,5,'#bcaa7b');b(42,14,3,2,ink);
 b(45,frame%2?10:7,1,frame%2?10:16,ink);b(45,frame%2?11:8,1,frame%2?8:14,'#d9dfc1');b(44,14,3,2,'#b3b788');
 if(part==='back')return g.map((row,y)=>row.map((c,x)=>y<10?c:null));
 if(part==='front')return g.map((row,y)=>row.map((c,x)=>y<10?null:c));
 return g;
}
