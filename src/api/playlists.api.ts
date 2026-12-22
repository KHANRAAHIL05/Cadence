/**
 * Feature API module for playlists and adding/removing tracks.
 */

import type { PlaylistDetail, PlaylistSummary } from '../types';
import { apiFetch } from './client';

export function fetchPlaylists(): Promise<PlaylistSummary[]> {
  return apiFetch<PlaylistSummary[]>('/api/playlists');
}

export function fetchPlaylistById(id: number): Promise<PlaylistDetail> {
  return apiFetch<PlaylistDetail>(`/api/playlists/${id}`);
}

export function createPlaylist(payload: {
  name: string;
  description?: string;
}): Promise<PlaylistDetail> {
  return apiFetch<PlaylistDetail>('/api/playlists', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updatePlaylist(
  id: number,
  payload: { name?: string; description?: string }
): Promise<PlaylistDetail> {
  return apiFetch<PlaylistDetail>(`/api/playlists/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deletePlaylist(id: number): Promise<{ id: number; deleted: boolean }> {
  return apiFetch<{ id: number; deleted: boolean }>(`/api/playlists/${id}`, {
    method: 'DELETE',
  });
}

export function addSongToPlaylist(playlistId: number, songId: number): Promise<PlaylistDetail> {
  return apiFetch<PlaylistDetail>(`/api/playlists/${playlistId}/songs`, {
    method: 'POST',
    body: JSON.stringify({ songId }),
  });
}

export function removeSongFromPlaylist(
  playlistId: number,
  songId: number
): Promise<PlaylistDetail> {
  return apiFetch<PlaylistDetail>(`/api/playlists/${playlistId}/songs/${songId}`, {
    method: 'DELETE',
  });
}
