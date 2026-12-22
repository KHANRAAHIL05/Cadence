/**
 * Full-screen mobile player sheet with gestures, wallpaper backdrop,
 * Cover / Up Next / Lyrics toggle, and idle frozen-glass mode.
 * - Swipe down on the sheet to dismiss.
 * - Swipe left or right on the cover art to skip tracks.
 */

import React, { useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import {
  ChevronDown,
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Snowflake,
} from 'lucide-react';
import type { Song } from '../../types';
import type { PlayerController } from './usePlayer';
import { PosterArt } from '../../components/PosterArt';
import { WallpaperLayer } from '../../components/WallpaperLayer';
import { Visualizer } from '../visualizer/Visualizer';
import { buildAmbientTint, formatTime, getUpNextSongs } from '../../utils/format';

interface FullPlayerSheetProps {
  open: boolean;
  player: PlayerController;
  onClose: () => void;
  onToggleLike: (song: Song) => void;
  onTriggerFreeze?: () => void;
}

type SheetMode = 'cover' | 'queue' | 'lyrics';

export function FullPlayerSheet({
  open,
  player,
  onClose,
  onToggleLike,
  onTriggerFreeze,
}: FullPlayerSheetProps) {
  const {
    currentSong,
    queue,
    isPlaying,
    currentTime,
    duration,
    shuffle,
    repeat,
    analyserNode,
    playSong,
    togglePlayPause,
    playNext,
    playPrevious,
    seek,
    toggleShuffle,
    cycleRepeat,
  } = player;

  const [mode, setMode] = useState<SheetMode>('cover');

  const handleSheetDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 500) {
      onClose();
    }
  };

  const handlePosterDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -75 || info.velocity.x < -450) {
      playNext();
    } else if (info.offset.x > 75 || info.velocity.x > 450) {
      playPrevious();
    }
  };

  const progressMax = Math.max(duration || 0, 1);
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const upNext = getUpNextSongs(queue, currentSong?.id ?? null);

  return (
    <AnimatePresence>
      {open && currentSong && (
        <motion.div
          key="full-player-sheet"
          role="dialog"
          aria-modal="true"
          aria-label={`Full player: ${currentSong.title}`}
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          drag={mode === 'cover' ? 'y' : false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.45 }}
          onDragEnd={handleSheetDragEnd}
          className="pulse-backdrop fixed inset-0 z-50 flex flex-col overflow-hidden text-ink"
        >
          <WallpaperLayer
            tintOverlay={`linear-gradient(180deg, ${buildAmbientTint(currentSong.dominantColor, 0.28)} 0%, transparent 60%)`}
          />

          {/* Sheet handle + top actions */}
          <div className="relative z-10 flex shrink-0 flex-col items-center px-4 pt-3 pb-2">
            <div className="mb-2 h-1 w-10 rounded-full bg-ink/30" aria-hidden="true" />
            <div className="flex w-full items-center justify-between gap-2">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close full player"
                className="glass-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink"
              >
                <ChevronDown className="h-5 w-5" aria-hidden="true" />
              </button>

              <div
                role="tablist"
                aria-label="Player view"
                className="glass-panel-subtle flex items-center rounded-full p-1"
              >
                {(
                  [
                    { id: 'cover', label: 'Cover' },
                    { id: 'queue', label: 'Up Next' },
                    { id: 'lyrics', label: 'Lyrics' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={mode === item.id}
                    onClick={() => setMode(item.id)}
                    className={`min-h-[32px] rounded-full px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      mode === item.id
                        ? 'bg-accent text-accent-fg shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {onTriggerFreeze ? (
                <button
                  type="button"
                  onClick={onTriggerFreeze}
                  aria-label="Freeze screen effect"
                  className="glass-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted hover:text-sky-200"
                >
                  <Snowflake className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <span className="h-10 w-10 shrink-0" aria-hidden="true" />
              )}
            </div>
          </div>

          {/* Main center area: Cover / Up Next / Lyrics */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-center overflow-hidden px-5 py-2">
            {mode === 'lyrics' ? (
              <div className="glass-panel pulse-scroll h-full max-h-[380px] overflow-y-auto rounded-3xl p-5">
                <h2 className="font-display text-lg font-medium text-ink">Lyrics & Notes</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink/90">
                  {currentSong.lyrics || 'No lyrics or notes available for this track yet.'}
                </p>
              </div>
            ) : mode === 'queue' ? (
              <div className="glass-panel pulse-scroll h-full max-h-[380px] overflow-y-auto rounded-3xl p-4">
                <div className="mb-3 flex items-center justify-between px-1">
                  <h2 className="text-sm font-medium text-ink">Up Next</h2>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {upNext.length} queued
                  </span>
                </div>
                {upNext.length === 0 ? (
                  <p className="px-1 py-4 text-xs text-ink-muted">No other tracks queued.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {upNext.map((song) => (
                      <li key={song.id}>
                        <button
                          type="button"
                          onClick={() => playSong(song, queue)}
                          className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl p-2 text-left active:bg-elevated/70"
                        >
                          <PosterArt
                            src={song.posterUrl}
                            alt={song.title}
                            dominantColor={song.dominantColor}
                            className="h-11 w-11 shrink-0 rounded-xl border border-line"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink">{song.title}</p>
                            <p className="truncate text-xs text-ink-muted">{song.artist}</p>
                          </div>
                          <span className="font-mono text-xs text-ink-muted tabular-nums">
                            {formatTime(song.durationSeconds)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <motion.div
                key={currentSong.id}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.32}
                onDragEnd={handlePosterDragEnd}
                initial={{ opacity: 0.6, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22 }}
                className="mx-auto w-full max-w-[min(320px,38vh)] touch-pan-y cursor-grab active:cursor-grabbing"
              >
                <PosterArt
                  src={currentSong.posterUrl}
                  alt={`${currentSong.title} cover art`}
                  title={currentSong.title}
                  dominantColor={currentSong.dominantColor}
                  className="aspect-square w-full rounded-3xl border border-line shadow-[0_22px_50px_-14px_rgba(0,0,0,0.55)]"
                />
                <p className="mt-3 text-center text-xs text-ink-muted">
                  Swipe cover left or right to skip
                </p>
              </motion.div>
            )}
          </div>

          {/* Track details, visualizer, seek, controls */}
          <div className="relative z-10 shrink-0 space-y-4 px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h1 className="truncate font-display text-2xl font-medium text-ink">
                  {currentSong.title}
                </h1>
                <p className="mt-0.5 truncate text-sm text-ink-muted">
                  {currentSong.artist}
                  {currentSong.genre && ` · ${currentSong.genre}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleLike(currentSong)}
                aria-label={
                  currentSong.isLiked
                    ? `Remove ${currentSong.title} from favorites`
                    : `Like ${currentSong.title}`
                }
                aria-pressed={currentSong.isLiked}
                className={`glass-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${
                  currentSong.isLiked ? 'text-accent' : 'text-ink-muted'
                }`}
              >
                <Heart
                  className={`h-5 w-5 ${currentSong.isLiked ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <Visualizer analyser={analyserNode} isPlaying={isPlaying} height={36} barCount={26} />

            {/* Draggable seek bar */}
            <div className="space-y-1.5">
              <div className="relative flex h-6 items-center">
                <div className="pointer-events-none absolute inset-x-0 h-1.5 overflow-hidden rounded-full bg-ink/15">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${progressPercent}%` }} />
                </div>
                <input
                  type="range"
                  min={0}
                  max={progressMax}
                  step={0.1}
                  value={Math.min(currentTime, progressMax)}
                  onChange={(e) => seek(Number(e.target.value))}
                  aria-label="Seek track position"
                  className="pulse-range relative z-10 w-full"
                />
              </div>
              <div className="flex justify-between font-mono text-xs text-ink-muted tabular-nums">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Primary controls (>=44px touch targets) */}
            <div className="flex items-center justify-between pt-0.5">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
                aria-pressed={shuffle}
                className={`flex h-11 w-11 items-center justify-center rounded-full ${
                  shuffle ? 'bg-accent-soft text-accent' : 'text-ink-muted'
                }`}
              >
                <Shuffle className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={playPrevious}
                aria-label="Previous track"
                className="flex h-12 w-12 items-center justify-center rounded-full text-ink active:bg-elevated/60"
              >
                <SkipBack className="h-6 w-6 fill-current" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={togglePlayPause}
                aria-label={isPlaying ? 'Pause playback' : 'Play playback'}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-fg shadow-lg transition-transform active:scale-95"
              >
                {isPlaying ? (
                  <Pause className="h-7 w-7 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="ml-0.5 h-7 w-7 fill-current" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={playNext}
                aria-label="Next track"
                className="flex h-12 w-12 items-center justify-center rounded-full text-ink active:bg-elevated/60"
              >
                <SkipForward className="h-6 w-6 fill-current" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                aria-label={`Repeat mode: ${repeat}`}
                className={`flex h-11 w-11 items-center justify-center rounded-full ${
                  repeat !== 'off' ? 'bg-accent-soft text-accent' : 'text-ink-muted'
                }`}
              >
                {repeat === 'one' ? (
                  <Repeat1 className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Repeat className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
