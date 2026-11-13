import type { Pose, Surface, World } from '../shared/types.ts';
import { FOOT_BASELINE, HANG_HAND_ROW } from '../shared/metrics.ts';

export interface Body { height: number; footHalfWidth: number }
export interface MotionFlags { sleeping: boolean; focused: boolean; paused: boolean; roam: boolean; busy: boolean; keepInside?: boolean }
export type MotionMode = 'idle' | 'walk' | 'jump' | 'fall' | 'land' | 'held' | 'climb' | 'entering' | 'inside' | 'leaving' | 'trick' | 'hang' | 'swing' | 'playground';
const GRAVITY = 980;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Foot coordinates are the sole source of truth. Sprites never add a grounded
 * vertical bob: a foot must remain on a real surface throughout every walk. */
export class Motion {
  x = 0; y = 0; vx = 0; vy = 0; facing = 1;
  mode: MotionMode = 'idle'; pose: Pose = 'idle'; supportId: string | null = null;
  targetX = 0; targetSurface: string | null = null; elapsed = 0; sinceDecision = 0;
  decisionDelay = 5; homeGoal = false; insideDuration = 0; enteringProgress = 0;
  trickPose: Pose = 'wave'; trickDuration = 1.8; rescued = false;
  travelGoal: { id: string; x: number } | null = null;
  private travelSpeed = 58;
  private previousSleeping = false;
  private houseDecisionDelay = 45;
  private departing: { id: string; y: number; windowId?: number } | null = null;
  private climb: { id: string; fromX: number; fromY: number; side: number; duration: number } | null = null;
  private hangGoal: { windowId: number; ratio: number } | null = null;
  flight: 'none' | 'jetpack' | 'parachute' = 'none';
  private jetGoal: { id: string; x: number; hangWindowId?:number } | null = null;
  private peakY = 0;
  private swingTarget: { id: string; x: number } | null = null;
  get swingAngle() { return this.mode === 'swing' ? Math.sin(this.elapsed * 9) * .3 : 0; }
  private get flightThreshold() { return Math.max(150, this.body.height * 1.6); }
  private landingBelow(preferred?: string, x = this.x): Surface {
    const below = this.world.surfaces.filter(s => s.y > this.y + 8 && s.right - s.x > this.body.footHalfWidth * 2 + 4);
    return below.find(s => s.id === preferred) ?? below.sort((a,b) => {
      const cost = (s: Surface) => s.y - this.y + Math.abs(this.fitX(s,x) - this.x) * 1.5;
      return cost(a) - cost(b);
    })[0] ?? this.world.dock;
  }
  swingTo(id?: string, x?: number) {
    if (!this.hangGoal || !['hang','swing'].includes(this.mode)) return false;
    const target = this.landingBelow(id, x);
    this.swingTarget = { id: target.id, x: this.fitX(target, x ?? this.x + this.facing * 55) };
    if (this.mode !== 'swing') { this.mode = 'swing'; this.elapsed = 0; }
    return true;
  }
  dropFrom(x: number, y: number) {
    this.x = clamp(x, this.body.footHalfWidth + 2, this.world.bounds.width - this.body.footHalfWidth - 2);
    this.y = clamp(y, this.body.height + 3, this.world.dock.y - 8);
    this.release(); const target = this.landingBelow(); this.targetSurface = target.id; this.targetX = this.fitX(target,this.x);
  }
  get hangingWindowId() { return this.hangGoal?.windowId; }
  private windowFrame(id: number) { return this.world.windows?.find(w => w.id === id)?.frame ?? this.world.surfaces.find(s => s.windowId === id)?.frame; }
  private get handOffset() { return this.body.height * (FOOT_BASELINE - HANG_HAND_ROW) / FOOT_BASELINE; }
  world: World; body: Body; private random: () => number;
  constructor(world: World, body: Body, random: () => number = Math.random) { this.world = world; this.body = body; this.random = random; this.recall(); }
  get support(): Surface | undefined { return this.world.surfaces.find(surface => surface.id === this.supportId); }
  get insideHouse(): boolean { return this.mode === 'inside'; }
  private fitX(surface: Surface, x: number): number { return clamp(x, surface.x + this.body.footHalfWidth, surface.right - this.body.footHalfWidth); }
  setBody(body: Body) { this.body = body; if (this.support) this.x = this.fitX(this.support, this.x); }
  setWorld(world: World) {
    const old = this.support;
    const oldClimb = this.climb ? this.world.surfaces.find(surface => surface.id === this.climb!.id) : undefined;
    const nextClimb = oldClimb ? world.surfaces.find(surface => surface.id === oldClimb.id)
      ?? (oldClimb.windowId !== undefined ? world.surfaces.find(surface => surface.windowId === oldClimb.windowId) : undefined) : undefined;
    const next = world.surfaces.find(surface => surface.id === this.supportId)
      ?? (old?.windowId&&old.kind!=='content' ? world.surfaces.find(surface => surface.kind!=='content'&&surface.windowId === old.windowId && this.x >= surface.x && this.x <= surface.right) : undefined);
    this.world = world;
    if (this.mode === 'climb' && this.climb) {
      if (!nextClimb) { this.climb = null; this.mode = 'fall'; this.pose = 'fall'; this.vx = this.vy = 0; }
      else {
        this.climb.id = nextClimb.id;
        if (oldClimb?.frame && nextClimb.frame) {
          const dx = nextClimb.frame.x - oldClimb.frame.x, dy = nextClimb.y - oldClimb.y;
          this.x += dx; this.y += dy;
          this.climb.side += dx; this.climb.fromX += dx; this.climb.fromY += dy;
        }
      }
    }
    if (this.mode === 'inside' || this.mode === 'entering') {
      this.x = world.house.x; this.y = world.house.y; this.supportId = world.house.surfaceId;
    } else if (old && next && !['held', 'jump', 'fall', 'climb'].includes(this.mode)) {
      const offset = this.x - old.x;
      const targetOffset = this.targetX - old.x;
      this.x = this.fitX(next, next.x + offset); this.targetX = this.fitX(next, next.x + targetOffset);
      this.y = next.y; this.supportId = next.id;
    } else if (this.supportId && !next && !['held', 'climb'].includes(this.mode)) {
      this.supportId = null; this.mode = 'fall'; this.vy = 0; this.vx = 0;this.peakY=this.y;this.flight='none';this.jetGoal=null;
    }
    this.x = clamp(this.x, this.body.footHalfWidth + 2, world.bounds.width - this.body.footHalfWidth - 2);
    if (this.homeGoal && this.mode === 'walk' && this.supportId === world.house.surfaceId) this.targetX = this.fitX(world.dock, world.house.x);
  }
  recall() {
    this.flight = 'none'; this.jetGoal = null; this.swingTarget = null;
    this.supportId = this.world.dock.id; this.x = this.fitX(this.world.dock, this.world.house.x - 112);
    this.y = this.world.dock.y; this.vx = this.vy = 0; this.mode = 'idle'; this.pose = 'idle';
    this.peakY=this.y;
    this.targetX = this.x; this.homeGoal = false; this.targetSurface = null; this.elapsed = 0; this.climb = null; this.departing = null; this.travelGoal = null; this.hangGoal = null;
  }
  hold() {
    this.flight = 'none'; this.jetGoal = null; this.swingTarget = null;
    if (this.mode === 'inside') this.leaveHouse();
    this.mode = 'held'; this.pose = 'held'; this.supportId = null; this.vx = this.vy = 0; this.homeGoal = false; this.climb = null; this.travelGoal = null; this.hangGoal = null;
  }
  dragTo(x: number, y: number) {
    this.x = clamp(x, this.body.footHalfWidth + 2, this.world.bounds.width - this.body.footHalfWidth - 2);
    this.y = clamp(y, this.body.height + 2, this.world.bounds.height - 2);
  }
  release(throwVelocity = 0) {
    if (this.mode === 'hang') { this.swingTo(); return; }
    this.flight = 'none'; this.jetGoal = null; this.peakY = this.y;
    this.targetSurface = null; this.targetX = this.x;
    this.hangGoal = null;
    this.mode = 'fall'; this.pose = 'fall'; this.supportId = null;
    this.departing = null;
    this.vx = clamp(throwVelocity * .3, -170, 170); this.vy = 15; this.elapsed = 0;
    const target=this.landingBelow();this.targetSurface=target.id;this.targetX=this.fitX(target,this.x);
    if(this.y>=this.world.dock.y-2)this.recoverDock();
  }
  private recoverDock(){const d=this.world.dock,inset=Math.min(3,(d.right-d.x-this.body.footHalfWidth*2)/4);this.targetSurface=d.id;this.targetX=clamp(this.x,d.x+this.body.footHalfWidth+inset,d.right-this.body.footHalfWidth-inset);this.jetGoal={id:d.id,x:this.targetX};this.flight='jetpack';this.vy=-160;this.mode='jump';this.departing=null;this.hangGoal=null;}
  hop() {
    if (this.mode === 'hang' || this.mode === 'swing') { this.swingTo(); return; }
    if (this.mode === 'inside') { this.leaveHouse(); return; }
    if (!this.support || ['jump', 'fall', 'held', 'climb'].includes(this.mode)) return;
    this.jumpTo(this.support.id, this.x);
  }
  bounce(height=120,targetX=this.x,landingId=this.supportId){
    const surface=this.support;if(!surface||!['idle','walk','land','trick'].includes(this.mode))return false;
    const target=this.world.surfaces.find(s=>s.id===landingId)??surface,rise=clamp(height,40,135),vy=-Math.sqrt(2*GRAVITY*rise),time=-vy/GRAVITY+Math.sqrt(2*Math.max(0,rise+target.y-this.y)/GRAVITY),x=this.fitX(target,targetX);
    this.targetSurface=target.id;this.targetX=x;this.vx=clamp((x-this.x)/time,-230,230);this.vy=vy;this.mode='jump';this.pose='jump';this.supportId=null;this.elapsed=0;this.departing=null;this.jetGoal=null;this.travelGoal=null;this.homeGoal=false;this.peakY=this.y;this.flight='none';return true;
  }
  standStill() {
    if(!this.support||!['idle','walk','land','trick'].includes(this.mode))return false;
    this.travelGoal=null;this.homeGoal=false;this.targetSurface=null;this.targetX=this.x;this.vx=this.vy=0;this.mode='idle';this.pose='idle';this.sinceDecision=0;return true;
  }
  playAt(surfaceId:string,x:number,y:number,pose:Pose,facing=1) {
    const s=this.world.surfaces.find(s=>s.id===surfaceId);if(!s||this.mode==='held')return false;
    this.travelGoal=null;this.homeGoal=false;this.flight='none';this.supportId=s.id;this.x=this.fitX(s,x);this.y=clamp(y,this.body.height+3,s.y);this.vx=this.vy=0;this.mode='playground';this.pose=pose;this.facing=facing;return true;
  }
  finishPlay() {
    if(this.mode!=='playground')return;
    const s=this.support;if(s&&Math.abs(this.y-s.y)<2){this.land(s,this.x);return;}
    this.release();
  }
  walkTo(x: number) {
    if (!this.support) return;
    this.targetX = this.fitX(this.support, x);
    this.mode = Math.abs(this.targetX - this.x) > 1 ? 'walk' : 'idle';
    this.facing = this.targetX >= this.x ? 1 : -1;
  }
  jumpTo(id: string, targetX?: number): boolean {
    if (this.mode === 'hang' || this.mode === 'swing') return this.swingTo(id,targetX);
    if (['held', 'climb', 'inside', 'entering'].includes(this.mode)) return false;
    const surface = this.world.surfaces.find(item => item.id === id);
    if (!surface || !this.support) return false;
    // A deliberate down-jump leaves the front of this one-way ledge. Without
    // this rule a large window would recatch every attempt to reach the Dock.
    this.departing = surface.y > this.y + 5 ? { id: this.support.id, y: this.y, windowId: this.support.windowId } : null;
    const x = this.fitX(surface, targetX ?? (surface.x + surface.right) / 2);
    const apex = Math.max(this.body.height + 3, Math.min(this.y, surface.y) - (surface.id === this.supportId ? 60 : 80));
    const rise = Math.max(12, this.y - apex);
    const vy = -Math.sqrt(2 * GRAVITY * rise);
    const time = -vy / GRAVITY + Math.sqrt(2 * Math.max(0, surface.y - apex) / GRAVITY);
    if (!Number.isFinite(time) || time < .12) return false;
    this.vx = (x - this.x) / time; this.vy = vy;
    this.facing = this.vx >= 0 ? 1 : -1; this.supportId = null; this.mode = 'jump'; this.pose = 'jump';
    this.targetSurface = id; this.targetX = x; this.elapsed = 0;
    this.peakY = this.y; this.flight = 'none'; this.jetGoal = null;
    if (this.y - surface.y > this.flightThreshold) { this.jetGoal = { id, x }; this.flight = 'jetpack'; this.vy = -240; }
    return true;
  }
  climbTo(id: string): boolean {
    const target = this.world.surfaces.find(surface => surface.id === id);
    if (target?.kind==='content'||!target?.frame || !this.support || target.y >= this.y || target.frame.y + target.frame.height < this.y - 12) return false;
    const leftSide = target.frame.x - this.body.footHalfWidth - 2;
    const rightSide = target.frame.x + target.frame.width + this.body.footHalfWidth + 2;
    const side = Math.abs(this.x - leftSide) < Math.abs(this.x - rightSide) ? leftSide : rightSide;
    // Climbing starts only where the foot is supported and the window's side
    // actually reaches that support. Otherwise use a jump.
    if (side < this.support.x + this.body.footHalfWidth || side > this.support.right - this.body.footHalfWidth || Math.abs(side - this.x) > 85) return false;
    this.climb = { id, fromX: this.x, fromY: this.y, side, duration: clamp((this.y - target.y) / 110, 1.5, 5) };
    this.mode = 'climb'; this.elapsed = 0; this.supportId = null; this.pose = 'climb';
    this.facing = side < target.x ? 1 : -1;
    return true;
  }
  explore() {
    if (this.mode === 'inside') { this.leaveHouse(); return; }
    const candidates = this.world.surfaces.filter(surface => surface.id !== this.supportId && surface.right - surface.x >= this.body.footHalfWidth * 2 + 12 && Math.abs(surface.y - this.y) < 1100);
    if (!candidates.length) { this.hop(); return; }
    const target = candidates[Math.floor(this.random() * candidates.length)];
    this.homeGoal = false;
    if (target.kind!=='content'&&target.windowId && this.random() < .18 && this.hangFrom(target.windowId)) return;
    if (this.random() < .25 && this.climbTo(target.id)) return;
    this.jumpTo(target.id, target.x + (target.right - target.x) * (.25 + this.random() * .5));
  }
  goHome() {
    if (this.mode === 'hang' || this.mode === 'swing') this.swingTo(this.world.house.surfaceId,this.world.house.x);
    this.travelGoal = null;
    this.homeGoal = true;
    if (this.mode === 'inside' || this.mode === 'entering' || this.mode === 'held' || !this.support) return;
    if (this.supportId !== this.world.house.surfaceId) this.jumpTo(this.world.house.surfaceId, this.world.house.x);
    else if (Math.abs(this.x - this.world.house.x) < 1) { this.x = this.world.house.x; this.y = this.world.house.y; this.mode = 'entering'; this.elapsed = 0; this.enteringProgress = 0; }
    else this.walkTo(this.world.house.x);
  }
  leaveHouse() {
    this.homeGoal = false; this.mode = 'leaving'; this.pose = 'walk'; this.elapsed = 0;
    this.x = this.world.house.x; this.y = this.world.house.y; this.supportId = this.world.house.surfaceId;
    const distance = 80 * (this.world.house.scale ?? 1) + this.body.footHalfWidth + 16;
    const right = this.fitX(this.world.dock, this.world.house.x + distance), left = this.fitX(this.world.dock, this.world.house.x - distance);
    this.targetX = right - this.world.house.x >= distance * .85 ? right : left; this.facing = this.targetX >= this.x ? 1 : -1;
  }
  wake() {
    this.homeGoal = false;
    if (['inside', 'entering'].includes(this.mode)) this.leaveHouse();
    else if (this.mode === 'walk') { this.mode = 'idle'; this.targetX = this.x; }
  }
  travelTo(id: string, x: number, speed = 58) {
    if (this.mode === 'hang' || this.mode === 'swing') this.swingTo(id,x);
    const surface = this.world.surfaces.find(item => item.id === id); if (!surface || this.mode === 'held') return;
    const target = this.fitX(surface, x);
    this.travelSpeed = Math.max(40, Math.min(180, speed));
    if (this.travelGoal?.id === id && Math.abs(this.travelGoal.x - target) < 1) return;
    this.homeGoal = false;
    if (this.insideHouse || this.mode === 'entering') this.leaveHouse();
    this.travelGoal = { id, x: target };
    if (this.support && !['jump', 'fall', 'climb', 'leaving'].includes(this.mode)) {
      if (this.supportId !== id) this.jumpTo(id, target); else this.walkTo(target);
    }
  }
  restoreInside() { this.x = this.world.house.x; this.y = this.world.house.y; this.supportId = this.world.house.surfaceId; this.mode = 'inside'; this.pose = 'sleep'; this.insideDuration = 0; this.houseDecisionDelay = 30 + this.random() * 60; }
  hangFrom(windowId?: number): boolean {
    if (!this.support || ['held', 'inside', 'entering', 'climb'].includes(this.mode)) return false;
    const handSpan=this.body.height/36*15;
    const candidates = (this.world.hangEdges ? this.world.hangEdges.map(e => ({id:e.windowId!,frame:e.frame!,left:e.x,right:e.right})) : (this.world.windows ?? this.world.surfaces.filter(s => s.windowId && s.frame).map(s => ({ id: s.windowId!, frame: s.frame! }))).map(w=>({...w,left:w.frame.x,right:w.frame.x+w.frame.width}))).filter(w => (!windowId || w.id === windowId) && w.right-w.left>handSpan*2+4&&w.frame.y + w.frame.height + this.handOffset < this.world.dock.y - 10);
    const target = candidates.sort((a, b) => Math.abs(a.frame.x + a.frame.width / 2 - this.x) - Math.abs(b.frame.x + b.frame.width / 2 - this.x))[0];
    if (!target) return false;
    const x = clamp(this.x, Math.max(this.body.footHalfWidth+2,target.left + handSpan), Math.min(this.world.bounds.width-this.body.footHalfWidth-2,target.right - handSpan)), y = target.frame.y + target.frame.height + this.handOffset;
    const apex = Math.max(this.body.height + 3, Math.min(this.y, y) - 60), vy = -Math.sqrt(2 * GRAVITY * Math.max(12, this.y - apex));
    const time = -vy / GRAVITY + Math.sqrt(2 * Math.max(0, y - apex) / GRAVITY);
    this.departing = { id: this.support.id, y: this.y, windowId: this.support.windowId };
    this.hangGoal = { windowId: target.id, ratio: (x - target.frame.x) / target.frame.width };
    this.homeGoal = false; this.travelGoal = null; this.supportId = null; this.vx = (x - this.x) / time; this.vy = vy; this.mode = 'jump'; this.pose = 'jump'; this.elapsed = 0;
    this.peakY = this.y; this.flight = 'none'; this.jetGoal = null;
    if(this.y-y>this.flightThreshold){this.jetGoal={id:`under:${target.id}`,x,hangWindowId:target.id};this.flight='jetpack';this.vy=-240;}
    return true;
  }
  trick(pose?: Pose) {
    if (!this.support || this.mode === 'inside') return;
    const choices: Pose[] = ['dance', 'roll', 'sneeze', 'stretch', 'wave', 'proud', 'yawn', 'look', 'sit', 'think'];
    this.trickPose = pose ?? choices[Math.floor(this.random() * choices.length)];
    this.trickDuration = this.trickPose === 'throw' ? .84 : this.trickPose === 'roll' ? 1.5 : 2.6;
    this.mode = 'trick'; this.elapsed = 0; this.pose = this.trickPose;
  }
  private land(surface: Surface, x: number) {
    this.flight = 'none'; this.jetGoal = null; this.swingTarget = null;
    this.peakY=surface.y;this.departing=null;
    this.hangGoal = null;
    this.x = this.fitX(surface, x); this.y = surface.y; this.supportId = surface.id;
    this.vx = this.vy = 0; this.mode = 'land'; this.pose = 'land'; this.elapsed = 0;
    this.targetSurface = null; this.sinceDecision = 0; this.decisionDelay = 2 + this.random() * 4;
  }
  private airStep(dt: number) {
    // A narrow Dock is not a full-width floor. Brake and align BEFORE crossing
    // its height; a drop below it gets a short visible recovery ascent.
    const dock=this.world.dock,outside=this.x<dock.x+this.body.footHalfWidth-.1||this.x>dock.right-this.body.footHalfWidth+.1;
    if(!this.jetGoal&&this.vy>=0&&(this.y>dock.y+.1||outside&&this.y+this.vy*dt>=dock.y-4))this.recoverDock();
    if (this.jetGoal) {
      const gripWindow=this.jetGoal.hangWindowId?this.windowFrame(this.jetGoal.hangWindowId):null;
      const target = gripWindow?{id:this.jetGoal.id,kind:'edge' as const,x:gripWindow.x,right:gripWindow.x+gripWindow.width,y:gripWindow.y+gripWindow.height+this.handOffset}:this.world.surfaces.find(s => s.id === this.jetGoal!.id);
      if (!target) { this.jetGoal = null; this.flight = 'none'; this.vy = 0; }
      else {
        const x = this.fitX(target,gripWindow&&this.hangGoal?gripWindow.x+gripWindow.width*this.hangGoal.ratio:this.jetGoal.x), apex = Math.max(this.body.height + 3,target.y - 35);
        this.vx = clamp((x - this.x) * 2,-260,260); this.x += this.vx * dt;
        this.vy = -240; this.y = Math.max(apex,this.y - 240 * dt); this.peakY = this.y;
        this.pose = 'jump';
        if (this.y <= apex + .01 && Math.abs(x-this.x) < 8) { this.jetGoal = null; this.flight = 'none'; this.vy = -65; this.vx = (x-this.x) / .34; }
        return;
      }
    }
    this.peakY = Math.min(this.peakY,this.y);
    if (!this.hangGoal && this.vy > 0) {
      const target = this.world.surfaces.find(s => s.id === this.targetSurface && s.y > this.y) ?? this.landingBelow();
      if (this.flight === 'parachute' || target.y - this.peakY > this.flightThreshold && this.y - this.peakY > 22 && this.y>this.body.height*1.65) {
        this.flight = 'parachute'; this.vy = Math.min(this.vy,135);
        const planned = this.targetSurface === target.id;
        this.targetSurface = target.id; this.targetX = this.fitX(target,planned ? this.targetX : this.x);
        this.vx = clamp((this.targetX - this.x) * 2,-220,220);
      }
    }
    const oldX = this.x, oldY = this.y, oldVy = this.vy;
    const gravity = this.flight === 'parachute' ? 0 : GRAVITY;
    const newY = oldY + oldVy * dt + .5 * gravity * dt * dt;
    const newVy = oldVy + gravity * dt;
    if (this.hangGoal && newVy >= 0) {
      const r = this.windowFrame(this.hangGoal.windowId), targetY = r ? r.y + r.height + this.handOffset : 0;
      if (!r) this.hangGoal = null;
      else if (oldY <= targetY && newY >= targetY && oldX >= r.x + 15 && oldX <= r.x + r.width - 15) {
        this.mode = 'hang'; this.pose = 'hang'; this.x = r.x + r.width * this.hangGoal.ratio; this.y = targetY; this.vx = this.vy = 0; this.elapsed = 0; return;
      }
    }
    let landing: { surface: Surface; time: number; x: number } | null = null;
    if (newVy >= 0) for (const surface of this.world.surfaces) {
      if (this.hangGoal && surface.windowId === this.hangGoal.windowId) continue;
      if (this.departing && (surface.id === this.departing.id || this.departing.windowId !== undefined && surface.windowId === this.departing.windowId)) continue;
      if (oldY > surface.y + .01 || newY < surface.y) continue;
      const discriminant = oldVy * oldVy + 2 * gravity * (surface.y - oldY);
      if (discriminant < 0) continue;
      const time = gravity ? (-oldVy + Math.sqrt(discriminant)) / gravity : (surface.y-oldY) / Math.max(.001,oldVy);
      const atX = oldX + this.vx * time;
      if (time < -.001 || time > dt + .001 || atX < surface.x + this.body.footHalfWidth-.1 || atX > surface.right - this.body.footHalfWidth+.1) continue;
      if (!landing || time < landing.time) landing = { surface, time, x: atX };
    }
    if (landing) { this.land(landing.surface, landing.x); return; }
    this.x = oldX + this.vx * dt; this.y = newY; this.vy = newVy;
    if (this.departing && this.y > this.departing.y + 4) this.departing = null;
    if (this.x < this.body.footHalfWidth || this.x > this.world.bounds.width - this.body.footHalfWidth) {
      this.x = clamp(this.x, this.body.footHalfWidth, this.world.bounds.width - this.body.footHalfWidth); this.vx *= -.2;
    }
    if (this.y > this.world.bounds.height + this.body.height) {
      this.land(this.world.dock, this.world.house.x - 100); this.rescued = true;
    } else this.pose = this.vy < -40 ? 'jump' : 'fall';
  }
  tick(dt: number, flags: MotionFlags) {
    dt = Math.min(.1, Math.max(0, dt));
    if (flags.paused || !dt) return;
    this.elapsed += dt; this.sinceDecision += dt;
    if (this.previousSleeping && !flags.sleeping && !flags.keepInside) this.wake();
    this.previousSleeping = flags.sleeping;
    if (this.mode === 'held') { this.pose = 'held'; return; }
    if (this.mode === 'playground') return;
    if (this.mode === 'hang' || this.mode === 'swing') {
      const r = this.hangGoal && this.windowFrame(this.hangGoal.windowId);
      const gripX=r&&r.x+r.width*this.hangGoal!.ratio;
      const visible=!this.world.hangEdges||this.world.hangEdges.some(e=>e.windowId===this.hangGoal?.windowId&&gripX!>=e.x+12&&gripX!<=e.right-12);
      if (!r || !visible) { this.hangGoal = null; this.mode = 'fall'; this.release(); return; }
      if (this.mode === 'hang' && (flags.sleeping || this.elapsed > 5.5)) this.swingTo();
      const angle = this.swingAngle;
      const handX=13*this.body.height/36*this.facing;
      this.x = r.x + r.width * this.hangGoal!.ratio + handX*(1-Math.cos(angle)) - Math.sin(angle)*this.handOffset;
      this.y = r.y + r.height - handX*Math.sin(angle) + Math.cos(angle)*this.handOffset; this.pose = 'hang';
      if (this.mode === 'swing' && this.elapsed > .85) {
        const target = this.swingTarget ?? { id:this.world.dock.id,x:this.x };
        this.hangGoal = null; this.swingTarget = null; this.mode = 'fall'; this.release();
        this.targetSurface = target.id; this.targetX = target.x; this.vy = -130;
        const surface = this.world.surfaces.find(s => s.id===target.id) ?? this.world.dock;
        const time = (130 + Math.sqrt(130*130+2*GRAVITY*Math.max(0,surface.y-this.y))) / GRAVITY;
        this.vx = (target.x-this.x)/Math.max(.2,time); this.mode = 'jump';
      }
      return;
    }
    if (this.mode === 'inside') {
      this.pose = flags.sleeping ? 'sleep' : 'look'; this.x = this.world.house.x; this.y = this.world.house.y;
      this.insideDuration += dt;
      if (!flags.sleeping && !flags.focused && !flags.keepInside && this.insideDuration > this.houseDecisionDelay) {
        this.insideDuration = 0; this.houseDecisionDelay = 30 + this.random() * 120;
        if (this.random() < .6) this.leaveHouse();
      }
      return;
    }
    if (this.mode === 'entering') {
      this.enteringProgress = clamp(this.elapsed / .85, 0, 1); this.pose = 'walk';
      if (this.enteringProgress >= 1) { this.mode = 'inside'; this.insideDuration = 0; this.houseDecisionDelay = 30 + this.random() * 60; this.pose = 'sleep'; }
      return;
    }
    if (['jump', 'fall'].includes(this.mode)) {
      let remaining = dt;
      while (remaining > 0 && ['jump', 'fall'].includes(this.mode)) { const step = Math.min(remaining, 1 / 120); this.airStep(step); remaining -= step; }
      return;
    }
    if (this.mode === 'climb' && this.climb) {
      const destination = this.world.surfaces.find(surface => surface.id === this.climb!.id);
      if (!destination) { this.mode = 'fall'; this.vy = 0; this.climb = null; return; }
      const t = clamp(this.elapsed / this.climb.duration, 0, 1);
      if (t < .16) {
        this.x = this.climb.fromX + (this.climb.side - this.climb.fromX) * t / .16; this.y = this.climb.fromY; this.pose = 'walk';
      } else if (t < .84) {
        this.x = this.climb.side; this.y = this.climb.fromY + (destination.y - this.climb.fromY) * (t - .16) / .68; this.pose = 'climb';
      } else {
        const endX = this.fitX(destination, this.climb.side);
        const u = (t - .84) / .16; this.x = this.climb.side + (endX - this.climb.side) * u;
        this.y = destination.y - Math.sin(u * Math.PI) * 24; this.pose = 'jump';
      }
      if (t >= 1) { this.land(destination, this.x); this.climb = null; }
      return;
    }
    const support = this.support;
    if (!support) { this.mode = 'fall'; this.vy = 0; return; }
    this.y = support.y;
    if (this.mode === 'land') { this.pose = 'land'; if (this.elapsed > .22) { this.mode = 'idle'; this.pose = 'idle'; } return; }
    if (this.mode === 'trick') { this.pose = this.trickPose; if (this.elapsed > this.trickDuration) { this.mode = 'idle'; this.sinceDecision = 0; } return; }
    if (this.travelGoal && !flags.sleeping) {
      const destination = this.world.surfaces.find(surface => surface.id === this.travelGoal!.id);
      if (!destination) this.travelGoal = null;
      else if (this.mode === 'idle') {
        if (this.supportId !== destination.id) this.jumpTo(destination.id, this.travelGoal.x);
        else if (Math.abs(this.x - this.travelGoal.x) > 1) this.walkTo(this.travelGoal.x);
        else this.travelGoal = null;
      }
    }
    if (flags.sleeping && !this.homeGoal) this.goHome();
    if (this.homeGoal && this.mode === 'idle') this.goHome();
    if (this.mode === 'leaving' || this.mode === 'walk') {
      if ((flags.focused || flags.busy) && !this.homeGoal && !this.travelGoal && this.mode !== 'leaving') { this.mode = 'idle'; this.targetX = this.x; }
      else {
        this.targetX = this.fitX(support, this.targetX);
        const distance = this.targetX - this.x;
        const speed = this.travelGoal ? this.travelSpeed : 58;
        const step = Math.sign(distance) * Math.min(Math.abs(distance), dt * speed);
        this.x += step; this.facing = distance >= 0 ? 1 : -1; this.pose = speed > 90 ? 'run' : 'walk';
        if (Math.abs(distance) <= 1) {
          this.x = this.targetX;
          this.mode = 'idle'; this.pose = 'idle'; this.sinceDecision = 0;
          if (this.homeGoal && this.supportId === this.world.house.surfaceId) { this.mode = 'entering'; this.elapsed = 0; this.enteringProgress = 0; }
        }
      }
    }
    if (this.mode === 'idle' && !this.homeGoal && !this.travelGoal) {
      this.pose = 'idle';
      if (flags.roam && !flags.focused && !flags.busy && !flags.sleeping && this.sinceDecision > this.decisionDelay) {
        this.sinceDecision = 0; this.decisionDelay = 5 + this.random() * 7;
        const choice = this.random();
        if (choice < .1) this.goHome();
        else if (choice < .46 && this.world.surfaces.length > 1) this.explore();
        else if (choice < .67) this.trick();
        else this.walkTo(support.x + this.body.footHalfWidth + this.random() * Math.max(0, support.right - support.x - this.body.footHalfWidth * 2));
      }
    }
  }
}
