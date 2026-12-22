/**
 * Unified async data & storage repository for Cadence.
 * Supports separate entries for Users (listeners), Artists, and Admins with
 * email + password authentication and Remember Me persistence across BOTH:
 *  - Supabase ("Cadence") PostgreSQL + Storage buckets (`audio`, `posters`)
 *  - Local SQLite fallback when SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are unset
 */

import fs from 'node:fs';
import path from 'node:path';
import { UPLOADS_DIR } from '../config.js';
import db from '../db/database.js';
import { isMissingTableError, useSupabase, supabase } from '../db/supabaseClient.js';
import { AppError } from '../middleware/errorHandler.js';
import { extractDominantColor } from './posterColor.js';

function parsePositiveId(value, label = 'ID') {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}.`, 400, 'INVALID_ID');
  }
  return id;
}

function normalizeOwner(ownerOrId) {
  if (!ownerOrId) return null;
  if (typeof ownerOrId === 'object' && ownerOrId.id) {
    const type =
      ownerOrId.role === 'admin'
        ? 'admin'
        : ownerOrId.role === 'artist'
          ? 'artist'
          : 'user';
    return { type, id: Number(ownerOrId.id) };
  }
  const id = Number(ownerOrId);
  if (Number.isInteger(id) && id > 0) {
    return { type: 'user', id };
  }
  return null;
}

export function resolveUploadPath(relativePath) {
  const normalized = String(relativePath || '').replace(/^[/\\]+/, '');
  const resolved = path.resolve(UPLOADS_DIR, normalized);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new AppError('Invalid media path.', 400, 'INVALID_PATH');
  }
  return resolved;
}

function toRelativeUploadPath(absPath) {
  return path.relative(UPLOADS_DIR, absPath).split(path.sep).join('/');
}

function assertNoSbError(error, fallback = 'Database operation failed.') {
  if (!error) return;
  if (isMissingTableError(error)) {
    throw new AppError(
      'Supabase tables are not created yet. Run server/db/supabase_schema.sql in your Cadence Supabase SQL Editor, then refresh.',
      503,
      'SCHEMA_NOT_INITIALIZED'
    );
  }
  console.error('[Supabase Error]', error.code || '', error.message || error);
  throw new AppError(error.message || fallback, 500, 'DATABASE_ERROR');
}

function mapUserRow(row, includeSecret = false) {
  if (!row) return null;
  const obj = {
    id: Number(row.id),
    firstName: row.first_name ?? '',
    lastName: row.last_name ?? '',
    email: row.email,
    role: 'user',
    rememberMe: Boolean(row.remember_me ?? true),
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
    playCount: Number(row.play_count ?? 0),
  };
  if (includeSecret) obj.passwordHash = row.password_hash || '';
  return obj;
}

function mapArtistAccountRow(row, includeSecret = false) {
  if (!row) return null;
  const obj = {
    id: Number(row.id),
    firstName: row.name ?? '',
    lastName: '',
    artistName: row.name ?? '',
    bio: row.bio ?? '',
    email: row.email || '',
    role: 'artist',
    rememberMe: Boolean(row.remember_me ?? true),
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
    playCount: Number(row.play_count ?? 0),
  };
  if (includeSecret) obj.passwordHash = row.password_hash || '';
  return obj;
}

function mapAdminRow(row, includeSecret = false) {
  if (!row) return null;
  const obj = {
    id: Number(row.id),
    firstName: row.first_name ?? 'Admin',
    lastName: row.last_name ?? '',
    email: row.email,
    role: 'admin',
    rememberMe: Boolean(row.remember_me ?? true),
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
    playCount: Number(row.play_count ?? 0),
  };
  if (includeSecret) obj.passwordHash = row.password_hash || '';
  return obj;
}

function mapSongRow(row, likedSet = new Set()) {
  const id = Number(row.id);
  const isLiked =
    typeof row.isLiked === 'boolean' || typeof row.isLiked === 'number'
      ? Boolean(row.isLiked)
      : likedSet.has(id);

  return {
    id,
    title: row.title,
    artistId: row.artist_id ?? row.artistId ?? null,
    artist: row.artist,
    album: row.album || '',
    genre: row.genre || '',
    durationSeconds: Number(row.duration_seconds ?? row.durationSeconds ?? 0),
    audioUrl: `/api/media/audio/${id}`,
    posterUrl: `/api/media/poster/${id}`,
    audioMime: row.audio_mime ?? row.audioMime ?? 'audio/mpeg',
    posterMime: row.poster_mime ?? row.posterMime ?? 'image/jpeg',
    dominantColor: row.dominant_color ?? row.dominantColor ?? '#ECEEF2',
    lyrics: row.lyrics || '',
    isFeatured: Boolean(row.is_featured ?? row.isFeatured),
    playCount: Number(row.play_count ?? row.playCount ?? 0),
    uploadedByType: row.uploaded_by_type ?? null,
    uploadedById: row.uploaded_by_id ? Number(row.uploaded_by_id) : null,
    isLiked,
    createdAt: row.created_at ?? row.createdAt,
    updatedAt: row.updated_at ?? row.updatedAt,
    ...(row.lastPlayedAt ? { lastPlayedAt: row.lastPlayedAt } : {}),
    ...(row.position !== undefined ? { position: row.position } : {}),
    ...(row.addedAt ? { addedAt: row.addedAt } : {}),
  };
}

/* -------------------------------------------------------------------------- */
/* App Settings                                                               */
/* -------------------------------------------------------------------------- */

export async function getSetting(key) {
  if (useSupabase()) {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    assertNoSbError(error);
    return data?.value ?? null;
  }
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
  return row?.value ?? null;
}

export async function setSetting(key, value) {
  if (useSupabase()) {
    const { error } = await supabase
      .from('app_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    assertNoSbError(error);
    return;
  }
  db.prepare(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  ).run(key, value);
}

/* -------------------------------------------------------------------------- */
/* Polymorphic Account Lookup                                                 */
/* -------------------------------------------------------------------------- */

export async function getAccountByRoleAndId(role, rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  if (role === 'admin') return getAdminById(id);
  if (role === 'artist') return getArtistAccountById(id);
  return getUserById(id);
}

/* -------------------------------------------------------------------------- */
/* Users Table (Listeners)                                                    */
/* -------------------------------------------------------------------------- */

export async function getUserById(rawId, includeSecret = false) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;

  if (useSupabase()) {
    const { data, error } = await supabase.from('users').select('*').eq('id', id).maybeSingle();
    assertNoSbError(error);
    return mapUserRow(data, includeSecret);
  }
  return mapUserRow(db.prepare('SELECT * FROM users WHERE id = ?').get(id), includeSecret);
}

export async function getUserByEmail(email, includeSecret = false) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return null;

  if (useSupabase()) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();
    assertNoSbError(error);
    return mapUserRow(data, includeSecret);
  }
  return mapUserRow(
    db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail),
    includeSecret
  );
}

export async function createUserAccount({
  firstName,
  lastName = '',
  email,
  passwordHash,
  rememberMe = true,
}) {
  const cleanFirst = String(firstName || '').trim();
  const cleanLast = String(lastName || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanFirst) throw new AppError('First name is required.', 400, 'VALIDATION_ERROR');
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new AppError('Please enter a valid email address.', 400, 'VALIDATION_ERROR');
  }
  if (!passwordHash) throw new AppError('Password is required.', 400, 'VALIDATION_ERROR');

  const existing = await getUserByEmail(cleanEmail);
  if (existing) {
    throw new AppError('A user account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  if (useSupabase()) {
    const { data, error } = await supabase
      .from('users')
      .insert({
        first_name: cleanFirst,
        last_name: cleanLast,
        email: cleanEmail,
        password_hash: passwordHash,
        remember_me: Boolean(rememberMe),
      })
      .select('*')
      .single();
    assertNoSbError(error);
    return mapUserRow(data);
  }

  const info = db
    .prepare(
      `INSERT INTO users (first_name, last_name, email, password_hash, remember_me)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(cleanFirst, cleanLast, cleanEmail, passwordHash, rememberMe ? 1 : 0);
  return getUserById(info.lastInsertRowid);
}

