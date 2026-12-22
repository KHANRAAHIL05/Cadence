/**
 * Thin async controller for /api/playlists routes.
 */

import {
  addSongToPlaylist,
  createPlaylist,
  deletePlaylist,
  getPlaylistById,
  listPlaylists,
  removeSongFromPlaylist,
  updatePlaylist,
} from '../services/repository.js';

export async function handleListPlaylists(req, res) {
  const all = req.user?.role === 'admin' && req.query.scope === 'all';
  const playlists = await listPlaylists({ owner: req.user || null, all });
  res.json({ data: playlists });
}

export async function handleGetPlaylist(req, res) {
  const playlist = await getPlaylistById(req.params.id, req.user || null);
  res.json({ data: playlist });
}

export async function handleCreatePlaylist(req, res) {
  const playlist = await createPlaylist({
    name: req.body?.name,
    description: req.body?.description,
    owner: req.user || null,
  });
  res.status(201).json({ data: playlist });
}

export async function handleUpdatePlaylist(req, res) {
  const playlist = await updatePlaylist(
    req.params.id,
    {
      name: req.body?.name,
      description: req.body?.description,
    },
    req.user
  );
  res.json({ data: playlist });
}

export async function handleDeletePlaylist(req, res) {
  const result = await deletePlaylist(req.params.id, req.user);
  res.json({ data: result });
}

export async function handleAddSongToPlaylist(req, res) {
  const songId = req.body?.songId ?? req.params.songId;
  const playlist = await addSongToPlaylist(req.params.id, songId, req.user);
  res.status(201).json({ data: playlist });
}

export async function handleRemoveSongFromPlaylist(req, res) {
  const playlist = await removeSongFromPlaylist(req.params.id, req.params.songId, req.user);
  res.json({ data: playlist });
}
