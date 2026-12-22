/**
 * Song CRUD routes: public catalog reads, authenticated uploads, admin edits/deletes.
 */

import { Router } from 'express';
import {
  handleCreateSong,
  handleDeleteSong,
  handleGetSong,
  handleListSongs,
  handleUpdateSong,
} from '../controllers/songs.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { uploadSongMedia } from '../middleware/upload.js';

const router = Router();

router.get('/', asyncHandler(handleListSongs));
router.get('/:id', asyncHandler(handleGetSong));
router.post('/', requireAuth, uploadSongMedia, asyncHandler(handleCreateSong));
router.put('/:id', requireAdmin, asyncHandler(handleUpdateSong));
router.delete('/:id', requireAdmin, asyncHandler(handleDeleteSong));

export default router;
