import test from 'node:test';
import assert from 'node:assert/strict';
import { Motion } from '../src/core/motion.ts';
import { createWorld, DockAnchor } from '../src/core/platforms.ts';
import { applyCommand, createState, levelInfo, petScale, say, STAGES, sanitizeSettings } from '../src/core/state.ts';
import { SpeechRouter, cleanSpeech, cleanModelSpeech, modelReplyText, speechFacts } from '../src/core/speech.ts';
import { characterGrid, OUTFITS } from '../src/shared/art.ts';
import { lookingGrid } from '../src/shared/looking.ts';
import { FallingCookie } from '../src/core/cookie.ts';
import { MEAL_SECONDS } from '../src/shared/animation.ts';
import { TOYS } from '../src/core/toys.ts';
import { avatarDestination, avatarIsAt, transferPoint } from '../src/core/avatar.ts';
import type { AvatarPresence, NativeFrame, World, PetCommand } from '../src/shared/types.ts';
const flags={sleeping:false,focused:false,paused:false,roam:false,busy:false};
function world():World{
 const dock={id:'dock',kind:'dock' as const,x:0,right:1000,y:980};
 return{bounds:{x:0,y:0,width:1000,height:1000},workArea:{x:0,y:0,width:1000,height:980},dock,surfaces:[dock,{id:'window:1:0',kind:'window',x:180,right:780,y:160,windowId:1,frame:{x:180,y:160,width:600,height:230}},{id:'window:2:0',kind:'window',x:100,right:900,y:700,windowId:2,frame:{x:100,y:700,width:800,height:150}}],windows:[{id:1,pid:1,app:'Editor',bundle:'test.editor',frame:{x:180,y:160,width:600,height:230}}],house:{x:800,y:980,surfaceId:'dock'},scaleFactor:2,dockSource:'window',nativeAvailable:true,permissions:{capture:false,accessibility:false},timestamp:0};
}
function until(m:Motion,pred:()=>boolean){for(let i=0;i<4000;i++){m.tick(1/120,flags);if(pred())return;}assert.fail(`No arrival: ${m.mode}/${m.flight} at ${m.x},${m.y}`);}
test('Large climbs use powered jetpack flight and land on the actual requested window',()=>{
 const m=new Motion(world(),{height:90,footHalfWidth:22});assert.ok(m.jumpTo('window:1:0',400));assert.equal(m.flight,'jetpack');until(m,()=>m.supportId==='window:1:0');assert.equal(m.y,160);assert.equal(m.flight,'none');assert.ok(Math.abs(m.x-400)<2);
});
test('A large descent deploys a parachute, caps fall speed, and still lands on a real ledge',()=>{
 const m=new Motion(world(),{height:90,footHalfWidth:22});m.hold();m.dragTo(500,250);m.release();let deployed=false,elapsed=0;
 for(let i=0;i<4000&&!m.supportId;i++){m.tick(1/120,flags);elapsed+=1/120;if(m.flight==='parachute'){deployed=true;assert.ok(m.vy<=135.001);}}
 assert.ok(deployed);assert.ok(elapsed>2);assert.equal(m.supportId,'window:2:0');assert.equal(m.y,700);assert.equal(m.flight,'none');
});
test('Small hops keep their ordinary animation and a closing jetpack destination releases safely',()=>{
 const m=new Motion(world(),{height:90,footHalfWidth:22});m.hop();for(let i=0;i<100;i++){m.tick(1/120,flags);assert.equal(m.flight,'none');}
 m.jumpTo('window:1:0',400);m.tick(.1,flags);const closed=world();closed.surfaces=[closed.dock];m.setWorld(closed);until(m,()=>!!m.supportId);assert.equal(m.supportId,'dock');assert.equal(m.flight,'none');
});
test('Releasing a hanging pet swings first and targets the nearest lower window instead of missing the Dock',()=>{
 const m=new Motion(world(),{height:90,footHalfWidth:22});assert.ok(m.hangFrom(1));until(m,()=>m.mode==='hang');m.release();assert.equal(m.mode,'swing');m.tick(.1,flags);assert.notEqual(m.swingAngle,0);until(m,()=>!!m.supportId);assert.equal(m.supportId,'window:2:0');assert.equal(m.rescued,false);
 const only=world();only.surfaces=[only.dock,...only.surfaces.filter(s=>s.windowId===1)];const n=new Motion(only,{height:90,footHalfWidth:22});assert.ok(n.hangFrom(1));until(n,()=>n.mode==='hang');n.release();until(n,()=>!!n.supportId);assert.equal(n.supportId,'dock');assert.equal(n.rescued,false);
});
test('A primary screen without the live Dock uses its bottom edge even if macOS reserves space there',()=>{
 const viewport={x:1800,y:0,width:1600,height:1000},area={x:1800,y:30,width:1600,height:900};
 const native:NativeFrame={screens:[],windows:[],dock:{frame:{x:300,y:950,width:1000,height:50},source:'accessibility',orientation:'bottom'},activeApp:{name:'',bundle:''},permissions:{capture:false,accessibility:true},timestamp:0};
 const anchor=new DockAnchor();assert.equal(anchor.frame(native,viewport,area),null);const w=createWorld(viewport,area,2,native,{bodyHeight:90,footHalfWidth:22,windows:true,housePosition:.8});assert.equal(w.dock.y,1000);assert.equal(w.house.y,1000);assert.equal(w.dockSource,'screen');assert.equal(w.dock.x,0);assert.equal(w.dock.right,1600);
});
test('Legacy observation choices migrate to desktop plus individual exceptions',()=>{
 const settings=sanitizeSettings({aiEnabled:true,screenEnabled:true,screenMode:'selected',allowedApps:['only.editor'],excludedApps:['private.app']});assert.equal(settings.screenMode,'desktop');assert.deepEqual(settings.allowedApps,[]);assert.deepEqual(settings.excludedApps,['private.app']);
});
test('Every new evolution has distinct artwork and an attainable persistent XP threshold',()=>{
 assert.equal(STAGES.length,6);const pictures=new Set<string>();let lastSize=0;
 for(let stage=0;stage<STAGES.length;stage++){let xp=0;while(levelInfo(xp).level<STAGES[stage].at)xp=levelInfo(xp).next;assert.equal(levelInfo(xp).stage,stage);const state={...createState(),xp};assert.ok(petScale(state)>=lastSize);lastSize=petScale(state);pictures.add(JSON.stringify(characterGrid('idle',0,{palette:'biscuit',hat:'none',stage})));}
 assert.equal(pictures.size,6);
});
test('Clothes preserve the body silhouette and feet through all six stages and movement poses',()=>{
 for(let stage=0;stage<6;stage++)for(const pose of ['idle','walk','land','hang','roll','read'] as const){const plain=characterGrid(pose,1,{palette:'biscuit',hat:'none',stage});for(const outfit of OUTFITS){const dressed=characterGrid(pose,1,{palette:'biscuit',hat:'none',stage,outfit:outfit.id});assert.deepEqual(dressed.map(row=>row.map(Boolean)),plain.map(row=>row.map(Boolean)),`${stage}/${pose}/${outfit.id}`);}}
 const back=lookingGrid('idle',0,{palette:'biscuit',hat:'none',stage:4,outfit:'cape'},'back');assert.ok(back.flat().includes('#9385ad'));
});
test('Five reusable toys have distinct handling; the plane glides and the ball bounces',()=>{
 assert.equal(new Set(TOYS.map(t=>t.kind)).size,5);const plane=new FallingCookie({id:'p',kind:'plane',x:500,y:100,at:0}),ball=new FallingCookie({id:'b',kind:'ball',x:500,y:100,at:0}),dock=world().dock;
 for(let i=0;i<30;i++){plane.tick(.01,dock,false);ball.tick(.01,dock,false);}assert.ok(plane.y<ball.y);assert.ok(plane.x>ball.x);assert.equal(plane.interactionDuration,3.5);assert.equal(new FallingCookie({id:'c',x:0,y:0,at:0}).interactionDuration,MEAL_SECONDS);
 ball.grab();ball.dragTo(250,300);ball.release(200,-100);assert.ok(ball.vx>0);assert.ok(ball.vy<0);assert.equal(ball.held,false);
});
test('Exactly one surface owns the avatar throughout games, wardrobe visits and their transfers',()=>{
 const states:AvatarPresence[]=[{place:'desktop',phase:'desktop',token:'0'},{place:'game',phase:'departing',token:'1'},{place:'game',phase:'mounted',token:'1'},{place:'desktop',phase:'returning',token:'2'},{place:'wardrobe',phase:'departing',token:'3'},{place:'wardrobe',phase:'mounted',token:'3'}];
 for(const state of states)assert.equal(['desktop','game','wardrobe'].filter(p=>avatarIsAt(state,p as 'desktop'|'game'|'wardrobe')).length,1);
 const window={x:150,y:100,width:1040,height:820};assert.deepEqual(avatarDestination({x:40,y:250,width:640,height:400},window,'game'),{x:510,y:738});assert.equal(avatarDestination({x:-10,y:0,width:100,height:100},window,'game'),null);assert.equal(avatarDestination({x:0,y:0,width:Infinity,height:100},window,'game'),null);
 const from={x:100,y:700},to={x:500,y:300};assert.deepEqual(transferPoint(from,to,0),from);assert.deepEqual(transferPoint(from,to,1),to);
});
test('Every newly emitted interaction is routed to AI while existing history and gameplay remain intact',()=>{
 let state=createState(100000),now=120000;state=say(state,'hello','Eine frühere Erinnerung.',now);state.settings.aiEnabled=true;const router=new SpeechRouter();router.seed(state);let requests=0;
 for(const command of ['pet','feed','play','sleep','wake','home','explore','trick','wish','tickle','tease','comfort','apologize','hang','rabbit-feed','rabbit-play'] as PetCommand[]){now+=12000;const next=applyCommand(state,command,now),r=router.route(next);if(next.reaction?.id!==state.reaction?.id){assert.ok(r.request,command);assert.equal(r.state.reaction,null);requests++;}assert.ok(r.state.history.every(m=>m.source==='model'||m.text==='Eine frühere Erinnerung.'));state=r.state;}
 assert.ok(requests>=14);assert.ok(state.meals>0);assert.ok(state.rabbit.fed>0);
 const model=router.route(say(state,'comfort','Mein eigener neuer Gedanke.',now+1000,{source:'model'}));assert.equal(model.request,null);assert.equal(model.state.reaction?.source,'model');
 state.settings.aiEnabled=false;const local=router.route(applyCommand(state,'trick',now+20000));assert.equal(local.request,null);assert.equal(local.state.reaction?.source,'local');
});
test('Dialogue removes reasoning and programming markup while keeping ordinary German speech',()=>{
 const clean=cleanSpeech('<think>private reasoning</think> **Hallo** {du}! _Ich_ bin — wirklich — hier.^');assert.ok(clean.startsWith('Hallo du!'));assert.ok(clean.includes('wirklich'));assert.ok(!/[{}\[\]*_`#^<>—]/.test(clean));assert.ok(!clean.includes('reasoning'));assert.equal(cleanSpeech('Ein normaler Satz. Wie geht es dir?'),'Ein normaler Satz. Wie geht es dir?');
});

test('Model speech keeps two short sentences and strips stage directions, emoji, arrows and timestamps',()=>{
 const text=cleanModelSpeech('Hallo! Ich flitze los. (wedelt mit den Händen) 😊 → 2016-17-08T13:45:00Z');assert.equal(text,'Hallo! Ich flitze los.');
 const many=cleanModelSpeech(Array(50).fill('Pixel').join(' '));assert.ok(many.split(/\s+/).length<=22);
});

test('Model replies never expose a truncated JSON wrapper or reasoning as pet dialogue',()=>{
 assert.equal(modelReplyText('{"reply":"Hallo. Ich flitze los! 😊 }“}”“'), 'Hallo. Ich flitze los!');
 assert.equal(modelReplyText('```json\n{"reply":"**Hallo** {du}! (nickt)"}\n```'),'Hallo du!');
 assert.equal(modelReplyText('{"intent":"approach"'),'');assert.equal(modelReplyText('Krümel: Ein winziger Held meldet sich.'),'Ein winziger Held meldet sich.');
});

test('AI care facts describe the actual interaction instead of echoing scripted dialogue',()=>{
 const s=createState(),p=applyCommand(s,'tickle');assert.equal(p.reaction?.event,'tickle');const r={...p.reaction!,text:'This unrelated template must not become context'};const facts=speechFacts(r,p);assert.match(facts,/kitzle/);assert.ok(!facts.includes('template'));
 const rabbit=applyCommand(s,'rabbit-feed');assert.match(speechFacts(rabbit.reaction!,rabbit),/Karotte/);
});
