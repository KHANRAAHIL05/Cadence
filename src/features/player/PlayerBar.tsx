/**
 * Persistent floating Liquid Glass bottom player bar for desktop viewports.
 * Clicking the left track tile (or expand chevron) opens ExpandedPlayerModal
 * with the full-size song poster, visualizer, lyrics, and playback controls.
 */

import React from 'react';
import {
  ChevronUp,
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Song } from '../../types';
import type { PlayerController } from './usePlayer';
import { PosterArt } from '../../components/PosterArt';
import { formatTime } from '../../utils/format';

interface PlayerBarProps {
  player: PlayerController;
  onToggleLike: (song: Song) => void;
  onExpand?: () => void;
}

export function PlayerBar({ player, onToggleLike, onExpand }: PlayerBarProps) {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    togglePlayPause,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
  } = player;

  const progressMax = Math.max(duration || 0, 1);
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <footer
      aria-label="Audio playback controls"
      className="glass-dock flex min-h-[90px] shrink-0 items-center justify-between gap-3 rounded-full px-4 py-2.5 lg:gap-6 lg:px-6"
    >
      {/* Left: clickable track tile that expands into the big player modal */}
      <div className="flex w-[196px] min-w-0 items-center gap-1.5 lg:w-[252px] xl:w-[272px] lg:gap-2">
        {currentSong ? (
          <>
            <button
              type="button"
              onClick={onExpand}
              aria-label={`Expand player for ${currentSong.title}`}
              className="group flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-1 text-left transition-colors hover:bg-elevated/50"
            >
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line">
                <PosterArt
                  src={currentSong.posterUrl}
                  alt={`${currentSong.title} cover`}
                  title={currentSong.title}
                  dominantColor={currentSong.dominantColor}
                  className="h-full w-full"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <ChevronUp className="h-4 w-4 text-white" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink group-hover:text-accent transition-colors">
                  {currentSong.title}
                </p>
                <p className="truncate text-xs text-ink-muted">{currentSong.artist}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onToggleLike(currentSong)}
              aria-label={
                currentSong.isLiked
                  ? `Remove ${currentSong.title} from favorites`
                  : `Like ${currentSong.title}`
              }
              aria-pressed={currentSong.isLiked}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                currentSong.isLiked
                  ? 'text-accent hover:bg-accent-soft'
                  : 'text-ink-muted hover:bg-elevated hover:text-ink'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${currentSong.isLiked ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>
          </>
        ) : (
          <p className="text-xs text-ink-muted">Choose a track to begin listening</p>
        )}
      </div>

      {/* Center: transport buttons + properly padded seek bar (never clipped) */}
      <div className="flex max-w-xl flex-1 flex-col items-center justify-center gap-1.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
            aria-pressed={shuffle}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              shuffle
                ? 'bg-accent-soft text-accent'
                : 'text-ink-muted hover:bg-elevated hover:text-ink'
            }`}
          >
            <Shuffle className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={playPrevious}
            disabled={!currentSong}
            aria-label="Previous track"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-elevated disabled:opacity-40"
          >
            <SkipBack className="h-4 w-4 fill-current" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={togglePlayPause}
            disabled={!currentSong}
            aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-fg shadow-sm transition-colors hover:bg-accent-hover disabled:opacity-40"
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
            disabled={!currentSong}
            aria-label="Next track"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-elevated disabled:opacity-40"
          >
            <SkipForward className="h-4 w-4 fill-current" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={cycleRepeat}
            aria-label={`Repeat mode: ${repeat}`}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              repeat !== 'off'
                ? 'bg-accent-soft text-accent'
                : 'text-ink-muted hover:bg-elevated hover:text-ink'
            }`}
          >
            {repeat === 'one' ? (
              <Repeat1 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Repeat className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="flex h-5 w-full items-center gap-2.5">
          <span className="w-10 text-right font-mono text-[11px] leading-none text-ink-muted tabular-nums">
            {formatTime(currentTime)}
          </span>
          <div className="relative flex h-5 flex-1 items-center">
            <div className="pointer-events-none absolute inset-x-0 h-1 overflow-hidden rounded-full bg-ink/15">
              <div className="h-full bg-accent" style={{ width: `${progressPercent}%` }} />
            </div>
            <input
              type="range"
              min={0}
              max={progressMax}
              step={0.1}
              value={Math.min(currentTime, progressMax)}
              disabled={!currentSong}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek track position"
              className="pulse-range relative z-10 w-full disabled:opacity-40"
            />
          </div>
          <span className="w-10 font-mono text-[11px] leading-none text-ink-muted tabular-nums">
            {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Right: volume controls + expand icon */}
      <div className="flex w-[144px] items-center justify-end gap-1.5 lg:w-[200px] lg:gap-2">
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
        >
          {isMuted || volume === 0 ? (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <div className="relative flex w-24 items-center">
          <div className="pointer-events-none absolute inset-x-0 h-1 overflow-hidden rounded-full bg-ink/15">
            <div
              className="h-full bg-accent"
              style={{ width: `${isMuted ? 0 : volume * 100}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={isMuted ? 0 : volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
            className="pulse-range relative z-10 w-full"
          />
        </div>

        {currentSong && onExpand && (
          <button
            type="button"
            onClick={onExpand}
            aria-label="Open expanded player"
            className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </footer>
  );
}
