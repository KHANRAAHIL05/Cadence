/**
 * Real-time audio visualizer powered by the Web Audio API AnalyserNode.
 * Dynamically reads the active theme accent variable so switching between
 * Sage, Amber, Lavender, or Rose (or dark/light mode) immediately updates the bars.
 */

import React, { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

interface VisualizerProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  accentColor?: string;
  height?: number;
  barCount?: number;
}

export function Visualizer({
  analyser,
  isPlaying,
  accentColor,
  height = 56,
  barCount = 28,
}: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme, accent } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 260;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const frequencyData = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
    const readBarColor = () => {
      if (accentColor) return accentColor;
      const cssAccent = getComputedStyle(document.documentElement)
        .getPropertyValue('--pulse-accent')
        .trim();
      return cssAccent || (theme === 'dark' ? '#ECEEF2' : '#1C1D22');
    };
    const mutedRail =
      theme === 'dark' ? 'rgba(245, 241, 234, 0.24)' : 'rgba(31, 29, 26, 0.2)';

    let rafId = 0;

    const renderFrame = (timeMs: number) => {
      ctx.clearRect(0, 0, width, height);

      const barColor = readBarColor();
      const gap = 4;
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

      if (analyser && frequencyData && isPlaying) {
        analyser.getByteFrequencyData(frequencyData);
      }

      for (let i = 0; i < barCount; i++) {
        let normalized = 0.1;

        if (isPlaying && frequencyData) {
          const usableBins = Math.max(8, Math.floor(frequencyData.length * 0.42));
          const progress = i / Math.max(1, barCount - 1);
          const mirrored = 1 - Math.abs(progress * 2 - 1);
          const binStart = Math.floor(Math.pow(1 - mirrored, 1.35) * (usableBins - 1));
          const binEnd = Math.min(frequencyData.length - 1, binStart + 1);

          const raw = (frequencyData[binStart] * 0.72 + frequencyData[binEnd] * 0.28) / 255;
          const harmonicGain = 1 + (1 - mirrored) * 0.75;
          const shimmer = 0.06 * Math.abs(Math.sin(timeMs * 0.003 + i * 0.52));
          normalized = Math.min(0.96, Math.max(0.14, raw * harmonicGain * 0.92 + shimmer));
        } else if (isPlaying) {
          normalized = 0.18 + 0.2 * Math.abs(Math.sin(timeMs * 0.002 + i * 0.45));
        } else {
          normalized = 0.1 + 0.1 * Math.sin((i / Math.max(1, barCount - 1)) * Math.PI);
        }

        const barH = Math.max(4, normalized * (height - 8));
        const x = i * (barWidth + gap);
        const y = (height - barH) / 2;
        const radius = Math.min(barWidth / 2, 3);

        ctx.fillStyle = isPlaying ? barColor : mutedRail;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, radius);
        ctx.fill();
      }

      if (isPlaying) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    // Defer initial read to the next frame so ThemeProvider's class/dataset
    // mutation on <html> is guaranteed to be applied before reading --pulse-accent.
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [analyser, isPlaying, theme, accent, accentColor, height, barCount]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="audio-visualizer"
      aria-label={isPlaying ? 'Audio frequency visualizer playing' : 'Audio frequency visualizer idle'}
      className="block w-full"
      style={{ height }}
    />
  );
}
