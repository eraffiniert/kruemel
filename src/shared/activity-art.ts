import type { PixelGrid } from './pixels.ts';
import type { Pose } from './types.ts';
/** Hands and tools share the character's original grid and foot baseline. */
export function activityArt(g:PixelGrid,pose:Pose,frame:number,c:{body:string;deep:string;shade:string;accent:string}){
  const ink='#30352f',b=(x:number,y:number,w:number,h:number,color:string|null)=>{for(let j=Math.round(y);j<Math.round(y+h);j++)for(let i=Math.round(x);i<Math.round(x+w);i++)if(g[j]&&i>=0&&i<48)g[j][i]=color;};
  const paw=(x:number,y:number)=>{b(x,y,5,4,ink);b(x+1,y,3,2,c.body);};
  const wave=[0,1,2,1,0,-1,-2,-1][frame];
  if(pose==='wash'){
    paw(31+wave,29);paw(36-wave,29);b(30,28,10,2,'#dce9dd');b(32+frame%3,26,2,2,'#eff5df');b(39,32,1,2,'#9ec7cf');
  }else if(pose==='dry'){
    b(19,26,16,8,'#9fbfb1');b(20,27,14,2,'#dce1c8');b(22,32,10,1,'#779c90');paw(17+wave,27);paw(33-wave,27);if(frame<4)b(21,25,4,2,'#c4d7c0');
  }else if(pose==='toothbrush'){
    paw(29+wave,25);b(21+wave,25,13,1,'#94b6b1');b(21+wave,24,4,2,'#f1ecdb');b(22,26,7,2,'#e5eddd');if(frame%3===0)b(29,27,2,2,'#e9efdf');
  }else if(pose==='bathe'){
    paw(10+wave,27);paw(34-wave,26);b(17,26,13,3,'#f2efdd');for(const [x,y]of [[13,24],[31,23],[26,28]]){b(x,y,2,2,'#c4ded6');b(x,y,1,1,'#f4f3df');}
  }else if(pose==='toilet'){
    b(0,34,48,2,null);b(13,32,7,3,ink);b(29,32,7,3,ink);b(12,34,7,2,ink);b(31,34,7,2,ink);paw(12,29);paw(31,29);if(frame===2||frame===3){b(17,23,4,1,ink);b(28,23,4,1,ink);}
  }else if(pose==='flush'){
    b(31,25,9,3,ink);paw(36,22+Math.max(0,wave));paw(12,30);
  }else if(pose==='carry'){
    paw(15,29);paw(31,29);b(18,31,14,2,ink);
  }else if(pose==='pour'){
    paw(16,27);paw(31+wave,23);b(30,26,9,2,'#9dbcb8');b(37,27,2,5,'#aed6d3');
  }else if(pose==='brush'){
    paw(27+wave,28);b(29+wave,23,2,10,'#b48d5e');b(28+wave,22,5,4,'#9eb798');paw(12,30);
  }else if(pose==='vinyl'){
    b(24,25+frame%2,13,4,'#394a46');b(27,23+frame%2,7,8,'#394a46');b(29,26+frame%2,3,3,'#d9b97e');paw(20,28);paw(35,28);
  }else if(pose==='cook'){
    // A little saucepan and a spoon making a visible circular stirring motion.
    const dx=[0,1,2,1,0,-1,-2,-1][frame],dy=[0,0,1,2,2,2,1,0][frame];
    b(26,29,14,5,'#506e68');b(27,28,12,2,'#b4c5a3');b(29,29,8,1,'#d8b875');b(39,30,5,2,'#6d5841');b(28,33,10,1,'#3c5552');b(31+dx,20+dy,2,10,'#9b7752');b(30+dx,28+dy,4,2,'#ddba7b');paw(29+dx,23+dy);paw(14,30);b(28,19,1,3,'#c8d6bf');
  }else if(pose==='knead'){
    const press=[0,1,2,3,3,2,1,0][frame];b(13,33,24,2,'#a47f56');b(18,31+Math.min(1,press),13,3- Math.min(1,press),'#e3c38b');paw(17,27+press);paw(27,27+press);if(frame===3||frame===4){b(15,30,1,1,'#f5e7c4');b(34,29,1,1,'#f5e7c4');}
  }else if(pose==='reach'){
    const x=[32,34,36,39,40,39,36,33][frame],y=[30,27,24,23,23,24,27,30][frame];b(34,27,6,3,ink);paw(x,y);paw(13,30);
  }else if(pose==='shuffle'){
    const s=[0,1,2,1,0,-1,-2,-1][frame];b(0,34,48,2,null);b(16+s,34,6,2,ink);b(27-s,frame<4?33:34,6,frame<4?2:2,ink);b(17+s,34,4,1,c.deep);b(28-s,frame<4?33:34,4,1,c.deep);paw(8,27-s);paw(36,27+s);b(14,29,4,2,ink);b(32,29,4,2,ink);
  }else if(pose==='twist'){
    const s=[0,1,2,1,0,-1,-2,-1][frame];b(0,34,48,2,null);b(17-s,34,6,2,ink);b(27-s,34,6,2,ink);b(18-s,34,3,1,c.deep);b(28-s,34,3,1,c.deep);paw(8+s,24);paw(35+s,25);b(12+s,27,5,2,ink);b(31+s,28,5,2,ink);
  }else if(pose==='robot'){
    const a=Math.floor(frame/2)%4,high=[12,21,27,20][a],low=[27,22,13,20][a];
    b(7,high+2,3,Math.max(2,29-high),ink);b(8,27,9,3,ink);paw(6,high);
    b(37,low+2,3,Math.max(2,29-low),ink);b(31,27,9,3,ink);paw(36,low);
    b(0,34,48,2,null);b(16,34,6,2,ink);b(28,34,6,2,ink);b(17,34,4,1,c.deep);b(29,34,4,1,c.deep);
    b(a<2?4:42,19,2,2,c.accent);
  }else if(pose==='disco'){
    const up=frame<4,px=up?39:7,py=up?12:14;b(px+1,py+3,2,14,ink);paw(px,py);b(px+2,py-3,1,4,ink);paw(up?11:35,29);b(0,34,48,2,null);b(16,34,6,2,ink);b(28,34,6,2,ink);b(17,34,4,1,c.deep);b(29,34,4,1,c.deep);
  }
}
