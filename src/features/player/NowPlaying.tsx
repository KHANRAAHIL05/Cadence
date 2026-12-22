/**
 * Right-hand desktop Now Playing panel displaying large poster art,
 * real-time audio visualizer, lyrics / liner notes area, and up-next queue.
 */

import React, { useState } from 'react';
import { Heart, Play } from 'lucide-react';
import type { Song } from '../../types';
import { PosterArt } from '../../components/PosterArt';
import { Visualizer } from '../visualizer/Visualizer';
import { buildAmbientTint, formatTime, getUpNextSongs } from '../../utils/format';

interface NowPlayingProps {
  currentSong: Song | null;
  queue: Song[];
  isPlaying: boolean;
  analyser: AnalyserNode | null;
  onPlaySong: (song: Song) => void;
  onToggleLike: (song: Song) => void;
}

export function NowPlaying({
  currentSong,
  queue,
  isPlaying,
  analyser,
  onPlaySong,
  onToggleLike,
}: NowPlayingProps) {
  const [tab, setTab] = useState<'queue' | 'lyrics'>('queue');
  const upNext = getUpNextSongs(queue, currentSong?.id ?? null);

  return (
    <aside
      aria-label="Now playing panel"
      className="glass-panel hidden h-full w-[328px] shrink-0 flex-col rounded-3xl xl:flex"
    >
      <div className="pulse-scroll flex-1 overflow-y-auto p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium text-ink-muted">Now Playing</h2>
          {currentSong && (
            <button
              type="button"
              onClick={() => onToggleLike(currentSong)}
              aria-label={
                currentSong.isLiked
                  ? `Unlike ${currentSong.title}`
                  : `Like ${currentSong.title}`
              }
              aria-pressed={currentSong.isLiked}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                currentSong.isLiked
                  ? 'text-accent hover:bg-accent-soft'
                  : 'text-ink-muted hover:bg-elevated hover:text-ink'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${currentSong.isLiked ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {currentSong ? (
          <div className="mt-4 space-y-5">
            <div
              className="rounded-xl p-1"
              style={{
                backgroundImage: `linear-gradient(155deg, ${buildAmbientTint(currentSong.dominantColor, 0.25)}, transparent 70%)`,
              }}
            >
              <PosterArt
                src={currentSong.posterUrl}
                alt={`${currentSong.title} artwork`}
                title={currentSong.title}
                dominantColor={currentSong.dominantColor}
                className="aspect-square w-full rounded-lg border border-line"
              />
            </div>

            <div>
              <h3 className="font-display text-xl font-medium leading-snug text-ink">
                {currentSong.title}
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                <span>{currentSong.artist}</span>
                {currentSong.genre && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{currentSong.genre}</span>
                  </>
                )}
              </p>
            </div>

            <div className="glass-panel-subtle rounded-2xl px-3.5 py-3">
              <Visualizer
                analyser={analyser}
                isPlaying={isPlaying}
                height={52}
                barCount={26}
              />
            </div>

            <div className="space-y-3">
              <div
                role="tablist"
                aria-label="Now playing sections"
                className="glass-panel-subtle flex rounded-full p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'queue'}
                  onClick={() => setTab('queue')}
                  className={`flex-1 rounded-full py-1.5 text-xs font-medium transition-colors ${
                    tab === 'queue'
                      ? 'bg-accent text-accent-fg shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Up Next
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'lyrics'}
                  onClick={() => setTab('lyrics')}
                  className={`flex-1 rounded-full py-1.5 text-xs font-medium transition-colors ${
                    tab === 'lyrics'
                      ? 'bg-accent text-accent-fg shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Lyrics
                </button>
              </div>

              {tab === 'queue' ? (
                upNext.length === 0 ? (
                  <p className="py-4 text-center text-xs text-ink-muted">
                    Add more songs to fill your listening queue.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {upNext.map((song) => (
                      <li key={song.id}>
                        <button
                          type="button"
                          onClick={() => onPlaySong(song)}
                          className="group flex w-full items-center gap-3 rounded-lg p-1.5 text-left transition-colors hover:bg-elevated"
                        >
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-line">
                            <PosterArt
                              src={song.posterUrl}
                              alt={song.title}
                              dominantColor={song.dominantColor}
                              className="h-full w-full"
                            />
                            <span
                              aria-hidden="true"
                              className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
                            >
                              <Play className="h-3.5 w-3.5 fill-white text-white" />
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-ink">{song.title}</p>
                            <p className="truncate text-xs text-ink-muted">{song.artist}</p>
                          </div>
                          <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                            {formatTime(song.durationSeconds)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <div className="rounded-lg border border-line/70 bg-canvas/70 p-4">
                  {currentSong.lyrics ? (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90">
                      {currentSong.lyrics}
                    </p>
                  ) : (
                    <p className="text-xs text-ink-muted">
                      No lyrics or liner notes have been added for this track yet.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-16 text-center">
            <p className="font-display text-lg text-ink">Nothing playing</p>
            <p className="mt-1 text-xs text-ink-muted">
              Select a track from your library to inspect artwork, visualizer, and lyrics here.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
