/**
 * Opens the SQLite database connection with better-sqlite3, enforces foreign keys,
 * creates upload directories, and runs schema.sql idempotently on first startup.
 */

import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { AUDIO_DIR, DB_PATH, POSTERS_DIR, SCHEMA_PATH, UPLOADS_DIR } from '../config.js';

// Ensure disk storage folders exist before any request writes or reads media.
export function ensureStorageDirectories() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.mkdirSync(POSTERS_DIR, { recursive: true });
}

ensureStorageDirectories();

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read/write responsiveness while streaming.
db.pragma('journal_mode = WAL');
// Enforce relational integrity so cascading deletes clean up likes/history/playlists.
db.pragma('foreign_keys = ON');

// Apply schema safely on startup (CREATE TABLE IF NOT EXISTS).
const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
db.exec(schemaSql);

export default db;
