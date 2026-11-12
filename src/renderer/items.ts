import { Application, Sprite } from 'pixi.js';
import { FallingCookie } from '../core/cookie.ts';
import { binRect } from '../core/desktop-items.ts';
import { contains } from '../shared/geometry.ts';
import type { DesktopBridge, PetState, Rect, World } from '../shared/types.ts';
import type { Motion } from '../core/motion.ts';
import { makeGlyph, makeShadow } from './sprite.ts';
import { gridTexture } from './sprite.ts';
import { toyGrid } from '../shared/toy-art.ts';
import { toyInfo } from '../core/toys.ts';
import { binGrid } from '../shared/bin-art.ts';
import { biscuitGrid } from '../shared/food-art.ts';
import { mealSample } from '../shared/animation.ts';
import { petScale } from '../core/state.ts';
import { returnsToPlayer, returnThrow } from '../core/toy-return.ts';
import type { SoundBank } from './sound.ts';
interface Item { physics:FallingCookie;sprite:Sprite;shadow:Sprite;sent:string;availableAt:number;userOriginX:number;bites:number;returns:number;returning:{age:number;launched:boolean;surfaceId:string|null}|null }
export class DesktopItems {
  private close=document.createElement('button');private pointer={x:-100,y:-100};private hovered:Item|null=null;
  readonly cookies:Item[]=[];private messes=new Map<string,Item>();readonly bin=new Sprite();private binKey='';
  private bite:{x:number;y:number}|null=null;
  private drag:{item:Item;kind:'cookie'|'mess';dx:number;dy:number;lastX:number;lastY:number;lastAt:number;vx:number;vy:number}|null=null;
  constructor(private app:Application,private bridge:DesktopBridge,private world:()=>World,private state:()=>PetState,private motion:Motion,private sounds:SoundBank,private expanded:()=>boolean,private beforeEat:()=>void){
    this.close.className='desktop-remove';this.close.hidden=true;this.close.textContent='×';document.body.appendChild(this.close);window.addEventListener('pointermove',e=>{this.pointer={x:e.clientX,y:e.clientY};});
    this.close.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();});this.close.addEventListener('click',()=>{if(this.hovered)this.bridge.removeToy(this.hovered.physics.id);this.close.hidden=true;this.hovered=null;this.beforeEat();});
    this.bin.zIndex=11;this.bin.anchor.set(.5,1);this.app.stage.addChild(this.bin);
    bridge.onCookie(drop=>{if(this.cookies.some(i=>i.physics.id===drop.id))return;this.cookies.push(this.make(new FallingCookie(drop),'cookie'));sounds.play('cookie');});
  }
  private make(physics:FallingCookie,kind:'cookie'|'poop'):Item{const sprite=physics.kind?new Sprite(gridTexture(toyGrid(physics.kind),`toy:${physics.kind}`)):kind==='cookie'?new Sprite(gridTexture(biscuitGrid(), 'biscuit:0')):makeGlyph(kind),shadow=makeShadow();sprite.anchor.set(.5);sprite.zIndex=13;shadow.zIndex=3;this.app.stage.addChild(sprite,shadow);return{physics,sprite,shadow,sent:'',availableAt:0,userOriginX:physics.x,bites:0,returns:0,returning:null};}
  get dragging(){return !!this.drag;}
  get eating(){return this.cookies.some(i=>i.physics.eating>0&&!i.physics.kind);}
  get meal(){const item=this.cookies.find(i=>!i.physics.kind&&i.physics.eating>0);return item?mealSample(item.physics.eating):null;}
  get busy(){return this.eating||this.cookies.some(i=>i.returning&&!i.returning.launched||i.physics.eating>0);}
  get returnPose(){return this.cookies.some(i=>i.returning&&!i.returning.launched)?'throw' as const:null;}
  takeBite(){const bite=this.bite;this.bite=null;return bite;}
  get playing(){return this.cookies.find(i=>i.physics.kind&&i.physics.eating>0);}
  get playPose(){return this.playing?.physics.kind?toyInfo(this.playing.physics.kind).pose:null;}
  get target(){return this.cookies.find(i=>i.physics.settled&&!i.physics.held&&!i.physics.done&&!i.returning&&performance.now()>=i.availableAt);}
  get gazeTarget(){return this.cookies.find(i=>i.physics.held||i.physics.eating>0||i.returning&&!i.returning.launched)??this.target??this.cookies.find(i=>!i.physics.settled);}
  snapshots(){return [...this.cookies.map(i=>({kind:i.physics.kind??'cookie',id:i.physics.id,x:i.physics.x,y:i.physics.y,drawX:i.sprite.x,drawY:i.sprite.y,held:i.physics.held,surface:i.physics.surfaceId,eating:i.physics.eating,meal:!i.physics.kind&&i.physics.eating?mealSample(i.physics.eating).phase:null,bites:i.bites,returning:i.returning?.launched?'air':i.returning?'windup':null,returns:i.returns})),...Array.from(this.messes.values(),i=>({kind:'mess',id:i.physics.id,x:i.physics.x,y:i.physics.y,held:i.physics.held,surface:i.physics.surfaceId}))];}
  private rect(item:Item):Rect{return{x:item.sprite.x-18,y:item.sprite.y-18,width:36,height:36};}
  regions(){return [...this.cookies.map(i=>this.rect(i)),...Array.from(this.messes.values(),i=>this.rect(i)),...(this.close.hidden?[]:[this.close.getBoundingClientRect().toJSON()]),...(!this.expanded()?[binRect(this.world(),this.state().settings.houseSize)]:[])];}
  hit(x:number,y:number){return[...this.messes.values(),...this.cookies].some(i=>contains(this.rect(i),x,y));}
  down(x:number,y:number){const item=[...this.messes.values(),...this.cookies].find(i=>contains(this.rect(i),x,y));if(!item)return false;const kind=this.cookies.includes(item)?'cookie':'mess',at={x:item.sprite.x,y:item.sprite.y};this.drag={item,kind,dx:x-at.x,dy:y-at.y,lastX:x,lastY:y,lastAt:performance.now(),vx:0,vy:0};item.userOriginX=at.x;item.availableAt=0;item.returning=null;item.physics.grab();item.physics.dragTo(at.x,at.y);this.motion.travelGoal=null;this.reportPositions();return true;}
  move(x:number,y:number){if(!this.drag)return;const d=this.drag,at=performance.now(),dt=Math.max(.016,(at-d.lastAt)/1000);d.vx=(x-d.lastX)/dt;d.vy=(y-d.lastY)/dt;d.lastX=x;d.lastY=y;d.lastAt=at;d.item.physics.dragTo(Math.max(12,Math.min(this.world().bounds.width-12,x-d.dx)),Math.max(12,Math.min(this.world().bounds.height-12,y-d.dy)));}
  up(cancel=false){if(!this.drag)return;const d=this.drag;this.drag=null;if(!cancel&&d.kind==='mess'&&!this.expanded()&&contains(binRect(this.world(),this.state().settings.houseSize),d.lastX,d.lastY)){this.bridge.cleanMess(d.item.physics.id,d.lastX,d.lastY);d.item.physics.release();this.sounds.play('clean');return;}const fresh=performance.now()-d.lastAt<140;d.item.physics.release(cancel||!fresh?0:d.vx,cancel||!fresh?0:d.vy);this.reportPositions();this.sounds.play('drop');}
  removeCookie(id:string){const i=this.cookies.findIndex(c=>c.physics.id===id);if(i>=0){if(this.drag?.item===this.cookies[i])this.drag=null;this.destroy(this.cookies[i]);this.cookies.splice(i,1);}}
  clearCookies(){for(const c of [...this.cookies])this.removeCookie(c.physics.id);}
  private destroy(item:Item){item.sprite.destroy();item.shadow.destroy();}
  reportPositions(){for(const item of this.cookies){const p=item.physics,value={id:p.id,x:p.x,y:p.y,surfaceId:p.surfaceId,held:p.held},key=JSON.stringify(value);if(item.sent!==key){item.sent=key;this.bridge.moveCookie(value);}}}
  update(dt:number,paused:boolean,clock:number){
    const closeRect=this.close.getBoundingClientRect(),overClose=!this.close.hidden&&contains({x:closeRect.x-5,y:closeRect.y-5,width:closeRect.width+10,height:closeRect.height+10},this.pointer.x,this.pointer.y),hover=!paused&&!this.drag&&!this.expanded()?this.cookies.find(i=>i.physics.kind&&!i.physics.held&&contains(this.rect(i),this.pointer.x,this.pointer.y))??(overClose?this.hovered:null):null;
    const was=this.close.hidden;this.hovered=hover&&this.cookies.includes(hover)?hover:null;this.close.hidden=!this.hovered;
    if(this.hovered){const r=this.rect(this.hovered);this.close.style.left=`${r.x+r.width-5}px`;this.close.style.top=`${Math.max(4,r.y-8)}px`;this.close.setAttribute('aria-label',`${toyInfo(this.hovered.physics.kind!).name} entfernen`);this.close.dataset.toy=this.hovered.physics.id;}
    if(was!==this.close.hidden)this.beforeEat();
    const state=this.state(),world=this.world(),alive=new Set(state.messes.map(m=>m.id));
    for(const[id,item]of this.messes)if(!alive.has(id)){this.destroy(item);this.messes.delete(id);}
    for(const mess of state.messes)if(!this.messes.has(mess.id)){
      const support=world.surfaces.find(s=>s.id===mess.surfaceId)??world.surfaces.find(s=>s.windowId===mess.windowId)??world.dock;
      const physics=new FallingCookie({...mess,x:Math.max(support.x+13,Math.min(support.right-13,mess.x)),y:support.y-11});physics.surfaceId=support.id;physics.settled=true;this.messes.set(mess.id,this.make(physics,'poop'));
    }
    const bin=binRect(world,state.settings.houseSize),hot=this.drag?.kind==='mess'&&contains(bin,this.drag.lastX,this.drag.lastY),binKey=`${state.settings.houseColor}:${hot}`;if(binKey!==this.binKey){this.bin.texture=gridTexture(binGrid(state.settings.houseColor,!!hot),`bin:${binKey}`);this.binKey=binKey;}this.bin.position.set(bin.x+bin.width/2,world.house.y);this.bin.width=bin.width;this.bin.height=bin.height;this.bin.visible=!this.expanded()&&!state.paused;this.bin.tint=hot?'#fff1bf':'#ffffff';
    const target=this.target;
    for(const item of [...this.cookies,...this.messes.values()]){
      const p=item.physics,isCookie=this.cookies.includes(item),support=world.surfaces.find(s=>s.id===p.surfaceId);
      const returning=item.returning;
      if(returning&&!paused){
        returning.age+=dt;
        if(!returning.launched&&returning.age>=.54){
          const launch=returnThrow(p.kind!,world,{x:this.motion.x,y:this.motion.y,surfaceId:returning.surfaceId},item.userOriginX);
          p.dragTo(launch.x,launch.y);p.release(launch.vx,launch.vy,launch.ignoreSurfaceId);returning.launched=true;item.returns=Math.min(999,item.returns+1);this.reportPositions();this.bridge.lifeEvent('fetch',p.id);this.sounds.play('drop');
        }else if(returning.launched&&p.settled)item.returning=null;
      }
      const eating=isCookie&&item===target&&!p.held&&!this.motion.insideHouse&&this.motion.supportId===p.surfaceId&&Math.abs(this.motion.x-p.x)<8&&Math.abs(this.motion.y-(support?.y??-1000))<2&&['idle','walk'].includes(this.motion.mode);
      if(p.tick(dt,world.dock,eating,paused,world.surfaces,world.bounds.width)&&isCookie){this.reportPositions();this.beforeEat();this.bridge.eatCookie(p.id);this.sounds.play(p.kind?'bonus':'eat');if(p.kind){p.done=false;p.eating=0;item.availableAt=performance.now()+15_000;if(returnsToPlayer(p.kind)){const surfaceId=p.surfaceId;p.grab();item.returning={age:0,launched:false,surfaceId};this.motion.facing=item.userOriginX<this.motion.x?-1:1;this.motion.trick('throw');}else this.motion.trick(toyInfo(p.kind).pose);}else this.removeCookie(p.id);continue;}
      const scale=petScale(state),meal=!p.kind&&p.eating?mealSample(p.eating):null;
      item.sprite.position.set(Math.round(meal?this.motion.x+this.motion.facing*meal.x*scale:p.eating?this.motion.x+this.motion.facing*8*scale:p.x),Math.round(meal?this.motion.y+meal.y*scale:p.eating?this.motion.y-9*scale:p.y));
      if(meal&&p.eating<.25){const t=Math.min(1,p.eating/.25),ease=t*t*(3-2*t);item.sprite.x=Math.round(p.x+(item.sprite.x-p.x)*ease);item.sprite.y=Math.round(p.y+(item.sprite.y-p.y)*ease);}
      if(meal){if(meal.bites>item.bites&&!paused){item.bites=meal.bites;this.bite={x:this.motion.x+this.motion.facing*3*scale,y:this.motion.y-7.5*scale};this.sounds.play('eat');}item.sprite.texture=gridTexture(biscuitGrid(meal.bites),`biscuit:${meal.bites}`);}
      if(p.kind==='mouse'){const frame=Math.floor(clock*4)%2;item.sprite.texture=gridTexture(toyGrid('mouse',frame),`toy:mouse:${frame}`);}
      item.sprite.scale.set(p.kind?1.8:meal?scale*.9:2.5);item.sprite.rotation=p.held?0:p.kind==='frisbee'&&!p.settled?clock*9:p.kind==='plane'?Math.atan2(p.vy,p.vx)*.2:meal?-.18*this.motion.facing:isCookie?Math.sin(clock*5)*.04:0;item.sprite.visible=!state.paused&&(!meal||meal.visible);
      if(meal)item.sprite.scale.x*=-this.motion.facing;
      if(item.returning&&!item.returning.launched){const f=Math.min(7,Math.floor(item.returning.age/.09)),hx=[32,30,26,25,30,38,41,36][f]-24,hy=[30,24,20,18,18,22,26,29][f]-36;item.sprite.position.set(this.motion.x+hx*scale*this.motion.facing,this.motion.y+hy*scale);item.sprite.rotation=this.motion.facing*item.returning.age*.6;}
      if(p.kind&&p.eating){item.sprite.y-=p.kind==='plush'?2:Math.abs(Math.sin(clock*6))*14;item.sprite.rotation=p.kind==='plush'?-.2:Math.sin(clock*7)*.3;}
      const under=world.surfaces.filter(s=>p.x>=s.x&&p.x<=s.right&&s.y>=p.y).sort((a,b)=>a.y-b.y)[0]??world.dock;
      item.shadow.position.set(p.x,under.y);item.shadow.scale.set(.8,.75);item.shadow.alpha=.1;item.shadow.visible=!p.eating&&!p.held&&!state.paused;
    }
  }
}
