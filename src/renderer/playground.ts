import { Application, Sprite } from 'pixi.js';
import { dropProp, placedProp, PROPS } from '../core/playground.ts';
import { contains } from '../shared/geometry.ts';
import { propGrid } from '../shared/living-art.ts';
import { gridTexture } from './sprite.ts';
import type { DesktopBridge, PetState, PlaygroundProp, Pose, Rect, Surface, World } from '../shared/types.ts';
import type { Motion } from '../core/motion.ts';
import type { SoundBank } from './sound.ts';
export class Playground{
 private sprites=new Map<string,Sprite>();private close=document.createElement('button');private pointer={x:-100,y:-100};private hovered:string|null=null;
 private drag:{prop:PlaygroundProp;x:number;y:number;dx:number;dy:number;moved:boolean}|null=null;
 private key='';private next=12;private cursor=0;private preferred:string|null=null;private active:{id:string;kind:PlaygroundProp['kind'];age:number}|null=null;
 constructor(private app:Application,private bridge:DesktopBridge,private state:()=>PetState,private world:()=>World,private motion:Motion,private sounds:SoundBank,private expanded:()=>boolean,private changed:()=>void){
  this.close.className='desktop-remove';this.close.hidden=true;this.close.textContent='×';document.body.appendChild(this.close);
  this.close.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();});this.close.addEventListener('click',()=>{if(this.hovered)this.bridge.removeProp(this.hovered);this.hovered=null;this.close.hidden=true;this.changed();});
  window.addEventListener('pointermove',e=>{this.pointer={x:e.clientX,y:e.clientY};});
 }
 private get props(){return this.state().playground;}
 private placed(p:PlaygroundProp){return placedProp(p,this.world(),this.motion.body.footHalfWidth,this.motion.body.height);}
 terrain(force=false){
  const base=this.world(),surfaces:Surface[]=this.props.filter(p=>p.kind!=='hoop'&&p.id!==this.drag?.prop.id).map(p=>{const a=this.placed(p);return{id:'prop:'+p.id,kind:'edge',x:a.rect.x+5,right:a.rect.x+a.rect.width-5,y:a.y-22,windowId:base.surfaces.find(s=>s.id===a.surfaceId)?.windowId};});
  const key=JSON.stringify([base.timestamp,surfaces]);if(force||key!==this.key){this.key=key;this.motion.setWorld({...base,surfaces:[...base.surfaces,...surfaces]});}
 }
 get dragging(){return!!this.drag;}
 get busy(){return!!this.active||!!this.preferred;}
 get pose():Pose|null{return this.active?.kind==='hoop'&&this.active.age<1.2?'roll':null;}
 regions():Rect[]{if(this.expanded()||this.state().paused)return[];return this.props.map(p=>{if(this.drag?.prop.id===p.id){const a=this.placed(p);return{x:this.drag.x-a.rect.width/2,y:this.drag.y-a.rect.height,width:a.rect.width,height:a.rect.height};}return this.placed(p).rect;}).concat(this.close.hidden?[]:[this.close.getBoundingClientRect().toJSON()]);}
 hit(x:number,y:number){return !this.expanded()&&this.props.some(p=>contains(this.placed(p).rect,x,y));}
 down(x:number,y:number){if(this.expanded())return false;const p=[...this.props].reverse().find(p=>contains(this.placed(p).rect,x,y));if(!p)return false;const a=this.placed(p);this.drag={prop:p,x:a.x,y:a.y,dx:x-a.x,dy:y-a.y,moved:false};this.preferred=null;this.motion.travelGoal=null;return true;}
 move(x:number,y:number){if(!this.drag)return;const d=this.drag,nx=Math.max(40,Math.min(this.world().bounds.width-40,x-d.dx)),ny=Math.max(100,Math.min(this.world().bounds.height,y-d.dy));d.moved=d.moved||Math.abs(d.x-nx)+Math.abs(d.y-ny)>4;d.x=nx;d.y=ny;}
 up(cancel=false){const d=this.drag;if(!d)return;this.drag=null;if(!cancel&&d.moved)this.bridge.moveProp(dropProp(d.prop,d.x,d.y,this.world(),this.motion.body.footHalfWidth,this.motion.body.height));else if(!cancel){this.preferred=d.prop.id;this.next=0;}this.terrain(true);this.changed();}
 snapshots(){return this.props.map(p=>{const a=this.placed(p);return{...a,held:this.drag?.prop.id===p.id};});}
 update(dt:number,enabled:boolean,occupied:boolean){
  this.terrain();const alive=new Set(this.props.map(p=>p.id));for(const[id,sprite]of this.sprites)if(!alive.has(id)){sprite.destroy();this.sprites.delete(id);if(this.preferred===id)this.preferred=null;}
  for(const p of this.props){let sprite=this.sprites.get(p.id);if(!sprite){sprite=new Sprite();sprite.anchor.set(.5,1);sprite.zIndex=6;this.app.stage.addChild(sprite);this.sprites.set(p.id,sprite);}const a=this.placed(p),frame=this.active?.id===p.id&&this.active.age<1?(p.kind==='seesaw'?1+(Math.floor(this.active.age*5)%2):1):0;sprite.texture=gridTexture(propGrid(p.kind,frame),`prop:${p.kind}:${frame}`);sprite.width=a.rect.width;sprite.height=a.rect.height;sprite.position.set(this.drag?.prop.id===p.id?this.drag.x:a.x,this.drag?.prop.id===p.id?this.drag.y:a.y);sprite.visible=!this.expanded()&&!this.state().paused;sprite.alpha=this.drag?.prop.id===p.id?.85:1;}
  const keep=this.hovered&&this.props.some(p=>p.id===this.hovered)&&(!this.close.hidden&&contains({x:this.close.offsetLeft-5,y:this.close.offsetTop-5,width:25,height:25},this.pointer.x,this.pointer.y));
  const hover=enabled&&!this.drag&&!this.expanded()?[...this.props].reverse().find(p=>contains(this.placed(p).rect,this.pointer.x,this.pointer.y))?.id??(keep?this.hovered:null):null;
  const was=this.close.hidden;this.hovered=hover;this.close.hidden=!hover;
  if(hover){const p=this.props.find(p=>p.id===hover)!,a=this.placed(p);this.close.style.left=`${a.rect.x+a.rect.width-10}px`;this.close.style.top=`${Math.max(4,a.rect.y-7)}px`;this.close.setAttribute('aria-label',`${PROPS.find(t=>t.kind===p.kind)!.name} entfernen`);this.close.dataset.prop=hover;}
  if(was!==this.close.hidden)this.changed();
  if(!enabled||occupied||this.drag||this.expanded()||this.state().focused||this.state().sleeping)return;
  this.next-=dt;if(this.active){this.active.age+=dt;if(this.active.age>2.2){this.active=null;this.next=16;}return;}
  if(this.next>0||!this.props.length||!this.state().settings.roam&&!this.preferred)return;
  const prop=this.props.find(p=>p.id===this.preferred)??this.props[this.cursor%this.props.length],a=this.placed(prop),targetId=prop.kind==='hoop'?a.surfaceId:'prop:'+prop.id;
  if(this.motion.insideHouse)this.motion.leaveHouse();
  if(!['idle','walk','land'].includes(this.motion.mode))return;
  if(this.motion.supportId!==targetId||Math.abs(this.motion.x-a.x)>10){this.motion.travelTo(targetId,a.x,80);return;}
  const base=this.world().surfaces.find(s=>s.id===a.surfaceId)??this.world().dock,end=a.x+(a.x<(base.x+base.right)/2?1:-1)*(prop.kind==='hoop'?75:110);
  if(this.motion.bounce(prop.kind==='trampoline'?125:prop.kind==='seesaw'?80:40,end,base.id)){
   this.active={id:prop.id,kind:prop.kind,age:0};this.preferred=null;this.cursor++;this.sounds.play('bonus');this.bridge.lifeEvent('parcours',prop.id);
  }
 }
}
