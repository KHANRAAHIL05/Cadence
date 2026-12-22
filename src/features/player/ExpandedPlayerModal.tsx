/**
 * Full-screen expanded player for Cadence (triggered by clicking the bottom
 * player bar tile on desktop). Replaces the blurred modal with a true
 * edge-to-edge 3-column view:
 * - Left: primary navigation (Home, Search, Library, Playlists, Upload, Account)
 * - Center: large album poster, metadata, live visualizer, seek & full controls
 * - Right: Up Next queue (with optional Lyrics toggle)
 */

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Heart,
  Home,
  Library,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Snowflake,
  Upload,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppView, Song } from '../../types';
import type { PlayerController } from './usePlayer';
import { PosterArt } from '../../components/PosterArt';
import { WallpaperLayer } from '../../components/WallpaperLayer';
import { Visualizer } from '../visualizer/Visualizer';
import { buildAmbientTint, formatTime, getUpNextSongs } from '../../utils/format';

interface ExpandedPlayerModalProps {
  open: boolean;
  player: PlayerController;
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onClose: () => void;
  onToggleLike: (song: Song) => void;
  onTriggerFreeze?: () => void;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'account', label: 'Account', icon: User },
];

export function ExpandedPlayerModal({
  open,
  player,
  activeView,
  onSelectView,
  onClose,
  onToggleLike,
  onTriggerFreeze,
}: ExpandedPlayerModalProps) {
  const {
    currentSong,
    queue,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    analyserNode,
    playSong,
    togglePlayPause,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
  } = player;

  // Default right column to Up Next per layout specification.
  const [rightTab, setRightTab] = useState<'queue' | 'lyrics'>('queue');

  // Dismiss cleanly with Escape key.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const progressMax = Math.max(duration || 0, 1);
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const upNext = getUpNextSongs(queue, currentSong?.id ?? null);

  const handleNavigate = (view: AppView) => {
    onSelectView(view);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && currentSong && (
        <motion.section
          key="fullscreen-player"
          role="dialog"
          aria-modal="true"
          aria-label={`Full-screen player: ${currentSong.title}`}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="pulse-backdrop fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden text-ink"
        >
          {/* Active wallpaper with gentle album color aura wash */}
          <WallpaperLayer
            tintOverlay={`radial-gradient(ellipse 60% 56% at 50% 38%, ${buildAmbientTint(
              currentSong.dominantColor,
              0.24
            )} 0%, transparent 72%)`}
          />

          {/* Top bar: Cadence wordmark left, Now Playing center, Collapse right */}
          <header className="relative z-10 flex h-16 shrink-0 items-center justify-between gap-4 px-5">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="font-display text-2xl font-semibold tracking-tight text-ink transition-opacity hover:opacity-80 whitespace-nowrap"
            >
              Cadence
            </button>

            <div className="hidden text-center sm:block">
              <p className="text-xs font-medium text-ink-muted">Now Playing</p>
              {currentSong.album && (
                <p className="text-xs text-ink/80">{currentSong.album}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              {onTriggerFreeze && (
                <button
                  type="button"
                  onClick={onTriggerFreeze}
                  aria-label="Freeze screen effect"
                  title="Preview frozen screen"
                  className="glass-pill inline-flex h-[38px] w-[38px] items-center justify-center rounded-full text-ink-muted transition-colors hover:text-sky-200"
                >
                  <Snowflake className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Collapse full-screen player"
                className="glass-pill inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-ink transition-colors hover:text-accent whitespace-nowrap"
              >
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                <span>Collapse</span>
              </button>
            </div>
          </header>

          {/* Main 3-column full-screen stage */}
          <div className="relative z-10 grid min-h-0 flex-1 grid-cols-1 gap-4 px-4 pb-4 lg:grid-cols-[204px_minmax(0,1fr)_312px] xl:grid-cols-[224px_minmax(0,1fr)_344px]">
            {/* Left column: Navigation (Home, Search, Library, Playlists, Upload, Account) */}
            <nav
              aria-label="Full-screen player navigation"
              className="glass-panel hidden min-h-0 flex-col rounded-3xl p-3 lg:flex"
            >
              <ul className="space-y-1">
                {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                  const active = activeView === id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => handleNavigate(id)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-[42px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-medium transition-all whitespace-nowrap ${
                          active
                            ? 'bg-accent text-accent-fg shadow-sm'
                            : 'text-ink-muted hover:bg-elevated/70 hover:text-ink'
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-auto border-t border-line px-3 pt-4 text-xs text-ink-muted">
                <p className="font-medium text-ink">Shortcuts</p>
                <p className="mt-1 leading-relaxed">
                  Press Esc or click Collapse to return while music keeps playing.
                </p>
              </div>
            </nav>

            {/* Center column: Large poster, track info, visualizer, seek, transport & volume */}
            <div className="flex min-h-0 flex-col items-center justify-center overflow-y-auto px-4 py-1 sm:px-8">
              <div className="my-auto flex w-full max-w-[540px] flex-col items-center gap-3.5 xl:gap-5">
                {/* Large album poster sized smoothly to viewport height */}
                <motion.div
                  animate={{ scale: isPlaying ? 1 : 0.96 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                  className="aspect-square w-[min(360px,40vh,100%)] xl:w-[min(390px,42vh,100%)] shrink-0 overflow-hidden rounded-[28px] border border-line shadow-[0_24px_60px_-18px_rgba(0,0,0,0.5)]"
                >
                  <PosterArt
                    src={currentSong.posterUrl}
                    alt={`${currentSong.title} album cover`}
                    title={currentSong.title}
                    dominantColor={currentSong.dominantColor}
                    className="h-full w-full"
                  />
                </motion.div>

                {/* Title, artist, metadata & like button */}
                <div className="flex w-full items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h1 className="truncate font-display text-3xl font-medium leading-tight text-ink xl:text-4xl">
                      {currentSong.title}
                    </h1>
                    <p className="mt-1 truncate text-sm text-ink-muted">
                      <span>{currentSong.artist}</span>
                      {currentSong.genre && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{currentSong.genre}</span>
                        </>
                      )}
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
                      currentSong.isLiked ? 'text-accent' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Heart
                      className={`h-5 w-5 ${currentSong.isLiked ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {/* Subtle live audio visualizer */}
                <div className="w-full px-1">
                  <Visualizer
                    analyser={analyserNode}
                    isPlaying={isPlaying}
                    height={40}
                    barCount={36}
                  />
                </div>

                {/* Seek slider + timestamps */}
                <div className="w-full space-y-2">
                  <div className="relative flex h-5 w-full items-center">
                    <div className="pointer-events-none absolute inset-x-0 h-1.5 overflow-hidden rounded-full bg-ink/15">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={progressMax}
                      step={0.1}
                      value={Math.min(currentTime, progressMax)}
                      onChange={(e) => seek(Number(e.target.value))}
                      aria-label="Full-screen seek track position"
                      className="pulse-range relative z-10 w-full"
                    />
                  </div>
                  <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                </div>

                {/* Main transport controls */}
                <div className="flex w-full items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={toggleShuffle}
                    aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
                    aria-pressed={shuffle}
                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                      shuffle
                        ? 'bg-accent-soft text-accent'
                        : 'text-ink-muted hover:bg-elevated/60 hover:text-ink'
                    }`}
                  >
                    <Shuffle className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={playPrevious}
                    aria-label="Previous track"
                    className="flex h-12 w-12 items-center justify-center rounded-full text-ink transition-colors hover:bg-elevated/60"
                  >
                    <SkipBack className="h-5 w-5 fill-current" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={togglePlayPause}
                    aria-label={isPlaying ? 'Pause playback' : 'Play playback'}
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-fg shadow-lg transition-transform hover:bg-accent-hover active:scale-95"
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
                    className="flex h-12 w-12 items-center justify-center rounded-full text-ink transition-colors hover:bg-elevated/60"
                  >
                    <SkipForward className="h-5 w-5 fill-current" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={cycleRepeat}
                    aria-label={`Repeat mode: ${repeat}`}
                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                      repeat !== 'off'
                        ? 'bg-accent-soft text-accent'
                        : 'text-ink-muted hover:bg-elevated/60 hover:text-ink'
                    }`}
                  >
                    {repeat === 'one' ? (
                      <Repeat1 className="h-[18px] w-[18px]" aria-hidden="true" />
                    ) : (
                      <Repeat className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Compact volume slider centered below transport */}
                <div className="flex w-52 items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <div className="relative flex flex-1 items-center">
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
                      aria-label="Full-screen volume"
                      className="pulse-range relative z-10 w-full"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right column: Up Next queue (default) & Lyrics toggle */}
            <aside
              aria-label="Up next queue"
              className="glass-panel hidden min-h-0 flex-col rounded-3xl p-4 lg:flex"
            >
              <div className="mb-4 flex shrink-0 items-center justify-between gap-2">
                <div className="glass-panel-subtle flex rounded-full p-1">
                  <button
                    type="button"
                    onClick={() => setRightTab('queue')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      rightTab === 'queue'
                        ? 'bg-accent text-accent-fg shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Up Next
                  </button>
                  <button
                    type="button"
                    onClick={() => setRightTab('lyrics')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      rightTab === 'lyrics'
                        ? 'bg-accent text-accent-fg shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Lyrics
                  </button>
                </div>

                {rightTab === 'queue' && (
                  <span className="text-[11px] text-ink-muted tabular-nums">
                    {upNext.length} queued
                  </span>
                )}
              </div>

              <div className="pulse-scroll min-h-0 flex-1 overflow-y-auto pr-1">
                {rightTab === 'queue' ? (
                  upNext.length === 0 ? (
                    <p className="px-2 py-4 text-xs text-ink-muted">No other tracks queued.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {upNext.map((song) => (
                        <li key={song.id}>
                          <button
                            type="button"
                            onClick={() => playSong(song, queue)}
                            className="group flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-elevated/70"
                          >
                            <PosterArt
                              src={song.posterUrl}
                              alt={song.title}
                              dominantColor={song.dominantColor}
                              className="h-11 w-11 shrink-0 rounded-xl border border-line"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-ink transition-colors group-hover:text-accent">
                                {song.title}
                              </p>
                              <p className="truncate text-xs text-ink-muted">{song.artist}</p>
                            </div>
                            <span className="font-mono text-xs text-ink-muted tabular-nums">
                              {formatTime(song.durationSeconds)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )
                ) : (
                  <div className="px-2 py-1">
                    <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90">
                      {currentSong.lyrics || 'No lyrics or liner notes for this track yet.'}
                    </p>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
