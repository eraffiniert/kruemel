import test from 'node:test';
import assert from 'node:assert/strict';
import { Awareness, type AwarenessHost } from '../src/services/awareness.ts';
import type { OllamaClient } from '../src/services/ollama.ts';
import { createState, say } from '../src/core/state.ts';
import type { Attention, ScreenScene, World } from '../src/shared/types.ts';

function fixture() {
  let state = createState(Date.now() - 100_000); state.settings = { ...state.settings, aiEnabled: true, screenEnabled: true, screenMode: 'desktop', allowedApps: [], dayNight: false };
  let flags: {locked:boolean;suspended:boolean;permission:boolean;occupied?:boolean} = { locked: false, suspended: false, permission: true }, captures = 0, descriptions = 0, remarks = 0, current: { id: number; pid: number; bundle: string; app: string; frame: { x: number; y: number; width: number; height: number } } | null;
  const target = { id: 7, pid: 100, bundle: 'test.editor', app: 'Editor', frame: { x: 200, y: 150, width: 600, height: 500 } }; current = target;
  const observed: (Attention | null)[] = [],intents:string[]=[];
  const scene: ScreenScene = { category: 'coding', subject: 'code', description: 'Source code', focus: { x: 500, y: 300, label: 'Code' }, confidence: .9, emotion: 'curious', intent: 'approach', comment: 'Ich zähle die Klammern.' };
  const fingerprint = btoa(String.fromCharCode(...Array(256).fill(120)));
  const dock = { id: 'dock', kind: 'dock' as const, x: 0, right: 1000, y: 700 };
  const world: World = { bounds: { x: 0, y: 30, width: 1000, height: 770 }, workArea: { x: 0, y: 30, width: 1000, height: 700 }, scaleFactor: 2, dock, surfaces: [dock], house: { x: 800, y: 700, surfaceId: 'dock' }, dockSource: 'window', permissions: { accessibility: false, capture: true }, nativeAvailable: true, timestamp: 0 };
  let capture = async () => ({ image: 'OWN TEST FIXTURE', fingerprint, bundle: 'test.editor' });
  const ai = { describe: async () => { descriptions++; return { context: scene, latency: 10 }; }, remark: async () => { remarks++; return { reply: `Ich habe einen frischen Gedanken ${remarks}.`, emotion: 'curious', intent: 'watch' }; }, cancelVision() {}, cancel() {}, chat: async () => 'Hallo!' } as unknown as OllamaClient;
  const host: AwarenessHost = { state: () => state, world: () => world, activity: () => ({ mode: 'idle', pose: 'idle', surfaceId: 'dock', x: 400, y: 700, insideHouse: false }), flags: () => flags,
    target: () => current, currentWindow: () => current, capture: async () => { captures++; return capture(); }, commit: next => { state = next; }, attention: a => observed.push(a), intent: value => intents.push(value), status: () => {} };
  const awareness = new Awareness(ai, host);
  return { awareness, ai, target, observed, scene,intents, get state() { return state; }, set state(v) { state = v; }, set flags(v: typeof flags) { flags = v; }, set current(v: typeof current) { current = v; }, set capture(v: typeof capture) { capture = v; }, get counts() { return { captures, descriptions, remarks }; } };
}
test('Awareness obeys opt-ins, screen lock and a live matching application before any capture', async () => {
  const f = fixture(); f.flags = { locked: true, suspended: false, permission: true }; await f.awareness.scan(true); assert.equal(f.counts.captures, 0);
  f.flags = { locked: false, suspended: false, permission: true }; f.state.settings.excludedApps = ['test.editor']; await f.awareness.scan(true); assert.equal(f.counts.captures, 0);
  f.state.settings.excludedApps = []; f.current = { ...f.target, bundle: 'unapproved.app' }; await f.awareness.scan(true, null, f.target); assert.equal(f.counts.captures, 0);
});
test('Revoking an app while its screenshot is pending prevents that image reaching the model', async () => {
  const f = fixture(); let release!: (value: { image: string; fingerprint: string; bundle: string }) => void;
  const pending = new Promise<{ image: string; fingerprint: string; bundle: string }>(resolve => { release = resolve; }); f.capture = () => pending;
  const request = f.awareness.scan(true); await Promise.resolve();
  f.state.settings.excludedApps = ['test.editor']; release({ image: 'OWN TEST FIXTURE', fingerprint: 'x', bundle: 'test.editor' }); await request;
  assert.equal(f.counts.descriptions, 0); assert.equal(f.state.memory.records.length, 0);
});
test('Unchanged windows reuse visual context while allowing fresh model comments at the configured interval', async () => {
  const f = fixture(); await f.awareness.scan(true); assert.equal(f.counts.descriptions, 1); assert.equal(f.state.reaction?.source, 'model');
  f.state = { ...f.state, reaction: null, lastSpokeAt: Date.now() - 200_000 };
  await f.awareness.scan(); assert.equal(f.counts.descriptions, 1);
  f.awareness.tick(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.counts.remarks, 1); assert.match(f.state.reaction!.text, /frischen Gedanken/);
  assert.ok(f.observed.some(a => a?.point.x === 500 && a?.point.y === 270));
});
test('A selected crop cannot poison the next full-window cache comparison', async () => {
  const f = fixture(); await f.awareness.scan(true, { x: .2, y: .1, width: .3, height: .4 });
  await f.awareness.scan(); assert.equal(f.counts.descriptions, 2);
});

