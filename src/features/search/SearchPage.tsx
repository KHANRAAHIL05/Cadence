/**
 * Search view wired to the backend GET /api/songs?q=... endpoint with gentle
 * debouncing, genre filtering, skeletons, and friendly empty states.
 */

import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { fetchSongs } from '../../api/songs.api';
import { ApiError } from '../../api/client';
import type { Song } from '../../types';
import { SongCard } from '../library/SongCard';

interface SearchPageProps {
  currentSongId: number | null;
  isPlaying: boolean;
  onPlay: (song: Song, queue: Song[]) => void;
  onToggleLike: (song: Song) => void;
  refreshSignal: number;
}

const GENRES = ['All', 'Ambient', 'Lo-fi', 'Acoustic', 'Indie', 'Instrumental'];

export function SearchPage({
  currentSongId,
  isPlaying,
  onPlay,
  onToggleLike,
  refreshSignal,
}: SearchPageProps) {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');
  const [results, setResults] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchSongs({
          search: query,
          genre: genre === 'All' ? '' : genre,
        });
        if (!cancelled) {
          setResults(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to search tracks right now.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, genre, refreshSignal]);

  return (
    <section aria-labelledby="search-heading" className="space-y-6">
      <div className="space-y-4">
        <h1 id="search-heading" className="font-display text-2xl md:text-3xl font-medium text-ink">
          Search
        </h1>

        <div className="relative max-w-xl">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <label htmlFor="song-search-input" className="sr-only">
            Search songs by title, artist, or album
          </label>
          <input
            id="song-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, artist, or album"
            className="glass-pill min-h-[46px] w-full rounded-full pr-10 pl-11 text-sm text-ink placeholder:text-ink-muted/80"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {GENRES.map((item) => {
            const active = genre === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setGenre(item)}
                className={`min-h-[38px] shrink-0 rounded-full px-4 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-accent text-accent-fg shadow-sm'
                    : 'glass-pill text-ink hover:text-accent'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-square w-full animate-pulse rounded-xl bg-surface" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-surface" />
            </div>
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface/60 px-6 py-12 text-center">
          <p className="font-display text-lg text-ink">No matching tracks</p>
          <p className="mt-1 text-sm text-ink-muted">
            Try searching another title or switching the genre filter back to All.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
          {results.map((song) => (
            <SongCard
              key={song.id}
              song={song}
              isActive={currentSongId === song.id}
              isPlaying={isPlaying}
              onPlay={(item) => onPlay(item, results)}
              onToggleLike={onToggleLike}
            />
          ))}
        </div>
      )}
    </section>
  );
}
