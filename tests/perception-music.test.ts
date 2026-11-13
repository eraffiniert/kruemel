import test from 'node:test';
import assert from 'node:assert/strict';
import { groundScene, groundedComment, statusEvidence } from '../src/core/visual-evidence.ts';
import { createState, restoreState, sanitizeSettings } from '../src/core/state.ts';
import { memoryPrompt, observeScene, rememberUser, remember } from '../src/core/memory.ts';
import { StoryDirector } from '../src/core/stories.ts';
import { emptyMusic, musicBeat, parseMusicFrame } from '../src/core/music.ts';
import { characterGrid, FOOT_BASELINE, HATS } from '../src/shared/art.ts';
import { lookingGrid } from '../src/shared/looking.ts';
import { magnifierGrid, sunglassesGrid } from '../src/shared/accessories.ts';
import type { ScreenScene, LookDirection } from '../src/shared/types.ts';
import { OllamaClient, MODELS, TEXT_MODEL } from '../src/services/ollama.ts';
const scene:ScreenScene={category:'coding',subject:'error',description:'Fehler im Editor.',focus:{x:300,y:400,label:'Fehler'},confidence:.95,emotion:'puzzled',intent:'approach',comment:'Da sehe ich Fehler.'};
const evidence=(text:string,confidence=.99)=>({checked:true,lines:[{text,confidence,box:{x:.1,y:.25,width:.4,height:.05}}]});

test('Readable diagnostics, not syntax colours, JSON fields, tutorials or zero-failure summaries, ground screen error claims',()=>{
 for(const text of['BUILD FAILED','TypeError: Cannot read properties of undefined','error TS2304: Cannot find name Widget','Fehler: Die Verbindung wurde unterbrochen'])assert.ok(statusEvidence(evidence(text),'error'),text);
 for(const text of['Ein wissenschaftliches Dokument','const error = null;','"error": null','Keine Fehler gefunden','0 tests failed, 15 passed','Example: TypeError: sample message','console.error("oops")','Wenn Fehler: bitte neu starten'])assert.equal(statusEvidence(evidence(text),'error'),null,text);
 assert.equal(statusEvidence(evidence('BUILD FAILED',.2),'error'),null);assert.ok(statusEvidence(evidence('BUILD FAILED',.5),'error'));assert.equal(statusEvidence({checked:false,lines:evidence('BUILD FAILED').lines},'error'),null);
 assert.ok(statusEvidence(evidence('BUILD SUCCESSFUL'),'success'));assert.equal(statusEvidence(evidence('BUILD SUCCESSFUL'),'error'),null);
 const confirmed=groundScene(scene,evidence('BUILD FAILED'));assert.equal(confirmed.statusEvidence,'error');assert.ok(Math.abs(confirmed.focus.x-300)<.01);assert.ok(Math.abs(confirmed.focus.y-275)<.01);
 for(const e of[undefined,evidence(''),evidence('no errors'),{checked:false,lines:[]}]){const safe=groundScene(scene,e);assert.equal(safe.subject,'code');assert.equal(safe.statusEvidence,undefined);assert.ok(!/fehler|error/i.test(safe.description+safe.focus.label+safe.comment));assert.deepEqual(new StoryDirector().observe(safe,'editor',1,createState(),Date.now()),[]);}
});
test('A model cannot smuggle an unverified error into its caption or dialogue while classifying an ordinary document',()=>{
 const normal=groundScene({...scene,category:'document',subject:'text',description:'Eine Fehlermeldung im Dokument.'});assert.equal(normal.subject,'text');assert.ok(!/fehler/i.test(normal.description));
 assert.equal(groundScene({...scene,category:'document'}, {...evidence('BUILD FAILED'),textKind:'document',referenceContext:true}).subject,'text','Tutorial examples cannot establish a broken reader program');
 assert.equal(groundScene({...scene,category:'document',subject:'text'},evidence('BUILD FAILED',.5)).subject,'error','Readable diagnostics correct the small image model even when it mislabels a terminal');
 assert.equal(groundScene({...scene,subject:'nature'}, {checked:true,lines:[],textKind:'document'}).subject,'text','A text document does not become imaginary plants');
 for(const s of['Ich sehe Fehler im Programm.','Da ist ein Syntaxerror.','Dieser Bug ist gemein.','Dein Programm ist kaputt.'])assert.equal(groundedComment(s), '');
 assert.equal(groundedComment('Eine lesbare Fehlermeldung.',true),'Eine lesbare Fehlermeldung.');assert.equal(groundedComment('Ganz schön viel zu lesen. Soll ich mitblättern?'),'Ganz schön viel zu lesen. Soll ich mitblättern?');
 assert.equal(groundedComment('Meine Tanzfehler sind Teil der Choreografie.'),'Meine Tanzfehler sind Teil der Choreografie.');assert.equal(groundedComment('Kleine Fehler, großer Spaß beim Wolkenhüpfer.'),'Kleine Fehler, großer Spaß beim Wolkenhüpfer.');
});
test('Unverified past fault guesses cannot become current error memories, a detective plan or a solved-case transition',()=>{
 let s=rememberUser(createState(0),'Merke dir, mein Projekt heißt Mondgarten.',1000);s={...s,memory:remember(s.memory,'observation','Gemeinsam entdeckt: Fehlersuche.',2000,{subject:'error',bundle:'editor'})};
 assert.ok(!memoryPrompt(s).includes('Fehlersuche'));assert.ok(memoryPrompt(s).includes('Mondgarten'));
 const unproven=observeScene(s,scene,'editor',3000);assert.ok(!unproven.state.memory.records.at(-1)?.statusVerified);assert.equal(unproven.state.memory.records.at(-1)?.subject,'code');assert.deepEqual(new StoryDirector().observe(scene,'editor',1,s,300000),[]);
 const success=groundScene({...scene,subject:'success'},evidence('BUILD SUCCESSFUL'));
 assert.equal(observeScene(s,success,'editor',60000).transition,'');
 s=observeScene(s,groundScene(scene,evidence('BUILD FAILED')),'editor',4000).state;const done=observeScene(s,success,'editor',60000);assert.match(done.transition,/Fortschritt/);assert.equal(done.state.memory.records.at(-1)?.statusVerified,true);
 const restored=restoreState(done.state,70000);assert.deepEqual(restored.memory,done.state.memory);assert.ok(restored.memory.records.some(m=>m.text.includes('Mondgarten')));
 const director=new StoryDirector();director.observe(groundScene(scene,evidence('BUILD FAILED')),'editor',1,s,300000);assert.deepEqual(director.observe({...scene,subject:'code',statusEvidence:undefined},'editor',1,s,310000),['story:stop']);assert.equal(director.current,null);
});
test('Music is optional, persistent and synchronized to fresh measured beats; silence, stale events and user activity stop dancing',()=>{
 assert.equal(createState().settings.musicDance,false);const settings=sanitizeSettings({musicDance:true});assert.equal(settings.musicDance,true);assert.equal(restoreState({...createState(),settings}).settings.musicDance,true);
 const frame={...emptyMusic('playing'),at:10000,beatAt:10000,confidence:.9,energy:.6,period:600};assert.equal(musicBeat(frame,true,true,10150)?.phase,.25);assert.equal(musicBeat(frame,true,true,10600)?.phase,0);
 for(const [enabled,available]of[[false,true],[true,false]])assert.equal(musicBeat(frame,enabled,available,10100),null);
 assert.equal(musicBeat({...frame,phase:'listening'},true,true,10100),null);assert.equal(musicBeat(frame,true,true,13000),null);assert.equal(musicBeat({...frame,confidence:.3},true,true,10100),null);assert.equal(parseMusicFrame({...frame,period:NaN}),null);
});

