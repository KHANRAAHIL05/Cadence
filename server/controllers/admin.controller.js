/**
 * Admin-only controller for managing songs, artists, users, and playlists.
 */

import {
  deleteArtist,
  deletePlaylist,
  deleteSong,
  deleteUser,
  getAdminOverview,
  listArtists,
  listUsers,
  updateArtist,
  updateSong,
} from '../services/repository.js';

export async function handleGetAdminOverview(_req, res) {
  const overview = await getAdminOverview();
  res.json({ data: overview });
}

export async function handleAdminUpdateSong(req, res) {
  const song = await updateSong(req.params.id, req.body || {}, req.user || null);
  res.json({ data: song });
}

export async function handleAdminDeleteSong(req, res) {
  const result = await deleteSong(req.params.id);
  res.json({ data: result });
}

export async function handleAdminListArtists(_req, res) {
  const artists = await listArtists();
  res.json({ data: artists });
}

export async function handleAdminUpdateArtist(req, res) {
  const artist = await updateArtist(req.params.id, req.body || {});
  res.json({ data: artist });
}

export async function handleAdminDeleteArtist(req, res) {
  const deleteSongs =
    req.query.deleteSongs === 'true' ||
    req.query.deleteSongs === '1' ||
    req.body?.deleteSongs === true;
  const result = await deleteArtist(req.params.id, { deleteSongs });
  res.json({ data: result });
}

export async function handleAdminListUsers(_req, res) {
  const users = await listUsers();
  res.json({ data: users });
}

export async function handleAdminDeleteUser(req, res) {
  const result = await deleteUser(req.params.id);
  res.json({ data: result });
}

export async function handleAdminDeletePlaylist(req, res) {
  const result = await deletePlaylist(req.params.id, req.user);
  res.json({ data: result });
}
