import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { connectDB, getDbStatus } from './config/db.js';
import projectsRouter from './routes/projects.js';
import messagesRouter from './routes/messages.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    stack: 'MERN',
    database: getDbStatus() ? 'connected' : 'fallback',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/projects', projectsRouter);
app.use('/api/messages', messagesRouter);

// Serve built React frontend in production if client/dist exists
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Central error handler
app.use((err, _req, res, _next) => {
  console.error('[server] Unhandled error:', err);
  res.status(500).json({ ok: false, message: 'Internal server error.' });
});

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`[server] Express API listening on http://localhost:${PORT}`);
  });
}

startServer();
