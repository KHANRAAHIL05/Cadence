/**
 * Builds and configures the Express application instance for Cadence.
 * Authentication is removed so the frontend and backend work directly while
 * you design and attach your separate database.
 */

import cors from 'cors';
import express from 'express';
import { ALLOWED_ORIGINS } from './config.js';
import { checkSupabaseSchema, getDatabaseMode } from './db/supabaseClient.js';
import { attachSession } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import adminRoutes from './routes/admin.routes.js';
import historyRoutes from './routes/history.routes.js';
import homeRoutes from './routes/home.routes.js';
import likesRoutes from './routes/likes.routes.js';
import mediaRoutes from './routes/media.routes.js';
import playlistsRoutes from './routes/playlists.routes.js';
import songsRoutes from './routes/songs.routes.js';

export function createApiApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (ALLOWED_ORIGINS.has(origin)) return callback(null, true);
        if (origin.endsWith('.run.app')) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Range', 'X-Requested-With'],
      exposedHeaders: ['Content-Range', 'Accept-Ranges', 'Content-Length'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ data: { status: 'ok', service: 'cadence-api', dbMode: getDatabaseMode() } });
  });

  app.get('/api/status', async (_req, res) => {
    const schema = await checkSupabaseSchema();
    res.json({
      data: {
        dbMode: getDatabaseMode(),
        supabaseConfigured: schema.configured,
        schemaReady: schema.ready,
        missingTables: schema.missingTables,
      },
    });
  });

  app.use('/api', attachSession);

  app.use('/api/admin', adminRoutes);
  app.use('/api/home', homeRoutes);
  app.use('/api/songs', songsRoutes);
  app.use('/api/media', mediaRoutes);
  app.use('/api/playlists', playlistsRoutes);
  app.use('/api/likes', likesRoutes);
  app.use('/api/history', historyRoutes);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
