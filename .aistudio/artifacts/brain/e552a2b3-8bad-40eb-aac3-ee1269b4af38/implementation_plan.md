# Cadence: Supabase Backend, Sign-In, Admin Console & Pure Black Liquid Glass

This plan transitions Cadence from local demo files to your **Cadence** Supabase project with full database support for songs, artists, users, playlists, likes, play history, and admin management. It also adds simple name-and-email sign-in, protected admin access, removes every hardcoded song and poster, moves Upload inside Account, simplifies mobile navigation to 3 clean tabs with top Search, and shifts the visual design to pure `#000000` black with liquid-glass tiles tinted softly by the playing track's extracted cover color.

## User Review & Critical Decisions

> [!IMPORTANT]
> All four architectural and design choices below were confirmed during clarification and govern this build.

- **Confirmed Decision 1 — Supabase (`Cadence` Project)**: Migrate server data storage to your Supabase PostgreSQL project (`songs`, `artists`, `users`, `playlists`, `playlist_songs`, `likes`, `play_history`, and `app_settings`). Credentials (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, or `DATABASE_URL`) are kept strictly server-side in environment secrets — never exposed to the browser.
- **Confirmed Decision 2 — Designated Admin Email + Password**: Regular listeners sign in with First Name (required), Last Name (optional), and Email (required) with zero email verification. Entering the designated `ADMIN_EMAIL` prompts for the Admin password (`ADMIN_PASSWORD`, verified server-side). If `ADMIN_EMAIL` / `ADMIN_PASSWORD` are not yet set during preview, a one-time setup form lets you claim the admin password securely and locks itself afterward.
- **Confirmed Decision 3 — Pure Black + Subtle Extracted-Color Backdrop Tint**: Default permanently to true `#000000` OLED black with translucent liquid-glass tiles. The currently playing track's extracted dominant poster color softly tints the ambient backdrop glow behind the glass without coloring buttons or making surfaces light.
- **Confirmed Decision 4 — Simplified Mobile Navigation**: Reduce the mobile bottom dock from 4 items to **3 spacious tabs (`Home`, `Library`, `Account`)**, and place a single crisp **Search** icon button in the mobile top header bar.

> [!NOTE]
> **Supabase Credentials Needed When Running**: After I generate the code and the SQL schema setup file, you will run the one-time SQL script in your Supabase SQL Editor and add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` to your environment secrets (`.env` locally or Settings → Secrets in preview).

## 1. Overview & Core Concept

- **What It Does**: Turns Cadence into your personal, multi-user music platform backed by Supabase — listeners sign in instantly with just their name and email, stream songs on a pure black liquid-glass player with dynamic poster-tinted ambiance, and navigate effortlessly on mobile. As Admin, you get full control to upload tracks, remove songs, remove artists (with or without deleting their songs), and manage registered users and playlists.
- **Target Audience / Persona**: You as the platform owner/admin managing your music catalog and users, plus listeners streaming your curated collection on desktop or phone.
- **Key Value**: Clean separation between everyday listening and admin catalog control, zero hardcoded demo clutter, fast frictionless sign-in, and a crisp pure-black glass aesthetic that adapts subtly to whatever song is playing.

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Sign-In / Entry Flow**: First-time visitors see a sleek pure-black glass Sign-In screen centered over the subtle ambient canvas: **First name** (required), **Last name** (optional), and **Email** (required) — no email verification. Submitting saves/updates the user in Supabase and opens Home immediately. If the entered email matches the designated admin email, a single **Admin password** field appears smoothly inline to unlock admin privileges.
  2. **Clean Desktop Navigation**: Top bar holds the `Cadence` wordmark and a quiet account trigger (showing your first name / Admin label). Left glass sidebar holds only listening views: **Home**, **Search**, **Library**, **Playlists**, and **Account** — **Upload is removed from the sidebar** and lives neatly inside **Account** (and is also reachable from the Admin console).
  3. **Simplified Mobile Navigation (3 Tabs + Top Search)**: Top bar holds the `Cadence` wordmark on the left and a crisp **Search** icon button (`44×44px` hitbox) on the right. Bottom floating liquid-glass dock holds **3 generous, uncluttered tabs**: **Home**, **Library**, and **Account** with a smooth sliding active glass indicator. MiniPlayer floats cleanly above the dock with extra scroll clearance and stays well within mobile height limits.
  4. **Account & Upload Hub**: Inside **Account**, listeners see their profile info (name, email, Sign Out), **Upload Track** (with FLAC/MP3/WAV/OGG/M4A up to 100 MB + poster image), quick links to **Playlists** and **Liked Songs**, wallpaper preference, and playback preferences. When signed in as Admin, an **Admin Console** button opens full catalog management.
  5. **Admin Management Console** *(Admin only)*: Built with calm, high-density single-elevation rows and crisp tabular numerals across 4 clean segmented tabs:
     - **Songs**: Search/filter tracks, play preview, toggle featured status, edit title/artist/album/genre, or delete songs (removing orphaned audio/posters cleanly).
     - **Artists**: View every artist with track count and total plays; rename an artist across their songs or delete an artist (with clear confirmation choosing to remove only the artist record or delete all of their tracks too).
     - **Users**: View registered users (First Name, Last Name, Email, Role, Joined Date, Play Count) and remove non-admin users.
     - **Playlists**: View all playlists with owner/track count and delete playlists.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: True OLED pure-black minimalism (`#000000` dominant canvas) layered with razor-sharp smoked liquid-glass tiles (`rgba(14, 14, 16, 0.56)` with soft top specular highlights and hairline `rgba(255,255,255,0.08)` borders).
  - *Ambient Extracted-Color Tint*: Whenever a track is selected or playing, its extracted poster `dominantColor` drives two soft, low-saturation radial glows behind the glass tiles (`opacity ~0.18–0.24`), cross-fading smoothly (~0.8s) as you skip songs. Buttons, text, and controls stay crisp monochrome pearl/white (`#F5F5F7` ink, `#9A9CA6` muted ink) with `#FFFFFF` primary action buttons and `#000000` button text.
  - *Typography*: Preserves Cadence's refined pairing — **Plus Jakarta Sans** for display headings, **Inter** for UI prose, and **Outfit** with tabular numerals for track durations and table counts. Zero static metadata pills; clean `·` text separators everywhere.
  - *Light Mode Removal*: Removes the light/alabaster theme posture so the entire app lives consistently in pure black liquid glass.
