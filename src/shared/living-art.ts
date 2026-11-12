import type { PixelGrid } from './pixels.ts';
import type { AlbumKind, HouseState, HouseZone, PropKind } from './types.ts';
import { roomGrid } from './interior-art.ts';
const ink='#473f3b',wood='#a87c55',gold='#dcb96b',cream='#f4e7bf',green='#91a77a',blue='#82a8b3';
function drawing(w:number,h:number){const g:PixelGrid=Array.from({length:h},()=>Array(w).fill(null));const b=(x:number,y:number,ww:number,hh:number,c:string)=>{for(let j=Math.round(y);j<Math.round(y+hh);j++)for(let i=Math.round(x);i<Math.round(x+ww);i++)if(g[j]&&i>=0&&i<w)g[j][i]=c;};const f=(x:number,y:number,ww:number,hh:number,c:string)=>{b(x,y,ww,hh,ink);b(x+1,y+1,ww-2,hh-2,c);};return{g,b,f};}
export function propGrid(kind:PropKind,frame=0):PixelGrid{
 const{g,b,f}=drawing(kind==='trampoline'?38:kind==='seesaw'?50:27,kind==='hoop'?44:kind==='seesaw'?19:15);
 if(kind==='trampoline'){for(const x of[4,31]){b(x,8,3,7,ink);b(x+1,9,1,5,wood);}f(1,4+frame,36,5,blue);b(4,5+frame,30,1,'#b4d4cf');for(let x=4;x<34;x+=4)b(x,8+frame,2,2,gold);b(6,14,4,1,ink);b(29,14,4,1,ink);}
 if(kind==='seesaw'){b(22,10,6,8,ink);b(23,10,4,7,wood);b(20,17,11,2,ink);for(let x=2;x<48;x++){const y=7+Math.round((x-25)*(frame===1?.16:frame===2?-.16:0));b(x,y,1,3,ink);b(x,y,1,1,gold);}for(const x of[5,42]){b(x,2+(frame===1?(x<20?-3:3):frame===2?(x<20?3:-3):0),2,6,wood);b(x-2,2+(frame===1?(x<20?-3:3):frame===2?(x<20?3:-3):0),6,2,ink);}}
 if(kind==='hoop'){for(let y=0;y<36;y++)for(let x=0;x<27;x++){const r=((x-13)/11)**2+((y-18)/17)**2;if(r>.74&&r<1.1)g[y][x]=r>.94?ink:x<13?gold:'#c58b60';}b(3,29,2,14,wood);b(22,29,2,14,wood);b(0,42,9,2,ink);b(18,42,9,2,ink);b(9,0,8,1,cream);}
 return g;
}
export function albumGrid(kind:AlbumKind):PixelGrid{
 const{g,b,f}=drawing(96,64);f(0,0,96,64,cream);b(3,3,90,43,'#cbd8c1');b(3,43,90,18,'#e7cc9a');for(let x=7;x<90;x+=8)b(x,59,4,1,'#c9ae7c');
 if(kind==='home'||kind==='welcome'){for(let y=0;y<15;y++)b(48-y*2,9+y,1+y*4,1,'#b77d67');f(23,24,51,28,'#efdab2');f(45,33,13,19,wood);f(28,30,10,10,blue);b(62,30,7,8,green);}
 else if(kind==='progress'||kind==='project'){f(19,12,58,34,'#526b6b');b(23,16,50,25,'#293c42');for(let y=20;y<38;y+=6)b(28,y,y%3?22:36,2,y%3?gold:'#91b79d');b(42,46,12,5,wood);b(32,50,32,3,ink);if(kind==='progress'){b(63,22,3,10,gold);b(58,28,12,3,gold);}}
 else if(kind==='rabbit'){for(const x of[34,57]){b(x-7,35,15,13,cream);b(x-5,24,4,13,cream);b(x+1,22,4,15,cream);b(x-4,25,2,9,'#d9a39a');b(x+2,24,2,9,'#d9a39a');b(x+3,39,2,2,ink);}b(45,28,6,4,'#d48e83');}
 else if(kind==='discovery'){for(let y=0;y<4;y++)b(43,24+y*7,2,7,green);for(const[x,y]of[[29,22],[48,16],[48,31]]){b(x,y,13,7,green);b(x+3,y-2,8,3,'#aec78d');}f(35,45,19,12,wood);b(37,47,15,2,gold);}
 else{b(8,47,80,3,wood);for(const[x,y]of[[14,36],[39,24],[65,12]]){f(x,y,18,5,blue);b(x+2,y,14,1,'#bcdbcb');}for(const[x,y]of[[26,20],[61,35],[74,4]]){b(x,y,3,9,gold);b(x-3,y+3,9,3,gold);}b(39,37,10,8,cream);b(41,39,1,1,ink);b(46,39,1,1,ink);}
 return g;
}
export function zoneGrid(house:HouseState,zone:HouseZone,night:boolean):PixelGrid{
 if(zone==='home'){
  const g=roomGrid(house,night),b=(x:number,y:number,w:number,h:number,c:string)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(g[j]?.[i])g[j][i]=c;};
  b(8,43,14,58,ink);b(10,45,10,55,night?'#665444':'#b09268');b(11,47,8,18,night?'#3c4b58':'#abc7ba');b(14,47,1,18,wood);b(11,57,8,1,wood);b(18,78,1,2,gold);
  b(174,76,3,27,wood);b(186,76,3,27,wood);for(let y=80;y<103;y+=6){b(176,y,11,2,wood);b(176,y,11,1,gold);}return g;
 }
 const{g,b,f}=drawing(192,112),sky=night?'#34445b':'#badbd0';
 if(zone==='garden'){
  b(0,3,192,103,sky);b(3,60,186,45,night?'#71886c':'#a8bd87');
  for(let x=25;x<190;x+=17){b(x,52+(x%5),20,18,night?'#617d68':'#89aa79');b(x+3,49+(x%5),12,6,night?'#718b70':'#9dbb83');b(x+4,57+(x%5),3,2,night?'#829a75':'#b3cb8e');}
  for(let x=5;x<190;x+=13){b(x,51,5,28,'#c6a77d');b(x+1,49,3,3,'#dfc295');b(x+1,52,1,25,'#e4c99d');b(x+4,54,1,24,'#a98866');b(x+2,65,1,1,ink);b(x+2,75,1,1,ink);}b(3,63,186,3,wood);b(3,75,186,3,wood);b(3,63,186,1,'#d0ac7b');
  for(let x=8;x<190;x+=9)b(x,87+(x%7),3,2,night?'#8da281':'#d3de9c');
  f(4,88,184,19,night?'#a38c73':'#d1ad80');for(let x=9;x<185;x+=17){b(x,90,1,15,'#af8c67');b(x+2,91,1,13,night?'#b09b7c':'#dec298');b(x+9,98,3,1,'#aa8967');}b(5,89,182,1,'#e0c398');
  b(20,6,4,82,wood);b(21,7,1,79,gold);b(168,6,4,82,wood);b(169,7,1,79,gold);b(18,6,156,4,ink);b(18,6,156,1,'#bb9366');
  for(let x=24;x<166;x+=9){b(x,10,5,4,night?'#718c6e':'#86a76e');b(x+2,13,5,4,green);b(x+3,17,3,2,night?'#a0b382':'#b0c586');b(x,11,2,1,'#abc48c');}
  for(const x of[40,72,104,136]){b(x,17,1,7,ink);f(x-3,23,7,8,night&&house.lights!=='off'?'#efd591':'#8b9484');b(x-1,24,2,5,night&&house.lights!=='off'?'#fff0bd':'#b9c4ae');b(x-3,22,7,2,wood);}
  b(141,16,10,10,night?'#eddda8':'#f2d186');if(night){b(145,14,9,10,sky);for(const[x,y]of[[55,32],[123,20],[92,39]])b(x,y,1,1,cream);}
  b(0,35,29,70,night?'#c1ad8a':'#e7cd9c');for(let y=39;y<104;y+=7){b(0,y,28,1,'#b59a73');b(0,y+1,28,1,'#dac096');}b(27,35,3,70,wood);
  f(5,46,22,54,wood);b(8,49,16,48,night?'#9b805e':'#c9aa79');f(9,51,13,14,sky);b(15,52,1,12,wood);b(10,58,11,1,wood);b(22,76,1,3,gold);b(7,98,18,2,'#634f40');
  for(const[x,y]of[[33,79],[178,78]]){f(x,y,10,12,'#b37f58');b(x+2,y+2,6,1,'#d4a975');b(x+4,y-9,2,11,green);b(x,y-5,5,3,night?'#8a9f75':'#aec886');b(x+5,y-8,5,3,'#809c70');for(const dx of[1,5,8]){b(x+dx,y-12,3,3,'#d3a394');b(x+dx+1,y-11,1,1,gold);}}
 }else{
  for(let y=2;y<63;y++){const inset=Math.max(0,44-y*.7);b(inset,y,192-inset*2,1,night?(y%9===0?'#74665b':'#968273'):(y%9===0?'#ad8c69':'#ceb08d'));}
  for(let y=10;y<62;y+=9)for(let x=29+(y%4)*3;x<167;x+=27){if(g[y]?.[x])b(x,y-4,1,4,night?'#8b7665':'#ba9671');if(g[y]?.[x+3])b(x+3,y-2,3,1,night?'#a18b76':'#dec09a');}
  b(3,63,186,42,night?'#96816d':'#c39b70');for(let y=70;y<105;y+=7){b(3,y,186,1,'#987558');for(let x=10;x<185;x+=29)b(x+y%3,y-6,1,6,'#aa8562');}
  for(let y=8;y<65;y++){const x=41-y*.65;b(x,y,4,2,wood);b(x+1,y,1,2,'#c9a576');b(188-x,y,4,2,wood);}b(92,4,7,63,wood);b(94,7,2,54,gold);b(15,58,162,3,wood);b(18,58,156,1,'#d8b781');for(const x of[24,95,168])b(x,59,1,1,ink);
  f(108,25,28,26,wood);f(111,28,22,20,sky);b(121,28,2,20,wood);b(111,38,22,2,wood);b(113,31,2,7,'#dbe6d5');b(109,49,26,2,gold);if(night){b(127,30,3,3,cream);b(129,29,2,3,sky);b(115,44,1,1,cream);}
  f(7,68,17,31,ink);for(let y=72;y<99;y+=7){b(9,y,13,2,wood);b(9,y,13,1,gold);}b(10,68,2,30,wood);b(19,68,2,30,wood);
 }
 if(night&&house.lights!=='off'){
  const lamps=zone==='garden'?[40,72,104,136]:house.furniture.filter(f=>f.kind==='lamp').map(f=>f.x);
  for(const x of lamps)for(let y=zone==='garden'?31:65;y<106;y++){const half=5+(y-(zone==='garden'?31:65))*.35;for(let xx=Math.round(x-half);xx<x+half;xx++){const c=g[y]?.[xx];if(c){const strength=.13*Math.max(0,1-Math.abs(xx-x)/half),rgb=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));g[y][xx]='#'+rgb.map((v,i)=>Math.round(v*(1-strength)+[255,216,152][i]*strength).toString(16).padStart(2,'0')).join('');}}}
 }
 b(0,106,192,6,ink);b(2,106,188,2,gold);return g;
}
export function storyGear(kind:'detective'|'notes'|'plant'|'brush'):PixelGrid{
 const{g,b,f}=drawing(32,32);
 if(kind==='detective'){for(let y=1;y<16;y++)for(let x=10;x<25;x++){const r=(x-17)**2+(y-8)**2;if(r<48)g[y][x]=r>29?ink:'#b4d9d3';}b(10,14,3,11,wood);b(9,22,4,4,ink);b(15,4,3,2,'#edf4df');}
 if(kind==='notes'){f(5,15,21,13,wood);f(6,14,9,12,cream);f(15,14,9,12,'#e6d5ab');b(15,14,1,13,wood);for(let y=18;y<24;y+=3){b(8,y,5,1,wood);b(18,y,4,1,wood);}b(25,10,2,14,gold);}
 if(kind==='plant'){f(9,21,14,10,wood);b(15,6,2,16,green);b(7,10,10,5,green);b(16,5,10,5,'#b0c48b');}
 if(kind==='brush'){b(13,8,3,21,wood);b(11,4,7,8,gold);b(12,3,5,4,green);}
 return g;
}
