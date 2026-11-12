import { Application, Graphics, type Sprite } from 'pixi.js';
import { contains } from '../shared/geometry.ts';
import { levelInfo, petScale } from '../core/state.ts';
import { Motion } from '../core/motion.ts';
import { FallingCookie } from '../core/cookie.ts';
import { approachSurface, Gaze } from '../core/attention.ts';
import { ROOM_FLOOR } from '../core/house.ts';
import type { Attention, LookDirection, Pose, Rect } from '../shared/types.ts';
import { makeGlyph, makeShadow, PixelHouse, PixelPet } from './sprite.ts';
import { HouseInterior } from './room.ts';
import { ShowRegion } from './selection.ts';

const bridge = window.kruemel;
let [state, world, attention, houseView, clockStatus] = await Promise.all([bridge.getState(), bridge.getWorld(), bridge.getAttention(), bridge.getHouseView(), bridge.getClock()]);
const app = new Application();
await app.init({ resizeTo: window, backgroundAlpha: 0, antialias: false, resolution: devicePixelRatio || 1, autoDensity: true, roundPixels: true, preference: 'webgl' });
document.body.prepend(app.canvas); app.stage.sortableChildren = true;
app.canvas.setAttribute('aria-label', 'Krümel und sein kleines Haus auf dem Desktop');
const appearance = () => ({ palette: state.settings.palette, hat: state.settings.hat, stage: levelInfo(state.xp).stage });
const body = () => ({ height: 36 * petScale(state), footHalfWidth: 9 * petScale(state) });
const motion = new Motion(world, body()), gaze = new Gaze(); gaze.observe(attention);
const pet = new PixelPet(petScale(state), appearance()), house = new PixelHouse(), shadow = makeShadow(), edges = new Graphics();
const interior = new HouseInterior(bridge), regionSelection = new ShowRegion(bridge);
interior.setExpanded(houseView);
if (state.room.inside) { motion.restoreInside(); interior.entered(state.room.x); }
edges.zIndex = 0; house.back.zIndex = 1; shadow.zIndex = 2; house.front.zIndex = 4; interior.zIndex = 5; house.face.zIndex = 7; pet.zIndex = 8;
app.stage.addChild(edges, house.back, shadow, house.front, interior, house.face, pet);
const speech = document.querySelector<HTMLDivElement>('#speech')!, speechText = document.querySelector<HTMLParagraphElement>('#speech-text')!, responses = document.querySelector<HTMLDivElement>('#responses')!;
const source = document.querySelector<HTMLSpanElement>('#speech-source')!, close = document.querySelector<HTMLButtonElement>('#dismiss')!;
let clock = 0, lastReport = 0, lastZ = 0, lastHeart = 0, lastStroke = 0, strokeDistance = 0, dismissed = -1, previousMode = motion.mode;
let lastPointer = { x: -1, y: -1 }, velocity = 0, lastGlance = 0, lastCrumb = 0, welcomePending = false, lastView: LookDirection = 'front';
let houseClick: ReturnType<typeof setTimeout>;
let press: { x: number; y: number; footX: number; footY: number; pointer: number; kind: 'pet' | 'house' | 'room' } | null = null;
let dragging = false;
let displayedPose: Pose = motion.pose;
const particles: { sprite: Sprite; life: number; duration: number; vx: number; vy: number; gravity?: number }[] = [];
const snacks: { physics: FallingCookie; sprite: Sprite; shadow: Sprite }[] = [];
const petRect = (): Rect => ({ x: motion.x - 17 * petScale(state), y: motion.y - 36 * petScale(state), width: 34 * petScale(state), height: (displayedPose === 'perch' ? 45 : 38) * petScale(state) });
const houseRect = (): Rect => ({ x: world.house.x - 80 * state.settings.houseSize, y: world.house.y - 140 * state.settings.houseSize, width: 160 * state.settings.houseSize, height: 140 * state.settings.houseSize });
const petHit = (x: number, y: number) => !interior.expanded && motion.insideHouse ? contains({ x: world.house.x - 26 * state.settings.houseSize, y: world.house.y - 48 * state.settings.houseSize, width: 52 * state.settings.houseSize, height: 40 * state.settings.houseSize }, x, y) : !motion.insideHouse && contains(petRect(), x, y);
const hutHit = (x: number, y: number) => !interior.expanded && contains(houseRect(), x, y);
function anchor() { return interior.expanded && motion.insideHouse ? { x: interior.x + interior.life.x * interior.scale.x, y: interior.y + ROOM_FLOOR * interior.scale.y } : { x: motion.x, y: motion.y }; }
function addParticle(kind: Parameters<typeof makeGlyph>[0], x: number, y: number, vx = 0, vy = -25, life = 1.6, gravity?: number) {
  const sprite = makeGlyph(kind); sprite.position.set(x, y); sprite.zIndex = 15;
  app.stage.addChild(sprite); particles.push({ sprite, life, duration: life, vx, vy, gravity }); return sprite;
}
function hearts() { if (clock - lastHeart < .5) return; lastHeart = clock; const a = anchor(); for (let i = 0; i < 3; i++) addParticle('heart', a.x - 20 + i * 20, a.y - 65, (i - 1) * 9); }
function report() {
  const regions: Rect[] = interior.expanded ? [interior.rect] : [houseRect()];
  const tools = interior.toolRect(); if (tools) regions.push(tools);
  if (!motion.insideHouse) regions.push(petRect());
  if (!speech.hidden) for (const element of [close, ...responses.querySelectorAll('button')]) { const r = element.getBoundingClientRect(); if (r.width && r.height) regions.push({ x: r.x, y: r.y, width: r.width, height: r.height }); }
  bridge.reportRegion({ regions, dragging: dragging || interior.dragging });
  bridge.reportActivity({ mode: motion.mode, pose: displayedPose, surfaceId: motion.supportId, x: motion.x, y: motion.y, insideHouse: motion.insideHouse,
    roomX: interior.life.x, roomAction: interior.life.resting ? 'bed' : interior.life.moving ? 'wander' : interior.life.action, view: lastView,
    attentionLabel: snacks.length ? 'Keks' : attention?.label, cookie: snacks[0]?.physics.id });
}
function recall() { if (press && app.canvas.hasPointerCapture(press.pointer)) app.canvas.releasePointerCapture(press.pointer); press = null; dragging = false; motion.recall(); report(); }
bridge.onRecall(recall);
bridge.onWorld(next => { world = next; motion.setWorld(next); });
bridge.onClock(next => { clockStatus = next; });
bridge.onHouseView(expanded => { houseView = expanded; interior.setExpanded(expanded); if (expanded) motion.goHome(); else if (motion.insideHouse) motion.insideDuration = 0; report(); });
bridge.onCookie(drop => { if (snacks.some(item => item.physics.id === drop.id)) return; const sprite = makeGlyph('cookie'), shade = makeShadow(); sprite.zIndex = 12; shade.zIndex = 3; app.stage.addChild(sprite, shade); snacks.push({ physics: new FallingCookie(drop), sprite, shadow: shade }); });
bridge.onAttention(next => { attention = next; gaze.observe(next); });
bridge.onState(next => {
  const changed = next.reaction && next.reaction.id !== state.reaction?.id;
  state = next; pet.configure(petScale(state), appearance()); motion.setBody(body());
  if (changed) {
    if (next.reaction?.kind === 'pet') { hearts(); gaze.greet(); }
    else if (next.reaction?.source === 'model') gaze.comment();
    if (next.reaction?.kind === 'evolve') { motion.trick('proud'); for (let i = 0; i < 10; i++) addParticle('star', motion.x, motion.y - 50, (i - 4.5) * 20, -20 - (i % 3) * 12, 2.5); }
  }
});
function aiIntent(intent: string) {
  if (!state.settings.aiAgency || state.focused || state.sleeping || state.paused || snacks.length || interior.expanded || motion.mode === 'held') return;
  if (intent === 'approach' && attention) { const target = approachSurface(world, attention, body().footHalfWidth); motion.travelTo(target.surface.id, target.x); }
  else if (intent === 'sit') motion.trick('sit');
  else if (intent === 'celebrate') motion.trick('dance');
  else if (intent === 'rest') { motion.goHome(); if (motion.insideHouse) motion.insideDuration = -45; }
  else if (intent === 'watch') {
    if (motion.insideHouse) motion.leaveHouse();
    else motion.trick(attention?.subject === 'code' || attention?.subject === 'text' ? 'think' : attention?.subject === 'video' ? 'sit' : 'look');
  } else if (intent === 'ignore' && attention) { gaze.observe(null); motion.insideDuration = 0; }
}
bridge.onIntent(intent => {
  if (intent === 'hop') motion.hop();
  else if (intent === 'explore') motion.explore();
  else if (intent === 'trick') motion.trick();
  else if (intent === 'celebrate') motion.trick('dance');
  else if (intent === 'home') motion.goHome();
  else if (intent === 'wake') motion.wake();
  else if (intent === 'welcome') { motion.wake(); gaze.greet(Date.now(), 6500); welcomePending = true; }
  else if (intent === 'hibernate') { motion.restoreInside(); interior.entered(); for (const item of snacks) { item.sprite.destroy(); item.shadow.destroy(); } snacks.length = 0; }
  else if (intent.startsWith('cookie-expired:')) { const index = snacks.findIndex(item => item.physics.id === intent.slice(15)); if (index >= 0) { snacks[index].sprite.destroy(); snacks[index].shadow.destroy(); snacks.splice(index, 1); } }
  else if (intent === 'snack') { motion.wake(); gaze.frontUntil = 0; }
  else if (intent.startsWith('ai:')) aiIntent(intent.slice(3));
});
close.addEventListener('click', () => { dismissed = state.reaction?.id ?? -1; speech.hidden = true; report(); });
function updateSpeech() {
  const reaction = state.reaction && state.reaction.until > Date.now() && state.reaction.id !== dismissed ? state.reaction : null;
  speech.hidden = !reaction || state.paused || !!world.locked || regionSelection.active;
  if (!reaction || speech.hidden) return;
  if (speech.dataset.id !== String(reaction.id)) {
    speech.dataset.id = String(reaction.id); speechText.textContent = reaction.text;
    source.textContent = reaction.source === 'model' ? 'KRÜMEL · LOKALE KI' : reaction.wish ? 'KRÜMEL HAT EINEN WUNSCH' : 'KRÜMEL'; responses.replaceChildren();
    if (reaction.wish) {
      const options = reaction.wish === 'food' ? [['feed', 'Keks geben']] : reaction.wish === 'play' ? [['game', 'Spielen']] : reaction.wish === 'sleep' ? [['sleep', 'Schlaf gut']] : [['pet', 'Streicheln']]; options.push(['later', 'Gleich']);
      for (const [command, label] of options) { const button = document.createElement('button'); button.textContent = label; button.addEventListener('click', () => { if (command === 'game') bridge.openHome('game'); else bridge.command(command as 'feed' | 'sleep' | 'pet' | 'later'); }); responses.appendChild(button); }
    }
  }
  const a = anchor(), anchorY = motion.insideHouse && !interior.expanded ? world.house.y - 140 * state.settings.houseSize : a.y - (interior.expanded && motion.insideHouse ? 70 : body().height);
  const h = speech.offsetHeight; speech.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - 300, a.x - 140)))}px`;
  speech.style.top = `${Math.round(anchorY - h - 18 > 5 ? anchorY - h - 18 : Math.min(innerHeight - h - 6, a.y + 14))}px`;
}
app.canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || regionSelection.active) return;
  const room = interior.down(event.clientX, event.clientY);
  const kind = room ? 'room' : petHit(event.clientX, event.clientY) ? 'pet' : hutHit(event.clientX, event.clientY) ? 'house' : null;
  if (!kind) return; event.preventDefault();
  press = { x: event.clientX, y: event.clientY, footX: motion.x, footY: motion.y, pointer: event.pointerId, kind }; app.canvas.setPointerCapture(event.pointerId);
});
app.canvas.addEventListener('pointermove', event => {
  if (press?.kind === 'room') { interior.move(event.clientX, event.clientY); report(); }
  else if (press?.kind === 'pet') {
    const dx = event.clientX - press.x, dy = event.clientY - press.y;
    if (dragging || Math.hypot(dx, dy) > 6) {
      if (!dragging) { if (state.sleeping) bridge.command('wake'); motion.hold(); } dragging = true; velocity = (event.clientX - lastPointer.x) * 30;
      motion.dragTo(press.footX + dx, press.footY + dy); report();
    }
  } else if (!press && petHit(event.clientX, event.clientY)) {
    const distance = Math.hypot(event.clientX - lastPointer.x, event.clientY - lastPointer.y); if (distance < 45) strokeDistance += distance;
    if (strokeDistance > 22 && clock - lastStroke > 1.8) { lastStroke = clock; strokeDistance = 0; hearts(); gaze.greet(); bridge.command('pet'); }
  } else strokeDistance = 0;
  app.canvas.style.cursor = interior.dragging ? 'grabbing' : interior.expanded && contains(interior.rect, event.clientX, event.clientY) ? interior.editing ? 'move' : 'pointer' : petHit(event.clientX, event.clientY) ? dragging ? 'grabbing' : 'grab' : hutHit(event.clientX, event.clientY) ? 'pointer' : 'default';
  lastPointer = { x: event.clientX, y: event.clientY };
});
function release(cancelled = false) {
  if (!press) return;
  const before = press, carried = dragging; press = null; dragging = false;
  if (app.canvas.hasPointerCapture(before.pointer)) app.canvas.releasePointerCapture(before.pointer);
  if (before.kind === 'room') interior.up();
  else if (carried) motion.release(velocity);
  else if (!cancelled && before.kind === 'house') { clearTimeout(houseClick); houseClick = setTimeout(() => bridge.command(motion.insideHouse ? 'wake' : 'home'), 330); }
  else if (!cancelled) { gaze.greet(); if (state.sleeping) bridge.command('wake'); else { hearts(); bridge.command('pet'); motion.hop(); } }
  report();
}
app.canvas.addEventListener('pointerup', () => release()); app.canvas.addEventListener('pointercancel', () => release(true)); app.canvas.addEventListener('lostpointercapture', () => { if (press) release(true); });
app.canvas.addEventListener('dblclick', event => { if (hutHit(event.clientX, event.clientY)) { clearTimeout(houseClick); bridge.command('open-house'); } else if (petHit(event.clientX, event.clientY)) bridge.openHome(); });
app.canvas.addEventListener('contextmenu', event => { event.preventDefault(); if (petHit(event.clientX, event.clientY) || hutHit(event.clientX, event.clientY)) bridge.openMenu(); });

app.ticker.add(ticker => {
  const dt = Math.min(.08, ticker.deltaMS / 1000); clock += dt;
  const paused = state.paused || !!world.locked;
  const fps = paused ? 1 : interior.expanded || snacks.length || !['idle', 'inside'].includes(motion.mode) ? 30 : motion.insideHouse ? 12 : 20;
  if (app.ticker.maxFPS !== fps) app.ticker.maxFPS = fps;
  const reaction = state.reaction && state.reaction.until > Date.now() ? state.reaction : null;
  const snack = snacks[0];
  if (snack && snack.physics.settled && !state.sleeping && !paused && !snack.physics.eating && motion.mode !== 'held') motion.travelTo('dock', snack.physics.x, 150);
  motion.tick(dt, { sleeping: state.sleeping, focused: state.focused, paused, roam: state.settings.roam, busy: !!reaction || press !== null || !!snacks.length, keepInside: interior.expanded });
  if (previousMode !== motion.mode && motion.mode === 'land') for (let i = 0; i < 5; i++) addParticle('dust', motion.x + (i - 2) * 12, motion.y - 2, (i - 2) * 20, -7, .45);
  if (previousMode !== 'inside' && motion.insideHouse) interior.entered();
  previousMode = motion.mode;
  interior.update(state, world, clockStatus, dt, motion.insideHouse);
  if (welcomePending && motion.mode === 'idle' && !snacks.length) { motion.trick('wave'); welcomePending = false; }
  for (let i = snacks.length - 1; i >= 0; i--) {
    const item = snacks[i], eating = i === 0 && motion.supportId === 'dock' && !motion.insideHouse && Math.abs(motion.x - item.physics.x) <= 7 && Math.abs(motion.y - world.dock.y) < 1 && ['idle', 'walk'].includes(motion.mode);
    if (item.physics.eating && !eating && (motion.mode === 'held' || motion.mode === 'idle' && Math.abs(motion.x - item.physics.x) > 8)) item.physics.eating = 0;
    if (item.physics.tick(dt, world.dock, eating, paused)) { report(); bridge.eatCookie(item.physics.id); item.sprite.destroy(); item.shadow.destroy(); snacks.splice(i, 1); continue; }
    const progress = item.physics.eating / 1.6;
    item.sprite.position.set(item.physics.eating ? motion.x + motion.facing * 9 * petScale(state) : item.physics.x, item.physics.eating ? motion.y - 9 * petScale(state) : item.physics.y);
    item.sprite.scale.set(3 * (1 - progress * .62)); item.sprite.rotation = item.physics.eating ? Math.sin(clock * 15) * .15 : Math.sin(clock * 5) * .08;
    item.shadow.position.set(item.physics.x, world.dock.y); item.shadow.scale.set(.8, .75); item.shadow.alpha = .1; item.shadow.visible = !item.physics.eating;
    if (item.physics.eating && clock - lastCrumb > .17) { lastCrumb = clock; const crumb = addParticle('dust', item.sprite.x, item.sprite.y + 3, (Math.random() - .5) * 30, -10, .65, 100); crumb.tint = '#ad7e50'; crumb.scale.set(1); }
  }
  let pose: Pose = motion.pose;
  if (snacks[0]?.physics.eating) pose = 'eat';
  else if (motion.mode === 'idle') {
    if (reaction?.kind === 'feed') pose = 'eat'; else if (reaction?.kind === 'pet') pose = 'happy'; else if (reaction?.kind === 'ai' || reaction?.kind === 'chat') pose = 'look';
    else if (attention?.fromModel && attention.until > Date.now()) pose = attention.emotion === 'amused' ? 'happy' : attention.emotion === 'puzzled' || ['code', 'text'].includes(attention.subject) ? 'think' : attention.subject === 'video' ? 'sit' : 'look';
    else if (state.joy < 25) pose = 'sulk';
  }
  if (snacks[0] && !snacks[0].physics.eating) gaze.observe({ at: Date.now(), until: Date.now() + 1000, phase: 'noticed', windowId: 0, window: world.bounds, point: { x: snacks[0].physics.x, y: snacks[0].physics.y }, label: 'Keks', subject: 'food', emotion: 'curious', intent: 'approach', fromModel: false });
  else gaze.observe(attention);
  if (pose === 'sit' && motion.support) pose = 'perch';
  if (attention?.fromModel && clock - lastGlance > 12 && !snacks.length) { lastGlance = clock; gaze.comment(); }
  const view = gaze.sample(dt, motion.x, motion.y, body().height, !['held', 'fall', 'jump', 'climb'].includes(motion.mode) && !motion.insideHouse && !state.focused);
  lastView = view.direction;
  const moving = ['walk', 'leaving', 'entering'].includes(motion.mode), frame = pose === 'idle' ? clock % 4 > 3.8 ? 3 : 0 : Math.floor(clock * (['fall', 'dance', 'run'].includes(pose) ? 9 : pose === 'sleep' ? 1.5 : 5)) % 4;
  displayedPose = pose;
  pet.pose(pose, frame, moving || view.direction === 'front' ? motion.facing : view.facing, view.direction, view.eyeX, view.eyeY); pet.position.set(Math.round(motion.x), Math.round(motion.y));
  pet.visible = !motion.insideHouse && !state.paused; pet.scale.set(motion.mode === 'entering' ? 1 - motion.enteringProgress * .35 : motion.mode === 'leaving' ? .65 + Math.min(1, motion.elapsed) * .35 : 1);
  pet.zIndex = ['entering', 'leaving'].includes(motion.mode) && !interior.expanded ? 3 : 8;
  const asleep = motion.insideHouse && interior.life.resting && state.sleeping;
  house.update(state.settings, appearance(), motion.insideHouse, Math.floor(clock * .8) % 2, asleep, clockStatus.night); house.position(world.house.x, world.house.y);
  house.back.visible = house.front.visible = !interior.expanded; house.face.visible = motion.insideHouse && !interior.expanded && !state.paused;
  const under = world.surfaces.filter(surface => motion.x >= surface.x && motion.x <= surface.right && surface.y >= motion.y - 1).sort((a, b) => a.y - b.y)[0];
  shadow.visible = !!under && !motion.insideHouse && !dragging;
  if (under) { shadow.position.set(motion.x, under.y); shadow.scale.set(petScale(state) * Math.max(.3, 1 - (under.y - motion.y) / 600), 1.2); shadow.alpha = .13 * Math.max(.15, 1 - (under.y - motion.y) / 700); }
  if (asleep && !interior.expanded && clock - lastZ > 1.1) { lastZ = clock; addParticle(Math.floor(clock) % 3 ? 'z' : 'Z', world.house.x + 26 * state.settings.houseSize, world.house.y - 55 * state.settings.houseSize, 8, -28, 4); }
  for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i]; if (!paused) { p.life -= dt; p.sprite.x += p.vx * dt; p.sprite.y += p.vy * dt; p.vy += (p.gravity ?? 0) * dt; } p.sprite.alpha = Math.min(1, p.life); if (p.life <= 0) { p.sprite.destroy(); particles.splice(i, 1); } }
  edges.clear();
  if (world.dock.kind === 'edge' || state.settings.showEdges) edges.rect(world.dock.x, world.dock.y, world.dock.right - world.dock.x, 4).fill({ color: '#8ba37b', alpha: .8 });
  if (state.settings.showEdges) { for (const surface of world.surfaces.filter(item => item.kind === 'window')) edges.rect(surface.x, surface.y, surface.right - surface.x, 3).fill({ color: '#9fb78d', alpha: .8 }); if (attention) edges.circle(attention.point.x, attention.point.y, 5).stroke({ color: '#cfab65', width: 2 }); }
  app.canvas.dataset.view = lastView; app.canvas.dataset.inside = String(motion.insideHouse); app.canvas.dataset.room = interior.life.action;
  updateSpeech(); if (clock - lastReport > .12) { lastReport = clock; report(); }
});
report();
