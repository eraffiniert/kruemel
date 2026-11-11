import { Application } from 'pixi.js';
import { contains } from '../shared/geometry.ts';
import type { PetState, Pose, World } from '../shared/types.ts';
import { makeHeart, PixelPet } from './sprite.ts';

const bridge = window.kruemel;
let [state, world]: [PetState, World] = await Promise.all([bridge.getState(), bridge.getWorld()]);
const app = new Application();
await app.init({ resizeTo: window, backgroundAlpha: 0, antialias: false, resolution: window.devicePixelRatio || 1, autoDensity: true, roundPixels: true, preference: 'webgl' });
document.body.prepend(app.canvas);
app.canvas.setAttribute('aria-label', 'Krümel: streicheln, ziehen oder per Rechtsklick versorgen');
app.ticker.maxFPS = 30;
const pet = new PixelPet(3);
app.stage.addChild(pet);
const speech = document.querySelector<HTMLDivElement>('#speech')!;
const zzz = document.querySelector<HTMLDivElement>('#zzz')!;
const floor = () => world.workArea.y - world.bounds.y + world.workArea.height - 9;
const left = () => Math.max(48, world.workArea.x - world.bounds.x + 48);
const right = () => Math.min(window.innerWidth - 48, world.workArea.x - world.bounds.x + world.workArea.width - 48);
let x = Math.max(left(), right() - 160), y = floor(), target = x, vy = 0, facing = -1;
let clock = 0, decideAt = 4, lastReport = 0, lastPet = 0, strokeDistance = 0;
let lastPointer = { x: -1, y: -1 };
let press: { x: number; y: number; petX: number; petY: number; pointer: number } | null = null;
let held = false;
const particles: { sprite: ReturnType<typeof makeHeart>; life: number; drift: number }[] = [];
const region = () => ({ x: x - 42, y: y - 78, width: 84, height: 81, held });
const hit = (px: number, py: number) => contains(region(), px, py);

function report() { bridge.reportRegion(region()); }
function heartBurst() {
  for (let i = 0; i < 3; i++) {
    const sprite = makeHeart(); sprite.position.set(x - 20 + i * 20, y - 72 - (i % 2) * 12);
    app.stage.addChild(sprite); particles.push({ sprite, life: 1.7, drift: (i - 1) * 9 });
  }
}
function recall() { x = Math.max(left(), right() - 160); y = floor(); vy = 0; held = false; press = null; target = x; report(); }
bridge.onRecall(recall);
bridge.onWorld(next => { world = next; x = Math.max(left(), Math.min(right(), x)); y = Math.min(y, floor()); target = x; report(); });
bridge.onState(next => {
  const changed = next.reaction && next.reaction.id !== state.reaction?.id;
  state = next;
  if (changed && next.reaction?.kind === 'play' && !held) { vy = -230; target = x; }
  if (changed && next.reaction?.kind === 'pet' && !next.sleeping) heartBurst();
  app.ticker.maxFPS = next.sleeping || next.focused ? 15 : 30;
});

