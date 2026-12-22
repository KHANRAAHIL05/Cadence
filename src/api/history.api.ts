/**
 * Feature API module for play history tracking and recently played lists.
 */

import type { Song } from '../types';
import { apiFetch } from './client';

export function fetchRecentlyPlayed(limit = 12): Promise<Song[]> {
  return apiFetch<Song[]>(`/api/history?limit=${limit}`);
}

export function recordPlay(songId: number): Promise<Song> {
  return apiFetch<Song>('/api/history', {
    method: 'POST',
    body: JSON.stringify({ songId }),
  });
}
