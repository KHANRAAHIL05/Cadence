/**
 * Thin async controller for /api/songs endpoints.
 */

import { cleanupUploadedFiles } from '../middleware/upload.js';
import {
  createSong,
  deleteSong,
  getSongById,
  listSongs,
  updateSong,
} from '../services/repository.js';

export async function handleListSongs(req, res) {
  const { q, search, genre, filter, sort } = req.query;
  const songs = await listSongs({
    search: q || search || '',
    genre: genre || '',
    filter: filter || 'all',
    sort: sort || 'newest',
    owner: req.user || null,
  });
  res.json({ data: songs });
}

export async function handleGetSong(req, res) {
  const song = await getSongById(req.params.id, req.user || null);
  res.json({ data: song });
}

export async function handleCreateSong(req, res) {
  const audioFile = req.files?.audio?.[0];
  const posterFile = req.files?.poster?.[0];

  try {
    const song = await createSong({
      title: req.body.title,
      artist: req.body.artist,
      album: req.body.album,
      genre: req.body.genre,
      lyrics: req.body.lyrics,
      durationSeconds: req.body.durationSeconds,
      isFeatured: req.body.isFeatured === 'true' || req.body.isFeatured === '1',
      audioFile,
      posterFile,
      uploadedBy: req.user || null,
    });
    res.status(201).json({ data: song });
  } catch (err) {
    cleanupUploadedFiles(req.files);
    throw err;
  }
}

export async function handleUpdateSong(req, res) {
  const song = await updateSong(req.params.id, req.body || {}, req.user || null);
  res.json({ data: song });
}

export async function handleDeleteSong(req, res) {
  const result = await deleteSong(req.params.id);
  res.json({ data: result });
}
