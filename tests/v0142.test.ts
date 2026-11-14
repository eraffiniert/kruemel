import test from 'node:test';
import assert from 'node:assert/strict';
import { portals, wallFloor, DOOR_HEIGHT, DOOR_WIDTH, doorOpenness } from '../src/core/portals.ts';
import { defaultHouse, zoneHouse, furnitureSeat, RoomLife } from '../src/core/house.ts';
import { flatFurniture, furnitureDepth, residentDepth } from '../src/core/room-depth.ts';
import { fridgeSample, FRIDGE_SECONDS, kitchenStep } from '../src/core/kitchen.ts';
import { MEAL_SECONDS } from '../src/shared/animation.ts';
import { doorGrid } from '../src/shared/door-art.ts';
import { furnitureGrid } from '../src/shared/interior-art.ts';
import { characterGrid, houseGrid, FOOT_BASELINE, HATS } from '../src/shared/art.ts';
import { DanceSequence, DANCE_MOVES } from '../src/core/dance-moves.ts';
import { weatherProfile, WeatherParticles, MAX_WEATHER_PARTICLES, lightningSample } from '../src/core/weather-effects.ts';
import { restoreWeather, weatherLabel } from '../src/core/weather.ts';
import { createState, restoreState } from '../src/core/state.ts';
import type { Furnishing, HouseZone, WeatherReading } from '../src/shared/types.ts';

test('All ordinary doors reach their actual wall floor with one shared frame and threshold',()=>{
  for(const zone of ['home','attic','garden','kitchen','bathroom'] as HouseZone[])for(const p of portals(zone)){
    if(p.climb)continue;
    assert.equal(p.y+p.height,wallFloor(zone)+2,zone);
    assert.equal(p.foot.y,wallFloor(zone)+4,zone);
    assert.equal(p.foot.x,p.x+p.width/2);
    for(const open of [0,.25,.5,.75,1]){
      const grid=doorGrid(open,false,p.to);assert.equal(grid.length,DOOR_HEIGHT);assert.equal(grid[0].length,DOOR_WIDTH);
      assert.ok(grid.at(-1)!.some(Boolean));assert.equal(grid[52][1],'#ddbd8c');
    }
  }
  for(const remaining of [.1,.3,.5,1])assert.ok(Math.abs(doorOpenness(0,2-remaining,2)-doorOpenness(0,10-remaining,10))<1e-10);
  assert.equal(doorOpenness(1,.2,1),1);assert.equal(doorOpenness(2,0,1),1);assert.equal(doorOpenness(2,1,1),0);
});

test('Flat blankets stay under feet while real chairs have consistent front, back and seated depth',()=>{
  const item=(kind:Furnishing['kind'],design?:string):Furnishing=>({id:kind,kind,design,x:120,y:132,variant:0});
  const flats=[item('rug'),item('tea-set','picnic'),item('rabbit-bed','pillow')],chair=item('chair','rocker'),tea=item('tea-set');
  for(const f of flats){assert.equal(flatFurniture(f),true);assert.ok(furnitureDepth(f)<residentDepth(120,110,[f],false));}
  assert.equal(flatFurniture(tea),false);
  assert.ok(residentDepth(120,129,[chair],false)<furnitureDepth(chair));
  assert.ok(residentDepth(120,135,[chair],false)>furnitureDepth(chair));
  const seat=furnitureSeat(chair)!;assert.ok(residentDepth(seat.x,seat.y,[chair],true)>furnitureDepth(chair));
  assert.ok(residentDepth(seat.x+15,seat.y,[chair],true)<furnitureDepth(chair),'walking nearby does not inherit seat depth');
});

