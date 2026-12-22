/**
 * Playlists management view supporting playlist creation, deletion, track
 * membership editing, and playing an entire playlist as the active queue.
 */

import React, { useEffect, useState } from 'react';
import { ListMusic, Play, Plus, Trash2, X } from 'lucide-react';
import {
  addSongToPlaylist,
  createPlaylist,
  deletePlaylist,
  fetchPlaylistById,
  removeSongFromPlaylist,
} from '../../api/playlists.api';
import { ApiError } from '../../api/client';
import type { PlaylistDetail, PlaylistSummary, Song } from '../../types';
import { PosterArt } from '../../components/PosterArt';
import { formatTime } from '../../utils/format';

interface PlaylistsPageProps {
  playlists: PlaylistSummary[];
  songs: Song[];
  currentSongId: number | null;
  onPlaylistsChanged: () => void;
  onPlayQueue: (song: Song, queue: Song[]) => void;
}

export function PlaylistsPage({
  playlists,
  songs,
  currentSongId,
  onPlaylistsChanged,
  onPlayQueue,
}: PlaylistsPageProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<PlaylistDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [songToAdd, setSongToAdd] = useState('');

  // Auto-select the first playlist so the view feels immediately actionable.
  useEffect(() => {
    if (playlists.length === 0) {
      setSelectedId(null);
      setDetail(null);
      return;
    }
    if (selectedId === null || !playlists.some((p) => p.id === selectedId)) {
      setSelectedId(playlists[0].id);
    }
  }, [playlists, selectedId]);

  useEffect(() => {
    if (selectedId === null) return;
    let cancelled = false;
    setLoadingDetail(true);
    setError(null);

    fetchPlaylistById(selectedId)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load playlist.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newName.trim()) {
      setError('Please enter a playlist name.');
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const created = await createPlaylist({
        name: newName.trim(),
        description: newDesc.trim(),
      });
      setNewName('');
      setNewDesc('');
      onPlaylistsChanged();
      setSelectedId(created.id);
      setDetail(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create playlist.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (playlist: PlaylistSummary) => {
    setError(null);
    try {
      await deletePlaylist(playlist.id);
      onPlaylistsChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete playlist.');
    }
  };

  const handleAddSong = async () => {
    if (!detail || !songToAdd) return;
    setError(null);
    try {
      const updated = await addSongToPlaylist(detail.id, Number(songToAdd));
      setDetail(updated);
      setSongToAdd('');
      onPlaylistsChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to add track to playlist.');
    }
  };

  const handleRemoveSong = async (songId: number) => {
    if (!detail) return;
    setError(null);
    try {
      const updated = await removeSongFromPlaylist(detail.id, songId);
      setDetail(updated);
      onPlaylistsChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to remove track from playlist.');
    }
  };

  const availableSongs = songs.filter(
    (song) => !detail?.songs.some((item) => item.id === song.id)
  );

  return (
    <section aria-labelledby="playlists-heading" className="space-y-6">
      <div className="border-b border-line pb-4">
        <h1 id="playlists-heading" className="font-display text-2xl md:text-3xl font-medium text-ink">
          Playlists
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Group your favorite tracks into calm, ordered listening sessions.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {/* Create playlist form */}
      <form
        onSubmit={handleCreate}
        className="glass-panel flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1 space-y-1">
          <label htmlFor="playlist-name" className="block text-xs font-medium text-ink">
            New playlist
          </label>
          <input
            id="playlist-name"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Sunday Reading"
            className="min-h-[42px] w-full rounded-xl border border-line bg-elevated/80 px-3 text-sm text-ink placeholder:text-ink-muted/70"
          />
        </div>
        <div className="flex-1 space-y-1">
          <label htmlFor="playlist-desc" className="block text-xs font-medium text-ink">
            Note <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <input
            id="playlist-desc"
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short mood or occasion note"
            className="min-h-[42px] w-full rounded-xl border border-line bg-elevated/80 px-3 text-sm text-ink placeholder:text-ink-muted/70"
          />
        </div>
        <button
          type="submit"
          disabled={creating}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-accent px-5 text-sm font-medium text-accent-fg shadow-sm transition-colors hover:bg-accent-hover disabled:opacity-60 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{creating ? 'Creating…' : 'Create'}</span>
        </button>
      </form>

      {playlists.length === 0 ? (
        <div className="glass-panel rounded-3xl px-6 py-12 text-center">
          <ListMusic className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
          <p className="mt-2 font-display text-lg text-ink">No playlists yet</p>
          <p className="mt-1 text-sm text-ink-muted">
            Create your first playlist above to start sequencing tracks.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
          {/* Playlist selector list */}
          <div className="space-y-2" role="list" aria-label="Your playlists">
            {playlists.map((playlist) => {
              const active = selectedId === playlist.id;
              return (
                <div
                  key={playlist.id}
                  role="listitem"
                  className={`flex items-center gap-2 rounded-2xl p-2 transition-all ${
                    active
                      ? 'glass-panel-subtle ring-1 ring-accent/50'
                      : 'glass-panel hover:brightness-105'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(playlist.id)}
                    className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <PosterArt
                      src={playlist.coverUrl}
                      alt={playlist.name}
                      className="h-11 w-11 shrink-0 rounded-xl border border-line"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{playlist.name}</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {playlist.songCount} {playlist.songCount === 1 ? 'track' : 'tracks'}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(playlist)}
                    aria-label={`Delete playlist ${playlist.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Active playlist detail */}
          <div className="glass-panel min-w-0 rounded-3xl p-5">
            {loadingDetail || !detail ? (
              <div className="space-y-3">
                <div className="h-6 w-48 animate-pulse rounded bg-surface" />
                <div className="h-4 w-72 animate-pulse rounded bg-surface" />
                <div className="h-12 w-full animate-pulse rounded bg-surface" />
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl font-medium text-ink">{detail.name}</h2>
                    {detail.description && (
                      <p className="mt-1 text-sm text-ink-muted">{detail.description}</p>
                    )}
                  </div>
                  {detail.songs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onPlayQueue(detail.songs[0], detail.songs)}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-accent px-4 text-xs font-medium text-accent-fg hover:bg-accent-hover whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>Play all</span>
                    </button>
                  )}
                </div>

                {/* Add song selector */}
                {availableSongs.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="add-song-select" className="sr-only">
                      Add a song to {detail.name}
                    </label>
                    <select
                      id="add-song-select"
                      value={songToAdd}
                      onChange={(e) => setSongToAdd(e.target.value)}
                      className="min-h-[40px] flex-1 rounded-lg border border-line bg-elevated px-3 text-sm text-ink"
                    >
                      <option value="">Choose a track to add…</option>
                      {availableSongs.map((song) => (
                        <option key={song.id} value={song.id}>
                          {song.title} — {song.artist}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAddSong}
                      disabled={!songToAdd}
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-line bg-elevated px-4 text-xs font-medium text-ink transition-colors hover:bg-surface disabled:opacity-50"
                    >
                      Add track
                    </button>
                  </div>
                )}

                {/* Playlist songs */}
                {detail.songs.length === 0 ? (
                  <p className="py-8 text-center text-sm text-ink-muted">
                    This playlist is empty. Select a track above to add it.
                  </p>
                ) : (
                  <ul className="divide-y divide-line">
                    {detail.songs.map((song, idx) => {
                      const active = currentSongId === song.id;
                      return (
                        <li key={song.id} className="flex items-center gap-3 py-2.5">
                          <span className="w-5 text-center font-mono text-xs text-ink-muted tabular-nums">
                            {idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => onPlayQueue(song, detail.songs)}
                            className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <PosterArt
                              src={song.posterUrl}
                              alt={song.title}
                              dominantColor={song.dominantColor}
                              className="h-10 w-10 shrink-0 rounded-md border border-line"
                            />
                            <div className="min-w-0 flex-1">
                              <p className={`truncate text-sm font-medium ${active ? 'text-accent' : 'text-ink'}`}>
                                {song.title}
                              </p>
                              <p className="truncate text-xs text-ink-muted">{song.artist}</p>
                            </div>
                          </button>
                          <span className="font-mono text-xs text-ink-muted tabular-nums">
                            {formatTime(song.durationSeconds)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSong(song.id)}
                            aria-label={`Remove ${song.title} from ${detail.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-danger-soft hover:text-danger"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
