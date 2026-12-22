/**
 * Pure black backdrop layer with subtle ambient radial glow tinted by the
 * currently playing song's extracted dominant poster color behind liquid glass tiles.
 */

import React from 'react';
import { useTheme } from '../context/ThemeContext';
import type { WallpaperPreset } from '../types';

export interface WallpaperOption {
  id: Exclude<WallpaperPreset, 'custom'>;
  label: string;
  src: string | null;
}

export const BUILTIN_WALLPAPERS: WallpaperOption[] = [
  {
    id: 'none',
    label: 'Pure Black',
    src: null,
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    src: '/src/assets/images/wallpaper_obsidian_waves_1797794832850.jpg',
  },
  {
    id: 'peaks',
    label: 'Peaks',
    src: '/src/assets/images/wallpaper_midnight_peaks_1797794833548.jpg',
  },
  {
    id: 'ember',
    label: 'Ember',
    src: '/src/assets/images/wallpaper_velvet_ember_1797794834190.jpg',
  },
];

function hexToRgb(hex?: string | null): { r: number; g: number; b: number } | null {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

interface WallpaperLayerProps {
  /** Extracted dominant hex color from the currently playing track's poster artwork. */
  ambientColor?: string | null;
  /** Optional custom radial wash (used by the expanded player). */
  tintOverlay?: string;
}

export function WallpaperLayer({ ambientColor, tintOverlay }: WallpaperLayerProps) {
  const { wallpaper, customWallpaperUrl } = useTheme();

  const activeSrc =
    wallpaper === 'custom'
      ? customWallpaperUrl
      : BUILTIN_WALLPAPERS.find((w) => w.id === wallpaper)?.src ?? null;

  const rgb = hexToRgb(ambientColor);
  const glowA = rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.24)` : 'rgba(255, 255, 255, 0.035)';
  const glowB = rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.14)` : 'rgba(255, 255, 255, 0.02)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-black"
    >
      {activeSrc && (
        <img
          src={activeSrc}
          alt=""
          className="h-full w-full object-cover object-center opacity-55 transition-opacity duration-500"
        />
      )}

      {/* Heavy dark scrim keeps black glass crisp even with custom wallpapers */}
      {activeSrc && (
        <div
          className={`absolute inset-0 ${
            wallpaper === 'custom' ? 'bg-black/72' : 'bg-black/62'
          }`}
        />
      )}

      {/* Subtle extracted poster color ambience drifting behind the black glass tiles */}
      <div
        className="absolute inset-0 transition-all duration-700 ease-out"
        style={{
          backgroundImage: `radial-gradient(62% 52% at 18% 12%, ${glowA} 0%, transparent 68%), radial-gradient(56% 48% at 84% 86%, ${glowB} 0%, transparent 72%)`,
        }}
      />

      {tintOverlay && (
        <div className="absolute inset-0" style={{ backgroundImage: tintOverlay }} />
      )}
    </div>
  );
}
