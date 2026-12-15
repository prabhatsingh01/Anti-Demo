import mongoose from 'mongoose';

let isDbConnected = false;

export async function connectDB() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    console.warn('[db] MONGODB_URI not set — running with in-memory fallback data.');
    isDbConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000
    });
    isDbConnected = true;
    console.log(`[db] Connected to MongoDB: ${mongoose.connection.name}`);
    return true;
  } catch (err) {
    isDbConnected = false;
    console.warn(`[db] MongoDB unavailable (${err.message}) — falling back to in-memory data.`);
    return false;
  }
}

export function getDbStatus() {
  return isDbConnected && mongoose.connection.readyState === 1;
}
