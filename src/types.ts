/**
 * Shared TypeScript domain models matching the Cadence Express API responses.
 */

export type AccountRole = 'user' | 'artist' | 'admin';

export interface AuthUser {
  id: number;
  firstName: string;
  lastName: string;
  artistName?: string;
  bio?: string;
  email: string;
  role: AccountRole;
  rememberMe?: boolean;
  createdAt?: string;
  lastSeenAt?: string;
  playCount?: number;
}

export interface AuthStatus {
  adminConfigured: boolean;
  adminNeedsSetup: boolean;
  adminEmailHint: string;
  dbMode: 'supabase' | 'sqlite';
  schemaReady?: boolean;
  missingTables?: string[];
}

export interface Song {
  id: number;
  title: string;
  artistId?: number | null;
  artist: string;
  album: string;
  genre: string;
  durationSeconds: number;
  audioUrl: string;
  posterUrl: string;
  audioMime: string;
  posterMime: string;
  dominantColor: string;
  lyrics: string;
  isFeatured: boolean;
  playCount: number;
  uploadedByType?: AccountRole | null;
  uploadedById?: number | null;
  isLiked: boolean;
  createdAt: string;
  updatedAt: string;
  lastPlayedAt?: string;
  position?: number;
  addedAt?: string;
}

export interface AdminArtist {
  id: number;
  name: string;
  email?: string;
  hasAccount?: boolean;
  bio: string;
  songCount: number;
  totalPlays: number;
  createdAt: string;
}

export interface PlaylistSummary {
  id: number;
  ownerType?: AccountRole;
  ownerId?: number | null;
  ownerName?: string;
  name: string;
  description: string;
  songCount: number;
  coverUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlaylistDetail extends PlaylistSummary {
  songs: Song[];
}

export interface AdminOverview {
  songs: Song[];
  artists: AdminArtist[];
  users: AuthUser[];
  admins: AuthUser[];
  playlists: PlaylistSummary[];
  counts: {
    songs: number;
    artists: number;
    users: number;
    admins: number;
    playlists: number;
    totalPlays: number;
  };
}

export interface HomeFeed {
  featured: Song | null;
  recentlyPlayed: Song[];
  newUploads: Song[];
  trending: Song[];
  totalSongs: number;
}

export type AppView =
  | 'home'
  | 'search'
  | 'library'
  | 'playlists'
  | 'upload'
  | 'account'
  | 'admin';

export type RepeatMode = 'off' | 'all' | 'one';
export type ThemeMode = 'dark';
export type AccentPreset = 'pearl';
export type WallpaperPreset = 'none' | 'obsidian' | 'peaks' | 'ember' | 'custom';
export type MobileFilter = 'all' | 'recent' | 'favorites';
