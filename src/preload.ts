import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge } from './shared/types.ts';
function listen<T>(channel: string, callback: (value: T) => void) {
  const listener = (_event: Electron.IpcRendererEvent, value: T) => callback(value);
  ipcRenderer.on(channel, listener); return () => ipcRenderer.removeListener(channel, listener);
}
const bridge: DesktopBridge = {
  getState: () => ipcRenderer.invoke('pet:get-state'), getWorld: () => ipcRenderer.invoke('pet:get-world'), getAIStatus: () => ipcRenderer.invoke('pet:get-ai'),
  getApps: () => ipcRenderer.invoke('pet:get-apps'), getActivity: () => ipcRenderer.invoke('pet:get-activity'),
  command: command => ipcRenderer.send('pet:command', command), setSettings: settings => ipcRenderer.invoke('pet:settings', settings),
  reportRegion: region => ipcRenderer.send('pet:region', region), reportActivity: activity => ipcRenderer.send('pet:activity', activity),
  openHome: tab => ipcRenderer.send('pet:home', tab), openMenu: () => ipcRenderer.send('pet:menu'), quit: () => ipcRenderer.send('pet:quit'),
  requestPermission: kind => ipcRenderer.invoke('pet:permission', kind), prepareAI: () => ipcRenderer.invoke('pet:prepare-ai'), lookNow: () => ipcRenderer.invoke('pet:look'), chat: text => ipcRenderer.invoke('pet:chat', text),
  startGame: () => ipcRenderer.invoke('pet:start-game'), finishGame: result => ipcRenderer.invoke('pet:finish-game', result),
  onState: callback => listen('pet:state', callback), onWorld: callback => listen('pet:world', callback), onAIStatus: callback => listen('pet:ai', callback), onActivity: callback => listen('pet:activity', callback),
  onIntent: callback => listen('pet:intent', callback), onTab: callback => listen('pet:tab', callback), onRecall: callback => listen('pet:recall', callback),
};
contextBridge.exposeInMainWorld('kruemel', bridge);
