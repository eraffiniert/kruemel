import test from 'node:test';
import assert from 'node:assert/strict';
import { NativeBridge } from '../src/services/native.ts';

test('Display capture gets the same deadline as window capture during macOS capture startup', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const command of ['capture', 'capture-display']) {
    const bridge = new NativeBridge();
    bridge.child = { killed: false, stdin: { writable: true, write() {} } } as unknown as NonNullable<NativeBridge['child']>;
    let settled = false;
    const result = bridge.request(command).catch(error => { settled = true; return error as Error; });
    t.mock.timers.tick(6000); await Promise.resolve();
    assert.equal(settled, false, `${command} must survive the ordinary command deadline`);
    t.mock.timers.tick(14_000);
    assert.match((await result as Error).message, /zu lange/);
  }
});
