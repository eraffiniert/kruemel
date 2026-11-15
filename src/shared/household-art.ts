import { paintSurfaces } from './surface-art.ts';
import { paintDoors } from './door-art.ts';
import { roomBounds } from '../core/room-layout.ts';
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
   frame(2,8,w-4,15,enamel);frame(0,6,w,7,light);frame(4,7,w-8,4,'#83b6bd');if(phase>0)for(let x=7;x<w-5;x+=7){box(x,7,4,2,'#e9eee0');box(x+1,6,2,1,light);}box(5,22,4,5,ink);box(w-9,22,4,5,ink);box(w-7,1,2,7,'#849e99');box(w-12,0,7,2,edge);box(4,16,w-8,1,'#e1dfc6');
  }
 }else{
  frame(1,1,w-2,4,wood);box(3,5,2,4,ink);box(w-5,5,2,4,ink);frame(4,4,w-8,h-6,enamel);box(6,5,2,h-9,light);box(5,h-7,w-10,2,'#91a99b');for(let x=6;x<w-6;x+=3)box(x,h-3,1,2,edge);
 }
 // Alternate constructions have their own silhouettes and hardware.
 const clear=()=>grid.forEach(row=>row.fill(null));
 const oval=(cx:number,cy:number,rx:number,ry:number,c:string)=>{for(let yy=Math.floor(cy-ry);yy<=cy+ry;yy++)for(let xx=Math.floor(cx-rx);xx<=cx+rx;xx++)if(((xx-cx)/rx)**2+((yy-cy)/ry)**2<=1)box(xx,yy,1,1,c);};
 if(kind==='fridge'&&design==='retro'){
  clear();frame(2,4,w-4,h-7,ink);box(4,2,w-8,2,ink);box(6,1,w-12,1,ink);box(3,6,w-6,h-11,enamel);box(5,3,w-10,3,enamel);box(6,3,w-12,1,light);box(4,7,1,h-15,'#e5e7cc');box(4,15,w-8,2,'#9aaa96');box(5,15,w-10,1,light);box(w-11,9,7,2,'#9d8c6d');box(w-10,9,5,1,'#efdbb1');box(w-11,23,7,2,'#9d8c6d');box(w-10,23,5,1,'#efdbb1');box(10,5,7,2,'#92a790');box(12,5,3,1,light);box(5,h-6,w-10,2,'#8c9b8a');feet();
 }else if(kind==='counter'&&design==='island'){
  clear();frame(1,3,w-2,5,'#e6dbc0');box(2,3,w-4,1,light);frame(4,8,w-8,h-11,wood);for(const xx of[6,w/2+1]){frame(xx,10,w/2-8,5,edge);box(xx+4,11,5,1,ink);frame(xx,16,w/2-8,h-20,edge);}box(3,h-4,w-6,2,ink);for(const xx of[4,w-7])box(xx,h-3,3,3,ink);box(8,0,13,3,'#bca37a');box(9,0,11,1,'#ead8ad');box(w-12,0,5,3,'#91a883');box(w-11,0,2,1,'#bfcf9d');
 }else if(kind==='stove'&&design==='hearth'){
  frame(1,0,w-2,6,wood);box(3,1,w-6,1,edge);for(const xx of[4,9,w-10,w-5]){box(xx,8,2,3,'#7b6c51');box(xx,8,1,1,'#ead2a2');}frame(4,14,w-8,h-20,'#6b6857');frame(6,16,w-12,h-24,'#81917b');box(7,17,w-14,1,'#b4c3a4');box(8,12,w-16,2,edge);box(4,h-7,w-8,1,'#d5bd8a');
 }else if(kind==='sink'&&design==='basin'){
  clear();box(w/2-2,12,4,h-14,wood);box(w/2-5,h-3,10,3,edge);oval(w/2,11,w/2-1,6,ink);oval(w/2,10,w/2-2,4,light);oval(w/2,9,w/2-4,2,'#93b1ac');box(w/2+4,1,2,8,'#809b91');box(w/2-1,0,7,2,edge);box(w/2-2,2,2,3,'#a9c1b1');box(5,10,4,1,'#e9f0d9');
 }else if(kind==='toilet'&&design==='vintage'){
  clear();frame(3,1,w-6,8,wood);frame(5,3,w-10,4,enamel);box(6,3,w-12,1,light);box(w-5,6,1,12,edge);box(w-6,15,3,2,edge);box(w/2-1,9,2,7,'#9ba798');oval(w/2,20,w/2-2,6,ink);oval(w/2,19,w/2-3,4,light);oval(w/2,18,w/2-6,2,'#8eaaa1');box(w/2-4,23,8,7,enamel);box(w/2-2,24,2,5,light);box(5,h-3,w-10,3,light);
 }else if(kind==='mirror'&&design==='round'){
  clear();oval(w/2,h/2-1,w/2-1,h/2-2,ink);oval(w/2,h/2-1,w/2-2,h/2-3,edge);oval(w/2,h/2-1,w/2-4,h/2-5,'#8caeae');box(7,6,2,10,'#dce6ce');box(9,5,1,5,'#edf0d7');box(w-8,11,1,6,'#b4d1c5');box(w/2-3,h-3,6,2,wood);
 }else if(kind==='towel'&&design==='rack'){
  clear();for(const xx of[2,w-4]){box(xx,1,2,h-1,wood);box(xx,1,1,h-2,edge);}for(const yy of[5,14,h-2]){frame(0,yy,w,3,wood);box(1,yy,w-2,1,edge);}for(const xx of[5,12,19]){oval(xx,3,3,3,enamel);box(xx-1,2,2,2,light);}frame(7,9,11,h-10,enamel);box(8,10,2,h-13,light);box(8,h-5,9,2,'#91a99b');for(let xx=8;xx<18;xx+=3)box(xx,h-2,1,2,edge);
 }
 if(kind==='sink'&&design==='vanity'){
  clear();frame(1,14,w-2,h-17,wood);frame(0,10,w,6,light);frame(4,11,17,4,'#8eaaa6');box(10,4,2,8,'#7e9891');box(9,3,7,2,edge);box(16,5,2,2,'#c5d7c7');frame(w-10,4,7,7,enamel);for(const xx of[w-8,w-5]){box(xx,0,1,6,xx===w-8?'#8aaeb0':'#c58e7c');box(xx-1,0,3,2,light);}frame(4,18,w-8,6,edge);box(w/2-2,20,4,1,ink);feet();
 }else if(kind==='counter'&&design==='wall-cabinet'){
  clear();frame(0,0,w,h,wood);frame(3,3,w-6,h-7,edge);frame(5,5,w-10,h-11,'#677463');for(let i=0;i<3;i++){frame(7+i*6,9,4,9,['#c3b58a','#a6bbb0','#d0a082'][i]);box(7+i*6,8,4,2,light);}box(3,h-5,w-6,2,wood);box(w-6,12,2,3,ink);box(2,1,w-4,1,light);
 }else if(kind==='mirror'&&design==='medicine'){
  clear();frame(1,0,w-2,h-2,wood);frame(4,3,w-8,h-8,'#9eb8b1');box(6,5,2,h-13,'#e2e9d4');box(9,5,1,7,light);box(w-7,14,2,4,ink);frame(0,h-3,w,3,edge);box(6,h-6,4,3,enamel);box(w-11,h-7,3,4,'#c6ac82');
 }else if(kind==='bath'&&design==='clawfoot'){
  clear();oval(w/2,15,w/2-2,9,ink);oval(w/2,14,w/2-3,8,enamel);oval(w/2,10,w/2-1,4,light);oval(w/2,10,w/2-4,2,'#a5c6c3');for(const xx of[5,w-9]){box(xx,22,3,6,edge);box(xx-1,27,5,2,ink);box(xx,27,3,1,edge);}box(w-9,1,2,8,'#91a79c');box(w-15,0,8,2,edge);box(7,17,w-14,1,light);
 }
 if(kind==='toilet'){
  const row=design==='vintage'?18:15,p=Math.min(1,phase/8),cover=Math.max(1,Math.round((1-p)*(w-9))),y=row-Math.round(p*8);
  if(p<1){frame(Math.round(w/2-cover/2),y,cover,3,light);box(Math.round(w/2-cover/2)+1,y+1,Math.max(1,cover-2),1,enamel);}else{frame(Math.round(w/2-4),row-9,9,6,light);box(Math.round(w/2-3),row-8,7,3,enamel);}
 }
 // Empty basins at rest; moving water and foam are separate bounded scene effects.
 if(kind==='bath'&&design!=='shower'&&phase===0){const row=design==='clawfoot'?10:9;box(5,row,w-10,2,'#d7e0cf');}
 if(kind==='stove'&&phase>0){for(const xx of[5,w-9]){box(xx,2,5,1,phase%2?'#cf9866':'#e6b67c');box(xx+1,3,3,1,'#f3d6a2');}box(7,16,w-14,2,phase%2?'#ad885b':'#bd9b66');}
 return grid;
}
export function utilityRoomGrid(house:HouseState,zone:'kitchen'|'bathroom',night:boolean,doors=true){
 const {grid,box,frame}=painter(W,H),b=roomBounds(zone),bath=zone==='bathroom',x=b.x,r=b.x+b.width,top=b.y;
 const wall=bath?'#d9e3d1':house.wallpaper==='sage'?'#d8dfb7':house.wallpaper==='night'?'#c3d0d4':'#f0e1bc';
 frame(x,top,b.width,b.height,'#b49a77');box(x+3,top+5,b.width-6,61,wall);
 for(let yy=top+9;yy<99;yy+=10)for(let xx=x+4;xx<r-5;xx+=13){box(xx,yy,12,1,bath?'#aec4b5':'#d9cba6');box(xx,yy,1,9,bath?'#c3d4c0':'#e7d8b5');if((xx+yy)%5===0){box(xx+4,yy+3,3,2,bath?'#9eb9aa':'#d2b58f');box(xx+5,yy+3,1,1,'#f6edcf');}}
 box(x+3,100,b.width-6,39,bath?'#b1c7bd':'#d1b085');
 for(let yy=102;yy<138;yy+=9)for(let xx=x+4;xx<r-4;xx+=14){box(xx,yy,13,1,bath?'#8aa79d':'#ae8b67');box(xx,yy,1,8,bath?'#c8d5c4':'#e1c79d');box(xx+3,yy+2,7,1,bath?'#c1d2c3':'#dcbf95');if(bath&&(xx+yy)%4===0)box(xx+5,yy+4,3,2,'#a0bdb2');}
 box(x+2,97,b.width-4,4,'#9f896a');box(x+3,97,b.width-6,1,'#ead3a6');box(x,top,b.width,5,'#786650');box(x+2,top+1,b.width-4,1,'#e0c395');

 const wx=r-54;frame(wx,top+10,38,33,'#a88764');frame(wx+3,top+13,32,25,night?'#34455b':'#b8d9cf');box(wx+18,top+13,2,25,'#ad8b65');box(wx+3,top+24,32,2,'#ad8b65');box(wx-1,top+41,40,3,'#dbbc8d');box(wx,top+41,38,1,'#f1d8a8');
 if(night){box(wx+25,top+16,4,4,'#e8dbac');box(wx+27,top+14,4,4,'#34455b');box(wx+8,top+31,1,1,'#e8dbac');}
 for(const cx of[wx-3,wx+35]){box(cx,top+9,5,31,bath?'#c5d7c5':'#c39b87');box(cx+1,top+10,1,26,bath?'#eff0d9':'#ebc9a4');box(cx,top+32,5,2,'#d7be94');}
 if(!bath){box(x+51,top+9,45,3,'#997553');box(x+52,top+9,43,1,'#ddbc8c');for(let i=0;i<4;i++){box(x+57+i*9,top+13,1,3,'#715d48');box(x+55+i*9,top+16,5,5,['#879f83','#c29376','#b4c5af','#d1b278'][i]);box(x+56+i*9,top+16,3,1,'#ead9b5');}}
 else{box(x+56,top+10,32,2,'#a7baac');for(const cx of[x+61,x+76]){box(cx,top+12,7,17,'#f0e6cb');box(cx+1,top+13,1,14,'#d5d0b5');box(cx,top+25,7,2,'#a1b8a8');}}
 for(const xx of[x,r-4]){box(xx,top,4,b.height,'#786650');box(xx+1,top+4,1,b.height-10,'#d9bd93');}box(x,H-5,b.width,5,'#4d4b41');box(x+2,H-5,b.width-4,2,'#ddbd8e');box(x+3,H-2,b.width-6,1,'#957858');for(let yy=0;yy<H;yy++)for(let xx=0;xx<W;xx++)if(xx<x||xx>=r||yy<top)grid[yy][xx]=null;paintSurfaces(grid,house,zone);return doors?paintDoors(grid,zone,night):grid;
}
export const windowPanes=(zone:HouseZone)=>zone==='home'?[{x:177,y:40,width:14,height:13},{x:193,y:40,width:13,height:13},{x:177,y:55,width:14,height:12},{x:193,y:55,width:13,height:12}]:zone==='attic'?[{x:156,y:33,width:14,height:13},{x:173,y:33,width:15,height:13},{x:156,y:48,width:14,height:12},{x:173,y:48,width:15,height:12}]:zone==='garden'?[]:(()=>{const b=roomBounds(zone),x=b.x+b.width-51,y=b.y+13;return[{x,y,width:15,height:11},{x:x+17,y,width:15,height:11},{x,y:y+13,width:15,height:12},{x:x+17,y:y+13,width:15,height:12}];})();
