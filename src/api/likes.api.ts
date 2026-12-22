/**
 * Feature API module for liking, unliking, and listing favorite songs.
 */

import type { Song } from '../types';
import { apiFetch } from './client';

export function fetchLikedSongs(): Promise<Song[]> {
  return apiFetch<Song[]>('/api/likes');
}

export function likeSong(songId: number): Promise<Song> {
  return apiFetch<Song>(`/api/likes/${songId}`, { method: 'POST' });
}

export function unlikeSong(songId: number): Promise<Song> {
  return apiFetch<Song>(`/api/likes/${songId}`, { method: 'DELETE' });
}
