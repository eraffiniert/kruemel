import { availableDaily, dailyPlan, DAILY_KINDS, DAILY_NAMES } from './core/daily-life.ts';
import { finishDaily, dailyFact } from './core/daily-memory.ts';
import type { AppLayout } from './shared/types.ts';
import { WeatherService, searchPlaces } from './services/weather.ts';
import { coarse, restoreWeather, activeWeather, daylight } from './core/weather.ts';
import { weatherProfile, WEATHER_NAMES } from './core/weather-effects.ts';
import { zoneHouse, furnitureInfo } from './core/house.ts';
import { app, BrowserWindow, ipcMain, Menu, nativeImage, nativeTheme, net, powerMonitor, protocol, screen, session, shell, systemPreferences, Tray } from 'electron';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { advanceState, applyCommand, createState, finishGame, levelInfo, localReply, maybeSpeak, petScale, restoreState, sanitizeSettings, say } from './core/state.ts';
import { contains, validHitReport } from './shared/geometry.ts';
import { createWorld, DockAnchor } from './core/platforms.ts';
import { imageChanged } from './core/personality.ts';
import { isAllowedApp, mayCapture, sensitiveApp } from './core/privacy.ts';
import { NativeBridge } from './services/native.ts';
import { MODEL_LABEL, OllamaClient } from './services/ollama.ts';
import { Awareness, type Target } from './services/awareness.ts';
import { clockStatus, greetAfterWake, keepAwake, reconcileClock } from './core/clock.ts';
import { forgetMemory, remember } from './core/memory.ts';
import { sanitizeHouse, ZONE_NAMES, ROOM_WIDTH } from './core/house.ts';
import { cookiePosition } from './core/cookie.ts';
import { canMakeMischief, moodOf } from './core/emotions.ts';
import { careForRabbit } from './core/rabbit.ts';
import { binRect } from './core/desktop-items.ts';
import { SpeechRouter } from './core/speech.ts';
import { isToyKind, toyInfo } from './core/toys.ts';
import { avatarDestination } from './core/avatar.ts';
import { albumEntry, forgetAlbum, humorFeedback } from './core/life.ts';
import { PROPS, PROP_LIMIT, dropProp, restoreProps, placedProp } from './core/playground.ts';
import { returnsToPlayer } from './core/toy-return.ts';
import { emptyMusic, parseMusicFrame } from './core/music.ts';
import { beginAutomaticRest, finishSystemRest, IDLE_SLEEP_SECONDS, recoverRest } from './core/rest.ts';
import type { PlaygroundProp } from './shared/types.ts';
import type { AvatarPresence } from './shared/types.ts';
import type { Activity, AIStatus, Attention, CookieDrop, GameResult, HitReport, NativeFrame, Need, PetCommand, PetState, Rect, Settings, World, MusicFrame, RoomAction } from './shared/types.ts';

