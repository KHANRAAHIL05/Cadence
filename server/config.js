/**
 * Central configuration for the Pulse backend.
 * Keeping paths, size limits, and allowed media MIME types in one module
 * ensures upload validation, streaming, and seed scripts stay consistent.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PORT = Number(process.env.PORT) || 3000;

// Root directory for uploaded media files on the local filesystem.
export const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
export const AUDIO_DIR = path.resolve(UPLOADS_DIR, 'audio');
export const POSTERS_DIR = path.resolve(UPLOADS_DIR, 'posters');

// SQLite database file path stored alongside the server database module.
export const DB_PATH = path.resolve(__dirname, 'db', 'pulse.sqlite');
export const SCHEMA_PATH = path.resolve(__dirname, 'db', 'schema.sql');

// Maximum upload sizes (in bytes) to protect local disk and request memory.
export const MAX_AUDIO_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB (supports lossless FLAC)
export const MAX_POSTER_SIZE_BYTES = 6 * 1024 * 1024; // 6 MB
export const MAX_UPLOAD_SIZE_BYTES = MAX_AUDIO_SIZE_BYTES;

// Strict allowlist of audio MIME types mapped to safe disk extensions.
export const ALLOWED_AUDIO_MIME_TYPES = {
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/wave': '.wav',
  'audio/x-wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/m4a': '.m4a',
  'audio/flac': '.flac',
  'audio/x-flac': '.flac',
  'application/x-flac': '.flac',
};

// Safe extension -> canonical MIME fallback for browsers that send generic octet-stream for FLAC/M4A.
export const ALLOWED_AUDIO_EXTENSIONS = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.flac': 'audio/flac',
};

// Strict allowlist of poster image MIME types mapped to safe disk extensions.
export const ALLOWED_IMAGE_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

// Permitted browser origins for local development and same-origin preview.
export const ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);
