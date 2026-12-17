import app, { ensureAppReady } from './app.js';
import { closeDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5002;
let serverInstance = null;

async function startServer() {
  await ensureAppReady();
  serverInstance = app.listen(PORT, () => {
    console.log(`[server] Express API listening on http://localhost:${PORT}`);
  });
}

async function shutdown(signal) {
  console.log(`[server] ${signal} received, shutting down cleanly...`);
  if (serverInstance) {
    serverInstance.close(async () => {
      await closeDB();
      process.exit(0);
    });
  } else {
    await closeDB();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
