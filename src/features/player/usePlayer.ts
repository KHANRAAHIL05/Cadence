/**
 * Audio playback controller hook backed by an HTMLAudioElement and a lazily
 * initialized Web Audio API AnalyserNode for the real-time Visualizer.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RepeatMode, Song } from '../../types';
import { clamp, getNextQueueIndex, getPreviousAction } from '../../utils/format';

interface UsePlayerOptions {
  onSongPlayed?: (song: Song) => void;
}

export interface PlayerController {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  analyserNode: AnalyserNode | null;
  queue: Song[];
  currentSong: Song | null;
  currentIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  audioError: string | null;
  playSong: (song: Song, contextQueue?: Song[]) => void;
  togglePlayPause: () => void;
  playNext: () => void;
  playPrevious: () => void;
  seek: (seconds: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  syncSong: (updated: Song) => void;
  removeSongFromQueue: (songId: number) => void;
  setDefaultQueue: (songs: Song[]) => void;
  clearError: () => void;
}

export function usePlayer({ onSongPlayed }: UsePlayerOptions = {}): PlayerController {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const [queue, setQueue] = useState<Song[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('all');
  const [audioError, setAudioError] = useState<string | null>(null);

  // Refs prevent stale closures inside audio element and keyboard event handlers.
  const queueRef = useRef<Song[]>(queue);
  const currentIndexRef = useRef(currentIndex);
  const repeatRef = useRef(repeat);
  const shuffleRef = useRef(shuffle);
  const volumeRef = useRef(volume);
  const currentTimeRef = useRef(currentTime);
  const durationRef = useRef(duration);
  const lastRecordedSongRef = useRef<{ id: number; timestamp: number } | null>(null);
  const onSongPlayedRef = useRef(onSongPlayed);

  queueRef.current = queue;
  currentIndexRef.current = currentIndex;
  repeatRef.current = repeat;
  shuffleRef.current = shuffle;
  volumeRef.current = volume;
  currentTimeRef.current = currentTime;
  durationRef.current = duration;
  onSongPlayedRef.current = onSongPlayed;

  const currentSong = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  /**
   * Connects the <audio> element to a Web Audio AnalyserNode exactly once,
   * triggered only after a user interaction to respect browser autoplay rules.
   */
  const ensureAudioGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || typeof window === 'undefined') return;

    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      try {
        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.82;

        const source = ctx.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(ctx.destination);

        audioCtxRef.current = ctx;
        sourceNodeRef.current = source;
        setAnalyserNode(analyser);
      } catch {
        // Silently allow standard HTML5 audio playback if Web Audio is unavailable.
      }
    }

    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  }, []);

  const recordHistoryOnce = useCallback((song: Song) => {
    const now = Date.now();
    const prev = lastRecordedSongRef.current;
    if (prev && prev.id === song.id && now - prev.timestamp < 4000) return;
    lastRecordedSongRef.current = { id: song.id, timestamp: now };
    onSongPlayedRef.current?.(song);
  }, []);

  const loadAndPlayAtIndex = useCallback(
    (index: number, list: Song[], shouldPlay: boolean) => {
      const audio = audioRef.current;
      const target = list[index];
      if (!audio || !target) return;

      setAudioError(null);
      setCurrentIndex(index);
      setCurrentTime(0);
      setDuration(target.durationSeconds || 0);

      if (audio.getAttribute('src') !== target.audioUrl) {
        audio.src = target.audioUrl;
        audio.load();
      } else if (shouldPlay) {
        audio.currentTime = 0;
      }

      if (shouldPlay) {
        ensureAudioGraph();
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            recordHistoryOnce(target);
          })
          .catch((err) => {
            setIsPlaying(false);
            if (err?.name !== 'AbortError') {
              setAudioError('Playback was paused by the browser. Tap play to start audio.');
            }
          });
      }
    },
    [ensureAudioGraph, recordHistoryOnce]
  );

  const playSong = useCallback(
    (song: Song, contextQueue?: Song[]) => {
      const nextQueue = contextQueue && contextQueue.length > 0 ? contextQueue : queueRef.current;
      const existingIdx = nextQueue.findIndex((item) => item.id === song.id);
      const finalQueue = existingIdx >= 0 ? nextQueue : [song, ...nextQueue];
      const finalIndex = existingIdx >= 0 ? existingIdx : 0;

      // Toggle play/pause if clicking the currently active track.
      if (
        currentSong &&
        currentSong.id === song.id &&
        audioRef.current?.getAttribute('src') === song.audioUrl
      ) {
        const audio = audioRef.current;
        if (!audio) return;
        if (isPlaying) {
          audio.pause();
          setIsPlaying(false);
        } else {
          ensureAudioGraph();
          audio
            .play()
            .then(() => {
              setIsPlaying(true);
              recordHistoryOnce(song);
            })
            .catch(() => setIsPlaying(false));
        }
        return;
      }

      setQueue(finalQueue);
      loadAndPlayAtIndex(finalIndex, finalQueue, true);
    },
    [currentSong, ensureAudioGraph, isPlaying, loadAndPlayAtIndex, recordHistoryOnce]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    const list = queueRef.current;
    if (!audio || list.length === 0) return;

    if (currentIndexRef.current < 0) {
      loadAndPlayAtIndex(0, list, true);
      return;
    }

    const active = list[currentIndexRef.current];
    if (!active) return;

    if (!audio.getAttribute('src')) {
      loadAndPlayAtIndex(currentIndexRef.current, list, true);
      return;
    }

    if (!audio.paused) {
      audio.pause();
      setIsPlaying(false);
    } else {
      ensureAudioGraph();
      setAudioError(null);
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          recordHistoryOnce(active);
        })
        .catch(() => {
          setIsPlaying(false);
          setAudioError('Unable to play this audio file.');
        });
    }
  }, [ensureAudioGraph, loadAndPlayAtIndex, recordHistoryOnce]);

  const playNext = useCallback(() => {
    const list = queueRef.current;
    const nextIdx = getNextQueueIndex(
      currentIndexRef.current,
      list.length,
      repeatRef.current,
      shuffleRef.current
    );
    if (nextIdx === -1) {
      setIsPlaying(false);
      return;
    }
    loadAndPlayAtIndex(nextIdx, list, true);
  }, [loadAndPlayAtIndex]);

  const playPrevious = useCallback(() => {
    const list = queueRef.current;
    const action = getPreviousAction(
      currentIndexRef.current,
      list.length,
      currentTimeRef.current,
      repeatRef.current
    );
    if (action.index === -1) return;
    if (action.type === 'restart' && audioRef.current) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    loadAndPlayAtIndex(action.index, list, true);
  }, [loadAndPlayAtIndex]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    const maxDur = durationRef.current || audio?.duration || 0;
    const target = clamp(seconds, 0, maxDur);
    if (audio && audio.getAttribute('src')) {
      audio.currentTime = target;
    }
    setCurrentTime(target);
  }, []);

  const setVolume = useCallback((value: number) => {
    const nextVol = clamp(value, 0, 1);
    setVolumeState(nextVol);
    setIsMuted(nextVol === 0);
    if (audioRef.current) {
      audioRef.current.volume = nextVol;
      audioRef.current.muted = nextVol === 0;
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.muted = next;
      }
      return next;
    });
  }, []);

  const toggleShuffle = useCallback(() => setShuffle((prev) => !prev), []);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const setDefaultQueue = useCallback((songs: Song[]) => {
    if (songs.length === 0) return;
    setQueue((prev) => (prev.length === 0 ? songs : prev));
    setCurrentIndex((prev) => (prev === -1 ? 0 : prev));
    setDuration((prev) => (prev === 0 ? songs[0].durationSeconds || 0 : prev));
  }, []);

  const syncSong = useCallback((updated: Song) => {
    setQueue((prev) => prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
  }, []);

  const removeSongFromQueue = useCallback(
    (songId: number) => {
      setQueue((prev) => {
        const idx = prev.findIndex((s) => s.id === songId);
        if (idx === -1) return prev;
        const next = prev.filter((s) => s.id !== songId);
        if (next.length === 0) {
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.removeAttribute('src');
          }
          setCurrentIndex(-1);
          setIsPlaying(false);
          setCurrentTime(0);
          setDuration(0);
        } else if (idx === currentIndexRef.current) {
          const newIdx = Math.min(idx, next.length - 1);
          setCurrentIndex(newIdx);
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.src = next[newIdx].audioUrl;
          }
          setIsPlaying(false);
          setCurrentTime(0);
          setDuration(next[newIdx].durationSeconds || 0);
        } else if (idx < currentIndexRef.current) {
          setCurrentIndex((c) => Math.max(0, c - 1));
        }
        return next;
      });
    },
    []
  );

  // Sync audio element volume whenever state changes.
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  // Attach listeners to the single persistent <audio> element.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handleEnded = () => {
      const list = queueRef.current;
      const nextIdx = getNextQueueIndex(
        currentIndexRef.current,
        list.length,
        repeatRef.current,
        shuffleRef.current
      );
      if (nextIdx === -1) {
        setIsPlaying(false);
        setCurrentTime(0);
        return;
      }
      if (repeatRef.current === 'one' && nextIdx === currentIndexRef.current) {
        audio.currentTime = 0;
        audio.play().catch(() => setIsPlaying(false));
        return;
      }
      loadAndPlayAtIndex(nextIdx, list, true);
    };
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleError = () => {
      setIsPlaying(false);
      setAudioError('Could not load audio stream from the server.');
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
    };
  }, [loadAndPlayAtIndex]);

  // Global desktop keyboard shortcuts (Space = play/pause, arrows = seek & volume).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        togglePlayPause();
      } else if (event.code === 'ArrowRight') {
        event.preventDefault();
        seek(currentTimeRef.current + 5);
      } else if (event.code === 'ArrowLeft') {
        event.preventDefault();
        seek(currentTimeRef.current - 5);
      } else if (event.code === 'ArrowUp') {
        event.preventDefault();
        setVolume(volumeRef.current + 0.05);
      } else if (event.code === 'ArrowDown') {
        event.preventDefault();
        setVolume(volumeRef.current - 0.05);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [seek, setVolume, togglePlayPause]);

  return {
    audioRef,
    analyserNode,
    queue,
    currentSong,
    currentIndex,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    audioError,
    playSong,
    togglePlayPause,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    syncSong,
    removeSongFromQueue,
    setDefaultQueue,
    clearError: () => setAudioError(null),
  };
}
