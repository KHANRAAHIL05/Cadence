/**
 * Root application component for Cadence.
 * Opens directly into the pure black liquid-glass listening room without a sign-in gate,
 * while keeping the backend API ready for your custom database setup.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { fetchHomeFeed } from './api/home.api';
import { fetchSongs } from './api/songs.api';
import { addSongToPlaylist, fetchPlaylists } from './api/playlists.api';
import { likeSong, unlikeSong } from './api/likes.api';
import { recordPlay } from './api/history.api';
import { adminDeleteSong } from './api/admin.api';
import { ApiError, apiFetch } from './api/client';
import type { AppView, HomeFeed, PlaylistSummary, Song } from './types';
import { usePlayer } from './features/player/usePlayer';
import { useIdleFreeze } from './features/player/useIdleFreeze';
import { FrostOverlay } from './features/player/FrostOverlay';
import { DesktopLayout } from './layouts/DesktopLayout';
import { MobileLayout } from './layouts/MobileLayout';
import { HomePage } from './features/home/HomePage';
import { SearchPage } from './features/search/SearchPage';
import { LibraryGrid } from './features/library/LibraryGrid';
import { PlaylistsPage } from './features/playlists/PlaylistsPage';
import { UploadForm } from './features/upload/UploadForm';
import { AccountPage } from './features/account/AccountPage';
import { AdminPage } from './features/admin/AdminPage';

function useIsMobile(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < breakpoint : false
  );

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = () => setIsMobile(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, [breakpoint]);

  return isMobile;
}

export default function App() {
  const isMobile = useIsMobile(768);
  const [activeView, setActiveView] = useState<AppView>('home');
  const [dbMode, setDbMode] = useState<'supabase' | 'sqlite'>('sqlite');
  const { isFrozen, triggerFreeze } = useIdleFreeze({
    active: true,
    idleMs: 10000,
  });

  const [homeFeed, setHomeFeed] = useState<HomeFeed | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchRefreshSignal, setSearchRefreshSignal] = useState(0);

  const refreshHomeAndLibrary = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setErrorMessage(null);
    try {
      const [statusRes, feed, allSongs, allPlaylists] = await Promise.all([
        apiFetch<{ dbMode: 'supabase' | 'sqlite' }>('/api/status').catch(() => ({
          dbMode: 'sqlite' as const,
        })),
        fetchHomeFeed(),
        fetchSongs(),
        fetchPlaylists(),
      ]);
      setDbMode(statusRes.dbMode);
      setHomeFeed(feed);
      setSongs(allSongs);
      setPlaylists(allPlaylists);
      return allSongs;
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Unable to load your Cadence library.'
      );
      return [];
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  const handleSongPlayed = useCallback(async (song: Song) => {
    try {
      await recordPlay(song.id);
      const feed = await fetchHomeFeed();
      setHomeFeed(feed);
    } catch {
      // Non-blocking: audio continues even if history update fails transiently.
    }
  }, []);

  const player = usePlayer({ onSongPlayed: handleSongPlayed });

  useEffect(() => {
    refreshHomeAndLibrary(true).then((loadedSongs) => {
      if (loadedSongs.length > 0) {
        const featuredFirst = [
          ...loadedSongs.filter((s) => s.isFeatured),
          ...loadedSongs.filter((s) => !s.isFeatured),
        ];
        player.setDefaultQueue(featuredFirst);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleToggleLike = useCallback(
    async (song: Song) => {
      try {
        const updated = song.isLiked
          ? await unlikeSong(song.id)
          : await likeSong(song.id);

        setSongs((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        setHomeFeed((prev) => {
          if (!prev) return prev;
          const patch = (list: Song[]) => list.map((s) => (s.id === updated.id ? updated : s));
          return {
            ...prev,
            featured: prev.featured?.id === updated.id ? updated : prev.featured,
            recentlyPlayed: patch(prev.recentlyPlayed),
            newUploads: patch(prev.newUploads),
            trending: patch(prev.trending),
          };
        });
        player.syncSong(updated);
        setSearchRefreshSignal((n) => n + 1);
      } catch (err) {
        setErrorMessage(
          err instanceof ApiError ? err.message : 'Could not update favorite status.'
        );
      }
    },
    [player]
  );

  const handleDeleteSong = useCallback(
    async (song: Song) => {
      try {
        await adminDeleteSong(song.id);
        player.removeSongFromQueue(song.id);
        await refreshHomeAndLibrary(false);
        setSearchRefreshSignal((n) => n + 1);
        setNotice(`Deleted "${song.title}".`);
      } catch (err) {
        setErrorMessage(err instanceof ApiError ? err.message : 'Could not delete song.');
      }
    },
    [player, refreshHomeAndLibrary]
  );

  const handleAddSongToPlaylist = useCallback(
    async (playlistId: number, songId: number) => {
      try {
        const updated = await addSongToPlaylist(playlistId, songId);
        const list = await fetchPlaylists();
        setPlaylists(list);
        setNotice(`Added to "${updated.name}".`);
      } catch (err) {
        setErrorMessage(
          err instanceof ApiError ? err.message : 'Could not add song to playlist.'
        );
      }
    },
    []
  );

  const handleUploaded = useCallback(
    async (created: Song) => {
      const updatedSongs = await refreshHomeAndLibrary(false);
      player.setDefaultQueue(updatedSongs);
      setSearchRefreshSignal((n) => n + 1);
      setNotice(`Added "${created.title}" to your library.`);
    },
    [player, refreshHomeAndLibrary]
  );

  const handlePlaylistsChanged = useCallback(async () => {
    try {
      const list = await fetchPlaylists();
      setPlaylists(list);
    } catch {
      // Handled inline within PlaylistsPage.
    }
  }, []);

  const renderMainContent = () => (
    <div className="space-y-4">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {player.audioError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-ink"
        >
          <span>{player.audioError}</span>
          <button
            type="button"
            onClick={player.clearError}
            className="text-xs font-medium text-white underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white"
        >
          {notice}
        </div>
      )}

      {activeView === 'home' && (
        <HomePage
          homeFeed={homeFeed}
          songs={songs}
          loading={loading}
          isMobile={isMobile}
          currentSongId={player.currentSong?.id ?? null}
          isPlaying={player.isPlaying}
          onPlay={(song, queue) => player.playSong(song, queue)}
          onToggleLike={handleToggleLike}
          onGoToUpload={() => setActiveView('upload')}
        />
      )}

      {activeView === 'search' && (
        <SearchPage
          currentSongId={player.currentSong?.id ?? null}
          isPlaying={player.isPlaying}
          onPlay={(song, queue) => player.playSong(song, queue)}
          onToggleLike={handleToggleLike}
          refreshSignal={searchRefreshSignal}
        />
      )}

      {activeView === 'library' && (
        <LibraryGrid
          songs={songs}
          loading={loading}
          currentSongId={player.currentSong?.id ?? null}
          isPlaying={player.isPlaying}
          playlists={playlists}
          onPlay={(song, queue) => player.playSong(song, queue)}
          onToggleLike={handleToggleLike}
          onDeleteSong={handleDeleteSong}
          onAddSongToPlaylist={handleAddSongToPlaylist}
          onGoToUpload={() => setActiveView('upload')}
        />
      )}

      {activeView === 'playlists' && (
        <PlaylistsPage
          playlists={playlists}
          songs={songs}
          currentSongId={player.currentSong?.id ?? null}
          onPlaylistsChanged={handlePlaylistsChanged}
          onPlayQueue={(song, queue) => player.playSong(song, queue)}
        />
      )}

      {activeView === 'upload' && <UploadForm onUploaded={handleUploaded} />}

      {activeView === 'account' && (
        <AccountPage
          dbMode={dbMode}
          songs={songs}
          playlists={playlists}
          player={player}
          onGoToUpload={() => setActiveView('upload')}
          onGoToAdmin={() => setActiveView('admin')}
          onGoToPlaylists={() => setActiveView('playlists')}
          onGoToLibrary={() => setActiveView('library')}
        />
      )}

      {activeView === 'admin' && (
        <AdminPage
          dbMode={dbMode}
          onGoToUpload={() => setActiveView('upload')}
          onPlaySong={(song, queue) => player.playSong(song, queue)}
          onLibraryChanged={async () => {
            const loaded = await refreshHomeAndLibrary(false);
            player.setDefaultQueue(loaded);
            setSearchRefreshSignal((n) => n + 1);
          }}
        />
      )}
    </div>
  );

  return (
    <>
      <audio ref={player.audioRef} preload="metadata" crossOrigin="anonymous" />

      {isMobile ? (
        <MobileLayout
          activeView={activeView}
          onSelectView={setActiveView}
          player={player}
          onToggleLike={handleToggleLike}
          onTriggerFreeze={triggerFreeze}
        >
          {renderMainContent()}
        </MobileLayout>
      ) : (
        <DesktopLayout
          activeView={activeView}
          onSelectView={setActiveView}
          player={player}
          onToggleLike={handleToggleLike}
          onTriggerFreeze={triggerFreeze}
        >
          {renderMainContent()}
        </DesktopLayout>
      )}

      <FrostOverlay active={isFrozen} />
    </>
  );
}
