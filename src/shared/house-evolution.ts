import type { PixelGrid } from './pixels.ts';
import type { Settings } from './types.ts';
export const HOUSE_TIERS=['Kleines Nest','Fensterladen-Hütte','Blumenhäuschen','Veranda-Heim','Gaubenhaus','Klecks-Refugium'];
/** Architectural layers share a fixed 64 × 56 footprint and the same doorway. */
export function evolveHouse(grid:PixelGrid,tier:number,color:Settings['houseColor'],style:Settings['houseStyle'],front:boolean,night:boolean){
 tier=Math.max(0,Math.min(5,Math.floor(tier)));
 const box=(x:number,y:number,w:number,h:number,c:string)=>{for(let yy=Math.round(y);yy<Math.round(y+h);yy++)for(let xx=Math.round(x);xx<Math.round(x+w);xx++)if(grid[yy]&&xx>=0&&xx<64)grid[yy][xx]=c;};
 const ink='#3e4236',wood=style==='stone'?'#7d9690':style==='forest'?'#6c8969':'#a87a56',edge=style==='stone'?'#c9d2bd':'#d7b181',light='#f3dfb2',roof=color==='blue'?'#9cb9c1':color==='sage'?'#acc199':'#dfa583';
 // Shingle joints are cut into the existing roof, never outside its silhouette.
 const roofMask=grid.map(row=>row.map(Boolean));
 const shingle=(x:number,y:number,w:number,h:number,c:string)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(yy>=5&&yy<23&&roofMask[yy]?.[xx]&&!(yy>=19&&xx>=28&&xx<36))grid[yy][xx]=c;};
 for(let y=9;y<23;y+=5){const span=Math.floor((y-4)*1.37);for(let x=33-span;x<31+span;x+=7){shingle(x,y,5,1,roof);shingle(x+5,y-1,1,2,wood);}}
 box(6,26,52,2,'#655b45');for(const x of[10,52]){box(x,28,2,23,wood);box(x,29,1,20,edge);box(x-1,49,4,3,wood);}
 box(8,52,48,1,edge);box(13,54,38,1,'#9a8767');
 // Side windows do not cover the pet walking behind the entrance.
 for(const x of[13,45]){box(x,33,7,11,wood);box(x+1,34,5,8,night?'#e8c67a':'#aec8ba');box(x+3,34,1,8,wood);box(x+1,38,5,1,wood);box(x,43,8,2,edge);box(x+1,35,1,2,night?'#fff0b8':'#e0e2c3');}
 if(tier>=1){for(const x of[12,52]){box(x,32,2,11,wood);for(let y=33;y<42;y+=3)box(x,y,2,1,edge);}box(12,46,6,5,wood);box(13,46,4,2,'#a4b5a4');box(14,48,3,1,'#e1c68d');}
 if(tier>=2){
  box(18,27,28,3,ink);box(19,27,26,1,roof);box(20,29,24,2,wood);box(21,30,1,4,edge);box(42,30,1,4,edge);
  for(const x of[13,45]){box(x-1,45,10,4,wood);box(x,45,8,1,edge);for(let i=0;i<3;i++){box(x+i*3,42,2,3,'#769363');box(x+i*3,41,2,2,i%2?'#dfb276':'#c7928e');box(x+i*3,41,1,1,light);}}
 }
 if(tier>=3){box(48,8,6,11,ink);box(49,8,4,11,wood);for(let y=9;y<18;y+=4)box(49,y,3,1,edge);box(47,7,8,2,edge);for(const x of[6,56]){box(x,27,2,26,wood);box(x,28,1,23,edge);}box(4,52,56,2,wood);box(5,52,54,1,edge);for(const x of[8,46]){box(x,48,10,2,edge);box(x+1,49,1,4,wood);box(x+7,49,1,4,wood);}}
 if(tier>=4){for(let y=9;y<18;y++){const span=Math.min(10,y-7);box(32-span,y,span*2,1,wood);box(33-span,y,span*2-2,1,roof);}box(24,17,16,2,ink);box(26,18,12,8,wood);box(28,19,8,5,night?'#ecd28a':'#b4d2cb');box(31,19,1,5,wood);box(28,21,8,1,wood);box(25,25,14,1,edge);}
 if(tier>=5){box(31,0,2,5,wood);box(30,1,4,2,light);box(31,0,2,4,light);for(const x of[11,51]){box(x,29,3,4,ink);box(x+1,30,1,2,'#e0be77');}box(28,19,8,5,night?'#f6da9b':'#b4d2cb');box(31,19,2,5,light);box(29,21,6,1,light);for(const x of[11,51]){box(x,35,1,9,'#648768');for(let y=35;y<44;y+=4)box(x-1,y,3,2,'#91ac79');}}
 if(!front){box(26,51,12,1,'#ac9975');box(28,49,8,1,'#bdac86');}
 for(let y=29;y<51;y+=6)for(const x of[11,47]){box(x,y,5,1,edge);box(x+2,y+2,3,1,wood);}
 for(const x of[10,52]){box(x,29,1,1,light);box(x,47,1,1,'#655b45');}
 for(let y=11;y<24;y+=5){const span=Math.floor((y-5)*1.35);for(let x=34-span;x<30+span;x+=7){shingle(x,y,3,1,roof);shingle(x+1,y+1,2,1,edge);}}
 if(tier>=1){box(11,49,5,3,wood);box(11,49,5,1,edge);box(13,45,1,4,'#718b61');box(11,46,4,2,'#a4b77b');box(12,44,3,2,'#d9a397');}
 if(tier>=2)for(const x of[13,45]){box(x,48,1,1,'#695a42');box(x+2,48,5,1,'#bc9970');}
 return grid;
}
