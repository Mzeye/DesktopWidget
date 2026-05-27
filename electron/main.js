"use strict";
const { app, globalShortcut } = require('electron');
const wm = require('./widget-manager');
const tray = require('./tray');
const autostart = require('./autostart');
const store = require('./store');

// Single instance lock: prevent duplicate app launches
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    // User tried to launch a second instance — show existing windows
    for (const type of ['calendar', 'memo', 'todo', 'settings']) {
      wm.showWidget(type);
    }
    const w = wm.getWidget('settings');
    if (w && !w.window.isDestroyed()) w.window.focus();
  });

  app.whenReady().then(init);
}

function init() {
  wm.setupIPC();

  // Create widget windows
  const types = ['calendar', 'memo', 'todo', 'settings'];
  for (const type of types) {
    const state = store.getWidgetState(type);
    if (state.visible) wm.createWidget(type);
  }

  // Apply saved global state
  const settings = store.getSettings();
  if (settings.globalLocked) setTimeout(() => wm.setGlobalLocked(true), 1000);
  if (settings.clickThrough) setTimeout(() => wm.setClickThrough(true), 1500);
  if (settings.autoStart) autostart.setAutoStart(true);

  // System tray
  tray.createTray({
    onShowWidget: (type) => wm.showWidget(type),
    onToggleWidget: (type) => wm.toggleWidget(type),
    onShowSettings: () => { wm.showWidget('settings'); const w = wm.getWidget('settings'); if (w && !w.window.isDestroyed()) w.window.focus(); },
    onToggleVisibility: () => { wm.toggleAllVisibility(); tray.refreshMenu(); },
    onToggleLock: (locked) => {
      store.updateSettings({ globalLocked: locked });
      wm.setGlobalLocked(locked);
      tray.refreshMenu();
    },
    onToggleClickThrough: (enabled) => {
      store.updateSettings({ clickThrough: enabled });
      wm.setClickThrough(enabled);
      tray.refreshMenu();
    },
    onToggleAutoStart: (enabled) => {
      store.updateSettings({ autoStart: enabled });
      autostart.setAutoStart(enabled);
      tray.refreshMenu();
    },
    onQuit: () => { wm.destroyAll(); app.quit(); },
    getSettings: () => store.getSettings(),
    getWidgetState: (t) => store.getWidgetState(t),
  });

  // Global shortcuts (unregister first to avoid conflicts from stale instances)
  globalShortcut.unregisterAll();
  const registerShortcut = (key, action, name) => {
    try {
      const ok = globalShortcut.register(key, action);
      if (!ok) console.warn(`[shortcut] ${name} (${key}) may conflict`);
      return ok;
    } catch (e) {
      console.error(`[shortcut] ${name} failed:`, e.message);
      return false;
    }
  };

  registerShortcut('CommandOrControl+Shift+Space', () => {
    wm.toggleAllVisibility();
    tray.refreshMenu();
  }, 'Toggle visibility');

  registerShortcut('CommandOrControl+Shift+S', () => {
    wm.showWidget('settings');
    const w = wm.getWidget('settings');
    if (w && !w.window.isDestroyed()) w.window.focus();
  }, 'Open settings');

  registerShortcut('CommandOrControl+Shift+L', () => {
    const cur = store.getSettings().globalLocked;
    store.updateSettings({ globalLocked: !cur });
    wm.setGlobalLocked(!cur);
    tray.refreshMenu();
  }, 'Toggle lock');

  registerShortcut('CommandOrControl+Shift+T', () => {
    wm.showWidget('todo');
    const w = wm.getWidget('todo');
    if (w && !w.window.isDestroyed()) {
      w.window.focus();
      // Short delay to ensure renderer is ready before sending IPC
      setTimeout(() => {
        if (w && !w.window.isDestroyed()) {
          w.window.webContents.send('shortcut:add-todo');
        }
      }, 300);
    }
  }, 'Quick add todo');
}

app.on('before-quit', () => { globalShortcut.unregisterAll(); });
app.on('activate', () => {
  for (const type of ['calendar', 'memo', 'todo', 'settings']) wm.showWidget(type);
});
