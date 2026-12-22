/**
 * Admin-only API routes. Every route is strictly guarded by requireAdmin.
 */

import { Router } from 'express';
import {
  handleAdminDeleteArtist,
  handleAdminDeletePlaylist,
  handleAdminDeleteSong,
  handleAdminDeleteUser,
  handleAdminListArtists,
  handleAdminListUsers,
  handleAdminUpdateArtist,
  handleAdminUpdateSong,
  handleGetAdminOverview,
} from '../controllers/admin.controller.js';
import { requireAdmin } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAdmin);

router.get('/overview', asyncHandler(handleGetAdminOverview));
router.put('/songs/:id', asyncHandler(handleAdminUpdateSong));
router.delete('/songs/:id', asyncHandler(handleAdminDeleteSong));
router.get('/artists', asyncHandler(handleAdminListArtists));
router.put('/artists/:id', asyncHandler(handleAdminUpdateArtist));
router.delete('/artists/:id', asyncHandler(handleAdminDeleteArtist));
router.get('/users', asyncHandler(handleAdminListUsers));
router.delete('/users/:id', asyncHandler(handleAdminDeleteUser));
router.delete('/playlists/:id', asyncHandler(handleAdminDeletePlaylist));

export default router;
