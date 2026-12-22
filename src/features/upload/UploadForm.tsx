/**
 * Upload form accepting song metadata, an audio file (MP3/WAV/OGG/M4A/FLAC), and a
 * poster image (JPG/PNG/WebP) in a single multipart request with live progress.
 */

import React, { useEffect, useState } from 'react';
import { ImagePlus, Music, Upload } from 'lucide-react';
import { uploadSong } from '../../api/songs.api';
import { ApiError } from '../../api/client';
import type { Song } from '../../types';
import { validateUploadForm } from '../../utils/format';

interface UploadFormProps {
  onUploaded: (song: Song) => void;
}

export function UploadForm({ onUploaded }: UploadFormProps) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [genre, setGenre] = useState('Ambient');
  const [lyrics, setLyrics] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);

  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successSong, setSuccessSong] = useState<Song | null>(null);

  useEffect(() => {
    if (!posterFile) {
      setPosterPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(posterFile);
    setPosterPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [posterFile]);

  const handleAudioChange = (file: File | null) => {
    setAudioFile(file);
    setAudioDuration(0);
    setErrorMessage(null);
    if (!file) return;

    // Read duration client-side using a temporary HTMLAudioElement so SQLite stores it immediately.
    const url = URL.createObjectURL(file);
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration)) {
        setAudioDuration(Math.round(probe.duration));
      }
      URL.revokeObjectURL(url);
    };
    probe.onerror = () => URL.revokeObjectURL(url);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessSong(null);

    const validationError = validateUploadForm({
      title,
      artist,
      audioFile,
      posterFile,
    });
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('artist', artist.trim());
    formData.append('album', album.trim());
    formData.append('genre', genre.trim());
    formData.append('lyrics', lyrics.trim());
    formData.append('durationSeconds', String(audioDuration));
    if (audioFile) formData.append('audio', audioFile);
    if (posterFile) formData.append('poster', posterFile);

    setSubmitting(true);
    setProgress(0);
    try {
      const created = await uploadSong(formData, (pct) => setProgress(pct));
      setSuccessSong(created);
      onUploaded(created);
      setTitle('');
      setArtist('');
      setAlbum('');
      setLyrics('');
      setAudioFile(null);
      setPosterFile(null);
      setAudioDuration(0);
      setProgress(100);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Upload failed. Please verify the files and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="upload-heading" className="mx-auto max-w-2xl space-y-6">
      <div className="border-b border-line pb-4">
        <h1 id="upload-heading" className="font-display text-2xl md:text-3xl font-medium text-ink">
          Upload Track
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Add an audio file and cover image together. Audio files support MP3, WAV, OGG, M4A, and FLAC up to 100 MB.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel space-y-5 rounded-3xl p-6" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="song-title" className="block text-sm font-medium text-ink">
              Title
            </label>
            <input
              id="song-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Evening Harbor"
              className="min-h-[44px] w-full rounded-lg border border-line bg-elevated px-3.5 text-sm text-ink placeholder:text-ink-muted/70"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="song-artist" className="block text-sm font-medium text-ink">
              Artist
            </label>
            <input
              id="song-artist"
              type="text"
              required
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="e.g. Clara Bennett"
              className="min-h-[44px] w-full rounded-lg border border-line bg-elevated px-3.5 text-sm text-ink placeholder:text-ink-muted/70"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="song-album" className="block text-sm font-medium text-ink">
              Album <span className="text-xs font-normal text-ink-muted">(optional)</span>
            </label>
            <input
              id="song-album"
              type="text"
              value={album}
              onChange={(e) => setAlbum(e.target.value)}
              placeholder="e.g. Low Tide"
              className="min-h-[44px] w-full rounded-lg border border-line bg-elevated px-3.5 text-sm text-ink placeholder:text-ink-muted/70"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="song-genre" className="block text-sm font-medium text-ink">
              Genre
            </label>
            <select
              id="song-genre"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-line bg-elevated px-3.5 text-sm text-ink"
            >
              <option value="Ambient">Ambient</option>
              <option value="Lo-fi">Lo-fi</option>
              <option value="Acoustic">Acoustic</option>
              <option value="Indie">Indie</option>
              <option value="Instrumental">Instrumental</option>
              <option value="Jazz">Jazz</option>
              <option value="Electronic">Electronic</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="song-audio" className="block text-sm font-medium text-ink">
              Audio file
            </label>
            <label
              htmlFor="song-audio"
              className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface/60 px-4 py-5 text-center transition-colors hover:bg-surface"
            >
              <Music className="h-5 w-5 text-accent" aria-hidden="true" />
              <span className="mt-2 max-w-full truncate text-xs font-medium text-ink">
                {audioFile ? audioFile.name : 'Select MP3, WAV, OGG, M4A, or FLAC'}
              </span>
              <span className="mt-1 text-xs text-ink-muted">
                {audioFile
                  ? `${(audioFile.size / (1024 * 1024)).toFixed(2)} MB`
                  : 'Maximum 100 MB'}
              </span>
            </label>
            <input
              id="song-audio"
              type="file"
              accept=".mp3,.wav,.ogg,.m4a,.flac,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/flac,audio/x-flac"
              onChange={(e) => handleAudioChange(e.target.files?.[0] || null)}
              className="sr-only"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="song-poster" className="block text-sm font-medium text-ink">
              Poster image
            </label>
            <label
              htmlFor="song-poster"
              className="relative flex min-h-[120px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-line bg-surface/60 px-4 py-5 text-center transition-colors hover:bg-surface"
            >
              {posterPreview ? (
                <div className="flex items-center gap-3">
                  <img
                    src={posterPreview}
                    alt="Selected poster preview"
                    className="h-16 w-16 rounded-lg object-cover border border-line"
                  />
                  <div className="min-w-0 text-left">
                    <p className="max-w-[140px] truncate text-xs font-medium text-ink">
                      {posterFile?.name}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">Tap to replace</p>
                  </div>
                </div>
              ) : (
                <>
                  <ImagePlus className="h-5 w-5 text-accent" aria-hidden="true" />
                  <span className="mt-2 text-xs font-medium text-ink">
                    Select JPG, PNG, or WebP
                  </span>
                  <span className="mt-1 text-xs text-ink-muted">Maximum 6 MB</span>
                </>
              )}
            </label>
            <input
              id="song-poster"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => {
                setPosterFile(e.target.files?.[0] || null);
                setErrorMessage(null);
              }}
              className="sr-only"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="song-lyrics" className="block text-sm font-medium text-ink">
            Lyrics or liner notes <span className="text-xs font-normal text-ink-muted">(optional)</span>
          </label>
          <textarea
            id="song-lyrics"
            rows={4}
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            placeholder="Paste lyrics or recording notes..."
            className="w-full rounded-lg border border-line bg-elevated px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70"
          />
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            {errorMessage}
          </div>
        )}

        {successSong && (
          <div
            role="status"
            className="rounded-lg border border-accent/35 bg-accent-soft px-4 py-3 text-sm text-ink"
          >
            Uploaded <span className="font-medium">{successSong.title}</span> by {successSong.artist}.
          </div>
        )}

        {submitting && (
          <div className="space-y-1.5" aria-live="polite">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>Uploading files</span>
              <span className="font-mono tabular-nums">{progress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
              <div
                className="h-full bg-accent transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-accent px-6 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Uploading…' : 'Save to library'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
