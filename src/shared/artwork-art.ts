import type { Subject } from './types.ts';
import type { PixelGrid } from './pixels.ts';
/** Small deterministic drawing, progressively revealed on the actual easel. */
export function artworkGrid(subject:Subject,seed:number,progress=8):PixelGrid{
 const g:PixelGrid=Array.from({length:24},()=>Array(24).fill('#eee1bd')),b=(x:number,y:number,w:number,h:number,c:string)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(g[yy]?.[xx])g[yy][xx]=c;};
 const strokes:Array<()=>void>=subject==='nature'?[()=>b(2,3,20,16,'#b7d0c2'),()=>b(2,16,20,5,'#9bb084'),()=>b(11,6,2,14,'#78906a'),()=>b(6,9,6,3,'#94af79'),()=>b(13,6,6,3,'#8da777'),()=>b(13,13,6,3,'#829c72'),()=>b(17,4,3,3,'#e5c586'),()=>b(5,18,3,2,'#d7ac8d')]:subject==='animal'?[()=>b(2,3,20,18,'#c3d1b0'),()=>b(5,12,14,8,'#b49d78'),()=>b(6,5,3,10,'#b49d78'),()=>b(14,4,3,10,'#b49d78'),()=>b(8,14,1,2,'#55543e'),()=>b(14,14,1,2,'#55543e'),()=>b(10,18,3,1,'#d9bd97'),()=>b(3,20,18,1,'#9eb890')]:[()=>b(2,3,20,18,'#a4bdb7'),()=>b(4,5,6,8,'#d1ac86'),()=>b(11,9,7,10,'#8ba080'),()=>b(15,4,5,4,'#e2c17d'),()=>b(3,17,11,4,'#bd9680'),()=>b(7,10,4,5,'#d9c19c'),()=>b(17,13,3,5,'#c49d8d'),()=>b(3,20,18,1,'#8eab98')];
 for(let i=0;i<Math.min(8,progress);i++)strokes[i]();const tones:Record<string,string>=seed%2?{'#b7d0c2':'#b2c9c6','#9bb084':'#91aa85','#a4bdb7':'#abb6c4','#c3d1b0':'#d0c5aa'}:{};return g.map(row=>row.map(c=>c?tones[c]??c:null));
}
