import './config/env.js';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { ensureInitialData } from './services/bootstrapService.js';

async function seed() {
  const connected = await connectDB();
  if (!connected) {
    console.error('[seed] Cannot seed because MongoDB is not connected. Set MONGODB_URI first.');
    process.exit(1);
  }

  await ensureInitialData({ forceProjects: true });
  console.log('[seed] Portfolio CMS database seed complete.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
