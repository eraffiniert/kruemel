import type { PlaygroundProp, PropKind, Rect, World } from '../shared/types.ts';
export const PROP_LIMIT=8;
export const PROPS:{kind:PropKind;name:string;width:number;height:number}[]=[{kind:'trampoline',name:'Trampolin',width:76,height:30},{kind:'seesaw',name:'Wippe',width:100,height:37},{kind:'hoop',name:'Sprungreifen',width:54,height:88}];
export function restoreProps(value:unknown):PlaygroundProp[]{
 if(!Array.isArray(value))return[];const ids=new Set<string>();return value.slice(0,PROP_LIMIT).flatMap(p=>{if(!p||typeof p.id!=='string'||!/^[\w-]{1,64}$/.test(p.id)||ids.has(p.id)||!PROPS.some(t=>t.kind===p.kind)||![p.x,p.offset].every(Number.isFinite))return[];ids.add(p.id);return[{id:p.id,kind:p.kind,x:Math.max(0,Math.min(100000,p.x)),surfaceId:typeof p.surfaceId==='string'?p.surfaceId.slice(0,80):'dock',offset:Math.max(0,Math.min(1,p.offset)),...(Number.isSafeInteger(p.windowId)?{windowId:p.windowId}:{})}];});
}
export function placedProp(prop:PlaygroundProp,world:World,footHalf=22,bodyHeight=90):PlaygroundProp&{y:number;rect:Rect}{
 const info=PROPS.find(t=>t.kind===prop.kind)!,width=Math.round(Math.max(info.width,footHalf*2+22)),height=Math.round(prop.kind==='hoop'?Math.max(info.height,bodyHeight*1.15):info.height);
 const preferred=world.surfaces.find(s=>s.id===prop.surfaceId)??world.surfaces.find(s=>prop.windowId!==undefined&&s.windowId===prop.windowId),surface=preferred&&preferred.y>=height+4&&preferred.right-preferred.x>=width+8?preferred:world.dock;
 const margin=Math.min(width/2+4,(surface.right-surface.x)/2),x=Math.max(surface.x+margin,Math.min(surface.right-margin,surface.x+prop.offset*(surface.right-surface.x)));
 return{...prop,surfaceId:surface.id,x,y:surface.y,rect:{x:x-width/2,y:surface.y-height,width,height}};
}
export function dropProp(prop:PlaygroundProp,x:number,y:number,world:World,footHalf=22,bodyHeight=90):PlaygroundProp{
 const info=PROPS.find(t=>t.kind===prop.kind)!,width=Math.max(info.width,footHalf*2+22),height=prop.kind==='hoop'?Math.max(info.height,bodyHeight*1.15):info.height,surface=world.surfaces.filter(s=>s.right-s.x>=width+8&&s.y>=height+4&&x>=s.x&&x<=s.right&&s.y>=y-16).sort((a,b)=>a.y-b.y)[0]??world.dock;
 const placed=placedProp({...prop,surfaceId:surface.id,windowId:surface.windowId,offset:(x-surface.x)/Math.max(1,surface.right-surface.x)},world,footHalf,bodyHeight);
 return{id:prop.id,kind:prop.kind,x:placed.x,surfaceId:surface.id,offset:(placed.x-surface.x)/Math.max(1,surface.right-surface.x),...(surface.windowId?{windowId:surface.windowId}:{})};
}
