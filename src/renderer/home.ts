import { Application, Graphics, Sprite } from 'pixi.js';
import { levelInfo, petScale, STAGES, stateLabel } from '../core/state.ts';
import { Motion } from '../core/motion.ts';
import { Arcade } from './arcade.ts';
import { characterGrid, HATS, OUTFITS, houseGrid, PALETTES, sleepingFaceGrid } from '../shared/art.ts';
import { roomGrid, furnitureGrid, rabbitGrid } from '../shared/interior-art.ts';
import { Gaze } from '../core/attention.ts';
import { SUBJECT_NAMES } from '../core/memory.ts';
import { furnitureInfo, ROOM_FLOOR, ROOM_WIDTH, ROOM_HEIGHT } from '../core/house.ts';
import { moodOf, MOOD_NAMES } from '../core/emotions.ts';
import { SoundBank } from './sound.ts';
import type { Activity, AIStatus, Attention, ClockStatus, HatName, PaletteName, PetCommand, PetState, Pose, Settings, World } from '../shared/types.ts';
import { makeGlyph, makeShadow, PixelHouse, PixelPet } from './sprite.ts';

const bridge = window.kruemel;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as T;
let [state, world, aiStatus, activity] = await Promise.all([bridge.getState(), bridge.getWorld(), bridge.getAIStatus(), bridge.getActivity()]);
let [currentClock, currentAttention] = await Promise.all([bridge.getClock(), bridge.getAttention()]);
let currentTab = 'home', previewStage: number | null = null, clock = 0, noticeTimer: ReturnType<typeof setTimeout>;
let pendingTab = new URL(location.href).searchParams.get('tab') ?? 'home';
let historyKey = '', iconKey = '', pendingChat = false, wantsScreen = false;
let memoryKey = '', housePreviewKey = '', houseIconKey = '';
const homeSounds = new SoundBank(() => state.settings, () => state.paused || !!world.locked);
const previewGaze = new Gaze();
const previewApp = new Application();
await previewApp.init({ resizeTo: $('preview-home'), backgroundAlpha: 0, antialias: false, resolution: devicePixelRatio || 1, autoDensity: true, roundPixels: true, preference: 'webgl' });
$('preview-home').appendChild(previewApp.canvas); previewApp.ticker.maxFPS = 20;
previewApp.stage.sortableChildren = true;
const previewPet = new PixelPet(3), previewHouse = new PixelHouse(), previewEdges = new Graphics(), previewShadow = makeShadow();
previewEdges.zIndex = 0; previewHouse.back.zIndex = 1; previewShadow.zIndex = 2; previewPet.zIndex = 5; previewHouse.front.zIndex = 4; previewHouse.face.zIndex = 6;
previewApp.stage.addChild(previewEdges, previewHouse.back, previewShadow, previewPet, previewHouse.front, previewHouse.face);
function previewWorld(): World {
  const target = currentTab === 'wardrobe' ? $('preview-wardrobe') : $('preview-home');
  const width = target.clientWidth || 440, height = target.clientHeight || 258, floor = height - (currentTab === 'wardrobe' ? 43 : 13);
  const dock = { id: 'dock', kind: 'dock' as const, x: 0, right: width, y: floor };
  const scale = previewScale();
  const ledge = Math.max(36 * scale + 10, floor - 78);
  return { bounds: { x: 0, y: 0, width, height }, workArea: { x: 0, y: 0, width, height }, scaleFactor: devicePixelRatio,
    dock, surfaces: [dock, ...(state.settings.windows && ledge < floor - 20 ? [{ id: 'window:preview:0', kind: 'window' as const, x: 14, right: width * .43, y: ledge, frame: { x: 14, y: ledge, width: width * .43 - 14, height: floor - ledge } }] : [])],
    house: { x: Math.max(84 * state.settings.houseSize, Math.min(width - 84 * state.settings.houseSize, width * state.settings.housePosition)), y: floor, surfaceId: 'dock', scale: state.settings.houseSize }, dockSource: 'preview', permissions: { accessibility: false, capture: false }, nativeAvailable: false, timestamp: Date.now() };
}
function previewScale() {
  if (currentTab === 'wardrobe' && previewStage !== null) return [3.2, 3.8, 4.4][previewStage] * state.settings.size;
  return petScale(state) * (currentTab === 'wardrobe' ? 1.25 : 1.2);
}
const previewMotion = new Motion(previewWorld(), { height: 36 * previewScale(), footHalfWidth: 9 * previewScale() });
const previewParticles: { sprite: Sprite; life: number; vx: number; vy: number }[] = [];
let lastZ = 0, previewTrickUntil = 0, previewTrick: Pose = 'proud';
function layoutPreview() {
  const target = currentTab === 'wardrobe' ? $('preview-wardrobe') : $('preview-home');
  if (previewApp.canvas.parentElement !== target) target.appendChild(previewApp.canvas);
  previewApp.resizeTo = target; previewApp.resize();
  previewMotion.setBody({ height: 36 * previewScale(), footHalfWidth: 9 * previewScale() }); previewMotion.setWorld(previewWorld());
}
previewApp.ticker.add(ticker => {
  const dt = Math.min(.1, ticker.deltaMS / 1000); clock += dt;
  const outfit = currentTab === 'wardrobe', scene = previewMotion.world;
  previewMotion.tick(dt, { sleeping: state.sleeping, focused: state.focused || outfit, paused: state.paused, roam: state.settings.roam, busy: !!state.reaction && state.reaction.until > Date.now(), keepInside: state.room.inside });
  const scale = previewScale(), look = { palette: state.settings.palette, hat: state.settings.hat, stage: outfit && previewStage !== null ? previewStage : levelInfo(state.xp).stage, outfit: state.settings.outfit, mood: moodOf(state) };
  previewPet.configure(scale, look);
  let pose: Pose = outfit ? clock < previewTrickUntil ? previewTrick : 'idle' : previewMotion.pose;
  if (!outfit && previewMotion.mode === 'idle' && state.reaction && state.reaction.until > Date.now()) pose = state.reaction.kind === 'feed' ? 'eat' : state.reaction.kind === 'pet' || state.reaction.kind === 'play' ? 'happy' : 'look';
  previewGaze.observe(currentAttention ? { ...currentAttention, point: { x: currentAttention.point.x / world.bounds.width * scene.bounds.width, y: currentAttention.point.y / world.bounds.height * scene.bounds.height } } : null);
  const glance = previewGaze.sample(dt, previewMotion.x, previewMotion.y, 36 * scale, !outfit && !['jump', 'fall', 'climb', 'held'].includes(previewMotion.mode));
  previewPet.pose(pose, pose === 'idle' ? clock % 4 > 3.8 ? 3 : 0 : Math.floor(clock * 5) % 4, outfit || glance.direction === 'front' ? previewMotion.facing : glance.facing, outfit ? 'front' : glance.direction, outfit ? 0 : glance.eyeX, outfit ? 0 : glance.eyeY);
  previewPet.position.set(outfit ? Math.round(scene.bounds.width / 2) : Math.round(previewMotion.x), outfit ? scene.dock.y : Math.round(previewMotion.y));
  previewPet.scale.set(!outfit && previewMotion.mode === 'entering' ? 1 - previewMotion.enteringProgress * .35 : 1);
  previewPet.visible = outfit || !previewMotion.insideHouse;
  previewPet.zIndex = !outfit && ['entering', 'inside', 'leaving'].includes(previewMotion.mode) ? 3 : 5;
  previewHouse.update(state.settings, look, previewMotion.insideHouse, Math.floor(clock * .8) % 2, state.sleeping, currentClock.dark ?? currentClock.night);
  previewHouse.position(scene.house.x, scene.house.y);
  previewHouse.back.visible = previewHouse.front.visible = !outfit;
  previewHouse.face.visible = !outfit && previewMotion.insideHouse;
  const under = scene.surfaces.filter(surface => previewPet.x >= surface.x && previewPet.x <= surface.right && surface.y >= previewPet.y - 1).sort((a, b) => a.y - b.y)[0];
  previewShadow.visible = outfit || !!under && !previewMotion.insideHouse;
  previewShadow.position.set(previewPet.x, outfit ? scene.dock.y : under?.y ?? scene.dock.y); previewShadow.scale.set(scale, 1); previewShadow.alpha = .13;
  previewEdges.clear();
  if (outfit) {
    previewEdges.rect(scene.bounds.width * .16, scene.dock.y, scene.bounds.width * .68, 5).fill('#a7b394');
    previewEdges.rect(scene.bounds.width * .16, scene.dock.y + 5, scene.bounds.width * .68, 3).fill('#d4d8bf');
  } else {
    previewEdges.rect(0, scene.dock.y, scene.bounds.width, 5).fill('#859975'); previewEdges.rect(0, scene.dock.y + 5, scene.bounds.width, 8).fill('#c6d1af');
    for (const surface of scene.surfaces.filter(s => s.kind === 'window')) {
      previewEdges.rect(surface.x, surface.y, surface.right - surface.x, scene.dock.y - surface.y).fill({ color: '#f1f2e4', alpha: .64 });
      previewEdges.rect(surface.x, surface.y, surface.right - surface.x, 5).fill('#a4b599');
      previewEdges.rect(surface.x, surface.y + 5, surface.right - surface.x, 2).fill('#d6dec7');
      for (let i = 0; i < 3; i++) previewEdges.rect(surface.x + 7 + i * 7, surface.y + 13, 3, 3).fill('#bdc9ae');
    }
  }
  if (!outfit && previewMotion.insideHouse && clock - lastZ > 1.1) {
    lastZ = clock; const sprite = makeGlyph(Math.floor(clock) % 3 ? 'z' : 'Z'); sprite.position.set(scene.house.x + 24, scene.house.y - 55); sprite.zIndex = 8; previewApp.stage.addChild(sprite); previewParticles.push({ sprite, life: 4, vx: 7, vy: -28 });
  }
  for (let i = previewParticles.length - 1; i >= 0; i--) {
    const particle = previewParticles[i]; particle.life -= dt; particle.sprite.x += particle.vx * dt; particle.sprite.y += particle.vy * dt; particle.sprite.alpha = Math.min(1, particle.life);
    if (particle.life <= 0 || outfit) { particle.sprite.destroy(); previewParticles.splice(i, 1); }
  }
});
previewApp.canvas.addEventListener('click', event => {
  if (currentTab === 'wardrobe') { previewTrick = 'wave'; previewTrickUntil = clock + 2; return; }
  const box = previewApp.canvas.getBoundingClientRect(), x = event.clientX - box.left;
  if (Math.abs(x - previewMotion.world.house.x) < 70) { bridge.command(previewMotion.insideHouse ? 'wake' : 'home'); previewMotion.insideHouse ? previewMotion.leaveHouse() : previewMotion.goHome(); }
  else { bridge.command('pet'); previewMotion.hop(); }
});
previewApp.canvas.addEventListener('dblclick', event => { if (currentTab === 'home') { const box = previewApp.canvas.getBoundingClientRect(); if (Math.abs(event.clientX - box.left - previewMotion.world.house.x) < 80 * state.settings.houseSize) bridge.command('open-house'); } });

