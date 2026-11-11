import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge, PetCommand, PetRegion, PetState, World } from './shared/types.ts';

function listen<T>(channel: string, callback: (value: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, value: T) => callback(value);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const bridge: DesktopBridge = {
  getState: () => ipcRenderer.invoke('pet:get-state') as Promise<PetState>,
  getWorld: () => ipcRenderer.invoke('pet:get-world') as Promise<World>,
  command: (command: PetCommand) => ipcRenderer.send('pet:command', command),
  reportRegion: (region: PetRegion) => ipcRenderer.send('pet:region', region),
  openHome: () => ipcRenderer.send('pet:home'),
  openMenu: () => ipcRenderer.send('pet:menu'),
  quit: () => ipcRenderer.send('pet:quit'),
  onState: callback => listen('pet:state', callback),
  onWorld: callback => listen('pet:world', callback),
  onRecall: callback => listen('pet:recall', callback),
};
contextBridge.exposeInMainWorld('kruemel', bridge);
