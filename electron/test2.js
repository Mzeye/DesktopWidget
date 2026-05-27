const electron = require('electron');
console.log('typeof electron:', typeof electron);
if (typeof electron === 'string') {
  console.log('Got path string, not API. Path:', electron);
  process.exit(1);
}
console.log('electron.app:', typeof electron.app);
