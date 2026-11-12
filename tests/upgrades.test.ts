import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, restoreState, applyCommand, advanceState, finishGame } from '../src/core/state.ts';
import { moodOf, canMakeMischief } from '../src/core/emotions.ts';
import { careForRabbit, createRabbit, RabbitLife } from '../src/core/rabbit.ts';
import { FallingCookie } from '../src/core/cookie.ts';
import { Motion } from '../src/core/motion.ts';
import { createWorld, DockAnchor } from '../src/core/platforms.ts';
import { clockStatus } from '../src/core/clock.ts';
import { defaultHouse, sanitizeHouse, ROOM_WIDTH, ROOM_HEIGHT, ROOM_LAYOUT_VERSION, roomPoint, RoomLife, FURNITURE } from '../src/core/house.ts';
import { characterGrid } from '../src/shared/art.ts';
import { furnitureGrid, rabbitGrid, roomGrid } from '../src/shared/interior-art.ts';
import { isAllowedApp } from '../src/core/privacy.ts';
import { CatchGame } from '../src/core/catch-game.ts';
import { JumpGame } from '../src/core/jump-game.ts';
import { Awareness, type AwarenessHost, type Target } from '../src/services/awareness.ts';
import type { OllamaClient } from '../src/services/ollama.ts';
import type { Attention, NativeFrame, ScreenScene } from '../src/shared/types.ts';

const viewport={x:0,y:0,width:1000,height:800},workArea={x:0,y:0,width:1000,height:750};
function frame():NativeFrame{return{screens:[{id:1,frame:viewport,visible:workArea,scaleFactor:2}],windows:[{id:7,pid:70,bundle:'test.editor',app:'Editor',frame:{x:200,y:160,width:600,height:350}}],dock:{frame:{x:100,y:750,width:800,height:50},source:'accessibility',orientation:'bottom'},activeApp:{name:'Editor',bundle:'test.editor'},permissions:{accessibility:true,capture:true},timestamp:0};}
const options={bodyHeight:90,footHalfWidth:22.5,windows:true,housePosition:.78,houseSize:1};
const flags={sleeping:false,focused:false,paused:false,roam:false,busy:true};

test('Desktop perception includes ordinary apps by default and individual exclusions win in both modes',()=>{
 const s=createState().settings;assert.equal(s.screenMode,'desktop');assert.equal(s.screenEnabled,false);assert.equal(isAllowedApp(s,'test.editor'),true);
 s.excludedApps=['test.editor'];assert.equal(isAllowedApp(s,'test.editor'),false);s.screenMode='selected';s.allowedApps=['test.editor'];assert.equal(isAllowedApp(s,'test.editor'),false);
 s.excludedApps=[];assert.equal(isAllowedApp(s,'test.editor'),true);assert.equal(isAllowedApp(s,'another.app'),true);assert.equal(isAllowedApp({...s,screenMode:'desktop'},'com.1password.app'),false);
});

test('The house and supporting rail remain fixed while Dock magnification changes the AX rectangle',()=>{
 const native=frame(),anchor=new DockAnchor(),base=anchor.frame(native,viewport,workArea),a=createWorld(viewport,workArea,2,native,{...options,dockAnchor:base});
 native.dock!.frame={x:20,y:650,width:960,height:150};const b=createWorld(viewport,workArea,2,native,{...options,dockAnchor:anchor.frame(native,viewport,workArea)});
 assert.deepEqual(a.house,b.house);assert.deepEqual(a.dock,b.dock);
 const resized={...workArea,height:730};assert.equal(anchor.frame(native,viewport,resized)?.y,730);
});

test('A thrown cookie lands on the first window ledge, follows its movement and falls when it closes',()=>{
 const native=frame(),world=createWorld(viewport,workArea,2,native,options),cookie=new FallingCookie({id:'c',x:400,y:90,at:0});cookie.grab();cookie.dragTo(400,90);cookie.release(50,-80);
 for(let i=0;i<600&&!cookie.settled;i++)cookie.tick(1/120,world.dock,false,false,world.surfaces,1000);
 assert.equal(cookie.surfaceId,'window:7:0');assert.equal(cookie.y,149);assert.equal(cookie.done,false);
 native.windows[0].frame.x+=35;native.windows[0].frame.y+=20;const moved=createWorld(viewport,workArea,2,native,options),x=cookie.x;cookie.tick(.02,moved.dock,false,false,moved.surfaces,1000);assert.equal(cookie.x,x+35);assert.equal(cookie.y,169);
 native.windows=[];const closed=createWorld(viewport,workArea,2,native,options);for(let i=0;i<600;i++)cookie.tick(1/120,closed.dock,false,false,closed.surfaces,1000);assert.equal(cookie.surfaceId,'dock');
 for(let i=0;i<100;i++)assert.equal(cookie.tick(1/120,closed.dock,true,false,closed.surfaces),false);assert.equal(cookie.done,false);
});