export async function touchAccountLogin(role, id, rememberMe = true) {
  const table = role === 'admin' ? 'admins' : role === 'artist' ? 'artists' : 'users';
  if (useSupabase()) {
    await supabase
      .from(table)
      .update({ last_seen_at: new Date().toISOString(), remember_me: Boolean(rememberMe) })
      .eq('id', id);
    return;
  }
  db.prepare(`UPDATE ${table} SET last_seen_at = datetime('now'), remember_me = ? WHERE id = ?`).run(
    rememberMe ? 1 : 0,
    id
  );
}

export async function listUsers() {
  if (useSupabase()) {
    const { data: users, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });
    assertNoSbError(error);

    const { data: history } = await supabase
      .from('play_history')
      .select('owner_id')
      .eq('owner_type', 'user');
    const counts = new Map();
    for (const row of history || []) {
      const uid = Number(row.owner_id);
      counts.set(uid, (counts.get(uid) || 0) + 1);
    }
    return (users || []).map((u) => mapUserRow({ ...u, play_count: counts.get(Number(u.id)) || 0 }));
  }

  const rows = db
    .prepare(
      `SELECT u.*, COUNT(ph.id) AS play_count
       FROM users u
       LEFT JOIN play_history ph ON ph.owner_type = 'user' AND ph.owner_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC, u.id DESC`
    )
    .all();
  return rows.map((r) => mapUserRow(r));
}

export async function deleteUser(rawId) {
  const id = parsePositiveId(rawId, 'user ID');
  const existing = await getUserById(id);
  if (!existing) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');

  if (useSupabase()) {
    await supabase.from('likes').delete().eq('owner_type', 'user').eq('owner_id', id);
    await supabase.from('play_history').delete().eq('owner_type', 'user').eq('owner_id', id);
    await supabase.from('playlists').delete().eq('owner_type', 'user').eq('owner_id', id);
    const { error } = await supabase.from('users').delete().eq('id', id);
    assertNoSbError(error);
  } else {
    db.prepare("DELETE FROM likes WHERE owner_type = 'user' AND owner_id = ?").run(id);
    db.prepare("DELETE FROM play_history WHERE owner_type = 'user' AND owner_id = ?").run(id);
    db.prepare("DELETE FROM playlists WHERE owner_type = 'user' AND owner_id = ?").run(id);
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
  }
  return { id, deleted: true };
}

/* -------------------------------------------------------------------------- */
/* Artists Table (Separate account & catalog entry)                           */
/* -------------------------------------------------------------------------- */

export async function getArtistAccountById(rawId, includeSecret = false) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;

  if (useSupabase()) {
    const { data, error } = await supabase.from('artists').select('*').eq('id', id).maybeSingle();
    assertNoSbError(error);
    return mapArtistAccountRow(data, includeSecret);
  }
  return mapArtistAccountRow(
    db.prepare('SELECT * FROM artists WHERE id = ?').get(id),
    includeSecret
  );
}

export async function getArtistByEmail(email, includeSecret = false) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return null;

  if (useSupabase()) {
    const { data, error } = await supabase
      .from('artists')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();
    assertNoSbError(error);
    return mapArtistAccountRow(data, includeSecret);
  }
  return mapArtistAccountRow(
    db.prepare('SELECT * FROM artists WHERE email = ?').get(cleanEmail),
    includeSecret
  );
}