test('A fridge visit opens, reaches once, takes a snack, walks clear and finishes eating before completion',()=>{
  const house=zoneHouse(defaultHouse(),'kitchen'),fridge=house.furniture.find(f=>f.kind==='fridge')!,life=new RoomLife(()=>.5);
  life.enter(120);life.interact(fridge,house);const completed:string[]=[],seen=new Set<string>();let carried=false,walkingWithFood=false,eating=0;
  for(let i=0;i<1500;i++){
    life.tick(.02,house,false,false,false);seen.add(life.action);
    carried ||= life.carryingSnack;walkingWithFood ||=life.carryingSnack&&life.moving;
    if(life.action==='eat-snack')eating+=.02;
    const done=life.takeCompleted();if(done)completed.push(done.action);
  }
  assert.ok(seen.has('fetch-food')&&seen.has('eat-snack'));assert.ok(carried&&walkingWithFood);
  assert.ok(eating>=MEAL_SECONDS-.05);assert.deepEqual(completed,['fetch-food','eat-snack']);assert.equal(life.carryingSnack,false);
  assert.equal(fridgeSample(0).open,0);assert.equal(fridgeSample(1).open,1);assert.equal(fridgeSample(1).taken,false);
  assert.equal(fridgeSample(2).taken,true);assert.equal(fridgeSample(FRIDGE_SECONDS).open,0);
  const closed=furnitureGrid('fridge',0,0),opened=furnitureGrid('fridge',0,7),taken=furnitureGrid('fridge',0,23);
  assert.notDeepEqual(closed,opened);assert.notDeepEqual(opened,taken);
});

test('Interrupting a fridge visit or removing the fridge cannot finish a snack or a cooked meal',()=>{
  for(const remove of [false,true]){
    const house=zoneHouse(defaultHouse(),'kitchen'),fridge=house.furniture.find(f=>f.kind==='fridge')!,life=new RoomLife(()=>.5),done:string[]=[];
    life.interact(fridge,house);for(let i=0;i<600&&!(life.action==='fetch-food'&&life.actionElapsed>.8);i++)life.tick(.02,house,false,false,false);
    if(remove)house.furniture=house.furniture.filter(f=>f.id!==fridge.id);else life.walkTo(100,138);
    for(let i=0;i<600;i++){life.tick(.02,house,false,false,false);const c=life.takeCompleted();if(c)done.push(c.action);}
    assert.ok(!done.includes('eat-snack')&&!done.includes('eat-meal'));assert.equal(life.carryingSnack,false);
  }
  const s=createState();s.room={inside:true,zone:'kitchen',x:100,action:'eat-snack'};assert.equal(restoreState(s).room.action,'eat-snack');
});

test('A cooked meal still visits real worktops, stove, dining seat and sink in spatial order',()=>{
  const house=zoneHouse(defaultHouse(),'kitchen'),life=new RoomLife(()=>.5),done:{action:string;id:string}[]=[];life.routine('meal',house);
  for(let i=0;i<3000;i++){life.tick(.02,house,false,false,false);const c=life.takeCompleted();if(c)done.push(c);}
  assert.deepEqual(done.map(c=>c.action),['fetch-food','cook','cook','eat-meal','wash']);
  assert.deepEqual(done.map(c=>house.furniture.find(f=>f.id===c.id)!.kind),['fridge','counter','stove','chair','sink']);
  assert.equal(life.carryingSnack,false);
});

test('Cooking tools and all four dance moves have distinct frames, grounded feet and fitted headwear',()=>{
  for(const pose of ['cook','knead','reach',...DANCE_MOVES] as const){
    const frames=new Set<string>();
    for(let stage=0;stage<6;stage++)for(let frame=0;frame<8;frame++)for(const hat of HATS){
      const grid=characterGrid(pose,frame,{palette:'biscuit',hat:hat.id,stage});
      assert.equal(grid.reduce((n,row,y)=>row.some(Boolean)?y:n,-1),FOOT_BASELINE-1,`${pose}/${stage}/${frame}/${hat.id}`);
      if(stage===0&&hat.id==='none')frames.add(JSON.stringify(grid));
    }
    assert.ok(frames.size>=3,pose);
  }
  assert.notDeepEqual(characterGrid('cook',0),characterGrid('type',0));
  assert.notDeepEqual(characterGrid('knead',0),characterGrid('type',0));
});

test('Dance phrases keep their choice during a beat and reset the decision clock on pause',()=>{
  const dance=new DanceSequence(()=>.99);dance.update(.1);const first=dance.pose;assert.ok(DANCE_MOVES.includes(first));const duration=dance.duration;
  for(let beat=1;beat<duration;beat++){dance.update(.95);dance.update(.01);assert.equal(dance.pose,first);}
  dance.update(.95);dance.update(.01);assert.notEqual(dance.pose,first);dance.update(null);assert.equal(dance.beats,0);assert.equal(dance.nextIn,0);
});

