import type { FurnitureKind, HouseState, HouseZone } from './types.ts';
import type { PixelGrid } from './pixels.ts';
import { furnitureInfo, ROOM_WIDTH as W, ROOM_HEIGHT as H } from '../core/house.ts';
function painter(w:number,h:number){
 const grid:PixelGrid=Array.from({length:h},()=>Array(w).fill(null));
 const box=(x:number,y:number,width:number,height:number,color:string)=>{for(let yy=Math.round(y);yy<Math.round(y+height);yy++)for(let xx=Math.round(x);xx<Math.round(x+width);xx++)if(grid[yy]&&xx>=0&&xx<w)grid[yy][xx]=color;};
 const frame=(x:number,y:number,width:number,height:number,color:string,ink='#4e4941')=>{box(x,y,width,height,ink);box(x+1,y+1,width-2,height-2,color);};
 return{grid,box,frame};
}
export function householdGrid(kind:FurnitureKind,design:string,variant:number,phase:number,style:HouseState['furnitureStyle']):PixelGrid|null{
 if(!['fridge','counter','stove','sink','toilet','mirror','bath','towel'].includes(kind))return null;
 const info=furnitureInfo(kind,design),w=info.width,h=info.height,{grid,box,frame}=painter(w,h),ink='#4e4941';
 const enamel=['#c7d5bd','#c8d8d9','#dfbbae'][variant%3],light='#f4ebd4',wood=style==='scandi'?'#c7b28c':style==='forest'?'#779076':'#ac805d',edge=style==='arcade'?'#c1b8cf':'#d8b68b';
 const feet=()=>{box(3,h-3,3,3,ink);box(w-6,h-3,3,3,ink);};
 if(kind==='fridge'){
  frame(1,1,w-2,h-4,enamel);box(3,2,w-6,2,light);box(3,h-6,w-6,1,'#93a28f');box(3,14,w-6,1,ink);box(4,4,1,h-12,'#e3e6cf');
  for(const y of[8,21]){box(w-7,y,2,7,ink);box(w-6,y,1,6,edge);}frame(6,22,7,9,'#e8ddbc');box(7,23,5,1,'#dcad87');box(8,26,3,1,'#94ac89');box(7,30,3,1,'#b8c5ad');feet();
 }else if(kind==='counter'){
  frame(0,4,w,h-7,wood);frame(0,2,w,5,'#ddd8bd');box(1,2,w-2,1,light);frame(3,10,w/2-5,h-15,edge);frame(w/2+1,10,w/2-4,h-15,edge);box(w/2-6,12,2,2,ink);box(w/2+4,12,2,2,ink);box(4,7,w-8,1,'#c5a47d');feet();
  frame(w-13,0,9,4,'#789572');box(w-11,0,5,1,'#bbcca2');
 }else if(kind==='stove'){
  frame(1,3,w-2,h-6,enamel);frame(0,0,w,7,'#b1b5a2');for(const x of[5,w-9]){frame(x,1,5,4,'#3e423f');box(x+1,2,3,1,'#797c6b');}frame(4,12,w-8,h-19,'#555a51');box(6,14,w-12,2,'#899384');box(5,10,w-10,1,light);for(const x of[5,10,w-7]){box(x,8,2,2,ink);box(x,8,1,1,edge);}feet();
 }else if(kind==='sink'){
  frame(2,12,w-4,h-15,wood);frame(0,8,w,8,light);frame(4,9,w-8,5,'#8da8a7');box(6,10,w-12,1,'#c5dad0');box(w/2+3,2,2,8,'#697e7b');box(w/2-2,1,7,2,'#97aaa3');box(w/2-3,3,2,3,'#a9bbb0');box(w/2-2,12,2,1,ink);box(w/2,20,2,2,edge);feet();
 }else if(kind==='toilet'){
  frame(3,1,w-8,12,enamel);box(5,2,w-12,2,light);box(w-9,4,3,2,'#b5a678');frame(1,13,w-2,8,light);frame(5,14,w-10,4,'#8faaa5');box(7,15,w-14,2,'#586e70');box(5,21,w-10,5,enamel);box(3,h-3,w-6,3,light);box(7,22,2,3,light);
 }else if(kind==='mirror'){
  const pad=design==='round'?3:1;frame(pad,1,w-pad*2,h-3,wood);frame(pad+2,3,w-pad*2-4,h-7,'#8caeae');box(pad+4,5,2,h-12,'#c9ddd2');box(pad+7,5,1,5,'#deead9');box(w-pad-5,8,1,h-17,'#b2ceca');box(1,h-2,w-2,2,edge);
 }else if(kind==='bath'){
  if(design==='shower'){
   frame(1,0,w-2,h-3,'#c0d1c4');frame(4,4,w-8,h-11,'#8faeac');box(w/2,3,2,14,'#617f7d');box(w/2-5,14,11,2,light);box(w/2+7,24,1,5,edge);box(3,h-6,w-6,3,light);for(let y=18;y<h-9;y+=6)box(8+(phase%3),y,1,2,'#c7e0d5');
  }else{
   frame(2,8,w-4,15,enamel);frame(0,6,w,7,light);frame(4,7,w-8,4,'#83b6bd');for(let x=7;x<w-5;x+=7){box(x,7,4,2,'#e9eee0');box(x+1,6,2,1,light);}box(5,22,4,5,ink);box(w-9,22,4,5,ink);box(w-7,1,2,7,'#849e99');box(w-12,0,7,2,edge);box(4,16,w-8,1,'#e1dfc6');
  }
 }else{
  frame(1,1,w-2,4,wood);box(3,5,2,4,ink);box(w-5,5,2,4,ink);frame(4,4,w-8,h-6,enamel);box(6,5,2,h-9,light);box(5,h-7,w-10,2,'#91a99b');for(let x=6;x<w-6;x+=3)box(x,h-3,1,2,edge);
 }
 return grid;
}
function door(box:ReturnType<typeof painter>['box'],frame:ReturnType<typeof painter>['frame'],x:number,icon:'pot'|'bath'|'home'){
 frame(x,38,25,54,'#997657');box(x+1,39,23,2,'#dfc496');frame(x+3,42,19,46,'#bfa27a');box(x+4,44,1,40,'#e5cda0');frame(x+6,46,13,13,'#d9d8b3');box(x+18,65,2,3,'#efd08a');frame(x+6,67,11,16,'#af8c64');box(x+6,68,10,1,'#d5b88b');box(x-1,90,27,3,'#d8ba89');
 if(icon==='pot'){box(x+9,51,7,5,'#758f79');box(x+8,50,9,1,'#9caf8a');box(x+11,48,3,1,'#758f79');}
 else if(icon==='bath'){box(x+8,52,10,4,'#799c9d');box(x+10,49,1,3,'#799c9d');box(x+12,48,2,1,'#799c9d');}
 else{box(x+9,51,8,5,'#8b9c77');box(x+11,49,4,2,'#8b9c77');}
}
export function decorateHome(grid:PixelGrid){const p=painter(W,H);p.grid.forEach((row,y)=>row.forEach((_,x)=>row[x]=grid[y][x]));door(p.box,p.frame,83,'pot');door(p.box,p.frame,128,'bath');return p.grid;}
export function utilityRoomGrid(house:HouseState,zone:'kitchen'|'bathroom',night:boolean){
 const{grid,box,frame}=painter(W,H),bath=zone==='bathroom',wall=bath?'#c5d9cd':house.wallpaper==='sage'?'#d3d8af':'#eee0bc';
 box(0,20,W,H-20,'#4d4b41');box(3,24,W-6,H-29,wall);
 for(let y=31;y<91;y+=11)for(let x=5;x<W-5;x+=14){box(x,y,13,1,bath?'#a1bcb3':'#d6c8a5');box(x,y,1,10,bath?'#b1c9bd':'#e1d1ad');if((x+y)%3===0)box(x+4,y+4,2,2,'#eff1d5');}
 box(3,92,W-6,47,bath?'#9fb5ab':'#c2a47d');for(let y=94;y<138;y+=9)for(let x=4;x<W-5;x+=15){box(x,y,14,1,bath?'#809b94':'#a18669');box(x,y,1,8,bath?'#b5c7ba':'#dbc09a');box(x+3,y+2,8,1,bath?'#afc2b7':'#d0b58e');}
 box(2,89,W-4,4,'#9b876a');box(3,89,W-6,1,'#e5cda1');box(0,20,W,4,'#826b54');box(3,21,W-6,1,'#dfc398');door(box,frame,6,'home');
 frame(180,36,40,35,'#b28d63');frame(183,39,34,27,night?'#34455b':'#bad4c5');box(199,39,2,27,'#ad8b65');box(183,52,34,2,'#ad8b65');box(180,69,40,3,'#d7b687');
 if(bath){box(176,34,3,37,'#b8c5b6');box(219,34,3,37,'#b8c5b6');for(const x of[177,220]){box(x,36,1,31,'#e1e5cc');}}
 else{box(176,34,6,34,'#cfa796');box(218,34,6,34,'#cfa796');box(177,35,1,30,'#e4c7aa');box(219,35,1,30,'#e4c7aa');}
 box(0,H-5,W,5,'#4d4b41');box(2,H-5,W-4,2,'#d5b78a');return grid;
}
export const windowPanes=(zone:HouseZone)=>zone==='home'?[{x:177,y:40,width:14,height:13},{x:193,y:40,width:13,height:13},{x:177,y:55,width:14,height:12},{x:193,y:55,width:13,height:12}]:zone==='attic'?[{x:156,y:33,width:14,height:13},{x:173,y:33,width:15,height:13},{x:156,y:48,width:14,height:12},{x:173,y:48,width:15,height:12}]:zone==='garden'?[]:[{x:183,y:39,width:16,height:13},{x:201,y:39,width:16,height:13},{x:183,y:54,width:16,height:12},{x:201,y:54,width:16,height:12}];
