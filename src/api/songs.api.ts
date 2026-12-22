/**
 * Feature API module for songs (list/search, fetch, upload with progress, update, delete).
 */

import type { Song } from '../types';
import { apiFetch, apiUploadWithProgress } from './client';

export interface ListSongsParams {
  search?: string;
  genre?: string;
  filter?: 'all' | 'liked' | 'featured' | 'recent';
  sort?: 'newest' | 'trending' | 'title' | 'artist';
}

export function fetchSongs(params: ListSongsParams = {}): Promise<Song[]> {
  const query = new URLSearchParams();
  if (params.search?.trim()) query.set('q', params.search.trim());
  if (params.genre && params.genre !== 'all') query.set('genre', params.genre);
  if (params.filter && params.filter !== 'all') query.set('filter', params.filter);
  if (params.sort) query.set('sort', params.sort);

  const qs = query.toString();
  return apiFetch<Song[]>(`/api/songs${qs ? `?${qs}` : ''}`);
}

export function fetchSongById(id: number): Promise<Song> {
  return apiFetch<Song>(`/api/songs/${id}`);
}

export function uploadSong(
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<Song> {
  return apiUploadWithProgress<Song>('/api/songs', formData, onProgress);
}

export function updateSong(
  id: number,
  payload: Partial<Pick<Song, 'title' | 'artist' | 'album' | 'genre' | 'lyrics' | 'isFeatured'>>
): Promise<Song> {
  return apiFetch<Song>(`/api/songs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteSong(id: number): Promise<{ id: number; deleted: boolean }> {
  return apiFetch<{ id: number; deleted: boolean }>(`/api/songs/${id}`, {
    method: 'DELETE',
  });
}