- **Interactive Feedback & Motion**: Smooth glass cross-fades on track color tint changes, spring-driven droplet slide across the 3 mobile bottom tabs, skeleton loading rows inside the Admin tables, calm empty states with direct **Upload Track** actions (since all demo songs and posters are permanently deleted), and inline confirmation prompts before destructive deletes. Keeps the global 10-second outside-in frozen-glass idle screensaver.

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Supabase PostgreSQL + Optional Supabase Storage**
  - *Chosen Approach*: Connect the Express backend directly to Supabase using the official Supabase JS server client (with parameterized table queries). Store audio and poster files in Supabase Storage buckets (`audio`, `posters`) when configured so files persist cleanly across restarts and deploys, with safe local-disk streaming fallback only if running offline.
  - *Why*: Eliminates losing uploaded files on ephemeral containers, keeps your database and media together in your `Cadence` Supabase project, and supports users/artists/admin cleanly across desktop and mobile.
  - *Alternatives Considered*: Keeping local SQLite was declined per your request to use your `Cadence` Supabase project.
- **Decision 2 — Name + Email Listener Sign-In vs Passworded Admin Gate**
  - *Chosen Approach*: Frictionless listener registration/sign-in with First Name, optional Last Name, and Email saved directly to `users` with no email verification, while the designated Admin email always requires verifying the Admin password server-side before issuing an admin session.
  - *Why*: Gives casual listeners zero-friction entry exactly as requested while keeping destructive catalog operations (deleting songs, artists, users, playlists) strictly locked to you.
