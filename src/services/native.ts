import { EventEmitter } from 'node:events';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import type { NativeFrame } from '../shared/types.ts';
import { parseMusicFrame } from '../core/music.ts';

export class NativeBridge extends EventEmitter {
  child: ChildProcessWithoutNullStreams | null = null;
  frame: NativeFrame | null = null;
  private pending = new Map<string, { resolve(value: Record<string, unknown>): void; reject(error: Error): void; timeout: ReturnType<typeof setTimeout> }>();
  start(executable: string) {
    this.child = spawn(executable, [], { stdio: 'pipe' });
    let buffer = '';
    this.child.stdout.setEncoding('utf8');
    this.child.stdout.on('data', (data: string) => {
      buffer += data;
      if (buffer.length > 4_000_000) { buffer = ''; return; }
      let newline: number;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newline); buffer = buffer.slice(newline + 1);
        try {
          const value = JSON.parse(line) as Record<string, unknown>;
          if (value.type === 'world' && value.frame && typeof value.frame === 'object') {
            const frame = value.frame as NativeFrame;
            if (!Array.isArray(frame.windows) || !Array.isArray(frame.screens) || !frame.permissions) continue;
            this.frame = frame; this.emit('world', frame);
          } else if(value.type==='layout-invalidated'){this.emit('layout-invalidated');
          } else if(value.type==='music'){const frame=parseMusicFrame(value.frame);if(frame)this.emit('music',frame);
          } else if (value.type === 'response' && typeof value.id === 'string') {
            const pending = this.pending.get(value.id);
            if (pending) { clearTimeout(pending.timeout); this.pending.delete(value.id); pending.resolve(value); }
          }
        } catch { /* A partial or invalid diagnostic line is never a command. */ }
      }
    });
    this.child.stderr.on('data', () => {});
    this.child.on('error', error => this.emit('unavailable', error.message));
    this.child.on('exit', () => {
      for (const request of this.pending.values()) { clearTimeout(request.timeout); request.reject(new Error('Der macOS-Helfer wurde beendet.')); }
      this.pending.clear(); this.frame = null; this.emit('unavailable', 'Die Fenstererkennung ist gerade nicht verfügbar.');
    });
  }
  request(command: string, parameters: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    if (!this.child || this.child.killed || !this.child.stdin.writable) return Promise.reject(new Error('Der macOS-Helfer läuft nicht.'));
    const id = randomUUID();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { this.pending.delete(id); reject(new Error('Die macOS-Anfrage hat zu lange gebraucht.')); }, command==='location'?25_000:['capture','capture-display','music'].includes(command) ? 20_000 : 5000);
      this.pending.set(id, { resolve, reject, timeout });
      this.child!.stdin.write(`${JSON.stringify({ ...parameters, id, command })}\n`);
    });
  }
  close() { this.child?.stdin.end(); this.child?.kill(); }
}
