import pg from 'pg';
import { ensureSchema } from '../db/schema.js';

const { Pool } = pg;

let pool = null;
let isDbConnected = false;

function getConnectionString() {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.PG_URI?.trim() ||
    ''
  );
}

function resolveSslConfig(connectionString) {
  if (process.env.PG_SSL === 'false') return false;
  if (process.env.PG_SSL === 'true') return { rejectUnauthorized: false };
  if (/sslmode=(require|verify-ca|verify-full)/i.test(connectionString)) {
    return { rejectUnauthorized: false };
  }
  const isLocal = /@(localhost|127\.0\.0\.1)(:|\/|$)/i.test(connectionString);
  if (process.env.NODE_ENV === 'production' && !isLocal) {
    return { rejectUnauthorized: false };
  }
  return false;
}

function sanitizeConnectionString(connectionString, sslConfig) {
  if (!sslConfig) return connectionString;
  try {
    const parsed = new URL(connectionString);
    // Avoid pg v8.23+ sslmode=require alias deprecation warning when ssl object is provided explicitly
    if (parsed.searchParams.has('sslmode')) {
      parsed.searchParams.delete('sslmode');
    }
    return parsed.toString();
  } catch {
    return connectionString;
  }
}

export async function connectDB() {
  if (isDbConnected && pool) return true;

  const connectionString = getConnectionString();
  if (!connectionString) {
    console.warn('[db] DATABASE_URL not set — running with in-memory fallback data.');
    isDbConnected = false;
    return false;
  }

  const sslConfig = resolveSslConfig(connectionString);
  const candidatePool = new Pool({
    connectionString: sanitizeConnectionString(connectionString, sslConfig),
    ssl: sslConfig,
    max: Number(process.env.PG_POOL_MAX) || (process.env.VERCEL ? 5 : 15),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 8000,
    allowExitOnIdle: true
  });

  candidatePool.on('error', (err) => {
    console.error('[db] Unexpected PostgreSQL pool error:', err.message);
  });

  try {
    await candidatePool.query('SELECT 1');
    await ensureSchema(candidatePool);
    pool = candidatePool;
    isDbConnected = true;

    let dbName = 'postgresql';
    try {
      const parsed = new URL(connectionString);
      dbName = parsed.pathname.replace(/^\//, '') || dbName;
    } catch {
      // Keep default label
    }
    console.log(`[db] Connected to PostgreSQL: ${dbName}`);
    return true;
  } catch (err) {
    isDbConnected = false;
    await candidatePool.end().catch(() => {});
    pool = null;
    console.warn(`[db] PostgreSQL unavailable (${err.message}) — falling back to in-memory data.`);
    return false;
  }
}

export function getDbStatus() {
  return isDbConnected && Boolean(pool);
}

export function getPool() {
  if (!pool) {
    throw new Error('PostgreSQL pool is not initialized.');
  }
  return pool;
}

export async function query(text, params = []) {
  return getPool().query(text, params);
}

export async function withTransaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function closeDB() {
  isDbConnected = false;
  if (pool) {
    const activePool = pool;
    pool = null;
    await activePool.end().catch(() => {});
  }
}
