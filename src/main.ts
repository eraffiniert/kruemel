import { app, BrowserWindow, ipcMain, Menu, nativeImage, net, powerMonitor, protocol, screen, session, Tray } from 'electron';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { advanceState, applyCommand, createState, restoreState } from './core/state.ts';
import { contains, validRegion } from './shared/geometry.ts';
import type { PetCommand, PetRegion, PetState, World } from './shared/types.ts';

const root = path.resolve(__dirname, '..');
const dataDirectory = process.env.KRUEMEL_DATA_DIR ?? (app.isPackaged ? app.getPath('userData') : path.resolve(root, '../../work/kruemel-data'));
mkdirSync(dataDirectory, { recursive: true });
app.setPath('userData', dataDirectory);
app.setName('Krümel');

protocol.registerSchemesAsPrivileged([{ scheme: 'kruemel', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let overlay: BrowserWindow | null = null;
let home: BrowserWindow | null = null;
let tray: Tray | null = null;
let state: PetState = createState();
let world: World;
let region: PetRegion | null = null;
let regionAt = 0;
let ignoringMouse = true;
let suspended = false;
let loop: ReturnType<typeof setInterval> | undefined;
let cursorLoop: ReturnType<typeof setInterval> | undefined;
const savePath = path.join(dataDirectory, 'pet-state.json');
const hadSave = existsSync(savePath);

function save() {
  try {
    const temporary = `${savePath}.tmp`;
    writeFileSync(temporary, JSON.stringify(state, null, 2), { mode: 0o600 });
    renameSync(temporary, savePath);
  } catch (error) { console.error('Spielstand konnte nicht gespeichert werden:', error); }
}

function sendState() {
  for (const win of [overlay, home]) if (win && !win.isDestroyed()) win.webContents.send('pet:state', state);
}

function updateWorld() {
  const display = screen.getPrimaryDisplay();
  // macOS constrains normal panels below the menu bar. Using the work area as
  // the viewport keeps renderer coordinates and native pointer hits aligned.
  world = { bounds: display.workArea, workArea: display.workArea, scaleFactor: display.scaleFactor };
  if (overlay && !overlay.isDestroyed()) {
    overlay.setBounds(world.bounds);
    overlay.webContents.send('pet:world', world);
  }
}

function trusted(sender: Electron.WebContents): boolean {
  return (sender === overlay?.webContents || sender === home?.webContents) && sender.getURL().startsWith('kruemel://app/');
}

function secureWindow(win: BrowserWindow) {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event) => event.preventDefault());
  win.webContents.on('will-attach-webview', (event) => event.preventDefault());
}

function showHome() {
  if (home && !home.isDestroyed()) { home.show(); home.focus(); return; }
  home = new BrowserWindow({
    width: 920, height: 700, minWidth: 860, minHeight: 660,
    title: 'Krümels Zuhause', backgroundColor: '#f7f3e8', titleBarStyle: 'hiddenInset',
    autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  secureWindow(home);
  home.once('ready-to-show', () => home?.show());
  home.on('closed', () => { home = null; });
  void home.loadURL('kruemel://app/dist/home.html');
}

function menuTemplate(): Electron.MenuItemConstructorOptions[] {
  return [
    { label: 'Krümels Zuhause öffnen', click: showHome },
    { type: 'separator' },
    { label: 'Einen Keks geben', click: () => command('feed') },
    { label: 'Eine Runde hüpfen', click: () => command('play') },
    { label: state.sleeping ? 'Aufwecken' : 'Schlafen legen', click: () => command(state.sleeping ? 'wake' : 'sleep') },
    { label: 'Fokusmodus', type: 'checkbox', checked: state.focused, click: () => command('focus') },
    { label: state.paused ? 'Wieder auf den Desktop holen' : 'Auszeit nehmen', click: () => command(state.paused ? 'resume' : 'pause') },
    { label: 'Zu mir rufen', click: () => command('recall') },
    { type: 'separator' },
    { label: 'Krümel beenden', accelerator: 'CommandOrControl+Q', click: () => app.quit() },
  ];
}

function command(action: PetCommand) {
  state = applyCommand(state, action);
  if (action === 'recall') {
    state = { ...state, paused: false };
    overlay?.webContents.send('pet:recall');
  }
  if (state.paused) overlay?.hide();
  else if (overlay && !overlay.isVisible()) overlay.showInactive();
  sendState();
  tray?.setContextMenu(Menu.buildFromTemplate(menuTemplate()));
  save();
}

const COMMANDS = new Set<PetCommand>(['pet', 'feed', 'play', 'sleep', 'wake', 'focus', 'recall', 'pause', 'resume']);

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', showHome);
  void app.whenReady().then(async () => {
    session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    protocol.handle('kruemel', (request) => {
      try {
        const url = new URL(request.url);
        const pathname = decodeURIComponent(url.pathname);
        if (url.hostname !== 'app' || !/^\/(dist|assets)\//.test(pathname)) return new Response('Not found', { status: 404 });
        const file = path.resolve(root, `.${pathname}`);
        if (!file.startsWith(`${root}${path.sep}`)) return new Response('Forbidden', { status: 403 });
        return net.fetch(pathToFileURL(file).toString());
      } catch { return new Response('Bad request', { status: 400 }); }
    });
    try { state = restoreState(JSON.parse(readFileSync(savePath, 'utf8'))); }
    catch { state = createState(); }
    if (process.platform === 'darwin') app.dock?.hide();
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Krümel', submenu: [{ label: 'Zuhause öffnen', click: showHome }, { type: 'separator' }, { role: 'quit', label: 'Krümel beenden' }] },
      { label: 'Bearbeiten', submenu: [{ role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    ]));
    updateWorld();
    overlay = new BrowserWindow({
      ...world.bounds, frame: false, transparent: true, backgroundColor: '#00000000',
      hasShadow: false, resizable: false, movable: false, minimizable: false, maximizable: false,
      fullscreenable: false, skipTaskbar: true, focusable: false, show: false, type: 'panel',
      webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
    });
    secureWindow(overlay);
    overlay.setAlwaysOnTop(true, 'floating');
    overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    overlay.setIgnoreMouseEvents(true, { forward: true });
    overlay.once('ready-to-show', () => overlay?.showInactive());
    overlay.webContents.on('render-process-gone', () => { overlay?.setIgnoreMouseEvents(true); overlay?.hide(); });

    const icon = nativeImage.createFromPath(path.join(root, 'assets/trayTemplate.png'));
    icon.setTemplateImage(true);
    tray = new Tray(icon);
    tray.setToolTip('Krümel · Dein kleiner Desktop-Mitbewohner');
    tray.setContextMenu(Menu.buildFromTemplate(menuTemplate()));

    ipcMain.handle('pet:get-state', (event) => trusted(event.sender) ? state : null);
    ipcMain.handle('pet:get-world', (event) => trusted(event.sender) ? world : null);
    ipcMain.on('pet:command', (event, action: unknown) => {
      if (trusted(event.sender) && typeof action === 'string' && COMMANDS.has(action as PetCommand)) command(action as PetCommand);
    });
    ipcMain.on('pet:region', (event, candidate: unknown) => {
      if (event.sender === overlay?.webContents && validRegion(candidate, world.bounds)) { region = candidate; regionAt = Date.now(); }
    });
    ipcMain.on('pet:home', (event) => { if (trusted(event.sender)) showHome(); });
    ipcMain.on('pet:menu', (event) => { if (trusted(event.sender) && overlay) Menu.buildFromTemplate(menuTemplate()).popup({ window: overlay }); });
    ipcMain.on('pet:quit', (event) => { if (trusted(event.sender)) app.quit(); });

    await overlay.loadURL('kruemel://app/dist/pet.html');

    cursorLoop = setInterval(() => {
      if (!overlay || overlay.isDestroyed() || state.paused || suspended) return;
      const point = screen.getCursorScreenPoint();
      const fresh = region !== null && Date.now() - regionAt < 1200;
      const hit = fresh && (region!.held || contains(region!, point.x - world.bounds.x, point.y - world.bounds.y));
      if (ignoringMouse === hit) {
        ignoringMouse = !hit;
        overlay.setIgnoreMouseEvents(ignoringMouse, { forward: true });
      }
    }, 20);
    let ticks = 0;
    loop = setInterval(() => {
      if (suspended) return;
      state = advanceState(state, Date.now());
      sendState();
      if (++ticks % 30 === 0) save();
    }, 1000);
    screen.on('display-metrics-changed', updateWorld);
    screen.on('display-added', updateWorld);
    screen.on('display-removed', updateWorld);
    powerMonitor.on('suspend', () => { suspended = true; save(); overlay?.hide(); });
    powerMonitor.on('resume', () => { suspended = false; state.updatedAt = Date.now(); updateWorld(); if (!state.paused) overlay?.showInactive(); });
    powerMonitor.on('lock-screen', () => overlay?.hide());
    powerMonitor.on('unlock-screen', () => { if (!state.paused && !suspended) overlay?.showInactive(); });
    if (!process.argv.includes('--quiet') && (!hadSave || process.argv.includes('--home'))) showHome();
  });
  app.on('activate', showHome);
  app.on('window-all-closed', () => { /* The menu-bar pet remains alive when its home is closed. */ });
  app.on('before-quit', () => { clearInterval(loop); clearInterval(cursorLoop); save(); });
}
