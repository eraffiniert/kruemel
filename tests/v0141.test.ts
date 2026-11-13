import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultHouse, sanitizeHouse, zoneHouse, furnitureInfo, FURNITURE_SCALE, RoomLife } from '../src/core/house.ts';
import { roomBounds } from '../src/core/room-layout.ts';
import { zoneGrid } from '../src/shared/living-art.ts';
import { roomLighting, fillRoomLighting } from '../src/shared/room-lighting.ts';
import { hasIntention } from '../src/shared/intention-art.ts';
import { validHitReport } from '../src/shared/geometry.ts';
import { appSurfaces } from '../src/core/app-platforms.ts';
import { createWorld } from '../src/core/platforms.ts';
import { Motion } from '../src/core/motion.ts';
import type { AppLayout, NativeFrame, HouseZone } from '../src/shared/types.ts';

test('Night lighting never paints transparent roof corners or pixels outside a smaller room',()=>{
  for(const zone of ['home','attic','garden','kitchen','bathroom'] as HouseZone[]){
    const base=zoneGrid(defaultHouse(),zone,true),b=roomBounds(zone),light=roomLighting(base,.1,[{x:106,y:95}]);
    let transparent=0;
    base.forEach((row,y)=>row.forEach((c,x)=>{if(!c){transparent++;assert.equal(light.shade[y][x],null);assert.equal(light.warmth[y][x],null);}if(zone==='kitchen'||zone==='bathroom'){if(x<b.x||x>=b.x+b.width||y<b.y)assert.equal(c,null);}}));
    if(zone!=='garden')assert.ok(transparent>100);
  }
});

test('One lamp illuminates at least half the living room instead of a narrow cone',()=>{
  const base=zoneGrid(defaultHouse(),'home',true),off=roomLighting(base,.1,[]),on=roomLighting(base,.1,[{x:106,y:95}]);let total=0,brighter=0;
  const alpha=(c:string|null)=>c?Number(c.split(',').at(-1)!.replace(')','')):0;
  for(let y=25;y<139;y++)for(let x=4;x<252;x++)if(base[y][x]){total++;if(alpha(off.shade[y][x])-alpha(on.shade[y][x])>.18)brighter++;}
  assert.ok(brighter/total>.5);
});

test('Compact kitchen and bathroom migration preserves instance identities and is idempotent',()=>{
  const old=defaultHouse();old.layoutVersion=3;
  // A saved 0.14 room uses full-width coordinates; the main room is untouched.
  old.rooms!.kitchen![0].x=60;old.rooms!.bathroom![0].x=65;
  const ids=Object.fromEntries(Object.entries(old.rooms!).map(([z,items])=>[z,items!.map(f=>f.id)])),next=sanitizeHouse(old);
  assert.deepEqual(next.furniture,sanitizeHouse({...old,rooms:undefined}).furniture);
  for(const zone of ['kitchen','bathroom']as const){const b=roomBounds(zone);assert.ok(b.width<=192);assert.deepEqual(next.rooms![zone]!.map(f=>f.id),ids[zone]);for(const f of next.rooms![zone]!){const half=furnitureInfo(f).width*FURNITURE_SCALE/2;assert.ok(f.x-half>=b.x+5&&f.x+half<=b.x+b.width-5);}}
  assert.deepEqual(sanitizeHouse(next),next);
});

test('A plain room walk has no intention bubble; a deliberate painting or sleeping plan does',()=>{
  const house=zoneHouse(defaultHouse(),'attic'),life=new RoomLife(()=>.5);life.enter(40);life.walkTo(140);assert.ok(life.moving);assert.equal(hasIntention(life.intention),false);
  life.interact(house.furniture.find(f=>f.kind==='desk')!,house);assert.equal(life.intention,'paint');assert.equal(hasIntention(life.intention),true);
  const home=defaultHouse();life.interact(home.furniture.find(f=>f.kind==='bed')!,home);assert.equal(life.intention,'bed');
});

test('Large on-screen interiors retain clickable regions, while oversized invalid reports are rejected',()=>{
  const viewport={x:0,y:0,width:1920,height:1080};assert.ok(validHitReport({dragging:false,regions:[{x:20,y:200,width:1306,height:734}]},viewport,true));assert.equal(validHitReport({dragging:false,regions:[{x:0,y:0,width:10000,height:9000}]},viewport,true),false);
});

