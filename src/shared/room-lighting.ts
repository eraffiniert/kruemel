import type { PixelGrid } from './pixels.ts';
const DISTANT_COLORS=new Set(['#34475f','#3d5267','#4a6273','#7d9c8d','#6c8c80','#8fa78e']);
export interface LightSource { x: number; y: number; radius?: number; strength?: number }

/** Refill fixed RGBA buffers only when lighting changes; no per-pixel Canvas draw history. */
export function fillRoomLighting(base:PixelGrid,daylight:number,sources:LightSource[],shade:Uint8ClampedArray,warmth:Uint8ClampedArray,outdoors=false){
  shade.fill(0);warmth.fill(0);const width=base[0]?.length??0,ambient=Math.max(0,1-daylight)*.59;
  for(let y=0;y<base.length;y++)for(let x=0;x<width;x++){
    const c=base[y][x];if(!c)continue;
    const distant=outdoors&&(DISTANT_COLORS.has(c)||y>58&&y<104&&c==='#b5c58c');let glow=0;
    if(!distant)for(const s of sources){const r=s.radius??150,dx=(x-s.x)/r,dy=(y-s.y)/(r*.78);glow=Math.max(glow,(s.strength??1)*Math.exp(-1.4*(dx*dx+dy*dy)));}
    const a=Math.round(Math.max(0,(distant?Math.min(ambient,.12):ambient)*(1-glow*1.15))*48)/48;
    const warm=Math.round(Math.max(0,glow-.15)*Math.min(.13,ambient*.23)*64)/64,i=(y*width+x)*4;
    shade[i]=22;shade[i+1]=30;shade[i+2]=48;shade[i+3]=Math.round(a*255);
    warmth[i]=255;warmth[i+1]=211;warmth[i+2]=137;warmth[i+3]=Math.round(warm*255);
  }
}
/** Pixel-grid view used by asset previews and silhouette regression checks. */
export function roomLighting(base:PixelGrid,daylight:number,sources:LightSource[],outdoors=false){
  const w=base[0].length,h=base.length,a=new Uint8ClampedArray(w*h*4),b=new Uint8ClampedArray(w*h*4);fillRoomLighting(base,daylight,sources,a,b,outdoors);
  return{shade:base.map((row,y)=>row.map((_,x)=>a[(y*w+x)*4+3]?`rgba(22,30,48,${a[(y*w+x)*4+3]/255})`:null)),warmth:base.map((row,y)=>row.map((_,x)=>b[(y*w+x)*4+3]?`rgba(255,211,137,${b[(y*w+x)*4+3]/255})`:null))};
}