- **Decision 3 — Dedicated `artists` Table Linked to `songs`**
  - *Chosen Approach*: Normalize artists into their own `artists` table linked from `songs` (auto-creating the artist entry whenever a new song is uploaded if it doesn't exist yet), alongside `users`, `songs`, `playlists`, `playlist_songs`, `likes`, and `play_history`.
  - *Why*: Lets the Admin console cleanly list, edit, rename, and remove artists independently and display accurate track counts per artist.
- **Decision 4 — Complete Removal of All Hardcoded Demo Media**
  - *Chosen Approach*: Permanently delete all 6 demo audio files (`seed-*.wav`), all 6 demo poster images (`seed-*.jpg` and unused demo poster assets inside `src/assets/images/`), and remove all automatic startup seeding logic.
  - *Why*: Guarantees your Cadence library starts completely empty and stays strictly yours.

## 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────┐
│                  Cadence Client (React + Vite)                 │
│  Pure #000000 Black · Liquid Glass · Extracted-Color Glow      │
│                                                                │
│  ┌──────────────┐  ┌───────────────────┐  ┌─────────────────┐  │
│  │ Sign-In /    │  │ Listener Shell    │  │ Admin Console   │  │
│  │ Admin Gate   │  │ Desktop: 5-link   │  │ • Songs CRUD    │  │
│  │ (Name/Email) │  │   (no Upload)     │  │ • Artists CRUD  │  │
│  │              │  │ Mobile: 3 tabs +  │  │ • Users List    │  │
│  │              │  │   top Search icon │  │ • Playlists     │  │
│  └──────┬───────┘  └─────────┬─────────┘  └────────┬────────┘  │
└─────────┼────────────────────┼─────────────────────┼───────────┘
          │  HttpOnly Session Cookie + REST API      │
          ▼                                          ▼
┌────────────────────────────────────────────────────────────────┐
│                  Express Backend Server                        │
│  • /api/auth/*   (sign-in, admin login, session, sign-out)     │
│  • /api/songs/*  (list, stream, upload, like, play history)    │
│  • /api/playlists/* (create, manage, user-scoped)              │
│  • /api/admin/*  (protected: manage songs/artists/users/all)   │
└─────────────────────────────┬──────────────────────────────────┘
                              │  Server-side Service Role Key
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                  Supabase Project: "Cadence"                   │
│  Tables: users · artists · songs · playlists · playlist_songs  │
│          likes · play_history · app_settings                   │
│  Storage Buckets: audio (FLAC/MP3/WAV/OGG/M4A) · posters       │
└────────────────────────────────────────────────────────────────┘
```

- **Data Model & Relationships**:
  - `users`: `id`, `first_name` (required), `last_name` (nullable), `email` (unique, required), `role` (`'user' | 'admin'`), `created_at`, `last_seen_at`.
  - `artists`: `id`, `name` (unique), `bio`, `created_at`.
  - `songs`: `id`, `title`, `artist_id` (foreign key to `artists`), `artist_name`, `album`, `genre`, `duration_seconds`, `audio_path`, `audio_mime`, `poster_path`, `poster_mime`, `dominant_color`, `lyrics`, `is_featured`, `play_count`, `uploaded_by` (foreign key to `users`), `created_at`.
  - `playlists` & `playlist_songs`: scoped to `user_id` with ordered tracks.
  - `likes` & `play_history`: scoped per `user_id` + `song_id` so each listener has their own saved songs and recently played feed.
  - `app_settings`: stores the one-time claimed admin password hash if `ADMIN_PASSWORD` is not yet set in `.env`.
- **Interactive Component & State Mapping**:
  - Auth context loads `/api/auth/me` on boot; unauthenticated users land on the Sign-In view, authenticated users enter the main shell with their role (`user` or `admin`).
  - Dynamic backdrop tint component reads `currentSong?.dominantColor` and renders smooth cross-fading ambient radial glows behind the pure `#000000` canvas and liquid-glass panels.
  - Account view hosts **Upload Track** (reusing the FLAC/MP3/WAV/OGG/M4A 100 MB uploader), listener stats, playback preferences, Sign Out, and the **Admin Console** entry (only shown for admins).
  - Admin Console mutations immediately call protected `/api/admin/*` endpoints, refresh counts and tables, update the active playback queue if a playing track is deleted, and display clear inline error/success feedback.
- **Security Safeguards**:
  - Supabase service-role credentials, session signing secret, and admin password live strictly in server-side environment variables (`.env.example` documents placeholders only; never exposed to browser code or `VITE_` vars).
  - Sessions use signed `HttpOnly; Secure; SameSite=None; Partitioned` cookies with origin checks on state-changing routes; admin password is hashed with `scrypt` and compared in constant time, and every `/api/admin/*` route verifies admin role on the server.
  - All database reads/writes go through parameterized Supabase queries, file uploads enforce strict audio/image allowlists and size caps (100 MB audio / 6 MB poster), and all dynamic text renders safely through React bindings.
