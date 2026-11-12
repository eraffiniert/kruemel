import test from 'node:test';
import assert from 'node:assert/strict';
import { OllamaClient, MODEL } from '../src/services/ollama.ts';
import { createState } from '../src/core/state.ts';
const response = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
const options = { executable: '/not-used', models: '/not-used', data: '/not-used', status: () => {} };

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
    releaseTags(response({ models: [{ name: MODEL }] }));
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
    await seen; client.disable(); release(response({ models: [{ name: MODEL }] }));
    assert.equal((await request).name, 'AbortError'); assert.equal(calls, 0);
  } finally { client.close(); globalThis.fetch = original; }
});
test('A failed local backend can be prepared again instead of remaining falsely ready', async () => {
  const original = globalThis.fetch;
  let versions = 0, fail = true;
  globalThis.fetch = async url => {
    if (String(url).endsWith('/api/version')) { versions++; return response({ version: 'test' }); }
    if (String(url).endsWith('/api/tags')) return response({ models: [{ name: MODEL }] });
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
