import type { PixelGrid } from './pixels.ts';
import type { RoomAction } from './types.ts';
export function intentionGrid(action:RoomAction):PixelGrid{
 const g:PixelGrid=Array.from({length:14},()=>Array(16).fill(null)),ink='#52634a',gold='#c3a171',paper='#f0e3c4',blue='#8aa9ae';
 const b=(x:number,y:number,w:number,h:number,c:string)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(g[j]&&i>=0&&i<16)g[j][i]=c;};
 if(action==='read'){b(1,3,14,9,ink);b(2,2,5,9,paper);b(8,2,5,9,'#dfcfaa');b(7,3,1,10,gold);for(const y of[5,8]){b(3,y,3,1,gold);b(9,y,3,1,gold);}}
 else if(action==='bed'){for(let y=1;y<12;y++)for(let x=3;x<13;x++){const moon=(x-8)**2+(y-6)**2<30,cut=(x-11)**2+(y-4)**2<24;if(moon&&!cut)g[y][x]=gold;}b(1,2,1,1,ink);b(13,9,1,1,ink);}
 else if(action==='drink'){b(3,5,8,6,ink);b(4,5,6,4,paper);b(10,5,4,4,ink);b(11,6,2,2,paper);b(2,11,11,1,gold);b(5,1,1,3,gold);b(8,2,1,2,gold);}
 else if(['cook','fetch-food','eat-meal'].includes(action)){b(2,6,12,5,ink);b(3,6,10,3,gold);b(1,5,14,1,ink);b(7,2,2,2,gold);b(3,3,1,2,gold);b(12,2,1,2,gold);}
 else if(['wash','bathe','flush'].includes(action)){for(let i=0;i<3;i++){b(3+i*4,3+i%2,1,5,blue);b(2+i*4,7+i%2,3,2,blue);}b(3,11,10,1,ink);}
 else if(action==='listen'){b(5,2,8,2,ink);b(5,3,1,7,ink);b(12,3,1,7,ink);b(2,9,4,3,gold);b(9,9,4,3,gold);}
 else if(action==='type'){b(2,2,12,8,ink);b(3,3,10,5,blue);b(7,10,2,2,ink);b(4,12,8,1,gold);}
 else if(action==='switch'){b(5,1,6,7,gold);b(4,3,8,4,gold);b(6,9,4,2,ink);b(7,11,2,1,ink);b(1,4,2,1,gold);b(13,4,2,1,gold);}
 else if(action==='play-toy'){b(4,2,8,10,gold);b(3,4,10,6,gold);b(6,3,1,8,ink);b(3,7,10,1,ink);}
 else{b(2,4,12,6,ink);b(4,3,8,8,ink);b(3,5,10,4,paper);b(6,4,4,6,blue);b(7,5,2,4,ink);}
 return g;
}
export function paintIntention(canvas:HTMLCanvasElement,action:RoomAction){const grid=intentionGrid(action);canvas.width=16;canvas.height=14;const c=canvas.getContext('2d')!;grid.forEach((row,y)=>row.forEach((color,x)=>{if(color){c.fillStyle=color;c.fillRect(x,y,1,1);}}));}