export async function createArtistAccount({
  artistName,
  bio = '',
  email,
  passwordHash,
  rememberMe = true,
}) {
  const cleanName = String(artistName || '').trim();
  const cleanBio = String(bio || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanName) throw new AppError('Artist name is required.', 400, 'VALIDATION_ERROR');
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new AppError('Please enter a valid email address.', 400, 'VALIDATION_ERROR');
  }
  if (!passwordHash) throw new AppError('Password is required.', 400, 'VALIDATION_ERROR');

  const existingByEmail = await getArtistByEmail(cleanEmail);
  if (existingByEmail) {
    throw new AppError('An artist account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  // If an artist catalog stub exists without email/password, let them claim it cleanly.
  if (useSupabase()) {
    const { data: stub } = await supabase
      .from('artists')
      .select('*')
      .eq('name', cleanName)
      .maybeSingle();
    if (stub && stub.email) {
      throw new AppError('That artist name is already registered.', 409, 'ARTIST_NAME_EXISTS');
    }
    if (stub) {
      const { data, error } = await supabase
        .from('artists')
        .update({
          bio: cleanBio || stub.bio || '',
          email: cleanEmail,
          password_hash: passwordHash,
          remember_me: Boolean(rememberMe),
          last_seen_at: new Date().toISOString(),
        })
        .eq('id', stub.id)
        .select('*')
        .single();
      assertNoSbError(error);
      return mapArtistAccountRow(data);
    }

    const { data, error } = await supabase
      .from('artists')
      .insert({
        name: cleanName,
        bio: cleanBio,
        email: cleanEmail,
        password_hash: passwordHash,
        remember_me: Boolean(rememberMe),
      })
      .select('*')
      .single();
    assertNoSbError(error);
    return mapArtistAccountRow(data);
  }

  const stub = db.prepare('SELECT * FROM artists WHERE name = ? COLLATE NOCASE').get(cleanName);
  if (stub && stub.email) {
    throw new AppError('That artist name is already registered.', 409, 'ARTIST_NAME_EXISTS');
  }
  if (stub) {
    db.prepare(
      `UPDATE artists
       SET bio = ?, email = ?, password_hash = ?, remember_me = ?, last_seen_at = datetime('now')
       WHERE id = ?`
    ).run(cleanBio || stub.bio || '', cleanEmail, passwordHash, rememberMe ? 1 : 0, stub.id);
    return getArtistAccountById(stub.id);
  }

  const info = db
    .prepare(
      `INSERT INTO artists (name, bio, email, password_hash, remember_me)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(cleanName, cleanBio, cleanEmail, passwordHash, rememberMe ? 1 : 0);
  return getArtistAccountById(info.lastInsertRowid);
}

export async function ensureArtist(name) {
  const cleanName = String(name || '').trim();
  if (!cleanName) return null;

  if (useSupabase()) {
    const { data: existing } = await supabase
      .from('artists')
      .select('*')
      .eq('name', cleanName)
      .maybeSingle();
    if (existing) return existing;

    const { data, error } = await supabase
      .from('artists')
      .insert({ name: cleanName })
      .select('*')
      .single();
    assertNoSbError(error);
    return data;
  }

  const existing = db.prepare('SELECT * FROM artists WHERE name = ? COLLATE NOCASE').get(cleanName);
  if (existing) return existing;
  const info = db.prepare('INSERT INTO artists (name) VALUES (?)').run(cleanName);
  return db.prepare('SELECT * FROM artists WHERE id = ?').get(info.lastInsertRowid);
}

export async function listArtists() {
  if (useSupabase()) {
    const { data: artists, error } = await supabase
      .from('artists')
      .select('*')
      .order('name', { ascending: true });
    assertNoSbError(error);

    const { data: songs } = await supabase
      .from('songs')
      .select('id, artist_id, artist, play_count');
    const byId = new Map();
    const byName = new Map();
    for (const s of songs || []) {
      const target = s.artist_id ? byId : byName;
      const key = s.artist_id ? Number(s.artist_id) : String(s.artist || '').toLowerCase();
      const prev = target.get(key) || { songCount: 0, totalPlays: 0 };
      prev.songCount += 1;
      prev.totalPlays += Number(s.play_count || 0);
      target.set(key, prev);
    }

    return (artists || []).map((a) => {
      const statsById = byId.get(Number(a.id)) || { songCount: 0, totalPlays: 0 };
      const statsByName = byName.get(String(a.name || '').toLowerCase()) || {
        songCount: 0,
        totalPlays: 0,
      };
      return {
        id: Number(a.id),
        name: a.name,
        email: a.email || '',
        hasAccount: Boolean(a.email && a.password_hash),
        bio: a.bio || '',
        songCount: statsById.songCount + statsByName.songCount,
        totalPlays: statsById.totalPlays + statsByName.totalPlays,
        createdAt: a.created_at,
      };
    });
  }

  const rows = db
    .prepare(
      `SELECT
         a.id,
         a.name,
         a.email,
         a.password_hash AS passwordHash,
         a.bio,
         a.created_at AS createdAt,
         COUNT(s.id) AS songCount,
         COALESCE(SUM(s.play_count), 0) AS totalPlays
       FROM artists a
       LEFT JOIN songs s ON s.artist_id = a.id
       GROUP BY a.id
       ORDER BY a.name COLLATE NOCASE ASC`
    )
    .all();

  return rows.map((r) => ({
    id: Number(r.id),
    name: r.name,
    email: r.email || '',
    hasAccount: Boolean(r.email && r.passwordHash),
    bio: r.bio || '',
    songCount: Number(r.songCount || 0),
    totalPlays: Number(r.totalPlays || 0),
    createdAt: r.createdAt,
  }));
}

export async function updateArtist(rawId, { name, bio }) {
  const id = parsePositiveId(rawId, 'artist ID');
  const cleanName = name !== undefined ? String(name).trim() : undefined;
  if (cleanName !== undefined && !cleanName) {
    throw new AppError('Artist name cannot be empty.', 400, 'VALIDATION_ERROR');
  }

  if (useSupabase()) {
    const patch = {};
    if (cleanName !== undefined) patch.name = cleanName;
    if (bio !== undefined) patch.bio = String(bio).trim();
    const { data, error } = await supabase
      .from('artists')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    assertNoSbError(error, 'Artist not found.');
    if (cleanName !== undefined) {
      await supabase.from('songs').update({ artist: cleanName }).eq('artist_id', id);
    }
    return {
      id: Number(data.id),
      name: data.name,
      email: data.email || '',
      hasAccount: Boolean(data.email && data.password_hash),
      bio: data.bio || '',
      songCount: 0,
      totalPlays: 0,
      createdAt: data.created_at,
    };
  }

  const existing = db.prepare('SELECT * FROM artists WHERE id = ?').get(id);
  if (!existing) throw new AppError('Artist not found.', 404, 'ARTIST_NOT_FOUND');
  const nextName = cleanName !== undefined ? cleanName : existing.name;
  const nextBio = bio !== undefined ? String(bio).trim() : existing.bio;
  db.prepare('UPDATE artists SET name = ?, bio = ? WHERE id = ?').run(nextName, nextBio, id);
  if (cleanName !== undefined) {
    db.prepare("UPDATE songs SET artist = ?, updated_at = datetime('now') WHERE artist_id = ?").run(
      nextName,
      id
    );
  }
  return {
    id,
    name: nextName,
    email: existing.email || '',
    hasAccount: Boolean(existing.email && existing.password_hash),
    bio: nextBio,
    songCount: 0,
    totalPlays: 0,
    createdAt: existing.created_at,
  };
}

export async function deleteArtist(rawId, { deleteSongs = false } = {}) {
  const id = parsePositiveId(rawId, 'artist ID');
  let artistSongs = [];

  if (useSupabase()) {
    const { data: existing, error: fetchErr } = await supabase
      .from('artists')
      .select('id')
      .eq('id', id)
      .maybeSingle();
    assertNoSbError(fetchErr);
    if (!existing) throw new AppError('Artist not found.', 404, 'ARTIST_NOT_FOUND');

    if (deleteSongs) {
      const { data: songs } = await supabase.from('songs').select('id').eq('artist_id', id);
      artistSongs = songs || [];
      for (const s of artistSongs) {
        await deleteSong(s.id);
      }
    }
    await supabase.from('likes').delete().eq('owner_type', 'artist').eq('owner_id', id);
    await supabase.from('play_history').delete().eq('owner_type', 'artist').eq('owner_id', id);
    await supabase.from('playlists').delete().eq('owner_type', 'artist').eq('owner_id', id);
    const { error } = await supabase.from('artists').delete().eq('id', id);
    assertNoSbError(error);
  } else {
    const existing = db.prepare('SELECT id FROM artists WHERE id = ?').get(id);
    if (!existing) throw new AppError('Artist not found.', 404, 'ARTIST_NOT_FOUND');
    if (deleteSongs) {
      artistSongs = db.prepare('SELECT id FROM songs WHERE artist_id = ?').all(id);
      for (const s of artistSongs) {
        await deleteSong(s.id);
      }
    }
    db.prepare("DELETE FROM likes WHERE owner_type = 'artist' AND owner_id = ?").run(id);
    db.prepare("DELETE FROM play_history WHERE owner_type = 'artist' AND owner_id = ?").run(id);
    db.prepare("DELETE FROM playlists WHERE owner_type = 'artist' AND owner_id = ?").run(id);
    db.prepare('DELETE FROM artists WHERE id = ?').run(id);
  }

  return { id, deleted: true, deletedSongs: deleteSongs ? artistSongs.length : 0 };
}

/* -------------------------------------------------------------------------- */
/* Admins Table (Separate entry for Admins)                                   */
/* -------------------------------------------------------------------------- */

export async function getAdminById(rawId, includeSecret = false) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;

  if (useSupabase()) {
    const { data, error } = await supabase.from('admins').select('*').eq('id', id).maybeSingle();
    assertNoSbError(error);
    return mapAdminRow(data, includeSecret);
  }
  return mapAdminRow(db.prepare('SELECT * FROM admins WHERE id = ?').get(id), includeSecret);
}

export async function getAdminByEmail(email, includeSecret = false) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return null;

  if (useSupabase()) {
    const { data, error } = await supabase
      .from('admins')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();
    assertNoSbError(error);
    return mapAdminRow(data, includeSecret);
  }
  return mapAdminRow(
    db.prepare('SELECT * FROM admins WHERE email = ?').get(cleanEmail),
    includeSecret
  );
}

export async function countAdmins() {
  if (useSupabase()) {
    const { count, error } = await supabase
      .from('admins')
      .select('id', { count: 'exact', head: true });
    assertNoSbError(error);
    return count || 0;
  }
  const row = db.prepare('SELECT COUNT(*) AS cnt FROM admins').get();
  return Number(row?.cnt || 0);
}

export async function upsertAdminAccount({
  firstName = 'Admin',
  lastName = '',
  email,
  passwordHash,
  rememberMe = true,
}) {
  const cleanFirst = String(firstName || '').trim() || 'Admin';
  const cleanLast = String(lastName || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new AppError('Please enter a valid admin email address.', 400, 'VALIDATION_ERROR');
  }
  if (!passwordHash) throw new AppError('Admin password is required.', 400, 'VALIDATION_ERROR');

  const existing = await getAdminByEmail(cleanEmail, true);
  if (useSupabase()) {
    if (existing) {
      const { data, error } = await supabase
        .from('admins')
        .update({
          first_name: cleanFirst,
          last_name: cleanLast || existing.lastName || '',
          password_hash: passwordHash,
          remember_me: Boolean(rememberMe),
          last_seen_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select('*')
        .single();
      assertNoSbError(error);
      return mapAdminRow(data);
    }

    const { data, error } = await supabase
      .from('admins')
      .insert({
        first_name: cleanFirst,
        last_name: cleanLast,
        email: cleanEmail,
        password_hash: passwordHash,
        remember_me: Boolean(rememberMe),
      })
      .select('*')
      .single();
    assertNoSbError(error);
    return mapAdminRow(data);
  }

  if (existing) {
    db.prepare(
      `UPDATE admins
       SET first_name = ?, last_name = ?, password_hash = ?, remember_me = ?, last_seen_at = datetime('now')
       WHERE id = ?`
    ).run(cleanFirst, cleanLast || existing.lastName || '', passwordHash, rememberMe ? 1 : 0, existing.id);
    return getAdminById(existing.id);
  }

  const info = db
    .prepare(
      `INSERT INTO admins (first_name, last_name, email, password_hash, remember_me)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(cleanFirst, cleanLast, cleanEmail, passwordHash, rememberMe ? 1 : 0);
  return getAdminById(info.lastInsertRowid);
}

export async function listAdmins() {
  if (useSupabase()) {
    const { data, error } = await supabase
      .from('admins')
      .select('*')
      .order('created_at', { ascending: false });
    assertNoSbError(error);
    return (data || []).map((a) => mapAdminRow(a));
  }
  const rows = db.prepare('SELECT * FROM admins ORDER BY created_at DESC, id DESC').all();
  return rows.map((r) => mapAdminRow(r));
}

/* -------------------------------------------------------------------------- */
/* Media Storage (Supabase Storage OR local server/uploads/)                  */
/* -------------------------------------------------------------------------- */

function getBucketAndObject(relPath) {
  const clean = String(relPath || '').replace(/^\/+/, '');
  const slash = clean.indexOf('/');
  if (slash === -1) return { bucket: 'audio', objectPath: clean };
  return { bucket: clean.slice(0, slash), objectPath: clean.slice(slash + 1) };
}

async function persistUploadedFile(file, folder) {
  const relPath = toRelativeUploadPath(file.path);
  if (useSupabase()) {
    const fileBuffer = fs.readFileSync(file.path);
    const { error } = await supabase.storage
      .from(folder)
      .upload(path.basename(file.path), fileBuffer, {
        contentType: file.mimetype,
        upsert: true,
      });
    try {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    } catch {
      // Ignore temp cleanup failure.
    }
    assertNoSbError(error, `Failed to upload file to Supabase "${folder}" bucket.`);
    return `${folder}/${path.basename(file.path)}`;
  }
  return relPath;
}

async function removeMediaObjectIfUnreferenced(relPath, columnName) {
  if (!relPath) return;

  if (useSupabase()) {
    const { count } = await supabase
      .from('songs')
      .select('id', { count: 'exact', head: true })
      .eq(columnName, relPath);
    if ((count || 0) > 0) return;

    const { bucket, objectPath } = getBucketAndObject(relPath);
    await supabase.storage.from(bucket).remove([objectPath]);
    return;
  }

  const refRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM songs WHERE ${columnName} = ?`)
    .get(relPath);
  if (Number(refRow?.cnt || 0) > 0) return;

  try {
    const absPath = resolveUploadPath(relPath);
    if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
  } catch (err) {
    console.warn('[media] Failed to remove local file:', err.message);
  }
}

export async function getMediaSignedOrLocal(record, kind = 'audio') {
  const relPath = kind === 'poster' ? record.posterPath : record.audioPath;
  const mime = kind === 'poster' ? record.posterMime : record.audioMime;

  if (useSupabase()) {
    const { bucket, objectPath } = getBucketAndObject(relPath);
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(objectPath, 3600);
    if (!error && data?.signedUrl) {
      return { mode: 'redirect', url: data.signedUrl, mime };
    }
  }

  const absPath = resolveUploadPath(relPath);
  if (!fs.existsSync(absPath)) {
    throw new AppError(
      `${kind === 'poster' ? 'Poster image' : 'Audio file'} is missing.`,
      404,
      'MEDIA_MISSING'
    );
  }
  return { mode: 'file', absPath, mime };
}

/* -------------------------------------------------------------------------- */
/* Songs                                                                      */
/* -------------------------------------------------------------------------- */

async function getLikedSongIdSet(ownerOrId) {
  const owner = normalizeOwner(ownerOrId);
  if (!owner) return new Set();
  if (useSupabase()) {
    const { data } = await supabase
      .from('likes')
      .select('song_id')
      .eq('owner_type', owner.type)
      .eq('owner_id', owner.id);
    return new Set((data || []).map((r) => Number(r.song_id)));
  }
  const rows = db
    .prepare('SELECT song_id FROM likes WHERE owner_type = ? AND owner_id = ?')
    .all(owner.type, owner.id);
  return new Set(rows.map((r) => Number(r.song_id)));
}

export async function listSongs({
  search = '',
  genre = '',
  filter = 'all',
  sort = 'newest',
  owner = null,
} = {}) {
  const likedSet = await getLikedSongIdSet(owner);
  const q = String(search || '').trim().toLowerCase();
  const g = String(genre || '').trim().toLowerCase();

  let rows = [];
  if (useSupabase()) {
    let query = supabase.from('songs').select('*');
    if (sort === 'trending') {
      query = query.order('play_count', { ascending: false }).order('created_at', { ascending: false });
    } else if (sort === 'title') {
      query = query.order('title', { ascending: true });
    } else if (sort === 'artist') {
      query = query.order('artist', { ascending: true });
    } else {
      query = query.order('created_at', { ascending: false }).order('id', { ascending: false });
    }
    const { data, error } = await query;
    assertNoSbError(error);
    rows = (data || []).map((r) => mapSongRow(r, likedSet));
  } else {
    let orderBy = 's.created_at DESC, s.id DESC';
    if (sort === 'trending') orderBy = 's.play_count DESC, s.created_at DESC';
    if (sort === 'title') orderBy = 's.title COLLATE NOCASE ASC';
    if (sort === 'artist') orderBy = 's.artist COLLATE NOCASE ASC';
    const raw = db.prepare(`SELECT s.* FROM songs s ORDER BY ${orderBy}`).all();
    rows = raw.map((r) => mapSongRow(r, likedSet));
  }

  return rows.filter((song) => {
    if (q) {
      const hay = `${song.title} ${song.artist} ${song.album} ${song.genre}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (g && g !== 'all' && song.genre.toLowerCase() !== g) return false;
    if (filter === 'liked' && !song.isLiked) return false;
    if (filter === 'featured' && !song.isFeatured) return false;
    return true;
  });
}

