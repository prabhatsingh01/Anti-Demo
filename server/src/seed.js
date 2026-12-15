import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { Project } from './models/Project.js';
import { DEFAULT_PROJECTS } from './data/defaultProjects.js';

async function seed() {
  const connected = await connectDB();
  if (!connected) {
    console.error('[seed] Cannot seed because MongoDB is not connected. Set MONGODB_URI first.');
    process.exit(1);
  }

  for (const item of DEFAULT_PROJECTS) {
    await Project.findOneAndUpdate({ slug: item.slug }, item, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    });
  }

  console.log(`[seed] Upserted ${DEFAULT_PROJECTS.length} portfolio projects.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
