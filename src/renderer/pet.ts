import { Application, Graphics } from 'pixi.js';
import { contains } from '../shared/geometry.ts';
import { levelInfo, petScale } from '../core/state.ts';
import { Motion } from '../core/motion.ts';
import type { Pose, Rect } from '../shared/types.ts';
import { makeGlyph, makeShadow, PixelHouse, PixelPet } from './sprite.ts';

const bridge = window.kruemel;
let [state, world] = await Promise.all([bridge.getState(), bridge.getWorld()]);
const app = new Application();
await app.init({ resizeTo: window, backgroundAlpha: 0, antialias: false, resolution: window.devicePixelRatio || 1, autoDensity: true, roundPixels: true, preference: 'webgl' });
document.body.prepend(app.canvas); app.stage.sortableChildren = true;
app.canvas.setAttribute('aria-label', 'Krümel und seine Hütte auf dem Desktop');
const appearance = () => ({ palette: state.settings.palette, hat: state.settings.hat, stage: levelInfo(state.xp).stage });
const body = () => ({ height: 36 * petScale(state), footHalfWidth: 9 * petScale(state) });
const motion = new Motion(world, body());
const pet = new PixelPet(petScale(state), appearance()), house = new PixelHouse(), shadow = makeShadow(), edges = new Graphics();
edges.zIndex = 0; house.back.zIndex = 1; shadow.zIndex = 2; pet.zIndex = 5; house.front.zIndex = 4; house.face.zIndex = 6;
app.stage.addChild(edges, house.back, shadow, pet, house.front, house.face);
const speech = document.querySelector<HTMLDivElement>('#speech')!, speechText = document.querySelector<HTMLParagraphElement>('#speech-text')!, responses = document.querySelector<HTMLDivElement>('#responses')!;
const source = document.querySelector<HTMLSpanElement>('#speech-source')!, close = document.querySelector<HTMLButtonElement>('#dismiss')!;
let clock = 0, lastReport = 0, lastZ = 0, lastHeart = 0, lastStroke = 0, strokeDistance = 0, dismissed = -1, previousMode = motion.mode;
let lastPointer = { x: -1, y: -1 }, velocity = 0;
let press: { x: number; y: number; footX: number; footY: number; pointer: number; at: number; kind: 'pet' | 'house' } | null = null;
let dragging = false;
const particles: { sprite: ReturnType<typeof makeGlyph>; life: number; duration: number; vx: number; vy: number }[] = [];
const petRect = (): Rect => ({ x: motion.x - 17 * petScale(state), y: motion.y - 36 * petScale(state), width: 34 * petScale(state), height: 38 * petScale(state) });
const houseRect = (): Rect => ({ x: world.house.x - 80, y: world.house.y - 140, width: 160, height: 140 });
const petHit = (x: number, y: number) => contains(motion.insideHouse ? { x: world.house.x - 26, y: world.house.y - 48, width: 52, height: 40 } : petRect(), x, y);
const hutHit = (x: number, y: number) => contains(houseRect(), x, y);
function addParticle(kind: Parameters<typeof makeGlyph>[0], x: number, y: number, vx = 0, vy = -25, life = 1.6) {
  const sprite = makeGlyph(kind); sprite.position.set(x, y); sprite.zIndex = 8;
  app.stage.addChild(sprite); particles.push({ sprite, life, duration: life, vx, vy });
}
function hearts() { if (clock - lastHeart < .5) return; lastHeart = clock; for (let i = 0; i < 3; i++) addParticle('heart', motion.x - 20 + i * 20, motion.y - 65, (i - 1) * 9); }
function report() {
  const regions = [houseRect()]; if (!motion.insideHouse) regions.push(petRect());
  if (!speech.hidden) for (const element of [close, ...responses.querySelectorAll('button')]) {
    const r = element.getBoundingClientRect(); if (r.width && r.height) regions.push({ x: r.x, y: r.y, width: r.width, height: r.height });
  }
  bridge.reportRegion({ regions, dragging });
  bridge.reportActivity({ mode: motion.mode, pose: motion.pose, surfaceId: motion.supportId, x: motion.x, y: motion.y, insideHouse: motion.insideHouse });
}
function recall() {
  if (press && app.canvas.hasPointerCapture(press.pointer)) app.canvas.releasePointerCapture(press.pointer);
  press = null; dragging = false; motion.recall(); report();
}
bridge.onRecall(recall);
bridge.onWorld(next => { world = next; motion.setWorld(next); app.ticker.maxFPS = next.locked ? 1 : state.sleeping && motion.insideHouse ? 12 : 30; });
bridge.onState(next => {
  const changed = next.reaction && next.reaction.id !== state.reaction?.id;
  state = next; pet.configure(petScale(state), appearance()); motion.setBody(body());
  if (changed && next.reaction?.kind === 'pet' && !motion.insideHouse) hearts();
  if (changed && next.reaction?.kind === 'evolve') {
    motion.trick('proud'); for (let i = 0; i < 10; i++) addParticle('star', motion.x, motion.y - 50, (i - 4.5) * 20, -20 - (i % 3) * 12, 2.5);
  }
});
bridge.onIntent(intent => {
  if (intent === 'hop') motion.hop();
  else if (intent === 'explore') motion.explore();
  else if (intent === 'trick') motion.trick();
  else if (intent === 'celebrate') motion.trick('dance');
  else if (intent === 'home') motion.goHome();
  else if (intent === 'wake') motion.wake();
  else if (intent === 'context:coding' || intent === 'context:document') motion.trick('think');
  else if (intent === 'context:social') motion.trick('wave');
  else if (intent === 'context:video') motion.trick('sit');
  else if (intent === 'context:creative') motion.trick('proud');
});
close.addEventListener('click', () => { dismissed = state.reaction?.id ?? -1; speech.hidden = true; report(); });
function updateSpeech() {
  const reaction = state.reaction && state.reaction.until > Date.now() && state.reaction.id !== dismissed ? state.reaction : null;
  speech.hidden = !reaction || state.paused || !!world.locked;
  if (!reaction || speech.hidden) return;
  if (speech.dataset.id !== String(reaction.id)) {
    speech.dataset.id = String(reaction.id); speechText.textContent = reaction.text;
    source.textContent = reaction.source === 'model' ? 'KRÜMEL · LOKALE KI' : reaction.wish ? 'KRÜMEL HAT EINEN WUNSCH' : 'KRÜMEL';
    responses.replaceChildren();
    if (reaction.wish) {
      const options = reaction.wish === 'food' ? [['feed', 'Keks geben']] : reaction.wish === 'play' ? [['game', 'Spielen']] : reaction.wish === 'sleep' ? [['sleep', 'Schlaf gut']] : [['pet', 'Streicheln']];
      options.push(['later', 'Gleich']);
      for (const [command, label] of options) {
        const button = document.createElement('button'); button.textContent = label;
        button.addEventListener('click', () => { if (command === 'game') bridge.openHome('game'); else bridge.command(command as 'feed' | 'sleep' | 'pet' | 'later'); });
        responses.appendChild(button);
      }
    }
  }
  const anchorX = motion.insideHouse ? world.house.x : motion.x, anchorY = motion.insideHouse ? world.house.y - 140 : motion.y - body().height;
  const speechHeight = speech.offsetHeight;
  speech.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - 300, anchorX - 140)))}px`;
  const top = anchorY - speechHeight - 18 > 5 ? anchorY - speechHeight - 18 : Math.min(innerHeight - speechHeight - 6, motion.y + 14);
  speech.style.top = `${Math.round(top)}px`;
}
app.canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  const kind = petHit(event.clientX, event.clientY) ? 'pet' : hutHit(event.clientX, event.clientY) ? 'house' : null;
  if (!kind) return;
  event.preventDefault();
  press = { x: event.clientX, y: event.clientY, footX: motion.x, footY: motion.y, pointer: event.pointerId, at: performance.now(), kind };
  app.canvas.setPointerCapture(event.pointerId);
});
app.canvas.addEventListener('pointermove', event => {
  if (press?.kind === 'pet') {
    const dx = event.clientX - press.x, dy = event.clientY - press.y;
    if (dragging || Math.hypot(dx, dy) > 6) {
      if (!dragging) { if (state.sleeping) bridge.command('wake'); motion.hold(); }
      dragging = true; velocity = (event.clientX - lastPointer.x) * 30;
      motion.dragTo(press.footX + dx, press.footY + dy); report();
    }
  } else if (!press && petHit(event.clientX, event.clientY)) {
    const distance = Math.hypot(event.clientX - lastPointer.x, event.clientY - lastPointer.y);
    if (distance < 45) strokeDistance += distance;
    if (strokeDistance > 22 && clock - lastStroke > 1.8) { lastStroke = clock; strokeDistance = 0; hearts(); bridge.command('pet'); }
  } else strokeDistance = 0;
  app.canvas.style.cursor = petHit(event.clientX, event.clientY) ? dragging ? 'grabbing' : 'grab' : hutHit(event.clientX, event.clientY) ? 'pointer' : 'default';
  lastPointer = { x: event.clientX, y: event.clientY };
});
function release(cancelled = false) {
  if (!press) return;
  const before = press, carried = dragging; press = null; dragging = false;
  if (app.canvas.hasPointerCapture(before.pointer)) app.canvas.releasePointerCapture(before.pointer);
  if (carried) motion.release(velocity);
  else if (!cancelled && before.kind === 'house') bridge.command(motion.insideHouse ? 'wake' : 'home');
  else if (!cancelled) { if (state.sleeping) bridge.command('wake'); else { hearts(); bridge.command('pet'); motion.hop(); } }
  report();
}
app.canvas.addEventListener('pointerup', () => release());
app.canvas.addEventListener('pointercancel', () => release(true));
app.canvas.addEventListener('lostpointercapture', () => { if (press) release(true); });
app.canvas.addEventListener('dblclick', event => { if (petHit(event.clientX, event.clientY) || hutHit(event.clientX, event.clientY)) bridge.openHome(); });
app.canvas.addEventListener('contextmenu', event => { event.preventDefault(); if (petHit(event.clientX, event.clientY) || hutHit(event.clientX, event.clientY)) bridge.openMenu(); });

app.ticker.add(ticker => {
  const dt = Math.min(.08, ticker.deltaMS / 1000); clock += dt;
  const fps = world.locked || state.paused ? 1 : motion.insideHouse ? 12 : motion.mode === 'idle' && !particles.length && !state.reaction ? 15 : 30;
  if (app.ticker.maxFPS !== fps) app.ticker.maxFPS = fps;
  const reaction = state.reaction && state.reaction.until > Date.now() ? state.reaction : null;
  motion.tick(dt, { sleeping: state.sleeping, focused: state.focused, paused: state.paused || !!world.locked, roam: state.settings.roam, busy: !!reaction || press !== null });
  if (previousMode !== motion.mode && motion.mode === 'land') for (let i = 0; i < 5; i++) addParticle('dust', motion.x + (i - 2) * 12, motion.y - 2, (i - 2) * 20, -7, .45);
  previousMode = motion.mode;
  let pose: Pose = motion.pose;
  if (motion.mode === 'idle') {
    if (reaction?.kind === 'feed') pose = 'eat';
    else if (reaction?.kind === 'pet') pose = 'happy';
    else if (reaction?.kind === 'ai' || reaction?.kind === 'chat') pose = 'look';
    else if (state.joy < 25) pose = 'sulk';
  }
  const frame = pose === 'idle' ? (clock % 4 > 3.8 ? 3 : 0) : Math.floor(clock * (['fall', 'dance', 'run'].includes(pose) ? 9 : pose === 'sleep' ? 1.5 : 5)) % 4;
  pet.pose(pose, frame, motion.facing); pet.position.set(Math.round(motion.x), Math.round(motion.y));
  pet.visible = !motion.insideHouse && !state.paused;
  pet.scale.set(motion.mode === 'entering' ? 1 - motion.enteringProgress * .35 : motion.mode === 'leaving' ? .65 + Math.min(1, motion.elapsed) * .35 : 1);
  pet.zIndex = ['entering', 'inside', 'leaving'].includes(motion.mode) ? 3 : 5;
  house.update(state.settings, appearance(), motion.insideHouse, Math.floor(clock * .8) % 2); house.position(world.house.x, world.house.y);
  house.face.visible = motion.insideHouse && !state.paused;
  const under = world.surfaces.filter(surface => motion.x >= surface.x && motion.x <= surface.right && surface.y >= motion.y - 1).sort((a, b) => a.y - b.y)[0];
  shadow.visible = !!under && !motion.insideHouse && !dragging;
  if (under) { shadow.position.set(motion.x, under.y); shadow.scale.set(petScale(state) * Math.max(.3, 1 - (under.y - motion.y) / 600), 1.2); shadow.alpha = .13 * Math.max(.15, 1 - (under.y - motion.y) / 700); }
  if (motion.insideHouse && clock - lastZ > 1.1) { lastZ = clock; addParticle(Math.floor(clock) % 3 ? 'z' : 'Z', world.house.x + 26, world.house.y - 55, 8, -28, 4); }
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i]; particle.life -= dt; particle.sprite.x += dt * particle.vx; particle.sprite.y += dt * particle.vy;
    particle.sprite.alpha = Math.min(1, particle.life / Math.min(1, particle.duration / 2));
    if (particle.life <= 0) { particle.sprite.destroy(); particles.splice(i, 1); }
  }
  edges.clear();
  if (world.dock.kind === 'edge') {
    // When macOS withholds the exact Dock geometry, a visible tiny ledge is
    // the support. Nothing stands on an invisible guessed line.
    edges.rect(world.dock.x, world.dock.y, world.dock.right - world.dock.x, 4).fill({ color: '#87977b', alpha: .82 });
    edges.rect(world.dock.x, world.dock.y + 4, world.dock.right - world.dock.x, 2).fill({ color: '#c5cbae', alpha: .85 });
  }
  if (state.settings.showEdges) for (const surface of world.surfaces) edges.moveTo(surface.x, surface.y).lineTo(surface.right, surface.y).stroke({ color: surface.kind === 'window' ? '#a1c9a5' : '#d4ae6a', width: 2, alpha: .7 });
  updateSpeech();
  if (clock - lastReport > .1) { lastReport = clock; report(); }
});
report();
