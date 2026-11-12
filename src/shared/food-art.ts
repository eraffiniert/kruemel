import type { PixelGrid } from './pixels.ts';

/** Real bite silhouettes replace the old uniformly shrinking biscuit. */
export function biscuitGrid(bites=0):PixelGrid{
 const g:PixelGrid=Array.from({length:10},()=>Array(10).fill(null));
 for(let y=0;y<10;y++)for(let x=0;x<10;x++){
  const d=(x-4.5)**2+(y-4.5)**2;if(d>23)continue;
  if(bites>=1&&(x-9)**2+(y-2)**2<10||bites>=2&&(x-6)**2+y*y<9||bites>=3&&(x-8)**2+(y-6)**2<14)continue;
  g[y][x]=d>15?'#96704b':y<4?'#e6c184':'#c7975e';
 }
 for(const[x,y]of[[3,2],[6,4],[2,6],[5,7]])if(g[y][x]){g[y][x]='#795139';if(g[y+1]?.[x])g[y+1][x]='#b17c4c';}
 return g;
}
