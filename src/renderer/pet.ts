import { paintIntention } from '../shared/intention-art.ts';
import { activeWeather, daylight } from '../core/weather.ts';
import { Application, Graphics, type Sprite } from 'pixi.js';
import { contains } from '../shared/geometry.ts';
import { levelInfo, petScale } from '../core/state.ts';
import { Motion } from '../core/motion.ts';
import { moodOf } from '../core/emotions.ts';
import { DesktopItems } from './items.ts';
import { Playground } from './playground.ts';
import { SoundBank } from './sound.ts';
import { approachSurface, Gaze } from '../core/attention.ts';
import type { Attention, LookDirection, Pose, Rect } from '../shared/types.ts';
import { makeGlyph, makeShadow, PixelHouse, PixelPet } from './sprite.ts';
import { HouseInterior } from './room.ts';
import { PetActions } from './radial.ts';
import { avatarIsAt, transferPoint } from '../core/avatar.ts';
import { DanceDirector } from '../core/dance.ts';

const bridge = window.kruemel;
let musicFrame=await bridge.getMusic();bridge.onMusic(frame=>musicFrame=frame);
let [state, world, attention, houseView, clockStatus] = await Promise.all([bridge.getState(), bridge.getWorld(), bridge.getAttention(), bridge.getHouseView(), bridge.getClock()]);
let avatar=await bridge.getAvatar();
const app = new Application();
await app.init({ resizeTo: window, backgroundAlpha: 0, antialias: false, resolution: devicePixelRatio || 1, autoDensity: true, roundPixels: true, preference: 'webgl' });
document.body.prepend(app.canvas); app.stage.sortableChildren = true;
app.canvas.setAttribute('aria-label', 'Krümel und sein kleines Haus auf dem Desktop');
const appearance = () => ({ palette: state.settings.palette, hat: state.settings.hat, stage: levelInfo(state.xp).stage, outfit: state.settings.outfit, mood: moodOf(state) });
const body = () => ({ height: 36 * petScale(state), footHalfWidth: 9 * petScale(state) });
const motion = new Motion(world, body()), gaze = new Gaze(); gaze.observe(attention);
const dance=new DanceDirector();
const pet = new PixelPet(petScale(state), appearance()), house = new PixelHouse(), shadow = makeShadow(), edges = new Graphics();
const sounds = new SoundBank(() => state.settings, () => state.paused || !!world.locked);
const interior = new HouseInterior(bridge,sounds);
interior.zone=state.room.zone??'home';
interior.setExpanded(houseView);
const items = new DesktopItems(app, bridge, () => world, () => state, motion, sounds, () => interior.expanded, report);
const playground=new Playground(app,bridge,()=>state,()=>world,motion,sounds,()=>interior.expanded,report);
const snacks = items.cookies;
const actions=new PetActions(bridge,report);
let journey:{token:string;from:{x:number;y:number};to:{x:number;y:number};elapsed:number}|null=null;
let returningToken:string|null=null;
let houseFlight:{from:{x:number;y:number};age:number;duration:number}|null=null,houseArrival:{x:number;y:number}|undefined;
function flyIntoHouse(){if(motion.insideHouse||houseFlight||motion.mode==='held'||avatar.phase!=='desktop')return;actions.close();episode=null;windup=null;dance.cancel(motion);houseFlight={from:{x:motion.x,y:motion.y},age:0,duration:Math.max(.7,Math.min(1.6,Math.abs(motion.x-world.house.x)/700+.7))};}
if (state.room.inside) { motion.restoreInside();interior.zone=state.room.zone??'home'; interior.entered(state.room.x); }
edges.zIndex = 0; house.back.zIndex = 1; shadow.zIndex = 2; house.resident.zIndex=3;house.front.zIndex = 4; interior.zIndex = 5; house.face.zIndex = 7; pet.zIndex = 8;
app.stage.addChild(edges, house.back, shadow, house.resident, house.front, interior, house.face, pet);
const speech = document.querySelector<HTMLDivElement>('#speech')!, speechText = document.querySelector<HTMLParagraphElement>('#speech-text')!, responses = document.querySelector<HTMLDivElement>('#responses')!;
const close = document.querySelector<HTMLButtonElement>('#dismiss')!,feedback=document.querySelector<HTMLDivElement>('#speech-feedback')!;
let clock = 0, lastReport = 0, lastZ = 0, lastHeart = 0, lastStroke = 0, strokeDistance = 0, dismissed = -1, previousMode = motion.mode;
let lastPointer = { x: -1, y: -1 }, velocity = 0, lastGlance = 0, welcomePending = false, lastView: LookDirection = 'front';
let houseClick: ReturnType<typeof setTimeout>;
let press: { x: number; y: number; footX: number; footY: number; pointer: number; kind: 'pet' | 'house' | 'room' | 'item' | 'prop' } | null = null;
let gag:{kind:'hat'|'lean'|'squeak';at:number}|null=null,windup:{at:number;action:'explore'|'walk';x:number}|null=null,nextSqueak=45;
let episode:{kind:'detective'|'artist'|'botanist';phase:'inspect'|'notes'|'watch'|'home'|'solved';at:number;inspired?:boolean}|null=null;
let musicDancing=false,musicQuietUntil=0,lastMusicBeat=0;
let dragging = false;
let displayedPose: Pose = motion.pose;
const particles: { sprite: Sprite; life: number; duration: number; vx: number; vy: number; gravity?: number }[] = [];
const petRect = (): Rect => motion.flight==='parachute'?{x:motion.x-29*petScale(state),y:motion.y-60*petScale(state),width:58*petScale(state),height:64*petScale(state)}:({ x: motion.x - 17 * petScale(state), y: motion.y - 36 * petScale(state), width: 34 * petScale(state), height: (['perch','hang'].includes(displayedPose) ? 45 : 38) * petScale(state) });
const houseRect = (): Rect => ({ x: world.house.x - 80 * state.settings.houseSize, y: world.house.y - 140 * state.settings.houseSize, width: 160 * state.settings.houseSize, height: 140 * state.settings.houseSize });
const thought=document.createElement('div'),thoughtCanvas=document.createElement('canvas');thought.id='pet-intent';thought.hidden=true;thought.appendChild(thoughtCanvas);document.body.appendChild(thought);let thoughtKey='';
const petHit = (x: number, y: number) => !interior.expanded && motion.insideHouse ? contains({ x: world.house.x - 26 * state.settings.houseSize, y: world.house.y - 48 * state.settings.houseSize, width: 52 * state.settings.houseSize, height: 40 * state.settings.houseSize }, x, y) : !motion.insideHouse && contains(petRect(), x, y);
const hutHit = (x: number, y: number) => !interior.expanded && contains(houseRect(), x, y);
function anchor() { return interior.expanded && motion.insideHouse ? interior.footPoint() : { x: motion.x, y: motion.y }; }
function addParticle(kind: Parameters<typeof makeGlyph>[0], x: number, y: number, vx = 0, vy = -25, life = 1.6, gravity?: number) {
  const sprite = makeGlyph(kind); sprite.position.set(x, y); sprite.zIndex = 15;
  app.stage.addChild(sprite); particles.push({ sprite, life, duration: life, vx, vy, gravity }); return sprite;
}
function hearts() { if (clock - lastHeart < .5) return; lastHeart = clock; const a = anchor(); for (let i = 0; i < 3; i++) addParticle('heart', a.x - 20 + i * 20, a.y - 65, (i - 1) * 9); }
function report() {
  const regions: Rect[] = interior.expanded ? [interior.rect] : [houseRect()];
  const tools = interior.toolRect(); if (tools) regions.push(tools);
  regions.push(...actions.regions());
  if (!motion.insideHouse&&avatarIsAt(avatar,'desktop')) regions.push(petRect());
  if (!speech.hidden) for (const element of [close, ...responses.querySelectorAll('button')]) { const r = element.getBoundingClientRect(); if (r.width && r.height) regions.push({ x: r.x, y: r.y, width: r.width, height: r.height }); }
  regions.push(...items.regions(),...playground.regions()); items.reportPositions();
  bridge.reportRegion({ regions, dragging: dragging || interior.dragging || items.dragging || playground.dragging });
  bridge.reportActivity({ mode: avatar.phase==='mounted'?avatar.place:motion.mode, pose: displayedPose, surfaceId: motion.supportId, x: motion.x, y: motion.y, insideHouse: avatar.phase==='desktop'&&motion.insideHouse,
    routine:interior.daily.kind??undefined,routineStep:interior.daily.active?interior.daily.index:undefined,roomX: interior.life.x,roomZone:interior.zone, roomAction: !motion.insideHouse?'wander':interior.life.resting ? 'bed' : interior.life.moving ? 'wander' : interior.life.action, view: lastView,
    attentionLabel: items.gazeTarget ? 'Fangspiel' : attention?.label, cookie: items.gazeTarget?.physics.id, windowId: motion.hangingWindowId ?? motion.support?.windowId, mood: moodOf(state) });
}
function recall() { episode=null;windup=null;gag=null;actions.close();if (press && app.canvas.hasPointerCapture(press.pointer)) app.canvas.releasePointerCapture(press.pointer); press = null; dragging = false; motion.recall(); report(); }
bridge.onRecall(recall);
bridge.onWorld(next => { world = next; playground.terrain(true); });
bridge.onClock(next => { clockStatus = next; });
bridge.onHouseView(expanded => { houseView = expanded; interior.setExpanded(expanded); if (expanded) flyIntoHouse();else{if(houseFlight){houseFlight=null;motion.dropFrom(motion.x,motion.y);motion.goHome();}if(motion.insideHouse)motion.insideDuration=0;} report(); });

