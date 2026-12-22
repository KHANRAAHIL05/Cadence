/**
 * Thin async controller for /api/likes routes.
 */

import { likeSong, listLikedSongs, unlikeSong } from '../services/repository.js';

export async function handleListLikedSongs(req, res) {
  const songs = await listLikedSongs(req.user);
  res.json({ data: songs });
}

export async function handleLikeSong(req, res) {
  const song = await likeSong(req.params.songId, req.user);
  res.status(201).json({ data: song });
}

export async function handleUnlikeSong(req, res) {
  const song = await unlikeSong(req.params.songId, req.user);
  res.json({ data: song });
}
