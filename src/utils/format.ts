/**
 * Pure formatting and queue navigation helpers decoupled from React components
 * so core playback math can be verified cleanly with unit tests.
 */

import type { RepeatMode, Song } from '../types';

/**
 * Formats seconds into MM:SS with clean zero-padding for tabular numerals.
 */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Clamps a numeric value safely inside [min, max].
 */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Resolves the next queue index given shuffle and repeat settings.
 * Returns -1 when playback should stop at the end of the queue.
 */
export function getNextQueueIndex(
  currentIndex: number,
  queueLength: number,
  repeat: RepeatMode,
  shuffle: boolean,
  randomFn: () => number = Math.random
): number {
  if (queueLength <= 0) return -1;
  if (repeat === 'one' && currentIndex >= 0 && currentIndex < queueLength) {
    return currentIndex;
  }
  if (shuffle && queueLength > 1) {
    let next = Math.floor(randomFn() * queueLength);
    if (next === currentIndex) {
      next = (currentIndex + 1) % queueLength;
    }
    return next;
  }
  if (currentIndex < queueLength - 1) {
    return currentIndex + 1;
  }
  return repeat === 'all' ? 0 : -1;
}

/**
 * Resolves the previous queue index. Restarts the current track if elapsed > 3s.
 */
export function getPreviousAction(
  currentIndex: number,
  queueLength: number,
  currentTime: number,
  repeat: RepeatMode
): { type: 'restart' | 'index'; index: number } {
  if (queueLength <= 0) return { type: 'index', index: -1 };
  if (currentTime > 3) {
    return { type: 'restart', index: currentIndex };
  }
  if (currentIndex > 0) {
    return { type: 'index', index: currentIndex - 1 };
  }
  return {
    type: 'index',
    index: repeat === 'all' ? queueLength - 1 : 0,
  };
}

/**
 * Validates audio/poster upload form values before submitting to the server.
 */
export interface UploadValidationInput {
  title: string;
  artist: string;
  audioFile: { type: string; size: number; name: string } | null;
  posterFile: { type: string; size: number; name: string } | null;
}

const VALID_AUDIO_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/flac',
  'audio/x-flac',
  'application/x-flac',
]);

const VALID_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export function validateUploadForm(input: UploadValidationInput): string | null {
  if (!input.title.trim()) return 'Please enter a song title.';
  if (!input.artist.trim()) return 'Please enter an artist name.';
  if (!input.audioFile) return 'Please choose an audio file (MP3, WAV, OGG, M4A, or FLAC).';
  if (!VALID_AUDIO_TYPES.has(input.audioFile.type)) {
    const ext = input.audioFile.name.split('.').pop()?.toLowerCase() || '';
    if (!['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(ext)) {
      return 'Audio file must be MP3, WAV, OGG, M4A, or FLAC.';
    }
  }
  if (input.audioFile.size > 100 * 1024 * 1024) {
    return 'Audio file must be 100 MB or smaller.';
  }
  if (!input.posterFile) return 'Please choose a poster image (JPG, PNG, or WebP).';
  if (!VALID_IMAGE_TYPES.has(input.posterFile.type)) {
    const ext = input.posterFile.name.split('.').pop()?.toLowerCase() || '';
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
      return 'Poster image must be JPG, PNG, or WebP.';
    }
  }
  if (input.posterFile.size > 6 * 1024 * 1024) {
    return 'Poster image must be 6 MB or smaller.';
  }
  return null;
}

/**
 * Returns the upcoming songs after the currently playing track without mutating input.
 */
export function getUpNextSongs(queue: Song[], currentSongId: number | null): Song[] {
  if (!queue.length) return [];
  if (currentSongId === null) return queue.slice(0, 6);
  const idx = queue.findIndex((song) => song.id === currentSongId);
  if (idx === -1) return queue.slice(0, 6);
  return [...queue.slice(idx + 1), ...queue.slice(0, idx)].slice(0, 8);
}

/**
 * Builds a subtle tinted radial surface style from an album poster's dominant color.
 */
export function buildAmbientTint(hex: string, alpha = 0.22): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#5E7565';
  const r = Number.parseInt(clean.slice(1, 3), 16);
  const g = Number.parseInt(clean.slice(3, 5), 16);
  const b = Number.parseInt(clean.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
