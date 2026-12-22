/**
 * Full-stack entry point for Cadence.
 * Mounts the Express API from ./server/app.js and serves the React + Vite frontend
 * on port 3000 (using Vite middleware in development and dist/ in production).
 */

import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiApp } from './server/app.js';
import { PORT } from './server/config.js';
import {
  checkSupabaseSchema,
  ensureSupabaseBuckets,
  getDatabaseMode,
  isSupabaseConfigured,
} from './server/db/supabaseClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function bootstrap() {
  const app = createApiApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (isSupabaseConfigured) {
    const status = await checkSupabaseSchema();
    if (status.ready) {
      void ensureSupabaseBuckets();
    } else if (status.missingTables.length > 0) {
      console.warn(
        `[Database] Supabase tables not found (${status.missingTables.length} missing). Running smoothly on local SQLite until your database schema is ready.`
      );
    }
  }

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cadence running on http://localhost:${PORT} (storage: ${getDatabaseMode()})`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to launch Cadence:', err);
  process.exit(1);
});
