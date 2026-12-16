import './config/env.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { connectDB, getDbStatus } from './config/db.js';
import { ensureInitialData } from './services/bootstrapService.js';
import { UPLOADS_DIR } from './middleware/upload.js';
import authRouter from './routes/auth.js';
import portfolioRouter from './routes/portfolio.js';
import projectsRouter from './routes/projects.js';
import messagesRouter from './routes/messages.js';
import adminRouter from './routes/admin.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const ALLOWED_ORIGINS = CLIENT_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean);

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false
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
    return callback(new Error('Not allowed by CORS'));
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '512kb' }));

// Serve uploaded media files securely
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=604800');
    }
  })
);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    stack: 'MERN',
    database: getDbStatus() ? 'connected' : 'fallback',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRouter);
app.use('/api/portfolio', portfolioRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/admin', adminRouter);

// Serve built React frontend in production if client/dist exists
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Central error handler
app.use((err, _req, res, _next) => {
  console.error('[server] Unhandled error:', err);
  res.status(err.status || 500).json({ ok: false, message: err.message || 'Internal server error.' });
});

async function startServer() {
  const connected = await connectDB();
  if (connected) {
    await ensureInitialData();
  }
  app.listen(PORT, () => {
    console.log(`[server] Express API listening on http://localhost:${PORT}`);
  });
}

startServer();
