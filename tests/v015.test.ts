import test from 'node:test';import assert from 'node:assert/strict';
import { createState, restoreState } from '../src/core/state.ts';
import { defaultHouse, zoneHouse, sanitizeHouse, FURNITURE, furnitureDesigns, RoomLife } from '../src/core/house.ts';
import { DailyLife, DAILY_KINDS, dailyPlan, availableDaily } from '../src/core/daily-life.ts';
import { finishDaily, dailyFact } from '../src/core/daily-memory.ts';
import { homePlanIds, validHomePlan, homeContext, contradictsHomePlan } from '../src/core/home-context.ts';
import { editorPlacement, WALLS, FLOORS } from '../src/core/decor.ts';
import { roomBounds } from '../src/core/room-layout.ts';
import { roomLightMode, lampOn, usePoint } from '../src/core/rooms.ts';
import { toiletSample, hygieneAnchors, bathWater } from '../src/core/hygiene.ts';
import { furnitureGrid } from '../src/shared/interior-art.ts';
import { zoneGrid } from '../src/shared/living-art.ts';
import { characterGrid } from '../src/shared/art.ts';
import { albumPicture } from '../src/shared/album-art.ts';
import type { HouseState, Pose } from '../src/shared/types.ts';
import { artworkGrid } from '../src/shared/artwork-art.ts';
import { paintingCanvas, paintingStep } from '../src/core/painting.ts';

function furnished(){const h=defaultHouse();h.furniture.push({id:'record',kind:'record-player',x:177,y:115,variant:1,style:'scandi'},{id:'water',kind:'water-bowl',x:165,y:135,variant:0},{id:'closet',kind:'wardrobe',x:102,y:108,variant:0});return h;}

