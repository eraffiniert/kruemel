import { paintSurfaces } from './surface-art.ts';
import { gardenGrid } from './garden-art.ts';
import { utilityRoomGrid } from './household-art.ts';
import { ROOM_HEIGHT, ROOM_WIDTH } from '../core/house.ts';
import type { HouseState, HouseZone } from './types.ts';
import type { PixelGrid } from './pixels.ts';

/** Architecture gets more space; furniture keeps its own unscaled pixel dimensions. */
export function expandedZoneGrid(house:HouseState,zone:Exclude<HouseZone,'home'>,night:boolean,doors=true):PixelGrid{
 if(zone==='garden')return gardenGrid(house,night,doors);
 if(zone==='kitchen'||zone==='bathroom')return utilityRoomGrid(house,zone,night,doors);
 const w=ROOM_WIDTH,h=ROOM_HEIGHT,grid:PixelGrid=Array.from({length:h},()=>Array(w).fill(null));
 const ink='#473f3b',wood='#aa7f58',edge='#d8b67e',cream='#f1e1b3';
 const box=(x:number,y:number,width:number,height:number,color:string)=>{for(let yy=Math.round(y);yy<Math.round(y+height);yy++)for(let xx=Math.round(x);xx<Math.round(x+width);xx++)if(grid[yy]&&xx>=0&&xx<w)grid[yy][xx]=color;};
 const frame=(x:number,y:number,width:number,height:number,color:string)=>{box(x,y,width,height,ink);box(x+1,y+1,width-2,height-2,color);};
 const floor=house.floor==='stone'?(night?'#858b86':'#b1b5a3'):house.floor==='walnut'?(night?'#8f7661':'#b68c66'):(night?'#a48c71':'#d0aa79');
 const boards=(top:number)=>{box(3,top,w-6,h-top-5,floor);for(let y=top+8;y<h-5;y+=8){box(3,y,w-6,1,night?'#826f5d':'#af895e');for(let x=y%16?20:39;x<w-7;x+=38){box(x,y-7,1,7,night?'#99816a':'#be976d');box(x+8,y-4,4,1,night?'#af987b':'#dbb68a');}}box(3,top,w-6,1,edge);};
 const lamps:number[]=[];
 if(zone==='attic'){
  for(let y=2;y<94;y++){const inset=Math.max(3,60-y*.63);box(inset,y,w-inset*2,1,(y%9===0?'#b19370':'#d4b792'));}
  for(let y=13;y<90;y+=9)for(let x=51+(y%4)*4;x<w-45;x+=31){if(grid[y]?.[x]){box(x,y-5,1,5,night?'#887664':'#bd9b77');box(x+5,y-2,3,1,night?'#af957c':'#e3c59f');}}
  for(let y=5;y<91;y++){const x=57-y*.59;box(x,y,4,2,wood);box(x+1,y,1,2,edge);box(w-x-4,y,4,2,wood);box(w-x-3,y,1,2,edge);}
  box(w/2-4,3,8,91,wood);box(w/2-2,6,2,82,edge);box(17,82,w-34,4,wood);box(20,82,w-40,1,'#ead0a4');
  boards(94);
  const wx=153;frame(wx,30,39,34,wood);frame(wx+3,33,33,27,night?'#34455c':'#b4d6ce');box(wx+18,33,2,27,wood);box(wx+3,46,33,2,wood);box(wx-1,61,41,3,wood);box(wx,61,39,1,edge);box(wx+5,36,2,8,'#dce7d5');
  if(night){box(wx+27,36,4,4,cream);box(wx+29,34,4,4,'#34455c');box(wx+9,53,1,1,cream);}else{box(wx+26,36,5,5,'#edcf85');box(wx+4,55,31,4,'#9eb583');}
  // An open floor hatch gives the descending ladder a visible destination.
  frame(10,107,32,28,wood);frame(13,110,26,21,'#514a41');box(13,110,26,2,'#302f2b');
  for(const x of[17,33]){box(x,105,3,31,wood);box(x+1,106,1,28,edge);}for(let y=111;y<134;y+=7){box(20,y,13,2,wood);box(20,y,13,1,edge);}box(9,134,34,2,edge);
  for(const f of house.furniture)if(f.kind==='lamp'||f.kind==='fireplace')lamps.push(f.x);
 }
 box(0,h-5,w,5,ink);box(2,h-5,w-4,2,edge);return paintSurfaces(grid,house,zone);
}
