/**
 * Reusable poster card for songs across Home rows, Search results, and Library grids.
 * Desktop hovers softly lift the artwork and reveal a play button; mobile taps play directly.
 */

import React from 'react';
import { Heart, Pause, Play } from 'lucide-react';
import type { Song } from '../../types';
import { PosterArt } from '../../components/PosterArt';
import { formatTime } from '../../utils/format';

interface SongCardProps {
  song: Song;
  isActive: boolean;
  isPlaying: boolean;
  onPlay: (song: Song) => void;
  onToggleLike: (song: Song) => void;
  compact?: boolean;
}

export function SongCard({
  song,
  isActive,
  isPlaying,
  onPlay,
  onToggleLike,
  compact = false,
}: SongCardProps) {
  const showPause = isActive && isPlaying;

  return (
    <article
      className={`group relative flex flex-col rounded-2xl p-2 glass-panel transition-transform duration-200 ease-out hover:-translate-y-0.5 ${
        compact ? 'w-[168px] shrink-0 md:w-[182px]' : 'w-full'
      }`}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-line/70 bg-surface">
        <button
          type="button"
          onClick={() => onPlay(song)}
          aria-label={showPause ? `Pause ${song.title}` : `Play ${song.title} by ${song.artist}`}
          className="block h-full w-full text-left focus-visible:outline-offset-[-2px]"
        >
          <PosterArt
            src={song.posterUrl}
            alt={`${song.title} album cover by ${song.artist}`}
            title={song.title}
            dominantColor={song.dominantColor}
            className="h-full w-full"
            imgClassName="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
          <span
            aria-hidden="true"
            className={`absolute inset-0 bg-black/25 transition-opacity duration-200 ${
              isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          />
        </button>

        {/* Play / Pause button revealed on hover or while active */}
        <button
          type="button"
          onClick={() => onPlay(song)}
          aria-label={showPause ? `Pause ${song.title}` : `Play ${song.title}`}
          className={`absolute right-3 bottom-3 flex h-11 w-11 md:h-10 md:w-10 items-center justify-center rounded-full bg-accent text-accent-fg shadow-sm transition-all duration-200 hover:bg-accent-hover ${
            isActive
              ? 'translate-y-0 opacity-100'
              : 'translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100'
          }`}
        >
          {showPause ? (
            <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onPlay(song)}
            className={`block max-w-full truncate text-left text-sm font-medium transition-colors ${
              isActive ? 'text-accent' : 'text-ink hover:text-accent'
            }`}
          >
            {song.title}
          </button>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
            <span className="min-w-0 truncate">{song.artist}</span>
            {song.durationSeconds > 0 && (
              <>
                <span className="shrink-0" aria-hidden="true">·</span>
                <span className="shrink-0 font-mono tabular-nums">
                  {formatTime(song.durationSeconds)}
                </span>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleLike(song)}
          aria-label={song.isLiked ? `Remove ${song.title} from favorites` : `Like ${song.title}`}
          aria-pressed={song.isLiked}
          className={`flex h-9 w-9 md:h-8 md:w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
            song.isLiked
              ? 'text-accent hover:bg-accent-soft'
              : 'text-ink-muted hover:bg-surface hover:text-ink'
          }`}
        >
          <Heart className={`h-4 w-4 ${song.isLiked ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
