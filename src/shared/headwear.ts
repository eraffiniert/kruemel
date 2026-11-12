import type { PixelGrid } from './pixels.ts';
import type { HatName, Pose } from './types.ts';
/** Attach accessories to the actual crown, including squashed and leaning poses. */
export function fitHeadwear(grid:PixelGrid,hat:HatName,bodyColors:string[],pose:Pose){
  if(hat==='none'||hat==='leaf')return;
  const ink='#30352f',body=new Set(bodyColors);let top=16;
  for(let y=8;y<26;y++)if(grid[y].slice(20,29).filter(c=>c&&body.has(c)).length>=4){top=y;break;}
  const brim=Math.min(top+2,pose==='perch'||pose==='sleep'?22:19),row=grid[Math.min(28,brim+1)],xs=row.map((c,x)=>c&&x>=12&&x<=36?x:-1).filter(x=>x>=0);
  const center=Math.round(xs.length?(xs[0]+xs.at(-1)!)/2:24),span=Math.max(14,Math.min(24,xs.length?xs.at(-1)!-xs[0]+1:18));
  const box=(x:number,y:number,w:number,h:number,c:string)=>{for(let yy=Math.round(y);yy<Math.round(y+h);yy++)for(let xx=Math.round(x);xx<Math.round(x+w);xx++)if(grid[yy]&&xx>=0&&xx<48)grid[yy][xx]=c;};
  const dome=(widths:number[],color:string,shade:string,shift=0)=>widths.forEach((w,i)=>{const x=center+shift-Math.floor(w/2),y=brim-widths.length+i;box(x,y,w,1,ink);if(w>3){box(x+1,y,w-2,1,color);box(x+w-3,y,2,1,shade);}});
  const band=(width:number,color:string,shade:string)=>{for(let x=-Math.floor(width/2);x<=Math.floor(width/2);x++){const y=brim+(Math.abs(x)>width*.32?1:2);box(center+x,y,1,2,ink);box(center+x,y,1,1,Math.abs(x)>width*.32?shade:color);}};
  if(hat==='beret'){
    dome([6,12,18,span+2,span+4,span+4,span+2,span-2],'#b57876','#865d64',2);
    box(center+4,brim-11,2,3,ink);box(center+4,brim-10,1,2,'#c99787');
    box(center-4,brim-7,8,1,'#dba28f');box(center-7,brim-5,3,1,'#dba28f');band(span-2,'#a86b6b','#785762');
  }else if(hat==='beanie'){
    dome([8,12,16,span,span+2,span+2,span+2],'#91afa8','#73978e');band(span+2,'#bbd1bd','#88a99b');
    box(center-2,brim-11,5,4,ink);box(center-1,brim-10,3,2,'#e5b276');for(let x=-6;x<=6;x+=3)box(center+x,brim-5,1,4,'#73978e');
  }else if(hat==='cowboy'){
    dome([10,14,14,16,16,16,16,16],'#bb8856','#98724e');box(center-5,brim-7,6,1,'#d8ad6a');
    box(center-8,brim-1,17,2,'#725944');band(span+8,'#cf9c5e','#a4784b');
    for(const side of[-1,1]){box(center+side*(span/2+4)-1,brim-1,3,3,ink);box(center+side*(span/2+4),brim-1,1,1,'#d9b477');}
  }else if(hat==='crown'){
    dome([span,span,span,span],'#e4bd62','#bc934f');band(span,'#ebcf81','#be9a59');
    for(const[x,high]of[[-7,8],[0,11],[7,8]]){box(center+x-1,brim-high,3,high-3,ink);box(center+x,brim-high+1,1,high-4,'#e4bd62');}
    for(const[x,c]of[[-6,'#da9283'],[0,'#87b6a8'],[6,'#da9283']]as const)box(center+x,brim-2,2,2,c);
  }else if(hat==='wizard'){
    dome(Array.from({length:14},(_,i)=>2+Math.floor(i*.6)*2),'#7d80ac','#62678d',-1);band(span+5,'#a2a1c6','#7c7fa8');
    box(center-2,brim-8,3,1,'#f2d27c');box(center-1,brim-9,1,3,'#f2d27c');
  }else if(hat==='headphones'){
    const half=Math.ceil(span/2)+2;dome([span-4,span,span+2],'#6f8898','#506a7b');
    for(const side of[-1,1]){const x=center+side*half;box(x-1,brim-1,3,9,ink);box(x-2,brim+5,5,7,ink);box(x-1,brim+6,3,4,'#a7beb6');box(x,brim+7,1,3,'#d2d9bd');}
  }else if(hat==='flower'){
    band(span,'#789562','#587f57');for(const x of[-7,0,7]){const y=brim+(Math.abs(x)>4?0:-2);box(center+x-2,y-2,5,3,'#dba69e');box(center+x-1,y-3,3,5,'#e6b6a3');box(center+x,y-1,1,1,'#f4d987');}
  }else if(hat==='detective'){
    dome([8,14,span,span+2,span+2,span+2],'#b8956b','#8d7055');band(span+5,'#d3b181','#947657');
    for(let x=-7;x<9;x+=4)box(center+x,brim-4,1,4,'#826e57');box(center-1,brim-8,2,8,'#ddc49b');
    box(center-3,brim-9,6,2,ink);box(center-2,brim-9,4,1,'#c6a276');
  }else if(hat==='cap'){
    dome([8,12,16,span,span+1,span+1],'#698f91','#4e777d');band(span,'#789da1','#496e75');
    box(center+4,brim+1,span/2+4,2,ink);box(center+5,brim+1,span/2+2,1,'#8eafb1');box(center-2,brim-4,4,3,'#f1d18a');
  }else if(hat==='frog'){
    dome([span-5,span-1,span+2,span+2,span+2],'#81a671','#608c61');band(span+2,'#9bbb83','#608c61');
    for(const x of[-7,7]){box(center+x-3,brim-9,6,5,ink);box(center+x-2,brim-9,4,4,'#9bbb83');box(center+x,brim-8,1,2,ink);}box(center-4,brim-1,8,1,'#466648');
  }
}
