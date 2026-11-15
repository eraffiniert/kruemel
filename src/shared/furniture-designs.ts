import { furnitureInfo } from '../core/house.ts';
import type { FurnitureKind, HouseState } from './types.ts';
import type { PixelGrid } from './pixels.ts';
/** Original alternate constructions; dimensions and interactions come from the catalog. */
export function alternateFurniture(kind:FurnitureKind,design:string,variant:number,tick:number,lit:boolean,style:HouseState['furnitureStyle']):PixelGrid{
  const{width:w,height:h}=furnitureInfo(kind,design),grid:PixelGrid=Array.from({length:h},()=>Array(w).fill(null));
  const ink='#493f38',wood='#aa7750',light='#d9aa73',shade='#78543f',cloth=['#8da9b0','#bb8b86','#9aac7b'][variant%3],soft=['#bfd2ce','#e5b7a1','#c7d5a3'][variant%3];
  const box=(x:number,y:number,ww:number,hh:number,c:string)=>{for(let yy=Math.round(y);yy<Math.round(y+hh);yy++)for(let xx=Math.round(x);xx<Math.round(x+ww);xx++)if(grid[yy]&&xx>=0&&xx<w)grid[yy][xx]=c;};
  const frame=(x:number,y:number,ww:number,hh:number,c:string,b=ink)=>{box(x,y,ww,hh,b);box(x+1,y+1,ww-2,hh-2,c);};
  const oval=(cx:number,cy:number,rx:number,ry:number,c:string)=>{for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)box(x,y,1,1,c);};
  const legs=(top:number)=>{for(const x of[3,w-6]){box(x,top,3,h-top,shade);box(x,top,1,h-top-1,light);}};
  if(kind==='record-player'){
    legs(h-5);frame(1,6,w-2,h-11,wood);frame(0,0,w,9,soft);frame(4,10,18,9,'#394941');oval(13,14,7,3,'#253c36');oval(13,14,2,1,light);box(25,10,2,9,light);box(26,18,6,1,shade);frame(25,21,9,4,cloth);for(let x=5;x<21;x+=3)box(x,23,1,3,shade);
  }else if(kind==='bed'){
    const top=design==='canopy'?22:5;legs(h-5);frame(0,top,w, h-top-4,wood);frame(3,top+2,11,9,'#f8eed7','#c5ac8b');box(4,top+3,8,2,'#fff9e7');
    box(14,top+1,w-16,h-top-6,cloth);box(14,top+1,w-16,3,soft);for(let x=17;x<w-4;x+=7)box(x,top+7,3,3,soft);
    if(design==='canopy'){box(1,2,3,h-3,ink);box(w-4,2,3,h-3,ink);frame(0,0,w,5,wood);box(3,5,6,19,soft);box(w-9,5,6,19,soft);box(5,6,1,13,cloth);box(w-7,6,1,13,cloth);box(4,22,5,2,'#d4b575');box(w-9,22,5,2,'#d4b575');box(7,5,w-14,1,'#f7e3b7');}
    else{box(0,top-2,2,h-top+2,ink);box(w-2,top-2,2,h-top+2,ink);box(2,h-7,w-4,2,light);}
  }else if(kind==='chair'){
    legs(h-8);frame(1,h-11,w-2,5,wood);box(3,h-10,w-6,2,soft);
    if(design==='bench'){frame(1,2,w-2,13,wood);box(3,4,w-6,2,light);for(let x=7;x<w-4;x+=6)box(x,7,1,6,shade);frame(0,13,w,5,cloth);box(2,14,w-4,1,soft);legs(18);box(2,21,w-4,1,shade);}
    else if(design==='rocker'){frame(4,1,w-8,16,wood);for(let x=7;x<w-5;x+=4)box(x,4,1,9,shade);box(0,15,6,3,wood);box(w-6,15,6,3,wood);for(let x=1;x<w-1;x++){const y=h-2-Math.round(((x-w/2)/(w/2))**2*3);box(x,y,1,2,shade);}}
    else{box(2,h-7,w-4,1,shade);box(3,h-11,w-6,1,light);}
  }else if(kind==='table'){
    legs(h-11);
    if(design==='tea-cart'){frame(1,8,w-2,4,wood);frame(2,20,w-4,3,wood);for(const x of[3,w-6])box(x,10,2,15,shade);oval(5,h-3,2,2,ink);oval(w-5,h-3,2,2,ink);frame(4,0,10,8,cloth);box(6,0,6,1,soft);box(14,3,3,3,wood);frame(19,4,5,4,'#f2e5c5');box(19,3,4,1,shade);}
    else if(design==='bistro'){oval(w/2,8,w/2-1,7,ink);oval(w/2,7,w/2-2,5,light);box(w/2-2,13,4,h-13,wood);box(5,h-2,w-10,2,shade);frame(8,3,6,5,soft);}
    else{frame(0,4,w,10,wood);for(let yy=0;yy<3;yy++)for(let xx=0;xx<6;xx++)box(5+xx*4,5+yy*2,4,2,(xx+yy)%2?'#f1dfb1':'#729179');box(8+tick%3*4,2,3,4,ink);box(23-tick%2*4,7,3,4,'#d6a06c');box(2,13,w-4,1,light);}
  }else if(kind==='bookshelf'){
    frame(0,0,w,h-1,wood);box(2,2,w-4,h-5,'#665340');const rows=design==='low'?2:4,step=design==='low'?9:11;
    for(let s=0;s<rows;s++){const y=3+s*step;for(let x=3;x<w-3;x+=4){const bh=5+(x+s)%3;box(x,y+step-bh-2,3,bh,['#99b594','#b88778','#c9aa71','#8da5b6'][(x+s+variant)%4]);box(x+1,y+step-bh-1,1,2,'#e7d8b7');}box(1,y+step-2,w-2,2,light);}box(2,h-2,w-4,2,shade);
  }else if(kind==='plant'){
    if(design==='flowers'){frame(1,h-9,w-2,9,'#b18b66');box(3,h-8,w-6,1,light);for(let x=5;x<w-3;x+=6){box(x,5,1,h-14,'#78945f');box(x-2,9,3,2,'#93ad78');oval(x,4+(x%3),3,3,['#d19a8a','#e4c785','#b3a9c2'][variant%3]);box(x,4+(x%3),1,1,'#f4df9d');}}
    else if(design==='cactus'){frame(3,h-7,w-6,7,'#b87f62');box(2,h-8,w-4,2,'#e3ae81');box(6,1,4,10,'#5c895d');box(2,5,4,4,'#6d9d68');box(2,3,2,5,'#8bb278');box(10,3,3,5,'#6d9d68');box(11,1,2,4,'#8bb278');box(7,2,1,7,'#b5cd8d');box(7,0,3,2,'#d5948f');}
    else{frame(6,h-7,w-12,7,'#839ba0');box(4,h-9,w-8,3,'#abc0b4');box(12,8,3,9,shade);box(10,8,3,4,wood);box(14,4,4,8,wood);oval(8,8,7,4,'#63855c');oval(19,5,7,4,'#70925f');oval(11,4,7,4,'#90ac72');box(7,4,8,1,'#b5c98d');}
  }else if(kind==='lamp'){
    if(design==='desk-lamp'){frame(3,h-4,w-6,4,wood);box(8,7,2,h-10,shade);box(8,6,6,2,ink);box(12,3,2,6,ink);frame(7,1,10,6,lit?'#f4d68e':cloth);box(7,6,9,2,lit?'#fff0b6':soft);}
    else{box(6,0,3,2,ink);frame(4,1,7,5,wood);frame(1,7,w-2,h-9,wood);box(3,9,w-6,h-13,lit?'#efcd82':'#b5c2ae');box(5,10,2,h-15,lit?'#fff0b6':'#e3ddbf');box(7,8,1,h-11,shade);box(0,6,w,3,shade);box(0,h-3,w,3,wood);}
  }else if(kind==='rug'){
    if(design==='round'){oval(w/2,h/2,w/2-1,h/2-1,cloth);oval(w/2,h/2,w/2-4,h/2-3,soft);oval(w/2,h/2,w/2-7,h/2-5,cloth);}
    else{frame(0,2,w,h-3,cloth);box(2,4,w-4,h-7,soft);for(let x=5;x<w-3;x+=5)box(x,5,1,h-8,cloth);box(1,0,3,h,cloth);box(2,2,1,h-4,soft);}
  }else if(kind==='sofa'){
    legs(h-4);frame(2,1,w-4,h-5,cloth);box(4,3,w-8,9,soft);frame(0,10,6,h-13,cloth);frame(w-6,10,6,h-13,cloth);box(7,13,w-14,h-18,soft);
    if(design==='chaise'){box(w-13,10,7,8,cloth);box(8,h-9,24,3,cloth);for(let x=10;x<30;x+=4)box(x,h-8,1,2,'#e7d2ad');}
    else{box(7,8,w-14,1,cloth);box(10,15,6,1,'#e7d2ad');box(3,h-7,w-6,2,shade);}
  }else if(kind==='desk'){
    if(design==='easel'){box(5,0,3,h,wood);box(w-8,0,3,h,wood);box(2,h-3,9,3,shade);box(w-11,h-3,9,3,shade);frame(3,4,w-6,26,light);frame(5,6,w-10,22,'#f6e9cb');box(7,20,w-14,6,'#9eae7d');box(10,10,6,5,'#e4be7b');box(15,13,6,7,'#91b3b6');if(tick%2)box(11,20,3,2,'#c98b7e');box(0,30,w,3,shade);}
    else{legs(h-10);frame(0,9,w,8,wood);box(1,10,w-2,2,light);frame(5,5,15,7,'#f4e5bd');box(7,7,10,1,'#b9aa8c');box(20,1,3,9,'#729599');box(23,4,2,6,'#a87e5b');}
  }else if(kind==='tv'){
    const small=design==='tiny',top=small?4:1,bottom=small?h-3:h-10;frame(0,top,w,bottom-top,small?wood:shade);frame(3,top+3,w-6,bottom-top-6,tick%2?'#8da9b4':'#a3b68c');box(6+tick%3*2,top+6,6,5,'#e4c68a');
    if(small){box(6,0,1,5,ink);box(7,2,5,1,ink);box(3,h-3,3,3,shade);box(w-6,h-3,3,3,shade);}
    else{box(w/2-2,bottom,4,h-bottom,wood);box(10,h-3,w-20,3,shade);box(1,top+1,3,bottom-top-2,cloth);box(w-4,top+1,3,bottom-top-2,cloth);}
  }else if(kind==='aquarium'){
    if(design==='bowl'){oval(w/2,12,w/2-1,10,ink);oval(w/2,12,w/2-2,9,'#8fb6bd');box(4,4,w-8,2,'#c9dcd0');box(4,18,w-8,3,'#d5bf8a');box(5+tick%3,11,6,3,'#e6b57b');box(4+tick%3,10,2,4,'#c68e68');box(6,10,2,1,'#f5dcac');box(5,h-2,w-10,2,shade);}
    else{oval(w/2,h/2,w/2-1,h/2-1,shade);oval(w/2,h/2-1,w/2-3,h/2-3,'#82aeb0');box(5,h-7,w-10,3,'#adc79d');oval(8,6,4,2,'#749b6c');box(18+tick%3*2,7,7,3,'#e6b57b');box(26-tick%2*2,10,5,2,'#d3a074');box(5,4,7,1,'#d2e0c5');}
  }else if(kind==='toybox'){
    if(design==='ball-basket'){frame(1,10,w-2,h-10,wood);box(3,12,w-6,h-14,light);for(let x=4;x<w-3;x+=4)box(x,12,1,h-14,shade);oval(8,7,6,6,cloth);box(5,6,6,2,soft);frame(13,3,6,9,'#b5c095');box(15,1,2,5,'#d7b877');}
    else{frame(0,h-4,w,4,shade);for(const[x,y,c]of[[2,9,cloth],[11,4,'#bd8c78'],[22,8,'#9fb48a']]as const){frame(x,y,9,h-y-4,c);box(x+2,y-2,5,2,c);box(x+2,y+3,4,1,'#e8d9b5');}}
  }else if(kind==='rabbit-bed'){
    if(design==='burrow'){oval(w/2,h/2,w/2-1,h/2-1,wood);oval(w/2,h/2+2,w/2-4,h/2-3,shade);oval(w/2,h/2+4,w/2-6,h/2-6,'#514c40');box(6,h-5,w-12,3,soft);box(8,h-5,w-16,1,cloth);box(4,6,3,2,light);box(w-7,9,3,2,light);}
    else{oval(w/2,h/2,w/2-1,h/2-1,cloth);oval(w/2,h/2-1,w/2-4,h/2-3,soft);box(5,h-3,w-10,1,'#e6d4ae');}
  }else if(kind==='tea-set'){
    if(design==='kettle'){legs(h-6);frame(0,h-10,w,4,wood);oval(10,8,8,6,ink);oval(10,7,7,5,soft);frame(6,1,8,4,cloth);box(8,0,4,2,shade);box(16,6,5,2,cloth);box(20,4,2,4,shade);frame(20,10,6,5,'#f3e4c1');box(23,9,2,1,shade);}
    else if(design==='teacup'){legs(h-7);frame(0,h-10,w,4,wood);frame(3,2,8,7,soft);frame(10,3,5,4,soft);box(5,2,4,1,'#766046');if(tick%2)box(6,0,1,2,'#ccd3bf');}
    else{frame(0,4,w,h-4,cloth);box(2,6,w-4,h-8,soft);for(let x=4;x<w-3;x+=6)box(x,6,2,h-8,cloth);frame(7,0,8,7,'#eeddb9');frame(22,4,6,5,'#eeddb9');box(9,0,4,1,'#79624c');}
  }
  if(style&&style!=='country'){const colors:Record<string,string>=style==='scandi'?{[wood]:'#c5bba4',[light]:'#eee7ce',[shade]:'#8a8c7d'}:style==='arcade'?{[wood]:'#6d7095',[light]:'#b4a2c4',[shade]:'#494f72'}:{[wood]:'#7c9368',[light]:'#bdc394',[shade]:'#516f54'};grid.forEach((row,y)=>row.forEach((c,x)=>{if(c&&colors[c])grid[y][x]=colors[c];}));}
  return grid;
}
