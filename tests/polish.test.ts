import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, restoreState } from '../src/core/state.ts';
import { defaultHouse, furnitureDesigns, furnitureSeat, furnitureAction, RoomLife, roomPoint, sanitizeHouse, ROOM_WIDTH, ROOM_HEIGHT, ROOM_LAYOUT_VERSION } from '../src/core/house.ts';
import { characterGrid, FOOT_BASELINE, HATS } from '../src/shared/art.ts';
import { animationSample, mealSample, MEAL_SECONDS } from '../src/shared/animation.ts';
import { biscuitGrid } from '../src/shared/food-art.ts';
import { FallingCookie } from '../src/core/cookie.ts';
import { returnThrow, returnsToPlayer } from '../src/core/toy-return.ts';
import type { Furnishing, World } from '../src/shared/types.ts';

test('A version0.10 layout expands once across all rooms, retaining identities, styles, care and memories',()=>{
 const old=createState(0);old.xp=1234;old.house={...defaultHouse(),layoutVersion:2,furniture:[{id:'bed',kind:'bed',x:38,y:102,variant:0},{id:'arm',kind:'sofa',design:'armchair',x:100,y:94,variant:2}],rooms:{attic:[{id:'art',kind:'desk',design:'easel',x:145,y:98,variant:1}],garden:[{id:'tree',kind:'plant',design:'bonsai',x:148,y:98,variant:0}]}};old.room={inside:true,zone:'attic',x:100,action:'read'};
 const next=restoreState(old,1000);assert.equal(next.xp,1234);assert.equal(next.house.layoutVersion,ROOM_LAYOUT_VERSION);assert.equal(next.house.furnitureScale,.8);assert.equal(next.house.furniture[1].id,'arm');assert.equal(next.house.furniture[1].design,'armchair');assert.equal(next.house.furniture[1].variant,2);assert.ok(next.house.furniture[1].x>100);assert.equal(next.house.rooms!.attic![0].id,'art');assert.ok(next.house.rooms!.attic![0].x>145);assert.equal(next.house.rooms!.garden![0].id,'tree');assert.equal(next.room.zone,'attic');assert.equal(next.room.x,roomPoint(100,0,2).x);assert.deepEqual(sanitizeHouse(next.house),next.house);assert.deepEqual(restoreState(next,1000).house,next.house);assert.deepEqual(next.memory,old.memory);assert.equal(ROOM_WIDTH*ROOM_HEIGHT/(192*112)>1.7,true);
});

test('Every chair and sofa uses its true center, including the formerly offset reading armchair',()=>{
 for(const kind of['chair','sofa']as const)for(const design of furnitureDesigns(kind)){
  const item:Furnishing={id:'seat',kind,design:design.id,x:150,y:130,variant:0},house={...defaultHouse(),furniture:[...defaultHouse().furniture,item]},life=new RoomLife(()=>.5);life.enter(30);life.interact(item);
  for(let i=0;i<1000&&life.moving;i++)life.tick(.01,house,false,false,false);
  assert.equal(life.target,150,kind+'/'+design.id);assert.equal(life.x,150);assert.equal(life.action,furnitureAction(item));const seat=furnitureSeat(item)!;assert.equal(seat.x,150);assert.ok(seat.y<130&&seat.y>105);
 }
});

test('Eight-frame walking, eating and gestures keep a grounded foot through every hat and evolution',()=>{
 for(const pose of['walk','eat','land','throw','read','drink','type','wave','dance','stretch']as const)for(let stage=0;stage<6;stage++)for(let frame=0;frame<8;frame++)for(const hat of HATS){const grid=characterGrid(pose,frame,{palette:'biscuit',hat:hat.id,stage}),bottom=grid.reduce((max,row,y)=>row.some(Boolean)?y:max,-1);assert.equal(bottom,FOOT_BASELINE-1,`${pose}/${stage}/${frame}/${hat.id}`);}
 for(const pose of['idle','walk','land','eat','throw','sleep']as const)for(let t=0;t<7;t+=.07){const a=animationSample(pose,t);assert.ok(Number.isInteger(a.frame)&&a.frame>=0&&a.frame<8);assert.ok(a.scaleY>.8&&a.scaleY<1.1);assert.ok(a.scaleX>.9&&a.scaleX<1.15);}
});

test('A meal has lift, bites and chewing before actual feeding; bite shapes lose real pixels',()=>{
 const phases=new Set<string>(),bites:number[]=[];for(let t=0;t<MEAL_SECONDS;t+=.01){const s=mealSample(t);phases.add(s.phase);bites.push(s.bites);}for(const p of['reach','lift','bite','chew','swallow','content'])assert.ok(phases.has(p));assert.ok(bites.every((n,i)=>!i||n>=bites[i-1]));const counts=[0,1,2,3].map(n=>biscuitGrid(n).flat().filter(Boolean).length);assert.ok(counts.every((n,i)=>!i||n<counts[i-1]));
 const dock={id:'dock',kind:'dock' as const,x:0,right:1000,y:700},cookie=new FallingCookie({id:'food',x:200,y:689,at:0});cookie.settled=true;cookie.surfaceId=dock.id;for(let i=0;i<Math.floor((MEAL_SECONDS-.05)*120);i++)assert.equal(cookie.tick(1/120,dock,true),false);let ate=false;for(let i=0;i<20;i++)ate=cookie.tick(1/120,dock,true)||ate;assert.equal(ate,true);
});

test('Returned balls, frisbees and planes clear the original window and reach real ground; grabbing resets the throw',()=>{
 const dock={id:'dock',kind:'dock' as const,x:100,right:1100,y:850},ledge={id:'window:1',kind:'window' as const,x:300,right:850,y:300},world={bounds:{x:0,y:0,width:1200,height:960},surfaces:[dock,ledge],dock}as World;
 for(const kind of['ball','frisbee','plane']as const){assert.equal(returnsToPlayer(kind),true);const launch=returnThrow(kind,world,{x:600,y:300,surfaceId:ledge.id},240),p=new FallingCookie({id:'same-toy',x:600,y:289,kind,at:0});p.grab();p.dragTo(launch.x,launch.y);p.release(launch.vx,launch.vy,launch.ignoreSurfaceId);for(let i=0;i<10000&&!p.settled;i++)p.tick(1/120,dock,false,false,world.surfaces,1200);assert.equal(p.id,'same-toy');assert.equal(p.surfaceId,dock.id,kind);assert.equal(p.y,839);p.grab();p.dragTo(600,220);p.release(0,0);for(let i=0;i<3000&&!p.settled;i++)p.tick(1/120,dock,false,false,world.surfaces,1200);assert.equal(p.surfaceId,ledge.id,'Manual throw catches the window again');}
 assert.equal(returnsToPlayer('plush'),false);assert.equal(returnsToPlayer('mouse'),false);
});
