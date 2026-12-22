/**
 * Responsive poster grid displaying all library songs with genre/sort controls,
 * loading skeletons, add-to-playlist picker, and delete confirmation action.
 */

import React, { useMemo, useState } from 'react';
import { ListPlus, Trash2 } from 'lucide-react';
import type { PlaylistSummary, Song } from '../../types';
import { SongCard } from './SongCard';

interface LibraryGridProps {
  songs: Song[];
  loading: boolean;
  currentSongId: number | null;
  isPlaying: boolean;
  playlists: PlaylistSummary[];
  onPlay: (song: Song, queue: Song[]) => void;
  onToggleLike: (song: Song) => void;
  onDeleteSong: (song: Song) => void;
  onAddSongToPlaylist: (playlistId: number, songId: number) => void;
  onGoToUpload: () => void;
}

export function LibraryGrid({
  songs,
  loading,
  currentSongId,
  isPlaying,
  playlists,
  onPlay,
  onToggleLike,
  onDeleteSong,
  onAddSongToPlaylist,
  onGoToUpload,
}: LibraryGridProps) {
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'artist'>('newest');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites'>('all');
  const [openMenuSongId, setOpenMenuSongId] = useState<number | null>(null);

  const visibleSongs = useMemo(() => {
    const base = filterMode === 'favorites' ? songs.filter((s) => s.isLiked) : songs;
    const copy = [...base];
    if (sortBy === 'title') {
      copy.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'artist') {
      copy.sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
    }
    return copy;
  }, [songs, filterMode, sortBy]);

  if (loading) {
    return (
      <section aria-label="Loading library" className="space-y-6">
        <div className="h-8 w-40 animate-pulse rounded-md bg-surface" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="space-y-2.5">
              <div className="aspect-square w-full animate-pulse rounded-xl bg-surface" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-surface" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-surface" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="library-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 id="library-heading" className="font-display text-2xl md:text-3xl font-medium text-ink">
            Library
          </h1>
          <p className="mt-1 text-sm text-ink-muted tabular-nums">
            {visibleSongs.length} {visibleSongs.length === 1 ? 'track' : 'tracks'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="glass-pill flex items-center rounded-full p-1">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`min-h-[36px] rounded-full px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filterMode === 'all'
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              All Tracks
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('favorites')}
              className={`min-h-[36px] rounded-full px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filterMode === 'favorites'
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Favorites
            </button>
          </div>

          <label className="sr-only" htmlFor="library-sort">
            Sort songs
          </label>
          <select
            id="library-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'title' | 'artist')}
            className="glass-pill min-h-[40px] rounded-full px-4 text-xs font-medium text-ink"
          >
            <option value="newest">Newest first</option>
            <option value="title">Title (A–Z)</option>
            <option value="artist">Artist (A–Z)</option>
          </select>
        </div>
      </div>

      {visibleSongs.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface/60 px-6 py-12 text-center">
          <h2 className="font-display text-lg text-ink">
            {filterMode === 'favorites' ? 'No liked tracks yet' : 'Upload your first song'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
            {filterMode === 'favorites'
              ? 'Tap the heart on any track to keep it handy here.'
              : 'Add an audio file and cover image to start building your personal listening room.'}
          </p>
          {filterMode === 'all' && (
            <button
              type="button"
              onClick={onGoToUpload}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
            >
              Upload a song
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
          {visibleSongs.map((song) => {
            const isMenuOpen = openMenuSongId === song.id;
            return (
              <div key={song.id} className="relative flex flex-col">
                <SongCard
                  song={song}
                  isActive={currentSongId === song.id}
                  isPlaying={isPlaying}
                  onPlay={(item) => onPlay(item, visibleSongs)}
                  onToggleLike={onToggleLike}
                />

                <div className="mt-2 flex items-center justify-between border-t border-line/70 pt-2">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenMenuSongId(isMenuOpen ? null : song.id)}
                      aria-label={`Add ${song.title} to playlist`}
                      aria-expanded={isMenuOpen}
                      className="inline-flex min-h-[32px] items-center gap-1.5 text-xs text-ink-muted transition-colors hover:text-ink"
                    >
                      <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Playlist</span>
                    </button>

                    {isMenuOpen && (
                      <div className="absolute bottom-full left-0 z-20 mb-1 w-48 rounded-lg border border-line bg-elevated p-1.5 shadow-md">
                        {playlists.length === 0 ? (
                          <p className="px-2 py-1.5 text-xs text-ink-muted">No playlists yet.</p>
                        ) : (
                          playlists.map((playlist) => (
                            <button
                              key={playlist.id}
                              type="button"
                              onClick={() => {
                                onAddSongToPlaylist(playlist.id, song.id);
                                setOpenMenuSongId(null);
                              }}
                              className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-ink transition-colors hover:bg-surface"
                            >
                              <span className="truncate">{playlist.name}</span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteSong(song)}
                    aria-label={`Delete ${song.title}`}
                    className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