const now=10000,viewport={x:0,y:0,width:1200,height:800},window={id:11,pid:1234,bundle:'test.app',app:'Own fixture',frame:{x:100,y:100,width:900,height:600}};
const layout=():AppLayout=>({complete:true,at:now,windowId:11,windowFrame:{...window.frame},nodes:[
  {key:'card',role:'AXGroup',frame:{x:200,y:400,width:600,height:100},solid:false,platform:true},
  {key:'text',role:'AXStaticText',frame:{x:200,y:220,width:600,height:80},solid:true,platform:false},
]});
test('Internal app ledges require complete fresh geometry and clearance for the entire current body',()=>{
  assert.equal(appSurfaces(layout(),[window],viewport,80,20,now).length,1);
  assert.equal(appSurfaces(layout(),[window],viewport,160,38,now).length,0,'large body intersects text above');
  const partial=layout();partial.nodes.push({key:'label',role:'AXStaticText',frame:{x:440,y:325,width:140,height:40},solid:true,platform:false});
  const spans=appSurfaces(partial,[window],viewport,80,20,now);assert.equal(spans.length,2);assert.ok(spans.every(s=>s.right<440||s.x>580));
  assert.deepEqual(appSurfaces({...layout(),occluders:[{x:100,y:300,width:900,height:200}]},[window],viewport,80,20,now),[],'a visible menu also blocks standing');
  assert.deepEqual(appSurfaces({...layout(),complete:false},[window],viewport,80,20,now),[]);
  assert.deepEqual(appSurfaces(layout(),[window],viewport,80,20,now+4000),[]);
  assert.deepEqual(appSurfaces(layout(),[{...window,frame:{...window.frame,x:110}}],viewport,80,20,now),[]);
  assert.deepEqual(appSurfaces(layout(),[{...window,id:22},window],viewport,80,20,now),[],'front windows block both the ledge and its headroom');
});

test('Missing accessibility or switching internal app paths off cannot create app ledges',()=>{
  const native:NativeFrame={screens:[],windows:[window],activeApp:{bundle:window.bundle,name:window.app},dock:null,permissions:{capture:false,accessibility:false},timestamp:Date.now(),appLayout:{...layout(),at:Date.now()}};
  const options={bodyHeight:80,footHalfWidth:20,housePosition:.75,windows:true,insideApps:true};
  assert.equal(createWorld(viewport,viewport,1,native,options).surfaces.some(s=>s.kind==='content'),false);
  native.permissions.accessibility=true;assert.ok(createWorld(viewport,viewport,1,native,options).surfaces.some(s=>s.kind==='content'));
  assert.equal(createWorld(viewport,viewport,1,native,{...options,insideApps:false}).surfaces.some(s=>s.kind==='content'),false);
});

test('Losing an internal element releases the pet safely instead of snapping to its window top',()=>{
  const native:NativeFrame={screens:[],windows:[window],activeApp:{bundle:window.bundle,name:window.app},dock:null,permissions:{capture:false,accessibility:true},timestamp:Date.now(),appLayout:{...layout(),at:Date.now()}};
  const world=createWorld(viewport,viewport,1,native,{bodyHeight:80,footHalfWidth:20,housePosition:.75,windows:true,insideApps:true}),s=world.surfaces.find(s=>s.kind==='content')!,motion=new Motion(world,{height:80,footHalfWidth:20},()=>.5);
  motion.supportId=s.id;motion.x=300;motion.y=s.y;motion.mode='idle';motion.setWorld({...world,surfaces:world.surfaces.filter(s=>s.kind!=='content')});assert.equal(motion.mode,'fall');assert.equal(motion.supportId,null);assert.equal(motion.y,400);
  for(let i=0;i<600;i++)motion.tick(1/60,{sleeping:false,focused:false,paused:false,roam:false,busy:true});assert.equal(motion.supportId,world.dock.id);
});

test('Patio lamps illuminate nearby objects while the distant night sky keeps its own color',()=>{const base=[['#34475f','#c4a273']],off=roomLighting(base,.1,[],true),on=roomLighting(base,.1,[{x:1,y:0,radius:200}],true);assert.equal(on.shade[0][0],off.shade[0][0]);assert.equal(on.warmth[0][0],null);assert.notEqual(on.shade[0][1],off.shade[0][1]);});

test('Reusable light buffers erase old room pixels when the next silhouette changes',()=>{const a=new Uint8ClampedArray(8),b=new Uint8ClampedArray(8);fillRoomLighting([['#c4a273','#c4a273']],.1,[],a,b);assert.ok(a[3]>0&&a[7]>0);fillRoomLighting([[null,'#c4a273']],.1,[],a,b);assert.deepEqual([...a.slice(0,4)],[0,0,0,0]);assert.ok(a[7]>0);});
