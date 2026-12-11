import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge, UpdateState } from '../../src/shared/update';

const bridge: DesktopBridge = {
  getUpdateState: () => ipcRenderer.invoke('update:get'),
  onUpdateState: (listener) => {
    const handler = (_: unknown, state: UpdateState) => listener(state);
    ipcRenderer.on('update:state', handler);
    return () => void ipcRenderer.removeListener('update:state', handler);
  },
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  applyUpdate: () => ipcRenderer.invoke('update:apply'),
  syncTime: () => ipcRenderer.invoke('time:sync'),
  showWindow: () => ipcRenderer.invoke('window:show'),
  setTray: (state) => ipcRenderer.send('tray:set', state),
  onTrayAction: (listener) => {
    const handler = (_: unknown, action: Parameters<typeof listener>[0]) => listener(action);
    ipcRenderer.on('tray:action', handler);
    return () => void ipcRenderer.removeListener('tray:action', handler);
  },
  setKeepAwake: (on) => ipcRenderer.send('power:keep-awake', on),
};

contextBridge.exposeInMainWorld('desktop', bridge);
