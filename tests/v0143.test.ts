import test from 'node:test';
import assert from 'node:assert/strict';
import { createState,restoreState,sanitizeSettings } from '../src/core/state.ts';
import { DanceSequence,DANCE_MOVES } from '../src/core/dance-moves.ts';
import { GARDEN_WEATHER,gardenSheltered,crossesShelter } from '../src/core/weather-exposure.ts';
import { WeatherParticles,weatherProfile } from '../src/core/weather-effects.ts';
import { remember,rememberUser,restoreMemory,emptyMemory,forgetMemory,observeScene } from '../src/core/memory.ts';
import { albumEntry,forgetAlbum,restoreLife } from '../src/core/life.ts';
import { restoreAlbumArt } from '../src/core/album-state.ts';
import { albumPicture,ALBUM_WIDTH,ALBUM_HEIGHT } from '../src/shared/album-art.ts';
import { persona } from '../src/core/personality.ts';
import type { AlbumEntry,ScreenScene,WeatherReading } from '../src/shared/types.ts';

function random(seed=12345){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const scene:ScreenScene={category:'creative',subject:'art',description:'PRIVATE SCREEN TEXT must never be a durable note.',focus:{x:200,y:200,label:'private'},confidence:.9,emotion:'curious',intent:'watch',comment:'Oh.'};
const wet:WeatherReading={at:1000,observedAt:1000,latitude:52.5,longitude:13.4,temperature:8,code:65,cloud:100,wind:30,windDirection:270,rain:8,snow:0,sunrise:0,sunset:86400000,isDay:true};

test('Rain fills sky beyond both pergola edges and its top, while the facade and solid beam are sheltered',()=>{
 assert.deepEqual(GARDEN_WEATHER,{x:0,y:3,width:256,height:136});
 for(const[x,y]of [[7,18],[20,31],[246,20],[77,4]])assert.equal(gardenSheltered(x,y),false);
 for(const[x,y]of [[10,50],[20,130],[100,9]])assert.equal(gardenSheltered(x,y),true);
 assert.equal(crossesShelter(12,28,13,42),true);assert.equal(crossesShelter(100,4,102,17),true);
 const field=new WeatherParticles(),storage=field.data.buffer;let beyond=0;
 for(let t=1;t<10;t+=.2){field.fill(weatherProfile(wet),t,GARDEN_WEATHER);assert.ok(field.count<=320);assert.equal(field.data.buffer,storage);for(let i=0;i<field.count;i++)if(field.data[i*5]<34&&field.data[i*5+1]>=3&&field.data[i*5+1]<36)beyond++;}
 assert.ok(beyond>200,'real moving drop positions occupy the previously dry sky');
});

test('Five dances choose changing phrases and different durations instead of cycling a fixed list',()=>{
 let calls=0;const rng=random(),dance=new DanceSequence(()=>{calls++;return rng();}),moves=new Set<string>(),lengths=new Set<number>();dance.update(.1,{energy:85,mood:'playful'});moves.add(dance.pose);lengths.add(dance.duration);
 const firstCalls=calls;for(let i=0;i<50;i++)dance.update(.2+i*.001,{energy:85,mood:'playful'});assert.equal(calls,firstCalls,'no model or random decision per animation frame');
 const choices:string[]=[dance.pose];let previous=dance.pose;
 for(let b=0;b<1600;b++){dance.update(.95,{energy:85,mood:'playful'});dance.update(.01,{energy:85,mood:'playful'});if(dance.pose!==previous){assert.notEqual(dance.pose,previous);choices.push(dance.pose);moves.add(dance.pose);lengths.add(dance.duration);previous=dance.pose;}}
 assert.deepEqual([...moves].sort(),[...DANCE_MOVES].sort());assert.ok(lengths.size>=3);assert.ok(choices.some((m,i)=>i>4&&m!==DANCE_MOVES[i%DANCE_MOVES.length]));dance.update(null);assert.equal(dance.nextIn,0);
});

test('Energy changes dance preferences and chosen hold lengths, without leaving the beat',()=>{
 const run=(energy:number)=>{const d=new DanceSequence(random(75)),holds:number[]=[],moves:string[]=[];d.update(.1,{energy,mood:'curious'});for(let b=0;b<4000;b++){const left=d.nextIn;d.update(.98,{energy});d.update(.01,{energy});if(left===1){holds.push(d.duration);moves.push(d.pose);}}return{mean:holds.reduce((a,b)=>a+b,0)/holds.length,busy:moves.filter(m=>m==='shuffle'||m==='disco').length/moves.length};};
 const tired=run(20),awake=run(95);assert.ok(tired.mean>awake.mean+3);assert.ok(awake.busy>tired.busy);
});

test('Old repeated observations from different apps merge and unverified old error claims disappear',()=>{
 const records=Array.from({length:16},(_,i)=>({id:'old-'+i,kind:'observation',text:'Gemeinsam entdeckt: Fehlersuche.',subject:'error',bundle:'app.'+i,at:i,lastAt:i,count:1,statusVerified:i%2===0}));
 const memory=restoreMemory({records,souvenirs:[['cat'],'flower','unknown']},100);assert.deepEqual(memory.souvenirs,['flower']);assert.equal(memory.records.length,1);assert.equal(memory.records[0].count,8);assert.equal(memory.records[0].statusVerified,true);assert.ok(!memory.records[0].text.includes('Gemeinsam entdeckt:'));
 assert.deepEqual(restoreMemory(memory,100),memory);
});

test('Observations have a subject cooldown and cannot persist raw screen contents or duplicate per app',()=>{
 let s=createState(0);s=observeScene(s,scene,'app.one',1000).state;s=observeScene(s,scene,'app.two',60_000).state;assert.equal(s.memory.records.length,1);assert.equal(s.memory.records[0].count,1);assert.equal(s.life.album.length,1);
 s=observeScene(s,scene,'app.two',700_000).state;assert.equal(s.memory.records.length,1);assert.equal(s.memory.records[0].count,2);assert.equal(s.life.album.length,1);assert.ok(!JSON.stringify(s.memory).includes('PRIVATE SCREEN TEXT'));
});

test('Restoring duplicates preserves personal facts, their album link and the chosen frame',()=>{
 const s=rememberUser(createState(0),'Merke dir, mein Projekt heißt Mondgarten.',10),record=s.memory.records[0],card=s.life.album[0];
 s.memory.records.push({...record,id:'old-alias',text:record.text.toUpperCase(),lastAt:50});s.life.album.push({...card,id:'second-card',memoryId:'old-alias',at:50});s.life.framed='second-card';
 const restored=restoreState(JSON.parse(JSON.stringify(s)),100);assert.equal(restored.memory.records.length,1);assert.match(restored.memory.records[0].text,/Mondgarten/);assert.equal(restored.life.album.length,1);assert.equal(restored.life.framed,'second-card');assert.equal(restored.life.album[0].memoryId,restored.memory.records[0].id);assert.deepEqual(restoreState(restored,100).memory,restored.memory);
});

test('Deleting a note and removing an album picture are independent and forgotten notes leave automatic AI context',()=>{
 const s=rememberUser(createState(0),'Merke dir, mein Geheimprojekt heißt Wolkenbeet.',10),r=s.memory.records[0];s.life.framed=s.life.album[0].id;
 const noNote=forgetMemory(s,r.id,20);assert.equal(noNote.memory.records.length,0);assert.equal(noNote.life.album.length,1);assert.equal(noNote.life.framed,s.life.framed);assert.doesNotMatch(persona(noNote),/Wolkenbeet/);
 const noPicture=forgetAlbum(s,s.life.album[0].id);assert.equal(noPicture.life.album.length,0);assert.equal(noPicture.life.framed,null);assert.equal(noPicture.memory.records.length,1);assert.match(persona(noPicture),/Wolkenbeet/);
 assert.equal(rememberUser(s,'Vergiss bitte alles.',30).life.album.length,0);assert.equal(rememberUser(s,'Vergiss bitte alles.',30).memory.records.length,0);
});

test('A deleted automatic note does not immediately return on the next glance, but explicit notes can be relearned',()=>{
 const observed=observeScene(createState(0),scene,'app.one',1000).state,deleted=forgetMemory(observed,observed.memory.records[0].id,2000);
 const again=observeScene(deleted,scene,'app.one',30_000).state;assert.equal(again.memory.records.length,0);assert.equal(Object.keys(again.memory.dismissed??{}).length,1);assert.equal(observeScene(again,scene,'app.one',86403000).state.memory.records.length,1);
 const personal=rememberUser(createState(0),'Merke dir, ich mag Tee.',10),forgotten=forgetMemory(personal,personal.memory.records[0].id,20);assert.equal(rememberUser(forgotten,'Merke dir, ich mag Tee.',30).memory.records.length,1);
});

test('Memory is enabled on migration and settings updates, while screen observation keeps its independent switch',()=>{
 const s=createState(0);s.settings.memoryEnabled=false;const next=restoreState(s,100);assert.equal(next.settings.memoryEnabled,true);assert.equal(sanitizeSettings({memoryEnabled:false}).memoryEnabled,true);assert.equal(next.settings.screenEnabled,false);assert.equal(next.settings.aiEnabled,false);
});

test('Automatic shared notes cannot evict explicit personal preferences from the bounded memory',()=>{
 let m=emptyMemory();for(let i=0;i<12;i++)m=remember(m,'preference','Persönlicher Gedanke '+i,i*60_000);for(let i=0;i<80;i++)m=remember(m,'shared','Automatischer Moment '+i,1000000+i*60_000);assert.equal(m.records.length,48);assert.equal(m.records.filter(r=>r.kind==='preference').length,12);
});

test('Repeated daily album cards coalesce, preserving their frame, first date and latest date',()=>{
 const album=Array.from({length:100},(_,i)=>({id:'card-'+i,kind:'weather' as const,title:'Regen für zwei',caption:'Den Regen gemeinsam angeschaut.',at:i*1000,count:1}));const life=restoreLife({album,framed:'card-17'},100000);assert.equal(life.album.length,1);assert.equal(life.album[0].count,100);assert.equal(life.album[0].at,0);assert.equal(life.album[0].lastAt,99000);assert.equal(life.framed,'card-17');
 const bounded=restoreLife({album:album.map((a,i)=>({...a,title:'Moment '+i}))},100000);assert.equal(bounded.album.length,24);
});

test('New best scores replace their own game card and keep the captured score and appearance after reopening',()=>{
 let s=createState(1000);s.settings.palette='mint';s.settings.hat='cap';s=albumEntry(s,'flight','Erster Flug','12 Punkte im Flugzeug.',1000,undefined,{game:'flight',score:12,family:'best:flight'});const id=s.life.album[0].id;s=albumEntry(s,'flight','Neuer Rekord','42 Punkte im Flugzeug.',2000,undefined,{game:'flight',score:42,record:true,family:'best:flight'});assert.equal(s.life.album.length,1);assert.equal(s.life.album[0].id,id);assert.equal(s.life.album[0].art!.score,42);
 const snapshot=structuredClone(s.life.album[0].art);s.settings.palette='peach';s.settings.hat='beret';assert.deepEqual(restoreState(s,3000).life.album[0].art,snapshot);assert.equal(snapshot!.look.palette,'mint');
});

test('Illustrated memories are deterministic, detailed, varied and never keep image buffers in the saved art facts',()=>{
 const base=createState(1000),cards:AlbumEntry[]=[];for(const[kind,details]of [['meal',{dish:'pancake',activity:'cook'}],['weather',{zone:'garden'}],['rabbit',{activity:'brush'}],['flight',{game:'flight',score:42,record:true}],['project',{activity:'note'}],['game',{activity:'fetch',toy:'frisbee'}]]as const){const s=albumEntry(base,kind,kind,kind==='weather'?'Regen im Garten.':'Ein tatsächlicher Moment.',1000,undefined,details);cards.push(s.life.album[0]);}
 const images=cards.map(albumPicture);assert.equal(new Set(images.map(g=>JSON.stringify(g))).size,cards.length);for(const image of images){assert.equal(image.length,ALBUM_HEIGHT);assert.ok(image.every(r=>r.length===ALBUM_WIDTH));assert.ok(new Set(image.flat()).size>25);}assert.deepEqual(albumPicture(cards[3]),images[3]);assert.ok(JSON.stringify(cards.map(c=>c.art)).length<12000);assert.ok(!JSON.stringify(cards.map(c=>c.art)).includes('base64'));
});

test('Captured house items, wardrobe and weather facts are sanitized and are stable after save migration',()=>{
 const s=createState(1000);s.settings.hat='cowboy';s.room.inside=true;s.room.zone='garden';Object.assign(s.settings,{weatherEnabled:true,weatherPlace:'Test',weatherLatitude:52.5,weatherLongitude:13.4});s.weather=wet;
 const next=albumEntry(s,'home','Garten eingerichtet','Vier Dinge haben ihren Platz.',1000,undefined,{activity:'arrange',zone:'garden'}),art=next.life.album[0].art!;assert.equal(art.look.outfit,'raincoat');assert.equal(art.look.hat,'cowboy');assert.equal(art.pieces!.length,4);assert.equal(art.weather!.code,65);assert.deepEqual(restoreAlbumArt(art),art);assert.deepEqual(restoreState(next,1100).life.album[0].art,art);
 const bad=restoreAlbumArt({...art,seed:Infinity,look:{palette:'execute',hat:'shell',outfit:'bad',stage:1000},pieces:Array(99).fill({kind:'shell',variant:999})})!;assert.equal(bad.seed,0);assert.equal(bad.look.palette,'biscuit');assert.equal(bad.look.stage,5);assert.equal(bad.pieces!.length,0);
});

test('Personal notes preserve signed numbers and do not merge opposite facts',()=>{let s=rememberUser(createState(0),'Merke dir, mein Budget ist -50 Euro.',10);s=rememberUser(s,'Merke dir, mein Budget ist +50 Euro.',20);assert.equal(s.memory.records.length,2);});

test('Distinct comparison operators in explicit facts are not erased by duplicate grouping',()=>{let m=remember(emptyMemory(),'preference','Budget <= 50 Euro.',10);m=remember(m,'preference','Budget >= 50 Euro.',20);assert.equal(m.records.length,2);});

test('An explicit numerical range survives equally in its note and personal album caption',()=>{const s=rememberUser(createState(0),'Merke dir, mein Budget liegt >= 30 und <= 50 Euro.',10);assert.match(s.memory.records[0].text,/>= 30 und <= 50/);assert.match(s.life.album[0].caption,/>= 30 und <= 50/);});
