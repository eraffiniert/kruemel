import type { DailyRoutine, Furnishing, HouseState, HouseZone, RoomAction, Subject } from '../shared/types.ts';
import { furnitureSeat, zoneHouse } from './house.ts';
export const DAILY_NAMES:Record<DailyRoutine,string>={'tea-reading':'Tee & Lesezeit',painting:'Ein eigenes Bild','plant-care':'Die Pflanzenrunde','rabbit-care':'Möhrchens Versorgung','record-night':'Ein kleiner Plattenabend',bedtime:'Die Abendroutine'};
export const DAILY_KINDS=Object.keys(DAILY_NAMES) as DailyRoutine[];
export type Carried='none'|'kettle'|'cup'|'cup-book'|'brush'|'can'|'carrot'|'record';
export interface DailyStep {zone:HouseZone;id:string;action:RoomAction;seconds:number;carry?:Carried;effect?:'paint'|'clean'|'pajamas'|'dressed'|'lights-out'}
export interface DailyOptions {rain?:boolean;night?:boolean;subject?:Subject;seed?:number;targetId?:string}
type Ref={zone:HouseZone;item:Furnishing};
/** A plan contains actual instance IDs only. Maximum 24 small steps, no image buffers. */
export function dailyPlan(kind:DailyRoutine|'morning',house:HouseState,options:DailyOptions={}):DailyStep[]{
 const all=(['home','attic','garden','kitchen','bathroom']as HouseZone[]).flatMap(zone=>zoneHouse(house,zone).furniture.map(item=>({zone,item})));
 const find=(test:(r:Ref)=>boolean)=>all.filter(test).sort((a,b)=>(Number(b.item.id===options.targetId)-Number(a.item.id===options.targetId))*1000+(house.preferences?.[b.item.id]??0)-(house.preferences?.[a.item.id]??0))[0];
 const of=(k:Furnishing['kind'],zone?:HouseZone)=>find(r=>r.item.kind===k&&(!zone||r.zone===zone));
 const sink=of('sink','kitchen')??of('sink'),bathSink=of('sink','bathroom')??sink,bed=of('bed','home'),wardrobe=of('wardrobe')??bed;
 const counter=find(r=>r.item.kind==='counter'&&r.item.design!=='wall-cabinet'&&r.zone==='kitchen')??of('tea-set'),shelf=of('bookshelf'),seat=find(r=>r.zone==='home'&&!!furnitureSeat(r.item))??find(r=>!!furnitureSeat(r.item));
 const towel=of('towel','bathroom'),p:DailyStep[]=[];
 const add=(r:Ref|undefined,action:RoomAction,seconds:number,carry?:Carried,effect?:DailyStep['effect'])=>{if(r)p.push({zone:r.zone,id:r.item.id,action,seconds,...(carry?{carry}:{}),...(effect?{effect}:{})});};
 if(kind==='tea-reading'){
  const stove=of('stove','kitchen')??of('tea-set');if(!sink||!stove||!counter||!shelf||!seat)return[];
  add(counter,'collect',1.5,'kettle');add(sink,'fill',2);add(stove,'brew',3);add(counter,'pour',2,'cup');add(shelf,'collect',1.5,'cup-book');add(seat,'read',9+(options.seed??0)%5);add(seat,'drink',3);add(shelf,'collect',1.2,'cup');add(sink,'wash',3);add(counter,'collect',1,'none');
 }else if(kind==='painting'){
  const easel=find(r=>r.item.kind==='desk'&&r.item.design==='easel');if(!easel||!sink)return[];
  add(shelf??easel,'collect',1.5,'brush');add(sink,'fill',2);add(easel,'paint',11+(options.seed??0)%5,'brush','paint');add(easel,'admire',2);add(sink,'paint-clean',3,'none','clean');
 }else if(kind==='plant-care'){
  const plants=all.filter(r=>r.item.kind==='plant'&&!(r.zone==='garden'&&(options.rain||options.night))).sort((a,b)=>Number(b.item.id===options.targetId)-Number(a.item.id===options.targetId)).slice(0,3);if(!plants.length||!sink)return[];
  add(plants[0],'inspect',2);add(sink,'collect',1,'can');add(sink,'fill',2);for(const plant of plants)add(plant,'water',3.5);add(counter??sink,'collect',1,'none');
 }else if(kind==='rabbit-care'){
  const bowl=of('carrot-bowl'),water=of('water-bowl'),nest=of('rabbit-bed')??bowl;if(!bowl||!nest)return[];
  add(of('fridge','kitchen')??bowl,'collect',2,'carrot');add(bowl,'rabbit-feed',3,'none');if(water&&sink){add(sink,'fill',2,'can');add(water,'pour',2,'none');}add(nest,'brush',4,'brush');add(nest,'rabbit-play',7,'none');add(nest,'sit',2);
 }else if(kind==='record-night'){
  const player=of('record-player');if(!player)return[];const sleeve=of('bookshelf',player.zone)??player;
  add(sleeve,'collect',1.5,'record');add(player,'vinyl-load',2,'none');add(player,'listen',14+(options.seed??0)%7);add(player,'vinyl-unload',2,'record');add(sleeve,'collect',1.5,'none');
 }else if(kind==='bedtime'){
  if(!bed)return[];add(shelf,'collect',1.2,'none');add(bathSink,'toothbrush',4);add(towel??bathSink,'dry',2);add(wardrobe,'dress',2,'none','pajamas');add(bed,'read',5);add(of('lamp','home'),'switch',1,undefined,'lights-out');add(bed,'bed',1);
 }else if(kind==='morning'){
  if(!bed)return[];add(bed,'stretch',2.5);add(wardrobe,'undress',2,'none','dressed');add(bathSink,'wash',3);add(of('mirror','bathroom')??bed,'mirror',2);
 }
 return p.slice(0,24);
}
export const availableDaily=(house:HouseState,options:DailyOptions={})=>DAILY_KINDS.filter(k=>dailyPlan(k,house,options).length>0);
export class DailyLife {
 kind:DailyRoutine|'morning'|null=null;steps:DailyStep[]=[];index=0;started=false;carry:Carried='none';pajamas=false;painted=false;paintStain=false;subject:Subject='nature';seed=0;token='';age=0;
 private completed:DailyRoutine|'morning'|null=null;
 get step(){return this.steps[this.index];}get active(){return this.kind!==null;}get isBedtime(){return this.kind==='bedtime';}
 start(kind:DailyRoutine|'morning',house:HouseState,options:DailyOptions={},token=''){
  const plan=dailyPlan(kind,house,options);if(!plan.length)return false;this.cancel();this.kind=kind;this.steps=plan;this.seed=options.seed??0;this.subject=options.subject??'nature';this.token=token;this.pajamas=kind==='morning';this.age=0;return true;
 }
 cancel(){this.pajamas=false;this.kind=null;this.steps=[];this.index=0;this.started=false;this.carry='none';this.painted=false;this.paintStain=false;this.completed=null;}
 advance(id:string,action:RoomAction){
  const s=this.step;if(!this.kind||!this.started||!s||id!==s.id||action!==s.action)return false;
  if(s.carry)this.carry=s.carry;if(s.effect==='pajamas')this.pajamas=true;if(s.effect==='dressed')this.pajamas=false;if(s.effect==='paint'){this.painted=true;this.paintStain=true;}if(s.effect==='clean')this.paintStain=false;
  this.index++;this.started=false;if(this.index===this.steps.length){this.completed=this.kind;this.kind=null;this.carry='none';this.paintStain=false;}return true;
 }
 validate(house:HouseState){const s=this.step;return !s||zoneHouse(house,s.zone).furniture.some(f=>f.id===s.id);}
 takeCompleted(){const k=this.completed;this.completed=null;return k;}
}
