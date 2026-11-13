import type { LookDirection, PlaygroundProp, Pose, PropKind, Rect, World } from '../shared/types.ts';
export const PROP_LIMIT=8;
export const PROPS:{kind:PropKind;name:string;width:number;height:number}[]=[{kind:'trampoline',name:'Trampolin',width:76,height:30},{kind:'seesaw',name:'Wippe',width:100,height:37},{kind:'hoop',name:'Sprungreifen',width:54,height:88},{kind:'swing',name:'Schaukel',width:130,height:170},{kind:'slide',name:'Rutsche',width:136,height:84},{kind:'carousel',name:'Karussell',width:114,height:38}];
export const choreographed=(kind:PropKind)=>['swing','slide','carousel'].includes(kind);
export function propSize(kind:PropKind,footHalf=22,bodyHeight=90){
 const p=PROPS.find(p=>p.kind===kind)!;return{width:Math.round(Math.max(p.width,footHalf*2+(kind==='swing'?84:22))),height:Math.round(kind==='hoop'?Math.max(p.height,bodyHeight*1.15):kind==='swing'?Math.max(p.height,bodyHeight*1.9):p.height)};
}
export function restoreProps(value:unknown):PlaygroundProp[]{
 if(!Array.isArray(value))return[];const ids=new Set<string>();return value.slice(0,PROP_LIMIT).flatMap(p=>{if(!p||typeof p.id!=='string'||!/^[\w-]{1,64}$/.test(p.id)||ids.has(p.id)||!PROPS.some(t=>t.kind===p.kind)||![p.x,p.offset].every(Number.isFinite))return[];ids.add(p.id);return[{id:p.id,kind:p.kind,x:Math.max(0,Math.min(100000,p.x)),surfaceId:typeof p.surfaceId==='string'?p.surfaceId.slice(0,80):'dock',offset:Math.max(0,Math.min(1,p.offset)),...(Number.isSafeInteger(p.windowId)?{windowId:p.windowId}:{})}];});
}
export function placedProp(prop:PlaygroundProp,world:World,footHalf=22,bodyHeight=90):PlaygroundProp&{y:number;rect:Rect}{
 const{width,height}=propSize(prop.kind,footHalf,bodyHeight),clearance=prop.kind==='slide'?height+bodyHeight:Math.max(height,bodyHeight);
 const preferred=world.surfaces.find(s=>s.id===prop.surfaceId)??world.surfaces.find(s=>prop.windowId!==undefined&&s.windowId===prop.windowId),surface=preferred&&preferred.y>=clearance+8&&preferred.right-preferred.x>=width+8?preferred:world.dock;
 const margin=Math.min(width/2+4,(surface.right-surface.x)/2),x=Math.max(surface.x+margin,Math.min(surface.right-margin,surface.x+prop.offset*(surface.right-surface.x)));
 return{...prop,surfaceId:surface.id,x,y:surface.y,rect:{x:x-width/2,y:surface.y-height,width,height}};
}
export function dropProp(prop:PlaygroundProp,x:number,y:number,world:World,footHalf=22,bodyHeight=90):PlaygroundProp{
 const{width,height}=propSize(prop.kind,footHalf,bodyHeight),clearance=prop.kind==='slide'?height+bodyHeight:Math.max(height,bodyHeight),surface=world.surfaces.filter(s=>s.right-s.x>=width+8&&s.y>=clearance+8&&x>=s.x&&x<=s.right&&s.y>=y-16).sort((a,b)=>a.y-b.y)[0]??world.dock;
 const placed=placedProp({...prop,surfaceId:surface.id,windowId:surface.windowId,offset:(x-surface.x)/Math.max(1,surface.right-surface.x)},world,footHalf,bodyHeight);
 return{id:prop.id,kind:prop.kind,x:placed.x,surfaceId:surface.id,offset:(placed.x-surface.x)/Math.max(1,surface.right-surface.x),...(surface.windowId?{windowId:surface.windowId}:{})};
}
export function propApproach(kind:PropKind,rect:Rect){return rect.x+rect.width*(kind==='slide'?.18:.5);}
/** Actor and apparatus share the same phase/coordinates, including the seat. */
export function propPerformance(kind:PropKind,r:Rect,age:number):{x:number;y:number;pose:Pose;view:LookDirection;facing:number;frame:number;rotation:number;done:boolean}{
 const ease=(t:number)=>{const p=Math.max(0,Math.min(1,t));return p*p*(3-2*p);},base=r.y+r.height,cx=r.x+r.width/2;
 if(kind==='slide'){
  const climb=ease(age/1.6),slide=ease((age-1.95)/1.05),x=age<1.6?propApproach(kind,r)+r.width*.1*climb:r.x+r.width*(.28+.61*slide),y=base-r.height*.72*(age<1.6?climb:1-slide);
  return{x,y,pose:age<1.6?'climb':age<1.95?'sit':'perch',view:'side',facing:1,frame:age>1.95?1:0,rotation:0,done:age>=3.4};
 }
 if(kind==='swing'){
  const t=Math.max(0,Math.min(4.8,age-.6)),frame=Math.floor(t/2.4*16)%16,angle=Math.sin(frame*Math.PI/8)*.36,seatX=cx+Math.sin(angle)*r.width*52/60,seatY=r.y+r.height*(7+Math.cos(angle)*52)/80;
  const mount=ease(age/.6),leave=ease((age-5.4)/.6),y=base+(seatY-base)*mount*(1-leave),x=cx+(seatX-cx)*mount*(1-leave);
  return{x,y,pose:age<.6||age>5.4?'jump':'perch',view:'front',facing:1,frame,rotation:age<.6||age>5.4?0:-angle*.15,done:age>=6};
 }
 const t=Math.max(0,Math.min(3.2,age-.4)),angle=t*Math.PI*1.8,frame=Math.floor(t*8)%8,mount=ease(age/.4),leave=ease((age-3.6)/.4),p=mount*(1-leave),views:LookDirection[]=['front','quarter','side','back','side','quarter'];
 return{x:cx+Math.sin(angle)*r.width*.16*p,y:base-(13+Math.cos(angle)*3)*p,pose:age<.4||age>3.6?'jump':'proud',view:views[Math.floor(t*4)%views.length],facing:Math.cos(angle)>=0?1:-1,frame,rotation:Math.sin(angle)*.035,done:age>=4};
}
