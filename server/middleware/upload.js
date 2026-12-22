/**
 * Multer middleware accepting one audio file and one poster image in a single
 * multipart/form-data request. Files are written to disk using UUID filenames
 * mapped from allowlisted MIME types so client-supplied filenames can never
 * trigger path traversal or overwrite existing media.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import {
  ALLOWED_AUDIO_EXTENSIONS,
  ALLOWED_AUDIO_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  AUDIO_DIR,
  MAX_AUDIO_SIZE_BYTES,
  MAX_POSTER_SIZE_BYTES,
  POSTERS_DIR,
} from '../config.js';
import { AppError } from './errorHandler.js';

function resolveAudioUpload(file) {
  const mime = (file.mimetype || '').toLowerCase();
  if (ALLOWED_AUDIO_MIME_TYPES[mime]) {
    const ext = ALLOWED_AUDIO_MIME_TYPES[mime];
    return {
      ext,
      canonicalMime: ext === '.flac' ? 'audio/flac' : mime,
    };
  }
  if (!mime || mime === 'application/octet-stream') {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const canonicalMime = ALLOWED_AUDIO_EXTENSIONS[ext];
    if (canonicalMime) {
      return { ext, canonicalMime };
    }
  }
  return null;
}

const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    if (file.fieldname === 'audio') {
      return cb(null, AUDIO_DIR);
    }
    if (file.fieldname === 'poster') {
      return cb(null, POSTERS_DIR);
    }
    return cb(new AppError(`Unexpected upload field: ${file.fieldname}`, 400, 'INVALID_FIELD'));
  },
  filename: (_req, file, cb) => {
    if (file.fieldname === 'audio') {
      const resolved = resolveAudioUpload(file);
      if (!resolved) {
        return cb(new AppError('Unsupported file type.', 400, 'INVALID_MIME_TYPE'));
      }
      file.mimetype = resolved.canonicalMime;
      return cb(null, `${crypto.randomUUID()}${resolved.ext}`);
    }

    const ext = ALLOWED_IMAGE_MIME_TYPES[file.mimetype];
    if (!ext) {
      return cb(new AppError('Unsupported file type.', 400, 'INVALID_MIME_TYPE'));
    }

    return cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  if (file.fieldname === 'audio') {
    const resolved = resolveAudioUpload(file);
    if (!resolved) {
      return cb(
        new AppError(
          'Unsupported audio format. Please upload an MP3, WAV, OGG, M4A, or FLAC file.',
          400,
          'INVALID_AUDIO_TYPE'
        )
      );
    }
    file.mimetype = resolved.canonicalMime;
    return cb(null, true);
  }

  if (file.fieldname === 'poster') {
    if (!ALLOWED_IMAGE_MIME_TYPES[file.mimetype]) {
      return cb(
        new AppError(
          'Unsupported poster image format. Please upload a JPG, PNG, or WebP image.',
          400,
          'INVALID_POSTER_TYPE'
        )
      );
    }
    return cb(null, true);
  }

  return cb(new AppError(`Unexpected field "${file.fieldname}".`, 400, 'INVALID_FIELD'));
}

const rawUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_AUDIO_SIZE_BYTES,
    files: 2,
    fields: 10,
  },
}).fields([
  { name: 'audio', maxCount: 1 },
  { name: 'poster', maxCount: 1 },
]);

/**
 * Wraps multer so poster images also enforce the tighter 6 MB cap, cleaning up
 * both temporary files on disk if validation fails mid-request.
 */
export function uploadSongMedia(req, res, next) {
  rawUpload(req, res, (err) => {
    if (err) {
      cleanupUploadedFiles(req.files);
      return next(err);
    }

    const posterFile = req.files?.poster?.[0];
    if (posterFile && posterFile.size > MAX_POSTER_SIZE_BYTES) {
      cleanupUploadedFiles(req.files);
      return next(
        new AppError(
          'Poster image exceeds the 6 MB maximum size.',
          413,
          'POSTER_TOO_LARGE'
        )
      );
    }

    return next();
  });
}

/**
 * Best-effort cleanup helper used whenever a song upload is rejected after
 * multer has already written one or both files to disk.
 */
export function cleanupUploadedFiles(files) {
  if (!files) return;
  const all = [...(files.audio || []), ...(files.poster || [])];
  for (const file of all) {
    try {
      if (file?.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    } catch {
      // Ignore cleanup errors so the original validation error is preserved.
    }
  }
}
