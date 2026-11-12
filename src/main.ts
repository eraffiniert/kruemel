import { app, BrowserWindow, ipcMain, Menu, nativeImage, net, powerMonitor, protocol, screen, session, systemPreferences, Tray } from 'electron';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { advanceState, applyCommand, createState, finishGame, levelInfo, localReply, maybeSpeak, petScale, restoreState, sanitizeSettings, say } from './core/state.ts';
import { contains, validHitReport } from './shared/geometry.ts';
import { createWorld } from './core/platforms.ts';
import { imageChanged } from './core/personality.ts';
import { isAllowedApp, mayCapture } from './core/privacy.ts';
import { NativeBridge } from './services/native.ts';
import { MODEL, OllamaClient } from './services/ollama.ts';
import type { Activity, AIStatus, GameResult, HitReport, Message, NativeFrame, PetCommand, PetState, Settings, World } from './shared/types.ts';

const root = path.resolve(__dirname, '..');
const dataDirectory = process.env.KRUEMEL_DATA_DIR ?? (app.isPackaged ? app.getPath('userData') : path.resolve(root, '../../work/kruemel-data'));
mkdirSync(dataDirectory, { recursive: true }); app.setPath('userData', dataDirectory);
app.setName('Krümel');
protocol.registerSchemesAsPrivileged([{ scheme: 'kruemel', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let overlay: BrowserWindow | null = null, home: BrowserWindow | null = null, tray: Tray | null = null;
let state: PetState = createState(), world: World;
let nativeFrame: NativeFrame | null = null, lastExternal: NativeFrame['activeApp'] | null = null;
let hits: HitReport = { regions: [], dragging: false }, hitsAt = 0, ignoringMouse = true;
let suspended = false, locked = false, quitting = false, analysisBusy = false, chatBusy = false;
let lastFingerprint: string | null = null, lastAnalysedWindow = 0, lastContext = '', lastContextAt = 0;
let activeGame: { id: string; at: number } | null = null;
let activity: Activity = { mode: 'idle', pose: 'idle', surfaceId: 'dock', x: 0, y: 0, insideHouse: false };
let aiStatus: AIStatus = { phase: 'off', message: 'Lokale KI ist ausgeschaltet.', progress: 0, model: MODEL, available: false, screenAllowed: false, lastContext: '', lastLatencyMs: 0, activeApp: '' };
const savePath = path.join(dataDirectory, 'pet-state.json'), hadSave = existsSync(savePath);
const native = new NativeBridge();
const timers: ReturnType<typeof setInterval>[] = [];
const bundledModels = path.join(root, 'runtime/models');
const models = process.env.KRUEMEL_MODELS_DIR ?? (existsSync(path.join(bundledModels, 'manifests')) ? bundledModels : app.isPackaged ? path.join(dataDirectory, 'models') : path.resolve(root, '../../work/ollama-models'));
const ai = new OllamaClient({ executable: path.join(root, 'runtime/ollama/ollama'), models, data: path.join(dataDirectory, 'ai'), status: updateAI });

function save() {
  try { writeFileSync(`${savePath}.tmp`, JSON.stringify(state, null, 2), { mode: 0o600 }); renameSync(`${savePath}.tmp`, savePath); }
  catch (error) { console.error('Spielstand konnte nicht gespeichert werden:', error instanceof Error ? error.message : 'Dateifehler'); }
}
function broadcast(channel: string, value: unknown) { for (const win of [overlay, home]) if (win && !win.isDestroyed()) win.webContents.send(channel, value); }
function updateAI(patch: Partial<AIStatus>) {
  aiStatus = { ...aiStatus, ...patch, screenAllowed: state.settings.screenEnabled && !!nativeFrame?.permissions.capture };
  broadcast('pet:ai', aiStatus);
}
function sendState() { broadcast('pet:state', state); }
function trusted(sender: Electron.WebContents) { return (sender === overlay?.webContents || sender === home?.webContents) && sender.getURL().startsWith('kruemel://app/'); }
function updateWorld() {
  const display = screen.getPrimaryDisplay();
  const desired = { x: display.bounds.x, y: display.workArea.y, width: display.bounds.width, height: display.bounds.y + display.bounds.height - display.workArea.y };
  if (overlay && !overlay.isDestroyed()) {
    const previous = overlay.getBounds();
    if (Object.keys(desired).some(key => desired[key as keyof typeof desired] !== previous[key as keyof typeof desired])) overlay.setBounds(desired);
  }
  const bounds = overlay?.getBounds() ?? desired, scale = petScale(state);
  world = createWorld(bounds, display.workArea, display.scaleFactor, nativeFrame, { bodyHeight: 36 * scale, footHalfWidth: 9 * scale, windows: state.settings.windows, housePosition: state.settings.housePosition });
  world.locked = locked;
  broadcast('pet:world', world);
}
function secureWindow(win: BrowserWindow) {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.on('will-attach-webview', event => event.preventDefault());
}
function showHome(tab = 'home') {
  if (home && !home.isDestroyed()) { home.show(); home.focus(); home.webContents.send('pet:tab', tab); return; }
  home = new BrowserWindow({ width: 1040, height: 820, minWidth: 940, minHeight: 740, title: 'Krümels Zuhause', backgroundColor: '#f7f3e8', titleBarStyle: 'hiddenInset', autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  secureWindow(home);
  home.once('ready-to-show', () => { home?.show(); home?.webContents.send('pet:tab', tab); });
  home.on('closed', () => { home = null; activeGame = null; });
  void home.loadURL(`kruemel://app/dist/home.html?tab=${encodeURIComponent(tab)}`);
}
function menuTemplate(): Electron.MenuItemConstructorOptions[] {
  return [
    { label: `Krümel · Level ${levelInfo(state.xp).level}`, enabled: false },
    { label: 'Zuhause öffnen', click: () => showHome() }, { type: 'separator' },
    { label: 'Einen Keks geben', click: () => command('feed') },
    { label: 'Keks-Fänger spielen', click: () => showHome('game') },
    { label: 'Eine Kante erkunden', click: () => command('explore') },
    { label: 'Zeig einen Trick', click: () => command('trick') },
    { label: 'Was möchtest du?', click: () => command('wish') },
    { label: state.sleeping ? 'Aufwecken' : 'In der Hütte schlafen', click: () => command(state.sleeping ? 'wake' : 'sleep') },
    { label: 'Kleiderschrank', click: () => showHome('wardrobe') },
    { label: 'Fokusmodus', type: 'checkbox', checked: state.focused, click: () => command('focus') },
    { label: state.paused ? 'Wieder auf den Desktop holen' : 'Auszeit nehmen', click: () => command(state.paused ? 'resume' : 'pause') },
    { label: 'Zu mir rufen', click: () => command('recall') }, { type: 'separator' },
    { label: 'Krümel beenden', accelerator: 'CommandOrControl+Q', click: () => app.quit() },
  ];
}
function command(action: PetCommand) {
  state = applyCommand(state, action);
  if (action === 'recall') overlay?.webContents.send('pet:recall');
  const intents: Partial<Record<PetCommand, string>> = { play: 'hop', explore: 'explore', trick: 'trick', sleep: 'home', home: 'home', wake: 'wake', feed: 'wake' };
  if (intents[action]) overlay?.webContents.send('pet:intent', intents[action]);
  if (state.paused || suspended || locked) overlay?.hide(); else if (overlay && !overlay.isVisible()) overlay.showInactive();
  sendState(); updateWorld(); tray?.setContextMenu(Menu.buildFromTemplate(menuTemplate())); save();
}
async function changeSettings(value: unknown): Promise<Settings> {
  const previous = state.settings;
  state = { ...state, settings: sanitizeSettings(value, previous) };
  if (previous.aiEnabled && !state.settings.aiEnabled) { ai.disable(); lastContext = ''; lastContextAt = 0; }
  if (previous.screenEnabled && !state.settings.screenEnabled || previous.allowedApps.some(bundle => !state.settings.allowedApps.includes(bundle))) { ai.cancelVision(); lastFingerprint = null; lastContext = ''; lastContextAt = 0; updateAI({ lastContext: '' }); }
  if (!previous.aiEnabled && state.settings.aiEnabled) void ai.prepare().catch(() => {});
  updateWorld(); sendState(); updateAI({}); save(); return state.settings;
}
function allowedTarget(manual: boolean) {
  if (!nativeFrame) return null;
  const ownBundle = app.isPackaged ? 'com.kruemel.desktop' : 'com.github.Electron';
  let active = nativeFrame.activeApp;
  if (manual && (active.bundle === ownBundle || nativeFrame.windows.find(w => w.bundle === active.bundle)?.pid === process.pid) && lastExternal) active = lastExternal;
  if (!isAllowedApp(state.settings, active.bundle)) return null;
  return nativeFrame.windows.find(window => window.bundle === active.bundle && window.pid !== process.pid) ?? null;
}
async function analyse(manual = false) {
  if (!state.settings.aiEnabled || !state.settings.screenEnabled) { if (manual) updateAI({ message: 'Schalte die Bildwahrnehmung ein und wähle eine freigegebene App.' }); return; }
  if (analysisBusy || chatBusy || locked || suspended || state.paused || !manual && (state.focused || activity.insideHouse)) return;
  if (!nativeFrame?.permissions.capture) { updateAI({ message: 'Für die Bildwahrnehmung fehlt noch die macOS-Freigabe.' }); return; }
  const target = allowedTarget(manual);
  if (!target) { if (manual) updateAI({ message: 'Das zuletzt benutzte Fenster gehört zu keiner freigegebenen App.' }); return; }
  if (!mayCapture(state.settings, { permission: !!nativeFrame?.permissions.capture, allowed: isAllowedApp(state.settings, target.bundle), locked, suspended, paused: state.paused, focused: state.focused, sleeping: activity.insideHouse, manual })) return;
  analysisBusy = true;
  const capturedBundle = target.bundle;
  try {
    const result = await native.request('capture', { windowId: target.id });
    if (chatBusy || !mayCapture(state.settings, { permission: !!nativeFrame?.permissions.capture, allowed: isAllowedApp(state.settings, capturedBundle), locked, suspended, paused: state.paused, focused: state.focused, sleeping: activity.insideHouse, manual })) return;
    if (typeof result.image !== 'string' || typeof result.fingerprint !== 'string') throw new Error('Dieses Fenster lässt sich gerade nicht aufnehmen.');
    if (!manual && target.id === lastAnalysedWindow && !imageChanged(lastFingerprint, result.fingerprint)) return;
    const { context } = await ai.describe(result.image, state, lastContext);
    const current = allowedTarget(manual);
    if (current?.bundle !== capturedBundle || !mayCapture(state.settings, { permission: !!nativeFrame?.permissions.capture, allowed: isAllowedApp(state.settings, capturedBundle), locked, suspended, paused: state.paused, focused: state.focused, sleeping: activity.insideHouse, manual })) return;
    lastFingerprint = result.fingerprint; lastAnalysedWindow = target.id; lastContext = context.description; lastContextAt = Date.now();
    if (!state.focused && !activity.insideHouse) overlay?.webContents.send('pet:intent', `context:${context.category}`);
    const interval = { quiet: 900_000, normal: 300_000, chatty: 150_000 }[state.settings.talkativeness];
    if (manual || !state.reaction && Date.now() - state.lastSpokeAt > interval) {
      state = say(state, 'ai', context.confidence < .45 ? 'Da bin ich mir nicht ganz sicher. Ich schaue lieber noch ein bisschen zu.' : context.comment, Date.now(), { source: 'model' });
      sendState(); save();
    }
  } catch (error) {
    if (state.settings.aiEnabled && !chatBusy) updateAI({ phase: error instanceof Error && error.name === 'AbortError' ? 'ready' : 'error', message: error instanceof Error && error.name === 'AbortError' ? 'Bereit für den nächsten freigegebenen Blick.' : error instanceof Error ? error.message : 'Krümel konnte gerade nicht hinschauen.' });
  } finally { analysisBusy = false; }
}
async function chat(text: unknown): Promise<string> {
  if (typeof text !== 'string' || !text.trim() || text.length > 400) return '';
  if (chatBusy) return 'Ein Gedanke nach dem anderen, Partner.';
  if (!state.settings.aiEnabled) { state = localReply(state, text); sendState(); save(); return state.reaction?.text ?? ''; }
  chatBusy = true; ai.cancel();
  try {
    const reply = await ai.chat(text, state, state.settings.screenEnabled && Date.now() - lastContextAt < 180_000 ? lastContext : '');
    if (!state.settings.aiEnabled) return '';
    const now = Date.now();
    state = { ...state, history: [...state.history, { role: 'you', text: text.trim(), at: now, source: 'model' } as Message].slice(-30) };
    state = say(state, 'chat', reply, now, { source: 'model' }); sendState(); save(); return reply;
  } catch (error) { if (!state.settings.aiEnabled) return ''; updateAI({ phase: 'error', message: error instanceof Error ? error.message : 'Krümel braucht einen zweiten Anlauf.' }); throw error; }
  finally { chatBusy = false; }
}
const COMMANDS = new Set<PetCommand>(['pet', 'feed', 'play', 'sleep', 'wake', 'focus', 'recall', 'pause', 'resume', 'home', 'explore', 'trick', 'wish', 'later', 'clear-chat']);
function attachIPC() {
  ipcMain.handle('pet:get-state', event => trusted(event.sender) ? state : null);
  ipcMain.handle('pet:get-world', event => trusted(event.sender) ? world : null);
  ipcMain.handle('pet:get-ai', event => trusted(event.sender) ? aiStatus : null);
  ipcMain.handle('pet:get-activity', event => trusted(event.sender) ? activity : null);
  ipcMain.handle('pet:get-apps', event => trusted(event.sender) ? [...new Map((nativeFrame?.windows ?? []).filter(w => w.bundle && w.pid !== process.pid).map(w => [w.bundle, { name: w.app, bundle: w.bundle }])).values()] : []);
  ipcMain.handle('pet:settings', (event, value: unknown) => trusted(event.sender) ? changeSettings(value) : null);
  ipcMain.on('pet:command', (event, action: unknown) => { if (trusted(event.sender) && typeof action === 'string' && COMMANDS.has(action as PetCommand)) command(action as PetCommand); });
  ipcMain.on('pet:region', (event, value: unknown) => { if (event.sender === overlay?.webContents && validHitReport(value, world.bounds)) { hits = value; hitsAt = Date.now(); } });
  ipcMain.on('pet:activity', (event, value: unknown) => {
    if (event.sender !== overlay?.webContents || !value || typeof value !== 'object') return;
    const candidate = value as Activity;
    if (typeof candidate.mode !== 'string' || !Number.isFinite(candidate.x) || !Number.isFinite(candidate.y) || typeof candidate.insideHouse !== 'boolean') return;
    activity = candidate; home?.webContents.send('pet:activity', activity);
  });
  ipcMain.on('pet:home', (event, tab: unknown) => { if (trusted(event.sender)) showHome(typeof tab === 'string' && ['home', 'game', 'wardrobe', 'mind'].includes(tab) ? tab : 'home'); });
  ipcMain.on('pet:menu', event => { if (trusted(event.sender) && overlay) Menu.buildFromTemplate(menuTemplate()).popup({ window: overlay }); });
  ipcMain.on('pet:quit', event => { if (trusted(event.sender)) app.quit(); });
  ipcMain.handle('pet:permission', async (event, kind: unknown) => {
    if (!trusted(event.sender)) return false;
    if (kind === 'accessibility') { const granted = systemPreferences.isTrustedAccessibilityClient(true); void native.request('refresh').catch(() => {}); return granted; }
    if (kind === 'capture') { const result = await native.request('capture-permission'); return result.granted === true; }
    return false;
  });
  ipcMain.handle('pet:prepare-ai', async event => { if (trusted(event.sender)) { if (!state.settings.aiEnabled) await changeSettings({ aiEnabled: true }); await ai.prepare(); } });
  ipcMain.handle('pet:look', async event => { if (trusted(event.sender)) await analyse(true); });
  ipcMain.handle('pet:chat', (event, value: unknown) => trusted(event.sender) ? chat(value) : '');
  ipcMain.handle('pet:start-game', event => { if (!trusted(event.sender)) return null; activeGame = { id: randomUUID(), at: Date.now() }; return { id: activeGame.id, duration: 25 }; });
  ipcMain.handle('pet:finish-game', (event, result: unknown) => {
    if (!trusted(event.sender) || !activeGame || !result || typeof result !== 'object') throw new Error('Diese Spielrunde ist nicht mehr aktiv.');
    const value = result as GameResult, elapsed = Date.now() - activeGame.at;
    if (value.id !== activeGame.id || !Number.isInteger(value.score) || value.score < 0 || value.score > 200 || elapsed < 3000 || elapsed > 600_000 || value.score > elapsed / 1000 * 8 + 3) throw new Error('Die Spielrunde konnte nicht gewertet werden.');
    activeGame = null; const before = state.xp; state = finishGame(state, value.score); sendState(); updateWorld(); save(); overlay?.webContents.send('pet:intent', 'celebrate');
    return { score: value.score, xp: state.xp - before, highScore: state.highScore };
  });
}

// Dependency injection for the local integration tests. This object is never
// installed in a packaged app and has no renderer IPC endpoint.
if (!app.isPackaged && process.env.KRUEMEL_TESTING === '1') {
  (globalThis as typeof globalThis & { __kruemelTest?: unknown }).__kruemelTest = {
    setFrame(frame: NativeFrame) { native.removeAllListeners(); native.close(); nativeFrame = frame; locked = false; updateWorld(); if (!state.paused) overlay?.showInactive(); },
    command,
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
    if (process.platform === 'darwin') app.dock?.hide();
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Krümel', submenu: [{ label: 'Zuhause öffnen', click: () => showHome() }, { type: 'separator' }, { role: 'quit', label: 'Krümel beenden' }] },
      { label: 'Bearbeiten', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    ]));
    updateWorld(); attachIPC();
    overlay = new BrowserWindow({ ...world.bounds, frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, focusable: false, show: false, type: 'panel',
      webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
    secureWindow(overlay); updateWorld(); overlay.setAlwaysOnTop(true, 'floating');
    overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false }); overlay.setIgnoreMouseEvents(true, { forward: true });
    overlay.once('ready-to-show', () => { if (!locked && !state.paused) overlay?.showInactive(); });
    overlay.webContents.on('render-process-gone', () => { overlay?.setIgnoreMouseEvents(true); overlay?.hide(); });
    native.on('world', (frame: NativeFrame) => {
      nativeFrame = frame;
      if (frame.activeApp.bundle && !['com.apple.loginwindow', 'com.kruemel.desktop', 'com.github.Electron'].includes(frame.activeApp.bundle) && !frame.windows.some(w => w.bundle === frame.activeApp.bundle && w.pid === process.pid)) lastExternal = frame.activeApp;
      if (frame.activeApp.bundle === 'com.apple.loginwindow') { locked = true; overlay?.hide(); }
      else if (locked && frame.activeApp.bundle) { locked = false; if (!state.paused && !suspended) overlay?.showInactive(); }
      updateWorld(); updateAI({ activeApp: (lastExternal ?? frame.activeApp).name });
    });
    native.on('unavailable', () => { nativeFrame = null; if (!quitting) updateWorld(); });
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
      if (suspended || locked) { state.updatedAt = Date.now(); return; }
      if (nativeFrame && native.child && !native.child.killed && Date.now() - nativeFrame.timestamp > 6000) { nativeFrame = null; updateWorld(); }
      state = advanceState(state, Date.now(), activity.insideHouse);
      if (!state.paused && !state.sleeping && !state.focused && state.energy < 12) command('sleep');
      else if (state.sleeping && activity.insideHouse && state.energy >= 99.5) command('wake');
      const next = activity.insideHouse ? state : maybeSpeak(state, Date.now());
      if (next !== state) { state = next; save(); }
      sendState();
      if (++ticks % 30 === 0) save();
    }, 1000));
    timers.push(setInterval(() => { if (state.settings.aiEnabled && state.settings.screenEnabled) void analyse(); }, 45_000));
    screen.on('display-metrics-changed', updateWorld); screen.on('display-added', updateWorld); screen.on('display-removed', updateWorld);
    powerMonitor.on('suspend', () => { suspended = true; ai.cancel(); save(); overlay?.hide(); });
    powerMonitor.on('resume', () => { suspended = false; state.updatedAt = Date.now(); updateWorld(); if (!state.paused && !locked) overlay?.showInactive(); });
    powerMonitor.on('lock-screen', () => { locked = true; ai.cancel(); overlay?.hide(); updateWorld(); });
    powerMonitor.on('unlock-screen', () => { locked = false; state.updatedAt = Date.now(); updateWorld(); if (!state.paused && !suspended) overlay?.showInactive(); });
    if (state.settings.aiEnabled) void ai.prepare().catch(() => {});
    if (!process.argv.includes('--quiet') && (!hadSave || process.argv.includes('--home'))) showHome();
  }).catch(error => { console.error(error instanceof Error ? error.message : 'Startfehler'); app.quit(); });
  app.on('activate', () => showHome());
  app.on('window-all-closed', () => {});
  app.on('before-quit', () => { quitting = true; timers.forEach(clearInterval); native.close(); ai.close(); save(); });
}
