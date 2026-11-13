import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge } from './shared/types.ts';
function listen<T>(channel: string, callback: (value: T) => void) {
  const listener = (_event: Electron.IpcRendererEvent, value: T) => callback(value);
  ipcRenderer.on(channel, listener); return () => ipcRenderer.removeListener(channel, listener);
}
const bridge: DesktopBridge = {
  searchPlaces:query=>ipcRenderer.invoke('pet:places',query),configureLocation:()=>ipcRenderer.invoke('pet:location'),refreshWeather:()=>ipcRenderer.invoke('pet:weather-refresh'),getWeather:()=>ipcRenderer.invoke('pet:weather'),onWeather:callback=>listen('pet:weather',callback),
  addProp:kind=>ipcRenderer.invoke('pet:add-prop',kind),moveProp:prop=>ipcRenderer.send('pet:move-prop',prop),removeProp:id=>ipcRenderer.send('pet:remove-prop',id),removeToy:id=>ipcRenderer.send('pet:remove-toy',id),
  lifeEvent:(kind,detail)=>ipcRenderer.send('pet:life-event',{kind,detail}),humorFeedback:(id,kind)=>ipcRenderer.invoke('pet:humor-feedback',{id,kind}),frameMemory:id=>ipcRenderer.invoke('pet:frame-memory',id),
  forgetAlbum:id=>ipcRenderer.invoke('pet:forget-album',id),
  recallAlbum:id=>ipcRenderer.invoke('pet:recall-album',id),
  getState: () => ipcRenderer.invoke('pet:get-state'), getWorld: () => ipcRenderer.invoke('pet:get-world'), getAIStatus: () => ipcRenderer.invoke('pet:get-ai'),
  getMusic:()=>ipcRenderer.invoke('pet:get-music'),onMusic:callback=>listen('pet:music',callback),
  getApps: () => ipcRenderer.invoke('pet:get-apps'), getActivity: () => ipcRenderer.invoke('pet:get-activity'),
  getAttention: () => ipcRenderer.invoke('pet:get-attention'), getHouseView: () => ipcRenderer.invoke('pet:get-house-view'), getClock: () => ipcRenderer.invoke('pet:get-clock'),
  command: command => ipcRenderer.send('pet:command', command), setSettings: settings => ipcRenderer.invoke('pet:settings', settings),
  reportRegion: region => ipcRenderer.send('pet:region', region), reportActivity: activity => ipcRenderer.send('pet:activity', activity),
  openHome: tab => ipcRenderer.send('pet:home', tab), openMenu: () => ipcRenderer.send('pet:menu'), quit: () => ipcRenderer.send('pet:quit'),
  requestPermission: kind => ipcRenderer.invoke('pet:permission', kind), prepareAI: () => ipcRenderer.invoke('pet:prepare-ai'), lookNow: () => ipcRenderer.invoke('pet:look'), chat: text => ipcRenderer.invoke('pet:chat', text),
  setHouse: house => ipcRenderer.invoke('pet:set-house', house), forgetMemory: id => ipcRenderer.invoke('pet:forget-memory', id), eatCookie: id => ipcRenderer.send('pet:eat-cookie', id),
  moveCookie: position => ipcRenderer.send('pet:move-cookie', position), cleanMess: (id, x, y) => ipcRenderer.send('pet:clean-mess', { id, x, y }), careRabbit: action => ipcRenderer.send('pet:rabbit-care', action),
  throwToy:kind=>ipcRenderer.send('pet:toy',kind),clearToys:()=>ipcRenderer.send('pet:clear-toys'),
  getAvatar:()=>ipcRenderer.invoke('pet:get-avatar'),mountAvatar:(place,rect)=>ipcRenderer.invoke('pet:mount-avatar',{place,rect}),unmountAvatar:(place,origin,keepGame)=>ipcRenderer.send('pet:unmount-avatar',{place,origin,keepGame}),avatarArrived:token=>ipcRenderer.send('pet:avatar-arrived',token),onAvatar:callback=>listen('pet:avatar',callback),
  startGame: (kind,rect,resumeId) => ipcRenderer.invoke('pet:start-game', {kind,rect,resumeId}), finishGame: result => ipcRenderer.invoke('pet:finish-game', result),
  onState: callback => listen('pet:state', callback), onWorld: callback => listen('pet:world', callback), onAIStatus: callback => listen('pet:ai', callback), onActivity: callback => listen('pet:activity', callback),
  onIntent: callback => listen('pet:intent', callback), onTab: callback => listen('pet:tab', callback), onRecall: callback => listen('pet:recall', callback),
  onAttention: callback => listen('pet:attention', callback), onHouseView: callback => listen('pet:house-view', callback), onCookie: callback => listen('pet:cookie', callback),
  onClock: callback => listen('pet:clock', callback),
};
contextBridge.exposeInMainWorld('kruemel', bridge);
