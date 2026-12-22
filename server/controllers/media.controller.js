/**
 * Controller responsible for streaming audio and poster images.
 * Uses signed URL redirects when Supabase Storage is active, or local disk
 * HTTP Range streaming (206 Partial Content) when running on SQLite fallback.
 */

import fs from 'node:fs';
import { getMediaSignedOrLocal, getSongMediaRecord } from '../services/repository.js';

export async function handleStreamAudio(req, res) {
  const record = await getSongMediaRecord(req.params.id);
  const media = await getMediaSignedOrLocal(record, 'audio');

  if (media.mode === 'redirect') {
    return res.redirect(302, media.url);
  }

  const filePath = media.absPath;
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', media.mime || 'audio/wav');
  res.setHeader('Cache-Control', 'public, max-age=3600');

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (!match) {
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      return res.status(416).end();
    }

    const start = match[1] ? Number.parseInt(match[1], 10) : 0;
    const end = match[2] ? Number.parseInt(match[2], 10) : fileSize - 1;

    if (
      Number.isNaN(start) ||
      Number.isNaN(end) ||
      start < 0 ||
      start >= fileSize ||
      end < start
    ) {
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      return res.status(416).end();
    }

    const clampedEnd = Math.min(end, fileSize - 1);
    const chunkSize = clampedEnd - start + 1;

    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${clampedEnd}/${fileSize}`);
    res.setHeader('Content-Length', chunkSize);

    const stream = fs.createReadStream(filePath, { start, end: clampedEnd });
    stream.on('error', () => res.destroy());
    return stream.pipe(res);
  }

  res.setHeader('Content-Length', fileSize);
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => res.destroy());
  return stream.pipe(res);
}

export async function handleServePoster(req, res) {
  const record = await getSongMediaRecord(req.params.id);
  const media = await getMediaSignedOrLocal(record, 'poster');

  if (media.mode === 'redirect') {
    return res.redirect(302, media.url);
  }

  const filePath = media.absPath;
  const stat = fs.statSync(filePath);
  res.setHeader('Content-Type', media.mime || 'image/jpeg');
  res.setHeader('Content-Length', stat.size);
  res.setHeader('Cache-Control', 'public, max-age=86400');

  const stream = fs.createReadStream(filePath);
  stream.on('error', () => res.destroy());
  return stream.pipe(res);
}
