/**
 * Ambient frozen-glass overlay across the entire app.
 * When idle (no pointer movement, scroll, or keypress), frost progressively
 * creeps inward from the outer corners and borders toward the center —
 * using GPU-composited staggered frosted bands, contracting corner blooms,
 * an advancing icy shimmer front, and canvas-grown crystal ferns & cracks —
 * then melts smoothly on the next user interaction.
 */

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface FrostOverlayProps {
  active: boolean;
}

interface FrostParticle {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
}

interface FrostSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  color: string;
  glintColor?: string;
  tStart: number;
  tEnd: number;
  isCrack?: boolean;
}

const FREEZE_DURATION_MS = 3200;

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function easeFreezeProgress(t: number): number {
  // Smooth organic creep: brisk at the cold outer edges, gently settling toward center.
  return 1 - Math.pow(1 - clamp01(t), 2.3);
}

/** Deterministic PRNG so ice cracks and corner ferns stay balanced across resizes. */
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Builds timed crystal fern segments growing inward from corners and borders. */
function collectCrystalBranch(
  out: FrostSegment[],
  x: number,
  y: number,
  angle: number,
  length: number,
  depth: number,
  width: number,
  tStart: number,
  tStep: number,
  rng: () => number
) {
  if (depth <= 0 || length < 5) return;

  const ex = x + Math.cos(angle) * length;
  const ey = y + Math.sin(angle) * length;
  const tEnd = Math.min(0.96, tStart + tStep);

  out.push({
    x1: x,
    y1: y,
    x2: ex,
    y2: ey,
    width,
    color: depth >= 3 ? 'rgba(220, 242, 255, 0.36)' : 'rgba(235, 248, 255, 0.24)',
    tStart,
    tEnd,
  });

  for (let i = 1; i <= 2; i++) {
    const frac = 0.42 + (i / 3) * 0.46;
    const bx = x + (ex - x) * frac;
    const by = y + (ey - y) * frac;
    const spread = 0.42 + rng() * 0.34;
    const side = i % 2 === 0 ? 1 : -1;
    collectCrystalBranch(
      out,
      bx,
      by,
      angle + side * spread,
      length * (0.46 + rng() * 0.18),
      depth - 1,
      Math.max(0.55, width * 0.62),
      tStart + (tEnd - tStart) * frac,
      tStep * 0.78,
      rng
    );
  }

  collectCrystalBranch(
    out,
    ex,
    ey,
    angle + (rng() - 0.5) * 0.22,
    length * (0.62 + rng() * 0.16),
    depth - 1,
    Math.max(0.55, width * 0.68),
    tEnd - tStep * 0.08,
    tStep * 0.84,
    rng
  );
}

/** Builds timed hairline stress cracks etching inward from the viewport edges. */
function collectIceCrack(
  out: FrostSegment[],
  startX: number,
  startY: number,
  angle: number,
  segments: number,
  segLen: number,
  tStart: number,
  tTotal: number,
  rng: () => number
) {
  let x = startX;
  let y = startY;
  let curAngle = angle;
  const stepDur = tTotal / Math.max(1, segments);

  for (let i = 0; i < segments; i++) {
    curAngle += (rng() - 0.5) * 0.28;
    const step = segLen * (0.7 + rng() * 0.6);
    const nx = x + Math.cos(curAngle) * step;
    const ny = y + Math.sin(curAngle) * step;
    const segStart = tStart + i * stepDur;
    const segEnd = Math.min(0.98, segStart + stepDur * 1.15);

    out.push({
      x1: x,
      y1: y,
      x2: nx,
      y2: ny,
      width: 1.15,
      color: 'rgba(234, 247, 255, 0.44)',
      glintColor: 'rgba(130, 198, 236, 0.28)',
      tStart: segStart,
      tEnd: segEnd,
      isCrack: true,
    });

    if (i > 1 && i < segments - 1 && rng() > 0.64) {
      let fx = nx;
      let fy = ny;
      let fa = curAngle + (rng() > 0.5 ? 0.58 : -0.58);
      const forkSteps = 2 + Math.floor(rng() * 3);
      const forkStepDur = stepDur * 0.85;
      for (let j = 0; j < forkSteps; j++) {
        fa += (rng() - 0.5) * 0.25;
        const fnx = fx + Math.cos(fa) * (segLen * 0.58);
        const fny = fy + Math.sin(fa) * (segLen * 0.58);
        const fs = segEnd + j * forkStepDur;
        out.push({
          x1: fx,
          y1: fy,
          x2: fnx,
          y2: fny,
          width: 0.7,
          color: 'rgba(225, 244, 255, 0.28)',
          tStart: Math.min(0.94, fs),
          tEnd: Math.min(0.99, fs + forkStepDur),
          isCrack: true,
        });
        fx = fnx;
        fy = fny;
      }
    }

    x = nx;
    y = ny;
  }
}

