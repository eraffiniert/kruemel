import test from 'node:test';
import assert from 'node:assert/strict';
import { OllamaClient, MODEL, TEXT_MODEL, MODELS } from '../src/services/ollama.ts';
import { createState } from '../src/core/state.ts';
import { forgetMemory, rememberUser } from '../src/core/memory.ts';
const response = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
const options = { executable: '/not-used', models: '/not-used', data: '/not-used', status: () => {} };

test('A failed preload leaves no busy operation blocking memory release during rest', async () => {
  const original=globalThis.fetch;let releases=0;
  globalThis.fetch=async(url,init)=>{
    if(String(url).endsWith('/api/version'))return response({version:'test'});
    if(String(url).endsWith('/api/tags'))return response({models:MODELS.map(name=>({name}))});
    const body=JSON.parse(String(init?.body));if(body.keep_alive===0){releases++;return response({done:true});}
    return response({error:'preload interrupted'},500);
  };
  const client=new OllamaClient({...options,preload:true});
  try{await assert.rejects(client.describe('own-fixture',createState()));await client.rest();assert.equal(releases,1);}finally{client.close();globalThis.fetch=original;}
});

test('Cancelling during the vision-to-speech switch finishes shared weight cleanup before a new chat', async () => {
  const original = globalThis.fetch;
  let release!: () => void, unloading!: () => void;
  const waiting = new Promise<void>(resolve => { release = resolve; }), seen = new Promise<void>(resolve => { unloading = resolve; });
  let loaded: string | null = null;
  const chats: string[] = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).endsWith('/api/version')) return response({ version: 'test' });
    if (String(url).endsWith('/api/tags')) return response({ models: MODELS.map(name => ({ name })) });
    const body = JSON.parse(String(init?.body));
    if (body.keep_alive === 0) {
      unloading(); await waiting;
      assert.ok(!init?.signal?.aborted, 'A cancelled inference must not abort shared unloading');
      loaded = null; return response({ done: true });
    }
    assert.ok(!loaded || loaded === body.model); loaded = body.model; chats.push(body.model);
    return response({ message: { content: body.model === MODEL ? JSON.stringify({ category: 'coding', subject: 'error', description: 'Eine Fehlermeldung.', focus: { x: 400, y: 300, label: 'Fehler' }, confidence: .9 }) : 'Ich bin wieder da.' } });
  };
  const client = new OllamaClient(options);
  try {
    const look = client.describe('own-fixture', createState()).catch(error => error);
    await seen; client.cancel();
    const chat = client.chat('Hallo!', createState(), '');
    release();
    assert.equal((await look).name, 'AbortError');
    assert.equal(await chat, 'Ich bin wieder da.');
    assert.deepEqual(chats, [MODEL, TEXT_MODEL]);
  } finally { client.close(); globalThis.fetch = original; }
});

