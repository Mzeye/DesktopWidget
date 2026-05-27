"use strict";
const { Tray, Menu, nativeImage } = require('electron');

let tray = null;
let callbacks = {};

function createTray(cbs) {
  callbacks = cbs;

  // Generate tray icon
  const size = 16;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const cx = 7.5, cy = 7.5;
      const dist = Math.abs(x - cx) + Math.abs(y - cy);
      if (dist < 9) {
        buf[i] = 140; buf[i + 1] = 165; buf[i + 2] = 188; buf[i + 3] = 220;
      }
    }
  }
  tray = new Tray(nativeImage.createFromBuffer(buf, { width: size, height: size }));
  tray.setToolTip('桌面组件');
  updateMenu();
  tray.on('double-click', () => callbacks.onShowSettings && callbacks.onShowSettings());
  return tray;
}

function updateMenu() {
  if (!tray) return;
  const settings = callbacks.getSettings ? callbacks.getSettings() : {};
  const getSt = (type) => callbacks.getWidgetState ? callbacks.getWidgetState(type) : { visible: true };

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示插件',
      submenu: [
        { label: '月视图', type: 'checkbox', checked: getSt('calendar').visible !== false,
          click: () => callbacks.onToggleWidget && callbacks.onToggleWidget('calendar') },
        { label: '备忘录', type: 'checkbox', checked: getSt('memo').visible !== false,
          click: () => callbacks.onToggleWidget && callbacks.onToggleWidget('memo') },
        { label: '待办',   type: 'checkbox', checked: getSt('todo').visible !== false,
          click: () => callbacks.onToggleWidget && callbacks.onToggleWidget('todo') },
        { label: '设置',   type: 'checkbox', checked: getSt('settings').visible !== false,
          click: () => callbacks.onToggleWidget && callbacks.onToggleWidget('settings') },
      ],
    },
    { type: 'separator' },
    { label: '显示/隐藏全部', type: 'normal',
      click: () => callbacks.onToggleVisibility && callbacks.onToggleVisibility() },
    {
      label: '锁定布局', type: 'checkbox', checked: settings.globalLocked || false,
      click: (mi) => callbacks.onToggleLock && callbacks.onToggleLock(mi.checked),
    },
    {
      label: '点击穿透', type: 'checkbox', checked: settings.clickThrough || false,
      click: (mi) => callbacks.onToggleClickThrough && callbacks.onToggleClickThrough(mi.checked),
    },
    { type: 'separator' },
    {
      label: '开机启动', type: 'checkbox', checked: settings.autoStart || false,
      click: (mi) => callbacks.onToggleAutoStart && callbacks.onToggleAutoStart(mi.checked),
    },
    { type: 'separator' },
    { label: '退出', type: 'normal',
      click: () => callbacks.onQuit && callbacks.onQuit() },
  ]);
  tray.setContextMenu(contextMenu);
}

function refreshMenu() { updateMenu(); }
function destroy() { if (tray) { tray.destroy(); tray = null; } }

module.exports = { createTray, updateMenu, refreshMenu, destroy };
