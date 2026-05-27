"use strict";
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getData: () => ipcRenderer.invoke('widget:get-data'),
  updateData: (partial) => ipcRenderer.send('widget:update-data', partial),
  onDataUpdated: (cb) => {
    const h = (_e, d) => cb(d);
    ipcRenderer.on('data:updated', h);
    return () => ipcRenderer.removeListener('data:updated', h);
  },

  getSettings: () => ipcRenderer.invoke('widget:get-settings'),
  updateSettings: (p) => ipcRenderer.invoke('widget:update-settings', p),

  getWidgetState: (t) => ipcRenderer.invoke('widget:get-widget-state', t),
  getAllStates: () => ipcRenderer.invoke('widget:get-all-states'),

  showWidget: (t) => ipcRenderer.send('widget:show', t),
  hideWidget: (t) => ipcRenderer.send('widget:hide', t),
  toggleWidgetVisibility: (t) => ipcRenderer.send('widget:toggle-visibility', t),

  setOpacity: (t, o) => ipcRenderer.send('widget:set-opacity', t, o),
  setWindowLevel: (t, l) => ipcRenderer.send('widget:set-window-level', t, l),

  setAutoStart: (v) => ipcRenderer.invoke('settings:set-auto-start', v),
  setClickThrough: (v) => ipcRenderer.invoke('settings:set-click-through', v),
  setGlobalLocked: (v) => ipcRenderer.invoke('settings:set-locked', v),

  minimizeWidget: (t) => ipcRenderer.send('widget:minimize', t),
  closeWidget: (t) => ipcRenderer.send('widget:close', t),

  broadcastTheme: (theme) => ipcRenderer.send('theme:broadcast', theme),
  onThemeChanged: (cb) => {
    const h = (_e, t) => cb(t);
    ipcRenderer.on('theme:changed', h);
    return () => ipcRenderer.removeListener('theme:changed', h);
  },

  onLockChanged: (cb) => {
    const h = (_e, l) => cb(l);
    ipcRenderer.on('widget:lock-changed', h);
    return () => ipcRenderer.removeListener('widget:lock-changed', h);
  },
  onClickThroughChanged: (cb) => {
    const h = (_e, v) => cb(v);
    ipcRenderer.on('widget:click-through-changed', h);
    return () => ipcRenderer.removeListener('widget:click-through-changed', h);
  },

  // Shortcut listener
  onAddTodoShortcut: (cb) => {
    const h = () => cb();
    ipcRenderer.on('shortcut:add-todo', h);
    return () => ipcRenderer.removeListener('shortcut:add-todo', h);
  },
});
