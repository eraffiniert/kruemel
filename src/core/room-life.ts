import { FRIDGE_SECONDS } from './kitchen.ts';
import { MEAL_SECONDS } from '../shared/animation.ts';
import type { Furnishing, HouseState, RoomAction } from '../shared/types.ts';
import { furnitureAction, furnitureSeat, ROOM_WIDTH, ROOM_FLOOR } from './house.ts';
import { usePoint } from './rooms.ts';
interface Step {id:string;action:RoomAction;duration:number}
/** Finite, spatial actions. Plans reference instance IDs and recheck moved targets. */
export class RoomLife {
 bounds={left:15,right:ROOM_WIDTH-15,top:98,bottom:138};
 x=ROOM_WIDTH/2;y=ROOM_FLOOR;target=ROOM_WIDTH/2;targetY=ROOM_FLOOR;action:RoomAction='wander';elapsed=0;age=0;facing=1;targetItem:string|null=null;
 private arrived=0;private house:HouseState|null=null;private steps:Step[]=[];private completed:{action:RoomAction;id:string;routine?:'meal'|'bathroom'|'bath';final?:boolean;source?:string}|null=null;private activeRoutine:'meal'|'bathroom'|'bath'|undefined;private routineSource:string|undefined;
 private pending:RoomAction='wander';private duration=8;carryingBook=false;carryingSnack=false;private returningBook=false;private toiletAt=-600;
 private explicitStep=false;private random:()=>number;
 constructor(random=Math.random){this.random=random;}
 enter(x=ROOM_WIDTH/2,y=ROOM_FLOOR){this.x=this.target=Math.max(this.bounds.left,Math.min(this.bounds.right,x));this.y=this.targetY=y;this.action=this.pending='wander';this.carryingBook=false;this.carryingSnack=false;this.returningBook=false;this.steps=[];this.targetItem=null;this.explicitStep=false;this.activeRoutine=undefined;this.completed=null;this.elapsed=this.age=this.arrived=0;}
 walkTo(x:number,y=ROOM_FLOOR){this.target=Math.max(this.bounds.left,Math.min(this.bounds.right,x));this.targetY=y;this.action=this.pending='wander';this.carryingBook=false;this.carryingSnack=false;this.returningBook=false;this.targetItem=null;this.steps=[];this.activeRoutine=undefined;this.completed=null;this.elapsed=this.arrived=0;}
 private start(step:Step,house:HouseState){const item=house.furniture.find(f=>f.id===step.id);if(!item){this.walkTo(this.x);return;}const p=usePoint(item,step.action,house,this.bounds);this.targetItem=item.id;this.target=Math.max(this.bounds.left,Math.min(this.bounds.right,p.x));this.targetY=Math.max(this.bounds.top,Math.min(this.bounds.bottom,p.y));this.pending=step.action;this.action='wander';this.duration=step.duration;this.elapsed=this.arrived=0;}
 relocate(x:number,y:number){this.x=x;this.y=y;}
 perform(item:Furnishing,house:HouseState,action:RoomAction,duration:number){this.explicitStep=true;this.house=house;this.steps=[];this.activeRoutine=undefined;this.carryingBook=false;this.carryingSnack=false;this.start({id:item.id,action,duration},house);}
 interact(item:Furnishing,house=this.house,action=furnitureAction(item)??'admire'){
  this.explicitStep=false;this.activeRoutine=undefined;
  if(item.kind==='desk'&&item.design!=='easel'){const device=house?.furniture.find(f=>f.kind==='computer'&&f.supportId===item.id);if(device){item=device;action='type';}}
  house=house??{wallpaper:'linen',floor:'oak',furniture:[item]};this.house=house;this.steps=[];this.carryingBook=false;this.carryingSnack=false;this.returningBook=false;
  if(action==='read'&&item.kind==='bookshelf'){
   const seat=house.furniture.filter(f=>!!furnitureSeat(f)).sort((a,b)=>(house!.preferences?.[b.id]??0)-(house!.preferences?.[a.id]??0)||Math.abs(a.x-item.x)-Math.abs(b.x-item.x))[0];
   if(seat)this.steps=[{id:seat.id,action:'read',duration:12},{id:item.id,action:'admire',duration:1}];
   this.start({id:item.id,action:seat?'admire':'read',duration:seat?1:12},house);
  }else if(action==='fetch-food'&&item.kind==='fridge'){this.steps=[{id:item.id,action:'eat-snack',duration:MEAL_SECONDS}];this.start({id:item.id,action:'fetch-food',duration:FRIDGE_SECONDS},house);}
  else if(['fetch-food','cook','toilet','bathe'].includes(action))this.routine(action==='toilet'?'bathroom':action==='bathe'?'bath':'meal',house,item);
  else this.start({id:item.id,action,duration:action==='bed'?Infinity:action==='switch'?.7:action==='listen'?20:action==='bathe'?12:9},house);
 }
 routine(kind:'meal'|'bathroom'|'bath',house:HouseState,first?:Furnishing){
  this.house=house;this.activeRoutine=kind;this.routineSource=first?.id;if(kind==='bathroom')this.toiletAt=this.age;const find=(k:string)=>house.furniture.find(f=>f.kind===k&&f.design!=='wall-cabinet');
  if(kind==='meal'&&(!(find('counter')??find('stove'))||!(find('chair')??find('table')))){this.steps=[];const item=first??find('fridge');if(item)this.start({id:item.id,action:item.kind==='fridge'?'fetch-food':furnitureAction(item)??'admire',duration:2},house);else this.walkTo(this.x);return;}
  const sequence=kind==='meal'?[{item:find('fridge'),action:'fetch-food',duration:FRIDGE_SECONDS},{item:find('counter')??find('stove'),action:'cook',duration:4},{item:find('stove'),action:'cook',duration:3},{item:find('chair')??find('table'),action:'eat-meal',duration:6},{item:find('sink'),action:'wash',duration:2}]:kind==='bathroom'?[{item:first??find('toilet'),action:'inspect',duration:.8},{item:first??find('toilet'),action:'toilet',duration:5},{item:first??find('toilet'),action:'flush',duration:1.6},{item:find('sink'),action:'wash',duration:4},{item:find('towel')??find('sink'),action:'dry',duration:2},{item:find('mirror'),action:'mirror',duration:1}]:[{item:first??find('bath'),action:'bath-fill',duration:2.5},{item:first??find('bath'),action:'bath-enter',duration:1.2},{item:first??find('bath'),action:'bathe',duration:10},{item:first??find('bath'),action:'bath-exit',duration:1.4},{item:find('towel')??first,action:'dry',duration:2.5},{item:first??find('bath'),action:'bath-drain',duration:1.5}];
  this.steps=sequence.filter(s=>s.item).map(s=>({id:s.item!.id,action:s.action as RoomAction,duration:s.duration}));const step=this.steps.shift();if(step)this.start(step,house);
 }
 before(item:Furnishing,action:RoomAction){if(!this.house||!this.targetItem)return;this.steps.unshift({id:this.targetItem,action:this.pending,duration:this.duration});this.start({id:item.id,action,duration:.7},this.house);}
 get actionElapsed(){return this.arrived;}
 get actionRemaining(){return Math.max(0,this.duration-this.arrived);}
 get fetchingSnack(){return this.pending==='fetch-food'&&this.steps.some(s=>s.action==='eat-snack');}
 get intention(){return this.pending==='admire'&&this.steps.some(s=>s.action==='read')?'read':this.pending;}
 get moving(){return Math.hypot(this.target-this.x,this.targetY-this.y)>.3;}
 get resting(){return this.action==='bed'&&!this.moving;}
 get busy(){return this.steps.length>0||!!this.targetItem&&this.arrived<this.duration;}
 takeCompleted(){const value=this.completed;this.completed=null;return value;}
 tick(dt:number,house:HouseState,asleep:boolean,paused:boolean,autonomous=true){
  this.house=house;if(paused)return;dt=Math.max(0,Math.min(.1,dt));this.age+=dt;this.elapsed+=dt;
  const bed=house.furniture.find(f=>f.kind==='bed');
  if(asleep&&bed&&this.pending!=='bed'){this.steps=[];this.start({id:bed.id,action:'bed',duration:Infinity},house);}
  else if(!asleep&&this.pending==='bed'&&!this.explicitStep)this.walkTo(ROOM_WIDTH/2);
  if(this.targetItem){const item=house.furniture.find(f=>f.id===this.targetItem);if(!item){this.walkTo(this.x);return;}const p=usePoint(item,this.pending,house,this.bounds);this.target=Math.max(this.bounds.left,Math.min(this.bounds.right,p.x));this.targetY=Math.max(this.bounds.top,Math.min(this.bounds.bottom,p.y));}
  if(this.moving){const dx=this.target-this.x,dy=this.targetY-this.y,d=Math.hypot(dx,dy),step=Math.min(d,dt*30);if(Math.abs(dx)>.3)this.facing=dx>0?1:-1;this.x+=dx/d*step;this.y+=dy/d*step;this.arrived=0;this.action='wander';if(d-step<=.3){this.x=this.target;this.y=this.targetY;this.action=this.pending;}return;}
  this.x=this.target;this.y=this.targetY;this.action=this.pending;this.arrived+=dt;
  if(this.targetItem){const item=house.furniture.find(f=>f.id===this.targetItem)!;this.facing=usePoint(item,this.pending,house,this.bounds).facing;}
  if(!asleep&&this.targetItem&&this.arrived>=this.duration){this.completed={action:this.action,id:this.targetItem,...(this.activeRoutine?{routine:this.activeRoutine,final:this.steps.length===0,source:this.routineSource}:{})};if(this.action==='fetch-food'&&this.steps[0]?.action==='eat-snack')this.carryingSnack=true;if(this.action==='eat-snack')this.carryingSnack=false;if(this.action==='admire'&&this.steps[0]?.action==='read'){this.carryingBook=true;}else if(this.action==='read'&&this.steps.length){this.returningBook=true;}else if(this.returningBook&&this.action==='admire'){this.carryingBook=false;this.carryingSnack=false;this.returningBook=false;}const step=this.steps.shift();if(step){this.start(step,house);return;}this.targetItem=null;this.pending=this.action='wander';this.arrived=0;}
  if(!asleep&&autonomous&&!this.busy&&this.arrived>6+this.random()*4){const items=house.furniture.filter(f=>furnitureAction(f)&&f.kind!=='bed'&&(f.kind!=='toilet'||this.age-this.toiletAt>600));const weighted=items.flatMap(f=>Array(1+Math.min(3,Math.floor((house.preferences?.[f.id]??0)/3))).fill(f) as Furnishing[]);const item=weighted[Math.floor(this.random()*weighted.length)];if(item)this.interact(item,house);else this.walkTo(20+this.random()*(ROOM_WIDTH-40));}
 }
}
