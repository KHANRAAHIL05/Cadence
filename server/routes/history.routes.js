/**
 * Routes for recording song plays and retrieving recently played history.
 */

import { Router } from 'express';
import { handleGetHistory, handleRecordPlay } from '../controllers/history.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(handleGetHistory));
router.post('/', asyncHandler(handleRecordPlay));
router.post('/:songId', asyncHandler(handleRecordPlay));

export default router;
