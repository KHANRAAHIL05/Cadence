/**
 * Media streaming routes for audio files (with HTTP Range support) and poster images.
 */

import { Router } from 'express';
import { handleServePoster, handleStreamAudio } from '../controllers/media.controller.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.get('/audio/:id', asyncHandler(handleStreamAudio));
router.get('/poster/:id', asyncHandler(handleServePoster));

export default router;
