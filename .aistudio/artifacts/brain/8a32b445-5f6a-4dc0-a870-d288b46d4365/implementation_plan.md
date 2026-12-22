# Clean Library Reset & Multi-Track Shared-Poster Upload

This plan removes the 6 pre-installed demo tracks and starter playlists, permanently stops Cadence from re-adding sample songs on restart, and upgrades the Upload screen so you can add multiple audio files (such as 5 FLAC tracks) at once with a single shared cover poster.

## User Review & Critical Decisions

> [!IMPORTANT]
> All three preferences below were confirmed during clarification and will be applied exactly as selected.

- **Confirmed Decision 1 — Clear Demo Songs & Disable Auto-Seeding**: Delete all 6 pre-installed sample audio tracks, their cover images, likes, and play history, and disable automatic seeding when the server starts with an empty library. (Manual re-seeding remains available as a developer script only if ever intentionally run.)
- **Confirmed Decision 2 — Multi-Track Upload With One Shared Poster**: Upgrade the Upload screen to let you select multiple audio files at once (e.g., all 5 `.flac` tracks together), share a single cover poster, enter shared album/artist/genre details, edit each track's title individually (auto-filled from filenames), and save them all in one click.
- **Confirmed Decision 3 — Delete Starter Playlists**: Remove the starter playlists along with the demo tracks so the app opens to a completely clean slate.

## 1. Overview & Core Concept

- **What It Does**: Gives you an empty, distraction-free personal library ready for your own music, paired with a smooth batch uploader built specifically for adding albums or EPs (like 5 lossless FLAC tracks sharing one cover image) without repeating the same form 5 times.
- **Target Audience / Persona**: You, managing your own curated local audio collection inside Cadence.
- **Key Value**: One-step removal of sample content that stays gone across restarts, plus fast multi-track album uploads with shared artwork and per-track titles.

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Clean Empty State**: After clearing demo tracks and playlists, Home, Library, and Playlists display calm, clear empty states with a direct button to **Upload** your first tracks.
  2. **Multi-Track Selection**: On the Upload page, click the audio drop zone and select 1 or more files together (supports MP3, WAV, OGG, M4A, and FLAC up to 100 MB per file).
  3. **Shared Album Info & One Poster**: Choose a single cover poster (JPG, PNG, or WebP up to 6 MB) plus optional shared Artist, Album, and Genre values applied across the batch.
  4. **Per-Track Title Queue**: Each selected file appears as a sleek frosted glass row showing its auto-cleaned track title (derived from the filename), detected duration, file size, an editable title input, an optional per-track artist override, and a remove button if you want to drop one file before uploading.
  5. **One-Click Batch Save**: Pressing **Save to library** uploads each track sequentially with a clear per-track progress bar and overall completion count (`Uploading 2 of 5…`). Once finished, the library refreshes automatically with your new album ready to play.
- **Visual Identity & Theme**: Reuses Cadence's existing obsidian/alabaster liquid-glass panels, Plus Jakarta Sans display titles, Inter body copy, Outfit tabular duration numbers, and Pearl/accent highlights — zero visual clutter or new design drift.
- **Interactive Feedback & Motion**: Smooth frosted row entry when files are added, clear per-track upload status badges (`Waiting`, `Uploading`, `Saved`, or error message), and graceful error recovery so a failed file never discards the tracks that already succeeded.

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Sequential Client Batch Upload Reusing One Saved Poster**
  - *Chosen Approach*: On save, upload the shared cover poster once (with the first track), then reference that stored poster for the remaining tracks in the same batch — OR send one shared poster via a dedicated batch endpoint that stores the poster file once on disk and links every track row to it.
  - *Why*: Uploading a single 5-track FLAC album stays fast and never duplicates the same poster image 5 times on disk, avoids hitting a single giant multipart HTTP request timeout for five 40–60 MB lossless files, and reports accurate real-time progress per song.
  - *Alternatives Considered*: One massive multipart request containing all 5 FLAC files (~250–400 MB in one request) was rejected because it risks timeouts, harder error recovery, and poor progress feedback.
- **Decision 2 — Safe Reference-Counted Poster Cleanup**
  - *Chosen Approach*: When deleting a single track, the server checks whether any other track in SQLite still references the same poster file before removing that image from disk.
  - *Why*: Prevents deleting song 1 of your 5-track album from breaking the cover art of songs 2 through 5.
- **Decision 3 — Auto-Cleanup of Startup Seeding**
  - *Chosen Approach*: Remove automatic sample seeding from server startup while leaving an empty library valid across all screens.
  - *Why*: Ensures your library stays completely yours even after server restarts or updates.

## 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────┐
│                        Upload Screen                           │
│  ┌──────────────────────┐  ┌────────────────────────────────┐  │
│  │ Multi-File Audio     │  │ Shared Poster + Shared Album / │  │
│  │ Picker (FLAC/MP3/…)  │  │ Artist / Genre Fields          │  │
│  └──────────┬───────────┘  └───────────────┬────────────────┘  │
│             └──────────────┬───────────────┘                   │
│                            ▼                                   │
│          Track Queue Rows (Editable Title, Duration,           │
│              Per-Track Status & Progress Bar)                  │
└────────────────────────────┬───────────────────────────────────┘
                             │
         Sequential upload (Track 1 sends poster;
         Tracks 2..N reuse returned posterPath/ID)
                             ▼
┌────────────────────────────────────────────────────────────────┐
│                       Backend API                              │
│  • Standard song upload accepts either a new poster file OR    │
│    a reference to an existing stored track's poster            │
│  • Delete checks remaining references before unlinking poster  │
│  • Startup no longer auto-seeds demo tracks or playlists       │
└────────────────────────────┬───────────────────────────────────┘
                             │
                             ▼
┌────────────────────────────────────────────────────────────────┐
│                SQLite Database & Disk Storage                  │
│  • Demo songs, starter playlists, likes, history cleared       │
│  • Uploaded audio stored in local uploads/audio/               │
│  • Single shared cover stored once in local uploads/posters/   │
└────────────────────────────────────────────────────────────────┘
```

- **Data Model & State**: No schema changes needed. Existing song rows already store `poster_path`, `poster_mime`, and `dominant_color`, so multiple songs can cleanly reference the exact same stored poster image without duplicating binary files.
- **Interactive Component & State Mapping**:
  - Multi-file picker validates each file individually (supported type and ≤ 100 MB), probes durations client-side using a temporary audio element, and derives clean default track titles by stripping file extensions and leading track numbers.
  - Submitting sends Track 1 with the chosen poster image, captures its saved song ID, then uploads Tracks 2–N passing that song ID as the shared poster reference so the backend verifies the source poster exists, copies its `poster_path`, `poster_mime`, and `dominant_color`, and saves each lossless audio file cleanly.
  - Any single-track failure is shown inline next to that row so you can retry only the failed track without re-uploading the ones that already succeeded.
- **Verification Plan**: Confirm the database and upload folders are empty of demo songs and starter playlists, restart the server to verify zero tracks auto-reappear, run a multi-track FLAC batch test using one shared poster image, verify deleting one track preserves the shared poster for the remaining tracks, clean up test tracks, and visually check both the empty Home/Library states and the updated Upload page in the browser.