const reading=(code=0):WeatherReading=>({at:Date.now(),observedAt:Date.now(),latitude:52.5,longitude:13.4,temperature:6,code,cloud:0,wind:20,rain:0,snow:0,sunrise:Date.now()-6*3600_000,sunset:Date.now()+6*3600_000,isDay:true});
test('Actual WMO weather distinguishes drizzle, fog, freezing rain, snow, storms and hail',()=>{
  for(const[codes,kind]of [[[0,1],'clear'],[[2,3],'cloud'],[[45,48],'fog'],[[51,53,55],'drizzle'],[[56,57,66,67],'freezing'],[[61,63,65],'rain'],[[71,73,75,77,85,86],'snow'],[[80,81,82],'showers'],[[95,97],'thunder'],[[96,99],'hail']] as const)
    for(const code of codes)assert.equal(weatherProfile(reading(code)).type,kind,String(code));
  assert.equal(weatherProfile({...reading(71),rain:2,snow:1}).type,'sleet');
  assert.ok(weatherLabel(reading(48)).includes('Nebel'));
  assert.ok(weatherLabel(reading(99)).includes('Hagel'));
  assert.equal(restoreWeather({...reading(65),windDirection:270})!.windDirection,270);
  assert.equal(restoreWeather({...reading(65),windDirection:999})!.windDirection,undefined);
  assert.equal(restoreWeather(reading(65))!.windDirection,undefined,'old saves remain compatible');
});

test('Weather fields reuse fixed storage, keep pane bounds and scale their density to window size',()=>{
  const field=new WeatherParticles(),storage=field.data.buffer,rect={x:41,y:14,width:212,height:124};
  for(const code of [0,45,55,65,67,75,82,95,96,97,99])for(let t=0;t<100;t+=.23){
    field.fill(weatherProfile(reading(code)),t,rect);assert.equal(field.data.buffer,storage);assert.ok(field.count<=MAX_WEATHER_PARTICLES);
    for(let i=0;i<field.count;i++){assert.ok(field.data[i*5]>=rect.x&&field.data[i*5]<rect.x+rect.width+.001);assert.ok(field.data[i*5+1]>=rect.y-8.001&&field.data[i*5+1]<rect.y+rect.height+6.001);}
  }
  field.fill(weatherProfile(reading(65)),1,rect);const full=field.count;
  field.fill(weatherProfile(reading(65)),1,{x:177,y:40,width:14,height:13});assert.ok(field.count>0&&field.count<full/8);
  const east=weatherProfile({...reading(65),windDirection:90}),west=weatherProfile({...reading(65),windDirection:270});assert.ok(east.wind<0&&west.wind>0);
});

test('Thunder uses separated soft flashes and never flashes during other weather',()=>{
  let starts=0,previous=false;
  for(let t=0;t<90;t+=.01){const a=lightningSample(t,true);assert.ok(a.alpha>=0&&a.alpha<=.12);if(a.alpha>0&&!previous)starts++;previous=a.alpha>0;assert.equal(lightningSample(t,false).alpha,0);}
  assert.ok(starts>=5&&starts<=6);
});

test('Roof detail never grows hooks outside its roof silhouette across colors, styles and evolutions',()=>{
  for(const color of ['sage','blue','terracotta'] as const)for(const style of ['cottage','stone','forest']as const)for(let tier=0;tier<6;tier++)for(const front of [false,true]){
    const g=houseGrid(color,front,false,style,tier);assert.equal(g.length,56);assert.equal(g[0].length,64);
    for(let y=0;y<23;y++)for(let x=0;x<64;x++)if(g[y][x]){
      const e=Math.floor((y-3)*1.37),base=y>=4&&x>=32-e&&x<32+e,chimney=tier>=3&&x>=47&&x<55&&y>=7&&y<19,finial=tier===5&&x>=30&&x<34&&y<5;
      assert.ok(base||chimney||finial,`${style}/${tier}/${front}: ${x},${y}`);
    }
  }
});

test('A tiny cook uses a real step and puts the pan or kneading board at the actual worktop height',()=>{
 const house=zoneHouse(defaultHouse(),'kitchen');for(const f of house.furniture.filter(f=>['stove','counter'].includes(f.kind))){const p=.7,floor=f.y+3,lift=kitchenStep(f,floor,p,1,1);assert.ok(lift>10&&lift<32);assert.equal(kitchenStep(f,floor,p,0,3),0);assert.equal(kitchenStep(f,floor,p,3,0),0);const row=f.kind==='stove'?34:35,top=f.y-(f.kind==='stove'?30:28)*.8+2*.8;assert.ok(Math.abs(floor-lift+(row-36)*p-top)<.01);}
});
