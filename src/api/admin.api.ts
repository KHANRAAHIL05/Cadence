/**
 * Typed API helpers for /api/admin endpoints.
 */

import type { AdminArtist, AdminOverview, Song } from '../types';
import { apiFetch } from './client';

export function fetchAdminOverview() {
  return apiFetch<AdminOverview>('/api/admin/overview');
}

export function adminUpdateSong(
  id: number,
  payload: Partial<{
    title: string;
    artist: string;
    album: string;
    genre: string;
    lyrics: string;
    isFeatured: boolean;
  }>
) {
  return apiFetch<Song>(`/api/admin/songs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function adminDeleteSong(id: number) {
  return apiFetch<{ id: number; deleted: boolean }>(`/api/admin/songs/${id}`, {
    method: 'DELETE',
  });
}

export function adminUpdateArtist(id: number, payload: { name?: string; bio?: string }) {
  return apiFetch<AdminArtist>(`/api/admin/artists/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function adminDeleteArtist(id: number, deleteSongs = false) {
  return apiFetch<{ id: number; deleted: boolean; deletedSongs: number }>(
    `/api/admin/artists/${id}?deleteSongs=${deleteSongs ? 'true' : 'false'}`,
    { method: 'DELETE' }
  );
}

export function adminDeleteUser(id: number) {
  return apiFetch<{ id: number; deleted: boolean }>(`/api/admin/users/${id}`, {
    method: 'DELETE',
  });
}

export function adminDeletePlaylist(id: number) {
  return apiFetch<{ id: number; deleted: boolean }>(`/api/admin/playlists/${id}`, {
    method: 'DELETE',
  });
}
