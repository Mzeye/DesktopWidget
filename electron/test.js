const electron = require('electron');
console.log('electron keys:', Object.keys(electron).slice(0, 20));
console.log('electron.app:', electron.app);
console.log('type:', typeof electron);
const { app, BrowserWindow } = electron;
console.log('destructured app:', typeof app);
