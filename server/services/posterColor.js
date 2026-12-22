/**
 * Extracts a calm, muted dominant hex color from an uploaded album poster using sharp.
 * Slightly dampening saturation guarantees extracted accents remain harmonious with
 * Pulse's natural sage, slate, and warm stone palette.
 */

import sharp from 'sharp';

const FALLBACK_COLOR = '#5E7565';

function toHex(value) {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0');
}

/**
 * Mixes an RGB color slightly toward a neutral mid-tone to avoid neon accents.
 */
function softenColor(r, g, b) {
  const avg = (r + g + b) / 3;
  // Blend 30% toward the neutral luminance to keep tones muted and refined.
  const mutedR = r * 0.7 + avg * 0.3;
  const mutedG = g * 0.7 + avg * 0.3;
  const mutedB = b * 0.7 + avg * 0.3;

  // Clamp extremes so text accents stay visible in both light and dark modes.
  const clampChannel = (c) => Math.max(58, Math.min(182, c));
  return `#${toHex(clampChannel(mutedR))}${toHex(clampChannel(mutedG))}${toHex(clampChannel(mutedB))}`;
}

export async function extractDominantColor(imagePath) {
  try {
    const stats = await sharp(imagePath).stats();
    if (stats?.dominant) {
      return softenColor(stats.dominant.r, stats.dominant.g, stats.dominant.b);
    }

    // Fallback to resizing to 1x1 pixel if stats did not expose a dominant swatch.
    const { data } = await sharp(imagePath)
      .resize(1, 1, { fit: 'cover' })
      .raw()
      .toBuffer({ resolveWithObject: true });

    if (data && data.length >= 3) {
      return softenColor(data[0], data[1], data[2]);
    }
  } catch (err) {
    console.warn('[posterColor] Could not extract dominant color:', err.message);
  }

  return FALLBACK_COLOR;
}