test('Hanging fixes both hands to the underside, follows a moved window and releases if it disappears',()=>{
 const native=frame(),world=createWorld(viewport,workArea,2,native,options),motion=new Motion(world,{height:90,footHalfWidth:22.5},()=>.5);assert.equal(motion.hangFrom(7),true);
 for(let i=0;i<500&&motion.mode!=='hang';i++)motion.tick(1/120,flags);assert.equal(motion.mode,'hang');assert.equal(motion.y-90*33/36,510);
 const oldX=motion.x;native.windows[0].frame.x+=25;native.windows[0].frame.y+=20;motion.setWorld(createWorld(viewport,workArea,2,native,options));motion.tick(.01,flags);assert.equal(motion.x,oldX+25);assert.equal(motion.y-82.5,530);
 native.windows=[];motion.setWorld(createWorld(viewport,workArea,2,native,options));motion.tick(.01,flags);assert.equal(motion.mode,'fall');for(let i=0;i<500;i++)motion.tick(1/120,flags);assert.equal(motion.supportId,'dock');
 const grid=characterGrid('hang',1);assert.ok(grid[3][10]);assert.ok(grid[3][36]);
});

test('Loneliness counts active awake time, survives reopening without offline debt, and affection repairs sadness',()=>{
 let s=createState(0);for(let i=1;i<=60;i++)s=advanceState(s,i*60000);assert.equal(moodOf(s),'sad');
 const reopened=restoreState(s,12*3600000);assert.equal(reopened.social.unpettedMs,s.social.unpettedMs);
 const paused=advanceState({...s,paused:true},s.updatedAt+60000);assert.equal(paused.social.unpettedMs,s.social.unpettedMs);
 s=applyCommand(s,'pet',s.updatedAt+1);assert.equal(s.social.unpettedMs,0);assert.notEqual(moodOf(s),'sad');
 for(let i=0;i<5;i++)s=applyCommand(s,'pet',s.updatedAt+2000);assert.equal(moodOf(s),'loving');
 const lonely={...s,social:{...s.social,unpettedMs:3600000}};assert.notEqual(moodOf(finishGame(lonely,10,lonely.updatedAt+1000)),'sad');
});

test('Mischief requires recent repeated teasing, a rare roll and a long cooldown; neglect alone never triggers it',()=>{
 let s=createState(0);s.social.unpettedMs=7200000;assert.equal(canMakeMischief(s,10000,()=>0),false);
 for(let i=1;i<=3;i++)s=applyCommand(s,'tease',i*1000);assert.ok(s.social.annoyance>=70);assert.equal(canMakeMischief(s,3500,()=>.1),true);assert.equal(canMakeMischief(s,3500,()=>.8),false);
 const cooled={...s,social:{...s.social,lastMischiefAt:3500}};assert.equal(canMakeMischief(cooled,4000,()=>0),false);
 assert.equal(canMakeMischief({...s,messes:[{id:'m',x:1,y:1,surfaceId:'dock',at:0}]},3500,()=>0),false);
 const better=applyCommand(s,'apologize',4000);assert.ok(better.social.annoyance<s.social.annoyance);assert.ok(better.affection>s.affection);
});

test('The resident bunny has genuine bounded care and play, cooldowns and a small independent hopping life',()=>{
 const r=createRabbit(),fed=careForRabbit({...r,hunger:30},'feed',10000);assert.equal(fed.hunger,53);assert.equal(fed.fed,1);assert.equal(careForRabbit(fed,'feed',10001),fed);
 const played=careForRabbit(fed,'play',16000);assert.ok(played.joy>fed.joy);assert.equal(played.played,1);
 const life=new RabbitLife();life.play();let moved=false;for(let i=0;i<400;i++){life.tick(.05,192,false,false,()=>.2);moved ||= life.hopping;assert.ok(life.x>=10&&life.x<=182);}assert.ok(moved);const x=life.x;life.tick(.1,192,true);assert.equal(life.x,x);
});