test('Legacy global styles migrate independently into every room and individual styles survive save/load',()=>{
 const h=furnished();h.furnitureStyle='forest';h.furniture[0].style='arcade';const saved=sanitizeHouse(h);assert.equal(saved.furniture[0].style,'arcade');assert.ok(saved.furniture.slice(1).every(f=>f.style==='forest'||f.style==='scandi'));assert.ok(saved.rooms!.kitchen!.every(f=>f.style==='forest'));
 const changed=sanitizeHouse({...saved,furniture:saved.furniture.map(f=>f.id==='record'?{...f,style:'country'}:f)});assert.equal(changed.furniture.find(f=>f.id==='record')!.style,'country');assert.equal(changed.rooms!.bathroom![0].style,'forest');assert.deepEqual(sanitizeHouse(changed),changed);
});
test('Room materials preserve neighboring rooms, object identities and layout after migration',()=>{
 const h=sanitizeHouse({...furnished(),surfaces:{bathroom:{wallpaper:'mint-tile',floor:'mosaic'},attic:{wallpaper:'paneling',floor:'herringbone'}}});assert.equal(zoneHouse(h,'bathroom').wallpaper,'mint-tile');assert.equal(zoneHouse(h,'home').wallpaper,'linen');assert.equal(zoneHouse(h,'attic').floor,'herringbone');assert.equal(zoneHouse(h,'kitchen').floor,'oak');assert.deepEqual(sanitizeHouse(h),h);
});
test('Old permanent lighting modes become automatic; actual individual lamp decisions stay separate',()=>{
 const h=sanitizeHouse({...furnished(),lights:'off',roomLights:{bathroom:'on',kitchen:'off'},lampStates:{lamp:true,'b-lamp':false}});for(const z of ['home','bathroom','kitchen']as const)assert.equal(roomLightMode(h,z),'auto');assert.equal(h.lights,'auto');assert.deepEqual(h.roomLights,{});assert.equal(lampOn(h,h.furniture.find(f=>f.id==='lamp')!,'home',false),true);assert.equal(lampOn(h,h.rooms!.bathroom!.find(f=>f.id==='b-lamp')!,'bathroom',true),false);
});
test('Editor follows compact visible room bounds, clamps to display, and can use the side',()=>{
 for(const y of [180,350,600]){const r={x:180,y,width:420,height:300},m=editorPlacement(r,{x:0,y:0,width:900,height:950},400,true);assert.ok(m.x>=0&&m.x+m.width<=900);assert.ok(m.y>=0);if(!m.side){if(r.y>Math.min(400,m.maxHeight)+12)assert.ok(Math.abs(m.y+Math.min(400,m.maxHeight)+6-r.y)<1);else{assert.equal(m.y,6);assert.ok(m.maxHeight>=260);}}}
 const m=editorPlacement({x:30,y:70,width:400,height:300},{x:0,y:0,width:1100,height:850},360,true);assert.equal(m.side,true);assert.ok(m.x>=436);
 const laptop=editorPlacement({x:8,y:144,width:1305,height:734},{x:0,y:0,width:1512,height:982},449,true);assert.equal(laptop.side,false);assert.ok(laptop.maxHeight>=260);assert.equal(laptop.y,6);
});
test('All wall and floor illustrations retain roof alpha, window geometry and compact room borders',()=>{
 const h=furnished();for(const zone of ['home','attic','bathroom','kitchen']as const){const base=zoneGrid(zoneHouse(h,zone),zone,false,false);for(const w of WALLS){const next=zoneGrid({...zoneHouse(h,zone),wallpaper:w.id,floor:'mosaic',surfaces:{[zone]:{wallpaper:w.id,floor:'mosaic'}}},zone,false,false);for(let y=0;y<144;y++)for(let x=0;x<256;x++)assert.equal(next[y][x]===null,base[y][x]===null);}}
 const versions=FLOORS.map(f=>JSON.stringify(zoneGrid({...h,floor:f.id},'home',false,false)));assert.equal(new Set(versions).size,FLOORS.length);
});
test('All catalog designs have distinct visible construction and respect their declared bounds',()=>{
 let total=0;for(const f of FURNITURE){const images=furnitureDesigns(f.kind).map(d=>{const g=furnitureGrid(f.kind,0,0,false,12,0,'country',d.id);assert.equal(g.length,d.height);assert.ok(g.every(r=>r.length===d.width));assert.ok(g.flat().filter(Boolean).length>15);total++;return JSON.stringify(g);});assert.equal(new Set(images).size,images.length,f.kind);}assert.ok(total>=79);
});
test('Every new hygiene/tool pose has grounded feet and different visible animation phases',()=>{
 for(const p of ['wash','dry','toothbrush','bathe','toilet','flush','carry','pour','brush','vinyl']as Pose[]){const frames=Array.from({length:8},(_,i)=>characterGrid(p,i));assert.ok(frames.every(g=>g.length===48&&g[35].some(Boolean)),p);if(!['carry'].includes(p))assert.ok(new Set(frames.map(g=>JSON.stringify(g))).size>1,p);}
});
test('Toilet drop occurs exactly once into the actual bowl and flushing is finite',()=>{
 const t=furnished().rooms!.bathroom!.find(f=>f.kind==='toilet')!,a=hygieneAnchors(t),p=usePoint(t,'toilet',zoneHouse(furnished(),'bathroom'));assert.ok(Math.abs(p.x-t.x)<3);assert.ok(Math.abs(p.y-a.water.y)<3);
 let starts=0,last=false;for(let t=0;t<10;t+=.01){const s=toiletSample(t);if(s.falling&&!last)starts++;last=s.falling;assert.ok(s.drop>=0&&s.drop<=1);}assert.equal(starts,1);assert.equal(toiletSample(5).landed,true);assert.equal(bathWater('bath-drain',2),0);
});
test('Bathroom routines really finish toilet/flush/wash/dry and bath/fill/enter/exit/drain in order',()=>{
 const h=zoneHouse(furnished(),'bathroom');for(const kind of ['toilet','bath']as const){const life=new RoomLife(()=>.5),item=h.furniture.find(f=>f.kind===kind)!,seen:string[]=[];life.interact(item,h);for(let i=0;i<1600;i++){life.tick(.1,h,false,false,false);const c=life.takeCompleted();if(c){seen.push(c.action);if(c.final)break;}}assert.ok(seen.includes('dry'));if(kind==='toilet')assert.deepEqual(seen,['inspect','toilet','flush','wash','dry','mirror']);else assert.deepEqual(seen,['bath-fill','bath-enter','bathe','bath-exit','dry','bath-drain']);}
});
for(const kind of DAILY_KINDS)test('Full finite daily plan completes only after all real steps: '+kind,()=>{
 const h=furnished(),d=new DailyLife(),life=new RoomLife(()=>.5);assert.equal(d.start(kind,h,{seed:17},'receipt'),true);assert.equal(d.takeCompleted(),null);let finished=0;
 while(d.active){const s=d.step!,room=zoneHouse(h,s.zone),f=room.furniture.find(f=>f.id===s.id)!;assert.ok(f);life.enter(128,132);d.started=true;life.perform(f,room,s.action,s.seconds);let c;for(let t=0;t<1000;t++){life.tick(.1,room,false,false,false);c=life.takeCompleted();if(c)break;}assert.ok(c,s.action);assert.equal(d.advance(c!.id,c!.action),true);finished++;if(d.active)assert.equal(d.takeCompleted(),null);}
 assert.equal(d.takeCompleted(),kind);assert.equal(d.takeCompleted(),null);assert.equal(d.carry,'none');assert.ok(finished>=5);assert.ok(d.steps.length<=24);
});
test('Removed targets and interruption cancel without completion, carried props or clothing getting stuck',()=>{
 const h=furnished(),d=new DailyLife();d.start('painting',h);d.carry='brush';const goal=d.step!;const room=zoneHouse(h,goal.zone);if(goal.zone==='home')h.furniture=room.furniture.filter(f=>f.id!==goal.id);else h.rooms![goal.zone]=room.furniture.filter(f=>f.id!==goal.id);assert.equal(d.validate(h),false);d.pajamas=true;d.painted=true;d.cancel();assert.equal(d.takeCompleted(),null);assert.equal(d.carry,'none');assert.equal(d.pajamas,false);assert.equal(d.painted,false);d.start('painting',furnished());assert.equal(d.painted,false);
});
test('The player-chosen instance wins over learned preferences; rain skips outdoor watering',()=>{
 const h=furnished();h.rooms!.attic!.push({id:'second-easel',kind:'desk',design:'easel',x:111,y:128,variant:0});h.preferences={'attic-desk':20};assert.equal(dailyPlan('painting',h,{targetId:'second-easel'}).find(s=>s.action==='paint')!.id,'second-easel');assert.ok(dailyPlan('plant-care',h,{rain:true}).filter(s=>s.action==='water').every(s=>s.zone!=='garden'));
 const bare:HouseState={...h,furniture:[],rooms:{}};assert.ok(!availableDaily(bare).includes('record-night'));assert.deepEqual(dailyPlan('record-night',bare),[]);
});
test('AI can choose available routines but never nonexistent ones or interrupt a running routine',()=>{
 const s=createState(100);s.house=furnished();s.room.inside=true;assert.ok(homePlanIds(s).includes('daily:record-night'));assert.equal(validHomePlan(s,'daily:painting'),'daily:painting');assert.equal(validHomePlan(s,'daily:delete-files'),null);s.room.routine='painting';assert.deepEqual(homePlanIds(s),[]);assert.equal(validHomePlan(s,'daily:bedtime'),null);assert.match(homeContext(s),/Laufender zusammenhängender Ablauf/);
});

