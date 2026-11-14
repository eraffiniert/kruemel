import type { PixelGrid } from '../shared/pixels.ts';

/** One bitmap upload, avoiding a retained Canvas command for every pixel. */
export function paintPixelCanvas(canvas:HTMLCanvasElement,grid:PixelGrid){
 canvas.width=grid[0].length;canvas.height=grid.length;
 const context=canvas.getContext('2d',{willReadFrequently:true})!,data=context.createImageData(canvas.width,canvas.height),colors=new Map<string,number[]>();
 for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
  const color=grid[y][x];if(!color)continue;let rgba=colors.get(color);
  if(!rgba){
   if(/^#[0-9a-f]{6}$/i.test(color)){const n=parseInt(color.slice(1),16);rgba=[n>>16,(n>>8)&255,n&255,255];}
   else{context.clearRect(0,0,1,1);context.fillStyle=color;context.fillRect(0,0,1,1);rgba=[...context.getImageData(0,0,1,1).data];}
   colors.set(color,rgba);
  }
  const i=(y*canvas.width+x)*4;data.data[i]=rgba[0];data.data[i+1]=rgba[1];data.data[i+2]=rgba[2];data.data[i+3]=rgba[3];
 }
 context.putImageData(data,0,0);
}