test('Room migration expands old layouts once, supports smaller furniture and preserves every decor style',()=>{
 const old={wallpaper:'sage',floor:'walnut',furniture:[{id:'bed',kind:'bed',x:36,y:88,variant:0}]};const next=sanitizeHouse(old);assert.equal(next.layoutVersion,ROOM_LAYOUT_VERSION);assert.ok(Math.abs(next.furniture[0].x-roomPoint(36,88,1).x)<=1);assert.deepEqual(sanitizeHouse(next),next);
 const full=sanitizeHouse({...defaultHouse(),furnitureScale:.6,furnitureStyle:'arcade',furniture:Array.from({length:70},(_,i)=>({id:`f${i}`,kind:i===0?'bed':'chair',x:500,y:500,variant:0}))});assert.equal(full.furniture.length,40);assert.equal(full.furnitureStyle,'arcade');assert.ok(full.furniture.every(f=>f.x<ROOM_WIDTH&&f.y<ROOM_HEIGHT));
 const room=new RoomLife(()=>.5),house=defaultHouse();room.enter(100);const chair={id:'chair',kind:'chair' as const,x:130,y:98,variant:0};house.furniture.push(chair);room.interact(chair);for(let i=0;i<40;i++)room.tick(.05,house,false,false);assert.equal(room.action,'sit');assert.ok(Math.abs(room.x-130)<1);
});

test('The book stays below the face, every furniture type has original visible art, and Dark Mode lights the room without forcing sleep',()=>{
 const idle=characterGrid('idle',0),reading=characterGrid('read',0);assert.deepEqual(reading.slice(0,30),idle.slice(0,30));assert.notDeepEqual(reading.slice(30),idle.slice(30));
 for(const f of FURNITURE)assert.ok(furnitureGrid(f.kind).flat().filter(Boolean).length>20,`${f.kind} must be drawn`);
 for(const action of ['idle','hop','eat','sleep','play'] as const)assert.ok(rabbitGrid(0,action).flat().some(Boolean));
 const s=createState(),day=new Date(2026,10,12,12,0).getTime(),clock=clockStatus(s.settings,0,day,true);assert.equal(clock.night,false);assert.equal(clock.dark,true);assert.equal(clock.sleeping,false);
 assert.notDeepEqual(roomGrid(s.house,false),roomGrid(s.house,true));assert.notDeepEqual(furnitureGrid('bed',0,0,false,12,0,'country'),furnitureGrid('bed',0,0,false,12,0,'arcade'));
});

test('Catch loot adds time, lives, points and attraction while bombs and frost have actual costs',()=>{
 const g=new CatchGame(640,400,()=>.5);g.start();g.remaining=10;g.score=5;
 const catchItem=(kind:typeof g.objects[number]['kind'])=>{g.objects=[{id:1,x:g.playerX,y:331,speed:100,kind}];g.tick(.02);};
 catchItem('time');assert.ok(g.remaining>12.9);catchItem('heart');assert.equal(g.lives,4);catchItem('gem');assert.equal(g.score,10);catchItem('magnet');assert.ok(g.magnet>6);
 catchItem('bomb');assert.equal(g.lives,3);assert.equal(g.score,8);const time=g.remaining;catchItem('ice');assert.ok(g.remaining<time-3);assert.ok(g.frost>0);
});

test('The vertical game bounces on real platforms, springs higher, collects a shield and ends below the camera',()=>{
 const g=new JumpGame(640,400,()=>.5);g.start();g.platforms=[{id:1,x:270,y:250,width:100,originX:270,kind:'spring',broken:false}];g.playerX=320;g.playerY=240;g.vy=120;
 let spring=false;for(let i=0;i<5;i++)spring ||= g.tick(.02).some(e=>e.kind==='spring');assert.ok(spring);assert.ok(g.vy<-500);
 g.loot=[{id:2,x:g.playerX,y:g.playerY-24,kind:'shield',taken:false}];g.tick(.01);assert.equal(g.shield,1);
 g.playerY=g.cameraY+g.height+100;g.vy=200;assert.ok(g.tick(.01).some(e=>e.kind==='end'));assert.equal(g.running,false);
});

