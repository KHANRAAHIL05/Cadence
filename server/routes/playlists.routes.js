/**
 * Playlist CRUD and membership routes, scoped to the authenticated user.
 */

import { Router } from 'express';
import {
  handleAddSongToPlaylist,
  handleCreatePlaylist,
  handleDeletePlaylist,
  handleGetPlaylist,
  handleListPlaylists,
  handleRemoveSongFromPlaylist,
  handleUpdatePlaylist,
} from '../controllers/playlists.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(handleListPlaylists));
router.get('/:id', asyncHandler(handleGetPlaylist));
router.post('/', asyncHandler(handleCreatePlaylist));
router.put('/:id', asyncHandler(handleUpdatePlaylist));
router.delete('/:id', asyncHandler(handleDeletePlaylist));
router.post('/:id/songs', asyncHandler(handleAddSongToPlaylist));
router.delete('/:id/songs/:songId', asyncHandler(handleRemoveSongFromPlaylist));

export default router;
