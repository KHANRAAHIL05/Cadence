/**
 * Account & Settings hub styled with pure black Liquid Glass tiles.
 * Houses Upload Track, Admin Console shortcut, Playlists/Favorites links,
 * optional dark backdrop wallpapers, and playback controls (no sign-in required).
 */

import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Database,
  Heart,
  Image as ImageIcon,
  ListMusic,
  Repeat,
  Repeat1,
  Shield,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Upload,
  User,
  Volume2,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { BUILTIN_WALLPAPERS } from '../../components/WallpaperLayer';
import type { PlaylistSummary, Song } from '../../types';
import type { PlayerController } from '../player/usePlayer';

interface AccountPageProps {
  dbMode?: 'supabase' | 'sqlite';
  songs: Song[];
  playlists: PlaylistSummary[];
  player: PlayerController;
  onGoToUpload: () => void;
  onGoToAdmin: () => void;
  onGoToPlaylists: () => void;
  onGoToLibrary: () => void;
}

function compressWallpaperFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const maxDim = 1600;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas is unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AccountPage({
  dbMode = 'sqlite',
  songs,
  playlists,
  player,
  onGoToUpload,
  onGoToAdmin,
  onGoToPlaylists,
  onGoToLibrary,
}: AccountPageProps) {
  const {
    wallpaper,
    customWallpaperUrl,
    setWallpaper,
    setCustomWallpaper,
    clearCustomWallpaper,
  } = useTheme();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [wallpaperError, setWallpaperError] = useState<string | null>(null);

  const favoriteCount = songs.filter((s) => s.isLiked).length;
  const totalPlays = songs.reduce((sum, s) => sum + (s.playCount || 0), 0);

  const handleCustomWallpaperPick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setWallpaperError('Please choose a JPG, PNG, or WebP image file.');
      return;
    }
    setWallpaperError(null);
    try {
      const dataUrl = await compressWallpaperFile(file);
      const result = setCustomWallpaper(dataUrl);
      if (!result.ok) {
        setWallpaperError(result.error || 'Could not save custom wallpaper.');
      }
    } catch (err) {
      setWallpaperError(err instanceof Error ? err.message : 'Could not process that image.');
    }
  };

  return (
    <section aria-labelledby="account-heading" className="mx-auto max-w-2xl space-y-5 pb-4">
      {/* Library overview header */}
      <div className="glass-panel rounded-3xl p-6">
        <div className="flex items-center gap-4">
          <div className="glass-icon-tile flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white">
            <User className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 id="account-heading" className="font-display text-2xl font-medium text-white">
              Account
            </h1>
            <p className="text-sm text-ink-muted">
              No sign-in enabled · Direct frontend &amp; backend access
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5">
          <div>
            <p className="font-mono text-2xl font-medium text-white tabular-nums">
              {songs.length}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">Tracks</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium text-white tabular-nums">
              {favoriteCount}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">Favorites</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium text-white tabular-nums">
              {totalPlays}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">Plays</p>
          </div>
        </div>
      </div>

      {/* Primary actions: Upload (moved here from sidebar) & Admin Console */}
      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={onGoToUpload}
          className="glass-panel group flex min-h-[100px] flex-col items-start justify-between rounded-3xl p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="glass-icon-tile flex h-11 w-11 items-center justify-center rounded-2xl text-white">
              <Upload className="h-5 w-5" aria-hidden="true" />
            </span>
            <ChevronRight
              className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
          <div className="mt-3">
            <p className="text-sm font-semibold text-white">Upload Track</p>
            <p className="text-xs text-ink-muted">FLAC, MP3, WAV &amp; poster</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToAdmin}
          className="glass-panel group flex min-h-[100px] flex-col items-start justify-between rounded-3xl p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="glass-icon-tile flex h-11 w-11 items-center justify-center rounded-2xl text-white">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <ChevronRight
              className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
          <div className="mt-3">
            <p className="text-sm font-semibold text-white">Admin Console</p>
            <p className="text-xs text-ink-muted">Songs, artists &amp; playlists</p>
          </div>
        </button>
      </div>

      {/* Pure Black Backdrop selector */}
      <div className="glass-panel space-y-4 rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="glass-icon-tile flex h-10 w-10 items-center justify-center rounded-2xl text-white">
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-white">Backdrop</h2>
              <p className="text-xs text-ink-muted">
                Pure black glass with soft poster color tint
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleCustomWallpaperPick}
              className="sr-only"
              aria-label="Upload custom wallpaper image"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="glass-pill inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-ink transition-colors hover:text-white"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Custom photo</span>
            </button>

            {customWallpaperUrl && (
              <button
                type="button"
                onClick={clearCustomWallpaper}
                aria-label="Remove custom wallpaper"
                className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border border-line bg-elevated/50 text-ink-muted transition-colors hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {wallpaperError && (
          <p role="alert" className="text-xs text-danger">
            {wallpaperError}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {BUILTIN_WALLPAPERS.map((item) => {
            const selected = wallpaper === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setWallpaper(item.id)}
                aria-pressed={selected}
                className={`group relative overflow-hidden rounded-2xl border text-left transition-all ${
                  selected
                    ? 'border-white ring-1 ring-white/40'
                    : 'border-line hover:border-white/30'
                }`}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  {item.src ? (
                    <img
                      src={item.src}
                      alt={`${item.label} wallpaper`}
                      className="h-full w-full object-cover opacity-75 transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full bg-black" />
                  )}
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-black shadow-sm"
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="bg-elevated/70 px-2.5 py-1.5 text-[11px] font-medium text-ink">
                  {item.label}
                </p>
              </button>
            );
          })}

          {customWallpaperUrl && (
            <button
              type="button"
              onClick={() => setWallpaper('custom')}
              aria-pressed={wallpaper === 'custom'}
              className={`group relative overflow-hidden rounded-2xl border text-left transition-all ${
                wallpaper === 'custom'
                  ? 'border-white ring-1 ring-white/40'
                  : 'border-line hover:border-white/30'
              }`}
            >
              <div className="relative aspect-video w-full overflow-hidden bg-black">
                <img
                  src={customWallpaperUrl}
                  alt="Custom uploaded wallpaper"
                  className="h-full w-full object-cover opacity-75 transition-transform duration-300 group-hover:scale-105"
                />
                {wallpaper === 'custom' && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-black shadow-sm"
                  >
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>
              <p className="bg-elevated/70 px-2.5 py-1.5 text-[11px] font-medium text-ink">
                Custom
              </p>
            </button>
          )}
        </div>
      </div>

      {/* Audio & Playback controls */}
      <div className="glass-panel space-y-4 rounded-3xl p-5">
        <div className="flex items-center gap-3">
          <span className="glass-icon-tile flex h-10 w-10 items-center justify-center rounded-2xl text-white">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-white">Playback</h2>
            <p className="text-xs text-ink-muted">Queue order and output level</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={player.toggleShuffle}
            aria-pressed={player.shuffle}
            className={`flex min-h-[44px] items-center justify-between rounded-2xl border px-4 text-xs font-medium transition-colors ${
              player.shuffle
                ? 'border-white/40 bg-white/12 text-white'
                : 'border-line bg-elevated/50 text-ink-muted hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2">
              <Shuffle className="h-4 w-4" aria-hidden="true" />
              Shuffle
            </span>
            <span>{player.shuffle ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={player.cycleRepeat}
            className={`flex min-h-[44px] items-center justify-between rounded-2xl border px-4 text-xs font-medium transition-colors ${
              player.repeat !== 'off'
                ? 'border-white/40 bg-white/12 text-white'
                : 'border-line bg-elevated/50 text-ink-muted hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2">
              {player.repeat === 'one' ? (
                <Repeat1 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Repeat className="h-4 w-4" aria-hidden="true" />
              )}
              Repeat
            </span>
            <span className="capitalize">{player.repeat}</span>
          </button>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <Volume2 className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          <div className="relative flex flex-1 items-center">
            <div className="pointer-events-none absolute inset-x-0 h-1 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full bg-white"
                style={{ width: `${player.isMuted ? 0 : player.volume * 100}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={player.isMuted ? 0 : player.volume}
              onChange={(e) => player.setVolume(Number(e.target.value))}
              aria-label="Master volume"
              className="pulse-range relative z-10 w-full"
            />
          </div>
          <span className="w-9 text-right font-mono text-xs text-ink-muted tabular-nums">
            {Math.round((player.isMuted ? 0 : player.volume) * 100)}%
          </span>
        </div>
      </div>

      {/* Shortcuts & storage status */}
      <div className="glass-panel divide-y divide-line rounded-3xl px-5">
        <button
          type="button"
          onClick={onGoToPlaylists}
          className="flex min-h-[60px] w-full items-center justify-between gap-3 py-3 text-left"
        >
          <div className="flex items-center gap-3">
            <span className="glass-icon-tile flex h-9 w-9 items-center justify-center rounded-xl text-white">
              <ListMusic className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium text-white">Playlists</p>
              <p className="text-xs text-ink-muted font-mono tabular-nums">
                {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onGoToLibrary}
          className="flex min-h-[60px] w-full items-center justify-between gap-3 py-3 text-left"
        >
          <div className="flex items-center gap-3">
            <span className="glass-icon-tile flex h-9 w-9 items-center justify-center rounded-xl text-white">
              <Heart className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium text-white">Favorites &amp; Library</p>
              <p className="text-xs text-ink-muted font-mono tabular-nums">
                {favoriteCount} liked · {songs.length} total
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
        </button>

        <div className="flex min-h-[60px] items-center gap-3 py-3">
          <span className="glass-icon-tile flex h-9 w-9 items-center justify-center rounded-xl text-white">
            <Database className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white">
              {dbMode === 'supabase' ? 'Supabase connected' : 'Local SQLite database'}
            </p>
            <p className="text-xs text-ink-muted">
              {dbMode === 'supabase'
                ? 'Reading and writing directly to your Supabase database.'
                : 'Ready to swap in your separate database anytime via server/db/supabase_schema.sql.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