function buildFrostSegments(w: number, h: number): FrostSegment[] {
  const rng = createRng(742913);
  const segments: FrostSegment[] = [];

  const scaleLen = Math.min(w, h) * 0.145;
  const corners = [
    { x: 0, y: 0, base: 0.65 },
    { x: w, y: 0, base: Math.PI - 0.65 },
    { x: 0, y: h, base: -0.65 },
    { x: w, y: h, base: -Math.PI + 0.65 },
  ];

  corners.forEach((c, idx) => {
    const cornerDelay = idx * 0.03;
    const rays = 6;
    for (let i = 0; i < rays; i++) {
      const offset = (i - (rays - 1) / 2) * 0.24;
      collectCrystalBranch(
        segments,
        c.x,
        c.y,
        c.base + offset,
        scaleLen * (0.64 + rng() * 0.54),
        4,
        1.75,
        cornerDelay + rng() * 0.08,
        0.26 + rng() * 0.08,
        rng
      );
    }
  });

  // Crystalline sprigs along top, bottom, left, and right edges creeping inward
  for (let i = 0; i < 8; i++) {
    const ex = w * (0.14 + rng() * 0.72);
    const top = i % 2 === 0;
    collectCrystalBranch(
      segments,
      ex,
      top ? 0 : h,
      top ? Math.PI / 2 + (rng() - 0.5) * 0.5 : -Math.PI / 2 + (rng() - 0.5) * 0.5,
      scaleLen * (0.34 + rng() * 0.26),
      3,
      1.15,
      0.1 + rng() * 0.18,
      0.24,
      rng
    );
  }
  for (let i = 0; i < 4; i++) {
    const ey = h * (0.24 + rng() * 0.52);
    const left = i % 2 === 0;
    collectCrystalBranch(
      segments,
      left ? 0 : w,
      ey,
      left ? (rng() - 0.5) * 0.45 : Math.PI + (rng() - 0.5) * 0.45,
      scaleLen * (0.3 + rng() * 0.22),
      3,
      1.1,
      0.14 + rng() * 0.16,
      0.24,
      rng
    );
  }

  // Delicate diagonal stress cracks etching inward from borders
  collectIceCrack(segments, w * 0.62, 0, 1.32, 6, Math.min(w, h) * 0.058, 0.18, 0.58, rng);
  collectIceCrack(segments, w * 0.29, h, -1.28, 5, Math.min(w, h) * 0.05, 0.22, 0.52, rng);
  collectIceCrack(segments, 0, h * 0.68, 0.14, 7, w * 0.068, 0.16, 0.6, rng);
  collectIceCrack(segments, w, h * 0.26, Math.PI - 0.32, 6, w * 0.058, 0.2, 0.56, rng);
  collectIceCrack(segments, w * 0.86, 0, 2.38, 4, Math.min(w, h) * 0.042, 0.26, 0.44, rng);

  return segments;
}

