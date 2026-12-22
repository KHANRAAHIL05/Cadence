/**
 * Admin Console for Cadence — single-elevation pure black liquid glass dashboard
 * for managing Songs, Artists, Users, Admins, and Playlists.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ListMusic,
  Mic2,
  Music,
  Pencil,
  Play,
  Search,
  Shield,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  adminDeleteArtist,
  adminDeletePlaylist,
  adminDeleteSong,
  adminDeleteUser,
  adminUpdateArtist,
  adminUpdateSong,
  fetchAdminOverview,
} from '../../api/admin.api';
import { ApiError } from '../../api/client';
import { PosterArt } from '../../components/PosterArt';
import { formatTime } from '../../utils/format';
import type { AdminArtist, AdminOverview, Song } from '../../types';

type AdminTab = 'songs' | 'artists' | 'users' | 'admins' | 'playlists';

interface AdminPageProps {
  dbMode?: 'supabase' | 'sqlite';
  onGoToUpload: () => void;
  onPlaySong: (song: Song, queue: Song[]) => void;
  onLibraryChanged: () => Promise<void>;
}

export function AdminPage({
  dbMode = 'sqlite',
  onGoToUpload,
  onPlaySong,
  onLibraryChanged,
}: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>('songs');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingArtistId, setEditingArtistId] = useState<number | null>(null);
  const [editingArtistName, setEditingArtistName] = useState('');
  const [artistDeleteTarget, setArtistDeleteTarget] = useState<AdminArtist | null>(null);

  const [editingSongId, setEditingSongId] = useState<number | null>(null);
  const [editingSongTitle, setEditingSongTitle] = useState('');
  const [editingSongArtist, setEditingSongArtist] = useState('');
  const [editingSongAlbum, setEditingSongAlbum] = useState('');
  const [editingSongGenre, setEditingSongGenre] = useState('');

  const loadOverview = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load admin overview.');
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(true);
  }, [loadOverview]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [notice]);

  const q = query.trim().toLowerCase();

  const filteredSongs = useMemo(() => {
    const list = overview?.songs || [];
    if (!q) return list;
    return list.filter((s) =>
      `${s.title} ${s.artist} ${s.album} ${s.genre}`.toLowerCase().includes(q)
    );
  }, [overview, q]);

  const filteredArtists = useMemo(() => {
    const list = overview?.artists || [];
    if (!q) return list;
    return list.filter((a) => `${a.name} ${a.email || ''} ${a.bio}`.toLowerCase().includes(q));
  }, [overview, q]);

  const filteredUsers = useMemo(() => {
    const list = overview?.users || [];
    if (!q) return list;
    return list.filter((u) =>
      `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q)
    );
  }, [overview, q]);

  const filteredAdmins = useMemo(() => {
    const list = overview?.admins || [];
    if (!q) return list;
    return list.filter((a) =>
      `${a.firstName} ${a.lastName} ${a.email}`.toLowerCase().includes(q)
    );
  }, [overview, q]);

  const filteredPlaylists = useMemo(() => {
    const list = overview?.playlists || [];
    if (!q) return list;
    return list.filter((p) =>
      `${p.name} ${p.description} ${p.ownerType || ''}`.toLowerCase().includes(q)
    );
  }, [overview, q]);

  const handleToggleFeatured = async (song: Song) => {
    try {
      await adminUpdateSong(song.id, { isFeatured: !song.isFeatured });
      await Promise.all([loadOverview(false), onLibraryChanged()]);
      setNotice(!song.isFeatured ? `Marked "${song.title}" as featured.` : `Removed featured flag.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update track.');
    }
  };

  const handleSaveSong = async (songId: number) => {
    if (!editingSongTitle.trim() || !editingSongArtist.trim()) {
      setError('Song title and artist cannot be empty.');
      return;
    }
    try {
      await adminUpdateSong(songId, {
        title: editingSongTitle.trim(),
        artist: editingSongArtist.trim(),
        album: editingSongAlbum.trim(),
        genre: editingSongGenre.trim(),
      });
      setEditingSongId(null);
      await Promise.all([loadOverview(false), onLibraryChanged()]);
      setNotice('Track details saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save track.');
    }
  };

  const handleDeleteSong = async (song: Song) => {
    try {
      await adminDeleteSong(song.id);
      await Promise.all([loadOverview(false), onLibraryChanged()]);
      setNotice(`Deleted "${song.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete track.');
    }
  };

  const handleSaveArtist = async (artistId: number) => {
    if (!editingArtistName.trim()) {
      setError('Artist name cannot be empty.');
      return;
    }
    try {
      await adminUpdateArtist(artistId, { name: editingArtistName.trim() });
      setEditingArtistId(null);
      await Promise.all([loadOverview(false), onLibraryChanged()]);
      setNotice('Artist renamed across all tracks.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not rename artist.');
    }
  };

  const handleConfirmDeleteArtist = async (artist: AdminArtist, deleteSongs: boolean) => {
    try {
      const res = await adminDeleteArtist(artist.id, deleteSongs);
      setArtistDeleteTarget(null);
      await Promise.all([loadOverview(false), onLibraryChanged()]);
      setNotice(
        deleteSongs
          ? `Removed "${artist.name}" and ${res.deletedSongs} track(s).`
          : `Removed artist "${artist.name}".`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove artist.');
    }
  };

  const handleDeleteUser = async (id: number, label: string) => {
    try {
      await adminDeleteUser(id);
      await loadOverview(false);
      setNotice(`Removed user "${label}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove user.');
    }
  };

  const handleDeletePlaylist = async (id: number, name: string) => {
    try {
      await adminDeletePlaylist(id);
      await Promise.all([loadOverview(false), onLibraryChanged()]);
      setNotice(`Deleted playlist "${name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete playlist.');
    }
  };

  const counts = overview?.counts || {
    songs: 0,
    artists: 0,
    users: 0,
    admins: 0,
    playlists: 0,
    totalPlays: 0,
  };

  return (
    <section aria-labelledby="admin-heading" className="space-y-5 pb-6">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
        <div>
          <h1 id="admin-heading" className="font-display text-2xl font-semibold text-white">
            Admin Console
          </h1>
          <p className="mt-1 text-xs text-ink-muted">
            Separate tables for Users, Artists, and Admins ·{' '}
            {dbMode === 'supabase' ? 'Supabase connected' : 'Local SQLite fallback'}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToUpload}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-4 text-xs font-semibold text-black transition-transform hover:bg-white/90 active:scale-[0.98]"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Upload Track</span>
        </button>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Songs', value: counts.songs, icon: Music },
          { label: 'Artists', value: counts.artists, icon: Mic2 },
          { label: 'Users', value: counts.users, icon: Users },
          { label: 'Admins', value: counts.admins, icon: Shield },
          { label: 'Playlists', value: counts.playlists, icon: ListMusic },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="glass-panel rounded-2xl p-4">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-xs font-medium">{label}</span>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
              {value}
            </p>
          </div>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-danger/35 bg-danger-soft px-4 py-3 text-xs text-danger"
        >
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs text-white"
        >
          {notice}
        </div>
      )}

      {/* Segmented tabs + search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Admin sections"
          className="glass-panel no-scrollbar flex w-full gap-1 overflow-x-auto rounded-2xl p-1 sm:w-auto"
        >
          {(
            [
              { id: 'songs', label: 'Songs', count: counts.songs },
              { id: 'artists', label: 'Artists', count: counts.artists },
              { id: 'users', label: 'Users', count: counts.users },
              { id: 'admins', label: 'Admins', count: counts.admins },
              { id: 'playlists', label: 'Playlists', count: counts.playlists },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(item.id);
                  setArtistDeleteTarget(null);
                  setEditingArtistId(null);
                  setEditingSongId(null);
                }}
                className={`flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? 'bg-white text-black' : 'text-ink-muted hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                <span className="font-mono text-[11px] opacity-70 tabular-nums">{item.count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-60">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Filter ${tab}…`}
            className="min-h-[40px] w-full rounded-2xl border border-line bg-black/60 py-2 pr-3 pl-9 text-xs text-ink placeholder:text-ink-muted/60 focus:border-white/35 focus:outline-none"
          />
        </div>
      </div>

      {/* Main container */}
      <div className="glass-panel overflow-hidden rounded-3xl">
        {loading ? (
          <div className="px-6 py-14 text-center text-sm text-ink-muted">Loading catalog…</div>
        ) : tab === 'songs' ? (
          filteredSongs.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-white">No songs found</p>
              <p className="mt-1 text-xs text-ink-muted">
                Upload tracks from Account or Artist Studio to populate the library.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {filteredSongs.map((song) => {
                const isEditing = editingSongId === song.id;
                return (
                  <div
                    key={song.id}
                    className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.03] sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <PosterArt
                        src={song.posterUrl}
                        alt={song.title}
                        dominantColor={song.dominantColor}
                        className="h-11 w-11 shrink-0 rounded-xl border border-line"
                      />

                      {isEditing ? (
                        <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            value={editingSongTitle}
                            onChange={(e) => setEditingSongTitle(e.target.value)}
                            placeholder="Title"
                            className="min-h-[34px] rounded-xl border border-line bg-black/65 px-2.5 text-xs text-white"
                          />
                          <input
                            value={editingSongArtist}
                            onChange={(e) => setEditingSongArtist(e.target.value)}
                            placeholder="Artist"
                            className="min-h-[34px] rounded-xl border border-line bg-black/65 px-2.5 text-xs text-white"
                          />
                          <input
                            value={editingSongAlbum}
                            onChange={(e) => setEditingSongAlbum(e.target.value)}
                            placeholder="Album"
                            className="min-h-[34px] rounded-xl border border-line bg-black/65 px-2.5 text-xs text-white"
                          />
                          <input
                            value={editingSongGenre}
                            onChange={(e) => setEditingSongGenre(e.target.value)}
                            placeholder="Genre"
                            className="min-h-[34px] rounded-xl border border-line bg-black/65 px-2.5 text-xs text-white"
                          />
                        </div>
                      ) : (
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-white">{song.title}</p>
                          <p className="truncate text-xs text-ink-muted">
                            {song.artist}
                            {song.album ? ` · ${song.album}` : ''}
                            {song.genre ? ` · ${song.genre}` : ''}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-1.5 sm:shrink-0">
                      {!isEditing && (
                        <span className="mr-2 font-mono text-xs text-ink-muted tabular-nums">
                          {formatTime(song.durationSeconds)} · {song.playCount} plays
                        </span>
                      )}

                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveSong(song.id)}
                            aria-label="Save track edits"
                            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSongId(null)}
                            aria-label="Cancel track edits"
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:text-white"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onPlaySong(song, filteredSongs)}
                            aria-label={`Play ${song.title}`}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:text-white"
                          >
                            <Play className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(song)}
                            aria-label={
                              song.isFeatured ? `Unfeature ${song.title}` : `Feature ${song.title}`
                            }
                            className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                              song.isFeatured
                                ? 'border-white/40 bg-white/15 text-white'
                                : 'border-line text-ink-muted hover:text-white'
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${song.isFeatured ? 'fill-current' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSongId(song.id);
                              setEditingSongTitle(song.title);
                              setEditingSongArtist(song.artist);
                              setEditingSongAlbum(song.album);
                              setEditingSongGenre(song.genre);
                            }}
                            aria-label={`Edit ${song.title}`}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSong(song)}
                            aria-label={`Delete ${song.title}`}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:border-danger/40 hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : tab === 'artists' ? (
          filteredArtists.length === 0 ? (
            <div className="px-6 py-14 text-center text-sm text-ink-muted">No artists yet.</div>
          ) : (
            <div className="divide-y divide-line">
              {filteredArtists.map((artist) => {
                const isEditing = editingArtistId === artist.id;
                const confirmingDelete = artistDeleteTarget?.id === artist.id;
                return (
                  <div key={artist.id} className="space-y-3 px-4 py-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <input
                            value={editingArtistName}
                            onChange={(e) => setEditingArtistName(e.target.value)}
                            className="min-h-[36px] w-full max-w-xs rounded-xl border border-line bg-black/65 px-3 text-sm text-white"
                          />
                        ) : (
                          <>
                            <p className="truncate text-sm font-medium text-white">
                              {artist.name}
                              {artist.email ? (
                                <span className="ml-2 text-xs font-normal text-ink-muted">
                                  ({artist.email})
                                </span>
                              ) : null}
                            </p>
                            <p className="font-mono text-xs text-ink-muted tabular-nums">
                              {artist.songCount} {artist.songCount === 1 ? 'track' : 'tracks'} ·{' '}
                              {artist.totalPlays} plays
                            </p>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveArtist(artist.id)}
                              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black"
                              aria-label="Save artist name"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingArtistId(null)}
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:text-white"
                              aria-label="Cancel rename"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingArtistId(artist.id);
                                setEditingArtistName(artist.name);
                                setArtistDeleteTarget(null);
                              }}
                              aria-label={`Rename ${artist.name}`}
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:text-white"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setArtistDeleteTarget(confirmingDelete ? null : artist)
                              }
                              aria-label={`Remove ${artist.name}`}
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:border-danger/40 hover:text-danger"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {confirmingDelete && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs">
                        <span className="text-white">
                          Remove <strong>{artist.name}</strong>?
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmDeleteArtist(artist, false)}
                            className="rounded-full border border-white/20 px-3 py-1 font-medium text-white hover:bg-white/10"
                          >
                            Artist only
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmDeleteArtist(artist, true)}
                            className="rounded-full bg-danger px-3 py-1 font-semibold text-black hover:opacity-90"
                          >
                            Artist + {artist.songCount} track(s)
                          </button>
                          <button
                            type="button"
                            onClick={() => setArtistDeleteTarget(null)}
                            className="px-2 py-1 text-ink-muted hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : tab === 'users' ? (
          filteredUsers.length === 0 ? (
            <div className="px-6 py-14 text-center text-sm text-ink-muted">No users yet.</div>
          ) : (
            <div className="divide-y divide-line">
              {filteredUsers.map((u) => {
                const fullName = `${u.firstName} ${u.lastName}`.trim() || 'Listener';
                return (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{fullName}</p>
                      <p className="truncate text-xs text-ink-muted">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-ink-muted tabular-nums">
                        {u.playCount || 0} plays
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(u.id, fullName)}
                        aria-label={`Remove user ${fullName}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:border-danger/40 hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : tab === 'admins' ? (
          filteredAdmins.length === 0 ? (
            <div className="px-6 py-14 text-center text-sm text-ink-muted">No admins yet.</div>
          ) : (
            <div className="divide-y divide-line">
              {filteredAdmins.map((a) => {
                const fullName = `${a.firstName} ${a.lastName}`.trim() || 'Admin';
                return (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{fullName}</p>
                      <p className="truncate text-xs text-ink-muted">{a.email}</p>
                    </div>
                    <span className="text-xs text-ink-muted">Protected</span>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredPlaylists.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-ink-muted">No playlists yet.</div>
        ) : (
          <div className="divide-y divide-line">
            {filteredPlaylists.map((playlist) => (
              <div
                key={playlist.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{playlist.name}</p>
                  <p className="truncate text-xs text-ink-muted">
                    {playlist.songCount} {playlist.songCount === 1 ? 'track' : 'tracks'}
                    {playlist.ownerType ? ` · ${playlist.ownerType}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePlaylist(playlist.id, playlist.name)}
                  aria-label={`Delete playlist ${playlist.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:border-danger/40 hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
