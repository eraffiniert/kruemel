import test from 'node:test';
import assert from 'node:assert/strict';
import {actionLayout} from '../src/core/actions.ts';
import {Motion} from '../src/core/motion.ts';
import {createState,restoreState,levelInfo,STAGES} from '../src/core/state.ts';
import {defaultHouse,sanitizeHouse,FURNITURE,furnitureInfo,furnitureDesigns,furnitureAction,RoomLife,ROOM_WIDTH} from '../src/core/house.ts';
import {characterGrid,HATS} from '../src/shared/art.ts';
import {furnitureGrid} from '../src/shared/interior-art.ts';
import {binRect} from '../src/core/desktop-items.ts';
import {binGrid} from '../src/shared/bin-art.ts';
import {OllamaClient,MODEL,TEXT_MODEL,MODELS} from '../src/services/ollama.ts';
import type {World} from '../src/shared/types.ts';
const flags={sleeping:false,focused:false,paused:false,roam:false,busy:false};
function world(left=260,right=740):World{const dock={id:'dock',kind:'dock' as const,x:left,right,y:870};return{bounds:{x:0,y:0,width:1000,height:1000},workArea:{x:0,y:0,width:1000,height:870},dock,surfaces:[dock],house:{x:550,y:870,surfaceId:'dock'},scaleFactor:2,dockSource:'window',nativeAvailable:true,permissions:{capture:false,accessibility:false},timestamp:0};}
test('The compact Dock menu keeps all actions and toys above the actual Dock, including screen corners',()=>{
 for(const x of[20,500,980])for(const count of[5,6,8]){const l=actionLayout({x,y:870},{width:1000,height:1000},count,90,870);assert.equal(l.semi,true);assert.ok(l.rect.height<=162);for(const p of l.points){assert.ok(l.rect.y+p.y+17<870);assert.ok(l.rect.x+p.x-33>=0&&l.rect.x+p.x+33<=1000);}for(let i=0;i<l.points.length;i++)for(let j=i+1;j<l.points.length;j++){const a=l.points[i],b=l.points[j];assert.ok(Math.abs(a.x-b.x)>=66||Math.abs(a.y-b.y)>=34,'Larger two-line labels must remain individually clickable');}}
 const normal=actionLayout({x:500,y:350},{width:1000,height:1000},8,90);assert.equal(normal.semi,false);assert.ok(normal.rect.width<340);assert.ok(normal.points.some(p=>p.y>normal.rect.height/2));
});
test('A released pet finds the real narrow Dock even beside or below it, without a rescue teleport',()=>{
 for(const[left,right]of[[260,740],[40,350],[650,950]])for(const height of[67,90,140])for(const x of[2,200,500,998])for(const y of[150,850,871,997])for(const velocity of[-500,0,500]){
  const w=world(left,right),m=new Motion(w,{height,footHalfWidth:height/4});m.hold();m.dragTo(x,y);m.release(velocity);
  for(let i=0;i<3600&&!m.supportId;i++)m.tick(1/120,flags);
  assert.equal(m.supportId,'dock',`${left}/${height}/${x}/${y}/${velocity}: ${m.mode},${m.x},${m.y}`);assert.equal(m.y,w.dock.y);assert.ok(m.x>=left+height/4&&m.x<=right-height/4);assert.equal(m.rescued,false);
 }
});
test('The released pet also aligns with a Dock moved during its descent',()=>{
 const m=new Motion(world(),{height:90,footHalfWidth:22});m.hold();m.dragTo(850,500);m.release();for(let i=0;i<60;i++)m.tick(1/120,flags);m.setWorld(world(100,480));for(let i=0;i<2400&&!m.supportId;i++)m.tick(1/120,flags);assert.equal(m.supportId,'dock');assert.ok(m.x<=458);assert.equal(m.rescued,false);
});
test('Removing the last two forms preserves experience while every high level now uses the sixth form',()=>{
 assert.equal(STAGES.length,6);const s=createState();s.xp=100000;const next=restoreState(JSON.parse(JSON.stringify(s)));assert.equal(next.xp,s.xp);assert.equal(levelInfo(next.xp).stage,5);assert.equal(levelInfo(next.xp).name,'Hüter');
});
test('Fitted hats preserve eyes and feet through squash, walking and all six forms; the beret has a curved crown',()=>{
 for(let stage=0;stage<6;stage++)for(const pose of['idle','walk','land','eat','perch']as const){const plain=characterGrid(pose,0,{palette:'biscuit',hat:'none',stage}),eyeY=pose==='perch'?26:23;for(const hat of HATS){if(hat.id==='leaf')continue;const g=characterGrid(pose,0,{palette:'biscuit',hat:hat.id,stage});for(const x of[18,27])assert.equal(g[eyeY][x],plain[eyeY][x],`${pose}/${hat.id}/${stage}`);assert.deepEqual(g.slice(34),plain.slice(34),`${pose}/${hat.id} feet`);}}
 const g=characterGrid('idle',0,{palette:'biscuit',hat:'beret',stage:0}),widths=g.slice(4,19).map(r=>r.filter(c=>['#b57876','#865d64','#dba28f','#a86b6b','#785762'].includes(c??'')).length).filter(Boolean);assert.ok(new Set(widths).size>=4,'The beret must have a rounded, shaded silhouette');
});
test('Furniture scale is fixed at 80 percent and real designs retain their own sizes, functions and saved identities',()=>{
 const original=defaultHouse(),migrated=sanitizeHouse({...original,furnitureScale:1.1});assert.equal(migrated.furnitureScale,.8);assert.deepEqual(migrated.furniture.map(f=>f.id),original.furniture.map(f=>f.id));migrated.furniture.forEach((f,i)=>{assert.ok(Math.abs(f.x-original.furniture[i].x)<=1);assert.ok(Math.abs(f.y-original.furniture[i].y)<=1);});
 let total=0;for(const type of FURNITURE)for(const d of furnitureDesigns(type.kind)){total++;const info=furnitureInfo(type.kind,d.id),g=furnitureGrid(type.kind,1,1,true,12,0,'country',d.id);assert.equal(g.length,info.height);assert.ok(g.every(row=>row.length===info.width));assert.ok(g.flat().some(Boolean));const h=sanitizeHouse({...original,furniture:[...original.furniture,{id:'design',kind:type.kind,design:d.id,x:999,y:999,variant:2}]});const item=h.furniture.find(f=>f.id==='design')!;assert.ok(item.x+info.width*.4<=ROOM_WIDTH-6);assert.equal(item.design,d.id==='classic'?undefined:d.id);}
 assert.equal(total,54);assert.equal(furnitureAction({id:'desk',kind:'desk',x:80,y:100,variant:0}),'type');assert.equal(furnitureAction({id:'desk',kind:'desk',design:'easel',x:80,y:100,variant:0}),'paint');
 const life=new RoomLife(()=>.5),easel={id:'desk',kind:'desk' as const,design:'easel',x:100,y:100,variant:0};life.enter(20);life.interact(easel);for(let i=0;i<800&&life.moving;i++)life.tick(.01,{...original,furniture:[...original.furniture,easel]},false,false);assert.equal(life.action,'paint');assert.equal(life.moving,false);
});
test('The detailed outdoor bin sits closer to the house and its lid opens for the real drop area',()=>{
 const w=world(),r=binRect(w);assert.ok(Math.abs(r.x+r.width/2-w.house.x)<100);assert.equal(r.y+r.height,w.house.y);const closed=binGrid('sage'),open=binGrid('sage',true);assert.ok(new Set(closed.flat().filter(Boolean)).size>=9);assert.notDeepEqual(closed,open);assert.equal(closed.length,28);assert.ok(closed.every(row=>row.length===24));
});
test('Vision, model-written speech and memory use one resident model, and resting unloads the last model',async()=>{
 const original=globalThis.fetch,requests:{model:string;keep_alive?:unknown;images?:boolean}[]=[],loaded=new Set<string>();
 const response=(v:unknown)=>new Response(JSON.stringify(v),{status:200});
 globalThis.fetch=async(url,init)=>{const route=String(url);if(route.endsWith('/api/version'))return response({version:'test'});if(route.endsWith('/api/tags'))return response({models:MODELS.map(name=>({name}))});const body=JSON.parse(String(init?.body));requests.push({model:body.model,keep_alive:body.keep_alive,images:body.messages?.some((m:{images?:string[]})=>m.images)});if(body.keep_alive===0){loaded.delete(body.model);return response({done:true});}assert.ok(loaded.size===0||loaded.has(body.model),'Do not load both models together');loaded.add(body.model);if(body.model===MODEL)return response({message:{content:JSON.stringify({category:'coding',subject:'error',description:'Eine Fehlermeldung im Editor.',focus:{x:500,y:400,label:'Fehler'},confidence:.9})}});return response({message:{content:'{"reply":"Wo ist die kleine Klammer hin?","emotion":"curious","intent":"watch"}'}});};
 const c=new OllamaClient({executable:'unused',models:'unused',data:'unused',preload:true,status(){}});
 try{const v=await c.describe('own-only',createState(),'',false,'',{checked:true,lines:[{text:'BUILD FAILED',confidence:.99,box:{x:.1,y:.1,width:.5,height:.1}}]});assert.equal(v.context.subject,'error');assert.equal(v.context.comment,'Wo ist die kleine Klammer hin?');const unproven=await c.describe('own-only',createState());assert.equal(unproven.context.subject,'code');assert.ok(!/fehler/i.test(unproven.context.description));assert.ok(requests.find(r=>r.model===MODEL&&r.images));assert.ok(requests.find(r=>r.model===MODEL&&r.keep_alive===0));assert.equal(loaded.size,1);assert.ok(loaded.has(TEXT_MODEL));await c.rest();assert.equal(loaded.size,0);}finally{c.close();globalThis.fetch=original;}
});
