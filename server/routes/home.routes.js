/**
 * Home feed route returning featured, recently played, new uploads, and trending songs.
 */

import { Router } from 'express';
import { handleGetHome } from '../controllers/home.controller.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.get('/', asyncHandler(handleGetHome));

export default router;