test('Announcing painting cannot silently choose a wall picture to admire',()=>{
 const s=createState();s.room.inside=true;assert.equal(contradictsHomePlan('Lass uns ein kleines Bild malen.','picture',s),true);assert.equal(contradictsHomePlan('Ich möchte ein Bild malen.','daily:painting',s),false);assert.equal(contradictsHomePlan('Ich habe gestern gemalt.','picture',s),false);
});

test('Bedtime facts include only the steps possible with the actual furnishings',()=>{
 const text=dailyFact('bedtime',['dress','read','bed']);assert.match(text,/Schlafanzug/);assert.ok(!/Zähne|aufgeräumt/.test(text));const s=finishDaily(createState(),'bedtime',{actions:['dress','read','bed']},100000);assert.equal(s.life.album.find(a=>a.family==='daily:bedtime')!.caption,text);
});
test('Only completed daily scenes update factual memory, rabbit needs, artwork and bounded personal cards',()=>{
 let s=createState(100);s.house=furnished();const initial=s.rabbit.hunger;s=finishDaily(s,'rabbit-care',{},1000);assert.ok(s.rabbit.hunger>=initial);assert.equal(s.rabbit.fed,1);assert.equal(s.life.daily!['rabbit-care']!.count,1);assert.equal(finishDaily(s,'rabbit-care',{},2000),s);
 s=finishDaily(s,'painting',{subject:'nature',seed:93,paintItem:'attic-desk'},60000);assert.equal(s.house.artwork!.seed,93);assert.equal(s.house.artwork!.itemId,'attic-desk');for(let i=0;i<40;i++)s=finishDaily(s,'tea-reading',{place:'sofa'},100000+i*60000);assert.equal(s.life.album.filter(a=>a.family==='daily:tea-reading').length,1);assert.ok(s.life.album.length<=24);assert.ok(s.memory.records.length<=48);assert.ok(s.house.preferences!.sofa<=20);const restored=restoreState(s,4000000);assert.deepEqual(restored.life.daily,s.life.daily);assert.deepEqual(restored.house.artwork,s.house.artwork);
});
test('Daily memories have individual illustrations and keep wardrobe/furniture metadata small',()=>{
 const base=createState(100);base.house=furnished();const cards=DAILY_KINDS.map((k,i)=>finishDaily(base,k,{seed:i},100000).life.album.at(-1)!);assert.equal(new Set(cards.map(c=>JSON.stringify(albumPicture(c)))).size,6);assert.ok(JSON.stringify(cards).length<15000);
});