export async function getSongById(rawId, owner = null) {
  const id = parsePositiveId(rawId, 'song ID');
  const likedSet = await getLikedSongIdSet(owner);

  if (useSupabase()) {
    const { data, error } = await supabase.from('songs').select('*').eq('id', id).maybeSingle();
    assertNoSbError(error);
    if (!data) throw new AppError('Song not found.', 404, 'SONG_NOT_FOUND');
    return mapSongRow(data, likedSet);
  }

  const row = db.prepare('SELECT * FROM songs WHERE id = ?').get(id);
  if (!row) throw new AppError('Song not found.', 404, 'SONG_NOT_FOUND');
  return mapSongRow(row, likedSet);
}

export async function getSongMediaRecord(rawId) {
  const id = parsePositiveId(rawId, 'song ID');

  if (useSupabase()) {
    const { data, error } = await supabase
      .from('songs')
      .select('id, audio_path, audio_mime, poster_path, poster_mime')
      .eq('id', id)
      .maybeSingle();
    assertNoSbError(error);
    if (!data) throw new AppError('Song not found.', 404, 'SONG_NOT_FOUND');
    return {
      id: Number(data.id),
      audioPath: data.audio_path,
      audioMime: data.audio_mime,
      posterPath: data.poster_path,
      posterMime: data.poster_mime,
    };
  }

  const row = db
    .prepare(
      'SELECT id, audio_path AS audioPath, audio_mime AS audioMime, poster_path AS posterPath, poster_mime AS posterMime FROM songs WHERE id = ?'
    )
    .get(id);
  if (!row) throw new AppError('Song not found.', 404, 'SONG_NOT_FOUND');
  return row;
}