bridge.onAttention(next => { attention = next; gaze.observe(next); });
bridge.onAvatar(next=>{
  if(next.phase!=='desktop'){houseFlight=null;episode=null;gag=null;windup=null;dance.cancel(motion);}
  avatar=next;actions.close();
  if(next.phase==='departing'&&next.point){
    const a=anchor();journey={token:next.token,from:a,to:{x:Math.max(25,Math.min(world.bounds.width-25,next.point.x-world.bounds.x)),y:Math.max(body().height,Math.min(world.bounds.height-15,next.point.y-world.bounds.y))},elapsed:0};
    returningToken=null;motion.hold();motion.dragTo(a.x,a.y);
  }else if(next.phase==='returning'){
    journey=null;const p=next.point??{x:world.bounds.x+world.house.x-100,y:world.bounds.y+world.house.y-150};motion.dropFrom(p.x-world.bounds.x,p.y-world.bounds.y);returningToken=next.token;
  }else if(next.phase==='desktop'){returningToken=null;journey=null;}
  if(next.phase==='mounted'){pet.visible=false;shadow.visible=false;house.face.visible=false;house.resident.visible=false;speech.hidden=true;app.canvas.dataset.petVisible='false';app.render();}
  report();
});
bridge.onState(next => {
  const changed = next.reaction && next.reaction.id !== state.reaction?.id;
  state = next; pet.configure(petScale(state), appearance()); motion.setBody(body());
  if(!state.settings.physicalHumor)gag=null;
  if(!state.settings.stories||!state.settings.aiAgency||state.focused||state.paused||!state.settings.aiEnabled)episode=null;
  if (changed) {
    if (next.reaction?.source === 'model') gaze.comment();
    if (next.reaction?.kind === 'evolve') { motion.trick('proud'); for (let i = 0; i < 10; i++) addParticle('star', motion.x, motion.y - 50, (i - 4.5) * 20, -20 - (i % 3) * 12, 2.5); }
  }
});
function aiIntent(intent: string) {
  if (dance.engaged || motion.homeGoal || !state.settings.aiAgency || state.focused || state.sleeping || state.paused || items.gazeTarget || interior.expanded || motion.mode === 'held') return;
  if (intent === 'approach' && attention) { const target = approachSurface(world, attention, body().footHalfWidth); motion.travelTo(target.surface.id, target.x); }
  else if (intent === 'sit') motion.trick('sit');
  else if (intent === 'celebrate') motion.trick('dance');
  else if (intent === 'rest') { motion.goHome(); if (motion.insideHouse) motion.insideDuration = -45; }
  else if (intent === 'watch') {
    if (motion.insideHouse) motion.leaveHouse();
    else if(attention){const target=approachSurface(world,attention,body().footHalfWidth);if(Math.abs(target.x-motion.x)>90||motion.supportId!==target.surface.id)motion.travelTo(target.surface.id,target.x);else motion.trick(attention.subject==='code'||attention.subject==='text'?'think':'look');}
  } else if (intent === 'ignore' && attention) { gaze.observe(null); motion.insideDuration = 0; }
}
bridge.onIntent(intent => {
  if(['affection','hop','tickle','tease','comfort','apologize','snack','recall','explore','trick','home','wake','welcome','hibernate','hang'].includes(intent)){musicQuietUntil=clock+8;if(!['home','hibernate'].includes(intent))interior.cancelDaily();interior.quietMusic();dance.cancel(motion);}
  if(intent.startsWith('room-plan:')){if(motion.insideHouse)interior.plan(intent.slice(10));return;}
  if(intent==='house-upgrade'){for(let i=0;i<9;i++)addParticle('star',world.house.x+(i-4)*11,world.house.y-70,(i-4)*7,-30,2);return;}
  if(intent.startsWith('story:')){
    const parts=intent.split(':');
    if(parts[1]==='stop'){episode=null;return;}
    if(dance.engaged)return;
    if(!state.settings.stories||!state.settings.aiAgency||state.focused||state.sleeping||state.paused||avatar.phase!=='desktop'||interior.expanded)return;
    if(['detective','artist','botanist'].includes(parts[1])){episode={kind:parts[1] as 'detective',phase:'inspect',at:clock};aiIntent('approach');}
    else if(parts[1]==='solved'){episode={kind:'detective',phase:'solved',at:clock};motion.trick('dance');for(let i=0;i<6;i++)addParticle('star',motion.x,motion.y-50,(i-3)*16,-40,1.5);}
    else if(episode&&parts[1]==='notes'){episode.phase='notes';if(motion.support)motion.trick('read');}
    else if(episode&&parts[1]==='watch'){episode.phase='watch';aiIntent('watch');}
    else if(episode&&parts[1]==='home'){episode.phase='home';motion.goHome();}
    return;
  }
  if (intent === 'hop') motion.hop();
  else if (intent === 'affection') { hearts();gaze.greet();sounds.play('pet');if(state.settings.physicalHumor)gag={kind:'lean',at:clock}; }
  else if (intent === 'explore') {episode=null;if(state.settings.physicalHumor&&motion.support){motion.trick('stretch');windup={at:clock+.8,action:'explore',x:0};}else motion.explore();}
  else if (intent === 'trick') {if(state.settings.physicalHumor)gag={kind:state.settings.hat==='none'?'lean':'hat',at:clock};motion.trick();}
  else if (intent === 'celebrate'&&!dance.engaged) motion.trick('dance');
  else if (intent === 'home') {if(interior.expanded)flyIntoHouse();else motion.goHome();}
  else if (intent === 'wake') motion.wake();
  else if (intent === 'welcome') { motion.wake(); gaze.greet(Date.now(), 6500); welcomePending = true; }
  else if (intent === 'hibernate') { motion.restoreInside(); interior.entered(); items.clearCookies(); }
  else if (intent.startsWith('cookie-expired:')) items.removeCookie(intent.slice(15));
  else if (intent === 'snack') { motion.wake(); gaze.frontUntil = 0; }
  else if (intent === 'hang') { if (motion.hangFrom()) sounds.play('jump'); else motion.trick('stretch'); }
  else if (intent === 'tease') { motion.trick('annoyed'); sounds.play('tease'); gaze.greet(); }
  else if (intent === 'tickle') { motion.trick(moodOf(state) === 'annoyed' ? 'annoyed' : 'roll'); sounds.play('pet'); }
  else if (intent === 'withdraw') { motion.goHome(); sounds.play('sad'); }
  else if (intent === 'comfort') { if (!state.sleeping) { motion.wake(); motion.trick('love'); } hearts(); gaze.greet();sounds.play('pet');if(state.settings.physicalHumor)gag={kind:'lean',at:clock}; }
  else if (intent === 'mischief') { motion.trick('sulk'); sounds.play('tease'); }
  else if (intent === 'clean') { sounds.play('clean'); }
  else if (intent === 'rabbit-feed' || intent === 'rabbit-play') { interior.rabbitAction(intent === 'rabbit-feed' ? 'feed' : 'play'); sounds.play('rabbit'); }
  else if (intent.startsWith('ai:')) aiIntent(intent.slice(3));
});
close.addEventListener('click', () => { dismissed = state.reaction?.id ?? -1; speech.hidden = true; report(); });
function updateSpeech() {
  const reaction = state.reaction && state.reaction.until > Date.now() && state.reaction.id !== dismissed ? state.reaction : null;
  speech.hidden = !reaction || state.paused || !!world.locked || avatar.phase==='mounted' || actions.open;
  if (!reaction || speech.hidden) return;
  if (speech.dataset.id !== String(reaction.id)) {
    speech.dataset.id = String(reaction.id); speechText.textContent = reaction.text;
    responses.replaceChildren();feedback.replaceChildren();
    if (reaction.wish) {
      const options = reaction.wish === 'food' ? [['feed', 'Keks geben']] : reaction.wish === 'play' ? [['game', 'Spielen']] : reaction.wish === 'sleep' ? [['sleep', 'Schlaf gut']] : [['pet', 'Streicheln']]; options.push(['later', 'Gleich']);
      for (const [command, label] of options) { const button = document.createElement('button'); button.textContent = label; button.addEventListener('click', () => { if (command === 'game') bridge.openHome('game'); else bridge.command(command as 'feed' | 'sleep' | 'pet' | 'later'); }); responses.appendChild(button); }
    }
    if(reaction.source==='model'&&state.settings.memoryEnabled){for(const[kind,label,symbol]of [['more','Mehr davon','+'],['silly','Zu albern','−']]as const){const b=document.createElement('button');b.textContent=symbol;b.title=label;b.setAttribute('aria-label',`Humor: ${label}`);b.disabled=state.life.humor.seen.includes(reaction.id);b.addEventListener('click',()=>{void bridge.humorFeedback(reaction.id,kind);feedback.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.disabled=true);});feedback.appendChild(b);}}
  }
  const a = anchor(), anchorY = motion.insideHouse && !interior.expanded ? world.house.y - 140 * state.settings.houseSize : a.y - (interior.expanded && motion.insideHouse ? 70 : body().height);
  feedback.hidden=!state.settings.memoryEnabled;
  const h=speech.offsetHeight,w=speech.offsetWidth,left=Math.max(8,Math.min(innerWidth-w-8,a.x-w/2)),above=anchorY-h-13>5;
  speech.style.left=`${Math.round(left)}px`;speech.style.top=`${Math.round(above?anchorY-h-13:Math.min(innerHeight-h-8,a.y+13))}px`;speech.dataset.side=above?'above':'below';speech.style.setProperty('--tail-x',`${Math.max(10,Math.min(w-20,a.x-left-4))}px`);
}
app.canvas.addEventListener('pointerdown', event => {
  musicQuietUntil=clock+8;
  if (event.button !== 0) return;
  const item = items.down(event.clientX, event.clientY),prop=!item&&!(motion.mode==='playground'&&petHit(event.clientX,event.clientY))&&playground.down(event.clientX,event.clientY), room = !item&&!prop && interior.down(event.clientX, event.clientY);
  const kind = item ? 'item' :prop?'prop': room ? 'room' : petHit(event.clientX, event.clientY) ? 'pet' : hutHit(event.clientX, event.clientY) ? 'house' : null;
  if (!kind || !avatarIsAt(avatar,'desktop')&&kind==='pet') return;actions.close(); event.preventDefault();
  windup=null;episode=null;press = { x: event.clientX, y: event.clientY, footX: motion.x, footY: motion.y, pointer: event.pointerId, kind }; app.canvas.setPointerCapture(event.pointerId);
});
app.canvas.addEventListener('pointermove', event => {
  interior.hover(event.clientX,event.clientY);
  if (press?.kind === 'item') { items.move(event.clientX, event.clientY); report(); }
  else if(press?.kind==='prop'){playground.move(event.clientX,event.clientY);report();}
  else if (press?.kind === 'room') { interior.move(event.clientX, event.clientY); report(); }
  else if (press?.kind === 'pet') {
    const dx = event.clientX - press.x, dy = event.clientY - press.y;
    if (dragging || Math.hypot(dx, dy) > 6) {
      if (!dragging) { houseFlight=null;if (state.sleeping) bridge.command('wake'); motion.hold(); } dragging = true; velocity = (event.clientX - lastPointer.x) * 30;
      motion.dragTo(press.footX + dx, press.footY + dy); report();
    }
  } else if (!press && petHit(event.clientX, event.clientY)) {
    const distance = Math.hypot(event.clientX - lastPointer.x, event.clientY - lastPointer.y); if (distance < 45) strokeDistance += distance;
    if (strokeDistance > 22 && clock - lastStroke > 1.8) { lastStroke = clock; strokeDistance = 0; bridge.command('pet'); }
  } else strokeDistance = 0;
  app.canvas.style.cursor = items.dragging || interior.dragging ? 'grabbing' : items.hit(event.clientX, event.clientY) ? 'grab' : interior.expanded && contains(interior.rect, event.clientX, event.clientY) ? interior.editing ? 'move' : 'pointer' : petHit(event.clientX, event.clientY) ? dragging ? 'grabbing' : 'grab' : hutHit(event.clientX, event.clientY) ? 'pointer' : 'default';
  lastPointer = { x: event.clientX, y: event.clientY };
});
function release(cancelled = false) {
  if (!press) return;
  const before = press, carried = dragging; press = null; dragging = false;
  if (app.canvas.hasPointerCapture(before.pointer)) app.canvas.releasePointerCapture(before.pointer);
  if (before.kind === 'item') { items.up(cancelled); report(); return; }
  if(before.kind==='prop'){playground.up(cancelled);report();return;}
  if (before.kind === 'room') interior.up();
  else if (carried) motion.release(velocity);
  else if (!cancelled && before.kind === 'house') { clearTimeout(houseClick); houseClick = setTimeout(() => bridge.command(motion.insideHouse ? 'wake' : 'home'), 330); }
  else if (!cancelled) { gaze.greet(); if (state.sleeping) bridge.command('wake'); else { bridge.command('pet'); motion.hop(); } }
  report();
}
app.canvas.addEventListener('pointerup', () => release()); app.canvas.addEventListener('pointercancel', () => release(true)); app.canvas.addEventListener('lostpointercapture', () => { if (press) release(true); });
app.canvas.addEventListener('dblclick', event => { if (hutHit(event.clientX, event.clientY)) { clearTimeout(houseClick); bridge.command('open-house'); } else if (petHit(event.clientX, event.clientY)) bridge.openHome(); });
app.canvas.addEventListener('contextmenu', event => { event.preventDefault(); if (petHit(event.clientX, event.clientY) || hutHit(event.clientX, event.clientY)) bridge.openMenu(); });
window.addEventListener('pointermove',event=>{lastPointer={x:event.clientX,y:event.clientY};});

