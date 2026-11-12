import type { Surface, ToyKind, World } from '../shared/types.ts';
export const returnsToPlayer=(kind:ToyKind|undefined)=>kind==='ball'||kind==='frisbee'||kind==='plane';
/** A bounded ballistic throw; lower windows can intercept it naturally. */
export function returnThrow(kind:ToyKind,world:World,from:{x:number;y:number;surfaceId:string|null},preferredX:number){
 const source=world.surfaces.find(s=>s.id===from.surfaceId),lower=world.surfaces.filter(s=>s.y>(source?.y??from.y)+35&&s.right-s.x>50);
 const landing:Surface=lower.find(s=>s.id===world.dock.id)??lower.sort((a,b)=>a.y-b.y)[0]??world.dock;
 const x=Math.max(landing.x+20,Math.min(landing.right-20,Number.isFinite(preferredX)?preferredX:from.x+110));
 const startY=from.y-26,dy=Math.max(12,landing.y-11-startY),gravity=kind==='plane'?220:kind==='frisbee'?520:920,vy=kind==='plane'?-130:-175;
 let time=(-vy+Math.sqrt(vy*vy+2*gravity*dy))/gravity;
 if(kind==='plane'){const toLimit=(110-vy)/gravity,first=vy*toLimit+gravity*toLimit*toLimit/2;if(dy>first)time=toLimit+(dy-first)/110;}
 // Aim for where the toy settles, allowing for its visible bounces. This keeps
 // a friendly return from rolling straight off a narrow Dock after first impact.
 const impact=kind==='plane'?110:Math.sqrt(vy*vy+2*gravity*dy),bounce=kind==='ball'?.58:.28,q=.45*bounce,count=kind==='ball'?5:2;
 time+=2*impact/gravity*q*(1-q**count)/(1-q);
 return{x:from.x,y:startY,vx:Math.max(-650,Math.min(650,(x-from.x)/Math.max(.2,time))),vy,landingId:landing.id,ignoreSurfaceId:source&&source.id!==world.dock.id?source.id:null};
}
