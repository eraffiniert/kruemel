import type { PixelGrid } from './pixels.ts';
/** Original pixel equipment. Coordinates use a virtual foot baseline of 72. */
export function gearGrid(kind: 'jetpack' | 'parachute', frame = 0): PixelGrid {
  const grid: PixelGrid = Array.from({ length: 80 }, () => Array(64).fill(null));
  const box = (x:number,y:number,w:number,h:number,c:string) => {for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(grid[yy]&&xx>=0&&xx<64)grid[yy][xx]=c;};
  const ink='#303f48';
  if(kind==='jetpack'){
    box(5,42,14,22,ink);box(7,43,10,18,'#7f9eac');box(8,44,3,15,'#b7cdd0');box(6,47,12,3,'#526c80');box(6,57,12,3,'#526c80');
    box(4,61,6,4,ink);box(14,61,6,4,ink);box(18,45,7,3,'#957c62');box(17,57,8,3,'#957c62');
    for(const x of[5,15]){const n=frame%2?2:0;box(x,65,4,7+n,'#e99c60');box(x+1,65,2,5+n,'#f5d883');box(x+1,65,1,3,'#fff2ce');box(x+1,74+n,1,2,'#d49273');}
    box(10,49,4,4,'#e3bd76');box(11,50,2,2,'#f6e0a2');
  }else{
    for(let y=8;y<27;y++){const half=Math.min(29,Math.round(Math.sqrt(Math.max(0,1-((26-y)/19)**2))*29));box(32-half,y,half*2,1,ink);if(half>2)for(let x=34-half;x<30+half;x++)box(x,y,1,1,x<22?'#91b5a4':x<41?'#e4bb82':'#c98c83');}
    for(let x=5;x<59;x++){const scallop=Math.floor((x-5)/9)%2;box(x,26+scallop,1,2,ink);}
    for(let y=29;y<55;y++){const t=(y-29)/26;for(const [a,b]of[[7,17],[57,47],[23,17],[42,47]])box(Math.round(a+(b-a)*t),y,1,1,'#b6b4a1');}
    box(16,54,3,2,'#806f59');box(46,54,3,2,'#806f59');box(30,12,3,9,'#f4d8aa');
  }
  return grid;
}
