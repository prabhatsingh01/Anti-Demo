import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

const IMAGE_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/jpg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif']
};

const RESUME_TYPES = {
  'application/pdf': ['.pdf']
};

export function resolveUploadedFilename(file, kind = 'image') {
  if (file?.filename) return file.filename;
  const allowedMap = kind === 'resume' ? RESUME_TYPES : IMAGE_TYPES;
  const allowedExts = allowedMap[file?.mimetype];
  const rawExt = path.extname(file?.originalname || '').toLowerCase();
  const ext = (allowedExts && allowedExts.includes(rawExt) ? rawExt : allowedExts?.[0]) || rawExt || '';
  return `${crypto.randomUUID()}${ext}`;
}

function createStorage(allowedMap, kind) {
  if (IS_SERVERLESS) {
    return multer.memoryStorage();
  }
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      cb(null, resolveUploadedFilename(file, kind));
    }
  });
}

function createFileFilter(allowedMap, label) {
  const uniqueExts = [...new Set(Object.values(allowedMap).flat())];
  return (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = allowedMap[file.mimetype];

    if (!allowedExts || !allowedExts.includes(ext)) {
      cb(new Error(`Unsupported ${label} file type. Allowed: ${uniqueExts.join(', ')}`));
      return;
    }
    cb(null, true);
  };
}

export const uploadImageMiddleware = multer({
  storage: createStorage(IMAGE_TYPES, 'image'),
  fileFilter: createFileFilter(IMAGE_TYPES, 'image'),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 6
  }
});

export const uploadResumeMiddleware = multer({
  storage: createStorage(RESUME_TYPES, 'resume'),
  fileFilter: createFileFilter(RESUME_TYPES, 'resume PDF'),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 1
  }
});