app.canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !hit(event.clientX, event.clientY)) return;
  event.preventDefault();
  press = { x: event.clientX, y: event.clientY, petX: x, petY: y, pointer: event.pointerId };
  app.canvas.setPointerCapture(event.pointerId);
  target = x;
});
app.canvas.addEventListener('pointermove', event => {
  if (press) {
    const dx = event.clientX - press.x, dy = event.clientY - press.y;
    if (held || Math.hypot(dx, dy) > 6) {
      if (!held && state.sleeping) bridge.command('wake');
      held = true; x = Math.max(left(), Math.min(right(), press.petX + dx));
      y = Math.max(90, Math.min(floor(), press.petY + dy)); vy = 0; target = x; report();
    }
  } else if (hit(event.clientX, event.clientY)) {
    target = x;
    const distance = Math.hypot(event.clientX - lastPointer.x, event.clientY - lastPointer.y);
    if (distance < 50) strokeDistance += distance;
    if (strokeDistance > 22 && performance.now() - lastPet > 1800) {
      lastPet = performance.now(); strokeDistance = 0; bridge.command('pet');
    }
  } else strokeDistance = 0;
  lastPointer = { x: event.clientX, y: event.clientY };
});
function release(event: PointerEvent) {
  if (!press) return;
  const wasHeld = held;
  if (app.canvas.hasPointerCapture(press.pointer)) app.canvas.releasePointerCapture(press.pointer);
  press = null; held = false; target = x; decideAt = clock + 5;
  if (!wasHeld) {
    if (state.sleeping) bridge.command('wake');
    else { bridge.command('pet'); vy = -145; }
  }
  report();
}
app.canvas.addEventListener('pointerup', release);
app.canvas.addEventListener('pointercancel', release);
app.canvas.addEventListener('lostpointercapture', () => { if (held) { held = false; press = null; report(); } });
app.canvas.addEventListener('dblclick', event => { if (hit(event.clientX, event.clientY)) bridge.openHome(); });
app.canvas.addEventListener('contextmenu', event => { event.preventDefault(); if (hit(event.clientX, event.clientY)) bridge.openMenu(); });

app.ticker.add(ticker => {
  const dt = Math.min(ticker.deltaMS / 1000, 0.06);
  clock += dt;
  const reaction = state.reaction && state.reaction.until > Date.now() ? state.reaction : null;
  const busy = state.sleeping || state.focused || state.paused || !!reaction || held || press !== null;
  if (busy) target = x;
  if (!busy && clock > decideAt) {
    target = Math.max(left(), Math.min(right(), x + (Math.random() < .5 ? -1 : 1) * (70 + Math.random() * 120)));
    decideAt = clock + 7 + Math.random() * 8;
  }
  let walking = false;
  if (!held) {
    if (Math.abs(target - x) > 1 && !busy) {
      facing = target > x ? 1 : -1;
      x += facing * Math.min(Math.abs(target - x), dt * 32); walking = true;
    }
    if (y < floor() || vy < 0) { vy += 650 * dt; y += vy * dt; }
    if (y >= floor()) { y = floor(); vy = 0; }
  }
  let pose: Pose = held ? 'held' : state.sleeping ? 'sleep' : y < floor() - 3 ? 'jump' : walking ? 'walk' : state.joy < 25 ? 'sulk' : 'idle';
  if (!held && !state.sleeping && y >= floor() - 3) {
    if (reaction?.kind === 'pet') pose = 'happy';
    if (reaction?.kind === 'feed') pose = 'eat';
  }
  const frame = pose === 'idle' ? (clock % 4 > 3.8 ? 3 : 0) : Math.floor(clock * (pose === 'sleep' ? 1.5 : 6)) % 2;
  pet.pose(pose, frame, facing);
  pet.position.set(Math.round(x), Math.round(y) - (walking ? frame * 3 : 0));
  pet.visible = !state.paused;
  speech.hidden = !reaction || state.paused;
  if (reaction) {
    speech.textContent = reaction.text;
    speech.style.left = `${Math.round(Math.max(8, Math.min(window.innerWidth - 240, x - 110)))}px`;
    speech.style.top = `${Math.round(Math.max(12, y - 145))}px`;
  }
  zzz.hidden = !state.sleeping || !!reaction || state.paused;
  zzz.style.left = `${Math.round(x + 30)}px`; zzz.style.top = `${Math.round(y - 100)}px`;
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i]; particle.life -= dt;
    particle.sprite.y -= dt * 26; particle.sprite.x += dt * particle.drift;
    particle.sprite.alpha = Math.min(1, particle.life);
    if (particle.life <= 0) { particle.sprite.destroy(); particles.splice(i, 1); }
  }
  if (clock - lastReport > .08) { lastReport = clock; report(); }
});
report();
