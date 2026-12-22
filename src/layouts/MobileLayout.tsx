/**
 * Mobile layout shell (below 768px) with uncluttered Liquid Glass navigation:
 * - Compact Header with Cadence wordmark and single crisp Search icon button on top right
 * - Floating frosted MiniPlayer directly above the bottom dock
 * - Clean 3-tab Liquid Glass bottom bar: Home, Library, Account
 * - Ambient radial tint behind black glass tiles driven by the playing track's poster color
 */

import React, { useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { Home, Library, User } from 'lucide-react';
import type { AppView, Song } from '../types';
import type { PlayerController } from '../features/player/usePlayer';
import { Header } from '../components/Header';
import { WallpaperLayer } from '../components/WallpaperLayer';
import { MiniPlayer } from '../features/player/MiniPlayer';
import { FullPlayerSheet } from '../features/player/FullPlayerSheet';

interface MobileLayoutProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  player: PlayerController;
  onToggleLike: (song: Song) => void;
  onTriggerFreeze?: () => void;
  children: React.ReactNode;
}

type DockTabId = 'home' | 'library' | 'account';

const DOCK_TABS: Array<{
  id: DockTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'account', label: 'Account', icon: User },
];

const DROPLET_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.85,
};

function resolveActiveDockTab(activeView: AppView): DockTabId | null {
  if (activeView === 'search') return null;
  if (activeView === 'library' || activeView === 'playlists') return 'library';
  if (activeView === 'account' || activeView === 'upload' || activeView === 'admin') {
    return 'account';
  }
  return 'home';
}

export function MobileLayout({
  activeView,
  onSelectView,
  player,
  onToggleLike,
  onTriggerFreeze,
  children,
}: MobileLayoutProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const activeTab = resolveActiveDockTab(activeView);

  return (
    <div className="pulse-backdrop relative flex h-[100dvh] flex-col overflow-hidden text-ink">
      <WallpaperLayer ambientColor={player.currentSong?.dominantColor} />
      <div className="relative z-10 flex shrink-0 flex-col">
        <Header
          compact
          onOpenSearch={() => onSelectView('search')}
          searchActive={activeView === 'search'}
        />
      </div>

      <main className="pulse-scroll relative z-10 min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-44">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-40 bg-gradient-to-t from-black via-black/65 to-transparent"
      />

      {/* Floating bottom stack: MiniPlayer + spacious 3-tab Liquid Glass dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto">
          <MiniPlayer player={player} onExpand={() => setSheetOpen(true)} />
        </div>

        <LayoutGroup id="mobile-liquid-dock">
          <nav
            aria-label="Mobile navigation"
            className="glass-dock pointer-events-auto relative grid h-[62px] grid-cols-3 items-center gap-1 rounded-full p-1.5"
          >
            {DOCK_TABS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;

              return (
                <motion.button
                  key={id}
                  type="button"
                  onClick={() => onSelectView(id)}
                  aria-label={label}
                  aria-current={isActive ? 'page' : undefined}
                  whileTap={{ scale: 0.94 }}
                  transition={{ duration: 0.12 }}
                  className={`relative z-10 flex h-full min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full select-none transition-colors duration-200 ${
                    isActive ? 'text-black' : 'text-ink-muted hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobile-dock-active-droplet"
                      aria-hidden="true"
                      transition={DROPLET_SPRING}
                      className="absolute inset-0 -z-10 rounded-full bg-white shadow-[0_6px_20px_-4px_rgba(0,0,0,0.55)]"
                    />
                  )}

                  <motion.span
                    animate={{
                      scale: isActive ? 1.06 : 1,
                      y: isActive ? -0.5 : 0,
                    }}
                    transition={DROPLET_SPRING}
                    className="flex items-center justify-center"
                  >
                    <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                  </motion.span>
                  <span
                    className={`text-[11px] font-medium leading-none ${
                      isActive ? 'opacity-100' : 'opacity-85'
                    }`}
                  >
                    {label}
                  </span>
                </motion.button>
              );
            })}
          </nav>
        </LayoutGroup>
      </div>

      <FullPlayerSheet
        open={sheetOpen}
        player={player}
        onClose={() => setSheetOpen(false)}
        onToggleLike={onToggleLike}
        onTriggerFreeze={onTriggerFreeze}
      />
    </div>
  );
}