test('Desktop exclusions changed during capture discard the image before inference',async()=>{
 let state=createState(Date.now()-100000);state.settings.aiEnabled=state.settings.screenEnabled=true;
 const native=frame(),world=createWorld(viewport,workArea,2,native,options),target:Target={id:-1,pid:0,bundle:'desktop',app:'Desktop',frame:viewport,displayId:1};
 let release!:(v:Record<string,unknown>)=>void,descriptions=0;const image=new Promise<Record<string,unknown>>(r=>{release=r;});
 const ai={describe:async()=>{descriptions++;throw Error('Must not receive revoked pixels');},cancel(){}} as unknown as OllamaClient;
 const host:AwarenessHost={state:()=>state,world:()=>world,activity:()=>({mode:'idle',pose:'idle',surfaceId:'dock',x:400,y:750,insideHouse:false}),flags:()=>({locked:false,suspended:false,permission:true}),target:()=>target,currentWindow:()=>target,capture:()=>image,commit:s=>{state=s;},attention:()=>{},intent:()=>{},status:()=>{}};
 const awareness=new Awareness(ai,host),pending=awareness.scan(true);await Promise.resolve();state.settings.excludedApps=['test.editor'];release({image:'OWN FIXTURE',fingerprint:'x',bundle:'desktop'});await pending;assert.equal(descriptions,0);assert.equal(state.memory.records.length,0);
});

test('Desktop discoveries attach their gaze to the visible window and alternate with focused looks at a perched program',async()=>{
 let state=createState(Date.now()-100000);state.settings.aiEnabled=state.settings.screenEnabled=true;
 const native=frame(),world=createWorld(viewport,workArea,2,native,options),target:Target={id:-1,pid:0,bundle:'desktop',app:'Desktop',frame:viewport,displayId:1};
 const observed:(Attention|null)[]=[],regions:(unknown)[]=[],hints:string[]=[];
 const scene:ScreenScene={category:'coding',subject:'code',description:'Code editor',focus:{x:500,y:400,label:'Code'},confidence:.9,emotion:'amused',intent:'approach',comment:'Diese Klammern haben offenbar einen Ausflug geplant.'};
 const ai={describe:async(_i:string,_s:unknown,_c:string,_selected:boolean,hint:string)=>{hints.push(hint);return{context:scene,latency:1};},cancel(){}} as unknown as OllamaClient;
 const host:AwarenessHost={state:()=>state,world:()=>world,activity:()=>({mode:'idle',pose:'idle',surfaceId:'window:7:0',x:400,y:160,insideHouse:false}),flags:()=>({locked:false,suspended:false,permission:true}),target:()=>target,currentWindow:id=>id<0?target:native.windows.find(w=>w.id===id)??null,capture:async(_target,opts)=>{regions.push(opts.region);return{image:'OWN FIXTURE',fingerprint:btoa(String.fromCharCode(...Array(256).fill(120))),bundle:'desktop'};},commit:s=>{state=s;},attention:a=>observed.push(a),intent:()=>{},status:()=>{}};
 const awareness=new Awareness(ai,host);await awareness.scan();await awareness.scan();assert.equal(regions[0],null);assert.notEqual(regions[1],null);assert.ok(hints.every(h=>h.includes('Editor')));assert.ok(observed.some(a=>a?.windowId===7&&a.point.x>=200&&a.point.x<=800));
});

test('An occluded underside cannot hold Krümel, and opening an overlapping front window makes him let go',()=>{
 const native=frame(),motion=new Motion(createWorld(viewport,workArea,2,native,options),{height:90,footHalfWidth:22.5});assert.equal(motion.hangFrom(7),true);for(let i=0;i<500&&motion.mode!=='hang';i++)motion.tick(1/120,flags);assert.equal(motion.mode,'hang');
 native.windows.unshift({id:8,pid:80,bundle:'test.front',app:'Front',frame:{x:0,y:450,width:1000,height:200}});const blocked=createWorld(viewport,workArea,2,native,options);motion.setWorld(blocked);motion.tick(.01,flags);assert.equal(motion.mode,'fall');
 const other=new Motion(blocked,{height:90,footHalfWidth:22.5});assert.equal(other.hangFrom(7),false);
});

