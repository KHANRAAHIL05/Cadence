/**
 * Thin async controller for the aggregated /api/home endpoint.
 */

import { getHomeFeed } from '../services/repository.js';

export async function handleGetHome(req, res) {
  const feed = await getHomeFeed(req.user || null);
  res.json({ data: feed });
}
