import './config/env.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { connectDB, getDbStatus } from './config/db.js';
import { ensureInitialData } from './services/bootstrapService.js';
import { UPLOADS_DIR } from './middleware/upload.js';
import { Media } from './models/Media.js';
import authRouter from './routes/auth.js';
import portfolioRouter from './routes/portfolio.js';
import projectsRouter from './routes/projects.js';
import messagesRouter from './routes/messages.js';
import adminRouter from './routes/admin.js';

const app = express();
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const ALLOWED_ORIGINS = CLIENT_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean);

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false
  })
);

app.use(
  compression({
    threshold: 1024
  })
);

app.use(
  cors((req, callback) => {
    const origin = req.header('Origin');
    if (!origin || ALLOWED_ORIGINS.includes(origin)) {
      return callback(null, { origin: true, credentials: true });
    }
    try {
      const originHost = new URL(origin).host;
      if (originHost && originHost === req.header('host')) {
        return callback(null, { origin: true, credentials: true });
      }
    } catch {
      // Invalid Origin header
    }
    const corsError = new Error('Not allowed by CORS');
    corsError.status = 403;
    return callback(corsError);
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '512kb' }));

let initPromise = null;
let isInitialized = false;

export async function ensureAppReady() {
  if (isInitialized && getDbStatus()) return;
  if (!initPromise) {
    initPromise = (async () => {
      const connected = await connectDB();
      if (connected) {
        await ensureInitialData();
      }
      isInitialized = true;
    })().finally(() => {
      initPromise = null;
    });
  }
  await initPromise;
}

// Ensure DB & seed data are initialized before API/media requests (serverless cold-start safe)
app.use(['/api', '/uploads'], async (_req, _res, next) => {
  try {
    await ensureAppReady();
    next();
  } catch (err) {
    next(err);
  }
});

// Serve local disk uploads first when present
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    maxAge: '7d',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    }
  })
);

// Fallback: serve uploaded media stored in PostgreSQL (used on serverless platforms like Vercel)
app.get('/uploads/:filename', async (req, res, next) => {
  try {
    const safeName = path.basename(String(req.params.filename || ''));
    if (!safeName || !/^[a-zA-Z0-9._-]+$/.test(safeName) || !getDbStatus()) {
      return res.status(404).json({ ok: false, message: 'File not found.' });
    }
    const fileRecord = await Media.findFileByFilename(safeName);
    if (!fileRecord?.file_data) {
      return res.status(404).json({ ok: false, message: 'File not found.' });
    }
    res.setHeader('Content-Type', fileRecord.mime_type || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(fileRecord.file_data);
  } catch (err) {
    next(err);
  }
});

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    stack: 'PERN',
    engine: 'postgresql',
    database: getDbStatus() ? 'connected' : 'fallback',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRouter);
app.use('/api/portfolio', portfolioRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/admin', adminRouter);

// Serve built React frontend locally in production if client/dist exists (skipped on Vercel static CDN)
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (!process.env.VERCEL && fs.existsSync(clientDistPath)) {
  app.use(
    '/assets',
    express.static(path.join(clientDistPath, 'assets'), {
      maxAge: '1y',
      immutable: true
    })
  );

  app.use(
    express.static(clientDistPath, {
      maxAge: '1h',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      }
    })
  );

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Central error handler
app.use((err, _req, res, _next) => {
  console.error('[server] Unhandled error:', err);
  res.status(err.status || 500).json({ ok: false, message: err.message || 'Internal server error.' });
});

export default app;
