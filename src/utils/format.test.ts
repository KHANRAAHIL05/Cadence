/**
 * Unit tests for Pulse's pure formatting, queue traversal, and upload validation logic.
 * Run with: npx --yes tsx --test src/utils/format.test.ts
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAmbientTint,
  clamp,
  formatTime,
  getNextQueueIndex,
  getPreviousAction,
  getUpNextSongs,
  validateUploadForm,
} from './format';
import type { Song } from '../types';

const makeSong = (id: number): Song => ({
  id,
  title: `Track ${id}`,
  artist: `Artist ${id}`,
  album: '',
  genre: 'Ambient',
  durationSeconds: 30,
  audioUrl: `/api/media/audio/${id}`,
  posterUrl: `/api/media/poster/${id}`,
  audioMime: 'audio/wav',
  posterMime: 'image/jpeg',
  dominantColor: '#5E7565',
  lyrics: '',
  isFeatured: false,
  playCount: 0,
  isLiked: false,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
});

test('formatTime handles zero, positive, and invalid values', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(26.9), '0:26');
  assert.equal(formatTime(125), '2:05');
  assert.equal(formatTime(-5), '0:00');
  assert.equal(formatTime(Number.NaN), '0:00');
});

test('clamp constrains numbers within bounds', () => {
  assert.equal(clamp(1.5, 0, 1), 1);
  assert.equal(clamp(-2, 0, 1), 0);
  assert.equal(clamp(0.4, 0, 1), 0.4);
});

test('getNextQueueIndex respects repeat, end of queue, and shuffle', () => {
  assert.equal(getNextQueueIndex(0, 0, 'all', false), -1);
  assert.equal(getNextQueueIndex(1, 3, 'one', false), 1);
  assert.equal(getNextQueueIndex(2, 3, 'all', false), 0);
  assert.equal(getNextQueueIndex(2, 3, 'off', false), -1);
  // When random returns the current index, shuffle advances cleanly to the next slot.
  assert.equal(getNextQueueIndex(1, 3, 'all', true, () => 0.4), 2);
});

test('getPreviousAction restarts after 3 seconds otherwise steps back', () => {
  assert.deepEqual(getPreviousAction(1, 3, 5.2, 'all'), { type: 'restart', index: 1 });
  assert.deepEqual(getPreviousAction(1, 3, 1.0, 'all'), { type: 'index', index: 0 });
  assert.deepEqual(getPreviousAction(0, 3, 0.5, 'all'), { type: 'index', index: 2 });
  assert.deepEqual(getPreviousAction(0, 3, 0.5, 'off'), { type: 'index', index: 0 });
});

test('validateUploadForm rejects missing fields and oversized/unsupported files', () => {
  assert.equal(
    validateUploadForm({ title: '', artist: 'A', audioFile: null, posterFile: null }),
    'Please enter a song title.'
  );
  assert.equal(
    validateUploadForm({
      title: 'Song',
      artist: 'Artist',
      audioFile: { type: 'text/plain', size: 100, name: 'notes.txt' },
      posterFile: { type: 'image/png', size: 100, name: 'cover.png' },
    }),
    'Audio file must be MP3, WAV, OGG, M4A, or FLAC.'
  );
  assert.equal(
    validateUploadForm({
      title: 'Song',
      artist: 'Artist',
      audioFile: { type: 'audio/mpeg', size: 1000, name: 'song.mp3' },
      posterFile: { type: 'image/jpeg', size: 1000, name: 'cover.jpg' },
    }),
    null
  );
  assert.equal(
    validateUploadForm({
      title: 'Lossless Song',
      artist: 'Artist',
      audioFile: { type: 'audio/flac', size: 42 * 1024 * 1024, name: 'song.flac' },
      posterFile: { type: 'image/jpeg', size: 1000, name: 'cover.jpg' },
    }),
    null
  );
  assert.equal(
    validateUploadForm({
      title: 'Lossless Fallback',
      artist: 'Artist',
      audioFile: { type: 'application/octet-stream', size: 1024, name: 'track.flac' },
      posterFile: { type: 'image/png', size: 1000, name: 'cover.png' },
    }),
    null
  );
});

test('getUpNextSongs wraps around queue without mutating input', () => {
  const queue = [makeSong(1), makeSong(2), makeSong(3), makeSong(4)];
  const next = getUpNextSongs(queue, 3);
  assert.deepEqual(
    next.map((s) => s.id),
    [4, 1, 2]
  );
  assert.deepEqual(
    queue.map((s) => s.id),
    [1, 2, 3, 4]
  );
});

test('buildAmbientTint safely parses hex colors and falls back when invalid', () => {
  assert.equal(buildAmbientTint('#4E6A57', 0.2), 'rgba(78, 106, 87, 0.2)');
  assert.equal(buildAmbientTint('not-a-hex', 0.2), 'rgba(94, 117, 101, 0.2)');
});
