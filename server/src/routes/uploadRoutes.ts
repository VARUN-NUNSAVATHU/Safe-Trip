import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { ENV } from '../config/env.js';
import { User } from '../models/User.js';
import { dataStore } from '../services/dataStore.js';

const router = Router();

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const uploadRoot = path.resolve(process.cwd(), ENV.UPLOAD_DIR);
const avatarDir = path.join(uploadRoot, 'avatars');
const evidenceDir = path.join(uploadRoot, 'evidence');

function ensureUploadDirs() {
  for (const dir of [uploadRoot, avatarDir, evidenceDir]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}
ensureUploadDirs();

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    ensureUploadDirs();
    const isEvidence = req.path.includes('evidence');
    cb(null, isEvidence ? evidenceDir : avatarDir);
  },
  filename: (_req, file, cb) => {
    const ext = MIME_TO_EXT[file.mimetype] || path.extname(file.originalname) || '.bin';
    const safeName = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err: any = new Error(`Invalid file format: ${file.mimetype}. Allowed: image/jpeg, image/png, image/webp`);
      err.statusCode = 415;
      return cb(err);
    }
    cb(null, true);
  },
});

/**
 * Dual-mode middleware: parses multipart/form-data via Multer when sent as FormData,
 * or falls through cleanly if client sent JSON base64 payload (mobile RN / legacy compatibility).
 */
const handleOptionalMultipart = (fieldName: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('multipart/form-data')) {
      return upload.single(fieldName)(req, res, next);
    }
    return next();
  };
};

/**
 * @route   POST /api/upload/avatar
 * @desc    Upload user avatar via multipart/form-data (Multer) or base64 JSON, persisted to disk & user profile
 * @access  Private
 */
router.post('/avatar', requireAuth, handleOptionalMultipart('avatar'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    let storedFilename = '';
    let mimeType = '';
    let fileSize = 0;

    if (req.file) {
      storedFilename = req.file.filename;
      mimeType = req.file.mimetype;
      fileSize = req.file.size;
    } else {
      const { fileType, fileBase64, sizeBytes } = req.body || {};

      if (!fileBase64 || !fileType) {
        res.status(400).json({
          success: false,
          statusCode: 400,
          error: 'Bad Request',
          message: 'Provide multipart "avatar" file or JSON { fileType, fileBase64 }.',
        });
        return;
      }

      if (!ALLOWED_MIME_TYPES.has(fileType)) {
        res.status(415).json({
          success: false,
          statusCode: 415,
          error: 'Unsupported Media Type',
          message: `Invalid file format: ${fileType}. Allowed formats: ${Array.from(ALLOWED_MIME_TYPES).join(', ')}`,
        });
        return;
      }

      const buffer = Buffer.from(String(fileBase64).replace(/^data:image\/\w+;base64,/, ''), 'base64');
      const effectiveSize = Math.max(buffer.byteLength, Number(sizeBytes) || 0);

      if (effectiveSize > MAX_FILE_SIZE_BYTES) {
        res.status(413).json({
          success: false,
          statusCode: 413,
          error: 'Payload Too Large',
          message: 'Avatar file size exceeds 5MB limit.',
        });
        return;
      }

      ensureUploadDirs();
      const ext = MIME_TO_EXT[fileType] || '.png';
      storedFilename = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
      fs.writeFileSync(path.join(avatarDir, storedFilename), buffer);
      mimeType = fileType;
      fileSize = buffer.byteLength;
    }

    const fileUrl = `/uploads/avatars/${storedFilename}`;

    if (mongoose.connection.readyState === 1 && mongoose.isValidObjectId(userId)) {
      await User.findByIdAndUpdate(userId, { avatarUrl: fileUrl }).catch(() => {});
    }
    dataStore.updateUser(userId, { avatarUrl: fileUrl });

    res.status(201).json({
      success: true,
      statusCode: 201,
      fileUrl,
      mimeType,
      sizeBytes: fileSize,
      storage: 'local-disk',
      message: 'Avatar uploaded and saved to profile.',
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      statusCode: error.statusCode || 500,
      message: error.message || 'Upload failed.',
    });
  }
});

/**
 * @route   POST /api/upload/trip-evidence
 * @desc    Upload safety check-in / incident photo for an active trip using Multer
 * @access  Private
 */
router.post('/trip-evidence', requireAuth, upload.single('photo'), (req: AuthRequest, res: Response): void => {
  if (!req.file) {
    res.status(400).json({
      success: false,
      statusCode: 400,
      message: 'Multipart form field "photo" is required.',
    });
    return;
  }

  const fileUrl = `/uploads/evidence/${req.file.filename}`;
  res.status(201).json({
    success: true,
    statusCode: 201,
    fileUrl,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
  });
});

export default router;