test('Uncertain screen recognition keeps the model’s cautious words without substituting scripted speech',async()=>{
  const f=fixture();f.scene.confidence=.2;f.scene.comment='Da möchte ich lieber noch genauer hinschauen.';await f.awareness.scan(true);
  assert.equal(f.state.reaction?.source,'model');assert.equal(f.state.reaction?.text,f.scene.comment);assert.equal(f.intents.length,0);
});

test('A changed readable heading invalidates the picture cache even when its tiny grayscale fingerprint is identical',async()=>{
 const f=fixture();let text='Ein wissenschaftliches Dokument';f.capture=async()=>({image:'OWN TEST FIXTURE',fingerprint:btoa(String.fromCharCode(...Array(256).fill(120))),bundle:'test.editor',textEvidence:{checked:true,lines:[],preview:text,textKind:'document'}});
 await f.awareness.scan();assert.equal(f.counts.descriptions,1);await f.awareness.scan();assert.equal(f.counts.descriptions,1);text='Ein neues Dokument mit einem anderen Thema';await f.awareness.scan();assert.equal(f.counts.descriptions,2);
});

test('A multi-step detective story takes precedence over a generic model rest intent',async()=>{
  const f=fixture();f.scene.subject='error';f.scene.statusEvidence='error';f.scene.intent='rest';f.capture=async()=>({image:'OWN TEST FIXTURE',fingerprint:btoa(String.fromCharCode(...Array(256).fill(120))),bundle:'test.editor',textEvidence:{checked:true,lines:[{text:'BUILD FAILED',confidence:.99,box:{x:.1,y:.2,width:.5,height:.1}}]}});await f.awareness.scan(true);
  assert.deepEqual(f.intents,['story:detective:7']);assert.ok(f.state.memory.records.some(a=>a.kind==='observation'&&a.subject==='error'));
});

test('An error fixed while the model thinks is rechecked before speech, a detective action or a durable fault memory',async()=>{
 const f=fixture();f.scene.subject='error';f.scene.statusEvidence='error';f.scene.comment='Da ist eine Fehlermeldung.';await f.awareness.scan(true);
 assert.equal(f.counts.captures,2);assert.ok(!f.intents.some(i=>i.includes('detective')));assert.ok(!f.state.memory.records.some(m=>m.subject==='error'));assert.equal(f.state.reaction,null);
});

test('A manual look after changing privacy settings survives the next notice of the same window', async () => {
  const f = fixture(); let release!: (value: { image: string; fingerprint: string; bundle: string }) => void;
  f.capture = () => new Promise(resolve => { release = resolve; });
  f.awareness.invalidate(); const request = f.awareness.scan(true); await Promise.resolve();
  f.awareness.notice(f.target);
  release({ image: 'OWN TEST FIXTURE', fingerprint: 'x', bundle: 'test.editor' }); await request;
  assert.equal(f.counts.descriptions, 1);
  assert.equal(f.observed.at(-1)?.fromModel, true);
});

test('An enabled but failing model does not pretend a scripted fallback was individualized',async()=>{
  const f=fixture();f.ai.remark=async()=>{throw new Error('Fixture failure');};
  await f.awareness.remark('Our own test interaction','SCRIPTED FALLBACK','play');
  assert.equal(f.state.reaction,null);assert.equal(f.state.history.length,0);
});

test('Individualized care requests keep their interaction kind and actionable wish',async()=>{
  const f=fixture(),r=say(f.state,'wish','An unspoken template',Date.now(),{wish:'food'}).reaction!;
  f.awareness.personalize(r);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.counts.remarks,1);assert.equal(f.state.reaction?.kind,'wish');assert.equal(f.state.reaction?.wish,'food');assert.equal(f.state.reaction?.source,'model');assert.notEqual(f.state.reaction?.text,r.text);
});

test('Repeated care during a chat coalesces and waits rather than interrupting the user conversation',async()=>{
  const f=fixture();let release!:(value:string)=>void;f.ai.chat=()=>new Promise(resolve=>{release=resolve;});
  const chat=f.awareness.chat('Our own chat fixture');await Promise.resolve();
  f.awareness.personalize(say(f.state,'pet','First stroke',Date.now()).reaction!);
  f.awareness.personalize(say(f.state,'pet','Second stroke',Date.now()+1).reaction!);
  assert.equal(f.counts.remarks,0);release('A model reply');await chat;f.awareness.tick();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.counts.remarks,1);assert.equal(f.state.reaction?.kind,'pet');assert.equal(f.state.reaction?.source,'model');
});

test('A pet inside a game does not start screen inference, but direct care can still use its model',async()=>{
  const f=fixture();f.flags={locked:false,suspended:false,permission:true,occupied:true};f.awareness.tick();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.counts.captures,0);assert.equal(f.counts.remarks,0);
  f.awareness.personalize(say(f.state,'comfort','A caring moment',Date.now()).reaction!);await new Promise(resolve=>setImmediate(resolve));assert.equal(f.counts.remarks,1);
});
