export interface JumpPlatform { id: number; x: number; y: number; width: number; kind: 'normal' | 'moving' | 'break' | 'spring'; originX: number; broken: boolean }
export interface JumpLoot { id: number; x: number; y: number; kind: 'star' | 'shield' | 'time'; taken: boolean }
export interface JumpHazard { id: number; x: number; y: number; originX: number }
export interface JumpEvent { kind: 'jump' | 'spring' | 'loot' | 'hurt' | 'end'; x?: number; y?: number; item?: JumpLoot['kind'] }
export class JumpGame {
  width: number; height: number; playerX: number; playerY: number; vx=0; vy=0; cameraY=0; maxHeight=0; score=0; remaining=90; lives=2; shield=0; invincible=0; running=false;
  platforms: JumpPlatform[]=[]; loot: JumpLoot[]=[]; hazards: JumpHazard[]=[]; private id=0; private age=0; private bonus=0; private bonusTime=0; private targetX:number|null=null; private startY:number; private random:()=>number;
  constructor(width=640,height=370,random=Math.random){this.width=width;this.height=height;this.playerX=width/2;this.playerY=height-35;this.startY=this.playerY;this.random=random;}
  start(){this.playerX=this.width/2;this.playerY=this.height-35;this.startY=this.playerY;this.vx=0;this.vy=-445;this.cameraY=this.maxHeight=this.score=this.age=this.bonus=this.bonusTime=this.shield=this.invincible=0;this.remaining=90;this.lives=2;this.running=true;this.id=0;this.targetX=null;this.loot=[];this.hazards=[];this.platforms=[{id:++this.id,x:this.width/2-50,y:this.height-30,width:100,kind:'normal',originX:this.width/2-50,broken:false}];this.generate();}
  aim(x:number){this.targetX=Math.max(15,Math.min(this.width-15,x));}
  private generate(){
    let highest=this.platforms.reduce((a,b)=>a.y<b.y?a:b);
    while(highest.y>this.cameraY-240){
      const gap=52+this.random()*23;
      const x=Math.max(15,Math.min(this.width-90,highest.x+(this.random()-.5)*this.width*.38));
      const r=this.random(),kind:JumpPlatform['kind']=r<.12?'moving':r<.22?'break':r<.29?'spring':'normal';
      const next={id:++this.id,x,y:highest.y-gap,width:78,kind,originX:x,broken:false};this.platforms.push(next);highest=next;
      if(this.random()<.27)this.loot.push({id:++this.id,x:x+39,y:next.y-28,kind:this.random()<.2?'shield':this.random()<.17?'time':'star',taken:false});
      if(-next.y>230&&this.random()<.12)this.hazards.push({id:++this.id,x:(x+this.width*.45)%this.width,y:next.y-45,originX:(x+this.width*.45)%this.width});
    }
  }
  tick(delta:number,direction=0):JumpEvent[]{
    if(!this.running)return[];const dt=Math.min(.05,Math.max(0,delta)),events:JumpEvent[]=[];this.age+=dt;this.remaining=Math.max(0,this.remaining-dt);this.invincible=Math.max(0,this.invincible-dt);
    if(direction){this.vx=direction*330;this.targetX=null;}else if(this.targetX!==null)this.vx=Math.max(-330,Math.min(330,(this.targetX-this.playerX)*7));else this.vx*=Math.max(0,1-dt*10);
    const oldY=this.playerY;this.playerX+=this.vx*dt;if(this.playerX<0)this.playerX+=this.width;if(this.playerX>this.width)this.playerX-=this.width;
    this.playerY+=this.vy*dt+490*dt*dt;this.vy+=980*dt;
    for(const p of this.platforms)if(p.kind==='moving')p.x=Math.max(4,Math.min(this.width-p.width-4,p.originX+Math.sin(this.age*1.2+p.id)*28));
    if(this.vy>=0){
      const platform=this.platforms.filter(p=>!p.broken&&oldY<=p.y&&this.playerY>=p.y&&this.playerX>=p.x-10&&this.playerX<=p.x+p.width+10).sort((a,b)=>a.y-b.y)[0];
      if(platform){this.playerY=platform.y;this.vy=platform.kind==='spring'?-610:-445;platform.broken=platform.kind==='break';events.push({kind:platform.kind==='spring'?'spring':'jump',x:this.playerX,y:this.playerY});}
    }
    this.maxHeight=Math.max(this.maxHeight,this.startY-this.playerY);this.score=Math.floor(this.maxHeight/12)+this.bonus;this.cameraY=Math.min(this.cameraY,this.playerY-this.height*.43);
    for(const item of this.loot)if(!item.taken&&Math.abs(this.playerX-item.x)<24&&Math.abs(this.playerY-24-item.y)<32){item.taken=true;if(item.kind==='shield')this.shield=1;else if(item.kind==='time'){const added=Math.min(5,15-this.bonusTime);this.remaining+=added;this.bonusTime+=added;}else this.bonus+=3;events.push({kind:'loot',x:item.x,y:item.y,item:item.kind});}
    for(const h of this.hazards){h.x=h.originX+Math.sin(this.age*1.5+h.id)*35;if(this.invincible<=0&&Math.abs(this.playerX-h.x)<24&&Math.abs(this.playerY-25-h.y)<25){if(this.shield)this.shield=0;else this.lives--;this.invincible=1.7;this.vy=-370;events.push({kind:'hurt',x:this.playerX,y:this.playerY});}}
    this.platforms=this.platforms.filter(p=>p.y<this.cameraY+this.height+80);this.loot=this.loot.filter(p=>!p.taken&&p.y<this.cameraY+this.height+80);this.hazards=this.hazards.filter(p=>p.y<this.cameraY+this.height+80);
    if(this.platforms.length)this.generate();
    if(this.playerY-this.cameraY>this.height+50||this.remaining<=0||this.lives<=0){this.running=false;events.push({kind:'end'});}return events;
  }
}