app.ticker.add(ticker => {
  const dt = Math.min(.08, ticker.deltaMS / 1000); clock += dt;
  const paused = state.paused || !!world.locked;
  const fps = paused ? 1 : avatar.phase==='mounted'?6:musicDancing || interior.expanded || snacks.length || items.dragging || playground.dragging || !['idle', 'inside'].includes(motion.mode) ? 30 : motion.insideHouse ? 12 : 20;
  if (app.ticker.maxFPS !== fps) app.ticker.maxFPS = fps;
  const reaction = state.reaction && state.reaction.until > Date.now() ? state.reaction : null;
  const snack = items.target;
  const desktop=avatar.phase==='desktop';
  const beat=dance.update(musicFrame,state.settings,desktop&&!paused&&!state.sleeping&&!state.focused&&!motion.insideHouse&&!['held','hang','swing','entering','leaving','playground'].includes(motion.mode)&&!journey&&!press&&!actions.holding&&!items.target&&!items.busy&&!playground.busy&&clock>musicQuietUntil&&(!reaction||['autonomy','ai'].includes(reaction.kind)),motion,world);
  if(dance.engaged){episode=null;gag=null;windup=null;}
  if(windup&&clock>=windup.at&&!paused){const action=windup;windup=null;if(!press&&desktop){if(action.action==='explore')motion.explore();else motion.walkTo(action.x);}}
  if(episode&&(clock-episode.at>190||episode.phase==='solved'&&clock-episode.at>5))episode=null;
  if(episode?.phase==='home'&&motion.insideHouse&&!episode.inspired){episode.inspired=true;interior.inspiration(episode.kind==='artist'?'artist':'botanist');}
  if(state.settings.physicalHumor&&clock>nextSqueak&&motion.mode==='walk'&&!press&&!items.target&&!episode&&!playground.busy){nextSqueak=clock+60+Math.random()*40;windup={at:clock+1.2,action:'walk',x:motion.targetX};motion.trick('look');gag={kind:'squeak',at:clock};sounds.play('squeak');}
  playground.update(dt,desktop&&!paused,!!press||actions.open||!!items.target||items.busy||!!episode||!!windup||dance.engaged);
  const menuAllowed=desktop&&!paused&&!state.sleeping&&!press&&!items.dragging&&!interior.expanded&&!motion.insideHouse&&!journey&&!motion.homeGoal&&!motion.travelGoal&&motion.mode==='idle';
  actions.update(lastPointer.x,lastPointer.y,menuAllowed&&contains(petRect(),lastPointer.x,lastPointer.y),anchor(),menuAllowed,body().height,motion.supportId===world.dock.id||motion.y-body().height*.5+101>world.dock.y-6?world.dock.y:undefined);
  if (snack && snack.physics.surfaceId && !state.sleeping && !paused && desktop&&!actions.open&&!items.dragging && !snack.physics.eating && motion.mode !== 'held') motion.travelTo(snack.physics.surfaceId, snack.physics.x, 150);
  if(journey&&!paused){journey.elapsed+=dt;const t=journey.elapsed/.9,p=transferPoint(journey.from,journey.to,t);motion.x=p.x;motion.y=p.y;if(t>=1){const token=journey.token;journey=null;bridge.avatarArrived(token);}}
  else if(!houseFlight)motion.tick(dt, { sleeping: state.sleeping, focused: state.focused, paused:paused||avatar.phase==='mounted'||avatar.phase==='departing'||actions.holding, roam: state.settings.roam, busy: !!reaction || press !== null || !!items.target || items.busy||!!episode || playground.busy||dance.engaged, keepInside: interior.expanded || interior.daily.active || interior.life.busy || episode?.phase==='home' });
  if(returningToken&&motion.support&&['land','idle','walk'].includes(motion.mode)){const token=returningToken;returningToken=null;bridge.avatarArrived(token);if(houseView)flyIntoHouse();}
  if (previousMode !== motion.mode && motion.mode === 'land') {sounds.play('land');if(state.settings.physicalHumor&&!gag&&Math.random()<.4&&state.settings.hat!=='none')gag={kind:'hat',at:clock};}
  if (previousMode !== motion.mode && motion.mode === 'jump') sounds.play('jump');
  if (previousMode !== motion.mode && motion.mode === 'land') for (let i = 0; i < 5; i++) addParticle('dust', motion.x + (i - 2) * 12, motion.y - 2, (i - 2) * 20, -7, .45);
  if (previousMode !== 'inside' && motion.insideHouse) {interior.entered(houseArrival?.x,houseArrival?.y);houseArrival=undefined;}
  previousMode = motion.mode;
  interior.update(state, world, clockStatus, dt, desktop&&motion.insideHouse,clock>musicQuietUntil&&!press&&!actions.open?musicFrame:undefined);
  if(houseFlight&&!paused){const f=houseFlight;f.age+=dt;const t=Math.min(1,f.age/f.duration),entry=interior.entrance(),p=transferPoint(f.from,entry,t);motion.x=p.x;motion.y=p.y;motion.facing=entry.x>=f.from.x?1:-1;if(t>=1){houseArrival=entry.local;motion.restoreInside();houseFlight=null;}}
  const dancing=!!beat||interior.dancing;
  if(dancing&&!musicDancing)bridge.lifeEvent('music');musicDancing=dancing;
  if(beat&&beat.beatAt!==lastMusicBeat){lastMusicBeat=beat.beatAt;if(particles.length<24){const note=addParticle('music',motion.x+24,motion.y-52,12,-18,.9);note.scale.set(1.4);}}
  if (welcomePending && motion.mode === 'idle' && !items.gazeTarget) { motion.trick('wave'); welcomePending = false; }
  items.update(dt, paused||!desktop, clock);
  const bite=items.takeBite();if(bite)for(let i=0;i<3;i++){const crumb=addParticle('dust',bite.x,bite.y,(i-1)*18,-12-i*4,.45,100);crumb.tint=i%2?'#c99e66':'#96704b';crumb.scale.set(.65);}
  let pose: Pose = motion.pose;
  if(episode&&motion.mode==='idle')pose=episode.phase==='notes'?'read':episode.phase==='solved'?'proud':'think';
  if(playground.pose)pose=playground.pose;
  if(motion.flight==='parachute')pose='glide';
  if(journey)pose='jump';
  if (items.eating) pose = 'eat';
  else if(items.returnPose)pose=items.returnPose;
  else if(items.playPose)pose=items.playPose;
  else if (motion.mode === 'idle') {
    if (reaction?.kind === 'feed') pose = 'happy'; else if (reaction?.kind === 'pet') pose = 'happy'; else if (reaction?.kind === 'ai' || reaction?.kind === 'chat') pose = 'look';
    else if (attention?.fromModel && attention.until > Date.now()) pose = attention.emotion === 'amused' ? 'happy' : attention.emotion === 'puzzled' || ['code', 'text'].includes(attention.subject) ? 'think' : attention.subject === 'video' ? 'sit' : 'look';
    else if (moodOf(state) === 'sad') pose = 'sad';
    else if (['annoyed', 'withdrawn'].includes(moodOf(state))) pose = 'annoyed';
    else if (moodOf(state) === 'loving') pose = 'love';
    else if (state.joy < 25) pose = 'sulk';
  }
  const gazeSnack = items.gazeTarget;
  if (gazeSnack && !gazeSnack.physics.eating) gaze.observe({ at: Date.now(), until: Date.now() + 1000, phase: 'noticed', windowId: 0, window: world.bounds, point: { x: gazeSnack.physics.x, y: gazeSnack.physics.y }, label: 'Fangspiel', subject: 'food', emotion: 'curious', intent: 'approach', fromModel: false });
  else gaze.observe(attention);
  if (pose === 'sit' && motion.support) pose = 'perch';
  if (attention?.fromModel && clock - lastGlance > 12 && !items.gazeTarget) { lastGlance = clock; gaze.comment(); }
  const view = gaze.sample(dt, motion.x, motion.y, body().height, !['held', 'fall', 'jump', 'climb'].includes(motion.mode) && !motion.insideHouse && !state.focused);
  lastView = view.direction;
  const moving = ['walk', 'leaving', 'entering'].includes(motion.mode);
  if(beat)pose='dance';if(houseFlight)pose='jump';pet.music(beat?.phase??null,beat?.strength??0,state.energy);
  if(gag&&clock-gag.at>1.7)gag=null;
  pet.humor(gag?.kind??null,gag?(clock-gag.at)/1.7:0);
  pet.story(episode&&episode.phase!=='home'&&episode.phase!=='solved'?(episode.phase==='notes'?'notes':episode.kind==='detective'?'detective':episode.kind==='artist'?'brush':'plant'):null,episode?.kind==='detective'&&episode.phase!=='solved');
  displayedPose = pose;
  const gripping=motion.mode==='hang'||motion.mode==='swing';
  pet.animate(pose,paused?0:dt,playground.view?motion.facing:gripping||moving||items.busy||view.direction==='front'?motion.facing:view.facing,playground.view??(beat||journey||houseFlight||gripping||items.eating||items.returnPose||gag?.kind==='squeak'?'front':view.direction),view.eyeX,gag?.kind==='squeak'?2:view.eyeY,items.meal?.frame);pet.equip(houseFlight||journey&&journey.from.y-journey.to.y>150?'jetpack':motion.flight,Math.floor(clock*12));pet.rotation=motion.swingAngle+playground.rotation; pet.position.set(Math.round(motion.x), Math.round(motion.y));
  pet.visible = avatarIsAt(avatar,'desktop')&&!(avatar.phase==='departing'&&!journey)&&!motion.insideHouse && !state.paused;pet.alpha=journey?Math.min(1,(1-journey.elapsed/.9)*4):1; pet.scale.set(houseFlight?1+(Math.min(1,houseFlight.age/houseFlight.duration))*(.7*state.settings.size*(1+appearance().stage*.06)*interior.scale.x/petScale(state)-1):motion.mode === 'entering' ? 1 - motion.enteringProgress * .35 : motion.mode === 'leaving' ? .65 + Math.min(1, motion.elapsed) * .35 : 1);
  pet.zIndex = ['entering', 'leaving'].includes(motion.mode) && !interior.expanded ? 3 : 8;
  const asleep = motion.insideHouse && interior.life.resting && state.sleeping;
  house.update(state.settings, interior.daily.pajamas?{...appearance(),hat:'none',outfit:'pajamas'}:appearance(), motion.insideHouse, Math.floor(clock * .8) % 2, asleep, daylight(activeWeather(state.settings,state.weather),clockStatus.night)<.45,{x:interior.life.x,pose:interior.residentPose,frame:interior.residentFrame,facing:interior.life.facing,music:interior.music,energy:state.energy}); house.position(world.house.x, world.house.y);
  house.back.visible = house.front.visible = !interior.expanded; house.face.visible = desktop&&asleep && !interior.expanded && !state.paused;house.resident.visible=desktop&&motion.insideHouse&&!asleep&&!interior.expanded&&!state.paused;
  const under = world.surfaces.filter(surface => motion.x >= surface.x && motion.x <= surface.right && surface.y >= motion.y - 1).sort((a, b) => a.y - b.y)[0];
  shadow.visible = avatarIsAt(avatar,'desktop')&&!!under && !motion.insideHouse && !dragging;
  if (under) { shadow.position.set(motion.x, under.y); shadow.scale.set(petScale(state) * Math.max(.3, 1 - (under.y - motion.y) / 600), 1.2); shadow.alpha = .13 * Math.max(.15, 1 - (under.y - motion.y) / 700); }
  if (asleep && !interior.expanded && clock - lastZ > 1.1) { lastZ = clock; addParticle(Math.floor(clock) % 3 ? 'z' : 'Z', world.house.x + 26 * state.settings.houseSize, world.house.y - 55 * state.settings.houseSize, 8, -28, 4); }
  for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i]; if (!paused) { p.life -= dt; p.sprite.x += p.vx * dt; p.sprite.y += p.vy * dt; p.vy += (p.gravity ?? 0) * dt; } p.sprite.alpha = Math.min(1, p.life); if (p.life <= 0) { p.sprite.destroy(); particles.splice(i, 1); } }
  edges.clear();
  if (state.settings.showEdges) edges.rect(world.dock.x,Math.min(world.dock.y,world.bounds.height-3),world.dock.right-world.dock.x,3).fill({color:'#8ba37b',alpha:.8});
  if (state.settings.showEdges) { for (const edge of world.hangEdges ?? []) edges.rect(edge.x, edge.y, edge.right-edge.x, 2).fill({color:'#c7ac76',alpha:.7}); for (const surface of world.surfaces.filter(item => item.kind === 'window')) edges.rect(surface.x, surface.y, surface.right - surface.x, 3).fill({ color: '#9fb78d', alpha: .8 }); if (attention) edges.circle(attention.point.x, attention.point.y, 5).stroke({ color: '#cfab65', width: 2 }); }
  app.canvas.dataset.cookies = JSON.stringify(snacks.map(i => ({ id: i.physics.id, x: i.physics.x, y: i.physics.y, held: i.physics.held, surface: i.physics.surfaceId }))); app.canvas.dataset.items = JSON.stringify(items.snapshots()); app.canvas.dataset.bin = JSON.stringify(items.regions().at(-1)); app.canvas.dataset.mood = moodOf(state);
  app.canvas.dataset.view = lastView; app.canvas.dataset.inside = String(motion.insideHouse); app.canvas.dataset.room = interior.life.action;
  app.canvas.dataset.flight=motion.flight;app.canvas.dataset.avatar=avatar.phase;app.canvas.dataset.petVisible=String(pet.visible);app.canvas.dataset.edges=String(state.settings.showEdges);app.canvas.dataset.pet=JSON.stringify({x:motion.x,y:motion.y,mode:motion.mode,flight:motion.flight,rotation:motion.swingAngle});
  app.canvas.dataset.houseResident=JSON.stringify({awake:house.resident.visible,sleeping:house.face.visible,x:house.resident.x,roomX:interior.life.x,pose:interior.residentPose});
  app.canvas.dataset.props=JSON.stringify(playground.snapshots());app.canvas.dataset.story=episode?`${episode.kind}:${episode.phase}`:'';app.canvas.dataset.gag=gag?.kind??'';app.canvas.dataset.houseFlight=String(!!houseFlight);app.canvas.dataset.roomZone=interior.zone;app.canvas.dataset.roomActor=JSON.stringify(interior.snapshot());app.canvas.dataset.music=JSON.stringify({dancing,phase:beat?.phase??null,beatAt:musicFrame.beatAt,period:musicFrame.period,sunglasses:dancing,choice:pet.danceChoice,stage:dance.stage,engaged:dance.engaged});
  const intention=motion.homeGoal&&state.sleeping?'bed':items.target?'play-toy':null;thought.hidden=!intention||!pet.visible||motion.insideHouse||actions.open||paused;if(intention&&thoughtKey!==intention){thoughtKey=intention;paintIntention(thoughtCanvas,intention);}if(!thought.hidden){thought.style.left=`${Math.max(5,Math.min(innerWidth-35,motion.x+body().footHalfWidth*.5))}px`;thought.style.top=`${Math.max(5,motion.y-body().height-20)}px`;}
  updateSpeech(); if (clock - lastReport > (items.dragging || snacks.some(i => !i.physics.settled) ? .025 : .12)) { lastReport = clock; report(); }
});
report();
