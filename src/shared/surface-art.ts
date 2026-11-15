import type { PixelGrid } from './pixels.ts';
import type { HouseState, HouseZone, WallMaterial, FloorMaterial } from './types.ts';
import { roomBounds } from '../core/room-layout.ts';
const WALL_COLORS=new Set(['#efdbb1','#dcc494','#c3d0a5','#a8ba8c','#afb9c9','#8b9bb5','#fff0cc','#d4b792','#b19370','#bd9b77','#e3c59f','#d9e3d1','#d8dfb7','#c3d0d4','#f0e1bc','#aec4b5','#c3d4c0','#9eb9aa','#d9cba6','#e7d8b5','#d2b58f','#f6edcf']);
const FLOOR_COLORS=new Set(['#d4a16b','#b27d51','#a87959','#a6aca3','#7f8d86','#e0b887','#bbc1b2','#919f96','#c18d5c','#d0aa79','#af895e','#be976d','#dbb68a','#b68c66','#b1b5a3','#b1c7bd','#d1b085','#8aa79d','#ae8b67','#c8d5c4','#e1c79d','#c1d2c3','#dcbf95','#a0bdb2']);
export function materialColor(id:WallMaterial|FloorMaterial,x:number,y:number){
 const grain=((Math.imul(x,73856093)^Math.imul(y,19349663))>>>0)%61;
 if(id==='botanical'){const a=x%14,b=y%16;return a===7&&b>5&&b<13?'#81966f':(a===5||a===9)&&b===9?'#a0b48c':b>=3&&b<=5&&a>=6&&a<=8?'#c79a8b':grain===0?'#e3d5b3':'#efe4c9';}
 if(id==='stripes')return x%9<2?'#b2baa0':x%9===2?'#e8d4ad':'#f0e4c9';
 if(id==='paneling')return x%13===0?'#87674d':y%19===0?'#b78f60':grain<2?'#dfc091':'#caa273';
 if(id==='white-tile'||id==='mint-tile'){const mint=id==='mint-tile';return y%10===0||((x+(Math.floor(y/10)%2)*7)%14===0)?mint?'#8ba99b':'#c5c4ad':y%10===2&&(x+(Math.floor(y/10)%2)*7)%14===2?mint?'#a5beb0':'#e3dfca':mint?'#c5d6c3':'#f1ead5';}
 if(id==='brick')return y%7===0||(x+(Math.floor(y/7)%2)*9)%18===0?'#dbcaab':grain<4?'#b17e63':'#c28d6b';
 if(id==='plaster')return grain<2?'#d0c5b0':grain>50?'#f1e8d0':'#e3dbc3';
 if(id==='herringbone'){const u=x+y,v=x-y,bx=Math.floor(u/4),by=Math.floor(v/4),band=((bx-by)%6+6)%6,ux=((u%4)+4)%4,vy=((v%4)+4)%4,h=band<3,joint=h?vy===0||ux===0&&band===0:ux===0||vy===0&&band===5;return joint?'#937451':grain<2?'#e6cb98':h?'#d6b681':'#c7a474';}
 if(id==='whitewood')return y%8===0?'#b1ad99':(x+Math.floor(y/8)*17)%31===0?'#c0bba4':grain<3?'#f2e9d1':'#ddd8c1';
 if(id==='terracotta')return y%9===0||x%12===0?'#d6bfa0':(Math.floor(x/12)+Math.floor(y/9))%3===0?'#b48160':'#c3916e';
 if(id==='checker')return (Math.floor(x/9)+Math.floor(y/9))%2?'#718c81':'#e6dfc5';
 if(id==='mosaic')return x%5===0||y%5===0?'#cfdbcf':(Math.floor(x/5)+Math.floor(y/5))%3?'#91b4b6':'#bad0c2';
 if(id==='slate')return y%10===0||(x+(Math.floor(y/10)%2)*12)%24===0?'#788b84':grain<3?'#b3bdb0':'#94a49d';
 if(id==='woven')return (x+y)%4===0?'#b49b7b':x%2===0?'#cdbda0':'#e1d2b5';
 if(id==='sage')return x%12===0?'#a8ba8c':'#c3d0a5';if(id==='night')return x%12===0?'#8b9bb5':'#afb9c9';
 if(id==='oak'||id==='walnut')return y%8===0?'#98714f':id==='walnut'?'#b18461':'#d2ad79';if(id==='stone')return y%9===0||x%19===0?'#929e94':'#bcc2b1';return x%12===0?'#dcc494':'#efdbb1';
}
/** Paint only existing surface pixels, retaining windows, doors, trims and roof alpha. */
export function paintSurfaces(grid:PixelGrid,house:HouseState,zone:HouseZone){
 const b=roomBounds(zone),floorY=zone==='home'?90:zone==='attic'?94:zone==='garden'?117:100;
 const wallNew=(!['linen','sage','night'].includes(house.wallpaper)||!!house.surfaces?.[zone]),floorNew=(!['oak','walnut','stone'].includes(house.floor)||!!house.surfaces?.[zone]);
 if(!wallNew&&!floorNew)return grid;
 for(let y=Math.max(0,b.y);y<Math.min(grid.length,139);y++)for(let x=b.x+3;x<b.x+b.width-3;x++){
  const c=grid[y][x];if(!c)continue;
  if(wallNew&&zone!=='garden'&&y<floorY-3&&WALL_COLORS.has(c))grid[y][x]=materialColor(house.wallpaper,x,y);
  else if(floorNew&&y>floorY+1&&FLOOR_COLORS.has(c))grid[y][x]=materialColor(house.floor,x,y);
 }
 return grid;
}
export function materialSample(id:WallMaterial|FloorMaterial):PixelGrid{return Array.from({length:30},(_,y)=>Array.from({length:48},(_,x)=>x<1||x>46||y<1||y>28?'#89765a':materialColor(id,x,y)));}