test('A visual chat question repairs an invented program fault with the same resident language model',async()=>{
 const original=globalThis.fetch,models:string[]=[];let calls=0;
 globalThis.fetch=async(url,init)=>{const response=(v:unknown)=>new Response(JSON.stringify(v));if(String(url).endsWith('/api/version'))return response({version:'test'});if(String(url).endsWith('/api/tags'))return response({models:MODELS.map(name=>({name}))});const body=JSON.parse(String(init?.body));models.push(body.model);calls++;return response({message:{content:calls===1?'Ich sehe Fehler in deinem Programm.':'Ich schaue mir gerade deinen Text an.'}});};
 const c=new OllamaClient({executable:'unused',models:'unused',data:'unused',status(){}});
 try{const reply=await c.chat('Was siehst du gerade auf dem Bildschirm?',createState(),'Ein geöffnetes Dokument mit Text.');assert.equal(reply,'Ich schaue mir gerade deinen Text an.');assert.equal(calls,2);assert.ok(models.every(m=>m===TEXT_MODEL));}finally{c.close();globalThis.fetch=original;}
});
test('The hand-held magnifier follows all body views without touching the crown or moving a foot; sunglasses retain the chosen hat',()=>{
 for(let stage=0;stage<6;stage++)for(const direction of['front','quarter','side','back']as LookDirection[])for(let frame=0;frame<8;frame++){
  const a={palette:'biscuit' as const,hat:'detective' as const,stage},base=lookingGrid('look',frame,a,direction),g=magnifierGrid(base,direction,frame,a);
  assert.deepEqual(g.slice(0,18),base.slice(0,18));assert.equal(g.reduce((y,r,i)=>r.some(Boolean)?i:y,-1),FOOT_BASELINE-1);assert.notDeepEqual(g,base);
 }
 for(const hat of HATS){const base=characterGrid('dance',0,{palette:'mint',hat:hat.id,stage:2}),g=sunglassesGrid(base,'front');assert.deepEqual(g.slice(0,23),base.slice(0,23));assert.deepEqual(g.slice(28),base.slice(28));assert.notDeepEqual(g,base);}
});
