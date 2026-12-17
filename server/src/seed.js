import './config/env.js';
import { closeDB, connectDB } from './config/db.js';
import { ensureInitialData } from './services/bootstrapService.js';

async function seed() {
  const connected = await connectDB();
  if (!connected) {
    console.error('[seed] Cannot seed because PostgreSQL is not connected. Set DATABASE_URL first.');
    process.exit(1);
  }

  await ensureInitialData({ forceProjects: true });
  console.log('[seed] Portfolio CMS database seed complete.');
  await closeDB();
}

seed().catch(async (err) => {
  console.error('[seed] Failed:', err);
  await closeDB();
  process.exit(1);
});