test('Progressive paintings preserve foreground strokes for every seed and retain their final picture',()=>{
 for(const seed of [0,1,17,28,99999]){const done=artworkGrid('nature',seed,8);assert.equal(done[12][11],'#78906a');assert.ok(new Set(done.flat()).size>=6);assert.notDeepEqual(done,artworkGrid('nature',seed,2));assert.deepEqual(done,artworkGrid('nature',seed));}
 assert.notDeepEqual(artworkGrid('nature',0),artworkGrid('nature',1));
});

test('Painting frame, approach and work step meet at the real easel canvas',()=>{
 const h=zoneHouse(furnished(),'attic'),f=h.furniture.find(f=>f.design==='easel')!,c=paintingCanvas(f),p=usePoint(f,'paint',h);assert.ok(c.width>10&&c.height>=15);assert.equal(p.x,c.x+c.width+15);const lift=paintingStep(f,p.y,.7,2,9),brushY=p.y-lift-16*.7;assert.ok(lift>0);assert.ok(Math.abs(brushY-(c.y+c.height*.72))<.01);assert.equal(p.facing,-1);const left=usePoint(f,'paint',h,{left:15,right:c.x+c.width+5});assert.equal(left.facing,1);assert.equal(left.x,c.x-15);
});

test('Actual text request schema offers finite routine IDs and includes remembered context after a completed scene',async()=>{
 const {OllamaClient,MODELS,TEXT_MODEL}=await import('../src/services/ollama.ts'),{rememberUser}=await import('../src/core/memory.ts');const original=globalThis.fetch,bodies:any[]=[];
 globalThis.fetch=async(url,init)=>{if(String(url).endsWith('/api/version'))return new Response('{"version":"fixture"}');if(String(url).endsWith('/api/tags'))return new Response(JSON.stringify({models:MODELS.map(name=>({name}))}));const b=JSON.parse(String(init?.body));bodies.push(b);return new Response(JSON.stringify({message:{content:JSON.stringify({reply:'Ich male etwas für deinen Blumengarten.',emotion:'curious',intent:'watch',routine:'Malen',objectId:'picture'})}}));};
 const c=new OllamaClient({executable:'/unused',models:'/unused',data:'/unused',status:()=>{}});
 try{let s=rememberUser(createState(),'Merke dir, ich mag meinen Blumengarten.');s.house=furnished();s.room.inside=true;const result=await c.remark('Kommentiere den tatsächlich abgeschlossenen Ablauf.',s,'',true),body=bodies.find(b=>b.format);assert.equal(result.objectId,'daily:painting');assert.ok(body.format.properties.objectId.enum.includes('daily:tea-reading'));assert.ok(body.format.properties.routine.enum.includes('Malen'));assert.ok(body.messages.some((m:any)=>m.content.includes('Blumengarten')));assert.equal(body.model,TEXT_MODEL);assert.equal(body.options.num_ctx,4096);
 s.room.routine='painting';await c.remark('Begleite den laufenden Ablauf.',s,'',true);assert.deepEqual(bodies.filter(b=>b.format).at(-1).format.properties.objectId.enum,['']);assert.deepEqual(bodies.filter(b=>b.format).at(-1).format.properties.routine.enum,['Keine']);
 }finally{c.close();globalThis.fetch=original;}
});
