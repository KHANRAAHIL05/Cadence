/**
 * Routes for liking, unliking, and listing favorite songs.
 */

import { Router } from 'express';
import {
  handleLikeSong,
  handleListLikedSongs,
  handleUnlikeSong,
} from '../controllers/likes.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(handleListLikedSongs));
router.post('/:songId', asyncHandler(handleLikeSong));
router.delete('/:songId', asyncHandler(handleUnlikeSong));

export default router;
