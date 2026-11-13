import type { FurnitureKind, HouseState } from './types.ts';
import type { PixelGrid } from './pixels.ts';

const mix=(a:string,b:string,t:number)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const outlines=new Set(['#493f38','#4e4941','#473f3b','#414c45']);
const fabrics=new Set(['#8da9b0','#bb8b86','#9aac7b','#bfd2ce','#e5b7a1','#c7d5a3','#c7d5bd','#c8d8d9','#dfbbae']);

/** Material-specific pixels, joinery, upholstery and small authored ornaments; no extra textures at runtime. */
export function finishFurniture(base:PixelGrid,kind:FurnitureKind,style:HouseState['furnitureStyle'],design:string):PixelGrid {
  const g=base.map(row=>[...row]),h=g.length,w=g[0].length;
  const brass=style==='arcade'?'#dab1a2':'#dfbb7b',shine='#f5e9c9',thread=style==='forest'?'#d0d6ab':'#ead8b8';
  const dot=(x:number,y:number,c:string,solid=false)=>{x=Math.round(x);y=Math.round(y);if(g[y]?.[x]&&(!solid||!outlines.has(base[y][x]!)))g[y][x]=c;};
  const line=(x:number,y:number,n:number,c:string)=>{for(let i=0;i<n;i++)dot(x+i,y,c,true);};
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const c=base[y][x];if(!c||outlines.has(c))continue;
    const [r,gg,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
    if(outlines.has(base[y-1]?.[x]??'')&&!outlines.has(base[y+1]?.[x]??''))g[y][x]=mix(c,shine,.22);
    else if(outlines.has(base[y+1]?.[x]??''))g[y][x]=mix(c,'#54483c',.16);
    // Short, staggered grain follows warm wood, never the glass or silhouette.
    if(r>gg*1.11&&gg>b*1.1&&r>110&&x%7<3&&(y+x*2)%11===0&&base[y][x-1]===c&&base[y][x+1]===c)g[y][x]=mix(c,'#775b45',.21);
    if(fabrics.has(c)&&['bed','sofa','chair','rug','rabbit-bed','towel','tunnel'].includes(kind)){
      if(x%7===2&&y%6===3)g[y][x]=mix(c,thread,.4);
      if((x+y)%13===0&&base[y-1]?.[x]===c)g[y][x]=mix(c,'#677d72',.14);
    }
    if(gg>r&&b>r*.95&&r>100&&x%11===3&&y%9<3&&base[y][x+1]===c)g[y][x]=mix(c,'#edf3dc',.35);
  }
  if(kind==='bed'){
    const top=design==='canopy'?23:design==='classic'?8:6;
    for(let y=top+6;y<h-7;y+=6)for(let x=18;x<w-4;x+=7){dot(x,y,thread,true);dot(x+1,y+1,thread,true);dot(x-1,y+1,thread,true);dot(x,y+2,thread,true);}
    line(6,top+3,7,shine);line(17,h-8,w-21,'#75938a');for(const x of[2,w-3])dot(x,h-5,brass);
  }else if(kind==='chair'){
    const y=design==='rocker'?h-10:design==='stool'?h-10:15;
    line(3,y,w-6,thread);for(const x of[4,w-5]){dot(x,y+2,'#677d72',true);dot(x,h-2,brass);}
    if(design==='classic'){line(4,4,w-8,'#edcb93');dot(7,7,brass,true);dot(8,8,brass,true);}
  }else if(kind==='sofa'){
    const split=Math.floor(w/2);for(const x of[8,split+4]){dot(x,7,'#78918b',true);dot(x+1,8,thread,true);}
    line(7,13,w-14,thread);for(let x=7;x<w-7;x+=3)dot(x,h-7,thread,true);
  }else if(kind==='table'||kind==='desk'||kind==='counter'){
    const y=kind==='counter'?3:kind==='desk'?h-11:design==='bistro'?7:6;
    line(3,y,w-6,'#e7c795');line(5,y+2,Math.max(2,w/3),'#b48c65');
    for(const x of[4,w-5])dot(x,h-2,brass);
  }else if(kind==='bookshelf'){
    for(let y=5;y<h-4;y+=11)for(let x=4;x<w-3;x+=4){dot(x,y,shine,true);dot(x,y+3,brass,true);}
    line(2,h-3,w-4,'#c69d70');
  }else if(kind==='lamp'){
    if(design==='classic')for(let y=3;y<12;y++){dot(5,y,'#e1c28d',true);dot(12,y,'#b49e78',true);}
    line(5,h-3,w-10,brass);dot(Math.floor(w/2),h-8,shine,true);
  }else if(kind==='plant'){
    for(let y=2;y<h-10;y+=4)for(let x=3;x<w-3;x+=5){const c=base[y][x];if(c&&parseInt(c.slice(3,5),16)>parseInt(c.slice(1,3),16))dot(x,y,'#b9cc91',true);}
    line(6,h-5,w-12,'#e0b18c');dot(7,h-3,brass,true);
  }else if(kind==='wardrobe'){
    for(const x of[7,Math.floor(w/2)+4]){line(x,7,Math.max(2,w/2-11),brass);dot(x+2,11,brass,true);dot(x+1,12,brass,true);line(x,h-11,Math.max(2,w/2-11),'#94704f');}
  }else if(kind==='record-player'){
    for(const [x,y]of[[7,12],[8,10],[15,10],[17,12],[7,15],[16,15]])dot(x,y,'#647367');
    dot(12,12,brass);dot(13,12,shine);line(5,h-8,6,'#75604c');dot(w-5,18,brass,true);
  }else if(kind==='computer'||kind==='tv'){
    line(6,4,Math.min(w-12,8),'#c8ded3');dot(w-6,h-6,'#b6cd94',true);for(let x=4;x<w-4;x+=3)dot(x,h-2,'#758d85',true);
  }else if(kind==='fireplace'){
    for(let y=9;y<h-4;y+=6)for(let x=3+(y%2)*3;x<w-3;x+=7)line(x,y,4,'#c3b69a');line(2,5,w-4,'#e1bb87');
  }else if(kind==='rug'){
    for(let x=5;x<w-4;x+=4){dot(x,3,thread,true);dot(x,h-4,thread,true);}for(let y=5;y<h-4;y+=4){dot(4,y,thread,true);dot(w-5,y,thread,true);}
  }else if(kind==='fridge'){
    dot(w-6,8,brass);dot(w-6,21,brass);dot(6,18,'#bd8b78',true);dot(7,18,'#efcc8c',true);line(7,h-5,w-14,'#99b5a3');
  }else if(kind==='stove'){
    for(const x of[5,10,w-7])dot(x,8,brass);line(6,14,w-12,'#adbdb0');dot(8,18,'#677b70',true);
  }else if(kind==='mirror'||kind==='sink'||kind==='bath'){
    line(5,kind==='sink'?9:kind==='bath'?7:5,Math.max(3,w/3),'#f7f4de');dot(w-5,h-6,'#adcac4',true);
  }else if(kind==='towel'){
    for(let x=5;x<w-5;x+=3)dot(x,h-5,brass,true);line(6,8,w-12,thread);
  }else if(kind==='aquarium'){
    for(let i=0;i<3;i++)dot(5+i*3,5+i*4,'#dce9d3',true);line(5,h-5,w-10,'#dbcb9c');
  }else if(kind==='toybox'||kind==='rabbit-bed'||kind==='cookie-jar'){
    const x=Math.floor(w/2),y=h-7;dot(x,y,brass,true);dot(x-1,y+1,brass,true);dot(x+1,y+1,brass,true);dot(x,y+2,brass,true);
  }else if(kind==='picture'||kind==='clock'){
    for(const [x,y]of[[2,2],[w-3,2],[2,h-4],[w-3,h-4]])dot(x,y,brass,true);
  }else if(kind==='guitar'){
    dot(6,26,shine,true);dot(12,28,brass,true);line(7,31,5,'#a47b52');
  }else if(kind==='carrot-bowl'||kind==='water-bowl'){
    line(4,h-4,w-8,shine);dot(w-5,h-3,'#759692',true);
  }else if(kind==='tunnel'||kind==='mushroom'||kind==='tea-set'||kind==='toilet'){
    for(let x=5;x<w-4;x+=5)dot(x,h-5,brass,true);
  }
  return g;
}
