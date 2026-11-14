import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, restoreState, say } from '../src/core/state.ts';
import { albumEntry, humorFeedback, humorStyle, restoreLife } from '../src/core/life.ts';
import { forgetMemory, forgetEverything, rememberUser, memoryPrompt } from '../src/core/memory.ts';
import { persona } from '../src/core/personality.ts';
import { dropProp, placedProp, restoreProps } from '../src/core/playground.ts';
import { StoryDirector } from '../src/core/stories.ts';
import { defaultHouse, defaultZone, sanitizeHouse, zoneHouse, RoomLife, ROOM_WIDTH, ROOM_HEIGHT } from '../src/core/house.ts';
import { RabbitLife, RabbitDuo } from '../src/core/rabbit.ts';
import { Motion } from '../src/core/motion.ts';
import { albumGrid, propGrid, zoneGrid } from '../src/shared/living-art.ts';
import { validHitReport } from '../src/shared/geometry.ts';
import type { ScreenScene, World } from '../src/shared/types.ts';
import { OllamaClient,MODELS } from '../src/services/ollama.ts';
function world():World{const dock={id:'dock',kind:'dock' as const,x:100,right:1100,y:850};return{bounds:{x:0,y:0,width:1200,height:960},workArea:{x:0,y:0,width:1200,height:850},surfaces:[dock,{id:'window:1',kind:'window',windowId:1,x:250,right:750,y:360}],dock,house:{x:900,y:850,surfaceId:'dock'},scaleFactor:2,dockSource:'window',nativeAvailable:true,permissions:{capture:false,accessibility:false},timestamp:1};}
const flags={sleeping:false,focused:false,paused:false,roam:false,busy:false};
test('Version 0.9 saves retain care, levels and furniture and get bounded optional life features',()=>{
 const old=createState(100);old.xp=9000;old.meals=24;const{life:_life,playground:_props,...legacy}=old;const next=restoreState(legacy,1000);
 assert.equal(next.xp,9000);assert.equal(next.meals,24);assert.deepEqual(next.house.furniture.map(f=>f.id),old.house.furniture.map(f=>f.id));assert.deepEqual(next.playground,[]);assert.deepEqual(next.life.album,[]);assert.equal(next.settings.humorStyle,'dry');
});
test('Album stays bounded, coalesces repeat moments, restores a frame and is separate from notes',()=>{
 let s=createState(0);s=rememberUser(s,'Merke dir, mein geheimes Projekt heißt Wolkenbeet.',100);const record=s.memory.records[0];assert.ok(s.life.album.some(a=>a.memoryId===record.id));s.life.framed=s.life.album[0].id;
 const restored=restoreState(JSON.parse(JSON.stringify(s)),1000);assert.equal(restored.life.framed,s.life.framed);assert.match(persona(restored),/Wolkenbeet/);
 const forgotten=forgetMemory(restored,record.id,1100);assert.equal(forgotten.life.album.length,1);assert.equal(forgotten.life.framed,s.life.framed);assert.equal(forgotten.life.album[0].memoryId,undefined);assert.doesNotMatch(persona(forgotten),/Wolkenbeet/);
 for(let i=0;i<70;i++)s=albumEntry(s,'game','Gemeinsam gespielt',`Ein lustiger Sprung Nummer ${i}.`,i*86_400_000+1000);
 assert.equal(s.life.album.length,24);assert.equal(s.life.framed,null);const paused={...s,settings:{...s.settings,memoryEnabled:false}};assert.equal(albumEntry(paused,'home','Haus','Neue Möbel.'),paused);
});
test('Feedback learns a voice once per real utterance and survives a restart; forgetting resets learning',()=>{
 let s=createState(0);s.settings.humorStyle='absurd';
 for(let i=1;i<=4;i++){s=say(s,'chat','Ein kleiner Spruch.',i*100,{source:'model'});const id=s.reaction!.id;s=humorFeedback(s,id,'silly');const once=s;s=humorFeedback(s,id,'silly');assert.equal(s,once);}
 assert.equal(humorStyle(s),'dry');assert.equal(humorStyle(restoreState(s,1000)),'dry');assert.match(persona(s),/trocken/);assert.equal(forgetEverything(s).life.humor.seen.length,0);
 const paused={...s,settings:{...s.settings,memoryEnabled:false}};assert.equal(humorFeedback(paused,paused.reaction!.id,'more'),paused);
});
test('Older relevant preferences remain available after newer notes and factual questions keep all requested facts in scope',async()=>{
 let s=rememberUser(createState(0),'Merke dir, mein Gartenprojekt heißt Mondgarten und ich mag Katzen.',1);
 for(let i=0;i<9;i++)s=rememberUser(s,`Merke dir, ich mag die Farbe Nummer ${i}.`,i+2);
 const query='Wie heißt mein Gartenprojekt und welche Tiere mag ich?';assert.match(memoryPrompt(s,query),/Mondgarten/);assert.match(memoryPrompt(s,query),/Katzen/);
 const original=globalThis.fetch,requests:Record<string,any>[]=[];globalThis.fetch=async(url,init)=>{const route=String(url);if(route.endsWith('/api/version'))return new Response('{}');if(route.endsWith('/api/tags'))return new Response(JSON.stringify({models:MODELS.map(name=>({name}))}));const body=JSON.parse(String(init?.body));requests.push(body);return new Response(JSON.stringify({message:{content:'Dein Projekt heißt Mondgarten, und du magst Katzen.'}}));};
 const client=new OllamaClient({executable:'unused',models:'unused',data:'unused',status(){}});
 try{assert.match(await client.chat(query,s,'UNRELATED_SCREEN_CONTENT'),/Katzen/);const body=requests.at(-1)!;assert.equal(body.options.temperature,.1);assert.match(body.messages[0].content,/jede Teilfrage/);assert.match(body.messages[0].content,/Mondgarten/);assert.doesNotMatch(body.messages[0].content,/UNRELATED_SCREEN_CONTENT/);
 await client.chat('Welche Farbe siehst du im Bildschirmbild?',s,'OWN_BLUE_WINDOW');assert.match(requests.at(-1)!.messages[0].content,/OWN_BLUE_WINDOW/);
 }finally{client.close();globalThis.fetch=original;}
});
test('Malformed album, feedback and props cannot grow durable state without bounds',()=>{
 const life=restoreLife({album:Array.from({length:100},(_,i)=>({id:'item-'+i,kind:'home',title:i+'x'.repeat(500),caption:'y'.repeat(2000),at:1,count:1})),humor:{seen:Array(200).fill(1),dry:Infinity},routines:Object.fromEntries(Array.from({length:100},(_,i)=>['r'+i,1]))},100);
 assert.equal(life.album.length,24);assert.ok(life.album.every(a=>a.caption.length<=180));assert.equal(life.humor.seen.length,48);assert.equal(Object.keys(life.routines).length,12);
 const props=restoreProps(Array.from({length:99},(_,i)=>({id:'p-'+i,kind:'trampoline',x:1,offset:500,surfaceId:'dock'})));assert.equal(props.length,8);assert.ok(props.every(p=>p.offset===1));assert.equal(restoreProps([{id:'bad',kind:'shell',x:0,offset:0}]).length,0);
});
test('Placed play equipment follows moving windows and returns to the Dock when a window disappears',()=>{
 const w=world(),p=dropProp({id:'p',kind:'trampoline',x:0,offset:.3,surfaceId:'dock'},450,100,w);assert.equal(p.surfaceId,'window:1');const a=placedProp(p,w),moved={...w,surfaces:w.surfaces.map(s=>s.windowId===1?{...s,x:s.x+90,right:s.right+90,y:s.y+40}:s)};
 const b=placedProp(p,moved);assert.equal(b.x-a.x,90);assert.equal(b.y-a.y,40);const gone=placedProp(p,{...w,surfaces:[w.dock]});assert.equal(gone.surfaceId,'dock');assert.equal(gone.y,w.dock.y);
});
test('Trampoline jumps have actual support, fit grown pets and always land safely after removing their equipment',()=>{
 for(const height of[67,90,150,190]){const w=world(),p=placedProp({id:'p',kind:'trampoline',x:500,offset:.4,surfaceId:'dock'},w,height/4,height),surface={id:'prop:p',kind:'edge' as const,x:p.rect.x+5,right:p.rect.x+p.rect.width-5,y:p.y-22},full={...w,surfaces:[...w.surfaces,surface]},m=new Motion(full,{height,footHalfWidth:height/4});m.x=p.x;m.y=surface.y;m.supportId=surface.id;m.mode='idle';assert.ok(m.bounce(125,p.x+110,'dock'));for(let i=0;i<2000&&!m.supportId;i++){if(i===20)m.setWorld(w);m.tick(1/120,flags);}assert.ok(m.supportId);assert.equal(m.rescued,false);assert.ok(m.y<=w.dock.y);}
});
test('A multi-minute detective plan has physical beats, recognizes the same window success and respects cancellation',()=>{
 const s=createState(0),d=new StoryDirector(),scene:ScreenScene={category:'coding',subject:'error',statusEvidence:'error',description:'Eine Fehlermeldung.',focus:{x:500,y:500,label:'Fehler'},confidence:.9,emotion:'curious',intent:'watch',comment:'Wo fehlt etwas?'};
 assert.deepEqual(d.observe(scene,'editor',1,s,200000),['story:detective:1']);assert.deepEqual(d.tick(219000),['story:notes:detective']);assert.deepEqual(d.tick(244000),['story:watch']);assert.deepEqual(d.observe({...scene,subject:'success',statusEvidence:'success'},'other',2,s,245000),[]);assert.deepEqual(d.observe({...scene,subject:'success',statusEvidence:'success'},'editor',1,s,246000),['story:solved']);assert.equal(d.current,null);
 s.settings.stories=false;assert.deepEqual(d.observe(scene,'editor',1,s,999000),[]);s.settings.stories=true;d.observe(scene,'editor',1,s,999000);d.cancel();assert.deepEqual(d.tick(1020000),[]);
 const manual=new StoryDirector();assert.deepEqual(manual.observe({...scene,intent:'ignore'},'editor',1,s,1100000),[]);assert.deepEqual(manual.observe({...scene,intent:'ignore'},'editor',1,s,1100001,true),['story:detective:1']);manual.cancel();s.energy=10;assert.deepEqual(manual.observe({...scene,intent:'rest'},'editor',1,s,1500000,true),[]);
});
test('Attic and garden retain independent layouts, no phantom beds, and global furniture remains at 80 percent',()=>{
 const h=defaultHouse(),attic=defaultZone('attic'),garden=defaultZone('garden');const saved=sanitizeHouse({...h,furnitureScale:2,rooms:{attic,garden}});assert.equal(saved.furnitureScale,.8);assert.deepEqual(saved.furniture.map(f=>f.id),h.furniture.map(f=>f.id));assert.ok(!zoneHouse(saved,'garden').furniture.some(f=>f.kind==='bed'));assert.ok(zoneHouse(saved,'attic').furniture.some(f=>f.design==='easel'));
 const next=sanitizeHouse({...saved,rooms:{...saved.rooms,attic:[]}});assert.equal(zoneHouse(next,'attic').furniture.length,0);assert.equal(zoneHouse(next,'garden').furniture.length,garden.length);
});
test('Möhrchen can steal a brush, trade, finish the scene and stop for bedtime or user control',()=>{
 const life=new RoomLife(()=>.5),rabbit=new RabbitLife(),duo=new RabbitDuo(),house=zoneHouse(defaultHouse(),'attic');life.enter(130);life.action='paint';duo.cooldown=0;
 assert.equal(duo.tick(.02,life,rabbit,house.furniture,true,()=>.5),null);assert.equal(duo.kind,'brush');let event;
 for(let i=0;i<1500&&!event;i++){life.tick(.02,house,false,false,false);rabbit.tick(.02,192,false,false,()=>.5);event=duo.tick(.02,life,rabbit,house.furniture,true,()=>.5);}assert.equal(event,'brush');assert.equal(duo.kind,null);duo.request();duo.tick(.02,life,rabbit,house.furniture,true);duo.tick(.02,life,rabbit,house.furniture,false);assert.equal(duo.kind,null);
});
test('Postcards and all room/prop art remain small original pixel buffers; hit reporting allows a full playground with menus',()=>{
 for(const kind of['game','home','rabbit','progress']as const){const g=albumGrid(kind);assert.equal(g.length,64);assert.ok(g.every(r=>r.length===96));}
 for(const zone of['home','attic','garden']as const){const g=zoneGrid(defaultHouse(),zone,true);assert.equal(g.length,ROOM_HEIGHT);assert.ok(g.every(r=>r.length===ROOM_WIDTH));}
 for(const kind of['trampoline','seesaw','hoop']as const)assert.ok(propGrid(kind).flat().filter(Boolean).length>50);
 const bounds=world().bounds,regions=Array.from({length:35},()=>({x:100,y:200,width:80,height:40}));assert.equal(validHitReport({regions,dragging:false},bounds),true);assert.equal(validHitReport({regions:Array(49).fill(regions[0]),dragging:false},bounds),false);
});