export async function createSong({
  title,
  artist,
  album = '',
  genre = '',
  lyrics = '',
  durationSeconds = 0,
  isFeatured = false,
  audioFile,
  posterFile,
  uploadedBy = null,
}) {
  const owner = normalizeOwner(uploadedBy);
  const cleanTitle = String(title || '').trim();
  const cleanArtist =
    String(artist || '').trim() ||
    (uploadedBy?.role === 'artist' ? uploadedBy.artistName || uploadedBy.firstName : '');
  const cleanAlbum = String(album || '').trim();
  const cleanGenre = String(genre || '').trim() || 'Ambient';
  const cleanLyrics = String(lyrics || '').trim();

  if (!cleanTitle) throw new AppError('Song title is required.', 400, 'VALIDATION_ERROR');
  if (!cleanArtist) throw new AppError('Artist name is required.', 400, 'VALIDATION_ERROR');
  if (!audioFile) throw new AppError('Please attach an audio file.', 400, 'AUDIO_REQUIRED');
  if (!posterFile) throw new AppError('Please attach a poster image.', 400, 'POSTER_REQUIRED');

  const safeDuration =
    Number.isFinite(Number(durationSeconds)) && Number(durationSeconds) >= 0
      ? Number(durationSeconds)
      : 0;

  const dominantColor = await extractDominantColor(posterFile.path);
  const artistRecord = await ensureArtist(cleanArtist);

  const audioRelPath = await persistUploadedFile(audioFile, 'audio');
  const posterRelPath = await persistUploadedFile(posterFile, 'posters');

  if (useSupabase()) {
    const { data, error } = await supabase
      .from('songs')
      .insert({
        title: cleanTitle,
        artist_id: artistRecord?.id ?? null,
        artist: cleanArtist,
        album: cleanAlbum,
        genre: cleanGenre,
        duration_seconds: safeDuration,
        audio_path: audioRelPath,
        audio_mime: audioFile.mimetype,
        poster_path: posterRelPath,
        poster_mime: posterFile.mimetype,
        dominant_color: dominantColor,
        lyrics: cleanLyrics,
        is_featured: Boolean(isFeatured),
        uploaded_by_type: owner?.type ?? null,
        uploaded_by_id: owner?.id ?? null,
      })
      .select('*')
      .single();
    assertNoSbError(error);
    return mapSongRow(data, new Set());
  }

  const info = db
    .prepare(
      `INSERT INTO songs (
         title, artist_id, artist, album, genre, duration_seconds,
         audio_path, audio_mime, poster_path, poster_mime,
         dominant_color, lyrics, is_featured, uploaded_by_type, uploaded_by_id
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      cleanTitle,
      artistRecord?.id ?? null,
      cleanArtist,
      cleanAlbum,
      cleanGenre,
      safeDuration,
      audioRelPath,
      audioFile.mimetype,
      posterRelPath,
      posterFile.mimetype,
      dominantColor,
      cleanLyrics,
      isFeatured ? 1 : 0,
      owner?.type ?? null,
      owner?.id ?? null
    );

  return getSongById(info.lastInsertRowid, owner);
}

export async function updateSong(rawId, payload = {}, owner = null) {
  const id = parsePositiveId(rawId, 'song ID');
  await getSongById(id, owner);

  const patch = {};
  if (payload.title !== undefined) {
    const clean = String(payload.title).trim();
    if (!clean) throw new AppError('Song title cannot be empty.', 400, 'VALIDATION_ERROR');
    patch.title = clean;
  }
  if (payload.artist !== undefined) {
    const clean = String(payload.artist).trim();
    if (!clean) throw new AppError('Artist name cannot be empty.', 400, 'VALIDATION_ERROR');
    const artistRec = await ensureArtist(clean);
    patch.artist = clean;
    patch.artist_id = artistRec?.id ?? null;
  }
  if (payload.album !== undefined) patch.album = String(payload.album).trim();
  if (payload.genre !== undefined) patch.genre = String(payload.genre).trim();
  if (payload.lyrics !== undefined) patch.lyrics = String(payload.lyrics).trim();
  if (payload.isFeatured !== undefined) {
    patch.is_featured = useSupabase() ? Boolean(payload.isFeatured) : payload.isFeatured ? 1 : 0;
  }

  if (Object.keys(patch).length === 0) return getSongById(id, owner);

  if (useSupabase()) {
    patch.updated_at = new Date().toISOString();
    const { error } = await supabase.from('songs').update(patch).eq('id', id);
    assertNoSbError(error);
    return getSongById(id, owner);
  }

  const keys = Object.keys(patch);
  const setClause = keys.map((k) => `${k} = ?`).join(', ');
  const values = keys.map((k) => patch[k]);
  db.prepare(`UPDATE songs SET ${setClause}, updated_at = datetime('now') WHERE id = ?`).run(
    ...values,
    id
  );
  return getSongById(id, owner);
}

export async function deleteSong(rawId) {
  const id = parsePositiveId(rawId, 'song ID');
  const record = await getSongMediaRecord(id);

  if (useSupabase()) {
    const { error } = await supabase.from('songs').delete().eq('id', id);
    assertNoSbError(error);
  } else {
    db.prepare('DELETE FROM songs WHERE id = ?').run(id);
  }

  await removeMediaObjectIfUnreferenced(record.audioPath, 'audio_path');
  await removeMediaObjectIfUnreferenced(record.posterPath, 'poster_path');
  return { id, deleted: true };
}

/* -------------------------------------------------------------------------- */
/* Likes & History (polymorphic owner_type + owner_id)                        */
/* -------------------------------------------------------------------------- */

export async function likeSong(rawId, ownerOrId) {
  const owner = normalizeOwner(ownerOrId);
  const id = parsePositiveId(rawId, 'song ID');
  await getSongById(id, owner);

  if (useSupabase()) {
    const { error } = await supabase
      .from('likes')
      .upsert(
        { owner_type: owner.type, owner_id: owner.id, song_id: id },
        { onConflict: 'owner_type,owner_id,song_id' }
      );
    assertNoSbError(error);
  } else {
    db.prepare(
      'INSERT OR IGNORE INTO likes (owner_type, owner_id, song_id) VALUES (?, ?, ?)'
    ).run(owner.type, owner.id, id);
  }
  return getSongById(id, owner);
}

export async function unlikeSong(rawId, ownerOrId) {
  const owner = normalizeOwner(ownerOrId);
  const id = parsePositiveId(rawId, 'song ID');
  if (useSupabase()) {
    const { error } = await supabase
      .from('likes')
      .delete()
      .eq('owner_type', owner.type)
      .eq('owner_id', owner.id)
      .eq('song_id', id);
    assertNoSbError(error);
  } else {
    db.prepare('DELETE FROM likes WHERE owner_type = ? AND owner_id = ? AND song_id = ?').run(
      owner.type,
      owner.id,
      id
    );
  }
  return getSongById(id, owner);
}

export async function listLikedSongs(ownerOrId) {
  return listSongs({ filter: 'liked', owner: ownerOrId });
}

export async function recordPlay(rawId, ownerOrId) {
  const owner = normalizeOwner(ownerOrId);
  const id = parsePositiveId(rawId, 'song ID');
  const song = await getSongById(id, owner);

  if (useSupabase()) {
    const { error: hErr } = await supabase
      .from('play_history')
      .insert({ owner_type: owner.type, owner_id: owner.id, song_id: id });
    assertNoSbError(hErr);
    await supabase
      .from('songs')
      .update({ play_count: Number(song.playCount || 0) + 1 })
      .eq('id', id);
  } else {
    const tx = db.transaction((o, sid) => {
      db.prepare('INSERT INTO play_history (owner_type, owner_id, song_id) VALUES (?, ?, ?)').run(
        o.type,
        o.id,
        sid
      );
      db.prepare('UPDATE songs SET play_count = play_count + 1 WHERE id = ?').run(sid);
    });
    tx(owner, id);
  }
  return getSongById(id, owner);
}

export async function getRecentlyPlayed(limit = 10, ownerOrId = null) {
  const owner = normalizeOwner(ownerOrId);
  const safeLimit = Math.min(30, Math.max(1, Number(limit) || 10));
  const likedSet = await getLikedSongIdSet(owner);
  if (!owner) return [];

  if (useSupabase()) {
    const { data: hist } = await supabase
      .from('play_history')
      .select('song_id, played_at')
      .eq('owner_type', owner.type)
      .eq('owner_id', owner.id)
      .order('played_at', { ascending: false })
      .limit(100);
    const seen = new Map();
    for (const h of hist || []) {
      const sid = Number(h.song_id);
      if (!seen.has(sid)) seen.set(sid, h.played_at);
      if (seen.size >= safeLimit) break;
    }
    const ids = Array.from(seen.keys());
    if (!ids.length) return [];
    const { data: songs } = await supabase.from('songs').select('*').in('id', ids);
    const byId = new Map((songs || []).map((s) => [Number(s.id), s]));
    return ids
      .map((sid) => {
        const s = byId.get(sid);
        return s ? mapSongRow({ ...s, lastPlayedAt: seen.get(sid) }, likedSet) : null;
      })
      .filter(Boolean);
  }

  const rows = db
    .prepare(
      `SELECT s.*, MAX(ph.played_at) AS lastPlayedAt
       FROM play_history ph
       JOIN songs s ON s.id = ph.song_id
       WHERE ph.owner_type = ? AND ph.owner_id = ?
       GROUP BY s.id
       ORDER BY lastPlayedAt DESC
       LIMIT ?`
    )
    .all(owner.type, owner.id, safeLimit);

  return rows.map((r) => mapSongRow(r, likedSet));
}

export async function getHomeFeed(ownerOrId = null) {
  const all = await listSongs({ sort: 'newest', owner: ownerOrId });
  const featured = all.find((s) => s.isFeatured) || all[0] || null;
  const recentlyPlayed = await getRecentlyPlayed(10, ownerOrId);
  const newUploads = all.slice(0, 10);
  const trending = [...all].sort((a, b) => b.playCount - a.playCount).slice(0, 10);

  return {
    featured,
    recentlyPlayed: recentlyPlayed.length ? recentlyPlayed : all.slice(0, 6),
    newUploads,
    trending,
    totalSongs: all.length,
  };
}

/* -------------------------------------------------------------------------- */
/* Playlists (polymorphic owner_type + owner_id)                              */
/* -------------------------------------------------------------------------- */

export async function listPlaylists({ owner = null, all = false } = {}) {
  const norm = normalizeOwner(owner);
  if (useSupabase()) {
    let query = supabase.from('playlists').select('*').order('updated_at', { ascending: false });
    if (!all && norm) {
      query = query.eq('owner_type', norm.type).eq('owner_id', norm.id);
    }
    const { data: playlists, error } = await query;
    assertNoSbError(error);

    const { data: links } = await supabase
      .from('playlist_songs')
      .select('playlist_id, song_id, position')
      .order('position', { ascending: true });
    const counts = new Map();
    const firstCover = new Map();
    for (const l of links || []) {
      const pid = Number(l.playlist_id);
      counts.set(pid, (counts.get(pid) || 0) + 1);
      if (!firstCover.has(pid)) firstCover.set(pid, Number(l.song_id));
    }

    return (playlists || []).map((p) => {
      const pid = Number(p.id);
      const coverId = firstCover.get(pid);
      return {
        id: pid,
        ownerType: p.owner_type || 'user',
        ownerId: p.owner_id ? Number(p.owner_id) : null,
        ownerName: p.owner_type ? `${p.owner_type} #${p.owner_id ?? ''}`.trim() : '',
        name: p.name,
        description: p.description || '',
        songCount: counts.get(pid) || 0,
        coverUrl: coverId ? `/api/media/poster/${coverId}` : null,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
      };
    });
  }

  const where = !all && norm ? 'WHERE p.owner_type = ? AND p.owner_id = ?' : '';
  const params = !all && norm ? [norm.type, norm.id] : [];
  const rows = db
    .prepare(
      `SELECT
         p.id,
         p.owner_type AS ownerType,
         p.owner_id AS ownerId,
         p.name,
         p.description,
         p.created_at AS createdAt,
         p.updated_at AS updatedAt,
         COUNT(ps.id) AS songCount,
         (
           SELECT s.id
           FROM playlist_songs ps2
           JOIN songs s ON s.id = ps2.song_id
           WHERE ps2.playlist_id = p.id
           ORDER BY ps2.position ASC, ps2.id ASC
           LIMIT 1
         ) AS coverSongId
       FROM playlists p
       LEFT JOIN playlist_songs ps ON ps.playlist_id = p.id
       ${where}
       GROUP BY p.id
       ORDER BY p.updated_at DESC, p.id DESC`
    )
    .all(...params);

  return rows.map((row) => ({
    id: Number(row.id),
    ownerType: row.ownerType || 'user',
    ownerId: row.ownerId ? Number(row.ownerId) : null,
    ownerName: row.ownerType ? `${row.ownerType}` : '',
    name: row.name,
    description: row.description || '',
    songCount: Number(row.songCount || 0),
    coverUrl: row.coverSongId ? `/api/media/poster/${row.coverSongId}` : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}

export async function getPlaylistById(rawId, owner = null) {
  const id = parsePositiveId(rawId, 'playlist ID');
  const likedSet = await getLikedSongIdSet(owner);

  if (useSupabase()) {
    const { data: row, error } = await supabase
      .from('playlists')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    assertNoSbError(error);
    if (!row) throw new AppError('Playlist not found.', 404, 'PLAYLIST_NOT_FOUND');

    const { data: links } = await supabase
      .from('playlist_songs')
      .select('song_id, position, added_at')
      .eq('playlist_id', id)
      .order('position', { ascending: true });
    const songIds = (links || []).map((l) => Number(l.song_id));
    let songs = [];
    if (songIds.length > 0) {
      const { data: songRows } = await supabase.from('songs').select('*').in('id', songIds);
      const byId = new Map((songRows || []).map((s) => [Number(s.id), s]));
      songs = (links || [])
        .map((l) => {
          const s = byId.get(Number(l.song_id));
          return s ? mapSongRow({ ...s, position: l.position, addedAt: l.added_at }, likedSet) : null;
        })
        .filter(Boolean);
    }

    return {
      id: Number(row.id),
      ownerType: row.owner_type || 'user',
      ownerId: row.owner_id ? Number(row.owner_id) : null,
      name: row.name,
      description: row.description || '',
      songCount: songs.length,
      coverUrl: songs[0] ? songs[0].posterUrl : null,
      songs,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  const row = db.prepare('SELECT * FROM playlists WHERE id = ?').get(id);
  if (!row) throw new AppError('Playlist not found.', 404, 'PLAYLIST_NOT_FOUND');

  const rawSongs = db
    .prepare(
      `SELECT s.*, ps.position, ps.added_at AS addedAt
       FROM playlist_songs ps
       JOIN songs s ON s.id = ps.song_id
       WHERE ps.playlist_id = ?
       ORDER BY ps.position ASC, ps.id ASC`
    )
    .all(id);
  const songs = rawSongs.map((s) => mapSongRow(s, likedSet));

  return {
    id: Number(row.id),
    ownerType: row.owner_type || 'user',
    ownerId: row.owner_id ? Number(row.owner_id) : null,
    name: row.name,
    description: row.description || '',
    songCount: songs.length,
    coverUrl: songs[0] ? songs[0].posterUrl : null,
    songs,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertPlaylistOwnership(playlist, user) {
  if (!user || user.role === 'admin') return;
  const norm = normalizeOwner(user);
  if (
    playlist.ownerId &&
    (playlist.ownerType !== norm.type || Number(playlist.ownerId) !== norm.id)
  ) {
    throw new AppError('You can only modify your own playlists.', 403, 'FORBIDDEN');
  }
}

export async function createPlaylist({ name, description = '', owner = null }) {
  const norm = normalizeOwner(owner) || { type: 'user', id: null };
  const cleanName = String(name || '').trim();
  const cleanDescription = String(description || '').trim();
  if (!cleanName) throw new AppError('Playlist name is required.', 400, 'VALIDATION_ERROR');

  if (useSupabase()) {
    const { data, error } = await supabase
      .from('playlists')
      .insert({
        owner_type: norm.type,
        owner_id: norm.id,
        name: cleanName,
        description: cleanDescription,
      })
      .select('id')
      .single();
    assertNoSbError(error);
    return getPlaylistById(data.id, owner);
  }

  const info = db
    .prepare('INSERT INTO playlists (owner_type, owner_id, name, description) VALUES (?, ?, ?, ?)')
    .run(norm.type, norm.id, cleanName, cleanDescription);
  return getPlaylistById(info.lastInsertRowid, owner);
}

export async function updatePlaylist(rawId, { name, description }, user = null) {
  const existing = await getPlaylistById(rawId, user);
  assertPlaylistOwnership(existing, user);

  const patch = {};
  if (name !== undefined) {
    const clean = String(name).trim();
    if (!clean) throw new AppError('Playlist name cannot be empty.', 400, 'VALIDATION_ERROR');
    patch.name = clean;
  }
  if (description !== undefined) patch.description = String(description).trim();

  if (Object.keys(patch).length > 0) {
    if (useSupabase()) {
      patch.updated_at = new Date().toISOString();
      const { error } = await supabase.from('playlists').update(patch).eq('id', existing.id);
      assertNoSbError(error);
    } else {
      const keys = Object.keys(patch);
      db.prepare(
        `UPDATE playlists SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`
      ).run(...keys.map((k) => patch[k]), existing.id);
    }
  }
  return getPlaylistById(existing.id, user);
}

export async function deletePlaylist(rawId, user = null) {
  const existing = await getPlaylistById(rawId, user);
  assertPlaylistOwnership(existing, user);

  if (useSupabase()) {
    const { error } = await supabase.from('playlists').delete().eq('id', existing.id);
    assertNoSbError(error);
  } else {
    db.prepare('DELETE FROM playlists WHERE id = ?').run(existing.id);
  }
  return { id: existing.id, deleted: true };
}

export async function addSongToPlaylist(rawPlaylistId, rawSongId, user = null) {
  const playlist = await getPlaylistById(rawPlaylistId, user);
  assertPlaylistOwnership(playlist, user);
  const song = await getSongById(rawSongId, user);
  const nextPosition = playlist.songs.length;

  if (useSupabase()) {
    await supabase
      .from('playlist_songs')
      .upsert(
        { playlist_id: playlist.id, song_id: song.id, position: nextPosition },
        { onConflict: 'playlist_id,song_id' }
      );
    await supabase
      .from('playlists')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', playlist.id);
  } else {
    db.prepare(
      'INSERT OR IGNORE INTO playlist_songs (playlist_id, song_id, position) VALUES (?, ?, ?)'
    ).run(playlist.id, song.id, nextPosition);
    db.prepare("UPDATE playlists SET updated_at = datetime('now') WHERE id = ?").run(playlist.id);
  }

  return getPlaylistById(playlist.id, user);
}

export async function removeSongFromPlaylist(rawPlaylistId, rawSongId, user = null) {
  const playlist = await getPlaylistById(rawPlaylistId, user);
  assertPlaylistOwnership(playlist, user);
  const songId = parsePositiveId(rawSongId, 'song ID');

  if (useSupabase()) {
    await supabase
      .from('playlist_songs')
      .delete()
      .eq('playlist_id', playlist.id)
      .eq('song_id', songId);
    await supabase
      .from('playlists')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', playlist.id);
  } else {
    db.prepare('DELETE FROM playlist_songs WHERE playlist_id = ? AND song_id = ?').run(
      playlist.id,
      songId
    );
    db.prepare("UPDATE playlists SET updated_at = datetime('now') WHERE id = ?").run(playlist.id);
  }

  return getPlaylistById(playlist.id, user);
}

export async function getAdminOverview() {
  const [songs, artists, users, admins, playlists] = await Promise.all([
    listSongs({ sort: 'newest' }),
    listArtists(),
    listUsers(),
    listAdmins(),
    listPlaylists({ all: true }),
  ]);

  return {
    songs,
    artists,
    users,
    admins,
    playlists,
    counts: {
      songs: songs.length,
      artists: artists.length,
      users: users.length,
      admins: admins.length,
      playlists: playlists.length,
      totalPlays: songs.reduce((sum, s) => sum + (s.playCount || 0), 0),
    },
  };
}
