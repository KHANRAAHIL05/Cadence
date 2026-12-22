/**
 * Home view adapting naturally between desktop and mobile layouts:
 * - Desktop: featured banner, horizontal Recently Played and New Uploads rows, and Trending grid.
 * - Mobile: swipeable poster carousel, filter chips (All, Recent, Favorites), and vertical song rows.
 */

import React, { useMemo, useState } from 'react';
import { Heart, Pause, Play } from 'lucide-react';
import type { HomeFeed, MobileFilter, Song } from '../../types';
import { PosterArt } from '../../components/PosterArt';
import { SongCard } from '../library/SongCard';
import { buildAmbientTint, formatTime } from '../../utils/format';

interface HomePageProps {
  homeFeed: HomeFeed | null;
  songs: Song[];
  loading: boolean;
  isMobile: boolean;
  currentSongId: number | null;
  isPlaying: boolean;
  onPlay: (song: Song, queue: Song[]) => void;
  onToggleLike: (song: Song) => void;
  onGoToUpload: () => void;
}

export function HomePage({
  homeFeed,
  songs,
  loading,
  isMobile,
  currentSongId,
  isPlaying,
  onPlay,
  onToggleLike,
  onGoToUpload,
}: HomePageProps) {
  const [mobileFilter, setMobileFilter] = useState<MobileFilter>('all');

  const mobileSongs = useMemo(() => {
    if (mobileFilter === 'recent') {
      return homeFeed?.recentlyPlayed || [];
    }
    if (mobileFilter === 'favorites') {
      return songs.filter((song) => song.isLiked);
    }
    return songs;
  }, [mobileFilter, homeFeed, songs]);

  if (loading) {
    return (
      <section aria-label="Loading home feed" className="space-y-8">
        <div className="h-56 w-full animate-pulse rounded-2xl bg-surface" />
        <div className="space-y-3">
          <div className="h-6 w-40 animate-pulse rounded bg-surface" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="aspect-square w-full animate-pulse rounded-xl bg-surface" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-surface" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const featured = homeFeed?.featured || songs[0] || null;
  const recentlyPlayed = homeFeed?.recentlyPlayed || [];
  const newUploads = homeFeed?.newUploads || songs;
  const trending = homeFeed?.trending || songs;

  if (!featured && songs.length === 0) {
    return (
      <section className="glass-panel rounded-3xl px-6 py-16 text-center">
        <h1 className="font-display text-3xl font-medium text-white">No tracks yet</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
          Upload your first FLAC, MP3, or WAV track with cover artwork from your Account menu to fill your listening room.
        </p>
        <button
          type="button"
          onClick={onGoToUpload}
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-black hover:bg-white/90"
        >
          Upload your first track
        </button>
      </section>
    );
  }

  if (isMobile) {
    return (
      <section aria-label="Home feed" className="space-y-5">
        {/* Clean header + instant 1-tap Play button */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-medium leading-tight text-ink">Listen</h1>
              <p className="text-xs text-ink-muted tabular-nums">
                {songs.length} {songs.length === 1 ? 'track' : 'tracks'} ready
              </p>
            </div>
            {featured && (
              <button
                type="button"
                onClick={() => onPlay(featured, songs)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-medium text-accent-fg shadow-sm transition-transform active:scale-95"
              >
                {currentSongId === featured.id && isPlaying ? (
                  <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                )}
                <span>{currentSongId === featured.id && isPlaying ? 'Pause' : 'Play'}</span>
              </button>
            )}
          </div>

          {/* Spacious swipeable poster carousel */}
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-1">
            {newUploads.slice(0, 5).map((song) => {
              const active = currentSongId === song.id;
              return (
                <button
                  key={song.id}
                  type="button"
                  onClick={() => onPlay(song, newUploads)}
                  aria-label={`Play ${song.title} by ${song.artist}`}
                  className="group relative w-[78vw] max-w-[296px] shrink-0 snap-start overflow-hidden rounded-3xl border border-line bg-surface text-left transition-transform active:scale-[0.98]"
                >
                  <PosterArt
                    src={song.posterUrl}
                    alt={`${song.title} poster`}
                    title={song.title}
                    dominantColor={song.dominantColor}
                    className="aspect-[16/11] w-full"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white">
                    <div className="min-w-0">
                      <p className="truncate font-display text-lg font-medium leading-tight">
                        {song.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-white/80">{song.artist}</p>
                    </div>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#121215] shadow-md">
                      {active && isPlaying ? (
                        <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                      ) : (
                        <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive filter chips */}
        <div role="tablist" aria-label="Filter songs" className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'recent', label: 'Recent' },
              { id: 'favorites', label: 'Favorites' },
            ] as const
          ).map((chip) => {
            const selected = mobileFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setMobileFilter(chip.id)}
                className={`min-h-[42px] rounded-full px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  selected
                    ? 'bg-accent text-accent-fg shadow-sm'
                    : 'glass-pill text-ink hover:text-accent'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Vertical song feed inside a frosted glass container */}
        {mobileSongs.length === 0 ? (
          <div className="glass-panel rounded-3xl px-4 py-10 text-center">
            <p className="text-sm font-medium text-ink">
              {mobileFilter === 'favorites'
                ? 'No favorites yet'
                : mobileFilter === 'recent'
                  ? 'Nothing played recently'
                  : 'Upload your first song'}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {mobileFilter === 'favorites'
                ? 'Tap the heart on any track to save it here.'
                : 'Start playing a track to see it in your listening feed.'}
            </p>
          </div>
        ) : (
          <ul className="glass-panel divide-y divide-line rounded-3xl px-3">
            {mobileSongs.map((song) => {
              const active = currentSongId === song.id;
              return (
                <li key={song.id} className="flex min-h-[70px] items-center gap-2.5 py-2">
                  <button
                    type="button"
                    onClick={() => onPlay(song, mobileSongs)}
                    className="flex min-h-[50px] min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line">
                      <PosterArt
                        src={song.posterUrl}
                        alt={song.title}
                        dominantColor={song.dominantColor}
                        className="h-full w-full"
                      />
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 flex items-center justify-center bg-black/45 text-white"
                        >
                          {isPlaying ? (
                            <Pause className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="ml-0.5 h-4 w-4 fill-current" />
                          )}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-sm font-medium ${active ? 'text-accent' : 'text-ink'}`}>
                        {song.title}
                      </p>
                      <p className="truncate text-xs text-ink-muted">
                        {song.artist}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatTime(song.durationSeconds)}</span>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleLike(song)}
                    aria-label={song.isLiked ? `Unlike ${song.title}` : `Like ${song.title}`}
                    aria-pressed={song.isLiked}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-elevated/60 ${
                      song.isLiked ? 'text-accent' : 'text-ink-muted'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${song.isLiked ? 'fill-current' : ''}`} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  }

  // Desktop layout
  const featuredActive = featured && currentSongId === featured.id && isPlaying;

  return (
    <section aria-label="Home feed" className="space-y-9">
      {/* Featured Banner */}
      {featured && (
        <div
          className="glass-panel relative overflow-hidden rounded-3xl"
          style={{
            backgroundImage: `linear-gradient(125deg, ${buildAmbientTint(featured.dominantColor, 0.24)} 0%, ${buildAmbientTint(featured.dominantColor, 0.05)} 58%, transparent 100%)`,
          }}
        >
          <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8">
            <div className="max-w-lg space-y-3">
              <p className="text-xs font-medium text-ink-muted">Featured track</p>
              <h1 className="text-balance font-display text-4xl font-medium leading-[1.08] tracking-tight text-ink">
                {featured.title}
              </h1>
              <p className="text-sm text-ink-muted">
                <span>{featured.artist}</span>
                {featured.album && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{featured.album}</span>
                  </>
                )}
                {featured.genre && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{featured.genre}</span>
                  </>
                )}
              </p>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onPlay(featured, songs)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-accent-fg shadow-sm transition-colors hover:bg-accent-hover whitespace-nowrap"
                >
                  {featuredActive ? (
                    <>
                      <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>Play track</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleLike(featured)}
                  aria-label={
                    featured.isLiked ? `Unlike ${featured.title}` : `Like ${featured.title}`
                  }
                  aria-pressed={featured.isLiked}
                  className={`glass-pill inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                    featured.isLiked
                      ? 'text-accent'
                      : 'text-ink hover:text-accent'
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${featured.isLiked ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{featured.isLiked ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>

            <PosterArt
              src={featured.posterUrl}
              alt={`${featured.title} album art`}
              title={featured.title}
              dominantColor={featured.dominantColor}
              className="aspect-square w-44 shrink-0 rounded-2xl border border-line shadow-md lg:w-48"
            />
          </div>
        </div>
      )}

      {/* Recently Played horizontal row */}
      {recentlyPlayed.length > 0 && (
        <section aria-labelledby="recent-heading" className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 id="recent-heading" className="font-display text-xl font-medium text-ink">
              Recently Played
            </h2>
            <span className="text-xs text-ink-muted tabular-nums">
              {recentlyPlayed.length} {recentlyPlayed.length === 1 ? 'track' : 'tracks'}
            </span>
          </div>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-1">
            {recentlyPlayed.map((song) => (
              <SongCard
                key={song.id}
                song={song}
                compact
                isActive={currentSongId === song.id}
                isPlaying={isPlaying}
                onPlay={(item) => onPlay(item, recentlyPlayed)}
                onToggleLike={onToggleLike}
              />
            ))}
          </div>
        </section>
      )}

      {/* New Uploads horizontal row */}
      <section aria-labelledby="new-uploads-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 id="new-uploads-heading" className="font-display text-xl font-medium text-ink">
            New Uploads
          </h2>
          <button
            type="button"
            onClick={onGoToUpload}
            className="text-xs font-medium text-accent hover:underline"
          >
            Add track
          </button>
        </div>
        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-1">
          {newUploads.map((song) => (
            <SongCard
              key={song.id}
              song={song}
              compact
              isActive={currentSongId === song.id}
              isPlaying={isPlaying}
              onPlay={(item) => onPlay(item, newUploads)}
              onToggleLike={onToggleLike}
            />
          ))}
        </div>
      </section>

      {/* Trending poster grid */}
      <section aria-labelledby="trending-heading" className="space-y-4">
        <h2 id="trending-heading" className="font-display text-xl font-medium text-ink">
          Popular in Library
        </h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
          {trending.map((song) => (
            <SongCard
              key={song.id}
              song={song}
              isActive={currentSongId === song.id}
              isPlaying={isPlaying}
              onPlay={(item) => onPlay(item, trending)}
              onToggleLike={onToggleLike}
            />
          ))}
        </div>
      </section>
    </section>
  );
}
