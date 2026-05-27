"use strict";
const { BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const store = require('./store');

const widgets = {};
const isDev = !require('electron').app.isPackaged;

function applyWindowLevel(win, level) {
  if (win.isDestroyed()) return;
  switch (level) {
    case 'desktop':
      win.setAlwaysOnTop(true, 'normal');
      break;
    case 'standard':
      win.setAlwaysOnTop(false);
      break;
    case 'ontop':
      win.setAlwaysOnTop(true, 'screen-saver');
      break;
    default:
      win.setAlwaysOnTop(true, 'normal');
  }
}

function createWidget(type) {
  const state = store.getWidgetState(type);
  if (!state.visible) return null;

  const win = new BrowserWindow({
    x: state.x,
    y: state.y,
    width: state.width,
    height: state.height,
    minWidth: 230,
    minHeight: 200,
    frame: false,
    transparent: true,
    skipTaskbar: true,
    resizable: true,
    hasShadow: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const url = isDev
    ? `http://localhost:5173?widget=${type}`
    : `file://${path.join(__dirname, '../dist/index.html')}?widget=${type}`;

  win.loadURL(url);
  win.setOpacity(state.opacity || 1);
  applyWindowLevel(win, state.windowLevel || 'desktop');

  // Position/size tracking
  let moveTimer = null;
  const saveBounds = () => {
    moveTimer = null;
    if (!win.isDestroyed()) {
      const [x, y] = win.getPosition();
      const [w, h] = win.getSize();
      store.updateWidgetState(type, { x, y, width: w, height: h });
    }
  };
  win.on('move', () => {
    if (moveTimer) clearTimeout(moveTimer);
    moveTimer = setTimeout(saveBounds, 500);
  });
  win.on('resize', () => {
    if (moveTimer) clearTimeout(moveTimer);
    moveTimer = setTimeout(saveBounds, 500);
  });
  win.on('closed', () => { delete widgets[type]; });

  widgets[type] = { window: win, type };
  return win;
}

function showWidget(type) {
  if (widgets[type] && !widgets[type].window.isDestroyed()) {
    widgets[type].window.show();
    store.updateWidgetState(type, { visible: true });
    return;
  }
  store.updateWidgetState(type, { visible: true });
  createWidget(type);
}

function hideWidget(type) {
  if (widgets[type] && !widgets[type].window.isDestroyed()) {
    widgets[type].window.hide();
    store.updateWidgetState(type, { visible: false });
  }
}

function toggleWidget(type) {
  const state = store.getWidgetState(type);
  state.visible ? hideWidget(type) : showWidget(type);
}

function setWidgetOpacity(type, opacity) {
  if (widgets[type] && !widgets[type].window.isDestroyed()) {
    widgets[type].window.setOpacity(opacity);
    store.updateWidgetState(type, { opacity });
  }
}

function setWidgetWindowLevel(type, level) {
  if (widgets[type] && !widgets[type].window.isDestroyed()) {
    applyWindowLevel(widgets[type].window, level);
    store.updateWidgetState(type, { windowLevel: level });
  }
}

function setWidgetLocked(type, locked) {
  store.updateWidgetState(type, { locked });
  if (widgets[type] && !widgets[type].window.isDestroyed()) {
    widgets[type].window.webContents.send('widget:lock-changed', locked);
  }
}

function setGlobalLocked(locked) {
  for (const type of Object.keys(widgets)) {
    setWidgetLocked(type, locked);
  }
}

function setClickThrough(enabled) {
  for (const type of Object.keys(widgets)) {
    if (type === 'settings') continue; // Settings never goes click-through
    const w = widgets[type];
    if (w && !w.window.isDestroyed()) {
      enabled ? w.window.setIgnoreMouseEvents(true, { forward: true })
              : w.window.setIgnoreMouseEvents(false);
      w.window.webContents.send('widget:click-through-changed', enabled);
    }
  }
}

function toggleAllVisibility() {
  const settings = store.getSettings();
  const newVisible = !settings.allVisible;
  store.updateSettings({ allVisible: newVisible });
  const types = ['calendar', 'memo', 'todo', 'settings'];
  for (const type of types) {
    newVisible ? showWidget(type) : hideWidget(type);
  }
}

function broadcastData() {
  const data = store.getData();
  for (const type of Object.keys(widgets)) {
    const w = widgets[type];
    if (w && !w.window.isDestroyed()) {
      w.window.webContents.send('data:updated', data);
    }
  }
}

function broadcastTheme(theme) {
  for (const type of Object.keys(widgets)) {
    const w = widgets[type];
    if (w && !w.window.isDestroyed()) {
      w.window.webContents.send('theme:changed', theme);
    }
  }
}

function getWidget(type) {
  return widgets[type] || null;
}

function destroyAll() {
  for (const type of Object.keys(widgets)) {
    if (widgets[type] && !widgets[type].window.isDestroyed()) {
      widgets[type].window.close();
    }
  }
}

// --- IPC ---
function setupIPC() {
  ipcMain.handle('widget:get-data', () => store.getData());
  ipcMain.handle('widget:get-settings', () => store.getSettings());
  ipcMain.handle('widget:get-widget-state', (_e, type) => store.getWidgetState(type));
  ipcMain.handle('widget:get-all-states', () => {
    const types = ['calendar', 'memo', 'todo', 'settings'];
    const states = {};
    for (const t of types) states[t] = store.getWidgetState(t);
    return states;
  });

  ipcMain.on('widget:update-data', (_e, partial) => {
    store.updateData(partial);
    broadcastData();
  });

  ipcMain.on('widget:set-opacity', (_e, type, opacity) => { setWidgetOpacity(type, opacity); });
  ipcMain.on('widget:set-window-level', (_e, type, level) => { setWidgetWindowLevel(type, level); });
  ipcMain.on('widget:show', (_e, type) => { showWidget(type); });
  ipcMain.on('widget:hide', (_e, type) => { hideWidget(type); });
  ipcMain.on('widget:toggle-visibility', (_e, type) => { toggleWidget(type); });

  ipcMain.on('theme:broadcast', (_e, theme) => { broadcastTheme(theme); });

  ipcMain.handle('settings:set-auto-start', (_e, enabled) => {
    store.updateSettings({ autoStart: enabled });
    require('./autostart').setAutoStart(enabled);
    require('./tray').refreshMenu();
    return store.getSettings();
  });
  ipcMain.handle('settings:set-click-through', (_e, enabled) => {
    store.updateSettings({ clickThrough: enabled });
    setClickThrough(enabled);
    require('./tray').refreshMenu();
    return store.getSettings();
  });
  ipcMain.handle('settings:set-locked', (_e, locked) => {
    store.updateSettings({ globalLocked: locked });
    setGlobalLocked(locked);
    require('./tray').refreshMenu();
    return store.getSettings();
  });

  ipcMain.on('widget:minimize', (_e, type) => {
    if (widgets[type] && !widgets[type].window.isDestroyed()) widgets[type].window.minimize();
  });
  ipcMain.on('widget:close', (_e, type) => { hideWidget(type); });
  ipcMain.handle('widget:update-settings', (_e, partial) => {
    store.updateSettings(partial);
    return store.getSettings();
  });
}

module.exports = {
  createWidget, showWidget, hideWidget, toggleWidget,
  setWidgetOpacity, setWidgetWindowLevel, setWidgetLocked, setGlobalLocked,
  setClickThrough, toggleAllVisibility, broadcastData, broadcastTheme,
  getWidget, destroyAll, setupIPC,
};
