import { Application, Container, Graphics, Sprite } from 'pixi.js';
import { CatchGame, type TreatKind } from '../core/catch-game.ts';
import { JumpGame } from '../core/jump-game.ts';
import { levelInfo } from '../core/state.ts';
import type { DesktopBridge, GameKind, GameTicket, PetState, Pose, AvatarPresence, Rect } from '../shared/types.ts';
import { makeGlyph, makeShadow, PixelPet, type GlyphKind } from './sprite.ts';
import { SoundBank } from './sound.ts';
import { avatarIsAt } from '../core/avatar.ts';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as T;
const glyphs:Record<TreatKind,GlyphKind>={cookie:'cookie',gold:'cookie',pepper:'pepper',time:'time',heart:'heart',gem:'gem',magnet:'magnet',ice:'ice',bomb:'bomb'};
const names:Record<TreatKind,string>={cookie:'+1 Punkt',gold:'+3 Punkte',pepper:'Hatschi! Ein Leben',time:'+3 Sekunden',heart:'Ein Herz dazu',gem:'+5 Punkte',magnet:'Magnet für 7 Sekunden',ice:'Brrr! 3 Sekunden verloren',bomb:'Auweia! Leben und Punkte'};
export class Arcade {
  app!:Application;ready=false;mode:GameKind='catch';paused=false;visible=false;readonly catchGame=new CatchGame(640,400);readonly jumpGame=new JumpGame(640,400);
  private root=new Container();private background=new Graphics();private platforms=new Graphics();private player=new PixelPet(2.1);private shadow=makeShadow();private objects=new Map<string,Sprite>();private particles:{sprite:Sprite;life:number;vx:number}[]=[];
  private ticket:GameTicket|null=null;private finishing=false;private keys=new Set<string>();private pose:Pose='idle';private poseUntil=0;private bonusUntil=0;private sounds:SoundBank;
  constructor(private bridge:DesktopBridge,private state:()=>PetState,private notice:(text:string)=>void){this.sounds=new SoundBank(()=>state().settings,()=>state().paused);}
  private avatar:AvatarPresence={place:'desktop',phase:'desktop',token:''};private launching=false;private keepingRound=false;private launchId=0;private lastOrigin:Rect|undefined;
  get game(){return this.mode==='catch'?this.catchGame:this.jumpGame;}
  async init(){
    this.avatar=await this.bridge.getAvatar();this.player.visible=false;
    this.bridge.onAvatar(next=>{
      this.avatar=next;
      const parked=next.phase!=='mounted'||next.place!=='game';
      if(parked&&this.game.running&&this.ticket&&next.savedGameId===this.ticket.id){this.keepingRound=true;this.paused=true;this.showPause();}
      else if((next.phase==='returning'||next.phase==='desktop'||next.phase==='departing'&&next.place!=='game')&&!this.finishing&&(!this.keepingRound||next.phase==='desktop'&&next.savedGameId!==this.ticket?.id))this.cancel(false);
      this.player.visible=avatarIsAt(next,'game')&&this.game.running&&!this.finishing&&this.visible;if(this.ready)this.app.render();
    });
    this.app=new Application();await this.app.init({width:640,height:400,backgroundAlpha:0,antialias:false,resolution:devicePixelRatio||1,autoDensity:true,roundPixels:true,preference:'webgl'});
    this.root.sortableChildren=true;this.app.stage.addChild(this.root);this.root.addChild(this.background,this.platforms,this.shadow,this.player);this.player.zIndex=10;this.shadow.zIndex=2;
    $('game-stage').prepend(this.app.canvas);this.app.ticker.maxFPS=30;this.app.ticker.add(t=>this.tick(Math.min(.05,t.deltaMS/1000)));this.app.ticker.stop();this.ready=true;
    this.app.canvas.addEventListener('pointermove',e=>{const r=this.app.canvas.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width;if(this.mode==='catch')this.catchGame.moveTo(x);else this.jumpGame.aim(x);});
    $('game-start').addEventListener('click',()=>void this.start());$('game-pause').addEventListener('click',()=>this.togglePause());
    document.querySelectorAll<HTMLButtonElement>('[data-game]').forEach(b=>b.addEventListener('click',()=>this.select(b.dataset.game as GameKind)));
    document.addEventListener('keydown',e=>{if(!this.visible)return;if(['ArrowLeft','ArrowRight','a','d'].includes(e.key)){e.preventDefault();this.keys.add(e.key);}if(e.key.toLowerCase()==='p'){e.preventDefault();this.togglePause();}if(e.code==='Space'&&!this.game.running){e.preventDefault();void this.start();}});
    document.addEventListener('keyup',e=>this.keys.delete(e.key));window.addEventListener('blur',()=>{this.keys.clear();if(this.game.running&&!this.paused)this.togglePause();});this.select('catch');
  }
  setVisible(visible:boolean){this.visible=visible;if(visible){this.resize();this.app.ticker.start();if(this.keepingRound)this.showPause();}else{this.app.ticker.stop();this.keys.clear();if(this.game.running&&this.ticket){this.launchId++;this.launching=false;this.keepingRound=true;this.paused=true;this.bridge.unmountAvatar('game',this.lastOrigin,true);}else if(this.launching)this.cancel();this.player.visible=false;}}
  private showPause(){if(!this.ready)return;$('game-overlay').hidden=false;$('game-result-title').textContent='Krümel macht eine Desktop-Pause.';$('game-result-copy').textContent='Die Runde wartet auf euch. Hol ihn zum Weiterspielen zurück.';$('game-start').textContent='WEITERSPIELEN →';$<HTMLButtonElement>('game-start').disabled=false;$('game-pause').setAttribute('disabled','');}
  private cancel(returnPet=true){this.launchId++;this.launching=false;this.keepingRound=false;this.game.running=false;this.ticket=null;this.paused=false;this.player.visible=false;if(this.ready){$('game-overlay').hidden=false;$('game-pause').setAttribute('disabled','');$<HTMLButtonElement>('game-start').disabled=false;$('game-start').textContent='LOS GEHT’S →';}if(returnPet)this.bridge.unmountAvatar('game',this.lastOrigin);}
  resize(){if(!this.ready)return;const r=$('game-stage').getBoundingClientRect();this.app.renderer.resize(r.width,r.height);this.root.scale.set(r.width/640,r.height/400);}
  refreshRecord(){if(!this.ready)return;$('high-score').textContent=String(this.mode==='jump'?this.state().jumpHighScore:this.state().highScore);}
  private select(mode:GameKind){
    if(this.game.running||this.launching)this.cancel();this.mode=mode;this.paused=false;this.keys.clear();this.clearObjects();$('game-overlay').hidden=false;$('game-pause').setAttribute('disabled','');
    document.querySelectorAll<HTMLButtonElement>('[data-game]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.game===mode)));
    $('game-title').textContent=mode==='jump'?'Wolkenhüpfer.':'Keks-Fänger.';$('game-duration').textContent=mode==='jump'?'HOCH HINAUS IN 90 SEKUNDEN':'25 SEKUNDEN PLUS DEINE BONI';
    $('game-overline').textContent=mode==='jump'?'DER HIMMEL HAT NOCH PLATZ.':'ACHTUNG, ES REGNET ÜBERRASCHUNGEN.';
    $('game-result-title').textContent=mode==='jump'?'Ein Klecks will hoch hinaus.':'Fang dir einen Highscore.';
    $('game-result-copy').textContent=mode==='jump'?'Krümel springt von selbst. Steuere nach links und rechts, sammle Sterne und meide die Wolkengeister.':'Kekse und Kristalle bringen Punkte. Uhren geben Zeit, Herzen Leben. Schoten, Frost und Bomben lässt du vorbeiziehen.';
    $('game-rules').textContent=mode==='jump'?'Grün trägt dich, Gelb federt höher, Blau bewegt sich, Braun zerbricht. Sterne geben Punkte, Schirme schützen, Uhren schenken Zeit.':'Keks +1, Gold +3, Kristall +5. Uhr +3 Sekunden, Herz +1 Leben, Magnet zieht gute Beute an. Frost kostet Zeit; Schoten und Bomben kosten Leben.';
    $('game-start').textContent='LOS GEHT’S →';$('game-bonus').textContent='';this.refreshRecord();
  }
  private clearObjects(){for(const s of this.objects.values())s.destroy();this.objects.clear();for(const p of this.particles)p.sprite.destroy();this.particles=[];}
  private async start(){
    const resuming=this.keepingRound&&this.game.running&&!!this.ticket;
    if(this.game.running&&!resuming||this.finishing||this.launching)return;
    const id=++this.launchId;this.launching=true;$<HTMLButtonElement>('game-start').disabled=true;$('game-start').textContent='KRÜMEL SPRINGT HERÜBER …';
    try{
      const r=this.app.canvas.getBoundingClientRect(),rect=resuming&&this.lastOrigin?this.lastOrigin:{x:r.x,y:r.y,width:r.width,height:r.height};
      const ticket=await this.bridge.startGame(this.mode,rect,resuming?this.ticket!.id:undefined);
      if(id!==this.launchId||!this.visible){this.bridge.unmountAvatar('game',this.lastOrigin,resuming);return;}
      this.ticket=ticket;if(!resuming){this.game.start();this.clearObjects();}this.keepingRound=false;this.paused=false;
      $('game-overlay').hidden=true;$('game-pause').removeAttribute('disabled');$('game-pause').textContent='PAUSE';$('game-stage').focus();this.sounds.play('select');
    }catch(e){if(this.visible&&id===this.launchId){if(resuming)this.cancel(false);this.notice(e instanceof Error?e.message:'Die Runde konnte nicht starten.');}}
    finally{if(id===this.launchId)this.launching=false;$<HTMLButtonElement>('game-start').disabled=false;}
  }
  private togglePause(){if(!this.game.running)return;this.paused=!this.paused;$('game-pause').textContent=this.paused?'WEITER':'PAUSE';}
  private async finish(){if(!this.ticket||this.finishing)return;this.finishing=true;this.player.visible=false;const score=this.game.score;try{const result=await this.bridge.finishGame({id:this.ticket.id,score,origin:this.lastOrigin});$('game-overline').textContent=score>=result.highScore&&score>0?'EIN KLEINER REKORD. EIN GROSSER MOMENT.':'ZUSAMMEN IST ES EIN ABENTEUER.';$('game-result-title').textContent=`${score} Punkte!`;$('game-result-copy').textContent=`${result.xp?`+${result.xp} Erfahrung. `:''}${this.mode==='jump'?'Nächstes Mal noch ein Stückchen höher.':'Eine ziemlich gute gemeinsame Runde.'}`;}catch(e){$('game-result-title').textContent=`${score} Punkte`;$('game-result-copy').textContent=e instanceof Error?e.message:'Noch einmal versuchen?';}finally{this.bridge.unmountAvatar('game',this.lastOrigin);this.ticket=null;this.finishing=false;$('game-start').textContent='NOCH EINE RUNDE →';$('game-overlay').hidden=false;$('game-pause').setAttribute('disabled','');this.refreshRecord();}}
  private burst(x:number,y:number,bad=false){for(let i=0;i<5;i++){const sprite=makeGlyph(bad?'dust':'star');sprite.position.set(x,y);sprite.scale.set(1.5);sprite.zIndex=20;this.root.addChild(sprite);this.particles.push({sprite,life:.65,vx:(i-2)*40});}}
  private object(key:string,kind:GlyphKind,x:number,y:number,tint='#ffffff'){let sprite=this.objects.get(key);if(!sprite){sprite=makeGlyph(kind);sprite.zIndex=5;this.objects.set(key,sprite);this.root.addChild(sprite);}sprite.position.set(Math.round(x),Math.round(y));sprite.tint=tint;return sprite;}
  private tick(dt:number){
    const direction=(this.keys.has('ArrowRight')||this.keys.has('d')?1:0)-(this.keys.has('ArrowLeft')||this.keys.has('a')?1:0),now=performance.now();
    if(this.game.running&&!this.paused&&this.visible&&!this.state().paused&&avatarIsAt(this.avatar,'game')){
      if(this.mode==='catch'){
        if(direction)this.catchGame.moveTo(this.catchGame.playerX+direction*dt*(this.catchGame.frost?230:370));
        for(const event of this.catchGame.tick(dt)){if(event.kind==='end'){void this.finish();continue;}const bad=event.kind==='bad'||event.kind==='pepper';this.pose=bad?'sneeze':event.kind==='bonus'?'proud':'eat';this.poseUntil=now+600;this.burst(event.x!,event.y!,bad);this.sounds.play(bad?'hurt':event.kind==='bonus'?'bonus':'eat');if(event.item){$('game-bonus').textContent=names[event.item];this.bonusUntil=now+1600;}}
      }else for(const event of this.jumpGame.tick(dt,direction)){if(event.kind==='end'){void this.finish();continue;}if(event.kind==='loot'){this.burst(event.x!,event.y!-this.jumpGame.cameraY);this.sounds.play('bonus');$('game-bonus').textContent=event.item==='shield'?'Sternenschirm bereit':event.item==='time'?'+5 Sekunden':'+3 Sternpunkte';this.bonusUntil=now+1600;}else if(event.kind==='hurt'){this.sounds.play('hurt');this.pose='annoyed';this.poseUntil=now+500;}else this.sounds.play('jump');}
    }
    this.background.clear().rect(0,0,640,400).fill(this.mode==='jump'?'#e9efdf':'#f3eddb');
    this.platforms.clear();const alive=new Set<string>();
    const state=this.state();this.player.configure(this.mode==='jump'?1.7:2.5,{palette:state.settings.palette,hat:state.settings.hat,stage:levelInfo(state.xp).stage,outfit:state.settings.outfit});
    if(this.mode==='catch'){
      const game=this.catchGame;this.platforms.rect(0,385,640,4).fill('#91a47f').rect(0,389,640,11).fill('#c6d2b4');this.player.position.set(game.playerX,385);this.player.animate(now<this.poseUntil?this.pose:direction?'walk':'idle',this.paused?0:dt,direction<0?-1:1,'front',0,0,now<this.poseUntil&&this.pose==='eat'?Math.min(7,Math.floor((600-this.poseUntil+now)/80)):undefined);this.shadow.visible=true;this.shadow.position.set(game.playerX,385);this.shadow.scale.set(2.5,1);
      for(const object of game.objects){const key=`c:${object.id}`;alive.add(key);this.object(key,glyphs[object.kind],object.x,object.y,object.kind==='gold'?'#f4d366':'#ffffff');}
      if(game.magnet)this.platforms.circle(game.playerX,340,50+Math.sin(now/150)*3).stroke({color:'#bda0b3',width:2,alpha:.4});
    }else{
      const game=this.jumpGame;this.shadow.visible=false;
      for(let i=0;i<6;i++){const y=((i*90-game.cameraY*.15)%460+460)%460-30,x=(i*131)%590;this.background.rect(x,y,40,8).fill({color:'#ffffff',alpha:.65}).rect(x+8,y-5,24,5).fill({color:'#ffffff',alpha:.65});}
      for(const platform of game.platforms){if(platform.broken)continue;const y=platform.y-game.cameraY,color=platform.kind==='spring'?'#d6b567':platform.kind==='moving'?'#84adb5':platform.kind==='break'?'#b49178':'#8ca87e';this.platforms.rect(platform.x,y,platform.width,5).fill(color).rect(platform.x+3,y+5,platform.width-6,3).fill('#c5d3af');if(platform.kind==='spring')this.platforms.rect(platform.x+30,y-5,18,5).stroke({color:'#9b8051',width:2});}
      for(const item of game.loot){const key=`l:${item.id}`;alive.add(key);this.object(key,item.kind==='time'?'time':item.kind==='shield'?'magnet':'star',item.x,item.y-game.cameraY);}
      for(const item of game.hazards){const key=`h:${item.id}`;alive.add(key);const s=this.object(key,'bomb',item.x,item.y-game.cameraY,'#9c83a4');s.rotation=Math.sin(now/300)*.12;}
      this.player.position.set(game.playerX,game.playerY-game.cameraY);this.player.animate(now<this.poseUntil?this.pose:game.vy<0?'jump':'fall',this.paused?0:dt,game.vx<0?-1:1);this.player.alpha=game.invincible>0&&Math.floor(now/100)%2?.4:1;
      if(game.shield)this.platforms.circle(game.playerX,game.playerY-game.cameraY-30,31).stroke({color:'#8bbbc5',width:2,alpha:.8});
    }
    if(this.mode==='catch')this.player.alpha=1;
    this.player.visible=avatarIsAt(this.avatar,'game')&&this.game.running&&this.visible&&!this.finishing&&!state.paused;
    const rect=this.app.canvas.getBoundingClientRect(),footY=this.mode==='jump'?this.jumpGame.playerY-this.jumpGame.cameraY:385;
    if(rect.width&&rect.height)this.lastOrigin={x:Math.max(0,Math.min(innerWidth-42,rect.x+this.game.playerX/640*rect.width-20)),y:Math.max(0,Math.min(innerHeight-64,rect.y+footY/400*rect.height-50)),width:40,height:62};
    this.shadow.visible=this.shadow.visible&&this.player.visible;
    this.app.canvas.dataset.avatar=String(this.player.visible);
    for(const[key,sprite]of this.objects)if(!alive.has(key)){sprite.destroy();this.objects.delete(key);}
    for(let i=this.particles.length-1;i>=0;i--){const p=this.particles[i];if(!this.paused){p.life-=dt;p.sprite.x+=p.vx*dt;p.sprite.y-=35*dt;}p.sprite.alpha=Math.min(1,p.life*2);if(p.life<=0){p.sprite.destroy();this.particles.splice(i,1);}}
    $('game-score').textContent=String(this.game.score).padStart(2,'0');$('game-time').textContent=String(Math.ceil(this.game.remaining)).padStart(2,'0');$('game-lives').textContent='♥ '.repeat(Math.max(0,this.game.lives))+'♡ '.repeat(Math.max(0,(this.mode==='jump'?2:3)-this.game.lives));
    if(now>this.bonusUntil)$('game-bonus').textContent='';
    this.app.canvas.dataset.remaining=String(this.game.remaining);this.app.canvas.dataset.game=this.mode;this.app.canvas.dataset.running=String(this.game.running);this.app.canvas.dataset.score=String(this.game.score);this.app.canvas.dataset.x=String(this.game.playerX);this.app.canvas.dataset.y=String(this.mode==='jump'?this.jumpGame.playerY:385);
    if(this.mode==='jump'){this.app.canvas.dataset.cameraY=String(this.jumpGame.cameraY);this.app.canvas.dataset.vy=String(this.jumpGame.vy);this.app.canvas.dataset.platforms=JSON.stringify(this.jumpGame.platforms.map(p=>({x:p.x,y:p.y-this.jumpGame.cameraY,width:p.width,kind:p.kind,broken:p.broken})));}
    else this.app.canvas.dataset.objects=JSON.stringify(this.catchGame.objects.map(o=>({x:o.x,y:o.y,kind:o.kind})));
  }
}