export function FrostOverlay({ active }: FrostOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Single lightweight canvas loop: grows frost ferns & cracks inward over 3.2s,
  // then softly drifts twinkling ice dust motes across the frozen pane.
  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let segments = buildFrostSegments(w, h);

    const sizeCanvas = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      segments = buildFrostSegments(w, h);
    };
    sizeCanvas();

    const drawSegments = (progress: number) => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        if (progress <= seg.tStart) continue;
        const local = clamp01((progress - seg.tStart) / Math.max(0.001, seg.tEnd - seg.tStart));
        const tx = seg.x1 + (seg.x2 - seg.x1) * local;
        const ty = seg.y1 + (seg.y2 - seg.y1) * local;

        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(tx, ty);
        ctx.lineWidth = seg.width;
        ctx.strokeStyle = seg.color;
        ctx.stroke();

        if (seg.glintColor) {
          ctx.beginPath();
          ctx.moveTo(seg.x1 + 1, seg.y1 + 0.5);
          ctx.lineTo(tx + 1, ty + 0.5);
          ctx.lineWidth = 0.6;
          ctx.strokeStyle = seg.glintColor;
          ctx.stroke();
        }

        // Delicate crystalline tip sparkle while actively etching inward
        if (local < 0.99 && progress < 0.99) {
          ctx.beginPath();
          ctx.arc(tx, ty, seg.isCrack ? 1.55 : 0.95, 0, Math.PI * 2);
          ctx.fillStyle = seg.isCrack
            ? 'rgba(242, 251, 255, 0.68)'
            : 'rgba(224, 246, 255, 0.28)';
          ctx.fill();
        }
      }
    };

    if (reducedMotion) {
      ctx.clearRect(0, 0, w, h);
      drawSegments(1);
      const onResize = () => {
        sizeCanvas();
        ctx.clearRect(0, 0, w, h);
        drawSegments(1);
      };
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }

    const rng = createRng(198421);
    const motes: FrostParticle[] = Array.from({ length: 34 }, () => ({
      x: rng() * w,
      y: rng() * h,
      r: 0.9 + rng() * 2.1,
      vy: 0.16 + rng() * 0.36,
      vx: (rng() - 0.5) * 0.18,
      alpha: 0.24 + rng() * 0.48,
      phase: rng() * Math.PI * 2,
    }));

    const startTime = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const linear = clamp01((now - startTime) / FREEZE_DURATION_MS);
      const progress = easeFreezeProgress(linear);

      ctx.clearRect(0, 0, w, h);
      drawSegments(progress);

      // Drifting snow motes gently appear once frost creeps past 28%
      const moteFade = clamp01((progress - 0.28) / 0.65);
      if (moteFade > 0) {
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          m.y += m.vy;
          m.x += m.vx + Math.sin(now * 0.0005 + m.phase) * 0.14;
          if (m.y > h + 8) {
            m.y = -8;
            m.x = Math.random() * w;
          }
          if (m.x < -8) m.x = w + 8;
          if (m.x > w + 8) m.x = -8;

          const twinkle = 0.65 + 0.35 * Math.sin(now * 0.0018 + m.phase);
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(228, 246, 255, ${(m.alpha * twinkle * moteFade).toFixed(3)})`;
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    window.addEventListener('resize', sizeCanvas);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', sizeCanvas);
    };
  }, [active]);

  const outerFrostMask =
    'radial-gradient(ellipse 76% 72% at 50% 50%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.68) 72%, rgba(0,0,0,1) 100%)';
  const midFrostMask =
    'radial-gradient(ellipse 68% 64% at 50% 50%, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.72) 64%, rgba(0,0,0,1) 100%)';

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="frost-layer"
          aria-hidden="true"
          data-testid="frozen-glass-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
        >
          {/* 1. Outer edge rim frost arrives FIRST (0s -> 1.15s) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.15, delay: 0, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
            style={{
              backdropFilter: 'blur(7.5px) saturate(118%)',
              WebkitBackdropFilter: 'blur(7.5px) saturate(118%)',
              maskImage: outerFrostMask,
              WebkitMaskImage: outerFrostMask,
              background:
                'radial-gradient(ellipse 84% 78% at 50% 50%, rgba(18, 42, 62, 0.04) 24%, rgba(28, 62, 88, 0.38) 72%, rgba(138, 198, 236, 0.38) 100%)',
              boxShadow:
                'inset 0 0 120px rgba(176, 224, 252, 0.38), inset 0 0 28px rgba(235, 248, 255, 0.52)',
            }}
          />

          {/* 2. Seamless corner icy condensation blooms growing inward from all 4 corners */}
          {[
            {
              origin: 'origin-top-left',
              bg: 'radial-gradient(ellipse 44% 52% at 0% 0%, rgba(214,240,255,0.4) 0%, rgba(148,206,240,0.16) 36%, transparent 72%)',
            },
            {
              origin: 'origin-top-right',
              bg: 'radial-gradient(ellipse 44% 52% at 100% 0%, rgba(208,236,254,0.38) 0%, rgba(142,202,238,0.15) 36%, transparent 72%)',
            },
            {
              origin: 'origin-bottom-left',
              bg: 'radial-gradient(ellipse 44% 52% at 0% 100%, rgba(202,234,252,0.4) 0%, rgba(138,198,236,0.16) 38%, transparent 72%)',
            },
            {
              origin: 'origin-bottom-right',
              bg: 'radial-gradient(ellipse 44% 52% at 100% 100%, rgba(212,238,255,0.38) 0%, rgba(144,204,240,0.15) 36%, transparent 72%)',
            },
          ].map((corner, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, scale: 0.45 }}
              animate={{ opacity: 1, scale: 1.04 }}
              transition={{
                duration: 1.9,
                delay: idx * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`absolute inset-0 ${corner.origin}`}
              style={{ backgroundImage: corner.bg }}
            />
          ))}

          {/* 3. Advancing luminous icy perimeter wave gliding inward from outside in */}
          <motion.div
            initial={{ opacity: 0, scale: 1.55 }}
            animate={{ opacity: [0, 0.58, 0.42, 0], scale: 0.58 }}
            transition={{
              duration: 2.7,
              times: [0, 0.22, 0.72, 1],
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-0 origin-center"
            style={{
              background:
                'radial-gradient(ellipse 68% 64% at 50% 50%, transparent 56%, rgba(210, 240, 255, 0.36) 76%, rgba(164, 218, 250, 0.12) 92%, transparent 100%)',
            }}
          />

          {/* 4. Secondary frost mist closes toward the center LAST (0.95s -> 2.9s) */}
          <motion.div
            initial={{ opacity: 0, scale: 1.2 }}
            animate={{ opacity: 0.9, scale: 1 }}
            transition={{ duration: 1.95, delay: 0.95, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 origin-center"
            style={{
              maskImage: midFrostMask,
              WebkitMaskImage: midFrostMask,
              background:
                'radial-gradient(ellipse 74% 70% at 50% 50%, rgba(16, 38, 56, 0.14) 0%, rgba(30, 68, 96, 0.28) 68%, rgba(142, 202, 238, 0.28) 100%)',
            }}
          />

          {/* 5. Top & bottom icy rim mist expanding softly inward */}
          <motion.div
            initial={{ opacity: 0, scaleY: 0.3 }}
            animate={{ opacity: 1, scaleY: 1 }}
            transition={{ duration: 1.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-0 top-0 h-[28vh] origin-top"
            style={{
              background:
                'linear-gradient(180deg, rgba(206, 236, 254, 0.28) 0%, rgba(154, 210, 242, 0.08) 52%, transparent 100%)',
            }}
          />
          <motion.div
            initial={{ opacity: 0, scaleY: 0.3 }}
            animate={{ opacity: 1, scaleY: 1 }}
            transition={{ duration: 1.6, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-0 bottom-0 h-[30vh] origin-bottom"
            style={{
              background:
                'linear-gradient(0deg, rgba(196, 230, 252, 0.28) 0%, rgba(148, 206, 240, 0.09) 52%, transparent 100%)',
            }}
          />

          {/* 6. Growing crystal ferns, etched stress cracks & gently drifting snow motes */}
          <canvas ref={canvasRef} className="absolute inset-0 block" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
