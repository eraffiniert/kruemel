import { Application, Sprite } from 'pixi.js';
import { FallingCookie } from '../core/cookie.ts';
import { binRect } from '../core/desktop-items.ts';
import { contains } from '../shared/geometry.ts';
import type { DesktopBridge, PetState, Rect, World } from '../shared/types.ts';
import type { Motion } from '../core/motion.ts';
import { makeGlyph, makeShadow } from './sprite.ts';
import type { SoundBank } from './sound.ts';
interface Item { physics:FallingCookie;sprite:Sprite;shadow:Sprite;sent:string }
export class DesktopItems {
  readonly cookies:Item[]=[];private messes=new Map<string,Item>();readonly bin=makeGlyph('bin');
  private drag:{item:Item;kind:'cookie'|'mess';dx:number;dy:number;lastX:number;lastY:number;lastAt:number;vx:number;vy:number}|null=null;
  constructor(private app:Application,private bridge:DesktopBridge,private world:()=>World,private state:()=>PetState,private motion:Motion,private sounds:SoundBank,private expanded:()=>boolean,private beforeEat:()=>void){
    this.bin.zIndex=11;this.app.stage.addChild(this.bin);
    bridge.onCookie(drop=>{if(this.cookies.some(i=>i.physics.id===drop.id))return;this.cookies.push(this.make(new FallingCookie(drop),'cookie'));sounds.play('cookie');});
  }
  private make(physics:FallingCookie,kind:'cookie'|'poop'):Item{const sprite=makeGlyph(kind),shadow=makeShadow();sprite.zIndex=13;shadow.zIndex=3;this.app.stage.addChild(sprite,shadow);return{physics,sprite,shadow,sent:''};}
  get dragging(){return !!this.drag;}
  get eating(){return this.cookies.some(i=>i.physics.eating>0);}
  get target(){return this.cookies.find(i=>i.physics.settled&&!i.physics.held&&!i.physics.done);}
  get gazeTarget(){return this.cookies.find(i=>i.physics.held)??this.target??this.cookies[0];}
  snapshots(){return [...this.cookies.map(i=>({kind:'cookie',id:i.physics.id,x:i.physics.x,y:i.physics.y,held:i.physics.held,surface:i.physics.surfaceId})),...Array.from(this.messes.values(),i=>({kind:'mess',id:i.physics.id,x:i.physics.x,y:i.physics.y,held:i.physics.held,surface:i.physics.surfaceId}))];}
  private rect(item:Item):Rect{return{x:item.physics.x-18,y:item.physics.y-18,width:36,height:36};}
  regions(){return [...this.cookies.map(i=>this.rect(i)),...Array.from(this.messes.values(),i=>this.rect(i)),...(!this.expanded()?[binRect(this.world(),this.state().settings.houseSize)]:[])];}
  hit(x:number,y:number){return[...this.messes.values(),...this.cookies].some(i=>contains(this.rect(i),x,y));}
  down(x:number,y:number){const item=[...this.messes.values(),...this.cookies].find(i=>contains(this.rect(i),x,y));if(!item)return false;const kind=this.cookies.includes(item)?'cookie':'mess';this.drag={item,kind,dx:x-item.physics.x,dy:y-item.physics.y,lastX:x,lastY:y,lastAt:performance.now(),vx:0,vy:0};item.physics.grab();this.motion.travelGoal=null;this.reportPositions();return true;}
  move(x:number,y:number){if(!this.drag)return;const d=this.drag,at=performance.now(),dt=Math.max(.016,(at-d.lastAt)/1000);d.vx=(x-d.lastX)/dt;d.vy=(y-d.lastY)/dt;d.lastX=x;d.lastY=y;d.lastAt=at;d.item.physics.dragTo(Math.max(12,Math.min(this.world().bounds.width-12,x-d.dx)),Math.max(12,Math.min(this.world().bounds.height-12,y-d.dy)));}
  up(cancel=false){if(!this.drag)return;const d=this.drag;this.drag=null;if(!cancel&&d.kind==='mess'&&!this.expanded()&&contains(binRect(this.world(),this.state().settings.houseSize),d.lastX,d.lastY)){this.bridge.cleanMess(d.item.physics.id,d.lastX,d.lastY);d.item.physics.release();this.sounds.play('clean');return;}const fresh=performance.now()-d.lastAt<140;d.item.physics.release(cancel||!fresh?0:d.vx,cancel||!fresh?0:d.vy);this.reportPositions();this.sounds.play('drop');}
  removeCookie(id:string){const i=this.cookies.findIndex(c=>c.physics.id===id);if(i>=0){if(this.drag?.item===this.cookies[i])this.drag=null;this.destroy(this.cookies[i]);this.cookies.splice(i,1);}}
  clearCookies(){for(const c of [...this.cookies])this.removeCookie(c.physics.id);}
  private destroy(item:Item){item.sprite.destroy();item.shadow.destroy();}
  reportPositions(){for(const item of this.cookies){const p=item.physics,value={id:p.id,x:p.x,y:p.y,surfaceId:p.surfaceId,held:p.held},key=JSON.stringify(value);if(item.sent!==key){item.sent=key;this.bridge.moveCookie(value);}}}
  update(dt:number,paused:boolean,clock:number){
    const state=this.state(),world=this.world(),alive=new Set(state.messes.map(m=>m.id));
    for(const[id,item]of this.messes)if(!alive.has(id)){this.destroy(item);this.messes.delete(id);}
    for(const mess of state.messes)if(!this.messes.has(mess.id)){
      const support=world.surfaces.find(s=>s.id===mess.surfaceId)??world.surfaces.find(s=>s.windowId===mess.windowId)??world.dock;
      const physics=new FallingCookie({...mess,x:Math.max(support.x+13,Math.min(support.right-13,mess.x)),y:support.y-11});physics.surfaceId=support.id;physics.settled=true;this.messes.set(mess.id,this.make(physics,'poop'));
    }
    const bin=binRect(world,state.settings.houseSize);this.bin.position.set(bin.x+bin.width/2,world.house.y-15);this.bin.visible=!this.expanded()&&!state.paused;this.bin.tint=this.drag?.kind==='mess'&&contains(bin,this.drag.lastX,this.drag.lastY)?'#f7db86':'#ffffff';
    const target=this.target;
    for(const item of [...this.cookies,...this.messes.values()]){
      const p=item.physics,isCookie=this.cookies.includes(item),support=world.surfaces.find(s=>s.id===p.surfaceId);
      const eating=isCookie&&item===target&&!p.held&&!this.motion.insideHouse&&this.motion.supportId===p.surfaceId&&Math.abs(this.motion.x-p.x)<8&&Math.abs(this.motion.y-(support?.y??-1000))<2&&['idle','walk'].includes(this.motion.mode);
      if(p.tick(dt,world.dock,eating,paused,world.surfaces,world.bounds.width)&&isCookie){this.reportPositions();this.beforeEat();this.bridge.eatCookie(p.id);this.sounds.play('eat');this.removeCookie(p.id);continue;}
      const progress=p.eating/1.6;
      item.sprite.position.set(Math.round(p.eating?this.motion.x+this.motion.facing*9*(state.settings.size+1.5):p.x),Math.round(p.eating?this.motion.y-9*(state.settings.size+1.5):p.y));
      item.sprite.scale.set(3*(1-progress*.62));item.sprite.rotation=p.held?0:isCookie?Math.sin(clock*5)*.08:0;item.sprite.visible=!state.paused;
      const under=world.surfaces.filter(s=>p.x>=s.x&&p.x<=s.right&&s.y>=p.y).sort((a,b)=>a.y-b.y)[0]??world.dock;
      item.shadow.position.set(p.x,under.y);item.shadow.scale.set(.8,.75);item.shadow.alpha=.1;item.shadow.visible=!p.eating&&!p.held&&!state.paused;
    }
  }
}