const arcade = new Arcade(bridge, () => state, notice);
function notice(message: string) { clearTimeout(noticeTimer); $('notice').textContent = message; $('notice').hidden = false; noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 7000); }
async function settings(value: Partial<Settings>) { try { await bridge.setSettings(value); } catch { notice('Die Änderung konnte gerade nicht gespeichert werden.'); } }
function setTab(tab: string) {
  if (!['home', 'game', 'wardrobe', 'house', 'mind'].includes(tab)) return;
  if (!arcade.ready) { pendingTab = tab; return; }
  currentTab = tab;
  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(button => { const selected = button.dataset.tab === tab; button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1; });
  for (const id of ['home', 'game', 'wardrobe', 'house', 'mind']) $(`panel-${id}`).hidden = id !== tab;
  if (tab === 'home' || tab === 'wardrobe') { layoutPreview(); previewApp.ticker.start(); } else previewApp.ticker.stop();
  arcade.setVisible(tab === 'game');
  if (tab === 'mind') void refreshApps();
  if (tab === 'house') renderHouse();
  window.scrollTo(0, 0);
}
document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(button => button.addEventListener('click', () => setTab(button.dataset.tab!)));
document.querySelectorAll<HTMLButtonElement>('[data-open]').forEach(button => button.addEventListener('click', () => setTab(button.dataset.open!)));
document.querySelector('.tabs')!.addEventListener('keydown', event => {
  const key = (event as KeyboardEvent).key;
  if (!['ArrowLeft', 'ArrowRight'].includes(key)) return;
  event.preventDefault(); const tabs = ['home', 'game', 'wardrobe', 'house', 'mind'];
  setTab(tabs[(tabs.indexOf(currentTab) + (key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]); $(`tab-${currentTab}`).focus();
});
bridge.onTab(setTab);
window.addEventListener('resize', () => { if (['home', 'wardrobe'].includes(currentTab)) layoutPreview(); if (currentTab === 'game') arcade.resize(); });

function drawIcon(canvas: HTMLCanvasElement, grid: ReturnType<typeof characterGrid>) {
  canvas.width = canvas.height = 96; const context = canvas.getContext('2d')!; context.clearRect(0, 0, 96, 96);
  grid.forEach((row, y) => row.forEach((color, x) => { if (color) { context.fillStyle = color; context.fillRect(x * 2, y * 2, 2, 2); } }));
}
for (const [name, palette] of Object.entries(PALETTES)) {
  const button = document.createElement('button'); button.className = 'palette-button'; button.dataset.palette = name; button.setAttribute('aria-label', palette.label); button.setAttribute('aria-pressed', 'false');
  const swatch = document.createElement('i'); swatch.style.setProperty('--swatch', palette.body); const label = document.createElement('span'); label.textContent = palette.label;
  button.append(swatch, label); button.addEventListener('click', () => void settings({ palette: name as PaletteName })); $('palette-options').appendChild(button);
}
for (const hat of HATS) {
  const button = document.createElement('button'); button.className = 'hat-button'; button.dataset.hat = hat.id; button.setAttribute('aria-pressed', 'false'); button.title = hat.description;
  const canvas = document.createElement('canvas'), label = document.createElement('span'); canvas.setAttribute('aria-hidden', 'true'); label.textContent = hat.label;
  button.append(canvas, label); button.addEventListener('click', () => void settings({ hat: hat.id })); $('hat-options').appendChild(button);
}
for (const outfit of OUTFITS) {
  const button = document.createElement('button'); button.className = 'hat-button'; button.dataset.outfit = outfit.id; button.setAttribute('aria-pressed', 'false');
  const canvas = document.createElement('canvas'), label = document.createElement('span'); label.textContent = outfit.label; canvas.setAttribute('aria-hidden','true'); button.append(canvas,label);
  button.addEventListener('click',()=>void settings({outfit:outfit.id})); $('outfit-options').appendChild(button);
}
STAGES.forEach((stage, index) => {
  const button = document.createElement('button'); button.className = 'evolution-button'; button.dataset.stage = String(index); button.setAttribute('aria-pressed', 'false');
  const canvas = document.createElement('canvas'), content = document.createElement('span'), name = document.createElement('strong'), detail = document.createElement('small');
  canvas.setAttribute('aria-hidden', 'true'); name.textContent = stage.name; detail.textContent = `AB LEVEL ${stage.at} · VORSCHAU`;
  content.append(name, detail); button.append(canvas, content); button.title = stage.description;
  button.addEventListener('click', () => { previewStage = index; layoutPreview(); renderWardrobe(); }); $('evolution-stages').appendChild(button);
});
function renderWardrobe() {
  const level = levelInfo(state.xp), stage = previewStage ?? level.stage, palette = PALETTES[state.settings.palette], hat = HATS.find(hat => hat.id === state.settings.hat)!;
  $('wardrobe-level').textContent = `${level.name.toUpperCase()} · LEVEL ${level.level}`;
  $('outfit-name').textContent = `${palette.label} · ${hat.label} · ${OUTFITS.find(o=>o.id===state.settings.outfit)?.label ?? ''}`; $('hat-description').textContent = hat.description;
  $('preview-stage-label').textContent = `${STAGES[stage].name.toUpperCase()}${previewStage !== null && stage !== level.stage ? ' · VORSCHAU' : ''}`;
  $('xp-caption').textContent = `${Math.floor(state.xp - level.start)} / ${level.next - level.start} ERFAHRUNG BIS LEVEL ${level.level + 1}`;
  $('xp-fill').style.width = `${level.progress}%`;
  document.querySelectorAll<HTMLButtonElement>('[data-palette]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.palette === state.settings.palette)));
  document.querySelectorAll<HTMLButtonElement>('[data-hat]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.hat === state.settings.hat)));
  document.querySelectorAll<HTMLButtonElement>('[data-house-color]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.houseColor === state.settings.houseColor)));
  document.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.stage) === stage)));
  document.querySelectorAll<HTMLButtonElement>('[data-outfit]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.outfit === state.settings.outfit)));
  const key = `${state.settings.palette}:${state.settings.hat}:${state.settings.outfit}:${level.stage}`;
  if (key !== iconKey) {
    iconKey = key;
    document.querySelectorAll<HTMLButtonElement>('[data-outfit]').forEach(button => drawIcon(button.querySelector('canvas')!, characterGrid('idle',0,{palette:state.settings.palette,hat:state.settings.hat,stage:level.stage,outfit:button.dataset.outfit as Settings['outfit']})));
    document.querySelectorAll<HTMLButtonElement>('[data-hat]').forEach(button => drawIcon(button.querySelector('canvas')!, characterGrid('idle', 0, { palette: state.settings.palette, hat: button.dataset.hat as HatName, stage: level.stage, outfit: state.settings.outfit })));
    document.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(button => drawIcon(button.querySelector('canvas')!, characterGrid('idle', 0, { palette: state.settings.palette, hat: state.settings.hat, stage: Number(button.dataset.stage), outfit: state.settings.outfit })));
  }
}
document.querySelectorAll<HTMLButtonElement>('[data-house-color]').forEach(button => button.addEventListener('click', () => void settings({ houseColor: button.dataset.houseColor as Settings['houseColor'] })));
let houseTimer: ReturnType<typeof setTimeout>, sizeTimer: ReturnType<typeof setTimeout>;
$<HTMLInputElement>('house-position').addEventListener('input', event => { clearTimeout(houseTimer); const value = Number((event.target as HTMLInputElement).value) / 100; houseTimer = setTimeout(() => void settings({ housePosition: value }), 130); });
$<HTMLInputElement>('pet-size').addEventListener('input', event => { clearTimeout(sizeTimer); const value = Number((event.target as HTMLInputElement).value); $('size-value').textContent = `${value} %`; sizeTimer = setTimeout(() => void settings({ size: value / 100 }), 130); });
$('outfit-trick').addEventListener('click', () => { const poses: Pose[] = ['dance', 'wave', 'roll', 'stretch', 'proud', 'sneeze']; previewTrick = poses[Math.floor(Math.random() * poses.length)]; previewTrickUntil = clock + 2.4; bridge.command('trick'); });

for (const key of ['fullness', 'joy', 'energy']) for (let i = 0; i < 14; i++) $(key).appendChild(document.createElement('span'));
function renderHistory() {
  const key = JSON.stringify(state.history);
  if (key === historyKey) return;
  historyKey = key; const log = $('chat-history'), wasNearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  log.replaceChildren();
  const messages = state.history.length ? state.history : [{ role: 'pet', text: 'Ich wohne jetzt hier. Die Miete zahle ich in Niedlichkeit. Was möchtest du wissen?', source: 'local' }];
  for (const message of messages) {
    const item = document.createElement('div'); item.className = `chat-message${message.role === 'you' ? ' you' : ''}`;
    const label = document.createElement('small'); label.textContent = message.role === 'you' ? 'DU' : message.source === 'model' ? 'KRÜMEL · LOKALE KI' : 'KRÜMEL';
    const text = document.createElement('p'); text.textContent = message.text; item.append(label, text); log.appendChild(item);
  }
  if (wasNearBottom || pendingChat) log.scrollTop = log.scrollHeight;
}
function renderActivity(value: Activity) {
  activity = value;
  const descriptions: Record<string, string> = { hang: 'Hängt mit den Händen unter einem Fenster', held: 'Hängt kurz ab', fall: 'Übt sehr mutiges Fallen', jump: 'Klecks im Anflug', climb: 'Klettert an der Fensterkante', land: 'Landung mit Stil', entering: 'Kuschelt sich hinein', inside: value.roomAction === 'bed' ? 'Schläft in seinem Bett' : value.roomAction === 'read' ? 'Blättert in seinem Bücherregal' : 'Macht es sich zu Hause gemütlich', leaving: 'Zurück ins Abenteuer', trick: 'Hat einen kleinen Auftritt' };
  $('state-label').textContent = state.paused ? 'Kleine Auszeit' : descriptions[value.mode] ?? (value.surfaceId?.startsWith('window:') ? 'Auf einer echten Fensterkante' : stateLabel(state));
  const asleep = state.sleeping || value.roomAction === 'bed';
  $('sleep-label').textContent = asleep ? 'AUFWECKEN' : 'AB IN DIE HÜTTE';
  $('sleep-detail').textContent = asleep ? 'Zeit für neue Abenteuer' : 'Ein Gesicht. Zwei Augen. Viele Zzz.';
  $('sleep').dataset.command = asleep ? 'wake' : 'sleep';
}
function renderState(next: PetState) {
  const previous = state; state = next;
  const level = levelInfo(next.xp); $('header-level').textContent = `LV. ${String(level.level).padStart(2, '0')} · ${level.name.toUpperCase()}`;
  for (const key of ['fullness', 'joy', 'energy'] as const) {
    const value = Math.round(next[key]); $(key).setAttribute('aria-valuenow', String(value)); $(`${key}-value`).textContent = String(value);
    [...$(key).children].forEach((segment, i) => segment.classList.toggle('filled', i < Math.ceil(value / 100 * 14)));
  }
  $('sleep-label').textContent = next.sleeping ? 'AUFWECKEN' : 'AB IN DIE HÜTTE'; $('sleep-detail').textContent = next.sleeping ? 'Zeit für neue Abenteuer' : 'Ein Gesicht. Zwei Augen. Viele Zzz.';
  $('sleep').dataset.command = next.sleeping ? 'wake' : 'sleep'; $('focus').setAttribute('aria-pressed', String(next.focused));
  $('focus-detail').textContent = next.focused ? 'An. Ich halte leise Wache.' : 'Du arbeitest. Ich bin leise dabei.';
  $('pause').textContent = next.paused ? 'ZURÜCKHOLEN' : 'AUSZEIT'; arcade.refreshRecord();
  if (next.reaction && next.reaction.until > Date.now()) $('comment-text').textContent = next.reaction.text;
  $('online').querySelector('span')!.textContent = next.paused ? 'KLEINE AUSZEIT' : activity.insideHouse ? activity.roomAction === 'bed' ? 'SCHLÄFT GEMÜTLICH' : 'GEMÜTLICH ZU HAUSE' : next.focused ? 'FOKUSMODUS AKTIV' : Math.min(next.fullness, next.energy, next.joy) < 25 ? 'ZEIT FÜR ZUWENDUNG' : 'ALLES IM GRÜNEN';
  for (const [id, value] of [['roam', next.settings.roam], ['windows', next.settings.windows], ['show-edges', next.settings.showEdges]] as const) $<HTMLInputElement>(id).checked = value;
  $<HTMLSelectElement>('talkativeness').value = next.settings.talkativeness;
  if (document.activeElement !== $('pet-size')) $<HTMLInputElement>('pet-size').value = String(Math.round(next.settings.size * 100));
  if (document.activeElement !== $('house-position')) $<HTMLInputElement>('house-position').value = String(Math.round(next.settings.housePosition * 100));
  $('size-value').textContent = `${Math.round(next.settings.size * 100)} %`;
  $('privacy-label').replaceChildren(document.createElement('i'), document.createTextNode(next.settings.screenEnabled ? next.settings.screenMode === 'desktop' ? 'Blick auf den Desktop. Ausnahmen abgedeckt. Alles lokal.' : 'Nur freigegebene Apps. Bilder bleiben lokal.' : 'Lokal zu Hause. Bildwahrnehmung aus.'));
  for (const [id, field] of [['comment-interval', 'commentInterval'], ['vision-interval', 'visionInterval']] as const) { if (document.activeElement !== $(id)) $<HTMLInputElement>(id).value = String(next.settings[field]); $(`${id}-value`).textContent = `${next.settings[field]} Sek.`; }
  $<HTMLSelectElement>('vision-quality').value = next.settings.visionQuality; $<HTMLInputElement>('ai-agency').checked = next.settings.aiAgency;
  const mood=moodOf(next); $('mood-name').textContent=MOOD_NAMES[mood]; $('affection-value').textContent=String(Math.round(next.affection)); $('annoyance-value').textContent=String(Math.round(next.social.annoyance));
  $('mood-help').textContent=mood==='sad'?'Er vermisst ein bisschen Nähe. Streicheln, trösten oder zusammen spielen hilft.':mood==='withdrawn'?'Ein wenig Ruhe und eine Versöhnung tun ihm gerade gut.':mood==='annoyed'?'Zu viel Gepiekse. Ein freundlicher Moment bringt euch wieder näher.':mood==='loving'?'Er fühlt sich bei dir gerade besonders geborgen.':'Kleine Momente machen eure Freundschaft aus.';
  $<HTMLSelectElement>('screen-mode').value=next.settings.screenMode; $('app-policy').textContent=next.settings.screenMode==='desktop'?'Häkchen = diese App ausschließen und ihre Fenster abdecken.':'Häkchen = diese App darf Krümel betrachten.';
  $<HTMLInputElement>('sounds').checked=next.settings.sounds; if(document.activeElement!==$('sound-volume'))$<HTMLInputElement>('sound-volume').value=String(Math.round(next.settings.soundVolume*100)); $('sound-volume-value').textContent=`${Math.round(next.settings.soundVolume*100)} %`;
  if(previous.settings.screenMode!==next.settings.screenMode || previous.settings.excludedApps.join()!==next.settings.excludedApps.join())void refreshApps();
  renderWardrobe(); renderHistory(); renderActivity(activity); renderAI(aiStatus); renderMemory(); renderHouse(); renderClock(currentClock);
  $('dock-setup').hidden = world.dock.kind === 'dock' || next.settings.dockSetupDismissed;
  if (previous.settings.size !== next.settings.size || previous.settings.houseSize !== next.settings.houseSize || previous.settings.housePosition !== next.settings.housePosition || previous.settings.windows !== next.settings.windows || levelInfo(previous.xp).level !== level.level) layoutPreview();
}
document.querySelectorAll<HTMLButtonElement>('[data-command]').forEach(button => button.addEventListener('click', () => {
  const command = button.dataset.command as PetCommand; bridge.command(command);
  if (command === 'home' || command === 'sleep') previewMotion.goHome();
  if (command === 'wake' && previewMotion.insideHouse) previewMotion.leaveHouse();
  if (command === 'explore') previewMotion.explore();
}));
$('recall').addEventListener('click', () => { bridge.command('recall'); previewMotion.recall(); }); $('pause').addEventListener('click', () => bridge.command(state.paused ? 'resume' : 'pause')); $('quit').addEventListener('click', () => bridge.quit());
$('clear-chat').addEventListener('click', () => bridge.command('clear-chat'));
async function sendMessage(text: string) {
  text = text.trim(); if (!text || pendingChat) return;
  pendingChat = true; $<HTMLButtonElement>('chat-send').disabled = true; $<HTMLInputElement>('chat-input').value = '';
  const thinking = document.createElement('div'); thinking.className = 'chat-message'; thinking.textContent = state.settings.aiEnabled ? 'Krümel denkt kurz nach …' : 'Krümel spitzt die Ohren …'; $('chat-history').appendChild(thinking); $('chat-history').scrollTop = $('chat-history').scrollHeight;
  try { await bridge.chat(text); }
  catch (error) { notice(error instanceof Error ? error.message : 'Ein kleiner Gedankenstau. Versuch es noch einmal.'); if (!$<HTMLInputElement>('chat-input').value) $<HTMLInputElement>('chat-input').value = text; }
  finally { pendingChat = false; thinking.remove(); $<HTMLButtonElement>('chat-send').disabled = false; $('chat-input').focus(); }
}
$('chat-form').addEventListener('submit', event => { event.preventDefault(); void sendMessage($<HTMLInputElement>('chat-input').value); });
document.querySelectorAll<HTMLButtonElement>('[data-chat]').forEach(button => button.addEventListener('click', () => void sendMessage(button.dataset.chat!)));
function renderAI(status: AIStatus) {
  aiStatus = status;
  $('ai-badge').textContent = !state.settings.aiEnabled ? 'KURZE KLECKSANTWORTEN' : status.phase === 'thinking' ? 'EIN KLEINER GEDANKE …' : status.available ? 'LOKALER KI-KOPF BEREIT' : 'LOKALE KI';
  $('ai-enable').textContent = state.settings.aiEnabled ? 'LOKALE KI AUSSCHALTEN' : 'LOKALE KI EINSCHALTEN';
  $('ai-status').textContent = status.message; $('ai-progress').hidden = status.phase !== 'downloading' && status.phase !== 'starting';
  $('ai-progress').querySelector<HTMLElement>('span')!.style.width = `${status.phase === 'starting' ? 15 : Math.max(2, status.progress * 100)}%`;
  $('ai-retry').hidden = status.phase !== 'error'; $<HTMLButtonElement>('screen-enable').disabled = !state.settings.aiEnabled;
  $('screen-enable').textContent = state.settings.screenEnabled ? 'BILDWAHRNEHMUNG AUSSCHALTEN' : 'BILDWAHRNEHMUNG AKTIVIEREN';
  $('screen-dot').classList.toggle('on', state.settings.screenEnabled); $<HTMLButtonElement>('look-now').disabled = !state.settings.screenEnabled || status.phase === 'thinking';
  $('chat-note').textContent = state.settings.aiEnabled ? 'Deine Unterhaltung bleibt auf diesem Mac. Krümel antwortet mit seinem lokalen Modell.' : 'Kurze Antworten funktionieren immer. Mit lokaler KI wird Krümel gesprächiger.';
  $<HTMLButtonElement>('show-region').disabled = !state.settings.screenEnabled;
  $('ai-latency').textContent = status.lastLatencyMs ? `Letzte Bildreaktion: ${(status.lastLatencyMs / 1000).toFixed(1).replace('.', ',')} Sek. Kleine Bilder sind flotter; häufigere Blicke benötigen mehr Rechenleistung.` : 'Krümel dreht sich schon während der Bildanalyse um. Häufigere Blicke benötigen mehr Rechenleistung.';
  $('attention-status').textContent = status.targetLabel ? `Zuletzt angesehen: ${status.targetLabel}` : 'Er schaut erst hin und reagiert dann.';
}
async function refreshApps() {
  try {
    const apps=await bridge.getApps(),container=$('allowed-apps');container.replaceChildren();const desktop=state.settings.screenMode==='desktop',selected=desktop?state.settings.excludedApps:state.settings.allowedApps;
    const known=new Map(apps.map(a=>[a.bundle,a]));for(const bundle of selected)if(!known.has(bundle))known.set(bundle,{bundle,name:bundle.split('.').at(-1)??bundle});
    for(const app of [...known.values()].filter(a=>!/dashlane|1password|bitwarden|keychain|systempreferences|loginwindow/i.test(a.bundle)).sort((a,b)=>a.name.localeCompare(b.name))){
      const label=document.createElement('label'),checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=selected.includes(app.bundle);checkbox.dataset.bundle=app.bundle;
      checkbox.addEventListener('change',()=>{const values=new Set(desktop?state.settings.excludedApps:state.settings.allowedApps);checkbox.checked?values.add(app.bundle):values.delete(app.bundle);void settings(desktop?{excludedApps:[...values]}:{allowedApps:[...values]});});label.append(checkbox,document.createTextNode(app.name));container.appendChild(label);
    }
    if(!known.size){const p=document.createElement('p');p.className='tiny';p.textContent=desktop?'Alle sichtbaren Apps sind dabei. Öffne eine App und aktualisiere die Liste, um sie auszunehmen.':'Öffne eine App und aktualisiere die Liste.';container.appendChild(p);}
  }catch{notice('Die Liste der offenen Apps ist gerade nicht verfügbar.');}
}
$('screen-mode').addEventListener('change',event=>void settings({screenMode:(event.target as HTMLSelectElement).value as Settings['screenMode']}));
$('refresh-apps').addEventListener('click', () => void refreshApps());
$('ai-enable').addEventListener('click', async () => { if (state.settings.aiEnabled) await settings({ aiEnabled: false }); else { await settings({ aiEnabled: true }); try { await bridge.prepareAI(); } catch {} } });
$('ai-retry').addEventListener('click', () => void bridge.prepareAI().catch(() => {}));
$('screen-enable').addEventListener('click', async () => {
  if (state.settings.screenEnabled) { wantsScreen = false; await settings({ screenEnabled: false }); return; }
  wantsScreen = true;
  try { const granted = world.permissions.capture || await bridge.requestPermission('capture'); if (granted) { await settings({ screenEnabled: true }); wantsScreen = false; } else notice('Bitte erlaube Krümel die Bildschirmaufnahme in den macOS-Einstellungen. Danach hier erneut aktivieren.'); }
  catch { notice('Die macOS-Freigabe ist gerade nicht verfügbar. Bitte öffne die vollständige Mac-App.'); }
});
$('look-now').addEventListener('click', () => void bridge.lookNow().catch(() => notice('Krümel konnte gerade nicht hinschauen.')));
$('accessibility').addEventListener('click', async () => { try { const granted = await bridge.requestPermission('accessibility'); if (!granted) notice('Aktiviere Krümel unter macOS → Datenschutz & Sicherheit → Bedienungshilfen.'); } catch { notice('Die macOS-Freigabe ist gerade nicht verfügbar.'); } });
$('dock-setup-enable').addEventListener('click', () => $('accessibility').click());
$('dock-setup-later').addEventListener('click', () => void settings({ dockSetupDismissed: true }));
$<HTMLSelectElement>('talkativeness').addEventListener('change', event => { const value = (event.target as HTMLSelectElement).value as Settings['talkativeness']; void settings({ talkativeness: value, ...(value !== 'custom' ? { commentInterval: { quiet: 900, normal: 90, chatty: 30 }[value] } : {}) }); });
for (const [id, key] of [['roam', 'roam'], ['windows', 'windows'], ['show-edges', 'showEdges']] as const) $(id).addEventListener('change', event => void settings({ [key]: (event.target as HTMLInputElement).checked }));
function renderWorld(next: World) {
  world = next;
  $('dock-setup').hidden = next.dock.kind === 'dock' || state.settings.dockSetupDismissed;
  const count = next.surfaces.filter(surface => surface.kind === 'window').length;
  $('native-status').textContent = !next.nativeAvailable ? 'Fenstererkennung startet. Krümel hat solange seinen kleinen Steg.' : ['accessibility', 'window'].includes(next.dockSource) ? `Dock erkannt · ${count} sichtbare Fensterkante${count === 1 ? '' : 'n'}.` : `${count} sichtbare Fensterkante${count === 1 ? '' : 'n'}. Für die genaue Dock-Geometrie hilft die macOS-Freigabe. Bis dahin hat er einen sichtbaren Steg.`;
  $('accessibility').textContent = next.permissions.accessibility ? 'DOCK-FREIGABE AKTIV ✓' : 'GENAUE DOCK-KANTE FREIGEBEN ↗';
  $<HTMLButtonElement>('accessibility').disabled = next.permissions.accessibility;
  if (wantsScreen && next.permissions.capture && state.settings.aiEnabled) { wantsScreen = false; void settings({ screenEnabled: true }); }
}
function drawPixels(context: CanvasRenderingContext2D, grid: ReturnType<typeof characterGrid>, scale: number, left = 0, top = 0) {
  grid.forEach((row, y) => row.forEach((color, x) => { if (color) { context.fillStyle = color; context.fillRect(Math.round(left + x * scale), Math.round(top + y * scale), Math.max(1, Math.round(left + (x + 1) * scale) - Math.round(left + x * scale)), Math.max(1, Math.round(top + (y + 1) * scale) - Math.round(top + y * scale))); } }));
}
function renderHouse() {
  const icon = `${state.settings.houseColor}:${state.settings.houseStyle}`;
  document.querySelectorAll<HTMLButtonElement>('[data-house-style]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.houseStyle === state.settings.houseStyle));
    if (icon !== houseIconKey) { const canvas = button.querySelector('canvas')!; canvas.width = 128; canvas.height = 112; const context = canvas.getContext('2d')!; drawPixels(context, houseGrid(state.settings.houseColor, false, false, button.dataset.houseStyle as Settings['houseStyle']), 2); drawPixels(context, houseGrid(state.settings.houseColor, true, false, button.dataset.houseStyle as Settings['houseStyle']), 2); }
  }); houseIconKey = icon;
  if (document.activeElement !== $('house-size')) $<HTMLInputElement>('house-size').value = String(Math.round(state.settings.houseSize * 100));
  $('house-size-value').textContent = `${Math.round(state.settings.houseSize * 100)} %`;
  $<HTMLInputElement>('day-night').checked = state.settings.dayNight;
  const time = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  for (const [id, value] of [['sleep-time', state.settings.sleepTime], ['wake-time', state.settings.wakeTime]] as const) if (document.activeElement !== $(id)) $<HTMLInputElement>(id).value = time(value);
  const fs=state.house.furnitureScale??.8,dark=currentClock.dark??currentClock.night,lit=state.house.lights==='on'||state.house.lights!=='off'&&dark;
  $<HTMLSelectElement>('furniture-style').value=state.house.furnitureStyle??'country';if(document.activeElement!==$('furniture-scale'))$<HTMLInputElement>('furniture-scale').value=String(Math.round(fs*100));$('furniture-scale-value').textContent=`${Math.round(fs*100)} %`;
  $('rabbit-summary').textContent=`Möhrchen · Futter ${Math.round(state.rabbit.hunger)} % · Spiellaune ${Math.round(state.rabbit.joy)} % · Freundschaft ${Math.round(state.rabbit.bond)} %`;
  const key=JSON.stringify([state.house,state.settings.palette,state.settings.hat,state.settings.outfit,levelInfo(state.xp).stage,state.sleeping,currentClock.time,dark]);if(key===housePreviewKey)return;housePreviewKey=key;
  const canvas=$<HTMLCanvasElement>('house-preview'),ctx=canvas.getContext('2d')!;canvas.width=ROOM_WIDTH*4;canvas.height=ROOM_HEIGHT*4;ctx.clearRect(0,0,canvas.width,canvas.height);drawPixels(ctx,roomGrid(state.house,dark),4);
  const hour=Number(currentClock.time.slice(0,2)),minute=Number(currentClock.time.slice(3));
  const items=[...state.house.furniture].sort((a,b)=>(a.kind==='rug'?0:a.y)-(b.kind==='rug'?0:b.y));
  for(const item of items){const info=furnitureInfo(item.kind);drawPixels(ctx,furnitureGrid(item.kind,item.variant,0,lit,hour,minute,state.house.furnitureStyle),4*fs,(item.x-info.width*fs/2)*4,(item.y-info.height*fs)*4);}
  const look={palette:state.settings.palette,hat:state.settings.hat,stage:levelInfo(state.xp).stage,outfit:state.settings.outfit};
  if(state.sleeping){const bed=items.find(i=>i.kind==='bed')!;drawPixels(ctx,sleepingFaceGrid(look),2.32,(bed.x-9*fs)*4-24*2.32/2,(bed.y-9*fs)*4-16*2.32);}
  else drawPixels(ctx,characterGrid('look',0,look),2.8,108*4-24*2.8,ROOM_FLOOR*4-36*2.8);
  drawPixels(ctx,rabbitGrid(0,state.sleeping?'sleep':'idle'),2,162*4-20,104*4-32);
}

function renderMemory() {
  const key = JSON.stringify([state.memory, state.settings.memoryEnabled]); if (key === memoryKey) return; memoryKey = key;
  $<HTMLInputElement>('memory-enable').checked = state.settings.memoryEnabled;
  $('memory-count').textContent = `${state.memory.records.length} ERINNERUNGEN${state.settings.memoryEnabled ? '' : ' · PAUSIERT'}`;
  const list = $('memory-list'); list.replaceChildren();
  if (!state.memory.records.length) { const p = document.createElement('p'); p.className = 'tiny'; p.textContent = 'Hier sammeln sich eure gemeinsamen Entdeckungen und Dinge, die du ihm erzählst.'; list.appendChild(p); }
  for (const record of [...state.memory.records].reverse()) {
    const item = document.createElement('div'); item.className = 'memory-record';
    const content = document.createElement('div'), label = document.createElement('small'), text = document.createElement('p'), forget = document.createElement('button');
    label.textContent = `${record.kind === 'preference' ? 'VON DIR GEMERKT' : record.kind === 'shared' ? 'GEMEINSAM ERLEBT' : 'ENTDECKT'}${record.count > 1 ? ` · ${record.count}×` : ''}`;
    text.textContent = record.text; forget.textContent = '×'; forget.setAttribute('aria-label', `Erinnerung löschen: ${record.text}`); forget.addEventListener('click', () => void bridge.forgetMemory(record.id)); content.append(label, text); item.append(content, forget); list.appendChild(item);
  }
  const interests = $('memory-interests'); interests.replaceChildren();
  Object.entries(state.memory.interests).filter(([, value]) => value >= 8).sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([subject]) => { const chip = document.createElement('span'); chip.textContent = SUBJECT_NAMES[subject as keyof typeof SUBJECT_NAMES]; interests.appendChild(chip); });
}
function renderClock(value: ClockStatus) {
  currentClock = value;
  const phase = value.phase === 'night' ? 'NACHT' : value.phase === 'morning' ? 'GUTEN MORGEN' : value.phase === 'evening' ? 'ABEND' : 'TAG';
  $('clock-summary').textContent = `${value.time} · ${phase}`; $('house-clock').textContent = `${value.phase === 'night' ? '☾' : '☀'} ${value.time} · ${phase}`;
  const awake = value.awakeUntil > Date.now() ? new Date(value.awakeUntil).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '';
  $('clock-detail').textContent = !state.settings.dayNight ? 'Du bestimmst gerade selbst, wann Krümel schlafen geht.' : awake && value.night ? `Heute noch bis ${awake} Uhr wach. Danach geht er wieder ins Bett.` : value.sleeping ? 'Es ist seine Nachtruhe. In der Hütte brennt ein kleines Licht.' : 'Gerade ist aktive Kleckszeit. Abends zieht er sich von selbst zurück.';
}
$('furniture-style').addEventListener('change',event=>void bridge.setHouse({...state.house,furnitureStyle:(event.target as HTMLSelectElement).value as PetState['house']['furnitureStyle']}));
let furnitureTimer:ReturnType<typeof setTimeout>;$('furniture-scale').addEventListener('input',event=>{clearTimeout(furnitureTimer);const value=Number((event.target as HTMLInputElement).value);$('furniture-scale-value').textContent=`${value} %`;furnitureTimer=setTimeout(()=>void bridge.setHouse({...state.house,furnitureScale:value/100}),120);});
$('sounds').addEventListener('change',event=>void settings({sounds:(event.target as HTMLInputElement).checked}));
$('sound-volume').addEventListener('input',event=>void settings({soundVolume:Number((event.target as HTMLInputElement).value)/100}));
$('sound-preview').addEventListener('click',()=>{if(state.settings.sounds)homeSounds.play('bonus');else notice('Schalte die Aktionsgeräusche ein, um sie auszuprobieren.');});
$('enter-house').addEventListener('click', () => bridge.command('open-house')); $('house-open').addEventListener('click', () => bridge.command('open-house'));
$('stay-awake').addEventListener('click', () => bridge.command('stay-awake'));
$('show-region').addEventListener('click', () => bridge.showRegion());
$('memory-clear').addEventListener('click', () => void bridge.forgetMemory()); $('memory-enable').addEventListener('change', event => void settings({ memoryEnabled: (event.target as HTMLInputElement).checked }));
$('memory-open').addEventListener('click', () => $('memory-card').scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
$('ai-agency').addEventListener('change', event => void settings({ aiAgency: (event.target as HTMLInputElement).checked }));
$('day-night').addEventListener('change', event => void settings({ dayNight: (event.target as HTMLInputElement).checked }));
for (const [id, field] of [['sleep-time', 'sleepTime'], ['wake-time', 'wakeTime']] as const) $(id).addEventListener('change', event => { const parts = (event.target as HTMLInputElement).value.split(':').map(Number); if (parts.length === 2 && parts.every(Number.isFinite)) void settings({ [field]: parts[0] * 60 + parts[1] }); });
document.querySelectorAll<HTMLButtonElement>('[data-house-style]').forEach(button => button.addEventListener('click', () => void settings({ houseStyle: button.dataset.houseStyle as Settings['houseStyle'] })));
$('vision-quality').addEventListener('change', event => void settings({ visionQuality: (event.target as HTMLSelectElement).value as Settings['visionQuality'] }));
for (const [id, field, divisor] of [['house-size', 'houseSize', 100], ['comment-interval', 'commentInterval', 1], ['vision-interval', 'visionInterval', 1]] as const) {
  let timer: ReturnType<typeof setTimeout>; $(id).addEventListener('input', event => { clearTimeout(timer); const value = Number((event.target as HTMLInputElement).value); $(`${id}-value`).textContent = field === 'houseSize' ? `${value} %` : `${value} Sek.`; timer = setTimeout(() => void settings({ [field]: value / divisor, ...(field === 'commentInterval' ? { talkativeness: 'custom' as const } : {}) }), 120); });
}
bridge.onClock(value => { renderClock(value); renderHouse(); });
bridge.onAttention(value => { currentAttention = value; if (value) $('attention-status').textContent = value.phase === 'ready' ? `Schaut auf: ${value.label}` : `Schaut sich ${value.label} an …`; });
bridge.onState(renderState); bridge.onWorld(renderWorld); bridge.onActivity(renderActivity); bridge.onAIStatus(renderAI);
await arcade.init(); renderState(state); renderWorld(world); setTab(pendingTab); layoutPreview();