const root = path.resolve(__dirname, '..');
const dataDirectory = process.env.KRUEMEL_DATA_DIR ?? (app.isPackaged ? app.getPath('userData') : path.resolve(root, '../../work/kruemel-data'));
mkdirSync(dataDirectory, { recursive: true }); app.setPath('userData', dataDirectory);
app.setName('Krümel');
protocol.registerSchemesAsPrivileged([{ scheme: 'kruemel', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let overlay: BrowserWindow | null = null, home: BrowserWindow | null = null, tray: Tray | null = null;
let state: PetState = createState(), world: World;
let nativeFrame: NativeFrame | null = null, lastExternal: NativeFrame['activeApp'] | null = null;
let hits: HitReport = { regions: [], dragging: false }, hitsAt = 0, ignoringMouse = true;
let suspended = false, locked = false, quitting = false, houseView = false, pendingWelcome = false, awayAt = 0;
let attention: Attention | null = null;
let clockKey = '';
let musicFrame=emptyMusic(),musicKey='';
let usingTestFrame = false;
const cookies = new Map<string, CookieDrop>();
const toyPlayed = new Map<string,number>();
const speechRouter = new SpeechRouter();
let activeGame: { id: string; at: number; kind: 'catch' | 'jump' | 'flight' } | null = null;
let avatar:AvatarPresence={place:'desktop',phase:'desktop',token:''};
let avatarWait:{token:string;resolve():void;reject(error:Error):void;timer:ReturnType<typeof setTimeout>}|null=null;
let returnTimer:ReturnType<typeof setTimeout>|null=null;
let activity: Activity = { mode: 'idle', pose: 'idle', surfaceId: 'dock', x: 0, y: 0, insideHouse: false };
let aiStatus: AIStatus = { phase: 'off', message: 'Lokale KI ist ausgeschaltet.', progress: 0, model: MODEL_LABEL, available: false, screenAllowed: false, lastContext: '', lastLatencyMs: 0, activeApp: '' };
const savePath = path.join(dataDirectory, 'pet-state.json'), hadSave = existsSync(savePath);
const native = new NativeBridge();
const dockAnchor = new DockAnchor();
const testTrace: string[] = [];
let appLayout:AppLayout|null=null,layoutPending=false,layoutAttemptAt=0,layoutQuietUntil=0,layoutGeneration=0,layoutMonitoring=false;
const timers: ReturnType<typeof setInterval>[] = [];
const bundledModels = path.join(root, 'runtime/models');
const models = process.env.KRUEMEL_MODELS_DIR ?? (app.isPackaged ? path.join(dataDirectory, 'models') : path.resolve(root, '../../work/ollama-models'));
const ai = new OllamaClient({ executable: path.join(root, 'runtime/ollama/ollama'), models,
  bundledModels: app.isPackaged && existsSync(path.join(bundledModels, 'manifests')) ? bundledModels : undefined,
  data: path.join(dataDirectory, 'ai'), preload: true, status: updateAI });
const awareness = new Awareness(ai, {
  state: () => state, world: () => world, activity: () => activity,
  flags: () => ({ locked, suspended, permission: !!nativeFrame?.permissions.capture, occupied:avatar.phase!=='desktop'||musicFrame.phase==='playing'&&activity.pose==='dance' }), target: allowedTarget,
  currentWindow: id => id < 0 ? desktopTarget() : nativeFrame?.windows.find(window => window.id === id && window.pid !== process.pid) ?? null,
  capture: (target, options) => target.displayId !== undefined ? native.request('capture-display', { displayId: target.displayId, bounds: target.frame,
    excludeBundles: [...new Set([...state.settings.excludedApps, ...(nativeFrame?.windows.filter(w => sensitiveApp(w.bundle)).map(w => w.bundle) ?? [])])], excludePids: [process.pid],
    ...(process.env.KRUEMEL_TESTING === '1' && process.env.KRUEMEL_CAPTURE_ONLY_PIDS ? { includePids: process.env.KRUEMEL_CAPTURE_ONLY_PIDS.split(',').slice(0,20).map(Number).filter(n=>Number.isSafeInteger(n)&&n>0) } : {}),
    ...options,withEvidence:true }) : native.request('capture', { windowId: target.id, expectedBundle: target.bundle, ...options,withEvidence:true }),
  commit, attention: setAttention, intent: intent => overlay?.webContents.send('pet:intent', intent), status: updateAI,
  trace: !app.isPackaged && process.env.KRUEMEL_TESTING === '1' ? event => { testTrace.push(`${Date.now()}:${event}`); if (testTrace.length > 50) testTrace.shift(); } : undefined,
});

const weather=new WeatherService(()=>state.settings,()=>state.weather,status=>{if(status.reading&&status.phase==='ready'){state={...state,weather:status.reading};broadcast('pet:state',state);save();}broadcast('pet:weather',status);});

function save() {
  try { writeFileSync(`${savePath}.tmp`, JSON.stringify(state, null, 2), { mode: 0o600 }); renameSync(`${savePath}.tmp`, savePath); }
  catch (error) { console.error('Spielstand konnte nicht gespeichert werden:', error instanceof Error ? error.message : 'Dateifehler'); }
}
function broadcast(channel: string, value: unknown) { for (const win of [overlay, home]) if (win && !win.isDestroyed()) win.webContents.send(channel, value); }
function musicAvailable(){return state.settings.musicDance&&!state.paused&&!state.focused&&!state.sleeping&&!locked&&!suspended&&avatar.phase==='desktop';}
function receiveMusic(frame:MusicFrame){musicFrame=musicAvailable()?frame:emptyMusic(state.settings.musicDance?'paused':'off');broadcast('pet:music',musicFrame);}
function syncMusic(){
  if(!native.child||native.child.killed||quitting)return;
  if(musicFrame.phase==='playing'&&Date.now()-musicFrame.at>1300)receiveMusic({...musicFrame,phase:'listening',confidence:0,energy:0});
  const enabled=musicAvailable(),excludeBundles=state.settings.excludedApps,key=JSON.stringify([enabled,excludeBundles]);
  if(key===musicKey)return;musicKey=key;
  if(!enabled)receiveMusic(emptyMusic());
  void native.request('music',{enabled,excludeBundles,excludePids:[process.pid],...(process.env.KRUEMEL_TESTING==='1'&&process.env.KRUEMEL_MUSIC_ONLY_PIDS?{includePids:process.env.KRUEMEL_MUSIC_ONLY_PIDS.split(',').slice(0,20).map(Number).filter(n=>Number.isSafeInteger(n)&&n>0)}:{})}).catch(()=>{musicKey='';receiveMusic(emptyMusic('unavailable'));});
}
function updateAI(patch: Partial<AIStatus>) {
  aiStatus = { ...aiStatus, ...patch, screenAllowed: state.settings.screenEnabled && !!nativeFrame?.permissions.capture };
  broadcast('pet:ai', aiStatus);
}
let milestoneState:PetState|null=null;
function sendState() {
  const old=milestoneState;
  if(old){
    if(levelInfo(state.xp).stage>levelInfo(old.xp).stage){const tier=levelInfo(state.xp).stage;state=albumEntry(state,'house-upgrade',`Zuhause, Stufe ${tier+1}`,`Mit seiner neuen Entwicklungsstufe hat Krümels Haus neue Architektur bekommen.`,Date.now(),undefined,{activity:'upgrade',family:`house-tier:${tier}`});overlay?.webContents.send('pet:intent','house-upgrade');}
    if(JSON.stringify([state.house.furniture,state.house.rooms,state.house.wallpaper,state.house.floor,state.house.furnitureStyle,state.house.surfaces])!==JSON.stringify([old.house.furniture,old.house.rooms,old.house.wallpaper,old.house.floor,old.house.furnitureStyle,old.house.surfaces])){
      const zones=(['home','attic','garden','kitchen','bathroom']as const).filter(z=>JSON.stringify(zoneHouse(old.house,z).furniture)!==JSON.stringify(zoneHouse(state.house,z).furniture));
      for(const zone of zones.length?zones:[state.room.zone??'home']as const){const count=zoneHouse(state.house,zone).furniture.length;state=albumEntry(state,'home',`${ZONE_NAMES[zone]} neu eingerichtet`,`${count} Möbel und Lieblingsstücke haben in ${ZONE_NAMES[zone]} ihren Platz.`,Date.now(),undefined,{activity:'arrange',zone,family:`room:${zone}`,replace:true});}
    }
    if(state.rabbit.fed>old.rabbit.fed&&state.rabbit.fed%5===0)state=albumEntry(state,'rabbit','Ein kleines Hasenfest','Möhrchen wird liebevoll versorgt und fühlt sich zu Hause.');
  }
  milestoneState=state;const routed=speechRouter.route(state);state=routed.state;broadcast('pet:state', state);syncMusic();if(routed.request)awareness.personalize(routed.request);
}
function currentClock() { return clockStatus(state.settings, state.clock.awakeUntil, Date.now(), nativeTheme.shouldUseDarkColors); }
function commit(next: PetState) { state = next; sendState(); save(); }
function setAttention(value: Attention | null) { attention = value; broadcast('pet:attention', value); }
function trusted(sender: Electron.WebContents) { return (sender === overlay?.webContents || sender === home?.webContents) && sender.getURL().startsWith('kruemel://app/'); }
function avatarArrival(token:string){
  if(token!==avatar.token)return;
  if(avatar.phase==='departing'){
    avatar={...avatar,phase:'mounted'};broadcast('pet:avatar',avatar);
    if(avatarWait?.token===token){clearTimeout(avatarWait.timer);avatarWait.resolve();avatarWait=null;}
  }else if(avatar.phase==='returning'){
    if(returnTimer)clearTimeout(returnTimer);returnTimer=null;
    avatar={place:'desktop',phase:'desktop',token,savedGameId:activeGame?.id};broadcast('pet:avatar',avatar);
  }
}
function mountAvatar(place:'game'|'wardrobe',rect:unknown):Promise<void>{
  if(!home||home.isDestroyed()||locked||suspended||state.paused)return Promise.reject(new Error('Hol Krümel erst wieder auf den entsperrten Desktop.'));
  const bounds=home.getContentBounds(),point=avatarDestination(rect??{x:20,y:130,width:Math.min(640,bounds.width-40),height:Math.min(400,bounds.height-150)},bounds,place);
  if(!point)return Promise.reject(new Error('Hier hat Krümel noch keinen sicheren Platz gefunden.'));
  if(avatar.phase==='mounted'&&avatar.place===place)return Promise.resolve();
  if(avatarWait){clearTimeout(avatarWait.timer);avatarWait.reject(new Error('Krümel wechselt gerade die Ansicht.'));avatarWait=null;}
  if(returnTimer)clearTimeout(returnTimer);returnTimer=null;
  const token=randomUUID();avatar={place,phase:'departing',token,point,savedGameId:activeGame?.id};
  houseView=false;broadcast('pet:house-view',false);state={...keepAwake(state,600_000),room:{...state.room,inside:false}};sendState();awareness.cancelVision();
  const ready=new Promise<void>((resolve,reject)=>{avatarWait={token,resolve,reject,timer:setTimeout(()=>avatarArrival(token),1800)};});
  broadcast('pet:avatar',avatar);return ready;
}
function unmountAvatar(place:'game'|'wardrobe',origin?:unknown,keepGame=false){
  if(place==='game'&&!keepGame)activeGame=null;
  if(avatar.place!==place||avatar.phase==='desktop'||avatar.phase==='returning')return;
  if(avatarWait){clearTimeout(avatarWait.timer);avatarWait.reject(new Error('Krümel ist wieder auf dem Weg zum Desktop.'));avatarWait=null;}
  const point=home&&!home.isDestroyed()?avatarDestination(origin,home.getContentBounds(),place)??avatar.point:avatar.point;
  const token=randomUUID();avatar={place:'desktop',phase:'returning',token,savedGameId:activeGame?.id,point:point??{x:world.bounds.x+world.house.x-100,y:world.bounds.y+world.house.y-100}};
  broadcast('pet:avatar',avatar);if(returnTimer)clearTimeout(returnTimer);returnTimer=setTimeout(()=>avatarArrival(token),25_000);
}
function parkAvatar(){
  if(avatarWait){clearTimeout(avatarWait.timer);avatarWait.reject(new Error('Krümel macht gerade eine Schlafpause.'));avatarWait=null;}
  if(returnTimer)clearTimeout(returnTimer);returnTimer=null;activeGame=null;
  avatar={place:'desktop',phase:'desktop',token:randomUUID()};broadcast('pet:avatar',avatar);
}
function invalidateAppLayout(quiet=0){layoutGeneration++;layoutQuietUntil=Date.now()+quiet;if(appLayout){appLayout=null;updateWorld();}}
async function refreshAppLayout(){
  if(usingTestFrame)return;
  const frame=nativeFrame,enabled=state.settings.insideApps&&state.settings.windows&&!state.paused&&!state.focused&&!state.sleeping&&!locked&&!suspended&&!houseView&&avatar.phase==='desktop'&&!!frame?.permissions.accessibility;
  if(!enabled){invalidateAppLayout();if(layoutMonitoring){layoutMonitoring=false;void native.request('app-layout-stop').catch(()=>{});}return;}
  const now=Date.now(),target=frame?.windows.find(w=>w.bundle===frame.activeApp.bundle&&w.pid!==process.pid&&isAllowedApp(state.settings,w.bundle));
  if(!target){invalidateAppLayout();if(layoutMonitoring){layoutMonitoring=false;void native.request('app-layout-stop').catch(()=>{});}return;}
  if(layoutPending||now<layoutQuietUntil||now-layoutAttemptAt<(activity.surfaceId?.startsWith('content:')?900:2200))return;
  layoutAttemptAt=now;layoutPending=true;layoutMonitoring=true;const generation=layoutGeneration;
  try{const response=await native.request('app-layout',{pid:target.pid,windowId:target.id,bounds:target.frame,ignorePids:[process.pid]});
    if(generation!==layoutGeneration||nativeFrame?.activeApp.bundle!==target.bundle||!state.settings.insideApps||!isAllowedApp(state.settings,target.bundle))return;
    appLayout=response.complete===true&&Array.isArray(response.nodes)&&response.nodes.length<=360?response as unknown as AppLayout:null;updateWorld();
  }catch{appLayout=null;updateWorld();}finally{layoutPending=false;}
}
function updateWorld() {
  const display = screen.getPrimaryDisplay();
  const desired = { x: display.bounds.x, y: display.workArea.y, width: display.bounds.width, height: display.bounds.y + display.bounds.height - display.workArea.y };
  if (overlay && !overlay.isDestroyed()) {
    const previous = overlay.getBounds();
    if (Object.keys(desired).some(key => desired[key as keyof typeof desired] !== previous[key as keyof typeof desired])) overlay.setBounds(desired);
  }
  const bounds = overlay?.getBounds() ?? desired, scale = petScale(state);
  const cleanFrame = nativeFrame ? { ...nativeFrame, appLayout:usingTestFrame?nativeFrame.appLayout:appLayout, windows: nativeFrame.windows.filter(w => w.pid !== process.pid) } : null;
  world = createWorld(bounds, display.workArea, display.scaleFactor, cleanFrame, { bodyHeight: 36 * scale, footHalfWidth: 9 * scale, windows: state.settings.windows, insideApps:state.settings.insideApps, housePosition: state.settings.housePosition, houseSize: state.settings.houseSize, dockAnchor: dockAnchor.frame(nativeFrame, bounds, display.workArea) });
  world.displayId = display.id; world.dark = nativeTheme.shouldUseDarkColors;
  world.locked = locked || suspended;
  broadcast('pet:world', world);
  if (attention && nativeFrame && attention.windowId > 0) {
    const target = nativeFrame.windows.find(window => window.id === attention!.windowId);
    if (!target) setAttention(null);
    else {
      const next = { ...target.frame, x: target.frame.x - bounds.x, y: target.frame.y - bounds.y };
      if (next.x !== attention.window.x || next.y !== attention.window.y || next.width !== attention.window.width || next.height !== attention.window.height) {
        const rx = (attention.point.x - attention.window.x) / attention.window.width, ry = (attention.point.y - attention.window.y) / attention.window.height;
        setAttention({ ...attention, window: next, point: { x: next.x + rx * next.width, y: next.y + ry * next.height } });
      }
    }
  }
}
function secureWindow(win: BrowserWindow) {
  win.webContents.setWindowOpenHandler(({url}) => {if(['https://open-meteo.com/','https://creativecommons.org/licenses/by/4.0/'].includes(url))void shell.openExternal(url);return{action:'deny'};});
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.on('will-attach-webview', event => event.preventDefault());
}
function showHome(tab = 'home') {
  if (home && !home.isDestroyed()) { home.show(); home.focus(); home.webContents.send('pet:tab', tab); return; }
  home = new BrowserWindow({ width: 1040, height: 820, minWidth: 940, minHeight: 740, title: 'Krümels Zuhause', backgroundColor: '#f7f3e8', titleBarStyle: 'hiddenInset', autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  secureWindow(home);
  home.once('ready-to-show', () => { home?.show(); home?.webContents.send('pet:tab', tab); });
  home.on('hide',()=>{if(avatar.place!=='desktop')unmountAvatar(avatar.place,undefined,avatar.place==='game');});
  home.on('minimize',()=>{if(avatar.place!=='desktop')unmountAvatar(avatar.place,undefined,avatar.place==='game');});
  home.on('closed', () => { if(avatar.place!=='desktop')unmountAvatar(avatar.place);home = null; activeGame = null; });
  void home.loadURL(`kruemel://app/dist/home.html?tab=${encodeURIComponent(tab)}`);
}
function menuTemplate(): Electron.MenuItemConstructorOptions[] {
  return [
    { label: `Krümel · Level ${levelInfo(state.xp).level}`, enabled: false },
    { label: 'Zuhause öffnen', click: () => showHome() }, { type: 'separator' },
    { label: 'Einen Keks geben', click: () => command('feed') },
    { label: 'Keks-Fänger spielen', click: () => showHome('game') },
    { label: 'Kitzeln', click: () => command('tickle') },
    { label: 'Ein bisschen frech pieksen', click: () => command('tease') },
    { label: 'Trösten & versöhnen', click: () => command('comfort') },
    { label: state.sleeping ? 'Aufwecken' : 'In der Hütte schlafen', click: () => command(state.sleeping ? 'wake' : 'sleep') },
    { label: 'Kleiderschrank', click: () => showHome('wardrobe') },
    { label: houseView ? 'Hausansicht zuklappen' : 'Haus betreten & einrichten', click: () => command(houseView ? 'close-house' : 'open-house') },
    { label: 'Fokusmodus', type: 'checkbox', checked: state.focused, click: () => command('focus') },
    { label: state.paused ? 'Wieder auf den Desktop holen' : 'Auszeit nehmen', click: () => command(state.paused ? 'resume' : 'pause') },
    { label: 'Zu mir rufen', click: () => command('recall') }, { type: 'separator' },
    { label: 'Krümel beenden', accelerator: 'CommandOrControl+Q', click: () => app.quit() },
  ];
}
function desktopTarget(): Target | null {
  if (!nativeFrame || !world) return null;
  const frame = nativeFrame, display = screen.getPrimaryDisplay(),bundle=['com.kruemel.desktop','com.github.Electron'].includes(frame.activeApp.bundle)?lastExternal?.bundle??frame.activeApp.bundle:frame.activeApp.bundle,active=frame.windows.find(w=>w.bundle===bundle&&w.pid!==process.pid);
  return { id: -Math.max(1, display.id), pid: 0, app: 'Gesamter Bildschirm', bundle: 'desktop', frame: { ...world.bounds }, displayId: display.id, contextKey: `${bundle}:${active?.id ?? 0}` };
}
function allowedTarget(_manual: boolean): Target | null { return avatar.phase==='desktop'?desktopTarget():null; }
function dropCookie() {
  if ([...cookies.values()].filter(c=>!c.kind).length >= 3) { updateAI({ message: 'Drei Kekse sind schon unterwegs. Erst einmal aufessen.' }); return; }
  state = keepAwake(state, 600_000);
  const drop = { id: randomUUID(), x: cookiePosition(world.dock, world.house.x, state.settings.houseSize), y: Math.max(50, world.dock.y - 240), at: Date.now() };
  cookies.set(drop.id, drop); overlay?.webContents.send('pet:cookie', drop); overlay?.webContents.send('pet:intent', 'snack');
  sendState(); save();
}
function dropToy(kind:unknown){
  if(!isToyKind(kind))return;
  if([...cookies.values()].filter(c=>c.kind).length>=5){updateAI({message:'Fünf Spielzeuge sind schon draußen. Du kannst sie erneut werfen oder erst aufräumen.'});return;}
  state=keepAwake(state,600_000);
  const drop:CookieDrop={id:randomUUID(),kind,x:cookiePosition(world.dock,world.house.x,state.settings.houseSize),y:Math.max(80,world.dock.y-240),at:Date.now()};
  cookies.set(drop.id,drop);overlay?.webContents.send('pet:cookie',drop);overlay?.webContents.send('pet:intent','snack');sendState();save();
}
function finishCookie(id: unknown) {
  if (typeof id !== 'string') return;
  const cookie = cookies.get(id); if (!cookie) return;
  const support = world.surfaces.find(s => s.id === cookie.surfaceId); if (!support) return;
  if (activity.insideHouse || activity.surfaceId !== support.id || Math.abs(activity.x - cookie.x) > 42 || Math.abs(activity.y - support.y) > 4 || Date.now() - cookie.at < 1500 || Date.now() - cookie.at > (cookie.kind?600_000:180_000)) return;
  if(cookie.kind){
    if(Date.now()-(toyPlayed.get(id)??0)<15_000)return;
    toyPlayed.set(id,Date.now());state=applyCommand(state,'play');
    const toy=toyInfo(cookie.kind),returning=returnsToPlayer(cookie.kind);
    if(state.reaction?.kind!=='evolve')state=say(state,'play',returning?'Zurück zu dir. Bereit zum Fangen?':`Mein ${toy.name} und ich haben gerade ein sehr wichtiges Abenteuer erlebt.`,Date.now(),{event:returning?'toy-return':'toy',detail:toy.name});
  }
  else{cookies.delete(id);state=applyCommand(state,'feed');}
  sendState(); updateWorld(); save();
}
function command(action: PetCommand) {
  if(['recall','home','open-house','hang','explore','sleep'].includes(action)&&avatar.place!=='desktop')unmountAvatar(avatar.place);
  if (action === 'feed') { dropCookie(); return; }
  if (action === 'open-house') { houseView = true; broadcast('pet:house-view', true); state = applyCommand(state, action); overlay?.webContents.send('pet:intent', 'home'); }
  else if (action === 'close-house') { houseView = false; broadcast('pet:house-view', false); }
  else {
    state = applyCommand(state, action);
  }
  if (action === 'tease' || action === 'tickle') {
    const support = world.surfaces.find(s => s.id === activity.surfaceId);
    if (support && !activity.insideHouse && canMakeMischief(state)) {
      const mess = { id: randomUUID(), x: Math.max(support.x + 12, Math.min(support.right - 12, activity.x - 20)), y: support.y - 8, surfaceId: support.id, windowId: support.windowId, at: Date.now() };
      state = say({ ...state, messes: [mess], social: { ...state.social, lastMischiefAt: Date.now() } }, 'mischief', 'Das war ein sehr kleiner, sehr demonstrativer Protest. Der Mülleimer steht neben meinem Haus.');
      overlay?.webContents.send('pet:intent', 'mischief');
    } else if (moodOf(state) === 'withdrawn') overlay?.webContents.send('pet:intent', 'withdraw');
    else overlay?.webContents.send('pet:intent', action);
  }
  if (action === 'comfort' || action === 'apologize') overlay?.webContents.send('pet:intent', 'comfort');
  if (action === 'hang') overlay?.webContents.send('pet:intent', 'hang');
  if (action === 'rabbit-feed' || action === 'rabbit-play') overlay?.webContents.send('pet:intent', action);
  if (action === 'recall') overlay?.webContents.send('pet:recall');
  const intents: Partial<Record<PetCommand, string>> = { pet: 'affection', play: 'hop', explore: 'explore', trick: 'trick', sleep: 'home', home: 'home', wake: 'wake' };
  if (intents[action]) overlay?.webContents.send('pet:intent', intents[action]);
  if (state.paused || suspended || locked) overlay?.hide(); else if (overlay && !overlay.isVisible()) overlay.showInactive();
  sendState(); updateWorld(); tray?.setContextMenu(Menu.buildFromTemplate(menuTemplate())); save();
}
async function changeSettings(value: unknown): Promise<Settings> {
  const previous = state.settings;
  state = { ...state, settings: sanitizeSettings(value, previous) };
  if(previous.humorStyle!==state.settings.humorStyle)state={...state,life:{...state.life,humor:{dry:0,gentle:0,absurd:0,seen:[]}}};
  if (previous.aiEnabled && !state.settings.aiEnabled) { awareness.cancelAll(); ai.disable(); awareness.invalidate(); }
  if (previous.screenEnabled && !state.settings.screenEnabled || previous.allowedApps.some(bundle => !state.settings.allowedApps.includes(bundle))) { awareness.invalidate(); updateAI({ lastContext: '', targetLabel: '', lastSeenAt: 0 }); }
  if (previous.screenMode !== state.settings.screenMode || previous.excludedApps.join() !== state.settings.excludedApps.join()) { awareness.cancelAll(); awareness.invalidate(); if (state.reaction?.kind === 'ai') state = { ...state, reaction: null }; updateAI({ lastContext: '', targetLabel: '', lastSeenAt: 0 }); }
  if (!previous.aiEnabled && state.settings.aiEnabled) { awareness.invalidate(); void ai.prepare().catch(() => {}); }
  if (previous.visionInterval !== state.settings.visionInterval || !previous.screenEnabled && state.settings.screenEnabled || previous.allowedApps.join() !== state.settings.allowedApps.join()) awareness.invalidate();
  if(previous.insideApps!==state.settings.insideApps||previous.excludedApps.join()!==state.settings.excludedApps.join())invalidateAppLayout();
  state.settings.houseTier=Math.min(state.settings.houseTier,levelInfo(state.xp).stage);weather.tick();updateWorld(); sendState(); updateAI({}); save(); return state.settings;
}
function welcomeBack() {
  if (!pendingWelcome || locked || suspended || state.paused) return;
  pendingWelcome = false;
  const greeting = greetAfterWake(state); state = greeting.state;
  if (!greeting.greet) {overlay?.webContents.send('pet:intent','wake');sendState();updateWorld();save();return;}
  if (state.settings.memoryEnabled) state = { ...state, memory: remember(state.memory, 'shared', 'Wir haben uns nach dem Aufwachen des Macs wieder begrüßt.') };
  overlay?.webContents.send('pet:intent', 'welcome');
  void awareness.remark('Der Mac ist gerade aus dem Ruhezustand aufgewacht. Du kommst aus deiner Hütte, streckst dich und begrüßt deinen Menschen passend zur Rechnerzeit.', 'Da bist du wieder! Ich habe inzwischen sehr gewissenhaft auf unser Zuhause aufgepasst.', 'hello');
  sendState(); updateWorld(); save();
}
function enterSystemRest(now=Date.now()) {
  invalidateAppLayout();if(layoutMonitoring){layoutMonitoring=false;void native.request('app-layout-stop').catch(()=>{});}
  if(state.rest.kind==='system')return;
  awayAt=now;pendingWelcome=true;awareness.cancelAll();parkAvatar();cookies.clear();toyPlayed.clear();
  state=beginAutomaticRest(state,'system',now);overlay?.webContents.send('pet:intent','hibernate');sendState();save();overlay?.hide();updateWorld();
}
function leaveSystemRest(now=Date.now()) {
  if(locked||suspended)return;
  state=finishSystemRest(state,now);updateWorld();sendState();save();
  if(!state.paused)overlay?.showInactive();welcomeBack();
}
function idleRest(seconds:number,now=Date.now()) {
  if(!Number.isFinite(seconds)||seconds<0||locked||suspended||state.paused)return;
  if(seconds>=IDLE_SLEEP_SECONDS&&!state.sleeping){
    if(avatar.place!=='desktop')unmountAvatar(avatar.place,undefined,true);
    awareness.cancelAll();state=beginAutomaticRest(state,'idle',now);overlay?.webContents.send('pet:intent','home');sendState();save();
  }else if(seconds<3&&state.rest.kind==='idle'){
    state={...state,rest:{kind:null,since:0}};pendingWelcome=true;welcomeBack();
  }
}
const COMMANDS = new Set<PetCommand>(['pet', 'feed', 'play', 'sleep', 'wake', 'focus', 'recall', 'pause', 'resume', 'home', 'explore', 'trick', 'wish', 'later', 'clear-chat', 'open-house', 'close-house', 'stay-awake', 'hang', 'tease', 'tickle', 'comfort', 'apologize', 'rabbit-feed', 'rabbit-play']);
function attachIPC() {
  ipcMain.handle('pet:add-prop',(event,kind:unknown)=>{
    if(!trusted(event.sender)||!PROPS.some(p=>p.kind===kind)||state.playground.length>=PROP_LIMIT)return;
    const width=PROPS.find(p=>p.kind===kind)!.width,points=Array.from({length:31},(_,i)=>world.dock.x+width/2+12+i*(world.dock.right-world.dock.x-width-24)/30),score=(x:number)=>Math.min(Math.abs(x-world.house.x)-100*state.settings.houseSize-width/2,...state.playground.map(p=>{const a=placedProp(p,world);return a.surfaceId===world.dock.id?Math.abs(x-a.x)-(a.rect.width+width)/2-18:10000;})),x=points.sort((a,b)=>score(b)-score(a))[0];
    if(score(x)<-8){updateAI({message:'Auf der Dock-Kante wird es eng. Zieh erst ein Spielgerät auf eine Fensterkante.'});return;}
    const prop=dropProp({id:randomUUID(),kind:kind as PlaygroundProp['kind'],x:0,offset:.4,surfaceId:'dock'},x,world.dock.y,world);
    state={...state,playground:[...state.playground,prop]};sendState();save();
  });
  ipcMain.on('pet:move-prop',(event,value:unknown)=>{
    if(event.sender!==overlay?.webContents||!value||typeof value!=='object')return;const p=restoreProps([value])[0],old=p&&state.playground.find(t=>t.id===p.id);if(!p||!old||p.kind!==old.kind||!world.surfaces.some(s=>s.id===p.surfaceId))return;
    state={...state,playground:state.playground.map(t=>t.id===p.id?p:t)};sendState();save();
  });
  ipcMain.on('pet:remove-prop',(event,id:unknown)=>{if(!trusted(event.sender)||typeof id!=='string')return;state={...state,playground:state.playground.filter(p=>p.id!==id)};sendState();save();});
  ipcMain.on('pet:remove-toy',(event,id:unknown)=>{if(!trusted(event.sender)||typeof id!=='string'||!cookies.get(id)?.kind)return;cookies.delete(id);toyPlayed.delete(id);overlay?.webContents.send('pet:intent',`cookie-expired:${id}`);});
  ipcMain.handle('pet:humor-feedback',(event,v:unknown)=>{if(!trusted(event.sender)||!v||typeof v!=='object')return;const p=v as {id:number;kind:'more'|'silly'};if(!['more','silly'].includes(p.kind))return;state=humorFeedback(state,p.id,p.kind);sendState();save();});
  ipcMain.handle('pet:frame-memory',(event,id:unknown)=>{if(!trusted(event.sender)||!(id===null||typeof id==='string'&&state.life.album.some(a=>a.id===id)))return;state={...state,life:{...state.life,framed:id as string|null}};sendState();save();});
  ipcMain.handle('pet:forget-album',(event,id:unknown)=>{if(!trusted(event.sender)||id!==undefined&&typeof id!=='string')return;state=forgetAlbum(state,id as string|undefined);sendState();save();});
  ipcMain.handle('pet:recall-album',async(event,id:unknown)=>{if(!trusted(event.sender)||typeof id!=='string'||!state.settings.memoryEnabled)return'';const entry=state.life.album.find(a=>a.id===id);if(!entry)return'';if(awareness.active&&awareness.active!=='vision')throw new Error('Ein kleiner Gedanke läuft noch. Versuch es gleich noch einmal.');return await awareness.remark('Erinnere dich an euer gemeinsames Erlebnis und sprich deinen Menschen liebevoll und konkret darauf an. Gespeicherte Tatsache: '+entry.caption,'Weißt du noch? '+entry.caption,'chat',{context:false})??'';});
  const lastEvents=new Map<string,number>();let dailyReceipt:{token:string;kind:typeof DAILY_KINDS[number];at:number;items:string[];actions:RoomAction[];seed:number;paintItem?:string;zone?:'home'|'attic'|'garden'|'kitchen'|'bathroom'}|null=null;
  ipcMain.on('pet:life-event',(event,value:unknown)=>{
    if(event.sender!==overlay?.webContents||!value||typeof value!=='object'||state.paused||state.focused||locked||suspended)return;
    const v=value as {kind:string;detail:string},now=Date.now(),key=`${v.kind}:${String(v.detail).slice(0,64)}`;
    if(now-(lastEvents.get(key)??0)<30_000)return;
    if(v.kind==='daily-start'){
      const [kind,token,seed,targetId]=String(v.detail).split('|');if(!activity.insideHouse||!DAILY_KINDS.includes(kind as typeof DAILY_KINDS[number])||!token||!/^[a-f0-9-]{36}$/.test(token)||!availableDaily(state.house,{rain:!!state.weather&&(state.weather.rain>0||state.weather.snow>0)}).includes(kind as typeof DAILY_KINDS[number]))return;
      const weatherNow=activeWeather(state.settings,state.weather),plan=dailyPlan(kind as typeof DAILY_KINDS[number],state.house,{rain:!!weatherNow&&(weatherNow.rain>0||weatherNow.snow>0),night:daylight(weatherNow,currentClock().night)<.3,targetId});
      dailyReceipt={token,kind:kind as typeof DAILY_KINDS[number],at:now,items:plan.map(s=>s.id),actions:plan.map(s=>s.action),seed:Math.max(0,Math.min(100000,Number(seed)||0)),paintItem:plan.find(s=>s.action==='paint')?.id,zone:plan.find(s=>s.action===({'tea-reading':'read',painting:'paint','plant-care':'water','rabbit-care':'rabbit-play','record-night':'listen',bedtime:'bed'}as Record<string,string>)[kind])?.zone};return;
    }
    if(v.kind==='daily-cancel'){if(dailyReceipt?.token===v.detail)dailyReceipt=null;return;}
    if(v.kind==='visit'&&['home','attic','garden','kitchen','bathroom'].includes(v.detail)&&activity.insideHouse&&activity.roomZone===v.detail&&state.settings.memoryEnabled){
      const zone=v.detail as keyof typeof ZONE_NAMES,text=`Unser erster gemeinsamer Besuch: ${ZONE_NAMES[zone]}.`;
      if(!state.life.routines[zone]){const memory=remember(state.memory,'shared',text,now),id=memory.records.find(r=>r.text===text)?.id;state=albumEntry({...state,memory},'home',`Zum ersten Mal: ${ZONE_NAMES[zone]}`,text,now,id,{activity:'first-visit',zone,family:`first:${zone}`});}
      state={...state,life:{...state.life,routines:{...state.life.routines,[zone]:now}}};lastEvents.set(key,now);sendState();save();return;
    }
    const rabbitScenes:Record<string,string>={cuddle:'Du und Möhrchen kuschelt gerade friedlich nebeneinander.',slippers:'Möhrchen hat deinen Hausschuh weggeschoben. Du holst ihn zurück.',seat:'Möhrchen sitzt auf deinem Lieblingsplatz. Du lockst ihn freundlich mit einer Karotte.',brush:'Möhrchen hat deinen Pinsel gemopst. Du tauschst mit ihm eine Karotte gegen den Pinsel.',chase:'Du und Möhrchen spielen gerade eine kleine freundliche Verfolgungsjagd.'};
    const rabbitMemories:Record<string,string>={cuddle:'Krümel und Möhrchen haben eine gemeinsame Kuschelpause gemacht.',slippers:'Möhrchen hat Krümels Hausschuh versteckt. Krümel hat ihn zurückgeholt.',seat:'Möhrchen hat Krümels Lieblingsplatz besetzt und ihn gegen eine Karotte getauscht.',brush:'Krümel hat Möhrchen eine Karotte für seinen gemopsten Pinsel angeboten.',chase:'Krümel und Möhrchen haben zusammen eine kleine Verfolgungsjagd gespielt.'};
    let reason='',fallback='';
    if(v.kind==='daily-complete'){
      const [kind,token,subject,place]=String(v.detail).split('|'),receipt=dailyReceipt;if(!receipt||receipt.kind!==kind||receipt.token!==token||!activity.insideHouse||now-receipt.at<5000||now-receipt.at>360000)return;
      dailyReceipt=null;const all=[state.house.furniture,...Object.values(state.house.rooms??{})].flat();if(receipt.items.some(id=>!all.some(f=>f.id===id)))return;
      const motif=['nature','animal','art','food','other'].includes(subject)?subject as 'nature'|'animal'|'art'|'food'|'other':'nature';
      state=finishDaily(state,receipt.kind,{subject:motif,seed:receipt.seed,place:all.some(f=>f.id===place)?place:undefined,paintItem:receipt.paintItem,zone:receipt.zone,actions:receipt.actions},now);
      reason=dailyFact(receipt.kind,receipt.actions)+' Kommentiere nur diesen tatsächlich abgeschlossenen Ablauf mit einem kurzen persönlichen Satz.';fallback=({ 'tea-reading':'Das Buch hat jetzt einen warmen Beigeschmack.',painting:'Kunst fertig. Pfoten wieder vorzeigbar.','plant-care':'Heute gab es Wasser statt guter Ratschläge.','rabbit-care':'Flausch versorgt. Verhandlungen erfolgreich.','record-night':'Die Platte ruht. Meine Füße diskutieren noch.',bedtime:'Alles erledigt. Die Träume dürfen jetzt übernehmen.'})[receipt.kind];
    }
    else if(v.kind==='hygiene'&&activity.insideHouse){const [zone,id,kind]=String(v.detail).split(':');if(zone!==activity.roomZone||!['bathroom','bath'].includes(kind)||!zoneHouse(state.house,zone as keyof typeof ZONE_NAMES).furniture.some(f=>f.id===id&&f.kind===(kind==='bath'?'bath':'toilet')))return;
      reason=kind==='bath'?'Du hast gerade gebadet, dich abgetrocknet und das Wasser abgelassen.':'Du warst gerade auf der Toilette und hast gespült.'+(zoneHouse(state.house,zone as keyof typeof ZONE_NAMES).furniture.some(f=>f.kind==='sink')?' Danach hast du die Hände gewaschen und abgetrocknet.':'');fallback=kind==='bath'?'Ein Schaumberg später: frisch gekleckst.':'Porzellanprojekt abgeschlossen. Pfoten sauber.';
    }
    else     if(v.kind==='parcours'&&state.playground.some(p=>p.id===v.detail)&&!activity.insideHouse){
      const kind=state.playground.find(p=>p.id===v.detail)!.kind,detail=kind==='swing'?'Auf der eigenen Schaukel hin und her geschaukelt.':kind==='slide'?'Die Leiter hochgeklettert und die Rutsche heruntergesaust.':kind==='carousel'?'Eine Runde auf dem kleinen Karussell gedreht.':'Den selbst gebauten Desktop-Parcours ausprobiert.';
      state=albumEntry({...state,joy:Math.min(100,state.joy+2),life:{...state.life,playgroundRuns:state.life.playgroundRuns+1}},'parcours',kind==='swing'?'Eine Runde auf der Schaukel':kind==='slide'?'Abfahrt auf der Rutsche':kind==='carousel'?'Klecks im Kreis':'Mein kleiner Spielplatz',detail,now,undefined,{activity:kind,family:`playground:${kind}`});reason='Du hast gerade diese Beschäftigung auf deinem Desktop-Spielplatz beendet: '+detail+' Freue dich kurz mit deinem Menschen.';fallback=kind==='swing'?'Wolken gucken mit Anlauf.':kind==='slide'?'Würde oben abgegeben. Unten wieder eingesammelt.':kind==='carousel'?'Die Welt dreht sich heute ausnahmsweise um mich.':'Diese Landung war natürlich exakt so geplant.';
    }
    else if(v.kind==='rabbit'&&activity.insideHouse&&rabbitScenes[v.detail]){state=albumEntry(state,'rabbit',({cuddle:'Eine Pause für zwei',slippers:'Der umgeparkte Hausschuh',seat:'Möhrchens Platzreservierung',brush:'Ein Pinsel gegen eine Karotte',chase:'Fang mich, kleines Langohr'} as Record<string,string>)[v.detail],rabbitMemories[v.detail],now,undefined,{activity:v.detail,family:`rabbit:${v.detail}`});reason=rabbitScenes[v.detail];fallback=v.detail==='cuddle'?'Hier ist noch Platz für zwei kleine Ohren.':'Möhrchen, ich habe Fragen. Und eine Karotte.';}
    else if(v.kind==='room-story'&&activity.insideHouse&&['artist','botanist'].includes(v.detail)){reason=v.detail==='artist'?'Du hast nach einer Bildentdeckung gerade an deiner Staffelei gemalt. Erzähle mir kurz davon.':'Du hast nach einer Pflanzenentdeckung gerade deine eigene Pflanze gegossen.';fallback='Ich habe die Inspiration mal nach Hause getragen.';state=albumEntry(state,'discovery',v.detail==='artist'?'Eine Idee wird Farbe':'Grüner Besuch im Kopf',v.detail==='artist'?'Nach einer Bildentdeckung hat Krümel an seiner Staffelei ein Bild gemalt.':'Nach einer Pflanzenentdeckung hat Krümel seine eigene Pflanze gegossen.',now,undefined,{activity:v.detail==='artist'?'paint':'water',subject:v.detail==='artist'?'art':'nature',family:`inspiration:${v.detail}`});}
    else if(v.kind==='meal'&&activity.insideHouse&&activity.roomZone==='kitchen'&&zoneHouse(state.house,'kitchen').furniture.some(f=>f.id===v.detail)){
      if(now-(lastEvents.get('meal')??0)<120_000)return;lastEvents.set('meal',now);
      const dish=['Toast','Suppe','Pfannkuchen'][state.meals%3];state={...state,fullness:Math.min(100,state.fullness+24),joy:Math.min(100,state.joy+2),affection:Math.min(100,state.affection+.3),meals:state.meals+1};
      if(state.settings.memoryEnabled)state={...state,memory:remember(state.memory,'shared',`Krümel hat in seiner Küche ${dish} gekocht und am Tisch gegessen.`,now)};state=albumEntry(state,'meal',dish==='Suppe'?'Ein dampfender Suppentag':dish==='Pfannkuchen'?'Pfannkuchen vom kleinen Koch':'Toast aus der Klecks-Küche',`Krümel hat ${dish} zubereitet und am Tisch gegessen.`,now,undefined,{activity:'cook',dish:({'Toast':'toast','Suppe':'soup','Pfannkuchen':'pancake'} as const)[dish as 'Toast'|'Suppe'|'Pfannkuchen'],zone:'kitchen',family:`meal:${dish.toLowerCase()}`});reason=`Du hast gerade in deiner Küche ${dish} zubereitet und am Tisch gegessen. Jetzt räumst du auf.`;fallback='Mein Kochlöffel beantragt einen Stern.';
    }
    else if(v.kind==='fridge-snack'&&activity.insideHouse&&activity.roomZone==='kitchen'&&zoneHouse(state.house,'kitchen').furniture.some(f=>f.id===v.detail&&f.kind==='fridge')){
      state={...state,fullness:Math.min(100,state.fullness+12),joy:Math.min(100,state.joy+1),meals:state.meals+1};const caption='Krümel hat den Kühlschrank geöffnet, einen Keks herausgeholt und gegessen.';if(state.settings.memoryEnabled)state={...state,memory:remember(state.memory,'shared',caption,now)};state=albumEntry(state,'meal','Vorratskontrolle',caption,now,undefined,{activity:'fridge',dish:'snack',zone:'kitchen',family:'fridge-snack'});reason=caption+' Kommentiere deine gerade beendete kleine Vorratskontrolle.';fallback='Vorräte geprüft. Stichprobe erfolgreich vernichtet.';
    }
    else if(v.kind==='furniture'&&activity.insideHouse){
      const [zone,id,action]=String(v.detail).split(':');if(zone!==activity.roomZone||!['read','drink','sit','type','cook','wash','bathe','mirror','toilet'].includes(action))return;
      const item=zoneHouse(state.house,zone as keyof typeof ZONE_NAMES).furniture.find(f=>f.id===id);if(!item)return;
      if(state.settings.memoryEnabled){const preferences=Object.fromEntries(Object.entries({...state.house.preferences,[id]:Math.min(20,(state.house.preferences?.[id]??0)+1)}).sort((a,b)=>b[1]-a[1]).slice(0,24));state={...state,house:{...state.house,preferences}};if(preferences[id]===3){state={...state,memory:remember(state.memory,'preference',`Krümel benutzt gern ${furnitureInfo(item).name} in ${ZONE_NAMES[zone as keyof typeof ZONE_NAMES]}.`,now)};}}
      reason=`Du hast gerade in ${ZONE_NAMES[zone as keyof typeof ZONE_NAMES]} dein Möbel ${furnitureInfo(item).name} benutzt. Tatsächliche Handlung: ${action}.`;fallback=action==='toilet'?'Meine Privatsphäre hat gerade gespült.':action==='read'?'Das Lesezeichen hat heute Überstunden.':'Ein bisschen Alltag. Sehr klecksfein.';
    }
    else if(v.kind==='weather-scene'&&activity.insideHouse&&state.settings.weatherEnabled&&state.weather){
      const kind=weatherProfile(state.weather).type;if(kind==='clear'||kind!==v.detail)return;
      if(now-(lastEvents.get('weather-scene')??0)<30*60_000)return;lastEvents.set('weather-scene',now);
      const caption=`Krümel und Möhrchen haben gemeinsam ${WEATHER_NAMES[kind]} ${activity.roomZone==='garden'?'im Garten':'durch das Fenster'} beobachtet.`;
      if(state.settings.memoryEnabled)state={...state,memory:remember(state.memory,'shared',caption,now)};state=albumEntry(state,'weather',`${WEATHER_NAMES[kind]} für zwei`,caption,now,undefined,{activity:'weather',zone:activity.roomZone??'home',family:`weather:${kind}:${activity.roomZone??'home'}`});reason=caption;fallback=kind==='snow'?'Möhrchen, der Himmel fusselt.':kind==='cloud'?'Die da sieht aus wie dein linkes Ohr.':kind==='fog'?'Möhrchen, jemand hat die Aussicht weichgezeichnet.':['thunder','hail'].includes(kind)?'Draußen trommelt jemand ohne Taktgefühl.':'Wir zählen heute Tropfen. Sehr anspruchsvoll.';
    }
    else if(v.kind==='fetch'&&!activity.insideHouse&&returnsToPlayer(cookies.get(v.detail)?.kind)){state=albumEntry(state,'game',cookies.get(v.detail)?.kind==='frisbee'?'Scheibe mit Rückflug':'Ein Wurf zurück','Gemeinsam Spielzeug zwischen Fensterkanten hin und her geworfen.',now,undefined,{activity:'fetch',toy:cookies.get(v.detail)?.kind,family:`fetch:${cookies.get(v.detail)?.kind??'ball'}`});}
    else if(v.kind==='music'&&musicAvailable()&&musicFrame.phase==='playing'&&now-musicFrame.at<1500){if(now-(lastEvents.get('music')??0)<600_000)return;lastEvents.set('music',now);state=albumEntry({...state,joy:Math.min(100,state.joy+1)},'game','Der Klecks hat Rhythmus','Zu laufender Musik mit Sonnenbrille im Takt getanzt.',now,undefined,{activity:'music',family:'music'});reason='Du hörst gerade tatsächlich laufende Musik, hast eine schwarze Sonnenbrille aufgesetzt und tanzt zum erkannten Beat. Freue dich kurz mit deinem Menschen.';fallback='Keine Knochen. Trotzdem Rhythmus.';}
    else return;
    lastEvents.set(key,now);if(lastEvents.size>32)lastEvents.delete(lastEvents.keys().next().value!);
    sendState();save();if(v.kind!=='fetch'&&!state.reaction&&now-state.lastSpokeAt>=state.settings.commentInterval*1000)void awareness.remark(reason,fallback,'autonomy');
  });
  ipcMain.handle('pet:weather',event=>trusted(event.sender)?weather.status:null);
  ipcMain.handle('pet:weather-refresh',event=>trusted(event.sender)?weather.refresh():null);
  let placeAt=0;
  ipcMain.handle('pet:places',async(event,query:unknown)=>{if(event.sender!==home?.webContents||typeof query!=='string'||query.length>100)return[];if(Date.now()-placeAt<800)return[];placeAt=Date.now();return searchPlaces(query);});
  ipcMain.handle('pet:location',async event=>{if(event.sender!==home?.webContents)throw new Error('Standort nicht verfügbar.');const result=await native.request('location');if(!Number.isFinite(result.latitude)||!Number.isFinite(result.longitude))throw new Error(String(result.message??'Standort nicht freigegeben. Bitte eine Stadt wählen.'));return{name:'Mein grober Mac-Standort',country:'',latitude:coarse(result.latitude as number),longitude:coarse(result.longitude as number)};});
  ipcMain.handle('pet:get-state', event => trusted(event.sender) ? state : null);
  ipcMain.handle('pet:get-music',event=>trusted(event.sender)?musicFrame:null);
  ipcMain.handle('pet:get-world', event => trusted(event.sender) ? world : null);
  ipcMain.handle('pet:get-ai', event => trusted(event.sender) ? aiStatus : null);
  ipcMain.handle('pet:get-activity', event => trusted(event.sender) ? activity : null);
  ipcMain.handle('pet:get-attention', event => trusted(event.sender) ? attention : null);
  ipcMain.handle('pet:get-house-view', event => trusted(event.sender) ? houseView : false);
  ipcMain.handle('pet:get-clock', event => trusted(event.sender) ? currentClock() : null);
  ipcMain.handle('pet:get-avatar',event=>trusted(event.sender)?avatar:null);
  ipcMain.handle('pet:mount-avatar',(event,value:unknown)=>{if(event.sender!==home?.webContents||!value||typeof value!=='object')throw new Error('Diese Ansicht ist nicht verfügbar.');const v=value as {place:string;rect:Rect};if(v.place!=='wardrobe')throw new Error('Diese Ansicht ist nicht verfügbar.');return mountAvatar('wardrobe',v.rect);});
  ipcMain.on('pet:unmount-avatar',(event,value:unknown)=>{if(event.sender!==home?.webContents||!value||typeof value!=='object')return;const v=value as {place:string;origin?:Rect;keepGame?:boolean};if(v.place==='game'||v.place==='wardrobe')unmountAvatar(v.place,v.origin,v.keepGame===true);});
  ipcMain.on('pet:avatar-arrived',(event,token:unknown)=>{if(event.sender===overlay?.webContents&&typeof token==='string')avatarArrival(token);});
  ipcMain.handle('pet:get-apps', event => trusted(event.sender) ? [...new Map((nativeFrame?.windows ?? []).filter(w => w.bundle && w.pid !== process.pid).map(w => [w.bundle, { name: w.app, bundle: w.bundle }])).values()] : []);
  ipcMain.handle('pet:settings', (event, value: unknown) => trusted(event.sender) ? changeSettings(value) : null);
  ipcMain.on('pet:command', (event, action: unknown) => { if (trusted(event.sender) && typeof action === 'string' && COMMANDS.has(action as PetCommand)) command(action as PetCommand); });
  ipcMain.on('pet:region', (event, value: unknown) => { if (event.sender === overlay?.webContents && validHitReport(value, world.bounds, houseView)) { hits = value; hitsAt = Date.now(); } });
  ipcMain.on('pet:activity', (event, value: unknown) => {
    if (event.sender !== overlay?.webContents || !value || typeof value !== 'object') return;
    const candidate = value as Activity;
    if (typeof candidate.mode !== 'string' || !Number.isFinite(candidate.x) || !Number.isFinite(candidate.y) || typeof candidate.insideHouse !== 'boolean') return;
    activity = candidate; home?.webContents.send('pet:activity', activity);
    state.room = { ...(([...DAILY_KINDS,'morning']as string[]).includes(candidate.routine??'')?{routine:candidate.routine}:{}),inside: candidate.insideHouse, zone:['home','attic','garden','kitchen','bathroom'].includes(String(candidate.roomZone))?candidate.roomZone:'home',x: Number.isFinite(candidate.roomX) ? Math.max(15, Math.min(ROOM_WIDTH-15, candidate.roomX!)) : state.room.x,
      action: ['collect','fill','brew','pour','dry','toothbrush','brush','inspect','dress','undress','vinyl-load','vinyl-unload','paint-clean','bath-fill','bath-enter','bath-exit','bath-drain','wander', 'bed', 'read', 'admire', 'water', 'sit', 'drink', 'feed-fish', 'type', 'watch-tv', 'listen', 'warm', 'guitar', 'rabbit-feed', 'rabbit-play', 'paint', 'play-toy', 'stretch','fetch-food','cook','eat-meal','eat-snack','wash','toilet','bathe','mirror','switch','flush'].includes(String(candidate.roomAction)) ? candidate.roomAction! : 'wander' };
  });
  ipcMain.on('pet:move-cookie', (event, value: unknown) => {
    if (event.sender !== overlay?.webContents || !value || typeof value !== 'object') return;
    const p = value as { id: string; x: number; y: number; surfaceId: string | null; held: boolean }, old = cookies.get(p.id);
    if (!old || ![p.x, p.y].every(Number.isFinite) || p.x < 0 || p.x > world.bounds.width || p.y < 0 || p.y > world.bounds.height + 30 || typeof p.held !== 'boolean') return;
    const surface = world.surfaces.find(s => s.id === p.surfaceId);
    if (p.surfaceId !== null && (!surface || Math.abs(p.y + 11 - surface.y) > 3 || p.x < surface.x || p.x > surface.right)) return;
    cookies.set(p.id, { ...old, x: p.x, y: p.y, surfaceId: p.held ? null : p.surfaceId });
  });
  ipcMain.on('pet:clean-mess', (event, value: unknown) => {
    if (event.sender !== overlay?.webContents || !value || typeof value !== 'object') return;
    const v = value as { id: string; x: number; y: number };
    if (!state.messes.some(m => m.id === v.id) || ![v.x, v.y].every(Number.isFinite) || !contains(binRect(world, state.settings.houseSize), v.x, v.y)) return;
    state = say({ ...state, messes: state.messes.filter(m => m.id !== v.id), social: { ...state.social, annoyance: Math.max(0, state.social.annoyance - 12) } }, 'comfort', 'Danke fürs Aufräumen. Meine dramatische Phase ist beendet.',Date.now(),{event:'clean'}); sendState(); save(); overlay?.webContents.send('pet:intent', 'clean');
  });
  ipcMain.on('pet:rabbit-care', (event, action: unknown) => {
    if (event.sender !== overlay?.webContents || !activity.insideHouse || !['feed', 'play'].includes(String(action))) return;
    const rabbit = careForRabbit(state.rabbit, action as 'feed' | 'play'); if (rabbit === state.rabbit) return;
    state = { ...state, rabbit }; sendState(); save();
  });
  ipcMain.on('pet:eat-cookie', (event, id: unknown) => { if (event.sender === overlay?.webContents) finishCookie(id); });
  ipcMain.on('pet:toy',(event,kind:unknown)=>{if(trusted(event.sender))dropToy(kind);});
  ipcMain.on('pet:clear-toys',event=>{if(!trusted(event.sender))return;for(const[id,item]of cookies)if(item.kind){cookies.delete(id);toyPlayed.delete(id);overlay?.webContents.send('pet:intent',`cookie-expired:${id}`);}});
  ipcMain.handle('pet:set-house', (event, value: unknown) => { if (!trusted(event.sender)) return null; state = { ...state, house: sanitizeHouse(value, state.house) }; sendState(); save(); return state.house; });
  ipcMain.handle('pet:forget-memory', (event, id: unknown) => {
    if (!trusted(event.sender)) return;
    if (id !== undefined && typeof id !== 'string') return;
    awareness.cancelAll(); awareness.invalidate(); state = forgetMemory(state, id);if(id===undefined)state={...state,house:{...state.house,preferences:{}}};
    updateAI({ phase: state.settings.aiEnabled ? 'ready' : 'off', lastContext: '', targetLabel: '', message: id === undefined ? 'Erinnerungen vergessen. Neue Erlebnisse beginnen hier.' : 'Diese Erinnerung habe ich vergessen.' });
    sendState(); save();
  });
  ipcMain.on('pet:home', (event, tab: unknown) => { if (trusted(event.sender)) showHome(typeof tab === 'string' && ['home', 'game', 'wardrobe', 'house', 'mind','album'].includes(tab) ? tab : 'home'); });
  ipcMain.on('pet:menu', event => { if (trusted(event.sender) && overlay) Menu.buildFromTemplate(menuTemplate()).popup({ window: overlay }); });
  ipcMain.on('pet:quit', event => { if (trusted(event.sender)) app.quit(); });
  ipcMain.handle('pet:permission', async (event, kind: unknown) => {
    if (!trusted(event.sender)) return false;
    if (kind === 'accessibility') { const granted = systemPreferences.isTrustedAccessibilityClient(true); void native.request('refresh').catch(() => {}); return granted; }
    if (kind === 'capture') { const result = await native.request('capture-permission'); return result.granted === true; }
    return false;
  });
  ipcMain.handle('pet:prepare-ai', async event => { if (trusted(event.sender)) { if (!state.settings.aiEnabled) await changeSettings({ aiEnabled: true }); await ai.prepare(); } });
  ipcMain.handle('pet:look', async event => { if (trusted(event.sender)) await awareness.scan(true); });
  ipcMain.handle('pet:chat', (event, value: unknown) => trusted(event.sender) ? (typeof value === 'string' && value.trim() && value.length <= 400 ? awareness.chat(value.trim()) : '') : '');
  ipcMain.handle('pet:start-game', async (event, value: unknown) => {
    if(event.sender!==home?.webContents)throw new Error('Das Spiel ist nicht verfügbar.');const v=(value&&typeof value==='object'?value:{kind:value}) as {kind?:string;rect?:Rect;resumeId?:string};
    if(v.resumeId&&(!activeGame||activeGame.id!==v.resumeId||activeGame.kind!==v.kind||Date.now()-activeGame.at>600_000)){activeGame=null;throw new Error('Diese Runde ist beendet. Krümel freut sich auf eine neue.');}
    const resumed=v.resumeId?activeGame:null;await mountAvatar('game',v.rect);if(resumed&&activeGame?.id!==resumed.id)throw new Error('Diese Runde ist inzwischen beendet.');
    activeGame=resumed??{id:randomUUID(),at:Date.now(),kind:v.kind==='flight'?'flight':v.kind==='jump'?'jump':'catch'};
    avatar={...avatar,savedGameId:activeGame.id};broadcast('pet:avatar',avatar);
    return{id:activeGame.id,duration:activeGame.kind==='catch'?25:90,kind:activeGame.kind};
  });
  ipcMain.handle('pet:finish-game', (event, result: unknown) => {
    if (!trusted(event.sender) || !activeGame || !result || typeof result !== 'object') throw new Error('Diese Spielrunde ist nicht mehr aktiv.');
    const value = result as GameResult, elapsed = Date.now() - activeGame.at;
    if (value.id !== activeGame.id || !Number.isInteger(value.score) || value.score < 0 || value.score > 5000 || elapsed < (activeGame.kind==='flight'?500:3000) || elapsed > 600_000 || value.score > elapsed / 1000 * 12 + 3) throw new Error('Diese Runde konnte nicht gewertet werden.');
    const kind=activeGame.kind;activeGame=null;const before=state.xp,previous=kind==='flight'?state.flightHighScore:kind==='jump'?state.jumpHighScore:state.highScore,isRecord=value.score>previous;state=finishGame(state,value.score,Date.now(),kind);
    if(isRecord||!state.life.album.some(a=>a.art?.game===kind)){const name=kind==='flight'?'Flugschule':kind==='jump'?'Wolkenhüpfer':'Keks-Fänger';state=albumEntry(state,kind==='flight'?'flight':kind==='jump'?'jump':'game',isRecord?`Neuer Rekord: ${name}`:`Die erste Runde ${name}`,`${value.score} Punkte ${kind==='flight'?'im kleinen Flugzeug':kind==='jump'?'zwischen den Wolken':'beim gemeinsamen Fangen'}${isRecord?' – euer neuer persönlicher Rekord.':'. Ein Anfang für neue Abenteuer.'}`,Date.now(),undefined,{game:kind,score:value.score,record:isRecord,family:`best:${kind}`});}sendState(); updateWorld(); save();unmountAvatar('game',value.origin);
    return { score: value.score, xp: state.xp - before, highScore: kind === 'flight'?state.flightHighScore:kind === 'jump' ? state.jumpHighScore : state.highScore };
  });
}

// Dependency injection for the local integration tests. This object is never
// installed in a packaged app and has no renderer IPC endpoint.
if (!app.isPackaged && process.env.KRUEMEL_TESTING === '1') {
  (globalThis as typeof globalThis & { __kruemelTest?: unknown }).__kruemelTest = {
    setFrame(frame: NativeFrame, keepNative = false) { usingTestFrame = true; native.removeAllListeners(); if (!keepNative) native.close(); nativeFrame = frame; lastExternal = frame.activeApp; locked = false; updateWorld(); if (!state.paused) overlay?.showInactive(); },
    command,
    weather(value:unknown){const reading=restoreWeather(value);state={...state,weather:reading};sendState();},
    modelSpeech(text:string,wish?:Need){commit(say(state,wish?'wish':'chat',text,Date.now(),{source:'model',wish}));},
    music(value:unknown){const frame=parseMusicFrame(value);if(frame)receiveMusic(frame);},
    idle(seconds:number,now?:number){process.env.KRUEMEL_IDLE_SECONDS=String(seconds);idleRest(seconds,now);},
    power(kind:'suspend'|'lock',on:boolean,now?:number){if(kind==='suspend')suspended=on;else locked=on;if(on)enterSystemRest(now);else leaveSystemRest(now);},
    debug() { return { trace: testTrace, target: allowedTarget(false), busy: awareness.active, aiStatus, activity, sleeping: state.sleeping, focused: state.focused, paused: state.paused, locked, suspended, settings: state.settings, permission: nativeFrame?.permissions, native: { pid: native.child?.pid, killed: native.child?.killed, exit: native.child?.exitCode, writable: native.child?.stdin.writable }, modelOperation: Reflect.get(ai, 'operation'), modelKind: Reflect.get(ai, 'activeKind') }; },
  };
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => showHome());
  void app.whenReady().then(async () => {
    session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    protocol.handle('kruemel', request => {
      try {
        const url = new URL(request.url), pathname = decodeURIComponent(url.pathname);
        if (url.hostname !== 'app' || !/^\/(dist|assets)\//.test(pathname)) return new Response('Not found', { status: 404 });
        const file = path.resolve(root, `.${pathname}`);
        return file.startsWith(`${root}${path.sep}`) ? net.fetch(pathToFileURL(file).toString()) : new Response('Forbidden', { status: 403 });
      } catch { return new Response('Bad request', { status: 400 }); }
    });
    try { state = restoreState(JSON.parse(readFileSync(savePath, 'utf8'))); }
    catch { if (hadSave) try { copyFileSync(savePath, `${savePath}.backup-${Date.now()}`); } catch {} state = createState(); }
    speechRouter.seed(state);
    if (process.platform === 'darwin') app.dock?.hide();
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Krümel', submenu: [{ label: 'Zuhause öffnen', click: () => showHome() }, { type: 'separator' }, { role: 'quit', label: 'Krümel beenden' }] },
      { label: 'Bearbeiten', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    ]));
    updateWorld(); attachIPC();
    overlay = new BrowserWindow({ ...world.bounds, frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, focusable: false, show: false, type: 'panel',
      webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' } });
    secureWindow(overlay); updateWorld(); overlay.setAlwaysOnTop(true, 'floating');
    overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false }); overlay.setIgnoreMouseEvents(true, { forward: true });
    overlay.once('ready-to-show', () => { if (!locked && !state.paused) overlay?.showInactive(); });
    overlay.webContents.on('render-process-gone', () => { overlay?.setIgnoreMouseEvents(true); overlay?.hide(); });
    native.on('world', (frame: NativeFrame) => {
      nativeFrame = frame;
      if (frame.activeApp.bundle && !['com.apple.loginwindow', 'com.kruemel.desktop', 'com.github.Electron'].includes(frame.activeApp.bundle) && !frame.windows.some(w => w.bundle === frame.activeApp.bundle && w.pid === process.pid)) lastExternal = frame.activeApp;
      if (frame.activeApp.bundle === 'com.apple.loginwindow') { locked = true;enterSystemRest(); }
      else if (locked && frame.activeApp.bundle) { locked = false;leaveSystemRest(); }
      updateWorld(); updateAI({ activeApp: (lastExternal ?? frame.activeApp).name });
      const target = allowedTarget(false); if (target) awareness.notice(target); else if (attention && !['com.kruemel.desktop', 'com.github.Electron'].includes(frame.activeApp.bundle)) setAttention(null);
    });
    native.on('music',receiveMusic);
    native.on('layout-invalidated',()=>invalidateAppLayout(650));
    native.on('unavailable', () => { nativeFrame = null;musicKey='';receiveMusic(emptyMusic('unavailable')); if (!quitting) updateWorld(); });
    native.start(path.join(root, 'native/bin/KruemelBridge'));
    const icon = nativeImage.createFromPath(path.join(root, 'assets/trayTemplate.png')); icon.setTemplateImage(true);
    tray = new Tray(icon); tray.setToolTip('Krümel · Dein kleiner Desktop-Mitbewohner'); tray.setContextMenu(Menu.buildFromTemplate(menuTemplate()));
    await overlay.loadURL('kruemel://app/dist/pet.html');
    timers.push(setInterval(() => {
      if (!overlay || overlay.isDestroyed()) return;
      if (locked || suspended || state.paused) { if (!ignoringMouse) { ignoringMouse = true; overlay.setIgnoreMouseEvents(true, { forward: true }); } return; }
      const point = screen.getCursorScreenPoint(), fresh = Date.now() - hitsAt < 1500;
      const hit = !locked && !state.paused && !suspended && fresh && (hits.dragging || hits.regions.some(region => contains(region, point.x - world.bounds.x, point.y - world.bounds.y)));
      const ignore = !hit;
      if (ignore !== ignoringMouse) { ignoringMouse = ignore; overlay.setIgnoreMouseEvents(ignore, { forward: true }); }
    }, 20));
    let ticks = 0;
    timers.push(setInterval(() => {
      if (suspended || locked) { state.updatedAt = Date.now();void ai.rest(); return; }
      if (!usingTestFrame && nativeFrame && native.child && !native.child.killed && Date.now() - nativeFrame.timestamp > 6000) { nativeFrame = null; updateWorld(); }
      void refreshAppLayout();weather.tick();
      const resting=activity.insideHouse&&activity.roomAction==='bed',now=Date.now();
      state=state.rest.kind==='idle'?(resting?recoverRest(state,state.updatedAt,now):{...state,updatedAt:now}):advanceState(state,now,resting);
      idleRest(process.env.KRUEMEL_TESTING==='1'&&process.env.KRUEMEL_IDLE_SECONDS!==undefined?Number(process.env.KRUEMEL_IDLE_SECONDS):powerMonitor.getSystemIdleTime());
      const schedule = reconcileClock(state); state = schedule.state;
      if (schedule.event === 'sleep') { overlay?.webContents.send('pet:intent', 'home'); if (!state.reaction) state = say(state, 'sleep', 'Es ist spät. Ich kuschle mich in mein Bett. Gute Nacht, du.'); }
      if (schedule.event === 'wake') { overlay?.webContents.send('pet:intent', 'welcome'); void awareness.remark('Deine eingestellte Nachtruhe ist vorbei. Komm aus deiner Hütte und wünsche deinem Menschen einen guten Morgen.', 'Guten Morgen! Ich habe schon mal die Pixel ausgeschlafen.', 'wake'); }
      // Explicit play/wardrobe visits take priority over automatic care.
      // A tired pet must not be pulled out immediately after entering a game.
      if (avatar.phase==='desktop'&&Date.now()>=state.clock.awakeUntil&&!state.paused && !state.sleeping && !state.focused && state.energy < 12) command('sleep');
      else if (avatar.phase==='desktop'&&state.sleeping && state.rest.kind===null && activity.insideHouse && state.energy >= 99.5 && !clockStatus(state.settings, state.clock.awakeUntil).sleeping) command('wake');
      const next = activity.insideHouse || state.settings.aiEnabled ? state : maybeSpeak(state, Date.now());
      if (next !== state) { state = next; save(); }
      sendState();
      awareness.tick();
      if(!awareness.active&&(state.paused||state.focused||state.sleeping&&activity.roomAction==='bed'))void ai.rest();
      const clock = currentClock(), key = JSON.stringify(clock);
      if (key !== clockKey) { clockKey = key; broadcast('pet:clock', clock); }
      for (const [id, cookie] of cookies) if (Date.now() - cookie.at > (cookie.kind?600_000:180_000)) { cookies.delete(id);toyPlayed.delete(id); overlay?.webContents.send('pet:intent', `cookie-expired:${id}`); }
      if (++ticks % 30 === 0) save();
    }, 1000));
    screen.on('display-metrics-changed', updateWorld); screen.on('display-added', updateWorld); screen.on('display-removed', updateWorld);
    nativeTheme.on('updated', () => { updateWorld(); broadcast('pet:clock', currentClock()); });
    powerMonitor.on('suspend', () => { suspended=true;enterSystemRest(); });
    powerMonitor.on('resume', () => { suspended=false;void native.request('refresh').catch(()=>{});leaveSystemRest(); });
    powerMonitor.on('lock-screen', () => { locked=true;enterSystemRest(); });
    powerMonitor.on('unlock-screen', () => { locked=false;leaveSystemRest(); });
    powerMonitor.on('user-did-become-active', welcomeBack);
    if (state.settings.aiEnabled) void ai.prepare().catch(() => {});
    if (!process.argv.includes('--quiet') && (!hadSave || process.argv.includes('--home'))) showHome();
  }).catch(error => { console.error(error instanceof Error ? error.message : 'Startfehler'); app.quit(); });
  // Clicking the nonactivating desktop panel must never raise the home window.
  // Explicit tray, double-click and second-instance actions open it themselves.
  app.on('window-all-closed', () => {});
  app.on('before-quit', () => { quitting = true; if(returnTimer)clearTimeout(returnTimer);if(avatarWait){clearTimeout(avatarWait.timer);avatarWait.resolve();avatarWait=null;} timers.forEach(clearInterval); native.close(); ai.close(); save(); });
}
