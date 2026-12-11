import path from 'node:path';
import { app, Menu, nativeImage, Tray, type MenuItemConstructorOptions } from 'electron';
import type { TrayAction, TrayState } from '../../src/shared/tray';

let tray: Tray | null = null;
let lastMenu = '';

export function createTray(open: () => void, act: (action: TrayAction) => void) {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'trayTemplate.png'));
  icon.setTemplateImage(true);
  tray = new Tray(icon);
  tray.setToolTip('Right on Time');

  const render = (state: TrayState) => {
    // The countdown changes every second; rebuild the menu only when its items do.
    tray?.setTitle(state.title, { fontType: 'monospacedDigit' });
    const key = JSON.stringify({ ...state, title: '' });
    if (key === lastMenu) return;
    lastMenu = key;
    const items: MenuItemConstructorOptions[] = [];
    if (state.ringing) items.push({ label: 'Silence timer', click: () => act({ type: 'silence' }) }, { type: 'separator' });
    for (const t of state.timers) {
      items.push({
        label: t.label,
        submenu: [
          { label: t.running ? 'Pause' : 'Start', click: () => act({ type: 'toggle', id: t.id }) },
          { label: 'Reset', click: () => act({ type: 'reset', id: t.id }) },
        ],
      });
    }
    if (state.nextAlarm) items.push({ label: state.nextAlarm, enabled: false });
    if (items.length) items.push({ type: 'separator' });
    items.push({ label: 'Open Right on Time', click: open }, { label: 'Quit', click: () => app.quit() });
    tray?.setContextMenu(Menu.buildFromTemplate(items));
  };

  render({ title: '', timers: [], nextAlarm: null, ringing: false });
  return render;
}
