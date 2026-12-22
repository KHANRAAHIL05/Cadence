/**
 * Desktop layout shell (768px and wider) with pure black Liquid Glass panels.
 * Upload is intentionally housed inside Account (not in the left sidebar).
 * Ambient radial tint behind the glass panels reflects the playing track's poster color.
 */

import React, { useState } from 'react';
import { Home, Library, ListMusic, Search, Shield, User } from 'lucide-react';
import type { AppView, Song } from '../types';
import type { PlayerController } from '../features/player/usePlayer';
import { Header } from '../components/Header';
import { WallpaperLayer } from '../components/WallpaperLayer';
import { NowPlaying } from '../features/player/NowPlaying';
import { PlayerBar } from '../features/player/PlayerBar';
import { ExpandedPlayerModal } from '../features/player/ExpandedPlayerModal';

interface DesktopLayoutProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  player: PlayerController;
  onToggleLike: (song: Song) => void;
  onTriggerFreeze?: () => void;
  children: React.ReactNode;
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
  { id: 'account', label: 'Account', icon: User },
  { id: 'admin', label: 'Admin', icon: Shield },
];

export function DesktopLayout({
  activeView,
  onSelectView,
  player,
  onToggleLike,
  onTriggerFreeze,
  children,
}: DesktopLayoutProps) {
  const [expandedOpen, setExpandedOpen] = useState(false);

  return (
    <div className="pulse-backdrop relative flex h-screen flex-col overflow-hidden text-ink">
      <WallpaperLayer ambientColor={player.currentSong?.dominantColor} />
      <div className="relative z-10 flex h-full flex-col overflow-hidden">
        <Header
          onOpenAccount={() => onSelectView('account')}
          accountActive={activeView === 'account' || activeView === 'upload'}
        />

        <div className="flex min-h-0 flex-1 gap-4 overflow-hidden px-4 pb-3">
          {/* Left floating Liquid Glass sidebar (Upload lives inside Account) */}
          <nav
            aria-label="Primary navigation"
            className="glass-panel flex w-[204px] shrink-0 flex-col rounded-3xl p-3 xl:w-[220px]"
          >
            <ul className="space-y-1">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active =
                  activeView === id || (id === 'account' && activeView === 'upload');
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onSelectView(id)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-[42px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-medium transition-all whitespace-nowrap ${
                        active
                          ? 'bg-white text-black shadow-sm'
                          : 'text-ink-muted hover:bg-white/[0.06] hover:text-white'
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
              <p className="font-medium text-white">Shortcuts</p>
              <p className="mt-1 leading-relaxed">
                Space plays or pauses. Arrow keys seek and adjust volume.
              </p>
            </div>
          </nav>

          {/* Center main viewport */}
          <main className="pulse-scroll min-w-0 flex-1 overflow-y-auto px-2 py-1">
            <div className="mx-auto max-w-4xl pb-6">{children}</div>
          </main>

          {/* Right floating Now Playing glass panel */}
          <NowPlaying
            currentSong={player.currentSong}
            queue={player.queue}
            isPlaying={player.isPlaying}
            analyser={player.analyserNode}
            onPlaySong={(song) => player.playSong(song, player.queue)}
            onToggleLike={onToggleLike}
          />
        </div>

        {/* Floating bottom Liquid Glass player dock */}
        <div className="shrink-0 px-4 pb-3">
          <PlayerBar
            player={player}
            onToggleLike={onToggleLike}
            onExpand={() => setExpandedOpen(true)}
          />
        </div>
      </div>

      <ExpandedPlayerModal
        open={expandedOpen}
        player={player}
        activeView={activeView}
        onSelectView={onSelectView}
        onClose={() => setExpandedOpen(false)}
        onToggleLike={onToggleLike}
        onTriggerFreeze={onTriggerFreeze}
      />
    </div>
  );
}
