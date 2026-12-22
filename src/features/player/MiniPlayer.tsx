/**
 * Compact mobile player bar anchored directly above the bottom navigation dock.
 * Tapping the track info opens the full-screen player sheet with swipe gestures.
 */

import React from 'react';
import { Pause, Play, SkipForward } from 'lucide-react';
import type { PlayerController } from './usePlayer';
import { PosterArt } from '../../components/PosterArt';

interface MiniPlayerProps {
  player: PlayerController;
  onExpand: () => void;
}

export function MiniPlayer({ player, onExpand }: MiniPlayerProps) {
  const { currentSong, isPlaying, currentTime, duration, togglePlayPause, playNext } = player;
  if (!currentSong) return null;

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="glass-dock relative overflow-hidden rounded-[28px]">
      <div className="flex h-[62px] items-center gap-2 px-2.5">
        <button
          type="button"
          onClick={onExpand}
          aria-label={`Open full player for ${currentSong.title}`}
          className="flex min-h-[46px] min-w-0 flex-1 items-center gap-3 text-left"
        >
          <PosterArt
            src={currentSong.posterUrl}
            alt={currentSong.title}
            dominantColor={currentSong.dominantColor}
            className="h-11 w-11 shrink-0 rounded-2xl border border-line"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium leading-tight text-ink">
              {currentSong.title}
            </p>
            <p className="mt-0.5 truncate text-xs leading-tight text-ink-muted">
              {currentSong.artist}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={togglePlayPause}
          aria-label={isPlaying ? 'Pause playback' : 'Play playback'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg shadow-sm transition-transform active:scale-95"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={playNext}
          aria-label="Next track"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink transition-colors active:bg-elevated/60"
        >
          <SkipForward className="h-4 w-4 fill-current" aria-hidden="true" />
        </button>
      </div>

      {/* Inset progress hairline respects rounded capsule ends */}
      <div className="px-4 pb-1" aria-hidden="true">
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-ink/15">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
