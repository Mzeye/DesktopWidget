"use strict";
const { app } = require('electron');

function setAutoStart(enabled) {
  app.setLoginItemSettings({
    openAtLogin: enabled,
    path: process.execPath,
    args: [],
  });
}

function isAutoStartEnabled() {
  return app.getLoginItemSettings().openAtLogin;
}

module.exports = { setAutoStart, isAutoStartEnabled };