test('Every new outfit and hat preserves contact with the floor in reading and emotion poses',async()=>{
 const {HATS,OUTFITS}=await import('../src/shared/art.ts');
 for(const hat of HATS)for(const outfit of OUTFITS)for(const pose of ['idle','read','sad','annoyed','love','type','guitar','drink'] as const){const grid=characterGrid(pose,0,{palette:'biscuit',stage:1,hat:hat.id,outfit:outfit.id});const last=grid.reduce((at,row,y)=>row.some(Boolean)?y:at,-1);assert.equal(last,35,`${hat.id}/${outfit.id}/${pose}`);}
});

test('Optional sound cues open no audio device when disabled and use bounded volume when enabled',async()=>{
 const {SoundBank}=await import('../src/renderer/sound.ts');const original=globalThis.AudioContext;let opened=0,voices=0,peak=0;const settings={...createState().settings};
 class FakeContext{currentTime=0;state='running';destination={};constructor(){opened++;}resume(){return Promise.resolve();}createOscillator(){voices++;return{type:'square',frequency:{setValueAtTime(){}},connect(){},start(){},stop(){}};}createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(v:number){peak=Math.max(peak,v);},exponentialRampToValueAtTime(){}},connect(){}};}}
 globalThis.AudioContext=FakeContext as unknown as typeof AudioContext;
 try{const bank=new SoundBank(()=>settings);bank.play('pet');assert.equal(opened,0);settings.sounds=true;settings.soundVolume=.5;bank.play('bonus');assert.equal(opened,1);assert.equal(voices,4);assert.ok(peak>0&&peak<.1);settings.sounds=false;bank.play('hurt');assert.equal(voices,4);}finally{globalThis.AudioContext=original;}
});

test('A fully excluded desktop is never sent to the model or turned into a hallucinated comment',async()=>{
 let state=createState(Date.now()-100000);state.settings.aiEnabled=state.settings.screenEnabled=true;const world=createWorld(viewport,workArea,2,frame(),options),target:Target={id:-1,pid:0,bundle:'desktop',app:'Desktop',frame:viewport,displayId:1};let calls=0;
 const host:AwarenessHost={state:()=>state,world:()=>world,activity:()=>({mode:'idle',pose:'idle',surfaceId:'dock',x:400,y:750,insideHouse:false}),flags:()=>({locked:false,suspended:false,permission:true}),target:()=>target,currentWindow:()=>target,capture:async()=>({image:'OWN MASKED FIXTURE',fingerprint:'x',bundle:'desktop',maskedFraction:1}),commit:s=>{state=s;},attention:()=>{},intent:()=>{},status:()=>{}};
 const a=new Awareness({describe:async()=>{calls++;throw Error('No pixels permitted');}} as unknown as OllamaClient,host);await a.scan(true);assert.equal(calls,0);assert.equal(state.history.length,0);assert.equal(state.memory.records.length,0);
});

test('A discovery pointing into an excluded window is discarded before comments or memory are written',async()=>{
 let state=createState();state.settings.aiEnabled=state.settings.screenEnabled=true;state.settings.excludedApps=['test.editor'];
 const world=createWorld(viewport,workArea,2,frame(),options),target:Target={id:-1,pid:0,bundle:'desktop',app:'Desktop',frame:viewport,displayId:1};let commits=0,attention:Attention|null=null;
 const scene:ScreenScene={category:'coding',subject:'code',description:'Own fake fixture',focus:{x:500,y:400,label:'Code'},confidence:.9,emotion:'curious',intent:'watch',comment:'Unseen content must not be commented.'};
 const host:AwarenessHost={state:()=>state,world:()=>world,activity:()=>({mode:'idle',pose:'idle',surfaceId:'dock',x:400,y:750,insideHouse:false}),flags:()=>({locked:false,suspended:false,permission:true}),target:()=>target,currentWindow:id=>id<0?target:frame().windows.find(w=>w.id===id)??null,capture:async()=>({image:'OWN FIXTURE',fingerprint:'x',bundle:'desktop',maskedFraction:.4}),commit:s=>{commits++;state=s;},attention:a=>{attention=a;},intent:()=>{},status:()=>{}};
 const a=new Awareness({describe:async()=>({context:scene,latency:1})} as unknown as OllamaClient,host);await a.scan(true);assert.equal(commits,0);assert.equal(attention,null);assert.equal(state.history.length,0);assert.equal(state.memory.records.length,0);
});
