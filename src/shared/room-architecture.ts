import { utilityRoomGrid } from './household-art.ts';
import { ROOM_HEIGHT, ROOM_WIDTH } from '../core/house.ts';
import type { HouseState, HouseZone } from './types.ts';
import type { PixelGrid } from './pixels.ts';

/** Architecture gets more space; furniture keeps its own unscaled pixel dimensions. */
export function expandedZoneGrid(house:HouseState,zone:Exclude<HouseZone,'home'>,night:boolean):PixelGrid{
 if(zone==='kitchen'||zone==='bathroom')return utilityRoomGrid(house,zone,night);
 const w=ROOM_WIDTH,h=ROOM_HEIGHT,grid:PixelGrid=Array.from({length:h},()=>Array(w).fill(null));
 const ink='#473f3b',wood='#aa7f58',edge='#d8b67e',cream='#f1e1b3';
 const box=(x:number,y:number,width:number,height:number,color:string)=>{for(let yy=Math.round(y);yy<Math.round(y+height);yy++)for(let xx=Math.round(x);xx<Math.round(x+width);xx++)if(grid[yy]&&xx>=0&&xx<w)grid[yy][xx]=color;};
 const frame=(x:number,y:number,width:number,height:number,color:string)=>{box(x,y,width,height,ink);box(x+1,y+1,width-2,height-2,color);};
 const floor=house.floor==='stone'?(night?'#858b86':'#b1b5a3'):house.floor==='walnut'?(night?'#8f7661':'#b68c66'):(night?'#a48c71':'#d0aa79');
 const boards=(top:number)=>{box(3,top,w-6,h-top-5,floor);for(let y=top+8;y<h-5;y+=8){box(3,y,w-6,1,night?'#826f5d':'#af895e');for(let x=y%16?20:39;x<w-7;x+=38){box(x,y-7,1,7,night?'#99816a':'#be976d');box(x+8,y-4,4,1,night?'#af987b':'#dbb68a');}}box(3,top,w-6,1,edge);};
 const lamps:number[]=[];
 if(zone==='attic'){
  for(let y=2;y<94;y++){const inset=Math.max(3,60-y*.63);box(inset,y,w-inset*2,1,night?(y%9===0?'#766a5e':'#998875'):(y%9===0?'#b19370':'#d4b792'));}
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
 }else{
  const sky=night?'#34465d':'#bdded3';box(0,3,w,h-8,sky);box(3,83,w-6,54,night?'#7b906f':'#adc58a');
  for(let x=34;x<w;x+=19){box(x,73+x%7,24,24,night?'#657f69':'#8aab78');box(x+4,69+x%7,15,7,night?'#789373':'#a1be87');box(x+6,78+x%7,3,2,night?'#91a47d':'#c0d69a');}
  for(let x=6;x<w-4;x+=14){box(x,75,5,35,'#c6a77d');box(x+1,72,3,4,'#e2c799');box(x+1,77,1,31,'#e9d0a3');box(x+4,77,1,31,'#ac8b67');box(x+2,92,1,1,ink);}
  for(const y of[88,104]){box(3,y,w-6,3,wood);box(3,y,w-6,1,edge);}
  boards(115);
  const posts=[37,w-28];for(const x of posts){box(x,9,4,126,wood);box(x+1,10,1,122,edge);frame(x-2,132,8,6,wood);}box(34,7,w-57,5,ink);box(35,7,w-59,1,edge);
  for(let x=41;x<w-30;x+=10){box(x,12,6,4,night?'#789271':'#86a96e');box(x+3,15,5,5,'#94ac79');box(x+4,20,3,3,night?'#a9bd88':'#bfd493');box(x,13,2,1,'#bed49a');}
  for(const x of[65,109,153,197]){box(x,22,1,8,ink);frame(x-4,30,9,10,night&&house.lights!=='off'?'#edcd83':'#9ba993');box(x-2,32,2,6,night&&house.lights!=='off'?'#fff0b7':'#c5ceb5');box(x-4,29,9,2,wood);lamps.push(x);}
  box(w-56,22,12,12,night?'#eddfaa':'#edce82');if(night){box(w-51,19,11,11,sky);for(const[x,y]of[[79,49],[129,31],[177,62]])box(x,y,1,1,cream);}
  // The garden door sits in a complete little facade, on the patio.
  box(0,38,35,101,night?'#c7b28f':'#e7cd9d');for(let y=42;y<137;y+=7){box(0,y,34,1,'#b89b75');box(0,y+1,34,1,'#ddc59a');}box(33,38,3,101,wood);box(0,37,37,4,wood);box(0,37,36,1,edge);
  frame(6,77,25,58,wood);frame(9,80,19,51,night?'#9e835f':'#c9a977');frame(12,84,13,17,sky);box(18,85,1,15,wood);box(13,92,11,1,wood);box(26,109,1,4,edge);box(6,132,26,3,'#755b42');box(7,132,24,1,edge);
  for(const[x,y]of[[44,112],[235,116]]){frame(x,y,13,16,'#b17e58');box(x+2,y+2,9,1,'#dbb183');box(x+5,y-13,2,14,'#92a777');box(x,y-8,7,4,'#abc28b');box(x+6,y-12,7,4,'#83a171');for(const dx of[1,6,10]){box(x+dx,y-17,3,3,'#d9a497');box(x+dx+1,y-16,1,1,edge);}}
 }
 if(night&&house.lights!=='off')for(const x of lamps)for(let y=zone==='garden'?40:86;y<h-5;y++){
  const spread=6+(y-(zone==='garden'?40:86))*.27;
  for(let xx=Math.round(x-spread);xx<x+spread;xx++){const c=grid[y]?.[xx];if(!c)continue;const a=.12*Math.max(0,1-Math.abs(xx-x)/spread),rgb=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));grid[y][xx]='#'+rgb.map((v,i)=>Math.round(v*(1-a)+[255,215,150][i]*a).toString(16).padStart(2,'0')).join('');}
 }
 box(0,h-5,w,5,ink);box(2,h-5,w-4,2,edge);return grid;
}
