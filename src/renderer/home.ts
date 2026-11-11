import { Application } from 'pixi.js';
import { stateLabel } from '../core/state.ts';
import type { PetCommand, PetState, Pose } from '../shared/types.ts';
import { PixelPet } from './sprite.ts';

const bridge = window.kruemel;
let state: PetState = await bridge.getState();
const preview = document.querySelector<HTMLDivElement>('#preview')!;
const app = new Application();
await app.init({ resizeTo: preview, backgroundAlpha: 0, antialias: false, resolution: window.devicePixelRatio || 1, autoDensity: true, roundPixels: true, preference: 'webgl' });
preview.appendChild(app.canvas); app.ticker.maxFPS = 15;
const pet = new PixelPet(5);
app.stage.addChild(pet);
let clock = 0;
app.ticker.add(ticker => {
  clock += Math.min(ticker.deltaMS / 1000, .1);
  const reaction = state.reaction && state.reaction.until > Date.now() ? state.reaction : null;
  const pose: Pose = state.sleeping ? 'sleep' : reaction?.kind === 'feed' ? 'eat' : reaction?.kind === 'pet' || reaction?.kind === 'play' ? 'happy' : 'idle';
  pet.pose(pose, pose === 'idle' ? (clock % 4 > 3.8 ? 3 : 0) : Math.floor(clock * 3) % 2);
  pet.position.set(Math.round(preview.clientWidth / 2 + 7), preview.clientHeight - 30 - (reaction?.kind === 'play' ? Math.round(Math.abs(Math.sin(clock * 5)) * 12) : 0));
});

for (const key of ['fullness', 'joy', 'energy'] as const) {
  const meter = document.getElementById(key)!;
  for (let i = 0; i < 12; i++) meter.appendChild(document.createElement('span'));
}
function update(next: PetState) {
  state = next;
  document.getElementById('state-label')!.textContent = stateLabel(next);
  for (const key of ['fullness', 'joy', 'energy'] as const) {
    const value = Math.round(next[key]);
    const meter = document.getElementById(key)!;
    meter.setAttribute('aria-valuenow', String(value));
    document.getElementById(`${key}-value`)!.textContent = String(value);
    [...meter.children].forEach((segment, i) => segment.classList.toggle('filled', i < Math.ceil(value / 100 * 12)));
  }
  document.getElementById('sleep-label')!.textContent = next.sleeping ? 'AUFWECKEN' : 'NICKERCHEN';
  document.getElementById('sleep-detail')!.textContent = next.sleeping ? 'Zurück ins Klecksleben' : 'Ab ins Traumland';
  document.getElementById('sleep')!.dataset.command = next.sleeping ? 'wake' : 'sleep';
  document.getElementById('focus')!.setAttribute('aria-pressed', String(next.focused));
  document.getElementById('focus-detail')!.textContent = next.focused ? 'An. Ich halte leise Wache.' : 'Du arbeitest. Ich chille.';
  document.getElementById('pause')!.textContent = next.paused ? 'ZURÜCKHOLEN' : 'AUSZEIT';
  document.getElementById('preview-zzz')!.hidden = !next.sleeping;
  if (next.reaction && next.reaction.until > Date.now()) document.getElementById('comment-text')!.textContent = next.reaction.text;
  const status = document.querySelector<HTMLDivElement>('.online')!;
  const label = next.paused ? 'KLEINE AUSZEIT' : next.sleeping ? 'SCHLÄFT GEMÜTLICH' : next.focused ? 'FOKUSMODUS AKTIV' : Math.min(next.fullness, next.energy, next.joy) < 25 ? 'ZEIT FÜR ZUWENDUNG' : 'ALLES IM GRÜNEN';
  status.replaceChildren(Object.assign(document.createElement('span'), {}), document.createTextNode(label));
}
document.querySelectorAll<HTMLButtonElement>('[data-command]').forEach(button => button.addEventListener('click', () => bridge.command(button.dataset.command as PetCommand)));
document.getElementById('recall')!.addEventListener('click', () => bridge.command('recall'));
document.getElementById('pause')!.addEventListener('click', () => bridge.command(state.paused ? 'resume' : 'pause'));
document.getElementById('quit')!.addEventListener('click', () => bridge.quit());
bridge.onState(update);
update(state);
