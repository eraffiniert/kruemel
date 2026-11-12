import type { RabbitState } from '../shared/types.ts';
import type { Furnishing, Pose } from '../shared/types.ts';
import type { RoomLife } from './house.ts';
import { furnitureSeat, ROOM_FLOOR, ROOM_WIDTH } from './house.ts';
const cap = (v: number) => Math.max(0, Math.min(100, v));
export const createRabbit = (): RabbitState => ({ name: 'Möhrchen', hunger: 78, joy: 75, bond: 10, fed: 0, played: 0, lastCareAt: 0 });
export function advanceRabbit(rabbit: RabbitState, ms: number): RabbitState {
  return { ...rabbit, hunger: cap(rabbit.hunger - ms / 3_600_000 * 8), joy: cap(rabbit.joy - ms / 3_600_000 * 5) };
}
export function careForRabbit(rabbit: RabbitState, action: 'feed' | 'play', now = Date.now()): RabbitState {
  const last = action === 'feed' ? rabbit.lastFedAt : rabbit.lastPlayedAt;
  if (last && now - last < 5000) return rabbit;
  return { ...rabbit, hunger: cap(rabbit.hunger + (action === 'feed' ? 23 : 0)), joy: cap(rabbit.joy + (action === 'play' ? 22 : 5)), bond: cap(rabbit.bond + 1), fed: rabbit.fed + (action === 'feed' ? 1 : 0), played: rabbit.played + (action === 'play' ? 1 : 0), lastCareAt: now, ...(action === 'feed' ? { lastFedAt: now } : { lastPlayedAt: now }) };
}
export class RabbitLife {
  x = 150; target = 150; phase = 0; timer = 3; facing = 1; eating = 0; playing = 0;
  tick(dt: number, floorWidth: number, paused: boolean, sleeping = false, random = Math.random) {
    if (paused) return; dt = Math.min(.1, Math.max(0, dt)); this.phase += dt; this.timer -= dt; this.eating = Math.max(0, this.eating - dt); this.playing = Math.max(0, this.playing - dt);
    if (sleeping || this.eating) return;
    if (this.timer <= 0) { this.timer = 3 + random() * 5; this.target = 14 + random() * (floorWidth - 28); }
    const dx = this.target - this.x; if (Math.abs(dx) > .5) { this.facing = dx > 0 ? 1 : -1; this.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * (this.playing ? 33 : 17)); }
  }
  get hopping() { return Math.abs(this.target - this.x) > .5; }
  feed(x = this.x) { this.x = this.target = x; this.eating = 4; }
  play() { this.playing = 8; this.timer = 0; }
}
export type RabbitScene='cuddle'|'slippers'|'seat'|'brush'|'chase';
/** Two small actors coordinate locally; only a completed scene can ask for dialogue. */
export class RabbitDuo{
 kind:RabbitScene|null=null;phase=0;age=0;cooldown=42;propX=0;seatY=ROOM_FLOOR;private requested=false;private first=true;
 request(){this.requested=true;this.cooldown=0;}
 cancel(){this.kind=null;this.cooldown=45;this.requested=false;}
 get pose():Pose|null{return !this.kind?null:this.phase===1?this.kind==='cuddle'?'love':this.kind==='chase'?'dance':'wave':null;}
 tick(dt:number,life:RoomLife,rabbit:RabbitLife,items:Furnishing[],allowed:boolean,random=Math.random):RabbitScene|null{
  if(!allowed){if(this.kind)this.cancel();return null;}this.cooldown-=dt;if(this.first&&!this.kind&&life.action==='paint')this.cooldown=Math.min(this.cooldown,2.5);
  if(!this.kind){if(this.cooldown>0||life.moving)return null;
   const seat=items.find(i=>i.kind==='sofa'||i.kind==='chair'),paint=items.find(i=>i.kind==='desk'&&i.design==='easel');
   this.kind=this.requested?'chase':life.action==='paint'&&paint?'brush':life.action==='sit'&&seat?'seat':(['cuddle','slippers','chase']as const)[Math.floor(random()*3)];
   this.first=false;this.requested=false;this.phase=0;this.age=0;this.seatY=seat?furnitureSeat(seat)?.y??seat.y:ROOM_FLOOR;
   rabbit.target=this.kind==='seat'?seat!.x:this.kind==='brush'?paint!.x:Math.max(28,Math.min(ROOM_WIDTH-30,life.x+24));rabbit.timer=30;this.propX=rabbit.target;
   life.walkTo(Math.max(15,rabbit.target-19));return null;
  }
  this.age+=dt;
  if(this.phase===0&&this.age>2.8&&!life.moving){this.phase=1;this.age=0;rabbit.target=rabbit.x;rabbit.timer=30;if(this.kind==='chase')rabbit.playing=7;}
  if(this.phase===1){
   if(this.kind==='chase'){rabbit.target=ROOM_WIDTH/2+Math.sin(this.age*1.8)*60;rabbit.timer=30;life.walkTo(Math.max(15,rabbit.x-14));}
   if(this.age>4){this.phase=2;this.age=0;rabbit.target=Math.max(20,Math.min(ROOM_WIDTH-20,rabbit.x+35));rabbit.timer=15;if(['seat','brush','slippers'].includes(this.kind))rabbit.eating=2.2;}
  }
  if(this.phase===2&&this.age>2.4){const done=this.kind;this.kind=null;this.cooldown=65+random()*40;life.walkTo(Math.max(18,Math.min(ROOM_WIDTH-20,life.x+7)));return done;}
  return null;
 }
}
