import { spawn } from 'child_process';
import { createServer } from 'vite';

async function start() {
  // Start Vite dev server
  console.log('[dev] Starting Vite dev server...');
  const server = await createServer({
    configFile: './vite.config.ts',
  });
  await server.listen();
  server.printUrls();

  // Start Electron with ELECTRON_RUN_AS_NODE removed from env
  console.log('[dev] Starting Electron...');
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;

  const electron = spawn('npx', ['electron', '.'], {
    stdio: 'inherit',
    shell: true,
    env,
  });

  electron.on('close', () => {
    server.close();
    process.exit(0);
  });

  process.on('SIGINT', () => {
    electron.kill();
    server.close();
    process.exit(0);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
