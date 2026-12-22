/**
 * Pure Black Liquid Glass backdrop & optional dark wallpaper manager.
 * Theme is permanently locked to pure #000000 dark mode per Cadence design.
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { AccentPreset, ThemeMode, WallpaperPreset } from '../types';

const WALLPAPER_KEY = 'cadence-wallpaper';
const CUSTOM_WALLPAPER_KEY = 'cadence-custom-wallpaper';

const VALID_WALLPAPERS: WallpaperPreset[] = ['none', 'obsidian', 'peaks', 'ember', 'custom'];

interface ThemeContextValue {
  theme: ThemeMode;
  accent: AccentPreset;
  wallpaper: WallpaperPreset;
  customWallpaperUrl: string | null;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  setAccent: (accent: AccentPreset) => void;
  setWallpaper: (preset: WallpaperPreset) => void;
  setCustomWallpaper: (dataUrl: string) => { ok: boolean; error?: string };
  clearCustomWallpaper: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialCustomWallpaper(): string | null {
  try {
    const saved = localStorage.getItem(CUSTOM_WALLPAPER_KEY);
    if (saved && saved.startsWith('data:image/')) return saved;
  } catch {
    // Ignore storage access errors.
  }
  return null;
}

function readInitialWallpaper(hasCustom: boolean): WallpaperPreset {
  try {
    const saved = localStorage.getItem(WALLPAPER_KEY) as WallpaperPreset | null;
    if (saved && VALID_WALLPAPERS.includes(saved)) {
      if (saved === 'custom' && !hasCustom) return 'none';
      return saved;
    }
  } catch {
    // Ignore storage access errors.
  }
  // Default strictly to pure black so the extracted poster color tint shines behind glass tiles.
  return 'none';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(
    readInitialCustomWallpaper
  );
  const [wallpaper, setWallpaperState] = useState<WallpaperPreset>(() =>
    readInitialWallpaper(Boolean(readInitialCustomWallpaper()))
  );

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('dark');
    root.setAttribute('data-accent', 'pearl');
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(WALLPAPER_KEY, wallpaper);
    } catch {
      // Ignore storage quota restrictions.
    }
  }, [wallpaper]);

  const setWallpaper = (preset: WallpaperPreset) => {
    if (preset === 'custom' && !customWallpaperUrl) return;
    setWallpaperState(preset);
  };

  const setCustomWallpaper = (dataUrl: string): { ok: boolean; error?: string } => {
    try {
      localStorage.setItem(CUSTOM_WALLPAPER_KEY, dataUrl);
      setCustomWallpaperUrl(dataUrl);
      setWallpaperState('custom');
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Image is too large to save locally. Try a smaller photo.',
      };
    }
  };

  const clearCustomWallpaper = () => {
    try {
      localStorage.removeItem(CUSTOM_WALLPAPER_KEY);
    } catch {
      // Ignore storage errors.
    }
    setCustomWallpaperUrl(null);
    if (wallpaper === 'custom') {
      setWallpaperState('none');
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: 'dark',
        accent: 'pearl',
        wallpaper,
        customWallpaperUrl,
        toggleTheme: () => undefined,
        setTheme: () => undefined,
        setAccent: () => undefined,
        setWallpaper,
        setCustomWallpaper,
        clearCustomWallpaper,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
