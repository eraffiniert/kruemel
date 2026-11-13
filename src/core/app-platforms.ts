import type { AppLayout, NativeFrame, Rect, Surface } from '../shared/types.ts';

/** Conservatively subtract every visible object from the body's entire vertical clearance. */
export function appSurfaces(layout:AppLayout|null|undefined,windows:NativeFrame['windows'],viewport:Rect,height:number,half:number,now=Date.now()):Surface[]{
  if(!layout?.complete||now-layout.at>3500||layout.at>now+1000||layout.nodes.length>360)return [];
  const rank=windows.findIndex(w=>w.id===layout.windowId),window=windows[rank];if(!window)return [];
  const r=window.frame,b=layout.windowFrame;
  if(['x','y','width','height'].some(k=>Math.abs(r[k as keyof Rect]-b[k as keyof Rect])>2))return [];
  const valid=(r:Rect)=>[r.x,r.y,r.width,r.height].every(Number.isFinite)&&r.width>0&&r.height>0;
  if(!layout.nodes.every(n=>valid(n.frame))||(layout.occluders?.length??0)>96||!layout.occluders?.every(valid)&&layout.occluders!==undefined)return [];
  const cut=(spans:[number,number][],left:number,right:number):[number,number][]=>spans.flatMap(([a,b])=>right<=a||left>=b?[[a,b]]:[...(left>a?[[a,Math.min(left,b)]as[number,number]]:[]),...(right<b?[[Math.max(right,a),b]as[number,number]]:[])]);
  const headHalf=Math.max(half,height*.67),edgeInset=headHalf-half;
  const result:Surface[]=[];
  for(const node of layout.nodes){
    const f=node.frame,y=f.y;if(!node.platform||f.width<half*2+28||f.height<3||y-height-8<Math.max(r.y+26,viewport.y)||y>Math.min(r.y+r.height,viewport.y+viewport.height)-12)continue;
    let spans:[number,number][]=[[Math.max(f.x,r.x+4,viewport.x),Math.min(f.x+f.width,r.x+r.width-4,viewport.x+viewport.width)]];
    for(const o of layout.nodes){if(o===node||!o.solid)continue;const q=o.frame;if(q.y<y-1&&q.y+q.height>y-height-8)spans=cut(spans,q.x-headHalf-4,q.x+q.width+headHalf+4);}
    for(const q of layout.occluders??[]){if(q.y<y+3&&q.y+q.height>y-height-8)spans=cut(spans,q.x-headHalf-3,q.x+q.width+headHalf+3);}
    for(const front of windows.slice(0,rank)){const q=front.frame;if(q.y<y+3&&q.y+q.height>y-height-8)spans=cut(spans,q.x-headHalf-3,q.x+q.width+headHalf+3);}
    for(const[a,b]of spans){if(b-a<headHalf*2+20)continue;if(result.some(s=>Math.abs(s.y-(y-viewport.y))<4&&Math.abs(s.x-(a-viewport.x))<8))continue;result.push({id:`content:${window.id}:${node.key}:${Math.round(a-f.x)}`,kind:'content',x:a-viewport.x+edgeInset,right:b-viewport.x-edgeInset,y:y-viewport.y,windowId:window.id,app:window.app,frame:{...r,x:r.x-viewport.x,y:r.y-viewport.y}});if(result.length>=12)return result;}
  }
  return result;
}
