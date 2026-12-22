/**
 * Thin async controller for /api/history routes.
 */

import { getRecentlyPlayed, recordPlay } from '../services/repository.js';

export async function handleGetHistory(req, res) {
  const limit = req.query.limit ? Number(req.query.limit) : 12;
  const rows = await getRecentlyPlayed(limit, req.user);
  res.json({ data: rows });
}

export async function handleRecordPlay(req, res) {
  const songId = req.body?.songId ?? req.params.songId;
  const song = await recordPlay(songId, req.user);
  res.status(201).json({ data: song });
}