test('A cancelled image request waiting for model startup cannot displace a later chat', async () => {
  const original = globalThis.fetch;
  let releaseTags!: (value: Response) => void, tagsRequested!: () => void;
  const tagPromise = new Promise<Response>(resolve => { releaseTags = resolve; });
  const seenTags = new Promise<void>(resolve => { tagsRequested = resolve; });
  const chatBodies: Record<string, any>[] = [];
  globalThis.fetch = async (url, init) => {
    const route = String(url);
    if (route.endsWith('/api/version')) return response({ version: 'test' });
    if (route.endsWith('/api/tags')) { tagsRequested(); return tagPromise; }
    if (route.endsWith('/api/chat')) { chatBodies.push(JSON.parse(String(init?.body))); return response({ message: { content: '{"reply":"Howdy, Partner!"}' } }); }
    throw new Error('Unexpected request');
  };
  const client = new OllamaClient(options);
  try {
    const oldImage = client.describe('own-fixture', createState()).catch(error => error);
    await seenTags; client.cancel();
    const chat = client.chat('Hallo!', createState(), '');
    releaseTags(response({ models: MODELS.map(name=>({name})) }));
    assert.equal((await oldImage).name, 'AbortError');
    assert.equal(await chat, 'Howdy, Partner!'); assert.equal(chatBodies.length, 1);
    assert.ok(chatBodies[0].messages.every((message: Record<string, unknown>) => !('images' in message)));
  } finally { client.close(); globalThis.fetch = original; }
});
test('Switching AI off during preparation never sends a later image to inference', async () => {
  const original = globalThis.fetch;
  let release!: (value: Response) => void, ready!: () => void, calls = 0;
  const waiting = new Promise<Response>(resolve => { release = resolve; }), seen = new Promise<void>(resolve => { ready = resolve; });
  globalThis.fetch = async url => {
    if (String(url).endsWith('/api/version')) return response({ version: 'test' });
    if (String(url).endsWith('/api/tags')) { ready(); return waiting; }
    calls++; return response({});
  };
  const client = new OllamaClient(options);
  try {
    const request = client.describe('own-fixture', createState()).catch(error => error);
    await seen; client.disable(); release(response({ models: MODELS.map(name=>({name})) }));
    assert.equal((await request).name, 'AbortError'); assert.equal(calls, 0);
  } finally { client.close(); globalThis.fetch = original; }
});
test('A failed local backend can be prepared again instead of remaining falsely ready', async () => {
  const original = globalThis.fetch;
  let versions = 0, fail = true;
  globalThis.fetch = async url => {
    if (String(url).endsWith('/api/version')) { versions++; return response({ version: 'test' }); }
    if (String(url).endsWith('/api/tags')) return response({ models: MODELS.map(name=>({name})) });
    if (fail) return response({ error: 'temporary' }, 500);
    return response({ message: { content: '{"reply":"Wieder da. Und hungrig."}' } });
  };
  const client = new OllamaClient(options);
  try {
    await assert.rejects(client.chat('Hallo!', createState(), ''), /noch einmal versuchen/);
    fail = false; assert.equal(await client.chat('Hallo!', createState(), ''), 'Wieder da. Und hungrig.');
    assert.equal(versions, 2);
  } finally { client.close(); globalThis.fetch = original; }
});
test('Disabling AI while checking an absent model cannot start a download afterwards', async () => {
  const original = globalThis.fetch;
  let release!: (value: Response) => void, ready!: () => void, pulls = 0;
  const waiting = new Promise<Response>(resolve => { release = resolve; }), seen = new Promise<void>(resolve => { ready = resolve; });
  globalThis.fetch = async url => {
    if (String(url).endsWith('/api/version')) return response({ version: 'test' });
    if (String(url).endsWith('/api/tags')) { ready(); return waiting; }
    pulls++; return response({});
  };
  const client = new OllamaClient(options);
  try {
    const preparation = client.prepare().catch(error => error);
    await seen; client.disable(); release(response({ models: [] }));
    assert.equal((await preparation).name, 'AbortError'); assert.equal(pulls, 0);
  } finally { client.close(); globalThis.fetch = original; }
});
test('A new session can warm up after disabling an older in-flight preload without stale status taking over', async () => {
  const original = globalThis.fetch; let release!: (value: Response) => void, ready!: () => void, warms = 0;
  const oldWarm = new Promise<Response>(resolve => { release = resolve; }), seen = new Promise<void>(resolve => { ready = resolve; });
  const statuses: string[] = [];
  globalThis.fetch = async url => {
    if (String(url).endsWith('/api/version')) return response({ version: 'test' });
    if (String(url).endsWith('/api/tags')) return response({ models: MODELS.map(name=>({name})) });
    if (String(url).endsWith('/api/generate')) { warms++; if (warms === 1) { ready(); return oldWarm; } return response({ done: true }); }
    return response({ message: { content: '{"reply":"Ich bin wieder wach."}' } });
  };
  const client = new OllamaClient({ ...options, preload: true, status: value => { if (value.phase) statuses.push(value.phase); } });
  try {
    const first = client.prepare().catch(error => error); await seen; client.disable();
    assert.equal(await client.chat('Hallo!', createState(), ''), 'Ich bin wieder wach.');
    release(response({ done: true })); assert.equal((await first).name, 'AbortError'); assert.equal(statuses.at(-1), 'ready'); assert.equal(warms, 2);
  } finally { client.close(); globalThis.fetch = original; }
});

test('Forgetting also excludes older chat and old comments from future model context', async () => {
  const original = globalThis.fetch; const bodies: string[] = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).endsWith('/api/version')) return response({ version: 'test' });
    if (String(url).endsWith('/api/tags')) return response({ models: MODELS.map(name=>({name})) });
    bodies.push(String(init?.body)); return response({ message: { content: '{"reply":"Das weiß ich gerade nicht mehr.","emotion":"curious","intent":"watch"}' } });
  };
  const client = new OllamaClient(options);
  try {
    let state = rememberUser(createState(0), 'Merke dir, ich arbeite am Himbeerprojekt.', 1);
    state.history = [{ role: 'you', text: 'Ich arbeite am Himbeerprojekt.', at: 1, source: 'model' }, { role: 'pet', text: 'Himbeerprojekt, habe ich mir gemerkt.', at: 2, source: 'model' }];
    state = forgetMemory(state, undefined, 10);
    await client.chat('Was weißt du noch über mich?', state, ''); await client.remark('Sag etwas Neues.', state);
    assert.ok(bodies.every(body => !body.includes('Himbeerprojekt')));
    assert.equal(state.history.length, 2, 'The visible transcript is independent from the new memory boundary');
  } finally { client.close(); globalThis.fetch = original; }
});
