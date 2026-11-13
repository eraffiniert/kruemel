import type { PixelGrid } from './pixels.ts';
import type { HouseState } from './types.ts';

/** Hand-built patio: distant trees, planted borders, joinery, paving and real switchable lanterns. */
export function gardenGrid(house:HouseState,night:boolean):PixelGrid {
  const w=256,h=144,g:PixelGrid=Array.from({length:h},()=>Array(w).fill(null));
  const b=(x:number,y:number,ww:number,hh:number,c:string)=>{for(let j=Math.round(y);j<Math.round(y+hh);j++)for(let i=Math.round(x);i<Math.round(x+ww);i++)if(g[j]&&i>=0&&i<w)g[j][i]=c;};
  const f=(x:number,y:number,ww:number,hh:number,c:string)=>{b(x,y,ww,hh,'#514d3f');b(x+1,y+1,ww-2,hh-2,c);};
  const leaf=(x:number,y:number,c:string)=>{b(x+1,y,4,1,c);b(x,y+1,7,2,c);b(x+2,y+3,4,1,c);b(x+2,y+1,2,1,'#b5c58c');};
  const sky=night?['#34475f','#3d5267','#4a6273']:['#b4d9d5','#c2e0d1','#d2e4cb'];
  for(let y=3;y<104;y++)b(0,y,w,1,sky[Math.min(2,Math.floor(y/35))]);
  if(night){for(const[x,y]of[[49,44],[81,17],[118,42],[151,18],[178,54],[224,22],[242,51]]){b(x,y,1,1,'#e9e5bc');if(x%2)b(x-1,y,3,1,'#cbd7b6');}b(211,17,9,9,'#e8d9a1');b(215,14,8,9,sky[0]);}
  else{b(211,19,9,9,'#f1d6a0');for(const[x,y]of[[62,27],[127,20],[178,39]]){b(x,y,26,3,'#edf0d8');b(x+5,y-3,14,3,'#edf0d8');}}
  for(let x=36;x<w;x+=18){const cy=78+(x*7)%11;for(let yy=-18;yy<20;yy++){const span=Math.round(Math.sqrt(Math.max(0,1-(yy/21)**2))*15);b(x+11-span,cy+yy,span*2,1,night?(yy<0?'#7d9c8d':'#6c8c80'):(yy<0?'#b0c79d':'#99b590'));}for(const[dx,dy]of[[3,-9],[13,-4],[0,6],[10,12]])leaf(x+dx,cy+dy,night?'#8fa78e':'#bfd09e');}
  b(0,95,w,44,'#9bae82');for(let x=36;x<w;x+=6){b(x,98+(x%11),2,5,'#7f9d70');b(x+2,100+(x%9),1,4,'#c0cd91');}
  // Solid fence with capped pales, nailed rails and weathered grain.
  for(let x=5;x<w-4;x+=14){f(x,76,6,35,'#cbb18a');b(x+1,73,4,4,'#e5cda5');b(x+1,77,1,31,'#eddbb6');b(x+4,79,1,29,'#b8956e');b(x+2,83,1,6,'#d9c097');}
  for(const y of[89,104]){b(3,y,w-6,4,'#987655');b(3,y,w-6,1,'#dec092');b(3,y+3,w-6,1,'#79644a');for(let x=7;x<w-4;x+=14)b(x,y+1,1,1,'#5e5a47');}
  // Herringbone patio and a stone doorstep; furnishings keep their own silhouettes.
  b(3,115,w-6,24,'#b8aa88');for(let y=116;y<139;y+=7)for(let x=4+(y%2)*8;x<w-3;x+=23){b(x,y,22,1,'#e0ceaa');b(x,y+1,1,5,'#978c74');b(x+2,y+5,19,1,'#9d9379');b(x+4,y+2,6,1,'#c5b796');}
  // The house wall and its inset door have real trim, hinges and a worn threshold.
  b(0,37,35,102,'#e5cda6');for(let y=41;y<138;y+=7){b(0,y,34,1,'#bca07b');b(0,y+1,34,1,'#f0ddb7');for(let x=3;x<32;x+=15)b(x,y+4,5,1,'#d8bd95');}
  b(32,37,4,102,'#987552');b(33,38,1,98,'#d9b788');b(0,36,37,4,'#6f5b45');b(0,36,36,1,'#e2c393');
  f(6,77,25,58,'#987552');f(9,80,19,51,'#c4a273');b(10,81,1,48,'#e2c697');f(12,84,13,17,'#9ec6bf');b(18,85,1,15,'#987552');b(13,92,11,1,'#987552');b(14,85,1,5,'#e8e9cb');f(12,107,12,20,'#b2926b');b(13,108,10,1,'#d6b98b');b(25,108,2,5,'#745d45');b(25,109,2,2,'#e7c47f');for(const y of[89,121])b(9,y,1,3,'#6e5b46');b(5,132,28,4,'#806e56');b(6,132,26,1,'#d0b48e');
  // Pergola, woody vines, braided cable and lantern cages.
  for(const x of[37,228]){f(x,9,5,129,'#ac855e');b(x+1,10,1,122,'#e1bf8c');b(x+3,12,1,116,'#8d7053');f(x-2,133,9,5,'#a38c6b');}
  f(34,7,202,5,'#a6825c');b(35,7,200,1,'#e8cb96');
  for(let x=42;x<228;x+=9){b(x,12,7,1,'#607b54');leaf(x,14,'#879f69');if(x%3)leaf(x+3,19,'#9bb57c');if(x%4===0)b(x+2,18,2,2,'#dfbf8e');}
  for(let x=44;x<224;x++)b(x,24+Math.round(Math.sin((x-44)/180*Math.PI)*3),1,1,'#514d3f');
  const lit=night&&house.lights!=='off';for(const x of[65,109,153,197]){b(x,26,1,5,'#514d3f');f(x-4,31,9,10,'#9b835d');b(x-3,30,7,2,'#705d45');b(x-2,33,5,6,lit?'#f8df9e':'#bcc8b3');b(x-1,34,1,4,lit?'#fff1c5':'#e2e1c3');b(x+1,33,1,7,'#a48b62');b(x-4,40,9,2,'#715e46');b(x-2,41,5,1,'#d3b580');}
  // Planted borders, terracotta rims, flowers and a little water tap.
  for(const[x,y]of[[44,115],[235,116]]){f(x,y,13,17,'#b28465');b(x-1,y,15,3,'#dab38a');b(x,y,13,1,'#efd0a2');b(x+2,y+4,2,10,'#c79f7c');b(x+5,y-11,2,12,'#769363');for(const [dx,dy]of[[0,-9],[6,-12],[2,-17]]){leaf(x+dx,y+dy,'#8eac72');b(x+dx+2,y+dy-1,3,3,'#d7a18a');b(x+dx+3,y+dy,1,1,'#f1d28b');}}
  f(7,65,9,6,'#c5c2a0');b(10,61,2,5,'#8faaa0');b(9,62,6,2,'#bbccba');b(13,65,1,3,'#829c91');
  b(0,139,w,5,'#514d3f');b(2,139,w-4,2,'#dec092');b(3,142,w-6,1,'#8e795b');return g;
}
