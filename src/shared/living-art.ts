import { planeGrid } from './flight-art.ts';
import type { PixelGrid } from './pixels.ts';
import type { AlbumKind, HouseState, HouseZone, PropKind } from './types.ts';
import { roomGrid } from './interior-art.ts';
import { expandedZoneGrid } from './room-architecture.ts';
const ink='#473f3b',wood='#a87c55',gold='#dcb96b',cream='#f4e7bf',green='#91a77a',blue='#82a8b3';
function drawing(w:number,h:number){const g:PixelGrid=Array.from({length:h},()=>Array(w).fill(null));const b=(x:number,y:number,ww:number,hh:number,c:string)=>{for(let j=Math.round(y);j<Math.round(y+hh);j++)for(let i=Math.round(x);i<Math.round(x+ww);i++)if(g[j]&&i>=0&&i<w)g[j][i]=c;};const f=(x:number,y:number,ww:number,hh:number,c:string)=>{b(x,y,ww,hh,ink);b(x+1,y+1,ww-2,hh-2,c);};return{g,b,f};}
export function propGrid(kind:PropKind,frame=0):PixelGrid{
 if(kind==='swing'){
  const{g,b,f}=drawing(60,80),line=(x:number,y:number,xx:number,yy:number,c:string)=>{const n=Math.max(Math.abs(xx-x),Math.abs(yy-y));for(let i=0;i<=n;i++)b(x+(xx-x)*i/n,y+(yy-y)*i/n,1,1,c);};
  for(const side of[-1,1]){line(30+side*18,5,30+side*27,77,ink);line(30+side*17,7,30+side*26,76,wood);b(30+side*27-3,77,7,3,ink);}
  f(8,2,44,6,wood);b(11,3,37,1,gold);for(const x of[14,44])b(x,4,2,2,cream);
  const angle=Math.sin(frame*Math.PI/8)*.36,x=30+Math.sin(angle)*52,y=7+Math.cos(angle)*52;
  for(const side of[-1,1]){line(30+side*10,8,x+side*10,y,ink);line(31+side*10,9,x+1+side*10,y-1,gold);b(30+side*10,7,2,3,blue);}
  f(x-13,y,27,5,'#86aaa0');b(x-10,y+1,20,1,'#bdd3ae');b(x-9,y+3,18,1,'#537e78');b(27,0,6,2,gold);return g;
 }
 if(kind==='slide'){
  const{g,b,f}=drawing(68,42);for(const x of[9,20]){b(x,12,3,29,ink);b(x+1,14,1,26,wood);}for(let y=19;y<40;y+=6){b(8,y,16,3,ink);b(10,y,12,1,gold);}
  f(12,10,17,5,wood);b(15,11,11,1,cream);b(16,2,2,10,ink);b(18,3,9,5,green);b(18,3,7,1,'#c1cea0');
  for(let x=20;x<63;x++){const y=12+Math.round((x-20)*.63);b(x,y-2,1,6,ink);b(x,y-1,1,3,blue);b(x,y-1,1,1,'#b8d6c9');if(x%9<2)b(x,y+2,1,1,'#507e87');}
  b(57,38,10,3,ink);b(59,38,7,1,gold);b(27,15,3,20,wood);b(28,16,1,16,gold);return g;
 }
 if(kind==='carousel'){
  const{g,b,f}=drawing(58,20);b(25,12,9,7,ink);b(27,13,5,5,wood);for(let y=6;y<17;y++)for(let x=1;x<57;x++){const q=((x-29)/28)**2+((y-11)/5)**2;if(q<=1)g[y][x]=q>.72?ink:y<10?'#d5bd7c':'#9f885a';}
  for(let i=0;i<6;i++){const a=i*Math.PI/3+frame*Math.PI/4,xx=29+Math.cos(a)*23,yy=11+Math.sin(a)*3;b(xx-3,yy,6,2,i%2?blue:green);}
  for(const x of[13,42]){b(x,3,2,9,ink);b(x,3,2,1,gold);}f(12,1,33,3,wood);b(14,1,29,1,cream);b(27,5,5,8,ink);b(28,6,3,5,gold);return g;
 }
 const{g,b,f}=drawing(kind==='trampoline'?38:kind==='seesaw'?50:27,kind==='hoop'?44:kind==='seesaw'?19:15);
 if(kind==='trampoline'){for(const x of[4,31]){b(x,8,3,7,ink);b(x+1,9,1,5,wood);}f(1,4+frame,36,5,blue);b(4,5+frame,30,1,'#b4d4cf');for(let x=4;x<34;x+=4)b(x,8+frame,2,2,gold);b(6,14,4,1,ink);b(29,14,4,1,ink);}
 if(kind==='seesaw'){b(22,10,6,8,ink);b(23,10,4,7,wood);b(20,17,11,2,ink);for(let x=2;x<48;x++){const y=7+Math.round((x-25)*(frame===1?.16:frame===2?-.16:0));b(x,y,1,3,ink);b(x,y,1,1,gold);}for(const x of[5,42]){b(x,2+(frame===1?(x<20?-3:3):frame===2?(x<20?3:-3):0),2,6,wood);b(x-2,2+(frame===1?(x<20?-3:3):frame===2?(x<20?3:-3):0),6,2,ink);}}
 if(kind==='hoop'){for(let y=0;y<36;y++)for(let x=0;x<27;x++){const r=((x-13)/11)**2+((y-18)/17)**2;if(r>.74&&r<1.1)g[y][x]=r>.94?ink:x<13?gold:'#c58b60';}b(3,29,2,14,wood);b(22,29,2,14,wood);b(0,42,9,2,ink);b(18,42,9,2,ink);b(9,0,8,1,cream);}
 return g;
}
export function albumGrid(kind:AlbumKind):PixelGrid{
 const{g,b,f}=drawing(96,64);f(0,0,96,64,cream);b(3,3,90,43,'#cbd8c1');b(3,43,90,18,'#e7cc9a');for(let x=7;x<90;x+=8)b(x,59,4,1,'#c9ae7c');
 if(kind==='home'||kind==='welcome'||kind==='house-upgrade'){for(let y=0;y<15;y++)b(48-y*2,9+y,1+y*4,1,'#b77d67');f(23,24,51,28,'#efdab2');f(45,33,13,19,wood);f(28,30,10,10,blue);b(62,30,7,8,green);}
 else if(kind==='flight'){planeGrid(0).forEach((row,y)=>row.forEach((c,x)=>{if(c)b(x+23,y+23,1,1,c);}));b(41,27,10,12,cream);b(43,29,1,2,ink);b(48,29,1,2,ink);b(6,14,18,4,'#f6f1db');b(71,20,17,4,'#f6f1db');}
 else if(kind==='meal'){f(23,40,50,6,wood);b(27,46,3,11,wood);b(66,46,3,11,wood);f(33,31,30,11,'#e6dfc5');b(36,32,24,4,'#d9b17a');for(let i=0;i<3;i++){b(39+i*7,17+i%2*3,2,10,'#edf0dd');b(38+i*7,19,2,2,'#edf0dd');}}
 else if(kind==='weather'){f(27,10,43,29,wood);b(30,13,37,23,'#738e9b');b(48,13,2,23,wood);b(30,25,37,2,wood);for(let i=0;i<7;i++)b(33+i*5,15+i%3*5,1,3,'#c1d8dc');b(30,45,18,9,cream);b(34,39,10,9,cream);b(57,44,10,8,cream);b(58,37,2,8,cream);b(63,36,2,9,cream);}
 else if(kind==='progress'||kind==='project'){f(19,12,58,34,'#526b6b');b(23,16,50,25,'#293c42');for(let y=20;y<38;y+=6)b(28,y,y%3?22:36,2,y%3?gold:'#91b79d');b(42,46,12,5,wood);b(32,50,32,3,ink);if(kind==='progress'){b(63,22,3,10,gold);b(58,28,12,3,gold);}}
 else if(kind==='rabbit'){for(const x of[34,57]){b(x-7,35,15,13,cream);b(x-5,24,4,13,cream);b(x+1,22,4,15,cream);b(x-4,25,2,9,'#d9a39a');b(x+2,24,2,9,'#d9a39a');b(x+3,39,2,2,ink);}b(45,28,6,4,'#d48e83');}
 else if(kind==='discovery'){for(let y=0;y<4;y++)b(43,24+y*7,2,7,green);for(const[x,y]of[[29,22],[48,16],[48,31]]){b(x,y,13,7,green);b(x+3,y-2,8,3,'#aec78d');}f(35,45,19,12,wood);b(37,47,15,2,gold);}
 else{b(8,47,80,3,wood);for(const[x,y]of[[14,36],[39,24],[65,12]]){f(x,y,18,5,blue);b(x+2,y,14,1,'#bcdbcb');}for(const[x,y]of[[26,20],[61,35],[74,4]]){b(x,y,3,9,gold);b(x-3,y+3,9,3,gold);}b(39,37,10,8,cream);b(41,39,1,1,ink);b(46,39,1,1,ink);}
 if(kind==='house-upgrade')for(const[x,y]of [[16,16],[75,13],[80,35]]){b(x,y,2,8,gold);b(x-3,y+3,8,2,gold);}
 return g;
}
export function zoneGrid(house:HouseState,zone:HouseZone,night:boolean,doors=true):PixelGrid{
 return zone==="home"?roomGrid(house,night,doors):expandedZoneGrid(house,zone,night,doors);
}
export function storyGear(kind:'detective'|'notes'|'plant'|'brush'):PixelGrid{
 const{g,b,f}=drawing(32,32);
 if(kind==='detective'){for(let y=1;y<16;y++)for(let x=10;x<25;x++){const r=(x-17)**2+(y-8)**2;if(r<48)g[y][x]=r>29?ink:'#b4d9d3';}b(10,14,3,11,wood);b(9,22,4,4,ink);b(15,4,3,2,'#edf4df');}
 if(kind==='notes'){f(5,15,21,13,wood);f(6,14,9,12,cream);f(15,14,9,12,'#e6d5ab');b(15,14,1,13,wood);for(let y=18;y<24;y+=3){b(8,y,5,1,wood);b(18,y,4,1,wood);}b(25,10,2,14,gold);}
 if(kind==='plant'){f(9,21,14,10,wood);b(15,6,2,16,green);b(7,10,10,5,green);b(16,5,10,5,'#b0c48b');}
 if(kind==='brush'){b(13,8,3,21,wood);b(11,4,7,8,gold);b(12,3,5,4,green);}
 return g;
}
