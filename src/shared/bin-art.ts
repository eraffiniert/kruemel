import type { PixelGrid } from './pixels.ts';
import type { Settings } from './types.ts';
export function binGrid(color:Settings['houseColor']='sage',open=false):PixelGrid{
  const g:PixelGrid=Array.from({length:28},()=>Array(24).fill(null)),ink='#414a3e',wood='#ab8861',light='#d6b383',shade='#7e684c',metal=color==='blue'?'#7b98aa':color==='terracotta'?'#b98a73':'#8b9e75';
  const b=(x:number,y:number,w:number,h:number,c:string)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(g[yy]&&xx>=0&&xx<24)g[yy][xx]=c;};
  b(4,7,16,19,ink);b(5,8,14,16,wood);b(5,9,2,14,light);b(17,9,2,14,shade);
  for(const x of[9,14])b(x,9,1,14,shade);b(6,10,1,2,'#ead1a2');b(11,19,1,3,light);b(15,12,1,4,light);
  b(2,9,3,7,ink);b(19,9,3,7,ink);b(2,10,2,4,'#a8b7a0');b(20,10,2,4,'#a8b7a0');
  b(4,23,16,3,metal);b(5,23,14,1,'#b9c4a2');b(5,26,4,2,ink);b(15,26,4,2,ink);b(6,26,2,1,shade);b(16,26,2,1,shade);
  b(8,12,8,8,ink);b(9,13,6,6,'#e4dfb3');b(11,14,3,2,'#71905f');b(10,16,2,2,'#8aa76e');b(12,16,1,2,'#587a51');
  if(open){for(let i=0;i<17;i++){const y=4-Math.floor(i/6);b(3+i,y,1,3,ink);b(3+i,y,1,1,metal);}b(9,0,6,2,ink);b(10,0,4,1,'#c4ceb0');b(5,6,14,3,'#5c5847');}
  else{b(2,4,20,4,ink);b(3,4,18,2,metal);b(4,4,16,1,'#bdc9a7');b(9,1,6,3,ink);b(10,1,4,1,'#b7c4a3');b(10,2,4,2,metal);b(3,7,18,1,shade);}
  return g;
}
