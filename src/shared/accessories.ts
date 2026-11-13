import type { LookDirection } from './types.ts';
import type { PixelGrid } from './pixels.ts';
import { PALETTES, type Appearance } from './art.ts';

/** Accessory coordinates share the body's pixel grid, anchor, mirror and squash. */
export function magnifierGrid(base:PixelGrid,direction:LookDirection,frame:number,appearance:Appearance):PixelGrid{
 const g=base.map(r=>[...r]),ink='#30352f',p=PALETTES[appearance.palette];
 const put=(x:number,y:number,c:string)=>{if(g[y]&&x>=0&&x<48)g[y][x]=c;};
 const cx=direction==='back'?40:direction==='side'?38:direction==='quarter'?37:36,cy=24+[0,0,1,1,0,0,-1,0][frame%8];
 // A diagonal wooden handle meets a visible paw, rather than disappearing
 // behind the body. The glass stays at eye level, below the hat.
 for(let n=0;n<7;n++){const x=cx-3-n,y=cy+4+n;for(let w=-1;w<=1;w++)put(x+w,y,ink);put(x,y,'#b68b59');}
 for(let y=cy-5;y<=cy+5;y++)for(let x=cx-5;x<=cx+5;x++){
  const d=(x-cx)**2+(y-cy)**2;if(d>28)continue;
  put(x,y,d>20?ink:d>13?'#b9a16e':base[y]?.[x]?'#c0d7bb':'#bedfd580');
 }
 put(cx-2,cy-2,'#f2fae7');put(cx-1,cy-2,'#f2fae7');put(cx-3,cy-1,'#e6f3e0');
 const hx=cx-7,hy=Math.min(32,cy+8);
 for(let y=hy-1;y<=hy+1;y++)for(let x=hx-2;x<=hx+2;x++)put(x,y,ink);
 for(let x=hx-1;x<=hx+1;x++)put(x,hy-1,p.body);put(hx,hy,p.light);
 return g;
}
export function sunglassesGrid(base:PixelGrid,direction:LookDirection):PixelGrid{
 const g=base.map(r=>[...r]),put=(x:number,y:number,c:string)=>{if(g[y]?.[x])g[y][x]=c;};
 if(direction==='back'){for(let x=32;x<=36;x++)put(x,24,'#252b2c');return g;}
 const lenses=direction==='side'?[29]:direction==='quarter'?[23,31]:[17,27];
 for(const x of lenses){for(let y=23;y<27;y++)for(let xx=x;xx<x+6;xx++)put(xx,y,y===23?'#2f3637':'#12191c');put(x+1,24,'#6b7f80');put(x+2,24,'#455658');}
 for(let x=direction==='front'?14:direction==='quarter'?20:27;x<=36;x++)put(x,23,'#252b2c');
 return g;
}
