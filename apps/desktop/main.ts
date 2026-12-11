import path from 'node:path';
import { app, BrowserWindow, ipcMain, Menu } from 'electron';
import { syncTime } from './ntp';
import * as updater from './updater';

declare const __AUTO_INSTALL__: boolean;

const DAY = 24 * 60 * 60 * 1000;
let window: BrowserWindow | null = null;
let quitting = false;

function showWindow() {
  if (!window) return createWindow();
  window.show();
  window.focus();
}

function createWindow() {
  window = new BrowserWindow({
    width: 980,
    height: 640,
    minWidth: 420,
    minHeight: 480,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0d0d0f',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      // Timers must keep time and ring while the window is hidden.
      backgroundThrottling: false,
      // Scrolling the dial should click even before the first mouse press.
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  window.once('ready-to-show', () => window?.show());
  // Closing only hides the window, so running timers still ring. Quit with ⌘Q.
  window.on('close', (event) => {
    if (quitting) return;
    event.preventDefault();
    const current = window!;
    if (current.isFullScreen()) {
      current.once('leave-full-screen', () => current.hide());
      current.setFullScreen(false);
    } else {
      current.hide();
    }
  });
  window.on('closed', () => (window = null));
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  void window.loadFile(path.join(__dirname, '../desktop/index.html'));
}

function createMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: app.name,
        submenu: [
          { role: 'about' },
          { label: 'Check for Updates…', click: () => void updater.check() },
          { type: 'separator' },
          { role: 'hide' },
          { role: 'hideOthers' },
          { role: 'unhide' },
          { type: 'separator' },
          { role: 'quit' },
        ],
      },
      { role: 'editMenu' },
      { role: 'viewMenu' },
      { role: 'windowMenu' },
    ]),
  );
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWindow);
  app.on('activate', showWindow);
  app.on('before-quit', () => (quitting = true));
  app.on('window-all-closed', () => {});

  ipcMain.handle('time:sync', () => syncTime());
  ipcMain.handle('window:show', () => showWindow());

  ipcMain.handle('update:get', () => updater.getState());
  ipcMain.handle('update:check', () => updater.check());
  ipcMain.handle('update:apply', () => updater.apply());
  updater.subscribe((state) => {
    window?.webContents.send('update:state', state);
    if (__AUTO_INSTALL__) {
      console.log('update', JSON.stringify(state));
      if (state.status === 'ready') void updater.apply();
    }
  });

  void app.whenReady().then(() => {
    createMenu();
    createWindow();
    void updater.check();
    setInterval(() => void updater.check(), DAY);
  });
}
